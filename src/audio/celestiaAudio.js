/**
 * ANTIGRAVITY: SOLSTICE — Celestia Synesthetic Procedural Audio Engine (v2.5)
 *
 * 100% real-time Web Audio API synthesis (zero external audio files):
 *  - Drift-free ctx.currentTime lookahead scheduler (25 ms tick, 100 ms lookahead @ 108 BPM)
 *  - Smooth 16th-note beat-grid quantization (<= 70 ms max latency) for harmonic cascades
 *  - Always-consonant 5-voice Harmonic Focus additive chord synth & low-pass filter bloom
 *  - Cancellable scheduled chord voices & timers on sector switch, reset, or mute
 *  - Real-time FFT AnalyserNode piping Bass/Mid/High envelopes into WebGL2 shaders
 *  - Tempo-synced Stereo Ping-Pong Delay + 3.4s Shimmer Hall Convolution Reverb
 *  - Evolving 4-voice cosmic pad with flow-reactive filter bloom
 *  - Continuous "Gravitational Singing" probe flight voice tracking velocity & antigravity
 *  - 6 celestial scales (Solstice Lydian, Winter Pentatonic, Kepler Minor,
 *    Cosmic Dorian, Nebula Hirajoshi, Astral Mixolydian)
 */

const BPM = 108;
const EIGHTH_SEC = 30 / BPM;     // ~0.27778 s
const SIXTEENTH_SEC = 15 / BPM;  // ~0.13889 s
const SCHEDULER_MS = 25;
const LOOKAHEAD_SEC = 0.10;      // 100 ms Web Audio schedule window
const MAX_QUANTIZE_DELAY = 0.070; // 70 ms tactile quantization cap

const FOCUS_SMOOTH_TAU = 0.075;          // 75 ms silky bowed-glass smoothing
const FOCUS_FILTER_MIN_HZ = 480;         // warm velvet closed cutoff
const FOCUS_FILTER_MAX_HZ = 2600;        // luminous airy open cutoff
const FOCUS_GLOBAL_COOLDOWN_SEC = 0.055; // >= 55 ms harp-glissando spacing
const FOCUS_TARGET_COOLDOWN_SEC = 0.085; // >= 85 ms per-target anti-chatter

const SCALES = {
  solstice: {
    name: 'Solstice Lydian',
    notes: [261.63, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    drone: [130.81, 196.00, 246.94, 329.63], // C3, G3, B3, E4 (lush Lydian maj7)
    focus: [0, 2, 4, 5, 7], // C4, E4, G4, A4, C5 (pure consonant C6 + octave, zero semitones)
  },
  winter: {
    name: 'Winter Pentatonic',
    notes: [293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00, 987.77, 1174.66],
    drone: [146.83, 220.00, 293.66, 440.00], // D3, A3, D4, A4
    focus: [0, 2, 3, 6, 5], // D4, G4, A4, E5, D5 (open Dsus4(add9) + octave)
  },
  kepler: {
    name: 'Kepler Minor',
    notes: [220.00, 246.94, 261.63, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 659.25, 783.99],
    drone: [110.00, 164.81, 220.00, 261.63], // A2, E3, A3, C4
    focus: [0, 2, 3, 5, 6], // A3, C4, E4, G4, A4 (pure Am7 + octave)
  },
  dorian: {
    name: 'Cosmic Dorian',
    notes: [293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 698.46, 880.00],
    drone: [146.83, 220.00, 261.63, 329.63], // D3, A3, C4, E4
    focus: [0, 2, 4, 6, 7], // D4, F4, A4, C5, D5 (pure Dm7 + octave)
  },
  hirajoshi: {
    name: 'Nebula Hirajoshi',
    notes: [261.63, 293.66, 311.13, 392.00, 415.30, 523.25, 587.33, 622.25, 783.99, 830.61, 1046.50],
    drone: [130.81, 196.00, 261.63, 311.13], // C3, G3, C4, Eb4 (hypnotic mystical)
    focus: [0, 2, 3, 6, 5], // C4, Eb4, G4, D5, C5 (pure Cm(add9) + octave, zero tritone)
  },
  astral: {
    name: 'Astral Mixolydian',
    notes: [246.94, 277.18, 311.13, 329.63, 369.99, 415.30, 440.00, 493.88, 554.37, 622.25, 739.99],
    drone: [123.47, 185.00, 220.00, 311.13], // B2, F#3, A3, D#4
    focus: [0, 2, 4, 5, 7], // B3, D#4, F#4, G#4, B4 (warm B6 + octave, zero tritone)
  },
};

export class CelestiaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    this._freqBins = null;

    this.reverb = null;
    this.reverbGain = null;
    this.dryGain = null;
    this.delaySend = null;

    this.droneGain = null;
    this.droneFilter = null;
    this.droneOscs = [];

    // Continuous gravitational singing voice during flight
    this._flightOsc1 = null;
    this._flightOsc2 = null;
    this._flightFilter = null;
    this._flightGain = null;

    // Generative Flow Pulse lookahead scheduler & beat-grid state
    this._pulseTimer = null;
    this._pulseStep = 0;
    this._nextPulseTime = 0;
    this._gridEpoch = 0;
    this._lastQuantizedTarget = 0;
    this._flowEnergy = 0;
    this._activeProbes = 0;
    this.flowPulseEnabled = true;
    this.harmonicFocusEnabled = true;

    // Permanent 5-voice always-consonant Harmonic Focus additive chord bus (zero-GC, zero-detune)
    this._focusVoices = [];
    this._focusFilter = null;
    this._focusMasterGain = null;
    this._lastFocusMasterTarget = -1;
    this._lastFocusCutoffTarget = -1;
    this._lastFocusBloomTime = -Infinity;
    this._focusTargetBloomTimes = new Map();

    // Cancellable scheduled chord sequences (victory / warp / fail / focus blooms)
    this._scheduledTimers = new Set();
    this._scheduledVoices = new Set();
    this._sequenceToken = 0;

    this.scaleKey = 'solstice';
    this.muted = false;
    this.volume = 0.68;
    this.initialized = false;
    this._lastChimeTime = 0;
    this._metrics = { bass: 0, mid: 0, high: 0, energy: 0 };
  }

  getScales() {
    return Object.entries(SCALES).map(([key, v]) => ({ key, name: v.name }));
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const host = typeof window !== 'undefined' ? window : globalThis;
    const AudioCtx = host.AudioContext || host.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;

      // Real-time FFT AnalyserNode for audio-reactive GLSL synesthesia!
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this._freqBins = new Uint8Array(this.analyser.frequencyBinCount);

      // Silky master bus limiter compressor
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -13;
      comp.knee.value = 18;
      comp.ratio.value = 4.2;
      comp.attack.value = 0.008;
      comp.release.value = 0.22;

      this.dryGain = ctx.createGain();
      this.dryGain.gain.value = 0.74;

      // Lush 3.4s Cosmic Shimmer Hall Convolution Reverb
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this._buildHallImpulse(ctx, 3.4, 2.55);
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.52;

      // Tempo-Synced Stereo Ping-Pong Delay (108 BPM: dotted-8th L / 8th R)
      this._buildPingPongDelay(ctx);

      this.dryGain.connect(comp);
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(comp);
      comp.connect(this.master);
      this.master.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      this._startAmbientDrone();
      this._startFlightVoice();
      this._startHarmonicFocusVoices();
      this._startFlowPulseClock();
      this.initialized = true;
    } catch {
      // Headless or audio-restricted browser: fail silently
    }
  }

  _buildPingPongDelay(ctx) {
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.34;

    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.4167; // dotted 8th @ 108 BPM
    delayR.delayTime.value = 0.2778; // 8th @ 108 BPM

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.36;
    fbR.gain.value = 0.34;

    const lpL = ctx.createBiquadFilter();
    lpL.type = 'lowpass';
    lpL.frequency.value = 2400;
    const lpR = ctx.createBiquadFilter();
    lpR.type = 'lowpass';
    lpR.frequency.value = 2100;

    this.delaySend.connect(delayL);
    delayL.connect(lpL);
    lpL.connect(fbL);
    fbL.connect(delayR);

    delayR.connect(lpR);
    lpR.connect(fbR);
    fbR.connect(delayL);

    if (ctx.createStereoPanner) {
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -0.72;
      panR.pan.value = 0.72;
      lpL.connect(panL);
      lpR.connect(panR);
      panL.connect(this.dryGain);
      panR.connect(this.dryGain);
      panL.connect(this.reverb);
      panR.connect(this.reverb);
    } else {
      lpL.connect(this.dryGain);
      lpR.connect(this.dryGain);
    }
  }

  _buildHallImpulse(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.018)));
        const white = (Math.random() * 2 - 1);
        // Slightly brighter early shimmer, warm velvety tail
        const lpCoeff = 0.52 + t * 0.32;
        lp = lp * lpCoeff + white * (1 - lpCoeff);
        data[i] = lp * env * 0.42;
      }
    }
    return buf;
  }

  _startAmbientDrone() {
    const ctx = this.ctx;
    if (!ctx) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.1;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const dGain = ctx.createGain();
    dGain.gain.value = 0.062;

    filter.connect(dGain);
    dGain.connect(this.reverb);
    dGain.connect(this.dryGain);

    this.droneFilter = filter;
    this.droneGain = dGain;
    this.droneOscs = [];

    const freqs = SCALES[this.scaleKey].drone;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : (idx === 3 ? 'sine' : 'triangle');
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 6.0;
      const vGain = ctx.createGain();
      vGain.gain.value = idx === 0 ? 0.52 : (idx === 3 ? 0.14 : 0.24);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start();
      this.droneOscs.push(osc);
    });
  }

  /** Continuous gossamer "Gravitational Singing" voice that follows probe velocity & curvature */
  _startFlightVoice() {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    const root = SCALES[this.scaleKey].notes[0];
    osc1.frequency.value = root;
    osc2.frequency.value = root * 1.5;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.reverb);
    gain.connect(this.dryGain);

    osc1.start();
    osc2.start();

    this._flightOsc1 = osc1;
    this._flightOsc2 = osc2;
    this._flightFilter = filter;
    this._flightGain = gain;
  }

  /** Exact consonant chord frequencies [root, 3rd/4th, 5th, 6th/7th/9th, octave] from SCALES[key].notes */
  _getFocusVoiceFreqs(scaleKey = this.scaleKey) {
    const entry = SCALES[scaleKey] || SCALES.solstice;
    const notes = entry.notes;
    const indices = entry.focus || [0, 2, 4, 6, 7];
    return indices.map(idx => notes[Math.min(notes.length - 1, Math.max(0, idx))]);
  }

  /**
   * Permanent 5-voice zero-GC, zero-detune additive Harmonic Focus synthesizer.
   * All voices route through a dedicated warmth low-pass filter (480 Hz -> 2600 Hz)
   * into stereo dry + shimmer hall reverb + subtle ping-pong delay.
   */
  _startHarmonicFocusVoices() {
    const ctx = this.ctx;
    if (!ctx) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = FOCUS_FILTER_MIN_HZ;
    filter.Q.value = 0.85;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    const wetSend = ctx.createGain();
    wetSend.gain.value = 0.76;

    filter.connect(masterGain);
    masterGain.connect(this.dryGain);
    masterGain.connect(wetSend);
    wetSend.connect(this.reverb);
    if (this.delaySend) {
      const dlySend = ctx.createGain();
      dlySend.gain.value = 0.22;
      masterGain.connect(dlySend);
      dlySend.connect(this.delaySend);
    }

    this._focusFilter = filter;
    this._focusMasterGain = masterGain;
    this._lastFocusMasterTarget = 0;
    this._lastFocusCutoffTarget = FOCUS_FILTER_MIN_HZ;
    this._focusVoices = [];

    // Peak gains sum to 0.150 (<= 0.16 max chord ceiling) for velvet, non-fatiguing balance
    const specs = [
      { peakGain: 0.042, pan: -0.14, layers: [['sine', 0.56], ['triangle', 0.44]] }, // Voice 0: Mote 1 (Root)
      { peakGain: 0.032, pan:  0.22, layers: [['triangle', 1.0]] },                  // Voice 1: Mote 2 (3rd/4th)
      { peakGain: 0.028, pan: -0.26, layers: [['triangle', 1.0]] },                  // Voice 2: Mote 3 (5th)
      { peakGain: 0.024, pan:  0.28, layers: [['triangle', 0.72], ['sine', 0.28]] }, // Voice 3: Required Gate/Mirror (7th/9th)
      { peakGain: 0.024, pan:  0.00, layers: [['sine', 0.65], ['triangle', 0.35]] }, // Voice 4: Beacon Focus (Pure Octave)
    ];

    const freqs = this._getFocusVoiceFreqs(this.scaleKey);
    specs.forEach((spec, idx) => {
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 0;

      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = spec.pan;
        voiceGain.connect(panner);
        panner.connect(filter);
      } else {
        voiceGain.connect(filter);
      }

      const oscs = [];
      for (const [waveType, mix] of spec.layers) {
        const osc = ctx.createOscillator();
        osc.type = waveType;
        osc.frequency.value = freqs[idx];
        if (osc.detune) osc.detune.value = 0; // strictly zero detune
        if (spec.layers.length > 1) {
          const layerGain = ctx.createGain();
          layerGain.gain.value = mix;
          osc.connect(layerGain);
          layerGain.connect(voiceGain);
        } else {
          osc.connect(voiceGain);
        }
        osc.start();
        oscs.push(osc);
      }

      this._focusVoices.push({
        oscs,
        gain: voiceGain,
        peakGain: spec.peakGain,
        pan: spec.pan,
        lastTarget: 0,
      });
    });
  }

  /** Smoothly fade all Harmonic Focus chord voices to silence without clicks */
  silenceHarmonicFocus() {
    if (!this.initialized || !this.ctx || !this._focusMasterGain) return;
    const now = this.ctx.currentTime;
    if (this._lastFocusMasterTarget !== 0) {
      this._focusMasterGain.gain.setTargetAtTime(0, now, FOCUS_SMOOTH_TAU);
      this._lastFocusMasterTarget = 0;
    }
    for (let i = 0; i < this._focusVoices.length; i++) {
      const v = this._focusVoices[i];
      if (v.lastTarget !== 0) {
        v.gain.gain.setTargetAtTime(0, now, FOCUS_SMOOTH_TAU);
        v.lastTarget = 0;
      }
    }
    if (this._focusFilter && this._lastFocusCutoffTarget !== FOCUS_FILTER_MIN_HZ) {
      this._focusFilter.frequency.setTargetAtTime(FOCUS_FILTER_MIN_HZ, now, FOCUS_SMOOTH_TAU);
      this._lastFocusCutoffTarget = FOCUS_FILTER_MIN_HZ;
    }
  }

  setHarmonicFocusEnabled(enabled) {
    this.harmonicFocusEnabled = Boolean(enabled);
    if (!this.harmonicFocusEnabled) {
      this.silenceHarmonicFocus();
    }
  }

  /**
   * Update continuous Harmonic Focus additive chord voices & low-pass filter bloom per frame.
   * All transitions use `setTargetAtTime(..., now, 0.075)` so rapid sculpting feels like bowed glass.
   */
  updateHarmonicFocus(focusState, sculptActivity = 0) {
    if (!this.initialized || !this.ctx || !this._focusMasterGain || this._focusVoices.length < 5) {
      return;
    }
    const act = (this.muted || !this.harmonicFocusEnabled || !focusState)
      ? 0
      : Math.max(0, Math.min(1, sculptActivity));

    if (act <= 0.0005) {
      this.silenceHarmonicFocus();
      return;
    }

    const now = this.ctx.currentTime;

    // Zero-GC extraction of top-3 mote proximities (m0 >= m1 >= m2) so chord always builds from Root upward
    let m0 = 0;
    let m1 = 0;
    let m2 = 0;
    const motes = focusState.moteProximities;
    if (Array.isArray(motes) && motes.length > 0) {
      for (let i = 0; i < motes.length; i++) {
        const lv = Math.max(0, Math.min(1, motes[i].level || 0));
        if (lv >= m0) { m2 = m1; m1 = m0; m0 = lv; }
        else if (lv >= m1) { m2 = m1; m1 = lv; }
        else if (lv > m2) { m2 = lv; }
      }
    } else if (Array.isArray(focusState.moteLevels)) {
      for (let i = 0; i < focusState.moteLevels.length; i++) {
        const lv = Math.max(0, Math.min(1, focusState.moteLevels[i] || 0));
        if (lv >= m0) { m2 = m1; m1 = m0; m0 = lv; }
        else if (lv >= m1) { m2 = m1; m1 = lv; }
        else if (lv > m2) { m2 = lv; }
      }
    }

    let mechLevel = 0;
    const mechs = focusState.mechanicProximities;
    if (Array.isArray(mechs) && mechs.length > 0) {
      let sum = 0;
      let best = 0;
      for (let i = 0; i < mechs.length; i++) {
        const lv = Math.max(0, Math.min(1, mechs[i].level || 0));
        sum += lv;
        if (lv > best) best = lv;
      }
      mechLevel = mechs.length === 1 ? best : (0.5 * best + 0.5 * (sum / mechs.length));
    }

    const beaconLevel = Math.max(0, Math.min(1, focusState.beaconFocus || 0));

    if (Math.abs(act - this._lastFocusMasterTarget) > 0.0008) {
      this._focusMasterGain.gain.setTargetAtTime(act, now, FOCUS_SMOOTH_TAU);
      this._lastFocusMasterTarget = act;
    }

    const scratch = this._focusLevelsScratch || (this._focusLevelsScratch = new Float32Array(5));
    scratch[0] = m0;
    scratch[1] = m1;
    scratch[2] = m2;
    scratch[3] = mechLevel;
    scratch[4] = beaconLevel;
    for (let i = 0; i < 5; i++) {
      const v = this._focusVoices[i];
      const target = scratch[i] * v.peakGain;
      if (Math.abs(target - v.lastTarget) > 0.0003 || (target === 0 && v.lastTarget !== 0)) {
        v.gain.gain.setTargetAtTime(target, now, FOCUS_SMOOTH_TAU);
        v.lastTarget = target;
      }
    }

    const cutoff = FOCUS_FILTER_MIN_HZ + beaconLevel * (FOCUS_FILTER_MAX_HZ - FOCUS_FILTER_MIN_HZ);
    if (Math.abs(cutoff - this._lastFocusCutoffTarget) > 1.5) {
      this._focusFilter.frequency.setTargetAtTime(cutoff, now, FOCUS_SMOOTH_TAU);
      this._lastFocusCutoffTarget = cutoff;
    }
  }

  /**
   * Delicate crystalline wind-chime crossing pluck when a mote or required gate/mirror
   * transitions from unaligned -> aligned while sculpting (never fired on beacons!).
   * Enforces >= 85 ms per-target cooldown & >= 55 ms global cooldown for harp-like cascades.
   */
  playHarmonicLockBloom(slotIndex = 0, pan = 0, targetId = null) {
    if (!this.initialized || this.muted || !this.harmonicFocusEnabled || !this.ctx) return false;
    const now = this.ctx.currentTime;
    if (now - this._lastFocusBloomTime < FOCUS_GLOBAL_COOLDOWN_SEC) return false;
    if (targetId != null) {
      const prevTargetTime = this._focusTargetBloomTimes.get(targetId);
      if (prevTargetTime !== undefined && (now - prevTargetTime) < FOCUS_TARGET_COOLDOWN_SEC) {
        return false;
      }
      this._focusTargetBloomTimes.set(targetId, now);
    }
    this._lastFocusBloomTime = now;

    const focusFreqs = this._getFocusVoiceFreqs(this.scaleKey);
    const clampedSlot = Math.max(0, Math.min(focusFreqs.length - 1, Math.round(slotIndex)));
    const freq = focusFreqs[clampedSlot];
    const t0 = this._quantizedTime(0.045);
    this._playBell(freq, 1.15, 0.045, pan, 2.0, 14, true, t0, true);
    return true;
  }

  /**
   * Drift-free 108 BPM Web Audio lookahead scheduler:
   * A 25 ms JS timer schedules sub-pulses & stardust arpeggio notes 100 ms ahead on ctx.currentTime.
   */
  _startFlowPulseClock() {
    if (this._pulseTimer) clearInterval(this._pulseTimer);
    this._gridEpoch = this.ctx ? this.ctx.currentTime : 0;
    this._nextPulseTime = this._gridEpoch + 0.02;
    this._pulseTimer = setInterval(() => this._tickPulseScheduler(), SCHEDULER_MS);
  }

  _tickPulseScheduler() {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // After tab backgrounding or suspend, re-anchor cleanly without firing a catch-up burst
    if (this._nextPulseTime < now - 0.05) {
      const missedSteps = Math.max(0, Math.ceil((now - this._gridEpoch) / EIGHTH_SEC));
      this._nextPulseTime = this._gridEpoch + missedSteps * EIGHTH_SEC;
    }

    while (this._nextPulseTime < now + LOOKAHEAD_SEC) {
      this._schedulePulseStep(this._pulseStep, this._nextPulseTime);
      this._pulseStep += 1;
      this._nextPulseTime += EIGHTH_SEC;
    }
  }

  _schedulePulseStep(step, when) {
    if (this.muted || !this.flowPulseEnabled || !this.ctx) return;
    const energy = this._flowEnergy;
    const flying = this._activeProbes > 0;
    if (!flying && energy < 0.12) return;

    // Soft muffled heartbeat sub-pulse on quarter-note beats (0, 2, 4, 6)
    if (step % 2 === 0 && (energy > 0.15 || flying)) {
      const subGainAmt = Math.min(0.11, 0.035 + energy * 0.075);
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const root = SCALES[this.scaleKey].drone[0] * 0.5;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(root * 1.65, when);
      osc.frequency.exponentialRampToValueAtTime(Math.max(42, root), when + 0.085);

      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(subGainAmt, when + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);

      osc.connect(env);
      env.connect(this.dryGain);
      osc.start(when);
      osc.stop(when + 0.30);
    }

    // Gossamer stereo stardust arpeggio droplet when Flow Resonance is soaring!
    if (energy > 0.35 && (step % 2 === 1 || energy > 0.7)) {
      const arpPattern = [0, 2, 4, 7, 6, 4, 9, 7];
      const noteIdx = arpPattern[step % arpPattern.length];
      const f = this._noteFreq(noteIdx) * (energy > 0.75 ? 2.0 : 1.0);
      const pan = Math.sin(step * 0.9) * 0.65;
      const level = Math.min(0.055, (energy - 0.30) * 0.075);
      this._playBell(f, 0.75, level, pan, 2.0, 22, true, when, false);
    }
  }

  /**
   * Snap melodic gameplay chimes onto the next 16th-note beat grid slot, clamped to <= 70 ms
   * so tactile response stays immediate while rapid cascades fall into harmonic rhythm.
   */
  _quantizedTime(maxDelaySec = MAX_QUANTIZE_DELAY) {
    if (!this.ctx) return 0;
    const now = this.ctx.currentTime;
    const rel = Math.max(0, now - this._gridEpoch);
    const rem = rel % SIXTEENTH_SEC;
    const toNext = rem < 0.002 ? 0 : (SIXTEENTH_SEC - rem);
    const delay = Math.min(maxDelaySec, toNext);
    let target = now + delay;
    if (target <= this._lastQuantizedTarget && (this._lastQuantizedTarget - now) < maxDelaySec - 0.008) {
      target = Math.min(now + maxDelaySec, this._lastQuantizedTarget + 0.024);
    }
    this._lastQuantizedTarget = target;
    return target;
  }

  /** Cancel any pending or ringing victory, warp, or fail chord voices cleanly */
  cancelScheduledEvents() {
    this._sequenceToken += 1;
    this.silenceHarmonicFocus();
    for (const handle of this._scheduledTimers) {
      clearTimeout(handle);
    }
    this._scheduledTimers.clear();

    if (this.ctx && this._scheduledVoices.size > 0) {
      const now = this.ctx.currentTime;
      for (const voice of this._scheduledVoices) {
        try {
          if (voice.startTime != null && voice.startTime > now + 0.002) {
            // Unstarted future voice: pin gain to 0 before stopping so it never pops at default 1.0
            voice.env.gain.cancelScheduledValues(now);
            voice.env.gain.setValueAtTime(0, now);
            for (const osc of voice.oscs) {
              osc.stop(now);
            }
          } else {
            // Ringing voice: hold current gain cleanly, then fade out to silence
            if (typeof voice.env.gain.cancelAndHoldAtTime === 'function') {
              voice.env.gain.cancelAndHoldAtTime(now);
            } else {
              voice.env.gain.cancelScheduledValues(now);
              voice.env.gain.setValueAtTime(Math.max(0.0001, voice.env.gain.value), now);
            }
            voice.env.gain.setTargetAtTime(0.0001, now, 0.012);
            for (const osc of voice.oscs) {
              osc.stop(now + 0.045);
            }
          }
        } catch {
          // Node may have already stopped naturally
        }
      }
      this._scheduledVoices.clear();
    }
  }

  _scheduleSequenceStep(fn, delayMs) {
    const token = this._sequenceToken;
    const handle = setTimeout(() => {
      this._scheduledTimers.delete(handle);
      if (this._sequenceToken !== token || this.muted || !this.initialized) return;
      fn();
    }, delayMs);
    this._scheduledTimers.add(handle);
    return handle;
  }

  /** Called every frame by SolsticeApp to smoothly sculpt the flight choir & pad */
  updateFlightState(speedNorm, antigravRatio, flowEnergy, activeProbes) {
    this._flowEnergy = flowEnergy;
    this._activeProbes = activeProbes;
    if (!this.initialized || this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;

    // Open ambient pad filter gracefully as Flow Resonance builds
    if (this.droneFilter) {
      const targetCutoff = 300 + flowEnergy * 620 + (activeProbes > 0 ? 140 : 0);
      this.droneFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
    }

    // Sculpt continuous gravitational singing voice
    if (this._flightGain && this._flightOsc1 && this._flightOsc2 && this._flightFilter) {
      if (activeProbes > 0) {
        const notes = SCALES[this.scaleKey].notes;
        const base = notes[0];
        const ratio = 1.0 + speedNorm * 0.65 + antigravRatio * 0.5;
        this._flightOsc1.frequency.setTargetAtTime(base * ratio, now, 0.12);
        this._flightOsc2.frequency.setTargetAtTime(base * ratio * (antigravRatio > 0.45 ? 2.0 : 1.5), now, 0.12);
        this._flightFilter.frequency.setTargetAtTime(420 + speedNorm * 1650 + antigravRatio * 700, now, 0.10);
        this._flightGain.gain.setTargetAtTime(0.014 + speedNorm * 0.026 + flowEnergy * 0.015, now, 0.14);
      } else {
        this._flightGain.gain.setTargetAtTime(0.0001, now, 0.22);
      }
    }
  }

  /** Read smoothed real-time Bass / Mid / High FFT bands for WebGL2 synesthesia */
  getAudioMetrics(time = 0) {
    if (this.initialized && !this.muted && this.analyser && this._freqBins && this.ctx?.state === 'running') {
      this.analyser.getByteFrequencyData(this._freqBins);
      const bins = this._freqBins;
      let bSum = 0, mSum = 0, hSum = 0;
      for (let i = 1; i <= 7; i++) bSum += bins[i];
      for (let i = 8; i <= 32; i++) mSum += bins[i];
      for (let i = 33; i <= 88; i++) hSum += bins[i];

      const bass = Math.min(1, (bSum / (7 * 255)) * 1.9);
      const mid = Math.min(1, (mSum / (25 * 255)) * 2.2);
      const high = Math.min(1, (hSum / (56 * 255)) * 2.6);
      this._metrics.bass = bass;
      this._metrics.mid = mid;
      this._metrics.high = high;
      this._metrics.energy = bass * 0.45 + mid * 0.35 + high * 0.20;
      return this._metrics;
    }

    // Gentle breathing visual fallback before audio is unlocked or when muted
    const breath = 0.16 + 0.12 * Math.sin(time * 1.15);
    this._metrics.bass = breath;
    this._metrics.mid = 0.12 + 0.08 * Math.sin(time * 0.8 + 1.2);
    this._metrics.high = 0.10 + 0.06 * Math.sin(time * 2.1);
    this._metrics.energy = breath;
    return this._metrics;
  }

  setScale(scaleKey) {
    if (!SCALES[scaleKey]) return;
    this.scaleKey = scaleKey;
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = SCALES[scaleKey].drone;
    this.droneOscs.forEach((osc, idx) => {
      if (freqs[idx]) {
        osc.frequency.cancelScheduledValues(now);
        osc.frequency.setTargetAtTime(freqs[idx], now, 0.75);
      }
    });
    const focusFreqs = this._getFocusVoiceFreqs(scaleKey);
    this._focusVoices.forEach((voice, idx) => {
      const f = focusFreqs[idx];
      if (!f) return;
      for (const osc of voice.oscs) {
        osc.frequency.cancelScheduledValues(now);
        osc.frequency.setTargetAtTime(f, now, 0.22);
      }
    });
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.cancelScheduledEvents();
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  _noteFreq(index) {
    const notes = SCALES[this.scaleKey].notes;
    const i = ((Math.round(index) % notes.length) + notes.length) % notes.length;
    return notes[i];
  }

  _connectPanned(node, pan = 0, wetMix = 0.72, sendDelay = true) {
    const ctx = this.ctx;
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(panner);
      panner.connect(this.dryGain);
      if (wetMix > 0) {
        const w = ctx.createGain();
        w.gain.value = wetMix;
        panner.connect(w);
        w.connect(this.reverb);
      }
      if (sendDelay && this.delaySend) {
        panner.connect(this.delaySend);
      }
    } else {
      node.connect(this.dryGain);
      if (wetMix > 0) node.connect(this.reverb);
      if (sendDelay && this.delaySend) node.connect(this.delaySend);
    }
  }

  /** Crystalline FM glass-harp / celesta voice (supports exact Web Audio lookahead & cancellation) */
  _playBell(
    freq,
    duration = 1.65,
    gainLevel = 0.16,
    pan = 0,
    harmonicRatio = 2.0,
    modIndex = 45,
    sendDelay = true,
    startTime = null,
    cancellable = false
  ) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = Math.max(ctx.currentTime, startTime ?? ctx.currentTime);

    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, t0);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * harmonicRatio, t0);
    modGain.gain.setValueAtTime(modIndex, t0);
    modGain.gain.exponentialRampToValueAtTime(0.5, t0 + duration * 0.45);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gainLevel, t0 + 0.011);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    this._connectPanned(env, pan, 0.85, sendDelay);

    if (cancellable) {
      const voice = { env, oscs: [carrier, mod], startTime: t0 };
      this._scheduledVoices.add(voice);
      carrier.onended = () => this._scheduledVoices.delete(voice);
    }

    carrier.start(t0);
    mod.start(t0);
    carrier.stop(t0 + duration + 0.05);
    mod.stop(t0 + duration + 0.05);
  }

  playLaunch(speedNorm = 0.5, pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const baseFreq = this._noteFreq(Math.floor(speedNorm * 5));

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 0.5, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.36);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

    osc.connect(env);
    this._connectPanned(env, pan, 0.55, true);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  playPeriapsis(noteIdx, speedNorm, isAntigrav, pan = 0, combo = 1) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this._lastChimeTime < 0.07) return;
    this._lastChimeTime = now;
    const t0 = this._quantizedTime();

    const idx = noteIdx + Math.round(speedNorm * 4) + Math.min(3, Math.floor(combo / 3));
    const freq = this._noteFreq(idx);
    if (isAntigrav) {
      this._playBell(freq * 1.5, 1.55, 0.115, pan, 3.01, 72, true, t0);
    } else {
      this._playBell(freq, 1.65, 0.125, pan, 2.0, 38, true, t0);
    }
    if (combo >= 4) {
      this._playBell(freq * 2.0, 1.1, 0.045, -pan * 0.6, 2.5, 25, false, t0);
    }
  }

  playGate(noteIndex, pan = 0, combo = 1) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const t0 = this._quantizedTime();
    const f = this._noteFreq(noteIndex);
    this._playBell(f, 2.25, 0.19, pan, 2.0, 55, true, t0);
    this._playBell(f * 1.5, 1.85, 0.085, pan * 0.7, 2.0, 30, true, t0);
    if (combo >= 3) {
      this._playBell(f * 2.0, 1.45, 0.065, -pan * 0.5, 1.5, 22, false, t0);
    }
  }

  playMirrorBounce(noteIndex = 3, pan = 0, combo = 1) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const t0 = this._quantizedTime();
    const f = this._noteFreq(noteIndex + (combo % 4));
    // Diamond-crystal mirror ping + sparkling harmonic reflection
    this._playBell(f * 1.5, 1.35, 0.145, pan, 3.5, 88, true, t0);
    this._playBell(f * 2.0, 0.95, 0.08, -pan * 0.4, 2.0, 42, true, t0);
  }

  playMote(count, pan = 0, combo = 1) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const t0 = this._quantizedTime();
    const f = this._noteFreq(4 + count * 2 + Math.min(2, Math.floor(combo / 4)));
    this._playBell(f, 1.45, 0.145, pan, 3.0, 44, true, t0);
  }

  playSplit(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const t0 = this._quantizedTime();
    const f = this._noteFreq(4);
    this._playBell(f, 1.65, 0.15, pan - 0.30, 2.5, 65, true, t0);
    this._playBell(f * 1.5, 1.65, 0.14, pan + 0.30, 2.5, 65, true, t0);
    this._playBell(f * 2.0, 1.25, 0.07, 0, 3.0, 40, false, t0);
  }

  playWormhole(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = this._quantizedTime();

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t0);
    osc.frequency.exponentialRampToValueAtTime(680, t0 + 0.24);
    osc.frequency.exponentialRampToValueAtTime(210, t0 + 0.56);

    filter.type = 'bandpass';
    filter.Q.value = 4.5;
    filter.frequency.setValueAtTime(280, t0);
    filter.frequency.exponentialRampToValueAtTime(2400, t0 + 0.22);
    filter.frequency.exponentialRampToValueAtTime(420, t0 + 0.56);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.18, t0 + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.64);

    osc.connect(filter);
    filter.connect(env);
    this._connectPanned(env, pan, 0.92, true);
    osc.start(t0);
    osc.stop(t0 + 0.66);
  }

  playPhotonSkim(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const f = this._noteFreq(6);
    this._playBell(f, 1.9, 0.16, pan, 2.5, 96, true);
    this._playBell(f * 1.25, 1.65, 0.11, -pan * 0.5, 3.0, 52, true);
    this._playBell(f * 2.0, 1.25, 0.065, pan * 0.3, 2.0, 35, false);
  }

  playBeaconIgnite(index = 0, pan = 0) {
    const root = this._noteFreq(index * 2);
    this._playBell(root, 2.6, 0.20, pan, 2.0, 48, true);
    this._playBell(root * 1.5, 2.2, 0.13, pan * 0.6, 2.0, 32, true);
    this._playBell(root * 2.0, 1.8, 0.08, -pan * 0.5, 3.0, 26, false);
  }

  playHyperspaceWarp() {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.95);
    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + 0.42);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.95);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
    osc.connect(filter);
    filter.connect(env);
    this._connectPanned(env, 0, 0.95, true);

    const voice = { env, oscs: [osc], startTime: now };
    this._scheduledVoices.add(voice);
    osc.onended = () => this._scheduledVoices.delete(voice);

    osc.start(now);
    osc.stop(now + 1.05);

    [0, 4, 7].forEach((n, i) => {
      const when = now + i * 0.085;
      this._playBell(this._noteFreq(n) * 1.5, 1.8, 0.085, (i - 1) * 0.5, 2.0, 30, true, when, true);
    });
  }

  playSectorComplete() {
    if (!this.initialized || this.muted || !this.ctx) return;
    const baseTime = this._quantizedTime();
    const chordIdx = [0, 2, 4, 6, 7, 9, 11];
    chordIdx.forEach((nIdx, step) => {
      const when = baseTime + step * 0.105;
      const f = this._noteFreq(nIdx);
      const pan = (step / (chordIdx.length - 1)) * 1.2 - 0.6;
      this._playBell(f, 3.4, 0.145, pan, 2.0, 36, true, when, true);
      if (step === chordIdx.length - 1) {
        this._playBell(f * 2.0, 3.6, 0.085, 0, 2.0, 24, true, when, true);
      }
    });
  }

  /** Soft, musical descending crystalline fade when a probe flight fails or escapes */
  playFlightFailed(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const baseTime = this._quantizedTime();
    const degrees = [4, 2, 0];
    const gains = [0.072, 0.056, 0.044];
    degrees.forEach((deg, step) => {
      const when = baseTime + step * 0.115;
      const f = this._noteFreq(deg);
      const notePan = Math.max(-0.75, Math.min(0.75, pan + (1 - step) * 0.18));
      this._playBell(f, 1.45, gains[step], notePan, 2.0, 14, true, when, true);
    });
  }

  playEventHorizon(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.75);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.80);
    osc.connect(env);
    this._connectPanned(env, pan, 0.82, false);
    osc.start(now);
    osc.stop(now + 0.84);
  }

  playImpact(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.22);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(env);
    this._connectPanned(env, pan, 0.35, false);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playUiTick(pitch = 660) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(env);
    env.connect(this.dryGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}
