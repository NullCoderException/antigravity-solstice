/**
 * ANTIGRAVITY: SOLSTICE — "COSMIC DRIFT" Endless Procedural Zen Flow Generator (v2.4)
 *
 * Generates mathematically verified, aesthetically balanced psychedelic gravity puzzles
 * on the fly using the real 4th-order Yoshida physics engine.
 *
 * Every generated sector is built "geodesic first":
 *  1. One of 5 cosmic archetypes is chosen from (streak, seed) — retries re-roll the layout but
 *     never switch archetype, so the mix stays balanced (~20% each).
 *  2. A secret solution shot is flown through the real physics. Shots that crash into a body are
 *     rejected rather than truncated.
 *  3. The Beacon is anchored on that genuine curve BEYOND the primary gravity body, in bounds,
 *     and only where the path has really bent (>= 35 degrees of deflection).
 *  4. Three Stardust Motes are placed along the same curve, clear of every body.
 *  5. The finished sector is re-verified: the solution wins with all motes inside the 8 s probe
 *     lifetime, it keeps winning across a human aim-tolerance box, the starting aim does NOT
 *     win, and pointing straight at the beacon does NOT win at any launch speed.
 */

import { BODY_TYPES, PHYSICS } from './constants.js';
import { createWorldFromConfig, predictTrajectory } from './physics.js';

const SCALES = ['solstice', 'winter', 'kepler', 'dorian', 'hirajoshi', 'astral'];
const SPECTRA = ['gold', 'blue', 'magenta', 'cyan', 'violet', 'solstice', 'amber'];

const ADJECTIVES = [
  'Luminous', 'Astral', 'Harmonic', 'Velvet', 'Prismatic', 'Hyperbolic',
  'Solstice', 'Chromatic', 'Radiant', 'Euphoric', 'Nebular', 'Celestial',
];
const NOUNS = [
  'Drift', 'Veil', 'Arc', 'Orrery', 'Choir', 'Echo',
  'Cascade', 'Mirage', 'Mandala', 'Current', 'Sanctuary', 'Horizon',
];

/** The 5 Cosmic Drift archetypes (index === `cfg.drift.archetype`) */
export const DRIFT_ARCHETYPES = [
  'Star + Repulsor',
  'Black Hole',
  'Harmonic Pulsar',
  'Phase Mirror',
  'Twin Star S-Curve',
];

/** Generation contract — shared with the QA solver so both enforce the same numbers */
export const DRIFT_RULES = {
  /** Minimum deflection between the launch heading and the heading on arrival at the beacon */
  MIN_BEND_DEG: 35,
  /** Minimum angle between the solution launch heading and the straight emitter→beacon line */
  MIN_AIM_OFFSET_RAD: 0.3,
  /** Aiming straight at the beacon within this half-width must never win */
  DIRECT_AIM_HALF_WIDTH: 0.06,
  /** Extra beacon radius used while proving that no straight-at-the-beacon shot can win */
  DIRECT_AIM_BEACON_PAD: 30,
  /** Motes keep at least `body.radius + this` from every body */
  MOTE_BODY_CLEARANCE: 30,
  /** Motes keep at least this far from the emitter and the beacon centre */
  MOTE_ANCHOR_CLEARANCE: 64,
  /** The solution must keep winning across +/- these aim offsets (>= 0.02 rad x 10 u/s box) */
  AIM_TOLERANCE_RAD: 0.012,
  SPEED_TOLERANCE: 6,
  /** Launch speed range of every Drift emitter */
  MIN_SPEED: 150,
  MAX_SPEED: 420,
  /** Beacon must sit inside this playfield window and this far from the emitter */
  BOUND_X: 455,
  BOUND_Y: 262,
  MIN_BEACON_DISTANCE: 340,
  BEACON_RADIUS: 29,
  MAX_ATTEMPTS: 120,
  /** Beacon anchors tried along one geodesic before the layout is re-rolled */
  MAX_BEACON_CANDIDATES: 5,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapAngle(a) {
  let r = a % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/** Archetype index for a sector: rotates with the streak, phase-shifted by the seed (uniform mix) */
export function driftArchetypeFor(streak, seed) {
  const phase = Math.floor(mulberry32((seed >>> 0) ^ 0x9e3779b9)() * DRIFT_ARCHETYPES.length);
  const idx = (Math.max(1, Math.floor(streak)) - 1 + phase) % DRIFT_ARCHETYPES.length;
  return (idx + DRIFT_ARCHETYPES.length) % DRIFT_ARCHETYPES.length;
}

/** Launch headings that point straight at the beacon (the "lazy" shots a sector must reject) */
export function driftDirectAims(cfg) {
  const em = cfg.emitters[0];
  const bc = cfg.beacons[0];
  const base = Math.atan2(bc.y - em.y, bc.x - em.x);
  const minS = em.minSpeed ?? PHYSICS.MIN_LAUNCH_SPEED;
  const maxS = em.maxSpeed ?? PHYSICS.MAX_LAUNCH_SPEED;
  const aims = [];
  // Swept a little wider than the rule itself so the edge of the cone is covered too
  const hw = DRIFT_RULES.DIRECT_AIM_HALF_WIDTH * 1.25;
  const N = 6;
  for (let k = -N; k <= N; k++) {
    for (let j = 0; j <= 2 * N; j++) {
      aims.push({ angle: base + (k * hw) / N, speed: minS + ((maxS - minS) * j) / (2 * N) });
    }
    aims.push({ angle: base + (k * hw) / N, speed: em.speed });
  }
  return aims;
}

function fly(cfg, angle, speed, steps = PHYSICS.PREDICT_STEPS, track = false) {
  const world = createWorldFromConfig(cfg);
  world.emitters[0].angle = angle;
  world.emitters[0].speed = speed;
  return predictTrajectory(world, steps, { track });
}

/** Scout flight: the probe's position on every physics step from launch */
function scoutFlight(cfg, angle, speed) {
  return fly(cfg, angle, speed, SCOUT_STEPS, true);
}

const SCOUT_STEPS = 700;

/** Largest distance from (x, y) to the nearest sample of each comparison path */
function spreadAt(x, y, paths) {
  let worst = 0;
  for (let v = 0; v < paths.length; v++) {
    const pts = paths[v];
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - x;
      const dy = pts[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < best) best = d;
    }
    if (best > worst) worst = best;
  }
  return Math.sqrt(worst);
}

/**
 * True when no shot aimed straight at a beacon placed at (x, y) can reach it, at any launch
 * speed. Swept against a swollen beacon so that even a hair-thin win sliver lying between two
 * sampled aims is caught.
 */
function directAimSafe(cfg, x, y) {
  const R = DRIFT_RULES;
  const probe = {
    ...cfg,
    gates: [],
    motes: [],
    beacons: [{ id: 'bc_probe', x, y, radius: R.BEACON_RADIUS + R.DIRECT_AIM_BEACON_PAD }],
  };
  for (const aim of driftDirectAims(probe)) {
    if (fly(probe, aim.angle, aim.speed, 720).hitBeacons.size > 0) return false;
  }
  return true;
}

function clearOfBodies(cfg, x, y, solidPad, softPad) {
  for (const b of cfg.bodies) {
    const pad = b.type === BODY_TYPES.REPULSOR || b.type === BODY_TYPES.WELL ? softPad : solidPad;
    if (Math.hypot(x - b.x, y - b.y) < b.radius + pad) return false;
  }
  return true;
}

function clearOfMirrors(cfg, x, y, pad) {
  for (const m of cfg.mirrors || []) {
    const px = -Math.sin(m.angle);
    const py = Math.cos(m.angle);
    const t = Math.max(-m.halfWidth, Math.min(m.halfWidth, (x - m.x) * px + (y - m.y) * py));
    if (Math.hypot(x - (m.x + px * t), y - (m.y + py * t)) < pad) return false;
  }
  return true;
}

/** Number of constellations in each UTC Daily Constellation Journey */
export const DAILY_STAGES = 3;

/** Canonical UTC date string ("YYYY-MM-DD") for Daily Constellation seeds & persistence */
export function getDailyDateKey(date = new Date()) {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    return date.trim();
  }
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Deterministic 32-bit unsigned seed derived from UTC YYYY-MM-DD (and optional stage 0..2).
 */
export function getDailyDriftSeed(date = new Date(), stageIndex = 0) {
  const dateKey = getDailyDateKey(date);
  const stage = Math.max(0, Math.floor(stageIndex));
  const key = stage === 0
    ? `SOLSTICE_DAILY:${dateKey}`
    : `SOLSTICE_DAILY:${dateKey}:STAGE_${stage}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) || 1;
}

/**
 * Generate one stage (`0..DAILY_STAGES-1`) of the deterministic UTC Daily Constellation Journey.
 */
export function generateDailySector(date = new Date(), stageIndex = 0) {
  const dateKey = getDailyDateKey(date);
  const stage = Math.max(0, Math.min(DAILY_STAGES - 1, Math.floor(stageIndex)));
  const seed = getDailyDriftSeed(dateKey, stage);
  // Streak 1, 3, 5 scales gentle challenge across the 3-constellation daily set
  const streakEquivalent = stage * 2 + 1;
  const cfg = generateDriftSector(streakEquivalent, seed);
  cfg.id = `daily-${dateKey}-${stage + 1}`;
  cfg.code = `DAILY ${stage + 1}/${DAILY_STAGES}`;
  cfg.subtitle = `Daily Constellation · ${dateKey} · Stage ${stage + 1} of ${DAILY_STAGES}`;
  cfg.hint = stage < DAILY_STAGES - 1
    ? `Daily Constellation ${stage + 1}/${DAILY_STAGES} (${dateKey} UTC) — ignite the beacon in as few shots as possible!`
    : `Final Daily Constellation ${DAILY_STAGES}/${DAILY_STAGES} (${dateKey} UTC) — complete today's astral journey!`;
  cfg.daily = {
    dateKey,
    stageIndex: stage,
    totalStages: DAILY_STAGES,
    seed,
  };
  return cfg;
}

/**
 * Construct and mathematically verify a fresh Cosmic Drift sector for `streak` (1-indexed).
 * The returned config carries `drift: { archetype, archetypeName, bendDeg, aimOffsetDeg, solution }`.
 */
export function generateDriftSector(streak = 1, customSeed = null) {
  const baseSeed = customSeed ?? ((Date.now() ^ (streak * 2654435761)) >>> 0);
  const archetype = driftArchetypeFor(streak, baseSeed);

  for (let attempt = 0; attempt < DRIFT_RULES.MAX_ATTEMPTS; attempt++) {
    const rng = mulberry32(baseSeed + attempt * 7919);
    const cfg = tryBuildSector(streak, archetype, rng);
    if (cfg) {
      cfg.drift.attempts = attempt + 1;
      return cfg;
    }
  }
  return driftFallbackSector(streak, archetype);
}

function tryBuildSector(streak, archetype, rng, allowGate = true) {
  const R = DRIFT_RULES;
  const cfg = buildCandidate(streak, archetype, rng);
  const solAngle = cfg._solAngle;
  const solSpeed = Math.round(cfg._solSpeed);
  delete cfg._solAngle;
  delete cfg._solSpeed;
  const em = cfg.emitters[0];
  em.minSpeed = R.MIN_SPEED;
  em.maxSpeed = R.MAX_SPEED;

  // Step 1: fly the secret solution through the empty sector and harvest its real geodesic
  const scout = scoutFlight(cfg, solAngle, solSpeed);
  if (scout.impacts.length > 0) return null; // crash-truncated path: never anchor a beacon on it
  const pts = scout.track;
  if (pts.length < 150) return null;

  // Step 2: the same shot flown at the 4 corners of the human tolerance box
  const corners = [];
  for (const da of [-1, 1]) {
    for (const ds of [-1, 1]) {
      const p = scoutFlight(cfg, solAngle + da * R.AIM_TOLERANCE_RAD * 1.25, solSpeed + ds * R.SPEED_TOLERANCE * 1.25);
      corners.push(p.track.filter((_, i) => i % 2 === 0));
    }
  }

  // Step 3: anchor the Beacon as far along the curve as it stays in bounds, bent and repeatable
  const primary = cfg.bodies[0];
  const launchDir = { x: Math.cos(solAngle), y: Math.sin(solAngle) };
  let beaconIdx = -1;
  let bendDeg = 0;
  let lastTested = Infinity;
  let tested = 0;
  for (let i = pts.length - 8; i >= 100 && tested < R.MAX_BEACON_CANDIDATES; i -= 4) {
    const pt = pts[i];
    if (Math.abs(pt.x) > R.BOUND_X || Math.abs(pt.y) > R.BOUND_Y) continue;
    if (Math.hypot(pt.x - em.x, pt.y - em.y) < R.MIN_BEACON_DISTANCE) continue;
    // Beyond the primary body as seen from the emitter
    if ((pt.x - primary.x) * (em.x - primary.x) + (pt.y - primary.y) * (em.y - primary.y) >= 0) continue;
    if (!clearOfBodies(cfg, pt.x, pt.y, 62, 62) || !clearOfMirrors(cfg, pt.x, pt.y, 56)) continue;
    const a = pts[i - 6];
    const b = pts[i + 6];
    const heading = Math.atan2(b.y - a.y, b.x - a.x);
    const bend = Math.abs(wrapAngle(heading - solAngle)) * (180 / Math.PI);
    if (bend < R.MIN_BEND_DEG + 3) continue;
    const toBeacon = Math.atan2(pt.y - em.y, pt.x - em.x);
    if (Math.abs(wrapAngle(toBeacon - solAngle)) < R.MIN_AIM_OFFSET_RAD) continue;
    // The straight emitter→beacon line must not also be the launch line seen backwards
    if ((pt.x - em.x) * launchDir.x + (pt.y - em.y) * launchDir.y <= 0) continue;
    if (spreadAt(pt.x, pt.y, corners) > 19) continue;
    // Lazy-shot guard (the expensive test, so candidates are sampled well apart along the curve)
    if (lastTested - i < 40) continue;
    lastTested = i;
    tested++;
    if (!directAimSafe(cfg, Math.round(pt.x), Math.round(pt.y))) continue;
    beaconIdx = i;
    bendDeg = bend;
    break;
  }
  if (beaconIdx < 0) return null;

  const beaconPt = pts[beaconIdx];
  const beacon = { id: 'bc_drift', x: Math.round(beaconPt.x), y: Math.round(beaconPt.y), radius: R.BEACON_RADIUS };
  cfg.beacons = [beacon];

  // Step 4: three Stardust Motes along the same geodesic, clear of every body and anchor
  const motes = [];
  const moteOk = (pt) => {
    if (Math.abs(pt.x) > R.BOUND_X + 15 || Math.abs(pt.y) > R.BOUND_Y + 15) return false;
    if (!clearOfBodies(cfg, pt.x, pt.y, R.MOTE_BODY_CLEARANCE + 6, R.MOTE_BODY_CLEARANCE + 6)) return false;
    if (!clearOfMirrors(cfg, pt.x, pt.y, 30)) return false;
    if (Math.hypot(pt.x - em.x, pt.y - em.y) < R.MOTE_ANCHOR_CLEARANCE + 2) return false;
    if (Math.hypot(pt.x - beacon.x, pt.y - beacon.y) < R.MOTE_ANCHOR_CLEARANCE + 2) return false;
    for (const m of motes) {
      if (Math.hypot(pt.x - m.x, pt.y - m.y) < 70) return false;
    }
    return spreadAt(pt.x, pt.y, corners) <= 12;
  };
  for (const frac of [0.24, 0.5, 0.76]) {
    const target = Math.floor(beaconIdx * frac);
    let found = null;
    for (let off = 0; off <= 90 && !found; off += 3) {
      for (const idx of off === 0 ? [target] : [target - off, target + off]) {
        if (idx < 12 || idx > beaconIdx - 12) continue;
        if (moteOk(pts[idx])) {
          found = pts[idx];
          break;
        }
      }
    }
    if (!found) return null;
    motes.push({ id: `dm_${motes.length}`, x: Math.round(found.x), y: Math.round(found.y) });
  }
  cfg.motes = motes;

  // Optional Harmonic Gate across the curve on higher streaks
  if (allowGate && streak >= 3 && archetype !== 3 && rng() > 0.45) {
    const gIdx = Math.floor(beaconIdx * 0.62);
    const pPrev = pts[Math.max(0, gIdx - 5)];
    const pMid = pts[gIdx];
    const pNext = pts[Math.min(pts.length - 1, gIdx + 5)];
    cfg.gates = [{
      id: 'dg_1',
      x: Math.round(pMid.x),
      y: Math.round(pMid.y),
      angle: Number(Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x).toFixed(2)),
      halfWidth: 54,
      required: true,
      noteIndex: streak % 8,
    }];
  }

  // Step 5: offset the starting aim so the player genuinely sculpts (it must never auto-win)
  const offsetSign = rng() > 0.5 ? 1 : -1;
  const angleOffset = 0.18 + rng() * 0.22;
  const speedOffset = (rng() - 0.5) * 70;
  em.speed = Math.round(Math.max(R.MIN_SPEED + 10, Math.min(R.MAX_SPEED - 10, solSpeed + speedOffset)));
  em.angle = Number((solAngle + offsetSign * angleOffset).toFixed(3));
  if (fly(cfg, em.angle, em.speed).willWin) {
    em.angle = Number((solAngle - offsetSign * angleOffset).toFixed(3));
    if (fly(cfg, em.angle, em.speed).willWin) return null;
  }

  // Step 6: verify the finished sector end to end
  const sol = fly(cfg, solAngle, solSpeed);
  if (!sol.willWin || sol.hitMotes.size < 3) return null;
  for (const da of [-1, 1]) {
    for (const ds of [-1, 1]) {
      if (!fly(cfg, solAngle + da * R.AIM_TOLERANCE_RAD, solSpeed + ds * R.SPEED_TOLERANCE).willWin) return null;
    }
  }
  const toBeacon = Math.atan2(beacon.y - em.y, beacon.x - em.x);
  cfg.drift = {
    archetype,
    archetypeName: DRIFT_ARCHETYPES[archetype],
    bendDeg: Number(bendDeg.toFixed(1)),
    aimOffsetDeg: Number((Math.abs(wrapAngle(toBeacon - solAngle)) * (180 / Math.PI)).toFixed(1)),
    solution: { angle: Number(solAngle.toFixed(4)), speed: solSpeed },
    attempts: 1,
  };
  return cfg;
}

/**
 * Last resort if every seeded attempt is rejected (never reached across the 500-seed QA sweep).
 * Each archetype has a fixed layout seed that is known to build a fully verified sector; the QA
 * solver re-proves all five on every run.
 */
export const DRIFT_FALLBACK_SEEDS = [118, 101, 104, 108, 104];

export function driftFallbackSector(streak, archetype) {
  const cfg = tryBuildSector(streak, archetype, mulberry32(DRIFT_FALLBACK_SEEDS[archetype]), false);
  if (!cfg) throw new Error(`Cosmic Drift fallback for archetype ${archetype} failed verification`);
  cfg.drift.attempts = DRIFT_RULES.MAX_ATTEMPTS;
  cfg.drift.fallback = true;
  return cfg;
}

function buildCandidate(streak, archetype, rng) {
  const adj = ADJECTIVES[Math.floor(rng() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(rng() * NOUNS.length)];
  const scale = SCALES[streak % SCALES.length];
  const flipY = rng() > 0.5 ? 1 : -1;

  const base = {
    id: `drift-${streak}-${Math.floor(rng() * 9999)}`,
    code: `DRIFT-${String(streak).padStart(2, '0')}`,
    title: `${adj} ${noun}`,
    subtitle: `Cosmic Drift · Streak ${streak}`,
    hint: 'Bend starlight into the Solstice Beacon — the cosmos glides seamlessly into the next constellation upon ignition.',
    mode: 'drift',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: scale,
    viewRadius: 610,
    bodies: [],
    mirrors: [],
    gates: [],
    emitters: [],
    beacons: [],
    motes: [],
  };

  // Archetype 0: Classic Slingshot + Antigravity Counterpoint
  if (archetype === 0) {
    const emY = flipY * (75 + rng() * 85);
    base.emitters = [{ id: 'em1', x: -425, y: Math.round(emY), angle: 0, speed: 260 }];
    base.bodies = [
      {
        id: 'b1',
        type: BODY_TYPES.STAR,
        x: Math.round(-45 + rng() * 95),
        y: Math.round(flipY * (10 + rng() * 45)),
        mass: Number((1.9 + rng() * 1.1).toFixed(2)),
        radius: 36,
        spectral: SPECTRA[Math.floor(rng() * SPECTRA.length)],
      },
      {
        id: 'b2',
        type: BODY_TYPES.REPULSOR,
        x: Math.round(145 + rng() * 85),
        y: Math.round(-flipY * (120 + rng() * 55)),
        mass: Number((-1.8 - rng() * 1.4).toFixed(2)),
        radius: 24,
        spectral: 'mint',
      },
    ];
    base._solAngle = -flipY * (0.36 + rng() * 0.3);
    base._solSpeed = 240 + rng() * 80;
    return base;
  }

  // Archetype 1: Relativistic Black Hole Hairpin / Slingshot
  if (archetype === 1) {
    const emY = flipY * (110 + rng() * 55);
    base.emitters = [{ id: 'em1', x: -395, y: Math.round(emY), angle: 0, speed: 265 }];
    base.bodies = [
      {
        id: 'bh1',
        type: BODY_TYPES.BLACK_HOLE,
        x: Math.round(65 + rng() * 75),
        y: Math.round(-flipY * (5 + rng() * 35)),
        mass: Number((4.2 + rng() * 1.8).toFixed(2)),
        radius: 33,
        spectral: rng() > 0.5 ? 'amber' : 'violet',
      },
      {
        id: 'a1',
        type: BODY_TYPES.ASTEROID,
        x: -165,
        y: Math.round(-flipY * 20),
        mass: 0,
        radius: 38,
      },
    ];
    base._solAngle = flipY * (0.05 + rng() * 0.45);
    base._solSpeed = 250 + rng() * 120;
    return base;
  }

  // Archetype 2: Breathing Harmonic Pulsar Wave
  if (archetype === 2) {
    const emY = flipY * (95 + rng() * 65);
    base.emitters = [{ id: 'em1', x: -430, y: Math.round(emY), angle: 0, speed: 270 }];
    base.bodies = [
      {
        id: 'pul1',
        type: BODY_TYPES.PULSAR,
        x: Math.round(-25 + rng() * 65),
        y: Math.round(flipY * 15),
        mass: Number((2.8 + rng() * 1.1).toFixed(2)),
        pulseAmp: 0.45,
        pulseFreq: 2.2,
        pulsePhase: Number((rng() * Math.PI).toFixed(2)),
        radius: 32,
        spectral: 'pulsar',
      },
      {
        id: 'p2',
        type: BODY_TYPES.STAR,
        x: Math.round(215 + rng() * 55),
        y: Math.round(-flipY * (150 + rng() * 45)),
        mass: Number((1.2 + rng() * 0.8).toFixed(2)),
        radius: 28,
        spectral: 'cyan',
      },
    ];
    base._solAngle = -flipY * (0.36 + rng() * 0.3);
    base._solSpeed = 245 + rng() * 80;
    return base;
  }

  // Archetype 3: Phase Mirror Ricochet — an asteroid wall hides the far side of the sector,
  // so the only way through is to bank the probe off the resonant mirror and over the wall
  if (archetype === 3) {
    const emY = flipY * 120;
    const wallX = Math.round(-5 + rng() * 30);
    base.emitters = [{ id: 'em1', x: -420, y: emY, angle: 0, speed: 295 }];
    base.bodies = [
      {
        id: 's1',
        type: BODY_TYPES.STAR,
        x: Math.round(170 + rng() * 50),
        y: Math.round(flipY * (150 + rng() * 35)),
        mass: Number((1.2 + rng() * 0.8).toFixed(2)),
        radius: 30,
        spectral: 'magenta',
      },
    ];
    for (let k = 0; k < 5; k++) {
      base.bodies.push({
        id: `a${k + 1}`,
        type: BODY_TYPES.ASTEROID,
        x: wallX,
        y: flipY * (-10 + k * 90),
        mass: 0,
        radius: 46,
      });
    }
    base.mirrors = [
      {
        id: 'dmir1',
        x: Math.round(-25 + rng() * 50),
        y: -flipY * 150,
        angle: flipY > 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
        halfWidth: 130,
        required: true,
        noteIndex: 5,
      },
    ];
    base._solAngle = -flipY * (0.5 + rng() * 0.12);
    base._solSpeed = 285 + rng() * 75;
    return base;
  }

  // Archetype 4: Twin Star S-Curve Corridor
  const emY = flipY * (105 + rng() * 40);
  base.emitters = [{ id: 'em1', x: -430, y: Math.round(emY), angle: 0, speed: 270 }];
  base.bodies = [
    {
      id: 's1',
      type: BODY_TYPES.STAR,
      x: Math.round(-150 + rng() * 40),
      y: Math.round(-flipY * (55 + rng() * 40)),
      mass: Number((2.1 + rng() * 0.9).toFixed(2)),
      radius: 32,
      spectral: 'blue',
    },
    {
      id: 's2',
      type: BODY_TYPES.STAR,
      x: Math.round(115 + rng() * 50),
      y: Math.round(flipY * (70 + rng() * 45)),
      mass: Number((2.1 + rng() * 0.9).toFixed(2)),
      radius: 32,
      spectral: 'gold',
    },
  ];
  base._solAngle = -flipY * (0.1 + rng() * 0.45);
  base._solSpeed = 250 + rng() * 90;
  return base;
}
