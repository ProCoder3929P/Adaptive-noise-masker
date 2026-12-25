/**
 * Noise buffer generation for seamless loop playback
 *
 * Pink noise: 1/f spectral density using Paul Kellet's refined method
 * Brown noise: 1/f² spectral density using leaky integrator (Brownian motion)
 */

/**
 * Generate pink noise samples using Paul Kellet's 7-pole filter method
 * Pink noise has equal energy per octave (1/f spectrum)
 */
export function generatePinkNoise(length: number): Float32Array {
  const output = new Float32Array(length);

  // Filter state variables
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i++) {
    // White noise sample (-1 to 1)
    const white = Math.random() * 2 - 1;

    // Apply cascaded filters for 1/f response
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;

    // Sum all filter stages
    output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;

    // Update last stage
    b6 = white * 0.115926;
  }

  return output;
}

/**
 * Generate brown noise samples using leaky integrator
 * Brown noise has 1/f² spectrum (random walk / Brownian motion)
 */
export function generateBrownNoise(length: number): Float32Array {
  const output = new Float32Array(length);

  // Last output sample for integration
  let lastOut = 0;

  for (let i = 0; i < length; i++) {
    // White noise sample
    const white = Math.random() * 2 - 1;

    // Leaky integrator: smooths white noise into brown noise
    // The 0.02 factor controls how quickly it drifts
    // The 1.02 divisor prevents runaway accumulation
    output[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = output[i];

    // Compensate for volume loss and clamp to prevent runaway
    output[i] *= 3.5;
    output[i] = Math.max(-1, Math.min(1, output[i]));
  }

  return output;
}

/**
 * Apply equal-power crossfade at loop boundaries for seamless looping
 * FIX 1.7: Crossfades the tail into the head, ensuring continuous playback
 */
export function applySeamlessCrossfade(
  buffer: Float32Array,
  crossfadeSamples: number
): void {
  const length = buffer.length;

  // FIX 1.7: Guard crossfadeSamples to be at most targetLength / 2
  if (crossfadeSamples > length / 2) {
    crossfadeSamples = Math.floor(length / 2);
  }

  // FIX 1.7: Guard crossfadeSamples to be at least 1
  if (crossfadeSamples < 1) {
    crossfadeSamples = 1;
  }

  for (let i = 0; i < crossfadeSamples; i++) {
    // Equal-power crossfade curves: sin() for fade-in, cos() for fade-out
    const t = i / crossfadeSamples;
    const fadeIn = Math.sin(t * Math.PI * 0.5);
    const fadeOut = Math.cos(t * Math.PI * 0.5);

    // Store original values
    const headSample = buffer[i];
    const tailSample = buffer[length - crossfadeSamples + i];

    // FIX 1.7: Blend tail into head using equal-power curves
    buffer[i] = headSample * fadeIn + tailSample * fadeOut;

    // FIX 1.7: Don't modify the tail region - let it play naturally on loop
    // The crossfade at the wrap point will handle the transition
  }
}

/**
 * Create a seamless loop buffer by generating extra tail and crossfading
 * FIX 1.7: Returns a buffer of exactly `durationSeconds` with no clicks at loop point
 */
export function createSeamlessNoiseBuffer(
  generator: (length: number) => Float32Array,
  durationSeconds: number,
  sampleRate: number,
  crossfadeMs: number = 10
): Float32Array {
  const targetLength = Math.floor(durationSeconds * sampleRate);
  // FIX 1.7: Use regular variable instead of const to allow guard logic
  let crossfadeSamples = Math.floor((crossfadeMs / 1000) * sampleRate);

  // FIX 1.7: Guard crossfadeSamples to be at most targetLength / 2
  if (crossfadeSamples > targetLength / 2) {
    crossfadeSamples = Math.floor(targetLength / 2);
  }

  // FIX 1.7: Guard crossfadeSamples to be at least 1
  if (crossfadeSamples < 1) {
    crossfadeSamples = 1;
  }

  // FIX 1.7: Generate exactly targetLength + crossfadeSamples samples
  const bufferLength = targetLength + crossfadeSamples;
  const rawBuffer = generator(bufferLength);

  // FIX 1.7: Apply crossfade from tail into head
  applySeamlessCrossfade(rawBuffer, crossfadeSamples);

  // FIX 1.7: Trim to exact target length (crossfaded tail is now part of the main buffer)
  return rawBuffer.slice(0, targetLength);
}

/**
 * Normalize buffer to use full range while avoiding clipping
 */
export function normalizeBuffer(buffer: Float32Array, headroomDb: number = -1): void {
  // Find peak amplitude
  let maxAmplitude = 0;
  for (let i = 0; i < buffer.length; i++) {
    maxAmplitude = Math.max(maxAmplitude, Math.abs(buffer[i]));
  }

  if (maxAmplitude === 0) return;

  // Calculate target amplitude with headroom
  const targetAmplitude = Math.pow(10, headroomDb / 20);
  const scale = targetAmplitude / maxAmplitude;

  // Apply scaling
  for (let i = 0; i < buffer.length; i++) {
    buffer[i] *= scale;
  }
}
