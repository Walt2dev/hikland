import * as THREE from 'three';
import { clamp, SEA_LEVEL } from './terrain.js';

export class FootPlayer {
  constructor(scene, characterApi, x, z, yaw, world, terrain) {
    this.scene = scene;
    this.characterApi = characterApi;
    this.group = characterApi.group;
    this.x = x;
    this.z = z;
    this.yaw = yaw || 0;
    this.world = world;
    this.terrain = terrain;
    this.y = world.getGround(x, z, 0);
    this.velY = 0;
    this.onGround = true;
    this.radius = 0.45;
    this.motion = 'idle';
    this.motionSpeed = 0;
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.order = 'YXZ';
    this.group.rotation.y = this.yaw;
    this.scene.add(this.group);
  }

  setVisible(visible) {
    this.group.visible = !!visible;
  }

  teleport(x, z, yaw = this.yaw) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.y = this.world.getGround(x, z, this.y);
    this.velY = 0;
    this.onGround = true;
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.order = 'YXZ';
    this.group.rotation.y = this.yaw;
    this.group.rotation.x = 0;
    this.group.rotation.z = 0;
  }

  update(dt, input, camYaw) {
    const forward = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
    const right = new THREE.Vector3(-Math.cos(camYaw), 0, Math.sin(camYaw));
    const f = input.forward || 0;
    const r = input.right || 0;
    this.moveF = f;
    this.moveR = r;
    const move = new THREE.Vector3();
    move.addScaledVector(forward, f).addScaledVector(right, r);
    const moving = move.lengthSq() > 0.0001;
    if (moving) move.normalize();

    const sprint = !!input.sprint;
    const speedMul = Number.isFinite(input.speedMul) && input.speedMul > 0 ? input.speedMul : 1;
    const speed = (input.parachute ? 4.6 : (sprint ? 8.8 : 5.3)) * speedMul;
    const nx0 = this.x + move.x * speed * dt;
    const nz0 = this.z + move.z * speed * dt;
    let nx = nx0;
    let nz = nz0;

    if (moving) {
      const colliders = this.world.getCollidersNear({ x: nx, z: nz }, 3);
      for (const c of colliders) {
        if (c.max.y <= this.y + 0.12) continue;
        if (c.min.y >= this.y + 1.6) continue;
        const minX = c.min.x - this.radius;
        const maxX = c.max.x + this.radius;
        const minZ = c.min.z - this.radius;
        const maxZ = c.max.z + this.radius;
        if (nx > minX && nx < maxX && nz > minZ && nz < maxZ) {
          const penX = Math.min(nx - minX, maxX - nx);
          const penZ = Math.min(nz - minZ, maxZ - nz);
          if (penX < penZ) nx = (nx - minX < maxX - nx) ? minX : maxX;
          else nz = (nz - minZ < maxZ - nz) ? minZ : maxZ;
        }
      }
    }

    if (this.terrain && this.terrain.mapBounds) {
      const b = this.terrain.mapBounds;
      nx = clamp(nx, b.minX + 2, b.maxX - 2);
      nz = clamp(nz, b.minZ + 2, b.maxZ - 2);
    } else {
      const seaR = Math.hypot(nx, nz);
      if (seaR > 702) {
        nx = (nx / seaR) * 702;
        nz = (nz / seaR) * 702;
      }
    }
    if (this.world.bounds) {
      const hw = this.world.bounds.halfW - 1.2;
      const hd = this.world.bounds.halfD - 1.2;
      nx = clamp(nx, -hw, hw);
      nz = clamp(nz, -hd, hd);
    }

    const ground = this.world.getGround(nx, nz, this.y);
    if (this.onGround && ground - this.y > 1.35) {
      nx = this.x;
      nz = this.z;
    }
    if (ground < SEA_LEVEL - 0.35) {
      nx = this.x;
      nz = this.z;
    }

    this.x = nx;
    this.z = nz;
    const newGround = this.world.getGround(this.x, this.z, this.y);
    if (input.jump && this.onGround) {
      this.velY = 6.4 * (Number.isFinite(input.jumpMul) && input.jumpMul > 0 ? input.jumpMul : 1);
      this.onGround = false;
    }
    if (input.parachute) {
      this.velY = Math.max(this.velY - 4.2 * dt, -(input.parachuteFallSpeed || 2.4));
    } else {
      this.velY -= 19 * dt;
    }
    let ny = this.y + this.velY * dt;
    if (this.onGround && newGround - this.y <= 1.35) {
      ny = newGround;
      this.velY = 0;
    }
    if (ny <= newGround) {
      ny = newGround;
      this.velY = 0;
      this.onGround = true;
    } else if (ny > newGround + 0.05) {
      this.onGround = false;
    }
    this.y = ny;

    if (!this.onGround) this.motion = input.parachute ? 'fall' : (this.velY > 0 ? 'jump' : 'fall');
    else if (moving) this.motion = sprint ? 'run' : 'walk';
    else this.motion = 'idle';
    this.motionSpeed = moving ? speed : 0;

    if (moving) this.yaw = Math.atan2(move.x, move.z);
    this.group.position.set(this.x, this.y, this.z);
    let diff = this.yaw - this.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.group.rotation.y += diff * Math.min(1, dt * 12);

    let targetPitch = 0;
    let targetRoll = 0;
    if (this.onGround && !input.parachute) {
      const sampleH = (sx, sz) => (this.world.sampleHeight ? this.world.sampleHeight(sx, sz) : this.terrain.heightAt(sx, sz));
      const e = 0.35;
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const hF = sampleH(this.x + fx * e, this.z + fz * e);
      const hB = sampleH(this.x - fx * e, this.z - fz * e);
      const hR = sampleH(this.x + rx * e, this.z + rz * e);
      const hL = sampleH(this.x - rx * e, this.z - rz * e);
      targetPitch = clamp(Math.atan2(hB - hF, 2 * e), -0.35, 0.35);
      targetRoll = clamp(Math.atan2(hR - hL, 2 * e), -0.35, 0.35);
    }
    this.group.rotation.x += (targetPitch - this.group.rotation.x) * Math.min(1, dt * 8);
    this.group.rotation.z += (targetRoll - this.group.rotation.z) * Math.min(1, dt * 8);
    if (this.characterApi && this.characterApi.update) {
      this.characterApi.update(dt, {
        state: this.motion,
        speed: this.motionSpeed,
        aiming: false,
        fly: false
      });
    }
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    if (this.characterApi && this.characterApi.dispose) this.characterApi.dispose();
  }
}
