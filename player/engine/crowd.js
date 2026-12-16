// crowd.js - Transeúntes ambientales con rutinas simples (patrullaje por waypoints).
// Geometría low-poly compartida para mantener el rendimiento.

import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';
import { createNpcHumanoid, faceCategoryForRole } from './npcAppearance.js?v=20261224dixar3d';

const COLORS = ['#c9a07a', '#a97b5c', '#e0b48f', '#8d6a52', '#d8c3a5', '#b98d6f'];

export class AmbientCrowd {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.count = Math.max(4, Math.min(24, Number(opts.count) || 12));
    this.radius = Number(opts.radius) || 70;
    this.maxDist = Number(opts.maxDist) || 170;
    this.rng = opts.rng || Math.random;
    this.items = [];
    this.time = 0;


    const center = opts.center || { x: 0, z: 0 };
    let spawned = 0;
    for (let guard = 0; guard < this.count * 14 && spawned < this.count; guard++) {
      if (this.spawnAt(center)) spawned++;
    }
  }

  validPoint(x, z) {
    if (this.terrain.mapBounds) {
      const b = this.terrain.mapBounds;
      if (x < b.minX + 10 || x > b.maxX - 10 || z < b.minZ + 10 || z > b.maxZ - 10) return false;
    } else if (Math.hypot(x, z) > 690) {
      return false;
    }
    const h = this.terrain.heightAt(x, z);
    return h > SEA_LEVEL + 0.5;
  }

  pickNear(x, z, spread = 34) {
    for (let i = 0; i < 14; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = 6 + this.rng() * spread;
      const nx = x + Math.cos(a) * r;
      const nz = z + Math.sin(a) * r;
      if (!this.validPoint(nx, nz)) continue;
      if (Math.abs(this.terrain.heightAt(nx, nz) - this.terrain.heightAt(x, z)) > 2.6) continue;
      return { x: nx, z: nz };
    }
    return null;
  }

  spawnAt(center) {
    for (let i = 0; i < 18; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = 10 + this.rng() * this.radius;
      const x = center.x + Math.cos(a) * r;
      const z = center.z + Math.sin(a) * r;
      if (!this.validPoint(x, z)) continue;
      return this.makeCitizen(x, z);
    }
    return null;
  }

  makeCitizen(x, z) {
    const biome = this.terrain.isRegionWorld && this.terrain.regionAt ? ((this.terrain.regionAt(x, z) || {}).biome || '') : '';
    const zone = this.terrain.zoneAt ? this.terrain.zoneAt(x, z) : '';
    const category = faceCategoryForRole('ambient', biome, zone) || 'random';
    const role = category === 'city' ? 'ambient_city' : 'ambient_village';
    const color = COLORS[Math.floor(this.rng() * COLORS.length)];
    const api = createNpcHumanoid({ category, seed: 'crowd:' + x.toFixed(1) + ':' + z.toFixed(1) + ':' + this.items.length, role: 'ambient' });
    const group = api ? api.group : new THREE.Group();
    group.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    const y = this.terrain.heightAt(x, z);
    group.position.set(x, y, z);
    this.scene.add(group);
    const npc = {
      group,
      api,
      x,
      z,
      name: 'Vecino',
      role,
      isKey: false,
      storyId: null,
      loreId: null,
      speed: 1.1 + this.rng() * 0.9,
      target: null,
      wait: 0.5 + this.rng() * 2,
      phase: this.rng() * Math.PI * 2,
      yaw: this.rng() * Math.PI * 2
    };
    this.items.push(npc);
    return npc;
  }

  respawn(npc, center) {
    for (let i = 0; i < 16; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = 24 + this.rng() * this.radius;
      const x = center.x + Math.cos(a) * r;
      const z = center.z + Math.sin(a) * r;
      if (!this.validPoint(x, z)) continue;
      npc.x = x;
      npc.z = z;
      npc.target = null;
      npc.wait = 0.4;
      npc.group.position.set(x, this.terrain.heightAt(x, z), z);
      return;
    }
  }

  update(dt, center, talkingNpc = null) {
    if (!center) return;
    this.time += dt;
    for (const npc of this.items) {
      if (npc.hostile) continue; // los hostiles los maneja la IA de combate
      if (npc.talking || (talkingNpc && npc === talkingNpc)) {
        // Se detiene por completo al platicar y gira suavemente hacia el jugador
        const toPx = center.x - npc.x;
        const toPz = center.z - npc.z;
        if (toPx * toPx + toPz * toPz > 1e-4) {
          const faceYaw = Math.atan2(toPx, toPz);
          let diff = faceYaw - npc.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          npc.yaw += diff * Math.min(1, dt * 9);
          npc.group.rotation.y = npc.yaw;
        }
        if (npc.api) npc.api.update(dt, { state: 'idle', speed: 0 });
        continue;
      }
      const far = Math.hypot(npc.x - center.x, npc.z - center.z);
      if (far > this.maxDist) {
        this.respawn(npc, center);
        continue;
      }
      if (npc.wait > 0) {
        npc.wait -= dt;
        npc.group.rotation.y = npc.yaw + Math.sin(this.time * 0.8 + npc.phase) * 0.12;
        if (npc.api) npc.api.update(dt, { state: 'idle', speed: 0 });
        continue;
      }
      if (!npc.target) {
        npc.target = this.pickNear(npc.x, npc.z, 28);
        if (!npc.target) { npc.wait = 1.2; continue; }
      }
      const dx = npc.target.x - npc.x;
      const dz = npc.target.z - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.1) {
        npc.target = null;
        npc.wait = 1.2 + this.rng() * 3.2;
        continue;
      }
      const step = Math.min(dist, npc.speed * dt);
      const ux = dx / dist;
      const uz = dz / dist;
      npc.x += ux * step;
      npc.z += uz * step;
      const targetYaw = Math.atan2(ux, uz);
      let diff = targetYaw - npc.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.yaw += diff * Math.min(1, dt * 6);
      npc.group.rotation.y = npc.yaw;
      if (npc.api) npc.api.update(dt, { state: 'walk', speed: npc.speed });
      const y = this.terrain.heightAt(npc.x, npc.z);
      npc.group.position.set(npc.x, y, npc.z);
    }
  }

  dispose() {
    for (const npc of this.items) {
      this.scene.remove(npc.group);
      if (npc.api) npc.api.dispose();
    }
    this.items = [];
  }
}
