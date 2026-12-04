// roofLoot.js - Armas y munición aleatorias en techos de casas.
import * as THREE from 'three';
import { getWeapon, getAmmoType } from './weapons.js';
import { createWeaponMesh } from './viewmodel.js';

const COLLECTED_PREFIX = 'hikland_roof_loot_v1_';
const SPAWN_CHANCE = 0.18;
const PICKUP_RADIUS = 3.2;
const WEAPON_DROPS = ['rifle', 'shotgun'];
const AMMO_DROPS = ['light', 'medium', 'heavy'];

function hashString(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function houseKey(feature) {
  return `${feature.kind}:${Math.round(feature.x * 10)}:${Math.round(feature.z * 10)}`;
}

export class RoofLootSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.seed = options.seed || 'torre-roja';
    this.world = options.world || null;
    this.terrain = options.terrain || null;
    this.items = [];
    this.chunks = new Map();
    this.near = null;
    this.collected = this.readCollected();
    this.ringGeometry = new THREE.TorusGeometry(0.5, 0.035, 8, 24);
    this.boxGeometry = new THREE.BoxGeometry(0.36, 0.2, 0.36);
    this.bandGeometry = new THREE.BoxGeometry(0.38, 0.035, 0.38);
  }

  readCollected() {
    try {
      const raw = JSON.parse(localStorage.getItem(COLLECTED_PREFIX + this.seed) || '[]');
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (e) {
      return new Set();
    }
  }

  saveCollected() {
    try {
      localStorage.setItem(COLLECTED_PREFIX + this.seed, JSON.stringify([...this.collected]));
    } catch (e) {
      /* sin espacio: el objeto se volverá a generar en otra sesión */
    }
  }

  registerChunk(chunk) {
    if (!chunk || !chunk.key || this.chunks.has(chunk.key)) return;
    const features = chunk.mapFeatures || chunk.features || [];
    const list = [];
    for (const feature of features) {
      if (!feature || (feature.kind !== 'building' && feature.kind !== 'cabin')) continue;
      if (!(feature.h >= 2.4)) continue;
      const key = houseKey(feature);
      if (hashString(this.seed + '|' + key) > SPAWN_CHANCE) continue;
      const spot = this.findRoofSpot(feature);
      if (!spot) continue;
      const overlapping = this.items.some((existing) =>
        Math.hypot(existing.x - spot.x, existing.z - spot.z) < 2.5
      );
      if (overlapping) continue;
      const item = this.makeItem(feature, key, spot);
      if (!item) continue;
      item.chunkKey = chunk.key;
      this.scene.add(item.group);
      list.push(item);
      this.items.push(item);
    }
    this.chunks.set(chunk.key, list);
  }

  unregisterChunk(chunkKey) {
    const list = this.chunks.get(chunkKey);
    if (!list) return;
    for (const item of list) {
      this.scene.remove(item.group);
      const index = this.items.indexOf(item);
      if (index >= 0) this.items.splice(index, 1);
    }
    this.chunks.delete(chunkKey);
    if (this.near && this.near.chunkKey === chunkKey) this.near = null;
  }

  findRoofSpot(feature) {
    if (!this.world || !this.world.getCollidersNear) return null;
    const colliders = this.world.getCollidersNear({ x: feature.x, z: feature.z }, 14);
    let best = null;
    for (const collider of colliders) {
      if (!collider || !collider.climb || !collider.min || !collider.max) continue;
      const inside = feature.x > collider.min.x - 0.8 && feature.x < collider.max.x + 0.8
        && feature.z > collider.min.z - 0.8 && feature.z < collider.max.z + 0.8;
      if (!inside) continue;
      if (!best || collider.max.y > best.max.y) best = collider;
    }
    if (!best) return null;
    const climb = best.climb;
    return {
      x: climb.x + (climb.inX || 0) * 1.05,
      z: climb.z + (climb.inZ || 0) * 1.05,
      y: climb.topY + 0.42
    };
  }

  makeItem(feature, key, spot) {
    const roll = hashString(this.seed + '|loot|' + key);
    let kind;
    let type;
    let name;
    let amount;

    if (roll < 0.32) {
      kind = 'weapon';
      type = WEAPON_DROPS[Math.floor(hashString(this.seed + '|weapon|' + key) * WEAPON_DROPS.length)];
      const weapon = getWeapon(type);
      const ammo = getAmmoType(weapon.ammoType);
      name = weapon.name;
      amount = ammo.pickup;
    } else {
      kind = 'ammo';
      type = AMMO_DROPS[Math.floor(hashString(this.seed + '|ammo|' + key) * AMMO_DROPS.length)];
      const ammo = getAmmoType(type);
      name = 'Munición ' + ammo.name.toLowerCase();
      amount = ammo.pickup;
    }

    const id = `${key}|${kind}|${type}`;
    if (this.collected.has(id)) return null;

    const group = this.createItemMesh(kind, type);
    group.position.set(spot.x, spot.y, spot.z);
    group.userData.phase = hashString(this.seed + '|phase|' + key) * Math.PI * 2;
    group.userData.baseY = spot.y;
    group.userData.spin = kind === 'weapon' ? 0.55 : 0.35;

    return {
      id,
      kind,
      type,
      name,
      amount,
      chunkKey: feature.chunkKey || null,
      x: spot.x,
      y: spot.y,
      z: spot.z,
      baseY: spot.y,
      phase: group.userData.phase,
      spin: group.userData.spin,
      group
    };
  }

  createItemMesh(kind, type) {
    const group = new THREE.Group();

    if (kind === 'weapon') {
      const model = createWeaponMesh(type);
      model.scale.setScalar(0.85);
      model.position.y = 0.22;
      model.rotation.set(0.16, Math.PI * 0.35, -0.12);
      group.add(model);
    } else {
      const def = getAmmoType(type);
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(def.color),
        roughness: 0.55,
        metalness: 0.2
      });
      const dark = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.8 });
      const core = new THREE.Mesh(this.boxGeometry, dark);
      core.position.y = 0.18;
      group.add(core);
      const band = new THREE.Mesh(this.bandGeometry, material);
      band.position.y = 0.18;
      group.add(band);
    }

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: kind === 'weapon' ? 0xffd966 : new THREE.Color(getAmmoType(type).color),
      transparent: true,
      opacity: 0.85
    });
    const ring = new THREE.Mesh(this.ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    group.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });

    return group;
  }

  update(dt, now, player) {
    this.near = null;
    let bestDistance = PICKUP_RADIUS;
    const eyeY = player.y + 1.0;
    const t = now * 0.001;

    for (const item of this.items) {
      item.group.position.y = item.baseY + Math.sin(t * 2.2 + item.phase) * 0.08;
      item.group.rotation.y += dt * item.spin;
      const dx = player.x - item.x;
      const dy = eyeY - item.y;
      const dz = player.z - item.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance < bestDistance) {
        bestDistance = distance;
        this.near = item;
      }
    }
  }

  prompt() {
    return this.near ? 'E: recoger ' + this.near.name : '';
  }

  getNear() {
    return this.near;
  }

  pickup() {
    const item = this.near;
    if (!item) return null;
    this.scene.remove(item.group);
    const index = this.items.indexOf(item);
    if (index >= 0) this.items.splice(index, 1);
    this.collected.add(item.id);
    this.saveCollected();
    this.near = null;
    return {
      kind: item.kind,
      type: item.type,
      name: item.name,
      amount: item.amount,
      id: item.id
    };
  }

  dispose() {
    for (const item of this.items) this.scene.remove(item.group);
    this.items = [];
    this.chunks.clear();
    this.near = null;
  }

  debug() {
    return {
      count: this.items.length,
      collected: this.collected.size,
      items: this.items.map((item) => ({
        kind: item.kind,
        type: item.type,
        name: item.name,
        x: Math.round(item.x),
        y: Math.round(item.y * 10) / 10,
        z: Math.round(item.z)
      }))
    };
  }
}
