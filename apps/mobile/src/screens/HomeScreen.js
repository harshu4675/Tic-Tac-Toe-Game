import React, { useEffect } from 'react';
import { Platform, Pressable, RefreshControl, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mobileApi } from '../lib/api';
import { useMobileStore } from '../store/mobileStore';
import { ScrollBlockNative } from '../native/ScrollBlockNative';
import { localUsageStore } from '../lib/storage';
import { CompactAssistantWidget } from '../components/CompactAssistantWidget';

export function HomeScreen({ navigation }) {
  const queryClient = useQueryClient();
  const { openInterruption, recentObjectIds, recentModeIds } = useMobileStore();

  const { data, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-dashboard'],
    queryFn: mobileApi.dashboard.get
  });

  useEffect(() => {
    if (!data?.targets?.length || Platform.OS !== 'android') return;
    const pkgs = data.targets.map((t) => t.androidPackage).filter(Boolean);
    if (!pkgs.length) return;
    ScrollBlockNative.getAndroidDailyUsage(pkgs).then(async (items) => {
      for (const item of items) {
        const target = data.targets.find((t) => t.androidPackage === item.packageName);
        if (target) {
          await localUsageStore.recordLocalUsage(target.appKey, item.foregroundMinutes);
        }
      }
    });
  }, [data?.targets]);

  const startFocusMutation = useMutation({
    mutationFn: () => mobileApi.focus.start({ mode: 'focus', plannedDurationMinutes: 25 }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mobile-dashboard'] })
  });

  const stopScrollingMutation = useMutation({
    mutationFn: (appKey = 'instagram') =>
      mobileApi.interruptions.trigger({
        appKey,
        recentObjectIds,
        recentModeIds,
        platform: Platform.OS === 'ios' ? 'ios' : 'android'
      }),
    onSuccess: (res) => {
      openInterruption(res.interruption);
      ScrollBlockNative.triggerNativeShield({
        appName: res.interruption.appName,
        mode: res.interruption.effectiveMode,
        message: res.interruption.message,
        minutesUsed: res.interruption.minutesUsedToday,
        dailyLimit: res.interruption.dailyLimitMinutes,
        strictMode: res.interruption.strictMode
      });
    }
  });

  const metrics = data?.metrics;

  return (
    <SafeAreaView className="flex-1 bg-zinc-50">
      <ScrollView
        className="flex-1 px-4 pt-4"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        <Text className="text-xl font-semibold text-zinc-950">ScrollBlock AI</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">
          Daily digital focus summary and instant distraction shield
        </Text>

        {/* Quick Action Buttons */}
        <View className="mt-4 flex-row gap-2.5">
          <Pressable
            onPress={() => startFocusMutation.mutate()}
            className="flex-1 items-center rounded-xl bg-zinc-950 py-3"
          >
            <Text className="text-xs font-medium text-white">Quick Start Focus</Text>
          </Pressable>
          <Pressable
            onPress={() => stopScrollingMutation.mutate(data?.targets?.[0]?.appKey || 'instagram')}
            className="flex-1 items-center rounded-xl border border-zinc-300 bg-white py-3"
          >
            <Text className="text-xs font-medium text-zinc-950">Stop Scrolling</Text>
          </Pressable>
        </View>

        {/* KPI Cards */}
        <View className="mt-4 flex-row flex-wrap gap-2.5">
          {[
            { label: 'Scrolling Today', value: `${Math.round(metrics?.totalScrollingMinutesToday || 0)}m` },
            { label: 'Remaining', value: `${Math.round(metrics?.remainingDailyAllowanceMinutes || 0)}m` },
            { label: 'Focus Score', value: `${metrics?.focusScore ?? 0}/100` },
            { label: 'Focus Streak', value: `${metrics?.streakDays ?? 0}d` }
          ].map((kpi) => (
            <View
              key={kpi.label}
              className="w-[48%] rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <Text className="text-[11px] text-zinc-500">{kpi.label}</Text>
              <Text className="mt-1 text-2xl font-semibold text-zinc-950">{kpi.value}</Text>
            </View>
          ))}
        </View>

        {/* Target Applications */}
        <View className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4">
          <Text className="text-sm font-semibold text-zinc-950">Target Applications</Text>
          <View className="mt-3 gap-3">
            {(data?.targets || []).map((t) => (
              <View key={t.appKey} className="border-b border-zinc-100 pb-2.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-medium text-zinc-900">{t.appName}</Text>
                  <Text className="text-xs text-zinc-600">
                    {Math.round(t.minutesUsedToday)}m / {t.dailyLimitMinutes}m
                  </Text>
                </View>
                <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <View
                    className={`h-full rounded-full ${
                      t.dailyExceeded ? 'bg-red-600' : 'bg-zinc-900'
                    }`}
                    style={{ width: `${Math.min(100, t.percentDailyUsed)}%` }}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Compact AI Focus Assistant Widget */}
        <View className="mt-4 pb-8">
          <CompactAssistantWidget
            metrics={metrics}
            onOpenAssistant={() => navigation.navigate('AI Assistant')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
