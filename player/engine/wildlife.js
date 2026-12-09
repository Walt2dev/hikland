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

export class WildlifeSystem {
  constructor(scene, terrain, opts = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.time = 0;
    this.flocks = [];
    this.maxFlocks = opts.maxFlocks || 3;
    this.maxLone = opts.maxLone || 2;
    this.nextFlock = Number.isFinite(opts.firstFlock) ? opts.firstFlock : 10 + Math.random() * 16;
    this.nextLone = Number.isFinite(opts.firstLone) ? opts.firstLone : 4 + Math.random() * 10;
    this.bodyGeo = new THREE.SphereGeometry(0.2, 6, 5);
    this.headGeo = new THREE.SphereGeometry(0.1, 6, 5);
    this.wingGeo = new THREE.BoxGeometry(0.9, 0.035, 0.3);
    this.tailGeo = new THREE.BoxGeometry(0.14, 0.025, 0.42);
    this.beakGeo = new THREE.ConeGeometry(0.045, 0.18, 4);
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x222a33, roughness: 0.86, flatShading: true });
    this.lightMat = new THREE.MeshStandardMaterial({ color: 0x8a96a0, roughness: 0.82, flatShading: true });
    this.beakMat = new THREE.MeshStandardMaterial({ color: 0xd8a33a, roughness: 0.7, flatShading: true });
  }

  createBird(scale = 1, light = false) {
    const mat = light ? this.lightMat : this.darkMat;
    const bird = new THREE.Group();
    const body = new THREE.Mesh(this.bodyGeo, mat);
    body.scale.set(0.55, 0.5, 1.35);
    bird.add(body);
    const head = new THREE.Mesh(this.headGeo, light ? this.lightMat : this.darkMat);
    head.position.set(0, 0.06, 0.28);
    bird.add(head);
    const beak = new THREE.Mesh(this.beakGeo, this.beakMat);
    beak.position.set(0, 0.045, 0.42);
    beak.rotation.x = Math.PI / 2;
    bird.add(beak);
    const tail = new THREE.Mesh(this.tailGeo, mat);
    tail.position.set(0, 0, -0.32);
    tail.rotation.x = 0.18;
    bird.add(tail);
    const leftWing = new THREE.Group();
    leftWing.position.set(-0.04, 0.035, 0);
    const leftFeather = new THREE.Mesh(this.wingGeo, mat);
    leftFeather.position.x = -0.43;
    leftWing.add(leftFeather);
    bird.add(leftWing);
    const rightWing = new THREE.Group();
    rightWing.position.set(0.04, 0.035, 0);
    const rightFeather = new THREE.Mesh(this.wingGeo, mat);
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
    const count = lone ? (Math.random() < 0.68 ? 1 : 2) : 5 + Math.floor(Math.random() * 4);
    const heading = Math.random() * Math.PI * 2;
    const dirX = Math.sin(heading);
    const dirZ = Math.cos(heading);
    const lateral = (Math.random() * 2 - 1) * 55;
    const distance = 95 + Math.random() * 75;
    const sx = focus.x - dirX * distance + Math.cos(heading) * lateral;
    const sz = focus.z - dirZ * distance - Math.sin(heading) * lateral;
    const ground = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(sx, sz) : 0;
    const baseY = Math.max(24, ground + 26 + Math.random() * 24);
    const group = new THREE.Group();
    group.name = lone ? 'bird_lone' : 'bird_flock';
    group.position.set(sx, baseY, sz);
    group.rotation.y = heading;
    const birds = [];
    for (let i = 0; i < count; i++) {
      const bird = this.createBird(lone ? 1.1 + Math.random() * 0.25 : 0.8 + Math.random() * 0.25, i % 3 === 0);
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
      speed: lone ? 7 + Math.random() * 4 : 9 + Math.random() * 5,
      life: lone ? 22 + Math.random() * 14 : 32 + Math.random() * 18,
      baseY,
      phase: Math.random() * Math.PI * 2
    };
    this.flocks.push(flock);
    return flock;
  }

  spawnFlock(focus) {
    return this.spawnBirds(focus, 'flock');
  }

  spawnLone(focus) {
    return this.spawnBirds(focus, 'lone');
  }

  removeFlock(flock) {
    if (!flock) return;
    if (flock.group && flock.group.parent) flock.group.parent.remove(flock.group);
    const index = this.flocks.indexOf(flock);
    if (index >= 0) this.flocks.splice(index, 1);
  }

  updateMobs(dt) {
    for (const mob of [...mobs]) {
      const group = mob.group;
      if (!group || !group.parent) {
        mobs.delete(mob);
        continue;
      }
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
          this.nextFlock = this.time + 28 + Math.random() * 30;
        } else {
          this.nextFlock = this.time + 3;
        }
      }
      if (this.time >= this.nextLone) {
        const count = this.flocks.filter((flock) => flock.kind === 'lone').length;
        if (count < this.maxLone) {
          this.spawnLone(focus);
          this.nextLone = this.time + 15 + Math.random() * 20;
        } else {
          this.nextLone = this.time + 3;
        }
      }
    }
    for (const flock of [...this.flocks]) {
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

  update(dt, focus) {
    this.time += dt;
    this.updateMobs(dt);
    this.updateBirds(dt, focus);
  }

  birdCount() {
    return this.flocks.reduce((sum, flock) => sum + flock.birds.length, 0);
  }

  mobCount() {
    return mobCount();
  }

  dispose() {
    for (const flock of [...this.flocks]) this.removeFlock(flock);
    this.flocks = [];
    this.bodyGeo.dispose();
    this.headGeo.dispose();
    this.wingGeo.dispose();
    this.tailGeo.dispose();
    this.beakGeo.dispose();
    this.darkMat.dispose();
    this.lightMat.dispose();
    this.beakMat.dispose();
  }
}
