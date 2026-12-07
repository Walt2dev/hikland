import * as THREE from 'three';

const TYPES = {
  ovni: { id: 'ovni', name: 'Avistamiento', color: '#7dffae', desc: 'Un objeto metálico cruza el cielo nocturno.' },
  temporal: { id: 'temporal', name: 'Anomalía temporal', color: '#c58bff', desc: 'El aire se ondula como si el tiempo se doblara.' },
  signal: { id: 'signal', name: 'Señal antigua', color: '#5ee7ff', desc: 'Una estructura de luz responde a tu mirada.' }
};

const BOOK_TYPES = {
  libro_astrobiologia: 'ovni',
  libro_paradojas: 'temporal',
  libro_civilizaciones: 'signal'
};

export class Anomalies {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.getPlayer = options.getPlayer || (() => ({ x: 0, z: 0 }));
    this.onDiscover = options.onDiscover || null;
    this.onSpawn = options.onSpawn || null;
    this.enabled = false;
    this.showMap = false;
    this.types = [];
    this.active = null;
    this.landmark = null;
    this.timer = 10;
    this.time = 0;
  }

  setUnlocked(config = {}) {
    this.enabled = !!config.enabled;
    this.showMap = !!config.showMap;
    this.types = Array.isArray(config.types) ? config.types.slice() : [];
    if (!this.enabled) this.clear();
  }

  spawn() {
    if (!this.scene) return null;
    const player = this.getPlayer();
    const pool = this.types.length ? this.types : ['ovni'];
    const typeId = pool[Math.floor(Math.random() * pool.length)];
    const type = TYPES[typeId] || TYPES.ovni;
    const angle = Math.random() * Math.PI * 2;
    const dist = 150 + Math.random() * 120;
    const x = player.x + Math.cos(angle) * dist;
    const z = player.z + Math.sin(angle) * dist;
    const y = 95 + Math.random() * 55;

    const group = new THREE.Group();
    group.name = 'anomaly_' + typeId;
    const color = new THREE.Color(type.color);
    const glow = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), glow);
    group.add(core);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.5, 0.5, 8, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI / 2.3;
    group.add(ring);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(11, 16, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.09, depthWrite: false })
    );
    group.add(halo);
    group.position.set(x, y, z);
    this.scene.add(group);

    this.active = { type, group, core, ring, x, y, z, phase: Math.random() * Math.PI * 2 };
    this.addLandmark(type, x, z);
    if (this.onSpawn) this.onSpawn(type);
    return this.active;
  }

  addLandmark(type, x, z) {
    if (!this.showMap || !this.terrain || !Array.isArray(this.terrain.landmarks)) return;
    this.landmark = {
      id: 'anomaly_' + Date.now(),
      name: 'Anomalía · ' + type.name,
      x,
      z,
      r: 16,
      color: type.color,
      main: false,
      wonder: true,
      type: 'anomaly'
    };
    this.terrain.landmarks.push(this.landmark);
  }

  removeLandmark() {
    if (!this.landmark || !this.terrain || !Array.isArray(this.terrain.landmarks)) return;
    const idx = this.terrain.landmarks.indexOf(this.landmark);
    if (idx >= 0) this.terrain.landmarks.splice(idx, 1);
    this.landmark = null;
  }

  removeActive() {
    if (!this.active) return;
    if (this.active.group && this.active.group.parent) this.scene.remove(this.active.group);
    this.active = null;
    this.removeLandmark();
  }

  clear() {
    this.removeActive();
  }

  update(dt, ctx = {}) {
    this.time += dt;
    if (!this.enabled) return;
    if (this.active) {
      const a = this.active;
      a.group.position.y = a.y + Math.sin(this.time * 0.9 + a.phase) * 2.2;
      a.group.rotation.y += dt * 0.6;
      a.ring.rotation.z += dt * 0.9;
      a.core.scale.setScalar(1 + Math.sin(this.time * 2.4 + a.phase) * 0.12);
      const p = this.getPlayer();
      if (Math.hypot(a.x - p.x, a.z - p.z) > 460) this.removeActive();
      return;
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 20 + Math.random() * 18;
    const dayFactor = typeof ctx.dayFactor === 'number' ? ctx.dayFactor : 0;
    if (dayFactor > 0.42) return;
    this.spawn();
  }

  checkPhoto(camera) {
    if (!this.active || !camera) return null;
    const target = new THREE.Vector3(this.active.x, this.active.group.position.y, this.active.z);
    const origin = new THREE.Vector3();
    camera.getWorldPosition(origin);
    const toTarget = target.clone().sub(origin);
    const distance = toTarget.length();
    if (distance > 360) return null;
    toTarget.normalize();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    if (dir.dot(toTarget) < 0.955) return null;
    const info = this.active.type;
    this.removeActive();
    this.timer = 26 + Math.random() * 20;
    if (this.onDiscover) this.onDiscover(info);
    return info;
  }

  dispose() {
    this.clear();
  }
}
