import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Target,
  Shield,
  Bot,
  Settings,
  Sun,
  Moon,
  Play,
  OctagonAlert,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { connectRealtimeSocket, disconnectRealtimeSocket } from '../../lib/socket.js';
import { useAuthStore } from '../../store/authStore.js';
import { useInterruptionStore } from '../../store/interruptionStore.js';
import { Button, NoticeBanner } from '../ui/Primitives.jsx';
import { InterruptionOverlay } from '../interruption/InterruptionOverlay.jsx';
import { FloatingAssistantWidget } from '../assistant/FloatingAssistantWidget.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/targets', label: 'Targets', icon: Target },
  { to: '/focus', label: 'Focus & Shield', icon: Shield },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export function AppShell({ children }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, accessToken, refreshToken, theme, setTheme, clearAuth } = useAuthStore();
  const {
    openInterruption,
    recentObjectIds,
    recentModeIds,
    realtimeBanner,
    setRealtimeBanner
  } = useInterruptionStore();
  const [socketConnected, setSocketConnected] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!accessToken) return undefined;
    connectRealtimeSocket(accessToken, {
      onConnected: setSocketConnected,
      onDashboardEvent: () => {
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        queryClient.invalidateQueries({ queryKey: ['targets'] });
        queryClient.invalidateQueries({ queryKey: ['focus-history'] });
      },
      onThresholdAlert: (payload) => {
        setRealtimeBanner({
          tone: payload.shouldInterrupt ? 'danger' : 'warn',
          title: payload.shouldInterrupt
            ? `${payload.appName} limit exceeded`
            : `${payload.appName} approaching daily cap`,
          message: `${Math.round(payload.minutesUsedToday)}m logged today. ${
            payload.shouldInterrupt ? 'Triggering focus shield.' : 'Slow down before the shield locks.'
          }`
        });
      }
    });
    return () => disconnectRealtimeSocket();
  }, [accessToken, queryClient, setRealtimeBanner]);

  const quickFocusMutation = useMutation({
    mutationFn: () =>
      api.focus.start({
        mode: 'focus',
        plannedDurationMinutes: 25,
        goalStatement: 'Quick deep-focus block'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['focus-history'] });
    },
    onError: (err) => {
      setRealtimeBanner({ tone: 'warn', title: 'Focus Session', message: err.message });
    }
  });

  const stopScrollingMutation = useMutation({
    mutationFn: (appKey = 'instagram') =>
      api.interruptions.trigger({
        appKey,
        recentObjectIds,
        recentModeIds,
        platform: 'web'
      }),
    onSuccess: (data) => {
      openInterruption(data.interruption);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  async function handleThemeToggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      await api.preferences.updateUser({ theme: next });
    } catch {
      // Preference sync will retry when online
    }
  }

  async function handleLogout() {
    try {
      await api.auth.logout(refreshToken);
    } catch {
      // Clear local session regardless
    }
    disconnectRealtimeSocket();
    clearAuth();
    navigate('/auth');
  }

  return (
    <div className="flex min-h-screen bg-surface-subtle text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-mono text-xs font-bold text-accent-foreground">
              SB
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-ink">ScrollBlock AI</div>
              <div className="text-[10px] text-ink-muted">Free Forever</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-surface-muted text-ink'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line p-4">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-ink">{user?.displayName}</div>
              <div className="truncate text-[11px] text-ink-muted">{user?.email}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <span
                className={`h-2 w-2 rounded-full ${
                  socketConnected ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-zinc-400'
                }`}
              />
              <span className="hidden sm:inline">
                {socketConnected ? 'Live sync active' : 'Connected'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={stopScrollingMutation.isPending}
              onClick={() => stopScrollingMutation.mutate('instagram')}
            >
              <OctagonAlert className="h-3.5 w-3.5" />
              <span>Stop Scrolling</span>
            </Button>

            <Button
              size="sm"
              variant="primary"
              disabled={quickFocusMutation.isPending}
              onClick={() => quickFocusMutation.mutate()}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Quick Start Focus</span>
            </Button>

            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-line bg-surface p-3 lg:hidden">
            <nav className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                      isActive ? 'bg-surface-muted text-ink' : 'text-ink-secondary'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6">
          {realtimeBanner && (
            <NoticeBanner
              tone={realtimeBanner.tone}
              title={realtimeBanner.title}
              message={realtimeBanner.message}
              onDismiss={() => setRealtimeBanner(null)}
            />
          )}
          {children}
        </main>
      </div>

      {/* Unified Live Interruption Engine Overlay */}
      <InterruptionOverlay
        onRequestAnother={(appKey) => stopScrollingMutation.mutate(appKey || 'instagram')}
        onChallengeSuccess={() => queryClient.invalidateQueries({ queryKey: ['dashboard'] })}
      />

      {/* Floating AI Focus Assistant Widget */}
      <FloatingAssistantWidget />
    </div>
  );
}
