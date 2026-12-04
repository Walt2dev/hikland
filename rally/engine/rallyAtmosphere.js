import * as THREE from 'three';

const KINDS = {
  dust: { count: 380, size: 0.55, color: 0xffe8c8, opacity: 0.42, additive: true, mode: 'drift' },
  snow: { count: 430, size: 0.5, color: 0xffffff, opacity: 0.78, additive: true, mode: 'fall' },
  leaves: { count: 210, size: 0.7, color: 0xe0a94f, opacity: 0.85, additive: false, mode: 'fall' },
  fireflies: { count: 170, size: 0.6, color: 0xb6ff5a, opacity: 0.9, additive: true, mode: 'wander' }
};

function softSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class RallyAtmosphere {
  constructor(scene, track, opts = {}) {
    this.scene = scene;
    this.track = track;
    const config = track.config && track.config.particles ? track.config.particles : {};
    const type = opts.type || config.type || (track.theme && track.theme.particles) || 'dust';
    const def = KINDS[type] || KINDS.dust;
    this.type = type;
    this.count = Math.max(60, Math.min(900, Number(config.count) || def.count));
    this.half = Math.max(40, Number(config.spread) || 70);
    this.rangeY = { min: def.mode === 'fall' ? 0.5 : 0.6, max: type === 'fireflies' ? 4.5 : type === 'snow' ? 26 : type === 'leaves' ? 17 : 13 };
    this.fallSpeed = type === 'snow' ? 2.8 : type === 'leaves' ? 1.0 : 0.35;
    this.time = 0;
    const positions = new Float32Array(this.count * 3);
    this.vel = new Float32Array(this.count * 3);
    this.baseY = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * this.half;
      positions[i * 3 + 1] = this.rangeY.min + Math.random() * (this.rangeY.max - this.rangeY.min);
      positions[i * 3 + 2] = (Math.random() * 2 - 1) * this.half;
      this.vel[i * 3] = (Math.random() * 2 - 1) * 1.2;
      this.vel[i * 3 + 1] = def.mode === 'fall' ? -this.fallSpeed * (0.5 + Math.random() * 0.9) : (Math.random() * 2 - 1) * 0.5;
      this.vel[i * 3 + 2] = (Math.random() * 2 - 1) * 1.2;
      this.baseY[i] = 0.6 + Math.random() * 3.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.texture = softSprite();
    const material = new THREE.PointsMaterial({
      size: def.size,
      map: this.texture,
      color: def.color,
      transparent: true,
      opacity: def.opacity,
      depthWrite: false,
      blending: def.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      sizeAttenuation: true
    });
    this.points = new THREE.Points(geo, material);
    this.points.frustumCulled = false;
    this.points.name = 'rally_atmosphere';
    this.scene.add(this.points);
  }

  update(dt, focusX, focusZ) {
    if (!this.points) return;
    this.time += dt;
    const pos = this.points.geometry.attributes.position;
    const array = pos.array;
    const terrain = this.track && this.track.terrain ? this.track.terrain : null;
    const fall = this.type === 'snow' || this.type === 'leaves';
    const firefly = this.type === 'fireflies';
    const half = this.half;
    for (let i = 0; i < this.count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;
      array[ix] += (this.vel[ix] + Math.sin(this.time * 0.7 + i * 1.3) * 0.35) * dt;
      array[iz] += (this.vel[iz] + Math.cos(this.time * 0.6 + i * 0.9) * 0.35) * dt;
      let px = array[ix] - focusX;
      if (px < -half) array[ix] += half * 2;
      else if (px > half) array[ix] -= half * 2;
      let pz = array[iz] - focusZ;
      if (pz < -half) array[iz] += half * 2;
      else if (pz > half) array[iz] -= half * 2;
      const groundY = terrain ? terrain.heightAt(array[ix], array[iz]) : 0;
      if (firefly) {
        array[iy] = groundY + this.baseY[i] + Math.sin(this.time * 1.1 + i * 0.6) * 1.1;
      } else if (fall) {
        array[iy] += this.vel[iy] * dt;
        if (array[iy] < groundY) array[iy] = groundY + (this.type === 'snow' ? 22 : 14) + ((i * 29) % 40) / 10;
      } else {
        array[iy] += this.vel[iy] * dt;
        if (array[iy] > groundY + 12) array[iy] = groundY + 0.6 + ((i * 37) % 80) / 10;
        if (array[iy] < groundY + 0.4) array[iy] = groundY + 0.6;
      }
    }
    pos.needsUpdate = true;
    if (firefly) this.points.material.opacity = 0.62 + Math.sin(this.time * 2.2) * 0.28;
  }

  dispose() {
    if (!this.points) return;
    this.scene.remove(this.points);
    this.points.geometry.dispose();
    this.points.material.dispose();
    if (this.texture) this.texture.dispose();
    this.points = null;
  }
}
