/**
 * ANTIGRAVITY: SOLSTICE — Tactile Input & Spacetime Sculpting Controller (v2.6)
 *
 * Handles:
 *  - Drag-to-aim launch handles (smooth angle + velocity sculpting)
 *  - Drag-anywhere aiming on empty space in Campaign & Cosmic Drift (relative, zero-snap)
 *  - Camera pan: right-drag, middle-drag or two-finger drag (plus left-drag in the Sandbox)
 *  - Drag-to-move Gravity Wells, Antigravity Repulsors, Phase Mirrors, Pulsars & Sandbox nodes
 *  - Drag the mass-ring knob (mouse & touch) or scroll-to-tune mass directly over movable nodes, rotate Phase Mirrors on scroll, or zoom camera
 *  - Click-to-place inventory / sandbox tools (including Pulsars, Phase Mirrors, Wormholes & Orbiting Planets)
 *  - Undo / Redo (`Cmd/Ctrl+Z`, `Cmd/Ctrl+Shift+Z`), Cinema Mode (`H`), Continuous Flow (`L`)
 */

import {
  BODY_TYPES,
  MASS_RING,
  PHYSICS,
  getAimHandleAnchor,
  getAimHandleLengthPx,
  getAimHandleScreenPos,
  getMassBounds,
  getMassKnob,
  getRelativeAimPoint,
  hasMassRing,
  solveAimFromWorldPoint,
} from '../sim/constants.js';
import { computeCircularOrbitVelocity } from '../sim/physics.js';

/** A press becomes a drag once the pointer has moved further than this */
const DRAG_SLOP_PX = 4;
const AIM_READOUT_MS = 3000;
const IS_MAC = /Mac/i.test(globalThis.navigator?.platform || '');

export const NODE_CLEARANCE = {
  EMITTER_BEACON_MIN_DIST: 60,
  SOLID_BODY_PADDING: 14,
};

/**
 * Pure placement & drag clearance validator for Gravity Wells / Antigravity Repulsors.
 * Enforced in Campaign & Cosmic Drift; Architect Sandbox remains unrestricted.
 */
export function validateNodePlacement(world, wx, wy, nodeRadius = 24, ignoreBodyId = null) {
  if (!world || world.mode === 'sandbox') {
    return { valid: true, reason: null, blocker: null };
  }

  for (const em of (world.emitters || [])) {
    const d = Math.hypot(wx - em.x, wy - em.y);
    if (d < NODE_CLEARANCE.EMITTER_BEACON_MIN_DIST) {
      return {
        valid: false,
        reason: 'TOO CLOSE TO EMITTER',
        blocker: { x: em.x, y: em.y, minDist: NODE_CLEARANCE.EMITTER_BEACON_MIN_DIST },
      };
    }
  }

  for (const bc of (world.beacons || [])) {
    const d = Math.hypot(wx - bc.x, wy - bc.y);
    if (d < NODE_CLEARANCE.EMITTER_BEACON_MIN_DIST) {
      return {
        valid: false,
        reason: 'TOO CLOSE TO BEACON',
        blocker: { x: bc.x, y: bc.y, minDist: NODE_CLEARANCE.EMITTER_BEACON_MIN_DIST },
      };
    }
  }

  for (const b of (world.bodies || [])) {
    if (b.id === ignoreBodyId || b.passThrough) continue;
    const minDist = b.radius + nodeRadius + NODE_CLEARANCE.SOLID_BODY_PADDING;
    if (Math.hypot(wx - b.x, wy - b.y) < minDist) {
      return {
        valid: false,
        reason: 'OVERLAPS CELESTIAL BODY',
        blocker: { x: b.x, y: b.y, minDist },
      };
    }
  }

  return { valid: true, reason: null, blocker: null };
}

/**
 * Pure delete permission guard.
 * Campaign & Cosmic Drift: ONLY playerPlaced bodies may be deleted.
 * Architect Sandbox: any entity (except the last remaining emitter).
 */
export function canDeleteWorldEntity(world, entity, kind) {
  if (!world || !entity) return false;
  if (world.mode === 'sandbox') {
    if (kind === 'emitter') return (world.emitters?.length || 0) > 1;
    return true;
  }
  return kind === 'body' && Boolean(entity.playerPlaced);
}

export class InputController {
  constructor(canvas, app) {
    this.canvas = canvas;
    this.app = app;

    this.dragMode = null;
    this.dragTarget = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.panStartScreen = { x: 0, y: 0 };
    this.panStartCam = { x: 0, y: 0 };
    this.pointerWorld = { x: 0, y: 0 };
    this.pointerScreen = { x: 0, y: 0 };
    this.pendingWormholeFirst = null;
    this._didMutateDuringDrag = false;
    this._lastValidDragPos = null;
    this._dragWasInvalid = false;
    this._activePointerId = null; // one pointer drives a drag; extra touches are ignored
    this._pointerType = 'mouse';
    this._press = null; // { kind: 'aim' | 'secondary', x, y } until it becomes a tap or a drag
    this._aimAnchor = null; // set while drag-anywhere aiming
    this._touches = new Map();
    this._twoFingerPan = false;
    this._suppressContextMenu = false;

    this._bindEvents();
  }

  screenToWorld(sx, sy) {
    const cam = this.app.camera;
    const rect = this.canvas.getBoundingClientRect();
    const cx = sx - rect.left - rect.width * 0.5;
    const cy = sy - rect.top - rect.height * 0.5;
    return {
      x: cam.x + cx / cam.zoom,
      y: cam.y + cy / cam.zoom,
    };
  }

  worldToScreen(wx, wy) {
    const cam = this.app.camera;
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.width * 0.5 + (wx - cam.x) * cam.zoom,
      y: rect.height * 0.5 + (wy - cam.y) * cam.zoom,
    };
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onPointerUp(e));
    this.canvas.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
    // Platforms raise `contextmenu` on press or on release, so right-clicks are resolved on pointerup.
    // A right-drag may end over the HUD: swallow the menu there too, but only after a real drag.
    window.addEventListener('contextmenu', (e) => {
      if (e.target === this.canvas || this._suppressContextMenu) e.preventDefault();
      this._suppressContextMenu = false;
    });
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
  }

  _hitTest(wx, wy, sx, sy) {
    const world = this.app.world;
    const isSandbox = world.mode === 'sandbox';

    // 1. Emitter Aim Handles (highest priority!)
    for (const em of world.emitters) {
      const s = this.worldToScreen(em.x, em.y);
      const handle = getAimHandleScreenPos(em, s, this.app.camera.zoom);
      const rect = this.canvas.getBoundingClientRect();
      const lx = sx - rect.left;
      const ly = sy - rect.top;

      if (Math.hypot(lx - handle.x, ly - handle.y) <= 24) {
        return { kind: 'aim', target: em };
      }
      if (Math.hypot(lx - s.x, ly - s.y) <= 24) {
        return { kind: (isSandbox && em.movable) ? 'emitter' : 'aim', target: em };
      }
    }

    // 2. Mass-ring knob (only where it is drawn: on the selected or hovered node)
    const { selectedId, hoveredId } = this.app.uiState;
    const knobHitR = this._pointerType === 'touch' ? 24 : 13;
    for (const b of world.bodies) {
      if ((b.id !== selectedId && b.id !== hoveredId) || !hasMassRing(b)) continue;
      const s = this.worldToScreen(b.x, b.y);
      const rect = this.canvas.getBoundingClientRect();
      const knob = getMassKnob(b, this.app.camera.zoom, isSandbox);
      if (Math.hypot(sx - rect.left - s.x - knob.dx, sy - rect.top - s.y - knob.dy) <= knobHitR) {
        return { kind: 'mass', target: b };
      }
    }

    // 3. Movable Bodies
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      const b = world.bodies[i];
      const hitR = Math.max(b.radius + 10, 26);
      if (Math.hypot(wx - b.x, wy - b.y) <= hitR) {
        if (b.movable || isSandbox) {
          return { kind: 'body', target: b };
        }
        return { kind: 'body_readonly', target: b };
      }
    }

    // 4. Phase Mirrors, Wormholes, Splitters, Gates, Beacons
    for (const m of (world.mirrors || [])) {
      const perpX = -Math.sin(m.angle);
      const perpY = Math.cos(m.angle);
      const dx = wx - m.x;
      const dy = wy - m.y;
      const along = Math.abs(dx * perpX + dy * perpY);
      const across = Math.abs(dx * Math.cos(m.angle) + dy * Math.sin(m.angle));
      if (along <= m.halfWidth + 8 && across <= 16) {
        return { kind: (m.movable || isSandbox) ? 'mirror' : 'readonly', target: m };
      }
    }

    if (isSandbox) {
      for (const wh of world.wormholes) {
        if (Math.hypot(wx - wh.x, wy - wh.y) <= wh.radius + 10) return { kind: 'wormhole', target: wh };
      }
      for (const sp of world.splitters) {
        if (Math.hypot(wx - sp.x, wy - sp.y) <= sp.radius + 10) return { kind: 'splitter', target: sp };
      }
      for (const g of world.gates) {
        if (Math.hypot(wx - g.x, wy - g.y) <= g.halfWidth * 0.75) return { kind: 'gate', target: g };
      }
      for (const bc of world.beacons) {
        if (Math.hypot(wx - bc.x, wy - bc.y) <= bc.radius + 10) return { kind: 'beacon', target: bc };
      }
    } else {
      // Fixed puzzle pieces: hover only, to reveal their label
      for (const o of [...world.wormholes, ...world.splitters]) {
        if (Math.hypot(wx - o.x, wy - o.y) <= o.radius + 6) return { kind: 'readonly', target: o };
      }
      for (const g of world.gates) {
        if (Math.hypot(wx - g.x, wy - g.y) <= g.halfWidth * 0.75) return { kind: 'readonly', target: g };
      }
    }

    return null;
  }

  _onPointerDown(e) {
    if (this.app.uiState.titleOpen) return;
    this._suppressContextMenu = false;
    if (this._suppressContextMenu) {
      setTimeout(() => { this._suppressContextMenu = false; }, 0);
    }
    if (e.pointerType === 'touch') {
      this._touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._tryTwoFingerPan(e)) return;
    }
    if (this._activePointerId !== null && this._activePointerId !== e.pointerId) return;
    this._activePointerId = e.pointerId;
    this._pointerType = e.pointerType || 'mouse';
    this.app.audio.unlock();
    this.canvas.setPointerCapture(e.pointerId);

    const w = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorld = w;
    this.pointerScreen = { x: e.clientX, y: e.clientY };

    if (e.button === 1) {
      this._beginPan(e.clientX, e.clientY);
      return;
    }
    if (e.button === 2 || (IS_MAC && e.button === 0 && e.ctrlKey)) {
      this._press = { kind: 'secondary', x: e.clientX, y: e.clientY };
      return;
    }

    if (e.button !== 0) return;

    const tool = this.app.uiState.activeTool;
    if (tool && tool !== 'select') {
      if (tool === 'repulsor' || tool === 'well') {
        const nodeRadius = tool === 'repulsor' ? 24 : 22;
        const check = validateNodePlacement(this.app.world, w.x, w.y, nodeRadius);
        if (!check.valid) {
          this.app.audio.playUiTick(220);
          this.app.overlay.addRing(w.x, w.y, 46, '#ff5a6e', 0.35, 2.0);
          this.app.hud.showToast(check.reason || 'Blocked placement zone', 1600);
          return;
        }
      }
      this.app.pushUndoSnapshot();
      this.app._noteSculptActivity();
      this._placeWithTool(tool, w.x, w.y);
      return;
    }

    const hit = this._hitTest(w.x, w.y, e.clientX, e.clientY);
    if (!hit || hit.kind === 'readonly') {
      const { mode, status, emitters } = this.app.world;
      const canAimAnywhere =
        !e.shiftKey &&
        mode !== 'sandbox' &&
        (status === 'ready' || status === 'failed') &&
        emitters.length > 0;
      if (canAimAnywhere) {
        this._press = { kind: 'aim', x: e.clientX, y: e.clientY };
        return;
      }
      if (!this.app.uiState.aimPinned) this.app.selectEntity(null);
      this._beginPan(e.clientX, e.clientY);
      return;
    }

    if (hit.kind === 'aim') {
      const em = hit.target;
      const handleWorldLen = getAimHandleLengthPx(em, this.app.camera.zoom) / Math.max(this.app.camera.zoom, 1e-6);
      const handleWx = em.x + Math.cos(em.angle) * handleWorldLen;
      const handleWy = em.y + Math.sin(em.angle) * handleWorldLen;
      this.dragMode = 'aim';
      this.dragTarget = em;
      this.aimGrabOffsetX = handleWx - w.x;
      this.aimGrabOffsetY = handleWy - w.y;
      this._undoPushedForDrag = false;
      this.app.uiState.aimingEmitterId = em.id;
      this.app._noteSculptActivity();
      this.app.selectEntity(em, 'emitter');
      return;
    }

    if (hit.kind === 'body_readonly') {
      this.app.selectEntity(hit.target, 'body');
      return;
    }

    if (hit.kind === 'mass') {
      this.dragMode = 'mass';
      this.dragTarget = hit.target;
      this._undoPushedForDrag = false;
      this._massBounds = getMassBounds(hit.target, this.app.world.mode === 'sandbox');
      this._massPolar = this._polarFrom(hit.target, e);
      this.app.uiState.massDragId = hit.target.id;
      this.app._noteSculptActivity();
      this.app.selectEntity(hit.target, 'body');
      return;
    }

    this.dragMode = hit.kind;
    this.dragTarget = hit.target;
    this.dragOffsetX = hit.target.x - w.x;
    this.dragOffsetY = hit.target.y - w.y;
    this._undoPushedForDrag = false;
    this._didMutateDuringDrag = false;
    this._lastValidDragPos = { x: hit.target.x, y: hit.target.y };
    this._dragWasInvalid = false;
    this.app.uiState.dragInvalidPreview = null;
    this.app._noteSculptActivity();
    this.app.selectEntity(hit.target, hit.kind);
    this.app.audio.playUiTick(540);
  }

  _beginPan(sx, sy) {
    this.dragMode = 'pan';
    this.panStartScreen = { x: sx, y: sy };
    this.panStartCam = { x: this.app.cameraTarget.x, y: this.app.cameraTarget.y };
    this.canvas.style.cursor = 'grabbing';
  }

  _updatePan(sx, sy) {
    const { camera, cameraTarget } = this.app;
    cameraTarget.x = this.panStartCam.x - (sx - this.panStartScreen.x) / camera.zoom;
    cameraTarget.y = this.panStartCam.y - (sy - this.panStartScreen.y) / camera.zoom;
    camera.x = cameraTarget.x;
    camera.y = cameraTarget.y;
  }

  _touchCentroid() {
    const pts = [...this._touches.values()];
    return {
      x: pts.reduce((sum, p) => sum + p.x, 0) / pts.length,
      y: pts.reduce((sum, p) => sum + p.y, 0) / pts.length,
    };
  }

  /** A second finger turns an empty-space gesture into a camera pan; node & handle drags keep theirs */
  _tryTwoFingerPan(e) {
    if (this._twoFingerPan) return true;
    if (this._touches.size !== 2) return false;
    const onEmptySpace = this._press?.kind === 'aim' || this._aimAnchor || this.dragMode === 'pan';
    if (!onEmptySpace) return false;
    this._press = null;
    this._endAim();
    this.dragTarget = null;
    this._twoFingerPan = true;
    this.canvas.setPointerCapture(e.pointerId);
    const c = this._touchCentroid();
    this._beginPan(c.x, c.y);
    return true;
  }

  /** The press has moved past the slop: begin the drag it stands for */
  _promotePress(e) {
    const press = this._press;
    const dist = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    if (dist <= DRAG_SLOP_PX) return;
    this._press = null;

    if (press.kind === 'secondary') {
      this._suppressContextMenu = true;
      this._beginPan(press.x, press.y);
      return;
    }

    const { status, emitters } = this.app.world;
    const em = emitters[0];
    if (!em || (status !== 'ready' && status !== 'failed')) {
      this._beginPan(press.x, press.y);
      return;
    }
    // The slop is taken out of the travel, so aim starts moving from exactly where it was
    const k = DRAG_SLOP_PX / dist;
    this._aimOrigin = {
      x: press.x + (e.clientX - press.x) * k,
      y: press.y + (e.clientY - press.y) * k,
    };
    this._aimAnchor = getAimHandleAnchor(em, this.app.camera.zoom);
    this.dragMode = 'aim';
    this.dragTarget = em;
    this._undoPushedForDrag = false;
    this.app.uiState.aimingEmitterId = em.id;
    this.app.uiState.aimingAnywhere = true;
    if (this.app.uiState.selectedEntity !== em) this.app.selectEntity(null);
    this.canvas.style.cursor = 'grabbing';
  }

  _endAim() {
    this._aimAnchor = null;
    this.app.uiState.aimingEmitterId = null;
    this.app.uiState.aimingAnywhere = false;
  }

  /** Pointer position relative to an entity, in screen-space polar coordinates */
  _polarFrom(ent, e) {
    const rect = this.canvas.getBoundingClientRect();
    const s = this.worldToScreen(ent.x, ent.y);
    const dx = e.clientX - rect.left - s.x;
    const dy = e.clientY - rect.top - s.y;
    return { r: Math.hypot(dx, dy), a: Math.atan2(dy, dx) };
  }

  /** Mass knob: turning around the ring and pulling away from the centre both add mass */
  _updateMassDrag(e) {
    const b = this.dragTarget;
    const cur = this._polarFrom(b, e);
    const prev = this._massPolar;
    this._massPolar = cur;
    let dA = cur.a - prev.a;
    if (dA > Math.PI) dA -= Math.PI * 2;
    else if (dA < -Math.PI) dA += Math.PI * 2;
    if (cur.r < 14) dA = 0; // angle is meaningless right on top of the node
    const { lo, hi } = this._massBounds;
    const dNorm = dA / MASS_RING.SWEEP + (cur.r - prev.r) / MASS_RING.RADIAL_SPAN_PX;
    const next = Math.max(lo, Math.min(hi, Math.abs(b.mass) + dNorm * (hi - lo)));
    if (next === Math.abs(b.mass)) return;
    if (!this._undoPushedForDrag) {
      this.app.pushUndoSnapshot();
      this._undoPushedForDrag = true;
    }
    if (Math.floor(next * 5) !== Math.floor(Math.abs(b.mass) * 5)) {
      this.app.audio.playUiTick(b.mass < 0 ? 780 : 520);
    }
    b.mass = Math.sign(b.mass) * next;
    b.currentMass = b.mass;
    this.app._noteSculptActivity();
    this.app.onWorldEdited();
  }

  _onPointerMove(e) {
    if (this.app.uiState.titleOpen) return;
    if (this._touches.has(e.pointerId)) this._touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this._twoFingerPan) {
      if (this.dragMode === 'pan') {
        const c = this._touchCentroid();
        this._updatePan(c.x, c.y);
      }
      return;
    }
    if (this._activePointerId !== null && this._activePointerId !== e.pointerId) return;
    const w = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorld = w;
    this.pointerScreen = { x: e.clientX, y: e.clientY };

    if (this._press) {
      this._promotePress(e);
      if (!this.dragMode) return;
    }

    if (this.dragMode === 'pan') {
      this._updatePan(e.clientX, e.clientY);
      return;
    }

    if (this.dragMode === 'aim' && this.dragTarget) {
      if (!this._undoPushedForDrag) {
        this.app.pushUndoSnapshot();
        this._undoPushedForDrag = true;
      }
      this.app._noteSculptActivity();
      if (this._aimAnchor) {
        const p = getRelativeAimPoint(
          this.dragTarget,
          this._aimAnchor,
          e.clientX - this._aimOrigin.x,
          e.clientY - this._aimOrigin.y,
          this.app.camera.zoom
        );
        this._updateAim(p.x, p.y);
      } else {
        this._updateAim(w.x + (this.aimGrabOffsetX || 0), w.y + (this.aimGrabOffsetY || 0));
      }
      return;
    }

    if (this.dragMode === 'mass' && this.dragTarget) {
      this._updateMassDrag(e);
      return;
    }

    if (this.dragMode && this.dragTarget) {
      const nx = w.x + this.dragOffsetX;
      const ny = w.y + this.dragOffsetY;
      if (this.dragMode === 'body' && this.app.world.mode !== 'sandbox') {
        const check = validateNodePlacement(
          this.app.world,
          nx,
          ny,
          this.dragTarget.radius || 24,
          this.dragTarget.id
        );
        if (!check.valid) {
          this._dragWasInvalid = true;
          this.app.uiState.dragInvalidPreview = {
            x: nx,
            y: ny,
            radius: this.dragTarget.radius || 24,
            invalid: true,
            reason: check.reason,
            blocker: check.blocker,
          };
          // Keep node clamped at last valid position while showing forbidden feedback
          if (this._lastValidDragPos) {
            this.dragTarget.x = this._lastValidDragPos.x;
            this.dragTarget.y = this._lastValidDragPos.y;
            this.dragTarget.initX = this._lastValidDragPos.x;
            this.dragTarget.initY = this._lastValidDragPos.y;
          }
          return;
        }
        this._dragWasInvalid = false;
        this.app.uiState.dragInvalidPreview = null;
        this._lastValidDragPos = { x: nx, y: ny };
      }

      if (!this._undoPushedForDrag) {
        this.app.pushUndoSnapshot();
        this._undoPushedForDrag = true;
      }
      this.dragTarget.x = nx;
      this.dragTarget.y = ny;
      if (this.dragMode === 'body') {
        this.dragTarget.initX = this.dragTarget.x;
        this.dragTarget.initY = this.dragTarget.y;
      }
      this._didMutateDuringDrag = true;
      this.app._noteSculptActivity();
      this.app.onWorldEdited();
      return;
    }

    const tool = this.app.uiState.activeTool;
    if (tool && tool !== 'select') {
      this.app.uiState.placementPreview = this._buildPlacementPreview(tool, w.x, w.y);
      this.canvas.style.cursor = 'crosshair';
      return;
    } else {
      this.app.uiState.placementPreview = null;
    }

    // Moves over HUD chrome bubble up to window too: they never hover the cosmos underneath
    const hit = e.target === this.canvas ? this._hitTest(w.x, w.y, e.clientX, e.clientY) : null;
    this.app.uiState.hoveredId = hit ? hit.target.id : null;
    if (hit && hit.kind !== 'body_readonly' && hit.kind !== 'readonly') {
      this.canvas.style.cursor = hit.kind === 'aim' ? 'crosshair' : 'grab';
    } else {
      this.canvas.style.cursor = 'default';
    }
  }

  _onPointerUp(e) {
    this._touches.delete(e.pointerId);
    if (this._twoFingerPan) {
      // The gesture ends with the first finger lifted; the other one stays inert until it lifts too
      if (this._touches.size < 2) this.dragMode = null;
      if (this._touches.size > 0) return;
      this._twoFingerPan = false;
      this._activePointerId = null;
      this.canvas.style.cursor = 'default';
      return;
    }
    if (this._activePointerId !== null && this._activePointerId !== e.pointerId) return;
    this._activePointerId = null;
    if (this._press) {
      const press = this._press;
      this._press = null;
      if (e.type !== 'pointercancel') {
        if (press.kind === 'secondary') this._onRightClick(press.x, press.y);
        else if (!this.app.uiState.aimPinned) this.app.selectEntity(null);
      }
    }
    if (this._suppressContextMenu) {
      setTimeout(() => { this._suppressContextMenu = false; }, 0);
    }
    if (e.pointerType === 'touch') {
      this.app.uiState.hoveredId = null; // fingers do not hover
      this.app.uiState.placementPreview = null;
    }
    if (this.dragMode === 'mass') {
      this.app.uiState.massDragId = null;
      this.app.hud.syncInspector();
    }
    if (this.dragMode === 'aim') {
      this._endAim();
      this.app.hud.syncAimPopover();
    }
    if (this.dragMode === 'body' && this._dragWasInvalid && this.dragTarget && this._lastValidDragPos) {
      this.dragTarget.x = this._lastValidDragPos.x;
      this.dragTarget.y = this._lastValidDragPos.y;
      this.dragTarget.initX = this._lastValidDragPos.x;
      this.dragTarget.initY = this._lastValidDragPos.y;
      this.app.audio.playUiTick(220);
      this.app.overlay.addRing(this.dragTarget.x, this.dragTarget.y, 44, '#ff5a6e', 0.35, 1.8);
      this.app.onWorldEdited();
    }
    this.app.uiState.dragInvalidPreview = null;
    this._dragWasInvalid = false;
    this._lastValidDragPos = null;
    this.dragMode = null;
    this.dragTarget = null;
    this.canvas.style.cursor = 'default';
  }

  _updateAim(wx, wy) {
    const em = this.dragTarget;
    const solved = solveAimFromWorldPoint(em, wx, wy, this.app.camera.zoom);
    if (solved) {
      em.angle = solved.angle;
      em.speed = solved.speed;
      this.app.onWorldEdited();
    }
  }

  _onWheel(e) {
    if (this.app.uiState.titleOpen) return;
    e.preventDefault();
    const w = this.screenToWorld(e.clientX, e.clientY);
    const hit = this._hitTest(w.x, w.y, e.clientX, e.clientY);
    if (hit?.kind === 'mass') hit.kind = 'body';

    // Scroll directly over a movable Mirror to rotate it!
    if (hit && hit.kind === 'mirror' && (hit.target.movable || this.app.world.mode === 'sandbox')) {
      this.app.pushCoalescedUndo(`wheel:${hit.target.id}`);
      hit.target.angle += (e.deltaY > 0 ? 0.08 : -0.08);
      this.app._noteSculptActivity();
      this.app.audio.playUiTick(720);
      this.app.onWorldEdited();
      this.app.hud.syncInspector();
      return;
    }

    // Scroll directly over a movable Gravity Well / Antigravity Repulsor to tune mass!
    if (hit && hit.kind === 'body' && hit.target.mass !== 0 &&
        (hit.target.movable || this.app.world.mode === 'sandbox')) {
      const b = hit.target;
      const delta = e.deltaY > 0 ? -0.2 : 0.2;
      this.app.pushCoalescedUndo(`wheel:${b.id}`);
      if (b.mass < 0) {
        b.mass = Math.max(b.minMass ?? -5.5, Math.min(b.maxMass ?? -0.4, b.mass - delta));
      } else {
        b.mass = Math.max(b.minMass ?? 0.4, Math.min(b.maxMass ?? 6.5, b.mass + delta));
      }
      b.currentMass = b.mass;
      this.app._noteSculptActivity();
      this.app.audio.playUiTick(b.mass < 0 ? 780 : 520);
      this.app.onWorldEdited();
      this.app.hud.syncInspector();
      return;
    }

    // Smooth cursor-anchored zoom
    const cam = this.app.cameraTarget;
    const before = this.screenToWorld(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.11 : 1 / 1.11;
    cam.zoom = Math.max(0.26, Math.min(3.2, cam.zoom * factor));
    this.app.camera.zoom = cam.zoom;
    const after = this.screenToWorld(e.clientX, e.clientY);
    cam.x += before.x - after.x;
    cam.y += before.y - after.y;
    this.app.camera.x = cam.x;
    this.app.camera.y = cam.y;
  }

  _onRightClick(sx, sy) {
    if (this.app.uiState.titleOpen) return;
    if (this.app.uiState.activeTool !== 'select') {
      this.app.setActiveTool('select');
      this.pendingWormholeFirst = null;
      return;
    }
    const w = this.screenToWorld(sx, sy);
    const hit = this._hitTest(w.x, w.y, sx, sy);
    if (hit?.kind === 'mass') hit.kind = 'body';
    if (hit && canDeleteWorldEntity(this.app.world, hit.target, hit.kind)) {
      this.app.pushUndoSnapshot();
      this.app.deleteEntity(hit.target, hit.kind);
    }
  }

  _buildPlacementPreview(tool, wx, wy) {
    const world = this.app.world;
    switch (tool) {
      case 'repulsor': {
        const check = validateNodePlacement(world, wx, wy, 24);
        return {
          x: wx, y: wy, radius: 24, color: '#38f5c7', label: 'PLACE ANTIGRAVITY REPULSOR',
          invalid: !check.valid, reason: check.reason, blocker: check.blocker,
        };
      }
      case 'well': {
        const check = validateNodePlacement(world, wx, wy, 22);
        return {
          x: wx, y: wy, radius: 22, color: '#5ca8ff', label: 'PLACE GRAVITY WELL',
          invalid: !check.valid, reason: check.reason, blocker: check.blocker,
        };
      }
      case 'star':
        return { x: wx, y: wy, radius: 34, color: '#ffcb6b', label: 'SPAWN STAR' };
      case 'blackhole':
        return { x: wx, y: wy, radius: 32, color: '#ff7b3b', label: 'SPAWN BLACK HOLE' };
      case 'pulsar':
        return { x: wx, y: wy, radius: 30, color: '#e26bff', label: 'SPAWN HARMONIC PULSAR' };
      case 'planet': {
        const orb = computeCircularOrbitVelocity(world.bodies, wx, wy, false, world.nBodyScale);
        return {
          x: wx, y: wy, radius: 15, color: '#6ec4ff',
          label: orb.host ? 'SPAWN ORBITING PLANET' : 'SPAWN PLANET',
          orbitHost: orb.host,
        };
      }
      case 'mirror':
        return { x: wx, y: wy, radius: 42, color: '#f5a8ff', label: 'PLACE PHASE MIRROR' };
      case 'wormhole':
        return {
          x: wx, y: wy, radius: 26, color: '#4cc9ff',
          label: this.pendingWormholeFirst ? 'PLACE PORTAL B (LINKED)' : 'PLACE PORTAL A',
        };
      case 'splitter':
        return { x: wx, y: wy, radius: 24, color: '#a8e4ff', label: 'PLACE CRYSTAL PRISM' };
      case 'gate':
        return { x: wx, y: wy, radius: 36, color: '#73b7ff', label: 'PLACE HARMONIC GATE' };
      case 'beacon':
        return { x: wx, y: wy, radius: 26, color: '#ffe394', label: 'PLACE SOLSTICE BEACON' };
      case 'emitter':
        return { x: wx, y: wy, radius: 18, color: '#ffe394', label: 'PLACE PROBE EMITTER' };
      default:
        return null;
    }
  }

  _placeWithTool(tool, wx, wy) {
    const world = this.app.world;
    const isPuzzle = world.mode === 'campaign' || world.mode === 'drift';
    const uid = `u_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;

    if (tool === 'repulsor' || tool === 'well') {
      if (isPuzzle) {
        if ((world.inventory[tool] || 0) <= 0) {
          this.app.setActiveTool('select');
          return;
        }
        world.inventory[tool] -= 1;
        world.placedNodes += 1;
      }
      const isAnti = tool === 'repulsor';
      const body = {
        id: uid,
        type: isAnti ? BODY_TYPES.REPULSOR : BODY_TYPES.WELL,
        x: wx, y: wy, vx: 0, vy: 0,
        initX: wx, initY: wy, initVx: 0, initVy: 0,
        mass: isAnti ? -2.2 : 2.2,
        currentMass: isAnti ? -2.2 : 2.2,
        minMass: isAnti ? -4.8 : 0.4,
        maxMass: isAnti ? -0.4 : 4.8,
        radius: isAnti ? 24 : 22,
        softening: PHYSICS.NODE_SOFTENING,
        dynamic: false,
        movable: true,
        playerPlaced: true,
        passThrough: true,
        spectral: isAnti ? 'mint' : 'sapphire',
        spin: 0.6,
        trail: [],
        maxTrail: 0,
        label: '',
        noteOffset: world.bodies.length,
      };
      world.bodies.push(body);
      this.app.selectEntity(body, 'body');
      this.app.audio.playUiTick(isAnti ? 840 : 520);
      this.app.overlay.addRing(wx, wy, 70, isAnti ? '#38f5c7' : '#5ca8ff', 0.45, 2.0);
      this.app.webgl.addSpacetimeRipple(wx, wy, 0.55, isAnti ? [0.22, 0.98, 0.78] : [0.38, 0.68, 1.0]);
      if (isPuzzle && world.inventory[tool] <= 0) {
        this.app.setActiveTool('select');
      }
      this.app.onWorldEdited();
      return;
    }

    if (tool === 'star' || tool === 'blackhole' || tool === 'pulsar') {
      const isBH = tool === 'blackhole';
      const isPul = tool === 'pulsar';
      const body = {
        id: uid,
        type: isBH ? BODY_TYPES.BLACK_HOLE : (isPul ? BODY_TYPES.PULSAR : BODY_TYPES.STAR),
        x: wx, y: wy, vx: 0, vy: 0,
        initX: wx, initY: wy, initVx: 0, initVy: 0,
        mass: isBH ? 4.6 : (isPul ? 2.9 : 2.8),
        currentMass: isBH ? 4.6 : (isPul ? 2.9 : 2.8),
        minMass: 0.5,
        maxMass: 9.0,
        radius: isBH ? 34 : (isPul ? 30 : 36),
        softening: PHYSICS.DEFAULT_SOFTENING,
        dynamic: false,
        movable: true,
        playerPlaced: true,
        passThrough: false,
        spectral: isBH ? 'amber' : (isPul ? 'pulsar' : (Math.random() > 0.45 ? 'gold' : 'blue')),
        spin: isBH ? 1.4 : (isPul ? 2.4 : 0.4),
        pulseAmp: isPul ? 0.62 : 0,
        pulseFreq: isPul ? 2.2 : 0,
        pulsePhase: 0,
        trail: [],
        maxTrail: 0,
        label: '',
        noteOffset: world.bodies.length,
      };
      world.bodies.push(body);
      this.app.selectEntity(body, 'body');
    } else if (tool === 'planet') {
      const orb = computeCircularOrbitVelocity(world.bodies, wx, wy, false, world.nBodyScale);
      const body = {
        id: uid,
        type: BODY_TYPES.PLANET,
        x: wx, y: wy,
        vx: orb.vx, vy: orb.vy,
        initX: wx, initY: wy,
        initVx: orb.vx, initVy: orb.vy,
        mass: 0.08,
        currentMass: 0.08,
        minMass: 0.01,
        maxMass: 2.0,
        radius: 15,
        softening: 14,
        dynamic: Boolean(orb.host),
        movable: true,
        playerPlaced: true,
        passThrough: false,
        spectral: ['blue', 'gold', 'mint', 'amber', 'magenta'][world.bodies.length % 5],
        spin: 0.5,
        trail: [],
        maxTrail: 240,
        label: '',
        noteOffset: world.bodies.length,
      };
      world.bodies.push(body);
      this.app.selectEntity(body, 'body');
    } else if (tool === 'mirror') {
      const m = { id: uid, x: wx, y: wy, angle: Math.PI * 0.5, halfWidth: 92, movable: true, noteIndex: (world.mirrors.length + 2) % 8, flashTime: 0.5 };
      world.mirrors.push(m);
      this.app.selectEntity(m, 'mirror');
    } else if (tool === 'wormhole') {
      if (!this.pendingWormholeFirst) {
        const cIdx = Math.floor(world.wormholes.length / 2) % 4;
        const whA = { id: `${uid}_a`, pairId: `${uid}_b`, x: wx, y: wy, radius: 26, exitAngleOffset: 0, colorIndex: cIdx, movable: true, flashTime: 0.5 };
        world.wormholes.push(whA);
        this.pendingWormholeFirst = whA;
      } else {
        const whA = this.pendingWormholeFirst;
        const whB = { id: whA.pairId, pairId: whA.id, x: wx, y: wy, radius: 26, exitAngleOffset: 0, colorIndex: whA.colorIndex, movable: true, flashTime: 0.5 };
        world.wormholes.push(whB);
        this.pendingWormholeFirst = null;
        this.app.selectEntity(whB, 'wormhole');
      }
    } else if (tool === 'splitter') {
      const sp = { id: uid, x: wx, y: wy, radius: 24, splitCount: 2, spreadAngle: 0.52, rotation: 0, movable: true, flashTime: 0.5 };
      world.splitters.push(sp);
      this.app.selectEntity(sp, 'splitter');
    } else if (tool === 'gate') {
      const g = { id: uid, x: wx, y: wy, angle: 0, halfWidth: 46, required: false, noteIndex: world.gates.length % 8, triggered: false, triggerTime: 0, movable: true };
      world.gates.push(g);
      this.app.selectEntity(g, 'gate');
    } else if (tool === 'beacon') {
      const bc = { id: uid, x: wx, y: wy, radius: 26, ignited: false, igniteTime: 0, pulsePhase: world.beacons.length, color: '#ffe394' };
      world.beacons.push(bc);
      this.app.selectEntity(bc, 'beacon');
    } else if (tool === 'emitter') {
      const em = { id: uid, x: wx, y: wy, angle: 0, speed: 260, minSpeed: PHYSICS.MIN_LAUNCH_SPEED, maxSpeed: PHYSICS.MAX_LAUNCH_SPEED, movable: true, streamInterval: 1.5, streamTimer: 1.2, color: '#ffe9a8' };
      world.emitters.push(em);
      this.app.selectEntity(em, 'emitter');
    }

    this.app.audio.playUiTick(700);
    this.app.overlay.addRing(wx, wy, 65, '#ffe394', 0.42, 1.8);
    this.app.webgl.addSpacetimeRipple(wx, wy, 0.55, [1.0, 0.84, 0.48]);
    this.app.onWorldEdited();
  }

  /** Make the edit undoable and show the θ / v readout for a moment */
  _noteKeyboardAim() {
    this.app.pushCoalescedUndo('keyboard-aim');
    this.app.uiState.aimReadoutUntil = performance.now() + AIM_READOUT_MS;
    this.app._noteSculptActivity();
  }

  _closeAimPopover() {
    if (this.app.uiState.selectedKind === 'emitter') this.app.selectEntity(null);
  }

  _onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
      if (e.key === 'Escape') {
        e.target.blur();
        this._closeAimPopover();
        this.app.hud.closeModals();
        this.app.hud.toggleDrawer(false);
      }
      return;
    }

    // The Map & Mode Sheet holds the simulation: only Esc (close) and native focus keys apply
    if (this.app.uiState.sheetOpen) {
      if (e.key === 'Escape') this.app.hud.closeModals();
      return;
    }

    // Undo / Redo (Cmd+Z / Ctrl+Z, Cmd+Shift+Z / Ctrl+Y)
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) this.app.redo();
      else this.app.undo();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      this.app.redo();
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      if (!this.app.uiState.titleOpen) {
        if (this.app.world.status === 'won') {
          this.app.nextLevel();
        } else {
          this.app.triggerLaunch();
        }
      }
      return;
    }

    const key = e.key.toLowerCase();
    if (key === 'r') {
      if (this.app.world.status === 'won' || e.shiftKey) {
        this.app.replayCurrentSector();
      } else {
        this.app.resetCurrentFlight();
      }
    } else if (key === 'p') {
      this.app.togglePause();
    } else if (key === 'g') {
      this.app.toggleGrid();
    } else if (key === 'f') {
      this.app.fitCamera();
    } else if (key === 'm') {
      this.app.toggleMute();
    } else if (key === 'h') {
      this.app.toggleCinemaMode();
    } else if (key === 'l') {
      this.app.toggleContinuousFlow();
    } else if (key === '[') {
      this.app.stepTimeScale(-1);
    } else if (key === ']') {
      this.app.stepTimeScale(1);
    } else if (key === 'escape') {
      if (this.app.uiState.cinemaMode) {
        this.app.toggleCinemaMode();
        return;
      }
      this.pendingWormholeFirst = null;
      this.app.setActiveTool('select');
      this._closeAimPopover();
      this.app.hud.closeModals();
      this.app.hud.toggleDrawer(false);
    } else if ((key === 'delete' || key === 'backspace') && this.app.uiState.selectedEntity) {
      const ent = this.app.uiState.selectedEntity;
      const kind = this.app.uiState.selectedKind;
      if (canDeleteWorldEntity(this.app.world, ent, kind)) {
        this.app.pushUndoSnapshot();
        this.app.deleteEntity(ent, kind);
      }
    } else if (key === 'arrowleft' || key === 'arrowright') {
      const em = this.app.world.emitters[0];
      if (!em) return;
      const step = e.shiftKey ? 0.004 : 0.022;
      this._noteKeyboardAim();
      em.angle += (key === 'arrowleft' ? -step : step);
      this.app.onWorldEdited();
      this.app.hud.syncAimPopover();
    } else if (key === 'arrowup' || key === 'arrowdown') {
      const em = this.app.world.emitters[0];
      if (!em) return;
      const step = e.shiftKey ? 2 : 10;
      this._noteKeyboardAim();
      em.speed = Math.max(em.minSpeed, Math.min(em.maxSpeed, em.speed + (key === 'arrowup' ? step : -step)));
      this.app.onWorldEdited();
      this.app.hud.syncAimPopover();
    } else if (key === '?') {
      this.app.hud.toggleHelpModal();
    }
  }
}
