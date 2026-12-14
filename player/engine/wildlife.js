// wildlife.js - Fauna viva por bioma con geometrías y materiales compartidos (bajo costo GPU):
//   - Aves en vuelo (gaviotas, halcones, aves tropicales, cuervos)
//   - Fauna terrestre viva: venados, conejos, zorros, aves costeras y lagartijas del desierto
//   - Microfauna atmosférica: mariposas de día y luciérnagas al anochecer
import * as THREE from 'three';

const mobs = new Set();

export function registerMob(group, opts = {}) {
  if (!group || group.userData.mob) return null;
  const data = {
    group,
    baseX: group.position.x,
    baseY: group.position.y,
    baseZ: group.position.z,
    baseRy: group.rotation.y,
    range: Number.isFinite(opts.range) ? opts.range : 2.2,
    speed: Number.isFinite(opts.speed) ? opts.speed : 0.32,
    hop: Number.isFinite(opts.hop) ? opts.hop : 0.04,
    hopSpeed: Number.isFinite(opts.hopSpeed) ? opts.hopSpeed : 4.2,
    phase: Number.isFinite(opts.phase) ? opts.phase : Math.random() * Math.PI * 2,
    time: 0,
    nextAt: Math.random() * 2.5,
    wait: 0,
    targetX: group.position.x,
    targetZ: group.position.z,
    yaw: group.rotation.y,
    moving: false,
    kind: opts.kind || 'animal'
  };
  group.userData.mob = data;
  mobs.add(data);
  return data;
}

export function resetMobs() {
  mobs.clear();
}

export function mobCount() {
  return mobs.size;
}

const BIOME_CRITTERS = {
  countryside: ['deer', 'rabbit', 'fox', 'butterfly', 'butterfly'],
  river_valley: ['deer', 'rabbit', 'duck', 'butterfly', 'butterfly'],
  highland: ['deer', 'fox', 'rabbit', 'butterfly'],
  cold_plateau: ['deer', 'fox', 'rabbit'],
  sacred: ['rabbit', 'butterfly', 'butterfly'],
  urban_coast: ['duck', 'rabbit', 'butterfly'],
  tropical_coast: ['duck', 'butterfly', 'butterfly', 'lizard'],
  desert: ['lizard', 'fox', 'lizard'],
  wasteland: ['lizard', 'fox'],
  city: ['butterfly', 'rabbit'],
  village: ['rabbit', 'butterfly', 'deer'],
  mountain: ['deer', 'fox'],
  coast: ['duck', 'butterfly'],
  rural: ['deer', 'rabbit', 'fox', 'butterfly']
};

export class WildlifeSystem {
  constructor(scene, terrain, opts = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.time = 0;
    this.flocks = [];
    this.critters = [];
    this.maxFlocks = opts.maxFlocks || 2;
    this.maxLone = opts.maxLone || 2;
    this.maxCritters = Math.max(3, Math.min(18, Number(opts.maxCritters) || 9));
    this.nextFlock = Number.isFinite(opts.firstFlock) ? opts.firstFlock : 10 + Math.random() * 14;
    this.nextLone = Number.isFinite(opts.firstLone) ? opts.firstLone : 5 + Math.random() * 9;
    this._critterSpawnTimer = 0.6;
    this._mobUpdateTick = 0;

    // Geometrías compartidas ultraligeras
    this.geos = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(0.5, 6, 5),
      cone: new THREE.ConeGeometry(0.5, 1, 5),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
      wing: new THREE.BoxGeometry(0.9, 0.035, 0.3),
      bWing: new THREE.PlaneGeometry(0.24, 0.18),
      firefly: new THREE.SphereGeometry(0.065, 5, 4)
    };
    for (const g of Object.values(this.geos)) g.userData.shared = true;

    // Materiales MeshLambertMaterial (rápidos, colores vívidos)
    this.mats = {
      birdDark: new THREE.MeshLambertMaterial({ color: 0x2a3440 }),
      birdLight: new THREE.MeshLambertMaterial({ color: 0xe6edf4 }),
      birdHawk: new THREE.MeshLambertMaterial({ color: 0x7b5638 }),
      birdTropical: new THREE.MeshLambertMaterial({ color: 0x2ec4b6 }),
      beak: new THREE.MeshLambertMaterial({ color: 0xe6a832 }),
      deerCoat: new THREE.MeshLambertMaterial({ color: 0x9c6c42 }),
      deerBelly: new THREE.MeshLambertMaterial({ color: 0xeadbc8 }),
      antler: new THREE.MeshLambertMaterial({ color: 0xcab99c }),
      rabbitFur: new THREE.MeshLambertMaterial({ color: 0xc9b8a3 }),
      rabbitWhite: new THREE.MeshLambertMaterial({ color: 0xf7f4ee }),
      foxCoat: new THREE.MeshLambertMaterial({ color: 0xd6682c }),
      foxDark: new THREE.MeshLambertMaterial({ color: 0x2b2420 }),
      duckBody: new THREE.MeshLambertMaterial({ color: 0xf0eee8 }),
      duckWing: new THREE.MeshLambertMaterial({ color: 0x8ea4b4 }),
      lizard: new THREE.MeshLambertMaterial({ color: 0x7d9e4a }),
      lizardSand: new THREE.MeshLambertMaterial({ color: 0xc29854 }),
      monarch: new THREE.MeshLambertMaterial({ color: 0xff8c24, side: THREE.DoubleSide }),
      morpho: new THREE.MeshLambertMaterial({ color: 0x35b6ff, side: THREE.DoubleSide }),
      sulphur: new THREE.MeshLambertMaterial({ color: 0xffe14d, side: THREE.DoubleSide }),
      firefly: new THREE.MeshBasicMaterial({ color: 0xd8ff72 })
    };
    for (const m of Object.values(this.mats)) m.userData.shared = true;
  }

  setMaxCritters(cap) {
    this.maxCritters = Math.max(2, Math.min(18, Math.round(Number(cap) || 9)));
    while (this.critters.length > this.maxCritters) {
      this.removeCritter(this.critters[this.critters.length - 1]);
    }
  }

  biomeAt(x, z) {
    if (this.terrain && this.terrain.isRegionWorld && this.terrain.regionAt) {
      const r = this.terrain.regionAt(x, z);
      if (r && r.biome) return r.biome;
    }
    if (this.terrain && this.terrain.zoneAt) return this.terrain.zoneAt(x, z);
    return 'countryside';
  }

  // ---------- AVES EN VUELO ----------
  createBird(scale = 1, biome = 'countryside', light = false) {
    let mat = light ? this.mats.birdLight : this.mats.birdDark;
    if (biome === 'tropical_coast') mat = light ? this.mats.birdTropical : this.mats.birdLight;
    else if (biome === 'highland' || biome === 'mountain' || biome === 'desert') mat = this.mats.birdHawk;
    else if (biome === 'urban_coast' || biome === 'coast') mat = this.mats.birdLight;

    const bird = new THREE.Group();
    const body = new THREE.Mesh(this.geos.sphere, mat);
    body.scale.set(0.22, 0.2, 0.56);
    bird.add(body);
    const head = new THREE.Mesh(this.geos.sphere, mat);
    head.scale.setScalar(0.2);
    head.position.set(0, 0.06, 0.28);
    bird.add(head);
    const beak = new THREE.Mesh(this.geos.cone, this.mats.beak);
    beak.scale.set(0.09, 0.18, 0.09);
    beak.position.set(0, 0.045, 0.42);
    beak.rotation.x = Math.PI / 2;
    bird.add(beak);
    const tail = new THREE.Mesh(this.geos.box, mat);
    tail.scale.set(0.16, 0.025, 0.4);
    tail.position.set(0, 0, -0.32);
    tail.rotation.x = 0.18;
    bird.add(tail);

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.04, 0.035, 0);
    const leftFeather = new THREE.Mesh(this.geos.wing, mat);
    leftFeather.position.x = -0.43;
    leftWing.add(leftFeather);
    bird.add(leftWing);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.04, 0.035, 0);
    const rightFeather = new THREE.Mesh(this.geos.wing, mat);
    rightFeather.position.x = 0.43;
    rightWing.add(rightFeather);
    bird.add(rightWing);

    bird.scale.setScalar(scale);
    bird.traverse((child) => { if (child.isMesh) { child.castShadow = false; child.receiveShadow = false; } });
    bird.userData.leftWing = leftWing;
    bird.userData.rightWing = rightWing;
    bird.userData.phase = Math.random() * Math.PI * 2;
    bird.userData.flapSpeed = 7 + Math.random() * 3.5;
    return bird;
  }

  spawnBirds(focus, kind) {
    if (!focus || !Number.isFinite(focus.x) || !Number.isFinite(focus.z)) return null;
    const lone = kind === 'lone';
    const biome = this.biomeAt(focus.x, focus.z);
    const count = lone ? (Math.random() < 0.68 ? 1 : 2) : 4 + Math.floor(Math.random() * 4);
    const heading = Math.random() * Math.PI * 2;
    const dirX = Math.sin(heading);
    const dirZ = Math.cos(heading);
    const lateral = (Math.random() * 2 - 1) * 50;
    const distance = 85 + Math.random() * 65;
    const sx = focus.x - dirX * distance + Math.cos(heading) * lateral;
    const sz = focus.z - dirZ * distance - Math.sin(heading) * lateral;
    const ground = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(sx, sz) : 0;
    const baseY = Math.max(22, ground + 24 + Math.random() * 20);
    const group = new THREE.Group();
    group.name = lone ? 'bird_lone' : 'bird_flock';
    group.position.set(sx, baseY, sz);
    group.rotation.y = heading;
    const birds = [];
    for (let i = 0; i < count; i++) {
      const bird = this.createBird(lone ? 1.15 + Math.random() * 0.25 : 0.82 + Math.random() * 0.24, biome, i % 2 === 0);
      let ox = 0;
      let oz = 0;
      if (count > 1 && i > 0) {
        const row = Math.ceil(i / 2);
        const side = i % 2 ? 1 : -1;
        ox = side * (0.75 + row * 0.85);
        oz = -row * 1.55;
      }
      bird.position.set(ox, Math.random() * 0.5, oz);
      group.add(bird);
      birds.push({
        bird,
        baseY: bird.position.y,
        phase: bird.userData.phase,
        flapSpeed: bird.userData.flapSpeed
      });
    }
    this.scene.add(group);
    const flock = {
      group,
      birds,
      kind: lone ? 'lone' : 'flock',
      heading,
      dirX,
      dirZ,
      speed: lone ? 7 + Math.random() * 3.5 : 9 + Math.random() * 4.5,
      life: lone ? 22 + Math.random() * 12 : 30 + Math.random() * 16,
      baseY,
      phase: Math.random() * Math.PI * 2
    };
    this.flocks.push(flock);
    return flock;
  }

  spawnFlock(focus) { return this.spawnBirds(focus, 'flock'); }
  spawnLone(focus) { return this.spawnBirds(focus, 'lone'); }

  removeFlock(flock) {
    if (!flock) return;
    if (flock.group && flock.group.parent) flock.group.parent.remove(flock.group);
    const index = this.flocks.indexOf(flock);
    if (index >= 0) this.flocks.splice(index, 1);
  }

  // ---------- FAUNA TERRESTRE Y AÉREA VIVA ----------
  addPart(parent, geo, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  createDeer() {
    const g = new THREE.Group();
    // Cuerpo y pecho
    this.addPart(g, this.geos.box, this.mats.deerCoat, 0.52, 0.5, 1.15, 0, 1.05, 0);
    this.addPart(g, this.geos.box, this.mats.deerBelly, 0.42, 0.16, 0.96, 0, 0.82, 0);
    // Cuello y cabeza animable (para pastar)
    const neck = new THREE.Group();
    neck.position.set(0, 1.18, 0.48);
    this.addPart(neck, this.geos.cyl, this.mats.deerCoat, 0.22, 0.58, 0.24, 0, 0.24, 0.08, 0.22);
    this.addPart(neck, this.geos.box, this.mats.deerCoat, 0.24, 0.22, 0.42, 0, 0.56, 0.22);
    this.addPart(neck, this.geos.cone, this.mats.deerCoat, 0.1, 0.2, 0.08, -0.14, 0.7, 0.1, 0, 0, 0.35);
    this.addPart(neck, this.geos.cone, this.mats.deerCoat, 0.1, 0.2, 0.08, 0.14, 0.7, 0.1, 0, 0, -0.35);
    // Astas elegantes
    for (const s of [-1, 1]) {
      this.addPart(neck, this.geos.cyl, this.mats.antler, 0.04, 0.42, 0.04, s * 0.11, 0.82, 0.12, -0.15, 0, -s * 0.32);
      this.addPart(neck, this.geos.cyl, this.mats.antler, 0.03, 0.22, 0.03, s * 0.2, 0.94, 0.18, 0.3, 0, -s * 0.55);
    }
    g.add(neck);
    // Cola blanca
    this.addPart(g, this.geos.cone, this.mats.deerBelly, 0.14, 0.26, 0.14, 0, 1.16, -0.62, -0.7);
    // 4 patas articuladas
    const legs = [];
    for (const [lx, lz] of [[-0.17, 0.4], [0.17, 0.4], [-0.17, -0.4], [0.17, -0.4]]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 0.86, lz);
      this.addPart(leg, this.geos.cyl, this.mats.deerCoat, 0.1, 0.86, 0.1, 0, -0.43, 0);
      g.add(leg);
      legs.push(leg);
    }
    g.userData.legs = legs;
    g.userData.neck = neck;
    return g;
  }

  createRabbit() {
    const g = new THREE.Group();
    this.addPart(g, this.geos.sphere, this.mats.rabbitFur, 0.34, 0.28, 0.44, 0, 0.18, 0);
    this.addPart(g, this.geos.sphere, this.mats.rabbitFur, 0.22, 0.22, 0.24, 0, 0.3, 0.2);
    this.addPart(g, this.geos.box, this.mats.rabbitFur, 0.055, 0.22, 0.07, -0.06, 0.47, 0.17, -0.18, 0, 0.1);
    this.addPart(g, this.geos.box, this.mats.rabbitFur, 0.055, 0.22, 0.07, 0.06, 0.47, 0.17, -0.18, 0, -0.1);
    this.addPart(g, this.geos.sphere, this.mats.rabbitWhite, 0.14, 0.14, 0.14, 0, 0.2, -0.24);
    return g;
  }

  createFox() {
    const g = new THREE.Group();
    this.addPart(g, this.geos.box, this.mats.foxCoat, 0.34, 0.32, 0.78, 0, 0.48, 0);
    this.addPart(g, this.geos.box, this.mats.foxCoat, 0.26, 0.24, 0.34, 0, 0.64, 0.44);
    this.addPart(g, this.geos.cone, this.mats.foxDark, 0.11, 0.18, 0.11, 0, 0.6, 0.66, Math.PI / 2);
    this.addPart(g, this.geos.cone, this.mats.foxCoat, 0.1, 0.18, 0.08, -0.1, 0.82, 0.38);
    this.addPart(g, this.geos.cone, this.mats.foxCoat, 0.1, 0.18, 0.08, 0.1, 0.82, 0.38);
    // Cola frondosa con punta blanca
    this.addPart(g, this.geos.box, this.mats.foxCoat, 0.18, 0.18, 0.5, 0, 0.46, -0.58, 0.22);
    this.addPart(g, this.geos.sphere, this.mats.rabbitWhite, 0.18, 0.18, 0.22, 0, 0.42, -0.84);
    const legs = [];
    for (const [lx, lz] of [[-0.12, 0.26], [0.12, 0.26], [-0.12, -0.26], [0.12, -0.26]]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 0.36, lz);
      this.addPart(leg, this.geos.cyl, this.mats.foxDark, 0.075, 0.36, 0.075, 0, -0.18, 0);
      g.add(leg);
      legs.push(leg);
    }
    g.userData.legs = legs;
    return g;
  }

  createDuck() {
    const g = new THREE.Group();
    this.addPart(g, this.geos.sphere, this.mats.duckBody, 0.32, 0.26, 0.5, 0, 0.28, 0);
    this.addPart(g, this.geos.box, this.mats.duckWing, 0.36, 0.14, 0.32, 0, 0.3, -0.02);
    this.addPart(g, this.geos.sphere, this.mats.duckBody, 0.2, 0.2, 0.22, 0, 0.48, 0.22);
    this.addPart(g, this.geos.cone, this.mats.beak, 0.09, 0.18, 0.09, 0, 0.46, 0.36, Math.PI / 2);
    this.addPart(g, this.geos.cyl, this.mats.beak, 0.04, 0.18, 0.04, -0.07, 0.09, 0);
    this.addPart(g, this.geos.cyl, this.mats.beak, 0.04, 0.18, 0.04, 0.07, 0.09, 0);
    return g;
  }

  createLizard() {
    const g = new THREE.Group();
    const mat = Math.random() < 0.5 ? this.mats.lizard : this.mats.lizardSand;
    this.addPart(g, this.geos.box, mat, 0.18, 0.09, 0.46, 0, 0.08, 0);
    this.addPart(g, this.geos.cone, mat, 0.12, 0.46, 0.09, 0, 0.07, -0.42, -Math.PI / 2);
    this.addPart(g, this.geos.box, mat, 0.14, 0.09, 0.18, 0, 0.1, 0.28);
    return g;
  }

  createButterfly() {
    const g = new THREE.Group();
    const palette = [this.mats.monarch, this.mats.morpho, this.mats.sulphur];
    const mat = palette[Math.floor(Math.random() * palette.length)];
    const left = new THREE.Group();
    const lw = new THREE.Mesh(this.geos.bWing, mat);
    lw.position.x = -0.12;
    lw.rotation.x = Math.PI / 2;
    left.add(lw);
    g.add(left);
    const right = new THREE.Group();
    const rw = new THREE.Mesh(this.geos.bWing, mat);
    rw.position.x = 0.12;
    rw.rotation.x = Math.PI / 2;
    right.add(rw);
    g.add(right);
    g.userData.leftWing = left;
    g.userData.rightWing = right;
    return g;
  }

  createFirefly() {
    const g = new THREE.Group();
    const orb = new THREE.Mesh(this.geos.firefly, this.mats.firefly);
    g.add(orb);
    return g;
  }

  spawnCritter(focus, isNight = false) {
    if (!focus || !this.terrain) return null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * 44;
      const x = focus.x + Math.cos(a) * dist;
      const z = focus.z + Math.sin(a) * dist;
      const y = this.terrain.heightAt(x, z);
      if (!Number.isFinite(y) || y < 0.65) continue;
      if (this.terrain.roadMask && this.terrain.roadMask(x, z) > 0.15) continue;

      const biome = this.biomeAt(x, z);
      let kind;
      if (isNight && Math.random() < 0.55) {
        kind = 'firefly';
      } else {
        const pool = BIOME_CRITTERS[biome] || BIOME_CRITTERS.countryside;
        kind = pool[Math.floor(Math.random() * pool.length)];
        if (isNight && kind === 'butterfly') kind = 'firefly';
      }

      let group;
      let speed = 1.2;
      let hover = 0;
      if (kind === 'deer') { group = this.createDeer(); speed = 1.65; }
      else if (kind === 'rabbit') { group = this.createRabbit(); speed = 2.0; }
      else if (kind === 'fox') { group = this.createFox(); speed = 2.25; }
      else if (kind === 'duck') { group = this.createDuck(); speed = 1.1; }
      else if (kind === 'lizard') { group = this.createLizard(); speed = 2.4; }
      else if (kind === 'firefly') { group = this.createFirefly(); speed = 0.85; hover = 0.9 + Math.random() * 1.4; }
      else { group = this.createButterfly(); speed = 1.5; hover = 0.75 + Math.random() * 1.3; }

      const yaw = Math.random() * Math.PI * 2;
      group.position.set(x, y + hover, z);
      group.rotation.y = yaw;
      this.scene.add(group);
      const c = {
        kind,
        group,
        x,
        z,
        y,
        hover,
        yaw,
        speed,
        phase: Math.random() * Math.PI * 2,
        wait: 0.6 + Math.random() * 2.2,
        targetX: x,
        targetZ: z,
        fleeTimer: 0
      };
      this.critters.push(c);
      return c;
    }
    return null;
  }

  removeCritter(c) {
    if (!c) return;
    if (c.group && c.group.parent) this.scene.remove(c.group);
    const idx = this.critters.indexOf(c);
    if (idx >= 0) this.critters.splice(idx, 1);
  }

  updateCritters(dt, focus, isNight = false) {
    if (!focus || !Number.isFinite(focus.x) || !Number.isFinite(focus.z)) return;
    this._critterSpawnTimer -= dt;
    if (this._critterSpawnTimer <= 0) {
      this._critterSpawnTimer = 0.85;
      if (this.critters.length < this.maxCritters) {
        this.spawnCritter(focus, isNight);
      }
    }

    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      const distPlayer = Math.hypot(c.x - focus.x, c.z - focus.z);
      if (distPlayer > 82 || (isNight && c.kind === 'butterfly') || (!isNight && c.kind === 'firefly')) {
        this.removeCritter(c);
        continue;
      }

      if (c.kind === 'butterfly' || c.kind === 'firefly') {
        const ang = this.time * (c.kind === 'butterfly' ? 0.9 : 0.45) + c.phase;
        c.x += Math.cos(ang) * c.speed * dt;
        c.z += Math.sin(ang * 1.3) * c.speed * dt;
        const ground = this.terrain.heightAt(c.x, c.z);
        const bob = Math.sin(this.time * (c.kind === 'butterfly' ? 4.2 : 2.2) + c.phase) * 0.28;
        c.group.position.set(c.x, Math.max(0.6, ground) + c.hover + bob, c.z);
        c.group.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang * 1.3));
        if (c.kind === 'butterfly') {
          const flap = Math.sin(this.time * 18 + c.phase) * 0.85;
          c.group.userData.leftWing.rotation.z = flap;
          c.group.userData.rightWing.rotation.z = -flap;
        } else {
          const pulse = 0.75 + Math.sin(this.time * 4.5 + c.phase) * 0.35;
          c.group.scale.setScalar(pulse);
        }
        continue;
      }

      // Huida suave si el jugador se acerca demasiado a venados, conejos o zorros
      if (distPlayer < 6.5 && (c.kind === 'deer' || c.kind === 'rabbit' || c.kind === 'fox' || c.kind === 'lizard')) {
        const awayX = c.x - focus.x;
        const awayZ = c.z - focus.z;
        const len = Math.hypot(awayX, awayZ) || 1;
        c.targetX = c.x + (awayX / len) * 14;
        c.targetZ = c.z + (awayZ / len) * 14;
        c.wait = 0;
        c.fleeTimer = 2.0;
      }
      if (c.fleeTimer > 0) c.fleeTimer = Math.max(0, c.fleeTimer - dt);

      const dx = c.targetX - c.x;
      const dz = c.targetZ - c.z;
      const distTarget = Math.hypot(dx, dz);
      let moving = false;

      if (c.wait > 0) {
        c.wait -= dt;
        if (c.wait <= 0) {
          const a = Math.random() * Math.PI * 2;
          const r = 4 + Math.random() * 11;
          const nx = c.x + Math.cos(a) * r;
          const nz = c.z + Math.sin(a) * r;
          if (this.terrain.heightAt(nx, nz) > 0.65 && !(this.terrain.roadMask && this.terrain.roadMask(nx, nz) > 0.2)) {
            c.targetX = nx;
            c.targetZ = nz;
          } else {
            c.wait = 1.2;
          }
        }
      } else if (distTarget > 0.4) {
        const mult = c.fleeTimer > 0 ? 1.85 : 1.0;
        const step = Math.min(distTarget, c.speed * mult * dt);
        c.x += (dx / distTarget) * step;
        c.z += (dz / distTarget) * step;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - c.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.yaw += diff * Math.min(1, dt * 6);
        moving = true;
      } else {
        c.wait = 1.6 + Math.random() * 3.5;
      }

      const ground = this.terrain.heightAt(c.x, c.z);
      const hop = c.kind === 'rabbit' && moving ? Math.abs(Math.sin(this.time * 10 + c.phase)) * 0.24 : 0;
      c.group.position.set(c.x, ground + hop, c.z);
      c.group.rotation.y = c.yaw;

      const legs = c.group.userData.legs;
      if (legs && legs.length === 4) {
        const swing = moving ? Math.sin(this.time * (c.fleeTimer > 0 ? 13 : 7.5) + c.phase) * 0.45 : 0;
        legs[0].rotation.x = swing;
        legs[1].rotation.x = -swing;
        legs[2].rotation.x = -swing;
        legs[3].rotation.x = swing;
      }
      if (c.group.userData.neck) {
        const graze = !moving ? (0.45 + Math.sin(this.time * 1.4 + c.phase) * 0.2) : 0;
        c.group.userData.neck.rotation.x += (graze - c.group.userData.neck.rotation.x) * Math.min(1, dt * 4);
      }
    }
  }

  updateMobs(dt, focus) {
    if (!mobs.size) return;
    for (const mob of mobs) {
      const group = mob.group;
      if (!group || !group.parent) {
        mobs.delete(mob);
        continue;
      }
      if (focus && Math.hypot(group.position.x - focus.x, group.position.z - focus.z) > 130) continue;
      mob.time += dt;
      if (mob.time >= mob.nextAt) {
        mob.nextAt = mob.time + 2.5 + Math.random() * 4.8;
        mob.targetX = mob.baseX + (Math.random() * 2 - 1) * mob.range;
        mob.targetZ = mob.baseZ + (Math.random() * 2 - 1) * mob.range;
        mob.wait = mob.time + Math.random() * 0.65;
      }
      const dx = mob.targetX - group.position.x;
      const dz = mob.targetZ - group.position.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      if (mob.time >= mob.wait && dist > 0.08) {
        const step = Math.min(dist, mob.speed * dt);
        group.position.x += (dx / dist) * step;
        group.position.z += (dz / dist) * step;
        const targetYaw = Math.atan2(-dz, dx);
        let diff = targetYaw - mob.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        mob.yaw += diff * Math.min(1, dt * 5);
        group.rotation.y = mob.yaw;
        moving = true;
      } else {
        group.rotation.y = mob.baseRy + Math.sin(mob.time * 0.7 + mob.phase) * 0.04;
      }
      const bob = mob.hop * Math.abs(Math.sin(mob.time * mob.hopSpeed + mob.phase)) * (moving ? 1 : 0.25);
      group.position.y = mob.baseY + bob;
    }
  }

  updateBirds(dt, focus) {
    if (focus && Number.isFinite(focus.x) && Number.isFinite(focus.z)) {
      if (this.time >= this.nextFlock) {
        const count = this.flocks.filter((flock) => flock.kind === 'flock').length;
        if (count < this.maxFlocks) {
          this.spawnFlock(focus);
          this.nextFlock = this.time + 30 + Math.random() * 28;
        } else {
          this.nextFlock = this.time + 4;
        }
      }
      if (this.time >= this.nextLone) {
        const count = this.flocks.filter((flock) => flock.kind === 'lone').length;
        if (count < this.maxLone) {
          this.spawnLone(focus);
          this.nextLone = this.time + 18 + Math.random() * 18;
        } else {
          this.nextLone = this.time + 4;
        }
      }
    }
    for (let i = this.flocks.length - 1; i >= 0; i--) {
      const flock = this.flocks[i];
      flock.life -= dt;
      if (flock.life <= 0) {
        this.removeFlock(flock);
        continue;
      }
      const group = flock.group;
      group.position.x += flock.dirX * flock.speed * dt;
      group.position.z += flock.dirZ * flock.speed * dt;
      group.position.y = flock.baseY + Math.sin(this.time * 0.35 + flock.phase) * 1.4;
      group.rotation.y = flock.heading;
      for (const entry of flock.birds) {
        const flap = Math.sin(this.time * entry.flapSpeed + entry.phase) * 0.6;
        entry.bird.userData.leftWing.rotation.z = -flap;
        entry.bird.userData.rightWing.rotation.z = flap;
        entry.bird.position.y = entry.baseY + Math.sin(this.time * 1.8 + entry.phase) * 0.08;
      }
    }
  }

  update(dt, focus, isNight = false) {
    this.time += dt;
    this.updateMobs(dt, focus);
    this.updateBirds(dt, focus);
    this.updateCritters(dt, focus, isNight);
  }

  birdCount() {
    return this.flocks.reduce((sum, flock) => sum + flock.birds.length, 0);
  }

  critterCount() {
    return this.critters.length;
  }

  mobCount() {
    return mobCount();
  }

  dispose() {
    for (const flock of [...this.flocks]) this.removeFlock(flock);
    this.flocks = [];
    for (const c of [...this.critters]) this.removeCritter(c);
    this.critters = [];
    for (const g of Object.values(this.geos)) g.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
  }
}
