// flatCartoonPack.js — Refactor real del motor de renderizado con 3 modos intercambiables en vivo:
//   - 'off':     Motor estándar original (MeshStandardMaterial).
//   - 'cartoon': Modern Flat Cartoon REAL (MeshToonMaterial con rampa 3 bandas + contornos tinta BackSide + color vibrante).
//   - 'doom':    DOOM Retro / Brutal REAL (pixelado low-res + MeshToonMaterial 2 bandas duras + contornos gruesos + paleta oscura/carmesí + scanlines).

import * as THREE from 'three';

const STORAGE_KEY = 'hikland_render_style_v2';
const LEGACY_KEY = 'hikland_flat_cartoon_pack_v1';

export const RENDER_STYLE_MODES = ['off', 'cartoon', 'doom'];

function makeToonRamp(bands) {
  const data = new Uint8Array(bands.length * 4);
  for (let i = 0; i < bands.length; i++) {
    data[i * 4 + 0] = bands[i][0];
    data[i * 4 + 1] = bands[i][1];
    data[i * 4 + 2] = bands[i][2];
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, bands.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function boostHSL(color, satMult, lightAdd, mode) {
  if (!color || !color.isColor) return;
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  if (mode === 'cartoon') {
    hsl.s = Math.min(0.98, Math.max(hsl.s * satMult, hsl.s > 0.06 ? 0.34 : hsl.s));
    hsl.l = Math.min(0.94, Math.max(0.14, hsl.l + lightAdd * (1 - hsl.l)));
    color.setHSL(hsl.h, hsl.s, hsl.l);
  } else if (mode === 'doom') {
    // Paleta brutal/retro de alto contraste: sombras oscuras y cálidos intensos
    hsl.s = Math.min(0.95, hsl.s * 1.15);
    hsl.l = hsl.l < 0.45 ? hsl.l * 0.72 : Math.min(0.88, hsl.l * 0.96);
    color.setHSL(hsl.h, hsl.s, hsl.l);
  }
}

function shouldOutlineMesh(mesh) {
  if (!mesh || !mesh.isMesh || !mesh.geometry) return false;
  if (mesh.userData && mesh.userData.isStyleOutline) return false;
  if (mesh.isInstancedMesh || mesh.isSkinnedMesh) return false;
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!mat) return false;
  if (mat.transparent && (mat.opacity === undefined || mat.opacity < 0.85)) return false;
  if (mat.side === THREE.BackSide) return false;
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  const bs = mesh.geometry.boundingSphere;
  if (!bs) return false;
  // Solo siluetas legibles: omite partículas diminutas y planos gigantes de terreno/cielo
  if (bs.radius < 0.14 || bs.radius > 38) return false;
  const name = String(mesh.name || '').toLowerCase();
  if (name.includes('sky') || name.includes('water') || name.includes('ground') || name.includes('cloud')) return false;
  return true;
}

export class FlatCartoonStylePack {
  constructor() {
    this.mode = this._load();
    this.rampCartoon = null;
    this.rampDoom = null;
    this.outlineMatCartoon = null;
    this.outlineMatDoom = null;
    this._origMaterials = new WeakMap();
    this._toonCache = new WeakMap();
    this._origFog = null;
    this._origHemi = null;
    this._origSun = null;
    this._origPixelRatio = null;
    this._overlayEl = null;
  }

  _load() {
    try {
      const v2 = localStorage.getItem(STORAGE_KEY);
      if (v2 && RENDER_STYLE_MODES.includes(v2)) return v2;
      if (localStorage.getItem(LEGACY_KEY) === '1') return 'cartoon';
    } catch { /* noop */ }
    return 'off';
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, this.mode);
      localStorage.setItem(LEGACY_KEY, this.mode === 'off' ? '0' : '1');
    } catch { /* noop */ }
  }

  _ensureResources() {
    if (!this.rampCartoon) {
      // 3 bandas cel-shading muy marcadas: sombra fría estilizada, tono medio limpio y luz nítida
      this.rampCartoon = makeToonRamp([
        [72, 68, 118],
        [176, 178, 198],
        [255, 255, 255]
      ]);
    }
    if (!this.rampDoom) {
      // 2 bandas duras de alto contraste estilo DOOM / boomer-shooter
      this.rampDoom = makeToonRamp([
        [44, 24, 28],
        [255, 242, 224]
      ]);
    }
    if (!this.outlineMatCartoon) {
      this.outlineMatCartoon = new THREE.MeshBasicMaterial({
        color: 0x0f1224,
        side: THREE.BackSide,
        depthWrite: true
      });
    }
    if (!this.outlineMatDoom) {
      this.outlineMatDoom = new THREE.MeshBasicMaterial({
        color: 0x070406,
        side: THREE.BackSide,
        depthWrite: true
      });
    }
    if (typeof document !== 'undefined' && !this._overlayEl) {
      let ov = document.getElementById('hk-render-style-overlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'hk-render-style-overlay';
        ov.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .25s ease;';
        document.body.appendChild(ov);
      }
      this._overlayEl = ov;
    }
  }

  getMode() {
    return this.mode;
  }

  isEnabled() {
    return this.mode !== 'off';
  }

  getCssFilter() {
    if (this.mode === 'cartoon') return 'contrast(1.18) saturate(1.42) brightness(1.04)';
    if (this.mode === 'doom') return 'contrast(1.36) saturate(1.28) brightness(0.95)';
    return '';
  }

  setMode(mode, ctx = {}) {
    let next = 'off';
    if (mode === true) next = 'cartoon';
    else if (mode === false || mode == null) next = 'off';
    else if (RENDER_STYLE_MODES.includes(String(mode))) next = String(mode);

    this.mode = next;
    this._save();
    this.applyEnvironment(ctx);
    if (ctx.scene) this.applyTo(ctx.scene, this.mode);
    return this.mode;
  }

  // Alias de compatibilidad con llamadas anteriores
  setEnabled(flag, scene = null) {
    return this.setMode(flag, { scene });
  }

  toggle(ctx = {}) {
    const idx = RENDER_STYLE_MODES.indexOf(this.mode);
    const next = RENDER_STYLE_MODES[(idx + 1) % RENDER_STYLE_MODES.length];
    return this.setMode(next, ctx);
  }

  _buildToonMaterial(origMat, mode) {
    this._ensureResources();
    const isCartoon = mode === 'cartoon';
    const key = mode;
    let cached = this._toonCache.get(origMat);
    if (!cached) {
      cached = {};
      this._toonCache.set(origMat, cached);
    }
    if (cached[key]) return cached[key];

    const col = origMat.color ? origMat.color.clone() : new THREE.Color(0xffffff);
    boostHSL(col, isCartoon ? 1.48 : 1.15, isCartoon ? 0.08 : 0.0, mode);

    const toon = new THREE.MeshToonMaterial({
      color: col,
      map: origMat.map || null,
      alphaMap: origMat.alphaMap || null,
      emissive: origMat.emissive ? origMat.emissive.clone() : new THREE.Color(0x000000),
      emissiveMap: origMat.emissiveMap || null,
      emissiveIntensity: origMat.emissiveIntensity !== undefined ? origMat.emissiveIntensity : 1,
      gradientMap: isCartoon ? this.rampCartoon : this.rampDoom,
      vertexColors: !!origMat.vertexColors,
      transparent: !!origMat.transparent,
      opacity: origMat.opacity !== undefined ? origMat.opacity : 1,
      alphaTest: origMat.alphaTest || 0,
      side: origMat.side !== undefined ? origMat.side : THREE.FrontSide,
      fog: origMat.fog !== false
    });
    toon.userData.isStyleToon = true;
    toon.userData.styleMode = mode;
    cached[key] = toon;
    return toon;
  }

  _applyOutline(mesh, mode) {
    const existing = mesh.children && mesh.children.find((c) => c && c.userData && c.userData.isStyleOutline);
    if (mode === 'off') {
      if (existing) existing.visible = false;
      return;
    }
    if (!shouldOutlineMesh(mesh)) {
      if (existing) existing.visible = false;
      return;
    }
    const mat = mode === 'doom' ? this.outlineMatDoom : this.outlineMatCartoon;
    const thickness = mode === 'doom' ? 1.055 : 1.038;
    if (existing) {
      existing.material = mat;
      existing.scale.setScalar(thickness);
      existing.visible = true;
      return;
    }
    const outline = new THREE.Mesh(mesh.geometry, mat);
    outline.userData.isStyleOutline = true;
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.frustumCulled = true;
    outline.scale.setScalar(thickness);
    mesh.add(outline);
  }

  applyTo(root, mode = this.mode) {
    if (!root || typeof root.traverse !== 'function') return;
    if (mode === 'off' && !this.rampCartoon && !this.rampDoom) return;
    this._ensureResources();

    const meshes = [];
    root.traverse((obj) => {
      if (obj && obj.isMesh && !(obj.userData && obj.userData.isStyleOutline)) {
        meshes.push(obj);
      }
    });

    for (let i = 0; i < meshes.length; i++) {
      const mesh = meshes[i];
      if (!mesh.material) continue;

      if (mode === 'off') {
        if (this._origMaterials.has(mesh)) {
          mesh.material = this._origMaterials.get(mesh);
        }
        this._applyOutline(mesh, 'off');
        continue;
      }

      if (!this._origMaterials.has(mesh)) {
        this._origMaterials.set(mesh, mesh.material);
      }
      const orig = this._origMaterials.get(mesh);
      const isArr = Array.isArray(orig);
      const list = isArr ? orig : [orig];
      const converted = list.map((m) => {
        if (!m || m.isShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isSpriteMaterial || m.isMeshBasicMaterial) {
          return m;
        }
        if (m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial) {
          return this._buildToonMaterial(m, mode);
        }
        return m;
      });
      mesh.material = isArr ? converted : converted[0];
      this._applyOutline(mesh, mode);
    }
  }

  applyEnvironment({ scene, renderer, hemi, sun } = {}) {
    this._ensureResources();

    if (scene && scene.fog) {
      if (!this._origFog) {
        this._origFog = { color: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far };
      }
      if (this.mode === 'cartoon') {
        scene.fog.color.setHex(0x88d4ff);
        if (scene.fog.near !== undefined) scene.fog.near = Math.max(45, this._origFog.near * 1.15);
      } else if (this.mode === 'doom') {
        scene.fog.color.setHex(0x281014);
        if (scene.fog.near !== undefined) scene.fog.near = 22;
        if (scene.fog.far !== undefined) scene.fog.far = Math.min(this._origFog.far || 180, 145);
      } else {
        scene.fog.color.copy(this._origFog.color);
        if (scene.fog.near !== undefined) scene.fog.near = this._origFog.near;
        if (scene.fog.far !== undefined) scene.fog.far = this._origFog.far;
      }
    }

    if (hemi) {
      if (!this._origHemi) {
        this._origHemi = { sky: hemi.color.clone(), ground: hemi.groundColor.clone(), intensity: hemi.intensity };
      }
      if (this.mode === 'cartoon') {
        hemi.color.setHex(0xa8e6ff);
        hemi.groundColor.setHex(0x5c4d8a);
        hemi.intensity = 1.15;
      } else if (this.mode === 'doom') {
        hemi.color.setHex(0xff5e3a);
        hemi.groundColor.setHex(0x1e0c14);
        hemi.intensity = 0.85;
      } else {
        hemi.color.copy(this._origHemi.sky);
        hemi.groundColor.copy(this._origHemi.ground);
        hemi.intensity = this._origHemi.intensity;
      }
    }

    if (sun) {
      if (!this._origSun) {
        this._origSun = { color: sun.color.clone(), intensity: sun.intensity };
      }
      if (this.mode === 'cartoon') {
        sun.color.setHex(0xfff5d6);
        sun.intensity = 1.85;
      } else if (this.mode === 'doom') {
        sun.color.setHex(0xff8c42);
        sun.intensity = 2.25;
      } else {
        sun.color.copy(this._origSun.color);
        sun.intensity = this._origSun.intensity;
      }
    }

    if (renderer && renderer.domElement) {
      if (this._origPixelRatio === null) {
        this._origPixelRatio = renderer.getPixelRatio ? renderer.getPixelRatio() : (window.devicePixelRatio || 1);
      }
      if (this.mode === 'doom') {
        // Baja la resolución interna al estilo retro DOOM / Quake con píxeles nítidos
        renderer.setPixelRatio(0.42);
        renderer.domElement.style.imageRendering = 'pixelated';
      } else {
        renderer.setPixelRatio(this._origPixelRatio);
        renderer.domElement.style.imageRendering = '';
      }
      renderer.domElement.style.filter = this.getCssFilter();
    }

    if (this._overlayEl) {
      if (this.mode === 'doom') {
        this._overlayEl.style.background =
          'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 4px),'
          + 'radial-gradient(circle at center, transparent 48%, rgba(28,4,8,0.62) 100%)';
        this._overlayEl.style.opacity = '1';
      } else if (this.mode === 'cartoon') {
        this._overlayEl.style.background = 'radial-gradient(circle at center, transparent 68%, rgba(15,20,44,0.22) 100%)';
        this._overlayEl.style.opacity = '1';
      } else {
        this._overlayEl.style.opacity = '0';
      }
    }
  }
}
