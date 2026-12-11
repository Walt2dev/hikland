import * as THREE from 'three';
import { FLORA_SPECIMENS } from './shopCatalogs.js?v=20261222curiosidad';

const SPEC_BY_ID = new Map(FLORA_SPECIMENS.map((spec) => [spec.id, spec]));

const BIOME_FLORA = {
  highland: ['flor_montana', 'hongo_bosque'],
  cold_plateau: ['flor_montana', 'hongo_brillante'],
  wasteland: ['flor_montana', 'flor_desierto'],
  river_valley: ['hongo_bosque', 'hongo_brillante', 'flor_montana'],
  countryside: ['hongo_bosque', 'flor_montana'],
  desert: ['flor_desierto'],
  sacred: ['hongo_bosque'],
  urban_coast: ['alga_costera'],
  tropical_coast: ['alga_costera', 'hongo_brillante'],
  sea: []
};

const DEFAULT_KEY = 'hikland_flora_v1';

export class FloraSystem {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.world = options.world || null;
    this.getPlayer = options.getPlayer || (() => ({ x: 0, z: 0 }));
    this.storageKey = options.storageKey || DEFAULT_KEY;
    this.knownKey = options.knownKey || (this.storageKey + '_known');
    this.onPickup = options.onPickup || null;
    this.maxNodes = options.maxNodes || 22;
    this.counts = this.load();
    this.known = this.loadKnown();
    this.nodes = [];
    this.spawnTimer = 0;
    this.time = 0;
    this.initialBurst = 0;
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (e) {
      return {};
    }
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.counts));
    } catch (e) { /* noop */ }
  }

  loadKnown() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.knownKey) || '[]');
      return new Set(Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : []);
    } catch (e) {
      return new Set();
    }
  }

  saveKnown() {
    try {
      localStorage.setItem(this.knownKey, JSON.stringify([...this.known]));
    } catch (e) { /* noop */ }
  }

  isKnown(id) {
    return this.known.has(id);
  }

  markKnown(id) {
    if (!id || this.known.has(id)) return false;
    this.known.add(id);
    this.saveKnown();
    return true;
  }

  count(id) {
    return Math.max(0, Number(this.counts[id]) || 0);
  }

  total() {
    return Object.values(this.counts).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }

  biomeAt(x, z) {
    if (this.terrain && this.terrain.regionAt) {
      const region = this.terrain.regionAt(x, z);
      if (region && region.biome) return region.biome;
    }
    if (this.terrain && this.terrain.zoneAt) {
      const zone = this.terrain.zoneAt(x, z);
      if (zone && BIOME_FLORA[zone]) return zone;
    }
    const h = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
    return h > 45 ? 'highland' : 'countryside';
  }

  buildMesh(spec) {
    const group = new THREE.Group();
    const color = new THREE.Color(spec.color || '#9be36a');
    const glow = spec.id === 'hongo_brillante';
    const capMat = new THREE.MeshStandardMaterial({
      color,
      emissive: glow ? color : 0x000000,
      emissiveIntensity: glow ? 0.85 : 0,
      roughness: 0.6
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xd9e6c2, roughness: 0.8 });

    if (spec.id.startsWith('hongo')) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.28, 6), stemMat);
      stem.position.y = 0.14;
      group.add(stem);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
      cap.position.y = 0.3;
      cap.scale.y = 0.72;
      group.add(cap);
    } else if (spec.id.startsWith('alga')) {
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5 + i * 0.05, 4), capMat);
        const a = (i / 4) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.08, 0.24, Math.sin(a) * 0.08);
        blade.rotation.z = Math.cos(a) * 0.28;
        blade.rotation.x = Math.sin(a) * 0.28;
        group.add(blade);
      }
    } else {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.42, 6), stemMat);
      stem.position.y = 0.21;
      group.add(stem);
      for (let i = 0; i < 5; i++) {
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), capMat);
        const a = (i / 5) * Math.PI * 2;
        petal.position.set(Math.cos(a) * 0.11, 0.46, Math.sin(a) * 0.11);
        petal.scale.set(1, 0.6, 1);
        group.add(petal);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), capMat);
      core.position.y = 0.47;
      group.add(core);
    }

    group.traverse((obj) => { if (obj.isMesh) obj.castShadow = false; });
    return group;
  }

  spawnAt(x, z, id) {
    const spec = SPEC_BY_ID.get(id);
    if (!spec || !this.terrain) return null;
    const y = this.terrain.heightAt(x, z);
    if (!Number.isFinite(y) || y < 0.6) return null;
    const group = this.buildMesh(spec);
    group.position.set(x, y, z);
    group.rotation.y = Math.random() * Math.PI * 2;
    if (this.scene) this.scene.add(group);
    const node = { id, spec, x, z, y, group, phase: Math.random() * Math.PI * 2 };
    this.nodes.push(node);
    return node;
  }

  trySpawnAround(px, pz) {
    for (let attempt = 0; attempt < 10; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 12 + Math.random() * 43;
      const x = px + Math.cos(angle) * dist;
      const z = pz + Math.sin(angle) * dist;
      const biome = this.biomeAt(x, z);
      const pool = BIOME_FLORA[biome];
      if (!pool || !pool.length) continue;
      if (this.world && this.world.getCollidersNear) {
        const hits = this.world.getCollidersNear({ x, z }, 1.4);
        if (hits && hits.length) continue;
      }
      let tooClose = false;
      for (const node of this.nodes) {
        if (Math.hypot(node.x - x, node.z - z) < 3) { tooClose = true; break; }
      }
      if (tooClose) continue;
    const id = this.pickSpecimenForEnv(pool, this.lastEnv);
      return this.spawnAt(x, z, id);
    }
    return null;
  }

  pickSpecimenForEnv(pool, env = {}) {
    if (!pool || !pool.length) return null;
    const isNight = typeof env.dayFactor === 'number' && env.dayFactor < 0.35;
    const isRain = (Number(env.rain) || 0) > 0.15;
    if (isNight && pool.includes('hongo_brillante') && Math.random() < 0.65) return 'hongo_brillante';
    if (isRain && pool.includes('hongo_bosque') && Math.random() < 0.6) return 'hongo_bosque';
    return pool[Math.floor(Math.random() * pool.length)];
  }

  getEcologyReport(node, env = null) {
    const e = env || this.lastEnv || {};
    const spec = node ? node.spec : null;
    if (!spec) return null;
    const dayFactor = typeof e.dayFactor === 'number' ? e.dayFactor : 0.7;
    const rain = Number(e.rain) || 0;
    const snow = Number(e.snow) || 0;
    const overcast = Number(e.overcast) || 0;
    let photo = Math.round(25 + dayFactor * 65 - overcast * 22 + rain * 12);
    if (spec.id === 'hongo_brillante') {
      photo = Math.round(35 + (1 - dayFactor) * 58 + rain * 15);
    } else if (spec.id === 'flor_desierto') {
      photo = Math.round(40 + (1 - Math.abs(dayFactor - 0.45)) * 45 + rain * 25);
    }
    photo = Math.max(12, Math.min(99, photo));
    const weatherTag = snow > 0.2 ? 'nieve' : (rain > 0.15 ? 'lluvia' : (dayFactor < 0.3 ? 'noche' : 'despejado'));
    return {
      photosynthesis: photo,
      nutrientCycle: spec.nutrientCycle || 'Ciclo carbono-nitrógeno local.',
      adaptation: spec.adaptation || 'Adaptación dinámica al bioma y microclima.',
      weatherTag,
      season: e.season || 'spring'
    };
  }

  update(dt, env = null) {
    this.time += dt;
    if (env) this.lastEnv = env;
    const e = this.lastEnv || {};
    const dayFactor = typeof e.dayFactor === 'number' ? e.dayFactor : 0.7;
    const rain = Number(e.rain) || 0;
    const snow = Number(e.snow) || 0;
    const isNight = dayFactor < 0.35;
    const p = this.getPlayer();
    if (this.initialBurst < 8) {
      this.initialBurst += 1;
      for (let i = 0; i < 3; i++) this.trySpawnAround(p.x, p.z);
    }
    this.spawnTimer += dt;
    if (this.spawnTimer >= 0.7) {
      this.spawnTimer = 0;
      if (this.nodes.length < this.maxNodes) this.trySpawnAround(p.x, p.z);
    }
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      if (Math.hypot(node.x - p.x, node.z - p.z) > 96) {
        if (node.group && node.group.parent) this.scene.remove(node.group);
        this.nodes.splice(i, 1);
        continue;
      }
      if (node.group) {
        const pulse = 1 + Math.sin(this.time * 2.1 + node.phase) * 0.05;
        let ecoScale = 1.0;
        if (node.id === 'hongo_brillante') ecoScale = isNight ? 1.24 * pulse : 0.85;
        else if (node.id === 'flor_desierto') ecoScale = rain > 0.12 ? 1.22 : (isNight ? 0.82 : 1.05);
        else if (node.id === 'flor_montana') ecoScale = snow > 0.15 ? 1.15 : 1.0;
        else if (node.id === 'hongo_bosque') ecoScale = rain > 0.12 ? 1.2 : 0.96;
        node.group.scale.setScalar(ecoScale);
        node.group.position.y = node.y + Math.sin(this.time * 1.6 + node.phase) * 0.03;
        node.group.rotation.y += dt * (0.15 + rain * 0.35);
      }
    }
  }

  getNear(radius = 3.2) {
    const p = this.getPlayer();
    let best = null;
    let bestD = radius;
    for (const node of this.nodes) {
      const d = Math.hypot(node.x - p.x, node.z - p.z);
      if (d < bestD && Math.abs(node.y - (p.y || node.y)) < 2.6) { best = node; bestD = d; }
    }
    return best;
  }

  prompt(node) {
    if (!node) return '';
    return 'E: recolectar y escanear ' + node.spec.name + ' · F: escáner eco';
  }

  scanNear(radius = 8.5, env = null) {
    const node = this.getNear(radius);
    if (!node) return null;
    const report = this.getEcologyReport(node, env);
    this.markKnown(node.id);
    return { node, spec: node.spec, report };
  }

  pickup() {
    const node = this.getNear(3.2);
    if (!node) return null;
    const firstTime = !this.isKnown(node.id);
    this.counts[node.id] = this.count(node.id) + 1;
    this.save();
    this.markKnown(node.id);
    if (node.group && node.group.parent) this.scene.remove(node.group);
    const idx = this.nodes.indexOf(node);
    if (idx >= 0) this.nodes.splice(idx, 1);
    if (this.onPickup) this.onPickup(node.spec, this.count(node.id), firstTime);
    return node.spec;
  }

  getSellList() {
    return FLORA_SPECIMENS.filter((spec) => this.count(spec.id) > 0).map((spec) => ({
      id: spec.id,
      name: spec.name,
      price: spec.price,
      count: this.count(spec.id),
      category: 'Muestra',
      desc: 'Muestra recolectada en el mundo. El boticario la compra para sus estudios.'
    }));
  }

  sell(id, qty = 1) {
    const have = this.count(id);
    const amount = Math.max(0, Math.min(have, Math.round(Number(qty) || 0)));
    if (!amount) return 0;
    this.counts[id] = have - amount;
    if (this.counts[id] <= 0) delete this.counts[id];
    this.save();
    return amount;
  }

  dispose() {
    for (const node of this.nodes) {
      if (node.group && node.group.parent) this.scene.remove(node.group);
    }
    this.nodes = [];
  }
}
