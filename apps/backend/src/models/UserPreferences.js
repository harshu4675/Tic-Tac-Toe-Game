import mongoose from 'mongoose';
import {
  DEFAULT_EMERGENCY_COOLDOWN_MINUTES,
  DEFAULT_TOTAL_DAILY_ENTERTAINMENT_MINUTES
} from '@scrollblock/config';

const userPreferencesSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    totalDailyEntertainmentLimitMinutes: {
      type: Number,
      default: DEFAULT_TOTAL_DAILY_ENTERTAINMENT_MINUTES,
      min: 5,
      max: 720
    },
    strictModeDefault: { type: Boolean, default: false },
    emergencyOverrideCooldownMinutes: {
      type: Number,
      default: DEFAULT_EMERGENCY_COOLDOWN_MINUTES,
      min: 5,
      max: 180
    },
    lastEmergencyOverrideAt: { type: Date, default: null },
    aiPersonality: {
      type: String,
      enum: ['blunt_coach', 'sarcastic_cat', 'calm_mentor', 'drill_sergeant'],
      default: 'blunt_coach'
    },
    onboardingCompleted: { type: Boolean, default: false },
    privacySettings: {
      syncUsageToCloud: { type: Boolean, default: true },
      allowAiUsageContext: { type: Boolean, default: false },
      localOnlyMode: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

export const UserPreferencesModel =
  mongoose.models.UserPreferences || mongoose.model('UserPreferences', userPreferencesSchema);
