'use client';

import { useAudio } from '@/contexts/AudioProvider';
import { ChevronDown, Mic } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export function MicSelector() {
  const { devices, selectedDeviceId, setInputDevice, status } = useAudio();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isPlaying = status === 'playing';

  // Find selected device label
  const selectedDevice = devices.find((d) => d.deviceId === selectedDeviceId);
  const selectedLabel = selectedDevice?.label || 'Default Microphone';

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Close dropdown on Escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen]);

  const handleSelect = async (deviceId: string) => {
    await setInputDevice(deviceId);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Selector button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isPlaying}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`
          w-full flex items-center justify-between gap-3
          px-4 py-3 rounded-2xl
          bg-white/[0.04]
          backdrop-blur-xl
          border border-white/[0.08]
          min-h-[44px]
          touch-target
          transition-all duration-200
          ${isPlaying
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:bg-white/[0.06] hover:border-white/[0.12] active:bg-white/[0.08]'
          }
        `}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Mic size={18} className="text-white/50 flex-shrink-0" strokeWidth={1.5} />
          <span className="text-sm text-white/80 truncate">{selectedLabel}</span>
        </div>
        <ChevronDown
          size={18}
          className={`text-white/40 flex-shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          strokeWidth={1.5}
        />
      </button>

      {/* Dropdown list */}
      {isOpen && devices.length > 0 && (
        <div
          role="listbox"
          className="absolute z-50 top-full left-0 right-0 mt-2"
        >
          <div className="glass overflow-hidden rounded-2xl border border-white/[0.14]">
            {devices.map((device) => (
              <button
                key={device.deviceId}
                role="option"
                aria-selected={device.deviceId === selectedDeviceId}
                onClick={() => handleSelect(device.deviceId)}
                className={`
                  w-full text-left px-4 py-3
                  text-sm text-white/70
                  transition-colors duration-150
                  hover:bg-white/[0.08]
                  min-h-[44px]
                  touch-target
                  ${device.deviceId === selectedDeviceId ? 'text-cyan-400 bg-white/[0.04]' : ''}
                `}
              >
                {device.label || `Microphone ${device.deviceId.slice(0, 8)}`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
