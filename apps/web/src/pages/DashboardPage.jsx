import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Clock,
  Shield,
  Flame,
  Gauge,
  Plus,
  OctagonAlert,
  Play,
  Square,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useInterruptionStore } from '../store/interruptionStore.js';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  ProgressBar,
  SectionHeader
} from '../components/ui/Primitives.jsx';
import { DailyUsageChart } from '../components/charts/DailyUsageChart.jsx';

function formatCountdown(endsAt) {
  const diffSec = Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DashboardPage() {
  const queryClient = useQueryClient();
  const { openInterruption, recentObjectIds, recentModeIds, setRealtimeBanner } = useInterruptionStore();
  const [, setTick] = useState(0);
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: api.dashboard.get,
    refetchInterval: 30000
  });

  useEffect(() => {
    if (!data?.activeSession) return undefined;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [data?.activeSession]);

  const logUsageMutation = useMutation({
    mutationFn: ({ appKey, minutesDelta }) =>
      api.usage.log({ appKey, minutesDelta, platform: 'web' }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (res.evaluation?.shouldInterrupt) {
        triggerShieldMutation.mutate(vars.appKey);
      }
    }
  });

  const triggerShieldMutation = useMutation({
    mutationFn: (appKey) =>
      api.interruptions.trigger({
        appKey,
        recentObjectIds,
        recentModeIds,
        platform: 'web'
      }),
    onSuccess: (res) => {
      openInterruption(res.interruption);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const startSessionMutation = useMutation({
    mutationFn: (mode = 'focus') =>
      api.focus.start({
        mode,
        plannedDurationMinutes: 25,
        goalStatement: mode === 'strict' ? 'Strict distraction lockout' : 'Focused work sprint'
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    onError: (err) => setRealtimeBanner({ tone: 'warn', title: 'Session Notice', message: err.message })
  });

  const completeSessionMutation = useMutation({
    mutationFn: (id) => api.focus.complete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    onError: (err) => {
      if (err.code === 'STRICT_MODE_LOCKED') {
        setOverrideModalOpen(true);
      } else {
        setRealtimeBanner({ tone: 'warn', title: 'Session Notice', message: err.message });
      }
    }
  });

  const emergencyOverrideMutation = useMutation({
    mutationFn: ({ id, reason }) =>
      api.focus.emergencyOverride(id, { reason, requestedBreakMinutes: 5 }),
    onSuccess: () => {
      setOverrideModalOpen(false);
      setOverrideReason('');
      setOverrideError('');
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setOverrideError(err.message)
  });

  const applyRecommendationMutation = useMutation({
    mutationFn: ({ appKey, recommendedDailyLimitMinutes }) =>
      api.targets.update(appKey, { dailyLimitMinutes: recommendedDailyLimitMinutes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setRealtimeBanner({
        tone: 'neutral',
        title: 'Target Updated',
        message: 'Daily application limit tightened from AI recommendation.'
      });
    }
  });

  if (isLoading) {
    return <div className="py-16 text-center text-sm text-ink-muted">Loading focus dashboard...</div>;
  }

  if (error || !data) {
    return (
      <Card>
        <div className="text-sm text-red-600">Failed to load dashboard: {error?.message}</div>
      </Card>
    );
  }

  const { metrics, activeSession, emergencyCooldown, targets, dailyUsageChart, aiInsights } = data;
  const allowanceUsedPct = Math.round(
    (metrics.totalScrollingMinutesToday / Math.max(1, metrics.totalDailyAllowanceMinutes)) * 100
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Focus Overview"
        subtitle={`Daily reset date ${data.dateKey}. All shields and AI coaching active at zero cost.`}
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => triggerShieldMutation.mutate(targets[0]?.appKey || 'instagram')}
            >
              <OctagonAlert className="h-3.5 w-3.5" /> Quick Stop Scrolling
            </Button>
            {!activeSession && (
              <Button size="sm" onClick={() => startSessionMutation.mutate('focus')}>
                <Play className="h-3.5 w-3.5" /> Quick Start Focus
              </Button>
            )}
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card padding="p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Today Screen Time</span>
            <Clock className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {Math.round(metrics.todayScreenTimeMinutes)}m
          </div>
          <div className="mt-1 text-[11px] text-ink-secondary">
            {Math.round(metrics.totalFocusMinutesToday)}m focused work
          </div>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Total Scrolling</span>
            <OctagonAlert className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {Math.round(metrics.totalScrollingMinutesToday)}m
          </div>
          <div className="mt-1 text-[11px] text-ink-secondary">
            {metrics.interruptionsTriggeredToday} shields triggered today
          </div>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Remaining Allowance</span>
            <Shield className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {Math.round(metrics.remainingDailyAllowanceMinutes)}m
          </div>
          <ProgressBar
            className="mt-2"
            value={allowanceUsedPct}
            tone={allowanceUsedPct >= 100 ? 'danger' : allowanceUsedPct >= 80 ? 'warn' : 'neutral'}
          />
        </Card>

        <Card padding="p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Focus Score</span>
            <Gauge className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {metrics.focusScore}
            <span className="text-sm font-normal text-ink-muted">/100</span>
          </div>
          <div className="mt-1 text-[11px] text-ink-secondary">
            {metrics.challengesCompletedToday} challenge(s) cleared
          </div>
        </Card>

        <Card padding="p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Focus Streak</span>
            <Flame className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {metrics.streakDays}
            <span className="ml-1 text-sm font-normal text-ink-muted">days</span>
          </div>
          <div className="mt-1 text-[11px] text-ink-secondary">
            Cap: {metrics.totalDailyAllowanceMinutes}m daily
          </div>
        </Card>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left 2 Columns: Active Session + Targets */}
        <div className="space-y-5 lg:col-span-2">
          {/* Current Focus Session */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink">Current Focus Session</h2>
                  {activeSession ? (
                    <Badge tone={activeSession.mode === 'strict' ? 'danger' : 'ok'}>
                      {activeSession.mode === 'strict' ? 'Strict Mode Active' : 'Active'}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Idle</Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {activeSession
                    ? activeSession.goalStatement || 'Distraction shielding engaged for target apps.'
                    : 'Start a timed focus block to lock down Reels, Shorts, and distracting feeds.'}
                </p>
              </div>

              {activeSession ? (
                <div className="flex items-center gap-3">
                  <div className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
                    {formatCountdown(activeSession.endsAt)}
                  </div>
                  {activeSession.mode === 'strict' ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setOverrideError('');
                        setOverrideModalOpen(true);
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Emergency Override
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={completeSessionMutation.isPending}
                      onClick={() => completeSessionMutation.mutate(activeSession._id)}
                    >
                      <Square className="h-3.5 w-3.5" /> Complete
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={startSessionMutation.isPending}
                    onClick={() => startSessionMutation.mutate('strict')}
                  >
                    Start 25m Strict
                  </Button>
                  <Button
                    size="sm"
                    disabled={startSessionMutation.isPending}
                    onClick={() => startSessionMutation.mutate('focus')}
                  >
                    Start 25m Focus
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Target Applications */}
          <Card>
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div>
                <h2 className="text-sm font-semibold text-ink">Target Applications</h2>
                <p className="text-xs text-ink-secondary">
                  Daily caps enforced automatically. Log usage or test each app shield directly.
                </p>
              </div>
              <Link
                to="/targets"
                className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
              >
                Manage Targets <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {targets.length === 0 ? (
              <div className="py-8 text-center text-xs text-ink-muted">
                No target apps configured yet. Add Instagram, YouTube, or TikTok in Targets.
              </div>
            ) : (
              <div className="divide-y divide-line">
                {targets.map((target) => {
                  const tone =
                    target.status === 'limit_exceeded' || target.status === 'scheduled_block'
                      ? 'danger'
                      : target.status === 'warning'
                        ? 'warn'
                        : 'ok';
                  const statusLabel = {
                    within_limit: `${target.remainingDailyMinutes}m left`,
                    warning: `Warning (${target.percentDailyUsed}%)`,
                    limit_exceeded: 'Limit exceeded',
                    scheduled_block: 'Scheduled block'
                  }[target.status];

                  return (
                    <div
                      key={target.appKey}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-[180px] flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-ink">{target.appName}</span>
                          <Badge tone={tone}>{statusLabel}</Badge>
                          {target.strictMode && <Badge tone="neutral">Strict</Badge>}
                        </div>
                        <ProgressBar value={target.percentDailyUsed} tone={tone === 'ok' ? 'neutral' : tone} />
                        <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                          <span>
                            Today: {target.minutesUsedToday}m / {target.dailyLimitMinutes}m
                          </span>
                          <span>
                            Week: {target.minutesUsedWeek}m / {target.weeklyLimitMinutes}m
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={logUsageMutation.isPending}
                          onClick={() =>
                            logUsageMutation.mutate({ appKey: target.appKey, minutesDelta: 5 })
                          }
                        >
                          <Plus className="h-3 w-3" /> 5m
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={triggerShieldMutation.isPending}
                          onClick={() => triggerShieldMutation.mutate(target.appKey)}
                        >
                          Shield
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Daily Usage Chart + AI Insights */}
        <div className="space-y-5">
          <Card>
            <h2 className="text-sm font-semibold text-ink">Daily Scrolling Usage</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Tracked distraction minutes against your daily allowance.
            </p>
            <div className="mt-4">
              <DailyUsageChart data={dailyUsageChart} />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">AI Focus Insights</h2>
              <Link to="/assistant" className="text-xs font-medium text-ink-secondary hover:text-ink">
                Open Assistant
              </Link>
            </div>
            <div className="mt-3.5 space-y-3">
              {aiInsights.map((insight) => (
                <div
                  key={insight.id}
                  className="rounded-xl border border-line bg-surface-subtle p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{insight.title}</span>
                    {insight.severity === 'high' && <Badge tone="danger">Action</Badge>}
                  </div>
                  <p className="mt-1 leading-relaxed text-ink-secondary">{insight.summary}</p>
                  {insight.recommendation && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="mt-2.5"
                      disabled={applyRecommendationMutation.isPending}
                      onClick={() => applyRecommendationMutation.mutate(insight.recommendation)}
                    >
                      Set {insight.recommendation.appName} to{' '}
                      {insight.recommendation.recommendedDailyLimitMinutes}m/day
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Emergency Override Modal */}
      <Modal
        open={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        title="Strict Mode Emergency Override"
        subtitle="Overriding ends your active strict focus session, reduces today's Focus Score, and starts an emergency cooldown."
      >
        <div className="space-y-4">
          {!emergencyCooldown.allowed ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              Emergency override cooldown is currently active. Try again in{' '}
              {Math.ceil(emergencyCooldown.remainingSeconds / 60)} minute(s).
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                emergencyOverrideMutation.mutate({
                  id: activeSession._id,
                  reason: overrideReason
                });
              }}
              className="space-y-4"
            >
              <Input
                label="State your legitimate reason (minimum 5 characters)"
                required
                minLength={5}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Example: Need to reply to an urgent client message"
              />
              {overrideError && (
                <div className="text-xs text-red-600 dark:text-red-400">{overrideError}</div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setOverrideModalOpen(false)}>
                  Keep Focusing
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  disabled={emergencyOverrideMutation.isPending || overrideReason.trim().length < 5}
                >
                  Confirm Override
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
}
