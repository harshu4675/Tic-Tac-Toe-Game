import mongoose from 'mongoose';
import { DEFAULT_WARNING_THRESHOLDS } from '@scrollblock/config';

const notificationPreferenceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    thresholdWarningsEnabled: { type: Boolean, default: true },
    thresholdPercentages: { type: [Number], default: DEFAULT_WARNING_THRESHOLDS },
    dailySummaryEnabled: { type: Boolean, default: true },
    dailySummaryTime: { type: String, default: '21:00' },
    streakRemindersEnabled: { type: Boolean, default: true },
    focusStartRemindersEnabled: { type: Boolean, default: true },
    quietHours: {
      enabled: { type: Boolean, default: false },
      startTime: { type: String, default: '23:00' },
      endTime: { type: String, default: '07:00' }
    }
  },
  { timestamps: true }
);

export const NotificationPreferenceModel =
  mongoose.models.NotificationPreference ||
  mongoose.model('NotificationPreference', notificationPreferenceSchema);
