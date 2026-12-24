// dixarHumanoid.js - Humanoide 3D realista esculpido inspirado en Dixar3D
// Optimizado para alto rendimiento: geometrías y materiales compartidos para NPCs (0 imágenes PNG),
// patrones textiles ligeros sincronizados con el Armario CSS, y rostro 3D realista de Dixar3D
// con mandíbula/labios articulados y gesticulación bucal (visemas) para cinemáticas de diálogo.

import * as THREE from 'three';
import {
  buildDixarHair,
  buildDixarEyebrows,
  buildLoftedTubeGeometry,
  buildFluidSkirt,
  buildFluidHemOrCoatTail,
  buildFluidCape,
  buildFluidScarf,
  createFlowUniforms,
  updateFlowUniforms,
  makeDixarSkinMaterial,
  getSharedNpcLambert,
  DIXAR_HAIR_PRESETS
} from './dixarHairCloth.js';
import { createFaceExpressionRig } from './faceExpressionRig.js?v=20261218face2';

function attachFaceRig(group, config) {
  if (!config) return null;
  const options = config === true ? {} : (config || {});
  try {
    return createFaceExpressionRig(group, {
      autoBlink: true,
      recomputeNormals: false,
      ...options
    });
  } catch (e) {
    return null;
  }
}

function mulberry32(a) {
  let s = a >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || 'dixar');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function lerp(a, b, t) {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function mixHex(a, b, t) {
  return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
}

// Paletas agradables portadas de Dixar3D (colores armónicos, 0 PNGs pesados)
const DIXAR_SKINS = [0xf2d3b3, 0xe8b98f, 0xd9a066, 0xc98f63, 0xb97a4a, 0x8d6242, 0x6e4832];
const DIXAR_HAIRS = [0x1c1410, 0x3a2418, 0x5a3a22, 0x8a6436, 0x9c3926, 0x2a1d15, 0xb8b2a8];
const DIXAR_EYES = [0x3b2a1c, 0x2b5578, 0x3b6642, 0x5c3c22, 0x4b5868];
const DIXAR_TOPS_M = [0x2f5a87, 0x3b6e4c, 0x525a66, 0x243652, 0x7a4236, 0x485862, 0x6a553d, 0x2d4a4d];
const DIXAR_TOPS_F = [0x784896, 0xbc5878, 0x2c8282, 0xd48535, 0xaa423b, 0xded9cf, 0xc9b16e, 0x3c7aa0, 0x99487a];
const DIXAR_BOTTOMS_M = [0x262c38, 0x303740, 0x2a292e, 0x3c424d, 0x4a4338];
const DIXAR_BOTTOMS_F = [0x282e3b, 0x3a2f4a, 0x4f5666, 0x313840, 0x4c3a2f, 0x2b3648];
const DIXAR_SHOES = [0x21242b, 0x2e2118, 0x3a3d45, 0x4e3726];

const HAIR_M = ['short', 'clasico', 'slick', 'pompadour', 'curly', 'buzz'];
const HAIR_F = ['long', 'wavy', 'bob', 'ponytail', 'curly', 'short'];
const TOP_M = ['chamarra', 'playera', 'guayabera', 'cuadros'];
const TOP_F = ['blusa', 'chamarra', 'playera', 'tunic'];
const BOTTOM_M = ['pants_recto', 'pants_slim', 'pants_cargo'];
const BOTTOM_F = ['pants_slim', 'pants_recto', 'skirt_corta', 'skirt_mediana', 'skirt_larga'];

// =========================================================================
// VISEMAS DIXAR3D (portados de dixar3d/src/character/visemes.js + modelLipSync.js)
// =========================================================================
export const DIXAR_VISEMES = {
  sil: { jaw: 0.00, width: 0.00, pucker: 0.00, upper: 0.00, teeth: 0.00 },
  PP:  { jaw: 0.02, width: -0.18, pucker: 0.25, upper: -0.05, teeth: 0.00 },
  FF:  { jaw: 0.16, width: 0.12, pucker: 0.05, upper: 0.22, teeth: 0.65 },
  TH:  { jaw: 0.22, width: 0.08, pucker: 0.00, upper: 0.14, teeth: 0.55 },
  DD:  { jaw: 0.28, width: 0.06, pucker: 0.00, upper: 0.12, teeth: 0.45 },
  kk:  { jaw: 0.36, width: 0.00, pucker: 0.00, upper: 0.10, teeth: 0.30 },
  CH:  { jaw: 0.30, width: -0.10, pucker: 0.36, upper: 0.18, teeth: 0.40 },
  SS:  { jaw: 0.18, width: 0.24, pucker: 0.00, upper: 0.18, teeth: 0.80 },
  nn:  { jaw: 0.24, width: 0.05, pucker: 0.00, upper: 0.10, teeth: 0.35 },
  RR:  { jaw: 0.32, width: -0.06, pucker: 0.22, upper: 0.12, teeth: 0.35 },
  aa:  { jaw: 0.88, width: 0.14, pucker: 0.00, upper: 0.24, teeth: 0.75 },
  E:   { jaw: 0.50, width: 0.34, pucker: 0.00, upper: 0.22, teeth: 0.85 },
  I:   { jaw: 0.28, width: 0.44, pucker: 0.00, upper: 0.20, teeth: 0.90 },
  O:   { jaw: 0.68, width: -0.34, pucker: 0.72, upper: 0.14, teeth: 0.20 },
  U:   { jaw: 0.42, width: -0.44, pucker: 0.92, upper: 0.10, teeth: 0.10 }
};

// Convierte una línea de diálogo en español a una secuencia cronometrada de visemas Dixar3D
export function textToVisemeTrack(text) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const norm = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const seq = [];
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    const next = norm[i + 1] || '';
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      seq.push({ v: 'sil', dur: 0.045, stress: 0 });
      continue;
    }
    if (ch === ',' || ch === ';' || ch === ':') {
      seq.push({ v: 'sil', dur: 0.14, stress: 0 });
      continue;
    }
    if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
      seq.push({ v: 'sil', dur: 0.20, stress: ch === '!' || ch === '?' ? 0.5 : 0 });
      continue;
    }
    if (ch === 'c' && next === 'h') { seq.push({ v: 'CH', dur: 0.08, stress: 0.3 }); i++; continue; }
    if (ch === 'r' && next === 'r') { seq.push({ v: 'RR', dur: 0.085, stress: 0.35 }); i++; continue; }
    if (ch === 'l' && next === 'l') { seq.push({ v: 'I', dur: 0.075, stress: 0.2 }); i++; continue; }
    if (ch === 'q' && next === 'u') { seq.push({ v: 'kk', dur: 0.07, stress: 0.2 }); i++; continue; }
    if (ch === 'a') seq.push({ v: 'aa', dur: 0.105, stress: 0.7 });
    else if (ch === 'e') seq.push({ v: 'E', dur: 0.095, stress: 0.55 });
    else if (ch === 'i' || ch === 'y') seq.push({ v: 'I', dur: 0.085, stress: 0.45 });
    else if (ch === 'o') seq.push({ v: 'O', dur: 0.105, stress: 0.7 });
    else if (ch === 'u') seq.push({ v: 'U', dur: 0.095, stress: 0.6 });
    else if (ch === 'p' || ch === 'b' || ch === 'm') seq.push({ v: 'PP', dur: 0.07, stress: 0.15 });
    else if (ch === 'f' || ch === 'v') seq.push({ v: 'FF', dur: 0.075, stress: 0.2 });
    else if (ch === 's' || ch === 'z' || ch === 'x') seq.push({ v: 'SS', dur: 0.075, stress: 0.2 });
    else if (ch === 't' || ch === 'd') seq.push({ v: 'DD', dur: 0.068, stress: 0.2 });
    else if (ch === 'n' || ch === 'l') seq.push({ v: 'nn', dur: 0.065, stress: 0.15 });
    else if (ch === 'r') seq.push({ v: 'RR', dur: 0.07, stress: 0.25 });
    else if (ch === 'c' || ch === 'k' || ch === 'g' || ch === 'j') seq.push({ v: 'kk', dur: 0.07, stress: 0.2 });
  }
  seq.push({ v: 'sil', dur: 0.16, stress: 0 });
  return seq;
}

// =========================================================================
// TEXTURAS TEXTILES ULTRA-LIGERAS (32x32 cacheadas, 0 PNGs externos)
// Solo se genera una textura diminuta si el patrón NO es 'liso' (en 'liso' = 0 texturas).
// =========================================================================
const FABRIC_TEX_CACHE = new Map();

export function getPatternTexture(patternId, baseHex, accentHex = 0xf2e4cc) {
  const pat = String(patternId || 'liso');
  if (pat === 'liso' || typeof document === 'undefined') return null;
  const key = `${pat}:${baseHex & 0xffffff}:${accentHex & 0xffffff}`;
  if (FABRIC_TEX_CACHE.has(key)) return FABRIC_TEX_CACHE.get(key);

  const S = 32;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const base = '#' + (baseHex & 0xffffff).toString(16).padStart(6, '0');
  const dark = '#' + mixHex(baseHex, 0x0e141f, 0.38).toString(16).padStart(6, '0');
  const light = '#' + mixHex(baseHex, 0xffffff, 0.24).toString(16).padStart(6, '0');
  const acc = '#' + (accentHex & 0xffffff).toString(16).padStart(6, '0');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);

  if (pat === 'rayas_h') {
    ctx.fillStyle = acc;
    for (let y = 0; y < S; y += 8) ctx.fillRect(0, y, S, 3);
  } else if (pat === 'rayas_v') {
    ctx.fillStyle = acc;
    for (let x = 0; x < S; x += 8) ctx.fillRect(x, 0, 2, S);
  } else if (pat === 'cuadros') {
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < S; i += 16) {
      ctx.fillRect(i, 0, 4, S);
      ctx.fillRect(0, i, S, 4);
    }
    ctx.fillStyle = acc;
    ctx.globalAlpha = 0.42;
    for (let i = 8; i < S; i += 16) {
      ctx.fillRect(i, 0, 2, S);
      ctx.fillRect(0, i, S, 2);
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'vichy') {
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < S; i += 16) {
      ctx.fillRect(i, 0, 8, S);
      ctx.fillRect(0, i, S, 8);
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'espiga') {
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.32;
    for (let i = -S; i < S * 2; i += 8) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke();
    }
    ctx.strokeStyle = dark;
    for (let i = -S; i < S * 2; i += 8) {
      ctx.beginPath(); ctx.moveTo(i + 4, S); ctx.lineTo(i + S + 4, 0); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'rombos') {
    ctx.fillStyle = acc;
    ctx.globalAlpha = 0.55;
    for (let gy = 0; gy < S; gy += 16) {
      for (let gx = 0; gx < S; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(gx + 8, gy + 1);
        ctx.lineTo(gx + 15, gy + 8);
        ctx.lineTo(gx + 8, gy + 15);
        ctx.lineTo(gx + 1, gy + 8);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'costero') {
    ctx.fillStyle = acc;
    ctx.fillRect(0, 12, S, 5);
    ctx.fillStyle = light;
    ctx.fillRect(0, 18, S, 2);
  } else if (pat === 'denim') {
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.16;
    for (let y = 0; y < S; y += 2) {
      for (let x = (y % 4); x < S; x += 4) ctx.fillRect(x, y, 2, 1);
    }
    ctx.fillStyle = dark;
    for (let y = 1; y < S; y += 2) {
      for (let x = ((y + 1) % 4); x < S; x += 4) ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'gala_borde') {
    ctx.fillStyle = acc;
    ctx.fillRect(12, 0, 3, S);
    ctx.fillRect(17, 0, 3, S);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.userData.shared = true;
  FABRIC_TEX_CACHE.set(key, tex);
  return tex;
}

// =========================================================================
// CACHES DE GEOMETRÍAS Y MATERIALES COMPARTIDOS (alto rendimiento en multitudes)
// =========================================================================
const HEAD_GEO_CACHE = new Map();
const SHARED_GEO_CACHE = new Map();
const SHARED_EYE_MATS = new Map();

function cachedGeo(key, builder) {
  let g = SHARED_GEO_CACHE.get(key);
  if (!g) {
    g = builder();
    SHARED_GEO_CACHE.set(key, g);
  }
  return g;
}

function sharedMesh(geo, mat, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.userData.sharedGeometry = true;
  if (opts.name) m.name = opts.name;
  m.castShadow = !!opts.castShadow;
  m.receiveShadow = !!opts.receiveShadow;
  return m;
}

function getSharedEyeMat(kind, colorHex) {
  const key = `${kind}:${colorHex & 0xffffff}`;
  if (SHARED_EYE_MATS.has(key)) return SHARED_EYE_MATS.get(key);
  let mat;
  if (kind === 'catch' || kind === 'cavity' || kind === 'teeth') {
    mat = new THREE.MeshBasicMaterial({ color: colorHex });
  } else if (kind === 'iris' || kind === 'sclera' || kind === 'lip') {
    mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: kind === 'iris' ? 0.14 : (kind === 'sclera' ? 0.24 : 0.42),
      metalness: 0.02
    });
  } else {
    mat = new THREE.MeshLambertMaterial({ color: colorHex });
  }
  mat.userData.flat = true;
  mat.userData.sharedMaterial = true;
  SHARED_EYE_MATS.set(key, mat);
  return mat;
}

// 5 presets de rostro elegidos por el usuario desde la galería 3D (comparten geometría en caché).
export const CHOSEN_FACE_PRESETS = {
  anime_estrella: {
    id: 'anime_estrella', label: '02 · Anime Estrella',
    head: { sx: 0.94, sy: 1.04, sz: 0.96, jawTaper: 0.46, chinW: 6.8, chinAmp: 0.088 },
    eye: { scale: 1.12, tall: 1.18, tilt: -0.05, spacing: 0.052, y: 0.004, iris: 0x8b5cf6 }
  },
  felino_miztli: {
    id: 'felino_miztli', label: '05 · Felino / Nahual',
    head: { sx: 0.99, sy: 0.98, sz: 0.98, jawTaper: 0.44, chinW: 6.2, chinAmp: 0.080 },
    eye: { scale: 1.04, tall: 1.0, tilt: 0.19, spacing: 0.055, y: 0.008, iris: 0xf59e0b }
  },
  celestial_pastel: {
    id: 'celestial_pastel', label: '11 · Celestial Pastel',
    head: { sx: 0.99, sy: 1.02, sz: 0.98, jawTaper: 0.40, chinW: 5.8, chinAmp: 0.072 },
    eye: { scale: 1.16, tall: 1.16, tilt: -0.04, spacing: 0.053, y: 0.004, iris: 0x14b8a6 }
  },
  chibi_mistico: {
    id: 'chibi_mistico', label: '10 · Chibi Místico',
    head: { sx: 1.02, sy: 0.98, sz: 0.99, jawTaper: 0.34, chinW: 5.2, chinAmp: 0.068 },
    eye: { scale: 1.06, tall: 1.2, tilt: 0.05, spacing: 0.053, y: 0.010, iris: 0x2b1b12 }
  },
  chibi_cempasuchil: {
    id: 'chibi_cempasuchil', label: '03 · Chibi Cempasúchil',
    head: { sx: 1.02, sy: 1.01, sz: 0.99, jawTaper: 0.45, chinW: 5.0, chinAmp: 0.070 },
    eye: { scale: 1.10, tall: 1.12, tilt: -0.03, spacing: 0.053, y: 0.010, iris: 0x6366f1 }
  }
};

// Siluetas craneales low-poly "cute & fancy" (3 perfiles base + 5 presets elegidos en la galería)
function getSculptedHeadGeometry(isFemale, detail, faceShape = 'auto') {
  const shape = faceShape !== 'auto' ? faceShape : (isFemale ? 'cute' : 'heroic');
  const key = `${shape}|${detail}`;
  if (HEAD_GEO_CACHE.has(key)) return HEAD_GEO_CACHE.get(key);

  const preset = CHOSEN_FACE_PRESETS[shape] || null;
  const segW = detail === 'player' ? 20 : 14;
  const segH = detail === 'player' ? 14 : 11;
  const r = 0.148;
  const geo = new THREE.SphereGeometry(r, segW, segH);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    // Proporción anime/estilizada: cráneo ligeramente más ancho y mejillas tiernas
    if (preset) {
      x *= preset.head.sx; y *= preset.head.sy; z *= preset.head.sz;
    } else if (shape === 'cute') {
      x *= 0.92; y *= 1.03; z *= 0.97;
    } else if (shape === 'round') {
      x *= 0.95; y *= 1.01; z *= 0.98;
    } else {
      x *= 0.915; y *= 1.05; z *= 0.985;
    }

    // Mandíbula y mentón caricaturescos estilizados (cute en corazón / heroico amistoso)
    if (ny < -0.06) {
      const t = clamp((-ny - 0.06) / 0.94, 0, 1);
      const jawTaper = preset ? preset.head.jawTaper : (shape === 'cute' ? 0.44 : (shape === 'round' ? 0.28 : 0.30));
      x *= (1 - jawTaper * Math.pow(t, 1.45));
      if (nz > 0.08) {
        const chinW = preset ? preset.head.chinW : (shape === 'cute' ? 6.5 : (shape === 'round' ? 3.8 : 4.6));
        const chinAmp = preset ? preset.head.chinAmp : (shape === 'cute' ? 0.075 : (shape === 'round' ? 0.055 : 0.115));
        const chinShape = Math.exp(-nx * nx * chinW) * Math.exp(-Math.pow((ny + 0.74) / 0.26, 2));
        z += r * chinAmp * chinShape * clamp(nz, 0, 1);
        z += r * 0.042 * t * clamp(nz, 0, 1) * Math.exp(-nx * nx * 2.2);
      }
      if (nz < -0.18) {
        z += r * 0.10 * t * clamp(-nz, 0, 1);
      }
    }

    // Mejillas llenitas y suaves (estética amistosa anime/low-poly)
    if (nz > 0.04 && Math.abs(nx) > 0.24 && ny > -0.38 && ny < 0.08) {
      const ckAmp = shape === 'cute' ? 0.095 : (shape === 'round' ? 0.090 : 0.062);
      const ck = Math.exp(-Math.pow((ny + 0.16) / 0.20, 2)) * Math.exp(-Math.pow((Math.abs(nx) - 0.54) / 0.26, 2));
      z += r * ckAmp * ck;
      x += Math.sign(x || 1) * r * (ckAmp * 0.55) * ck;
    }

    // Cuencas oculares amplias para ojos anime grandes
    if (nz > 0.36 && ny > -0.16 && ny < 0.24) {
      const eyeL = Math.exp(-Math.pow((nx + 0.36) / 0.23, 2) - Math.pow((ny - 0.025) / 0.17, 2));
      const eyeR = Math.exp(-Math.pow((nx - 0.36) / 0.23, 2) - Math.pow((ny - 0.025) / 0.17, 2));
      z -= r * 0.105 * (eyeL + eyeR);
    }

    // Arco superciliar sutil
    if (nz > 0.45 && ny > 0.18 && ny < 0.35 && Math.abs(nx) < 0.68) {
      const br = Math.exp(-Math.pow((ny - 0.25) / 0.09, 2)) * (1 - Math.abs(nx) * 0.72);
      z += r * (shape === 'cute' ? 0.022 : 0.042) * br;
    }

    // Hundimiento bucal amplio para integrar paladar, arcadas dentales y lengua
    if (nz > 0.52 && ny > -0.60 && ny < -0.24 && Math.abs(nx) < 0.42) {
      const mRecess = Math.exp(-Math.pow(nx / 0.26, 2) - Math.pow((ny + 0.41) / 0.125, 2));
      z -= r * 0.075 * mRecess;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  HEAD_GEO_CACHE.set(key, geo);
  return geo;
}

function makeFabricMat(color, opts = {}, detail = 'player') {
  const map = opts.map || null;
  if (detail !== 'player' && !map && !opts.forceStandard) {
    return getSharedNpcLambert(color, { doubleSide: !!opts.doubleSide });
  }
  const mat = new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : color,
    roughness: opts.roughness != null ? opts.roughness : 0.84,
    metalness: opts.metalness != null ? opts.metalness : 0.03,
    map,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
  mat.userData.flat = true;
  return mat;
}

function disposeNode(obj) {
  if (obj.geometry && !obj.userData?.sharedGeometry) {
    obj.geometry.dispose();
  }
  if (obj.material) {
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m || m.userData?.sharedMaterial) continue;
      if (m.map && !m.map.userData?.shared) m.map.dispose();
      m.dispose();
    }
  }
}

export function extractPaletteFromSkinTexture() {
  return null;
}

// Resuelve configuración completa y determinista de apariencia (jugador o NPC)
export function resolveDixarAppearance(opts = {}) {
  const isPlayer = !!opts.isPlayer;
  const seed = Number.isFinite(opts.seedNum) ? (opts.seedNum >>> 0) : hashStr(opts.seed || (isPlayer ? 'hikland_hero_v1' : 'npc'));
  const rng = mulberry32(seed);
  const role = String(opts.role || '').toLowerCase();
  const category = String(opts.category || (isPlayer ? 'hero' : 'random')).toLowerCase();

  let gender = opts.gender;
  if (!gender) {
    if (role === 'queen' || role === 'princess') gender = 'female';
    else if (role === 'king' || role === 'prince') gender = 'male';
    else if (isPlayer) gender = 'male';
    else gender = rng() < 0.5 ? 'female' : 'male';
  }
  const isFemale = gender === 'female';

  const skinColor = opts.skinColor || (isPlayer ? 0xe5b892 : DIXAR_SKINS[Math.floor(rng() * DIXAR_SKINS.length)]);
  const hairColor = opts.hairColor || (isPlayer ? 0x2b1d14 : DIXAR_HAIRS[Math.floor(rng() * DIXAR_HAIRS.length)]);
  const eyeColor = opts.eyeColor || (isPlayer ? 0x2b5a7c : DIXAR_EYES[Math.floor(rng() * DIXAR_EYES.length)]);
  let topColor = opts.topColor || (isPlayer
    ? 0x224b6e
    : (isFemale ? DIXAR_TOPS_F : DIXAR_TOPS_M)[Math.floor(rng() * (isFemale ? DIXAR_TOPS_F.length : DIXAR_TOPS_M.length))]);
  const bottomColor = opts.bottomColor || (isPlayer
    ? 0x252d3a
    : (isFemale ? DIXAR_BOTTOMS_F : DIXAR_BOTTOMS_M)[Math.floor(rng() * (isFemale ? DIXAR_BOTTOMS_F.length : DIXAR_BOTTOMS_M.length))]);
  const shoeColor = opts.shoeColor || (isPlayer ? 0x2b1f18 : DIXAR_SHOES[Math.floor(rng() * DIXAR_SHOES.length)]);

  if (opts.color && !opts.topColor) {
    try { topColor = new THREE.Color(opts.color).getHex(); } catch (e) { /* noop */ }
  }

  let hairStyle = opts.hairStyle;
  if (!hairStyle) {
    if (isPlayer) hairStyle = 'clasico';
    else {
      const list = isFemale ? HAIR_F : HAIR_M;
      hairStyle = list[Math.floor(rng() * list.length)];
    }
  }

  let topStyle = opts.topStyle;
  if (!topStyle) {
    if (isPlayer) topStyle = 'chamarra';
    else if (category === 'royal' || role === 'king' || role === 'queen' || role === 'prince' || role === 'princess') {
      topStyle = 'royal_coat';
    } else if (role === 'guard' || role === 'police') {
      topStyle = 'chamarra';
    } else {
      const list = isFemale ? TOP_F : TOP_M;
      topStyle = list[Math.floor(rng() * list.length)];
    }
  }

  let bottomStyle = opts.bottomStyle;
  if (!bottomStyle) {
    if (isPlayer) bottomStyle = 'pants_recto';
    else if (category === 'royal' && isFemale) bottomStyle = 'skirt_larga';
    else if (role === 'guard' || role === 'police') bottomStyle = 'pants_cargo';
    else {
      const list = isFemale ? BOTTOM_F : BOTTOM_M;
      bottomStyle = list[Math.floor(rng() * list.length)];
    }
  }

  const accentColor = opts.accentColor || (
    category === 'royal' ? 0xe0b64e
      : (isPlayer ? 0xd99b42 : mixHex(topColor, 0xf2e4cc, 0.35))
  );

  // Patrones ligeros CSS: el jugador aplica el elegido; NPCs usan colores lisos agradables (0 texturas extra)
  const topPattern = opts.topPattern || (isPlayer && topStyle === 'cuadros' ? 'cuadros' : 'liso');
  const bottomPattern = opts.bottomPattern || 'liso';

  const hasScarf = opts.hasScarf !== undefined
    ? !!opts.hasScarf
    : (isPlayer || (category === 'country' && rng() < 0.22) || (category === 'city' && rng() < 0.14));

  const hasCape = opts.hasCape !== undefined
    ? !!opts.hasCape
    : (topStyle === 'royal_coat' || role === 'spirit' || role === 'mentor' || role === 'guardian');

  return {
    seed,
    isPlayer,
    detail: opts.detail || (isPlayer ? 'player' : 'npc'),
    gender,
    isFemale,
    category,
    role,
    skinColor,
    hairColor,
    eyeColor,
    topColor,
    topPattern,
    bottomColor,
    bottomPattern,
    shoeColor,
    accentColor,
    hairStyle,
    topStyle,
    bottomStyle,
    hasScarf,
    hasCape
  };
}

export function createDixarHumanoid(opts = {}) {
  const cfg = resolveDixarAppearance(opts);
  const isF = cfg.isFemale;
  const detail = cfg.detail;
  const isPlayer = cfg.isPlayer;
  const gTag = `${isF ? 'f' : 'm'}|${isPlayer ? 'p' : 'n'}`;
  const limbSegs = isPlayer ? 11 : 7;
  const torsoSegs = isPlayer ? 16 : 10;

  const group = new THREE.Group();
  group.name = isPlayer ? 'dixar_player' : 'dixar_npc';
  const motionRoot = new THREE.Group();
  motionRoot.name = 'motion_root';
  group.add(motionRoot);

  const flowUniforms = isPlayer ? createFlowUniforms(cfg.seed) : null;

  // Materiales sólidos limpios (0 imágenes/CanvasTextures en ropa = máximo FPS y cero artefactos)
  const skinMat = makeDixarSkinMaterial(cfg.skinColor, detail);
  const topTex = null;
  const botTex = null;
  const topMat = makeFabricMat(cfg.topColor, { roughness: 0.84, forceStandard: isPlayer }, detail);
  const innerShirtMat = makeFabricMat(mixHex(cfg.topColor, 0xf5f2eb, 0.72), { roughness: 0.86 }, detail);
  const bottomMat = makeFabricMat(cfg.bottomColor, { roughness: 0.88, forceStandard: isPlayer }, detail);
  const shoeMat = makeFabricMat(cfg.shoeColor, { roughness: 0.62, metalness: 0.08 }, detail);
  const soleMat = makeFabricMat(0xd6d2c9, { roughness: 0.9 }, detail);
  const beltMat = makeFabricMat(0x281e17, { roughness: 0.55, metalness: 0.12 }, detail);
  const buckleMat = makeFabricMat(cfg.accentColor, { roughness: 0.32, metalness: 0.65 }, detail);

  // =========================================================================
  // 1. TORSO ANATÓMICO ESCULPIDO + ROPA SIN CLIPPING (femenino con pecho / masculino en V)
  // =========================================================================
  const bodyGeo = cachedGeo(`torso_v2|${gTag}`, () => {
    // El torso se viste con el material de la prenda superior (topMat), garantizando
    // que la ropa siga exactamente el contorno corporal sin que el cuerpo se salga.
    // Proporciones de "Anatomy for 3D Artists" en estilo Low-Poly Pop 3D (mismo conteo de vértices, 0 costo extra):
    // curva S suave en la columna (pecho +, lumbar -, pelvis equilibrada) y hombros masculinos ≈ 2 cabezas.
    const torsoRings = isF
      ? [
          { y: 0.40, rx: 0.140, rz: 0.098, offsetZ: -0.004 }, // base del cuello
          { y: 0.34, rx: 0.180, rz: 0.128, offsetZ: 0.008 },  // clavícula / hombros suaves
          { y: 0.25, rx: 0.208, rz: 0.172, offsetZ: 0.026 },  // caja torácica / busto
          { y: 0.16, rx: 0.174, rz: 0.138, offsetZ: 0.006 },  // bajo busto
          { y: 0.04, rx: 0.136, rz: 0.102, offsetZ: -0.014 }, // cintura (curva lumbar S)
          { y: -0.09, rx: 0.188, rz: 0.132, offsetZ: -0.008 },// cadera alta
          { y: -0.22, rx: 0.218, rz: 0.152, offsetZ: -0.004 } // pelvis pop-3D equilibrada
        ]
      : [
          { y: 0.41, rx: 0.198, rz: 0.120, offsetZ: -0.004 }, // trapecio / base cuello
          { y: 0.33, rx: 0.258, rz: 0.160, offsetZ: 0.012 },  // hombros anchos (~2 alturas de cabeza)
          { y: 0.22, rx: 0.248, rz: 0.168, offsetZ: 0.020 },  // pecho / caja torácica
          { y: 0.10, rx: 0.204, rz: 0.140, offsetZ: 0.002 },  // costillas
          { y: -0.04, rx: 0.176, rz: 0.124, offsetZ: -0.008 },// cintura (curva S contenida)
          { y: -0.14, rx: 0.186, rz: 0.130, offsetZ: -0.004 },
          { y: -0.22, rx: 0.194, rz: 0.134, offsetZ: 0.0 }    // pelvis masculina compacta
        ];
    return buildLoftedTubeGeometry(torsoRings, {
      radialSegs: torsoSegs,
      ripple: 0.005,
      rippleFreq: 6,
      capTop: true,
      capBottom: true
    });
  });

  const body = sharedMesh(bodyGeo, topMat, { name: 'body', castShadow: isPlayer, receiveShadow: true });
  body.position.set(0, 1.06, 0);
  motionRoot.add(body);

  // Escultura pectoral / busto integrada en el MISMO material de ropa (cero clipping)
  let bustGroup = null;
  let pecGroup = null;
  if (isF) {
    bustGroup = new THREE.Group();
    bustGroup.name = 'female_bust_contour';
    bustGroup.position.set(0, 0.24, 0.112);
    const cupGeo = cachedGeo(`bustCup|${isPlayer ? 'p' : 'n'}`, () => {
      const g = new THREE.SphereGeometry(0.088, isPlayer ? 12 : 8, isPlayer ? 10 : 7);
      g.scale(0.98, 0.90, 0.86);
      return g;
    });
    for (const s of [-1, 1]) {
      const cup = sharedMesh(cupGeo, topMat, { castShadow: false, receiveShadow: true });
      cup.position.set(s * 0.072, -0.006, 0.004);
      cup.rotation.x = 0.14;
      bustGroup.add(cup);
    }
    body.add(bustGroup);
  } else {
    // Pectorales masculinos definidos bajo la prenda superior
    pecGroup = new THREE.Group();
    pecGroup.name = 'male_pec_contour';
    pecGroup.position.set(0, 0.24, 0.106);
    const pecGeo = cachedGeo(`malePec|${isPlayer ? 'p' : 'n'}`, () => {
      const g = new THREE.SphereGeometry(0.095, isPlayer ? 10 : 7, isPlayer ? 8 : 6);
      g.scale(1.18, 0.72, 0.56);
      return g;
    });
    for (const s of [-1, 1]) {
      const pec = sharedMesh(pecGeo, topMat, { castShadow: false, receiveShadow: true });
      pec.position.set(s * 0.088, 0.0, 0.0);
      pecGroup.add(pec);
    }
    body.add(pecGroup);
  }

  // Panza / abdomen dinámico (visible al ganar peso por comer mucho sin ejercitarse, mismo topMat = 0 clipping)
  const bellyGeo = cachedGeo(`belly|${isPlayer ? 'p' : 'n'}`, () => {
    const g = new THREE.SphereGeometry(0.165, isPlayer ? 12 : 8, isPlayer ? 9 : 6);
    g.scale(1.06, 0.88, 0.92);
    return g;
  });
  const bellyMesh = sharedMesh(bellyGeo, topMat, { name: 'belly_contour', castShadow: false, receiveShadow: true });
  bellyMesh.position.set(0, -0.02, 0.015);
  bellyMesh.scale.set(0.01, 0.01, 0.01);
  bellyMesh.visible = false;
  body.add(bellyMesh);

  const defaultOutfitGroup = new THREE.Group();
  defaultOutfitGroup.name = 'default_outfit_layers';
  body.add(defaultOutfitGroup);

  const pelvisGeo = cachedGeo(`pelvis_v2|${gTag}`, () => {
    const hipRx = isF ? 0.214 : 0.194;
    const hipRz = isF ? 0.148 : 0.132;
    return buildLoftedTubeGeometry([
      { y: -0.16, rx: hipRx * 0.96, rz: hipRz * 0.96 },
      { y: -0.24, rx: hipRx * 1.02, rz: hipRz * 1.03 },
      { y: -0.32, rx: hipRx * 0.82, rz: hipRz * 0.82 }
    ], { radialSegs: limbSegs + 2, capTop: true, capBottom: true });
  });
  body.add(sharedMesh(pelvisGeo, bottomMat, { name: 'pelvis' }));

  const collarGeo = cachedGeo(`collar_v2|${isF ? 'f' : 'm'}`, () => {
    const g = new THREE.TorusGeometry(isF ? 0.112 : 0.132, 0.018, 6, 12);
    g.scale(1.0, 0.78, 0.86);
    return g;
  });
  const collarMesh = sharedMesh(collarGeo, cfg.topStyle === 'chamarra' ? topMat : innerShirtMat);
  collarMesh.rotation.x = Math.PI * 0.5;
  collarMesh.position.set(0, 0.39, 0.006);
  defaultOutfitGroup.add(collarMesh);

  const beltGeo = cachedGeo(`belt_v2|${isF ? 'f' : 'm'}`, () => {
    const rx = isF ? 0.198 : 0.194;
    const rz = isF ? 0.140 : 0.134;
    const g = new THREE.TorusGeometry(rx, 0.020, 5, 14);
    g.scale(1.0, 0.74, rz / rx);
    return g;
  });
  const beltMesh = sharedMesh(beltGeo, beltMat);
  beltMesh.rotation.x = Math.PI * 0.5;
  beltMesh.position.set(0, -0.15, 0);
  defaultOutfitGroup.add(beltMesh);

  const buckleGeo = cachedGeo('buckle', () => new THREE.BoxGeometry(0.068, 0.046, 0.022));
  const buckleMesh = sharedMesh(buckleGeo, buckleMat);
  buckleMesh.position.set(0, -0.15, (isF ? 0.146 : 0.140) + 0.016);
  defaultOutfitGroup.add(buckleMesh);

  // Margen exterior sobre el pecho para evitar clipping en chamarra / solapas / corbata
  const chestFrontZ = isF ? 0.186 : 0.172;
  if (cfg.topStyle === 'chamarra' || cfg.topStyle === 'royal_coat') {
    const innerChestGeo = cachedGeo('innerChest', () => new THREE.CylinderGeometry(0.088, 0.078, 0.48, 8, 1, false, -0.58, 1.16));
    const innerChest = sharedMesh(innerChestGeo, innerShirtMat);
    innerChest.position.set(0, 0.12, chestFrontZ - 0.078);
    defaultOutfitGroup.add(innerChest);

    const lapelGeo = cachedGeo('lapel', () => new THREE.BoxGeometry(0.055, 0.30, 0.026));
    const lapelMat = makeFabricMat(mixHex(cfg.topColor, 0x101824, 0.22), {}, detail);
    for (const s of [-1, 1]) {
      const lapel = sharedMesh(lapelGeo, lapelMat);
      lapel.position.set(s * (isF ? 0.095 : 0.096), 0.22, chestFrontZ - 0.008);
      lapel.rotation.z = s * -0.14;
      lapel.rotation.y = s * 0.24;
      defaultOutfitGroup.add(lapel);
    }

    const coatTail = buildFluidHemOrCoatTail({
      drop: cfg.topStyle === 'royal_coat' ? 0.36 : 0.21,
      waistRx: isF ? 0.222 : 0.214,
      waistRz: isF ? 0.156 : 0.148,
      flare: cfg.topStyle === 'royal_coat' ? 1.38 : 1.20,
      color: cfg.topColor,
      map: topTex,
      openFront: true,
      flowUniforms,
      detail
    });
    coatTail.position.set(0, -0.17, 0);
    defaultOutfitGroup.add(coatTail);
  } else if (cfg.topStyle === 'tunic' || cfg.topStyle === 'blusa') {
    const tunicHem = buildFluidHemOrCoatTail({
      drop: cfg.topStyle === 'tunic' ? 0.28 : 0.17,
      waistRx: isF ? 0.220 : 0.208,
      waistRz: isF ? 0.154 : 0.144,
      flare: cfg.topStyle === 'tunic' ? 1.32 : 1.18,
      color: cfg.topColor,
      map: topTex,
      openFront: false,
      flowUniforms,
      detail
    });
    tunicHem.position.set(0, -0.17, 0);
    defaultOutfitGroup.add(tunicHem);
  } else {
    const shirtHem = buildFluidHemOrCoatTail({
      drop: 0.11,
      waistRx: isF ? 0.218 : 0.208,
      waistRz: isF ? 0.152 : 0.144,
      flare: 1.09,
      color: cfg.topColor,
      map: topTex,
      openFront: false,
      flowUniforms,
      detail
    });
    shirtHem.position.set(0, -0.18, 0);
    defaultOutfitGroup.add(shirtHem);
  }

  const isSkirt = String(cfg.bottomStyle || '').startsWith('skirt_');
  if (isSkirt) {
    const skirtLen = cfg.bottomStyle.replace('skirt_', '');
    const skirt = buildFluidSkirt({
      lengthStyle: skirtLen,
      color: cfg.bottomColor,
      map: botTex,
      waistRx: isF ? 0.222 : 0.206,
      waistRz: isF ? 0.158 : 0.144,
      flowUniforms,
      detail
    });
    skirt.position.set(0, -0.17, 0);
    defaultOutfitGroup.add(skirt);
  }

  if (cfg.hasCape) {
    const cape = buildFluidCape({
      widthTop: isF ? 0.34 : 0.40,
      widthBottom: 0.68,
      length: 0.94,
      color: cfg.category === 'royal' ? 0x8b1e3f : mixHex(cfg.topColor, 0x1c2538, 0.35),
      flowUniforms,
      detail
    });
    cape.position.set(0, 0.36, -0.09);
    defaultOutfitGroup.add(cape);
  }

  if (cfg.hasScarf && !cfg.hasCape) {
    const scarf = buildFluidScarf({
      color: cfg.accentColor,
      neckRx: isF ? 0.125 : 0.140,
      neckRz: isF ? 0.110 : 0.122,
      flowUniforms,
      detail
    });
    scarf.position.set(0, 0.40, 0);
    defaultOutfitGroup.add(scarf);
  }

  // =========================================================================
  // 2. CUELLO Y ROSTRO REALISTA DIXAR3D CON BOCA/MANDÍBULA ARTICULADA (VISEMAS)
  // =========================================================================
  const neckGeo = cachedGeo('neck', () => new THREE.CylinderGeometry(0.062, 0.084, 0.16, 10));
  const neck = sharedMesh(neckGeo, skinMat, { name: 'neck' });
  neck.position.set(0, 1.49, 0.005);
  motionRoot.add(neck);

  const headRadius = 0.148;
  const faceShape = opts.faceShape || (isF ? 'cute' : 'heroic');
  const headGeo = getSculptedHeadGeometry(isF, detail, faceShape);
  const head = sharedMesh(headGeo, skinMat, { name: 'head', castShadow: isPlayer, receiveShadow: true });
  head.position.set(0, 1.67, 0.012);
  motionRoot.add(head);

  // Nariz esculpida Dixar3D (puente + punta + aletas nasales suaves)
  const noseBridgeGeo = cachedGeo(`noseB|${isF ? 'f' : 'm'}`, () => new THREE.ConeGeometry(isF ? 0.014 : 0.018, 0.048, 6));
  // Cabeza low-poly cute & fancy (0 texturas atlas en el iris, máximo FPS en multitudes)
  const headParts = new THREE.Group();
  headParts.name = 'stylized_face_parts';
  head.add(headParts);

  const noseBridge = sharedMesh(noseBridgeGeo, skinMat);
  noseBridge.position.set(0, -0.006, headRadius * 0.985);
  noseBridge.rotation.x = 0.24;
  headParts.add(noseBridge);

  const noseTipGeo = cachedGeo(`noseT|${isF ? 'f' : 'm'}`, () => {
    const g = new THREE.SphereGeometry(isF ? 0.014 : 0.017, 7, 5);
    g.scale(1.12, 0.82, 0.92);
    return g;
  });
  const noseTip = sharedMesh(noseTipGeo, skinMat);
  noseTip.position.set(0, -0.026, headRadius * 1.028);
  headParts.add(noseTip);

  const alarGeo = cachedGeo('noseAlar', () => new THREE.SphereGeometry(0.0085, 5, 4));
  for (const s of [-1, 1]) {
    const alar = sharedMesh(alarGeo, skinMat);
    alar.position.set(s * (isF ? 0.011 : 0.013), -0.030, headRadius * 0.99);
    headParts.add(alar);
  }

  // Orejas esculpidas (geometría compartida)
  const earGeo = cachedGeo('ear', () => {
    const g = new THREE.SphereGeometry(0.026, 6, 5);
    g.scale(0.42, 1.25, 0.72);
    return g;
  });
  for (const s of [-1, 1]) {
    const ear = sharedMesh(earGeo, skinMat);
    ear.position.set(s * headRadius * 0.89, -0.005, -0.008);
    ear.rotation.y = s * -0.22;
    headParts.add(ear);
  }

  // Ojos estilizados semi-realistas (estilo Vice City moderno / low-poly nítido de las referencias)
  const scleraMat = getSharedEyeMat('sclera', 0xf6f1ea);
  const irisMat = getSharedEyeMat('iris', mixHex(cfg.eyeColor, 0xffffff, 0.06));
  const limbalMat = getSharedEyeMat('limbal', mixHex(cfg.eyeColor, 0x0b0e18, 0.74));
  const irisGlowMat = getSharedEyeMat('irisGlow', mixHex(cfg.eyeColor, 0xffffff, 0.28));
  const pupilMat = getSharedEyeMat('pupil', 0x090b10);
  const catchMat = getSharedEyeMat('catch', 0xffffff);
  const lashMat = getSharedEyeMat('lash', 0x181316);

  // Escala almendrada nítida (evita ojos gigantes de globo y se integra a la cuenca)
  const scleraGeo = cachedGeo('stylizedSclera', () => { const g = new THREE.SphereGeometry(0.025, 10, 8); g.scale(1.18, 0.66, 0.56); return g; });
  const limbalGeo = cachedGeo('stylizedLimbal', () => { const g = new THREE.CircleGeometry(0.0138, 10); g.scale(0.98, 0.96, 1); return g; });
  const irisGeo = cachedGeo('stylizedIris', () => { const g = new THREE.CircleGeometry(0.0122, 10); g.scale(0.98, 0.96, 1); return g; });
  const irisGlowGeo = cachedGeo('stylizedIrisGlow', () => { const g = new THREE.CircleGeometry(0.0068, 8); g.scale(1.05, 0.55, 1); return g; });
  const pupilGeo = cachedGeo('stylizedPupil', () => { const g = new THREE.CircleGeometry(0.0058, 8); g.scale(0.95, 1.0, 1); return g; });
  const catchBigGeo = cachedGeo('stylizedCatchBig', () => new THREE.CircleGeometry(0.0032, 6));
  const catchTinyGeo = cachedGeo('stylizedCatchTiny', () => new THREE.CircleGeometry(0.0016, 5));
  const lashGeo = cachedGeo('stylizedLash', () => { const g = new THREE.TorusGeometry(0.0245, 0.0036, 5, 10, Math.PI); g.scale(1.18, 0.58, 1); return g; });
  const lidGeo = cachedGeo('stylizedLid', () => {
    const g = new THREE.SphereGeometry(0.0272, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.54);
    g.scale(1.16, 0.72, 0.64);
    return g;
  });

  const facePreset = CHOSEN_FACE_PRESETS[faceShape] || null;
  if (facePreset && facePreset.eye && facePreset.eye.iris && !opts.eyeColor) {
    irisMat.color.setHex(facePreset.eye.iris);
  }
  const eyeScale = facePreset ? Math.min(1.02, facePreset.eye.scale * 0.88) : 0.94;
  const eyeTall = facePreset ? Math.min(1.02, facePreset.eye.tall * 0.86) : 0.92;
  const eyeTilt = facePreset ? facePreset.eye.tilt : 0;
  const eyeSpacing = facePreset ? facePreset.eye.spacing : 0.050;
  const eyeY = facePreset ? facePreset.eye.y : 0.010;

  const eyelids = [];
  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * eyeSpacing, eyeY, headRadius * 0.855);
    eyeGroup.scale.set(eyeScale, eyeScale * eyeTall, 1);
    eyeGroup.rotation.z = s * eyeTilt;
    eyeGroup.add(sharedMesh(scleraGeo, scleraMat));

    const limbal = sharedMesh(limbalGeo, limbalMat);
    limbal.position.set(0, -0.001, 0.0222);
    eyeGroup.add(limbal);

    const iris = sharedMesh(irisGeo, irisMat);
    iris.position.set(0, -0.0015, 0.0229);
    eyeGroup.add(iris);

    // Media luna brillante inferior estilo anime
    const irisGlow = sharedMesh(irisGlowGeo, irisGlowMat);
    irisGlow.position.set(0, -0.0095, 0.0235);
    eyeGroup.add(irisGlow);

    const pupil = sharedMesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0.0005, 0.0241);
    eyeGroup.add(pupil);

    // Doble brillo anime (grande arriba-izquierda + chiquito abajo-derecha)
    const catchBig = sharedMesh(catchBigGeo, catchMat);
    catchBig.position.set(0.0068, 0.0072, 0.0248);
    eyeGroup.add(catchBig);
    const catchTiny = sharedMesh(catchTinyGeo, catchMat);
    catchTiny.position.set(-0.0062, -0.0076, 0.0248);
    eyeGroup.add(catchTiny);

    const lash = sharedMesh(lashGeo, lashMat);
    lash.position.set(0, 0.0045, 0.007);
    eyeGroup.add(lash);

    const lidPivot = new THREE.Group();
    lidPivot.add(sharedMesh(lidGeo, skinMat));
    lidPivot.rotation.x = -0.68;
    eyeGroup.add(lidPivot);
    eyelids.push(lidPivot);

    headParts.add(eyeGroup);
  }

  // Cejas 3D Dixar3D articulables (se elevan o fruncen al hablar/gesticular)
  const brows = buildDixarEyebrows({ color: cfg.hairColor, arched: isF, radius: headRadius });
  const browL = brows.userData.browL || null;
  const browR = brows.userData.browR || null;
  headParts.add(brows);

  // =========================================================================
  // BOCA Y MANDÍBULA ARTICULADA COMPLETA (paladar + dientes sup/inf + lengua + labios)
  // =========================================================================
  const lipColor = isF ? mixHex(cfg.skinColor, 0xc95264, 0.52) : mixHex(cfg.skinColor, 0xa8584e, 0.36);
  const lipMat = getSharedEyeMat('lip', lipColor);
  const cavityMat = getSharedEyeMat('cavity', 0x3b0f18);
  const palateMat = getSharedEyeMat('palate', 0x8f2d3e);
  const tongueMat = getSharedEyeMat('tongue', 0xd65e70);
  const teethMat = getSharedEyeMat('teeth', 0xf8f4ec);

  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'dixar_mouth_rig';
  mouthGroup.position.set(0, -0.060, headRadius * 0.86);

  const cavityGeo = cachedGeo('mouthCavity', () => {
    const g = new THREE.SphereGeometry(0.025, 10, 7);
    g.scale(1.16, 0.90, 0.48);
    return g;
  });
  const oralCavity = sharedMesh(cavityGeo, cavityMat, { name: 'oral_cavity' });
  oralCavity.position.set(0, -0.004, -0.006);
  oralCavity.scale.set(0.88, 0.05, 0.72);
  oralCavity.visible = false;
  mouthGroup.add(oralCavity);

  // Paladar superior abovedado visible al abrir la boca
  const palateGeo = cachedGeo('mouthPalate', () => {
    const g = new THREE.SphereGeometry(0.021, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
    g.scale(1.08, 0.42, 0.74);
    return g;
  });
  const oralPalate = sharedMesh(palateGeo, palateMat, { name: 'oral_palate' });
  oralPalate.position.set(0, 0.0018, -0.0065);
  oralPalate.visible = false;
  mouthGroup.add(oralPalate);

  // Arcada dental superior curva
  const upperTeethGeo = cachedGeo('mouthTeethUpper', () => {
    const g = new THREE.TorusGeometry(0.017, 0.0042, 5, 10, Math.PI);
    g.scale(1.04, 0.55, 0.92);
    return g;
  });
  const upperTeeth = sharedMesh(upperTeethGeo, teethMat, { name: 'upper_teeth' });
  upperTeeth.rotation.x = Math.PI * 0.5;
  upperTeeth.rotation.z = Math.PI;
  upperTeeth.position.set(0, 0.0008, -0.010);
  upperTeeth.visible = false;
  mouthGroup.add(upperTeeth);

  const upperLipGroup = new THREE.Group();
  upperLipGroup.name = 'upper_lip_group';
  const upperLipGeo = cachedGeo('upperLipFancy', () => {
    const g = new THREE.SphereGeometry(0.025, 10, 6);
    g.scale(1.24, 0.25, 0.56);
    return g;
  });
  const upperLip = sharedMesh(upperLipGeo, lipMat);
  upperLip.position.set(0, 0.0042, 0.0035);
  upperLipGroup.add(upperLip);
  mouthGroup.add(upperLipGroup);

  const jawPivot = new THREE.Group();
  jawPivot.name = 'jaw_pivot';
  jawPivot.position.set(0, -0.002, -0.012);

  // Arcada dental inferior (baja junto con la mandíbula)
  const lowerTeeth = sharedMesh(upperTeethGeo, teethMat, { name: 'lower_teeth' });
  lowerTeeth.rotation.x = Math.PI * 0.5;
  lowerTeeth.rotation.z = Math.PI;
  lowerTeeth.scale.set(0.92, 0.85, 0.78);
  lowerTeeth.position.set(0, -0.0018, 0.0015);
  lowerTeeth.visible = false;
  jawPivot.add(lowerTeeth);

  // Lengua articulada (se levanta en L/N/D/T/RR y se retrae en O/U)
  const tonguePivot = new THREE.Group();
  tonguePivot.name = 'tongue_pivot';
  tonguePivot.position.set(0, -0.006, 0.000);
  const tongueGeo = cachedGeo('mouthTongue', () => {
    const g = new THREE.SphereGeometry(0.0135, 8, 6);
    g.scale(1.06, 0.42, 1.38);
    return g;
  });
  const tongueMesh = sharedMesh(tongueGeo, tongueMat, { name: 'tongue' });
  tongueMesh.position.set(0, 0, 0.0075);
  tonguePivot.add(tongueMesh);
  tonguePivot.visible = false;
  jawPivot.add(tonguePivot);

  const lowerLipGeo = cachedGeo('lowerLip', () => {
    const g = new THREE.SphereGeometry(0.0225, 10, 6);
    g.scale(1.16, 0.34, 0.60);
    return g;
  });
  const lowerLip = sharedMesh(lowerLipGeo, lipMat);
  lowerLip.position.set(0, -0.0038, 0.0148);
  jawPivot.add(lowerLip);

  const chinCapGeo = cachedGeo('chinCap', () => {
    const g = new THREE.SphereGeometry(0.022, 7, 5);
    g.scale(1.14, 0.72, 0.65);
    return g;
  });
  const chinCap = sharedMesh(chinCapGeo, skinMat);
  chinCap.position.set(0, -0.021, 0.010);
  jawPivot.add(chinCap);

  mouthGroup.add(jawPivot);
  headParts.add(mouthGroup);

  // Cabello 3D Dixar3D
  const hairHolder = new THREE.Group();
  hairHolder.name = 'dixar_hair_holder';
  head.add(hairHolder);

  function setHair(styleName, colorHex) {
    while (hairHolder.children.length > 0) {
      const ch = hairHolder.children[hairHolder.children.length - 1];
      hairHolder.remove(ch);
      ch.traverse(disposeNode);
    }
    const targetStyle = styleName || cfg.hairStyle;
    const targetColor = colorHex != null ? colorHex : cfg.hairColor;
    if (targetStyle === 'none') return;
    const hairObj = buildDixarHair({
      style: targetStyle,
      color: targetColor,
      seed: cfg.seed,
      radius: headRadius,
      detail,
      flowUniforms
    });
    hairHolder.add(hairObj);
  }
  setHair(cfg.hairStyle, cfg.hairColor);

  // =========================================================================
  // 3. BRAZOS ARTICULADOS (geometrías cacheadas compartidas)
  // =========================================================================
  const longSleeve = cfg.topStyle === 'chamarra' || cfg.topStyle === 'cuadros' || cfg.topStyle === 'royal_coat';
  const sleeveless = cfg.topStyle === 'tunic';
  const shoulderX = isF ? 0.224 : 0.298;
  const armRBase = isF ? 0.054 : 0.072;

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.name = 'armL';
  armR.name = 'armR';
  armL.position.set(-shoulderX, 1.38, 0);
  armR.position.set(shoulderX, 1.38, 0);
  motionRoot.add(armL, armR);

  const deltoidGeo = cachedGeo(`deltoid|${gTag}`, () => {
    const g = new THREE.SphereGeometry(armRBase * 1.18, isPlayer ? 9 : 7, 6);
    g.scale(1.0, 1.05, 1.0);
    return g;
  });
  const upperArmGeo = cachedGeo(`uArm|${gTag}`, () => buildLoftedTubeGeometry([
    { y: 0.0, rx: armRBase * 1.08, rz: armRBase * 1.04 },
    { y: -0.14, rx: armRBase * 0.96, rz: armRBase * 0.94 },
    { y: -0.29, rx: armRBase * 0.84, rz: armRBase * 0.84 }
  ], { radialSegs: limbSegs, capTop: true, capBottom: true }));
  const lowerArmGeo = cachedGeo(`lArm|${gTag}`, () => buildLoftedTubeGeometry([
    { y: 0.01, rx: armRBase * 0.85, rz: armRBase * 0.85 },
    { y: -0.14, rx: armRBase * 0.74, rz: armRBase * 0.74 },
    { y: -0.29, rx: armRBase * 0.58, rz: armRBase * 0.56 }
  ], { radialSegs: limbSegs, capTop: true, capBottom: true }));
  const cuffGeo = cachedGeo(`cuff|${isF ? 'f' : 'm'}`, () => new THREE.TorusGeometry(armRBase * 0.62, 0.011, 5, 10));
  const palmGeo = cachedGeo(`palm|${isF ? 'f' : 'm'}`, () => {
    const g = new THREE.SphereGeometry(armRBase * 0.62, 7, 6);
    g.scale(0.72, 1.38, 0.92);
    return g;
  });
  const thumbGeo = cachedGeo('thumb', () => new THREE.SphereGeometry(0.013, 5, 4));

  const forearms = [];
  const hands = {};
  for (const [side, armGroup, key] of [[-1, armL, 'L'], [1, armR, 'R']]) {
    const deltoid = sharedMesh(deltoidGeo, sleeveless ? skinMat : topMat, { castShadow: isPlayer });
    deltoid.position.set(-side * 0.015, -0.01, 0);
    armGroup.add(deltoid);

    armGroup.add(sharedMesh(upperArmGeo, sleeveless ? skinMat : topMat, { castShadow: isPlayer }));

    const forearm = new THREE.Group();
    forearm.name = 'forearm' + key;
    forearm.position.set(0, -0.29, 0);
    armGroup.add(forearm);
    forearms.push(forearm);

    forearm.add(sharedMesh(lowerArmGeo, longSleeve ? topMat : skinMat, { castShadow: isPlayer }));

    if (longSleeve) {
      const cuff = sharedMesh(cuffGeo, innerShirtMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -0.285, 0);
      forearm.add(cuff);
    }

    const hand = new THREE.Group();
    hand.name = 'hand' + key;
    hand.position.set(0, -0.33, 0.008);
    hand.add(sharedMesh(palmGeo, skinMat));
    const thumb = sharedMesh(thumbGeo, skinMat);
    thumb.position.set(-side * 0.022, 0.008, 0.028);
    hand.add(thumb);
    forearm.add(hand);
    hands[key] = hand;
  }

  // =========================================================================
  // 4. PIERNAS ARTICULADAS (geometrías cacheadas compartidas)
  // =========================================================================
  const hipX = isF ? 0.105 : 0.112;
  const thighR = isF ? 0.092 : 0.095;
  const slimFactor = cfg.bottomStyle === 'pants_slim' ? 0.88 : (cfg.bottomStyle === 'pants_cargo' ? 1.12 : 1.0);
  const tScale = isSkirt ? 0.90 : slimFactor;
  const legKey = `${gTag}|${tScale.toFixed(2)}`;

  const thighGeo = cachedGeo(`thigh|${legKey}`, () => buildLoftedTubeGeometry([
    { y: 0.02, rx: thighR * tScale, rz: thighR * 0.96 * tScale },
    { y: -0.18, rx: thighR * 0.86 * tScale, rz: thighR * 0.86 * tScale },
    { y: -0.40, rx: thighR * 0.72 * tScale, rz: thighR * 0.74 * tScale }
  ], { radialSegs: limbSegs, capTop: true, capBottom: true }));
  const calfGeo = cachedGeo(`calf|${legKey}`, () => buildLoftedTubeGeometry([
    { y: 0.01, rx: thighR * 0.72 * tScale, rz: thighR * 0.74 * tScale },
    { y: -0.14, rx: thighR * 0.76 * tScale, rz: thighR * 0.78 * tScale, offsetZ: -0.008 },
    { y: -0.35, rx: thighR * 0.56 * tScale, rz: thighR * 0.58 * tScale }
  ], { radialSegs: limbSegs, capTop: true, capBottom: true }));
  const shoeUpperGeo = cachedGeo('shoeUpper', () => {
    const g = new THREE.SphereGeometry(0.064, 8, 6);
    g.scale(0.95, 0.76, 1.88);
    return g;
  });
  const soleGeo = cachedGeo('shoeSole', () => new THREE.BoxGeometry(0.118, 0.024, 0.236));

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.name = 'legL';
  legR.name = 'legR';
  legL.position.set(-hipX, 0.84, 0);
  legR.position.set(hipX, 0.84, 0);
  motionRoot.add(legL, legR);

  const shins = [];
  const feet = {};
  for (const [, legGroup, key] of [[-1, legL, 'L'], [1, legR, 'R']]) {
    legGroup.add(sharedMesh(thighGeo, isSkirt ? skinMat : bottomMat, { castShadow: isPlayer }));
    const shin = new THREE.Group();
    shin.name = 'shin' + key;
    shin.position.set(0, -0.40, 0);
    legGroup.add(shin);
    shins.push(shin);

    shin.add(sharedMesh(calfGeo, isSkirt ? skinMat : bottomMat, { castShadow: isPlayer }));

    const foot = new THREE.Group();
    foot.name = 'foot' + key;
    foot.position.set(0, -0.39, 0.042);
    const shoeUpper = sharedMesh(shoeUpperGeo, shoeMat);
    shoeUpper.position.set(0, 0.005, 0.012);
    foot.add(shoeUpper);
    const sole = sharedMesh(soleGeo, soleMat);
    sole.position.set(0, -0.036, 0.012);
    foot.add(sole);
    shin.add(foot);
    feet[key] = foot;
  }

  // =========================================================================
  // 5. MOTOR DE LIP-SYNC / GESTICULACIÓN FACIAL DIXAR3D EN TIEMPO REAL
  // =========================================================================
  const faceRig = opts.faceRig ? attachFaceRig(group, opts.faceRig) : null;
  let blinkManual = null;
  let blinkTimer = 1.6 + ((cfg.seed % 300) / 100);
  let blinkProgress = 0;

  const speech = {
    active: false,
    track: [],
    index: 0,
    cursor: 0,
    tone: 'neutral', // 'neutral' | 'warm' | 'question' | 'exclaim' | 'serious'
    activeViseme: 'sil',
    manualViseme: null,
    manualWeight: 0,
    fallbackPulse: 0,
    exprSmile: 0,
    exprBrow: 0,
    // Estado suavizado actual de boca y rostro
    jawOpen: 0,
    mouthWidth: 0,
    lipPucker: 0,
    upperRaise: 0,
    teethVis: 0,
    browLift: 0,
    headNod: 0,
    headTilt: 0
  };

  function startSpeech(text, options = {}) {
    const line = String(text || '').trim();
    speech.track = textToVisemeTrack(line);
    speech.index = 0;
    speech.cursor = 0;
    speech.active = speech.track.length > 0;
    speech.manualViseme = null;
    speech.fallbackPulse = 0;
    if (options.tone) {
      speech.tone = options.tone;
    } else if (line.includes('?')) {
      speech.tone = 'question';
    } else if (line.includes('!')) {
      speech.tone = 'exclaim';
    } else if (/gracias|hola|bienvenid|alegra|hermos|bonit|amigo/i.test(line)) {
      speech.tone = 'warm';
    } else {
      speech.tone = 'neutral';
    }
    return speech.active;
  }

  function stopSpeech() {
    speech.active = false;
    speech.track = [];
    speech.index = 0;
    speech.cursor = 0;
    speech.activeViseme = 'sil';
    speech.manualViseme = null;
    speech.fallbackPulse = 0;
  }

  function setViseme(visemeKey, weight = 1) {
    const key = DIXAR_VISEMES[visemeKey] ? visemeKey : 'sil';
    speech.manualViseme = key;
    speech.manualWeight = clamp(Number(weight) || 0, 0, 1);
    speech.activeViseme = key;
    return key;
  }

  function applyMouthPose(safeDt, timeVal) {
    let targetJaw = 0;
    let targetWidth = speech.exprSmile * 0.28;
    let targetPucker = 0;
    let targetUpper = speech.exprSmile * 0.14;
    let targetTeeth = speech.exprSmile * 0.55;
    let targetBrow = speech.exprBrow;
    let targetNod = 0;
    let targetTilt = 0;

    if (speech.manualViseme && speech.manualWeight > 0.01) {
      const shape = DIXAR_VISEMES[speech.manualViseme] || DIXAR_VISEMES.sil;
      const w = speech.manualWeight;
      targetJaw = shape.jaw * w;
      targetWidth += shape.width * w;
      targetPucker = shape.pucker * w;
      targetUpper = Math.max(targetUpper, shape.upper * w);
      targetTeeth = Math.max(targetTeeth, shape.teeth * w);
    } else if (speech.active && speech.track.length > 0) {
      speech.cursor += safeDt;
      while (speech.index < speech.track.length && speech.cursor >= speech.track[speech.index].dur) {
        speech.cursor -= speech.track[speech.index].dur;
        speech.index++;
      }
      if (speech.index >= speech.track.length) {
        speech.active = false;
        speech.activeViseme = 'sil';
      } else {
        const seg = speech.track[speech.index];
        speech.activeViseme = seg.v;
        const shape = DIXAR_VISEMES[seg.v] || DIXAR_VISEMES.sil;
        // Envolvente natural dentro de la sílaba (sube y baja suavemente sin vibrar)
        const u = clamp(speech.cursor / Math.max(0.02, seg.dur), 0, 1);
        const env = 0.55 + 0.45 * Math.sin(u * Math.PI);
        targetJaw = shape.jaw * env;
        targetWidth += shape.width * env;
        targetPucker = shape.pucker * env;
        targetUpper = Math.max(targetUpper, shape.upper * env);
        targetTeeth = Math.max(targetTeeth, shape.teeth * env);

        const toneBoost = speech.tone === 'exclaim' ? 0.35 : (speech.tone === 'question' ? 0.45 : (speech.tone === 'warm' ? 0.18 : 0.1));
        targetBrow += (seg.stress || 0) * 0.48 + toneBoost;
        if (speech.tone === 'warm') targetWidth += 0.14;
        targetNod = Math.sin(timeVal * 3.8 + cfg.seed) * 0.055 * (0.4 + shape.jaw * 0.8);
        targetTilt = Math.sin(timeVal * 1.9 + cfg.seed * 0.5) * 0.045;
      }
    } else if (speech.fallbackPulse > 0.01) {
      const p = speech.fallbackPulse;
      speech.activeViseme = p > 0.45 ? 'aa' : (p > 0.2 ? 'E' : 'sil');
      targetJaw = p * 0.72;
      targetWidth += Math.sin(timeVal * 7.2) * 0.18 * p;
      targetPucker = Math.max(0, -Math.sin(timeVal * 5.4)) * 0.42 * p;
      targetUpper = p * 0.18;
      targetTeeth = p * 0.55;
      targetBrow += p * 0.24;
      targetNod = Math.sin(timeVal * 3.2) * 0.04 * p;
    } else {
      speech.activeViseme = 'sil';
    }

    const rate = Math.min(1, safeDt * 22);
    speech.jawOpen = lerp(speech.jawOpen, clamp(targetJaw, 0, 1), rate);
    speech.mouthWidth = lerp(speech.mouthWidth, clamp(targetWidth, -0.5, 0.55), rate);
    speech.lipPucker = lerp(speech.lipPucker, clamp(targetPucker, 0, 1), rate);
    speech.upperRaise = lerp(speech.upperRaise, clamp(targetUpper, -0.1, 0.5), rate);
    speech.teethVis = lerp(speech.teethVis, clamp(targetTeeth, 0, 1), rate);
    speech.browLift = lerp(speech.browLift, clamp(targetBrow, -0.4, 0.85), Math.min(1, safeDt * 12));
    speech.headNod = lerp(speech.headNod, targetNod, Math.min(1, safeDt * 9));
    speech.headTilt = lerp(speech.headTilt, targetTilt, Math.min(1, safeDt * 7));

    // Aplicar a los labios 3D, mandíbula, cavidad oral y dientes
    const widthScale = 1.0 + speech.mouthWidth * 0.45 - speech.lipPucker * 0.34;
    const protrudeZ = speech.lipPucker * 0.0085;
    mouthGroup.scale.set(widthScale, 1.0, 1.0);

    upperLipGroup.position.set(0, speech.upperRaise * 0.0065, protrudeZ);
    upperLipGroup.rotation.x = -speech.lipPucker * 0.18;

    jawPivot.position.y = -0.002 - speech.jawOpen * 0.0175;
    jawPivot.position.z = -0.012 + protrudeZ * 0.85;
    jawPivot.rotation.x = speech.jawOpen * 0.34;

    const openVis = speech.jawOpen > 0.055;
    oralCavity.visible = openVis;
    oralPalate.visible = openVis && speech.jawOpen > 0.14;
    tonguePivot.visible = openVis && speech.jawOpen > 0.10;
    if (openVis) {
      oralCavity.scale.set(0.84 - speech.lipPucker * 0.25, 0.14 + speech.jawOpen * 0.92, 0.68);
      oralCavity.position.y = -0.0025 - speech.jawOpen * 0.0065;
    }
    if (tonguePivot.visible) {
      const av = speech.activeViseme;
      const lift = (av === 'nn' || av === 'DD' || av === 'TH' || av === 'RR' || av === 'CH') ? -0.34
        : (av === 'aa' || av === 'E' ? 0.06 : -0.06);
      const retract = (av === 'O' || av === 'U') ? -0.0045 : 0.001;
      tonguePivot.rotation.x = lerp(tonguePivot.rotation.x, lift, rate);
      tonguePivot.position.z = lerp(tonguePivot.position.z, retract, rate);
    }

    const teethOn = speech.jawOpen > 0.11 && speech.teethVis > 0.22;
    upperTeeth.visible = teethOn;
    lowerTeeth.visible = teethOn && speech.jawOpen > 0.18;
    if (teethOn) {
      upperTeeth.scale.set(0.92 + speech.mouthWidth * 0.20, 0.74 + speech.teethVis * 0.30, 0.92);
    }

    // Cejas expresivas Dixar3D
    if (browL && browR) {
      const by = speech.browLift * 0.0105;
      browL.position.y = by;
      browR.position.y = by;
      const tilt = speech.browLift < 0 ? -speech.browLift * 0.14 : -speech.browLift * 0.04;
      browL.rotation.z = tilt;
      browR.rotation.z = -tilt;
    }
  }

  let phase = 0;
  let time = (cfg.seed % 1000) * 0.01;
  const baseY = 0;

  function applyCommerceOutfit(outfit) {
    for (let i = body.children.length - 1; i >= 0; i--) {
      const ch = body.children[i];
      if (ch && ch.userData && ch.userData.commerceStyle) {
        body.remove(ch);
        ch.traverse(disposeNode);
      }
    }
    if (!outfit || outfit.id === 'default') {
      topMat.color.setHex(topTex ? 0xffffff : cfg.topColor);
      bottomMat.color.setHex(botTex ? 0xffffff : cfg.bottomColor);
      defaultOutfitGroup.visible = true;
      return;
    }

    topMat.color.setHex(outfit.torso);
    bottomMat.color.setHex(outfit.legs);
    defaultOutfitGroup.visible = true;

    const accentMat = makeFabricMat(outfit.accent, { roughness: 0.45, metalness: 0.12 }, detail);
    const tag = (obj) => { obj.userData.commerceStyle = true; return obj; };

    const tail = tag(buildFluidHemOrCoatTail({
      drop: outfit.accessory === 'cape' ? 0.28 : 0.20,
      waistRx: isF ? 0.224 : 0.218,
      waistRz: isF ? 0.160 : 0.152,
      flare: 1.24,
      color: outfit.torso,
      openFront: true,
      flowUniforms,
      detail
    }));
    tail.position.set(0, -0.17, 0);
    body.add(tail);

    if (outfit.accessory === 'scarf') {
      const sc = tag(buildFluidScarf({
        color: outfit.accent,
        neckRx: isF ? 0.130 : 0.145,
        neckRz: isF ? 0.115 : 0.126,
        flowUniforms,
        detail
      }));
      sc.position.set(0, 0.40, 0);
      body.add(sc);
    } else if (outfit.accessory === 'collar') {
      const col = tag(new THREE.Mesh(new THREE.TorusGeometry(isF ? 0.135 : 0.150, 0.028, 6, 14), accentMat));
      col.rotation.x = Math.PI * 0.5;
      col.position.set(0, 0.39, 0);
      body.add(col);
    } else if (outfit.accessory === 'tie') {
      const tie = tag(new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.36, 4), accentMat));
      tie.rotation.x = Math.PI;
      tie.scale.set(1.0, 1.0, 0.32);
      tie.position.set(0, 0.18, isF ? 0.194 : 0.178);
      body.add(tie);
    } else if (outfit.accessory === 'belt') {
      const sash = tag(new THREE.Mesh(new THREE.TorusGeometry(isF ? 0.192 : 0.204, 0.026, 6, 14), accentMat));
      sash.rotation.x = Math.PI * 0.5;
      sash.scale.set(1.0, 0.72, 0.72);
      sash.position.set(0, -0.15, 0);
      body.add(sash);
    } else if (outfit.accessory === 'cape') {
      const cape = tag(buildFluidCape({
        widthTop: isF ? 0.34 : 0.40,
        widthBottom: 0.70,
        length: 0.98,
        color: outfit.accent,
        emissive: outfit.accent,
        emissiveIntensity: 0.14,
        flowUniforms,
        detail
      }));
      cape.position.set(0, 0.37, -0.09);
      body.add(cape);
    }
  }

  function applyCommerceHair(styleId, colorHex) {
    for (let i = head.children.length - 1; i >= 0; i--) {
      const ch = head.children[i];
      if (ch && ch.userData && ch.userData.commerceStyle) {
        head.remove(ch);
        ch.traverse(disposeNode);
      }
    }
    const tag = (obj) => { obj.userData.commerceStyle = true; return obj; };
    if (!styleId || styleId === 'natural') {
      setHair(cfg.hairStyle, cfg.hairColor);
      return;
    }

    const col = colorHex != null ? colorHex : cfg.hairColor;
    const styleMap = {
      clasico: 'clasico',
      pompadour: 'pompadour',
      mohawk: 'mohawk',
      largo: 'wavy',
      bob: 'bob',
      rizado: 'curly',
      coleta: 'ponytail'
    };

    if (styleMap[styleId]) {
      setHair(styleMap[styleId], col);
      return;
    }

    setHair('short', col);
    const hatMat = makeFabricMat(col, { roughness: 0.72 }, detail);
    const darkMat = makeFabricMat(0x141a24, { roughness: 0.22, metalness: 0.55 }, detail);

    if (styleId === 'gorra') {
      const dome = tag(new THREE.Mesh(new THREE.SphereGeometry(headRadius * 1.09, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), hatMat));
      dome.scale.set(0.95, 1.0, 1.04);
      dome.position.set(0, 0.032, -0.005);
      head.add(dome);
      const brim = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.016, 10, 1, false, -0.9, 1.8), darkMat));
      brim.position.set(0, 0.068, 0.105);
      brim.rotation.x = 0.14;
      head.add(brim);
    } else if (styleId === 'sombrero') {
      const brim = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.022, 14), hatMat));
      brim.position.set(0, 0.095, 0);
      head.add(brim);
      const crown = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.156, 0.135, 12), hatMat));
      crown.position.set(0, 0.165, 0);
      head.add(crown);
    } else if (styleId === 'gafas_barba') {
      const frame = tag(new THREE.Group());
      for (const s of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.032, 0.012), darkMat);
        lens.position.set(s * 0.048, 0.015, headRadius * 1.03);
        frame.add(lens);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.008, 0.012), darkMat);
      bridge.position.set(0, 0.020, headRadius * 1.03);
      frame.add(bridge);
      head.add(frame);

      const beardMat = makeFabricMat(col, { roughness: 0.78 }, detail);
      const beard = tag(new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.86, 10, 7, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), beardMat));
      beard.scale.set(0.92, 0.96, 1.02);
      beard.position.set(0, -0.028, 0.022);
      head.add(beard);
    }
  }

  // Física corporal dinámica: musculatura (pectorales y brazos) + peso/panza (abdomen y torso)
  const physique = {
    muscle: clamp(Number(opts.muscle) || 0, 0, 1),
    fat: clamp(Number(opts.fat) || 0, 0, 1)
  };
  const baseBodyScale = { x: 1, z: 1 };

  function setPhysique(next = {}) {
    if (next.muscle != null && Number.isFinite(Number(next.muscle))) {
      physique.muscle = clamp(Number(next.muscle), 0, 1);
    }
    if (next.fat != null && Number.isFinite(Number(next.fat))) {
      physique.fat = clamp(Number(next.fat), 0, 1);
    }
    const m = physique.muscle;
    const f = physique.fat;

    // Pectorales y pecho crecen con ejercicio en el gimnasio
    if (pecGroup) {
      pecGroup.scale.set(1 + m * 0.34, 1 + m * 0.22, 1 + m * 0.62);
      pecGroup.position.z = 0.106 + m * 0.022;
    }
    if (bustGroup) {
      bustGroup.scale.set(1 + m * 0.12 + f * 0.18, 1 + m * 0.06 + f * 0.12, 1 + m * 0.14 + f * 0.22);
    }

    // Brazos y hombros se ensanchan al levantar pesas (y ligeramente con sobrepeso)
    const armBulkX = 1 + m * 0.42 + f * 0.16;
    const armBulkZ = 1 + m * 0.40 + f * 0.16;
    armL.scale.set(armBulkX, 1, armBulkZ);
    armR.scale.set(armBulkX, 1, armBulkZ);
    armL.position.x = -(shoulderX + m * 0.026 + f * 0.012);
    armR.position.x = shoulderX + m * 0.026 + f * 0.012;

    // Panza visible al comer mucho y no hacer ejercicio
    if (f > 0.04) {
      bellyMesh.visible = true;
      bellyMesh.scale.set(0.86 + f * 0.62, 0.72 + f * 0.48, 0.42 + f * 0.96);
      bellyMesh.position.set(0, -0.025 - f * 0.02, 0.032 + f * 0.085);
    } else {
      bellyMesh.visible = false;
    }

    // Ancho general del torso (en V con músculo / más redondeado con grasa)
    baseBodyScale.x = 1 + m * 0.12 + f * 0.24;
    baseBodyScale.z = 1 + m * 0.08 + f * 0.22;
    body.scale.x = baseBodyScale.x;
    body.scale.z = baseBodyScale.z;
    return { ...physique };
  }
  setPhysique(physique);

  return {
    group,
    isRealistic: true,
    hasDixarFace: true,
    appearance: cfg,
    flowUniforms,
    parts: {
      body,
      head,
      armL,
      armR,
      legL,
      legR,
      forearmL: forearms[0],
      forearmR: forearms[1],
      shinL: shins[0],
      shinR: shins[1],
      face: mouthGroup,
      mouthGroup,
      jawPivot,
      upperLip: upperLipGroup,
      oralCavity,
      upperTeeth,
      browL,
      browR,
      neck,
      handL: hands.L,
      handR: hands.R,
      footL: feet.L,
      footR: feet.R
    },
    faceRig,
    setHair,
    setPhysique,
    getPhysique: () => ({ ...physique }),
    applyCommerceOutfit,
    applyCommerceHair,
    startSpeech,
    stopSpeech,
    setViseme,
    getMouthState: () => ({
      speaking: speech.active || speech.fallbackPulse > 0.02 || !!speech.manualViseme,
      activeViseme: speech.activeViseme,
      jawOpen: speech.jawOpen,
      mouthWidth: speech.mouthWidth,
      lipPucker: speech.lipPucker,
      browLift: speech.browLift
    }),
    setExpression: (name, weight, options) => {
      const ok = faceRig ? faceRig.setExpression(name, weight, options) : true;
      const w = clamp(Number(weight) || 0, 0, 1);
      if (name === 'sonrisa') {
        speech.exprSmile = w;
        speech.exprBrow = w * 0.16;
      } else if (name === 'sorpresa') {
        speech.exprBrow = w * 0.65;
        speech.fallbackPulse = Math.max(speech.fallbackPulse, w * 0.45);
      } else if (name === 'enojado') {
        speech.exprBrow = -w * 0.35;
        speech.exprSmile = 0;
      } else if (name === 'boca_abierta' || name === 'hablar') {
        if (!speech.active) speech.fallbackPulse = w;
      } else if (name === 'neutral') {
        speech.exprSmile = 0;
        speech.exprBrow = 0;
        speech.fallbackPulse = 0;
        speech.manualViseme = null;
      }
      return ok;
    },
    blendExpressions: (map, options) => (faceRig ? faceRig.blendExpressions(map, options) : false),
    resetExpression: (fade) => {
      stopSpeech();
      speech.exprSmile = 0;
      speech.exprBrow = 0;
      applyMouthPose(0.05, time);
      if (faceRig) faceRig.reset(fade);
      return faceRig;
    },
    setBlink: (value) => {
      blinkManual = value == null ? null : clamp(Number(value) || 0, 0, 1);
      if (faceRig) faceRig.setBlink(value);
      return faceRig;
    },
    update: (dt, motion = {}) => {
      const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 0.001, 0.06);
      time += safeDt;
      if (faceRig) faceRig.update(safeDt);

      // Parpadeo orgánico automático
      let blinkAmt = 0;
      if (blinkManual !== null) {
        blinkAmt = blinkManual;
      } else {
        blinkTimer -= safeDt;
        if (blinkTimer <= 0) {
          blinkProgress += safeDt / 0.14;
          if (blinkProgress >= 1) {
            blinkProgress = 0;
            blinkTimer = 2.6 + ((Math.sin(time * 7.3 + cfg.seed) * 0.5 + 0.5) * 3.2);
          } else {
            blinkAmt = Math.sin(blinkProgress * Math.PI);
          }
        }
      }
      const lidRot = -0.68 + blinkAmt * 0.84 + speech.exprSmile * 0.08;
      for (let i = 0; i < eyelids.length; i++) eyelids[i].rotation.x = lidRot;

      // Gesticulación bucal y facial Dixar3D (visemas + cejas + asentimiento)
      applyMouthPose(safeDt, time);

      const state = motion.state || 'idle';
      const speed = Number.isFinite(motion.speed) ? motion.speed : 0;
      const aiming = !!motion.aiming;
      const isTalking = !!(motion.talking || speech.active || speech.fallbackPulse > 0.05);
      phase += speed * safeDt * (state === 'run' ? 2.45 : 2.0);

      let bob = 0;
      let lean = 0;
      let roll = 0;
      let torsoTwist = 0;
      let legSwing = 0;
      let armSwing = 0;
      let armZ = 0.07;
      let armX = 0;
      let legTuck = 0;
      let elbowL = -0.14;
      let elbowR = -0.14;
      let kneeL = 0.04;
      let kneeR = 0.04;

      if (state === 'walk') {
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        legSwing = s * 0.52;
        armSwing = -s * 0.44;
        bob = Math.abs(s) * 0.032;
        lean = -0.045;
        torsoTwist = s * 0.085;
        kneeL = Math.max(0.04, (s * 0.42 + Math.max(0, c) * 0.25));
        kneeR = Math.max(0.04, (-s * 0.42 + Math.max(0, -c) * 0.25));
        elbowL = -0.22 - Math.max(0, -armSwing) * 0.35;
        elbowR = -0.22 - Math.max(0, armSwing) * 0.35;
      } else if (state === 'run') {
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        legSwing = s * 0.86;
        armSwing = -s * 0.82;
        bob = Math.abs(s) * 0.058;
        lean = -0.15;
        torsoTwist = s * 0.14;
        kneeL = Math.max(0.08, s * 0.72 + Math.max(0, c) * 0.48);
        kneeR = Math.max(0.08, -s * 0.72 + Math.max(0, -c) * 0.48);
        elbowL = -0.82 - Math.max(0, -armSwing) * 0.32;
        elbowR = -0.82 - Math.max(0, armSwing) * 0.32;
      } else if (state === 'jump') {
        legTuck = -0.42;
        kneeL = 0.65;
        kneeR = 0.45;
        armX = -0.78;
        elbowL = -0.45;
        elbowR = -0.45;
        lean = -0.07;
      } else if (state === 'fall') {
        legTuck = -0.22;
        kneeL = 0.35;
        kneeR = 0.42;
        armX = -0.48;
        armZ = 0.36;
        elbowL = -0.35;
        elbowR = -0.35;
        lean = 0.04;
      } else if (state === 'ride') {
        legTuck = -1.05;
        kneeL = 1.05;
        kneeR = 1.05;
        armX = -0.48;
        armZ = 0.22;
        elbowL = -0.35;
        elbowR = -0.35;
        lean = -0.06;
      } else if (state === 'fly') {
        armZ = 1.12;
        armX = -0.18;
        elbowL = -0.25;
        elbowR = -0.25;
        legSwing = 0.12;
        kneeL = 0.22;
        kneeR = 0.28;
        bob = Math.sin(time * 2.2) * 0.11;
        lean = -0.28;
        roll = Math.sin(time * 1.3) * 0.06;
      } else if (state === 'swim') {
        armSwing = Math.sin(phase) * 0.72;
        armX = -0.85;
        armZ = 0.42;
        elbowL = -0.45;
        elbowR = -0.45;
        legSwing = Math.sin(phase) * 0.36;
        kneeL = 0.24;
        kneeR = 0.24;
        bob = Math.sin(time * 2.4) * 0.032;
        lean = -0.30;
      } else if (state === 'crouch') {
        legTuck = -0.75;
        kneeL = 1.12;
        kneeR = 1.12;
        lean = 0.14;
        armX = 0.22;
        elbowL = -0.45;
        elbowR = -0.45;
        bob = -0.28;
      } else if (state === 'punch') {
        armX = 0.12;
        lean = -0.10;
        torsoTwist = -0.22;
      } else if (state === 'kick') {
        lean = -0.14;
        legTuck = 0.12;
      } else {
        const breath = Math.sin(time * 1.9);
        bob = breath * 0.008;
        armZ = 0.065 + breath * 0.022;
        elbowL = -0.12 + breath * 0.03;
        elbowR = -0.12 + breath * 0.03;
        body.scale.x = baseBodyScale.x;
        body.scale.z = baseBodyScale.z * (1.0 + breath * 0.018);
        // Ademanes suaves al conversar en cinemática
        if (isTalking) {
          const gest = Math.sin(time * 2.6 + cfg.seed);
          armX = -0.16 - Math.max(0, gest) * 0.14;
          elbowR = -0.42 - Math.max(0, gest) * 0.28;
          elbowL = -0.26 - Math.max(0, -gest) * 0.18;
          torsoTwist = Math.sin(time * 1.4) * 0.05;
        }
      }

      const k = Math.min(1, safeDt * 12);
      armL.rotation.x = lerp(armL.rotation.x, armSwing + armX, k);
      armR.rotation.x = lerp(armR.rotation.x, -armSwing + armX, k);
      armL.rotation.z = lerp(armL.rotation.z, armZ, safeDt * 10);
      armR.rotation.z = lerp(armR.rotation.z, -armZ, safeDt * 10);
      forearms[0].rotation.x = lerp(forearms[0].rotation.x, elbowL, k);
      forearms[1].rotation.x = lerp(forearms[1].rotation.x, elbowR, k);

      legL.rotation.x = lerp(legL.rotation.x, legSwing + legTuck, k);
      legR.rotation.x = lerp(legR.rotation.x, -legSwing + legTuck, k);
      shins[0].rotation.x = lerp(shins[0].rotation.x, kneeL, k);
      shins[1].rotation.x = lerp(shins[1].rotation.x, kneeR, k);

      if (state === 'ride') {
        legL.rotation.z = lerp(legL.rotation.z, 0.22, k);
        legR.rotation.z = lerp(legR.rotation.z, -0.22, k);
      } else {
        legL.rotation.z = lerp(legL.rotation.z, 0, k);
        legR.rotation.z = lerp(legR.rotation.z, 0, k);
      }

      if (aiming && state !== 'fly') {
        armL.rotation.x = lerp(armL.rotation.x, -1.32, safeDt * 14);
        armR.rotation.x = lerp(armR.rotation.x, -1.32, safeDt * 14);
        armL.rotation.z = lerp(armL.rotation.z, 0.16, safeDt * 14);
        armR.rotation.z = lerp(armR.rotation.z, -0.16, safeDt * 14);
        forearms[0].rotation.x = lerp(forearms[0].rotation.x, -0.22, safeDt * 14);
        forearms[1].rotation.x = lerp(forearms[1].rotation.x, -0.22, safeDt * 14);
      }

      if (state === 'punch') {
        armR.rotation.x = lerp(armR.rotation.x, -1.48, safeDt * 18);
        forearms[1].rotation.x = lerp(forearms[1].rotation.x, -0.12, safeDt * 18);
        armL.rotation.x = lerp(armL.rotation.x, 0.28, k);
      } else if (state === 'kick') {
        legR.rotation.x = lerp(legR.rotation.x, -1.36, safeDt * 18);
        shins[1].rotation.x = lerp(shins[1].rotation.x, 0.08, safeDt * 18);
        legL.rotation.x = lerp(legL.rotation.x, 0.18, k);
      }

      if (motion.weapon && !aiming && state !== 'punch' && state !== 'kick' && state !== 'fly') {
        armR.rotation.x = lerp(armR.rotation.x, armSwing * 0.2 - 0.52, safeDt * 10);
        armR.rotation.z = lerp(armR.rotation.z, -0.26, safeDt * 10);
        forearms[1].rotation.x = lerp(forearms[1].rotation.x, -0.42, safeDt * 10);
      }

      motionRoot.position.y = lerp(motionRoot.position.y, baseY + bob, k);
      motionRoot.rotation.x = lerp(motionRoot.rotation.x, lean, safeDt * 8);
      motionRoot.rotation.z = lerp(motionRoot.rotation.z, roll, safeDt * 8);
      body.rotation.y = lerp(body.rotation.y, torsoTwist, safeDt * 10);
      head.rotation.x = lerp(head.rotation.x, lean * -0.45 + speech.headNod, safeDt * 9);
      head.rotation.y = lerp(head.rotation.y, -torsoTwist * 0.6 + (state === 'idle' ? Math.sin(time * 0.72) * 0.06 : 0), safeDt * 6);
      head.rotation.z = lerp(head.rotation.z, speech.headTilt, safeDt * 7);

      // Física sutil de gravedad en busto y prendas al caminar/correr (estética natural sin clipping)
      if (bustGroup) {
        const moveAmp = state === 'run' ? 0.014 : (state === 'walk' ? 0.007 : 0.002);
        const gravLag = -Math.sin(phase * 2.0 - 0.85) * moveAmp;
        bustGroup.position.y = lerp(bustGroup.position.y, 0.24 + gravLag, Math.min(1, safeDt * 14));
        bustGroup.rotation.x = lerp(bustGroup.rotation.x, 0.05 + lean * 0.28 + gravLag * 3.0, Math.min(1, safeDt * 12));
      }
      if (defaultOutfitGroup) {
        const swayZ = state === 'run' ? -torsoTwist * 0.22 : (state === 'walk' ? -torsoTwist * 0.14 : 0);
        defaultOutfitGroup.rotation.z = lerp(defaultOutfitGroup.rotation.z, swayZ, Math.min(1, safeDt * 10));
      }

      if (flowUniforms) {
        updateFlowUniforms(flowUniforms, safeDt, {
          state,
          speed,
          yaw: group.rotation.y,
          legLRotX: legL.rotation.x,
          legRRotX: legR.rotation.x
        });
      }
    },
    dispose: () => {
      if (faceRig) faceRig.dispose();
      group.traverse(disposeNode);
    }
  };
}

export { DIXAR_HAIR_PRESETS };
