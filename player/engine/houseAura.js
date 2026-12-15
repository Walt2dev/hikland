// houseAura.js - Auras visuales de estado de cada casa:
//   - Rojo: casa embrujada (Valle de la Muerte)
//   - Verde: casa con mascota rescatada (lista para venderse)
//   - Morado: casa vendida con mascota adoptada y dueño
import * as THREE from 'three';

function houseKey(feature) {
  if (feature && feature.key) return String(feature.key);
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
  glow.addColorStop(0, 'rgba(255,255,255,0.20)');
  glow.addColorStop(0.58, 'rgba(255,255,255,0.08)');
  glow.addColorStop(0.82, 'rgba(255,255,255,0.03)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.35, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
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
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    });
    // Verde brillante: casa con mascota rescatada
    this.greenMaterial = new THREE.MeshBasicMaterial({
      color: 0x28f084,
      map: this.texture,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    });
    // Morado brillante: casa vendida con mascota adoptada y dueño
    this.purpleMaterial = new THREE.MeshBasicMaterial({
      color: 0xb05cff,
      map: this.texture,
      transparent: true,
      opacity: 0.92,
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
      if (!feature || (feature.kind !== 'building' && feature.kind !== 'cabin' && feature.kind !== 'house')) continue;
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
      if (aura.persistent) continue;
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

  _findRegisteredHouse(key, x, z) {
    if (!this.realEstate) return null;
    const direct = this.realEstate.getHouse(key);
    if (direct) return direct;
    if (Number.isFinite(x) && Number.isFinite(z) && this.realEstate.progress && this.realEstate.progress.houses) {
      for (const h of Object.values(this.realEstate.progress.houses)) {
        if (!h || !Number.isFinite(h.x) || !Number.isFinite(h.z)) continue;
        if (Math.hypot(h.x - x, h.z - z) < 3.5) return h;
      }
    }
    return null;
  }

  createAura(feature, key, persistent = false) {
    let y = 0;
    try {
      y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(feature.x, feature.z) : 0;
    } catch (e) {
      y = 0;
    }
    const size = (Math.max(feature.w || 7, feature.d || 7) / 2 + 3.6) * 2;
    const inValley = this.isDeathValley(feature.x, feature.z);
    const material = this.materialFor(key, inValley, feature.x, feature.z);
    const mesh = new THREE.Mesh(this.geometry, material || this.greenMaterial);
    mesh.visible = !!material;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(feature.x, y + 0.16, feature.z);
    mesh.scale.set(size, size, 1);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    return { key, mesh, size, inValley, x: feature.x, z: feature.z, persistent };
  }

  // Verde = casa con mascota ('available'); Morado = casa vendida con mascota y dueño ('sold'/'paid')
  materialFor(key, inValley, x, z) {
    const house = this._findRegisteredHouse(key, x, z);
    if (house) {
      if (house.status === 'sold' || house.status === 'paid') return this.purpleMaterial;
      return this.greenMaterial;
    }
    return inValley ? this.redMaterial : null;
  }

  // Asegura que toda casa registrada (lote de ciudad, edificio, casa rural) tenga su aura verde o morada visible
  syncRegisteredHouses() {
    if (!this.realEstate || !this.realEstate.progress || !this.realEstate.progress.houses) return;
    for (const h of Object.values(this.realEstate.progress.houses)) {
      if (!h || !h.id || !Number.isFinite(h.x) || !Number.isFinite(h.z)) continue;
      let existing = this.auras.get(h.id);
      if (!existing) {
        for (const a of this.auras.values()) {
          if (Math.hypot((a.x || 0) - h.x, (a.z || 0) - h.z) < 3.5) {
            existing = a;
            break;
          }
        }
      }
      if (!existing) {
        const aura = this.createAura({ x: h.x, z: h.z, w: h.w || 8, d: h.d || 8 }, h.id, true);
        if (aura) this.auras.set(h.id, aura);
      }
    }
  }

  refresh() {
    this.syncRegisteredHouses();
    for (const aura of this.auras.values()) {
      const material = this.materialFor(aura.key, aura.inValley, aura.x, aura.z);
      aura.mesh.visible = !!material;
      if (material) aura.mesh.material = material;
    }
  }

  update(dt) {
    this.pulse += dt;
    this.greenMaterial.opacity = 0.80 + Math.sin(this.pulse * 2.3 + 0.8) * 0.16;
    this.purpleMaterial.opacity = 0.84 + Math.sin(this.pulse * 2.6 + 1.4) * 0.14;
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
    this.purpleMaterial.dispose();
  }
}
