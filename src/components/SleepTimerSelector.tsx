'use client';

import { useAudio } from '@/contexts/AudioProvider';
import { SegmentedControl } from './SegmentedControl';
import type { SleepTimerPreset } from '@/lib/types';

const TIMER_OPTIONS: { value: SleepTimerPreset; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: '15m', label: '15m' },
  { value: '30m', label: '30m' },
  { value: '60m', label: '60m' },
];

export function SleepTimerSelector() {
  const { sleepTimer, timerRemaining, setSleepTimer, status } = useAudio();

  const isPlaying = status === 'playing';

  // Format remaining time as mm:ss
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-3">
      <SegmentedControl
        options={TIMER_OPTIONS}
        value={sleepTimer}
        onChange={setSleepTimer}
        disabled={false}
        aria-label="Sleep timer"
      />

      {/* Countdown display */}
      {timerRemaining !== null && timerRemaining > 0 && (
        <div className="text-center">
          <span className="text-sm text-white/50">
            Sleep in{' '}
            <span className="text-white/80 tabular-nums font-medium">
              {formatTime(timerRemaining)}
            </span>
          </span>
        </div>
      )}

      {/* Warning when approaching fade */}
      {timerRemaining !== null && timerRemaining <= 10 && timerRemaining > 0 && (
        <div className="text-center">
          <span className="text-xs text-amber-400/80">
            Fading out...
          </span>
        </div>
      )}
    </div>
  );
}
