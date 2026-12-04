// torchSystem.js - Compra, colocacion y luces de antorchas.
import * as THREE from 'three';

function makeFlameTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 38, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,220,1)');
  g.addColorStop(0.3, 'rgba(255,210,90,0.95)');
  g.addColorStop(0.65, 'rgba(255,120,30,0.45)');
  g.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(32, 34, 18, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TorchSystem {
  constructor(scene, world, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.seed = opts.seed || 'hikland';
    this.price = Math.max(0, Math.round(Number(opts.price) || 30));
    this.maxLights = Math.max(1, Math.min(8, opts.maxLights || 4));
    this.storageKey = 'hikland_torches_v1_' + this.seed;
    this.owned = 0;
    this.placed = [];
    this.lights = [];
    this.time = 0;
    this.quality = opts.quality || 'media';
    this.flameTex = makeFlameTexture();
    this.geoStick = new THREE.BoxGeometry(0.09, 1.05, 0.09);
    this.geoHead = new THREE.CylinderGeometry(0.11, 0.15, 0.22, 6);
    this.matStick = new THREE.MeshLambertMaterial({ color: 0x5a3d24 });
    this.matHead = new THREE.MeshLambertMaterial({ color: 0x2a2724 });
    const pool = this.maxLights;
    for (let i = 0; i < pool; i++) {
      const light = new THREE.PointLight(0xffc070, 0, 28, 1.3);
      light.visible = false;
      scene.add(light);
      this.lights.push(light);
    }
    this.load();
    this.restorePlaced();
  }

  load() {
    if (typeof localStorage === 'undefined') { this.savedPlaced = []; return; }
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        this.owned = Math.max(0, Math.round(Number(raw.owned) || 0));
        this.savedPlaced = Array.isArray(raw.placed) ? raw.placed : [];
      }
    } catch (e) { this.savedPlaced = []; }
    if (!this.savedPlaced) this.savedPlaced = [];
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        owned: this.owned,
        placed: this.placed.map((t) => ({ x: +t.x.toFixed(2), y: +t.y.toFixed(2), z: +t.z.toFixed(2) }))
      }));
    } catch (e) { /* noop */ }
  }

  restorePlaced() {
    for (const p of this.savedPlaced || []) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      this.spawn(p.x, p.z, Number.isFinite(p.y) ? p.y : null, false);
    }
    this.save();
  }

  add(count = 1) {
    this.owned = Math.max(0, this.owned + Math.round(Number(count) || 0));
    this.save();
    return this.owned;
  }

  get placedCount() { return this.placed.length; }

  groundAt(x, z) {
    if (this.world && typeof this.world.getGround === 'function') {
      return this.world.getGround(x, z, 9999);
    }
    if (this.world && this.world.terrain) return this.world.terrain.heightAt(x, z);
    return 0;
  }

  spawn(x, z, y, save = true) {
    const gy = Number.isFinite(y) ? y : this.groundAt(x, z);
    const group = new THREE.Group();
    group.position.set(x, gy, z);
    const stick = new THREE.Mesh(this.geoStick, this.matStick);
    stick.position.y = 0.52;
    stick.castShadow = false;
    group.add(stick);
    const head = new THREE.Mesh(this.geoHead, this.matHead);
    head.position.y = 1.12;
    group.add(head);
    const mat = new THREE.SpriteMaterial({
      map: this.flameTex, color: 0xffc46b, transparent: true, opacity: 0.95,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const flame = new THREE.Sprite(mat);
    flame.position.y = 1.32;
    flame.scale.setScalar(0.55);
    group.add(flame);
    this.scene.add(group);
    const torch = { id: 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), x, z, y: gy, group, flame, lit: true };
    this.placed.push(torch);
    if (save) this.save();
    return torch;
  }

  canPlace() { return this.owned > 0; }

  placeAt(x, z) {
    if (!this.canPlace()) return null;
    const gy = this.groundAt(x, z);
    this.owned -= 1;
    const t = this.spawn(x, z, gy, true);
    return t;
  }

  nearestTo(x, z, y = 0, radius = 2.6) {
    let best = null;
    let bestD = radius;
    for (const t of this.placed) {
      const d = Math.hypot(t.x - x, t.z - z);
      if (d < bestD && Math.abs(t.y - y) < 3) { best = t; bestD = d; }
    }
    return best;
  }

  remove(torch) {
    if (!torch) return false;
    const i = this.placed.indexOf(torch);
    if (i < 0) return false;
    this.scene.remove(torch.group);
    this.placed.splice(i, 1);
    this.owned += 1;
    this.save();
    return true;
  }

  update(dt, focus, darkness = 0) {
    this.time += dt;
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    const fy = focus ? focus.y : 0;
    const candles = this.placed
      .map((t) => ({ t, d: Math.hypot(t.x - fx, t.z - fz) + Math.abs(t.y - fy) * 0.4 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, this.maxLights);
    for (let i = 0; i < this.lights.length; i++) {
      const light = this.lights[i];
      const entry = candles[i];
      if (!entry || darkness < 0.02) {
        light.visible = false;
        light.intensity = 0;
        continue;
      }
      const t = entry.t;
      const flicker = 0.86 + Math.sin(this.time * 9 + t.x) * 0.08 + Math.sin(this.time * 17 + t.z) * 0.05;
      light.position.set(t.x, t.y + 1.35, t.z);
      light.visible = true;
      light.intensity = darkness * 18 * flicker;
      t.flame.scale.setScalar(0.5 + flicker * 0.12);
      t.flame.material.opacity = 0.65 + 0.3 * darkness;
    }
    for (const t of this.placed) {
      if (!candles.some((e) => e.t === t)) {
        t.flame.scale.setScalar(0.5 + Math.sin(this.time * 8 + t.z) * 0.05);
      }
    }
  }

  dispose() {
    for (const t of this.placed) this.scene.remove(t.group);
    this.placed = [];
    for (const l of this.lights) this.scene.remove(l);
    this.lights = [];
    for (const g of [this.geoStick, this.geoHead]) g.dispose();
    for (const m of [this.matStick, this.matHead]) m.dispose();
    if (this.flameTex) this.flameTex.dispose();
  }
}
