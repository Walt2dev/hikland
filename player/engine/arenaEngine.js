// arenaEngine.js - Núcleo jugable Vigilante 8 adaptado a web (Hikland Arena MVP).
// Simulación desacoplada a 60 Hz fijos, object pooling para proyectiles/escombros,
// 3 arquetipos reales, 3 armas pickup, destrucción por capas, bots instantáneos y 3 modos cortos (3-5 min).

import * as THREE from 'three';
import { createVehicle } from './vehicleFactory.js';
import { OFFICIAL_VEHICLES } from './vehicleCatalog.js';
import { createTerrain } from './terrain.js';

export const POWERUP_TYPES = {
  bigwheels:   { id: 'bigwheels',   name: 'Llantas Gigantes', color: 0xf43f5e, icon: '🛞', dur: 10 },
  super_turbo: { id: 'super_turbo', name: 'Turbo Especial',   color: 0x38bdf8, icon: '⚡', dur: 8 },
  bullet_mode: { id: 'bullet_mode', name: 'Modo Bala',        color: 0xfacc15, icon: '🔫', dur: 8 }
};

export const FIXED_DT = 1 / 60;
export const ARENA_HALF = 48;

export const ARCHETYPES = {
  tanque: {
    id: 'tanque', name: 'Tanque / Pesado', icon: '🛡',
    color: 0xd97706, hp: 165, mass: 1.65, maxSpeed: 23, accel: 34, turn: 2.35,
    specialName: 'Onda de Choque', specialCd: 7,
    size: [2.6, 1.35, 4.9], desc: 'Mayor masa, empuje brutal y resistencia a colisiones.'
  },
  interceptor: {
    id: 'interceptor', name: 'Interceptor / Ágil', icon: '⚡',
    color: 0x0ea5e9, hp: 105, mass: 0.9, maxSpeed: 31, accel: 48, turn: 3.1,
    specialName: 'Turbo Evasivo', specialCd: 5,
    size: [2.1, 1.0, 4.2], desc: 'Derrape veloz, turbo corto y evasión agresiva.'
  },
  soporte: {
    id: 'soporte', name: 'Utilidad / Soporte', icon: '📡',
    color: 0x10b981, hp: 125, mass: 1.15, maxSpeed: 26, accel: 40, turn: 2.65,
    specialName: 'Pulso EMP', specialCd: 8,
    size: [2.35, 1.2, 4.5], desc: 'Pulso EMP que frena rivales cercanos y limpia proyectiles.'
  }
};

export const WEAPON_TYPES = {
  canon: { id: 'canon', name: 'Cañón Rápido', color: 0xfde047, dmg: 14, speed: 68, cd: 0.24, ammo: 18, splash: 0 },
  misil: { id: 'misil', name: 'Misil Guiado', color: 0xf97316, dmg: 32, speed: 46, cd: 0.9, ammo: 5, splash: 6.5 },
  emp:   { id: 'emp',   name: 'Mortero EMP',  color: 0x38bdf8, dmg: 18, speed: 40, cd: 1.0, ammo: 6, splash: 8.5 }
};

export const QUALITY_LEVELS = {
  eco:      { label: 'Eco',      pixelRatio: 0.85, fogFar: 130, shadows: false },
  standard: { label: 'Estándar', pixelRatio: 1.0,  fogFar: 165, shadows: false },
  high:     { label: 'Alto',     pixelRatio: 1.25, fogFar: 210, shadows: false }
};

function makeVehicleMesh(arch, isPlayer = false) {
  const g = new THREE.Group();
  const [w, h, l] = arch.size;
  const bodyMat = new THREE.MeshLambertMaterial({ color: arch.color });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const glassMat = new THREE.MeshBasicMaterial({ color: isPlayer ? 0x7dd3fc : 0x334155 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.65, l), bodyMat);
  body.position.y = h * 0.55;
  g.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, h * 0.48, l * 0.44), glassMat);
  cabin.position.set(0, h * 1.02, -l * 0.05);
  g.add(cabin);

  // Ruedas simples compartidas
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wh = new THREE.Mesh(wheelGeo, darkMat);
      wh.position.set(sx * (w * 0.52), 0.46, sz * (l * 0.32));
      g.add(wh);
    }
  }

  // Blob shadow económica (0 costo de shadow map)
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(w, l) * 0.56, 12),
    new THREE.MeshBasicMaterial({ color: 0x05080f, transparent: true, opacity: 0.36, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.05;
  g.add(blob);

  g.userData.bodyMat = bodyMat;
  return g;
}

function makeRealVehicleMesh(vehicleDef, arch, isPlayer = false) {
  const def = vehicleDef || OFFICIAL_VEHICLES[0];
  let g = null;
  try {
    g = createVehicle(THREE, {
      ...(def.params || {}),
      style: def.style || def.bodyStyle || (def.params && def.params.style) || 'sedan',
      color: isPlayer ? (def.color || arch.color) : (def.color || arch.color),
      primaryColor: def.color || arch.color
    });
  } catch (e) {
    g = makeVehicleMesh(arch, isPlayer);
  }
  if (!g) g = makeVehicleMesh(arch, isPlayer);

  // Guardar referencias a ruedas para el power-up "Llantas Gigantes"
  const wheels = [];
  g.traverse((o) => {
    if (o.isMesh && /wheel|tire|rim|llanta/i.test(o.name || (o.parent && o.parent.name) || '')) {
      wheels.push(o);
    }
  });
  g.userData.arenaWheels = wheels;
  g.userData.arenaWheelBase = wheels.map((w) => w.scale.clone());
  return g;
}

export class ArenaGame {
  constructor(container, opts = {}) {
    this.container = container;
    this.onHud = opts.onHud || (() => {});
    this.onEnd = opts.onEnd || (() => {});
    this.onHit = opts.onHit || (() => {});

    this.mode = opts.mode || 'zone';       // 'zone' | 'cores' | 'demo'
    this.archetypeId = opts.archetype || 'interceptor';
    this.vehicleId = opts.vehicleId || (OFFICIAL_VEHICLES[0] && OFFICIAL_VEHICLES[0].id) || 'sedan';
    this.qualityId = opts.quality || 'standard';
    try { this.terrain = createTerrain('marcopolo'); } catch (e) { this.terrain = null; }
    this.powerupPickups = [];

    this.running = false;
    this.paused = false;
    this.acc = 0;
    this.lastTime = 0;
    this.matchTime = 180; // 3 minutos rápidos
    this.hitstop = 0;
    this.shake = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.score = 0;
    this.kills = 0;
    this.coresHeld = 0;
    this.zoneScore = 0;
    this.zoneAngle = 0;
    this.zonePos = { x: 0, z: 0 };

    this.keys = {};
    this.cars = [];
    this.props = [];
    this.ramps = [];
    this.pickups = [];
    this.projPool = [];
    this.debrisPool = [];
    this.activeProjs = [];
    this.activeDebris = [];
    this.raf = null;

    this._initThree();
    this._buildArena();
    this._initPools();
    this._spawnMatch();
    this._bindKeys();
  }

  _initThree() {
    const q = QUALITY_LEVELS[this.qualityId] || QUALITY_LEVELS.standard;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9ec8e8);
    this.scene.fog = new THREE.Fog(0xaed0ea, 48, q.fogFar);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.2, 260);
    this.renderer = new THREE.WebGLRenderer({ antialias: this.qualityId !== 'eco', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    this.renderer.setSize(w, h);
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x6b7054, 0.8));
    const sun = new THREE.DirectionalLight(0xfff0c8, 1.0);
    sun.position.set(45, 70, 35);
    this.scene.add(sun);

    window.addEventListener('resize', () => {
      const nw = this.container.clientWidth || window.innerWidth;
      const nh = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    });
  }

  _buildArena() {
    // Suelo gris azulado acogedor + líneas de arena
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2),
      new THREE.MeshLambertMaterial({ color: 0x4f5f72 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // Muros perimetrales
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x9c8b76 });
    for (const [x, z, w, d] of [
      [0, -ARENA_HALF, ARENA_HALF * 2 + 2, 2],
      [0, ARENA_HALF, ARENA_HALF * 2 + 2, 2],
      [-ARENA_HALF, 0, 2, ARENA_HALF * 2 + 2],
      [ARENA_HALF, 0, 2, ARENA_HALF * 2 + 2]
    ]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 4.5, d), wallMat);
      wall.position.set(x, 2.25, z);
      this.scene.add(wall);
    }

    // 4 Rampas de salto
    const rampMat = new THREE.MeshLambertMaterial({ color: 0xd9a05b });
    for (const [rx, rz, rotY] of [[-22, 0, Math.PI / 2], [22, 0, -Math.PI / 2], [0, -22, 0], [0, 22, Math.PI]]) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 10), rampMat);
      ramp.position.set(rx, 0.3, rz);
      ramp.rotation.y = rotY;
      ramp.rotation.x = 0.22;
      this.scene.add(ramp);
      this.ramps.push({ x: rx, z: rz, r: 5.5 });
    }

    // 4 Torres / estructuras clave destructibles (Nivel 2: intacto → dañado → colapsado)
    const towerGeo = new THREE.BoxGeometry(5.5, 6.5, 5.5);
    for (const [tx, tz] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) {
      const mat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
      const m = new THREE.Mesh(towerGeo, mat);
      m.position.set(tx, 3.25, tz);
      this.scene.add(m);
      this.props.push({ mesh: m, mat, x: tx, z: tz, r: 3.4, hp: 90, maxHp: 90, kind: 'tower', alive: true });
    }

    // 12 Cajas/barricadas destructibles (Nivel 1)
    const crateGeo = new THREE.BoxGeometry(2.4, 2.0, 2.4);
    const crateMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rad = i % 2 === 0 ? 12 : 34;
      const cx = Math.cos(a) * rad;
      const cz = Math.sin(a) * rad;
      const m = new THREE.Mesh(crateGeo, crateMat.clone());
      m.position.set(cx, 1.0, cz);
      this.scene.add(m);
      this.props.push({ mesh: m, mat: m.material, x: cx, z: cz, r: 1.8, hp: 28, maxHp: 28, kind: 'crate', alive: true });
    }

    // Zona móvil "Rey de la Zona"
    this.zoneRing = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 8.2, 28),
      new THREE.MeshBasicMaterial({ color: 0x7dffae, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this.zoneRing.rotation.x = -Math.PI / 2;
    this.zoneRing.position.y = 0.08;
    this.scene.add(this.zoneRing);

    // 6 Pickups (armas y núcleos)
    const pGeo = new THREE.OctahedronGeometry(0.95, 0);
    const types = ['misil', 'emp', 'canon', 'misil', 'emp', 'canon'];
    types.forEach((t, i) => {
      const a = (i / types.length) * Math.PI * 2 + 0.3;
      const px = Math.cos(a) * 28;
      const pz = Math.sin(a) * 28;
      const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: WEAPON_TYPES[t].color }));
      m.position.set(px, 1.35, pz);
      this.scene.add(m);
      this.pickups.push({ mesh: m, x: px, z: pz, type: t, cd: 0 });
    });

    // Power-ups arcade: Llantas Gigantes, Turbo Especial y Modo Bala
    const puGeo = new THREE.TorusKnotGeometry(0.65, 0.2, 18, 6);
    const puKeys = ['bigwheels', 'super_turbo', 'bullet_mode'];
    puKeys.forEach((k, i) => {
      const a = (i / puKeys.length) * Math.PI * 2 + 0.8;
      const px = Math.cos(a) * 18;
      const pz = Math.sin(a) * 18;
      const m = new THREE.Mesh(puGeo, new THREE.MeshBasicMaterial({ color: POWERUP_TYPES[k].color }));
      m.position.set(px, 1.5, pz);
      this.scene.add(m);
      this.powerupPickups.push({ mesh: m, x: px, z: pz, type: k, cd: 0 });
    });

    // Horizonte real de Hikland (terreno suave exterior alrededor de la arena)
    const hillGeo = new THREE.PlaneGeometry(340, 340, 26, 26);
    hillGeo.rotateX(-Math.PI / 2);
    const pos = hillGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const hx = pos.getX(i), hz = pos.getZ(i);
      const dist = Math.hypot(hx, hz);
      if (dist > ARENA_HALF + 8) {
        const y = this.terrain && this.terrain.heightAt ? Math.max(0.2, Math.min(28, this.terrain.heightAt(hx, hz) * 0.65)) : (dist - ARENA_HALF) * 0.14;
        pos.setY(i, y - 1.5);
      } else {
        pos.setY(i, -0.35);
      }
    }
    hillGeo.computeVertexNormals();
    this.scene.add(new THREE.Mesh(hillGeo, new THREE.MeshLambertMaterial({ color: 0x6b9468, flatShading: true })));
  }

  _initPools() {
    const pGeo = new THREE.SphereGeometry(0.32, 6, 5);
    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      m.visible = false;
      this.scene.add(m);
      this.projPool.push(m);
    }
    const dGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
    for (let i = 0; i < 56; i++) {
      const m = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ color: 0xd9a05b }));
      m.visible = false;
      this.scene.add(m);
      this.debrisPool.push(m);
    }
  }

  _spawnMatch() {
    const makeCar = (id, archId, x, z, angle, team, isPlayer = false, vId = null) => {
      const arch = ARCHETYPES[archId] || ARCHETYPES.interceptor;
      const vDef = (vId && OFFICIAL_VEHICLES.find((v) => v.id === vId))
        || OFFICIAL_VEHICLES[Math.floor(Math.random() * OFFICIAL_VEHICLES.length)]
        || OFFICIAL_VEHICLES[0];
      const mesh = makeRealVehicleMesh(vDef, arch, isPlayer);
      mesh.position.set(x, 0, z);
      mesh.rotation.y = angle;
      this.scene.add(mesh);
      return {
        id, arch, team, isPlayer, mesh, vehicleName: vDef ? vDef.name : arch.name,
        x, y: 0, z, vy: 0, speed: 0, angle, steer: 0,
        hp: arch.hp, maxHp: arch.hp,
        weapon: 'canon', ammo: WEAPON_TYPES.canon.ammo, fireCd: 0,
        specialCd: 0, empTimer: 0, respawn: 0, aiTimer: Math.random(),
        powerups: { bigwheels: 0, super_turbo: 0, bullet_mode: 0 }
      };
    };

    this.cars = [makeCar('player', this.archetypeId, 0, 32, Math.PI, 'blue', true, this.vehicleId)];
    if (this.mode !== 'demo') {
      const archKeys = Object.keys(ARCHETYPES);
      const count = 5;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const team = this.mode === 'cores' ? (i < 2 ? 'blue' : 'red') : 'red_' + i;
        this.cars.push(makeCar('bot_' + i, archKeys[i % archKeys.length], Math.cos(a) * 32, Math.sin(a) * 32, a + Math.PI, team, false));
      }
    }
    this.player = this.cars[0];
  }

  _bindKeys() {
    const down = (e) => { this.keys[e.code] = true; };
    const up = (e) => { this.keys[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    this._unbind = () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }

  _spawnDebris(x, y, z, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const m = this.debrisPool.pop();
      if (!m) break;
      m.material.color.setHex(color);
      m.position.set(x, y, z);
      m.visible = true;
      this.activeDebris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 18,
        vy: 5 + Math.random() * 10,
        vz: (Math.random() - 0.5) * 18,
        life: 0
      });
    }
  }

  _fire(car) {
    if (car.fireCd > 0 || car.respawn > 0 || car.empTimer > 0) return;
    const isBullet = car.powerups && car.powerups.bullet_mode > 0;
    const w = isBullet
      ? { id: 'bullet_mode', name: 'Modo Bala', color: 0xfacc15, dmg: 22, speed: 112, cd: 0.09 }
      : (WEAPON_TYPES[car.weapon] || WEAPON_TYPES.canon);
    const m = this.projPool.pop();
    if (!m) return;
    car.fireCd = w.cd;
    if (!isBullet && car.weapon !== 'canon') {
      car.ammo--;
      if (car.ammo <= 0) { car.weapon = 'canon'; car.ammo = WEAPON_TYPES.canon.ammo; }
    }
    const fx = Math.sin(car.angle), fz = Math.cos(car.angle);
    m.material.color.setHex(w.color);
    m.position.set(car.x + fx * 3.0, car.y + 1.15, car.z + fz * 3.0);
    m.visible = true;
    this.activeProjs.push({ mesh: m, owner: car, w, vx: fx * w.speed, vz: fz * w.speed, life: 0 });
  }

  _useSpecial(car) {
    if (car.specialCd > 0 || car.respawn > 0) return;
    car.specialCd = car.arch.specialCd;
    if (car.arch.id === 'interceptor') {
      car.speed = Math.max(car.speed, car.arch.maxSpeed * 1.48);
      if (car.isPlayer) this.shake = 0.28;
    } else if (car.arch.id === 'tanque') {
      for (const other of this.cars) {
        if (other === car || other.respawn > 0) continue;
        const dx = other.x - car.x, dz = other.z - car.z;
        const d = Math.hypot(dx, dz);
        if (d < 14 && d > 0.1) {
          other.x += (dx / d) * 6;
          other.z += (dz / d) * 6;
          other.hp -= 20;
        }
      }
      this._spawnDebris(car.x, 1.0, car.z, 0xf59e0b, 10);
      if (car.isPlayer) this.shake = 0.5;
    } else {
      for (const other of this.cars) {
        if (other === car || other.team === car.team || other.respawn > 0) continue;
        if (Math.hypot(other.x - car.x, other.z - car.z) < 18) other.empTimer = 3.0;
      }
      this._spawnDebris(car.x, 1.2, car.z, 0x38bdf8, 8);
    }
  }

  _registerHit(attacker, pts) {
    if (attacker && attacker.isPlayer) {
      this.combo++;
      this.comboTimer = 4.0;
      this.score += pts * Math.min(5, this.combo);
      this.hitstop = 0.025;
      this.shake = Math.min(0.6, this.shake + 0.16);
      this.onHit();
    }
  }

  step(dt) {
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.matchTime = Math.max(0, this.matchTime - dt);
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.8);

    // Zona móvil
    this.zoneAngle += dt * 0.18;
    this.zonePos.x = Math.cos(this.zoneAngle) * 16;
    this.zonePos.z = Math.sin(this.zoneAngle * 1.3) * 16;
    this.zoneRing.position.x = this.zonePos.x;
    this.zoneRing.position.z = this.zonePos.z;

    for (const car of this.cars) {
      if (car.fireCd > 0) car.fireCd -= dt;
      if (car.specialCd > 0) car.specialCd -= dt;
      if (car.empTimer > 0) car.empTimer -= dt;
      if (car.respawn > 0) {
        car.respawn -= dt;
        car.mesh.visible = false;
        if (car.respawn <= 0) {
          car.hp = car.maxHp;
          car.x = (Math.random() - 0.5) * 56;
          car.z = (Math.random() - 0.5) * 56;
          car.speed = 0;
          car.mesh.visible = true;
        }
        continue;
      }

      let throttle = 0, steerIn = 0, wantFire = false, wantSpecial = false;
      if (car.isPlayer) {
        throttle = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
        steerIn = (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) - (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0);
        wantFire = !!this.keys.Space || !!this.keys.KeyF;
        wantSpecial = !!this.keys.KeyE || !!this.keys.ShiftLeft;
      } else {
        const tgt = this.player;
        const dx = (this.mode === 'zone' ? this.zonePos.x : tgt.x) - car.x;
        const dz = (this.mode === 'zone' ? this.zonePos.z : tgt.z) - car.z;
        const wantA = Math.atan2(dx, dz);
        let diff = wantA - car.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steerIn = Math.max(-1, Math.min(1, diff * 1.8));
        throttle = 0.78;
        if (Math.hypot(tgt.x - car.x, tgt.z - car.z) < 34 && Math.abs(diff) < 0.45 && tgt.team !== car.team) wantFire = true;
      }

      if (car.empTimer > 0) throttle *= 0.25;
      if (car.powerups) {
        if (car.powerups.bigwheels > 0) car.powerups.bigwheels = Math.max(0, car.powerups.bigwheels - dt);
        if (car.powerups.super_turbo > 0) car.powerups.super_turbo = Math.max(0, car.powerups.super_turbo - dt);
        if (car.powerups.bullet_mode > 0) car.powerups.bullet_mode = Math.max(0, car.powerups.bullet_mode - dt);
        // Efecto visual "Llantas Gigantes"
        const wheels = car.mesh.userData && car.mesh.userData.arenaWheels;
        const base = car.mesh.userData && car.mesh.userData.arenaWheelBase;
        if (wheels && base && wheels.length) {
          const mul = car.powerups.bigwheels > 0 ? 1.85 : 1.0;
          for (let wi = 0; wi < wheels.length; wi++) {
            wheels[wi].scale.set(base[wi].x * mul, base[wi].y * mul, base[wi].z * mul);
          }
        }
      }
      const turboMul = car.powerups && car.powerups.super_turbo > 0 ? 1.65 : 1.0;
      car.speed += (throttle * car.arch.maxSpeed * turboMul - car.speed) * Math.min(1, dt * (throttle ? (turboMul > 1 ? 4.4 : 2.8) : 2.1));
      car.angle += steerIn * car.arch.turn * (car.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(car.speed) / 8 + 0.25) * dt;
      car.x += Math.sin(car.angle) * car.speed * dt;
      car.z += Math.cos(car.angle) * car.speed * dt;

      // Límites de arena
      const lim = ARENA_HALF - 3;
      if (car.x > lim || car.x < -lim) { car.x = Math.max(-lim, Math.min(lim, car.x)); car.speed *= -0.35; }
      if (car.z > lim || car.z < -lim) { car.z = Math.max(-lim, Math.min(lim, car.z)); car.speed *= -0.35; }

      // Rampas
      for (const r of this.ramps) {
        if (Math.hypot(car.x - r.x, car.z - r.z) < r.r && car.y < 0.2 && Math.abs(car.speed) > 10) car.vy = 9.5;
      }
      car.vy -= 24 * dt;
      car.y += car.vy * dt;
      if (car.y < 0) { car.y = 0; car.vy = 0; }

      // Daño visual simple (tinte humo/oscurecimiento según HP si usa material simple)
      if (car.mesh.userData && car.mesh.userData.bodyMat) {
        const hpRatio = Math.max(0, car.hp / car.maxHp);
        car.mesh.userData.bodyMat.color.setHex(car.arch.color).multiplyScalar(0.45 + hpRatio * 0.55);
      }
      car.mesh.position.set(car.x, car.y, car.z);
      car.mesh.rotation.y = car.angle;

      // Recoger power-ups: Llantas Gigantes, Turbo Especial y Modo Bala
      for (const pu of this.powerupPickups) {
        if (pu.cd > 0) { pu.cd -= dt; pu.mesh.visible = pu.cd <= 0; continue; }
        pu.mesh.rotation.y += dt * 2.6;
        pu.mesh.rotation.x += dt * 1.4;
        if (Math.hypot(car.x - pu.x, car.z - pu.z) < 3.4) {
          const def = POWERUP_TYPES[pu.type];
          if (car.powerups && def) car.powerups[pu.type] = def.dur;
          pu.cd = 14;
          pu.mesh.visible = false;
          if (car.isPlayer) this.shake = 0.25;
        }
      }

      if (wantFire) this._fire(car);
      if (wantSpecial) this._useSpecial(car);

      // Control de zona
      if (car.isPlayer && Math.hypot(car.x - this.zonePos.x, car.z - this.zonePos.z) < 8.2) {
        this.zoneScore += dt * 10;
        this.score += Math.round(dt * 10);
      }

      // Pickups
      for (const p of this.pickups) {
        if (p.cd > 0) { p.cd -= dt; p.mesh.visible = p.cd <= 0; continue; }
        p.mesh.rotation.y += dt * 2;
        if (Math.hypot(car.x - p.x, car.z - p.z) < 3.2) {
          car.weapon = p.type;
          car.ammo = WEAPON_TYPES[p.type].ammo;
          p.cd = 10;
          p.mesh.visible = false;
        }
      }
    }

    // Proyectiles
    for (let i = this.activeProjs.length - 1; i >= 0; i--) {
      const pr = this.activeProjs[i];
      pr.life += dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.z += pr.vz * dt;
      let hit = pr.life > 1.8 || Math.abs(pr.mesh.position.x) > ARENA_HALF || Math.abs(pr.mesh.position.z) > ARENA_HALF;

      if (!hit) {
        for (const car of this.cars) {
          if (car === pr.owner || car.respawn > 0 || car.team === pr.owner.team) continue;
          if (Math.hypot(pr.mesh.position.x - car.x, pr.mesh.position.z - car.z) < 2.8) {
            hit = true;
            car.hp -= pr.w.dmg;
            if (pr.w.id === 'emp') car.empTimer = 2.4;
            this._registerHit(pr.owner, 25);
            this._spawnDebris(car.x, 1.2, car.z, pr.w.color, 5);
            if (car.hp <= 0) {
              car.respawn = 3.2;
              this._spawnDebris(car.x, 1.4, car.z, 0xf97316, 12);
              if (pr.owner.isPlayer) { this.kills++; this.score += 120; }
            }
            break;
          }
        }
      }
      if (!hit) {
        for (const prop of this.props) {
          if (!prop.alive) continue;
          if (Math.hypot(pr.mesh.position.x - prop.x, pr.mesh.position.z - prop.z) < prop.r) {
            hit = true;
            prop.hp -= pr.w.dmg;
            const ratio = Math.max(0, prop.hp / prop.maxHp);
            prop.mat.color.setHex(prop.kind === 'tower' ? 0x6b7280 : 0xb45309).multiplyScalar(0.4 + ratio * 0.6);
            this._registerHit(pr.owner, 15);
            this._spawnDebris(prop.x, 1.6, prop.z, prop.kind === 'tower' ? 0x9ca3af : 0xd9a05b, 6);
            if (prop.hp <= 0) {
              prop.alive = false;
              prop.mesh.visible = false;
              if (pr.owner.isPlayer) this.score += prop.kind === 'tower' ? 180 : 60;
            }
            break;
          }
        }
      }
      if (hit) {
        pr.mesh.visible = false;
        this.projPool.push(pr.mesh);
        this.activeProjs.splice(i, 1);
      }
    }

    // Escombros pooled
    for (let i = this.activeDebris.length - 1; i >= 0; i--) {
      const d = this.activeDebris[i];
      d.life += dt;
      d.vy -= 24 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y = Math.max(0.25, d.mesh.position.y + d.vy * dt);
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += dt * 8;
      if (d.life > 0.75) {
        d.mesh.visible = false;
        this.debrisPool.push(d.mesh);
        this.activeDebris.splice(i, 1);
      }
    }

    if (this.matchTime <= 0) {
      this.running = false;
      const dracReward = Math.max(40, Math.round(this.score * 0.35));
      try {
        const cur = Number(localStorage.getItem('hikland_arena_draccoins') || 0);
        localStorage.setItem('hikland_arena_draccoins', String(cur + dracReward));
      } catch (e) { /* noop */ }
      this.onEnd({ score: this.score, kills: this.kills, reward: dracReward });
    }
  }

  _updateCamera() {
    const p = this.player;
    const fx = Math.sin(p.angle), fz = Math.cos(p.angle);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    this.camera.position.lerp(new THREE.Vector3(p.x - fx * 12 + sx, p.y + 5.8 + sy, p.z - fz * 12), 0.14);
    this.camera.lookAt(p.x + fx * 6, p.y + 1.4, p.z + fz * 6);
    const targetFov = 62 + Math.min(14, Math.abs(p.speed) * 0.38);
    if (Math.abs(this.camera.fov - targetFov) > 0.2) {
      this.camera.fov += (targetFov - this.camera.fov) * 0.12;
      this.camera.updateProjectionMatrix();
    }
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.acc += rawDt;
      while (this.acc >= FIXED_DT) {
        this.step(FIXED_DT);
        this.acc -= FIXED_DT;
      }
      this._updateCamera();
      this.renderer.render(this.scene, this.camera);
      this.onHud({
        hp: Math.max(0, Math.round(this.player.hp)),
        maxHp: this.player.maxHp,
        speed: Math.round(Math.abs(this.player.speed) * 3.6),
        weapon: WEAPON_TYPES[this.player.weapon].name,
        ammo: this.player.ammo,
        specialCd: Math.max(0, this.player.specialCd),
        specialName: this.player.arch.specialName,
        combo: this.combo,
        score: this.score,
        kills: this.kills,
        time: Math.ceil(this.matchTime),
        activePowerups: this.player && this.player.powerups ? { ...this.player.powerups } : {},
        vehicleName: this.player ? this.player.vehicleName : ''
      });
    };
    this.raf = requestAnimationFrame(tick);
  }

  dispose() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this._unbind) this._unbind();
    if (this.renderer) this.renderer.dispose();
  }
}
