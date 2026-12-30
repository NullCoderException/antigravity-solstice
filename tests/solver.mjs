/**
 * ANTIGRAVITY: SOLSTICE — Solver v2 & QA Gate
 *
 * Proves, with the real physics engine, that:
 *  - every campaign sector has a comfortable 3-mote solution that uses its signature mechanic,
 *    that its starting aim does not win, and that no aim-only shot can skip the mechanic;
 *  - every sector with moving bodies stays collision-free and in view for 18 s;
 *  - the Cosmic Drift generator yields solvable, curved, non-trivial sectors across 500 seeds.
 *
 * `runAllChecks()` returns `{ ok, failures, ... }`. Run from Node this file exits with code 1
 * when anything fails.
 */

import { PHYSICS, BODY_TYPES } from '../src/sim/constants.js';
import { createWorldFromConfig, predictTrajectory, stepWorld, stepDynamicBodies } from '../src/sim/physics.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, encodeLevelCode, decodeLevelCode } from '../src/sim/levels.js';
import {
  generateDriftSector,
  driftFallbackSector,
  DRIFT_ARCHETYPES,
  DRIFT_RULES,
} from '../src/sim/driftGenerator.js';
import { validateNodePlacement } from '../src/ui/inputController.js';

/** Thresholds the gate enforces */
export const QA = {
  /** Half-extents of the tolerance box every reference solution must survive with 3 motes */
  TOL_ANGLE: 0.01,
  TOL_SPEED: 5,
  /** Placed / moved nodes must tolerate this many world units of sloppiness in any direction */
  TOL_NODE: 6,
  /** Minimum measured full width of the 3-mote win window through the reference solution */
  MIN_ANGLE_WIDTH: 0.02,
  MIN_SPEED_WIDTH: 10,
  /** Aim-only bypass sweep resolution (full circle x full launch speed range) */
  BYPASS_ANGLE_STEP: 0.03,
  BYPASS_SPEED_STEP: 30,
  /** Dynamic-body stability window (18 s at 120 Hz) */
  STABILITY_STEPS: 2160,
  STABILITY_GAP: 8,
  STABILITY_BOUND_X: 520,
  STABILITY_BOUND_Y: 360,
  DRIFT_SEEDS: 500,
  DRIFT_MIN_ARCHETYPE_SHARE: 0.1,
  DRIFT_MIN_MEAN_BEND_DEG: 35,
  MOTES_PER_SECTOR: 3,
};

/** Signature mechanics a sector may declare as mandatory */
const MECHANIC_FLAGS = {
  photon_skim: 'photonSkim',
  wormhole: 'wormholeUsed',
  prism: 'prismSplit',
  mirror: 'mirrorBounce',
};

/**
 * Declared required mechanics + a reference 3-mote solution for every campaign sector.
 * `move` relocates a pre-placed movable body; `nodes` are inventory nodes the player deploys.
 */
export const SECTOR_SPECS = {
  'SOL-01': { requires: [], solution: { angle: -0.64, speed: 260 } },
  'SOL-02': { requires: ['moved_repulsor'], solution: { move: { id: 'rep1', x: 0, y: -240 }, angle: -0.37, speed: 295 } },
  'SOL-03': { requires: [], solution: { angle: 0.39, speed: 270 } },
  'SOL-04': { requires: ['photon_skim'], solution: { angle: -0.49, speed: 130 } },
  'SOL-05': { requires: ['wormhole'], solution: { angle: -1.78, speed: 195 } },
  'SOL-06': { requires: ['prism'], solution: { angle: 0, speed: 275 } },
  'SOL-07': { requires: [], solution: { angle: -0.82, speed: 355 } },
  'SOL-08': { requires: [], solution: { nodes: [{ type: 'well', x: 200, y: -100 }], angle: -0.97, speed: 290 } },
  'SOL-09': { requires: ['wormhole'], solution: { angle: 0.205, speed: 215 } },
  'SOL-10': { requires: ['prism'], solution: { angle: 0, speed: 215 } },
  'SOL-11': { requires: ['wormhole'], solution: { angle: -1.15, speed: 280 } },
  'SOL-12': { requires: ['prism'], solution: { angle: 0, speed: 300 } },
  'SOL-13': { requires: ['mirror'], solution: { angle: -0.84, speed: 320 } },
  'SOL-14': { requires: [], solution: { angle: -0.68, speed: 260 } },
  'SOL-15': { requires: ['prism', 'mirror'], solution: { angle: 0, speed: 330 } },
  'SOL-16': { requires: [], solution: { angle: 1.02, speed: 390 } },
  'SOL-17': { requires: ['mirror', 'wormhole'], solution: { angle: -1.68, speed: 325 } },
  'SOL-18': { requires: ['prism', 'mirror'], solution: { angle: 0, speed: 335 } },
};

/** Sectors whose bodies move on their own and must stay stable */
const STABILITY_TARGETS = [
  { label: 'SOL-07', find: () => CAMPAIGN_LEVELS.find(l => l.code === 'SOL-07') },
  { label: 'SOL-16', find: () => CAMPAIGN_LEVELS.find(l => l.code === 'SOL-16') },
  { label: 'Figure-8 sandbox', find: () => SANDBOX_PRESETS.find(p => p.id === 'preset-figure8') },
];

const NODE_DEFAULTS = {
  well: { type: BODY_TYPES.WELL, mass: 2.2, radius: 22, spectral: 'sapphire' },
  repulsor: { type: BODY_TYPES.REPULSOR, mass: -2.2, radius: 24, spectral: 'mint' },
};

function makePlayerNode(node, idx) {
  const def = NODE_DEFAULTS[node.type];
  const mass = node.mass ?? def.mass;
  return {
    id: `qa_${node.type}_${idx}`,
    type: def.type,
    x: node.x, y: node.y, vx: 0, vy: 0,
    initX: node.x, initY: node.y, initVx: 0, initVy: 0,
    mass, currentMass: mass,
    radius: def.radius,
    softening: PHYSICS.NODE_SOFTENING,
    dynamic: false, movable: true, playerPlaced: true, passThrough: true,
    spectral: def.spectral,
    pulseAmp: 0, pulseFreq: 0, pulsePhase: 0,
    trail: [], maxTrail: 0,
  };
}

/** Fly one shot: `shot` = { angle?, speed?, nodes?, move? } applied on top of the sector config */
export function fly(cfg, shot = {}) {
  const world = createWorldFromConfig(cfg);
  if (shot.move) {
    const body = world.bodies.find(b => b.id === shot.move.id);
    body.x = body.initX = shot.move.x;
    body.y = body.initY = shot.move.y;
  }
  (shot.nodes || []).forEach((n, i) => world.bodies.push(makePlayerNode(n, i)));
  if (shot.angle != null) world.emitters[0].angle = shot.angle;
  if (shot.speed != null) world.emitters[0].speed = shot.speed;
  return predictTrajectory(world, PHYSICS.PREDICT_STEPS);
}

function usesMechanics(pred, requires) {
  return requires.every(r => r === 'moved_repulsor' || Boolean(pred[MECHANIC_FLAGS[r]]));
}

function fullWin(pred, requires) {
  return pred.willWin && pred.hitMotes.size >= QA.MOTES_PER_SECTOR && usesMechanics(pred, requires);
}

function speedRange(cfg) {
  const em = cfg.emitters[0];
  return [em.minSpeed ?? PHYSICS.MIN_LAUNCH_SPEED, em.maxSpeed ?? PHYSICS.MAX_LAUNCH_SPEED];
}

/** Every shot of the tolerance box: 5x5 aim grid, plus each node nudged 8 ways at 5 aim points */
function toleranceVariants(sol) {
  const out = [];
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      out.push({ ...sol, angle: sol.angle + (QA.TOL_ANGLE * i) / 2, speed: sol.speed + (QA.TOL_SPEED * j) / 2 });
    }
  }
  const nudges = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  const aims = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const movers = [...(sol.nodes || []).map((_, i) => i), ...(sol.move ? ['move'] : [])];
  for (const mover of movers) {
    for (const [ox, oy] of nudges) {
      for (const [ai, sj] of aims) {
        const v = { ...sol, angle: sol.angle + QA.TOL_ANGLE * ai, speed: sol.speed + QA.TOL_SPEED * sj };
        if (mover === 'move') {
          v.move = { ...sol.move, x: sol.move.x + ox * QA.TOL_NODE, y: sol.move.y + oy * QA.TOL_NODE };
        } else {
          v.nodes = sol.nodes.map((n, i) => (i === mover ? { ...n, x: n.x + ox * QA.TOL_NODE, y: n.y + oy * QA.TOL_NODE } : n));
        }
        out.push(v);
      }
    }
  }
  return out;
}

/** Full width of the contiguous 3-mote win window through the reference solution */
function measureWindow(cfg, sol, requires) {
  const ok = shot => fullWin(fly(cfg, shot), requires);
  const [minS, maxS] = speedRange(cfg);
  let aLo = 0, aHi = 0, sLo = 0, sHi = 0;
  while (aLo < 0.3 && ok({ ...sol, angle: sol.angle - aLo - 0.002 })) aLo += 0.002;
  while (aHi < 0.3 && ok({ ...sol, angle: sol.angle + aHi + 0.002 })) aHi += 0.002;
  while (sLo < 150 && sol.speed - sLo - 1 >= minS && ok({ ...sol, speed: sol.speed - sLo - 1 })) sLo += 1;
  while (sHi < 150 && sol.speed + sHi + 1 <= maxS && ok({ ...sol, speed: sol.speed + sHi + 1 })) sHi += 1;
  return { angleWidth: Number((aLo + aHi).toFixed(3)), speedWidth: sLo + sHi };
}

/** Reference solution must be something the player is actually allowed to build */
function validateReference(cfg, sol) {
  const problems = [];
  const world = createWorldFromConfig(cfg);
  const nodes = sol.nodes || [];
  const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

  if (nodes.length > (cfg.parNodes ?? 0)) problems.push(`uses ${nodes.length} nodes, parNodes is ${cfg.parNodes ?? 0}`);
  for (const type of Object.keys(NODE_DEFAULTS)) {
    const used = nodes.filter(n => n.type === type).length;
    if (used > (cfg.inventory?.[type] ?? 0)) problems.push(`uses ${used} ${type} nodes, inventory has ${cfg.inventory?.[type] ?? 0}`);
  }
  for (const n of nodes) {
    for (const [ox, oy] of offsets) {
      const res = validateNodePlacement(world, n.x + ox * QA.TOL_NODE, n.y + oy * QA.TOL_NODE, NODE_DEFAULTS[n.type].radius);
      if (!res.valid) { problems.push(`${n.type} at (${n.x},${n.y}) rejected: ${res.reason}`); break; }
    }
  }
  if (sol.move) {
    const body = world.bodies.find(b => b.id === sol.move.id);
    if (!body || !body.movable) {
      problems.push(`body ${sol.move.id} is not movable`);
    } else {
      for (const [ox, oy] of offsets) {
        const res = validateNodePlacement(world, sol.move.x + ox * QA.TOL_NODE, sol.move.y + oy * QA.TOL_NODE, body.radius, body.id);
        if (!res.valid) { problems.push(`moved ${body.id} to (${sol.move.x},${sol.move.y}) rejected: ${res.reason}`); break; }
      }
    }
  }
  const [minS, maxS] = speedRange(cfg);
  if (sol.speed - QA.TOL_SPEED < minS || sol.speed + QA.TOL_SPEED > maxS) problems.push(`speed ${sol.speed} too close to the launch limits`);
  return problems;
}

/** Aim-only sweep of the untouched sector: any win that skips a required mechanic is a bypass */
function bypassSweep(cfg, requires) {
  const [minS, maxS] = speedRange(cfg);
  let shots = 0, wins = 0, bypasses = 0;
  let example = null;
  for (let a = -Math.PI; a < Math.PI; a += QA.BYPASS_ANGLE_STEP) {
    for (let s = minS; s <= maxS + 1e-6; s += QA.BYPASS_SPEED_STEP) {
      shots++;
      const pred = fly(cfg, { angle: a, speed: s });
      if (!pred.willWin) continue;
      wins++;
      // Aim-only means nothing was moved, so every win on a "moved_repulsor" sector is a bypass
      if (requires.includes('moved_repulsor') || !usesMechanics(pred, requires)) {
        bypasses++;
        if (!example) example = { angle: Number(a.toFixed(3)), speed: s };
      }
    }
  }
  return { shots, wins, bypasses, example };
}

export function testLevel(cfg) {
  const spec = SECTOR_SPECS[cfg.code];
  const failures = [];
  const fail = msg => failures.push(msg);

  const result = {
    id: cfg.id,
    code: cfg.code,
    title: cfg.title,
    requires: spec?.requires ?? [],
    parShots: cfg.parShots ?? null,
    defaultWins: null,
    solvable: false,
    solution: spec?.solution ?? null,
    motesHit: 0,
    mechanicsUsed: false,
    tolerance: null,
    bypass: null,
    failures,
  };
  if (!spec) {
    fail('no reference solution declared in SECTOR_SPECS');
    return result;
  }

  // Static contract
  if (!(Number.isInteger(cfg.parShots) && cfg.parShots >= 2 && cfg.parShots <= 5)) fail(`parShots must be 2-5, got ${cfg.parShots}`);
  if ((cfg.motes || []).length !== QA.MOTES_PER_SECTOR) fail(`expected ${QA.MOTES_PER_SECTOR} motes, found ${(cfg.motes || []).length}`);

  // 1. Starting aim must not win
  result.defaultWins = fly(cfg).willWin;
  if (result.defaultWins) fail('default aim wins');

  // 2. Reference solution is legal and wins with every mote through the required mechanics
  for (const p of validateReference(cfg, spec.solution)) fail(`reference solution illegal: ${p}`);
  const ref = fly(cfg, spec.solution);
  result.solvable = ref.willWin;
  result.motesHit = ref.hitMotes.size;
  result.mechanicsUsed = usesMechanics(ref, spec.requires);
  result.flightSeconds = ref.winStep != null ? Number((ref.winStep / 120).toFixed(2)) : null;
  if (!ref.willWin) fail('reference solution does not win');
  else {
    if (ref.hitMotes.size < QA.MOTES_PER_SECTOR) fail(`reference solution collects ${ref.hitMotes.size}/3 motes`);
    if (!result.mechanicsUsed) fail(`reference solution skips required mechanic (${spec.requires.join(', ')})`);
  }

  // 3. Tolerance: the whole box wins with 3 motes, and the measured window is wide enough
  const variants = toleranceVariants(spec.solution);
  let bad = 0;
  for (const v of variants) if (!fullWin(fly(cfg, v), spec.requires)) bad++;
  const window = ref.willWin ? measureWindow(cfg, spec.solution, spec.requires) : { angleWidth: 0, speedWidth: 0 };
  result.tolerance = { ...window, boxShots: variants.length, boxFailures: bad, pass: bad === 0 };
  if (bad > 0) fail(`tolerance box: ${bad}/${variants.length} shots lose a mote or the win`);
  if (window.angleWidth < QA.MIN_ANGLE_WIDTH) fail(`3-mote angle window ${window.angleWidth} rad < ${QA.MIN_ANGLE_WIDTH}`);
  if (window.speedWidth < QA.MIN_SPEED_WIDTH) fail(`3-mote speed window ${window.speedWidth} u/s < ${QA.MIN_SPEED_WIDTH}`);

  // 4. No aim-only shot may win while skipping the signature mechanic
  if (spec.requires.length > 0) {
    result.bypass = bypassSweep(cfg, spec.requires);
    if (result.bypass.bypasses > 0) {
      fail(`${result.bypass.bypasses} aim-only wins skip ${spec.requires.join(' + ')} (e.g. angle ${result.bypass.example.angle}, speed ${result.bypass.example.speed})`);
    }
  }

  return result;
}

/** Self-moving bodies must never touch another solid body or leave the playfield */
export function testStability(label, cfg) {
  if (!cfg) return { label, pass: false, failures: ['sector not found'] };
  const world = createWorldFromConfig(cfg);
  const dynamic = world.bodies.filter(b => b.dynamic);
  let minGap = Infinity;
  let maxX = 0, maxY = 0;
  let failStep = null;
  for (let step = 0; step < QA.STABILITY_STEPS; step++) {
    world.simTime += PHYSICS.DT;
    stepDynamicBodies(world.bodies, PHYSICS.DT, world.nBodyScale, false, world.simTime);
    for (const d of dynamic) {
      maxX = Math.max(maxX, Math.abs(d.x));
      maxY = Math.max(maxY, Math.abs(d.y));
      for (const o of world.bodies) {
        if (o === d || o.passThrough) continue;
        const gap = Math.hypot(d.x - o.x, d.y - o.y) - d.radius - o.radius;
        if (gap < minGap) minGap = gap;
      }
    }
    if (failStep == null && (minGap <= QA.STABILITY_GAP || maxX >= QA.STABILITY_BOUND_X || maxY >= QA.STABILITY_BOUND_Y)) failStep = step;
  }
  const failures = [];
  if (dynamic.length === 0) failures.push('no dynamic bodies');
  if (failStep != null) {
    failures.push(`unstable at ${(failStep / 120).toFixed(1)} s (min gap ${minGap.toFixed(1)}, max |x| ${maxX.toFixed(0)}, max |y| ${maxY.toFixed(0)})`);
  }
  return {
    label,
    dynamicBodies: dynamic.length,
    seconds: QA.STABILITY_STEPS / 120,
    minGap: Number(minGap.toFixed(1)),
    maxAbsX: Math.round(maxX),
    maxAbsY: Math.round(maxY),
    pass: failures.length === 0,
    failures,
  };
}

function wrapAngle(a) {
  let r = a % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/** Deflection between the launch heading and the heading as the probe reaches the beacon */
function measureBendDeg(pred, cfg, launchAngle) {
  const beacon = cfg.beacons[0];
  const pts = (pred.paths[0]?.points || []).filter(p => !p.break);
  let idx = pts.findIndex(p => Math.hypot(p.x - beacon.x, p.y - beacon.y) <= beacon.radius + 4);
  if (idx < 0) idx = pts.length - 1;
  const from = pts[Math.max(0, idx - 4)];
  const to = pts[idx];
  if (!from || !to || from === to) return 0;
  return Math.abs(wrapAngle(Math.atan2(to.y - from.y, to.x - from.x) - launchAngle)) * (180 / Math.PI);
}

function driftMoteOverlaps(cfg) {
  let overlaps = 0;
  for (const m of cfg.motes) {
    let bad = false;
    for (const b of cfg.bodies) {
      if (Math.hypot(m.x - b.x, m.y - b.y) < b.radius + DRIFT_RULES.MOTE_BODY_CLEARANCE) bad = true;
    }
    for (const anchor of [...cfg.beacons, ...cfg.emitters]) {
      if (Math.hypot(m.x - anchor.x, m.y - anchor.y) < 60) bad = true;
    }
    if (bad) overlaps++;
  }
  return overlaps;
}

/** Independently re-verify one generated Drift sector; returns the list of broken rules */
function checkDriftSector(cfg) {
  const problems = [];
  const info = { archetype: cfg?.drift?.archetype ?? -1, bendDeg: 0, moteOverlaps: 0, problems };
  if (!cfg || !cfg.drift || cfg.drift.fallback || cfg.beacons?.length !== 1 || cfg.emitters?.length !== 1) {
    problems.push('generated');
    return info;
  }
  const em = cfg.emitters[0];
  const beacon = cfg.beacons[0];
  const sol = cfg.drift.solution;
  const primary = cfg.bodies[0];

  if ((cfg.motes || []).length !== QA.MOTES_PER_SECTOR) problems.push('moteCount');
  info.moteOverlaps = driftMoteOverlaps(cfg);
  if (info.moteOverlaps > 0) problems.push('moteOverlap');

  if (Math.abs(beacon.x) > DRIFT_RULES.BOUND_X + 1 || Math.abs(beacon.y) > DRIFT_RULES.BOUND_Y + 1) problems.push('beaconOutOfBounds');
  if ((beacon.x - primary.x) * (em.x - primary.x) + (beacon.y - primary.y) * (em.y - primary.y) >= 0) problems.push('beaconNotBeyondPrimary');

  // Solvable with all motes inside the probe lifetime, and across the human tolerance box
  const ref = fly(cfg, sol);
  if (!(ref.willWin && ref.hitMotes.size >= QA.MOTES_PER_SECTOR)) problems.push('solvable');
  if (ref.impacts?.length > 0) problems.push('crashTruncated');
  info.bendDeg = measureBendDeg(ref, cfg, sol.angle);
  if (info.bendDeg < DRIFT_RULES.MIN_BEND_DEG) problems.push('bend');
  for (const da of [-1, 0, 1]) {
    for (const ds of [-1, 0, 1]) {
      if (da === 0 && ds === 0) continue;
      if (!fly(cfg, { angle: sol.angle + da * QA.TOL_ANGLE, speed: sol.speed + ds * QA.TOL_SPEED }).willWin) {
        if (!problems.includes('tolerance')) problems.push('tolerance');
      }
    }
  }

  if (fly(cfg).willWin) problems.push('defaultWins');

  // Pointing straight at the beacon must never win, at any launch speed
  const direct = Math.atan2(beacon.y - em.y, beacon.x - em.x);
  const [minS, maxS] = speedRange(cfg);
  directLoop:
  for (let k = -3; k <= 3; k++) {
    for (let j = 0; j <= 6; j++) {
      const shot = { angle: direct + (k * DRIFT_RULES.DIRECT_AIM_HALF_WIDTH) / 3, speed: minS + ((maxS - minS) * j) / 6 };
      if (fly(cfg, shot).willWin) { problems.push('directAimWins'); break directLoop; }
    }
  }
  return info;
}

export function testDrift(seedCount = QA.DRIFT_SEEDS) {
  const counts = {
    generated: 0, solvable: 0, tolerant: 0, defaultWins: 0, directAimWins: 0,
    moteOverlaps: 0, bendBelowMin: 0, beaconPlacement: 0,
  };
  const archetypes = DRIFT_ARCHETYPES.map(() => 0);
  const badSeeds = [];
  let bendSum = 0, minBend = Infinity, attemptsSum = 0, maxAttempts = 0;

  for (let i = 0; i < seedCount; i++) {
    const streak = (i % 30) + 1;
    const seed = (Math.imul(i, 2654435761) + 12345) >>> 0;
    let cfg = null;
    try { cfg = generateDriftSector(streak, seed); } catch { cfg = null; }
    const info = checkDriftSector(cfg);
    const p = info.problems;
    if (!p.includes('generated')) {
      counts.generated++;
      archetypes[info.archetype]++;
      bendSum += info.bendDeg;
      minBend = Math.min(minBend, info.bendDeg);
      attemptsSum += cfg.drift.attempts;
      maxAttempts = Math.max(maxAttempts, cfg.drift.attempts);
      if (!p.includes('solvable') && !p.includes('crashTruncated') && !p.includes('moteCount')) counts.solvable++;
      if (!p.includes('tolerance')) counts.tolerant++;
    }
    if (p.includes('defaultWins')) counts.defaultWins++;
    if (p.includes('directAimWins')) counts.directAimWins++;
    if (p.includes('bend')) counts.bendBelowMin++;
    if (p.includes('beaconOutOfBounds') || p.includes('beaconNotBeyondPrimary')) counts.beaconPlacement++;
    counts.moteOverlaps += info.moteOverlaps;
    if (p.length > 0 && badSeeds.length < 12) badSeeds.push({ seed, streak, problems: p });
  }

  // The last-resort layouts must themselves pass every rule
  const fallbacks = DRIFT_ARCHETYPES.map((name, a) => {
    try {
      const cfg = driftFallbackSector(7, a);
      const info = checkDriftSector({ ...cfg, drift: { ...cfg.drift, fallback: false } });
      return { archetype: name, pass: info.problems.length === 0, problems: info.problems };
    } catch (err) {
      return { archetype: name, pass: false, problems: [String(err.message || err)] };
    }
  });

  const n = Math.max(1, counts.generated);
  const shares = archetypes.map(c => Number((c / seedCount).toFixed(3)));
  const meanBendDeg = Number((bendSum / n).toFixed(1));
  const failures = [];
  if (counts.generated !== seedCount) failures.push(`generated ${counts.generated}/${seedCount}`);
  if (counts.solvable !== seedCount) failures.push(`solvable ${counts.solvable}/${seedCount}`);
  if (counts.tolerant !== seedCount) failures.push(`tolerance box passed ${counts.tolerant}/${seedCount}`);
  if (counts.defaultWins > 0) failures.push(`${counts.defaultWins} sectors win on the default aim`);
  if (counts.directAimWins > 0) failures.push(`${counts.directAimWins} sectors win by aiming straight at the beacon`);
  if (counts.moteOverlaps > 0) failures.push(`${counts.moteOverlaps} motes overlap a body, beacon or emitter`);
  if (counts.bendBelowMin > 0) failures.push(`${counts.bendBelowMin} sectors bend less than ${DRIFT_RULES.MIN_BEND_DEG} deg`);
  if (counts.beaconPlacement > 0) failures.push(`${counts.beaconPlacement} beacons out of bounds or not beyond the primary body`);
  if (meanBendDeg < QA.DRIFT_MIN_MEAN_BEND_DEG) failures.push(`mean bend ${meanBendDeg} deg < ${QA.DRIFT_MIN_MEAN_BEND_DEG}`);
  shares.forEach((share, a) => {
    if (share < QA.DRIFT_MIN_ARCHETYPE_SHARE) failures.push(`archetype "${DRIFT_ARCHETYPES[a]}" share ${(share * 100).toFixed(1)}% < 10%`);
  });
  fallbacks.forEach(f => { if (!f.pass) failures.push(`fallback "${f.archetype}" broken: ${f.problems.join(', ')}`); });

  return {
    seeds: seedCount,
    ...counts,
    meanBendDeg,
    minBendDeg: Number((minBend === Infinity ? 0 : minBend).toFixed(1)),
    meanAttempts: Number((attemptsSum / n).toFixed(1)),
    maxAttempts,
    archetypes: Object.fromEntries(DRIFT_ARCHETYPES.map((name, a) => [name, { count: archetypes[a], share: shares[a] }])),
    fallbacks,
    badSeeds,
    pass: failures.length === 0,
    failures,
  };
}

export function testPhysicsInvariants() {
  // 1. Figure-8 three-body symplectic energy conservation
  const fig8 = createWorldFromConfig(SANDBOX_PRESETS[1]);
  const energy = (bodies) => {
    let ke = 0, pe = 0;
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      ke += 0.5 * a.mass * (a.vx * a.vx + a.vy * a.vy);
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const r = Math.hypot(a.x - b.x, a.y - b.y + 1e-9);
        pe -= (PHYSICS.G * a.mass * b.mass) / Math.hypot(r, 18);
      }
    }
    return ke + pe;
  };
  const e0 = energy(fig8.bodies);
  for (let i = 0; i < 480; i++) stepWorld(fig8, PHYSICS.DT);
  const e1 = energy(fig8.bodies);
  const relDrift = Math.abs((e1 - e0) / e0);

  // 2. URL Codec v2 round-trip including Mirrors, required mirrors, Pulsars & custom emitter bounds
  const wSample = createWorldFromConfig(SANDBOX_PRESETS[3]); // Mirror Kaleidoscope (Pulsar + 4 Mirrors + Prism)
  const code = encodeLevelCode(wSample);
  const decoded = decodeLevelCode(code);
  const wSol18 = createWorldFromConfig(CAMPAIGN_LEVELS.find(l => l.id === 'sol-18'));
  const decodedSol18 = decodeLevelCode(encodeLevelCode(wSol18));
  const requiredMirrorsPreserved =
    decodedSol18.mirrors.length === wSol18.mirrors.length &&
    decodedSol18.mirrors.every((m, idx) => Boolean(m.required) === Boolean(wSol18.mirrors[idx].required)) &&
    decodedSol18.emitters[0]?.minSpeed === wSol18.emitters[0]?.minSpeed;
  const codecOk = decoded.bodies.length === wSample.bodies.length &&
                  decoded.mirrors.length === wSample.mirrors.length &&
                  decoded.splitters.length === wSample.splitters.length &&
                  requiredMirrorsPreserved;

  // 3. predictTrajectory exposes the mechanic metadata the solver relies on
  const probe = predictTrajectory(createWorldFromConfig(CAMPAIGN_LEVELS[0]), PHYSICS.PREDICT_STEPS);
  const predictionMetadataOk = Array.isArray(probe.events) &&
    ['photonSkim', 'wormholeUsed', 'mirrorBounce', 'prismSplit', 'willWin'].every(k => typeof probe[k] === 'boolean') &&
    probe.hitMotes instanceof Set && probe.gatesHit != null;

  const failures = [];
  if (!(relDrift < 0.005)) failures.push(`figure-8 energy drift ${relDrift.toExponential(3)}`);
  if (!codecOk) failures.push('level code round-trip lost entities');
  if (!predictionMetadataOk) failures.push('predictTrajectory is missing mechanic metadata');

  return {
    figure8EnergyDrift: Number(relDrift.toExponential(3)),
    figure8Stable: relDrift < 0.005,
    codecOk,
    encodedBytes: code.length,
    predictionMetadataOk,
    pass: failures.length === 0,
    failures,
  };
}

export function runAllChecks({ driftSeeds = QA.DRIFT_SEEDS } = {}) {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const t0 = now();
  const invariants = testPhysicsInvariants();
  const levels = CAMPAIGN_LEVELS.map(testLevel);
  const t1 = now();
  const stability = STABILITY_TARGETS.map(t => testStability(t.label, t.find()));
  const t2 = now();
  const drift = testDrift(driftSeeds);
  const t3 = now();

  const failures = [];
  invariants.failures.forEach(f => failures.push(`invariants: ${f}`));
  if (levels.length !== Object.keys(SECTOR_SPECS).length) failures.push(`campaign has ${levels.length} sectors, specs cover ${Object.keys(SECTOR_SPECS).length}`);
  levels.forEach(l => l.failures.forEach(f => failures.push(`${l.code}: ${f}`)));
  stability.forEach(s => s.failures.forEach(f => failures.push(`stability ${s.label}: ${f}`)));
  drift.failures.forEach(f => failures.push(`drift: ${f}`));

  return {
    ok: failures.length === 0,
    failures,
    summary: {
      levelsPassed: levels.filter(l => l.failures.length === 0).length,
      levelsTotal: levels.length,
      stabilityPassed: stability.filter(s => s.pass).length,
      stabilityTotal: stability.length,
      driftSolvable: drift.solvable,
      driftSeeds: drift.seeds,
    },
    timingMs: {
      campaign: Math.round(t1 - t0),
      stability: Math.round(t2 - t1),
      drift: Math.round(t3 - t2),
      total: Math.round(t3 - t0),
    },
    invariants,
    levels,
    stability,
    drift,
  };
}

// Direct Node.js CLI entrypoint
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('solver.mjs')) {
  const results = runAllChecks();
  console.log(JSON.stringify(results, null, 2));
  process.exitCode = results.ok ? 0 : 1;
}
