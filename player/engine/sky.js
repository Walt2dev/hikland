// Cielo astronomico real para HIKLAND: observador en Los Angeles.
// Estrellas/constelaciones reales (d3-celestial), Via Lactea (ESO),
// Sol/Luna/planetas por algoritmos de baja precision (Schlyter).
import * as THREE from 'three';
import { ProceduralCloudDome, computeLunarTide, pickSunsetPalette, SUNSET_PALETTES, LUNAR_CYCLE_DAYS } from './proceduralClouds.js?v=20261228pixelclouds';

export { computeLunarTide, pickSunsetPalette, SUNSET_PALETTES, LUNAR_CYCLE_DAYS };

export const OBSERVER_LA = { lat: 34.0522, lon: -118.2437, tz: -8 };
export const SKY_DATA_URL = new URL('../content/sky/sky.json', import.meta.url);
export const MILKYWAY_URL = new URL('../content/sky/milkyway.jpg', import.meta.url);

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const DAY_MS = 86400000;
const J2000 = 2451545.0;

export function clamp(n, a, b) { return n < a ? a : (n > b ? b : n); }
function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
}
function norm360(deg) { return ((deg % 360) + 360) % 360; }
function norm180(deg) { const n = norm360(deg); return n > 180 ? n - 360 : n; }

export function julianDateFromMs(ms) { return ms / DAY_MS + 2440587.5; }

export function gmstDeg(jd) {
  return norm360(280.46061837 + 360.98564736629 * (jd - J2000));
}

export function localSiderealDeg(ms, lonDeg) {
  return norm360(gmstDeg(julianDateFromMs(ms)) + lonDeg);
}

export function equatorialVector(raDeg, decDeg) {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  const c = Math.cos(dec);
  return new THREE.Vector3(c * Math.cos(ra), c * Math.sin(ra), Math.sin(dec));
}

// Vector unitario ENU (x=Este, y=Arriba, z=Norte) de un objeto ecuatorial.
export function equatorialToWorld(raDeg, decDeg, latDeg, lstDeg) {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  const lat = latDeg * DEG;
  const H = (lstDeg - raDeg) * DEG;
  const cosD = Math.cos(dec);
  const sinD = Math.sin(dec);
  const east = -cosD * Math.sin(H);
  const north = sinD * Math.cos(lat) - cosD * Math.cos(H) * Math.sin(lat);
  const up = sinD * Math.sin(lat) + cosD * Math.cos(H) * Math.cos(lat);
  return new THREE.Vector3(east, up, north);
}

export function equatorialToHorizontal(raDeg, decDeg, latDeg, lstDeg) {
  const v = equatorialToWorld(raDeg, decDeg, latDeg, lstDeg);
  const alt = Math.asin(clamp(v.y, -1, 1)) * RAD;
  const az = norm360(Math.atan2(v.x, v.z) * RAD);
  return { alt, az, vector: v };
}

// -------- Sistema solar (Paul Schlyter, baja precision) --------
const SUN = { w0: 282.9404, w1: 4.70935e-5, e0: 0.016709, e1: -1.151e-9, M0: 356.0470, M1: 0.9856002585 };
const MOON = { N0: 125.1228, N1: -0.0529538083, i0: 5.1454, i1: 0, w0: 318.0634, w1: 0.1643573223, a: 60.2666, e0: 0.0549, e1: 0, M0: 115.3654, M1: 13.0649929509 };
const PLANETS = [
  { key: 'mercury', name: 'Mercurio', N0: 48.3313, N1: 3.24587e-5, i0: 7.0047, i1: 5.0e-8, w0: 29.1241, w1: 1.01444e-5, a: 0.387098, e0: 0.205635, e1: 5.59e-10, M0: 168.6562, M1: 4.0923344368, mag: -0.4, color: 0xd8d2c8, size: 7 },
  { key: 'venus', name: 'Venus', N0: 76.6799, N1: 2.4659e-5, i0: 3.3946, i1: 2.75e-8, w0: 54.8910, w1: 1.38374e-5, a: 0.723330, e0: 0.006773, e1: -1.302e-9, M0: 48.0052, M1: 1.6021302244, mag: -4.4, color: 0xfff1cf, size: 12 },
  { key: 'mars', name: 'Marte', N0: 49.5574, N1: 2.11081e-5, i0: 1.8497, i1: -1.78e-8, w0: 286.5016, w1: 2.92961e-5, a: 1.523688, e0: 0.093405, e1: 2.516e-9, M0: 18.6021, M1: 0.5240207766, mag: -1.5, color: 0xff8a5c, size: 9 },
  { key: 'jupiter', name: 'Jupiter', N0: 100.4542, N1: 2.76854e-5, i0: 1.3030, i1: -1.557e-7, w0: 273.8777, w1: 1.64505e-5, a: 5.20256, e0: 0.048498, e1: 4.469e-9, M0: 19.8950, M1: 0.0830853001, mag: -2.2, color: 0xffe0b0, size: 11 },
  { key: 'saturn', name: 'Saturno', N0: 113.6634, N1: 2.3898e-5, i0: 2.4886, i1: -1.081e-7, w0: 339.3939, w1: 2.97661e-5, a: 9.55475, e0: 0.055546, e1: -9.499e-9, M0: 316.9670, M1: 0.0334442282, mag: 0.5, color: 0xf2e3b6, size: 10 },
  { key: 'uranus', name: 'Urano', N0: 74.0005, N1: 1.3978e-5, i0: 0.7733, i1: 1.9e-8, w0: 96.6612, w1: 3.0565e-5, a: 19.18171, e0: 0.047318, e1: 7.45e-9, M0: 142.5905, M1: 0.011725806, mag: 5.7, color: 0x9fe6ff, size: 5 },
  { key: 'neptune', name: 'Neptuno', N0: 131.7806, N1: 3.0173e-5, i0: 1.7700, i1: -2.55e-7, w0: 272.8461, w1: -6.027e-6, a: 30.05826, e0: 0.008606, e1: 2.15e-9, M0: 260.2471, M1: 0.005995147, mag: 7.8, color: 0x8fb3ff, size: 4 }
];

function solveKepler(Mdeg, e) {
  const M = Mdeg * DEG;
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
  for (let k = 0; k < 3; k++) {
    E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  return E;
}

function eclipticFromElements(el, d) {
  const N = (el.N0 + el.N1 * d) * DEG;
  const inc = (el.i0 + el.i1 * d) * DEG;
  const w = (el.w0 + el.w1 * d) * DEG;
  const a = el.a;
  const e = el.e0 + el.e1 * d;
  const M = norm360(el.M0 + el.M1 * d);
  const E = solveKepler(M, e);
  const xv = a * (Math.cos(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv);
  const r = Math.hypot(xv, yv);
  const vw = v + w;
  const xh = r * (Math.cos(N) * Math.cos(vw) - Math.sin(N) * Math.sin(vw) * Math.cos(inc));
  const yh = r * (Math.sin(N) * Math.cos(vw) + Math.cos(N) * Math.sin(vw) * Math.cos(inc));
  const zh = r * Math.sin(vw) * Math.sin(inc);
  return { x: xh, y: yh, z: zh, r };
}

function eclipticToEquatorial(x, y, z, d) {
  const eps = (23.4393 - 3.563e-7 * d) * DEG;
  const xe = x;
  const ye = y * Math.cos(eps) - z * Math.sin(eps);
  const ze = y * Math.sin(eps) + z * Math.cos(eps);
  const ra = norm360(Math.atan2(ye, xe) * RAD);
  const dec = Math.atan2(ze, Math.hypot(xe, ye)) * RAD;
  return { ra, dec };
}

export function solarSystemAt(ms) {
  const jd = julianDateFromMs(ms);
  const d = jd - 2451543.5;

  const w = (SUN.w0 + SUN.w1 * d) * DEG;
  const e = SUN.e0 + SUN.e1 * d;
  const M = norm360(SUN.M0 + SUN.M1 * d);
  const E = solveKepler(M, e);
  const xv = Math.cos(E) - e;
  const yv = Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv);
  const r = Math.hypot(xv, yv);
  const lonsun = v + w;
  const xs = r * Math.cos(lonsun);
  const ys = r * Math.sin(lonsun);
  const sunEq = eclipticToEquatorial(xs, ys, 0, d);

  // Luna
  const mN = (MOON.N0 + MOON.N1 * d) * DEG;
  const mi = MOON.i0 * DEG;
  const mw = (MOON.w0 + MOON.w1 * d) * DEG;
  const mM = norm360(MOON.M0 + MOON.M1 * d);
  const mE = solveKepler(mM, MOON.e0);
  const mxv = MOON.a * (Math.cos(mE) - MOON.e0);
  const myv = MOON.a * Math.sqrt(1 - MOON.e0 * MOON.e0) * Math.sin(mE);
  const mv = Math.atan2(myv, mxv);
  const mr = Math.hypot(mxv, myv);
  const mvw = mv + mw;
  const mxh = mr * (Math.cos(mN) * Math.cos(mvw) - Math.sin(mN) * Math.sin(mvw) * Math.cos(mi));
  const myh = mr * (Math.sin(mN) * Math.cos(mvw) + Math.cos(mN) * Math.sin(mvw) * Math.cos(mi));
  const mzh = mr * Math.sin(mvw) * Math.sin(mi);
  const moonEq = eclipticToEquatorial(mxh, myh, mzh, d);
  const moonDist = Math.hypot(mxh, myh, mzh);

  const planets = [];
  for (const el of PLANETS) {
    const h = eclipticFromElements(el, d);
    const gx = h.x + xs;
    const gy = h.y + ys;
    const gz = h.z;
    const eq = eclipticToEquatorial(gx, gy, gz, d);
    planets.push({ ...el, ra: eq.ra, dec: eq.dec, dist: Math.hypot(gx, gy, gz) });
  }

  const sunVec = equatorialVector(sunEq.ra, sunEq.dec);
  const moonVec = equatorialVector(moonEq.ra, moonEq.dec);
  const elong = Math.acos(clamp(sunVec.dot(moonVec), -1, 1)) * RAD;
  const phase = (1 - Math.cos(elong * DEG)) / 2;

  return {
    d,
    sun: { ra: sunEq.ra, dec: sunEq.dec, dist: r },
    moon: { ra: moonEq.ra, dec: moonEq.dec, dist: moonDist, phase, elongation: elong },
    planets
  };
}

// Paleta del cielo segun altura solar (grados) + paleta distinta de atardecer/amanecer.
export function skyPalette(sunAltDeg, sunsetPreset = null) {
  const day = smoothstep(-8, 10, sunAltDeg);
  const night = 1 - smoothstep(-16, -2, sunAltDeg);
  const twilight = 1 - day - night;
  const warm = smoothstep(-12, 2, sunAltDeg) * (1 - smoothstep(4, 24, sunAltDeg));
  const dayZenith = [0.16, 0.35, 0.62];
  const dayHorizon = [0.66, 0.80, 0.90];
  const nightZenith = [0.008, 0.012, 0.035];
  const nightHorizon = [0.02, 0.035, 0.075];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const sHor = sunsetPreset && sunsetPreset.horizon ? sunsetPreset.horizon : [0.92, 0.48, 0.24];
  const sZen = sunsetPreset && sunsetPreset.zenith ? sunsetPreset.zenith : [0.30, 0.20, 0.36];
  const sLit = sunsetPreset && sunsetPreset.cloudLit ? sunsetPreset.cloudLit : [1.0, 0.68, 0.36];
  let zenith = mix(nightZenith, dayZenith, day);
  let horizon = mix(nightHorizon, dayHorizon, day);
  horizon = mix(horizon, sHor, warm * 0.72);
  zenith = mix(zenith, sZen, clamp(twilight * 0.42 + warm * 0.38, 0, 0.72));
  return {
    zenith,
    horizon,
    fog: horizon.map((v) => v * 0.92),
    day,
    night,
    warm,
    starOpacity: clamp(night * 1.05 + twilight * 0.15, 0, 1),
    sunColor: mix(sLit, [1.0, 0.96, 0.88], smoothstep(2, 18, sunAltDeg)),
    sunIntensity: smoothstep(-8, 12, sunAltDeg),
    hemiIntensity: 0.22 + day * 0.6,
    moonIntensity: night * 0.32,
    moonColor: [0.62, 0.72, 1.0],
    water: mix([0.04, 0.14, 0.21], [0.11, 0.31, 0.44], day)
  };
}

// Bases galaxias (J2000) para orientar la Via Lactea.
const GAL_Z = equatorialVector(192.85948, 27.12825);
const GAL_X = equatorialVector(266.40510, -28.936175);
const GAL_Y = new THREE.Vector3().crossVectors(GAL_Z, GAL_X).normalize();

function bvToColor(bv) {
  const t = clamp(bv, -0.4, 2.0);
  const kelvin = 4600 * (1 / (0.92 * t + 1.7) + 1 / (0.92 * t + 0.62));
  const temp = clamp(kelvin, 2000, 30000) / 100;
  let r, g, b;
  if (temp <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(temp) - 161.1195681661;
    b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
    b = 255;
  }
  return new THREE.Color(clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255);
}

function makeGlowTexture(inner, mid, outer) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCoronaTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,250,235,0)');
  g.addColorStop(0.28, 'rgba(255,250,235,0)');
  g.addColorStop(0.34, 'rgba(255,252,240,0.95)');
  g.addColorStop(0.42, 'rgba(255,238,205,0.5)');
  g.addColorStop(0.62, 'rgba(255,225,180,0.14)');
  g.addColorStop(1, 'rgba(255,210,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMoonTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#cfcfcf';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  const craters = [
    [86, 92, 22], [160, 76, 14], [150, 150, 26], [96, 172, 16],
    [190, 120, 18], [60, 130, 12], [120, 60, 10], [124, 196, 13],
    [196, 176, 9], [46, 84, 8], [176, 34, 7], [74, 200, 10]
  ];
  for (const [x, y, r] of craters) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(148,148,152,0.9)');
    g.addColorStop(0.7, 'rgba(120,120,126,0.55)');
    g.addColorStop(1, 'rgba(205,205,210,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return { canvas: c, texture: new THREE.CanvasTexture(c), base: ctx.getImageData(0, 0, 256, 256) };
}

function drawMoonPhase(canvas, texture, phase, waxing, base) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !base) return;
  const tmp = document.createElement('canvas');
  tmp.width = 256; tmp.height = 256;
  const tctx = tmp.getContext('2d');
  if (!tctx) return;
  tctx.putImageData(base, 0, 0);
  const f = clamp(phase, 0, 1);
  const r = 122;
  const dx = (waxing ? -1 : 1) * (2 * f) * r;
  tctx.globalCompositeOperation = 'source-atop';
  tctx.fillStyle = 'rgba(12,16,28,0.93)';
  tctx.beginPath();
  tctx.arc(128 + dx, 128, r, 0, Math.PI * 2);
  tctx.fill();
  ctx.clearRect(0, 0, 256, 256);
  ctx.drawImage(tmp, 0, 0);
  if (texture) texture.needsUpdate = true;
}

export function createSky(scene, opts = {}) {
  const observer = opts.observer || OBSERVER_LA;
  const far = opts.far || 900;
  const quality = opts.quality || 'media';
  const startDate = opts.startDate instanceof Date ? opts.startDate : new Date();
  const tz = observer.tz != null ? observer.tz : -8;
  const baseUTC = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()) - tz * 3600e3;

  const R = far * 0.92;
  const starR = R * 0.9;
  const mwR = R * 0.94;
  const sunR = R * 0.86;

  const root = new THREE.Group();
  root.frustumCulled = false;
  scene.add(root);

  const domeUniforms = {
    uZenith: { value: new THREE.Color(0x2a5b9e) },
    uHorizon: { value: new THREE.Color(0xa8c8e0) },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(0xffd9a0) },
    uGlow: { value: 0.6 },
    uDark: { value: 1 },
    uIridescence: { value: 0.75 },
    uTime: { value: 0 }
  };
  const domeGeo = new THREE.SphereGeometry(R, 40, 24);
  const domeMat = new THREE.ShaderMaterial({
    uniforms: domeUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: [
      'varying vec3 vDir;',
      'void main() {',
      '  vDir = position;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunColor;',
      'uniform vec3 uSunDir; uniform float uGlow; uniform float uDark;',
      'uniform float uIridescence; uniform float uTime;',
      'varying vec3 vDir;',
      'vec3 iridBand(float p) {',
      '  return 0.56 + 0.44 * cos(6.28318 * (p + vec3(0.0, 0.33, 0.67)));',
      '}',
      'void main() {',
      '  vec3 d = normalize(vDir);',
      '  vec3 sDir = normalize(uSunDir);',
      '  float t = smoothstep(-0.08, 0.45, d.y);',
      '  vec3 col = mix(uHorizon, uZenith, t);',
      '  float sd = max(dot(d, sDir), 0.0);',
      '  float visH = smoothstep(-0.2, 0.08, d.y);',
      '  // Destello solar principal + corona prismática iridiscente alrededor del Sol',
      '  col += uSunColor * pow(sd, 5.0) * uGlow * visH;',
      '  float iridRing = smoothstep(0.76, 0.955, sd) * (1.0 - smoothstep(0.975, 0.998, sd));',
      '  vec3 prisma = iridBand((1.0 - sd) * 14.0 + uTime * 0.05);',
      '  col += prisma * iridRing * uIridescence * (0.14 + uGlow * 0.24) * visH;',
      '  // Sutiles rayos solares cruzados en la atmósfera cercana al Sol',
      '  if (sd > 0.55) {',
      '    vec3 upR = abs(sDir.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);',
      '    vec3 tu = normalize(cross(upR, sDir));',
      '    vec3 tv = cross(sDir, tu);',
      '    float ang = atan(dot(d, tv), dot(d, tu));',
      '    float fan = pow(0.5 + 0.5 * sin(ang * 8.0 + uTime * 0.12), 4.0) * 0.6 + pow(0.5 + 0.5 * sin(ang * 14.0 - uTime * 0.09), 5.0) * 0.4;',
      '    col += mix(uSunColor, prisma, uIridescence * 0.32) * fan * pow(sd, 7.0) * uGlow * 0.42 * visH;',
      '  }',
      '  col *= uDark;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = -1000;
  domeMat.userData.outlineParameters = { alpha: 0 };
  root.add(dome);

  const celestial = new THREE.Group();
  celestial.frustumCulled = false;
  celestial.matrixAutoUpdate = false;
  root.add(celestial);

  let data = opts.data || null;
  let starsFaint = null;
  let starsBright = null;
  let constellationLines = null;
  let milkyway = null;
  let moonSprite = null;
  let moonCanvas = null;
  let moonTexture = null;
  let moonBase = null;
  let sunSprite = null;
  let coronaSprite = null;
  const planetSprites = new Map();
  let lastMoonPhase = -1;
  let lastWaxing = true;
  let ready = false;
  let cloudsEnabled = true;

  const glowTex = makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)');

  // Nuevo sistema de nubes 100% procedurales (1 draw call GPU) guiado por estación y ciclo lunar de 28 días
  const proceduralClouds = new ProceduralCloudDome(root, {
    radius: R * 0.88,
    quality,
    season: opts.season || 'spring',
    enabled: cloudsEnabled
  });

  function buildStars() {
    if (!data || !Array.isArray(data.stars)) return;
    const limit = quality === 'baja' ? 4.9 : (quality === 'alta' ? 6.5 : 5.8);
    const faintPos = [], faintCol = [], brightPos = [], brightCol = [];
    const c = new THREE.Color();
    for (const s of data.stars) {
      const [ra, dec, mag, bv] = s;
      if (mag > limit) continue;
      const v = equatorialVector(ra, dec).multiplyScalar(starR);
      c.copy(bvToColor(bv || 0));
      if (mag <= 2.2) {
        brightPos.push(v.x, v.y, v.z);
        brightCol.push(c.r, c.g, c.b);
      } else {
        faintPos.push(v.x, v.y, v.z);
        faintCol.push(c.r, c.g, c.b);
      }
    }
    const make = (pos, col, size, opacity) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.PointsMaterial({
        size, sizeAttenuation: false, vertexColors: true, transparent: true,
        opacity, depthWrite: false, fog: false
      });
      const p = new THREE.Points(g, m);
      p.frustumCulled = false;
      p.renderOrder = 2;
      celestial.add(p);
      return p;
    };
    starsFaint = make(faintPos, faintCol, 1.6, 0.9);
    starsBright = make(brightPos, brightCol, 2.7, 1);
  }

  function buildConstellations() {
    if (!data || !Array.isArray(data.lines)) return;
    const pos = [];
    for (const line of data.lines) {
      for (let i = 1; i < line.length; i++) {
        const a = equatorialVector(line[i - 1][0], line[i - 1][1]).multiplyScalar(starR * 0.995);
        const b = equatorialVector(line[i][0], line[i][1]).multiplyScalar(starR * 0.995);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
    constellationLines = new THREE.LineSegments(g, m);
    constellationLines.frustumCulled = false;
    constellationLines.renderOrder = 3;
    celestial.add(constellationLines);
  }

  function buildMilkyWay() {
    // Vía Láctea 100% procedural matemática (sin descargar imágenes externas)
    const geo = new THREE.SphereGeometry(mwR, 28, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uOpacity; varying vec3 vP;',
        'float h(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.5); return fract(p.x*p.y); }',
        'void main(){',
        '  float band = exp(-pow(vP.y * 2.4 + vP.x * 0.45, 2.0) * 5.2);',
        '  vec2 g = floor(vP.xz * 70.0) / 70.0;',
        '  float dust = h(g);',
        '  float a = band * (0.18 + dust * 0.34) * uOpacity;',
        '  if (a < 0.01) discard;',
        '  gl_FragColor = vec4(mix(vec3(0.32,0.42,0.72), vec3(0.82,0.88,1.0), dust), a);',
        '}'
      ].join('\n')
    });
    milkyway = new THREE.Mesh(geo, mat);
    milkyway.frustumCulled = false;
    milkyway.renderOrder = 1;
    celestial.add(milkyway);
  }

  function buildSolarSprites() {
    const mk = (opts2) => {
      const m = new THREE.SpriteMaterial({
        map: opts2.map || glowTex, color: opts2.color, transparent: true,
        opacity: 0, depthWrite: false, fog: false, blending: opts2.additive ? THREE.AdditiveBlending : THREE.NormalBlending
      });
      const s = new THREE.Sprite(m);
      s.scale.setScalar(opts2.size);
      s.frustumCulled = false;
      s.renderOrder = opts2.order || 5;
      root.add(s);
      return s;
    };
    sunSprite = mk({
      map: makeGlowTexture('rgba(255,255,240,1)', 'rgba(255,214,140,0.9)', 'rgba(255,160,60,0)'),
      color: 0xffffff, size: R * 0.06, additive: true, order: 8
    });
    coronaSprite = mk({
      map: makeCoronaTexture() || glowTex,
      color: 0xffffff, size: R * 0.1, additive: true, order: 9
    });
    const moonTex = makeMoonTexture();
    if (moonTex) {
      moonCanvas = moonTex.canvas;
      moonTexture = moonTex.texture;
      moonBase = moonTex.base;
      moonTexture.colorSpace = THREE.SRGBColorSpace;
    }
    moonSprite = mk({
      map: moonTexture || glowTex, color: 0xffffff, size: R * 0.017, order: 7
    });
    for (const p of PLANETS) {
      const s = mk({
        map: glowTex, color: p.color, size: R * 0.012 * (p.size / 8), additive: false, order: 6
      });
      s.userData.planet = p;
      planetSprites.set(p.key, s);
    }
  }

  // Carga de datos (JSON) si no vienen inyectados.
  if (!data) {
    const url = opts.dataUrl || SKY_DATA_URL;
    const abs = url instanceof URL ? url.href : String(url);
    if (typeof fetch === 'function') {
      fetch(abs).then((r) => r.json()).then((json) => {
        data = json;
        buildStars();
        buildConstellations();
        ready = true;
      }).catch(() => { ready = true; });
    } else {
      ready = true;
    }
  } else {
    buildStars();
    buildConstellations();
    ready = true;
  }
  buildMilkyWay();
  buildSolarSprites();

  let current = {
    dayTime: 0.38, dayIndex: 0, ms: baseUTC + 0.38 * DAY_MS, lst: 0,
    sun: null, moon: null, planets: [], sunAlt: 0,
    sunDir: new THREE.Vector3(0, 1, 0),
    moonDir: new THREE.Vector3(0, 1, 0),
    palette: skyPalette(60), eclipse: null,
    lunarTide: computeLunarTide(0, 0.38),
    clouds: proceduralClouds.getStatus()
  };
  let moonPhaseCache = -1;

  function updateEquatorialRotation(lst) {
    const lat = observer.lat;
    const ex = equatorialToWorld(0, 0, lat, lst);
    const ey = equatorialToWorld(90, 0, lat, lst);
    const ez = equatorialToWorld(0, 90, lat, lst);
    // El marco ecuatorial visto desde dentro es especular: se usa una matriz
    // ortogonal (det -1) en vez de cuaternion para conservar las posiciones.
    celestial.matrix.makeBasis(ex, ey, ez);
    celestial.matrixWorldNeedsUpdate = true;
  }

  function updateSprites(sky, lst, focus, sunsetPreset) {
    const lat = observer.lat;
    const sunDir = equatorialToWorld(sky.sun.ra, sky.sun.dec, lat, lst);
    const moonDir = equatorialToWorld(sky.moon.ra, sky.moon.dec, lat, lst);
    current.sunDir.copy(sunDir);
    current.sunAlt = Math.asin(clamp(sunDir.y, -1, 1)) * RAD;
    let palette = skyPalette(current.sunAlt, sunsetPreset);

    // Eclipse: real o programado
    const hour = current.dayTime * 24;
    const solarSched = (current.dayIndex % 11 === 3) && hour >= 11.2 && hour <= 11.9;
    const lunarSched = (current.dayIndex % 13 === 5) && hour >= 22.6 && hour <= 23.4;
    let eclipse = null;
    let solarMag = 0;
    let effMoonDir = moonDir.clone();
    if (solarSched) {
      const t = (hour - 11.2) / 0.7;
      solarMag = Math.sin(Math.PI * clamp(t, 0, 1));
      effMoonDir.copy(sunDir);
      eclipse = { type: 'solar', magnitude: solarMag };
    } else if (lunarSched) {
      const t = (hour - 22.6) / 0.8;
      effMoonDir.copy(sunDir).multiplyScalar(-1);
      eclipse = { type: 'lunar', magnitude: Math.sin(Math.PI * clamp(t, 0, 1)) };
    } else {
      const sep = Math.acos(clamp(sunDir.dot(moonDir), -1, 1)) * RAD;
      const sepOpp = Math.acos(clamp(sunDir.dot(moonDir.clone().multiplyScalar(-1)), -1, 1)) * RAD;
      if (sep < 1.0 && sunDir.y > -0.05) {
        solarMag = clamp((1.0 - sep) / 0.6, 0, 1);
        if (solarMag > 0.05) eclipse = { type: 'solar', magnitude: solarMag };
      } else if (sepOpp < 1.1) {
        const mag = clamp((1.1 - sepOpp) / 0.7, 0, 1);
        if (mag > 0.05) eclipse = { type: 'lunar', magnitude: mag };
      }
    }
    current.eclipse = eclipse;
    const eclipseDim = eclipse && eclipse.type === 'solar' ? 1 - 0.86 * eclipse.magnitude : 1;

    const zenith = new THREE.Color(palette.zenith[0] * eclipseDim, palette.zenith[1] * eclipseDim, palette.zenith[2] * eclipseDim);
    const horizon = new THREE.Color(palette.horizon[0] * eclipseDim, palette.horizon[1] * eclipseDim, palette.horizon[2] * eclipseDim);
    domeUniforms.uZenith.value.copy(zenith);
    domeUniforms.uHorizon.value.copy(horizon);
    domeUniforms.uSunDir.value.copy(sunDir);
    domeUniforms.uSunColor.value.setRGB(palette.sunColor[0], palette.sunColor[1], palette.sunColor[2]);
    domeUniforms.uGlow.value = (0.18 + palette.warm * 0.95) * eclipseDim;
    domeUniforms.uIridescence.value = (sunsetPreset ? sunsetPreset.iridescence : 0.78) * (0.45 + palette.warm * 0.55);
    domeUniforms.uTime.value = (domeUniforms.uTime.value + 0.016) % 6283;

    const starOp = clamp(Math.max(palette.starOpacity, 0.72 * solarMag), 0, 1);
    if (starsFaint) starsFaint.material.opacity = 0.9 * starOp;
    if (starsBright) starsBright.material.opacity = starOp;
    if (constellationLines) constellationLines.material.opacity = 0.5 * starOp;
    if (milkyway) milkyway.material.opacity = 0.7 * starOp * starOp;

    // Sol (su destello adopta la tonalidad de la paleta del atardecer / iridiscencia)
    if (sunSprite) {
      sunSprite.position.copy(focus).addScaledVector(sunDir, sunR);
      sunSprite.material.color.setRGB(palette.sunColor[0], palette.sunColor[1], palette.sunColor[2]);
      sunSprite.material.opacity = clamp(smoothstep(-3, 4, current.sunAlt) * 1.0, 0, 1) * (1 - 0.9 * Math.min(1, solarMag));
    }
    if (coronaSprite) {
      coronaSprite.position.copy(focus).addScaledVector(sunDir, sunR);
      coronaSprite.material.opacity = solarMag * 0.95;
      coronaSprite.scale.setScalar(R * (0.055 + solarMag * 0.05));
    }

    // Luna (sincronizada con el ciclo lunar de 28 días y sus mareas)
    current.moonDir.copy(effMoonDir);
    if (moonSprite) {
      moonSprite.position.copy(focus).addScaledVector(effMoonDir, sunR);
      const moonAlt = Math.asin(clamp(effMoonDir.y, -1, 1)) * RAD;
      let vis = smoothstep(-2, 3, moonAlt);
      const solarOn = !!(eclipse && eclipse.type === 'solar');
      if (eclipse && eclipse.type === 'lunar') vis *= 1 - eclipse.magnitude * 0.55;
      moonSprite.material.opacity = vis;
      moonSprite.renderOrder = solarOn ? 10 : 7;
      const lt = current.lunarTide;
      const waxing = lt ? lt.waxing : (norm180(sky.moon.ra - sky.sun.ra) > 0);
      const effPhase = solarOn ? 0.02 : (lt ? lt.illumination : sky.moon.phase);
      if (Math.abs(effPhase - moonPhaseCache) > 0.015 || waxing !== lastWaxing) {
        moonPhaseCache = effPhase;
        lastWaxing = waxing;
        if (moonCanvas && moonTexture) drawMoonPhase(moonCanvas, moonTexture, effPhase, waxing, moonBase);
      }
    }

    // Planetas
    for (const p of sky.planets) {
      const s = planetSprites.get(p.key);
      if (!s) continue;
      const dir = equatorialToWorld(p.ra, p.dec, lat, lst);
      const alt = Math.asin(clamp(dir.y, -1, 1)) * RAD;
      const maxMag = quality === 'baja' ? 2.0 : (quality === 'alta' ? 6.2 : 5.4);
      const vis = p.mag <= maxMag ? smoothstep(-1, 4, alt) : 0;
      s.position.copy(focus).addScaledVector(dir, sunR);
      s.material.opacity = vis;
      s.visible = vis > 0.01;
    }

    current.palette = palette;
    return palette;
  }

  function update(dt, focus, dayTime, dayIndex, env = {}) {
    const fx = focus && Number.isFinite(focus.x) ? focus.x : 0;
    const fy = focus && Number.isFinite(focus.y) ? focus.y : 0;
    const fz = focus && Number.isFinite(focus.z) ? focus.z : 0;
    root.position.set(fx, fy, fz);

    current.dayTime = Number.isFinite(dayTime) ? dayTime : current.dayTime;
    current.dayIndex = Number.isFinite(dayIndex) ? dayIndex : current.dayIndex;

    // Ciclo lunar de 28 días + marea alta/baja
    const tideOverride = env && 'tideOverride' in env ? env.tideOverride : proceduralClouds.tideOverride;
    const lunarDayOffset = env && Number.isFinite(Number(env.lunarDayOffset))
      ? Number(env.lunarDayOffset)
      : proceduralClouds.lunarDayOffset;
    current.lunarTide = computeLunarTide(current.dayIndex, current.dayTime, {
      tideOverride,
      lunarDayOffset
    });

    const ms = baseUTC + (current.dayIndex + current.dayTime + lunarDayOffset) * DAY_MS;
    current.ms = ms;
    const lst = localSiderealDeg(ms, observer.lon);
    current.lst = lst;
    updateEquatorialRotation(lst);

    if (!current.sun || Math.abs(ms - (current.lastAstroMs || 0)) > 30000) {
      const sol = solarSystemAt(ms);
      current.sun = sol.sun;
      current.moon = sol.moon;
      current.planets = sol.planets;
      current.lastAstroMs = ms;
    }
    const localSky = {
      sun: current.sun,
      moon: current.moon,
      planets: current.planets
    };
    const activeSeason = env && env.season ? env.season : proceduralClouds.season;
    const sunsetOverride = env && 'sunsetOverride' in env ? env.sunsetOverride : proceduralClouds.sunsetOverride;
    const sunsetPreset = pickSunsetPalette(current.dayIndex, activeSeason, current.lunarTide, sunsetOverride);
    const palette = updateSprites(localSky, lst, root.position, sunsetPreset);
    const eclipseDim = current.eclipse && current.eclipse.type === 'solar'
      ? 1 - 0.86 * current.eclipse.magnitude
      : 1;
    current.clouds = proceduralClouds.update(dt, {
      season: activeSeason,
      sunsetOverride,
      dayIndex: current.dayIndex,
      dayTime: current.dayTime,
      lunarTide: current.lunarTide,
      palette,
      sunDir: current.sunDir,
      moonDir: current.moonDir,
      eclipseDim
    });

    return {
      palette,
      sunDirection: current.sunDir,
      moonDirection: current.moonDir,
      sunAlt: current.sunAlt,
      eclipse: current.eclipse,
      lst,
      lunarTide: current.lunarTide,
      clouds: current.clouds,
      sunset: sunsetPreset
    };
  }

  function setCenter() {}

  function dispose() {
    proceduralClouds.dispose();
    scene.remove(root);
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  return {
    group: root,
    celestial,
    clouds: proceduralClouds,
    update,
    setCenter,
    dispose,
    setCloudsEnabled(on) {
      cloudsEnabled = on !== false;
      proceduralClouds.setEnabled(cloudsEnabled);
    },
    setSeason(seasonKey) { proceduralClouds.setSeason(seasonKey); },
    setTideOverride(mode) { proceduralClouds.setTideOverride(mode); },
    setLunarDayOffset(days) { proceduralClouds.setLunarDayOffset(days); },
    setSunsetOverride(preset) { proceduralClouds.setSunsetOverride(preset); },
    getCloudStatus() { return proceduralClouds.getStatus(); },
    get ready() { return ready; },
    get state() { return current; }
  };
}
