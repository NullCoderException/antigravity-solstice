/**
 * ANTIGRAVITY: SOLSTICE — Campaign Sectors, Sandbox Cosmic Presets & URL Level Codec
 *
 * 12 hand-crafted Campaign sectors ("The Solstice Relay") + 6 Architect Sandbox presets.
 * Every campaign level's geometry, gravity parameters, and Stardust Mote positions are
 * engineered for gratifying orbital mechanics and verified by automated physics testing.
 */

import { BODY_TYPES, PHYSICS } from './constants.js';

export const CAMPAIGN_LEVELS = [
  // ─── SOL-01: First Light ──────────────────────────────────────────────────
  {
    id: 'sol-01',
    code: 'SOL-01',
    title: 'First Light',
    subtitle: 'Gravitational Slingshot',
    hint: 'Aim above the golden dwarf star so its gravity bends your light-probe around the moon into the Solstice Beacon.',
    mode: 'campaign',
    parNodes: 0,
    inventory: { well: 0, repulsor: 0 },
    ambientScale: 'solstice',
    viewRadius: 560,
    emitters: [
      { id: 'em1', x: -410, y: 80, angle: -0.22, speed: 245 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: 0, y: 15, mass: 2.8, radius: 42, spectral: 'gold', label: 'Aurelia' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -12, y: 155, mass: 0, radius: 34, spectral: 'white' },
    ],
    beacons: [
      { id: 'b1', x: 400, y: 85, radius: 26 },
    ],
    motes: [
      { id: 'm1', x: -165, y: -62 },
      { id: 'm2', x: 18, y: -115 },
      { id: 'm3', x: 225, y: -32 },
    ],
  },

  // ─── SOL-02: Negative Mass ────────────────────────────────────────────────
  {
    id: 'sol-02',
    code: 'SOL-02',
    title: 'Negative Mass',
    subtitle: 'Introducing Antigravity',
    hint: 'Aim over the asteroid wall, then drag the emerald Antigravity Repulsor ABOVE the arc to push your beam down into the beacon!',
    mode: 'campaign',
    parNodes: 1,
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
      {
        id: 'rep1',
        type: BODY_TYPES.REPULSOR,
        x: -230,
        y: -155,
        mass: -3.2,
        radius: 26,
        movable: true,
        spectral: 'mint',
        label: 'Repulsor α',
      },
    ],
    beacons: [
      { id: 'b1', x: 415, y: 110, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -236, y: 18 },
      { id: 'm2', x: 6, y: -73 },
      { id: 'm3', x: 238, y: 5 },
    ],
  },

  // ─── SOL-03: Twin Pull ────────────────────────────────────────────────────
  {
    id: 'sol-03',
    code: 'SOL-03',
    title: 'Twin Pull',
    subtitle: 'Gravity & Antigravity Counterpoint',
    hint: 'Deploy both a Gravity Well (sapphire) and an Antigravity Repulsor (emerald) to weave an S-curve between the twin moons.',
    mode: 'campaign',
    parNodes: 2,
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
      { id: 'b1', x: 430, y: 120, radius: 26 },
    ],
    motes: [
      { id: 'm1', x: -130, y: 15 },
      { id: 'm2', x: 0, y: 20 },
      { id: 'm3', x: 135, y: -10 },
    ],
  },

  // ─── SOL-04: Photon Sphere ────────────────────────────────────────────────
  {
    id: 'sol-04',
    code: 'SOL-04',
    title: 'Photon Sphere',
    subtitle: 'Relativistic Black Hole Slingshot',
    hint: 'Skim close to the black hole’s luminous photon ring for a relativistic boost and 180° hairpin return.',
    mode: 'campaign',
    parNodes: 0,
    inventory: { well: 0, repulsor: 0 },
    ambientScale: 'kepler',
    viewRadius: 580,
    emitters: [
      { id: 'em1', x: -365, y: -135, angle: -0.12, speed: 245 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: 115, y: 0, mass: 6.4, radius: 34, spectral: 'amber', label: 'Cygnus X' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -175, y: 0, mass: 0, radius: 44 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: -295, y: 0, mass: 0, radius: 42 },
    ],
    beacons: [
      { id: 'b1', x: -355, y: 135, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: -64, y: -222 },
      { id: 'm2', x: 203, y: 14 },
      { id: 'm3', x: -58, y: 223 },
    ],
  },

  // ─── SOL-05: Einstein-Rosen ───────────────────────────────────────────────
  {
    id: 'sol-05',
    code: 'SOL-05',
    title: 'Einstein-Rosen',
    subtitle: 'Quantum Wormhole Transit',
    hint: 'Curve your beam around the blue giant into Portal A — your velocity vector emerges intact from Portal B.',
    mode: 'campaign',
    parNodes: 1,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'dorian',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -435, y: 145, angle: -0.35, speed: 265 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: -225, y: 15, mass: 2.3, radius: 34, spectral: 'blue', label: 'Vega-IV' },
      // Impassable dark-matter wall dividing the sector
      { id: 'w0', type: BODY_TYPES.ASTEROID, x: 0, y: -340, mass: 0, radius: 52 },
      { id: 'w1', type: BODY_TYPES.ASTEROID, x: 0, y: -240, mass: 0, radius: 52 },
      { id: 'w2', type: BODY_TYPES.ASTEROID, x: 0, y: -140, mass: 0, radius: 54 },
      { id: 'w3', type: BODY_TYPES.ASTEROID, x: 0, y: -40, mass: 0, radius: 54 },
      { id: 'w4', type: BODY_TYPES.ASTEROID, x: 0, y: 60, mass: 0, radius: 54 },
      { id: 'w5', type: BODY_TYPES.ASTEROID, x: 0, y: 160, mass: 0, radius: 54 },
      { id: 'w6', type: BODY_TYPES.ASTEROID, x: 0, y: 260, mass: 0, radius: 54 },
      { id: 'w7', type: BODY_TYPES.ASTEROID, x: 0, y: 360, mass: 0, radius: 52 },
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
      { id: 'm1', x: -332, y: -32 },
      { id: 'm2', x: 202, y: -177 },
      { id: 'm3', x: 416, y: -77 },
    ],
  },

  // ─── SOL-06: Chromatic Prism ──────────────────────────────────────────────
  {
    id: 'sol-06',
    code: 'SOL-06',
    title: 'Chromatic Prism',
    subtitle: 'Simultaneous Twin Ignition',
    hint: 'Strike the Crystal Prism to refract one probe into two chromatic beams and ignite both beacons at once.',
    mode: 'campaign',
    parNodes: 1,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'solstice',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -440, y: 0, angle: 0.0, speed: 270 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: 145, y: -125, mass: 2.2, radius: 34, spectral: 'gold' },
      { id: 's2', type: BODY_TYPES.STAR, x: 145, y: 125, mass: 2.2, radius: 34, spectral: 'blue' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: 145, y: 0, mass: 0, radius: 32 },
    ],
    splitters: [
      { id: 'sp1', x: -165, y: 0, radius: 26, splitCount: 2, spreadAngle: 0.62 },
    ],
    beacons: [
      { id: 'b1', x: 425, y: -165, radius: 28 },
      { id: 'b2', x: 425, y: 165, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -30, y: -95 },
      { id: 'm2', x: -30, y: 95 },
      { id: 'm3', x: 310, y: -180 },
    ],
  },

  // ─── SOL-07: Lagrange Waltz ───────────────────────────────────────────────
  {
    id: 'sol-07',
    code: 'SOL-07',
    title: 'Lagrange Waltz',
    subtitle: 'Live Orbiting Binary System',
    hint: 'Two golden stars orbit in real time! Watch the live predictive curve and launch through their shifting gravitational saddle.',
    mode: 'campaign',
    parNodes: 0,
    inventory: { well: 0, repulsor: 1 },
    liveOrbit: false, // Synchronized cleanly to launch so players can fine-tune aim with surgical precision
    ambientScale: 'winter',
    viewRadius: 600,
    emitters: [
      { id: 'em1', x: -435, y: 135, angle: -0.35, speed: 295 },
    ],
    bodies: [
      // Exact circular binary orbit: separation 2R = 230, v = sqrt(G*M / (4*R)) = sqrt(3.6e6 * 2.2 / 460) = 131.2
      { id: 'bin1', type: BODY_TYPES.STAR, x: 0, y: -115, vx: 131.2, vy: 0, mass: 2.2, radius: 34, dynamic: true, spectral: 'gold', label: 'Castor A' },
      { id: 'bin2', type: BODY_TYPES.STAR, x: 0, y: 115, vx: -131.2, vy: 0, mass: 2.2, radius: 34, dynamic: true, spectral: 'amber', label: 'Castor B' },
    ],
    beacons: [
      { id: 'b1', x: 430, y: -120, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -214, y: 140 },
      { id: 'm2', x: -11, y: 62 },
      { id: 'm3', x: 191, y: -81 },
    ],
  },

  // ─── SOL-08: Resonance Cascade ────────────────────────────────────────────
  {
    id: 'sol-08',
    code: 'SOL-08',
    title: 'Resonance Cascade',
    subtitle: 'Harmonic Gate Sequence',
    hint: 'Thread all three luminous Harmonic Gates in one unbroken arc to play the Solstice chord and ignite the beacon.',
    mode: 'campaign',
    parNodes: 2,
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
      { id: 'g1', x: -245, y: -80, angle: -0.35, halfWidth: 50, required: true, noteIndex: 0 },
      { id: 'g2', x: 25, y: -130, angle: 0.25, halfWidth: 50, required: true, noteIndex: 2 },
      { id: 'g3', x: 285, y: -105, angle: 0.45, halfWidth: 52, required: true, noteIndex: 4 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 85, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -245, y: -87 },
      { id: 'm2', x: 70, y: -148 },
      { id: 'm3', x: 310, y: -143 },
    ],
  },

  // ─── SOL-09: Solar Tempest ────────────────────────────────────────────────
  {
    id: 'sol-09',
    code: 'SOL-09',
    title: 'Solar Tempest',
    subtitle: 'Plasma Currents & Braking Wells',
    hint: 'Ride the luminous Solar Wind corridor into the far wormhole, then bend your accelerated exit into the beacon.',
    mode: 'campaign',
    parNodes: 1,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'dorian',
    viewRadius: 620,
    emitters: [
      { id: 'em1', x: -445, y: -155, angle: 0.05, speed: 215 },
    ],
    winds: [
      { id: 'wind1', x: -120, y: -155, width: 420, height: 120, angle: 0.0, strength: 310 },
      { id: 'wind2', x: 85, y: 155, width: 340, height: 115, angle: 0.0, strength: 220 },
    ],
    bodies: [
      { id: 's1', type: BODY_TYPES.STAR, x: 270, y: -15, mass: 2.8, radius: 36, spectral: 'amber' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: -95, y: 15, mass: 0, radius: 44 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 35, y: 15, mass: 0, radius: 44 },
    ],
    wormholes: [
      { id: 'wh1', pairId: 'wh2', x: 325, y: -165, radius: 28, colorIndex: 1 },
      { id: 'wh2', pairId: 'wh1', x: -245, y: 165, radius: 28, colorIndex: 1 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 155, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -241, y: -18 },
      { id: 'm2', x: 5, y: 118 },
      { id: 'm3', x: 200, y: 171 },
    ],
  },

  // ─── SOL-10: Three-Body Triptych ──────────────────────────────────────────
  {
    id: 'sol-10',
    code: 'SOL-10',
    title: 'Three-Body Triptych',
    subtitle: 'Symmetric Twin-Orbit Split',
    hint: 'Split your beam through the central prism so both rays curve around opposite twin stars into dual beacons.',
    mode: 'campaign',
    parNodes: 1,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'kepler',
    viewRadius: 620,
    emitters: [
      { id: 'em1', x: -455, y: 0, angle: 0.0, speed: 275 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: 220, y: 0, mass: 3.4, radius: 32, spectral: 'amber' },
      { id: 's1', type: BODY_TYPES.STAR, x: -15, y: -185, mass: 2.3, radius: 32, spectral: 'blue' },
      { id: 's2', type: BODY_TYPES.STAR, x: -15, y: 185, mass: 2.3, radius: 32, spectral: 'gold' },
    ],
    splitters: [
      { id: 'sp1', x: -240, y: 0, radius: 25, splitCount: 2, spreadAngle: 0.85 },
    ],
    beacons: [
      { id: 'b1', x: 435, y: -165, radius: 28 },
      { id: 'b2', x: 435, y: 165, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -115, y: -95 },
      { id: 'm2', x: -115, y: 95 },
      { id: 'm3', x: 235, y: -145 },
    ],
  },

  // ─── SOL-11: Event Horizon Relay ──────────────────────────────────────────
  {
    id: 'sol-11',
    code: 'SOL-11',
    title: 'Event Horizon Relay',
    subtitle: 'Singularity & Wormhole Chain',
    hint: 'Sling past the black hole through the Harmonic Gate into the twin wormholes, using antigravity to align your exit.',
    mode: 'campaign',
    parNodes: 2,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'kepler',
    viewRadius: 630,
    emitters: [
      { id: 'em1', x: -450, y: 170, angle: -0.52, speed: 290 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: -130, y: 20, mass: 4.5, radius: 34, spectral: 'amber', label: 'Sagittarius' },
      { id: 's1', type: BODY_TYPES.STAR, x: 235, y: 120, mass: 2.6, radius: 34, spectral: 'blue' },
      { id: 'a1', type: BODY_TYPES.ASTEROID, x: 45, y: -175, mass: 0, radius: 40 },
      { id: 'a2', type: BODY_TYPES.ASTEROID, x: 45, y: 15, mass: 0, radius: 42 },
      { id: 'a3', type: BODY_TYPES.ASTEROID, x: 45, y: 185, mass: 0, radius: 40 },
    ],
    gates: [
      { id: 'g1', x: -135, y: -135, angle: 0.1, halfWidth: 56, required: true, noteIndex: 1 },
    ],
    wormholes: [
      { id: 'wh1', pairId: 'wh2', x: -115, y: -215, radius: 28, colorIndex: 0 },
      { id: 'wh2', pairId: 'wh1', x: 185, y: -195, radius: 28, colorIndex: 0 },
    ],
    beacons: [
      { id: 'b1', x: 430, y: 135, radius: 28 },
    ],
    motes: [
      { id: 'm1', x: -294, y: -5 },
      { id: 'm2', x: -11, y: -90 },
      { id: 'm3', x: 226, y: -17 },
    ],
  },

  // ─── SOL-12: The Solstice Crown (Grand Finale!) ───────────────────────────
  {
    id: 'sol-12',
    code: 'SOL-12',
    title: 'The Solstice Crown',
    subtitle: 'Grand Constellation Finale',
    hint: 'Ignite all three Crown Beacons with one master beam split through the Solstice Prism around the central singularity.',
    mode: 'campaign',
    parNodes: 2,
    inventory: { well: 1, repulsor: 1 },
    ambientScale: 'solstice',
    viewRadius: 660,
    emitters: [
      { id: 'em1', x: -480, y: 0, angle: 0.0, speed: 295 },
    ],
    bodies: [
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: 60, y: 0, mass: 4.4, radius: 34, spectral: 'solstice', label: 'Solstice Core' },
      { id: 'r1', type: BODY_TYPES.REPULSOR, x: -110, y: -155, mass: -1.8, radius: 24, spectral: 'mint' },
      { id: 'r2', type: BODY_TYPES.REPULSOR, x: -110, y: 155, mass: -1.8, radius: 24, spectral: 'mint' },
      { id: 's1', type: BODY_TYPES.STAR, x: 265, y: -190, mass: 1.9, radius: 28, spectral: 'gold' },
      { id: 's2', type: BODY_TYPES.STAR, x: 265, y: 190, mass: 1.9, radius: 28, spectral: 'gold' },
    ],
    splitters: [
      { id: 'sp1', x: -275, y: 0, radius: 26, splitCount: 3, spreadAngle: 0.56 },
    ],
    gates: [
      { id: 'g1', x: 270, y: 0, angle: 0.0, halfWidth: 54, required: false, noteIndex: 4 },
    ],
    beacons: [
      { id: 'b1', x: 445, y: -175, radius: 30 },
      { id: 'b2', x: 455, y: 0, radius: 30 },
      { id: 'b3', x: 445, y: 175, radius: 30 },
    ],
    motes: [
      { id: 'm1', x: 45, y: -155 },
      { id: 'm2', x: 45, y: 155 },
      { id: 'm3', x: 350, y: 0 },
    ],
  },
];

/**
 * Architect Sandbox Cosmic Presets
 * Live, mesmerizing, interactive orbital & harmonic playgrounds!
 */
export const SANDBOX_PRESETS = [
  // ─── 1. The Solstice Star (Default Background & Christmas Centerpiece!) ───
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
      // Ring of 4 alternating Gravity / Antigravity nodes sculpting a 4-point star
      { id: 'n1', type: BODY_TYPES.REPULSOR, x: 0, y: -185, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'n2', type: BODY_TYPES.REPULSOR, x: 0, y: 185, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'n3', type: BODY_TYPES.REPULSOR, x: -205, y: 0, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      { id: 'n4', type: BODY_TYPES.REPULSOR, x: 205, y: 0, mass: -1.65, radius: 22, movable: true, spectral: 'mint' },
      // Two delicate orbiting solstice moons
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
    // Classical dimensionless Figure-8 solution (G=1, m=1):
    // x1 = -0.97000436, y1 = 0.24308753, vx3 = -0.93240737, vy3 = -0.86473146
    // Scaled by L = 210, mass M = 2.0, velocity scale V = sqrt(G * M / L)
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
    hint: 'Twin orbiting black holes warp background starlight and bend streams of luminous photons around their photon spheres.',
    mode: 'sandbox',
    ambientScale: 'kepler',
    viewRadius: 620,
    bodies: [
      // Binary BH: separation 2R = 260, M = 3.2 -> v = sqrt(3.6e6 * 3.2 / (4 * 130)) = 148.8
      { id: 'bh1', type: BODY_TYPES.BLACK_HOLE, x: -130, y: 0, vx: 0, vy: -148.8, mass: 3.2, radius: 32, dynamic: true, spectral: 'amber', label: 'GW-A' },
      { id: 'bh2', type: BODY_TYPES.BLACK_HOLE, x: 130, y: 0, vx: 0, vy: 148.8, mass: 3.2, radius: 32, dynamic: true, spectral: 'violet', label: 'GW-B' },
    ],
    emitters: [
      { id: 'em1', x: -470, y: -150, angle: 0.14, speed: 305, movable: true, streamInterval: 0.75, streamPhase: 0.4 },
      { id: 'em2', x: -470, y: 150, angle: -0.14, speed: 305, movable: true, streamInterval: 0.75, streamPhase: 0.0 },
    ],
  },

  // ─── 4. Miniature Solar System ────────────────────────────────────────────
  {
    id: 'preset-solar-system',
    code: 'ORRERY-04',
    title: 'Keplerian Orrery',
    subtitle: '4-Planet Live Solar System',
    hint: 'Spawn new planets anywhere — they automatically receive circular orbital velocity! Launch probes to tour the system.',
    mode: 'sandbox',
    ambientScale: 'dorian',
    viewRadius: 660,
    bodies: [
      { id: 'sun', type: BODY_TYPES.STAR, x: 0, y: 0, mass: 5.0, radius: 42, spectral: 'gold', label: 'Helios' },
      // v_c = sqrt(3.6e6 * 5.0 / r) = sqrt(18e6 / r)
      { id: 'p1', type: BODY_TYPES.PLANET, x: 115, y: 0, vx: 0, vy: 395.6, mass: 0.02, radius: 11, dynamic: true, spectral: 'amber', label: 'Mercury' },
      { id: 'p2', type: BODY_TYPES.PLANET, x: -195, y: 0, vx: 0, vy: -303.8, mass: 0.05, radius: 15, dynamic: true, spectral: 'blue', label: 'Terra' },
      { id: 'p3', type: BODY_TYPES.PLANET, x: 0, y: 295, vx: -247.0, vy: 0, mass: 0.14, radius: 21, dynamic: true, spectral: 'gold', label: 'Jove' },
      { id: 'p4', type: BODY_TYPES.PLANET, x: 0, y: -410, vx: 209.5, vy: 0, mass: 0.08, radius: 16, dynamic: true, spectral: 'mint', label: 'Borealis' },
    ],
    emitters: [
      { id: 'em1', x: -495, y: -210, angle: 0.34, speed: 275, movable: true, streamInterval: 0 },
    ],
  },

  // ─── 5. Antigravity Kaleidoscope ──────────────────────────────────────────
  {
    id: 'preset-kaleidoscope',
    code: 'ORRERY-05',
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

  // ─── 6. Blank Deep Space ──────────────────────────────────────────────────
  {
    id: 'preset-blank',
    code: 'ORRERY-06',
    title: 'Blank Cosmos',
    subtitle: 'Custom System & Puzzle Studio',
    hint: 'Select tools below to spawn stars, black holes, antigravity repulsors, wormholes, prisms, and beacons. Export via Share!',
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

/** Serialize a world into a compact URL-safe base64 level code */
export function encodeLevelCode(world) {
  const payload = {
    v: 1,
    t: world.title || 'Custom Sector',
    s: world.ambientScale || 'solstice',
    b: world.bodies.map(b => ({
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
    })),
    e: world.emitters.map(e => ({
      x: Math.round(e.x),
      y: Math.round(e.y),
      a: Math.round(e.angle * 1000) / 1000,
      s: Math.round(e.speed),
      st: Math.round((e.streamInterval || 0) * 100) / 100,
    })),
    bc: world.beacons.map(b => ({ x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.radius) })),
    wh: world.wormholes.map(w => ({ id: w.id, p: w.pairId, x: Math.round(w.x), y: Math.round(w.y), c: w.colorIndex })),
    sp: world.splitters.map(s => ({ x: Math.round(s.x), y: Math.round(s.y), n: s.splitCount, a: Math.round(s.spreadAngle * 100) / 100 })),
    g: world.gates.map(g => ({ x: Math.round(g.x), y: Math.round(g.y), a: Math.round(g.angle * 100) / 100, w: Math.round(g.halfWidth), r: g.required ? 1 : 0 })),
  };
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decode a URL-safe base64 level code back into a world config */
export function decodeLevelCode(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '==='.slice((b64.length + 3) % 4);
  const json = decodeURIComponent(escape(atob(padded)));
  const p = JSON.parse(json);
  if (!p || p.v !== 1) throw new Error('Invalid level code');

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
    })),
    emitters: (p.e || []).map((e, i) => ({
      id: `ce_${i}`,
      x: e.x,
      y: e.y,
      angle: e.a,
      speed: e.s,
      movable: true,
      streamInterval: e.st || 0,
    })),
    beacons: (p.bc || []).map((b, i) => ({ id: `cbc_${i}`, x: b.x, y: b.y, radius: b.r || 26 })),
    wormholes: (p.wh || []).map(w => ({ id: w.id, pairId: w.p, x: w.x, y: w.y, colorIndex: w.c || 0, movable: true })),
    splitters: (p.sp || []).map((s, i) => ({ id: `csp_${i}`, x: s.x, y: s.y, splitCount: s.n || 2, spreadAngle: s.a || 0.45, movable: true })),
    gates: (p.g || []).map((g, i) => ({ id: `cg_${i}`, x: g.x, y: g.y, angle: g.a || 0, halfWidth: g.w || 46, required: Boolean(g.r), noteIndex: i, movable: true })),
  };
}
