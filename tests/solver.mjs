import { PHYSICS, BODY_TYPES } from '../src/sim/constants.js';
import { createWorldFromConfig, predictTrajectory, stepWorld } from '../src/sim/physics.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, encodeLevelCode, decodeLevelCode } from '../src/sim/levels.js';
import { generateDriftSector } from '../src/sim/driftGenerator.js';

export function testLevel(lvl) {
  const wDefault = createWorldFromConfig(lvl);
  const defaultPred = predictTrajectory(wDefault, PHYSICS.PREDICT_STEPS);

  let best = null;

  const tryEval = (cfgMutator, angle, speed) => {
    const w = createWorldFromConfig(lvl);
    if (cfgMutator) cfgMutator(w);
    w.emitters[0].angle = angle;
    w.emitters[0].speed = speed;
    const pred = predictTrajectory(w, PHYSICS.PREDICT_STEPS);
    if (pred.willWin) {
      const motesHit = pred.hitMotes.size;
      const totalPts = pred.paths.reduce((a, p) => a + p.points.length, 0);
      const score = motesHit * 1000 - Math.abs(totalPts - 140) * 0.5;
      if (!best || score > best.score) {
        best = {
          score,
          angle: Number(angle.toFixed(4)),
          speed: Math.round(speed),
          motesHit,
          paths: pred.paths,
          note: cfgMutator ? cfgMutator._desc : 'aim-only',
        };
      }
    }
  };

  const movables = lvl.bodies.filter(b => b.movable);
  const baseAng = lvl.emitters[0].angle;

  if (movables.length === 0) {
    for (let da = -1.35; da <= 1.35; da += 0.035) {
      for (let spd = 140; spd <= 460; spd += 18) {
        tryEval(null, baseAng + da, spd);
      }
    }
  } else {
    const positions = [
      [0, -180], [0, -210], [20, -195], [-20, -195],
      [0, -155], [-60, -175], [60, -175], [-100, -160],
      [-140, 120], [0, -120], [120, -110]
    ];
    for (const [mx, my] of positions) {
      for (const mm of [-2.0, -2.8, -3.6, -4.4]) {
        const mut = (w) => {
          const mb = w.bodies.find(b => b.movable);
          if (mb) { mb.x = mx; mb.y = my; mb.initX = mx; mb.initY = my; mb.mass = mm; }
        };
        mut._desc = `move(${mx},${my},m=${mm})`;
        for (let da = -0.9; da <= 0.9; da += 0.06) {
          for (let spd = 170; spd <= 400; spd += 25) {
            tryEval(mut, baseAng + da, spd);
          }
        }
      }
    }
  }

  // Phase B: Deployable node placement scan if needed
  if (!best && ((lvl.inventory?.well || 0) > 0 || (lvl.inventory?.repulsor || 0) > 0)) {
    const addNode = (w, type, x, y, mass) => {
      w.bodies.push({
        id: `sol_${type}_${x}_${y}`,
        type, x, y, vx: 0, vy: 0, initX: x, initY: y, initVx: 0, initVy: 0,
        mass, currentMass: mass, radius: 22, softening: PHYSICS.NODE_SOFTENING,
        dynamic: false, movable: true, passThrough: true,
        spectral: type === BODY_TYPES.REPULSOR ? 'mint' : 'sapphire',
      });
    };

    const gridX = [-260, -160, -60, 40, 140, 240, 330];
    const gridY = [-175, -90, 0, 90, 175];
    const types = [];
    if ((lvl.inventory?.well || 0) > 0) types.push([BODY_TYPES.WELL, 2.8], [BODY_TYPES.WELL, 4.2]);
    if ((lvl.inventory?.repulsor || 0) > 0) types.push([BODY_TYPES.REPULSOR, -2.8], [BODY_TYPES.REPULSOR, -4.2]);

    for (const [type, mass] of types) {
      for (const nx of gridX) {
        for (const ny of gridY) {
          const mut = (w) => addNode(w, type, nx, ny, mass);
          mut._desc = `place(${type},${nx},${ny},m=${mass})`;
          for (let da = -0.95; da <= 0.95; da += 0.07) {
            for (let spd = 180; spd <= 430; spd += 32) {
              tryEval(mut, baseAng + da, spd);
            }
          }
          if (best && best.motesHit >= 2) break;
        }
        if (best && best.motesHit >= 2) break;
      }
      if (best && best.motesHit >= 2) break;
    }
  }

  let suggestedMotes = null;
  if (best && best.paths.length > 0) {
    const allPts = [];
    for (const p of best.paths) {
      const valid = p.points.filter(pt => !pt.break);
      for (let i = 4; i < valid.length - 4; i++) allPts.push(valid[i]);
    }
    if (allPts.length >= 6) {
      suggestedMotes = [0.24, 0.52, 0.78].map(f => {
        const pt = allPts[Math.floor(f * (allPts.length - 1))];
        return { x: Math.round(pt.x), y: Math.round(pt.y) };
      });
    }
  }

  return {
    id: lvl.id,
    code: lvl.code,
    title: lvl.title,
    defaultWins: defaultPred.willWin,
    solvable: Boolean(best),
    solution: best ? {
      angle: best.angle,
      speed: best.speed,
      motesHit: best.motesHit,
      note: best.note,
    } : null,
    suggestedMotes,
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

  // 2. URL Codec v2 round-trip including Mirrors & Pulsars
  const wSample = createWorldFromConfig(SANDBOX_PRESETS[3]); // Mirror Kaleidoscope (Pulsar + 4 Mirrors + Prism)
  const code = encodeLevelCode(wSample);
  const decoded = decodeLevelCode(code);
  const codecOk = decoded.bodies.length === wSample.bodies.length &&
                  decoded.mirrors.length === wSample.mirrors.length &&
                  decoded.splitters.length === wSample.splitters.length;

  // 3. Cosmic Drift procedural generator verification (6 streaks)
  let driftGenerated = 0;
  let driftNonTrivial = 0;
  for (let s = 1; s <= 6; s++) {
    const dCfg = generateDriftSector(s, 42000 + s * 1337);
    if (dCfg && dCfg.beacons?.length >= 1) {
      driftGenerated++;
      const pred = predictTrajectory(createWorldFromConfig(dCfg), 760);
      if (!pred.willWin) driftNonTrivial++;
    }
  }

  return {
    figure8EnergyDrift: Number(relDrift.toExponential(3)),
    figure8Stable: relDrift < 0.005,
    codecOk,
    encodedBytes: code.length,
    driftGenerated,
    driftNonTrivial,
  };
}

export function runAllChecks() {
  return {
    invariants: testPhysicsInvariants(),
    levels: CAMPAIGN_LEVELS.map(testLevel),
  };
}

// Direct Node.js CLI entrypoint
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('solver.mjs')) {
  console.log(JSON.stringify(runAllChecks(), null, 2));
}
