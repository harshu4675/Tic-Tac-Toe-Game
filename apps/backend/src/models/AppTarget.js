import mongoose from 'mongoose';

const focusScheduleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, default: 'Focus Block', maxlength: 60 },
    days: { type: [Number], default: [1, 2, 3, 4, 5] },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    enabled: { type: Boolean, default: true }
  },
  { _id: false }
);

const appTargetSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    appKey: { type: String, required: true, trim: true, lowercase: true },
    appName: { type: String, required: true, trim: true, maxlength: 80 },
    platform: { type: String, enum: ['all', 'android', 'ios', 'web'], default: 'all' },
    androidPackage: { type: String, default: '' },
    iosBundleId: { type: String, default: '' },
    category: {
      type: String,
      enum: ['short_video', 'social_feed', 'messaging_feed', 'entertainment', 'other'],
      default: 'short_video'
    },
    dailyLimitMinutes: { type: Number, required: true, min: 1, max: 720 },
    weeklyLimitMinutes: { type: Number, required: true, min: 5, max: 5040 },
    warningThresholdPercent: { type: Number, default: 80, min: 50, max: 99 },
    strictMode: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    focusSchedules: { type: [focusScheduleSchema], default: [] }
  },
  { timestamps: true }
);

appTargetSchema.index({ userId: 1, appKey: 1 }, { unique: true });

export const AppTargetModel =
  mongoose.models.AppTarget || mongoose.model('AppTarget', appTargetSchema);
