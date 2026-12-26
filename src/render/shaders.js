/**
 * ANTIGRAVITY: SOLSTICE — Custom GLSL ES 3.00 Shader Library
 *
 * Includes:
 *  - Pass 1: Relativistic Gravitational Lensing + Deep Space Nebula/Starfield + Warped Spacetime Geodesic Grid
 *  - Pass 2: Unified Procedural Celestial Shader (Plasma Stars, Relativistic Black Holes, Antigravity Repulsors,
 *            Gravity Wells, Lit 3D Planets, Faceted Asteroids, Wormholes, Crystal Prisms, Solstice Beacons, Motes)
 *  - Pass 3: HDR Glowing Ribbon Trails & GPU Particle Point-Sprites
 *  - Pass 4: Bright-Pass Extraction, Dual-Kawase Multi-Scale Bloom, and ACES Filmic Composite + Chromatic Aberration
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
 * Pass 1: Deep Space Starfield, Aurora Nebula, Analytical Gravitational Lensing,
 * Warped Spacetime Fabric Grid & Equipotential Contours, and Solar Wind Streams.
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

// Up to 24 massive bodies: xy = world pos, z = mass (+gravity / -antigrav), w = radius
uniform int uBodyCount;
uniform vec4 uBodyPosMass[24];
// x = type (0=star, 1=bh, 2=repulsor, 3=well, 4=planet), y = softening, z = unused, w = unused
uniform vec4 uBodyMeta[24];

// Up to 4 solar wind corridors:
// uWindA: xy = center, zw = halfWidth, halfHeight
// uWindB: x = angle, y = strength, zw = unused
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

vec3 starLayer(vec2 uv, float scale, float density, float twinkleSpeed) {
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
      float d = length(gv - starPos);
      float size = mix(0.008, 0.026, pow(rnd.y, 3.2));
      float brightness = smoothstep(size, 0.0, d);
      float core = exp(-d * 95.0) * 0.95;

      // Spectral tint from O/B blue to K/M gold-amber
      float temp = hash21(cellId + 17.3);
      vec3 tint = mix(
        vec3(0.66, 0.82, 1.0),
        mix(vec3(1.0, 0.96, 0.90), vec3(1.0, 0.76, 0.48), smoothstep(0.55, 1.0, temp)),
        smoothstep(0.15, 0.65, temp)
      );

      float twinkle = 0.78 + 0.22 * sin(uTime * twinkleSpeed * (0.7 + rnd.x) + rnd.y * 40.0);
      col += tint * (brightness * 0.55 + core) * twinkle * mix(0.32, 1.45, pow(rnd.y, 2.2));
    }
  }
  return col;
}

void main() {
  // Screen pixel to world coordinates (world Y points down like Canvas 2D)
  vec2 px = (vUv - 0.5) * uResolution;
  px.y = -px.y;
  vec2 world = uCamPos + px / uCamZoom;

  // Compute analytical gravitational deflection & spacetime potential
  vec2 lensOffset = vec2(0.0);
  vec2 gridWarp = vec2(0.0);
  float posPot = 0.0;
  float negPot = 0.0;
  float bhEinsteinGlow = 0.0;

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

    // Gravitational lensing deflection of background starlight
    float lensStrength = (bodyType > 0.5 && bodyType < 1.5) ? 1350.0 : 420.0;
    float softLens = radius * radius * 0.85 + 220.0;
    vec2 deflect = -diff * (mass * lensStrength) / (r2 + softLens);
    // Clamp extreme deflection inside event horizon so stars wrap smoothly
    float defLen = length(deflect);
    if (defLen > 240.0) deflect *= 240.0 / defLen;
    lensOffset += deflect;

    // Spacetime metric grid warp (positive mass pulls grid inward; antigravity domes outward!)
    float gridSoft = radius * radius * 1.4 + 900.0;
    gridWarp += diff * (mass * 1050.0) / (r2 + gridSoft);

    // Potential magnitude for equipotential contours
    float pot = abs(mass) * 145.0 / sqrt(r2 + radius * radius * 0.9 + 160.0);
    if (mass > 0.0) posPot += pot;
    else negPot += pot;

    // Subtle Einstein ring shimmer near Black Hole photon sphere
    if (bodyType > 0.5 && bodyType < 1.5) {
      float einR = radius * 2.15;
      float ring = exp(-pow((r - einR) / (radius * 0.38), 2.0));
      bhEinsteinGlow += ring * 0.22;
    }
  }

  vec2 lensedWorld = world + lensOffset;

  // 1. Deep space gradient + subtle solstice aurora nebula
  vec2 nebUv = lensedWorld * 0.0016 + vec2(uTime * 0.004, -uTime * 0.003);
  float n1 = fbm(nebUv);
  float n2 = fbm(nebUv * 1.85 + vec2(n1 * 1.4, -n1 * 1.1) + uTime * 0.006);
  float auroraBand = smoothstep(0.32, 0.82, n2) * smoothstep(0.22, 0.78, n1);

  vec3 bg = vec3(0.013, 0.018, 0.036);
  // Deep sapphire nebula wash
  bg += vec3(0.016, 0.038, 0.088) * smoothstep(0.25, 0.85, n1);
  // Subtle solstice aurora teal & warm gold dust
  bg += vec3(0.014, 0.078, 0.095) * auroraBand * 0.75;
  bg += vec3(0.075, 0.048, 0.024) * pow(auroraBand, 2.2) * 0.65;

  // 2. Crisp JWST-style parallax multi-layer starfield with gravitational lensing
  vec2 starUv1 = (lensedWorld * 0.0085) + uCamPos * -0.0005;
  vec2 starUv2 = (lensedWorld * 0.0155) + vec2(19.4, -7.2) + uCamPos * -0.00025;
  vec2 starUv3 = (lensedWorld * 0.0270) + vec2(-11.8, 31.5);
  vec3 stars = vec3(0.0);
  stars += starLayer(starUv1, 1.0, 0.34, 1.8) * 1.12;
  stars += starLayer(starUv2, 1.0, 0.28, 2.4) * 0.68;
  stars += starLayer(starUv3, 1.0, 0.22, 3.1) * 0.36;
  bg += stars;

  // 3. Warped Spacetime Fabric Grid & Equipotential Contours (refined observatory restraint)
  if (uGridOpacity > 0.001) {
    vec2 warpedCoord = world + gridWarp;
    float spacing = 64.0;
    vec2 cell = abs(fract(warpedCoord / spacing - 0.5) - 0.5) / fwidth(warpedCoord / spacing);
    float minorLine = 1.0 - min(min(cell.x, cell.y), 1.0);

    vec2 majorCell = abs(fract(warpedCoord / (spacing * 4.0) - 0.5) - 0.5) / fwidth(warpedCoord / (spacing * 4.0));
    float majorLine = 1.0 - min(min(majorCell.x, majorCell.y), 1.0);

    // Color shifts based on local curvature: neutral slate-blue -> warm gold (gravity) / mint-emerald (antigravity)
    float totalCurv = clamp(posPot + negPot, 0.0, 2.6);
    float antiBias = negPot / max(posPot + negPot, 0.001);
    vec3 neutralCol = vec3(0.16, 0.26, 0.46);
    vec3 gravCol = vec3(0.52, 0.68, 1.0);
    vec3 antiCol = vec3(0.18, 0.96, 0.76);
    vec3 fieldCol = mix(gravCol, antiCol, smoothstep(0.2, 0.8, antiBias));
    vec3 lineCol = mix(neutralCol, fieldCol, clamp(totalCurv * 0.52, 0.0, 1.0));

    float distFade = exp(-length(world) * 0.00062);
    float curvBoost = 1.0 + totalCurv * 0.72;
    float gridAlpha = (minorLine * 0.075 + majorLine * 0.145) * distFade * curvBoost * uGridOpacity;
    bg += lineCol * gridAlpha;

    // Equipotential contour rings
    if (uContourOpacity > 0.001) {
      float netPot = posPot - negPot;
      float contourFreq = 2.6;
      float cWave = abs(fract(netPot * contourFreq - 0.5) - 0.5) / max(fwidth(netPot * contourFreq), 0.001);
      float cLine = (1.0 - min(cWave, 1.0)) * smoothstep(0.32, 0.85, abs(netPot)) * smoothstep(3.0, 1.6, abs(netPot));
      vec3 cCol = netPot >= 0.0 ? vec3(0.38, 0.64, 1.0) : vec3(0.20, 0.98, 0.78);
      bg += cCol * cLine * 0.16 * uContourOpacity;
    }
  }

  // 4. Solar Wind Corridors (flowing plasma ribbons)
  for (int i = 0; i < 4; i++) {
    if (i >= uWindCount) break;
    vec4 wa = uWindA[i];
    vec4 wb = uWindB[i];
    vec2 d = world - wa.xy;
    float c = cos(-wb.x);
    float s = sin(-wb.x);
    vec2 loc = vec2(d.x * c - d.y * s, d.x * s + d.y * c);
    vec2 h = wa.zw;
    if (abs(loc.x) < h.x + 12.0 && abs(loc.y) < h.y + 12.0) {
      float maskX = smoothstep(h.x, h.x - 36.0, abs(loc.x));
      float maskY = smoothstep(h.y, h.y - 26.0, abs(loc.y));
      float mask = maskX * maskY;
      float streamFlow = fbm(vec2(loc.x * 0.018 - uTime * 2.2, loc.y * 0.055));
      float streak = smoothstep(0.45, 0.88, streamFlow);
      float chevron = pow(0.5 + 0.5 * sin(loc.x * 0.075 - uTime * 6.5 - abs(loc.y) * 0.045), 6.0);
      vec3 windCol = mix(vec3(0.18, 0.56, 0.96), vec3(0.42, 0.92, 1.0), streak);
      bg += windCol * mask * (0.09 + streak * 0.16 + chevron * 0.14);
    }
  }

  // Subtle Einstein ring background lift around Black Holes
  bg += vec3(0.55, 0.72, 1.0) * bhEinsteinGlow;

  fragColor = vec4(bg, 1.0);
}
`;

/**
 * Pass 2: Procedural Celestial Bodies, Singularities, Wormholes, Crystal Prisms, Beacons & Motes.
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

out vec2 vLocal; // -1..1 across quad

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
// 6=wormhole, 7=splitter, 8=beacon, 9=mote, 10=emitter
uniform float uTime;
uniform float uBodyRadiusRatio; // core radius / quadRadius (e.g. 0.28)
uniform vec3 uColorCore;
uniform vec3 uColorMid;
uniform vec3 uColorGlow;
uniform vec4 uParams; // x=param1 (spin/ignited/massNorm), y=flash, z=seed, w=lightAngle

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

void main() {
  vec2 p = vLocal;
  float r = length(p);
  if (r > 1.0) discard;

  float R = uBodyRadiusRatio;
  float rn = r / max(R, 0.001); // normalized radius: 1.0 = physical surface
  float ang = (r > 1e-4) ? atan(p.y, p.x) : 0.0;
  float seed = uParams.z;

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // ── 0: PLASMA STAR ───────────────────────────────────────────────────────
  if (uKind == 0) {
    // Soft outer corona + animated solar wind rays
    float ray = 0.85 + 0.15 * sin(ang * 7.0 + uTime * 0.9 + seed) * sin(ang * 13.0 - uTime * 1.3);
    float corona = exp(-(rn - 0.85) * 1.45) * ray * smoothstep(1.0, 0.35, r);
    float outerHalo = exp(-rn * 0.62) * 0.38 * smoothstep(1.0, 0.15, r);
    // Subtle 4-point telescope diffraction spikes
    float spikeX = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 2.2);
    float spikeY = exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 2.2);
    float spikes = (spikeX + spikeY) * 0.35;

    col += uColorGlow * (corona * 0.95 + outerHalo) + uColorCore * spikes;
    alpha = clamp(corona * 0.9 + outerHalo + spikes, 0.0, 1.0);

    if (rn < 1.04) {
      float z = sqrt(max(0.0, 1.0 - min(rn * rn, 1.0)));
      vec2 sphUv = p / max(R, 0.001) * (1.25 / (z + 0.55));
      float plasma1 = fbm(sphUv * 2.8 + vec2(uTime * 0.24, -uTime * 0.16) + seed);
      float plasma2 = fbm(sphUv * 5.2 - vec2(uTime * 0.32, uTime * 0.20) + plasma1 * 1.5);
      float gran = mix(plasma1, plasma2, 0.55);

      float limb = pow(z, 0.42);
      vec3 surf = mix(uColorGlow * 0.85, uColorMid * 1.35, gran);
      surf = mix(surf, uColorCore * 1.95, smoothstep(0.32, 0.92, limb * (0.68 + 0.55 * gran)));
      // Bright convective rim prominence
      surf += uColorMid * pow(1.0 - z, 3.0) * 0.65;

      float discMask = smoothstep(1.03, 0.96, rn);
      col = mix(col, surf, discMask);
      alpha = max(alpha, discMask);
    }
  }

  // ── 1: RELATIVISTIC BLACK HOLE (Gargantua-style accretion & pitch-black horizon) ──
  else if (uKind == 1) {
    float spin = uParams.x;
    // Wide tilted accretion disk with strong perspective foreshortening
    vec2 dp = vec2(p.x * 0.94 + p.y * 0.34, (-p.x * 0.34 + p.y * 0.94) * 2.35);
    float dr = length(dp) / max(R, 0.001);
    float dang = atan(dp.y, dp.x);
    float spiral = fbm(vec2(dr * 3.1 - uTime * 0.8, dang * 2.0 + dr * 4.4 - uTime * 1.7 * spin));
    float spiral2 = fbm(vec2(dr * 5.8 - uTime * 1.2, dang * 4.0 - dr * 5.8 - uTime * 2.3 * spin));

    float diskBand = smoothstep(0.95, 1.38, dr) * exp(-(dr - 1.35) * 0.72) * smoothstep(1.0, 0.32, r);
    // Relativistic Doppler beaming: approaching side brighter & hotter
    float doppler = 0.55 + 0.72 * clamp(-dp.x / max(length(dp), 0.001), -1.0, 1.0);
    float filament = 0.35 + 1.15 * pow(mix(spiral, spiral2, 0.55), 1.35);
    float diskIntensity = diskBand * filament * doppler;

    vec3 diskCol = mix(uColorGlow * 1.15, uColorMid * 1.65, smoothstep(0.25, 0.95, diskIntensity));
    diskCol = mix(diskCol, uColorCore * 2.25, smoothstep(0.75, 1.55, diskIntensity));

    // Gravitationally lensed upper/lower Einstein arc + razor-sharp Photon Sphere ring at rn = 1.06
    float photonRing = exp(-pow((rn - 1.07) / 0.058, 2.0)) * 2.15;
    float einsteinArch = exp(-pow((rn - 1.22) / 0.16, 2.0)) * 0.42 * (0.65 + 0.35 * abs(sin(ang + 0.35)));
    float innerShadow = smoothstep(1.01, 0.93, rn);

    vec3 ringCol = mix(uColorMid, vec3(1.0, 0.96, 0.88), 0.65) * photonRing + uColorGlow * einsteinArch;
    col = diskCol * diskIntensity + ringCol;
    alpha = clamp(diskIntensity * 1.2 + photonRing * 0.95 + einsteinArch * 0.6, 0.0, 1.0);

    // Abyssal pitch-black Event Horizon (completely swallows light inside Schwarzschild radius!)
    col = mix(col, vec3(0.0, 0.0, 0.002), innerShadow);
    alpha = max(alpha, innerShadow);
  }

  // ── 2: ANTIGRAVITY REPULSOR (NEGATIVE MASS WHITE HOLE) ──────────────────
  else if (uKind == 2) {
    float strength = clamp(uParams.x, 0.4, 2.0);
    // Outward-traveling hyperbolic interference rings!
    float wave = 0.5 + 0.5 * sin(rn * 5.2 - uTime * 4.4);
    float ringPulse = pow(wave, 4.0) * exp(-(rn - 0.8) * 0.62) * smoothstep(0.85, 1.1, rn) * smoothstep(1.0, 0.35, r);
    // Subtle 6-fold crystalline phase symmetry
    float hexSym = 0.72 + 0.28 * cos(ang * 6.0 - uTime * 1.1);
    float outerField = exp(-rn * 0.55) * 0.34 * hexSym * smoothstep(1.0, 0.2, r);
    // Crisp crystalline perimeter ring at rn = 1.0
    float rim = exp(-pow((rn - 1.0) / 0.11, 2.0)) * 1.65;
    // Inner glowing negative-curvature core
    float core = exp(-rn * rn * 2.2) * 1.95;

    col = uColorGlow * (outerField * strength + ringPulse * 0.95)
        + uColorMid * (rim * hexSym)
        + uColorCore * core;
    alpha = clamp(outerField + ringPulse * 0.85 + rim + core, 0.0, 1.0);
  }

  // ── 3: DEPLOYABLE GRAVITY WELL ───────────────────────────────────────────
  else if (uKind == 3) {
    float strength = clamp(uParams.x, 0.4, 2.0);
    // Inward-pulling concentric phase waves
    float wave = 0.5 + 0.5 * sin(rn * 5.0 + uTime * 4.2);
    float ringPulse = pow(wave, 4.0) * exp(-(rn - 0.7) * 0.60) * smoothstep(0.65, 1.05, rn) * smoothstep(1.0, 0.3, r);
    float swirl = 0.75 + 0.25 * sin(ang * 4.0 + rn * 2.4 + uTime * 2.0);
    float rim = exp(-pow((rn - 0.96) / 0.11, 2.0)) * 1.55;
    float halo = exp(-rn * 0.65) * 0.38 * smoothstep(1.0, 0.2, r);
    float darkEye = smoothstep(0.56, 0.22, rn);

    col = uColorGlow * (halo * strength + ringPulse * 0.9 * swirl)
        + uColorMid * rim
        + uColorCore * exp(-pow((rn - 0.48) / 0.12, 2.0)) * 1.25;
    col = mix(col, vec3(0.03, 0.07, 0.18), darkEye * 0.85);
    alpha = clamp(halo + ringPulse * 0.85 + rim + darkEye * 0.9, 0.0, 1.0);
  }

  // ── 4: LIT 3D PLANET ─────────────────────────────────────────────────────
  else if (uKind == 4) {
    float atmo = exp(-(rn - 0.95) * 3.8) * smoothstep(0.95, 1.15, rn) * smoothstep(1.0, 0.3, r);
    col = uColorGlow * atmo * 0.78;
    alpha = atmo * 0.75;

    if (rn < 1.03) {
      float z = sqrt(max(0.0, 1.0 - min(rn * rn, 1.0)));
      vec3 N = normalize(vec3(p / max(R, 0.001), z));
      float la = uParams.w;
      vec3 L = normalize(vec3(cos(la), sin(la), 0.52));
      float ndl = max(dot(N, L), 0.0);

      // Subtle atmospheric banding + continent fBM
      vec2 uv = N.xy * 2.4 + vec2(uTime * 0.025, 0.0) + seed;
      float bands = 0.5 + 0.5 * sin(N.y * 10.0 + fbm(uv * 1.8) * 3.2);
      float detail = fbm(uv * 3.5);
      vec3 albedo = mix(uColorGlow * 0.55, uColorMid * 0.95, mix(bands, detail, 0.45));
      albedo = mix(albedo, uColorCore, smoothstep(0.68, 0.92, detail) * 0.42);

      // Diffuse + ambient night glow + Fresnel atmosphere rim
      float fresnel = pow(1.0 - z, 3.0);
      vec3 lit = albedo * (0.14 + 0.95 * pow(ndl, 0.85))
               + uColorGlow * fresnel * (0.28 + 0.85 * ndl)
               + uColorCore * pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 20.0) * 0.25;

      float mask = smoothstep(1.03, 0.96, rn);
      col = mix(col, lit, mask);
      alpha = max(alpha, mask);
    }
  }

  // ── 5: FACETED ASTEROID / DARK-MATTER BARRIER ────────────────────────────
  else if (uKind == 5) {
    float rawEdge = 0.89 + 0.11 * sin(ang * 5.0 + seed * 3.1) * cos(ang * 3.0 - seed * 1.7)
                  + 0.05 * sin(ang * 8.0 + seed * 5.3);
    float edgeNoise = mix(1.0, rawEdge, smoothstep(0.08, 0.45, rn));
    float rRock = rn / edgeNoise;
    float aura = exp(-(rRock - 0.94) * 3.8) * smoothstep(1.0, 0.4, r) * 0.16;
    col = vec3(0.22, 0.27, 0.38) * aura;
    alpha = aura;

    if (rRock < 1.03) {
      float z = sqrt(max(0.0, 1.0 - min(rRock * rRock, 1.0)));
      vec2 rockUv = p / max(R, 0.001);
      vec3 N = normalize(vec3(rockUv, max(z, 0.08)));
      vec3 L = normalize(vec3(-0.55, -0.62, 0.56));
      float craters = fbm(rockUv * 3.6 + seed * 4.2);
      float fine = fbm(rockUv * 8.5 - seed * 2.1);
      float ndl = max(dot(N, L), 0.0);
      vec3 rock = mix(vec3(0.09, 0.11, 0.17), vec3(0.30, 0.35, 0.46), mix(craters, fine, 0.35));
      vec3 lit = rock * (0.22 + 0.92 * ndl) + vec3(0.42, 0.50, 0.66) * pow(1.0 - z, 3.0) * 0.26;
      float mask = smoothstep(1.03, 0.94, rRock);
      col = mix(col, lit, mask);
      alpha = max(alpha, mask);
    }
  }

  // ── 6: EINSTEIN-ROSEN WORMHOLE PORTAL ────────────────────────────────────
  else if (uKind == 6) {
    float flash = uParams.y;
    float twist = ang + 2.8 / (rn + 0.35) - uTime * 2.6;
    float vortex = fbm(vec2(cos(twist) * 2.2, sin(twist) * 2.2) + rn * 1.6);
    float ring1 = exp(-pow((rn - 0.95) / 0.12, 2.0)) * (1.6 + flash * 1.6);
    float ring2 = exp(-pow((rn - 1.28) / 0.16, 2.0)) * (0.55 + 0.35 * sin(ang * 3.0 + uTime * 3.0));
    float throat = smoothstep(0.88, 0.15, rn);
    float halo = exp(-rn * 0.72) * (0.45 + flash * 0.65) * smoothstep(1.0, 0.25, r);

    col = uColorMid * (ring1 + halo * 0.8 + vortex * throat * 0.65)
        + uColorCore * (ring1 * 0.65 + flash * exp(-rn * 1.2) * 1.2)
        + uColorGlow * ring2;
    // Deep portal abyss center
    col = mix(col, vec3(0.02, 0.03, 0.08) + uColorMid * 0.25 * vortex, smoothstep(0.75, 0.12, rn) * (1.0 - flash * 0.5));
    alpha = clamp(ring1 + ring2 + halo + throat * 0.95, 0.0, 1.0);
  }

  // ── 7: CRYSTAL SPLITTER (PRISM) ──────────────────────────────────────────
  else if (uKind == 7) {
    float flash = uParams.y;
    float rot = uTime * 0.65 + seed;
    float c = cos(rot), s = sin(rot);
    vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c) / max(R, 0.001);
    // Diamond / octahedron SDF (L1 norm)
    float diamond = abs(rp.x) + abs(rp.y);
    float innerEdge = exp(-pow((diamond - 1.05) / 0.09, 2.0)) * (1.7 + flash * 1.8);
    float facet = smoothstep(1.08, 0.95, diamond);
    // Iridescent spectral shimmer across crystal faces
    vec3 prismHue = 0.55 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + rp.x * 2.4 - rp.y * 1.9 + uTime * 1.4);
    float halo = exp(-rn * 0.85) * (0.42 + flash * 0.9) * smoothstep(1.0, 0.25, r);

    col = prismHue * (facet * 0.95 + halo * 0.65)
        + vec3(1.0, 0.98, 1.0) * (innerEdge + facet * exp(-diamond * 2.5) * 1.35);
    alpha = clamp(facet * 0.92 + innerEdge + halo, 0.0, 1.0);
  }

  // ── 8: SOLSTICE BEACON (TARGET) ──────────────────────────────────────────
  else if (uKind == 8) {
    float ignited = uParams.x; // 0.0 dormant -> 1.0 blazing!
    float pulse = 0.85 + 0.15 * sin(uTime * 3.0 + seed);

    // Outer capture ring
    float ring = exp(-pow((rn - 1.02) / 0.09, 2.0)) * mix(1.05, 1.85, ignited) * pulse;
    // Astronomical 4-point + diagonal 4-point Solstice Star flares
    float rot45 = 0.70710678;
    vec2 p45 = vec2(p.x - p.y, p.x + p.y) * rot45;
    float sMain = exp(-abs(p.y) * mix(34.0, 22.0, ignited)) * exp(-abs(p.x) * mix(5.5, 2.0, ignited))
                + exp(-abs(p.x) * mix(34.0, 22.0, ignited)) * exp(-abs(p.y) * mix(5.5, 2.0, ignited));
    float sDiag = exp(-abs(p45.y) * 32.0) * exp(-abs(p45.x) * mix(9.0, 3.8, ignited))
                + exp(-abs(p45.x) * 32.0) * exp(-abs(p45.y) * mix(9.0, 3.8, ignited));

    float core = exp(-rn * rn * mix(3.8, 1.4, ignited)) * mix(1.15, 2.6, ignited);
    float halo = exp(-rn * mix(0.95, 0.52, ignited)) * mix(0.28, 0.85, ignited) * smoothstep(1.0, 0.2, r);

    vec3 dormantCol = vec3(0.52, 0.76, 1.0);
    vec3 litCol = vec3(1.0, 0.84, 0.42);
    vec3 baseCol = mix(dormantCol, litCol, ignited);
    vec3 hotCore = mix(vec3(0.85, 0.95, 1.0), vec3(1.0, 0.98, 0.90), ignited);

    col = baseCol * (ring + halo + sDiag * mix(0.35, 0.95, ignited))
        + hotCore * (core + sMain * mix(0.55, 1.65, ignited));
    alpha = clamp(ring + halo + core + sMain + sDiag * 0.7, 0.0, 1.0);
  }

  // ── 9: STARDUST MOTE (crisp jewel-like sparkle) ──────────────────────────
  else if (uKind == 9) {
    float pulse = 0.84 + 0.16 * sin(uTime * 4.2 + seed);
    float flare = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 4.5)
                + exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 4.5);
    float core = exp(-rn * rn * 5.2) * 1.75 * pulse;
    float halo = exp(-rn * 1.9) * 0.26 * smoothstep(1.0, 0.25, r);
    col = uColorMid * (halo + flare * 0.72) + uColorCore * (core + flare * 0.88);
    alpha = clamp(core + halo + flare, 0.0, 1.0);
  }

  // ── 10: PROBE EMITTER ────────────────────────────────────────────────────
  else if (uKind == 10) {
    float ring = exp(-pow((rn - 1.0) / 0.13, 2.0)) * 1.45;
    float core = exp(-rn * rn * 3.5) * 1.7;
    float halo = exp(-rn * 1.0) * 0.35 * smoothstep(1.0, 0.2, r);
    col = uColorMid * (ring + halo) + uColorCore * core;
    alpha = clamp(ring + core + halo, 0.0, 1.0);
  }

  fragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

/**
 * Pass 3A: HDR Glowing Ribbon Trails
 */
export const TRAIL_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aNormal;
layout(location = 2) in float aHalfWidth;
layout(location = 3) in float aSide;      // -1 or +1
layout(location = 4) in float aAlpha;
layout(location = 5) in vec3 aColor;

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uCamZoom;

out float vSide;
out float vAlpha;
out vec3 vColor;

void main() {
  vec2 world = aPos + aNormal * (aHalfWidth * aSide);
  vec2 screenPx = (world - uCamPos) * uCamZoom;
  vec2 ndc = screenPx / (uResolution * 0.5);
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  vSide = aSide;
  vAlpha = aAlpha;
  vColor = aColor;
}
`;

export const TRAIL_FRAG = `#version 300 es
precision highp float;

in float vSide;
in float vAlpha;
in vec3 vColor;
out vec4 fragColor;

void main() {
  float dist = abs(vSide);
  float core = exp(-dist * dist * 10.5);
  float glow = exp(-dist * dist * 2.2) * 0.62;
  vec3 col = vColor * glow + mix(vColor, vec3(1.0), 0.72) * core * 1.45;
  float alpha = (core + glow) * vAlpha;
  fragColor = vec4(col * alpha, alpha);
}
`;

/**
 * Pass 3B: GPU Additive Particle Point-Sprites
 */
export const PARTICLE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in float aSize;
layout(location = 2) in vec4 aColor; // rgb + alpha

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uCamZoom;
uniform float uDpr;

out vec4 vColor;

void main() {
  vec2 screenPx = (aPos - uCamPos) * uCamZoom;
  vec2 ndc = screenPx / (uResolution * 0.5);
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = clamp(aSize * uCamZoom * uDpr, 1.5, 64.0);
  vColor = aColor;
}
`;

export const PARTICLE_FRAG = `#version 300 es
precision highp float;

in vec4 vColor;
out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  float glow = exp(-r2 * 4.2);
  float core = exp(-r2 * 16.0);
  vec3 col = vColor.rgb * glow + vec3(1.0) * core * 0.85;
  float a = (glow * 0.8 + core) * vColor.a;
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
  float soft = max(lum - uThreshold, 0.0) / max(lum, 0.0001);
  // Soft knee to preserve smooth halos
  vec3 bright = c * clamp(soft * 1.35, 0.0, 2.5);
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
 * Pass 4C: Final Composite — Bloom Blend, Subtle Chromatic Aberration,
 * ACES Filmic Tone Mapping, Vignette & Anti-Banding Dither.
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

  // Subtle dynamic radial chromatic aberration on dramatic events
  vec3 sceneCol;
  if (uAberration > 0.0002) {
    vec2 shift = centered * uAberration;
    sceneCol.r = texture(uScene, vUv + shift).r;
    sceneCol.g = texture(uScene, vUv).g;
    sceneCol.b = texture(uScene, vUv - shift).b;
  } else {
    sceneCol = texture(uScene, vUv).rgb;
  }

  vec3 bloom1 = texture(uBloom1, vUv).rgb;
  vec3 bloom2 = texture(uBloom2, vUv).rgb;
  vec3 hdr = sceneCol + (bloom1 * 0.65 + bloom2 * 0.85) * uBloomStrength;

  // ACES Filmic tone mapping + gamma
  vec3 mapped = acesFilm(hdr * 1.06);
  mapped = pow(mapped, vec3(1.0 / 2.2));

  // Subtle observatory lens vignette
  float vig = 1.0 - r2 * 0.42;
  mapped *= clamp(vig, 0.62, 1.0);

  // Micro-dither to eliminate dark-space banding
  float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - 0.5) / 255.0;
  mapped = clamp(mapped + dither, 0.0, 1.0);

  fragColor = vec4(mapped, 1.0);
}
`;
