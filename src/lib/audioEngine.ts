/**
 * Audio Engine - Core Web Audio API implementation
 *
 * Manages two independent audio graphs:
 * 1. Noise chain: buffer → filter → gain → analyser → MediaStreamDestination → <audio> (iOS hack)
 * 2. Mic chain: getUserMedia → MediaStreamSource → analyser (analysis only, no output)
 */

import {
  type EngineSnapshot,
  type NoiseColor,
  type PowerPreset,
  type SleepTimerPreset,
  PRESET_CONFIGS,
  SLEEP_TIMER_SECONDS,
  FREQUENCY_BANDS,
} from './types';
import {
  generatePinkNoise,
  generateBrownNoise,
  createSeamlessNoiseBuffer,
  normalizeBuffer,
} from './noiseBuffers';

type Subscriber = (snapshot: EngineSnapshot) => void;

/** Default snapshot state */
const DEFAULT_SNAPSHOT: EngineSnapshot = {
  status: 'idle',
  noiseColor: 'brown',
  preset: 'balanced',
  devices: [],
  selectedDeviceId: null,
  sleepTimer: 'off',
  timerRemaining: null,
  micLevelDb: -60,
  maskingLevel: 0,
  filterCutoff: 1200,
  filterQ: 0.7,
  error: null,
};

/**
 * AudioEngine singleton class
 * Handles all audio processing, microphone input, and state management
 */
export class AudioEngine {
  private static instance: AudioEngine | null = null;

  // Audio context and nodes
  private context: AudioContext | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private gainNode: GainNode | null = null;
  private noiseAnalyser: AnalyserNode | null = null;
  private streamDestination: MediaStreamAudioDestinationNode | null = null;
  private audioElement: HTMLAudioElement | null = null;

  // Mic chain
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;

  // Noise buffers
  private pinkBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;

  // Timing
  private micPollInterval: ReturnType<typeof setInterval> | null = null;
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private fadeTimeout: ReturnType<typeof setTimeout> | null = null;

  // State
  private snapshot: EngineSnapshot = { ...DEFAULT_SNAPSHOT };
  private subscribers: Set<Subscriber> = new Set();

  private constructor() {
    // Private constructor for singleton
  }

  /** Get the singleton instance */
  static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  /** Subscribe to state changes */
  subscribe(fn: Subscriber): () => void {
    this.subscribers.add(fn);
    // Immediately call with current state
    fn(this.snapshot);
    return () => this.subscribers.delete(fn);
  }

  /** Update snapshot and notify subscribers */
  private updateSnapshot(partial: Partial<EngineSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    this.subscribers.forEach((fn) => fn(this.snapshot));
  }

  /** Get current snapshot */
  getSnapshot(): EngineSnapshot {
    return { ...this.snapshot };
  }

  /** Initialize the audio context and pre-compute noise buffers */
  async initialize(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.context) return; // Already initialized

    try {
      // Create audio context
      this.context = new AudioContext();

      // Pre-compute noise buffers (5 seconds each)
      const sampleRate = this.context.sampleRate;
      const duration = 5;

      // Generate and convert to AudioBuffer
      const pinkData = createSeamlessNoiseBuffer(generatePinkNoise, duration, sampleRate);
      const brownData = createSeamlessNoiseBuffer(generateBrownNoise, duration, sampleRate);

      normalizeBuffer(pinkData, -1);
      normalizeBuffer(brownData, -1);

      this.pinkBuffer = this.context.createBuffer(1, pinkData.length, sampleRate);
      this.pinkBuffer.getChannelData(0).set(pinkData);

      this.brownBuffer = this.context.createBuffer(1, brownData.length, sampleRate);
      this.brownBuffer.getChannelData(0).set(brownData);

      // Initial device enumeration (labels will be empty until permission granted)
      await this.refreshDevices();
    } catch (error) {
      this.updateSnapshot({
        status: 'error',
        error: `Failed to initialize audio: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  /** Enumerate available audio input devices */
  async refreshDevices(): Promise<void> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter((d) => d.kind === 'audioinput');
      this.updateSnapshot({ devices: audioInputs });
    } catch {
      // Silently fail - devices will be empty
    }
  }

  /** Start playback */
  async start(): Promise<void> {
    if (!this.context) {
      await this.initialize();
    }

    if (!this.context) {
      this.updateSnapshot({ status: 'error', error: 'Audio context unavailable' });
      return;
    }

    this.updateSnapshot({ status: 'starting', error: null });

    try {
      // Resume context if suspended (iOS requirement)
      if (this.context.state === 'suspended') {
        await this.context.resume();
      }

      // Build the noise chain
      this.buildNoiseChain();

      // Setup iOS background audio hack
      this.setupBackgroundAudio();

      // Request microphone access (only after user gesture)
      await this.setupMicrophone();

      // Start the noise source
      if (this.noiseSource && (this.snapshot.noiseColor === 'pink' ? this.pinkBuffer : this.brownBuffer)) {
        this.noiseSource.buffer = this.snapshot.noiseColor === 'pink' ? this.pinkBuffer : this.brownBuffer;
        this.noiseSource.loop = true;
        this.noiseSource.start(0);
      }

      // Configure Media Session for lock screen
      this.configureMediaSession();

      // Start mic polling
      this.startMicPolling();

      // Start sleep timer if set
      if (this.snapshot.sleepTimer !== 'off') {
        this.startSleepTimer(this.snapshot.sleepTimer);
      }

      this.updateSnapshot({ status: 'playing' });
    } catch (error) {
      this.updateSnapshot({
        status: 'error',
        error: `Failed to start: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  /** Build the noise processing chain */
  private buildNoiseChain(): void {
    if (!this.context) return;

    // Create nodes
    this.noiseSource = this.context.createBufferSource();
    this.filterNode = this.context.createBiquadFilter();
    this.gainNode = this.context.createGain();
    this.noiseAnalyser = this.context.createAnalyser();
    this.streamDestination = this.context.createMediaStreamDestination();

    // Configure filter (lowpass)
    this.filterNode.type = 'lowpass';
    const config = PRESET_CONFIGS[this.snapshot.preset];
    if (config.fixedCutoff !== undefined) {
      this.filterNode.frequency.value = config.fixedCutoff;
    } else {
      this.filterNode.frequency.value = this.snapshot.filterCutoff;
    }
    if (config.fixedQ !== undefined) {
      this.filterNode.Q.value = config.fixedQ;
    } else {
      this.filterNode.Q.value = this.snapshot.filterQ;
    }

    // Configure analyser
    this.noiseAnalyser.fftSize = 2048;
    this.noiseAnalyser.smoothingTimeConstant = 0.8;

    // Connect the chain
    this.noiseSource.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    this.gainNode.connect(this.noiseAnalyser);
    this.noiseAnalyser.connect(this.streamDestination);
  }

  /** Setup the iOS background audio hack */
  private setupBackgroundAudio(): void {
    if (!this.streamDestination) return;

    // Create hidden audio element
    this.audioElement = document.createElement('audio');
    this.audioElement.srcObject = this.streamDestination.stream;
    this.audioElement.setAttribute('playsinline', '');
    this.audioElement.setAttribute('webkit-playsinline', '');
    this.audioElement.muted = false;
    this.audioElement.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;';
    document.body.appendChild(this.audioElement);

    // Play the audio element (keeps iOS audio session alive)
    this.audioElement.play().catch(() => {
      // Fallback: connect directly to destination for desktop
      if (this.gainNode && this.context) {
        this.gainNode.connect(this.context.destination);
      }
    });
  }

  /** Setup microphone input */
  private async setupMicrophone(): Promise<void> {
    if (!this.context) return;

    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: this.snapshot.selectedDeviceId
            ? { exact: this.snapshot.selectedDeviceId }
            : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      };

      this.micStream = await navigator.mediaDevices.getUserMedia(constraints);

      // Create mic analyser
      this.micAnalyser = this.context.createAnalyser();
      this.micAnalyser.fftSize = 2048;
      this.micAnalyser.smoothingTimeConstant = 0.3;

      // Connect mic to analyser (NOT to destination - no feedback!)
      this.micSource = this.context.createMediaStreamSource(this.micStream);
      this.micSource.connect(this.micAnalyser);

      // Refresh devices to populate labels
      await this.refreshDevices();

      // Update snapshot with selected device if not set
      if (!this.snapshot.selectedDeviceId && this.snapshot.devices.length > 0) {
        this.updateSnapshot({ selectedDeviceId: this.snapshot.devices[0].deviceId });
      }
    } catch {
      // Mic permission denied or unavailable - non-fatal
      this.updateSnapshot({
        error: 'Microphone unavailable — masking stays fixed',
      });
    }
  }

  /** Configure Media Session for iOS lock screen */
  private configureMediaSession(): void {
    if (!('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'Adaptive Noise Masker',
        artist: 'Noise Masker PWA',
        album: 'Ambient Noise',
        artwork: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        ],
      });

      navigator.mediaSession.setActionHandler('play', () => this.start());
      navigator.mediaSession.setActionHandler('pause', () => this.stop());
      navigator.mediaSession.setActionHandler('stop', () => this.stop());
    } catch {
      // MediaSession not fully supported
    }
  }

  /** Start microphone polling based on preset */
  private startMicPolling(): void {
    this.stopMicPolling();

    const config = PRESET_CONFIGS[this.snapshot.preset];

    this.micPollInterval = setInterval(() => {
      this.analyzeMicInput();
    }, config.pollIntervalMs);
  }

  /** Stop microphone polling */
  private stopMicPolling(): void {
    if (this.micPollInterval) {
      clearInterval(this.micPollInterval);
      this.micPollInterval = null;
    }
  }

  /** Analyze microphone input and adapt filter */
  private analyzeMicInput(): void {
    if (!this.micAnalyser || !this.filterNode || !this.noiseAnalyser) return;

    const config = PRESET_CONFIGS[this.snapshot.preset];

    // Get mic data
    const micData = new Uint8Array(this.micAnalyser.frequencyBinCount);

    // Calculate mic level (dB)
    if (config.analyzeRmsOnly) {
      // Eco mode: time domain RMS only
      this.micAnalyser.getByteTimeDomainData(micData);
      const rms = this.calculateRms(micData);
      const db = this.rmsToDb(rms);
      this.updateSnapshot({ micLevelDb: db });
    } else {
      // Balanced/Pro: frequency domain
      this.micAnalyser.getByteFrequencyData(micData);
      const rms = this.calculateRms(micData);
      const db = this.rmsToDb(rms);
      this.updateSnapshot({ micLevelDb: db });

      if (config.analyzeSpeechBand) {
        // Balanced mode: check 2-8 kHz speech band
        const speechEnergy = this.getBandEnergy(micData, 2000, 8000);
        this.adaptFilterBalanced(speechEnergy);
      } else if (config.analyzeFullFft) {
        // Pro mode: full 3-band FFT
        const bands = FREQUENCY_BANDS.map((band) => ({
          ...band,
          energy: this.getBandEnergy(micData, band.lowHz, band.highHz),
        }));
        this.adaptFilterPro(bands);
      }
    }

    // Update masking level from noise analyser
    const noiseData = new Uint8Array(this.noiseAnalyser.frequencyBinCount);
    this.noiseAnalyser.getByteFrequencyData(noiseData);
    const avgLevel = noiseData.reduce((sum, v) => sum + v, 0) / noiseData.length;
    this.updateSnapshot({ maskingLevel: avgLevel / 255 });
  }

  /** Calculate RMS from byte data */
  private calculateRms(data: Uint8Array): number {
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      // Convert from 0-255 to -1 to 1
      const normalized = (data[i] - 128) / 128;
      sum += normalized * normalized;
    }
    return Math.sqrt(sum / data.length);
  }

  /** Convert RMS to dB */
  private rmsToDb(rms: number): number {
    if (rms === 0) return -60;
    const db = 20 * Math.log10(rms);
    return Math.max(-60, Math.min(0, db));
  }

  /** Get energy in a frequency band */
  private getBandEnergy(data: Uint8Array, lowHz: number, highHz: number): number {
    if (!this.micAnalyser || !this.context) return 0;

    const sampleRate = this.context.sampleRate;
    const fftSize = this.micAnalyser.fftSize;
    const binSize = sampleRate / fftSize;

    const lowBin = Math.floor(lowHz / binSize);
    const highBin = Math.min(Math.floor(highHz / binSize), data.length - 1);

    let sum = 0;
    for (let i = lowBin; i <= highBin; i++) {
      sum += data[i];
    }

    return sum / (highBin - lowBin + 1) / 255;
  }

  /** Adapt filter for Balanced mode */
  private adaptFilterBalanced(speechEnergy: number): void {
    if (!this.filterNode || !this.context) return;

    // Map speech energy (0-1) to cutoff (2400 Hz quiet -> 400 Hz loud speech)
    const minCutoff = 400;
    const maxCutoff = 2400;
    const cutoff = maxCutoff - speechEnergy * (maxCutoff - minCutoff);

    // Smooth transition
    this.filterNode.frequency.setTargetAtTime(cutoff, this.context.currentTime, 0.05);
    this.updateSnapshot({ filterCutoff: cutoff });
  }

  /** Adapt filter for Pro mode with 3-band analysis */
  private adaptFilterPro(
    bands: Array<{ lowHz: number; highHz: number; label: string; energy: number }>
  ): void {
    if (!this.filterNode || !this.context) return;

    const midBand = bands.find((b) => b.label === 'Mid');
    const highBand = bands.find((b) => b.label === 'High');

    if (!midBand || !highBand) return;

    // Primary: dip filter when mid-band (speech) is high
    const minCutoff = 400;
    const maxCutoff = 2400;
    const speechFactor = midBand.energy;

    // Secondary: increase Q when high-band (hiss) is detected
    const minQ = 0.7;
    const maxQ = 4;
    const hissFactor = highBand.energy;

    // Calculate target values
    const cutoff = maxCutoff - speechFactor * (maxCutoff - minCutoff);
    const q = minQ + hissFactor * (maxQ - minQ);

    // Apply smooth transitions
    const now = this.context.currentTime;
    this.filterNode.frequency.setTargetAtTime(cutoff, now, 0.05);
    this.filterNode.Q.setTargetAtTime(q, now, 0.05);

    this.updateSnapshot({ filterCutoff: cutoff, filterQ: q });
  }

  /** Stop playback */
  stop(): void {
    this.updateSnapshot({ status: 'stopping' });

    // Stop noise source
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
      } catch {
        // Already stopped
      }
      this.noiseSource.disconnect();
      this.noiseSource = null;
    }

    // Disconnect noise chain
    if (this.filterNode) {
      this.filterNode.disconnect();
      this.filterNode = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.noiseAnalyser) {
      this.noiseAnalyser.disconnect();
      this.noiseAnalyser = null;
    }
    if (this.streamDestination) {
      this.streamDestination.disconnect();
      this.streamDestination = null;
    }

    // Remove audio element
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.srcObject = null;
      this.audioElement.remove();
      this.audioElement = null;
    }

    // Stop mic
    this.stopMicrophone();

    // Stop timers
    this.stopMicPolling();
    this.stopSleepTimer();

    this.updateSnapshot({
      status: 'idle',
      micLevelDb: -60,
      maskingLevel: 0,
      timerRemaining: null,
    });
  }

  /** Stop microphone input */
  private stopMicrophone(): void {
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micAnalyser) {
      this.micAnalyser.disconnect();
      this.micAnalyser = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
  }

  /** Set noise color */
  setNoiseColor(color: NoiseColor): void {
    this.updateSnapshot({ noiseColor: color });

    // If playing, swap the buffer
    if (this.snapshot.status === 'playing' && this.noiseSource && this.context) {
      const wasPlaying = this.noiseSource.buffer !== null;

      // Stop current source
      try {
        this.noiseSource.stop();
      } catch {
        // Already stopped
      }
      this.noiseSource.disconnect();

      // Create new source with new buffer
      this.noiseSource = this.context.createBufferSource();
      this.noiseSource.buffer = color === 'pink' ? this.pinkBuffer : this.brownBuffer;
      this.noiseSource.loop = true;

      // Reconnect to filter
      if (this.filterNode) {
        this.noiseSource.connect(this.filterNode);
      }

      if (wasPlaying) {
        this.noiseSource.start(0);
      }
    }
  }

  /** Set power preset */
  setPreset(preset: PowerPreset): void {
    this.updateSnapshot({ preset });

    // Apply preset-specific filter settings
    const config = PRESET_CONFIGS[preset];

    if (this.filterNode && this.context) {
      if (config.fixedCutoff !== undefined) {
        this.filterNode.frequency.setTargetAtTime(
          config.fixedCutoff,
          this.context.currentTime,
          0.05
        );
        this.updateSnapshot({ filterCutoff: config.fixedCutoff });
      }
      if (config.fixedQ !== undefined) {
        this.filterNode.Q.setTargetAtTime(config.fixedQ, this.context.currentTime, 0.05);
        this.updateSnapshot({ filterQ: config.fixedQ });
      }
    }

    // Restart mic polling with new interval
    if (this.snapshot.status === 'playing') {
      this.startMicPolling();
    }
  }

  /** Set input device */
  async setInputDevice(deviceId: string): Promise<void> {
    this.updateSnapshot({ selectedDeviceId: deviceId });

    // If playing, re-acquire mic with new device
    if (this.snapshot.status === 'playing') {
      this.stopMicrophone();
      await this.setupMicrophone();
    }
  }

  /** Set sleep timer */
  setSleepTimer(preset: SleepTimerPreset): void {
    this.stopSleepTimer();
    this.updateSnapshot({ sleepTimer: preset, timerRemaining: null });

    if (preset !== 'off' && this.snapshot.status === 'playing') {
      this.startSleepTimer(preset);
    }
  }

  /** Start sleep timer countdown */
  private startSleepTimer(preset: SleepTimerPreset): void {
    const seconds = SLEEP_TIMER_SECONDS[preset];
    if (seconds === null) return;

    this.updateSnapshot({ timerRemaining: seconds });

    this.timerInterval = setInterval(() => {
      const remaining = this.snapshot.timerRemaining;
      if (remaining === null) {
        this.stopSleepTimer();
        return;
      }

      const newRemaining = remaining - 1;
      this.updateSnapshot({ timerRemaining: newRemaining });

      // Start fade at T-10
      if (newRemaining === 10) {
        this.startFadeOut();
      }

      // Stop at 0
      if (newRemaining <= 0) {
        this.stop();
      }
    }, 1000);
  }

  /** Stop sleep timer */
  private stopSleepTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.fadeTimeout) {
      clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    // Reset gain if we were fading
    if (this.gainNode && this.context) {
      this.gainNode.gain.cancelScheduledValues(this.context.currentTime);
      this.gainNode.gain.setTargetAtTime(1, this.context.currentTime, 0.01);
    }
  }

  /** Start 10-second exponential fade out */
  private startFadeOut(): void {
    if (!this.gainNode || !this.context) return;

    const now = this.context.currentTime;
    const fadeDuration = 10;

    // Schedule exponential ramp to near-silence
    this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
    this.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeDuration);
  }

  /** Dispose of all resources */
  dispose(): void {
    this.stop();
    this.subscribers.clear();

    if (this.context) {
      this.context.close();
      this.context = null;
    }

    this.pinkBuffer = null;
    this.brownBuffer = null;
    AudioEngine.instance = null;
  }
}

// Export singleton accessor
export const getAudioEngine = (): AudioEngine => AudioEngine.getInstance();
