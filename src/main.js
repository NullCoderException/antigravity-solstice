/**
 * ANTIGRAVITY: SOLSTICE — Main Application Orchestrator
 *
 * Ties together:
 *  - Symplectic N-body & orbital ballistics physics (120 Hz fixed-step accumulator)
 *  - Multi-pass WebGL2 HDR rendering engine + GPU particle system
 *  - Retina 2D telemetry & trajectory prediction overlay
 *  - Celestia procedural Web Audio synthesizer
 *  - Interactive spacetime sculpting, campaign progression, Architect Sandbox & Postcard export
 */

import { PHYSICS, STORAGE_KEYS, WORMHOLE_COLORS } from './sim/constants.js';
import {
  createWorldFromConfig,
  resetFlight,
  launchFromEmitter,
  stepWorld,
  predictTrajectory,
} from './sim/physics.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, decodeLevelCode } from './sim/levels.js';
import { WebGLEngine } from './render/webglEngine.js';
import { OverlayRenderer } from './render/overlayCanvas.js';
import { CelestiaAudio } from './audio/celestiaAudio.js';
import { InputController } from './ui/inputController.js';
import { HudController } from './ui/hud.js';

const TIME_SCALES = [0.25, 1, 2];

class SolsticeApp {
  constructor() {
    this.glCanvas = document.getElementById('gl-canvas');
    this.overlayCanvas = document.getElementById('overlay-canvas');

    this.webgl = new WebGLEngine(this.glCanvas);
    this.overlay = new OverlayRenderer(this.overlayCanvas);
    this.audio = new CelestiaAudio();

    this.camera = { x: 0, y: 0, zoom: 1.0 };
    this.timeScale = 1.0;
    this.paused = false;
    this.currentLevelIndex = 0;
    this.currentPresetIndex = 0;
    this.progress = this._loadProgress();

    this.uiState = {
      titleOpen: true,
      activeTool: 'select',
      selectedEntity: null,
      selectedKind: null,
      selectedId: null,
      hoveredId: null,
      aimingEmitterId: null,
      placementPreview: null,
      hidePrediction: false,
      hideAim: false,
    };

    this._prediction = null;
    this._predictionDirty = true;
    this._accumulator = 0;
    this._lastFrameTime = performance.now();
    this._elapsed = 0;
    this._events = [];

    // Boot directly into the gorgeous live Solstice Star background behind the title card!
    // Pre-warm 3.2 seconds of orbital physics so luminous starlight ribbons are already weaving on Frame 0!
    this.world = createWorldFromConfig(SANDBOX_PRESETS[0]);
    for (let i = 0; i < 380; i++) {
      stepWorld(this.world, PHYSICS.DT, null);
    }
    this.hud = new HudController(this);
    this.input = new InputController(this.overlayCanvas, this);

    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());

    // Check if opened with a shared custom level hash (#level=...)
    this._checkSharedHash();

    // Expose clean API for automated QA & inspection
    window.__SOLSTICE__ = {
      app: this,
      levels: CAMPAIGN_LEVELS,
      presets: SANDBOX_PRESETS,
      physics: { createWorldFromConfig, resetFlight, launchFromEmitter, stepWorld, predictTrajectory },
    };

    requestAnimationFrame((now) => this._loop(now));
  }

  _loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) || '{}');
    } catch {
      return {};
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(this.progress));
    } catch {}
  }

  _checkSharedHash() {
    const params = new URLSearchParams(window.location.search);
    const qa = params.get('qa');
    if (qa) {
      const [kind, idxStr] = qa.split(':');
      const idx = Number(idxStr) || 0;
      this.hud.dismissTitle();
      if (kind === 'level') this.loadCampaignLevel(idx);
      else if (kind === 'preset') this.loadSandboxPreset(idx);
      return;
    }

    const hash = window.location.hash || '';
    if (hash.startsWith('#level=')) {
      try {
        const cfg = decodeLevelCode(hash.slice(7));
        this.hud.dismissTitle();
        this.loadWorldConfig(cfg);
        this.hud.showToast(`Loaded shared sector: ${cfg.title}`);
      } catch {
        // Ignore malformed hash
      }
    }
  }

  _handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.webgl.resize(w, h);
    this.overlay.resize(w, h);
    this.fitCamera();
  }

  fitCamera() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const radius = this.world?.viewRadius || 620;
    const zoomX = (w * 0.46) / radius;
    const zoomY = (h * 0.44) / (radius * 0.62);
    this.camera.x = 0;
    this.camera.y = 0;
    this.camera.zoom = Math.max(0.45, Math.min(1.35, Math.min(zoomX, zoomY)));
  }

  loadWorldConfig(config) {
    this.world = createWorldFromConfig(config);
    this.paused = false;
    this.setActiveTool('select');
    this.selectEntity(null);
    this.webgl.clearParticles();
    this.overlay.clearEffects();
    this.audio.setScale(this.world.ambientScale || 'solstice');
    this.fitCamera();
    this._predictionDirty = true;
    this.hud.closeModals();
    this.hud.syncAll();
  }

  loadCampaignLevel(index) {
    const clamped = ((index % CAMPAIGN_LEVELS.length) + CAMPAIGN_LEVELS.length) % CAMPAIGN_LEVELS.length;
    this.currentLevelIndex = clamped;
    this.loadWorldConfig(CAMPAIGN_LEVELS[clamped]);
  }

  loadSandboxPreset(index) {
    const clamped = ((index % SANDBOX_PRESETS.length) + SANDBOX_PRESETS.length) % SANDBOX_PRESETS.length;
    this.currentPresetIndex = clamped;
    this.loadWorldConfig(SANDBOX_PRESETS[clamped]);
    // Pre-warm continuous-stream cosmic orreries so glowing ribbons are already alive!
    if (this.world.emitters.some(e => e.streamInterval > 0)) {
      for (let i = 0; i < 320; i++) stepWorld(this.world, PHYSICS.DT, null);
    }
  }

  prevLevel() {
    if (this.world.mode === 'campaign') {
      this.loadCampaignLevel(this.currentLevelIndex - 1);
    }
  }

  nextLevel() {
    if (this.world.mode === 'campaign') {
      if (this.currentLevelIndex < CAMPAIGN_LEVELS.length - 1) {
        this.loadCampaignLevel(this.currentLevelIndex + 1);
      } else {
        this.loadSandboxPreset(0);
        this.hud.showToast('Solstice Relay Complete! Welcome to Architect Sandbox ✦', 3600);
      }
    }
  }

  setActiveTool(tool) {
    this.uiState.activeTool = tool;
    this.uiState.placementPreview = null;
    this.hud.syncAll();
  }

  selectEntity(entity, kind = null) {
    this.uiState.selectedEntity = entity;
    this.uiState.selectedKind = kind;
    this.uiState.selectedId = entity ? entity.id : null;
    this.hud.syncInspector();
  }

  deleteEntity(entity, kind) {
    const w = this.world;
    if (kind === 'body') {
      const idx = w.bodies.indexOf(entity);
      if (idx !== -1) {
        w.bodies.splice(idx, 1);
        if (w.mode === 'campaign' && entity.playerPlaced) {
          if (entity.type === 'well') w.inventory.well = (w.inventory.well || 0) + 1;
          if (entity.type === 'repulsor') w.inventory.repulsor = (w.inventory.repulsor || 0) + 1;
          w.placedNodes = Math.max(0, w.placedNodes - 1);
        }
      }
    } else if (kind === 'wormhole') {
      w.wormholes = w.wormholes.filter(x => x.id !== entity.id && x.id !== entity.pairId);
    } else if (kind === 'splitter') {
      w.splitters = w.splitters.filter(x => x.id !== entity.id);
    } else if (kind === 'gate') {
      w.gates = w.gates.filter(x => x.id !== entity.id);
    } else if (kind === 'beacon') {
      w.beacons = w.beacons.filter(x => x.id !== entity.id);
    } else if (kind === 'emitter' && w.emitters.length > 1) {
      w.emitters = w.emitters.filter(x => x.id !== entity.id);
    }

    this.selectEntity(null);
    this.audio.playUiTick(360);
    this.onWorldEdited();
    this.hud.syncAll();
  }

  onWorldEdited() {
    if (this.world.mode === 'campaign' && (this.world.status === 'flying' || this.world.status === 'failed')) {
      resetFlight(this.world, true);
    }
    this._predictionDirty = true;
    this.hud.syncLiveStats();
  }

  triggerLaunch() {
    this.audio.unlock();
    const w = this.world;
    if (w.mode === 'campaign') {
      if (w.status === 'flying' || w.status === 'failed' || w.status === 'won') {
        resetFlight(w, true);
        this.hud.closeModals();
      }
    }
    this.paused = false;
    this._events.length = 0;
    for (const em of w.emitters) {
      launchFromEmitter(w, em, this._events);
    }
    this._processEvents(this._events);
    this.hud.syncAll();
  }

  resetCurrentFlight() {
    resetFlight(this.world, true);
    this.webgl.clearParticles();
    this._predictionDirty = true;
    this.hud.closeModals();
    this.hud.syncAll();
  }

  clearSandboxProbes() {
    this.world.probes = [];
    this.webgl.clearParticles();
    for (const b of this.world.bodies) {
      if (b.trail) b.trail = [];
    }
    this.hud.showToast('Cleared active trails');
  }

  togglePause() {
    this.paused = !this.paused;
    this.hud.syncAll();
  }

  setTimeScale(scale) {
    this.timeScale = scale;
    this.hud.syncAll();
  }

  stepTimeScale(dir) {
    const idx = TIME_SCALES.indexOf(this.timeScale);
    const next = Math.max(0, Math.min(TIME_SCALES.length - 1, (idx === -1 ? 1 : idx) + dir));
    this.setTimeScale(TIME_SCALES[next]);
  }

  toggleGrid() {
    this.webgl.gridOpacity = this.webgl.gridOpacity > 0.1 ? 0.0 : 0.85;
    this.webgl.contourOpacity = this.webgl.gridOpacity > 0.1 ? 0.75 : 0.0;
    this.hud.syncAll();
  }

  toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.muted);
    this.hud.syncAll();
  }

  /** Capture a high-res composite PNG postcard of WebGL + subtle Overlay */
  capturePostcard() {
    const out = document.createElement('canvas');
    out.width = this.glCanvas.width;
    out.height = this.glCanvas.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(this.glCanvas, 0, 0);
    ctx.drawImage(this.overlayCanvas, 0, 0, out.width, out.height);

    // Subtle Observatory watermark stamp
    ctx.save();
    ctx.font = `600 ${Math.round(14 * this.webgl.dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = 'rgba(255, 227, 148, 0.72)';
    ctx.fillText(`ANTIGRAVITY // SOLSTICE  ·  ${this.world.code} ${this.world.title.toUpperCase()}`, 26 * this.webgl.dpr, out.height - 24 * this.webgl.dpr);
    ctx.restore();

    const a = document.createElement('a');
    a.download = `solstice-${this.world.id}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
    this.hud.showToast('Saved Constellation Postcard PNG ✦');
  }

  _worldPan(wx) {
    return Math.max(-0.85, Math.min(0.85, (wx - this.camera.x) / 520));
  }

  _processEvents(events) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const pan = this._worldPan(ev.x ?? 0);

      switch (ev.type) {
        case 'launch': {
          const sn = (ev.speed - PHYSICS.MIN_LAUNCH_SPEED) / (PHYSICS.MAX_LAUNCH_SPEED - PHYSICS.MIN_LAUNCH_SPEED);
          this.audio.playLaunch(sn, pan);
          this.webgl.spawnParticles(ev.x, ev.y, 18, {
            angle: Math.atan2(ev.vy, ev.vx),
            spread: 0.7,
            speedMin: 40,
            speedMax: 150,
            lifeMin: 0.25,
            lifeMax: 0.55,
            sizeMin: 3,
            sizeMax: 7,
            color: [1.0, 0.88, 0.56],
          });
          this.overlay.addRing(ev.x, ev.y, 44, '#ffe394', 0.38, 1.6);
          break;
        }
        case 'periapsis': {
          const sn = Math.min(1, Math.max(0, (ev.speed - 160) / 340));
          const isAnti = ev.body.mass < 0;
          this.audio.playPeriapsis(ev.body.noteOffset || 0, sn, isAnti, pan);
          this.webgl.spawnParticles(ev.x, ev.y, 14, {
            speedMin: 30,
            speedMax: 120,
            lifeMin: 0.3,
            lifeMax: 0.7,
            sizeMin: 3,
            sizeMax: 8,
            color: isAnti ? [0.22, 0.96, 0.78] : [1.0, 0.84, 0.45],
          });
          break;
        }
        case 'photon_skim': {
          this.audio.playPhotonSkim(pan);
          this.webgl.triggerPulse(0.009, 4.5);
          this.webgl.spawnParticles(ev.x, ev.y, 42, {
            speedMin: 60,
            speedMax: 240,
            lifeMin: 0.4,
            lifeMax: 0.95,
            sizeMin: 4,
            sizeMax: 10,
            color: [1.0, 0.78, 0.35],
          });
          this.overlay.addRing(ev.x, ev.y, 88, '#ffb85c', 0.55, 2.2);
          this.overlay.addCallout(ev.x, ev.y, 'PHOTON BOOST +6%', '#ffd17a');
          break;
        }
        case 'gate': {
          this.audio.playGate(ev.gate.noteIndex, pan);
          this.overlay.addRing(ev.x, ev.y, 82, '#62f5d1', 0.62, 2.0);
          this.webgl.spawnParticles(ev.x, ev.y, 26, {
            speedMin: 35,
            speedMax: 145,
            lifeMin: 0.35,
            lifeMax: 0.85,
            color: [0.38, 0.96, 0.82],
          });
          break;
        }
        case 'mote': {
          this.audio.playMote(ev.count, pan);
          this.overlay.addRing(ev.x, ev.y, 58, '#6ceaff', 0.48, 1.8);
          this.webgl.spawnParticles(ev.x, ev.y, 24, {
            speedMin: 30,
            speedMax: 125,
            lifeMin: 0.35,
            lifeMax: 0.85,
            color: [0.48, 0.94, 1.0],
          });
          break;
        }
        case 'wormhole': {
          this.audio.playWormhole(pan);
          const wc = WORMHOLE_COLORS[ev.from.colorIndex % WORMHOLE_COLORS.length];
          this.overlay.addRing(ev.entryX, ev.entryY, 76, wc.hex, 0.55, 2.2);
          this.overlay.addRing(ev.exitX, ev.exitY, 92, wc.hex, 0.65, 2.4);
          this.webgl.spawnParticles(ev.entryX, ev.entryY, 26, { speedMin: 40, speedMax: 150, color: wc.rgb });
          this.webgl.spawnParticles(ev.exitX, ev.exitY, 34, { speedMin: 50, speedMax: 190, color: wc.rgb });
          this.webgl.triggerPulse(0.006, 2.5);
          break;
        }
        case 'split': {
          this.audio.playSplit(pan);
          this.overlay.addRing(ev.x, ev.y, 84, '#b8ecff', 0.55, 2.0);
          this.webgl.spawnParticles(ev.x, ev.y, 32, {
            speedMin: 50,
            speedMax: 190,
            color: [0.78, 0.94, 1.0],
          });
          this.overlay.addCallout(ev.x, ev.y, `PRISM ×${ev.count}`, '#bfe9ff');
          break;
        }
        case 'beacon_ignite': {
          const litCount = this.world.beacons.filter(b => b.ignited).length;
          this.audio.playBeaconIgnite(litCount - 1, pan);
          this.webgl.triggerPulse(0.011, 5.5);
          this.overlay.addRing(ev.x, ev.y, 165, '#ffe394', 0.95, 2.8);
          this.overlay.addRing(ev.x, ev.y, 105, '#38f5c7', 0.72, 1.8);
          this.webgl.spawnParticles(ev.x, ev.y, 75, {
            speedMin: 45,
            speedMax: 240,
            lifeMin: 0.55,
            lifeMax: 1.45,
            sizeMin: 4,
            sizeMax: 12,
            color: [1.0, 0.88, 0.48],
          });
          this.overlay.addCallout(ev.x, ev.y, 'BEACON IGNITED ✦', '#ffe394', 1.5);
          break;
        }
        case 'event_horizon': {
          this.audio.playEventHorizon(pan);
          this.webgl.triggerPulse(0.012, 6.0);
          this.overlay.addRing(ev.x, ev.y, 68, '#ff7b3b', 0.55, 2.2);
          this.webgl.spawnParticles(ev.x, ev.y, 36, {
            speedMin: 20,
            speedMax: 120,
            color: [1.0, 0.45, 0.20],
          });
          this.overlay.addCallout(ev.x, ev.y, 'EVENT HORIZON', '#ff8c66');
          break;
        }
        case 'impact': {
          this.audio.playImpact(pan);
          this.webgl.triggerPulse(0.005, 3.5);
          this.overlay.addRing(ev.x, ev.y, 52, '#ffad66', 0.45, 1.8);
          this.webgl.spawnParticles(ev.x, ev.y, 28, {
            speedMin: 35,
            speedMax: 165,
            color: [1.0, 0.68, 0.36],
          });
          break;
        }
        case 'sector_complete': {
          this.audio.playSectorComplete();
          const w = this.world;
          const collected = w.motes.filter(m => m.collected).length;
          let stars = 1;
          if (w.motes.length === 0 || collected >= 2 || w.placedNodes <= w.parNodes) stars = 2;
          if (w.motes.length > 0 && collected === w.motes.length) stars = 3;
          else if (w.motes.length === 0 && w.placedNodes <= w.parNodes) stars = 3;

          const prev = this.progress[w.id]?.stars || 0;
          if (stars > prev) {
            this.progress[w.id] = { stars };
            this._saveProgress();
          }

          setTimeout(() => {
            if (this.world === w && w.status === 'won') {
              this.hud.showVictory(w, stars);
            }
          }, 950);
          break;
        }
        case 'flight_ended': {
          this.hud.showToast(ev.reason || 'Signal lost — adjust aim or press Space to relaunch', 2600);
          break;
        }
      }
    }
  }

  _loop(now) {
    const rawDt = Math.min(0.05, (now - this._lastFrameTime) / 1000);
    this._lastFrameTime = now;
    this._elapsed += rawDt;

    // Fixed-timestep physics integration
    if (!this.paused) {
      const scaledDt = rawDt * this.timeScale;
      this._accumulator += scaledDt;
      let steps = 0;
      const maxSub = 8;
      this._events.length = 0;

      while (this._accumulator >= PHYSICS.DT && steps < maxSub) {
        stepWorld(this.world, PHYSICS.DT, this._events);
        this._accumulator -= PHYSICS.DT;
        steps++;
      }
      if (this._events.length > 0) {
        this._processEvents(this._events);
        this.hud.syncLiveStats();
      }
    }

    // Recompute live predictive trajectory when world edited or when live orbiting
    const shouldShowPred = !this.uiState.titleOpen &&
      (this.world.mode === 'campaign' ? this.world.status !== 'flying' && this.world.status !== 'won' : this.world.emitters.some(e => e.streamInterval === 0));

    this.uiState.hidePrediction = !shouldShowPred;
    this.uiState.hideAim = this.uiState.titleOpen || (this.world.mode === 'campaign' && this.world.status === 'flying');

    if (shouldShowPred && (this._predictionDirty || this.world.liveOrbit || this.world.mode === 'sandbox')) {
      this._prediction = predictTrajectory(this.world);
      this._predictionDirty = false;
    }

    // Update GPU particle simulation & vector shockwaves
    this.webgl.updateParticles(rawDt);
    this.overlay.update(rawDt);

    // Render WebGL2 HDR multi-pass cosmos + Retina 2D Telemetry Overlay
    this.webgl.render(this.world, this.camera, this._elapsed);
    this.overlay.render(this.world, this.camera, this._prediction, this.uiState, this._elapsed);

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SolsticeApp();
});
