export const scrollBlockTailwindPreset = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      colors: {
        surface: {
          DEFAULT: 'var(--sb-surface)',
          subtle: 'var(--sb-surface-subtle)',
          elevated: 'var(--sb-surface-elevated)',
          muted: 'var(--sb-surface-muted)'
        },
        ink: {
          DEFAULT: 'var(--sb-ink)',
          secondary: 'var(--sb-ink-secondary)',
          muted: 'var(--sb-ink-muted)',
          inverse: 'var(--sb-ink-inverse)'
        },
        line: {
          DEFAULT: 'var(--sb-border)',
          strong: 'var(--sb-border-strong)'
        },
        accent: {
          DEFAULT: 'var(--sb-accent)',
          foreground: 'var(--sb-accent-fg)'
        }
      },
      boxShadow: {
        card: '0 1px 2px rgba(9, 9, 11, 0.04), 0 1px 1px rgba(9, 9, 11, 0.02)',
        elevated: '0 8px 24px -6px rgba(9, 9, 11, 0.08), 0 2px 6px -1px rgba(9, 9, 11, 0.04)',
        overlay: '0 20px 50px -12px rgba(9, 9, 11, 0.25)'
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem'
      }
    }
  }
};

export default scrollBlockTailwindPreset;
