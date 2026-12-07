// houseAura.js - Aura neón roja para casas embrujadas y verde-azul para despejadas.
import * as THREE from 'three';

function houseKey(feature) {
  return Math.round(feature.x * 10) / 10 + ',' + Math.round(feature.z * 10) / 10;
}

function makeAuraTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  glow.addColorStop(0, 'rgba(255,255,255,0.18)');
  glow.addColorStop(0.58, 'rgba(255,255,255,0.06)');
  glow.addColorStop(0.82, 'rgba(255,255,255,0.02)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 10;
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class HouseAuraSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.world = options.world || null;
    this.terrain = options.terrain || null;
    this.realEstate = options.realEstate || null;
    this.auras = new Map();
    this.chunks = new Map();
    this.geometry = new THREE.PlaneGeometry(1, 1);
    this.texture = makeAuraTexture();
    this.redMaterial = new THREE.MeshBasicMaterial({
      color: 0xff2455,
      map: this.texture,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    });
    this.greenMaterial = new THREE.MeshBasicMaterial({
      color: 0x2fffd0,
      map: this.texture,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    });
    this.pulse = 0;
  }

  registerChunk(chunk) {
    if (!chunk || !chunk.key || this.chunks.has(chunk.key)) return;
    const features = chunk.mapFeatures || chunk.features || [];
    const list = [];
    for (const feature of features) {
      if (!feature || (feature.kind !== 'building' && feature.kind !== 'cabin')) continue;
      const key = houseKey(feature);
      if (this.auras.has(key)) continue;
      const aura = this.createAura(feature, key);
      if (!aura) continue;
      aura.chunkKey = chunk.key;
      this.auras.set(key, aura);
      list.push(aura);
    }
    this.chunks.set(chunk.key, list);
  }

  unregisterChunk(chunkKey) {
    const list = this.chunks.get(chunkKey);
    if (!list) return;
    for (const aura of list) {
      this.scene.remove(aura.mesh);
      this.auras.delete(aura.key);
    }
    this.chunks.delete(chunkKey);
  }

  isDeathValley(x, z) {
    if (!this.terrain || typeof this.terrain.regionAt !== 'function') return false;
    const region = this.terrain.regionAt(x, z);
    return !!(region && (region.id === 'muerte' || region.biome === 'wasteland'));
  }

  createAura(feature, key) {
    let y = 0;
    try {
      y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(feature.x, feature.z) : 0;
    } catch (e) {
      y = 0;
    }
    const size = (Math.max(feature.w || 6, feature.d || 6) / 2 + 3.4) * 2;
    const inValley = this.isDeathValley(feature.x, feature.z);
    const material = this.materialFor(key, inValley);
    const mesh = new THREE.Mesh(this.geometry, material || this.greenMaterial);
    mesh.visible = !!material;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(feature.x, y + 0.14, feature.z);
    mesh.scale.set(size, size, 1);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    return { key, mesh, size, inValley };
  }

  materialFor(key, inValley) {
    const cleared = !!(this.realEstate && this.realEstate.getHouse(key));
    if (cleared) return this.greenMaterial;
    return inValley ? this.redMaterial : null;
  }

  refresh() {
    for (const aura of this.auras.values()) {
      const material = this.materialFor(aura.key, aura.inValley);
      aura.mesh.visible = !!material;
      if (material) aura.mesh.material = material;
    }
  }

  update(dt) {
    this.pulse += dt;
    this.greenMaterial.opacity = 0.82 + Math.sin(this.pulse * 2.3 + 0.8) * 0.16;
    this.redMaterial.opacity = 0.68 + Math.sin(this.pulse * 2.1 + 0.4) * 0.2;
  }

  dispose() {
    for (const aura of this.auras.values()) this.scene.remove(aura.mesh);
    this.auras.clear();
    this.chunks.clear();
    this.geometry.dispose();
    if (this.texture) this.texture.dispose();
    this.redMaterial.dispose();
    this.greenMaterial.dispose();
  }
}
