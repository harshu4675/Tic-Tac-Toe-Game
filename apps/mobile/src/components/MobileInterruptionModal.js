import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { OBJECT_VECTOR_SPECS } from '@scrollblock/ui';
import { useMobileStore } from '../store/mobileStore';
import { mobileApi } from '../lib/api';
import { MobileCatSvg } from './MobileCatSvg';

export function MobileInterruptionModal({ onDismissed }) {
  const { activeInterruption, closeInterruption } = useMobileStore();
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [clicksLeft, setClicksLeft] = useState({});
  const [challengeInput, setChallengeInput] = useState('');
  const [challengeFeedback, setChallengeFeedback] = useState('');
  const [challengePassed, setChallengePassed] = useState(false);

  useEffect(() => {
    if (!activeInterruption) return;
    setSecondsLeft(activeInterruption.catBehavior?.minimumLockSeconds || 6);
    setChallengePassed(!activeInterruption.challenge);
    setChallengeInput('');
    setChallengeFeedback('');
    const map = {};
    (activeInterruption.objects || []).forEach((obj) => {
      map[obj.id] = obj.dismissClicksRequired || 3;
    });
    setClicksLeft(map);
  }, [activeInterruption]);

  useEffect(() => {
    if (!activeInterruption || secondsLeft <= 0) return undefined;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [activeInterruption, secondsLeft]);

  if (!activeInterruption) return null;

  const remainingObjects = (activeInterruption.objects || []).filter(
    (obj) => (clicksLeft[obj.id] || 0) > 0
  );
  const canDismiss = secondsLeft === 0 && remainingObjects.length === 0 && challengePassed;

  async function handleVerifyChallenge() {
    if (!activeInterruption.challenge) return;
    try {
      const res = await mobileApi.interruptions.submitChallenge({
        challengeId: activeInterruption.challenge.id,
        response: challengeInput,
        durationSeconds: 5
      });
      setChallengeFeedback(res.feedback);
      if (res.passed) setChallengePassed(true);
    } catch (err) {
      setChallengeFeedback(err.message);
    }
  }

  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent>
      <View className="flex-1 justify-center bg-black/80 px-4 py-10">
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          <View className="rounded-2xl border border-zinc-200 bg-white p-6">
            <View className="flex-row items-center justify-between border-b border-zinc-200 pb-3">
              <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                ScrollBlock Shield
              </Text>
              <Text className="text-xs text-zinc-500">
                {activeInterruption.appName}: {Math.round(activeInterruption.minutesUsedToday)}m /{' '}
                {activeInterruption.dailyLimitMinutes}m
              </Text>
            </View>

            {activeInterruption.effectiveMode === 'male_cat' && (
              <View className="my-5 items-center">
                <MobileCatSvg
                  expression={activeInterruption.catBehavior?.expression || 'judging'}
                  movementEnabled={activeInterruption.catBehavior?.movementEnabled !== false}
                  paceSpeedMs={activeInterruption.catBehavior?.paceSpeedMs || 3600}
                />
              </View>
            )}

            {activeInterruption.effectiveMode === 'random_object' && (
              <View className="my-4 gap-2.5">
                {(activeInterruption.objects || []).map((obj) => {
                  const left = clicksLeft[obj.id] || 0;
                  const spec = OBJECT_VECTOR_SPECS[obj.illustrationKey] || OBJECT_VECTOR_SPECS.stop_sign;
                  return (
                    <Pressable
                      key={obj.id}
                      disabled={left === 0}
                      onPress={() =>
                        setClicksLeft((prev) => ({
                          ...prev,
                          [obj.id]: Math.max(0, (prev[obj.id] || 1) - 1)
                        }))
                      }
                      className={`flex-row items-center gap-3 rounded-xl border p-3 ${
                        left === 0 ? 'border-zinc-200 bg-zinc-50 opacity-40' : 'border-zinc-300 bg-white'
                      }`}
                    >
                      <Svg width={38} height={38} viewBox={spec.viewBox}>
                        {spec.paths.map((d, i) => (
                          <Path
                            key={i}
                            d={d}
                            stroke="#09090B"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                          />
                        ))}
                      </Svg>
                      <View className="flex-1">
                        <Text className="text-xs font-semibold text-zinc-900">
                          {obj.label} ({left === 0 ? 'Cleared' : `${left} taps left`})
                        </Text>
                        <Text className="mt-0.5 text-[11px] text-zinc-600">{obj.caption}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Text className="mt-2 text-center text-lg font-semibold text-zinc-950">
              {activeInterruption.message}
            </Text>

            {activeInterruption.challenge && !challengePassed && (
              <View className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <Text className="text-xs font-semibold text-zinc-900">
                  {activeInterruption.challenge.title}
                </Text>
                <Text className="mt-1 text-xs text-zinc-600">
                  {activeInterruption.challenge.prompt}
                </Text>
                {activeInterruption.challenge.clientData?.targetPhrase && (
                  <Text className="mt-2 rounded-lg border border-zinc-200 bg-white p-2 text-xs text-zinc-900">
                    {activeInterruption.challenge.clientData.targetPhrase}
                  </Text>
                )}
                <TextInput
                  value={challengeInput}
                  onChangeText={setChallengeInput}
                  placeholder="Enter your response"
                  className="mt-3 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
                {challengeFeedback ? (
                  <Text className="mt-2 text-xs text-zinc-600">{challengeFeedback}</Text>
                ) : null}
                <Pressable
                  onPress={handleVerifyChallenge}
                  className="mt-3 items-center rounded-lg bg-zinc-900 py-2.5"
                >
                  <Text className="text-xs font-medium text-white">Verify Challenge</Text>
                </Pressable>
              </View>
            )}

            <Pressable
              disabled={!canDismiss}
              onPress={() => {
                closeInterruption();
                onDismissed?.();
              }}
              className={`mt-5 items-center rounded-xl py-3 ${
                canDismiss ? 'bg-zinc-950' : 'bg-zinc-200'
              }`}
            >
              <Text className={`text-sm font-medium ${canDismiss ? 'text-white' : 'text-zinc-500'}`}>
                {canDismiss
                  ? 'Return to Focus'
                  : secondsLeft > 0
                    ? `Locked (${secondsLeft}s remaining)`
                    : 'Complete required action to dismiss'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
