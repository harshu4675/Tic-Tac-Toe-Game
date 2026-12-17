import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Play, ShieldAlert, Sliders } from 'lucide-react';
import { INTERRUPTION_MODES, OBJECT_REGISTRY, CHALLENGE_TYPES } from '@scrollblock/shared';
import { api } from '../lib/api.js';
import { useInterruptionStore } from '../store/interruptionStore.js';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeader,
  Select,
  Toggle
} from '../components/ui/Primitives.jsx';
import { MaleCatCharacter } from '../components/illustrations/MaleCatCharacter.jsx';
import { RegistryObjectGraphic } from '../components/illustrations/RegistryObjectGraphic.jsx';

export function FocusStudioPage() {
  const queryClient = useQueryClient();
  const { openInterruption, recentObjectIds, recentModeIds, setRealtimeBanner } = useInterruptionStore();

  const [sessionForm, setSessionForm] = useState({
    mode: 'focus',
    plannedDurationMinutes: 25,
    goalStatement: ''
  });

  const { data: prefsData } = useQuery({
    queryKey: ['interruption-prefs'],
    queryFn: api.interruptions.getPreferences
  });

  const { data: historyData } = useQuery({
    queryKey: ['focus-history'],
    queryFn: api.focus.history
  });

  const updatePrefsMutation = useMutation({
    mutationFn: (patch) => api.interruptions.updatePreferences(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interruption-prefs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const startSessionMutation = useMutation({
    mutationFn: (payload) => api.focus.start(payload),
    onSuccess: () => {
      setSessionForm((p) => ({ ...p, goalStatement: '' }));
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['focus-history'] });
      setRealtimeBanner({
        tone: 'neutral',
        title: 'Focus Session Started',
        message: 'Distraction targets are now actively guarded.'
      });
    },
    onError: (err) => setRealtimeBanner({ tone: 'warn', title: 'Session Notice', message: err.message })
  });

  const triggerMutation = useMutation({
    mutationFn: (modeOverride) =>
      api.interruptions.trigger({
        appKey: 'instagram',
        modeOverride,
        recentObjectIds,
        recentModeIds,
        platform: 'web'
      }),
    onSuccess: (res) => openInterruption(res.interruption)
  });

  const prefs = prefsData?.preferences;
  const disabledObjectIds = prefs?.objectRegistryConfig?.disabledObjectIds || [];

  function toggleObjectEnabled(objectId) {
    const next = disabledObjectIds.includes(objectId)
      ? disabledObjectIds.filter((id) => id !== objectId)
      : [...disabledObjectIds, objectId];
    updatePrefsMutation.mutate({
      objectRegistryConfig: { disabledObjectIds: next }
    });
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Focus Sessions & Interruption Engine"
        subtitle="Customize every visual interruption mode, Male Cat behavior, reusable blocker registry, and interactive focus challenges."
        action={
          <Button
            size="sm"
            disabled={triggerMutation.isPending}
            onClick={() => triggerMutation.mutate(undefined)}
          >
            <ShieldAlert className="h-3.5 w-3.5" /> Test Active Shield
          </Button>
        }
      />

      {/* Session Launcher */}
      <Card>
        <div className="flex items-center gap-2">
          <Play className="h-4 w-4 text-ink" />
          <h2 className="text-sm font-semibold text-ink">Launch Focus Session</h2>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startSessionMutation.mutate({
              mode: sessionForm.mode,
              plannedDurationMinutes: Number(sessionForm.plannedDurationMinutes),
              goalStatement: sessionForm.goalStatement
            });
          }}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4 md:items-end"
        >
          <Select
            label="Session Mode"
            value={sessionForm.mode}
            onChange={(e) => setSessionForm((p) => ({ ...p, mode: e.target.value }))}
            options={[
              { value: 'focus', label: 'Standard Focus' },
              { value: 'strict', label: 'Strict Mode (override locked)' },
              { value: 'break', label: 'Timed Break' }
            ]}
          />
          <Input
            label="Duration (minutes)"
            type="number"
            min={5}
            max={360}
            value={sessionForm.plannedDurationMinutes}
            onChange={(e) =>
              setSessionForm((p) => ({ ...p, plannedDurationMinutes: e.target.value }))
            }
          />
          <Input
            label="Goal Reminder"
            value={sessionForm.goalStatement}
            onChange={(e) => setSessionForm((p) => ({ ...p, goalStatement: e.target.value }))}
            placeholder="Finish system architecture doc"
          />
          <Button type="submit" disabled={startSessionMutation.isPending} className="h-[38px]">
            Start Session
          </Button>
        </form>
      </Card>

      {/* Modular Interruption Mode Selector */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-ink" />
            <div>
              <h2 className="text-sm font-semibold text-ink">Modular Interruption Modes</h2>
              <p className="text-xs text-ink-secondary">
                Choose the default shield triggered when any app limit or schedule fires.
              </p>
            </div>
          </div>

          {prefs && (
            <div className="flex items-center gap-2">
              {['mild', 'annoying', 'relentless'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => updatePrefsMutation.mutate({ intensity: level })}
                  className={`rounded-lg border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    prefs.intensity === level
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-line bg-surface text-ink-secondary hover:text-ink'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {INTERRUPTION_MODES.map((mode) => {
            const active = prefs?.activeMode === mode.id;
            return (
              <div
                key={mode.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                  active ? 'border-ink bg-surface-subtle' : 'border-line bg-surface'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{mode.name}</span>
                    {active && <Badge tone="solid">Default</Badge>}
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">{mode.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <Button
                    size="sm"
                    variant={active ? 'secondary' : 'primary'}
                    onClick={() => updatePrefsMutation.mutate({ activeMode: mode.id })}
                  >
                    {active ? 'Active Mode' : 'Set Default'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => triggerMutation.mutate(mode.id)}
                  >
                    Preview Live
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Male Cat + Challenge Configuration */}
      {prefs && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <h2 className="text-sm font-semibold text-ink">Male Cat Persona Controls</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Configure Milo's staring behavior, viewport pacing, and copy language.
            </p>

            <div className="my-4 flex items-center justify-center rounded-xl border border-line bg-surface-subtle py-4 overflow-hidden">
              <MaleCatCharacter
                expression={prefs.intensity === 'relentless' ? 'relentless' : 'judging'}
                staringEnabled={prefs.catPersona?.staringEnabled !== false}
                movementEnabled={prefs.catPersona?.movementEnabled !== false}
                size={130}
              />
            </div>

            <div className="space-y-3.5">
              <Toggle
                label="Cursor-tracking unblinking stare"
                description="Cat pupils track movement across the screen."
                checked={prefs.catPersona?.staringEnabled !== false}
                onChange={(staringEnabled) =>
                  updatePrefsMutation.mutate({ catPersona: { staringEnabled } })
                }
              />
              <Toggle
                label="Pacing movement across viewport"
                description="Cat patrols across the interruption screen to break visual focus."
                checked={prefs.catPersona?.movementEnabled !== false}
                onChange={(movementEnabled) =>
                  updatePrefsMutation.mutate({ catPersona: { movementEnabled } })
                }
              />
              <Select
                label="Interruption Message Language"
                value={prefs.catPersona?.language || 'mixed'}
                onChange={(e) =>
                  updatePrefsMutation.mutate({ catPersona: { language: e.target.value } })
                }
                options={[
                  { value: 'mixed', label: 'Mixed (English + Hinglish)' },
                  { value: 'en', label: 'English' },
                  { value: 'hinglish', label: 'Hinglish' }
                ]}
              />
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-ink">Focus Challenge Configuration</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Select the interactive micro-task required to dismiss Strict Mode or Focus Challenge shields.
            </p>

            <div className="mt-4 space-y-2.5">
              {CHALLENGE_TYPES.map((ch) => {
                const selected = prefs.challengeConfig?.defaultType === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() =>
                      updatePrefsMutation.mutate({
                        challengeConfig: { defaultType: ch.id }
                      })
                    }
                    className={`flex w-full items-start justify-between rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-ink bg-surface-subtle'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-ink">{ch.label}</div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">{ch.description}</div>
                    </div>
                    {selected && <Badge tone="solid">Selected</Badge>}
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Reusable Random Object Registry */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Reusable Blocker Object Registry</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Toggle which visual obstructions can appear in Random Object Mode. Anti-repeat memory
              automatically avoids showing the same object consecutively.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => triggerMutation.mutate('random_object')}>
            Test Object Swarm
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {OBJECT_REGISTRY.map((obj) => {
            const enabled = !disabledObjectIds.includes(obj.id);
            return (
              <button
                key={obj.id}
                type="button"
                onClick={() => toggleObjectEnabled(obj.id)}
                className={`flex flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all ${
                  enabled
                    ? 'border-line-strong bg-surface hover:border-ink'
                    : 'border-line bg-surface-subtle opacity-50'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <RegistryObjectGraphic illustrationKey={obj.illustrationKey} size={36} />
                  <Badge tone={enabled ? 'ok' : 'neutral'}>{enabled ? 'Enabled' : 'Muted'}</Badge>
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink">{obj.label}</div>
                  <div className="mt-0.5 text-[11px] text-ink-muted">
                    {obj.dismissClicksRequired} clicks to clear ({obj.behavior})
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Recent Focus Sessions */}
      <Card>
        <h2 className="text-sm font-semibold text-ink">Recent Focus Sessions</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th className="pb-2 font-medium">Started</th>
                <th className="pb-2 font-medium">Mode</th>
                <th className="pb-2 font-medium">Planned</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Goal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(historyData?.sessions || []).slice(0, 10).map((s) => (
                <tr key={s._id}>
                  <td className="py-2.5 font-mono text-ink-secondary">
                    {new Date(s.startedAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 capitalize text-ink">{s.mode}</td>
                  <td className="py-2.5 font-mono text-ink">{s.plannedDurationMinutes}m</td>
                  <td className="py-2.5">
                    <Badge
                      tone={
                        s.status === 'completed'
                          ? 'ok'
                          : s.status === 'overridden'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {s.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-ink-secondary">{s.goalStatement || 'General focus'}</td>
                </tr>
              ))}
              {(!historyData?.sessions || historyData.sessions.length === 0) && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-ink-muted">
                    No focus sessions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
