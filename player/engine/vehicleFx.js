// vehicleFx.js - Efectos Burnout ultra-ligeros (pool compartido de chispas, humo, fuego, piezas volando y explosión).
// Diseñado para cero alocaciones por frame y mínimo impacto en FPS.

import * as THREE from 'three';

const MAX_PARTICLES = 96;
const MAX_DEBRIS = 32;

export class VehicleFxSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'VehicleBurnoutFX';
    this.scene.add(this.group);

    // Geometrías y materiales compartidos (cero creación dinámica por impacto)
    this._sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.28);
    this._smokeGeo = new THREE.DodecahedronGeometry(0.32, 0);
    this._debrisGeo = new THREE.BoxGeometry(0.46, 0.14, 0.34);
    this._ringGeo = new THREE.RingGeometry(0.6, 1.25, 18);

    this._sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    this._smokeLightMat = new THREE.MeshBasicMaterial({ color: 0xb8c0cc, transparent: true, opacity: 0.55 });
    this._smokeDarkMat = new THREE.MeshBasicMaterial({ color: 0x22262e, transparent: true, opacity: 0.72 });
    this._fireMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.88 });
    this._debrisMetalMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.55, metalness: 0.6 });
    this._debrisPaintMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45, metalness: 0.3 });

    this.particles = [];
    this.debris = [];
    this.shockwaves = [];
    this._smokeAccum = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const m = new THREE.Mesh(this._smokeGeo, this._smokeLightMat);
      m.visible = false;
      this.group.add(m);
      this.particles.push({ mesh: m, active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, grav: 0, grow: 1, kind: 'smoke' });
    }

    for (let i = 0; i < MAX_DEBRIS; i++) {
      const m = new THREE.Mesh(this._debrisGeo, this._debrisMetalMat);
      m.visible = false;
      this.group.add(m);
      this.debris.push({ mesh: m, active: false, life: 0, maxLife: 2.5, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, groundY: 0 });
    }
  }

  _allocParticle() {
    for (const p of this.particles) if (!p.active) return p;
    return this.particles[0];
  }

  _allocDebris() {
    for (const d of this.debris) if (!d.active) return d;
    return this.debris[0];
  }

  emitSparks(x, y, z, count = 10, speed = 9) {
    for (let i = 0; i < count; i++) {
      const p = this._allocParticle();
      p.active = true;
      p.kind = 'spark';
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.28;
      p.mesh.geometry = this._sparkGeo;
      p.mesh.material = this._sparkMat;
      p.mesh.position.set(x + (Math.random() - 0.5) * 0.6, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.6);
      p.mesh.scale.setScalar(0.8 + Math.random() * 0.7);
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.9);
      p.vx = Math.cos(a) * spd;
      p.vy = 2.5 + Math.random() * speed * 0.7;
      p.vz = Math.sin(a) * spd;
      p.grav = 20;
      p.grow = -0.8;
      p.mesh.visible = true;
    }
  }

  emitSmoke(x, y, z, mode = 'smoke') {
    const p = this._allocParticle();
    p.active = true;
    p.kind = mode;
    p.life = 0;
    p.maxLife = mode === 'fire' ? (0.35 + Math.random() * 0.25) : (0.75 + Math.random() * 0.5);
    p.mesh.geometry = this._smokeGeo;
    p.mesh.material = mode === 'fire'
      ? this._fireMat
      : (mode === 'dark_smoke' ? this._smokeDarkMat : this._smokeLightMat);
    p.mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.15, z + (Math.random() - 0.5) * 0.45);
    p.mesh.scale.setScalar(mode === 'fire' ? 0.85 : 0.6);
    p.vx = (Math.random() - 0.5) * 1.1;
    p.vy = mode === 'fire' ? (3.2 + Math.random() * 1.8) : (1.8 + Math.random() * 1.2);
    p.vz = (Math.random() - 0.5) * 1.1;
    p.grav = -0.6;
    p.grow = mode === 'fire' ? 0.6 : 1.5;
    p.mesh.visible = true;
  }

  // Piezas externas low-poly que salen volando al chocar o perder integridad
  emitDebris(x, y, z, count = 4, colorHex = null, groundY = 0, power = 10) {
    if (colorHex) this._debrisPaintMat.color.set(colorHex);
    for (let i = 0; i < count; i++) {
      const d = this._allocDebris();
      d.active = true;
      d.life = 0;
      d.maxLife = 1.9 + Math.random() * 1.4;
      d.mesh.material = i % 2 === 0 && colorHex ? this._debrisPaintMat : this._debrisMetalMat;
      d.mesh.position.set(x + (Math.random() - 0.5) * 1.0, y + 0.4 + Math.random() * 0.6, z + (Math.random() - 0.5) * 1.0);
      d.mesh.scale.set(0.7 + Math.random() * 0.9, 0.6 + Math.random() * 0.8, 0.7 + Math.random() * 1.0);
      const a = Math.random() * Math.PI * 2;
      const spd = power * (0.45 + Math.random() * 0.85);
      d.vx = Math.cos(a) * spd;
      d.vy = 3.8 + Math.random() * power * 0.7;
      d.vz = Math.sin(a) * spd;
      d.rx = (Math.random() - 0.5) * 14;
      d.ry = (Math.random() - 0.5) * 14;
      d.rz = (Math.random() - 0.5) * 14;
      d.groundY = groundY;
      d.mesh.visible = true;
    }
  }

  // Explosión completa estilo Burnout: bola de fuego, humo denso, lluvia de chispas, piezas y onda de choque
  emitExplosion(x, y, z, colorHex = '#e63946', groundY = 0) {
    this.emitSparks(x, y + 0.7, z, 24, 16);
    this.emitDebris(x, y + 0.8, z, 12, colorHex, groundY, 15);
    for (let i = 0; i < 16; i++) this.emitSmoke(x + (Math.random() - 0.5) * 1.6, y + 0.5 + Math.random() * 0.9, z + (Math.random() - 0.5) * 1.6, 'fire');
    for (let i = 0; i < 14; i++) this.emitSmoke(x + (Math.random() - 0.5) * 2.0, y + 0.9 + Math.random() * 1.1, z + (Math.random() - 0.5) * 2.0, 'dark_smoke');

    const mat = new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(this._ringGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, Math.max(y, groundY) + 0.25, z);
    this.group.add(ring);
    this.shockwaves.push({ mesh: ring, mat, life: 0, maxLife: 0.65 });
  }

  // Emite humo/fuego continuo según estado del motor del vehículo activo
  updateCarTelemetry(car, dt) {
    if (!car || car.flight || car.water) return;
    const state = car.engineState || 'ok';
    if (state === 'ok') return;
    this._smokeAccum += dt;
    const interval = state === 'fire' ? 0.055 : (state === 'dark_smoke' ? 0.09 : (state === 'exploded' ? 0.14 : 0.16));
    if (this._smokeAccum < interval) return;
    this._smokeAccum = 0;
    const L = (car.params && car.params.length) || 4.2;
    const fx = Math.sin(car.angle || 0);
    const fz = Math.cos(car.angle || 0);
    const hx = car.x + fx * (L * 0.34);
    const hz = car.z + fz * (L * 0.34);
    const hy = (car.y || 0) + ((car.params && car.params.height) || 1.4) * 0.58;
    if (state === 'fire') {
      this.emitSmoke(hx, hy, hz, 'fire');
      this.emitSmoke(hx, hy + 0.25, hz, 'dark_smoke');
      if (Math.random() < 0.35) this.emitSparks(hx, hy, hz, 2, 5);
    } else if (state === 'exploded') {
      this.emitSmoke(hx, hy, hz, 'dark_smoke');
      if (Math.random() < 0.25) this.emitSmoke(hx, hy - 0.1, hz, 'fire');
    } else {
      this.emitSmoke(hx, hy, hz, state);
    }
  }

  update(dt) {
    dt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    if (dt <= 0) return;

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= p.grav * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const t = p.life / p.maxLife;
      const sc = Math.max(0.05, (p.kind === 'spark' ? 1 - t : 0.65 + t * p.grow));
      p.mesh.scale.setScalar(sc);
      if (p.kind === 'spark') p.mesh.rotation.y += dt * 12;
    }

    for (const d of this.debris) {
      if (!d.active) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        d.mesh.visible = false;
        continue;
      }
      d.vy -= 21 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.mesh.position.y < d.groundY + 0.08) {
        d.mesh.position.y = d.groundY + 0.08;
        d.vy = Math.abs(d.vy) * 0.36;
        d.vx *= 0.72;
        d.vz *= 0.72;
        d.rx *= 0.7;
        d.ry *= 0.7;
        d.rz *= 0.7;
      }
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      d.mesh.rotation.z += d.rz * dt;
      if (d.life > d.maxLife * 0.75) {
        const fade = 1 - (d.life - d.maxLife * 0.75) / (d.maxLife * 0.25);
        d.mesh.scale.multiplyScalar(Math.max(0.85, fade));
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.group.remove(s.mesh);
        s.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = s.life / s.maxLife;
      s.mesh.scale.setScalar(1 + t * 9.5);
      s.mat.opacity = 0.85 * (1 - t);
    }
  }

  dispose() {
    for (const s of this.shockwaves) {
      this.group.remove(s.mesh);
      s.mat.dispose();
    }
    this.shockwaves = [];
    this._sparkGeo.dispose();
    this._smokeGeo.dispose();
    this._debrisGeo.dispose();
    this._ringGeo.dispose();
    this._sparkMat.dispose();
    this._smokeLightMat.dispose();
    this._smokeDarkMat.dispose();
    this._fireMat.dispose();
    this._debrisMetalMat.dispose();
    this._debrisPaintMat.dispose();
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
