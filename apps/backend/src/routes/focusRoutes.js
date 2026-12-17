import express from 'express';
import {
  focusSessionStartSchema,
  emergencyOverrideSchema,
  evaluateEmergencyCooldown,
  getDateKey
} from '@scrollblock/shared';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { ensureUserDefaults } from '../services/userBootstrapService.js';
import { syncExpiredActiveSessions } from '../services/dashboardService.js';
import { emitToUser } from '../realtime/socket.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/active',
  asyncHandler(async (req, res) => {
    const [activeSession, { userPreferences }] = await Promise.all([
      syncExpiredActiveSessions(req.user.id),
      ensureUserDefaults(req.user.id)
    ]);
    const cooldown = evaluateEmergencyCooldown({
      lastOverrideAt: userPreferences.lastEmergencyOverrideAt,
      cooldownMinutes: userPreferences.emergencyOverrideCooldownMinutes
    });
    return sendOk(res, { activeSession, emergencyCooldown: cooldown });
  })
);

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const sessions = await repos.focusSessions.find(
      { userId: req.user.id },
      { sort: { startedAt: -1 }, limit: 25 }
    );
    return sendOk(res, { sessions });
  })
);

router.post(
  '/start',
  validateBody(focusSessionStartSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const active = await syncExpiredActiveSessions(uid);
    if (active) {
      throw new AppError(
        'A focus session is already active. Complete or override it before starting another.',
        409,
        'SESSION_ALREADY_ACTIVE'
      );
    }

    const { mode, plannedDurationMinutes, targetAppKeys, goalStatement } = req.body;
    let resolvedApps = targetAppKeys.map((k) => k.toLowerCase());
    if (resolvedApps.length === 0) {
      const enabledTargets = await repos.appTargets.find({ userId: uid, enabled: true });
      resolvedApps = enabledTargets.map((t) => t.appKey);
    }

    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + plannedDurationMinutes * 60 * 1000);

    const session = await repos.focusSessions.create({
      userId: uid,
      mode,
      status: 'active',
      targetAppKeys: resolvedApps,
      goalStatement: goalStatement || '',
      plannedDurationMinutes,
      startedAt,
      endsAt
    });

    emitToUser(uid, 'focus:updated', { session, action: 'started' });
    return sendOk(res, { session }, 201);
  })
);

router.post(
  '/:id/complete',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const session = await repos.focusSessions.findOne({ _id: req.params.id, userId: uid });
    if (!session) {
      throw new AppError('Focus session not found', 404, 'SESSION_NOT_FOUND');
    }
    if (session.status !== 'active') {
      return sendOk(res, { session });
    }

    const now = new Date();
    const elapsedMinutes = (now.getTime() - new Date(session.startedAt).getTime()) / 60000;
    const nextStatus =
      session.mode === 'strict' && elapsedMinutes < session.plannedDurationMinutes * 0.5
        ? 'cancelled'
        : 'completed';

    if (session.mode === 'strict' && now.getTime() < new Date(session.endsAt).getTime()) {
      throw new AppError(
        'Strict mode session cannot be ended early. Use Emergency Override if truly urgent.',
        403,
        'STRICT_MODE_LOCKED'
      );
    }

    const updated = await repos.focusSessions.findOneAndUpdate(
      { _id: session._id, userId: uid },
      { $set: { status: nextStatus, endedAt: now } }
    );

    emitToUser(uid, 'focus:updated', { session: updated, action: nextStatus });
    return sendOk(res, { session: updated });
  })
);

router.post(
  '/:id/emergency-override',
  validateBody(emergencyOverrideSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const [session, { userPreferences }] = await Promise.all([
      repos.focusSessions.findOne({ _id: req.params.id, userId: uid }),
      ensureUserDefaults(uid)
    ]);

    if (!session || session.status !== 'active') {
      throw new AppError('No active focus session found to override', 404, 'SESSION_NOT_FOUND');
    }

    const cooldown = evaluateEmergencyCooldown({
      lastOverrideAt: userPreferences.lastEmergencyOverrideAt,
      cooldownMinutes: userPreferences.emergencyOverrideCooldownMinutes
    });

    if (!cooldown.allowed) {
      throw new AppError(
        `Emergency override is on cooldown. Available in ${Math.ceil(cooldown.remainingSeconds / 60)} minute(s).`,
        429,
        'OVERRIDE_COOLDOWN_ACTIVE',
        cooldown
      );
    }

    const now = new Date();
    const updatedSession = await repos.focusSessions.findOneAndUpdate(
      { _id: session._id, userId: uid },
      {
        $set: {
          status: 'overridden',
          endedAt: now,
          emergencyOverrideUsed: true,
          emergencyOverrideReason: req.body.reason
        }
      }
    );

    await repos.userPreferences.findOneAndUpdate(
      { userId: uid },
      { $set: { lastEmergencyOverrideAt: now } }
    );

    const todayKey = getDateKey(now);
    const primaryAppKey = session.targetAppKeys?.[0] || 'general';
    await repos.usageStatistics.findOneAndUpdate(
      { userId: uid, dateKey: todayKey, appKey: primaryAppKey },
      {
        $setOnInsert: { appName: primaryAppKey, platform: 'web', minutesUsed: 0 },
        $inc: { overridesUsed: 1 }
      },
      { upsert: true }
    );

    const nextCooldown = evaluateEmergencyCooldown({
      lastOverrideAt: now,
      cooldownMinutes: userPreferences.emergencyOverrideCooldownMinutes,
      now
    });

    emitToUser(uid, 'focus:updated', { session: updatedSession, action: 'overridden' });
    return sendOk(res, {
      session: updatedSession,
      grantedBreakMinutes: req.body.requestedBreakMinutes,
      emergencyCooldown: nextCooldown
    });
  })
);

export default router;
