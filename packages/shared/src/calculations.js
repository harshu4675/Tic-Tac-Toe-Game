export function getDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLastNDaysKeys(days = 7, fromDate = new Date()) {
  const keys = [];
  const base = new Date(fromDate);
  base.setHours(12, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(getDateKey(d));
  }
  return keys;
}

export function parseMinutesFromTime(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return h * 60 + m;
}

export function isScheduleActiveNow(schedule, now = new Date()) {
  if (!schedule || !schedule.enabled) return false;
  const day = now.getDay();
  if (!Array.isArray(schedule.days) || !schedule.days.includes(day)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const start = parseMinutesFromTime(schedule.startTime);
  const end = parseMinutesFromTime(schedule.endTime);

  if (start <= end) {
    return currentMinutes >= start && currentMinutes < end;
  }
  return currentMinutes >= start || currentMinutes < end;
}

export function evaluateTargetStatus({ target, minutesUsedToday = 0, minutesUsedWeek = 0, now = new Date() }) {
  const dailyLimit = Math.max(1, Number(target.dailyLimitMinutes || 20));
  const weeklyLimit = Math.max(dailyLimit, Number(target.weeklyLimitMinutes || dailyLimit * 6));
  const warningPercent = Number(target.warningThresholdPercent || 80);

  const percentDailyUsed = Math.round((minutesUsedToday / dailyLimit) * 100);
  const percentWeeklyUsed = Math.round((minutesUsedWeek / weeklyLimit) * 100);
  const remainingDailyMinutes = Math.max(0, Math.round((dailyLimit - minutesUsedToday) * 10) / 10);
  const remainingWeeklyMinutes = Math.max(0, Math.round((weeklyLimit - minutesUsedWeek) * 10) / 10);

  const activeSchedule = (target.focusSchedules || []).find((s) => isScheduleActiveNow(s, now)) || null;
  const dailyExceeded = minutesUsedToday >= dailyLimit;
  const weeklyExceeded = minutesUsedWeek >= weeklyLimit;
  const warningReached = !dailyExceeded && percentDailyUsed >= warningPercent;

  let status = 'within_limit';
  if (activeSchedule) {
    status = 'scheduled_block';
  } else if (dailyExceeded || weeklyExceeded) {
    status = 'limit_exceeded';
  } else if (warningReached) {
    status = 'warning';
  }

  return {
    dailyLimitMinutes: dailyLimit,
    weeklyLimitMinutes: weeklyLimit,
    minutesUsedToday: Math.round(minutesUsedToday * 10) / 10,
    minutesUsedWeek: Math.round(minutesUsedWeek * 10) / 10,
    remainingDailyMinutes,
    remainingWeeklyMinutes,
    percentDailyUsed,
    percentWeeklyUsed,
    dailyExceeded,
    weeklyExceeded,
    warningReached,
    activeSchedule,
    shouldInterrupt: Boolean(target.enabled && (dailyExceeded || weeklyExceeded || activeSchedule)),
    status
  };
}

export function calculateFocusScore({
  totalScrollingMinutesToday = 0,
  totalDailyAllowanceMinutes = 45,
  completedFocusSessionsToday = 0,
  challengesCompletedToday = 0,
  overridesUsedToday = 0,
  streakDays = 0
}) {
  const allowance = Math.max(1, Number(totalDailyAllowanceMinutes || 45));
  const ratio = totalScrollingMinutesToday / allowance;

  let score = 88;
  if (ratio <= 0.5) {
    score += 6;
  } else if (ratio <= 1.0) {
    score -= Math.round((ratio - 0.5) * 24);
  } else {
    const overage = Math.min(2.5, ratio - 1.0);
    score -= 12 + Math.round(overage * 28);
  }

  score += Math.min(12, completedFocusSessionsToday * 4);
  score += Math.min(6, challengesCompletedToday * 2);
  score += Math.min(6, Math.floor(streakDays / 2));
  score -= overridesUsedToday * 10;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function calculateFocusStreak({ dailyTotalsByDateKey = {}, totalDailyAllowanceMinutes = 45, todayKey = getDateKey() }) {
  const allowance = Math.max(1, Number(totalDailyAllowanceMinutes || 45));
  let streak = 0;
  const cursor = new Date(`${todayKey}T12:00:00`);

  for (let i = 0; i < 365; i += 1) {
    const key = getDateKey(cursor);
    const record = dailyTotalsByDateKey[key];
    if (!record) {
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      break;
    }

    const withinLimit = Number(record.totalMinutes || 0) <= allowance;
    const hadPositiveActivity = Boolean(record.sessionsCompleted > 0 || record.hasTrackedUsage);
    if (withinLimit && hadPositiveActivity) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

export function evaluateEmergencyCooldown({ lastOverrideAt, cooldownMinutes = 15, now = new Date() }) {
  if (!lastOverrideAt) {
    return { allowed: true, remainingSeconds: 0, availableAt: null };
  }
  const last = new Date(lastOverrideAt).getTime();
  const unlockTime = last + cooldownMinutes * 60 * 1000;
  const nowMs = now.getTime();
  if (nowMs >= unlockTime) {
    return { allowed: true, remainingSeconds: 0, availableAt: null };
  }
  return {
    allowed: false,
    remainingSeconds: Math.ceil((unlockTime - nowMs) / 1000),
    availableAt: new Date(unlockTime).toISOString()
  };
}
