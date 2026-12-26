/**
 * ANTIGRAVITY: SOLSTICE — Symplectic N-Body & Orbital Ballistics Engine
 *
 * Uses 4th-order Yoshida symplectic integration for both moving celestial bodies
 * and light-probes, ensuring rock-solid energy conservation, exact deterministic
 * trajectory prediction (even across live orbiting binaries & 3-body systems),
 * wormholes, crystal splitters, harmonic gates, solar wind, and antigravity wells.
 */

import { PHYSICS, BODY_TYPES, YOSHIDA } from './constants.js';

let _nextProbeId = 1;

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
    minMass: b.minMass ?? (b.type === BODY_TYPES.REPULSOR ? -4.5 : 0.4),
    maxMass: b.maxMass ?? (b.type === BODY_TYPES.REPULSOR ? -0.4 : 4.5),
    radius: b.radius ?? 30,
    softening: b.softening ?? (
      (b.type === BODY_TYPES.WELL || b.type === BODY_TYPES.REPULSOR)
        ? PHYSICS.NODE_SOFTENING
        : PHYSICS.DEFAULT_SOFTENING
    ),
    dynamic: Boolean(b.dynamic),
    movable: Boolean(b.movable),
    passThrough: b.passThrough ?? (b.type === BODY_TYPES.WELL || b.type === BODY_TYPES.REPULSOR),
    spectral: b.spectral || defaultSpectral(b.type),
    spin: b.spin ?? (b.type === BODY_TYPES.BLACK_HOLE ? 1.4 : 0.35),
    trail: [],
    maxTrail: b.dynamic ? 220 : 0,
    label: b.label || '',
    // For harmonic tone pitch mapping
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
    streamInterval: e.streamInterval ?? 0, // 0 = manual launch, >0 = sandbox continuous pulse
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
    angle: g.angle ?? 0, // normal direction of travel
    halfWidth: g.halfWidth ?? 44,
    required: g.required ?? true,
    noteIndex: g.noteIndex ?? idx,
    triggered: false,
    triggerTime: 0,
    movable: Boolean(g.movable),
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
    title: config.title || 'Untitled Sector',
    subtitle: config.subtitle || '',
    hint: config.hint || '',
    mode: config.mode || 'campaign', // 'campaign' | 'sandbox'
    parNodes: config.parNodes ?? 2,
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
    winds,
    motes,
    probes: [],
    ghostTrails: [],
    time: 0,
    simTime: 0,
    shotsFired: 0,
    status: 'ready', // 'ready' | 'flying' | 'won' | 'failed'
    failReason: '',
    winTime: 0,
    nBodyScale: config.nBodyScale ?? 1.0,
    liveOrbit: Boolean(config.liveOrbit),
    ambientScale: config.ambientScale || 'solstice',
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

  world.probes = [];
  world.simTime = 0;
  world.status = 'ready';
  world.failReason = '';
  world.winTime = 0;
}

/** Spawn a light-probe from an emitter */
export function launchFromEmitter(world, emitter, events = null) {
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
    splitDepth: 0,
    hueShift: 0,
    wormholeCooldown: 0,
    splitterCooldowns: Object.create(null),
    lastBodyDist: Object.create(null),
    photonBoosted: Object.create(null),
    maxSpeed: emitter.speed,
    trail: [{ x, y, speed: emitter.speed, pot: 0, age: 0 }],
    trailAccum: 0,
  };

  world.probes.push(probe);
  world.shotsFired += 1;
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
export function sampleField(bodies, winds, x, y, out) {
  let ax = 0;
  let ay = 0;
  let potential = 0;
  let posPull = 0;
  let negPush = 0;
  const G = PHYSICS.G;

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.mass === 0) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const soft = b.softening;
    const r2 = dx * dx + dy * dy + soft * soft;
    const invR = 1 / Math.sqrt(r2);
    const invR3 = invR / r2;
    const mu = G * b.mass;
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
      // Smooth edge taper near lateral boundaries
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
export function stepDynamicBodies(bodies, dt, nBodyScale = 1.0, recordTrails = true) {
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

    // Drift dynamic bodies
    for (let i = 0; i < n; i++) {
      const bi = bodies[i];
      if (!bi.dynamic) continue;
      bi.x += bi.vx * c;
      bi.y += bi.vy * c;
    }

    if (d !== 0) {
      // Kick dynamic bodies from all massive bodies (static and dynamic)
      for (let i = 0; i < n; i++) {
        const bi = bodies[i];
        if (!bi.dynamic) continue;
        let ax = 0;
        let ay = 0;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const bj = bodies[j];
          if (bj.mass === 0) continue;
          const dx = bj.x - bi.x;
          const dy = bj.y - bi.y;
          const soft = Math.max(bi.softening, bj.softening, 18);
          const r2 = dx * dx + dy * dy + soft * soft;
          const invR3 = 1 / (r2 * Math.sqrt(r2));
          const f = G * bj.mass * invR3;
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
      if (!last || (b.x - last.x) ** 2 + (b.y - last.y) ** 2 >= 25) {
        t.push({ x: b.x, y: b.y });
        if (t.length > b.maxTrail) t.shift();
      }
    }
  }
}

/** Line-segment intersection check used for Harmonic Gates */
function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const rX = bx - ax;
  const rY = by - ay;
  const sX = dx - cx;
  const sY = dy - cy;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-8) return false;
  const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
  const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

const _fieldScratch = { ax: 0, ay: 0, potential: 0, antigravRatio: 0 };

/**
 * Advance the entire world by one fixed timestep `dt` (typically 1/120 s).
 * Emits gameplay/audio/VFX events into `events` array if provided.
 */
export function stepWorld(world, dt = PHYSICS.DT, events = null, options = null) {
  const isPrediction = options?.isPrediction ?? false;
  world.time += dt;

  // Sandbox continuous emitter streams
  if (!isPrediction && world.mode === 'sandbox') {
    for (const em of world.emitters) {
      if (em.streamInterval > 0) {
        em.streamTimer += dt;
        if (em.streamTimer >= em.streamInterval) {
          em.streamTimer -= em.streamInterval;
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
  }

  const shouldStepOrbit = world.mode === 'sandbox' || world.liveOrbit || world.status === 'flying' || world.status === 'won' || isPrediction;
  if (shouldStepOrbit) {
    world.simTime += dt;
    stepDynamicBodies(world.bodies, dt, world.nBodyScale, !isPrediction);
  }

  // Integrate probes
  const subDt = dt / PHYSICS.PROBE_SUBSTEPS;
  const spawnedProbes = [];

  for (let pIdx = 0; pIdx < world.probes.length; pIdx++) {
    const p = world.probes[pIdx];
    if (!p.alive) continue;

    p.age += dt;
    if (p.age > PHYSICS.MAX_PROBE_LIFETIME) {
      p.alive = false;
      continue;
    }

    if (p.wormholeCooldown > 0) p.wormholeCooldown = Math.max(0, p.wormholeCooldown - dt);
    for (const spId in p.splitterCooldowns) {
      p.splitterCooldowns[spId] -= dt;
      if (p.splitterCooldowns[spId] <= 0) delete p.splitterCooldowns[spId];
    }

    for (let sub = 0; sub < PHYSICS.PROBE_SUBSTEPS && p.alive; sub++) {
      const prevX = p.x;
      const prevY = p.y;

      // 4th-order Yoshida step for probe
      for (let s = 0; s < 4; s++) {
        const c = YOSHIDA.c[s] * subDt;
        const d = YOSHIDA.d[s] * subDt;
        p.x += p.vx * c;
        p.y += p.vy * c;
        if (d !== 0) {
          sampleField(world.bodies, world.winds, p.x, p.y, _fieldScratch);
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
            // Subtle frame-dragging slingshot energy kick
            const boost = 1.06;
            p.vx *= boost;
            p.vy *= boost;
            if (events) {
              events.push({ type: 'photon_skim', x: p.x, y: p.y, body: b, speed });
            }
          }
        }

        // Periapsis detection for musical slingshot chimes
        if (!isPrediction && events && b.mass !== 0 && dist < Math.max(b.radius * 4.5, 175)) {
          const prev = p.lastBodyDist[b.id];
          if (prev && prev.approaching && dist > prev.dist) {
            if (!prev.chimed) {
              prev.chimed = true;
              events.push({
                type: 'periapsis',
                x: p.x,
                y: p.y,
                body: b,
                dist: prev.dist,
                speed,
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
        const gx1 = g.x - perpX;
        const gy1 = g.y - perpY;
        const gx2 = g.x + perpX;
        const gy2 = g.y + perpY;

        if (segmentsIntersect(prevX, prevY, p.x, p.y, gx1, gy1, gx2, gy2)) {
          const firstTime = !g.triggered;
          g.triggered = true;
          g.triggerTime = world.time;
          if (events) {
            events.push({ type: 'gate', gate: g, x: p.x, y: p.y, firstTime, speed });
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
          if (events) {
            const totalCollected = world.motes.filter(mt => mt.collected).length;
            events.push({ type: 'mote', mote: m, x: m.x, y: m.y, count: totalCollected });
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
              wh.flashTime = 0.65;
              partner.flashTime = 0.65;

              // Insert a discontinuity break in trail so ribbon doesn't draw a straight line across map
              p.trail.push({ break: true });
              p.trail.push({ x: p.x, y: p.y, speed: spd, pot: 0, age: p.age });

              if (events) {
                events.push({
                  type: 'wormhole',
                  from: wh,
                  to: partner,
                  entryX,
                  entryY,
                  exitX: p.x,
                  exitY: p.y,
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
            sp.flashTime = 0.65;
            const baseAngle = Math.atan2(p.vy, p.vx);
            const spd = Math.hypot(p.vx, p.vy);
            const count = sp.splitCount === 3 ? 3 : 2;
            const offsets = count === 3
              ? [-sp.spreadAngle, 0, sp.spreadAngle]
              : [-sp.spreadAngle * 0.5, sp.spreadAngle * 0.5];

            // Turn current probe into branch 0, spawn remaining branches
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
                p.hueShift = -0.18;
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
                  splitDepth: p.splitDepth,
                  hueShift: k === 1 ? 0.22 : 0.0,
                  wormholeCooldown: p.wormholeCooldown,
                  splitterCooldowns: { [sp.id]: PHYSICS.SPLITTER_COOLDOWN },
                  lastBodyDist: Object.create(null),
                  photonBoosted: Object.create(null),
                  maxSpeed: p.maxSpeed,
                  trail: [{ x: sp.x, y: sp.y, speed: spd, pot: 0, age: p.age }, { x: nx, y: ny, speed: spd, pot: 0, age: p.age }],
                  trailAccum: 0,
                };
                spawnedProbes.push(child);
              }
            }

            if (events) {
              events.push({ type: 'split', splitter: sp, x: sp.x, y: sp.y, count });
            }
          }
        }
      }

      // 6. Check Solstice Beacons (Targets)
      for (let i = 0; i < world.beacons.length; i++) {
        const beacon = world.beacons[i];
        const dx = p.x - beacon.x;
        const dy = p.y - beacon.y;
        if (dx * dx + dy * dy <= (beacon.radius + 6) * (beacon.radius + 6)) {
          if (!beacon.ignited) {
            beacon.ignited = true;
            beacon.igniteTime = world.time;
            if (events) {
              events.push({ type: 'beacon_ignite', beacon, x: beacon.x, y: beacon.y, speed });
            }
          }
          // Probe passes gracefully through ignited beacon in multi-beacon levels OR terminates if single
          // Allowing pass-through lets one continuous elegant arc ignite sequential beacons!
        }
      }
    }

    // Record probe trail sample
    if (p.alive) {
      const last = p.trail[p.trail.length - 1];
      const dist2 = (!last || last.break) ? 999 : (p.x - last.x) ** 2 + (p.y - last.y) ** 2;
      if (dist2 >= 9) {
        sampleField(world.bodies, world.winds, p.x, p.y, _fieldScratch);
        p.trail.push({
          x: p.x,
          y: p.y,
          speed: Math.hypot(p.vx, p.vy),
          antigrav: _fieldScratch.antigravRatio,
          age: p.age,
        });
        if (p.trail.length > 420) p.trail.shift();
      }
    }
  }

  for (const child of spawnedProbes) {
    world.probes.push(child);
  }

  // Evaluate campaign victory / end-of-flight
  if (world.mode === 'campaign' && world.status === 'flying') {
    const allBeaconsLit = world.beacons.length > 0 && world.beacons.every(b => b.ignited);
    const allRequiredGates = world.gates.every(g => !g.required || g.triggered);

    if (allBeaconsLit && allRequiredGates) {
      world.status = 'won';
      world.winTime = world.time;
      if (events) {
        events.push({ type: 'sector_complete', world });
      }
    } else if (world.probes.length > 0 && world.probes.every(p => !p.alive)) {
      world.status = 'failed';
      if (allBeaconsLit && !allRequiredGates) {
        world.failReason = 'Ignited beacon, but missed a required Harmonic Gate.';
      } else {
        world.failReason = 'Signal lost before igniting all Solstice Beacons.';
      }
      if (events) {
        events.push({ type: 'flight_ended', reason: world.failReason });
      }
    }
  }

  // Prune dead probes in sandbox after short trail linger
  if (world.mode === 'sandbox' && world.probes.length > 24) {
    world.probes = world.probes.filter(p => p.alive || p.age < PHYSICS.MAX_PROBE_LIFETIME + 2);
  }
}

/**
 * Predict exact future trajectories for all emitters in lockstep with moving/orbiting bodies!
 * Returns rich telemetry: segments, beacon hit indicators, gate hit indicators, impact markers.
 */
export function predictTrajectory(world, maxSteps = PHYSICS.PREDICT_STEPS) {
  if (!world.emitters || world.emitters.length === 0) {
    return { paths: [], hitBeacons: new Set(), hitGates: new Set(), hitMotes: new Set(), impacts: [], willWin: false };
  }

  // Build lightweight clone for deterministic simulation from current ready/paused state
  const sim = {
    mode: 'campaign',
    status: 'flying',
    time: 0,
    simTime: 0,
    shotsFired: 0,
    nBodyScale: world.nBodyScale,
    bodies: world.bodies.map(b => ({
      ...b,
      x: b.x,
      y: b.y,
      vx: b.vx,
      vy: b.vy,
      trail: [],
    })),
    emitters: world.emitters.map(e => ({ ...e })),
    beacons: world.beacons.map(b => ({ ...b, ignited: false, igniteTime: 0 })),
    wormholes: world.wormholes.map(w => ({ ...w, flashTime: 0 })),
    splitters: world.splitters.map(s => ({ ...s, flashTime: 0 })),
    gates: world.gates.map(g => ({ ...g, triggered: false, triggerTime: 0 })),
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

  for (let step = 0; step < maxSteps; step++) {
    events.length = 0;
    stepWorld(sim, PHYSICS.DT, events, { isPrediction: true });
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'impact' || ev.type === 'event_horizon') {
        impacts.push({ x: ev.x, y: ev.y, type: ev.type });
      } else if (ev.type === 'photon_skim') {
        periapses.push({ x: ev.x, y: ev.y, type: 'photon' });
      }
    }
    if (sim.status === 'won') break;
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
