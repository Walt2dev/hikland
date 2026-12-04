import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';

export class HiddenGrapple {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.pickupRadius = opts.pickupRadius || 2.0;
    this.active = true;
    this.time = 0;
    this.position = opts.position || this.findPosition();
    this.group = new THREE.Group();
    this.group.name = 'hidden_grapple';
    this.group.position.set(this.position.x, this.position.y + 1.15, this.position.z);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x8df4ff,
      emissive: 0x1a697a,
      emissiveIntensity: 1.0,
      metalness: 0.8,
      roughness: 0.2
    });
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 8), mat);
    spike.rotation.x = Math.PI / 2;
    spike.castShadow = true;
    this.group.add(spike);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 6, 18, Math.PI * 1.1), mat);
    hook.position.z = -0.34;
    hook.rotation.z = 0.2;
    this.group.add(hook);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.035, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.72, depthWrite: false })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.25;
    this.group.add(halo);
    this.halo = halo;
    this.spike = spike;
    this.scene.add(this.group);
  }

  validSpot(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (this.world.bounds) {
      const hw = this.world.bounds.halfW - 2;
      const hd = this.world.bounds.halfD - 2;
      if (x < -hw || x > hw || z < -hd || z > hd) return false;
    }
    if (this.terrain && this.terrain.mapBounds) {
      const b = this.terrain.mapBounds;
      if (x < b.minX + 3 || x > b.maxX - 3 || z < b.minZ + 3 || z > b.maxZ - 3) return false;
    }
    const ground = this.world.getGround(x, z, 0);
    if (ground < SEA_LEVEL + 0.8) return false;
    const colliders = this.world.getCollidersNear({ x, z }, 4);
    for (const c of colliders) {
      if (x > c.min.x - 1.2 && x < c.max.x + 1.2
        && z > c.min.z - 1.2 && z < c.max.z + 1.2
        && ground + 1.8 > c.min.y && ground < c.max.y + 0.3) return false;
    }
    return true;
  }

  findPosition() {
    const candidates = [];
    for (const cave of this.terrain.caves || []) {
      candidates.push({ x: cave.x, z: cave.z, score: Math.hypot(cave.x, cave.z) + 40 });
    }
    for (const landmark of this.terrain.landmarks || []) {
      candidates.push({ x: landmark.x, z: landmark.z, score: Math.hypot(landmark.x, landmark.z) });
    }
    for (const region of this.terrain.regions || []) {
      const c = region.center || region;
      if (Number.isFinite(c.x) && Number.isFinite(c.z)) {
        candidates.push({ x: c.x, z: c.z, score: Math.hypot(c.x, c.z) + 20 });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const offsets = [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [10, 7], [-10, -7], [14, 5], [-14, -5]];
    for (const candidate of candidates) {
      for (const [dx, dz] of offsets) {
        const x = candidate.x + dx;
        const z = candidate.z + dz;
        if (!this.validSpot(x, z)) continue;
        return { x, z, y: this.world.getGround(x, z, 0) };
      }
    }
    const fallbacks = [[0, -180], [150, -120], [-170, 90], [220, 40], [40, 220], [-80, -240]];
    for (const [x, z] of fallbacks) {
      if (this.validSpot(x, z)) return { x, z, y: this.world.getGround(x, z, 0) };
    }
    const x = 40, z = -120;
    return { x, z, y: this.world.getGround(x, z, 0) };
  }

  update(dt) {
    if (!this.active) return;
    this.time += dt;
    this.group.rotation.y += dt * 1.2;
    this.spike.rotation.x += dt * 0.5;
    this.halo.rotation.z += dt * 1.6;
    this.group.position.y = this.position.y + 1.15 + Math.sin(this.time * 2.1) * 0.12;
  }

  tryCollect(x, z, radius = this.pickupRadius) {
    if (!this.active) return false;
    if (Math.hypot(this.position.x - x, this.position.z - z) > radius) return false;
    this.active = false;
    this.group.visible = false;
    return true;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
