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
    this.maxNodes = options.maxNodes || 14;
    this.counts = this.load();
    this.known = this.loadKnown();
    this.nodes = [];
    this.spawnTimer = 0;
    this.time = 0;
    this.initialBurst = 0;
    this._matCache = new Map();
    this._geoCache = {};
  }

  getSharedMat(key, factory) {
    if (this._matCache.has(key)) return this._matCache.get(key);
    const mat = factory();
    mat.userData.shared = true;
    this._matCache.set(key, mat);
    return mat;
  }

  getSharedGeo(key, factory) {
    if (this._geoCache[key]) return this._geoCache[key];
    const geo = factory();
    geo.userData.shared = true;
    this._geoCache[key] = geo;
    return geo;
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
    const colorHex = spec.color || '#9be36a';
    const glow = spec.id === 'hongo_brillante';
    const capMat = this.getSharedMat('cap:' + spec.id, () => new THREE.MeshLambertMaterial({
      color: colorHex,
      emissive: glow ? colorHex : 0x000000,
      emissiveIntensity: glow ? 0.7 : 0
    }));
    const stemMat = this.getSharedMat('stem', () => new THREE.MeshLambertMaterial({ color: 0xe6e4cf }));
    const leafMat = this.getSharedMat('leaf', () => new THREE.MeshLambertMaterial({ color: 0x3f8f45, side: THREE.DoubleSide }));
    const centerMat = this.getSharedMat('center', () => new THREE.MeshLambertMaterial({ color: 0xffd166 }));

    if (spec.id.startsWith('hongo')) {
      const stemGeo = this.getSharedGeo('m_stem', () => new THREE.CylinderGeometry(0.035, 0.06, 0.3, 6));
      const capGeo = this.getSharedGeo('m_cap', () => new THREE.SphereGeometry(0.18, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.56));
      const mossGeo = this.getSharedGeo('m_moss', () => new THREE.CylinderGeometry(0.26, 0.3, 0.05, 7));
      const moss = new THREE.Mesh(mossGeo, leafMat);
      moss.position.y = 0.025;
      group.add(moss);
      const specs = [
        { x: 0, z: 0, s: 1.05, tilt: 0.05 },
        { x: 0.16, z: 0.08, s: 0.72, tilt: -0.18 },
        { x: -0.14, z: 0.1, s: 0.58, tilt: 0.22 }
      ];
      for (const m of specs) {
        const sub = new THREE.Group();
        sub.position.set(m.x, 0.02, m.z);
        sub.scale.setScalar(m.s);
        sub.rotation.z = m.tilt;
        const st = new THREE.Mesh(stemGeo, stemMat);
        st.position.y = 0.15;
        sub.add(st);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 0.29;
        cap.scale.y = 0.72;
        sub.add(cap);
        group.add(sub);
      }
    } else if (spec.id.startsWith('alga')) {
      const frondGeo = this.getSharedGeo('alga_frond', () => {
        const g = new THREE.PlaneGeometry(0.14, 0.62, 1, 3);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i) + 0.31;
          p.setY(i, y);
          p.setX(i, p.getX(i) * (1 - y * 0.55));
          p.setZ(i, Math.sin(y * 7) * 0.08);
        }
        g.computeVertexNormals();
        return g;
      });
      for (let i = 0; i < 6; i++) {
        const blade = new THREE.Mesh(frondGeo, capMat);
        const a = (i / 6) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.07, 0.01, Math.sin(a) * 0.07);
        blade.rotation.y = a;
        blade.rotation.x = 0.26 + (i % 2) * 0.12;
        group.add(blade);
      }
    } else {
      const stemGeo = this.getSharedGeo('f_stem', () => new THREE.CylinderGeometry(0.018, 0.026, 0.44, 5));
      const leafGeo = this.getSharedGeo('f_leaf', () => new THREE.ConeGeometry(0.08, 0.28, 4));
      const petalGeo = this.getSharedGeo('f_petal', () => {
        const g = new THREE.SphereGeometry(0.09, 6, 5);
        g.scale(0.85, 0.35, 1.45);
        return g;
      });
      const coreGeo = this.getSharedGeo('f_core', () => new THREE.SphereGeometry(0.07, 6, 5));

      const stem = new THREE.Mesh(stemGeo, leafMat);
      stem.position.y = 0.22;
      group.add(stem);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        const lf = new THREE.Mesh(leafGeo, leafMat);
        lf.position.set(Math.cos(a) * 0.12, 0.09, Math.sin(a) * 0.12);
        lf.rotation.y = -a;
        lf.rotation.z = -0.95;
        group.add(lf);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(petalGeo, capMat);
        petal.position.set(Math.cos(a) * 0.13, 0.45, Math.sin(a) * 0.13);
        petal.rotation.y = -a + Math.PI / 2;
        petal.rotation.x = -0.25;
        group.add(petal);
      }
      const core = new THREE.Mesh(coreGeo, centerMat);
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
    for (const mat of this._matCache.values()) mat.dispose();
    this._matCache.clear();
    for (const geo of Object.values(this._geoCache)) geo.dispose();
    this._geoCache = {};
  }
}
