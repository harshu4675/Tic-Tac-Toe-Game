import {
  getDateKey,
  getLastNDaysKeys,
  evaluateTargetStatus,
  calculateFocusScore,
  calculateFocusStreak,
  evaluateEmergencyCooldown,
  buildDailyFocusInsights
} from '@scrollblock/shared';
import { repos } from '../db/connection.js';
import { ensureUserDefaults } from './userBootstrapService.js';

export async function syncExpiredActiveSessions(userId) {
  const activeSessions = await repos.focusSessions.find({ userId: String(userId), status: 'active' });
  const now = new Date();
  let currentActive = null;

  for (const session of activeSessions) {
    if (new Date(session.endsAt).getTime() <= now.getTime()) {
      await repos.focusSessions.findOneAndUpdate(
        { _id: session._id, userId: String(userId) },
        { $set: { status: 'completed', endedAt: session.endsAt } }
      );
    } else if (!currentActive) {
      currentActive = session;
    }
  }

  return currentActive;
}

export async function buildDashboardSnapshot(userId) {
  const uid = String(userId);
  const now = new Date();
  const todayKey = getDateKey(now);
  const last7Keys = getLastNDaysKeys(7, now);
  const last30Keys = getLastNDaysKeys(30, now);

  const [{ userPreferences, interruptionPreferences, notificationPreferences }, targets, activeSession] =
    await Promise.all([
      ensureUserDefaults(uid),
      repos.appTargets.find({ userId: uid }, { sort: { createdAt: 1 } }),
      syncExpiredActiveSessions(uid)
    ]);

  const [usageDocs, recentSessions, todayChallenges] = await Promise.all([
    repos.usageStatistics.find({ userId: uid, dateKey: { $in: last30Keys } }),
    repos.focusSessions.find({ userId: uid }, { sort: { startedAt: -1 }, limit: 60 }),
    repos.focusChallenges.find({ userId: uid, status: 'completed' }, { sort: { createdAt: -1 }, limit: 30 })
  ]);

  const todayUsageByApp = {};
  const weekUsageByApp = {};
  const dailyTotalsByDateKey = {};

  for (const key of last30Keys) {
    dailyTotalsByDateKey[key] = {
      dateKey: key,
      totalMinutes: 0,
      interruptionsTriggered: 0,
      overridesUsed: 0,
      challengesCompleted: 0,
      sessionsCompleted: 0,
      focusMinutes: 0,
      hasTrackedUsage: false
    };
  }

  for (const rec of usageDocs) {
    const mins = Number(rec.minutesUsed || 0);
    if (rec.dateKey === todayKey) {
      todayUsageByApp[rec.appKey] = (todayUsageByApp[rec.appKey] || 0) + mins;
    }
    if (last7Keys.includes(rec.dateKey)) {
      weekUsageByApp[rec.appKey] = (weekUsageByApp[rec.appKey] || 0) + mins;
    }
    if (dailyTotalsByDateKey[rec.dateKey]) {
      dailyTotalsByDateKey[rec.dateKey].totalMinutes += mins;
      dailyTotalsByDateKey[rec.dateKey].interruptionsTriggered += Number(rec.interruptionsTriggered || 0);
      dailyTotalsByDateKey[rec.dateKey].overridesUsed += Number(rec.overridesUsed || 0);
      dailyTotalsByDateKey[rec.dateKey].challengesCompleted += Number(rec.challengesCompleted || 0);
      dailyTotalsByDateKey[rec.dateKey].hasTrackedUsage = true;
    }
  }

  for (const s of recentSessions) {
    const key = getDateKey(s.startedAt);
    if (dailyTotalsByDateKey[key] && s.status === 'completed' && s.mode !== 'break') {
      dailyTotalsByDateKey[key].sessionsCompleted += 1;
      dailyTotalsByDateKey[key].focusMinutes += Number(s.plannedDurationMinutes || 0);
    }
  }

  const enrichedTargets = targets.map((t) => {
    const evalResult = evaluateTargetStatus({
      target: t,
      minutesUsedToday: todayUsageByApp[t.appKey] || 0,
      minutesUsedWeek: weekUsageByApp[t.appKey] || 0,
      now
    });
    return {
      ...t,
      ...evalResult
    };
  });

  const todaySummary = dailyTotalsByDateKey[todayKey];
  const totalScrollingMinutesToday = Math.round(todaySummary.totalMinutes * 10) / 10;
  const totalFocusMinutesToday = Math.round(todaySummary.focusMinutes);
  const totalScreenTimeTodayMinutes = Math.round((totalScrollingMinutesToday + totalFocusMinutesToday) * 10) / 10;
  const totalDailyAllowanceMinutes = Number(userPreferences.totalDailyEntertainmentLimitMinutes || 45);
  const remainingDailyAllowanceMinutes = Math.max(
    0,
    Math.round((totalDailyAllowanceMinutes - totalScrollingMinutesToday) * 10) / 10
  );

  const challengesCompletedToday = todayChallenges.filter(
    (c) => c.completedAt && getDateKey(c.completedAt) === todayKey
  ).length;

  const streakDays = calculateFocusStreak({
    dailyTotalsByDateKey,
    totalDailyAllowanceMinutes,
    todayKey
  });

  const focusScore = calculateFocusScore({
    totalScrollingMinutesToday,
    totalDailyAllowanceMinutes,
    completedFocusSessionsToday: todaySummary.sessionsCompleted,
    challengesCompletedToday,
    overridesUsedToday: todaySummary.overridesUsed,
    streakDays
  });

  const emergencyCooldown = evaluateEmergencyCooldown({
    lastOverrideAt: userPreferences.lastEmergencyOverrideAt,
    cooldownMinutes: userPreferences.emergencyOverrideCooldownMinutes,
    now
  });

  const dailyUsageChart = last7Keys.map((key) => {
    const bucket = dailyTotalsByDateKey[key];
    return {
      dateKey: key,
      label: new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
      scrollingMinutes: Math.round(bucket.totalMinutes * 10) / 10,
      focusMinutes: Math.round(bucket.focusMinutes),
      allowanceMinutes: totalDailyAllowanceMinutes,
      exceeded: bucket.totalMinutes > totalDailyAllowanceMinutes
    };
  });

  const aiInsights = buildDailyFocusInsights({
    targets: enrichedTargets,
    totalScrollingMinutesToday,
    totalDailyAllowanceMinutes,
    focusScore,
    streakDays,
    completedFocusSessionsToday: todaySummary.sessionsCompleted
  });

  return {
    dateKey: todayKey,
    metrics: {
      todayScreenTimeMinutes: totalScreenTimeTodayMinutes,
      totalScrollingMinutesToday,
      totalFocusMinutesToday,
      totalDailyAllowanceMinutes,
      remainingDailyAllowanceMinutes,
      focusScore,
      streakDays,
      completedFocusSessionsToday: todaySummary.sessionsCompleted,
      interruptionsTriggeredToday: todaySummary.interruptionsTriggered,
      challengesCompletedToday
    },
    activeSession,
    emergencyCooldown,
    targets: enrichedTargets,
    dailyUsageChart,
    aiInsights,
    preferences: {
      user: userPreferences,
      interruption: interruptionPreferences,
      notifications: notificationPreferences
    }
  };
}
