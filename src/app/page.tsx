'use client';

import { AudioProvider, useAudio } from '@/contexts/AudioProvider';
import { AmbientBackground } from '@/components/AmbientBackground';
import { GlassCard } from '@/components/GlassCard';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ReactiveOrb } from '@/components/ReactiveOrb';
import { MicSelector } from '@/components/MicSelector';
import { SleepTimerSelector } from '@/components/SleepTimerSelector';
import { PlayStopBar } from '@/components/PlayStopBar';
import type { PowerPreset, NoiseColor } from '@/lib/types';

const PRESET_OPTIONS: { value: PowerPreset; label: string }[] = [
  { value: 'eco', label: 'Eco' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'pro', label: 'Pro' },
];

const NOISE_OPTIONS: { value: NoiseColor; label: string }[] = [
  { value: 'pink', label: 'Pink' },
  { value: 'brown', label: 'Brown' },
];

function MainContent() {
  const { preset, setPreset, noiseColor, setNoiseColor, error } = useAudio();

  const isEcoMode = preset === 'eco';

  return (
    <main className="relative min-h-dvh bg-[#05070A] overflow-hidden no-select">
      {/* Safe area top padding */}
      <div
        className="pt-[calc(1rem+env(safe-area-inset-top))]"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}
      />

      {/* Background layer */}
      <AmbientBackground />

      {/* Content */}
      <div className={`relative z-10 px-4 pb-32 ${isEcoMode ? 'preset-static' : ''}`}>
        <div className="max-w-sm mx-auto space-y-6">
          {/* Header */}
          <header className="text-center py-2">
            <h1 className="text-xl font-semibold text-white/90 tracking-tight">
              Noise Masker
            </h1>
            <p className="text-sm text-white/40 mt-1">
              Adaptive ambient masking
            </p>
          </header>

          {/* Central Reactive Orb */}
          <GlassCard className="p-4">
            <ReactiveOrb />
          </GlassCard>

          {/* Power Mode Selector */}
          <GlassCard className="p-4" variant={isEcoMode ? 'static' : 'default'}>
            <label className="block text-xs text-white/50 uppercase tracking-wider mb-3">
              Power Mode
            </label>
            <SegmentedControl
              options={PRESET_OPTIONS}
              value={preset}
              onChange={setPreset}
              aria-label="Power mode"
            />
            <p className="text-xs text-white/30 mt-2">
              {preset === 'eco' && 'Max battery • Fixed filter'}
              {preset === 'balanced' && 'Adaptive • Speech detection'}
              {preset === 'pro' && 'Full adaptive • 3-band analysis'}
            </p>
          </GlassCard>

          {/* Noise Color Selector */}
          <GlassCard className="p-4">
            <label className="block text-xs text-white/50 uppercase tracking-wider mb-3">
              Noise Color
            </label>
            <SegmentedControl
              options={NOISE_OPTIONS}
              value={noiseColor}
              onChange={setNoiseColor}
              aria-label="Noise color"
            />
            <p className="text-xs text-white/30 mt-2">
              {noiseColor === 'pink' && '1/f spectrum • Balanced presence'}
              {noiseColor === 'brown' && '1/f² spectrum • Deeper rumble'}
            </p>
          </GlassCard>

          {/* Microphone Selector */}
          <GlassCard className="p-4">
            <label className="block text-xs text-white/50 uppercase tracking-wider mb-3">
              Microphone
            </label>
            <MicSelector />
          </GlassCard>

          {/* Sleep Timer */}
          <GlassCard className="p-4">
            <label className="block text-xs text-white/50 uppercase tracking-wider mb-3">
              Sleep Timer
            </label>
            <SleepTimerSelector />
          </GlassCard>

          {/* Error display */}
          {error && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <p className="text-sm text-amber-400/90">{error}</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom control bar */}
      <PlayStopBar />
    </main>
  );
}

export default function Page() {
  return (
    <AudioProvider>
      <MainContent />
    </AudioProvider>
  );
}
