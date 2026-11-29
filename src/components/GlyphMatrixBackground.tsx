'use client';

import { useEffect, useRef } from 'react';
import { useAudio } from '@/contexts/AudioProvider';

/**
 * GlyphMatrixBackground - Live dot-matrix canvas background
 *
 * Battery-aware frame-rate throttling:
 * - Eco mode: Static (no animation, 0fps)
 * - Balanced mode: 24fps with subtle ripples
 * - Pro mode: 60fps with audio-reactive waves
 *
 * Automatically pauses when document is hidden or status is not 'playing'
 */
export function GlyphMatrixBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  const { preset, status, micLevelDb } = useAudio();

  const isPlaying = status === 'playing';
  const isEcoMode = preset === 'eco';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to match window
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Dot grid parameters
    const dotSpacing = 16; // pixels between dots
    const dotRadius = 1;
    const cols = Math.ceil(canvas.width / dotSpacing);
    const rows = Math.ceil(canvas.height / dotSpacing);

    // Frame rate targets
    const targetFps = preset === 'pro' ? 60 : preset === 'balanced' ? 24 : 0;
    const frameInterval = targetFps > 0 ? 1000 / targetFps : 0;

    // Animation state
    let time = 0;

    // Render one frame
    const render = (timestamp: number) => {
      // Check if we should pause
      if (!isPlaying || isEcoMode || document.hidden) {
        rafRef.current = null;
        return;
      }

      // Frame rate throttling
      const elapsed = timestamp - lastFrameTimeRef.current;
      if (elapsed < frameInterval) {
        rafRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrameTimeRef.current = timestamp - (elapsed % frameInterval);

      // Clear canvas (OLED black)
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Update time for animation
      time += 0.016 * (targetFps / 60); // Normalize to 60fps equivalent

      // Normalize mic level for visual intensity
      const normalizedLevel = Math.max(0, Math.min(1, (micLevelDb + 60) / 60));

      // Draw dots
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * dotSpacing + dotSpacing / 2;
          const y = row * dotSpacing + dotSpacing / 2;

          // Calculate wave effect
          let intensity = 0.15; // Base dim white

          if (preset === 'pro') {
            // Pro mode: Audio-reactive wave from center
            const dx = x - canvas.width / 2;
            const dy = y - canvas.height / 2;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const wave = Math.sin(dist * 0.02 - time * 2) * 0.5 + 0.5;
            intensity = 0.1 + wave * normalizedLevel * 0.6;

            // Some dots pulse red
            const isRedDot = (col + row) % 7 === 0;
            if (isRedDot && wave > 0.7 && normalizedLevel > 0.5) {
              ctx.fillStyle = `rgba(215, 25, 33, ${intensity})`;
            } else {
              ctx.fillStyle = `rgba(255, 255, 255, ${intensity})`;
            }
          } else if (preset === 'balanced') {
            // Balanced mode: Subtle horizontal ripples
            const ripple = Math.sin(y * 0.03 + time) * 0.3 + 0.7;
            intensity = 0.1 + ripple * normalizedLevel * 0.3;
            ctx.fillStyle = `rgba(255, 255, 255, ${intensity})`;
          }

          // Draw dot
          ctx.beginPath();
          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Continue animation
      rafRef.current = requestAnimationFrame(render);
    };

    // Render static grid for eco mode or when paused
    const renderStatic = () => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw dim static dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * dotSpacing + dotSpacing / 2;
          const y = row * dotSpacing + dotSpacing / 2;
          ctx.beginPath();
          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    // Start or render static
    if (isPlaying && !isEcoMode && !document.hidden) {
      rafRef.current = requestAnimationFrame(render);
    } else {
      renderStatic();
    }

    // Handle visibility changes
    const handleVisibilityChange = () => {
      if (document.hidden && rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      } else if (!document.hidden && isPlaying && !isEcoMode) {
        lastFrameTimeRef.current = performance.now();
        rafRef.current = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [preset, status, micLevelDb, isPlaying, isEcoMode]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10 pointer-events-none"
      aria-hidden="true"
    />
  );
}
