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
  /** Max seconds between harmonic flow events before combo chain resets */
  FLOW_COMBO_WINDOW: 1.8,
  /** Max miss distance (world units outside beacon capture radius) to show near-miss marker */
  NEAR_MISS_MAX_DIST: 180,
};

/** Trajectory preview & Stargazer horizon constants shared by OverlayRenderer & Harmonic Focus */
export const PREVIEW = {
  FULL_UNTIL: 0.5,
  TAIL_ALPHA: 0.22,
  CHUNK: 12,
  STARGAZER_LEN: 600,
  STARGAZER_FADE: 150,
};

/** Continuous Harmonic Focus distance curves (world units, strictly anti-spoiler) */
export const HARMONIC_FOCUS = {
  MOTE_ALIGNED_DIST: 22,
  MOTE_OUTER_DIST: 95,
  MECHANIC_ALIGNED_DIST: 20,
  MECHANIC_OUTER_DIST: 90,
  BEACON_MIN_PLATEAU_DIST: 36,
  BEACON_RADIUS_PAD: 10,
  BEACON_OUTER_DIST: 165,
  ALIGNED_THRESHOLD: 0.85,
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
  DAILY: 'antigravity_solstice_daily_v1',
};

export const ACT_CLEAR_REQUIREMENT = 4;

/**
 * Normalize or migrate a single sector progress entry (cleanly migrates legacy `{ stars, rank }`
 * entries where `stars >= 1` -> `ignite: true` and `stars >= 3` -> `stardust: true`).
 */
export function normalizeSectorProgress(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      ignite: false,
      stardust: false,
      precision: false,
      stargazer: false,
      resonance: false,
      bestTime: null,
      bestShots: null,
      stars: 0,
    };
  }
  const hasMedals =
    typeof raw.ignite === 'boolean' ||
    typeof raw.stardust === 'boolean' ||
    typeof raw.precision === 'boolean';
  const legacyStars = Number(raw.stars) || 0;

  const ignite = hasMedals ? Boolean(raw.ignite) : legacyStars >= 1;
  const stardust = hasMedals ? Boolean(raw.stardust) : legacyStars >= 3;
  const precision = hasMedals ? Boolean(raw.precision) : false;
  const stargazer = Boolean(raw.stargazer);
  const resonance = Boolean(raw.resonance);
  const bestTime =
    typeof raw.bestTime === 'number' && Number.isFinite(raw.bestTime) && raw.bestTime > 0
      ? Number(raw.bestTime.toFixed(2))
      : null;
  const bestShots =
    typeof raw.bestShots === 'number' && Number.isFinite(raw.bestShots) && raw.bestShots > 0
      ? Math.round(raw.bestShots)
      : null;
  const stars = (ignite ? 1 : 0) + (stardust ? 1 : 0) + (precision ? 1 : 0);

  return {
    ignite,
    stardust,
    precision,
    stargazer,
    resonance,
    bestTime,
    bestShots,
    stars,
  };
}

/** Migrate an entire `STORAGE_KEYS.PROGRESS` dictionary in-place-safe fashion */
export function migrateProgressMap(rawMap) {
  const progress = {};
  let migrated = false;
  if (!rawMap || typeof rawMap !== 'object') return { progress, migrated };

  for (const [sectorId, entry] of Object.entries(rawMap)) {
    if (!entry || typeof entry !== 'object') continue;
    if (
      'rank' in entry ||
      typeof entry.ignite !== 'boolean' ||
      typeof entry.stardust !== 'boolean' ||
      typeof entry.precision !== 'boolean'
    ) {
      migrated = true;
    }
    progress[sectorId] = normalizeSectorProgress(entry);
  }
  return { progress, migrated };
}

/** Evaluate medals & optional badges earned on a single clearing flight */
export function evaluateFlightMedals(world, settings = {}) {
  const totalMotes = world.motes?.length || 0;
  const collectedMotes = (world.motes || []).filter(m => m.collected).length;
  const shots = Math.max(1, Math.round(world.shotsFired || 1));
  const placedNodes = world.placedNodes || 0;
  const parNodes = world.parNodes ?? 0;
  const parShots = world.parShots ?? 3;

  const ignite = true;
  const stardust = totalMotes === 0 || collectedMotes >= totalMotes;
  const precision = placedNodes <= parNodes && shots <= parShots;
  const stargazer = Boolean(settings?.stargazer);
  const resonance = Boolean(ignite && stardust && precision);
  const flightTime = Number(Math.max(0.01, world.simTime || 0).toFixed(2));
  const stars = (ignite ? 1 : 0) + (stardust ? 1 : 0) + (precision ? 1 : 0);

  return {
    ignite,
    stardust,
    precision,
    stargazer,
    resonance,
    stars,
    shots,
    parShots,
    placedNodes,
    parNodes,
    collectedMotes,
    totalMotes,
    flightTime,
  };
}

/** Merge a clearing flight's medals into persistent sector progress */
export function mergeSectorProgress(prevEntry, flight) {
  const prev = normalizeSectorProgress(prevEntry);
  const isNewBestTime = prev.bestTime !== null && flight.flightTime < prev.bestTime;
  const bestTime = prev.bestTime === null ? flight.flightTime : Math.min(prev.bestTime, flight.flightTime);
  const bestShots = prev.bestShots === null ? flight.shots : Math.min(prev.bestShots, flight.shots);

  const ignite = prev.ignite || flight.ignite;
  const stardust = prev.stardust || flight.stardust;
  const precision = prev.precision || flight.precision;
  const stargazer = prev.stargazer || flight.stargazer;
  const resonance = prev.resonance || flight.resonance;
  const stars = (ignite ? 1 : 0) + (stardust ? 1 : 0) + (precision ? 1 : 0);

  const record = {
    ignite,
    stardust,
    precision,
    stargazer,
    resonance,
    bestTime,
    bestShots,
    stars,
  };

  return {
    record,
    flight,
    isNewBestTime,
    newlyEarned: {
      ignite: !prev.ignite && ignite,
      stardust: !prev.stardust && stardust,
      precision: !prev.precision && precision,
      stargazer: !prev.stargazer && stargazer,
      resonance: !prev.resonance && resonance,
    },
  };
}

/** Compute Act I–III clear counts and soft-gated unlock status */
export function getActUnlockState(progressMap = {}, unlockAll = false, levels = null) {
  const clearedByAct = { 1: 0, 2: 0, 3: 0 };
  const totalByAct = { 1: 0, 2: 0, 3: 0 };
  const isCleared = (entry) => Boolean(entry?.ignite) || (Number(entry?.stars) || 0) >= 1;

  if (Array.isArray(levels) && levels.length > 0) {
    for (const lvl of levels) {
      const act = lvl.act || 1;
      totalByAct[act] = (totalByAct[act] || 0) + 1;
      if (isCleared(progressMap?.[lvl.id])) {
        clearedByAct[act] = (clearedByAct[act] || 0) + 1;
      }
    }
  } else {
    for (let i = 1; i <= 18; i++) {
      const act = i <= 6 ? 1 : (i <= 12 ? 2 : 3);
      const id = `sol-${String(i).padStart(2, '0')}`;
      totalByAct[act] += 1;
      if (isCleared(progressMap?.[id])) {
        clearedByAct[act] += 1;
      }
    }
  }

  const req = ACT_CLEAR_REQUIREMENT;
  const act2Unlocked = Boolean(unlockAll) || clearedByAct[1] >= req;
  const act3Unlocked = Boolean(unlockAll) || (act2Unlocked && clearedByAct[2] >= req);

  return {
    unlockAll: Boolean(unlockAll),
    requirement: req,
    clearedByAct,
    totalByAct,
    acts: {
      1: {
        unlocked: true,
        cleared: clearedByAct[1],
        total: totalByAct[1],
        lockText: '',
      },
      2: {
        unlocked: act2Unlocked,
        cleared: clearedByAct[2],
        total: totalByAct[2],
        prevCleared: clearedByAct[1],
        prevTotal: totalByAct[1],
        lockText: act2Unlocked ? '' : `Clear ${req}/${totalByAct[1]} in Act I to unlock Act II`,
      },
      3: {
        unlocked: act3Unlocked,
        cleared: clearedByAct[3],
        total: totalByAct[3],
        prevCleared: clearedByAct[2],
        prevTotal: totalByAct[2],
        lockText: act3Unlocked ? '' : `Clear ${req}/${totalByAct[2]} in Act II to unlock Act III`,
      },
    },
  };
}

/** Check whether a campaign sector (by index 0..17 or level object) is unlocked */
export function isSectorUnlocked(levelOrIndex, progressMap = {}, unlockAll = false, levels = null) {
  let act = 1;
  if (typeof levelOrIndex === 'number') {
    if (Array.isArray(levels) && levels[levelOrIndex]) {
      act = levels[levelOrIndex].act || (Math.floor(levelOrIndex / 6) + 1);
    } else {
      act = Math.min(3, Math.max(1, Math.floor(levelOrIndex / 6) + 1));
    }
  } else if (levelOrIndex && typeof levelOrIndex === 'object') {
    act = levelOrIndex.act || 1;
  }
  const state = getActUnlockState(progressMap, unlockAll, levels);
  return Boolean(state.acts[act]?.unlocked);
}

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

/** Aim handle vector in zoom-independent px: the anchor for relative drag-anywhere aiming */
export function getAimHandleAnchor(emitter, zoom) {
  const len = getAimHandleLengthPx(emitter, zoom) / getAimHandleZoomScale(zoom);
  return { x: Math.cos(emitter.angle) * len, y: Math.sin(emitter.angle) * len };
}

/**
 * World position of an invisible aim handle that was at `anchor` when the drag began and has since
 * moved by (dxPx, dyPx) on screen. A zero delta round-trips to the emitter's exact angle & speed.
 */
export function getRelativeAimPoint(emitter, anchor, dxPx, dyPx, zoom) {
  const scale = getAimHandleZoomScale(zoom);
  return {
    x: emitter.x + (anchor.x * scale + dxPx) / zoom,
    y: emitter.y + (anchor.y * scale + dyPx) / zoom,
  };
}

/** Launch angle as shown to the player: counter-clockwise degrees within -180..180 */
export function getAimAngleDeg(angle) {
  return (-Math.atan2(Math.sin(angle), Math.cos(angle)) * 180) / Math.PI;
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
