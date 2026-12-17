import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { mobileApi } from '../lib/api';

const PERSONALITIES = [
  { id: 'blunt_coach', label: 'Blunt Coach' },
  { id: 'sarcastic_cat', label: 'Sarcastic Cat' },
  { id: 'calm_mentor', label: 'Calm Mentor' },
  { id: 'drill_sergeant', label: 'Strict' }
];

export function AssistantScreen() {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [personality, setPersonality] = useState('blunt_coach');

  const chatMutation = useMutation({
    mutationFn: (payload) => mobileApi.ai.chat(payload),
    onSuccess: (res) => {
      setConversationId(res.conversation._id);
      setMessages(res.conversation.messages || []);
    }
  });

  function send(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed || chatMutation.isPending) return;
    setInput('');
    chatMutation.mutate({
      conversationId: conversationId || undefined,
      message: trimmed,
      personality
    });
  }

  return (
    <SafeAreaView className="flex-1 bg-zinc-50">
      <View className="flex-1 px-4 pt-4">
        <Text className="text-xl font-semibold text-zinc-950">AI Focus Assistant</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">
          Context-aware distraction insights with local fallback always enabled.
        </Text>

        <View className="mt-3 flex-row flex-wrap gap-1.5">
          {PERSONALITIES.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => setPersonality(p.id)}
              className={`rounded-lg border px-2.5 py-1.5 ${
                personality === p.id
                  ? 'border-zinc-950 bg-zinc-950'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <Text
                className={`text-[11px] font-medium ${
                  personality === p.id ? 'text-white' : 'text-zinc-700'
                }`}
              >
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView className="my-3 flex-1">
          {messages.length === 0 && (
            <View className="gap-2 pt-4">
              {[
                'I wasted 2 hours on Instagram today.',
                'Give me my daily focus summary.',
                'Roast me so I close Reels right now.'
              ].map((prompt) => (
                <Pressable
                  key={prompt}
                  onPress={() => send(prompt)}
                  className="rounded-xl border border-zinc-200 bg-white p-3"
                >
                  <Text className="text-xs text-zinc-700">{prompt}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {messages.map((msg) => (
            <View
              key={msg.id}
              className={`mb-2.5 max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                msg.role === 'user'
                  ? 'self-end bg-zinc-950'
                  : 'self-start border border-zinc-200 bg-white'
              }`}
            >
              <Text
                className={`text-xs leading-5 ${
                  msg.role === 'user' ? 'text-white' : 'text-zinc-900'
                }`}
              >
                {msg.content}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View className="flex-row items-center gap-2 pb-4">
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask your focus assistant..."
            className="flex-1 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950"
          />
          <Pressable
            disabled={chatMutation.isPending}
            onPress={() => send(input)}
            className="rounded-xl bg-zinc-950 px-4 py-3"
          >
            <Text className="text-xs font-medium text-white">Send</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
