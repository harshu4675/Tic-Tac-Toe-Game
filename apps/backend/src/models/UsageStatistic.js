import mongoose from 'mongoose';

const usageStatisticSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    appKey: { type: String, required: true, lowercase: true },
    appName: { type: String, required: true },
    platform: { type: String, enum: ['android', 'ios', 'web'], default: 'web' },
    minutesUsed: { type: Number, default: 0, min: 0 },
    sessionsCount: { type: Number, default: 0, min: 0 },
    interruptionsTriggered: { type: Number, default: 0, min: 0 },
    challengesCompleted: { type: Number, default: 0, min: 0 },
    overridesUsed: { type: Number, default: 0, min: 0 },
    limitExceeded: { type: Boolean, default: false }
  },
  { timestamps: true }
);

usageStatisticSchema.index({ userId: 1, dateKey: 1, appKey: 1 }, { unique: true });

export const UsageStatisticModel =
  mongoose.models.UsageStatistic || mongoose.model('UsageStatistic', usageStatisticSchema);
