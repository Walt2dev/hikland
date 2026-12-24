// crowd.js - Transeúntes ambientales con vida urbana observable.
// Geometría y materiales low-poly compartidos para mantener alto rendimiento.

import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';
import { createNpcHumanoid, faceCategoryForRole } from './npcAppearance.js?v=20261224dixar3d';

const COLORS = ['#c9a07a', '#a97b5c', '#e0b48f', '#8d6a52', '#d8c3a5', '#b98d6f'];

// Rutinas cotidianas visibles sin necesidad de texto explicativo
const URBAN_ROUTINES = [
  { id: 'phone_walker',    label: 'Mirando el celular',   speed: [1.75, 2.25], wait: [1.4, 3.8], sway: 0.08, lean: 0.07, stopChance: 0.025 },
  { id: 'headphones',      label: 'Con audífonos',        speed: [1.25, 1.65], wait: [1.0, 2.6], sway: 0.14, lean: 0.00, stopChance: 0.010 },
  { id: 'coffee_commuter', label: 'Camino al trabajo',    speed: [1.60, 2.00], wait: [1.2, 2.8], sway: 0.06, lean: 0.03, stopChance: 0.016 },
  { id: 'window_shopper',  label: 'Viendo escaparates',   speed: [0.95, 1.30], wait: [3.2, 6.2], sway: 0.52, lean: 0.02, stopChance: 0.022 },
  { id: 'senior_cane',     label: 'Paseo tranquilo',      speed: [0.68, 0.92], wait: [2.8, 5.2], sway: 0.10, lean: 0.10, stopChance: 0.020 },
  { id: 'waiting_bus',     label: 'Esperando transporte', speed: [1.15, 1.45], wait: [4.5, 8.5], sway: 0.44, lean: 0.00, stopChance: 0.014 },
  { id: 'dog_walker',      label: 'Paseando a su perro',  speed: [1.05, 1.38], wait: [2.4, 5.0], sway: 0.22, lean: 0.02, stopChance: 0.024 }
];

let SHARED_PROPS = null;
function getSharedProps() {
  if (SHARED_PROPS) return SHARED_PROPS;
  SHARED_PROPS = {
    phoneGeo: new THREE.BoxGeometry(0.08, 0.14, 0.018),
    phoneMat: new THREE.MeshBasicMaterial({ color: 0x1a2636 }),
    phoneScreenGeo: new THREE.PlaneGeometry(0.064, 0.11),
    phoneScreenMat: new THREE.MeshBasicMaterial({ color: 0x7be0ff }),
    cupGeo: new THREE.CylinderGeometry(0.044, 0.034, 0.11, 7),
    cupMat: new THREE.MeshLambertMaterial({ color: 0xf2e7d5 }),
    lidGeo: new THREE.CylinderGeometry(0.048, 0.048, 0.022, 7),
    lidMat: new THREE.MeshLambertMaterial({ color: 0x3b2c26 }),
    bandGeo: new THREE.TorusGeometry(0.118, 0.012, 5, 12, Math.PI),
    cupEarGeo: new THREE.CylinderGeometry(0.036, 0.036, 0.024, 7),
    darkMat: new THREE.MeshLambertMaterial({ color: 0x262b34 }),
    caneGeo: new THREE.CylinderGeometry(0.014, 0.012, 0.86, 5),
    caneMat: new THREE.MeshLambertMaterial({ color: 0x6e472b }),
    dogBodyGeo: new THREE.BoxGeometry(0.24, 0.20, 0.44),
    dogHeadGeo: new THREE.BoxGeometry(0.17, 0.16, 0.18),
    dogEarGeo: new THREE.BoxGeometry(0.05, 0.09, 0.06),
    dogTailGeo: new THREE.BoxGeometry(0.04, 0.16, 0.04),
    dogMatA: new THREE.MeshLambertMaterial({ color: 0xc28a52 }),
    dogMatB: new THREE.MeshLambertMaterial({ color: 0x6e5239 }),
    leashGeo: new THREE.CylinderGeometry(0.008, 0.008, 1.0, 4),
    leashMat: new THREE.MeshBasicMaterial({ color: 0x443933 })
  };
  return SHARED_PROPS;
}

function attachRoutineProp(group, routineId, seedIdx) {
  const P = getSharedProps();
  const holder = new THREE.Group();
  holder.userData.sharedProp = true;
  let propRef = null;

  if (routineId === 'phone_walker') {
    const phone = new THREE.Mesh(P.phoneGeo, P.phoneMat);
    const scr = new THREE.Mesh(P.phoneScreenGeo, P.phoneScreenMat);
    scr.position.z = 0.010;
    phone.add(scr);
    phone.position.set(0.20, 1.08, 0.26);
    phone.rotation.x = -0.58;
    holder.add(phone);
    propRef = { type: 'phone', mesh: phone };
  } else if (routineId === 'coffee_commuter') {
    const cup = new THREE.Mesh(P.cupGeo, P.cupMat);
    const lid = new THREE.Mesh(P.lidGeo, P.lidMat);
    lid.position.y = 0.062;
    cup.add(lid);
    cup.position.set(0.28, 1.02, 0.20);
    holder.add(cup);
    propRef = { type: 'coffee', mesh: cup };
  } else if (routineId === 'headphones') {
    const band = new THREE.Mesh(P.bandGeo, P.darkMat);
    band.position.set(0, 1.62, 0.0);
    holder.add(band);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(P.cupEarGeo, P.darkMat);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(s * 0.125, 1.56, 0.0);
      holder.add(ear);
    }
    propRef = { type: 'headphones', mesh: holder };
  } else if (routineId === 'senior_cane') {
    const cane = new THREE.Mesh(P.caneGeo, P.caneMat);
    cane.position.set(0.30, 0.44, 0.12);
    holder.add(cane);
    propRef = { type: 'cane', mesh: cane };
  } else if (routineId === 'dog_walker') {
    const dog = new THREE.Group();
    const dMat = (seedIdx % 2 === 0) ? P.dogMatA : P.dogMatB;
    const body = new THREE.Mesh(P.dogBodyGeo, dMat);
    body.position.y = 0.24;
    const head = new THREE.Mesh(P.dogHeadGeo, dMat);
    head.position.set(0, 0.34, 0.25);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(P.dogEarGeo, dMat);
      ear.position.set(s * 0.075, 0.38, 0.22);
      dog.add(ear);
    }
    const tail = new THREE.Mesh(P.dogTailGeo, dMat);
    tail.position.set(0, 0.34, -0.22);
    tail.rotation.x = -0.35;
    dog.add(body, head, tail);
    dog.position.set(0.58, 0, 0.62);
    holder.add(dog);
    const leash = new THREE.Mesh(P.leashGeo, P.leashMat);
    leash.position.set(0.42, 0.56, 0.36);
    leash.rotation.set(0.68, 0, 0.34);
    holder.add(leash);
    propRef = { type: 'dog', mesh: dog, tail, head };
  }

  if (holder.children.length) group.add(holder);
  return propRef;
}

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
    const y = this.terrain.heightAt(x, z);
    group.position.set(x, y, z);

    const idx = this.items.length;
    const routine = URBAN_ROUTINES[idx % URBAN_ROUTINES.length];
    const propRef = attachRoutineProp(group, routine.id, idx);
    const speed = routine.speed[0] + this.rng() * (routine.speed[1] - routine.speed[0]);

    this.scene.add(group);
    const npc = {
      group,
      api,
      x,
      z,
      name: 'Vecino · ' + routine.label,
      role,
      routineId: routine.id,
      routine,
      propRef,
      toneColor: color,
      isKey: false,
      storyId: null,
      loreId: null,
      speed,
      target: null,
      wait: 0.4 + this.rng() * routine.wait[0],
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

  _animateProp(npc, walking) {
    const pr = npc.propRef;
    if (!pr) return;
    const ph = this.time * (walking ? 3.2 : 1.6) + npc.phase;
    if (pr.type === 'phone') {
      pr.mesh.position.y = 1.07 + Math.sin(ph) * (walking ? 0.025 : 0.012);
    } else if (pr.type === 'coffee') {
      const sip = !walking && Math.sin(this.time * 0.7 + npc.phase) > 0.65 ? 0.16 : 0;
      pr.mesh.position.y = 1.02 + sip + Math.sin(ph) * 0.014;
    } else if (pr.type === 'cane') {
      pr.mesh.rotation.x = walking ? Math.sin(ph) * 0.24 : 0.06;
    } else if (pr.type === 'dog') {
      pr.tail.rotation.z = Math.sin(this.time * 9.0 + npc.phase) * 0.35;
      // En pausa, el perro baja la cabeza para olfatear el suelo
      pr.head.position.y = walking ? 0.34 : 0.24 + Math.sin(this.time * 2.5 + npc.phase) * 0.03;
    }
  }

  update(dt, center, talkingNpc = null) {
    if (!center) return;
    this.time += dt;
    const items = this.items;
    for (let i = 0; i < items.length; i++) {
      const npc = items[i];
      if (npc.hostile) continue; // los hostiles los maneja la IA de combate
      if (npc.talking || (talkingNpc && npc === talkingNpc)) {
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
        this._animateProp(npc, false);
        if (npc.api) npc.api.update(dt, { state: 'idle', speed: 0, talking: true });
        continue;
      }

      const far = Math.hypot(npc.x - center.x, npc.z - center.z);
      if (far > this.maxDist) {
        this.respawn(npc, center);
        continue;
      }

      const r = npc.routine || URBAN_ROUTINES[0];
      if (npc.wait > 0) {
        npc.wait -= dt;
        const swayRate = npc.routineId === 'window_shopper' || npc.routineId === 'waiting_bus' ? 1.15 : 0.78;
        npc.group.rotation.y = npc.yaw + Math.sin(this.time * swayRate + npc.phase) * r.sway;
        this._animateProp(npc, false);
        if (npc.api) npc.api.update(dt, { state: 'idle', speed: 0 });
        continue;
      }

      if (!npc.target) {
        npc.target = this.pickNear(npc.x, npc.z, 28);
        if (!npc.target) { npc.wait = 1.2; continue; }
      }

      // Paradas espontáneas breves (contestar mensaje, descansar, mirar algo)
      if (this.rng() < r.stopChance * dt) {
        npc.wait = r.wait[0] + this.rng() * (r.wait[1] - r.wait[0]);
        continue;
      }

      const dx = npc.target.x - npc.x;
      const dz = npc.target.z - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.1) {
        npc.target = null;
        npc.wait = r.wait[0] + this.rng() * (r.wait[1] - r.wait[0]);
        continue;
      }

      let ux = dx / dist;
      let uz = dz / dist;

      // Evasión lateral suave entre desconocidos para no chocar
      let avoidX = 0;
      let avoidZ = 0;
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue;
        const other = items[j];
        const ox = npc.x - other.x;
        const oz = npc.z - other.z;
        const dSq = ox * ox + oz * oz;
        if (dSq > 0.01 && dSq < 4.84) {
          const d = Math.sqrt(dSq);
          const push = (2.2 - d) / 2.2;
          avoidX += (ox / d) * push * 0.65;
          avoidZ += (oz / d) * push * 0.65;
        }
      }
      if (avoidX !== 0 || avoidZ !== 0) {
        const nx = ux + avoidX;
        const nz = uz + avoidZ;
        const nLen = Math.hypot(nx, nz) || 1;
        ux = nx / nLen;
        uz = nz / nLen;
      }

      const step = Math.min(dist, npc.speed * dt);
      npc.x += ux * step;
      npc.z += uz * step;
      const targetYaw = Math.atan2(ux, uz);
      let diff = targetYaw - npc.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.yaw += diff * Math.min(1, dt * 6);
      npc.group.rotation.y = npc.yaw;
      npc.group.rotation.x = r.lean;
      this._animateProp(npc, true);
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
