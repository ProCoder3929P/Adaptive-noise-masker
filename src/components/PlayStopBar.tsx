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
            bg-[#0D0D0D]
            border border-[#222222]
            flex items-center justify-center py-4 px-6
            rounded-2xl
          "
        >
          <button
            onClick={handleToggle}
            disabled={isLoading}
            aria-label={isPlaying ? 'Stop' : 'Play'}
            className={`
              relative flex items-center justify-center
              w-16 h-16 rounded-full
              transition-all duration-150
              touch-target
              border-2
              ${isPlaying
                ? 'bg-[#D71921] border-[#D71921] text-white hover:bg-[#B01519]'
                : 'bg-black border-[#D71921] text-[#D71921] hover:bg-[#D71921] hover:text-white'
              }
              ${isLoading ? 'opacity-70' : ''}
              active:scale-95
            `}
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : isPlaying ? (
              <Square size={20} fill="currentColor" strokeWidth={0} />
            ) : (
              <Play size={20} fill="currentColor" strokeWidth={0} className="ml-1" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
