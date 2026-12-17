// dixarHairCloth.js - Sistema de cabello 3D procedural y ropa fluida adaptado de Dixar3D
// Combina el generador de mechones tubulares de Dixar3D (hairSystem.js + hairStyles.js)
// y los perfiles anatomicos lofted (generate_assets.py) con simulacion GPU en tiempo real
// para movimiento fluido de cabello y prendas (viento, inercia, giro y despeje de piernas).

import * as THREE from 'three';

function mulberry32(a) {
  let s = a >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

const UP = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);

// Catalogo de estilos de cabello (alineado con Dixar3D hairStyles.js + Barberia Hikland)
export const DIXAR_HAIR_PRESETS = {
  buzz: {
    dir: [0, -0.35, -0.15], max: 0.25, len: 0.028, amp: 0.0,
    flowAmp: 0.08, strandScale: 0.85, capCoverage: 1.0
  },
  short: {
    dir: [0, -0.95, -0.18], max: 0.78, len: 0.085, amp: 0.14,
    flowAmp: 0.36, strandScale: 1.0, capCoverage: 1.0, bangs: true
  },
  clasico: {
    dir: [0.22, -0.92, -0.22], max: 0.76, len: 0.095, amp: 0.12,
    flowAmp: 0.42, strandScale: 1.02, capCoverage: 1.0, bangs: true
  },
  slick: {
    dir: [0, -0.32, -0.96], max: 0.74, len: 0.13, amp: 0.06,
    flowAmp: 0.48, strandScale: 1.0, capCoverage: 1.0
  },
  pompadour: {
    dir: [0, 0.34, -0.92], max: 0.62, len: 0.125, amp: 0.08,
    flowAmp: 0.38, strandScale: 1.08, capCoverage: 1.0, crestLift: 0.045
  },
  mohawk: {
    dir: [0, 0.92, -0.20], max: 0.32, len: 0.13, amp: 0.05,
    flowAmp: 0.46, strandScale: 1.12, capCoverage: 0.25, mohawk: true
  },
  bob: {
    dir: [0, -1.0, -0.14], max: 0.92, len: 0.195, amp: 0.24,
    flowAmp: 0.88, strandScale: 1.08, capCoverage: 1.0, bangs: true
  },
  curly: {
    dir: [0, -0.92, -0.12], max: 0.84, len: 0.165, amp: 0.78,
    flowAmp: 0.78, strandScale: 1.15, capCoverage: 1.0
  },
  long: {
    dir: [0, -1.0, -0.22], max: 0.96, len: 0.32, amp: 0.18,
    flowAmp: 1.12, strandScale: 1.06, capCoverage: 1.0, bangs: true
  },
  wavy: {
    dir: [0, -1.0, -0.20], max: 0.95, len: 0.34, amp: 0.46,
    flowAmp: 1.18, strandScale: 1.08, capCoverage: 1.0, bangs: true
  },
  ponytail: {
    dir: [0, -0.36, -0.94], max: 0.80, len: 0.115, amp: 0.08,
    flowAmp: 0.40, strandScale: 0.96, capCoverage: 1.0, ponytail: true
  }
};

// ---------------- Uniforms y simulacion fluida compartida por personaje ----------------
export function createFlowUniforms(seed = 1) {
  const phase = ((seed >>> 0) % 6283) * 0.001;
  return {
    uFlowTime: { value: phase },
    // drag local: x = inercia lateral de giro, y = elevacion vertical (salto/caida), z = arrastre hacia atras
    uFlowDrag: { value: new THREE.Vector3(0, 0, 0) },
    uFlowWind: { value: new THREE.Vector2(0.018, -0.012) },
    uLegStride: { value: new THREE.Vector2(0, 0) },
    _state: {
      dragX: 0,
      dragY: 0,
      dragZ: 0,
      velX: 0,
      velY: 0,
      velZ: 0,
      lastYaw: null,
      windPhase: phase
    }
  };
}

export function updateFlowUniforms(flowUniforms, dt, motion = {}) {
  if (!flowUniforms || !flowUniforms._state) return;
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 0.001, 0.06);
  const st = flowUniforms._state;

  flowUniforms.uFlowTime.value += safeDt;
  st.windPhase += safeDt;

  const speed = Number.isFinite(motion.speed) ? Math.max(0, motion.speed) : 0;
  const state = motion.state || 'idle';
  const yaw = Number.isFinite(motion.yaw) ? motion.yaw : null;

  let turnRate = 0;
  if (yaw !== null && st.lastYaw !== null) {
    let diff = yaw - st.lastYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    turnRate = clamp(diff / safeDt, -5.5, 5.5);
  }
  if (yaw !== null) st.lastYaw = yaw;

  // Objetivo de inercia fisica para cabello y tela
  let targetZ = -clamp(speed * 0.024, 0, 0.24);
  let targetY = 0;
  if (state === 'run') {
    targetZ = -clamp(0.08 + speed * 0.022, 0.08, 0.28);
    targetY = 0.025;
  } else if (state === 'fly') {
    targetZ = -0.30;
    targetY = 0.06;
  } else if (state === 'jump') {
    targetY = -0.055;
    targetZ -= 0.04;
  } else if (state === 'fall') {
    targetY = 0.14;
    targetZ -= 0.06;
  } else if (state === 'swim') {
    targetZ = -0.18;
    targetY = 0.05;
  } else if (state === 'ride') {
    targetZ = -clamp(0.09 + speed * 0.015, 0.09, 0.26);
  }

  const targetX = clamp(-turnRate * 0.036, -0.16, 0.16);

  // Resorte amortiguado suave (sin vibracion ni NaN)
  const k = 38.0;
  const damp = 9.5;
  st.velX += ((targetX - st.dragX) * k - st.velX * damp) * safeDt;
  st.velY += ((targetY - st.dragY) * k - st.velY * damp) * safeDt;
  st.velZ += ((targetZ - st.dragZ) * k - st.velZ * damp) * safeDt;

  st.dragX = clamp(st.dragX + st.velX * safeDt, -0.24, 0.24);
  st.dragY = clamp(st.dragY + st.velY * safeDt, -0.16, 0.22);
  st.dragZ = clamp(st.dragZ + st.velZ * safeDt, -0.34, 0.12);

  flowUniforms.uFlowDrag.value.set(st.dragX, st.dragY, st.dragZ);

  // Brisa costera organica (varia suavemente con el tiempo)
  const gust = 0.65 + 0.35 * Math.sin(st.windPhase * 0.47) * Math.cos(st.windPhase * 0.23);
  const wx = (0.016 + 0.014 * Math.sin(st.windPhase * 0.61)) * gust;
  const wz = (-0.014 + 0.012 * Math.cos(st.windPhase * 0.53)) * gust;
  flowUniforms.uFlowWind.value.set(wx, wz);

  const legL = Number.isFinite(motion.legLRotX) ? motion.legLRotX : 0;
  const legR = Number.isFinite(motion.legRRotX) ? motion.legRRotX : 0;
  flowUniforms.uLegStride.value.set(legL, legR);
}

// ---------------- Materiales con deformacion fluida GPU y SSS de piel ----------------
export function makeFluidMaterial(matOpts = {}, flowOpts = {}) {
  const mode = flowOpts.mode === 'cloth' ? 1.0 : 0.0;
  const flowAmp = Number.isFinite(flowOpts.amp) ? flowOpts.amp : 1.0;
  const uniforms = flowOpts.uniforms || createFlowUniforms(1);

  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
    ...matOpts
  });
  // Protege brillo sedoso del cabello y piel contra flattenMaterials() de sandbox.js
  mat.userData.flat = true;
  mat.userData.dixarFluid = true;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFlowTime = uniforms.uFlowTime;
    shader.uniforms.uFlowDrag = uniforms.uFlowDrag;
    shader.uniforms.uFlowWind = uniforms.uFlowWind;
    shader.uniforms.uLegStride = uniforms.uLegStride;
    shader.uniforms.uFlowAmp = { value: flowAmp };
    shader.uniforms.uFlowMode = { value: mode };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aFlow;
        uniform float uFlowTime;
        uniform vec3 uFlowDrag;
        uniform vec2 uFlowWind;
        uniform vec2 uLegStride;
        uniform float uFlowAmp;
        uniform float uFlowMode;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          float fw = clamp(aFlow.x, 0.0, 1.0);
          if (fw > 0.001 && uFlowAmp > 0.001) {
            float ph = aFlow.y;
            if (uFlowMode < 0.5) {
              // CABELLO FLUIDO: arco cuadratico desde la raiz (raiz 100% anclada)
              float flex = fw * fw * uFlowAmp;
              float w1 = sin(uFlowTime * 2.6 + ph + transformed.y * 5.8);
              float w2 = cos(uFlowTime * 4.2 + ph * 1.7 + transformed.x * 6.5);
              float gust = 0.62 + 0.38 * sin(uFlowTime * 0.95 + ph * 0.45);
              float trailMag = clamp(length(uFlowDrag.xz) * 3.2 + 0.18, 0.0, 1.6);
              transformed.x += (uFlowDrag.x * 0.72 + uFlowWind.x * gust + w1 * 0.017 + w2 * 0.006 + aFlow.z * 0.014 * trailMag) * flex;
              transformed.z += (uFlowDrag.z * 0.85 + uFlowWind.y * gust + w2 * 0.014 + (aFlow.w < 0.0 ? -0.022 : 0.010) * trailMag) * flex;
              transformed.y += (uFlowDrag.y * 0.65 + abs(uFlowDrag.z) * 0.24 + w1 * 0.005) * flex;
            } else {
              // TELA FLUIDA: faldas, chaquetas, tunicas, capas y bufandas con despeje de piernas
              float flex = pow(fw, 1.32) * uFlowAmp;
              float r1 = sin(uFlowTime * 3.1 + ph * 2.0 - transformed.y * 6.0);
              float r2 = cos(uFlowTime * 1.9 - ph * 3.0 + transformed.y * 4.2);
              float spd = clamp(length(uFlowDrag.xz) * 3.5, 0.0, 1.8);
              float leftMask = clamp(-aFlow.z * 0.5 + 0.5, 0.0, 1.0);
              float rightMask = 1.0 - leftMask;
              float activeLeg = uLegStride.x * leftMask + uLegStride.y * rightMask;
              float frontPush = max(0.0, -activeLeg) * max(0.0, aFlow.w);
              float backPush = max(0.0, activeLeg) * max(0.0, -aFlow.w);
              float strideSpread = (frontPush + backPush) * 0.20;
              transformed.z += (frontPush * 0.23 - backPush * 0.19) * flex;
              transformed.x += (aFlow.z * (strideSpread * 0.36 + spd * 0.024) + uFlowDrag.x * 0.65 + uFlowWind.x + r1 * (0.011 + spd * 0.014)) * flex;
              transformed.z += (uFlowDrag.z * 0.85 + uFlowWind.y + r2 * (0.012 + spd * 0.015)) * flex;
              transformed.y += (uFlowDrag.y * 0.42 + (frontPush + backPush) * 0.04 + spd * 0.014) * flex;
            }
          }
        }`
      );
  };
  mat.customProgramCacheKey = () => `dixar-fluid-v1-${mode > 0.5 ? 'cloth' : 'hair'}`;
  return mat;
}

// Material de piel calida con SSS aproximado (portado de Dixar3D glbAvatar.js)
// Para NPCs usa MeshLambertMaterial compartido en cache para evitar recompilacion de shaders.
const NPC_SKIN_MAT_CACHE = new Map();
const NPC_CLOTH_MAT_CACHE = new Map();

export function getSharedNpcLambert(colorHex, opts = {}) {
  const col = new THREE.Color(colorHex).getHex();
  const key = `${col}|${opts.doubleSide ? 'ds' : 'fs'}|${opts.vertexColors ? 'vc' : 'no'}`;
  if (NPC_CLOTH_MAT_CACHE.has(key)) return NPC_CLOTH_MAT_CACHE.get(key);
  const mat = new THREE.MeshLambertMaterial({
    color: col,
    vertexColors: !!opts.vertexColors,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
  mat.userData.flat = true;
  mat.userData.sharedMaterial = true;
  NPC_CLOTH_MAT_CACHE.set(key, mat);
  return mat;
}

export function makeDixarSkinMaterial(colorHex, detail = 'player') {
  if (detail !== 'player') {
    const col = new THREE.Color(colorHex).getHex();
    if (NPC_SKIN_MAT_CACHE.has(col)) return NPC_SKIN_MAT_CACHE.get(col);
    const mat = new THREE.MeshLambertMaterial({ color: col });
    mat.userData.flat = true;
    mat.userData.sharedMaterial = true;
    NPC_SKIN_MAT_CACHE.set(col, mat);
    return mat;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.54,
    metalness: 0.0
  });
  mat.userData.flat = true;
  mat.onBeforeCompile = (shader) => {
    if (shader.fragmentShader.includes('#include <dithering_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `{
          float sssRim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.8);
          gl_FragColor.rgb += vec3(0.95, 0.44, 0.30) * sssRim * 0.13;
        }
        #include <dithering_fragment>`
      );
    }
  };
  mat.customProgramCacheKey = () => 'dixar-skin-sss-v1';
  return mat;
}

// ---------------- Generador de mechones de cabello (Dixar3D hairSystem.js optimizado) ----------------
function isScalp(n, preset) {
  if (preset && preset.mohawk) {
    return Math.abs(n.x) < 0.24 && n.y > -0.15 && n.z > -0.78 && n.z < 0.65;
  }
  if (n.y < -0.34) return false;
  if (n.z > 0.24 && n.y < 0.52) return false;
  const hairlineY = lerp(-0.32, 0.52, (n.z + 1) * 0.5);
  return n.y > hairlineY;
}

function sampleScalp(rng, preset) {
  for (let k = 0; k < 64; k++) {
    const u = rng() * 2 - 1;
    const az = rng() * Math.PI * 2;
    const su = Math.sqrt(Math.max(0, 1 - u * u));
    const n = new THREE.Vector3(su * Math.cos(az), u, su * Math.sin(az));
    if (isScalp(n, preset)) return n;
  }
  return new THREE.Vector3(0, 1, 0);
}

function addFlowTube(buffers, pts, radius, color, ringSegs, rootShade, tipShade, taper, phase, flowScale = 1.0) {
  const { positions, normals, colors, flows, indices } = buffers;
  const n = pts.length;
  const side = new THREE.Vector3();
  const up2 = new THREE.Vector3();
  const T = new THREE.Vector3();
  const p = new THREE.Vector3();

  let prevSide = null;
  for (let i = 0; i < n; i++) {
    if (i === 0) T.copy(pts[1]).sub(pts[0]);
    else if (i === n - 1) T.copy(pts[n - 1]).sub(pts[n - 2]);
    else T.copy(pts[i + 1]).sub(pts[i - 1]);
    if (T.lengthSq() < 1e-8) T.set(0, -1, 0);
    else T.normalize();

    side.crossVectors(T, UP);
    if (side.lengthSq() < 1e-6) side.crossVectors(T, X_AXIS);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    if (prevSide && prevSide.dot(side) < 0) side.negate();
    prevSide = side.clone();
    up2.crossVectors(side, T).normalize();

    const t = n <= 1 ? 0 : i / (n - 1);
    // Perfil de mechon suave: lleno cerca de la raiz y afinado hacia la punta
    const widthProfile = Math.sin(Math.min(1, t * 0.85 + 0.15) * Math.PI * 0.5);
    const r = Math.max(0.0022, radius * (1 - taper * t * t) * (0.72 + 0.34 * widthProfile));
    const sh = rootShade + (tipShade - rootShade) * t;
    const fw = clamp(t * flowScale, 0, 1);

    const baseIdx = positions.length / 3;
    const radialSide = clamp(pts[i].x * 5.0, -1, 1);
    const radialFront = clamp(pts[i].z * 5.0, -1, 1);

    for (let k = 0; k < ringSegs; k++) {
      const a = (k / ringSegs) * Math.PI * 2;
      // Seccion ligeramente aplanada (tipo cinta esculpida) para cubrir mejor sin ruido
      const ca = Math.cos(a) * 1.25;
      const sa = Math.sin(a) * 0.78;
      p.copy(pts[i]).addScaledVector(side, ca * r).addScaledVector(up2, sa * r);
      positions.push(p.x, p.y, p.z);
      const nx = side.x * ca + up2.x * sa;
      const ny = side.y * ca + up2.y * sa;
      const nz = side.z * ca + up2.z * sa;
      const nl = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / nl, ny / nl, nz / nl);
      colors.push(color.r * sh, color.g * sh, color.b * sh);
      flows.push(fw, phase, radialSide, radialFront);
    }

    if (i < n - 1) {
      for (let k = 0; k < ringSegs; k++) {
        const k2 = (k + 1) % ringSegs;
        const a0 = baseIdx + k, a1 = baseIdx + k2;
        const b0 = baseIdx + ringSegs + k, b1 = baseIdx + ringSegs + k2;
        indices.push(a0, b0, a1, a1, b0, b1);
      }
    }
  }
}

const HAIR_GEO_CACHE = new Map();

function buildDixarHairGeometry(styleKey, detail, seedBucket, radius) {
  const cacheKey = `${styleKey}|${detail}|${seedBucket}|${radius.toFixed(3)}`;
  if (HAIR_GEO_CACHE.has(cacheKey)) return HAIR_GEO_CACHE.get(cacheKey);

  const preset = DIXAR_HAIR_PRESETS[styleKey] || DIXAR_HAIR_PRESETS.short;
  const rng = mulberry32(101 + seedBucket * 7919 + styleKey.length * 131);
  const isPlayer = detail === 'player';

  const strandCount = isPlayer
    ? (styleKey === 'buzz' ? 40 : 72)
    : (styleKey === 'buzz' ? 12 : 18);
  const segments = isPlayer ? 5 : 3;
  const ringSegs = isPlayer ? 4 : 3;

  // Escala elipsoidal del craneo (cabeza realista ligeramente ovalada en Y y Z)
  const rx = radius * 0.94;
  const ry = radius * 1.04;
  const rz = radius * 1.01;
  const minOutside = 1.02;

  const fallDir = new THREE.Vector3(preset.dir[0], preset.dir[1], preset.dir[2]).normalize();
  const fallMax = preset.max;
  const amp = preset.amp || 0;
  const baseWhite = new THREE.Color(0xffffff); // tintado via mat.color para compartir geometria!

  function growStrand(n, len, cp, extraFlow = 1.0) {
    const lift = clamp(n.y, 0, 1);
    const step = len / segments;
    let p = new THREE.Vector3(n.x * rx * 1.02, n.y * ry * 1.02, n.z * rz * 1.02);
    const pts = [p.clone()];

    for (let s = 1; s <= segments; s++) {
      const t = s / segments;
      const liftAmt = lift * (1 - t) * (preset.crestLift ? 1.45 : 0.72);
      const thickness = 0.08 + (1 - fallMax) * 0.72;
      const dir = new THREE.Vector3()
        .addScaledVector(UP, liftAmt)
        .addScaledVector(n, thickness)
        .addScaledVector(fallDir, fallMax);

      // Evita que los mechones frontales tapen los ojos: se abren a los lados o caen en fleco suave
      if (n.z > 0.15) {
        if (preset.bangs && n.y > 0.48 && Math.abs(n.x) < 0.58) {
          dir.x += (n.x >= 0 ? 0.35 : -0.35) * (0.4 + t * 0.6);
          dir.z += 0.12 * (1 - t);
        } else {
          dir.z -= n.z * (0.60 + 1.05 * t);
          dir.x += Math.sign(n.x || 1) * 0.25 * t;
        }
      }

      // Despeje natural en la espalda/hombros para cabello largo/ondulado
      if (len > 0.18 && p.y < -ry * 0.55) {
        dir.z -= 0.26 * t;
        dir.x += Math.sign(p.x || 1) * 0.12 * t;
      }

      if (amp > 0) {
        const sd = new THREE.Vector3().crossVectors(dir, UP);
        if (sd.lengthSq() < 1e-6) sd.set(1, 0, 0);
        sd.normalize();
        const waveAngle = Math.sin(cp + t * (4.5 + amp * 8.5)) * amp * 0.42;
        dir.applyAxisAngle(sd, waveAngle);
      }

      dir.normalize();
      p = p.clone().addScaledVector(dir, step);

      // Mantener fuera de la elipsoide craneal para 0 clipping con la cabeza
      const ellipD = Math.hypot(p.x / rx, p.y / ry, p.z / rz);
      if (ellipD < minOutside && ellipD > 1e-5 && p.y > -ry * 0.55) {
        const push = minOutside / ellipD;
        p.multiplyScalar(push);
      }
      pts.push(p.clone());
    }
    return { pts, flowScale: extraFlow };
  }

  const buffers = { positions: [], normals: [], colors: [], flows: [], indices: [] };
  const baseStrandRadius = radius * (isPlayer ? 0.185 : 0.31) * (preset.strandScale || 1.0);

  // 1) Mechones principales en pares espejados para volumen simetrico natural
  const pairCount = Math.max(12, Math.floor(strandCount * 0.5));
  for (let i = 0; i < pairCount; i++) {
    const n = sampleScalp(rng, preset);
    const lenJitter = 0.80 + 0.36 * rng();
    // Fleco un poco mas corto en la frente
    const frontFactor = (n.z > 0.32 && preset.bangs) ? 0.52 : 1.0;
    const len = preset.len * lenJitter * frontFactor;
    const cp = rng() * Math.PI * 2;
    const ph = rng() * Math.PI * 2;

    const g1 = growStrand(n, len, cp, frontFactor < 0.7 ? 0.55 : 1.0);
    addFlowTube(buffers, g1.pts, baseStrandRadius * (0.85 + rng() * 0.32), baseWhite, ringSegs, 0.72, 1.16, 0.78, ph, g1.flowScale);

    if (Math.abs(n.x) > 0.04) {
      const nm = new THREE.Vector3(-n.x, n.y, n.z);
      const ptsm = g1.pts.map((pt) => new THREE.Vector3(-pt.x, pt.y, pt.z));
      addFlowTube(buffers, ptsm, baseStrandRadius * (0.85 + rng() * 0.32), baseWhite, ringSegs, 0.72, 1.16, 0.78, ph + 1.37, g1.flowScale);
    }
  }

  // 2) Coleta fluida (ponytail) con multiples mechones colgantes que se balancean
  if (preset.ponytail) {
    const tailStrands = isPlayer ? 18 : 10;
    const tailSegs = isPlayer ? 8 : 6;
    const anchor = new THREE.Vector3(0, ry * 0.24, -rz * 1.06);
    for (let i = 0; i < tailStrands; i++) {
      const ang = (i / tailStrands) * Math.PI * 2 + rng() * 0.3;
      const spread = 0.012 + rng() * 0.024;
      const tailLen = 0.26 + rng() * 0.10;
      const ph = rng() * Math.PI * 2;
      const pts = [];
      for (let s = 0; s <= tailSegs; s++) {
        const t = s / tailSegs;
        const flare = Math.sin(t * Math.PI * 0.85) * 0.055;
        const px = anchor.x + Math.cos(ang) * (spread + flare);
        const py = anchor.y + Math.sin(t * Math.PI * 0.35) * 0.035 - t * tailLen;
        const pz = anchor.z - Math.pow(t, 0.72) * 0.14 + Math.sin(ang) * (spread + flare * 0.65);
        pts.push(new THREE.Vector3(px, py, pz));
      }
      addFlowTube(buffers, pts, baseStrandRadius * 0.95, baseWhite, ringSegs, 0.68, 1.18, 0.76, ph, 1.25);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buffers.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buffers.normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buffers.colors, 3));
  geo.setAttribute('aFlow', new THREE.Float32BufferAttribute(buffers.flows, 4));
  geo.setIndex(buffers.indices);
  geo.computeBoundingSphere();

  HAIR_GEO_CACHE.set(cacheKey, geo);
  return geo;
}

const CAP_GEO_CACHE = new Map();
const BAND_GEO_CACHE = new Map();
const BROW_GEO_CACHE = new Map();
const SKIRT_GEO_CACHE = new Map();
const HEM_GEO_CACHE = new Map();
const CAPE_GEO_CACHE = new Map();
const SCARF_GEO_CACHE = new Map();

export function buildDixarHair({
  style = 'short',
  color = 0x3a2418,
  seed = 7,
  radius = 0.145,
  detail = 'npc',
  flowUniforms = null
} = {}) {
  const styleKey = DIXAR_HAIR_PRESETS[style] ? style : 'short';
  const preset = DIXAR_HAIR_PRESETS[styleKey];
  const isPlayer = detail === 'player';
  const seedBucket = ((seed >>> 0) % (isPlayer ? 4 : 2));

  const baseColor = new THREE.Color(color);
  const lum = baseColor.r * 0.299 + baseColor.g * 0.587 + baseColor.b * 0.114;
  if (lum < 0.10) baseColor.lerp(new THREE.Color(0x3a2f28), 0.45);

  const group = new THREE.Group();
  group.name = 'dixar_hair_' + styleKey;

  // 1) Casquete craneal ajustado (geometria compartida en cache)
  if ((preset.capCoverage || 1) > 0.4) {
    const capKey = `${radius.toFixed(3)}|${isPlayer ? 'p' : 'n'}`;
    let capGeo = CAP_GEO_CACHE.get(capKey);
    if (!capGeo) {
      capGeo = new THREE.SphereGeometry(radius * 1.025, isPlayer ? 12 : 9, isPlayer ? 9 : 7, 0, Math.PI * 2, 0, Math.PI * 0.58);
      capGeo.scale(0.95, 1.05, 1.02);
      CAP_GEO_CACHE.set(capKey, capGeo);
    }
    const capColorHex = baseColor.clone().multiplyScalar(0.76).getHex();
    const capMat = isPlayer
      ? (() => { const m = new THREE.MeshStandardMaterial({ color: capColorHex, roughness: 0.62, metalness: 0.04 }); m.userData.flat = true; return m; })()
      : getSharedNpcLambert(capColorHex);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.userData.sharedGeometry = true;
    cap.rotation.x = -0.22;
    cap.position.set(0, radius * 0.05, -radius * 0.05);
    group.add(cap);
  }

  // 2) Mechones 3D Dixar3D (jugador con shader fluido GPU; NPC con material Lambert compartido sin recompilar)
  const geo = buildDixarHairGeometry(styleKey, detail, seedBucket, radius);
  const hairMat = isPlayer
    ? makeFluidMaterial({
        color: baseColor,
        roughness: 0.44,
        metalness: 0.06,
        vertexColors: true,
        side: THREE.DoubleSide
      }, {
        mode: 'hair',
        amp: preset.flowAmp || 0.5,
        uniforms: flowUniforms || createFlowUniforms(seed)
      })
    : getSharedNpcLambert(baseColor.getHex(), { vertexColors: true, doubleSide: true });

  const strands = new THREE.Mesh(geo, hairMat);
  strands.userData.sharedGeometry = true;
  strands.castShadow = isPlayer;
  strands.receiveShadow = false;
  group.add(strands);

  // 3) Liga/banda decorativa en coleta si es ponytail
  if (preset.ponytail) {
    const bKey = radius.toFixed(3);
    let bandGeo = BAND_GEO_CACHE.get(bKey);
    if (!bandGeo) {
      bandGeo = new THREE.TorusGeometry(radius * 0.24, radius * 0.065, 5, 10);
      BAND_GEO_CACHE.set(bKey, bandGeo);
    }
    const bandMat = getSharedNpcLambert(0xd94862);
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.userData.sharedGeometry = true;
    band.position.set(0, radius * 0.25, -radius * 1.04);
    band.rotation.x = Math.PI * 0.35;
    group.add(band);
  }

  return group;
}

// ---------------- Cejas 3D esculpidas articulables (Dixar3D buildEyebrowSystem ligero) ----------------
export function buildDixarEyebrows({ color = 0x2a1a10, arched = false, radius = 0.145 } = {}) {
  const browColorHex = new THREE.Color(color).multiplyScalar(0.82).getHex();
  const mat = getSharedNpcLambert(browColorHex);
  const g = new THREE.Group();
  g.name = 'dixar_brows';

  for (const s of [-1, 1]) {
    const bKey = `${s}|${arched ? 'a' : 's'}|${radius.toFixed(3)}`;
    let geo = BROW_GEO_CACHE.get(bKey);
    if (!geo) {
      const pts = [
        new THREE.Vector3(s * radius * 0.13, radius * 0.155, radius * 0.965),
        new THREE.Vector3(s * radius * 0.34, radius * (arched ? 0.215 : 0.185), radius * 0.935),
        new THREE.Vector3(s * radius * 0.52, radius * (arched ? 0.172 : 0.162), radius * 0.845)
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      geo = new THREE.TubeGeometry(curve, 5, radius * (arched ? 0.027 : 0.035), 4, false);
      BROW_GEO_CACHE.set(bKey, geo);
    }
    const pivot = new THREE.Group();
    pivot.name = s < 0 ? 'browL' : 'browR';
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.sharedGeometry = true;
    mesh.castShadow = false;
    pivot.add(mesh);
    g.add(pivot);
    if (s < 0) g.userData.browL = pivot;
    else g.userData.browR = pivot;
  }
  return g;
}

// ---------------- Geometria anatomica lofted con ondas de tela (Dixar3D generate_assets.py) ----------------
// rings: Array<{ y, rx, rz, flow?, offsetZ? }>
export function buildLoftedTubeGeometry(rings, {
  radialSegs = 18,
  ripple = 0.0,
  rippleFreq = 6,
  pleatDepth = 0.0,
  pleatCount = 12,
  capTop = false,
  capBottom = false
} = {}) {
  const positions = [];
  const uvs = [];
  const flows = [];
  const indices = [];

  const ringCount = rings.length;
  for (let i = 0; i < ringCount; i++) {
    const r = rings[i];
    const v = ringCount <= 1 ? 0 : i / (ringCount - 1);
    const flowW = r.flow != null ? r.flow : 0;
    const zOff = r.offsetZ || 0;
    for (let k = 0; k <= radialSegs; k++) {
      const u = k / radialSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Pliegues suaves y ondulaciones organicas de tela (aumentan hacia el dobladillo)
      const fold = ripple * Math.sin(theta * rippleFreq + v * 2.2) * (0.35 + 0.65 * v)
        + pleatDepth * Math.cos(theta * pleatCount) * v;
      const x = sinT * (r.rx + fold);
      const z = cosT * (r.rz + fold * 0.85) + zOff;
      positions.push(x, r.y, z);
      uvs.push(u, v);
      // aFlow: x=peso fluido, y=fase angular, z=lado X (-1..1), w=frente/atras Z (-1..1)
      flows.push(flowW, theta, sinT, cosT);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < ringCount - 1; i++) {
    for (let k = 0; k < radialSegs; k++) {
      const a = i * stride + k;
      const b = a + 1;
      const c = (i + 1) * stride + k;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  if (capTop && ringCount > 0) {
    const r0 = rings[0];
    const centerIdx = positions.length / 3;
    positions.push(0, r0.y, r0.offsetZ || 0);
    uvs.push(0.5, 0);
    flows.push(r0.flow || 0, 0, 0, 0);
    for (let k = 0; k < radialSegs; k++) {
      indices.push(centerIdx, k + 1, k);
    }
  }
  if (capBottom && ringCount > 0) {
    const rLast = rings[ringCount - 1];
    const baseRow = (ringCount - 1) * stride;
    const centerIdx = positions.length / 3;
    positions.push(0, rLast.y, rLast.offsetZ || 0);
    uvs.push(0.5, 1);
    flows.push(rLast.flow || 0, 0, 0, 0);
    for (let k = 0; k < radialSegs; k++) {
      indices.push(centerIdx, baseRow + k, baseRow + k + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aFlow', new THREE.Float32BufferAttribute(flows, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// ---------------- Prendas fluidas modulares (falda, faldones de chaqueta, capa, bufanda) ----------------
export function buildFluidSkirt({
  lengthStyle = 'mediana',
  color = 0x3b4863,
  map = null,
  waistRx = 0.19,
  waistRz = 0.145,
  flowUniforms = null,
  detail = 'npc'
} = {}) {
  const isPlayer = detail === 'player';
  const cfg = {
    mini: { drop: 0.30, flare: 1.38, amp: 0.72 },
    corta: { drop: 0.42, flare: 1.54, amp: 0.90 },
    mediana: { drop: 0.56, flare: 1.72, amp: 1.05 },
    larga: { drop: 0.76, flare: 1.92, amp: 1.18 }
  }[lengthStyle] || { drop: 0.52, flare: 1.65, amp: 1.0 };

  const key = `${lengthStyle}|${waistRx.toFixed(3)}|${waistRz.toFixed(3)}|${isPlayer ? 'p' : 'n'}`;
  let geo = SKIRT_GEO_CACHE.get(key);
  if (!geo) {
    const segs = isPlayer ? 22 : 12;
    const rows = isPlayer ? 6 : 4;
    const rings = [];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const expand = 1 + (cfg.flare - 1) * Math.pow(t, 0.82);
      rings.push({
        y: -t * cfg.drop,
        rx: waistRx * expand,
        rz: waistRz * (1 + (cfg.flare - 1) * 0.96 * Math.pow(t, 0.82)),
        flow: Math.pow(t, 1.15)
      });
    }
    geo = buildLoftedTubeGeometry(rings, {
      radialSegs: segs,
      ripple: 0.010,
      rippleFreq: 7,
      pleatDepth: 0.014,
      pleatCount: isPlayer ? 12 : 8
    });
    SKIRT_GEO_CACHE.set(key, geo);
  }
  const mat = isPlayer
    ? makeFluidMaterial({
        color: map ? 0xffffff : color,
        map: map || null,
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide
      }, {
        mode: 'cloth',
        amp: cfg.amp,
        uniforms: flowUniforms
      })
    : getSharedNpcLambert(color, { doubleSide: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'fluid_skirt_' + lengthStyle;
  mesh.userData.sharedGeometry = true;
  mesh.castShadow = isPlayer;
  mesh.receiveShadow = isPlayer;
  return mesh;
}

export function buildFluidHemOrCoatTail({
  drop = 0.24,
  waistRx = 0.215,
  waistRz = 0.155,
  flare = 1.24,
  color = 0x2c4a72,
  map = null,
  openFront = false,
  flowUniforms = null,
  detail = 'npc'
} = {}) {
  const isPlayer = detail === 'player';
  const key = `${drop.toFixed(2)}|${waistRx.toFixed(3)}|${waistRz.toFixed(3)}|${flare.toFixed(2)}|${openFront ? 1 : 0}|${isPlayer ? 'p' : 'n'}`;
  let geo = HEM_GEO_CACHE.get(key);
  if (!geo) {
    const segs = isPlayer ? 20 : 12;
    const rows = isPlayer ? 5 : 3;
    const positions = [];
    const uvs = [];
    const flows = [];
    const indices = [];

    const startA = openFront ? 0.24 : 0;
    const endA = openFront ? (Math.PI * 2 - 0.24) : Math.PI * 2;

    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const expand = 1 + (flare - 1) * t;
      const y = -t * drop;
      for (let k = 0; k <= segs; k++) {
        const u = k / segs;
        const theta = lerp(startA, endA, u);
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const wave = 0.008 * Math.sin(theta * 6.0) * t;
        const x = sinT * (waistRx * expand + wave);
        const z = cosT * (waistRz * expand + wave * 0.8);
        positions.push(x, y, z);
        uvs.push(u, t);
        flows.push(Math.pow(t, 1.1), theta, sinT, cosT);
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < segs; k++) {
        const a = i * stride + k;
        const b = a + 1;
        const c = (i + 1) * stride + k;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aFlow', new THREE.Float32BufferAttribute(flows, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    HEM_GEO_CACHE.set(key, geo);
  }

  const mat = isPlayer
    ? makeFluidMaterial({
        color: map ? 0xffffff : color,
        map: map || null,
        roughness: 0.84,
        metalness: 0.03,
        side: THREE.DoubleSide
      }, {
        mode: 'cloth',
        amp: openFront ? 0.95 : 0.78,
        uniforms: flowUniforms
      })
    : getSharedNpcLambert(color, { doubleSide: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = openFront ? 'fluid_jacket_tail' : 'fluid_tunic_hem';
  mesh.userData.sharedGeometry = true;
  mesh.castShadow = isPlayer;
  mesh.receiveShadow = isPlayer;
  return mesh;
}

export function buildFluidCape({
  widthTop = 0.34,
  widthBottom = 0.64,
  length = 0.96,
  color = 0x7a1f3d,
  emissive = 0x000000,
  emissiveIntensity = 0.0,
  flowUniforms = null,
  detail = 'player'
} = {}) {
  const isPlayer = detail === 'player';
  const key = `${widthTop.toFixed(2)}|${widthBottom.toFixed(2)}|${length.toFixed(2)}|${isPlayer ? 'p' : 'n'}`;
  let geo = CAPE_GEO_CACHE.get(key);
  if (!geo) {
    const segX = isPlayer ? 8 : 6;
    const segY = isPlayer ? 8 : 5;
    const positions = [];
    const uvs = [];
    const flows = [];
    const indices = [];

    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY;
      const w = lerp(widthTop, widthBottom, Math.pow(v, 0.85));
      const y = -v * length;
      const curveBack = -0.04 - v * 0.09 - Math.sin(v * Math.PI) * 0.03;
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const sx = (u - 0.5) * 2;
        const arch = Math.cos(sx * Math.PI * 0.5) * 0.045;
        const x = sx * w * 0.5;
        const z = curveBack - arch + Math.sin(sx * Math.PI * 2.5) * 0.014 * v;
        positions.push(x, y, z);
        uvs.push(u, v);
        flows.push(Math.pow(v, 1.05), u * Math.PI * 2, sx, -1.0);
      }
    }
    const stride = segX + 1;
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = (iy + 1) * stride + ix;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aFlow', new THREE.Float32BufferAttribute(flows, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    CAPE_GEO_CACHE.set(key, geo);
  }

  const mat = isPlayer
    ? makeFluidMaterial({
        color,
        emissive,
        emissiveIntensity,
        roughness: 0.76,
        metalness: 0.06,
        side: THREE.DoubleSide
      }, {
        mode: 'cloth',
        amp: 1.32,
        uniforms: flowUniforms
      })
    : getSharedNpcLambert(color, { doubleSide: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'fluid_cape';
  mesh.userData.sharedGeometry = true;
  mesh.castShadow = isPlayer;
  mesh.receiveShadow = isPlayer;
  return mesh;
}

export function buildFluidScarf({
  color = 0xd94e4e,
  neckRx = 0.145,
  neckRz = 0.125,
  flowUniforms = null,
  detail = 'player'
} = {}) {
  const isPlayer = detail === 'player';
  const g = new THREE.Group();
  g.name = 'fluid_scarf';

  const key = `${neckRx.toFixed(3)}|${neckRz.toFixed(3)}|${isPlayer ? 'p' : 'n'}`;
  let cached = SCARF_GEO_CACHE.get(key);
  if (!cached) {
    const collarGeo = new THREE.TorusGeometry(neckRx, 0.042, 6, 14);
    collarGeo.scale(1.0, 0.85, neckRz / neckRx);

    const segX = 3;
    const segY = isPlayer ? 7 : 4;
    const positions = [];
    const uvs = [];
    const flows = [];
    const indices = [];
    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY;
      const w = lerp(0.085, 0.105, v);
      const y = -v * 0.44;
      const z = -neckRz * 0.9 - v * 0.10;
      const xBase = 0.07 + v * 0.03;
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const sx = (u - 0.5) * 2;
        positions.push(xBase + sx * w * 0.5, y, z + Math.sin(v * 5) * 0.008);
        uvs.push(u, v);
        flows.push(v, v * 3.0 + 1.2, 0.5, -1.0);
      }
    }
    const stride = segX + 1;
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = (iy + 1) * stride + ix;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const tailGeo = new THREE.BufferGeometry();
    tailGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    tailGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    tailGeo.setAttribute('aFlow', new THREE.Float32BufferAttribute(flows, 4));
    tailGeo.setIndex(indices);
    tailGeo.computeVertexNormals();
    cached = { collarGeo, tailGeo };
    SCARF_GEO_CACHE.set(key, cached);
  }

  const collarMat = isPlayer
    ? (() => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02 }); m.userData.flat = true; return m; })()
    : getSharedNpcLambert(color);
  const collar = new THREE.Mesh(cached.collarGeo, collarMat);
  collar.userData.sharedGeometry = true;
  collar.rotation.x = Math.PI * 0.5;
  g.add(collar);

  const tailMat = isPlayer
    ? makeFluidMaterial({
        color,
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide
      }, {
        mode: 'cloth',
        amp: 1.35,
        uniforms: flowUniforms
      })
    : getSharedNpcLambert(color, { doubleSide: true });
  const tail = new THREE.Mesh(cached.tailGeo, tailMat);
  tail.userData.sharedGeometry = true;
  tail.castShadow = isPlayer;
  g.add(tail);
  return g;
}
