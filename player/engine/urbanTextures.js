// urbanTextures.js - Texturas urbanas del sandbox (asfalto, terraceria, banqueta,
// lineas viales y cielo) cargadas desde arboles/ y cielo/ con fallbacks a color.

import * as THREE from 'three';

const ROOT = new URL('../../arboles/', import.meta.url);
const SKY_ROOT = new URL('../../cielo/', import.meta.url);
const loader = new THREE.TextureLoader();
const textures = new Map();
const materials = new Map();

const DEFS = {
  asfalto: { file: 'asfalto_urbano.png', repeat: [3, 2], wrap: THREE.RepeatWrapping, fallback: 0x3a3f45 },
  terraceria: { file: 'terraceria.png', repeat: [8, 8], wrap: THREE.RepeatWrapping, fallback: 0x6a5a44 },
  banqueta: { file: 'banqueta_concreto.png', repeat: [4, 2], wrap: THREE.RepeatWrapping, fallback: 0x8a8a84 },
  lineas: { file: 'lineas_viales.png', repeat: [2, 1], wrap: THREE.RepeatWrapping, fallback: 0xf0f0e8 }
};

function getTexture(key) {
  const def = DEFS[key];
  if (!def) return null;
  if (textures.has(key)) return textures.get(key);
  const texture = loader.load(
    new URL(def.file, ROOT).href,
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

export function getUrbanMaterial(key) {
  if (!DEFS[key]) return null;
  if (materials.has(key)) return materials.get(key);
  const def = DEFS[key];
  const texture = getTexture(key);
  const material = new THREE.MeshLambertMaterial({
    map: texture && !texture.userData.failed ? texture : null,
    color: texture && !texture.userData.failed ? 0xffffff : def.fallback,
    transparent: key === 'lineas',
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  material.userData.shared = true;
  material.userData.urbanKey = key;
  if (texture) texture.userData.materials.add(material);
  materials.set(key, material);
  return material;
}

let skyTexture = null;
let skyFailed = false;

export function getSkyTexture() {
  if (skyTexture || skyFailed) return skyTexture;
  skyTexture = loader.load(
    new URL('cielo_gradiente.png', SKY_ROOT).href,
    () => {},
    undefined,
    () => {
      skyFailed = true;
      if (skyTexture && skyTexture.userData.onFail) skyTexture.userData.onFail();
      skyTexture = null;
    }
  );
  skyTexture.colorSpace = THREE.SRGBColorSpace;
  skyTexture.userData.shared = true;
  skyTexture.userData.onFail = null;
  return skyTexture;
}
