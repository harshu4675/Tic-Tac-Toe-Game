import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const [
      user,
      userPreferences,
      appTargets,
      focusSessions,
      usageStatistics,
      interruptionPreferences,
      focusChallenges,
      aiConversations,
      notificationPreferences
    ] = await Promise.all([
      repos.users.findById(uid),
      repos.userPreferences.findOne({ userId: uid }),
      repos.appTargets.find({ userId: uid }),
      repos.focusSessions.find({ userId: uid }),
      repos.usageStatistics.find({ userId: uid }),
      repos.interruptionPreferences.findOne({ userId: uid }),
      repos.focusChallenges.find({ userId: uid }),
      repos.aiConversations.find({ userId: uid }),
      repos.notificationPreferences.findOne({ userId: uid })
    ]);

    return sendOk(res, {
      exportedAt: new Date().toISOString(),
      account: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt
      },
      userPreferences,
      appTargets,
      focusSessions,
      usageStatistics,
      interruptionPreferences,
      focusChallenges,
      aiConversations,
      notificationPreferences
    });
  })
);

router.delete(
  '/history',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const [usageDel, sessionsDel, challengesDel, aiDel] = await Promise.all([
      repos.usageStatistics.deleteMany({ userId: uid }),
      repos.focusSessions.deleteMany({ userId: uid }),
      repos.focusChallenges.deleteMany({ userId: uid }),
      repos.aiConversations.deleteMany({ userId: uid })
    ]);

    return sendOk(res, {
      cleared: {
        usageRecords: usageDel.deletedCount || 0,
        focusSessions: sessionsDel.deletedCount || 0,
        focusChallenges: challengesDel.deletedCount || 0,
        aiConversations: aiDel.deletedCount || 0
      }
    });
  })
);

router.delete(
  '/account',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    await Promise.all([
      repos.userPreferences.deleteMany({ userId: uid }),
      repos.appTargets.deleteMany({ userId: uid }),
      repos.focusSessions.deleteMany({ userId: uid }),
      repos.usageStatistics.deleteMany({ userId: uid }),
      repos.interruptionPreferences.deleteMany({ userId: uid }),
      repos.focusChallenges.deleteMany({ userId: uid }),
      repos.aiConversations.deleteMany({ userId: uid }),
      repos.notificationPreferences.deleteMany({ userId: uid }),
      repos.users.deleteOne({ _id: uid })
    ]);

    res.clearCookie('sb_refresh', { path: '/api/v1/auth' });
    return sendOk(res, { accountDeleted: true });
  })
);

export default router;
