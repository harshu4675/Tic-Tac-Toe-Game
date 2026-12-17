import express from 'express';
import crypto from 'node:crypto';
import { appTargetCreateSchema, appTargetUpdateSchema } from '@scrollblock/shared';
import { DISTRACTING_APP_CATALOG } from '@scrollblock/config';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { buildDashboardSnapshot } from '../services/dashboardService.js';
import { emitToUser } from '../realtime/socket.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/catalog',
  asyncHandler(async (_req, res) => {
    return sendOk(res, { catalog: DISTRACTING_APP_CATALOG });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const snapshot = await buildDashboardSnapshot(req.user.id);
    return sendOk(res, {
      targets: snapshot.targets,
      totalDailyEntertainmentLimitMinutes: snapshot.metrics.totalDailyAllowanceMinutes
    });
  })
);

router.post(
  '/',
  validateBody(appTargetCreateSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const appKey = req.body.appKey.toLowerCase();
    const existing = await repos.appTargets.findOne({ userId: uid, appKey });
    if (existing) {
      throw new AppError('A target for this application already exists', 409, 'TARGET_EXISTS');
    }

    const weeklyLimitMinutes =
      req.body.weeklyLimitMinutes || Math.min(5040, req.body.dailyLimitMinutes * 6);
    const schedules = (req.body.focusSchedules || []).map((s) => ({
      ...s,
      id: s.id || crypto.randomUUID()
    }));

    const created = await repos.appTargets.create({
      userId: uid,
      ...req.body,
      appKey,
      weeklyLimitMinutes,
      focusSchedules: schedules
    });

    emitToUser(uid, 'target:updated', { appKey, action: 'created' });
    return sendOk(res, { target: created }, 201);
  })
);

router.patch(
  '/:appKey',
  validateBody(appTargetUpdateSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const appKey = req.params.appKey.toLowerCase();
    const existing = await repos.appTargets.findOne({ userId: uid, appKey });
    if (!existing) {
      throw new AppError('Target application not found', 404, 'TARGET_NOT_FOUND');
    }

    const patch = { ...req.body };
    if (Array.isArray(patch.focusSchedules)) {
      patch.focusSchedules = patch.focusSchedules.map((s) => ({
        ...s,
        id: s.id || crypto.randomUUID()
      }));
    }
    if (patch.dailyLimitMinutes && !patch.weeklyLimitMinutes && existing.weeklyLimitMinutes < patch.dailyLimitMinutes) {
      patch.weeklyLimitMinutes = Math.min(5040, patch.dailyLimitMinutes * 6);
    }

    const updated = await repos.appTargets.findOneAndUpdate(
      { userId: uid, appKey },
      { $set: patch }
    );

    emitToUser(uid, 'target:updated', { appKey, action: 'updated' });
    return sendOk(res, { target: updated });
  })
);

router.delete(
  '/:appKey',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const appKey = req.params.appKey.toLowerCase();
    const result = await repos.appTargets.deleteOne({ userId: uid, appKey });
    if (!result.deletedCount) {
      throw new AppError('Target application not found', 404, 'TARGET_NOT_FOUND');
    }
    emitToUser(uid, 'target:updated', { appKey, action: 'deleted' });
    return sendOk(res, { deleted: true, appKey });
  })
);

export default router;
