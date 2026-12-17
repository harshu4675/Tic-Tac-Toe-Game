import React, { useState } from 'react';
import { Pressable, SafeAreaView, Text, TextInput, View } from 'react-native';
import { mobileApi } from '../lib/api';
import { useMobileStore } from '../store/mobileStore';

export function AuthScreen() {
  const setSession = useMobileStore((s) => s.setSession);
  const [mode, setMode] = useState('register');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setError('');
    setBusy(true);
    try {
      const data =
        mode === 'register'
          ? await mobileApi.auth.register({ email, password, displayName })
          : await mobileApi.auth.login({ email, password });
      await setSession({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        onboardingCompleted: data.onboardingCompleted
      });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 justify-center bg-zinc-50 px-5">
      <View className="rounded-2xl border border-zinc-200 bg-white p-6">
        <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          ScrollBlock AI — Free Forever
        </Text>
        <Text className="mt-1 text-2xl font-semibold text-zinc-950">
          {mode === 'register' ? 'Create Account' : 'Sign In'}
        </Text>

        <View className="mt-5 gap-3">
          {mode === 'register' && (
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Display Name"
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm text-zinc-950"
            />
          )}
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            className="rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm text-zinc-950"
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password (min 8 characters)"
            secureTextEntry
            className="rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm text-zinc-950"
          />
        </View>

        {error ? <Text className="mt-3 text-xs text-red-600">{error}</Text> : null}

        <Pressable
          disabled={busy}
          onPress={handleSubmit}
          className="mt-5 items-center rounded-xl bg-zinc-950 py-3.5"
        >
          <Text className="text-sm font-medium text-white">
            {busy ? 'Please wait...' : mode === 'register' ? 'Create Free Account' : 'Sign In'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setMode(mode === 'register' ? 'login' : 'register')}
          className="mt-4 items-center"
        >
          <Text className="text-xs text-zinc-600 underline">
            {mode === 'register' ? 'Already have an account? Sign in' : 'Need an account? Register'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
