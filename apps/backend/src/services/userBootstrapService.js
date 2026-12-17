import { repos } from '../db/connection.js';

export async function ensureUserDefaults(userId) {
  const uid = String(userId);
  const [userPrefs, interruptionPrefs, notificationPrefs] = await Promise.all([
    repos.userPreferences.findOne({ userId: uid }),
    repos.interruptionPreferences.findOne({ userId: uid }),
    repos.notificationPreferences.findOne({ userId: uid })
  ]);

  const resolvedUserPrefs =
    userPrefs || (await repos.userPreferences.create({ userId: uid }));

  const resolvedInterruptionPrefs =
    interruptionPrefs || (await repos.interruptionPreferences.create({ userId: uid }));

  const resolvedNotificationPrefs =
    notificationPrefs || (await repos.notificationPreferences.create({ userId: uid }));

  return {
    userPreferences: resolvedUserPrefs,
    interruptionPreferences: resolvedInterruptionPrefs,
    notificationPreferences: resolvedNotificationPrefs
  };
}
