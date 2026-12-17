import mongoose from 'mongoose';

const focusChallengeSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    sessionId: { type: String, default: null },
    appKey: { type: String, required: true },
    challengeType: {
      type: String,
      enum: ['typing_pledge', 'math_sprint', 'breathing_hold', 'goal_reflection', 'tap_sequence'],
      required: true
    },
    difficulty: { type: String, enum: ['mild', 'annoying', 'relentless'], default: 'annoying' },
    title: { type: String, required: true },
    prompt: { type: String, required: true },
    clientData: { type: mongoose.Schema.Types.Mixed, default: {} },
    verificationRule: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'expired'],
      default: 'pending',
      index: true
    },
    attempts: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

focusChallengeSchema.index({ userId: 1, createdAt: -1 });

export const FocusChallengeModel =
  mongoose.models.FocusChallenge || mongoose.model('FocusChallenge', focusChallengeSchema);
