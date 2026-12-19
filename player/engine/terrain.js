// terrain.js - Mundo radial determinista: ciudad, aldeas, montanas, mar y cuevas.
import {
  REGION_MAP_BOUNDS,
  REGIONS,
  REGION_VILLAGES,
  REGION_CAVES,
  REGION_LANDMARKS,
  REGION_ROADS,
  SETTLEMENTS,
  SETTLEMENT_PLAN,
  getSettlementAt,
  DUNE_FIELD,
  regionAt as regionDefAt,
  roadMaskAt,
  roadDistanceAt,
  distanceToPolygonEdge,
  isBridgePath,
  isDarkBand
} from './regions.js?v=20261224courts';
import { ensenaruaCoastHeightOverride, ensenaruaCoastColorOverride } from './ensenaruaCoast.js?v=20261227campanilla';

export const CITY_RADIUS = 220;
export const WORLD_RADIUS = 760;
export const SEA_LEVEL = 0;
export const MOUNTAIN_INNER = 300;
export const MOUNTAIN_OUTER = 660;
export const ROAD_SPACING = 48;
// Separacion de la malla de terreno visible. Debe coincidir con
// CHUNK_SIZE / TERRAIN_SEG de world.js para que colision y malla coincidan.
export const HEIGHT_GRID_STEP = 3.2;

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hashSeed(input) {
  const str = String(input == null ? '' : input).trim() || 'hikland';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16; h = Math.imul(h, 2246822507);
  h ^= h >>> 13; h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convierte una funcion de altura "cruda" en una superficie interpolada por
// triangulos, identica a la malla que dibuja World (PlaneGeometry por chunk).
// Asi colision, carreteras, objetos y terreno visible comparten la misma altura.
export function makeMeshHeightSampler(rawHeightAt) {
  const step = HEIGHT_GRID_STEP;
  const cache = new Map();
  function nodeHeight(ix, iz) {
    const key = (ix + 100000) * 200000 + (iz + 100000);
    let h = cache.get(key);
    if (h === undefined) {
      h = rawHeightAt(ix * step, iz * step);
      if (cache.size > 200000) cache.clear();
      cache.set(key, h);
    }
    return h;
  }
  return function heightAt(x, z) {
    const ix = Math.floor(x / step);
    const iz = Math.floor(z / step);
    const fx = (x - ix * step) / step;
    const fz = (z - iz * step) / step;
    const hA = nodeHeight(ix, iz);
    const hB = nodeHeight(ix, iz + 1);
    const hC = nodeHeight(ix + 1, iz + 1);
    const hD = nodeHeight(ix + 1, iz);
    if (fx + fz <= 1) return hA + (hD - hA) * fx + (hB - hA) * fz;
    return hC + (hB - hC) * (1 - fx) + (hD - hC) * (1 - fz);
  };
}

export class SimplexNoise {
  constructor(seed = 1) {
    this.grad3 = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
    this.p = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180];
    this.perm = new Array(512);
    this.seed(seed);
  }
  seed(s) {
    const n = Math.abs(Math.floor(s)) % 256;
    for (let i = 0; i < 256; i++) {
      const v = (i + n) % 256;
      this.perm[i] = this.perm[i + 256] = this.p[v];
    }
  }
  dot(g, x, y, z) { return g[0] * x + g[1] * y + g[2] * z; }
  noise3D(x, y, z) {
    let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
    const s = (x + y + z) / 3;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
    const t = (i + j + k) / 6;
    const X0 = i - t, Y0 = j - t, Z0 = k - t;
    const x0 = x - X0, y0 = y - Y0, z0 = z - Z0;
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const x1 = x0 - i1 + 1 / 6, y1 = y0 - j1 + 1 / 6, z1 = z0 - k1 + 1 / 6;
    const x2 = x0 - i2 + 2 / 6, y2 = y0 - j2 + 2 / 6, z2 = z0 - k2 + 2 / 6;
    const x3 = x0 - 1, y3 = y0 - 1, z3 = z0 - 1;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    const gi0 = this.perm[ii + this.perm[jj + this.perm[kk]]] % 12;
    const gi1 = this.perm[ii + i1 + this.perm[jj + j1 + this.perm[kk + k1]]] % 12;
    const gi2 = this.perm[ii + i2 + this.perm[jj + j2 + this.perm[kk + k2]]] % 12;
    const gi3 = this.perm[ii + 1 + this.perm[jj + 1 + this.perm[kk + 1]]] % 12;
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (t0 > 0) { t0 *= t0; n0 = t0 * t0 * this.dot(this.grad3[gi0], x0, y0, z0); }
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (t1 > 0) { t1 *= t1; n1 = t1 * t1 * this.dot(this.grad3[gi1], x1, y1, z1); }
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (t2 > 0) { t2 *= t2; n2 = t2 * t2 * this.dot(this.grad3[gi2], x2, y2, z2); }
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (t3 > 0) { t3 *= t3; n3 = t3 * t3 * this.dot(this.grad3[gi3], x3, y3, z3); }
    return 32 * (n0 + n1 + n2 + n3);
  }
}

const VILLAGE_NAMES = ['Aldea del Oeste', 'Aldea del Norte', 'Aldea del Este', 'Aldea del Sur', 'Vega de la Costa'];
const CAVE_NAMES = ['Cueva de la Montana Partida', 'Cueva del Eco', 'Cueva del Agua'];

export function roadMask(x, z) {
  const dx = Math.abs(x - Math.round(x / ROAD_SPACING) * ROAD_SPACING);
  const dz = Math.abs(z - Math.round(z / ROAD_SPACING) * ROAD_SPACING);
  const mx = 1 - smoothstep(2.2, 6.5, dx);
  const mz = 1 - smoothstep(2.2, 6.5, dz);
  return Math.max(mx, mz);
}

function isRegionalSeed(seedText) {
  const s = String(seedText == null ? '' : seedText).trim().toLowerCase().replace(/_/g, '-');
  return s === 'torre-roja' || s === 'marcopolo';
}

function createRegionTerrain(seedText) {
  const seedHash = hashSeed(seedText);
  const noise = new SimplexNoise(seedHash);
  const villages = REGION_VILLAGES.map(v => ({
    ...v,
    angle: Math.atan2(v.x, v.z),
    radius: v.radius,
    baseHeight: v.baseHeight
  }));
  const caves = REGION_CAVES.map(c => ({ ...c }));
  const landmarks = REGION_LANDMARKS.map(l => ({ ...l }));

  function valleyDuneHeight(x, z) {
    const dx = x - DUNE_FIELD.x;
    const dz = z - DUNE_FIELD.z;
    const r = Math.hypot(dx, dz);
    const mask = 1 - smoothstep(DUNE_FIELD.radius * 0.72, DUNE_FIELD.radius, r);
    if (mask <= 0.001) return 0;
    const dunes = [
      [-46, 4, 14, 42, 30],
      [30, -28, 10.5, 36, 26],
      [12, 52, 12, 34, 28],
      [-58, 58, 8, 30, 22],
      [58, 38, 7, 26, 20]
    ];
    let h = 0;
    for (const [ox, oz, amp, rx, rz] of dunes) {
      const ex = (dx - ox) / rx;
      const ez = (dz - oz) / rz;
      h += amp * Math.exp(-(ex * ex + ez * ez));
    }
    h += noise.noise3D(x * 0.045, z * 0.045, 41) * 1.4;
    h += noise.noise3D(x * 0.11, z * 0.11, 42) * 0.45;
    return Math.max(0, h) * mask;
  }

  function rawHeightAt(x, z) {
    if (isBridgePath(x, z)) {
      const t = Math.max(0, Math.min(1, (-650 - z) / 170));
      return 3.4 + Math.sin(t * Math.PI) * 1.2 + noise.noise3D(x * 0.08, z * 0.08, 11) * 0.25;
    }
    if (isDarkBand(x, z)) {
      return -2.5 + noise.noise3D(x * 0.05, z * 0.05, 12) * 0.5;
    }

    const region = regionDefAt(x, z);
    let baseH = -3.5;
    if (region) {
      baseH = region.id === 'valle_sol' ? (3.0 + valleyDuneHeight(x, z)) : 3.0;
    }
    return ensenaruaCoastHeightOverride(x, z, baseH);
  }

  const heightAt = makeMeshHeightSampler(rawHeightAt);

  function nearestVillage(x, z, maxDist) {
    let best = null, bestD = Infinity;
    for (const v of villages) {
      const d = Math.hypot(x - v.x, z - v.z);
      if (d < bestD && d <= (maxDist || Infinity)) { bestD = d; best = v; }
    }
    return best ? { village: best, dist: bestD } : null;
  }

  function zoneAt(x, z) {
    if (isBridgePath(x, z)) return 'bridge';
    if (isDarkBand(x, z)) return 'dark_band';
    const region = regionDefAt(x, z);
    return region ? region.biome : 'sea';
  }

  function regionAt(x, z) {
    return regionDefAt(x, z);
  }

  function regionColorAt(x, z) {
    if (isBridgePath(x, z)) return '#5a4a3a';
    if (isDarkBand(x, z)) return '#17131b';
    const coastColor = ensenaruaCoastColorOverride(x, z, heightAt(x, z));
    if (coastColor) return coastColor;
    const region = regionDefAt(x, z);
    if (!region) return '#244a63';
    if (roadMaskAt(x, z) > 0.45) return '#33383e';
    const settle = getSettlementAt(x, z, 6);
    if (region.biome === 'sacred' || region.biome === 'urban_coast' || settle) {
      // Suelo urbano / plaza de villa: asfalto y concreto alrededor de cuadras planificadas
      const dRoad = roadDistanceAt(x, z);
      if (dRoad < 12) return (region.biome === 'urban_coast' || region.biome === 'sacred') ? '#3c4140' : '#585a56';
      if (region.biome === 'sacred' || region.biome === 'urban_coast') {
        const edge = distanceToPolygonEdge(x, z, region.polygon);
        if (edge < 26) {
          const n = noise.noise3D(x * 0.07, z * 0.07, 21);
          return n > 0 ? '#6d5c46' : '#64543f';
        }
        const n = noise.noise3D(x * 0.05, z * 0.05, 22);
        if (n > 0.25) return '#454a44';
        if (n < -0.25) return '#3a3f3b';
        return '#40453f';
      }
      // En villas: suelo ligeramente pavimentado/compactado dentro de las cuadras
      return region.ground;
    }
    return region.ground;
  }

  function villageByIndex(i) { return villages[clamp(i | 0, 0, villages.length - 1)]; }
  function caveByIndex(i) { return caves[clamp(i | 0, 0, caves.length - 1)]; }

  return {
    seedText: String(seedText == null ? '' : seedText).trim() || 'marcopolo',
    seedHash,
    noise,
    villages,
    caves,
    landmarks,
    regions: REGIONS,
    roads: REGION_ROADS,
    settlements: SETTLEMENTS,
    settlementPlan: SETTLEMENT_PLAN,
    settlementAt: getSettlementAt,
    mapBounds: REGION_MAP_BOUNDS,
    isRegionWorld: true,
    heightAt,
    zoneAt,
    regionAt,
    regionColorAt,
    roadMask: roadMaskAt,
    roadDistance: roadDistanceAt,
    isBridge: isBridgePath,
    nearestVillage,
    villageByIndex,
    caveByIndex,
    villageNear(x, z) {
      const nv = nearestVillage(x, z);
      return nv && nv.dist < nv.village.radius * 1.15 ? nv.village : null;
    }
  };
}

export function createTerrain(seedText) {
  if (isRegionalSeed(seedText)) return createRegionTerrain(seedText);
  const seedHash = hashSeed(seedText);
  const noise = new SimplexNoise(seedHash);
  const rng = mulberry32(seedHash ^ 0x9E3779B9);

  const villages = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = 300 + rng() * 90;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const baseHeight = 2.2 + noise.noise3D(x * 0.01, z * 0.01, 7) * 1.6;
    villages.push({
      id: 'village_' + i,
      index: i,
      name: VILLAGE_NAMES[i],
      angle,
      x, z,
      radius: 48 + rng() * 18,
      baseHeight
    });
  }

  const caves = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + 0.5 + (rng() - 0.5) * 0.25;
    const dist = 455 + rng() * 55;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    caves.push({
      id: 'cave_' + i,
      index: i,
      name: CAVE_NAMES[i],
      angle,
      x, z,
      radius: 14,
      dirX: -Math.cos(angle),
      dirZ: -Math.sin(angle)
    });
  }

  function rawHeightAt(x, z) {
    const r = Math.hypot(x, z);
    let h = noise.noise3D(x * 0.008, z * 0.008, 0.25) * 7
          + noise.noise3D(x * 0.025, z * 0.025, 1.7) * 2;

    for (const v of villages) {
      const d = Math.hypot(x - v.x, z - v.z);
      const t = 1 - smoothstep(v.radius * 0.45, v.radius * 1.25, d);
      if (t > 0) {
        const vh = v.baseHeight + noise.noise3D(x * 0.07, z * 0.07, 3) * 0.35;
        h = lerp(h, vh, t * 0.8);
      }
    }

    const cityT = 1 - smoothstep(CITY_RADIUS * 0.72, CITY_RADIUS * 1.12, r);
    if (cityT > 0) {
      const base = 1.3;
      h = lerp(h, base, cityT);
    }

    const mEnv = smoothstep(MOUNTAIN_INNER, 430, r) * (1 - smoothstep(560, MOUNTAIN_OUTER, r));
    if (mEnv > 0) {
      const ridge = 1 - Math.abs(noise.noise3D(x * 0.012, z * 0.012, 5));
      h += mEnv * (10 + ridge * ridge * 34);
    }

    for (const c of caves) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.radius) {
        const t = 1 - d / c.radius;
        h -= t * t * 7;
      }
    }

    const seaT = smoothstep(600, 705, r);
    h = lerp(h, -3.5, seaT);
    return h;
  }

  const heightAt = makeMeshHeightSampler(rawHeightAt);

  function nearestVillage(x, z, maxDist) {
    let best = null, bestD = Infinity;
    for (const v of villages) {
      const d = Math.hypot(x - v.x, z - v.z);
      if (d < bestD && d <= (maxDist || Infinity)) { bestD = d; best = v; }
    }
    return best ? { village: best, dist: bestD } : null;
  }

  function zoneAt(x, z) {
    const r = Math.hypot(x, z);
    const nv = nearestVillage(x, z);
    if (nv && nv.dist < nv.village.radius * 1.15) return 'village';
    if (r < CITY_RADIUS * 1.05) return 'city';
    if (r > 705) return 'sea';
    if (r > 600) return 'coast';
    if (r > MOUNTAIN_INNER && r < MOUNTAIN_OUTER) return 'mountain';
    return 'rural';
  }

  function villageByIndex(i) { return villages[clamp(i | 0, 0, villages.length - 1)]; }
  function caveByIndex(i) { return caves[clamp(i | 0, 0, caves.length - 1)]; }

  function classicRoadDistance(x, z) {
    if (Math.hypot(x, z) > CITY_RADIUS * 1.1) return 999;
    const dx = Math.abs(x - Math.round(x / ROAD_SPACING) * ROAD_SPACING);
    const dz = Math.abs(z - Math.round(z / ROAD_SPACING) * ROAD_SPACING);
    return Math.min(dx, dz);
  }

  return {
    seedText: String(seedText == null ? '' : seedText).trim() || 'hikland',
    seedHash,
    noise,
    villages,
    caves,
    heightAt,
    zoneAt,
    roadMask,
    roadDistance: classicRoadDistance,
    nearestVillage,
    villageByIndex,
    caveByIndex,
    villageNear(x, z) { const nv = nearestVillage(x, z); return nv && nv.dist < nv.village.radius * 1.15 ? nv.village : null; }
  };
}
