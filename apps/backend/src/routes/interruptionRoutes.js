import express from 'express';
import {
  interruptionPreferencesSchema,
  triggerInterruptionSchema,
  challengeSubmitSchema,
  INTERRUPTION_MODES,
  OBJECT_REGISTRY,
  CHALLENGE_TYPES,
  resolveEffectiveMode,
  selectObjectsForInterruption,
  buildCatBehavior,
  generateChallengeSpec,
  verifyChallengeResponse,
  getDateKey
} from '@scrollblock/shared';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { ensureUserDefaults } from '../services/userBootstrapService.js';
import { generateInterruptionRoast } from '../services/ai/aiService.js';
import { emitToUser } from '../realtime/socket.js';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/registry',
  asyncHandler(async (_req, res) => {
    return sendOk(res, {
      modes: INTERRUPTION_MODES,
      objects: OBJECT_REGISTRY,
      challengeTypes: CHALLENGE_TYPES
    });
  })
);

router.get(
  '/preferences',
  asyncHandler(async (req, res) => {
    const { interruptionPreferences } = await ensureUserDefaults(req.user.id);
    return sendOk(res, { preferences: interruptionPreferences });
  })
);

router.patch(
  '/preferences',
  validateBody(interruptionPreferencesSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const { interruptionPreferences } = await ensureUserDefaults(uid);
    const body = req.body;

    const patch = {};
    if (body.activeMode !== undefined) patch.activeMode = body.activeMode;
    if (body.intensity !== undefined) patch.intensity = body.intensity;
    if (body.soundEnabled !== undefined) patch.soundEnabled = body.soundEnabled;
    if (body.hapticEnabled !== undefined) patch.hapticEnabled = body.hapticEnabled;
    if (body.breakDurationMinutes !== undefined) patch.breakDurationMinutes = body.breakDurationMinutes;
    if (body.catPersona) {
      patch.catPersona = { ...interruptionPreferences.catPersona, ...body.catPersona };
    }
    if (body.objectRegistryConfig) {
      patch.objectRegistryConfig = {
        ...interruptionPreferences.objectRegistryConfig,
        ...body.objectRegistryConfig
      };
    }
    if (body.challengeConfig) {
      patch.challengeConfig = {
        ...interruptionPreferences.challengeConfig,
        ...body.challengeConfig
      };
    }

    const updated = await repos.interruptionPreferences.findOneAndUpdate(
      { userId: uid },
      { $set: patch }
    );
    return sendOk(res, { preferences: updated });
  })
);

router.post(
  '/trigger',
  validateBody(triggerInterruptionSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const { appKey: rawKey, modeOverride, recentObjectIds, recentModeIds, platform } = req.body;
    const appKey = rawKey.toLowerCase();
    const todayKey = getDateKey();

    const [{ userPreferences, interruptionPreferences }, target, usageDoc, activeSession] =
      await Promise.all([
        ensureUserDefaults(uid),
        repos.appTargets.findOne({ userId: uid, appKey }),
        repos.usageStatistics.findOne({ userId: uid, dateKey: todayKey, appKey }),
        repos.focusSessions.findOne({ userId: uid, status: 'active' })
      ]);

    const appName = target?.appName || appKey;
    const minutesUsed = Number(usageDoc?.minutesUsed || 0);
    const limitMinutes = Number(target?.dailyLimitMinutes || 20);
    const effectiveMode = resolveEffectiveMode(
      modeOverride || interruptionPreferences.activeMode,
      recentModeIds
    );

    const roast = await generateInterruptionRoast({
      userId: uid,
      appName,
      minutesUsed,
      limit: limitMinutes,
      language: interruptionPreferences.catPersona?.language || 'mixed',
      intensity: interruptionPreferences.intensity || 'annoying',
      allowExternalAi: Boolean(userPreferences.privacySettings?.allowAiUsageContext)
    });

    const payload = {
      id: repos.focusChallenges.generateId(),
      triggeredAt: new Date().toISOString(),
      platform,
      appKey,
      appName,
      minutesUsedToday: minutesUsed,
      dailyLimitMinutes: limitMinutes,
      requestedMode: modeOverride || interruptionPreferences.activeMode,
      effectiveMode: effectiveMode.id,
      modeMeta: effectiveMode,
      intensity: interruptionPreferences.intensity,
      message: roast.message,
      messageProvider: roast.provider,
      strictMode: Boolean(target?.strictMode || activeSession?.mode === 'strict'),
      breakDurationMinutes: interruptionPreferences.breakDurationMinutes || 5,
      catBehavior: null,
      objects: [],
      challenge: null
    };

    if (effectiveMode.id === 'male_cat') {
      payload.catBehavior = buildCatBehavior({
        intensity: interruptionPreferences.intensity,
        catPersona: interruptionPreferences.catPersona
      });
    } else if (effectiveMode.id === 'random_object') {
      payload.objects = selectObjectsForInterruption({
        disabledObjectIds: interruptionPreferences.objectRegistryConfig?.disabledObjectIds || [],
        recentObjectIds,
        intensity: interruptionPreferences.intensity,
        recentWindowSize: interruptionPreferences.objectRegistryConfig?.recentWindowSize || 3
      });
    }

    if (effectiveMode.id === 'focus_challenge' || payload.strictMode) {
      const challengeSpec = generateChallengeSpec({
        type: interruptionPreferences.challengeConfig?.defaultType || 'typing_pledge',
        difficulty: interruptionPreferences.challengeConfig?.difficulty || interruptionPreferences.intensity,
        appName
      });

      const createdChallenge = await repos.focusChallenges.create({
        userId: uid,
        sessionId: activeSession?._id || null,
        appKey,
        challengeType: challengeSpec.challengeType,
        difficulty: challengeSpec.difficulty,
        title: challengeSpec.title,
        prompt: challengeSpec.prompt,
        clientData: challengeSpec.clientData,
        verificationRule: challengeSpec.verificationRule,
        status: 'pending'
      });

      payload.challenge = {
        id: createdChallenge._id,
        challengeType: createdChallenge.challengeType,
        difficulty: createdChallenge.difficulty,
        title: createdChallenge.title,
        prompt: createdChallenge.prompt,
        clientData: createdChallenge.clientData
      };
    }

    if (!userPreferences.privacySettings?.localOnlyMode) {
      await repos.usageStatistics.findOneAndUpdate(
        { userId: uid, dateKey: todayKey, appKey },
        {
          $setOnInsert: { appName, platform, minutesUsed: 0 },
          $inc: { interruptionsTriggered: 1 }
        },
        { upsert: true }
      );
    }

    if (activeSession) {
      await repos.focusSessions.findOneAndUpdate(
        { _id: activeSession._id, userId: uid },
        { $inc: { interruptionsTriggered: 1 } }
      );
    }

    emitToUser(uid, 'interruption:triggered', {
      appKey,
      appName,
      effectiveMode: effectiveMode.id,
      message: payload.message
    });

    return sendOk(res, { interruption: payload });
  })
);

router.post(
  '/challenges/submit',
  validateBody(challengeSubmitSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const { challengeId, response, durationSeconds } = req.body;
    const challenge = await repos.focusChallenges.findOne({ _id: challengeId, userId: uid });
    if (!challenge) {
      throw new AppError('Focus challenge not found', 404, 'CHALLENGE_NOT_FOUND');
    }

    if (challenge.status === 'completed') {
      return sendOk(res, { passed: true, feedback: 'Challenge already completed.', challengeId });
    }

    const result = verifyChallengeResponse(challenge.verificationRule, response);
    const nextStatus = result.passed ? 'completed' : 'pending';

    await repos.focusChallenges.findOneAndUpdate(
      { _id: challenge._id, userId: uid },
      {
        $set: {
          status: nextStatus,
          durationSeconds,
          completedAt: result.passed ? new Date() : null
        },
        $inc: { attempts: 1 }
      }
    );

    if (result.passed) {
      const todayKey = getDateKey();
      await repos.usageStatistics.findOneAndUpdate(
        { userId: uid, dateKey: todayKey, appKey: challenge.appKey },
        {
          $setOnInsert: { appName: challenge.appKey, platform: 'web', minutesUsed: 0 },
          $inc: { challengesCompleted: 1 }
        },
        { upsert: true }
      );
    }

    return sendOk(res, {
      challengeId: challenge._id,
      passed: result.passed,
      feedback: result.feedback,
      attempts: (challenge.attempts || 0) + 1
    });
  })
);

export default router;
