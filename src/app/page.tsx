'use client';

import { AudioProvider, useAudio } from '@/contexts/AudioProvider';
import { GlyphMatrixBackground } from '@/components/GlyphMatrixBackground';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ReactiveOrb } from '@/components/ReactiveOrb';
import { MicSelector } from '@/components/MicSelector';
import { SleepTimerSelector } from '@/components/SleepTimerSelector';
import { PlayStopBar } from '@/components/PlayStopBar';
import { TelemetryPanel } from '@/components/TelemetryPanel';
import { UpdateChecker } from '@/components/UpdateChecker';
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

  return (
    <main className="relative min-h-dvh bg-black overflow-hidden no-select">
      {/* Safe area top padding */}
      <div
        className="pt-[calc(1rem+env(safe-area-inset-top))]"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}
      />

      {/* Live dot-matrix background */}
      <GlyphMatrixBackground />

      {/* Content */}
      <div className="relative z-10 px-4 pb-32">
        <div className="max-w-sm mx-auto space-y-5">
          {/* Header */}
          <header className="text-center py-2">
            <h1 className="font-dotgothic text-xl text-white tracking-tight">
              NOISE MASKER
            </h1>
            <p className="font-jetbrains text-xs text-[#737373] mt-1 uppercase tracking-wider">
              Adaptive Ambient Masking
            </p>
          </header>

          {/* Central dB Meter with Glyph LED ring */}
          <div className="hardware-card p-4">
            <ReactiveOrb />
          </div>

          {/* Power Mode Selector */}
          <div className="hardware-card p-4">
            <label className="block font-jetbrains text-xs text-[#737373] uppercase tracking-wider mb-3">
              Power Mode
            </label>
            <SegmentedControl
              options={PRESET_OPTIONS}
              value={preset}
              onChange={setPreset}
              aria-label="Power mode"
            />
            <p className="font-jetbrains text-xs text-[#737373] mt-3 leading-relaxed">
              {preset === 'eco' && '⚡ Max battery • Static display • Fixed filter'}
              {preset === 'balanced' && '⚖️ Adaptive • 24fps display • Speech detection'}
              {preset === 'pro' && '🔥 Max isolation • 60fps reactive • 3-band FFT'}
            </p>
          </div>

          {/* Noise Color Selector */}
          <div className="hardware-card p-4">
            <label className="block font-jetbrains text-xs text-[#737373] uppercase tracking-wider mb-3">
              Noise Color
            </label>
            <SegmentedControl
              options={NOISE_OPTIONS}
              value={noiseColor}
              onChange={setNoiseColor}
              aria-label="Noise color"
            />
            <p className="font-jetbrains text-xs text-[#737373] mt-3 leading-relaxed">
              {noiseColor === 'pink' && '🎵 1/f spectrum • Balanced presence'}
              {noiseColor === 'brown' && '🌊 1/f² spectrum • Deeper rumble'}
            </p>
          </div>

          {/* Microphone Selector */}
          <div className="hardware-card p-4">
            <label className="block font-jetbrains text-xs text-[#737373] uppercase tracking-wider mb-3">
              Microphone
            </label>
            <MicSelector />
          </div>

          {/* Sleep Timer */}
          <div className="hardware-card p-4">
            <label className="block font-jetbrains text-xs text-[#737373] uppercase tracking-wider mb-3">
              Sleep Timer
            </label>
            <SleepTimerSelector />
          </div>

          {/* FIX 3.4: Telemetry Panel */}
          <TelemetryPanel />

          {/* Error display */}
          {error && (
            <div className="p-4 rounded-xl bg-[#D71921]/10 border border-[#D71921]/30">
              <p className="font-jetbrains text-sm text-[#D71921]">{error}</p>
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
      <UpdateChecker />
      <MainContent />
    </AudioProvider>
  );
}
