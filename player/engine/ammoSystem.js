import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';
import { getAmmoTypes, getAmmoType, addAmmo } from './weapons.js';

const CHUNK_SIZE = 64;
const ITEM_GEOMETRY = new THREE.BoxGeometry(0.34, 0.18, 0.34);
const RING_GEOMETRY = new THREE.TorusGeometry(0.32, 0.018, 6, 20);

export class AmmoSystem {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.maxItems = opts.maxItems || 12;
    this.respawnTime = opts.respawnTime || 24;
    this.pickupRadius = opts.pickupRadius || 2.4;
    this.particleBudget = opts.particleBudget || 90;
    this.onPickup = opts.onPickup || (() => {});
    this.points = new Map();
    this.items = [];
    this.time = 0;
    this.nextSpawn = 0;
    this.spawnCursor = 0;
    this.materials = new Map();
    this.ringMaterials = new Map();
    this.labels = new Map();
  }

  materialFor(type) {
    if (!this.materials.has(type)) {
      const def = getAmmoType(type);
      this.materials.set(type, new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.color,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.45
      }));
    }
    return this.materials.get(type);
  }

  ringMaterialFor(type) {
    if (!this.ringMaterials.has(type)) {
      const def = getAmmoType(type);
      this.ringMaterials.set(type, new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.62,
        depthWrite: false
      }));
    }
    return this.ringMaterials.get(type);
  }

  labelTexture(type, amount) {
    const key = type + ':' + amount;
    if (this.labels.has(key)) return this.labels.get(key);
    const def = getAmmoType(type);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(3, 8, 16, 0.82)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 84, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.short + '  ' + def.name.toUpperCase(), 128, 34);
    ctx.fillStyle = '#f0f6ff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('+' + amount, 128, 68);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    this.labels.set(key, texture);
    return texture;
  }

  createItem(point, type, amount, opts = {}) {
    const def = getAmmoType(type);
    const group = new THREE.Group();
    group.name = 'ammo_' + type;
    const core = new THREE.Mesh(ITEM_GEOMETRY, this.materialFor(type));
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);
    const ring = new THREE.Mesh(RING_GEOMETRY, this.ringMaterialFor(type));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.12;
    group.add(ring);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.labelTexture(type, amount),
      transparent: true,
      depthWrite: false
    }));
    sprite.position.y = 0.65;
    sprite.scale.set(0.9, 0.34, 1);
    group.add(sprite);
    const ground = this.world.getGround(point.x, point.z, 0);
    group.position.set(point.x, ground + 0.55, point.z);
    this.scene.add(group);
    return {
      id: 'ammo_' + type + '_' + Math.floor(Math.random() * 1e9),
      type,
      amount,
      point,
      chunkKey: point.chunkKey || null,
      group,
      baseY: ground + 0.55,
      spawnAt: this.time,
      active: true,
      collected: false,
      despawn: 0,
      oneShot: !!opts.oneShot,
      respawnAt: opts.oneShot ? 0 : this.time + this.respawnTime,
      phase: Math.random() * Math.PI * 2
    };
  }

  addPoint(point) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return;
    const key = point.chunkKey || 'free';
    let list = this.points.get(key);
    if (!list) {
      list = [];
      this.points.set(key, list);
    }
    for (const p of list) {
      if (Math.hypot(p.x - point.x, p.z - point.z) < 4.5) return;
    }
    list.push({ ...point, nextAt: this.time + Math.random() * 1.2 });
  }

  validSpot(x, z, clearance = 1.3) {
    if (this.world.bounds) {
      const hw = this.world.bounds.halfW - 2;
      const hd = this.world.bounds.halfD - 2;
      if (x < -hw || x > hw || z < -hd || z > hd) return false;
    }
    const ground = this.world.getGround(x, z, 0);
    if (ground < SEA_LEVEL + 0.2) return false;
    const colliders = this.world.getCollidersNear({ x, z }, clearance + 3);
    for (const c of colliders) {
      if (x > c.min.x - clearance && x < c.max.x + clearance
        && z > c.min.z - clearance && z < c.max.z + clearance
        && ground + 1.2 > c.min.y && ground < c.max.y + 0.3) return false;
    }
    return true;
  }

  makeChunkPoints(chunk) {
    const points = [];
    const baseX = chunk.cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const baseZ = chunk.cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    let attempts = 0;
    let made = 0;
    while (attempts < 14 && made < 2) {
      attempts++;
      const x = baseX + (Math.random() - 0.5) * CHUNK_SIZE * 0.72;
      const z = baseZ + (Math.random() - 0.5) * CHUNK_SIZE * 0.72;
      if (!this.validSpot(x, z, 1.4)) continue;
      points.push({ x, z, chunkKey: chunk.key });
      made++;
    }
    return points;
  }

  registerChunk(chunk) {
    if (!chunk || this.points.has(chunk.key)) return;
    const points = this.makeChunkPoints(chunk);
    this.points.set(chunk.key, points.map(p => ({ ...p, nextAt: this.time + Math.random() * 1.2 })));
  }

  unregisterChunk(chunkKey) {
    this.points.delete(chunkKey);
    for (const item of [...this.items]) {
      if (item.chunkKey === chunkKey) this.removeItem(item);
    }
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

  findNearest(x, y, z, radius = this.pickupRadius) {
    let best = null;
    let bestDist = radius;
    for (const item of this.items) {
      if (!item.active || item.collected) continue;
      const d = Math.hypot(x - item.group.position.x, y - item.group.position.y, z - item.group.position.z);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  activeItems() {
    return this.items.filter(item => item.active && !item.collected);
  }

  spawnAtPoint(point) {
    if (this.activeItems().length >= this.maxItems) return null;
    const types = getAmmoTypes();
    const def = types[Math.floor(Math.random() * types.length)];
    const item = this.createItem(point, def.id, def.pickup);
    this.items.push(item);
    return item;
  }

  dropAt(x, z, type, amount) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (this.activeItems().length >= this.maxItems + 4) return null;
    const item = this.createItem({ x, z, chunkKey: null }, type, amount || getAmmoType(type).pickup, { oneShot: true });
    this.items.push(item);
    return item;
  }

  spawnNearestOpenPoint(x, z) {
    for (let ring = 0; ring <= 28; ring += 3) {
      const steps = ring === 0 ? 1 : 8;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = x + Math.cos(a) * ring;
        const pz = z + Math.sin(a) * ring;
        if (this.validSpot(px, pz, 1.2)) return { x: px, z: pz, chunkKey: null };
      }
    }
    return null;
  }

  update(dt, player, now = performance.now()) {
    this.time += dt;
    let near = null;
    let nearDist = this.pickupRadius;
    const px = player && player.x !== undefined ? player.x : (player && player.foot ? player.foot.x : 0);
    const pz = player && player.z !== undefined ? player.z : (player && player.foot ? player.foot.z : 0);
    const py = player && player.y !== undefined ? player.y : (player && player.foot ? player.foot.y : 0);

    for (const item of [...this.items]) {
      if (!item.active) continue;
      if (item.collected) {
        item.despawn -= dt;
        const t = Math.max(0, item.despawn / 0.22);
        item.group.scale.setScalar(t);
        if (item.despawn <= 0) this.removeItem(item);
        continue;
      }
      const t = this.time - item.spawnAt;
      const appear = Math.min(1, t / 0.35);
      item.group.scale.setScalar(appear * (1 + Math.sin(this.time * 4 + item.phase) * 0.04));
      item.group.rotation.y += dt * 0.9;
      item.group.position.y = item.baseY + Math.sin(this.time * 2.4 + item.phase) * 0.12;
      item.group.children[1].rotation.z += dt * 1.4;
      item.group.children[2].position.y = 0.68 + Math.sin(this.time * 2 + item.phase) * 0.04;
      const d = Math.hypot(px - item.group.position.x, py - item.group.position.y, pz - item.group.position.z);
      if (d < nearDist) {
        nearDist = d;
        near = item;
      }
      if (item.oneShot) continue;
    }

    if (this.activeItems().length < this.maxItems) {
      const nowSpawn = this.time;
      const pointList = [];
      for (const [key, points] of this.points) {
        for (const p of points) {
          if (!this.items.some(item => item.active && !item.collected && item.point === p)) pointList.push(p);
        }
      }
      if (pointList.length && nowSpawn >= this.nextSpawn) {
        this.nextSpawn = nowSpawn + 0.12;
        for (let spawned = 0; spawned < 2 && this.activeItems().length < this.maxItems; spawned++) {
          const start = this.spawnCursor++ % pointList.length;
          for (let i = 0; i < pointList.length; i++) {
            const p = pointList[(start + i) % pointList.length];
            if (nowSpawn < p.nextAt) continue;
            if (!this.validSpot(p.x, p.z, 1.2)) {
              p.nextAt = nowSpawn + 3;
              continue;
            }
            const item = this.spawnAtPoint(p);
            if (item) {
              p.nextAt = nowSpawn + this.respawnTime + Math.random() * 8;
              break;
            }
          }
        }
      }
    }

    for (const p of this.points.values()) {
      for (const point of p) {
        if (point.nextAt < this.time - 1 && !this.items.some(item => item.active && !item.collected && item.point === point)) {
          point.nextAt = this.time + 1;
        }
      }
    }
    this.near = near;
    return near;
  }

  pickupItem(item, loadout) {
    if (!item || item.collected || !item.active) return null;
    const added = addAmmo(loadout, item.type, item.amount);
    if (added <= 0) return { full: true, type: item.type };
    item.collected = true;
    item.despawn = 0.22;
    this.onPickup(item.type, added, item);
    return { type: item.type, amount: added };
  }

  pickup(player, loadout) {
    if (!this.near || this.near.collected) return null;
    const item = this.near;
    const result = this.pickupItem(item, loadout);
    this.near = null;
    if (result) return result;
    return null;
  }

  getNear() {
    return this.near;
  }

  prompt() {
    if (!this.near || this.near.collected) return '';
    const def = getAmmoType(this.near.type);
    return 'E: recoger munición ' + def.name + ' (+' + this.near.amount + ')';
  }

  removeItem(item) {
    if (!item) return;
    item.active = false;
    if (item.group && item.group.parent) item.group.parent.remove(item.group);
    item.group.traverse(child => {
      if (child.isSprite && child.material) child.material.dispose();
    });
    this.items = this.items.filter(i => i !== item);
  }

  dispose() {
    for (const item of [...this.items]) this.removeItem(item);
    for (const mat of this.materials.values()) mat.dispose();
    for (const mat of this.ringMaterials.values()) mat.dispose();
    for (const tex of this.labels.values()) tex.dispose();
    this.points.clear();
    this.items = [];
  }
}
