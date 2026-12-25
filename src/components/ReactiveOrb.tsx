'use client';

import { useAudio } from '@/contexts/AudioProvider';
import { useMemo } from 'react';

/**
 * ReactiveOrb - Nothing OS Glyph-style dB meter
 * Segmented LED ring surrounding dot-matrix dB readout
 */
export function ReactiveOrb() {
  const { micLevelDb, preset, status } = useAudio();

  const isPlaying = status === 'playing';
  const displayDb = Math.round(micLevelDb);

  // Normalize dB to 0-1 for LED segments (-60dB to 0dB)
  const normalizedLevel = useMemo(() => {
    return Math.max(0, Math.min(1, (micLevelDb + 60) / 60));
  }, [micLevelDb]);

  // Calculate how many segments to light up (out of 32)
  const totalSegments = 32;
  const activeSegments = Math.round(normalizedLevel * totalSegments);

  return (
    <div className="relative flex flex-col items-center justify-center py-8">
      {/* Segmented LED ring */}
      <div className="relative w-48 h-48">
        {Array.from({ length: totalSegments }).map((_, i) => {
          const angle = (i / totalSegments) * 360 - 90; // Start at top
          const isActive = i < activeSegments;
          const isPeak = i >= totalSegments - 4; // Last 4 segments are peak alert

          return (
            <div
              key={i}
              className="absolute"
              style={{
                width: '3px',
                height: '12px',
                left: '50%',
                top: '50%',
                transformOrigin: 'center',
                transform: `rotate(${angle}deg) translateY(-86px)`,
              }}
            >
              <div
                className={`w-full h-full transition-colors duration-100 ${
                  isActive
                    ? isPeak && normalizedLevel > 0.85
                      ? 'bg-[#D71921]'
                      : 'bg-[#D71921]'
                    : 'bg-[#222222]'
                }`}
                style={{
                  borderRadius: '1px',
                }}
              />
            </div>
          );
        })}

        {/* Center dB display */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            {/* dB value - dot-matrix font */}
            <div
              className={`font-dotgothic text-5xl tabular-nums tracking-tight transition-colors duration-200 ${
                isPlaying ? 'text-white' : 'text-[#737373]'
              }`}
            >
              {displayDb}
            </div>

            {/* Unit label */}
            <div className="font-jetbrains text-xs text-[#737373] uppercase tracking-wider mt-1">
              dB
            </div>
          </div>
        </div>
      </div>

      {/* Mode indicator */}
      <div className="mt-6 font-jetbrains text-xs text-[#737373] uppercase tracking-widest">
        {preset} mode
      </div>

      {/* Active LED indicator */}
      {isPlaying && (
        <div className="mt-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#D71921] animate-led-pulse" />
          <span className="font-jetbrains text-xs text-[#737373]">ACTIVE</span>
        </div>
      )}
    </div>
  );
}
