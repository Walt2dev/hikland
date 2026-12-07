// npcAppearance.js - Genera humanos con rostro (mismo modelo que el jugador).
import * as THREE from 'three';
import { createCustomHumanoid } from './characters.js?v=20261216avatar';
import { SKIN_LAYOUT } from './skinTemplate.js';

const FACE_ROOT = new URL('../content/faces/', import.meta.url);
const MANIFEST_URL = new URL('manifest.json', FACE_ROOT);
let manifest = null;
let initPromise = null;
let textureLoader = null;
const faceTextures = new Map();
const faceInfo = new Map();
const faceLoadPromises = [];
const skinCache = new Map();

const SKINS = [0xf2d3b3, 0xe8c39f, 0xd6a97c, 0xc08f63, 0x9c6a45, 0x7a4f31];
const SHIRTS = [0x2f4f7a, 0x8a3b3b, 0x3d6b4f, 0x6b5a8a, 0xb08a4a, 0x445566, 0xd8d0c0, 0x7a3f5c];
const PANTS = [0x26303d, 0x3a3a3a, 0x4a3a2a, 0x24384a, 0x554b3a];
const HAIRS = [0x2a1a12, 0x4a2a16, 0x7a5a3a, 0x151515, 0x8a8a8a, 0xb08a4a, 0x5a2a12];

const ROYAL = new Set(['prince', 'princess', 'king', 'queen', 'mentor', 'spirit', 'noble', 'royal', 'guardian']);
const CITY = new Set(['witness', 'guard', 'mechanic', 'technician', 'host', 'guide', 'merchant', 'magician', 'optician', 'engineer', 'barista']);
const COUNTRY = new Set(['farmer', 'fisher', 'miner', 'child', 'elder', 'dreamer', 'villager', 'shepherd', 'herbalist', 'aeronaut']);

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function faceCategoryForRole(role, biome = '', zone = '') {
  const r = String(role || '').toLowerCase();
  if (r === 'cat') return null;
  if (ROYAL.has(r)) return 'royal';
  if (CITY.has(r)) return 'city';
  if (COUNTRY.has(r)) return 'country';
  if (biome === 'urban_coast' || biome === 'tropical_coast' || zone === 'city') return 'city';
  if (biome && biome !== 'sea') return 'country';
  return 'random';
}

function parseColor(value, fallback) {
  if (!value) return fallback;
  try {
    const c = new THREE.Color(value || fallback);
    return c.getHex();
  } catch (e) {
    return fallback;
  }
}

function mixHex(a, b, t) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  return ca.lerp(cb, t).getHex();
}

function loadFace(list, category, index) {
  const file = list[index];
  if (!file) return null;
  const key = category + ':' + index;
  if (faceTextures.has(key)) return faceTextures.get(key);
  if (typeof document === 'undefined') return null;
  if (!textureLoader) textureLoader = new THREE.TextureLoader();
  let tex = null;
  try {
    let resolveLoad = null;
    const promise = new Promise((resolve) => { resolveLoad = resolve; });
    tex = textureLoader.load(new URL(category + '/' + file, FACE_ROOT).href, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      try {
        const c = document.createElement('canvas');
        c.width = 24; c.height = 24;
        const g = c.getContext('2d');
        if (g) {
          g.drawImage(t.image, 0, 0, 24, 24);
          const data = g.getImageData(0, 0, 24, 24).data;
          const avg = (x0, y0, x1, y1) => {
            let r = 0, gg = 0, b = 0, n = 0;
            for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
              const i = (y * 24 + x) * 4; r += data[i]; gg += data[i + 1]; b += data[i + 2]; n++;
            }
            return n ? ((Math.round(r / n) << 16) | (Math.round(gg / n) << 8) | Math.round(b / n)) : null;
          };
          faceInfo.set(category + ':' + index, {
            skin: avg(4, 15, 20, 23) || avg(6, 10, 18, 20),
            hair: avg(5, 0, 19, 6)
          });
        }
      } catch (e) { /* noop */ }
      if (resolveLoad) resolveLoad(true);
    }, undefined, () => { if (resolveLoad) resolveLoad(false); });
    tex.userData.shared = true;
    faceLoadPromises.push(promise);
  } catch (e) { tex = null; }
  faceTextures.set(key, tex);
  return tex;
}

export function initNpcAppearance() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const res = await fetch(MANIFEST_URL.href, { cache: 'no-store' });
      if (!res.ok) throw new Error('sin manifest de caras');
      manifest = await res.json();
    } catch (e) {
      manifest = {};
    }
    const tasks = [];
    for (const [category, list] of Object.entries(manifest || {})) {
      if (!Array.isArray(list)) continue;
      for (let i = 0; i < list.length; i++) {
        const tex = loadFace(list, category, i);
        if (tex) tasks.push(tex);
      }
    }
    return manifest;
  })();
  return initPromise;
}

const PROCEDURAL_CACHE = new Map();
const EYES = [0x3a2a1a, 0x2a4a6a, 0x3a5a3a, 0x4a3520, 0x5a5a6a];
const CLOTHES = [0x2f4f7a, 0x8a3b3b, 0x3d6b4f, 0x6b5a8a, 0xb08a4a, 0x445566, 0xd8d0c0, 0x7a3f5c, 0x3a6b6b];

function hexStr(n) { return '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6); }
function shade(n, amt) {
  const col = new THREE.Color(n);
  const hsl = {};
  col.getHSL(hsl);
  col.setHSL(hsl.h, hsl.s, Math.max(0.02, Math.min(0.98, hsl.l + amt)));
  return col.getHex();
}

function ell(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = hexStr(fill); ctx.fill(); }
  if (stroke) { ctx.strokeStyle = hexStr(stroke); ctx.lineWidth = 2; ctx.stroke(); }
}

function makeProceduralFace(variant, category, role, skin, hair, shirt, eyeColor) {
  const rng = rngFrom(variant * 7919 + hashStr(category || 'random'));
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = hexStr(skin);
  ctx.fillRect(0, 0, 160, 160);
  // hombros / ropa
  ctx.fillStyle = hexStr(shirt);
  ctx.beginPath();
  ctx.moveTo(6, 160);
  ctx.quadraticCurveTo(26, 126, 64, 128);
  ctx.quadraticCurveTo(80, 142, 96, 128);
  ctx.quadraticCurveTo(134, 126, 154, 160);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(80, 80);
  ctx.scale(1.32, 1.32);
  ctx.translate(-80, -80);
  // cuello
  ctx.fillStyle = hexStr(shade(skin, -0.12));
  ctx.fillRect(68, 106, 24, 30);
  // orejas + cabeza
  ell(ctx, 34, 80, 9, 14, shade(skin, -0.04), shade(skin, -0.2));
  ell(ctx, 126, 80, 9, 14, shade(skin, -0.04), shade(skin, -0.2));
  const faceRng = rng();
  const rx = 44 + faceRng * 4;
  const ry = 55 + rng() * 4;
  ell(ctx, 80, 78, rx, ry, skin, shade(skin, -0.18));
  // sombra de mejillas
  ctx.fillStyle = 'rgba(120,50,40,0.10)';
  ell(ctx, 58, 92, 9, 6, null, null);
  ell(ctx, 102, 92, 9, 6, null, null);
  // peinado
  const style = Math.floor(rng() * 6);
  ctx.fillStyle = hexStr(hair);
  if (style === 0 || style === 4) {
    ctx.beginPath();
    ctx.ellipse(80, 44, 48, 28, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(32, 44, 6, 30);
    ctx.fillRect(122, 44, 6, 30);
  } else if (style === 1) {
    ctx.beginPath();
    ctx.ellipse(80, 40, 50, 30, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(32, 44);
    ctx.quadraticCurveTo(20, 90, 30, 116);
    ctx.lineTo(44, 96);
    ctx.closePath();
    ctx.fill();
  } else if (style === 2) {
    ctx.beginPath();
    ctx.ellipse(80, 44, 49, 26, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(26, 50, 14, 62);
    ctx.fillRect(120, 50, 14, 62);
    ctx.beginPath();
    ctx.ellipse(80, 22, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 3) {
    ctx.beginPath();
    ctx.ellipse(80, 46, 46, 22, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(80, 24, 15, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(30, 42, 100, 12);
    ctx.fillRect(30, 44, 8, 40);
    ctx.fillRect(122, 44, 8, 40);
  }
  // cejas
  ctx.strokeStyle = hexStr(shade(hair, -0.06));
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(58, 62); ctx.quadraticCurveTo(68, 58, 78, 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(82, 62); ctx.quadraticCurveTo(92, 58, 102, 62); ctx.stroke();
  // ojos
  for (const s of [-1, 1]) {
    const ex = 80 + s * 18;
    ell(ctx, ex, 74, 10, 7, 0xf7f2ea, shade(skin, -0.18));
    ell(ctx, ex, 74, 5.2, 5.2, eyeColor);
    ell(ctx, ex, 74, 2.4, 2.4, 0x111111);
    ell(ctx, ex - 1.4, 72.6, 1.2, 1.2, 0xffffff);
  }
  // nariz
  ctx.strokeStyle = hexStr(shade(skin, -0.24));
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(80, 74); ctx.quadraticCurveTo(75, 88, 80, 91); ctx.quadraticCurveTo(84, 92, 87, 89); ctx.stroke();
  // boca
  const smile = 0.5 + rng() * 0.5;
  ctx.strokeStyle = hexStr(shade(skin, -0.34));
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(66, 102); ctx.quadraticCurveTo(80, 102 + smile * 8, 94, 102); ctx.stroke();
  // barba / bigote
  const country = category === 'country';
  const oldRole = /elder|farmer|miner|fisher|guardian|mentor|spirit/.test(String(role || ''));
  if ((country && rng() < 0.55) || (oldRole && rng() < 0.7)) {
    ctx.fillStyle = hexStr(hair);
    ctx.beginPath();
    ctx.moveTo(52, 96);
    ctx.quadraticCurveTo(50, 128, 80, 138);
    ctx.quadraticCurveTo(110, 128, 108, 96);
    ctx.quadraticCurveTo(100, 116, 80, 118);
    ctx.quadraticCurveTo(60, 116, 52, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(68, 97, 24, 5);
  }
  // gafas
  if ((category === 'city' && rng() < 0.3) || (category === 'random' && rng() < 0.18)) {
    ctx.strokeStyle = 'rgba(30,30,30,0.85)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(52, 66, 26, 16);
    ctx.strokeRect(82, 66, 26, 16);
    ctx.beginPath(); ctx.moveTo(78, 72); ctx.lineTo(82, 72); ctx.stroke();
  }
  // sombrero rústico
  if (country && rng() < 0.28) {
    ctx.fillStyle = hexStr(shade(hair, -0.2));
    ell(ctx, 80, 34, 62, 10, shade(hair, -0.2), null);
    ctx.fillRect(52, 8, 56, 26);
  }
  // arrugas suaves
  if (oldRole) {
    ctx.strokeStyle = 'rgba(90,50,40,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(56, 50); ctx.quadraticCurveTo(64, 54, 72, 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(88, 52); ctx.quadraticCurveTo(96, 54, 104, 50); ctx.stroke();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.userData.shared = true;
  return tex;
}

function proceduralAppearance(seed, category, role) {
  const variant = seed % 48;
  const key = category + ':' + variant + ':' + (role || '');
  if (PROCEDURAL_CACHE.has(key)) return PROCEDURAL_CACHE.get(key);
  const rng = rngFrom(variant * 3571 + hashStr(category || 'random') + hashStr(String(role || '')));
  const skin = SKINS[Math.floor(rng() * SKINS.length)];
  const hair = HAIRS[Math.floor(rng() * HAIRS.length)];
  const shirt = CLOTHES[Math.floor(rng() * CLOTHES.length)];
  const eyeColor = EYES[Math.floor(rng() * EYES.length)];
  const texture = makeProceduralFace(variant, category, role, skin, hair, shirt, eyeColor);
  const entry = { texture, skin, hair, shirt };
  PROCEDURAL_CACHE.set(key, entry);
  return entry;
}
function makeSkinTexture(seed, category, colorHint, overrides = {}) {
  const rng = rngFrom(seed ^ hashStr(category || 'random'));
  const skin = overrides.skin != null ? overrides.skin : SKINS[Math.floor(rng() * SKINS.length)];
  const hair = overrides.hair != null ? overrides.hair : HAIRS[Math.floor(rng() * HAIRS.length)];
  let shirt = SHIRTS[Math.floor(rng() * SHIRTS.length)];
  const hint = parseColor(colorHint, null);
  if (hint != null) shirt = mixHex(shirt, hint, 0.55);
  const pants = PANTS[Math.floor(rng() * PANTS.length)];
  const key = [category, skin, hair, shirt, pants, seed % 23].join(':');
  if (skinCache.has(key)) return skinCache.get(key);
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#101418';
  ctx.fillRect(0, 0, 64, 64);
  const fillRect = (rect, color) => {
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
  };
  const head = SKIN_LAYOUT.head;
  for (const [face, rect] of Object.entries(head)) {
    if (face === 'top' || face === 'back') fillRect(rect, hair);
    else if (face === 'right' || face === 'left') fillRect(rect, mixHex(skin, hair, 0.28));
    else fillRect(rect, skin);
  }
  const body = SKIN_LAYOUT.body;
  for (const [face, rect] of Object.entries(body)) {
    if (face === 'bottom') fillRect(rect, pants);
    else if (face === 'top') fillRect(rect, mixHex(shirt, 0xffffff, 0.18));
    else fillRect(rect, shirt);
  }
  // cuello
  ctx.fillStyle = '#' + skin.toString(16).padStart(6, '0');
  ctx.fillRect(20, 16, 8, 4);
  // cinturon
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(20, 29, 8, 2);
  for (const part of ['armR', 'armL']) {
    for (const [face, rect] of Object.entries(SKIN_LAYOUT[part])) {
      if (face === 'top') fillRect(rect, mixHex(shirt, 0xffffff, 0.1));
      else if (face === 'bottom') fillRect(rect, skin);
      else fillRect(rect, shirt);
    }
  }
  for (const part of ['legR', 'legL']) {
    for (const [face, rect] of Object.entries(SKIN_LAYOUT[part])) {
      if (face === 'bottom') fillRect(rect, 0x2a2420);
      else fillRect(rect, pants);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.userData.shared = true;
  skinCache.set(key, tex);
  return tex;
}

export function createNpcHumanoid(opts = {}) {
  const category = opts.category === undefined ? 'random' : opts.category;
  if (!category) return null;
  const seedText = String(opts.seed || opts.name || opts.role || 'npc') + ':' + category;
  const seed = hashStr(seedText);
  const list = manifest && Array.isArray(manifest[category]) ? manifest[category] : [];
  const faceIndex = list.length ? seed % list.length : 0;
  let faceTexture = null;
  let overrides = {};
  let useProcedural = !list.length || category === 'country';
  if (!useProcedural) {
    const tex = loadFace(list, category, faceIndex);
    if (!tex || !tex.image || !tex.image.width) {
      useProcedural = true;
    } else {
      faceTexture = tex;
      const info = faceInfo.get(category + ':' + faceIndex);
      if (info) overrides = { skin: info.skin, hair: info.hair };
    }
  }
  if (useProcedural) {
    const proc = proceduralAppearance(seed, category, opts.role);
    faceTexture = proc.texture;
    overrides = { skin: proc.skin, hair: proc.hair };
  }
  const skinTexture = makeSkinTexture(seed, category, opts.color, overrides);
  const api = createCustomHumanoid(skinTexture, { faceTexture, faceSize: 0.6 });
  if (!api) return null;
  const size = 0.94 + ((seed >>> 8) % 100) / 100 * 0.12;
  api.group.scale.setScalar(size);
  api.faceCategory = category;
  api.faceIndex = faceIndex;
  return api;
}
