import * as THREE from 'three';
import { SimplexNoise2D, fbm2, mulberry32 } from './rallyNoise.js';

function hashId(text, fallback = 1337) {
  if (!text) return fallback;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const THEME_DEFAULTS = {
  amplitude: 5,
  hillsScale: 0.006,
  detailScale: 0.05,
  octaves: 3,
  corridor: 16,
  influence: 0.62,
  size: 760,
  segments: 160,
  skyRadius: 780
};

export class RallyTerrain {
  constructor(track, config) {
    this.track = track;
    this.cfg = {
      ...THEME_DEFAULTS,
      ...(config && config.terrain ? config.terrain : {})
    };
    this.seed = Number.isFinite(Number(this.cfg.seed))
      ? Number(this.cfg.seed) >>> 0
      : hashId(config && config.id);
    this.noise = new SimplexNoise2D(this.seed);
    this.detailNoise = new SimplexNoise2D((this.seed ^ 0x9E3779B9) >>> 0);
    this.rng = mulberry32((this.seed ^ 0x85EBCA6B) >>> 0);
    this.roadHalf = 0;
    this.corridor = Math.max(4, Number(this.cfg.corridor) || 16);
    this.amp = Math.max(0.5, Number(this.cfg.amplitude) || 5);
    this.influence = Math.max(0, Math.min(1, Number(this.cfg.influence) || 0.62));
    this.cellSize = 18;
    this.buckets = null;
    this.flatSamples = [];
  }

  heightAt(x, z) {
    const hills = fbm2(
      this.noise,
      x * this.cfg.hillsScale,
      z * this.cfg.hillsScale,
      Math.max(2, this.cfg.octaves | 0),
      2.1,
      0.52
    );
    const harmonic =
      Math.sin(x * 0.011 + 1.7) * Math.cos(z * 0.0083 + 0.6) * 0.45 +
      Math.sin((x + z) * 0.023 + 0.4) * 0.12;
    return (hills + harmonic) * this.amp;
  }

  buildRoadIndex() {
    this.flatSamples = [];
    for (const path of this.track.paths || []) {
      for (const sample of path.samples || []) this.flatSamples.push(sample);
    }
    this.roadHalf = (this.track.width || 14) / 2 + 2.4;
    this.buckets = new Map();
    for (let i = 0; i < this.flatSamples.length; i++) {
      const s = this.flatSamples[i];
      const kx = Math.floor(s.x / this.cellSize);
      const kz = Math.floor(s.z / this.cellSize);
      const key = kx + ':' + kz;
      const list = this.buckets.get(key);
      if (list) list.push(i);
      else this.buckets.set(key, [i]);
    }
  }

  nearestRoadSample(x, z) {
    if (!this.buckets) return null;
    const kx = Math.floor(x / this.cellSize);
    const kz = Math.floor(z / this.cellSize);
    let best = null;
    let bestD2 = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.buckets.get((kx + dx) + ':' + (kz + dz));
        if (!list) continue;
        for (const index of list) {
          const s = this.flatSamples[index];
          const ex = s.x - x;
          const ez = s.z - z;
          const d2 = ex * ex + ez * ez;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = s;
          }
        }
      }
    }
    return best ? { sample: best, dist: Math.sqrt(bestD2) } : null;
  }

  groundHeightAt(x, z) {
    const near = this.nearestRoadSample(x, z);
    if (!near) return this.heightAt(x, z);
    const roadBase = near.sample.y - 0.3;
    if (near.dist <= this.roadHalf) return roadBase;
    const t = Math.min(1, (near.dist - this.roadHalf) / this.corridor);
    const tt = t * t * (3 - 2 * t);
    return roadBase * (1 - tt) + this.heightAt(x, z) * tt;
  }

  buildGround() {
    this.buildRoadIndex();
    const theme = this.track.theme;
    const size = Number(this.cfg.size) || 760;
    const segments = Math.max(48, Math.min(240, Number(this.cfg.segments) || 160));
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const base = new THREE.Color(theme.ground);
    const warm = new THREE.Color(theme.terrainTint || theme.sun || 0xffe0a0);
    const range = this.amp * 1.9;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.groundHeightAt(x, z);
      pos.setY(i, h);
      const detail = fbm2(this.detailNoise, x * this.cfg.detailScale, z * this.cfg.detailScale, 2, 2.3, 0.55);
      const t = Math.max(0, Math.min(1, (h + range) / (range * 2)));
      const shade = 0.78 + 0.34 * t + 0.07 * detail;
      const c = base.clone().lerp(warm, 0.22 * t).multiplyScalar(shade);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: theme.id === 'frost' ? 0.88 : 0.97,
      metalness: 0.02
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = 'rally_terrain';
    this.track.group.add(mesh);
    this.mesh = mesh;
    this.geo = geo;
  }

  buildSky() {
    const theme = this.track.theme;
    const radius = Number(this.cfg.skyRadius) || 780;
    const geo = new THREE.SphereGeometry(radius, 24, 12);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const zenith = new THREE.Color(theme.skyTop || theme.sky);
    const horizon = new THREE.Color(theme.skyHorizon || theme.fog);
    const mid = new THREE.Color(theme.skyMid || theme.sky);
    for (let i = 0; i < pos.count; i++) {
      const ny = pos.getY(i) / radius;
      const c = ny > 0.08 ? zenith.clone().lerp(mid, 1 - Math.min(1, ny / 0.45)) : mid.clone().lerp(horizon, 1 - Math.max(0, ny) / 0.08);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.name = 'rally_sky_dome';
    this.track.group.add(sky);
    this.sky = sky;
  }
}
