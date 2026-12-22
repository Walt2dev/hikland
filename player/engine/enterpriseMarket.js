// enterpriseMarket.js - Delegación de Tareas con NPCs (Cadena del Café) + Bolsa de Valores de Hikland.
// - Empiezas sembrando/cosechando granos, tostándolos en horno y vendiendo bebidas tú mismo.
// - Al prosperar, contratas NPCs (Recolectores, Tostadores, Baristas) que aparecen físicamente en 3D
//   en el Cafetal & Tostaduría y trabajan por ti, con nómina real para aprender a delegar y balancear cuellos de botella.
// - Bolsa de Valores con 5 empresas vivas de Hikland, ciclos de auge/corrección/crisis, noticias,
//   gráficos SVG, dividendos pasivos diarios y spread bid-ask anti-exploit verificado.

import * as THREE from 'three';
import { createDixarHumanoid } from './dixarHumanoid.js';

const STORAGE_PREFIX = 'hikland_enterprise_market_v1_';

export const WORKER_ROLES = {
  recolector: {
    id: 'recolector',
    icon: '🌱',
    title: 'Recolector de Café',
    stage: 1,
    maxCount: 3,
    hireCost: 95,
    hireScale: 1.45,
    wagePerDay: 9,
    cycleSec: 16,
    outputPerCycle: 2,
    names: ['Mateo del Surco', 'Rosa Cosechera', 'Julián Sierra'],
    desc: 'Siembra y recolecta 2× Grano Verde de los arbustos cada ciclo.'
  },
  tostador: {
    id: 'tostador',
    icon: '🔥',
    title: 'Maestro Tostador',
    stage: 2,
    maxCount: 3,
    hireCost: 135,
    hireScale: 1.5,
    wagePerDay: 12,
    cycleSec: 18,
    inputPerCycle: 2,
    outputPerCycle: 1,
    names: ['Don Aurelio', 'Clara Lumbre', 'Bruno Brasa'],
    desc: 'Lleva 2× Grano Verde al horno y produce 1× Café Tostado aromático.'
  },
  barista: {
    id: 'barista',
    icon: '☕',
    title: 'Barista y Vendedor',
    stage: 3,
    maxCount: 3,
    hireCost: 175,
    hireScale: 1.55,
    wagePerDay: 15,
    cycleSec: 20,
    inputPerCycle: 1,
    names: ['Sofía Espuma', 'Leo Barista', 'Valeria Vapor'],
    desc: 'Prepara bebidas con 1× Café Tostado y las vende al precio vivo de mercado.'
  }
};

export const STOCK_COMPANIES = [
  {
    ticker: 'ALBA',
    name: 'Tostaduría Alba & Cafetales',
    icon: '☕',
    sector: 'Café y Bebidas',
    basePrice: 48,
    volatility: 0.085,
    dividendYield: 0.036,
    desc: 'Tu cadena de café impulsa sus ventas y dividendos; sensible al clima de sierra.'
  },
  {
    ticker: 'FORJ',
    name: 'Forjas del Valle S.A.',
    icon: '⚒️',
    sector: 'Minería y Aleaciones',
    basePrice: 72,
    volatility: 0.075,
    dividendYield: 0.030,
    desc: 'Suministra lingotes y acero a los barrios; sólida en auge, lenta en correcciones.'
  },
  {
    ticker: 'RUTA',
    name: 'Fletes y Tráileres Beltrán',
    icon: '🚛',
    sector: 'Logística y Taller',
    basePrice: 64,
    volatility: 0.095,
    dividendYield: 0.032,
    desc: 'Conecta regiones por carretera y dunas; sufre cuando sube el combustible.'
  },
  {
    ticker: 'FARO',
    name: 'Naviera Costa de Ensenarua',
    icon: '⚓',
    sector: 'Comercio Marítimo',
    basePrice: 88,
    volatility: 0.115,
    dividendYield: 0.040,
    desc: 'Altos dividendos en temporada tranquila, pero fuerte caída ante tormentas o sobrecapacidad.'
  },
  {
    ticker: 'ASTR',
    name: 'Observatorio & Energía Solar',
    icon: '🔭',
    sector: 'Ciencia e Innovación',
    basePrice: 110,
    volatility: 0.145,
    dividendYield: 0.024,
    desc: 'Alta volatilidad: puede dispararse con descubrimientos o corregir bruscamente.'
  }
];

const REGIMES = {
  auge:       { label: 'Auge',       icon: '📈', color: '#7dffae', drift:  0.042, divMult: 1.25 },
  estable:    { label: 'Estable',    icon: '➖', color: '#9eeeff', drift:  0.005, divMult: 1.00 },
  correccion: { label: 'Retroceso',  icon: '📉', color: '#ffd166', drift: -0.036, divMult: 0.50 },
  crisis:     { label: 'Crisis',     icon: '🔻', color: '#ff8a8a', drift: -0.068, divMult: 0.00 }
};

const MARKET_NEWS = {
  auge: [
    '{name} rompe récord de demanda local.',
    'Nueva alianza vecinal impulsa las ganancias de {ticker}.',
    'Inversores confían en la expansión de {name}.'
  ],
  estable: [
    '{name} mantiene operaciones constantes esta jornada.',
    'Flujo equilibrado en {ticker} sin sobresaltos.'
  ],
  correccion: [
    'Suben costos operativos y presionan los márgenes de {name}.',
    'Toma de utilidades frena a {ticker} temporalmente.',
    'Menor afluencia en ruta reduce ventas de {name}.'
  ],
  crisis: [
    'Tormenta y retrasos golpean a {name}; suspende dividendo temporalmente.',
    'Crisis sectorial desploma a {ticker} — oportunidad riesgosa o señal de cautela.',
    'Sobrecapacidad provoca pérdidas trimestrales en {name}.'
  ]
};

export const MAX_SHARES_PER_STOCK = 100;
export const BROKER_HALF_SPREAD = 0.015; // 3% spread total -> sellPrice < buyPrice SIEMPRE (0 arbitraje)
const MARKET_TICK_SEC = 42;

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextRand(stateObj) {
  stateObj.rng = (Math.imul(stateObj.rng || 1337, 1664525) + 1013904223) >>> 0;
  return stateObj.rng / 4294967296;
}

function makeCafetalSignTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#1b120b';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f6b84c';
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#ffe09a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAFETAL & TOSTADURÍA ALBA', 256, 48);
  ctx.fillStyle = '#7dffae';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('COSECHA · HORNO · DELEGACIÓN NPC [E]', 256, 94);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function defaultState(seed = 'marcopolo') {
  const stocks = {};
  for (const co of STOCK_COMPANIES) {
    const p = co.basePrice;
    stocks[co.ticker] = {
      price: p,
      prevPrice: p,
      regime: 'estable',
      regimeLeft: 2,
      history: [p, p, p, p, p, p]
    };
  }
  return {
    version: 1,
    rng: hashStr('hikland_ent_' + seed) || 90210,
    coffee: {
      greenBeans: 2,        // Empiezas con 2 granos para probar el horno de inmediato
      roastedCoffee: 0,
      cupsSold: 0,
      lifetimeRevenue: 0,
      lifetimeWagesPaid: 0,
      manualHarvests: 0,
      manualRoasts: 0,
      workers: { recolector: 0, tostador: 0, barista: 0 },
      timers: { recolector: 0, tostador: 0, barista: 0 },
      lastWageDay: -1
    },
    stocks,
    portfolio: {},          // { [ticker]: { shares: 0, avgCost: 0 } }
    dividendsPending: 0,
    dividendsTotal: 0,
    lastDividendDay: -1,
    marketTickCount: 0,
    news: [
      'Bolsa de Hikland abierta: invierte con criterio, no todos los negocios suben siempre.',
      'Cafetal Alba listo: cosecha granos, tuéstalos al horno y contrata NPCs cuando crezcas.'
    ]
  };
}

export class EnterpriseMarketSystem {
  constructor(options = {}) {
    this.seed = options.seed || 'marcopolo';
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.getDraccoins = options.getDraccoins || (() => 0);
    this.awardDraccoins = options.awardDraccoins || (() => {});
    this.spendDraccoins = options.spendDraccoins || (() => false);
    this.getDayIndex = options.getDayIndex || (() => 0);
    this.getCoreEconomy = options.getCoreEconomy || (() => null);
    this.getSocietyNetwork = options.getSocietyNetwork || (() => null);
    this.onToast = options.onToast || (() => {});

    this.state = this.load();
    this._marketTimer = 0;

    // Estación física 3D del Cafetal + NPCs trabajadores Dixar3D
    this.group = new THREE.Group();
    this.group.name = 'hikland_cafetal_enterprise';
    this.workerGroup = new THREE.Group();
    this.workerGroup.name = 'hikland_hired_workers';
    this.group.add(this.workerGroup);
    this.stationPos = { x: -24, y: 0, z: 18 };
    this._workerActors = [];
    this._clock = 0;

    if (this.scene) {
      this.scene.add(this.group);
      this.placeCafetalNearSpawn(options.spawn || { x: 0, z: 0 });
      this._syncWorkerActors();
    }
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') return this._mergeLoaded(raw);
    } catch (e) { /* noop */ }
    return defaultState(this.seed);
  }

  _mergeLoaded(raw) {
    const def = defaultState(this.seed);
    const out = {
      ...def,
      rng: Number(raw.rng) || def.rng,
      dividendsPending: Math.max(0, Math.round(Number(raw.dividendsPending) || 0)),
      dividendsTotal: Math.max(0, Math.round(Number(raw.dividendsTotal) || 0)),
      lastDividendDay: Number.isFinite(raw.lastDividendDay) ? raw.lastDividendDay : -1,
      marketTickCount: Math.max(0, Math.round(Number(raw.marketTickCount) || 0)),
      news: Array.isArray(raw.news) && raw.news.length ? raw.news.slice(0, 8) : def.news
    };
    if (raw.coffee && typeof raw.coffee === 'object') {
      out.coffee = {
        ...def.coffee,
        ...raw.coffee,
        workers: {
          recolector: Math.max(0, Math.min(3, Math.round(Number(raw.coffee.workers?.recolector) || 0))),
          tostador: Math.max(0, Math.min(3, Math.round(Number(raw.coffee.workers?.tostador) || 0))),
          barista: Math.max(0, Math.min(3, Math.round(Number(raw.coffee.workers?.barista) || 0)))
        },
        timers: { ...def.coffee.timers, ...(raw.coffee.timers || {}) }
      };
    }
    for (const co of STOCK_COMPANIES) {
      const s = raw.stocks && raw.stocks[co.ticker];
      if (s && Number.isFinite(s.price)) {
        out.stocks[co.ticker] = {
          price: this._clampStockPrice(co, s.price),
          prevPrice: this._clampStockPrice(co, s.prevPrice || s.price),
          regime: REGIMES[s.regime] ? s.regime : 'estable',
          regimeLeft: Math.max(1, Math.round(Number(s.regimeLeft) || 1)),
          history: Array.isArray(s.history) && s.history.length ? s.history.slice(-18) : [s.price]
        };
      }
    }
    if (raw.portfolio && typeof raw.portfolio === 'object') {
      out.portfolio = {};
      for (const co of STOCK_COMPANIES) {
        const pos = raw.portfolio[co.ticker];
        if (pos && Number(pos.shares) > 0) {
          out.portfolio[co.ticker] = {
            shares: Math.max(0, Math.min(MAX_SHARES_PER_STOCK, Math.round(Number(pos.shares)))),
            avgCost: Math.max(1, Number(pos.avgCost) || co.basePrice)
          };
        }
      }
    }
    return out;
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  resetToDefault() {
    this.state = defaultState(this.seed);
    this.save();
    this._syncWorkerActors();
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      this.resetToDefault();
      return;
    }
    this.state = this._mergeLoaded(snapshot);
    this.save();
    this._syncWorkerActors();
  }

  _pushNews(msg) {
    if (!msg) return;
    this.state.news.unshift(msg);
    if (this.state.news.length > 8) this.state.news.length = 8;
  }

  // ---------------- Estación 3D del Cafetal y Trabajadores NPC ----------------
  placeCafetalNearSpawn(spawn = { x: 0, z: 0 }) {
    const x = (spawn.x || 0) - 22;
    const z = (spawn.z || 0) + 16;
    const y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
    this.stationPos = { x, y, z };
    this.group.position.set(x, y, z);

    // Base de piedra y terraza del cafetal
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.35, 8.5),
      new THREE.MeshLambertMaterial({ color: 0x6f6457 })
    );
    base.position.set(0, 0.175, 0);
    this.group.add(base);

    // 6 arbustos de café con cerezas rojas (lado izquierdo)
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x2f703b });
    const berryMat = new THREE.MeshLambertMaterial({ color: 0xc93535 });
    const potMat = new THREE.MeshLambertMaterial({ color: 0x7a4e2f });
    for (let i = 0; i < 6; i++) {
      const bx = -4.2 + (i % 3) * 1.35;
      const bz = -2.2 + Math.floor(i / 3) * 2.2;
      const planter = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.95), potMat);
      planter.position.set(bx, 0.56, bz);
      this.group.add(planter);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), leafMat);
      bush.position.set(bx, 1.12, bz);
      this.group.add(bush);
      for (let b = 0; b < 3; b++) {
        const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), berryMat);
        cherry.position.set(bx + Math.cos(b * 2.1) * 0.42, 1.15 + (b % 2) * 0.14, bz + Math.sin(b * 2.1) * 0.42);
        this.group.add(cherry);
      }
    }

    // Horno Tostador de ladrillo y cobre (centro)
    const ovenBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.85, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x8d4531 })
    );
    ovenBody.position.set(0.3, 1.25, -2.0);
    this.group.add(ovenBody);
    const ember = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xff8a2b })
    );
    ember.position.set(0.3, 1.05, -1.24);
    this.group.add(ember);
    const chimney = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 1.8, 8),
      new THREE.MeshLambertMaterial({ color: 0x3b3532 })
    );
    chimney.position.set(0.3, 2.95, -2.0);
    this.group.add(chimney);

    // Barra de Café y toldo cálido (lado derecho)
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.1, 1.15),
      new THREE.MeshLambertMaterial({ color: 0x6b4528 })
    );
    counter.position.set(3.4, 0.90, -1.2);
    this.group.add(counter);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.18, 2.4),
      new THREE.MeshLambertMaterial({ color: 0x9e3e2f })
    );
    roof.position.set(3.4, 3.15, -1.2);
    this.group.add(roof);
    for (const px of [2.0, 4.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.14), potMat);
      post.position.set(px, 1.75, -1.2);
      this.group.add(post);
    }

    // Letrero legible del Cafetal
    const signTex = makeCafetalSignTexture();
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.05),
      new THREE.MeshBasicMaterial({ map: signTex, color: 0xffffff, side: THREE.DoubleSide })
    );
    sign.position.set(0.6, 3.65, -2.0);
    this.group.add(sign);
  }

  _syncWorkerActors() {
    if (!this.scene) return;
    for (const a of this._workerActors) {
      if (a.api && a.api.group && a.api.group.parent) this.workerGroup.remove(a.api.group);
      if (a.api && a.api.dispose) a.api.dispose();
    }
    this._workerActors = [];

    const roles = ['recolector', 'tostador', 'barista'];
    for (const roleId of roles) {
      const count = this.state.coffee.workers[roleId] || 0;
      for (let i = 0; i < count; i++) {
        const api = createDixarHumanoid({
          isNpc: true,
          isPlayer: false,
          detail: 'npc',
          seed: `coffee_${roleId}_${i}_${this.seed}`,
          role: roleId === 'barista' ? 'merchant' : 'villager',
          category: 'city'
        });
        const lane = roleId === 'recolector'
          ? { ax: -3.2 + i * 0.7, az: -1.6 + i * 0.9, bx: -0.6, bz: -1.1 }
          : (roleId === 'tostador'
            ? { ax: -0.3 + i * 0.4, az: -0.9, bx: 1.9, bz: -0.8 + i * 0.5 }
            : { ax: 2.6 + i * 0.65, az: -0.2, bx: 3.9, bz: 0.7 + i * 0.4 });
        api.group.position.set(lane.ax, 0.35, lane.az);
        this.workerGroup.add(api.group);
        this._workerActors.push({ roleId, api, lane, phase: i * 1.9 });
      }
    }
  }

  isNearCafetal(px, pz, radius = 8.5) {
    if (!this.stationPos) return false;
    return Math.hypot(px - this.stationPos.x, pz - this.stationPos.z) <= radius;
  }

  // ---------------- Cadena del Café: Manual + Delegación NPC ----------------
  getCoffeeDrinkPrice() {
    const alba = this.state.stocks.ALBA;
    const ratio = alba ? (alba.price / 48) : 1;
    // Precio de taza/lote de café refleja el pulso real de ALBA en la bolsa (22 D a 56 D)
    return Math.max(22, Math.min(56, Math.round(32 * ratio)));
  }

  getNextHireCost(roleId) {
    const def = WORKER_ROLES[roleId];
    if (!def) return 9999;
    const count = this.state.coffee.workers[roleId] || 0;
    return Math.round(def.hireCost * Math.pow(def.hireScale, count));
  }

  getTotalDailyPayroll() {
    let sum = 0;
    const neg = this.state.coffee.negotiatedWages || {};
    for (const [id, def] of Object.entries(WORKER_ROLES)) {
      const count = this.state.coffee.workers[id] || 0;
      const customList = Array.isArray(neg[id]) ? neg[id] : [];
      for (let i = 0; i < count; i++) {
        const w = Number(customList[i]);
        sum += Number.isFinite(w) && w > 0 ? Math.round(w) : def.wagePerDay;
      }
    }
    return sum;
  }

  getTotalWorkersCount() {
    const w = this.state.coffee.workers;
    return (w.recolector || 0) + (w.tostador || 0) + (w.barista || 0);
  }

  // Acción manual 1: Sembrar y cosechar granos verdes
  harvestCoffeeManual() {
    this.state.coffee.greenBeans += 2;
    this.state.coffee.manualHarvests += 1;
    this.save();
    return { ok: true, added: 2, greenBeans: this.state.coffee.greenBeans };
  }

  // Acción manual 2: Tostar 2× Grano Verde -> 1× Café Tostado (siempre consume insumos)
  roastCoffeeManual() {
    if (this.state.coffee.greenBeans < 2) {
      return { ok: false, error: 'Necesitas 2× Grano Verde para tostar en el horno.' };
    }
    this.state.coffee.greenBeans -= 2;
    this.state.coffee.roastedCoffee += 1;
    this.state.coffee.manualRoasts += 1;
    this.save();
    return { ok: true, roastedCoffee: this.state.coffee.roastedCoffee };
  }

  // Acción manual 3: Vender 1× Café Tostado como bebidas al precio vivo
  sellCoffeeManual() {
    if (this.state.coffee.roastedCoffee < 1) {
      return { ok: false, error: 'Tuesta café primero en el horno antes de vender bebidas.' };
    }
    const earn = this.getCoffeeDrinkPrice();
    this.state.coffee.roastedCoffee -= 1;
    this.state.coffee.cupsSold += 1;
    this.state.coffee.lifetimeRevenue += earn;
    this.awardDraccoins(earn);
    this.save();
    return { ok: true, earned: earn, cupsSold: this.state.coffee.cupsSold };
  }

  hireWorker(roleId, opts = {}) {
    const def = WORKER_ROLES[roleId];
    if (!def) return { ok: false, error: 'Puesto desconocido.' };
    const current = this.state.coffee.workers[roleId] || 0;
    if (current >= def.maxCount) {
      return { ok: false, error: `Ya alcanzaste el máximo de ${def.maxCount} ${def.title}s.` };
    }
    const cost = opts.hireCost != null ? Math.max(0, Math.round(Number(opts.hireCost) || 0)) : this.getNextHireCost(roleId);
    if (cost > 0 && !this.spendDraccoins(cost)) {
      return { ok: false, error: `Necesitas ${cost} D para contratar a ${def.title}.` };
    }
    this.state.coffee.workers[roleId] = current + 1;
    const wage = opts.wagePerDay != null ? Math.max(3, Math.round(Number(opts.wagePerDay) || def.wagePerDay)) : def.wagePerDay;
    if (!this.state.coffee.negotiatedWages) this.state.coffee.negotiatedWages = {};
    if (!Array.isArray(this.state.coffee.negotiatedWages[roleId])) this.state.coffee.negotiatedWages[roleId] = [];
    this.state.coffee.negotiatedWages[roleId][current] = wage;
    const workerName = opts.customName || def.names[current] || def.title;
    this._pushNews(`🤝 Contrataste a ${workerName} (${def.title}) por ${wage} D/día en tu Cafetal Alba.`);
    this._syncWorkerActors();
    this.save();
    return { ok: true, roleId, workerName, cost, wagePerDay: wage, count: current + 1 };
  }

  dismissWorker(roleId) {
    const def = WORKER_ROLES[roleId];
    if (!def) return { ok: false, error: 'Puesto desconocido.' };
    const current = this.state.coffee.workers[roleId] || 0;
    if (current <= 0) return { ok: false, error: 'No tienes trabajadores en ese puesto.' };
    this.state.coffee.workers[roleId] = current - 1;
    if (this.state.coffee.negotiatedWages && Array.isArray(this.state.coffee.negotiatedWages[roleId])) {
      this.state.coffee.negotiatedWages[roleId].length = Math.max(0, current - 1);
    }
    this._pushNews(`📋 Redujiste 1 plaza de ${def.title} para ajustar tu nómina diaria.`);
    this._syncWorkerActors();
    this.save();
    return { ok: true, roleId, count: current - 1 };
  }

  // Avanza un ciclo de trabajadores delegados (usado en update() y en pruebas)
  stepWorkerProduction(dtSec) {
    const c = this.state.coffee;
    let soldByStaff = 0;
    let earnedByStaff = 0;

    // Etapa 1: Recolectores cosechan granos verdes
    if (c.workers.recolector > 0) {
      c.timers.recolector += dtSec * c.workers.recolector;
      while (c.timers.recolector >= WORKER_ROLES.recolector.cycleSec) {
        c.timers.recolector -= WORKER_ROLES.recolector.cycleSec;
        c.greenBeans = Math.min(80, c.greenBeans + WORKER_ROLES.recolector.outputPerCycle);
      }
    }

    // Etapa 2: Tostadores transforman 2× grano verde -> 1× café tostado
    if (c.workers.tostador > 0) {
      c.timers.tostador += dtSec * c.workers.tostador;
      while (c.timers.tostador >= WORKER_ROLES.tostador.cycleSec) {
        c.timers.tostador -= WORKER_ROLES.tostador.cycleSec;
        if (c.greenBeans >= WORKER_ROLES.tostador.inputPerCycle) {
          c.greenBeans -= WORKER_ROLES.tostador.inputPerCycle;
          c.roastedCoffee = Math.min(60, c.roastedCoffee + WORKER_ROLES.tostador.outputPerCycle);
        }
      }
    }

    // Etapa 3: Baristas venden café tostado y depositan ingresos
    if (c.workers.barista > 0) {
      c.timers.barista += dtSec * c.workers.barista;
      while (c.timers.barista >= WORKER_ROLES.barista.cycleSec) {
        c.timers.barista -= WORKER_ROLES.barista.cycleSec;
        if (c.roastedCoffee >= WORKER_ROLES.barista.inputPerCycle) {
          c.roastedCoffee -= WORKER_ROLES.barista.inputPerCycle;
          const earn = this.getCoffeeDrinkPrice();
          c.cupsSold += 1;
          c.lifetimeRevenue += earn;
          soldByStaff += 1;
          earnedByStaff += earn;
          this.awardDraccoins(earn);
        }
      }
    }

    if (soldByStaff > 0) this.save();
    return { soldByStaff, earnedByStaff };
  }

  // ---------------- Bolsa de Valores de Hikland (Anti-Exploit) ----------------
  _clampStockPrice(co, rawPrice) {
    const minP = Math.max(8, Math.round(co.basePrice * 0.35));
    const maxP = Math.round(co.basePrice * 2.8);
    return Math.max(minP, Math.min(maxP, Math.round(rawPrice)));
  }

  getStockBuyPrice(ticker) {
    const st = this.state.stocks[ticker];
    if (!st) return 0;
    return Math.max(2, Math.ceil(st.price * (1 + BROKER_HALF_SPREAD)));
  }

  getStockSellPrice(ticker) {
    const st = this.state.stocks[ticker];
    if (!st) return 0;
    const raw = Math.floor(st.price * (1 - BROKER_HALF_SPREAD));
    const buy = this.getStockBuyPrice(ticker);
    // Garantía matemática absoluta: vender NUNCA paga igual o más que comprar en el mismo instante
    return Math.max(1, Math.min(buy - 1, raw));
  }

  buyStock(ticker, qty = 1) {
    const co = STOCK_COMPANIES.find(x => x.ticker === ticker);
    if (!co) return { ok: false, error: 'Empresa no listada.' };
    const n = Math.max(1, Math.round(Number(qty) || 1));
    const pos = this.state.portfolio[ticker] || { shares: 0, avgCost: 0 };
    if (pos.shares + n > MAX_SHARES_PER_STOCK) {
      return { ok: false, error: `Límite máximo de ${MAX_SHARES_PER_STOCK} acciones en ${ticker}.` };
    }
    const unitPrice = this.getStockBuyPrice(ticker);
    const totalCost = unitPrice * n;
    if (!this.spendDraccoins(totalCost)) {
      return { ok: false, error: `Necesitas ${totalCost} D para comprar ${n}× ${ticker}.` };
    }
    const prevVal = pos.shares * pos.avgCost;
    const nextShares = pos.shares + n;
    this.state.portfolio[ticker] = {
      shares: nextShares,
      avgCost: Math.round(((prevVal + totalCost) / nextShares) * 100) / 100
    };
    this.save();
    return { ok: true, ticker, qty: n, unitPrice, totalCost, shares: nextShares };
  }

  sellStock(ticker, qty = 1) {
    const pos = this.state.portfolio[ticker];
    const n = Math.max(1, Math.round(Number(qty) || 1));
    if (!pos || pos.shares < n) {
      return { ok: false, error: `No tienes ${n} acciones de ${ticker} para vender.` };
    }
    const unitPrice = this.getStockSellPrice(ticker);
    const totalProceeds = unitPrice * n;
    pos.shares -= n;
    if (pos.shares <= 0) delete this.state.portfolio[ticker];
    this.awardDraccoins(totalProceeds);
    this.save();
    return { ok: true, ticker, qty: n, unitPrice, totalProceeds, sharesLeft: pos.shares || 0 };
  }

  getPortfolioMetrics() {
    let invested = 0;
    let currentValue = 0;
    let totalShares = 0;
    for (const co of STOCK_COMPANIES) {
      const pos = this.state.portfolio[co.ticker];
      if (!pos || pos.shares <= 0) continue;
      totalShares += pos.shares;
      invested += pos.shares * pos.avgCost;
      currentValue += pos.shares * this.getStockSellPrice(co.ticker);
    }
    const pnl = Math.round(currentValue - invested);
    const pnlPct = invested > 0 ? Math.round((pnl / invested) * 100) : 0;
    return {
      totalShares,
      invested: Math.round(invested),
      currentValue: Math.round(currentValue),
      pnl,
      pnlPct
    };
  }

  // Avanza un ciclo de la Bolsa (subidas, retrocesos, crisis realistas + noticias)
  tickMarketCycle() {
    this.state.marketTickCount += 1;
    const eco = this.getCoreEconomy ? this.getCoreEconomy() : null;
    const soc = this.getSocietyNetwork ? this.getSocietyNetwork() : null;
    const staffBonus = this.getTotalWorkersCount() >= 3 ? 0.015 : (this.state.coffee.cupsSold > 0 ? 0.006 : 0);
    const craftBonus = eco && eco.state && eco.state.craftsCount > 2 ? 0.008 : 0;
    const projectsBonus = soc && soc.getSummary && soc.getSummary().completedProjects > 0 ? 0.01 : 0;

    let headline = null;
    for (const co of STOCK_COMPANIES) {
      const st = this.state.stocks[co.ticker];
      st.prevPrice = st.price;

      // Transición de régimen (las empresas prosperan, corrigen o atraviesan crisis)
      st.regimeLeft = (st.regimeLeft || 1) - 1;
      if (st.regimeLeft <= 0) {
        const r = nextRand(this.state);
        if (r < 0.28) st.regime = 'auge';
        else if (r < 0.62) st.regime = 'estable';
        else if (r < 0.86) st.regime = 'correccion';
        else st.regime = 'crisis';
        st.regimeLeft = 2 + Math.floor(nextRand(this.state) * 3);

        const pool = MARKET_NEWS[st.regime] || MARKET_NEWS.estable;
        const tpl = pool[Math.floor(nextRand(this.state) * pool.length)];
        headline = tpl.replace('{name}', co.name).replace('{ticker}', co.ticker);
      }

      const reg = REGIMES[st.regime] || REGIMES.estable;
      // Reversión suave hacia valor base + ruido de volatilidad + impulso real del mundo
      const meanPull = ((co.basePrice - st.price) / co.basePrice) * 0.09;
      const worldPulse = co.ticker === 'ALBA'
        ? staffBonus
        : (co.ticker === 'FORJ' ? craftBonus : (co.ticker === 'FARO' ? projectsBonus : 0));
      const noise = (nextRand(this.state) * 2 - 1) * co.volatility;
      const deltaPct = Math.max(-0.18, Math.min(0.18, reg.drift + meanPull + worldPulse + noise));
      st.price = this._clampStockPrice(co, st.price * (1 + deltaPct));
      st.history.push(st.price);
      if (st.history.length > 18) st.history.shift();
    }

    if (headline) this._pushNews(headline);
    this.save();
    return { tick: this.state.marketTickCount, headline };
  }

  // Liquidación diaria: nómina de empleados + dividendos pasivos por acciones rentables
  processDailySettlement(dayIndex) {
    const day = Math.max(0, Math.round(Number(dayIndex) || 0));
    let wagesPaid = 0;
    let dividendEarned = 0;

    // 1) Nómina diaria de trabajadores contratados
    if (this.state.coffee.lastWageDay !== day && this.getTotalWorkersCount() > 0) {
      this.state.coffee.lastWageDay = day;
      const payroll = this.getTotalDailyPayroll();
      if (payroll > 0) {
        const coins = Math.floor(Number(this.getDraccoins()) || 0);
        const payable = Math.min(coins, payroll);
        if (payable > 0) {
          this.spendDraccoins(payable);
          wagesPaid = payable;
          this.state.coffee.lifetimeWagesPaid += payable;
        }
        if (payable < payroll) {
          this._pushNews(`⚠️ Nómina ajustada: pagaste ${payable}/${payroll} D. Revisa que tus Baristas vendan suficiente café.`);
        }
      }
    }

    // 2) Dividendos pasivos diarios de tus acciones (las empresas en crisis pagan 0 D)
    if (this.state.lastDividendDay !== day) {
      this.state.lastDividendDay = day;
      for (const co of STOCK_COMPANIES) {
        const pos = this.state.portfolio[co.ticker];
        if (!pos || pos.shares <= 0) continue;
        const st = this.state.stocks[co.ticker];
        const reg = REGIMES[st.regime] || REGIMES.estable;
        if (reg.divMult <= 0) continue;
        const div = Math.floor(pos.shares * st.price * co.dividendYield * reg.divMult);
        dividendEarned += Math.max(0, div);
      }
      if (dividendEarned > 0) {
        this.state.dividendsPending += dividendEarned;
        this._pushNews(`💰 Dividendos del Día ${day + 1}: +${dividendEarned} D listos para cobrar en la Bolsa.`);
        this.onToast('📈 Dividendos de Bolsa', `Tus inversiones generaron +${dividendEarned} D hoy. Córbralos en [7] → Bolsa.`);
      }
    }

    if (wagesPaid > 0 || dividendEarned > 0) this.save();
    return { wagesPaid, dividendEarned };
  }

  claimDividends() {
    const amount = Math.max(0, Math.round(this.state.dividendsPending || 0));
    if (amount <= 0) return { ok: false, error: 'Aún no tienes dividendos pendientes por cobrar.' };
    this.state.dividendsPending = 0;
    this.state.dividendsTotal += amount;
    this.awardDraccoins(amount);
    this.save();
    return { ok: true, amount };
  }

  update(dt) {
    const safeDt = Math.min(0.1, Math.max(0.001, dt || 0.016));
    this._clock += safeDt;

    // 1) Producción delegada de NPCs contratados
    if (this.getTotalWorkersCount() > 0) {
      this.stepWorkerProduction(safeDt);
    }

    // 2) Ciclo de Bolsa de Valores
    this._marketTimer += safeDt;
    if (this._marketTimer >= MARKET_TICK_SEC) {
      this._marketTimer = 0;
      this.tickMarketCycle();
    }

    // 3) Liquidación diaria (nómina + dividendos)
    const day = this.getDayIndex ? this.getDayIndex() : 0;
    if (day > 0 && (this.state.lastDividendDay !== day || (this.getTotalWorkersCount() > 0 && this.state.coffee.lastWageDay !== day))) {
      this.processDailySettlement(day);
    }

    // 4) Animación 3D de NPCs trabajadores caminando sus tareas en el Cafetal
    for (const actor of this._workerActors) {
      const t = (Math.sin(this._clock * 0.72 + actor.phase) + 1) * 0.5;
      const nx = actor.lane.ax + (actor.lane.bx - actor.lane.ax) * t;
      const nz = actor.lane.az + (actor.lane.bz - actor.lane.az) * t;
      const dx = nx - actor.api.group.position.x;
      const dz = nz - actor.api.group.position.z;
      actor.api.group.position.x = nx;
      actor.api.group.position.z = nz;
      const spd = Math.hypot(dx, dz) / safeDt;
      if (spd > 0.05) actor.api.group.rotation.y = Math.atan2(dx, dz);
      if (actor.api.update) actor.api.update(safeDt, { state: spd > 0.15 ? 'walk' : 'idle', speed: spd });
    }
  }

  // ---------------- Render HTML para pestañas dentro del Panel [7] ----------------
  _sparklineSvg(history = [], color = '#7dffae') {
    const pts = history.length >= 2 ? history : [1, 1];
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = Math.max(1, max - min);
    const w = 128;
    const h = 34;
    const coords = pts.map((v, i) => {
      const x = ((i / (pts.length - 1)) * (w - 4) + 2).toFixed(1);
      const y = (h - 3 - ((v - min) / span) * (h - 6)).toFixed(1);
      return `${x},${y}`;
    }).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;overflow:visible;">
      <polyline fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${coords}" />
    </svg>`;
  }

  renderDelegationTabHtml() {
    const c = this.state.coffee;
    const drinkPrice = this.getCoffeeDrinkPrice();
    const payroll = this.getTotalDailyPayroll();
    const coins = Math.floor(Number(this.getDraccoins()) || 0);

    // Diagnóstico inteligente de cuello de botella (enseña a delegar)
    let advice = 'Empieza cosechando granos verdes, tuéstalos al horno y vende tus primeras bebidas. Cuando tengas Draccoins, contrata un Recolector NPC para empezar a delegar.';
    if (c.workers.barista > 0 && c.workers.tostador === 0 && c.roastedCoffee === 0) {
      advice = '⚠️ Cuello de botella: tienes Barista contratado pero nadie tuesta café. Contrata un Maestro Tostador o tuesta manualmente para que no pierda turnos.';
    } else if (c.workers.tostador > 0 && c.workers.recolector === 0 && c.greenBeans < 2) {
      advice = '⚠️ Cuello de botella: el Tostador espera granos verdes. Contrata un Recolector de Café para automatizar la cosecha.';
    } else if (c.workers.recolector > 0 && c.workers.tostador > 0 && c.workers.barista > 0) {
      advice = '✨ ¡Cadena delegada funcionando! Tus NPCs trabajan físicamente en el Cafetal Alba. Vigila el precio del café en la Bolsa y reinvierte tus ganancias en acciones.';
    }

    const roleCards = Object.values(WORKER_ROLES).map((def) => {
      const count = c.workers[def.id] || 0;
      const nextCost = this.getNextHireCost(def.id);
      const canHire = count < def.maxCount && coins >= nextCost;
      return `<div class="hk-eco-card ${count > 0 ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>${def.icon} ${esc(def.title)}</h4>
          <span class="hk-eco-tag mid">${count}/${def.maxCount} activos</span>
        </div>
        <div style="color:#bdd0ec;">${esc(def.desc)}</div>
        <div style="color:#ffd166;font-size:.66rem;">Nómina: ${def.wagePerDay} D/día por trabajador · Próxima contratación: ${count >= def.maxCount ? 'Máximo' : nextCost + ' D'}</div>
        <div class="hk-eco-btns">
          <button type="button" class="hk-eco-btn" data-ent-hire="${def.id}" ${canHire ? '' : 'disabled'}>
            ${count >= def.maxCount ? 'Plantilla completa' : `🤝 Contratar · ${nextCost} D`}
          </button>
          ${count > 0 ? `<button type="button" class="hk-eco-btn sell" data-ent-dismiss="${def.id}">Ajustar (-1)</button>` : ''}
        </div>
      </div>`;
    }).join('');

    return `
      <div class="hk-eco-card ready" style="margin-bottom:10px;">
        <div class="hk-eco-card-top">
          <h4>☕ Cafetal &amp; Tostaduría Alba · De tus manos a delegar un equipo</h4>
          <span class="hk-eco-tag high">Venta actual: ${drinkPrice} D / lote</span>
        </div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.74rem;color:#dce8ff;margin:4px 0;">
          <span>🌱 Grano Verde: <b>${c.greenBeans}</b></span>
          <span>🔥 Café Tostado: <b>${c.roastedCoffee}</b></span>
          <span>☕ Lotes vendidos: <b>${c.cupsSold}</b></span>
          <span>💵 Ingresos históricos: <b>${c.lifetimeRevenue} D</b></span>
          <span>📋 Nómina diaria: <b>${payroll} D/día</b></span>
        </div>
        <div style="color:#ffe5a8;font-size:.7rem;margin:4px 0;">${esc(advice)}</div>
        <div class="hk-eco-btns">
          <button type="button" class="hk-eco-btn" data-ent-action="harvest">🌱 1. Cosechar (+2 Grano Verde)</button>
          <button type="button" class="hk-eco-btn" data-ent-action="roast" ${c.greenBeans >= 2 ? '' : 'disabled'}>🔥 2. Tostar en horno (2→1)</button>
          <button type="button" class="hk-eco-btn sell" data-ent-action="sell" ${c.roastedCoffee >= 1 ? '' : 'disabled'}>☕ 3. Vender bebida (+${drinkPrice} D)</button>
        </div>
      </div>
      <div class="hk-eco-grid">${roleCards}</div>
    `;
  }

  renderStockMarketTabHtml() {
    const coins = Math.floor(Number(this.getDraccoins()) || 0);
    const pm = this.getPortfolioMetrics();
    const pnlColor = pm.pnl >= 0 ? '#7dffae' : '#ff8a8a';
    const pnlSign = pm.pnl >= 0 ? '+' : '';

    const stockCards = STOCK_COMPANIES.map((co) => {
      const st = this.state.stocks[co.ticker];
      const reg = REGIMES[st.regime] || REGIMES.estable;
      const buyP = this.getStockBuyPrice(co.ticker);
      const sellP = this.getStockSellPrice(co.ticker);
      const chg = st.prevPrice > 0 ? Math.round(((st.price - st.prevPrice) / st.prevPrice) * 100) : 0;
      const chgColor = chg >= 0 ? '#7dffae' : '#ff8a8a';
      const pos = this.state.portfolio[co.ticker] || { shares: 0, avgCost: 0 };
      const posPnl = pos.shares > 0 ? Math.round((sellP - pos.avgCost) * pos.shares) : 0;

      return `<div class="hk-eco-card ${pos.shares > 0 ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>${co.icon} ${co.ticker} · ${esc(co.name)}</h4>
          <span class="hk-eco-tag" style="color:${reg.color};border-color:${reg.color};">${reg.icon} ${reg.label}</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 0;">
          <div>
            <div style="font-size:1.15rem;font-weight:800;color:#fff8ea;">${st.price} D <span style="font-size:.72rem;color:${chgColor};">${chg >= 0 ? '+' : ''}${chg}%</span></div>
            <div style="font-size:.64rem;color:#9eb6da;">${esc(co.sector)} · Dividendo: ${reg.divMult > 0 ? Math.round(co.dividendYield * reg.divMult * 1000) / 10 + '%/día' : '0% (en crisis)'}</div>
          </div>
          ${this._sparklineSvg(st.history, chgColor)}
        </div>
        <div style="color:#bdd0ec;font-size:.68rem;">${esc(co.desc)}</div>
        <div style="font-size:.68rem;color:#d6e4fb;margin-top:3px;">
          Tus acciones: <b>${pos.shares}</b>${pos.shares > 0 ? ` · Prom: ${Math.round(pos.avgCost)} D · P/G: <b style="color:${posPnl >= 0 ? '#7dffae' : '#ff8a8a'};">${posPnl >= 0 ? '+' : ''}${posPnl} D</b>` : ''}
        </div>
        <div class="hk-eco-btns">
          <button type="button" class="hk-eco-btn" data-stk-buy="${co.ticker}|1" ${coins >= buyP && pos.shares < MAX_SHARES_PER_STOCK ? '' : 'disabled'}>Comprar 1 · ${buyP} D</button>
          <button type="button" class="hk-eco-btn" data-stk-buy="${co.ticker}|5" ${coins >= buyP * 5 && pos.shares + 5 <= MAX_SHARES_PER_STOCK ? '' : 'disabled'}>×5</button>
          <button type="button" class="hk-eco-btn sell" data-stk-sell="${co.ticker}|1" ${pos.shares >= 1 ? '' : 'disabled'}>Vender 1 · +${sellP} D</button>
        </div>
      </div>`;
    }).join('');

    const newsHtml = (this.state.news || []).slice(0, 4).map(n =>
      `<div style="font-size:.68rem;color:#cbd9f0;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.06);">• ${esc(n)}</div>`
    ).join('');

    return `
      <div class="hk-eco-card ready" style="margin-bottom:10px;">
        <div class="hk-eco-card-top">
          <h4>📈 Bolsa de Valores de Hikland · Cartera e Ingresos Pasivos</h4>
          <button type="button" class="hk-eco-btn" data-stk-tick="1">⟳ Simular jornada de mercado</button>
        </div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.74rem;color:#dce8ff;margin:4px 0;">
          <span>💼 Acciones: <b>${pm.totalShares}</b></span>
          <span>📥 Invertido: <b>${pm.invested} D</b></span>
          <span>💎 Valor liquidación: <b>${pm.currentValue} D</b></span>
          <span>📊 Resultado: <b style="color:${pnlColor};">${pnlSign}${pm.pnl} D (${pnlSign}${pm.pnlPct}%)</b></span>
          <span>💰 Dividendos cobrados: <b>${this.state.dividendsTotal} D</b></span>
        </div>
        <div class="hk-eco-btns" style="margin-top:6px;">
          <button type="button" class="hk-eco-btn" data-stk-claim="1" ${this.state.dividendsPending > 0 ? '' : 'disabled'}>
            💰 Cobrar dividendos pendientes (+${this.state.dividendsPending} D)
          </button>
        </div>
        <div style="margin-top:8px;">${newsHtml}</div>
      </div>
      <div class="hk-eco-grid">${stockCards}</div>
    `;
  }

  dispose() {
    for (const a of this._workerActors) {
      if (a.api && a.api.dispose) a.api.dispose();
    }
    this._workerActors = [];
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
