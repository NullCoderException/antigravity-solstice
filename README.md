# ANTIGRAVITY // SOLSTICE

> *A Relativistic Orbital Ballistics, Spacetime-Sculpting & Harmonic Orrery Engine*
> *Built as a Christmas 2026 original — zero external dependencies, pure WebGL2 GLSL, 4th-order symplectic physics, and real-time procedural Web Audio synthesis.*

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

### Relativistic Black Holes & Gravitational Lensing
Twin orbiting black holes with Doppler-beamed accretion disks, Schwarzschild event horizons, photon sphere boosts, and real-time analytical gravitational lensing across a multi-layer spectral starfield:

![Binary Singularities](docs/screenshots/06_sandbox_binary_bh.png)

### Sculpt Positive Gravity & Negative-Mass Antigravity
Positive gravity wells curve spacetime geodesics inward (blue/gold), while **Antigravity Repulsors** have negative mass and dome spacetime **outward hyperbolically** (mint-emerald), safely cushioning and redirecting light-probes:

![Negative Mass Antigravity](docs/screenshots/03_sol02_antigrav.png)

### The Solstice Crown & Multi-Beam Refraction
Split a single starlight beam through an iridescent **Crystal Prism**, weave through **Einstein-Rosen Wormholes**, ring **Harmonic Gates**, and ignite all **Solstice Beacons** simultaneously:

![The Solstice Crown](docs/screenshots/05_sol12_crown.png)

---

## Architecture

| Subsystem | File | What It Does |
|---|---|---|
| **Symplectic Physics Engine** | [`src/sim/physics.js`](src/sim/physics.js) | Fixed 120 Hz 4th-order Yoshida symplectic integrator (sub-stepped 2× for probes), real-time lockstep trajectory prediction across live orbiting binaries & 3-body systems (`5.3e-10` relative energy drift on the Chenciner–Montgomery Figure-8 choreography!), relativistic photon-sphere boost, wormholes, crystal splitters, harmonic gates, and solar wind. |
| **Multi-Pass WebGL2 HDR Engine** | [`src/render/webglEngine.js`](src/render/webglEngine.js), [`src/render/shaders.js`](src/render/shaders.js) | 4-pass HDR pipeline (`RGBA16F` with graceful `RGBA8` fallback): Pass 1 analytical gravitational lensing + JWST spectral starfield + warped spacetime geodesic grid & equipotential contours; Pass 2 procedural GLSL celestial bodies (convective plasma stars, Doppler-beamed black holes, antigravity white holes, lit 3D planets, wormholes, prisms, beacons); Pass 3 velocity-mapped HDR ribbon trails + 4,096 GPU additive particles; Pass 4 Dual-Kawase multi-scale bloom + ACES Filmic tone mapping + dynamic chromatic aberration. |
| **Retina Telemetry Overlay** | [`src/render/overlayCanvas.js`](src/render/overlayCanvas.js) | HiDPI aerospace instrumentation: predictive curves, previous-shot ghost traces, target lock-on reticles, tactile aim protractors, movable node mass rings, harmonic gate strings, and shockwave callouts. |
| **Celestia Procedural Audio** | [`src/audio/celestiaAudio.js`](src/audio/celestiaAudio.js) | 100% real-time Web Audio API synthesizer with a procedurally generated stereo hall reverb impulse response, breathing ambient space pad, 4 switchable scales (*Solstice Lydian*, *Winter Pentatonic*, *Kepler Minor*, *Cosmic Dorian*), FM glass-harp periapsis chimes (distinct golden vs. antigravity timbres), harmonic gate chords, wormhole sweeps, and constellation victory arpeggios. |
| **Campaign & Architect Studio** | [`src/sim/levels.js`](src/sim/levels.js), [`src/ui/hud.js`](src/ui/hud.js), [`src/ui/inputController.js`](src/ui/inputController.js) | 12 hand-crafted Campaign sectors (`SOL-01`–`SOL-12`), 6 Architect Sandbox Cosmic Presets (including *Solstice Star*, *Figure-8 Three-Body*, *Binary Singularities*, *Keplerian Orrery*, and *Antigravity Lattice*), auto-circular-orbit planet placement, compact URL `#level=` sharing codec, and 1-click PNG Postcard capture. |

---

## Controls

| Action | Input |
|---|---|
| **Aim & Set Launch Speed** | Drag the golden aim handle (or `←` `→` `↑` `↓`, hold `Shift` for ultra-fine 0.1° tuning) |
| **Launch Light-Probe** | `Space` (or click **LAUNCH**) |
| **Sculpt Spacetime** | Drag movable Gravity Wells & Antigravity Repulsors directly on the canvas |
| **Tune Mass / Strength** | Scroll wheel directly over any movable node (or use the right-hand inspector) |
| **Zoom & Pan Camera** | Scroll wheel over empty space to zoom; drag empty space to pan; `F` to frame-fit |
| **Remove Placed Node** | Right-click node or press `Delete` / `Backspace` |
| **Time Dilation / Pause** | `[` / `]` (`0.25×`, `1×`, `2×`), `P` to pause/plan, `R` to reset flight |
| **Observatory Toggles** | `G` Spacetime Grid · `M` Mute Audio · `?` Controls Guide |

---

## Automated Verification

Every campaign level (`SOL-01` through `SOL-12`), physics conservation invariant, URL level codec, and WebGL2 render pass is verified by the automated QA harness in [`tests/run_qa.py`](tests/run_qa.py) & [`tests/solver.html`](tests/solver.html):

```bash
python3 tests/run_qa.py all
```

- **12/12 Campaign sectors** mathematically verified solvable (with zero trivial defaults)
- **Three-Body Figure-8 symplectic energy conservation**: `5.33 × 10⁻¹⁰` relative drift
- **URL level codec**: verified round-trip encoding/decoding

---

*Merry Christmas, Chris! ✦*
