import { z } from 'zod';

const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:MM 24-hour format');

export const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(180).toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80)
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128)
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(20).optional()
});

export const focusScheduleSchema = z.object({
  id: z.string().min(1).max(60).optional(),
  label: z.string().trim().min(1).max(60).default('Deep Work'),
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  startTime: timeStringSchema,
  endTime: timeStringSchema,
  enabled: z.boolean().default(true)
});

export const appTargetCreateSchema = z.object({
  appKey: z.string().trim().min(2).max(64).regex(/^[a-z0-9_.-]+$/i, 'Invalid app key'),
  appName: z.string().trim().min(1).max(80),
  platform: z.enum(['all', 'android', 'ios', 'web']).default('all'),
  androidPackage: z.string().trim().max(180).optional().default(''),
  iosBundleId: z.string().trim().max(180).optional().default(''),
  category: z.enum(['short_video', 'social_feed', 'messaging_feed', 'entertainment', 'other']).default('short_video'),
  dailyLimitMinutes: z.number().int().min(1).max(720),
  weeklyLimitMinutes: z.number().int().min(5).max(5040).optional(),
  warningThresholdPercent: z.number().int().min(50).max(99).default(80),
  strictMode: z.boolean().default(false),
  enabled: z.boolean().default(true),
  focusSchedules: z.array(focusScheduleSchema).max(10).default([])
});

export const appTargetUpdateSchema = appTargetCreateSchema.partial();

export const onboardingBatchSchema = z.object({
  targets: z.array(appTargetCreateSchema).min(1).max(25),
  totalDailyEntertainmentLimitMinutes: z.number().int().min(5).max(720).default(45),
  interruptionMode: z
    .enum(['male_cat', 'random_object', 'fullscreen_shield', 'ai_roast', 'focus_challenge', 'random'])
    .default('male_cat'),
  intensity: z.enum(['mild', 'annoying', 'relentless']).default('annoying'),
  language: z.enum(['en', 'hinglish', 'mixed']).default('mixed'),
  startInitialFocusSession: z.boolean().default(true),
  initialFocusMinutes: z.number().int().min(5).max(180).default(25)
});

export const usageLogSchema = z.object({
  appKey: z.string().trim().min(2).max(64),
  appName: z.string().trim().min(1).max(80).optional(),
  platform: z.enum(['android', 'ios', 'web']).default('web'),
  minutesDelta: z.number().min(0.5).max(360),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  interruptionsDelta: z.number().int().min(0).max(50).optional().default(0)
});

export const focusSessionStartSchema = z.object({
  mode: z.enum(['focus', 'strict', 'break']).default('focus'),
  plannedDurationMinutes: z.number().int().min(5).max(360).default(25),
  targetAppKeys: z.array(z.string().trim().min(1).max(64)).max(30).default([]),
  goalStatement: z.string().trim().max(200).optional().default('')
});

export const emergencyOverrideSchema = z.object({
  reason: z.string().trim().min(5, 'State why you need an emergency override').max(200),
  requestedBreakMinutes: z.number().int().min(1).max(15).default(5)
});

export const interruptionPreferencesSchema = z.object({
  activeMode: z
    .enum(['male_cat', 'random_object', 'fullscreen_shield', 'ai_roast', 'focus_challenge', 'random'])
    .optional(),
  intensity: z.enum(['mild', 'annoying', 'relentless']).optional(),
  catPersona: z
    .object({
      staringEnabled: z.boolean().optional(),
      movementEnabled: z.boolean().optional(),
      language: z.enum(['en', 'hinglish', 'mixed']).optional(),
      roastFrequency: z.enum(['low', 'medium', 'high']).optional()
    })
    .optional(),
  objectRegistryConfig: z
    .object({
      disabledObjectIds: z.array(z.string().max(64)).max(20).optional(),
      recentWindowSize: z.number().int().min(1).max(7).optional()
    })
    .optional(),
  challengeConfig: z
    .object({
      defaultType: z
        .enum(['typing_pledge', 'math_sprint', 'breathing_hold', 'goal_reflection', 'tap_sequence'])
        .optional(),
      difficulty: z.enum(['mild', 'annoying', 'relentless']).optional()
    })
    .optional(),
  soundEnabled: z.boolean().optional(),
  hapticEnabled: z.boolean().optional(),
  breakDurationMinutes: z.number().int().min(1).max(30).optional()
});

export const triggerInterruptionSchema = z.object({
  appKey: z.string().trim().min(1).max(64).default('instagram'),
  modeOverride: z
    .enum(['male_cat', 'random_object', 'fullscreen_shield', 'ai_roast', 'focus_challenge', 'random'])
    .optional(),
  recentObjectIds: z.array(z.string().max(64)).max(12).optional().default([]),
  recentModeIds: z.array(z.string().max(64)).max(12).optional().default([]),
  platform: z.enum(['web', 'android', 'ios']).optional().default('web')
});

export const challengeSubmitSchema = z.object({
  challengeId: z.string().min(1).max(120),
  response: z.union([
    z.string().max(500),
    z.number(),
    z.array(z.union([z.number(), z.string()])),
    z.record(z.any())
  ]),
  durationSeconds: z.number().min(0).max(3600).optional().default(0)
});

export const aiMessageSchema = z.object({
  conversationId: z.string().max(120).optional(),
  message: z.string().trim().min(1, 'Message cannot be empty').max(1500),
  personality: z.enum(['blunt_coach', 'sarcastic_cat', 'calm_mentor', 'drill_sergeant']).optional()
});

export const aiInterventionSchema = z.object({
  appKey: z.string().trim().max(64).optional(),
  contextNote: z.string().trim().max(300).optional(),
  personality: z.enum(['blunt_coach', 'sarcastic_cat', 'calm_mentor', 'drill_sergeant']).optional()
});

export const userPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark']).optional(),
  totalDailyEntertainmentLimitMinutes: z.number().int().min(5).max(720).optional(),
  strictModeDefault: z.boolean().optional(),
  emergencyOverrideCooldownMinutes: z.number().int().min(5).max(180).optional(),
  aiPersonality: z.enum(['blunt_coach', 'sarcastic_cat', 'calm_mentor', 'drill_sergeant']).optional(),
  onboardingCompleted: z.boolean().optional(),
  privacySettings: z
    .object({
      syncUsageToCloud: z.boolean().optional(),
      allowAiUsageContext: z.boolean().optional(),
      localOnlyMode: z.boolean().optional()
    })
    .optional()
});

export const notificationPreferencesSchema = z.object({
  thresholdWarningsEnabled: z.boolean().optional(),
  thresholdPercentages: z.array(z.number().int().min(50).max(100)).min(1).max(5).optional(),
  dailySummaryEnabled: z.boolean().optional(),
  dailySummaryTime: timeStringSchema.optional(),
  streakRemindersEnabled: z.boolean().optional(),
  focusStartRemindersEnabled: z.boolean().optional(),
  quietHours: z
    .object({
      enabled: z.boolean().optional(),
      startTime: timeStringSchema.optional(),
      endTime: timeStringSchema.optional()
    })
    .optional()
});
