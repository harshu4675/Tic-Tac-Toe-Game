import mongoose from 'mongoose';

const focusSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    mode: { type: String, enum: ['focus', 'strict', 'break'], default: 'focus' },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled', 'overridden'],
      default: 'active',
      index: true
    },
    targetAppKeys: { type: [String], default: [] },
    goalStatement: { type: String, default: '', maxlength: 200 },
    plannedDurationMinutes: { type: Number, required: true, min: 1, max: 360 },
    startedAt: { type: Date, required: true, default: Date.now },
    endsAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    interruptionsTriggered: { type: Number, default: 0 },
    emergencyOverrideUsed: { type: Boolean, default: false },
    emergencyOverrideReason: { type: String, default: '' }
  },
  { timestamps: true }
);

focusSessionSchema.index({ userId: 1, status: 1 });
focusSessionSchema.index({ userId: 1, startedAt: -1 });

export const FocusSessionModel =
  mongoose.models.FocusSession || mongoose.model('FocusSession', focusSessionSchema);
