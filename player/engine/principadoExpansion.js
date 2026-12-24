import * as THREE from 'three';
import { registerMob } from './wildlife.js?v=20261219wildlife';

const CX = 0;
const CZ = -1000;
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
const UNIT_CONE = new THREE.ConeGeometry(1, 1, 8);
const UNIT_SPHERE = new THREE.SphereGeometry(1, 8, 6);
const UNIT_ROCK = new THREE.DodecahedronGeometry(1, 0);
const UNIT_GEM = new THREE.OctahedronGeometry(1, 0);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness != null ? o.roughness : 0.88,
    metalness: o.metalness != null ? o.metalness : 0,
    flatShading: o.flat !== false,
    transparent: !!o.transparent,
    opacity: o.opacity != null ? o.opacity : 1,
    emissive: o.emissive != null ? o.emissive : 0x000000,
    emissiveIntensity: o.emissiveIntensity != null ? o.emissiveIntensity : 0,
    side: o.side || THREE.FrontSide,
    fog: o.fog !== false
  });
}

function mesh(parent, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function box(parent, w, h, d, material, x, bottomY, z, ry = 0) {
  return mesh(parent, UNIT_BOX, material, x, bottomY + h / 2, z, w, h, d, ry);
}
function cyl(parent, radius, height, material, x, bottomY, z, segmentsScale = 1) {
  return mesh(parent, UNIT_CYL, material, x, bottomY + height / 2, z, radius, height, radius * segmentsScale);
}
function tapered(parent, topR, bottomR, height, segments, material, x, bottomY, z) {
  const geo = new THREE.CylinderGeometry(topR, bottomR, height, segments);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, bottomY + height / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cone(parent, radius, height, material, x, bottomY, z, ry = 0) {
  return mesh(parent, UNIT_CONE, material, x, bottomY + height / 2, z, radius, height, radius, ry);
}
function sphere(parent, radius, material, x, bottomY, z, sy = 1) {
  return mesh(parent, UNIT_SPHERE, material, x, bottomY + radius * sy, z, radius, radius * sy, radius);
}
function rock(parent, radius, height, material, x, bottomY, z, ry = 0) {
  return mesh(parent, UNIT_ROCK, material, x, bottomY + height * 0.55, z, radius, height * 0.75, radius, ry);
}

function banner(parent, x, y, z, w, h, color, ry = 0) {
  const b = box(parent, w, h, 0.08, color, x, y, z, ry);
  box(parent, w * 0.72, 0.14, 0.12, mat(0xd4b25a, { metalness: 0.6, roughness: 0.35 }), x, y + h * 0.72, z, ry);
  return b;
}
function crate(parent, x, y, z, s, material, ry = 0) {
  box(parent, s, s, s, material, x, y, z, ry);
  box(parent, s * 1.04, 0.06, s * 1.04, mat(0x26190e), x, y + s - 0.04, z, ry);
}
function barrel(parent, x, y, z, s, wood, band) {
  cyl(parent, 0.42 * s, 0.95 * s, wood, x, y, z);
  cyl(parent, 0.45 * s, 0.1 * s, band, x, y + 0.24 * s, z);
  cyl(parent, 0.45 * s, 0.1 * s, band, x, y + 0.72 * s, z);
}
function sacks(parent, x, y, z, material, count = 3) {
  for (let i = 0; i < count; i++) {
    const s = sphere(parent, 0.38, material, x + (i - 1) * 0.72, y, z + (i % 2) * 0.3, 1.25);
    s.scale.x *= 1.1;
  }
}
function table(parent, x, y, z, w, d, wood) {
  box(parent, w, 0.16, d, wood, x, y + 0.76, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(parent, 0.16, 0.76, 0.16, wood, x + sx * (w / 2 - 0.2), y, z + sz * (d / 2 - 0.2));
}
function bench(parent, x, y, z, w, wood, ry = 0) {
  box(parent, w, 0.16, 0.5, wood, x, y + 0.5, z, ry);
  for (const sx of [-1, 1]) box(parent, 0.16, 0.5, 0.45, wood, x + Math.cos(ry) * sx * (w / 2 - 0.25), y, z + Math.sin(ry) * sx * (w / 2 - 0.25), ry);
}
function bed(parent, x, y, z, w, d, frame, linen, ry = 0) {
  box(parent, w, 0.35, d, frame, x, y + 0.35, z, ry);
  box(parent, w * 0.9, 0.18, d * 0.9, linen, x, y + 0.7, z, ry);
  box(parent, w, 0.6, 0.18, frame, x, y + 0.7, z - d / 2 + 0.1, ry);
}
function chest(parent, x, y, z, s, wood, band) {
  box(parent, s, s * 0.55, s * 0.55, wood, x, y, z);
  box(parent, s * 0.65, 0.08, s * 0.6, band, x, y + s * 0.42, z);
}
function cauldron(parent, x, y, z, material) {
  cyl(parent, 0.45, 0.55, material, x, y, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(parent, 0.06, 0.45, 0.06, mat(0x252525, { metalness: 0.5 }), x + sx * 0.28, y - 0.1, z + sz * 0.28);
}
function candle(parent, x, y, z, h = 0.45) {
  cyl(parent, 0.05, h, mat(0xf1e6c8, { roughness: 0.8 }), x, y, z);
  sphere(parent, 0.06, mat(0xffc85a, { emissive: 0xff9a2a, emissiveIntensity: 1.2 }), x, y + h, z);
}
function fireplace(parent, x, y, z, w, ry = 0) {
  box(parent, w, 3.0, 0.8, mat(0x6a6258, { roughness: 0.95 }), x, y, z, ry);
  box(parent, w * 0.62, 1.4, 0.5, mat(0x17110d), x, y + 0.35, z + 0.25, ry);
  for (let i = 0; i < 5; i++) {
    const ox = (i - 2) * w * 0.1;
    box(parent, 0.18, 0.7 + (i % 3) * 0.18, 0.18, mat(0x6a4a2a), x + ox, y + 0.3, z + 0.45, ry);
  }
  sphere(parent, 0.28, mat(0xff8a2a, { emissive: 0xff6a00, emissiveIntensity: 1.4 }), x, y + 0.7, z + 0.35);
}
function weaponRack(parent, x, y, z, ry = 0) {
  box(parent, 2.6, 2.2, 0.18, mat(0x5a3a24), x, y, z, ry);
  for (let i = 0; i < 4; i++) {
    box(parent, 0.08, 1.8, 0.08, mat(0x9aa0a8, { metalness: 0.6 }), x - 0.9 + i * 0.6, y + 0.2, z + 0.12, ry);
    box(parent, 0.42, 0.08, 0.08, mat(0x3a2a1a), x - 0.9 + i * 0.6, y + 0.8, z + 0.12, ry);
  }
}
function armorStand(parent, x, y, z, steel, cloth) {
  cyl(parent, 0.16, 0.35, mat(0x3a2a1a), x, y, z);
  cyl(parent, 0.09, 1.25, mat(0x4a3a2a), x, y + 0.35, z);
  box(parent, 0.65, 0.7, 0.32, steel, x, y + 1.05, z);
  box(parent, 0.12, 0.6, 0.12, cloth, x, y + 1.75, z);
  sphere(parent, 0.22, steel, x, y + 1.72, z);
}
function bunk(parent, x, y, z, ry = 0) {
  box(parent, 2.0, 0.18, 0.9, mat(0x5a3a22), x, y + 0.85, z, ry);
  box(parent, 2.0, 0.18, 0.9, mat(0x5a3a22), x, y + 1.65, z, ry);
  for (const sx of [-1, 1]) {
    for (const sy of [0, 0.8]) box(parent, 0.12, 1.8, 0.12, mat(0x4a2e1a), x + Math.cos(ry) * sx * 0.85, y + sy, z + Math.sin(ry) * sx * 0.85, ry);
  }
}
function well(parent, x, z, ground, stone, wood, water) {
  cyl(parent, 1.8, 0.8, stone, x, ground, z);
  cyl(parent, 1.45, 0.12, water, x, ground + 0.72, z);
  for (const sx of [-1, 1]) box(parent, 0.2, 2.4, 0.2, wood, x + sx * 1.4, ground, z);
  box(parent, 3.1, 0.25, 0.85, wood, x, ground + 2.45, z);
  cyl(parent, 0.08, 1.6, mat(0x6a5a44), x, ground + 1.0, z);
  box(parent, 0.5, 0.5, 0.5, wood, x, ground + 0.0, z + 0.6);
}
function animal(parent, x, y, z, ry, bodyColor, legColor, headColor) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  box(g, 1.35, 0.62, 0.62, mat(bodyColor, { roughness: 0.9 }), 0, 0.55, 0);
  box(g, 0.52, 0.44, 0.52, mat(headColor || bodyColor, { roughness: 0.9 }), 0.85, 0.7, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.14, 0.58, 0.14, mat(legColor, { roughness: 0.95 }), sx * 0.45, 0, sz * 0.2);
  parent.add(g);
  registerMob(g, { kind: 'animal', range: 1.5 + Math.random() * 1.2, speed: 0.24 + Math.random() * 0.16, hop: 0.025, hopSpeed: 3.5 });
  return g;
}
function chicken(parent, x, y, z, ry, bodyColor) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  sphere(g, 0.22, mat(bodyColor, { roughness: 0.9 }), 0, 0.18, 0);
  sphere(g, 0.13, mat(bodyColor, { roughness: 0.9 }), 0.18, 0.4, 0);
  cone(g, 0.06, 0.15, mat(0xe0b23a), 0.31, 0.38, 0, 0, Math.PI / 2);
  parent.add(g);
  registerMob(g, { kind: 'chicken', range: 1.15, speed: 0.42, hop: 0.1, hopSpeed: 8.5 });
}
function stall(parent, x, z, ground, color, wood) {
  const cloth = mat(color, { roughness: 0.9 });
  for (const sx of [-1, 1]) cyl(parent, 0.09, 3.0, wood, x + sx * 1.7, ground, z);
  box(parent, 4.2, 0.22, 3.2, cloth, x, ground + 2.8, z);
  box(parent, 3.4, 0.9, 2.0, wood, x, ground + 0.05, z);
  for (let i = 0; i < 3; i++) box(parent, 0.55, 0.45, 0.55, mat(i % 2 ? 0xc89a5a : 0x9a6a3a), x - 1.0 + i, ground + 1.0, z + 0.3);
}
function fruitTree(parent, x, z, ground, trunk, leaf, fruit) {
  cyl(parent, 0.14, 2.2, trunk, x, ground, z);
  sphere(parent, 1.35, leaf, x, ground + 2.1, z, 0.85);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    sphere(parent, 0.13, fruit, x + Math.cos(a) * 0.8, ground + 2.3 + Math.sin(i) * 0.4, z + Math.sin(a) * 0.8);
  }
}

export function createPrincipadoExpansion({ scene, terrain, world, camera = null, seed = 1, config = {}, progress = null }) {
  if (!scene || !terrain) return null;
  const ground = Number.isFinite(terrain.heightAt(CX, CZ)) ? terrain.heightAt(CX, CZ) : 3.0;
  const group = new THREE.Group();
  group.name = 'principado_expansion';
  scene.add(group);
  const rng = mulberry32((Number(seed) || 1) ^ 0x9e3779b9);
  const addedColliders = [];
  const addedPlatforms = [];
  const addedLandmarks = [];
  const forgeLights = [];
  let magitechState = null;
  function normalizeHaloProgress(input, fallbackTotal = 12) {
    const total = Math.max(1, Math.min(24, Math.round(Number(input && input.total) || Number(fallbackTotal) || 12)));
    const completed = Math.max(0, Math.min(total, Math.round(Number(input && input.completed) || 0)));
    return { completed, total };
  }
  let haloProgress = normalizeHaloProgress(progress || config.haloProgress, config.missionsTotal || 12);
  const wallTop = ground + 10.2;
  const castleFloor = ground + 1.2;
  const roomFloor = ground + 0.22;

  const stone = mat(0xb8b2a2, { roughness: 0.92 });
  const stoneDark = mat(0x777164, { roughness: 0.95 });
  const stoneCold = mat(0x8e96a0, { roughness: 0.9 });
  const snow = mat(0xf2f7fb, { roughness: 0.95 });
  const snowBlue = mat(0xd6e6f2, { roughness: 0.9 });
  const wood = mat(0x6b4a2c, { roughness: 0.95 });
  const woodDark = mat(0x4a3220, { roughness: 0.95 });
  const woodLight = mat(0x8a6a48, { roughness: 0.92 });
  const roofRed = mat(0x7a3030, { roughness: 0.9 });
  const roofBlue = mat(0x2a4a7a, { roughness: 0.9 });
  const gold = mat(0xd4b25a, { metalness: 0.65, roughness: 0.35 });
  const iron = mat(0x5a5f66, { metalness: 0.6, roughness: 0.5 });
  const clothRed = mat(0x8a2030, { roughness: 0.9 });
  const clothBlue = mat(0x243f7a, { roughness: 0.9 });
  const clothGreen = mat(0x2f5a3a, { roughness: 0.9 });
  const clothGold = mat(0xa88432, { roughness: 0.9 });
  const glass = mat(0x7fb8e8, { roughness: 0.25, transparent: true, opacity: 0.7, emissive: 0x2a5a8a, emissiveIntensity: 0.3 });
  const pineMat = mat(0x315a3c, { roughness: 0.95 });
  const pineSnowMat = mat(0xe8f2f8, { roughness: 0.95 });
  const iceMat = mat(0xa8d8f0, { roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.8 });
  const waterMat = mat(0x2f7a9a, { roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.82 });
  const fireMat = mat(0xff8a2a, { emissive: 0xff4a00, emissiveIntensity: 1.5, roughness: 0.35 });
  const coalMat = mat(0x1a1a1a, { roughness: 0.8 });

  function addCollider(x, y, z, hx, hy, hz) {
    const c = {
      min: new THREE.Vector3(x - hx, y - hy, z - hz),
      max: new THREE.Vector3(x + hx, y + hy, z + hz)
    };
    addedColliders.push(c);
    world.staticColliders.push(c);
    return c;
  }
  function addPlatform(x, z, r, y, maxRise = 1.0) {
    const p = { x, z, r, y, maxRise, chunkKey: 'principado_expansion' };
    addedPlatforms.push(p);
    world.staticPlatforms.push(p);
    return p;
  }
  function platformRect(cx, cz, halfX, halfZ, step, y, r) {
    for (let x = -halfX; x <= halfX + 0.001; x += step) {
      for (let z = -halfZ; z <= halfZ + 0.001; z += step) addPlatform(cx + x, cz + z, r, y);
    }
  }
  function landmark(id, name, x, z, color, wonder = false) {
    const lm = { id, name, x, z, color, wonder, main: true, region: 'principado' };
    if (Array.isArray(terrain.landmarks) && !terrain.landmarks.some((l) => l.id === id)) terrain.landmarks.push(lm);
    if (Array.isArray(world.landmarks) && !world.landmarks.some((l) => l.id === id)) world.landmarks.push({ id, name, x, z, r: 20 });
    addedLandmarks.push(lm);
  }

  function addGroup(name, parent = group) {
    const g = new THREE.Group();
    g.name = name;
    parent.add(g);
    return g;
  }

  function roomShell(parent, x, z, w, d, h, openSide, wallMat, roofMat, floorY = roomFloor) {
    const t = 0.55;
    const hx = w / 2;
    const hz = d / 2;
    box(parent, w + 0.8, 0.2, d + 0.8, stoneDark, x, ground, z);
    platformRect(x, z, hx - 0.4, hz - 0.4, 4, floorY, 3.2);
    const walls = [
      { side: 'north', x, z: z - hz, w, d: t },
      { side: 'south', x, z: z + hz, w, d: t },
      { side: 'west', x: x - hx, z, w: t, d },
      { side: 'east', x: x + hx, z, w: t, d }
    ];
    for (const wall of walls) {
      if (wall.side === openSide) continue;
      box(parent, wall.w, h, wall.d, wallMat, wall.x, floorY, wall.z);
      addCollider(wall.x, floorY + h / 2, wall.z, wall.w / 2, h / 2, wall.d / 2);
    }
    box(parent, w + 0.6, 0.35, d + 0.6, roofMat, x, floorY + h, z);
    return { x, z, w, d, h, floorY, openSide };
  }

  function solidMountain(parent, x, z, radius, height, options = {}) {
    const baseY = terrain.heightAt(x, z) - (options.bury != null ? options.bury : 5);
    const segments = options.segments || 10;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.14, radius, height, segments, 2, false),
      options.material || stoneCold
    );
    body.position.set(x, baseY + height / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;
    parent.add(body);
    const skirtHeight = Math.min(height * 0.28, 16);
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 1.18, skirtHeight, segments, 1, false),
      options.material || stoneCold
    );
    skirt.position.set(x, baseY + skirtHeight / 2, z);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    parent.add(skirt);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(2, radius * 0.2), Math.max(5, height * 0.22), segments),
      snowBlue
    );
    cap.position.set(x, baseY + height * 0.93, z);
    cap.castShadow = true;
    parent.add(cap);
    const summit = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(1, radius * 0.1), Math.max(3, height * 0.1), segments),
      snow
    );
    summit.position.set(x, baseY + height * 1.03, z);
    parent.add(summit);
    if (options.collider !== false) {
      const top = terrain.heightAt(x, z) + (options.colliderHeight != null ? options.colliderHeight : 7);
      const bottom = baseY;
      addCollider(
        x,
        (bottom + top) / 2,
        z,
        radius * (options.colliderScale || 0.7),
        (top - bottom) / 2,
        radius * (options.colliderScale || 0.7)
      );
    }
    return body;
  }
  function buildMountainRanges() {
    const group = addGroup('mountain_ranges');
    const peaks = [
      [-320, -1150, 36, 58], [-180, -1150, 40, 70], [-40, -1150, 38, 72],
      [120, -1150, 40, 68], [280, -1150, 36, 58], [420, -1150, 30, 50],
      [-520, -1080, 42, 60], [-540, -980, 50, 68], [-520, -880, 40, 55],
      [480, -1080, 44, 60], [540, -980, 50, 68], [520, -880, 40, 55]
    ];
    for (const [x, z, r, h] of peaks) {
      solidMountain(group, x, z, r, h, {
        segments: 10,
        colliderScale: 0.85,
        colliderHeight: h
      });
    }
    for (let i = 0; i < 28; i++) {
      const x = -500 + rng() * 1000;
      const z = -1170 + rng() * 60;
      if (Math.abs(x) < 160) continue;
      const r = 18 + rng() * 34;
      const h = 20 + rng() * 38;
      solidMountain(group, x, z, r, h, {
        segments: 8,
        colliderScale: 0.8,
        colliderHeight: h
      });
    }

  }

  function buildAtenuatasForest() {
    const group = addGroup('forest_atenuatas');
    const treeCount = 150;
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 1.8, 6);
    const pineGeo = new THREE.ConeGeometry(1, 1.9, 7);
    const snowGeo = new THREE.ConeGeometry(1, 0.75, 7);
    const trunks = new THREE.InstancedMesh(trunkGeo, woodDark, treeCount);
    const pines = new THREE.InstancedMesh(pineGeo, pineMat, treeCount);
    const caps = new THREE.InstancedMesh(snowGeo, pineSnowMat, treeCount);
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const euler = new THREE.Euler();
    let placed = 0;
    let guard = 0;
    while (placed < treeCount && guard++ < 1200) {
      const x = -320 + rng() * 225;
      const z = -1085 + rng() * 210;
      if (Math.hypot(x + 175, z + 960) < 24) continue;
      if (x > -95) continue;
      const y = terrain.heightAt(x, z);
      if (!Number.isFinite(y)) continue;
      const s = 0.8 + rng() * 1.35;
      euler.set(0, rng() * Math.PI * 2, 0);
      quat.setFromEuler(euler);
      pos.set(x, y + 0.9 * s, z);
      scale.set(s, s, s);
      matrix.compose(pos, quat, scale);
      trunks.setMatrixAt(placed, matrix);
      pos.set(x, y + 2.2 * s, z);
      matrix.compose(pos, quat, scale);
      pines.setMatrixAt(placed, matrix);
      pos.set(x, y + 3.25 * s, z);
      scale.set(s * 0.9, s * 0.8, s * 0.9);
      matrix.compose(pos, quat, scale);
      caps.setMatrixAt(placed, matrix);
      placed++;
    }
    trunks.count = placed;
    pines.count = placed;
    caps.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    pines.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    group.add(trunks, pines, caps);

    const frozenRocks = new THREE.InstancedMesh(UNIT_ROCK, stoneCold, 38);
    for (let i = 0; i < 38; i++) {
      const x = -320 + rng() * 225;
      const z = -1085 + rng() * 210;
      const y = terrain.heightAt(x, z);
      const s = 0.6 + rng() * 1.8;
      pos.set(x, y + s * 0.4, z);
      euler.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      quat.setFromEuler(euler);
      scale.set(s, s * 0.7, s);
      matrix.compose(pos, quat, scale);
      frozenRocks.setMatrixAt(i, matrix);
    }
    frozenRocks.instanceMatrix.needsUpdate = true;
    group.add(frozenRocks);

    for (let i = 0; i < 34; i++) {
      const x = -320 + rng() * 225;
      const z = -1085 + rng() * 210;
      if (Math.hypot(x + 175, z + 960) < 16) continue;
      if (rng() < 0.55) continue;
      box(group, 2.2 + rng() * 3, 0.08, 0.9 + rng() * 1.4, snowBlue, x, terrain.heightAt(x, z) + 0.03, z, rng() * Math.PI);
    }

  }

  function buildRavineBridge() {
    const group = addGroup('ravine_bridge');
    const streamGroup = addGroup('stream_water', group);
    const streamY = ground + 0.12;
    box(streamGroup, 5.5, 0.12, 145, waterMat, -175, streamY, -960);
    for (let i = 0; i < 16; i++) {
      const z = -1020 + i * 9;
      box(streamGroup, 3.8 + (i % 3), 0.04, 0.28, mat(0xd9f2ff, { transparent: true, opacity: 0.6 }), -175, streamY + 0.1, z, (i % 2 ? 0.06 : -0.06));
    }
    for (let i = 0; i < 18; i++) {
      const z = -1030 + rng() * 150;
      const x = -175 + (rng() > 0.5 ? 3.6 : -3.6);
      rock(streamGroup, 0.8 + rng() * 1.4, 1.2 + rng() * 1.8, stoneCold, x, ground, z, rng() * Math.PI);
    }

    const hillA = { x: -215, z: -965 };
    const hillB = { x: -135, z: -955 };
    solidMountain(group, hillA.x, hillA.z, 32, 48, { segments: 12, colliderScale: 0.7, colliderHeight: 8 });
    solidMountain(group, hillB.x, hillB.z, 30, 44, { segments: 12, colliderScale: 0.7, colliderHeight: 8 });
    solidMountain(group, -198, -960, 12, 26, { segments: 8, colliderScale: 0.7, colliderHeight: 6 });
    solidMountain(group, -152, -960, 12, 24, { segments: 8, colliderScale: 0.7, colliderHeight: 6 });

    const deckY = ground + 18;
    const deckX0 = -186;
    const deckX1 = -164;
    const deckZ = -960;
    for (let x = deckX0; x <= deckX1; x += 1.3) {
      box(group, 1.05, 0.18, 3.4, woodLight, x, deckY, deckZ, 0.02);
    }
    for (const sz of [-1, 1]) {
      box(group, deckX1 - deckX0, 0.22, 0.22, woodDark, (deckX0 + deckX1) / 2, deckY - 0.16, deckZ + sz * 1.7);
    }
    for (const x of [deckX0, deckX1]) {
      for (const sz of [-1, 1]) {
        const columnHeight = deckY - ground + 6;
        box(group, 0.85, columnHeight, 0.85, stoneDark, x, ground, deckZ + sz * 1.8);
        addCollider(x, ground + columnHeight / 2, deckZ + sz * 1.8, 0.5, columnHeight / 2, 0.5);
        box(group, 1.25, 0.35, 1.25, woodDark, x, deckY + 4.4, deckZ + sz * 1.8);
      }
      box(group, 0.45, 5.2, 0.45, woodDark, x, deckY + 4.9, deckZ);
    }
    for (const sz of [-1, 1]) {
      for (let x = deckX0; x <= deckX1; x += 2.2) {
        cyl(group, 0.045, 1.1, mat(0x6a5238), x, deckY + 0.1, deckZ + sz * 1.7);
      }
      box(group, deckX1 - deckX0, 0.07, 0.07, mat(0x5a4632), (deckX0 + deckX1) / 2, deckY + 1.05, deckZ + sz * 1.7);
      box(group, deckX1 - deckX0, 0.09, 0.09, mat(0x4a3828), (deckX0 + deckX1) / 2, deckY + 1.45, deckZ + sz * 1.55);
      addCollider((deckX0 + deckX1) / 2, deckY + 0.55, deckZ + sz * 1.8, (deckX1 - deckX0) / 2, 0.55, 0.18);
    }
    for (let x = deckX0 + 1; x <= deckX1 - 1; x += 2) addPlatform(x, deckZ, 2.0, deckY);

    const stairX = -188;
    const stairStartZ = -940;
    const stairEndZ = -960;
    const stairSteps = 36;
    const stairRise = 18 / stairSteps;
    const stairRun = (stairStartZ - stairEndZ) / stairSteps;
    for (let i = 0; i < stairSteps; i++) {
      const y = ground + stairRise * (i + 1);
      const z = stairStartZ - stairRun * i;
      box(group, 2.5, 0.22, Math.max(0.6, stairRun + 0.25), stoneDark, stairX, y - 0.22, z);
      addPlatform(stairX, z, 1.7, y);
      if (i % 6 === 0) {
        box(group, 0.28, Math.max(0.5, y - ground), 0.28, woodDark, stairX - 1.3, ground, z);
        box(group, 0.28, Math.max(0.5, y - ground), 0.28, woodDark, stairX + 1.3, ground, z);
      }
    }
    box(group, 3.2, 0.3, 2.6, stoneDark, stairX, deckY - 0.3, deckZ + 0.1);
    addPlatform(stairX, deckZ, 2.0, deckY);
    addPlatform(deckX0, deckZ, 2.0, deckY);
    for (const side of [-1, 1]) {
      for (let i = 0; i <= stairSteps; i += 4) {
        const y = ground + stairRise * (i + 1);
        const z = stairStartZ - stairRun * i;
        box(group, 0.12, 1.0, 0.12, woodDark, stairX + side * 1.25, y, z);
      }
    }
    addCollider(deckX1 + 2, deckY + 1.5, deckZ, 0.5, 1.5, 2.0);
    landmark('principado_bosque', 'Bosque de las Atenuatas', -210, -990, '#cfe8ff', true);
    landmark('principado_arroyo', 'Paso del Arroyo', -175, -960, '#8fd0ff', true);
  }

  function buildCastleDefenses(castleRoot) {
    const group = addGroup('castle_defenses', castleRoot);
    const wallH = 10;
    const wallT = 2.4;
    const halfX = 72;
    const south = -910;
    const north = -1090;
    const west = -72;
    const east = 72;
    const wallMat = stone;
    const gateHalf = 8;

    const southSegW = halfX - gateHalf;
    for (const sx of [-1, 1]) {
      const bx = sx * (gateHalf + southSegW / 2);
      box(group, southSegW, wallH, wallT, wallMat, bx, ground, south);
      addCollider(bx, ground + wallH / 2, south, southSegW / 2, wallH / 2, wallT / 2);
    }
    box(group, halfX * 2 + wallT, wallH, wallT, wallMat, 0, ground, north);
    box(group, wallT, wallH, north - south, wallMat, west, ground, (north + south) / 2);
    box(group, wallT, wallH, north - south, wallMat, east, ground, (north + south) / 2);
    addCollider(0, ground + wallH / 2, north, halfX + 1, wallH / 2, wallT / 2);
    addCollider(west, ground + wallH / 2, (north + south) / 2, wallT / 2, wallH / 2, (north - south) / 2);
    addCollider(east, ground + wallH / 2, (north + south) / 2, wallT / 2, wallH / 2, (north - south) / 2);
    for (const x of [-halfX, halfX]) {
      for (const z of [south, north]) {
        tapered(group, 4.2, 5.2, 20, 10, wallMat, x, ground, z);
        cone(group, 5.6, 4.2, roofRed, x, ground + 20, z);
        addCollider(x, ground + 10, z, 5.2, 10, 5.2);
      }
    }
    for (const [x, z, r, h] of [[0, north, 4.2, 17], [west, -1000, 4.2, 17], [east, -1000, 4.2, 17]]) {
      tapered(group, 3.8, 4.8, h, 10, wallMat, x, ground, z);
      cone(group, 5.2, 3.8, roofBlue, x, ground + h, z);
      addCollider(x, ground + h / 2, z, 4.8, h / 2, 4.8);
    }
    for (const x of [-36, 36]) {
      tapered(group, 3.4, 4.4, 24, 8, wallMat, x, ground, north);
      cone(group, 5.0, 3.6, roofRed, x, ground + 24, north);
      addCollider(x, ground + 12, north, 4.4, 12, 4.4);
    }

    for (const sx of [-1, 1]) {
      tapered(group, 4.2, 5.2, 18, 8, wallMat, sx * 12, ground, south);
      cone(group, 5.8, 4.0, roofRed, sx * 12, ground + 18, south);
      addCollider(sx * 12, ground + 9, south, 5.2, 9, 5.2);
    }
    box(group, gateHalf * 2 + 8, 6, 3.4, stoneDark, 0, ground + 11, south);
    box(group, gateHalf * 2, 1.0, 3.8, stoneDark, 0, ground + 10, south);


    for (let x = -halfX + 3; x <= halfX - 3; x += 4.5) {
      if (Math.abs(x) < gateHalf + 1) continue;
      box(group, 3.2, 1.2, 1.0, stoneDark, x, ground + wallH, south);
    }
    for (let x = -halfX + 3; x <= halfX - 3; x += 4.5) {
      box(group, 3.2, 1.2, 1.0, stoneDark, x, ground + wallH, north);
    }
    for (let z = south + 3; z <= north - 3; z += 4.5) {
      box(group, 1.0, 1.2, 3.2, stoneDark, west, ground + wallH, z);
      box(group, 1.0, 1.2, 3.2, stoneDark, east, ground + wallH, z);
    }
    for (let i = 0; i < 20; i++) {
      const z = south - 4 - i * 1.0;
      const y = ground + 0.45 + i * 0.48;
      box(group, 3.2, 0.35, 1.4, stoneDark, 20, y - 0.35, z);
      addPlatform(20, z, 2.0, y);
    }
    for (let x = -halfX + 2; x <= halfX - 2; x += 4) {
      if (Math.abs(x) < gateHalf + 2) continue;
      addPlatform(x, south, 3.0, wallTop);
    }
    for (let x = -halfX + 2; x <= halfX - 2; x += 4) addPlatform(x, north, 3.0, wallTop);
    for (let z = south + 4; z <= north - 4; z += 4) {
      addPlatform(west, z, 3.0, wallTop);
      addPlatform(east, z, 3.0, wallTop);
    }
    for (let z = -935; z <= south; z += 3) addPlatform(20, z, 2.5, wallTop);
    box(group, 4.5, 0.25, south + 935 + 2, stoneDark, 20, wallTop - 0.25, (-935 + south) / 2);

    landmark('principado_murallas', 'Murallas del Principado', 0, south, '#d8c8a0', false);
  }

  function buildCastleInteriors(castleRoot) {
    const courtyard = addGroup('castle_courtyard', castleRoot);
    box(courtyard, 140, 0.04, 170, stoneDark, 0, ground + 0.02, -1000);
    let group = addGroup('castle_keep', castleRoot);
    const keepX = 0;
    const keepZ = -1055;
    const keepH = 34;
    box(group, 23, keepH, 23, stone, keepX, ground, keepZ);
    addCollider(keepX - 8, ground + keepH / 2, keepZ, 4, keepH / 2, 12);
    addCollider(keepX + 8, ground + keepH / 2, keepZ, 4, keepH / 2, 12);
    addCollider(keepX, ground + keepH / 2, keepZ - 8, 12, keepH / 2, 4);
    addCollider(keepX, ground + keepH / 2, keepZ + 8, 12, keepH / 2, 4);
    box(group, 9, 8, 0.6, stoneDark, keepX, ground, keepZ + 11.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      tapered(group, 2.4, 3.1, 42, 8, stone, keepX + sx * 11, ground, keepZ + sz * 11);
      cone(group, 3.5, 3.0, roofRed, keepX + sx * 11, ground + 42, keepZ + sz * 11);
      addCollider(keepX + sx * 11, ground + 21, keepZ + sz * 11, 3.1, 21, 3.1);
    }
    box(group, 23.6, 0.8, 23.6, stoneDark, keepX, ground + keepH, keepZ);
    for (let x = -10; x <= 10; x += 3.3) {
      for (let z = -10; z <= 10; z += 3.3) {
        if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
        box(group, 1.4, 1.2, 1.4, stoneDark, keepX + x, ground + keepH + 0.8, keepZ + z);
      }
    }
    box(group, 3.2, 5.2, 0.2, woodDark, keepX, ground + 0.25, keepZ + 11.2);
    banner(group, keepX - 7, ground + 20, keepZ + 11.8, 2.2, 5.2, clothRed);
    banner(group, keepX + 7, ground + 20, keepZ + 11.8, 2.2, 5.2, clothBlue);

    group = addGroup('great_hall', castleRoot);
    const hallY = castleFloor;
    for (const sx of [-1, 1]) {
      table(group, sx * 8, hallY, -1008, 3.2, 9.5, wood);
      for (let i = 0; i < 4; i++) {
        bench(group, sx * 8 - 2.3, hallY, -1011 + i * 2.2, 3.0, wood, 0);
        bench(group, sx * 8 + 2.3, hallY, -1011 + i * 2.2, 3.0, wood, 0);
      }
    }
    fireplace(group, 0, hallY, -1019.0, 6.2, 0);
    for (const sx of [-1, 1]) {
      banner(group, sx * 16, hallY + 2.2, -1008, 2.0, 5.0, sx > 0 ? clothBlue : clothRed, Math.PI / 2);
      for (let i = 0; i < 2; i++) candle(group, sx * 6, hallY + 0.85, -1004 - i * 4, 0.5);
    }

    group = addGroup('noble_chamber', castleRoot);
    const lord = roomShell(group, 46, -1008, 18, 14, 6.4, 'west', stone, roofRed);
    bed(group, lord.x + 4.5, lord.floorY, lord.z - 2.5, 4.0, 6.5, woodDark, clothRed, 0);
    box(group, 4.2, 0.55, 6.8, clothRed, lord.x + 4.5, lord.floorY + 0.8, lord.z - 2.5);
    for (const sz of [-1, 1]) {
      box(group, 0.22, 4.8, 0.22, woodDark, lord.x + 2.4, lord.floorY + 0.9, lord.z - 2.5 + sz * 3.2);
      box(group, 0.22, 4.8, 0.22, woodDark, lord.x + 6.6, lord.floorY + 0.9, lord.z - 2.5 + sz * 3.2);
    }
    box(group, 5.2, 0.22, 3.2, woodDark, lord.x + 4.5, lord.floorY + 5.7, lord.z - 2.5);
    box(group, 5.4, 0.06, 3.4, clothGold, lord.x + 4.5, lord.floorY + 5.95, lord.z - 2.5);
    box(group, 5, 7.4, 0.3, wood, lord.x + 8.3, lord.floorY, lord.z + 2.8, Math.PI / 2);
    box(group, 4.0, 4.2, 0.15, clothBlue, lord.x + 8.5, lord.floorY + 1.2, lord.z + 2.8, Math.PI / 2);
    table(group, lord.x - 3.2, lord.floorY, lord.z + 3.0, 2.4, 1.5, wood);
    chest(group, lord.x - 4.8, lord.floorY, lord.z + 4.2, 1.2, woodDark, gold);
    box(group, 6.5, 0.06, 4.0, clothRed, lord.x + 0.5, lord.floorY + 0.02, lord.z, 0);

    group = addGroup('guest_chamber', castleRoot);
    const guest = roomShell(group, 46, -984, 16, 12, 6.0, 'west', stone, roofBlue);
    for (const sz of [-1, 1]) {
      bed(group, guest.x + 3.4, guest.floorY, guest.z + sz * 2.8, 3.4, 5.2, woodDark, clothBlue, 0);
      chest(group, guest.x - 4.0, guest.floorY, guest.z + sz * 3.2, 1.0, woodDark, gold);
    }
    table(group, guest.x - 3.6, guest.floorY, guest.z, 2.2, 1.4, wood);
    banner(group, guest.x + 7.6, guest.floorY + 1.3, guest.z, 1.8, 4.0, clothBlue, Math.PI / 2);

    group = addGroup('castle_chapel', castleRoot);
    const chapel = roomShell(group, -46, -1000, 18, 24, 7.2, 'east', stoneCold, roofBlue);
    box(group, 5.0, 1.2, 2.2, stoneDark, chapel.x - 5.0, chapel.floorY, chapel.z);
    box(group, 2.2, 4.0, 0.6, gold, chapel.x - 5.0, chapel.floorY + 1.2, chapel.z - 1.0);
    box(group, 1.2, 3.4, 0.4, gold, chapel.x - 5.0, chapel.floorY + 1.4, chapel.z + 0.4);
    for (let i = 0; i < 4; i++) {
      for (const sx of [-1, 1]) {
        bench(group, chapel.x + sx * 3.2, chapel.floorY, chapel.z - 6 + i * 3.2, 2.6, wood);
      }
    }
    for (let i = 0; i < 3; i++) {
      candle(group, chapel.x - 4.2, chapel.floorY + 1.2, chapel.z - 2 + i * 2.2, 0.5);
    }
    for (const sz of [-1, 1]) {
      box(group, 0.2, 5.2, 2.8, glass, chapel.x - 8.9, chapel.floorY + 1.0, chapel.z + sz * 6.0);
      cone(group, 0.5, 2.4, clothGold, chapel.x + 7.0, chapel.floorY, chapel.z + sz * 5.5);
    }
    banner(group, chapel.x + 8.8, chapel.floorY + 1.5, chapel.z, 2.0, 5.0, clothBlue, Math.PI / 2);

    group = addGroup('barracks', castleRoot);
    const barracks = roomShell(group, 46, -1040, 20, 12, 6.2, 'west', stone, roofRed);
    for (let i = 0; i < 4; i++) {
      bunk(group, barracks.x - 4.5, barracks.floorY, barracks.z - 3.5 + i * 2.3, 0);
      chest(group, barracks.x + 6.5, barracks.floorY, barracks.z - 3.0 + i * 2.0, 0.9, woodDark, iron);
    }
    table(group, barracks.x - 5.5, barracks.floorY, barracks.z + 3.8, 4.0, 1.4, wood);
    for (const sx of [-1, 1]) bench(group, barracks.x - 5.5 + sx * 2.8, barracks.floorY, barracks.z + 3.8, 2.0, wood, Math.PI / 2);
    banner(group, barracks.x + 9.0, barracks.floorY + 2.0, barracks.z, 2.0, 4.4, clothRed, Math.PI / 2);

    group = addGroup('armory', castleRoot);
    const armory = roomShell(group, 46, -1062, 18, 10, 5.6, 'west', stone, roofBlue);
    for (let i = 0; i < 5; i++) weaponRack(group, armory.x + 3.0, armory.floorY, armory.z - 3.6 + i * 1.8, Math.PI / 2);
    armorStand(group, armory.x - 5.2, armory.floorY, armory.z - 2.8, iron, clothBlue);
    armorStand(group, armory.x - 5.2, armory.floorY, armory.z + 1.0, iron, clothRed);
    for (let i = 0; i < 4; i++) box(group, 1.0, 0.2, 0.3, iron, armory.x - 3.5 + i * 1.1, armory.floorY + 0.8, armory.z + 3.4);
    chest(group, armory.x + 6.4, armory.floorY, armory.z + 3.2, 1.0, woodDark, iron);

    group = addGroup('dungeon', castleRoot);
    const dungeon = roomShell(group, -46, -1068, 16, 10, 4.4, 'east', stoneDark, stoneDark);
    for (let i = 0; i < 3; i++) {
      const cz = dungeon.z - 3.2 + i * 3.2;
      for (let k = 0; k < 5; k++) box(group, 0.08, 2.4, 0.08, iron, dungeon.x - 5.2, dungeon.floorY, cz - 1.2 + k * 0.6);
      box(group, 0.1, 0.12, 2.5, iron, dungeon.x - 5.2, dungeon.floorY + 1.3, cz);
      box(group, 0.1, 0.12, 2.5, iron, dungeon.x - 5.2, dungeon.floorY + 2.2, cz);
      box(group, 2.5, 0.12, 2.5, stoneDark, dungeon.x - 5.2, dungeon.floorY + 2.5, cz);
    }
    for (let i = 0; i < 4; i++) {
      box(group, 0.35, 0.12, 0.35, coalMat, dungeon.x + 3.0 + (i % 2) * 2.2, dungeon.floorY, dungeon.z - 2 + Math.floor(i / 2) * 3.5);
      box(group, 0.22, 0.55, 0.22, mat(0x2a2018), dungeon.x + 3.4 + (i % 2) * 2.2, dungeon.floorY, dungeon.z - 2 + Math.floor(i / 2) * 3.5);
    }
    table(group, dungeon.x + 4.8, dungeon.floorY, dungeon.z + 4.0, 2.4, 1.2, woodDark);
    candle(group, dungeon.x + 4.8, dungeon.floorY + 0.8, dungeon.z + 4.0, 0.4);

    group = addGroup('kitchen', castleRoot);
    const kitchen = roomShell(group, -46, -1018, 18, 12, 6.0, 'east', stone, roofRed);
    for (let i = 0; i < 2; i++) {
      box(group, 4.2, 3.2, 2.2, stoneDark, kitchen.x - 5.6, kitchen.floorY, kitchen.z - 3.0 + i * 6.0);
      box(group, 1.7, 1.2, 0.3, mat(0x16100c), kitchen.x - 5.6, kitchen.floorY + 0.8, kitchen.z - 3.0 + i * 6.0 + 1.1);
      sphere(group, 0.25, fireMat, kitchen.x - 5.6, kitchen.floorY + 1.0, kitchen.z - 3.0 + i * 6.0 + 1.25);
    }
    for (const sx of [-1, 1]) cauldron(group, kitchen.x + sx * 2.0, kitchen.floorY, kitchen.z + 3.8, iron);
    table(group, kitchen.x + 2.5, kitchen.floorY, kitchen.z - 1.0, 5.0, 2.0, wood);
    for (let i = 0; i < 4; i++) cyl(group, 0.13, 0.5, mat(0xc8c8b8), kitchen.x + 0.5 + i, kitchen.floorY + 0.8, kitchen.z - 1.0);
    banner(group, kitchen.x + 8.9, kitchen.floorY + 1.2, kitchen.z, 1.6, 3.8, clothGold, Math.PI / 2);

    group = addGroup('pantry_cellar', castleRoot);
    const pantry = roomShell(group, -46, -1034, 16, 10, 5.4, 'east', stone, roofRed);
    for (let i = 0; i < 5; i++) barrel(group, pantry.x - 5.0 + i * 1.4, pantry.floorY, pantry.z - 2.8, 0.9, wood, iron);
    for (let i = 0; i < 5; i++) barrel(group, pantry.x + 1.0 + (i % 3) * 1.3, pantry.floorY, pantry.z + 2.8, 0.9, wood, iron);
    sacks(group, pantry.x - 2.0, pantry.floorY, pantry.z + 2.0, mat(0xc8a868), 4);
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 3; k++) {
        box(group, 0.55, 0.7, 0.35, mat(0x2a4a2a), pantry.x + 3.5 + k * 0.7, pantry.floorY, pantry.z - 3.2 + i * 0.8);
      }
    }
    table(group, pantry.x - 2.5, pantry.floorY, pantry.z + 3.0, 3.0, 1.3, wood);

    group = addGroup('warehouses_granary', castleRoot);
    const store = roomShell(group, -46, -1052, 18, 12, 6.4, 'east', stone, roofRed);
    for (let i = 0; i < 8; i++) crate(group, store.x - 5.5 + (i % 4) * 3.2, store.floorY, store.z - 3.0 + Math.floor(i / 4) * 3.2, 1.0 + (i % 2) * 0.2, wood, rng() * 0.4);
    sacks(group, store.x + 4.5, store.floorY, store.z - 2.8, mat(0xd8c070), 5);
    sacks(group, store.x + 4.5, store.floorY, store.z + 2.8, mat(0xb89a50), 4);
    for (let i = 0; i < 4; i++) box(group, 0.12, 1.4, 0.12, woodDark, store.x + 1.0 + i * 1.2, store.floorY, store.z + 4.5);
    box(group, 4.8, 0.2, 1.2, wood, store.x + 2.0, store.floorY + 1.4, store.z + 4.2);
    banner(group, store.x + 8.9, store.floorY + 1.5, store.z, 1.8, 4.0, clothGreen, Math.PI / 2);

    group = addGroup('stables_well', castleRoot);
    const stable = roomShell(group, 46, -940, 22, 14, 5.4, 'west', wood, roofRed);
    box(group, 0.3, 3.0, stable.d - 2, woodDark, stable.x - 3.0, stable.floorY, stable.z);
    box(group, 0.3, 3.0, stable.d - 2, woodDark, stable.x + 3.0, stable.floorY, stable.z);
    for (let i = 0; i < 3; i++) {
      animal(group, stable.x - 7.0 + i * 7.0, stable.floorY, stable.z - 3.2, 0.4, i % 2 ? 0x8a5a34 : 0x9a7a50, 0x4a3020, 0x7a5232);
      box(group, 2.4, 0.25, 1.8, mat(0xd8b84a), stable.x - 7.0 + i * 7.0, stable.floorY, stable.z + 4.0);
      box(group, 2.4, 0.7, 0.3, woodDark, stable.x - 7.0 + i * 7.0, stable.floorY, stable.z + 4.8);
    }
    for (let i = 0; i < 3; i++) cyl(group, 0.75, 0.3, waterMat, stable.x + 5.0 - i * 4.0, stable.floorY + 0.7, stable.z + 6.0);
    for (let i = 0; i < 5; i++) box(group, 1.8, 0.6, 1.0, mat(0xd8b84a), stable.x - 8 + i * 4, stable.floorY, stable.z + 2.5);

    well(group, 20, -946, ground, stoneDark, wood, waterMat);
    landmark('principado_keep', 'Torre del Homenaje', 0, keepZ, '#d4b25a', true);
  }

  function buildMarketDistrict() {
    const marketRoot = addGroup('principality_market_district');
    let group = addGroup('market_square', marketRoot);
    const mx = 0;
    const mz = -865;
    box(group, 118, 0.08, 58, stoneDark, 0, ground + 0.02, -862, 0);
    cyl(group, 2.4, 1.0, stoneDark, mx, ground, mz);
    cyl(group, 1.9, 0.12, waterMat, mx, ground + 1.0, mz);
    cyl(group, 0.22, 4.8, stoneDark, mx, ground + 1.0, mz);
    cone(group, 3.2, 2.2, roofBlue, mx, ground + 5.8, mz);
    group = addGroup('market_stalls', marketRoot);
    const stallColors = [0xb84a6a, 0x4a7ac8, 0x4a9a6a, 0xc88a3a, 0x8a5ab8, 0xb85a4a, 0x3a8a9a, 0x9a7a32];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.22;
      stall(group, mx + Math.cos(a) * 20, mz + Math.sin(a) * 20, ground, stallColors[i % stallColors.length], wood);
    }

    group = addGroup('shop_blacksmith', marketRoot);
    const forge = roomShell(group, 48, -865, 18, 12, 6.2, 'west', stone, roofRed);
    box(group, 5.0, 2.0, 2.0, stoneDark, forge.x + 4.8, forge.floorY, forge.z - 2.5);
    box(group, 1.8, 0.8, 0.8, mat(0x16100c), forge.x + 4.8, forge.floorY + 0.5, forge.z - 2.5);
    sphere(group, 0.4, fireMat, forge.x + 4.8, forge.floorY + 1.0, forge.z - 2.5);
    // Sin PointLight decorativo en fragua: fireMat ya aporta el brillo cálido sin recompilar shaders.
    box(group, 1.4, 0.6, 0.6, iron, forge.x - 2.0, forge.floorY, forge.z - 1.0);
    box(group, 0.6, 0.8, 0.6, iron, forge.x - 2.0, forge.floorY + 0.6, forge.z - 1.0);
    for (let i = 0; i < 5; i++) box(group, 0.18, 1.1, 0.18, iron, forge.x + 5.5 + (i % 2) * 0.6, forge.floorY, forge.z + 0.5 + Math.floor(i / 2) * 0.8);
    for (let i = 0; i < 6; i++) box(group, 0.5, 0.7, 0.5, coalMat, forge.x - 5.0, forge.floorY, forge.z - 3.5 + i * 0.9);
    table(group, forge.x - 4.0, forge.floorY, forge.z + 3.0, 3.4, 1.5, wood);
    banner(group, forge.x + 8.9, forge.floorY + 1.4, forge.z, 1.8, 4.0, clothGold, Math.PI / 2);

    group = addGroup('workshops', marketRoot);
    const workshop = roomShell(group, -48, -865, 20, 12, 6.0, 'east', wood, roofBlue);
    for (let i = 0; i < 4; i++) {
      table(group, workshop.x - 5.0, workshop.floorY, workshop.z - 3.5 + i * 2.4, 3.8, 1.0, wood);
      box(group, 0.2, 0.15, 0.6, iron, workshop.x - 5.5 + i * 0.5, workshop.floorY + 0.9, workshop.z - 3.5 + i * 2.4);
    }
    for (let i = 0; i < 6; i++) box(group, 0.6, 1.2, 0.6, woodDark, workshop.x + 6.0, workshop.floorY, workshop.z - 4.0 + i * 1.4);
    for (let i = 0; i < 4; i++) cyl(group, 0.4, 0.8, mat(i % 2 ? 0x7a4a5a : 0x4a5a7a), workshop.x + 4.0 + (i % 2) * 1.2, workshop.floorY, workshop.z + 2.0 + Math.floor(i / 2) * 1.2);
    banner(group, workshop.x + 8.9, workshop.floorY + 1.5, workshop.z, 1.8, 4.0, clothGreen, Math.PI / 2);

    group = addGroup('livestock_pens', marketRoot);
    const penY = ground;
    box(group, 36, 0.1, 14, mat(0x9a8a62), 0, penY + 0.03, -832);
    for (let i = 0; i < 4; i++) {
      box(group, 36, 0.15, 0.15, woodDark, 0, penY + 0.9, -839 + i * 4.2);
      for (let k = 0; k < 13; k++) box(group, 0.12, 1.1, 0.12, woodDark, -18 + k * 3, penY, -839 + i * 4.2);
    }
    for (let i = 0; i < 2; i++) {
      animal(group, -10 + i * 8, penY, -832, 0.3, 0x8a5a34, 0x4a3020, 0x7a5232);
      animal(group, 12 + i * 5, penY, -835, 2.2, 0xd8d0c0, 0x6a5a4a, 0xd8d0c0);
    }
    for (let i = 0; i < 4; i++) chicken(group, -14 + i * 3, penY, -829, rng() * Math.PI * 2, 0xf0f0e8);
    for (let i = 0; i < 3; i++) animal(group, -2 + i * 4, penY, -826, 0.5, 0xb87a5a, 0x5a3a2a, 0xd8a080);
    for (let i = 0; i < 4; i++) box(group, 2.4, 0.25, 1.4, mat(0xd8b84a), -12 + i * 8, penY, -840);
    box(group, 8, 0.6, 5, wood, 0, penY + 0.1, -846);
    box(group, 9, 0.3, 6, roofRed, 0, penY + 2.7, -846);
    for (const sx of [-1, 1]) box(group, 0.2, 2.4, 0.2, wood, sx * 4, penY, -846);

    group = addGroup('bakery', marketRoot);
    const bakery = roomShell(group, -32, -888, 12, 8, 5.2, 'south', stone, roofRed);
    box(group, 3.2, 2.6, 2.0, stoneDark, bakery.x - 3.0, bakery.floorY, bakery.z - 1.8);
    box(group, 1.2, 0.8, 0.25, mat(0x1a100a), bakery.x - 3.0, bakery.floorY + 0.6, bakery.z - 0.8);
    for (let i = 0; i < 4; i++) box(group, 0.7, 0.3, 0.45, mat(0xc89a58), bakery.x + 1.0 + i * 0.8, bakery.floorY + 1.0, bakery.z - 2.5);
    table(group, bakery.x + 2.0, bakery.floorY, bakery.z + 1.0, 3.0, 1.2, wood);
    sacks(group, bakery.x - 4.0, bakery.floorY, bakery.z + 2.2, mat(0xd8c070), 3);

    group = addGroup('brewery', marketRoot);
    const brewery = roomShell(group, 0, -888, 14, 8, 5.4, 'south', wood, roofBlue);
    for (let i = 0; i < 4; i++) barrel(group, brewery.x - 4.5 + i * 2.2, brewery.floorY, brewery.z - 2.0, 1.1, wood, iron);
    for (let i = 0; i < 2; i++) cyl(group, 1.4, 2.0, woodDark, brewery.x - 3.0 + i * 5.0, brewery.floorY, brewery.z + 1.5);
    table(group, brewery.x, brewery.floorY, brewery.z + 2.6, 3.0, 1.2, wood);
    for (let i = 0; i < 6; i++) cyl(group, 0.12, 0.55, mat(0x3a6a3a), brewery.x - 2.5 + i * 0.8, brewery.floorY + 0.8, brewery.z + 2.6);

    group = addGroup('cheese_shop', marketRoot);
    const cheese = roomShell(group, 32, -888, 12, 8, 5.2, 'south', stone, roofRed);
    for (let i = 0; i < 4; i++) {
      cyl(group, 0.7, 0.6, mat(0xe0c070), cheese.x - 3.5 + i * 1.4, cheese.floorY, cheese.z - 1.8);
      cyl(group, 0.45, 0.4, mat(0xd0b060), cheese.x - 3.5 + i * 1.4, cheese.floorY + 0.6, cheese.z - 1.8);
    }
    for (let i = 0; i < 3; i++) box(group, 1.4, 0.18, 0.4, wood, cheese.x - 2.0 + i * 1.6, cheese.floorY + 1.6, cheese.z - 2.8);
    table(group, cheese.x, cheese.floorY, cheese.z + 1.8, 3.0, 1.2, wood);

    group = addGroup('orchards', marketRoot);
    for (const sx of [-1, 1]) {
      const ox = sx * 58;
      for (let i = 0; i < 4; i++) {
        for (let k = 0; k < 3; k++) {
          fruitTree(group, ox + (k - 1) * 4.0, -845 + (i - 1) * 4.0, ground, woodDark, mat(0x3f6a3a), mat(0xc84a3a));
        }
      }
      for (let i = 0; i < 4; i++) box(group, 12, 0.9, 0.12, woodDark, ox, ground, -853 + i * 4.0);
    }
    landmark('principado_mercado', 'Mercado del Principado', 0, -865, '#ffd166', false);
    landmark('principado_forja', 'Forja del Principado', 48, -865, '#ff9a4a', false);
    landmark('principado_corrales', 'Corrales del Principado', 0, -832, '#b8d88a', false);
  }

  function buildMagitechRing() {
    const darkMetal = mat(0x2b3038, { metalness: 0.75, roughness: 0.42, fog: false });
    const bronze = mat(0x8a5a2a, { metalness: 0.65, roughness: 0.45, fog: false });
    const cyan = mat(0x5a2222, { emissive: 0x2a0808, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.2, fog: false });
    const cyanBright = mat(0x7a3232, { emissive: 0x3a0c0c, emissiveIntensity: 0.4, roughness: 0.2, fog: false });
    const beaconCyan = new THREE.MeshBasicMaterial({ color: 0x2adfff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const beaconMid = new THREE.MeshBasicMaterial({ color: 0x7ff5ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const beaconCore = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

    const ringRoot = addGroup('magitech_ring');
    const ringY = 210;
    const ringZ = -1220;
    ringRoot.position.set(0, ringY, ringZ);
    const outer = addGroup('ring_outer', ringRoot);
    const inner = addGroup('ring_inner', ringRoot);
    const spokes = addGroup('ring_spokes', ringRoot);
    const pylons = addGroup('ring_pylons', ringRoot);

    const structuralLights = [
      {
        material: cyan,
        offColor: new THREE.Color(0x5a2222), onColor: new THREE.Color(0x27d6ff),
        offEmissive: new THREE.Color(0x2a0808), onEmissive: new THREE.Color(0x00b8ff),
        offIntensity: 0.25, onIntensity: 1.8
      },
      {
        material: cyanBright,
        offColor: new THREE.Color(0x7a3232), onColor: new THREE.Color(0xbffcff),
        offEmissive: new THREE.Color(0x3a0c0c), onEmissive: new THREE.Color(0x67f2ff),
        offIntensity: 0.4, onIntensity: 2.4
      }
    ];

    const part = (parent, w, h, d, material, x, y, z, rz = 0) => {
      const m = new THREE.Mesh(UNIT_BOX, material);
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      m.rotation.z = rz;
      m.castShadow = false;
      m.receiveShadow = false;
      parent.add(m);
      return m;
    };

    const buildRing = (parent, radius, count, thickness, depth) => {
      const step = (Math.PI * 2) / count;
      const width = step * radius * 0.82;
      for (let i = 0; i < count; i++) {
        const a = i * step;
        const cx = Math.cos(a) * radius;
        const cy = Math.sin(a) * radius;
        part(parent, width, thickness, depth, darkMetal, cx, cy, 0, a + Math.PI / 2);
        part(parent, width * 0.9, thickness * 0.34, depth * 1.12, bronze, cx, cy, 0, a + Math.PI / 2);
        const innerR = radius - thickness / 2 - 0.8;
        part(parent, width * 0.52, 1.5, depth * 1.06, cyan, Math.cos(a) * innerR, Math.sin(a) * innerR, 0, a + Math.PI / 2);
      }
      const glow = new THREE.Mesh(new THREE.TorusGeometry(radius - thickness / 2 - 1.1, 0.95, 8, 128), cyanBright);
      glow.castShadow = false;
      glow.receiveShadow = false;
      parent.add(glow);
    };

    const outerRadius = 170;
    const innerRadius = 118;
    buildRing(outer, outerRadius, 48, 14, 12);
    buildRing(inner, innerRadius, 36, 11, 10);

    const spokeCount = 16;
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const mid = (outerRadius + innerRadius) / 2;
      const length = outerRadius - innerRadius;
      part(spokes, length, 4.2, 7, darkMetal, Math.cos(a) * mid, Math.sin(a) * mid, 0, a);
      part(spokes, length * 0.84, 1.2, 7.6, cyan, Math.cos(a) * mid, Math.sin(a) * mid, 0, a);
      part(spokes, 7, 8, 9, bronze, Math.cos(a) * mid, Math.sin(a) * mid, 0, a);
    }

    for (const a of [0, Math.PI / 2, Math.PI]) {
      const px = Math.cos(a) * (outerRadius + 12);
      const py = Math.sin(a) * (outerRadius + 12);
      part(pylons, 34, 34, 24, darkMetal, px, py, 0, a + Math.PI / 2);
      part(pylons, 38, 10, 26, bronze, px, py, 0, a + Math.PI / 2);
      part(pylons, 12, 12, 27, cyan, px, py, 0, a + Math.PI / 2);
      const armLen = 48;
      const armR = outerRadius + 12 + armLen / 2;
      part(pylons, armLen, 10, 16, darkMetal, Math.cos(a) * armR, Math.sin(a) * armR, 0, a);
      part(pylons, armLen * 0.8, 2.2, 17, cyan, Math.cos(a) * armR, Math.sin(a) * armR, 0, a);
    }

    const missionLightsGroup = addGroup('ring_mission_lights', ringRoot);
    const missionLightRadius = (outerRadius + innerRadius) / 2;
    let missionLights = [];
    const lightOffColor = new THREE.Color(0x4a1c1c);
    const lightOnColor = new THREE.Color(0x2adfff);
    const lightOffEmissive = new THREE.Color(0x240606);
    const lightOnEmissive = new THREE.Color(0x2adfff);
    function rebuildMissionLights(total) {
      for (const light of missionLights) {
        missionLightsGroup.remove(light.mesh);
        light.material.dispose();
      }
      missionLights = [];
      const count = Math.max(1, Math.min(24, Math.round(Number(total) || 12)));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 - Math.PI / 2;
        const material = new THREE.MeshStandardMaterial({
          color: lightOffColor.clone(),
          emissive: lightOffEmissive.clone(),
          emissiveIntensity: 0.2,
          roughness: 0.28,
          metalness: 0.35,
          fog: false
        });
        const gem = new THREE.Mesh(UNIT_GEM, material);
        gem.position.set(Math.cos(a) * missionLightRadius, Math.sin(a) * missionLightRadius, 0);
        gem.scale.setScalar(4.8);
        gem.rotation.z = a;
        gem.castShadow = false;
        gem.receiveShadow = false;
        missionLightsGroup.add(gem);
        missionLights.push({ mesh: gem, material, on: i < haloProgress.completed, value: i < haloProgress.completed ? 1 : 0 });
      }
    }
    rebuildMissionLights(haloProgress.total);

    const beaconGroup = addGroup('energy_beacon');
    const beaconBase = ground + 38;
    const beaconHeight = 390;
    const beaconX = 0;
    const beaconZ = -1000;
    const addBeacon = (radius, material) => {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, beaconHeight, 24, 1, true), material);
      beam.position.set(beaconX, beaconBase + beaconHeight / 2, beaconZ);
      beam.castShadow = false;
      beam.receiveShadow = false;
      beaconGroup.add(beam);
      return beam;
    };
    addBeacon(8.5, beaconCyan);
    addBeacon(3.4, beaconMid);
    addBeacon(1.2, beaconCore);
    const baseGlow = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 10), beaconCyan.clone());
    baseGlow.position.set(beaconX, beaconBase + 1, beaconZ);
    baseGlow.castShadow = false;
    beaconGroup.add(baseGlow);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(14, 1.1, 8, 64), cyanBright);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.set(beaconX, beaconBase + 2, beaconZ);
    baseRing.castShadow = false;
    beaconGroup.add(baseRing);
    // Sin PointLight en faro: baseGlow y baseRing emisivos evitan recompilación global de shaders.
    const beaconLight = { intensity: 0, position: { set() {} } };

    const activatedNow = haloProgress.completed >= haloProgress.total;
    baseGlow.visible = activatedNow;
    baseRing.visible = activatedNow;
    beaconLight.intensity = activatedNow ? 2.4 : 0;

    // Respeta camera.far configurado por graphics.js (evita dibujar hasta 2200m fuera de la niebla).
    landmark('principado_anillo', 'Anillo del Eterno Ahora', 0, ringZ, '#5ee7ff', true);
    const state = {
      ringRoot,
      outer,
      inner,
      spokes,
      structuralLights,
      missionLightsGroup,
      lightOffColor,
      lightOnColor,
      lightOffEmissive,
      lightOnEmissive,
      get missionLights() { return missionLights; },
      beaconMaterials: [
        { material: beaconCyan, base: 0.18 },
        { material: beaconMid, base: 0.42 },
        { material: beaconCore, base: 0.9 }
      ],
      beaconLight,
      beaconLightBase: 2.4,
      baseGlow,
      baseRing,
      total: haloProgress.total,
      completed: haloProgress.completed,
      activated: activatedNow,
      activation: activatedNow ? 1 : 0,
      spin: activatedNow ? 1 : 0,
      setHaloProgress(nextCompleted, nextTotal) {
        const next = normalizeHaloProgress(
          { completed: nextCompleted, total: nextTotal != null ? nextTotal : state.total },
          state.total
        );
        const totalChanged = next.total !== state.total;
        haloProgress = next;
        state.total = next.total;
        state.completed = next.completed;
        if (totalChanged) rebuildMissionLights(next.total);
        for (let i = 0; i < missionLights.length; i++) missionLights[i].on = i < next.completed;
        state.activated = next.completed >= next.total;
        if (!state.activated) {
          state.activation = 0;
          state.spin = 0;
        }
        return { completed: next.completed, total: next.total };
      }
    };
    return state;
  }

  function buildPrincipadoExpansion() {
    buildMountainRanges();
    buildAtenuatasForest();
    buildRavineBridge();
    const castleRoot = addGroup('principality_castle');
    buildCastleDefenses(castleRoot);
    buildCastleInteriors(castleRoot);
    buildMarketDistrict();
    magitechState = buildMagitechRing();
  }

  buildPrincipadoExpansion();

  let time = 0;
  function update(dt) {
    const step = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    time += step;
    for (const item of forgeLights) {
      const flicker = 0.8 + Math.sin(time * 11 + item.phase) * 0.14 + Math.sin(time * 23 + item.phase * 2) * 0.06;
      item.light.intensity = item.base * Math.max(0.55, flicker);
    }
    if (magitechState) {
      const s = magitechState;
      const doneCount = s.missionLights ? s.missionLights.filter((l) => l.on).length : 0;
      const totalCount = (s.missionLights && s.missionLights.length) || 1;
      const progressRatio = s.activated ? 1 : Math.max(0, Math.min(1, doneCount / totalCount));
      // Secuencia de tensión mágica: anticipación -> encendido -> tambaleo -> giro majestuoso
      let pulseBoost = 0;
      let wobbleX = 0;
      let wobbleY = 0;
      let spinBonus = 0;
      if (s.wakeTimer > 0) {
        s.wakeElapsed = (s.wakeElapsed || 0) + step;
        s.wakeTimer = Math.max(0, s.wakeTimer - step);
        const t = s.wakeElapsed;
        const dur = Math.max(0.5, s.wakeDuration || 6.0);
        const norm = Math.min(1, t / dur);
        if (norm < 0.34) {
          // Fase 1: tensión creciente (brillo azul sube lentamente)
          pulseBoost = (norm / 0.34) * 0.45;
        } else if (norm < 0.62) {
          // Fase 2: ignición + tambaleo mecánico delicado del anillo gigante
          const wt = (norm - 0.34) / 0.28;
          const env = Math.sin(wt * Math.PI) * (1 - wt * 0.35);
          pulseBoost = 0.85 * env + 0.35;
          wobbleX = Math.sin(t * 24) * 0.035 * env;
          wobbleY = Math.cos(t * 19) * 0.028 * env;
          spinBonus = 0.015 * wt;
        } else {
          // Fase 3: liberación suave hacia el giro constante
          const rt = (norm - 0.62) / 0.38;
          pulseBoost = 0.35 * (1 - rt);
          spinBonus = 0.02 * (1 - rt * 0.4);
        }
      }
      // Cada misión completada ilumina un poco más en azul y acelera suavemente el giro (sin exagerar).
      const targetActivation = Math.min(1, (s.activated ? 1 : progressRatio) + pulseBoost * 0.38);
      s.activation += (targetActivation - s.activation) * Math.min(1, step * 1.4);
      if (s.activation < 0.001 && targetActivation === 0) s.activation = 0;
      const targetSpin = (progressRatio > 0 ? (0.18 + progressRatio * 0.82) : 0) + (pulseBoost > 0.2 ? 0.14 : 0);
      s.spin += (targetSpin - s.spin) * Math.min(1, step * 0.9);
      const spinSpeed = s.spin * 0.095 + spinBonus;
      if (s.ringRoot) {
        s.ringRoot.rotation.z += step * spinSpeed * 0.35;
        s.ringRoot.rotation.x = wobbleX;
        s.ringRoot.rotation.y = wobbleY;
      }
      if (s.outer) s.outer.rotation.z += step * spinSpeed * 0.8;
      if (s.inner) s.inner.rotation.z -= step * spinSpeed;
      if (s.missionLightsGroup) s.missionLightsGroup.rotation.z += step * spinSpeed * 0.45;
      const pulse = 0.85 + Math.sin(time * 1.25) * 0.15;
      const activation = Math.min(1.25, s.activation + pulseBoost * 0.25);
      for (const entry of s.structuralLights) {
        const material = entry.material;
        material.color.copy(entry.offColor).lerp(entry.onColor, activation);
        material.emissive.copy(entry.offEmissive).lerp(entry.onEmissive, activation);
        material.emissiveIntensity = (entry.offIntensity + (entry.onIntensity - entry.offIntensity) * activation) * (0.85 + 0.15 * pulse);
      }
      for (const light of s.missionLights) {
        const target = light.on ? 1 : 0;
        light.value += (target - light.value) * Math.min(1, step * 6);
        if (light.value < 0.001 && !light.on) light.value = 0;
        if (light.value > 0.999 && light.on) light.value = 1;
        light.material.color.copy(s.lightOffColor).lerp(s.lightOnColor, light.value);
        light.material.emissive.copy(s.lightOffEmissive).lerp(s.lightOnEmissive, light.value);
        light.material.emissiveIntensity = 0.18 + light.value * (1.8 + Math.sin(time * 3 + light.mesh.rotation.z) * 0.25);
      }
      for (const entry of s.beaconMaterials) {
        entry.material.opacity = entry.base * activation * (0.8 + 0.2 * pulse);
      }
      if (s.baseGlow) {
        s.baseGlow.visible = activation > 0.02;
        s.baseGlow.material.opacity = 0.18 * activation * pulse;
      }
      if (s.baseRing) s.baseRing.visible = activation > 0.02;
      if (s.beaconLight) s.beaconLight.intensity = s.beaconLightBase * activation * pulse;
    }
    // Respeta camera.far configurado por graphics.js (evita expandir el frustum a 2200m cada frame).
  }

  function dispose() {
    scene.remove(group);
    group.traverse((child) => {
      if (child.geometry && child.geometry !== UNIT_BOX && child.geometry !== UNIT_CYL && child.geometry !== UNIT_CONE && child.geometry !== UNIT_SPHERE && child.geometry !== UNIT_ROCK && child.geometry !== UNIT_GEM) {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
    for (const c of addedColliders) {
      const i = world.staticColliders.indexOf(c);
      if (i >= 0) world.staticColliders.splice(i, 1);
    }
    for (const p of addedPlatforms) {
      const i = world.staticPlatforms.indexOf(p);
      if (i >= 0) world.staticPlatforms.splice(i, 1);
    }
    for (const lm of addedLandmarks) {
      if (terrain.landmarks) {
        const i = terrain.landmarks.findIndex((l) => l.id === lm.id);
        if (i >= 0) terrain.landmarks.splice(i, 1);
      }
      if (world.landmarks) {
        const i = world.landmarks.findIndex((l) => l.id === lm.id);
        if (i >= 0) world.landmarks.splice(i, 1);
      }
    }
    delete terrain.principadoZone;
    magitechState = null;
  }

  terrain.principadoZone = {
    center: { x: 0, z: -990 },
    contains(x, z, pad = 0) {
      return x >= -600 - pad && x <= 600 + pad && z >= -1170 - pad && z <= -815 + pad;
    }
  };

  return {
    group,
    update,
    dispose,
    colliders: addedColliders,
    platforms: addedPlatforms,
    landmarks: addedLandmarks,
    center: { x: CX, z: CZ },
    get halo() { return magitechState; },
    getHaloProgress() {
      return magitechState ? { completed: magitechState.completed, total: magitechState.total } : null;
    },
    setHaloProgress(completed, total) {
      if (magitechState && typeof magitechState.setHaloProgress === 'function') {
        return magitechState.setHaloProgress(completed, total);
      }
      return null;
    },
    getRingTarget() {
      if (!magitechState || !magitechState.ringRoot) return { x: 0, y: 210, z: -1220, radius: 130 };
      const p = magitechState.ringRoot.position;
      return { x: p.x, y: p.y, z: p.z, radius: 130 };
    },
    triggerRingAwakeningPulse(durationSec = 6.2) {
      if (!magitechState) return false;
      magitechState.wakeDuration = Math.max(1.5, Number(durationSec) || 6.2);
      magitechState.wakeElapsed = 0;
      magitechState.wakeTimer = magitechState.wakeDuration;
      return true;
    }
  };
}
