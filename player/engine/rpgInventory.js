// rpgInventory.js - Sistema RPG de Inventario ("Bag"), Logros/Colecciones, Garaje y Reglas de Compra.
// Economía inicial exacta: 6,000 DracCoins / pesos.
// Precios mínimos garantizados: Casa más barata = 4,200 · Carro más barato = 3,000.

export const STARTING_CURRENCY = 6000;
export const MIN_CAR_PRICE = 3000;
export const MIN_HOUSE_PRICE = 4200;

export const BAG_GRID_SIZE = 28;
export const HOTBAR_PAGE_SIZE = 6;
export const HOTBAR_PAGES = 2;

export const RARITY_COLORS = {
  common:    { label: 'Común',      border: '#7c8aa0', bg: 'rgba(124,138,160,0.14)' },
  uncommon:  { label: 'Poco común', border: '#55d98a', bg: 'rgba(85,217,138,0.14)' },
  rare:      { label: 'Raro',       border: '#4ebeff', bg: 'rgba(78,190,255,0.16)' },
  epic:      { label: 'Épico',      border: '#c37dff', bg: 'rgba(195,125,255,0.16)' },
  legendary: { label: 'Legendario', border: '#ffd166', bg: 'rgba(255,209,102,0.18)' }
};

export const ITEM_DEFINITIONS = {
  // Hongos (Colección de Hongos)
  hongo_dorado:      { id: 'hongo_dorado',      name: 'Hongo Dorado',        category: 'mushroom',   collectionId: 'hongos',    stackable: true,  maxStack: 99, rarity: 'uncommon',  icon: '🍄', desc: 'Hongo brillante de los claros del bosque.' },
  hongo_escarlata:   { id: 'hongo_escarlata',   name: 'Hongo Escarlata',     category: 'mushroom',   collectionId: 'hongos',    stackable: true,  maxStack: 99, rarity: 'rare',      icon: '🍄', desc: 'Raro sombrero carmesí usado en infusiones.' },
  hongo_lunar:       { id: 'hongo_lunar',       name: 'Hongo Lunar',         category: 'mushroom',   collectionId: 'hongos',    stackable: true,  maxStack: 99, rarity: 'epic',      icon: '🌙', desc: 'Solo brota con la marea y la luna llena.' },
  hongo_bosque:      { id: 'hongo_bosque',      name: 'Hongo del Bosque',    category: 'mushroom',   collectionId: 'hongos',    stackable: true,  maxStack: 99, rarity: 'common',    icon: '🍄', desc: 'Hongo silvestre común de Hikland.' },

  // Minerales (Colección de Minerales)
  pirita_dorada:     { id: 'pirita_dorada',     name: 'Pirita Dorada',       category: 'mineral',    collectionId: 'minerales', stackable: true,  maxStack: 99, rarity: 'common',    icon: '🪨', desc: 'Mineral base de los cerros áridos.' },
  obsidiana:         { id: 'obsidiana',         name: 'Obsidiana',           category: 'mineral',    collectionId: 'minerales', stackable: true,  maxStack: 99, rarity: 'uncommon',  icon: '◆',  desc: 'Vidrio volcánico oscuro de gran filo.' },
  aguamarina:        { id: 'aguamarina',        name: 'Aguamarina',          category: 'mineral',    collectionId: 'minerales', stackable: true,  maxStack: 99, rarity: 'rare',      icon: '💎', desc: 'Gema marina de la costa de Ensenarua.' },
  ambar_solar:       { id: 'ambar_solar',       name: 'Ámbar Solar',         category: 'mineral',    collectionId: 'minerales', stackable: true,  maxStack: 99, rarity: 'epic',      icon: '🔶', desc: 'Resina fósil tibia al tacto.' },
  lingote_ferropirita: { id: 'lingote_ferropirita', name: 'Lingote Ferropirita', category: 'mineral', collectionId: 'minerales', stackable: true, maxStack: 50, rarity: 'rare',      icon: '🧱', desc: 'Fundido en la forja del Herrero.' },

  // Consumibles
  cafe_sierra:       { id: 'cafe_sierra',       name: 'Café de la Sierra',   category: 'consumable', collectionId: null, stackable: true, maxStack: 20, rarity: 'common',   icon: '☕', desc: 'Recupera energía y resistencia al correr.', stamina: 0.6 },
  manzana_hikland:   { id: 'manzana_hikland',   name: 'Manzana Fresca',      category: 'consumable', collectionId: null, stackable: true, maxStack: 20, rarity: 'common',   icon: '🍎', desc: 'Restaura salud (+25 HP).', hp: 25, calories: 14 },
  botiquin:          { id: 'botiquin',          name: 'Botiquín Portátil',   category: 'consumable', collectionId: null, stackable: true, maxStack: 10, rarity: 'uncommon', icon: '🩹', desc: 'Restaura salud (+60 HP).', hp: 60 },
  galon_gasolina:    { id: 'galon_gasolina',    name: 'Galón de Gasolina',   category: 'consumable', collectionId: null, stackable: true, maxStack: 10, rarity: 'common',   icon: '⛽', desc: 'Combustible extra para tus vehículos.' },
  tonico_stamina:    { id: 'tonico_stamina',    name: 'Tónico de Resistencia', category: 'consumable', collectionId: null, stackable: true, maxStack: 10, rarity: 'rare',   icon: '🧪', desc: 'Recarga toda la barra de resistencia.', stamina: 1.0 },

  // Equipo (Paperdoll)
  gorro_explorador:  { id: 'gorro_explorador',  name: 'Gorro de Explorador', category: 'equipment',  slot: 'head',      collectionId: null, stackable: false, maxStack: 1, rarity: 'uncommon',  icon: '🧢', desc: 'Protege del sol de las dunas.' },
  chamarra_cuero:    { id: 'chamarra_cuero',    name: 'Chamarra de Ruta',    category: 'equipment',  slot: 'torso',     collectionId: null, stackable: false, maxStack: 1, rarity: 'rare',      icon: '🧥', desc: 'Chamarra clásica para recorrer Hikland.' },
  botas_duna:        { id: 'botas_duna',        name: 'Botas de Duna',       category: 'equipment',  slot: 'legs',      collectionId: null, stackable: false, maxStack: 1, rarity: 'uncommon',  icon: '🥾', desc: 'Buen agarre en arena y montaña.' },
  amuleto_nahual:    { id: 'amuleto_nahual',    name: 'Amuleto Nahual',      category: 'equipment',  slot: 'accessory', collectionId: null, stackable: false, maxStack: 1, rarity: 'legendary', icon: '🧿', desc: 'Resuena con las formas nahual.' },
  pico_minero:       { id: 'pico_minero',       name: 'Pico de Minero',      category: 'equipment',  slot: 'tool',      collectionId: null, stackable: false, maxStack: 1, rarity: 'common',    icon: '⛏️', desc: 'Herramienta para extraer minerales.' },

  // Ítems de misión (Quest)
  reloj_0655:        { id: 'reloj_0655',        name: 'Reloj Detenido 06:55', category: 'quest', collectionId: null, stackable: false, maxStack: 1, rarity: 'legendary', icon: '🕰️', desc: 'Sus manecillas nunca pasan de las 06:55.' },
  nota_sofia:        { id: 'nota_sofia',        name: 'Nota de Sofía Almaraz', category: 'quest', collectionId: null, stackable: false, maxStack: 1, rarity: 'rare',     icon: '📜', desc: 'Pista sobre las 12 Casas-Memoria.' }
};

export const COLLECTION_RULES = [
  {
    id: 'ach_hongos_init',
    name: 'Recolector de Hongos',
    desc: 'Recolecta al menos 2 tipos distintos de hongos en Hikland.',
    reward: 250,
    check: (hist) => ['hongo_bosque', 'hongo_dorado', 'hongo_escarlata', 'hongo_lunar'].filter(id => (hist[id] || 0) >= 1).length >= 2,
    progress: (hist) => `${['hongo_bosque', 'hongo_dorado', 'hongo_escarlata', 'hongo_lunar'].filter(id => (hist[id] || 0) >= 1).length}/2 tipos`
  },
  {
    id: 'ach_hongos_full',
    name: 'Colección de Hongos Completa',
    desc: 'Encuentra los 4 tipos de hongos del mundo.',
    reward: 650,
    check: (hist) => ['hongo_bosque', 'hongo_dorado', 'hongo_escarlata', 'hongo_lunar'].every(id => (hist[id] || 0) >= 1),
    progress: (hist) => `${['hongo_bosque', 'hongo_dorado', 'hongo_escarlata', 'hongo_lunar'].filter(id => (hist[id] || 0) >= 1).length}/4 tipos`
  },
  {
    id: 'ach_minerales_init',
    name: 'Geólogo Novato',
    desc: 'Recolecta al menos 2 minerales distintos.',
    reward: 300,
    check: (hist) => ['pirita_dorada', 'obsidiana', 'aguamarina', 'ambar_solar', 'lingote_ferropirita'].filter(id => (hist[id] || 0) >= 1).length >= 2,
    progress: (hist) => `${['pirita_dorada', 'obsidiana', 'aguamarina', 'ambar_solar', 'lingote_ferropirita'].filter(id => (hist[id] || 0) >= 1).length}/2 minerales`
  },
  {
    id: 'ach_minerales_full',
    name: 'Colección de Minerales Completa',
    desc: 'Reúne los 5 minerales principales (aunque ya los hayas vendido o fundido).',
    reward: 900,
    check: (hist) => ['pirita_dorada', 'obsidiana', 'aguamarina', 'ambar_solar', 'lingote_ferropirita'].every(id => (hist[id] || 0) >= 1),
    progress: (hist) => `${['pirita_dorada', 'obsidiana', 'aguamarina', 'ambar_solar', 'lingote_ferropirita'].filter(id => (hist[id] || 0) >= 1).length}/5 minerales`
  },
  {
    id: 'ach_primer_carro',
    name: 'Primeras Llaves',
    desc: 'Compra tu primer vehículo propio.',
    reward: 400,
    check: (hist, st) => (st.ownedVehicles || []).length >= 1,
    progress: (hist, st) => `${(st.ownedVehicles || []).length}/1 vehículo`
  },
  {
    id: 'ach_primera_casa',
    name: 'Llave de Casa',
    desc: 'Adquiere tu primera propiedad en Hikland.',
    reward: 600,
    check: (hist, st) => (st.ownedProperties || []).length >= 1,
    progress: (hist, st) => `${(st.ownedProperties || []).length}/1 casa`
  }
];

export function formatCurrency(amount) {
  return '$' + Math.round(Math.max(0, Number(amount) || 0)).toLocaleString('en-US');
}

// Precio mínimo garantizado de carro = 3,000 DracCoins / pesos
export function getVehiclePrice(vehicleOrPreset = {}) {
  const raw = Number(vehicleOrPreset && vehicleOrPreset.price);
  if (Number.isFinite(raw) && raw >= MIN_CAR_PRICE) return Math.round(raw);
  // Escala justa a partir de 3,000 según tamaño/tipo
  const style = (vehicleOrPreset && (vehicleOrPreset.bodyStyle || vehicleOrPreset.id)) || 'sedan';
  const map = {
    grandi10: 3000, bocho: 3150, moto: 3000, atv4x4: 3400, sedan: 3600,
    pickup: 4200, suv: 4600, buggy: 4800, mustang: 5200, tractor: 4500,
    jetski: 4100, sports: 6200, trophy: 7500, monster: 8400, schoolbus: 6800,
    bus_coach: 7200, cargo_truck: 6900, truck: 8800, avioneta: 12000
  };
  if (Number.isFinite(raw) && raw > 0) return Math.max(MIN_CAR_PRICE, Math.round(raw * 3.2 + 2800));
  return Math.max(MIN_CAR_PRICE, map[style] || 3600);
}

// Precio mínimo garantizado de casa = 4,200 DracCoins / pesos
export function getPropertyPrice(house = {}) {
  const raw = Number(house && house.price);
  if (Number.isFinite(raw) && raw >= MIN_HOUSE_PRICE) return Math.round(raw);
  return MIN_HOUSE_PRICE;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function emptyGrid() {
  return Array.from({ length: BAG_GRID_SIZE }, () => null);
}

function createInitialState() {
  const st = {
    version: 1,
    currency: STARTING_CURRENCY,
    gridSlots: emptyGrid(),
    deletedSlots: [],
    locked: false,
    collectedHistory: {},
    unlockedAchievements: [],
    ownedVehicles: [],
    ownedProperties: [],
    equipped: {
      head: 'gorro_explorador',
      torso: 'chamarra_cuero',
      legs: 'botas_duna',
      accessory: null,
      tool: 'pico_minero',
      vehicle: null
    },
    hotbarPage: 0,
    hotbarSlots: ['cafe_sierra', 'manzana_hikland', 'galon_gasolina', null, null, null, null, null, null, null, null, null]
  };
  return st;
}

const STORAGE_PREFIX = 'hikland_rpg_bag_v1_';

export class RpgInventorySystem {
  constructor(opts = {}) {
    this.seed = opts.seed || 'default';
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.getCurrency = opts.getCurrency || (() => this.state.currency);
    this.setCurrency = opts.setCurrency || ((v) => { this.state.currency = Math.max(0, Math.round(v)); });
    this.onToast = opts.onToast || (() => {});
    this.onUseItem = opts.onUseItem || (() => {});
    this.onSummonVehicle = opts.onSummonVehicle || (() => {});
    this.onClose = opts.onClose || (() => {});
    this.getCatalogVehicle = opts.getCatalogVehicle || (() => null);

    this.state = createInitialState();
    this.opened = false;
    this.activeTab = 'bag';
    this.showDeleted = false;
    this.selectedSlot = -1;
    this._modal = null;
    this._buyModal = null;

    const loaded = this.load();
    if (!loaded) {
      // Kit inicial amigable para el jugador
      this.addItem('cafe_sierra', 2, true);
      this.addItem('manzana_hikland', 3, true);
      this.addItem('galon_gasolina', 1, true);
      this.addItem('reloj_0655', 1, true);
      this.addItem('nota_sofia', 1, true);
      this.save();
    }
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object') return false;
      const base = createInitialState();
      this.state = {
        ...base,
        ...raw,
        currency: Number.isFinite(Number(raw.currency)) ? Math.max(0, Math.round(Number(raw.currency))) : STARTING_CURRENCY,
        gridSlots: Array.isArray(raw.gridSlots) && raw.gridSlots.length === BAG_GRID_SIZE ? raw.gridSlots : emptyGrid(),
        deletedSlots: Array.isArray(raw.deletedSlots) ? raw.deletedSlots : [],
        collectedHistory: raw.collectedHistory && typeof raw.collectedHistory === 'object' ? raw.collectedHistory : {},
        unlockedAchievements: Array.isArray(raw.unlockedAchievements) ? raw.unlockedAchievements : [],
        ownedVehicles: Array.isArray(raw.ownedVehicles) ? raw.ownedVehicles : [],
        ownedProperties: Array.isArray(raw.ownedProperties) ? raw.ownedProperties : [],
        equipped: { ...base.equipped, ...(raw.equipped || {}) },
        hotbarSlots: Array.isArray(raw.hotbarSlots) && raw.hotbarSlots.length === HOTBAR_PAGE_SIZE * HOTBAR_PAGES ? raw.hotbarSlots : base.hotbarSlots
      };
      return true;
    } catch {
      return false;
    }
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch {}
  }

  resetProgress() {
    this.state = createInitialState();
    this.setCurrency(STARTING_CURRENCY);
    this.addItem('cafe_sierra', 2, true);
    this.addItem('manzana_hikland', 3, true);
    this.addItem('galon_gasolina', 1, true);
    this.addItem('reloj_0655', 1, true);
    this.addItem('nota_sofia', 1, true);
    this.save();
    if (this.opened) this.renderModal();
    return this.state;
  }

  // ---- Inventario (stacking automático + historial para colecciones/logros) ----
  addItem(defId, qty = 1, silent = false) {
    const def = ITEM_DEFINITIONS[defId];
    const amount = Math.max(1, Math.round(Number(qty) || 1));
    if (!def) return { ok: false, reason: 'Objeto desconocido' };

    let remaining = amount;
    // 1) Apilar en ranuras existentes
    if (def.stackable) {
      for (let i = 0; i < this.state.gridSlots.length && remaining > 0; i++) {
        const s = this.state.gridSlots[i];
        if (s && s.defId === defId && s.qty < def.maxStack) {
          const add = Math.min(remaining, def.maxStack - s.qty);
          s.qty += add;
          remaining -= add;
        }
      }
    }
    // 2) Crear nuevas ranuras vacías
    for (let i = 0; i < this.state.gridSlots.length && remaining > 0; i++) {
      if (!this.state.gridSlots[i]) {
        const add = def.stackable ? Math.min(remaining, def.maxStack) : 1;
        this.state.gridSlots[i] = { defId, qty: add };
        remaining -= add;
      }
    }
    const added = amount - remaining;
    if (added > 0) {
      this.state.collectedHistory[defId] = (this.state.collectedHistory[defId] || 0) + added;
      this.evaluateAchievements(silent);
      this.save();
      if (!silent) this.onToast(`${def.icon} +${added} ${def.name}`, 'Guardado en tu Bag.');
    }
    if (this.opened) this.renderModal();
    return { ok: added > 0, added, remaining };
  }

  consumeSlot(slotIndex) {
    const s = this.state.gridSlots[slotIndex];
    if (!s) return { ok: false };
    const def = ITEM_DEFINITIONS[s.defId];
    if (!def || def.category !== 'consumable') return { ok: false };
    this.onUseItem(def);
    s.qty -= 1;
    if (s.qty <= 0) this.state.gridSlots[slotIndex] = null;
    this.save();
    if (this.opened) this.renderModal();
    return { ok: true, def };
  }

  sortBag() {
    if (this.state.locked) {
      this.onToast('Bag bloqueado', 'Desbloquea el candado (Lock) para ordenar.');
      return false;
    }
    const catOrder = { consumable: 0, mushroom: 1, mineral: 2, equipment: 3, quest: 4 };
    const rarOrder = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
    const items = this.state.gridSlots.filter(Boolean);
    items.sort((a, b) => {
      const da = ITEM_DEFINITIONS[a.defId] || {};
      const db = ITEM_DEFINITIONS[b.defId] || {};
      const c = (catOrder[da.category] ?? 9) - (catOrder[db.category] ?? 9);
      if (c !== 0) return c;
      const r = (rarOrder[da.rarity] ?? 9) - (rarOrder[db.rarity] ?? 9);
      if (r !== 0) return r;
      return String(da.name || a.defId).localeCompare(String(db.name || b.defId));
    });
    this.state.gridSlots = emptyGrid();
    for (let i = 0; i < items.length && i < BAG_GRID_SIZE; i++) this.state.gridSlots[i] = items[i];
    this.save();
    if (this.opened) this.renderModal();
    return true;
  }

  deleteSlot(slotIndex) {
    if (this.state.locked) {
      this.onToast('Bag bloqueado', 'Desbloquea el candado (Lock) para eliminar.');
      return false;
    }
    const s = this.state.gridSlots[slotIndex];
    if (!s) return false;
    this.state.deletedSlots.unshift({ ...s, deletedAt: Date.now() });
    if (this.state.deletedSlots.length > 20) this.state.deletedSlots.length = 20;
    this.state.gridSlots[slotIndex] = null;
    this.selectedSlot = -1;
    this.save();
    if (this.opened) this.renderModal();
    return true;
  }

  restoreDeleted(delIndex) {
    const d = this.state.deletedSlots[delIndex];
    if (!d) return false;
    const res = this.addItem(d.defId, d.qty, true);
    if (res.added > 0) {
      this.state.deletedSlots.splice(delIndex, 1);
      this.save();
      if (this.opened) this.renderModal();
      return true;
    }
    return false;
  }

  // ---- Logros y colecciones (evaluados contra collectedHistory) ----
  evaluateAchievements(silent = false) {
    const unlockedNow = [];
    for (const rule of COLLECTION_RULES) {
      if (this.state.unlockedAchievements.some(a => a.id === rule.id)) continue;
      if (rule.check(this.state.collectedHistory, this.state)) {
        const entry = { id: rule.id, name: rule.name, unlocked: true, unlockedAt: Date.now(), reward: rule.reward || 0 };
        this.state.unlockedAchievements.push(entry);
        if (rule.reward > 0) {
          this.setCurrency(this.getCurrency() + rule.reward);
        }
        unlockedNow.push(entry);
        if (!silent) {
          this.onToast(`🏆 Logro: ${rule.name}`, rule.reward > 0 ? `Recompensa: +${formatCurrency(rule.reward)}` : rule.desc);
        }
      }
    }
    return unlockedNow;
  }

  // ---- Vehículos propios y compra obligatoria en calle ----
  ownsVehicle(vehicleIdOrKey) {
    if (!vehicleIdOrKey) return false;
    return this.state.ownedVehicles.some(v => v.id === vehicleIdOrKey || v.streetKey === vehicleIdOrKey);
  }

  buyVehicle(def) {
    const id = def.id || def.presetId || def.bodyStyle;
    const streetKey = def.streetKey || null;
    if (this.ownsVehicle(streetKey || id)) return { ok: true, already: true };
    const price = getVehiclePrice(def);
    const bal = this.getCurrency();
    if (bal < price) {
      return { ok: false, reason: `Necesitas ${formatCurrency(price)} (tienes ${formatCurrency(bal)}).`, price };
    }
    this.setCurrency(bal - price);
    const entry = {
      id,
      streetKey,
      name: def.name || id,
      bodyStyle: def.bodyStyle || id,
      color: def.color || '#2a9df4',
      price,
      boughtAt: Date.now()
    };
    this.state.ownedVehicles.push(entry);
    this.state.equipped.vehicle = id;
    this.evaluateAchievements(false);
    this.save();
    this.onToast('🚗 ¡Vehículo comprado!', `${entry.name} se agregó a tu Garaje (-${formatCurrency(price)}).`);
    if (this.opened) this.renderModal();
    return { ok: true, entry, price };
  }

  // ---- Propiedades (mínimo 4,200) ----
  ownsProperty(propId) {
    return this.state.ownedProperties.some(p => p.id === propId);
  }

  buyProperty(prop) {
    const id = prop.id;
    if (this.ownsProperty(id)) return { ok: true, already: true };
    const price = getPropertyPrice(prop);
    const bal = this.getCurrency();
    if (bal < price) return { ok: false, reason: `Necesitas ${formatCurrency(price)} (tienes ${formatCurrency(bal)}).`, price };
    this.setCurrency(bal - price);
    const entry = { id, name: prop.name || 'Casa en Hikland', price, owned: true, boughtAt: Date.now() };
    this.state.ownedProperties.push(entry);
    this.evaluateAchievements(false);
    this.save();
    this.onToast('🏠 ¡Propiedad comprada!', `${entry.name} ahora es tuya (-${formatCurrency(price)}).`);
    return { ok: true, entry, price };
  }

  // ---- Prompt / Modal de compra de vehículo en la calle ----
  promptVehiclePurchase(carInfo, onPurchased = () => {}) {
    if (typeof document === 'undefined') return;
    this._ensureStyles();
    if (this._buyModal && this._buyModal.parentNode) this._buyModal.parentNode.removeChild(this._buyModal);
    const price = getVehiclePrice(carInfo);
    const bal = this.getCurrency();
    const canAfford = bal >= price;

    const modal = document.createElement('div');
    modal.className = 'hk-bag-modal';
    modal.innerHTML = `<div class="hk-bag-buybox">
      <small>VEHÍCULO EN VENTA</small>
      <h3>🚗 ${esc(carInfo.name || carInfo.bodyStyle || 'Vehículo')}</h3>
      <p>No puedes conducir vehículos estacionados sin comprarlos primero. Al comprarlo se agregará permanentemente a tu <b>Garage</b>.</p>
      <div class="hk-bag-buyrow">
        <span>Precio: <b>${formatCurrency(price)}</b></span>
        <span>Tu saldo: <b style="color:${canAfford ? '#7dffae' : '#ff6b6b'}">${formatCurrency(bal)}</b></span>
      </div>
      <div class="hk-bag-buybtns">
        <button type="button" class="hk-bag-btn primary" id="hk-buy-car-ok" ${canAfford ? '' : 'disabled'}>
          ${canAfford ? `Comprar (${formatCurrency(price)})` : `Saldo insuficiente`}
        </button>
        <button type="button" class="hk-bag-btn" id="hk-buy-car-cancel">Cancelar</button>
      </div>
    </div>`;
    const close = () => { if (modal.parentNode) modal.parentNode.removeChild(modal); this._buyModal = null; this.onClose(); };
    modal.querySelector('#hk-buy-car-cancel').addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    const okBtn = modal.querySelector('#hk-buy-car-ok');
    if (okBtn) {
      okBtn.addEventListener('click', () => {
        const res = this.buyVehicle(carInfo);
        if (res.ok) {
          close();
          onPurchased(res.entry);
        } else {
          this.onToast('Compra rechazada', res.reason);
        }
      });
    }
    document.body.appendChild(modal);
    this._buyModal = modal;
  }

  // ---- Modal RPG "Bag" con Paperdoll + 4 pestañas + Hotbar ----
  _ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('hk-bag-styles')) return;
    const style = document.createElement('style');
    style.id = 'hk-bag-styles';
    style.textContent = `
      .hk-bag-modal { position:fixed; inset:0; z-index:9500; background:rgba(5,8,16,.76); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:14px; font-family:system-ui,-apple-system,sans-serif; }
      .hk-bag-modal.hidden { display:none; }
      .hk-bag-panel { width:min(960px, 96vw); max-height:92vh; background:linear-gradient(160deg,#151c2c,#0d121e); border:1px solid rgba(255,209,102,.38); border-radius:18px; box-shadow:0 24px 64px rgba(0,0,0,.65); color:#eef3fc; display:flex; flex-direction:column; overflow:hidden; }
      .hk-bag-head { display:flex; align-items:center; gap:10px; padding:12px 16px; border-bottom:1px solid rgba(255,255,255,.1); background:rgba(255,255,255,.03); }
      .hk-bag-title { font-weight:800; font-size:1.05rem; color:#ffd166; margin-right:auto; }
      .hk-bag-tabs { display:flex; gap:6px; flex-wrap:wrap; }
      .hk-bag-tab { padding:6px 12px; border-radius:9px; border:1px solid rgba(255,255,255,.14); background:rgba(255,255,255,.04); color:#cbd5e1; font-size:.76rem; font-weight:700; cursor:pointer; }
      .hk-bag-tab.active { background:rgba(255,209,102,.22); border-color:#ffd166; color:#fff8e1; }
      .hk-bag-money { padding:5px 12px; border-radius:999px; background:rgba(85,217,138,.14); border:1px solid rgba(85,217,138,.45); color:#7dffae; font:800 .78rem monospace; }
      .hk-bag-close { width:34px; height:34px; border-radius:9px; border:1px solid rgba(255,255,255,.18); background:rgba(255,255,255,.06); color:#fff; font-size:1.2rem; cursor:pointer; }
      .hk-bag-body { display:grid; grid-template-columns:230px 1fr; gap:12px; padding:14px; overflow-y:auto; min-height:360px; }
      @media (max-width:740px){ .hk-bag-body { grid-template-columns:1fr; } }
      .hk-bag-doll { background:rgba(0,0,0,.28); border:1px solid rgba(255,255,255,.1); border-radius:14px; padding:12px; display:flex; flex-direction:column; align-items:center; gap:10px; }
      .hk-bag-doll-art { width:100%; height:130px; border-radius:10px; background:radial-gradient(circle at 50% 35%, rgba(94,231,255,.16), rgba(10,14,24,.7)); display:flex; align-items:center; justify-content:center; font-size:3.2rem; }
      .hk-bag-eq { width:100%; display:grid; grid-template-columns:1fr 1fr; gap:6px; }
      .hk-bag-eq-slot { padding:6px 8px; border-radius:8px; border:1px solid rgba(255,255,255,.12); background:rgba(255,255,255,.04); font-size:.66rem; color:#94a3b8; }
      .hk-bag-eq-slot b { display:block; color:#eef3fc; font-size:.70rem; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .hk-bag-main { display:flex; flex-direction:column; gap:10px; min-width:0; }
      .hk-bag-grid { display:grid; grid-template-columns:repeat(7, minmax(0, 1fr)); gap:7px; }
      @media (max-width:600px){ .hk-bag-grid { grid-template-columns:repeat(4, minmax(0, 1fr)); } }
      .hk-bag-slot { position:relative; aspect-ratio:1/1; border-radius:10px; border:2px solid rgba(255,255,255,.1); background:rgba(255,255,255,.035); display:flex; align-items:center; justify-content:center; font-size:1.5rem; cursor:pointer; }
      .hk-bag-slot.sel { box-shadow:0 0 0 2px #ffd166; }
      .hk-bag-qty { position:absolute; right:4px; bottom:2px; font:800 .66rem monospace; color:#fff; text-shadow:0 1px 3px #000; }
      .hk-bag-toolbar { display:flex; align-items:center; gap:8px; margin-top:auto; padding-top:6px; border-top:1px solid rgba(255,255,255,.08); }
      .hk-bag-btn { padding:6px 11px; border-radius:8px; border:1px solid rgba(255,255,255,.18); background:rgba(255,255,255,.06); color:#eef3fc; font:700 .72rem sans-serif; cursor:pointer; }
      .hk-bag-btn.primary { border-color:#ffd166; background:rgba(255,209,102,.2); color:#fff6dc; }
      .hk-bag-btn.active { border-color:#5ee7ff; background:rgba(94,231,255,.18); }
      .hk-bag-btn:disabled { opacity:.45; cursor:not-allowed; }
      .hk-bag-cards { display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:8px; }
      .hk-bag-card { padding:10px; border-radius:12px; border:1px solid rgba(255,255,255,.12); background:rgba(255,255,255,.04); display:flex; flex-direction:column; gap:5px; }
      .hk-bag-card.done { border-color:rgba(125,255,174,.5); background:rgba(125,255,174,.08); }
      .hk-bag-hotbar { display:flex; align-items:center; justify-content:center; gap:6px; padding:10px 14px; border-top:1px solid rgba(255,255,255,.1); background:rgba(0,0,0,.3); }
      .hk-bag-hb-slot { width:58px; height:48px; border-radius:9px; border:1px solid rgba(255,255,255,.14); background:rgba(255,255,255,.04); display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:1.15rem; position:relative; cursor:pointer; }
      .hk-bag-hb-slot small { position:absolute; top:2px; left:4px; font:800 .52rem monospace; color:#ffd166; }
      .hk-bag-buybox { width:min(400px,92vw); padding:20px; border-radius:16px; border:1px solid #ffd166; background:#141b2a; color:#eef3fc; display:flex; flex-direction:column; gap:12px; box-shadow:0 20px 56px rgba(0,0,0,.7); }
      .hk-bag-buybox small { color:#ffd166; font:800 .6rem monospace; letter-spacing:.16em; }
      .hk-bag-buybox h3 { margin:0; font-size:1.25rem; }
      .hk-bag-buybox p { margin:0; font-size:.82rem; color:#cbd5e1; line-height:1.45; }
      .hk-bag-buyrow { display:flex; justify-content:space-between; padding:10px 12px; border-radius:10px; background:rgba(255,255,255,.05); font:700 .84rem monospace; }
      .hk-bag-buybtns { display:flex; gap:8px; justify-content:flex-end; }
    `;
    document.head.appendChild(style);
  }

  openModal(tab = 'bag') {
    if (typeof document === 'undefined') return;
    this._ensureStyles();
    if (!this._modal) {
      const m = document.createElement('div');
      m.id = 'hikland-rpg-bag';
      m.className = 'hk-bag-modal hidden';
      m.addEventListener('click', (e) => { if (e.target === m) this.closeModal(); });
      document.body.appendChild(m);
      this._modal = m;
    }
    this.activeTab = tab || this.activeTab;
    this.opened = true;
    this._modal.classList.remove('hidden');
    this.renderModal();
  }

  closeModal() {
    if (this._modal) this._modal.classList.add('hidden');
    this.opened = false;
    this.onClose();
  }

  toggleModal(tab = 'bag') {
    if (this.opened) this.closeModal();
    else this.openModal(tab);
  }

  renderModal() {
    if (!this._modal) return;
    const eq = this.state.equipped || {};
    const eqName = (id) => (id && ITEM_DEFINITIONS[id]) ? `${ITEM_DEFINITIONS[id].icon} ${ITEM_DEFINITIONS[id].name}` : '—';

    let mainHtml = '';
    if (this.activeTab === 'bag') {
      if (this.showDeleted) {
        mainHtml = `<div class="hk-bag-cards">${this.state.deletedSlots.length
          ? this.state.deletedSlots.map((d, i) => {
              const def = ITEM_DEFINITIONS[d.defId] || { icon: '📦', name: d.defId };
              return `<div class="hk-bag-card"><b>${def.icon} ${esc(def.name)} ×${d.qty}</b>
                <button type="button" class="hk-bag-btn primary" data-bag-restore="${i}">Restaurar</button></div>`;
            }).join('')
          : '<p style="color:#94a3b8;font-size:.82rem;">Papelera vacía.</p>'}</div>`;
      } else {
        mainHtml = `<div class="hk-bag-grid">${this.state.gridSlots.map((s, idx) => {
          if (!s) return `<div class="hk-bag-slot" data-bag-slot="${idx}"></div>`;
          const def = ITEM_DEFINITIONS[s.defId] || { icon: '📦', rarity: 'common', name: s.defId };
          const r = RARITY_COLORS[def.rarity] || RARITY_COLORS.common;
          return `<div class="hk-bag-slot ${this.selectedSlot === idx ? 'sel' : ''}" data-bag-slot="${idx}" title="${esc(def.name)} (${r.label}) — ${esc(def.desc || '')}" style="border-color:${r.border};background:${r.bg};">
            <span>${def.icon}</span>${s.qty > 1 ? `<span class="hk-bag-qty">${s.qty}</span>` : ''}
          </div>`;
        }).join('')}</div>`;
      }
      mainHtml += `<div class="hk-bag-toolbar">
        <button type="button" class="hk-bag-btn" id="bag-sort">Sort</button>
        <button type="button" class="hk-bag-btn ${this.state.locked ? 'active' : ''}" id="bag-lock">${this.state.locked ? '🔒 Locked' : '🔓 Lock'}</button>
        <button type="button" class="hk-bag-btn ${this.showDeleted ? 'active' : ''}" id="bag-deleted">Deleted (${this.state.deletedSlots.length})</button>
        <span style="flex:1"></span>
        <button type="button" class="hk-bag-btn" id="bag-trash" title="Eliminar ranura seleccionada" ${this.selectedSlot >= 0 && !this.showDeleted ? '' : 'disabled'}>🗑️</button>
      </div>`;
    } else if (this.activeTab === 'quest') {
      const quests = this.state.gridSlots.filter(s => s && ITEM_DEFINITIONS[s.defId] && ITEM_DEFINITIONS[s.defId].category === 'quest');
      mainHtml = `<div class="hk-bag-cards">${quests.length
        ? quests.map(q => {
            const def = ITEM_DEFINITIONS[q.defId];
            return `<div class="hk-bag-card done"><b>${def.icon} ${esc(def.name)}</b><small style="color:#cbd5e1;">${esc(def.desc)}</small></div>`;
          }).join('')
        : '<p style="color:#94a3b8;font-size:.82rem;">No tienes objetos de misión aún.</p>'}</div>`;
    } else if (this.activeTab === 'achievements') {
      mainHtml = `<div class="hk-bag-cards">${COLLECTION_RULES.map(rule => {
        const done = this.state.unlockedAchievements.some(a => a.id === rule.id);
        return `<div class="hk-bag-card ${done ? 'done' : ''}">
          <div style="display:flex;justify-content:space-between;font-size:.78rem;"><b>${done ? '🏆' : '🔒'} ${esc(rule.name)}</b><span style="color:${done ? '#7dffae' : '#94a3b8'}">${esc(rule.progress(this.state.collectedHistory, this.state))}</span></div>
          <small style="color:#cbd5e1;">${esc(rule.desc)}</small>
          <small style="color:#ffd166;font-weight:700;">Recompensa: ${formatCurrency(rule.reward)}</small>
        </div>`;
      }).join('')}</div>`;
    } else if (this.activeTab === 'garage') {
      mainHtml = `<div class="hk-bag-cards">${this.state.ownedVehicles.length
        ? this.state.ownedVehicles.map(v => `<div class="hk-bag-card done">
            <b>🚗 ${esc(v.name)}</b>
            <small style="color:#94a3b8;">Valor: ${formatCurrency(v.price)}</small>
            <button type="button" class="hk-bag-btn primary" data-bag-summon="${esc(v.id)}">Invocar / Ubicar</button>
          </div>`).join('')
        : `<p style="color:#94a3b8;font-size:.82rem;">Aún no tienes vehículos propios. Acércate a un carro en la calle (mín. ${formatCurrency(MIN_CAR_PRICE)}) o ve al Taller Hikland para comprar tu primero.</p>`}</div>`;
    }

    const pStart = this.state.hotbarPage * HOTBAR_PAGE_SIZE;
    const hbHtml = Array.from({ length: HOTBAR_PAGE_SIZE }, (_, i) => {
      const defId = this.state.hotbarSlots[pStart + i];
      const def = defId ? ITEM_DEFINITIONS[defId] : null;
      return `<div class="hk-bag-hb-slot" data-bag-hb="${i}"><small>F${pStart + i + 1}</small>${def ? def.icon : ''}</div>`;
    }).join('');

    this._modal.innerHTML = `<div class="hk-bag-panel">
      <div class="hk-bag-head">
        <span class="hk-bag-title">🎒 Bag</span>
        <div class="hk-bag-tabs">
          <button type="button" class="hk-bag-tab ${this.activeTab === 'bag' ? 'active' : ''}" data-bag-tab="bag">Bag</button>
          <button type="button" class="hk-bag-tab ${this.activeTab === 'quest' ? 'active' : ''}" data-bag-tab="quest">Quest</button>
          <button type="button" class="hk-bag-tab ${this.activeTab === 'achievements' ? 'active' : ''}" data-bag-tab="achievements">Achievements</button>
          <button type="button" class="hk-bag-tab ${this.activeTab === 'garage' ? 'active' : ''}" data-bag-tab="garage">Garage (${this.state.ownedVehicles.length})</button>
        </div>
        <span class="hk-bag-money">${formatCurrency(this.getCurrency())}</span>
        <button type="button" class="hk-bag-close" id="hk-bag-x" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-bag-body">
        <aside class="hk-bag-doll">
          <div class="hk-bag-doll-art">🧍</div>
          <div class="hk-bag-eq">
            <div class="hk-bag-eq-slot">Cabeza<b>${esc(eqName(eq.head))}</b></div>
            <div class="hk-bag-eq-slot">Torso<b>${esc(eqName(eq.torso))}</b></div>
            <div class="hk-bag-eq-slot">Pies<b>${esc(eqName(eq.legs))}</b></div>
            <div class="hk-bag-eq-slot">Accesorio<b>${esc(eqName(eq.accessory))}</b></div>
            <div class="hk-bag-eq-slot">Herramienta<b>${esc(eqName(eq.tool))}</b></div>
            <div class="hk-bag-eq-slot">Vehículo<b>${esc(eq.vehicle || '—')}</b></div>
          </div>
        </aside>
        <section class="hk-bag-main">${mainHtml}</section>
      </div>
      <div class="hk-bag-hotbar">
        <button type="button" class="hk-bag-btn" id="hb-prev">‹</button>
        ${hbHtml}
        <button type="button" class="hk-bag-btn" id="hb-next">›</button>
      </div>
    </div>`;

    this._modal.querySelector('#hk-bag-x').addEventListener('click', () => this.closeModal());
    this._modal.querySelectorAll('[data-bag-tab]').forEach(b => b.addEventListener('click', () => { this.activeTab = b.dataset.bagTab; this.renderModal(); }));
    this._modal.querySelectorAll('[data-bag-slot]').forEach(el => el.addEventListener('click', () => {
      const idx = Number(el.dataset.bagSlot);
      if (this.selectedSlot === idx) this.consumeSlot(idx);
      else { this.selectedSlot = idx; this.renderModal(); }
    }));
    const sortBtn = this._modal.querySelector('#bag-sort');
    if (sortBtn) sortBtn.addEventListener('click', () => this.sortBag());
    const lockBtn = this._modal.querySelector('#bag-lock');
    if (lockBtn) lockBtn.addEventListener('click', () => { this.state.locked = !this.state.locked; this.save(); this.renderModal(); });
    const delBtn = this._modal.querySelector('#bag-deleted');
    if (delBtn) delBtn.addEventListener('click', () => { this.showDeleted = !this.showDeleted; this.renderModal(); });
    const trashBtn = this._modal.querySelector('#bag-trash');
    if (trashBtn) trashBtn.addEventListener('click', () => this.deleteSlot(this.selectedSlot));
    this._modal.querySelectorAll('[data-bag-restore]').forEach(b => b.addEventListener('click', () => this.restoreDeleted(Number(b.dataset.bagRestore))));
    this._modal.querySelectorAll('[data-bag-summon]').forEach(b => b.addEventListener('click', () => { this.onSummonVehicle(b.dataset.bagSummon); this.closeModal(); }));
    this._modal.querySelector('#hb-prev').addEventListener('click', () => { this.state.hotbarPage = (this.state.hotbarPage + HOTBAR_PAGES - 1) % HOTBAR_PAGES; this.renderModal(); });
    this._modal.querySelector('#hb-next').addEventListener('click', () => { this.state.hotbarPage = (this.state.hotbarPage + 1) % HOTBAR_PAGES; this.renderModal(); });
  }
}
