// sectorWorld.js - Adaptador de mapas .sector al runtime sandbox.

import * as THREE from 'three';
import { hashSeed } from './terrain.js';

function decodeFloat32Base64(b64) {
  const bin = atob(b64 || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Float32Array(bytes.buffer);
}

function colorForHeight(t, out) {
  const r = Math.round(70 + t * 120);
  const g = Math.round(105 + t * 80);
  const b = Math.round(70 + t * 60);
  out.setRGB(r / 255, g / 255, b / 255);
  return out;
}

export class SectorWorld {
  constructor(scene, sector, opts = {}) {
    this.scene = scene;
    this.sector = sector;
    this.width = sector.width || 128;
    this.depth = sector.depth || 128;
    this.resolution = sector.heightMap?.resolution || 129;
    this.heightScale = opts.heightScale || 1;
    this.isSector = true;
    this.group = new THREE.Group();
    this.group.name = 'sector_world';
    this.colliders = [];
    this.staticColliders = [];
    this.landmarks = [];
    this.mapFeatures = [];
    this.caveManager = {
      built: new Map(),
      colliders: [],
      groundAt: () => null
    };
    this.chunks = new Map();
    this.bounds = { halfW: this.width / 2, halfD: this.depth / 2 };
    this.seedHash = opts.seedHash || hashSeed('sector:' + this.width + 'x' + this.depth);

    this.heights = null;
    if (sector.heightMap?.data) {
      try { this.heights = decodeFloat32Base64(sector.heightMap.data); } catch (e) { this.heights = null; }
    }

    const terrain = this;
    this.terrain = {
      seedHash: this.seedHash,
      villages: [],
      caves: [],
      isSector: true,
      heightAt: (x, z) => terrain.heightAt(x, z),
      zoneAt: () => 'sector',
      villageNear: () => null,
      villageByIndex: () => null,
      caveByIndex: () => null
    };

    this.buildTerrain();
    this.buildObjects();
    this.scene.add(this.group);
    this.chunks.set('sector', { cx: 0, cz: 0, group: this.group, colliders: this.colliders, spawns: [], entities: [] });
  }

  heightAt(x, z) {
    return this.sampleHeight(x, z);
  }

  sampleHeight(x, z) {
    if (!this.heights) return 0;
    const res = this.resolution;
    if (res < 2) return (this.heights[0] || 0) * this.heightScale;
    const stepX = this.width / (res - 1);
    const stepZ = this.depth / (res - 1);
    let gx = (x + this.width / 2) / stepX;
    let gz = (z + this.depth / 2) / stepZ;
    gx = Math.max(0, Math.min(res - 1, gx));
    gz = Math.max(0, Math.min(res - 1, gz));
    const ix = Math.min(res - 2, Math.max(0, Math.floor(gx)));
    const iz = Math.min(res - 2, Math.max(0, Math.floor(gz)));
    const fx = Math.max(0, Math.min(1, gx - ix));
    const fz = Math.max(0, Math.min(1, gz - iz));
    const node = (cx, cz) => (this.heights[cz * res + cx] || 0) * this.heightScale;
    const hA = node(ix, iz);
    const hB = node(ix, iz + 1);
    const hC = node(ix + 1, iz + 1);
    const hD = node(ix + 1, iz);
    if (fx + fz <= 1) return hA + (hD - hA) * fx + (hB - hA) * fz;
    return hC + (hB - hC) * (1 - fx) + (hD - hC) * (1 - fz);
  }

  buildTerrain() {
    const res = this.resolution;
    const segments = Math.max(1, res - 1);
    const geo = new THREE.PlaneGeometry(this.width, this.depth, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const color = new THREE.Color();
    let min = Infinity, max = -Infinity;
    if (this.heights) {
      for (const h of this.heights) { if (Number.isFinite(h)) { if (h < min) min = h; if (h > max) max = h; } }
    }
    const range = Math.max(0.001, (max - min));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.heightAt(x, z);
      pos.setY(i, h);
      const t = this.heights ? ((this.heights[i] || 0) - min) / range : 0.3;
      colorForHeight(t, color);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.receiveShadow = true;
    mesh.userData.ground = true;
    this.group.add(mesh);
  }

  buildObjects() {
    const objects = this.sector.objects || [];
    for (const obj of objects) {
      const posArr = obj.position || [0, 0, 0];
      const rotArr = obj.rotation || [0, 0, 0];
      const dims = obj.dimensions || obj.scale || [1, 1, 1];
      const color = obj.color || '#888888';
      const type = obj.type || 'cube';
      let geo;
      switch (type) {
        case 'sphere': geo = new THREE.SphereGeometry(Math.max(0.05, dims[0] / 2), 16, 12); break;
        case 'cylinder': geo = new THREE.CylinderGeometry(Math.max(0.05, dims[0] / 2), Math.max(0.05, dims[0] / 2), Math.max(0.05, dims[1]), 12); break;
        case 'triangle': geo = new THREE.CylinderGeometry(Math.max(0.05, dims[0] / 2), Math.max(0.05, dims[0] / 2), Math.max(0.05, dims[1]), 3); break;
        case 'pyramid': geo = new THREE.ConeGeometry(Math.max(0.05, dims[0] / 2), Math.max(0.05, dims[1]), 4); break;
        case 'square': geo = new THREE.PlaneGeometry(Math.max(0.05, dims[0]), Math.max(0.05, dims[2])); break;
        default: geo = new THREE.BoxGeometry(Math.max(0.05, dims[0]), Math.max(0.05, dims[1]), Math.max(0.05, dims[2])); break;
      }
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.7,
        metalness: 0.05,
        side: type === 'square' ? THREE.DoubleSide : THREE.FrontSide,
        wireframe: !!obj.hollow
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(posArr[0], posArr[1], posArr[2]);
      mesh.rotation.set(
        THREE.MathUtils.degToRad(rotArr[0] || 0),
        THREE.MathUtils.degToRad(rotArr[1] || 0),
        THREE.MathUtils.degToRad(rotArr[2] || 0)
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      if (type !== 'square') {
        this.mapFeatures.push({ kind: 'object', x: posArr[0], z: posArr[2], w: Math.max(0.4, dims[0]), d: Math.max(0.4, dims[2]), h: Math.max(0.4, dims[1]), color });
      }

      if (obj.solid !== false) {
        const halfX = Math.max(0.15, dims[0] / 2);
        const halfY = Math.max(0.15, dims[1] / 2);
        const halfZ = Math.max(0.15, dims[2] / 2);
        const radius = Math.max(halfX, halfZ);
        this.colliders.push({
          min: new THREE.Vector3(posArr[0] - radius, posArr[1] - halfY, posArr[2] - radius),
          max: new THREE.Vector3(posArr[0] + radius, posArr[1] + halfY, posArr[2] + radius)
        });
      }
    }
    this.staticColliders = this.colliders;
  }

  update() { /* mapa estatico */ }

  getCollidersNear(pos, radius) {
    const out = [];
    for (const c of this.colliders) {
      if (Math.abs(c.min.x - pos.x) < radius + 6 && Math.abs(c.min.z - pos.z) < radius + 6) out.push(c);
    }
    return out;
  }

  getGround(x, z) {
    return this.sampleHeight(x, z);
  }

  getMapFeatures() {
    return this.mapFeatures || [];
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
    this.colliders.length = 0;
    this.staticColliders.length = 0;
    this.chunks.clear();
  }
}
