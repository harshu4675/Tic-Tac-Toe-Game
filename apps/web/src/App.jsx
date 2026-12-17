import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore.js';
import { AppShell } from './components/layout/AppShell.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { OnboardingPage } from './pages/OnboardingPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { TargetsPage } from './pages/TargetsPage.jsx';
import { FocusStudioPage } from './pages/FocusStudioPage.jsx';
import { AssistantPage } from './pages/AssistantPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10000
    }
  }
});

function ProtectedRoute({ children, allowUnboarded = false }) {
  const { accessToken, onboardingCompleted } = useAuthStore();
  if (!accessToken) {
    return <Navigate to="/auth" replace />;
  }
  if (!allowUnboarded && !onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

export function App() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const onboardingCompleted = useAuthStore((s) => s.onboardingCompleted);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            path="/auth"
            element={
              accessToken ? (
                <Navigate to={onboardingCompleted ? '/' : '/onboarding'} replace />
              ) : (
                <AuthPage />
              )
            }
          />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute allowUnboarded>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell>
                  <DashboardPage />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/targets"
            element={
              <ProtectedRoute>
                <AppShell>
                  <TargetsPage />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/focus"
            element={
              <ProtectedRoute>
                <AppShell>
                  <FocusStudioPage />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/assistant"
            element={
              <ProtectedRoute>
                <AppShell>
                  <AssistantPage />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <AppShell>
                  <SettingsPage />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
