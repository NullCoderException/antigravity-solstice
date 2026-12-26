/**
 * ANTIGRAVITY: SOLSTICE — Retina 2D Vector Telemetry & Interactive Overlay Layer
 *
 * Draws razor-sharp aerospace instrumentation over the WebGL2 canvas:
 *  - Live predictive trajectory curves, ghost trails, and lock-on acquisition reticles
 *  - Harmonic Gates with resonant strings and musical degree markers
 *  - Wormhole quantum tethers and directional indicators
 *  - Aiming vectors, protractors, movable gravity/antigravity handles & mass rings
 *  - Shockwave rings and floating periapsis / relativistic telemetry callouts
 */

import { BODY_TYPES, WORMHOLE_COLORS, PHYSICS } from '../sim/constants.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export class OverlayRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = 1;
    this.cssHeight = 1;

    this.rings = [];     // expanding shockwave rings
    this.callouts = [];  // transient world-space telemetry badges ("PHOTON BOOST", "IGNITED", etc.)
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
    return {
      x: this.cssWidth * 0.5 + (wx - camera.x) * camera.zoom,
      y: this.cssHeight * 0.5 + (wy - camera.y) * camera.zoom,
    };
  }

  render(world, camera, prediction, uiState, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);

    const w2s = (wx, wy) => this.worldToScreen(wx, wy, camera);

    // 1. Subtle Wormhole Quantum Tethers
    this._drawWormholeTethers(ctx, world, w2s, uiState, time);

    // 2. Solar Wind Corridor subtle aerospace boundary ticks
    this._drawWindFrames(ctx, world, camera, w2s);

    // 3. Harmonic Gates (twin pylons + luminous chord string)
    this._drawHarmonicGates(ctx, world, camera, w2s, prediction, time);

    // 4. Previous Shot Ghost Trail
    if (world.ghostTrails && world.ghostTrails.length > 0 && world.mode === 'campaign') {
      this._drawGhostTrails(ctx, world.ghostTrails, w2s);
    }

    // 5. Real-time Predictive Trajectory
    if (this.showPrediction && prediction && prediction.paths.length > 0 && !uiState.hidePrediction) {
      this._drawPrediction(ctx, prediction, w2s, time);
    }

    // 6. Target Lock-on Reticles (when predicted path hits beacons/gates)
    if (this.showPrediction && prediction && !uiState.hidePrediction) {
      this._drawLockReticles(ctx, world, camera, w2s, prediction, time);
    }

    // 7. Interactive Movable Body Rings, Mass Handles & Labels
    this._drawBodyInstrumentation(ctx, world, camera, w2s, uiState, time);

    // 8. Emitter Aim Vector & Tactile Slingshot Handle
    if (!uiState.hideAim) {
      this._drawEmitterControls(ctx, world, camera, w2s, uiState, time);
    }

    // 9. Sandbox Tool Ghost Preview (including auto-orbit ring for planets!)
    if (uiState.placementPreview) {
      this._drawPlacementPreview(ctx, uiState.placementPreview, camera, w2s);
    }

    // 10. Expanding Shockwave Rings & Floating Telemetry Callouts
    this._drawEffects(ctx, camera, w2s);

    // 11. Subtle Scale Bar in bottom-left corner
    if (!uiState.titleOpen) {
      this._drawScaleBar(ctx, camera);
    }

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
      ctx.globalAlpha = isHovered ? 0.55 : 0.18;
      ctx.lineWidth = isHovered ? 1.6 : 1.0;
      ctx.setLineDash([5, 8]);
      ctx.lineDashOffset = -time * 24;
      ctx.beginPath();
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5 - 26;
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // Subtle Portal A/B labels
      if (this.showLabels) {
        ctx.save();
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.72;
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

      // Subtle directional chevrons
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.45)';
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
      // Resonant vibrating string between pylons
      const vib = triggered ? Math.exp(-(time - g.triggerTime) * 3.5) * 9 : 0;
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = triggered ? 2.6 : 1.5;
      ctx.globalAlpha = triggered ? 0.92 : (predictedHit ? 0.72 : 0.44);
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

      // Twin geometric pylons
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

      // Musical degree label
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
        ? 'rgba(255, 227, 148, 0.86)'
        : (idx === 0 ? 'rgba(176, 224, 255, 0.62)' : 'rgba(128, 245, 214, 0.58)');
      ctx.lineWidth = win ? 2.1 : 1.5;
      ctx.setLineDash(win ? [8, 6] : [5, 7]);
      ctx.lineDashOffset = -time * (win ? 44 : 26);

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
      ctx.strokeStyle = imp.type === 'event_horizon' ? 'rgba(255, 118, 92, 0.85)' : 'rgba(255, 165, 102, 0.72)';
      ctx.lineWidth = 1.6;
      const r = 6;
      ctx.beginPath();
      ctx.moveTo(s.x - r, s.y - r); ctx.lineTo(s.x + r, s.y + r);
      ctx.moveTo(s.x + r, s.y - r); ctx.lineTo(s.x - r, s.y + r);
      ctx.stroke();
    }

    // Predicted relativistic photon-sphere boost indicator
    for (const p of prediction.periapses) {
      const s = w2s(p.x, p.y);
      ctx.strokeStyle = 'rgba(255, 214, 128, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawLockReticles(ctx, world, camera, w2s, prediction, time) {
    for (const bc of world.beacons) {
      if (bc.ignited || !prediction.hitBeacons.has(bc.id)) continue;
      const s = w2s(bc.x, bc.y);
      const r = (bc.radius + 10) * camera.zoom;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = '#ffe394';
      ctx.lineWidth = 1.8;
      // 4 corner bracket ticks
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, r, -0.32, 0.32);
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

      // Movable node control ring (Gravity Well / Antigravity Repulsor / Sandbox bodies)
      if (b.movable || isSelected || isHovered) {
        const isAnti = b.mass < 0;
        const accent = isAnti ? '#38f5c7' : (b.type === BODY_TYPES.WELL ? '#5ca8ff' : '#ffd17a');
        const ringR = Math.max(sr + 10, 26);

        ctx.save();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = isSelected ? 0.92 : (isHovered ? 0.7 : 0.38);
        ctx.lineWidth = isSelected ? 1.8 : 1.2;
        ctx.setLineDash(isSelected ? [] : [5, 5]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Mass strength arc around selected/hovered movable node
        if ((isSelected || isHovered) && b.mass !== 0) {
          const massNorm = Math.min(1, Math.abs(b.mass) / 4.5);
          ctx.setLineDash([]);
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(s.x, s.y, ringR + 6, -Math.PI * 0.5, -Math.PI * 0.5 + massNorm * Math.PI * 2);
          ctx.stroke();

          // Telemetry readout beneath node
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = accent;
          ctx.textAlign = 'center';
          const sign = b.mass < 0 ? '−' : '+';
          const tag = isAnti ? 'ANTIGRAV' : 'GRAVITY';
          ctx.fillText(`${tag} ${sign}${Math.abs(b.mass).toFixed(1)} M☉`, s.x, s.y + ringR + 20);
          if (b.movable) {
            ctx.fillStyle = 'rgba(220, 232, 250, 0.65)';
            ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillText('DRAG TO MOVE · SCROLL TO TUNE', s.x, s.y + ringR + 32);
          }
        }
        ctx.restore();
      }

      // Subtle astronomical label for named stars & black holes
      if (this.showLabels && b.label && !uiState.titleOpen) {
        ctx.save();
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = 'rgba(218, 230, 248, 0.55)';
        ctx.textAlign = 'center';
        ctx.fillText(b.label.toUpperCase(), s.x, s.y + sr + 16);
        ctx.restore();
      }
    }

    // Subtle Crystal Prism angle indicator when hovered
    for (const sp of world.splitters) {
      if (uiState.hoveredId === sp.id || uiState.selectedId === sp.id) {
        const s = w2s(sp.x, sp.y);
        ctx.save();
        ctx.strokeStyle = 'rgba(170, 230, 255, 0.72)';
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
      const speedNorm = (em.speed - PHYSICS.MIN_LAUNCH_SPEED) / (PHYSICS.MAX_LAUNCH_SPEED - PHYSICS.MIN_LAUNCH_SPEED);
      const handleLen = (48 + speedNorm * 72) * Math.min(1.2, Math.max(0.7, camera.zoom));
      const hx = s.x + Math.cos(em.angle) * handleLen;
      const hy = s.y + Math.sin(em.angle) * handleLen;
      const isAiming = uiState.aimingEmitterId === em.id;

      ctx.save();
      // Subtle degree protractor ring around emitter
      ctx.strokeStyle = isAiming ? 'rgba(255, 227, 148, 0.55)' : 'rgba(180, 212, 255, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 28, 0, Math.PI * 2);
      ctx.stroke();

      // Aim vector stem
      const grad = ctx.createLinearGradient(s.x, s.y, hx, hy);
      grad.addColorStop(0, 'rgba(255, 227, 148, 0.92)');
      grad.addColorStop(1, 'rgba(92, 200, 255, 0.85)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = isAiming ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Tactile aim handle knob
      const pulse = 1 + 0.08 * Math.sin(time * 4.5);
      ctx.fillStyle = isAiming ? '#ffe394' : '#0c1528';
      ctx.strokeStyle = '#ffe394';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, (isAiming ? 7.5 : 6) * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Live aerospace angle & velocity readout
      const deg = ((-em.angle * 180) / Math.PI).toFixed(1);
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = isAiming ? '#ffe394' : 'rgba(220, 234, 255, 0.74)';
      ctx.textAlign = 'left';
      ctx.fillText(`θ ${deg}°  v ${Math.round(em.speed)}`, hx + 12, hy + 4);
      ctx.restore();
    }
  }

  _drawPlacementPreview(ctx, preview, camera, w2s) {
    const s = w2s(preview.x, preview.y);
    ctx.save();
    ctx.strokeStyle = preview.color || '#38f5c7';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, (preview.radius || 24) * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();

    // Auto-circular orbit preview ring around host star
    if (preview.orbitHost) {
      const hc = w2s(preview.orbitHost.x, preview.orbitHost.y);
      const orbitR = Math.hypot(preview.x - preview.orbitHost.x, preview.y - preview.orbitHost.y) * camera.zoom;
      ctx.strokeStyle = 'rgba(130, 210, 255, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(hc.x, hc.y, orbitR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = preview.color || '#38f5c7';
    ctx.textAlign = 'center';
    ctx.fillText(preview.label || 'CLICK TO PLACE', s.x, s.y - (preview.radius || 24) * camera.zoom - 10);
    ctx.restore();
  }

  _drawEffects(ctx, camera, w2s) {
    // Expanding shockwave rings
    for (const r of this.rings) {
      const t = r.age / r.duration;
      const ease = 1 - Math.pow(1 - t, 3);
      const s = w2s(r.x, r.y);
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = (1 - t) * 0.82;
      ctx.lineWidth = r.lineWidth * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r.maxRadius * ease * camera.zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating telemetry callouts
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
    const y = this.cssHeight - 82;

    ctx.save();
    ctx.strokeStyle = 'rgba(180, 204, 238, 0.36)';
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
