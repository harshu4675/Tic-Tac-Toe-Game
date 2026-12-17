import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFocusScore,
  calculateFocusStreak,
  evaluateTargetStatus,
  evaluateEmergencyCooldown,
  selectObjectsForInterruption,
  resolveEffectiveMode,
  generateChallengeSpec,
  verifyChallengeResponse,
  generateLocalAssistantReply,
  pickLocalInterruptionMessage
} from '../src/index.js';

test('evaluateTargetStatus flags warning, exceeded, and active schedule properly', () => {
  const target = {
    appKey: 'instagram',
    dailyLimitMinutes: 20,
    weeklyLimitMinutes: 120,
    warningThresholdPercent: 80,
    enabled: true,
    focusSchedules: [
      { label: 'Work', days: [new Date().getDay()], startTime: '00:00', endTime: '23:59', enabled: true }
    ]
  };
  const scheduled = evaluateTargetStatus({ target, minutesUsedToday: 5, minutesUsedWeek: 10 });
  assert.equal(scheduled.status, 'scheduled_block');
  assert.equal(scheduled.shouldInterrupt, true);

  const exceeded = evaluateTargetStatus({
    target: { ...target, focusSchedules: [] },
    minutesUsedToday: 22,
    minutesUsedWeek: 40
  });
  assert.equal(exceeded.status, 'limit_exceeded');
  assert.equal(exceeded.remainingDailyMinutes, 0);
  assert.equal(exceeded.shouldInterrupt, true);
});

test('calculateFocusScore penalizes overage and rewards completed sessions', () => {
  const good = calculateFocusScore({
    totalScrollingMinutesToday: 15,
    totalDailyAllowanceMinutes: 45,
    completedFocusSessionsToday: 2,
    challengesCompletedToday: 1,
    overridesUsedToday: 0,
    streakDays: 4
  });
  const bad = calculateFocusScore({
    totalScrollingMinutesToday: 120,
    totalDailyAllowanceMinutes: 45,
    completedFocusSessionsToday: 0,
    challengesCompletedToday: 0,
    overridesUsedToday: 2,
    streakDays: 0
  });
  assert.ok(good > 90);
  assert.ok(bad < 40);
});

test('calculateFocusStreak counts consecutive compliant days', () => {
  const streak = calculateFocusStreak({
    todayKey: '2026-12-17',
    totalDailyAllowanceMinutes: 45,
    dailyTotalsByDateKey: {
      '2026-12-17': { totalMinutes: 20, sessionsCompleted: 1, hasTrackedUsage: true },
      '2026-12-16': { totalMinutes: 35, sessionsCompleted: 0, hasTrackedUsage: true },
      '2026-12-15': { totalMinutes: 60, sessionsCompleted: 1, hasTrackedUsage: true }
    }
  });
  assert.equal(streak, 2);
});

test('evaluateEmergencyCooldown blocks override inside cooldown window', () => {
  const now = new Date('2026-12-17T10:10:00Z');
  const blocked = evaluateEmergencyCooldown({
    lastOverrideAt: '2026-12-17T10:00:00Z',
    cooldownMinutes: 15,
    now
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remainingSeconds, 300);

  const allowed = evaluateEmergencyCooldown({
    lastOverrideAt: '2026-12-17T09:40:00Z',
    cooldownMinutes: 15,
    now
  });
  assert.equal(allowed.allowed, true);
});

test('interruption engine avoids repeating recent objects and resolves random mode', () => {
  const recent = ['traffic_cone', 'brick_wall', 'alarm_clock'];
  const selected = selectObjectsForInterruption({
    recentObjectIds: recent,
    intensity: 'mild',
    recentWindowSize: 3
  });
  assert.equal(selected.length, 2);
  selected.forEach((obj) => assert.equal(recent.includes(obj.id), false));

  const resolved = resolveEffectiveMode('random', ['male_cat', 'ai_roast']);
  assert.notEqual(resolved.id, 'random');
});

test('challenge generator and verifier validate all 5 challenge types', () => {
  const math = generateChallengeSpec({ type: 'math_sprint', difficulty: 'annoying', appName: 'Instagram' });
  assert.equal(verifyChallengeResponse(math.verificationRule, math.verificationRule.expected).passed, true);
  assert.equal(verifyChallengeResponse(math.verificationRule, -999).passed, false);

  const pledge = generateChallengeSpec({ type: 'typing_pledge', difficulty: 'mild', appName: 'YouTube' });
  assert.equal(verifyChallengeResponse(pledge.verificationRule, pledge.clientData.targetPhrase).passed, true);
  assert.equal(verifyChallengeResponse(pledge.verificationRule, 'wrong text').passed, false);

  const hold = generateChallengeSpec({ type: 'breathing_hold', difficulty: 'mild' });
  assert.equal(verifyChallengeResponse(hold.verificationRule, { heldSeconds: 6 }).passed, true);
  assert.equal(verifyChallengeResponse(hold.verificationRule, { heldSeconds: 2 }).passed, false);

  const reflection = generateChallengeSpec({ type: 'goal_reflection', difficulty: 'mild' });
  assert.equal(verifyChallengeResponse(reflection.verificationRule, 'Finish my backend architecture doc').passed, true);
  assert.equal(verifyChallengeResponse(reflection.verificationRule, 'aaaaaaaaaaaaaa').passed, false);

  const seq = generateChallengeSpec({ type: 'tap_sequence', difficulty: 'mild' });
  assert.equal(verifyChallengeResponse(seq.verificationRule, seq.verificationRule.expected).passed, true);
});

test('local AI assistant responds contextually to wasted scroll time', () => {
  const res = generateLocalAssistantReply({
    userMessage: 'I wasted 2 hours on Instagram today.',
    personality: 'blunt_coach',
    stats: { totalScrollingMinutesToday: 120, totalDailyAllowanceMinutes: 45, targets: [] }
  });
  assert.match(res.reply, /120 minutes/);
  assert.ok(res.suggestedAction);
  assert.equal(res.suggestedAction.appKey, 'instagram');

  const msg = pickLocalInterruptionMessage({ appName: 'Instagram', minutesUsed: 30, limit: 20, language: 'hinglish' });
  assert.ok(msg.length > 10);
});
