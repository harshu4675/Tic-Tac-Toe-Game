import express from 'express';
import { aiMessageSchema, aiInterventionSchema } from '@scrollblock/shared';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiRateLimiter } from '../middleware/security.js';
import { asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { chatWithAssistant, generateInterruptionRoast } from '../services/ai/aiService.js';
import { getAiProviderStatus } from '../services/ai/providers.js';
import { buildDashboardSnapshot } from '../services/dashboardService.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    return sendOk(res, { ai: getAiProviderStatus() });
  })
);

router.get(
  '/conversations',
  asyncHandler(async (req, res) => {
    const conversations = await repos.aiConversations.find(
      { userId: req.user.id },
      { sort: { lastActiveAt: -1 }, limit: 15 }
    );
    return sendOk(res, { conversations });
  })
);

router.get(
  '/daily-summary',
  asyncHandler(async (req, res) => {
    const snapshot = await buildDashboardSnapshot(req.user.id);
    return sendOk(res, {
      metrics: snapshot.metrics,
      insights: snapshot.aiInsights,
      contextEnabled: Boolean(snapshot.preferences.user.privacySettings?.allowAiUsageContext),
      aiProvider: getAiProviderStatus()
    });
  })
);

router.post(
  '/chat',
  aiRateLimiter,
  validateBody(aiMessageSchema),
  asyncHandler(async (req, res) => {
    const result = await chatWithAssistant({
      userId: req.user.id,
      conversationId: req.body.conversationId,
      message: req.body.message,
      personalityOverride: req.body.personality
    });
    return sendOk(res, result);
  })
);

router.post(
  '/intervene',
  aiRateLimiter,
  validateBody(aiInterventionSchema),
  asyncHandler(async (req, res) => {
    const snapshot = await buildDashboardSnapshot(req.user.id);
    const target = req.body.appKey
      ? snapshot.targets.find((t) => t.appKey === req.body.appKey.toLowerCase())
      : [...snapshot.targets].sort((a, b) => (b.minutesUsedToday || 0) - (a.minutesUsedToday || 0))[0];

    const roast = await generateInterruptionRoast({
      userId: req.user.id,
      appName: target?.appName || 'short-form video feeds',
      minutesUsed: target?.minutesUsedToday || snapshot.metrics.totalScrollingMinutesToday,
      limit: target?.dailyLimitMinutes || snapshot.metrics.totalDailyAllowanceMinutes,
      language: snapshot.preferences.interruption.catPersona?.language || 'mixed',
      intensity: snapshot.preferences.interruption.intensity || 'annoying',
      allowExternalAi: Boolean(snapshot.preferences.user.privacySettings?.allowAiUsageContext)
    });

    return sendOk(res, {
      intervention: {
        message: roast.message,
        provider: roast.provider,
        appKey: target?.appKey || null,
        appName: target?.appName || 'General Scrolling',
        remainingDailyAllowanceMinutes: snapshot.metrics.remainingDailyAllowanceMinutes,
        recommendedAction: 'Start a 25-minute Strict Focus session and close feed tabs.'
      }
    });
  })
);

router.delete(
  '/conversations/:id',
  asyncHandler(async (req, res) => {
    await repos.aiConversations.deleteOne({ _id: req.params.id, userId: req.user.id });
    return sendOk(res, { deleted: true });
  })
);

export default router;
