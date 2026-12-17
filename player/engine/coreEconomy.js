// coreEconomy.js - Fase 1.1 (HIKLAND · Economía 1.1): Núcleo Económico Vertical Consolidado.
// Conecta Minero (minerals.js) -> Herrero (Forja) -> Mecánico (vehicleWorkshop.js)
// + Mercado Vivo con valoración unitaria simétrica (cero exploits) y fletes regionales reales.

const STORAGE_PREFIX = 'hikland_core_economy_v1_';

export const CORE_PROFESSIONS = {
  minero: {
    id: 'minero',
    icon: '⛏️',
    name: 'Minero Territorial',
    desc: 'Extrae minerales exclusivos por región. A Niv. 2+ tienes probabilidad de veta doble (+1 extra).'
  },
  herrero: {
    id: 'herrero',
    icon: '⚒️',
    name: 'Herrero de Forja',
    desc: 'Transforma minerales en lingotes y aleaciones. A Niv. 2+ activa forja en serie (+1 unidad consumiendo materiales y +50% XP).'
  },
  mecanico: {
    id: 'mecanico',
    icon: '🔧',
    name: 'Mecánico de Taller',
    desc: 'Ensambla piezas de vehículo. A Niv. 2+ reduce -10% a -20% el costo de ensamblaje y potencia el Kit de Eficiencia.'
  }
};

// Catálogo unificado: materias primas (Minero), forja (Herrero), componentes (Mecánico)
export const ECONOMY_ITEMS = {
  // --- Nivel 1: Materias Primas (idénticos a MINERAL_CATALOG de minerals.js) ---
  cuarzo_cristalino: {
    id: 'cuarzo_cristalino', tier: 1, role: 'minero', zoneKey: 'cascada', icon: '💎',
    name: 'Cuarzo Cristalino', origin: 'Zona Alta · Riscos de la Cascada',
    basePrice: 26, targetStock: 6, desc: 'Prisma translúcido ideal para templar placas y sensores ópticos.'
  },
  aguamarina: {
    id: 'aguamarina', tier: 1, role: 'minero', zoneKey: 'cascada', icon: '🔷',
    name: 'Agua-marina', origin: 'Zona Alta · Riscos de la Cascada',
    basePrice: 42, targetStock: 5, desc: 'Gema de bruma fría usada en núcleos térmicos y refrigeración.'
  },
  piedra_rocio: {
    id: 'piedra_rocio', tier: 1, role: 'minero', zoneKey: 'cascada', icon: '💧',
    name: 'Piedra de Rocío', origin: 'Zona Alta · Riscos de la Cascada',
    basePrice: 28, targetStock: 6, desc: 'Mineral perlado que estabiliza aleaciones metálicas en la forja.'
  },
  obsidiana_volcanica: {
    id: 'obsidiana_volcanica', tier: 1, role: 'minero', zoneKey: 'arido', icon: '🪨',
    name: 'Obsidiana Volcánica', origin: 'Cerros Áridos · Laderas de Roca Roja',
    basePrice: 34, targetStock: 6, desc: 'Vidrio volcánico ultrarresistente para placas de chasis y dunas.'
  },
  ambar_solar: {
    id: 'ambar_solar', tier: 1, role: 'minero', zoneKey: 'arido', icon: '🟠',
    name: 'Ámbar Solar', origin: 'Cerros Áridos · Laderas de Roca Roja',
    basePrice: 48, targetStock: 5, desc: 'Resina mineral energética clave para núcleos de potencia y carga.'
  },
  pirita_dorada: {
    id: 'pirita_dorada', tier: 1, role: 'minero', zoneKey: 'arido', icon: '✨',
    name: 'Pirita Dorada', origin: 'Cerros Áridos · Laderas de Roca Roja',
    basePrice: 30, targetStock: 6, desc: 'Sulfuro férrico base de los lingotes de ferropirita en la forja.'
  },
  amatista_bio: {
    id: 'amatista_bio', tier: 1, role: 'minero', zoneKey: 'grutas', icon: '🟣',
    name: 'Amatista Bioluminiscente', origin: 'Grutas Profundas y Cámaras Ocultas',
    basePrice: 68, targetStock: 4, desc: 'Cristal de gruta que resuena en aleaciones de alta precisión.'
  },
  geoda_hikland: {
    id: 'geoda_hikland', tier: 1, role: 'minero', zoneKey: 'grutas', icon: '🔮',
    name: 'Geoda de Hikland', origin: 'Grutas Profundas y Cámaras Ocultas',
    basePrice: 75, targetStock: 4, desc: 'Corazón mineral raro que multiplica la resistencia estructural.'
  },
  cristal_aureo: {
    id: 'cristal_aureo', tier: 1, role: 'minero', zoneKey: 'grutas', icon: '🌟',
    name: 'Cristal Áureo', origin: 'Cráter Oculto y Grutas Profundas',
    basePrice: 95, targetStock: 3, desc: 'Mineral más codiciado de las montañas; impulsa turbinas y aleaciones maestras.'
  },

  // --- Nivel 2: Productos de Forja (Herrero) ---
  lingote_ferropirita: {
    id: 'lingote_ferropirita', tier: 2, role: 'herrero', zoneKey: 'forja', icon: '🧱',
    name: 'Lingote de Ferropirita', origin: 'Forja del Herrero',
    basePrice: 72, targetStock: 5, desc: 'Metal fundido dúctil y resistente, columna vertebral de ejes y chasis.'
  },
  placa_obsidiana: {
    id: 'placa_obsidiana', tier: 2, role: 'herrero', zoneKey: 'forja', icon: '🛡️',
    name: 'Placa Templada de Obsidiana', origin: 'Forja del Herrero',
    basePrice: 78, targetStock: 5, desc: 'Lámina ligera y antiabrasiva para suspensiones de montaña y dunas.'
  },
  nucleo_solar: {
    id: 'nucleo_solar', tier: 2, role: 'herrero', zoneKey: 'forja', icon: '☀️',
    name: 'Núcleo Térmico de Ámbar', origin: 'Forja del Herrero',
    basePrice: 112, targetStock: 4, desc: 'Celda térmica estable para tractocamiones y motores de altura.'
  },
  aleacion_hikland: {
    id: 'aleacion_hikland', tier: 2, role: 'herrero', zoneKey: 'forja', icon: '💠',
    name: 'Aleación Resonante de Hikland', origin: 'Forja del Herrero',
    basePrice: 180, targetStock: 3, desc: 'Aleación aeronáutica ultraligera nacida de las grutas de Hikland.'
  },

  // --- Nivel 3: Componentes Especializados (Mecánico -> Taller de Vehículos) ---
  suspension_4x4: {
    id: 'suspension_4x4', tier: 3, role: 'mecanico', zoneKey: 'taller', icon: '🛞',
    name: 'Suspensión 4×4 de Dunas', origin: 'Banco del Mecánico',
    basePrice: 184, targetStock: 3, desc: 'Requerida para ensamblar Moto 4×4 de Dunas y Pick Up 4×4 en el Taller.'
  },
  eje_carga: {
    id: 'eje_carga', tier: 3, role: 'mecanico', zoneKey: 'taller', icon: '⚙️',
    name: 'Eje Reforzado de Carga Pesada', origin: 'Banco del Mecánico',
    basePrice: 285, targetStock: 3, desc: 'Requerido para ensamblar el Tráiler de Carretera y potenciar fletes.'
  },
  turbina_altura: {
    id: 'turbina_altura', tier: 3, role: 'mecanico', zoneKey: 'taller', icon: '✈️',
    name: 'Turbina Ligera de Altura', origin: 'Banco del Mecánico',
    basePrice: 350, targetStock: 2, desc: 'Requerida para ensamblar la Avioneta Ligera en el Taller Hikland.'
  },
  kit_eficiencia: {
    id: 'kit_eficiencia', tier: 3, role: 'mecanico', zoneKey: 'taller', icon: '🔋',
    name: 'Kit de Eficiencia y Turbo', origin: 'Banco del Mecánico',
    basePrice: 138, targetStock: 4, desc: 'Mejora instalable en el Taller: +12% velocidad y -25% consumo de combustible (mejora con Niv. Mecánico).'
  }
};

export const CRAFT_RECIPES = [
  // Herrero (Forja) — curva equilibrada (~6 forjas a Niv. 2)
  {
    id: 'forja_ferropirita',
    profession: 'herrero',
    outputId: 'lingote_ferropirita',
    outputQty: 1,
    inputs: [{ id: 'pirita_dorada', qty: 1 }, { id: 'piedra_rocio', qty: 1 }],
    altInputs: [{ id: 'pirita_dorada', qty: 2 }],
    xp: 16,
    note: 'Funde Pirita Dorada con Piedra de Rocío (o 2× Pirita Dorada).'
  },
  {
    id: 'forja_obsidiana',
    profession: 'herrero',
    outputId: 'placa_obsidiana',
    outputQty: 1,
    inputs: [{ id: 'obsidiana_volcanica', qty: 1 }, { id: 'cuarzo_cristalino', qty: 1 }],
    xp: 18,
    note: 'Templa Obsidiana Volcánica con Cuarzo Cristalino de la Cascada.'
  },
  {
    id: 'forja_nucleo_solar',
    profession: 'herrero',
    outputId: 'nucleo_solar',
    outputQty: 1,
    inputs: [{ id: 'ambar_solar', qty: 1 }, { id: 'aguamarina', qty: 1 }],
    xp: 22,
    note: 'Equilibra el calor del Ámbar Solar con Agua-marina de altura.'
  },
  {
    id: 'forja_aleacion_hikland',
    profession: 'herrero',
    outputId: 'aleacion_hikland',
    outputQty: 1,
    inputs: [{ id: 'geoda_hikland', qty: 1 }, { id: 'lingote_ferropirita', qty: 1 }],
    altInputs: [{ id: 'amatista_bio', qty: 1 }, { id: 'lingote_ferropirita', qty: 1 }],
    xp: 26,
    note: 'Funde una Geoda de Hikland (o Amatista) con Lingote de Ferropirita.'
  },

  // Mecánico (Banco de Taller) — curva equilibrada (~5-6 acciones a Niv. 2)
  {
    id: 'mec_suspension_4x4',
    profession: 'mecanico',
    outputId: 'suspension_4x4',
    outputQty: 1,
    inputs: [{ id: 'lingote_ferropirita', qty: 1 }, { id: 'placa_obsidiana', qty: 1 }],
    xp: 18,
    note: 'Desbloquea el ensamblaje de la Moto 4×4 de Dunas y Pick Up 4×4.'
  },
  {
    id: 'mec_eje_carga',
    profession: 'mecanico',
    outputId: 'eje_carga',
    outputQty: 1,
    inputs: [{ id: 'lingote_ferropirita', qty: 2 }, { id: 'nucleo_solar', qty: 1 }],
    xp: 22,
    note: 'Desbloquea el ensamblaje del Tráiler de Carretera para rutas largas.'
  },
  {
    id: 'mec_turbina_altura',
    profession: 'mecanico',
    outputId: 'turbina_altura',
    outputQty: 1,
    inputs: [{ id: 'nucleo_solar', qty: 1 }, { id: 'aleacion_hikland', qty: 1 }],
    altInputs: [{ id: 'cristal_aureo', qty: 1 }, { id: 'nucleo_solar', qty: 1 }],
    xp: 26,
    note: 'Desbloquea el ensamblaje de la Avioneta Ligera en el Taller.'
  },
  {
    id: 'mec_kit_eficiencia',
    profession: 'mecanico',
    outputId: 'kit_eficiencia',
    outputQty: 1,
    inputs: [{ id: 'placa_obsidiana', qty: 1 }, { id: 'cuarzo_cristalino', qty: 1 }],
    xp: 16,
    note: 'Mejora instalable en cualquier vehículo del Taller (-25% gasolina, +12% velocidad).'
  }
];

// Requisitos reales del Taller Hikland conectados a la cadena Minero -> Herrero -> Mecánico
export const VEHICLE_COMPONENT_REQUIREMENTS = {
  atv4x4:   { componentId: 'suspension_4x4', qty: 1, discountRatio: 0.40 },
  pickup:   { componentId: 'suspension_4x4', qty: 1, discountRatio: 0.40 },
  truck:    { componentId: 'eje_carga',      qty: 1, discountRatio: 0.40 },
  avioneta: { componentId: 'turbina_altura', qty: 1, discountRatio: 0.40 }
};

export const BUY_SPREAD_MULT = 1.20;
export const SELL_SPREAD_MULT = 0.85;
export const FREIGHT_MIN_DIST_FOR_EXCHANGE = 220;

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function defaultMarketStock() {
  const stock = {};
  for (const [id, item] of Object.entries(ECONOMY_ITEMS)) {
    stock[id] = item.targetStock;
  }
  return stock;
}

function defaultState() {
  return {
    version: 2,
    inventory: {},          // itemId -> qty
    provenance: {},         // itemId -> [últimos 4 lugares donde se extrajo/produjo]
    marketStock: defaultMarketStock(),
    professions: {
      minero: { xp: 0, level: 1, crafted: 0 },
      herrero: { xp: 0, level: 1, crafted: 0 },
      mecanico: { xp: 0, level: 1, crafted: 0 }
    },
    lastRebalanceDay: 0,
    tradesCount: 0,
    craftsCount: 0,
    freightLinkedCount: 0,
    recentLog: []
  };
}

// Clasifica la región de un nodo comercial para vincular fletes a recursos reales de esa geografía
function classifyRegionResources(node) {
  const txt = `${(node && node.cityName) || ''} ${(node && node.name) || ''}`.toLowerCase();
  const x = node && Number.isFinite(node.x) ? node.x : 0;
  const z = node && Number.isFinite(node.z) ? node.z : 0;
  if (/ensenarua|costa|puerto|muelle|playa|bahía|bahia/.test(txt) || x > 500) {
    return { region: 'Costa de Ensenarua', supply: 'aguamarina', demand: 'lingote_ferropirita' };
  }
  if (/arua|desierto|árido|arido|roca roja|duna|sur/.test(txt) || x < -350) {
    return { region: 'Cerros Áridos y Arua', supply: 'pirita_dorada', demand: 'cuarzo_cristalino' };
  }
  if (/principado|cascada|sierra|norte|nevado|cumbre/.test(txt) || z < -220) {
    return { region: 'Sierra y Principado', supply: 'cuarzo_cristalino', demand: 'obsidiana_volcanica' };
  }
  return { region: 'Valle Central · Unión', supply: 'piedra_rocio', demand: 'placa_obsidiana' };
}

let stylesInjected = false;
function injectCoreEconomyStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-core-econ-style';
  style.textContent = `
    .hk-eco-modal {
      position: fixed; inset: 0; z-index: 1910; display: flex; align-items: center; justify-content: center;
      padding: 14px; background: rgba(4, 10, 20, .88); backdrop-filter: blur(8px);
    }
    .hk-eco-modal.hidden { display: none; }
    .hk-eco-panel {
      width: min(1020px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(94, 231, 255, .44);
      background: linear-gradient(155deg, #101b2e, #070c18 68%, #101c2c);
      box-shadow: 0 30px 90px rgba(0,0,0,.82); color: #edf5ff; font-family: system-ui, sans-serif;
    }
    .hk-eco-head {
      display: flex; align-items: center; gap: 12px; padding: 14px 18px; flex-wrap: wrap;
      border-bottom: 1px solid rgba(94,231,255,.22);
      background: radial-gradient(circle at 10% 0%, rgba(255,209,102,.15), transparent 55%);
    }
    .hk-eco-head small { display: block; color: #7dffae; font: 800 .58rem monospace; letter-spacing: .16em; }
    .hk-eco-head h2 { margin: 2px 0 0; font-size: 1.12rem; color: #fff; }
    .hk-eco-coins {
      margin-left: auto; padding: 5px 12px; border-radius: 999px; font: 800 .72rem monospace;
      border: 1px solid rgba(255,209,102,.55); background: rgba(255,209,102,.14); color: #ffe7a1;
    }
    .hk-eco-close {
      width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,.22);
      background: rgba(255,255,255,.07); color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-eco-body { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 18px 20px; }
    .hk-eco-chain {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px;
    }
    @media (max-width: 720px) { .hk-eco-chain { grid-template-columns: 1fr; } }
    .hk-eco-prof {
      padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(142,172,220,.26);
      background: rgba(255,255,255,.04); font-size: .74rem;
    }
    .hk-eco-prof b { color: #ffd166; font-size: .82rem; }
    .hk-eco-bar { height: 5px; border-radius: 999px; background: rgba(255,255,255,.1); margin-top: 6px; overflow: hidden; }
    .hk-eco-bar i { display: block; height: 100%; background: linear-gradient(90deg, #5ee7ff, #7dffae); }
    .hk-eco-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .hk-eco-tab {
      padding: 7px 13px; border-radius: 999px; border: 1px solid rgba(142,172,220,.32);
      background: rgba(255,255,255,.05); color: #cfe2ff; font: 800 .66rem monospace; cursor: pointer;
    }
    .hk-eco-tab.active { border-color: #ffd166; background: rgba(255,209,102,.18); color: #fff; }
    .hk-eco-zones {
      display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; padding: 9px 11px;
      border-radius: 12px; border: 1px solid rgba(94,231,255,.24); background: rgba(94,231,255,.06);
      align-items: center; font-size: .72rem;
    }
    .hk-eco-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; }
    .hk-eco-card {
      padding: 12px; border-radius: 14px; border: 1px solid rgba(142,172,220,.24);
      background: rgba(255,255,255,.035); font-size: .75rem; display: flex; flex-direction: column; gap: 6px;
    }
    .hk-eco-card.ready { border-color: rgba(125,255,174,.55); background: rgba(125,255,174,.06); }
    .hk-eco-card-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .hk-eco-card h4 { margin: 0; font-size: .88rem; color: #fff; }
    .hk-eco-tag { padding: 2px 7px; border-radius: 999px; font: 800 .56rem monospace; }
    .hk-eco-tag.high { background: rgba(255,107,107,.2); color: #ffb3b3; border: 1px solid rgba(255,107,107,.45); }
    .hk-eco-tag.mid { background: rgba(94,231,255,.15); color: #b6f5ff; border: 1px solid rgba(94,231,255,.4); }
    .hk-eco-tag.low { background: rgba(125,255,174,.14); color: #b7ffd3; border: 1px solid rgba(125,255,174,.4); }
    .hk-eco-btns { display: flex; gap: 6px; flex-wrap: wrap; margin-top: auto; padding-top: 4px; }
    .hk-eco-btn {
      padding: 6px 10px; border-radius: 9px; border: 1px solid rgba(125,255,174,.5);
      background: rgba(125,255,174,.14); color: #e2ffee; font: 800 .64rem monospace; cursor: pointer;
    }
    .hk-eco-btn.sell { border-color: rgba(255,209,102,.55); background: rgba(255,209,102,.15); color: #ffebad; }
    .hk-eco-btn:disabled { opacity: .38; cursor: default; }
  `;
  document.head.appendChild(style);
}

export class CoreEconomySystem {
  constructor(options = {}) {
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.getDayIndex = options.getDayIndex || (() => 0);
    this.getDraccoins = options.getDraccoins || (() => 0);
    this.awardDraccoins = options.awardDraccoins || (() => {});
    this.spendDraccoins = options.spendDraccoins || (() => false);
    this.getMiningZones = options.getMiningZones || (() => []);
    this.onNavigateZone = options.onNavigateZone || null;
    this.onToast = options.onToast || (() => {});
    this.onCrafted = options.onCrafted || (() => {});
    this.onOpenWorkshop = options.onOpenWorkshop || null;
    this.onClose = options.onClose || (() => {});
    this.livingTerritory = options.livingTerritory || null;
    this.societyNetwork = options.societyNetwork || null;
    this.worldSync = options.worldSync || null;
    this.enterpriseMarket = options.enterpriseMarket || null;
    this.rng = options.rng || Math.random;

    this.state = this.load();
    this.opened = false;
    this._modal = null;
    this._tab = 'herrero';
    injectCoreEconomyStyles();
  }

  setLivingTerritory(lt) {
    this.livingTerritory = lt || null;
  }

  setSocietyNetwork(sn) {
    this.societyNetwork = sn || null;
  }

  setWorldSync(ws) {
    this.worldSync = ws || null;
  }

  setEnterpriseMarket(em) {
    this.enterpriseMarket = em || null;
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        const base = defaultState();
        return {
          ...base,
          ...raw,
          inventory: raw.inventory && typeof raw.inventory === 'object' ? raw.inventory : {},
          provenance: raw.provenance && typeof raw.provenance === 'object' ? raw.provenance : {},
          marketStock: { ...defaultMarketStock(), ...(raw.marketStock || {}) },
          professions: {
            minero: { ...base.professions.minero, ...(raw.professions && raw.professions.minero) },
            herrero: { ...base.professions.herrero, ...(raw.professions && raw.professions.herrero) },
            mecanico: { ...base.professions.mecanico, ...(raw.professions && raw.professions.mecanico) }
          },
          recentLog: Array.isArray(raw.recentLog) ? raw.recentLog.slice(-12) : []
        };
      }
    } catch (e) { /* noop */ }
    return defaultState();
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  // Higiene de persistencia: limpia el estado a valores predeterminados al cargar un .hik antiguo sin coreEconomy
  resetToDefault() {
    this.state = defaultState();
    this.save();
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      this.resetToDefault();
      return;
    }
    const base = defaultState();
    this.state = {
      ...base,
      ...snapshot,
      inventory: snapshot.inventory && typeof snapshot.inventory === 'object' ? { ...snapshot.inventory } : {},
      provenance: snapshot.provenance && typeof snapshot.provenance === 'object' ? JSON.parse(JSON.stringify(snapshot.provenance)) : {},
      marketStock: { ...defaultMarketStock(), ...(snapshot.marketStock || {}) },
      professions: {
        minero: { ...base.professions.minero, ...(snapshot.professions && snapshot.professions.minero) },
        herrero: { ...base.professions.herrero, ...(snapshot.professions && snapshot.professions.herrero) },
        mecanico: { ...base.professions.mecanico, ...(snapshot.professions && snapshot.professions.mecanico) }
      },
      recentLog: Array.isArray(snapshot.recentLog) ? snapshot.recentLog.slice(-12) : []
    };
    this.save();
  }

  _log(text) {
    this.state.recentLog.push({ text, day: Math.floor(Number(this.getDayIndex()) || 0), at: Date.now() });
    if (this.state.recentLog.length > 12) this.state.recentLog.shift();
  }

  // ---------------- Inventario real + Procedencia ----------------
  getQty(itemId) {
    return Math.max(0, Math.floor(Number(this.state.inventory[itemId]) || 0));
  }

  addItem(itemId, qty = 1, originLabel = '') {
    if (!ECONOMY_ITEMS[itemId] || qty <= 0) return 0;
    const add = Math.floor(qty);
    this.state.inventory[itemId] = this.getQty(itemId) + add;
    if (originLabel) {
      const list = Array.isArray(this.state.provenance[itemId]) ? this.state.provenance[itemId] : [];
      if (!list.includes(originLabel)) list.push(originLabel);
      this.state.provenance[itemId] = list.slice(-4);
    }
    this.save();
    return this.state.inventory[itemId];
  }

  consumeItem(itemId, qty = 1) {
    const need = Math.floor(qty);
    if (need <= 0) return true;
    const cur = this.getQty(itemId);
    if (cur < need) return false;
    this.state.inventory[itemId] = cur - need;
    if (this.state.inventory[itemId] <= 0) delete this.state.inventory[itemId];
    this.save();
    return true;
  }

  // ---------------- Maestría Profesional (Minero / Herrero / Mecánico) ----------------
  addProfessionXp(profId, amount) {
    const p = this.state.professions[profId];
    if (!p || amount <= 0) return { leveledUp: false, level: 1 };
    const specBonus = (this.societyNetwork && this.societyNetwork.state && this.societyNetwork.state.specialization === profId) ? 1.15 : 1.0;
    p.xp = (p.xp || 0) + Math.round(amount * specBonus);
    p.crafted = (p.crafted || 0) + 1;
    let leveledUp = false;
    while (p.xp >= p.level * 100 && p.level < 10) {
      p.xp -= p.level * 100;
      p.level += 1;
      leveledUp = true;
    }
    this.save();
    if (leveledUp && CORE_PROFESSIONS[profId]) {
      const meta = CORE_PROFESSIONS[profId];
      this.onToast(`${meta.icon} ¡${meta.name} Niv. ${p.level}!`, meta.desc);
    }
    return { leveledUp, level: p.level };
  }

  getProfessionLevel(profId) {
    return (this.state.professions[profId] && this.state.professions[profId].level) || 1;
  }

  // Bono real del Mecánico Niv. 2+: descuento adicional en ensamblaje del Taller (0% en Niv.1, 10% en Niv.2, hasta 20% en Niv.6+)
  getMechanicAssemblyBonusDiscount() {
    const lvl = this.getProfessionLevel('mecanico');
    if (lvl < 2) return 0;
    return Math.min(0.20, 0.10 + (lvl - 2) * 0.025);
  }

  // Bono real del Mecánico Niv. 2+ sobre el Kit de Eficiencia (velocidad y ahorro de gasolina adicionales)
  getMechanicEfficiencyBonuses() {
    const lvl = this.getProfessionLevel('mecanico');
    const extraLevels = Math.max(0, Math.min(4, lvl - 1));
    return {
      speedMult: 1.12 + extraLevels * 0.02,        // 1.12x hasta 1.20x
      burnMult: 0.75 - extraLevels * 0.03,         // 0.75x hasta 0.63x (-37% consumo)
      capacityMult: 1.25 + extraLevels * 0.05      // 1.25x hasta 1.45x
    };
  }

  // Conexión directa con minerals.js
  recordMineralExtraction(mineralResult) {
    if (!mineralResult || !mineralResult.id || !ECONOMY_ITEMS[mineralResult.id]) return null;
    const lvl = this.getProfessionLevel('minero');
    const doubleChance = lvl >= 2 ? Math.min(0.45, 0.15 + (lvl - 2) * 0.08) : 0;
    const bonus = this.rng() < doubleChance ? 1 : 0;
    const totalAdded = 1 + bonus;
    const origin = mineralResult.placeName || mineralResult.zone || ECONOMY_ITEMS[mineralResult.id].origin;
    const newQty = this.addItem(mineralResult.id, totalAdded, origin);
    const xpGain = mineralResult.rarity === 'Muy raro' ? 30 : (mineralResult.rarity === 'Raro' ? 22 : 15);
    this.addProfessionXp('minero', xpGain);
    this._log(`⛏️ Extraído ${totalAdded}× ${ECONOMY_ITEMS[mineralResult.id].name} (${origin})`);
    this.save();
    return {
      itemId: mineralResult.id,
      added: totalAdded,
      bonus,
      newQty,
      origin,
      readyRecipes: this.getReadyRecipesForItem(mineralResult.id)
    };
  }

  // UX: qué recetas están listas ahora mismo que involucran este ítem
  getReadyRecipesForItem(itemId) {
    return CRAFT_RECIPES.filter((r) => {
      const uses = r.inputs.some((i) => i.id === itemId) || (r.altInputs && r.altInputs.some((i) => i.id === itemId));
      return uses && this.canCraft(r.id);
    }).map((r) => ({ id: r.id, name: ECONOMY_ITEMS[r.outputId].name, profession: r.profession }));
  }

  // ---------------- Recetas: Herrero (Forja) y Mecánico (Banco) ----------------
  _pickCraftInputs(recipe) {
    if (!recipe) return null;
    const okPrimary = recipe.inputs.every((req) => this.getQty(req.id) >= req.qty);
    if (okPrimary) return recipe.inputs;
    if (recipe.altInputs && recipe.altInputs.every((req) => this.getQty(req.id) >= req.qty)) {
      return recipe.altInputs;
    }
    return null;
  }

  canCraft(recipeId) {
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    return !!(recipe && this._pickCraftInputs(recipe));
  }

  craft(recipeId) {
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, reason: 'Receta no encontrada.' };
    const chosen = this._pickCraftInputs(recipe);
    if (!chosen) return { ok: false, reason: 'Te faltan materiales en el inventario.' };

    for (const req of chosen) this.consumeItem(req.id, req.qty);
    let producedQty = recipe.outputQty || 1;
    let batchBonus = false;
    let xpEarned = recipe.xp || 18;

    // Bono del Herrero Niv. 2+: probabilidad de producción adicional EN SERIE,
    // consumiendo obligatoriamente los materiales correspondientes (cero producción gratuita).
    if (recipe.profession === 'herrero') {
      const smithLvl = this.getProfessionLevel('herrero');
      const batchChance = smithLvl >= 2 ? Math.min(0.45, 0.20 + (smithLvl - 2) * 0.06) : 0;
      if (batchChance > 0 && this.rng() < batchChance) {
        const extraInputs = this._pickCraftInputs(recipe);
        if (extraInputs) {
          for (const req of extraInputs) this.consumeItem(req.id, req.qty);
          producedQty += (recipe.outputQty || 1);
          batchBonus = true;
          xpEarned = Math.round(xpEarned * 1.5);
        }
      }
    }

    const outItem = ECONOMY_ITEMS[recipe.outputId];
    const originLabel = recipe.profession === 'herrero' ? 'Forja del Herrero' : 'Banco del Mecánico';
    const newQty = this.addItem(recipe.outputId, producedQty, originLabel);
    this.state.craftsCount = (this.state.craftsCount || 0) + producedQty;
    this.addProfessionXp(recipe.profession, xpEarned);
    this._log(`${recipe.profession === 'herrero' ? '⚒️ Forjaste' : '🔧 Ensamblaste'} ${producedQty}× ${outItem.name}${batchBonus ? ' (Forja en serie)' : ''}`);
    this.save();
    this.onToast(
      `${outItem.icon} ${outItem.name}${batchBonus ? ' (×2 Forja en serie)' : ''}`,
      `Fabricado con éxito (stock actual: ${newQty}).`
    );
    this.onCrafted({ recipe, item: outItem, qty: producedQty, batchBonus });
    return { ok: true, item: outItem, producedQty, batchBonus, newQty };
  }

  // ---------------- Mercado Vivo: Curva Unitaria Simétrica (Matemáticamente sin exploits) ----------------
  // Factor de escasez/excedente evaluado para un nivel de stock específico `stockLevel`.
  getMarketFactorAt(itemId, stockLevel) {
    const item = ECONOMY_ITEMS[itemId];
    if (!item) return 1;
    const stock = Math.max(0, Number.isFinite(stockLevel) ? stockLevel : item.targetStock);
    const target = Math.max(1, item.targetStock || 4);
    const ratio = (target - stock) / target;
    return Math.max(0.58, Math.min(1.65, 1 + ratio * 0.45));
  }

  getMarketFactor(itemId) {
    const item = ECONOMY_ITEMS[itemId];
    if (!item) return 1;
    const stock = Number.isFinite(this.state.marketStock[itemId]) ? this.state.marketStock[itemId] : item.targetStock;
    return this.getMarketFactorAt(itemId, stock);
  }

  getDemandState(itemId) {
    const f = this.getMarketFactor(itemId);
    if (f >= 1.18) return { code: 'high', label: '▲ Escasez (Alta demanda)' };
    if (f <= 0.85) return { code: 'low', label: '▼ Excedente (Oferta alta)' };
    return { code: 'mid', label: '● Equilibrio' };
  }

  // Precio unitario de COMPRA cuando el stock pasa de `stockBefore -> stockBefore - 1` (techo entero).
  getUnitBuyPriceAt(itemId, stockBefore) {
    const item = ECONOMY_ITEMS[itemId];
    if (!item) return 0;
    return Math.max(8, Math.ceil(item.basePrice * this.getMarketFactorAt(itemId, stockBefore) * BUY_SPREAD_MULT));
  }

  // Precio unitario de VENTA cuando el stock pasa de `stockBefore -> stockBefore + 1` (evaluado en el stock POSTERIOR, piso entero).
  // Invariante: para toda transición k <-> k-1, getUnitSellPriceAt(id, k-1) < getUnitBuyPriceAt(id, k) estrictamente!
  getUnitSellPriceAt(itemId, stockBefore) {
    const item = ECONOMY_ITEMS[itemId];
    if (!item) return 0;
    const stockAfter = Math.max(1, Math.floor(stockBefore) + 1);
    const sellPrice = Math.max(4, Math.floor(item.basePrice * this.getMarketFactorAt(itemId, stockAfter) * SELL_SPREAD_MULT));
    const buyPriceSameStep = this.getUnitBuyPriceAt(itemId, stockAfter);
    // Garantía dura contra cualquier caso borde de redondeo entero
    return Math.min(sellPrice, Math.max(1, buyPriceSameStep - 1));
  }

  getBuyPrice(itemId, qty = 1) {
    const item = ECONOMY_ITEMS[itemId];
    const n = Math.max(1, Math.floor(qty));
    if (!item) return 0;
    let st = Math.floor(Number(this.state.marketStock[itemId]) || 0);
    let total = 0;
    for (let i = 0; i < n; i++) {
      total += this.getUnitBuyPriceAt(itemId, Math.max(1, st));
      st = Math.max(0, st - 1);
    }
    return total;
  }

  getSellPrice(itemId, qty = 1) {
    const item = ECONOMY_ITEMS[itemId];
    const n = Math.max(1, Math.floor(qty));
    if (!item) return 0;
    let st = Math.floor(Number(this.state.marketStock[itemId]) || 0);
    let total = 0;
    for (let i = 0; i < n; i++) {
      total += this.getUnitSellPriceAt(itemId, st);
      st += 1;
    }
    return total;
  }

  marketBuy(itemId, qty = 1) {
    const item = ECONOMY_ITEMS[itemId];
    const n = Math.max(1, Math.floor(qty));
    if (!item) return { ok: false, reason: 'Artículo inválido.' };
    const avail = Math.floor(Number(this.state.marketStock[itemId]) || 0);
    if (avail < n) return { ok: false, reason: `Sin stock suficiente en mercado (disponible: ${avail}).` };
    const totalPrice = this.getBuyPrice(itemId, n);
    if (!this.spendDraccoins(totalPrice)) return { ok: false, reason: `Necesitas ${totalPrice} D para comprar ${n}× ${item.name}.` };
    this.state.marketStock[itemId] = Math.max(0, avail - n);
    this.addItem(itemId, n, 'Mercado Vivo de Hikland');
    this.state.tradesCount = (this.state.tradesCount || 0) + 1;
    this._log(`🛒 Compraste ${n}× ${item.name} por ${totalPrice} D`);
    this.save();
    return { ok: true, price: totalPrice, qty: n, item };
  }

  marketSell(itemId, qty = 1) {
    const item = ECONOMY_ITEMS[itemId];
    const n = Math.max(1, Math.floor(qty));
    if (!item) return { ok: false, reason: 'Artículo inválido.' };
    if (this.getQty(itemId) < n) return { ok: false, reason: `No tienes ${n}× ${item.name} en inventario.` };
    const totalEarn = this.getSellPrice(itemId, n);
    this.consumeItem(itemId, n);
    const curStock = Math.floor(Number(this.state.marketStock[itemId]) || 0);
    this.state.marketStock[itemId] = Math.min(item.targetStock * 3, curStock + n);
    this.awardDraccoins(totalEarn);
    this.state.tradesCount = (this.state.tradesCount || 0) + 1;
    this._log(`💰 Vendiste ${n}× ${item.name} por +${totalEarn} D`);
    this.save();
    return { ok: true, earn: totalEarn, qty: n, item };
  }

  // Conexión regional real con circularEconomy.js:
  // - Exige distancia mínima (>= 220 m) para evitar farmeo en rutas micro.
  // - Vincula recurso de intercambio a la región real de origen/destino.
  // - Mueve stock +/-1 con piso mínimo >= 1 para evitar desabasto artificial a 0.
  recordFreightDelivery(contract) {
    if (!contract) return null;
    const dist = Number(contract.distance) || 0;
    this.state.freightLinkedCount = (this.state.freightLinkedCount || 0) + 1;
    this.addProfessionXp('mecanico', dist >= FREIGHT_MIN_DIST_FOR_EXCHANGE ? 10 : 5);

    if (dist < FREIGHT_MIN_DIST_FOR_EXCHANGE) {
      this._log(`🚚 Flete local completado (${Math.round(dist)} m · sin intercambio regional)`);
      this.save();
      return { localOnly: true, distance: dist, rewardItem: null, demandItem: null };
    }

    const fromInfo = classifyRegionResources(contract.from || {});
    const toInfo = classifyRegionResources(contract.to || {});
    const demandId = toInfo.demand;
    const supplyId = fromInfo.supply;
    const rewardId = toInfo.supply;

    // Sube demanda en destino (-1 stock, nunca debajo de 1 para evitar desabasto artificial)
    const curDem = Number.isFinite(this.state.marketStock[demandId]) ? this.state.marketStock[demandId] : ECONOMY_ITEMS[demandId].targetStock;
    this.state.marketStock[demandId] = Math.max(1, curDem - 1);

    // Abastece en origen (+1 stock, sin saturar por encima de 2x target)
    const curSup = Number.isFinite(this.state.marketStock[supplyId]) ? this.state.marketStock[supplyId] : ECONOMY_ITEMS[supplyId].targetStock;
    this.state.marketStock[supplyId] = Math.min(ECONOMY_ITEMS[supplyId].targetStock * 2, curSup + 1);

    // Intercambio circular de 1 recurso propio de la región destino
    this.addItem(rewardId, 1, `Intercambio · ${toInfo.region}`);
    this._log(`🚚 Flete (${Math.round(dist)} m → ${toInfo.region}): +1× ${ECONOMY_ITEMS[rewardId].name} · ↑ demanda ${ECONOMY_ITEMS[demandId].name}`);
    this.save();
    return {
      localOnly: false,
      distance: dist,
      fromRegion: fromInfo.region,
      toRegion: toInfo.region,
      rewardItem: ECONOMY_ITEMS[rewardId],
      demandItem: ECONOMY_ITEMS[demandId],
      supplyItem: ECONOMY_ITEMS[supplyId]
    };
  }

  // Rebalanceo diario suave del mercado
  update() {
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    if (day > (this.state.lastRebalanceDay || 0)) {
      this.state.lastRebalanceDay = day;
      for (const [id, item] of Object.entries(ECONOMY_ITEMS)) {
        const cur = Number.isFinite(this.state.marketStock[id]) ? this.state.marketStock[id] : item.targetStock;
        if (cur < item.targetStock) this.state.marketStock[id] = cur + 1;
        else if (cur > item.targetStock + 1) this.state.marketStock[id] = cur - 1;
      }
      this.save();
    }
  }

  // Requisito de componente del Mecánico para vehículos especializados del Taller
  getVehicleRequirement(vehicleId) {
    const req = VEHICLE_COMPONENT_REQUIREMENTS[vehicleId];
    if (!req) return null;
    const item = ECONOMY_ITEMS[req.componentId];
    const have = this.getQty(req.componentId);
    const mechBonus = this.getMechanicAssemblyBonusDiscount();
    const totalDiscountRatio = Math.min(0.60, (req.discountRatio || 0) + mechBonus);
    return {
      ...req,
      item,
      have,
      satisfied: have >= req.qty,
      mechanicBonusDiscount: mechBonus,
      totalDiscountRatio
    };
  }

  consumeVehicleRequirement(vehicleId) {
    const req = VEHICLE_COMPONENT_REQUIREMENTS[vehicleId];
    if (!req) return true;
    const ok = this.consumeItem(req.componentId, req.qty);
    if (ok) {
      this.addProfessionXp('mecanico', 16);
      this._log(`🚗 Componente instalado para ensamblar ${vehicleId}`);
      this.save();
    }
    return ok;
  }

  // ---------------- Modal del Núcleo Económico (Tecla 7) ----------------
  _ensureModal() {
    if (this._modal || typeof document === 'undefined') return this._modal;
    const modal = document.createElement('div');
    modal.id = 'hikland-core-econ-modal';
    modal.className = 'hk-eco-modal hidden';
    modal.innerHTML = `<div class="hk-eco-panel">
      <div class="hk-eco-head">
        <div>
          <small>HIKLAND · ECONOMÍA 1.1 · NÚCLEO VERTICAL</small>
          <h2>Cadena Productiva: Minero → Herrero → Mecánico</h2>
        </div>
        <span class="hk-eco-coins" id="hk-eco-coins">0 D</span>
        <button type="button" class="hk-eco-close" id="hk-eco-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-eco-body" id="hk-eco-body"></div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });
    modal.querySelector('#hk-eco-close').addEventListener('click', () => this.closeModal());
    document.body.appendChild(modal);
    this._modal = modal;
    return modal;
  }

  openModal(tab = 'herrero') {
    const modal = this._ensureModal();
    if (!modal) return;
    this._tab = tab || 'herrero';
    this.opened = true;
    modal.classList.remove('hidden');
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
    const coins = Math.round(Number(this.getDraccoins()) || 0);
    const coinsEl = this._modal.querySelector('#hk-eco-coins');
    if (coinsEl) coinsEl.textContent = coins + ' D';

    const profCards = Object.values(CORE_PROFESSIONS).map((meta) => {
      const p = this.state.professions[meta.id] || { xp: 0, level: 1 };
      const need = p.level * 100;
      const pct = Math.min(100, Math.round((p.xp / need) * 100));
      return `<div class="hk-eco-prof">
        <div><b>${meta.icon} ${esc(meta.name)}</b> · Niv. ${p.level} <span style="opacity:.65;font-size:.66rem;">(${p.xp}/${need} XP)</span></div>
        <div style="color:#9eb6da;font-size:.68rem;margin-top:2px;">${esc(meta.desc)}</div>
        <div class="hk-eco-bar"><i style="width:${pct}%"></i></div>
      </div>`;
    }).join('');

    const tabs = `<div class="hk-eco-tabs">
      <button type="button" class="hk-eco-tab ${this._tab === 'minero' ? 'active' : ''}" data-eco-tab="minero">⛏️ Inventario y Zonas</button>
      <button type="button" class="hk-eco-tab ${this._tab === 'herrero' ? 'active' : ''}" data-eco-tab="herrero">⚒️ Forja del Herrero</button>
      <button type="button" class="hk-eco-tab ${this._tab === 'mecanico' ? 'active' : ''}" data-eco-tab="mecanico">🔧 Banco del Mecánico</button>
      <button type="button" class="hk-eco-tab ${this._tab === 'mercado' ? 'active' : ''}" data-eco-tab="mercado">📊 Mercado Vivo</button>
      ${this.livingTerritory ? `<button type="button" class="hk-eco-tab ${this._tab === 'territorios' ? 'active' : ''}" data-eco-tab="territorios">🗺️ Territorios Vivos</button>` : ''}
      ${this.societyNetwork ? `<button type="button" class="hk-eco-tab ${this._tab === 'sociedad' ? 'active' : ''}" data-eco-tab="sociedad">🏘️ Sociedad y Barrios</button>` : ''}
      ${this.enterpriseMarket ? `<button type="button" class="hk-eco-tab ${this._tab === 'delegacion' ? 'active' : ''}" data-eco-tab="delegacion">☕ Café y NPCs</button>` : ''}
      ${this.enterpriseMarket ? `<button type="button" class="hk-eco-tab ${this._tab === 'bolsa' ? 'active' : ''}" data-eco-tab="bolsa">📈 Bolsa de Valores</button>` : ''}
      ${this.worldSync ? `<button type="button" class="hk-eco-tab ${this._tab === 'mundo' ? 'active' : ''}" data-eco-tab="mundo">🌐 Mundo Compartido</button>` : ''}
      ${this.onOpenWorkshop ? '<button type="button" class="hk-eco-tab" id="hk-eco-go-workshop" style="margin-left:auto;border-color:#7dffae;color:#b7ffd3;">🚗 Ir al Taller Hikland</button>' : ''}
    </div>`;

    let content = '';
    if (this._tab === 'delegacion' && this.enterpriseMarket) {
      content = this.enterpriseMarket.renderDelegationTabHtml();
    } else if (this._tab === 'bolsa' && this.enterpriseMarket) {
      content = this.enterpriseMarket.renderStockMarketTabHtml();
    } else if (this._tab === 'mundo' && this.worldSync) {
      content = this.worldSync.renderWorldTabHtml();
    } else if (this._tab === 'sociedad' && this.societyNetwork) {
      content = this.societyNetwork.renderSocietyTabHtml();
    } else if (this._tab === 'territorios' && this.livingTerritory) {
      content = this.livingTerritory.renderTerritoryTabHtml();
    } else if (this._tab === 'minero') {
      const zones = this.getMiningZones ? this.getMiningZones() : [];
      const zonesBar = zones.length
        ? `<div class="hk-eco-zones">
            <b style="color:#5ee7ff;">📍 Zonas de extracción (pulsa F cerca de cristales):</b>
            ${zones.map((z, idx) => `<button type="button" class="hk-eco-btn" data-eco-zone="${idx}">📍 ${esc(z.label)}</button>`).join('')}
          </div>`
        : '';
      const items = Object.values(ECONOMY_ITEMS);
      content = `${zonesBar}<div class="hk-eco-grid">
        ${items.map((it) => {
          const qty = this.getQty(it.id);
          const prov = (this.state.provenance[it.id] || []).join(' · ') || it.origin;
          const dem = this.getDemandState(it.id);
          return `<div class="hk-eco-card ${qty > 0 ? 'ready' : ''}">
            <div class="hk-eco-card-top">
              <h4>${it.icon} ${esc(it.name)}</h4>
              <span class="hk-eco-tag ${dem.code}">x${qty}</span>
            </div>
            <div style="color:#ffd166;font-size:.66rem;">Procedencia: ${esc(prov)}</div>
            <div style="color:#bdd0ec;">${esc(it.desc)}</div>
            <div style="color:#8da6cb;font-size:.66rem;">Mercado: Compra ${this.getBuyPrice(it.id, 1)} D · Venta ${this.getSellPrice(it.id, 1)} D (${dem.label})</div>
          </div>`;
        }).join('')}
      </div>`;
    } else if (this._tab === 'herrero' || this._tab === 'mecanico') {
      const recipes = CRAFT_RECIPES.filter((r) => r.profession === this._tab);
      content = `<div class="hk-eco-grid">
        ${recipes.map((r) => {
          const out = ECONOMY_ITEMS[r.outputId];
          const ok = this.canCraft(r.id);
          const ingHtml = r.inputs.map((inp) => {
            const ii = ECONOMY_ITEMS[inp.id];
            const have = this.getQty(inp.id);
            const col = have >= inp.qty ? '#7dffae' : '#fca5a5';
            return `<span style="color:${col};">${ii.icon} ${esc(ii.name)}: ${have}/${inp.qty}</span>`;
          }).join(' + ');
          const altHtml = r.altInputs
            ? `<div style="color:#9eb6da;font-size:.66rem;">Alternativa: ${r.altInputs.map((inp) => `${ECONOMY_ITEMS[inp.id].name} ${this.getQty(inp.id)}/${inp.qty}`).join(' + ')}</div>`
            : '';
          return `<div class="hk-eco-card ${ok ? 'ready' : ''}">
            <div class="hk-eco-card-top">
              <h4>${out.icon} ${esc(out.name)}</h4>
              <span class="hk-eco-tag mid">Tienes: ${this.getQty(out.id)}</span>
            </div>
            <div style="color:#bdd0ec;">${esc(r.note)}</div>
            <div style="font-size:.72rem;">${ingHtml}</div>
            ${altHtml}
            <div class="hk-eco-btns">
              <button type="button" class="hk-eco-btn" data-eco-craft="${r.id}" ${ok ? '' : 'disabled'}>
                ${this._tab === 'herrero' ? '⚒️ Forjar' : '🔧 Ensamblar'} (+${r.xp} XP)
              </button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
    } else {
      const items = Object.values(ECONOMY_ITEMS);
      content = `<div class="hk-eco-grid">
        ${items.map((it) => {
          const qty = this.getQty(it.id);
          const mStock = Math.floor(Number(this.state.marketStock[it.id]) || 0);
          const buyP = this.getBuyPrice(it.id, 1);
          const sellP = this.getSellPrice(it.id, 1);
          const dem = this.getDemandState(it.id);
          return `<div class="hk-eco-card ${qty > 0 ? 'ready' : ''}">
            <div class="hk-eco-card-top">
              <h4>${it.icon} ${esc(it.name)}</h4>
              <span class="hk-eco-tag ${dem.code}">${dem.label}</span>
            </div>
            <div style="color:#9eb6da;font-size:.68rem;">Stock del mercado: <b>${mStock}</b> · En tu mochila: <b>${qty}</b></div>
            <div class="hk-eco-btns">
              <button type="button" class="hk-eco-btn" data-eco-buy="${it.id}" ${mStock <= 0 || coins < buyP ? 'disabled' : ''}>Comprar · ${buyP} D</button>
              <button type="button" class="hk-eco-btn sell" data-eco-sell="${it.id}" ${qty <= 0 ? 'disabled' : ''}>Vender · +${sellP} D</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
    }

    const body = this._modal.querySelector('#hk-eco-body');
    body.innerHTML = `<div class="hk-eco-chain">${profCards}</div>${tabs}${content}`;

    body.querySelectorAll('[data-eco-tab]').forEach((b) => {
      b.addEventListener('click', () => { this._tab = b.dataset.ecoTab; this.renderModal(); });
    });
    const goWs = body.querySelector('#hk-eco-go-workshop');
    if (goWs && this.onOpenWorkshop) {
      goWs.addEventListener('click', () => { this.closeModal(); this.onOpenWorkshop(); });
    }
    const zones = this.getMiningZones ? this.getMiningZones() : [];
    body.querySelectorAll('[data-eco-zone]').forEach((b) => {
      b.addEventListener('click', () => {
        const z = zones[Number(b.dataset.ecoZone)];
        if (z && this.onNavigateZone) {
          this.onNavigateZone(z.x, z.z, z.label);
          this.closeModal();
        }
      });
    });
    body.querySelectorAll('[data-eco-craft]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = this.craft(b.dataset.ecoCraft);
        if (!res.ok) this.onToast('Forja / Banco', res.reason);
        this.renderModal();
      });
    });
    body.querySelectorAll('[data-eco-buy]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = this.marketBuy(b.dataset.ecoBuy, 1);
        if (!res.ok) this.onToast('Mercado Vivo', res.reason);
        this.renderModal();
      });
    });
    body.querySelectorAll('[data-eco-sell]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = this.marketSell(b.dataset.ecoSell, 1);
        if (!res.ok) this.onToast('Mercado Vivo', res.reason);
        this.renderModal();
      });
    });
    if (this.livingTerritory) {
      body.querySelectorAll('[data-terr-nav]').forEach((b) => {
        b.addEventListener('click', () => {
          const t = this.livingTerritory.getTerritory(b.dataset.terrNav);
          if (t && this.onNavigateZone) {
            this.onNavigateZone(t.npcPos.x, t.npcPos.z, `${t.icon} ${t.npcName}`);
            this.closeModal();
          }
        });
      });
      body.querySelectorAll('[data-terr-deliver]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.livingTerritory.fulfillDailyOrder(b.dataset.terrDeliver, true);
          if (!res.ok) this.onToast('Territorio Vivo', res.reason);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-terr-secret]').forEach((b) => {
        b.addEventListener('click', () => {
          const t = this.livingTerritory.getTerritory(b.dataset.terrSecret);
          if (t && t.secretSpot && this.onNavigateZone) {
            this.onNavigateZone(t.secretSpot.x, t.secretSpot.z, `✨ ${t.secretSpot.name}`);
            this.closeModal();
          }
        });
      });
    }
    if (this.societyNetwork) {
      body.querySelectorAll('[data-soc-spec]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.societyNetwork.setSpecialization(b.dataset.socSpec);
          if (!res.ok) this.onToast('Gremio', res.reason);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-soc-supply]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.societyNetwork.supplyProperty(b.dataset.socSupply);
          if (!res.ok) this.onToast('Propiedades', res.reason);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-soc-claim]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.societyNetwork.claimPropertyProduction(b.dataset.socClaim);
          if (!res.ok) this.onToast('Propiedades', res.reason);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-soc-contrib]').forEach((b) => {
        b.addEventListener('click', () => {
          const [pid, iid] = String(b.dataset.socContrib || '').split('|');
          const res = this.societyNetwork.contributeToProject(pid, iid);
          if (!res.ok) this.onToast('Proyecto Comunitario', res.reason);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-soc-pact]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.societyNetwork.executeTradePact(b.dataset.socPact);
          if (!res.ok) this.onToast('Pacto Comercial', res.reason);
          this.renderModal();
        });
      });
    }
    if (this.enterpriseMarket && (this._tab === 'delegacion' || this._tab === 'bolsa')) {
      body.querySelectorAll('[data-ent-action]').forEach((b) => {
        b.addEventListener('click', () => {
          const act = b.dataset.entAction;
          let res = null;
          if (act === 'harvest') res = this.enterpriseMarket.harvestCoffeeManual();
          else if (act === 'roast') res = this.enterpriseMarket.roastCoffeeManual();
          else if (act === 'sell') res = this.enterpriseMarket.sellCoffeeManual();
          if (res && !res.ok) this.onToast('Cafetal Alba', res.error || 'No se pudo completar.');
          else if (act === 'harvest') this.onToast('🌱 Cosecha manual', '+2 Grano Verde recolectados.');
          else if (act === 'roast') this.onToast('🔥 Horno tostador', '2× Grano Verde → +1 Café Tostado.');
          else if (act === 'sell' && res) this.onToast('☕ Venta de café', `+${res.earned} D por tu lote de bebidas.`);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-ent-hire]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.enterpriseMarket.hireWorker(b.dataset.entHire);
          if (!res.ok) this.onToast('Contratación NPC', res.error || 'No se pudo contratar.');
          else this.onToast('🤝 Nuevo trabajador NPC', `${res.workerName} ya trabaja físicamente en tu Cafetal Alba (-${res.cost} D).`);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-ent-dismiss]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.enterpriseMarket.dismissWorker(b.dataset.entDismiss);
          if (res.ok) this.onToast('📋 Nómina ajustada', 'Redujiste 1 trabajador para equilibrar costos.');
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-stk-buy]').forEach((b) => {
        b.addEventListener('click', () => {
          const [ticker, qtyStr] = String(b.dataset.stkBuy || '').split('|');
          const res = this.enterpriseMarket.buyStock(ticker, Number(qtyStr) || 1);
          if (!res.ok) this.onToast('Bolsa de Hikland', res.error || 'Compra rechazada.');
          else this.onToast(`📈 Compra ${res.ticker}`, `Compraste ${res.qty}× ${res.ticker} a ${res.unitPrice} D (-${res.totalCost} D).`);
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-stk-sell]').forEach((b) => {
        b.addEventListener('click', () => {
          const [ticker, qtyStr] = String(b.dataset.stkSell || '').split('|');
          const res = this.enterpriseMarket.sellStock(ticker, Number(qtyStr) || 1);
          if (!res.ok) this.onToast('Bolsa de Hikland', res.error || 'Venta rechazada.');
          else this.onToast(`💵 Venta ${res.ticker}`, `Vendiste ${res.qty}× ${res.ticker} por +${res.totalProceeds} D.`);
          this.renderModal();
        });
      });
      const claimBtn = body.querySelector('[data-stk-claim]');
      if (claimBtn) {
        claimBtn.addEventListener('click', () => {
          const res = this.enterpriseMarket.claimDividends();
          if (!res.ok) this.onToast('Dividendos', res.error || 'Sin dividendos.');
          else this.onToast('💰 Dividendos cobrados', `+${res.amount} D acreditados por tus acciones.`);
          this.renderModal();
        });
      }
      const tickBtn = body.querySelector('[data-stk-tick]');
      if (tickBtn) {
        tickBtn.addEventListener('click', () => {
          const res = this.enterpriseMarket.tickMarketCycle();
          if (res && res.headline) this.onToast('📰 Bolsa de Hikland', res.headline);
          this.renderModal();
        });
      }
    }
    if (this.worldSync && this._tab === 'mundo') {
      const connBtn = body.querySelector('#hk-wsync-connect');
      if (connBtn) {
        connBtn.addEventListener('click', async () => {
          const nameIn = body.querySelector('#hk-wsync-name');
          const res = await this.worldSync.connect(nameIn ? nameIn.value : null);
          if (!res.ok) this.onToast('Mundo Compartido', res.error || 'Sin conexión al servidor.');
          else this.onToast('🌐 Mundo Compartido', 'Sincronizado con el servidor autoritativo.');
          this.renderModal();
        });
      }
      const pubBtn = body.querySelector('#hk-p2p-publish');
      if (pubBtn) {
        pubBtn.addEventListener('click', async () => {
          const itemEl = body.querySelector('#hk-p2p-item');
          const qtyEl = body.querySelector('#hk-p2p-qty');
          const priceEl = body.querySelector('#hk-p2p-price');
          const res = await this.worldSync.p2pList(itemEl ? itemEl.value : '', Number(qtyEl ? qtyEl.value : 1), Number(priceEl ? priceEl.value : 50));
          if (!res.ok) this.onToast('Mercado P2P', res.error || 'No se pudo publicar.');
          else this.onToast('📣 Oferta P2P publicada', 'Ítems protegidos en custodia (escrow) del servidor.');
          this.renderModal();
        });
      }
      body.querySelectorAll('[data-p2p-buy]').forEach((b) => {
        b.addEventListener('click', async () => {
          const res = await this.worldSync.p2pBuy(b.dataset.p2pBuy);
          if (!res.ok) this.onToast('Mercado P2P', res.error || 'Compra rechazada.');
          else this.onToast('🤝 Compra P2P completada', 'Intercambio ejecutado atómicamente por el servidor.');
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-p2p-cancel]').forEach((b) => {
        b.addEventListener('click', async () => {
          const res = await this.worldSync.p2pCancel(b.dataset.p2pCancel);
          if (!res.ok) this.onToast('Mercado P2P', res.error || 'No se pudo cancelar.');
          else this.onToast('↩ Oferta cancelada', 'Tus ítems regresaron del escrow a tu inventario.');
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-srv-buy]').forEach((b) => {
        b.addEventListener('click', async () => {
          const res = await this.worldSync.marketBuy(b.dataset.srvBuy, 1);
          if (!res.ok) this.onToast('Mercado Global', res.error || 'Compra rechazada.');
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-srv-sell]').forEach((b) => {
        b.addEventListener('click', async () => {
          const res = await this.worldSync.marketSell(b.dataset.srvSell, 1);
          if (!res.ok) this.onToast('Mercado Global', res.error || 'Venta rechazada.');
          this.renderModal();
        });
      });
      body.querySelectorAll('[data-srv-contrib]').forEach((b) => {
        b.addEventListener('click', async () => {
          const [pid, iid] = String(b.dataset.srvContrib || '').split('|');
          const res = await this.worldSync.contributeProject(pid, iid);
          if (!res.ok) this.onToast('Proyecto Global', res.error || 'Aporte rechazado.');
          else this.onToast('🧱 Aporte global registrado', 'Tu aporte quedó guardado en el servidor compartido.');
          this.renderModal();
        });
      });
    }
  }

  dispose() {
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
  }
}
