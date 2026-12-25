# Adaptive Noise Masker

An iOS & Android Progressive Web App (PWA) that brings ANC-like acoustic isolation to standard EarPods and non-ANC earbuds—featuring an Apple Liquid Glass UI, real-time ambient decibel & speech detection, battery-saving power presets, and offline background playback.

### 🌐 Live App & Preview
**[Launch Adaptive Noise Masker → https://adaptive-noise-masker.pages.dev/](https://adaptive-noise-masker.pages.dev/)**

---

## 📱 How to Install & Test on Your Phone

No App Store download or `.apk` file is required—you can install the app directly from your mobile browser for full-screen standalone playback and offline support.

### 🍎 On iPhone (iOS — Safari)
1. Open **[https://adaptive-noise-masker.pages.dev/](https://adaptive-noise-masker.pages.dev/)** in **Safari** *(must use Safari on iOS for PWA installation)*.
2. Tap the **Share** button (square with an upward arrow) at the bottom of the screen.
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.
4. Open **Noise Masker** from your Home Screen, plug in or connect your EarPods, and tap **Play** to grant microphone permission.

### 🤖 On Android (Chrome)
1. Open **[https://adaptive-noise-masker.pages.dev/](https://adaptive-noise-masker.pages.dev/)** in **Google Chrome**.
2. Tap the **three-dot menu (`⋮`)** in the top-right corner.
3. Tap **Add to Home screen** → **Install** to add it to your app drawer as a native WebAPK.
4. Launch **Noise Masker**, select your preferred microphone, and tap **Play**.

---

## ✨ Features

* **Adaptive Ambient Masking:** Measures real-time room volume (`dB`) and speech frequencies to smoothly adjust masking volume and low-pass filtering.
* **Power & Battery Presets:**
  * **Eco:** Minimal microphone polling and static glass UI for maximum battery health.
  * **Balanced:** Speech-band detection with smooth adaptive low-pass filtering.
  * **Pro:** High-frequency FFT analysis and reactive Liquid Glass visuals.
* **Noise Color Profiles:**
  * **Brown Noise ($1/f^2$):** Deeper low-end rumble ideal for blocking traffic, AC hum, and engine noise on non-ANC EarPods.
  * **Pink Noise ($1/f$):** Balanced spectrum for masking office and cafe chatter.
*  **Real-Time Telemetry Panel:** Displays live acoustic metrics, active filter levels, and audio engine diagnostics while running.
* **Built-In Update Checker:** Detects new app releases and refreshes cached Service Worker assets cleanly.
* **Microphone Selector:** Switch between your phone's internal microphone and connected EarPods/headset mics.
* **Sleep / Focus Timer:** Built-in countdown presets (`15m`, `30m`, `60m`) with a gentle fade-out and automatic mic cleanup.
* **Background & Offline Playback:** Continues playing when your screen locks and works offline via Service Worker caching.

---

## 💻 Local Development

To run the project locally on your computer:

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the app.

*(Note: Mobile browsers require HTTPS—such as the live Cloudflare Pages link—for microphone access and Service Worker caching.)*
