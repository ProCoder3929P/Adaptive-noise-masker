'use client';

import { type ReactNode } from 'react';

interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  'aria-label'?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`
        relative flex p-1 rounded-2xl
        bg-white/[0.04]
        backdrop-blur-xl
        border border-white/[0.08]
        ${disabled ? 'opacity-50 pointer-events-none' : ''}
      `}
    >
      {options.map((option) => {
        const isSelected = value === option.value;
        return (
          <button
            key={option.value}
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            disabled={disabled}
            className={`
              relative flex-1 py-3 px-4 rounded-xl
              font-medium text-sm
              transition-all duration-200 ease-out
              min-h-[44px]
              touch-target
              ${isSelected
                ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                : 'text-white/60 hover:text-white/80 active:bg-white/[0.05]'
              }
            `}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
