import React from 'react';

export function DailyUsageChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-ink-muted">
        No usage records logged yet.
      </div>
    );
  }

  const maxMinutes = Math.max(
    60,
    ...data.map((d) => Math.max(d.scrollingMinutes || 0, d.allowanceMinutes || 45))
  );
  const allowance = data[0]?.allowanceMinutes || 45;
  const allowanceLinePercent = Math.min(100, (allowance / maxMinutes) * 100);

  return (
    <div className="space-y-3">
      <div className="relative flex h-44 items-end gap-2.5 pt-6">
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink-muted/60"
          style={{ bottom: `${allowanceLinePercent}%` }}
        >
          <span className="absolute -top-4 right-0 bg-surface-elevated px-1 text-[10px] font-mono text-ink-muted">
            Cap {allowance}m
          </span>
        </div>

        {data.map((day) => {
          const heightPct = Math.max(3, Math.round(((day.scrollingMinutes || 0) / maxMinutes) * 100));
          return (
            <div key={day.dateKey} className="group flex flex-1 flex-col items-center gap-1.5">
              <div className="text-[10px] font-mono text-ink-muted opacity-0 transition-opacity group-hover:opacity-100">
                {Math.round(day.scrollingMinutes || 0)}m
              </div>
              <div className="flex h-32 w-full items-end justify-center">
                <div
                  title={`${day.label}: ${day.scrollingMinutes}m scrolling, ${day.focusMinutes}m focus`}
                  className={`w-full max-w-[34px] rounded-t-md transition-all duration-300 ${
                    day.exceeded
                      ? 'bg-red-600/85 dark:bg-red-400/85'
                      : 'bg-accent/90 group-hover:bg-accent'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-ink-secondary">{day.label}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-ink-muted">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-accent" /> Within limit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-red-600 dark:bg-red-400" /> Limit exceeded
          </span>
        </div>
        <span className="font-mono">7-day rolling window</span>
      </div>
    </div>
  );
}
