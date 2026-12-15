// livingCommerce.js - Ecosistema comercial vivo de las 12 Profesiones y su Evolución en 4 Eras.
// Flujo: Rescatar mascotas para NPCs -> Los NPCs compran casas -> Desbloqueas más de las 12 profesiones
// y sus 4 Eras históricas -> Tú eliges qué profesión abrir en cada casa -> Fachadas 3D evolutivas y servicios jugables.

import * as THREE from 'three';
import {
  ERAS,
  PROFESSIONS_12,
  PROFESSIONS_BY_ID,
  normalizeProfessionId,
  maxEraForRescues,
  isProfessionUnlocked,
  unlockedProfessionsForRescues,
  eraDef,
  professionEraStage
} from './professionsCatalog.js?v=20261224canon12';

export { ERAS, PROFESSIONS_12, PROFESSIONS_BY_ID };
export const BUSINESS_TYPES = PROFESSIONS_BY_ID;

const STORAGE_PREFIX = 'hikland_living_commerce_v1_';

export const OUTFIT_CATALOG = [
  { id: 'default', name: 'Atuendo Original', price: 0, minEra: 1, torso: null, sleeves: null, legs: null, accent: null, accessory: 'none', desc: 'Tu vestimenta base de viajero.' },
  { id: 'explorador_urbano', name: 'Chaqueta Explorador Urbano', price: 45, minEra: 1, torso: 0x264653, sleeves: 0x1d3557, legs: 0x2b2d42, accent: 0x5ee7ff, accessory: 'scarf', desc: 'Chaqueta técnica azul petróleo con bufanda cian.' },
  { id: 'botanico_vivo', name: 'Chaleco Botánico', price: 65, minEra: 1, torso: 0x2d6a4f, sleeves: 0x52b788, legs: 0x3a4033, accent: 0xb7e4c7, accessory: 'belt', desc: 'Chaleco verde bosque con cinturón utilitario.' },
  { id: 'sudadera_costera', name: 'Sudadera Costera Ensenarua', price: 55, minEra: 2, torso: 0x2ec4b6, sleeves: 0xf4f9f9, legs: 0x3d5a80, accent: 0xffd166, accessory: 'scarf', desc: 'Fresca y luminosa, inspirada en Playa Hermosa.' },
  { id: 'montana_carmesi', name: 'Abrigo de Alta Montaña', price: 80, minEra: 2, torso: 0x9b2c2c, sleeves: 0x742a2a, legs: 0x3b3530, accent: 0xffb45e, accessory: 'cape', desc: 'Abrigo térmico carmesí con capa corta de expedición.' },
  { id: 'neon_cyprex', name: 'Chamarra Neón Cyprex', price: 75, minEra: 3, torso: 0x19122e, sleeves: 0x2c1b54, legs: 0x120e21, accent: 0xff2ec4, accessory: 'collar', desc: 'Diseño futurista oscuro con ribetes magenta luminosos.' },
  { id: 'traje_dorado', name: 'Traje Elegante de Gala', price: 95, minEra: 3, torso: 0x1e2430, sleeves: 0x1e2430, legs: 0x171c26, accent: 0xffd166, accessory: 'tie', desc: 'Saco formal con corbata dorada para cerrar grandes tratos.' },
  { id: 'capa_maestro', name: 'Capa Real Hikland 3000', price: 130, minEra: 4, torso: 0x4a1d66, sleeves: 0x311245, legs: 0x1f142e, accent: 0xffd966, accessory: 'cape', desc: 'Atuendo ceremonial púrpura y oro de la Era IV.' }
];

export const BARBER_STYLES = [
  { id: 'natural', name: 'Natural (sin corte extra)', price: 0, minEra: 1, desc: 'Conserva tu peinado original.' },
  { id: 'clasico', name: 'Corte Clásico Peinado', price: 25, minEra: 1, desc: 'Volumen ordenado con mechones fluidos.' },
  { id: 'bob', name: 'Melena Bob Fluida', price: 30, minEra: 1, desc: 'Corte bob elegante con caída suave al movimiento.' },
  { id: 'pompadour', name: 'Pompadour Retro', price: 35, minEra: 2, desc: 'Copete alto con estilo clásico Dixar3D.' },
  { id: 'coleta', name: 'Coleta Alta Fluida', price: 35, minEra: 2, desc: 'Coleta dinámica que ondea al correr y girar.' },
  { id: 'sombrero', name: 'Sombrero Explorador', price: 55, minEra: 2, desc: 'Sombrero de ala ancha ideal para montañas y desierto.' },
  { id: 'rizado', name: 'Rizos Naturales', price: 38, minEra: 2, desc: 'Rizos orgánicos 3D con volumen y rebote suave.' },
  { id: 'mohawk', name: 'Cresta Urbana', price: 40, minEra: 3, desc: 'Corte atrevido de perfil alto.' },
  { id: 'largo', name: 'Melena Larga Ondulada', price: 40, minEra: 3, desc: 'Cabello largo ondulado fluido cayendo sobre los hombros.' },
  { id: 'gorra', name: 'Gorra Callejera', price: 45, minEra: 3, desc: 'Gorra con visera frontal de estilo urbano.' },
  { id: 'gafas_barba', name: 'Gafas Oscuras + Barba', price: 50, minEra: 4, desc: 'Lentes oscuros modernos y barba perfilada de élite.' }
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
  { id: 'pan_dulce', name: 'Pan Dulce Artesanal', price: 10, minEra: 1, hp: 30, stamina: 0.6, buff: null, desc: 'Horneado al fogón por vecinos del barrio (+30 Salud).' },
  { id: 'espresso', name: 'Espresso de Hikland', price: 12, minEra: 1, hp: 20, stamina: 1, buff: { id: 'cafe_speed', label: 'Espresso +Velocidad', seconds: 60, mods: { speedMult: 1.24 } }, desc: 'Restaura resistencia al 100% y acelera tu paso 60 s.' },
  { id: 'te_ensenarua', name: 'Té Tropical de Ensenarua', price: 15, minEra: 2, hp: 55, stamina: 0.7, buff: null, desc: 'Infusión fresca que recupera +55 de salud.' },
  { id: 'capuchino', name: 'Capuchino de Arua', price: 18, minEra: 3, hp: 40, stamina: 1, buff: { id: 'cafe_stamina', label: 'Capuchino Vital', seconds: 90, mods: { staminaRegen: 2.2 } }, desc: '+40 Salud y regeneración rápida de energía 90 s.' },
  { id: 'combo_maestro', name: 'Elixir Molecular 3000', price: 28, minEra: 4, hp: 100, stamina: 1, buff: { id: 'cafe_turbo', label: 'Energía 3000', seconds: 110, mods: { speedMult: 1.28, staminaRegen: 2.4 } }, desc: 'Salud y energía al 100% + impulso prolongado de Era IV.' }
];

export const DEALERSHIP_CATALOG = [
  { preset: 'bocho', name: 'Bocho Clásico', price: 110, minEra: 1, tag: 'Era I · Urbano', desc: 'Compacto, ágil y económico para recorrer cada calle y villa.' },
  { preset: 'sedan', name: 'Sedán Ejecutivo', price: 165, minEra: 1, tag: 'Era I · Equilibrado', desc: 'Confortable, estable y confiable para viajes largos.' },
  { preset: 'moto', name: 'Motocicleta Urbana', price: 140, minEra: 2, tag: 'Era II · Ágil', desc: 'Rápida y ligera para explorar senderos y avenidas.' },
  { preset: 'pickup', name: 'Pickup 4×4 de Montaña', price: 210, minEra: 2, tag: 'Era II · 4×4', desc: 'Ideal para subir cerros, caminos de tierra y desierto.' },
  { preset: 'truck', name: 'Camión de Carga', price: 260, minEra: 3, tag: 'Era III · Carga', desc: 'Robusto para el comercio regional entre ciudades.' },
  { preset: 'sports', name: 'Deportivo Turbo', price: 320, minEra: 3, tag: 'Era III · Turbo', desc: 'Aceleración sobresaliente y manejo deportivo.' },
  { preset: 'jetski', name: 'Moto Acuática', price: 240, minEra: 3, tag: 'Era III · Marino', desc: 'Surca las olas de Playa Hermosa y las bahías.' },
  { preset: 'avioneta', name: 'Avioneta Ligera 3000', price: 460, minEra: 4, tag: 'Era IV · Aéreo', desc: 'Sobrevuela toda Hikland desde las alturas.' }
];

const CARTOGRAPHY_DESTINATIONS = [
  { id: 'sierra_rocio', name: 'Sierra del Rocío · Gruta detrás de la Cascada', x: 585, z: -265, minEra: 1 },
  { id: 'cerros_roca_roja', name: 'Cerros de Roca Roja · Cráter de Obsidiana', x: 755, z: 640, minEra: 1 },
  { id: 'cumbres_escarcha', name: 'Cumbres de Escarcha · Gruta de Amatista', x: -985, z: -185, minEra: 2 },
  { id: 'playa_hermosa', name: 'Playa Hermosa y Muelle de Ensenarua', x: 965, z: 112, minEra: 2 },
  { id: 'dunas_serpientes', name: 'Dunas del Sol · Hábitat de Serpientes', x: -330, z: 225, minEra: 3 },
  { id: 'costa_focas', name: 'Costa Helada de Arua · Hábitat de Focas', x: -1080, z: -120, minEra: 3 },
  { id: 'cerro_pirita', name: 'Cerro de Pirita · Grieta del Ámbar', x: 205, z: 580, minEra: 4 }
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

function makeSignTexture(title, sub, accentHex, eraRoman = 'I') {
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
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${String(title || 'OFICIO').slice(0, 11).toUpperCase()} · ${eraRoman}`, 128, 34);
  ctx.fillStyle = '#eef5ff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(String(sub || '').slice(0, 24), 128, 68);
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
      padding: 16px; background: rgba(4, 9, 18, .86); backdrop-filter: blur(8px);
    }
    .hk-biz-modal.hidden { display: none; }
    .hk-biz-panel {
      width: min(980px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(255, 209, 102, .48);
      background: linear-gradient(155deg, #111b2e, #070d18 70%, #0e1628);
      box-shadow: 0 30px 90px rgba(0, 0, 0, .74); color: #eef4ff;
    }
    .hk-biz-head {
      display: flex; align-items: center; gap: 12px; padding: 14px 18px;
      border-bottom: 1px solid rgba(255, 209, 102, .2);
      background: radial-gradient(circle at 12% 0%, rgba(255, 209, 102, .14), transparent 55%);
    }
    .hk-biz-head small { display: block; color: #ffd166; font: 800 .56rem monospace; letter-spacing: .2em; }
    .hk-biz-head h2 { margin: 2px 0 0; font-size: 1.1rem; color: #fff; }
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
    .hk-biz-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .hk-biz-tab {
      padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(142,172,220,.28);
      background: rgba(255,255,255,.04); color: #a7bce0; font: 800 .64rem monospace; cursor: pointer;
    }
    .hk-biz-tab.active { border-color: #ffd166; background: rgba(255,209,102,.16); color: #ffe8a3; }
    .hk-biz-input-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }
    .hk-biz-input-row label { font: 700 .64rem monospace; color: #9db2d4; }
    .hk-biz-input {
      flex: 1; min-width: 200px; padding: 9px 12px; border-radius: 10px;
      border: 1px solid rgba(255, 209, 102, .35); background: rgba(0,0,0,.38);
      color: #fff; font: 700 .82rem monospace; outline: none;
    }
    .hk-biz-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 11px; }
    .hk-biz-card {
      padding: 12px 13px; border-radius: 16px; border: 1px solid rgba(142, 172, 220, .24);
      background: rgba(255, 255, 255, .035); display: flex; flex-direction: column; gap: 7px;
      transition: border-color .16s ease, transform .14s ease;
    }
    .hk-biz-card:hover { border-color: var(--bc, #ffd166); transform: translateY(-2px); }
    .hk-biz-card.active { border-color: #7dffae; background: rgba(125, 255, 174, .09); }
    .hk-biz-card.locked { opacity: .52; filter: grayscale(.3); }
    .hk-biz-icon { font-size: 1.55rem; line-height: 1; }
    .hk-biz-card h4 { margin: 0; font-size: .9rem; color: #fff; }
    .hk-biz-card p { margin: 0; font-size: .73rem; color: #b8cae6; line-height: 1.42; }
    .hk-biz-meta { display: flex; justify-content: space-between; align-items: center; font: 800 .62rem monospace; color: #ffd166; gap: 6px; }
    .hk-biz-btn {
      padding: 8px 11px; border-radius: 10px; border: 1px solid rgba(255, 209, 102, .5);
      background: rgba(255, 209, 102, .14); color: #ffe699; font: 800 .64rem monospace;
      cursor: pointer; text-align: center;
    }
    .hk-biz-btn:hover:not(:disabled) { background: rgba(255, 209, 102, .24); color: #fff; }
    .hk-biz-btn:disabled { opacity: .45; cursor: default; }
    .hk-biz-btn.ghost { border-color: rgba(142,172,220,.32); background: rgba(255,255,255,.05); color: #cfe0fb; }
    .hk-biz-btn.green { border-color: rgba(125,255,174,.6); background: rgba(125,255,174,.14); color: #b8ffd6; }
    .hk-biz-btn.purple { border-color: rgba(197,139,255,.65); background: rgba(197,139,255,.16); color: #e4c4ff; }
    .hk-era-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 8px 0 12px; }
    .hk-era-step {
      padding: 7px 8px; border-radius: 10px; border: 1px solid rgba(142,172,220,.2);
      background: rgba(0,0,0,.28); font: 700 .58rem monospace; color: #8da4c8;
    }
    .hk-era-step b { display: block; font-size: .68rem; color: #cfe0fb; margin-bottom: 2px; }
    .hk-era-step.reached { border-color: var(--ec, #ffd166); background: rgba(255,209,102,.08); color: #e6f0ff; }
    .hk-era-step.reached b { color: var(--ec, #ffd166); }
    .hk-era-step.current { box-shadow: 0 0 0 1px var(--ec, #ffd166), 0 0 14px rgba(255,209,102,.2); }
    .hk-prof-atlas-card {
      padding: 13px 14px; border-radius: 16px; border: 1px solid rgba(142,172,220,.24);
      background: rgba(255,255,255,.03); margin-bottom: 10px;
    }
    .hk-prof-atlas-card.locked { opacity: .58; }
    .hk-prof-atlas-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
    .hk-prof-atlas-head h4 { margin: 0; font-size: .95rem; color: #fff; }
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
    @media (max-width: 680px) {
      .hk-era-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `;
  document.head.appendChild(style);
}

function defaultState() {
  return {
    version: 2,
    businesses: {}, // houseId -> { id, houseId, type, era, customName, ownerName, petBreed, cityName, x, z, w, d, createdAt }
    order: [],
    professionEras: {}, // profId -> max era reached (1..4)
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
    this.getRescuedPetsCount = options.getRescuedPetsCount || (() => 0);
    this.spendDraccoins = options.spendDraccoins || (() => false);
    this.awardDraccoins = options.awardDraccoins || (() => {});
    this.onApplyBuff = options.onApplyBuff || (() => {});
    this.onSpawnVehicle = options.onSpawnVehicle || (() => null);
    this.onStyleChanged = options.onStyleChanged || (() => {});
    this.onProfessionService = options.onProfessionService || (() => ({ ok: true }));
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
    this.animatedSpinners = []; // { id, mesh, x, z, speed, axis }
    this._dividendClock = 0;
    this._modal = null;
    this.opened = false;

    this._barberTex = makeBarberPoleTexture();
    this._sharedMats = {
      dark: new THREE.MeshLambertMaterial({ color: 0x1c2433, flatShading: true }),
      wood: new THREE.MeshLambertMaterial({ color: 0x855a36, flatShading: true }),
      bronze: new THREE.MeshLambertMaterial({ color: 0xb68544, flatShading: true }),
      metal: new THREE.MeshLambertMaterial({ color: 0xadb8c7, flatShading: true }),
      gold: new THREE.MeshLambertMaterial({ color: 0xf4c44e, flatShading: true }),
      white: new THREE.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true })
    };

    injectCommerceStyles();
    this.rebuildStorefronts();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object') return defaultState();
      const base = defaultState();
      const businesses = raw.businesses && typeof raw.businesses === 'object' ? raw.businesses : {};
      for (const b of Object.values(businesses)) {
        if (!b) continue;
        b.type = normalizeProfessionId(b.type);
        if (!Number.isFinite(b.era)) b.era = 1;
      }
      return {
        ...base,
        ...raw,
        businesses,
        order: Array.isArray(raw.order) ? raw.order : [],
        professionEras: raw.professionEras && typeof raw.professionEras === 'object' ? raw.professionEras : {},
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
    const businesses = snapshot.businesses && typeof snapshot.businesses === 'object' ? snapshot.businesses : {};
    for (const b of Object.values(businesses)) {
      if (!b) continue;
      b.type = normalizeProfessionId(b.type);
      if (!Number.isFinite(b.era)) b.era = 1;
    }
    this.state = {
      ...base,
      ...snapshot,
      businesses,
      order: Array.isArray(snapshot.order) ? snapshot.order : [],
      professionEras: snapshot.professionEras && typeof snapshot.professionEras === 'object' ? snapshot.professionEras : {},
      ownedOutfits: Array.isArray(snapshot.ownedOutfits) && snapshot.ownedOutfits.length ? snapshot.ownedOutfits : ['default'],
      ownedHairStyles: Array.isArray(snapshot.ownedHairStyles) && snapshot.ownedHairStyles.length ? snapshot.ownedHairStyles : ['natural']
    };
    this.save();
    this.rebuildStorefronts();
    this.onStyleChanged();
  }

  getRescuedCount() {
    return Math.max(0, Number(this.getRescuedPetsCount()) || 0);
  }

  getCurrentUnlockedEra() {
    return maxEraForRescues(this.getRescuedCount());
  }

  getBusinesses() {
    return this.state.order.map((id) => this.state.businesses[id]).filter(Boolean);
  }

  getBusinessByHouse(houseId) {
    return this.state.businesses[houseId] || null;
  }

  getMapLandmarks() {
    return this.getBusinesses().map((b) => {
      const def = PROFESSIONS_BY_ID[b.type] || PROFESSIONS_12[0];
      const ed = eraDef(b.era || 1);
      return {
        id: 'biz_' + b.houseId,
        name: `${def.icon} ${b.customName} (Era ${ed.roman})`,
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
    const normType = normalizeProfessionId(typeId);
    const def = PROFESSIONS_BY_ID[normType];
    if (!houseInfo || !houseInfo.id || !def) return null;
    const rescued = this.getRescuedCount();
    if (!isProfessionUnlocked(normType, rescued)) {
      this.onToast('Profesión bloqueada', `Rescata ${def.unlockRescues} mascotas para desbloquear ${def.name} (llevas ${rescued}).`);
      return null;
    }
    const prev = this.state.businesses[houseInfo.id];
    const isRemodel = !!prev;
    const initialEra = isRemodel ? (prev.era || 1) : 1;
    const stage = professionEraStage(def.id, initialEra);
    const cityName = houseInfo.cityName || this.getCityNameAt(houseInfo.x, houseInfo.z);
    const defaultPick = stage ? stage.title : def.defaultNames[hashStr(houseInfo.id + typeId) % def.defaultNames.length];
    const finalName = String(customName || '').trim() || defaultPick;
    const record = {
      id: houseInfo.id,
      houseId: houseInfo.id,
      type: def.id,
      era: initialEra,
      customName: finalName,
      ownerName: houseInfo.ownerName || (prev ? prev.ownerName : 'Vecino emprendedor'),
      petBreed: houseInfo.petBreed || (prev ? prev.petBreed : ''),
      cityName,
      x: Number(houseInfo.x) || 0,
      z: Number(houseInfo.z) || 0,
      w: Math.max(5, Number(houseInfo.w) || 8),
      d: Math.max(5, Number(houseInfo.d) || 8),
      createdAt: isRemodel ? prev.createdAt : Date.now()
    };
    this.state.businesses[record.houseId] = record;
    if (!this.state.order.includes(record.houseId)) this.state.order.push(record.houseId);
    this.state.professionEras[def.id] = Math.max(this.state.professionEras[def.id] || 1, record.era);
    this.save();
    this.buildStorefront(record);
    const ed = eraDef(record.era);
    if (!isRemodel) {
      this.awardDraccoins(40);
      this.onToast(
        `${def.icon} ¡${def.name} inaugurada!`,
        `${record.ownerName} abrió "${record.customName}" (Era ${ed.roman}: ${ed.name}) en ${cityName}. +40 D.`
      );
    } else {
      this.onToast(`${def.icon} Oficio remodelado`, `Ahora funciona como "${record.customName}" (${def.name} · Era ${ed.roman}).`);
    }
    return record;
  }

  evolveBusiness(houseId) {
    const biz = this.state.businesses[houseId];
    if (!biz) return { ok: false, reason: 'Negocio no encontrado.' };
    const curEra = biz.era || 1;
    if (curEra >= 4) return { ok: false, reason: 'Este negocio ya alcanzó la Era IV (Fantasía utópica).' };
    const nextEra = curEra + 1;
    const nextDef = eraDef(nextEra);
    const rescued = this.getRescuedCount();
    if (rescued < nextDef.unlockRescues) {
      return { ok: false, reason: `Necesitas ${nextDef.unlockRescues} mascotas rescatadas para evolucionar a Era ${nextDef.roman} (llevas ${rescued}).` };
    }
    if (!this.spendDraccoins(nextDef.upgradeCost)) {
      return { ok: false, reason: `Necesitas ${nextDef.upgradeCost} Draccoins para evolucionar a Era ${nextDef.roman}.` };
    }
    biz.era = nextEra;
    const stage = professionEraStage(biz.type, nextEra);
    const prevStage = professionEraStage(biz.type, curEra);
    if (prevStage && biz.customName === prevStage.title && stage) {
      biz.customName = stage.title;
    }
    this.state.professionEras[biz.type] = Math.max(this.state.professionEras[biz.type] || 1, nextEra);
    this.save();
    this.buildStorefront(biz);
    const pDef = PROFESSIONS_BY_ID[biz.type] || PROFESSIONS_12[0];
    this.onToast(
      `✨ Evolución a Era ${nextDef.roman} · ${nextDef.name}`,
      `${pDef.icon} "${biz.customName}" ahora es ${stage.title}. ¡Nuevos servicios y fachada 3D mejorada!`
    );
    return { ok: true, biz, era: nextDef, stage };
  }

  getNearestBusiness(x, z, maxDist = 11.5) {
    let best = null;
    let bestD = maxDist;
    for (const id of this.state.order) {
      const b = this.state.businesses[id];
      if (!b) continue;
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
    this.animatedSpinners.length = 0;
    for (const b of this.getBusinesses()) this.buildStorefront(b);
  }

  buildStorefront(b) {
    if (!this.scene || !b) return;
    const prev = this.storefrontNodes.get(b.houseId);
    if (prev && prev.parent) prev.parent.remove(prev);
    this.animatedSpinners = this.animatedSpinners.filter((p) => p.id !== b.houseId);

    const def = PROFESSIONS_BY_ID[b.type] || PROFESSIONS_12[0];
    const era = Math.max(1, Math.min(4, Number(b.era) || 1));
    const ed = eraDef(era);
    const g = new THREE.Group();
    g.name = 'storefront_' + b.houseId;
    const frontZ = b.z + b.d * 0.5 + 1.25;
    const groundY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(b.x, frontZ) : 0;
    g.position.set(b.x, groundY, frontZ);

    const awningMat = new THREE.MeshLambertMaterial({ color: def.awningHex, flatShading: true });
    const accentMat = new THREE.MeshBasicMaterial({ color: def.hex });
    const eraMat = new THREE.MeshBasicMaterial({ color: ed.hex });
    const postMat = era === 1 ? this._sharedMats.wood : (era === 2 ? this._sharedMats.bronze : (era === 3 ? this._sharedMats.dark : this._sharedMats.gold));

    // 1. Toldo / marquesina evolutiva según la Era (I madera -> II bronce -> III neón -> IV titanio-oro)
    const awningW = Math.min(8.6, Math.max(4.4, b.w * 0.72));
    const awning = new THREE.Mesh(new THREE.BoxGeometry(awningW, era >= 3 ? 0.28 : 0.22, 2.25), awningMat);
    awning.position.set(0, 3.15, 0.45);
    awning.rotation.x = era >= 3 ? 0.08 : 0.22;
    g.add(awning);

    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(era >= 2 ? 0.1 : 0.08, 0.11, 3.05, 6), postMat);
      post.position.set(s * (awningW * 0.45), 1.52, 1.38);
      g.add(post);
    }

    // Franja arquitectónica por Era (II bronce, III neón brillante, IV doble neón + halo holográfico flotante)
    if (era >= 2) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(awningW + 0.12, 0.12, 0.14), era >= 3 ? eraMat : this._sharedMats.gold);
      trim.position.set(0, 3.05, 1.58);
      g.add(trim);
    }
    if (era >= 4) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.06, 8, 24),
        new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.78 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 5.15, 0.35);
      g.add(halo);
      this.animatedSpinners.push({ id: b.houseId, mesh: halo, x: b.x, z: frontZ, speed: 1.4, axis: 'z' });
    }

    // 2. Letrero con el oficio y la Era (I / II / III / IV)
    const signTex = makeSignTexture(def.shortLabel, b.customName, era >= 3 ? ed.color : def.color, ed.roman);
    const signMat = signTex ? new THREE.MeshBasicMaterial({ map: signTex }) : accentMat;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.2, 0.16), postMat);
    signBoard.position.set(0, 4.18, 0.25);
    g.add(signBoard);
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 1.06), signMat);
    signFace.position.set(0, 4.18, 0.34);
    g.add(signFace);

    // 3. Mobiliario / emblema 3D temático para las 12 profesiones canónicas
    if (b.type === 'forjador') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.55), this._sharedMats.dark);
      base.position.set(-1.35, 0.28, 1.25);
      g.add(base);
      const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 0.42), this._sharedMats.metal);
      anvil.position.set(-1.35, 0.68, 1.25);
      g.add(anvil);
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(era >= 3 ? 0.34 : 0.24, 0), accentMat);
      ember.position.set(1.35, 0.95, 1.25);
      g.add(ember);
      this.animatedSpinners.push({ id: b.houseId, mesh: ember, x: b.x, z: frontZ, speed: 1.8, axis: 'y' });
    } else if (b.type === 'curandero') {
      for (const s of [-1.4, 1.4]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.55, 8), this._sharedMats.wood);
        pot.position.set(s, 0.28, 1.15);
        g.add(pot);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), awningMat);
        bush.position.set(s, 0.85, 1.15);
        g.add(bush);
      }
      const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.26, 8), this._sharedMats.bronze);
      mortar.position.set(0, 0.13, 1.35);
      g.add(mortar);
    } else if (b.type === 'narrador') {
      const lectern = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.6), this._sharedMats.wood);
      lectern.position.set(-1.25, 0.5, 1.25);
      g.add(lectern);
      const tome = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.46), accentMat);
      tome.position.set(-1.25, 1.08, 1.25);
      tome.rotation.x = 0.25;
      g.add(tome);
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 8), this._sharedMats.white);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(1.25, 0.95, 1.25);
      g.add(scroll);
    } else if (b.type === 'panadero') {
      const oven = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), this._sharedMats.wood);
      oven.position.set(-1.35, 0.1, 1.15);
      g.add(oven);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.7), this._sharedMats.wood);
      counter.position.set(1.25, 0.4, 1.25);
      g.add(counter);
      for (const lx of [-0.32, 0.32]) {
        const loaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), this._sharedMats.gold);
        loaf.position.set(1.25 + lx, 0.89, 1.25);
        g.add(loaf);
      }
      if (era >= 2) {
        const blades = new THREE.Group();
        blades.position.set(-1.35, 1.75, 1.45);
        blades.add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.06), this._sharedMats.white));
        blades.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 0.06), this._sharedMats.white));
        g.add(blades);
        this.animatedSpinners.push({ id: b.houseId, mesh: blades, x: b.x, z: frontZ, speed: 1.5, axis: 'z' });
      }
    } else if (b.type === 'mercader') {
      const stall = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.85, 0.85), this._sharedMats.wood);
      stall.position.set(-1.1, 0.42, 1.25);
      g.add(stall);
      const scalePost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.65, 6), this._sharedMats.gold);
      scalePost.position.set(-1.1, 1.15, 1.25);
      g.add(scalePost);
      const scaleBar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.06), this._sharedMats.gold);
      scaleBar.position.set(-1.1, 1.44, 1.25);
      g.add(scaleBar);
      this.animatedSpinners.push({ id: b.houseId, mesh: scaleBar, x: b.x, z: frontZ, speed: 0.9, axis: 'y' });
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), this._sharedMats.bronze);
      crate.position.set(1.35, 0.34, 1.25);
      g.add(crate);
    } else if (b.type === 'guia') {
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.22, 14), this._sharedMats.dark);
      dais.position.set(0, 0.11, 2.0);
      g.add(dais);
      const car = new THREE.Group();
      car.position.set(0, 0.48, 2.0);
      car.add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 2.05), awningMat));
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.05), this._sharedMats.white);
      cab.position.set(0, 0.32, -0.08);
      car.add(cab);
      g.add(car);
      this.animatedSpinners.push({ id: b.houseId, mesh: car, x: b.x, z: frontZ, speed: 0.7, axis: 'y' });
    } else if (b.type === 'constructor') {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), this._sharedMats.white);
      ped.position.set(-1.35, 0.42, 1.25);
      g.add(ped);
      const sculpt = new THREE.Mesh(new THREE.TorusKnotGeometry(0.32, 0.09, 28, 6), awningMat);
      sculpt.position.set(-1.35, 1.32, 1.25);
      g.add(sculpt);
      this.animatedSpinners.push({ id: b.houseId, mesh: sculpt, x: b.x, z: frontZ, speed: 0.9, axis: 'y' });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 6, 12, Math.PI), this._sharedMats.bronze);
      arch.position.set(1.35, 0.55, 1.25);
      g.add(arch);
    } else if (b.type === 'musico') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.18, 12), this._sharedMats.wood);
      body.rotation.x = Math.PI / 2;
      body.position.set(1.45, 1.45, 1.35);
      g.add(body);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.1), this._sharedMats.gold);
      neck.position.set(1.45, 2.25, 1.35);
      g.add(neck);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.62, 10), awningMat);
      drum.position.set(-1.35, 0.31, 1.25);
      g.add(drum);
    } else if (b.type === 'tejedor') {
      for (const s of [-1.25, 1.25]) {
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.18, 8), this._sharedMats.dark);
        stand.position.set(s, 0.09, 0.95);
        g.add(stand);
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 8), s < 0 ? awningMat : accentMat);
        torso.position.set(s, 1.0, 0.95);
        g.add(torso);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), this._sharedMats.white);
        head.position.set(s, 1.62, 0.95);
        g.add(head);
      }
    } else if (b.type === 'astronomo') {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.95, 8), this._sharedMats.bronze);
      stand.position.set(0, 0.48, 1.45);
      g.add(stand);
      const orb = new THREE.Group();
      orb.position.set(0, 1.4, 1.45);
      orb.add(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 18), this._sharedMats.gold));
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 6, 18), accentMat);
      r2.rotation.x = Math.PI / 2;
      orb.add(r2);
      g.add(orb);
      this.animatedSpinners.push({ id: b.houseId, mesh: orb, x: b.x, z: frontZ, speed: 1.2, axis: 'y' });
    } else if (b.type === 'maestro') {
      const easel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 0.12), this._sharedMats.dark);
      easel.position.set(-1.25, 1.15, 1.25);
      g.add(easel);
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), accentMat);
      prism.position.set(1.3, 1.25, 1.25);
      g.add(prism);
      this.animatedSpinners.push({ id: b.houseId, mesh: prism, x: b.x, z: frontZ, speed: 1.4, axis: 'y' });
    } else if (b.type === 'anfitrion') {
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
      const poleMat = this._barberTex ? new THREE.MeshBasicMaterial({ map: this._barberTex }) : accentMat;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.25, 12), poleMat);
      pole.position.set(awningW * 0.45, 2.05, 1.55);
      g.add(pole);
      this.animatedSpinners.push({ id: b.houseId, mesh: pole, x: b.x, z: frontZ, speed: 2.2, axis: 'y' });
    }

    // 4. Compañero animal 3D descansando junto a la fachada (perro / gato según el oficio y la era)
    const companionGroup = this._buildCompanionAnimal(def.companionKind || 'dog', b.type === 'forjador' && era >= 2 ? 'both' : null);
    companionGroup.position.set(awningW * 0.44 + 0.75, 0, 1.45);
    g.add(companionGroup);

    // Aro discreto en el suelo con el color de la Era actual
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.08, 20),
      new THREE.MeshBasicMaterial({ color: era >= 3 ? ed.hex : def.hex, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.06, 1.9);
    g.add(ring);

    this.group.add(g);
    this.storefrontNodes.set(b.houseId, g);
  }

  _buildCompanionAnimal(kind = 'dog', overrideKind = null) {
    const mode = overrideKind || kind;
    const root = new THREE.Group();
    const makePet = (isCat, ox) => {
      const p = new THREE.Group();
      p.position.set(ox, 0, 0);
      const furMat = isCat ? this._sharedMats.white : this._sharedMats.bronze;
      const body = new THREE.Mesh(new THREE.BoxGeometry(isCat ? 0.28 : 0.38, isCat ? 0.22 : 0.32, isCat ? 0.42 : 0.56), furMat);
      body.position.set(0, isCat ? 0.18 : 0.24, 0);
      p.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(isCat ? 0.24 : 0.3, isCat ? 0.22 : 0.28, isCat ? 0.24 : 0.32), furMat);
      head.position.set(0, isCat ? 0.36 : 0.46, isCat ? 0.18 : 0.26);
      p.add(head);
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, isCat ? 0.12 : 0.09, 4), isCat ? this._sharedMats.gold : this._sharedMats.wood);
        ear.position.set(sx * 0.08, isCat ? 0.5 : 0.62, isCat ? 0.18 : 0.24);
        p.add(ear);
      }
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), furMat);
      tail.position.set(0, isCat ? 0.32 : 0.34, isCat ? -0.22 : -0.3);
      tail.rotation.x = -0.45;
      p.add(tail);
      return p;
    };
    if (mode === 'both') {
      root.add(makePet(false, -0.25));
      root.add(makePet(true, 0.32));
    } else {
      root.add(makePet(mode === 'cat', 0));
    }
    return root;
  }

  // Aplica ropa (Sastrería/Boutique) y estilo (Barbería) directamente en el modelo 3D del personaje
  applyStyleToCharacter(characterApi) {
    if (!characterApi || !characterApi.parts) return;
    const outfit = OUTFIT_CATALOG.find((o) => o.id === this.state.equippedOutfit) || OUTFIT_CATALOG[0];
    const styleId = this.state.equippedHairStyle || 'natural';
    const colorObj = BARBER_COLORS.find((c) => c.id === this.state.equippedHairColor) || BARBER_COLORS[0];

    // Ruta nativa realista Dixar3D: prendas esculpidas fluidas + cabello 3D fluido real
    if (characterApi.isRealistic && typeof characterApi.applyCommerceOutfit === 'function') {
      characterApi.applyCommerceOutfit(outfit);
      if (typeof characterApi.applyCommerceHair === 'function') {
        characterApi.applyCommerceHair(styleId, colorObj.hex);
      }
      return;
    }

    const { body, head, armL, armR, legL, legR } = characterApi.parts;
    const cleanup = (parent) => {
      if (!parent) return;
      for (let i = parent.children.length - 1; i >= 0; i--) {
        const ch = parent.children[i];
        if (ch && ch.userData && ch.userData.commerceStyle) parent.remove(ch);
      }
    };
    cleanup(body); cleanup(head); cleanup(armL); cleanup(armR); cleanup(legL); cleanup(legR);

    if (outfit && outfit.id !== 'default' && body) {
      const jacketMat = new THREE.MeshStandardMaterial({ color: outfit.torso, roughness: 0.62, metalness: 0.08 });
      const sleeveMat = new THREE.MeshStandardMaterial({ color: outfit.sleeves, roughness: 0.65, metalness: 0.06 });
      const legMat = new THREE.MeshStandardMaterial({ color: outfit.legs, roughness: 0.72, metalness: 0.04 });
      const accentMat = new THREE.MeshStandardMaterial({ color: outfit.accent, emissive: outfit.accent, emissiveIntensity: 0.25, roughness: 0.4 });
      const tag = (mesh) => { mesh.userData.commerceStyle = true; return mesh; };
      body.add(tag(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.97, 0.4), jacketMat)));
      if (outfit.accessory === 'scarf') {
        const sc = tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.44), accentMat));
        sc.position.set(0, 0.44, 0.02); body.add(sc);
      } else if (outfit.accessory === 'collar') {
        const col = tag(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.44), accentMat));
        col.position.set(0, 0.42, 0); body.add(col);
      } else if (outfit.accessory === 'tie') {
        const tie = tag(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.05), accentMat));
        tie.position.set(0, 0.12, 0.22); body.add(tie);
      } else if (outfit.accessory === 'belt') {
        const belt = tag(new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.12, 0.43), accentMat));
        belt.position.set(0, -0.32, 0); body.add(belt);
      } else if (outfit.accessory === 'cape') {
        const cape = tag(new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.05, 0.06), accentMat));
        cape.position.set(0, -0.05, -0.25); cape.rotation.x = 0.14; body.add(cape);
      }
      for (const arm of [armL, armR]) {
        if (!arm) continue;
        const sl = tag(new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.76, 0.25), sleeveMat));
        sl.position.set(0, -0.38, 0); arm.add(sl);
      }
      for (const leg of [legL, legR]) {
        if (!leg) continue;
        const pant = tag(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.74, 0.31), legMat));
        pant.position.set(0, -0.37, 0); leg.add(pant);
      }
    }

    if (styleId !== 'natural' && head) {
      const hairMat = new THREE.MeshStandardMaterial({ color: colorObj.hex, roughness: 0.72, metalness: 0.05 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x10151f, roughness: 0.25, metalness: 0.5 });
      const tag = (mesh) => { mesh.userData.commerceStyle = true; return mesh; };
      if (styleId === 'clasico') {
        const top = tag(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.55), hairMat));
        top.position.set(0, 0.28, -0.01); head.add(top);
        const back = tag(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.14), hairMat));
        back.position.set(0, 0.1, -0.23); head.add(back);
      } else if (styleId === 'pompadour') {
        const top = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.62), hairMat));
        top.position.set(0, 0.32, 0.06); top.rotation.x = -0.14; head.add(top);
      } else if (styleId === 'mohawk') {
        const crest = tag(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.58), hairMat));
        crest.position.set(0, 0.36, 0); head.add(crest);
      } else if (styleId === 'largo') {
        const top = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.56), hairMat));
        top.position.set(0, 0.28, 0); head.add(top);
        const back = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.18), hairMat));
        back.position.set(0, -0.12, -0.24); head.add(back);
      } else if (styleId === 'gorra') {
        const dome = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), hairMat));
        dome.position.set(0, 0.28, 0); head.add(dome);
        const brim = tag(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.32), darkMat));
        brim.position.set(0, 0.2, 0.34); head.add(brim);
      } else if (styleId === 'sombrero') {
        const brim = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.06, 14), hairMat));
        brim.position.set(0, 0.25, 0); head.add(brim);
        const crown = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.26, 12), hairMat));
        crown.position.set(0, 0.39, 0); head.add(crown);
      } else if (styleId === 'gafas_barba') {
        const glasses = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), darkMat));
        glasses.position.set(0, 0.04, 0.26); head.add(glasses);
        const beard = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.14), hairMat));
        beard.position.set(0, -0.18, 0.21); head.add(beard);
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
          <small id="hk-biz-kicker">12 PROFESIONES · 4 ERAS DE HIKLAND</small>
          <h2 id="hk-biz-title">Comercio Vivo</h2>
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

  // Selector de las 12 profesiones cuando un NPC compra una casa tras rescatarle su mascota
  openBusinessChoiceModal(houseInfo) {
    if (!houseInfo || !houseInfo.id) return;
    const existing = this.getBusinessByHouse(houseInfo.id);
    const rescued = this.getRescuedCount();
    const unlockedCount = unlockedProfessionsForRescues(rescued).length;
    const maxEra = this.getCurrentUnlockedEra();
    const cityName = houseInfo.cityName || this.getCityNameAt(houseInfo.x, houseInfo.z);
    const body = this._openShell(
      `12 PROFESIONES · ${unlockedCount}/12 ACTIVAS · ERA ${eraDef(maxEra).roman} · ${cityName.toUpperCase()}`,
      existing ? `Remodelar · ${existing.customName}` : '¡El vecino compró la casa! Elige una de las 12 profesiones'
    );

    const petLine = houseInfo.petBreed
      ? `Tras rescatar a <b>${esc(houseInfo.petBreed)}</b>, <b>${esc(houseInfo.ownerName || 'el vecino')}</b> compró esta casa.`
      : `<b>${esc(houseInfo.ownerName || 'El vecino')}</b> adquirió esta casa en <b>${esc(cityName)}</b>.`;

    const cards = PROFESSIONS_12.map((p) => {
      const unlocked = isProfessionUnlocked(p.id, rescued);
      const era1 = p.eras[0];
      const era4 = p.eras[3];
      return `
        <div class="hk-biz-card ${existing && existing.type === p.id ? 'active' : ''} ${unlocked ? '' : 'locked'}" style="--bc:${p.color}">
          <div class="hk-biz-meta">
            <span>${p.icon} #${p.order} · ${p.shortLabel}</span>
            <span>${unlocked ? 'ACTIVA' : `🔒 ${p.unlockRescues} rescates`}</span>
          </div>
          <h4>${esc(p.name)}</h4>
          <p>${esc(p.desc)}</p>
          <p style="font-size:.66rem;color:#7dffae;"><b>🐾 Compañero animal:</b> ${esc(p.animalCompanion)}</p>
          <p style="font-size:.64rem;color:#93acd1;"><b>4 Eras:</b> ${esc(era1.title)} → … → ${esc(era4.title)}</p>
          <button type="button" class="hk-biz-btn ${unlocked ? '' : 'ghost'}" data-pick-biz="${p.id}" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? (existing && existing.type === p.id ? 'Mantener profesión' : `Ofrecer ${p.shortLabel}`) : `Rescata ${Math.max(0, p.unlockRescues - rescued)} más`}
          </button>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div class="hk-biz-banner">${petLine} Llevas <b>${rescued}</b> mascotas rescatadas (<b>${unlockedCount}/12</b> profesiones activas · Era máx. desbloqueada: <b>Era ${eraDef(maxEra).roman} — ${eraDef(maxEra).name}</b>).<br>Elige la profesión que emprenderá en <b>${esc(cityName)}</b> (+40 Draccoins al inaugurar):</div>
      <div class="hk-biz-input-row">
        <label for="hk-biz-name-in">Nombre del local (opcional):</label>
        <input id="hk-biz-name-in" class="hk-biz-input" maxlength="28" placeholder="Déjalo vacío para usar el nombre histórico de la Era..." value="${esc(existing ? existing.customName : '')}" />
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
        if (created) {
          this.closeModal();
          this.openBusinessModal(created);
        }
      });
    });
    const later = body.querySelector('#hk-biz-later');
    if (later) later.addEventListener('click', () => this.closeModal());
  }

  _renderEraTimelineHtml(biz, rescued) {
    const def = PROFESSIONS_BY_ID[biz.type] || PROFESSIONS_12[0];
    const curEra = biz.era || 1;
    const nextEra = curEra < 4 ? eraDef(curEra + 1) : null;
    const canEvolve = nextEra && rescued >= nextEra.unlockRescues;
    const steps = def.eras.map((st) => {
      const ed = eraDef(st.era);
      const reached = st.era <= curEra;
      const current = st.era === curEra;
      return `<div class="hk-era-step ${reached ? 'reached' : ''} ${current ? 'current' : ''}" style="--ec:${ed.color}">
        <b>Era ${ed.roman} · ${esc(st.title)}</b>
        <span>${esc(st.desc)}</span>
      </div>`;
    }).join('');

    const evolveBtn = nextEra
      ? `<button type="button" class="hk-biz-btn ${canEvolve ? 'purple' : 'ghost'}" id="hk-biz-evolve" ${canEvolve ? '' : 'disabled'}>
          ${canEvolve
            ? `⬆ Evolucionar a Era ${nextEra.roman} (${nextEra.name}) · ${nextEra.upgradeCost} D`
            : `🔒 Era ${nextEra.roman}: rescata ${nextEra.unlockRescues} mascotas (llevas ${rescued})`}
        </button>`
      : `<span style="color:#c58bff;font:800 .66rem monospace;">✨ ERA IV ALCANZADA · FANTASÍA UTÓPICA</span>`;

    return `
      <div class="hk-era-strip">${steps}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        ${evolveBtn}
        <button type="button" class="hk-biz-btn ghost" id="hk-biz-remodel">Cambiar profesión</button>
      </div>
    `;
  }

  // Modal jugable de cualquiera de las 12 profesiones + botón de evolución a las 4 Eras
  openBusinessModal(biz) {
    if (!biz) return;
    const def = PROFESSIONS_BY_ID[biz.type] || PROFESSIONS_12[0];
    const curEra = biz.era || 1;
    const ed = eraDef(curEra);
    const rescued = this.getRescuedCount();
    const body = this._openShell(
      `${def.icon} ${def.name.toUpperCase()} · ERA ${ed.roman} (${ed.name.toUpperCase()}) · ${biz.cityName.toUpperCase()}`,
      biz.customName
    );

    let content = `<div class="hk-biz-banner">
      Atendido por <b>${esc(biz.ownerName)}</b>${biz.petBreed ? ` junto a su mascota rescatada <b>${esc(biz.petBreed)}</b>` : ''}.
      Dividendo actual: <b>+${Math.round(15 * ed.dividendMult)} D/ciclo</b> (×${ed.dividendMult} por Era ${ed.roman}).<br>
      <span style="color:#7dffae;"><b>🐾 Compañero animal del oficio:</b> ${esc(def.animalCompanion)}</span>
    </div>`;
    content += this._renderEraTimelineHtml(biz, rescued);

    if (biz.type === 'tejedor') {
      content += '<div class="hk-biz-grid">' + OUTFIT_CATALOG.map((o) => {
        const owned = this.state.ownedOutfits.includes(o.id);
        const eq = this.state.equippedOutfit === o.id;
        const lockedEra = curEra < o.minEra && !owned;
        return `<div class="hk-biz-card ${eq ? 'active' : ''} ${lockedEra ? 'locked' : ''}" style="--bc:#f472b6">
          <div class="hk-biz-meta"><span>🧥 ERA ${eraDef(o.minEra).roman}</span><span>${owned ? 'EN ARMARIO' : o.price + ' D'}</span></div>
          <h4>${esc(o.name)}</h4>
          <p>${esc(o.desc)}</p>
          <button type="button" class="hk-biz-btn ${eq ? 'green' : ''}" data-outfit="${o.id}" ${lockedEra ? 'disabled' : ''}>
            ${lockedEra ? `Requiere Era ${eraDef(o.minEra).roman}` : (eq ? '✓ Equipado' : (owned ? 'Ponerse' : 'Comprar · ' + o.price + ' D'))}
          </button>
        </div>`;
      }).join('') + '</div>';
    } else if (biz.type === 'anfitrion') {
      content += '<h3 style="font-size:.74rem;color:#fbbf24;margin:4px 0 8px;letter-spacing:.08em;">☕ MESA DEL ENCUENTRO Y POSADA</h3>';
      content += '<div class="hk-biz-grid">' + CAFE_MENU.map((c) => {
        const lockedEra = curEra < c.minEra;
        return `<div class="hk-biz-card ${lockedEra ? 'locked' : ''}" style="--bc:#fbbf24">
          <div class="hk-biz-meta"><span>☕ ERA ${eraDef(c.minEra).roman}</span><span>${c.price} D</span></div>
          <h4>${esc(c.name)}</h4>
          <p>${esc(c.desc)}</p>
          <button type="button" class="hk-biz-btn" data-cafe="${c.id}" ${lockedEra ? 'disabled' : ''}>
            ${lockedEra ? `Requiere Era ${eraDef(c.minEra).roman}` : `Pedir · ${c.price} D`}
          </button>
        </div>`;
      }).join('') + '</div>';
      content += '<h3 style="font-size:.74rem;color:#5ee7ff;margin:14px 0 6px;letter-spacing:.08em;">💈 SALÓN DE ESTILO Y CUIDADO PERSONAL</h3>';
      content += '<div class="hk-biz-swatches">' + BARBER_COLORS.map((c) => `
        <button type="button" class="hk-biz-swatch ${this.state.equippedHairColor === c.id ? 'active' : ''}" data-hair-color="${c.id}">
          <i style="background:${c.css}"></i>${esc(c.name)}
        </button>
      `).join('') + '</div>';
      content += '<div class="hk-biz-grid">' + BARBER_STYLES.map((s) => {
        const owned = this.state.ownedHairStyles.includes(s.id);
        const eq = this.state.equippedHairStyle === s.id;
        const lockedEra = curEra < s.minEra && !owned;
        return `<div class="hk-biz-card ${eq ? 'active' : ''} ${lockedEra ? 'locked' : ''}" style="--bc:#5ee7ff">
          <div class="hk-biz-meta"><span>💈 ERA ${eraDef(s.minEra).roman}</span><span>${owned ? 'DESBLOQUEADO' : s.price + ' D'}</span></div>
          <h4>${esc(s.name)}</h4>
          <p>${esc(s.desc)}</p>
          <button type="button" class="hk-biz-btn ${eq ? 'green' : ''}" data-hair-style="${s.id}" ${lockedEra ? 'disabled' : ''}>
            ${lockedEra ? `Requiere Era ${eraDef(s.minEra).roman}` : (eq ? '✓ Aplicado' : (owned ? 'Usar estilo' : 'Aplicar · ' + s.price + ' D'))}
          </button>
        </div>`;
      }).join('') + '</div>';
    } else if (biz.type === 'guia') {
      content += '<h3 style="font-size:.74rem;color:#34d399;margin:4px 0 8px;letter-spacing:.08em;">🧭 TRAVESÍAS Y RUTAS DE HIKLAND</h3>';
      content += '<div class="hk-biz-grid">' + CARTOGRAPHY_DESTINATIONS.map((d) => {
        const lockedEra = curEra < d.minEra;
        return `<div class="hk-biz-card ${lockedEra ? 'locked' : ''}" style="--bc:#34d399">
          <div class="hk-biz-meta"><span>🧭 ERA ${eraDef(d.minEra).roman}</span><span>RUTA</span></div>
          <h4>${esc(d.name)}</h4>
          <p>Coordenadas X ${d.x} · Z ${d.z}. Traza ruta directa en tu mapa.</p>
          <button type="button" class="hk-biz-btn" data-carto="${d.id}" ${lockedEra ? 'disabled' : ''}>
            ${lockedEra ? `Requiere Era ${eraDef(d.minEra).roman}` : 'Marcar en el mapa'}
          </button>
        </div>`;
      }).join('') + '</div>';
      content += '<h3 style="font-size:.74rem;color:#ffd166;margin:14px 0 8px;letter-spacing:.08em;">🚗 POSTA DE TRANSPORTE Y EXPEDICIÓN</h3>';
      content += '<div class="hk-biz-grid">' + DEALERSHIP_CATALOG.map((v) => {
        const lockedEra = curEra < v.minEra;
        return `<div class="hk-biz-card ${lockedEra ? 'locked' : ''}" style="--bc:#ffd166">
          <div class="hk-biz-meta"><span>🚗 ${esc(v.tag)}</span><span>${v.price} D</span></div>
          <h4>${esc(v.name)}</h4>
          <p>${esc(v.desc)}</p>
          <button type="button" class="hk-biz-btn" data-buy-car="${v.preset}" ${lockedEra ? 'disabled' : ''}>
            ${lockedEra ? `Requiere Era ${eraDef(v.minEra).roman}` : `Equipar afuera · ${v.price} D`}
          </button>
        </div>`;
      }).join('') + '</div>';
    } else {
      // Servicios jugables de las profesiones especializadas
      const services = this._specializedServicesFor(biz.type, curEra);
      content += '<div class="hk-biz-grid">' + services.map((sv) => {
        const lockedEra = curEra < sv.minEra;
        return `<div class="hk-biz-card ${lockedEra ? 'locked' : ''}" style="--bc:${def.color}">
          <div class="hk-biz-meta"><span>${def.icon} ERA ${eraDef(sv.minEra).roman}</span><span>${sv.price > 0 ? sv.price + ' D' : 'GRATIS'}</span></div>
          <h4>${esc(sv.name)}</h4>
          <p>${esc(sv.desc)}</p>
          <button type="button" class="hk-biz-btn" data-service="${sv.id}" ${lockedEra ? 'disabled' : ''}>
            ${lockedEra ? `Requiere Era ${eraDef(sv.minEra).roman}` : (sv.price > 0 ? `Activar · ${sv.price} D` : 'Activar')}
          </button>
        </div>`;
      }).join('') + '</div>';
    }

    body.innerHTML = content;

    const evBtn = body.querySelector('#hk-biz-evolve');
    if (evBtn) {
      evBtn.addEventListener('click', () => {
        const res = this.evolveBusiness(biz.houseId);
        if (!res.ok) this.onToast('Evolución', res.reason);
        this.openBusinessModal(this.state.businesses[biz.houseId]);
      });
    }
    const remBtn = body.querySelector('#hk-biz-remodel');
    if (remBtn) remBtn.addEventListener('click', () => this.openBusinessChoiceModal(biz));

    body.querySelectorAll('[data-outfit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = OUTFIT_CATALOG.find((o) => o.id === btn.dataset.outfit);
        if (!item) return;
        const owned = this.state.ownedOutfits.includes(item.id);
        if (!owned) {
          if (!this.spendDraccoins(item.price)) { this.onToast('Sin Draccoins', `Necesitas ${item.price} D.`); return; }
          this.state.ownedOutfits.push(item.id);
        }
        this.state.equippedOutfit = item.id;
        this.save();
        this.onStyleChanged();
        this.onToast('Sastrería y Moda', `Te pusiste: ${item.name}.`);
        this.openBusinessModal(biz);
      });
    });

    body.querySelectorAll('[data-cafe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = CAFE_MENU.find((c) => c.id === btn.dataset.cafe);
        if (!item) return;
        if (!this.spendDraccoins(item.price)) { this.onToast('Sin Draccoins', `Necesitas ${item.price} D.`); return; }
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
          if (!this.spendDraccoins(item.price)) { this.onToast('Sin Draccoins', `Necesitas ${item.price} D.`); return; }
          this.state.ownedHairStyles.push(item.id);
        }
        this.state.equippedHairStyle = item.id;
        this.save();
        this.onStyleChanged();
        this.onToast('Barbería y Estética', `Nuevo estilo aplicado: ${item.name}.`);
        this.openBusinessModal(biz);
      });
    });

    body.querySelectorAll('[data-buy-car]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = DEALERSHIP_CATALOG.find((v) => v.preset === btn.dataset.buyCar);
        if (!item) return;
        if (!this.spendDraccoins(item.price)) { this.onToast('Sin Draccoins', `Necesitas ${item.price} D.`); return; }
        this.onSpawnVehicle(item, biz);
        this.onToast(biz.customName, `¡Compraste un ${item.name}! Te espera estacionado afuera con tanque lleno.`);
        this.closeModal();
      });
    });

    body.querySelectorAll('[data-carto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = CARTOGRAPHY_DESTINATIONS.find((d) => d.id === btn.dataset.carto);
        if (!dest) return;
        this.onNavigate(dest.x, dest.z, dest.name);
        this.closeModal();
      });
    });

    body.querySelectorAll('[data-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = this._specializedServicesFor(biz.type, curEra);
        const sv = list.find((s) => s.id === btn.dataset.service);
        if (!sv) return;
        if (sv.price > 0 && !this.spendDraccoins(sv.price)) {
          this.onToast('Sin Draccoins', `Necesitas ${sv.price} D para ${sv.name}.`);
          return;
        }
        const out = this.onProfessionService(sv, biz);
        if (out && out.message) this.onToast(biz.customName, out.message);
        else this.onToast(biz.customName, `${sv.name} completado.`);
        this.openBusinessModal(biz);
      });
    });
  }

  _specializedServicesFor(typeId, era) {
    if (typeId === 'forjador') {
      return [
        { id: 'forj_jet_half', minEra: 1, price: 10, action: 'exo_jet_fuel', amount: 30, name: 'Combustible de Forja (+50% Jet)', desc: 'Reposta medio tanque de gasolina para el Jet del Exoesqueleto.' },
        { id: 'forj_jet_full', minEra: 2, price: 18, action: 'exo_jet_fuel', amount: 60, name: 'Tanque Jet al 100%', desc: 'Llena por completo la gasolina del Jet (misma duración que un vehículo).' },
        { id: 'forj_cnc_exo', minEra: 3, price: 28, action: 'exo_energy', amount: 100, name: 'Microfabricación Exo-Titanio', desc: 'Restaura la energía del Exoesqueleto y tu salud al 100%.' },
        { id: 'forj_bioresin', minEra: 4, price: 36, action: 'exo_perspective', amount: 4, name: 'Cultivo de Bio-Resina Programable', desc: 'Otorga +4 Puntos de Perspectiva para evolucionar tu Exoesqueleto.' }
      ];
    }
    if (typeId === 'curandero') {
      return [
        { id: 'cur_emplasto', minEra: 1, price: 12, action: 'heal_stamina', hp: 60, stamina: 1, name: 'Emplasto y Raíces Medicinales', desc: 'Recupera +60 de salud y 100% de resistencia.' },
        { id: 'cur_botica', minEra: 2, price: 24, action: 'exo_knowledge', discipline: 'botanica', amount: 18, name: 'Fórmula Magistral de Botánica', desc: '+18 conocimiento en Botánica y Ecología para tu Exoesqueleto.' },
        { id: 'cur_fito', minEra: 3, price: 30, action: 'buff', buff: { id: 'fito_vital', label: 'Fitoterapia Viva', seconds: 100, mods: { speedMult: 1.22, staminaRegen: 2.5 } }, name: 'Elixir Fitoterapéutico', desc: 'Velocidad y regeneración botánica durante 100 s.' },
        { id: 'cur_regen', minEra: 4, price: 34, action: 'exo_energy', amount: 100, name: 'Baño Regenerativo de Jardín-Lab', desc: 'Armoniza salud y energía del Exoesqueleto al 100%.' }
      ];
    }
    if (typeId === 'narrador') {
      return [
        { id: 'nar_fogata', minEra: 1, price: 20, action: 'exo_perspective', amount: 2, name: 'Relatos de Fogata', desc: 'Otorga +2 Puntos de Perspectiva para mejorar tu Exoesqueleto.' },
        { id: 'nar_imprenta', minEra: 2, price: 18, action: 'city_dividend_boost', amount: 40, name: 'Edición de Pliegos de Ciudad', desc: 'Suma +40 D inmediatos a tus dividendos comunitarios.' },
        { id: 'nar_archivo', minEra: 3, price: 38, action: 'exo_perspective', amount: 5, name: 'Archivo de Mundos Interactivos', desc: 'Otorga +5 Puntos de Perspectiva y energía plena.' },
        { id: 'nar_memoria', minEra: 4, price: 0, action: 'golden_pulse', name: 'Tejido de Memoria Colectiva (φ)', desc: 'Irradia un pulso áureo luminoso en el Director Estético.' }
      ];
    }
    if (typeId === 'panadero') {
      return [
        { id: 'pan_plano', minEra: 1, price: 10, action: 'heal_stamina', hp: 45, stamina: 1, name: 'Pan Plano sobre Ceniza', desc: 'Pan recién molido en piedra (+45 Salud y 100% resistencia).' },
        { id: 'pan_madre', minEra: 2, price: 16, action: 'buff', buff: { id: 'masa_madre', label: 'Masa Madre', seconds: 85, mods: { staminaRegen: 2.3 } }, name: 'Hogaza de Masa Madre', desc: 'Regeneración rápida de energía durante 85 s.' },
        { id: 'pan_obrador', minEra: 3, price: 22, action: 'buff', buff: { id: 'fermento_lento', label: 'Fermento Lento', seconds: 100, mods: { speedMult: 1.24, staminaRegen: 2.4 } }, name: 'Pan de Fermentación Lenta', desc: 'Impulso sostenido de velocidad y resistencia 100 s.' },
        { id: 'pan_circular', minEra: 4, price: 26, action: 'heal_stamina', hp: 100, stamina: 1, name: 'Banquete de Grano Circular', desc: 'Salud y energía al 100% compartido con toda la cuadra.' }
      ];
    }
    if (typeId === 'mercader') {
      return [
        { id: 'mer_pilas2', minEra: 1, price: 15, action: 'flashlight_batteries', amount: 2, name: 'Trueque: 2 Pilas de Linterna', desc: 'Energía extra para capturar mascotas y fauna fotografiada.' },
        { id: 'mer_feria', minEra: 2, price: 20, action: 'city_dividend_boost', amount: 50, name: 'Feria Periódica de Cambio', desc: 'Dinamiza la plaza y suma +50 D a tus dividendos comunitarios.' },
        { id: 'mer_pilas5', minEra: 3, price: 28, action: 'flashlight_batteries', amount: 5, name: 'Pack Digital: 5 Pilas Pro', desc: 'Abastecimiento completo para expediciones nocturnas.' },
        { id: 'mer_abundancia', minEra: 4, price: 25, action: 'city_dividend_boost', amount: 90, name: 'Red de Abundancia Distribuida', desc: 'Circulación justa que suma +90 D a tus dividendos comunitarios.' }
      ];
    }
    if (typeId === 'constructor') {
      return [
        { id: 'con_patio', minEra: 1, price: 18, action: 'city_dividend_boost', amount: 45, name: 'Obra Colectiva Vecinal', desc: 'Mejora el entorno y suma +45 D a tus dividendos comunitarios.' },
        { id: 'con_aurea', minEra: 2, price: 0, action: 'golden_pulse', name: 'Proporción Áurea del Espacio (φ)', desc: 'Activa una ola armónica luminosa en el Director Estético.' },
        { id: 'con_eficiencia', minEra: 3, price: 24, action: 'exo_energy', amount: 100, name: 'Recarga de Eficiencia Energética', desc: 'Energía del Exoesqueleto y salud al 100%.' },
        { id: 'con_habitat', minEra: 4, price: 30, action: 'city_dividend_boost', amount: 105, name: 'Expansión de Hábitat Vivo', desc: 'Espacio vivo modular que aporta +105 D a tus dividendos.' }
      ];
    }
    if (typeId === 'musico') {
      return [
        { id: 'mus_ritmo', minEra: 1, price: 15, action: 'buff', buff: { id: 'acustica_ritmo', label: 'Ritmo de Tambor', seconds: 75, mods: { speedMult: 1.25 } }, name: 'Círculo de Tambores y Flautas', desc: 'Impulso de velocidad armónica durante 75 s.' },
        { id: 'mus_luthier', minEra: 2, price: 24, action: 'exo_knowledge', discipline: 'acustica', amount: 18, name: 'Estudio de Cuerdas y Resonancia', desc: '+18 conocimiento en Lutería y Acústica para tu Exoesqueleto.' },
        { id: 'mus_sonido', minEra: 3, price: 22, action: 'exo_energy', amount: 100, name: 'Recarga Sónica de Estudio', desc: 'Restaura al 100% la energía del Exoesqueleto.' },
        { id: 'mus_paisaje', minEra: 4, price: 0, action: 'golden_pulse', name: 'Paisaje Sonoro Espacial (φ)', desc: 'Sincroniza armonía visual y sonora con un pulso áureo.' }
      ];
    }
    if (typeId === 'astronomo') {
      return [
        { id: 'ast_night', minEra: 1, price: 12, action: 'set_time', dayTime: 0.92, name: 'Sincronizar Noche Estrellada', desc: 'Adelanta a la noche ideal para constelaciones y rescate de mascotas.' },
        { id: 'ast_golden', minEra: 1, price: 12, action: 'set_time', dayTime: 0.72, name: 'Sincronizar Atardecer Dorado', desc: 'Lleva el cielo a la hora dorada para fotografías y paisajes.' },
        { id: 'ast_day', minEra: 1, price: 12, action: 'set_time', dayTime: 0.48, name: 'Sincronizar Mediodía', desc: 'Luz diurna plena para explorar montañas y playas.' },
        { id: 'ast_study', minEra: 2, price: 24, action: 'exo_knowledge', discipline: 'astronomia', amount: 18, name: 'Calibración Celeste y Calendario', desc: '+18 conocimiento en Astronomía para tu Exoesqueleto.' }
      ];
    }
    // maestro
    return [
      { id: 'mae_optica', minEra: 1, price: 22, action: 'exo_knowledge', discipline: 'optica', amount: 18, name: 'Oficio de Luz y Percepción', desc: '+18 conocimiento en Óptica e Ilusionismo para tu Exoesqueleto.' },
      { id: 'mae_persp', minEra: 2, price: 24, action: 'exo_perspective', amount: 3, name: 'Mentoría de Aprendiz y Oficial', desc: 'Otorga +3 Puntos de Perspectiva para evolucionar el Exoesqueleto.' },
      { id: 'mae_comunidad', minEra: 3, price: 25, action: 'exo_energy', amount: 100, name: 'Práctica Integrada de Taller', desc: 'Energía del Exoesqueleto y salud al 100%.' },
      { id: 'mae_vocacion', minEra: 4, price: 38, action: 'exo_perspective', amount: 6, name: 'Atelier de Vocación Libre', desc: 'Otorga +6 Puntos de Perspectiva y energía plena.' }
    ];
  }

  // Directorio general con pestañas: 1) Ciudades y Negocios  2) Atlas de las 12 Profesiones y 4 Eras
  openCityCommerceModal(initialTab = 'cities') {
    const list = this.getBusinesses();
    const rescued = this.getRescuedCount();
    const unlockedCount = unlockedProfessionsForRescues(rescued).length;
    const maxEra = this.getCurrentUnlockedEra();
    const edMax = eraDef(maxEra);
    const boughtHouses = this.getBoughtHouses().filter((h) => h && !this.state.businesses[h.id]);

    const body = this._openShell(
      `12 PROFESIONES · 4 ERAS · ${rescued} MASCOTAS RESCATADAS`,
      `Comercio Vivo · ${unlockedCount}/12 Profesiones · Era ${edMax.roman}`
    );

    let html = `
      <div class="hk-biz-tabs">
        <button type="button" class="hk-biz-tab ${initialTab === 'cities' ? 'active' : ''}" data-cc-tab="cities">Ciudades y Negocios (${list.length})</button>
        <button type="button" class="hk-biz-tab ${initialTab === 'professions' ? 'active' : ''}" data-cc-tab="professions">Atlas: 12 Profesiones y 4 Eras (${unlockedCount}/12)</button>
      </div>
    `;

    if (initialTab === 'professions') {
      html += `<div class="hk-biz-banner">
        Cada mascota que rescatas desbloquea nuevas profesiones históricas y hace avanzar a Hikland a través de las <b>4 Eras</b>.<br>
        <b>Mascotas rescatadas:</b> ${rescued} · <b>Profesiones activas:</b> ${unlockedCount}/12 · <b>Era alcanzada:</b> Era ${edMax.roman} (${edMax.name})
        <div class="hk-era-strip" style="margin-top:10px;margin-bottom:0;">
          ${ERAS.map((e) => `<div class="hk-era-step ${rescued >= e.unlockRescues ? 'reached' : ''} ${e.id === maxEra ? 'current' : ''}" style="--ec:${e.color}">
            <b>Era ${e.roman} · ${esc(e.name)}</b>
            <span>${e.unlockRescues === 0 ? 'Inicio' : e.unlockRescues + ' rescates'} · Dividendo ×${e.dividendMult}</span>
          </div>`).join('')}
        </div>
      </div>`;

      for (const p of PROFESSIONS_12) {
        const unlocked = isProfessionUnlocked(p.id, rescued);
        const activeList = list.filter((b) => b.type === p.id);
        const topEra = activeList.reduce((acc, b) => Math.max(acc, b.era || 1), this.state.professionEras[p.id] || (unlocked ? 1 : 0));
        html += `<div class="hk-prof-atlas-card ${unlocked ? '' : 'locked'}">
          <div class="hk-prof-atlas-head">
            <h4>${p.icon} ${p.order}. ${esc(p.name)}</h4>
            <span style="font:800 .62rem monospace;color:${unlocked ? p.color : '#8da4c8'};">
              ${unlocked ? `${activeList.length} locales activos · Era máx. ${topEra > 0 ? eraDef(topEra).roman : 'I'}` : `🔒 Desbloquea con ${p.unlockRescues} mascotas rescatadas`}
            </span>
          </div>
          <p style="margin:0 0 4px;font-size:.74rem;color:#b8cae6;">${esc(p.desc)}</p>
          <p style="margin:0 0 6px;font-size:.71rem;color:#7dffae;"><b>🐾 Compañero animal:</b> ${esc(p.animalCompanion)}</p>
          <div class="hk-era-strip" style="margin:6px 0 0;">
            ${p.eras.map((st) => {
              const ed = eraDef(st.era);
              const reached = unlocked && st.era <= maxEra;
              return `<div class="hk-era-step ${reached ? 'reached' : ''}" style="--ec:${ed.color}">
                <b>Era ${ed.roman} · ${esc(st.title)}</b>
                <span>${esc(st.desc)}</span>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      }
    } else {
      // Pestaña de Ciudades y Negocios
      const byCity = new Map();
      for (const b of list) {
        const key = b.cityName || 'Hikland';
        if (!byCity.has(key)) byCity.set(key, { counts: {}, total: 0, maxEra: 1 });
        const st = byCity.get(key);
        st.counts[b.type] = (st.counts[b.type] || 0) + 1;
        st.total += 1;
        st.maxEra = Math.max(st.maxEra, b.era || 1);
      }

      html += `<div class="hk-biz-banner" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div><b>Mascotas rescatadas:</b> ${rescued} · <b>Profesiones desbloqueadas:</b> ${unlockedCount}/12 · <b>Era:</b> ${edMax.roman} (${edMax.name})<br>
        <b>Dividendos acumulados:</b> ${Math.round(this.state.pendingDividend)} D · <b>Total generado:</b> ${Math.round(this.state.totalEarned)} D</div>
        <button type="button" class="hk-biz-btn green" id="hk-collect-div" ${this.state.pendingDividend < 1 ? 'disabled' : ''}>
          Cobrar ${Math.round(this.state.pendingDividend)} D
        </button>
      </div>`;

      if (byCity.size) {
        html += '<h3 style="font-size:.76rem;color:#ffd166;margin:6px 0 8px;letter-spacing:.08em;">PERFIL COMERCIAL POR CIUDAD</h3>';
        for (const [city, st] of byCity.entries()) {
          const tags = Object.entries(st.counts).map(([pid, cnt]) => {
            const p = PROFESSIONS_BY_ID[pid];
            return p ? `<span class="hk-biz-tag" style="color:${p.color}">${p.icon} ${cnt}</span>` : '';
          }).join('');
          html += `<div class="hk-biz-city-row">
            <div><b>${esc(city)}</b> · ${st.total} ${st.total === 1 ? 'negocio' : 'negocios'} · Era máx. ${eraDef(st.maxEra).roman}</div>
            <div class="hk-biz-tags">${tags}</div>
          </div>`;
        }
      }

      if (boughtHouses.length) {
        html += '<h3 style="font-size:.76rem;color:#7dffae;margin:14px 0 8px;letter-spacing:.08em;">CASAS COMPRADAS LISTAS PARA ELEGIR PROFESIÓN</h3>';
        html += '<div class="hk-biz-grid">' + boughtHouses.map((h) => `
          <div class="hk-biz-card" style="--bc:#7dffae">
            <div class="hk-biz-meta"><span>🏠 LISTA</span><span>${esc(h.cityName || 'Hikland')}</span></div>
            <h4>${esc(h.name || 'Casa comprada')}</h4>
            <p>Vecino: ${esc(h.ownerName || 'Propietario')}${h.petBreed ? ` · Mascota: ${esc(h.petBreed)}` : ''}</p>
            <button type="button" class="hk-biz-btn green" data-convert-house="${esc(h.id)}">Elegir profesión</button>
          </div>
        `).join('') + '</div>';
      }

      html += '<h3 style="font-size:.76rem;color:#5ee7ff;margin:14px 0 8px;letter-spacing:.08em;">NEGOCIOS INAUGURADOS</h3>';
      if (list.length) {
        html += '<div class="hk-biz-grid">' + list.map((b) => {
          const def = PROFESSIONS_BY_ID[b.type] || PROFESSIONS_12[0];
          const ed = eraDef(b.era || 1);
          return `<div class="hk-biz-card" style="--bc:${def.color}">
            <div class="hk-biz-meta"><span>${def.icon} ${def.shortLabel} · ERA ${ed.roman}</span><span>${esc(b.cityName)}</span></div>
            <h4>${esc(b.customName)}</h4>
            <p>Dueño: ${esc(b.ownerName)}${b.petBreed ? ` · Mascota: ${esc(b.petBreed)}` : ''}</p>
            <div style="display:flex;gap:6px;margin-top:auto;">
              <button type="button" class="hk-biz-btn" style="flex:1;" data-mark-biz="${esc(b.houseId)}">Marcar</button>
              <button type="button" class="hk-biz-btn ghost" data-open-biz="${esc(b.houseId)}">Entrar / Evol.</button>
            </div>
          </div>`;
        }).join('') + '</div>';
      } else {
        html += '<p style="color:#9db2d4;font-size:.78rem;">Rescata una mascota (foto P + linterna L) y entrégala a una casa o vende un edificio a un ciudadano (G) para ofrecerle una de las 12 profesiones y ver evolucionar tus ciudades en 4 Eras.</p>';
      }
    }

    body.innerHTML = html;

    body.querySelectorAll('[data-cc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.openCityCommerceModal(btn.dataset.ccTab));
    });
    const colBtn = body.querySelector('#hk-collect-div');
    if (colBtn) {
      colBtn.addEventListener('click', () => {
        const amt = Math.round(this.state.pendingDividend);
        if (amt < 1) return;
        this.state.pendingDividend = 0;
        this.state.totalEarned += amt;
        this.save();
        this.awardDraccoins(amt);
        this.onToast('Dividendos comerciales', `Cobraste +${amt} Draccoins de tus negocios.`);
        this.openCityCommerceModal('cities');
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
    body.querySelectorAll('[data-open-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = this.state.businesses[btn.dataset.openBiz];
        if (b) this.openBusinessModal(b);
      });
    });
  }

  update(dt, focus) {
    const list = this.getBusinesses();
    if (list.length > 0) {
      this._dividendClock += dt;
      if (this._dividendClock >= 45) {
        this._dividendClock = 0;
        let gain = 0;
        for (const b of list) {
          gain += Math.round(15 * eraDef(b.era || 1).dividendMult);
        }
        this.state.pendingDividend = Math.min(4000, (this.state.pendingDividend || 0) + gain);
        this.save();
      }
    }
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    const maxSq = 115 * 115;
    for (let i = 0; i < this.animatedSpinners.length; i++) {
      const s = this.animatedSpinners[i];
      if ((s.x - fx) * (s.x - fx) + (s.z - fz) * (s.z - fz) > maxSq) continue;
      if (s.axis === 'z') s.mesh.rotation.z += dt * s.speed;
      else s.mesh.rotation.y += dt * s.speed;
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
