// wardrobeEditor.js — Vestidor 3D estilo GTA V para editar complexión, atuendos, calzado y rasgos en tiempo real.
import * as THREE from 'three';
import { createStylizedCastHumanoid, findCastForNpc, BODY_PRESETS } from './stylizedCastBuilder.js?v=20261231wardrobe';

export const WARDROBE_STORAGE_KEY = 'hikland_player_wardrobe_v1';

export const DEFAULT_WARDROBE = {
  bodyType: 'normal',
  topStyle: 'campera',
  bottomStyle: 'pantalon_recto',
  shoeStyle: 'tenis',
  jacket: 3563645,
  inner: 16249578,
  pants: 4486051,
  shoes: 5061683,
  skin: 14855042,
  hairType: 'pomp',
  hair: 3351580,
  facialHair: 'none',
  glasses: 'none',
  hasScarf: true
};

export function loadPlayerWardrobe() {
  try {
    const raw = JSON.parse(localStorage.getItem(WARDROBE_STORAGE_KEY) || '{}');
    return { ...DEFAULT_WARDROBE, ...(raw && typeof raw === 'object' ? raw : {}) };
  } catch (e) {
    return { ...DEFAULT_WARDROBE };
  }
}

export function savePlayerWardrobe(data) {
  const clean = { ...DEFAULT_WARDROBE, ...(data || {}) };
  try { localStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(clean)); } catch (e) { /* noop */ }
  return clean;
}

const BODY_OPTIONS = Object.entries(BODY_PRESETS).map(([id, v]) => ({ id, label: v.label }));

const TOP_OPTIONS = [
  { id: 'campera', label: 'Campera urbana abierta' },
  { id: 'playera', label: 'Playera clásica' },
  { id: 'cuello_v', label: 'Playera cuello en V' },
  { id: 'cuello_solapa', label: 'Camisa cuello con solapa' },
  { id: 'camisa_playera', label: 'Camisa playera fresca' },
  { id: 'deportiva', label: 'Camisa deportiva' },
  { id: 'saco', label: 'Saco formal elegante' },
  { id: 'chamarra_cuero', label: 'Chamarra de cuero' },
  { id: 'chamarra_frio', label: 'Chamarra de frío acolchada' }
];

const BOTTOM_OPTIONS = [
  { id: 'pantalon_recto', label: 'Pantalón recto' },
  { id: 'pantalon_slim', label: 'Pantalón slim' },
  { id: 'pantalon_cargo', label: 'Pantalón cargo' },
  { id: 'shorts', label: 'Pantalones cortos / Shorts' }
];

const SHOE_OPTIONS = [
  { id: 'tenis', label: 'Tenis deportivos' },
  { id: 'botas', label: 'Botas resistentes' },
  { id: 'zapatos', label: 'Zapatos formales' },
  { id: 'sandalias', label: 'Sandalias playeras' }
];

const HAIR_OPTIONS = [
  { id: 'pomp', label: 'Pompadour clásico' },
  { id: 'short', label: 'Corto moderno' },
  { id: 'swept', label: 'Peinado de lado' },
  { id: 'spiky', label: 'Picos urbanos' },
  { id: 'buzz', label: 'Rapado' },
  { id: 'long', label: 'Largo suelto' },
  { id: 'bob', label: 'Melena Bob' },
  { id: 'wavy', label: 'Ondulado' },
  { id: 'ponytail', label: 'Coleta' },
  { id: 'bun', label: 'Moño alto' }
];

const FACIAL_OPTIONS = [
  { id: 'none', label: 'Sin barba' },
  { id: 'stubble', label: 'Barba ligera' },
  { id: 'mustache', label: 'Bigote' },
  { id: 'goatee', label: 'Candado' },
  { id: 'beard', label: 'Barba completa' }
];

const GLASSES_OPTIONS = [
  { id: 'none', label: 'Sin lentes' },
  { id: 'classic', label: 'Lentes clásicos' },
  { id: 'shades', label: 'Lentes oscuros' }
];

const CLOTH_COLORS = [
  { label: 'Azul marino', hex: 0x224b6e },
  { label: 'Terracota', hex: 0xc25432 },
  { label: 'Ámbar dorado', hex: 0xd4922a },
  { label: 'Turquesa', hex: 0x248f8b },
  { label: 'Verde bosque', hex: 0x2f6e49 },
  { label: 'Negro carbón', hex: 0x1f242d },
  { label: 'Gris grafito', hex: 0x4b5563 },
  { label: 'Blanco crema', hex: 0xeee6d6 },
  { label: 'Vino tinto', hex: 0x7c1d2e },
  { label: 'Morado real', hex: 0x61408f },
  { label: 'Café cuero', hex: 0x6e4427 },
  { label: 'Arena cálida', hex: 0xd9c298 }
];

const SKIN_COLORS = [
  { label: 'Porcelana', hex: 0xf4d8bc },
  { label: 'Claro cálido', hex: 0xe8b98f },
  { label: 'Trigueño', hex: 0xd9a066 },
  { label: 'Canela', hex: 0xc98f63 },
  { label: 'Bronce', hex: 0xb97a4a },
  { label: 'Tostado', hex: 0x8d6242 },
  { label: 'Ébano', hex: 0x6a442e }
];

const HAIR_COLORS = [
  { label: 'Negro', hex: 0x1a1512 },
  { label: 'Castaño oscuro', hex: 0x33221a },
  { label: 'Castaño', hex: 0x5c3c24 },
  { label: 'Rubio', hex: 0xcfa44e },
  { label: 'Cobrizo', hex: 0x9c3926 },
  { label: 'Plata', hex: 0xc8cfd8 },
  { label: 'Turquesa', hex: 0x2da8d8 },
  { label: 'Violeta', hex: 0x8346c4 }
];

export class WardrobeEditorModal {
  constructor({ onApply } = {}) {
    this.onApply = typeof onApply === 'function' ? onApply : null;
    this.isOpen = false;
    this.draft = loadPlayerWardrobe();
    this.selectedRow = 0;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.previewChar = null;
    this.turntable = null;
    this.rafId = 0;
    this.lastT = 0;
    this.rotY = 0.25;
    this._dragging = false;
    this._lastX = 0;

    this._rows = [
      { key: 'bodyType', label: 'Complexión física', options: BODY_OPTIONS },
      { key: 'topStyle', label: 'Prenda superior', options: TOP_OPTIONS },
      { key: 'jacket', label: 'Color prenda superior', options: CLOTH_COLORS, isColor: true },
      { key: 'inner', label: 'Color playera / cuello', options: CLOTH_COLORS, isColor: true },
      { key: 'bottomStyle', label: 'Pantalones y shorts', options: BOTTOM_OPTIONS },
      { key: 'pants', label: 'Color pantalón', options: CLOTH_COLORS, isColor: true },
      { key: 'shoeStyle', label: 'Tipo de calzado', options: SHOE_OPTIONS },
      { key: 'shoes', label: 'Color calzado', options: CLOTH_COLORS, isColor: true },
      { key: 'skin', label: 'Tono de piel', options: SKIN_COLORS, isColor: true },
      { key: 'hairType', label: 'Peinado', options: HAIR_OPTIONS },
      { key: 'hair', label: 'Color de cabello', options: HAIR_COLORS, isColor: true },
      { key: 'facialHair', label: 'Barba y bigote', options: FACIAL_OPTIONS },
      { key: 'glasses', label: 'Lentes', options: GLASSES_OPTIONS },
      { key: 'hasScarf', label: 'Bufanda protagonista', options: [{ id: true, label: 'Con bufanda' }, { id: false, label: 'Sin bufanda' }] }
    ];

    this._buildDOM();
  }

  _buildDOM() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hk-wardrobe-style')) {
      const st = document.createElement('style');
      st.id = 'hk-wardrobe-style';
      st.textContent = `
        #hk-wardrobe-modal {
          position: fixed; inset: 0; z-index: 1750; display: none;
          align-items: center; justify-content: center; padding: 14px;
          background: rgba(6, 9, 14, 0.86);
        }
        #hk-wardrobe-modal.open { display: flex; }
        .hkw-shell {
          width: min(1040px, 100%); height: min(640px, 92vh);
          display: grid; grid-template-columns: minmax(290px, 380px) 1fr;
          border-radius: 14px; overflow: hidden;
          border: 2px solid #c8b082; background: #0e121a;
          box-shadow: 0 22px 60px rgba(0,0,0,0.75);
          font-family: 'Segoe UI', system-ui, sans-serif;
        }
        @media (max-width: 780px) {
          .hkw-shell { grid-template-columns: 1fr; grid-template-rows: 230px 1fr; height: 94vh; }
          .hkw-preview-col { order: -1; }
        }
        .hkw-menu-col {
          display: flex; flex-direction: column; min-height: 0;
          background: rgba(11, 14, 21, 0.96); border-right: 1px solid rgba(255,255,255,0.1);
        }
        .hkw-banner {
          padding: 14px 16px 12px;
          background: linear-gradient(135deg, #4ea7df, #256aa1);
          color: #ffffff;
        }
        .hkw-banner h2 {
          margin: 0; font: 700 1.35rem/1.1 Georgia, serif; letter-spacing: .02em;
        }
        .hkw-subbar {
          display: flex; justify-content: space-between; align-items: center;
          padding: 6px 14px; background: #06080d; color: #cbd5e1;
          font: 800 .68rem monospace; letter-spacing: .1em;
        }
        .hkw-list {
          flex: 1; overflow-y: auto; padding: 4px 0;
        }
        .hkw-row {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 8px 12px; cursor: pointer; color: #e2e8f0;
          border-bottom: 1px solid rgba(255,255,255,0.04); font-size: .8rem;
        }
        .hkw-row:hover { background: rgba(255,255,255,0.07); }
        .hkw-row.active { background: #f8fafc; color: #0f172a; font-weight: 700; }
        .hkw-row-name { white-space: nowrap; }
        .hkw-ctrl { display: flex; align-items: center; gap: 6px; min-width: 0; }
        .hkw-arr {
          width: 24px; height: 24px; border-radius: 6px; border: 1px solid rgba(200,176,130,0.45);
          background: rgba(15,23,42,0.75); color: #f8fafc; font-weight: 900; cursor: pointer;
          display: grid; place-items: center; line-height: 1;
        }
        .hkw-row.active .hkw-arr { background: #1e293b; color: #ffffff; }
        .hkw-val {
          max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-size: .74rem; text-align: right; display: inline-flex; align-items: center; gap: 5px;
        }
        .hkw-dot { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(0,0,0,0.4); flex: 0 0 auto; }
        .hkw-swatches {
          display: flex; flex-wrap: wrap; gap: 5px; padding: 8px 12px;
          background: rgba(0,0,0,0.38); border-top: 1px solid rgba(255,255,255,0.08);
        }
        .hkw-sw {
          width: 20px; height: 20px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.28); cursor: pointer;
        }
        .hkw-sw.sel { border-color: #facc15; transform: scale(1.14); }
        .hkw-foot {
          display: flex; gap: 8px; padding: 10px 12px; background: #070a10;
          border-top: 1px solid rgba(255,255,255,0.1);
        }
        .hkw-btn {
          flex: 1; padding: 9px 10px; border-radius: 8px; border: 1.5px solid #c8b082;
          background: rgba(200,176,130,0.18); color: #fef08a; font: 800 .76rem system-ui; cursor: pointer;
        }
        .hkw-btn.primary {
          background: linear-gradient(180deg, #f59e0b, #c2410c); color: #fff; border-color: #fef08a;
        }
        .hkw-preview-col {
          position: relative; background: radial-gradient(circle at 50% 38%, #2a241d 0%, #141210 62%, #0a0b0e 100%);
          display: flex; align-items: stretch; justify-content: stretch; overflow: hidden;
        }
        #hkw-canvas { width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
        #hkw-canvas:active { cursor: grabbing; }
        .hkw-hint {
          position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
          padding: 4px 12px; border-radius: 999px; background: rgba(12,14,18,0.75);
          border: 1px solid rgba(200,176,130,0.35); color: #e2d6bc; font: 700 .68rem monospace;
          pointer-events: none; white-space: nowrap;
        }
      `;
      document.head.appendChild(st);
    }

    this.modalEl = document.createElement('div');
    this.modalEl.id = 'hk-wardrobe-modal';
    this.modalEl.innerHTML = `
      <div class="hkw-shell">
        <div class="hkw-menu-col">
          <div class="hkw-banner"><h2>Vestidor · Estilo</h2></div>
          <div class="hkw-subbar"><span>ROPA Y COMPLEXIÓN</span><span id="hkw-idx">1 / ${this._rows.length}</span></div>
          <div class="hkw-list" id="hkw-list"></div>
          <div class="hkw-swatches" id="hkw-swatches"></div>
          <div class="hkw-foot">
            <button type="button" class="hkw-btn" id="hkw-cancel">Cancelar</button>
            <button type="button" class="hkw-btn primary" id="hkw-save">💾 Guardar y Aplicar</button>
          </div>
        </div>
        <div class="hkw-preview-col">
          <canvas id="hkw-canvas"></canvas>
          <span class="hkw-hint">Arrastra para girar 360° · Vista previa en tiempo real</span>
        </div>
      </div>
    `;
    document.body.appendChild(this.modalEl);

    this.listEl = this.modalEl.querySelector('#hkw-list');
    this.idxEl = this.modalEl.querySelector('#hkw-idx');
    this.swatchEl = this.modalEl.querySelector('#hkw-swatches');
    this.canvasEl = this.modalEl.querySelector('#hkw-canvas');

    this.modalEl.querySelector('#hkw-cancel').addEventListener('click', () => this.close());
    this.modalEl.querySelector('#hkw-save').addEventListener('click', () => {
      const saved = savePlayerWardrobe(this.draft);
      if (this.onApply) this.onApply(saved);
      this.close();
    });

    this.canvasEl.addEventListener('pointerdown', (e) => {
      this._dragging = true;
      this._lastX = e.clientX;
      this.canvasEl.setPointerCapture(e.pointerId);
    });
    this.canvasEl.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastX;
      this._lastX = e.clientX;
      this.rotY += dx * 0.012;
      if (this.turntable) this.turntable.rotation.y = this.rotY;
    });
    this.canvasEl.addEventListener('pointerup', () => { this._dragging = false; });

    this._onKeyDown = (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); this.selectedRow = (this.selectedRow + 1) % this._rows.length; this._renderMenu(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); this.selectedRow = (this.selectedRow - 1 + this._rows.length) % this._rows.length; this._renderMenu(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); this._stepRow(this.selectedRow, 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); this._stepRow(this.selectedRow, -1); }
    };
    window.addEventListener('keydown', this._onKeyDown);
  }

  _initScene() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvasEl, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    this.camera.position.set(0, 1.18, 3.05);
    this.camera.lookAt(0, 0.96, 0);

    const amb = new THREE.AmbientLight(0xfff3e2, 0.85);
    const key = new THREE.DirectionalLight(0xffe8c6, 1.15);
    key.position.set(2.2, 3.6, 2.8);
    const rim = new THREE.DirectionalLight(0x66c4ff, 0.65);
    rim.position.set(-2.4, 2.4, -2.5);
    this.scene.add(amb, key, rim);

    // Pedestal y alfombra del vestidor
    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.98, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0x6b222a, roughness: 0.85 })
    );
    rug.position.y = -0.02;
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.02, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xc8b082, roughness: 0.35, metalness: 0.5 })
    );
    trim.rotation.x = Math.PI * 0.5;
    this.scene.add(rug, trim);

    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);
  }

  _rebuildPreview() {
    if (!this.turntable) return;
    if (this.previewChar) {
      this.turntable.remove(this.previewChar.group);
      if (this.previewChar.dispose) this.previewChar.dispose();
      this.previewChar = null;
    }
    const heroCfg = findCastForNpc({ id: 'player_hero' }) || {};
    this.previewChar = createStylizedCastHumanoid(heroCfg, {
      ...this.draft,
      isPlayer: true
    });
    this.turntable.add(this.previewChar.group);
    this.turntable.rotation.y = this.rotY;
  }

  _stepRow(rowIdx, delta) {
    const row = this._rows[rowIdx];
    if (!row) return;
    const curVal = this.draft[row.key];
    const matchFn = (o) => (row.isColor ? o.hex === curVal : o.id === curVal);
    let idx = row.options.findIndex(matchFn);
    if (idx < 0) idx = 0;
    const nextIdx = (idx + delta + row.options.length) % row.options.length;
    const chosen = row.options[nextIdx];
    this.draft[row.key] = row.isColor ? chosen.hex : chosen.id;
    this.selectedRow = rowIdx;
    this._renderMenu();
    this._rebuildPreview();
  }

  _renderMenu() {
    this.idxEl.textContent = `${this.selectedRow + 1} / ${this._rows.length}`;
    this.listEl.innerHTML = '';
    this._rows.forEach((row, idx) => {
      const curVal = this.draft[row.key];
      const opt = row.options.find((o) => (row.isColor ? o.hex === curVal : o.id === curVal)) || row.options[0];
      const div = document.createElement('div');
      div.className = 'hkw-row' + (idx === this.selectedRow ? ' active' : '');
      const colorCss = row.isColor ? '#' + Number(opt.hex).toString(16).padStart(6, '0') : '';
      div.innerHTML = `
        <span class="hkw-row-name">${row.label}</span>
        <span class="hkw-ctrl">
          <button type="button" class="hkw-arr" data-dir="-1">‹</button>
          <span class="hkw-val">${row.isColor ? `<i class="hkw-dot" style="background:${colorCss}"></i>` : ''}${opt.label}</span>
          <button type="button" class="hkw-arr" data-dir="1">›</button>
        </span>
      `;
      div.addEventListener('click', (e) => {
        const arr = e.target.closest('.hkw-arr');
        if (arr) {
          e.stopPropagation();
          this._stepRow(idx, Number(arr.dataset.dir));
        } else {
          this.selectedRow = idx;
          this._renderMenu();
        }
      });
      this.listEl.appendChild(div);
    });

    // Swatches rápidos si la fila seleccionada es de color
    const activeRow = this._rows[this.selectedRow];
    if (activeRow && activeRow.isColor) {
      this.swatchEl.style.display = 'flex';
      this.swatchEl.innerHTML = '';
      activeRow.options.forEach((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hkw-sw' + (this.draft[activeRow.key] === o.hex ? ' sel' : '');
        b.style.background = '#' + Number(o.hex).toString(16).padStart(6, '0');
        b.title = o.label;
        b.addEventListener('click', () => {
          this.draft[activeRow.key] = o.hex;
          this._renderMenu();
          this._rebuildPreview();
        });
        this.swatchEl.appendChild(b);
      });
    } else {
      this.swatchEl.style.display = 'none';
    }
  }

  _resizeRenderer() {
    if (!this.renderer || !this.canvasEl) return;
    const rect = this.canvasEl.getBoundingClientRect();
    const w = Math.max(120, Math.floor(rect.width));
    const h = Math.max(120, Math.floor(rect.height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  open() {
    this.draft = loadPlayerWardrobe();
    this.isOpen = true;
    this.modalEl.classList.add('open');
    this._initScene();
    this._resizeRenderer();
    this._renderMenu();
    this._rebuildPreview();
    this.lastT = performance.now();

    const loop = (now) => {
      if (!this.isOpen) return;
      const dt = Math.min(0.05, (now - this.lastT) / 1000);
      this.lastT = now;
      if (this.previewChar && this.previewChar.update) {
        this.previewChar.update(dt, { state: 'idle', speed: 0 });
      }
      this._resizeRenderer();
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  close() {
    this.isOpen = false;
    cancelAnimationFrame(this.rafId);
    this.modalEl.classList.remove('open');
  }

  dispose() {
    this.close();
    window.removeEventListener('keydown', this._onKeyDown);
    if (this.previewChar && this.previewChar.dispose) this.previewChar.dispose();
    if (this.renderer) this.renderer.dispose();
    if (this.modalEl && this.modalEl.parentNode) this.modalEl.parentNode.removeChild(this.modalEl);
  }
}
