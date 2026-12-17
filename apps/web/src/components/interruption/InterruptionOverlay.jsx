import React, { useEffect, useState } from 'react';
import { ShieldAlert, RotateCcw, CheckCircle2, Lock } from 'lucide-react';
import { useInterruptionStore } from '../../store/interruptionStore.js';
import { MaleCatCharacter } from '../illustrations/MaleCatCharacter.jsx';
import { RegistryObjectGraphic } from '../illustrations/RegistryObjectGraphic.jsx';
import { FocusChallengeRunner } from './FocusChallengeRunner.jsx';
import { Badge, Button } from '../ui/Primitives.jsx';

export function InterruptionOverlay({ onRequestAnother, onChallengeSuccess }) {
  const { activeInterruption, closeInterruption } = useInterruptionStore();
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [objectRemainingClicks, setObjectRemainingClicks] = useState({});
  const [challengeSolved, setChallengeSolved] = useState(false);

  useEffect(() => {
    if (!activeInterruption) return;
    const minSeconds =
      activeInterruption.catBehavior?.minimumLockSeconds ||
      (activeInterruption.intensity === 'relentless'
        ? 12
        : activeInterruption.intensity === 'annoying'
          ? 6
          : 3);
    setLockSecondsLeft(minSeconds);
    setChallengeSolved(!activeInterruption.challenge);

    const clickMap = {};
    (activeInterruption.objects || []).forEach((obj) => {
      clickMap[obj.id] = obj.dismissClicksRequired || 3;
    });
    setObjectRemainingClicks(clickMap);
  }, [activeInterruption]);

  useEffect(() => {
    if (!activeInterruption || lockSecondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setLockSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeInterruption, lockSecondsLeft]);

  if (!activeInterruption) return null;

  const remainingObjects = (activeInterruption.objects || []).filter(
    (obj) => (objectRemainingClicks[obj.id] || 0) > 0
  );

  const canDismiss =
    lockSecondsLeft === 0 &&
    remainingObjects.length === 0 &&
    challengeSolved;

  const mode = activeInterruption.effectiveMode;

  function handleObjectTap(objId) {
    setObjectRemainingClicks((prev) => ({
      ...prev,
      [objId]: Math.max(0, (prev[objId] || 1) - 1)
    }));
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="ScrollBlock AI Interruption Shield"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-line-strong bg-surface-elevated p-6 sm:p-8 shadow-overlay">
        {/* Top Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-ink" />
            <span className="text-xs font-semibold uppercase tracking-wider text-ink">
              ScrollBlock Shield Active
            </span>
            <Badge tone="neutral">{activeInterruption.modeMeta?.shortLabel || mode}</Badge>
            {activeInterruption.strictMode && <Badge tone="danger">Strict Lock</Badge>}
          </div>
          <div className="font-mono text-xs text-ink-secondary">
            {activeInterruption.appName}: {Math.round(activeInterruption.minutesUsedToday)}m /{' '}
            {activeInterruption.dailyLimitMinutes}m
          </div>
        </div>

        {/* Mode Visual Stage */}
        <div className="my-6 flex flex-col items-center text-center">
          {mode === 'male_cat' && (
            <div className="w-full overflow-hidden py-2">
              <MaleCatCharacter
                expression={activeInterruption.catBehavior?.expression || 'judging'}
                staringEnabled={activeInterruption.catBehavior?.staringEnabled !== false}
                movementEnabled={activeInterruption.catBehavior?.movementEnabled !== false}
                paceSpeedMs={activeInterruption.catBehavior?.paceSpeedMs || 3800}
                size={176}
              />
              <div className="mt-1 text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                {activeInterruption.catBehavior?.name || 'Milo (Chief Anti-Scroll Inspector)'}
              </div>
            </div>
          )}

          {mode === 'random_object' && (
            <div className="w-full space-y-3">
              <div className="text-xs text-ink-secondary">
                {remainingObjects.length > 0
                  ? `Stubborn blockers active (${remainingObjects.length} remaining). Click each object repeatedly to clear it.`
                  : 'All visual blockers cleared.'}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(activeInterruption.objects || []).map((obj) => {
                  const left = objectRemainingClicks[obj.id] || 0;
                  const animClass =
                    obj.behavior === 'bounce'
                      ? 'animate-obj-bounce'
                      : obj.behavior === 'grow'
                        ? 'animate-obj-grow'
                        : 'animate-obj-drift';
                  return (
                    <button
                      key={obj.id}
                      type="button"
                      disabled={left === 0}
                      onClick={() => handleObjectTap(obj.id)}
                      className={`flex items-center gap-3.5 rounded-xl border p-3.5 text-left transition-all ${
                        left === 0
                          ? 'border-line bg-surface-subtle opacity-40'
                          : `border-line-strong bg-surface hover:border-ink ${animClass}`
                      }`}
                    >
                      <RegistryObjectGraphic illustrationKey={obj.illustrationKey} size={46} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">{obj.label}</span>
                          <Badge tone={left === 0 ? 'ok' : 'neutral'}>
                            {left === 0 ? 'Cleared' : `${left} clicks left`}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-secondary">{obj.caption}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'fullscreen_shield' && (
            <div className="w-full rounded-xl border border-line bg-surface-subtle px-6 py-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface">
                <Lock className="h-5 w-5 text-ink" />
              </div>
              <div className="mt-4 font-mono text-3xl font-semibold tracking-tight text-ink tabular-nums">
                {Math.round(activeInterruption.minutesUsedToday)}m logged
              </div>
              <div className="mt-1 text-xs text-ink-secondary">
                Daily target for {activeInterruption.appName} is {activeInterruption.dailyLimitMinutes}m.
              </div>
            </div>
          )}

          {mode === 'ai_roast' && (
            <div className="w-full rounded-xl border border-line bg-surface-subtle px-6 py-5 text-left">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                <span>AI Focus Intervention</span>
                <span>Source: {activeInterruption.messageProvider}</span>
              </div>
              <p className="mt-3 text-lg font-semibold leading-snug text-ink">
                "{activeInterruption.message}"
              </p>
            </div>
          )}

          {/* Core Interruption Copy (shown across modes except ai_roast where it is featured above) */}
          {mode !== 'ai_roast' && (
            <div className="mt-4 max-w-lg space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                {activeInterruption.message}
              </h2>
              <p className="text-xs text-ink-secondary">
                Close {activeInterruption.appName} and redirect your attention back to scheduled work.
              </p>
            </div>
          )}

          {/* Focus Challenge Lock */}
          {activeInterruption.challenge && !challengeSolved && (
            <div className="mt-5 w-full max-w-lg">
              <FocusChallengeRunner
                challenge={activeInterruption.challenge}
                onCompleted={() => {
                  setChallengeSolved(true);
                  onChallengeSuccess?.();
                }}
              />
            </div>
          )}

          {activeInterruption.challenge && challengeSolved && (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Focus challenge verified
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRequestAnother?.(activeInterruption.appKey)}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Next Interruption
          </Button>

          <div className="flex items-center gap-2">
            {!canDismiss && (
              <span className="font-mono text-xs text-ink-muted">
                {lockSecondsLeft > 0
                  ? `Wait ${lockSecondsLeft}s`
                  : remainingObjects.length > 0
                    ? `Clear ${remainingObjects.length} blocker(s)`
                    : 'Complete challenge'}
              </span>
            )}
            <Button
              variant="primary"
              disabled={!canDismiss}
              onClick={closeInterruption}
            >
              Return to Focus
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
