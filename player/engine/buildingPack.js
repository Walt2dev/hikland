// buildingPack.js - Render y seleccion del pack de edificios low-poly (Three r152).
// Instancia por lotes (geometria + material) para no crear una malla por edificio.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getBuildingMaterial } from './buildingTextures.js';
import { BUILDING_PACK } from './buildingPackData.js';

export { BUILDING_PACK };

// Sesgo de categorias por bioma (solo afecta a la seleccion, no a las colisiones).
const CATEGORY_BIAS = {
  countryside: { house: 0.75, shop: 0.2, civic: 0.05 },
  river_valley: { house: 0.8, shop: 0.15, civic: 0.05 },
  highland: { house: 0.6, civic: 0.25, shop: 0.15 },
  cold_plateau: { house: 0.55, civic: 0.3, shop: 0.15 },
  desert: { house: 0.7, shop: 0.2, civic: 0.1 },
  wasteland: { house: 0.6, shop: 0.2, civic: 0.2 },
  sacred: { house: 0.45, civic: 0.45, tower: 0.1 },
  urban_coast: { tower: 0.4, shop: 0.25, civic: 0.2, house: 0.15 },
  tropical_coast: { house: 0.7, shop: 0.2, civic: 0.1 }
};

const geometryCache = new Map();
const materialCache = new Map();

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function ensureUV(geometry) {
  if (geometry.attributes.uv) return geometry;
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const sx = Math.max(1e-6, bb.max.x - bb.min.x);
  const sz = Math.max(1e-6, bb.max.z - bb.min.z);
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - bb.min.x) / sx;
    uv[i * 2 + 1] = (pos.getZ(i) - bb.min.z) / sz;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

function buildWedge() {
  const v = [
    [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5],
    [0, 0.5, -0.5], [0, 0.5, 0.5]
  ];
  const tris = [
    [0, 1, 4],
    [3, 5, 2],
    [0, 4, 5], [0, 5, 3],
    [1, 2, 5], [1, 5, 4],
    [0, 3, 2], [0, 2, 1]
  ];
  const positions = [];
  for (const t of tris) {
    for (const idx of t) positions.push(v[idx][0], v[idx][1], v[idx][2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  ensureUV(geo);
  return geo;
}

function buildWindows(part) {
  const g = part.geometry || {};
  const cols = Math.max(1, Math.min(16, Math.round(num(g.cols, 3))));
  const rows = Math.max(1, Math.min(24, Math.round(num(g.rows, 4))));
  const panes = [];
  const paneW = 0.7 / cols;
  const paneH = 0.7 / rows;
  const addPane = (x, y, z, sx, sy, sz) => {
    const b = new THREE.BoxGeometry(sx, sy, sz);
    b.translate(x, y, z);
    panes.push(b);
  };
  for (let r = 0; r < rows; r++) {
    const y = -0.42 + (r + 0.5) * (0.84 / rows);
    for (let c = 0; c < cols; c++) {
      const x = -0.42 + (c + 0.5) * (0.84 / cols);
      addPane(x, y, 0.5, paneW, paneH, 0.03);
      addPane(x, y, -0.5, paneW, paneH, 0.03);
      addPane(0.5, y, x, 0.03, paneH, paneW);
      addPane(-0.5, y, x, 0.03, paneH, paneW);
    }
  }
  const geo = mergeGeometries(panes, false);
  geo.computeVertexNormals();
  ensureUV(geo);
  return geo;
}

function geometryKey(part) {
  const g = part.geometry || {};
  switch (part.type) {
    case 'cylinder':
      return 'cylinder:' + Math.round(num(g.segments, 10));
    case 'cone':
      return 'cone:' + Math.round(num(g.segments, 10));
    case 'pyramid':
      return 'pyramid';
    case 'wedge':
      return 'wedge';
    case 'dome':
      return 'dome:' + Math.round(num(g.segments, 16)) + ':' + Math.round(num(g.heightSegments, 8));
    case 'sphere':
      return 'sphere:' + Math.round(num(g.widthSegments, 12)) + ':' + Math.round(num(g.heightSegments, 8));
    case 'windows':
      return 'windows:' + Math.round(num(g.cols, 3)) + ':' + Math.round(num(g.rows, 4));
    case 'box':
    default:
      return 'box';
  }
}

function createGeometry(part) {
  const g = part.geometry || {};
  switch (part.type) {
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.5, 1, Math.max(3, Math.min(32, Math.round(num(g.segments, 10)))));
    case 'cone':
      return new THREE.ConeGeometry(0.5, 1, Math.max(3, Math.min(32, Math.round(num(g.segments, 10)))));
    case 'pyramid': {
      const geo = new THREE.ConeGeometry(0.70710678, 1, 4);
      geo.rotateY(Math.PI / 4);
      return geo;
    }
    case 'wedge':
      return buildWedge();
    case 'dome': {
      const geo = new THREE.SphereGeometry(
        0.5,
        Math.max(8, Math.round(num(g.segments, 16))),
        Math.max(4, Math.round(num(g.heightSegments, 8))),
        0, Math.PI * 2, 0, Math.PI / 2
      );
      geo.scale(1, 2, 1);
      geo.translate(0, -0.5, 0);
      return geo;
    }
    case 'sphere':
      return new THREE.SphereGeometry(
        0.5,
        Math.max(6, Math.round(num(g.widthSegments, 12))),
        Math.max(4, Math.round(num(g.heightSegments, 8)))
      );
    case 'windows':
      return buildWindows(part);
    case 'box':
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

export function getPartGeometry(part) {
  const key = geometryKey(part);
  if (geometryCache.has(key)) return geometryCache.get(key);
  const geo = createGeometry(part);
  geo.userData.shared = true;
  geometryCache.set(key, geo);
  return geo;
}

function materialKey(part) {
  const m = part.material || {};
  return [
    m.key || 'custom',
    m.color || '#ffffff',
    m.emissive || '#000000',
    num(m.emissiveIntensity, 0),
    num(m.metalness, 0.05),
    num(m.roughness, 0.85)
  ].join('|');
}

export function getPartMaterial(part) {
  const key = materialKey(part);
  if (materialCache.has(key)) return materialCache.get(key);
  const m = part.material || {};
  const baseKey = m.key || 'custom';
  const base = baseKey !== 'custom' ? getBuildingMaterial(baseKey) : null;
  let material;

  if (base) {
    const tinted = m.color && m.color !== '#ffffff';
    const glowing = m.emissive && m.emissive !== '#000000' && num(m.emissiveIntensity, 0) > 0;
    if (!tinted && !glowing) {
      material = base;
    } else {
      material = base.clone();
      if (tinted) material.color.set(m.color);
      if (glowing) {
        material.emissive.set(m.emissive);
        material.emissiveIntensity = num(m.emissiveIntensity, 0);
      }
      material.userData.shared = true;
    }
  } else {
    material = new THREE.MeshLambertMaterial({ color: new THREE.Color(m.color || '#cccccc') });
    if (m.emissive && num(m.emissiveIntensity, 0) > 0) {
      material.emissive.set(m.emissive);
      material.emissiveIntensity = num(m.emissiveIntensity, 0);
    }
    material.userData.shared = true;
  }
  materialCache.set(key, material);
  return material;
}

function templateMatchesBiome(template, biome) {
  return !template.biomes || !template.biomes.length || template.biomes.includes(biome);
}

export function getTemplatesForBiome(biome, category) {
  let list = BUILDING_PACK.buildings.filter(t => templateMatchesBiome(t, biome));
  if (category) list = list.filter(t => t.category === category);
  return list;
}

export function getTemplateById(id) {
  return BUILDING_PACK.buildings.find(t => t.id === id) || null;
}

export function pickBuildingTemplate(biome, rng, opts = {}) {
  const rand = typeof rng === 'function' ? rng : Math.random;
  let list = null;

  if (opts.category) {
    list = getTemplatesForBiome(biome, opts.category);
  } else {
    const bias = opts.bias || CATEGORY_BIAS[biome] || CATEGORY_BIAS.countryside;
    const categories = Object.keys(bias);
    let totalBias = 0;
    for (const c of categories) totalBias += bias[c];
    let roll = rand() * totalBias;
    let chosen = categories[categories.length - 1];
    for (const c of categories) {
      roll -= bias[c];
      if (roll <= 0) { chosen = c; break; }
    }
    list = getTemplatesForBiome(biome, chosen);
  }

  if (!list || !list.length) list = getTemplatesForBiome(biome, null);
  if (!list.length) list = BUILDING_PACK.buildings.slice();
  if (!list.length) return null;

  let totalWeight = 0;
  for (const t of list) totalWeight += Math.max(0.01, num(t.weight, 1));
  let pick = rand() * totalWeight;
  for (const t of list) {
    pick -= Math.max(0.01, num(t.weight, 1));
    if (pick <= 0) return t;
  }
  return list[list.length - 1];
}

// Huella AABB segun giro (intercambia ancho/fondo a 90 grados).
export function getTemplateFootprint(template, scale = 1, ry = 0) {
  const w = template.footprint.w;
  const d = template.footprint.d;
  const c = Math.abs(Math.cos(ry));
  const s = Math.abs(Math.sin(ry));
  return {
    w: (w * c + d * s) * scale,
    d: (w * s + d * c) * scale
  };
}

const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _qYaw = new THREE.Quaternion();
const _qPart = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _buildingMatrix = new THREE.Matrix4();
const _localMatrix = new THREE.Matrix4();
const _partMatrix = new THREE.Matrix4();

// instances: [{ x, y, z, ry, scale, template }]
export function addPackBuildingBatches(world, group, instances, opts = {}) {
  if (!instances || !instances.length) return 0;
  const buckets = new Map();

  for (const inst of instances) {
    const s = num(inst.scale, 1);
    _pos.set(inst.x, inst.y || 0, inst.z);
    _qYaw.setFromAxisAngle(_up, inst.ry || 0);
    _scale.set(s, s, s);
    _buildingMatrix.compose(_pos, _qYaw, _scale);

    for (const part of inst.template.parts) {
      const gk = geometryKey(part);
      const mk = materialKey(part);
      const cast = opts.cast !== false && (!part.flags || part.flags.castShadow !== false);
      const key = gk + '|' + mk + '|' + (cast ? '1' : '0');
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          geometry: getPartGeometry(part),
          material: getPartMaterial(part),
          cast,
          matrices: []
        };
        buckets.set(key, bucket);
      }
      _euler.set(part.rotation[0] || 0, part.rotation[1] || 0, part.rotation[2] || 0);
      _qPart.setFromEuler(_euler);
      _pos.set(part.position[0], part.position[1], part.position[2]);
      _scale.set(part.scale[0], part.scale[1], part.scale[2]);
      _localMatrix.compose(_pos, _qPart, _scale);
      _partMatrix.multiplyMatrices(_buildingMatrix, _localMatrix);
      bucket.matrices.push(_partMatrix.clone());
    }
  }

  let meshes = 0;
  for (const bucket of buckets.values()) {
    const mesh = new THREE.InstancedMesh(bucket.geometry, bucket.material, bucket.matrices.length);
    for (let i = 0; i < bucket.matrices.length; i++) mesh.setMatrixAt(i, bucket.matrices[i]);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = bucket.cast;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.userData.buildingPack = true;
    if (typeof mesh.computeBoundingSphere === 'function') mesh.computeBoundingSphere();
    group.add(mesh);
    meshes += 1;
  }
  return meshes;
}

export function getPackStats() {
  const buildings = BUILDING_PACK.buildings;
  return {
    total: buildings.length,
    houses: buildings.filter(b => b.category === 'house').length,
    other: buildings.filter(b => b.category !== 'house').length
  };
}
