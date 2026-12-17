import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight, Shield, Smartphone, Lock } from 'lucide-react';
import { DISTRACTING_APP_CATALOG, PLATFORM_PERMISSIONS, IOS_PLATFORM_LIMITATIONS } from '@scrollblock/config';
import { INTERRUPTION_MODES } from '@scrollblock/shared';
import { api } from '../lib/api.js';
import { useAuthStore } from '../store/authStore.js';
import { Badge, Button, Card, Input, Select } from '../components/ui/Primitives.jsx';
import { MaleCatCharacter } from '../components/illustrations/MaleCatCharacter.jsx';

const STEP_LABELS = [
  'Welcome',
  'Purpose',
  'Select Apps',
  'Daily Targets',
  'Interruption Mode',
  'Permissions',
  'First Session'
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setOnboardingCompleted = useAuthStore((s) => s.setOnboardingCompleted);

  const [step, setStep] = useState(0);
  const [selectedKeys, setSelectedKeys] = useState(['instagram', 'youtube', 'tiktok', 'facebook']);
  const [limits, setLimits] = useState(() => {
    const map = {};
    DISTRACTING_APP_CATALOG.forEach((app) => {
      map[app.appKey] = {
        dailyLimitMinutes: app.defaultDailyLimitMinutes,
        weeklyLimitMinutes: app.defaultWeeklyLimitMinutes,
        strictMode: app.appKey === 'instagram'
      };
    });
    return map;
  });
  const [totalEntertainmentMinutes, setTotalEntertainmentMinutes] = useState(45);
  const [interruptionMode, setInterruptionMode] = useState('male_cat');
  const [intensity, setIntensity] = useState('annoying');
  const [language, setLanguage] = useState('mixed');
  const [startFocusNow, setStartFocusNow] = useState(true);
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [error, setError] = useState('');

  const completeMutation = useMutation({
    mutationFn: (payload) => api.dashboard.completeOnboarding(payload),
    onSuccess: () => {
      setOnboardingCompleted(true);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate('/');
    },
    onError: (err) => setError(err.message || 'Could not complete onboarding.')
  });

  function toggleApp(appKey) {
    setSelectedKeys((prev) =>
      prev.includes(appKey)
        ? prev.length > 1
          ? prev.filter((k) => k !== appKey)
          : prev
        : [...prev, appKey]
    );
  }

  function handleFinish() {
    setError('');
    const targets = selectedKeys.map((key) => {
      const meta = DISTRACTING_APP_CATALOG.find((c) => c.appKey === key);
      const cfg = limits[key] || { dailyLimitMinutes: 20, weeklyLimitMinutes: 120, strictMode: false };
      return {
        appKey: meta.appKey,
        appName: meta.appName,
        platform: 'all',
        androidPackage: meta.androidPackage,
        iosBundleId: meta.iosBundleId,
        category: meta.category,
        dailyLimitMinutes: Number(cfg.dailyLimitMinutes) || 20,
        weeklyLimitMinutes: Number(cfg.weeklyLimitMinutes) || Number(cfg.dailyLimitMinutes) * 6,
        warningThresholdPercent: 80,
        strictMode: Boolean(cfg.strictMode),
        enabled: true
      };
    });

    completeMutation.mutate({
      targets,
      totalDailyEntertainmentLimitMinutes: Number(totalEntertainmentMinutes) || 45,
      interruptionMode,
      intensity,
      language,
      startInitialFocusSession: startFocusNow,
      initialFocusMinutes: Number(focusMinutes) || 25
    });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-8">
      <div className="w-full max-w-2xl space-y-5">
        {/* Progress Indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="font-semibold text-ink">
              Step {step + 1} of {STEP_LABELS.length}: {STEP_LABELS[step]}
            </span>
            <span className="font-mono">{Math.round(((step + 1) / STEP_LABELS.length) * 100)}%</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {STEP_LABELS.map((label, idx) => (
              <div
                key={label}
                className={`h-1 rounded-full transition-colors ${
                  idx <= step ? 'bg-accent' : 'bg-surface-muted'
                }`}
              />
            ))}
          </div>
        </div>

        <Card padding="p-6 sm:p-8">
          {step === 0 && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent font-mono text-sm font-bold text-accent-foreground">
                SB
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">
                  Welcome to ScrollBlock AI
                </h1>
                <p className="mx-auto max-w-md text-sm text-ink-secondary">
                  A serious digital focus system designed to interrupt mindless Reels, Shorts, and
                  infinite feeds with intentional visual friction.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface-subtle px-3.5 py-2 text-xs text-ink-secondary">
                <Shield className="h-3.5 w-3.5 text-ink" />
                <span>100% Free Forever. Zero paywalls, zero subscriptions, full privacy control.</span>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Why friction beats willpower</h2>
              <p className="text-sm leading-relaxed text-ink-secondary">
                Short-form video algorithms are engineered to erase your awareness of time. Passive
                reminders are easy to ignore. ScrollBlock AI uses hard daily limits paired with
                unignorable characters, stubborn screen blockers, and micro-challenges so leaving a
                feed becomes easier than staying on it.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { title: '1. Track Targets', text: 'Set exact daily and weekly minute caps per distracting app.' },
                  { title: '2. Interrupt Fast', text: 'Trigger Male Cat, Random Objects, or Focus Challenges on breach.' },
                  { title: '3. Build Streaks', text: 'Review AI scroll insights and steadily tighten daily allowances.' }
                ].map((item) => (
                  <div key={item.title} className="rounded-xl border border-line bg-surface-subtle p-3.5">
                    <div className="text-xs font-semibold text-ink">{item.title}</div>
                    <p className="mt-1 text-xs text-ink-secondary">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">Select distracting applications</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Choose the apps where Reels, Shorts, or infinite feeds steal your focus.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {DISTRACTING_APP_CATALOG.map((app) => {
                  const active = selectedKeys.includes(app.appKey);
                  return (
                    <button
                      key={app.appKey}
                      type="button"
                      onClick={() => toggleApp(app.appKey)}
                      className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-ink bg-surface-subtle'
                          : 'border-line bg-surface hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface font-mono text-xs font-semibold text-ink">
                          {app.monogram}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-ink">{app.appName}</div>
                          <div className="text-[11px] text-ink-muted">
                            Suggested: {app.defaultDailyLimitMinutes}m/day
                          </div>
                        </div>
                      </div>
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          active
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-line-strong'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">Configure daily targets</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Once a target is exceeded, ScrollBlock AI activates your chosen interruption mode.
                </p>
              </div>

              <Input
                label="Total Daily Entertainment Budget (minutes across all selected apps)"
                type="number"
                min={5}
                max={720}
                value={totalEntertainmentMinutes}
                onChange={(e) => setTotalEntertainmentMinutes(e.target.value)}
              />

              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {selectedKeys.map((key) => {
                  const meta = DISTRACTING_APP_CATALOG.find((c) => c.appKey === key);
                  const cfg = limits[key];
                  return (
                    <div
                      key={key}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle p-3"
                    >
                      <div className="min-w-[120px] text-sm font-medium text-ink">{meta.appName}</div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-xs text-ink-secondary">
                          <span>Daily (m)</span>
                          <input
                            type="number"
                            min={1}
                            max={720}
                            value={cfg.dailyLimitMinutes}
                            onChange={(e) =>
                              setLimits((prev) => ({
                                ...prev,
                                [key]: { ...prev[key], dailyLimitMinutes: Number(e.target.value) }
                              }))
                            }
                            className="w-16 rounded-md border border-line bg-surface px-2 py-1 text-xs font-mono text-ink"
                          />
                        </label>
                        <label className="flex items-center gap-1.5 text-xs text-ink-secondary">
                          <input
                            type="checkbox"
                            checked={cfg.strictMode}
                            onChange={(e) =>
                              setLimits((prev) => ({
                                ...prev,
                                [key]: { ...prev[key], strictMode: e.target.checked }
                              }))
                            }
                          />
                          <span>Strict</span>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">Select interruption mode</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Every mode is free and customizable at any time from the Focus Studio.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {INTERRUPTION_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInterruptionMode(m.id)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      interruptionMode === m.id
                        ? 'border-ink bg-surface-subtle'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">{m.name}</span>
                      {interruptionMode === m.id && <Badge tone="solid">Selected</Badge>}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                      {m.description}
                    </p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
                <Select
                  label="Irritation Intensity"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value)}
                  options={[
                    { value: 'mild', label: 'Mild (gentle friction)' },
                    { value: 'annoying', label: 'Annoying (recommended)' },
                    { value: 'relentless', label: 'Relentless (maximum friction)' }
                  ]}
                />
                <Select
                  label="Roast Copy Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  options={[
                    { value: 'mixed', label: 'Mixed (English + Hinglish)' },
                    { value: 'en', label: 'English Only' },
                    { value: 'hinglish', label: 'Hinglish Only' }
                  ]}
                />
              </div>

              {interruptionMode === 'male_cat' && (
                <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-subtle p-3">
                  <MaleCatCharacter expression="judging" staringEnabled movementEnabled={false} size={72} />
                  <div className="text-xs text-ink-secondary">
                    <div className="font-medium text-ink">Live preview: Milo the Anti-Scroll Cat</div>
                    Move your pointer — his eyes track you whenever your scrolling limit is exceeded.
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">Platform permissions transparency</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  ScrollBlock AI requests only OS-supported permissions on mobile. Zero screen
                  recording, zero hidden surveillance, zero video content spying.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-line bg-surface-subtle p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <Smartphone className="h-4 w-4" /> Android App Permissions
                  </div>
                  {PLATFORM_PERMISSIONS.android.slice(0, 3).map((p) => (
                    <div key={p.id} className="space-y-0.5 text-[11px]">
                      <div className="font-medium text-ink">{p.title}</div>
                      <p className="text-ink-secondary">{p.purpose}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 rounded-xl border border-line bg-surface-subtle p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <Lock className="h-4 w-4" /> iOS Screen Time APIs
                  </div>
                  {PLATFORM_PERMISSIONS.ios.map((p) => (
                    <div key={p.id} className="space-y-0.5 text-[11px]">
                      <div className="font-medium text-ink">{p.title}</div>
                      <p className="text-ink-secondary">{p.purpose}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-line bg-surface p-3 text-[11px] text-ink-muted">
                iOS note: {IOS_PLATFORM_LIMITATIONS[0]} {IOS_PLATFORM_LIMITATIONS[1]}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">Start your first focus session</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Lock in your setup right now with an immediate focus block across your{' '}
                  {selectedKeys.length} selected applications.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-line bg-surface-subtle p-4">
                <label className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={startFocusNow}
                    onChange={(e) => setStartFocusNow(e.target.checked)}
                  />
                  <span>Launch initial focus session immediately</span>
                </label>

                {startFocusNow && (
                  <Input
                    label="Session Duration (minutes)"
                    type="number"
                    min={5}
                    max={180}
                    value={focusMinutes}
                    onChange={(e) => setFocusMinutes(e.target.value)}
                  />
                )}
              </div>

              {error && (
                <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-7 flex items-center justify-between border-t border-line pt-4">
            <Button
              variant="ghost"
              disabled={step === 0 || completeMutation.isPending}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>

            {step < STEP_LABELS.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)}>
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button disabled={completeMutation.isPending} onClick={handleFinish}>
                {completeMutation.isPending ? 'Saving setup...' : 'Launch ScrollBlock AI'}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
