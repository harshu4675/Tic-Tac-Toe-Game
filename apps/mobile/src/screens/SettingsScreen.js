import React, { useEffect, useState } from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, Switch, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mobileApi } from '../lib/api';
import { useMobileStore } from '../store/mobileStore';
import { ScrollBlockNative } from '../native/ScrollBlockNative';
import { localUsageStore } from '../lib/storage';

export function SettingsScreen() {
  const queryClient = useQueryClient();
  const clearSession = useMobileStore((s) => s.clearSession);
  const [permSnapshot, setPermSnapshot] = useState(null);

  const { data } = useQuery({
    queryKey: ['mobile-preferences'],
    queryFn: mobileApi.preferences.get
  });

  useEffect(() => {
    ScrollBlockNative.getPermissionSnapshot().then(setPermSnapshot);
  }, []);

  const updateUserMutation = useMutation({
    mutationFn: (patch) => mobileApi.preferences.updateUser(patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mobile-preferences'] })
  });

  const userPrefs = data?.userPreferences;

  return (
    <SafeAreaView className="flex-1 bg-zinc-50">
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-xl font-semibold text-zinc-950">Settings & Privacy</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">
          Native OS permissions, privacy controls, and account data ownership.
        </Text>

        {/* Native Permissions */}
        <View className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4">
          <Text className="text-sm font-semibold text-zinc-950">
            Platform Permissions ({Platform.OS.toUpperCase()})
          </Text>
          {Platform.OS === 'android' ? (
            <View className="mt-3 gap-2">
              <Pressable
                onPress={() => ScrollBlockNative.openUsageStatsSettings()}
                className="rounded-xl border border-zinc-200 p-3"
              >
                <Text className="text-xs font-medium text-zinc-900">
                  UsageStatsManager Access: {permSnapshot?.usageStatsGranted ? 'Granted' : 'Configure'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => ScrollBlockNative.openOverlaySettings()}
                className="rounded-xl border border-zinc-200 p-3"
              >
                <Text className="text-xs font-medium text-zinc-900">
                  Overlay Shield Permission: {permSnapshot?.overlayGranted ? 'Granted' : 'Configure'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => ScrollBlockNative.requestBatteryOptimizationExemption()}
                className="rounded-xl border border-zinc-200 p-3"
              >
                <Text className="text-xs font-medium text-zinc-900">
                  Battery Optimization Exemption:{' '}
                  {permSnapshot?.batteryOptimizationIgnored ? 'Exempt' : 'Recommended'}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="mt-3 gap-2">
              <Pressable
                onPress={() => ScrollBlockNative.requestIOSScreenTimeAuthorization()}
                className="rounded-xl border border-zinc-200 p-3"
              >
                <Text className="text-xs font-medium text-zinc-900">
                  FamilyControls Authorization: {permSnapshot?.iosScreenTimeStatus || 'Configure'}
                </Text>
              </Pressable>
              <Text className="text-[11px] text-zinc-500">
                iOS shields use Apple official ManagedSettings + ShieldConfiguration extensions.
              </Text>
            </View>
          )}
        </View>

        {/* Privacy Controls */}
        <View className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4">
          <Text className="text-sm font-semibold text-zinc-950">Privacy Controls</Text>

          <View className="mt-3 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-xs font-medium text-zinc-900">Allow AI Usage Context</Text>
              <Text className="text-[11px] text-zinc-500">
                Share daily scroll totals with the AI assistant for personalized target advice.
              </Text>
            </View>
            <Switch
              value={Boolean(userPrefs?.privacySettings?.allowAiUsageContext)}
              onValueChange={(allowAiUsageContext) =>
                updateUserMutation.mutate({ privacySettings: { allowAiUsageContext } })
              }
            />
          </View>

          <View className="mt-3 flex-row items-center justify-between border-t border-zinc-100 pt-3">
            <View className="flex-1 pr-3">
              <Text className="text-xs font-medium text-zinc-900">Local-Only Usage Storage</Text>
              <Text className="text-[11px] text-zinc-500">
                Keep daily app usage records exclusively on this device.
              </Text>
            </View>
            <Switch
              value={Boolean(userPrefs?.privacySettings?.localOnlyMode)}
              onValueChange={(localOnlyMode) =>
                updateUserMutation.mutate({ privacySettings: { localOnlyMode } })
              }
            />
          </View>
        </View>

        {/* Account Actions */}
        <View className="mt-4 gap-2.5 pb-10">
          <Pressable
            onPress={async () => {
              await localUsageStore.clearAllLocalUsage();
              await mobileApi.privacy.clearHistory();
            }}
            className="items-center rounded-xl border border-zinc-300 bg-white py-3"
          >
            <Text className="text-xs font-medium text-zinc-900">Clear Local & Cloud History</Text>
          </Pressable>
          <Pressable
            onPress={() => clearSession()}
            className="items-center rounded-xl bg-zinc-950 py-3"
          >
            <Text className="text-xs font-medium text-white">Sign Out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
