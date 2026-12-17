import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Trash2, Smartphone, Shield, Bell, RotateCcw } from 'lucide-react';
import { PLATFORM_PERMISSIONS, IOS_PLATFORM_LIMITATIONS } from '@scrollblock/config';
import { api } from '../lib/api.js';
import { useAuthStore } from '../store/authStore.js';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SectionHeader,
  Select,
  Toggle
} from '../components/ui/Primitives.jsx';

export function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setTheme, clearAuth } = useAuthStore();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const { data: prefsData, isLoading } = useQuery({
    queryKey: ['preferences'],
    queryFn: api.preferences.get
  });

  const user = useAuthStore((s) => s.user);

  const updateUserPrefsMutation = useMutation({
    mutationFn: (patch) => api.preferences.updateUser(patch),
    onSuccess: (res) => {
      if (res.userPreferences?.theme) setTheme(res.userPreferences.theme);
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setStatusMessage('Preferences saved.');
    }
  });

  const updateNotifMutation = useMutation({
    mutationFn: (patch) => api.preferences.updateNotifications(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
      setStatusMessage('Notification preferences saved.');
    }
  });

  const clearHistoryMutation = useMutation({
    mutationFn: api.privacy.clearHistory,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
      setStatusMessage(
        `Cleared ${res.cleared.usageRecords} usage records, ${res.cleared.focusSessions} sessions, and ${res.cleared.aiConversations} AI threads.`
      );
    }
  });

  const deleteAccountMutation = useMutation({
    mutationFn: api.privacy.deleteAccount,
    onSuccess: () => {
      clearAuth();
      navigate('/auth');
    }
  });

  async function handleExportData() {
    const exported = await api.privacy.exportData();
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scrollblock-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Exported your complete ScrollBlock AI data JSON.');
  }

  if (isLoading || !prefsData) {
    return <div className="py-12 text-center text-xs text-ink-muted">Loading settings...</div>;
  }

  const { userPreferences, notificationPreferences } = prefsData;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings, Privacy & Platform Setup"
        subtitle="Manage appearance, emergency override cooldowns, notification alerts, mobile permissions, and full data control."
        action={
          <Button size="sm" variant="secondary" onClick={() => navigate('/onboarding')}>
            <RotateCcw className="h-3.5 w-3.5" /> Re-run Onboarding
          </Button>
        }
      />

      {statusMessage && (
        <div className="rounded-xl border border-line bg-surface px-4 py-2.5 text-xs text-ink-secondary">
          {statusMessage}
        </div>
      )}

      {/* General & Focus Controls */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-ink" />
            <h2 className="text-sm font-semibold text-ink">Appearance & Accountability</h2>
          </div>

          <Select
            label="Theme (Light default)"
            value={userPreferences.theme}
            onChange={(e) => updateUserPrefsMutation.mutate({ theme: e.target.value })}
            options={[
              { value: 'light', label: 'Light (Minimal Default)' },
              { value: 'dark', label: 'Dark (Low-Glare Monochrome)' }
            ]}
          />

          <Input
            label="Emergency Override Cooldown (minutes)"
            type="number"
            min={5}
            max={180}
            defaultValue={userPreferences.emergencyOverrideCooldownMinutes}
            onBlur={(e) => {
              const val = Number(e.target.value);
              if (val >= 5 && val <= 180) {
                updateUserPrefsMutation.mutate({ emergencyOverrideCooldownMinutes: val });
              }
            }}
            hint="Prevents repeated back-to-back overrides during Strict Mode sessions."
          />

          <Toggle
            label="Default new focus sessions to Strict Mode"
            description="Requires emergency override justification to end a session early."
            checked={Boolean(userPreferences.strictModeDefault)}
            onChange={(strictModeDefault) =>
              updateUserPrefsMutation.mutate({ strictModeDefault })
            }
          />
        </Card>

        {/* Notifications */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-ink" />
            <h2 className="text-sm font-semibold text-ink">Notification Preferences</h2>
          </div>

          <Toggle
            label="Usage threshold warnings"
            description="Notify at 75%, 90%, and 100% of each app's daily cap."
            checked={Boolean(notificationPreferences.thresholdWarningsEnabled)}
            onChange={(thresholdWarningsEnabled) =>
              updateNotifMutation.mutate({ thresholdWarningsEnabled })
            }
          />

          <Toggle
            label="Daily focus summary"
            description="End-of-day scroll budget summary and streak check."
            checked={Boolean(notificationPreferences.dailySummaryEnabled)}
            onChange={(dailySummaryEnabled) =>
              updateNotifMutation.mutate({ dailySummaryEnabled })
            }
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Daily Summary Time"
              type="time"
              defaultValue={notificationPreferences.dailySummaryTime || '21:00'}
              onBlur={(e) => updateNotifMutation.mutate({ dailySummaryTime: e.target.value })}
            />
            <div className="flex items-end pb-1">
              <Toggle
                label="Quiet hours"
                checked={Boolean(notificationPreferences.quietHours?.enabled)}
                onChange={(enabled) => updateNotifMutation.mutate({ quietHours: { enabled } })}
              />
            </div>
          </div>

          <Toggle
            label="Focus streak reminders"
            description="Nudge before midnight if your streak is at risk."
            checked={Boolean(notificationPreferences.streakRemindersEnabled)}
            onChange={(streakRemindersEnabled) =>
              updateNotifMutation.mutate({ streakRemindersEnabled })
            }
          />
        </Card>
      </div>

      {/* Privacy & Data Ownership */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Privacy & Data Ownership</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              ScrollBlock AI never records your screen, never reads video frames, and never sells
              behavioral data.
            </p>
          </div>
          <Badge tone="ok">Free Forever</Badge>
        </div>

        <div className="space-y-3 border-t border-line pt-4">
          <Toggle
            label="Allow AI assistant to reference my usage statistics"
            description="Explicit consent required before including daily scroll numbers in AI prompts."
            checked={Boolean(userPreferences.privacySettings?.allowAiUsageContext)}
            onChange={(allowAiUsageContext) =>
              updateUserPrefsMutation.mutate({ privacySettings: { allowAiUsageContext } })
            }
          />

          <Toggle
            label="Local-only usage mode"
            description="Skips cloud storage of usage statistics; keeps usage tracking strictly on device."
            checked={Boolean(userPreferences.privacySettings?.localOnlyMode)}
            onChange={(localOnlyMode) =>
              updateUserPrefsMutation.mutate({ privacySettings: { localOnlyMode } })
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
          <Button size="sm" variant="secondary" onClick={handleExportData}>
            <Download className="h-3.5 w-3.5" /> Export My Data (JSON)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={clearHistoryMutation.isPending}
            onClick={() => clearHistoryMutation.mutate()}
          >
            Clear Usage & AI History
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteModalOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Permanently Delete Account
          </Button>
        </div>
      </Card>

      {/* Native Android & iOS Platform Architecture Card */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-ink" />
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Mobile Companion Permissions (Android & iOS)
            </h2>
            <p className="text-xs text-ink-secondary">
              OS-level blocking runs natively in apps/mobile/native/android (Kotlin) and
              apps/mobile/native/ios (Swift Screen Time extensions).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle p-4">
            <div className="text-xs font-semibold text-ink">Android (Kotlin Native Module)</div>
            {PLATFORM_PERMISSIONS.android.map((p) => (
              <div key={p.id} className="space-y-0.5 text-xs">
                <div className="flex items-center gap-2 font-medium text-ink">
                  <span>{p.title}</span>
                  <Badge tone={p.required ? 'solid' : 'neutral'}>
                    {p.required ? 'Required' : 'Optional'}
                  </Badge>
                </div>
                <p className="text-[11px] text-ink-secondary">{p.purpose}</p>
                <p className="text-[11px] text-ink-muted">{p.privacyGuarantee}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle p-4">
            <div className="text-xs font-semibold text-ink">
              iOS (FamilyControls, DeviceActivity, ManagedSettings)
            </div>
            {PLATFORM_PERMISSIONS.ios.map((p) => (
              <div key={p.id} className="space-y-0.5 text-xs">
                <div className="flex items-center gap-2 font-medium text-ink">
                  <span>{p.title}</span>
                  <Badge tone="solid">Official API</Badge>
                </div>
                <p className="text-[11px] text-ink-secondary">{p.purpose}</p>
                <p className="text-[11px] text-ink-muted">{p.privacyGuarantee}</p>
              </div>
            ))}
            <div className="rounded-lg border border-line bg-surface p-2.5 text-[11px] text-ink-secondary">
              <div className="font-semibold text-ink">Platform Limitations & Entitlements</div>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {IOS_PLATFORM_LIMITATIONS.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Card>

      {/* Permanent Account Deletion Confirmation */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Permanently Delete ScrollBlock Account"
        subtitle="This immediately deletes your account, app targets, usage statistics, focus sessions, challenges, and AI conversations."
      >
        <div className="space-y-4">
          <Input
            label={`Type your email (${user?.email}) to confirm`}
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            placeholder={user?.email}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={confirmEmail.trim().toLowerCase() !== user?.email?.toLowerCase() || deleteAccountMutation.isPending}
              onClick={() => deleteAccountMutation.mutate()}
            >
              Delete Everything Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
