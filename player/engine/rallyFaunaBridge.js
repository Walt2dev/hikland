// rallyFaunaBridge.js - Reutiliza directamente las entidades del Rally (serpientes y focas)
// desde ../../rally/engine/rallyEnemies.js sin duplicar modelos ni alterar el comportamiento del Rally.

import * as THREE from 'three';
import { buildSnake, buildSeal } from '../../rally/engine/rallyEnemies.js?v=20261224mountains';
import { mulberry32 } from './terrain.js?v=20261224mountains';
import { regionAt, roadDistanceAt, getSettlementAt } from './regions.js?v=20261224mountains';

const TAU = Math.PI * 2;

// Hábitats de serpientes en la zona desértica (Valle del Sol y Dunas del Sol)
const DESERT_SNAKE_SPOTS = [
  { x: -330, z: 225, radius: 18, hooded: true,  scale: 0.56, body: 0xc26c2d, hood: 0x8a3a18, eye: 0xffe14d },
  { x: -365, z: 248, radius: 15, hooded: false, scale: 0.44, body: 0xd98636, hood: 0x994a1c, eye: 0xfff07a },
  { x: -292, z: 242, radius: 16, hooded: false, scale: 0.46, body: 0xb85e24, hood: 0x7d3214, eye: 0xffe14d },
  { x: -318, z: 172, radius: 15, hooded: true,  scale: 0.52, body: 0xb21d1d, hood: 0x7c0d0d, eye: 0xffe14d },
  { x: -388, z: 196, radius: 16, hooded: false, scale: 0.45, body: 0xe0662a, hood: 0x8a2a10, eye: 0xfff07a },
  { x: -265, z: 145, radius: 14, hooded: false, scale: 0.43, body: 0xc97b32, hood: 0x824218, eye: 0xffe14d },
  { x: -395, z: 112, radius: 15, hooded: true,  scale: 0.54, body: 0xa84722, hood: 0x6b2210, eye: 0xffe14d },
  { x: -258, z: 68,  radius: 13, hooded: false, scale: 0.42, body: 0xd97932, hood: 0x8a3c16, eye: 0xfff07a },
  { x: -412, z: -52, radius: 14, hooded: false, scale: 0.45, body: 0xc45e29, hood: 0x7d2d12, eye: 0xffe14d },
  { x: -275, z: -185, radius: 15, hooded: true, scale: 0.52, body: 0xb21d1d, hood: 0x7c0d0d, eye: 0xffe14d },
  { x: -392, z: -210, radius: 16, hooded: false, scale: 0.46, body: 0xe0662a, hood: 0x8a2a10, eye: 0xfff07a },
  { x: -340, z: 290, radius: 15, hooded: true,  scale: 0.55, body: 0xb54b21, hood: 0x70230f, eye: 0xffe14d }
];

// Hábitats de focas en la zona nevada (Arua Centro, orillas heladas y laderas de Cumbres de Escarcha)
const SNOW_SEAL_SPOTS = [
  { x: -1090, z: -130, radius: 15, scale: 0.68 },
  { x: -1085, z: -45,  radius: 14, scale: 0.62 },
  { x: -1075, z: 75,   radius: 16, scale: 0.66 },
  { x: -1050, z: 168,  radius: 15, scale: 0.64 },
  { x: -910,  z: -245, radius: 16, scale: 0.66 },
  { x: -865,  z: -145, radius: 14, scale: 0.60 },
  { x: -845,  z: 88,   radius: 15, scale: 0.65 },
  { x: -925,  z: 195,  radius: 16, scale: 0.68 },
  { x: -820,  z: -255, radius: 14, scale: 0.62 },
  { x: -690,  z: -245, radius: 14, scale: 0.63 },
  { x: -610,  z: 195,  radius: 15, scale: 0.64 },
  { x: -1020, z: -280, radius: 14, scale: 0.66 }
];

function disableShadows(group) {
  group.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = false;
      node.receiveShadow = true;
    }
  });
}

export class RallyFaunaWorldSystem {
  constructor({ scene, terrain }) {
    this.scene = scene;
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.group.name = 'hikland_rally_fauna';
    if (scene) scene.add(this.group);

    this.snakes = [];
    this.seals = [];
    this.time = 0;

    if (!terrain || !terrain.isRegionWorld) return;
    this.rng = mulberry32(((terrain.seedHash || 42) ^ 0x5A11F0CA) >>> 0);
    this.spawnSnakes();
    this.spawnSeals();
  }

  _groundY(x, z) {
    return this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
  }

  _pickSafeAnchor(spot, expectedRegion) {
    let bestX = spot.x;
    let bestZ = spot.z;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = attempt === 0 ? 0 : this.rng() * TAU;
      const dist = attempt === 0 ? 0 : 4 + this.rng() * 14;
      const x = spot.x + Math.cos(a) * dist;
      const z = spot.z + Math.sin(a) * dist;
      const reg = regionAt(x, z);
      if (!reg || reg.id !== expectedRegion) continue;
      if (roadDistanceAt(x, z) < 5) continue;
      if (getSettlementAt(x, z, 10)) continue;
      if (this._groundY(x, z) < 0.8) continue;
      bestX = x;
      bestZ = z;
      break;
    }
    return { x: bestX, z: bestZ };
  }

  spawnSnakes() {
    for (let i = 0; i < DESERT_SNAKE_SPOTS.length; i++) {
      const spot = DESERT_SNAKE_SPOTS[i];
      const anchor = this._pickSafeAnchor(spot, 'valle_sol');
      const built = buildSnake({
        hooded: spot.hooded,
        scale: spot.scale,
        body: spot.body,
        hood: spot.hood,
        eye: spot.eye
      });
      disableShadows(built.group);
      const y = this._groundY(anchor.x, anchor.z);
      built.group.position.set(anchor.x, y, anchor.z);
      const startAngle = this.rng() * TAU;
      built.group.rotation.y = startAngle;
      this.group.add(built.group);

      this.snakes.push({
        kind: spot.hooded ? 'cobra' : 'viper',
        built,
        anchorX: anchor.x,
        anchorZ: anchor.z,
        x: anchor.x,
        y,
        z: anchor.z,
        patrolR: spot.radius,
        orbitAngle: startAngle,
        orbitSpeed: (0.14 + this.rng() * 0.12) * (i % 2 ? 1 : -1),
        weaveAmp: 2.2 + this.rng() * 2.2,
        weaveFreq: 1.6 + this.rng() * 0.8,
        phase: this.rng() * TAU,
        pauseTimer: this.rng() * 6
      });
    }
  }

  spawnSeals() {
    for (let i = 0; i < SNOW_SEAL_SPOTS.length; i++) {
      const spot = SNOW_SEAL_SPOTS[i];
      const anchor = this._pickSafeAnchor(spot, 'arua');
      const built = buildSeal();
      built.group.scale.setScalar(spot.scale);
      disableShadows(built.group);
      const y = this._groundY(anchor.x, anchor.z);
      built.group.position.set(anchor.x, y, anchor.z);
      const startAngle = this.rng() * TAU;
      built.group.rotation.y = startAngle;
      this.group.add(built.group);

      this.seals.push({
        kind: 'seal',
        built,
        anchorX: anchor.x,
        anchorZ: anchor.z,
        x: anchor.x,
        y,
        z: anchor.z,
        patrolR: spot.radius,
        orbitAngle: startAngle,
        orbitSpeed: (0.16 + this.rng() * 0.12) * (i % 2 ? 1 : -1),
        weaveAmp: 2.0 + this.rng() * 2.0,
        weaveFreq: 1.3 + this.rng() * 0.7,
        phase: this.rng() * TAU,
        pauseTimer: this.rng() * 5
      });
    }
  }

  _updateGroup(list, dt, focusX, focusZ, isSeal) {
    const activeSq = 165 * 165;
    const visibleSq = 225 * 225;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.capturedUntil && this.time < e.capturedUntil) {
        if (e.built.group.visible) e.built.group.visible = false;
        continue;
      }
      if (e.capturedUntil && this.time >= e.capturedUntil) {
        e.capturedUntil = 0;
        e.photographed = false;
      }
      const dxF = e.x - focusX;
      const dzF = e.z - focusZ;
      const dSq = dxF * dxF + dzF * dzF;
      const visible = dSq < visibleSq;
      if (e.built.group.visible !== visible) e.built.group.visible = visible;
      if (dSq > activeSq) continue;

      // Ciclo orgánico de desplazamiento y breve pausa (enroscarse / descansar en la nieve)
      const cycle = Math.sin(this.time * 0.35 + e.phase);
      const moving = cycle > -0.35;
      if (moving) {
        const prevX = e.x;
        const prevZ = e.z;
        e.orbitAngle += e.orbitSpeed * dt;
        const radial = e.patrolR + Math.sin(this.time * e.weaveFreq * 0.45 + e.phase) * e.weaveAmp;
        const nx = e.anchorX + Math.cos(e.orbitAngle) * radial;
        const nz = e.anchorZ + Math.sin(e.orbitAngle) * radial;
        const ny = this._groundY(nx, nz);

        // Evita meterse en agua profunda o carreteras pavimentadas
        if (ny > 0.6 && roadDistanceAt(nx, nz) > 3.5) {
          e.x = nx;
          e.z = nz;
          e.y = ny;
          const vx = nx - prevX;
          const vz = nz - prevZ;
          if (vx * vx + vz * vz > 1e-6) {
            const targetYaw = Math.atan2(vx, vz);
            let diff = targetYaw - e.built.group.rotation.y;
            while (diff > Math.PI) diff -= TAU;
            while (diff < -Math.PI) diff += TAU;
            e.built.group.rotation.y += diff * Math.min(1, dt * 6);
          }
        } else {
          e.orbitSpeed *= -1;
        }
      }

      // Pequeño deslizamiento/ondulación sobre la superficie
      const yLift = isSeal
        ? (moving ? Math.abs(Math.sin(this.time * 3.8 + e.phase)) * 0.08 : 0.02)
        : 0.02;
      e.built.group.position.set(e.x, e.y + yLift, e.z);
      e.built.animate(e, dt, this.time);
    }
  }

  captureEntity(entity) {
    if (!entity || !entity.built) return false;
    entity.capturedUntil = this.time + 45;
    entity.built.group.visible = false;
    return true;
  }

  update(dt, focus) {
    if (!this.snakes.length && !this.seals.length) return;
    this.time += dt;
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    this._updateGroup(this.snakes, dt, fx, fz, false);
    this._updateGroup(this.seals, dt, fx, fz, true);
  }

  dispose() {
    this.group.traverse((child) => {
      if (child.geometry && child.geometry.dispose) child.geometry.dispose();
      if (child.material && child.material.dispose) child.material.dispose();
    });
    if (this.group.parent) this.group.parent.remove(this.group);
    this.snakes.length = 0;
    this.seals.length = 0;
  }
}
