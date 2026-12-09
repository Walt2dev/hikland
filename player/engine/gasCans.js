import * as THREE from 'three';
import { SEA_LEVEL, mulberry32 } from './terrain.js';

const CHUNK_SIZE = 64;
const BODY_GEO = new THREE.BoxGeometry(0.62, 0.86, 0.36);
const TOP_GEO = new THREE.BoxGeometry(0.56, 0.16, 0.34);
const STRIPE_GEO = new THREE.BoxGeometry(0.64, 0.14, 0.375);
const CAP_GEO = new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10);
const HANDLE_GEO = new THREE.TorusGeometry(0.17, 0.032, 6, 14, Math.PI);
const RING_GEO = new THREE.TorusGeometry(0.52, 0.035, 6, 24);

export class GasCanSystem {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.seed = Number.isFinite(opts.seed) ? opts.seed : (terrain.seedHash || 1);
    this.maxItems = opts.maxItems || 32;
    this.respawnTime = opts.respawnTime || 120;
    this.pickupRadius = opts.pickupRadius || 3.6;
    this.onPickup = opts.onPickup || (() => {});
    this.points = new Map();
    this.items = [];
    this.time = 0;
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0xd23b2f,
      emissive: 0x3a0b06,
      emissiveIntensity: 0.28,
      roughness: 0.46,
      metalness: 0.38
    });
    this.topMat = new THREE.MeshStandardMaterial({
      color: 0xa32b22,
      emissive: 0x1e0604,
      emissiveIntensity: 0.2,
      roughness: 0.5,
      metalness: 0.34
    });
    this.stripeMat = new THREE.MeshStandardMaterial({
      color: 0xffcc44,
      emissive: 0x4a2a00,
      emissiveIntensity: 0.42,
      roughness: 0.4,
      metalness: 0.2
    });
    this.darkMat = new THREE.MeshStandardMaterial({
      color: 0x1c2228,
      roughness: 0.58,
      metalness: 0.55
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.58,
      depthWrite: false
    });
    this.labelTexture = this.makeLabelTexture();
    this.labelMaterial = new THREE.SpriteMaterial({
      map: this.labelTexture,
      transparent: true,
      depthWrite: false
    });
  }

  makeLabelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 88;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(8, 10, 14, 0.86)';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(5, 5, 246, 78, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GASOLINA', 128, 34);
    ctx.fillStyle = '#f4f7fb';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('+30%', 128, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  chunkRng(chunk) {
    const a = (this.seed ^ Math.imul(chunk.cx | 0, 374761393) ^ Math.imul(chunk.cz | 0, 668265263)) >>> 0;
    return mulberry32(a);
  }

  validSpot(x, z, clearance = 1.6) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (this.world.bounds) {
      const hw = this.world.bounds.halfW - 2;
      const hd = this.world.bounds.halfD - 2;
      if (x < -hw || x > hw || z < -hd || z > hd) return false;
    }
    const ground = this.world.getGround(x, z, 0);
    if (ground < SEA_LEVEL + 0.25) return false;
    const colliders = this.world.getCollidersNear({ x, z }, clearance + 3);
    for (const c of colliders) {
      if (x > c.min.x - clearance && x < c.max.x + clearance
        && z > c.min.z - clearance && z < c.max.z + clearance
        && ground + 1.5 > c.min.y && ground < c.max.y + 0.25) return false;
    }
    return true;
  }

  makeChunkPoints(chunk) {
    const rng = this.chunkRng(chunk);
    const baseX = chunk.cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const baseZ = chunk.cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    const roll = rng();
    const count = roll < 0.12 ? 2 : (roll < 0.62 ? 1 : 0);
    const points = [];
    let attempts = 0;
    while (attempts < 24 && points.length < count) {
      attempts++;
      const x = baseX + (rng() - 0.5) * CHUNK_SIZE * 0.76;
      const z = baseZ + (rng() - 0.5) * CHUNK_SIZE * 0.76;
      if (!this.validSpot(x, z)) continue;
      if (points.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
      points.push({
        x,
        z,
        phase: rng() * Math.PI * 2,
        nextAt: this.time + rng() * 4,
        item: null
      });
    }
    return points;
  }

  registerChunk(chunk) {
    if (!chunk || this.points.has(chunk.key)) return;
    this.points.set(chunk.key, this.makeChunkPoints(chunk));
  }

  unregisterChunk(chunkKey) {
    const points = this.points.get(chunkKey);
    if (points) {
      for (const point of points) {
        if (point.item) this.removeItem(point.item);
      }
    }
    this.points.delete(chunkKey);
  }

  syncLoadedChunks(chunks) {
    const keys = new Set();
    for (const chunk of chunks.values()) {
      keys.add(chunk.key);
      this.registerChunk(chunk);
    }
    for (const key of [...this.points.keys()]) {
      if (!keys.has(key)) this.unregisterChunk(key);
    }
  }

  createItem(point) {
    const group = new THREE.Group();
    group.name = 'gas_can';
    const body = new THREE.Mesh(BODY_GEO, this.bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    const top = new THREE.Mesh(TOP_GEO, this.topMat);
    top.position.y = 0.51;
    top.castShadow = true;
    group.add(top);
    const stripe = new THREE.Mesh(STRIPE_GEO, this.stripeMat);
    stripe.position.y = 0.08;
    group.add(stripe);
    const cap = new THREE.Mesh(CAP_GEO, this.darkMat);
    cap.position.y = 0.62;
    cap.castShadow = true;
    group.add(cap);
    const handle = new THREE.Mesh(HANDLE_GEO, this.darkMat);
    handle.position.set(0.02, 0.66, 0);
    handle.rotation.x = Math.PI / 2;
    group.add(handle);
    const ring = new THREE.Mesh(RING_GEO, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.52;
    group.add(ring);
    const label = new THREE.Sprite(this.labelMaterial);
    label.position.y = 1.18;
    label.scale.set(1.1, 0.38, 1);
    group.add(label);
    const ground = this.world.getGround(point.x, point.z, 0);
    group.position.set(point.x, ground + 0.58, point.z);
    this.scene.add(group);
    return {
      id: 'gas_can_' + point.x.toFixed(1) + '_' + point.z.toFixed(1),
      x: point.x,
      z: point.z,
      group,
      ring,
      baseY: ground + 0.58,
      phase: point.phase || 0,
      point,
      active: true
    };
  }

  spawnPoint(point) {
    if (!point || point.item) return null;
    if (this.activeCount() >= this.maxItems) return null;
    const item = this.createItem(point);
    point.item = item;
    this.items.push(item);
    return item;
  }

  spawnAt(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    return this.spawnPoint({ x, z, phase: Math.random() * Math.PI * 2, nextAt: this.time, item: null });
  }

  activeCount() {
    return this.items.filter((item) => item.active).length;
  }

  update(dt) {
    this.time += dt;
    for (const points of this.points.values()) {
      for (const point of points) {
        if (!point.item && this.time >= point.nextAt) {
          if (!this.spawnPoint(point)) point.nextAt = this.time + 2;
        }
      }
    }
    for (const item of this.items) {
      if (!item.active) continue;
      item.group.rotation.y += dt * 0.65;
      item.group.position.y = item.baseY + Math.sin(this.time * 2.2 + item.phase) * 0.1;
      item.ring.rotation.z += dt * 1.3;
    }
  }

  findNearest(x, z, radius = this.pickupRadius) {
    let best = null;
    let bestDist = radius;
    for (const item of this.items) {
      if (!item.active) continue;
      const d = Math.hypot(item.x - x, item.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  collectNear(x, z, collector = null, radius = this.pickupRadius) {
    const item = this.findNearest(x, z, radius);
    if (!item) return null;
    item.active = false;
    if (item.group.parent) item.group.parent.remove(item.group);
    this.items = this.items.filter((entry) => entry !== item);
    const point = item.point;
    if (point) {
      point.item = null;
      point.nextAt = this.time + this.respawnTime;
    }
    this.onPickup(item, collector);
    return item;
  }

  removeItem(item) {
    if (!item) return;
    if (item.group.parent) item.group.parent.remove(item.group);
    item.active = false;
    this.items = this.items.filter((entry) => entry !== item);
    if (item.point) item.point.item = null;
  }

  dispose() {
    for (const item of [...this.items]) this.removeItem(item);
    this.items = [];
    this.points.clear();
    this.bodyMat.dispose();
    this.topMat.dispose();
    this.stripeMat.dispose();
    this.darkMat.dispose();
    this.ringMat.dispose();
    this.labelMaterial.dispose();
    this.labelTexture.dispose();
  }
}
