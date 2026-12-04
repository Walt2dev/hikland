import * as THREE from 'three';

const TEXTURE_ROOT = new URL('../../texturas/buildings/', import.meta.url);
const loader = new THREE.TextureLoader();
const textures = new Map();
const materials = new Map();

const DEFS = {
  castle_wall: {
    file: 'castillo_piedra.jpg',
    repeat: [2, 2],
    wrap: THREE.RepeatWrapping,
    fallback: 0x9a7b5d
  },
  castle_tower: {
    file: 'castillo_torre.jpg',
    repeat: [1, 2],
    wrap: THREE.RepeatWrapping,
    fallback: 0x8e7055
  },
  house_artdeco: {
    file: 'casa_artdeco.jpg',
    repeat: [1, 1],
    wrap: THREE.ClampToEdgeWrapping,
    fallback: 0xd8d2c4
  },
  house_moderna: {
    file: 'casa_moderna.jpg',
    repeat: [1, 1],
    wrap: THREE.ClampToEdgeWrapping,
    fallback: 0xc7b59e
  },
  house_piedra: {
    file: 'casa_piedra.jpg',
    repeat: [1, 1],
    wrap: THREE.ClampToEdgeWrapping,
    fallback: 0xbca88d
  },
  urban_1920: { file: 'urban_1920.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0xb9aa94 },
  urban_1950: { file: 'urban_1950.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0xb9ab98 },
  urban_1970: { file: 'urban_1970.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0x8a6c52 },
  urban_2000: { file: 'urban_2000.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0xb8b2aa },
  urban_actual: { file: 'urban_actual.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0x90775f },
  urban_racional: { file: 'urban_racional.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0xb9b0a0 },
  urban_ladrillo: { file: 'urban_ladrillo.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0x8a654a },
  urban_moderno: { file: 'urban_moderno.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0xb8b4ae },
  torre_roja: { file: 'torre_roja.jpg', repeat: [1, 2], wrap: THREE.RepeatWrapping, fallback: 0x8f241c },
  torre_cristal: { file: 'torre_cristal.jpg', repeat: [1, 1], wrap: THREE.RepeatWrapping, fallback: 0x587084 },
  futurista: { file: 'futurista.jpg', repeat: [1, 2], wrap: THREE.RepeatWrapping, fallback: 0x8b6aa5 },
  concrete: { file: 'concreto.jpg', repeat: [4, 4], wrap: THREE.RepeatWrapping, fallback: 0x8f8b82 }
};

const HOUSE_VARIANTS = ['house_artdeco', 'house_moderna', 'house_piedra'];
const URBAN_VARIANTS = [
  'urban_1920',
  'urban_1950',
  'urban_1970',
  'urban_2000',
  'urban_actual',
  'urban_racional',
  'urban_ladrillo',
  'urban_moderno'
];

function pick(list, rng) {
  if (!list.length) return null;
  const value = typeof rng === 'function' ? rng() : Math.random();
  return list[Math.min(list.length - 1, Math.floor(value * list.length))];
}

function getTexture(key) {
  const def = DEFS[key];
  if (!def) return null;
  if (textures.has(key)) return textures.get(key);
  const texture = loader.load(
    new URL(def.file, TEXTURE_ROOT).href,
    undefined,
    undefined,
    () => {
      texture.userData.failed = true;
      for (const material of texture.userData.materials) {
        material.map = null;
        material.color.setHex(def.fallback);
        material.needsUpdate = true;
      }
    }
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = def.wrap;
  texture.wrapT = def.wrap;
  texture.repeat.set(def.repeat[0], def.repeat[1]);
  texture.anisotropy = 4;
  texture.userData.shared = true;
  texture.userData.materials = new Set();
  texture.userData.failed = false;
  textures.set(key, texture);
  return texture;
}

export function getBuildingMaterial(key) {
  if (!DEFS[key]) return null;
  if (materials.has(key)) return materials.get(key);
  const def = DEFS[key];
  const texture = getTexture(key);
  const material = new THREE.MeshLambertMaterial({
    map: texture && !texture.userData.failed ? texture : null,
    color: texture && !texture.userData.failed ? 0xffffff : def.fallback
  });
  material.userData.shared = true;
  material.userData.buildingKey = key;
  if (texture) texture.userData.materials.add(material);
  materials.set(key, material);
  return material;
}

export function pickHouseVariant(biome, rng) {
  if (biome === 'desert' || biome === 'wasteland') {
    return pick(['house_piedra', 'house_moderna', 'house_piedra'], rng);
  }
  if (biome === 'urban_coast') return pick(URBAN_VARIANTS, rng);
  if (biome === 'highland' || biome === 'cold_plateau' || biome === 'sacred') {
    return pick(['house_piedra', 'house_artdeco', 'house_piedra'], rng);
  }
  return pick(HOUSE_VARIANTS, rng);
}

export function pickUrbanVariant(rng, tall = true) {
  const value = typeof rng === 'function' ? rng() : Math.random();
  if (tall && value < 0.025) return 'futurista';
  if (tall && value < 0.055) return 'torre_roja';
  if (tall && value < 0.085) return 'torre_cristal';
  return pick(URBAN_VARIANTS, rng);
}

export function pickBuildingVariant(biome, rng, tall = false) {
  if (biome === 'urban_coast' || tall) return pickUrbanVariant(rng, tall);
  return pickHouseVariant(biome, rng);
}

export function getCastleMaterial(kind = 'wall') {
  return getBuildingMaterial(kind === 'tower' ? 'castle_tower' : 'castle_wall');
}

export function getTowerMaterial(kind = 'red') {
  return getBuildingMaterial(kind === 'glass' ? 'torre_cristal' : 'torre_roja');
}

export function getConcreteMaterial() {
  return getBuildingMaterial('concrete');
}

export function getFuturistMaterial() {
  return getBuildingMaterial('futurista');
}
