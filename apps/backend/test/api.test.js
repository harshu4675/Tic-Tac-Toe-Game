import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDatabase, disconnectDatabase } from '../src/db/connection.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, json };
}

test.before(async () => {
  await connectDatabase({ mongodbUri: '', sqlitePath: ':memory:' });
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
});

test('full end-to-end ScrollBlock AI backend workflow', async () => {
  const health = await api('/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.data.policy.allFeaturesFree, true);

  const reg = await api('/auth/register', {
    method: 'POST',
    body: {
      email: 'focus.engineer@example.com',
      password: 'StrongPassword123',
      displayName: 'Aarav Patel'
    }
  });
  assert.equal(reg.status, 201);
  let { accessToken, refreshToken } = reg.json.data;
  assert.ok(accessToken);
  assert.ok(refreshToken);

  const rotated = await api('/auth/refresh', {
    method: 'POST',
    body: { refreshToken }
  });
  assert.equal(rotated.status, 200);
  const oldRefresh = refreshToken;
  accessToken = rotated.json.data.accessToken;
  refreshToken = rotated.json.data.refreshToken;

  const reuseOld = await api('/auth/refresh', {
    method: 'POST',
    body: { refreshToken: oldRefresh }
  });
  assert.equal(reuseOld.status, 401);

  const onboarding = await api('/dashboard/onboarding', {
    method: 'POST',
    token: accessToken,
    body: {
      targets: [
        {
          appKey: 'instagram',
          appName: 'Instagram',
          dailyLimitMinutes: 20,
          weeklyLimitMinutes: 120,
          warningThresholdPercent: 80,
          strictMode: true
        },
        {
          appKey: 'youtube',
          appName: 'YouTube',
          dailyLimitMinutes: 30,
          weeklyLimitMinutes: 180,
          warningThresholdPercent: 80,
          strictMode: false
        }
      ],
      totalDailyEntertainmentLimitMinutes: 45,
      interruptionMode: 'male_cat',
      intensity: 'annoying',
      language: 'mixed',
      startInitialFocusSession: true,
      initialFocusMinutes: 25
    }
  });
  assert.equal(onboarding.status, 201);
  assert.equal(onboarding.json.data.snapshot.targets.length, 2);
  const activeSessionId = onboarding.json.data.initialSession._id;
  assert.ok(activeSessionId);

  const completeInitial = await api(`/focus/${activeSessionId}/complete`, {
    method: 'POST',
    token: accessToken
  });
  assert.equal(completeInitial.status, 200);

  const strictSession = await api('/focus/start', {
    method: 'POST',
    token: accessToken,
    body: {
      mode: 'strict',
      plannedDurationMinutes: 30,
      targetAppKeys: ['instagram', 'youtube'],
      goalStatement: 'Ship API endpoints'
    }
  });
  assert.equal(strictSession.status, 201);
  const strictId = strictSession.json.data.session._id;

  const blockedEarlyEnd = await api(`/focus/${strictId}/complete`, {
    method: 'POST',
    token: accessToken
  });
  assert.equal(blockedEarlyEnd.status, 403);

  const overrideRes = await api(`/focus/${strictId}/emergency-override`, {
    method: 'POST',
    token: accessToken,
    body: { reason: 'Urgent client message on social inbox', requestedBreakMinutes: 5 }
  });
  assert.equal(overrideRes.status, 200);
  assert.equal(overrideRes.json.data.emergencyCooldown.allowed, false);

  const secondStrict = await api('/focus/start', {
    method: 'POST',
    token: accessToken,
    body: { mode: 'strict', plannedDurationMinutes: 20, targetAppKeys: ['instagram'] }
  });
  const secondOverrideBlocked = await api(
    `/focus/${secondStrict.json.data.session._id}/emergency-override`,
    {
      method: 'POST',
      token: accessToken,
      body: { reason: 'Trying to bypass cooldown immediately' }
    }
  );
  assert.equal(secondOverrideBlocked.status, 429);

  const log1 = await api('/usage/log', {
    method: 'POST',
    token: accessToken,
    body: { appKey: 'instagram', minutesDelta: 22, platform: 'android' }
  });
  assert.equal(log1.status, 200);
  assert.equal(log1.json.data.evaluation.dailyExceeded, true);
  assert.equal(log1.json.data.evaluation.shouldInterrupt, true);

  const triggerCat = await api('/interruptions/trigger', {
    method: 'POST',
    token: accessToken,
    body: { appKey: 'instagram', modeOverride: 'male_cat' }
  });
  assert.equal(triggerCat.status, 200);
  assert.equal(triggerCat.json.data.interruption.effectiveMode, 'male_cat');
  assert.ok(triggerCat.json.data.interruption.catBehavior);
  assert.ok(triggerCat.json.data.interruption.challenge);

  const triggerObjects = await api('/interruptions/trigger', {
    method: 'POST',
    token: accessToken,
    body: {
      appKey: 'youtube',
      modeOverride: 'random_object',
      recentObjectIds: ['traffic_cone', 'brick_wall', 'alarm_clock']
    }
  });
  assert.equal(triggerObjects.status, 200);
  assert.equal(triggerObjects.json.data.interruption.objects.length, 3);
  triggerObjects.json.data.interruption.objects.forEach((o) => {
    assert.equal(['traffic_cone', 'brick_wall', 'alarm_clock'].includes(o.id), false);
  });

  await api('/interruptions/preferences', {
    method: 'PATCH',
    token: accessToken,
    body: { challengeConfig: { defaultType: 'typing_pledge', difficulty: 'mild' } }
  });
  const triggerChallenge = await api('/interruptions/trigger', {
    method: 'POST',
    token: accessToken,
    body: { appKey: 'youtube', modeOverride: 'focus_challenge' }
  });
  const challenge = triggerChallenge.json.data.interruption.challenge;
  assert.ok(challenge);

  const badAttempt = await api('/interruptions/challenges/submit', {
    method: 'POST',
    token: accessToken,
    body: { challengeId: challenge.id, response: 'wrong answer', durationSeconds: 2 }
  });
  assert.equal(badAttempt.json.data.passed, false);

  const goodAttempt = await api('/interruptions/challenges/submit', {
    method: 'POST',
    token: accessToken,
    body: {
      challengeId: challenge.id,
      response: challenge.clientData.targetPhrase,
      durationSeconds: 7
    }
  });
  assert.equal(goodAttempt.json.data.passed, true);

  const aiNoContext = await api('/ai/chat', {
    method: 'POST',
    token: accessToken,
    body: { message: 'Give me my focus summary for today' }
  });
  assert.equal(aiNoContext.status, 200);
  assert.equal(aiNoContext.json.data.contextShared, false);

  await api('/preferences/user', {
    method: 'PATCH',
    token: accessToken,
    body: { privacySettings: { allowAiUsageContext: true } }
  });

  const aiWithContext = await api('/ai/chat', {
    method: 'POST',
    token: accessToken,
    body: { message: 'I wasted 2 hours on Instagram today.' }
  });
  assert.equal(aiWithContext.status, 200);
  assert.equal(aiWithContext.json.data.contextShared, true);
  assert.match(aiWithContext.json.data.assistantMessage.content, /120 minutes/);

  const exported = await api('/privacy/export', { token: accessToken });
  assert.equal(exported.status, 200);
  assert.equal(exported.json.data.appTargets.length, 2);

  const deleted = await api('/privacy/account', { method: 'DELETE', token: accessToken });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.json.data.accountDeleted, true);

  const afterDelete = await api('/auth/me', { token: accessToken });
  assert.equal(afterDelete.status, 401);
});
