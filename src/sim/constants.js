/**
 * Core physical constants, palettes, and type definitions for ANTIGRAVITY: SOLSTICE.
 */

export const PHYSICS = {
  /** Gravitational constant in world units^3 / (solarMass * s^2) */
  G: 3_600_000,
  /** Fixed simulation timestep (120 Hz) */
  DT: 1 / 120,
  /** Probe sub-steps per fixed step for razor-sharp close periapsis curves */
  PROBE_SUBSTEPS: 2,
  /** Default softening length (world units) for gravity singularities */
  DEFAULT_SOFTENING: 16,
  /** Softening for player-placed pass-through wells/repulsors */
  NODE_SOFTENING: 24,
  /** Max probe flight duration before auto-fade (seconds) */
  MAX_PROBE_LIFETIME: 16,
  /** Max total simulation steps for predictive trajectory lookahead */
  PREDICT_STEPS: 780,
  /** World bounds beyond which probes escape to deep space */
  WORLD_BOUND: 1150,
  /** Wormhole transit cooldown to avoid instant re-entry oscillation */
  WORMHOLE_COOLDOWN: 0.22,
  /** Splitter cooldown per prism ID */
  SPLITTER_COOLDOWN: 0.35,
  /** Max simultaneous active probes (guards against infinite splitter loops) */
  MAX_PROBES: 48,
  /** Max split depth per probe */
  MAX_SPLIT_DEPTH: 3,
  /** Launch speed bounds */
  MIN_LAUNCH_SPEED: 80,
  MAX_LAUNCH_SPEED: 520,
  DEFAULT_LAUNCH_SPEED: 260,
};

export const BODY_TYPES = {
  STAR: 'star',
  BLACK_HOLE: 'blackhole',
  REPULSOR: 'repulsor',
  WELL: 'well',
  PLANET: 'planet',
  ASTEROID: 'asteroid',
};

export const SPECTRAL_PALETTES = {
  gold:     { core: [1.0, 0.94, 0.76], mid: [1.0, 0.72, 0.28], glow: [1.0, 0.55, 0.16], hex: '#ffcb6b' },
  blue:     { core: [0.92, 0.97, 1.0], mid: [0.36, 0.76, 1.0], glow: [0.16, 0.48, 1.0], hex: '#5cc8ff' },
  amber:    { core: [1.0, 0.88, 0.70], mid: [0.98, 0.48, 0.20], glow: [0.85, 0.26, 0.08], hex: '#ff7b3b' },
  white:    { core: [1.0, 1.0, 1.0],   mid: [0.82, 0.90, 1.0], glow: [0.55, 0.72, 1.0], hex: '#d8e8ff' },
  crimson:  { core: [1.0, 0.80, 0.72], mid: [0.96, 0.28, 0.34], glow: [0.76, 0.10, 0.22], hex: '#f54a5c' },
  solstice: { core: [1.0, 0.98, 0.88], mid: [0.98, 0.82, 0.42], glow: [0.32, 0.92, 0.78], hex: '#ffe394' },
  mint:     { core: [0.88, 1.0, 0.96], mid: [0.22, 0.96, 0.78], glow: [0.08, 0.72, 0.62], hex: '#38f5c7' },
  sapphire: { core: [0.86, 0.94, 1.0], mid: [0.30, 0.62, 1.0], glow: [0.18, 0.36, 0.92], hex: '#4d9eff' },
  violet:   { core: [0.96, 0.88, 1.0], mid: [0.68, 0.42, 1.0], glow: [0.46, 0.18, 0.88], hex: '#ae6bff' },
};

export const WORMHOLE_COLORS = [
  { hex: '#4cc9ff', rgb: [0.30, 0.79, 1.0] },
  { hex: '#ff6bd6', rgb: [1.0, 0.42, 0.84] },
  { hex: '#ffd166', rgb: [1.0, 0.82, 0.40] },
  { hex: '#4ef5b8', rgb: [0.31, 0.96, 0.72] },
];

/** 4th-order Yoshida symplectic integrator coefficients */
const CBRT2 = Math.cbrt(2);
const W1 = 1 / (2 - CBRT2);
const W0 = -CBRT2 * W1;
export const YOSHIDA = {
  c: [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2],
  d: [W1, W0, W1, 0],
};

export const STORAGE_KEYS = {
  PROGRESS: 'antigravity_solstice_progress_v1',
  SETTINGS: 'antigravity_solstice_settings_v1',
};
