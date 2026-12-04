import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';
import { sacredFlowerPositions, ORB_RESPAWN } from './sacred.js';

const PETAL_GEO = new THREE.SphereGeometry(0.18, 6, 5);
const STEM_GEO = new THREE.CylinderGeometry(0.035, 0.055, 0.85, 6);
const ORB_GEO = new THREE.IcosahedronGeometry(0.28, 1);
const RING_GEO = new THREE.TorusGeometry(0.43, 0.018, 5, 18);

export class SacredGarden {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.onRescue = opts.onRescue || (() => {});
    this.orbs = [];
    this.time = 0;
    this.near = null;
    this.stemMat = new THREE.MeshStandardMaterial({ color: 0x3a7a45, roughness: 0.88, flatShading: true });
    this.petalMat = new THREE.MeshStandardMaterial({ color: 0xd8f0c8, roughness: 0.7, flatShading: true, emissive: 0x142a12, emissiveIntensity: 0.25 });
    this.orbMat = new THREE.MeshStandardMaterial({ color: 0x54ff8a, emissive: 0x1bff66, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.1 });
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0x7dffae, transparent: true, opacity: 0.65, depthWrite: false });
    for (const pos of sacredFlowerPositions()) this.createFlower(pos);
  }

  createFlower(pos) {
    const group = new THREE.Group();
    group.position.set(pos.x, this.world.getGround(pos.x, pos.z, 0), pos.z);
    group.name = 'sacred_flower_' + pos.id;
    const stem = new THREE.Mesh(STEM_GEO, this.stemMat);
    stem.position.y = 0.42;
    stem.castShadow = true;
    group.add(stem);
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), this.petalMat);
    center.position.y = 0.9;
    group.add(center);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(PETAL_GEO, this.petalMat);
      petal.position.set(Math.cos(a) * 0.28, 0.95, Math.sin(a) * 0.28);
      petal.scale.set(0.8, 0.35, 1.4);
      petal.rotation.y = a;
      petal.castShadow = true;
      group.add(petal);
    }
    const orbGroup = new THREE.Group();
    orbGroup.position.y = 1.55;
    const orb = new THREE.Mesh(ORB_GEO, this.orbMat);
    orb.castShadow = true;
    orbGroup.add(orb);
    const ring = new THREE.Mesh(RING_GEO, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    orbGroup.add(ring);
    group.add(orbGroup);
    this.scene.add(group);
    this.orbs.push({
      id: 'orb_' + pos.id,
      name: 'Orbe de ' + pos.name,
      x: pos.x,
      z: pos.z,
      homeX: pos.x,
      homeZ: pos.z,
      homeGround: group.position.y,
      group,
      orbGroup,
      orb,
      ring,
      active: true,
      respawnAt: 0,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      radius: 8 + Math.random() * 5,
      speed: 0.16 + Math.random() * 0.08,
      groundY: group.position.y
    });
  }

  update(dt) {
    this.time += dt;
    const now = performance.now();
    this.near = null;
    let best = 3.0;
    for (const item of this.orbs) {
      if (!item.active) {
        if (item.respawnAt && now >= item.respawnAt) {
          item.active = true;
          item.x = item.homeX;
          item.z = item.homeZ;
          item.angle = Math.random() * Math.PI * 2;
          item.orbGroup.visible = true;
          item.orbGroup.scale.setScalar(1);
        } else {
          continue;
        }
      }
      item.angle += dt * item.speed;
      const radius = item.radius + Math.sin(this.time * 0.7 + item.phase) * 1.4;
      const nx = item.homeX + Math.cos(item.angle) * radius;
      const nz = item.homeZ + Math.sin(item.angle) * radius;
      if (this.validOrbSpot(nx, nz, item)) {
        item.x = nx;
        item.z = nz;
      } else {
        item.angle += Math.PI * 0.65;
      }
      const ground = this.world.getGround(item.x, item.z, item.homeGround);
      item.groundY = ground;
      item.orbGroup.position.x = item.x - item.group.position.x;
      item.orbGroup.position.z = item.z - item.group.position.z;
      item.orbGroup.position.y = ground - item.group.position.y + 1.55 + Math.sin(this.time * 2.2 + item.phase) * 0.1;
      item.orbGroup.rotation.y += dt * 1.15;
      item.ring.rotation.z += dt * 1.7;
      item.orbGroup.scale.setScalar(0.92 + Math.sin(this.time * 3 + item.phase) * 0.08);
      const p = this._playerPosition;
      if (p) {
        const d = Math.hypot(item.x - p.x, item.z - p.z);
        if (d < best) {
          best = d;
          this.near = item;
        }
      }
    }
  }

  validOrbSpot(x, z, item) {
    const ground = this.world.getGround(x, z, item.homeGround);
    if (ground < SEA_LEVEL + 0.4) return false;
    const colliders = this.world.getCollidersNear({ x, z }, 2.4);
    for (const c of colliders) {
      if (x > c.min.x - 1.0 && x < c.max.x + 1.0
        && z > c.min.z - 1.0 && z < c.max.z + 1.0
        && ground + 2.2 > c.min.y && ground < c.max.y + 0.25) return false;
    }
    return true;
  }

  nearestFor(x, z, radius = 3.0) {
    let best = null;
    let bestD = radius;
    for (const item of this.orbs) {
      if (!item.active) continue;
      const d = Math.hypot(item.x - x, item.z - z);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  collectNear(x, z, collector = null, radius = 1.3) {
    const orb = this.nearestFor(x, z, radius);
    if (!orb) return null;
    this.rescue(orb, collector);
    return orb;
  }

  prompt() {
    return '';
  }

  rescue(orb, collector) {
    if (!orb || !orb.active) return false;
    orb.active = false;
    orb.orbGroup.visible = false;
    orb.respawnAt = performance.now() + ORB_RESPAWN * 1000;
    this.near = null;
    this.onRescue(orb, collector);
    return true;
  }

  setPlayerPosition(pos) {
    this._playerPosition = pos;
  }

  dispose() {
    for (const item of this.orbs) {
      this.scene.remove(item.group);
      item.group.traverse(child => {
        if (child.geometry) child.geometry.dispose();
      });
    }
    this.orbs = [];
    this.stemMat.dispose();
    this.petalMat.dispose();
    this.orbMat.dispose();
    this.ringMat.dispose();
  }
}
