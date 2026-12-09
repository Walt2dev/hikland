import * as THREE from 'three';
import { makeMeshHeightSampler, mulberry32 } from './terrain.js';
import { createMesaProfile } from './terracedRidgeProfile.js';
import { MESA_FOODS } from './shopCatalogs.js?v=20261219plantcard';

const MESA_FOOD_BY_ID = new Map(MESA_FOODS.map((item) => [item.id, item]));

const TAU = Math.PI * 2;

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function boxCollider(x, y, z, halfX, halfY, halfZ) {
  return {
    min: new THREE.Vector3(x - halfX, y - halfY, z - halfZ),
    max: new THREE.Vector3(x + halfX, y + halfY, z + halfZ)
  };
}

function makeWaterTexture(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8fd7ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const rng = mulberry32(seed >>> 0);
  for (let i = 0; i < 90; i++) {
    const x = rng() * canvas.width;
    const w = 0.6 + rng() * 3.2;
    const y = rng() * canvas.height;
    const h = 20 + rng() * 120;
    const alpha = 0.08 + rng() * 0.42;
    const light = rng() > 0.55;
    ctx.fillStyle = light ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(40,140,200,' + (alpha * 0.8) + ')';
    ctx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 26; i++) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    const r = 1 + rng() * 3;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + rng() * 0.35) + ')';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

function makeRingSectorGeometry(inner, outer, start, end, segments) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const a = start + (end - start) * (i / segments);
    const c = Math.cos(a);
    const s = Math.sin(a);
    positions.push(c * inner, 0, s * inner, c * outer, 0, s * outer);
    uvs.push(i / segments, 0, i / segments, 1);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeSlantedFallGeometry(angle, halfAngle, topR, bottomR, topY, bottomY, segments = 18) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = angle - halfAngle + halfAngle * 2 * t;
    const c = Math.cos(a);
    const s = Math.sin(a);
    positions.push(c * topR, topY, s * topR, c * bottomR, bottomY, s * bottomR);
    uvs.push(t, 1, t, 0);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createTerracedRidge({ scene, terrain, world, config = {} }) {
  if (!scene || !terrain || !world) throw new Error('createTerracedRidge requires scene, terrain and world');
  const profile = createMesaProfile(config);
  const cfg = profile.config;
  const cx = profile.center.x;
  const cz = profile.center.z;
  const group = new THREE.Group();
  group.name = 'mesa_pilot';
  scene.add(group);

  const originalHeightAt = terrain.heightAt;
  const baseHeightAt = terrain.heightAt.bind(terrain);
  const originalColorAt = terrain.regionColorAt;
  const baseColorAt = terrain.regionColorAt ? terrain.regionColorAt.bind(terrain) : null;
  const pilotSampler = makeMeshHeightSampler((x, z) => profile.modifyHeight(x, z, baseHeightAt(x, z)));
  terrain.heightAt = (x, z) => (profile.insideBounds(x, z) ? pilotSampler(x, z) : baseHeightAt(x, z));
  if (originalColorAt) {
    terrain.regionColorAt = (x, z) => (profile.insideBounds(x, z) ? profile.colorAt(x, z, baseColorAt(x, z)) : baseColorAt(x, z));
  }
  terrain.pilotZone = {
    center: { ...profile.center },
    radius: profile.zoneRadius,
    contains: profile.contains
  };

  const addedColliders = [];
  const foamMeshes = [];
  const torchLights = [];
  const torchFlames = [];
  const waterTexture = makeWaterTexture(terrain.seedHash ^ 0x51ed270b);
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x7a7163, flatShading: true });
  const stoneDarkMat = new THREE.MeshLambertMaterial({ color: 0x5f584d, flatShading: true });
  const damMat = new THREE.MeshLambertMaterial({ color: 0x807767, flatShading: true });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7a5732 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x6e6657, flatShading: true });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x466f3c, flatShading: true });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3f26 });
  const fallMat = new THREE.MeshBasicMaterial({
    map: waterTexture,
    color: 0xcdefff,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: waterTexture,
    color: 0x9fdfff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf2ffff,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const soilMat = new THREE.MeshLambertMaterial({ color: 0x503a26, flatShading: true });
  const soilDarkMat = new THREE.MeshLambertMaterial({ color: 0x382618, flatShading: true });
  const borderMat = new THREE.MeshLambertMaterial({ color: 0x6b5134, flatShading: true });
  const dirtMat = new THREE.MeshLambertMaterial({ color: 0x6d5438 });
  const grassMat = new THREE.MeshLambertMaterial({ color: 0x5f8848, flatShading: true });
  const cornStalkMat = new THREE.MeshLambertMaterial({ color: 0x5f7f3a, flatShading: true });
  const cornMat = new THREE.MeshLambertMaterial({ color: 0xe0b23a, flatShading: true });
  const pumpkinMat = new THREE.MeshLambertMaterial({ color: 0xd7802c, flatShading: true });
  const pumpkinStemMat = new THREE.MeshLambertMaterial({ color: 0x5a6b2e, flatShading: true });
  const berryLeafMat = new THREE.MeshLambertMaterial({ color: 0x3f6b3c, flatShading: true });
  const berryMat = new THREE.MeshLambertMaterial({ color: 0xb83246, flatShading: true });
  const berryBlueMat = new THREE.MeshLambertMaterial({ color: 0x4d5fb8, flatShading: true });
  const mushroomStemMat = new THREE.MeshLambertMaterial({ color: 0xe0cba1, flatShading: true });
  const mushroomCapMat = new THREE.MeshLambertMaterial({ color: 0x8a5a36, flatShading: true });
  const torchWoodMat = new THREE.MeshLambertMaterial({ color: 0x5a3a24, flatShading: true });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb15a, transparent: true, opacity: 0.95, toneMapped: false });
  const rugMat = new THREE.MeshLambertMaterial({ color: 0x8a3a6a, flatShading: true });
  const caveCatMat = new THREE.MeshLambertMaterial({ color: 0x6f6a63, flatShading: true });
  const canvasMat = new THREE.MeshLambertMaterial({ color: 0xf3e6c8, flatShading: true });

  const landmarkAngle = profile.gapCenter;
  const landmarkRadius = cfg.midInner + 18;
  const landmarkX = cx + Math.cos(landmarkAngle) * landmarkRadius;
  const landmarkZ = cz + Math.sin(landmarkAngle) * landmarkRadius;
  const addedLandmark = {
    id: 'pilot_mesas',
    name: 'Mesetas del Agua',
    x: landmarkX,
    z: landmarkZ,
    color: '#8fd0ff',
    main: true,
    wonder: true,
    region: 'vida'
  };
  if (Array.isArray(terrain.landmarks) && !terrain.landmarks.some((l) => l.id === addedLandmark.id)) {
    terrain.landmarks.push(addedLandmark);
  }
  if (Array.isArray(world.landmarks) && !world.landmarks.some((l) => l.id === addedLandmark.id)) {
    world.landmarks.push({ id: addedLandmark.id, name: addedLandmark.name, x: landmarkX, z: landmarkZ, r: 34 });
  }
  const kattiSpot = {
    x: cx + Math.cos(cfg.pathAngle) * 66.1,
    z: cz + Math.sin(cfg.pathAngle) * 66.1,
    y: cfg.pathFloor + 0.02,
    yaw: Math.atan2(-Math.cos(cfg.pathAngle), -Math.sin(cfg.pathAngle))
  };
  const kattiLandmark = {
    id: 'katti_cave',
    name: 'Caverna de Katti',
    x: kattiSpot.x,
    z: kattiSpot.z,
    color: '#ff9ad5',
    wonder: true,
    region: 'ensenarua'
  };
  if (Array.isArray(terrain.landmarks) && !terrain.landmarks.some((l) => l.id === kattiLandmark.id)) {
    terrain.landmarks.push(kattiLandmark);
  }
  if (Array.isArray(world.landmarks) && !world.landmarks.some((l) => l.id === kattiLandmark.id)) {
    world.landmarks.push({ id: kattiLandmark.id, name: kattiLandmark.name, x: kattiSpot.x, z: kattiSpot.z, r: 18 });
  }

  function pushCollider(collider) {
    addedColliders.push(collider);
    world.staticColliders.push(collider);
  }

  function radialPoint(radius, angle) {
    return { x: cx + Math.cos(angle) * radius, z: cz + Math.sin(angle) * radius };
  }

  function addFall(opts) {
    const geo = makeSlantedFallGeometry(
      opts.angle,
      opts.halfAngle,
      opts.topR,
      opts.bottomR,
      opts.topY,
      opts.bottomY
    );
    const mat = fallMat.clone();
    mat.opacity = opts.opacity == null ? 0.82 : opts.opacity;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, 0, cz);
    mesh.renderOrder = 2;
    group.add(mesh);
    return mesh;
  }

  function addPoolDisc(radius, y, center, opacity = 0.72) {
    const geo = new THREE.CircleGeometry(radius, 40);
    geo.rotateX(-Math.PI / 2);
    const mat = poolMat.clone();
    mat.opacity = opacity;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(center.x, y, center.z);
    mesh.renderOrder = 1;
    group.add(mesh);
    return mesh;
  }

  function addFoamRing(radius, y, center, opacity = 0.6, thickness = 0.9) {
    const geo = new THREE.RingGeometry(Math.max(0.1, radius - thickness), radius, 40);
    geo.rotateX(-Math.PI / 2);
    const mat = foamMat.clone();
    mat.opacity = opacity;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(center.x, y, center.z);
    mesh.renderOrder = 3;
    group.add(mesh);
    foamMeshes.push({ mesh, base: 1, phase: Math.random() * TAU });
    return mesh;
  }

  function addLadder({ angle, faceRadius, climbRadius, baseY, topY, exit = 0.75, radius = 1.35 }) {
    const face = radialPoint(faceRadius, angle);
    const climb = radialPoint(climbRadius == null ? faceRadius - 0.2 : climbRadius, angle);
    const height = topY - baseY;
    const ladderGroup = new THREE.Group();
    ladderGroup.position.set(face.x, 0, face.z);
    ladderGroup.rotation.y = angle - Math.PI / 2;
    const railGeo = new THREE.BoxGeometry(0.1, height, 0.1);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, woodMat);
      rail.position.set(side * 0.32, baseY + height / 2, 0);
      ladderGroup.add(rail);
    }
    const rungGeo = new THREE.BoxGeometry(0.76, 0.08, 0.08);
    const rungCount = Math.max(2, Math.floor(height / 0.48));
    for (let i = 0; i < rungCount; i++) {
      const rung = new THREE.Mesh(rungGeo, woodMat);
      rung.position.set(0, baseY + 0.36 + i * 0.48, 0);
      ladderGroup.add(rung);
    }
    group.add(ladderGroup);
    const collider = boxCollider(climb.x, (baseY + topY) / 2, climb.z, 0.3, Math.max(0.4, height / 2), 0.3);
    collider.climb = {
      x: climb.x,
      z: climb.z,
      baseY,
      topY,
      inX: Math.cos(angle),
      inZ: Math.sin(angle),
      exit,
      radius
    };
    pushCollider(collider);
    return collider;
  }

  function addRimWalls(radius, minY, maxY, options = {}) {
    const step = options.step || 0.032;
    const half = options.half || 1.25;
    const minMask = options.minMask == null ? 0.55 : options.minMask;
    const skip = options.skip || [];
    for (let a = -Math.PI; a <= Math.PI; a += step) {
      if (profile.angularMask(a) < minMask) continue;
      if (skip.some((s) => Math.abs(angleDelta(a, s.angle)) < s.half)) continue;
      const p = radialPoint(radius, a);
      pushCollider(boxCollider(p.x, (minY + maxY) / 2, p.z, half, (maxY - minY) / 2, half));
    }
  }

  function addGuardRail() {
    const start = cfg.pathAngle - cfg.pathHalf + 0.035;
    const end = cfg.pathAngle + cfg.pathHalf - 0.035;
    const step = 0.022;
    for (let a = start; a <= end; a += step) {
      if (Math.abs(angleDelta(a, cfg.pathAngle - cfg.pathHalf * 0.62)) < 0.045) continue;
      if (Math.abs(angleDelta(a, cfg.pathAngle + cfg.pathHalf * 0.62)) < 0.045) continue;
      const p = radialPoint(cfg.guardRailR, a);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.0, 0.5), stoneDarkMat);
      rail.position.set(p.x, cfg.pathFloor + 0.5, p.z);
      rail.rotation.y = a - Math.PI / 2;
      group.add(rail);
      pushCollider(boxCollider(p.x, cfg.pathFloor + 0.55, p.z, 0.75, 0.62, 0.35));
    }
  }

  function addPathUpperWall() {
    const start = cfg.pathAngle - cfg.pathHalf + 0.02;
    const end = cfg.pathAngle + cfg.pathHalf - 0.02;
    const step = 0.025;
    for (let a = start; a <= end; a += step) {
      if (Math.abs(angleDelta(a, cfg.pathAngle - cfg.pathHalf * 0.62)) < 0.06) continue;
      if (Math.abs(angleDelta(a, cfg.pathAngle + cfg.pathHalf * 0.62)) < 0.06) continue;
      const p = radialPoint(68.0, a);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 0.8), stoneDarkMat);
      wall.position.set(p.x, cfg.pathFloor + 2.6, p.z);
      wall.rotation.y = a - Math.PI / 2;
      group.add(wall);
      pushCollider(boxCollider(p.x, cfg.pathFloor + 2.6, p.z, 0.9, 2.6, 0.5));
    }
  }

  function addPathLowerWall() {
    const start = cfg.pathAngle - cfg.pathHalf - 0.01;
    const end = cfg.pathAngle + cfg.pathHalf + 0.01;
    const step = 0.025;
    for (let a = start; a <= end; a += step) {
      const p = radialPoint(60.2, a);
      pushCollider(boxCollider(p.x, 1.2, p.z, 0.7, 4.7, 0.7));
    }
  }

  function addDam() {
    const start = cfg.waterfallAngle - cfg.damHalf;
    const end = cfg.waterfallAngle + cfg.damHalf;
    const segments = 16;
    for (let i = 0; i < segments; i++) {
      const a0 = start + (end - start) * (i / segments);
      const a1 = start + (end - start) * ((i + 1) / segments);
      const mid = (a0 + a1) / 2;
      const p = radialPoint(cfg.damR, mid);
      const len = Math.abs(angleDelta(a0, a1)) * cfg.damR + 0.5;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 3.1, 1.5), damMat);
      wall.position.set(p.x, cfg.topHeight + 1.55, p.z);
      wall.rotation.y = mid - Math.PI / 2;
      group.add(wall);
      pushCollider(boxCollider(p.x, cfg.topHeight + 1.55, p.z, len / 2 + 0.2, 1.65, 1.0));
      const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 2.0), stoneDarkMat);
      cap.position.set(p.x, cfg.topHeight + 3.2, p.z);
      cap.rotation.y = mid - Math.PI / 2;
      group.add(cap);
    }
    for (const side of [-1, 1]) {
      const a = cfg.waterfallAngle + side * cfg.damHalf;
      const p = radialPoint(cfg.damR, a);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.4, 2.6), stoneMat);
      tower.position.set(p.x, cfg.topHeight + 2.2, p.z);
      tower.rotation.y = a;
      group.add(tower);
      pushCollider(boxCollider(p.x, cfg.topHeight + 2.2, p.z, 1.5, 2.2, 1.5));
    }
    const gate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 1.8), stoneDarkMat);
    const gp = radialPoint(cfg.damR + 0.2, cfg.waterfallAngle);
    gate.position.set(gp.x, cfg.topHeight + 1.2, gp.z);
    gate.rotation.y = cfg.waterfallAngle - Math.PI / 2;
    group.add(gate);
  }

  function addDecor() {
    const rng = mulberry32((terrain.seedHash ^ 0x7f4a7c15) >>> 0);
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockCount = 54;
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const e = new THREE.Euler();
    let placed = 0;
    let guard = 0;
    while (placed < rockCount && guard++ < 900) {
      const angle = rng() * TAU;
      const band = rng();
      const radius = band < 0.5 ? 68 + rng() * 30 : 106 + rng() * 36;
      if (Math.abs(angleDelta(angle, cfg.pathAngle)) < cfg.pathHalf + 0.08 && radius < 78) continue;
      if (Math.abs(angleDelta(angle, cfg.waterfallAngle)) < cfg.damHalf + 0.06) continue;
      if (Math.abs(angleDelta(angle, 0.9)) < 0.08) continue;
      const worldPos = radialPoint(radius, angle);
      const y = terrain.heightAt(worldPos.x, worldPos.z);
      if (!Number.isFinite(y) || y < 2) continue;
      const scale = 0.35 + rng() * 1.35;
      p.set(worldPos.x, y + scale * 0.35, worldPos.z);
      e.set(rng() * 0.4, rng() * TAU, rng() * 0.4);
      q.setFromEuler(e);
      s.set(scale * (0.8 + rng() * 0.5), scale * (0.6 + rng() * 0.4), scale * (0.8 + rng() * 0.5));
      m.compose(p, q, s);
      rocks.setMatrixAt(placed++, m);
    }
    rocks.count = placed;
    rocks.instanceMatrix.needsUpdate = true;
    group.add(rocks);

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.4, 6);
    const leafGeo = new THREE.ConeGeometry(1.05, 2.4, 7);
    for (let i = 0; i < 14; i++) {
      const angle = rng() * TAU;
      const radius = 108 + rng() * 30;
      if (Math.abs(angleDelta(angle, cfg.waterfallAngle)) < cfg.damHalf + 0.12) continue;
      if (Math.abs(angleDelta(angle, 1.7)) < 0.1) continue;
      const worldPos = radialPoint(radius, angle);
      const y = terrain.heightAt(worldPos.x, worldPos.z);
      if (!Number.isFinite(y) || y < 15) continue;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.7;
      const crown = new THREE.Mesh(leafGeo, leafMat);
      crown.position.y = 2.1;
      tree.add(trunk, crown);
      tree.position.set(worldPos.x, y, worldPos.z);
      const sc = 0.7 + rng() * 0.6;
      tree.scale.setScalar(sc);
      group.add(tree);
    }
  }

  function buildCornCrop() {
    const crop = new THREE.Group();
    const stalkGeo = new THREE.CylinderGeometry(0.028, 0.04, 1.35, 5);
    for (let i = 0; i < 3; i++) {
      const stalk = new THREE.Mesh(stalkGeo, cornStalkMat);
      stalk.position.set((i - 1) * 0.12, 0.675, (i % 2) * 0.1);
      stalk.rotation.z = (i - 1) * 0.08;
      crop.add(stalk);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 4), cornStalkMat);
      leaf.position.set(stalk.position.x + 0.12, 0.75 + i * 0.15, stalk.position.z);
      leaf.rotation.z = -0.7;
      crop.add(leaf);
      if (i < 2) {
        const cob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), cornMat);
        cob.scale.set(0.8, 1.9, 0.8);
        cob.position.set(stalk.position.x + 0.08, 0.65 + i * 0.18, stalk.position.z + 0.08);
        crop.add(cob);
      }
    }
    return crop;
  }

  function buildPumpkinCrop() {
    const crop = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 7), pumpkinMat);
    body.scale.set(1.15, 0.7, 1.15);
    body.position.y = 0.32;
    crop.add(body);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 5), pumpkinStemMat);
    stem.position.y = 0.66;
    crop.add(stem);
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), berryLeafMat);
      leaf.scale.set(1, 0.2, 0.6);
      leaf.position.set(side * 0.26, 0.24, 0.12);
      leaf.rotation.z = side * 0.4;
      crop.add(leaf);
    }
    return crop;
  }

  function buildBerryCrop() {
    const crop = new THREE.Group();
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), berryLeafMat);
    bush.scale.set(1.1, 0.9, 1.1);
    bush.position.y = 0.38;
    crop.add(bush);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), i % 3 === 0 ? berryBlueMat : berryMat);
      berry.position.set(Math.cos(a) * 0.28, 0.5 + Math.sin(i * 2.1) * 0.12, Math.sin(a) * 0.28);
      crop.add(berry);
    }
    return crop;
  }

  function buildMushroomCrop() {
    const crop = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.28, 6), mushroomStemMat);
    stem.position.y = 0.14;
    crop.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 5, 0, TAU, 0, Math.PI / 2), mushroomCapMat);
    cap.position.y = 0.28;
    cap.scale.y = 0.7;
    crop.add(cap);
    return crop;
  }

  function buildCrop(foodId) {
    if (foodId === 'mazorca_meseta') return buildCornCrop();
    if (foodId === 'calabaza_acantilado') return buildPumpkinCrop();
    if (foodId === 'bayas_meseta') return buildBerryCrop();
    return buildMushroomCrop();
  }

  const foodNodes = [];
  let farmClock = 0;

  function addFarm() {
    const farmAngle = 1.8;
    const gap = profile.gapCenter;
    const trailGeo = makeRingSectorGeometry(69.2, 72.0, gap + 1.05, gap + TAU - 1.05, 96);
    const trail = new THREE.Mesh(trailGeo, dirtMat);
    trail.position.set(cx, cfg.midHeight + 0.03, cz);
    trail.receiveShadow = true;
    group.add(trail);

    const plots = [
      { angle: farmAngle - 0.2, foods: ['mazorca_meseta', 'mazorca_meseta', 'mazorca_meseta'] },
      { angle: farmAngle, foods: ['calabaza_acantilado', 'hongo_terraza', 'calabaza_acantilado'] },
      { angle: farmAngle + 0.2, foods: ['bayas_meseta', 'bayas_meseta', 'bayas_meseta'] }
    ];
    for (const plot of plots) {
      const pos = radialPoint(78, plot.angle);
      const y = terrain.heightAt(pos.x, pos.z);
      const bed = new THREE.Group();
      bed.position.set(pos.x, y, pos.z);
      bed.rotation.y = plot.angle - Math.PI / 2;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 2.0), soilMat);
      soil.position.y = 0.07;
      soil.receiveShadow = true;
      bed.add(soil);
      const borderLong = new THREE.BoxGeometry(3.05, 0.2, 0.16);
      const borderEnd = new THREE.BoxGeometry(0.16, 0.2, 2.0);
      for (const side of [-1, 1]) {
        const long = new THREE.Mesh(borderLong, borderMat);
        long.position.set(0, 0.1, side * 1.0);
        bed.add(long);
        const end = new THREE.Mesh(borderEnd, borderMat);
        end.position.set(side * 1.45, 0.1, 0);
        bed.add(end);
      }
      for (const z of [-0.55, 0, 0.55]) {
        const row = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.03, 0.09), soilDarkMat);
        row.position.set(0, 0.16, z);
        bed.add(row);
      }
      group.add(bed);
      bed.updateMatrixWorld(true);
      const localXs = [-0.8, 0, 0.8];
      plot.foods.forEach((foodId, index) => {
        const food = MESA_FOOD_BY_ID.get(foodId);
        const crop = buildCrop(foodId);
        crop.position.set(localXs[index], 0.16, 0.15);
        crop.rotation.y = (index * 1.7) % TAU;
        bed.add(crop);
        bed.updateMatrixWorld(true);
        const wp = new THREE.Vector3();
        crop.getWorldPosition(wp);
        foodNodes.push({
          id: foodId,
          name: food ? food.name : foodId,
          x: wp.x,
          y: wp.y,
          z: wp.z,
          group: crop,
          ready: true,
          respawnAt: 0,
          grow: 1,
          phase: index * 1.7 + plot.angle
        });
      });
    }

    const rng = mulberry32((terrain.seedHash ^ 0xA17E5) >>> 0);
    const grassGeo = new THREE.ConeGeometry(0.075, 0.5, 3);
    const grass = new THREE.InstancedMesh(grassGeo, grassMat, 80);
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const euler = new THREE.Euler();
    let placed = 0;
    let guard = 0;
    while (placed < 80 && guard++ < 600) {
      const angle = rng() * TAU;
      const band = rng() < 0.55;
      const radius = band ? 64 + rng() * 34 : 106 + rng() * 32;
      if (Math.abs(angleDelta(angle, cfg.pathAngle)) < cfg.pathHalf + 0.05 && radius < 70) continue;
      if (Math.abs(angleDelta(angle, farmAngle)) < 0.3 && radius > 74 && radius < 82) continue;
      const p = radialPoint(radius, angle);
      const y = terrain.heightAt(p.x, p.z);
      if (!Number.isFinite(y)) continue;
      pos.set(p.x, y + 0.22, p.z);
      euler.set(0, rng() * TAU, 0);
      quat.setFromEuler(euler);
      scale.set(0.6 + rng() * 0.7, 0.7 + rng() * 0.8, 0.6 + rng() * 0.7);
      matrix.compose(pos, quat, scale);
      grass.setMatrixAt(placed++, matrix);
    }
    grass.count = placed;
    grass.instanceMatrix.needsUpdate = true;
    grass.castShadow = false;
    group.add(grass);
  }

  function getNearFood(player, radius = 3.2) {
    if (!player || !foodNodes.length) return null;
    let best = null;
    let bestD = radius;
    for (const node of foodNodes) {
      if (!node.ready) continue;
      const dx = node.x - player.x;
      const dz = node.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d >= bestD) continue;
      if (Math.abs(node.y - (Number.isFinite(player.y) ? player.y : node.y)) > 2.6) continue;
      best = node;
      bestD = d;
    }
    return best;
  }

  function harvestFood(node) {
    if (!node || !node.ready) return null;
    node.ready = false;
    node.respawnAt = farmClock + 38 + Math.random() * 22;
    if (node.group) node.group.visible = false;
    return { id: node.id, name: node.name };
  }

  function addKattiCave() {
    const caveAngle = cfg.pathAngle;
    const caveHalf = 0.085;
    const caveRadius = 66.0;
    const caveFloor = cfg.pathFloor;
    const wallRadius = 67.25;
    const ceilingY = caveFloor + 3.35;
    const segments = 10;
    const stepAngle = (caveHalf * 2) / segments;
    for (let i = 0; i < segments; i++) {
      const a = caveAngle - caveHalf + stepAngle * (i + 0.5);
      const p = radialPoint(wallRadius, a);
      const length = stepAngle * wallRadius + 0.6;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(length, 3.5, 0.8), stoneDarkMat);
      wall.position.set(p.x, caveFloor + 1.75, p.z);
      wall.rotation.y = a - Math.PI / 2;
      group.add(wall);
    }
    const ceilingPos = radialPoint(caveRadius, caveAngle);
    const ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(caveHalf * 2 * caveRadius + 1.2, 0.4, 3.0),
      stoneDarkMat
    );
    ceiling.position.set(ceilingPos.x, ceilingY, ceilingPos.z);
    ceiling.rotation.y = caveAngle - Math.PI / 2;
    group.add(ceiling);
    pushCollider(boxCollider(ceilingPos.x, ceilingY, ceilingPos.z, caveHalf * caveRadius + 0.6, 0.25, 1.6));

    for (const side of [-1, 1]) {
      const a = caveAngle + side * caveHalf;
      const p = radialPoint(wallRadius - 0.4, a);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 1.1), stoneDarkMat);
      pillar.position.set(p.x, caveFloor + 1.7, p.z);
      pillar.rotation.y = a - Math.PI / 2;
      group.add(pillar);
    }

    const rugPos = radialPoint(65.7, caveAngle);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 1.5), rugMat);
    rug.position.set(rugPos.x, caveFloor + 0.04, rugPos.z);
    rug.rotation.y = caveAngle - Math.PI / 2;
    group.add(rug);

    const torchAngles = [caveAngle - 0.062, caveAngle - 0.021, caveAngle + 0.021, caveAngle + 0.062];
    torchAngles.forEach((a, index) => {
      const p = radialPoint(wallRadius - 0.35, a);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.75, 5), torchWoodMat);
      stick.position.set(p.x, caveFloor + 1.45, p.z);
      stick.rotation.z = 0.18;
      group.add(stick);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 6), flameMat);
      flame.position.set(p.x, caveFloor + 1.95, p.z);
      group.add(flame);
      torchFlames.push({ mesh: flame, phase: index * 1.3 });
      if (index === 0 || index === 3) {
        const light = new THREE.PointLight(0xffa54a, 1.5, 9, 2);
        light.position.set(p.x, caveFloor + 2.1, p.z);
        group.add(light);
        torchLights.push({ light, base: 1.5, phase: index * 1.7 });
      }
    });

    const bedPos = radialPoint(65.55, caveAngle - 0.052);
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.16, 12), rugMat);
    bed.position.set(bedPos.x, caveFloor + 0.16, bedPos.z);
    group.add(bed);
    const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 7), caveCatMat);
    catBody.scale.set(1.3, 0.55, 0.8);
    catBody.position.set(bedPos.x, caveFloor + 0.28, bedPos.z);
    group.add(catBody);
    const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 9, 7), caveCatMat);
    catHead.position.set(bedPos.x + 0.25, caveFloor + 0.32, bedPos.z);
    group.add(catHead);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), caveCatMat);
      ear.position.set(bedPos.x + 0.25 + side * 0.1, caveFloor + 0.43, bedPos.z);
      group.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 5), caveCatMat);
    tail.position.set(bedPos.x - 0.3, caveFloor + 0.22, bedPos.z);
    tail.rotation.z = 1.2;
    group.add(tail);

    const easelPos = radialPoint(65.7, caveAngle + 0.06);
    const easel = new THREE.Group();
    easel.position.set(easelPos.x, caveFloor, easelPos.z);
    easel.rotation.y = caveAngle - Math.PI / 2 + 0.4;
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.06), torchWoodMat);
      leg.position.set(side * 0.35, 0.65, 0);
      leg.rotation.z = -side * 0.08;
      easel.add(leg);
    }
    const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.05), canvasMat);
    canvas.position.set(0, 1.0, 0.04);
    canvas.rotation.x = -0.1;
    easel.add(canvas);
    const paintMats = [berryMat, berryBlueMat, cornMat, pumpkinMat, mushroomCapMat];
    for (let i = 0; i < 5; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), paintMats[i]);
      dot.position.set(-0.3 + i * 0.15, 1.0 + Math.sin(i * 2) * 0.12, 0.08);
      easel.add(dot);
    }
    group.add(easel);
  }

  addFarm();
  addKattiCave();

  addFall({
    angle: cfg.waterfallAngle,
    halfAngle: cfg.firstFallHalf,
    topR: cfg.firstFallR,
    bottomR: cfg.firstFallR,
    topY: cfg.topHeight,
    bottomY: cfg.midHeight,
    opacity: 0.8
  });
  addFall({
    angle: cfg.waterfallAngle,
    halfAngle: cfg.secondFallHalf,
    topR: cfg.secondFallTopR,
    bottomR: cfg.secondFallBottomR,
    topY: cfg.midHeight,
    bottomY: 0,
    opacity: 0.88
  });
  addPoolDisc(cfg.poolRadius, cfg.poolWaterY, profile.pool, 0.74);
  addPoolDisc(7.5, 0.08, profile.secondFall, 0.45);
  const reservoirGeo = makeRingSectorGeometry(
    103.0,
    cfg.damR - 0.6,
    cfg.waterfallAngle - cfg.reservoirHalf,
    cfg.waterfallAngle + cfg.reservoirHalf,
    40
  );
  const reservoir = new THREE.Mesh(reservoirGeo, poolMat);
  reservoir.position.set(cx, cfg.reservoirWaterY, cz);
  reservoir.renderOrder = 1;
  group.add(reservoir);
  const spillwayGeo = makeRingSectorGeometry(
    cfg.firstFallR,
    103.4,
    cfg.waterfallAngle - cfg.firstFallHalf * 1.25,
    cfg.waterfallAngle + cfg.firstFallHalf * 1.25,
    16
  );
  const spillwayMat = poolMat.clone();
  spillwayMat.opacity = 0.78;
  const spillway = new THREE.Mesh(spillwayGeo, spillwayMat);
  spillway.position.set(cx, cfg.topHeight + 0.05, cz);
  spillway.renderOrder = 1;
  group.add(spillway);
  addFoamRing(cfg.poolRadius + 0.2, cfg.poolWaterY + 0.04, profile.pool, 0.65, 1.1);
  addFoamRing(7.8, 0.16, profile.secondFall, 0.7, 1.4);
  addDam();
  addGuardRail();
  addPathUpperWall();
  addPathLowerWall();
  addDecor();

  addLadder({
    angle: cfg.waterfallAngle + 1.12,
    faceRadius: 61.2,
    climbRadius: 60.5,
    baseY: 0,
    topY: cfg.midHeight + 0.15,
    exit: 2.8,
    radius: 1.8
  });
  addLadder({
    angle: cfg.waterfallAngle + 1.72,
    faceRadius: 101.2,
    climbRadius: 100.5,
    baseY: cfg.midHeight,
    topY: cfg.topHeight + 0.15,
    exit: 3.2,
    radius: 1.8
  });
  addLadder({
    angle: cfg.pathAngle - cfg.pathHalf * 0.62,
    faceRadius: 67.8,
    climbRadius: 67.5,
    baseY: cfg.pathFloor,
    topY: cfg.midHeight + 0.15,
    exit: 2.3,
    radius: 2.0
  });
  addLadder({
    angle: cfg.pathAngle + cfg.pathHalf * 0.62,
    faceRadius: 67.8,
    climbRadius: 67.5,
    baseY: cfg.pathFloor,
    topY: cfg.midHeight + 0.15,
    exit: 2.3,
    radius: 2.0
  });

  addRimWalls(61.2, -3.5, cfg.midHeight + 0.12, {
    skip: [
      { angle: cfg.pathAngle, half: cfg.pathHalf + 0.03 },
      { angle: cfg.waterfallAngle + 1.12, half: 0.05 }
    ]
  });
  addRimWalls(101.2, cfg.midHeight - 0.5, cfg.topHeight + 0.12, {
    skip: [
      { angle: cfg.waterfallAngle + 1.72, half: 0.05 }
    ]
  });
  addRimWalls(cfg.topOuter + 1.4, -1.0, cfg.topHeight + 0.12, { half: 1.35 });

  let time = 0;
  function update(dt) {
    const step = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    time += step;
    waterTexture.offset.y -= step * 0.62;
    waterTexture.offset.x = Math.sin(time * 0.23) * 0.025;
    for (const item of foamMeshes) {
      const pulse = 1 + Math.sin(time * 3.6 + item.phase) * 0.09;
      item.mesh.scale.set(pulse, 1, pulse);
    }
    for (const item of torchFlames) {
      const flicker = 0.85 + Math.sin(time * 12 + item.phase) * 0.12 + Math.sin(time * 23 + item.phase * 2) * 0.05;
      item.mesh.scale.setScalar(Math.max(0.7, flicker));
    }
    for (const item of torchLights) {
      const flicker = 0.85 + Math.sin(time * 12 + item.phase) * 0.12 + Math.sin(time * 23 + item.phase * 2) * 0.05;
      item.light.intensity = item.base * Math.max(0.65, flicker);
    }
    farmClock += step;
    for (const node of foodNodes) {
      if (!node.group) continue;
      if (!node.ready) {
        if (farmClock >= node.respawnAt) {
          node.ready = true;
          node.grow = 0;
          node.group.visible = true;
        } else {
          node.group.visible = false;
          continue;
        }
      }
      if (node.grow < 1) {
        node.grow = Math.min(1, node.grow + step * 1.6);
        node.group.scale.setScalar(0.15 + node.grow * 0.85);
      } else {
        node.group.scale.setScalar(1);
      }
      node.group.rotation.z = Math.sin(farmClock * 1.25 + node.phase) * 0.025;
    }
  }

  function dispose() {
    scene.remove(group);
    group.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
    waterTexture.dispose();
    fallMat.dispose();
    foamMat.dispose();
    poolMat.dispose();
    for (const collider of addedColliders) {
      const index = world.staticColliders.indexOf(collider);
      if (index >= 0) world.staticColliders.splice(index, 1);
    }
    if (terrain.landmarks) {
      const index = terrain.landmarks.findIndex((l) => l.id === addedLandmark.id);
      if (index >= 0) terrain.landmarks.splice(index, 1);
    }
    if (world.landmarks) {
      const index = world.landmarks.findIndex((l) => l.id === addedLandmark.id);
      if (index >= 0) world.landmarks.splice(index, 1);
    }
    if (terrain.landmarks) {
      const index = terrain.landmarks.findIndex((l) => l.id === kattiLandmark.id);
      if (index >= 0) terrain.landmarks.splice(index, 1);
    }
    if (world.landmarks) {
      const index = world.landmarks.findIndex((l) => l.id === kattiLandmark.id);
      if (index >= 0) world.landmarks.splice(index, 1);
    }
    terrain.heightAt = originalHeightAt;
    if (originalColorAt) terrain.regionColorAt = originalColorAt;
    delete terrain.pilotZone;
    foodNodes.length = 0;
  }

  return {
    group,
    profile,
    config: cfg,
    center: { ...profile.center },
    landmark: addedLandmark,
    kattiSpot,
    kattiLandmark,
    colliders: addedColliders,
    foods: foodNodes,
    getNearFood,
    harvestFood,
    update,
    dispose,
    heightAt: (x, z) => terrain.heightAt(x, z)
  };
}
