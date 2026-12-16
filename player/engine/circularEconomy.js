// circularEconomy.js - Economía Circular de 10 Años y Logística de Carga con Camiones del Taller
// Lore: Tienes un mandato de 10 años en Hikland para construir la economía circular más próspera
// llevando bienes y servicios entre comerciantes, negocios de las 12 Profesiones y ciudades.
// Puedes claudicar en cualquier momento para ver tu estadística completa de Comercio y Sociedad.

import * as THREE from 'three';

const STORAGE_PREFIX = 'hikland_circular_econ_v1_';
export const TOTAL_GAME_YEARS = 10;
export const DAYS_PER_GAME_YEAR = 8; // 4 estaciones x 2 días cada una (sincronizado con SeasonClock)
export const MIN_ACTIVE_BUSINESSES_FOR_FREIGHT = 2;

// Capacidad y multiplicadores de carga por vehículo del Taller Hikland
export const CARGO_VEHICLE_SPECS = {
  truck: {
    id: 'truck',
    label: 'Tráiler de Carretera (10 llantas)',
    tier: 'Carga Pesada',
    tons: 18,
    payMult: 2.6,
    circularMult: 2.8,
    isHeavyTruck: true,
    cargoOffset: { y: 2.35, z: -2.2 }
  },
  tractor: {
    id: 'tractor',
    label: 'Tractor con Remolque',
    tier: 'Carga Rural / Remolque',
    tons: 10,
    payMult: 1.85,
    circularMult: 2.0,
    isHeavyTruck: true,
    cargoOffset: { y: 1.45, z: -2.6 }
  },
  pickup: {
    id: 'pickup',
    label: 'Pick Up 4×4',
    tier: 'Carga Media 4×4',
    tons: 5,
    payMult: 1.4,
    circularMult: 1.5,
    isHeavyTruck: true,
    cargoOffset: { y: 1.22, z: -1.15 }
  },
  default: {
    id: 'light',
    label: 'Vehículo Ligero',
    tier: 'Paquetería Urbana',
    tons: 1.5,
    payMult: 1.0,
    circularMult: 1.0,
    isHeavyTruck: false,
    cargoOffset: { y: 1.35, z: -0.35 }
  }
};

// Catálogo de bienes y servicios de economía circular entre comerciantes
export const CIRCULAR_GOODS = [
  {
    id: 'grano_harina',
    kind: 'Bien',
    icon: '🌾',
    name: 'Grano, Harina Viva y Compost',
    desc: 'Lleva grano molido al comercio destino y retorna abono orgánico al circuito agrícola.',
    basePay: 55,
    baseTons: 4,
    circularBonus: 14,
    color: 0xe6b85c,
    preferredTruck: 'tractor'
  },
  {
    id: 'extractos_botanicos',
    kind: 'Bien',
    icon: '🌿',
    name: 'Extractos Botánicos y Semillas',
    desc: 'Insumos vivos y aceites esenciales sin desperdicio para boticarios y comercios locales.',
    basePay: 60,
    baseTons: 3,
    circularBonus: 16,
    color: 0x52c47c,
    preferredTruck: 'pickup'
  },
  {
    id: 'maderas_resonantes',
    kind: 'Bien',
    icon: '🎸',
    name: 'Maderas Recuperadas y Lutería',
    desc: 'Madera recuperada certificada para talleres de música, carpintería y artesanos.',
    basePay: 68,
    baseTons: 5,
    circularBonus: 15,
    color: 0xc27b48,
    preferredTruck: 'pickup'
  },
  {
    id: 'acero_reciclado',
    kind: 'Bien',
    icon: '⚒️',
    name: 'Acero Reciclado y Herramientas',
    desc: 'Piezas fundidas a partir de metal recuperado para forjadores y constructores.',
    basePay: 85,
    baseTons: 9,
    circularBonus: 18,
    color: 0x8ea3bd,
    preferredTruck: 'truck'
  },
  {
    id: 'textiles_regenerativos',
    kind: 'Bien',
    icon: '🧵',
    name: 'Fibras Naturales y Textiles',
    desc: 'Lote de telas con pigmentos naturales y empaques retornables para sastrerías.',
    basePay: 62,
    baseTons: 3.5,
    circularBonus: 15,
    color: 0xb675e8,
    preferredTruck: 'pickup'
  },
  {
    id: 'servicio_solar_optico',
    kind: 'Servicio',
    icon: '💡',
    name: 'Servicio de Calibración Solar y Óptica',
    desc: 'Traslada equipo técnico móvil para mantener luminarias limpias y lentes comerciales.',
    basePay: 76,
    baseTons: 4.5,
    circularBonus: 19,
    color: 0x5ee7ff,
    preferredTruck: 'pickup'
  },
  {
    id: 'cafe_retornable',
    kind: 'Bien',
    icon: '☕',
    name: 'Café de Comercio Justo (Retornable)',
    desc: 'Tostado regional en barriles reutilizables entre el puerto y cafeterías comunitarias.',
    basePay: 58,
    baseTons: 4,
    circularBonus: 16,
    color: 0xa6633c,
    preferredTruck: 'pickup'
  },
  {
    id: 'archivos_culturales',
    kind: 'Servicio',
    icon: '📚',
    name: 'Red de Libros, Mapas y Oficios',
    desc: 'Servicio itinerante de intercambio cultural, planos de oficios y libros entre ciudades.',
    basePay: 64,
    baseTons: 3,
    circularBonus: 17,
    color: 0x6ea8ff,
    preferredTruck: 'pickup'
  },
  {
    id: 'abasto_costero',
    kind: 'Bien',
    icon: '🐟',
    name: 'Abasto Costero Sostenible',
    desc: 'Cadena de frío limpia desde la bahía de Ensenarua hacia posadas y mercados.',
    basePay: 90,
    baseTons: 10,
    circularBonus: 18,
    color: 0x3ec6e0,
    preferredTruck: 'truck'
  },
  {
    id: 'bioenergia_logistica',
    kind: 'Servicio',
    icon: '🔋',
    name: 'Servicio de Bio-Energía Comunitaria',
    desc: 'Distribución de baterías regeneradas y mantenimiento circular para toda la red mercantil.',
    basePay: 105,
    baseTons: 12,
    circularBonus: 22,
    color: 0x7dffae,
    preferredTruck: 'truck'
  }
];

const SEASON_NAMES_ES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function defaultState() {
  return {
    version: 1,
    startDayIndex: null,
    decadeEnded: false,
    endedReason: null, // 'completed' | 'abdicated' | null
    freePlayAfterEnd: false,
    deliveriesCompleted: 0,
    goodsDelivered: 0,
    servicesDelivered: 0,
    totalTons: 0,
    totalFreightCoins: 0,
    totalCircularValue: 0,
    circularChainStreak: 0,
    maxChainStreak: 0,
    lastDeliveredNodeId: null,
    servedMerchantIds: [],
    servedCities: [],
    byVehicle: { truck: 0, tractor: 0, pickup: 0, light: 0 },
    history: [], // últimos 20 contratos
    bestRecordValue: 0,
    decadeNumber: 1,
    activeContract: null // { id, goodId, from, to, distance, basePay, isChained, phase: 'pickup'|'dropoff', startedAt }
  };
}

let stylesInjected = false;
function injectCircularStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-circular-econ-style';
  style.textContent = `
    .hk-ce-hud {
      position: fixed; top: 52px; left: 12px; z-index: 620;
      display: flex; flex-direction: column; gap: 6px; pointer-events: auto;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .hk-ce-hud.hidden { display: none; }
    .hk-ce-pill {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 11px; border-radius: 999px; cursor: pointer;
      border: 1px solid rgba(125,255,174,.45);
      background: linear-gradient(135deg, rgba(10,20,34,.86), rgba(14,28,44,.82));
      backdrop-filter: blur(6px); color: #eaf4ff; font-size: .72rem; font-weight: 700;
      box-shadow: 0 6px 20px rgba(0,0,0,.38); transition: transform .15s ease, border-color .15s ease;
    }
    .hk-ce-pill:hover { transform: translateY(-1px); border-color: #ffd166; }
    .hk-ce-pill .yr { color: #ffd166; font-family: monospace; }
    .hk-ce-pill .val { color: #7dffae; font-family: monospace; }
    .hk-ce-tracker {
      max-width: 310px; padding: 8px 11px; border-radius: 13px;
      border: 1px solid rgba(255,209,102,.52);
      background: rgba(11, 18, 32, .88); backdrop-filter: blur(6px);
      color: #eef5ff; font-size: .72rem; line-height: 1.35;
      box-shadow: 0 10px 26px rgba(0,0,0,.44);
    }
    .hk-ce-tracker b { color: #ffd166; }
    .hk-ce-tracker .phase { display: inline-block; padding: 1px 7px; border-radius: 999px; font: 800 .6rem monospace; margin-bottom: 3px; }
    .hk-ce-tracker .phase.pickup { background: rgba(255,209,102,.18); color: #ffd166; border: 1px solid rgba(255,209,102,.45); }
    .hk-ce-tracker .phase.dropoff { background: rgba(125,255,174,.18); color: #7dffae; border: 1px solid rgba(125,255,174,.45); }
    .hk-ce-modal {
      position: fixed; inset: 0; z-index: 1880; display: flex; align-items: center; justify-content: center;
      padding: 14px; background: rgba(5, 10, 20, .86); backdrop-filter: blur(8px);
    }
    .hk-ce-modal.hidden { display: none; }
    .hk-ce-panel {
      width: min(1040px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(125,255,174,.45);
      background: linear-gradient(155deg, #101d31, #080f1c 70%, #0e1c2c);
      box-shadow: 0 30px 90px rgba(0,0,0,.78); color: #eef5ff;
    }
    .hk-ce-head {
      display: flex; align-items: center; gap: 12px; padding: 14px 18px; flex-wrap: wrap;
      border-bottom: 1px solid rgba(125,255,174,.2);
      background: radial-gradient(circle at 12% 0%, rgba(125,255,174,.16), transparent 55%);
    }
    .hk-ce-head small { display: block; color: #7dffae; font: 800 .58rem monospace; letter-spacing: .18em; }
    .hk-ce-head h2 { margin: 2px 0 0; font-size: 1.15rem; color: #fff; }
    .hk-ce-close {
      margin-left: auto; width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.07);
      color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-ce-body { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 18px 20px; }
    .hk-ce-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .hk-ce-tab {
      padding: 8px 13px; border-radius: 999px; border: 1px solid rgba(142,172,220,.3);
      background: rgba(255,255,255,.04); color: #cde0fb; font: 800 .68rem monospace; cursor: pointer;
    }
    .hk-ce-tab.active { border-color: #7dffae; background: rgba(125,255,174,.14); color: #fff; }
    .hk-ce-tab.danger { border-color: rgba(255,120,120,.55); color: #ffb3b3; margin-left: auto; }
    .hk-ce-tab.danger:hover { background: rgba(255,95,95,.2); color: #fff; }
    .hk-ce-banner {
      padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(255,209,102,.32);
      background: rgba(255,209,102,.07); margin-bottom: 14px; font-size: .78rem; line-height: 1.48;
    }
    .hk-ce-bar-wrap { height: 9px; border-radius: 999px; background: rgba(255,255,255,.1); overflow: hidden; margin-top: 8px; }
    .hk-ce-bar-fill { height: 100%; background: linear-gradient(90deg, #5ee7ff, #7dffae, #ffd166); transition: width .25s ease; }
    .hk-ce-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 11px; }
    .hk-ce-card {
      display: flex; flex-direction: column; gap: 6px; padding: 13px; border-radius: 15px;
      border: 1px solid rgba(142,172,220,.25); background: rgba(255,255,255,.035);
    }
    .hk-ce-card.chained { border-color: rgba(125,255,174,.6); background: rgba(125,255,174,.06); }
    .hk-ce-card h4 { margin: 0; font-size: .9rem; color: #fff; }
    .hk-ce-card p { margin: 0; font-size: .74rem; color: #b7cae6; line-height: 1.4; }
    .hk-ce-meta { display: flex; justify-content: space-between; gap: 6px; font: 800 .6rem monospace; color: #ffd166; }
    .hk-ce-route {
      padding: 7px 9px; border-radius: 10px; background: rgba(0,0,0,.28);
      font-size: .72rem; color: #dbeaff; line-height: 1.4;
    }
    .hk-ce-btn {
      padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(125,255,174,.55);
      background: linear-gradient(135deg, rgba(125,255,174,.2), rgba(94,231,255,.14));
      color: #fff; font: 800 .7rem monospace; cursor: pointer;
    }
    .hk-ce-btn.gold { border-color: rgba(255,209,102,.65); background: rgba(255,209,102,.18); color: #ffe7a3; }
    .hk-ce-btn.ghost { border-color: rgba(255,255,255,.22); background: rgba(255,255,255,.06); color: #d6e6ff; }
    .hk-ce-btn.red { border-color: rgba(255,107,107,.6); background: rgba(255,107,107,.16); color: #ffc8c8; }
    .hk-ce-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; margin: 12px 0 16px; }
    .hk-ce-kpi {
      padding: 12px; border-radius: 14px; border: 1px solid rgba(142,172,220,.25);
      background: rgba(0,0,0,.28);
    }
    .hk-ce-kpi small { display: block; font: 800 .58rem monospace; color: #9ab3d8; letter-spacing: .08em; }
    .hk-ce-kpi b { display: block; font-size: 1.25rem; color: #7dffae; margin-top: 4px; font-family: monospace; }
    .hk-ce-kpi span { display: block; font-size: .68rem; color: #c4d6f0; margin-top: 3px; }
    .hk-ce-rank {
      padding: 16px; border-radius: 16px; text-align: center; margin-bottom: 14px;
      border: 1px solid rgba(255,209,102,.55);
      background: radial-gradient(circle at 50% 0%, rgba(255,209,102,.2), rgba(14,24,42,.8));
    }
    .hk-ce-rank h3 { margin: 4px 0; font-size: 1.35rem; color: #ffd166; }
    .hk-ce-rank p { margin: 4px 0 0; font-size: .8rem; color: #dceaff; }
    @media (max-width: 720px) {
      .hk-ce-hud { top: 46px; left: 8px; }
      .hk-ce-pill { font-size: .64rem; padding: 5px 9px; }
    }
  `;
  document.head.appendChild(style);
}

export class CircularEconomySystem {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;

    this.getDayIndex = options.getDayIndex || (() => 0);
    this.getDayTime = options.getDayTime || (() => 0.3);
    this.getPlayerPos = options.getPlayerPos || (() => ({ x: 0, y: 0, z: 0 }));
    this.getActiveVehicle = options.getActiveVehicle || (() => null);
    this.getMerchantNodes = options.getMerchantNodes || (() => []);
    this.getSocietySnapshot = options.getSocietySnapshot || (() => ({}));
    this.getActiveSoldBusinessesCount = options.getActiveSoldBusinessesCount || (() => Number(this.getSocietySnapshot().businessesCount) || 0);
    this.getWorkshopState = options.getWorkshopState || (() => ({ unlocked: ['grandi10'] }));
    this.onOpenWorkshop = options.onOpenWorkshop || (() => {});
    this.onAwardDraccoins = options.onAwardDraccoins || (() => {});
    this.onBoostDividends = options.onBoostDividends || (() => {});
    this.onFreightDelivered = options.onFreightDelivered || null;
    this.onNavigate = options.onNavigate || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onClose = options.onClose || (() => {});

    this.state = this.load();
    this.opened = false;
    this._modal = null;
    this._hudEl = null;
    this._hudClock = 0;
    this._beaconClock = 0;
    this._beaconGroup = new THREE.Group();
    this._beaconGroup.name = 'hikland_circular_beacons';
    this._cargoMesh = null;
    this._cargoParent = null;
    this._lowFuelWarned = false;
    this._emptyFuelWarned = false;

    if (this.scene) this.scene.add(this._beaconGroup);
    injectCircularStyles();
    this._ensureHud();
    this._rebuildBeacon();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        const base = defaultState();
        return {
          ...base,
          ...raw,
          byVehicle: { ...base.byVehicle, ...(raw.byVehicle || {}) },
          servedMerchantIds: Array.isArray(raw.servedMerchantIds) ? raw.servedMerchantIds : [],
          servedCities: Array.isArray(raw.servedCities) ? raw.servedCities : [],
          history: Array.isArray(raw.history) ? raw.history.slice(-20) : []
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

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return;
    const base = defaultState();
    this.state = {
      ...base,
      ...snapshot,
      byVehicle: { ...base.byVehicle, ...(snapshot.byVehicle || {}) },
      servedMerchantIds: Array.isArray(snapshot.servedMerchantIds) ? snapshot.servedMerchantIds : [],
      servedCities: Array.isArray(snapshot.servedCities) ? snapshot.servedCities : [],
      history: Array.isArray(snapshot.history) ? snapshot.history.slice(-20) : []
    };
    this.save();
    this._rebuildBeacon();
    this._refreshHud();
  }

  // ---------------- Reloj de los 10 Años ----------------
  getCalendarStatus() {
    const curDay = Math.max(0, Number(this.getDayIndex()) || 0) + clamp(Number(this.getDayTime()) || 0, 0, 0.999);
    if (this.state.startDayIndex === null || !Number.isFinite(this.state.startDayIndex)) {
      this.state.startDayIndex = Math.floor(curDay);
      this.save();
    }
    const totalDays = TOTAL_GAME_YEARS * DAYS_PER_GAME_YEAR;
    const elapsedDays = Math.max(0, curDay - this.state.startDayIndex);
    const exactYear = elapsedDays / DAYS_PER_GAME_YEAR;
    const yearNumber = Math.min(TOTAL_GAME_YEARS, Math.floor(exactYear) + 1);
    const yearFrac = exactYear - Math.floor(exactYear);
    const seasonIdx = Math.min(3, Math.floor(yearFrac * 4));
    const remainingYears = Math.max(0, TOTAL_GAME_YEARS - exactYear);
    const progressPct = clamp((elapsedDays / totalDays) * 100, 0, 100);
    const expired = elapsedDays >= totalDays;
    return {
      elapsedDays,
      totalDays,
      yearNumber,
      seasonName: SEASON_NAMES_ES[seasonIdx],
      remainingYears,
      progressPct,
      expired
    };
  }

  // Identifica la especificación de carga del vehículo actual (o mejor camión desbloqueado)
  getVehicleCargoSpec(car) {
    if (!car) return CARGO_VEHICLE_SPECS.default;
    const rawId = String(car.bodyStyle || car.id || car.name || '').toLowerCase();
    if (rawId.includes('truck') || rawId.includes('trailer') || rawId.includes('tráiler')) return CARGO_VEHICLE_SPECS.truck;
    if (rawId.includes('tractor')) return CARGO_VEHICLE_SPECS.tractor;
    if (rawId.includes('pickup') || rawId.includes('pick up')) return CARGO_VEHICLE_SPECS.pickup;
    return CARGO_VEHICLE_SPECS.default;
  }

  getBestUnlockedTruckSpec() {
    const ws = this.getWorkshopState() || {};
    const unlocked = Array.isArray(ws.unlocked) ? ws.unlocked : [];
    if (unlocked.includes('truck')) return CARGO_VEHICLE_SPECS.truck;
    if (unlocked.includes('tractor')) return CARGO_VEHICLE_SPECS.tractor;
    if (unlocked.includes('pickup')) return CARGO_VEHICLE_SPECS.pickup;
    return CARGO_VEHICLE_SPECS.default;
  }

  isFreightUnlocked() {
    return (Number(this.getActiveSoldBusinessesCount()) || 0) >= MIN_ACTIVE_BUSINESSES_FOR_FREIGHT;
  }

  getVehicleFuelInfo(car) {
    if (!car || !Number.isFinite(car.capacity) || car.capacity <= 0) {
      return { known: false, pct: 100, low: false, empty: false };
    }
    const fuel = Math.max(0, Number(car.fuel) || 0);
    const pct = Math.round(clamp((fuel / car.capacity) * 100, 0, 100));
    return { known: true, pct, low: pct <= 22 && pct > 0, empty: pct <= 0 };
  }

  // Construye contratos de bienes y servicios disponibles entre los comerciantes actuales
  // Prioriza comercios activos de casas vendidas y escala el pago proporcionalmente a la distancia.
  generateAvailableContracts(count = 6) {
    const nodes = (this.getMerchantNodes() || []).filter((n) => n && Number.isFinite(n.x) && Number.isFinite(n.z));
    if (nodes.length < 2) return [];

    const soldBizNodes = nodes.filter((n) => String(n.id || '').startsWith('biz_'));
    const activeCar = this.getActiveVehicle();
    const spec = activeCar ? this.getVehicleCargoSpec(activeCar) : this.getBestUnlockedTruckSpec();
    const lastId = this.state.lastDeliveredNodeId;

    const list = [];
    const baseIdx = (this.state.deliveriesCompleted * 3 + Math.floor(this.getDayIndex() || 0)) % CIRCULAR_GOODS.length;

    for (let i = 0; i < count; i++) {
      const good = CIRCULAR_GOODS[(baseIdx + i * 2) % CIRCULAR_GOODS.length];
      let from = null;
      if (i === 0 && lastId) {
        from = nodes.find((n) => n.id === lastId) || null;
      }
      if (!from && soldBizNodes.length >= 2 && i < 3) {
        from = soldBizNodes[(baseIdx + i) % soldBizNodes.length];
      }
      if (!from) {
        from = nodes[(baseIdx + i * 5) % nodes.length];
      }

      // Mezclar distancias cortas, medias y largas para que elegir traslados más largos pague mucho más
      const desiredDist = i % 3 === 0 ? 180 : (i % 3 === 1 ? 420 : 780);
      const pool = (soldBizNodes.length >= 2 && i < 2) ? soldBizNodes : nodes;
      let bestTo = null;
      let bestScore = -1e9;
      for (let j = 0; j < pool.length; j++) {
        const cand = pool[(j + i * 3 + this.state.deliveriesCompleted) % pool.length];
        if (cand.id === from.id) continue;
        const d = Math.hypot(cand.x - from.x, cand.z - from.z);
        if (d < 30) continue;
        const cityBonus = cand.cityName !== from.cityName ? 180 : 0;
        const distScore = 700 - Math.abs(d - desiredDist);
        const sc = cityBonus + distScore;
        if (sc > bestScore) {
          bestScore = sc;
          bestTo = cand;
        }
      }
      if (!bestTo) bestTo = nodes.find((n) => n.id !== from.id);
      if (!bestTo) continue;

      const dist = Math.round(Math.hypot(bestTo.x - from.x, bestTo.z - from.z));
      const isChained = !!(lastId && from.id === lastId);
      // Entre más largo el traslado, mayor el pago (escala lineal clara con la distancia)
      const distMult = clamp(0.70 + dist / 220, 0.75, 4.2);
      const chainMult = isChained ? 1.25 : 1.0;
      const timeLimitSec = Math.round(clamp(58 + dist * 0.25, 75, 320));
      const distTier = dist >= 450 ? 'Larga distancia' : (dist >= 200 ? 'Media distancia' : 'Ruta local');
      const estPay = Math.round(good.basePay * distMult * spec.payMult * chainMult);
      const estTons = Number((Math.min(spec.tons, good.baseTons * (spec.isHeavyTruck ? 1.25 : 0.75))).toFixed(1));
      const estCircular = Math.round((estPay + good.circularBonus * 3) * spec.circularMult * chainMult);

      list.push({
        id: `ctr_${good.id}_${from.id}_${bestTo.id}_${i}`,
        goodId: good.id,
        good,
        from: { id: from.id, name: from.name, cityName: from.cityName || 'Hikland', x: from.x, z: from.z, kind: from.kind || 'Comerciante' },
        to: { id: bestTo.id, name: bestTo.name, cityName: bestTo.cityName || 'Hikland', x: bestTo.x, z: bestTo.z, kind: bestTo.kind || 'Comerciante' },
        distance: dist,
        distTier,
        timeLimitSec,
        isChained,
        estPay,
        estTons,
        estCircular
      });
    }
    return list;
  }

  acceptContract(contract) {
    if (!contract || !contract.from || !contract.to) return false;
    if (!this.isFreightUnlocked()) {
      const cur = Number(this.getActiveSoldBusinessesCount()) || 0;
      this.onToast(
        'Traslados bloqueados',
        `Necesitas al menos ${MIN_ACTIVE_BUSINESSES_FOR_FREIGHT} comercios activos de casas vendidas (llevas ${cur}/${MIN_ACTIVE_BUSINESSES_FOR_FREIGHT}).`
      );
      return false;
    }
    if (this.state.decadeEnded && !this.state.freePlayAfterEnd) {
      this.onToast('Decenio finalizado', 'Puedes iniciar un nuevo Decenio o continuar en Modo Libre desde el informe.');
      return false;
    }
    const timeLimitSec = Math.max(60, Number(contract.timeLimitSec) || Math.round(clamp(58 + (contract.distance || 180) * 0.25, 75, 320)));
    this.state.activeContract = {
      id: contract.id,
      goodId: contract.goodId,
      from: contract.from,
      to: contract.to,
      distance: contract.distance,
      timeLimitSec,
      timeLeftSec: timeLimitSec,
      isChained: !!contract.isChained,
      phase: 'pickup',
      startedAt: Date.now()
    };
    this._lowFuelWarned = false;
    this._emptyFuelWarned = false;
    this.save();
    this._rebuildBeacon();
    this._refreshHud();
    this.onNavigate(contract.from.x, contract.from.z, `Recoger: ${contract.good.name}`);
    this.onToast(
      `Contrato aceptado · ${contract.good.icon} ${contract.good.name}`,
      `Distancia ${contract.distance} m · Tiempo límite ${Math.floor(timeLimitSec / 60)}:${String(timeLimitSec % 60).padStart(2, '0')} · ¡Cuida tu combustible!`
    );
    return true;
  }

  cancelActiveContract() {
    if (!this.state.activeContract) return;
    this.state.activeContract = null;
    this.state.circularChainStreak = 0;
    this._detachCargoVisual();
    this._rebuildBeacon();
    this.save();
    this._refreshHud();
    this.onToast('Contrato cancelado', 'La carga fue liberada; puedes tomar otro flete cuando quieras.');
  }

  // ---------------- Indicadores 3D (Balizas y Carga visible en el camión) ----------------
  _rebuildBeacon() {
    while (this._beaconGroup.children.length) {
      const ch = this._beaconGroup.children[this._beaconGroup.children.length - 1];
      this._beaconGroup.remove(ch);
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    const c = this.state.activeContract;
    if (!c) return;
    const target = c.phase === 'pickup' ? c.from : c.to;
    if (!target) return;
    const y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(target.x, target.z) : 0;
    const col = c.phase === 'pickup' ? 0xffd166 : 0x52ffa8;

    const beacon = new THREE.Group();
    beacon.position.set(target.x, y, target.z);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 28),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.25;
    beacon.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.4, 28, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 14;
    beacon.add(beam);

    const crateIcon = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.5, 1.5),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, roughness: 0.35 })
    );
    crateIcon.position.y = 4.5;
    crateIcon.name = 'beacon_crate';
    beacon.add(crateIcon);

    this._beaconGroup.add(beacon);
  }

  _attachCargoVisual(car, good) {
    this._detachCargoVisual();
    if (!car || !car.group) return;
    const spec = this.getVehicleCargoSpec(car);
    const cargoGroup = new THREE.Group();
    cargoGroup.name = 'circular_cargo_load';
    const crateColor = (good && good.color) || 0xd99b42;
    const mat = new THREE.MeshStandardMaterial({ color: crateColor, roughness: 0.65, metalness: 0.08 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x222938, roughness: 0.5 });

    const count = spec.id === 'truck' ? 4 : (spec.id === 'tractor' ? 3 : (spec.id === 'pickup' ? 2 : 1));
    for (let i = 0; i < count; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.58, 0.75), mat);
      const col = i % 2;
      const row = Math.floor(i / 2);
      box.position.set((count === 1 ? 0 : (col === 0 ? -0.42 : 0.42)), 0.29, -row * 0.85);
      box.castShadow = true;
      cargoGroup.add(box);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.12), strapMat);
      strap.position.set(box.position.x, 0.32, box.position.z);
      cargoGroup.add(strap);
    }
    cargoGroup.position.set(0, spec.cargoOffset.y, spec.cargoOffset.z);
    car.group.add(cargoGroup);
    this._cargoMesh = cargoGroup;
    this._cargoParent = car.group;
  }

  _detachCargoVisual() {
    if (this._cargoMesh && this._cargoParent) {
      this._cargoParent.remove(this._cargoMesh);
      this._cargoMesh.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    this._cargoMesh = null;
    this._cargoParent = null;
    this._lowFuelWarned = false;
    this._emptyFuelWarned = false;
  }

  // ---------------- Estadística de Comercio y Sociedad ----------------
  computeTradeAndSocietyStats() {
    const cal = this.getCalendarStatus();
    const soc = this.getSocietySnapshot() || {};
    const ws = this.getWorkshopState() || {};
    const unlockedCount = Array.isArray(ws.unlocked) ? ws.unlocked.length : 1;

    const businessesCount = Number(soc.businessesCount) || 0;
    const uniqueProfessions = Number(soc.uniqueProfessions) || 0;
    const maxEra = Math.max(1, Number(soc.maxEra) || 1);
    const rescuedPets = Number(soc.rescuedPets) || 0;
    const soldHouses = Number(soc.soldHouses) || 0;
    const businessDividends = Math.round(Number(soc.businessDividends) || 0);
    const playerDraccoins = Math.round(Number(soc.playerDraccoins) || 0);

    const deliveries = this.state.deliveriesCompleted || 0;
    const circularValue = Math.round((this.state.totalCircularValue || 0) + businessDividends * 1.6 + businessesCount * 180);
    const circularityIndex = deliveries === 0
      ? Math.min(25, businessesCount * 4 + uniqueProfessions * 2)
      : Math.round(clamp(
          28
          + Math.min(32, this.state.maxChainStreak * 8)
          + Math.min(20, this.state.servedMerchantIds.length * 3.5)
          + Math.min(12, this.state.servedCities.length * 3)
          + Math.min(8, uniqueProfessions * 1.2),
          0, 100
        ));

    const socialProsperity = Math.round(clamp(
      12
      + Math.min(24, rescuedPets * 3.5)
      + Math.min(20, soldHouses * 4)
      + Math.min(20, uniqueProfessions * 2.5)
      + Math.min(12, (maxEra - 1) * 4)
      + Math.min(12, deliveries * 1.5),
      0, 100
    ));

    const combinedScore = Math.round(circularValue * 0.45 + circularityIndex * 12 + socialProsperity * 15 + unlockedCount * 65);
    let rank = { title: 'Aprendiz de Ruta', badge: '🌱', desc: 'Iniciaste los primeros lazos de intercambio en Hikland.' };
    if (combinedScore >= 5500) {
      rank = { title: 'Gran Canciller de la Abundancia Circular', badge: '👑', desc: 'Tu red de camiones, oficios y comunidad convirtió a Hikland en una utopía sostenible.' };
    } else if (combinedScore >= 3200) {
      rank = { title: 'Arquitecto de Economía Circular', badge: '🏛️', desc: 'Conectaste ciudades, talleres y profesiones con altísima prosperidad social.' };
    } else if (combinedScore >= 1700) {
      rank = { title: 'Maestro Logístico Regional', badge: '🚛', desc: 'Consolidaste rutas estables de bienes y servicios entre comerciantes.' };
    } else if (combinedScore >= 750) {
      rank = { title: 'Mercader Comunitario', badge: '♻️', desc: 'El comercio local comienza a girar con energía propia y solidaridad.' };
    }

    return {
      cal,
      deliveries,
      goodsDelivered: this.state.goodsDelivered || 0,
      servicesDelivered: this.state.servicesDelivered || 0,
      totalTons: Number((this.state.totalTons || 0).toFixed(1)),
      totalFreightCoins: Math.round(this.state.totalFreightCoins || 0),
      businessDividends,
      playerDraccoins,
      circularValue,
      circularityIndex,
      socialProsperity,
      businessesCount,
      uniqueProfessions,
      maxEra,
      rescuedPets,
      soldHouses,
      unlockedVehicles: unlockedCount,
      servedMerchants: this.state.servedMerchantIds.length,
      servedCities: this.state.servedCities.length,
      maxChainStreak: this.state.maxChainStreak || 0,
      byVehicle: this.state.byVehicle,
      combinedScore,
      rank
    };
  }

  // ---------------- Claudicar / Concluir Decenio en cualquier momento ----------------
  abdicateDecade(reason = 'abdicated') {
    const stats = this.computeTradeAndSocietyStats();
    this.state.decadeEnded = true;
    this.state.endedReason = reason;
    if (stats.circularValue > (this.state.bestRecordValue || 0)) {
      this.state.bestRecordValue = stats.circularValue;
    }
    this.state.activeContract = null;
    this._detachCargoVisual();
    this._rebuildBeacon();
    this.save();
    this._refreshHud();
    this.openModal('report');
  }

  continueFreePlay() {
    this.state.freePlayAfterEnd = true;
    this.save();
    this._refreshHud();
    this.openModal('contracts');
  }

  startNewDecade() {
    const best = Math.max(this.state.bestRecordValue || 0, this.computeTradeAndSocietyStats().circularValue);
    const nextNum = (this.state.decadeNumber || 1) + 1;
    const curDay = Math.floor(Number(this.getDayIndex()) || 0);
    this._detachCargoVisual();
    this.state = {
      ...defaultState(),
      startDayIndex: curDay,
      bestRecordValue: best,
      decadeNumber: nextNum
    };
    this.save();
    this._rebuildBeacon();
    this._refreshHud();
    this.onToast(`¡Decenio #${nextNum} iniciado!`, 'Tienes 10 nuevos años en Hikland para superar tu récord de economía circular.');
    this.openModal('contracts');
  }

  // ---------------- HUD Compacto ----------------
  _ensureHud() {
    if (this._hudEl || typeof document === 'undefined') return;
    const el = document.createElement('div');
    el.id = 'hikland-circular-hud';
    el.className = 'hk-ce-hud';
    el.innerHTML = `
      <button type="button" class="hk-ce-pill" id="hk-ce-pill-btn" title="Economía Circular y Fletes (Tecla 8)">
        <span>♻️</span>
        <span class="yr" id="hk-ce-hud-yr">Año 1/10</span>
        <span>·</span>
        <span class="val" id="hk-ce-hud-val">0 D</span>
        <span style="opacity:.72;font:700 .62rem monospace;">[8]</span>
      </button>
      <div class="hk-ce-tracker" id="hk-ce-tracker" style="display:none;"></div>
    `;
    el.querySelector('#hk-ce-pill-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (document.pointerLockElement) document.exitPointerLock();
      this.openModal('contracts');
    });
    document.body.appendChild(el);
    this._hudEl = el;
    this._refreshHud();
  }

  setHudVisible(visible) {
    if (!this._hudEl) return;
    this._hudEl.classList.toggle('hidden', !visible);
  }

  _refreshHud() {
    if (!this._hudEl) return;
    const cal = this.getCalendarStatus();
    const yrEl = this._hudEl.querySelector('#hk-ce-hud-yr');
    const valEl = this._hudEl.querySelector('#hk-ce-hud-val');
    const trEl = this._hudEl.querySelector('#hk-ce-tracker');
    if (yrEl) {
      yrEl.textContent = this.state.decadeEnded && this.state.freePlayAfterEnd
        ? `Libre · Año ${cal.yearNumber}`
        : `Año ${cal.yearNumber}/${TOTAL_GAME_YEARS}`;
    }
    if (valEl) {
      valEl.textContent = `${Math.round(this.state.totalCircularValue || 0)} D`;
    }
    if (trEl) {
      const c = this.state.activeContract;
      if (!c) {
        trEl.style.display = 'none';
      } else {
        const good = CIRCULAR_GOODS.find((g) => g.id === c.goodId) || CIRCULAR_GOODS[0];
        const target = c.phase === 'pickup' ? c.from : c.to;
        const p = this.getPlayerPos();
        const dist = Math.round(Math.hypot(target.x - p.x, target.z - p.z));
        const sec = Math.max(0, Math.ceil(Number(c.timeLeftSec) || 0));
        const timeStr = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        const timeCol = sec <= 15 ? '#ff6b6b' : (sec <= 35 ? '#ffd166' : '#7dffae');
        const fuel = this.getVehicleFuelInfo(this.getActiveVehicle());
        const fuelCol = fuel.empty ? '#ff595e' : (fuel.low ? '#ffd166' : '#7dffae');
        const fuelTxt = fuel.known ? `<span style="color:${fuelCol};font-weight:800;">⛽ ${fuel.pct}%</span>` : '<span style="opacity:.75;">⛽ Sube a tu camión</span>';
        trEl.style.display = 'block';
        trEl.innerHTML = `
          <span class="phase ${c.phase}">${c.phase === 'pickup' ? '1/2 RECOGER CARGA' : '2/2 ENTREGAR CARGA'}</span>
          <span style="float:right;font:800 .72rem monospace;color:${timeCol};">⏱️ ${timeStr}</span><br>
          <b>${good.icon} ${esc(good.name)}</b><br>
          ${c.phase === 'pickup' ? 'Origen' : 'Destino'}: ${esc(target.name)} (${esc(target.cityName)}) · <b>${dist} m</b><br>
          <span style="font-size:.66rem;">${fuelTxt}${fuel.low ? ' · ¡Pasa por gasolina (G)!' : (fuel.empty ? ' · ¡SIN COMBUSTIBLE!' : '')}</span>
        `;
      }
    }
  }

  // ---------------- Modal Principal (Contratos · Estadísticas · Informe/Claudicación) ----------------
  _ensureModal() {
    if (this._modal) return this._modal;
    if (typeof document === 'undefined') return null;
    const modal = document.createElement('div');
    modal.id = 'hikland-circular-modal';
    modal.className = 'hk-ce-modal hidden';
    modal.innerHTML = `<div class="hk-ce-panel">
      <div class="hk-ce-head">
        <div>
          <small id="hk-ce-kicker">DECENIO DE HIKLAND · 10 AÑOS DE ECONOMÍA CIRCULAR</small>
          <h2 id="hk-ce-title">Logística de Camiones y Economía Circular</h2>
        </div>
        <button type="button" class="hk-ce-close" id="hk-ce-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-ce-body" id="hk-ce-body"></div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });
    modal.querySelector('#hk-ce-close').addEventListener('click', () => this.closeModal());
    document.body.appendChild(modal);
    this._modal = modal;
    return modal;
  }

  openModal(tab = 'contracts') {
    const modal = this._ensureModal();
    if (!modal) return;
    modal.classList.remove('hidden');
    this.opened = true;
    this.renderModal(tab);
  }

  closeModal() {
    if (!this._modal) return;
    this._modal.classList.add('hidden');
    this.opened = false;
    this.onClose();
  }

  renderModal(tab = 'contracts') {
    if (!this._modal) return;
    const body = this._modal.querySelector('#hk-ce-body');
    const stats = this.computeTradeAndSocietyStats();
    const cal = stats.cal;
    const activeCar = this.getActiveVehicle();
    const curSpec = activeCar ? this.getVehicleCargoSpec(activeCar) : this.getBestUnlockedTruckSpec();

    const tabsHtml = `
      <div class="hk-ce-tabs">
        <button type="button" class="hk-ce-tab ${tab === 'contracts' ? 'active' : ''}" data-ce-tab="contracts">🚛 Contratos entre Comerciantes</button>
        <button type="button" class="hk-ce-tab ${tab === 'stats' ? 'active' : ''}" data-ce-tab="stats">📊 Estadística de Comercio y Sociedad</button>
        <button type="button" class="hk-ce-tab ${tab === 'report' ? 'active' : 'danger'}" data-ce-tab="report">🏛️ ${this.state.decadeEnded ? 'Informe del Decenio' : 'Claudicar ahora'}</button>
      </div>
    `;

    let content = '';
    if (tab === 'report') {
      const ended = this.state.decadeEnded;
      content = `
        ${!ended ? `
          <div class="hk-ce-banner" style="border-color:rgba(255,120,120,.55);background:rgba(255,95,95,.1);">
            <b>¿Deseas claudicar tu mandato del Decenio #${this.state.decadeNumber}?</b><br>
            Aún te quedan <b>${cal.remainingYears.toFixed(1)} años</b> (estás en el Año ${cal.yearNumber}/${TOTAL_GAME_YEARS} · ${cal.seasonName}).
            Si claudicas ahora, cerraremos el balance oficial de tu economía circular y sociedad — y podrás seguir explorando en modo libre o iniciar un nuevo Decenio cuando quieras.
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="hk-ce-btn red" id="hk-ce-confirm-abdicate">🏛️ Sí, claudicar y emitir informe oficial</button>
              <button type="button" class="hk-ce-btn ghost" data-ce-tab="contracts">Seguir construyendo mi economía</button>
            </div>
          </div>
        ` : `
          <div class="hk-ce-rank">
            <div style="font-size:2rem;">${stats.rank.badge}</div>
            <small style="font:800 .62rem monospace;color:#7dffae;letter-spacing:.15em;">
              ${this.state.endedReason === 'completed' ? 'DECENIO COMPLETADO (10/10 AÑOS)' : `MANDATO CLAUDICADO EN AÑO ${cal.yearNumber}/${TOTAL_GAME_YEARS}`} · DECENIO #${this.state.decadeNumber}
            </small>
            <h3>${esc(stats.rank.title)}</h3>
            <p>${esc(stats.rank.desc)}</p>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="hk-ce-btn" id="hk-ce-freeplay">▶ Seguir explorando en Modo Libre</button>
              <button type="button" class="hk-ce-btn gold" id="hk-ce-new-decade">🔄 Iniciar Nuevo Decenio (Año 1/10)</button>
            </div>
          </div>
        `}
        ${this._renderStatsBlocks(stats)}
      `;
    } else if (tab === 'stats') {
      content = `
        <div class="hk-ce-banner">
          <b>Pulso del Decenio #${this.state.decadeNumber}:</b> Año <b>${cal.yearNumber} de ${TOTAL_GAME_YEARS}</b> (${cal.seasonName}) · Restan <b>${cal.remainingYears.toFixed(1)} años</b> · Rango actual: <b>${stats.rank.badge} ${esc(stats.rank.title)}</b>
          ${this.state.bestRecordValue > 0 ? `<br>🏆 <b>Récord histórico de Valor Circular:</b> ${Math.round(this.state.bestRecordValue)} D` : ''}
          <div class="hk-ce-bar-wrap"><div class="hk-ce-bar-fill" style="width:${cal.progressPct.toFixed(1)}%"></div></div>
        </div>
        ${this._renderStatsBlocks(stats)}
      `;
    } else {
      // Pestaña de Contratos de Carga entre Comerciantes
      const active = this.state.activeContract;
      const activeGood = active ? (CIRCULAR_GOODS.find((g) => g.id === active.goodId) || CIRCULAR_GOODS[0]) : null;
      const activeShopsCount = Number(this.getActiveSoldBusinessesCount()) || 0;
      const freightUnlocked = this.isFreightUnlocked();
      const contracts = this.generateAvailableContracts(6);

      content = `
        <div class="hk-ce-banner">
          <b>Mandato de 10 Años · Año ${cal.yearNumber}/${TOTAL_GAME_YEARS} (${cal.seasonName})</b> — Lleva bienes y servicios en camión entre comercios activos.
          <b>Entre más largo el traslado, más dinero ganas</b>, pero siempre debes vigilar el <b>⏱️ tiempo límite</b> y el <b>⛽ combustible</b>.<br>
          <span style="color:#7dffae;">🚛 Vehículo de referencia: <b>${esc(curSpec.label)}</b> (${curSpec.tons} ton · Pago ×${curSpec.payMult} · Valor Circular ×${curSpec.circularMult})</span>
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="hk-ce-btn gold" id="hk-ce-open-ws">🔧 Ir al Taller (Pick Up / Tractor / Tráiler)</button>
            ${this.state.circularChainStreak > 0 ? `<span style="font:800 .68rem monospace;color:#7dffae;">♻️ Racha circular activa: ×${this.state.circularChainStreak}</span>` : ''}
          </div>
          <div class="hk-ce-bar-wrap"><div class="hk-ce-bar-fill" style="width:${cal.progressPct.toFixed(1)}%"></div></div>
        </div>

        ${!freightUnlocked ? `
          <div class="hk-ce-banner" style="border-color:rgba(176,92,255,.6);background:rgba(176,92,255,.11);">
            <b style="color:#e3beff;">🔒 Traslados en camión bloqueados · Comercios activos de casas vendidas: ${activeShopsCount}/${MIN_ACTIVE_BUSINESSES_FOR_FREIGHT}</b><br>
            Para activar la red de traslados en camión debes tener al menos <b>${MIN_ACTIVE_BUSINESSES_FOR_FREIGHT} comercios activos</b> abiertos en casas vendidas:<br>
            1) Rescata una mascota (te seguirá hasta la propiedad) → 2) Déjala en una casa (<b>🟢 Aura Verde</b>) → 3) Véndela a un dueño para que adopte a la mascota (<b>🟣 Aura Morada</b>) y elige su profesión (×2).
          </div>
        ` : ''}

        ${active ? `
          <div class="hk-ce-card chained" style="margin-bottom:14px;">
            <div class="hk-ce-meta">
              <span>${active.phase === 'pickup' ? '🟡 FASE 1/2 · RECOGER CARGA' : '🟢 FASE 2/2 · EN RUTA AL DESTINO'}</span>
              <span>${active.distance} m · ⏱️ ${Math.floor(Math.max(0, active.timeLeftSec || 0) / 60)}:${String(Math.floor(Math.max(0, active.timeLeftSec || 0)) % 60).padStart(2, '0')}</span>
            </div>
            <h4>${activeGood.icon} ${esc(activeGood.name)} (${esc(activeGood.kind)})</h4>
            <div class="hk-ce-route">
              <b>Origen:</b> ${esc(active.from.name)} (${esc(active.from.cityName)})<br>
              <b>Destino:</b> ${esc(active.to.name)} (${esc(active.to.cityName)})
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" class="hk-ce-btn" id="hk-ce-mark-active">📍 Marcar punto en mapa</button>
              <button type="button" class="hk-ce-btn red" id="hk-ce-cancel-active">Cancelar flete</button>
            </div>
          </div>
        ` : ''}

        <div class="hk-ce-grid">
          ${contracts.map((c, idx) => `
            <div class="hk-ce-card ${c.isChained ? 'chained' : ''}">
              <div class="hk-ce-meta">
                <span>${c.good.kind.toUpperCase()} · ${c.estTons} TON · ⏱️ ${Math.floor(c.timeLimitSec / 60)}:${String(c.timeLimitSec % 60).padStart(2, '0')}</span>
                <span>${c.isChained ? '♻️ CADENA +25%' : `📏 ${c.distance} m (${c.distTier})`}</span>
              </div>
              <h4>${c.good.icon} ${esc(c.good.name)}</h4>
              <p>${esc(c.good.desc)}</p>
              <div class="hk-ce-route">
                <b>Recoger:</b> ${esc(c.from.name)} <small>(${esc(c.from.cityName)})</small><br>
                <b>Entregar:</b> ${esc(c.to.name)} <small>(${esc(c.to.cityName)})</small>
              </div>
              <div class="hk-ce-meta" style="color:#7dffae;margin-top:2px;">
                <span>Pago est.: +${c.estPay} D</span>
                <span>Valor Circular: +${c.estCircular}</span>
              </div>
              <button type="button" class="hk-ce-btn" data-ce-accept="${idx}" ${(!freightUnlocked || active) ? 'disabled style="opacity:.5;cursor:not-allowed;"' : ''}>
                ${!freightUnlocked ? `🔒 Requiere ${MIN_ACTIVE_BUSINESSES_FOR_FREIGHT} comercios (${activeShopsCount}/${MIN_ACTIVE_BUSINESSES_FOR_FREIGHT})` : (active ? 'Termina tu flete activo' : '🚛 Aceptar traslado')}
              </button>
            </div>
          `).join('')}
        </div>
      `;
      this._lastGeneratedContracts = contracts;
    }

    body.innerHTML = tabsHtml + content;

    body.querySelectorAll('[data-ce-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.renderModal(btn.dataset.ceTab));
    });
    const wsBtn = body.querySelector('#hk-ce-open-ws');
    if (wsBtn) {
      wsBtn.addEventListener('click', () => {
        this.closeModal();
        this.onOpenWorkshop();
      });
    }
    body.querySelectorAll('[data-ce-accept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.ceAccept);
        const list = this._lastGeneratedContracts || [];
        if (list[idx] && this.acceptContract(list[idx])) {
          this.closeModal();
        }
      });
    });
    const markBtn = body.querySelector('#hk-ce-mark-active');
    if (markBtn && this.state.activeContract) {
      markBtn.addEventListener('click', () => {
        const c = this.state.activeContract;
        const tgt = c.phase === 'pickup' ? c.from : c.to;
        this.onNavigate(tgt.x, tgt.z, tgt.name);
        this.closeModal();
      });
    }
    const cancelBtn = body.querySelector('#hk-ce-cancel-active');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        this.cancelActiveContract();
        this.renderModal('contracts');
      });
    }
    const abdBtn = body.querySelector('#hk-ce-confirm-abdicate');
    if (abdBtn) {
      abdBtn.addEventListener('click', () => this.abdicateDecade('abdicated'));
    }
    const freeBtn = body.querySelector('#hk-ce-freeplay');
    if (freeBtn) {
      freeBtn.addEventListener('click', () => this.continueFreePlay());
    }
    const newBtn = body.querySelector('#hk-ce-new-decade');
    if (newBtn) {
      newBtn.addEventListener('click', () => this.startNewDecade());
    }
  }

  _renderStatsBlocks(s) {
    return `
      <h3 style="font-size:.76rem;color:#7dffae;letter-spacing:.1em;margin:6px 0 8px;">ECONOMÍA CIRCULAR Y COMERCIO</h3>
      <div class="hk-ce-kpis">
        <div class="hk-ce-kpi"><small>VALOR CIRCULAR (PIB)</small><b>${s.circularValue} D</b><span>Fletes + negocios + cadenas</span></div>
        <div class="hk-ce-kpi"><small>ÍNDICE DE CIRCULARIDAD</small><b>${s.circularityIndex}%</b><span>Racha máx. encadenada: ×${s.maxChainStreak}</span></div>
        <div class="hk-ce-kpi"><small>ENTREGAS Y TONELAJE</small><b>${s.deliveries} · ${s.totalTons}t</b><span>${s.goodsDelivered} bienes · ${s.servicesDelivered} servicios</span></div>
        <div class="hk-ce-kpi"><small>INGRESOS COMERCIALES</small><b>${s.totalFreightCoins + s.businessDividends} D</b><span>Fletes: ${s.totalFreightCoins} D · Negocios: ${s.businessDividends} D</span></div>
      </div>

      <h3 style="font-size:.76rem;color:#ffd166;letter-spacing:.1em;margin:10px 0 8px;">SOCIEDAD Y BIENESTAR DE HIKLAND</h3>
      <div class="hk-ce-kpis">
        <div class="hk-ce-kpi"><small>PROSPERIDAD SOCIAL</small><b style="color:#ffd166;">${s.socialProsperity}/100</b><span>Bienestar comunitario integral</span></div>
        <div class="hk-ce-kpi"><small>RED DE OFICIOS (12 PROF.)</small><b style="color:#5ee7ff;">${s.uniqueProfessions}/12</b><span>${s.businessesCount} locales · Era máx. ${['I', 'II', 'III', 'IV'][s.maxEra - 1] || 'I'}</span></div>
        <div class="hk-ce-kpi"><small>COHESIÓN Y VIVIENDA</small><b style="color:#ff9fd6;">${s.rescuedPets} 🐾 · ${s.soldHouses} 🏠</b><span>Mascotas rescatadas y casas activas</span></div>
        <div class="hk-ce-kpi"><small>COBERTURA Y FLOTA</small><b style="color:#b7e4c7;">${s.servedCities} cd. · ${s.unlockedVehicles}/12</b><span>${s.servedMerchants} comerciantes abastecidos</span></div>
      </div>

      <div class="hk-ce-banner" style="border-color:rgba(142,172,220,.28);background:rgba(255,255,255,.03);">
        <b>Desglose de entregas por flota del Taller:</b>
        Tráiler 10 llantas: <b>${s.byVehicle.truck || 0}</b> ·
        Tractor con Remolque: <b>${s.byVehicle.tractor || 0}</b> ·
        Pick Up 4×4: <b>${s.byVehicle.pickup || 0}</b> ·
        Vehículo Ligero: <b>${s.byVehicle.light || 0}</b>
      </div>
    `;
  }

  // ---------------- Loop por frame ----------------
  update(dt) {
    const safeDt = Math.min(0.08, Math.max(0.001, dt || 0.016));
    this._beaconClock += safeDt;
    this._hudClock += safeDt;

    // Animar baliza 3D
    if (this._beaconGroup.children.length) {
      const crate = this._beaconGroup.getObjectByName('beacon_crate');
      if (crate) {
        crate.rotation.y += safeDt * 1.8;
        crate.position.y = 4.5 + Math.sin(this._beaconClock * 3.0) * 0.55;
      }
    }

    // Revisar fin automático de los 10 años
    if (!this.state.decadeEnded) {
      const cal = this.getCalendarStatus();
      if (cal.expired) {
        this.abdicateDecade('completed');
        this.onToast('¡10 Años de Hikland completados!', 'Revisa tu Informe Oficial de Economía Circular y Sociedad.');
        return;
      }
    }

    // Revisar progreso de flete activo (tiempo límite, combustible, recogida y entrega)
    const c = this.state.activeContract;
    if (c) {
      if (!Number.isFinite(c.timeLeftSec)) {
        c.timeLeftSec = Number(c.timeLimitSec) || 120;
      }
      c.timeLeftSec = Math.max(0, c.timeLeftSec - safeDt);
      if (c.timeLeftSec <= 0) {
        this.state.activeContract = null;
        this.state.circularChainStreak = 0;
        this._detachCargoVisual();
        this._rebuildBeacon();
        this.save();
        this._refreshHud();
        this.onToast('⏱️ ¡Tiempo agotado!', 'El traslado no llegó a tiempo y el comerciante canceló el envío. Planea tu ruta y combustible.');
        return;
      }

      const p = this.getPlayerPos();
      const car = this.getActiveVehicle();
      const fuel = this.getVehicleFuelInfo(car);
      if (fuel.empty && !this._emptyFuelWarned) {
        this._emptyFuelWarned = true;
        this.onToast('⛽ ¡Te quedaste sin combustible!', 'Recarga en la gasolinera (G) o recoge un bidón de gasolina para continuar el flete.');
      } else if (fuel.low && !this._lowFuelWarned) {
        this._lowFuelWarned = true;
        this.onToast('⛽ Combustible bajo (' + fuel.pct + '%)', 'Cuida la gasolina de tu camión durante este traslado.');
      } else if (!fuel.low && !fuel.empty) {
        this._lowFuelWarned = false;
        this._emptyFuelWarned = false;
      }

      const target = c.phase === 'pickup' ? c.from : c.to;
      const dist = Math.hypot(target.x - p.x, target.z - p.z);

      if (c.phase === 'pickup' && dist <= 16.5) {
        const good = CIRCULAR_GOODS.find((g) => g.id === c.goodId) || CIRCULAR_GOODS[0];
        c.phase = 'dropoff';
        this.save();
        this._rebuildBeacon();
        if (car) this._attachCargoVisual(car, good);
        this.onNavigate(c.to.x, c.to.z, `Entregar: ${good.name}`);
        this.onToast(
          `¡Carga embarcada! · ${good.icon} ${good.name}`,
          `Llévala a ${c.to.name} (${c.to.cityName}) antes de que se agote el tiempo (${Math.ceil(c.timeLeftSec)} s).`
        );
        this._refreshHud();
      } else if (c.phase === 'dropoff' && dist <= 18.0) {
        this._completeActiveDelivery(car);
      }
    }

    if (this._hudClock >= 0.45) {
      this._hudClock = 0;
      this._refreshHud();
    }
  }

  _completeActiveDelivery(car) {
    const c = this.state.activeContract;
    if (!c) return;
    const good = CIRCULAR_GOODS.find((g) => g.id === c.goodId) || CIRCULAR_GOODS[0];
    const spec = this.getVehicleCargoSpec(car);
    const distMult = clamp(0.70 + (c.distance || 150) / 220, 0.75, 4.2);
    const chainMult = c.isChained ? 1.25 : 1.0;
    const timeRatio = c.timeLimitSec > 0 ? clamp((c.timeLeftSec || 0) / c.timeLimitSec, 0, 1) : 0;
    const punctualityMult = timeRatio >= 0.35 ? 1.2 : 1.0;

    const pay = Math.round(good.basePay * distMult * spec.payMult * chainMult * punctualityMult);
    const tons = Number(Math.min(spec.tons, good.baseTons * (spec.isHeavyTruck ? 1.25 : 0.75)).toFixed(1));
    const circularGain = Math.round((pay + good.circularBonus * 3) * spec.circularMult * chainMult);

    this.state.deliveriesCompleted += 1;
    if (good.kind === 'Servicio') this.state.servicesDelivered += 1;
    else this.state.goodsDelivered += 1;
    this.state.totalTons = Number(((this.state.totalTons || 0) + tons).toFixed(1));
    this.state.totalFreightCoins += pay;
    this.state.totalCircularValue += circularGain;
    this.state.circularChainStreak = c.isChained ? (this.state.circularChainStreak + 1) : 1;
    this.state.maxChainStreak = Math.max(this.state.maxChainStreak || 0, this.state.circularChainStreak);
    this.state.lastDeliveredNodeId = c.to.id;
    this.state.byVehicle[spec.id] = (this.state.byVehicle[spec.id] || 0) + 1;

    for (const id of [c.from.id, c.to.id]) {
      if (id && !this.state.servedMerchantIds.includes(id)) this.state.servedMerchantIds.push(id);
    }
    for (const city of [c.from.cityName, c.to.cityName]) {
      if (city && !this.state.servedCities.includes(city)) this.state.servedCities.push(city);
    }
    this.state.history.push({
      good: good.name,
      from: c.from.name,
      to: c.to.name,
      pay,
      tons,
      circularGain,
      vehicle: spec.label,
      at: Date.now()
    });
    if (this.state.history.length > 20) this.state.history.shift();

    this.state.activeContract = null;
    this._detachCargoVisual();
    this._rebuildBeacon();
    this.save();
    this._refreshHud();

    this.onAwardDraccoins(pay);
    this.onBoostDividends(Math.round(pay * 0.25));
    if (this.onFreightDelivered) this.onFreightDelivered(c, { pay, tons, circularGain });
    this.onToast(
      `♻️ ¡Entrega Circular Completada! +${pay} D`,
      `${good.icon} ${c.distance} m (${tons}t en ${spec.label}) · Valor Circular +${circularGain}${punctualityMult > 1 ? ' · ⚡ Bono puntualidad +20%' : ''}${c.isChained ? ' · ♻️ Cadena +25%' : ''}`
    );
  }

  dispose() {
    this._detachCargoVisual();
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
    if (this._hudEl && this._hudEl.parentNode) this._hudEl.parentNode.removeChild(this._hudEl);
    this._hudEl = null;
    if (this._beaconGroup) {
      this._beaconGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      if (this._beaconGroup.parent) this._beaconGroup.parent.remove(this._beaconGroup);
    }
  }
}
