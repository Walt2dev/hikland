// playerRoads.js - Caminos construidos por el jugador, conexion de casas y venta.
import * as THREE from 'three';
import { roadClass } from './roadClasses.js';
import { createRoadOverlay } from './roadNetwork.js?v=20261216roadfix';

export const ROAD_BUILD_COST = { dirt: 2, local: 3, collector: 4, arterial: 8 };
export const HOUSE_SALE_PRICE = 150;
const CONNECT_RADIUS = 6;

function pointSegmentDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-8) return Math.hypot(px - ax, pz - az);
  let t = ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function houseKey(h) {
  return Math.round(h.x * 10) / 10 + ',' + Math.round(h.z * 10) / 10;
}

export class PlayerRoads {
  constructor(options = {}) {
    this.scene = options.scene;
    this.terrain = options.terrain;
    this.world = options.world;
    this.seed = options.seed || 'hikland';
    this.storageKey = 'hikland_player_roads_v1_' + this.seed;
    this.segments = [];
    this.soldHouses = new Set();
    this.connectedHouses = new Set();
    this.loadedHouses = new Map();
    this.overlay = null;
    this.markerGroup = new THREE.Group();
    this.markerGroup.name = 'player_road_markers';
    this.markerSprites = [];
    this.markerTime = 0;
    this.badgeTextures = {};
    this.badgeMats = {};
    if (this.scene) this.scene.add(this.markerGroup);
    this.load();
    this.rebuild();
  }

  badgeTexture(kind) {
    if (typeof document === 'undefined') return null;
    if (this.badgeTextures[kind]) return this.badgeTextures[kind];
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fillStyle = kind === 'sold' ? 'rgba(20, 92, 58, .94)' : 'rgba(105, 69, 14, .92)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = kind === 'sold' ? '#7dffae' : '#ffb84a';
    ctx.stroke();
    if (kind === 'sold') {
      ctx.strokeStyle = '#eafff3';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(36, 66);
      ctx.lineTo(56, 86);
      ctx.lineTo(94, 42);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffe7b0';
      ctx.beginPath();
      ctx.moveTo(64, 34);
      ctx.lineTo(92, 58);
      ctx.lineTo(84, 58);
      ctx.lineTo(84, 90);
      ctx.lineTo(70, 90);
      ctx.lineTo(70, 72);
      ctx.lineTo(58, 72);
      ctx.lineTo(58, 90);
      ctx.lineTo(44, 90);
      ctx.lineTo(44, 58);
      ctx.lineTo(36, 58);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.badgeTextures[kind] = tex;
    return tex;
  }

  badgeMaterial(kind) {
    if (this.badgeMats[kind]) return this.badgeMats[kind];
    const map = this.badgeTexture(kind);
    if (!map) return null;
    this.badgeMats[kind] = new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      sizeAttenuation: true
    });
    return this.badgeMats[kind];
  }

  load() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        this.segments = Array.isArray(raw.segments) ? raw.segments.filter(s => s && s.cls && Number.isFinite(s.x1) && Number.isFinite(s.z1) && Number.isFinite(s.x2) && Number.isFinite(s.z2)) : [];
        this.soldHouses = new Set(Array.isArray(raw.soldHouses) ? raw.soldHouses : []);
        this.connectedHouses = new Set(Array.isArray(raw.connectedHouses) ? raw.connectedHouses : []);
      }
    } catch (e) { /* noop */ }
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.serialize()));
    } catch (e) { /* noop */ }
  }

  serialize() {
    return {
      segments: this.segments.map(s => ({ id: s.id, cls: s.cls, x1: s.x1, z1: s.z1, x2: s.x2, z2: s.z2 })),
      soldHouses: [...this.soldHouses],
      connectedHouses: [...this.connectedHouses]
    };
  }

  loadSnapshot(data) {
    if (!data || typeof data !== 'object') return;
    this.segments = Array.isArray(data.segments)
      ? data.segments.filter(s => s && s.cls && Number.isFinite(s.x1) && Number.isFinite(s.z1) && Number.isFinite(s.x2) && Number.isFinite(s.z2))
        .map(s => this.makeSegment(s.x1, s.z1, s.x2, s.z2, s.cls, s.id))
      : [];
    this.soldHouses = new Set(Array.isArray(data.soldHouses) ? data.soldHouses : []);
    this.connectedHouses = new Set(Array.isArray(data.connectedHouses) ? data.connectedHouses : []);
    this.save();
    this.rebuild();
    this.refreshConnections();
  }

  makeSegment(x1, z1, x2, z2, cls = 'dirt', id = null) {
    const def = roadClass(cls);
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    return {
      id: id || ('pr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)),
      cls: def.id,
      width: def.width,
      sidewalk: def.sidewalk,
      curb: def.curb,
      markings: def.markings,
      x1, z1, x2, z2,
      len,
      dirX: dx / len,
      dirZ: dz / len,
      nx: dz / len,
      nz: -dx / len
    };
  }

  addSegment(x1, z1, x2, z2, cls = 'dirt') {
    const seg = this.makeSegment(x1, z1, x2, z2, cls);
    this.segments.push(seg);
    this.save();
    this.rebuild();
    this.refreshConnections();
    return seg;
  }

  removeSegment(id) {
    const before = this.segments.length;
    this.segments = this.segments.filter(s => s.id !== id);
    if (this.segments.length === before) return false;
    this.save();
    this.rebuild();
    this.refreshConnections();
    return true;
  }

  rebuild() {
    if (this.overlay) {
      this.overlay.dispose();
      this.overlay = null;
    }
    if (!this.terrain || !this.segments.length) {
      if (this.overlay && this.overlay.group && this.overlay.group.parent) this.overlay.group.parent.remove(this.overlay.group);
      return;
    }
    this.overlay = createRoadOverlay(this.terrain, this.segments, { quality: 'media' });
    if (this.scene) this.scene.add(this.overlay.group);
  }

  houseList() {
    if (!this.world || typeof this.world.getMapFeatures !== 'function') return [];
    const features = this.world.getMapFeatures() || [];
    const out = [];
    const seen = new Set();
    for (const f of features) {
      if (!f || (f.kind !== 'cabin' && f.kind !== 'building')) continue;
      const key = houseKey(f);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ key, x: f.x, z: f.z, w: f.w || 6, d: f.d || 6, h: f.h || 4, kind: f.kind });
    }
    return out;
  }

  refreshConnections() {
    this.loadedHouses = new Map();
    for (const house of this.houseList()) this.loadedHouses.set(house.key, house);
    for (const house of this.loadedHouses.values()) {
      if (this.isHouseConnected(house)) this.connectedHouses.add(house.key);
    }
    this.save();
    this.updateMarkers();
    return this.getCounts();
  }

  isHouseConnected(house) {
    for (const seg of this.segments) {
      const def = roadClass(seg.cls);
      const radius = Math.max(CONNECT_RADIUS, def.width / 2 + 4);
      if (pointSegmentDistance(house.x, house.z, seg.x1, seg.z1, seg.x2, seg.z2) <= radius) return true;
    }
    return false;
  }

  updateMarkers() {
    if (!this.scene) return;
    this.markerSprites = [];
    while (this.markerGroup.children.length) {
      this.markerGroup.remove(this.markerGroup.children[0]);
    }
    for (const house of this.loadedHouses.values()) {
      const connected = this.connectedHouses.has(house.key);
      const sold = this.soldHouses.has(house.key);
      if (!connected && !sold) continue;
      const mat = this.badgeMaterial(sold ? 'sold' : 'connected');
      if (!mat) continue;
      const y = (this.terrain ? this.terrain.heightAt(house.x, house.z) : 0) + (house.h || 4) + 2.0;
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(house.x, y, house.z);
      sprite.scale.set(1.9, 1.9, 1);
      sprite.renderOrder = 12;
      sprite.userData.baseY = y;
      sprite.userData.phase = (house.x * 0.31 + house.z * 0.17) % (Math.PI * 2);
      this.markerGroup.add(sprite);
      this.markerSprites.push(sprite);
    }
  }

  update(dt = 0) {
    this.markerTime += dt;
    for (const sprite of this.markerSprites) {
      sprite.position.y = sprite.userData.baseY + Math.sin(this.markerTime * 2.2 + sprite.userData.phase) * 0.13;
    }
  }

  getCounts() {
    let connectedUnsold = 0;
    for (const key of this.connectedHouses) {
      if (!this.soldHouses.has(key)) connectedUnsold++;
    }
    return {
      segments: this.segments.length,
      connected: this.connectedHouses.size,
      connectedUnsold,
      sold: this.soldHouses.size
    };
  }

  sellConnectedHouses() {
    const pending = [];
    for (const key of this.connectedHouses) {
      if (!this.soldHouses.has(key)) pending.push(key);
    }
    if (!pending.length) return { count: 0, total: 0 };
    for (const key of pending) this.soldHouses.add(key);
    this.save();
    this.updateMarkers();
    return { count: pending.length, total: pending.length * HOUSE_SALE_PRICE };
  }

  getBuildCost(cls, distance) {
    const perMeter = ROAD_BUILD_COST[cls] || ROAD_BUILD_COST.dirt;
    return Math.max(1, Math.round(perMeter * Math.max(0, distance)));
  }

  dispose() {
    if (this.overlay) this.overlay.dispose();
    this.overlay = null;
    if (this.scene) {
      this.scene.remove(this.markerGroup);
    }
    this.markerSprites = [];
    for (const mat of Object.values(this.badgeMats)) mat.dispose();
    for (const tex of Object.values(this.badgeTextures)) tex.dispose();
    this.badgeMats = {};
    this.badgeTextures = {};
  }
}
