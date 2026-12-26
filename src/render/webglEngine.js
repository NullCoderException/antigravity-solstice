/**
 * ANTIGRAVITY: SOLSTICE — Multi-Pass WebGL2 HDR Rendering Engine
 *
 * Manages:
 *  - Offscreen HDR scene FBO (RGBA16F when supported, graceful RGBA8 fallback)
 *  - Dual-scale Kawase Bloom FBO pyramid
 *  - Pass 1: Relativistic Spacetime & Gravitational Lensing background
 *  - Pass 2: Procedural Celestial Bodies, Black Holes, Repulsors, Wormholes, Prisms, Beacons
 *  - Pass 3: Glowing HDR Ribbon Trails + 4,096 GPU Particle Pool
 *  - Pass 4: ACES Filmic Composite + Dynamic Chromatic Aberration + Camera Shake
 */

import { BODY_TYPES, SPECTRAL_PALETTES, WORMHOLE_COLORS } from '../sim/constants.js';
import {
  FULLSCREEN_VERT,
  SPACETIME_FRAG,
  BODY_VERT,
  BODY_FRAG,
  TRAIL_VERT,
  TRAIL_FRAG,
  PARTICLE_VERT,
  PARTICLE_FRAG,
  BRIGHT_FRAG,
  BLUR_FRAG,
  COMPOSITE_FRAG,
} from './shaders.js';

const MAX_PARTICLES = 4096;
const MAX_TRAIL_VERTS = 24000;

export class WebGLEngine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true, // enables crisp 1-click Postcard PNG export
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL2 is required to run ANTIGRAVITY: SOLSTICE.');
    }
    this.gl = gl;
    this.floatExt = gl.getExtension('EXT_color_buffer_float');
    this.linearFloatExt = gl.getExtension('OES_texture_float_linear');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = 1;
    this.height = 1;

    // Visual toggles & FX state
    this.gridOpacity = 0.85;
    this.contourOpacity = 0.75;
    this.bloomStrength = 0.82;
    this.aberration = 0.0;
    this.shake = 0.0;

    // Pre-allocated uniform arrays (zero per-frame GC)
    this._bodyPosMass = new Float32Array(24 * 4);
    this._bodyMeta = new Float32Array(24 * 4);
    this._windA = new Float32Array(4 * 4);
    this._windB = new Float32Array(4 * 4);

    // Trail dynamic mesh buffers: 8 floats per vertex (x,y, nx,ny, hw, side, alpha, r,g,b -> 10 floats!)
    this._trailData = new Float32Array(MAX_TRAIL_VERTS * 10);

    // Particle pool (struct-of-arrays for cache locality & zero GC)
    this._pActive = new Uint8Array(MAX_PARTICLES);
    this._pX = new Float32Array(MAX_PARTICLES);
    this._pY = new Float32Array(MAX_PARTICLES);
    this._pVx = new Float32Array(MAX_PARTICLES);
    this._pVy = new Float32Array(MAX_PARTICLES);
    this._pAge = new Float32Array(MAX_PARTICLES);
    this._pLife = new Float32Array(MAX_PARTICLES);
    this._pSize = new Float32Array(MAX_PARTICLES);
    this._pDrag = new Float32Array(MAX_PARTICLES);
    this._pR = new Float32Array(MAX_PARTICLES);
    this._pG = new Float32Array(MAX_PARTICLES);
    this._pB = new Float32Array(MAX_PARTICLES);
    this._pCursor = 0;
    this._particleGpuData = new Float32Array(MAX_PARTICLES * 7); // x,y, size, r,g,b,a

    this._initPrograms();
    this._initGeometry();
    this._fbos = {};
    this.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }

  _compileShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`GLSL compile error:\n${log}`);
    }
    return shader;
  }

  _linkProgram(vertSrc, fragSrc) {
    const gl = this.gl;
    const vs = this._compileShader(gl.VERTEX_SHADER, vertSrc);
    const fs = this._compileShader(gl.FRAGMENT_SHADER, fragSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error(`GLSL link error:\n${log}`);
    }
    return prog;
  }

  _getUniforms(prog, names) {
    const gl = this.gl;
    const map = {};
    for (const n of names) map[n] = gl.getUniformLocation(prog, n);
    return map;
  }

  _initPrograms() {
    this.progSpace = this._linkProgram(FULLSCREEN_VERT, SPACETIME_FRAG);
    this.uSpace = this._getUniforms(this.progSpace, [
      'uResolution', 'uCamPos', 'uCamZoom', 'uTime', 'uGridOpacity', 'uContourOpacity',
      'uBodyCount', 'uBodyPosMass', 'uBodyMeta', 'uWindCount', 'uWindA', 'uWindB',
    ]);

    this.progBody = this._linkProgram(BODY_VERT, BODY_FRAG);
    this.uBody = this._getUniforms(this.progBody, [
      'uResolution', 'uCamPos', 'uCamZoom', 'uCenter', 'uQuadRadius',
      'uKind', 'uTime', 'uBodyRadiusRatio', 'uColorCore', 'uColorMid', 'uColorGlow', 'uParams',
    ]);

    this.progTrail = this._linkProgram(TRAIL_VERT, TRAIL_FRAG);
    this.uTrail = this._getUniforms(this.progTrail, ['uResolution', 'uCamPos', 'uCamZoom']);

    this.progParticle = this._linkProgram(PARTICLE_VERT, PARTICLE_FRAG);
    this.uParticle = this._getUniforms(this.progParticle, ['uResolution', 'uCamPos', 'uCamZoom', 'uDpr']);

    this.progBright = this._linkProgram(FULLSCREEN_VERT, BRIGHT_FRAG);
    this.uBright = this._getUniforms(this.progBright, ['uScene', 'uThreshold']);

    this.progBlur = this._linkProgram(FULLSCREEN_VERT, BLUR_FRAG);
    this.uBlur = this._getUniforms(this.progBlur, ['uTex', 'uTexelSize', 'uSpread']);

    this.progComposite = this._linkProgram(FULLSCREEN_VERT, COMPOSITE_FRAG);
    this.uComposite = this._getUniforms(this.progComposite, [
      'uScene', 'uBloom1', 'uBloom2', 'uBloomStrength', 'uAberration', 'uTime',
    ]);
  }

  _initGeometry() {
    const gl = this.gl;
    this.emptyVao = gl.createVertexArray();

    // Trail VAO/VBO (10 floats = 40 bytes per vertex)
    this.trailVao = gl.createVertexArray();
    this.trailVbo = gl.createBuffer();
    gl.bindVertexArray(this.trailVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.trailVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this._trailData.byteLength, gl.DYNAMIC_DRAW);
    const tStride = 10 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, tStride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, tStride, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, tStride, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, tStride, 20);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, tStride, 24);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, tStride, 28);

    // Particle VAO/VBO (7 floats = 28 bytes per vertex)
    this.particleVao = gl.createVertexArray();
    this.particleVbo = gl.createBuffer();
    gl.bindVertexArray(this.particleVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.particleVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this._particleGpuData.byteLength, gl.DYNAMIC_DRAW);
    const pStride = 7 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, pStride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, pStride, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, pStride, 12);

    gl.bindVertexArray(null);
  }

  _createFbo(w, h) {
    const gl = this.gl;
    const useHalfFloat = Boolean(this.floatExt);
    const internalFormat = useHalfFloat ? gl.RGBA16F : gl.RGBA8;
    const type = useHalfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const filter = (!useHalfFloat || this.linearFloatExt) ? gl.LINEAR : gl.NEAREST;

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE && useHalfFloat) {
      // Fallback safely to RGBA8 if RGBA16F attachment isn't supported on this driver
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, w, h };
  }

  _destroyFbos() {
    const gl = this.gl;
    for (const key in this._fbos) {
      const f = this._fbos[key];
      if (!f) continue;
      gl.deleteFramebuffer(f.fbo);
      gl.deleteTexture(f.tex);
    }
    this._fbos = {};
  }

  resize(cssWidth, cssHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(2, Math.floor(cssWidth * this.dpr));
    this.height = Math.max(2, Math.floor(cssHeight * this.dpr));
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this._destroyFbos();
    const w2 = Math.max(2, Math.floor(this.width / 2));
    const h2 = Math.max(2, Math.floor(this.height / 2));
    const w4 = Math.max(2, Math.floor(this.width / 4));
    const h4 = Math.max(2, Math.floor(this.height / 4));

    this._fbos.scene = this._createFbo(this.width, this.height);
    this._fbos.bloomA = this._createFbo(w2, h2);
    this._fbos.bloomB = this._createFbo(w2, h2);
    this._fbos.bloomC = this._createFbo(w4, h4);
    this._fbos.bloomD = this._createFbo(w4, h4);
  }

  /** Spawn a burst of GPU particles */
  spawnParticles(x, y, count, opts = {}) {
    const {
      speedMin = 25,
      speedMax = 140,
      angle = 0,
      spread = Math.PI * 2,
      lifeMin = 0.35,
      lifeMax = 1.05,
      sizeMin = 4,
      sizeMax = 12,
      drag = 0.96,
      color = [1.0, 0.86, 0.52],
    } = opts;

    for (let i = 0; i < count; i++) {
      const idx = this._pCursor;
      this._pCursor = (this._pCursor + 1) % MAX_PARTICLES;

      const a = angle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this._pActive[idx] = 1;
      this._pX[idx] = x + (Math.random() - 0.5) * 4;
      this._pY[idx] = y + (Math.random() - 0.5) * 4;
      this._pVx[idx] = Math.cos(a) * spd;
      this._pVy[idx] = Math.sin(a) * spd;
      this._pAge[idx] = 0;
      this._pLife[idx] = lifeMin + Math.random() * (lifeMax - lifeMin);
      this._pSize[idx] = sizeMin + Math.random() * (sizeMax - sizeMin);
      this._pDrag[idx] = drag;
      const jitter = 0.85 + Math.random() * 0.3;
      this._pR[idx] = color[0] * jitter;
      this._pG[idx] = color[1] * jitter;
      this._pB[idx] = color[2] * jitter;
    }
  }

  triggerPulse(aberrationAmt = 0.008, shakeAmt = 5.0) {
    this.aberration = Math.max(this.aberration, aberrationAmt);
    this.shake = Math.max(this.shake, shakeAmt);
  }

  clearParticles() {
    this._pActive.fill(0);
  }

  updateParticles(dt) {
    this.aberration = Math.max(0, this.aberration - dt * 0.022);
    this.shake = Math.max(0, this.shake - dt * 18.0);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (!this._pActive[i]) continue;
      this._pAge[i] += dt;
      if (this._pAge[i] >= this._pLife[i]) {
        this._pActive[i] = 0;
        continue;
      }
      const d = Math.pow(this._pDrag[i], dt * 60);
      this._pVx[i] *= d;
      this._pVy[i] *= d;
      this._pX[i] += this._pVx[i] * dt;
      this._pY[i] += this._pVy[i] * dt;
    }
  }

  /** Build ribbon triangles into `_trailData` for a polyline of points */
  _appendRibbon(points, baseHalfWidth, colorFn, maxVerts, offset) {
    const out = this._trailData;
    let v = offset;
    const n = points.length;
    if (n < 2) return v;

    let runStart = 0;
    while (runStart < n) {
      if (points[runStart].break) {
        runStart++;
        continue;
      }
      let runEnd = runStart;
      while (runEnd < n && !points[runEnd].break) runEnd++;
      const segLen = runEnd - runStart;

      if (segLen >= 2) {
        for (let i = 0; i < segLen - 1; i++) {
          if (v + 6 > maxVerts) return v;
          const p0 = points[runStart + i];
          const p1 = points[runStart + i + 1];
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const len = Math.hypot(dx, dy);
          if (len < 0.01) continue;
          const nx = -dy / len;
          const ny = dx / len;

          const t0 = (runStart + i) / Math.max(1, n - 1);
          const t1 = (runStart + i + 1) / Math.max(1, n - 1);
          const hw0 = baseHalfWidth * (0.25 + 0.75 * t0);
          const hw1 = baseHalfWidth * (0.25 + 0.75 * t1);
          const a0 = Math.pow(t0, 1.35);
          const a1 = Math.pow(t1, 1.35);

          const c0 = colorFn(p0, t0);
          const c1 = colorFn(p1, t1);

          // Triangle 1: (p0,-1), (p0,+1), (p1,-1)
          v = this._writeTrailVert(out, v, p0.x, p0.y, nx, ny, hw0, -1, a0, c0);
          v = this._writeTrailVert(out, v, p0.x, p0.y, nx, ny, hw0,  1, a0, c0);
          v = this._writeTrailVert(out, v, p1.x, p1.y, nx, ny, hw1, -1, a1, c1);
          // Triangle 2: (p0,+1), (p1,+1), (p1,-1)
          v = this._writeTrailVert(out, v, p0.x, p0.y, nx, ny, hw0,  1, a0, c0);
          v = this._writeTrailVert(out, v, p1.x, p1.y, nx, ny, hw1,  1, a1, c1);
          v = this._writeTrailVert(out, v, p1.x, p1.y, nx, ny, hw1, -1, a1, c1);
        }
      }
      runStart = runEnd + 1;
    }
    return v;
  }

  _writeTrailVert(out, vIdx, x, y, nx, ny, hw, side, alpha, col) {
    const o = vIdx * 10;
    out[o] = x;
    out[o + 1] = y;
    out[o + 2] = nx;
    out[o + 3] = ny;
    out[o + 4] = hw;
    out[o + 5] = side;
    out[o + 6] = alpha;
    out[o + 7] = col[0];
    out[o + 8] = col[1];
    out[o + 9] = col[2];
    return vIdx + 1;
  }

  /** Render the complete multi-pass HDR frame */
  render(world, camera, time) {
    const gl = this.gl;
    const shakeX = this.shake > 0.05 ? (Math.random() - 0.5) * this.shake : 0;
    const shakeY = this.shake > 0.05 ? (Math.random() - 0.5) * this.shake : 0;
    const camX = camera.x + shakeX;
    const camY = camera.y + shakeY;
    const camZoom = camera.zoom * this.dpr;
    const resW = this.width;
    const resH = this.height;

    // ─── PASS 1: Render Scene to HDR Offscreen FBO ──────────────────────────
    gl.bindFramebuffer(gl.FRAMEBUFFER, this._fbos.scene.fbo);
    gl.viewport(0, 0, resW, resH);
    gl.disable(gl.BLEND);

    gl.useProgram(this.progSpace);
    gl.uniform2f(this.uSpace.uResolution, resW, resH);
    gl.uniform2f(this.uSpace.uCamPos, camX, camY);
    gl.uniform1f(this.uSpace.uCamZoom, camZoom);
    gl.uniform1f(this.uSpace.uTime, time);
    gl.uniform1f(this.uSpace.uGridOpacity, this.gridOpacity);
    gl.uniform1f(this.uSpace.uContourOpacity, this.contourOpacity);

    // Populate massive bodies for lensing & spacetime grid
    let bCount = 0;
    for (let i = 0; i < world.bodies.length && bCount < 24; i++) {
      const b = world.bodies[i];
      if (b.mass === 0) continue;
      const o = bCount * 4;
      this._bodyPosMass[o] = b.x;
      this._bodyPosMass[o + 1] = b.y;
      this._bodyPosMass[o + 2] = b.mass;
      this._bodyPosMass[o + 3] = b.radius;

      let typeCode = 0;
      if (b.type === BODY_TYPES.BLACK_HOLE) typeCode = 1;
      else if (b.type === BODY_TYPES.REPULSOR) typeCode = 2;
      else if (b.type === BODY_TYPES.WELL) typeCode = 3;
      else if (b.type === BODY_TYPES.PLANET) typeCode = 4;
      this._bodyMeta[o] = typeCode;
      this._bodyMeta[o + 1] = b.softening;
      bCount++;
    }
    gl.uniform1i(this.uSpace.uBodyCount, bCount);
    gl.uniform4fv(this.uSpace.uBodyPosMass, this._bodyPosMass);
    gl.uniform4fv(this.uSpace.uBodyMeta, this._bodyMeta);

    // Populate solar wind zones
    const wCount = Math.min(world.winds.length, 4);
    for (let i = 0; i < wCount; i++) {
      const w = world.winds[i];
      const o = i * 4;
      this._windA[o] = w.x;
      this._windA[o + 1] = w.y;
      this._windA[o + 2] = w.width * 0.5;
      this._windA[o + 3] = w.height * 0.5;
      this._windB[o] = w.angle;
      this._windB[o + 1] = w.strength;
    }
    gl.uniform1i(this.uSpace.uWindCount, wCount);
    gl.uniform4fv(this.uSpace.uWindA, this._windA);
    gl.uniform4fv(this.uSpace.uWindB, this._windB);

    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ─── PASS 2: HDR Trails (Orbiting Bodies + Active Probes) ───────────────
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // Additive HDR glow for light trails

    let trailVerts = 0;

    // Subtle orbit trails for dynamic bodies
    for (const b of world.bodies) {
      if (!b.dynamic || b.trail.length < 2) continue;
      const pal = SPECTRAL_PALETTES[b.spectral] || SPECTRAL_PALETTES.gold;
      trailVerts = this._appendRibbon(
        b.trail,
        Math.max(3.5, b.radius * 0.24),
        (_pt, t) => [pal.mid[0] * 0.45 * t, pal.mid[1] * 0.45 * t, pal.mid[2] * 0.45 * t],
        MAX_TRAIL_VERTS,
        trailVerts
      );
    }

    // Active probe ribbons (velocity + antigravity + prism chromatic color mapping!)
    for (const p of world.probes) {
      if (p.trail.length < 2) continue;
      const hue = p.hueShift || 0;
      const fade = p.alive ? 1.0 : 0.45;
      trailVerts = this._appendRibbon(
        p.trail,
        8.5,
        (pt) => {
          const speedNorm = Math.min(1, Math.max(0, ((pt.speed || 220) - 160) / 340));
          const anti = pt.antigrav || 0;
          // Gold -> Sapphire/Cyan at high speed -> Mint-Emerald in Antigravity field
          let r = 1.0 - speedNorm * 0.52 + hue * 0.65;
          let g = 0.84 + speedNorm * 0.14 - Math.abs(hue) * 0.12;
          let b = 0.44 + speedNorm * 0.56 - hue * 0.45;
          r = r * (1 - anti * 0.65) + 0.22 * anti;
          g = g * (1 - anti * 0.1) + 0.98 * anti;
          b = b * (1 - anti * 0.15) + 0.82 * anti;
          return [Math.max(0.1, r) * 1.15 * fade, Math.max(0.1, g) * 1.15 * fade, Math.max(0.1, b) * 1.15 * fade];
        },
        MAX_TRAIL_VERTS,
        trailVerts
      );
    }

    if (trailVerts > 0) {
      gl.useProgram(this.progTrail);
      gl.uniform2f(this.uTrail.uResolution, resW, resH);
      gl.uniform2f(this.uTrail.uCamPos, camX, camY);
      gl.uniform1f(this.uTrail.uCamZoom, camZoom);
      gl.bindVertexArray(this.trailVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.trailVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this._trailData.subarray(0, trailVerts * 10));
      gl.drawArrays(gl.TRIANGLES, 0, trailVerts);
    }

    // ─── PASS 3: Procedural Celestial Bodies, Relays & Beacons ──────────────
    gl.useProgram(this.progBody);
    gl.uniform2f(this.uBody.uResolution, resW, resH);
    gl.uniform2f(this.uBody.uCamPos, camX, camY);
    gl.uniform1f(this.uBody.uCamZoom, camZoom);
    gl.uniform1f(this.uBody.uTime, time);
    gl.bindVertexArray(this.emptyVao);

    // Find primary light source for planet shading
    const primaryStar = world.bodies.find(b => b.type === BODY_TYPES.STAR) || { x: 0, y: 0 };

    // Draw bodies (standard alpha blend so black holes & planets cleanly occlude background!)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    for (let i = 0; i < world.bodies.length; i++) {
      const b = world.bodies[i];
      const pal = SPECTRAL_PALETTES[b.spectral] || SPECTRAL_PALETTES.gold;
      let kind = 0;
      let quadMult = 3.2;
      let p1 = b.spin || 0.5;
      let lightAng = Math.atan2(primaryStar.y - b.y, primaryStar.x - b.x);

      if (b.type === BODY_TYPES.STAR) { kind = 0; quadMult = 3.4; }
      else if (b.type === BODY_TYPES.BLACK_HOLE) { kind = 1; quadMult = 3.9; p1 = b.spin || 1.3; }
      else if (b.type === BODY_TYPES.REPULSOR) { kind = 2; quadMult = 3.6; p1 = Math.abs(b.mass) / 2.2; }
      else if (b.type === BODY_TYPES.WELL) { kind = 3; quadMult = 3.5; p1 = Math.abs(b.mass) / 2.2; }
      else if (b.type === BODY_TYPES.PLANET) { kind = 4; quadMult = 1.65; }
      else if (b.type === BODY_TYPES.ASTEROID) { kind = 5; quadMult = 1.45; }

      const quadR = b.radius * quadMult;
      gl.uniform2f(this.uBody.uCenter, b.x, b.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, kind);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, b.radius / quadR);
      gl.uniform3fv(this.uBody.uColorCore, pal.core);
      gl.uniform3fv(this.uBody.uColorMid, pal.mid);
      gl.uniform3fv(this.uBody.uColorGlow, pal.glow);
      gl.uniform4f(this.uBody.uParams, p1, 0, i * 3.17 + 1.3, lightAng);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Wormholes
    for (let i = 0; i < world.wormholes.length; i++) {
      const wh = world.wormholes[i];
      const wc = WORMHOLE_COLORS[wh.colorIndex % WORMHOLE_COLORS.length].rgb;
      const quadR = wh.radius * 2.5;
      gl.uniform2f(this.uBody.uCenter, wh.x, wh.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, 6);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, wh.radius / quadR);
      gl.uniform3f(this.uBody.uColorCore, 0.96, 0.98, 1.0);
      gl.uniform3fv(this.uBody.uColorMid, wc);
      gl.uniform3f(this.uBody.uColorGlow, wc[0] * 0.7, wc[1] * 0.7, wc[2] * 0.9);
      gl.uniform4f(this.uBody.uParams, 0, wh.flashTime, i * 2.1, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Crystal Splitters
    for (let i = 0; i < world.splitters.length; i++) {
      const sp = world.splitters[i];
      const quadR = sp.radius * 2.6;
      gl.uniform2f(this.uBody.uCenter, sp.x, sp.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, 7);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, sp.radius / quadR);
      gl.uniform3f(this.uBody.uColorCore, 1.0, 1.0, 1.0);
      gl.uniform3f(this.uBody.uColorMid, 0.68, 0.90, 1.0);
      gl.uniform3f(this.uBody.uColorGlow, 0.45, 0.75, 1.0);
      gl.uniform4f(this.uBody.uParams, 0, sp.flashTime, i * 1.9, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Solstice Beacons (additive glow boost when ignited!)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    for (let i = 0; i < world.beacons.length; i++) {
      const bc = world.beacons[i];
      const quadR = bc.radius * (bc.ignited ? 4.4 : 2.9);
      gl.uniform2f(this.uBody.uCenter, bc.x, bc.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, 8);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, bc.radius / quadR);
      gl.uniform3f(this.uBody.uColorCore, 1.0, 0.98, 0.88);
      gl.uniform3f(this.uBody.uColorMid, 1.0, 0.82, 0.36);
      gl.uniform3f(this.uBody.uColorGlow, 1.0, 0.58, 0.22);
      gl.uniform4f(this.uBody.uParams, bc.ignited ? 1.0 : 0.0, 0, bc.pulsePhase, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Stardust Motes
    for (let i = 0; i < world.motes.length; i++) {
      const m = world.motes[i];
      if (m.collected) continue;
      const quadR = m.radius * 2.15;
      gl.uniform2f(this.uBody.uCenter, m.x, m.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, 9);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, m.radius / quadR);
      gl.uniform3f(this.uBody.uColorCore, 1.0, 0.98, 0.90);
      gl.uniform3f(this.uBody.uColorMid, 0.45, 0.95, 1.0);
      gl.uniform3f(this.uBody.uColorGlow, 0.20, 0.65, 1.0);
      gl.uniform4f(this.uBody.uParams, 0, 0, m.phase, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Emitters & Active Probe Heads
    for (let i = 0; i < world.emitters.length; i++) {
      const em = world.emitters[i];
      const quadR = 46;
      gl.uniform2f(this.uBody.uCenter, em.x, em.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, 10);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, 15 / quadR);
      gl.uniform3f(this.uBody.uColorCore, 1.0, 0.96, 0.85);
      gl.uniform3f(this.uBody.uColorMid, 1.0, 0.80, 0.38);
      gl.uniform3f(this.uBody.uColorGlow, 0.35, 0.78, 1.0);
      gl.uniform4f(this.uBody.uParams, 0, 0, i, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    for (const p of world.probes) {
      if (!p.alive) continue;
      const quadR = 32;
      gl.uniform2f(this.uBody.uCenter, p.x, p.y);
      gl.uniform1f(this.uBody.uQuadRadius, quadR);
      gl.uniform1i(this.uBody.uKind, 9);
      gl.uniform1f(this.uBody.uBodyRadiusRatio, 10 / quadR);
      gl.uniform3f(this.uBody.uColorCore, 1.0, 1.0, 1.0);
      gl.uniform3f(this.uBody.uColorMid, 1.0, 0.88, 0.56);
      gl.uniform3f(this.uBody.uColorGlow, 0.42, 0.88, 1.0);
      gl.uniform4f(this.uBody.uParams, 0, 0, p.id * 0.7, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // ─── PASS 3B: GPU Additive Particles ────────────────────────────────────
    let pCount = 0;
    const pOut = this._particleGpuData;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (!this._pActive[i]) continue;
      const lifeRatio = 1.0 - this._pAge[i] / this._pLife[i];
      const o = pCount * 7;
      pOut[o] = this._pX[i];
      pOut[o + 1] = this._pY[i];
      pOut[o + 2] = this._pSize[i] * (0.4 + 0.6 * lifeRatio);
      pOut[o + 3] = this._pR[i];
      pOut[o + 4] = this._pG[i];
      pOut[o + 5] = this._pB[i];
      pOut[o + 6] = lifeRatio * lifeRatio;
      pCount++;
    }

    if (pCount > 0) {
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(this.progParticle);
      gl.uniform2f(this.uParticle.uResolution, resW, resH);
      gl.uniform2f(this.uParticle.uCamPos, camX, camY);
      gl.uniform1f(this.uParticle.uCamZoom, camZoom);
      gl.uniform1f(this.uParticle.uDpr, this.dpr);
      gl.bindVertexArray(this.particleVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.particleVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pOut.subarray(0, pCount * 7));
      gl.drawArrays(gl.POINTS, 0, pCount);
    }

    // ─── PASS 4: Multi-Scale HDR Bloom + ACES Filmic Composite ──────────────
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.emptyVao);

    // 4A. Bright pass -> bloomA (1/2 res)
    const bA = this._fbos.bloomA;
    const bB = this._fbos.bloomB;
    const bC = this._fbos.bloomC;
    const bD = this._fbos.bloomD;

    gl.bindFramebuffer(gl.FRAMEBUFFER, bA.fbo);
    gl.viewport(0, 0, bA.w, bA.h);
    gl.useProgram(this.progBright);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._fbos.scene.tex);
    gl.uniform1i(this.uBright.uScene, 0);
    gl.uniform1f(this.uBright.uThreshold, 0.62);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 4B. Kawase blur pass 1: bloomA -> bloomB (1/2 res)
    gl.useProgram(this.progBlur);
    this._runBlurPass(bA, bB, 1.35);
    // Downsample blur: bloomB -> bloomC (1/4 res)
    this._runBlurPass(bB, bC, 1.85);
    // Wide bloom pass: bloomC -> bloomD (1/4 res)
    this._runBlurPass(bC, bD, 2.75);
    // Final wide refine: bloomD -> bloomC (1/4 res)
    this._runBlurPass(bD, bC, 3.4);

    // 4C. Final ACES Filmic composite to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, resW, resH);
    gl.useProgram(this.progComposite);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._fbos.scene.tex);
    gl.uniform1i(this.uComposite.uScene, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bB.tex);
    gl.uniform1i(this.uComposite.uBloom1, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, bC.tex);
    gl.uniform1i(this.uComposite.uBloom2, 2);

    gl.uniform1f(this.uComposite.uBloomStrength, this.bloomStrength);
    gl.uniform1f(this.uComposite.uAberration, this.aberration);
    gl.uniform1f(this.uComposite.uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  _runBlurPass(src, dst, spread) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, dst.w, dst.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(this.uBlur.uTex, 0);
    gl.uniform2f(this.uBlur.uTexelSize, 1.0 / src.w, 1.0 / src.h);
    gl.uniform1f(this.uBlur.uSpread, spread);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
