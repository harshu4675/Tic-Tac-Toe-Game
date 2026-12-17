import React, { useEffect, useState } from 'react';
import { CAT_EXPRESSIONS } from '@scrollblock/ui';

export function MaleCatCharacter({
  expression = 'judging',
  staringEnabled = true,
  movementEnabled = true,
  paceSpeedMs = 3800,
  size = 180
}) {
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const spec = CAT_EXPRESSIONS[expression] || CAT_EXPRESSIONS.judging;

  useEffect(() => {
    if (!staringEnabled) {
      setGaze({ x: 0, y: 0 });
      return undefined;
    }
    const handleMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setGaze({
        x: Math.max(-5, Math.min(5, nx * 5)),
        y: Math.max(-3.5, Math.min(3.5, ny * 3.5))
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [staringEnabled]);

  const pupilRadius = 6.2 * spec.pupilScale;

  return (
    <div
      className={`inline-flex flex-col items-center select-none ${movementEnabled ? 'animate-cat-pace' : ''}`}
      style={{ '--cat-pace-ms': `${paceSpeedMs}ms` }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Male cat inspector with ${spec.label} expression`}
      >
        {/* Shoulders / collar silhouette */}
        <path
          d="M42 172 C46 142, 66 132, 100 132 C134 132, 154 142, 158 172"
          className="fill-surface-muted stroke-ink"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Crisp monochrome tie to emphasize serious office-cat judgment */}
        <path d="M94 138 L106 138 L103 166 L100 172 L97 166 Z" className="fill-ink" />

        {/* Ears */}
        <g transform={`rotate(${spec.earTilt} 56 54)`}>
          <path
            d="M46 72 L38 22 L78 48 Z"
            className="fill-surface-elevated stroke-ink"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M48 62 L44 34 L69 50 Z" className="fill-surface-muted" />
        </g>
        <g transform={`rotate(${-spec.earTilt} 144 54)`}>
          <path
            d="M154 72 L162 22 L122 48 Z"
            className="fill-surface-elevated stroke-ink"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M152 62 L156 34 L131 50 Z" className="fill-surface-muted" />
        </g>

        {/* Head */}
        <ellipse
          cx="100"
          cy="88"
          rx="58"
          ry="50"
          className="fill-surface-elevated stroke-ink"
          strokeWidth="3.2"
        />

        {/* Forehead tabby stripes */}
        <path d="M92 43 V56 M100 41 V59 M108 43 V56" className="stroke-ink" strokeWidth="2.4" strokeLinecap="round" />

        {/* Left eye */}
        <ellipse cx="75" cy="84" rx="15" ry="12" className="fill-surface stroke-ink" strokeWidth="2.6" />
        <circle cx={75 + gaze.x} cy={84 + gaze.y} r={pupilRadius} className="fill-ink" />
        <circle cx={72 + gaze.x * 0.5} cy={81 + gaze.y * 0.5} r="2" className="fill-surface" />
        {spec.eyelidOffset > 0 && (
          <path
            d={`M59 ${73 + spec.eyelidOffset * 0.6} L91 ${75 + spec.eyelidOffset}`}
            className="stroke-ink"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Right eye */}
        <ellipse cx="125" cy="84" rx="15" ry="12" className="fill-surface stroke-ink" strokeWidth="2.6" />
        <circle cx={125 + gaze.x} cy={84 + gaze.y} r={pupilRadius} className="fill-ink" />
        <circle cx={122 + gaze.x * 0.5} cy={81 + gaze.y * 0.5} r="2" className="fill-surface" />
        {spec.eyelidOffset > 0 && (
          <path
            d={`M141 ${73 + spec.eyelidOffset * 0.6} L109 ${75 + spec.eyelidOffset}`}
            className="stroke-ink"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Nose */}
        <path d="M94 98 H106 L100 105 Z" className="fill-ink" />

        {/* Stern unimpressed mouth */}
        <path d={spec.mouthPath} className="stroke-ink" strokeWidth="2.6" strokeLinecap="round" fill="none" />

        {/* Whiskers */}
        <path
          d="M52 96 L22 92 M52 103 L20 105 M55 110 L26 118 M148 96 L178 92 M148 103 L180 105 M145 110 L174 118"
          className="stroke-ink-secondary"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
