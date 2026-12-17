import React from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, Switch, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mobileApi } from '../lib/api';
import { ScrollBlockNative } from '../native/ScrollBlockNative';

export function TargetsScreen() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['mobile-targets'],
    queryFn: mobileApi.targets.list
  });

  const updateMutation = useMutation({
    mutationFn: ({ appKey, patch }) => mobileApi.targets.update(appKey, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-targets'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-dashboard'] });
    }
  });

  const targets = data?.targets || [];

  async function handleSyncNative() {
    await ScrollBlockNative.syncNativeTargetsAndStartMonitoring({
      targets: targets.map((t) => ({
        appKey: t.appKey,
        appName: t.appName,
        androidPackage: t.androidPackage || '',
        iosBundleId: t.iosBundleId || '',
        dailyLimitMinutes: t.dailyLimitMinutes,
        strictMode: Boolean(t.strictMode),
        enabled: Boolean(t.enabled),
        focusSchedules: t.focusSchedules || []
      })),
      interruptionMode: 'male_cat',
      intensity: 'annoying',
      language: 'mixed',
      emergencyCooldownMinutes: 15
    });
  }

  return (
    <SafeAreaView className="flex-1 bg-zinc-50">
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-xl font-semibold text-zinc-950">App Targets</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">
          Configure daily limits and synchronize them with native OS monitoring.
        </Text>

        <View className="mt-4 flex-row gap-2">
          <Pressable
            onPress={handleSyncNative}
            className="flex-1 items-center rounded-xl bg-zinc-950 py-3"
          >
            <Text className="text-xs font-medium text-white">Sync Native Shields</Text>
          </Pressable>
          {Platform.OS === 'ios' && (
            <Pressable
              onPress={() => ScrollBlockNative.presentIOSFamilyActivityPicker()}
              className="flex-1 items-center rounded-xl border border-zinc-300 bg-white py-3"
            >
              <Text className="text-xs font-medium text-zinc-950">iOS App Picker</Text>
            </Pressable>
          )}
        </View>

        <View className="mt-4 gap-3 pb-8">
          {targets.map((target) => (
            <View key={target.appKey} className="rounded-2xl border border-zinc-200 bg-white p-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-sm font-semibold text-zinc-950">{target.appName}</Text>
                  <Text className="text-[11px] text-zinc-500">
                    Daily: {target.dailyLimitMinutes}m | Weekly: {target.weeklyLimitMinutes}m
                  </Text>
                </View>
                <Switch
                  value={Boolean(target.enabled)}
                  onValueChange={(enabled) =>
                    updateMutation.mutate({ appKey: target.appKey, patch: { enabled } })
                  }
                />
              </View>

              <View className="mt-3 flex-row items-center justify-between border-t border-zinc-100 pt-3">
                <Text className="text-xs text-zinc-600">Adjust Daily Cap</Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() =>
                      updateMutation.mutate({
                        appKey: target.appKey,
                        patch: { dailyLimitMinutes: Math.max(5, target.dailyLimitMinutes - 5) }
                      })
                    }
                    className="rounded-lg border border-zinc-300 px-3 py-1"
                  >
                    <Text className="text-xs font-semibold">-5m</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      updateMutation.mutate({
                        appKey: target.appKey,
                        patch: { dailyLimitMinutes: Math.min(360, target.dailyLimitMinutes + 5) }
                      })
                    }
                    className="rounded-lg border border-zinc-300 px-3 py-1"
                  >
                    <Text className="text-xs font-semibold">+5m</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
