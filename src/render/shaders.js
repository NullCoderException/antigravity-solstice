/**
 * ANTIGRAVITY: SOLSTICE — Custom GLSL ES 3.00 Psychedelic HDR Shader Library (v2.0)
 *
 * 4-Pass Multi-Scale HDR WebGL2 Pipeline:
 *  - Pass 1: Audio-Reactive Volumetric Aurora Nebula, Chromatic Gravitational Lensing Starfield,
 *            Propagating Gravitational Wave Ripples, Warped Geodesic Grid & Equipotential Contours
 *  - Pass 2: Unified Procedural Celestial Shader (Plasma Stars, Gargantua-Grade Black Holes,
 *            Sacred-Geometry Antigravity Repulsors, Sapphire Vortex Wells, Lit 3D Planets,
 *            Obsidian Crystal Monoliths, Einstein-Rosen Wormholes, Iridescent Prisms,
 *            Solstice Astrolabe Beacons, Stardust Motes, Harmonic Pulsars with Polar Jets)
 *  - Pass 3: Liquid-Plasma HDR Ribbon Trails & Star-Flare GPU Particle System
 *  - Pass 4: Dual-Kawase Multi-Scale Bloom, Vibrance-Preserving ACES Filmic Tone Map,
 *            Dynamic Chromatic Aberration & Hyperspace Warp Composite
 */

export const FULLSCREEN_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

/**
 * Pass 1: Deep Space Volumetric Aurora Nebula, Chromatic Lensing Starfield,
 * Propagating Gravitational Wave Ripples, Warped Spacetime Grid & Solar Wind.
 */
export const SPACETIME_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uCamZoom;
uniform float uTime;
uniform float uGridOpacity;
uniform float uContourOpacity;
uniform float uPsychedelia;

// Audio & Flow telemetry: x=bass, y=mid, z=high, w=flowEnergy
uniform vec4 uAudio;

// Active Visual Theme palette
uniform vec3 uThemeBg;
uniform vec3 uThemeNebA;
uniform vec3 uThemeNebB;
uniform vec3 uThemeNebC;
uniform vec3 uThemeGridPos;
uniform vec3 uThemeGridNeg;

// Up to 24 massive bodies: xy = world pos, z = effective mass (+gravity / -antigrav), w = radius
uniform int uBodyCount;
uniform vec4 uBodyPosMass[24];
// x = type (0=star, 1=bh, 2=repulsor, 3=well, 4=planet, 5=pulsar), y = softening, z = pulsePhase, w = unused
uniform vec4 uBodyMeta[24];

// Up to 12 propagating gravitational wave ripples: xy = world origin, z = age (s), w = strength
uniform int uRippleCount;
uniform vec4 uRipples[12];
uniform vec3 uRippleColors[12];

// Up to 4 solar wind corridors
uniform int uWindCount;
uniform vec4 uWindA[4];
uniform vec4 uWindB[4];

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(13.7, 7.3);
    a *= 0.5;
  }
  return v;
}

vec3 starLayer(vec2 uv, float scale, float density, float twinkleSpeed, float audioShimmer) {
  vec2 gv = fract(uv * scale) - 0.5;
  vec2 id = floor(uv * scale);
  vec3 col = vec3(0.0);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offs = vec2(float(x), float(y));
      vec2 cellId = id + offs;
      vec2 rnd = hash22(cellId);
      if (rnd.x > density) continue;

      vec2 starPos = offs + (rnd - 0.5) * 0.78;
      vec2 delta = gv - starPos;
      float d = length(delta);
      float mag = pow(rnd.y, 2.8);
      float size = mix(0.009, 0.028, mag);
      float brightness = smoothstep(size, 0.0, d);
      float core = exp(-d * 88.0) * 1.15;

      // Delicate JWST 4-point diffraction spikes on the brightest stars
      float spikes = 0.0;
      if (mag > 0.55) {
        float spX = exp(-abs(delta.y) * 145.0) * exp(-abs(delta.x) * 14.0);
        float spY = exp(-abs(delta.x) * 145.0) * exp(-abs(delta.y) * 14.0);
        spikes = (spX + spY) * (mag - 0.55) * 1.65;
      }

      // Spectral tint: O/B sapphire -> A/F pearl -> G/K gold -> M rose-amber
      float temp = hash21(cellId + 17.3);
      vec3 tint = mix(
        vec3(0.56, 0.82, 1.0),
        mix(vec3(1.0, 0.96, 0.92), vec3(1.0, 0.70, 0.45), smoothstep(0.52, 1.0, temp)),
        smoothstep(0.14, 0.62, temp)
      );

      float twinkle = 0.76 + 0.24 * sin(uTime * twinkleSpeed * (0.7 + rnd.x) + rnd.y * 44.0);
      twinkle += audioShimmer * 0.28 * mag;
      col += tint * (brightness * 0.52 + core + spikes) * twinkle * mix(0.30, 1.55, mag);
    }
  }
  return col;
}

void main() {
  vec2 px = (vUv - 0.5) * uResolution;
  px.y = -px.y;
  vec2 world = uCamPos + px / uCamZoom;

  float bass = uAudio.x;
  float mid = uAudio.y;
  float high = uAudio.z;
  float flow = uAudio.w;
  float psych = uPsychedelia;

  // ── 1. Analytical Gravitational Lensing, Curvature & Wave Ripples ────────
  vec2 lensOffset = vec2(0.0);
  vec2 gridWarp = vec2(0.0);
  float posPot = 0.0;
  float negPot = 0.0;
  float bhLensHalo = 0.0;
  float chromaticDisp = 0.0;

  for (int i = 0; i < 24; i++) {
    if (i >= uBodyCount) break;
    vec4 pm = uBodyPosMass[i];
    vec4 meta = uBodyMeta[i];
    float mass = pm.z;
    if (abs(mass) < 0.001) continue;

    vec2 diff = world - pm.xy;
    float r2 = dot(diff, diff);
    float r = sqrt(r2 + 1.0);
    float bodyType = meta.x;
    float radius = max(pm.w, 14.0);

    bool isBH = (bodyType > 0.5 && bodyType < 1.5);
    float lensStrength = isBH ? 1480.0 : 440.0;
    float softLens = radius * radius * 0.85 + 210.0;
    vec2 deflect = -diff * (mass * lensStrength) / (r2 + softLens);
    float defLen = length(deflect);
    if (defLen > 260.0) deflect *= 260.0 / defLen;
    lensOffset += deflect;

    // Spacetime metric warp (positive mass pulls inward; antigravity domes outward!)
    float gridSoft = radius * radius * 1.35 + 880.0;
    gridWarp += diff * (mass * 1080.0) / (r2 + gridSoft);

    float pot = abs(mass) * 145.0 / sqrt(r2 + radius * radius * 0.9 + 160.0);
    if (mass > 0.0) posPot += pot;
    else negPot += pot;

    // Crisp subtle gravitational lensing dispersion ring near Black Holes
    if (isBH) {
      float einR = radius * 2.25;
      float thinRing = exp(-pow((r - einR) / (radius * 0.22), 2.0));
      bhLensHalo += thinRing * 0.14;
      chromaticDisp += exp(-pow((r - radius * 1.9) / (radius * 0.85), 2.0)) * 0.9;
    }
  }

  // Propagating Gravitational Wave Ripples from live gameplay events!
  vec3 rippleGlow = vec3(0.0);
  float rippleEnergy = 0.0;
  for (int i = 0; i < 12; i++) {
    if (i >= uRippleCount) break;
    vec4 rp = uRipples[i];
    float age = rp.z;
    float str = rp.w;
    if (str <= 0.001) continue;

    vec2 diff = world - rp.xy;
    float dist = length(diff);
    float waveR = age * 360.0;
    float width = 26.0 + age * 28.0;
    float env = exp(-pow((dist - waveR) / width, 2.0)) * str;
    float envTrail = exp(-pow((dist - (waveR - 22.0)) / (width * 0.7), 2.0)) * str * 0.45;
    float wave = env + envTrail;

    if (wave > 0.002) {
      rippleEnergy += wave;
      vec2 dir = diff / max(dist, 1.0);
      float disp = sin((dist - waveR) * 0.14) * wave * 28.0 * psych;
      gridWarp += dir * disp;
      lensOffset += dir * disp * 0.55;

      // Subtle iridescent wave crest shimmer
      vec3 irid = 0.65 + 0.35 * cos(vec3(0.0, 2.1, 4.2) + dist * 0.025 - uTime * 3.0);
      rippleGlow += mix(uRippleColors[i], irid, 0.32 * psych) * wave * (0.20 + 0.14 * psych);
    }
  }

  vec2 lensedWorld = world + lensOffset;

  // ── 2. Domain-Warped Psychedelic Volumetric Aurora Nebula ────────────────
  vec2 nebUv = lensedWorld * 0.00145 + vec2(uTime * 0.0055, -uTime * 0.004);
  float qx = fbm(nebUv + vec2(0.0, 0.0));
  float qy = fbm(nebUv + vec2(5.2, 1.3) - uTime * 0.006);
  vec2 q = vec2(qx, qy);

  float rx = fbm(nebUv * 1.45 + q * (1.7 + 0.5 * psych) + vec2(uTime * 0.008, -uTime * 0.005));
  float ry = fbm(nebUv * 1.75 + q * 1.35 + vec2(2.8, 7.1) - uTime * 0.007);
  float auroraSilk = smoothstep(0.24, 0.84, rx) * smoothstep(0.18, 0.80, ry);
  float deepCloud = smoothstep(0.22, 0.86, qx);

  // Flow-reactive psychedelic hue shimmer
  float flowBoost = (0.35 + flow * 0.95 + bass * 0.35) * psych;
  vec3 prismTint = 0.55 + 0.45 * cos(vec3(0.0, 2.09, 4.18) + (rx - ry) * 3.6 + uTime * 0.18);

  vec3 bg = uThemeBg;
  bg += uThemeNebA * deepCloud * (0.78 + 0.30 * bass) * (0.7 + 0.35 * psych);
  bg += uThemeNebB * auroraSilk * (0.85 + 0.45 * flow + 0.25 * mid) * (0.75 + 0.4 * psych);
  bg += uThemeNebC * pow(auroraSilk, 1.75) * (0.75 + 0.55 * flow) * (0.7 + 0.45 * psych);
  bg += prismTint * pow(auroraSilk, 2.6) * 0.065 * flowBoost;

  // ── 3. Crisp Multi-Layer Parallax Starfield with Chromatic Lensing ───────
  vec2 starUv1 = (lensedWorld * 0.0082) + uCamPos * -0.0005;
  vec2 starUv2 = (lensedWorld * 0.0150) + vec2(19.4, -7.2) + uCamPos * -0.00025;
  vec2 starUv3 = (lensedWorld * 0.0265) + vec2(-11.8, 31.5);

  vec3 stars = vec3(0.0);
  if (chromaticDisp > 0.04) {
    // Chromatic dispersion around Black Hole Einstein rings!
    vec2 dispShift = normalize(lensOffset + vec2(0.0001)) * chromaticDisp * 0.0045;
    float sR = starLayer(starUv1 + dispShift, 1.0, 0.34, 1.8, high).r;
    float sG = starLayer(starUv1, 1.0, 0.34, 1.8, high).g;
    float sB = starLayer(starUv1 - dispShift, 1.0, 0.34, 1.8, high).b;
    stars += vec3(sR, sG, sB) * 1.18;
  } else {
    stars += starLayer(starUv1, 1.0, 0.34, 1.8, high) * 1.14;
  }
  stars += starLayer(starUv2, 1.0, 0.29, 2.4, high) * 0.72;
  stars += starLayer(starUv3, 1.0, 0.23, 3.1, high) * 0.40;
  bg += stars;

  // ── 4. Warped Spacetime Fabric Grid & Breathing Equipotential Contours ───
  if (uGridOpacity > 0.001) {
    vec2 warpedCoord = world + gridWarp;
    float spacing = 64.0;
    vec2 cell = abs(fract(warpedCoord / spacing - 0.5) - 0.5) / max(fwidth(warpedCoord / spacing), vec2(0.0005));
    float minorLine = 1.0 - min(min(cell.x, cell.y), 1.0);

    vec2 majorCell = abs(fract(warpedCoord / (spacing * 4.0) - 0.5) - 0.5) / max(fwidth(warpedCoord / (spacing * 4.0)), vec2(0.0005));
    float majorLine = 1.0 - min(min(majorCell.x, majorCell.y), 1.0);

    float totalCurv = clamp(posPot + negPot, 0.0, 2.8);
    float antiBias = negPot / max(posPot + negPot, 0.001);
    vec3 neutralCol = mix(vec3(0.14, 0.24, 0.44), uThemeGridPos * 0.42, 0.45);
    vec3 fieldCol = mix(uThemeGridPos, uThemeGridNeg, smoothstep(0.18, 0.82, antiBias));
    // At high flow resonance, curved spacetime grid lines subtly catch prismatic iridescence
    fieldCol = mix(fieldCol, prismTint * 1.15, clamp(flow * 0.36 * psych, 0.0, 0.45));
    vec3 lineCol = mix(neutralCol, fieldCol, clamp(totalCurv * 0.56, 0.0, 1.0));

    float distFade = exp(-length(world) * 0.00058);
    // Quiet ambient fabric that lights up only where mass or a passing ripple bends it
    float localGlow = smoothstep(1.4, 3.2, posPot + negPot) + min(rippleEnergy, 1.2);
    float curvBoost = 1.0 + totalCurv * (0.62 + 0.32 * bass + 0.35 * flow) + localGlow * 2.6;
    float gridAlpha = (minorLine * 0.068 + majorLine * 0.142) * distFade * curvBoost * uGridOpacity;
    bg += lineCol * gridAlpha;

    // Equipotential contour rings with subtle harmonic flow pulse
    if (uContourOpacity > 0.001) {
      float netPot = posPot - negPot;
      float contourFreq = 2.65;
      float drift = uTime * 0.16 * (netPot >= 0.0 ? 1.0 : -1.0);
      float cPhase = netPot * contourFreq + drift * (0.35 + 0.65 * flow);
      float cWave = abs(fract(cPhase - 0.5) - 0.5) / max(fwidth(netPot * contourFreq), 0.001);
      float cLine = (1.0 - min(cWave, 1.0)) * smoothstep(0.30, 0.85, abs(netPot)) * smoothstep(3.1, 1.5, abs(netPot));
      vec3 cCol = netPot >= 0.0 ? uThemeGridPos : uThemeGridNeg;
      cCol = mix(cCol, prismTint * 1.15, flow * 0.3 * psych);
      bg += cCol * cLine * (0.15 + 0.12 * mid + 0.10 * flow) * (1.0 + localGlow * 1.5) * uContourOpacity;
    }
  }

  // ── 5. Solar Wind Corridors (Luminous Plasma Currents) ───────────────────
  for (int i = 0; i < 4; i++) {
    if (i >= uWindCount) break;
    vec4 wa = uWindA[i];
    vec4 wb = uWindB[i];
    vec2 d = world - wa.xy;
    float c = cos(-wb.x);
    float s = sin(-wb.x);
    vec2 loc = vec2(d.x * c - d.y * s, d.x * s + d.y * c);
    vec2 h = wa.zw;
    if (abs(loc.x) < h.x + 14.0 && abs(loc.y) < h.y + 14.0) {
      float maskX = smoothstep(h.x, h.x - 36.0, abs(loc.x));
      float maskY = smoothstep(h.y, h.y - 26.0, abs(loc.y));
      float mask = maskX * maskY;
      float streamFlow = fbm(vec2(loc.x * 0.018 - uTime * 2.5, loc.y * 0.055));
      float streak = smoothstep(0.40, 0.86, streamFlow);
      float chevron = pow(0.5 + 0.5 * sin(loc.x * 0.078 - uTime * 7.0 - abs(loc.y) * 0.048), 5.0);
      vec3 windCol = mix(vec3(0.16, 0.58, 1.0), vec3(0.38, 1.0, 0.94), streak);
      bg += windCol * mask * (0.10 + streak * 0.20 + chevron * 0.18);
    }
  }

  // Add gravitational-wave ripple crest glow & subtle Einstein shimmer
  bg += rippleGlow;
  bg += vec3(0.58, 0.78, 1.0) * bhLensHalo;

  fragColor = vec4(bg, 1.0);
}
`;

/**
 * Pass 2: Procedural Celestial Bodies, Black Holes, Pulsars, Repulsors, Wells,
 * Lit Planets, Obsidian Monoliths, Wormholes, Crystal Prisms, Beacons & Motes.
 */
export const BODY_VERT = `#version 300 es
precision highp float;

const vec2 QUAD[6] = vec2[6](
  vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0),
  vec2(-1.0,  1.0), vec2(1.0, -1.0), vec2( 1.0, 1.0)
);

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uCamZoom;

uniform vec2 uCenter;
uniform float uQuadRadius;

out vec2 vLocal;

void main() {
  vec2 q = QUAD[gl_VertexID];
  vLocal = q;
  vec2 world = uCenter + q * uQuadRadius;
  vec2 screenPx = (world - uCamPos) * uCamZoom;
  vec2 ndc = (screenPx / (uResolution * 0.5));
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const BODY_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
out vec4 fragColor;

uniform int uKind;
// 0=star, 1=blackhole, 2=repulsor, 3=well, 4=planet, 5=asteroid,
// 6=wormhole, 7=splitter, 8=beacon, 9=mote, 10=emitter, 11=pulsar, 12=probe head
uniform float uTime;
uniform float uBodyRadiusRatio;
uniform vec3 uColorCore;
uniform vec3 uColorMid;
uniform vec3 uColorGlow;
uniform vec4 uParams; // x=param1 (spin/ignited/massNorm/pulseNorm), y=flash, z=seed, w=lightAngle / headingAngle
uniform vec4 uAudio;  // x=bass, y=mid, z=high, w=flow

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.05 + vec2(4.2, -2.7);
    a *= 0.5;
  }
  return v;
}

/** Crisp Voronoi edge distance for realistic obsidian crystal fractures */
float voronoiEdge(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float md1 = 8.0;
  float md2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = vec2(hash21(n + g), hash21(n + g + 19.7));
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md1) {
        md2 = md1;
        md1 = d;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  return sqrt(md2) - sqrt(md1);
}

void main() {
  vec2 p = vLocal;
  float r = length(p);
  if (r > 1.0) discard;

  float R = uBodyRadiusRatio;
  float rn = r / max(R, 0.001);
  float ang = (r > 1e-4) ? atan(p.y, p.x) : 0.0;
  float seed = uParams.z;
  float bass = uAudio.x;
  float flow = uAudio.w;

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // ── 0: CONVECTIVE PLASMA STAR ────────────────────────────────────────────
  if (uKind == 0) {
    float ray = 0.82 + 0.18 * sin(ang * 7.0 + uTime * 1.1 + seed) * sin(ang * 13.0 - uTime * 1.5);
    float corona = exp(-(rn - 0.82) * 1.38) * ray * (1.0 + 0.25 * bass) * smoothstep(1.0, 0.30, r);
    float outerHalo = exp(-rn * 0.56) * (0.42 + 0.14 * flow) * smoothstep(1.0, 0.12, r);
    // Crisp 4-point + subtle diagonal astronomical diffraction spikes
    float spikeX = exp(-abs(p.y) * 32.0) * exp(-abs(p.x) * 2.1);
    float spikeY = exp(-abs(p.x) * 32.0) * exp(-abs(p.y) * 2.1);
    vec2 p45 = vec2(p.x - p.y, p.x + p.y) * 0.7071;
    float spikeD = (exp(-abs(p45.y) * 44.0) * exp(-abs(p45.x) * 4.5)
                  + exp(-abs(p45.x) * 44.0) * exp(-abs(p45.y) * 4.5)) * 0.32;
    float spikes = (spikeX + spikeY) * 0.42 + spikeD;

    col += uColorGlow * (corona * 1.08 + outerHalo) + uColorCore * spikes;
    alpha = clamp(corona * 0.92 + outerHalo + spikes, 0.0, 1.0);

    if (rn < 1.05) {
      float z = sqrt(max(0.0, 1.0 - min(rn * rn, 1.0)));
      vec2 sphUv = p / max(R, 0.001) * (1.28 / (z + 0.52));
      float p1 = fbm(sphUv * 3.0 + vec2(uTime * 0.26, -uTime * 0.18) + seed);
      float p2 = fbm(sphUv * 5.6 - vec2(uTime * 0.34, uTime * 0.22) + p1 * 1.65);
      float gran = smoothstep(0.24, 0.72, mix(p1, p2, 0.62));

      float limb = pow(z, 0.40);
      vec3 surf = mix(uColorGlow * 0.62, uColorMid * 1.05, gran);
      // Only the hottest granule tops reach the core colour, so convection cells stay readable
      surf = mix(surf, uColorCore * 1.30, 0.72 * smoothstep(0.55, 1.22, limb * (0.30 + 0.92 * gran)));
      surf *= 0.62 + 0.38 * smoothstep(0.12, 0.62, gran);
      // Incandescent chromospheric rim prominence
      surf += uColorMid * pow(1.0 - z, 2.8) * 0.55;

      float discMask = smoothstep(1.04, 0.95, rn);
      col = mix(col, surf, discMask);
      alpha = max(alpha, discMask);
    }
  }

  // ── 1: GARGANTUA-GRADE RELATIVISTIC BLACK HOLE ───────────────────────────
  else if (uKind == 1) {
    float spin = uParams.x;
    // Rotate plane subtly (-14 deg) for dramatic orbital cinematography
    float ca = 0.970, sa = 0.242;
    vec2 rp = vec2(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);
    // Perspective-foreshortened equatorial accretion disk
    vec2 dp = vec2(rp.x, rp.y * 2.85);
    float dr = length(dp) / max(R, 0.001);
    float dang = atan(dp.y, dp.x);

    // Multi-layered relativistic plasma spiral turbulence (360-degree balanced!)
    float s1 = fbm(vec2(dr * 2.6 - uTime * 0.75, dang * 2.0 + dr * 3.8 - uTime * 1.6 * spin));
    float s2 = fbm(vec2(dr * 5.2 - uTime * 1.15, dang * 3.0 - dr * 5.0 - uTime * 2.2 * spin));
    float filaments = 0.48 + 0.98 * pow(mix(s1, s2, 0.52), 1.25);

    // Wide luminous equatorial accretion band (symmetric left & right!)
    float diskMask = smoothstep(0.94, 1.32, dr) * exp(-(dr - 1.30) * 0.62) * smoothstep(1.0, 0.24, r);
    // Gentle physically authentic Doppler beaming (approaching side hotter white-gold, receding fiery amber-violet)
    float side = clamp(-dp.x / max(length(dp), 0.001), -1.0, 1.0);
    float dopplerBoost = 0.82 + 0.34 * side;
    float diskI = diskMask * filaments * dopplerBoost * (1.0 + 0.16 * bass);

    vec3 recedingTint = mix(uColorGlow, vec3(0.95, 0.28, 0.55), 0.22);
    vec3 diskBase = mix(recedingTint * 1.25, uColorMid * 1.70, smoothstep(-0.6, 0.7, side));
    vec3 diskCol = mix(diskBase, uColorCore * 1.55, smoothstep(0.55, 1.45, diskI));

    // Gravitationally lensed UPPER & LOWER Einstein Arches (light bent over/under the black hole!)
    float archBand = smoothstep(0.98, 1.14, rn) * exp(-(rn - 1.12) * 1.95);
    float verticalFocus = pow(abs(rp.y) / max(r, 0.001), 0.75);
    float archTurb = 0.58 + 0.65 * fbm(vec2(rn * 4.5 - uTime * 0.6, ang * 3.0 - uTime * 1.4 * spin));
    float archI = archBand * verticalFocus * archTurb * (0.85 + 0.28 * side);
    vec3 archCol = mix(uColorGlow * 1.1, uColorMid * 1.6, smoothstep(0.25, 0.9, archI))
                 + uColorCore * smoothstep(0.7, 1.4, archI) * 0.9;

    // Razor-sharp incandescent Photon Sphere ring at Schwarzschild shadow edge
    float photonRing = exp(-pow((rn - 1.045) / 0.042, 2.0)) * (1.45 + 0.35 * flow);
    vec3 photonCol = mix(uColorMid, vec3(1.0, 0.97, 0.90), 0.72) * photonRing;

    // Back-half disk + Einstein arches + photon ring
    col = diskCol * diskI + archCol * archI + photonCol;
    alpha = clamp(diskI * 1.25 + archI * 1.05 + photonRing * 0.95, 0.0, 1.0);

    // Abyssal pitch-black Event Horizon shadow (100% opaque void)
    float horizon = smoothstep(1.015, 0.935, rn);
    col = mix(col, vec3(0.0, 0.0, 0.0), horizon);
    alpha = max(alpha, horizon);

    // Razor-thin luminous front accretion filament crossing cleanly in front of lower equator
    float frontBand = smoothstep(0.0, 0.055, rp.y) * smoothstep(0.24, 0.055, rp.y)
                    * smoothstep(1.02, 0.55, abs(rp.x) / max(R * 2.1, 0.001));
    float frontGlow = frontBand * smoothstep(0.95, 1.24, dr) * filaments * dopplerBoost * 0.72;
    if (rp.y > 0.0 && rn < 1.04) {
      col += diskCol * frontGlow;
    }
  }

  // ── 2: ANTIGRAVITY REPULSOR (NEGATIVE-MASS SACRED MANDALA) ───────────────
  else if (uKind == 2) {
    float strength = clamp(uParams.x, 0.4, 2.2);
    // Outward-radiating hyperbolic interference rings
    float wave = 0.5 + 0.5 * sin(rn * 5.6 - uTime * 4.8);
    float ringPulse = pow(wave, 3.6) * exp(-(rn - 0.75) * 0.56) * smoothstep(0.75, 1.08, rn) * smoothstep(1.0, 0.25, r);
    // Sacred 6-fold crystalline interference pattern
    float hex1 = 0.68 + 0.32 * cos(ang * 6.0 - uTime * 1.2);
    float hex2 = 0.72 + 0.28 * cos(ang * 12.0 + uTime * 1.9);
    float outerField = exp(-rn * 0.52) * 0.40 * hex1 * smoothstep(1.0, 0.16, r);
    float rim = exp(-pow((rn - 1.0) / 0.095, 2.0)) * 1.85 * hex2;
    float innerRim = exp(-pow((rn - 0.56) / 0.08, 2.0)) * 1.15 * hex1;
    float core = exp(-rn * rn * 3.4) * 1.25;

    col = uColorGlow * (outerField * strength + ringPulse * 1.10)
        + uColorMid * (rim + innerRim * 0.85)
        + uColorCore * (core + rim * 0.35);
    alpha = clamp(outerField + ringPulse * 0.9 + rim + innerRim * 0.7 + core, 0.0, 1.0);
  }

  // ── 3: DEPLOYABLE GRAVITY WELL (SAPPHIRE-VIOLET VORTEX) ──────────────────
  else if (uKind == 3) {
    float strength = clamp(uParams.x, 0.4, 2.2);
    float wave = 0.5 + 0.5 * sin(rn * 5.2 + uTime * 4.6);
    float ringPulse = pow(wave, 3.6) * exp(-(rn - 0.65) * 0.55) * smoothstep(0.62, 1.02, rn) * smoothstep(1.0, 0.25, r);
    // Logarithmic inward accretion swirl
    float spiral = 0.60 + 0.40 * sin(ang * 4.0 + log(rn + 0.25) * 6.5 + uTime * 2.6);
    float rim = exp(-pow((rn - 0.96) / 0.10, 2.0)) * 1.75;
    float halo = exp(-rn * 0.58) * 0.44 * smoothstep(1.0, 0.18, r);
    float darkEye = smoothstep(0.54, 0.18, rn);

    col = uColorGlow * (halo * strength + ringPulse * 1.05 * spiral)
        + uColorMid * (rim + spiral * exp(-rn * 1.1) * 0.55)
        + uColorCore * exp(-pow((rn - 0.46) / 0.10, 2.0)) * 1.45;
    col = mix(col, vec3(0.02, 0.05, 0.16), darkEye * 0.88);
    alpha = clamp(halo + ringPulse * 0.9 + rim + darkEye * 0.92, 0.0, 1.0);
  }

  // ── 4: LIT 3D PLANET WITH ATMOSPHERIC SCATTERING ─────────────────────────
  else if (uKind == 4) {
    float atmo = exp(-(rn - 0.94) * 3.4) * smoothstep(0.92, 1.16, rn) * smoothstep(1.0, 0.28, r);
    col = uColorGlow * atmo * 0.92;
    alpha = atmo * 0.82;

    if (rn < 1.03) {
      float z = sqrt(max(0.0, 1.0 - min(rn * rn, 1.0)));
      vec3 N = normalize(vec3(p / max(R, 0.001), z));
      float la = uParams.w;
      vec3 L = normalize(vec3(cos(la), sin(la), 0.55));
      float ndl = max(dot(N, L), 0.0);

      vec2 uv = N.xy * 2.5 + vec2(uTime * 0.028, 0.0) + seed;
      float bands = 0.5 + 0.5 * sin(N.y * 11.0 + fbm(uv * 1.8) * 3.4);
      float detail = fbm(uv * 3.6);
      vec3 albedo = mix(uColorGlow * 0.55, uColorMid * 1.05, mix(bands, detail, 0.48));
      albedo = mix(albedo, uColorCore, smoothstep(0.66, 0.90, detail) * 0.48);

      float fresnel = pow(1.0 - z, 2.8);
      vec3 lit = albedo * (0.15 + 1.02 * pow(ndl, 0.82))
               + uColorGlow * fresnel * (0.34 + 0.95 * ndl)
               + uColorCore * pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 22.0) * 0.34;

      float mask = smoothstep(1.03, 0.95, rn);
      col = mix(col, lit, mask);
      alpha = max(alpha, mask);
    }
  }

  // ── 5: OBSIDIAN CRYSTALLINE MONOLITH (UPGRADED ASTEROID) ─────────────────
  else if (uKind == 5) {
    // Faceted rock silhouette using angular ridge noise (sharp obsidian crags, never blobby!)
    vec2 dir = (r > 1e-4) ? p / r : vec2(1.0, 0.0);
    float facetA = abs(sin(ang * 3.0 + seed * 2.7)) * 0.08;
    float facetB = fbm(dir * 2.4 + seed * 3.3) * 0.17;
    float rawEdge = 0.86 + facetA + facetB;
    float edgeNoise = mix(1.0, rawEdge, smoothstep(0.12, 0.55, rn));
    float rRock = rn / edgeNoise;

    // Subtle crystalline energy rim aura
    float aura = exp(-(rRock - 0.95) * 4.5) * smoothstep(1.0, 0.42, r) * 0.24;
    col = vec3(0.24, 0.48, 0.72) * aura;
    alpha = aura;

    if (rRock < 1.03) {
      float z = sqrt(max(0.0, 1.0 - min(rRock * rRock, 1.0)));
      vec2 rockUv = p / max(R, 0.001);
      float vor = voronoiEdge(rockUv * 3.4 + seed * 2.1);
      float craters = fbm(rockUv * 4.2 + seed * 4.2);
      float fine = fbm(rockUv * 9.0 - seed * 1.9);

      // Perturb surface normal by rock facets for crisp 3D basalt bevels
      vec3 N = normalize(vec3(rockUv + vec2(craters - 0.5, fine - 0.5) * 0.35, max(z, 0.12)));
      float la = uParams.w;
      vec3 L = normalize(vec3(cos(la), sin(la), 0.62));
      float ndl = max(dot(N, L), 0.0);
      float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 16.0);

      // Deep volcanic obsidian with glowing bioluminescent crystal fracture veins!
      vec3 basalt = mix(vec3(0.035, 0.045, 0.085), vec3(0.15, 0.19, 0.28), mix(craters, fine, 0.4));
      float vein = smoothstep(0.075, 0.012, vor) * smoothstep(0.95, 0.35, rRock);
      vec3 veinCol = mix(vec3(0.18, 0.84, 1.0), vec3(0.76, 0.36, 1.0), 0.5 + 0.5 * sin(seed + uTime * 0.8));

      vec3 lit = basalt * (0.20 + 0.92 * ndl)
               + vec3(0.45, 0.65, 0.90) * (pow(1.0 - z, 3.2) * 0.38 + spec * 0.26)
               + veinCol * vein * (0.72 + 0.35 * sin(uTime * 2.2 + seed + craters * 6.0));

      float mask = smoothstep(1.03, 0.94, rRock);
      col = mix(col, lit, mask);
      alpha = max(alpha, mask);
    }
  }

  // ── 6: EINSTEIN-ROSEN WORMHOLE PORTAL ────────────────────────────────────
  else if (uKind == 6) {
    float flash = uParams.y;
    float twist = ang + 3.2 / (rn + 0.32) - uTime * 2.9;
    float vortex = fbm(vec2(cos(twist) * 2.4, sin(twist) * 2.4) + rn * 1.8);
    float ring1 = exp(-pow((rn - 0.95) / 0.11, 2.0)) * (1.85 + flash * 1.8);
    float ring2 = exp(-pow((rn - 1.32) / 0.14, 2.0)) * (0.62 + 0.38 * sin(ang * 4.0 + uTime * 3.4));
    float throat = smoothstep(0.90, 0.14, rn);
    float halo = exp(-rn * 0.68) * (0.52 + flash * 0.75) * smoothstep(1.0, 0.22, r);

    col = uColorMid * (ring1 + halo * 0.85 + vortex * throat * 0.82)
        + uColorCore * (ring1 * 0.72 + flash * exp(-rn * 1.1) * 1.45)
        + uColorGlow * ring2;
    col = mix(col, vec3(0.015, 0.02, 0.07) + uColorMid * 0.32 * vortex, smoothstep(0.74, 0.10, rn) * (1.0 - flash * 0.55));
    alpha = clamp(ring1 + ring2 + halo + throat * 0.96, 0.0, 1.0);
  }

  // ── 7: CRYSTAL SPLITTER (IRIDESCENT PRISM) ───────────────────────────────
  else if (uKind == 7) {
    float flash = uParams.y;
    float rot = uTime * 0.72 + seed;
    float c = cos(rot), s = sin(rot);
    vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c) / max(R, 0.001);
    float diamond = abs(rp.x) + abs(rp.y);
    float innerEdge = exp(-pow((diamond - 1.04) / 0.085, 2.0)) * (1.85 + flash * 1.9);
    float facet = smoothstep(1.07, 0.94, diamond);

    // Spectral rainbow dispersion caustics radiating outward
    vec3 prismHue = 0.55 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + ang * 2.0 + rp.x * 2.2 - rp.y * 1.8 + uTime * 1.8);
    float causticRays = pow(0.5 + 0.5 * cos(ang * 6.0 - uTime * 1.5), 4.0) * exp(-rn * 0.82) * smoothstep(1.0, 0.24, r);
    float halo = exp(-rn * 0.80) * (0.46 + flash * 0.95) * smoothstep(1.0, 0.22, r);

    col = prismHue * (facet * 1.08 + halo * 0.72 + causticRays * (0.75 + flash))
        + vec3(1.0, 0.98, 1.0) * (innerEdge + facet * exp(-diamond * 2.4) * 1.45);
    alpha = clamp(facet * 0.94 + innerEdge + halo + causticRays * 0.7, 0.0, 1.0);
  }

  // ── 8: SOLSTICE BEACON (HOLLOW ASTROLABE SOCKET -> SUPERNOVA) ────────────
  else if (uKind == 8) {
    if (uParams.x < 0.5) {
      // Dormant: an empty, slowly turning astrolabe. Nothing solid, nothing bright in the middle.
      float t = uTime * 0.42 + seed;
      float px = fwidth(rn);
      // Outer golden ring broken into three arcs
      float gapA = smoothstep(-0.90, -0.78, cos((ang - t) * 3.0));
      float outer = smoothstep(0.055 + px, 0.055, abs(rn - 1.0)) * gapA;
      // Counter-rotating cyan inner ring in four arcs
      float gapB = smoothstep(-0.55, -0.35, cos((ang + t * 1.5) * 4.0));
      float inner = smoothstep(0.035 + px, 0.035, abs(rn - 0.70)) * gapB;
      // Graduation ticks around the rim
      float tick = smoothstep(0.93, 0.985, cos((ang - t) * 24.0))
                 * smoothstep(1.13 - px, 1.13, rn) * smoothstep(1.25 + px, 1.25, rn);
      float halo = exp(-pow((rn - 1.0) / 0.22, 2.0)) * (0.16 + 0.07 * sin(uTime * 1.8 + seed));
      float socket = smoothstep(1.0, 0.90, rn) * 0.78;

      vec3 gold = vec3(1.0, 0.80, 0.40);
      vec3 cyan = vec3(0.36, 0.88, 1.0);
      float line = max(max(outer, inner), tick * 0.7);
      vec3 lineCol = (gold * outer * 1.05 + cyan * inner * 0.95 + gold * tick * 0.6) / max(outer + inner + tick, 0.001);
      vec3 base = mix(vec3(0.012, 0.018, 0.045), gold, halo / max(halo + socket, 0.001));
      col = mix(base, lineCol, line);
      alpha = max(max(socket, halo), line);
    } else {
      // Ignited: radiant filled supernova core
      float pulse = 0.85 + 0.15 * sin(uTime * 3.2 + seed);
      float ring = exp(-pow((rn - 1.02) / 0.085, 2.0)) * 2.05 * pulse;
      float ring2 = exp(-pow((rn - 1.42) / 0.08, 2.0)) * (0.65 + 0.35 * sin(ang * 8.0 + uTime * 2.4));
      vec2 p45 = vec2(p.x - p.y, p.x + p.y) * 0.70710678;
      float sMain = exp(-abs(p.y) * 20.0) * exp(-abs(p.x) * 1.8)
                  + exp(-abs(p.x) * 20.0) * exp(-abs(p.y) * 1.8);
      float sDiag = exp(-abs(p45.y) * 32.0) * exp(-abs(p45.x) * 3.2)
                  + exp(-abs(p45.x) * 32.0) * exp(-abs(p45.y) * 3.2);
      float core = exp(-rn * rn * 1.3) * 2.85;
      float halo = exp(-rn * 0.48) * 0.95 * smoothstep(1.0, 0.18, r);

      vec3 baseCol = mix(vec3(1.0, 0.84, 0.38), vec3(0.28, 0.98, 0.82), 0.18 * sin(uTime * 2.0 + rn));
      col = baseCol * (ring + ring2 + halo + sDiag * 1.05)
          + vec3(1.0, 0.99, 0.90) * (core + sMain * 1.85);
      alpha = clamp(ring + ring2 + halo + core + sMain + sDiag * 0.75, 0.0, 1.0);
    }
  }

  // ── 9: STARDUST MOTE (ROTATING FACETED DIAMOND) ──────────────────────────
  else if (uKind == 9) {
    float spin = uTime * 1.1 + seed;
    // Turn a tall octahedron about its vertical axis: facets sweep past as it rotates
    vec2 q = p / max(R, 0.001);
    float h = abs(q.x) * 1.42 + abs(q.y);
    float px = fwidth(h);
    float body = smoothstep(1.0 + px, 1.0 - px, h);
    float ridge = sin(spin) * 0.62 * (1.0 - abs(q.y));       // moving vertical edge
    float leftFace = smoothstep(px, -px, q.x - ridge);
    float faceL = 0.62 + 0.38 * sin(spin + 0.6);
    float faceR = 0.62 + 0.38 * cos(spin - 0.4);
    float shade = mix(faceR, faceL, leftFace) * (q.y < 0.0 ? 1.0 : 0.66);
    float edge = smoothstep(0.14, 0.02, abs(h - 0.93)) + smoothstep(0.075, 0.01, abs(q.y)) * 0.55
               + smoothstep(0.075, 0.01, abs(q.x - ridge)) * 0.45;
    float glint = pow(max(0.0, sin(spin * 1.7)), 24.0) * exp(-dot(q - vec2(0.0, -0.45), q - vec2(0.0, -0.45)) * 9.0);
    float halo = exp(-rn * 1.35) * 0.55 * smoothstep(1.0, 0.25, r);

    vec3 gem = mix(uColorGlow * 0.55, uColorMid * 1.15, shade);
    gem = mix(gem, uColorCore * 1.25, clamp(edge * 0.62 + glint, 0.0, 1.0));
    col = mix(uColorGlow, gem, body);
    alpha = max(halo, body * 0.96);
  }

  // ── 10: PROBE EMITTER ────────────────────────────────────────────────────
  else if (uKind == 10) {
    float ring = exp(-pow((rn - 1.0) / 0.12, 2.0)) * 1.55;
    float core = exp(-rn * rn * 3.4) * 1.80;
    float halo = exp(-rn * 0.95) * 0.38 * smoothstep(1.0, 0.2, r);
    col = uColorMid * (ring + halo) + uColorCore * core;
    alpha = clamp(ring + core + halo, 0.0, 1.0);
  }

  // ── 11: HARMONIC PULSAR (COMPACT NEUTRON CORE + LONG POLAR RELATIVISTIC JETS) ──
  else if (uKind == 11) {
    float pulseNorm = clamp(uParams.x, 0.3, 2.0);
    float jetAngle = uTime * 1.55 + seed;
    vec2 jetDir = vec2(cos(jetAngle), sin(jetAngle));
    vec2 jetPerp = vec2(-jetDir.y, jetDir.x);

    // Long, razor-sharp twin rotating relativistic polar lighthouse jets!
    float along = abs(dot(p, jetDir));
    float across = abs(dot(p, jetPerp));
    float coneWidth = 0.014 + along * 0.078;
    float jetCore = exp(-pow(across / (coneWidth * 0.45), 2.0)) * smoothstep(0.04, 0.14, along)
                  * exp(-along * 1.25) * (1.2 + 0.55 * pulseNorm) * smoothstep(1.0, 0.18, r);
    float jetSheath = exp(-pow(across / (coneWidth * 1.4), 2.0)) * smoothstep(0.04, 0.16, along)
                    * exp(-along * 1.35) * (0.75 + 0.4 * pulseNorm) * smoothstep(1.0, 0.20, r);

    // Crisp equatorial accretion ring + breathing dipole magnetic shells
    float eqAcross = abs(dot(p, jetDir));
    float eqRing = exp(-pow((rn - 0.92) / 0.09, 2.0)) * (0.85 + 0.45 * pulseNorm);
    float breathRing = exp(-pow((rn - (1.05 + 0.62 * pulseNorm)) / 0.11, 2.0)) * (0.85 + 0.45 * pulseNorm);
    float magWave = pow(0.5 + 0.5 * sin(rn * 4.8 - uTime * 5.2), 4.0) * exp(-rn * 0.62) * smoothstep(1.0, 0.20, r);

    // Compact blazing neutron core (never blows out the jets!)
    float cells = smoothstep(0.26, 0.70, fbm(p / max(R, 0.001) * 4.6 + vec2(uTime * 0.5, -uTime * 0.35) + seed));
    float core = exp(-rn * rn * 4.2) * (0.92 + 0.30 * pulseNorm) * (0.50 + 0.72 * cells);
    float innerGlow = exp(-rn * 1.45) * (0.48 + 0.20 * pulseNorm) * smoothstep(1.0, 0.18, r);
    float eqDark = smoothstep(0.04, 0.22, eqAcross);

    col = uColorGlow * (jetSheath * 1.45 + magWave * 0.85 + breathRing * 0.85)
        + uColorMid * (eqRing * 1.25 + innerGlow * 1.1 + jetCore * 0.75)
        + uColorCore * (core + jetCore * 0.95);
    col *= (0.88 + 0.12 * eqDark);

    // Neutron-star photosphere: convection cells stay legible under the jets
    vec3 crust = mix(uColorMid * 0.55, uColorCore * 1.30, cells * (0.55 + 0.35 * pulseNorm));
    float crustMask = smoothstep(0.64, 0.56, rn) * (1.0 - 0.75 * clamp(jetCore, 0.0, 1.0));
    col = mix(col, crust, crustMask);
    core = max(core, crustMask);
    alpha = clamp(jetSheath + jetCore + eqRing + breathRing * 0.8 + magWave * 0.65 + core + innerGlow, 0.0, 1.0);
  }

  // ── 12: ACTIVE PROBE HEAD (DIRECTIONAL PLASMA COMET) ─────────────────────
  else if (uKind == 12) {
    vec2 dir = vec2(cos(uParams.w), sin(uParams.w));
    float lx = dot(p, dir) / max(R, 0.001);                  // + ahead, - behind
    float ly = dot(p, vec2(-dir.y, dir.x)) / max(R, 0.001);
    // Teardrop: pointed spearhead in front, long tapering tail behind
    float w = lx > 0.0 ? 0.62 * sqrt(max(0.0, 1.0 - lx / 1.25)) : 0.62 * exp(lx * 0.62);
    float across = abs(ly) / max(w, 0.02);
    float len = lx > 0.0 ? smoothstep(1.28, 1.02, lx) : exp(lx * 0.55) * smoothstep(-4.3, -2.6, lx);
    float sheath = exp(-across * across * 1.6) * len;
    float spear = exp(-across * across * 7.0) * len * (lx > 0.0 ? 1.0 : exp(lx * 0.8));
    // Thin cyan bow shock riding just ahead of the head
    float bowD = (length(vec2(lx + 0.35, ly)) - 1.95) / 0.13;
    float bow = exp(-(bowD * bowD)) * smoothstep(0.55, 1.5, lx);
    float halo = exp(-rn * 0.95) * 0.30 * smoothstep(1.0, 0.25, r);

    col = uColorMid * sheath * 1.15 + uColorCore * spear * 1.7 + uColorGlow * (bow * 0.85 + halo);
    alpha = clamp(sheath + spear + bow * 0.7 + halo, 0.0, 1.0);
  }

  fragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

/**
 * Pass 3A: Liquid-Plasma Iridescent HDR Ribbon Trails
 */
export const TRAIL_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aNormal;
layout(location = 2) in float aHalfWidth;
layout(location = 3) in float aSide;
layout(location = 4) in float aAlpha;
layout(location = 5) in vec3 aColor;

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uCamZoom;

out float vSide;
out float vAlpha;
out vec3 vColor;
out vec2 vWorld;

void main() {
  vec2 world = aPos + aNormal * (aHalfWidth * aSide);
  vec2 screenPx = (world - uCamPos) * uCamZoom;
  vec2 ndc = screenPx / (uResolution * 0.5);
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  vSide = aSide;
  vAlpha = aAlpha;
  vColor = aColor;
  vWorld = world;
}
`;

export const TRAIL_FRAG = `#version 300 es
precision highp float;

in float vSide;
in float vAlpha;
in vec3 vColor;
in vec2 vWorld;
out vec4 fragColor;

uniform float uTime;

void main() {
  float dist = abs(vSide);
  // Crisp white-hot narrow plasma filament inside a rich saturated chromatic outer sheath!
  float core = exp(-dist * dist * 17.5);
  float mid = exp(-dist * dist * 4.6) * 0.82;
  float glow = exp(-dist * dist * 1.8) * 0.46;
  float pulse = 0.90 + 0.14 * sin((vWorld.x + vWorld.y) * 0.055 - uTime * 9.0);

  // Soft-shoulder saturation on outer sheath prevents additive haze buildup in dense Sandbox streams
  vec3 sat = vColor * (glow + mid) * pulse;
  sat = sat / (1.0 + sat * 0.18);
  vec3 hotCore = mix(vColor, vec3(1.0, 0.98, 0.94), 0.52) * core * 1.48;
  vec3 col = sat + hotCore;
  float alpha = clamp((core + mid * 0.72 + glow * 0.58) * vAlpha, 0.0, 1.0);
  fragColor = vec4(col * alpha, alpha);
}
`;

/**
 * Pass 3B: GPU Additive Particle Point-Sprites with Star Sparkle
 */
export const PARTICLE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in float aSize;
layout(location = 2) in vec4 aColor;

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uCamZoom;

out vec4 vColor;
out float vSize;

void main() {
  vec2 screenPx = (aPos - uCamPos) * uCamZoom;
  vec2 ndc = screenPx / (uResolution * 0.5);
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  float ps = clamp(aSize * uCamZoom, 1.5, 72.0);
  gl_PointSize = ps;
  vColor = aColor;
  vSize = ps;
}
`;

export const PARTICLE_FRAG = `#version 300 es
precision highp float;

in vec4 vColor;
in float vSize;
out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  float glow = exp(-r2 * 4.0);
  float core = exp(-r2 * 18.0);
  float sparkle = 0.0;
  if (vSize > 7.5) {
    sparkle = (exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.6)
             + exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.6)) * 0.45;
  }
  vec3 col = vColor.rgb * (glow * 1.05 + sparkle) + vec3(1.0, 0.98, 0.95) * core * 0.85;
  float a = (glow * 0.8 + core + sparkle * 0.5) * vColor.a;
  fragColor = vec4(col * a, a);
}
`;

/**
 * Pass 4A: HDR Bright-Pass Extraction
 */
export const BRIGHT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uScene;
uniform float uThreshold;

void main() {
  vec3 c = texture(uScene, vUv).rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Quadratic knee + soft highlight ceiling so stacked additive trails never blow out singularities
  const float KNEE = 0.20;
  float k = clamp(lum - uThreshold + KNEE, 0.0, 2.0 * KNEE);
  float soft = max(k * k / (4.0 * KNEE), lum - uThreshold) / max(lum, 0.0001);
  vec3 bright = c * clamp(soft * 1.32, 0.0, 2.15);
  bright = bright / (1.0 + bright * 0.14);
  fragColor = vec4(bright, 1.0);
}
`;

/**
 * Pass 4B: Dual-Kawase / 9-Tap Tent Blur
 */
export const BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex;
uniform vec2 uTexelSize;
uniform float uSpread;

void main() {
  vec2 d = uTexelSize * uSpread;
  vec3 sum = texture(uTex, vUv).rgb * 4.0;
  sum += texture(uTex, vUv + vec2( d.x,  d.y)).rgb * 2.0;
  sum += texture(uTex, vUv + vec2(-d.x,  d.y)).rgb * 2.0;
  sum += texture(uTex, vUv + vec2( d.x, -d.y)).rgb * 2.0;
  sum += texture(uTex, vUv + vec2(-d.x, -d.y)).rgb * 2.0;
  sum += texture(uTex, vUv + vec2( 2.0 * d.x, 0.0)).rgb;
  sum += texture(uTex, vUv + vec2(-2.0 * d.x, 0.0)).rgb;
  sum += texture(uTex, vUv + vec2(0.0,  2.0 * d.y)).rgb;
  sum += texture(uTex, vUv + vec2(0.0, -2.0 * d.y)).rgb;
  fragColor = vec4(sum / 16.0, 1.0);
}
`;

/**
 * Pass 4C: Final Composite — Dual Bloom, Vibrance-Preserving ACES Filmic Tone Map,
 * Dynamic Chromatic Aberration, Hyperspace Warp Streak & Anti-Banding Dither.
 */
export const COMPOSITE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform float uBloomStrength;
uniform float uAberration;
uniform float uWarp;
uniform float uTime;

vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 centered = vUv - 0.5;
  float r2 = dot(centered, centered);

  // Hyperspace radial zoom blur during Cosmic Drift transitions (keeps deep dark cosmos!)
  vec2 sampleUv = vUv;
  vec3 sceneCol = vec3(0.0);
  if (uWarp > 0.004) {
    float wAmt = uWarp * 0.12;
    for (int i = 0; i < 8; i++) {
      float f = float(i) / 7.0;
      vec2 uvS = 0.5 + centered * (1.0 - f * wAmt);
      sceneCol += texture(uScene, uvS).rgb * (1.0 / 8.0);
    }
    sceneCol += vec3(0.14, 0.06, 0.28) * uWarp * r2 * 0.65;
  } else if (uAberration > 0.0002) {
    vec2 shift = centered * uAberration;
    sceneCol.r = texture(uScene, sampleUv + shift).r;
    sceneCol.g = texture(uScene, sampleUv).g;
    sceneCol.b = texture(uScene, sampleUv - shift).b;
  } else {
    sceneCol = texture(uScene, sampleUv).rgb;
  }

  vec3 bloom1 = texture(uBloom1, sampleUv).rgb;
  vec3 bloom2 = texture(uBloom2, sampleUv).rgb;
  vec3 hdr = sceneCol + (bloom1 * 0.68 + bloom2 * 0.92) * uBloomStrength;

  // ACES Filmic tone mapping + subtle chromatic vibrance preservation
  vec3 mapped = acesFilm(hdr * 1.08);
  float luma = dot(mapped, vec3(0.2126, 0.7152, 0.0722));
  mapped = mix(vec3(luma), mapped, 1.14);
  mapped = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));

  // Observatory lens vignette
  float vig = 1.0 - r2 * 0.40;
  mapped *= clamp(vig, 0.62, 1.0);

  // Anti-banding film micro-dither
  float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - 0.5) / 255.0;
  mapped = clamp(mapped + dither, 0.0, 1.0);

  fragColor = vec4(mapped, 1.0);
}
`;
