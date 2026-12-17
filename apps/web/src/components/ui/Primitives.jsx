import React from 'react';
import { X } from 'lucide-react';

export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`rounded-xl border border-line bg-surface-elevated shadow-card transition-colors ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...rest
}) {
  const variants = {
    primary:
      'bg-accent text-accent-foreground border border-transparent hover:opacity-90 active:scale-[0.99]',
    secondary:
      'bg-surface-elevated text-ink border border-line hover:bg-surface-muted active:scale-[0.99]',
    ghost:
      'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-muted hover:text-ink',
    danger:
      'bg-surface-elevated text-red-700 dark:text-red-400 border border-red-300 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40'
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs font-medium rounded-lg gap-1.5',
    md: 'h-9 px-3.5 text-sm font-medium rounded-lg gap-2',
    lg: 'h-11 px-5 text-sm font-medium rounded-xl gap-2'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center whitespace-nowrap transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 disabled:opacity-45 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-surface-muted text-ink-secondary border-line',
    solid: 'bg-accent text-accent-foreground border-transparent',
    ok: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
    warn: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
    danger: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Input({ label, hint, error, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-ink-secondary">{label}</span>}
      <input
        className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none transition-colors ${className}`}
        {...props}
      />
      {hint && !error && <span className="block text-xs text-ink-muted">{hint}</span>}
      {error && <span className="block text-xs text-red-600 dark:text-red-400">{error}</span>}
    </label>
  );
}

export function Select({ label, options = [], className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-ink-secondary">{label}</span>}
      <select
        className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none transition-colors ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-0.5">
        {label && <div className="text-sm font-medium text-ink">{label}</div>}
        {description && <div className="text-xs text-ink-muted">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus:outline-none disabled:opacity-40 ${
          checked
            ? 'bg-accent border-accent'
            : 'bg-surface-muted border-line-strong'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
            checked
              ? 'translate-x-4 bg-accent-foreground'
              : 'translate-x-0.5 bg-ink-secondary'
          }`}
        />
      </button>
    </div>
  );
}

export function ProgressBar({ value = 0, tone = 'neutral', className = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const fills = {
    neutral: 'bg-accent',
    ok: 'bg-emerald-600 dark:bg-emerald-400',
    warn: 'bg-amber-600 dark:bg-amber-400',
    danger: 'bg-red-600 dark:bg-red-400'
  };

  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-surface-muted ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${fills[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-secondary">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div
        className={`w-full ${maxWidth} rounded-2xl border border-line bg-surface-elevated p-6 shadow-overlay`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-ink-secondary">{subtitle}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function NoticeBanner({ tone = 'neutral', title, message, onDismiss }) {
  const styles = {
    neutral: 'border-line bg-surface-subtle text-ink',
    warn: 'border-amber-300 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200',
    danger: 'border-red-300 bg-red-50/70 text-red-950 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200'
  };

  return (
    <div className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${styles[tone]}`}>
      <div>
        {title && <div className="font-semibold">{title}</div>}
        {message && <div className="mt-0.5 opacity-90">{message}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="p-0.5 opacity-70 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
