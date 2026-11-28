'use client';

import { useAudio } from '@/contexts/AudioProvider';
import { useMemo } from 'react';

export function ReactiveOrb() {
  const { micLevelDb, preset, maskingLevel, status } = useAudio();

  const isPlaying = status === 'playing';
  const isProMode = preset === 'pro';
  const isEcoMode = preset === 'eco';

  // Normalize dB to 0-1 range for visual scaling
  const normalizedLevel = useMemo(() => {
    // Map -60dB to 0dB range
    return Math.max(0, Math.min(1, (micLevelDb + 60) / 60));
  }, [micLevelDb]);

  // Scale for orb pulse effect
  const orbScale = useMemo(() => {
    if (!isPlaying || isEcoMode) return 1;
    const pulseAmount = isProMode ? 0.15 : 0.08;
    return 1 + normalizedLevel * pulseAmount;
  }, [isPlaying, isEcoMode, isProMode, normalizedLevel]);

  // Glow intensity based on masking level
  const glowOpacity = useMemo(() => {
    if (!isPlaying) return 0.15;
    return 0.25 + maskingLevel * 0.35;
  }, [isPlaying, maskingLevel]);

  // Format dB for display
  const displayDb = Math.round(micLevelDb);

  return (
    <div className="relative flex flex-col items-center justify-center py-6">
      {/* Outer glow ring */}
      <div
        className={`
          absolute w-48 h-48 rounded-full
          bg-gradient-to-br from-cyan-400/20 to-violet-500/20
          blur-3xl
          transition-opacity duration-300
          ${isProMode && isPlaying ? 'animate-[orb-pulse_2s_ease-in-out_infinite]' : ''}
        `}
        style={{ opacity: glowOpacity }}
        aria-hidden="true"
      />

      {/* Main orb */}
      <div
        className={`
          relative w-40 h-40 rounded-full
          bg-gradient-to-br from-white/[0.12] to-white/[0.04]
          backdrop-blur-xl
          border border-white/[0.18]
          shadow-[inset_0_2px_4px_rgba(255,255,255,0.15),0_0_60px_rgba(0,200,255,0.15)]
          flex items-center justify-center
          transition-transform duration-150 ease-out
          ${!isEcoMode ? 'will-change-transform' : ''}
        `}
        style={{ transform: `scale(${orbScale})` }}
      >
        {/* Inner radial gradient overlay */}
        <div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-white/[0.08] via-transparent to-transparent"
          aria-hidden="true"
        />

        {/* Content */}
        <div className="relative text-center">
          {/* dB display */}
          <div
            className={`
              text-4xl font-light tabular-nums tracking-tight
              transition-colors duration-200
              ${isPlaying ? 'text-white' : 'text-white/50'}
            `}
          >
            {displayDb}
          </div>

          {/* Unit label */}
          <div className="text-xs text-white/40 uppercase tracking-widest mt-1">
            dB
          </div>
        </div>
      </div>

      {/* Preset indicator */}
      <div className="mt-5 text-xs text-white/40 uppercase tracking-wider">
        {preset} mode
      </div>

      {/* Playing indicator */}
      {isPlaying && (
        <div className="mt-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-white/50">Active</span>
        </div>
      )}
    </div>
  );
}
