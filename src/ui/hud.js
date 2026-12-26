/**
 * ANTIGRAVITY: SOLSTICE — HUD, Constellation Map, Inspector & Postcard Snapshot Controller
 */

import { BODY_TYPES, PHYSICS } from '../sim/constants.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, encodeLevelCode } from '../sim/levels.js';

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
      tabCampaign: document.getElementById('tab-campaign'),
      tabSandbox: document.getElementById('tab-sandbox'),
      dockCampaign: document.getElementById('dock-campaign'),
      dockSandbox: document.getElementById('dock-sandbox'),
      countWell: document.getElementById('count-well'),
      countRepulsor: document.getElementById('count-repulsor'),
      chipWell: document.getElementById('chip-well'),
      chipRepulsor: document.getElementById('chip-repulsor'),
      selectScale: document.getElementById('select-scale'),
      selectPreset: document.getElementById('select-preset'),
      btnGrid: document.getElementById('btn-grid'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
      inspector: document.getElementById('inspector'),
      inspTitle: document.getElementById('insp-title'),
      inspBody: document.getElementById('insp-body'),
      victoryModal: document.getElementById('victory-modal'),
      vicTitle: document.getElementById('vic-title'),
      vicStars: document.getElementById('vic-stars'),
      vicMotes: document.getElementById('vic-motes'),
      vicSpeed: document.getElementById('vic-speed'),
      vicTime: document.getElementById('vic-time'),
      mapModal: document.getElementById('map-modal'),
      mapSectorsGrid: document.getElementById('map-sectors-grid'),
      mapPresetsGrid: document.getElementById('map-presets-grid'),
      helpModal: document.getElementById('help-modal'),
      toast: document.getElementById('toast'),
    };
    this._toastTimer = null;
    this._populatePresets();
    this._bindEvents();
  }

  _populatePresets() {
    const sel = this.el.selectPreset;
    sel.innerHTML = '';
    SANDBOX_PRESETS.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${p.title}`;
      sel.appendChild(opt);
    });
  }

  _bindEvents() {
    document.getElementById('btn-start-campaign').addEventListener('click', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.loadCampaignLevel(this.app.currentLevelIndex);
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

    this.el.selectScale.addEventListener('change', (e) => {
      this.app.audio.unlock();
      this.app.audio.setScale(e.target.value);
      this.app.audio.playGate(4, 0);
    });

    this.el.selectPreset.addEventListener('change', (e) => {
      this.app.loadSandboxPreset(Number(e.target.value));
    });

    document.getElementById('btn-launch').addEventListener('click', () => this.app.triggerLaunch());
    document.getElementById('btn-sb-launch').addEventListener('click', () => this.app.triggerLaunch());
    document.getElementById('btn-reset').addEventListener('click', () => this.app.resetCurrentFlight());
    document.getElementById('btn-sb-clear').addEventListener('click', () => this.app.clearSandboxProbes());
    document.getElementById('btn-prev-level').addEventListener('click', () => this.app.prevLevel());
    document.getElementById('btn-next-level').addEventListener('click', () => this.app.nextLevel());
    document.getElementById('btn-pause').addEventListener('click', () => this.app.togglePause());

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

    // Tool chips in both docks
    document.querySelectorAll('.tool-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        this.app.setActiveTool(tool);
      });
    });

    // Time scale buttons
    document.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.setTimeScale(Number(btn.dataset.scale));
      });
    });

    // Backdrop click closes modals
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

  showToast(msg, duration = 2600) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, duration);
  }

  syncAll() {
    const w = this.app.world;
    const isCampaign = w.mode === 'campaign';

    this.el.sectorCode.textContent = w.code;
    this.el.sectorTitle.textContent = w.title;

    this.el.tabCampaign.classList.toggle('active', isCampaign);
    this.el.tabSandbox.classList.toggle('active', !isCampaign);
    this.el.dockCampaign.classList.toggle('hidden', !isCampaign);
    this.el.dockSandbox.classList.toggle('hidden', isCampaign);
    this.el.campaignStats.classList.toggle('hidden', !isCampaign);

    if (w.hint && !this.app.uiState.titleOpen) {
      this.el.hintText.textContent = w.hint;
      this.el.hintBanner.classList.remove('hidden');
    } else {
      this.el.hintBanner.classList.add('hidden');
    }

    // Inventory chips
    this.el.countWell.textContent = String(w.inventory.well || 0);
    this.el.countRepulsor.textContent = String(w.inventory.repulsor || 0);
    this.el.chipWell.disabled = (w.inventory.well || 0) <= 0;
    this.el.chipRepulsor.disabled = (w.inventory.repulsor || 0) <= 0;

    // Active tool highlight
    document.querySelectorAll('.tool-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === this.app.uiState.activeTool);
    });

    // Audio / Grid / Pause toggles
    this.el.btnGrid.classList.toggle('active', this.app.webgl.gridOpacity > 0.05);
    this.el.btnMute.classList.toggle('active', !this.app.audio.muted);
    this.el.btnMute.textContent = this.app.audio.muted ? 'Muted' : 'Audio';
    this.el.btnPause.classList.toggle('active', this.app.paused);
    this.el.btnPause.textContent = this.app.paused ? 'Resume' : 'Pause';

    this.el.selectScale.value = this.app.audio.scaleKey;
    if (!isCampaign) {
      this.el.selectPreset.value = String(this.app.currentPresetIndex);
    }

    document.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.scale) === this.app.timeScale);
    });

    this.syncLiveStats();
    this.syncInspector();
  }

  syncLiveStats() {
    const w = this.app.world;
    if (w.mode !== 'campaign') return;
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

    // In Campaign mode only inspect movable nodes or emitters
    if (!isSandbox && kind === 'body' && !ent.movable) {
      this.el.inspector.classList.add('hidden');
      return;
    }

    this.el.inspector.classList.remove('hidden');
    const bodyEl = this.el.inspBody;
    bodyEl.innerHTML = '';

    if (kind === 'body') {
      const isAnti = ent.mass < 0 || ent.type === BODY_TYPES.REPULSOR;
      this.el.inspTitle.textContent = isAnti
        ? 'ANTIGRAVITY REPULSOR'
        : (ent.type === BODY_TYPES.WELL ? 'GRAVITY WELL' : ent.type.toUpperCase());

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
        bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, 'body')));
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
        ent.speed, PHYSICS.MIN_LAUNCH_SPEED, PHYSICS.MAX_LAUNCH_SPEED, 2,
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
          (v) => {
            ent.streamInterval = v <= 0.05 ? 0 : v;
          }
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
        (v) => {
          ent.spreadAngle = (v * Math.PI) / 180;
          this.app.onWorldEdited();
        }
      ));
      bodyEl.appendChild(this._makeSlider(
        'Beams',
        ent.splitCount, 2, 3, 1,
        (v) => `${Math.round(v)} beams`,
        (v) => {
          ent.splitCount = Math.round(v);
          this.app.onWorldEdited();
        }
      ));
      bodyEl.appendChild(this._makeDeleteBtn(() => this.app.deleteEntity(ent, 'splitter')));
    } else if (kind === 'gate' && isSandbox) {
      this.el.inspTitle.textContent = 'HARMONIC GATE';
      bodyEl.appendChild(this._makeSlider(
        'Orientation',
        (ent.angle * 180) / Math.PI, -180, 180, 5,
        (v) => `${Math.round(v)}°`,
        (v) => {
          ent.angle = (v * Math.PI) / 180;
          this.app.onWorldEdited();
        }
      ));
      bodyEl.appendChild(this._makeSlider(
        'Scale Note',
        ent.noteIndex, 0, 7, 1,
        (v) => `Degree ${Math.round(v) + 1}`,
        (v) => {
          ent.noteIndex = Math.round(v);
          this.app.audio.playGate(ent.noteIndex, 0);
        }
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

  showVictory(world, stars) {
    this.el.vicTitle.textContent = `${world.code} · ${world.title}`;
    this.el.vicStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const motes = world.motes.filter(m => m.collected).length;
    this.el.vicMotes.textContent = `${motes} / ${world.motes.length}`;
    const peak = Math.round(Math.max(0, ...world.probes.map(p => p.maxSpeed || 0)));
    this.el.vicSpeed.textContent = `${peak} u/s`;
    this.el.vicTime.textContent = `${world.simTime.toFixed(2)} s`;

    const isLast = this.app.currentLevelIndex >= CAMPAIGN_LEVELS.length - 1;
    document.getElementById('btn-vic-next').textContent = isLast ? 'Enter Architect Sandbox →' : 'Next Sector →';
    this.el.victoryModal.classList.remove('hidden');
  }

  openMapModal() {
    const progress = this.app.progress;
    this.el.mapSectorsGrid.innerHTML = '';
    CAMPAIGN_LEVELS.forEach((lvl, idx) => {
      const stars = progress[lvl.id]?.stars || 0;
      const card = document.createElement('button');
      card.className = 'sector-card' + (this.app.world.id === lvl.id ? ' current' : '');
      card.innerHTML = `
        <div class="sc-top">
          <span>${lvl.code}</span>
          <span class="sc-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
        </div>
        <div class="sc-name">${lvl.title}</div>
        <div class="sc-sub">${lvl.subtitle}</div>
      `;
      card.addEventListener('click', () => {
        this.closeModals();
        this.dismissTitle();
        this.app.loadCampaignLevel(idx);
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
  }
}
