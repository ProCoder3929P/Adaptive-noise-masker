'use client';

import { useAudio } from '@/contexts/AudioProvider';

export function AmbientBackground() {
  const { preset, status } = useAudio();

  const isEcoMode = preset === 'eco';
  const isPlaying = status === 'playing';

  // In Eco mode, disable animations for battery saving
  const shouldAnimate = !isEcoMode && isPlaying;

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {/* Base obsidian backdrop */}
      <div className="absolute inset-0 bg-[#05070A]" />

      {/* Cyan orb - top left */}
      <div
        className={`
          absolute w-96 h-96 -top-20 -left-20 rounded-full
          bg-cyan-400/15 blur-3xl
          ${shouldAnimate ? 'animate-[orb-float_25s_ease-in-out_infinite]' : ''}
        `}
      />

      {/* Violet orb - middle right */}
      <div
        className={`
          absolute w-80 h-80 top-1/3 -right-20 rounded-full
          bg-violet-500/12 blur-3xl
          ${shouldAnimate ? 'animate-[orb-float_30s_ease-in-out_infinite_5s]' : ''}
        `}
      />

      {/* Pink orb - bottom */}
      <div
        className={`
          absolute w-72 h-72 -bottom-10 left-1/3 rounded-full
          bg-pink-500/10 blur-3xl
          ${shouldAnimate ? 'animate-[orb-float_20s_ease-in-out_infinite_10s]' : ''}
        `}
      />
    </div>
  );
}
