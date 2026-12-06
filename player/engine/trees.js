// trees.js - Arboles 3D procedurales con tipos por bioma y texturas recortadas.
import * as THREE from 'three';

const ROOT = new URL('../content/trees/', import.meta.url);
const TYPES = ['abedul', 'roble', 'sauce', 'pino', 'palmera', 'arce', 'cedro', 'sicomoro', 'picea', 'baobab', 'olmo', 'abeto'];
const CONIFERS = new Set(['pino', 'cedro', 'picea', 'abeto']);
const DECIDUOUS = new Set(['abedul', 'roble', 'sauce', 'arce', 'sicomoro', 'baobab', 'olmo']);
const BROADLEAF = new Set(['abedul', 'roble', 'sauce', 'arce', 'sicomoro', 'baobab', 'olmo']);
const BIOME_TYPES = {
  cold_plateau: ['pino', 'picea', 'abeto', 'cedro'],
  highland: ['pino', 'abeto', 'cedro', 'roble'],
  river_valley: ['roble', 'olmo', 'sauce', 'abedul', 'sicomoro'],
  countryside: ['roble', 'olmo', 'sauce', 'abedul', 'arce'],
  sacred: ['cedro', 'olmo', 'roble'],
  desert: ['palmera', 'baobab'],
  wasteland: ['abedul', 'olmo'],
  urban_coast: ['olmo', 'roble', 'abedul', 'palmera'],
  tropical_coast: ['palmera', 'baobab', 'sicomoro'],
  city: ['olmo', 'roble', 'abedul', 'palmera'],
  village: ['olmo', 'roble', 'abedul', 'arce'],
  mountain: ['pino', 'picea', 'abeto', 'cedro'],
  coast: ['palmera', 'sicomoro'],
  rural: ['roble', 'olmo', 'sauce', 'abedul'],
  default: ['roble', 'olmo', 'abedul']
};

const materials = new Map();
const textures = new Map();
const templates = new Map();
let currentSeason = 'spring';
const targetColors = new Map();
let loader = null;

function hashSeed(str) {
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

function loadTexture(file) {
  if (typeof window === 'undefined') return null;
  if (!loader) loader = new THREE.TextureLoader();
  if (textures.has(file)) return textures.get(file);
  let tex = null;
  try {
    tex = loader.load(new URL(file, ROOT).href, (t) => {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
    }, undefined, () => { tex.userData.failed = true; });
  } catch (e) { tex = null; }
  if (tex) tex.userData.shared = true;
  textures.set(file, tex);
  return tex;
}

function leafColor(type, season) {
  if (type === 'cactus') return 0x4f9f4f;
  if (type === 'palmera') return season === 'winter' ? 0x7aa878 : 0x5aa04a;
  if (CONIFERS.has(type)) {
    if (season === 'winter') return 0x6f8f86;
    if (season === 'autumn') return 0x355f3f;
    if (season === 'spring') return 0x4f7f45;
    return 0x2f5a35;
  }
  if (season === 'autumn') return type === 'arce' ? 0xb06a20 : 0xa8742a;
  if (season === 'spring') return 0x7fbf5a;
  if (season === 'winter') return 0x8f9a88;
  return 0x4f8f3f;
}

function cardColor(type, season) {
  if (season === 'autumn') return 0xffd6a0;
  if (season === 'winter') return 0xdde8ff;
  return 0xffffff;
}

const BARK_COLORS = {
  abedul: 0xe6e0d2, roble: 0x6a4a2e, sauce: 0x5a4a36, pino: 0x5a3f2e,
  palmera: 0x8a6a4a, arce: 0x7a5a3a, cedro: 0x6a4a32, sicomoro: 0x8a7a5a,
  picea: 0x4a3a2a, baobab: 0x8a7a68, olmo: 0x6a5a42, abeto: 0x4a3a2a,
  cactus: 0x3f7f3f, dead: 0x5a4a3a
};
const TREE_TINTS = {
  abedul: 0xdfe8d0, roble: 0xffffff, sauce: 0xf0f0d8, pino: 0xe8f2e0,
  palmera: 0xf0ffe0, arce: 0xffffff, cedro: 0xe0f0e0, sicomoro: 0xffffff,
  picea: 0xe0ece4, baobab: 0xf0f0d0, olmo: 0xffffff, abeto: 0xe4eee6,
  cactus: 0xffffff, dead: 0xffffff
};

function makeBarkTexture(type) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const base = BARK_COLORS[type] || 0x6a4a2e;
  const rng = rngFrom(hashSeed(type + ':bark'));
  ctx.fillStyle = '#' + (base >>> 0).toString(16).padStart(6, '0').slice(-6);
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 90; i++) {
    const shade = 0.55 + rng() * 0.55;
    const col = new THREE.Color(base).multiplyScalar(shade);
    ctx.strokeStyle = '#' + col.getHexString();
    ctx.lineWidth = 1 + rng() * 3;
    const x = rng() * 128;
    const y = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + (rng() - 0.5) * 8, y + 30, x + (rng() - 0.5) * 10, y + 60, x + (rng() - 0.5) * 6, y + 100);
    ctx.stroke();
  }
  if (type === 'roble' || type === 'olmo' || type === 'arce' || type === 'sauce') {
    for (let i = 0; i < 6; i++) {
      const x = 20 + rng() * 88;
      const y = 40 + rng() * 180;
      ctx.strokeStyle = 'rgba(30,18,10,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 3 + rng() * 4, 6 + rng() * 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (type === 'abedul') {
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = 'rgba(40,35,30,0.7)';
      const x = rng() * 120;
      const y = rng() * 246;
      ctx.fillRect(x, y, 6 + rng() * 14, 2 + rng() * 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = 4;
  tex.userData.shared = true;
  return tex;
}

function makeLeafTexture(type) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const rng = rngFrom(hashSeed(type + ':leaf'));
  ctx.fillStyle = '#d8e6d0';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 140; i++) {
    const v = 150 + Math.floor(rng() * 105);
    ctx.fillStyle = 'rgba(' + v + ',' + Math.min(255, v + 12) + ',' + Math.max(0, v - 20) + ',0.7)';
    ctx.beginPath();
    ctx.ellipse(rng() * 64, rng() * 64, 1 + rng() * 3, 1 + rng() * 2, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = 'rgba(40,70,35,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rng() * 64, rng() * 64);
    ctx.lineTo(rng() * 64, rng() * 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  tex.userData.shared = true;
  return tex;
}
function materialFor(type) {
  if (materials.has(type)) return materials.get(type);
  const barkTex = makeBarkTexture(type);
  const leafTex = makeLeafTexture(type);
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex || null,
    color: barkTex ? 0xffffff : (BARK_COLORS[type] || 0x6b4a2f),
    roughness: 0.92,
    metalness: 0
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex || null,
    color: leafColor(type, currentSeason),
    roughness: 0.86,
    metalness: 0,
    transparent: true,
    opacity: 1,
    flatShading: !leafTex
  });
  const cardMat = new THREE.MeshStandardMaterial({
    color: cardColor(type, currentSeason),
    roughness: 0.9,
    transparent: true,
    opacity: 0,
    visible: false,
    alphaTest: 0.35,
    side: THREE.DoubleSide
  });
  for (const m of [barkMat, leafMat, cardMat]) m.userData.shared = true;
  const set = { bark: barkMat, leaf: leafMat, card: cardMat };
  materials.set(type, set);
  return set;
}

function mergeParts(parts) {
  if (!parts.length) return null;
  const positions = [];
  const normals = [];
  const uvs = [];
  for (const geo of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0);
      uvs.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.computeBoundingSphere();
  out.userData.shared = true;
  return out;
}

function addCylinder(parts, a, b, r1, r2, seg = 10) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.01) return;
  const geo = new THREE.CylinderGeometry(r2, r1, len, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  geo.applyMatrix4(m);
  parts.push(geo);
}

function addBlob(parts, pos, sx, sy, sz, detail = 0) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  geo.scale(sx, sy, sz);
  geo.translate(pos.x, pos.y, pos.z);
  parts.push(geo);
}

function addCard(parts, x, y, z, w, h, ry, rx = 0) {
  const geo = new THREE.PlaneGeometry(w, h, 1, 1);
  if (rx) geo.rotateX(rx);
  geo.rotateY(ry);
  geo.translate(x, y, z);
  parts.push(geo);
}

function buildBroadleaf(type, seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];
  const card = [];
  const height = type === 'baobab' ? 4.2 : (type === 'abedul' ? 5.2 : 4.6 + rng() * 1.4);
  const trunkR = type === 'baobab' ? 1.1 : (type === 'abedul' ? 0.17 : 0.3 + rng() * 0.1);
  const lean = (rng() - 0.5) * 0.3;
  const top = new THREE.Vector3(lean, height, (rng() - 0.5) * 0.3);
  addCylinder(bark, new THREE.Vector3(0, 0, 0), top, trunkR * 1.25, trunkR * 0.72, low ? 6 : 10);
  const ends = [];
  const branches = low ? 1 : (type === 'baobab' ? 3 : 3 + Math.floor(rng() * 3));
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + rng() * 0.5;
    const len = 1.3 + rng() * 1.6;
    const start = new THREE.Vector3(top.x * 0.8, height * (0.62 + rng() * 0.2), top.z * 0.8);
    const end = new THREE.Vector3(
      start.x + Math.cos(a) * len * (type === 'baobab' ? 1.2 : 0.8),
      start.y + 0.8 + rng() * 1.1,
      start.z + Math.sin(a) * len * (type === 'baobab' ? 1.2 : 0.8)
    );
    addCylinder(bark, start, end, trunkR * 0.42, trunkR * 0.16, low ? 3 : 5);
    ends.push(end);
  }
  const crownY = height + 0.8;
  const spread = type === 'baobab' ? 2.2 : 1.5 + rng() * 0.7;
  const blobs = low ? 2 : (type === 'sauce' ? 4 : 4 + Math.floor(rng() * 3));
  for (let i = 0; i < blobs; i++) {
    const a = rng() * Math.PI * 2;
    const r = spread * Math.sqrt(rng());
    const bx = top.x + Math.cos(a) * r;
    const bz = top.z + Math.sin(a) * r;
    const by = crownY + (rng() - 0.5) * 1.2;
    addBlob(leaf, new THREE.Vector3(bx, by, bz), 1.1 + rng() * 0.8, 0.8 + rng() * 0.65, 1.1 + rng() * 0.8, low ? 0 : 1);
  }
  if (!low && ends.length) {
    for (const e of ends) addBlob(leaf, new THREE.Vector3(e.x, e.y + 0.3, e.z), 0.8 + rng() * 0.5, 0.7 + rng() * 0.4, 0.8 + rng() * 0.5, 1);
  }
  return { bark, leaf, card };
}

function buildConifer(type, seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];
  const card = [];
  const height = type === 'cedro' ? 6.6 : (type === 'picea' ? 5.4 : 5.8 + rng() * 1.2);
  addCylinder(bark, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, height * 0.9, 0), 0.26, 0.1, low ? 4 : 6);
  const layers = low ? 3 : 5 + Math.floor(rng() * 2);
  const baseR = type === 'abeto' || type === 'picea' ? 1.7 : 2.1;
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const r = baseR * (1 - t * 0.78) + 0.2;
    const h = 1.7 - t * 0.5;
    const y = height * (0.22 + t * 0.7);
    const geo = new THREE.ConeGeometry(r, h, low ? 6 : 10);
    geo.translate((rng() - 0.5) * 0.08, y, (rng() - 0.5) * 0.08);
    leaf.push(geo);
    // ramas laterales visibles
    if (!low && i < layers - 1) {
      for (const s of [-1, 1]) {
        addCylinder(bark, new THREE.Vector3(0, y - h * 0.2, 0),
          new THREE.Vector3(s * r * 0.55, y - 0.1, (rng() - 0.5) * 0.3), 0.07, 0.03, 4);
      }
    }
  }
  return { bark, leaf, card };
}

function frondGeometry(length, width, segs = 7) {
  const pos = [];
  const norm = [];
  const uv = [];
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const z0 = t0 * length;
    const z1 = t1 * length;
    const y0 = -length * 0.22 * t0 * t0;
    const y1 = -length * 0.22 * t1 * t1;
    const w0 = width * (1 - t0) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t0 * 1.2)));
    const w1 = width * (1 - t1) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t1 * 1.2)));
    pos.push(-w0, y0, z0, w0, y0, z0, -w1, y1, z1, w0, y0, z0, w1, y1, z1, -w1, y1, z1);
    for (let k = 0; k < 6; k++) norm.push(0, 1, 0);
    uv.push(0, t0, 1, t0, 0, t1, 1, t0, 1, t1, 0, t1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildPalm(seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];
  const card = [];
  const height = 4.8 + rng() * 1.2;
  const segs = low ? 3 : 6;
  let prev = new THREE.Vector3(0, 0, 0);
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const point = new THREE.Vector3(Math.sin(t * 1.3) * 0.55, height * t, Math.sin(t * 0.8) * 0.25);
    addCylinder(bark, prev, point, 0.28 * (1 - t * 0.45), 0.24 * (1 - t * 0.45), low ? 6 : 10);
    prev = point;
  }
  const crown = prev.clone();
  const fronds = low ? 5 : 10;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rng() * 0.18;
    const len = 2.3 + rng() * 0.9;
    const geo = frondGeometry(len, 0.42 + rng() * 0.16, low ? 2 : 5);
    geo.rotateY(a);
    geo.translate(crown.x, crown.y + 0.05, crown.z);
    leaf.push(geo);
  }
  if (!low) addBlob(leaf, new THREE.Vector3(crown.x, crown.y + 0.15, crown.z), 0.55, 0.32, 0.55, 1);
  return { bark, leaf, card };
}

function buildCactus(seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];
  const card = [];
  const h = 2.4 + rng() * 1.4;
  addCylinder(leaf, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h, 0), 0.42, 0.34, low ? 6 : 10);
  const arms = 1 + Math.floor(rng() * 2);
  for (let i = 0; i < arms; i++) {
    const side = i % 2 ? 1 : -1;
    const y0 = h * (0.4 + rng() * 0.25);
    const out = 0.75 + rng() * 0.35;
    addCylinder(leaf, new THREE.Vector3(0, y0, 0), new THREE.Vector3(side * out, y0, 0), 0.24, 0.22, low ? 4 : 6);
    addCylinder(leaf, new THREE.Vector3(side * out, y0, 0), new THREE.Vector3(side * out, y0 + 0.7 + rng() * 0.5, 0), 0.22, 0.18, low ? 4 : 6);
  }
  return { bark, leaf, card };
}

function buildDead(seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  addCylinder(bark, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3.5 + rng(), 0), 0.3, 0.12, low ? 4 : 6);
  const branches = low ? 2 : 5;
  for (let i = 0; i < branches; i++) {
    const a = rng() * Math.PI * 2;
    const start = new THREE.Vector3(0, 1.6 + rng() * 1.6, 0);
    const end = new THREE.Vector3(Math.cos(a) * (1 + rng()), start.y + 0.7 + rng() * 0.8, Math.sin(a) * (1 + rng()));
    addCylinder(bark, start, end, 0.12, 0.04, low ? 3 : 4);
  }
  return { bark, leaf: [], card: [] };
}

function buildTemplate(type, variant, detail = 1) {
  const key = type + ':' + variant + ':' + detail;
  if (templates.has(key)) return templates.get(key);
  let parts;
  const seed = hashSeed(type + ':' + variant);
  if (type === 'cactus') parts = buildCactus(seed, detail);
  else if (type === 'dead') parts = buildDead(seed, detail);
  else if (type === 'palmera') parts = buildPalm(seed, detail);
  else if (CONIFERS.has(type)) parts = buildConifer(type, seed, detail);
  else parts = buildBroadleaf(type, seed, detail);
  const set = materialFor(type);
  const template = {
    bark: mergeParts(parts.bark),
    leaf: mergeParts(parts.leaf),
    card: mergeParts(parts.card),
    materials: set,
    type
  };
  templates.set(key, template);
  return template;
}

export function pickTreeType(biome, kind, seedValue = 0) {
  if (kind === 'cactus') return 'cactus';
  if (kind === 'dead') return 'dead';
  if (kind === 'palm') return 'palmera';
  if (kind === 'pine') return ['pino', 'picea', 'abeto', 'cedro'][seedValue % 4];
  const list = BIOME_TYPES[biome] || BIOME_TYPES.default;
  return list[seedValue % list.length];
}

function addInstancedShared(group, geometry, material, items, cast, jitter = false) {
  if (!geometry || !items.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const tint = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  items.forEach((it, i) => {
    p.set(it.x, it.y, it.z);
    q.setFromAxisAngle(up, it.rot || 0);
    const scale = it.scale || 1;
    s.set(scale, scale, scale);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    if (jitter) {
      const v = 0.84 + (hashSeed(String(it.x) + ':' + String(it.z)) % 16) / 100;
      tint.setRGB(v, v, v * 0.98);
      mesh.setColorAt(i, tint);
    }
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = !!cast;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  group.add(mesh);
  return mesh;
}

export function addTreesToChunk(world, group, items, season = 'spring') {
  if (!items || !items.length) return 0;
  if (season !== currentSeason) setTreeSeason(season);
  const buckets = new Map();
  for (const item of items) {
    if (!TYPES.includes(item.type) && item.type !== 'cactus' && item.type !== 'dead') continue;
    const variant = item.variant != null ? item.variant : (hashSeed(item.x + ':' + item.z) % 2);
    const key = item.type + ':' + variant;
    if (!buckets.has(key)) buckets.set(key, { type: item.type, variant, items: [] });
    buckets.get(key).items.push(item);
  }
  let count = 0;
  for (const bucket of buckets.values()) {
    const tpl = buildTemplate(bucket.type, bucket.variant, 1);
    const lowTpl = buildTemplate(bucket.type, bucket.variant, 0);
    count += bucket.items.length;
    const barkMesh = addInstancedShared(group, tpl.bark, tpl.materials.bark, bucket.items, true);
    const leafMesh = addInstancedShared(group, tpl.leaf, tpl.materials.leaf, bucket.items, false, true);
    const cardMesh = addInstancedShared(group, tpl.card, tpl.materials.card, bucket.items, false);
    const lodList = group.userData.treeLOD || (group.userData.treeLOD = []);
    const registerLod = (mesh, high, low, isBark) => {
      if (!mesh) return;
      mesh.userData.treeLodHigh = high;
      mesh.userData.treeLodLow = low;
      mesh.userData.treeIsBark = !!isBark;
      lodList.push(mesh);
    };
    registerLod(barkMesh, tpl.bark, lowTpl.bark, true);
    registerLod(leafMesh, tpl.leaf, lowTpl.leaf, false);
    for (const mesh of [barkMesh, leafMesh, cardMesh]) {
      if (mesh) mesh.userData.treeType = bucket.type;
    }
  }
  return count;
}

export function updateTreeLOD(chunks, focus, distance = 150, chunkSize = 64) {
  if (!chunks || !focus) return;
  const foci = Array.isArray(focus) ? focus : [focus];
  const near2 = Math.max(1, distance) * Math.max(1, distance);
  for (const chunk of chunks.values()) {
    const entries = chunk && chunk.group && chunk.group.userData.treeLOD;
    if (!entries || !entries.length) continue;
    const cx = chunk.cx * chunkSize + chunkSize / 2;
    const cz = chunk.cz * chunkSize + chunkSize / 2;
    let far = true;
    for (const f of foci) {
      if (!f) continue;
      const dx = cx - f.x;
      const dz = cz - f.z;
      if (dx * dx + dz * dz <= near2) {
        far = false;
        break;
      }
    }
    for (const mesh of entries) {
      if (mesh.userData.treeFar === far) continue;
      mesh.userData.treeFar = far;
      const geo = far ? mesh.userData.treeLodLow : mesh.userData.treeLodHigh;
      if (geo && mesh.geometry !== geo) {
        mesh.geometry = geo;
        if (typeof mesh.computeBoundingSphere === 'function') mesh.computeBoundingSphere();
      }
      if (mesh.userData.treeIsBark) mesh.castShadow = !far;
    }
  }
}

export function setTreeSeason(seasonKey) {
  if (!seasonKey) return;
  currentSeason = seasonKey;
  for (const type of TYPES) {
    targetColors.set(type, new THREE.Color(leafColor(type, seasonKey)));
    if (materials.has(type)) {
      const set = materials.get(type);
      set.card.color.setHex(cardColor(type, seasonKey));
    }
  }
}

export function updateTreeSeason(dt) {
  const k = 1 - Math.exp(-Math.max(0, dt) / 2.2);
  for (const type of TYPES) {
    if (!materials.has(type)) continue;
    const set = materials.get(type);
    const target = targetColors.get(type) || new THREE.Color(leafColor(type, currentSeason));
    set.leaf.color.lerp(target, k);
    const targetOpacity = currentSeason === 'winter' && DECIDUOUS.has(type) ? 0 : 1;
    set.leaf.opacity += (targetOpacity - set.leaf.opacity) * Math.min(1, k * 1.6);
    set.leaf.visible = set.leaf.opacity > 0.02;
    if (set.leaf.opacity < 0.02 && targetOpacity === 0) set.leaf.opacity = 0;
    if (set.leaf.opacity > 0.98 && targetOpacity === 1) set.leaf.opacity = 1;
  }
}
