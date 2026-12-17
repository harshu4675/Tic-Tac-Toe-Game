import express from 'express';
import crypto from 'node:crypto';
import { onboardingBatchSchema } from '@scrollblock/shared';
import { FREE_FOREVER_POLICY, PLATFORM_PERMISSIONS, IOS_PLATFORM_LIMITATIONS } from '@scrollblock/config';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { buildDashboardSnapshot } from '../services/dashboardService.js';
import { emitToUser } from '../realtime/socket.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const snapshot = await buildDashboardSnapshot(req.user.id);
    return sendOk(res, {
      ...snapshot,
      policy: FREE_FOREVER_POLICY
    });
  })
);

router.get(
  '/platform-info',
  asyncHandler(async (_req, res) => {
    return sendOk(res, {
      permissions: PLATFORM_PERMISSIONS,
      iosLimitations: IOS_PLATFORM_LIMITATIONS,
      policy: FREE_FOREVER_POLICY
    });
  })
);

router.post(
  '/onboarding',
  validateBody(onboardingBatchSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const {
      targets,
      totalDailyEntertainmentLimitMinutes,
      interruptionMode,
      intensity,
      language,
      startInitialFocusSession,
      initialFocusMinutes
    } = req.body;

    for (const target of targets) {
      const weekly = target.weeklyLimitMinutes || Math.min(5040, target.dailyLimitMinutes * 6);
      await repos.appTargets.findOneAndUpdate(
        { userId: uid, appKey: target.appKey.toLowerCase() },
        {
          $set: {
            appName: target.appName,
            platform: target.platform,
            androidPackage: target.androidPackage || '',
            iosBundleId: target.iosBundleId || '',
            category: target.category,
            dailyLimitMinutes: target.dailyLimitMinutes,
            weeklyLimitMinutes: weekly,
            warningThresholdPercent: target.warningThresholdPercent,
            strictMode: target.strictMode,
            enabled: target.enabled,
            focusSchedules: (target.focusSchedules || []).map((s) => ({
              ...s,
              id: s.id || crypto.randomUUID()
            }))
          }
        },
        { upsert: true }
      );
    }

    await Promise.all([
      repos.userPreferences.findOneAndUpdate(
        { userId: uid },
        {
          $set: {
            totalDailyEntertainmentLimitMinutes,
            onboardingCompleted: true
          }
        },
        { upsert: true }
      ),
      repos.interruptionPreferences.findOneAndUpdate(
        { userId: uid },
        {
          $set: {
            activeMode: interruptionMode,
            intensity,
            'catPersona.language': language
          }
        },
        { upsert: true }
      )
    ]);

    let initialSession = null;
    if (startInitialFocusSession) {
      const now = new Date();
      const endsAt = new Date(now.getTime() + initialFocusMinutes * 60 * 1000);
      initialSession = await repos.focusSessions.create({
        userId: uid,
        mode: 'focus',
        status: 'active',
        targetAppKeys: targets.map((t) => t.appKey.toLowerCase()),
        goalStatement: 'First ScrollBlock AI focus session',
        plannedDurationMinutes: initialFocusMinutes,
        startedAt: now,
        endsAt
      });
    }

    const snapshot = await buildDashboardSnapshot(uid);
    emitToUser(uid, 'dashboard:updated', { reason: 'onboarding_completed' });

    return sendOk(res, { snapshot, initialSession }, 201);
  })
);

export default router;
