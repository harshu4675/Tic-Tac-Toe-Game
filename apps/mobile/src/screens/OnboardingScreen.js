import React, { useEffect, useState } from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { DISTRACTING_APP_CATALOG } from '@scrollblock/config';
import { INTERRUPTION_MODES } from '@scrollblock/shared';
import { mobileApi } from '../lib/api';
import { useMobileStore } from '../store/mobileStore';
import { ScrollBlockNative } from '../native/ScrollBlockNative';
import { MobileCatSvg } from '../components/MobileCatSvg';

const STEPS = [
  'Welcome',
  'Purpose',
  'Select Apps',
  'Daily Targets',
  'Interruption Mode',
  'Permissions',
  'First Session'
];

export function OnboardingScreen() {
  const setOnboardingCompleted = useMobileStore((s) => s.setOnboardingCompleted);
  const [step, setStep] = useState(0);
  const [selectedApps, setSelectedApps] = useState(['instagram', 'youtube', 'tiktok', 'facebook']);
  const [dailyCaps, setDailyCaps] = useState({ instagram: 20, youtube: 30, tiktok: 15, facebook: 10 });
  const [mode, setMode] = useState('male_cat');
  const [permState, setPermState] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (step === 5) {
      ScrollBlockNative.getPermissionSnapshot().then(setPermState);
    }
  }, [step]);

  function toggleApp(appKey) {
    setSelectedApps((prev) =>
      prev.includes(appKey)
        ? prev.length > 1
          ? prev.filter((k) => k !== appKey)
          : prev
        : [...prev, appKey]
    );
  }

  async function handleComplete() {
    setSaving(true);
    try {
      const targets = selectedApps.map((key) => {
        const meta = DISTRACTING_APP_CATALOG.find((c) => c.appKey === key);
        const cap = dailyCaps[key] || meta.defaultDailyLimitMinutes;
        return {
          appKey: meta.appKey,
          appName: meta.appName,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          androidPackage: meta.androidPackage,
          iosBundleId: meta.iosBundleId,
          category: meta.category,
          dailyLimitMinutes: cap,
          weeklyLimitMinutes: cap * 6,
          warningThresholdPercent: 80,
          strictMode: key === 'instagram',
          enabled: true
        };
      });

      await mobileApi.dashboard.completeOnboarding({
        targets,
        totalDailyEntertainmentLimitMinutes: 45,
        interruptionMode: mode,
        intensity: 'annoying',
        language: 'mixed',
        startInitialFocusSession: true,
        initialFocusMinutes: 25
      });

      await ScrollBlockNative.syncNativeTargetsAndStartMonitoring({
        targets: targets.map((t) => ({ ...t, focusSchedules: [] })),
        interruptionMode: mode,
        intensity: 'annoying',
        language: 'mixed',
        emergencyCooldownMinutes: 15
      });

      setOnboardingCompleted(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-zinc-50">
      <ScrollView className="flex-1 px-5 pt-6">
        <Text className="text-xs font-medium text-zinc-500">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </Text>

        <View className="mt-4 rounded-2xl border border-zinc-200 bg-white p-5">
          {step === 0 && (
            <View className="items-center py-4">
              <MobileCatSvg expression="judging" movementEnabled={false} size={120} />
              <Text className="mt-3 text-xl font-semibold text-zinc-950">
                Welcome to ScrollBlock AI
              </Text>
              <Text className="mt-2 text-center text-xs leading-5 text-zinc-600">
                Cross-platform anti-doomscrolling protection. Free forever with zero paywalls.
              </Text>
            </View>
          )}

          {step === 1 && (
            <View className="gap-3">
              <Text className="text-lg font-semibold text-zinc-950">
                Replace mindless scrolling with intentional friction
              </Text>
              <Text className="text-xs leading-5 text-zinc-600">
                When your daily limit is exceeded or a focus schedule starts, ScrollBlock AI
                interrupts the feed with a staring male cat, stubborn blockers, or a focus challenge.
              </Text>
            </View>
          )}

          {step === 2 && (
            <View className="gap-2.5">
              <Text className="text-lg font-semibold text-zinc-950">Select distracting apps</Text>
              {DISTRACTING_APP_CATALOG.map((app) => {
                const picked = selectedApps.includes(app.appKey);
                return (
                  <Pressable
                    key={app.appKey}
                    onPress={() => toggleApp(app.appKey)}
                    className={`flex-row items-center justify-between rounded-xl border p-3.5 ${
                      picked ? 'border-zinc-950 bg-zinc-50' : 'border-zinc-200 bg-white'
                    }`}
                  >
                    <Text className="text-sm font-medium text-zinc-950">{app.appName}</Text>
                    <Text className="text-xs text-zinc-500">{picked ? 'Selected' : 'Tap to add'}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {step === 3 && (
            <View className="gap-3">
              <Text className="text-lg font-semibold text-zinc-950">Configure daily limits</Text>
              {selectedApps.map((key) => {
                const meta = DISTRACTING_APP_CATALOG.find((c) => c.appKey === key);
                const cap = dailyCaps[key] || meta.defaultDailyLimitMinutes;
                return (
                  <View
                    key={key}
                    className="flex-row items-center justify-between rounded-xl border border-zinc-200 p-3"
                  >
                    <Text className="text-sm font-medium text-zinc-950">{meta.appName}</Text>
                    <View className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() =>
                          setDailyCaps((p) => ({ ...p, [key]: Math.max(5, cap - 5) }))
                        }
                        className="rounded-md border border-zinc-300 px-2.5 py-1"
                      >
                        <Text className="text-xs font-semibold">-</Text>
                      </Pressable>
                      <Text className="w-12 text-center text-xs font-semibold text-zinc-950">
                        {cap}m
                      </Text>
                      <Pressable
                        onPress={() =>
                          setDailyCaps((p) => ({ ...p, [key]: Math.min(180, cap + 5) }))
                        }
                        className="rounded-md border border-zinc-300 px-2.5 py-1"
                      >
                        <Text className="text-xs font-semibold">+</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {step === 4 && (
            <View className="gap-2.5">
              <Text className="text-lg font-semibold text-zinc-950">Choose interruption mode</Text>
              {INTERRUPTION_MODES.map((m) => (
                <Pressable
                  key={m.id}
                  onPress={() => setMode(m.id)}
                  className={`rounded-xl border p-3.5 ${
                    mode === m.id ? 'border-zinc-950 bg-zinc-50' : 'border-zinc-200 bg-white'
                  }`}
                >
                  <Text className="text-sm font-semibold text-zinc-950">{m.name}</Text>
                  <Text className="mt-1 text-xs text-zinc-600">{m.description}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 5 && (
            <View className="gap-3">
              <Text className="text-lg font-semibold text-zinc-950">
                Grant platform focus permissions
              </Text>
              {Platform.OS === 'android' ? (
                <>
                  <Pressable
                    onPress={() => ScrollBlockNative.openUsageStatsSettings()}
                    className="rounded-xl border border-zinc-300 p-3.5"
                  >
                    <Text className="text-xs font-semibold text-zinc-950">
                      1. Usage Access (UsageStatsManager) —{' '}
                      {permState?.usageStatsGranted ? 'Granted' : 'Tap to grant'}
                    </Text>
                    <Text className="mt-1 text-[11px] text-zinc-600">
                      Measures daily foreground minutes only for your selected apps.
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => ScrollBlockNative.openOverlaySettings()}
                    className="rounded-xl border border-zinc-300 p-3.5"
                  >
                    <Text className="text-xs font-semibold text-zinc-950">
                      2. Display Over Other Apps —{' '}
                      {permState?.overlayGranted ? 'Granted' : 'Tap to grant'}
                    </Text>
                    <Text className="mt-1 text-[11px] text-zinc-600">
                      Displays the Male Cat or Focus Shield when limits are exceeded.
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => ScrollBlockNative.requestBatteryOptimizationExemption()}
                    className="rounded-xl border border-zinc-300 p-3.5"
                  >
                    <Text className="text-xs font-semibold text-zinc-950">
                      3. Battery Optimization Exemption —{' '}
                      {permState?.batteryOptimizationIgnored ? 'Exempt' : 'Recommended'}
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    onPress={() => ScrollBlockNative.requestIOSScreenTimeAuthorization()}
                    className="rounded-xl border border-zinc-300 p-3.5"
                  >
                    <Text className="text-xs font-semibold text-zinc-950">
                      1. Authorize Apple Screen Time (FamilyControls) —{' '}
                      {permState?.iosScreenTimeStatus || 'Tap to authorize'}
                    </Text>
                    <Text className="mt-1 text-[11px] text-zinc-600">
                      Uses official FamilyControls, DeviceActivity, and ManagedSettings shields.
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => ScrollBlockNative.presentIOSFamilyActivityPicker()}
                    className="rounded-xl border border-zinc-300 p-3.5"
                  >
                    <Text className="text-xs font-semibold text-zinc-950">
                      2. Pick Apps via Apple FamilyActivityPicker
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          )}

          {step === 6 && (
            <View className="gap-3 py-2">
              <Text className="text-lg font-semibold text-zinc-950">Ready for your first session</Text>
              <Text className="text-xs leading-5 text-zinc-600">
                We will save your {selectedApps.length} targets, activate monitoring, and start a
                25-minute initial focus block.
              </Text>
            </View>
          )}
        </View>

        <View className="mt-5 flex-row items-center justify-between pb-8">
          <Pressable
            disabled={step === 0}
            onPress={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-xl border border-zinc-300 px-4 py-3"
          >
            <Text className="text-xs font-medium text-zinc-800">Back</Text>
          </Pressable>

          {step < STEPS.length - 1 ? (
            <Pressable
              onPress={() => setStep((s) => s + 1)}
              className="rounded-xl bg-zinc-950 px-5 py-3"
            >
              <Text className="text-xs font-medium text-white">Continue</Text>
            </Pressable>
          ) : (
            <Pressable
              disabled={saving}
              onPress={handleComplete}
              className="rounded-xl bg-zinc-950 px-5 py-3"
            >
              <Text className="text-xs font-medium text-white">
                {saving ? 'Starting...' : 'Start First Focus Session'}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
