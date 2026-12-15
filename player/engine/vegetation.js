// vegetation.js - Sistema de vegetación instanciada por bioma (hierbas, helechos,
// arbustos frondosos, flores silvestres multipétalo, agaves y frondas tropicales).
// Reemplaza por completo las antiguas flores de "cilindro + cono" usando geometrías
// orgánicas compartidas, colores por vértice, 0 transparencia y culling por distancia.

import * as THREE from 'three';

const templates = new Map();
let sharedFoliageMat = null;
let sharedFlowerMat = null;
let sharedDryMat = null;

function pushTri(pos, col, a, b, c, ca, cb, cc) {
  pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
}

function finalizeGeo(pos, col) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  geo.userData.shared = true;
  return geo;
}

// Hoja / brizna curvada en 2 segmentos con degradado de color de raíz a punta
function addCurvedBlade(pos, col, angle, baseOffset, width, height, lean, rootC, midC, tipC) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const rx = -sa;
  const rz = ca;
  const bx = ca * baseOffset;
  const bz = sa * baseOffset;

  const w0 = width * 0.5;
  const w1 = width * 0.34;
  const mDist = lean * 0.38;
  const tDist = lean;
  const yMid = height * 0.54;
  const yTip = height;

  const p0L = [bx - rx * w0, 0, bz - rz * w0];
  const p0R = [bx + rx * w0, 0, bz + rz * w0];
  const p1L = [bx + ca * mDist - rx * w1, yMid, bz + sa * mDist - rz * w1];
  const p1R = [bx + ca * mDist + rx * w1, yMid, bz + sa * mDist + rz * w1];
  const p2 = [bx + ca * tDist, yTip, bz + sa * tDist];

  pushTri(pos, col, p0L, p0R, p1R, rootC, rootC, midC);
  pushTri(pos, col, p0L, p1R, p1L, rootC, midC, midC);
  pushTri(pos, col, p1L, p1R, p2, midC, midC, tipC);
}

// 1. Mata de pasto en fibras delgadas tipo listones verdes (12 listones largos y flexibles)
function buildGrassClumpGeo() {
  const pos = [];
  const col = [];
  const rootC = [0.16, 0.38, 0.13];
  const midC = [0.34, 0.66, 0.21];
  const tipC = [0.62, 0.88, 0.32];
  const blades = 12;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + (i % 3) * 0.19;
    const h = 0.50 + (i % 4) * 0.13;
    const w = 0.036 + (i % 3) * 0.011; // fibras finas como listones verdes
    const lean = 0.18 + (i % 4) * 0.095;
    const off = 0.04 + (i % 3) * 0.11;
    addCurvedBlade(pos, col, a, off, w, h, lean, rootC, midC, tipC);
  }
  return finalizeGeo(pos, col);
}

// 2. Helecho / roseta de frondas (6 frondas anchas y arqueadas)
function buildFernGeo() {
  const pos = [];
  const col = [];
  const rootC = [0.16, 0.36, 0.15];
  const midC = [0.28, 0.58, 0.24];
  const tipC = [0.48, 0.78, 0.34];
  const fronds = 6;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.18;
    const h = 0.46 + (i % 2) * 0.12;
    const lean = 0.62 + (i % 2) * 0.14;
    addCurvedBlade(pos, col, a, 0.05, 0.24, h, lean, rootC, midC, tipC);
  }
  // Brote central más erguido
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    addCurvedBlade(pos, col, a, 0.02, 0.14, 0.42, 0.22, rootC, midC, tipC);
  }
  return finalizeGeo(pos, col);
}

// 3. Arbusto frondoso low-poly esculpido (múltiples lóbulos orgánicos + base sombreada)
function buildShrubGeo() {
  const pos = [];
  const col = [];
  const lobes = [
    { x: 0, y: 0.42, z: 0, sx: 0.62, sy: 0.48, sz: 0.62, shade: 1.0 },
    { x: 0.44, y: 0.32, z: 0.22, sx: 0.46, sy: 0.36, sz: 0.44, shade: 0.92 },
    { x: -0.42, y: 0.34, z: -0.18, sx: 0.48, sy: 0.38, sz: 0.46, shade: 0.96 },
    { x: -0.14, y: 0.30, z: 0.44, sx: 0.42, sy: 0.34, sz: 0.40, shade: 0.88 },
    { x: 0.22, y: 0.58, z: -0.18, sx: 0.38, sy: 0.32, sz: 0.38, shade: 1.08 }
  ];
  const baseGeo = new THREE.IcosahedronGeometry(1, 0);
  const nonIdx = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo;
  const pAttr = nonIdx.attributes.position;

  for (const lb of lobes) {
    for (let i = 0; i < pAttr.count; i += 3) {
      const verts = [];
      const cols = [];
      for (let k = 0; k < 3; k++) {
        const vx = pAttr.getX(i + k) * lb.sx + lb.x;
        const vy = Math.max(0.02, pAttr.getY(i + k) * lb.sy + lb.y);
        const vz = pAttr.getZ(i + k) * lb.sz + lb.z;
        verts.push([vx, vy, vz]);
        const hNorm = Math.max(0, Math.min(1, vy / 0.88));
        const r = (0.20 + hNorm * 0.26) * lb.shade;
        const g = (0.42 + hNorm * 0.36) * lb.shade;
        const b = (0.16 + hNorm * 0.16) * lb.shade;
        cols.push([Math.min(1, r), Math.min(1, g), Math.min(1, b)]);
      }
      pushTri(pos, col, verts[0], verts[1], verts[2], cols[0], cols[1], cols[2]);
    }
  }
  if (nonIdx !== baseGeo) nonIdx.dispose();
  baseGeo.dispose();
  return finalizeGeo(pos, col);
}

// 4. Ramillete real de flores silvestres (hojas basales + 3 tallos + flores abiertas de 5 pétalos)
function buildWildflowerClusterGeo() {
  const pos = [];
  const col = [];
  const leafDark = [0.22, 0.46, 0.18];
  const leafBright = [0.36, 0.64, 0.24];
  const petalWhite = [0.98, 0.98, 0.98]; // se tiñe con instanceColor para variedad viva
  const centerGold = [1.0, 0.86, 0.35];

  // Hojas basales
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    addCurvedBlade(pos, col, a, 0.04, 0.11, 0.26, 0.28, leafDark, leafBright, leafBright);
  }

  // 3 tallos florales abiertos con 5 pétalos cada uno
  const stems = [
    { x: 0, z: 0, h: 0.52, r: 0.16 },
    { x: 0.20, z: 0.12, h: 0.42, r: 0.13 },
    { x: -0.18, z: 0.14, h: 0.45, r: 0.14 }
  ];

  for (const st of stems) {
    // Tallo delgado de 2 caras cruzadas
    const sw = 0.022;
    pushTri(pos, col, [st.x - sw, 0, st.z], [st.x + sw, 0, st.z], [st.x, st.h, st.z], leafDark, leafDark, leafBright);
    pushTri(pos, col, [st.x, 0, st.z - sw], [st.x, 0, st.z + sw], [st.x, st.h, st.z], leafDark, leafDark, leafBright);

    // 5 pétalos desplegados en corola abierta
    const petals = 5;
    for (let p = 0; p < petals; p++) {
      const a0 = (p / petals) * Math.PI * 2;
      const a1 = a0 + 0.52;
      const aM = a0 + 0.26;
      const cx = st.x;
      const cz = st.z;
      const cy = st.h;
      const pCenter = [cx, cy + 0.015, cz];
      const pL = [cx + Math.cos(a0) * st.r * 0.72, cy + 0.055, cz + Math.sin(a0) * st.r * 0.72];
      const pR = [cx + Math.cos(a1) * st.r * 0.72, cy + 0.055, cz + Math.sin(a1) * st.r * 0.72];
      const pTip = [cx + Math.cos(aM) * st.r * 1.15, cy + 0.03, cz + Math.sin(aM) * st.r * 1.15];
      pushTri(pos, col, pCenter, pL, pTip, centerGold, petalWhite, petalWhite);
      pushTri(pos, col, pCenter, pTip, pR, centerGold, petalWhite, petalWhite);
    }
  }
  return finalizeGeo(pos, col);
}

// 5. Agave del desierto / suculenta (roseta de pencas rígidas azul-verdoso)
function buildAgaveGeo() {
  const pos = [];
  const col = [];
  const rootC = [0.22, 0.42, 0.36];
  const midC = [0.36, 0.62, 0.52];
  const tipC = [0.64, 0.76, 0.58];
  const rings = [
    { count: 6, h: 0.44, lean: 0.68, w: 0.22, off: 0.08 },
    { count: 5, h: 0.66, lean: 0.36, w: 0.17, off: 0.04 }
  ];
  for (const r of rings) {
    for (let i = 0; i < r.count; i++) {
      const a = (i / r.count) * Math.PI * 2 + r.h;
      addCurvedBlade(pos, col, a, r.off, r.w, r.h, r.lean, rootC, midC, tipC);
    }
  }
  return finalizeGeo(pos, col);
}

// 6. Fronda tropical ancha (hojas estilo ave del paraíso / palma enana)
function buildTropicalPlantGeo() {
  const pos = [];
  const col = [];
  const rootC = [0.12, 0.38, 0.16];
  const midC = [0.24, 0.66, 0.26];
  const tipC = [0.46, 0.84, 0.34];
  const count = 5;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2;
    addCurvedBlade(pos, col, a, 0.06, 0.36, 0.78 + (i % 2) * 0.2, 0.72, rootC, midC, tipC);
  }
  return finalizeGeo(pos, col);
}

function getTemplate(kind) {
  if (templates.has(kind)) return templates.get(kind);
  let geo;
  if (kind === 'fern') geo = buildFernGeo();
  else if (kind === 'shrub') geo = buildShrubGeo();
  else if (kind === 'flower') geo = buildWildflowerClusterGeo();
  else if (kind === 'agave') geo = buildAgaveGeo();
  else if (kind === 'tropical') geo = buildTropicalPlantGeo();
  else geo = buildGrassClumpGeo();
  templates.set(kind, geo);
  return geo;
}

function getMaterials() {
  if (!sharedFoliageMat) {
    sharedFoliageMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide
    });
    sharedFoliageMat.userData.shared = true;
    sharedFoliageMat.userData.outlineParameters = { alpha: 0 };
  }
  if (!sharedFlowerMat) {
    sharedFlowerMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide
    });
    sharedFlowerMat.userData.shared = true;
    sharedFlowerMat.userData.outlineParameters = { alpha: 0 };
  }
  if (!sharedDryMat) {
    sharedDryMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide
    });
    sharedDryMat.userData.shared = true;
    sharedDryMat.userData.outlineParameters = { alpha: 0 };
  }
  return { foliage: sharedFoliageMat, flower: sharedFlowerMat, dry: sharedDryMat };
}

export function setVegetationSeason(seasonKey) {
  const mats = getMaterials();
  if (seasonKey === 'autumn') {
    mats.foliage.color.setHex(0xdcb46c);
    mats.flower.color.setHex(0xffe0a8);
  } else if (seasonKey === 'winter') {
    mats.foliage.color.setHex(0x9fb8b6);
    mats.flower.color.setHex(0xd6e6ff);
  } else if (seasonKey === 'summer') {
    mats.foliage.color.setHex(0xf2ffd8);
    mats.flower.color.setHex(0xffffff);
  } else {
    mats.foliage.color.setHex(0xffffff);
    mats.flower.color.setHex(0xffffff);
  }
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _col = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

function buildInstancedLayer(group, geo, mat, items, lodGroup, cullMult = 1.0, tag = null) {
  if (!items.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _pos.set(it.x, it.y, it.z);
    _quat.setFromAxisAngle(_up, it.ry || 0);
    _scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
    _mat4.compose(_pos, _quat, _scale);
    mesh.setMatrixAt(i, _mat4);
    if (it.color != null) {
      _col.set(it.color);
      mesh.setColorAt(i, _col);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  if (tag) mesh.userData[tag] = { count: items.length, baseCount: items.length };
  group.add(mesh);
  lodGroup.push({ mesh, cullMult });
  return mesh;
}

const FLOWER_PALETTES = {
  countryside: [0xff6b8b, 0xffd166, 0xfff8e7, 0xb589ff, 0x6ecbff],
  river_valley: [0xffd166, 0xff8c66, 0xffffff, 0x7fd8ff, 0xf27cb8],
  tropical_coast: [0xff5a7a, 0xffb703, 0xff70a6, 0xfff3b0],
  highland: [0xc89bff, 0x82cfff, 0xf7f2ff, 0xffd166],
  cold_plateau: [0xaed9ff, 0xe8f4ff, 0xc9b6ff],
  sacred: [0xffb4a2, 0xffd166, 0xfff1d6, 0xb8f2e6],
  urban_coast: [0xff8fab, 0xffd166, 0x90e0ef, 0xffffff],
  desert: [0xffb703, 0xfb8500, 0xffe66d],
  wasteland: [0xd4a373, 0xe9c46a]
};

// Construye la capa completa de vegetación viva para un chunk con densidad controlada
export function buildChunkVegetation({
  group,
  terrain,
  colliders = [],
  centerX,
  centerZ,
  chunkSize = 64,
  biome = 'countryside',
  isSettlement = false,
  density = 0.8,
  rng
}) {
  const half = chunkSize * 0.47;
  const mats = getMaterials();
  const lodGroup = group.userData.vegLOD || (group.userData.vegLOD = []);
  const roadBlocked = (x, z) => {
    if (terrain.roadMask && terrain.roadMask(x, z) > 0.04) return true;
    if (terrain.roadDistance && terrain.roadDistance(x, z) < 5.5) return true;
    return false;
  };
  const colliderBlocked = (x, z, pad = 1.0) => {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x > c.min.x - pad && x < c.max.x + pad && z > c.min.z - pad && z < c.max.z + pad) return true;
    }
    return false;
  };

  const grassItems = [];
  const fernItems = [];
  const shrubItems = [];
  const flowerItems = [];
  const agaveItems = [];
  const tropicalItems = [];

  const scaleFactor = Math.max(0.25, Math.min(1.25, Number(density) || 0.8));
  const desert = biome === 'desert';
  const wasteland = biome === 'wasteland';
  const tropical = biome === 'tropical_coast';
  const cold = biome === 'cold_plateau' || biome === 'highland' || biome === 'mountain';
  const urban = biome === 'urban_coast' || biome === 'sacred' || biome === 'city';
  const palette = FLOWER_PALETTES[biome] || FLOWER_PALETTES.countryside;

  // 1) Agaves y matorrales secos en desierto / páramo
  if (desert || wasteland) {
    const agaveCount = Math.round((desert ? 14 : 9) * scaleFactor * (isSettlement ? 0.35 : 1));
    for (let i = 0; i < agaveCount; i++) {
      const x = centerX + (rng() * 2 - 1) * half;
      const z = centerZ + (rng() * 2 - 1) * half;
      const y = terrain.heightAt(x, z);
      if (y < 0.6 || roadBlocked(x, z) || colliderBlocked(x, z, 1.2)) continue;
      const s = 0.75 + rng() * 0.65;
      agaveItems.push({
        x, y: y - 0.02, z,
        sx: s, sy: s * (0.85 + rng() * 0.3), sz: s,
        ry: rng() * Math.PI * 2,
        color: desert ? (rng() < 0.5 ? 0xd8f0dc : 0xc4e0b8) : 0xb8a87e
      });
    }
    const dryTufts = Math.round(16 * scaleFactor * (isSettlement ? 0.3 : 1));
    for (let i = 0; i < dryTufts; i++) {
      const x = centerX + (rng() * 2 - 1) * half;
      const z = centerZ + (rng() * 2 - 1) * half;
      const y = terrain.heightAt(x, z);
      if (y < 0.6 || roadBlocked(x, z) || colliderBlocked(x, z, 0.9)) continue;
      const s = 0.7 + rng() * 0.55;
      grassItems.push({
        x, y: y - 0.02, z,
        sx: s, sy: s * 0.85, sz: s,
        ry: rng() * Math.PI * 2,
        color: desert ? 0xd8b878 : 0xb2a67a
      });
    }
  } else {
    // 2) Tapiz denso de pasto en listones verdes delgados sobre campo abierto (estilo Ensenarua y praderas)
    const openField = !urban && !isSettlement;
    const clusterCount = Math.round((openField ? 18 : 6) * scaleFactor);
    const perCluster = openField ? 6 : 3;
    for (let c = 0; c < clusterCount; c++) {
      const cx = centerX + (rng() * 2 - 1) * (half - 2);
      const cz = centerZ + (rng() * 2 - 1) * (half - 2);
      if (roadBlocked(cx, cz) || colliderBlocked(cx, cz, 1.1)) continue;
      // Evita pasto dentro de la arena mojada de Playa Hermosa (z < 118)
      if (cx >= 870 && cx <= 1070 && cz >= 62 && cz <= 122) continue;
      const baseTone = cold ? 0xb8d8c2 : (tropical ? 0xc8ffaa : 0xdcffba);
      for (let k = 0; k < perCluster; k++) {
        const x = cx + (rng() - 0.5) * (openField ? 5.6 : 3.8);
        const z = cz + (rng() - 0.5) * (openField ? 5.6 : 3.8);
        const y = terrain.heightAt(x, z);
        if (y < 0.75 || roadBlocked(x, z) || colliderBlocked(x, z, 0.7)) continue;
        if (x >= 870 && x <= 1070 && z >= 62 && z <= 122) continue;
        const s = 0.85 + rng() * 0.65;
        grassItems.push({
          x, y: y - 0.02, z,
          sx: s * (0.9 + rng() * 0.35),
          sy: s * (0.85 + rng() * 0.55),
          sz: s * (0.9 + rng() * 0.35),
          ry: rng() * Math.PI * 2,
          color: baseTone
        });
      }
    }

    // 3) Helechos y plantas tropicales
    const fernCount = Math.round((tropical ? 16 : (urban || isSettlement ? 4 : 11)) * scaleFactor);
    for (let i = 0; i < fernCount; i++) {
      const x = centerX + (rng() * 2 - 1) * half;
      const z = centerZ + (rng() * 2 - 1) * half;
      const y = terrain.heightAt(x, z);
      if (y < 0.6 || roadBlocked(x, z) || colliderBlocked(x, z, 1.0)) continue;
      const s = 0.8 + rng() * 0.6;
      const entry = {
        x, y: y - 0.02, z,
        sx: s, sy: s * (0.85 + rng() * 0.35), sz: s,
        ry: rng() * Math.PI * 2,
        color: tropical ? 0xe6ffd4 : 0xd8f5c8
      };
      if (tropical && i % 2 === 0) tropicalItems.push(entry);
      else fernItems.push(entry);
    }

    // 4) Arbustos frondosos (dan volumen real de media altura en el paisaje)
    const shrubCount = Math.round((urban || isSettlement ? 3 : 8) * scaleFactor);
    for (let i = 0; i < shrubCount; i++) {
      const x = centerX + (rng() * 2 - 1) * half;
      const z = centerZ + (rng() * 2 - 1) * half;
      const y = terrain.heightAt(x, z);
      if (y < 0.65 || roadBlocked(x, z) || colliderBlocked(x, z, 1.5)) continue;
      const s = 0.85 + rng() * 0.75;
      shrubItems.push({
        x, y: y - 0.04, z,
        sx: s * (0.95 + rng() * 0.25),
        sy: s * (0.78 + rng() * 0.32),
        sz: s * (0.95 + rng() * 0.25),
        ry: rng() * Math.PI * 2,
        color: cold ? 0xa8c8ba : (tropical ? 0xc8f6b4 : 0xe4f8c8)
      });
    }

    // 5) Ramilletes reales de flores silvestres multipétalo (reemplaza cilindro+cono)
    const flowerCount = Math.round((urban || isSettlement ? 6 : 16) * scaleFactor);
    for (let i = 0; i < flowerCount; i++) {
      const x = centerX + (rng() * 2 - 1) * half;
      const z = centerZ + (rng() * 2 - 1) * half;
      const y = terrain.heightAt(x, z);
      if (y < 0.6 || roadBlocked(x, z) || colliderBlocked(x, z, 0.85)) continue;
      const s = 0.85 + rng() * 0.55;
      flowerItems.push({
        x, y: y - 0.01, z,
        sx: s, sy: s * (0.9 + rng() * 0.3), sz: s,
        ry: rng() * Math.PI * 2,
        color: palette[Math.floor(rng() * palette.length)]
      });
    }
  }

  buildInstancedLayer(group, getTemplate('grass'), mats.foliage, grassItems, lodGroup, 1.0);
  buildInstancedLayer(group, getTemplate('fern'), mats.foliage, fernItems, lodGroup, 1.05);
  buildInstancedLayer(group, getTemplate('shrub'), mats.foliage, shrubItems, lodGroup, 1.45);
  buildInstancedLayer(group, getTemplate('flower'), mats.flower, flowerItems, lodGroup, 0.92, 'seasonalFlower');
  buildInstancedLayer(group, getTemplate('agave'), mats.dry, agaveItems, lodGroup, 1.35);
  buildInstancedLayer(group, getTemplate('tropical'), mats.foliage, tropicalItems, lodGroup, 1.25);

  return grassItems.length + fernItems.length + shrubItems.length + flowerItems.length + agaveItems.length + tropicalItems.length;
}

// Oculta hierba/flores pequeñas en chunks lejanos para máxima fluidez GPU
export function updateVegetationLOD(chunks, foci, cullDistance = 112, chunkSize = 64) {
  if (!chunks || !foci) return;
  const list = Array.isArray(foci) ? foci : [foci];
  const baseD = Math.max(45, Number(cullDistance) || 112);
  for (const chunk of chunks.values()) {
    const entries = chunk && chunk.group && chunk.group.userData.vegLOD;
    if (!entries || !entries.length) continue;
    const cx = chunk.cx * chunkSize + chunkSize * 0.5;
    const cz = chunk.cz * chunkSize + chunkSize * 0.5;
    let bestD2 = Infinity;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (!f) continue;
      const dx = cx - f.x;
      const dz = cz - f.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) bestD2 = d2;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const maxD = baseD * (e.cullMult || 1) + chunkSize * 0.45;
      const vis = bestD2 <= maxD * maxD;
      if (e.mesh.userData.seasonalFlower && e.mesh.count <= 0) {
        e.mesh.visible = false;
      } else if (e.mesh.visible !== vis) {
        e.mesh.visible = vis;
      }
    }
  }
}
