import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { Button, ProgressBar } from '../ui/Primitives.jsx';

export function FocusChallengeRunner({ challenge, onCompleted }) {
  const [textValue, setTextValue] = useState('');
  const [sequence, setSequence] = useState([]);
  const [heldSeconds, setHeldSeconds] = useState(0);
  const [holding, setHolding] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef(Date.now());
  const holdTimerRef = useRef(null);

  useEffect(() => {
    setTextValue('');
    setSequence([]);
    setHeldSeconds(0);
    setHolding(false);
    setFeedback('');
    startedAtRef.current = Date.now();
  }, [challenge?.id]);

  useEffect(() => {
    if (!holding) {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
      return undefined;
    }
    const tickStart = Date.now();
    holdTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - tickStart) / 1000;
      setHeldSeconds(elapsed);
      if (elapsed >= (challenge?.clientData?.requiredSeconds || 8)) {
        clearInterval(holdTimerRef.current);
        setHolding(false);
        submitResponse({ heldSeconds: Math.ceil(elapsed) });
      }
    }, 100);
    return () => clearInterval(holdTimerRef.current);
  }, [holding, challenge]);

  async function submitResponse(responsePayload) {
    if (submitting || !challenge?.id) return;
    setSubmitting(true);
    setFeedback('');
    try {
      const durationSeconds = Math.round((Date.now() - startedAtRef.current) / 1000);
      const result = await api.interruptions.submitChallenge({
        challengeId: challenge.id,
        response: responsePayload,
        durationSeconds
      });
      setFeedback(result.feedback);
      if (result.passed) {
        onCompleted?.(result);
      }
    } catch (err) {
      setFeedback(err.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!challenge) return null;

  return (
    <div className="space-y-4 rounded-xl border border-line bg-surface p-4 text-left">
      <div className="space-y-1">
        <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
          Required Focus Challenge
        </div>
        <div className="text-sm font-semibold text-ink">{challenge.title}</div>
        <p className="text-xs text-ink-secondary">{challenge.prompt}</p>
      </div>

      {challenge.challengeType === 'typing_pledge' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitResponse(textValue);
          }}
          className="space-y-3"
        >
          <div className="select-none rounded-lg border border-line bg-surface-subtle px-3 py-2 font-mono text-xs text-ink">
            {challenge.clientData?.targetPhrase}
          </div>
          <input
            type="text"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            placeholder="Type the exact sentence (paste disabled)"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
          />
          <Button type="submit" disabled={submitting || !textValue.trim()} className="w-full">
            {submitting ? 'Verifying...' : 'Verify Commitment'}
          </Button>
        </form>
      )}

      {challenge.challengeType === 'math_sprint' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitResponse(textValue);
          }}
          className="space-y-3"
        >
          <div className="rounded-lg border border-line bg-surface-subtle px-3 py-3 text-center font-mono text-lg font-semibold text-ink">
            {challenge.clientData?.expression} = ?
          </div>
          <input
            type="number"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="Enter numeric result"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
          />
          <Button type="submit" disabled={submitting || textValue === ''} className="w-full">
            {submitting ? 'Checking...' : 'Submit Answer'}
          </Button>
        </form>
      )}

      {challenge.challengeType === 'goal_reflection' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitResponse(textValue);
          }}
          className="space-y-3"
        >
          <textarea
            rows={2}
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="Example: Complete backend PR review and write unit tests"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
          />
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span>
              {textValue.trim().length} / {challenge.clientData?.minChars || 20} characters minimum
            </span>
          </div>
          <Button type="submit" disabled={submitting || !textValue.trim()} className="w-full">
            {submitting ? 'Submitting...' : 'Confirm Next Task'}
          </Button>
        </form>
      )}

      {challenge.challengeType === 'breathing_hold' && (
        <div className="space-y-3">
          <ProgressBar
            value={(heldSeconds / (challenge.clientData?.requiredSeconds || 8)) * 100}
          />
          <div className="flex items-center justify-between font-mono text-xs text-ink-secondary">
            <span>{heldSeconds.toFixed(1)}s held</span>
            <span>Target: {challenge.clientData?.requiredSeconds || 8}s</span>
          </div>
          <button
            type="button"
            onPointerDown={() => {
              setHeldSeconds(0);
              setHolding(true);
            }}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            className={`w-full select-none rounded-xl border py-3.5 text-sm font-medium transition-colors ${
              holding
                ? 'border-ink bg-accent text-accent-foreground'
                : 'border-line-strong bg-surface-subtle text-ink hover:bg-surface-muted'
            }`}
          >
            {holding ? 'Keep Holding...' : 'Press and Hold Continuously'}
          </button>
        </div>
      )}

      {challenge.challengeType === 'tap_sequence' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(challenge.clientData?.nodes || []).map((num) => {
              const picked = sequence.includes(num);
              return (
                <button
                  key={num}
                  type="button"
                  disabled={picked || submitting}
                  onClick={() => {
                    const nextSeq = [...sequence, num];
                    setSequence(nextSeq);
                    if (nextSeq.length === (challenge.clientData?.count || 4)) {
                      submitResponse(nextSeq);
                    }
                  }}
                  className={`h-11 rounded-lg border font-mono text-sm font-semibold transition-all ${
                    picked
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-line bg-surface-subtle text-ink hover:border-ink'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Selected: {sequence.join(' -> ') || 'None'}</span>
            <button
              type="button"
              onClick={() => setSequence([])}
              className="underline hover:text-ink"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">
          {feedback}
        </div>
      )}
    </div>
  );
}
