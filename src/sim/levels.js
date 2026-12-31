/**
 * ANTIGRAVITY: SOLSTICE — Campaign Sectors (18 Sectors / 3 Acts),
 * Architect Sandbox Cosmic Orreries (8 Presets) & URL Level Codec
 *
 * Act I  (SOL-01 – SOL-06): First Light
 * Act II (SOL-07 – SOL-12): Celestial Resonance
 * Act III(SOL-13 – SOL-18): Astral Ascension (Phase Mirrors, Harmonic Pulsars, Dipole Orbits)
 *
 * Phase 2 design contract (enforced by `tests/solver.mjs`, Solver v2):
 *  - `defaultAim` never wins; every sector has a 3-mote solution within `parNodes` with human
 *    tolerance >= 0.02 rad x 10 u/s (and +/-6 u on any placed / moved node).
 *  - Signature mechanics are mandatory: sealed asteroid walls force wormholes, twin branch gates
 *    force prism splits, a gate inside the photon band forces the skim, and `required: true`
 *    (resonant) Phase Mirrors must be struck before the sector completes.
 *  - `parShots` is the launch budget for the Precision medal.
 */

import { BODY_TYPES, PHYSICS } from './constants.js';

export const CAMPAIGN_ACTS = [
  { act: 1, name: 'Act I · First Light', range: [0, 5], accent: '#ffe394' },
  { act: 2, name: 'Act II · Celestial Resonance', range: [6, 11], accent: '#38f5c7' },
  { act: 3, name: 'Act III · Astral Ascension', range: [12, 17], accent: '#d878ff' },
];

export const CAMPAIGN_LEVELS = [
  // ═══════════════════════════════════════════════════════════════════════════
  // ACT I — FIRST LIGHT
  // ═══════════════════════════════════════════════════════════════════════════

  // ─── SOL-01: First Light ──────────────────────────────────────────────────
  {
    id: 'sol-01',
    code: 'SOL-01',
    act: 1,
    title: 'First Light',
    subtitle: 'Gravitational Slingshot',
    hint: 'Aim above the golden dwarf star so its gravity bends your light-probe around the monolith into the Solstice Beacon.',
    mode: 'campaign',
    parNodes: 0,
    parShots: 2,
    inventory: { well: 0, repulsor: 0 },
    ambientScale: 'solstice',
    viewRadius: 560,
    emitters: [
      { id: 'em1', x: -410, y: 80, angle: -0.22, speed: 245 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: 0, y: 60, mass: 2.8, radius: 42, spectral: 'gold', label: 'Aurelia' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -12, y: 190, mass: 0, radius: 34, spectral: 'white' },
    ],
    beacons: [
      { id: 'b1', x: 360, y: 85, radius: 34 },
    ],
    motes: [
      { id: 'm1', x: -352, y: 38 },
      { id: 'm2', x: -124, y: -80 },
      { id: 'm3', x: 139, y: -65 },
    ],
  },

  // ─── SOL-02: Negative Mass ────────────────────────────────────────────────
  {
    id: 'sol-02',
    code: 'SOL-02',
    act: 1,
    title: 'Negative Mass',
    subtitle: 'Introducing Antigravity',
    hint: 'Aim over the monolith wall, then drag the emerald Antigravity Repulsor from below up ABOVE your arc so it pushes the beam back down into the beacon!',
    mode: 'campaign',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 0, repulsor: 0 },
    ambientScale: 'solstice',
    viewRadius: 560,
    emitters: [
      { id: 'em1', x: -415, y: 110, angle: -0.18, speed: 255 },
    ],
    bodies: [
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: 0, y: 45, mass: 0, radius: 44 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 0, y: 130, mass: 0, radius: 46 },
      { id: 'a3', type: BODY_TYPES.ASTEROID, x: 0, y: 215, mass: 0, radius: 44 },
      { id: 'a4', type: BODY_TYPES.ASTEROID, x: 0, y: 298, mass: 0, radius: 44 },
      {
        id: 'rep1',
        type: BODY_TYPES.REPULSOR,
        x: -240,
        y: 235,
        mass: -2.0,
        radius: 26,
        movable: true,
        spectral: 'mint',
        label: 'Repulsor α',
      },
    ],
    beacons: [
      { id: 'b1', x: 415, y: 110, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: -212, y: 35 },
      { id: 'm2', x: -89, y: -1 },
      { id: 'm3', x: 181, y: 20 },
    ],
  },

  // ─── SOL-03: Twin Pull ────────────────────────────────────────────────────
  {
    id: 'sol-03',
    code: 'SOL-03',
    act: 1,
    title: 'Twin Pull',
    subtitle: 'Gravity & Antigravity Counterpoint',
    hint: 'Deploy both a Gravity Well (sapphire) and an Antigravity Repulsor (emerald) to weave an S-curve between the twin moons.',
    mode: 'campaign',
    parNodes: 2,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'winter',
    viewRadius: 580,
    emitters: [
      { id: 'em1', x: -430, y: -120, angle: 0.12, speed: 270 },
    ],
    bodies: [
      { id: 'p1', type: BODY_TYPES.PLANET, x: -125, y: -115, mass: 0.45, radius: 38, spectral: 'blue' },
      { id: 'p2', type: BODY_TYPES.PLANET, x: 130, y: 115, mass: 0.45, radius: 38, spectral: 'amber' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -125, y: 140, mass: 0, radius: 34 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 130, y: -140, mass: 0, radius: 34 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 120, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: -363, y: -93 },
      { id: 'm2', x: -109, y: -12 },
      { id: 'm3', x: 153, y: 19 },
    ],
  },

  // ─── SOL-04: Photon Sphere ────────────────────────────────────────────────
  {
    id: 'sol-04',
    code: 'SOL-04',
    act: 1,
    title: 'Photon Sphere',
    subtitle: 'Relativistic Black Hole Slingshot',
    hint: 'Launch gently up and over: let the black hole whip your probe around its far side, through the Harmonic Gate inside the luminous photon ring, for a relativistic hairpin return.',
    mode: 'campaign',
    parNodes: 0,
    parShots: 3,
    inventory: { well: 0, repulsor: 0 },
    ambientScale: 'kepler',
    viewRadius: 580,
    emitters: [
      { id: 'em1', x: -275, y: -225, angle: 0.10, speed: 260 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: 115, y: 0, mass: 6.4, radius: 34, spectral: 'amber', label: 'Cygnus X' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -175, y: 0, mass: 0, radius: 44 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: -255, y: 0, mass: 0, radius: 44 },
      { id: 'a3', type: BODY_TYPES.ASTEROID, x: -335, y: 0, mass: 0, radius: 44 },
      { id: 'a4', type: BODY_TYPES.ASTEROID, x: -415, y: 0, mass: 0, radius: 44 },
      { id: 'a5', type: BODY_TYPES.ASTEROID, x: -495, y: 0, mass: 0, radius: 44 },
    ],
    gates: [
      { id: 'g1', x: 176, y: 0, angle: Math.PI * 0.5, halfWidth: 24, required: true, noteIndex: 5 },
    ],    beacons: [
      { id: 'b1', x: -275, y: 225, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: 38, y: -207 },
      { id: 'm2', x: 180, y: 18 },
      { id: 'm3', x: 8, y: 170 },
    ],
  },

  // ─── SOL-05: Einstein-Rosen ───────────────────────────────────────────────
  {
    id: 'sol-05',
    code: 'SOL-05',
    act: 1,
    title: 'Einstein-Rosen',
    subtitle: 'Quantum Wormhole Transit',
    hint: 'The monolith wall is sealed — fire upward and let the blue giant curve your beam into Portal A; your velocity vector emerges intact from Portal B.',
    mode: 'campaign',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'dorian',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -435, y: 145, angle: -0.35, speed: 265 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: -225, y: 15, mass: 2.3, radius: 34, spectral: 'blue', label: 'Vega-IV' },
      { id: 'w0', type: BODY_TYPES.ASTEROID, x: 0, y: -340, mass: 0, radius: 52 },
      { id: 'w1', type: BODY_TYPES.ASTEROID, x: 0, y: -240, mass: 0, radius: 52 },
      { id: 'w2', type: BODY_TYPES.ASTEROID, x: 0, y: -140, mass: 0, radius: 54 },
      { id: 'w3', type: BODY_TYPES.ASTEROID, x: 0, y: -40, mass: 0, radius: 54 },
      { id: 'w4', type: BODY_TYPES.ASTEROID, x: 0, y: 60, mass: 0, radius: 54 },
      { id: 'w5', type: BODY_TYPES.ASTEROID, x: 0, y: 160, mass: 0, radius: 54 },
      { id: 'w6', type: BODY_TYPES.ASTEROID, x: 0, y: 260, mass: 0, radius: 54 },
      { id: 'w7', type: BODY_TYPES.ASTEROID, x: 0, y: 360, mass: 0, radius: 52 },
      { id: 'w8', type: BODY_TYPES.ASTEROID, x: 0, y: 455, mass: 0, radius: 52 },
      { id: 'w9', type: BODY_TYPES.ASTEROID, x: 0, y: -435, mass: 0, radius: 52 },
      { id: 'w10', type: BODY_TYPES.ASTEROID, x: 0, y: 550, mass: 0, radius: 52 },
      { id: 'w11', type: BODY_TYPES.ASTEROID, x: 0, y: 645, mass: 0, radius: 52 },
      { id: 'w12', type: BODY_TYPES.ASTEROID, x: 0, y: 740, mass: 0, radius: 52 },
      { id: 's2', type: BODY_TYPES.STAR, x: 245, y: 80, mass: 2.8, radius: 34, spectral: 'gold', label: 'Sol-B' },
    ],
    wormholes: [
      { id: 'whA', pairId: 'whB', x: -135, y: -155, radius: 30, colorIndex: 0 },
      { id: 'whB', pairId: 'whA', x: 145, y: -155, radius: 30, colorIndex: 0 },
    ],
    beacons: [
      { id: 'b1', x: 420, y: 135, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: -400, y: -62 },
      { id: 'm2', x: 235, y: -138 },
      { id: 'm3', x: 340, y: -83 },
    ],
  },

  // ─── SOL-06: Chromatic Prism ──────────────────────────────────────────────
  {
    id: 'sol-06',
    code: 'SOL-06',
    act: 1,
    title: 'Chromatic Prism',
    subtitle: 'Simultaneous Twin Ignition',
    hint: 'Strike the Crystal Prism dead-centre: each chromatic ray must thread its Harmonic Gate before the twin-star lens focuses both onto the beacons — tune launch speed to set the focus.',
    mode: 'campaign',
    parNodes: 1,
    parShots: 2,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'solstice',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -440, y: 0, angle: 0.08, speed: 235 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: 200, y: -42, mass: 0.26, radius: 28, spectral: 'gold' },
      { id: 's2', type: BODY_TYPES.STAR, x: 200, y: 42, mass: 0.26, radius: 28, spectral: 'blue' },
    ],
    splitters: [
      { id: 'sp1', x: -165, y: 0, radius: 26, splitCount: 2, spreadAngle: 0.62 },
    ],
    gates: [
      { id: 'g1', x: -60, y: -34, angle: -0.31, halfWidth: 30, required: true, noteIndex: 2 },
      { id: 'g2', x: -60, y: 34, angle: 0.31, halfWidth: 30, required: true, noteIndex: 5 },
    ],
    beacons: [
      { id: 'b1', x: 400, y: -83, radius: 30 },
      { id: 'b2', x: 400, y: 83, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: -300, y: 0 },
      { id: 'm2', x: 270, y: -97 },
      { id: 'm3', x: 270, y: 97 },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // ACT II — CELESTIAL RESONANCE
  // ═══════════════════════════════════════════════════════════════════════════

  // ─── SOL-07: Lagrange Waltz ───────────────────────────────────────────────
  {
    id: 'sol-07',
    code: 'SOL-07',
    act: 2,
    title: 'Lagrange Waltz',
    subtitle: 'Live Orbiting Binary System',
    hint: 'Two golden stars orbit in real time! Follow the live predictive curve through their shifting gravitational saddle.',
    mode: 'campaign',
    parNodes: 0,
    parShots: 3,
    inventory: { well: 0, repulsor: 1 },
    liveOrbit: false,
    ambientScale: 'winter',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -435, y: 135, angle: -0.35, speed: 295 },
    ],
    bodies: [
      { id: 'bin1', type: BODY_TYPES.STAR, x: 0, y: -115, vx: 131.2, vy: 0, mass: 2.2, radius: 34, dynamic: true, spectral: 'gold', label: 'Castor A' },
      { id: 'bin2', type: BODY_TYPES.STAR, x: 0, y: 115, vx: -131.2, vy: 0, mass: 2.2, radius: 34, dynamic: true, spectral: 'amber', label: 'Castor B' },
    ],
    beacons: [
      { id: 'b1', x: 350, y: -140, radius: 34 },
    ],
    motes: [
      { id: 'm1', x: -385, y: 83 },
      { id: 'm2', x: -181, y: -89 },
      { id: 'm3', x: 86, y: -170 },
    ],
  },

  // ─── SOL-08: Resonance Cascade ────────────────────────────────────────────
  {
    id: 'sol-08',
    code: 'SOL-08',
    act: 2,
    title: 'Resonance Cascade',
    subtitle: 'Harmonic Gate Sequence',
    hint: 'Thread all three Harmonic Gates in one unbroken arc. Tip: deploy your Gravity Well in the pocket between the second and third gates, just above the emerald repulsor, so it hooks the beam down into the beacon.',
    mode: 'campaign',
    parNodes: 2,
    parShots: 5,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'solstice',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -435, y: 145, angle: -0.68, speed: 280 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: -125, y: 35, mass: 2.6, radius: 36, spectral: 'gold' },
      { id: 'r1', type: BODY_TYPES.REPULSOR, x: 150, y: -15, mass: -2.4, radius: 26, spectral: 'mint' },
    ],
    gates: [
      { id: 'g1', x: -245, y: -80, angle: -0.35, halfWidth: 56, required: true, noteIndex: 0 },
      { id: 'g2', x: 25, y: -130, angle: 0.25, halfWidth: 56, required: true, noteIndex: 2 },
      { id: 'g3', x: 285, y: -105, angle: 0.45, halfWidth: 58, required: true, noteIndex: 4 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 85, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: -315, y: -7 },
      { id: 'm2', x: -196, y: -93 },
      { id: 'm3', x: -75, y: -129 },
    ],
  },

  // ─── SOL-09: Solar Tempest ────────────────────────────────────────────────
  {
    id: 'sol-09',
    code: 'SOL-09',
    act: 2,
    title: 'Solar Tempest',
    subtitle: 'Plasma Currents & Wormholes',
    hint: 'An asteroid belt seals the direct route. Aim down into the slanted Solar Wind so it lifts you into the far wormhole, then let the lower current sweep your exit into the beacon.',
    mode: 'campaign',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'dorian',
    viewRadius: 620,
    emitters: [
      { id: 'em1', x: -445, y: -155, angle: 0.05, speed: 215 },
    ],
    winds: [
      { id: 'wind1', x: -120, y: -165, width: 420, height: 150, angle: -0.3, strength: 300 },
      { id: 'wind2', x: 85, y: 175, width: 340, height: 150, angle: 0.3, strength: 220 },
    ],
    bodies: [
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -528, y: 10, mass: 0, radius: 46 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: -440, y: 10, mass: 0, radius: 46 },
      { id: 'a3', type: BODY_TYPES.ASTEROID, x: -352, y: 10, mass: 0, radius: 46 },
      { id: 'a4', type: BODY_TYPES.ASTEROID, x: -264, y: 10, mass: 0, radius: 46 },
      { id: 'a5', type: BODY_TYPES.ASTEROID, x: -176, y: 10, mass: 0, radius: 46 },
      { id: 'a6', type: BODY_TYPES.ASTEROID, x: -88, y: 10, mass: 0, radius: 46 },
      { id: 'a7', type: BODY_TYPES.ASTEROID, x: 0, y: 10, mass: 0, radius: 46 },
      { id: 'a8', type: BODY_TYPES.ASTEROID, x: 88, y: 10, mass: 0, radius: 46 },
      { id: 'a9', type: BODY_TYPES.ASTEROID, x: 176, y: 10, mass: 0, radius: 46 },
      { id: 'a10', type: BODY_TYPES.ASTEROID, x: 264, y: 10, mass: 0, radius: 46 },
      { id: 'a11', type: BODY_TYPES.ASTEROID, x: 352, y: 10, mass: 0, radius: 46 },
      { id: 'a12', type: BODY_TYPES.ASTEROID, x: 440, y: 10, mass: 0, radius: 46 },
      { id: 'a13', type: BODY_TYPES.ASTEROID, x: 528, y: 10, mass: 0, radius: 46 },
    ],
    wormholes: [
      { id: 'wh1', pairId: 'wh2', x: 325, y: -165, radius: 28, colorIndex: 1 },
      { id: 'wh2', pairId: 'wh1', x: -245, y: 165, radius: 28, colorIndex: 1 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 155, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -206, y: -120 },
      { id: 'm2', x: 134, y: -138 },
      { id: 'm3', x: 53, y: 147 },
    ],
  },

  // ─── SOL-10: Three-Body Triptych ──────────────────────────────────────────
  {
    id: 'sol-10',
    code: 'SOL-10',
    act: 2,
    title: 'Three-Body Triptych',
    subtitle: 'Symmetric Twin-Orbit Split',
    hint: 'Split your beam through the central prism: each ray must cross its Harmonic Gate, swing wide around a twin star and get reeled back by the black hole into its beacon.',
    mode: 'campaign',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'kepler',
    viewRadius: 620,
    emitters: [
      { id: 'em1', x: -455, y: 0, angle: 0.07, speed: 285 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: 220, y: 0, mass: 3.4, radius: 32, spectral: 'amber' },
      { id: 's1', type: BODY_TYPES.STAR, x: -15, y: -185, mass: 1.1, radius: 32, spectral: 'blue' },
      { id: 's2', type: BODY_TYPES.STAR, x: -15, y: 185, mass: 1.1, radius: 32, spectral: 'gold' },
    ],
    splitters: [
      { id: 'sp1', x: -240, y: 0, radius: 25, splitCount: 2, spreadAngle: 0.85 },
    ],
    gates: [
      { id: 'g1', x: -150, y: -41, angle: -0.425, halfWidth: 30, required: true, noteIndex: 2 },
      { id: 'g2', x: -150, y: 41, angle: 0.425, halfWidth: 30, required: true, noteIndex: 5 },
    ],
    beacons: [
      { id: 'b1', x: 335, y: -213, radius: 30 },
      { id: 'b2', x: 335, y: 213, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: -350, y: 0 },
      { id: 'm2', x: 122, y: -161 },
      { id: 'm3', x: 129, y: 164 },
    ],
  },

  // ─── SOL-11: Event Horizon Relay ──────────────────────────────────────────
  {
    id: 'sol-11',
    code: 'SOL-11',
    act: 2,
    title: 'Event Horizon Relay',
    subtitle: 'Singularity & Wormhole Chain',
    hint: 'The asteroid wall is sealed. Launch steeply upward so the black hole slings you over its crown, through the Harmonic Gate and into the wormhole relay beyond the wall.',
    mode: 'campaign',
    parNodes: 2,
    parShots: 4,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'kepler',
    viewRadius: 630,
    emitters: [
      { id: 'em1', x: -450, y: 170, angle: -0.52, speed: 290 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: -130, y: 20, mass: 4.5, radius: 34, spectral: 'amber', label: 'Sagittarius' },
      { id: 's1', type: BODY_TYPES.STAR, x: 235, y: 120, mass: 2.6, radius: 34, spectral: 'blue' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: 45, y: -440, mass: 0, radius: 46 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 45, y: -352, mass: 0, radius: 46 },
      { id: 'a3', type: BODY_TYPES.ASTEROID, x: 45, y: -264, mass: 0, radius: 46 },
      { id: 'a4', type: BODY_TYPES.ASTEROID, x: 45, y: -176, mass: 0, radius: 46 },
      { id: 'a5', type: BODY_TYPES.ASTEROID, x: 45, y: -88, mass: 0, radius: 46 },
      { id: 'a6', type: BODY_TYPES.ASTEROID, x: 45, y: 0, mass: 0, radius: 46 },
      { id: 'a7', type: BODY_TYPES.ASTEROID, x: 45, y: 88, mass: 0, radius: 46 },
      { id: 'a8', type: BODY_TYPES.ASTEROID, x: 45, y: 176, mass: 0, radius: 46 },
      { id: 'a9', type: BODY_TYPES.ASTEROID, x: 45, y: 264, mass: 0, radius: 46 },
      { id: 'a10', type: BODY_TYPES.ASTEROID, x: 45, y: 352, mass: 0, radius: 46 },
      { id: 'a11', type: BODY_TYPES.ASTEROID, x: 45, y: 440, mass: 0, radius: 46 },
    ],
    gates: [
      { id: 'g1', x: -130, y: -112, angle: 0.0, halfWidth: 48, required: true, noteIndex: 1 },
    ],
    wormholes: [
      { id: 'wh1', pairId: 'wh2', x: -48, y: -100, radius: 28, colorIndex: 0 },
      { id: 'wh2', pairId: 'wh1', x: 185, y: -195, radius: 28, colorIndex: 0 },
    ],
    beacons: [
      { id: 'b1', x: 455, y: -105, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: -327, y: -32 },
      { id: 'm2', x: -195, y: -108 },
      { id: 'm3', x: 345, y: -149 },
    ],
  },

  // ─── SOL-12: The Solstice Crown ───────────────────────────────────────────
  {
    id: 'sol-12',
    code: 'SOL-12',
    act: 2,
    title: 'The Solstice Crown',
    subtitle: 'Act II Grand Finale',
    hint: 'Fire one master beam straight through the Solstice Prism: the heart ray ignites the near beacon while both wings whip around the central singularity into the Crown.',
    mode: 'campaign',
    parNodes: 2,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'solstice',
    viewRadius: 660,
    emitters: [
      { id: 'em1', x: -480, y: 0, angle: 0.09, speed: 240 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: 170, y: 0, mass: 4.4, radius: 34, spectral: 'solstice', label: 'Solstice Core' },
    ],
    splitters: [
      { id: 'sp1', x: -275, y: 0, radius: 26, splitCount: 3, spreadAngle: 0.56 },
    ],
    beacons: [
      { id: 'b1', x: 335, y: -117, radius: 30 },
      { id: 'b2', x: 30, y: 0, radius: 30 },
      { id: 'b3', x: 335, y: 117, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: -130, y: 0 },
      { id: 'm2', x: 64, y: -156 },
      { id: 'm3', x: 64, y: 156 },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // ACT III — ASTRAL ASCENSION (Phase Mirrors, Harmonic Pulsars, Dipole Orbits)
  // ═══════════════════════════════════════════════════════════════════════════

  // ─── SOL-13: Mirror Vault ─────────────────────────────────────────────────
  {
    id: 'sol-13',
    code: 'SOL-13',
    act: 3,
    title: 'Mirror Vault',
    subtitle: 'Introducing Phase Mirrors',
    hint: 'The obsidian fortress is sealed — bounce your curved starlight off the resonant overhead Phase Mirror to vault it. The mirror must be struck to complete the sector!',
    mode: 'campaign',
    parNodes: 0,
    parShots: 3,
    inventory: { well: 0, repulsor: 1 },
    ambientScale: 'hirajoshi',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -425, y: 140, angle: -0.20, speed: 295 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: -185, y: 95, mass: 0.6, radius: 32, spectral: 'magenta', label: 'Lyra-IX' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: 0, y: 10, mass: 0, radius: 46 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 0, y: 105, mass: 0, radius: 48 },
      { id: 'a3', type: BODY_TYPES.ASTEROID, x: 0, y: 205, mass: 0, radius: 48 },
      { id: 'a4', type: BODY_TYPES.ASTEROID, x: 0, y: 300, mass: 0, radius: 48 },
      { id: 'a5', type: BODY_TYPES.ASTEROID, x: 0, y: 395, mass: 0, radius: 48 },
    ],
    mirrors: [
      { id: 'mir1', x: -40, y: -185, angle: Math.PI * 0.5, halfWidth: 118, required: true, noteIndex: 5 },
    ],
    beacons: [
      { id: 'b1', x: 400, y: 140, radius: 34 },
    ],
    motes: [
      { id: 'm1', x: -371, y: 80 },
      { id: 'm2', x: -191, y: -83 },
      { id: 'm3', x: 61, y: -114 },
    ],
  },

  // ─── SOL-14: Pulsar Heartbeat ─────────────────────────────────────────────
  {
    id: 'sol-14',
    code: 'SOL-14',
    act: 3,
    title: 'Pulsar Heartbeat',
    subtitle: 'Introducing Harmonic Pulsars',
    hint: 'A Harmonic Pulsar breathes rhythmically in mass! Tune your launch velocity so you pass periapsis right on its resonant swell.',
    mode: 'campaign',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'astral',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -435, y: 115, angle: -0.18, speed: 270 },
    ],
    bodies: [
      {
        id: 'pul1',
        type: BODY_TYPES.PULSAR,
        x: 0,
        y: 10,
        mass: 3.1,
        pulseAmp: 0.65,
        pulseFreq: 2.4,
        pulsePhase: 0.3,
        radius: 34,
        spectral: 'pulsar',
        label: 'PSR-2026',
      },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: 0, y: 165, mass: 0, radius: 42 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 185, y: 120, mass: 0, radius: 34 },
    ],
    gates: [
      { id: 'g1', x: 0, y: -135, angle: 0.0, halfWidth: 70, required: true, noteIndex: 4 },
    ],
    beacons: [
      { id: 'b1', x: 420, y: 95, radius: 34 },
    ],
    motes: [
      { id: 'm1', x: -379, y: 71 },
      { id: 'm2', x: -144, y: -61 },
      { id: 'm3', x: 222, y: -1 },
    ],
  },

  // ─── SOL-15: Prismatic Ricochet ───────────────────────────────────────────
  {
    id: 'sol-15',
    code: 'SOL-15',
    act: 3,
    title: 'Prismatic Ricochet',
    subtitle: 'Twin Mirror Refraction',
    hint: 'Split your beam through the Prism so twin chromatic rays ricochet off both resonant Phase Mirrors and cross behind the star into the opposite Astral Beacons!',
    mode: 'campaign',
    parNodes: 1,
    parShots: 3,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'hirajoshi',
    viewRadius: 630,
    emitters: [
      { id: 'em1', x: -455, y: 0, angle: 0.09, speed: 255 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: 140, y: 0, mass: 1.0, radius: 30, spectral: 'violet', label: 'Astraea' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -35, y: 0, mass: 0, radius: 38 },
    ],
    splitters: [
      { id: 'sp1', x: -265, y: 0, radius: 26, splitCount: 2, spreadAngle: 1.1 },
    ],
    mirrors: [
      { id: 'mir1', x: 45, y: -175, angle: Math.PI * 0.5, halfWidth: 105, required: true, noteIndex: 2 },
      { id: 'mir2', x: 45, y: 175, angle: -Math.PI * 0.5, halfWidth: 105, required: true, noteIndex: 6 },
    ],
    beacons: [
      { id: 'b1', x: 375, y: -66, radius: 32 },
      { id: 'b2', x: 375, y: 66, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: -350, y: 0 },
      { id: 'm2', x: 115, y: -147 },
      { id: 'm3', x: 115, y: 147 },
    ],
  },

  // ─── SOL-16: Dipole Surf ──────────────────────────────────────────────────
  {
    id: 'sol-16',
    code: 'SOL-16',
    act: 3,
    title: 'Dipole Surf',
    subtitle: 'Pulsar Orbit & Twin Repulsors',
    hint: 'A golden planet orbits the breathing pulsar between twin emerald repulsors — dive beneath the system and surf the lower repulsor’s push up through the gate into the beacon (a field node can fine-tune the ride).',
    mode: 'campaign',
    parNodes: 1,
    parShots: 4,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'astral',
    viewRadius: 620,
    emitters: [
      { id: 'em1', x: -445, y: -140, angle: 0.12, speed: 295 },
    ],
    bodies: [
      {
        id: 'pul1',
        type: BODY_TYPES.PULSAR,
        x: 0,
        y: 0,
        mass: 3.2,
        pulseAmp: 0.15,
        pulseFreq: 0.8,
        pulsePhase: 0.0,
        radius: 30,
        spectral: 'pulsar',
        label: 'Hyperion',
      },
      { id: 'orb1', type: BODY_TYPES.PLANET, x: 0, y: -90, vx: 347.4, vy: 0, mass: 1.1, radius: 22, dynamic: true, spectral: 'gold', label: 'Helios' },
      { id: 'rep1', type: BODY_TYPES.REPULSOR, x: -320, y: 210, mass: -1.2, radius: 24, spectral: 'mint' },
      { id: 'rep2', type: BODY_TYPES.REPULSOR, x: 320, y: -210, mass: -1.2, radius: 24, spectral: 'mint' },
    ],
    gates: [
      { id: 'g1', x: 18, y: 185, angle: -0.15, halfWidth: 52, required: true, noteIndex: 3 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 125, radius: 34 },
    ],
    motes: [
      { id: 'm1', x: -404, y: -75 },
      { id: 'm2', x: -235, y: 123 },
      { id: 'm3', x: 222, y: 176 },
    ],
  },

  // ─── SOL-17: Wormhole Labyrinth ───────────────────────────────────────────
  {
    id: 'sol-17',
    code: 'SOL-17',
    act: 3,
    title: 'Wormhole Labyrinth',
    subtitle: 'Singularity Mirror & Portal Chain',
    hint: 'Fire up into the resonant Phase Mirror so your beam ricochets over the black hole into Portal A, emerging beyond the sealed obsidian wall to curl around the pulsar into the beacon!',
    mode: 'campaign',
    parNodes: 2,
    parShots: 4,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'kepler',
    viewRadius: 640,
    emitters: [
      { id: 'em1', x: -455, y: 155, angle: -0.25, speed: 300 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: -195, y: -20, mass: 3.8, radius: 32, spectral: 'magenta', label: 'Aether-X' },
      { id: 'w1', type: BODY_TYPES.ASTEROID, x: 35, y: -475, mass: 0, radius: 50 },
      { id: 'w2', type: BODY_TYPES.ASTEROID, x: 35, y: -380, mass: 0, radius: 50 },
      { id: 'w3', type: BODY_TYPES.ASTEROID, x: 35, y: -285, mass: 0, radius: 50 },
      { id: 'w4', type: BODY_TYPES.ASTEROID, x: 35, y: -190, mass: 0, radius: 50 },
      { id: 'w5', type: BODY_TYPES.ASTEROID, x: 35, y: -95, mass: 0, radius: 50 },
      { id: 'w6', type: BODY_TYPES.ASTEROID, x: 35, y: 0, mass: 0, radius: 50 },
      { id: 'w7', type: BODY_TYPES.ASTEROID, x: 35, y: 95, mass: 0, radius: 50 },
      { id: 'w8', type: BODY_TYPES.ASTEROID, x: 35, y: 190, mass: 0, radius: 50 },
      { id: 'w9', type: BODY_TYPES.ASTEROID, x: 35, y: 285, mass: 0, radius: 50 },
      { id: 'w10', type: BODY_TYPES.ASTEROID, x: 35, y: 380, mass: 0, radius: 50 },
      { id: 'w11', type: BODY_TYPES.ASTEROID, x: 35, y: 475, mass: 0, radius: 50 },
      {
        id: 'pul1',
        type: BODY_TYPES.PULSAR,
        x: 300,
        y: -40,
        mass: 2.0,
        pulseAmp: 0.4,
        pulseFreq: 2.0,
        pulsePhase: 0.5,
        radius: 30,
        spectral: 'pulsar',
      },
    ],
    mirrors: [
      { id: 'mir1', x: -430, y: -80, angle: 0.51, halfWidth: 80, required: true, noteIndex: 1 },
    ],
    wormholes: [
      { id: 'wh1', pairId: 'wh2', x: -230, y: -166, radius: 34, colorIndex: 1 },
      { id: 'wh2', pairId: 'wh1', x: 150, y: 120, radius: 34, colorIndex: 1 },
    ],
    beacons: [
      { id: 'b1', x: 385, y: 25, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: -381, y: -97 },
      { id: 'm2', x: 240, y: 95 },
      { id: 'm3', x: 330, y: 60 },
    ],
  },

  // ─── SOL-18: Transcendence (Ultimate Grand Finale!) ───────────────────────
  {
    id: 'sol-18',
    code: 'SOL-18',
    act: 3,
    title: 'Transcendence',
    subtitle: 'Astral Symphony Grand Finale',
    hint: 'Refract one master beam into three rays: the heart ray lights the near beacon while both wings bounce off the twin resonant Phase Mirrors and wrap around the Pulsar to awaken the Astral Crown!',
    mode: 'campaign',
    parNodes: 2,
    parShots: 4,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'solstice',
    viewRadius: 680,
    emitters: [
      { id: 'em1', x: -495, y: 0, angle: 0.10, speed: 255, minSpeed: 230 },
    ],
    bodies: [
      {
        id: 'pul1',
        type: BODY_TYPES.PULSAR,
        x: 250,
        y: 0,
        mass: 3.4,
        pulseAmp: 0.35,
        pulseFreq: 2.0,
        pulsePhase: 0.0,
        radius: 32,
        spectral: 'pulsar',
        label: 'Astral Heart',
      },
    ],
    splitters: [
      { id: 'sp1', x: -295, y: 0, radius: 26, splitCount: 3, spreadAngle: 0.58 },
    ],
    mirrors: [
      { id: 'mir1', x: -5, y: -170, angle: 1.36, halfWidth: 110, required: true, noteIndex: 2 },
      { id: 'mir2', x: -5, y: 170, angle: -1.36, halfWidth: 110, required: true, noteIndex: 6 },
    ],
    beacons: [
      { id: 'b1', x: 290, y: -142, radius: 32 },
      { id: 'b2', x: 60, y: 0, radius: 32 },
      { id: 'b3', x: 290, y: 142, radius: 32 },
    ],
    motes: [
      { id: 'm1', x: -150, y: 0 },
      { id: 'm2', x: 165, y: -168 },
      { id: 'm3', x: 165, y: 168 },
    ],
  },
];

/**
 * Architect Sandbox Cosmic Presets (8 Live Interactive Orreries!)
 */
export const SANDBOX_PRESETS = [
  // ─── 1. The Solstice Star (Default Live Title Background!) ────────────────
  {
    id: 'preset-solstice-star',
    code: 'ORRERY-01',
    title: 'Solstice Star',
    subtitle: 'Harmonic Christmas Constellation',
    hint: 'Watch starlight weave a glowing harmonic mandala around the Solstice Star — drag any node or spawn your own!',
    mode: 'sandbox',
    ambientScale: 'solstice',
    viewRadius: 620,
    bodies: [
      { id: 'core', type: BODY_TYPES.STAR, x: 0, y: 0, mass: 3.4, radius: 38, spectral: 'solstice', movable: true, label: 'Solstice Prime' },
      { id: 'n1', type: BODY_TYPES.REPULSOR, x: 0, y: -185, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'n2', type: BODY_TYPES.REPULSOR, x: 0, y: 185, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'n3', type: BODY_TYPES.REPULSOR, x: -205, y: 0, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'n4', type: BODY_TYPES.REPULSOR, x: 205, y: 0, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'p1', type: BODY_TYPES.PLANET, x: 140, y: 140, vx: -158, vy: 158, mass: 0.15, radius: 13, dynamic: true, spectral: 'gold' },
      { id: 'p2', type: BODY_TYPES.PLANET, x: -140, y: -140, vx: 158, vy: -158, mass: 0.15, radius: 13, dynamic: true, spectral: 'blue' },
    ],
    gates: [
      { id: 'g1', x: 135, y: -135, angle: 0.78, halfWidth: 42, required: false, noteIndex: 0 },
      { id: 'g2', x: 135, y: 135, angle: -0.78, halfWidth: 42, required: false, noteIndex: 2 },
      { id: 'g3', x: -135, y: 135, angle: 0.78, halfWidth: 42, required: false, noteIndex: 4 },
      { id: 'g4', x: -135, y: -135, angle: -0.78, halfWidth: 42, required: false, noteIndex: 6 },
    ],
    emitters: [
      { id: 'em1', x: -390, y: -215, angle: 0.36, speed: 248, movable: true, streamInterval: 1.55, streamPhase: 1.3 },
      { id: 'em2', x: 390, y: 215, angle: Math.PI + 0.36, speed: 248, movable: true, streamInterval: 1.55, streamPhase: 0.52 },
    ],
    beacons: [],
    motes: [],
  },

  // ─── 2. Chenciner-Montgomery Figure-8 Three-Body Choreography ───────────────
  (() => {
    const L = 215;
    const M = 2.0;
    const V = Math.sqrt((PHYSICS.G * M) / L);
    const x1 = -0.97000436 * L;
    const y1 = 0.24308753 * L;
    const vx3 = -0.93240737 * V;
    const vy3 = -0.86473146 * V;
    return {
      id: 'preset-figure8',
      code: 'ORRERY-02',
      title: 'Figure-8 Three-Body',
      subtitle: 'Chenciner–Montgomery Periodic Orbit',
      hint: 'Exact 3-body periodic choreography integrated via 4th-order Yoshida! Launch probes into the dancing gravitational weave.',
      mode: 'sandbox',
      ambientScale: 'winter',
      viewRadius: 560,
      bodies: [
        { id: 'f1', type: BODY_TYPES.STAR, x: x1, y: y1, vx: -vx3 / 2, vy: -vy3 / 2, mass: M, radius: 24, softening: 18, dynamic: true, spectral: 'gold', label: 'Body I' },
        { id: 'f2', type: BODY_TYPES.STAR, x: -x1, y: -y1, vx: -vx3 / 2, vy: -vy3 / 2, mass: M, radius: 24, softening: 18, dynamic: true, spectral: 'blue', label: 'Body II' },
        { id: 'f3', type: BODY_TYPES.STAR, x: 0, y: 0, vx: vx3, vy: vy3, mass: M, radius: 24, softening: 18, dynamic: true, spectral: 'solstice', label: 'Body III' },
      ],
      emitters: [
        { id: 'em1', x: -420, y: -140, angle: 0.22, speed: 245, movable: true, streamInterval: 1.8, streamPhase: 1.4 },
      ],
    };
  })(),

  // ─── 3. Binary Black Hole Lensing ─────────────────────────────────────────
  {
    id: 'preset-binary-bh',
    code: 'ORRERY-03',
    title: 'Binary Singularities',
    subtitle: 'Relativistic Gravitational Lensing',
    hint: 'Twin orbiting black holes warp background starlight with chromatic dispersion and bend streams of luminous photons.',
    mode: 'sandbox',
    ambientScale: 'kepler',
    viewRadius: 620,
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: -130, y: 0, vx: 0, vy: -148.8, mass: 3.2, radius: 32, dynamic: true, spectral: 'amber', label: 'GW-A' },
      { id: 'bh2', type: BODY_TYPES.BLACK_HOLE, x: 130, y: 0, vx: 0, vy: 148.8, mass: 3.2, radius: 32, dynamic: true, spectral: 'violet', label: 'GW-B' },
    ],
    emitters: [
      { id: 'em1', x: -470, y: -150, angle: 0.14, speed: 305, movable: true, streamInterval: 0.75, streamPhase: 0.4 },
      { id: 'em2', x: -470, y: 150, angle: -0.14, speed: 305, movable: true, streamInterval: 0.75, streamPhase: 0.0 },
    ],
  },

  // ─── 4. Mirror Kaleidoscope (NEW!) ────────────────────────────────────────
  {
    id: 'preset-mirror-kaleidoscope',
    code: 'ORRERY-04',
    title: 'Mirror Kaleidoscope',
    subtitle: 'Chromatic Reflection Chamber',
    hint: 'Four angled Phase Mirrors trap refracted starlight around a breathing Pulsar and Antigravity core in a psychedelic kaleidoscope!',
    mode: 'sandbox',
    ambientScale: 'hirajoshi',
    viewRadius: 620,
    bodies: [
      { id: 'pul0', type: BODY_TYPES.PULSAR, x: 35, y: 0, mass: 2.3, pulseAmp: 0.55, pulseFreq: 2.0, radius: 28, movable: true, spectral: 'pulsar', label: 'Kaleido Core' },
      { id: 'r1', type: BODY_TYPES.REPULSOR, x: -95, y: -135, mass: -1.1, radius: 20, movable: true, spectral: 'mint' },
      { id: 'r2', type: BODY_TYPES.REPULSOR, x: -95, y: 135, mass: -1.1, radius: 20, movable: true, spectral: 'mint' },
    ],
    splitters: [
      { id: 'sp1', x: -305, y: 0, radius: 24, splitCount: 3, spreadAngle: 0.48, movable: true },
    ],
    mirrors: [
      { id: 'm1', x: 15, y: -235, angle: Math.PI * 0.5, halfWidth: 185, movable: true, noteIndex: 1 },
      { id: 'm2', x: 15, y: 235, angle: -Math.PI * 0.5, halfWidth: 185, movable: true, noteIndex: 5 },
      { id: 'm3', x: 325, y: -115, angle: Math.PI * 0.80, halfWidth: 105, movable: true, noteIndex: 3 },
      { id: 'm4', x: 325, y: 115, angle: -Math.PI * 0.80, halfWidth: 105, movable: true, noteIndex: 7 },
    ],
    emitters: [
      { id: 'em1', x: -465, y: 0, angle: 0.0, speed: 295, movable: true, streamInterval: 1.45, streamPhase: 1.2 },
    ],
  },

  // ─── 5. Pulsar Mandala (NEW!) ─────────────────────────────────────────────
  {
    id: 'preset-pulsar-mandala',
    code: 'ORRERY-05',
    title: 'Pulsar Mandala',
    subtitle: 'Triple Breathing Neutron Choir',
    hint: 'Three phase-shifted Harmonic Pulsars breathe in polyrhythm, weaving ever-changing glowing orbits through four Harmonic Gates.',
    mode: 'sandbox',
    ambientScale: 'astral',
    viewRadius: 620,
    bodies: [
      { id: 'p1', type: BODY_TYPES.PULSAR, x: 0, y: -155, mass: 2.6, pulseAmp: 0.65, pulseFreq: 2.1, pulsePhase: 0.0, radius: 28, movable: true, spectral: 'pulsar' },
      { id: 'p2', type: BODY_TYPES.PULSAR, x: -155, y: 115, mass: 2.6, pulseAmp: 0.65, pulseFreq: 2.1, pulsePhase: 2.09, radius: 28, movable: true, spectral: 'magenta' },
      { id: 'p3', type: BODY_TYPES.PULSAR, x: 155, y: 115, mass: 2.6, pulseAmp: 0.65, pulseFreq: 2.1, pulsePhase: 4.18, radius: 28, movable: true, spectral: 'cyan' },
    ],
    gates: [
      { id: 'g1', x: 0, y: 0, angle: 0.5, halfWidth: 50, required: false, noteIndex: 0 },
      { id: 'g2', x: 0, y: 0, angle: -0.5, halfWidth: 50, required: false, noteIndex: 4 },
    ],
    emitters: [
      { id: 'em1', x: -425, y: -165, angle: 0.32, speed: 265, movable: true, streamInterval: 1.35, streamPhase: 1.1 },
      { id: 'em2', x: 425, y: 165, angle: Math.PI + 0.32, speed: 265, movable: true, streamInterval: 1.35, streamPhase: 0.45 },
    ],
  },

  // ─── 6. Miniature Solar System ────────────────────────────────────────────
  {
    id: 'preset-solar-system',
    code: 'ORRERY-06',
    title: 'Keplerian Orrery',
    subtitle: '4-Planet Live Solar System',
    hint: 'Spawn new planets anywhere — they automatically receive circular orbital velocity! Launch probes to tour the system.',
    mode: 'sandbox',
    ambientScale: 'dorian',
    viewRadius: 660,
    bodies: [
      { id: 'sun', type: BODY_TYPES.STAR, x: 0, y: 0, mass: 5.0, radius: 42, spectral: 'gold', label: 'Helios' },
      { id: 'p1', type: BODY_TYPES.PLANET, x: 115, y: 0, vx: 0, vy: 395.6, mass: 0.02, radius: 11, dynamic: true, spectral: 'amber', label: 'Mercury' },
      { id: 'p2', type: BODY_TYPES.PLANET, x: -195, y: 0, vx: 0, vy: -303.8, mass: 0.05, radius: 15, dynamic: true, spectral: 'blue', label: 'Terra' },
      { id: 'p3', type: BODY_TYPES.PLANET, x: 0, y: 295, vx: -247.0, vy: 0, mass: 0.14, radius: 21, dynamic: true, spectral: 'gold', label: 'Jove' },
      { id: 'p4', type: BODY_TYPES.PLANET, x: 0, y: -410, vx: 209.5, vy: 0, mass: 0.08, radius: 16, dynamic: true, spectral: 'mint', label: 'Borealis' },
    ],
    emitters: [
      { id: 'em1', x: -495, y: -210, angle: 0.34, speed: 275, movable: true, streamInterval: 0 },
    ],
  },

  // ─── 7. Antigravity Lattice ───────────────────────────────────────────────
  {
    id: 'preset-kaleidoscope',
    code: 'ORRERY-07',
    title: 'Antigravity Lattice',
    subtitle: 'Hyperbolic Curvature Fountain',
    hint: 'Alternating positive and negative singularities bend split light beams through twin wormholes in an endless kaleidoscope.',
    mode: 'sandbox',
    ambientScale: 'solstice',
    viewRadius: 620,
    bodies: [
      { id: 'w1', type: BODY_TYPES.WELL, x: -155, y: -120, mass: 2.2, radius: 22, movable: true, spectral: 'sapphire' },
      { id: 'w2', type: BODY_TYPES.WELL, x: 155, y: 120, mass: 2.2, radius: 22, movable: true, spectral: 'sapphire' },
      { id: 'r1', type: BODY_TYPES.REPULSOR, x: 155, y: -120, mass: -2.4, radius: 24, movable: true, spectral: 'mint' },
      { id: 'r2', type: BODY_TYPES.REPULSOR, x: -155, y: 120, mass: -2.4, radius: 24, movable: true, spectral: 'mint' },
      { id: 'c0', type: BODY_TYPES.REPULSOR, x: 0, y: 0, mass: -1.4, radius: 20, movable: true, spectral: 'mint' },
    ],
    splitters: [
      { id: 'sp1', x: -290, y: 0, radius: 22, splitCount: 3, spreadAngle: 0.44, movable: true },
    ],
    wormholes: [
      { id: 'wh1', pairId: 'wh2', x: 350, y: -165, radius: 26, colorIndex: 0, movable: true },
      { id: 'wh2', pairId: 'wh1', x: -350, y: 165, radius: 26, colorIndex: 0, movable: true },
    ],
    emitters: [
      { id: 'em1', x: -455, y: 0, angle: 0.0, speed: 270, movable: true, streamInterval: 1.6, streamPhase: 1.2 },
    ],
  },

  // ─── 8. Blank Deep Space ──────────────────────────────────────────────────
  {
    id: 'preset-blank',
    code: 'ORRERY-08',
    title: 'Blank Cosmos',
    subtitle: 'Custom System & Puzzle Studio',
    hint: 'Pick a tool from the left rail to spawn stars, black holes, pulsars, antigravity, mirrors, wormholes, prisms & beacons. Export via Share!',
    mode: 'sandbox',
    ambientScale: 'solstice',
    viewRadius: 620,
    bodies: [],
    emitters: [
      { id: 'em1', x: -380, y: 0, angle: 0.0, speed: 260, movable: true, streamInterval: 0 },
    ],
    beacons: [
      { id: 'b1', x: 380, y: 0, radius: 26 },
    ],
  },
];

/** Serialize a world into a compact URL-safe base64 level code (v2, backward compatible) */
export function encodeLevelCode(world) {
  const payload = {
    v: 2,
    t: world.title || 'Custom Sector',
    s: world.ambientScale || 'solstice',
    b: world.bodies.map(b => {
      const obj = {
        t: b.type,
        x: Math.round(b.initX ?? b.x),
        y: Math.round(b.initY ?? b.y),
        vx: Math.round((b.initVx ?? b.vx) * 10) / 10,
        vy: Math.round((b.initVy ?? b.vy) * 10) / 10,
        m: Math.round(b.mass * 100) / 100,
        r: Math.round(b.radius),
        d: b.dynamic ? 1 : 0,
        mv: b.movable ? 1 : 0,
        sp: b.spectral,
      };
      if (b.type === BODY_TYPES.PULSAR) {
        obj.pa = Math.round((b.pulseAmp ?? 0.6) * 100) / 100;
        obj.pf = Math.round((b.pulseFreq ?? 2.2) * 100) / 100;
        obj.pp = Math.round((b.pulsePhase ?? 0) * 100) / 100;
      }
      return obj;
    }),
    e: world.emitters.map(e => {
      const obj = {
        x: Math.round(e.x),
        y: Math.round(e.y),
        a: Math.round(e.angle * 1000) / 1000,
        s: Math.round(e.speed),
        st: Math.round((e.streamInterval || 0) * 100) / 100,
      };
      if (e.minSpeed != null && e.minSpeed !== PHYSICS.MIN_LAUNCH_SPEED) obj.mn = Math.round(e.minSpeed);
      if (e.maxSpeed != null && e.maxSpeed !== PHYSICS.MAX_LAUNCH_SPEED) obj.mx = Math.round(e.maxSpeed);
      return obj;
    }),
    bc: world.beacons.map(b => ({ x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.radius) })),
    wh: world.wormholes.map(w => ({ id: w.id, p: w.pairId, x: Math.round(w.x), y: Math.round(w.y), c: w.colorIndex })),
    sp: world.splitters.map(s => ({ x: Math.round(s.x), y: Math.round(s.y), n: s.splitCount, a: Math.round(s.spreadAngle * 100) / 100 })),
    g: world.gates.map(g => ({ x: Math.round(g.x), y: Math.round(g.y), a: Math.round(g.angle * 100) / 100, w: Math.round(g.halfWidth), r: g.required ? 1 : 0 })),
    mr: (world.mirrors || []).map(m => ({ x: Math.round(m.x), y: Math.round(m.y), a: Math.round(m.angle * 100) / 100, w: Math.round(m.halfWidth), r: m.required ? 1 : 0 })),
  };
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decode a URL-safe base64 level code back into a world config (supports v1 & v2!) */
export function decodeLevelCode(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '==='.slice((b64.length + 3) % 4);
  const json = decodeURIComponent(escape(atob(padded)));
  const p = JSON.parse(json);
  if (!p || (p.v !== 1 && p.v !== 2)) throw new Error('Invalid level code');

  return {
    id: 'shared-custom',
    code: 'SHARED',
    title: p.t || 'Shared Sector',
    subtitle: 'Imported Custom System',
    hint: 'Custom star system imported from a shared Solstice link.',
    mode: p.bc && p.bc.length > 0 ? 'campaign' : 'sandbox',
    ambientScale: p.s || 'solstice',
    inventory: { well: 2, repulsor: 2 },
    bodies: (p.b || []).map((b, i) => ({
      id: `cb_${i}`,
      type: b.t,
      x: b.x,
      y: b.y,
      vx: b.vx || 0,
      vy: b.vy || 0,
      mass: b.m,
      radius: b.r,
      dynamic: Boolean(b.d),
      movable: Boolean(b.mv),
      spectral: b.sp,
      pulseAmp: b.pa,
      pulseFreq: b.pf,
      pulsePhase: b.pp,
    })),
    emitters: (p.e || []).map((e, i) => ({
      id: `ce_${i}`,
      x: e.x,
      y: e.y,
      angle: e.a,
      speed: e.s,
      ...(e.mn != null ? { minSpeed: e.mn } : {}),
      ...(e.mx != null ? { maxSpeed: e.mx } : {}),
      movable: true,
      streamInterval: e.st || 0,
    })),
    beacons: (p.bc || []).map((b, i) => ({ id: `cbc_${i}`, x: b.x, y: b.y, radius: b.r || 26 })),
    wormholes: (p.wh || []).map(w => ({ id: w.id, pairId: w.p, x: w.x, y: w.y, colorIndex: w.c || 0, movable: true })),
    splitters: (p.sp || []).map((s, i) => ({ id: `csp_${i}`, x: s.x, y: s.y, splitCount: s.n || 2, spreadAngle: s.a || 0.45, movable: true })),
    gates: (p.g || []).map((g, i) => ({ id: `cg_${i}`, x: g.x, y: g.y, angle: g.a || 0, halfWidth: g.w || 46, required: Boolean(g.r), noteIndex: i, movable: true })),
    mirrors: (p.mr || []).map((m, i) => ({ id: `cmr_${i}`, x: m.x, y: m.y, angle: m.a || 0, halfWidth: m.w || 64, required: Boolean(m.r), noteIndex: i + 2, movable: true })),
  };
}
