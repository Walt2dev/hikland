// procedural.js - Generador de mundos por seed para Hikland
// Salida compatible con el formato .sector (version 3) de lorecraft/wedit.
// Todo es determinista: la misma seed + bioma produce exactamente el mismo mundo.

const BIOMES = {
  bosque: {
    ground: '#5e8c4a', sky: '#87CEEB', fog: '#a8d0e6',
    trunk: '#b87c4f', foliage: '#6baa5a', rock: '#8a8272',
    treeCount: 220, rockCount: 45, enemyCount: 5
  },
  tundra: {
    ground: '#d4eaff', sky: '#b8d4ff', fog: '#cfe6ff',
    trunk: '#aa9988', foliage: '#aaccdd', rock: '#c8d6e0',
    treeCount: 140, rockCount: 55, enemyCount: 6
  },
  volcan: {
    ground: '#aa4422', sky: '#884422', fog: '#882211',
    trunk: '#b87c4f', foliage: '#cc6644', rock: '#553322',
    treeCount: 60, rockCount: 90, enemyCount: 8
  }
};

export const BIOME_NAMES = Object.keys(BIOMES);

export function hashSeed(input) {
  const str = String(input == null ? '' : input).trim() || '0';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Mezcla final para evitar semillas muy cercanas
  h ^= h >>> 16; h = Math.imul(h, 2246822507);
  h ^= h >>> 13; h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class SimplexNoise {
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

function float32ToBase64(arr) {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function terrainHeight(noise, x, z, seed, biome) {
  const o = seed * 0.000001;
  let h = noise.noise3D(x * 0.035, z * 0.035, o) * 4.2
        + noise.noise3D(x * 0.09, z * 0.09, o + 10) * 1.4
        + noise.noise3D(x * 0.22, z * 0.22, o + 20) * 0.45;
  if (biome === 'volcan') {
    h += Math.abs(noise.noise3D(x * 0.05, z * 0.05, o + 30)) * 2.4;
  }
  h += 2.6;
  return Math.max(0.2, h);
}

export function generateProceduralSector(options = {}) {
  const seedText = String(options.seed == null ? '0' : options.seed);
  const seed = hashSeed(seedText);
  const biome = BIOMES[options.biome] ? options.biome : 'bosque';
  const pal = BIOMES[biome];
  const size = Math.max(64, Math.min(256, options.size || 128));
  const resolution = Math.max(33, Math.min(257, options.resolution || 129));
  const step = size / (resolution - 1);
  const half = size / 2;
  const noise = new SimplexNoise(seed);
  const rng = mulberry32(seed ^ 0x9E3779B9);

  const heightData = new Float32Array(resolution * resolution);
  for (let iz = 0; iz < resolution; iz++) {
    const z = -half + iz * step;
    for (let ix = 0; ix < resolution; ix++) {
      const x = -half + ix * step;
      heightData[iz * resolution + ix] = terrainHeight(noise, x, z, seed, biome);
    }
  }

  const objects = [];

  const addObject = (type, x, z, scale, color, extra = {}) => {
    const y = terrainHeight(noise, x, z, seed, biome) + (extra.yOffset || 0);
    objects.push({
      type,
      position: [x, y, z],
      rotation: extra.rotation || [0, 0, 0],
      scale,
      color,
      hollow: false,
      solid: true,
      mobType: null,
      objFileName: null
    });
  };

  const halfPlay = half - 6;

  for (let i = 0; i < pal.treeCount; i++) {
    const x = (rng() * 2 - 1) * halfPlay;
    const z = (rng() * 2 - 1) * halfPlay;
    if (Math.hypot(x, z) < 7) continue;
    const th = 1.6 + rng() * 1.6;
    const tw = 0.35 + rng() * 0.25;
    const rotY = rng() * Math.PI * 2;
    addObject('cylinder', x, z, [tw, th, tw], pal.trunk, { yOffset: th / 2, rotation: [0, rotY, 0] });
    const fh = 1.8 + rng() * 1.8;
    const fw = 1.2 + rng() * 1.0;
    addObject('pyramid', x, z, [fw, fh, fw], pal.foliage, { yOffset: th + fh / 2, rotation: [0, rotY, 0] });
  }

  for (let i = 0; i < pal.rockCount; i++) {
    const x = (rng() * 2 - 1) * halfPlay;
    const z = (rng() * 2 - 1) * halfPlay;
    if (Math.hypot(x, z) < 6) continue;
    const s = 0.35 + rng() * 1.1;
    addObject(rng() > 0.5 ? 'sphere' : 'cube', x, z, [s, s, s], pal.rock, { yOffset: s / 2 });
  }

  for (let i = 0; i < pal.enemyCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = 16 + rng() * (halfPlay - 18);
    addObject('cube', Math.cos(a) * r, Math.sin(a) * r, [0.8, 1.6, 0.8], '#ff4444');
  }

  // Punto de interés: tienda y casino cerca del spawn
  addObject('square', 6, 4, [2.4, 1, 2.4], '#ffaa44', { rotation: [-90, 0, 0] });
  addObject('cube', -6, 4, [2, 2, 2], '#ff88ff');

  const spawnH = terrainHeight(noise, 0, 0, seed, biome);

  return {
    version: 3,
    gridX: 0,
    gridZ: 0,
    width: size,
    depth: size,
    heightMap: { resolution, data: float32ToBase64(heightData) },
    textureLayer: { resolution: resolution - 1, data: '' },
    objects,
    groups: [],
    palette: {
      ground: pal.ground,
      sky: pal.sky,
      fog: pal.fog
    },
    spread: { x: 1, y: 1, z: 1 },
    spawn: [0, spawnH, 0],
    procedural: { seed: seedText, seedHash: seed, biome }
  };
}
