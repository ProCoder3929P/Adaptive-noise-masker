# Project: Adaptive Noise Masker PWA (iOS Liquid Glass Edition)

## Tech Stack
- Framework: Next.js (App Router) with TypeScript (`strict: true`)
- Styling: Tailwind CSS (Apple Liquid Glass / Glassmorphism aesthetic)
- Icons: `lucide-react`
- Audio: Web Audio API (`AudioContext`, `AudioBufferSourceNode`, `BiquadFilterNode`, `AnalyserNode`, `GainNode`)

## Power & Feature Presets (Core Architecture)
Implement a strict 3-tier `PowerPreset` system (`'eco' | 'balanced' | 'pro'`):
1. **Eco Mode (Max Battery):**
   - Mic polling: `800ms` interval (`1.25 Hz`), RMS volume calculation only.
   - BiquadFilterNode bypassed (fixed warm cutoff).
   - UI: Static dark translucent glass (disables continuous CSS animations and heavy backdrop-blur repaints).
2. **Balanced Mode (Default):**
   - Mic polling: `300ms` interval (`3.3 Hz`), RMS volume + basic high-frequency speech-band check.
   - Smooth `BiquadFilterNode` low-pass cutoff modulation (`400Hz` to `2400Hz`).
   - UI: Full Liquid Glass styling with subtle ambient glow.
3. **Pro Adaptive Mode (Max Isolation):**
   - Mic polling: `100ms` interval (`10 Hz`), full 3-band FFT frequency analysis (Low rumble, Mid chatter, High hiss) dynamically shaping filter cutoff + Q-resonance.
   - UI: Full Liquid Glass + reactive audio-driven glass refraction/orb pulse.

## iOS Background Audio & Battery Rules
- **Background Lock-Screen Hack:** Route Web Audio `GainNode` -> `MediaStreamAudioDestinationNode` -> HTML `<audio playsInline>` element in the DOM so iOS Safari keeps audio running when locked. Configure `navigator.mediaSession` metadata and Play/Pause handlers.
- **Zero-CPU Noise Loops:** Pre-compute 5-second seamless `AudioBuffer` loops for Pink Noise and Brown Noise once on startup and play with `loop = true`.
- **Disable Browser DSP:** Request `getUserMedia` with `{ audio: { deviceId, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }`.
- **Sleep/Focus Timer:** Support countdown presets (`15m`, `30m`, `60m`, `Off`) with a smooth 10-second exponential volume fade-out before stopping audio and releasing the microphone stream to save battery.

## Apple Liquid Glass UI & iOS PWA Rules
- **Liquid Glass Aesthetic:** Deep obsidian ambient backdrop (`#05070A`) with subtle blurred ambient color orbs. Cards use translucent multi-layered glass (`bg-white/[0.06] backdrop-blur-2xl border border-white/[0.14] shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_20px_40px_rgba(0,0,0,0.45)] rounded-3xl`).
- **iOS Viewport & Safe Areas:** Use `min-h-dvh`, `env(safe-area-inset-top)`, and `env(safe-area-inset-bottom)`. Minimum `44x44px` touch targets.
- **Offline PWA:** Include `public/manifest.json` (`"display": "standalone"`), Apple touch icon/meta tags, and a Service Worker (`public/sw.js`) that precaches the app shell for offline airplane use.

## Verification Commands
- Typecheck: `npx tsc --noEmit` (Must pass with 0 errors before completing any task)
- Build: `npm run build`
