import React from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { INTERRUPTION_MODES } from '@scrollblock/shared';
import { mobileApi } from '../lib/api';
import { useMobileStore } from '../store/mobileStore';

export function FocusScreen() {
  const queryClient = useQueryClient();
  const { openInterruption, recentObjectIds, recentModeIds } = useMobileStore();

  const { data: prefsData } = useQuery({
    queryKey: ['mobile-interruption-prefs'],
    queryFn: mobileApi.interruptions.getPreferences
  });

  const updatePrefsMutation = useMutation({
    mutationFn: (patch) => mobileApi.interruptions.updatePreferences(patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mobile-interruption-prefs'] })
  });

  const triggerMutation = useMutation({
    mutationFn: (modeOverride) =>
      mobileApi.interruptions.trigger({
        appKey: 'instagram',
        modeOverride,
        recentObjectIds,
        recentModeIds,
        platform: Platform.OS === 'ios' ? 'ios' : 'android'
      }),
    onSuccess: (res) => openInterruption(res.interruption)
  });

  const startSessionMutation = useMutation({
    mutationFn: (mode) => mobileApi.focus.start({ mode, plannedDurationMinutes: 25 }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mobile-dashboard'] })
  });

  const activeMode = prefsData?.preferences?.activeMode || 'male_cat';

  return (
    <SafeAreaView className="flex-1 bg-zinc-50">
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-xl font-semibold text-zinc-950">Focus & Interruption Engine</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">
          Start strict focus sessions and select your visual interruption shield.
        </Text>

        <View className="mt-4 flex-row gap-2.5">
          <Pressable
            onPress={() => startSessionMutation.mutate('focus')}
            className="flex-1 items-center rounded-xl bg-zinc-950 py-3"
          >
            <Text className="text-xs font-medium text-white">25m Focus</Text>
          </Pressable>
          <Pressable
            onPress={() => startSessionMutation.mutate('strict')}
            className="flex-1 items-center rounded-xl border border-zinc-300 bg-white py-3"
          >
            <Text className="text-xs font-medium text-zinc-950">25m Strict Mode</Text>
          </Pressable>
        </View>

        <Text className="mt-6 text-sm font-semibold text-zinc-950">Interruption Modes</Text>
        <View className="mt-2.5 gap-2.5 pb-8">
          {INTERRUPTION_MODES.map((m) => {
            const selected = activeMode === m.id;
            return (
              <View
                key={m.id}
                className={`rounded-2xl border p-4 ${
                  selected ? 'border-zinc-950 bg-white' : 'border-zinc-200 bg-white'
                }`}
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-zinc-950">{m.name}</Text>
                  <Text className="text-[11px] font-medium text-zinc-500">
                    {selected ? 'Active' : 'Available'}
                  </Text>
                </View>
                <Text className="mt-1 text-xs text-zinc-600">{m.description}</Text>
                <View className="mt-3 flex-row gap-2">
                  <Pressable
                    onPress={() => updatePrefsMutation.mutate({ activeMode: m.id })}
                    className="rounded-lg bg-zinc-950 px-3 py-1.5"
                  >
                    <Text className="text-xs font-medium text-white">Set Active</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => triggerMutation.mutate(m.id)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5"
                  >
                    <Text className="text-xs font-medium text-zinc-900">Preview</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
