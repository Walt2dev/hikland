import * as THREE from 'three';
import { SEA_LEVEL, mulberry32 } from './terrain.js';
import { getEconomy, draccoinValue } from './economy.js';

const CHUNK_SIZE = 64;
const COIN_GEO = new THREE.CylinderGeometry(0.27, 0.27, 0.06, 18);
const RING_GEO = new THREE.TorusGeometry(0.39, 0.022, 6, 22);

export class DraccoinSystem {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.seed = Number.isFinite(opts.seed) ? opts.seed : (terrain.seedHash || 1);
    this.maxItems = opts.maxItems || 60;
    this.pickupRadius = opts.pickupRadius || 1.8;
    this.respawnTime = opts.respawnTime || getEconomy().draccoinRespawn || 90;
    this.onPickup = opts.onPickup || (() => {});
    this.points = new Map();
    this.items = [];
    this.time = 0;
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xffcc33,
      emissive: 0x7a4c00,
      emissiveIntensity: 0.75,
      roughness: 0.28,
      metalness: 0.72
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe58a,
      transparent: true,
      opacity: 0.6,
      depthWrite: false
    });
  }

  chunkRng(chunk) {
    const a = (this.seed ^ Math.imul(chunk.cx | 0, 374761393) ^ Math.imul(chunk.cz | 0, 668265263)) >>> 0;
    return mulberry32(a);
  }

  validSpot(x, z, clearance = 1.25) {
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
        && ground + 2.1 > c.min.y && ground < c.max.y + 0.25) return false;
    }
    return true;
  }

  makeChunkPoints(chunk) {
    const rng = this.chunkRng(chunk);
    const baseX = chunk.cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const baseZ = chunk.cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    const count = 3 + (rng() < 0.45 ? 1 : 0);
    const points = [];
    let attempts = 0;
    while (attempts < 22 && points.length < count) {
      attempts++;
      const x = baseX + (rng() - 0.5) * CHUNK_SIZE * 0.76;
      const z = baseZ + (rng() - 0.5) * CHUNK_SIZE * 0.76;
      if (!this.validSpot(x, z)) continue;
      if (points.some(p => Math.hypot(p.x - x, p.z - z) < 5.5)) continue;
      points.push({
        x,
        z,
        value: draccoinValue(rng),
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
    group.name = 'draccoin';
    const coin = new THREE.Mesh(COIN_GEO, this.coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.castShadow = true;
    group.add(coin);
    const ring = new THREE.Mesh(RING_GEO, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.02;
    group.add(ring);
    const ground = this.world.getGround(point.x, point.z, 0);
    group.position.set(point.x, ground + 0.72, point.z);
    this.scene.add(group);
    return {
      id: 'draccoin_' + point.x.toFixed(1) + '_' + point.z.toFixed(1),
      x: point.x,
      z: point.z,
      value: point.value,
      group,
      coin,
      ring,
      baseY: ground + 0.72,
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

  activeCount() {
    return this.items.filter(item => item.active).length;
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
      item.group.rotation.y += dt * 2.1;
      item.coin.rotation.y += dt * 2.8;
      item.group.position.y = item.baseY + Math.sin(this.time * 2.5 + item.phase) * 0.09;
      item.ring.rotation.z += dt * 1.5;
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
    item.group.visible = false;
    if (item.group.parent) item.group.parent.remove(item.group);
    this.items = this.items.filter(entry => entry !== item);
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
    this.items = this.items.filter(entry => entry !== item);
    if (item.point) item.point.item = null;
  }

  dispose() {
    for (const item of [...this.items]) this.removeItem(item);
    this.items = [];
    this.points.clear();
    this.coinMat.dispose();
    this.ringMat.dispose();
  }
}
