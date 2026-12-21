// playerCustomizer.js - Personalizador 3D Dixar3D antes de iniciar la partida
// Reemplaza la carga de PNG por personalización completa en vivo (silueta, piel,
// cabello 3D fluido, ojos, ropa superior/inferior, calzado y accesorios).

import * as THREE from 'three';
import { createDixarHumanoid } from './dixarHumanoid.js?v=20261224dixar3d';

const STORAGE_KEY = 'hikland_player_dixar_profile_v1';

export const FACE_SHAPE_OPTIONS = [
  { id: 'anime_estrella', label: 'Anime Estrella' },
  { id: 'felino_miztli', label: 'Felino Nahual' },
  { id: 'celestial_pastel', label: 'Celestial Pastel' },
  { id: 'chibi_mistico', label: 'Chibi Místico' },
  { id: 'chibi_cempasuchil', label: 'Chibi Cempasúchil' }
];

export const SKIN_SWATCHES = [
  { name: 'Porcelana', hex: 0xf4d8bc },
  { name: 'Claro cálido', hex: 0xe8b98f },
  { name: 'Trigueño', hex: 0xd9a066 },
  { name: 'Canela', hex: 0xc98f63 },
  { name: 'Bronce', hex: 0xb97a4a },
  { name: 'Tostado', hex: 0x8d6242 },
  { name: 'Ébano', hex: 0x6a442e }
];

export const HAIR_STYLE_OPTIONS = [
  { id: 'clasico', name: 'Clásico Fluido' },
  { id: 'short', name: 'Corto Moderno' },
  { id: 'buzz', name: 'Rasurado' },
  { id: 'slick', name: 'Hacia Atrás' },
  { id: 'pompadour', name: 'Pompadour' },
  { id: 'mohawk', name: 'Cresta Urbana' },
  { id: 'bob', name: 'Melena Bob' },
  { id: 'curly', name: 'Rizado Natural' },
  { id: 'long', name: 'Largo Sedoso' },
  { id: 'wavy', name: 'Ondulado Largo' },
  { id: 'ponytail', name: 'Coleta Fluida' }
];

export const HAIR_COLOR_SWATCHES = [
  { name: 'Negro', hex: 0x1a1512 },
  { name: 'Castaño oscuro', hex: 0x2f1e14 },
  { name: 'Castaño', hex: 0x5a3a22 },
  { name: 'Rubio', hex: 0xcfa44e },
  { name: 'Cobrizo', hex: 0x9c3926 },
  { name: 'Plata', hex: 0xc8cfd8 },
  { name: 'Azul neón', hex: 0x2da8d8 },
  { name: 'Violeta', hex: 0x8346c4 }
];

export const EYE_COLOR_SWATCHES = [
  { name: 'Café', hex: 0x3b2a1c },
  { name: 'Azul', hex: 0x2b6290 },
  { name: 'Verde', hex: 0x367346 },
  { name: 'Ámbar', hex: 0x8f6224 },
  { name: 'Gris', hex: 0x546478 },
  { name: 'Violeta', hex: 0x6c4aa3 }
];

export const TOP_STYLE_OPTIONS = [
  { id: 'chamarra', name: 'Chamarra abierta' },
  { id: 'playera', name: 'Playera' },
  { id: 'guayabera', name: 'Guayabera' },
  { id: 'cuadros', name: 'Camisa a cuadros' },
  { id: 'blusa', name: 'Blusa fluida' },
  { id: 'tunic', name: 'Túnica ligera' },
  { id: 'royal_coat', name: 'Casaca larga' }
];

export const BOTTOM_STYLE_OPTIONS = [
  { id: 'pants_recto', name: 'Pantalón recto' },
  { id: 'pants_slim', name: 'Pantalón slim' },
  { id: 'pants_cargo', name: 'Pantalón cargo' },
  { id: 'skirt_corta', name: 'Falda corta fluida' },
  { id: 'skirt_mediana', name: 'Falda mediana fluida' },
  { id: 'skirt_larga', name: 'Falda larga fluida' }
];

export const CSS_PATTERN_OPTIONS = [
  { id: 'liso', name: 'Liso' },
  { id: 'rayas_h', name: 'Rayas horizontales' },
  { id: 'rayas_v', name: 'Rayas verticales' },
  { id: 'cuadros', name: 'Cuadros' },
  { id: 'vichy', name: 'Vichy suave' },
  { id: 'espiga', name: 'Espiga diagonal' },
  { id: 'rombos', name: 'Rombos' },
  { id: 'costero', name: 'Franja costera' },
  { id: 'denim', name: 'Trama denim' },
  { id: 'gala_borde', name: 'Ribete gala' }
];

// Paleta armoniosa y agradable (sin saturaciones estridentes, 0 imágenes PNG)
export const CLOTH_SWATCHES = [
  0x224b6e, 0x2f6e52, 0x8c3434, 0x6b4594, 0xd48535,
  0x282e3b, 0x4b5563, 0xebe6db, 0x2d8b94, 0xb84a72,
  0x4b749f, 0x5c8a66, 0xc2674a, 0x876fa8, 0xd9b36c,
  0x354d59, 0x6b5344, 0xd8c8b0, 0x1d5c4c, 0x3b2a4a
];

export function cssPatternStyle(patternId, baseHex, accentHex = 0xf2e4cc) {
  const b = hexToCss(baseHex != null ? baseHex : 0x224b6e);
  const a = hexToCss(accentHex != null ? accentHex : 0xf2e4cc);
  const p = String(patternId || 'liso');
  if (p === 'rayas_h') {
    return `background-color:${b};background-image:repeating-linear-gradient(0deg,${b} 0 8px,${a} 8px 12px);`;
  }
  if (p === 'rayas_v') {
    return `background-color:${b};background-image:repeating-linear-gradient(90deg,${b} 0 8px,${a} 8px 11px);`;
  }
  if (p === 'cuadros') {
    return `background-color:${b};background-image:repeating-linear-gradient(90deg,rgba(12,18,28,.34) 0 4px,transparent 4px 16px),repeating-linear-gradient(0deg,rgba(12,18,28,.34) 0 4px,transparent 4px 16px),repeating-linear-gradient(90deg,transparent 0 7px,${a} 7px 9px,transparent 9px 16px);`;
  }
  if (p === 'vichy') {
    return `background-color:${b};background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.26) 0 7px,transparent 7px 14px),repeating-linear-gradient(0deg,rgba(255,255,255,.26) 0 7px,transparent 7px 14px);`;
  }
  if (p === 'espiga') {
    return `background-color:${b};background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.18) 0 4px,transparent 4px 10px),repeating-linear-gradient(-45deg,rgba(10,16,26,.22) 0 4px,transparent 4px 10px);`;
  }
  if (p === 'rombos') {
    return `background-color:${b};background-image:linear-gradient(135deg,${a} 25%,transparent 25%),linear-gradient(225deg,${a} 25%,transparent 25%),linear-gradient(45deg,${a} 25%,transparent 25%),linear-gradient(315deg,${a} 25%,${b} 25%);background-size:14px 14px;background-position:7px 0,7px 0,0 0,0 0;`;
  }
  if (p === 'costero') {
    return `background-color:${b};background-image:linear-gradient(180deg,${b} 0 48%,${a} 48% 60%,rgba(255,255,255,.35) 60% 66%,${b} 66% 100%);`;
  }
  if (p === 'denim') {
    return `background-color:${b};background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.11) 0 2px,transparent 2px 6px),repeating-linear-gradient(45deg,rgba(10,16,28,.16) 0 2px,transparent 2px 6px);`;
  }
  if (p === 'gala_borde') {
    return `background-color:${b};background-image:linear-gradient(90deg,${b} 0 40%,${a} 40% 46%,${b} 46% 54%,${a} 54% 60%,${b} 60% 100%);`;
  }
  return `background-color:${b};background-image:linear-gradient(155deg,rgba(255,255,255,.14),rgba(0,0,0,.14));`;
}

export function defaultPlayerAppearance() {
  return {
    version: 2,
    name: 'Explorador',
    gender: 'male',
    skinColor: 0xe5b892,
    faceShape: 'anime_estrella',
    hairStyle: 'clasico',
    hairColor: 0x2b1d14,
    eyeColor: 0x2b5a7c,
    topStyle: 'chamarra',
    topColor: 0x224b6e,
    topPattern: 'liso',
    bottomStyle: 'pants_recto',
    bottomColor: 0x252d3a,
    bottomPattern: 'liso',
    shoeColor: 0x2b1f18,
    accentColor: 0xd99b42,
    hasScarf: true,
    hasCape: false
  };
}

export function loadPlayerAppearance() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return { ...defaultPlayerAppearance(), ...raw };
    }
  } catch (e) { /* noop */ }
  return defaultPlayerAppearance();
}

export function savePlayerAppearance(profile) {
  const clean = { ...defaultPlayerAppearance(), ...(profile || {}) };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch (e) { /* noop */ }
  return clean;
}

function hexToCss(hex) {
  return '#' + (Number(hex) & 0xffffff).toString(16).padStart(6, '0');
}

function cssToHex(css, fallback) {
  try { return new THREE.Color(css).getHex(); } catch (e) { return fallback; }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

let stylesInjected = false;
function injectCustomizerStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-customizer-style';
  style.textContent = `
    .hk-cust-modal {
      position: fixed; inset: 0; z-index: 1920; display: flex; align-items: center; justify-content: center;
      padding: 14px; background: rgba(4, 9, 18, .88); backdrop-filter: blur(8px);
    }
    .hk-cust-modal.hidden { display: none; }
    .hk-cust-panel {
      width: min(980px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(102, 217, 255, .48);
      background: linear-gradient(155deg, #101d32, #070e1b 70%, #0f1b2e);
      box-shadow: 0 30px 90px rgba(0,0,0,.78); color: #eef5ff; font-family: system-ui, sans-serif;
    }
    .hk-cust-head {
      display: flex; align-items: center; gap: 10px; padding: 14px 18px;
      border-bottom: 1px solid rgba(102,217,255,.22);
    }
    .hk-cust-head small { display: block; color: #66d9ff; font: 800 .58rem monospace; letter-spacing: .18em; }
    .hk-cust-head h2 { margin: 2px 0 0; font-size: 1.12rem; color: #fff; }
    .hk-cust-close {
      margin-left: auto; width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.07);
      color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-cust-layout {
      flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(260px, 0.85fr) minmax(0, 1.15fr);
      gap: 14px; padding: 14px 18px 18px; overflow-y: auto;
    }
    .hk-cust-stage {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 10px; border-radius: 16px; border: 1px solid rgba(102,217,255,.24);
      background: radial-gradient(circle at 50% 30%, #1c3152, #091222 76%);
    }
    .hk-cust-stage canvas {
      width: 100%; height: 340px; border-radius: 12px; cursor: grab; display: block;
    }
    .hk-cust-stage canvas:active { cursor: grabbing; }
    .hk-cust-controls {
      display: flex; flex-direction: column; gap: 10px; overflow-y: auto; padding-right: 4px;
    }
    .hk-cust-row {
      padding: 10px 12px; border-radius: 13px; border: 1px solid rgba(142,172,220,.22);
      background: rgba(255,255,255,.035);
    }
    .hk-cust-row label {
      display: block; font: 800 .62rem monospace; color: #ffd166; letter-spacing: .1em;
      text-transform: uppercase; margin-bottom: 6px;
    }
    .hk-cust-swatches { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .hk-cust-sw {
      width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgba(255,255,255,.26);
      cursor: pointer; padding: 0;
    }
    .hk-cust-sw.active { border-color: #7dffae; box-shadow: 0 0 0 2px rgba(125,255,174,.35); transform: scale(1.1); }
    .hk-cust-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .hk-cust-chip {
      padding: 6px 10px; border-radius: 999px; border: 1px solid rgba(142,172,220,.3);
      background: rgba(0,0,0,.32); color: #d6e6ff; font: 700 .68rem system-ui, sans-serif; cursor: pointer;
    }
    .hk-cust-chip.active { border-color: #66d9ff; background: rgba(102,217,255,.2); color: #fff; }
    .hk-cust-input {
      width: 100%; padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(142,172,220,.32);
      background: rgba(0,0,0,.38); color: #fff; font-size: .85rem;
    }
    .hk-cust-actions { display: flex; gap: 8px; flex-wrap: wrap; width: 100%; margin-top: auto; }
    .hk-cust-btn {
      flex: 1; padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(125,255,174,.6);
      background: linear-gradient(135deg, rgba(125,255,174,.24), rgba(102,217,255,.16));
      color: #fff; font: 800 .76rem monospace; cursor: pointer;
    }
    .hk-cust-btn.ghost { border-color: rgba(255,255,255,.24); background: rgba(255,255,255,.07); }
    @media (max-width: 760px) {
      .hk-cust-layout { grid-template-columns: 1fr; }
      .hk-cust-stage canvas { height: 240px; }
    }
  `;
  document.head.appendChild(style);
}

export class PlayerCustomizerModal {
  constructor(options = {}) {
    this.onSave = options.onSave || (() => {});
    this.onClose = options.onClose || (() => {});
    this.profile = loadPlayerAppearance();
    this.opened = false;
    this._modal = null;
    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._charApi = null;
    this._raf = 0;
    this._yaw = 0.25;
    this._dragging = false;
    this._lastX = 0;
    this._lastT = 0;
    injectCustomizerStyles();
  }

  _ensureModal() {
    if (this._modal || typeof document === 'undefined') return this._modal;
    const modal = document.createElement('div');
    modal.id = 'hikland-player-customizer';
    modal.className = 'hk-cust-modal hidden';
    modal.innerHTML = `<div class="hk-cust-panel">
      <div class="hk-cust-head">
        <div>
          <small>EDITOR DE PERSONAJE 3D · DIXAR3D</small>
          <h2>Personaliza tu Explorador antes de iniciar</h2>
        </div>
        <button type="button" class="hk-cust-close" id="hk-cust-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-cust-layout">
        <div class="hk-cust-stage">
          <canvas id="hk-cust-canvas" width="360" height="420"></canvas>
          <small style="color:#9eb5d8;font-size:.7rem;">Arrastra para girar 360° · Cabello y ropa fluidos en tiempo real</small>
          <div class="hk-cust-actions">
            <button type="button" class="hk-cust-btn ghost" id="hk-cust-random">🎲 Aleatorio</button>
            <button type="button" class="hk-cust-btn" id="hk-cust-save">✔ Guardar personaje</button>
          </div>
        </div>
        <div class="hk-cust-controls" id="hk-cust-controls"></div>
      </div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.close(); });
    modal.querySelector('#hk-cust-close').addEventListener('click', () => this.close());
    modal.querySelector('#hk-cust-random').addEventListener('click', () => this.randomize());
    modal.querySelector('#hk-cust-save').addEventListener('click', () => {
      const saved = savePlayerAppearance(this.profile);
      this.onSave(saved);
      this.close();
    });
    document.body.appendChild(modal);
    this._modal = modal;
    this._initPreviewCanvas(modal.querySelector('#hk-cust-canvas'));
    return modal;
  }

  _initPreviewCanvas(canvas) {
    if (!canvas) return;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 360 / 420, 0.1, 30);
      camera.position.set(0, 1.25, 3.6);
      camera.lookAt(0, 1.0, 0);

      const hemi = new THREE.HemisphereLight(0xeef6ff, 0x26354d, 1.05);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xfff4e0, 1.25);
      key.position.set(2.5, 4.0, 3.2);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x66d9ff, 0.65);
      rim.position.set(-2.5, 2.2, -2.5);
      scene.add(rim);

      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.78, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: 0x1c2c46, roughness: 0.45, metalness: 0.35 })
      );
      ped.position.y = -0.06;
      scene.add(ped);

      canvas.addEventListener('pointerdown', (e) => { this._dragging = true; this._lastX = e.clientX; });
      window.addEventListener('pointerup', () => { this._dragging = false; });
      window.addEventListener('pointermove', (e) => {
        if (!this._dragging || !this.opened) return;
        this._yaw += (e.clientX - this._lastX) * 0.012;
        this._lastX = e.clientX;
      });

      this._renderer = renderer;
      this._scene = scene;
      this._camera = camera;
    } catch (e) {
      this._renderer = null;
    }
  }

  _rebuildPreviewCharacter() {
    if (!this._scene) return;
    if (this._charApi) {
      if (this._charApi.group && this._charApi.group.parent) this._scene.remove(this._charApi.group);
      if (this._charApi.dispose) this._charApi.dispose();
      this._charApi = null;
    }
    this._charApi = createDixarHumanoid({
      ...this.profile,
      isPlayer: true,
      detail: 'player',
      seed: 'preview_' + (this.profile.gender || 'm') + '_' + (this.profile.hairStyle || 'clasico')
    });
    this._charApi.group.rotation.y = this._yaw;
    this._scene.add(this._charApi.group);
  }

  _startLoop() {
    if (!this._renderer) return;
    this._lastT = performance.now();
    const tick = (now) => {
      if (!this.opened) return;
      this._raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastT) / 1000));
      this._lastT = now;
      if (!this._dragging) this._yaw += dt * 0.35;
      if (this._charApi) {
        this._charApi.group.rotation.y = this._yaw;
        this._charApi.update(dt, { state: 'idle', speed: 0 });
      }
      const c = this._renderer.domElement;
      const w = c.clientWidth || 320;
      const h = c.clientHeight || 340;
      if (c.width !== w || c.height !== h) {
        this._renderer.setSize(w, h, false);
        this._camera.aspect = w / h;
        this._camera.updateProjectionMatrix();
      }
      this._renderer.render(this._scene, this._camera);
    };
    this._raf = requestAnimationFrame(tick);
  }

  randomize() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const isF = Math.random() < 0.5;
    this.profile = {
      ...this.profile,
      gender: isF ? 'female' : 'male',
      skinColor: pick(SKIN_SWATCHES).hex,
      faceShape: pick(FACE_SHAPE_OPTIONS).id,
      hairStyle: pick(HAIR_STYLE_OPTIONS).id,
      hairColor: pick(HAIR_COLOR_SWATCHES).hex,
      eyeColor: pick(EYE_COLOR_SWATCHES).hex,
      topStyle: pick(TOP_STYLE_OPTIONS).id,
      topColor: pick(CLOTH_SWATCHES),
      topPattern: pick(CSS_PATTERN_OPTIONS).id,
      bottomStyle: pick(isF ? BOTTOM_STYLE_OPTIONS : BOTTOM_STYLE_OPTIONS.slice(0, 3)).id,
      bottomColor: pick(CLOTH_SWATCHES),
      bottomPattern: Math.random() < 0.7 ? 'liso' : pick(['denim', 'rayas_v', 'cuadros', 'espiga']),
      shoeColor: pick([0x21242b, 0x3a2618, 0x4b515c, 0x1e2b3c]),
      accentColor: pick([0xd99b42, 0x5ee7ff, 0xe05d6e, 0x7dffae, 0xc98eff]),
      hasScarf: Math.random() < 0.55,
      hasCape: Math.random() < 0.25
    };
    this.renderControls();
    this._rebuildPreviewCharacter();
  }

  open() {
    const modal = this._ensureModal();
    if (!modal) return;
    this.profile = loadPlayerAppearance();
    this.opened = true;
    modal.classList.remove('hidden');
    this.renderControls();
    this._rebuildPreviewCharacter();
    this._startLoop();
  }

  close() {
    this.opened = false;
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
    if (this._modal) this._modal.classList.add('hidden');
    this.onClose();
  }

  renderControls() {
    if (!this._modal) return;
    const p = this.profile;
    const el = this._modal.querySelector('#hk-cust-controls');
    if (!el) return;

    const swatchRow = (field, list) => `<div class="hk-cust-swatches">
      ${list.map((item) => {
        const hex = typeof item === 'number' ? item : item.hex;
        const title = typeof item === 'number' ? hexToCss(item) : item.name;
        return `<button type="button" class="hk-cust-sw ${p[field] === hex ? 'active' : ''}" data-c-sw="${field}" data-hex="${hex}" title="${esc(title)}" style="background:${hexToCss(hex)}"></button>`;
      }).join('')}
      <input type="color" data-c-pick="${field}" value="${hexToCss(p[field])}" title="Color personalizado" style="width:28px;height:24px;border:none;background:none;cursor:pointer;" />
    </div>`;

    const chipRow = (field, list) => `<div class="hk-cust-chips">
      ${list.map((it) => `<button type="button" class="hk-cust-chip ${p[field] === it.id ? 'active' : ''}" data-c-chip="${field}" data-val="${esc(it.id)}">${esc(it.name)}</button>`).join('')}
    </div>`;

    el.innerHTML = `
      <div class="hk-cust-row">
        <label>Nombre del explorador y silueta</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="hk-cust-name" class="hk-cust-input" style="flex:1;min-width:150px;" value="${esc(p.name || 'Explorador')}" maxlength="24" />
          <button type="button" class="hk-cust-chip ${p.gender === 'male' ? 'active' : ''}" data-c-chip="gender" data-val="male">Masculino</button>
          <button type="button" class="hk-cust-chip ${p.gender === 'female' ? 'active' : ''}" data-c-chip="gender" data-val="female">Femenino</button>
        </div>
      </div>
      <div class="hk-cust-row">
        <label>Tono de piel</label>
        ${swatchRow('skinColor', SKIN_SWATCHES)}
      </div>
      <div class="hk-cust-row">
        <label>Rostro</label>
        ${chipRow('faceShape', FACE_SHAPE_OPTIONS)}
      </div>
      <div class="hk-cust-row">
        <label>Cabello 3D fluido (Dixar3D) y color</label>
        ${chipRow('hairStyle', HAIR_STYLE_OPTIONS)}
        <div style="margin-top:8px;">${swatchRow('hairColor', HAIR_COLOR_SWATCHES)}</div>
      </div>
      <div class="hk-cust-row">
        <label>Color de ojos</label>
        ${swatchRow('eyeColor', EYE_COLOR_SWATCHES)}
      </div>
      <div class="hk-cust-row">
        <label>Prenda superior, estampado CSS y color</label>
        ${chipRow('topStyle', TOP_STYLE_OPTIONS)}
        <div class="hk-cust-chips" style="margin-top:7px;">
          ${CSS_PATTERN_OPTIONS.map((pat) => `<button type="button" class="hk-cust-chip ${(p.topPattern || 'liso') === pat.id ? 'active' : ''}" data-c-chip="topPattern" data-val="${esc(pat.id)}" style="display:inline-flex;align-items:center;gap:6px;"><span style="width:14px;height:14px;border-radius:4px;border:1px solid rgba(255,255,255,.35);display:inline-block;${cssPatternStyle(pat.id, p.topColor, p.accentColor)}"></span>${esc(pat.name)}</button>`).join('')}
        </div>
        <div style="margin-top:8px;">${swatchRow('topColor', CLOTH_SWATCHES)}</div>
      </div>
      <div class="hk-cust-row">
        <label>Prenda inferior, textura CSS y color</label>
        ${chipRow('bottomStyle', BOTTOM_STYLE_OPTIONS)}
        <div class="hk-cust-chips" style="margin-top:7px;">
          ${CSS_PATTERN_OPTIONS.slice(0, 6).map((pat) => `<button type="button" class="hk-cust-chip ${(p.bottomPattern || 'liso') === pat.id ? 'active' : ''}" data-c-chip="bottomPattern" data-val="${esc(pat.id)}" style="display:inline-flex;align-items:center;gap:6px;"><span style="width:14px;height:14px;border-radius:4px;border:1px solid rgba(255,255,255,.35);display:inline-block;${cssPatternStyle(pat.id, p.bottomColor, p.accentColor)}"></span>${esc(pat.name)}</button>`).join('')}
        </div>
        <div style="margin-top:8px;">${swatchRow('bottomColor', CLOTH_SWATCHES)}</div>
      </div>
      <div class="hk-cust-row">
        <label>Accesorios fluidos y acento</label>
        <div class="hk-cust-chips" style="margin-bottom:8px;">
          <button type="button" class="hk-cust-chip ${!p.hasScarf && !p.hasCape ? 'active' : ''}" data-c-acc="none">Sin accesorio</button>
          <button type="button" class="hk-cust-chip ${p.hasScarf && !p.hasCape ? 'active' : ''}" data-c-acc="scarf">🧣 Bufanda fluida</button>
          <button type="button" class="hk-cust-chip ${p.hasCape ? 'active' : ''}" data-c-acc="cape">🦸 Capa fluida</button>
        </div>
        ${swatchRow('accentColor', [0xd99b42, 0x5ee7ff, 0xe05d6e, 0x7dffae, 0xb05cff, 0xf2ece0, 0x2c3e50])}
      </div>
    `;

    const nameInput = el.querySelector('#hk-cust-name');
    if (nameInput) {
      nameInput.addEventListener('input', () => { this.profile.name = nameInput.value.trim() || 'Explorador'; });
    }
    el.querySelectorAll('[data-c-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.profile[btn.dataset.cChip] = btn.dataset.val;
        this.renderControls();
        this._rebuildPreviewCharacter();
      });
    });
    el.querySelectorAll('[data-c-sw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.profile[btn.dataset.cSw] = Number(btn.dataset.hex);
        this.renderControls();
        this._rebuildPreviewCharacter();
      });
    });
    el.querySelectorAll('[data-c-pick]').forEach((inp) => {
      inp.addEventListener('input', () => {
        this.profile[inp.dataset.cPick] = cssToHex(inp.value, this.profile[inp.dataset.cPick]);
        this._rebuildPreviewCharacter();
      });
    });
    el.querySelectorAll('[data-c-acc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.cAcc;
        this.profile.hasScarf = v === 'scarf';
        this.profile.hasCape = v === 'cape';
        this.renderControls();
        this._rebuildPreviewCharacter();
      });
    });
  }

  dispose() {
    this.close();
    if (this._charApi && this._charApi.dispose) this._charApi.dispose();
    if (this._renderer) this._renderer.dispose();
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
  }
}
