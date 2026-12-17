import React from 'react';
import { OBJECT_VECTOR_SPECS } from '@scrollblock/ui';

export function RegistryObjectGraphic({ illustrationKey, size = 64, className = '' }) {
  const spec = OBJECT_VECTOR_SPECS[illustrationKey] || OBJECT_VECTOR_SPECS.stop_sign;

  return (
    <svg
      width={size}
      height={size}
      viewBox={spec.viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {spec.paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          className="stroke-ink"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
