// minerals.js - Sistema de descubrimiento y recolección de piedras y minerales especiales por zona.
// No altera el balance base del juego: registro ligero, colecciones por zona geológica y mallas facetadas brillantes.

import * as THREE from 'three';

const STORAGE_KEY = 'hikland_minerals_v1';
const TAU = Math.PI * 2;

export const MINERAL_CATALOG = [
  // 1. ZONA ALTA / RISCOS DE LA CASCADA
  {
    id: 'cuarzo_cristalino',
    name: 'Cuarzo Cristalino',
    zone: 'Zona Alta · Riscos de la Cascada',
    zoneKey: 'cascada',
    rarity: 'Poco común',
    rarityColor: '#9be7ff',
    color: 0xe6f8ff,
    emissive: 0x3da8d8,
    metalness: 0.25,
    roughness: 0.14,
    shape: 'spire',
    desc: 'Prismas translúcidos formados por corrientes frías en las cumbres y cornisas altas.'
  },
  {
    id: 'aguamarina',
    name: 'Agua-marina',
    zone: 'Zona Alta · Riscos de la Cascada',
    zoneKey: 'cascada',
    rarity: 'Raro',
    rarityColor: '#5ee7ff',
    color: 0x4ae0f5,
    emissive: 0x1680a6,
    metalness: 0.35,
    roughness: 0.12,
    shape: 'hex',
    desc: 'Gema turquesa pulida por la bruma perpetua de las cascadas de altura.'
  },
  {
    id: 'piedra_rocio',
    name: 'Piedra de Rocío',
    zone: 'Zona Alta · Riscos de la Cascada',
    zoneKey: 'cascada',
    rarity: 'Poco común',
    rarityColor: '#a6ffdb',
    color: 0xaefce0,
    emissive: 0x2ca87e,
    metalness: 0.28,
    roughness: 0.18,
    shape: 'cluster',
    desc: 'Mineral perlado que condensa microgotas luminosas en los miradores húmedos.'
  },

  // 2. CERROS ÁRIDOS / LADERAS DE ROCA ROJA
  {
    id: 'obsidiana_volcanica',
    name: 'Obsidiana Volcánica',
    zone: 'Cerros Áridos · Laderas de Roca Roja',
    zoneKey: 'arido',
    rarity: 'Poco común',
    rarityColor: '#c39bff',
    color: 0x251b33,
    emissive: 0x52218a,
    metalness: 0.72,
    roughness: 0.1,
    shape: 'blade',
    desc: 'Vidrio volcánico oscuro de aristas espejadas nacido en las fisuras de roca roja.'
  },
  {
    id: 'ambar_solar',
    name: 'Ámbar Solar',
    zone: 'Cerros Áridos · Laderas de Roca Roja',
    zoneKey: 'arido',
    rarity: 'Raro',
    rarityColor: '#ffb84d',
    color: 0xffa82e,
    emissive: 0x994a08,
    metalness: 0.2,
    roughness: 0.16,
    shape: 'cluster',
    desc: 'Resina mineralizada que atrapa un resplandor cálido en las laderas bañadas por el sol.'
  },
  {
    id: 'pirita_dorada',
    name: 'Pirita Dorada',
    zone: 'Cerros Áridos · Laderas de Roca Roja',
    zoneKey: 'arido',
    rarity: 'Poco común',
    rarityColor: '#ffd966',
    color: 0xe6c14c,
    emissive: 0x735610,
    metalness: 0.88,
    roughness: 0.2,
    shape: 'cube',
    desc: 'Cristales cúbicos metálicos de brillo áureo incrustados en los estratos áridos.'
  },

  // 3. GRUTAS PROFUNDAS Y CÁMARAS OCULTAS (LOS MÁS RAROS)
  {
    id: 'amatista_bio',
    name: 'Amatista Bioluminiscente',
    zone: 'Grutas Profundas y Cámaras Ocultas',
    zoneKey: 'gruta',
    rarity: 'Épico',
    rarityColor: '#d98bff',
    color: 0xc56bff,
    emissive: 0x7a1fd4,
    metalness: 0.35,
    roughness: 0.12,
    shape: 'spire',
    desc: 'Racimo púrpura que irradia luz propia en la penumbra de las cavernas interiores.'
  },
  {
    id: 'geoda_hikland',
    name: 'Geoda de Hikland',
    zone: 'Grutas Profundas y Cámaras Ocultas',
    zoneKey: 'gruta',
    rarity: 'Épico',
    rarityColor: '#7dffae',
    color: 0x52f2c0,
    emissive: 0x168f78,
    metalness: 0.45,
    roughness: 0.18,
    shape: 'geode',
    desc: 'Nódulo rocoso hueco tapizado en su interior por microcristales resonantes de Hikland.'
  },
  {
    id: 'cristal_aureo',
    name: 'Cristal Áureo',
    zone: 'Grutas Profundas y Cámaras Ocultas',
    zoneKey: 'gruta',
    rarity: 'Legendario',
    rarityColor: '#ffe66d',
    color: 0xffe46b,
    emissive: 0xd48d11,
    metalness: 0.78,
    roughness: 0.08,
    shape: 'hex',
    desc: 'El mineral más raro de las cámaras ocultas; destella como un fragmento de sol subterráneo.'
  }
];

const CATALOG_BY_ID = new Map(MINERAL_CATALOG.map((m) => [m.id, m]));

function buildMineralMesh(def, sharedGeos, matCache) {
  let mat = matCache.get(def.id);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.emissive,
      emissiveIntensity: def.zoneKey === 'gruta' ? 0.78 : 0.48,
      metalness: def.metalness,
      roughness: def.roughness,
      flatShading: true
    });
    matCache.set(def.id, mat);
  }

  const root = new THREE.Group();
  // Base rocosa discreta que ancla el cristal al terreno
  const base = new THREE.Mesh(sharedGeos.base, sharedGeos.baseMat);
  base.position.y = 0.14;
  base.scale.set(0.68, 0.34, 0.68);
  root.add(base);

  const shards = def.shape === 'cube' ? 4 : 5;
  for (let i = 0; i < shards; i++) {
    let geo = sharedGeos.octa;
    if (def.shape === 'cube') geo = sharedGeos.cube;
    else if (def.shape === 'hex') geo = sharedGeos.hex;
    else if (def.shape === 'geode') geo = i === 0 ? sharedGeos.geodeShell : sharedGeos.octa;
    else if (def.shape === 'blade') geo = sharedGeos.blade;

    const shard = new THREE.Mesh(geo, i === 0 && def.shape === 'geode' ? sharedGeos.baseMat : mat);
    if (i === 0) {
      shard.position.set(0, def.shape === 'geode' ? 0.38 : 0.56, 0);
      shard.scale.set(
        def.shape === 'cube' ? 0.48 : 0.42,
        def.shape === 'blade' ? 1.15 : (def.shape === 'geode' ? 0.62 : 0.92),
        def.shape === 'cube' ? 0.48 : 0.42
      );
      shard.rotation.set(0.08, 0.4, -0.06);
    } else {
      const a = ((i - 1) / (shards - 1)) * TAU + 0.35;
      const rad = 0.24;
      shard.position.set(Math.cos(a) * rad, 0.36 + (i % 2) * 0.1, Math.sin(a) * rad);
      const s = 0.24 + (i % 2) * 0.1;
      shard.scale.set(s, s * (def.shape === 'cube' ? 1.0 : 1.75), s);
      shard.rotation.set(Math.sin(a) * 0.36, a, -Math.cos(a) * 0.36);
    }
    root.add(shard);
  }

  // Anillo de destello sutil para hacer memorable el hallazgo
  const glint = new THREE.Mesh(sharedGeos.glint, sharedGeos.glintMatFor(def.id, def.rarityColor));
  glint.position.y = 1.08;
  root.add(glint);

  return { group: root, glint };
}

export class MineralSystem {
  constructor({ scene, terrain, mountainRanges = null, terracedRidge = null, onCollect = null } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.mountainRanges = mountainRanges;
    this.terracedRidge = terracedRidge;
    this.onCollect = onCollect;
    this.group = new THREE.Group();
    this.group.name = 'hikland_minerals';
    if (scene) scene.add(this.group);

    this.nodes = [];
    this.clock = 0;
    this.discovered = this.loadState();

    this._glintMats = new Map();
    this._matCache = new Map();
    this._sharedGeos = {
      base: new THREE.DodecahedronGeometry(0.6, 0),
      baseMat: new THREE.MeshLambertMaterial({ color: 0x4b4844, flatShading: true }),
      octa: new THREE.OctahedronGeometry(0.6, 0),
      cube: new THREE.BoxGeometry(0.8, 0.8, 0.8),
      hex: new THREE.CylinderGeometry(0.18, 0.46, 1.1, 6),
      blade: new THREE.ConeGeometry(0.36, 1.35, 5),
      geodeShell: new THREE.IcosahedronGeometry(0.72, 0),
      glint: new THREE.OctahedronGeometry(0.11, 0),
      glintMatFor: (id, hex) => {
        if (!this._glintMats.has(id)) {
          this._glintMats.set(id, new THREE.MeshBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0.85
          }));
        }
        return this._glintMats.get(id);
      }
    };

    this.spawnAllNodes();
  }

  loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (e) {
      return {};
    }
  }

  saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.discovered)); } catch (e) { /* noop */ }
  }

  exportSave() {
    return { discovered: { ...this.discovered } };
  }

  applySave(data) {
    if (!data || !data.discovered || typeof data.discovered !== 'object') return;
    this.discovered = { ...data.discovered };
    this.saveState();
  }

  addNode(mineralId, x, z, customY = null, placeName = '') {
    const def = CATALOG_BY_ID.get(mineralId);
    if (!def) return;
    const y = Number.isFinite(customY)
      ? customY
      : (this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0);
    const { group, glint } = buildMineralMesh(def, this._sharedGeos, this._matCache);
    group.position.set(x, y, z);
    group.rotation.y = (this.nodes.length * 1.37) % TAU;
    this.group.add(group);
    this.nodes.push({
      uid: mineralId + '_' + this.nodes.length,
      id: def.id,
      def,
      placeName: placeName || def.zone,
      x, y, z,
      group,
      glint,
      collected: false,
      respawnAt: 0,
      phase: this.nodes.length * 0.93
    });
  }

  spawnAllNodes() {
    // A) ZONA ALTA / RISCOS DE LA CASCADA — Montaña original de la cascada (terracedRidge en 360, 290)
    if (this.terracedRidge && this.terracedRidge.profile) {
      const c = this.terracedRidge.profile.center || { x: 360, z: 290 };
      const wfSpots = [
        { id: 'cuarzo_cristalino', r: 92, a: -1.1, label: 'Riscos de la Cascada' },
        { id: 'aguamarina', r: 118, a: -2.05, label: 'Poza de la Cascada' },
        { id: 'piedra_rocio', r: 78, a: 1.45, label: 'Mirador Alto de la Cascada' },
        { id: 'aguamarina', r: 58, a: -1.85, label: 'Salto Superior de la Cascada' },
        { id: 'cuarzo_cristalino', r: 105, a: 0.45, label: 'Cornisa de la Cascada' }
      ];
      for (const s of wfSpots) {
        const x = c.x + Math.cos(s.a) * s.r;
        const z = c.z + Math.sin(s.a) * s.r;
        this.addNode(s.id, x, z, null, s.label);
      }
      // Mineral de gruta cerca de la cueva de Katti en la montaña de la cascada
      if (this.terracedRidge.kattiSpot) {
        const ks = this.terracedRidge.kattiSpot;
        this.addNode('geoda_hikland', ks.x + 2.4, ks.z + 1.8, ks.y, 'Gruta de la Cascada');
      }
    }

    // B) NUEVAS CADENAS MONTAÑOSAS, MIRADORES, CRÁTER Y GRUTAS OCULTAS
    if (this.mountainRanges && Array.isArray(this.mountainRanges.profiles)) {
      for (const p of this.mountainRanges.profiles) {
        const def = p.def;
        // 1. Minerales exclusivos de superficie/laderas según geología de cada montaña
        if (def.geologyZone === 'cascada') {
          const t1 = p.trailWorldAt(0.32);
          const t2 = p.trailWorldAt(0.62);
          const t3 = p.trailWorldAt(0.95);
          this.addNode('piedra_rocio', t1.x + 3.1, t1.z - 2.2, null, def.name);
          this.addNode('aguamarina', t2.x - 2.8, t2.z + 2.6, null, def.name);
          this.addNode('cuarzo_cristalino', def.center.x + 6.5, def.center.z - 4.5, null, 'Cima · ' + def.name);
          this.addNode('piedra_rocio', t3.x + 2.5, t3.z + 2.5, null, 'Mirador · ' + def.name);
        } else if (def.geologyZone === 'arido') {
          const t1 = p.trailWorldAt(0.28);
          const t2 = p.trailWorldAt(0.58);
          const t3 = p.trailWorldAt(0.88);
          this.addNode('pirita_dorada', t1.x + 2.8, t1.z + 2.1, null, def.name);
          this.addNode('ambar_solar', t2.x - 2.6, t2.z - 2.4, null, def.name);
          this.addNode('obsidiana_volcanica', t3.x + 2.4, t3.z - 2.8, null, def.name);
          if (def.hasCrater) {
            // Cráter Oculto de Obsidiana: obsidiana + cristal áureo exclusivo
            const cy = this.terrain.heightAt(def.center.x, def.center.z);
            this.addNode('obsidiana_volcanica', def.center.x + 5.2, def.center.z + 3.4, null, 'Cráter Oculto de Obsidiana');
            this.addNode('ambar_solar', def.center.x - 5.4, def.center.z + 2.6, null, 'Cráter Oculto de Obsidiana');
            this.addNode('cristal_aureo', def.center.x, def.center.z - 3.8, cy, 'Cráter Oculto de Obsidiana');
          } else {
            this.addNode('pirita_dorada', def.center.x + 4.5, def.center.z - 3.5, null, 'Cima · ' + def.name);
          }
        } else if (def.geologyZone === 'nevado') {
          const t1 = p.trailWorldAt(0.3);
          const t2 = p.trailWorldAt(0.64);
          const t3 = p.trailWorldAt(0.94);
          this.addNode('cuarzo_cristalino', t1.x - 2.8, t1.z + 2.2, null, def.name);
          this.addNode('aguamarina', t2.x + 2.9, t2.z - 2.1, null, def.name);
          this.addNode('piedra_rocio', t3.x - 2.4, t3.z - 2.5, null, 'Cima · ' + def.name);
          this.addNode('cuarzo_cristalino', def.center.x + 5.0, def.center.z + 4.2, null, 'Cima · ' + def.name);
        }

        // 2. Minerales RAROS exclusivos de las Grutas Profundas y Cámaras Ocultas
        const cx = p.caveCenterX;
        const cz = p.caveCenterZ;
        const cy = p.caveFloorY;
        const perpX = -p.caveSin;
        const perpZ = p.caveCos;
        const caveName = def.cave.name;
        if (def.id === 'sierra_rocio') {
          this.addNode('geoda_hikland', cx + perpX * 3.4, cz + perpZ * 3.4, cy, caveName);
          this.addNode('amatista_bio', cx - perpX * 3.2, cz - perpZ * 3.2, cy, caveName);
        } else if (def.id === 'cerros_roca_roja') {
          this.addNode('cristal_aureo', cx - p.caveCos * 3.6, cz - p.caveSin * 3.6, cy, caveName);
          this.addNode('geoda_hikland', cx + perpX * 3.8, cz + perpZ * 3.8, cy, caveName);
        } else if (def.id === 'cumbres_escarcha') {
          this.addNode('amatista_bio', cx + perpX * 3.5, cz + perpZ * 3.5, cy, caveName);
          this.addNode('cristal_aureo', cx - p.caveCos * 3.8, cz - p.caveSin * 3.8, cy, caveName);
        } else {
          this.addNode('amatista_bio', cx + perpX * 2.8, cz + perpZ * 2.8, cy, caveName);
          this.addNode('geoda_hikland', cx - perpX * 2.8, cz - perpZ * 2.8, cy, caveName);
        }
      }
    }
  }

  getNear(player, radius = 3.8) {
    if (!player) return null;
    let best = null;
    let bestD = radius;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.collected) continue;
      const dx = n.x - player.x;
      const dz = n.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d >= bestD) continue;
      if (Number.isFinite(player.y) && Math.abs(n.y - player.y) > 3.2) continue;
      best = n;
      bestD = d;
    }
    return best;
  }

  collect(node) {
    if (!node || node.collected) return null;
    node.collected = true;
    node.respawnAt = this.clock + 120;
    if (node.group) node.group.visible = false;

    const prev = this.discovered[node.id];
    const isNew = !prev;
    const count = (prev ? prev.count : 0) + 1;
    this.discovered[node.id] = {
      id: node.id,
      count,
      firstPlace: prev ? prev.firstPlace : node.placeName,
      discoveredAt: prev ? prev.discoveredAt : Date.now()
    };
    this.saveState();

    const result = {
      id: node.id,
      name: node.def.name,
      zone: node.def.zone,
      placeName: node.placeName,
      rarity: node.def.rarity,
      rarityColor: node.def.rarityColor,
      desc: node.def.desc,
      isNew,
      count,
      totalFound: this.discoveredCount(),
      totalCatalog: MINERAL_CATALOG.length
    };
    if (this.onCollect) this.onCollect(result);
    return result;
  }

  discoveredCount() {
    let n = 0;
    for (const def of MINERAL_CATALOG) {
      if (this.discovered[def.id]) n++;
    }
    return n;
  }

  getRegistry() {
    return MINERAL_CATALOG.map((def) => {
      const rec = this.discovered[def.id] || null;
      return {
        ...def,
        found: !!rec,
        count: rec ? rec.count : 0,
        firstPlace: rec ? rec.firstPlace : ''
      };
    });
  }

  update(dt, focus) {
    this.clock += dt;
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    const maxAnimSq = 135 * 135;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.collected) {
        if (this.clock >= n.respawnAt) {
          n.collected = false;
          if (n.group) n.group.visible = true;
        }
        continue;
      }
      const dx = n.x - fx;
      const dz = n.z - fz;
      if (dx * dx + dz * dz > maxAnimSq) continue;
      if (n.glint) {
        n.glint.rotation.y += dt * 1.9;
        n.glint.position.y = 1.08 + Math.sin(this.clock * 2.8 + n.phase) * 0.14;
      }
    }
  }

  dispose() {
    this.group.traverse((child) => {
      if (child.geometry && child.geometry.dispose) child.geometry.dispose();
      if (child.material && child.material.dispose) child.material.dispose();
    });
    if (this.group.parent) this.group.parent.remove(this.group);
    this.nodes.length = 0;
  }
}
