import { useAuthStore } from '../store/authStore.js';

let refreshPromise = null;

async function performTokenRefresh() {
  const { refreshToken, setAuth, clearAuth } = useAuthStore.getState();
  if (!refreshToken) {
    clearAuth();
    return null;
  }

  const res = await fetch('/api/v1/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ refreshToken })
  });

  if (!res.ok) {
    clearAuth();
    return null;
  }

  const payload = await res.json();
  const data = payload?.data;
  if (!data?.accessToken) {
    clearAuth();
    return null;
  }

  setAuth({
    user: data.user,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken
  });
  return data.accessToken;
}

export async function apiRequest(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = useAuthStore.getState().accessToken;
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api/v1${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  if (res.status === 401 && auth && retry) {
    if (!refreshPromise) {
      refreshPromise = performTokenRefresh().finally(() => {
        refreshPromise = null;
      });
    }
    const newAccessToken = await refreshPromise;
    if (newAccessToken) {
      return apiRequest(path, { method, body, auth, retry: false });
    }
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = new Error(json?.error?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = json?.error?.code || 'REQUEST_FAILED';
    err.details = json?.error?.details || null;
    throw err;
  }

  return json?.data;
}

export const api = {
  auth: {
    register: (body) => apiRequest('/auth/register', { method: 'POST', body, auth: false }),
    login: (body) => apiRequest('/auth/login', { method: 'POST', body, auth: false }),
    logout: (refreshToken) => apiRequest('/auth/logout', { method: 'POST', body: { refreshToken } }),
    me: () => apiRequest('/auth/me')
  },
  dashboard: {
    get: () => apiRequest('/dashboard'),
    platformInfo: () => apiRequest('/dashboard/platform-info'),
    completeOnboarding: (body) => apiRequest('/dashboard/onboarding', { method: 'POST', body })
  },
  targets: {
    catalog: () => apiRequest('/targets/catalog'),
    list: () => apiRequest('/targets'),
    create: (body) => apiRequest('/targets', { method: 'POST', body }),
    update: (appKey, body) => apiRequest(`/targets/${encodeURIComponent(appKey)}`, { method: 'PATCH', body }),
    remove: (appKey) => apiRequest(`/targets/${encodeURIComponent(appKey)}`, { method: 'DELETE' })
  },
  usage: {
    log: (body) => apiRequest('/usage/log', { method: 'POST', body }),
    history: (days = 7) => apiRequest(`/usage/history?days=${days}`),
    resetToday: () => apiRequest('/usage/reset-today', { method: 'POST' })
  },
  focus: {
    active: () => apiRequest('/focus/active'),
    history: () => apiRequest('/focus/history'),
    start: (body) => apiRequest('/focus/start', { method: 'POST', body }),
    complete: (id) => apiRequest(`/focus/${encodeURIComponent(id)}/complete`, { method: 'POST' }),
    emergencyOverride: (id, body) =>
      apiRequest(`/focus/${encodeURIComponent(id)}/emergency-override`, { method: 'POST', body })
  },
  interruptions: {
    registry: () => apiRequest('/interruptions/registry'),
    getPreferences: () => apiRequest('/interruptions/preferences'),
    updatePreferences: (body) => apiRequest('/interruptions/preferences', { method: 'PATCH', body }),
    trigger: (body) => apiRequest('/interruptions/trigger', { method: 'POST', body }),
    submitChallenge: (body) => apiRequest('/interruptions/challenges/submit', { method: 'POST', body })
  },
  ai: {
    status: () => apiRequest('/ai/status'),
    conversations: () => apiRequest('/ai/conversations'),
    dailySummary: () => apiRequest('/ai/daily-summary'),
    chat: (body) => apiRequest('/ai/chat', { method: 'POST', body }),
    intervene: (body) => apiRequest('/ai/intervene', { method: 'POST', body }),
    deleteConversation: (id) => apiRequest(`/ai/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  preferences: {
    get: () => apiRequest('/preferences'),
    updateUser: (body) => apiRequest('/preferences/user', { method: 'PATCH', body }),
    updateNotifications: (body) => apiRequest('/preferences/notifications', { method: 'PATCH', body })
  },
  privacy: {
    exportData: () => apiRequest('/privacy/export'),
    clearHistory: () => apiRequest('/privacy/history', { method: 'DELETE' }),
    deleteAccount: () => apiRequest('/privacy/account', { method: 'DELETE' })
  }
};
