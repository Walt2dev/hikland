// trees.js - Sistema refactorizado de árboles 3D orgánicos, escultóricos y fotogénicos.
// Características: raíces acampanadas, troncos curvos con ramas secundarias, copas frondosas
// con sombreado de oclusión/luz solar en vertexColors, pinos escalonados en ramas radiadas,
// sauces llorones con cortinas colgantes, palmeras arqueadas con cocos y texturas botánicas 256px.
// Mantiene instanciado ultrarrápido (2 draw calls por especie por chunk) y LOD automático.

import * as THREE from 'three';

const TYPES = ['abedul', 'roble', 'sauce', 'pino', 'palmera', 'arce', 'cedro', 'sicomoro', 'picea', 'baobab', 'olmo', 'abeto'];
const CONIFERS = new Set(['pino', 'cedro', 'picea', 'abeto']);
const DECIDUOUS = new Set(['abedul', 'roble', 'sauce', 'arce', 'sicomoro', 'baobab', 'olmo']);
const BIOME_TYPES = {
  cold_plateau: ['pino', 'picea', 'abeto', 'cedro'],
  highland: ['pino', 'abeto', 'cedro', 'roble'],
  river_valley: ['roble', 'olmo', 'sauce', 'abedul', 'sicomoro'],
  countryside: ['roble', 'olmo', 'sauce', 'abedul', 'arce'],
  sacred: ['cedro', 'olmo', 'roble', 'arce'],
  desert: ['palmera', 'baobab'],
  wasteland: ['abedul', 'olmo'],
  urban_coast: ['olmo', 'roble', 'abedul', 'palmera', 'arce'],
  tropical_coast: ['palmera', 'baobab', 'sicomoro'],
  city: ['olmo', 'roble', 'abedul', 'palmera', 'arce'],
  village: ['olmo', 'roble', 'abedul', 'arce', 'sauce'],
  mountain: ['pino', 'picea', 'abeto', 'cedro'],
  coast: ['palmera', 'sicomoro'],
  rural: ['roble', 'olmo', 'sauce', 'abedul', 'arce'],
  default: ['roble', 'olmo', 'abedul']
};

const materials = new Map();
const templates = new Map();
let currentSeason = 'spring';
const targetColors = new Map();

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

// Paletas estacionales ricas y armoniosas con atardeceres iridiscentes
function leafColor(type, season) {
  if (type === 'cactus') return 0x4c9452;
  if (type === 'palmera') return season === 'winter' ? 0x6fa174 : 0x56a34c;
  if (CONIFERS.has(type)) {
    if (season === 'winter') return 0x769996;
    if (season === 'autumn') return 0x356444;
    if (season === 'spring') return 0x45804a;
    return 0x2d5e3a;
  }
  if (season === 'autumn') {
    if (type === 'arce') return 0xd96126;
    if (type === 'abedul') return 0xe0b238;
    if (type === 'sicomoro') return 0xc77428;
    return 0xc4822e;
  }
  if (season === 'spring') {
    if (type === 'arce') return 0x9cd966;
    if (type === 'abedul') return 0x8fd663;
    if (type === 'sauce') return 0x7dc768;
    return 0x6fbe56;
  }
  if (season === 'winter') return 0x96a49a;
  // summer: verde esmeralda luminoso
  if (type === 'sauce') return 0x5ca854;
  return 0x498f41;
}

const BARK_COLORS = {
  abedul: 0xe8e2d5, roble: 0x66482f, sauce: 0x594938, pino: 0x5c3e2b,
  palmera: 0x8d6c4b, arce: 0x72543a, cedro: 0x6b452d, sicomoro: 0x8e7f62,
  picea: 0x4c3a2b, baobab: 0x8e7b66, olmo: 0x68553f, abeto: 0x4b3b2c,
  cactus: 0x3f8245, dead: 0x5b4c3d
};

function makeBarkTexture(type) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const base = BARK_COLORS[type] || 0x66482f;
  const rng = rngFrom(hashSeed(type + ':bark2'));
  ctx.fillStyle = '#' + (base >>> 0).toString(16).padStart(6, '0').slice(-6);
  ctx.fillRect(0, 0, 128, 256);

  if (type === 'palmera') {
    // Anillos orgánicos característicos de tronco de palmera
    for (let y = 0; y < 256; y += 14) {
      ctx.fillStyle = 'rgba(48,32,18,0.34)';
      ctx.fillRect(0, y, 128, 4);
      ctx.fillStyle = 'rgba(210,185,145,0.18)';
      ctx.fillRect(0, y + 4, 128, 2);
    }
  } else {
    // Surcos verticales profundos y grietas naturales de corteza
    for (let i = 0; i < 110; i++) {
      const shade = 0.52 + rng() * 0.56;
      const col = new THREE.Color(base).multiplyScalar(shade);
      ctx.strokeStyle = '#' + col.getHexString();
      ctx.lineWidth = 1.2 + rng() * 2.8;
      const x = rng() * 128;
      const y = rng() * 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + (rng() - 0.5) * 9, y + 26,
        x + (rng() - 0.5) * 10, y + 54,
        x + (rng() - 0.5) * 7, y + 92
      );
      ctx.stroke();
    }
  }

  if (type === 'abedul') {
    // Lenticelas horizontales oscuras de abedul blanco
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = 'rgba(38,32,26,0.74)';
      ctx.fillRect(rng() * 114, rng() * 248, 8 + rng() * 22, 1.8 + rng() * 2.4);
    }
  } else if (type !== 'palmera' && type !== 'cactus') {
    // Sutil musgo verdoso en la base del tronco
    const moss = ctx.createLinearGradient(0, 200, 0, 256);
    moss.addColorStop(0, 'rgba(55,95,42,0)');
    moss.addColorStop(1, 'rgba(55,95,42,0.32)');
    ctx.fillStyle = moss;
    ctx.fillRect(0, 200, 128, 56);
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
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const rng = rngFrom(hashSeed(type + ':leaf2'));

  // Fondo neutro luminoso para multiplicar limpiamente por color estacional + vertexColors
  ctx.fillStyle = '#c4d4be';
  ctx.fillRect(0, 0, 256, 256);

  if (CONIFERS.has(type)) {
    // Agujas de pino/cedro en abanicos superpuestos
    for (let i = 0; i < 520; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const a = rng() * Math.PI * 2;
      const len = 7 + rng() * 11;
      const v = 138 + Math.floor(rng() * 112);
      ctx.strokeStyle = `rgba(${Math.max(0, v - 18)},${Math.min(255, v + 12)},${Math.max(0, v - 10)},0.78)`;
      ctx.lineWidth = 1.4 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
  } else if (type === 'palmera') {
    // Venas y foliolos paralelos de fronda tropical
    ctx.fillStyle = '#cfe0c2';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 7) {
      const v = 165 + Math.floor(rng() * 75);
      ctx.strokeStyle = `rgba(${v - 10},${Math.min(255, v + 15)},${v - 28},0.7)`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.lineTo(0, y + 18);
      ctx.moveTo(128, y);
      ctx.lineTo(256, y + 18);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,248,215,0.65)';
    ctx.fillRect(124, 0, 8, 256);
  } else if (type === 'cactus') {
    // Costillas verticales del saguaro
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = 'rgba(24,52,26,0.34)';
      ctx.fillRect(x, 0, 5, 256);
      ctx.fillStyle = 'rgba(220,245,210,0.22)';
      ctx.fillRect(x + 6, 0, 3, 256);
    }
  } else {
    // Ramilletes botánicos de hojas pintadas con luz y sombra interna
    for (let i = 0; i < 420; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const rx = 4 + rng() * 9;
      const ry = 2.5 + rng() * 5.5;
      const ang = rng() * Math.PI;
      const v = 130 + Math.floor(rng() * 124);
      ctx.fillStyle = `rgba(${Math.min(255, v + 4)},${Math.min(255, v + 14)},${Math.max(0, v - 18)},0.82)`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pequeños claros y sombras entre hojas para dar sensación frondosa
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = 'rgba(32,54,28,0.28)';
      ctx.beginPath();
      ctx.arc(rng() * 256, rng() * 256, 2 + rng() * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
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
  // vertexColors: true permite oclusión ambiental en base/interior y brillo solar en copas sin costo extra
  const barkMat = new THREE.MeshLambertMaterial({
    map: barkTex || null,
    color: barkTex ? 0xffffff : (BARK_COLORS[type] || 0x6b4a2f),
    vertexColors: true
  });
  const leafMat = new THREE.MeshLambertMaterial({
    map: leafTex || null,
    color: leafColor(type, currentSeason),
    vertexColors: true,
    side: type === 'palmera' || type === 'sauce' ? THREE.DoubleSide : THREE.FrontSide,
    transparent: false,
    opacity: 1
  });
  for (const m of [barkMat, leafMat]) m.userData.shared = true;
  const set = { bark: barkMat, leaf: leafMat };
  materials.set(type, set);
  return set;
}

function mergeParts(parts, shadeMode = 'leaf', yMin = 0, yMax = 8) {
  if (!parts.length) return null;
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const span = Math.max(0.5, yMax - yMin);

  for (const entry of parts) {
    const geo = entry.geo || entry;
    const tint = entry.tint || null;
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const py = p.getY(i);
      const pz = p.getZ(i);
      const nx = n ? n.getX(i) : 0;
      const ny = n ? n.getY(i) : 1;
      const nz = n ? n.getZ(i) : 0;
      positions.push(px, py, pz);
      normals.push(nx, ny, nz);
      uvs.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);

      // Sombreado pictórico de luz solar superior + oclusión interna/inferior
      const hNorm = Math.max(0, Math.min(1, (py - yMin) / span));
      let r = 1, gr = 1, b = 1;
      if (shadeMode === 'bark') {
        const ao = 0.62 + hNorm * 0.36;
        r = ao; gr = ao * 0.98; b = ao * 0.94;
      } else {
        const sunLift = Math.max(0, ny) * 0.24 + hNorm * 0.32;
        const innerAo = 0.56 + sunLift;
        r = Math.min(1.18, innerAo * (1.0 + hNorm * 0.06));
        gr = Math.min(1.18, innerAo * (1.0 + hNorm * 0.04));
        b = Math.min(1.12, innerAo * (0.94 - hNorm * 0.04));
      }
      if (tint) {
        r *= tint[0]; gr *= tint[1]; b *= tint[2];
      }
      colors.push(r, gr, b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  out.computeBoundingSphere();
  out.userData.shared = true;
  return out;
}

function addCylinder(parts, a, b, r1, r2, seg = 8, tint = null) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.01) return;
  const geo = new THREE.CylinderGeometry(r2, r1, len, seg, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  geo.applyMatrix4(m);
  parts.push(tint ? { geo, tint } : geo);
}

// Copa escultórica orgánica (vértices suavemente esculpidos para evitar esferas lisas artificiales)
function addOrganicCanopy(parts, pos, sx, sy, sz, seed, detail = 1, tint = null) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const w = 0.84 + 0.24 * Math.sin(x * 3.7 + seed) * Math.cos(z * 3.3 - seed * 0.7)
      + 0.12 * Math.sin(y * 4.5 + x * 2.1);
    // Aplana levemente la base y esponja la parte superior como nube vegetal
    const flatBottom = y < 0 ? 0.84 : 1.06;
    p.setXYZ(i, x * sx * w, y * sy * w * flatBottom, z * sz * w);
  }
  geo.translate(pos.x, pos.y, pos.z);
  geo.computeVertexNormals();
  parts.push(tint ? { geo, tint } : geo);
}

// Rama estrellada de conífera (silueta de abeto/pino real, no un cono liso)
function addConiferBoughTier(parts, x, y, z, radius, height, rng, low = false, tint = null) {
  const radSegs = low ? 7 : 12;
  const geo = new THREE.ConeGeometry(radius, height, radSegs, low ? 1 : 2, false);
  const p = geo.attributes.position;
  const lobes = low ? 5 : 6;
  const phase = rng() * Math.PI * 2;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.05) {
      const ang = Math.atan2(vz, vx);
      const flute = 0.80 + 0.26 * (0.5 + 0.5 * Math.cos(ang * lobes + phase));
      const droop = -0.18 * (r / Math.max(0.1, radius));
      p.setXYZ(i, vx * flute, vy + droop, vz * flute);
    }
  }
  geo.translate(x, y, z);
  geo.computeVertexNormals();
  parts.push(tint ? { geo, tint } : geo);
}

function buildBroadleaf(type, seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];

  const isBaobab = type === 'baobab';
  const isBirch = type === 'abedul';
  const isWillow = type === 'sauce';
  const height = isBaobab ? 4.4 : (isBirch ? 5.6 : (isWillow ? 4.6 : 4.9 + rng() * 1.3));
  const trunkR = isBaobab ? 1.05 : (isBirch ? 0.17 : 0.30 + rng() * 0.09);

  // Raíces acampanadas en la base para anclar el árbol visualmente al terreno
  if (!low) {
    const roots = isBaobab ? 5 : 4;
    for (let i = 0; i < roots; i++) {
      const a = (i / roots) * Math.PI * 2 + rng() * 0.5;
      const out = trunkR * (1.7 + rng() * 0.55);
      addCylinder(
        bark,
        new THREE.Vector3(Math.cos(a) * out, -0.08, Math.sin(a) * out),
        new THREE.Vector3(Math.cos(a) * trunkR * 0.35, 0.72, Math.sin(a) * trunkR * 0.35),
        trunkR * 0.36, trunkR * 0.2, 5
      );
    }
  }

  // Tronco curvo orgánico en 3 tramos
  const segs = low ? 2 : 3;
  const leanX = (rng() - 0.5) * 0.45;
  const leanZ = (rng() - 0.5) * 0.45;
  let prev = new THREE.Vector3(0, -0.05, 0);
  const spine = [prev];
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const curve = Math.sin(t * Math.PI * 0.85);
    const cur = new THREE.Vector3(leanX * curve, height * t, leanZ * curve);
    const rBot = trunkR * (1.28 - (i - 1) / segs * 0.46);
    const rTop = trunkR * (1.28 - t * 0.52);
    addCylinder(bark, prev, cur, rBot, rTop, low ? 5 : 8);
    prev = cur;
    spine.push(cur);
  }
  const top = prev;

  // Ramas primarias y bifurcaciones secundarias
  const branchCount = low ? 2 : (isBaobab ? 5 : 4 + Math.floor(rng() * 2));
  const branchTips = [];
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + rng() * 0.48;
    const len = (isBaobab ? 2.2 : 1.55) + rng() * 1.1;
    const startH = 0.64 + (i % 2) * 0.14;
    const start = new THREE.Vector3(top.x * startH, height * startH, top.z * startH);
    const end = new THREE.Vector3(
      start.x + Math.cos(a) * len,
      start.y + (isBaobab ? 0.85 : 1.1) + rng() * 0.85,
      start.z + Math.sin(a) * len
    );
    addCylinder(bark, start, end, trunkR * 0.42, trunkR * 0.16, low ? 4 : 6);
    branchTips.push({ pos: end, ang: a });
    // Sub-rama ligera para silueta natural
    if (!low) {
      const a2 = a + (rng() > 0.5 ? 0.55 : -0.55);
      const mid = start.clone().lerp(end, 0.58);
      const subEnd = new THREE.Vector3(
        mid.x + Math.cos(a2) * len * 0.58,
        mid.y + 0.65 + rng() * 0.45,
        mid.z + Math.sin(a2) * len * 0.58
      );
      addCylinder(bark, mid, subEnd, trunkR * 0.22, trunkR * 0.08, 4);
      branchTips.push({ pos: subEnd, ang: a2 });
    }
  }

  // Copa central + ramilletes en puntas de ramas con tonos ligeramente variados para riqueza fotográfica
  const crownY = height + (isBaobab ? 0.9 : 0.75);
  addOrganicCanopy(
    leaf,
    new THREE.Vector3(top.x, crownY + 0.45, top.z),
    isBaobab ? 2.4 : (isBirch ? 1.35 : 1.75),
    isBaobab ? 0.95 : (isBirch ? 1.45 : 1.25),
    isBaobab ? 2.4 : (isBirch ? 1.35 : 1.75),
    seed * 0.01,
    low ? 0 : 1,
    [1.06, 1.07, 1.0]
  );

  for (let i = 0; i < branchTips.length; i++) {
    const tip = branchTips[i];
    const warmShift = 0.94 + (i % 3) * 0.07;
    addOrganicCanopy(
      leaf,
      new THREE.Vector3(tip.pos.x, tip.pos.y + 0.28, tip.pos.z),
      (isBaobab ? 1.45 : 1.05) + rng() * 0.45,
      (isBaobab ? 0.65 : 0.85) + rng() * 0.35,
      (isBaobab ? 1.45 : 1.05) + rng() * 0.45,
      seed * 0.01 + i * 1.7,
      low ? 0 : 1,
      [warmShift, 0.98 + (i % 2) * 0.06, 0.95]
    );

    // Sauce llorón: cortinas colgantes de follaje desde las puntas
    if (isWillow && !low) {
      for (let d = 0; d < 2; d++) {
        const drape = new THREE.PlaneGeometry(0.65, 2.3 + rng() * 0.9, 1, 2);
        drape.rotateY(tip.ang + d * 1.1);
        drape.translate(
          tip.pos.x + Math.cos(tip.ang + d) * 0.35,
          tip.pos.y - 0.95,
          tip.pos.z + Math.sin(tip.ang + d) * 0.35
        );
        leaf.push({ geo: drape, tint: [0.94, 1.02, 0.92] });
      }
    }
  }

  return { bark, leaf, yMax: height + 3.2 };
}

function buildConifer(type, seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];
  const height = type === 'cedro' ? 7.2 : (type === 'picea' ? 6.0 : 6.4 + rng() * 1.2);
  const baseR = type === 'abeto' || type === 'picea' ? 1.95 : 2.35;

  // Tronco recto con ligero acampanado basal
  addCylinder(bark, new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, height * 0.88, 0), 0.34, 0.09, low ? 5 : 8);

  const layers = low ? 4 : 6;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const r = baseR * (1 - t * 0.76) + 0.24;
    const h = 1.95 - t * 0.55;
    const y = height * (0.24 + t * 0.68);
    const shade = 0.88 + t * 0.22;
    addConiferBoughTier(
      leaf,
      (rng() - 0.5) * 0.07, y, (rng() - 0.5) * 0.07,
      r, h, rng, low,
      [shade, shade * 1.03, shade * 0.98]
    );
  }
  return { bark, leaf, yMax: height + 1.2 };
}

function frondGeometry(length, width, segs = 6) {
  const pos = [];
  const uv = [];
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const z0 = t0 * length;
    const z1 = t1 * length;
    // Arco grácil hacia arriba y luego caída natural
    const y0 = length * (0.18 * Math.sin(t0 * Math.PI) - 0.26 * t0 * t0);
    const y1 = length * (0.18 * Math.sin(t1 * Math.PI) - 0.26 * t1 * t1);
    const w0 = width * (1 - t0 * 0.85) * (0.32 + 0.68 * Math.sin(Math.PI * Math.min(1, t0 * 1.15)));
    const w1 = width * (1 - t1 * 0.85) * (0.32 + 0.68 * Math.sin(Math.PI * Math.min(1, t1 * 1.15)));
    // Ligero pliegue en V para volumen 3D de la hoja de palma
    const v0 = -w0 * 0.18;
    const v1 = -w1 * 0.18;
    pos.push(
      -w0, y0 + v0, z0, 0, y0, z0, -w1, y1 + v1, z1,
      0, y0, z0, 0, y1, z1, -w1, y1 + v1, z1,
      0, y0, z0, w0, y0 + v0, z0, 0, y1, z1,
      w0, y0 + v0, z0, w1, y1 + v1, z1, 0, y1, z1
    );
    uv.push(
      0, t0, 0.5, t0, 0, t1,
      0.5, t0, 0.5, t1, 0, t1,
      0.5, t0, 1, t0, 0.5, t1,
      1, t0, 1, t1, 0.5, t1
    );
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
  const height = 5.4 + rng() * 1.5;
  const segs = low ? 4 : 7;
  let prev = new THREE.Vector3(0, -0.06, 0);
  const swayDir = rng() * Math.PI * 2;
  const swayAmp = 0.65 + rng() * 0.45;

  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const bend = Math.sin(t * 1.45) * swayAmp;
    const point = new THREE.Vector3(Math.cos(swayDir) * bend, height * t, Math.sin(swayDir) * bend);
    addCylinder(bark, prev, point, 0.32 * (1 - t * 0.46), 0.27 * (1 - t * 0.46), low ? 6 : 9);
    prev = point;
  }
  const crown = prev;

  // Racimo de cocos bajo la corona
  if (!low) {
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      const nut = new THREE.IcosahedronGeometry(0.16, 0);
      nut.translate(crown.x + Math.cos(ca) * 0.22, crown.y - 0.16, crown.z + Math.sin(ca) * 0.22);
      bark.push({ geo: nut, tint: [0.75, 0.62, 0.45] });
    }
  }

  // Dos pisos de frondas arqueadas (bajas abiertas + altas erguidas)
  const fronds = low ? 6 : 12;
  for (let i = 0; i < fronds; i++) {
    const upper = i >= fronds * 0.55;
    const a = (i / fronds) * Math.PI * 2 + rng() * 0.22;
    const len = (upper ? 2.1 : 2.8) + rng() * 0.7;
    const geo = frondGeometry(len, upper ? 0.38 : 0.46, low ? 3 : 6);
    geo.rotateX(upper ? -0.35 : 0.08);
    geo.rotateY(a);
    geo.translate(crown.x, crown.y + (upper ? 0.14 : 0.04), crown.z);
    leaf.push({ geo, tint: upper ? [1.08, 1.1, 0.98] : [0.92, 0.96, 0.9] });
  }
  return { bark, leaf, yMax: height + 1.5 };
}

function buildCactus(seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const leaf = [];
  const h = 2.6 + rng() * 1.5;
  addCylinder(leaf, new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, h, 0), 0.42, 0.35, low ? 7 : 10);
  const cap = new THREE.SphereGeometry(0.35, low ? 6 : 8, 5);
  cap.translate(0, h, 0);
  leaf.push(cap);
  const arms = 2 + Math.floor(rng() * 2);
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2 + rng() * 0.5;
    const y0 = h * (0.36 + rng() * 0.26);
    const out = 0.72 + rng() * 0.32;
    const elbow = new THREE.Vector3(Math.cos(a) * out, y0 + 0.08, Math.sin(a) * out);
    const tip = new THREE.Vector3(elbow.x, elbow.y + 0.75 + rng() * 0.65, elbow.z);
    addCylinder(leaf, new THREE.Vector3(0, y0, 0), elbow, 0.23, 0.21, low ? 5 : 7);
    addCylinder(leaf, elbow, tip, 0.21, 0.18, low ? 5 : 7);
    const tipCap = new THREE.SphereGeometry(0.18, 6, 4);
    tipCap.translate(tip.x, tip.y, tip.z);
    leaf.push(tipCap);
  }
  return { bark, leaf, yMax: h + 0.6 };
}

function buildDead(seed, detail = 1) {
  const low = detail < 1;
  const rng = rngFrom(seed);
  const bark = [];
  const h = 3.6 + rng() * 1.1;
  addCylinder(bark, new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.25, h, 0.1), 0.32, 0.11, low ? 5 : 7);
  const branches = low ? 2 : 5;
  for (let i = 0; i < branches; i++) {
    const a = rng() * Math.PI * 2;
    const start = new THREE.Vector3(0.1, 1.5 + rng() * 1.7, 0.05);
    const end = new THREE.Vector3(Math.cos(a) * (1.0 + rng() * 0.9), start.y + 0.7 + rng() * 0.9, Math.sin(a) * (1.0 + rng() * 0.9));
    addCylinder(bark, start, end, 0.12, 0.04, low ? 3 : 5);
  }
  return { bark, leaf: [], yMax: h + 0.8 };
}

function buildTemplate(type, variant, detail = 1) {
  const key = type + ':' + variant + ':' + detail;
  if (templates.has(key)) return templates.get(key);
  let parts;
  const seed = hashSeed(type + ':v2:' + variant);
  if (type === 'cactus') parts = buildCactus(seed, detail);
  else if (type === 'dead') parts = buildDead(seed, detail);
  else if (type === 'palmera') parts = buildPalm(seed, detail);
  else if (CONIFERS.has(type)) parts = buildConifer(type, seed, detail);
  else parts = buildBroadleaf(type, seed, detail);
  const set = materialFor(type);
  const yMax = parts.yMax || 7.5;
  const template = {
    bark: mergeParts(parts.bark, 'bark', 0, yMax),
    leaf: mergeParts(parts.leaf, 'leaf', yMax * 0.25, yMax),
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
    // Ligera variación natural de proporción ancho/alto para que ningún árbol se vea clonado
    const hHash = hashSeed(String(Math.round(it.x)) + ':' + String(Math.round(it.z)));
    const sy = scale * (0.90 + (hHash % 22) / 100);
    const sxz = scale * (0.92 + ((hHash >>> 5) % 18) / 100);
    s.set(sxz, sy, sxz);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    if (jitter) {
      const v = 0.86 + (hHash % 20) / 100;
      const warm = ((hHash >>> 9) % 10) / 100;
      tint.setRGB(Math.min(1.12, v + warm * 0.5), Math.min(1.12, v + warm * 0.2), v * 0.95);
      mesh.setColorAt(i, tint);
    }
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = !!cast;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  group.add(mesh);
  return mesh;
}

export function addTreesToChunk(world, group, items, season = 'spring') {
  if (!items || !items.length) return 0;
  if (season !== currentSeason) setTreeSeason(season);
  const buckets = new Map();
  for (const item of items) {
    if (!TYPES.includes(item.type) && item.type !== 'cactus' && item.type !== 'dead') continue;
    const key = item.type;
    if (!buckets.has(key)) buckets.set(key, { type: item.type, variant: 0, items: [] });
    buckets.get(key).items.push(item);
  }
  let count = 0;
  for (const bucket of buckets.values()) {
    const tpl = buildTemplate(bucket.type, bucket.variant, 1);
    const lowTpl = buildTemplate(bucket.type, bucket.variant, 0);
    count += bucket.items.length;
    const barkMesh = addInstancedShared(group, tpl.bark, tpl.materials.bark, bucket.items, true);
    const leafMesh = addInstancedShared(group, tpl.leaf, tpl.materials.leaf, bucket.items, false, true);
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
    for (const mesh of [barkMesh, leafMesh]) {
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
  }
}

export function updateTreeSeason(dt) {
  const k = 1 - Math.exp(-Math.max(0, dt) / 2.2);
  for (const type of TYPES) {
    if (!materials.has(type)) continue;
    const set = materials.get(type);
    const target = targetColors.get(type) || new THREE.Color(leafColor(type, currentSeason));
    set.leaf.color.lerp(target, k);
    const targetOpacity = currentSeason === 'winter' && DECIDUOUS.has(type) ? 0.14 : 1;
    set.leaf.opacity += (targetOpacity - set.leaf.opacity) * Math.min(1, k * 1.6);
    set.leaf.visible = set.leaf.opacity > 0.02;
    if (set.leaf.opacity > 0.98 && targetOpacity === 1) set.leaf.opacity = 1;
    const needAlpha = set.leaf.opacity < 0.99;
    if (set.leaf.transparent !== needAlpha) {
      set.leaf.transparent = needAlpha;
      set.leaf.needsUpdate = true;
    }
  }
}
