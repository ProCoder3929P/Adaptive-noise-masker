'use client';

import { type ReactNode, forwardRef } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'static';
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  function GlassCard({ children, className = '', variant = 'default' }, ref) {
    return (
      <div
        ref={ref}
        className={`
          relative overflow-hidden
          bg-white/[0.06]
          backdrop-blur-2xl
          border border-white/[0.14]
          rounded-3xl
          shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_20px_40px_rgba(0,0,0,0.45)]
          ${variant === 'static' ? '' : ''}
          ${className}
        `}
      >
        {/* Specular highlight */}
        <div
          className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
          aria-hidden="true"
        />
        {children}
      </div>
    );
  }
);
