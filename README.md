# Spectrum Analyser for Lyrion Music Server

A real-time, calibrated 4K web spectrum analyser, live oscilloscope, and stereo VFD level meter plugin for Lyrion Music Server (LMS).

![New Gold Dream Butterfly Prism & VFD Meter](https://github.com)

**Author:** Justin Stringfellow  
**Version:** 2.3.1



## Features
- **Studio RTA Calibration & Advanced Tuning:** 16,384-point FFT with logarithmic scaling (45 Hz – 16 kHz), configurable transient smoothing, spectral tilt (dB/octave), noise floor, ceiling headroom, and latency sync offset.
- **True Stereo Split & Unified Butterfly:** View independent Left and Right channel visualisations (**Side-by-Side** or **Stacked**), or combine with **Mirror Butterfly** so Left and Right channels form the two wings of a single symmetrical butterfly.
- **Gapless Dual-Deck Playback:** Pre-buffers and pre-warms upcoming playlist tracks in a secondary background audio deck for seamless visual transitions across gapless albums.
- **4K High-Density Modes:** Choose from 32 to 1,024 frequency bars or a gapless **Continuous Curve** mode.
- **Custom & Built-In Colour Themes:** Design your own live **Custom 3-Colour Gradient** (Bass, Mid, Treble) or pick from 8 built-in themes including **Album Art Reveal** (Scaled/Tiled) and **Dark Side of the Moon**.
- **Hi-Res Online Artwork & 10 Backgrounds:** Automatically upgrades cover art up to 1200×1200 resolution alongside 10 studio, blurred-art, and ambient backgrounds.
- **Visual Modes & Overlays:** Live time-domain **Oscilloscope** (overlaid or standalone), **Stereo VFD Meters** (Vertical or Horizontal), and a bass-reactive **Starfield**.
- **Custom Presets & Persistence:** Save, load, and delete custom named presets, or store a personal default snapshot on the Lyrion server.
- **Transport, Millisecond Timer & Dock/Undock:** Integrated Previous/Play-Pause/Next controls, click-to-seek bar, millisecond timestamp (`MM:SS.mmm`), fullscreen, and smart dock/undock pop-out window.


## Supported Audio Sources
- **Supported:** Local audio files (`FLAC`, `MP3`, `AAC`, `OGG`, `WAV`, `ALAC`) and standard `HTTP`/`HTTPS` Internet Radio & Podcast streams.
- **Not Analysed:** Proprietary subscription services (`Qobuz`, `TIDAL`, `Spotify`, `BBC Sounds`) use authenticated/encrypted streams; the player controls, album artwork, and timer remain active with an on-screen notice.

## Installation (1-Click Repository)
1. Open your **Lyrion Music Server** web interface and go to **Settings > Manage Plugins**.
2. Scroll down to the **Additional Repositories** section at the bottom of the page.
3. Paste the following repository URL and click **Apply**:
   ```text
   https://raw.githubusercontent.com/js70062/SpectrumAnalyser/main/repo.xml
   ```
4. Find **Spectrum Analyser** in the plugin list, tick the checkbox to enable it, click **Apply**, and restart Lyrion when prompted.

## Usage
1. Start playing music on any Lyrion / Squeezelite player.
2. Open **Extras > Spectrum Analyser** in the Lyrion web menu.
3. Click the **Settings ()** icon in the bottom bar to choose themes, presets, stereo split modes, VFD meters, or advanced DSP tuning.

## Screenshots

### Screenshot 1
![Spectrum Analyser Screenshot 1](Screenshot%202026-11-30%20232715.png)

### Screenshot 2
![Spectrum Analyser Screenshot 2](Screenshot%202026-11-30%20233524.png)

### Screenshot 3
![Spectrum Analyser Screenshot 3](Screenshot%202026-11-30%20234048.png)
