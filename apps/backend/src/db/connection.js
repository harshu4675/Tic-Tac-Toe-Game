import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { SqliteDocumentStore } from './sqliteStore.js';
import { setStorageBackend, createRepository } from './repository.js';
import {
  UserModel,
  UserPreferencesModel,
  AppTargetModel,
  FocusSessionModel,
  UsageStatisticModel,
  InterruptionPreferenceModel,
  FocusChallengeModel,
  AIConversationModel,
  NotificationPreferenceModel
} from '../models/index.js';

let activeSqliteStore = null;

export const repos = {
  users: createRepository(UserModel, 'users'),
  userPreferences: createRepository(UserPreferencesModel, 'user_preferences'),
  appTargets: createRepository(AppTargetModel, 'app_targets'),
  focusSessions: createRepository(FocusSessionModel, 'focus_sessions'),
  usageStatistics: createRepository(UsageStatisticModel, 'usage_statistics'),
  interruptionPreferences: createRepository(InterruptionPreferenceModel, 'interruption_preferences'),
  focusChallenges: createRepository(FocusChallengeModel, 'focus_challenges'),
  aiConversations: createRepository(AIConversationModel, 'ai_conversations'),
  notificationPreferences: createRepository(NotificationPreferenceModel, 'notification_preferences')
};

export async function connectDatabase({ mongodbUri = env.mongodbUri, sqlitePath = env.sqliteDbPath } = {}) {
  if (mongodbUri) {
    await mongoose.connect(mongodbUri, { serverSelectionTimeoutMS: 5000 });
    setStorageBackend('mongodb', null);
    return { mode: 'mongodb' };
  }

  activeSqliteStore = new SqliteDocumentStore(sqlitePath);
  setStorageBackend('sqlite', activeSqliteStore);
  return { mode: 'sqlite', path: sqlitePath };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (activeSqliteStore) {
    activeSqliteStore.close();
    activeSqliteStore = null;
  }
}
