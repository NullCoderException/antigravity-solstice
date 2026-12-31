/**
 * ANTIGRAVITY: SOLSTICE — Main Application Orchestrator (v2.6 Feel & Flow Edition)
 *
 * Ties together:
 *  - Symplectic 4th-order Yoshida physics (120 Hz fixed-step + decaying flow chains & near-miss telemetry)
 *  - Multi-pass Psychedelic WebGL2 HDR Engine with adaptive 60 FPS quality scaling & zero-GC trail ribbons
 *  - Retina 2D telemetry, Phase Mirrors, tapered trajectory preview & Constellation Memory overlay
 *  - Synesthetic Celestia Web Audio synthesizer with drift-free lookahead clock & 16th-note quantization
 *  - 18-sector Soft-Gated 3-Act Campaign with 3-Medal Mastery, Zen Endless & UTC Daily Cosmic Drift,
 *    8-Orrery Architect Sandbox, Undo/Redo sculpting, Cinema Mode, and Postcard PNG export
 */

import {
  BODY_TYPES,
  PHYSICS,
  STORAGE_KEYS,
  WORMHOLE_COLORS,
  migrateProgressMap,
  evaluateFlightMedals,
  mergeSectorProgress,
  getActUnlockState,
  isSectorUnlocked,
} from './sim/constants.js';
import {
  createWorldFromConfig,
  resetFlight,
  launchFromEmitter,
  stepWorld,
  predictTrajectory,
  analyzeHarmonicFocus,
} from './sim/physics.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, decodeLevelCode } from './sim/levels.js';
import {
  DAILY_STAGES,
  generateDriftSector,
  getDailyDateKey,
  getDailyDriftSeed,
  generateDailySector,
} from './sim/driftGenerator.js';
import { WebGLEngine, AMBIENT_GRID } from './render/webglEngine.js';
import { OverlayRenderer } from './render/overlayCanvas.js';
import { CelestiaAudio } from './audio/celestiaAudio.js';
import { InputController, canDeleteWorldEntity } from './ui/inputController.js';
import { HudController } from './ui/hud.js';

const TIME_SCALES = [0.25, 1, 2];
const LOCK_RING_RADIUS = 36;

class SolsticeApp {
  constructor() {
    this.glCanvas = document.getElementById('gl-canvas');
    this.overlayCanvas = document.getElementById('overlay-canvas');

    this.webgl = new WebGLEngine(this.glCanvas);
    this.overlay = new OverlayRenderer(this.overlayCanvas);
    this.audio = new CelestiaAudio();

    this.camera = { x: 0, y: 0, zoom: 1.0, shakeX: 0, shakeY: 0 };
    this.cameraTarget = { x: 0, y: 0, zoom: 1.0 };
    this.timeScale = 1.0;
    this._juiceTimeScale = 1.0; // smooth cinematic micro time-dilation on epic moments!
    this.paused = false;

    this.currentLevelIndex = 0;
    this.currentPresetIndex = 0;
    this._currentWorldConfig = SANDBOX_PRESETS[0];
    this.progress = this._loadProgress();
    this.settings = this._loadJSON(STORAGE_KEYS.SETTINGS, {
      theme: 'hypernova',
      psychedelia: 1.05,
      quality: 'ultra',
      flowPulse: true,
      harmonicFocus: true,
      stargazer: false, // short-preview challenge
      unlockAll: false, // live soft-gate override for Acts II & III
      reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false,
    });
    this.driftState = this._loadDriftState();
    this.dailyState = this._loadDailyState();
    this._dailyPracticeRun = null;

    // Adaptive quality step-down telemetry
    this._qualityLockedByUser = false;
    this._frameTimes = new Float32Array(30);
    this._frameTimes.fill(16.67);
    this._frameCursor = 0;
    this._frameWarmup = 20;
    this._slowFrameStreak = 0;

    // Apply persisted atmosphere settings
    this.webgl.setTheme(this.settings.theme, true);
    this.webgl.setPsychedelia(this.settings.psychedelia);
    this.webgl.reducedMotion = Boolean(this.settings.reducedMotion);
    this.webgl.setQuality(this.settings.quality || 'ultra');
    this.audio.flowPulseEnabled = this.settings.flowPulse !== false;
    this.audio.setHarmonicFocusEnabled(this.settings.harmonicFocus !== false);

    this.uiState = {
      titleOpen: true,
      cinemaMode: false,
      activeTool: 'select',
      selectedEntity: null,
      selectedKind: null,
      selectedId: null,
      hoveredId: null,
      aimingEmitterId: null,
      aimingAnywhere: false, // steering from empty space rather than from the handle itself
      aimPinned: false, // Angle & Velocity popover pinned open from the dock
      placementPreview: null,
      dragInvalidPreview: null,
      hidePrediction: false,
      hideAim: false,
      sheetOpen: false, // Constellation Map & Mode Sheet holds the simulation
      aimReadoutUntil: 0, // ms timestamp: keep θ / v visible after keyboard aiming
      stargazer: false,
      harmonicFocus: 0,
    };

    this._undoStack = [];
    this._redoStack = [];
    this._autoRewindTimer = null;
    this._victoryTimer = null;
    this._prediction = null;
    this._predictionDirty = true;
    this._harmonicFocusState = null;
    this._harmonicVisualLevel = 0;
    this._sculptActivity = 0;
    this._sculptVisibility = 0; // sculpt activity where focus visuals are allowed, else 0
    this._sculptHoldTimer = 0;
    this._focusCurrentlyAligned = new Set();
    this._focusSeededForWorld = false;
    this._focusLastStargazer = Boolean(this.settings.stargazer);
    this._accumulator = 0;
    this._lastFrameTime = performance.now();
    this._elapsed = 0;
    this._wakeTimer = 0;
    this._events = [];

    document.addEventListener('visibilitychange', () => {
      this._slowFrameStreak = 0;
      this._frameWarmup = 15;
      if (document.hidden) {
        this._sculptHoldTimer = 0;
        this._sculptActivity = 0;
        this._harmonicVisualLevel = 0;
        this.uiState.harmonicFocus = 0;
        this.audio.silenceHarmonicFocus();
      }
    });

    // Boot directly into the live Solstice Star cosmic mandala behind the title card!
    this.world = createWorldFromConfig(SANDBOX_PRESETS[0]);
    for (let i = 0; i < 380; i++) {
      stepWorld(this.world, PHYSICS.DT, null);
    }

    this.hud = new HudController(this);
    this.input = new InputController(this.overlayCanvas, this);

    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());
    this._checkSharedHash();

    // Expose clean API for automated QA & inspection
    window.__SOLSTICE__ = {
      app: this,
      levels: CAMPAIGN_LEVELS,
      presets: SANDBOX_PRESETS,
      generateDriftSector,
      getDailyDateKey,
      getDailyDriftSeed,
      generateDailySector,
      progression: {
        migrateProgressMap,
        evaluateFlightMedals,
        mergeSectorProgress,
        getActUnlockState,
        isSectorUnlocked,
      },
      physics: {
        createWorldFromConfig,
        resetFlight,
        launchFromEmitter,
        stepWorld,
        predictTrajectory,
        analyzeHarmonicFocus,
      },
    };

    requestAnimationFrame((now) => this._loop(now));
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      const { progress, migrated } = migrateProgressMap(parsed);
      if (migrated) {
        this._saveJSON(STORAGE_KEYS.PROGRESS, progress);
      }
      return progress;
    } catch {
      return {};
    }
  }

  _freshDailyRecord(dateKey = getDailyDateKey()) {
    return {
      date: dateKey,
      completed: false,
      stage: 0,
      stageShots: [],
      totalShots: 0,
      oneShotSolves: 0,
      motesCollected: 0,
      bestShots: null,
    };
  }

  _loadDailyState() {
    const today = getDailyDateKey();
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DAILY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.date === today) {
          return { ...this._freshDailyRecord(today), ...parsed };
        }
      }
    } catch {}
    return this._freshDailyRecord(today);
  }

  getTodayDailyState() {
    const today = getDailyDateKey();
    if (!this.dailyState || this.dailyState.date !== today) {
      this.dailyState = this._freshDailyRecord(today);
    }
    return this.dailyState;
  }

  getActUnlocks() {
    return getActUnlockState(this.progress, this.settings.unlockAll, CAMPAIGN_LEVELS);
  }

  isCampaignIndexUnlocked(index) {
    return isSectorUnlocked(index, this.progress, this.settings.unlockAll, CAMPAIGN_LEVELS);
  }

  _loadDriftState() {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEYS.DRIFT);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        return {
          streak: Math.max(0, Number(parsed?.streak) || 0),
          bestStreak: Math.max(0, Number(parsed?.bestStreak) || 0),
        };
      }
      // Migrate legacy v1 schema where `streak` was 1-based constellation index
      const rawV1 = localStorage.getItem(STORAGE_KEYS.DRIFT_V1);
      if (rawV1) {
        const legacy = JSON.parse(rawV1);
        const migrated = {
          streak: Math.max(0, (Number(legacy?.streak) || 1) - 1),
          bestStreak: Math.max(0, Number(legacy?.bestStreak) || 0),
        };
        this._saveJSON(STORAGE_KEYS.DRIFT, migrated);
        return migrated;
      }
    } catch {
      // Ignore storage errors
    }
    return { streak: 0, bestStreak: 0 };
  }

  _loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
    } catch {
      return { ...fallback };
    }
  }

  _saveJSON(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch {}
  }

  updateSettings(partial, options = {}) {
    Object.assign(this.settings, partial);
    if (partial.theme) this.webgl.setTheme(partial.theme);
    if (partial.psychedelia !== undefined) this.webgl.setPsychedelia(partial.psychedelia);
    if (partial.quality) {
      if (options.userLockedQuality) {
        this._qualityLockedByUser = true;
        this._slowFrameStreak = 0;
      }
      this.webgl.setQuality(partial.quality);
    }
    if (partial.flowPulse !== undefined) this.audio.flowPulseEnabled = Boolean(partial.flowPulse);
    if (partial.harmonicFocus !== undefined) {
      this.audio.setHarmonicFocusEnabled(partial.harmonicFocus !== false);
      if (partial.harmonicFocus === false) {
        this._sculptHoldTimer = 0;
        this._sculptActivity = 0;
      }
    }
    if (partial.reducedMotion !== undefined) this.webgl.reducedMotion = Boolean(partial.reducedMotion);
    this._saveJSON(STORAGE_KEYS.SETTINGS, this.settings);
    this.hud.syncAll();
    if (this.uiState.sheetOpen) {
      this.hud.renderMapSheet();
    }
  }

  _checkSharedHash() {
    const params = new URLSearchParams(window.location.search);
    const themeParam = params.get('theme');
    if (themeParam) this.webgl.setTheme(themeParam, true);

    const qa = params.get('qa');
    if (qa) {
      const [kind, idxStr] = qa.split(':');
      const idx = Number(idxStr) || 0;
      this.hud.dismissTitle();
      if (kind === 'level') this.loadCampaignLevel(idx, false, { bypassLock: true });
      else if (kind === 'preset') this.loadSandboxPreset(idx);
      else if (kind === 'drift') this.startCosmicDrift(Math.max(0, (idx || 1) - 1), false);
      else if (kind === 'daily') this.startDailyDrift(Math.max(0, idx), false);
      return;
    }

    const hash = window.location.hash || '';
    if (hash.startsWith('#level=')) {
      try {
        const cfg = decodeLevelCode(hash.slice(7));
        this.hud.dismissTitle();
        this.loadWorldConfig(cfg);
        this.hud.showToast(`Loaded shared sector: ${cfg.title}`);
      } catch {}
    }
  }

  _handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.webgl.resize(w, h);
    this.overlay.resize(w, h);
    this.fitCamera(true);
  }

  fitCamera(instant = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const radius = this.world?.viewRadius || 620;
    const zoomX = (w * 0.46) / radius;
    const zoomY = (h * 0.44) / (radius * 0.62);
    const targetZoom = Math.max(0.26, Math.min(1.35, Math.min(zoomX, zoomY)));
    this.cameraTarget.x = 0;
    this.cameraTarget.y = 0;
    this.cameraTarget.zoom = targetZoom;
    if (instant) {
      this.camera.x = 0;
      this.camera.y = 0;
      this.camera.zoom = targetZoom;
    }
  }

  /** Undo/Redo snapshot capturing player-edited bodies, mirrors & emitters */
  _captureSnapshot() {
    const w = this.world;
    return JSON.stringify({
      inventory: { ...w.inventory },
      placedNodes: w.placedNodes,
      emitters: w.emitters.map(e => ({ id: e.id, x: e.x, y: e.y, angle: e.angle, speed: e.speed, streamInterval: e.streamInterval })),
      bodies: w.bodies.map(b => ({ ...b, trail: [] })),
      mirrors: (w.mirrors || []).map(m => ({ ...m })),
      wormholes: w.wormholes.map(wh => ({ ...wh })),
      splitters: w.splitters.map(s => ({ ...s })),
      gates: w.gates.map(g => ({ ...g })),
      beacons: w.beacons.map(bc => ({ ...bc })),
    });
  }

  _restoreSnapshot(raw) {
    const snap = JSON.parse(raw);
    const w = this.world;
    w.inventory = { ...snap.inventory };
    w.placedNodes = snap.placedNodes;
    w.bodies = snap.bodies;
    w.mirrors = snap.mirrors || [];
    w.wormholes = snap.wormholes;
    w.splitters = snap.splitters;
    w.gates = snap.gates;
    w.beacons = snap.beacons;
    snap.emitters.forEach((se, idx) => {
      if (w.emitters[idx]) Object.assign(w.emitters[idx], se);
    });
    this._sculptHoldTimer = 0;
    this._focusSeededForWorld = false;
    // Emitters are restored in place, so an open Angle & Velocity popover survives undo / redo
    if (this.uiState.selectedKind !== 'emitter') this.selectEntity(null);
    this.onWorldEdited();
    this.hud.syncAll();
  }

  pushUndoSnapshot() {
    this._undoStack.push(this._captureSnapshot());
    if (this._undoStack.length > 40) this._undoStack.shift();
    this._redoStack.length = 0;
    this._lastUndoTag = null;
    this.hud.syncUndo();
  }

  /** One undo step per continuous gesture (slider drag, wheel burst, held arrow key) */
  pushCoalescedUndo(tag) {
    const now = performance.now();
    if (this._lastUndoTag !== tag || now - this._lastUndoAt > 700) this.pushUndoSnapshot();
    this._lastUndoTag = tag;
    this._lastUndoAt = now;
  }

  undo() {
    if (this._undoStack.length === 0) return;
    this._redoStack.push(this._captureSnapshot());
    const prev = this._undoStack.pop();
    this._lastUndoTag = null;
    this._restoreSnapshot(prev);
    this.audio.playUiTick(460);
    this.hud.showToast('Undo', 900);
  }

  redo() {
    if (this._redoStack.length === 0) return;
    this._undoStack.push(this._captureSnapshot());
    const next = this._redoStack.pop();
    this._restoreSnapshot(next);
    this.audio.playUiTick(640);
    this.hud.showToast('Redo', 900);
  }

  _cancelAutoRewind() {
    if (this._autoRewindTimer) {
      clearTimeout(this._autoRewindTimer);
      this._autoRewindTimer = null;
    }
  }

  _cancelVictoryTimer() {
    if (this._victoryTimer) {
      clearTimeout(this._victoryTimer);
      this._victoryTimer = null;
    }
  }

  _scheduleAutoRewind(targetWorld) {
    this._cancelAutoRewind();
    this._autoRewindTimer = setTimeout(() => {
      this._autoRewindTimer = null;
      if (this.world === targetWorld && this.world.status === 'failed' && !this.world.continuousFlow) {
        resetFlight(this.world, true);
        this._predictionDirty = true;
        this.hud.syncAll();
      }
    }, 500);
  }

  /** Run `fn` after `ms`, waiting for the Map & Mode Sheet to close if the player opened it */
  _afterSheet(fn, ms) {
    this._cancelVictoryTimer();
    this._victoryTimer = setTimeout(() => {
      this._victoryTimer = null;
      if (this.uiState.sheetOpen) this._afterSheet(fn, 200);
      else fn();
    }, ms);
  }

  _freshDriftSeed() {
    return ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
  }

  loadWorldConfig(config, withWarp = false) {
    this._cancelAutoRewind();
    this._cancelVictoryTimer();
    this.audio.cancelScheduledEvents();
    this._currentWorldConfig = config;
    this.world = createWorldFromConfig(config);
    if (config.daily) {
      this.world.daily = { ...config.daily };
    }
    this.paused = false;
    this._frameWarmup = 15;
    this._slowFrameStreak = 0;
    this._undoStack.length = 0;
    this._redoStack.length = 0;
    this.uiState.dragInvalidPreview = null;
    this.setActiveTool('select');
    this.selectEntity(null);
    this.webgl.clearParticles();
    this.overlay.clearEffects();
    this.audio.setScale(this.world.ambientScale || 'solstice');
    this.fitCamera(!withWarp);
    if (withWarp) {
      this.camera.zoom = this.cameraTarget.zoom * 0.65;
      this.webgl.triggerHyperspaceWarp(1.0);
      this.audio.playHyperspaceWarp();
    }
    this._predictionDirty = true;
    this._sculptHoldTimer = 0;
    this._sculptActivity = 0;
    this._harmonicVisualLevel = 0;
    this._harmonicFocusState = null;
    this._focusCurrentlyAligned.clear();
    this._focusSeededForWorld = false;
    this.hud.closeModals();
    this.hud.syncAll();
    this.hud.onWorldLoaded();
  }

  loadCampaignLevel(index, withWarp = false, options = {}) {
    const clamped = Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, index));
    if (!options.bypassLock && !this.isCampaignIndexUnlocked(clamped)) {
      const actNum = CAMPAIGN_LEVELS[clamped]?.act || 2;
      const info = this.getActUnlocks().acts[actNum];
      this.hud.showToast(`Locked · ${info.lockText} (${info.prevCleared}/${info.prevTotal} cleared)`, 2600);
      return false;
    }
    this.currentLevelIndex = clamped;
    this.loadWorldConfig(CAMPAIGN_LEVELS[clamped], withWarp);
    return true;
  }

  startCosmicDrift(completedStreak = null, withWarp = true, customSeed = null) {
    this._dailyPracticeRun = null;
    if (completedStreak !== null) {
      this.driftState.streak = Math.max(0, completedStreak);
      this._saveJSON(STORAGE_KEYS.DRIFT, this.driftState);
    }
    const sectorNum = (this.driftState.streak || 0) + 1;
    const seed = customSeed ?? this._freshDriftSeed();
    const cfg = generateDriftSector(sectorNum, seed);
    this.loadWorldConfig(cfg, withWarp);
    this.hud.showToast(`Cosmic Drift · Constellation #${sectorNum} (Streak ${this.driftState.streak || 0})`, 2200);
  }

  startDailyDrift(stageIndex = null, withWarp = true, practice = false, targetDate = new Date()) {
    const daily = this.getTodayDailyState();
    const dateKey = getDailyDateKey(targetDate);
    const isPractice = Boolean(practice || daily.completed);
    const stage = stageIndex !== null
      ? Math.max(0, Math.min(DAILY_STAGES - 1, stageIndex))
      : (isPractice ? 0 : Math.max(0, Math.min(DAILY_STAGES - 1, daily.stage || 0)));

    if (isPractice && stage === 0) {
      this._dailyPracticeRun = {
        date: dateKey,
        stageShots: [],
        totalShots: 0,
        oneShotSolves: 0,
        motesCollected: 0,
      };
    }

    const cfg = generateDailySector(dateKey, stage);
    cfg.daily.practice = isPractice;
    this.loadWorldConfig(cfg, withWarp);
    // Restore persisted shot count for an in-progress official daily stage so reload cannot farm 1-Shot Clean
    if (!isPractice && daily.date === dateKey && (daily.stage || 0) === stage && daily.currentStageShots > 0) {
      this.world.shotsFired = daily.currentStageShots;
      this.hud.syncAll();
    }
    this.hud.showToast(`Daily Constellation ${stage + 1}/${DAILY_STAGES} · ${dateKey} UTC`, 2300);
  }

  loadSandboxPreset(index) {
    const clamped = ((index % SANDBOX_PRESETS.length) + SANDBOX_PRESETS.length) % SANDBOX_PRESETS.length;
    this.currentPresetIndex = clamped;
    this.loadWorldConfig(SANDBOX_PRESETS[clamped]);
    if (this.world.emitters.some(e => e.streamInterval > 0)) {
      for (let i = 0; i < 320; i++) stepWorld(this.world, PHYSICS.DT, null);
    }
  }

  prevLevel() {
    if (this.world.mode === 'campaign') {
      if (this.currentLevelIndex > 0) {
        this.loadCampaignLevel(this.currentLevelIndex - 1);
      }
    }
  }

  nextLevel() {
    if (this.world.mode === 'campaign') {
      if (this.currentLevelIndex < CAMPAIGN_LEVELS.length - 1) {
        const nextIdx = this.currentLevelIndex + 1;
        if (!this.isCampaignIndexUnlocked(nextIdx)) {
          const actNum = CAMPAIGN_LEVELS[nextIdx]?.act || 2;
          const info = this.getActUnlocks().acts[actNum];
          this.hud.showToast(`Act ${actNum === 2 ? 'II' : 'III'} Locked · ${info.lockText} (${info.prevCleared}/${info.prevTotal} cleared)`, 2800);
          this.hud.openMapModal('campaign');
          return;
        }
        this.loadCampaignLevel(nextIdx, true);
      } else if (this.world.status === 'won') {
        this.startCosmicDrift(0, true);
        this.hud.showToast('All 18 Solstice Sectors Awakened! Entering Endless Cosmic Drift ✦', 3600);
      }
    } else if (this.world.mode === 'drift') {
      if (this.world.daily) {
        if (this.world.status === 'won' && this.world.daily.stageIndex < DAILY_STAGES - 1) {
          this.startDailyDrift(
            this.world.daily.stageIndex + 1,
            true,
            Boolean(this.world.daily.practice),
            this.world.daily.dateKey
          );
        } else {
          this.startCosmicDrift(null, true);
        }
        return;
      }
      if (this.world.status !== 'won') {
        // Skipping an uncompleted Drift sector resets current streak (preserving bestStreak)
        this.driftState.streak = 0;
        this._saveJSON(STORAGE_KEYS.DRIFT, this.driftState);
        const cfg = generateDriftSector(1, this._freshDriftSeed());
        this.loadWorldConfig(cfg, true);
        this.hud.showToast('Skipped · Drift streak reset to 0 · Fresh Constellation', 2200);
      } else {
        // Completed sector already incremented streak in sector_complete
        this.startCosmicDrift(null, true);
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
    if (!entity || kind !== 'emitter') this.uiState.aimPinned = false;
    this.hud.syncInspector();
  }

  /** Dock toggle: pin the primary emitter's Angle & Velocity popover open, or put it away */
  toggleAimTune() {
    const em = this.world.emitters[0];
    if (!em || this.world.mode === 'sandbox') return;
    if (this.uiState.selectedEntity === em) {
      this.selectEntity(null);
      return;
    }
    this.uiState.aimPinned = true;
    this.selectEntity(em, 'emitter');
  }

  canDeleteEntity(entity, kind) {
    return canDeleteWorldEntity(this.world, entity, kind);
  }

  deleteEntity(entity, kind) {
    if (!this.canDeleteEntity(entity, kind)) return false;
    const w = this.world;
    if (kind === 'body') {
      const idx = w.bodies.indexOf(entity);
      if (idx !== -1) {
        w.bodies.splice(idx, 1);
        if ((w.mode === 'campaign' || w.mode === 'drift') && entity.playerPlaced) {
          if (entity.type === 'well') w.inventory.well = (w.inventory.well || 0) + 1;
          if (entity.type === 'repulsor') w.inventory.repulsor = (w.inventory.repulsor || 0) + 1;
          w.placedNodes = Math.max(0, w.placedNodes - 1);
        }
      }
    } else if (kind === 'mirror') {
      w.mirrors = (w.mirrors || []).filter(x => x.id !== entity.id);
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

    // Deleting some other node leaves an open Angle & Velocity popover alone
    if (this.uiState.selectedKind !== 'emitter' || kind === 'emitter') this.selectEntity(null);
    this.audio.playUiTick(360);
    this.onWorldEdited();
    this.hud.syncAll();
    return true;
  }

  /** Mark active player aiming/sculpting to swell the Harmonic Focus additive chord envelope */
  _noteSculptActivity() {
    this.audio.unlock();
    if (
      this.uiState.titleOpen ||
      this.uiState.sheetOpen ||
      this.settings.harmonicFocus === false ||
      this.world?.status !== 'ready'
    ) {
      return;
    }
    this._sculptHoldTimer = 0.65;
  }

  onWorldEdited() {
    this._cancelAutoRewind();
    this.world.nearMissMarker = null;
    if ((this.world.mode === 'campaign' || this.world.mode === 'drift') &&
        !this.world.continuousFlow &&
        (this.world.status === 'flying' || this.world.status === 'failed')) {
      resetFlight(this.world, true);
    }
    this._predictionDirty = true;
    this.hud.syncLiveStats();
  }

  triggerLaunch() {
    this._cancelAutoRewind();
    this._cancelVictoryTimer();
    this._sculptHoldTimer = 0;
    this._sculptActivity = 0;
    this.audio.unlock();
    this.audio.cancelScheduledEvents();
    this.hud.hideHint(); // coach-marks bow out at launch
    const w = this.world;
    w.nearMissMarker = null;
    if (w.mode === 'campaign' || w.mode === 'drift') {
      if (this.uiState.selectedKind === 'emitter') this.selectEntity(null);
      if (w.status === 'won') {
        w.shotsFired = 0;
        resetFlight(w, false);
        this.hud.closeModals();
      } else if (w.status === 'flying' || w.status === 'failed') {
        resetFlight(w, true);
        this.hud.closeModals();
      }
    }
    this.paused = false;
    this._events.length = 0;
    w.emitters.forEach((em, idx) => {
      launchFromEmitter(w, em, this._events, idx === 0);
    });
    // Persist official daily stage shot count so page refresh cannot reset shots for 1-Shot Clean
    if (w.daily && !w.daily.practice) {
      const daily = this.getTodayDailyState();
      if (daily.date === w.daily.dateKey && (daily.stage || 0) === w.daily.stageIndex && !daily.completed) {
        daily.currentStageShots = Math.max(daily.currentStageShots || 0, w.shotsFired || 0);
        this._saveJSON(STORAGE_KEYS.DAILY, daily);
      }
    }
    this._processEvents(this._events);
    this.hud.syncAll();
  }

  resetCurrentFlight() {
    this._cancelAutoRewind();
    this._cancelVictoryTimer();
    this.audio.cancelScheduledEvents();
    resetFlight(this.world, true);
    this.webgl.clearParticles();
    this._predictionDirty = true;
    this._sculptHoldTimer = 0;
    this._focusCurrentlyAligned.clear();
    this._focusSeededForWorld = false;
    this.hud.closeModals();
    this.hud.syncAll();
  }

  /** Replay sector from a fresh attempt (cleanly resets shotsFired = 0 in Campaign / Practice) */
  replayCurrentSector() {
    this._cancelAutoRewind();
    this._cancelVictoryTimer();
    this.audio.cancelScheduledEvents();

    // Official Daily runs cannot zero shots mid-journey or re-credit stages inside the glide window
    if (this.world?.daily && !this.world.daily.practice) {
      if (this.world.status === 'won' && this.world.daily.stageIndex === DAILY_STAGES - 1) {
        this.startDailyDrift(0, false, true, this.world.daily.dateKey);
      } else {
        this.resetCurrentFlight();
      }
      return;
    }

    if (this.world?.daily && this.world.status === 'won' && this.world.daily.stageIndex === DAILY_STAGES - 1) {
      this.startDailyDrift(0, false, true, this.world.daily.dateKey);
      return;
    }

    // Preserve driftCredited so replaying a won Endless Drift sector cannot farm streak
    const wasDriftCredited = Boolean(this.world?.mode === 'drift' && this.world?.driftCredited);
    if (this.world) {
      this.world.shotsFired = 0;
    }
    if (this._currentWorldConfig) {
      this.loadWorldConfig(this._currentWorldConfig, false);
      if (wasDriftCredited) this.world.driftCredited = true;
    } else {
      resetFlight(this.world, false);
      this.world.shotsFired = 0;
      if (wasDriftCredited) this.world.driftCredited = true;
      this._predictionDirty = true;
      this.hud.closeModals();
      this.hud.syncAll();
    }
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

  toggleCinemaMode() {
    this.uiState.cinemaMode = !this.uiState.cinemaMode;
    this.hud.syncCinemaMode();
    if (!this.uiState.cinemaMode) {
      this.hud.showToast('Observatory HUD Restored', 1200);
    }
  }

  toggleContinuousFlow() {
    if (this.world.mode === 'sandbox') return;
    this._cancelAutoRewind();
    this.world.continuousFlow = !this.world.continuousFlow;
    if (this.world.continuousFlow) {
      this.audio.unlock();
      this.hud.showToast('Live Flow Stream ON — sculpt spacetime in real time! (L)', 2400);
    } else {
      this.resetCurrentFlight();
      this.hud.showToast('Live Flow Stream OFF', 1400);
    }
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
    const show = this.webgl.gridOpacity <= 0.1;
    this.webgl.gridOpacity = show ? AMBIENT_GRID.grid : 0.0;
    this.webgl.contourOpacity = show ? AMBIENT_GRID.contour : 0.0;
    this.hud.syncAll();
  }

  toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.muted);
    this.hud.syncAll();
  }

  capturePostcard() {
    // Synchronous WebGL render right before drawImage (preserveDrawingBuffer is false for GPU performance)
    this.webgl.render(this.world, this.camera, this._elapsed);

    const out = document.createElement('canvas');
    out.width = this.glCanvas.width;
    out.height = this.glCanvas.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(this.glCanvas, 0, 0);
    ctx.drawImage(this.overlayCanvas, 0, 0, out.width, out.height);

    ctx.save();
    ctx.font = `600 ${Math.round(14 * this.webgl.dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = 'rgba(255, 227, 148, 0.78)';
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

  _triggerJuiceDip(factor = 0.42) {
    if (this.webgl.reducedMotion) return;
    this._juiceTimeScale = Math.min(this._juiceTimeScale, factor);
  }

  _processEvents(events) {
    const isAutoStream =
      this.world.mode === 'sandbox'
        ? this.world.emitters.some(e => (e.streamInterval || 0) > 0)
        : Boolean(this.world.continuousFlow);

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const pan = this._worldPan(ev.x ?? 0);

      switch (ev.type) {
        case 'launch': {
          const sn = (ev.speed - PHYSICS.MIN_LAUNCH_SPEED) / (PHYSICS.MAX_LAUNCH_SPEED - PHYSICS.MIN_LAUNCH_SPEED);
          this.audio.playLaunch(sn, pan);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.60, [1.0, 0.86, 0.48]);
          this.webgl.spawnParticles(ev.x, ev.y, 24, {
            angle: Math.atan2(ev.vy, ev.vx),
            spread: 0.72,
            speedMin: 40,
            speedMax: 165,
            lifeMin: 0.28,
            lifeMax: 0.62,
            sizeMin: 3,
            sizeMax: 8,
            color: [1.0, 0.88, 0.56],
          });
          this.overlay.addRing(ev.x, ev.y, 48, '#ffe394', 0.40, 1.7);
          break;
        }
        case 'periapsis': {
          const sn = Math.min(1, Math.max(0, (ev.speed - 160) / 340));
          const isAnti = ev.body.mass < 0;
          this.audio.playPeriapsis(ev.body.noteOffset || 0, sn, isAnti, pan, ev.combo || 1);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.52, isAnti ? [0.18, 1.0, 0.80] : [1.0, 0.84, 0.42]);
          this.webgl.spawnParticles(ev.x, ev.y, 18, {
            speedMin: 30,
            speedMax: 135,
            lifeMin: 0.32,
            lifeMax: 0.75,
            sizeMin: 3,
            sizeMax: 9,
            color: isAnti ? [0.22, 0.98, 0.80] : [1.0, 0.84, 0.45],
          });
          break;
        }
        case 'mirror': {
          this.audio.playMirrorBounce(ev.mirror.noteIndex || 3, pan, ev.combo || 1);
          if (!isAutoStream) this.webgl.triggerPulse(0.003, 0);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.82, [0.95, 0.52, 1.0]);
          this.webgl.spawnParticles(ev.x, ev.y, 34, {
            speedMin: 55,
            speedMax: 210,
            lifeMin: 0.35,
            lifeMax: 0.9,
            sizeMin: 4,
            sizeMax: 10,
            color: [0.96, 0.64, 1.0],
          });
          this.overlay.addRing(ev.x, ev.y, 78, '#f5a8ff', 0.52, 2.0);
          this.overlay.addCallout(ev.x, ev.y, 'PHASE REFLECT ✧', '#f5b8ff');
          break;
        }
        case 'photon_skim': {
          this.audio.playPhotonSkim(pan);
          if (!isAutoStream) {
            this._triggerJuiceDip(0.55);
            this.webgl.triggerPulse(0.007, 4.8);
          }
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 1.05, [1.0, 0.72, 0.28]);
          this.webgl.spawnParticles(ev.x, ev.y, 50, {
            speedMin: 65,
            speedMax: 260,
            lifeMin: 0.42,
            lifeMax: 1.0,
            sizeMin: 4,
            sizeMax: 11,
            color: [1.0, 0.78, 0.35],
          });
          this.overlay.addRing(ev.x, ev.y, 96, '#ffb85c', 0.58, 2.3);
          this.overlay.addCallout(ev.x, ev.y, 'PHOTON BOOST +6%', '#ffd17a');
          break;
        }
        case 'gate': {
          this.audio.playGate(ev.gate.noteIndex, pan, ev.combo || 1);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.78, [0.32, 0.98, 0.82]);
          this.overlay.addRing(ev.x, ev.y, 88, '#62f5d1', 0.65, 2.1);
          this.webgl.spawnParticles(ev.x, ev.y, 30, {
            speedMin: 35,
            speedMax: 160,
            lifeMin: 0.35,
            lifeMax: 0.90,
            color: [0.38, 0.98, 0.84],
          });
          break;
        }
        case 'mote': {
          this.audio.playMote(ev.count, pan, ev.combo || 1);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.55, [0.42, 0.94, 1.0]);
          this.overlay.addRing(ev.x, ev.y, 62, '#6ceaff', 0.50, 1.9);
          this.webgl.spawnParticles(ev.x, ev.y, 28, {
            speedMin: 32,
            speedMax: 135,
            lifeMin: 0.38,
            lifeMax: 0.92,
            color: [0.46, 0.95, 1.0],
          });
          break;
        }
        case 'wormhole': {
          this.audio.playWormhole(pan);
          const wc = WORMHOLE_COLORS[ev.from.colorIndex % WORMHOLE_COLORS.length];
          this.webgl.addSpacetimeRipple(ev.entryX, ev.entryY, 0.85, wc.rgb);
          this.webgl.addSpacetimeRipple(ev.exitX, ev.exitY, 1.0, wc.rgb);
          this.overlay.addRing(ev.entryX, ev.entryY, 80, wc.hex, 0.55, 2.2);
          this.overlay.addRing(ev.exitX, ev.exitY, 98, wc.hex, 0.68, 2.4);
          this.webgl.spawnParticles(ev.entryX, ev.entryY, 30, { speedMin: 40, speedMax: 160, color: wc.rgb });
          this.webgl.spawnParticles(ev.exitX, ev.exitY, 40, { speedMin: 55, speedMax: 210, color: wc.rgb });
          if (!isAutoStream) this.webgl.triggerPulse(0.004, 0);
          break;
        }
        case 'split': {
          this.audio.playSplit(pan);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.92, [0.76, 0.92, 1.0]);
          this.overlay.addRing(ev.x, ev.y, 92, '#b8ecff', 0.58, 2.1);
          this.webgl.spawnParticles(ev.x, ev.y, 38, {
            speedMin: 55,
            speedMax: 210,
            color: [0.80, 0.94, 1.0],
          });
          this.overlay.addCallout(ev.x, ev.y, `PRISM ×${ev.count}`, '#bfe9ff');
          break;
        }
        case 'beacon_ignite': {
          const litCount = this.world.beacons.filter(b => b.ignited).length;
          this.audio.playBeaconIgnite(litCount - 1, pan);
          this._triggerJuiceDip(0.40);
          this.webgl.triggerPulse(0.012, 5.8);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 1.35, [1.0, 0.88, 0.44]);
          this.overlay.addRing(ev.x, ev.y, 185, '#ffe394', 1.05, 3.0);
          this.overlay.addRing(ev.x, ev.y, 118, '#38f5c7', 0.78, 2.0);
          this.webgl.spawnParticles(ev.x, ev.y, 95, {
            speedMin: 50,
            speedMax: 280,
            lifeMin: 0.6,
            lifeMax: 1.6,
            sizeMin: 4,
            sizeMax: 13,
            color: [1.0, 0.88, 0.48],
          });
          this.overlay.addCallout(ev.x, ev.y, 'BEACON IGNITED ✦', '#ffe394', 1.6);
          break;
        }
        case 'event_horizon': {
          this.audio.playEventHorizon(pan);
          if (!isAutoStream) this.webgl.triggerPulse(0.006, 0);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.95, [1.0, 0.36, 0.16]);
          this.overlay.addRing(ev.x, ev.y, 72, '#ff7b3b', 0.58, 2.3);
          this.webgl.spawnParticles(ev.x, ev.y, 44, {
            speedMin: 20,
            speedMax: 130,
            color: [1.0, 0.45, 0.20],
          });
          this.overlay.addCallout(ev.x, ev.y, 'EVENT HORIZON', '#ff8c66');
          break;
        }
        case 'impact': {
          this.audio.playImpact(pan);
          if (!isAutoStream) this.webgl.triggerPulse(0.003, 0);
          this.webgl.addSpacetimeRipple(ev.x, ev.y, 0.48, [1.0, 0.65, 0.32]);
          this.overlay.addRing(ev.x, ev.y, 56, '#ffad66', 0.48, 1.9);
          this.webgl.spawnParticles(ev.x, ev.y, 32, {
            speedMin: 35,
            speedMax: 175,
            color: [1.0, 0.68, 0.36],
          });
          break;
        }
        case 'escaped': {
          const cx = Math.max(-560, Math.min(560, ev.x));
          const cy = Math.max(-340, Math.min(340, ev.y));
          this.overlay.addRing(cx, cy, 52, '#78c8ff', 0.48, 1.5);
          this.webgl.addSpacetimeRipple(cx, cy, 0.36, [0.42, 0.78, 1.0]);
          break;
        }
        case 'sector_complete': {
          this.audio.playSectorComplete();
          const w = this.world;

          // Transcendent clear sequence: expanding golden-cyan constellation shockwave + gentle zoom pull-back
          let cx = 0;
          let cy = 0;
          if (w.beacons.length > 0) {
            for (const bc of w.beacons) {
              cx += bc.x;
              cy += bc.y;
            }
            cx /= w.beacons.length;
            cy /= w.beacons.length;
          }
          this._triggerJuiceDip(0.45);
          this.webgl.triggerPulse(0.011, 4.4);
          this.webgl.addSpacetimeRipple(cx, cy, 1.45, [1.0, 0.88, 0.46]);
          this.webgl.addSpacetimeRipple(cx, cy, 1.05, [0.22, 0.96, 0.80]);
          this.overlay.addConstellationShockwave(cx, cy, 430);
          this.cameraTarget.zoom = Math.max(0.24, this.cameraTarget.zoom * 0.96);

          const flight = evaluateFlightMedals(w, this.settings);

          if (w.mode === 'campaign') {
            const merged = mergeSectorProgress(this.progress[w.id], flight);
            this.progress[w.id] = merged.record;
            this._saveJSON(STORAGE_KEYS.PROGRESS, this.progress);
            this.hud.syncAll();

            this._afterSheet(() => {
              if (this.world === w && w.status === 'won') {
                this.hud.showVictory(w, merged);
              }
            }, 450);
          } else if (w.mode === 'drift' && w.daily) {
            if (!w.driftCredited) {
              w.driftCredited = true;
              const summary = this._recordDailyStageClear(w, flight);
              if (w.daily.stageIndex < DAILY_STAGES - 1) {
                const shotLabel = flight.shots === 1 ? '1-Shot Clean!' : `${flight.shots} shots`;
                this.hud.showToast(
                  `✦ Daily ${w.daily.stageIndex + 1}/${DAILY_STAGES} Ignited (${shotLabel}) · Warping to ${w.daily.stageIndex + 2}/${DAILY_STAGES}...`,
                  2100
                );
                this._afterSheet(() => {
                  if (this.world === w && w.status === 'won') {
                    this.startDailyDrift(w.daily.stageIndex + 1, true, Boolean(w.daily.practice), w.daily.dateKey);
                  }
                }, 1250);
              } else {
                this.hud.syncAll();
                this._afterSheet(() => {
                  if (this.world === w && w.status === 'won') {
                    this.hud.showDailyVictory(w, summary);
                  }
                }, 450);
              }
            }
          } else if (w.mode === 'drift') {
            // Seamless hypnotic Cosmic Drift hyperspace auto-glide!
            // Guard per-world so resetting inside the auto-advance window cannot farm streak.
            if (!w.driftCredited) {
              w.driftCredited = true;
              const completedStreak = (this.driftState.streak || 0) + 1;
              this.driftState.streak = completedStreak;
              if (completedStreak > (this.driftState.bestStreak || 0)) {
                this.driftState.bestStreak = completedStreak;
              }
              this._saveJSON(STORAGE_KEYS.DRIFT, this.driftState);
              const tag = flight.resonance
                ? 'Resonance Clear'
                : (flight.stardust ? 'All Stardust' : 'Beacon Lit');
              this.hud.showToast(`✦ Constellation #${completedStreak} Awakened · ${tag} · Gliding deeper...`, 2000);
            }
            this._afterSheet(() => {
              if (this.world === w && w.status === 'won') {
                this.startCosmicDrift(null, true);
              }
            }, 1450);
          }
          break;
        }
        case 'flight_ended': {
          const miss = ev.closestApproach;
          this.audio.playFlightFailed(this._worldPan(miss?.x ?? 0));
          const missHint = (miss && miss.minDist <= PHYSICS.NEAR_MISS_MAX_DIST)
            ? ` · Missed by ${Math.max(1, Math.round(miss.minDist))} u`
            : '';
          this.hud.showToast(`${ev.reason || 'Signal lost — adjust aim or press Space to relaunch'}${missHint}`, 2600);
          if (this.world.mode === 'campaign' || this.world.mode === 'drift') {
            this._scheduleAutoRewind(this.world);
          }
          break;
        }
      }
    }
  }

  _recordDailyStageClear(world, flight) {
    const dateKey = world.daily.dateKey;
    const stageIdx = world.daily.stageIndex;
    const daily = this.getTodayDailyState();
    // Guard against UTC midnight rollover leaking yesterday's clear into today's record
    const isStaleDate = daily.date !== dateKey;
    const isPractice = Boolean(world.daily.practice) || isStaleDate;

    if (isPractice) {
      const run = (this._dailyPracticeRun && this._dailyPracticeRun.date === dateKey)
        ? this._dailyPracticeRun
        : {
            date: dateKey,
            stageShots: [],
            stageMotes: [],
            totalShots: 0,
            oneShotSolves: 0,
            motesCollected: 0,
          };
      run.stageMotes = Array.isArray(run.stageMotes) ? run.stageMotes : [];
      run.stageShots[stageIdx] = flight.shots;
      run.stageMotes[stageIdx] = flight.collectedMotes;
      run.totalShots = run.stageShots.reduce((a, b) => a + (b || 0), 0);
      run.oneShotSolves = run.stageShots.filter(s => s === 1).length;
      run.motesCollected = run.stageMotes.reduce((a, b) => a + (b || 0), 0);
      this._dailyPracticeRun = run;

      let isNewBestShots = false;
      if (stageIdx === DAILY_STAGES - 1 && !isStaleDate) {
        const prevBest = daily.bestShots ?? daily.totalShots;
        if (prevBest && run.totalShots < prevBest) {
          daily.bestShots = run.totalShots;
          daily.oneShotSolves = Math.max(daily.oneShotSolves || 0, run.oneShotSolves);
          daily.motesCollected = Math.max(daily.motesCollected || 0, run.motesCollected);
          this._saveJSON(STORAGE_KEYS.DAILY, daily);
          isNewBestShots = true;
        }
      }
      return { ...run, isNewBestShots };
    }

    daily.stageShots = Array.isArray(daily.stageShots) ? daily.stageShots : [];
    daily.stageMotes = Array.isArray(daily.stageMotes) ? daily.stageMotes : [];
    // Idempotency guard: never re-record an already-cleared official stage or regress progress
    if (daily.stageShots[stageIdx] != null || stageIdx < (daily.stage || 0)) {
      return { ...daily, isNewBestShots: false };
    }

    daily.stageShots[stageIdx] = flight.shots;
    daily.stageMotes[stageIdx] = flight.collectedMotes;
    daily.totalShots = daily.stageShots.reduce((a, b) => a + (b || 0), 0);
    daily.oneShotSolves = daily.stageShots.filter(s => s === 1).length;
    daily.motesCollected = daily.stageMotes.reduce((a, b) => a + (b || 0), 0);
    daily.stage = Math.max(daily.stage || 0, stageIdx + 1);
    daily.currentStageShots = 0;
    if (stageIdx >= DAILY_STAGES - 1) {
      daily.completed = true;
      daily.bestShots = daily.bestShots == null
        ? daily.totalShots
        : Math.min(daily.bestShots, daily.totalShots);
    }
    this._saveJSON(STORAGE_KEYS.DAILY, daily);
    return { ...daily, isNewBestShots: false };
  }

  _updateAdaptiveQuality(rawFrameMs) {
    if (document.hidden || this.paused || this.uiState.sheetOpen || this.uiState.titleOpen) return;
    if (this._frameWarmup > 0) {
      this._frameWarmup--;
      return;
    }
    const clampedMs = Math.min(120, Math.max(1, rawFrameMs));
    this._frameTimes[this._frameCursor] = clampedMs;
    this._frameCursor = (this._frameCursor + 1) % this._frameTimes.length;

    if (this._qualityLockedByUser) return;
    const curQ = this.settings.quality || 'ultra';
    if (curQ !== 'ultra' && curQ !== 'high') return;

    let sum = 0;
    for (let i = 0; i < this._frameTimes.length; i++) sum += this._frameTimes[i];
    const avgMs = sum / this._frameTimes.length;

    if (avgMs > 24.0) {
      this._slowFrameStreak += 1;
      if (this._slowFrameStreak >= 90) {
        const nextTier = curQ === 'ultra' ? 'high' : 'balanced';
        this._slowFrameStreak = 0;
        this._frameTimes.fill(16.67);
        this._frameWarmup = 20;
        this.settings.quality = nextTier;
        this.webgl.setQuality(nextTier);
        this.hud.syncAll();
        const label = nextTier === 'high' ? 'High (1.5×)' : 'Balanced (1×)';
        this.hud.showToast(`Render quality stepped to ${label} for smooth 60 FPS`, 2400);
      }
    } else {
      this._slowFrameStreak = 0;
    }
  }

  _loop(now) {
    const rawFrameMs = now - this._lastFrameTime;
    const rawDt = Math.min(0.05, Math.max(0, rawFrameMs) / 1000);
    this._lastFrameTime = now;
    this._elapsed += rawDt;
    this._updateAdaptiveQuality(rawFrameMs);

    // Smooth camera interpolation (silky Fit, Drift transitions & pan/zoom)
    const camLerp = Math.min(1, rawDt * 7.5);
    this.camera.x += (this.cameraTarget.x - this.camera.x) * camLerp;
    this.camera.y += (this.cameraTarget.y - this.camera.y) * camLerp;
    this.camera.zoom += (this.cameraTarget.zoom - this.camera.zoom) * camLerp;

    // Smooth recovery from cinematic micro time-dilation
    this._juiceTimeScale += (1.0 - this._juiceTimeScale) * Math.min(1, rawDt * 6.5);

    // Fixed-timestep physics integration
    if (!this.paused && !this.uiState.sheetOpen) {
      const scaledDt = rawDt * this.timeScale * this._juiceTimeScale;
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

    // Subtle psychedelic stardust wake shedding along active light-probes!
    this._wakeTimer += rawDt;
    if (this._wakeTimer >= 0.032) {
      this._wakeTimer = 0;
      let maxSpeed = 0;
      let antiSum = 0;
      let aliveCount = 0;
      for (const p of this.world.probes) {
        if (!p.alive) continue;
        aliveCount++;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > maxSpeed) maxSpeed = spd;
        const lastPt = p.trail[p.trail.length - 1];
        const anti = lastPt?.antigrav || 0;
        antiSum += anti;
        if (Math.random() < 0.72) {
          this.webgl.spawnParticles(p.x, p.y, 1, {
            speedMin: 6,
            speedMax: 32,
            lifeMin: 0.28,
            lifeMax: 0.65,
            sizeMin: 2.2,
            sizeMax: 5.5,
            drag: 0.94,
            color: anti > 0.35 ? [0.22, 1.0, 0.82] : [1.0, 0.86, 0.48],
          });
        }
      }
      const speedNorm = Math.min(1, Math.max(0, (maxSpeed - 150) / 360));
      const avgAnti = aliveCount > 0 ? antiSum / aliveCount : 0;
      this.audio.updateFlightState(speedNorm, avgAnti, this.world.flowEnergy || 0, aliveCount);
    }

    // Recompute live predictive trajectory when world edited or when live orbiting / streaming
    const shouldShowPred = !this.uiState.titleOpen &&
      (this.world.mode !== 'sandbox'
        ? (this.world.status === 'ready' || Boolean(this.world.continuousFlow))
        : this.world.emitters.some(e => e.streamInterval === 0));

    this.uiState.hidePrediction = !shouldShowPred;
    this.uiState.stargazer = Boolean(this.settings.stargazer);
    this.uiState.hideAim = this.uiState.titleOpen || (this.world.mode !== 'sandbox' && this.world.status === 'flying' && !this.world.continuousFlow);

    // Skip redundant per-frame predictTrajectory in static Sandbox sessions (no dynamic bodies / pulsars / live stream)
    const hasTimeVaryingField = this.world.bodies.some(
      b => b.dynamic || b.type === BODY_TYPES.PULSAR
    );
    const needsContinuousPred =
      Boolean(this.world.continuousFlow) ||
      ((this.world.liveOrbit || this.world.mode === 'sandbox') && hasTimeVaryingField);

    let predictionUpdated = false;
    if (shouldShowPred && (this._predictionDirty || needsContinuousPred)) {
      // `track` keeps the lead probe's full path (its on-screen trail drops the oldest samples)
      this._prediction = predictTrajectory(this.world, PHYSICS.PREDICT_STEPS, { track: true });
      this._predictionDirty = false;
      predictionUpdated = true;
    }

    const stargazerChanged = this._focusLastStargazer !== this.uiState.stargazer;
    if (stargazerChanged) {
      this._focusLastStargazer = this.uiState.stargazer;
      this._focusCurrentlyAligned.clear();
      this._focusSeededForWorld = false;
    }

    if (shouldShowPred && this._prediction && (predictionUpdated || stargazerChanged || !this._harmonicFocusState)) {
      this._harmonicFocusState = analyzeHarmonicFocus(this.world, this._prediction, {
        stargazer: this.uiState.stargazer,
      });
    } else if (!shouldShowPred) {
      this._harmonicFocusState = null;
    }

    this._updateHarmonicFocusFrame(rawDt);

    // Read real-time Web Audio FFT bands & drive WebGL2 synesthesia!
    const audioMetrics = this.audio.getAudioMetrics(this._elapsed);
    this.webgl.updateParticles(rawDt, audioMetrics, this.world.flowEnergy || 0);
    this.overlay.update(rawDt);

    // Compute per-frame camera shake once and share identically across WebGL2 & 2D Overlay
    const shakeAmt = this.webgl.shake;
    this.camera.shakeX = shakeAmt > 0.05 ? (Math.random() - 0.5) * shakeAmt : 0;
    this.camera.shakeY = shakeAmt > 0.05 ? (Math.random() - 0.5) * shakeAmt : 0;

    // Subtle flight-focus HUD dimming & live Flow meter pulse
    this.hud.updateFrame(this.world, audioMetrics);
    this.hud.updateChordMeter(this._harmonicFocusState, this._sculptVisibility, rawDt);

    // Render WebGL2 HDR multi-pass cosmos + Retina 2D Telemetry Overlay
    this.webgl.render(this.world, this.camera, this._elapsed);
    this.overlay.render(
      this.world,
      this.camera,
      this._prediction,
      this.uiState,
      this._elapsed,
      this._harmonicVisualLevel,
      this._harmonicFocusState,
      this._sculptVisibility
    );

    requestAnimationFrame((t) => this._loop(t));
  }

  /** Soft ring on a mote, gate or mirror as its note joins the chord */
  _addLockRing(target, color) {
    if (this.uiState.cinemaMode) return;
    // One live ring per target, so wobbling across the threshold never stacks them up
    const { rings } = this.overlay;
    if (rings.some(r => r.x === target.x && r.y === target.y && r.maxRadius === LOCK_RING_RADIUS)) return;
    this.overlay.addRing(target.x, target.y, LOCK_RING_RADIUS, color, 0.7, 1.4);
  }

  /**
   * Drive the active-sculpting Harmonic Focus chord envelope, crossing wind-chimes,
   * and continuous visual resonance halo without any binary win spoilers.
   */
  _updateHarmonicFocusFrame(rawDt) {
    const w = this.world;
    const focus = this._harmonicFocusState;
    const hasTargets =
      (w.motes && w.motes.length > 0) ||
      (w.beacons && w.beacons.length > 0) ||
      (w.gates && w.gates.some(g => g.required)) ||
      (w.mirrors && w.mirrors.some(m => m.required));

    const focusAllowed =
      !this.uiState.titleOpen &&
      !this.uiState.sheetOpen &&
      this.settings.harmonicFocus !== false &&
      w.status === 'ready' &&
      hasTargets &&
      Boolean(focus);
    const audioAllowed = focusAllowed && !this.audio.muted;

    // Keep the chord gently sustained while holding a stationary aim / node / mass drag
    const holdingDrag =
      this.uiState.aimingEmitterId != null ||
      this.uiState.massDragId != null ||
      Boolean(this.input?.dragTarget);
    if (focusAllowed && holdingDrag) {
      this._sculptHoldTimer = Math.max(this._sculptHoldTimer, 0.65);
    }

    if (focus) {
      if (!this._focusSeededForWorld) {
        this._focusCurrentlyAligned.clear();
        for (const id of focus.alignedIds) {
          this._focusCurrentlyAligned.add(id);
        }
        this._focusSeededForWorld = true;
      } else {
        // Sight and sound share one crossing guard; muting only silences the chime
        const activelySculpting = focusAllowed && this._sculptHoldTimer > 0;
        let alignedMoteOrdinal = 0;
        for (let i = 0; i < focus.moteProximities.length; i++) {
          const mp = focus.moteProximities[i];
          if (mp.aligned) {
            if (!this._focusCurrentlyAligned.has(mp.id)) {
              this._focusCurrentlyAligned.add(mp.id);
              if (activelySculpting) {
                const slot = Math.min(2, alignedMoteOrdinal);
                this.audio.playHarmonicLockBloom(slot, this._worldPan(mp.x ?? 0), mp.id);
                this._addLockRing(mp, '#a8f0ff');
              }
            }
            alignedMoteOrdinal += 1;
          } else if (mp.level < 0.74) {
            this._focusCurrentlyAligned.delete(mp.id);
          }
        }
        for (let i = 0; i < focus.mechanicProximities.length; i++) {
          const gp = focus.mechanicProximities[i];
          if (gp.aligned) {
            if (!this._focusCurrentlyAligned.has(gp.id)) {
              this._focusCurrentlyAligned.add(gp.id);
              if (activelySculpting) {
                this.audio.playHarmonicLockBloom(3, this._worldPan(gp.x ?? 0), gp.id);
                this._addLockRing(gp, gp.kind === 'mirror' ? '#ffd9a0' : '#ffe9b8');
              }
            }
          } else if (gp.level < 0.74) {
            this._focusCurrentlyAligned.delete(gp.id);
          }
        }
      }
    }

    if (!focusAllowed) {
      this._sculptHoldTimer = 0;
      this._sculptActivity *= Math.exp(-rawDt / 0.065);
      if (this._sculptActivity < 0.002) this._sculptActivity = 0;
    } else if (this._sculptHoldTimer > 0) {
      this._sculptHoldTimer = Math.max(0, this._sculptHoldTimer - rawDt);
      // ~80 ms attack ramp
      this._sculptActivity += (1 - this._sculptActivity) * (1 - Math.exp(-rawDt / 0.08));
    } else {
      // ~0.55 s velvet release back into ambient pad after 0.65 s hold
      this._sculptActivity *= Math.exp(-rawDt / 0.22);
      if (this._sculptActivity < 0.002) this._sculptActivity = 0;
    }

    const effectiveActivity = focusAllowed ? this._sculptActivity : 0;
    this._sculptVisibility = effectiveActivity;
    this.audio.updateHarmonicFocus(focus, audioAllowed ? effectiveActivity : 0);

    const visualTarget = focusAllowed && focus ? focus.chordStrength * effectiveActivity : 0;
    this._harmonicVisualLevel += (visualTarget - this._harmonicVisualLevel) * (1 - Math.exp(-rawDt / 0.09));
    if (this._harmonicVisualLevel < 0.001) this._harmonicVisualLevel = 0;
    this.uiState.harmonicFocus = this._harmonicVisualLevel;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SolsticeApp();
});
