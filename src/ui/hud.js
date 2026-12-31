/**
 * ANTIGRAVITY: SOLSTICE — Serene 3-Layer Observatory HUD (v2.4)
 *
 *  - Layer 1: minimal play surface (sector pill, objective pips, audio + settings, capsule dock)
 *  - Layer 2: live, non-blocking Observatory Drawer for every preference
 *  - Layer 3: collapsible Architect tool rail
 *  - Plus the Constellation Map & Mode Sheet, near-node popover, coach-marks and victory card
 */

import { BODY_TYPES, PHYSICS, VISUAL_THEMES, getMassBounds, getMassRingRadiusPx } from '../sim/constants.js';
import { computeCircularOrbitVelocity } from '../sim/physics.js';
import { CAMPAIGN_ACTS, CAMPAIGN_LEVELS, SANDBOX_PRESETS, encodeLevelCode } from '../sim/levels.js';

const HINT_AUTO_MS = 6500;
const HINT_RECALL_MS = 9000;

const icon = (body) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** Architect rail glyphs (each tinted with the tool's accent colour) */
const TOOL_ICONS = {
  select: ['#eef3ff', icon('<path d="M6 4l12 7-5.2 1.6L10 18z"/>')],
  star: ['#ffcb6b', icon('<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>')],
  blackhole: ['#ff7b3b', icon('<circle cx="12" cy="12" r="4.2" fill="#05060f"/><ellipse cx="12" cy="12" rx="9.5" ry="3.2" transform="rotate(-18 12 12)"/>')],
  pulsar: ['#e26bff', icon('<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M14 9l5-6M10 15l-5 6"/><path d="M5.5 10a7 7 0 0 1 4-4.4M18.5 14a7 7 0 0 1-4 4.4"/>')],
  repulsor: ['#38f5c7', icon('<circle cx="12" cy="12" r="2.4"/><path d="M12 6.5V2.8M9.8 4.8L12 2.6l2.2 2.2M12 17.5v3.7M9.8 19.2l2.2 2.2 2.2-2.2M6.5 12H2.8M4.8 9.8L2.6 12l2.2 2.2M17.5 12h3.7M19.2 9.8l2.2 2.2-2.2 2.2"/>')],
  well: ['#5ca8ff', icon('<circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="9" stroke-dasharray="2.5 3"/>')],
  planet: ['#6ec4ff', icon('<circle cx="12" cy="12" r="4.6"/><ellipse cx="12" cy="12" rx="10" ry="3" transform="rotate(-24 12 12)"/>')],
  mirror: ['#f5a8ff', icon('<path d="M4 17L20 7" stroke-width="2.4"/><path d="M5 5l6 7 1-8"/>')],
  wormhole: ['#4cc9ff', icon('<path d="M12 12c0-2.4 3.6-2.4 3.6.6 0 3.8-7.2 3.8-7.2-.8 0-6 11-6 11 .8 0 7.6-14.8 7.6-14.8-.8"/>')],
  splitter: ['#bfe9ff', icon('<path d="M11 5l6.5 12h-13z"/><path d="M2 12l6-1M15 12l7-2M15.6 13.6L22 16"/>')],
  gate: ['#73b7ff', icon('<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><path d="M6 7v10" stroke-dasharray="2 2"/><path d="M10 12h10M17 9l3 3-3 3"/>')],
  beacon: ['#ffe394', icon('<circle cx="12" cy="12" r="8" stroke-dasharray="9 3.5"/><circle cx="12" cy="12" r="3.6"/>')],
};

const svgPip = (cls, body) => `<svg class="pip ${cls}" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${body}</svg>`;
const PIPS = {
  beacon: (on) => svgPip(`pip-beacon${on ? ' on' : ''}`, `<circle cx="10" cy="10" r="7" stroke-dasharray="${on ? '' : '8.2 2.8'}"/><circle class="fill" cx="10" cy="10" r="3.6"/>`),
  mote: (on) => svgPip(`pip-mote${on ? ' on' : ''}`, '<path class="fill" d="M10 3l5 7-5 7-5-7z"/>'),
  gate: (on) => svgPip(`pip-gate${on ? ' on' : ''}`, '<path d="M5 3v14M15 3v14"/><path class="fill" d="M10 7l3 3-3 3-3-3z"/>'),
  mirror: (on) => svgPip(`pip-mirror${on ? ' on' : ''}`, '<path d="M4 16L16 4"/><path class="fill" d="M10 6.6l3.4 3.4-3.4 3.4L6.6 10z"/>'),
};

/** Mechanics present in a level, used to find the sectors that introduce something new */
function levelMechanics(l) {
  const set = new Set((l.bodies || []).map(b => (b.dynamic ? 'orbit' : b.type)));
  for (const k of ['wormholes', 'splitters', 'gates', 'mirrors', 'winds']) if (l[k]?.length) set.add(k);
  return set;
}

const COACH_LEVELS = (() => {
  const seen = new Set();
  const ids = new Set();
  CAMPAIGN_LEVELS.forEach((l, idx) => {
    let fresh = idx < 3;
    for (const m of levelMechanics(l)) {
      if (!seen.has(m)) { seen.add(m); fresh = true; }
    }
    if (fresh) ids.add(l.id);
  });
  return ids;
})();

export class HudController {
  constructor(app) {
    this.app = app;
    const $ = (id) => document.getElementById(id);
    this.el = {
      titleOverlay: $('title-overlay'),
      hudTop: $('hud-top'),
      hudBottom: $('hud-bottom'),
      hintBanner: $('hint-banner'),
      hintText: $('hint-text'),
      btnMap: $('btn-map'),
      sectorCode: $('hud-sector-code'),
      sectorTitle: $('hud-sector-title'),
      pips: $('hud-pips'),
      countWell: $('count-well'),
      countRepulsor: $('count-repulsor'),
      chipWell: $('chip-well'),
      chipRepulsor: $('chip-repulsor'),
      btnLaunch: $('btn-launch'),
      launchLabel: $('launch-label'),
      launchKey: $('launch-key'),
      btnUndo: $('btn-undo'),
      btnHint: $('btn-hint'),
      btnClear: $('btn-sb-clear'),
      btnPrevLevel: $('btn-prev-level'),
      btnNextLevel: $('btn-next-level'),
      btnMute: $('btn-mute'),
      btnDrawer: $('btn-drawer'),
      drawer: $('drawer'),
      themeGrid: $('theme-grid'),
      selectScale: $('select-scale'),
      fxGrid: $('fx-grid'),
      fxPsychSlider: $('fx-psych-slider'),
      fxPsychVal: $('fx-psych-val'),
      fxQuality: $('fx-quality'),
      fxFlowPulse: $('fx-flow-pulse'),
      fxReduced: $('fx-reduced'),
      fxStargazer: $('fx-stargazer'),
      fxUnlock: $('fx-unlock'),
      btnPause: $('btn-pause'),
      pauseLabel: $('pause-label'),
      btnFlowStream: $('btn-flow-stream'),
      rail: $('rail'),
      railToggle: $('btn-rail-toggle'),
      popover: $('popover'),
      inspTitle: $('insp-title'),
      inspBody: $('insp-body'),
      victoryModal: $('victory-modal'),
      vicTitle: $('vic-title'),
      vicStars: $('vic-stars'),
      vicRank: $('vic-rank'),
      vicMotes: $('vic-motes'),
      vicSpeed: $('vic-speed'),
      vicTime: $('vic-time'),
      mapModal: $('map-modal'),
      mapConstellationSvg: $('map-constellation-svg'),
      mapSectorsGrid: $('map-sectors-grid'),
      mapPresetsGrid: $('map-presets-grid'),
      mapSummary: $('map-summary'),
      helpModal: $('help-modal'),
      toast: $('toast'),
    };
    this._toastTimer = null;
    this._hintTimer = null;
    this._pipKey = '';
    this._popoverSide = null;
    this._popoverSize = null;
    this._populateMenus();
    this._bindEvents();
  }

  _populateMenus() {
    Object.entries(VISUAL_THEMES).forEach(([key, t]) => {
      const btn = document.createElement('button');
      const rgb = (c, k) => `rgb(${c.map(v => Math.round(Math.min(1, v * k) * 255)).join(',')})`;
      btn.className = 'theme-btn';
      btn.dataset.theme = key;
      btn.style.setProperty('--swatch', `linear-gradient(120deg, ${rgb(t.nebA, 3.4)}, ${rgb(t.nebB, 3.4)} 55%, ${rgb(t.nebC, 3.4)})`);
      btn.textContent = t.name.replace(' Psychedelia', '').replace(' Observatory', '');
      btn.addEventListener('click', () => this.app.updateSettings({ theme: key }));
      this.el.themeGrid.appendChild(btn);
    });

    this.el.rail.querySelectorAll('.tool-chip').forEach((btn) => {
      const [color, svg] = TOOL_ICONS[btn.dataset.tool];
      btn.style.setProperty('--tool', color);
      btn.setAttribute('aria-label', btn.dataset.tip);
      btn.innerHTML = svg;
    });
  }

  _bindEvents() {
    const on = (id, fn) => document.getElementById(id).addEventListener('click', fn);

    on('btn-start-campaign', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.loadCampaignLevel(this.app.currentLevelIndex);
    });
    on('btn-start-drift', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.startCosmicDrift(null, true);
    });
    on('btn-start-sandbox', () => {
      this.app.audio.unlock();
      this.dismissTitle();
      this.app.loadSandboxPreset(0);
    });

    // Constellation Map & Mode Sheet
    on('btn-map', () => this.openMapModal());
    on('btn-map-close', () => this.closeSheet());
    on('btn-sheet-help', () => this.toggleHelpModal());
    on('btn-share', () => this._share());
    document.querySelectorAll('.mode-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        this.app.audio.unlock();
        this.closeSheet();
        if (mode === this.app.world.mode) return;
        if (mode === 'campaign') this.app.loadCampaignLevel(this.app.currentLevelIndex);
        else if (mode === 'drift') this.app.startCosmicDrift(null, true);
        else this.app.loadSandboxPreset(this.app.currentPresetIndex);
      });
    });

    // Corner controls
    on('btn-mute', () => this.app.toggleMute());
    on('btn-drawer', () => this.toggleDrawer());
    on('btn-drawer-close', () => this.toggleDrawer(false));

    // Live Observatory Drawer
    this.el.fxPsychSlider.addEventListener('input', () => {
      this.app.updateSettings({ psychedelia: Number(this.el.fxPsychSlider.value) });
    });
    this.el.fxQuality.addEventListener('change', () => {
      this.app.updateSettings({ quality: this.el.fxQuality.value });
    });
    this.el.fxGrid.addEventListener('change', () => this.app.toggleGrid());
    for (const [el, key] of [
      [this.el.fxFlowPulse, 'flowPulse'],
      [this.el.fxReduced, 'reducedMotion'],
      [this.el.fxStargazer, 'stargazer'],
      [this.el.fxUnlock, 'unlockAll'],
    ]) {
      el.addEventListener('change', () => this.app.updateSettings({ [key]: el.checked }));
    }
    this.el.selectScale.addEventListener('change', (e) => {
      this.app.audio.unlock();
      this.app.audio.setScale(e.target.value);
      this.app.audio.playGate(4, 0, 2);
    });
    on('btn-pause', () => this.app.togglePause());
    on('btn-flow-stream', () => this.app.toggleContinuousFlow());
    on('btn-fit', () => this.app.fitCamera());
    on('btn-snapshot', () => this.app.capturePostcard());
    on('btn-help', () => this.toggleHelpModal());
    on('btn-help-close', () => this.toggleHelpModal());
    on('btn-cinema', () => {
      this.toggleDrawer(false);
      this.app.toggleCinemaMode();
    });
    document.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.app.setTimeScale(Number(btn.dataset.scale)));
    });

    // Dock
    this.el.btnLaunch.addEventListener('click', () => {
      if (this._launchIsReset()) this.app.resetCurrentFlight();
      else this.app.triggerLaunch();
    });
    this.el.btnUndo.addEventListener('click', () => this.app.undo());
    this.el.btnClear.addEventListener('click', () => this.app.clearSandboxProbes());
    this.el.btnPrevLevel.addEventListener('click', () => this.app.prevLevel());
    this.el.btnNextLevel.addEventListener('click', () => this.app.nextLevel());
    this.el.btnHint.addEventListener('click', () => {
      if (this.el.hintBanner.classList.contains('show')) this.hideHint();
      else this.showHint(HINT_RECALL_MS);
    });

    // Tools (dock inventory chips + Architect rail). Tapping the armed tool disarms it.
    document.querySelectorAll('.tool-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        this.app.setActiveTool(this.app.uiState.activeTool === tool ? 'select' : tool);
      });
    });
    this.el.railToggle.addEventListener('click', () => {
      const collapsed = this.el.rail.classList.toggle('collapsed');
      this.el.railToggle.textContent = collapsed ? '›' : '‹';
      this.el.railToggle.title = collapsed ? 'Expand palette' : 'Collapse palette';
      this.el.railToggle.setAttribute('aria-expanded', String(!collapsed));
    });

    on('insp-close', () => this.app.selectEntity(null));
    on('btn-vic-replay', () => {
      this.closeModals();
      this.app.resetCurrentFlight();
    });
    on('btn-vic-next', () => {
      this.closeModals();
      this.app.nextLevel();
    });

    this.el.mapModal.addEventListener('click', (e) => {
      if (e.target === this.el.mapModal) this.closeSheet();
    });
    this.el.helpModal.addEventListener('click', (e) => {
      if (e.target === this.el.helpModal) this.toggleHelpModal();
    });

    // The drawer & popover never block play, so hand the keyboard back to the game after a
    // mouse / touch interaction instead of leaving focus (and shortcuts) stuck in a control.
    let lastInteractionWasPointer = false;
    document.addEventListener('pointerdown', () => { lastInteractionWasPointer = true; }, true);
    document.addEventListener('keydown', () => { lastInteractionWasPointer = false; }, true);
    document.addEventListener('click', (e) => {
      if (!lastInteractionWasPointer && e.detail === 0) return; // keyboard activation keeps its focus
      const el = document.activeElement;
      if (el && el !== document.body && el.tagName !== 'SELECT') el.blur();
    });
    document.addEventListener('change', (e) => {
      if (e.target.tagName === 'SELECT' || (lastInteractionWasPointer && e.target.tagName === 'INPUT')) {
        e.target.blur();
      }
    });
  }

  _share() {
    const code = encodeLevelCode(this.app.world);
    const url = `${window.location.origin}${window.location.pathname}#level=${code}`;
    try {
      window.history.replaceState(null, '', `#level=${code}`);
      navigator.clipboard?.writeText(url).catch(() => {});
    } catch {}
    this.showToast('Shareable Solstice link copied & updated in URL!');
  }

  dismissTitle() {
    this.app.uiState.titleOpen = false;
    this.el.titleOverlay.classList.add('hidden');
    this.el.hudTop.classList.remove('hidden');
    this.el.hudBottom.classList.remove('hidden');
  }

  syncCinemaMode() {
    const cm = this.app.uiState.cinemaMode;
    document.body.classList.toggle('cinema', cm);
    if (cm) {
      this.showToast('Cinema Mode — Press H or Esc to restore Observatory HUD', 2400);
    }
  }

  toggleDrawer(open = !this.el.drawer.classList.contains('open')) {
    this.el.drawer.classList.toggle('open', open);
    this.el.btnDrawer.classList.toggle('active', open);
    this.el.btnDrawer.setAttribute('aria-expanded', String(open));
  }

  showToast(msg, duration = 2600) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, duration);
  }

  /** Fresh sector: bring up its auto-fading coach-mark */
  onWorldLoaded() {
    const w = this.app.world;
    this.el.hintText.textContent = w.hint || '';
    this.el.hintBanner.classList.toggle('coach', w.mode === 'campaign' && COACH_LEVELS.has(w.id));
    if (w.hint) this.showHint(HINT_AUTO_MS);
    else this.hideHint();
  }

  showHint(ms) {
    if (!this.app.world.hint) return;
    clearTimeout(this._hintTimer);
    this.el.hintBanner.classList.add('show');
    this.el.btnHint.classList.add('active');
    this._hintTimer = setTimeout(() => this.hideHint(), ms);
  }

  hideHint() {
    clearTimeout(this._hintTimer);
    this.el.hintBanner.classList.remove('show');
    this.el.btnHint.classList.remove('active');
  }

  /** The primary button is RESET while a puzzle flight is live, LAUNCH otherwise */
  _launchIsReset() {
    const w = this.app.world;
    return w.mode !== 'sandbox' && (w.status === 'flying' || w.status === 'won');
  }

  updateFrame(world) {
    if (this.app.uiState.titleOpen) return;
    // Let the cosmos own the viewport while a probe is flying (Live Stream is an editing mode)
    const flying = world.status === 'flying' && world.mode !== 'sandbox' &&
      !world.continuousFlow && !this.app.paused;
    document.body.classList.toggle('in-flight', flying);

    const isReset = this._launchIsReset();
    if (isReset !== this._wasReset || world.mode !== this._launchMode) {
      this._wasReset = isReset;
      this._launchMode = world.mode;
      this.el.launchLabel.textContent = isReset ? 'RESET' : (world.mode === 'sandbox' ? 'PULSE' : 'LAUNCH');
      this.el.launchKey.textContent = isReset ? 'R' : 'SPACE';
      this.el.btnLaunch.classList.toggle('is-reset', isReset);
    }
    this._positionPopover();
  }

  syncAll() {
    const w = this.app.world;
    const isDrift = w.mode === 'drift';
    const isSandbox = w.mode === 'sandbox';

    this.el.sectorCode.textContent = isSandbox ? 'ARCHITECT' : (isDrift ? 'DRIFT' : w.code);
    this.el.sectorTitle.textContent = isDrift
      ? `Constellation #${parseInt(w.code.split('-')[1], 10) || 1}`
      : w.title;
    this.el.btnMap.title = `${w.title} — Constellation Map, Modes, Help & Share`;

    this.el.rail.classList.toggle('hidden', !isSandbox);
    this.el.pips.classList.toggle('hidden', isSandbox);
    this.el.btnClear.classList.toggle('hidden', !isSandbox);

    // Inventory chips exist only for node types this sector can actually deploy
    for (const [type, chip, count] of [
      ['well', this.el.chipWell, this.el.countWell],
      ['repulsor', this.el.chipRepulsor, this.el.countRepulsor],
    ]) {
      const left = w.inventory[type] || 0;
      const placed = w.bodies.filter(b => b.playerPlaced && b.type === type).length;
      chip.classList.toggle('hidden', isSandbox || left + placed <= 0);
      chip.disabled = left <= 0;
      count.textContent = String(left);
    }

    document.querySelectorAll('.tool-chip').forEach((btn) => {
      const active = btn.dataset.tool === this.app.uiState.activeTool;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const muted = this.app.audio.muted;
    this.el.btnMute.classList.toggle('muted', muted);
    this.el.btnMute.setAttribute('aria-pressed', String(muted));
    this.el.btnPause.classList.toggle('active', this.app.paused);
    this.el.pauseLabel.textContent = this.app.paused ? 'Resume' : 'Pause';
    this.el.btnFlowStream.classList.toggle('active', Boolean(w.continuousFlow));
    this.el.btnFlowStream.disabled = isSandbox;

    this.el.btnPrevLevel.classList.toggle('hidden', w.mode !== 'campaign');
    this.el.btnNextLevel.classList.toggle('hidden', isSandbox);
    if (w.mode === 'campaign') {
      this.el.btnPrevLevel.disabled = this.app.currentLevelIndex <= 0;
      this.el.btnNextLevel.disabled = this.app.currentLevelIndex >= CAMPAIGN_LEVELS.length - 1;
      this.el.btnNextLevel.title = 'Next Sector';
    } else if (isDrift) {
      this.el.btnPrevLevel.disabled = true;
      this.el.btnNextLevel.disabled = false;
      this.el.btnNextLevel.title = 'Skip to Fresh Constellation (Resets Streak)';
    }

    // Drawer controls mirror live state (shortcuts change it too)
    const st = this.app.settings;
    const psych = st.psychedelia ?? 1.05;
    this.el.themeGrid.querySelectorAll('.theme-btn').forEach((btn) => {
      const active = btn.dataset.theme === (st.theme || 'hypernova');
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    this.el.selectScale.value = this.app.audio.scaleKey;
    this.el.fxGrid.checked = this.app.webgl.gridOpacity > 0.05;
    this.el.fxPsychSlider.value = String(psych);
    this.el.fxPsychVal.textContent = psych < 0.75 ? 'Calm' : (psych > 1.3 ? 'Hypernova' : 'Cosmic');
    this.el.fxQuality.value = st.quality || 'ultra';
    this.el.fxFlowPulse.checked = st.flowPulse !== false;
    this.el.fxReduced.checked = Boolean(st.reducedMotion);
    this.el.fxStargazer.checked = Boolean(st.stargazer);
    this.el.fxUnlock.checked = Boolean(st.unlockAll);
    document.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.scale) === this.app.timeScale);
    });

    this.syncUndo();
    this.syncLiveStats();
    this.syncInspector();
  }

  syncUndo() {
    this.el.btnUndo.classList.toggle('hidden', this.app._undoStack.length === 0);
  }

  /** Objective pips: beacons · motes · required gates · required mirrors · par nodes */
  syncLiveStats() {
    const w = this.app.world;
    if (w.mode === 'sandbox') return;
    const reqGates = w.gates.filter(g => g.required);
    const reqMirrors = w.mirrors.filter(m => m.required);
    const groups = [
      ['Beacons', PIPS.beacon, w.beacons.map(b => b.ignited)],
      ['Motes', PIPS.mote, w.motes.map(m => m.collected)],
      ['Gates', PIPS.gate, reqGates.map(g => g.triggered)],
      ['Mirrors', PIPS.mirror, reqMirrors.map(m => m.struck)],
    ].filter(([, , flags]) => flags.length > 0);

    const key = `${groups.map(([n, , f]) => n + f.map(Number).join('')).join('|')}|${w.placedNodes}/${w.parNodes}`;
    if (key === this._pipKey) return;
    this._pipKey = key;

    let html = groups.map(([name, draw, flags]) =>
      // Fill left to right so progress reads as a meter, whatever order they were collected in
      `<span class="pip-group" title="${name}">${[...flags].sort((a, b) => b - a).map(draw).join('')}</span>`).join('');
    const label = groups.map(([name, , flags]) => `${name} ${flags.filter(Boolean).length} of ${flags.length}`);
    if (w.parNodes > 0) {
      const over = w.placedNodes > w.parNodes;
      const dots = Array.from({ length: w.parNodes }, (_, i) => `<i class="par-dot${i < w.placedNodes ? ' on' : ''}"></i>`).join('');
      html += `<span class="pip-group pip-par${over ? ' over' : ''}" title="Nodes placed / par">PAR ${dots}</span>`;
      label.push(`${w.placedNodes} nodes placed, par ${w.parNodes}`);
    }
    this.el.pips.innerHTML = html;
    this.el.pips.setAttribute('aria-label', label.join(', '));
  }

  /**
   * Anchor the popover beside the selected node. Tries right / left / below / above and keeps the
   * side with the least overflow and beacon overlap (sticky, so it doesn't flicker between sides).
   */
  _positionPopover() {
    const pop = this.el.popover;
    const ent = this.app.uiState.selectedEntity;
    if (!ent || pop.classList.contains('hidden')) return;
    const input = this.app.input;
    const world = this.app.world;
    const busy = Boolean(input?.dragMode) ||
      (world.mode !== 'sandbox' && !world.continuousFlow && world.status !== 'ready');
    pop.classList.toggle('tucked', busy);
    if (busy || !input) return;

    const zoom = this.app.camera.zoom;
    const kind = this.app.uiState.selectedKind;
    const c = input.worldToScreen(ent.x, ent.y);
    let r = 30;
    if (kind === 'body') r = getMassRingRadiusPx(ent, zoom) + 8;
    else if (kind === 'mirror' || kind === 'gate') r = ent.halfWidth * zoom * 0.6 + 14;
    else if (ent.radius) r = Math.max(30, ent.radius * zoom + 12);

    this._popoverSize ??= { w: pop.offsetWidth, h: pop.offsetHeight };
    const { w, h } = this._popoverSize;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const drawerW = this.el.drawer.classList.contains('open') && vw > 760 ? 316 : 0;
    const railW = world.mode === 'sandbox' ? 64 : 0;
    const box = { l: 10 + railW, t: 62, r: vw - 10 - drawerW, b: vh - 84 };
    const clampX = (x) => Math.max(box.l, Math.min(box.r - w, x));
    const clampY = (y) => Math.max(box.t, Math.min(box.b - h, y));

    // Things worth keeping visible: beacons first, then the launch handle and other bodies
    const avoid = world.beacons.filter(b => b !== ent)
      .map(b => ({ ...input.worldToScreen(b.x, b.y), r: b.radius * zoom + 14, cost: 6 }));
    for (const b of world.bodies) {
      if (b !== ent) avoid.push({ ...input.worldToScreen(b.x, b.y), r: b.radius * zoom, cost: 1 });
    }
    for (const em of world.emitters) {
      const s = input.worldToScreen(em.x, em.y);
      avoid.push({ x: s.x + Math.cos(em.angle) * 80, y: s.y + Math.sin(em.angle) * 80, r: 34, cost: 3 });
    }
    avoid.push({ x: c.x, y: c.y, r: r - 6, cost: 8 });

    const gap = 12;
    const sides = {
      right: [c.x + r + gap, c.y - h / 2],
      left: [c.x - r - gap - w, c.y - h / 2],
      below: [c.x - w / 2, c.y + r + gap],
      above: [c.x - w / 2, c.y - r - gap - h],
    };
    let best = null;
    for (const [side, [x0, y0]] of Object.entries(sides)) {
      const x = clampX(x0);
      const y = clampY(y0);
      let cost = (Math.abs(x - x0) + Math.abs(y - y0)) * 0.01 + (side === this._popoverSide ? -0.75 : 0);
      for (const a of avoid) {
        const dx = a.x - Math.max(x, Math.min(x + w, a.x));
        const dy = a.y - Math.max(y, Math.min(y + h, a.y));
        if (dx * dx + dy * dy < a.r * a.r) cost += a.cost;
      }
      if (!best || cost < best.cost) best = { side, x, y, cost };
    }
    this._popoverSide = best.side;
    pop.style.transform = `translate(${Math.round(best.x)}px, ${Math.round(best.y)}px)`;
  }

  syncInspector() {
    const ent = this.app.uiState.selectedEntity;
    const kind = this.app.uiState.selectedKind;
    const isSandbox = this.app.world.mode === 'sandbox';

    this._popoverSize = null; // contents change below: re-measure on the next frame
    if (ent !== this._popoverEnt) {
      this._popoverEnt = ent;
      this._popoverSide = null;
    }

    if (!ent || this.app.uiState.titleOpen) {
      this.el.popover.classList.add('hidden');
      return;
    }

    if (!isSandbox && kind === 'body' && !ent.movable) {
      this.el.popover.classList.add('hidden');
      return;
    }
    if (!isSandbox && kind === 'mirror' && !ent.movable) {
      this.el.popover.classList.add('hidden');
      return;
    }

    this.el.popover.classList.remove('hidden');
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
        const { lo: minM, hi: maxM } = getMassBounds(ent, isSandbox);
        bodyEl.appendChild(this._makeSlider(
          isAnti ? 'Repulsion' : 'Gravity Mass',
          absMass, minM, maxM, 0.1,
          (v) => `${isAnti ? '−' : '+'}${v.toFixed(1)} M☉`,
          (v) => {
            ent.mass = isAnti ? -v : v;
            ent.currentMass = ent.mass;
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

      if (isSandbox) {
        bodyEl.appendChild(this._makeToggle('Orbit', ent.dynamic, (wantsOrbit) => this._setOrbiting(ent, wantsOrbit)));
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
    } else if (isSandbox) {
      this.el.inspTitle.textContent = kind.toUpperCase();
    } else {
      this.el.popover.classList.add('hidden');
      return;
    }

    if (this.app.canDeleteEntity(ent, kind)) {
      bodyEl.appendChild(this._makeDeleteBtn(() => {
        this.app.pushUndoSnapshot();
        this.app.deleteEntity(ent, kind);
      }));
    }
  }

  /** Sandbox: put a body on a circular orbit around its dominant host, or pin it in place */
  _setOrbiting(ent, wantsOrbit) {
    const w = this.app.world;
    if (wantsOrbit) {
      const orb = computeCircularOrbitVelocity(w.bodies.filter(b => b !== ent), ent.x, ent.y, false, w.nBodyScale);
      if (!orb.host) {
        this.showToast('Nothing massive enough to orbit — add a star first', 2000);
        this.syncInspector();
        return;
      }
      this.app.pushUndoSnapshot();
      Object.assign(ent, { dynamic: true, vx: orb.vx, vy: orb.vy, maxTrail: ent.maxTrail || 240 });
    } else {
      this.app.pushUndoSnapshot();
      Object.assign(ent, { dynamic: false, vx: 0, vy: 0, trail: [] });
    }
    Object.assign(ent, { initX: ent.x, initY: ent.y, initVx: ent.vx, initVy: ent.vy });
    this.app.onWorldEdited();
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
      this.app.pushCoalescedUndo(`slider:${label}`);
      valSpan.textContent = fmt(v);
      onChange(v);
    });

    row.append(lab, input);
    return row;
  }

  _makeToggle(label, checked, onChange) {
    const row = document.createElement('label');
    row.className = 'drawer-row';
    const name = document.createElement('span');
    name.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'switch';
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    row.append(name, input);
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

    document.querySelectorAll('.mode-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === this.app.world.mode);
    });
    this.app.uiState.sheetOpen = true;
    this.el.mapModal.classList.remove('hidden');
  }

  closeSheet() {
    this.app.uiState.sheetOpen = false;
    this.el.mapModal.classList.add('hidden');
  }

  toggleHelpModal() {
    this.el.helpModal.classList.toggle('hidden');
  }

  closeModals() {
    this.closeSheet();
    this.el.victoryModal.classList.add('hidden');
    this.el.helpModal.classList.add('hidden');
  }
}
