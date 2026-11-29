'use client';

import { type ReactNode } from 'react';

/**
 * SegmentedControl - Nothing OS tactile pill switch
 * Crisp mechanical control with Nothing Red active state
 */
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
        relative flex p-1 rounded-xl
        bg-black
        border border-[#222222]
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
              relative flex-1 py-3 px-4 rounded-lg
              font-jetbrains font-medium text-sm uppercase tracking-wide
              transition-all duration-150 ease-out
              min-h-[44px]
              touch-target
              ${isSelected
                ? 'bg-[#D71921] text-white'
                : 'text-[#737373] hover:text-white active:bg-[#0D0D0D]'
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
