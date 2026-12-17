import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Zap, Trash2, Bot, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import { Badge, Button, Card, SectionHeader, Select, Toggle } from '../components/ui/Primitives.jsx';

const PERSONALITY_OPTIONS = [
  { value: 'blunt_coach', label: 'Blunt Focus Coach' },
  { value: 'sarcastic_cat', label: 'Milo (Sarcastic Cat)' },
  { value: 'calm_mentor', label: 'Calm Minimal Mentor' },
  { value: 'drill_sergeant', label: 'Strict Accountability' }
];

const QUICK_PROMPTS = [
  'I wasted 2 hours on Instagram today.',
  'Give me my daily focus summary and biggest distraction.',
  'Recommend stricter daily limits for my apps.',
  'Roast me so I close Reels right now.'
];

export function AssistantPage() {
  const queryClient = useQueryClient();
  const [activeConvId, setActiveConvId] = useState(null);
  const [draft, setDraft] = useState('');
  const [personality, setPersonality] = useState('blunt_coach');
  const [intervention, setIntervention] = useState(null);

  const { data: convData } = useQuery({
    queryKey: ['ai-conversations'],
    queryFn: api.ai.conversations
  });

  const { data: summaryData } = useQuery({
    queryKey: ['ai-summary'],
    queryFn: api.ai.dailySummary
  });

  const chatMutation = useMutation({
    mutationFn: (payload) => api.ai.chat(payload),
    onSuccess: (res) => {
      setActiveConvId(res.conversation._id);
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
    }
  });

  const interveneMutation = useMutation({
    mutationFn: () => api.ai.intervene({ personality }),
    onSuccess: (res) => setIntervention(res.intervention)
  });

  const toggleConsentMutation = useMutation({
    mutationFn: (allowAiUsageContext) =>
      api.preferences.updateUser({ privacySettings: { allowAiUsageContext } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const deleteConvMutation = useMutation({
    mutationFn: (id) => api.ai.deleteConversation(id),
    onSuccess: (_data, id) => {
      if (activeConvId === id) setActiveConvId(null);
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
    }
  });

  const applyTargetMutation = useMutation({
    mutationFn: ({ appKey, recommendedDailyLimitMinutes }) =>
      api.targets.update(appKey, { dailyLimitMinutes: recommendedDailyLimitMinutes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['targets'] });
    }
  });

  const conversations = convData?.conversations || [];
  const activeConversation =
    conversations.find((c) => c._id === activeConvId) || conversations[0] || null;

  function sendMessage(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed || chatMutation.isPending) return;
    setDraft('');
    chatMutation.mutate({
      conversationId: activeConvId || undefined,
      message: trimmed,
      personality
    });
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Focus Assistant"
        subtitle="Context-aware scroll analysis, target recommendations, and instant interventions. Works offline via local fallback or with any configured provider."
        action={
          <Button
            size="sm"
            variant="secondary"
            disabled={interveneMutation.isPending}
            onClick={() => interveneMutation.mutate()}
          >
            <Zap className="h-3.5 w-3.5" /> Quick AI Intervention
          </Button>
        }
      />

      {/* Explicit Privacy Consent + Provider Status */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 text-ink" />
            <div className="text-xs">
              <div className="font-semibold text-ink">
                Usage Context Consent & Provider Transparency
              </div>
              <p className="mt-0.5 text-ink-secondary">
                Active engine:{' '}
                <span className="font-mono text-ink">
                  {summaryData?.aiProvider?.activeProvider || 'local_fallback'}
                </span>
                . Usage statistics are never sent to external AI providers unless you explicitly opt in.
              </p>
            </div>
          </div>
          <Toggle
            label="Share today's usage stats with assistant"
            checked={Boolean(summaryData?.contextEnabled)}
            onChange={(val) => toggleConsentMutation.mutate(val)}
          />
        </div>
      </Card>

      {intervention && (
        <Card className="border-line-strong">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Quick Intervention ({intervention.provider})
              </div>
              <div className="mt-1 text-base font-semibold text-ink">{intervention.message}</div>
              <div className="mt-1 text-xs text-ink-secondary">{intervention.recommendedAction}</div>
            </div>
            <Badge tone="neutral">
              {Math.round(intervention.remainingDailyAllowanceMinutes)}m remaining today
            </Badge>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        {/* Conversation Sidebar */}
        <Card className="space-y-4 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">Threads</span>
            <Button size="sm" variant="secondary" onClick={() => setActiveConvId('new')}>
              New Thread
            </Button>
          </div>

          <Select
            label="Assistant Personality"
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
            options={PERSONALITY_OPTIONS}
          />

          <div className="space-y-1.5">
            {conversations.map((conv) => {
              const selected = activeConversation?._id === conv._id && activeConvId !== 'new';
              return (
                <div
                  key={conv._id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                    selected
                      ? 'border-ink bg-surface-subtle text-ink'
                      : 'border-transparent hover:bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv._id)}
                    className="min-w-0 flex-1 truncate text-left font-medium"
                  >
                    {conv.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConvMutation.mutate(conv._id)}
                    aria-label="Delete thread"
                    className="text-ink-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
            {conversations.length === 0 && (
              <div className="py-4 text-center text-xs text-ink-muted">No conversations yet.</div>
            )}
          </div>
        </Card>

        {/* Main Chat Surface */}
        <Card className="flex h-[560px] flex-col lg:col-span-3" padding="p-0">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-ink" />
              <span className="text-sm font-semibold text-ink">
                {activeConvId === 'new' || !activeConversation
                  ? 'New Coaching Conversation'
                  : activeConversation.title}
              </span>
            </div>
            <Badge tone="neutral">
              {PERSONALITY_OPTIONS.find((p) => p.value === personality)?.label}
            </Badge>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {(activeConvId === 'new' || !activeConversation?.messages?.length) && (
              <div className="space-y-3 py-6">
                <div className="text-xs font-medium text-ink-muted">Suggested prompts</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        setActiveConvId(null);
                        sendMessage(prompt);
                      }}
                      className="rounded-xl border border-line bg-surface-subtle p-3 text-left text-xs text-ink-secondary transition-colors hover:border-ink hover:text-ink"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeConvId !== 'new' &&
              (activeConversation?.messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-accent text-accent-foreground'
                        : 'border border-line bg-surface-subtle text-ink'
                    }`}
                  >
                    {msg.content}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-ink-muted">
                    <span>{msg.role === 'user' ? 'You' : `ScrollBlock AI (${msg.provider})`}</span>
                    {msg.role === 'assistant' && msg.contextUsed && <span>Usage-aware</span>}
                  </div>
                  {msg.suggestedAction?.type === 'update_target' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="mt-2"
                      disabled={applyTargetMutation.isPending}
                      onClick={() => applyTargetMutation.mutate(msg.suggestedAction)}
                    >
                      Apply Recommendation: {msg.suggestedAction.appName}{' '}
                      {msg.suggestedAction.recommendedDailyLimitMinutes}m/day
                    </Button>
                  )}
                </div>
              ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (activeConvId === 'new') setActiveConvId(null);
              sendMessage(draft);
            }}
            className="flex items-center gap-2.5 border-t border-line p-4"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Example: I wasted 2 hours on Instagram today..."
              className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-ink focus:outline-none"
            />
            <Button type="submit" disabled={chatMutation.isPending || !draft.trim()}>
              <Send className="h-4 w-4" /> Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
