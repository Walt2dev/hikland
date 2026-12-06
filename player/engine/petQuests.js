// petQuests.js - Duenos que pierden a su mascota por la noche.
// Flujo: un dueno te pide la FOTO de su mascota -> de noche la fotografias (P)
// y la atrapas con la linterna (L) -> vuelves a su casa: aura VERDE + pago y
// agradecimiento -> puedes "entrar" a ver al dueno y a su mascota reunidos.
import * as THREE from 'three';
import { PET_CATALOG } from './pets.js?v=20261216pets2';

const PREFIX = 'hikland_petquests_v1_';
const MAX_OWNERS = 18;
const REWARD = 60;

function hashString(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

export class PetQuestSystem {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.seed = options.seed || 'marcopolo';
    this.getHouses = options.getHouses || (() => []);
    this.getPlayer = options.getPlayer || (() => null);
    this.onToast = options.onToast || (() => {});
    this.onReward = options.onReward || (() => {});
    this.reward = options.reward || REWARD;
    this.state = this.load();
    this.auras = new Map();
    this.pulse = 0;
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFIX + this.seed) || 'null');
      if (raw && typeof raw === 'object' && raw.owners) return raw;
    } catch (e) { /* noop */ }
    return { version: 1, owners: {}, order: [], carried: [] };
  }

  save() {
    try { localStorage.setItem(PREFIX + this.seed, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  ensureOwners() {
    if (this.state.order.length) return;
    const houses = (this.getHouses() || []).filter((h) => h && Number.isFinite(h.x) && Number.isFinite(h.z));
    if (!houses.length) return;
    const ranked = houses
      .map((h) => ({ h, r: hashString(this.seed + '|owner|' + h.key) }))
      .sort((a, b) => a.r - b.r)
      .slice(0, Math.min(MAX_OWNERS, houses.length));
    let index = 0;
    for (const { h } of ranked) {
      const def = PET_CATALOG[index % PET_CATALOG.length];
      index += 1;
      const id = h.key;
      if (this.state.owners[id]) continue;
      this.state.owners[id] = {
        id,
        x: h.x, z: h.z, w: h.w || 6, d: h.d || 6, h: h.h || 4, kind: h.kind || 'building',
        breed: def.breed, species: def.species, fact: def.fact,
        status: 'idle', photo: false, captured: false, paid: false
      };
      this.state.order.push(id);
    }
    this.save();
  }

  ownerById(id) {
    const o = this.state.owners[id] || null;
    if (!o) return null;
    return o;
  }

  nearestOwnerHouse(x, z, radius = 9, statuses = null) {
    this.ensureOwners();
    let best = null;
    let bestD = radius;
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (!o) continue;
      if (statuses && !statuses.includes(o.status)) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < bestD) { best = o; bestD = d; }
    }
    return best;
  }

  nearestActiveOwner(x, z) {
    this.ensureOwners();
    let best = null;
    let bestD = Infinity;
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (!o || o.status !== 'asked') continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < bestD) { best = o; bestD = d; }
    }
    return best;
  }

  wantedOwner() {
    this.ensureOwners();
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (o && o.status === 'asked') return o;
    }
    return null;
  }

  wantedBreed() {
    const owner = this.wantedOwner();
    return owner ? owner.breed : null;
  }

  hasCarried(breed) {
    return this.state.carried.some((b) => b === breed);
  }

  notePhoto(breed) {
    this.ensureOwners();
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (o && o.breed === breed && o.status === 'asked' && !o.photo) {
        o.photo = true;
        this.save();
      }
    }
  }

  noteCapture(pet) {
    if (!pet || !pet.breed) return;
    this.ensureOwners();
    if (!this.state.carried.includes(pet.breed)) this.state.carried.push(pet.breed);
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (o && o.breed === pet.breed && o.status === 'asked') {
        o.captured = true;
        o.fact = o.fact || pet.fact;
      }
    }
    this.save();
  }

  // Interaccion al pulsar E cerca de la casa de un dueno.
  talk(id) {
    const o = this.ownerById(id);
    if (!o) return { type: 'none' };
    if (o.status === 'idle') {
      o.status = 'asked';
      o.photo = false;
      o.captured = false;
      this.save();
      return { type: 'request', owner: o, breed: o.breed, species: o.species, fact: o.fact };
    }
    if (o.status === 'asked') {
      if (o.captured || this.hasCarried(o.breed)) {
        o.status = 'delivered';
        o.paid = true;
        this.state.carried = this.state.carried.filter((b) => b !== o.breed);
        if (this.onDeliverHouse) this.onDeliverHouse(o);
        this.save();
        this.onReward(this.reward, { owner: o, breed: o.breed, species: o.species });
        return { type: 'delivered', owner: o, breed: o.breed, species: o.species, fact: o.fact, reward: this.reward };
      }
      return { type: 'searching', owner: o, breed: o.breed, species: o.species, fact: o.fact };
    }
    // delivered / paid -> entrar a verlos
    return { type: 'enter', owner: o, breed: o.breed, species: o.species, fact: o.fact };
  }

  spawnGreenAura(owner) {
    if (!this.scene || !owner || this.auras.has(owner.id)) return;
    let y = 0;
    try { y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(owner.x, owner.z) : 0; } catch (e) { y = 0; }
    const size = (Math.max(owner.w || 6, owner.d || 6) / 2 + 3) * 2;
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(size * 0.36, size * 0.5, 32),
      new THREE.MeshBasicMaterial({ color: 0x2fffa8, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(owner.x, y + 0.12, owner.z);
    mesh.renderOrder = 4;
    this.scene.add(mesh);
    this.auras.set(owner.id, mesh);
  }

  // Asegura el aura verde de casas ya entregadas (via realEstate).
  restoreAuras() {
    this.ensureOwners();
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (o && (o.status === 'delivered' || o.paid) && this.onDeliverHouse) this.onDeliverHouse(o);
    }
  }

  update(dt) {
    if (!this.auras.size) return;
    this.pulse += dt;
    const op = 0.55 + Math.sin(this.pulse * 2.2) * 0.18;
    for (const mesh of this.auras.values()) mesh.material.opacity = op;
  }

  dispose() {
    for (const mesh of this.auras.values()) {
      if (this.scene) this.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.auras.clear();
  }

  summary() {
    this.ensureOwners();
    let asked = 0;
    let delivered = 0;
    for (const id of this.state.order) {
      const o = this.state.owners[id];
      if (!o) continue;
      if (o.status === 'asked') asked += 1;
      if (o.status === 'delivered' || o.paid) delivered += 1;
    }
    return { owners: this.state.order.length, asked, delivered, carried: this.state.carried.length };
  }
}
