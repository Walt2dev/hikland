// livingCommerce.js - Ecosistema comercial vivo y personalizado por el jugador en Hikland.
// Flujo: Rescatar mascotas -> NPCs compran casas -> El jugador elige qué negocio abren
// (Tienda de Ropa, Cafetería, Barbería o Concesionaria de Autos) -> La ciudad se transforma en 3D
// con fachadas, servicios reales y dividendos comunitarios.

import * as THREE from 'three';

const STORAGE_PREFIX = 'hikland_living_commerce_v1_';

export const BUSINESS_TYPES = {
  ropa: {
    id: 'ropa',
    name: 'Boutique de Ropa',
    shortLabel: 'ROPA',
    icon: '👕',
    color: '#ff6ba9',
    hex: 0xff6ba9,
    awningHex: 0xd93b7a,
    desc: 'Vende cambios de ropa 3D, chaquetas, capas y atuendos exclusivos para tu personaje.',
    defaultNames: ['Boutique Hikland', 'Moda del Valle', 'Atelier Estelar', 'Casa Textil', 'Estilo Urbano']
  },
  cafeteria: {
    id: 'cafeteria',
    name: 'Cafetería de Barrio',
    shortLabel: 'CAFÉ',
    icon: '☕',
    color: '#ffb45e',
    hex: 0xffb45e,
    awningHex: 0xb85d28,
    desc: 'Cafés artesanales, tés y repostería que restauran salud, resistencia y dan impulsos.',
    defaultNames: ['Café del Encuentro', 'Tostadora del Sol', 'Café de la Plaza', 'Bistró Hikland', 'Aroma Vivo']
  },
  barberia: {
    id: 'barberia',
    name: 'Barbería y Estética',
    shortLabel: 'BARBERÍA',
    icon: '💈',
    color: '#5ee7ff',
    hex: 0x5ee7ff,
    awningHex: 0x1d7fa3,
    desc: 'Cortes de cabello 3D, tintes, gorras, sombreros, gafas y estilo personal al instante.',
    defaultNames: ['Barbería Clásica', 'Estudio Cronos', 'Corte y Estilo', 'Salón del Barrio', 'Navaja Dorada']
  },
  concesionaria: {
    id: 'concesionaria',
    name: 'Concesionaria de Autos',
    shortLabel: 'AUTOS',
    icon: '🚗',
    color: '#ffd166',
    hex: 0xffd166,
    awningHex: 0xb5851b,
    desc: 'Exhibe y vende vehículos listos para conducir (autos, motos, camionetas, lanchas y avionetas).',
    defaultNames: ['Motores Hikland', 'AutoPlaza del Barrio', 'Galería Motor 3000', 'Concesionaria Unión', 'Ruedas Libres']
  }
};

export const OUTFIT_CATALOG = [
  {
    id: 'default',
    name: 'Atuendo Original',
    price: 0,
    torso: null,
    sleeves: null,
    legs: null,
    accent: null,
    accessory: 'none',
    desc: 'Tu vestimenta base de viajero.'
  },
  {
    id: 'explorador_urbano',
    name: 'Chaqueta Explorador Urbano',
    price: 45,
    torso: 0x264653,
    sleeves: 0x1d3557,
    legs: 0x2b2d42,
    accent: 0x5ee7ff,
    accessory: 'scarf',
    desc: 'Chaqueta técnica azul petróleo con bufanda cian.'
  },
  {
    id: 'neon_cyprex',
    name: 'Chamarra Neón Cyprex',
    price: 75,
    torso: 0x19122e,
    sleeves: 0x2c1b54,
    legs: 0x120e21,
    accent: 0xff2ec4,
    accessory: 'collar',
    desc: 'Diseño futurista oscuro con ribetes magenta luminosos.'
  },
  {
    id: 'traje_dorado',
    name: 'Traje Elegante de Gala',
    price: 95,
    torso: 0x1e2430,
    sleeves: 0x1e2430,
    legs: 0x171c26,
    accent: 0xffd166,
    accessory: 'tie',
    desc: 'Saco formal con corbata dorada para cerrar grandes tratos.'
  },
  {
    id: 'sudadera_costera',
    name: 'Sudadera Costera Ensenarua',
    price: 55,
    torso: 0x2ec4b6,
    sleeves: 0xf4f9f9,
    legs: 0x3d5a80,
    accent: 0xffd166,
    accessory: 'scarf',
    desc: 'Fresca y luminosa, inspirada en Playa Hermosa.'
  },
  {
    id: 'montana_carmesi',
    name: 'Abrigo de Alta Montaña',
    price: 80,
    torso: 0x9b2c2c,
    sleeves: 0x742a2a,
    legs: 0x3b3530,
    accent: 0xffb45e,
    accessory: 'cape',
    desc: 'Abrigo térmico carmesí con capa corta de expedición.'
  },
  {
    id: 'botanico_vivo',
    name: 'Chaleco Botánico',
    price: 65,
    torso: 0x2d6a4f,
    sleeves: 0x52b788,
    legs: 0x3a4033,
    accent: 0xb7e4c7,
    accessory: 'belt',
    desc: 'Chaleco verde bosque con cinturón utilitario.'
  },
  {
    id: 'capa_maestro',
    name: 'Capa Real de Hikland',
    price: 130,
    torso: 0x4a1d66,
    sleeves: 0x311245,
    legs: 0x1f142e,
    accent: 0xffd966,
    accessory: 'cape',
    desc: 'Atuendo ceremonial púrpura y oro con capa ondeante.'
  }
];

export const BARBER_STYLES = [
  { id: 'natural', name: 'Natural (sin corte extra)', price: 0, desc: 'Conserva tu peinado original.' },
  { id: 'clasico', name: 'Corte Clásico Peinado', price: 25, desc: 'Volumen ordenado y elegante.' },
  { id: 'pompadour', name: 'Pompadour Retro', price: 35, desc: 'Copete alto con estilo clásico.' },
  { id: 'mohawk', name: 'Cresta Urbana', price: 40, desc: 'Corte atrevido de perfil alto.' },
  { id: 'largo', name: 'Melena Larga', price: 40, desc: 'Cabello largo cayendo sobre los hombros.' },
  { id: 'gorra', name: 'Gorra Callejera', price: 45, desc: 'Gorra con visera frontal de estilo urbano.' },
  { id: 'sombrero', name: 'Sombrero Explorador', price: 55, desc: 'Sombrero de ala ancha ideal para montañas y desierto.' },
  { id: 'gafas_barba', name: 'Gafas Oscuras + Barba', price: 50, desc: 'Lentes oscuros modernos y barba perfilada.' }
];

export const BARBER_COLORS = [
  { id: 'castano', name: 'Castaño', hex: 0x4a2f1d, css: '#6b4226' },
  { id: 'negro', name: 'Negro Azabache', hex: 0x16181f, css: '#20242e' },
  { id: 'rubio', name: 'Rubio Dorado', hex: 0xd9b252, css: '#e0bc5e' },
  { id: 'pelirrojo', name: 'Cobrizo', hex: 0xa83b22, css: '#c44b2f' },
  { id: 'plata', name: 'Platinado', hex: 0xd6dee8, css: '#dbe3ed' },
  { id: 'cian', name: 'Cian Neón', hex: 0x38d9ff, css: '#48e0ff' },
  { id: 'violeta', name: 'Violeta Estelar', hex: 0x9b59ff, css: '#b075ff' }
];

export const CAFE_MENU = [
  { id: 'espresso', name: 'Espresso de Hikland', price: 12, hp: 20, stamina: 1, buff: { id: 'cafe_speed', label: 'Espresso +Velocidad', seconds: 60, mods: { speedMult: 1.24 } }, desc: 'Restaura resistencia al 100% y acelera tu paso 60 s.' },
  { id: 'capuchino', name: 'Capuchino de Arua', price: 18, hp: 40, stamina: 1, buff: { id: 'cafe_stamina', label: 'Capuchino Vital', seconds: 90, mods: { staminaRegen: 2.2 } }, desc: '+40 Salud y regeneración rápida de energía 90 s.' },
  { id: 'te_ensenarua', name: 'Té Tropical de Ensenarua', price: 15, hp: 55, stamina: 0.7, buff: null, desc: 'Infusión fresca que recupera +55 de salud.' },
  { id: 'pan_dulce', name: 'Pan Dulce Artesanal', price: 10, hp: 30, stamina: 0.6, buff: null, desc: 'Horneado por los vecinos del barrio (+30 Salud).' },
  { id: 'combo_maestro', name: 'Desayuno del Emprendedor', price: 28, hp: 100, stamina: 1, buff: { id: 'cafe_turbo', label: 'Energía Emprendedora', seconds: 100, mods: { speedMult: 1.22, staminaRegen: 2.0 } }, desc: 'Salud y energía al 100% + impulso duradero.' }
];

export const DEALERSHIP_CATALOG = [
  { preset: 'bocho', name: 'Bocho Clásico', price: 110, tag: 'Urbano', desc: 'Compacto, ágil y económico para recorrer cada calle y villa.' },
  { preset: 'moto', name: 'Motocicleta Urbana', price: 140, tag: 'Ágil', desc: 'Rápida y ligera para explorar senderos y avenidas.' },
  { preset: 'sedan', name: 'Sedán Ejecutivo', price: 175, tag: 'Equilibrado', desc: 'Confortable, estable y confiable para viajes largos.' },
  { preset: 'pickup', name: 'Pickup 4×4 de Montaña', price: 220, tag: 'Todoterreno', desc: 'Ideal para subir cerros, caminos de tierra y desierto.' },
  { preset: 'sports', name: 'Deportivo Turbo', price: 320, tag: 'Velocidad', desc: 'Aceleración sobresaliente y manejo deportivo.' },
  { preset: 'truck', name: 'Camión de Carga', price: 280, tag: 'Pesado', desc: 'Robusto para el comercio regional entre ciudades.' },
  { preset: 'jetski', name: 'Moto Acuática', price: 240, tag: 'Marino', desc: 'Surca las olas de Playa Hermosa y las bahías.' },
  { preset: 'avioneta', name: 'Avioneta Ligera', price: 480, tag: 'Aéreo', desc: 'Sobrevuela toda Hikland desde las alturas.' }
];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeSignTexture(title, sub, accentHex) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accentHex || '#ffd166';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = accentHex || '#ffd166';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(title || 'NEGOCIO').slice(0, 14).toUpperCase(), 128, 36);
  ctx.fillStyle = '#eef5ff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(String(sub || '').slice(0, 22), 128, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBarberPoleTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 128);
  ctx.lineWidth = 10;
  for (let y = -64; y < 192; y += 32) {
    ctx.strokeStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(64, y + 48); ctx.stroke();
    ctx.strokeStyle = '#1d78d8';
    ctx.beginPath(); ctx.moveTo(0, y + 16); ctx.lineTo(64, y + 64); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

let stylesInjected = false;
function injectCommerceStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-living-commerce-style';
  style.textContent = `
    .hk-biz-modal {
      position: fixed; inset: 0; z-index: 1840; display: flex; align-items: center; justify-content: center;
      padding: 16px; background: rgba(4, 9, 18, .84); backdrop-filter: blur(8px);
    }
    .hk-biz-modal.hidden { display: none; }
    .hk-biz-panel {
      width: min(920px, 100%); max-height: 90vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(255, 209, 102, .48);
      background: linear-gradient(155deg, #111b2e, #070d18 70%, #0e1628);
      box-shadow: 0 30px 90px rgba(0, 0, 0, .74); color: #eef4ff;
    }
    .hk-biz-head {
      display: flex; align-items: center; gap: 12px; padding: 15px 18px;
      border-bottom: 1px solid rgba(255, 209, 102, .2);
      background: radial-gradient(circle at 12% 0%, rgba(255, 209, 102, .14), transparent 55%);
    }
    .hk-biz-head small { display: block; color: #ffd166; font: 800 .56rem monospace; letter-spacing: .2em; }
    .hk-biz-head h2 { margin: 2px 0 0; font-size: 1.12rem; color: #fff; }
    .hk-biz-pill {
      margin-left: auto; padding: 6px 11px; border-radius: 999px;
      border: 1px solid rgba(125,255,174,.45); background: rgba(125,255,174,.1);
      color: #7dffae; font: 800 .66rem monospace; white-space: nowrap;
    }
    .hk-biz-close {
      width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,.18);
      background: rgba(255,255,255,.06); color: #eef4ff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-biz-body { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 18px 20px; }
    .hk-biz-banner {
      padding: 12px 14px; border-radius: 14px; margin-bottom: 14px;
      border: 1px solid rgba(94, 231, 255, .32); background: rgba(94, 231, 255, .07);
      font-size: .8rem; color: #d8ebff; line-height: 1.5;
    }
    .hk-biz-banner b { color: #ffd166; }
    .hk-biz-input-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; }
    .hk-biz-input-row label { font: 700 .64rem monospace; color: #9db2d4; }
    .hk-biz-input {
      flex: 1; min-width: 200px; padding: 9px 12px; border-radius: 10px;
      border: 1px solid rgba(255, 209, 102, .35); background: rgba(0,0,0,.38);
      color: #fff; font: 700 .82rem monospace; outline: none;
    }
    .hk-biz-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 11px; }
    .hk-biz-card {
      padding: 13px 14px; border-radius: 16px; border: 1px solid rgba(142, 172, 220, .24);
      background: rgba(255, 255, 255, .035); display: flex; flex-direction: column; gap: 7px;
      transition: border-color .16s ease, transform .14s ease;
    }
    .hk-biz-card:hover { border-color: var(--bc, #ffd166); transform: translateY(-2px); }
    .hk-biz-card.active { border-color: #7dffae; background: rgba(125, 255, 174, .09); }
    .hk-biz-icon { font-size: 1.65rem; line-height: 1; }
    .hk-biz-card h4 { margin: 0; font-size: .92rem; color: #fff; }
    .hk-biz-card p { margin: 0; font-size: .74rem; color: #b8cae6; line-height: 1.42; }
    .hk-biz-meta { display: flex; justify-content: space-between; align-items: center; font: 800 .66rem monospace; color: #ffd166; }
    .hk-biz-btn {
      padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(255, 209, 102, .5);
      background: rgba(255, 209, 102, .14); color: #ffe699; font: 800 .66rem monospace;
      cursor: pointer; text-align: center;
    }
    .hk-biz-btn:hover { background: rgba(255, 209, 102, .24); color: #fff; }
    .hk-biz-btn.ghost { border-color: rgba(142,172,220,.32); background: rgba(255,255,255,.05); color: #cfe0fb; }
    .hk-biz-btn.green { border-color: rgba(125,255,174,.6); background: rgba(125,255,174,.14); color: #b8ffd6; }
    .hk-biz-swatches { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 14px; }
    .hk-biz-swatch {
      display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 999px;
      border: 1px solid rgba(255,255,255,.2); background: rgba(0,0,0,.35); color: #dfeaff;
      font: 700 .64rem monospace; cursor: pointer;
    }
    .hk-biz-swatch.active { border-color: #7dffae; box-shadow: 0 0 0 2px rgba(125,255,174,.25); }
    .hk-biz-swatch i { width: 14px; height: 14px; border-radius: 50%; display: inline-block; border: 1px solid rgba(255,255,255,.4); }
    .hk-biz-city-row {
      display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;
      padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(142,172,220,.2);
      background: rgba(255,255,255,.03); margin-bottom: 8px; font-size: .76rem;
    }
    .hk-biz-city-row b { color: #ffd166; }
    .hk-biz-tags { display: flex; flex-wrap: wrap; gap: 5px; }
    .hk-biz-tag {
      padding: 3px 8px; border-radius: 999px; font: 800 .58rem monospace;
      border: 1px solid rgba(255,255,255,.2); background: rgba(0,0,0,.3);
    }
  `;
  document.head.appendChild(style);
}

function defaultState() {
  return {
    version: 1,
    businesses: {}, // houseId -> { id, houseId, type, customName, ownerName, petBreed, cityName, x, z, w, d, createdAt }
    order: [],
    ownedOutfits: ['default'],
    equippedOutfit: 'default',
    ownedHairStyles: ['natural'],
    equippedHairStyle: 'natural',
    equippedHairColor: 'castano',
    pendingDividend: 0,
    totalEarned: 0
  };
}

export class LivingCommerceSystem {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.getPlayer = options.getPlayer || (() => null);
    this.getDraccoins = options.getDraccoins || (() => 0);
    this.spendDraccoins = options.spendDraccoins || (() => false);
    this.awardDraccoins = options.awardDraccoins || (() => {});
    this.onApplyBuff = options.onApplyBuff || (() => {});
    this.onSpawnVehicle = options.onSpawnVehicle || (() => null);
    this.onStyleChanged = options.onStyleChanged || (() => {});
    this.onNavigate = options.onNavigate || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onClose = options.onClose || (() => {});
    this.getCityNameAt = options.getCityNameAt || (() => 'Hikland');
    this.getBoughtHouses = options.getBoughtHouses || (() => []);

    this.state = this.load();
    this.group = new THREE.Group();
    this.group.name = 'hikland_living_commerce';
    if (this.scene) this.scene.add(this.group);

    this.storefrontNodes = new Map();
    this.animatedPoles = [];
    this.animatedCars = [];
    this._dividendClock = 0;
    this._modal = null;
    this.opened = false;

    this._barberTex = makeBarberPoleTexture();
    this._sharedMats = {
      dark: new THREE.MeshLambertMaterial({ color: 0x1c2433, flatShading: true }),
      wood: new THREE.MeshLambertMaterial({ color: 0x855a36, flatShading: true }),
      metal: new THREE.MeshLambertMaterial({ color: 0xadb8c7, flatShading: true }),
      white: new THREE.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true }),
      windowGlow: new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
    };

    injectCommerceStyles();
    this.rebuildStorefronts();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object') return defaultState();
      const base = defaultState();
      return {
        ...base,
        ...raw,
        businesses: raw.businesses && typeof raw.businesses === 'object' ? raw.businesses : {},
        order: Array.isArray(raw.order) ? raw.order : [],
        ownedOutfits: Array.isArray(raw.ownedOutfits) && raw.ownedOutfits.length ? raw.ownedOutfits : ['default'],
        ownedHairStyles: Array.isArray(raw.ownedHairStyles) && raw.ownedHairStyles.length ? raw.ownedHairStyles : ['natural']
      };
    } catch (e) {
      return defaultState();
    }
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return;
    const base = defaultState();
    this.state = {
      ...base,
      ...snapshot,
      businesses: snapshot.businesses && typeof snapshot.businesses === 'object' ? snapshot.businesses : {},
      order: Array.isArray(snapshot.order) ? snapshot.order : [],
      ownedOutfits: Array.isArray(snapshot.ownedOutfits) && snapshot.ownedOutfits.length ? snapshot.ownedOutfits : ['default'],
      ownedHairStyles: Array.isArray(snapshot.ownedHairStyles) && snapshot.ownedHairStyles.length ? snapshot.ownedHairStyles : ['natural']
    };
    this.save();
    this.rebuildStorefronts();
    this.onStyleChanged();
  }

  getBusinesses() {
    return this.state.order.map((id) => this.state.businesses[id]).filter(Boolean);
  }

  getBusinessByHouse(houseId) {
    return this.state.businesses[houseId] || null;
  }

  getMapLandmarks() {
    return this.getBusinesses().map((b) => {
      const def = BUSINESS_TYPES[b.type] || BUSINESS_TYPES.cafeteria;
      return {
        id: 'biz_' + b.houseId,
        name: `${def.icon} ${b.customName}`,
        x: b.x,
        z: b.z,
        color: def.color,
        region: b.cityName || 'Hikland',
        wonder: false,
        business: true
      };
    });
  }

  establishBusiness(houseInfo, typeId, customName = '') {
    const def = BUSINESS_TYPES[typeId];
    if (!houseInfo || !houseInfo.id || !def) return null;
    const isRemodel = !!this.state.businesses[houseInfo.id];
    const cityName = houseInfo.cityName || this.getCityNameAt(houseInfo.x, houseInfo.z);
    const defaultPick = def.defaultNames[hashStr(houseInfo.id + typeId) % def.defaultNames.length];
    const finalName = String(customName || '').trim() || defaultPick;
    const record = {
      id: houseInfo.id,
      houseId: houseInfo.id,
      type: def.id,
      customName: finalName,
      ownerName: houseInfo.ownerName || 'Vecino emprendedor',
      petBreed: houseInfo.petBreed || '',
      cityName,
      x: Number(houseInfo.x) || 0,
      z: Number(houseInfo.z) || 0,
      w: Math.max(5, Number(houseInfo.w) || 8),
      d: Math.max(5, Number(houseInfo.d) || 8),
      createdAt: isRemodel ? this.state.businesses[houseInfo.id].createdAt : Date.now()
    };
    this.state.businesses[record.houseId] = record;
    if (!this.state.order.includes(record.houseId)) this.state.order.push(record.houseId);
    this.save();
    this.buildStorefront(record);
    if (!isRemodel) {
      this.awardDraccoins(40);
      this.onToast(
        `${def.icon} ¡Nuevo negocio inaugurado!`,
        `${record.ownerName} abrió "${record.customName}" (${def.name}) en ${cityName}. +40 D de incentivo comercial.`
      );
    } else {
      this.onToast(`${def.icon} Negocio remodelado`, `Ahora funciona como "${record.customName}" (${def.name}).`);
    }
    return record;
  }

  getNearestBusiness(x, z, maxDist = 11.5) {
    let best = null;
    let bestD = maxDist;
    for (const id of this.state.order) {
      const b = this.state.businesses[id];
      if (!b) continue;
      // Punto frontal del escaparate (delante de la fachada +Z)
      const frontZ = b.z + b.d * 0.5 + 1.8;
      const d = Math.min(Math.hypot(b.x - x, b.z - z), Math.hypot(b.x - x, frontZ - z));
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  rebuildStorefronts() {
    for (const node of this.storefrontNodes.values()) {
      if (node.parent) node.parent.remove(node);
    }
    this.storefrontNodes.clear();
    this.animatedPoles.length = 0;
    this.animatedCars.length = 0;
    for (const b of this.getBusinesses()) this.buildStorefront(b);
  }

  buildStorefront(b) {
    if (!this.scene || !b) return;
    const prev = this.storefrontNodes.get(b.houseId);
    if (prev && prev.parent) prev.parent.remove(prev);
    this.animatedPoles = this.animatedPoles.filter((p) => p.id !== b.houseId);
    this.animatedCars = this.animatedCars.filter((c) => c.id !== b.houseId);

    const def = BUSINESS_TYPES[b.type] || BUSINESS_TYPES.cafeteria;
    const g = new THREE.Group();
    g.name = 'storefront_' + b.houseId;
    const groundY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(b.x, b.z + b.d * 0.5 + 1.4) : 0;
    const frontZ = b.z + b.d * 0.5 + 1.25;
    g.position.set(b.x, groundY, frontZ);

    const awningMat = new THREE.MeshLambertMaterial({ color: def.awningHex, flatShading: true });
    const accentMat = new THREE.MeshBasicMaterial({ color: def.hex });

    // Toldo / marquesina frontal
    const awningW = Math.min(8.5, Math.max(4.4, b.w * 0.72));
    const awning = new THREE.Mesh(new THREE.BoxGeometry(awningW, 0.24, 2.2), awningMat);
    awning.position.set(0, 3.15, 0.45);
    awning.rotation.x = 0.22;
    g.add(awning);

    // Postes de soporte del toldo
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.0, 6), this._sharedMats.dark);
      post.position.set(s * (awningW * 0.45), 1.5, 1.35);
      g.add(post);
    }

    // Letrero luminoso del negocio
    const signTex = makeSignTexture(def.shortLabel, b.customName, def.color);
    const signMat = signTex
      ? new THREE.MeshBasicMaterial({ map: signTex })
      : accentMat;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.18, 0.16), this._sharedMats.dark);
    signBoard.position.set(0, 4.15, 0.25);
    g.add(signBoard);
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 1.05), signMat);
    signFace.position.set(0, 4.15, 0.34);
    g.add(signFace);

    // Escaparate / mobiliario 3D temático según el giro elegido por el jugador
    if (b.type === 'ropa') {
      // Maniquí de exhibición + perchero colorido
      for (const s of [-1.25, 1.25]) {
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.18, 8), this._sharedMats.dark);
        stand.position.set(s, 0.09, 0.9);
        g.add(stand);
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 8), s < 0 ? awningMat : accentMat);
        torso.position.set(s, 1.0, 0.9);
        g.add(torso);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), this._sharedMats.white);
        head.position.set(s, 1.62, 0.9);
        g.add(head);
      }
    } else if (b.type === 'cafeteria') {
      // Mesas de cafetería al aire libre con tazas
      for (const s of [-1.45, 1.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.78, 6), this._sharedMats.dark);
        leg.position.set(s, 0.39, 1.2);
        g.add(leg);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 10), this._sharedMats.wood);
        top.position.set(s, 0.8, 1.2);
        g.add(top);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 6), this._sharedMats.white);
        cup.position.set(s + 0.16, 0.9, 1.24);
        g.add(cup);
      }
    } else if (b.type === 'barberia') {
      // Poste de barbería giratorio clásico
      const poleMat = this._barberTex
        ? new THREE.MeshBasicMaterial({ map: this._barberTex })
        : accentMat;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.35, 12), poleMat);
      pole.position.set(awningW * 0.45, 2.05, 1.55);
      g.add(pole);
      const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), this._sharedMats.metal);
      capTop.position.set(awningW * 0.45, 2.75, 1.55);
      g.add(capTop);
      this.animatedPoles.push({ id: b.houseId, mesh: pole, x: b.x, z: frontZ });
    } else if (b.type === 'concesionaria') {
      // Pedestal exhibidor con auto deportivo giratorio en miniatura
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.24, 14), this._sharedMats.dark);
      dais.position.set(0, 0.12, 2.1);
      g.add(dais);
      const car = new THREE.Group();
      car.position.set(0, 0.52, 2.1);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 2.25), awningMat);
      car.add(body);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.34, 1.15), this._sharedMats.white);
      cabin.position.set(0, 0.34, -0.1);
      car.add(cabin);
      for (const wx of [-0.62, 0.62]) {
        for (const wz of [-0.68, 0.68]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 8), this._sharedMats.dark);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(wx, -0.15, wz);
          car.add(wh);
        }
      }
      g.add(car);
      this.animatedCars.push({ id: b.houseId, mesh: car, x: b.x, z: frontZ });
    }

    // Aro discreto en el suelo para marcar la entrada interactiva
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 20),
      new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.06, 1.9);
    g.add(ring);

    this.group.add(g);
    this.storefrontNodes.set(b.houseId, g);
  }

  // Aplica ropa (boutique) y peinado/accesorios (barbería) directamente en el modelo 3D del personaje
  applyStyleToCharacter(characterApi) {
    if (!characterApi || !characterApi.parts) return;
    const { body, head, armL, armR, legL, legR } = characterApi.parts;
    const cleanup = (parent) => {
      if (!parent) return;
      for (let i = parent.children.length - 1; i >= 0; i--) {
        const ch = parent.children[i];
        if (ch && ch.userData && ch.userData.commerceStyle) {
          parent.remove(ch);
        }
      }
    };
    cleanup(body);
    cleanup(head);
    cleanup(armL);
    cleanup(armR);
    cleanup(legL);
    cleanup(legR);

    const outfit = OUTFIT_CATALOG.find((o) => o.id === this.state.equippedOutfit) || OUTFIT_CATALOG[0];
    if (outfit && outfit.id !== 'default' && body) {
      const jacketMat = new THREE.MeshStandardMaterial({ color: outfit.torso, roughness: 0.62, metalness: 0.08 });
      const sleeveMat = new THREE.MeshStandardMaterial({ color: outfit.sleeves, roughness: 0.65, metalness: 0.06 });
      const legMat = new THREE.MeshStandardMaterial({ color: outfit.legs, roughness: 0.72, metalness: 0.04 });
      const accentMat = new THREE.MeshStandardMaterial({ color: outfit.accent, emissive: outfit.accent, emissiveIntensity: 0.25, roughness: 0.4 });

      const tag = (mesh) => { mesh.userData.commerceStyle = true; return mesh; };
      const coat = tag(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.97, 0.4), jacketMat));
      body.add(coat);

      if (outfit.accessory === 'scarf') {
        const sc = tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.44), accentMat));
        sc.position.set(0, 0.44, 0.02);
        body.add(sc);
      } else if (outfit.accessory === 'collar') {
        const col = tag(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.44), accentMat));
        col.position.set(0, 0.42, 0);
        body.add(col);
      } else if (outfit.accessory === 'tie') {
        const tie = tag(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.05), accentMat));
        tie.position.set(0, 0.12, 0.22);
        body.add(tie);
      } else if (outfit.accessory === 'belt') {
        const belt = tag(new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.12, 0.43), accentMat));
        belt.position.set(0, -0.32, 0);
        body.add(belt);
      } else if (outfit.accessory === 'cape') {
        const cape = tag(new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.05, 0.06), accentMat));
        cape.position.set(0, -0.05, -0.25);
        cape.rotation.x = 0.14;
        body.add(cape);
      }

      for (const arm of [armL, armR]) {
        if (!arm) continue;
        const sl = tag(new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.76, 0.25), sleeveMat));
        sl.position.set(0, -0.38, 0);
        arm.add(sl);
      }
      for (const leg of [legL, legR]) {
        if (!leg) continue;
        const pant = tag(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.74, 0.31), legMat));
        pant.position.set(0, -0.37, 0);
        leg.add(pant);
      }
    }

    const styleId = this.state.equippedHairStyle || 'natural';
    const colorObj = BARBER_COLORS.find((c) => c.id === this.state.equippedHairColor) || BARBER_COLORS[0];
    if (styleId !== 'natural' && head) {
      const hairMat = new THREE.MeshStandardMaterial({ color: colorObj.hex, roughness: 0.72, metalness: 0.05 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x10151f, roughness: 0.25, metalness: 0.5 });
      const hatMat = new THREE.MeshStandardMaterial({ color: colorObj.hex, roughness: 0.65 });
      const tag = (mesh) => { mesh.userData.commerceStyle = true; return mesh; };

      if (styleId === 'clasico') {
        const top = tag(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.55), hairMat));
        top.position.set(0, 0.28, -0.01);
        head.add(top);
        const back = tag(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.14), hairMat));
        back.position.set(0, 0.1, -0.23);
        head.add(back);
      } else if (styleId === 'pompadour') {
        const top = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.62), hairMat));
        top.position.set(0, 0.32, 0.06);
        top.rotation.x = -0.14;
        head.add(top);
      } else if (styleId === 'mohawk') {
        const crest = tag(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.58), hairMat));
        crest.position.set(0, 0.36, 0);
        head.add(crest);
      } else if (styleId === 'largo') {
        const top = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.56), hairMat));
        top.position.set(0, 0.28, 0);
        head.add(top);
        const back = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.18), hairMat));
        back.position.set(0, -0.12, -0.24);
        head.add(back);
      } else if (styleId === 'gorra') {
        const dome = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), hatMat));
        dome.position.set(0, 0.28, 0);
        head.add(dome);
        const brim = tag(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.32), darkMat));
        brim.position.set(0, 0.2, 0.34);
        head.add(brim);
      } else if (styleId === 'sombrero') {
        const brim = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.06, 14), hatMat));
        brim.position.set(0, 0.25, 0);
        head.add(brim);
        const crown = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.26, 12), hatMat));
        crown.position.set(0, 0.39, 0);
        head.add(crown);
      } else if (styleId === 'gafas_barba') {
        const glasses = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), darkMat));
        glasses.position.set(0, 0.04, 0.26);
        head.add(glasses);
        const beard = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.14), hairMat));
        beard.position.set(0, -0.18, 0.21);
        head.add(beard);
      }
    }
  }

  _ensureModal() {
    if (this._modal) return this._modal;
    const modal = document.createElement('div');
    modal.id = 'living-commerce-modal';
    modal.className = 'hk-biz-modal hidden';
    modal.innerHTML = `<div class="hk-biz-panel">
      <div class="hk-biz-head">
        <div>
          <small id="hk-biz-kicker">COMERCIO VIVO · HIKLAND</small>
          <h2 id="hk-biz-title">Negocio</h2>
        </div>
        <span class="hk-biz-pill" id="hk-biz-coins">0 D</span>
        <button type="button" class="hk-biz-close" id="hk-biz-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-biz-body" id="hk-biz-body"></div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });
    modal.querySelector('#hk-biz-close').addEventListener('click', () => this.closeModal());
    document.body.appendChild(modal);
    this._modal = modal;
    return modal;
  }

  _openShell(kicker, title) {
    const modal = this._ensureModal();
    modal.querySelector('#hk-biz-kicker').textContent = kicker;
    modal.querySelector('#hk-biz-title').textContent = title;
    modal.querySelector('#hk-biz-coins').textContent = Math.round(this.getDraccoins()) + ' D';
    modal.classList.remove('hidden');
    this.opened = true;
    return modal.querySelector('#hk-biz-body');
  }

  closeModal() {
    if (!this._modal) return;
    this._modal.classList.add('hidden');
    this.opened = false;
    this.onClose();
  }

  // Modal donde EL JUGADOR elige qué negocio abrirá el NPC en la casa que acaba de comprar
  openBusinessChoiceModal(houseInfo) {
    if (!houseInfo || !houseInfo.id) return;
    const existing = this.getBusinessByHouse(houseInfo.id);
    const cityName = houseInfo.cityName || this.getCityNameAt(houseInfo.x, houseInfo.z);
    const body = this._openShell(
      `PERSONALIZA TU CIUDAD · ${cityName.toUpperCase()}`,
      existing ? `Remodelar · ${existing.customName}` : '¡El vecino compró la casa! Elige su negocio'
    );
    const petLine = houseInfo.petBreed
      ? `Tras rescatar a <b>${esc(houseInfo.petBreed)}</b>, <b>${esc(houseInfo.ownerName || 'el vecino')}</b> compró esta propiedad y quiere emprender contigo.`
      : `<b>${esc(houseInfo.ownerName || 'El vecino')}</b> acaba de adquirir esta propiedad en <b>${esc(cityName)}</b> y confía en tu criterio para abrir un negocio.`;

    const cards = Object.values(BUSINESS_TYPES).map((t) => `
      <div class="hk-biz-card ${existing && existing.type === t.id ? 'active' : ''}" style="--bc:${t.color}">
        <div class="hk-biz-icon">${t.icon}</div>
        <h4>${esc(t.name)}</h4>
        <p>${esc(t.desc)}</p>
        <button type="button" class="hk-biz-btn" data-pick-biz="${t.id}">
          ${existing && existing.type === t.id ? 'Mantener este giro' : `Abrir ${t.shortLabel}`}
        </button>
      </div>
    `).join('');

    body.innerHTML = `
      <div class="hk-biz-banner">${petLine}<br>Elige el giro comercial para personalizar <b>${esc(cityName)}</b>. Al inaugurarlo recibirás <b>+40 Draccoins</b> y podrás entrar cuando quieras.</div>
      <div class="hk-biz-input-row">
        <label for="hk-biz-name-in">Nombre del negocio (opcional):</label>
        <input id="hk-biz-name-in" class="hk-biz-input" maxlength="28" placeholder="Ej: Café de la Unión, Boutique Sol..." value="${esc(existing ? existing.customName : '')}" />
      </div>
      <div class="hk-biz-grid">${cards}</div>
      <div style="margin-top:14px;display:flex;justify-content:flex-end;">
        <button type="button" class="hk-biz-btn ghost" id="hk-biz-later">Dejar como casa por ahora</button>
      </div>
    `;

    body.querySelectorAll('[data-pick-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nameVal = (body.querySelector('#hk-biz-name-in') || {}).value || '';
        const created = this.establishBusiness({ ...houseInfo, cityName }, btn.dataset.pickBiz, nameVal);
        this.closeModal();
        if (created) this.openBusinessModal(created);
      });
    });
    const later = body.querySelector('#hk-biz-later');
    if (later) later.addEventListener('click', () => this.closeModal());
  }

  // Modal interactivo de cada negocio (Ropa, Cafetería, Barbería o Concesionaria)
  openBusinessModal(biz) {
    if (!biz) return;
    const def = BUSINESS_TYPES[biz.type] || BUSINESS_TYPES.cafeteria;
    const body = this._openShell(`${def.icon} ${def.name.toUpperCase()} · ${biz.cityName.toUpperCase()}`, biz.customName);

    let content = `<div class="hk-biz-banner" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <span>Atendido por <b>${esc(biz.ownerName)}</b>${biz.petBreed ? ` junto a su mascota rescatada <b>${esc(biz.petBreed)}</b>` : ''}.</span>
      <button type="button" class="hk-biz-btn ghost" id="hk-biz-remodel">Remodelar giro</button>
    </div>`;

    if (biz.type === 'ropa') {
      content += '<div class="hk-biz-grid">' + OUTFIT_CATALOG.map((o) => {
        const owned = this.state.ownedOutfits.includes(o.id);
        const eq = this.state.equippedOutfit === o.id;
        return `<div class="hk-biz-card ${eq ? 'active' : ''}" style="--bc:#ff6ba9">
          <div class="hk-biz-meta"><span>👕 ATUENDO</span><span>${owned ? 'EN ARMARIO' : o.price + ' D'}</span></div>
          <h4>${esc(o.name)}</h4>
          <p>${esc(o.desc)}</p>
          <button type="button" class="hk-biz-btn ${eq ? 'green' : ''}" data-outfit="${o.id}">
            ${eq ? '✓ Equipado' : (owned ? 'Ponerse' : 'Comprar · ' + o.price + ' D')}
          </button>
        </div>`;
      }).join('') + '</div>';
    } else if (biz.type === 'cafeteria') {
      content += '<div class="hk-biz-grid">' + CAFE_MENU.map((c) => `
        <div class="hk-biz-card" style="--bc:#ffb45e">
          <div class="hk-biz-meta"><span>☕ MENÚ</span><span>${c.price} D</span></div>
          <h4>${esc(c.name)}</h4>
          <p>${esc(c.desc)}</p>
          <button type="button" class="hk-biz-btn" data-cafe="${c.id}">Pedir · ${c.price} D</button>
        </div>
      `).join('') + '</div>';
    } else if (biz.type === 'barberia') {
      content += '<div style="font:800 .66rem monospace;color:#5ee7ff;margin-bottom:4px;">COLOR DE CABELLO / SOMBRERO (INCLUIDO)</div>';
      content += '<div class="hk-biz-swatches">' + BARBER_COLORS.map((c) => `
        <button type="button" class="hk-biz-swatch ${this.state.equippedHairColor === c.id ? 'active' : ''}" data-hair-color="${c.id}">
          <i style="background:${c.css}"></i>${esc(c.name)}
        </button>
      `).join('') + '</div>';
      content += '<div class="hk-biz-grid">' + BARBER_STYLES.map((s) => {
        const owned = this.state.ownedHairStyles.includes(s.id);
        const eq = this.state.equippedHairStyle === s.id;
        return `<div class="hk-biz-card ${eq ? 'active' : ''}" style="--bc:#5ee7ff">
          <div class="hk-biz-meta"><span>💈 ESTILO</span><span>${owned ? 'DESBLOQUEADO' : s.price + ' D'}</span></div>
          <h4>${esc(s.name)}</h4>
          <p>${esc(s.desc)}</p>
          <button type="button" class="hk-biz-btn ${eq ? 'green' : ''}" data-hair-style="${s.id}">
            ${eq ? '✓ Aplicado' : (owned ? 'Usar estilo' : 'Aplicar · ' + s.price + ' D')}
          </button>
        </div>`;
      }).join('') + '</div>';
    } else if (biz.type === 'concesionaria') {
      content += '<div class="hk-biz-grid">' + DEALERSHIP_CATALOG.map((v) => `
        <div class="hk-biz-card" style="--bc:#ffd166">
          <div class="hk-biz-meta"><span>🚗 ${esc(v.tag.toUpperCase())}</span><span>${v.price} D</span></div>
          <h4>${esc(v.name)}</h4>
          <p>${esc(v.desc)}</p>
          <button type="button" class="hk-biz-btn" data-buy-car="${v.preset}">Comprar y entregar · ${v.price} D</button>
        </div>
      `).join('') + '</div>';
    }

    body.innerHTML = content;

    const remodelBtn = body.querySelector('#hk-biz-remodel');
    if (remodelBtn) remodelBtn.addEventListener('click', () => this.openBusinessChoiceModal(biz));

    body.querySelectorAll('[data-outfit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = OUTFIT_CATALOG.find((o) => o.id === btn.dataset.outfit);
        if (!item) return;
        const owned = this.state.ownedOutfits.includes(item.id);
        if (!owned) {
          if (!this.spendDraccoins(item.price)) {
            this.onToast('Sin Draccoins', `Necesitas ${item.price} D para ${item.name}.`);
            return;
          }
          this.state.ownedOutfits.push(item.id);
        }
        this.state.equippedOutfit = item.id;
        this.save();
        this.onStyleChanged();
        this.onToast('Boutique de Ropa', `Te pusiste: ${item.name}.`);
        this.openBusinessModal(biz);
      });
    });

    body.querySelectorAll('[data-cafe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = CAFE_MENU.find((c) => c.id === btn.dataset.cafe);
        if (!item) return;
        if (!this.spendDraccoins(item.price)) {
          this.onToast('Sin Draccoins', `Necesitas ${item.price} D para ${item.name}.`);
          return;
        }
        this.onApplyBuff(item);
        this.onToast(biz.customName, `Disfrutaste ${item.name}.`);
        this.openBusinessModal(biz);
      });
    });

    body.querySelectorAll('[data-hair-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.equippedHairColor = btn.dataset.hairColor;
        this.save();
        this.onStyleChanged();
        this.openBusinessModal(biz);
      });
    });

    body.querySelectorAll('[data-hair-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = BARBER_STYLES.find((s) => s.id === btn.dataset.hairStyle);
        if (!item) return;
        const owned = this.state.ownedHairStyles.includes(item.id);
        if (!owned) {
          if (!this.spendDraccoins(item.price)) {
            this.onToast('Sin Draccoins', `Necesitas ${item.price} D para ${item.name}.`);
            return;
          }
          this.state.ownedHairStyles.push(item.id);
        }
        this.state.equippedHairStyle = item.id;
        this.save();
        this.onStyleChanged();
        this.onToast('Barbería', `Nuevo estilo aplicado: ${item.name}.`);
        this.openBusinessModal(biz);
      });
    });

    body.querySelectorAll('[data-buy-car]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = DEALERSHIP_CATALOG.find((v) => v.preset === btn.dataset.buyCar);
        if (!item) return;
        if (!this.spendDraccoins(item.price)) {
          this.onToast('Sin Draccoins', `Necesitas ${item.price} D para ${item.name}.`);
          return;
        }
        const car = this.onSpawnVehicle(item, biz);
        this.onToast(biz.customName, `¡Compraste un ${item.name}! Te espera estacionado afuera con tanque lleno.`);
        this.closeModal();
        return car;
      });
    });
  }

  // Directorio general de negocios y personalidad comercial por ciudad
  openCityCommerceModal() {
    const list = this.getBusinesses();
    const boughtHouses = this.getBoughtHouses().filter((h) => h && !this.state.businesses[h.id]);
    const body = this._openShell('ECOSISTEMA COMERCIAL VIVO · HIKLAND', `Tus Ciudades y Negocios (${list.length})`);

    // Agrupar por ciudad
    const byCity = new Map();
    for (const b of list) {
      const key = b.cityName || 'Hikland';
      if (!byCity.has(key)) byCity.set(key, { ropa: 0, cafeteria: 0, barberia: 0, concesionaria: 0, total: 0 });
      const st = byCity.get(key);
      if (st[b.type] !== undefined) st[b.type] += 1;
      st.total += 1;
    }

    let html = `<div class="hk-biz-banner" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <div>Rescata mascotas y ayuda a los vecinos a comprar casas para elegir qué negocios abren y personalizar cada ciudad.<br>
      <b>Dividendos acumulados:</b> ${Math.round(this.state.pendingDividend)} D · <b>Total generado:</b> ${Math.round(this.state.totalEarned)} D</div>
      <button type="button" class="hk-biz-btn green" id="hk-collect-div" ${this.state.pendingDividend < 1 ? 'disabled style="opacity:.45;"' : ''}>
        Cobrar ${Math.round(this.state.pendingDividend)} D
      </button>
    </div>`;

    if (byCity.size) {
      html += '<h3 style="font-size:.78rem;color:#ffd166;margin:6px 0 8px;letter-spacing:.08em;">PERFIL COMERCIAL POR CIUDAD</h3>';
      for (const [city, st] of byCity.entries()) {
        html += `<div class="hk-biz-city-row">
          <div><b>${esc(city)}</b> · ${st.total} ${st.total === 1 ? 'negocio activo' : 'negocios activos'}</div>
          <div class="hk-biz-tags">
            <span class="hk-biz-tag" style="color:#ff6ba9">👕 ${st.ropa}</span>
            <span class="hk-biz-tag" style="color:#ffb45e">☕ ${st.cafeteria}</span>
            <span class="hk-biz-tag" style="color:#5ee7ff">💈 ${st.barberia}</span>
            <span class="hk-biz-tag" style="color:#ffd166">🚗 ${st.concesionaria}</span>
          </div>
        </div>`;
      }
    }

    if (boughtHouses.length) {
      html += '<h3 style="font-size:.78rem;color:#7dffae;margin:14px 0 8px;letter-spacing:.08em;">CASAS COMPRADAS LISTAS PARA CONVERTIR EN NEGOCIO</h3>';
      html += '<div class="hk-biz-grid">' + boughtHouses.map((h) => `
        <div class="hk-biz-card" style="--bc:#7dffae">
          <div class="hk-biz-meta"><span>🏠 LISTA</span><span>${esc(h.cityName || 'Hikland')}</span></div>
          <h4>${esc(h.name || 'Casa comprada')}</h4>
          <p>Vecino: ${esc(h.ownerName || 'Propietario')}${h.petBreed ? ` · Mascota: ${esc(h.petBreed)}` : ''}</p>
          <button type="button" class="hk-biz-btn green" data-convert-house="${esc(h.id)}">Elegir negocio para esta casa</button>
        </div>
      `).join('') + '</div>';
    }

    html += '<h3 style="font-size:.78rem;color:#5ee7ff;margin:14px 0 8px;letter-spacing:.08em;">NEGOCIOS INAUGURADOS</h3>';
    if (list.length) {
      html += '<div class="hk-biz-grid">' + list.map((b) => {
        const def = BUSINESS_TYPES[b.type] || BUSINESS_TYPES.cafeteria;
        return `<div class="hk-biz-card" style="--bc:${def.color}">
          <div class="hk-biz-meta"><span>${def.icon} ${def.shortLabel}</span><span>${esc(b.cityName)}</span></div>
          <h4>${esc(b.customName)}</h4>
          <p>Dueño: ${esc(b.ownerName)}${b.petBreed ? ` · Mascota: ${esc(b.petBreed)}` : ''}</p>
          <div style="display:flex;gap:6px;margin-top:auto;">
            <button type="button" class="hk-biz-btn" style="flex:1;" data-mark-biz="${esc(b.houseId)}">Marcar</button>
            <button type="button" class="hk-biz-btn ghost" data-edit-biz="${esc(b.houseId)}">Remodelar</button>
          </div>
        </div>`;
      }).join('') + '</div>';
    } else {
      html += '<p style="color:#9db2d4;font-size:.78rem;">Aún no has inaugurado negocios. Rescata una mascota (foto P + linterna L) y entrégala a una casa o vende un edificio a un ciudadano (G) para elegir su primer negocio.</p>';
    }

    body.innerHTML = html;

    const colBtn = body.querySelector('#hk-collect-div');
    if (colBtn) {
      colBtn.addEventListener('click', () => {
        const amt = Math.round(this.state.pendingDividend);
        if (amt < 1) return;
        this.state.pendingDividend = 0;
        this.state.totalEarned += amt;
        this.save();
        this.awardDraccoins(amt);
        this.onToast('Dividendos comerciales', `Cobraste +${amt} Draccoins de los negocios de tus ciudades.`);
        this.openCityCommerceModal();
      });
    }
    body.querySelectorAll('[data-convert-house]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = boughtHouses.find((item) => item.id === btn.dataset.convertHouse);
        if (h) this.openBusinessChoiceModal(h);
      });
    });
    body.querySelectorAll('[data-mark-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = this.state.businesses[btn.dataset.markBiz];
        if (!b) return;
        this.onNavigate(b.x, b.z, b.customName);
        this.closeModal();
      });
    });
    body.querySelectorAll('[data-edit-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = this.state.businesses[btn.dataset.editBiz];
        if (b) this.openBusinessChoiceModal(b);
      });
    });
  }

  update(dt, focus) {
    const count = this.state.order.length;
    if (count > 0) {
      this._dividendClock += dt;
      // Cada 45 segundos cada negocio activo aporta +15 D de dividendo comunitario
      if (this._dividendClock >= 45) {
        this._dividendClock = 0;
        this.state.pendingDividend = Math.min(2000, (this.state.pendingDividend || 0) + count * 15);
        this.save();
      }
    }
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    const maxSq = 110 * 110;
    for (let i = 0; i < this.animatedPoles.length; i++) {
      const p = this.animatedPoles[i];
      if ((p.x - fx) * (p.x - fx) + (p.z - fz) * (p.z - fz) > maxSq) continue;
      p.mesh.rotation.y += dt * 2.4;
    }
    for (let i = 0; i < this.animatedCars.length; i++) {
      const c = this.animatedCars[i];
      if ((c.x - fx) * (c.x - fx) + (c.z - fz) * (c.z - fz) > maxSq) continue;
      c.mesh.rotation.y += dt * 0.65;
    }
  }

  dispose() {
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
    this.group.traverse((ch) => {
      if (ch.geometry && ch.geometry.dispose) ch.geometry.dispose();
      if (ch.material && ch.material.dispose) ch.material.dispose();
    });
    if (this._barberTex) this._barberTex.dispose();
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
