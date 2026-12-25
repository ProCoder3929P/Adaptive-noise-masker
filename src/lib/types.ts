/**
 * Core type definitions for the Adaptive Noise Masker
 */

export type PowerPreset = 'eco' | 'balanced' | 'pro';

export type NoiseColor = 'pink' | 'brown';

export type SleepTimerPreset = 'off' | '15m' | '30m' | '60m';

export type EngineStatus = 'idle' | 'starting' | 'playing' | 'stopping' | 'error';

/**
 * Snapshot of the audio engine state, emitted to subscribers on change
 */
export interface EngineSnapshot {
  status: EngineStatus;
  noiseColor: NoiseColor;
  preset: PowerPreset;
  devices: MediaDeviceInfo[];
  selectedDeviceId: string | null;
  sleepTimer: SleepTimerPreset;
  timerRemaining: number | null; // seconds remaining, null when off
  micLevelDb: number; // ambient mic level in dB (typically -60 to 0)
  maskingLevel: number; // 0-1, relative loudness of noise output
  filterCutoff: number; // current filter cutoff in Hz
  filterQ: number; // current filter Q
  error: string | null;
  calibratedNoiseFloor?: number; // FIX 3.3: User-calibrated baseline noise floor (dB)
}

/**
 * Frequency band definition for FFT analysis
 */
export interface FrequencyBand {
  lowHz: number;
  highHz: number;
  label: string;
}

/**
 * Power preset configuration
 */
export interface PresetConfig {
  pollIntervalMs: number;
  analyzeRmsOnly: boolean;
  analyzeSpeechBand: boolean;
  analyzeFullFft: boolean;
  modulateFilter: boolean;
  modulateQ: boolean;
  fixedCutoff?: number;
  fixedQ?: number;
}

export const PRESET_CONFIGS: Record<PowerPreset, PresetConfig> = {
  eco: {
    pollIntervalMs: 800,
    analyzeRmsOnly: true,
    analyzeSpeechBand: false,
    analyzeFullFft: false,
    modulateFilter: false,
    modulateQ: false,
    fixedCutoff: 1200,
    fixedQ: 0.7,
  },
  balanced: {
    pollIntervalMs: 300,
    analyzeRmsOnly: false,
    analyzeSpeechBand: true,
    analyzeFullFft: false,
    modulateFilter: true,
    modulateQ: false,
  },
  pro: {
    pollIntervalMs: 100,
    analyzeRmsOnly: false,
    analyzeSpeechBand: false,
    analyzeFullFft: true,
    modulateFilter: true,
    modulateQ: true,
  },
};

/**
 * Frequency bands for Pro mode FFT analysis
 */
export const FREQUENCY_BANDS: FrequencyBand[] = [
  { lowHz: 60, highHz: 250, label: 'Low' },     // Rumble, HVAC
  { lowHz: 250, highHz: 2000, label: 'Mid' },   // Speech, chatter
  { lowHz: 2000, highHz: 8000, label: 'High' }, // Hiss, sharp sounds
];

/**
 * Sleep timer durations in seconds
 */
export const SLEEP_TIMER_SECONDS: Record<SleepTimerPreset, number | null> = {
  off: null,
  '15m': 15 * 60,
  '30m': 30 * 60,
  '60m': 60 * 60,
};
