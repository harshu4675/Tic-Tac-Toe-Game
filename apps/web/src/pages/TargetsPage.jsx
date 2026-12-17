import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Clock, RotateCcw, Shield } from 'lucide-react';
import { DISTRACTING_APP_CATALOG } from '@scrollblock/config';
import { api } from '../lib/api.js';
import { useInterruptionStore } from '../store/interruptionStore.js';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  ProgressBar,
  SectionHeader,
  Select,
  Toggle
} from '../components/ui/Primitives.jsx';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function TargetsPage() {
  const queryClient = useQueryClient();
  const { openInterruption, recentObjectIds, recentModeIds } = useInterruptionStore();
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [newApp, setNewApp] = useState({
    appKey: '',
    appName: '',
    category: 'short_video',
    dailyLimitMinutes: 20,
    weeklyLimitMinutes: 120,
    warningThresholdPercent: 80,
    strictMode: false
  });
  const [newSchedule, setNewSchedule] = useState({
    label: 'Work Hours',
    days: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '17:00',
    enabled: true
  });
  const [formError, setFormError] = useState('');

  const { data: targetsData, isLoading } = useQuery({
    queryKey: ['targets'],
    queryFn: api.targets.list
  });

  const { data: historyData } = useQuery({
    queryKey: ['usage-history'],
    queryFn: () => api.usage.history(7)
  });

  const updateBudgetMutation = useMutation({
    mutationFn: (minutes) =>
      api.preferences.updateUser({ totalDailyEntertainmentLimitMinutes: Number(minutes) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const createTargetMutation = useMutation({
    mutationFn: (payload) => api.targets.create(payload),
    onSuccess: () => {
      setAddModalOpen(false);
      setFormError('');
      setNewApp({
        appKey: '',
        appName: '',
        category: 'short_video',
        dailyLimitMinutes: 20,
        weeklyLimitMinutes: 120,
        warningThresholdPercent: 80,
        strictMode: false
      });
      queryClient.invalidateQueries({ queryKey: ['targets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setFormError(err.message)
  });

  const updateTargetMutation = useMutation({
    mutationFn: ({ appKey, patch }) => api.targets.update(appKey, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const deleteTargetMutation = useMutation({
    mutationFn: (appKey) => api.targets.remove(appKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const resetTodayMutation = useMutation({
    mutationFn: api.usage.resetToday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['usage-history'] });
    }
  });

  const triggerShieldMutation = useMutation({
    mutationFn: (appKey) =>
      api.interruptions.trigger({ appKey, recentObjectIds, recentModeIds, platform: 'web' }),
    onSuccess: (res) => openInterruption(res.interruption)
  });

  const targets = targetsData?.targets || [];
  const existingKeys = new Set(targets.map((t) => t.appKey));
  const catalogSuggestions = DISTRACTING_APP_CATALOG.filter((c) => !existingKeys.has(c.appKey));

  function handleSaveSchedule(e) {
    e.preventDefault();
    if (!scheduleTarget) return;
    const nextSchedules = [...(scheduleTarget.focusSchedules || []), newSchedule];
    updateTargetMutation.mutate({
      appKey: scheduleTarget.appKey,
      patch: { focusSchedules: nextSchedules }
    });
    setScheduleTarget(null);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Target-Based App Limits"
        subtitle="Configure daily limits, weekly budgets, strict mode, and scheduled focus windows per application."
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={resetTodayMutation.isPending}
              onClick={() => resetTodayMutation.mutate()}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Today
            </Button>
            <Button size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add App Target
            </Button>
          </div>
        }
      />

      {/* Total Daily Entertainment Cap */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">Total Daily Entertainment Budget</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Combined allowance across Instagram, YouTube, TikTok, Facebook, and all tracked apps.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={5}
              max={720}
              defaultValue={targetsData?.totalDailyEntertainmentLimitMinutes || 45}
              key={targetsData?.totalDailyEntertainmentLimitMinutes}
              onBlur={(e) => {
                const val = Number(e.target.value);
                if (val >= 5 && val <= 720) updateBudgetMutation.mutate(val);
              }}
              className="w-20 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-sm text-ink"
            />
            <span className="text-xs text-ink-muted">minutes / day</span>
          </div>
        </div>
      </Card>

      {/* Targets Grid */}
      {isLoading ? (
        <div className="py-10 text-center text-xs text-ink-muted">Loading app targets...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {targets.map((target) => {
            const tone =
              target.status === 'limit_exceeded' || target.status === 'scheduled_block'
                ? 'danger'
                : target.status === 'warning'
                  ? 'warn'
                  : 'ok';

            return (
              <Card key={target.appKey} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink">{target.appName}</h3>
                        <Badge tone={tone}>
                          {target.dailyExceeded
                            ? 'Exceeded'
                            : target.activeSchedule
                              ? 'Schedule Active'
                              : `${target.remainingDailyMinutes}m left`}
                        </Badge>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                        {target.androidPackage || target.appKey}
                      </div>
                    </div>
                    <Toggle
                      checked={target.enabled}
                      onChange={(enabled) =>
                        updateTargetMutation.mutate({ appKey: target.appKey, patch: { enabled } })
                      }
                    />
                  </div>

                  <ProgressBar value={target.percentDailyUsed} tone={tone === 'ok' ? 'neutral' : tone} />

                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1 text-[11px] text-ink-muted">
                      <span>Daily (m)</span>
                      <input
                        type="number"
                        min={1}
                        max={720}
                        defaultValue={target.dailyLimitMinutes}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v >= 1 && v !== target.dailyLimitMinutes) {
                            updateTargetMutation.mutate({
                              appKey: target.appKey,
                              patch: { dailyLimitMinutes: v }
                            });
                          }
                        }}
                        className="w-full rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs text-ink"
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-ink-muted">
                      <span>Weekly (m)</span>
                      <input
                        type="number"
                        min={5}
                        max={5040}
                        defaultValue={target.weeklyLimitMinutes}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v >= 5 && v !== target.weeklyLimitMinutes) {
                            updateTargetMutation.mutate({
                              appKey: target.appKey,
                              patch: { weeklyLimitMinutes: v }
                            });
                          }
                        }}
                        className="w-full rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs text-ink"
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-ink-muted">
                      <span>Warn (%)</span>
                      <input
                        type="number"
                        min={50}
                        max={99}
                        defaultValue={target.warningThresholdPercent}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v >= 50 && v <= 99 && v !== target.warningThresholdPercent) {
                            updateTargetMutation.mutate({
                              appKey: target.appKey,
                              patch: { warningThresholdPercent: v }
                            });
                          }
                        }}
                        className="w-full rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs text-ink"
                      />
                    </label>
                  </div>

                  {/* Schedules list */}
                  <div className="space-y-1.5 border-t border-line pt-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-ink-secondary">Focus Schedules</span>
                      <button
                        type="button"
                        onClick={() => setScheduleTarget(target)}
                        className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                      >
                        <Clock className="h-3 w-3" /> Add Schedule
                      </button>
                    </div>
                    {(target.focusSchedules || []).length === 0 ? (
                      <div className="text-[11px] text-ink-muted">
                        No scheduled lockout blocks. Enforces daily and weekly caps only.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {target.focusSchedules.map((sch) => (
                          <div
                            key={sch.id}
                            className="flex items-center justify-between rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-[11px]"
                          >
                            <div>
                              <span className="font-medium text-ink">{sch.label}</span>
                              <span className="ml-2 font-mono text-ink-muted">
                                {sch.startTime}-{sch.endTime} ({sch.days.map((d) => DAY_LABELS[d]).join(', ')})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateTargetMutation.mutate({
                                  appKey: target.appKey,
                                  patch: {
                                    focusSchedules: target.focusSchedules.filter((s) => s.id !== sch.id)
                                  }
                                })
                              }
                              className="text-ink-muted hover:text-red-600"
                              aria-label="Remove schedule"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-line pt-3">
                  <label className="flex items-center gap-2 text-xs text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={target.strictMode}
                      onChange={(e) =>
                        updateTargetMutation.mutate({
                          appKey: target.appKey,
                          patch: { strictMode: e.target.checked }
                        })
                      }
                    />
                    <span>Strict mode (requires challenge)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => triggerShieldMutation.mutate(target.appKey)}
                    >
                      <Shield className="h-3.5 w-3.5" /> Test
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteTargetMutation.mutate(target.appKey)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-ink-muted" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 7-Day Usage History */}
      <Card>
        <h2 className="text-sm font-semibold text-ink">7-Day Usage History</h2>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Daily aggregate scrolling totals and shield triggers across tracked apps.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Total Scrolling</th>
                <th className="pb-2 font-medium">Interruptions</th>
                <th className="pb-2 font-medium">Tracked Apps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(historyData?.history || []).slice().reverse().map((day) => (
                <tr key={day.dateKey}>
                  <td className="py-2.5 font-mono text-ink">{day.dateKey}</td>
                  <td className="py-2.5 font-mono text-ink">{Math.round(day.totalMinutes)}m</td>
                  <td className="py-2.5 font-mono text-ink-secondary">{day.interruptions}</td>
                  <td className="py-2.5 text-ink-secondary">
                    {day.apps.length
                      ? day.apps.map((a) => `${a.appName} (${Math.round(a.minutesUsed)}m)`).join(', ')
                      : 'No usage recorded'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Target Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Distracting Application Target"
        subtitle="Select from the catalog or add any custom distracting app."
      >
        <div className="space-y-4">
          {catalogSuggestions.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-ink-secondary">Quick Add from Catalog</div>
              <div className="flex flex-wrap gap-1.5">
                {catalogSuggestions.map((item) => (
                  <button
                    key={item.appKey}
                    type="button"
                    onClick={() =>
                      setNewApp({
                        appKey: item.appKey,
                        appName: item.appName,
                        category: item.category,
                        androidPackage: item.androidPackage,
                        iosBundleId: item.iosBundleId,
                        dailyLimitMinutes: item.defaultDailyLimitMinutes,
                        weeklyLimitMinutes: item.defaultWeeklyLimitMinutes,
                        warningThresholdPercent: 80,
                        strictMode: false
                      })
                    }
                    className="rounded-lg border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink hover:border-ink"
                  >
                    + {item.appName}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createTargetMutation.mutate({
                ...newApp,
                appKey: newApp.appKey || newApp.appName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                dailyLimitMinutes: Number(newApp.dailyLimitMinutes),
                weeklyLimitMinutes: Number(newApp.weeklyLimitMinutes),
                warningThresholdPercent: Number(newApp.warningThresholdPercent)
              });
            }}
            className="space-y-3"
          >
            <Input
              label="Application Name"
              required
              value={newApp.appName}
              onChange={(e) => setNewApp((p) => ({ ...p, appName: e.target.value }))}
              placeholder="Instagram"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Daily Limit (minutes)"
                type="number"
                min={1}
                max={720}
                required
                value={newApp.dailyLimitMinutes}
                onChange={(e) => setNewApp((p) => ({ ...p, dailyLimitMinutes: e.target.value }))}
              />
              <Input
                label="Weekly Limit (minutes)"
                type="number"
                min={5}
                max={5040}
                required
                value={newApp.weeklyLimitMinutes}
                onChange={(e) => setNewApp((p) => ({ ...p, weeklyLimitMinutes: e.target.value }))}
              />
            </div>
            <Select
              label="Category"
              value={newApp.category}
              onChange={(e) => setNewApp((p) => ({ ...p, category: e.target.value }))}
              options={[
                { value: 'short_video', label: 'Short Video (Reels / Shorts / TikTok)' },
                { value: 'social_feed', label: 'Social Feed' },
                { value: 'messaging_feed', label: 'Messaging / Stories' },
                { value: 'entertainment', label: 'Entertainment' },
                { value: 'other', label: 'Other' }
              ]}
            />
            {formError && <div className="text-xs text-red-600">{formError}</div>}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createTargetMutation.isPending}>
                Save Target
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Add Focus Schedule Modal */}
      <Modal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title={`Add Focus Schedule for ${scheduleTarget?.appName || ''}`}
        subtitle="Automatically activates your interruption shield during these hours."
      >
        <form onSubmit={handleSaveSchedule} className="space-y-4">
          <Input
            label="Schedule Label"
            required
            value={newSchedule.label}
            onChange={(e) => setNewSchedule((p) => ({ ...p, label: e.target.value }))}
          />
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-ink-secondary">Active Days</span>
            <div className="flex flex-wrap gap-1.5">
              {DAY_LABELS.map((label, dayIdx) => {
                const picked = newSchedule.days.includes(dayIdx);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      setNewSchedule((prev) => ({
                        ...prev,
                        days: picked
                          ? prev.days.length > 1
                            ? prev.days.filter((d) => d !== dayIdx)
                            : prev.days
                          : [...prev.days, dayIdx].sort()
                      }))
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      picked
                        ? 'border-accent bg-accent text-accent-foreground'
                        : 'border-line bg-surface text-ink-secondary'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Time (24h)"
              type="time"
              required
              value={newSchedule.startTime}
              onChange={(e) => setNewSchedule((p) => ({ ...p, startTime: e.target.value }))}
            />
            <Input
              label="End Time (24h)"
              type="time"
              required
              value={newSchedule.endTime}
              onChange={(e) => setNewSchedule((p) => ({ ...p, endTime: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setScheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
