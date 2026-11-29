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
  const { sleepTimer, timerRemaining, setSleepTimer } = useAudio();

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
          <span className="font-jetbrains text-sm text-[#737373]">
            Sleep in{' '}
            <span className="font-dotgothic text-white tabular-nums">
              {formatTime(timerRemaining)}
            </span>
          </span>
        </div>
      )}

      {/* Warning when approaching fade */}
      {timerRemaining !== null && timerRemaining <= 10 && timerRemaining > 0 && (
        <div className="text-center">
          <span className="font-jetbrains text-xs text-[#D71921] uppercase tracking-wide">
            Fading out...
          </span>
        </div>
      )}
    </div>
  );
}
