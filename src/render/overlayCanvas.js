/**
 * ANTIGRAVITY: SOLSTICE — Retina 2D Vector Telemetry & Interactive Overlay Layer (v2.3)
 *
 * Draws razor-sharp aerospace & sacred-geometry instrumentation over the WebGL2 canvas:
 *  - Persistent Constellation Memory arcs connecting ignited beacons, gates & motes
 *  - Luminous Phase Mirrors with crystalline bevels, normal indicators & flash caustics
 *  - Live predictive trajectory curves with reflection glints, ghost trails & lock reticles
 *  - Harmonic Gates with resonant vibrating strings and musical degree markers
 *  - Wormhole quantum tethers, aim protractors, movable node mass rings & shockwave rings
 */

import { BODY_TYPES, WORMHOLE_COLORS, getAimHandleScreenPos } from '../sim/constants.js';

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

    this.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }

  resize(cssWidth, cssHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    this.canvas.width = Math.floor(this.cssWidth * this.dpr);
    this.canvas.height = Math.floor(this.cssHeight * this.dpr);
  }

  addRing(x, y, maxRadius = 110, color = '#ffe394', duration = 0.75, lineWidth = 2.2) {
    this.rings.push({ x, y, maxRadius, color, age: 0, duration, lineWidth });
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

  render(world, camera, prediction, uiState, time) {
    const ctx = this.ctx;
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
    this._drawHarmonicGates(ctx, world, camera, w2s, prediction, time);

    // 5. Previous Shot Ghost Trail
    if (world.ghostTrails && world.ghostTrails.length > 0 && world.mode !== 'sandbox' && !uiState.cinemaMode) {
      this._drawGhostTrails(ctx, world.ghostTrails, w2s);
    }

    // 6. Real-time Predictive Trajectory
    if (this.showPrediction && prediction && prediction.paths.length > 0 && !uiState.hidePrediction && !uiState.cinemaMode) {
      this._drawPrediction(ctx, prediction, w2s, time);
    }

    // 7. Target Lock-on Reticles
    if (this.showPrediction && prediction && !uiState.hidePrediction && !uiState.cinemaMode) {
      this._drawLockReticles(ctx, world, camera, w2s, prediction, time);
    }

    // 8. Interactive Movable Body Rings, Mass Handles & Labels
    if (!uiState.cinemaMode) {
      this._drawBodyInstrumentation(ctx, world, camera, w2s, uiState, time);
    }

    // 9. Emitter Aim Vector & Tactile Slingshot Handle
    if (!uiState.hideAim && !uiState.cinemaMode) {
      this._drawEmitterControls(ctx, world, camera, w2s, uiState, time);
    }

    // 10. Sandbox / Inventory Placement Preview & Forbidden Drag Zone Feedback
    if (uiState.placementPreview && !uiState.cinemaMode) {
      this._drawPlacementPreview(ctx, uiState.placementPreview, camera, w2s);
    }
    if (uiState.dragInvalidPreview && !uiState.cinemaMode) {
      this._drawPlacementPreview(ctx, uiState.dragInvalidPreview, camera, w2s);
    }

    // 11. Expanding Shockwave Rings & Floating Telemetry Callouts
    this._drawEffects(ctx, camera, w2s, uiState.cinemaMode);

    // 12. Subtle Scale Bar in bottom-left corner
    if (!uiState.titleOpen && !uiState.cinemaMode) {
      this._drawScaleBar(ctx, camera);
    }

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
      // Iridescent reflective surface bar
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, '#72e8ff');
      grad.addColorStop(0.5, flash > 0.05 ? '#ffffff' : '#f7b2ff');
      grad.addColorStop(1, '#72e8ff');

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
        ctx.strokeStyle = '#f2a8ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Subtle normal chevron tick showing mirror plane orientation
      const nx = Math.cos(m.angle) * 11;
      const ny = Math.sin(m.angle) * 11;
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
        ctx.fillText('PHASE MIRROR', mid.x, mid.y - 14);
      }
      ctx.restore();
    }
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
        ctx.fillText('PORTAL A', p1.x, p1.y + 36);
        ctx.fillText('PORTAL B', p2.x, p2.y + 36);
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

  _drawHarmonicGates(ctx, world, camera, w2s, prediction, time) {
    for (const g of world.gates) {
      const perpX = -Math.sin(g.angle) * g.halfWidth;
      const perpY = Math.cos(g.angle) * g.halfWidth;
      const a = w2s(g.x - perpX, g.y - perpY);
      const b = w2s(g.x + perpX, g.y + perpY);
      const mid = w2s(g.x, g.y);

      const triggered = g.triggered;
      const predictedHit = prediction?.hitGates?.has(g.id);
      const activeCol = triggered ? '#ffe394' : (predictedHit ? '#62f5d1' : '#73b7ff');

      ctx.save();
      const vib = triggered ? Math.exp(-(time - g.triggerTime) * 3.5) * 10 : 0;
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = triggered ? 2.8 : 1.6;
      ctx.globalAlpha = triggered ? 0.94 : (predictedHit ? 0.76 : 0.46);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      if (vib > 0.2) {
        const nx = Math.cos(g.angle) * Math.sin(time * 42) * vib;
        const ny = Math.sin(g.angle) * Math.sin(time * 42) * vib;
        ctx.quadraticCurveTo(mid.x + nx, mid.y + ny, b.x, b.y);
      } else {
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();

      ctx.globalAlpha = 1;
      for (const pt of [a, b]) {
        ctx.fillStyle = '#0a1324';
        ctx.strokeStyle = activeCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = activeCol;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const deg = ROMAN[g.noteIndex % ROMAN.length];
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = activeCol;
      ctx.globalAlpha = 0.85;
      ctx.textAlign = 'center';
      ctx.fillText(g.required ? `♪ ${deg}` : deg, b.x, b.y - 11);
      ctx.restore();
    }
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

  _drawPrediction(ctx, prediction, w2s, time) {
    const win = prediction.willWin;
    ctx.save();
    for (let idx = 0; idx < prediction.paths.length; idx++) {
      const path = prediction.paths[idx];
      const pts = path.points;
      if (pts.length < 2) continue;

      ctx.strokeStyle = win
        ? 'rgba(255, 227, 148, 0.90)'
        : (idx === 0 ? 'rgba(176, 226, 255, 0.64)' : 'rgba(218, 152, 255, 0.62)');
      ctx.lineWidth = win ? 2.2 : 1.55;
      ctx.setLineDash(win ? [8, 6] : [5, 7]);
      ctx.lineDashOffset = -time * (win ? 48 : 28);

      ctx.beginPath();
      let penDown = false;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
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

    // Predicted impact warning crosshairs
    ctx.setLineDash([]);
    for (const imp of prediction.impacts) {
      const s = w2s(imp.x, imp.y);
      ctx.strokeStyle = imp.type === 'event_horizon' ? 'rgba(255, 118, 92, 0.88)' : 'rgba(255, 165, 102, 0.74)';
      ctx.lineWidth = 1.6;
      const r = 6;
      ctx.beginPath();
      ctx.moveTo(s.x - r, s.y - r); ctx.lineTo(s.x + r, s.y + r);
      ctx.moveTo(s.x + r, s.y - r); ctx.lineTo(s.x - r, s.y + r);
      ctx.stroke();
    }

    // Predicted relativistic photon-sphere boost indicator
    for (const p of (prediction.periapses || [])) {
      const s = w2s(p.x, p.y);
      ctx.strokeStyle = 'rgba(255, 214, 128, 0.82)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Predicted Phase Mirror reflection diamonds
    for (const ref of (prediction.reflections || [])) {
      const s = w2s(ref.x, ref.y);
      ctx.strokeStyle = '#f5a8ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 6);
      ctx.lineTo(s.x + 6, s.y);
      ctx.lineTo(s.x, s.y + 6);
      ctx.lineTo(s.x - 6, s.y);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawLockReticles(ctx, world, camera, w2s, prediction, time) {
    for (const bc of world.beacons) {
      if (bc.ignited || !prediction.hitBeacons.has(bc.id)) continue;
      const s = w2s(bc.x, bc.y);
      const r = (bc.radius + 11) * camera.zoom;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(time * 0.95);
      ctx.strokeStyle = '#ffe394';
      ctx.lineWidth = 1.9;
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, r, -0.34, 0.34);
        ctx.stroke();
      }
      ctx.restore();
    }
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
        const ringR = Math.max(sr + 10, 26);

        ctx.save();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = isSelected ? 0.92 : (isHovered ? 0.72 : 0.38);
        ctx.lineWidth = isSelected ? 1.8 : 1.2;
        ctx.setLineDash(isSelected ? [] : [5, 5]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        if ((isSelected || isHovered) && b.mass !== 0) {
          const effM = b.currentMass ?? b.mass;
          const massNorm = Math.min(1, Math.abs(effM) / 4.8);
          ctx.setLineDash([]);
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.arc(s.x, s.y, ringR + 6, -Math.PI * 0.5, -Math.PI * 0.5 + massNorm * Math.PI * 2);
          ctx.stroke();

          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = accent;
          ctx.textAlign = 'center';
          const sign = effM < 0 ? '−' : '+';
          const tag = isAnti ? 'ANTIGRAV' : (isPulsar ? 'PULSAR' : 'GRAVITY');
          ctx.fillText(`${tag} ${sign}${Math.abs(effM).toFixed(1)} M☉`, s.x, s.y + ringR + 20);
          if (b.movable) {
            ctx.fillStyle = 'rgba(220, 232, 250, 0.65)';
            ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillText('DRAG TO MOVE · SCROLL TO TUNE', s.x, s.y + ringR + 32);
          }
        }
        ctx.restore();
      }

      if (this.showLabels && b.label && !uiState.titleOpen) {
        ctx.save();
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = 'rgba(218, 230, 248, 0.56)';
        ctx.textAlign = 'center';
        ctx.fillText(b.label.toUpperCase(), s.x, s.y + sr + 16);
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

  _drawEmitterControls(ctx, world, camera, w2s, uiState, time) {
    for (const em of world.emitters) {
      const s = w2s(em.x, em.y);
      const handle = getAimHandleScreenPos(em, s, camera.zoom);
      const hx = handle.x;
      const hy = handle.y;
      const isAiming = uiState.aimingEmitterId === em.id;

      ctx.save();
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

      const pulse = 1 + 0.08 * Math.sin(time * 4.5);
      ctx.fillStyle = isAiming ? '#ffe394' : '#0c1528';
      ctx.strokeStyle = '#ffe394';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, (isAiming ? 7.6 : 6.2) * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const deg = ((-em.angle * 180) / Math.PI).toFixed(1);
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = isAiming ? '#ffe394' : 'rgba(220, 234, 255, 0.76)';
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
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.lineWidth = r.lineWidth * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r.maxRadius * ease * camera.zoom, 0, Math.PI * 2);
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

  _drawScaleBar(ctx, camera) {
    const barWorld = 100;
    const barPx = barWorld * camera.zoom;
    const x = 22;
    const y = this.cssHeight - 86;

    ctx.save();
    ctx.strokeStyle = 'rgba(180, 204, 238, 0.34)';
    ctx.fillStyle = 'rgba(180, 204, 238, 0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y);
    ctx.lineTo(x + barPx, y);
    ctx.lineTo(x + barPx, y - 4);
    ctx.stroke();
    ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('1.0 AU', x, y - 8);
    ctx.restore();
  }
}
