import { create } from 'zustand';

const STORAGE_KEY = 'scrollblock_auth_v1';

function readPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writePersistedState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        onboardingCompleted: state.onboardingCompleted,
        theme: state.theme
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function applyThemeClass(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

const persisted = readPersistedState();
const initialTheme = persisted.theme === 'dark' ? 'dark' : 'light';
applyThemeClass(initialTheme);

export const useAuthStore = create((set, get) => ({
  user: persisted.user || null,
  accessToken: persisted.accessToken || null,
  refreshToken: persisted.refreshToken || null,
  onboardingCompleted: Boolean(persisted.onboardingCompleted),
  theme: initialTheme,

  setAuth({ user, accessToken, refreshToken, onboardingCompleted }) {
    const next = {
      user: user ?? get().user,
      accessToken: accessToken ?? get().accessToken,
      refreshToken: refreshToken ?? get().refreshToken,
      onboardingCompleted:
        onboardingCompleted !== undefined ? Boolean(onboardingCompleted) : get().onboardingCompleted,
      theme: get().theme
    };
    set(next);
    writePersistedState(next);
  },

  setOnboardingCompleted(value) {
    const next = { ...get(), onboardingCompleted: Boolean(value) };
    set({ onboardingCompleted: Boolean(value) });
    writePersistedState(next);
  },

  setTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    applyThemeClass(normalized);
    const next = { ...get(), theme: normalized };
    set({ theme: normalized });
    writePersistedState(next);
  },

  clearAuth() {
    const next = {
      user: null,
      accessToken: null,
      refreshToken: null,
      onboardingCompleted: false,
      theme: get().theme
    };
    set(next);
    writePersistedState(next);
  }
}));
