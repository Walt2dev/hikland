// flatCartoonPack.js — Pack de texturas/estilo "Modern Flat Cartoon" activable en vivo.
// Genera una rampa toon procedural de 3 tonos y una textura flat sutil en memoria (0 descargas).
// Guarda los valores originales de cada material para poder activar y desactivar al instante.

import * as THREE from 'three';

const STORAGE_KEY = 'hikland_flat_cartoon_pack_v1';

// Paleta vibrante y suave estilo flat cartoon moderno (sin neón estridente)
const CARTOON_SAT_BOOST = 1.24;
const CARTOON_LIGHT_BOOST = 0.04;

function makeToonGradientTexture() {
  // Rampa de 3 bandas limpias: sombra cálida/suave, tono medio y luz nítida
  const data = new Uint8Array([
    108, 108, 118, 255,
    188, 188, 194, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makeSubtleGrainTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#fcfcfc';
  ctx.fillRect(0, 0, 64, 64);
  // Patrón sutil de papel / ilustración plana moderna
  ctx.fillStyle = 'rgba(0,0,0,0.028)';
  for (let y = 0; y < 64; y += 8) {
    for (let x = (y % 16 === 0 ? 0 : 4); x < 64; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  return tex;
}

function boostColor(color) {
  if (!color || !color.isColor) return;
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  hsl.s = Math.min(0.95, hsl.s * CARTOON_SAT_BOOST);
  hsl.l = Math.min(0.94, hsl.l + CARTOON_LIGHT_BOOST * (1 - hsl.l));
  color.setHSL(hsl.h, hsl.s, hsl.l);
}

export class FlatCartoonStylePack {
  constructor() {
    this.enabled = this._load();
    this.gradientMap = null;
    this.grainMap = null;
    this._originals = new WeakMap();
    this._sceneFogOrig = null;
  }

  _load() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, this.enabled ? '1' : '0');
    } catch { /* noop */ }
  }

  _ensureTextures() {
    if (!this.gradientMap) this.gradientMap = makeToonGradientTexture();
    if (!this.grainMap) this.grainMap = makeSubtleGrainTexture();
  }

  isEnabled() {
    return !!this.enabled;
  }

  setEnabled(flag, scene = null) {
    const next = !!flag;
    this.enabled = next;
    this._save();
    if (scene) {
      this.applyToScene(scene);
    }
    return this.enabled;
  }

  toggle(scene = null) {
    return this.setEnabled(!this.enabled, scene);
  }

  applyToMaterial(mat, forceEnable = this.enabled) {
    if (!mat) return;
    if (mat.isShaderMaterial || mat.isPointsMaterial || mat.isLineBasicMaterial || mat.isSpriteMaterial) return;
    if (!mat.isMeshStandardMaterial && !mat.isMeshPhongMaterial && !mat.isMeshLambertMaterial && !mat.isMeshToonMaterial) return;

    this._ensureTextures();

    if (forceEnable) {
      if (!this._originals.has(mat)) {
        this._originals.set(mat, {
          color: mat.color ? mat.color.clone() : null,
          roughness: mat.roughness,
          metalness: mat.metalness,
          flatShading: mat.flatShading,
          envMapIntensity: mat.envMapIntensity,
          bumpMap: mat.bumpMap,
          bumpScale: mat.bumpScale,
          normalMap: mat.normalMap,
          gradientMap: mat.gradientMap
        });
      }
      const orig = this._originals.get(mat);
      if (mat.color && orig.color) {
        mat.color.copy(orig.color);
        boostColor(mat.color);
      }
      if ('roughness' in mat) mat.roughness = 0.96;
      if ('metalness' in mat) mat.metalness = 0.0;
      if ('envMapIntensity' in mat) mat.envMapIntensity = 0.15;
      if ('flatShading' in mat) mat.flatShading = true;
      // Estilo flat limpio: atenúa relieves pesados y usa grano plano sutil cuando no hay mapa propio
      if (mat.normalMap) mat.normalMap = null;
      if (!orig.bumpMap && this.grainMap && !mat.map && 'bumpMap' in mat) {
        mat.bumpMap = this.grainMap;
        mat.bumpScale = 0.015;
      }
      if ('gradientMap' in mat) mat.gradientMap = this.gradientMap;
      mat.needsUpdate = true;
    } else if (this._originals.has(mat)) {
      const orig = this._originals.get(mat);
      if (mat.color && orig.color) mat.color.copy(orig.color);
      if ('roughness' in mat && orig.roughness !== undefined) mat.roughness = orig.roughness;
      if ('metalness' in mat && orig.metalness !== undefined) mat.metalness = orig.metalness;
      if ('flatShading' in mat && orig.flatShading !== undefined) mat.flatShading = orig.flatShading;
      if ('envMapIntensity' in mat && orig.envMapIntensity !== undefined) mat.envMapIntensity = orig.envMapIntensity;
      if ('bumpMap' in mat) mat.bumpMap = orig.bumpMap;
      if ('bumpScale' in mat && orig.bumpScale !== undefined) mat.bumpScale = orig.bumpScale;
      if ('normalMap' in mat) mat.normalMap = orig.normalMap;
      if ('gradientMap' in mat) mat.gradientMap = orig.gradientMap;
      mat.needsUpdate = true;
    }
  }

  applyTo(root, forceEnable = this.enabled) {
    if (!root || typeof root.traverse !== 'function') return;
    if (!forceEnable && !this.gradientMap) return;
    root.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        this.applyToMaterial(m, forceEnable);
      }
    });
  }

  applyToScene(scene) {
    if (!scene) return;
    if (this.enabled) {
      this._ensureTextures();
      if (scene.fog && !this._sceneFogOrig) {
        this._sceneFogOrig = scene.fog.color.clone();
      }
      if (scene.fog && this._sceneFogOrig) {
        scene.fog.color.copy(this._sceneFogOrig).lerp(new THREE.Color(0xcce8ff), 0.35);
      }
    } else if (scene.fog && this._sceneFogOrig) {
      scene.fog.color.copy(this._sceneFogOrig);
    }
    this.applyTo(scene, this.enabled);
  }
}
