import mongoose from 'mongoose';

const interruptionPreferenceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    activeMode: {
      type: String,
      enum: ['male_cat', 'random_object', 'fullscreen_shield', 'ai_roast', 'focus_challenge', 'random'],
      default: 'male_cat'
    },
    intensity: { type: String, enum: ['mild', 'annoying', 'relentless'], default: 'annoying' },
    catPersona: {
      staringEnabled: { type: Boolean, default: true },
      movementEnabled: { type: Boolean, default: true },
      language: { type: String, enum: ['en', 'hinglish', 'mixed'], default: 'mixed' },
      roastFrequency: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
    },
    objectRegistryConfig: {
      disabledObjectIds: { type: [String], default: [] },
      recentWindowSize: { type: Number, default: 3, min: 1, max: 7 }
    },
    challengeConfig: {
      defaultType: {
        type: String,
        enum: ['typing_pledge', 'math_sprint', 'breathing_hold', 'goal_reflection', 'tap_sequence'],
        default: 'typing_pledge'
      },
      difficulty: { type: String, enum: ['mild', 'annoying', 'relentless'], default: 'annoying' }
    },
    soundEnabled: { type: Boolean, default: false },
    hapticEnabled: { type: Boolean, default: true },
    breakDurationMinutes: { type: Number, default: 5, min: 1, max: 30 }
  },
  { timestamps: true }
);

export const InterruptionPreferenceModel =
  mongoose.models.InterruptionPreference ||
  mongoose.model('InterruptionPreference', interruptionPreferenceSchema);
