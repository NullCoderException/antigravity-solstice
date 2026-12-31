/**
 * ANTIGRAVITY: SOLSTICE — Retina 2D Vector Telemetry & Interactive Overlay Layer (v2.6)
 *
 * Draws razor-sharp aerospace & sacred-geometry instrumentation over the WebGL2 canvas:
 *  - Persistent Constellation Memory arcs connecting ignited beacons, gates & motes
 *  - Luminous Phase Mirrors with crystalline bevels, normal indicators & flash caustics
 *  - Tapered predictive trajectory (bright launch, whispered finish) & Stargazer short preview
 *  - Launch affordances: photon-sphere band, pulsar envelope, orbital preview loops
 *  - Harmonic Gates with resonant vibrating strings and musical degree markers
 *  - Sympathetic shimmers on the motes, gates, mirrors & beacons sounding in the Harmonic Focus chord
 *  - Wormhole quantum tethers, aim protractors, movable node mass rings & shockwave rings
 */

import {
  BODY_TYPES,
  PHYSICS,
  PREVIEW,
  WORMHOLE_COLORS,
  getAimAngleDeg,
  getAimHandleScreenPos,
  getMassKnob,
  getMassRingRadiusPx,
  hasMassRing,
} from '../sim/constants.js';
import {
  stepDynamicBodies,
  resolvePreviewSamples,
  computeStargazerCut,
} from '../sim/physics.js';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
/** Matches the photon-skim band in physics.js */
const PHOTON_SPHERE_RATIO = 2.55;

/** Chord levels below this stay dark; shimmers grow from zero above it so nothing ever pops in */
const SHIMMER_FLOOR = 0.06;
const shimmerStrength = (level, activity) =>
  Math.max(0, Math.min(1, level * activity) - SHIMMER_FLOOR) / (1 - SHIMMER_FLOOR);

const smooth01 = (t) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

const previewAlpha = (age) =>
  1 - (1 - PREVIEW.TAIL_ALPHA) * smooth01((age / PHYSICS.MAX_PROBE_LIFETIME - PREVIEW.FULL_UNTIL) / (1 - PREVIEW.FULL_UNTIL));

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export class OverlayRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = 1;
    this.cssHeight = 1;

    this.rings = [];
    this.callouts = [];
    this.showLabels = true;
    this.showPrediction = true;
    this._orbitCache = { key: '', paths: [] };

    this.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }

  resize(cssWidth, cssHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    this.canvas.width = Math.floor(this.cssWidth * this.dpr);
    this.canvas.height = Math.floor(this.cssHeight * this.dpr);
  }

  addRing(x, y, maxRadius = 110, color = '#ffe394', duration = 0.75, lineWidth = 2.2, dualColor = null) {
    this.rings.push({ x, y, maxRadius, color, dualColor, age: 0, duration, lineWidth });
  }

  /** Transcendent golden-cyan constellation shockwave ring triggered on sector clear */
  addConstellationShockwave(x, y, maxRadius = 430) {
    this.addRing(x, y, maxRadius, '#ffe394', 1.35, 3.2, '#38f5c7');
    this.addRing(x, y, maxRadius * 0.72, '#38f5c7', 1.15, 2.0);
  }

  addCallout(x, y, text, color = '#ffe394', duration = 1.35) {
    this.callouts.push({ x, y, text, color, age: 0, duration });
  }

  clearEffects() {
    this.rings.length = 0;
    this.callouts.length = 0;
  }

  update(dt) {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].age += dt;
      if (this.rings[i].age >= this.rings[i].duration) this.rings.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].age += dt;
      if (this.callouts[i].age >= this.callouts[i].duration) this.callouts.splice(i, 1);
    }
  }

  worldToScreen(wx, wy, camera) {
    const camX = camera.x + (camera.shakeX || 0);
    const camY = camera.y + (camera.shakeY || 0);
    return {
      x: this.cssWidth * 0.5 + (wx - camX) * camera.zoom,
      y: this.cssHeight * 0.5 + (wy - camY) * camera.zoom,
    };
  }

  render(world, camera, prediction, uiState, time, harmonicFocus = null, focus = null, sculptActivity = 0) {
    const ctx = this.ctx;
    const hf = Math.max(0, Math.min(1, harmonicFocus ?? uiState?.harmonicFocus ?? 0));
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);

    const w2s = (wx, wy) => this.worldToScreen(wx, wy, camera);

    // 0. Glowing Constellation Memory Lines (sacred geometry connecting live harmonic hits!)
    if (world.constellationLinks && world.constellationLinks.length > 0) {
      this._drawConstellationLinks(ctx, world.constellationLinks, w2s);
    }

    // 1. Wormhole Quantum Tethers
    this._drawWormholeTethers(ctx, world, w2s, uiState, time);

    // 2. Solar Wind Corridor subtle aerospace boundary ticks
    this._drawWindFrames(ctx, world, camera, w2s);

    // 3. Phase Mirrors (crystalline relativistic reflectors)
    if (world.mirrors && world.mirrors.length > 0) {
      this._drawPhaseMirrors(ctx, world, camera, w2s, uiState, time);
    }

    // 4. Harmonic Gates (twin pylons + luminous chord string)
    this._drawHarmonicGates(ctx, world, w2s, uiState, time);

    // 4b. Launch affordances: hollow beacon sockets, photon bands, pulsar envelopes, orbit loops
    if (!uiState.titleOpen && !uiState.cinemaMode) {
      this._drawBeaconSockets(ctx, world, camera, w2s, time);
      this._drawPhotonSpheres(ctx, world, camera, w2s, uiState, time);
      if (world.status === 'ready' && world.mode !== 'sandbox') {
        this._drawPulsarEnvelopes(ctx, world, camera, w2s, time);
        this._drawOrbitPreviews(ctx, world, camera, w2s, time);
      }
    }

    // 4c. Targets glow in sympathy with the note they add to the building chord
    if (focus && sculptActivity > SHIMMER_FLOOR && !uiState.hidePrediction && !uiState.titleOpen && !uiState.cinemaMode) {
      this._drawSympatheticShimmers(ctx, world, camera, w2s, focus, sculptActivity, time);
    }

    // 5. Previous Shot Ghost Trail & Closest-Approach Near-Miss Marker
    if (world.ghostTrails && world.ghostTrails.length > 0 && world.mode !== 'sandbox' && !uiState.cinemaMode) {
      this._drawGhostTrails(ctx, world.ghostTrails, w2s);
    }
    if (
      world.nearMissMarker &&
      world.nearMissMarker.minDist <= PHYSICS.NEAR_MISS_MAX_DIST &&
      world.mode !== 'sandbox' &&
      !uiState.cinemaMode &&
      !uiState.titleOpen &&
      (world.status === 'failed' || world.status === 'ready')
    ) {
      this._drawNearMissMarker(ctx, world.nearMissMarker, camera, w2s);
    }

    // 6. Real-time Predictive Trajectory
    if (this.showPrediction && prediction && prediction.paths.length > 0 && !uiState.hidePrediction && !uiState.cinemaMode) {
      this._drawPrediction(ctx, world, prediction, w2s, uiState.stargazer, hf, time);
    }

    // 7. Interactive Movable Body Rings, Mass Handles & Labels
    if (!uiState.titleOpen && !uiState.cinemaMode) {
      this._drawBodyInstrumentation(ctx, world, camera, w2s, uiState, time);
    }

    // 8. Emitter Aim Vector & Tactile Slingshot Handle
    if (!uiState.hideAim && !uiState.cinemaMode) {
      this._drawEmitterControls(ctx, world, camera, w2s, uiState, time, hf);
    }

    // 9. Sandbox / Inventory Placement Preview & Forbidden Drag Zone Feedback
    if (uiState.placementPreview && !uiState.cinemaMode) {
      this._drawPlacementPreview(ctx, uiState.placementPreview, camera, w2s);
    }
    if (uiState.dragInvalidPreview && !uiState.cinemaMode) {
      this._drawPlacementPreview(ctx, uiState.dragInvalidPreview, camera, w2s);
    }

    // 10. Expanding Shockwave Rings & Floating Telemetry Callouts
    this._drawEffects(ctx, camera, w2s, uiState.cinemaMode);

    ctx.restore();
  }

  _drawConstellationLinks(ctx, links, w2s) {
    ctx.save();
    for (const l of links) {
      const p1 = w2s(l.x1, l.y1);
      const p2 = w2s(l.x2, l.y2);
      const fadeIn = Math.min(1, l.age * 4.5);
      ctx.strokeStyle = l.color || '#ffe394';
      ctx.globalAlpha = 0.24 * fadeIn;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Tiny constellation star-node diamond at endpoints
      ctx.setLineDash([]);
      ctx.fillStyle = l.color || '#ffe394';
      ctx.globalAlpha = 0.45 * fadeIn;
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawPhaseMirrors(ctx, world, camera, w2s, uiState, time) {
    for (const m of world.mirrors) {
      const perpX = -Math.sin(m.angle) * m.halfWidth;
      const perpY = Math.cos(m.angle) * m.halfWidth;
      const a = w2s(m.x - perpX, m.y - perpY);
      const b = w2s(m.x + perpX, m.y + perpY);
      const mid = w2s(m.x, m.y);
      const isSelected = uiState.selectedId === m.id;
      const isHovered = uiState.hoveredId === m.id;
      const flash = m.flashTime || 0;

      ctx.save();
      if (m.required) this._drawResonantTrim(ctx, m, a, b, mid, time);

      // Iridescent reflective surface bar
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const edgeCol = m.required ? '#ffd27a' : '#72e8ff';
      grad.addColorStop(0, edgeCol);
      grad.addColorStop(0.5, flash > 0.05 ? '#ffffff' : (m.required ? '#ff7fd6' : '#f7b2ff'));
      grad.addColorStop(1, edgeCol);

      ctx.strokeStyle = grad;
      ctx.lineWidth = (isSelected || isHovered) ? 4.4 : (3.2 + flash * 2.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Razor-sharp white crystal specular spine
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Twin faceted end-cap crystals
      for (const pt of [a, b]) {
        ctx.fillStyle = '#0d1024';
        ctx.strokeStyle = m.required ? '#ffd27a' : '#f2a8ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (m.required) this._drawRune(ctx, mid, m.angle, 9, m.struck, '#ffd27a', '#ff7fd6');

      // Subtle normal chevron tick showing mirror plane orientation
      const tick = m.required ? 26 : 11;
      const nx = Math.cos(m.angle) * tick;
      const ny = Math.sin(m.angle) * tick;
      ctx.strokeStyle = 'rgba(242, 168, 255, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mid.x - nx * 0.6, mid.y - ny * 0.6);
      ctx.lineTo(mid.x + nx * 0.6, mid.y + ny * 0.6);
      ctx.stroke();

      if (this.showLabels && (isHovered || isSelected)) {
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = '#f2b8ff';
        ctx.textAlign = 'center';
        ctx.fillText(m.required ? 'RESONANT MIRROR · REQUIRED' : 'PHASE MIRROR', mid.x, mid.y - 22);
      }
      ctx.restore();
    }
  }

  /** Twin golden-magenta rails framing a required mirror; they flare once it has been struck */
  _drawResonantTrim(ctx, m, a, b, mid, time) {
    const ox = Math.cos(m.angle) * 8;
    const oy = Math.sin(m.angle) * 8;
    const breathe = 0.5 + 0.5 * Math.sin(time * 2.2);
    const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    grad.addColorStop(0, '#ffd27a');
    grad.addColorStop(0.5, '#ff7fd6');
    grad.addColorStop(1, '#ffd27a');
    ctx.save();
    ctx.strokeStyle = grad;
    ctx.lineWidth = m.struck ? 2.4 : 1.4;
    ctx.globalAlpha = m.struck ? 1 : 0.62 + 0.2 * breathe;
    ctx.shadowColor = '#ff9ad8';
    ctx.shadowBlur = m.struck ? 18 : 5;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(a.x + ox * side, a.y + oy * side);
      ctx.lineTo(b.x + ox * side, b.y + oy * side);
    }
    // Close the frame at both ends
    for (const pt of [a, b]) {
      ctx.moveTo(pt.x - ox, pt.y - oy);
      ctx.lineTo(pt.x + ox, pt.y + oy);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** Diamond lock rune: hollow while the requirement is open, filled and flaring once it is met */
  _drawRune(ctx, c, angle, size, active, color, accent) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(angle);
    ctx.shadowColor = accent;
    ctx.shadowBlur = active ? 16 : 6;
    ctx.fillStyle = active ? '#fff6dc' : '#0d1024';
    ctx.strokeStyle = active ? '#ffffff' : color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size, 0);
    ctx.lineTo(0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? accent : color;
    ctx.beginPath();
    ctx.arc(0, 0, size * (active ? 0.36 : 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawWormholeTethers(ctx, world, w2s, uiState, time) {
    const drawn = new Set();
    for (const wh of world.wormholes) {
      const key = [wh.id, wh.pairId].sort().join(':');
      if (drawn.has(key)) continue;
      drawn.add(key);
      const partner = world.wormholes.find(w => w.id === wh.pairId);
      if (!partner) continue;

      const p1 = w2s(wh.x, wh.y);
      const p2 = w2s(partner.x, partner.y);
      const col = WORMHOLE_COLORS[wh.colorIndex % WORMHOLE_COLORS.length].hex;
      const isHovered = uiState.hoveredId === wh.id || uiState.hoveredId === partner.id;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = isHovered ? 0.58 : 0.20;
      ctx.lineWidth = isHovered ? 1.8 : 1.05;
      ctx.setLineDash([5, 8]);
      ctx.lineDashOffset = -time * 26;
      ctx.beginPath();
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5 - 26;
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      if (this.showLabels && !uiState.cinemaMode) {
        ctx.save();
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.74;
        ctx.textAlign = 'center';
        ctx.fillText(isHovered ? 'PORTAL A' : 'A', p1.x, p1.y + 36);
        ctx.fillText(isHovered ? 'PORTAL B' : 'B', p2.x, p2.y + 36);
        ctx.restore();
      }
    }
  }

  _drawWindFrames(ctx, world, camera, w2s) {
    for (const w of world.winds) {
      const c = w2s(w.x, w.y);
      const sw = w.width * camera.zoom;
      const sh = w.height * camera.zoom;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(w.angle);
      ctx.strokeStyle = 'rgba(104, 210, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.48)';
      ctx.lineWidth = 1.4;
      for (let i = -1; i <= 1; i++) {
        const cx = i * sw * 0.25;
        ctx.beginPath();
        ctx.moveTo(cx - 5, -7);
        ctx.lineTo(cx + 4, 0);
        ctx.lineTo(cx - 5, 7);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawHarmonicGates(ctx, world, w2s, uiState, time) {
    for (const g of world.gates) {
      const perpX = -Math.sin(g.angle) * g.halfWidth;
      const perpY = Math.cos(g.angle) * g.halfWidth;
      const a = w2s(g.x - perpX, g.y - perpY);
      const b = w2s(g.x + perpX, g.y + perpY);
      const mid = w2s(g.x, g.y);
      const nx = Math.cos(g.angle);
      const ny = Math.sin(g.angle);

      const { triggered, required } = g;
      const activeCol = triggered ? '#ffe394' : (required ? '#9fd4ff' : '#73b7ff');

      ctx.save();
      // Both clocks are world time: the string rings from the moment it was crossed
      const vib = triggered ? Math.exp(-Math.max(0, world.time - g.triggerTime) * 3.5) * 10 : 0;
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = triggered ? 2.8 : (required ? 2.0 : 1.3);
      ctx.globalAlpha = triggered ? 0.94 : (required ? 0.72 : 0.38);
      if (!required && !triggered) ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      if (vib > 0.2) {
        const sway = Math.sin(time * 42) * vib;
        ctx.quadraticCurveTo(mid.x + nx * sway, mid.y + ny * sway, b.x, b.y);
      } else {
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (required) {
        // Double-pylon lock frame: a bracket clamps each end of the string
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const tx = (b.x - a.x) / len;
        const ty = (b.y - a.y) / len;
        const spread = triggered ? 13 : 9; // the clamps open when the gate unlocks
        ctx.globalAlpha = triggered ? 1 : 0.9;
        ctx.lineWidth = 2;
        ctx.shadowColor = activeCol;
        ctx.shadowBlur = triggered ? 14 : 5;
        for (const [pt, inward] of [[a, 1], [b, -1]]) {
          const ix = tx * inward * 11;
          const iy = ty * inward * 11;
          ctx.beginPath();
          for (const side of [-1, 1]) {
            const sx = pt.x + nx * spread * side;
            const sy = pt.y + ny * spread * side;
            ctx.moveTo(pt.x + nx * 4 * side - ix * 0.5, pt.y + ny * 4 * side - iy * 0.5);
            ctx.lineTo(sx - ix * 0.5, sy - iy * 0.5);
            ctx.lineTo(sx + ix, sy + iy);
          }
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        this._drawRune(ctx, mid, g.angle, Math.min(7.5, len * 0.16), triggered, activeCol, '#ffe394');
      }

      ctx.globalAlpha = required || triggered ? 1 : 0.7;
      for (const pt of [a, b]) {
        ctx.fillStyle = '#0a1324';
        ctx.strokeStyle = activeCol;
        ctx.lineWidth = required ? 2 : 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, required ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = activeCol;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, required ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const deg = ROMAN[g.noteIndex % ROMAN.length];
      ctx.font = `600 10px ${MONO}`;
      ctx.fillStyle = activeCol;
      ctx.globalAlpha = required ? 0.9 : 0.55;
      ctx.textAlign = 'center';
      if (uiState.hoveredId === g.id || uiState.selectedId === g.id) {
        ctx.fillText(`HARMONIC GATE ${deg}${required ? ' · REQUIRED' : ''}`, mid.x, Math.min(a.y, b.y) - 18);
      } else {
        // Label the end with more open space around it
        const room = (pt) => Math.min(Infinity, ...world.bodies.map((bd) => {
          const q = w2s(bd.x, bd.y);
          return Math.hypot(q.x - pt.x, q.y - pt.y);
        }));
        const end = room(a) > room(b) ? a : b;
        ctx.fillText(required ? `♪ ${deg}` : deg, end.x, end.y - 16);
      }
      ctx.restore();
    }
  }

  /** Crisp vector accents on dormant beacons: four notches pointing into the empty socket */
  _drawBeaconSockets(ctx, world, camera, w2s, time) {
    for (const bc of world.beacons) {
      if (bc.ignited) continue;
      const s = w2s(bc.x, bc.y);
      const r = bc.radius * camera.zoom;
      const inviting = 0.5 + 0.5 * Math.sin(time * 1.9 + bc.pulsePhase);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.fillStyle = '#ffe394';
      ctx.globalAlpha = 0.6 + 0.3 * inviting;
      const tip = r * (1.36 - 0.06 * inviting);
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(tip, 0);
        ctx.lineTo(tip + 7, -3.6);
        ctx.lineTo(tip + 7, 3.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Continuous glows scaled by each target's own chord level. The levels are already Stargazer-cut
   * and beacons plateau outside their capture radius, so nothing here can reveal a hit.
   */
  _drawSympatheticShimmers(ctx, world, camera, w2s, focus, activity, time) {
    const { zoom } = camera;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (const bp of focus.beaconProximities) {
      const v = shimmerStrength(bp.level, activity);
      const bc = v > 0 && world.beacons.find(b => b.id === bp.id);
      if (!bc || bc.ignited) continue;
      const breath = 0.5 + 0.5 * Math.sin(time * 1.9 + (bc.pulsePhase || 0));
      const s = w2s(bc.x, bc.y);
      const r = bc.radius * zoom;
      const outer = r * (2.3 + 0.35 * v + 0.12 * breath);
      const a = v * (0.26 + 0.08 * breath);
      const glow = ctx.createRadialGradient(s.x, s.y, r * 0.7, s.x, s.y, outer);
      glow.addColorStop(0, 'rgba(255, 206, 120, 0)');
      glow.addColorStop(0.32, `rgba(255, 214, 138, ${a.toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 176, 96, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, outer, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const gp of focus.mechanicProximities) {
      const v = shimmerStrength(gp.level, activity);
      const isMirror = gp.kind === 'mirror';
      const m = v > 0 && (isMirror ? world.mirrors : world.gates).find(o => o.id === gp.id);
      if (!m) continue;
      const breath = 0.5 + 0.5 * Math.sin(time * 2.4 + m.x * 0.01);
      const px = -Math.sin(m.angle) * m.halfWidth;
      const py = Math.cos(m.angle) * m.halfWidth;
      const ends = [w2s(m.x - px, m.y - py), w2s(m.x + px, m.y + py)];
      const rgb = isMirror ? '255, 176, 214' : '142, 236, 232';
      // Mirrors shimmer along both rails, gates along the string between their pylons
      const offset = isMirror ? 8 : 0;
      const ox = Math.cos(m.angle) * offset;
      const oy = Math.sin(m.angle) * offset;
      ctx.beginPath();
      for (const side of (isMirror ? [-1, 1] : [0])) {
        ctx.moveTo(ends[0].x + ox * side, ends[0].y + oy * side);
        ctx.lineTo(ends[1].x + ox * side, ends[1].y + oy * side);
      }
      for (const [width, alpha] of [[16, 0.09], [7, 0.17]]) {
        ctx.strokeStyle = `rgba(${rgb}, ${(v * (alpha + 0.05 * breath)).toFixed(3)})`;
        ctx.lineWidth = width * (0.75 + 0.35 * v);
        ctx.stroke();
      }
      for (const p of ends) this._drawSoftGlow(ctx, p, 17 + 5 * v + 2 * breath, rgb, v * 0.34);
    }

    for (const mp of focus.moteProximities) {
      const v = shimmerStrength(mp.level, activity);
      if (v <= 0) continue;
      const breath = 0.5 + 0.5 * Math.sin(time * 2.8 + mp.x * 0.02);
      const s = w2s(mp.x, mp.y);
      const r = (17 + 5 * v + 1.6 * breath) * zoom;
      // Hollow at the centre so the mote keeps its own gold
      this._drawSoftGlow(ctx, s, r * 2.1, '126, 232, 255', v * (0.24 + 0.08 * breath), r * 0.75);
      ctx.strokeStyle = `rgba(176, 242, 255, ${(v * (0.52 + 0.14 * breath)).toFixed(3)})`;
      ctx.lineWidth = 0.8 + 0.7 * v;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
      // Breathing facet echoing the mote's own diamond
      const f = r * (1.34 + 0.1 * breath);
      ctx.strokeStyle = `rgba(255, 232, 176, ${(v * 0.3).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - f);
      ctx.lineTo(s.x + f * 0.72, s.y);
      ctx.lineTo(s.x, s.y + f);
      ctx.lineTo(s.x - f * 0.72, s.y);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Radial glow; a non-zero `hollow` radius leaves the middle clear and peaks just outside it */
  _drawSoftGlow(ctx, c, radius, rgb, alpha, hollow = 0) {
    const glow = ctx.createRadialGradient(c.x, c.y, hollow, c.x, c.y, radius);
    if (hollow > 0) glow.addColorStop(0, `rgba(${rgb}, 0)`);
    glow.addColorStop(hollow > 0 ? 0.2 : 0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Dashed amber ring at the outer edge of a Black Hole's +6% photon-skim band */
  _drawPhotonSpheres(ctx, world, camera, w2s, uiState, time) {
    for (const b of world.bodies) {
      if (b.type !== BODY_TYPES.BLACK_HOLE) continue;
      const s = w2s(b.x, b.y);
      const r = b.radius * PHOTON_SPHERE_RATIO * camera.zoom;
      const focused = uiState.hoveredId === b.id || uiState.selectedId === b.id;
      ctx.save();
      ctx.strokeStyle = '#ffc46b';
      ctx.globalAlpha = focused ? 0.95 : (world.status === 'ready' ? 0.72 : 0.5);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -time * 7;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
      if (focused) {
        ctx.font = `600 10px ${MONO}`;
        ctx.fillStyle = '#ffd17a';
        ctx.textAlign = 'center';
        ctx.fillText('PHOTON SPHERE · +6%', s.x, s.y - r - 9);
      }
      ctx.restore();
    }
  }

  /** Breathing ring between a Pulsar's lightest and heaviest phase (visual clock only) */
  _drawPulsarEnvelopes(ctx, world, camera, w2s, time) {
    for (const b of world.bodies) {
      if (b.type !== BODY_TYPES.PULSAR) continue;
      const s = w2s(b.x, b.y);
      const amp = b.pulseAmp ?? 0.6;
      const base = b.radius * 2.1 * camera.zoom;
      const swing = base * 0.42 * amp;
      const wave = Math.sin(time * (b.pulseFreq ?? 2.2) + (b.pulsePhase ?? 0));
      ctx.save();
      ctx.strokeStyle = '#e8a0ff';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.24;
      ctx.setLineDash([2, 5]);
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, base + swing * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.42 + 0.22 * wave;
      ctx.lineWidth = 1.5 + 0.7 * wave;
      ctx.beginPath();
      ctx.arc(s.x, s.y, base + swing * wave, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * One revolution of every dynamic body, integrated on throwaway copies from the t=0 launch state.
   * Cached until a mass or position changes; the live world (and its simTime) is never touched.
   */
  _getOrbitPaths(world) {
    const key = world.id + world.bodies.map(b => `${b.initX},${b.initY},${b.mass.toFixed(2)},${b.dynamic}`).join(';');
    if (this._orbitCache.key === key) return this._orbitCache.paths;
    const sim = world.bodies.map(b => ({
      ...b, x: b.initX, y: b.initY, vx: b.initVx, vy: b.initVy, trail: [],
    }));
    const paths = sim.filter(b => b.dynamic)
      .map(b => ({ body: b, points: [{ x: b.x, y: b.y }], closed: false, left: false }));
    const STRIDE = 3;
    for (let i = 1; i <= 1800 && paths.some(p => !p.closed); i++) {
      stepDynamicBodies(sim, PHYSICS.DT, world.nBodyScale, false, i * PHYSICS.DT);
      if (i % STRIDE !== 0) continue;
      for (const p of paths) {
        if (p.closed) continue;
        const { x, y } = p.body;
        p.points.push({ x, y });
        const away = Math.hypot(x - p.points[0].x, y - p.points[0].y);
        if (away > p.body.radius * 1.5) p.left = true;
        else if (p.left && away < p.body.radius * 0.4) p.closed = true;
      }
    }
    this._orbitCache = { key, paths: paths.map(p => ({ points: p.points, radius: p.body.radius, step: STRIDE * PHYSICS.DT })) };
    return this._orbitCache.paths;
  }

  /** Dotted orbit loop + a future-position ghost gliding along it while the player aims */
  _drawOrbitPreviews(ctx, world, camera, w2s, time) {
    if (!world.bodies.some(b => b.dynamic)) return;
    for (const { points, radius, step } of this._getOrbitPaths(world)) {
      ctx.save();
      ctx.strokeStyle = '#ffe0a0';
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.7;
      ctx.globalAlpha = 0.42;
      ctx.setLineDash([0.1, 7]);
      ctx.beginPath();
      points.forEach((pt, i) => {
        const s = w2s(pt.x, pt.y);
        if (i === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });
      ctx.stroke();

      const ghost = points[Math.floor(Math.max(0, time) / step) % points.length];
      const g = w2s(ghost.x, ghost.y);
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(g.x, g.y, radius * camera.zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Clean, non-cluttered closest-approach marker ("Missed by 14 u") beside the ghost trail */
  _drawNearMissMarker(ctx, nm, camera, w2s) {
    const p = w2s(nm.x, nm.y);
    const b = w2s(nm.beaconX, nm.beaconY);
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    const capturePx = ((nm.beaconRadius || 28) + 6) * camera.zoom;
    const rimX = b.x + ux * Math.min(d, capturePx);
    const rimY = b.y + uy * Math.min(d, capturePx);

    const distUnits = Math.max(1, Math.round(nm.minDist));
    const label = `Missed by ${distUnits} u`;

    ctx.save();
    // Dotted range line from beacon capture rim to closest approach point
    ctx.strokeStyle = 'rgba(255, 206, 126, 0.52)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(rimX, rimY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    // Crisp closest-approach reticle on the ghost trail
    ctx.setLineDash([]);
    ctx.fillStyle = '#090e20';
    ctx.strokeStyle = '#ffd58a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff4d8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Compact glass pill positioned away from the beacon so the socket stays completely clear
    ctx.font = `600 10.5px ${MONO}`;
    const padX = 8;
    const pillH = 20;
    const pillW = Math.ceil(ctx.measureText(label).width) + padX * 2;
    const rawCx = p.x + ux * 22;
    const rawCy = p.y + uy * 18 - (Math.abs(uy) < 0.35 ? 14 : 0);
    const cx = Math.max(pillW * 0.5 + 12, Math.min(this.cssWidth - pillW * 0.5 - 12, rawCx));
    const cy = Math.max(66, Math.min(this.cssHeight - 82, rawCy));
    const rx = cx - pillW * 0.5;
    const ry = cy - pillH * 0.5;

    ctx.fillStyle = 'rgba(8, 12, 26, 0.86)';
    ctx.strokeStyle = 'rgba(255, 208, 130, 0.46)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(rx, ry, pillW, pillH, 999);
    } else {
      ctx.rect(rx, ry, pillW, pillH);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd896';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 0.5);
    ctx.restore();
  }

  _drawGhostTrails(ctx, ghostTrails, w2s) {
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 179, 108, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3, 6]);
    for (const trail of ghostTrails) {
      ctx.beginPath();
      let penDown = false;
      for (let i = 0; i < trail.length; i += 2) {
        const pt = trail[i];
        if (pt.break) {
          penDown = false;
          continue;
        }
        const s = w2s(pt.x, pt.y);
        if (!penDown) {
          ctx.moveTo(s.x, s.y);
          penDown = true;
        } else {
          ctx.lineTo(s.x, s.y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Resolve one predicted path into drawable samples { x, y, age, dist } (or { break: true }).
   * Delegates to shared physics helper so Stargazer visual & Harmonic Focus horizons match 1:1.
   */
  _previewSamples(prediction, idx) {
    return resolvePreviewSamples(prediction, idx);
  }

  /** Stargazer: the preview ends at 600 u or at the first prism, portal or mirror */
  _stargazerCut(samples, events) {
    return computeStargazerCut(samples, events);
  }

  _drawPrediction(ctx, world, prediction, w2s, stargazer, harmonicFocus = 0, time = 0) {
    const leads = world.emitters.length; // later paths are prism children
    const count = stargazer ? Math.min(leads, prediction.paths.length) : prediction.paths.length;
    let markerLimit = stargazer ? 0 : Infinity;
    const hf = harmonicFocus > 0.02 ? Math.min(1, harmonicFocus) : 0;
    const breath = hf > 0 ? (0.5 + 0.5 * Math.sin(time * 3.1)) : 0;

    ctx.save();
    ctx.lineJoin = 'round';
    for (let idx = 0; idx < count; idx++) {
      const pts = this._previewSamples(prediction, idx);
      if (pts.length < 2) continue;
      const cut = stargazer ? this._stargazerCut(pts, prediction.events || []) : null;
      const fadeLen = cut ? Math.min(PREVIEW.STARGAZER_FADE, cut.dist * 0.6) : 0;
      if (cut) markerLimit = Math.max(markerLimit, cut.age - PHYSICS.DT * 2);

      // Subtle lavender-cyan breath enrichment as Harmonic Focus swells (never binary gold!)
      const isLead = idx < leads;
      const rgb = isLead ? '226, 250, 255' : '244, 222, 255';
      const halo = hf > 0
        ? (isLead
          ? `${Math.round(120 + hf * 46)}, ${Math.round(220 - hf * 18)}, 255`
          : `${Math.round(214 + hf * 8)}, ${Math.round(140 + hf * 38)}, 255`)
        : (isLead ? '120, 220, 255' : '214, 140, 255');
      const haloBaseAlpha = 0.20 + hf * (0.12 + 0.03 * breath);
      const haloWidth = 7 + hf * (3.6 + 0.9 * breath);

      let i = 0;
      while (i < pts.length - 1) {
        if (pts[i].break) { i++; continue; }
        // One short run of samples at a single alpha; runs share their end sample so joins are seamless
        const start = pts[i];
        if (cut && start.dist >= cut.dist) break;
        const first = w2s(start.x, start.y);
        ctx.beginPath();
        ctx.moveTo(first.x, first.y);
        let j = i + 1;
        for (; j < pts.length && j <= i + PREVIEW.CHUNK && !pts[j].break; j++) {
          if (cut && pts[j].dist > cut.dist) break;
          const s = w2s(pts[j].x, pts[j].y);
          ctx.lineTo(s.x, s.y);
        }
        let alpha = previewAlpha(start.age);
        if (cut) alpha *= smooth01((cut.dist - start.dist) / Math.max(1, fadeLen));
        if (hf > 0.06) {
          ctx.strokeStyle = `rgba(184, 174, 255, ${(0.075 * hf * alpha * (0.85 + 0.15 * breath)).toFixed(3)})`;
          ctx.lineWidth = 11.5 + hf * 5.5;
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(${halo}, ${(haloBaseAlpha * alpha).toFixed(3)})`;
        ctx.lineWidth = haloWidth;
        ctx.stroke();
        ctx.strokeStyle = `rgba(${rgb}, ${(0.98 * alpha).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        i = Math.max(j - 1, i + 1);
      }
    }

    // Event glyphs taper with the line they sit on, and never reach past a Stargazer cut
    for (const ev of (prediction.events || [])) {
      const age = (ev.step + 1) * PHYSICS.DT;
      if (age > markerLimit) continue;
      const s = w2s(ev.x, ev.y);
      ctx.globalAlpha = previewAlpha(age) * 0.9;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (ev.type === 'impact' || ev.type === 'event_horizon') {
        ctx.strokeStyle = ev.type === 'event_horizon' ? '#ff765c' : '#ffa566';
        ctx.moveTo(s.x - 6, s.y - 6); ctx.lineTo(s.x + 6, s.y + 6);
        ctx.moveTo(s.x + 6, s.y - 6); ctx.lineTo(s.x - 6, s.y + 6);
      } else if (ev.type === 'photon_skim') {
        ctx.strokeStyle = '#ffd680';
        ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      } else if (ev.type === 'mirror') {
        ctx.strokeStyle = '#f5a8ff';
        ctx.moveTo(s.x, s.y - 6);
        ctx.lineTo(s.x + 6, s.y);
        ctx.lineTo(s.x, s.y + 6);
        ctx.lineTo(s.x - 6, s.y);
        ctx.closePath();
      } else {
        continue;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBodyInstrumentation(ctx, world, camera, w2s, uiState, time) {
    for (const b of world.bodies) {
      const s = w2s(b.x, b.y);
      const sr = b.radius * camera.zoom;
      const isSelected = uiState.selectedId === b.id;
      const isHovered = uiState.hoveredId === b.id;

      if (b.movable || isSelected || isHovered) {
        const isAnti = b.mass < 0;
        const isPulsar = b.type === BODY_TYPES.PULSAR;
        const accent = isAnti ? '#38f5c7' : (isPulsar ? '#e26bff' : (b.type === BODY_TYPES.WELL ? '#5ca8ff' : '#ffd17a'));
        const ringR = getMassRingRadiusPx(b, camera.zoom) - 6;

        ctx.save();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = isSelected ? 0.92 : (isHovered ? 0.72 : 0.38);
        ctx.lineWidth = isSelected ? 1.8 : 1.2;
        ctx.setLineDash(isSelected ? [] : [5, 5]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        if ((isSelected || isHovered) && hasMassRing(b)) {
          this._drawMassKnob(ctx, b, s, camera.zoom, world.mode === 'sandbox', accent, uiState.massDragId === b.id);
        } else if ((isSelected || isHovered) && b.mass !== 0) {
          const effM = b.currentMass ?? b.mass;
          const massNorm = Math.min(1, Math.abs(effM) / 4.8);
          ctx.setLineDash([]);
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.arc(s.x, s.y, ringR + 6, -Math.PI * 0.5, -Math.PI * 0.5 + massNorm * Math.PI * 2);
          ctx.stroke();
        }

        // The popover already reports a selected node's mass
        if (b.mass !== 0 && ((isHovered && !isSelected) || uiState.massDragId === b.id)) {
          const effM = b.currentMass ?? b.mass;
          ctx.globalAlpha = 0.88;
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = accent;
          ctx.textAlign = 'center';
          const sign = effM < 0 ? '−' : '+';
          const tag = isAnti ? 'ANTIGRAV' : (isPulsar ? 'PULSAR' : 'GRAVITY');
          ctx.fillText(`${tag} ${sign}${Math.abs(effM).toFixed(1)} M☉`, s.x, s.y + ringR + 30);
          if (hasMassRing(b) && !isSelected) {
            ctx.fillStyle = 'rgba(220, 232, 250, 0.65)';
            ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillText('DRAG TO MOVE · DRAG RING TO TUNE', s.x, s.y + ringR + 43);
          }
        }
        ctx.restore();
      }

      if (this.showLabels && b.label && (isHovered || isSelected)) {
        ctx.save();
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = 'rgba(232, 240, 255, 0.92)';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#040510';
        ctx.shadowBlur = 6;
        ctx.fillText(b.label.toUpperCase(), s.x, s.y - Math.max(sr + 10, 26) - 14);
        ctx.restore();
      }
    }

    for (const sp of world.splitters) {
      if (uiState.hoveredId === sp.id || uiState.selectedId === sp.id) {
        const s = w2s(sp.x, sp.y);
        ctx.save();
        ctx.strokeStyle = 'rgba(170, 230, 255, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, (sp.radius + 9) * camera.zoom, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = '#bfe9ff';
        ctx.textAlign = 'center';
        ctx.fillText(`PRISM ×${sp.splitCount}`, s.x, s.y + (sp.radius + 22) * camera.zoom);
        ctx.restore();
      }
    }
  }

  /** Strength arc with a draggable glowing knob; turning or pulling it retunes the node's mass */
  _drawMassKnob(ctx, b, s, zoom, isSandbox, accent, dragging) {
    const knob = getMassKnob(b, zoom, isSandbox);
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(s.x, s.y, knob.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(s.x, s.y, knob.r, -Math.PI * 0.5, knob.angle);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.shadowColor = accent;
    ctx.shadowBlur = dragging ? 20 : 12;
    ctx.fillStyle = dragging ? '#ffffff' : accent;
    ctx.strokeStyle = '#f6fbff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(s.x + knob.dx, s.y + knob.dy, dragging ? 8 : 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawEmitterControls(ctx, world, camera, w2s, uiState, time, harmonicFocus = 0) {
    const hf = harmonicFocus > 0.02 ? Math.min(1, harmonicFocus) : 0;
    const breath = hf > 0 ? (0.5 + 0.5 * Math.sin(time * 3.2)) : 0;
    for (const em of world.emitters) {
      const s = w2s(em.x, em.y);
      const handle = getAimHandleScreenPos(em, s, camera.zoom);
      const hx = handle.x;
      const hy = handle.y;
      const isAiming = uiState.aimingEmitterId === em.id;

      ctx.save();
      if (hf > 0) {
        const resR = 33 + hf * 7.5 + breath * (2.2 * hf);
        const resGrad = ctx.createLinearGradient(s.x - resR, s.y - resR, s.x + resR, s.y + resR);
        resGrad.addColorStop(0, `rgba(126, 226, 255, ${(hf * (0.36 + 0.14 * breath)).toFixed(3)})`);
        resGrad.addColorStop(1, `rgba(202, 166, 255, ${(hf * (0.34 + 0.14 * breath)).toFixed(3)})`);
        ctx.strokeStyle = resGrad;
        ctx.lineWidth = 1.1 + hf * 0.85;
        ctx.beginPath();
        ctx.arc(s.x, s.y, resR, 0, Math.PI * 2);
        ctx.stroke();

        if (hf > 0.24) {
          ctx.strokeStyle = `rgba(176, 198, 255, ${((hf - 0.20) * (0.20 + 0.08 * breath)).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(s.x, s.y, resR + 5.5 + breath * 1.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = isAiming ? 'rgba(255, 227, 148, 0.62)' : 'rgba(180, 212, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 28, 0, Math.PI * 2);
      ctx.stroke();

      const grad = ctx.createLinearGradient(s.x, s.y, hx, hy);
      grad.addColorStop(0, 'rgba(255, 227, 148, 0.94)');
      grad.addColorStop(1, 'rgba(92, 210, 255, 0.88)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = isAiming ? 2.5 : 1.75;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Steering from empty space: a soft halo shows which handle the hand is holding
      if (isAiming && uiState.aimingAnywhere) this._drawSoftGlow(ctx, handle, 24, '255, 227, 148', 0.42);

      const pulse = 1 + 0.08 * Math.sin(time * 4.5);
      ctx.fillStyle = isAiming ? '#ffe394' : '#0c1528';
      ctx.strokeStyle = '#ffe394';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, (isAiming ? 7.6 : 6.2) * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Numbers only while they are changing: during a drag, or briefly after arrow-key aiming
      const keyLeft = (uiState.aimReadoutUntil || 0) - performance.now();
      if (!isAiming && keyLeft <= 0) {
        ctx.restore();
        continue;
      }
      ctx.globalAlpha = isAiming ? 1 : Math.min(1, keyLeft / 300);
      const deg = getAimAngleDeg(em.angle).toFixed(1);
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#ffe394';
      ctx.textAlign = 'left';
      ctx.fillText(`θ ${deg}°  v ${Math.round(em.speed)}`, hx + 12, hy + 4);
      ctx.restore();
    }
  }

  _drawPlacementPreview(ctx, preview, camera, w2s) {
    const s = w2s(preview.x, preview.y);
    const invalid = Boolean(preview.invalid);
    const color = invalid ? '#ff5a6e' : (preview.color || '#38f5c7');
    const rPx = (preview.radius || 24) * camera.zoom;

    ctx.save();
    if (invalid && preview.blocker) {
      const bs = w2s(preview.blocker.x, preview.blocker.y);
      const br = preview.blocker.minDist * camera.zoom;
      ctx.strokeStyle = 'rgba(255, 90, 110, 0.55)';
      ctx.fillStyle = 'rgba(255, 76, 102, 0.08)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(bs.x, bs.y, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (invalid) {
      ctx.fillStyle = 'rgba(255, 76, 102, 0.16)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, rPx, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = invalid ? 2.2 : 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, rPx, 0, Math.PI * 2);
    ctx.stroke();

    if (invalid) {
      ctx.setLineDash([]);
      const xr = Math.min(9, Math.max(5, rPx * 0.35));
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(s.x - xr, s.y - xr); ctx.lineTo(s.x + xr, s.y + xr);
      ctx.moveTo(s.x + xr, s.y - xr); ctx.lineTo(s.x - xr, s.y + xr);
      ctx.stroke();
    }

    if (!invalid && preview.orbitHost) {
      const hc = w2s(preview.orbitHost.x, preview.orbitHost.y);
      const orbitR = Math.hypot(preview.x - preview.orbitHost.x, preview.y - preview.orbitHost.y) * camera.zoom;
      ctx.strokeStyle = 'rgba(130, 210, 255, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(hc.x, hc.y, orbitR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    const text = invalid ? (preview.reason || 'BLOCKED ZONE') : (preview.label || 'CLICK TO PLACE');
    ctx.fillText(text, s.x, s.y - rPx - 10);
    ctx.restore();
  }

  _drawEffects(ctx, camera, w2s, cinemaMode) {
    for (const r of this.rings) {
      const t = r.age / r.duration;
      const ease = 1 - Math.pow(1 - t, 3);
      const s = w2s(r.x, r.y);
      const rad = r.maxRadius * ease * camera.zoom;
      ctx.save();
      if (r.dualColor && rad > 4) {
        const grad = ctx.createRadialGradient(s.x, s.y, Math.max(1, rad * 0.75), s.x, s.y, rad + 6);
        grad.addColorStop(0, r.dualColor);
        grad.addColorStop(1, r.color);
        ctx.strokeStyle = grad;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 14 * (1 - t);
      } else {
        ctx.strokeStyle = r.color;
      }
      ctx.globalAlpha = (1 - t) * 0.88;
      ctx.lineWidth = r.lineWidth * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (cinemaMode) return;
    for (const c of this.callouts) {
      const t = c.age / c.duration;
      const s = w2s(c.x, c.y);
      ctx.save();
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = c.color;
      ctx.globalAlpha = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * (1 - Math.pow(t, 2));
      ctx.textAlign = 'center';
      ctx.fillText(c.text, s.x, s.y - 18 - t * 28);
      ctx.restore();
    }
  }
}
