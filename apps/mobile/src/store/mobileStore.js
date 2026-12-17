import { create } from 'zustand';
import { secureStorage } from '../lib/storage';

export const useMobileStore = create((set) => ({
  hydrated: false,
  user: null,
  accessToken: null,
  refreshToken: null,
  onboardingCompleted: false,
  theme: 'light',
  activeInterruption: null,
  recentObjectIds: [],
  recentModeIds: [],

  async hydrate() {
    const session = await secureStorage.loadSession();
    set({
      hydrated: true,
      user: session.user,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken
    });
  },

  async setSession({ user, accessToken, refreshToken, onboardingCompleted }) {
    await secureStorage.saveSession({ user, accessToken, refreshToken });
    set({
      user,
      accessToken,
      refreshToken,
      onboardingCompleted: Boolean(onboardingCompleted)
    });
  },

  setOnboardingCompleted(value) {
    set({ onboardingCompleted: Boolean(value) });
  },

  setTheme(theme) {
    set({ theme: theme === 'dark' ? 'dark' : 'light' });
  },

  openInterruption(payload) {
    set((state) => ({
      activeInterruption: payload,
      recentObjectIds: [
        ...state.recentObjectIds,
        ...(payload.objects || []).map((o) => o.id)
      ].slice(-8),
      recentModeIds: [...state.recentModeIds, payload.effectiveMode].slice(-6)
    }));
  },

  closeInterruption() {
    set({ activeInterruption: null });
  },

  async clearSession() {
    await secureStorage.clearSession();
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      onboardingCompleted: false,
      activeInterruption: null
    });
  }
}));
