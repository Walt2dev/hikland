// dixarHumanoid.js - Humanoide 3D realista esculpido inspirado en Dixar3D
// Reemplaza bloques rigidos por anatomia proporcionada, rostro 3D expresivo con parpadeo,
// articulaciones de codo/rodilla, cabello 3D fluido (hairSystem.js) y ropa fluida GPU.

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

// Paletas realistas portadas de Dixar3D (generate_assets.py)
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

// Textura procedural sutil de cuadros / tela tejida (cacheadas para 0 coste por NPC)
const FABRIC_TEX_CACHE = new Map();
function getPlaidTexture(baseHex, accentHex) {
  const key = `${baseHex}:${accentHex}`;
  if (FABRIC_TEX_CACHE.has(key)) return FABRIC_TEX_CACHE.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const base = '#' + (baseHex & 0xffffff).toString(16).padStart(6, '0');
  const dark = '#' + mixHex(baseHex, 0x10141c, 0.45).toString(16).padStart(6, '0');
  const acc = '#' + (accentHex & 0xffffff).toString(16).padStart(6, '0');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.45;
  for (let i = 0; i < 64; i += 16) {
    ctx.fillRect(i, 0, 5, 64);
    ctx.fillRect(0, i, 64, 5);
  }
  ctx.fillStyle = acc;
  ctx.globalAlpha = 0.35;
  for (let i = 8; i < 64; i += 16) {
    ctx.fillRect(i, 0, 2, 64);
    ctx.fillRect(0, i, 64, 2);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.userData.shared = true;
  FABRIC_TEX_CACHE.set(key, tex);
  return tex;
}

// Extrae paleta aproximada si el usuario cargo un PNG personalizado (64x64)
export function extractPaletteFromSkinTexture(texture) {
  if (!texture || !texture.image || typeof document === 'undefined') return null;
  try {
    const img = texture.image;
    const w = img.width || 0;
    const h = img.height || 0;
    if (w < 16 || h < 16) return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    const sample = (x0, y0, x1, y1) => {
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * 64 + x) * 4;
          if (data[i + 3] < 32) continue;
          r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
        }
      }
      if (!n) return null;
      return ((Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n));
    };
    return {
      hairColor: sample(9, 2, 15, 7),
      skinColor: sample(9, 10, 15, 15),
      topColor: sample(21, 21, 27, 29),
      bottomColor: sample(5, 22, 10, 30)
    };
  } catch (e) {
    return null;
  }
}

// Cache de geometria craneal esculpida (masculino y femenino, jugador y NPC)
const HEAD_GEO_CACHE = new Map();
function getSculptedHeadGeometry(isFemale, detail) {
  const key = `${isFemale ? 'f' : 'm'}|${detail}`;
  if (HEAD_GEO_CACHE.has(key)) return HEAD_GEO_CACHE.get(key);

  const segW = detail === 'player' ? 22 : 14;
  const segH = detail === 'player' ? 16 : 11;
  const r = 0.145;
  const geo = new THREE.SphereGeometry(r, segW, segH);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    // Proporcion craneal realista (ligeramente ovalada)
    x *= isFemale ? 0.87 : 0.91;
    y *= 1.07;
    z *= 0.98;

    // Mandibula y menton esculpidos
    if (ny < -0.10) {
      const t = clamp((-ny - 0.10) / 0.90, 0, 1);
      const jawTaper = isFemale ? 0.34 : 0.24;
      x *= (1 - jawTaper * t * t);
      // Menton ligeramente adelantado
      if (nz > 0.15) {
        z += r * (isFemale ? 0.08 : 0.11) * t * clamp(nz, 0, 1) * Math.exp(-nx * nx * 5.0);
      }
      // Base de nuca recogida
      if (nz < -0.20) {
        z += r * 0.12 * t * clamp(-nz, 0, 1);
      }
    }

    // Pomulos sutiles
    if (nz > 0.10 && Math.abs(nx) > 0.30 && ny > -0.32 && ny < 0.14) {
      const ck = Math.exp(-Math.pow((ny + 0.08) / 0.18, 2)) * Math.exp(-Math.pow((Math.abs(nx) - 0.56) / 0.24, 2));
      z += r * (isFemale ? 0.065 : 0.05) * ck;
      x += Math.sign(x || 1) * r * 0.03 * ck;
    }

    // Cuencas oculares sutiles para que los ojos 3D se integren sin flotar
    if (nz > 0.45 && ny > -0.06 && ny < 0.24) {
      const eyeL = Math.exp(-Math.pow((nx + 0.34) / 0.20, 2) - Math.pow((ny - 0.08) / 0.14, 2));
      const eyeR = Math.exp(-Math.pow((nx - 0.34) / 0.20, 2) - Math.pow((ny - 0.08) / 0.14, 2));
      z -= r * 0.085 * (eyeL + eyeR);
    }

    // Arco superciliar leve (mas marcado en masculino)
    if (nz > 0.45 && ny > 0.18 && ny < 0.36 && Math.abs(nx) < 0.65) {
      const br = Math.exp(-Math.pow((ny - 0.26) / 0.09, 2)) * (1 - Math.abs(nx) * 0.8);
      z += r * (isFemale ? 0.025 : 0.05) * br;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  HEAD_GEO_CACHE.set(key, geo);
  return geo;
}

// Construye un miembro anatomico (muslo, pantorrilla, brazo, antebrazo) con lofted rings
function buildLimbMesh(rings, mat, radialSegs = 12) {
  const geo = buildLoftedTubeGeometry(rings, {
    radialSegs,
    ripple: 0.002,
    rippleFreq: 4,
    capTop: true,
    capBottom: true
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeFabricMat(color, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness != null ? opts.roughness : 0.84,
    metalness: opts.metalness != null ? opts.metalness : 0.03,
    map: opts.map || null,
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
      if (!m) continue;
      if (m.map && !m.map.userData?.shared) m.map.dispose();
      m.dispose();
    }
  }
}

// Resuelve configuracion completa y determinista de apariencia (jugador o NPC)
export function resolveDixarAppearance(opts = {}, texture = null) {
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

  // Paleta base
  let skinColor = opts.skinColor || (isPlayer ? 0xe5b892 : DIXAR_SKINS[Math.floor(rng() * DIXAR_SKINS.length)]);
  let hairColor = opts.hairColor || (isPlayer ? 0x2b1d14 : DIXAR_HAIRS[Math.floor(rng() * DIXAR_HAIRS.length)]);
  const eyeColor = opts.eyeColor || (isPlayer ? 0x2b5a7c : DIXAR_EYES[Math.floor(rng() * DIXAR_EYES.length)]);
  let topColor = opts.topColor || (isPlayer
    ? 0x224b6e
    : (isFemale ? DIXAR_TOPS_F : DIXAR_TOPS_M)[Math.floor(rng() * (isFemale ? DIXAR_TOPS_F.length : DIXAR_TOPS_M.length))]);
  let bottomColor = opts.bottomColor || (isPlayer
    ? 0x252d3a
    : (isFemale ? DIXAR_BOTTOMS_F : DIXAR_BOTTOMS_M)[Math.floor(rng() * (isFemale ? DIXAR_BOTTOMS_F.length : DIXAR_BOTTOMS_M.length))]);
  const shoeColor = opts.shoeColor || (isPlayer ? 0x2b1f18 : DIXAR_SHOES[Math.floor(rng() * DIXAR_SHOES.length)]);

  if (opts.color && !opts.topColor) {
    try { topColor = new THREE.Color(opts.color).getHex(); } catch (e) { /* noop */ }
  }

  // Si se paso una textura PNG personalizada subida por el usuario, heredar sus tonos
  if (opts.useTexturePalette && texture) {
    const pal = extractPaletteFromSkinTexture(texture);
    if (pal) {
      if (pal.skinColor) skinColor = pal.skinColor;
      if (pal.hairColor) hairColor = pal.hairColor;
      if (pal.topColor) topColor = pal.topColor;
      if (pal.bottomColor) bottomColor = pal.bottomColor;
    }
  }

  // Prendas y peinado segun rol/categoria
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

  // Bufanda ocasional en exploradores, nieve o ciudad
  const hasScarf = opts.hasScarf !== undefined
    ? !!opts.hasScarf
    : (isPlayer || (category === 'country' && rng() < 0.25) || (category === 'city' && rng() < 0.18));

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
    bottomColor,
    shoeColor,
    accentColor,
    hairStyle,
    topStyle,
    bottomStyle,
    hasScarf,
    hasCape
  };
}

export function createDixarHumanoid(opts = {}, texture = null) {
  const cfg = resolveDixarAppearance(opts, texture);
  const isF = cfg.isFemale;
  const detail = cfg.detail;
  const isPlayer = cfg.isPlayer;
  const limbSegs = isPlayer ? 12 : 8;
  const torsoSegs = isPlayer ? 18 : 12;

  const group = new THREE.Group();
  group.name = isPlayer ? 'dixar_player' : 'dixar_npc';
  const motionRoot = new THREE.Group();
  motionRoot.name = 'motion_root';
  group.add(motionRoot);

  const flowUniforms = createFlowUniforms(cfg.seed);

  // Materiales principales (con SSS calido para piel y tejidos mates realistas)
  const skinMat = makeDixarSkinMaterial(cfg.skinColor);
  const plaidTex = cfg.topStyle === 'cuadros' ? getPlaidTexture(cfg.topColor, cfg.accentColor) : null;
  const topMat = makeFabricMat(plaidTex ? 0xffffff : cfg.topColor, { map: plaidTex, roughness: 0.84 });
  const innerShirtMat = makeFabricMat(mixHex(cfg.topColor, 0xf5f2eb, 0.72), { roughness: 0.86 });
  const bottomMat = makeFabricMat(cfg.bottomColor, { roughness: 0.88 });
  const shoeMat = makeFabricMat(cfg.shoeColor, { roughness: 0.62, metalness: 0.08 });
  const soleMat = makeFabricMat(0xd6d2c9, { roughness: 0.9 });
  const beltMat = makeFabricMat(0x281e17, { roughness: 0.55, metalness: 0.12 });
  const buckleMat = makeFabricMat(cfg.accentColor, { roughness: 0.32, metalness: 0.65 });

  // =========================================================================
  // 1. TORSO ANATOMICO ESCULPIDO + ROPA FLUIDA (parts.body en y = 1.06)
  // =========================================================================
  // Perfiles inspirados directamente en Dixar3D generate_assets.py top_rings()
  const torsoRings = isF
    ? [
        { y: 0.39, rx: 0.145, rz: 0.098 },
        { y: 0.32, rx: 0.188, rz: 0.132 },
        { y: 0.24, rx: 0.200, rz: 0.156, offsetZ: 0.014 },
        { y: 0.13, rx: 0.168, rz: 0.130, offsetZ: 0.005 },
        { y: 0.02, rx: 0.152, rz: 0.112 },
        { y: -0.09, rx: 0.175, rz: 0.124 },
        { y: -0.21, rx: 0.205, rz: 0.140 }
      ]
    : [
        { y: 0.40, rx: 0.185, rz: 0.114 },
        { y: 0.32, rx: 0.228, rz: 0.148 },
        { y: 0.22, rx: 0.232, rz: 0.156, offsetZ: 0.008 },
        { y: 0.10, rx: 0.202, rz: 0.138 },
        { y: -0.04, rx: 0.186, rz: 0.128 },
        { y: -0.14, rx: 0.194, rz: 0.132 },
        { y: -0.22, rx: 0.204, rz: 0.136 }
      ];

  const bodyGeo = buildLoftedTubeGeometry(torsoRings, {
    radialSegs: torsoSegs,
    ripple: 0.006,
    rippleFreq: 6,
    capTop: true,
    capBottom: true
  });
  const body = new THREE.Mesh(bodyGeo, topMat);
  body.name = 'body';
  body.position.set(0, 1.06, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  motionRoot.add(body);

  // Grupo de detalles de vestimenta sobre el torso (se puede intercambiar en Boutique)
  const defaultOutfitGroup = new THREE.Group();
  defaultOutfitGroup.name = 'default_outfit_layers';
  body.add(defaultOutfitGroup);

  // Pelvis / cadera en color de prenda inferior para union limpia con las piernas
  const hipRx = isF ? 0.198 : 0.196;
  const hipRz = isF ? 0.138 : 0.134;
  const pelvisGeo = buildLoftedTubeGeometry([
    { y: -0.16, rx: hipRx * 0.96, rz: hipRz * 0.96 },
    { y: -0.24, rx: hipRx * 1.01, rz: hipRz * 1.02 },
    { y: -0.31, rx: hipRx * 0.82, rz: hipRz * 0.82 }
  ], { radialSegs: limbSegs + 2, capTop: true, capBottom: true });
  const pelvisMesh = new THREE.Mesh(pelvisGeo, bottomMat);
  pelvisMesh.name = 'pelvis';
  body.add(pelvisMesh);

  // Cuello de prenda / ribete superior
  const collarGeo = new THREE.TorusGeometry(isF ? 0.112 : 0.128, 0.018, 7, 16);
  collarGeo.scale(1.0, 0.78, 0.85);
  const collarMesh = new THREE.Mesh(collarGeo, cfg.topStyle === 'chamarra' ? topMat : innerShirtMat);
  collarMesh.rotation.x = Math.PI * 0.5;
  collarMesh.position.set(0, 0.39, 0.005);
  defaultOutfitGroup.add(collarMesh);

  // Cinturon esculpido con hebilla (si no lleva tunica larga)
  const beltGeo = new THREE.TorusGeometry(isF ? 0.184 : 0.198, 0.020, 6, 18);
  beltGeo.scale(1.0, 0.72, (isF ? 0.130 : 0.136) / (isF ? 0.184 : 0.198));
  const beltMesh = new THREE.Mesh(beltGeo, beltMat);
  beltMesh.rotation.x = Math.PI * 0.5;
  beltMesh.position.set(0, -0.15, 0);
  defaultOutfitGroup.add(beltMesh);

  const buckleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.046, 0.022), buckleMat);
  buckleMesh.position.set(0, -0.15, (isF ? 0.132 : 0.138) + 0.014);
  defaultOutfitGroup.add(buckleMesh);

  // Capas especificas por tipo de prenda (chaqueta abierta, blusa fluida, guayabera, capa real)
  if (cfg.topStyle === 'chamarra' || cfg.topStyle === 'royal_coat') {
    // Camiseta interior visible en el pecho + solapas
    const innerChest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.075, 0.48, 10, 1, false, -0.58, 1.16),
      innerShirtMat
    );
    innerChest.position.set(0, 0.12, isF ? 0.082 : 0.088);
    defaultOutfitGroup.add(innerChest);

    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.026), makeFabricMat(mixHex(cfg.topColor, 0x101824, 0.22)));
      lapel.position.set(s * 0.088, 0.22, (isF ? 0.145 : 0.152));
      lapel.rotation.z = s * -0.14;
      lapel.rotation.y = s * 0.24;
      defaultOutfitGroup.add(lapel);
    }

    // Faldones inferiores fluidos de la chaqueta / abrigo
    const coatTail = buildFluidHemOrCoatTail({
      drop: cfg.topStyle === 'royal_coat' ? 0.36 : 0.21,
      waistRx: isF ? 0.205 : 0.214,
      waistRz: isF ? 0.144 : 0.148,
      flare: cfg.topStyle === 'royal_coat' ? 1.38 : 1.20,
      color: cfg.topColor,
      openFront: true,
      flowUniforms,
      detail
    });
    coatTail.position.set(0, -0.17, 0);
    defaultOutfitGroup.add(coatTail);
  } else if (cfg.topStyle === 'tunic' || cfg.topStyle === 'blusa') {
    // Peplum / dobladillo fluido suave
    const tunicHem = buildFluidHemOrCoatTail({
      drop: cfg.topStyle === 'tunic' ? 0.28 : 0.17,
      waistRx: isF ? 0.202 : 0.206,
      waistRz: isF ? 0.142 : 0.142,
      flare: cfg.topStyle === 'tunic' ? 1.32 : 1.18,
      color: cfg.topColor,
      openFront: false,
      flowUniforms,
      detail
    });
    tunicHem.position.set(0, -0.17, 0);
    defaultOutfitGroup.add(tunicHem);
  } else {
    // Dobladillo inferior sutil y fluido de camisa / playera / cuadros
    const shirtHem = buildFluidHemOrCoatTail({
      drop: 0.11,
      waistRx: isF ? 0.200 : 0.208,
      waistRz: isF ? 0.140 : 0.142,
      flare: 1.09,
      color: cfg.topColor,
      openFront: false,
      flowUniforms,
      detail
    });
    shirtHem.position.set(0, -0.18, 0);
    defaultOutfitGroup.add(shirtHem);
  }

  // Falda fluida (con despeje automatico de piernas en shader!)
  const isSkirt = String(cfg.bottomStyle || '').startsWith('skirt_');
  if (isSkirt) {
    const skirtLen = cfg.bottomStyle.replace('skirt_', '');
    const skirt = buildFluidSkirt({
      lengthStyle: skirtLen,
      color: cfg.bottomColor,
      waistRx: isF ? 0.202 : 0.204,
      waistRz: isF ? 0.144 : 0.142,
      flowUniforms,
      detail
    });
    skirt.position.set(0, -0.17, 0);
    defaultOutfitGroup.add(skirt);
  }

  // Capa fluida (realeza / mentores / guardianes)
  if (cfg.hasCape) {
    const cape = buildFluidCape({
      widthTop: isF ? 0.34 : 0.40,
      widthBottom: 0.68,
      length: 0.94,
      color: cfg.category === 'royal' ? 0x8b1e3f : mixHex(cfg.topColor, 0x1c2538, 0.35),
      flowUniforms
    });
    cape.position.set(0, 0.36, -0.09);
    defaultOutfitGroup.add(cape);
  }

  // Bufanda fluida opcional
  if (cfg.hasScarf && !cfg.hasCape) {
    const scarf = buildFluidScarf({
      color: cfg.accentColor,
      neckRx: isF ? 0.125 : 0.140,
      neckRz: isF ? 0.110 : 0.122,
      flowUniforms
    });
    scarf.position.set(0, 0.40, 0);
    defaultOutfitGroup.add(scarf);
  }

  // =========================================================================
  // 2. CUELLO Y CABEZA REALISTA ESCULPIDA + ROSTRO 3D + CABELLO FLUIDO DIXAR3D
  // =========================================================================
  const neckGeo = new THREE.CylinderGeometry(0.062, 0.084, 0.16, 12);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.name = 'neck';
  neck.position.set(0, 1.49, 0.005);
  neck.castShadow = true;
  motionRoot.add(neck);

  const headRadius = 0.145;
  const headGeo = getSculptedHeadGeometry(isF, detail);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.name = 'head';
  head.position.set(0, 1.67, 0.012);
  head.castShadow = true;
  head.receiveShadow = true;
  head.userData.sharedGeometry = true;
  motionRoot.add(head);

  // Nariz esculpida (puente + punta)
  const noseBridge = new THREE.Mesh(
    new THREE.ConeGeometry(isF ? 0.018 : 0.022, 0.055, 7),
    skinMat
  );
  noseBridge.position.set(0, -0.008, headRadius * 0.99);
  noseBridge.rotation.x = 0.24;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(isF ? 0.015 : 0.018, 7, 6),
    skinMat
  );
  noseTip.scale.set(1.1, 0.85, 0.9);
  noseTip.position.set(0, -0.026, headRadius * 1.03);
  head.add(noseTip);

  // Orejas esculpidas
  const miniSeg = isPlayer ? 8 : 6;
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, miniSeg, 5), skinMat);
    ear.scale.set(0.42, 1.25, 0.72);
    ear.position.set(s * headRadius * 0.89, -0.005, -0.008);
    ear.rotation.y = s * -0.22;
    head.add(ear);
  }

  // Ojos doble capa (esclera calida + iris brillante + pupila + catchlight + parpados animados)
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4ece2, roughness: 0.24, metalness: 0.0 });
  scleraMat.userData.flat = true;
  const irisMat = new THREE.MeshStandardMaterial({ color: cfg.eyeColor, roughness: 0.08, metalness: 0.05 });
  irisMat.userData.flat = true;
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.05, metalness: 0.05 });
  pupilMat.userData.flat = true;
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.65 });
  lashMat.userData.flat = true;

  const eyelids = [];
  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * 0.048, 0.014, headRadius * 0.84);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.023, miniSeg, 6), scleraMat);
    sclera.scale.set(1.06, 0.92, 0.78);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0125, miniSeg), irisMat);
    iris.position.set(0, 0, 0.0182);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 6), pupilMat);
    pupil.position.set(0, 0, 0.0190);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 5), catchMat);
    catchlight.position.set(0.0042, 0.0042, 0.0196);
    eyeGroup.add(catchlight);

    // Linea de pestanas superior
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0028, 4, 8, Math.PI), lashMat);
    lash.position.set(0, 0.003, 0.005);
    lash.rotation.z = 0;
    eyeGroup.add(lash);

    // Parpado superior articulado (cierra al parpadear)
    const lidPivot = new THREE.Group();
    const lidGeo = new THREE.SphereGeometry(0.025, miniSeg, 5, 0, Math.PI * 2, 0, Math.PI * 0.52);
    lidGeo.scale(1.08, 0.96, 0.84);
    const lidMesh = new THREE.Mesh(lidGeo, skinMat);
    lidPivot.add(lidMesh);
    lidPivot.rotation.x = -0.68; // abierto por defecto
    eyeGroup.add(lidPivot);
    eyelids.push(lidPivot);

    head.add(eyeGroup);
  }

  // Cejas 3D Dixar3D
  const brows = buildDixarEyebrows({ color: cfg.hairColor, arched: isF, radius: headRadius });
  head.add(brows);

  // Labios esculpidos (superior e inferior con tono natural calido)
  const lipColor = isF ? mixHex(cfg.skinColor, 0xb84c58, 0.48) : mixHex(cfg.skinColor, 0x995348, 0.34);
  const lipMat = new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.42, metalness: 0.0 });
  lipMat.userData.flat = true;

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.062, headRadius * 0.89);
  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), lipMat);
  upperLip.scale.set(1.22, 0.32, 0.55);
  upperLip.position.set(0, 0.004, 0.002);
  mouthGroup.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), lipMat);
  lowerLip.scale.set(1.12, 0.36, 0.58);
  lowerLip.position.set(0, -0.005, 0.001);
  mouthGroup.add(lowerLip);
  head.add(mouthGroup);

  // Cabello 3D fluido de Dixar3D
  let hairHolder = new THREE.Group();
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
  // 3. BRAZOS ARTICULADOS (hombro -> brazo -> codo -> antebrazo -> mano)
  // =========================================================================
  const longSleeve = cfg.topStyle === 'chamarra' || cfg.topStyle === 'cuadros' || cfg.topStyle === 'royal_coat';
  const sleeveless = cfg.topStyle === 'tunic';
  const shoulderX = isF ? 0.235 : 0.275;
  const armRBase = isF ? 0.056 : 0.068;

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.name = 'armL';
  armR.name = 'armR';
  armL.position.set(-shoulderX, 1.38, 0);
  armR.position.set(shoulderX, 1.38, 0);
  motionRoot.add(armL, armR);

  const forearms = [];
  const hands = {};
  const armSleeveMeshes = [];

  for (const [side, armGroup, key] of [[-1, armL, 'L'], [1, armR, 'R']]) {
    // Casquete deltoideo para union suave con torso
    const deltoid = new THREE.Mesh(
      new THREE.SphereGeometry(armRBase * 1.18, 10, 8),
      sleeveless ? skinMat : topMat
    );
    deltoid.scale.set(1.0, 1.05, 1.0);
    deltoid.position.set(-side * 0.015, -0.01, 0);
    armGroup.add(deltoid);
    if (!sleeveless) armSleeveMeshes.push(deltoid);

    // Brazo superior (manga corta o larga o piel)
    const upperMat = sleeveless ? skinMat : topMat;
    const upperArm = buildLimbMesh([
      { y: 0.0, rx: armRBase * 1.08, rz: armRBase * 1.04 },
      { y: -0.14, rx: armRBase * 0.96, rz: armRBase * 0.94 },
      { y: -0.29, rx: armRBase * 0.84, rz: armRBase * 0.84 }
    ], upperMat, limbSegs);
    armGroup.add(upperArm);
    if (!sleeveless) armSleeveMeshes.push(upperArm);

    // Articulacion de codo
    const forearm = new THREE.Group();
    forearm.name = 'forearm' + key;
    forearm.position.set(0, -0.29, 0);
    armGroup.add(forearm);
    forearms.push(forearm);

    const foreMat = longSleeve ? topMat : skinMat;
    const lowerArm = buildLimbMesh([
      { y: 0.01, rx: armRBase * 0.85, rz: armRBase * 0.85 },
      { y: -0.14, rx: armRBase * 0.74, rz: armRBase * 0.74 },
      { y: -0.29, rx: armRBase * 0.58, rz: armRBase * 0.56 }
    ], foreMat, limbSegs);
    forearm.add(lowerArm);
    if (longSleeve) armSleeveMeshes.push(lowerArm);

    // Puno de manga si es manga larga
    if (longSleeve) {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(armRBase * 0.62, 0.011, 6, 12), innerShirtMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -0.285, 0);
      forearm.add(cuff);
    }

    // Mano esculpida (palma + pulgar)
    const hand = new THREE.Group();
    hand.name = 'hand' + key;
    hand.position.set(0, -0.33, 0.008);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(armRBase * 0.62, 8, 7), skinMat);
    palm.scale.set(0.72, 1.38, 0.92);
    hand.add(palm);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.011, 0.022, 4, 6) : new THREE.SphereGeometry(0.014, 6, 5), skinMat);
    thumb.position.set(-side * 0.022, 0.008, 0.028);
    thumb.rotation.x = 0.45;
    hand.add(thumb);
    forearm.add(hand);
    hands[key] = hand;
  }

  // =========================================================================
  // 4. PIERNAS ARTICULADAS (cadera -> muslo -> rodilla -> pantorrilla -> calzado)
  // =========================================================================
  const hipX = isF ? 0.105 : 0.112;
  const thighR = isF ? 0.092 : 0.095;
  const slimFactor = cfg.bottomStyle === 'pants_slim' ? 0.88 : (cfg.bottomStyle === 'pants_cargo' ? 1.12 : 1.0);

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.name = 'legL';
  legR.name = 'legR';
  legL.position.set(-hipX, 0.84, 0);
  legR.position.set(hipX, 0.84, 0);
  motionRoot.add(legL, legR);

  const shins = [];
  const feet = {};
  const legClothMeshes = [];

  for (const [side, legGroup, key] of [[-1, legL, 'L'], [1, legR, 'R']]) {
    const thighMat = isSkirt ? skinMat : bottomMat;
    const tScale = isSkirt ? 0.90 : slimFactor;
    const thigh = buildLimbMesh([
      { y: 0.02, rx: thighR * tScale, rz: thighR * 0.96 * tScale },
      { y: -0.18, rx: thighR * 0.86 * tScale, rz: thighR * 0.86 * tScale },
      { y: -0.40, rx: thighR * 0.72 * tScale, rz: thighR * 0.74 * tScale }
    ], thighMat, limbSegs);
    legGroup.add(thigh);
    if (!isSkirt) legClothMeshes.push(thigh);

    // Articulacion de rodilla
    const shin = new THREE.Group();
    shin.name = 'shin' + key;
    shin.position.set(0, -0.40, 0);
    legGroup.add(shin);
    shins.push(shin);

    const shinMat = isSkirt ? skinMat : bottomMat;
    const calf = buildLimbMesh([
      { y: 0.01, rx: thighR * 0.72 * tScale, rz: thighR * 0.74 * tScale },
      { y: -0.14, rx: thighR * 0.76 * tScale, rz: thighR * 0.78 * tScale, offsetZ: -0.008 },
      { y: -0.35, rx: thighR * 0.56 * tScale, rz: thighR * 0.58 * tScale }
    ], shinMat, limbSegs);
    shin.add(calf);
    if (!isSkirt) legClothMeshes.push(calf);

    // Calzado esculpido (suela tocando exactamente y = 0.00: 0.84 - 0.40 - 0.38 - 0.06 = 0.00)
    const foot = new THREE.Group();
    foot.name = 'foot' + key;
    foot.position.set(0, -0.39, 0.042);

    const shoeUpper = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), shoeMat);
    shoeUpper.scale.set(0.95, 0.76, 1.88);
    shoeUpper.position.set(0, 0.005, 0.012);
    foot.add(shoeUpper);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.024, 0.236), soleMat);
    sole.position.set(0, -0.036, 0.012);
    foot.add(sole);

    shin.add(foot);
    feet[key] = foot;
  }

  // =========================================================================
  // 5. COMPATIBILIDAD CON EXPRESIONES, PARPADEO Y BOUTIQUE / BARBERIA
  // =========================================================================
  const faceRig = opts.faceRig ? attachFaceRig(group, opts.faceRig) : null;
  let blinkManual = null;
  let blinkTimer = 1.6 + ((cfg.seed % 300) / 100);
  let blinkProgress = 0;

  let phase = 0;
  let time = (cfg.seed % 1000) * 0.01;
  const baseY = 0;

  // Permite a LivingCommerce (Boutique) aplicar trajes esculpidos y fluidos sobre el modelo
  function applyCommerceOutfit(outfit) {
    for (let i = body.children.length - 1; i >= 0; i--) {
      const ch = body.children[i];
      if (ch && ch.userData && ch.userData.commerceStyle) {
        body.remove(ch);
        ch.traverse(disposeNode);
      }
    }
    if (!outfit || outfit.id === 'default') {
      topMat.color.setHex(plaidTex ? 0xffffff : cfg.topColor);
      bottomMat.color.setHex(cfg.bottomColor);
      defaultOutfitGroup.visible = true;
      return;
    }

    // Re-tinta prendas base y agrega accesorios 3D esculpidos y fluidos
    topMat.color.setHex(outfit.torso);
    bottomMat.color.setHex(outfit.legs);
    defaultOutfitGroup.visible = true;

    const accentMat = makeFabricMat(outfit.accent, { roughness: 0.45, metalness: 0.12 });
    const tag = (obj) => { obj.userData.commerceStyle = true; return obj; };

    // Sobrecapa fluida de chaqueta/abrigo del traje elegido
    const tail = tag(buildFluidHemOrCoatTail({
      drop: outfit.accessory === 'cape' ? 0.28 : 0.20,
      waistRx: isF ? 0.208 : 0.218,
      waistRz: isF ? 0.148 : 0.152,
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
        flowUniforms
      }));
      sc.position.set(0, 0.40, 0);
      body.add(sc);
    } else if (outfit.accessory === 'collar') {
      const col = tag(new THREE.Mesh(new THREE.TorusGeometry(isF ? 0.135 : 0.150, 0.028, 7, 16), accentMat));
      col.rotation.x = Math.PI * 0.5;
      col.position.set(0, 0.39, 0);
      body.add(col);
    } else if (outfit.accessory === 'tie') {
      const tie = tag(new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.36, 4), accentMat));
      tie.rotation.x = Math.PI;
      tie.scale.set(1.0, 1.0, 0.32);
      tie.position.set(0, 0.18, (isF ? 0.158 : 0.162));
      body.add(tie);
    } else if (outfit.accessory === 'belt') {
      const sash = tag(new THREE.Mesh(new THREE.TorusGeometry(isF ? 0.192 : 0.204, 0.026, 7, 18), accentMat));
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
        flowUniforms
      }));
      cape.position.set(0, 0.37, -0.09);
      body.add(cape);
    }
  }

  // Permite a la Barberia aplicar estilos reales de Dixar3D + accesorios (gorra, sombrero, gafas/barba)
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

    // Accesorios de barberia sobre cabello corto ajustado
    setHair('short', col);
    const hatMat = makeFabricMat(col, { roughness: 0.72 });
    const darkMat = makeFabricMat(0x141a24, { roughness: 0.22, metalness: 0.55 });

    if (styleId === 'gorra') {
      const dome = tag(new THREE.Mesh(new THREE.SphereGeometry(headRadius * 1.09, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hatMat));
      dome.scale.set(0.95, 1.0, 1.04);
      dome.position.set(0, 0.032, -0.005);
      head.add(dome);
      const brim = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.016, 12, 1, false, -0.9, 1.8), darkMat));
      brim.position.set(0, 0.068, 0.105);
      brim.rotation.x = 0.14;
      head.add(brim);
    } else if (styleId === 'sombrero') {
      const brim = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.022, 18), hatMat));
      brim.position.set(0, 0.095, 0);
      head.add(brim);
      const crown = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.156, 0.135, 16), hatMat));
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

      const beardMat = makeFabricMat(col, { roughness: 0.78 });
      const beard = tag(new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.86, 12, 8, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), beardMat));
      beard.scale.set(0.92, 0.96, 1.02);
      beard.position.set(0, -0.028, 0.022);
      head.add(beard);
    }
  }

  return {
    group,
    isRealistic: true,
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
      face: null,
      neck,
      handL: hands.L,
      handR: hands.R,
      footL: feet.L,
      footR: feet.R
    },
    faceRig,
    setHair,
    applyCommerceOutfit,
    applyCommerceHair,
    setExpression: (name, weight, options) => {
      const ok = faceRig ? faceRig.setExpression(name, weight, options) : false;
      const w = clamp(Number(weight) || 0, 0, 1);
      if (name === 'sonrisa') mouthGroup.scale.set(1 + 0.16 * w, 1 - 0.12 * w, 1);
      else if (name === 'boca_abierta' || name === 'hablar') mouthGroup.scale.set(1, 1 + 0.9 * w, 1);
      else if (name === 'neutral') mouthGroup.scale.set(1, 1, 1);
      return ok;
    },
    blendExpressions: (map, options) => (faceRig ? faceRig.blendExpressions(map, options) : false),
    resetExpression: (fade) => {
      mouthGroup.scale.set(1, 1, 1);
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

      // Parpadeo organico automatico
      let blinkAmt = 0;
      if (blinkManual !== null) {
        blinkAmt = blinkManual;
      } else {
        blinkTimer -= safeDt;
        if (blinkTimer <= 0) {
          blinkProgress += safeDt / 0.15;
          if (blinkProgress >= 1) {
            blinkProgress = 0;
            blinkTimer = 2.6 + ((Math.sin(time * 7.3 + cfg.seed) * 0.5 + 0.5) * 3.2);
          } else {
            blinkAmt = Math.sin(blinkProgress * Math.PI);
          }
        }
      }
      const lidRot = -0.68 + blinkAmt * 0.84;
      for (let i = 0; i < eyelids.length; i++) eyelids[i].rotation.x = lidRot;

      const state = motion.state || 'idle';
      const speed = Number.isFinite(motion.speed) ? motion.speed : 0;
      const aiming = !!motion.aiming;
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
        // Flexion natural de rodilla al levantar el pie atras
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
        // Respiracion organica en reposo
        const breath = Math.sin(time * 1.9);
        bob = breath * 0.008;
        armZ = 0.065 + breath * 0.022;
        elbowL = -0.12 + breath * 0.03;
        elbowR = -0.12 + breath * 0.03;
        body.scale.z = 1.0 + breath * 0.018;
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
      head.rotation.x = lerp(head.rotation.x, lean * -0.45, safeDt * 8);
      head.rotation.y = lerp(head.rotation.y, -torsoTwist * 0.6 + (state === 'idle' ? Math.sin(time * 0.72) * 0.06 : 0), safeDt * 6);

      // Actualizacion de simulacion GPU fluida para cabello y ropa (viento, inercia, giro y piernas)
      updateFlowUniforms(flowUniforms, safeDt, {
        state,
        speed,
        yaw: group.rotation.y,
        legLRotX: legL.rotation.x,
        legRRotX: legR.rotation.x
      });
    },
    dispose: () => {
      if (faceRig) faceRig.dispose();
      group.traverse(disposeNode);
    }
  };
}

export { DIXAR_HAIR_PRESETS };
