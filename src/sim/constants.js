/**
 * Core physical constants, visual themes, palettes, and type definitions for ANTIGRAVITY: SOLSTICE.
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
  /** Max probe flight duration before auto-fade (seconds; 960 steps at 120 Hz) */
  MAX_PROBE_LIFETIME: 8.0,
  /** Max total simulation steps for predictive trajectory lookahead (matches MAX_PROBE_LIFETIME) */
  PREDICT_STEPS: 960,
  /** World bounds beyond which probes escape to deep space */
  WORLD_BOUND: 1220,
  /** Wormhole transit cooldown to avoid instant re-entry oscillation */
  WORMHOLE_COOLDOWN: 0.22,
  /** Splitter cooldown per prism ID */
  SPLITTER_COOLDOWN: 0.35,
  /** Mirror reflection cooldown per mirror ID */
  MIRROR_COOLDOWN: 0.08,
  /** Max simultaneous active probes (guards against infinite splitter loops) */
  MAX_PROBES: 56,
  /** Max split depth per probe */
  MAX_SPLIT_DEPTH: 3,
  /** Launch speed bounds */
  MIN_LAUNCH_SPEED: 80,
  MAX_LAUNCH_SPEED: 540,
  DEFAULT_LAUNCH_SPEED: 260,
};

export const BODY_TYPES = {
  STAR: 'star',
  BLACK_HOLE: 'blackhole',
  REPULSOR: 'repulsor',
  WELL: 'well',
  PLANET: 'planet',
  ASTEROID: 'asteroid',
  PULSAR: 'pulsar',
};

export const SPECTRAL_PALETTES = {
  gold:     { core: [1.0, 0.96, 0.80], mid: [1.0, 0.72, 0.24], glow: [1.0, 0.48, 0.12], hex: '#ffcb6b' },
  blue:     { core: [0.92, 0.98, 1.0], mid: [0.30, 0.78, 1.0], glow: [0.12, 0.44, 1.0], hex: '#5cc8ff' },
  amber:    { core: [1.0, 0.90, 0.72], mid: [1.0, 0.46, 0.16], glow: [0.88, 0.22, 0.06], hex: '#ff7b3b' },
  white:    { core: [1.0, 1.0, 1.0],   mid: [0.82, 0.90, 1.0], glow: [0.50, 0.70, 1.0], hex: '#d8e8ff' },
  crimson:  { core: [1.0, 0.82, 0.76], mid: [1.0, 0.24, 0.40], glow: [0.82, 0.08, 0.26], hex: '#f54a5c' },
  solstice: { core: [1.0, 0.99, 0.90], mid: [1.0, 0.82, 0.38], glow: [0.24, 0.96, 0.80], hex: '#ffe394' },
  mint:     { core: [0.90, 1.0, 0.96], mid: [0.18, 0.98, 0.78], glow: [0.06, 0.74, 0.62], hex: '#38f5c7' },
  sapphire: { core: [0.88, 0.95, 1.0], mid: [0.30, 0.60, 1.0], glow: [0.18, 0.34, 0.96], hex: '#4d9eff' },
  violet:   { core: [0.98, 0.88, 1.0], mid: [0.72, 0.36, 1.0], glow: [0.50, 0.14, 0.92], hex: '#b66bff' },
  magenta:  { core: [1.0, 0.88, 0.98], mid: [1.0, 0.28, 0.78], glow: [0.76, 0.10, 0.66], hex: '#ff52c8' },
  pulsar:   { core: [0.98, 0.94, 1.0], mid: [0.88, 0.34, 1.0], glow: [0.24, 0.88, 1.0], hex: '#e26bff' },
  cyan:     { core: [0.92, 1.0, 1.0],  mid: [0.24, 0.94, 1.0], glow: [0.08, 0.62, 0.96], hex: '#42f0ff' },
};

export const WORMHOLE_COLORS = [
  { hex: '#4cc9ff', rgb: [0.28, 0.82, 1.0] },
  { hex: '#ff5cd6', rgb: [1.0, 0.36, 0.84] },
  { hex: '#ffd166', rgb: [1.0, 0.82, 0.38] },
  { hex: '#3ef5b8', rgb: [0.24, 0.96, 0.72] },
];

/** Switchable psychedelic cosmic atmosphere themes */
export const VISUAL_THEMES = {
  hypernova: {
    name: 'Hypernova Psychedelia',
    bg: [0.012, 0.010, 0.032],
    nebA: [0.09, 0.028, 0.18],   // deep ultraviolet indigo
    nebB: [0.02, 0.13, 0.17],    // electric aurora teal
    nebC: [0.19, 0.04, 0.14],    // hypernova magenta-rose
    gridPos: [0.46, 0.64, 1.0],
    gridNeg: [0.16, 1.0, 0.78],
  },
  solstice: {
    name: 'Solstice Observatory',
    bg: [0.010, 0.016, 0.034],
    nebA: [0.022, 0.052, 0.125], // deep cosmic sapphire
    nebB: [0.018, 0.115, 0.135], // winter solstice aurora
    nebC: [0.14, 0.082, 0.032],  // warm golden dust
    gridPos: [0.54, 0.72, 1.0],
    gridNeg: [0.18, 0.98, 0.78],
  },
  abyss: {
    name: 'Bioluminescent Abyss',
    bg: [0.005, 0.018, 0.028],
    nebA: [0.012, 0.075, 0.115], // oceanic cyan
    nebB: [0.018, 0.165, 0.130], // bioluminescent emerald
    nebC: [0.055, 0.035, 0.165], // abyssal violet
    gridPos: [0.28, 0.82, 1.0],
    gridNeg: [0.24, 1.0, 0.68],
  },
  cathedral: {
    name: 'Astral Cathedral',
    bg: [0.018, 0.010, 0.026],
    nebA: [0.115, 0.035, 0.135], // royal amethyst
    nebB: [0.175, 0.075, 0.055], // rose-gold solar flare
    nebC: [0.045, 0.095, 0.165], // opal starlight
    gridPos: [0.96, 0.68, 0.48],
    gridNeg: [0.42, 0.94, 0.96],
  },
};

/** 4th-order Yoshida symplectic integrator coefficients */
const CBRT2 = Math.cbrt(2);
const W1 = 1 / (2 - CBRT2);
const W0 = -CBRT2 * W1;
export const YOSHIDA = {
  c: [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2],
  d: [W1, W0, W1, 0],
};

export const STORAGE_KEYS = {
  PROGRESS: 'antigravity_solstice_progress_v2',
  SETTINGS: 'antigravity_solstice_settings_v2',
  DRIFT_V1: 'antigravity_solstice_drift_v1',
  DRIFT: 'antigravity_solstice_drift_v2',
};

/** Unified Aim Handle geometry shared by OverlayRenderer, hit-testing & drag inverse */
export const AIM_HANDLE = {
  MIN_LEN: 48,
  SPAN_LEN: 72,
  MIN_ZOOM_SCALE: 0.7,
  MAX_ZOOM_SCALE: 1.2,
};

export function getAimHandleZoomScale(zoom) {
  return Math.min(AIM_HANDLE.MAX_ZOOM_SCALE, Math.max(AIM_HANDLE.MIN_ZOOM_SCALE, zoom));
}

export function getAimHandleLengthPx(emitter, zoom) {
  const minS = emitter.minSpeed ?? PHYSICS.MIN_LAUNCH_SPEED;
  const maxS = emitter.maxSpeed ?? PHYSICS.MAX_LAUNCH_SPEED;
  const span = Math.max(1e-6, maxS - minS);
  const speedNorm = Math.max(0, Math.min(1, (emitter.speed - minS) / span));
  return (AIM_HANDLE.MIN_LEN + speedNorm * AIM_HANDLE.SPAN_LEN) * getAimHandleZoomScale(zoom);
}

export function getAimHandleScreenPos(emitter, emitterScreenPos, zoom) {
  const len = getAimHandleLengthPx(emitter, zoom);
  return {
    x: emitterScreenPos.x + Math.cos(emitter.angle) * len,
    y: emitterScreenPos.y + Math.sin(emitter.angle) * len,
    len,
  };
}

/** Exact inverse of getAimHandleScreenPos: maps a world cursor position to emitter { angle, speed } */
export function solveAimFromWorldPoint(emitter, wx, wy, zoom) {
  const dxPx = (wx - emitter.x) * zoom;
  const dyPx = (wy - emitter.y) * zoom;
  const distPx = Math.hypot(dxPx, dyPx);
  if (distPx <= 6) return null;
  const scale = getAimHandleZoomScale(zoom);
  const minS = emitter.minSpeed ?? PHYSICS.MIN_LAUNCH_SPEED;
  const maxS = emitter.maxSpeed ?? PHYSICS.MAX_LAUNCH_SPEED;
  const norm = Math.max(0, Math.min(1, (distPx / scale - AIM_HANDLE.MIN_LEN) / AIM_HANDLE.SPAN_LEN));
  return {
    angle: Math.atan2(dyPx, dxPx),
    speed: minS + norm * (maxS - minS),
  };
}

/** Mass-ring knob geometry shared by OverlayRenderer & InputController */
export const MASS_RING = {
  START: -Math.PI * 0.5,
  SWEEP: Math.PI * 1.7,
  /** Radial pull (px) that spans the full mass range */
  RADIAL_SPAN_PX: 150,
};

/** Tunable |mass| range of a body. Sandbox bodies may exceed their campaign limits. */
export function getMassBounds(body, isSandbox = false) {
  const m = Math.abs(body.mass);
  if (isSandbox) return { lo: m < 0.4 ? 0.02 : 0.4, hi: Math.max(8.5, m) };
  const a = Math.abs(body.minMass ?? 0.4);
  const b = Math.abs(body.maxMass ?? 4.8);
  return { lo: Math.min(a, b), hi: Math.max(a, b) };
}

export function hasMassRing(body) {
  return Boolean(body.movable) && body.mass !== 0 &&
    (body.type === BODY_TYPES.WELL || body.type === BODY_TYPES.REPULSOR);
}

export function getMassRingRadiusPx(body, zoom) {
  return Math.max(body.radius * zoom + 10, 26) + 6;
}

/** Knob offset (px) from the body centre, plus its angle and the normalized mass */
export function getMassKnob(body, zoom, isSandbox) {
  const { lo, hi } = getMassBounds(body, isSandbox);
  const norm = Math.max(0, Math.min(1, (Math.abs(body.mass) - lo) / Math.max(1e-6, hi - lo)));
  const angle = MASS_RING.START + norm * MASS_RING.SWEEP;
  const r = getMassRingRadiusPx(body, zoom);
  return { dx: Math.cos(angle) * r, dy: Math.sin(angle) * r, angle, norm, r };
}
