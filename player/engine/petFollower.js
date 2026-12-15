// petFollower.js - Mascotas rescatadas 3D ultraligeras que siguen físicamente al jugador
// hasta la propiedad donde las deja (aura verde) y también aparecen dentro de la casa.

import * as THREE from 'three';

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'pet');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const DOG_COATS = [0xc99254, 0x8a5b36, 0xded3be, 0x45352b, 0xb87440, 0x6f543e];
const CAT_COATS = [0xe09f56, 0x3b3d46, 0xe8e4dc, 0x8b7e72, 0xc77d48, 0x5c524b];
const BIRD_COATS = [0x4c9ad9, 0x57b86e, 0xe0aa3e, 0xd45b5b, 0x7c68c4];

export function classifyPetKind(pet) {
  const sp = String((pet && (pet.species || pet.latinName || pet.breed)) || '').toLowerCase();
  if (sp.includes('ave') || sp.includes('águila') || sp.includes('aguila') || sp.includes('búho') || sp.includes('halcón') || sp.includes('loro') || sp.includes('cuervo') || sp.includes('colibrí')) {
    return 'bird';
  }
  if (sp.includes('gato') || sp.includes('persa') || sp.includes('siamés') || sp.includes('maine') || sp.includes('bengalí') || sp.includes('sphynx') || sp.includes('angora')) {
    return 'cat';
  }
  return 'dog';
}

// Construye un modelo 3D simpático y ultraligero (~120 tris) de perro, gato o ave
export function buildSimplePetMesh(pet = {}) {
  const kind = classifyPetKind(pet);
  const seed = hashStr((pet.id || '') + ':' + (pet.breed || '') + ':' + (pet.species || ''));
  const coatList = kind === 'bird' ? BIRD_COATS : (kind === 'cat' ? CAT_COATS : DOG_COATS);
  const coat = coatList[seed % coatList.length];
  const belly = new THREE.Color(coat).lerp(new THREE.Color(0xf6efe6), 0.55).getHex();

  const matCoat = new THREE.MeshLambertMaterial({ color: coat });
  const matBelly = new THREE.MeshLambertMaterial({ color: belly });
  const matDark = new THREE.MeshLambertMaterial({ color: 0x161920 });
  const matCollar = new THREE.MeshLambertMaterial({ color: 0x34e878 });

  const g = new THREE.Group();
  g.name = 'pet_companion_' + kind;

  if (kind === 'bird') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), matCoat);
    body.scale.set(0.85, 0.95, 1.35);
    body.position.set(0, 0.72, 0);
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), matCoat);
    head.position.set(0, 0.88, 0.16);
    g.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 5), new THREE.MeshLambertMaterial({ color: 0xf4b942 }));
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.87, 0.28);
    g.add(beak);

    const wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.18), matBelly);
      w.position.set(s * 0.22, 0.76, -0.02);
      g.add(w);
      wings.push(w);
    }
    g.userData = { kind, wings, tail: null, head };
    return g;
  }

  const isCat = kind === 'cat';
  const bodyLen = isCat ? 0.48 : 0.62;
  const bodyH = isCat ? 0.22 : 0.28;
  const legH = isCat ? 0.20 : 0.28;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(isCat ? 0.22 : 0.28, bodyH, bodyLen), matCoat);
  torso.position.set(0, legH + bodyH * 0.5, 0);
  torso.castShadow = true;
  g.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(isCat ? 0.17 : 0.22, bodyH * 0.65, 0.12), matBelly);
  chest.position.set(0, legH + bodyH * 0.42, bodyLen * 0.46);
  g.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(isCat ? 0.10 : 0.125, 0.022, 5, 10), matCollar);
  collar.position.set(0, legH + bodyH * 0.85, bodyLen * 0.36);
  collar.rotation.x = Math.PI * 0.45;
  g.add(collar);

  const head = new THREE.Group();
  head.position.set(0, legH + bodyH * 0.96, bodyLen * 0.48);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.13 : 0.16, 8, 7), matCoat);
  skull.scale.set(1.0, 0.95, 1.05);
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(isCat ? 0.08 : 0.11, isCat ? 0.065 : 0.09, isCat ? 0.07 : 0.13), matBelly);
  snout.position.set(0, -0.03, isCat ? 0.11 : 0.15);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), matDark);
  nose.position.set(0, -0.015, isCat ? 0.15 : 0.22);
  head.add(nose);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), matDark);
    eye.position.set(s * 0.058, 0.028, 0.115);
    head.add(eye);
    const ear = isCat
      ? new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.10, 4), matCoat)
      : new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.06), matCoat);
    ear.position.set(s * (isCat ? 0.075 : 0.125), isCat ? 0.13 : 0.04, -0.01);
    if (!isCat) ear.rotation.z = s * 0.22;
    head.add(ear);
  }
  g.add(head);

  const legs = [];
  const lx = isCat ? 0.075 : 0.095;
  const lz = bodyLen * 0.34;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.065, legH, 0.065), matCoat);
      leg.position.set(sx * lx, legH * 0.5, sz * lz);
      g.add(leg);
      legs.push(leg);
    }
  }

  const tail = new THREE.Group();
  tail.position.set(0, legH + bodyH * 0.78, -bodyLen * 0.48);
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, isCat ? 0.32 : 0.26, 6), matCoat);
  tailMesh.position.set(0, isCat ? 0.14 : 0.10, -0.06);
  tailMesh.rotation.x = -0.55;
  tail.add(tailMesh);
  g.add(tail);

  g.userData = { kind, legs, tail, head };
  return g;
}

export class PetFollowerSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.terrain = options.terrain || null;
    this.getCarriedPets = options.getCarriedPets || (() => []);
    this.group = new THREE.Group();
    this.group.name = 'hikland_pet_followers';
    if (this.scene) this.scene.add(this.group);
    this.followers = new Map(); // petId -> { id, mesh, x, y, z, yaw, phase }
    this.clock = 0;
  }

  sync(playerPos) {
    const carried = (this.getCarriedPets() || []).slice(0, 3);
    const keep = new Set(carried.map((p) => p.id));

    for (const [id, f] of this.followers.entries()) {
      if (!keep.has(id)) {
        this.group.remove(f.mesh);
        f.mesh.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.followers.delete(id);
      }
    }

    const px = playerPos ? playerPos.x : 0;
    const pz = playerPos ? playerPos.z : 0;
    for (let i = 0; i < carried.length; i++) {
      const pet = carried[i];
      if (!pet || !pet.id || this.followers.has(pet.id)) continue;
      const mesh = buildSimplePetMesh(pet);
      const ang = (i + 1) * 1.1;
      const sx = px - Math.sin(ang) * 2.4;
      const sz = pz - Math.cos(ang) * 2.4;
      const sy = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(sx, sz) : (playerPos ? playerPos.y : 0);
      mesh.position.set(sx, sy, sz);
      this.group.add(mesh);
      this.followers.set(pet.id, { id: pet.id, mesh, x: sx, y: sy, z: sz, yaw: 0, phase: i * 1.9 });
    }
  }

  update(dt, playerPos, playerYaw = 0, visible = true) {
    const safeDt = Math.min(0.06, Math.max(0.001, dt || 0.016));
    this.clock += safeDt;
    this.sync(playerPos);
    this.group.visible = !!visible && this.followers.size > 0;
    if (!this.group.visible || !playerPos) return;

    let idx = 0;
    for (const f of this.followers.values()) {
      // Formación amigable detrás del jugador
      const backDist = 2.2 + idx * 1.15;
      const sideOffset = idx === 0 ? 0.65 : (idx === 1 ? -0.85 : 0.15);
      const tx = playerPos.x - Math.sin(playerYaw) * backDist + Math.cos(playerYaw) * sideOffset;
      const tz = playerPos.z - Math.cos(playerYaw) * backDist - Math.sin(playerYaw) * sideOffset;

      const dx = tx - f.x;
      const dz = tz - f.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 28) {
        // Teletransporte suave si el jugador se alejó mucho (vehículo/salto)
        f.x = tx;
        f.z = tz;
      } else if (dist > 0.35) {
        const speed = Math.min(11, Math.max(2.6, dist * 2.4));
        const step = Math.min(dist, speed * safeDt);
        f.x += (dx / dist) * step;
        f.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - f.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        f.yaw += diff * Math.min(1, safeDt * 8);
        f.phase += safeDt * speed * 3.1;
      }

      const groundY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(f.x, f.z) : playerPos.y;
      f.y = groundY;

      const ud = f.mesh.userData || {};
      const hop = dist > 0.45 ? Math.abs(Math.sin(f.phase)) * 0.09 : 0;
      f.mesh.position.set(f.x, f.y + hop + (ud.kind === 'bird' ? Math.sin(this.clock * 4 + idx) * 0.14 : 0), f.z);
      f.mesh.rotation.y = f.yaw;

      if (ud.tail) {
        ud.tail.rotation.z = Math.sin(this.clock * 8.5 + idx) * 0.42;
      }
      if (ud.wings) {
        const flap = Math.sin(this.clock * 12 + idx) * 0.55;
        ud.wings[0].rotation.z = flap;
        ud.wings[1].rotation.z = -flap;
      }
      if (ud.legs && ud.legs.length === 4) {
        const sw = dist > 0.45 ? Math.sin(f.phase) * 0.55 : 0;
        ud.legs[0].rotation.x = sw;
        ud.legs[1].rotation.x = -sw;
        ud.legs[2].rotation.x = -sw;
        ud.legs[3].rotation.x = sw;
      }
      idx++;
    }
  }

  dispose() {
    for (const f of this.followers.values()) {
      this.group.remove(f.mesh);
      f.mesh.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    this.followers.clear();
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
