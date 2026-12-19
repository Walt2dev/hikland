// vehicleWorkshop.js - Taller físico 3D cerca del spawn + catálogo progresivo de 12 vehículos
// (solo el 1.º desbloqueado por defecto; precios justos crecientes; personalización de color,
// rines y calaveras en forma y color de luz).

import * as THREE from 'three';
import {
  createVehicle,
  getRimCatalog,
  getRimColors,
  getTaillightShapes,
  getTaillightColors,
  getPaintSwatches
} from './vehicleFactory.js?v=20261225fleet60';
import { OFFICIAL_VEHICLES, VEHICLE_CATEGORIES } from './vehicleCatalog.js';
import {
  PART_IDS,
  VEHICLE_PARTS,
  normalizePartsState,
  computeDisplayStats,
  computeOverallHealth,
  getRepairCost,
  getRepairAllCost,
  getUpgradeInfo,
  repairPart,
  wearStatusColor
} from './vehicleParts.js';

const STORAGE_PREFIX = 'hikland_vehicle_workshop_v1_';

export const WORKSHOP_CATALOG = OFFICIAL_VEHICLES.map(v => ({
  id: v.id,
  name: v.name,
  category: v.category,
  price: v.price,
  tag: v.tag,
  desc: v.desc
}));

const RIM_LABELS = {
  steel: 'Acero',
  sport: 'Deportivo',
  offroad: 'Todoterreno',
  racing: 'Racing',
  retro: 'Retro',
  gold: 'Dorado'
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function defaultState() {
  return {
    version: 1,
    unlocked: ['grandi10'],
    selectedId: 'grandi10',
    configs: {},
    upgrades: {}
  };
}

function makeWorkshopSignTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0d1424';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#ff595e';
  ctx.fillRect(14, 14, 484, 14);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TALLER HIKLAND', 256, 60);
  ctx.fillStyle = '#eef5ff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('AUTOS · RINES · CALAVERAS · 4x4 · TRÁILER', 256, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let stylesInjected = false;
function injectWorkshopStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-workshop-style';
  style.textContent = `
    .hk-ws-modal {
      position: fixed; inset: 0; z-index: 1850; display: flex; align-items: center; justify-content: center;
      padding: 14px; background: rgba(5, 10, 20, .86); backdrop-filter: blur(8px);
    }
    .hk-ws-modal.hidden { display: none; }
    .hk-ws-panel {
      width: min(1060px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(255, 209, 102, .5);
      background: linear-gradient(155deg, #121c30, #080e1a 72%, #10192b);
      box-shadow: 0 30px 90px rgba(0,0,0,.76); color: #eef4ff;
    }
    .hk-ws-head {
      display: flex; align-items: center; gap: 12px; padding: 14px 18px;
      border-bottom: 1px solid rgba(255,209,102,.22);
      background: radial-gradient(circle at 10% 0%, rgba(255,89,94,.16), transparent 55%);
    }
    .hk-ws-head small { display: block; color: #ffd166; font: 800 .56rem monospace; letter-spacing: .2em; }
    .hk-ws-head h2 { margin: 2px 0 0; font-size: 1.12rem; color: #fff; }
    .hk-ws-coins {
      margin-left: auto; padding: 6px 12px; border-radius: 999px;
      border: 1px solid rgba(125,255,174,.5); background: rgba(125,255,174,.12);
      color: #7dffae; font: 800 .68rem monospace;
    }
    .hk-ws-close {
      width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,.2);
      background: rgba(255,255,255,.06); color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-ws-layout {
      flex: 1; min-height: 0; display: flex; flex-direction: column;
      gap: 12px; padding: 12px 16px 16px; overflow-y: auto;
    }
    .hk-ws-cats { display: flex; flex-wrap: nowrap; gap: 5px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
    .hk-ws-cats::-webkit-scrollbar { display: none; }
    .hk-ws-carousel-wrap {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 10px; border-radius: 14px;
      border: 1px solid rgba(142,172,220,.24); background: rgba(6,10,20,.72);
    }
    .hk-ws-nav {
      flex: 0 0 auto; width: 38px; height: 68px; border-radius: 11px;
      border: 1px solid rgba(255,209,102,.32); background: rgba(255,209,102,.10);
      color: #fff3d6; font-size: 1.6rem; line-height: 1; cursor: pointer;
      transition: background .14s ease, border-color .14s ease;
    }
    .hk-ws-nav:hover { background: rgba(255,209,102,.24); border-color: #ffd166; }
    .hk-ws-list {
      flex: 1; min-width: 0; display: flex; flex-wrap: nowrap; gap: 9px;
      overflow-x: auto; overflow-y: hidden; scroll-snap-type: x proximity;
      scrollbar-width: none; -webkit-overflow-scrolling: touch; padding: 2px;
    }
    .hk-ws-list::-webkit-scrollbar { display: none; }
    .hk-ws-card {
      flex: 0 0 185px; scroll-snap-align: center;
      padding: 9px 11px; border-radius: 13px; border: 1px solid rgba(142,172,220,.24);
      background: rgba(255,255,255,.04); cursor: pointer; display: flex; flex-direction: column; gap: 4px;
      transition: border-color .14s ease, transform .12s ease, background .14s ease;
    }
    .hk-ws-card:hover { border-color: #ffd166; transform: translateY(-2px); }
    .hk-ws-card.selected { border-color: #5ee7ff; background: rgba(94,231,255,.14); box-shadow: 0 0 0 1px #5ee7ff; }
    .hk-ws-card.locked { opacity: .78; }
    .hk-ws-card-top { display: flex; justify-content: space-between; align-items: center; font: 800 .56rem monospace; }
    .hk-ws-badge-ok { color: #7dffae; }
    .hk-ws-badge-lock { color: #ffd166; }
    .hk-ws-card h4 { margin: 0; font-size: .84rem; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hk-ws-card small { font: 700 .56rem monospace; color: #9db6da; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hk-ws-counter { flex: 0 0 auto; min-width: 52px; text-align: center; font: 800 .64rem monospace; color: #ffd166; }
    .hk-ws-studio {
      padding: 14px; border-radius: 16px; border: 1px solid rgba(94,231,255,.28);
      background: rgba(8,14,26,.72); display: flex; flex-direction: column; gap: 11px;
    }
    .hk-ws-studio h3 { margin: 0; font-size: 1.02rem; color: #fff; }
    .hk-ws-studio p { margin: 0; font-size: .75rem; color: #bcd0ec; line-height: 1.4; }
    .hk-ws-bars { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
    @media (max-width: 680px) { .hk-ws-bars { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .hk-ws-bar-box { padding: 6px 8px; border-radius: 9px; background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.08); }
    .hk-ws-bar-head { display: flex; justify-content: space-between; font: 700 .56rem monospace; color: #b9cde8; margin-bottom: 4px; }
    .hk-ws-bar-head b { color: #ffd166; }
    .hk-ws-bar-track { height: 5px; border-radius: 999px; background: rgba(255,255,255,.09); overflow: hidden; }
    .hk-ws-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #5ee7ff, #ffd166); transition: width .2s ease; }
    .hk-ws-subtabs { display: flex; gap: 6px; }
    .hk-ws-subtab {
      flex: 1; padding: 7px 10px; border-radius: 10px; border: 1px solid rgba(142,172,220,.25);
      background: rgba(255,255,255,.04); color: #cde0ff; font: 800 .66rem monospace; cursor: pointer;
    }
    .hk-ws-subtab.active { border-color: #ffd166; background: rgba(255,209,102,.18); color: #fff6dc; }
    .hk-ws-parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; }
    .hk-ws-part {
      padding: 9px 10px; border-radius: 12px; border: 1px solid rgba(142,172,220,.22);
      background: rgba(255,255,255,.03); display: flex; flex-direction: column; gap: 6px;
    }
    .hk-ws-part-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: .78rem; color: #fff; font-weight: 700; }
    .hk-ws-part-tier { font: 800 .56rem monospace; color: #5ee7ff; padding: 2px 6px; border-radius: 999px; background: rgba(94,231,255,.12); }
    .hk-ws-wear-track { height: 6px; border-radius: 999px; background: rgba(255,255,255,.09); overflow: hidden; }
    .hk-ws-wear-fill { height: 100%; border-radius: 999px; transition: width .2s ease; }
    .hk-ws-part-acts { display: flex; gap: 6px; }
    .hk-ws-mini {
      flex: 1; padding: 6px 8px; border-radius: 8px; border: 1px solid rgba(94,231,255,.35);
      background: rgba(94,231,255,.10); color: #dcf8ff; font: 800 .60rem monospace; cursor: pointer;
    }
    .hk-ws-mini.repair { border-color: rgba(125,255,174,.42); background: rgba(125,255,174,.12); color: #caffdf; }
    .hk-ws-mini:disabled { opacity: .45; cursor: not-allowed; }
    .hk-ws-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .hk-ws-stat {
      padding: 7px 8px; border-radius: 10px; background: rgba(255,255,255,.04);
      border: 1px solid rgba(255,255,255,.08); font: 700 .58rem monospace; color: #9db6da;
    }
    .hk-ws-stat b { display: block; color: #ffd166; font-size: .78rem; margin-top: 2px; }
    .hk-ws-sec-label { font: 800 .6rem monospace; color: #5ee7ff; letter-spacing: .08em; margin-bottom: 5px; display: block; }
    .hk-ws-swatches { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .hk-ws-dot {
      width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgba(255,255,255,.25);
      cursor: pointer; padding: 0;
    }
    .hk-ws-dot.active { border-color: #7dffae; transform: scale(1.14); box-shadow: 0 0 0 2px rgba(125,255,174,.35); }
    .hk-ws-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .hk-ws-chip {
      padding: 6px 9px; border-radius: 9px; border: 1px solid rgba(142,172,220,.3);
      background: rgba(255,255,255,.04); color: #cfe0fb; font: 800 .6rem monospace; cursor: pointer;
    }
    .hk-ws-chip.active { border-color: #ffd166; background: rgba(255,209,102,.18); color: #fff2be; }
    .hk-ws-btn {
      padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(125,255,174,.6);
      background: rgba(125,255,174,.18); color: #c8ffe0; font: 800 .72rem monospace; cursor: pointer;
    }
    .hk-ws-btn:hover:not(:disabled) { background: rgba(125,255,174,.3); color: #fff; }
    .hk-ws-btn.buy { border-color: rgba(255,209,102,.7); background: rgba(255,209,102,.2); color: #fff0b8; }
    .hk-ws-btn:disabled { opacity: .45; cursor: default; }
  `;
  document.head.appendChild(style);
}

export class VehicleWorkshopSystem {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.seed = options.seed || 'hikland';
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.getPresets = options.getPresets || (() => []);
    this.getDraccoins = options.getDraccoins || (() => 0);
    this.spendDraccoins = options.spendDraccoins || (() => false);
    this.onSpawnVehicle = options.onSpawnVehicle || (() => null);
    this.onOpenCircularEconomy = options.onOpenCircularEconomy || null;
    this.coreEconomy = options.coreEconomy || null;
    this.onOpenCoreEconomy = options.onOpenCoreEconomy || null;
    this.onToast = options.onToast || (() => {});
    this.onClose = options.onClose || (() => {});

    this.state = this.load();
    this.group = new THREE.Group();
    this.group.name = 'hikland_physical_workshop';
    if (this.scene) this.scene.add(this.group);

    this.position = { x: 18, y: 0, z: 12 };
    this.deliverySpot = { x: 18, y: 0, z: 22, angle: 0 };
    this.colliders = [];
    this.turntable = null;
    this.previewModel = null;
    this._modal = null;
    this._activeCategory = 'all';
    this.opened = false;

    injectWorkshopStyles();
    this.placeNearSpawn(options.spawn || { x: 0, z: 0 });
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        const unlocked = Array.isArray(raw.unlocked) && raw.unlocked.length ? [...new Set(['grandi10', ...raw.unlocked])] : ['grandi10'];
        return {
          version: 1,
          unlocked,
          selectedId: raw.selectedId || 'grandi10',
          configs: raw.configs && typeof raw.configs === 'object' ? raw.configs : {},
          upgrades: raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {}
        };
      }
    } catch (e) { /* noop */ }
    return defaultState();
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  resetToDefault() {
    this.state = defaultState();
    this.save();
    this.refreshPreviewModel(this.state.selectedId);
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      this.resetToDefault();
      return;
    }
    const unlocked = Array.isArray(snapshot.unlocked) && snapshot.unlocked.length
      ? [...new Set(['grandi10', ...snapshot.unlocked])]
      : ['grandi10'];
    this.state = {
      version: 1,
      unlocked,
      selectedId: snapshot.selectedId || 'grandi10',
      configs: snapshot.configs && typeof snapshot.configs === 'object' ? snapshot.configs : {},
      upgrades: snapshot.upgrades && typeof snapshot.upgrades === 'object' ? snapshot.upgrades : {}
    };
    this.save();
    this.refreshPreviewModel(this.state.selectedId);
  }

  hasEfficiencyUpgrade(id) {
    return !!(this.state.upgrades && this.state.upgrades[id] && this.state.upgrades[id].efficiency);
  }

  installEfficiencyKit(id) {
    if (!this.isUnlocked(id)) return { ok: false, reason: 'Desbloquea primero este vehículo.' };
    if (this.hasEfficiencyUpgrade(id)) return { ok: false, reason: 'Este vehículo ya tiene instalado el Kit de Eficiencia.' };
    if (!this.coreEconomy || !this.coreEconomy.consumeItem('kit_eficiencia', 1)) {
      return { ok: false, reason: 'Necesitas 1× Kit de Eficiencia y Turbo (fabrícalo en el Banco del Mecánico · tecla 7).' };
    }
    if (!this.state.upgrades) this.state.upgrades = {};
    this.state.upgrades[id] = { ...(this.state.upgrades[id] || {}), efficiency: true };
    this.coreEconomy.addProfessionXp('mecanico', 16);
    this.save();
    const item = this.getCatalogItem(id);
    const b = this.coreEconomy.getMechanicEfficiencyBonuses
      ? this.coreEconomy.getMechanicEfficiencyBonuses()
      : { speedMult: 1.12, burnMult: 0.75 };
    const spdPct = Math.round((b.speedMult - 1) * 100);
    const gasPct = Math.round((1 - b.burnMult) * 100);
    this.onToast('🔋 ¡Mejora Mecánica Instalada!', `${item.name} ahora tiene +${spdPct}% velocidad y -${gasPct}% consumo de combustible.`);
    return { ok: true };
  }

  isUnlocked(id) {
    return this.state.unlocked.includes(id);
  }

  getCatalogItem(id) {
    return WORKSHOP_CATALOG.find((c) => c.id === id) || WORKSHOP_CATALOG[0];
  }

  getPresetById(id) {
    const list = this.getPresets() || [];
    return list.find((p) => p.id === id)
      || OFFICIAL_VEHICLES.find((p) => p.id === id)
      || list.find((p) => p.bodyStyle === id)
      || OFFICIAL_VEHICLES[0];
  }

  getVehicleConfig(id) {
    const preset = this.getPresetById(id);
    const saved = this.state.configs[id] || {};
    return {
      color: saved.color || preset.color || '#2a9df4',
      accentColor: saved.accentColor || preset.accentColor || '#1e2430',
      rimId: saved.rimId || preset.rimId || 'sport',
      rimColor: saved.rimColor || preset.rimColor || '#c8d0d8',
      taillightShape: saved.taillightShape || preset.taillightShape || (id === 'mustang' ? 'tribar' : 'classic'),
      taillightColor: saved.taillightColor || preset.taillightColor || '#ff2424',
      parts: normalizePartsState(saved.parts)
    };
  }

  getVehicleParts(id) {
    return normalizePartsState((this.state.configs[id] && this.state.configs[id].parts) || null);
  }

  syncVehicleWear(id, parts) {
    if (!id || !parts) return;
    const cur = this.getVehicleConfig(id);
    const norm = normalizePartsState(parts);
    // Preserva los tiers guardados en el taller y actualiza el desgaste actual
    cur.parts = { tiers: { ...cur.parts.tiers, ...norm.tiers }, wear: { ...norm.wear } };
    this.state.configs[id] = cur;
    this.save();
  }

  repairVehiclePart(id, partId = 'all') {
    if (!this.isUnlocked(id)) return { ok: false, reason: 'Desbloquea primero este vehículo.' };
    const parts = this.getVehicleParts(id);
    const cost = partId === 'all' ? getRepairAllCost(parts) : getRepairCost(parts, partId);
    if (cost <= 0) return { ok: true, cost: 0 };
    if (this.getDraccoins() < cost) return { ok: false, reason: `Necesitas ${cost} D para reparar.` };
    if (!this.spendDraccoins(cost)) return { ok: false, reason: 'No se pudo completar el cobro.' };
    const next = repairPart(parts, partId);
    this.updateVehicleConfig(id, { parts: next });
    const label = partId === 'all' ? 'todas las piezas' : (VEHICLE_PARTS[partId] ? VEHICLE_PARTS[partId].name : partId);
    this.onToast('🔧 Reparación lista', `Se reparó ${label} por ${cost} D.`);
    return { ok: true, cost, parts: next };
  }

  upgradeVehiclePart(id, partId) {
    if (!this.isUnlocked(id)) return { ok: false, reason: 'Desbloquea primero este vehículo.' };
    const parts = this.getVehicleParts(id);
    const info = getUpgradeInfo(parts, partId);
    if (!info || info.maxed) return { ok: false, reason: 'Esta pieza ya está en el nivel máximo (Tier 4).' };
    const cost = info.next.price;
    if (this.getDraccoins() < cost) return { ok: false, reason: `Necesitas ${cost} D para instalar ${info.next.name}.` };
    if (!this.spendDraccoins(cost)) return { ok: false, reason: 'No se pudo completar el cobro.' };
    const next = normalizePartsState(parts);
    next.tiers[partId] = info.curIdx + 1;
    next.wear[partId] = 100; // pieza nueva viene al 100%
    this.updateVehicleConfig(id, { parts: next });
    if (this.coreEconomy && this.coreEconomy.addProfessionXp) this.coreEconomy.addProfessionXp('mecanico', 10);
    this.onToast(`⚡ ${info.part.name} · Tier ${info.next.tier}`, `Instalado: ${info.next.name} (-${cost} D).`);
    return { ok: true, cost, parts: next };
  }

  updateVehicleConfig(id, patch) {
    const cur = this.getVehicleConfig(id);
    this.state.configs[id] = { ...cur, ...patch };
    this.save();
    this.refreshPreviewModel(id);
    return this.state.configs[id];
  }

  buyVehicle(id) {
    if (this.isUnlocked(id)) return { ok: true, already: true };
    const item = this.getCatalogItem(id);
    if (!item) return { ok: false, reason: 'Vehículo no encontrado.' };
    const req = this.coreEconomy && this.coreEconomy.getVehicleRequirement
      ? this.coreEconomy.getVehicleRequirement(id)
      : null;
    if (req && !req.satisfied) {
      return {
        ok: false,
        reason: `Requiere ${req.qty}× ${req.item.name} (fabrícalo en Minero → Herrero → Mecánico o cómpralo en el Mercado Vivo).`
      };
    }
    const discRatio = req ? (req.totalDiscountRatio != null ? req.totalDiscountRatio : (req.discountRatio || 0)) : 0;
    const effectivePrice = req ? Math.round(item.price * (1 - discRatio)) : item.price;
    if (effectivePrice > 0 && !this.spendDraccoins(effectivePrice)) {
      return { ok: false, reason: `Necesitas ${effectivePrice} Draccoins para ensamblar ${item.name}.` };
    }
    if (req && this.coreEconomy) this.coreEconomy.consumeVehicleRequirement(id);
    this.state.unlocked.push(id);
    this.state.selectedId = id;
    this.save();
    this.refreshPreviewModel(id);
    this.onToast('¡Vehículo ensamblado!', `${item.name} ya es tuyo en el Taller Hikland${req ? ` (con ${req.item.name})` : ''}.`);
    return { ok: true, item, effectivePrice, usedComponent: req ? req.item : null };
  }

  // Ubica el taller físico cerca del spawn evitando calles y agua
  placeNearSpawn(spawn = { x: 0, z: 0 }) {
    const sx = Number(spawn.x) || 0;
    const sz = Number(spawn.z) || 0;
    const offsets = [
      [18, 10], [-18, 10], [18, -14], [-18, -14],
      [24, 0], [-24, 0], [0, 22], [0, -22], [26, 16], [-26, 16]
    ];
    let best = { x: sx + 18, z: sz + 10, score: -1e9 };
    for (const [ox, oz] of offsets) {
      const cx = sx + ox;
      const cz = sz + oz;
      const y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(cx, cz) : 0;
      const roadMask = this.terrain && this.terrain.roadMask ? this.terrain.roadMask(cx, cz) : 0;
      const roadDist = this.terrain && this.terrain.roadDistance ? this.terrain.roadDistance(cx, cz) : 12;
      let score = 0;
      if (y < 0.8) score -= 500;
      if (roadMask > 0.05) score -= 200;
      if (roadDist < 8) score -= 120;
      // Preferir terreno plano
      if (this.terrain && this.terrain.heightAt) {
        const slope = Math.abs(this.terrain.heightAt(cx + 5, cz) - y) + Math.abs(this.terrain.heightAt(cx, cz + 5) - y);
        score -= slope * 25;
      }
      if (score > best.score) best = { x: cx, z: cz, score };
    }
    const groundY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(best.x, best.z) : 0;
    this.position = { x: best.x, y: groundY, z: best.z };
    const delZ = best.z + 9.2;
    const delY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(best.x, delZ) : groundY;
    this.deliverySpot = { x: best.x, y: delY, z: delZ, angle: 0 };
    this._buildPhysicalWorkshop();
  }

  _buildPhysicalWorkshop() {
    while (this.group.children.length) this.group.remove(this.group.children[0]);
    this.colliders = [];
    const { x, y, z } = this.position;
    this.group.position.set(x, y, z);

    const concreteMat = new THREE.MeshLambertMaterial({ color: 0x5c6470 });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x263144 });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xd9383a });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xffd166 });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x1b2333 });
    const metalMat = new THREE.MeshLambertMaterial({ color: 0x9aa6b5 });

    // Plataforma de concreto con rampa suave
    const pad = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.36, 12.0), concreteMat);
    pad.position.set(0, 0.14, 1.0);
    pad.receiveShadow = true;
    this.group.add(pad);

    // Paredes trasera y laterales de la nave del taller (frente abierto para ver el carro exhibido)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 5.2, 0.45), wallMat);
    backWall.position.set(0, 2.75, -4.4);
    backWall.castShadow = true;
    this.group.add(backWall);

    for (const sx of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 9.2), wallMat);
      sideWall.position.set(sx * 6.4, 2.75, 0.0);
      sideWall.castShadow = true;
      this.group.add(sideWall);
      // Columnas frontales con franja roja
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 5.3, 0.62), trimMat);
      col.position.set(sx * 6.4, 2.8, 4.5);
      this.group.add(col);
    }

    // Techo y marquesina frontal con letrero TALLER HIKLAND
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.45, 10.6), roofMat);
    roof.position.set(0, 5.55, 0.3);
    roof.castShadow = true;
    this.group.add(roof);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.35, 0.45), trimMat);
    fascia.position.set(0, 5.35, 5.45);
    this.group.add(fascia);

    const signTex = makeWorkshopSignTexture();
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.8, 0.25),
      new THREE.MeshBasicMaterial({ color: 0x111827 })
    );
    signBoard.position.set(0, 6.75, 5.35);
    this.group.add(signBoard);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 1.65),
      signTex ? new THREE.MeshBasicMaterial({ map: signTex }) : goldMat
    );
    signFace.position.set(0, 6.75, 5.5);
    this.group.add(signFace);

    // Herramientas / gabinetes mecánicos en los laterales interiores
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.85), trimMat);
    cabinet.position.set(-4.6, 0.98, -3.5);
    this.group.add(cabinet);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 0.9), metalMat);
    bench.position.set(4.3, 0.82, -3.5);
    this.group.add(bench);

    // Plataforma giratoria central para exhibir el auto seleccionado en 3D
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.45, 0.22, 24), roofMat);
    dais.position.set(0, 0.42, 0.2);
    this.group.add(dais);
    const daisRing = new THREE.Mesh(
      new THREE.RingGeometry(3.15, 3.36, 28),
      new THREE.MeshBasicMaterial({ color: 0x5ee7ff, side: THREE.DoubleSide })
    );
    daisRing.rotation.x = -Math.PI / 2;
    daisRing.position.set(0, 0.54, 0.2);
    this.group.add(daisRing);

    this.turntable = new THREE.Group();
    this.turntable.position.set(0, 0.54, 0.2);
    this.group.add(this.turntable);

    // Aro interactivo en la entrada del taller
    const entryRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
    );
    entryRing.rotation.x = -Math.PI / 2;
    entryRing.position.set(0, 0.35, 5.8);
    this.group.add(entryRing);

    // Colisionadores de las 3 paredes (frente y plataforma abiertos para caminar)
    const addBox = (lx, ly, lz, hx, hy, hz) => {
      this.colliders.push({
        min: new THREE.Vector3(x + lx - hx, y + ly - hy, z + lz - hz),
        max: new THREE.Vector3(x + lx + hx, y + ly + hy, z + lz + hz)
      });
    };
    addBox(0, 2.75, -4.4, 6.7, 2.7, 0.35);
    addBox(-6.4, 2.75, 0, 0.35, 2.7, 4.7);
    addBox(6.4, 2.75, 0, 0.35, 2.7, 4.7);

    this.refreshPreviewModel(this.state.selectedId || 'grandi10');
  }

  refreshPreviewModel(id) {
    if (!this.turntable) return;
    while (this.turntable.children.length) {
      const ch = this.turntable.children[0];
      this.turntable.remove(ch);
      ch.traverse((o) => {
        if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      });
    }
    const preset = this.getPresetById(id);
    const cfg = this.getVehicleConfig(id);
    try {
      const model = createVehicle(THREE, {
        ...preset,
        ...cfg,
        bodyStyle: preset.bodyStyle || id
      });
      const bs = preset.bodyStyle || id;
      const sc = bs === 'truck' ? 0.54 : (bs === 'schoolbus' || bs === 'bus_coach' || bs === 'monster' || bs === 'cargo_truck' ? 0.68 : 0.86);
      model.scale.setScalar(sc);
      if (model.userData && model.userData.setLights) model.userData.setLights(true, false, false);
      this.turntable.add(model);
      this.previewModel = model;
    } catch (e) { /* noop */ }
  }

  isNearWorkshop(px, pz, maxDist = 11.5) {
    const dx = px - this.position.x;
    const dz = pz - (this.position.z + 5.2);
    return (dx * dx + dz * dz) <= maxDist * maxDist || Math.hypot(px - this.position.x, pz - this.position.z) <= maxDist;
  }

  getMapLandmark() {
    return {
      id: 'physical_workshop',
      name: '🔧 Taller Hikland (Vehículos)',
      x: this.position.x,
      z: this.position.z,
      color: '#ff595e',
      region: 'Spawn',
      wonder: false
    };
  }

  update(dt) {
    if (this.turntable) {
      this.turntable.rotation.y += (Number(dt) || 0.016) * 0.45;
    }
  }

  _ensureModal() {
    if (this._modal) return this._modal;
    const modal = document.createElement('div');
    modal.id = 'hikland-workshop-modal';
    modal.className = 'hk-ws-modal hidden';
    modal.innerHTML = `<div class="hk-ws-panel">
      <div class="hk-ws-head">
        <div>
          <small>TALLER FÍSICO HIKLAND · ${WORKSHOP_CATALOG.length} VEHÍCULOS</small>
          <h2>Taller y Personalización de Vehículos</h2>
        </div>
        <span class="hk-ws-coins" id="hk-ws-coins">0 D</span>
        <button type="button" class="hk-ws-close" id="hk-ws-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-ws-layout" id="hk-ws-layout"></div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });
    modal.querySelector('#hk-ws-close').addEventListener('click', () => this.closeModal());
    document.body.appendChild(modal);
    this._modal = modal;
    return modal;
  }

  openModal(focusId = null) {
    if (focusId && this.getCatalogItem(focusId)) this.state.selectedId = focusId;
    const modal = this._ensureModal();
    modal.classList.remove('hidden');
    this.opened = true;
    this.renderModal();
  }

  closeModal() {
    if (!this._modal) return;
    this._modal.classList.add('hidden');
    this.opened = false;
    this.onClose();
  }

  renderModal() {
    if (!this._modal) return;
    const coinsEl = this._modal.querySelector('#hk-ws-coins');
    const coins = Math.round(this.getDraccoins());
    if (coinsEl) coinsEl.textContent = coins + ' D';

    const selId = this.state.selectedId || 'grandi10';
    const item = this.getCatalogItem(selId);
    const preset = this.getPresetById(selId);
    const unlocked = this.isUnlocked(selId);
    const cfg = this.getVehicleConfig(selId);
    this.refreshPreviewModel(selId);

    const cat = this._activeCategory || 'all';
    const filteredList = cat === 'all' ? WORKSHOP_CATALOG : WORKSHOP_CATALOG.filter(v => v.category === cat);
    const activeFilteredIdx = filteredList.findIndex(v => v.id === selId);
    const catTabsHtml = `<div class="hk-ws-cats">
      ${VEHICLE_CATEGORIES.map(c => `<button type="button" class="hk-ws-chip ${cat === c.id ? 'active' : ''}" data-ws-cat="${esc(c.id)}">${esc(c.label)}</button>`).join('')}
    </div>`;
    const listHtml = filteredList.map((v) => {
      const idx = WORKSHOP_CATALOG.indexOf(v);
      const own = this.isUnlocked(v.id);
      const isSel = v.id === selId;
      return `<div class="hk-ws-card ${isSel ? 'selected' : ''} ${own ? '' : 'locked'}" data-ws-pick="${v.id}">
        <div class="hk-ws-card-top">
          <span>#${idx + 1}</span>
          <span class="${own ? 'hk-ws-badge-ok' : 'hk-ws-badge-lock'}">${own ? '✓ DESBLOQUEADO' : `🔒 ${v.price} D`}</span>
        </div>
        <h4>${esc(v.name)}</h4>
        <small>${esc(v.tag)}</small>
      </div>`;
    }).join('');

    const swatches = getPaintSwatches();
    const rimIds = getRimCatalog();
    const rimColors = getRimColors();
    const tailShapes = getTaillightShapes();
    const tailColors = getTaillightColors();

    const parts = this.getVehicleParts(selId);
    const overallHp = computeOverallHealth(parts);
    const repairAllCost = getRepairAllCost(parts);
    const stats = computeDisplayStats(preset, parts);
    const studioTab = this._studioTab || 'parts';

    const barsHtml = `<div class="hk-ws-bars">
      ${[
        ['VELOCIDAD', stats.velocidad],
        ['CONTROL', stats.control],
        ['RENDIMIENTO', stats.rendimiento],
        ['RESISTENCIA', stats.resistencia],
        ['SUSPENSIÓN', stats.suspension]
      ].map(([lbl, val]) => `<div class="hk-ws-bar-box">
        <div class="hk-ws-bar-head"><span>${lbl}</span><b>${val}</b></div>
        <div class="hk-ws-bar-track"><div class="hk-ws-bar-fill" style="width:${val}%"></div></div>
      </div>`).join('')}
    </div>`;

    const partsHtml = `
      ${repairAllCost > 0 && unlocked ? `<button type="button" class="hk-ws-btn" id="hk-ws-repair-all" style="border-color:rgba(125,255,174,.55);background:rgba(125,255,174,.14);color:#caffdf;">
        🔧 Reparar todas las piezas dañadas · ${repairAllCost} D (15% desc. · Integridad ${overallHp}%)
      </button>` : ''}
      <div class="hk-ws-parts">
        ${PART_IDS.map((pid) => {
          const info = getUpgradeInfo(parts, pid);
          const wear = Math.round(parts.wear[pid] ?? 100);
          const repCost = getRepairCost(parts, pid);
          const col = wearStatusColor(wear);
          return `<div class="hk-ws-part">
            <div class="hk-ws-part-top">
              <span>${info.part.icon} ${esc(info.part.name)}</span>
              <span class="hk-ws-part-tier">T${info.current.tier} · ${esc(info.current.name)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;font:700 .56rem monospace;color:#9db6da;">
              <span>${esc(info.part.statLabel)}</span>
              <b style="color:${col}">${wear}%</b>
            </div>
            <div class="hk-ws-wear-track"><div class="hk-ws-wear-fill" style="width:${wear}%;background:${col}"></div></div>
            <div class="hk-ws-part-acts">
              ${repCost > 0
                ? `<button type="button" class="hk-ws-mini repair" data-ws-repair="${pid}" ${unlocked && coins >= repCost ? '' : 'disabled'}>Reparar ${repCost} D</button>`
                : `<button type="button" class="hk-ws-mini repair" disabled>✓ Intacta</button>`}
              ${info.next
                ? `<button type="button" class="hk-ws-mini" data-ws-upgrade="${pid}" ${unlocked && coins >= info.next.price ? '' : 'disabled'}>⬆ T${info.next.tier} ${esc(info.next.name)} · ${info.next.price} D</button>`
                : `<button type="button" class="hk-ws-mini" disabled>★ MAX (T4)</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>
    `;

    const customHtml = `
      <div>
        <span class="hk-ws-sec-label">COLOR DE CARROCERÍA</span>
        <div class="hk-ws-swatches">
          ${swatches.map((hex) => `<button type="button" class="hk-ws-dot ${cfg.color.toLowerCase() === hex.toLowerCase() ? 'active' : ''}" style="background:${hex}" data-ws-color="${hex}" ${unlocked ? '' : 'disabled'}></button>`).join('')}
          <input type="color" id="hk-ws-custom-color" value="${esc(cfg.color)}" ${unlocked ? '' : 'disabled'} title="Color personalizado" style="width:28px;height:26px;border:none;background:none;cursor:pointer;" />
        </div>
      </div>
      <div>
        <span class="hk-ws-sec-label">COLOR SECUNDARIO / FRANJAS</span>
        <div class="hk-ws-swatches">
          ${swatches.slice(0, 10).map((hex) => `<button type="button" class="hk-ws-dot ${cfg.accentColor.toLowerCase() === hex.toLowerCase() ? 'active' : ''}" style="background:${hex}" data-ws-accent="${hex}" ${unlocked ? '' : 'disabled'}></button>`).join('')}
        </div>
      </div>
      <div>
        <span class="hk-ws-sec-label">RINES (MODELO 3D)</span>
        <div class="hk-ws-chips">
          ${rimIds.map((rid) => `<button type="button" class="hk-ws-chip ${cfg.rimId === rid ? 'active' : ''}" data-ws-rim="${rid}" ${unlocked ? '' : 'disabled'}>${esc(RIM_LABELS[rid] || rid)}</button>`).join('')}
        </div>
      </div>
      <div>
        <span class="hk-ws-sec-label">COLOR DE RINES</span>
        <div class="hk-ws-swatches">
          ${rimColors.map((rc) => `<button type="button" class="hk-ws-dot ${cfg.rimColor.toLowerCase() === rc.hex.toLowerCase() ? 'active' : ''}" style="background:${rc.hex}" title="${esc(rc.name)}" data-ws-rim-col="${rc.hex}" ${unlocked ? '' : 'disabled'}></button>`).join('')}
        </div>
      </div>
      <div>
        <span class="hk-ws-sec-label">CALAVERAS (FORMA DE LUZ TRASERA)</span>
        <div class="hk-ws-chips">
          ${tailShapes.map((ts) => `<button type="button" class="hk-ws-chip ${cfg.taillightShape === ts.id ? 'active' : ''}" data-ws-tail-shape="${ts.id}" ${unlocked ? '' : 'disabled'}>${esc(ts.name)}</button>`).join('')}
        </div>
      </div>
      <div>
        <span class="hk-ws-sec-label">COLOR DE LUZ DE CALAVERAS</span>
        <div class="hk-ws-swatches">
          ${tailColors.map((tc) => `<button type="button" class="hk-ws-dot ${cfg.taillightColor.toLowerCase() === tc.hex.toLowerCase() ? 'active' : ''}" style="background:${tc.hex};box-shadow:0 0 8px ${tc.hex}88;" title="${esc(tc.name)}" data-ws-tail-col="${tc.hex}" ${unlocked ? '' : 'disabled'}></button>`).join('')}
        </div>
      </div>
    `;

    const req = (!unlocked && this.coreEconomy && this.coreEconomy.getVehicleRequirement)
      ? this.coreEconomy.getVehicleRequirement(selId)
      : null;
    const discRatio = req ? (req.totalDiscountRatio != null ? req.totalDiscountRatio : (req.discountRatio || 0)) : 0;
    const discPct = Math.round(discRatio * 100);
    const mechExtraPct = req && req.mechanicBonusDiscount ? Math.round(req.mechanicBonusDiscount * 100) : 0;
    const effPrice = req ? Math.round(item.price * (1 - discRatio)) : item.price;
    const reqBanner = req
      ? `<div style="padding:8px 10px;border-radius:10px;border:1px solid ${req.satisfied ? 'rgba(125,255,174,.55)' : 'rgba(255,209,102,.45)'};background:${req.satisfied ? 'rgba(125,255,174,.10)' : 'rgba(255,209,102,.08)'};font-size:.72rem;color:#eef5ff;">
          <b>🔧 Cadena Minero → Herrero → Mecánico:</b> Requiere <b>${req.qty}× ${esc(req.item.icon + ' ' + req.item.name)}</b> (tienes ${req.have}/${req.qty}) · <i>${discPct}% descuento de ensamblaje${mechExtraPct > 0 ? ` (incl. +${mechExtraPct}% bono Mecánico)` : ''} (${effPrice} D en vez de ${item.price} D)</i>
        </div>`
      : '';
    const hasEff = this.hasEfficiencyUpgrade(selId);
    const effBonuses = (hasEff && this.coreEconomy && this.coreEconomy.getMechanicEfficiencyBonuses)
      ? this.coreEconomy.getMechanicEfficiencyBonuses()
      : { speedMult: 1.12, burnMult: 0.75, capacityMult: 1.25 };
    const effSpdPct = Math.round((effBonuses.speedMult - 1) * 100);
    const effGasPct = Math.round((1 - effBonuses.burnMult) * 100);
    const kitQty = this.coreEconomy ? this.coreEconomy.getQty('kit_eficiencia') : 0;
    const upgradeBtn = unlocked
      ? (hasEff
        ? `<div style="padding:6px 10px;border-radius:9px;border:1px solid rgba(125,255,174,.45);background:rgba(125,255,174,.10);color:#b7ffd3;font:800 .66rem monospace;">🔋 KIT DE EFICIENCIA INSTALADO (+${effSpdPct}% velocidad · -${effGasPct}% gasolina)</div>`
        : `<button type="button" class="hk-ws-btn" id="hk-ws-install-kit" ${kitQty > 0 ? '' : 'disabled'} style="border-color:rgba(94,231,255,.5);background:rgba(94,231,255,.12);color:#c8f7ff;">
            🔋 ${kitQty > 0 ? `Instalar Kit de Eficiencia (${kitQty} disponible)` : 'Instalar Kit de Eficiencia (fabrícalo en Banco Mecánico · tecla 7)'}
          </button>`)
      : '';

    const canBuy = coins >= effPrice && (!req || req.satisfied);
    const needsRepairToDrive = unlocked && overallHp <= 10;
    const actionHtml = unlocked
      ? (needsRepairToDrive
        ? `<button type="button" class="hk-ws-btn buy" id="hk-ws-repair-drive">💥 Vehículo destruido · Reparar todo y sacar (${repairAllCost} D)</button>${upgradeBtn}`
        : `<button type="button" class="hk-ws-btn" id="hk-ws-spawn">🚗 Sacar ${esc(item.name)} del taller (tanque lleno · ${overallHp}% integridad)</button>${upgradeBtn}`)
      : `${reqBanner}<button type="button" class="hk-ws-btn buy" id="hk-ws-buy" ${canBuy ? '' : 'disabled'}>
          ${req && !req.satisfied
            ? `🔧 Falta ${req.item.name} (${req.have}/${req.qty})`
            : (coins < effPrice
              ? `🔒 Necesitas ${effPrice} D (tienes ${coins} D)`
              : `🔓 Ensamblar y desbloquear · ${effPrice} D${req ? ` + 1× ${req.item.name}` : ''}`)}
        </button>`;

    const layout = this._modal.querySelector('#hk-ws-layout');
    const counterText = filteredList.length ? `${activeFilteredIdx >= 0 ? activeFilteredIdx + 1 : '–'} / ${filteredList.length}` : '0 / 0';
    layout.innerHTML = `
      ${catTabsHtml}
      <div class="hk-ws-carousel-wrap" aria-label="Carrusel de vehículos">
        <button type="button" class="hk-ws-nav" id="hk-ws-prev" title="Vehículo anterior (←)" aria-label="Anterior">‹</button>
        <div class="hk-ws-list" id="hk-ws-track">${listHtml}</div>
        <button type="button" class="hk-ws-nav" id="hk-ws-next" title="Siguiente vehículo (→)" aria-label="Siguiente">›</button>
        <span class="hk-ws-counter">${counterText}</span>
      </div>
      <div class="hk-ws-studio">
        <div>
          <span style="font:800 .58rem monospace;color:#ffd166;">${esc(item.tag)} · ${unlocked ? 'DISPONIBLE' : `BLOQUEADO · ${effPrice} D`}</span>
          <h3>${esc(item.name)}</h3>
          <p>${esc(item.desc)}</p>
        </div>
        ${barsHtml}
        <div class="hk-ws-subtabs">
          <button type="button" class="hk-ws-subtab ${studioTab === 'parts' ? 'active' : ''}" data-ws-tab="parts">🔧 Partes y Reparación (${overallHp}%)</button>
          <button type="button" class="hk-ws-subtab ${studioTab === 'paint' ? 'active' : ''}" data-ws-tab="paint">🎨 Pintura, Rines y Luces</button>
        </div>
        ${studioTab === 'parts' ? partsHtml : customHtml}
        ${actionHtml}
        ${this.onOpenCoreEconomy ? `<button type="button" class="hk-ws-btn" id="hk-ws-core-econ" style="margin-top:6px;border-color:rgba(255,209,102,.55);background:linear-gradient(135deg,rgba(255,209,102,.18),rgba(94,231,255,.10));color:#fff0bd;">⚒️ Abrir Forja del Herrero, Banco Mecánico y Mercado Vivo (Tecla 7)</button>` : ''}
        ${this.onOpenCircularEconomy ? `<button type="button" class="hk-ws-btn" id="hk-ws-circular" style="margin-top:6px;border-color:rgba(125,255,174,.55);background:linear-gradient(135deg,rgba(125,255,174,.18),rgba(94,231,255,.12));color:#d8ffe9;">♻️ Misiones de Carga y Economía Circular (Decenio 10 Años)</button>` : ''}
      </div>
    `;

    layout.querySelectorAll('[data-ws-cat]').forEach((el) => {
      el.addEventListener('click', () => {
        this._activeCategory = el.dataset.wsCat || 'all';
        const nextList = this._activeCategory === 'all' ? WORKSHOP_CATALOG : WORKSHOP_CATALOG.filter(v => v.category === this._activeCategory);
        if (nextList.length && !nextList.some(v => v.id === this.state.selectedId)) {
          this.state.selectedId = nextList[0].id;
          this.save();
        }
        this.renderModal();
      });
    });
    const stepWs = (dir) => {
      if (!filteredList.length) return;
      const cur = filteredList.findIndex(v => v.id === this.state.selectedId);
      const next = cur < 0 ? (dir > 0 ? 0 : filteredList.length - 1) : (cur + dir + filteredList.length) % filteredList.length;
      this.state.selectedId = filteredList[next].id;
      this.save();
      this.renderModal();
    };
    const prevBtn = layout.querySelector('#hk-ws-prev');
    const nextBtn = layout.querySelector('#hk-ws-next');
    if (prevBtn) prevBtn.addEventListener('click', () => stepWs(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepWs(1));
    const track = layout.querySelector('#hk-ws-track');
    if (track) {
      track.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          track.scrollBy({ left: e.deltaY, behavior: 'auto' });
        }
      }, { passive: false });
      const selCard = track.querySelector('.hk-ws-card.selected');
      if (selCard) {
        requestAnimationFrame(() => {
          const left = selCard.offsetLeft - (track.clientWidth - selCard.offsetWidth) / 2;
          track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        });
      }
    }
    this._stepWs = stepWs;
    if (!this._keyHandler) {
      this._keyHandler = (e) => {
        if (!this.opened) return;
        const tag = (e.target && e.target.tagName) || '';
        if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); if (this._stepWs) this._stepWs(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); if (this._stepWs) this._stepWs(1); }
      };
      window.addEventListener('keydown', this._keyHandler);
    }
    layout.querySelectorAll('[data-ws-pick]').forEach((el) => {
      el.addEventListener('click', () => {
        this.state.selectedId = el.dataset.wsPick;
        this.save();
        this.renderModal();
      });
    });
    layout.querySelectorAll('[data-ws-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        this._studioTab = el.dataset.wsTab || 'parts';
        this.renderModal();
      });
    });
    const repAllBtn = layout.querySelector('#hk-ws-repair-all');
    if (repAllBtn) {
      repAllBtn.addEventListener('click', () => {
        const res = this.repairVehiclePart(selId, 'all');
        if (!res.ok) this.onToast('Taller Hikland', res.reason);
        this.renderModal();
      });
    }
    const repDriveBtn = layout.querySelector('#hk-ws-repair-drive');
    if (repDriveBtn) {
      repDriveBtn.addEventListener('click', () => {
        const res = this.repairVehiclePart(selId, 'all');
        if (!res.ok) { this.onToast('Taller Hikland', res.reason); return; }
        this.renderModal();
      });
    }
    layout.querySelectorAll('[data-ws-repair]').forEach((el) => {
      el.addEventListener('click', () => {
        const res = this.repairVehiclePart(selId, el.dataset.wsRepair);
        if (!res.ok) this.onToast('Taller Hikland', res.reason);
        this.renderModal();
      });
    });
    layout.querySelectorAll('[data-ws-upgrade]').forEach((el) => {
      el.addEventListener('click', () => {
        const res = this.upgradeVehiclePart(selId, el.dataset.wsUpgrade);
        if (!res.ok) this.onToast('Taller Hikland', res.reason);
        this.renderModal();
      });
    });
    layout.querySelectorAll('[data-ws-color]').forEach((el) => {
      el.addEventListener('click', () => { this.updateVehicleConfig(selId, { color: el.dataset.wsColor }); this.renderModal(); });
    });
    const picker = layout.querySelector('#hk-ws-custom-color');
    if (picker) {
      picker.addEventListener('input', () => { this.updateVehicleConfig(selId, { color: picker.value }); });
    }
    layout.querySelectorAll('[data-ws-accent]').forEach((el) => {
      el.addEventListener('click', () => { this.updateVehicleConfig(selId, { accentColor: el.dataset.wsAccent }); this.renderModal(); });
    });
    layout.querySelectorAll('[data-ws-rim]').forEach((el) => {
      el.addEventListener('click', () => { this.updateVehicleConfig(selId, { rimId: el.dataset.wsRim }); this.renderModal(); });
    });
    layout.querySelectorAll('[data-ws-rim-col]').forEach((el) => {
      el.addEventListener('click', () => { this.updateVehicleConfig(selId, { rimColor: el.dataset.wsRimCol }); this.renderModal(); });
    });
    layout.querySelectorAll('[data-ws-tail-shape]').forEach((el) => {
      el.addEventListener('click', () => { this.updateVehicleConfig(selId, { taillightShape: el.dataset.wsTailShape }); this.renderModal(); });
    });
    layout.querySelectorAll('[data-ws-tail-col]').forEach((el) => {
      el.addEventListener('click', () => { this.updateVehicleConfig(selId, { taillightColor: el.dataset.wsTailCol }); this.renderModal(); });
    });

    const buyBtn = layout.querySelector('#hk-ws-buy');
    if (buyBtn) {
      buyBtn.addEventListener('click', () => {
        const res = this.buyVehicle(selId);
        if (!res.ok) this.onToast('Taller Hikland', res.reason);
        this.renderModal();
      });
    }
    const spawnBtn = layout.querySelector('#hk-ws-spawn');
    if (spawnBtn) {
      spawnBtn.addEventListener('click', () => {
        const latestCfg = this.getVehicleConfig(selId);
        const latestPreset = this.getPresetById(selId);
        const effUp = this.hasEfficiencyUpgrade(selId);
        const effB = (effUp && this.coreEconomy && this.coreEconomy.getMechanicEfficiencyBonuses)
          ? this.coreEconomy.getMechanicEfficiencyBonuses()
          : { speedMult: 1.12, burnMult: 0.75, capacityMult: 1.25 };
        this.onSpawnVehicle({
          ...latestPreset,
          ...latestCfg,
          parts: this.getVehicleParts(selId),
          maxSpeed: (latestPreset.maxSpeed || 30) * (effUp ? effB.speedMult : 1),
          burnRate: (latestPreset.burnRate || 0.85) * (effUp ? effB.burnMult : 1),
          capacity: (latestPreset.capacity || 60) * (effUp ? effB.capacityMult : 1),
          id: selId,
          presetId: selId,
          bodyStyle: latestPreset.bodyStyle || selId
        }, this.deliverySpot);
        this.onToast('¡Vehículo listo!', `${item.name} te espera afuera del Taller Hikland con tanque lleno${effUp ? ' (Kit de Eficiencia activo)' : ''} (pulsa F para subir).`);
        this.closeModal();
      });
    }
    const kitBtn = layout.querySelector('#hk-ws-install-kit');
    if (kitBtn) {
      kitBtn.addEventListener('click', () => {
        const res = this.installEfficiencyKit(selId);
        if (!res.ok) this.onToast('Taller Hikland', res.reason);
        this.renderModal();
      });
    }
    const ecoBtn = layout.querySelector('#hk-ws-core-econ');
    if (ecoBtn && this.onOpenCoreEconomy) {
      ecoBtn.addEventListener('click', () => {
        this.closeModal();
        this.onOpenCoreEconomy('mecanico');
      });
    }
    const circBtn = layout.querySelector('#hk-ws-circular');
    if (circBtn && this.onOpenCircularEconomy) {
      circBtn.addEventListener('click', () => {
        this.closeModal();
        this.onOpenCircularEconomy();
      });
    }
  }

  dispose() {
    if (this._keyHandler) {
      window.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
    this.group.traverse((ch) => {
      if (ch.geometry && ch.geometry.dispose) ch.geometry.dispose();
      if (ch.material && ch.material.dispose) ch.material.dispose();
    });
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
