import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { mobileApi } from '../lib/api';

export function CompactAssistantWidget({ metrics, onOpenAssistant }) {
  const [intervention, setIntervention] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleQuickIntervene() {
    setLoading(true);
    try {
      const res = await mobileApi.ai.intervene({});
      setIntervention(res.intervention);
    } catch {
      setIntervention({
        message: 'Scroll karna band kar, kaam kar. Start a 25-minute focus session now.'
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="rounded-2xl border border-zinc-200 bg-white p-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xs font-semibold text-zinc-950">AI Focus Assistant</Text>
          <Text className="mt-0.5 text-[11px] text-zinc-500">
            {metrics
              ? `${Math.round(metrics.remainingDailyAllowanceMinutes)}m remaining | Score ${metrics.focusScore}/100`
              : 'Ready to interrupt doomscrolling'}
          </Text>
        </View>
        <Pressable
          onPress={onOpenAssistant}
          className="rounded-lg border border-zinc-200 px-2.5 py-1.5"
        >
          <Text className="text-[11px] font-medium text-zinc-900">Open Chat</Text>
        </Pressable>
      </View>

      {intervention && (
        <View className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <Text className="text-xs font-medium text-zinc-900">{intervention.message}</Text>
        </View>
      )}

      <Pressable
        disabled={loading}
        onPress={handleQuickIntervene}
        className="mt-3 items-center rounded-xl bg-zinc-950 py-2.5"
      >
        <Text className="text-xs font-medium text-white">
          {loading ? 'Generating intervention...' : 'Quick AI Intervention'}
        </Text>
      </Pressable>
    </View>
  );
}
