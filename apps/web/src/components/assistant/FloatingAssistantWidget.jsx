import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, X, Send, Zap, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useInterruptionStore } from '../../store/interruptionStore.js';
import { Badge, Button } from '../ui/Primitives.jsx';

const PERSONALITY_LABELS = {
  blunt_coach: 'Blunt Coach',
  sarcastic_cat: 'Sarcastic Cat',
  calm_mentor: 'Calm Mentor',
  drill_sergeant: 'Drill Sergeant'
};

export function FloatingAssistantWidget() {
  const queryClient = useQueryClient();
  const { widgetOpen, toggleWidget, setWidgetOpen } = useInterruptionStore();
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [personality, setPersonality] = useState('blunt_coach');
  const [interventionNote, setInterventionNote] = useState(null);

  const summaryQuery = useQuery({
    queryKey: ['ai-summary'],
    queryFn: api.ai.dailySummary,
    enabled: widgetOpen
  });

  const chatMutation = useMutation({
    mutationFn: (payload) => api.ai.chat(payload),
    onSuccess: (data) => {
      setConversationId(data.conversation._id);
      setMessages(data.conversation.messages || []);
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
    }
  });

  const interveneMutation = useMutation({
    mutationFn: () => api.ai.intervene({ personality }),
    onSuccess: (data) => {
      setInterventionNote(data.intervention);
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

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || chatMutation.isPending) return;
    setInput('');
    chatMutation.mutate({
      conversationId: conversationId || undefined,
      message: trimmed,
      personality
    });
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {widgetOpen ? (
        <div className="flex h-[520px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface-elevated shadow-overlay">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-ink">AI Focus Assistant</div>
                <div className="text-[11px] text-ink-muted">
                  {summaryQuery.data?.contextEnabled ? 'Usage context on' : 'Private mode'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/assistant"
                onClick={() => setWidgetOpen(false)}
                title="Open full AI workspace"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setWidgetOpen(false)}
                aria-label="Close AI assistant widget"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Personality + Quick Intervention */}
          <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-subtle px-3.5 py-2">
            <select
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              aria-label="Assistant personality"
              className="rounded-md border border-line bg-surface px-2 py-1 text-xs text-ink focus:border-ink focus:outline-none"
            >
              {Object.entries(PERSONALITY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              disabled={interveneMutation.isPending}
              onClick={() => interveneMutation.mutate()}
            >
              <Zap className="h-3 w-3" /> Quick Intervene
            </Button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {summaryQuery.data?.metrics && (
              <div className="rounded-xl border border-line bg-surface-subtle p-3 text-xs">
                <div className="flex items-center justify-between font-medium text-ink">
                  <span>Daily Budget Snapshot</span>
                  <Badge tone="neutral">Score {summaryQuery.data.metrics.focusScore}/100</Badge>
                </div>
                <div className="mt-1.5 text-ink-secondary">
                  {Math.round(summaryQuery.data.metrics.totalScrollingMinutesToday)}m scrolled today.{' '}
                  {Math.round(summaryQuery.data.metrics.remainingDailyAllowanceMinutes)}m remaining.
                </div>
              </div>
            )}

            {interventionNote && (
              <div className="rounded-xl border border-line-strong bg-surface p-3 text-xs">
                <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Instant Intervention
                </div>
                <p className="mt-1 font-medium text-ink">{interventionNote.message}</p>
                <p className="mt-1 text-ink-secondary">{interventionNote.recommendedAction}</p>
              </div>
            )}

            {messages.length === 0 && (
              <div className="space-y-1.5 pt-2">
                <div className="text-[11px] font-medium text-ink-muted">Try asking:</div>
                {[
                  'I wasted 2 hours on Instagram today.',
                  'Give me my focus summary for today.',
                  'Roast me so I stop scrolling Reels.'
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      chatMutation.mutate({
                        conversationId: conversationId || undefined,
                        message: prompt,
                        personality
                      })
                    }
                    className="block w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-xs text-ink-secondary transition-colors hover:border-ink hover:text-ink"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-accent text-accent-foreground'
                      : 'border border-line bg-surface-subtle text-ink'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.suggestedAction?.type === 'update_target' && (
                  <button
                    type="button"
                    disabled={applyTargetMutation.isPending}
                    onClick={() => applyTargetMutation.mutate(msg.suggestedAction)}
                    className="mt-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-surface-muted"
                  >
                    Apply: Set {msg.suggestedAction.appName} to{' '}
                    {msg.suggestedAction.recommendedDailyLimitMinutes}m/day
                  </button>
                )}
              </div>
            ))}

            {chatMutation.isPending && (
              <div className="text-xs text-ink-muted">Analyzing your focus state...</div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-line p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your scroll habits..."
              className="flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink focus:border-ink focus:outline-none"
            />
            <Button type="submit" size="sm" disabled={chatMutation.isPending || !input.trim()}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={toggleWidget}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-accent px-4 text-xs font-medium text-accent-foreground shadow-elevated transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <Bot className="h-4 w-4" />
          <span>AI Assistant</span>
        </button>
      )}
    </div>
  );
}
