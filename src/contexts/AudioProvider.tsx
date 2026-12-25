'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { AudioEngine, getAudioEngine } from '@/lib/audioEngine';
import type {
  EngineSnapshot,
  NoiseColor,
  PowerPreset,
  SleepTimerPreset,
} from '@/lib/types';

interface AudioContextValue extends EngineSnapshot {
  // Actions
  start: () => Promise<void>;
  stop: () => void;
  setNoiseColor: (color: NoiseColor) => void;
  setPreset: (preset: PowerPreset) => void;
  setInputDevice: (deviceId: string) => Promise<void>;
  setSleepTimer: (preset: SleepTimerPreset) => void;
  refreshDevices: () => Promise<void>;
  calibrateRoom: () => Promise<void>;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const engineRef = useRef<AudioEngine | null>(null);
  const [snapshot, setSnapshot] = useState<EngineSnapshot>({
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
  });

  // Initialize engine and subscribe to state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const engine = getAudioEngine();
    engineRef.current = engine;

    // Initialize the engine (pre-compute noise buffers)
    engine.initialize();

    // Subscribe to state changes
    const unsubscribe = engine.subscribe((newSnapshot) => {
      setSnapshot(newSnapshot);
    });

    return () => {
      unsubscribe();
      // Don't dispose on unmount in dev to preserve state across HMR
      // In production, you might want to dispose
    };
  }, []);

  // Actions
  const start = useCallback(async () => {
    await engineRef.current?.start();
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
  }, []);

  const setNoiseColor = useCallback((color: NoiseColor) => {
    engineRef.current?.setNoiseColor(color);
  }, []);

  const setPreset = useCallback((preset: PowerPreset) => {
    engineRef.current?.setPreset(preset);
  }, []);

  const setInputDevice = useCallback(async (deviceId: string) => {
    await engineRef.current?.setInputDevice(deviceId);
  }, []);

  const setSleepTimer = useCallback((preset: SleepTimerPreset) => {
    engineRef.current?.setSleepTimer(preset);
  }, []);

  const calibrateRoom = useCallback(async () => {
    await engineRef.current?.calibrateRoom();
  }, []);

  const refreshDevices = useCallback(async () => {
    await engineRef.current?.refreshDevices();
  }, []);

  const value: AudioContextValue = {
    ...snapshot,
    start,
    stop,
    setNoiseColor,
    setPreset,
    setInputDevice,
    setSleepTimer,
    calibrateRoom,
    refreshDevices,
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}
