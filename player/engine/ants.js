import * as THREE from 'three';
import { SACRED_SITES, ANT_CONFIG } from './sacred.js';

const BODY_GEO = new THREE.SphereGeometry(0.42, 8, 6);
const HEAD_GEO = new THREE.SphereGeometry(0.3, 7, 5);
const LEG_GEO = new THREE.CylinderGeometry(0.035, 0.055, 0.75, 5);
const ANTENNA_GEO = new THREE.CylinderGeometry(0.018, 0.028, 0.55, 4);

export class AntSystem {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.isNight = opts.isNight || (() => false);
    this.onAttack = opts.onAttack || (() => {});
    this.ants = [];
    this.hitMeshes = [];
    this.time = 0;
    this.material = new THREE.MeshStandardMaterial({
      color: 0x4a2420,
      roughness: 0.78,
      metalness: 0.08,
      flatShading: true
    });
    this.accent = new THREE.MeshStandardMaterial({
      color: 0x8a3a2a,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true
    });
    this.hostileMat = new THREE.MeshStandardMaterial({
      color: 0x8a2418,
      emissive: 0x3a0804,
      emissiveIntensity: 0.5,
      roughness: 0.7,
      flatShading: true
    });
    this.spawnAll();
  }

  addPart(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  spawnAll() {
    SACRED_SITES.forEach((site, siteIndex) => {
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + siteIndex * 0.7;
        const x = site.x + Math.cos(angle) * (5 + i * 2.2);
        const z = site.z + Math.sin(angle) * (5 + i * 2.2);
        this.createAnt(x, z, site);
      }
    });
  }

  createAnt(x, z, site) {
    const group = new THREE.Group();
    group.name = 'giant_ant';
    const bodyMat = this.material.clone();
    const abdomen = this.addPart(group, BODY_GEO, bodyMat, 0, 0.62, -0.58);
    abdomen.scale.set(1.15, 0.9, 1.25);
    const thorax = this.addPart(group, BODY_GEO, bodyMat, 0, 0.58, 0.05);
    thorax.scale.set(0.85, 0.72, 0.9);
    const head = this.addPart(group, HEAD_GEO, this.accent, 0, 0.66, 0.62);
    head.scale.set(0.92, 0.85, 1);
    for (const side of [-1, 1]) {
      this.addPart(group, ANTENNA_GEO, this.accent, side * 0.16, 1.0, 0.86, side * 0.35, 0, side * 0.18);
      for (let i = 0; i < 3; i++) {
        const zz = 0.34 - i * 0.34;
        this.addPart(group, LEG_GEO, this.accent, side * 0.5, 0.34, zz, 0, 0, side * (0.72 + i * 0.08));
        this.addPart(group, LEG_GEO, this.accent, side * 0.58, 0.3, zz - 0.1, 0.18, 0, -side * (0.7 + i * 0.06));
      }
    }
    group.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const ground = this.world.getGround(x, z, 0);
    group.position.set(x, ground, z);
    group.rotation.y = Math.random() * Math.PI * 2;
    this.scene.add(group);
    const ant = {
      id: 'ant_' + Math.floor(Math.random() * 1e9),
      group,
      x,
      z,
      homeX: x,
      homeZ: z,
      site,
      hp: ANT_CONFIG.health,
      maxHp: ANT_CONFIG.health,
      alive: true,
      hostile: false,
      lastCombatAt: 0,
      attackCd: 0,
      fleeUntil: 0,
      fleeX: x,
      fleeZ: z,
      wanderX: x,
      wanderZ: z,
      wanderAt: 0,
      respawnAt: 0,
      bodyMat,
      phase: Math.random() * Math.PI * 2
    };
    group.traverse(child => {
      if (child.isMesh) {
        child.userData = { kind: 'ant', entity: ant };
        this.hitMeshes.push(child);
      }
    });
    this.ants.push(ant);
    return ant;
  }

  aliveAnts() {
    return this.ants.filter(ant => ant.alive);
  }

  getHitMeshes() {
    return this.hitMeshes;
  }

  damage(ant, amount) {
    if (!ant || !ant.alive) return 0;
    const applied = Math.min(ant.hp, Math.max(0, amount));
    ant.hp -= applied;
    const now = performance.now();
    if (this.isNight()) {
      ant.hostile = true;
      ant.lastCombatAt = now;
      ant.bodyMat.emissive.setHex(0x330000);
      ant.bodyMat.emissiveIntensity = 0.6;
      ant.bodyMat.color.setHex(0x8a2418);
    } else {
      ant.fleeUntil = now + 2400;
      ant.fleeX = ant.x;
      ant.fleeZ = ant.z;
    }
    if (ant.hp <= 0) {
      ant.alive = false;
      ant.group.visible = false;
      ant.hostile = false;
      ant.respawnAt = now + ANT_CONFIG.respawn * 1000;
    }
    return applied;
  }

  update(dt, targets = []) {
    this.time += dt;
    const now = performance.now();
    const night = !!this.isNight();

    for (const ant of this.ants) {
      if (!ant.alive) {
        if (ant.respawnAt && now >= ant.respawnAt) {
          ant.alive = true;
          ant.hp = ant.maxHp;
          ant.hostile = false;
          ant.group.visible = true;
          ant.x = ant.homeX;
          ant.z = ant.homeZ;
          ant.bodyMat.color.setHex(0x4a2420);
          ant.bodyMat.emissive.setHex(0x000000);
          ant.bodyMat.emissiveIntensity = 0;
        } else {
          continue;
        }
      }

      let target = null;
      let targetDist = Infinity;
      for (const t of targets) {
        if (!t || t.x === undefined || t.z === undefined || t.disabled) continue;
        const d = Math.hypot(t.x - ant.x, t.z - ant.z);
        if (d < targetDist) {
          targetDist = d;
          target = t;
        }
      }

      if (!night && ant.hostile) {
        ant.hostile = false;
        ant.bodyMat.color.setHex(0x4a2420);
        ant.bodyMat.emissive.setHex(0x000000);
        ant.bodyMat.emissiveIntensity = 0;
      }

      if (ant.hostile && night) {
        if (now - ant.lastCombatAt > ANT_CONFIG.calmAfter) {
          ant.hostile = false;
          ant.bodyMat.color.setHex(0x4a2420);
          ant.bodyMat.emissive.setHex(0x000000);
          ant.bodyMat.emissiveIntensity = 0;
        } else if (target && targetDist > ANT_CONFIG.range) {
          const dx = target.x - ant.x;
          const dz = target.z - ant.z;
          const dist = Math.max(0.001, targetDist);
          const step = ANT_CONFIG.chaseSpeed * dt;
          ant.x += (dx / dist) * step;
          ant.z += (dz / dist) * step;
          ant.group.lookAt(target.x, ant.group.position.y + 0.5, target.z);
        }
        ant.attackCd = Math.max(0, ant.attackCd - dt);
        if (target && targetDist <= ANT_CONFIG.range && ant.attackCd <= 0) {
          ant.attackCd = 1.15;
          ant.lastCombatAt = now;
          this.onAttack(ant, target, ANT_CONFIG.damage);
        }
      } else if (now < ant.fleeUntil) {
        const dx = ant.x - ant.fleeX;
        const dz = ant.z - ant.fleeZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01) {
          ant.x += (dx / dist) * ANT_CONFIG.speed * 1.8 * dt;
          ant.z += (dz / dist) * ANT_CONFIG.speed * 1.8 * dt;
        }
      } else {
        if (now >= ant.wanderAt) {
          ant.wanderAt = now + 1800 + Math.random() * 2400;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * ANT_CONFIG.wanderRadius;
          ant.wanderX = ant.homeX + Math.cos(a) * r;
          ant.wanderZ = ant.homeZ + Math.sin(a) * r;
        }
        const dx = ant.wanderX - ant.x;
        const dz = ant.wanderZ - ant.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.3) {
          const step = ANT_CONFIG.speed * dt;
          ant.x += (dx / dist) * step;
          ant.z += (dz / dist) * step;
          ant.group.lookAt(ant.x + dx, ant.group.position.y + 0.5, ant.z + dz);
        }
      }

      const ground = this.world.getGround(ant.x, ant.z, ant.group.position.y);
      ant.group.position.set(ant.x, ground, ant.z);
      ant.group.rotation.z = Math.sin(this.time * 6 + ant.phase) * 0.025;
    }
  }

  dispose() {
    for (const ant of this.ants) {
      this.scene.remove(ant.group);
      if (ant.bodyMat) ant.bodyMat.dispose();
    }
    this.ants = [];
    this.hitMeshes = [];
    this.material.dispose();
    this.accent.dispose();
    this.hostileMat.dispose();
  }
}
