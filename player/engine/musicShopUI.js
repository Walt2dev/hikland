import * as THREE from 'three';
import {
  INSTRUMENT_CATALOG,
  INSTRUMENT_FAMILIES,
  getInstrument,
  createInstrumentModel
} from './instruments.js?v=20261216music';
import { ACOUSTIC_PHYSICS_BY_FAMILY } from './exoskeleton.js?v=20261222curiosidad';

const FAMILY_COLORS = {
  'Cuerda': '#ffb45e',
  'Viento': '#5ee7ff',
  'Percusión': '#ff7b9c',
  'Teclado/Electrónico': '#a98bff'
};

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-music-shop-style';
  style.textContent = `
    .music-shop-modal { position: fixed; inset: 0; z-index: 1450; display: flex; align-items: center; justify-content: center; padding: 18px; background: rgba(3,6,12,.78); backdrop-filter: blur(7px); }
    .music-shop-modal.hidden { display: none; }
    .music-shop-panel { width: min(1080px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden; border-radius: 20px; border: 1px solid rgba(255,180,94,.4); background: linear-gradient(155deg, #16111e, #080d16 62%, #0b1320); box-shadow: 0 30px 80px rgba(0,0,0,.65); color: #e9eefb; }
    .ms-head { display: flex; align-items: center; gap: 14px; padding: 16px 18px 13px; border-bottom: 1px solid rgba(255,180,94,.18); background: radial-gradient(circle at 10% 0%, rgba(255,180,94,.16), transparent 50%); }
    .ms-head small { display: block; color: #ffb45e; font: 700 .56rem monospace; letter-spacing: .22em; }
    .ms-head h2 { font-size: 1.12rem; color: #fff; margin-top: 2px; }
    .ms-balance { margin-left: auto; display: flex; align-items: center; gap: 7px; padding: 7px 12px; border-radius: 12px; border: 1px solid rgba(255,209,102,.45); background: rgba(255,209,102,.08); color: #ffd166; font: 800 .9rem monospace; }
    .ms-balance span { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 7px; background: rgba(255,209,102,.18); font-size: .72rem; }
    .ms-close { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.05); color: #cfd8ea; font-size: 1.2rem; cursor: pointer; }
    .ms-close:hover { border-color: rgba(255,180,94,.55); color: #fff; }
    .ms-body { display: grid; grid-template-columns: 320px minmax(0,1fr); min-height: 0; flex: 1; }
    .ms-sidebar { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid rgba(255,180,94,.14); background: rgba(4,8,15,.3); }
    .ms-search { margin: 12px 12px 8px; padding: 9px 11px; border-radius: 10px; border: 1px solid rgba(142,172,220,.24); background: rgba(3,8,16,.65); color: #e9eefb; font-size: .76rem; outline: none; }
    .ms-search:focus { border-color: rgba(255,180,94,.55); box-shadow: 0 0 0 3px rgba(255,180,94,.12); }
    .ms-families { display: flex; flex-wrap: wrap; gap: 5px; padding: 2px 12px 9px; }
    .ms-family-chip { padding: 4px 8px; border-radius: 999px; border: 1px solid rgba(142,172,220,.22); background: rgba(255,255,255,.03); color: #9fb0d0; font: 700 .55rem monospace; letter-spacing: .04em; cursor: pointer; }
    .ms-family-chip.active { border-color: rgba(255,180,94,.65); background: rgba(255,180,94,.14); color: #ffd9a8; }
    .ms-list { flex: 1; overflow-y: auto; padding: 0 8px 12px; }
    .ms-item { width: 100%; display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 5px 8px; align-items: center; padding: 8px 10px; margin-bottom: 5px; text-align: left; border-radius: 9px; border: 1px solid rgba(142,172,220,.13); background: rgba(255,255,255,.025); color: #cfe0fb; cursor: pointer; }
    .ms-item:hover { border-color: rgba(255,180,94,.35); background: rgba(255,180,94,.06); }
    .ms-item.active { border-color: rgba(255,180,94,.62); background: rgba(255,180,94,.12); }
    .ms-item b { font-size: .72rem; }
    .ms-item small { color: #8fa2c4; font-size: .56rem; }
    .ms-item .ms-item-price { color: #ffd166; font: 800 .6rem monospace; white-space: nowrap; }
    .ms-item .ms-item-owned { color: #7dffae; font: 800 .52rem monospace; letter-spacing: .05em; }
    .ms-detail { display: grid; grid-template-columns: minmax(260px,.85fr) minmax(240px,1fr); min-height: 0; overflow: hidden; }
    .ms-preview { position: relative; min-height: 320px; background: radial-gradient(circle at 50% 35%, rgba(255,180,94,.14), rgba(6,10,20,.92) 68%); border-right: 1px solid rgba(255,180,94,.12); overflow: hidden; }
    .ms-preview canvas { width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
    .ms-preview canvas:active { cursor: grabbing; }
    .ms-preview-hint { position: absolute; left: 12px; bottom: 10px; color: rgba(207,224,251,.45); font: 700 .52rem monospace; letter-spacing: .08em; pointer-events: none; }
    .ms-info { min-height: 0; overflow-y: auto; padding: 18px 20px 20px; }
    .ms-family-tag { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; border-radius: 999px; border: 1px solid currentColor; font: 800 .54rem monospace; letter-spacing: .1em; }
    .ms-info h3 { margin: 10px 0 2px; color: #fff; font-size: 1.3rem; }
    .ms-origin { color: #8fa2c4; font-size: .66rem; }
    .ms-desc { margin-top: 12px; color: #c8d7ef; font-size: .78rem; line-height: 1.55; }
    .ms-fact { margin-top: 10px; padding: 10px 12px; border-radius: 10px; border-left: 3px solid rgba(94,231,255,.6); background: rgba(94,231,255,.06); color: #bfe9ff; font-size: .72rem; line-height: 1.5; }
    .ms-locked { margin-top: 12px; padding: 12px; border-radius: 10px; border: 1px dashed rgba(255,180,94,.35); background: rgba(255,180,94,.05); color: #ffd9a8; font-size: .72rem; line-height: 1.5; }
    .ms-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
    .ms-btn { padding: 9px 13px; border-radius: 9px; border: 1px solid rgba(142,172,220,.3); background: rgba(255,255,255,.05); color: #dfe8ff; font: 800 .64rem monospace; letter-spacing: .04em; cursor: pointer; }
    .ms-btn:hover:not(:disabled) { border-color: rgba(255,180,94,.55); color: #fff; }
    .ms-btn.primary { border-color: rgba(255,209,102,.62); background: rgba(255,209,102,.15); color: #ffd166; }
    .ms-btn.good { border-color: rgba(125,255,174,.55); background: rgba(125,255,174,.12); color: #7dffae; }
    .ms-btn:disabled { opacity: .42; cursor: default; }
    .ms-status { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px 14px; color: #8fa2c4; font-size: .6rem; }
    .ms-status b { color: #7dffae; }
    .ms-empty { padding: 24px; color: #8fa2c4; font-size: .74rem; text-align: center; }
    @media (max-width: 820px) {
      .music-shop-panel { max-height: 95vh; }
      .ms-body { grid-template-columns: 1fr; }
      .ms-sidebar { border-right: none; border-bottom: 1px solid rgba(255,180,94,.14); max-height: 210px; }
      .ms-list { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
      .ms-detail { grid-template-columns: 1fr; overflow-y: auto; }
      .ms-preview { min-height: 220px; border-right: none; border-bottom: 1px solid rgba(255,180,94,.12); }
      .ms-info { overflow: visible; }
    }
    @media (max-width: 520px) {
      .ms-list { grid-template-columns: 1fr; }
      .ms-head h2 { font-size: .92rem; }
      .ms-balance { font-size: .74rem; padding: 5px 8px; }
    }
  `;
  document.head.appendChild(style);
}

function esc(text) {
  return String(text == null ? '' : text).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function formatPrice(value) {
  return Math.max(0, Math.round(Number(value) || 0));
}

export class MusicShopUI {
  constructor() {
    this.root = null;
    this.opened = false;
    this.shop = null;
    this.callbacks = {};
    this.selectedId = null;
    this.family = 'Todos';
    this.query = '';
    this.preview = null;
    this.previewItemId = null;
    this.drag = null;
    this.raf = 0;
  }

  ensureDom() {
    if (this.root) return;
    injectStyles();
    const root = document.createElement('div');
    root.id = 'music-shop-modal';
    root.className = 'music-shop-modal hidden';
    root.innerHTML = `
      <div class="music-shop-panel" role="dialog" aria-modal="true" aria-label="Lutería Hikland">
        <header class="ms-head">
          <div><small>LUTERÍA HIKLAND</small><h2>Investigación de instrumentos</h2></div>
          <div class="ms-balance"><span>D</span><b data-ms-balance>0</b></div>
          <button type="button" class="ms-close" data-ms-close aria-label="Cerrar">×</button>
        </header>
        <div class="ms-body">
          <aside class="ms-sidebar">
            <input class="ms-search" data-ms-search type="search" placeholder="Buscar instrumento..." autocomplete="off" />
            <div class="ms-families" data-ms-families></div>
            <div class="ms-list" data-ms-list></div>
          </aside>
          <section class="ms-detail">
            <div class="ms-preview" data-ms-preview>
              <canvas data-ms-canvas></canvas>
              <span class="ms-preview-hint">ARRASTRA PARA GIRAR</span>
            </div>
            <div class="ms-info" data-ms-info></div>
          </section>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    this.root = root;
    this.balanceEl = root.querySelector('[data-ms-balance]');
    this.listEl = root.querySelector('[data-ms-list]');
    this.familiesEl = root.querySelector('[data-ms-families]');
    this.infoEl = root.querySelector('[data-ms-info]');
    this.searchEl = root.querySelector('[data-ms-search]');
    this.canvas = root.querySelector('[data-ms-canvas]');
    this.previewHost = root.querySelector('[data-ms-preview]');

    root.querySelector('[data-ms-close]').addEventListener('click', () => this.close());
    root.addEventListener('click', (event) => {
      if (event.target === root) this.close();
    });
    this.searchEl.addEventListener('input', () => {
      this.query = this.searchEl.value.trim().toLowerCase();
      this.renderList();
    });
    this.bindPreviewControls();
    window.addEventListener('resize', () => this.resize());
  }

  bindPreviewControls() {
    const canvas = this.canvas;
    canvas.addEventListener('pointerdown', (event) => {
      if (!this.preview) return;
      event.preventDefault();
      this.drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        ry: this.preview.pivot.rotation.y,
        rx: this.preview.pivot.rotation.x
      };
      try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* noop */ }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.drag || event.pointerId !== this.drag.id || !this.preview) return;
      event.preventDefault();
      const dx = event.clientX - this.drag.x;
      const dy = event.clientY - this.drag.y;
      this.preview.pivot.rotation.y = this.drag.ry + dx * 0.01;
      this.preview.pivot.rotation.x = Math.max(-0.9, Math.min(0.9, this.drag.rx + dy * 0.006));
    });
    const end = () => { this.drag = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
  }

  open(options = {}) {
    this.ensureDom();
    this.shop = options.shop || null;
    this.callbacks = options.callbacks || {};
    this.opened = true;
    this.root.classList.remove('hidden');
    if (options.resetFilter) {
      this.family = 'Todos';
      this.query = '';
      this.searchEl.value = '';
    }
    this.ensurePreview();
    if (!this.selectedId) this.selectedId = this.defaultItemId();
    this.renderFamilies();
    this.renderBalance();
    this.renderList();
    this.select(this.selectedId);
    this.resizePreview();
    requestAnimationFrame(() => this.resizePreview());
    this.startPreview();
  }

  close() {
    if (!this.opened) return;
    this.opened = false;
    this.drag = null;
    this.root.classList.add('hidden');
    this.stopPreview();
    if (typeof this.callbacks.onClose === 'function') this.callbacks.onClose();
  }

  defaultItemId() {
    if (this.shop && this.shop.equippedId) return this.shop.equippedId;
    if (this.shop) {
      const owned = this.shop.ownedList();
      if (owned.length) return owned[0].id;
    }
    return INSTRUMENT_CATALOG[0] ? INSTRUMENT_CATALOG[0].id : null;
  }

  renderBalance() {
    if (!this.balanceEl) return;
    const points = typeof this.callbacks.getDraccoins === 'function' ? this.callbacks.getDraccoins() : 0;
    this.balanceEl.textContent = Math.max(0, Math.round(Number(points) || 0)).toLocaleString('en-US');
  }

  renderFamilies() {
    if (!this.familiesEl) return;
    const families = ['Todos', ...INSTRUMENT_FAMILIES];
    this.familiesEl.innerHTML = families.map((family) => {
      const active = family === this.family ? ' active' : '';
      return `<button type="button" class="ms-family-chip${active}" data-ms-family="${esc(family)}">${esc(family)}</button>`;
    }).join('');
    this.familiesEl.querySelectorAll('[data-ms-family]').forEach((button) => {
      button.addEventListener('click', () => {
        this.family = button.dataset.msFamily;
        this.renderFamilies();
        this.renderList();
      });
    });
  }

  filteredItems() {
    const q = this.query;
    return INSTRUMENT_CATALOG.filter((item) => {
      if (this.family !== 'Todos' && item.family !== this.family) return false;
      if (!q) return true;
      return (item.name + ' ' + item.family + ' ' + item.origin).toLowerCase().includes(q);
    });
  }

  renderList() {
    if (!this.listEl) return;
    const items = this.filteredItems();
    if (!items.length) {
      this.listEl.innerHTML = '<div class="ms-empty">No hay instrumentos con ese filtro.</div>';
      return;
    }
    this.listEl.innerHTML = items.map((item) => {
      const owned = this.shop && this.shop.isOwned(item.id);
      const researched = this.shop && this.shop.isResearched(item.id);
      const active = item.id === this.selectedId ? ' active' : '';
      const meta = owned ? '<span class="ms-item-owned">COMPRADO</span>' : '<span class="ms-item-price">' + formatPrice(item.price) + ' D</span>';
      return `<button type="button" class="ms-item${active}" data-ms-item="${esc(item.id)}">
        <span><b>${esc(item.name)}</b><small>${esc(item.family)}${researched ? ' · investigado' : ''}</small></span>
        ${meta}
      </button>`;
    }).join('');
    this.listEl.querySelectorAll('[data-ms-item]').forEach((button) => {
      button.addEventListener('click', () => this.select(button.dataset.msItem));
    });
  }

  select(id) {
    const item = getInstrument(id);
    if (!item) return;
    this.selectedId = id;
    this.renderList();
    this.renderInfo(item);
    this.setPreviewModel(item);
  }

  renderInfo(item) {
    if (!this.infoEl) return;
    const shop = this.shop;
    const owned = shop && shop.isOwned(item.id);
    const researched = shop && shop.isResearched(item.id);
    const equipped = shop && shop.equippedId === item.id;
    const points = typeof this.callbacks.getDraccoins === 'function' ? this.callbacks.getDraccoins() : 0;
    const price = formatPrice(item.price);
    const color = FAMILY_COLORS[item.family] || '#ffb45e';
    const canBuy = points >= price;
    const researchButton = researched
      ? '<button type="button" class="ms-btn good" disabled>INVESTIGADO</button>'
      : '<button type="button" class="ms-btn" data-ms-research>INVESTIGAR</button>';
    const buyButton = owned
      ? '<button type="button" class="ms-btn good" disabled>COMPRADO</button>'
      : `<button type="button" class="ms-btn primary" data-ms-buy ${canBuy ? '' : 'disabled'}>COMPRAR · ${price} D</button>`;
    const equipButton = owned
      ? (equipped
        ? '<button type="button" class="ms-btn good" data-ms-unequip>EQUIPADO · DESEQUIPAR</button>'
        : '<button type="button" class="ms-btn good" data-ms-equip>EQUIPAR Y TOCAR</button>')
      : '';
    const reveal = researched
      ? `<p class="ms-desc">${esc(item.description)}</p><div class="ms-fact"><b>Dato:</b> ${esc(item.fact)}</div>`
      : '<div class="ms-locked">Investiga este instrumento para revelar su historia y su dato curioso. La investigación es gratuita.</div>';
    const phys = ACOUSTIC_PHYSICS_BY_FAMILY[item.family] || ACOUSTIC_PHYSICS_BY_FAMILY['Cuerda'];
    const acousticCard = `
      <div class="ms-fact" style="border-left-color:#ffb45e;background:rgba(255,180,94,.08);color:#ffe4be;">
        <b>Física del Sonido · ${phys.baseHz} Hz (${esc(phys.harmonics)})</b><br>
        ${esc(phys.principle)}<br>
        <code style="color:#7dffae;font-size:.66rem;">acousticFreqHz = ${phys.baseHz}; // Alimenta Pulso Sónico [1]</code>
      </div>
    `;

    this.infoEl.innerHTML = `
      <span class="ms-family-tag" style="color:${color}">${esc(item.family.toUpperCase())}</span>
      <h3>${esc(item.name)}</h3>
      <p class="ms-origin">${esc(item.origin)} · ${esc(item.era)} · ${price} Draccoins</p>
      ${reveal}
      ${acousticCard}
      <div class="ms-actions">
        ${researchButton}
        <button type="button" class="ms-btn good" data-ms-acoustics>ESTUDIAR ACÚSTICA (CÓDIGO EXO)</button>
        <button type="button" class="ms-btn" data-ms-listen>ESCUCHAR MUESTRA</button>
        ${buyButton}
        ${equipButton}
      </div>
      <div class="ms-status">
        <span>Investigados <b>${shop ? Object.keys(shop.state.researched).length : 0}</b> / ${INSTRUMENT_CATALOG.length}</span>
        <span>Comprados <b>${shop ? Object.keys(shop.state.owned).length : 0}</b> / ${INSTRUMENT_CATALOG.length}</span>
        ${owned ? '<span>Ya forma parte de tu colección.</span>' : ''}
      </div>
    `;

    const researchBtn = this.infoEl.querySelector('[data-ms-research]');
    if (researchBtn) researchBtn.addEventListener('click', () => {
      if (typeof this.callbacks.onResearch === 'function') this.callbacks.onResearch(item.id);
      this.refresh();
    });
    const acousticsBtn = this.infoEl.querySelector('[data-ms-acoustics]');
    if (acousticsBtn) acousticsBtn.addEventListener('click', () => {
      if (typeof this.callbacks.onStudyAcoustics === 'function') this.callbacks.onStudyAcoustics(item, phys);
      this.refresh();
    });
    const listenBtn = this.infoEl.querySelector('[data-ms-listen]');
    if (listenBtn) listenBtn.addEventListener('click', () => {
      if (typeof this.callbacks.onPreview === 'function') this.callbacks.onPreview(item.id);
    });
    const buyBtn = this.infoEl.querySelector('[data-ms-buy]');
    if (buyBtn) buyBtn.addEventListener('click', () => {
      if (typeof this.callbacks.onBuy === 'function') this.callbacks.onBuy(item.id);
      this.refresh();
    });
    const equipBtn = this.infoEl.querySelector('[data-ms-equip]');
    if (equipBtn) equipBtn.addEventListener('click', () => {
      if (typeof this.callbacks.onEquip === 'function') this.callbacks.onEquip(item.id);
      this.refresh();
    });
    const unequipBtn = this.infoEl.querySelector('[data-ms-unequip]');
    if (unequipBtn) unequipBtn.addEventListener('click', () => {
      if (typeof this.callbacks.onUnequip === 'function') this.callbacks.onUnequip();
      this.refresh();
    });
  }

  refresh() {
    if (!this.opened) return;
    this.renderBalance();
    this.renderList();
    const item = getInstrument(this.selectedId);
    if (item) this.renderInfo(item);
  }

  ensurePreview() {
    if (this.preview || !this.canvas) return;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
      const hemi = new THREE.HemisphereLight(0xffffff, 0x3a2a1a, 1.1);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xffe0b0, 2.1);
      key.position.set(3, 5, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x6fd8ff, 1.3);
      rim.position.set(-4, 2, -3);
      scene.add(rim);
      const pivot = new THREE.Group();
      scene.add(pivot);
      this.preview = { renderer, scene, camera, pivot, model: null, baseDistance: 4, last: 0 };
    } catch (e) {
      this.preview = null;
      this.previewHost.classList.add('ms-no-webgl');
    }
  }

  setPreviewModel(item) {
    if (!this.preview) return;
    const pivot = this.preview.pivot;
    if (this.previewItemId === item.id && this.preview.model) return;
    if (this.preview.model) pivot.remove(this.preview.model);
    const model = createInstrumentModel(item.id);
    pivot.add(model);
    pivot.rotation.set(0.06, -0.4, 0);
    this.preview.model = model;
    this.previewItemId = item.id;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.4);
    const fov = this.preview.camera.fov * Math.PI / 180;
    this.preview.baseDistance = (maxDim / (2 * Math.tan(fov / 2))) * 1.45;
    this.resizePreview();
  }

  resizePreview() {
    if (!this.preview || !this.canvas) return;
    const rect = this.previewHost.getBoundingClientRect();
    const width = Math.max(120, Math.round(rect.width));
    const height = Math.max(140, Math.round(rect.height));
    this.preview.renderer.setSize(width, height, false);
    this.preview.camera.aspect = width / height;
    this.preview.camera.updateProjectionMatrix();
    const d = this.preview.baseDistance || 4;
    this.preview.camera.position.set(0, d * 0.16, d);
    this.preview.camera.lookAt(0, 0, 0);
  }

  startPreview() {
    if (!this.preview || this.raf) return;
    this.preview.last = performance.now();
    const tick = (now) => {
      if (!this.opened || !this.preview) { this.raf = 0; return; }
      const dt = Math.min(0.05, (now - this.preview.last) / 1000);
      this.preview.last = now;
      if (!this.drag) this.preview.pivot.rotation.y += dt * 0.55;
      this.preview.renderer.render(this.preview.scene, this.preview.camera);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stopPreview() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  resize() {
    if (this.opened) this.resizePreview();
  }

  destroy() {
    this.stopPreview();
    if (this.preview) {
      this.preview.renderer.dispose();
      if (this.preview.renderer.forceContextLoss) this.preview.renderer.forceContextLoss();
      this.preview = null;
    }
    if (this.root) this.root.remove();
    this.root = null;
  }
}
