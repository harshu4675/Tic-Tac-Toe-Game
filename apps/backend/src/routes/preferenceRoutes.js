import express from 'express';
import { userPreferencesSchema, notificationPreferencesSchema } from '@scrollblock/shared';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { ensureUserDefaults } from '../services/userBootstrapService.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const defaults = await ensureUserDefaults(req.user.id);
    return sendOk(res, defaults);
  })
);

router.patch(
  '/user',
  validateBody(userPreferencesSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const { userPreferences } = await ensureUserDefaults(uid);
    const body = req.body;
    const patch = { ...body };
    if (body.privacySettings) {
      patch.privacySettings = { ...userPreferences.privacySettings, ...body.privacySettings };
    }

    const updated = await repos.userPreferences.findOneAndUpdate(
      { userId: uid },
      { $set: patch }
    );
    return sendOk(res, { userPreferences: updated });
  })
);

router.patch(
  '/notifications',
  validateBody(notificationPreferencesSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const { notificationPreferences } = await ensureUserDefaults(uid);
    const body = req.body;
    const patch = { ...body };
    if (body.quietHours) {
      patch.quietHours = { ...notificationPreferences.quietHours, ...body.quietHours };
    }

    const updated = await repos.notificationPreferences.findOneAndUpdate(
      { userId: uid },
      { $set: patch }
    );
    return sendOk(res, { notificationPreferences: updated });
  })
);

export default router;
