/**
 * ANTIGRAVITY: SOLSTICE — Symplectic N-Body & Orbital Ballistics Engine (v2.2)
 *
 * Uses 4th-order Yoshida symplectic integration for moving celestial bodies
 * and light-probes, guaranteeing ultra-tight energy conservation and exact
 * deterministic lockstep trajectory prediction across:
 *  - Positive gravity stars, black holes (with photon-sphere boost), planets & wells
 *  - Negative-mass Antigravity Repulsors
 *  - Breathing Harmonic Pulsars (oscillating gravitational mass)
 *  - Specular Phase Mirrors (curved geodesic reflections with rainbow caustics)
 *  - Einstein-Rosen Wormholes, Crystal Splitters, Harmonic Gates & Solar Wind
 *  - Live Flow Resonance combo tracking & Constellation Memory links
 */

import { PHYSICS, BODY_TYPES, YOSHIDA, PREVIEW, HARMONIC_FOCUS } from './constants.js';

let _nextProbeId = 1;

/** Instantaneous gravitational mass (handles rhythmic Harmonic Pulsars cleanly) */
export function getEffectiveMass(body, simTime = 0) {
  if (body.type === BODY_TYPES.PULSAR) {
    const amp = body.pulseAmp ?? 0.6;
    const freq = body.pulseFreq ?? 2.2;
    const phase = body.pulsePhase ?? 0;
    return body.mass * (1 + amp * Math.sin(simTime * freq + phase));
  }
  return body.mass;
}

/** Deep-clone a simulation configuration into live mutable world state */
export function createWorldFromConfig(config) {
  const bodies = (config.bodies || []).map((b, idx) => ({
    id: b.id || `body_${idx}`,
    type: b.type || BODY_TYPES.STAR,
    x: b.x ?? 0,
    y: b.y ?? 0,
    vx: b.vx ?? 0,
    vy: b.vy ?? 0,
    initX: b.x ?? 0,
    initY: b.y ?? 0,
    initVx: b.vx ?? 0,
    initVy: b.vy ?? 0,
    mass: b.mass ?? 1.5,
    currentMass: b.mass ?? 1.5,
    minMass: b.minMass ?? (b.type === BODY_TYPES.REPULSOR ? -4.8 : 0.4),
    maxMass: b.maxMass ?? (b.type === BODY_TYPES.REPULSOR ? -0.4 : 4.8),
    radius: b.radius ?? 30,
    softening: b.softening ?? (
      (b.type === BODY_TYPES.WELL || b.type === BODY_TYPES.REPULSOR)
        ? PHYSICS.NODE_SOFTENING
        : PHYSICS.DEFAULT_SOFTENING
    ),
    dynamic: Boolean(b.dynamic),
    movable: Boolean(b.movable),
    playerPlaced: Boolean(b.playerPlaced),
    passThrough: b.passThrough ?? (b.type === BODY_TYPES.WELL || b.type === BODY_TYPES.REPULSOR),
    spectral: b.spectral || defaultSpectral(b.type),
    spin: b.spin ?? (b.type === BODY_TYPES.BLACK_HOLE ? 1.4 : (b.type === BODY_TYPES.PULSAR ? 2.4 : 0.35)),
    pulseAmp: b.pulseAmp ?? (b.type === BODY_TYPES.PULSAR ? 0.62 : 0),
    pulseFreq: b.pulseFreq ?? (b.type === BODY_TYPES.PULSAR ? 2.2 : 0),
    pulsePhase: b.pulsePhase ?? 0,
    trail: [],
    maxTrail: b.dynamic ? 260 : 0,
    label: b.label || '',
    noteOffset: b.noteOffset ?? idx,
  }));

  const emitters = (config.emitters || []).map((e, idx) => ({
    id: e.id || `emitter_${idx}`,
    x: e.x ?? -420,
    y: e.y ?? 0,
    angle: e.angle ?? 0,
    speed: e.speed ?? PHYSICS.DEFAULT_LAUNCH_SPEED,
    minSpeed: e.minSpeed ?? PHYSICS.MIN_LAUNCH_SPEED,
    maxSpeed: e.maxSpeed ?? PHYSICS.MAX_LAUNCH_SPEED,
    movable: Boolean(e.movable),
    streamInterval: e.streamInterval ?? 0,
    streamTimer: e.streamPhase ?? 0,
    color: e.color || '#ffe9a8',
  }));

  const beacons = (config.beacons || []).map((b, idx) => ({
    id: b.id || `beacon_${idx}`,
    x: b.x ?? 420,
    y: b.y ?? 0,
    radius: b.radius ?? 24,
    ignited: false,
    igniteTime: 0,
    pulsePhase: idx * 1.1,
    color: b.color || '#ffe394',
  }));

  const wormholes = (config.wormholes || []).map((w, idx) => ({
    id: w.id || `wh_${idx}`,
    pairId: w.pairId,
    x: w.x,
    y: w.y,
    radius: w.radius ?? 26,
    exitAngleOffset: w.exitAngleOffset ?? 0,
    colorIndex: w.colorIndex ?? Math.floor(idx / 2) % 4,
    movable: Boolean(w.movable),
    flashTime: 0,
  }));

  const splitters = (config.splitters || []).map((s, idx) => ({
    id: s.id || `prism_${idx}`,
    x: s.x,
    y: s.y,
    radius: s.radius ?? 22,
    splitCount: s.splitCount ?? 2,
    spreadAngle: s.spreadAngle ?? 0.36,
    rotation: s.rotation ?? 0,
    movable: Boolean(s.movable),
    flashTime: 0,
  }));

  const gates = (config.gates || []).map((g, idx) => ({
    id: g.id || `gate_${idx}`,
    x: g.x,
    y: g.y,
    angle: g.angle ?? 0,
    halfWidth: g.halfWidth ?? 44,
    required: g.required ?? true,
    noteIndex: g.noteIndex ?? idx,
    triggered: false,
    triggerTime: 0,
    movable: Boolean(g.movable),
  }));

  const mirrors = (config.mirrors || []).map((m, idx) => ({
    id: m.id || `mirror_${idx}`,
    x: m.x,
    y: m.y,
    angle: m.angle ?? 0, // normal direction
    halfWidth: m.halfWidth ?? 58,
    movable: Boolean(m.movable),
    noteIndex: m.noteIndex ?? (idx + 3) % 8,
    // Resonant mirror: when `required`, the sector only completes once a probe has reflected off it
    required: Boolean(m.required),
    struck: false,
    flashTime: 0,
  }));

  const winds = (config.winds || []).map((w, idx) => ({
    id: w.id || `wind_${idx}`,
    x: w.x,
    y: w.y,
    width: w.width ?? 220,
    height: w.height ?? 110,
    angle: w.angle ?? 0,
    strength: w.strength ?? 240,
  }));

  const motes = (config.motes || []).map((m, idx) => ({
    id: m.id || `mote_${idx}`,
    x: m.x,
    y: m.y,
    radius: m.radius ?? 14,
    collected: false,
    collectTime: 0,
    phase: idx * 1.7,
  }));

  return {
    id: config.id || 'custom',
    code: config.code || 'SANDBOX',
    act: config.act ?? 1,
    title: config.title || 'Untitled Sector',
    subtitle: config.subtitle || '',
    hint: config.hint || '',
    mode: config.mode || 'campaign', // 'campaign' | 'sandbox' | 'drift'
    parNodes: config.parNodes ?? 2,
    parShots: config.parShots ?? 3,
    inventory: {
      well: config.inventory?.well ?? 0,
      repulsor: config.inventory?.repulsor ?? 0,
    },
    placedNodes: 0,
    bodies,
    emitters,
    beacons,
    wormholes,
    splitters,
    gates,
    mirrors,
    winds,
    motes,
    probes: [],
    ghostTrails: [],
    constellationLinks: [],
    lastAnchor: null,
    flowCombo: 0,
    maxFlowCombo: 0,
    flowEnergy: 0,
    lastFlowEventTime: null,
    closestApproach: null,
    nearMissMarker: null,
    _closestByBeacon: Object.create(null),
    time: 0,
    simTime: 0,
    shotsFired: 0,
    status: 'ready', // 'ready' | 'flying' | 'won' | 'failed'
    failReason: '',
    winTime: 0,
    nBodyScale: config.nBodyScale ?? 1.0,
    liveOrbit: Boolean(config.liveOrbit),
    ambientScale: config.ambientScale || 'solstice',
    visualTheme: config.visualTheme || null,
    viewRadius: config.viewRadius ?? 620,
  };
}

function defaultSpectral(type) {
  switch (type) {
    case BODY_TYPES.BLACK_HOLE: return 'amber';
    case BODY_TYPES.REPULSOR: return 'mint';
    case BODY_TYPES.WELL: return 'sapphire';
    case BODY_TYPES.PLANET: return 'blue';
    case BODY_TYPES.ASTEROID: return 'white';
    case BODY_TYPES.PULSAR: return 'pulsar';
    default: return 'gold';
  }
}

/** Reset moving bodies & probes to initial state while preserving player-placed/sculpted nodes & aim */
export function resetFlight(world, preserveGhost = true) {
  if (preserveGhost && world.probes.length > 0) {
    world.ghostTrails = world.probes
      .filter(p => p.trail.length > 3)
      .map(p => p.trail.slice());
  }
  for (const b of world.bodies) {
    if (b.dynamic) {
      b.x = b.initX;
      b.y = b.initY;
      b.vx = b.initVx;
      b.vy = b.initVy;
      b.trail = [];
    }
    b.currentMass = getEffectiveMass(b, 0);
  }
  for (const beacon of world.beacons) {
    beacon.ignited = false;
    beacon.igniteTime = 0;
  }
  for (const gate of world.gates) {
    gate.triggered = false;
    gate.triggerTime = 0;
  }
  for (const mote of world.motes) {
    mote.collected = false;
    mote.collectTime = 0;
  }
  for (const wh of world.wormholes) wh.flashTime = 0;
  for (const sp of world.splitters) sp.flashTime = 0;
  for (const m of world.mirrors) {
    m.flashTime = 0;
    m.struck = false;
  }

  world.probes = [];
  world.constellationLinks = [];
  world.lastAnchor = null;
  world.flowCombo = 0;
  world.maxFlowCombo = 0;
  world.flowEnergy = 0;
  world.lastFlowEventTime = null;
  world.closestApproach = null;
  world._closestByBeacon = Object.create(null);
  if (!preserveGhost) {
    world.nearMissMarker = null;
  }
  world.simTime = 0;
  world.status = 'ready';
  world.failReason = '';
  world.winTime = 0;
}

/** Recompute the closest missed approach across all currently unlit beacons */
function refreshClosestApproach(world) {
  const map = world._closestByBeacon;
  if (!map) {
    world.closestApproach = null;
    return null;
  }
  let best = null;
  for (let i = 0; i < world.beacons.length; i++) {
    const bc = world.beacons[i];
    if (bc.ignited) continue;
    const entry = map[bc.id];
    if (entry && (!best || entry.minDist < best.minDist)) {
      best = entry;
    }
  }
  world.closestApproach = best;
  return best;
}

/** Register a harmonic flow event (decays stale >1.8s chains, increments combo & links geometry) */
function recordFlowEvent(world, x, y, color, weight = 1, isPrediction = false) {
  if (isPrediction) return 0;
  if (
    world.flowCombo > 0 &&
    world.lastFlowEventTime !== null &&
    world.time - world.lastFlowEventTime > PHYSICS.FLOW_COMBO_WINDOW
  ) {
    world.flowCombo = 0;
    world.lastAnchor = null;
  }
  world.flowCombo += 1;
  world.lastFlowEventTime = world.time;
  if (world.flowCombo > world.maxFlowCombo) world.maxFlowCombo = world.flowCombo;
  world.flowEnergy = Math.min(1.0, world.flowEnergy + 0.16 * weight);
  if (world.lastAnchor) {
    const dist = Math.hypot(x - world.lastAnchor.x, y - world.lastAnchor.y);
    if (dist > 28 && dist < 820) {
      world.constellationLinks.push({
        x1: world.lastAnchor.x,
        y1: world.lastAnchor.y,
        x2: x,
        y2: y,
        color,
        age: 0,
      });
      if (world.constellationLinks.length > 24) world.constellationLinks.shift();
    }
  }
  world.lastAnchor = { x, y };
  return world.flowCombo;
}

/** Spawn a light-probe from an emitter */
export function launchFromEmitter(world, emitter, events = null, countShot = true) {
  if (world.probes.length >= PHYSICS.MAX_PROBES) return null;
  const cos = Math.cos(emitter.angle);
  const sin = Math.sin(emitter.angle);
  const startOffset = 18;
  const x = emitter.x + cos * startOffset;
  const y = emitter.y + sin * startOffset;
  const vx = cos * emitter.speed;
  const vy = sin * emitter.speed;

  const probe = {
    id: _nextProbeId++,
    x,
    y,
    vx,
    vy,
    age: 0,
    alive: true,
    deadTime: 0,
    splitDepth: 0,
    hueShift: 0,
    wormholeCooldown: 0,
    splitterCooldowns: Object.create(null),
    mirrorCooldowns: Object.create(null),
    lastBodyDist: Object.create(null),
    photonBoosted: Object.create(null),
    maxSpeed: emitter.speed,
    trail: [{ x, y, speed: emitter.speed, pot: 0, antigrav: 0, age: 0 }],
    trailAccum: 0,
  };

  world.probes.push(probe);
  if (countShot) {
    world.shotsFired += 1;
  }
  world.lastAnchor = { x: emitter.x, y: emitter.y };
  if (world.status === 'ready' || world.status === 'failed') {
    world.status = 'flying';
    world.failReason = '';
  }
  if (events) {
    events.push({ type: 'launch', x, y, vx, vy, speed: emitter.speed });
  }
  return probe;
}

/**
 * Compute gravitational + solar-wind acceleration at (x, y) for a massless probe.
 * Returns { ax, ay, potential, antigravRatio } without heap allocations via out-obj.
 */
export function sampleField(bodies, winds, x, y, out, simTime = 0) {
  let ax = 0;
  let ay = 0;
  let potential = 0;
  let posPull = 0;
  let negPush = 0;
  const G = PHYSICS.G;

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const effMass = b.type === BODY_TYPES.PULSAR ? getEffectiveMass(b, simTime) : b.mass;
    if (effMass === 0) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const soft = b.softening;
    const r2 = dx * dx + dy * dy + soft * soft;
    const invR = 1 / Math.sqrt(r2);
    const invR3 = invR / r2;
    const mu = G * effMass;
    const mag = mu * invR3;
    ax += dx * mag;
    ay += dy * mag;
    potential -= mu * invR;
    const absAcc = Math.abs(mu) / r2;
    if (mu > 0) posPull += absAcc;
    else negPush += absAcc;
  }

  for (let i = 0; i < winds.length; i++) {
    const w = winds[i];
    const dx = x - w.x;
    const dy = y - w.y;
    const c = Math.cos(-w.angle);
    const s = Math.sin(-w.angle);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const hw = w.width * 0.5;
    const hh = w.height * 0.5;
    if (lx >= -hw && lx <= hw && ly >= -hh && ly <= hh) {
      const edgeY = 1 - Math.pow(Math.abs(ly) / hh, 4);
      const eff = w.strength * Math.max(0.2, edgeY);
      ax += Math.cos(w.angle) * eff;
      ay += Math.sin(w.angle) * eff;
    }
  }

  out.ax = ax;
  out.ay = ay;
  out.potential = potential;
  out.antigravRatio = (posPull + negPush) > 1e-3 ? negPush / (posPull + negPush) : 0;
  return out;
}

/** Step dynamic N-body gravitational interactions using 4th-order Yoshida */
export function stepDynamicBodies(bodies, dt, nBodyScale = 1.0, recordTrails = true, simTime = 0) {
  let hasDynamic = false;
  for (let i = 0; i < bodies.length; i++) {
    if (bodies[i].dynamic) {
      hasDynamic = true;
      break;
    }
  }
  if (!hasDynamic) return;

  const G = PHYSICS.G * nBodyScale;
  const n = bodies.length;

  for (let s = 0; s < 4; s++) {
    const c = YOSHIDA.c[s] * dt;
    const d = YOSHIDA.d[s] * dt;

    for (let i = 0; i < n; i++) {
      const bi = bodies[i];
      if (!bi.dynamic) continue;
      bi.x += bi.vx * c;
      bi.y += bi.vy * c;
    }

    if (d !== 0) {
      for (let i = 0; i < n; i++) {
        const bi = bodies[i];
        if (!bi.dynamic) continue;
        let ax = 0;
        let ay = 0;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const bj = bodies[j];
          const bjMass = bj.type === BODY_TYPES.PULSAR ? getEffectiveMass(bj, simTime) : bj.mass;
          if (bjMass === 0) continue;
          const dx = bj.x - bi.x;
          const dy = bj.y - bi.y;
          const soft = Math.max(bi.softening, bj.softening, 18);
          const r2 = dx * dx + dy * dy + soft * soft;
          const invR3 = 1 / (r2 * Math.sqrt(r2));
          const f = G * bjMass * invR3;
          ax += dx * f;
          ay += dy * f;
        }
        bi.vx += ax * d;
        bi.vy += ay * d;
      }
    }
  }

  if (recordTrails) {
    for (let i = 0; i < n; i++) {
      const b = bodies[i];
      if (!b.dynamic || b.maxTrail <= 0) continue;
      const t = b.trail;
      const last = t.length > 0 ? t[t.length - 1] : null;
      if (!last || (b.x - last.x) ** 2 + (b.y - last.y) ** 2 >= 20) {
        t.push({ x: b.x, y: b.y });
        if (t.length > b.maxTrail) t.shift();
      }
    }
  }
}

/** Line-segment intersection returning parameter t in [0,1] along A->B, or -1 if no hit */
function segmentIntersectionT(ax, ay, bx, by, cx, cy, dx, dy) {
  const rX = bx - ax;
  const rY = by - ay;
  const sX = dx - cx;
  const sY = dy - cy;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-8) return -1;
  const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
  const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
  return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? t : -1;
}

const _fieldScratch = { ax: 0, ay: 0, potential: 0, antigravRatio: 0 };

/**
 * Advance the entire world by one fixed timestep `dt` (typically 1/120 s).
 * Emits gameplay/audio/VFX events into `events` array if provided.
 */
export function stepWorld(world, dt = PHYSICS.DT, events = null, options = null) {
  const isPrediction = options?.isPrediction ?? false;
  world.time += dt;

  // Gentle flow energy decay when idle + decaying flow chain window (> 1.8 s resets combo!)
  if (!isPrediction) {
    const activeProbes = world.probes.some(p => p.alive);
    const decay = activeProbes ? 0.032 : 0.14;
    world.flowEnergy = Math.max(0, world.flowEnergy - dt * decay);
    if (
      world.flowCombo > 0 &&
      world.lastFlowEventTime !== null &&
      world.time - world.lastFlowEventTime > PHYSICS.FLOW_COMBO_WINDOW
    ) {
      world.flowCombo = 0;
      world.lastAnchor = null;
    }
    for (let i = 0; i < world.constellationLinks.length; i++) {
      world.constellationLinks[i].age += dt;
    }
  }

  // Sandbox continuous emitter streams
  if (!isPrediction && (world.mode === 'sandbox' || world.continuousFlow)) {
    for (const em of world.emitters) {
      const interval = em.streamInterval > 0 ? em.streamInterval : (world.continuousFlow ? 1.45 : 0);
      if (interval > 0) {
        em.streamTimer += dt;
        if (em.streamTimer >= interval) {
          em.streamTimer -= interval;
          launchFromEmitter(world, em, events);
        }
      }
    }
  }

  // Decay flash timers
  if (!isPrediction) {
    for (const wh of world.wormholes) {
      if (wh.flashTime > 0) wh.flashTime = Math.max(0, wh.flashTime - dt);
    }
    for (const sp of world.splitters) {
      if (sp.flashTime > 0) sp.flashTime = Math.max(0, sp.flashTime - dt);
    }
    for (const m of world.mirrors) {
      if (m.flashTime > 0) m.flashTime = Math.max(0, m.flashTime - dt);
    }
  }

  const shouldStepOrbit = world.mode === 'sandbox' || world.liveOrbit || world.status === 'flying' || world.status === 'won' || isPrediction;
  if (shouldStepOrbit) {
    world.simTime += dt;
    stepDynamicBodies(world.bodies, dt, world.nBodyScale, !isPrediction, world.simTime);
  }

  // Sync effective pulsar masses for renderer & shader lensing
  const massTime = shouldStepOrbit ? world.simTime : (world.mode === 'sandbox' ? world.time : 0);
  for (let i = 0; i < world.bodies.length; i++) {
    const b = world.bodies[i];
    b.currentMass = b.type === BODY_TYPES.PULSAR ? getEffectiveMass(b, massTime) : b.mass;
  }

  // Integrate probes
  const subDt = dt / PHYSICS.PROBE_SUBSTEPS;
  const spawnedProbes = [];

  for (let pIdx = 0; pIdx < world.probes.length; pIdx++) {
    const p = world.probes[pIdx];
    if (!p.alive) {
      if (!isPrediction) p.deadTime = (p.deadTime || 0) + dt;
      continue;
    }

    p.age += dt;
    if (p.age > PHYSICS.MAX_PROBE_LIFETIME + 1e-6) {
      p.alive = false;
      continue;
    }

    if (p.wormholeCooldown > 0) p.wormholeCooldown = Math.max(0, p.wormholeCooldown - dt);
    for (const spId in p.splitterCooldowns) {
      p.splitterCooldowns[spId] -= dt;
      if (p.splitterCooldowns[spId] <= 0) delete p.splitterCooldowns[spId];
    }
    for (const mId in p.mirrorCooldowns) {
      p.mirrorCooldowns[mId] -= dt;
      if (p.mirrorCooldowns[mId] <= 0) delete p.mirrorCooldowns[mId];
    }

    for (let sub = 0; sub < PHYSICS.PROBE_SUBSTEPS && p.alive; sub++) {
      const prevX = p.x;
      const prevY = p.y;
      const subTime = world.simTime - (PHYSICS.PROBE_SUBSTEPS - 1 - sub) * subDt;

      // 4th-order Yoshida step for probe
      for (let s = 0; s < 4; s++) {
        const c = YOSHIDA.c[s] * subDt;
        const d = YOSHIDA.d[s] * subDt;
        p.x += p.vx * c;
        p.y += p.vy * c;
        if (d !== 0) {
          sampleField(world.bodies, world.winds, p.x, p.y, _fieldScratch, subTime);
          p.vx += _fieldScratch.ax * d;
          p.vy += _fieldScratch.ay * d;
        }
      }

      // World boundary check
      if (Math.abs(p.x) > PHYSICS.WORLD_BOUND || Math.abs(p.y) > PHYSICS.WORLD_BOUND) {
        p.alive = false;
        if (events) events.push({ type: 'escaped', x: p.x, y: p.y });
        break;
      }

      const speed = Math.hypot(p.vx, p.vy);
      if (speed > p.maxSpeed) p.maxSpeed = speed;

      // 0. Check Phase Mirrors (specular relativistic reflection!)
      for (let i = 0; i < world.mirrors.length; i++) {
        const m = world.mirrors[i];
        if (p.mirrorCooldowns[m.id]) continue;
        const perpX = -Math.sin(m.angle) * m.halfWidth;
        const perpY = Math.cos(m.angle) * m.halfWidth;
        const tHit = segmentIntersectionT(prevX, prevY, p.x, p.y, m.x - perpX, m.y - perpY, m.x + perpX, m.y + perpY);
        if (tHit >= 0) {
          const ix = prevX + (p.x - prevX) * tHit;
          const iy = prevY + (p.y - prevY) * tHit;
          const nx = Math.cos(m.angle);
          const ny = Math.sin(m.angle);
          const dot = p.vx * nx + p.vy * ny;
          // Reflect velocity across mirror plane with crisp photonic 1.5% boost
          p.vx = (p.vx - 2 * dot * nx) * 1.015;
          p.vy = (p.vy - 2 * dot * ny) * 1.015;
          const newSpd = Math.hypot(p.vx, p.vy) || 1;
          p.x = ix + (p.vx / newSpd) * 3.0;
          p.y = iy + (p.vy / newSpd) * 3.0;
          p.mirrorCooldowns[m.id] = PHYSICS.MIRROR_COOLDOWN;
          p.hueShift = (p.hueShift + 0.16) % 0.45;
          m.flashTime = 0.72;
          m.struck = true;

          // Record exact corner vertex so plasma ribbon reflects crisply
          p.trail.push({ x: ix, y: iy, speed: newSpd, antigrav: 0, age: p.age });
          const combo = recordFlowEvent(world, ix, iy, '#ff9ef5', 1.1, isPrediction);
          if (events) {
            events.push({ type: 'mirror', mirror: m, x: ix, y: iy, speed: newSpd, combo });
          }
          break;
        }
      }

      // 1. Check Celestial Body Collisions & Periapsis / Photon Sphere events
      for (let i = 0; i < world.bodies.length; i++) {
        const b = world.bodies[i];
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const dist = Math.hypot(dx, dy);

        // Relativistic photon-sphere skim boost near Black Holes
        if (b.type === BODY_TYPES.BLACK_HOLE) {
          const photonOuter = b.radius * 2.55;
          if (dist > b.radius * 1.04 && dist < photonOuter && !p.photonBoosted[b.id]) {
            p.photonBoosted[b.id] = true;
            const boost = 1.06;
            p.vx *= boost;
            p.vy *= boost;
            const combo = recordFlowEvent(world, p.x, p.y, '#ffbe5c', 1.5, isPrediction);
            if (events) {
              events.push({ type: 'photon_skim', x: p.x, y: p.y, body: b, speed, combo });
            }
          }
        }

        // Periapsis detection for musical slingshot chimes
        if (!isPrediction && events && b.mass !== 0 && dist < Math.max(b.radius * 4.5, 175)) {
          const prev = p.lastBodyDist[b.id];
          if (prev && prev.approaching && dist > prev.dist) {
            if (!prev.chimed) {
              prev.chimed = true;
              const combo = recordFlowEvent(world, p.x, p.y, b.mass < 0 ? '#38f5c7' : '#ffe394', 0.85, isPrediction);
              events.push({
                type: 'periapsis',
                x: p.x,
                y: p.y,
                body: b,
                dist: prev.dist,
                speed,
                combo,
              });
            }
          }
          p.lastBodyDist[b.id] = {
            dist,
            approaching: prev ? dist < prev.dist : true,
            chimed: prev ? prev.chimed : false,
          };
        }

        // Solid collision check (pass-through player wells & antigrav repulsors never kill!)
        if (!b.passThrough && dist < b.radius) {
          p.alive = false;
          if (events) {
            events.push({
              type: b.type === BODY_TYPES.BLACK_HOLE ? 'event_horizon' : 'impact',
              x: p.x,
              y: p.y,
              body: b,
              speed,
            });
          }
          break;
        }
      }
      if (!p.alive) break;

      // 2. Check Harmonic Gates (line segment crossing)
      for (let i = 0; i < world.gates.length; i++) {
        const g = world.gates[i];
        const perpX = -Math.sin(g.angle) * g.halfWidth;
        const perpY = Math.cos(g.angle) * g.halfWidth;
        if (segmentIntersectionT(prevX, prevY, p.x, p.y, g.x - perpX, g.y - perpY, g.x + perpX, g.y + perpY) >= 0) {
          const firstTime = !g.triggered;
          g.triggered = true;
          g.triggerTime = world.time;
          const combo = recordFlowEvent(world, p.x, p.y, '#62f5d1', 1.25, isPrediction);
          if (events) {
            events.push({ type: 'gate', gate: g, x: p.x, y: p.y, firstTime, speed, combo });
          }
        }
      }

      // 3. Check Stardust Motes
      for (let i = 0; i < world.motes.length; i++) {
        const m = world.motes[i];
        if (m.collected) continue;
        const dx = p.x - m.x;
        const dy = p.y - m.y;
        if (dx * dx + dy * dy <= (m.radius + 7) * (m.radius + 7)) {
          m.collected = true;
          m.collectTime = world.time;
          const combo = recordFlowEvent(world, m.x, m.y, '#6ceaff', 1.15, isPrediction);
          if (events) {
            const totalCollected = world.motes.filter(mt => mt.collected).length;
            events.push({ type: 'mote', mote: m, x: m.x, y: m.y, count: totalCollected, combo });
          }
        }
      }

      // 4. Check Wormhole Portals
      if (p.wormholeCooldown <= 0 && world.wormholes.length >= 2) {
        for (let i = 0; i < world.wormholes.length; i++) {
          const wh = world.wormholes[i];
          const dx = p.x - wh.x;
          const dy = p.y - wh.y;
          if (dx * dx + dy * dy <= wh.radius * wh.radius) {
            const partner = world.wormholes.find(other => other.id === wh.pairId);
            if (partner) {
              const rot = (wh.exitAngleOffset || 0) + (partner.exitAngleOffset || 0);
              const cosR = Math.cos(rot);
              const sinR = Math.sin(rot);
              const nvx = p.vx * cosR - p.vy * sinR;
              const nvy = p.vx * sinR + p.vy * cosR;
              const spd = Math.hypot(nvx, nvy) || 1;
              const ux = nvx / spd;
              const uy = nvy / spd;

              const entryX = p.x;
              const entryY = p.y;

              p.vx = nvx;
              p.vy = nvy;
              p.x = partner.x + ux * (partner.radius + 4);
              p.y = partner.y + uy * (partner.radius + 4);
              p.wormholeCooldown = PHYSICS.WORMHOLE_COOLDOWN;
              wh.flashTime = 0.75;
              partner.flashTime = 0.75;

              p.trail.push({ break: true });
              p.trail.push({ x: p.x, y: p.y, speed: spd, pot: 0, antigrav: 0, age: p.age });

              const combo = recordFlowEvent(world, p.x, p.y, '#4cc9ff', 1.35, isPrediction);
              if (events) {
                events.push({
                  type: 'wormhole',
                  from: wh,
                  to: partner,
                  entryX,
                  entryY,
                  exitX: p.x,
                  exitY: p.y,
                  combo,
                });
              }
              break;
            }
          }
        }
      }

      // 5. Check Crystal Splitters (Prisms)
      for (let i = 0; i < world.splitters.length; i++) {
        const sp = world.splitters[i];
        if (p.splitterCooldowns[sp.id]) continue;
        const dx = p.x - sp.x;
        const dy = p.y - sp.y;
        if (dx * dx + dy * dy <= sp.radius * sp.radius) {
          if (p.splitDepth < PHYSICS.MAX_SPLIT_DEPTH &&
              world.probes.length + spawnedProbes.length < PHYSICS.MAX_PROBES) {
            sp.flashTime = 0.75;
            const baseAngle = Math.atan2(p.vy, p.vx);
            const spd = Math.hypot(p.vx, p.vy);
            const count = sp.splitCount === 3 ? 3 : 2;
            const offsets = count === 3
              ? [-sp.spreadAngle, 0, sp.spreadAngle]
              : [-sp.spreadAngle * 0.5, sp.spreadAngle * 0.5];

            for (let k = 0; k < offsets.length; k++) {
              const ang = baseAngle + offsets[k];
              const vx = Math.cos(ang) * spd;
              const vy = Math.sin(ang) * spd;
              const nx = sp.x + Math.cos(ang) * (sp.radius + 3);
              const ny = sp.y + Math.sin(ang) * (sp.radius + 3);

              if (k === 0) {
                p.x = nx;
                p.y = ny;
                p.vx = vx;
                p.vy = vy;
                p.splitDepth += 1;
                p.hueShift = -0.24;
                p.splitterCooldowns[sp.id] = PHYSICS.SPLITTER_COOLDOWN;
              } else {
                const child = {
                  id: _nextProbeId++,
                  x: nx,
                  y: ny,
                  vx,
                  vy,
                  age: p.age,
                  alive: true,
                  deadTime: 0,
                  splitDepth: p.splitDepth,
                  hueShift: k === 1 ? 0.28 : 0.0,
                  wormholeCooldown: p.wormholeCooldown,
                  splitterCooldowns: { [sp.id]: PHYSICS.SPLITTER_COOLDOWN },
                  mirrorCooldowns: Object.create(null),
                  lastBodyDist: Object.create(null),
                  photonBoosted: Object.create(null),
                  maxSpeed: p.maxSpeed,
                  trail: [
                    { x: sp.x, y: sp.y, speed: spd, pot: 0, antigrav: 0, age: p.age },
                    { x: nx, y: ny, speed: spd, pot: 0, antigrav: 0, age: p.age },
                  ],
                  trailAccum: 0,
                };
                spawnedProbes.push(child);
              }
            }

            const combo = recordFlowEvent(world, sp.x, sp.y, '#d6b6ff', 1.4, isPrediction);
            if (events) {
              events.push({ type: 'split', splitter: sp, x: sp.x, y: sp.y, count, combo });
            }
          }
        }
      }

      // 6. Check Solstice Beacons (Targets) & track closest approach to unlit beacons
      for (let i = 0; i < world.beacons.length; i++) {
        const beacon = world.beacons[i];
        const dx = p.x - beacon.x;
        const dy = p.y - beacon.y;
        const dist2 = dx * dx + dy * dy;
        const captureR = beacon.radius + 6;
        if (dist2 <= captureR * captureR) {
          if (!beacon.ignited) {
            beacon.ignited = true;
            beacon.igniteTime = world.time;
            if (!isPrediction && world._closestByBeacon) {
              delete world._closestByBeacon[beacon.id];
            }
            const combo = recordFlowEvent(world, beacon.x, beacon.y, '#ffe394', 1.8, isPrediction);
            if (events) {
              events.push({ type: 'beacon_ignite', beacon, x: beacon.x, y: beacon.y, speed, combo });
            }
          }
        } else if (!isPrediction && !beacon.ignited) {
          const centerDist = Math.sqrt(dist2);
          const missDist = Math.max(0, centerDist - captureR);
          if (!world._closestByBeacon) world._closestByBeacon = Object.create(null);
          const prev = world._closestByBeacon[beacon.id];
          if (!prev || missDist < prev.minDist) {
            world._closestByBeacon[beacon.id] = {
              minDist: missDist,
              centerDist,
              x: p.x,
              y: p.y,
              beaconId: beacon.id,
              beaconX: beacon.x,
              beaconY: beacon.y,
              beaconRadius: beacon.radius,
            };
          }
        }
      }
    }

    // Record probe trail sample
    if (p.alive) {
      const last = p.trail[p.trail.length - 1];
      const dist2 = (!last || last.break) ? 999 : (p.x - last.x) ** 2 + (p.y - last.y) ** 2;
      if (dist2 >= 8) {
        sampleField(world.bodies, world.winds, p.x, p.y, _fieldScratch, world.simTime);
        p.trail.push({
          x: p.x,
          y: p.y,
          speed: Math.hypot(p.vx, p.vy),
          antigrav: _fieldScratch.antigravRatio,
          pot: _fieldScratch.potential,
          age: p.age,
        });
        if (p.trail.length > 460) p.trail.shift();
      }
    }
  }

  for (const child of spawnedProbes) {
    world.probes.push(child);
  }

  if (!isPrediction && world.beacons.length > 0) {
    refreshClosestApproach(world);
  }

  // Evaluate campaign / drift victory or end-of-flight
  if ((world.mode === 'campaign' || world.mode === 'drift') && world.status === 'flying') {
    const allBeaconsLit = world.beacons.length > 0 && world.beacons.every(b => b.ignited);
    const allRequiredGates = world.gates.every(g => !g.required || g.triggered);
    const allRequiredMirrors = world.mirrors.every(m => !m.required || m.struck);

    if (allBeaconsLit && allRequiredGates && allRequiredMirrors) {
      world.status = 'won';
      world.winTime = world.time;
      world.nearMissMarker = null;
      if (!isPrediction) world.flowEnergy = 1.0;
      if (events) {
        events.push({ type: 'sector_complete', world });
      }
    } else if (!world.continuousFlow && world.probes.length > 0 && world.probes.every(p => !p.alive)) {
      world.status = 'failed';
      const bestMiss = !isPrediction ? refreshClosestApproach(world) : null;
      world.nearMissMarker =
        bestMiss && bestMiss.minDist <= PHYSICS.NEAR_MISS_MAX_DIST
          ? { ...bestMiss }
          : null;
      if (allBeaconsLit && !allRequiredGates) {
        world.failReason = 'Ignited beacon, but missed a required Harmonic Gate.';
      } else if (allBeaconsLit && !allRequiredMirrors) {
        world.failReason = 'Ignited beacon, but missed a required resonant Phase Mirror.';
      } else {
        world.failReason = 'Signal lost before igniting all Solstice Beacons.';
      }
      if (events) {
        events.push({
          type: 'flight_ended',
          reason: world.failReason,
          closestApproach: bestMiss,
        });
      }
    }
  }

  // Prune faded dead probes promptly in sandbox / continuous flow so dead ribbons never pile up into haze
  if ((world.mode === 'sandbox' || world.continuousFlow) && world.probes.length > 0) {
    world.probes = world.probes.filter(p => p.alive || (p.deadTime || 0) < 0.9);
  }
}

/**
 * Predict exact future trajectories for all emitters in lockstep with moving/orbiting bodies,
 * breathing pulsars, phase mirrors, wormholes, and splitters!
 *
 * `paths[].points` is the on-screen trail, which keeps only its most recent samples. Pass
 * `{ track: true }` to also get `track`: the first probe's position on every physics step,
 * from launch (index === step). The Cosmic Drift generator anchors beacons and motes on it.
 */
export function predictTrajectory(world, maxSteps = PHYSICS.PREDICT_STEPS, options = {}) {
  if (!world.emitters || world.emitters.length === 0) {
    return {
      paths: [], hitBeacons: new Set(), hitGates: new Set(), hitMotes: new Set(),
      impacts: [], periapses: [], reflections: [], events: [],
      mechanics: { photonSkim: 0, wormholeUsed: 0, mirrorBounce: 0, prismSplit: 0, gatesHit: 0, motesHit: 0 },
      photonSkim: false, wormholeUsed: false, mirrorBounce: false, prismSplit: false,
      gatesHit: 0, steps: 0, winStep: -1, willWin: false, track: [],
    };
  }

  const sim = {
    mode: 'campaign',
    status: 'flying',
    time: world.time || 0,
    simTime: world.simTime || 0,
    shotsFired: 0,
    nBodyScale: world.nBodyScale,
    flowCombo: 0,
    maxFlowCombo: 0,
    flowEnergy: 0,
    constellationLinks: [],
    lastAnchor: null,
    bodies: world.bodies.map(b => ({
      ...b,
      x: b.x,
      y: b.y,
      vx: b.vx,
      vy: b.vy,
      currentMass: b.type === BODY_TYPES.PULSAR ? getEffectiveMass(b, world.simTime || 0) : b.mass,
      trail: [],
    })),
    emitters: world.emitters.map(e => ({ ...e })),
    beacons: world.beacons.map(b => ({ ...b, ignited: false, igniteTime: 0 })),
    wormholes: world.wormholes.map(w => ({ ...w, flashTime: 0 })),
    splitters: world.splitters.map(s => ({ ...s, flashTime: 0 })),
    gates: world.gates.map(g => ({ ...g, triggered: false, triggerTime: 0 })),
    mirrors: world.mirrors.map(m => ({ ...m, flashTime: 0, struck: false })),
    winds: world.winds,
    motes: world.motes.map(m => ({ ...m, collected: false, collectTime: 0 })),
    probes: [],
    ghostTrails: [],
  };

  for (const em of sim.emitters) {
    launchFromEmitter(sim, em, null);
  }

  const events = [];
  const impacts = [];
  const periapses = [];
  const reflections = [];
  // Compact mechanic log of the whole flight (QA Solver v2 verifies required mechanics from this
  // instead of re-implementing any physics): { type, step, x, y, id }
  const flightEvents = [];
  const mechanics = { photonSkim: 0, wormholeUsed: 0, mirrorBounce: 0, prismSplit: 0, gatesHit: 0, motesHit: 0 };
  let steps = 0;
  let winStep = -1;
  const track = [];
  const leadProbe = options.track ? sim.probes[0] : null;

  for (let step = 0; step < maxSteps; step++) {
    events.length = 0;
    stepWorld(sim, PHYSICS.DT, events, { isPrediction: true });
    steps = step + 1;
    if (leadProbe && leadProbe.alive) track.push({ x: leadProbe.x, y: leadProbe.y });
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'impact':
        case 'event_horizon':
          impacts.push({ x: ev.x, y: ev.y, type: ev.type });
          flightEvents.push({ type: ev.type, step, x: ev.x, y: ev.y, id: ev.body.id });
          break;
        case 'photon_skim':
          periapses.push({ x: ev.x, y: ev.y, type: 'photon' });
          mechanics.photonSkim += 1;
          flightEvents.push({ type: 'photon_skim', step, x: ev.x, y: ev.y, id: ev.body.id });
          break;
        case 'mirror':
          reflections.push({ x: ev.x, y: ev.y });
          mechanics.mirrorBounce += 1;
          flightEvents.push({ type: 'mirror', step, x: ev.x, y: ev.y, id: ev.mirror.id });
          break;
        case 'wormhole':
          mechanics.wormholeUsed += 1;
          flightEvents.push({ type: 'wormhole', step, x: ev.entryX, y: ev.entryY, id: ev.from.id });
          break;
        case 'split':
          mechanics.prismSplit += 1;
          flightEvents.push({ type: 'split', step, x: ev.x, y: ev.y, id: ev.splitter.id });
          break;
        case 'gate':
          if (ev.firstTime) {
            mechanics.gatesHit += 1;
            flightEvents.push({ type: 'gate', step, x: ev.x, y: ev.y, id: ev.gate.id });
          }
          break;
        case 'mote':
          mechanics.motesHit += 1;
          flightEvents.push({ type: 'mote', step, x: ev.x, y: ev.y, id: ev.mote.id });
          break;
        case 'beacon_ignite':
          flightEvents.push({ type: 'beacon_ignite', step, x: ev.x, y: ev.y, id: ev.beacon.id });
          break;
        case 'escaped':
          flightEvents.push({ type: 'escaped', step, x: ev.x, y: ev.y, id: null });
          break;
        default:
          break;
      }
    }
    if (sim.status === 'won') {
      winStep = step;
      break;
    }
    if (sim.probes.every(p => !p.alive)) break;
  }

  const hitBeacons = new Set(sim.beacons.filter(b => b.ignited).map(b => b.id));
  const hitGates = new Set(sim.gates.filter(g => g.triggered).map(g => g.id));
  const hitMotes = new Set(sim.motes.filter(m => m.collected).map(m => m.id));

  return {
    paths: sim.probes.map(p => ({
      points: p.trail,
      hueShift: p.hueShift,
      alive: p.alive,
    })),
    hitBeacons,
    hitGates,
    hitMotes,
    impacts,
    periapses,
    reflections,
    events: flightEvents,
    mechanics,
    photonSkim: mechanics.photonSkim > 0,
    wormholeUsed: mechanics.wormholeUsed > 0,
    mirrorBounce: mechanics.mirrorBounce > 0,
    prismSplit: mechanics.prismSplit > 0,
    gatesHit: mechanics.gatesHit,
    steps,
    winStep,
    track,
    willWin: sim.status === 'won',
  };
}

/**
 * Helper: compute exact circular orbital velocity vector for a body placed at (x, y)
 * relative to the dominant central mass in `bodies`.
 */
export function computeCircularOrbitVelocity(bodies, x, y, clockwise = false, nBodyScale = 1.0) {
  let best = null;
  let bestInfluence = 0;
  for (const b of bodies) {
    if (b.mass <= 0) continue;
    const dx = x - b.x;
    const dy = y - b.y;
    const r = Math.hypot(dx, dy);
    if (r < 25) continue;
    const infl = b.mass / (r * r);
    if (infl > bestInfluence) {
      bestInfluence = infl;
      best = b;
    }
  }
  if (!best) return { vx: 0, vy: 0, host: null };
  const dx = x - best.x;
  const dy = y - best.y;
  const r = Math.hypot(dx, dy);
  const v = Math.sqrt((PHYSICS.G * nBodyScale * best.mass) / r);
  const dir = clockwise ? -1 : 1;
  return {
    vx: best.vx + (-dy / r) * v * dir,
    vy: best.vy + (dx / r) * v * dir,
    host: best,
  };
}

/**
 * Resolve one predicted path into drawable/analyzable samples `{ x, y, age, dist }` (or `{ break: true }`).
 * Shared between `OverlayRenderer` and `analyzeHarmonicFocus` so visual & audio horizons match identically.
 */
export function resolvePreviewSamples(prediction, idx) {
  const out = [];
  if (!prediction || !prediction.paths || !prediction.paths[idx]) return out;
  let dist = 0;
  let prev = null;
  const push = (x, y, age, jump = false) => {
    if (jump) out.push({ break: true });
    else if (prev) dist += Math.hypot(x - prev.x, y - prev.y);
    prev = { x, y, age, dist };
    out.push(prev);
  };
  const track = prediction.track;
  if (idx === 0 && track && track.length > 1) {
    for (let i = 0; i < track.length; i++) {
      const { x, y } = track[i];
      // Only a portal can move the probe further than this in 1/120 s
      const jump = prev !== null && Math.hypot(x - prev.x, y - prev.y) > 34;
      push(x, y, (i + 1) * PHYSICS.DT, jump);
    }
    return out;
  }
  let jump = false;
  for (const pt of (prediction.paths[idx].points || [])) {
    if (pt.break) jump = true;
    else {
      push(pt.x, pt.y, pt.age ?? 0, jump);
      jump = false;
    }
  }
  return out;
}

/**
 * Stargazer short-preview cutoff: ends at `PREVIEW.STARGAZER_LEN` (600 u)
 * or at the first prism split, wormhole transit, or phase mirror reflection.
 */
export function computeStargazerCut(samples, events = []) {
  let lastBeforeBreak = null;
  const stops = events.filter(ev => ev.type === 'split' || ev.type === 'mirror' || ev.type === 'wormhole');
  for (const pt of samples) {
    if (pt.break) return lastBeforeBreak || { dist: PREVIEW.STARGAZER_LEN, age: Infinity };
    const hitEv = stops.find(
      ev => Math.abs((ev.step + 1) * PHYSICS.DT - pt.age) < PHYSICS.DT * 2.6 &&
        Math.hypot(ev.x - pt.x, ev.y - pt.y) < 40
    );
    if (hitEv) {
      if (hitEv.type === 'wormhole' && lastBeforeBreak) {
        return { dist: Math.min(lastBeforeBreak.dist, PREVIEW.STARGAZER_LEN), age: lastBeforeBreak.age };
      }
      return { dist: Math.min(pt.dist, PREVIEW.STARGAZER_LEN), age: pt.age };
    }
    if (pt.dist >= PREVIEW.STARGAZER_LEN) {
      return { dist: PREVIEW.STARGAZER_LEN, age: pt.age };
    }
    lastBeforeBreak = { dist: pt.dist, age: pt.age };
  }
  return { dist: PREVIEW.STARGAZER_LEN, age: Infinity };
}

/** Smooth C1 Hermite proximity curve: 1.0 at <= innerDist, 0.0 at >= outerDist */
function smoothProximityCurve(dist, innerDist, outerDist) {
  if (!Number.isFinite(dist) || dist >= outerDist) return 0;
  if (dist <= innerDist) return 1;
  const t = (outerDist - dist) / (outerDist - innerDist);
  return t * t * (3 - 2 * t);
}

/** Squared Euclidean distance from point P to segment A->B */
function pointToSegmentDistSq(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy;
  if (len2 <= 1e-12) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  let t = ((px - ax) * vx + (py - ay) * vy) / len2;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = px - (ax + vx * t);
  const dy = py - (ay + vy * t);
  return dx * dx + dy * dy;
}

/** Minimum Euclidean distance between two line segments A->B and C->D */
function segmentToSegmentDist(ax, ay, bx, by, cx, cy, dx, dy) {
  if (segmentIntersectionT(ax, ay, bx, by, cx, cy, dx, dy) >= 0) return 0;
  const d1 = pointToSegmentDistSq(ax, ay, cx, cy, dx, dy);
  const d2 = pointToSegmentDistSq(bx, by, cx, cy, dx, dy);
  const d3 = pointToSegmentDistSq(cx, cy, ax, ay, bx, by);
  const d4 = pointToSegmentDistSq(dx, dy, ax, ay, bx, by);
  return Math.sqrt(Math.min(d1, d2, d3, d4));
}

/**
 * Pure, zero-DOM continuous Harmonic Focus analyzer for additive chord sculpting.
 *
 * Strictly anti-spoiler: NEVER reads `prediction.willWin` (or `winStep` / `hitBeacons`).
 * Measures continuous geometric proximity of the predicted trajectory to Stardust Motes,
 * Required Harmonic Gates, Required Phase Mirrors, and Solstice Beacons (with a gentle
 * plateau outside the exact beacon capture radius), and strictly enforces Stargazer cutoffs.
 */
export function analyzeHarmonicFocus(world, prediction, options = {}) {
  const empty = {
    moteProximities: [],
    moteLevels: [],
    alignedMotes: 0,
    mechanicProximities: [],
    mechanicLevels: [],
    alignedMechanics: 0,
    beaconProximities: [],
    beaconFocus: 0,
    chordStrength: 0,
    voiceLevels: [0, 0, 0, 0, 0],
    alignedIds: [],
  };
  if (!world || !prediction || !Array.isArray(prediction.paths) || prediction.paths.length === 0) {
    return empty;
  }

  const stargazer = Boolean(options?.stargazer);
  const leads = Math.max(1, world.emitters?.length || 1);
  const pathCount = stargazer
    ? Math.min(leads, prediction.paths.length)
    : prediction.paths.length;

  // Flat array of evaluated segments [ax, ay, bx, by, ...]
  const segs = [];
  const events = Array.isArray(prediction.events) ? prediction.events : [];

  for (let idx = 0; idx < pathCount; idx++) {
    const pts = resolvePreviewSamples(prediction, idx);
    if (pts.length < 2) continue;
    const cut = stargazer ? computeStargazerCut(pts, events) : null;

    let prev = null;
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      if (cur.break) {
        if (stargazer) break;
        prev = null;
        continue;
      }
      if (prev) {
        if (cut && prev.dist >= cut.dist) break;
        if (cut && cur.dist > cut.dist) {
          const span = Math.max(1e-9, cur.dist - prev.dist);
          const t = Math.max(0, Math.min(1, (cut.dist - prev.dist) / span));
          segs.push(prev.x, prev.y, prev.x + (cur.x - prev.x) * t, prev.y + (cur.y - prev.y) * t);
          break;
        }
        segs.push(prev.x, prev.y, cur.x, cur.y);
        if (cut && cur.dist >= cut.dist) break;
      }
      prev = cur;
    }
  }

  if (segs.length === 0) return empty;

  const minPointDist = (px, py) => {
    let bestSq = Infinity;
    for (let i = 0; i < segs.length; i += 4) {
      const dSq = pointToSegmentDistSq(px, py, segs[i], segs[i + 1], segs[i + 2], segs[i + 3]);
      if (dSq < bestSq) bestSq = dSq;
      if (bestSq <= 1e-6) return 0;
    }
    return Math.sqrt(bestSq);
  };

  const minSegDist = (cx, cy, dx, dy) => {
    let best = Infinity;
    for (let i = 0; i < segs.length; i += 4) {
      const d = segmentToSegmentDist(segs[i], segs[i + 1], segs[i + 2], segs[i + 3], cx, cy, dx, dy);
      if (d < best) best = d;
      if (best <= 1e-6) return 0;
    }
    return best;
  };

  const alignedIds = [];

  // 1. Stardust Motes (1.0 at <= 22 u, smooth down to 0 at >= 95 u)
  const moteProximities = [];
  const moteLevels = [];
  let alignedMotes = 0;
  for (const m of (world.motes || [])) {
    const d = minPointDist(m.x, m.y);
    const level = smoothProximityCurve(d, HARMONIC_FOCUS.MOTE_ALIGNED_DIST, HARMONIC_FOCUS.MOTE_OUTER_DIST);
    const aligned = level >= HARMONIC_FOCUS.ALIGNED_THRESHOLD;
    if (aligned) {
      alignedMotes += 1;
      alignedIds.push(m.id);
    }
    moteLevels.push(level);
    moteProximities.push({ id: m.id, level, aligned, x: m.x, y: m.y, minDist: d });
  }

  // 2. Required Harmonic Gates & Required Phase Mirrors (1.0 at <= 20 u, smooth down to 0 at >= 90 u)
  const mechanicProximities = [];
  const mechanicLevels = [];
  let alignedMechanics = 0;

  for (const g of (world.gates || [])) {
    if (!g.required) continue;
    const perpX = -Math.sin(g.angle) * g.halfWidth;
    const perpY = Math.cos(g.angle) * g.halfWidth;
    const d = minSegDist(g.x - perpX, g.y - perpY, g.x + perpX, g.y + perpY);
    const level = smoothProximityCurve(d, HARMONIC_FOCUS.MECHANIC_ALIGNED_DIST, HARMONIC_FOCUS.MECHANIC_OUTER_DIST);
    const aligned = level >= HARMONIC_FOCUS.ALIGNED_THRESHOLD;
    if (aligned) {
      alignedMechanics += 1;
      alignedIds.push(g.id);
    }
    mechanicLevels.push(level);
    mechanicProximities.push({ id: g.id, kind: 'gate', level, aligned, x: g.x, y: g.y, minDist: d });
  }

  for (const m of (world.mirrors || [])) {
    if (!m.required) continue;
    const perpX = -Math.sin(m.angle) * m.halfWidth;
    const perpY = Math.cos(m.angle) * m.halfWidth;
    const d = minSegDist(m.x - perpX, m.y - perpY, m.x + perpX, m.y + perpY);
    const level = smoothProximityCurve(d, HARMONIC_FOCUS.MECHANIC_ALIGNED_DIST, HARMONIC_FOCUS.MECHANIC_OUTER_DIST);
    const aligned = level >= HARMONIC_FOCUS.ALIGNED_THRESHOLD;
    if (aligned) {
      alignedMechanics += 1;
      alignedIds.push(m.id);
    }
    mechanicLevels.push(level);
    mechanicProximities.push({ id: m.id, kind: 'mirror', level, aligned, x: m.x, y: m.y, minDist: d });
  }

  // 3. Beacons (anti-spoiler plateau outside capture radius: 36 u min, >= radius + 10, smooth from 165 u)
  const beaconProximities = [];
  let beaconSum = 0;
  const beacons = world.beacons || [];
  for (const bc of beacons) {
    const d = minPointDist(bc.x, bc.y);
    const plateauDist = Math.max(
      HARMONIC_FOCUS.BEACON_MIN_PLATEAU_DIST,
      (bc.radius || 26) + HARMONIC_FOCUS.BEACON_RADIUS_PAD
    );
    const level = smoothProximityCurve(d, plateauDist, HARMONIC_FOCUS.BEACON_OUTER_DIST);
    beaconSum += level;
    beaconProximities.push({ id: bc.id, level, x: bc.x, y: bc.y, minDist: d, plateauDist });
  }
  const beaconFocus = beacons.length > 0 ? beaconSum / beacons.length : 0;

  // 4. The five chord voices, shared 1:1 by the synth and the visual chord meter:
  //    three closest motes (descending, so the chord builds from the root), mechanics, beacons
  const [m0 = 0, m1 = 0, m2 = 0] = [...moteLevels].sort((a, b) => b - a);
  const mechCount = mechanicLevels.length;
  const mechLevel = mechCount > 0
    ? 0.5 * Math.max(...mechanicLevels) + 0.5 * (mechanicLevels.reduce((a, b) => a + b, 0) / mechCount)
    : 0;
  const voiceLevels = [m0, m1, m2, mechLevel, beaconFocus];

  // 5. Overall smooth blended chord resonance (0..1)
  let weightSum = 0;
  let scoreSum = 0;
  if (moteLevels.length > 0) {
    const moteAvg = moteLevels.reduce((a, b) => a + b, 0) / moteLevels.length;
    scoreSum += moteAvg * 0.45;
    weightSum += 0.45;
  }
  if (mechanicLevels.length > 0) {
    const mechAvg = mechanicLevels.reduce((a, b) => a + b, 0) / mechanicLevels.length;
    scoreSum += mechAvg * 0.25;
    weightSum += 0.25;
  }
  if (beacons.length > 0) {
    scoreSum += beaconFocus * 0.35;
    weightSum += 0.35;
  }
  const chordStrength = weightSum > 0 ? Math.max(0, Math.min(1, scoreSum / weightSum)) : 0;

  return {
    moteProximities,
    moteLevels,
    alignedMotes,
    mechanicProximities,
    mechanicLevels,
    alignedMechanics,
    beaconProximities,
    beaconFocus,
    chordStrength,
    voiceLevels,
    alignedIds,
  };
}
