import * as THREE from 'three';
import { createShopItemModel, disposeModel } from './shopModels.js?v=20261217models';
import { SHOP_KNOWLEDGE_PRINCIPLES } from './exoskeleton.js?v=20261222curiosidad';

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-shop-style';
  style.textContent = `
    .hk-shop-modal { position: fixed; inset: 0; z-index: 1460; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(3,6,12,.8); backdrop-filter: blur(7px); }
    .hk-shop-modal.hidden { display: none; }
    .hk-shop-panel { --hk-accent: #5ee7ff; width: min(1040px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden; border-radius: 20px; border: 1px solid color-mix(in srgb, var(--hk-accent) 45%, transparent); background: linear-gradient(155deg, #141a24, #080d16 62%, #0b1320); box-shadow: 0 30px 80px rgba(0,0,0,.65); color: #e9eefb; }
    .hk-shop-head { display: flex; align-items: center; gap: 14px; padding: 15px 18px 12px; border-bottom: 1px solid color-mix(in srgb, var(--hk-accent) 20%, transparent); background: radial-gradient(circle at 10% 0%, color-mix(in srgb, var(--hk-accent) 16%, transparent), transparent 55%); }
    .hk-shop-head small { display: block; color: var(--hk-accent); font: 700 .56rem monospace; letter-spacing: .22em; }
    .hk-shop-head h2 { font-size: 1.1rem; color: #fff; margin-top: 2px; }
    .hk-shop-balance { margin-left: auto; display: flex; align-items: center; gap: 7px; padding: 7px 12px; border-radius: 12px; border: 1px solid rgba(255,209,102,.45); background: rgba(255,209,102,.08); color: #ffd166; font: 800 .9rem monospace; }
    .hk-shop-balance span { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 7px; background: rgba(255,209,102,.18); font-size: .72rem; }
    .hk-shop-close { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.05); color: #cfd8ea; font-size: 1.2rem; cursor: pointer; }
    .hk-shop-close:hover { border-color: color-mix(in srgb, var(--hk-accent) 60%, transparent); color: #fff; }
    .hk-shop-tabs { display: flex; gap: 6px; padding: 10px 18px 0; }
    .hk-shop-tab { padding: 7px 12px; border-radius: 9px 9px 0 0; border: 1px solid transparent; border-bottom: none; background: transparent; color: #8fa2c4; font: 800 .58rem monospace; letter-spacing: .08em; cursor: pointer; }
    .hk-shop-tab.active { color: #fff; border-color: color-mix(in srgb, var(--hk-accent) 45%, transparent); background: rgba(255,255,255,.05); }
    .hk-shop-body { display: grid; grid-template-columns: 320px minmax(0,1fr); min-height: 0; flex: 1; border-top: 1px solid color-mix(in srgb, var(--hk-accent) 18%, transparent); }
    .hk-shop-side { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid color-mix(in srgb, var(--hk-accent) 14%, transparent); background: rgba(4,8,15,.32); }
    .hk-shop-search { margin: 12px 12px 8px; padding: 9px 11px; border-radius: 10px; border: 1px solid rgba(142,172,220,.24); background: rgba(3,8,16,.65); color: #e9eefb; font-size: .76rem; outline: none; }
    .hk-shop-search:focus { border-color: color-mix(in srgb, var(--hk-accent) 60%, transparent); }
    .hk-shop-chips { display: flex; flex-wrap: wrap; gap: 5px; padding: 2px 12px 9px; }
    .hk-shop-chip { padding: 4px 8px; border-radius: 999px; border: 1px solid rgba(142,172,220,.22); background: rgba(255,255,255,.03); color: #9fb0d0; font: 700 .55rem monospace; cursor: pointer; }
    .hk-shop-chip.active { border-color: color-mix(in srgb, var(--hk-accent) 65%, transparent); background: color-mix(in srgb, var(--hk-accent) 14%, transparent); color: #fff; }
    .hk-shop-list { flex: 1; overflow-y: auto; padding: 0 8px 12px; }
    .hk-shop-item { width: 100%; display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 4px 8px; align-items: center; padding: 8px 10px; margin-bottom: 5px; text-align: left; border-radius: 9px; border: 1px solid rgba(142,172,220,.13); background: rgba(255,255,255,.025); color: #cfe0fb; cursor: pointer; }
    .hk-shop-item:hover { border-color: color-mix(in srgb, var(--hk-accent) 40%, transparent); background: color-mix(in srgb, var(--hk-accent) 6%, transparent); }
    .hk-shop-item.active { border-color: color-mix(in srgb, var(--hk-accent) 65%, transparent); background: color-mix(in srgb, var(--hk-accent) 12%, transparent); }
    .hk-shop-item b { font-size: .72rem; }
    .hk-shop-item small { color: #8fa2c4; font-size: .55rem; }
    .hk-shop-item .hk-price { color: #ffd166; font: 800 .6rem monospace; white-space: nowrap; }
    .hk-shop-item .hk-badge { color: #7dffae; font: 800 .5rem monospace; letter-spacing: .05em; }
    .hk-shop-item .hk-badge.locked { color: #ff9a9a; }
    .hk-shop-detail { display: grid; grid-template-columns: minmax(200px, .82fr) minmax(240px, 1fr); min-height: 0; overflow: hidden; }
    .hk-shop-detail.no-preview { grid-template-columns: 1fr; }
    .hk-shop-preview { position: relative; min-height: 280px; background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--hk-accent) 14%, transparent), rgba(6,10,20,.92) 68%); border-right: 1px solid color-mix(in srgb, var(--hk-accent) 12%, transparent); overflow: hidden; }
    .hk-shop-preview.hidden { display: none; }
    .hk-shop-preview canvas { width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
    .hk-shop-preview canvas:active { cursor: grabbing; }
    .hk-preview-hint { position: absolute; left: 12px; bottom: 10px; color: rgba(207,224,251,.45); font: 700 .52rem monospace; letter-spacing: .08em; pointer-events: none; }
    .hk-shop-info { min-height: 0; overflow-y: auto; padding: 20px 22px; }
    .hk-shop-cat { display: inline-flex; padding: 4px 9px; border-radius: 999px; border: 1px solid var(--hk-accent); color: var(--hk-accent); font: 800 .52rem monospace; letter-spacing: .1em; }
    .hk-shop-detail h3 { margin: 10px 0 2px; color: #fff; font-size: 1.3rem; }
    .hk-shop-price { color: #ffd166; font: 800 .82rem monospace; }
    .hk-shop-desc { margin-top: 12px; color: #c8d7ef; font-size: .8rem; line-height: 1.6; }
    .hk-shop-fact { margin-top: 10px; padding: 10px 12px; border-radius: 10px; border-left: 3px solid color-mix(in srgb, var(--hk-accent) 70%, transparent); background: color-mix(in srgb, var(--hk-accent) 8%, transparent); color: #cfe8ff; font-size: .72rem; line-height: 1.5; }
    .hk-shop-locked { margin-top: 12px; padding: 12px; border-radius: 10px; border: 1px dashed rgba(255,154,154,.42); background: rgba(255,154,154,.06); color: #ffc0c0; font-size: .72rem; line-height: 1.5; }
    .hk-shop-status { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px 16px; color: #8fa2c4; font-size: .62rem; }
    .hk-shop-status b { color: #7dffae; }
    .hk-shop-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
    .hk-shop-actions .hk-qty { display: inline-flex; align-items: center; gap: 6px; border: 1px solid rgba(142,172,220,.3); border-radius: 9px; padding: 3px 6px; }
    .hk-shop-actions .hk-qty button { width: 26px; height: 26px; border-radius: 7px; border: 1px solid rgba(142,172,220,.3); background: rgba(255,255,255,.06); color: #dfe8ff; font: 800 .9rem monospace; cursor: pointer; }
    .hk-shop-actions .hk-qty b { min-width: 22px; text-align: center; color: #ffd166; font: 800 .8rem monospace; }
    .hk-btn { padding: 9px 13px; border-radius: 9px; border: 1px solid rgba(142,172,220,.3); background: rgba(255,255,255,.05); color: #dfe8ff; font: 800 .62rem monospace; letter-spacing: .04em; cursor: pointer; }
    .hk-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--hk-accent) 60%, transparent); color: #fff; }
    .hk-btn.primary { border-color: rgba(255,209,102,.62); background: rgba(255,209,102,.15); color: #ffd166; }
    .hk-btn.good { border-color: rgba(125,255,174,.55); background: rgba(125,255,174,.12); color: #7dffae; }
    .hk-btn:disabled { opacity: .42; cursor: default; }
    .hk-shop-empty { padding: 26px; color: #8fa2c4; font-size: .74rem; text-align: center; }
    .hk-shop-history { padding: 22px 24px; color: #c8d7ef; font-size: .84rem; line-height: 1.75; max-width: 720px; }
    .hk-shop-history h3 { color: #fff; font-size: 1.35rem; margin-bottom: 10px; }
    .hk-shop-history p { margin: 10px 0; }
    .hk-shop-history b { color: var(--hk-accent); }
    .hk-shop-history .cafe-lore-hint { color: #9fb0d0; font-size: .76rem; }
    @media (max-width: 820px) {
      .hk-shop-panel { max-height: 95vh; }
      .hk-shop-body { grid-template-columns: 1fr; }
      .hk-shop-side { border-right: none; border-bottom: 1px solid color-mix(in srgb, var(--hk-accent) 14%, transparent); max-height: 220px; }
      .hk-shop-list { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
      .hk-shop-detail { grid-template-columns: 1fr; overflow-y: auto; }
      .hk-shop-preview { min-height: 210px; border-right: none; border-bottom: 1px solid color-mix(in srgb, var(--hk-accent) 12%, transparent); }
      .hk-shop-info { overflow: visible; }
    }
    @media (max-width: 520px) {
      .hk-shop-list { grid-template-columns: 1fr; }
      .hk-shop-head h2 { font-size: .92rem; }
      .hk-shop-balance { font-size: .74rem; padding: 5px 8px; }
    }
  `;
  document.head.appendChild(style);
}

function esc(text) {
  return String(text == null ? '' : text).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function money(value) {
  return Math.max(0, Math.round(Number(value) || 0));
}

export class ShopUI {
  constructor() {
    this.root = null;
    this.opened = false;
    this.options = null;
    this.tab = 'catalog';
    this.query = '';
    this.category = 'Todos';
    this.selectedId = null;
    this.qty = 1;
    this.shopType = null;
    this.preview = null;
    this.previewModel = null;
    this.previewKey = null;
    this.drag = null;
    this.raf = 0;
  }

  ensureDom() {
    if (this.root) return;
    injectStyles();
    const root = document.createElement('div');
    root.id = 'shop-modal';
    root.className = 'hk-shop-modal hidden';
    root.innerHTML = `
      <div class="hk-shop-panel" role="dialog" aria-modal="true" aria-label="Tienda Hikland">
        <header class="hk-shop-head">
          <div class="hk-shop-title"><small data-shop-sub></small><h2 data-shop-title></h2></div>
          <div class="hk-shop-balance"><span>D</span><b data-shop-balance>0</b></div>
          <button type="button" class="hk-shop-close" data-shop-close aria-label="Cerrar">×</button>
        </header>
        <nav class="hk-shop-tabs" data-shop-tabs></nav>
        <div class="hk-shop-body">
          <aside class="hk-shop-side">
            <input class="hk-shop-search" data-shop-search type="search" placeholder="Buscar..." autocomplete="off" />
            <div class="hk-shop-chips" data-shop-chips></div>
            <div class="hk-shop-list" data-shop-list></div>
          </aside>
          <section class="hk-shop-detail" data-shop-detail>
            <div class="hk-shop-preview" data-shop-preview>
              <canvas data-shop-canvas></canvas>
              <span class="hk-preview-hint">ARRASTRA PARA GIRAR</span>
            </div>
            <div class="hk-shop-info" data-shop-info></div>
          </section>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    this.root = root;
    this.panel = root.querySelector('.hk-shop-panel');
    this.subEl = root.querySelector('[data-shop-sub]');
    this.titleEl = root.querySelector('[data-shop-title]');
    this.balanceEl = root.querySelector('[data-shop-balance]');
    this.tabsEl = root.querySelector('[data-shop-tabs]');
    this.searchEl = root.querySelector('[data-shop-search]');
    this.chipsEl = root.querySelector('[data-shop-chips]');
    this.listEl = root.querySelector('[data-shop-list]');
    this.detailEl = root.querySelector('[data-shop-detail]');
    this.previewHost = root.querySelector('[data-shop-preview]');
    this.canvas = root.querySelector('[data-shop-canvas]');
    this.infoEl = root.querySelector('[data-shop-info]');

    root.querySelector('[data-shop-close]').addEventListener('click', () => this.close());
    root.addEventListener('click', (event) => { if (event.target === root) this.close(); });
    this.searchEl.addEventListener('input', () => {
      this.query = this.searchEl.value.trim().toLowerCase();
      this.renderList();
    });
    this.tabsEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-tab]');
      if (!btn) return;
      this.setTab(btn.dataset.tab);
    });
    this.chipsEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-cat]');
      if (!btn) return;
      this.category = btn.dataset.cat;
      this.renderChips();
      this.renderList();
    });
    this.listEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-item]');
      if (!btn) return;
      this.selectedId = btn.dataset.item;
      this.qty = 1;
      this.renderList();
      this.renderDetail();
    });
    this.detailEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-act]');
      if (!btn || !this.options) return;
      const act = btn.dataset.act;
      const id = btn.dataset.id;
      if (act === 'qty') {
        this.qty = Math.max(1, Math.min(20, (this.qty || 1) + (Number(btn.dataset.qty) || 0)));
        this.renderDetail();
        return;
      }
      if (act === 'research' && this.options.onResearch) this.options.onResearch(id);
      else if (act === 'experiment' && this.options.onExperiment) this.options.onExperiment(id);
      else if (act === 'buy' && this.options.onBuy) this.options.onBuy(id, Number(btn.dataset.qty) || 1);
      else if (act === 'use' && this.options.onUse) this.options.onUse(id);
      else if (act === 'sell') this.options.onSell && this.options.onSell(id, Number(btn.dataset.qty) || 1);
      this.afterAction();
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
    this.options = options;
    this.opened = true;
    this.shopType = options.shopType || null;
    this.tab = 'catalog';
    this.query = '';
    this.category = 'Todos';
    this.selectedId = null;
    this.qty = 1;
    this.searchEl.value = '';
    this.root.classList.remove('hidden');
    this.panel.style.setProperty('--hk-accent', options.accent || '#5ee7ff');
    this.titleEl.textContent = options.title || 'Tienda';
    this.subEl.textContent = options.subtitle || 'HIKLAND';
    this.root.querySelector('.hk-shop-panel').setAttribute('aria-label', options.title || 'Tienda');
    this.ensurePreview();
    this.renderTabs();
    this.renderAll();
    this.startPreview();
    requestAnimationFrame(() => this.resizePreview());
  }

  close() {
    if (!this.opened) return;
    this.opened = false;
    this.drag = null;
    this.stopPreview();
    this.root.classList.add('hidden');
    const cb = this.options && this.options.onClose;
    this.options = null;
    if (cb) cb();
  }

  afterAction() {
    this.renderAll();
  }

  renderAll() {
    this.renderBalance();
    this.renderTabs();
    if (this.tab === 'history') {
      this.detailEl.classList.add('no-preview');
      if (this.previewHost) this.previewHost.classList.add('hidden');
      if (this.infoEl) this.infoEl.innerHTML = `<div class="hk-shop-history">${this.options && this.options.historyHtml ? this.options.historyHtml : ''}</div>`;
      this.chipsEl.innerHTML = '';
      this.listEl.innerHTML = '';
      this.searchEl.style.display = 'none';
      return;
    }
    this.detailEl.classList.remove('no-preview');
    if (this.previewHost) this.previewHost.classList.remove('hidden');
    this.searchEl.style.display = '';
    this.renderChips();
    this.renderList();
    this.renderDetail();
  }

  renderBalance() {
    const get = this.options && this.options.getDraccoins;
    this.balanceEl.textContent = money(get ? get() : 0);
  }

  tabs() {
    const tabs = [{ id: 'catalog', label: 'CATÁLOGO' }];
    if (this.options && this.options.getSellItems && this.options.onSell) tabs.push({ id: 'sell', label: 'VENDER' });
    if (this.options && this.options.historyHtml) tabs.push({ id: 'history', label: 'HISTORIA' });
    return tabs;
  }

  renderTabs() {
    const list = this.tabs();
    if (!list.some((t) => t.id === this.tab)) this.tab = 'catalog';
    this.tabsEl.innerHTML = list.map((t) => (
      `<button type="button" class="hk-shop-tab${t.id === this.tab ? ' active' : ''}" data-tab="${t.id}">${t.label}</button>`
    )).join('');
  }

  setTab(tab) {
    this.tab = tab;
    this.selectedId = null;
    this.query = '';
    this.qty = 1;
    this.searchEl.value = '';
    this.renderTabs();
    this.renderAll();
  }

  currentItems() {
    if (!this.options) return [];
    if (this.tab === 'sell') {
      const list = this.options.getSellItems ? this.options.getSellItems() : [];
      return Array.isArray(list) ? list : [];
    }
    const list = this.options.getItems ? this.options.getItems() : [];
    return Array.isArray(list) ? list : [];
  }

  categories(items) {
    const set = new Set(['Todos']);
    for (const item of items) if (item.category) set.add(item.category);
    return Array.from(set);
  }

  renderChips() {
    const cats = this.categories(this.currentItems());
    if (!cats.includes(this.category)) this.category = 'Todos';
    this.chipsEl.innerHTML = cats.map((cat) => (
      `<button type="button" class="hk-shop-chip${cat === this.category ? ' active' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>`
    )).join('');
  }

  filtered() {
    const q = this.query;
    return this.currentItems().filter((item) => {
      if (this.category !== 'Todos' && item.category !== this.category) return false;
      if (!q) return true;
      return (item.name + ' ' + (item.category || '') + ' ' + (item.desc || '')).toLowerCase().includes(q);
    });
  }

  renderList() {
    const items = this.filtered();
    if (!items.length) {
      this.listEl.innerHTML = '<div class="hk-shop-empty">Sin resultados.</div>';
      if (this.infoEl) this.infoEl.innerHTML = '';
      this.updatePreview(null);
      return;
    }
    if (!this.selectedId || !items.some((i) => i.id === this.selectedId)) {
      this.selectedId = items[0].id;
    }
    this.listEl.innerHTML = items.map((item) => {
      let badge = '';
      if (this.tab === 'sell') badge = item.count ? `<span class="hk-badge">x${item.count}</span>` : '';
      else if (item.locked) badge = '<span class="hk-badge locked">BLOQ</span>';
      else if (item.owned) badge = '<span class="hk-badge">TUYO</span>';
      else if (item.count) badge = `<span class="hk-badge">x${item.count}</span>`;
      const price = this.tab === 'sell'
        ? `<span class="hk-price">+${money(item.price)} D</span>`
        : `<span class="hk-price">${money(item.price)} D</span>`;
      return `<button type="button" class="hk-shop-item${item.id === this.selectedId ? ' active' : ''}" data-item="${esc(item.id)}">
        <span><b>${esc(item.name)}</b><br><small>${esc(item.category || '')}</small></span>
        <span>${badge}${price}</span>
      </button>`;
    }).join('');
  }

  renderDetail() {
    if (this.tab === 'history') return;
    const item = this.currentItems().find((i) => i.id === this.selectedId);
    if (!item) { this.infoEl.innerHTML = ''; this.updatePreview(null); return; }
    if (this.tab === 'sell') {
      this.infoEl.innerHTML = `
        <span class="hk-shop-cat">${esc(item.category || 'MUESTRA')}</span>
        <h3>${esc(item.name)}</h3>
        <div class="hk-shop-price">+${money(item.price)} D por unidad</div>
        <p class="hk-shop-desc">${esc(item.desc || '')}</p>
        <div class="hk-shop-status">En tu colección: <b>${item.count || 0}</b></div>
        <div class="hk-shop-actions">
          <button type="button" class="hk-btn good" data-act="sell" data-id="${esc(item.id)}" data-qty="1" ${item.count ? '' : 'disabled'}>VENDER 1</button>
          <button type="button" class="hk-btn primary" data-act="sell" data-id="${esc(item.id)}" data-qty="${item.count || 0}" ${item.count ? '' : 'disabled'}>VENDER TODO</button>
        </div>
      `;
      this.updatePreview(item);
      return;
    }
    const locked = !!item.locked;
    const actions = [];
    if (!item.researched && this.options.onResearch) {
      actions.push(`<button type="button" class="hk-btn" data-act="research" data-id="${esc(item.id)}">INVESTIGAR</button>`);
    }
    const knowledgeInfo = this.shopType ? SHOP_KNOWLEDGE_PRINCIPLES[this.shopType] : null;
    if (knowledgeInfo && this.options.onExperiment) {
      actions.push(`<button type="button" class="hk-btn good" data-act="experiment" data-id="${esc(item.id)}">EXPERIMENTAR · CODIFICAR EXO</button>`);
    }
    if (locked) {
      actions.push('<button type="button" class="hk-btn" disabled>BLOQUEADO</button>');
    } else if (item.kind === 'consumable') {
      const qty = Math.max(1, Math.min(20, this.qty || 1));
      actions.push('<div class="hk-qty"><button type="button" data-act="qty" data-qty="-1">−</button><b>' + qty + '</b><button type="button" data-act="qty" data-qty="1">+</button></div>');
      actions.push(`<button type="button" class="hk-btn primary" data-act="buy" data-id="${esc(item.id)}" data-qty="${qty}">COMPRAR ${money(item.price * qty)} D</button>`);
      if (item.count) actions.push(`<button type="button" class="hk-btn good" data-act="use" data-id="${esc(item.id)}">USAR (x${item.count})</button>`);
    } else if (item.owned) {
      actions.push('<button type="button" class="hk-btn good" disabled>EN TU PODER</button>');
    } else {
      actions.push(`<button type="button" class="hk-btn primary" data-act="buy" data-id="${esc(item.id)}">COMPRAR ${money(item.price)} D</button>`);
    }
    const status = [];
    if (item.owned) status.push('Comprado: <b>sí</b>');
    if (item.count) status.push('En inventario: <b>' + item.count + '</b>');
    if (item.researched) status.push('Investigado: <b>sí</b>');
    this.infoEl.innerHTML = `
      <span class="hk-shop-cat">${esc(item.category || 'CATÁLOGO')}</span>
      <h3>${esc(item.name)}</h3>
      <div class="hk-shop-price">${money(item.price)} Draccoins</div>
      <p class="hk-shop-desc">${esc(item.desc || '')}</p>
      ${item.fact ? `<div class="hk-shop-fact">${esc(item.fact)}</div>` : ''}
      ${knowledgeInfo ? `<div class="hk-shop-fact" style="border-left-color:#7dffae;background:rgba(125,255,174,.07);"><b style="color:#7dffae;">NODO DE CONOCIMIENTO · ${esc(knowledgeInfo.formula)}</b><br>${esc(knowledgeInfo.principle)}<br><code style="color:#8df4ff;font-size:.66rem;">${esc(knowledgeInfo.codeHint)}</code></div>` : ''}
      ${locked ? `<div class="hk-shop-locked">${esc(item.lockText || 'Aún no está disponible.')}</div>` : ''}
      ${status.length ? `<div class="hk-shop-status">${status.join(' · ')}</div>` : ''}
      <div class="hk-shop-actions">${actions.join('')}</div>
    `;
    this.updatePreview(item);
  }

  updatePreview(item) {
    if (!this.preview || !this.previewHost) return;
    if (this.tab === 'history' || !item) {
      if (this.previewModel) {
        this.preview.pivot.remove(this.previewModel);
        disposeModel(this.previewModel);
        this.previewModel = null;
        this.previewKey = null;
      }
      return;
    }
    const type = this.tab === 'sell' ? 'flora' : (this.shopType || '');
    const key = type + ':' + item.id;
    if (this.previewKey === key && this.previewModel) return;
    if (this.previewModel) {
      this.preview.pivot.remove(this.previewModel);
      disposeModel(this.previewModel);
      this.previewModel = null;
    }
    const model = createShopItemModel(type, item.id);
    if (!model) return;
    this.preview.pivot.add(model);
    this.previewModel = model;
    this.previewKey = key;
    this.preview.pivot.rotation.set(0.1, -0.5, 0);
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, 0.3);
    const fov = this.preview.camera.fov * Math.PI / 180;
    this.preview.baseDistance = (radius / Math.sin(fov / 2)) * 1.2;
    this.resizePreview();
  }

  ensurePreview() {
    if (this.preview || !this.canvas) return;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
      const hemi = new THREE.HemisphereLight(0xffffff, 0x2a303a, 1.15);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xffe6c0, 2.2);
      key.position.set(3, 5, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x6fd8ff, 1.4);
      rim.position.set(-4, 2, -3);
      scene.add(rim);
      const pivot = new THREE.Group();
      scene.add(pivot);
      this.preview = { renderer, scene, camera, pivot, baseDistance: 3.2 };
    } catch (e) {
      this.preview = null;
      if (this.previewHost) this.previewHost.classList.add('hidden');
      if (this.detailEl) this.detailEl.classList.add('no-preview');
    }
  }

  resizePreview() {
    if (!this.preview || !this.canvas) return;
    const rect = this.previewHost.getBoundingClientRect();
    const width = Math.max(120, Math.round(rect.width));
    const height = Math.max(160, Math.round(rect.height));
    this.preview.renderer.setSize(width, height, false);
    this.preview.camera.aspect = width / height;
    this.preview.camera.updateProjectionMatrix();
    const d = this.preview.baseDistance || 3.2;
    this.preview.camera.position.set(0, d * 0.16, d);
    this.preview.camera.lookAt(0, 0, 0);
  }

  startPreview() {
    if (!this.preview || this.raf) return;
    let last = performance.now();
    const tick = (now) => {
      if (!this.opened || !this.preview) { this.raf = 0; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!this.drag) this.preview.pivot.rotation.y += dt * 0.5;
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
}
