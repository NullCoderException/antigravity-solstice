/**
 * ANTIGRAVITY: SOLSTICE — Celestia Procedural Web Audio Synthesizer
 *
 * 100% real-time Web Audio API synthesis (zero external audio files):
 *  - Procedural stereo cosmic hall convolution reverb
 *  - Dynamic ambient space pad reacting to system energy
 *  - 4 switchable celestial scales (Solstice Lydian, Winter Pentatonic, Kepler Minor, Cosmic Dorian)
 *  - FM glass-harp periapsis chimes (distinct golden vs. crystalline antigravity timbres!)
 *  - Harmonic gates, wormhole sweeps, crystal prism fifths, photon-sphere boosts,
 *    event-horizon time dilation drops, and Solstice Constellation victory arpeggios.
 */

const SCALES = {
  solstice: {
    name: 'Solstice Lydian',
    notes: [261.63, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    drone: [130.81, 196.00, 246.94], // C3, G3, B3 (warm Lydian maj7)
  },
  winter: {
    name: 'Winter Pentatonic',
    notes: [293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00, 987.77, 1174.66],
    drone: [146.83, 220.00, 293.66], // D3, A3, D4
  },
  kepler: {
    name: 'Kepler Minor',
    notes: [220.00, 246.94, 261.63, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 659.25, 783.99],
    drone: [110.00, 164.81, 220.00], // A2, E3, A3
  },
  dorian: {
    name: 'Cosmic Dorian',
    notes: [293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 698.46, 880.00],
    drone: [146.83, 220.00, 261.63], // D3, A3, C4
  },
};

export class CelestiaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.reverbGain = null;
    this.dryGain = null;
    this.droneGain = null;
    this.droneFilter = null;
    this.droneOscs = [];

    this.scaleKey = 'solstice';
    this.muted = false;
    this.volume = 0.65;
    this.initialized = false;
    this._lastChimeTime = 0;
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
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;

      // Soft limiter compressor to keep rich chord stacks silky smooth
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.2;

      this.dryGain = ctx.createGain();
      this.dryGain.gain.value = 0.72;

      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this._buildHallImpulse(ctx, 2.9, 2.6);
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.48;

      this.dryGain.connect(comp);
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(comp);
      comp.connect(this.master);
      this.master.connect(ctx.destination);

      this._startAmbientDrone();
      this.initialized = true;
    } catch {
      // Headless or audio-restricted environment: fail silently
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
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.015)));
        const white = (Math.random() * 2 - 1);
        // Gentle low-pass smoothing for warm cosmic hall tail
        lp = lp * 0.65 + white * 0.35;
        data[i] = lp * env * 0.45;
      }
    }
    return buf;
  }

  _startAmbientDrone() {
    const ctx = this.ctx;
    if (!ctx) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.9;

    // Slow breathing LFO on drone cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const dGain = ctx.createGain();
    dGain.gain.value = 0.055;

    filter.connect(dGain);
    dGain.connect(this.reverb);
    dGain.connect(this.dryGain);

    this.droneFilter = filter;
    this.droneGain = dGain;
    this.droneOscs = [];

    const freqs = SCALES[this.scaleKey].drone;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 5.5;
      const vGain = ctx.createGain();
      vGain.gain.value = idx === 0 ? 0.55 : 0.25;
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start();
      this.droneOscs.push(osc);
    });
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
        osc.frequency.setTargetAtTime(freqs[idx], now, 0.8);
      }
    });
  }

  setMuted(muted) {
    this.muted = muted;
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

  _connectPanned(node, pan = 0, wetMix = 0.7) {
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
    } else {
      node.connect(this.dryGain);
      if (wetMix > 0) node.connect(this.reverb);
    }
  }

  /** Crystalline FM glass-harp / celesta voice */
  _playBell(freq, duration = 1.6, gainLevel = 0.16, pan = 0, harmonicRatio = 2.0, modIndex = 45) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * harmonicRatio, now);
    modGain.gain.setValueAtTime(modIndex, now);
    modGain.gain.exponentialRampToValueAtTime(0.5, now + duration * 0.45);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    this._connectPanned(env, pan, 0.85);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + duration + 0.05);
    mod.stop(now + duration + 0.05);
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
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.35);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(env);
    this._connectPanned(env, pan, 0.5);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  playPeriapsis(noteIdx, speedNorm, isAntigrav, pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this._lastChimeTime < 0.075) return; // gentle polyphony throttle
    this._lastChimeTime = now;

    const idx = noteIdx + Math.round(speedNorm * 4);
    const freq = this._noteFreq(idx);
    if (isAntigrav) {
      // Crystalline inverted-harmonic shimmer for Antigravity repulsion!
      this._playBell(freq * 1.5, 1.4, 0.11, pan, 3.01, 70);
    } else {
      // Warm golden celesta bell for Gravity slingshot
      this._playBell(freq, 1.5, 0.12, pan, 2.0, 36);
    }
  }

  playGate(noteIndex, pan = 0) {
    const f = this._noteFreq(noteIndex);
    this._playBell(f, 2.1, 0.19, pan, 2.0, 55);
    this._playBell(f * 2.0, 1.4, 0.07, pan, 1.5, 25);
  }

  playMote(count, pan = 0) {
    const f = this._noteFreq(5 + count * 2);
    this._playBell(f, 1.3, 0.14, pan, 3.0, 42);
  }

  playSplit(pan = 0) {
    const f = this._noteFreq(4);
    this._playBell(f, 1.5, 0.15, pan - 0.25, 2.5, 65);
    this._playBell(f * 1.5, 1.5, 0.14, pan + 0.25, 2.5, 65);
  }

  playWormhole(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.24);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.55);

    filter.type = 'bandpass';
    filter.Q.value = 4.5;
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.55);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    osc.connect(filter);
    filter.connect(env);
    this._connectPanned(env, pan, 0.9);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  playPhotonSkim(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const f = this._noteFreq(6);
    this._playBell(f, 1.8, 0.15, pan, 2.5, 95);
    this._playBell(f * 1.25, 1.5, 0.10, -pan * 0.5, 3.0, 50);
  }

  playBeaconIgnite(index = 0, pan = 0) {
    const root = this._noteFreq(index * 2);
    this._playBell(root, 2.4, 0.20, pan, 2.0, 48);
    this._playBell(root * 1.5, 2.0, 0.12, pan, 2.0, 30);
  }

  playSectorComplete() {
    if (!this.initialized || this.muted || !this.ctx) return;
    const chordIdx = [0, 2, 4, 6, 7, 9];
    chordIdx.forEach((nIdx, step) => {
      setTimeout(() => {
        const f = this._noteFreq(nIdx);
        const pan = (step / (chordIdx.length - 1)) * 1.1 - 0.55;
        this._playBell(f, 3.2, 0.15, pan, 2.0, 38);
      }, step * 115);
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
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.72);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    osc.connect(env);
    this._connectPanned(env, pan, 0.8);
    osc.start(now);
    osc.stop(now + 0.82);
  }

  playImpact(pan = 0) {
    if (!this.initialized || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(env);
    this._connectPanned(env, pan, 0.35);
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
