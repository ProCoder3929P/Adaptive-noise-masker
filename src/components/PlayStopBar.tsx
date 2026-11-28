'use client';

import { useAudio } from '@/contexts/AudioProvider';
import { Play, Square } from 'lucide-react';

export function PlayStopBar() {
  const { status, start, stop } = useAudio();

  const isPlaying = status === 'playing';
  const isStarting = status === 'starting';
  const isStopping = status === 'stopping';
  const isLoading = isStarting || isStopping;

  const handleToggle = async () => {
    if (isPlaying) {
      stop();
    } else {
      await start();
    }
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-4 mb-4">
        <div
          className="
            glass
            flex items-center justify-center py-4 px-6
            rounded-3xl
          "
        >
          <button
            onClick={handleToggle}
            disabled={isLoading}
            aria-label={isPlaying ? 'Stop' : 'Play'}
            className={`
              relative flex items-center justify-center
              w-16 h-16 rounded-full
              transition-all duration-200
              touch-target
              ${isPlaying
                ? 'bg-white/[0.15] text-white hover:bg-white/[0.2]'
                : 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500'
              }
              ${isLoading ? 'opacity-70' : ''}
              active:scale-95
              shadow-lg
            `}
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : isPlaying ? (
              <Square size={24} fill="currentColor" strokeWidth={0} />
            ) : (
              <Play size={24} fill="currentColor" strokeWidth={0} className="ml-1" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
