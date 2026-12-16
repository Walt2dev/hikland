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

function makeDoorPlaqueTexture(familyName, note) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#241810';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(familyName || 'Familia').slice(0, 22), 128, 44);
  ctx.fillStyle = '#f3e7d0';
  ctx.font = '14px system-ui, sans-serif';
  const cleanNote = String(note || 'La casa recuerda tu paso.').slice(0, 56);
  const mid = Math.ceil(cleanNote.length / 2);
  const cut = cleanNote.indexOf(' ', mid - 6);
  if (cut > 0 && cut < cleanNote.length - 4) {
    ctx.fillText(cleanNote.slice(0, cut), 128, 76);
    ctx.fillText(cleanNote.slice(cut + 1), 128, 98);
  } else {
    ctx.fillText(cleanNote, 128, 86);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class HouseAuraSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.world = options.world || null;
    this.terrain = options.terrain || null;
    this.realEstate = options.realEstate || null;
    this.soul = options.soul || null;
    this.auras = new Map();
    this.chunks = new Map();
    this.echoMarks = new Map();
    this.exteriorPhotos = new Map();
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
    this.syncSoulWorldMarks();
  }

  _resolveHouseCoords(houseId, fallbackX, fallbackZ) {
    if (Number.isFinite(fallbackX) && Number.isFinite(fallbackZ)) return { x: fallbackX, z: fallbackZ };
    const aura = this.auras.get(houseId);
    if (aura && Number.isFinite(aura.x) && Number.isFinite(aura.z)) return { x: aura.x, z: aura.z };
    const h = this.realEstate ? this.realEstate.getHouse(houseId) : null;
    if (h && Number.isFinite(h.x) && Number.isFinite(h.z)) return { x: h.x, z: h.z };
    return null;
  }

  // Huellas físicas visibles en el mundo:
  // 1) Faroles encendidos + placa con nombre y nota vecinal por cada eco diferido resuelto
  // 2) Ventana-marco exterior con la fotografía REAL colgada por el jugador
  syncSoulWorldMarks() {
    if (!this.soul || !this.scene) return;
    const marks = this.soul.getAllWorldMarks ? this.soul.getAllWorldMarks() : {};
    for (const [houseId, mk] of Object.entries(marks)) {
      if (this.echoMarks.has(houseId)) continue;
      const pos = this._resolveHouseCoords(houseId, mk.x, mk.z);
      if (!pos) continue;
      const gy = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(pos.x, pos.z) : 0;
      const g = new THREE.Group();
      g.name = 'soul_echo_mark_' + houseId;
      g.position.set(pos.x, gy, pos.z + 5.1);

      const postMat = new THREE.MeshLambertMaterial({ color: 0x3b2a1c });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd97d });
      for (const sx of [-1.45, 1.45]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.35, 6), postMat);
        post.position.set(sx, 1.18, 0);
        g.add(post);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), glowMat);
        lantern.position.set(sx, 2.42, 0);
        g.add(lantern);
      }
      // Guirnalda luminosa entre los dos faroles
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const bx = -1.2 + t * 2.4;
        const by = 2.32 - Math.sin(t * Math.PI) * 0.24;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 6, 6),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd166 : 0xff8fab })
        );
        bulb.position.set(bx, by, 0);
        g.add(bulb);
      }
      // Placa de madera con nombre de la familia y nota vecinal
      const plaqueTex = makeDoorPlaqueTexture(mk.familyName, mk.note);
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.88, 0.08),
        new THREE.MeshBasicMaterial({ map: plaqueTex, color: plaqueTex ? 0xffffff : 0xffd166 })
      );
      plaque.position.set(0, 1.42, 0.05);
      g.add(plaque);

      const lamp = new THREE.PointLight(0xffcf70, 1.1, 10, 1.8);
      lamp.position.set(0, 2.45, 0.4);
      g.add(lamp);

      this.scene.add(g);
      this.echoMarks.set(houseId, g);
    }

    const photos = this.soul.getAllHousePhotos ? this.soul.getAllHousePhotos() : {};
    for (const [houseId, photoObj] of Object.entries(photos)) {
      if (!photoObj || !photoObj.dataUrl) continue;
      const existing = this.exteriorPhotos.get(houseId);
      if (existing && existing.userData.savedAt === photoObj.savedAt) continue;
      if (existing) {
        this.scene.remove(existing);
        this.exteriorPhotos.delete(houseId);
      }
      const pos = this._resolveHouseCoords(houseId, photoObj.x, photoObj.z);
      if (!pos) continue;
      const gy = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(pos.x, pos.z) : 0;

      const g = new THREE.Group();
      g.name = 'soul_exterior_photo_' + houseId;
      g.userData.savedAt = photoObj.savedAt || Date.now();
      g.position.set(pos.x + 2.4, gy + 1.95, pos.z + 4.85);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 1.28, 0.12),
        new THREE.MeshLambertMaterial({ color: 0x5c3e26, emissive: 0x2b1b0e, emissiveIntensity: 0.4 })
      );
      g.add(frame);

      const photoMat = new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide });
      const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.08), photoMat);
      frontPlane.position.z = 0.075;
      g.add(frontPlane);

      const glowRim = new THREE.Mesh(
        new THREE.PlaneGeometry(1.76, 1.36),
        new THREE.MeshBasicMaterial({ color: 0xffe4a3, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
      );
      glowRim.position.z = 0.065;
      g.add(glowRim);

      if (typeof Image !== 'undefined') {
        const img = new Image();
        img.onload = () => {
          const tex = new THREE.Texture(img);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          photoMat.map = tex;
          photoMat.color.setHex(0xffffff);
          photoMat.needsUpdate = true;
        };
        img.src = photoObj.dataUrl;
      }

      this.scene.add(g);
      this.exteriorPhotos.set(houseId, g);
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
    for (const g of this.echoMarks.values()) {
      this.scene.remove(g);
      g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    }
    this.echoMarks.clear();
    for (const g of this.exteriorPhotos.values()) {
      this.scene.remove(g);
      g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    }
    this.exteriorPhotos.clear();
    this.geometry.dispose();
    if (this.texture) this.texture.dispose();
    this.redMaterial.dispose();
    this.greenMaterial.dispose();
    this.purpleMaterial.dispose();
  }
}
