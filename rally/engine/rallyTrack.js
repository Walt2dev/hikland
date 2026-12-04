import * as THREE from 'three';
import { RallyTerrain } from './rallyTerrain.js';
import { RallyDecor } from './rallyDecor.js';
import { mulberry32 } from './rallyNoise.js';

const THEMES = {
  volcano: {
    id: 'volcano',
    sky: 0x180706,
    skyTop: 0x140a08,
    skyMid: 0x3a1c10,
    skyHorizon: 0x8a4020,
    fog: 0x32120c,
    ground: 0x221512,
    road: 0x2c2724,
    shoulder: 0x17100e,
    edge: 0xff7624,
    accent: 0xffb347,
    ambient: 0xffb06a,
    sun: 0xffb066,
    sunIntensity: 1.35,
    ambientIntensity: 0.55,
    hemiGround: 0x1a0d0a,
    terrainTint: 0xff9a4a,
    particles: 'dust',
    decor: {
      rocks: 110, trees: 8, lamps: 0, ruins: 10,
      rock: 0x3a2a26, trunk: 0x2e1d15, foliage: 0x6b3a20,
      lamp: 0x2b211d, lampLight: 0xffb347, ruin: 0x4a3a34
    }
  },
  frost: {
    id: 'frost',
    sky: 0xc7deeb,
    skyTop: 0x8fc4de,
    skyMid: 0xc7deeb,
    skyHorizon: 0xf2f9ff,
    fog: 0xdceaf2,
    ground: 0xdbe8ef,
    road: 0x8ca4b5,
    shoulder: 0xb9d1df,
    edge: 0xeaffff,
    accent: 0x8de7ff,
    ambient: 0xd8f2ff,
    sun: 0xf1fbff,
    sunIntensity: 1.0,
    ambientIntensity: 0.8,
    hemiGround: 0x35506a,
    terrainTint: 0xe8f6ff,
    particles: 'snow',
    decor: {
      rocks: 60, trees: 46, lamps: 0, ruins: 4,
      rock: 0xb9c8d4, trunk: 0x6b5646, foliage: 0xcfe4ee,
      lamp: 0x33424e, lampLight: 0xeaffff, ruin: 0xc8d6de
    }
  },
  desert: {
    id: 'desert',
    sky: 0x91b8d5,
    skyTop: 0x6fa8d0,
    skyMid: 0x91b8d5,
    skyHorizon: 0xffdfa8,
    fog: 0xd8c39b,
    ground: 0xd2a867,
    road: 0xa87945,
    shoulder: 0xbd9258,
    edge: 0xffdfa0,
    accent: 0xffd166,
    ambient: 0xffd9a0,
    sun: 0xffe2ad,
    sunIntensity: 1.15,
    ambientIntensity: 0.65,
    hemiGround: 0x5a4632,
    terrainTint: 0xffe0a0,
    particles: 'dust',
    decor: {
      rocks: 75, trees: 24, lamps: 0, ruins: 8,
      rock: 0xa87c50, trunk: 0x6b7a3e, foliage: 0x5c8f46,
      lamp: 0x4a3a2a, lampLight: 0xffd166, ruin: 0xc9a26b
    }
  },
  cosmos: {
    id: 'cosmos',
    sky: 0x02030d,
    skyTop: 0x04050f,
    skyMid: 0x1c1440,
    skyHorizon: 0x3a2470,
    fog: 0x07051c,
    ground: 0x050515,
    road: 0x703ca5,
    shoulder: 0x24113e,
    edge: 0xff5fd7,
    accent: 0x68f5ff,
    ambient: 0x6872ff,
    sun: 0xdfe9ff,
    sunIntensity: 0.5,
    ambientIntensity: 0.45,
    hemiGround: 0x0a0820,
    terrainTint: 0x8a6fff,
    particles: 'fireflies',
    decor: {
      rocks: 55, trees: 10, lamps: 28, ruins: 6,
      rock: 0x403a66, trunk: 0x2c2646, foliage: 0x6b4ea8,
      lamp: 0x241d3e, lampLight: 0x68f5ff, ruin: 0x524a86
    }
  },
  pradera: {
    id: 'pradera',
    sky: 0x87c8e8,
    skyTop: 0x4a9ed8,
    skyMid: 0x87c8e8,
    skyHorizon: 0xffe6b8,
    fog: 0xf5e3c2,
    ground: 0x6f9c5e,
    road: 0x9a8a6d,
    shoulder: 0x7fae68,
    edge: 0xfff6cf,
    accent: 0xffd166,
    ambient: 0xffe8c0,
    sun: 0xffd9a0,
    sunIntensity: 1.2,
    ambientIntensity: 0.85,
    hemiGround: 0x2e4030,
    terrainTint: 0xffe2a8,
    particles: 'leaves',
    decor: {
      rocks: 42, trees: 64, lamps: 16, ruins: 6,
      rock: 0x8a8a7e, trunk: 0x6b4a2e, foliage: 0x4e8f3f,
      lamp: 0x3a3a34, lampLight: 0xffd166, ruin: 0x9a938a
    }
  },
  bosque: {
    id: 'bosque',
    sky: 0x1b3a2e,
    skyTop: 0x0e2736,
    skyMid: 0x1b3a2e,
    skyHorizon: 0x6fae86,
    fog: 0x244a38,
    ground: 0x2f5334,
    road: 0x6f5c40,
    shoulder: 0x3a6b42,
    edge: 0xd9f0b8,
    accent: 0xaef05a,
    ambient: 0xa8e8c0,
    sun: 0xffd9a8,
    sunIntensity: 0.9,
    ambientIntensity: 0.75,
    hemiGround: 0x0c1a12,
    terrainTint: 0xffd9a0,
    particles: 'fireflies',
    decor: {
      rocks: 55, trees: 130, lamps: 0, ruins: 10,
      rock: 0x5a5f55, trunk: 0x4a3220, foliage: 0x2f6b3a,
      lamp: 0x3a3a34, lampLight: 0xc8ff6a, ruin: 0x7a8077
    }
  }
};

export function themeFor(id) {
  return THEMES[id] || THEMES.volcano;
}

function makeRibbon(samples, innerOffset, outerOffset, yOffset = 0.035, skipFn = null) {
  const count = samples.length;
  const positions = new Float32Array(count * 2 * 3);
  for (let i = 0; i < count; i++) {
    const s = samples[i];
    const a = innerOffset;
    const b = outerOffset;
    positions[i * 6] = s.x + s.nx * a;
    positions[i * 6 + 1] = s.y + yOffset;
    positions[i * 6 + 2] = s.z + s.nz * a;
    positions[i * 6 + 3] = s.x + s.nx * b;
    positions[i * 6 + 4] = s.y + yOffset;
    positions[i * 6 + 5] = s.z + s.nz * b;
  }
  const indices = [];
  for (let i = 0; i < count; i++) {
    const n = (i + 1) % count;
    if (skipFn && (skipFn(samples[i], i) || skipFn(samples[n], n))) continue;
    const a = i * 2;
    const b = n * 2;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeWallRibbon(samples, width, side, height, skipFn = null, closed = true) {
  const count = samples.length;
  const positions = new Float32Array(count * 2 * 3);
  const offset = width / 2 + 0.32;
  for (let i = 0; i < count; i++) {
    const s = samples[i];
    const x = s.x + s.nx * side * offset;
    const z = s.z + s.nz * side * offset;
    positions[i * 6] = x;
    positions[i * 6 + 1] = s.y;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x;
    positions[i * 6 + 4] = s.y + height;
    positions[i * 6 + 5] = z;
  }
  const indices = [];
  const segments = closed ? count : count - 1;
  for (let i = 0; i < segments; i++) {
    const n = (i + 1) % count;
    if (skipFn && (skipFn(samples[i], i) || skipFn(samples[n], n))) continue;
    const a = i * 2;
    const b = n * 2;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function drawCheckerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const size = 16;
  for (let y = 0; y < canvas.height; y += size) {
    for (let x = 0; x < canvas.width; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? '#f4f4f4' : '#111111';
      ctx.fillRect(x, y, size, size);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class RallyTrack {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.themeId = config.theme || 'volcano';
    this.theme = themeFor(this.themeId);
    this.width = Number(config.width) || 14;
    this.route = Array.isArray(config.route) ? config.route : [];
    this.laps = Math.max(1, Number(config.laps) || 3);
    this.terrain = new RallyTerrain(this, config);
    this.rng = mulberry32((this.terrain.seed ^ 0xC0FFEE) >>> 0);
    this.group = new THREE.Group();
    this.group.name = 'rally_track_' + config.id;
    this.scene.add(this.group);
    this.samples = [];
    this.paths = [];
    this.shortcuts = [];
    this.checkpoints = [];
    this.gates = [];
    this.barrierColliders = [];
    this.curve = null;
    this.startSample = null;
    this.decor = null;
    this.barrierGaps = Array.isArray(config.barrierGaps) && config.barrierGaps.length
      ? config.barrierGaps
      : [[0.47, 0.54]];
    this.buildCurve();
    this.applyJumps();
    this.paths.push({ id: 'main', samples: this.samples, width: this.width, main: true });
    this.buildShortcuts();
    this.buildEnvironment();
    this.decor = new RallyDecor(this);
    this.buildRoad();
    this.buildBarriers();
    this.buildGates();
  }

  buildCurve() {
    const jitter = Number.isFinite(Number(this.config.routeJitter)) ? Number(this.config.routeJitter) : 1.2;
    const points = this.route.map(p => new THREE.Vector3(Number(p[0]) || 0, Number(p[2]) || 0, Number(p[1]) || 0));
    if (points.length < 4) throw new Error('La pista necesita al menos 4 puntos');
    if (jitter > 0) {
      for (const point of points) {
        const a = this.rng() * Math.PI * 2;
        const r = this.rng() * jitter;
        point.x += Math.cos(a) * r;
        point.z += Math.sin(a) * r;
        point.y += (this.rng() - 0.5) * jitter * 0.7;
      }
    }
    this.enforceMinRadius(points, Math.max(6, this.width * 0.75));
    this.curve = new THREE.CatmullRomCurve3(points, true, 'centripetal', 0.5);
    const influence = this.terrain ? this.terrain.influence : 0;
    const length = this.curve.getLength();
    const count = Math.max(220, Math.min(1400, Math.round(length / 1.35)));
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const point = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t);
      const len = Math.hypot(tangent.x, tangent.z) || 1;
      const tx = tangent.x / len;
      const tz = tangent.z / len;
      const nx = tz;
      const nz = -tx;
      const terrainY = this.terrain ? this.terrain.heightAt(point.x, point.z) * influence : 0;
      this.samples.push({
        index: i,
        t,
        x: point.x,
        y: point.y + terrainY,
        z: point.z,
        tx,
        tz,
        nx,
        nz,
        angle: Math.atan2(tx, tz),
        slope: Math.atan2(tangent.y, len)
      });
    }
    this.startSample = this.samples[0];
  }

  enforceMinRadius(points, minRadius) {
    const n = points.length;
    // Suavizado de reversiones bruscas (angulo entre segmentos > 110°)
    const cosLimit = Math.cos((110 * Math.PI) / 180);
    for (let iter = 0; iter < 6; iter++) {
      let moved = false;
      for (let i = 0; i < n; i++) {
        const prev = points[(i - 1 + n) % n];
        const cur = points[i];
        const next = points[(i + 1) % n];
        const ux = cur.x - prev.x;
        const uz = cur.z - prev.z;
        const vx = next.x - cur.x;
        const vz = next.z - cur.z;
        const lu = Math.hypot(ux, uz);
        const lv = Math.hypot(vx, vz);
        if (lu < 1e-4 || lv < 1e-4) continue;
        const dot = (ux / lu) * (vx / lv) + (uz / lu) * (vz / lv);
        if (dot > cosLimit) continue;
        const mx = (prev.x + next.x) * 0.5;
        const mz = (prev.z + next.z) * 0.5;
        cur.x += (mx - cur.x) * 0.55;
        cur.z += (mz - cur.z) * 0.55;
        moved = true;
      }
      if (!moved) break;
    }
    const minSep = minRadius * 0.9;
    // Separacion minima entre puntos de control adyacentes (horquillas)
    for (let iter = 0; iter < 8; iter++) {
      let moved = false;
      for (let i = 0; i < n; i++) {
        const a = points[i];
        const b = points[(i + 1) % n];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < 1e-5 || d >= minSep) continue;
        const push = (minSep - d) * 0.5;
        const ux = dx / d;
        const uz = dz / d;
        a.x -= ux * push;
        a.z -= uz * push;
        b.x += ux * push;
        b.z += uz * push;
        moved = true;
      }
      if (!moved) break;
    }
    const m = 700;
    const step = 1 / m;
    const samples = new Array(m);
    const sigma = minRadius * 1.35;
    for (let round = 0; round < 12; round++) {
      this.curve = new THREE.CatmullRomCurve3(points, true, 'centripetal', 0.5);
      const curveLen = this.curve.getLength();
      for (let i = 0; i < m; i++) {
        const t = i * step;
        const p = this.curve.getPointAt(t);
        const tan = this.curve.getTangentAt(t);
        const len = Math.hypot(tan.x, tan.z) || 1;
        samples[i] = { x: p.x, z: p.z, tx: tan.x / len, tz: tan.z / len };
      }
      const stepLen = curveLen / m;
      const push = new Array(n);
      for (let k = 0; k < n; k++) push[k] = { x: 0, z: 0, w: 0 };
      let tooTight = false;
      for (let i = 0; i < m; i++) {
        const a = samples[i];
        const b = samples[(i + 1) % m];
        let dAngle = Math.atan2(b.tx, b.tz) - Math.atan2(a.tx, a.tz);
        while (dAngle > Math.PI) dAngle -= Math.PI * 2;
        while (dAngle < -Math.PI) dAngle += Math.PI * 2;
        const absAngle = Math.abs(dAngle);
        if (absAngle < 1e-4) continue;
        const radius = stepLen / absAngle;
        if (radius >= minRadius) continue;
        tooTight = true;
        const sign = dAngle >= 0 ? 1 : -1;
        const nxc = -a.tz * sign;
        const nzc = a.tx * sign;
        const deficit = minRadius - radius;
        const ax = a.x;
        const az = a.z;
        for (let k = 0; k < n; k++) {
          const cp = points[k];
          const dx = cp.x - ax;
          const dz = cp.z - az;
          const d2 = dx * dx + dz * dz;
          const w = Math.exp(-d2 / (2 * sigma * sigma));
          if (w < 0.04) continue;
          push[k].x += nxc * deficit * w;
          push[k].z += nzc * deficit * w;
          push[k].w += w;
        }
      }
      if (!tooTight) break;
      let applied = 0;
      for (let k = 0; k < n; k++) {
        if (push[k].w <= 1e-4) continue;
        const scale = 0.5 / push[k].w;
        points[k].x += push[k].x * scale;
        points[k].z += push[k].z * scale;
        applied++;
      }
      if (!applied) break;
    }
  }

  applyJumps() {
    for (const def of this.config.jumps || []) {
      const offset = Number(def.offset);
      const length = Number(def.length);
      const height = Number(def.height);
      if (!Number.isFinite(offset) || !Number.isFinite(length) || !Number.isFinite(height)) continue;
      const center = Math.round(offset * this.samples.length);
      const half = Math.max(1, Math.round(length * this.samples.length * 0.5));
      for (let i = center - half; i <= center + half; i++) {
        const sample = this.samples[(i + this.samples.length) % this.samples.length];
        const u = (i - (center - half)) / Math.max(1, half * 2);
        const rise = Math.min(1, u / 0.82);
        sample.y += height * Math.pow(rise, 1.35);
      }
    }
  }

  buildEnvironment() {
    this.terrain.buildGround();
    this.terrain.buildSky();
    const rng = this.rng;
    if (this.themeId === 'volcano') {
      const coneMat = new THREE.MeshStandardMaterial({ color: 0x2c1a16, roughness: 1, flatShading: true });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(62, 48, 9), coneMat);
      cone.position.set(-10, this.terrain.heightAt(-10, -12) + 24, -12);
      cone.rotation.y = 0.4;
      cone.castShadow = true;
      this.group.add(cone);
      const craterMat = new THREE.MeshBasicMaterial({ color: 0xff5a12, transparent: true, opacity: 0.92 });
      for (let i = 0; i < 5; i++) {
        const lava = new THREE.Mesh(new THREE.CircleGeometry(8 + i * 3, 18), craterMat);
        lava.rotation.x = -Math.PI / 2;
        const a = i * 2.1 + (rng() - 0.5) * 0.5;
        const r = 55 + (rng() - 0.5) * 18;
        const lx = -10 + Math.cos(a) * r;
        const lz = -12 + Math.sin(a) * r * 0.8;
        lava.position.set(lx, this.terrain.heightAt(lx, lz) + 0.06, lz);
        this.group.add(lava);
      }
      const peak = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa02f }));
      peak.position.set(-10, this.terrain.heightAt(-10, -12) + 48.2, -12);
      this.group.add(peak);
    } else if (this.themeId === 'frost') {
      const mountainMat = new THREE.MeshStandardMaterial({ color: 0xe7f3f8, roughness: 0.9, flatShading: true });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + (rng() - 0.5) * 0.1;
        const r = 310 + (rng() - 0.5) * 70;
        const mount = new THREE.Mesh(new THREE.ConeGeometry(26 + (i % 3) * 9, 36 + (i % 4) * 14, 7), mountainMat);
        const mx = Math.cos(a) * r;
        const mz = Math.sin(a) * r;
        mount.position.set(mx, this.terrain.heightAt(mx, mz) + 15, mz);
        mount.rotation.y = a + (rng() - 0.5) * 0.3;
        mount.castShadow = true;
        this.group.add(mount);
      }
    } else if (this.themeId === 'desert') {
      const duneMat = new THREE.MeshStandardMaterial({ color: 0xc39150, roughness: 1, flatShading: true });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.14;
        const dune = new THREE.Mesh(new THREE.SphereGeometry(22 + (i % 4) * 9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), duneMat);
        dune.scale.set(1 + (rng() - 0.5) * 0.35, 0.32 + (rng() - 0.5) * 0.08, 1 + (rng() - 0.5) * 0.35);
        const dx = Math.cos(a) * (260 + (i % 3) * 22 + (rng() - 0.5) * 30);
        const dz = Math.sin(a) * (240 + (i % 4) * 18 + (rng() - 0.5) * 30);
        dune.position.set(dx, this.terrain.heightAt(dx, dz) + 1, dz);
        dune.rotation.y = rng() * Math.PI * 2;
        this.group.add(dune);
      }
    } else if (this.themeId === 'cosmos') {
      const starGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(1400 * 3);
      for (let i = 0; i < 1400; i++) {
        const r = 240 + Math.random() * 540;
        const a = Math.random() * Math.PI * 2;
        const y = -35 + Math.random() * 300;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = Math.sin(a) * r;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, transparent: true, opacity: 0.9, sizeAttenuation: true }));
      this.group.add(stars);
      const nebulaMat = new THREE.MeshBasicMaterial({ color: 0x7434c8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
      for (let i = 0; i < 3; i++) {
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(420, 180), nebulaMat);
        plane.position.set(-180 + i * 180 + (rng() - 0.5) * 40, 90 + i * 18, -240);
        plane.rotation.y = 0.2 + i * 0.25 + (rng() - 0.5) * 0.15;
        this.group.add(plane);
      }
    }
  }

  buildRoad() {
    const theme = this.theme;
    const roadMat = new THREE.MeshStandardMaterial({
      color: theme.road,
      roughness: this.themeId === 'cosmos' ? 0.18 : 0.9,
      metalness: this.themeId === 'cosmos' ? 0.35 : 0.03,
      transparent: this.themeId === 'cosmos',
      opacity: this.themeId === 'cosmos' ? 0.82 : 1,
      side: THREE.DoubleSide
    });
    const road = new THREE.Mesh(makeRibbon(this.samples, -this.width / 2, this.width / 2), roadMat);
    road.receiveShadow = true;
    this.group.add(road);
    this.road = road;

    const shoulderMat = new THREE.MeshStandardMaterial({ color: theme.shoulder, roughness: 1, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const a = side * (this.width / 2);
      const b = side * (this.width / 2 + 2.4);
      const shoulder = new THREE.Mesh(makeRibbon(this.samples, a, b), shoulderMat);
      shoulder.receiveShadow = true;
      this.group.add(shoulder);
    }

    const edgeMat = new THREE.MeshBasicMaterial({ color: theme.edge, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const a = side * (this.width / 2 - 0.42);
      const b = side * (this.width / 2 - 0.08);
      const edge = new THREE.Mesh(makeRibbon(this.samples, a, b, 0.055, (sample) => this.inBarrierGap(sample.t) || this.nearShortcut(sample.x, sample.z)), edgeMat);
      this.group.add(edge);
    }

    if (this.themeId === 'cosmos') {
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.2,
        vertexColors: true
      });
      const starGeo = new THREE.OctahedronGeometry(0.42);
      const count = this.samples.length * 2;
      const stars = new THREE.InstancedMesh(starGeo, starMat, count);
      const matrix = new THREE.Matrix4();
      const color = new THREE.Color();
      let n = 0;
      for (let i = 0; i < this.samples.length; i += 2) {
        const s = this.samples[i];
        for (const side of [-1, 1]) {
          matrix.makeTranslation(
            s.x + s.nx * side * (this.width / 2 + 2.7),
            s.y + 0.7,
            s.z + s.nz * side * (this.width / 2 + 2.7)
          );
          stars.setMatrixAt(n, matrix);
          color.setHSL(((i / this.samples.length) * 0.9 + (side > 0 ? 0.08 : 0)) % 1, 0.9, 0.62);
          stars.setColorAt(n, color);
          n++;
        }
      }
      stars.count = n;
      stars.instanceMatrix.needsUpdate = true;
      if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
      this.group.add(stars);
    }

    const start = this.samples[0];
    const lineMat = new THREE.MeshBasicMaterial({ map: drawCheckerTexture(), side: THREE.DoubleSide });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(this.width * 0.82, 1.5), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = start.angle;
    line.position.set(start.x, start.y + 0.065, start.z);
    this.group.add(line);
  }

  buildShortcuts() {
    for (const def of this.config.shortcuts || []) {
      const entryOffset = Number(def.entryOffset);
      const exitOffset = Number(def.exitOffset);
      if (!Number.isFinite(entryOffset) || !Number.isFinite(exitOffset)) continue;
      const entry = this.sampleAt(entryOffset);
      const exit = this.sampleAt(exitOffset);
      const width = Math.max(5, Number(def.width) || 8);
      const bend = Number(def.bend) || 0;
      const mx = (entry.x + exit.x) * 0.5;
      const mz = (entry.z + exit.z) * 0.5;
      const my = (entry.y + exit.y) * 0.5;
      const dx = exit.x - entry.x;
      const dz = exit.z - entry.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = dz / len;
      const nz = -dx / len;
      const points = [
        new THREE.Vector3(entry.x, entry.y, entry.z),
        new THREE.Vector3(mx + nx * bend, my, mz + nz * bend),
        new THREE.Vector3(exit.x, exit.y, exit.z)
      ];
      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
      const length = curve.getLength();
      const count = Math.max(24, Math.min(500, Math.round(length / 1.2)));
      const samples = [];
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const point = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        const horizontal = Math.hypot(tangent.x, tangent.z) || 1;
        const tx = tangent.x / horizontal;
        const tz = tangent.z / horizontal;
        samples.push({
          index: i,
          t,
          x: point.x,
          y: point.y,
          z: point.z,
          tx,
          tz,
          nx: tz,
          nz: -tx,
          angle: Math.atan2(tx, tz),
          slope: Math.atan2(tangent.y, horizontal)
        });
      }
      const shortcut = {
        id: def.id || ('shortcut_' + this.shortcuts.length),
        name: def.name || def.id || 'Atajo',
        entryOffset,
        exitOffset,
        width,
        surface: def.surface || this.config.surface || 'asphalt',
        samples
      };
      this.shortcuts.push(shortcut);
      this.paths.push({ id: shortcut.id, samples, width, main: false });
      this.buildShortcutRoad(shortcut);
      this.buildShortcutMarkers(shortcut);
    }
  }

  buildShortcutMarkers(shortcut) {
    const color = this.theme.accent;
    for (const sample of [shortcut.samples[1], shortcut.samples[shortcut.samples.length - 2]]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.12, 6, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sample.x, sample.y + 2.2, sample.z);
      this.group.add(ring);
    }
  }

  buildShortcutRoad(shortcut) {
    const samples = shortcut.samples;
    const width = shortcut.width;
    const theme = this.theme;
    const roadMat = new THREE.MeshStandardMaterial({
      color: theme.road,
      roughness: this.themeId === 'cosmos' ? 0.2 : 0.92,
      metalness: this.themeId === 'cosmos' ? 0.3 : 0.03,
      transparent: this.themeId === 'cosmos',
      opacity: this.themeId === 'cosmos' ? 0.84 : 1,
      side: THREE.DoubleSide
    });
    const road = new THREE.Mesh(makeRibbon(samples, -width / 2, width / 2), roadMat);
    road.receiveShadow = true;
    this.group.add(road);
    const shoulderMat = new THREE.MeshStandardMaterial({ color: theme.shoulder, roughness: 1, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      this.group.add(new THREE.Mesh(makeRibbon(samples, side * (width / 2), side * (width / 2 + 1.8)), shoulderMat));
    }
    const edgeMat = new THREE.MeshBasicMaterial({ color: theme.accent, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      this.group.add(new THREE.Mesh(makeRibbon(samples, side * (width / 2 - 0.34), side * (width / 2 - 0.06), 0.055), edgeMat));
    }
  }

  inBarrierGap(t) {
    for (const shortcut of this.shortcuts) {
      if (Math.abs(t - shortcut.entryOffset) < 0.025 || Math.abs(t - shortcut.exitOffset) < 0.025) return true;
    }
    return this.inBaseBarrierGap(t);
  }

  inBaseBarrierGap(t) {
    for (const gap of this.barrierGaps) {
      if (!Array.isArray(gap) || gap.length < 2) continue;
      const a = Number(gap[0]);
      const b = Number(gap[1]);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const min = Math.min(a, b);
      const max = Math.max(a, b);
      if (min < 0 || max > 1) {
        if (t >= min || t <= max) return true;
      } else if (t >= min && t <= max) {
        return true;
      }
    }
    return false;
  }

  nearShortcut(x, z, margin = 2.0) {
    for (const shortcut of this.shortcuts) {
      for (const sample of shortcut.samples) {
        if (Math.hypot(x - sample.x, z - sample.z) < shortcut.width / 2 + margin) return true;
      }
    }
    return false;
  }

  buildBarriers() {
    const theme = this.theme;
    for (let i = 0; i < this.samples.length; i++) {
      const s = this.samples[i];
      if (this.inBarrierGap(s.t) || this.nearShortcut(s.x, s.z)) continue;
      for (const side of [-1, 1]) {
        const x = s.x + s.nx * side * (this.width / 2 + 0.32);
        const z = s.z + s.nz * side * (this.width / 2 + 0.32);
        this.barrierColliders.push({
          min: new THREE.Vector3(x - 0.42, s.y, z - 0.42),
          max: new THREE.Vector3(x + 0.42, s.y + 0.85, z + 0.42),
          nx: s.nx * side,
          nz: s.nz * side
        });
      }
    }
    const barrierMat = new THREE.MeshStandardMaterial({
      color: theme.edge,
      emissive: theme.edge,
      emissiveIntensity: this.themeId === 'cosmos' ? 0.75 : 0.1,
      roughness: 0.55,
      metalness: this.themeId === 'cosmos' ? 0.5 : 0.1,
      side: THREE.DoubleSide
    });
    const skipFn = (s) => this.inBarrierGap(s.t) || this.nearShortcut(s.x, s.z);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(makeWallRibbon(this.samples, this.width, side, 0.75, skipFn, true), barrierMat);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);
    }
    for (const shortcut of this.shortcuts) this.addBarrierPath(shortcut.samples, shortcut.width);
  }

  addBarrierPath(samples, width) {
    const theme = this.theme;
    const mat = new THREE.MeshStandardMaterial({
      color: theme.accent,
      emissive: theme.accent,
      emissiveIntensity: this.themeId === 'cosmos' ? 0.7 : 0.08,
      roughness: 0.55,
      side: THREE.DoubleSide
    });
    // Las ramas de atajo usan barandilla visual sin collider rigido
    // para evitar que el coche quede atrapado en la union.
    const skipFn = (s, i) => i < 3 || i > samples.length - 4;
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(makeWallRibbon(samples, width, side, 0.7, skipFn, false), mat);
      wall.castShadow = true;
      this.group.add(wall);
    }
  }

  buildGates() {
    const start = this.samples[0];
    this.startGate = this.makeGate(start, true);
    this.group.add(this.startGate);
    for (const cp of this.config.checkpoints || []) {
      const index = ((Math.round((Number(cp.offset) || 0) * this.samples.length) % this.samples.length) + this.samples.length) % this.samples.length;
      const sample = this.samples[index];
      const gate = this.makeGate(sample, false);
      this.group.add(gate);
      this.checkpoints.push({
        id: cp.id || ('cp_' + index),
        name: cp.name || ('CP ' + index),
        required: cp.required !== false,
        offset: Number(cp.offset) || 0,
        index,
        x: sample.x,
        z: sample.z,
        sample,
        gate
      });
    }
  }

  makeGate(sample, start) {
    const group = new THREE.Group();
    const color = start ? 0xfff1a8 : this.theme.accent;
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.25 });
    const postGeo = new THREE.BoxGeometry(0.34, 3.6, 0.34);
    const distance = this.width / 2 + 1.0;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, mat);
      post.position.set(side * distance, 1.8, 0);
      post.castShadow = true;
      group.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(distance * 2 + 0.34, 0.34, 0.34), mat);
    beam.position.y = 3.55;
    group.add(beam);
    if (start) {
      const checker = new THREE.Mesh(new THREE.PlaneGeometry(this.width * 0.9, 0.8), new THREE.MeshBasicMaterial({ map: drawCheckerTexture(), side: THREE.DoubleSide }));
      checker.rotation.x = -Math.PI / 2;
      checker.position.set(0, 0.08, 0.8);
      group.add(checker);
    }
    group.position.set(sample.x, sample.y + 0.03, sample.z);
    group.rotation.y = Math.atan2(-sample.nz, sample.nx);
    group.userData.gate = true;
    return group;
  }

  nearest(x, z) {
    let best = null;
    let bestD2 = Infinity;
    let bestPath = null;
    for (const path of this.paths) {
      for (const s of path.samples) {
        const dx = x - s.x;
        const dz = z - s.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = s;
          bestPath = path;
        }
      }
    }
    const distance = Math.sqrt(bestD2);
    return {
      index: best ? best.index : 0,
      sample: best,
      path: bestPath,
      distance,
      onTrack: distance <= (bestPath ? bestPath.width / 2 : this.width / 2) + 1.2,
      progress: best ? best.t : 0
    };
  }

  heightAt(x, z) {
    const n = this.nearest(x, z);
    if (n.onTrack && n.sample) return n.sample.y;
    return this.terrain ? this.terrain.groundHeightAt(x, z) : 0.0;
  }

  startPose() {
    const start = this.startSample;
    return {
      x: start.x,
      y: start.y,
      z: start.z,
      angle: start.angle,
      sample: start
    };
  }

  sampleAt(offset) {
    const index = ((Math.round((Number(offset) || 0) * this.samples.length) % this.samples.length) + this.samples.length) % this.samples.length;
    return this.samples[index];
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
    this.samples = [];
    this.checkpoints = [];
  }
}
