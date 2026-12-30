/**
 * ANTIGRAVITY: SOLSTICE — Observatory HUD, Interactive Constellation Map,
 * Atmosphere Popover, Inspector & Flow Telemetry Controller (v2.3)
 */

import { BODY_TYPES, PHYSICS, VISUAL_THEMES } from '../sim/constants.js';
import { CAMPAIGN_ACTS, CAMPAIGN_LEVELS, SANDBOX_PRESETS, encodeLevelCode } from '../sim/levels.js';

export class HudController {
  constructor(app) {
    this.app = app;
    this.el = {
      titleOverlay: document.getElementById('title-overlay'),
      hudTop: document.getElementById('hud-top'),
      hudBottom: document.getElementById('hud-bottom'),
      hintBanner: document.getElementById('hint-banner'),
      hintText: document.getElementById('hint-text'),
      sectorCode: document.getElementById('hud-sector-code'),
      sectorTitle: document.getElementById('hud-sector-title'),
      campaignStats: document.getElementById('hud-campaign-stats'),
      statBeacons: document.getElementById('stat-beacons'),
      statMotes: document.getElementById('stat-motes'),
      statGatesWrap: document.getElementById('stat-gates-wrap'),
      statGates: document.getElementById('stat-gates'),
      statFlowWrap: document.getElementById('stat-flow-wrap'),
      statFlowVal: document.getElementById('stat-flow-val'),
      statFlowFill: document.getElementById('stat-flow-fill'),
      tabCampaign: document.getElementById('tab-campaign'),
      tabDrift: document.getElementById('tab-drift'),
      tabSandbox: document.getElementById('tab-sandbox'),
      dockCampaign: document.getElementById('dock-campaign'),
      dockSandbox: document.getElementById('dock-sandbox'),
      countWell: document.getElementById('count-well'),
      countRepulsor: document.getElementById('count-repulsor'),
      chipWell: document.getElementById('chip-well'),
      chipRepulsor: document.getElementById('chip-repulsor'),
      selectScale: document.getElementById('select-scale'),
      selectTheme: document.getElementById('select-theme'),
      selectPreset: document.getElementById('select-preset'),
      btnGrid: document.getElementById('btn-grid'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
      btnPrevLevel: document.getElementById('btn-prev-level'),
      btnNextLevel: document.getElementById('btn-next-level'),
      btnFlowStream: document.getElementById('btn-flow-stream'),
      btnFx: document.getElementById('btn-fx'),
      fxPopover: document.getElementById('fx-popover'),
      fxPsychSlider: document.getElementById('fx-psych-slider'),
      fxPsychVal: document.getElementById('fx-psych-val'),
      fxQuality: document.getElementById('fx-quality'),
      fxFlowPulse: document.getElementById('fx-flow-pulse'),
      fxReduced: document.getElementById('fx-reduced'),
      inspector: document.getElementById('inspector'),
      inspTitle: document.getElementById('insp-title'),
      inspBody: document.getElementById('insp-body'),
      victoryModal: document.getElementById('victory-modal'),
      vicTitle: document.getElementById('vic-title'),
      vicStars: document.getElementById('vic-stars'),
      vicRank: document.getElementById('vic-rank'),
      vicMotes: document.getElementById('vic-motes'),
      vicSpeed: document.getElementById('vic-speed'),
      vicTime: document.getElementById('vic-time'),
      mapModal: document.getElementById('map-modal'),
      mapConstellationSvg: document.getElementById('map-constellation-svg'),
      mapSectorsGrid: document.getElementById('map-sectors-grid'),
      mapPresetsGrid: document.getElementById('map-presets-grid'),
      mapSummary: document.getElementById('map-summary'),
      helpModal: document.getElementById('help-modal'),
      toast: document.getElementById('toast'),
    };
    this._toastTimer = null;
    this._populateMenus();
    this._bindEvents();
  }

  _populateMenus() {
    // Presets
    const selP = this.el.selectPreset;
    selP.innerHTML = '';
    SANDBOX_PRESETS.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = p.title;
      selP.appendChild(opt);
    });

    // Compact crisp Theme labels so the top bar stays single-line even at 1280px
    const selT = this.el.selectTheme;
    selT.innerHTML = '';
    const shortThemeNames = {
      hypernova: '✦ Hypernova',
      solstice: '✦ Solstice',
      abyss: '✦ Biolume',
      cathedral: '✦ Cathedral',
    };
    Object.entries(VISUAL_THEMES).forEach(([key, t]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = shortThemeNames[key] || `✦ ${t.name}`;
      selT.appendChild(opt);
    });
  }

  _bindEvents() {
    document.getElementById('btn-start-campaign').addEventListener('click', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.loadCampaignLevel(this.app.currentLevelIndex);
    });

    document.getElementById('btn-start-drift').addEventListener('click', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.startCosmicDrift(null, true);
    });

    document.getElementById('btn-start-sandbox').addEventListener('click', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.loadSandboxPreset(0);
    });

    this.el.tabCampaign.addEventListener('click', () => {
      this.app.audio.unlock();
      this.app.loadCampaignLevel(this.app.currentLevelIndex);
    });

    this.el.tabDrift.addEventListener('click', () => {
      this.app.audio.unlock();
      this.app.startCosmicDrift(null, true);
    });

    this.el.tabSandbox.addEventListener('click', () => {
      this.app.audio.unlock();
      this.app.loadSandboxPreset(this.app.currentPresetIndex);
    });

    document.getElementById('btn-map').addEventListener('click', () => this.openMapModal());
    document.getElementById('btn-map-close').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-help').addEventListener('click', () => this.toggleHelpModal());
    document.getElementById('btn-help-close').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-grid').addEventListener('click', () => this.app.toggleGrid());
    document.getElementById('btn-fit').addEventListener('click', () => this.app.fitCamera());
    document.getElementById('btn-mute').addEventListener('click', () => this.app.toggleMute());
    document.getElementById('btn-snapshot').addEventListener('click', () => this.app.capturePostcard());

    // Atmosphere FX popover
    this.el.btnFx.addEventListener('click', (e) => {
      e.stopPropagation();
      this.el.fxPopover.classList.toggle('hidden');
      this.el.btnFx.classList.toggle('active', !this.el.fxPopover.classList.contains('hidden'));
    });
    document.addEventListener('click', (e) => {
      if (!this.el.fxPopover.classList.contains('hidden') &&
          !this.el.fxPopover.contains(e.target) &&
          e.target !== this.el.btnFx) {
        this.el.fxPopover.classList.add('hidden');
        this.el.btnFx.classList.remove('active');
      }
    });

    this.el.fxPsychSlider.addEventListener('input', () => {
      const v = Number(this.el.fxPsychSlider.value);
      this.app.updateSettings({ psychedelia: v });
    });
    this.el.fxQuality.addEventListener('change', () => {
      this.app.updateSettings({ quality: this.el.fxQuality.value });
    });
    this.el.fxFlowPulse.addEventListener('change', () => {
      this.app.updateSettings({ flowPulse: this.el.fxFlowPulse.checked });
    });
    this.el.fxReduced.addEventListener('change', () => {
      this.app.updateSettings({ reducedMotion: this.el.fxReduced.checked });
    });
    document.getElementById('btn-cinema').addEventListener('click', () => {
      this.el.fxPopover.classList.add('hidden');
      this.el.btnFx.classList.remove('active');
      this.app.toggleCinemaMode();
    });

    this.el.selectScale.addEventListener('change', (e) => {
      this.app.audio.unlock();
      this.app.audio.setScale(e.target.value);
      this.app.audio.playGate(4, 0, 2);
    });

    this.el.selectTheme.addEventListener('change', (e) => {
      this.app.updateSettings({ theme: e.target.value });
    });

    this.el.selectPreset.addEventListener('change', (e) => {
      this.app.loadSandboxPreset(Number(e.target.value));
    });

    document.getElementById('btn-launch').addEventListener('click', () => this.app.triggerLaunch());
    document.getElementById('btn-sb-launch').addEventListener('click', () => this.app.triggerLaunch());
    document.getElementById('btn-reset').addEventListener('click', () => this.app.resetCurrentFlight());
    document.getElementById('btn-undo').addEventListener('click', () => this.app.undo());
    document.getElementById('btn-sb-clear').addEventListener('click', () => this.app.clearSandboxProbes());
    document.getElementById('btn-prev-level').addEventListener('click', () => this.app.prevLevel());
    document.getElementById('btn-next-level').addEventListener('click', () => this.app.nextLevel());
    document.getElementById('btn-pause').addEventListener('click', () => this.app.togglePause());
    this.el.btnFlowStream.addEventListener('click', () => this.app.toggleContinuousFlow());

    document.getElementById('btn-share').addEventListener('click', () => {
      const code = encodeLevelCode(this.app.world);
      const url = `${window.location.origin}${window.location.pathname}#level=${code}`;
      try {
        window.history.replaceState(null, '', `#level=${code}`);
        navigator.clipboard?.writeText(url).catch(() => {});
      } catch {}
      this.showToast('Shareable Solstice link copied & updated in URL!');
    });

    document.getElementById('insp-close').addEventListener('click', () => this.app.selectEntity(null));
    document.getElementById('btn-vic-replay').addEventListener('click', () => {
      this.closeModals();
      this.app.resetCurrentFlight();
    });
    document.getElementById('btn-vic-next').addEventListener('click', () => {
      this.closeModals();
      this.app.nextLevel();
    });

    document.querySelectorAll('.tool-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.setActiveTool(btn.dataset.tool);
      });
    });

    document.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.setTimeScale(Number(btn.dataset.scale));
      });
    });

    [this.el.mapModal, this.el.helpModal].forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m) this.closeModals();
      });
    });
  }

  dismissTitle() {
    this.app.uiState.titleOpen = false;
    this.el.titleOverlay.classList.add('hidden');
    this.el.hudTop.classList.remove('hidden');
    this.el.hudBottom.classList.remove('hidden');
  }

  syncCinemaMode() {
    const cm = this.app.uiState.cinemaMode;
    this.el.hudTop.classList.toggle('cinema-hidden', cm);
    this.el.hudBottom.classList.toggle('cinema-hidden', cm);
    this.el.hintBanner.classList.toggle('cinema-hidden', cm);
    this.el.inspector.classList.toggle('cinema-hidden', cm);
    if (cm) {
      this.showToast('Cinema Mode — Press H or Esc to restore Observatory HUD', 2400);
    }
  }

  showToast(msg, duration = 2600) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, duration);
  }

  updateFrame(world) {
    if (this.app.uiState.titleOpen) return;
    // Gently fade hint banner while probe is actively flying so cosmos owns the viewport
    const flying = world.status === 'flying' && world.mode !== 'sandbox';
    this.el.hintBanner.classList.toggle('flight-dim', flying);

    // Update live Flow Resonance meter
    const energy = world.flowEnergy || 0;
    const combo = world.flowCombo || 0;
    if (this.el.statFlowFill) {
      this.el.statFlowFill.style.width = `${Math.round(energy * 100)}%`;
    }
    if (this.el.statFlowVal) {
      this.el.statFlowVal.textContent = combo >= 8 ? 'TRANSCEND' : (combo > 0 ? `${combo}×` : 'READY');
      this.el.statFlowWrap.classList.toggle('flow-hot', combo >= 4 || energy > 0.55);
    }
  }

  syncAll() {
    const w = this.app.world;
    const isCampaign = w.mode === 'campaign';
    const isDrift = w.mode === 'drift';
    const isSandbox = w.mode === 'sandbox';

    this.el.sectorCode.textContent = w.code;
    this.el.sectorTitle.textContent = w.title;

    this.el.tabCampaign.classList.toggle('active', isCampaign);
    this.el.tabDrift.classList.toggle('active', isDrift);
    this.el.tabSandbox.classList.toggle('active', isSandbox);

    this.el.dockCampaign.classList.toggle('hidden', isSandbox);
    this.el.dockSandbox.classList.toggle('hidden', !isSandbox);
    this.el.campaignStats.classList.toggle('hidden', isSandbox);

    if (w.hint && !this.app.uiState.titleOpen) {
      this.el.hintText.textContent = w.hint;
      this.el.hintBanner.classList.remove('hidden');
    } else {
      this.el.hintBanner.classList.add('hidden');
    }

    this.el.countWell.textContent = String(w.inventory.well || 0);
    this.el.countRepulsor.textContent = String(w.inventory.repulsor || 0);
    this.el.chipWell.disabled = (w.inventory.well || 0) <= 0;
    this.el.chipRepulsor.disabled = (w.inventory.repulsor || 0) <= 0;

    document.querySelectorAll('.tool-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === this.app.uiState.activeTool);
    });

    this.el.btnGrid.classList.toggle('active', this.app.webgl.gridOpacity > 0.05);
    this.el.btnMute.classList.toggle('active', !this.app.audio.muted);
    this.el.btnMute.textContent = this.app.audio.muted ? 'Muted' : 'Audio';
    this.el.btnPause.classList.toggle('active', this.app.paused);
    this.el.btnPause.textContent = this.app.paused ? 'Resume' : 'Pause';
    this.el.btnFlowStream.classList.toggle('active', Boolean(w.continuousFlow));

    if (isCampaign) {
      this.el.btnPrevLevel.disabled = this.app.currentLevelIndex <= 0;
      this.el.btnNextLevel.disabled = this.app.currentLevelIndex >= CAMPAIGN_LEVELS.length - 1;
      this.el.btnPrevLevel.title = 'Previous Sector';
      this.el.btnNextLevel.title = 'Next Sector';
    } else if (isDrift) {
      this.el.btnPrevLevel.disabled = true;
      this.el.btnNextLevel.disabled = false;
      this.el.btnPrevLevel.title = 'Unavailable in Endless Cosmic Drift';
      this.el.btnNextLevel.title = 'Skip to Fresh Constellation (Resets Streak)';
    }

    this.el.selectScale.value = this.app.audio.scaleKey;
    this.el.selectTheme.value = this.app.settings.theme || 'hypernova';
    if (isSandbox) {
      this.el.selectPreset.value = String(this.app.currentPresetIndex);
    }

    // Sync FX Popover controls
    this.el.fxPsychSlider.value = String(this.app.settings.psychedelia ?? 1.05);
    const pVal = this.app.settings.psychedelia ?? 1.05;
    this.el.fxPsychVal.textContent = pVal < 0.75 ? 'Calm' : (pVal > 1.3 ? 'Hypernova' : 'Cosmic');
    this.el.fxQuality.value = this.app.settings.quality || 'ultra';
    this.el.fxFlowPulse.checked = this.app.settings.flowPulse !== false;
    this.el.fxReduced.checked = Boolean(this.app.settings.reducedMotion);

    document.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.scale) === this.app.timeScale);
    });

    this.syncLiveStats();
    this.syncInspector();
  }

  syncLiveStats() {
    const w = this.app.world;
    if (w.mode === 'sandbox') return;
    const lit = w.beacons.filter(b => b.ignited).length;
    this.el.statBeacons.textContent = `${lit} / ${w.beacons.length}`;
    const motes = w.motes.filter(m => m.collected).length;
    this.el.statMotes.textContent = `${motes} / ${w.motes.length}`;

    const reqGates = w.gates.filter(g => g.required);
    if (reqGates.length > 0) {
      this.el.statGatesWrap.classList.remove('hidden');
      const trig = reqGates.filter(g => g.triggered).length;
      this.el.statGates.textContent = `${trig} / ${reqGates.length}`;
    } else {
      this.el.statGatesWrap.classList.add('hidden');
    }
  }

  syncInspector() {
    const ent = this.app.uiState.selectedEntity;
    const kind = this.app.uiState.selectedKind;
    const isSandbox = this.app.world.mode === 'sandbox';

    if (!ent || this.app.uiState.titleOpen) {
      this.el.inspector.classList.add('hidden');
      return;
    }

    if (!isSandbox && kind === 'body' && !ent.movable) {
      this.el.inspector.classList.add('hidden');
      return;
    }
    if (!isSandbox && kind === 'mirror' && !ent.movable) {
      this.el.inspector.classList.add('hidden');
      return;
    }

    this.el.inspector.classList.remove('hidden');
    const bodyEl = this.el.inspBody;
    bodyEl.innerHTML = '';

    if (kind === 'body') {
      const isAnti = ent.mass < 0 || ent.type === BODY_TYPES.REPULSOR;
      const isPulsar = ent.type === BODY_TYPES.PULSAR;
      this.el.inspTitle.textContent = isAnti
        ? 'ANTIGRAVITY REPULSOR'
        : (isPulsar ? 'HARMONIC PULSAR' : (ent.type === BODY_TYPES.WELL ? 'GRAVITY WELL' : ent.type.toUpperCase()));

      if (ent.mass !== 0) {
        const absMass = Math.abs(ent.mass);
        const minM = 0.4;
        const maxM = isSandbox ? 8.5 : 4.8;
        bodyEl.appendChild(this._makeSlider(
          isAnti ? 'Repulsion' : 'Gravity Mass',
          absMass, minM, maxM, 0.1,
          (v) => `${isAnti ? '−' : '+'}${v.toFixed(1)} M☉`,
          (v) => {
            ent.mass = isAnti ? -v : v;
            this.app.onWorldEdited();
          }
        ));
      }

      if (isPulsar && isSandbox) {
        bodyEl.appendChild(this._makeSlider(
          'Pulse Depth',
          ent.pulseAmp ?? 0.6, 0.1, 1.2, 0.05,
          (v) => `${Math.round(v * 100)}%`,
          (v) => { ent.pulseAmp = v; this.app.onWorldEdited(); }
        ));
        bodyEl.appendChild(this._makeSlider(
          'Pulse Tempo',
          ent.pulseFreq ?? 2.2, 0.6, 5.0, 0.1,
          (v) => `${v.toFixed(1)} rad/s`,
          (v) => { ent.pulseFreq = v; this.app.onWorldEdited(); }
        ));
      }

      if (isSandbox) {
        bodyEl.appendChild(this._makeSlider(
          'Radius',
          ent.radius, 10, 64, 1,
          (v) => `${Math.round(v)} u`,
          (v) => {
            ent.radius = v;
            this.app.onWorldEdited();
          }
        ));
      }

      if (ent.playerPlaced || isSandbox) {
        bodyEl.appendChild(this._makeDeleteBtn(() => {
          this.app.pushUndoSnapshot();
          this.app.deleteEntity(ent, 'body');
        }));
      }
    } else if (kind === 'mirror') {
      this.el.inspTitle.textContent = 'PHASE MIRROR';
      bodyEl.appendChild(this._makeSlider(
        'Mirror Angle',
        (ent.angle * 180) / Math.PI, -180, 180, 2,
        (v) => `${Math.round(v)}°`,
        (v) => {
          ent.angle = (v * Math.PI) / 180;
          this.app.onWorldEdited();
        }
      ));
      if (isSandbox) {
        bodyEl.appendChild(this._makeSlider(
          'Span Width',
          ent.halfWidth, 35, 190, 5,
          (v) => `${Math.round(v * 2)} u`,
          (v) => { ent.halfWidth = v; this.app.onWorldEdited(); }
        ));
        bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, 'mirror')));
      }
    } else if (kind === 'emitter') {
      this.el.inspTitle.textContent = 'LIGHT-PROBE EMITTER';
      const deg = ((-ent.angle * 180) / Math.PI);
      bodyEl.appendChild(this._makeSlider(
        'Launch Angle',
        deg, -180, 180, 0.5,
        (v) => `${v.toFixed(1)}°`,
        (v) => {
          ent.angle = (-v * Math.PI) / 180;
          this.app.onWorldEdited();
        }
      ));
      bodyEl.appendChild(this._makeSlider(
        'Launch Speed',
        ent.speed, ent.minSpeed ?? PHYSICS.MIN_LAUNCH_SPEED, ent.maxSpeed ?? PHYSICS.MAX_LAUNCH_SPEED, 2,
        (v) => `${Math.round(v)} u/s`,
        (v) => {
          ent.speed = v;
          this.app.onWorldEdited();
        }
      ));
      if (isSandbox) {
        bodyEl.appendChild(this._makeSlider(
          'Auto-Stream (0=Manual)',
          ent.streamInterval || 0, 0, 3.5, 0.1,
          (v) => v <= 0.05 ? 'Manual' : `Every ${v.toFixed(1)}s`,
          (v) => { ent.streamInterval = v <= 0.05 ? 0 : v; }
        ));
        if (this.app.world.emitters.length > 1) {
          bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, 'emitter')));
        }
      }
    } else if (kind === 'splitter' && isSandbox) {
      this.el.inspTitle.textContent = 'CRYSTAL PRISM';
      bodyEl.appendChild(this._makeSlider(
        'Refraction Spread',
        (ent.spreadAngle * 180) / Math.PI, 10, 75, 1,
        (v) => `${Math.round(v)}°`,
        (v) => { ent.spreadAngle = (v * Math.PI) / 180; this.app.onWorldEdited(); }
      ));
      bodyEl.appendChild(this._makeSlider(
        'Beams',
        ent.splitCount, 2, 3, 1,
        (v) => `${Math.round(v)} beams`,
        (v) => { ent.splitCount = Math.round(v); this.app.onWorldEdited(); }
      ));
      bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, 'splitter')));
    } else if (kind === 'gate' && isSandbox) {
      this.el.inspTitle.textContent = 'HARMONIC GATE';
      bodyEl.appendChild(this._makeSlider(
        'Orientation',
        (ent.angle * 180) / Math.PI, -180, 180, 5,
        (v) => `${Math.round(v)}°`,
        (v) => { ent.angle = (v * Math.PI) / 180; this.app.onWorldEdited(); }
      ));
      bodyEl.appendChild(this._makeSlider(
        'Scale Note',
        ent.noteIndex, 0, 7, 1,
        (v) => `Degree ${Math.round(v) + 1}`,
        (v) => { ent.noteIndex = Math.round(v); this.app.audio.playGate(ent.noteIndex, 0, 1); }
      ));
      bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, 'gate')));
    } else if (isSandbox) {
      this.el.inspTitle.textContent = kind.toUpperCase();
      bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, kind)));
    } else {
      this.el.inspector.classList.add('hidden');
    }
  }

  _makeSlider(label, val, min, max, step, fmt, onChange) {
    const row = document.createElement('div');
    row.className = 'insp-row';
    const lab = document.createElement('label');
    const nameSpan = document.createElement('span');
    nameSpan.textContent = label;
    const valSpan = document.createElement('span');
    valSpan.textContent = fmt(val);
    lab.append(nameSpan, valSpan);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(val);
    input.addEventListener('input', () => {
      const v = Number(input.value);
      valSpan.textContent = fmt(v);
      onChange(v);
    });

    row.append(lab, input);
    return row;
  }

  _makeDeleteBtn(onClick) {
    const btn = document.createElement('button');
    btn.className = 'insp-delete';
    btn.textContent = 'Remove Node';
    btn.addEventListener('click', onClick);
    return btn;
  }

  showVictory(world, stars, rank = 'S') {
    this.el.vicTitle.textContent = `${world.code} · ${world.title}`;
    this.el.vicStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.el.vicRank.textContent = `FLOW RANK ${rank} · PEAK CHAIN ${Math.max(1, world.maxFlowCombo)}×`;
    const motes = world.motes.filter(m => m.collected).length;
    this.el.vicMotes.textContent = `${motes} / ${world.motes.length}`;
    const peak = Math.round(Math.max(0, ...world.probes.map(p => p.maxSpeed || 0)));
    this.el.vicSpeed.textContent = `${peak} u/s`;
    this.el.vicTime.textContent = `${world.simTime.toFixed(2)} s`;

    const isLast = this.app.currentLevelIndex >= CAMPAIGN_LEVELS.length - 1;
    document.getElementById('btn-vic-next').textContent = isLast ? 'Enter Cosmic Drift →' : 'Next Sector →';
    this.el.victoryModal.classList.remove('hidden');
  }

  /** Render an interactive glowing 3-Act Constellation Map + Sector Cards */
  openMapModal() {
    const progress = this.app.progress;
    const totalStars = CAMPAIGN_LEVELS.reduce((acc, l) => acc + (progress[l.id]?.stars || 0), 0);
    const maxStars = CAMPAIGN_LEVELS.length * 3;
    const bestDrift = this.app.driftState.bestStreak || 0;
    this.el.mapSummary.textContent = `${totalStars} / ${maxStars} ★  ·  BEST COSMIC DRIFT STREAK: ${bestDrift}`;

    // Build interactive SVG Constellation Star Chart (3 Acts connected in starlight!)
    const svg = this.el.mapConstellationSvg;
    const coords = [
      // Act I (Gold arc, left)
      [52, 92], [94, 54], [148, 72], [192, 38], [234, 84], [272, 46],
      // Act II (Mint wave, center)
      [338, 96], [380, 48], [428, 76], [472, 34], [514, 82], [556, 44],
      // Act III (Violet crown, right)
      [622, 94], [666, 52], [710, 82], [752, 38], [794, 72], [842, 44],
    ];
    let svgHtml = '';
    CAMPAIGN_ACTS.forEach((act) => {
      const [s, e] = act.range;
      // Act title label
      const midX = (coords[s][0] + coords[e][0]) * 0.5;
      svgHtml += `<text x="${midX}" y="16" text-anchor="middle" fill="${act.accent}" font-size="9.5" font-family="ui-monospace, monospace" letter-spacing="1.4" opacity="0.88">${act.name.toUpperCase()}</text>`;
      for (let i = s; i < e; i++) {
        const lit = (progress[CAMPAIGN_LEVELS[i].id]?.stars || 0) > 0;
        svgHtml += `<line x1="${coords[i][0]}" y1="${coords[i][1]}" x2="${coords[i + 1][0]}" y2="${coords[i + 1][1]}" stroke="${act.accent}" stroke-width="${lit ? 2 : 1.1}" stroke-opacity="${lit ? 0.85 : 0.25}" stroke-dasharray="${lit ? '' : '3 4'}" />`;
      }
    });
    CAMPAIGN_LEVELS.forEach((lvl, idx) => {
      const [cx, cy] = coords[idx];
      const act = CAMPAIGN_ACTS[(lvl.act || 1) - 1] || CAMPAIGN_ACTS[0];
      const stars = progress[lvl.id]?.stars || 0;
      const isCur = this.app.world.id === lvl.id;
      const r = isCur ? 8.5 : (stars > 0 ? 6.8 : 5.0);
      svgHtml += `
        <g class="const-node" data-idx="${idx}" style="cursor:pointer">
          ${isCur ? `<circle cx="${cx}" cy="${cy}" r="14" fill="none" stroke="${act.accent}" stroke-width="1.3" stroke-opacity="0.7" />` : ''}
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="${stars > 0 || isCur ? act.accent : '#182442'}" stroke="${act.accent}" stroke-width="1.5" />
          <text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="rgba(226,238,255,0.75)" font-size="8.5" font-family="ui-monospace, monospace">${String(idx + 1).padStart(2, '0')}</text>
        </g>`;
    });
    svg.innerHTML = svgHtml;
    svg.querySelectorAll('.const-node').forEach((g) => {
      g.addEventListener('click', () => {
        const idx = Number(g.dataset.idx);
        this.closeModals();
        this.dismissTitle();
        this.app.loadCampaignLevel(idx, true);
      });
    });

    // Sector Cards grouped cleanly
    this.el.mapSectorsGrid.innerHTML = '';
    CAMPAIGN_LEVELS.forEach((lvl, idx) => {
      const p = progress[lvl.id] || {};
      const stars = p.stars || 0;
      const rankBadge = p.rank ? `<span class="sc-rank">${p.rank}</span>` : '';
      const card = document.createElement('button');
      card.className = `sector-card act-${lvl.act || 1}` + (this.app.world.id === lvl.id ? ' current' : '');
      card.innerHTML = `
        <div class="sc-top">
          <span>${lvl.code}</span>
          <span class="sc-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} ${rankBadge}</span>
        </div>
        <div class="sc-name">${lvl.title}</div>
        <div class="sc-sub">${lvl.subtitle}</div>
      `;
      card.addEventListener('click', () => {
        this.closeModals();
        this.dismissTitle();
        this.app.loadCampaignLevel(idx, true);
      });
      this.el.mapSectorsGrid.appendChild(card);
    });

    this.el.mapPresetsGrid.innerHTML = '';
    SANDBOX_PRESETS.forEach((p, idx) => {
      const card = document.createElement('button');
      card.className = 'sector-card' + (this.app.world.id === p.id ? ' current' : '');
      card.innerHTML = `
        <div class="sc-top"><span>${p.code}</span><span>∞</span></div>
        <div class="sc-name">${p.title}</div>
        <div class="sc-sub">${p.subtitle}</div>
      `;
      card.addEventListener('click', () => {
        this.closeModals();
        this.dismissTitle();
        this.app.loadSandboxPreset(idx);
      });
      this.el.mapPresetsGrid.appendChild(card);
    });

    this.el.mapModal.classList.remove('hidden');
  }

  toggleHelpModal() {
    this.el.helpModal.classList.toggle('hidden');
  }

  closeModals() {
    this.el.victoryModal.classList.add('hidden');
    this.el.mapModal.classList.add('hidden');
    this.el.helpModal.classList.add('hidden');
    this.el.fxPopover.classList.add('hidden');
    this.el.btnFx.classList.remove('active');
  }
}
