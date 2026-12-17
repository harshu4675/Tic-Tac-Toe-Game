import Constants from 'expo-constants';
import { useMobileStore } from '../store/mobileStore';

const API_BASE =
  Constants.expoConfig?.extra?.apiBaseUrl || 'http://10.0.2.2:4000/api/v1';

async function refreshMobileTokens() {
  const { refreshToken, user, setSession, clearSession } = useMobileStore.getState();
  if (!refreshToken) {
    await clearSession();
    return null;
  }
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  if (!res.ok) {
    await clearSession();
    return null;
  }
  const json = await res.json();
  const data = json?.data;
  if (!data?.accessToken) {
    await clearSession();
    return null;
  }
  await setSession({
    user: data.user || user,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    onboardingCompleted: useMobileStore.getState().onboardingCompleted
  });
  return data.accessToken;
}

export async function mobileRequest(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = useMobileStore.getState().accessToken;
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  if (res.status === 401 && auth && retry) {
    const nextToken = await refreshMobileTokens();
    if (nextToken) {
      return mobileRequest(path, { method, body, auth, retry: false });
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.error?.message || `API error (${res.status})`);
  }
  return json?.data;
}

export const mobileApi = {
  auth: {
    register: (body) => mobileRequest('/auth/register', { method: 'POST', body, auth: false }),
    login: (body) => mobileRequest('/auth/login', { method: 'POST', body, auth: false }),
    me: () => mobileRequest('/auth/me')
  },
  dashboard: {
    get: () => mobileRequest('/dashboard'),
    completeOnboarding: (body) => mobileRequest('/dashboard/onboarding', { method: 'POST', body })
  },
  targets: {
    list: () => mobileRequest('/targets'),
    update: (appKey, body) => mobileRequest(`/targets/${encodeURIComponent(appKey)}`, { method: 'PATCH', body }),
    create: (body) => mobileRequest('/targets', { method: 'POST', body })
  },
  usage: {
    log: (body) => mobileRequest('/usage/log', { method: 'POST', body })
  },
  focus: {
    start: (body) => mobileRequest('/focus/start', { method: 'POST', body }),
    complete: (id) => mobileRequest(`/focus/${encodeURIComponent(id)}/complete`, { method: 'POST' }),
    emergencyOverride: (id, body) =>
      mobileRequest(`/focus/${encodeURIComponent(id)}/emergency-override`, { method: 'POST', body })
  },
  interruptions: {
    getPreferences: () => mobileRequest('/interruptions/preferences'),
    updatePreferences: (body) => mobileRequest('/interruptions/preferences', { method: 'PATCH', body }),
    trigger: (body) => mobileRequest('/interruptions/trigger', { method: 'POST', body }),
    submitChallenge: (body) => mobileRequest('/interruptions/challenges/submit', { method: 'POST', body })
  },
  ai: {
    conversations: () => mobileRequest('/ai/conversations'),
    chat: (body) => mobileRequest('/ai/chat', { method: 'POST', body }),
    intervene: (body) => mobileRequest('/ai/intervene', { method: 'POST', body })
  },
  preferences: {
    get: () => mobileRequest('/preferences'),
    updateUser: (body) => mobileRequest('/preferences/user', { method: 'PATCH', body }),
    updateNotifications: (body) => mobileRequest('/preferences/notifications', { method: 'PATCH', body })
  },
  privacy: {
    clearHistory: () => mobileRequest('/privacy/history', { method: 'DELETE' }),
    deleteAccount: () => mobileRequest('/privacy/account', { method: 'DELETE' })
  }
};
