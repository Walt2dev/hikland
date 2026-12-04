import * as THREE from 'three';

export class RallyCoinSystem {
  constructor(scene, track, opts = {}) {
    this.scene = scene;
    this.track = track;
    const cfg = track.config.coins || {};
    this.lines = Math.max(3, Number(cfg.lines) || 10);
    this.perLine = Math.max(3, Number(cfg.perLine) || 6);
    this.spacing = Math.max(1.6, Number(cfg.spacing) || 2.2);
    this.respawnSeconds = Math.max(2, Number(cfg.respawn) || 5);
    this.time = 0;
    const samples = track.samples;
    const n = samples.length;
    const defs = [];
    for (let k = 0; k < this.lines; k++) {
      const s = samples[Math.floor((k + 0.5) * n / this.lines) % n];
      for (let j = 0; j < this.perLine; j++) {
        const d = (j - (this.perLine - 1) / 2) * this.spacing;
        defs.push({
          baseX: s.x + s.tx * d,
          x: s.x + s.tx * d,
          z: s.z + s.tz * d,
          baseZ: s.z + s.tz * d,
          y: s.y + 0.85,
          yaw: Math.atan2(s.tx, s.tz),
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    this.defs = defs;
    this.count = defs.length;
    this.active = new Uint8Array(this.count).fill(1);
    this.respawnAt = new Float64Array(this.count);
    const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 14);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffd75e,
      emissive: 0x9a6a12,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.25
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.count);
    this.mesh.castShadow = true;
    this.mesh.name = 'rally_coins';
    scene.add(this.mesh);
    this.matrix = new THREE.Matrix4();
    this.quat = new THREE.Quaternion();
    this.euler = new THREE.Euler();
    this.pos = new THREE.Vector3();
    this.scale = new THREE.Vector3(1, 1, 1);
    this.refreshMatrices();
  }

  update(dt, players) {
    this.time += dt;
    const now = performance.now();
    for (let i = 0; i < this.count; i++) {
      if (!this.active[i] && now >= this.respawnAt[i]) this.active[i] = 1;
    }
    for (const player of players) {
      if (!player || !player.car || player.finished || player.recovery) continue;
      const car = player.car;
      const magnet = (player.magnetTime || 0) > 0;
      const pullR2 = 121;
      const collectR2 = 1.44;
      for (let i = 0; i < this.count; i++) {
        if (!this.active[i]) continue;
        const d = this.defs[i];
        const dx = d.x - car.x;
        const dz = d.z - car.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < collectR2) {
          this.active[i] = 0;
          this.respawnAt[i] = now + this.respawnSeconds * 1000;
          player.coins = (player.coins || 0) + 1;
          continue;
        }
        if (magnet && d2 < pullR2) {
          const dist = Math.sqrt(d2) || 1;
          d.x -= (dx / dist) * 9 * dt;
          d.z -= (dz / dist) * 9 * dt;
        } else {
          const hx = d.baseX - d.x;
          const hz = d.baseZ - d.z;
          const hd = Math.hypot(hx, hz);
          if (hd > 0.02) {
            const step = Math.min(hd, 3 * dt);
            d.x += (hx / hd) * step;
            d.z += (hz / hd) * step;
          }
        }
      }
    }
    this.refreshMatrices();
  }

  refreshMatrices() {
    for (let i = 0; i < this.count; i++) {
      if (!this.active[i]) {
        this.matrix.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, this.matrix);
        continue;
      }
      const d = this.defs[i];
      this.pos.set(d.x, d.y + Math.sin(this.time * 2.2 + d.phase) * 0.15, d.z);
      this.euler.set(0, d.yaw, this.time * 2.6 + d.phase, 'YXZ');
      this.quat.setFromEuler(this.euler);
      this.matrix.compose(this.pos, this.quat, this.scale);
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    if (!this.mesh) return;
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh = null;
  }
}
