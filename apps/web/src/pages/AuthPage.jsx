import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Check } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuthStore } from '../store/authStore.js';
import { Button, Card, Input } from '../components/ui/Primitives.jsx';
import { MaleCatCharacter } from '../components/illustrations/MaleCatCharacter.jsx';

export function AuthPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [mode, setMode] = useState('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data =
        mode === 'register'
          ? await api.auth.register({ email, password, displayName })
          : await api.auth.login({ email, password });

      setAuth({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        onboardingCompleted: data.onboardingCompleted
      });

      navigate(data.onboardingCompleted ? '/' : '/onboarding');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-10">
      <div className="grid w-full max-w-4xl grid-cols-1 gap-8 md:grid-cols-2 md:items-center">
        {/* Left Editorial Pitch */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
            <Shield className="h-3.5 w-3.5 text-ink" />
            <span>Free Forever. No subscriptions or locked shields.</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Make doomscrolling too irritating to continue.
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">
              ScrollBlock AI pairs strict daily app targets across Android, iOS, and web with
              customizable interruptions, focus challenges, and a privacy-first AI focus assistant.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
            <MaleCatCharacter expression="judging" staringEnabled movementEnabled={false} size={86} />
            <div className="space-y-1 text-xs">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Chief Anti-Scroll Inspector
              </div>
              <p className="font-medium text-ink">
                "Your 5-minute break became 45 minutes. Go back to your actual goals."
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-ink-secondary">
            {[
              'All 6 interruption modes unlocked for everyone forever',
              'Native Android UsageStats + iOS Screen Time architecture',
              'Local AI fallback included with zero external API keys required'
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-ink" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Auth Card */}
        <Card padding="p-6 sm:p-7">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                {mode === 'register' ? 'Create your account' : 'Sign in to ScrollBlock AI'}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {mode === 'register'
                  ? 'Set your distracting app targets in under two minutes.'
                  : 'Welcome back. Pick up your focus streak.'}
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-mono text-xs font-bold text-accent-foreground">
              SB
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <Input
                label="Display Name"
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
              />
            )}

            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <Input
              label="Password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />

            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Create Free Account'
                  : 'Sign In'}
            </Button>
          </form>

          <div className="mt-5 border-t border-line pt-4 text-center text-xs text-ink-secondary">
            {mode === 'register' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="font-medium text-ink underline"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to ScrollBlock AI?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-medium text-ink underline"
                >
                  Create an account
                </button>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
