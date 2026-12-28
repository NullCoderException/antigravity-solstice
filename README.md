# ANTIGRAVITY // SOLSTICE — v2.3 Hypernova Edition

> *A Psychedelic Flow-State Relativistic Gravity Puzzle & Audio-Reactive Harmonic Orrery*
> *Zero external dependencies — pure WebGL2 HDR GLSL, 4th-order Yoshida symplectic physics, real-time FFT audio-visual synesthesia, and procedural Web Audio synthesis.*

![ANTIGRAVITY // SOLSTICE Title Screen](docs/screenshots/01_title.png)

## Quick Start

No build step, no `npm install`, no CDN dependencies — runs offline in any modern browser (Chrome, Safari, Firefox):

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

### Gargantua-Grade Relativistic Black Holes & Chromatic Lensing
Twin orbiting singularities with 360° Doppler-beamed accretion disks, gravitationally bent Einstein arches, chromatic lensing dispersion, Schwarzschild event horizons, and photon-sphere slingshot boosts:

![Binary Singularities](docs/screenshots/07_sandbox_binary_bh.png)

### Harmonic Pulsars, Phase Mirrors & Act III: Astral Ascension
Breathing neutron-star **Harmonic Pulsars** with rotating polar relativistic jets and shimmering **Phase Mirrors** that reflect curved starlight geodesics across **18 hand-crafted Campaign sectors** spanning 3 luminous Acts:

![Harmonic Pulsar Heartbeat](docs/screenshots/05_sol14_pulsar.png)

### Mirror Kaleidoscope & Transcendence
Split starlight through iridescent **Crystal Prisms**, bounce chromatic rays through **Phase Mirror** chambers, weave around **Antigravity Repulsors** and **Einstein-Rosen Wormholes**, and ignite entire constellations:

![Mirror Kaleidoscope](docs/screenshots/08_sandbox_mirror_kaleido.png)

![SOL-18 Transcendence](docs/screenshots/06_sol18_transcendence.png)

### Endless Cosmic Drift (Procedural Zen Flow)
Procedurally generated, mathematically solver-verified gravity puzzles with seamless hyperspace warp transitions and uninterrupted synesthetic audio:

![Cosmic Drift Endless Zen](docs/screenshots/09_cosmic_drift.png)

---

## What's Inside v2.3 Hypernova Edition

| Subsystem | File | Highlights |
|---|---|---|
| **Symplectic Physics Engine** | [`src/sim/physics.js`](src/sim/physics.js) | Fixed 120 Hz 4th-order Yoshida symplectic integrator (2× probe sub-stepping, `5.33e-10` relative energy drift on the Chenciner–Montgomery Figure-8 3-body orbit), real-time lockstep trajectory prediction across live orbiting binaries, **Harmonic Pulsars** (oscillating gravitational mass), **Phase Mirrors** (specular curved-spacetime reflection), photon-sphere boosts, wormholes, prisms, harmonic gates, solar wind, and live **Flow Resonance** combo & constellation link tracking. |
| **Psychedelic WebGL2 HDR Engine** | [`src/render/webglEngine.js`](src/render/webglEngine.js), [`src/render/shaders.js`](src/render/shaders.js) | 4-pass HDR pipeline (`RGBA16F` with graceful `RGBA8` fallback): Pass 1 domain-warped volumetric aurora nebulae, 4 switchable Visual Themes (*Hypernova*, *Solstice*, *Biolume*, *Cathedral*), real-time audio-reactive shader uniforms, up to 12 propagating **Gravitational Wave Ripples**, chromatic gravitational lensing, and warped geodesic fabric; Pass 2 liquid-plasma HDR ribbon trails + 6,144 GPU star-flare particles; Pass 3 procedural celestial bodies (Gargantua black holes, polar-jet pulsars, Voronoi crystal-veined obsidian monoliths, sacred-geometry antigravity mandalas, lit 3D planets, wormholes, prisms, supernova beacons); Pass 4 Dual-Kawase bloom + vibrance-preserving ACES Filmic tone mapping + hyperspace warp. |
| **Celestia Synesthetic Audio** | [`src/audio/celestiaAudio.js`](src/audio/celestiaAudio.js) | 100% real-time Web Audio synthesizer with live `AnalyserNode` FFT bands driving WebGL2 visuals, 3.4s shimmer hall convolution reverb, tempo-synced 108 BPM stereo ping-pong delay, 4-voice breathing cosmic pad, adaptive **Flow Pulse & Stardust Arpeggiator**, continuous "Gravitational Singing" flight voice, and 6 celestial scales (*Solstice Lydian*, *Winter Pentatonic*, *Kepler Minor*, *Cosmic Dorian*, *Nebula Hirajoshi*, *Astral Mixolydian*). |
| **3-Act Campaign, Cosmic Drift & Architect Studio** | [`src/sim/levels.js`](src/sim/levels.js), [`src/sim/driftGenerator.js`](src/sim/driftGenerator.js), [`src/ui/hud.js`](src/ui/hud.js), [`src/ui/inputController.js`](src/ui/inputController.js) | **18 verified Campaign sectors** across 3 Acts with an interactive SVG Constellation Star Chart, **Cosmic Drift** endless procedural Zen mode, **8 Architect Sandbox Orreries**, full Undo/Redo (`⌘Z` / `⌘⇧Z`), Live Flow Stream (`L`), Cinema Mode (`H`), FX Atmosphere Popover, compact `#level=` URL v2 codec, and 1-click PNG Postcard export. |

---

## Controls

| Action | Input |
|---|---|
| **Aim & Set Launch Speed** | Drag the golden aim handle (or `←` `→` `↑` `↓`, hold `Shift` for ultra-fine 0.1° tuning) |
| **Launch Light-Probe** | `Space` (or click **LAUNCH**) |
| **Sculpt Spacetime** | Drag movable Gravity Wells, Antigravity Repulsors & Phase Mirrors directly on canvas |
| **Tune Mass / Rotate Mirror** | Scroll wheel directly over any movable node or mirror |
| **Zoom & Pan Camera** | Scroll wheel over empty space to zoom; drag empty space to pan; `F` to frame-fit |
| **Undo / Redo Edits** | `⌘Z` / `Ctrl+Z` · `⌘⇧Z` / `Ctrl+Y` |
| **Remove Placed Node** | Right-click node or press `Delete` / `Backspace` |
| **Time Dilation / Pause** | `[` / `]` (`0.25×`, `1×`, `2×`), `P` to pause/plan, `R` to reset flight |
| **Flow & Observatory Modes** | `L` Live Flow Stream · `H` Cinema Mode · `G` Spacetime Grid · `M` Mute · `?` Guide |

---

## Automated Verification

Every campaign sector (`SOL-01` through `SOL-18`), Cosmic Drift generator, symplectic energy conservation invariant, URL v2 codec, and WebGL2 render pass is verified by [`tests/run_qa.py`](tests/run_qa.py) & [`tests/solver.html`](tests/solver.html):

```bash
python3 tests/run_qa.py all
```

- **18/18 Campaign sectors** across all 3 Acts mathematically verified solvable (zero trivial defaults)
- **6/6 Cosmic Drift procedural constellations** mathematically verified solvable & non-trivial
- **Three-Body Figure-8 symplectic energy conservation**: `5.33 × 10⁻¹⁰` relative drift
- **URL level codec v2** (with Pulsars & Phase Mirrors): verified round-trip encoding/decoding

---

*Built with pure WebGL2, Web Audio & orbital math ✦*
