# ANTIGRAVITY // SOLSTICE — v2.6 Feel & Flow Edition

> *A Psychedelic Flow-State Relativistic Gravity Puzzle & Audio-Reactive Harmonic Orrery*
> *Zero external dependencies — pure WebGL2 HDR GLSL, 4th-order Yoshida symplectic physics, real-time FFT audio-visual synesthesia, and quantized procedural Web Audio synthesis.*

### **[✦ Play Live on GitHub Pages → `https://nullcoderexception.github.io/antigravity-solstice/`](https://nullcoderexception.github.io/antigravity-solstice/)**

![ANTIGRAVITY // SOLSTICE Title Screen](docs/screenshots/01_title.png)

## Quick Start

Play immediately online at **[nullcoderexception.github.io/antigravity-solstice](https://nullcoderexception.github.io/antigravity-solstice/)**, or run locally with zero build step, zero `npm install`, and zero CDN dependencies in any modern browser (Chrome, Safari, Firefox):

```bash
./launch.sh
```

Or serve directly with Python:

```bash
python3 -m http.server 8088
# Open http://127.0.0.1:8088
```

---

## Highlights & Gallery

### Serene 3-Layer HUD & Combo 1 Tapered Trajectory Preview
A whisper-quiet **Serene 3-Layer Observatory HUD** keeps the cosmos center-stage:
- **Layer 1 (Play Surface)**: Sector pill, frameless diegetic objective pips, capsule launch dock, and a **non-blocking bottom victory strip** that leaves the ignited supernova constellation completely unobstructed.
- **Layer 2 (Live Observatory Drawer `⚙`)**: Real-time atmosphere themes, musical scales, render quality, **Harmonic Focus** additive chord sculpting toggle, **Stargazer short-preview mode**, and live **Unlock All Sectors** override.
- **Layer 3 (Architect Rail & Near-Node Popover)**: Collapsible sandbox palette, tactile mass-ring knobs, and smart collision-avoiding node popovers.
- **Harmonic Focus — Always-Consonant Additive Chord Sculpting**: As you drag aim handles or sculpt spacetime nodes, an active-sculpting 5-voice consonant chord (pure root, 3rd/4th, 5th, lush 7th/9th, and celestial octave shimmer through a `480 Hz → 2600 Hz` warmth filter) blooms organically across Stardust Motes, required Harmonic Gates & Phase Mirrors, and Solstice Beacons—strictly anti-spoiler, Stargazer-safe, and melting back into the ambient pad when idle.
- **Sympathetic Chord Visuals**: Every note you hear is one you can see. Motes, required gates & mirrors, and beacons shimmer in proportion to their own chord voice, a soft ring marks each note locking in, and a whisper-quiet 5-bar chord meter appears beside the objective pips only while you sculpt (same anti-spoiler curves and Stargazer cutoff as the audio).
- **Drag-Anywhere Aiming, Pinned Aim Tune & Hints**: Drag any empty space to steer the shot with zero snap, tap `◎` to pin live Angle & Velocity sliders open while you aim, and tap `?` to pin the sector hint until launch.
- **Combo 1 Tapered Preview & Near-Miss Telemetry**: Bright launch geodesics smoothly taper to a 22% whisper over the 8 s lookahead window (or truncate at 600 u / first prism, portal, or mirror in **Stargazer Mode**), paired with closest-approach near-miss range markers (`Missed by 14 u`) beside the ghost trail.

![SOL-01 First Light](docs/screenshots/02_sol01.png)

### Gargantua-Grade Relativistic Black Holes & Chromatic Lensing
Twin orbiting singularities with 360° Doppler-beamed accretion disks, gravitationally bent Einstein arches, chromatic lensing dispersion, Schwarzschild event horizons, photon-sphere `+6%` slingshot boosts, and soft-capped HDR stream ribbons that keep long-running Sandbox singularities crystal-clear:

![Binary Singularities](docs/screenshots/07_sandbox_binary_bh.png)

### Harmonic Pulsars, Phase Mirrors & Soft-Gated 3-Act Campaign
Breathing neutron-star **Harmonic Pulsars** with rotating polar relativistic jets and shimmering **Resonant Phase Mirrors** across **18 hand-crafted Campaign sectors** spanning 3 soft-gated Acts (*First Light*, *Celestial Resonance*, *Astral Ascension* — unlocking each new Act after clearing 4 of 6 sectors):

![Harmonic Pulsar Heartbeat](docs/screenshots/05_sol14_pulsar.png)

### Mirror Kaleidoscope & Transcendence
Split starlight through iridescent **Crystal Prisms**, bounce chromatic rays through **Phase Mirror** chambers, weave around **Antigravity Repulsors** and **Einstein-Rosen Wormholes**, and earn **3 Independent Mastery Medals** per sector:
1. **✦ Ignite** — Clear all Solstice Beacons, required Harmonic Gates, and resonant Phase Mirrors.
2. **❖ Stardust** — Gather all 3 Stardust Motes in the clearing flight.
3. **◎ Precision** — Clear within node par (`placedNodes ≤ parNodes`) and launch budget (`shotsFired ≤ parShots`).
- Plus bonus **✧ Resonance Mark** (all 3 medals in a single clearing flight) and **☾ Stargazer Crest** (cleared with Stargazer short preview enabled).

![Mirror Kaleidoscope](docs/screenshots/08_sandbox_mirror_kaleido.png)

![SOL-18 Transcendence](docs/screenshots/06_sol18_transcendence.png)

### Zen Endless Cosmic Drift & UTC Daily Constellation
Glide across endless solver-verified procedural constellations with zero game-over pressure, or take on the deterministic **3-Stage UTC Daily Constellation Journey** (`YYYY-MM-DD` seed shared worldwide, tracking total shots and 1-shot cleans):

![Cosmic Drift Endless Zen](docs/screenshots/09_cosmic_drift.png)

---

## Architecture — v2.6 Feel & Flow Edition

| Subsystem | File | Highlights |
|---|---|---|
| **Symplectic Physics & Mastery Rules** | [`src/sim/physics.js`](src/sim/physics.js), [`src/sim/constants.js`](src/sim/constants.js) | Fixed 120 Hz 4th-order Yoshida symplectic integrator (2× probe sub-stepping, `5.33e-10` relative energy drift on the Chenciner–Montgomery Figure-8 3-body orbit), real-time lockstep trajectory prediction, Stargazer-safe continuous **`analyzeHarmonicFocus()`** alignment analyzer, **Harmonic Pulsars**, **Phase Mirrors**, photon-sphere boosts, wormholes, prisms, decaying `1.8 s` **Flow Resonance** combo chains, closest-approach near-miss telemetry, and 3-medal mastery + legacy progress migration. |
| **Psychedelic WebGL2 HDR Engine** | [`src/render/webglEngine.js`](src/render/webglEngine.js), [`src/render/shaders.js`](src/render/shaders.js), [`src/render/overlayCanvas.js`](src/render/overlayCanvas.js) | 4-pass HDR pipeline (`RGBA16F` with `RGBA8` fallback, `preserveDrawingBuffer: false` fast-swap, zero-allocation `96,000`-vertex ribbon builder with Phase Mirror priority, soft-shoulder HDR haze clamping, and adaptive 60 FPS quality step-down): Pass 1 domain-warped volumetric aurora nebulae, 4 Visual Themes, 12 propagating **Gravitational Wave Ripples**, and Black Hole chromatic lensing; Pass 2 liquid-plasma ribbons + 6,144 GPU particles; Pass 3 procedural celestial bodies; Pass 4 Dual-Kawase bloom + ACES Filmic composite + Retina 2D lavender-cyan Harmonic Focus resonance halo. |
| **Quantized Celestia Web Audio** | [`src/audio/celestiaAudio.js`](src/audio/celestiaAudio.js) | 100% procedural Web Audio synthesizer with a drift-free **`ctx.currentTime` lookahead scheduler** (25 ms tick / 100 ms lookahead @ 108 BPM), **16th-note beat-grid quantization** (`≤ 70 ms` tactile cap), permanent 5-voice zero-detune **Harmonic Focus additive chord synth** (`480 Hz → 2600 Hz` warmth filter + cooldown-guarded wind-chime crossing blooms), cancellable chord sequences, soft descending crystalline fail chime, live `AnalyserNode` FFT bands driving WebGL2 shaders, 3.4 s shimmer hall convolution reverb, stereo ping-pong delay, 4-voice cosmic pad, continuous "Gravitational Singing" flight voice, and 6 celestial scales. |
| **Campaign, Daily Drift & Serene HUD** | [`src/sim/levels.js`](src/sim/levels.js), [`src/sim/driftGenerator.js`](src/sim/driftGenerator.js), [`src/ui/hud.js`](src/ui/hud.js), [`src/ui/inputController.js`](src/ui/inputController.js) | **18 verified Campaign sectors** across 3 soft-gated Acts with an interactive SVG Constellation Star Chart, **Zen Endless Cosmic Drift** + deterministic **UTC Daily Constellation**, **8 Architect Sandbox Orreries**, full Undo/Redo (`⌘Z` / `⌘⇧Z`), Live Flow Stream (`L`), Cinema Mode (`H`), `#level=` URL v2 codec, and synchronous 1-click PNG Postcard export. |

---

## Controls

| Action | Input |
|---|---|
| **Aim & Set Launch Speed** | Drag anywhere on empty space, or drag the golden aim handle (or `←` `→` `↑` `↓`, hold `Shift` for ultra-fine tuning) |
| **Pin Aim Sliders / Hint** | `◎` on the dock pins Angle & Velocity; `?` on the dock pins the sector hint |
| **Launch / Advance** | `Space` (launches probe, or advances to Next Sector on clear) |
| **Sculpt Spacetime** | Drag movable Gravity Wells, Antigravity Repulsors & Phase Mirrors directly on canvas |
| **Tune Mass / Rotate Mirror** | Drag the glowing mass-ring knob or scroll wheel over any movable node / mirror |
| **Zoom & Pan Camera** | Scroll wheel over empty space to zoom; right-drag, middle-drag or two-finger drag to pan (left-drag empty space in the Architect Sandbox); `F` to frame-fit |
| **Undo / Redo Edits** | `⌘Z` / `Ctrl+Z` · `⌘⇧Z` / `Ctrl+Y` |
| **Remove Placed Node** | Right-click node or press `Delete` / `Backspace` |
| **Reset / Replay / Time** | `R` reset flight (or replay on clear; `Shift+R` full sector replay), `P` pause, `[` / `]` (`0.25×`, `1×`, `2×`) |
| **Observatory Modes** | `L` Live Flow Stream · `H` Cinema Mode · `G` Spacetime Grid · `M` Mute · `?` Guide |

---

## Automated Verification (Solver v2 & Visual QA)

Every campaign sector (`SOL-01` through `SOL-18`), N-body orbital choreography, Cosmic Drift & Daily seed generator, symplectic energy invariant, URL v2 codec, and WebGL2 render pass is verified by [`tests/run_qa.py`](tests/run_qa.py) and [`tests/solver.mjs`](tests/solver.mjs):

```bash
python3 tests/run_qa.py solver   # Solver v2 mathematical gate
python3 tests/run_qa.py shots    # Headless WebGL2 gallery capture
python3 tests/run_qa.py all      # Full QA suite
```

- **18/18 Campaign sectors**: verified non-trivial (`defaultAim` never wins), solvable with all 3 Stardust Motes within `parNodes` & human aim/node tolerance boxes, mandatory signature mechanics enforced against 3,360-shot aim-only bypass sweeps
- **3/3 Orbital stability proofs**: `SOL-07`, `SOL-16`, and Chenciner–Montgomery Figure-8 remain collision-free and bounded across 18 s (`5.33 × 10⁻¹⁰` relative energy drift)
- **500/500 Cosmic Drift procedural seeds + Daily Constellations**: verified 100% solvable, human-tolerant, genuinely curved (`≥ 35°` geodesic deflection, mean `~67°`), zero default-aim or straight-at-beacon lazy wins
- **URL level codec v2**: verified round-trip encoding/decoding for Pulsars, required Resonant Phase Mirrors, and custom emitter speed bounds

---

*Built with pure WebGL2, Web Audio & orbital math ✦*
