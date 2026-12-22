// citizenMarket.js - Lore y sistema de compra de edificios por ciudadanos en Hikland.
// Cada edificio de G. De la Unión y de las pequeñas villas tiene escritura catastral,
// dirección de calle, precio y puede ser comprado por ciudadanos (de forma autónoma o
// con la mediación del viajero).

import * as THREE from 'three';

export const CITIZEN_PROPERTY_LORE = {
  title: 'La Carta de Propiedad Ciudadana de Hikland',
  subtitle: 'Crónica Urbana · Año 3000 · G. De la Unión y las Villas',
  summary: 'Tras trazar las avenidas de G. De la Unión y reorganizar las antiguas aldeas en pequeñas villas con calles y plazas, el Consejo de Hikland aprobó la Carta de Propiedad: cualquier ciudadano puede comprar edificios, talleres o viviendas para darles oficio, luz nocturna e historia propia.',
  chapters: [
    {
      title: '1. De la Dispersión a las Villas y Ciudades',
      text: 'Durante décadas las casas surgían aisladas junto a los caminos. Los arquitectos de los Golems de la Unión diseñaron una nueva red de manzanas y calles: una gran metrópoli costera alrededor de las Cuatro Torres y pequeñas villas ordenadas en cada región.'
    },
    {
      title: '2. Ciudadanos Propietarios',
      text: 'Músicos, botánicas, relojeros, cartógrafos y familias ahorran Draccoins para comprar su propio edificio. Cada compra transforma el barrio: enciende su emblema dorado y suma una nueva historia al Catastro vivo.'
    },
    {
      title: '3. Tu Papel como Mediador',
      text: 'Al acercarte a cualquier edificio en venta (tecla G) o abrir el Catastro Ciudadano (tecla U), puedes revisar las propuestas de los ciudadanos interesados y aprobar la escritura para recibir una comisión y ver crecer la ciudad.'
    }
  ]
};

const FIRST_NAMES = [
  'Valeria', 'Mateo', 'Sofía', 'Diego', 'Camila', 'Andrés', 'Lucía', 'Sebastián',
  'Elena', 'Tomás', 'Renata', 'Nicolás', 'Mariana', 'Gael', 'Clara', 'Emiliano',
  'Aitana', 'Bruno', 'Isabela', 'Julián', 'Nadia', 'Lorenzo', 'Paloma', 'Hugo',
  'Ximena', 'Rafael', 'Inés', 'León', 'Abril', 'Darío', 'Mireya', 'Saúl'
];

const LAST_NAMES = [
  'Vega', 'Solís', 'Montoya', 'Navarro', 'Ríos', 'Delgado', 'Castillo', 'Herrera',
  'Mendoza', 'Cordero', 'Salinas', 'Paredes', 'Alvarado', 'Cortés', 'Cisneros', 'Lara',
  'Ibáñez', 'Serrano', 'Quintero', 'Escobar', 'Bautista', 'Galindo', 'Roldán', 'Zúñiga'
];

const PROFESSIONS = [
  { role: 'Lutier Acústica', project: 'Taller de resonancia e instrumentos de cuerda', quote: 'Esta calle tiene una acústica perfecta al caer la tarde.' },
  { role: 'Botánico Urbano', project: 'Invernadero comunitario y banco de semillas', quote: 'Quiero llenar la azotea de especies nativas de Hikland.' },
  { role: 'Ingeniera Óptica', project: 'Laboratorio de lentes, prismas y fotografía nocturna', quote: 'Desde estas ventanas se aprecia el reflejo exacto de las estrellas.' },
  { role: 'Arquitecto de la Unión', project: 'Estudio de diseño urbano y maquetas de villas', quote: 'Aquí planearemos las futuras plazas de G. De la Unión.' },
  { role: 'Cafetera Artesanal', project: 'Cafetería de barrio y punto de lectura', quote: 'Todo barrio necesita un café cálido donde conversar sin prisa.' },
  { role: 'Cartógrafa', project: 'Archivo de mapas, rutas y bitácoras de viajeros', quote: 'La esquina es ideal para recibir a quienes llegan por la avenida.' },
  { role: 'Relojero Cronometrista', project: 'Taller de relojes solares y precisión mecánica', quote: 'Buscaba un edificio sólido donde el tiempo se mida con calma.' },
  { role: 'Pintora Muralista', project: 'Galería abierta y taller de pigmentos minerales', quote: 'Estas paredes merecen color y puertas abiertas para los vecinos.' },
  { role: 'Astrónomo Aficionado', project: 'Mirador vecinal y club de observación celeste', quote: 'La terraza superior será un pequeño observatorio para el distrito.' },
  { role: 'Comerciante de Especias', project: 'Almacén regional de frutos y tés de las villas', quote: 'Con calles conectadas podemos traer productos de cada región.' },
  { role: 'Escultor Costero', project: 'Patio de esculturas de piedra y madera reciclada', quote: 'La brisa y la luz de esta cuadra inspiran cualquier obra.' },
  { role: 'Bibliotecaria', project: 'Casa de lectura y archivo de crónicas ciudadanas', quote: 'Cada vecino tiene una historia que merece quedar escrita.' }
];

const CATEGORY_LABELS = {
  tower: 'Torre Urbana',
  civic: 'Edificio Cívico',
  shop: 'Local Comercial / Taller',
  house: 'Vivienda Residencial'
};

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function makeCitizenPersona(seedStr, lotPrice) {
  const rng = mulberry32(hashStr(seedStr));
  const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
  const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
  const prof = PROFESSIONS[Math.floor(rng() * PROFESSIONS.length)];
  const offerMult = 0.94 + rng() * 0.22;
  const offer = Math.max(80, Math.round((lotPrice * offerMult) / 5) * 5);
  return {
    id: 'cit_' + hashStr(seedStr).toString(36),
    name: `${first} ${last}`,
    profession: prof.role,
    project: prof.project,
    quote: prof.quote,
    offer
  };
}

let stylesInjected = false;
function injectMarketStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-citizen-market-style';
  style.textContent = `
    .hk-cm-modal {
      position: fixed; inset: 0; z-index: 1680;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      background: rgba(4, 9, 18, .82); backdrop-filter: blur(8px);
    }
    .hk-cm-modal.hidden { display: none; }
    .hk-cm-panel {
      width: min(980px, 100%); max-height: 90vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(255, 209, 102, .45);
      background: linear-gradient(160deg, #131b2c, #080d18 65%, #0f1626);
      box-shadow: 0 30px 90px rgba(0, 0, 0, .72); color: #eef3ff;
    }
    .hk-cm-head {
      display: flex; align-items: center; gap: 14px; padding: 16px 20px;
      border-bottom: 1px solid rgba(255, 209, 102, .2);
      background: radial-gradient(circle at 12% 0%, rgba(255, 209, 102, .16), transparent 55%);
    }
    .hk-cm-head small { display: block; color: #ffd166; font: 800 .58rem monospace; letter-spacing: .2em; }
    .hk-cm-head h2 { margin: 2px 0 0; font-size: 1.15rem; color: #fff; }
    .hk-cm-pill {
      margin-left: auto; padding: 6px 12px; border-radius: 999px;
      border: 1px solid rgba(255, 209, 102, .45); background: rgba(255, 209, 102, .12);
      color: #ffd166; font: 800 .66rem monospace;
    }
    .hk-cm-close {
      width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, .18); background: rgba(255, 255, 255, .06);
      color: #eef3ff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-cm-body { flex: 1; min-height: 0; overflow-y: auto; padding: 18px 20px 22px; }
    .hk-cm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
    .hk-cm-card {
      padding: 14px 15px; border-radius: 16px;
      border: 1px solid rgba(142, 172, 220, .22); background: rgba(255, 255, 255, .03);
      display: flex; flex-direction: column; gap: 8px;
    }
    .hk-cm-card.owned { border-color: rgba(255, 209, 102, .5); background: rgba(255, 209, 102, .06); }
    .hk-cm-card.available { border-color: rgba(94, 231, 255, .42); background: rgba(94, 231, 255, .04); }
    .hk-cm-card h4 { margin: 0; font-size: .95rem; color: #fff; }
    .hk-cm-card small { color: #9db2d4; font: 700 .62rem monospace; letter-spacing: .06em; }
    .hk-cm-card p { margin: 0; font-size: .78rem; color: #cad8ee; line-height: 1.45; }
    .hk-cm-bar { height: 7px; border-radius: 999px; background: rgba(255, 255, 255, .1); overflow: hidden; }
    .hk-cm-bar > span { display: block; height: 100%; background: linear-gradient(90deg, #ffd166, #7dffae); }
    .hk-cm-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 6px; }
    .hk-cm-btn {
      padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(142, 172, 220, .3);
      background: rgba(255, 255, 255, .06); color: #eef3ff; font: 800 .62rem monospace; cursor: pointer;
    }
    .hk-cm-btn:hover { border-color: #ffd166; color: #fff; }
    .hk-cm-btn.gold { border-color: rgba(255, 209, 102, .65); background: rgba(255, 209, 102, .16); color: #ffe399; }
    .hk-cm-btn.cyan { border-color: rgba(94, 231, 255, .6); background: rgba(94, 231, 255, .14); color: #9ef4ff; }
    .hk-cm-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .hk-cm-tab {
      padding: 7px 12px; border-radius: 999px; border: 1px solid rgba(142, 172, 220, .25);
      background: rgba(255, 255, 255, .04); color: #9db2d4; font: 800 .6rem monospace; cursor: pointer;
    }
    .hk-cm-tab.active { border-color: #ffd166; color: #ffe399; background: rgba(255, 209, 102, .14); }
    .hk-cm-buyers { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 12px; }
    .hk-cm-lore {
      padding: 14px 16px; border-radius: 14px; border: 1px solid rgba(255, 209, 102, .28);
      background: rgba(255, 209, 102, .05); margin-bottom: 14px; font-size: .78rem; color: #d6e1f4; line-height: 1.5;
    }
    .hk-cm-chronicle { display: flex; flex-direction: column; gap: 8px; }
    .hk-cm-entry {
      padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(142, 172, 220, .18);
      background: rgba(255, 255, 255, .025); font-size: .76rem; color: #c8d6ee;
    }
    .hk-cm-entry b { color: #ffd166; }
  `;
  document.head.appendChild(style);
}

function makeCrestTexture(kind) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = kind === 'owned' ? 'rgba(42, 30, 10, .88)' : 'rgba(10, 34, 48, .82)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = kind === 'owned' ? '#ffd166' : '#5ee7ff';
  ctx.stroke();

  // Icono de edificio/llave estilizado
  ctx.fillStyle = kind === 'owned' ? '#ffe399' : '#aef6ff';
  ctx.fillRect(42, 46, 44, 44);
  ctx.fillStyle = kind === 'owned' ? '#3a2608' : '#0a2230';
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillRect(49 + c * 18, 53 + r * 14, 10, 9);
    }
  }
  ctx.fillStyle = kind === 'owned' ? '#7dffae' : '#5ee7ff';
  ctx.beginPath();
  ctx.moveTo(64, 24);
  ctx.lineTo(94, 48);
  ctx.lineTo(34, 48);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class CitizenMarketSystem {
  constructor(options = {}) {
    this.plan = options.plan || null;
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = 'hikland_citizen_market_v1_' + this.seed;
    this.onSale = options.onSale || (() => {});
    this.onAutonomousSale = options.onAutonomousSale || (() => {});
    this.onNavigate = options.onNavigate || (() => {});
    this.onClose = options.onClose || (() => {});

    this.ownership = {}; // lotId -> { citizenName, profession, project, quote, price, boughtAt, mode: 'founder'|'brokered'|'autonomous' }
    this.chronicle = []; // [{ lotId, lotName, settlementName, citizenName, profession, price, at, mode }]
    this.totalBrokered = 0;
    this.totalCommission = 0;

    this._autoTimer = 38;
    this._visualTimer = 0;
    this._crestGroup = null;
    this._crestPool = [];
    this._mats = {};
    this._modal = null;
    this.opened = false;
    this._filterSettlement = 'all';
    this._filterStatus = 'all';

    this.load();
    this.seedInitialOwners();
    this.initVisuals();
  }

  get settlements() {
    return (this.plan && this.plan.settlements) ? this.plan.settlements : [];
  }

  get lots() {
    return (this.plan && this.plan.lots) ? this.plan.lots : [];
  }

  seedInitialOwners() {
    if (!this.lots.length) return;
    if (Object.keys(this.ownership).length > 0) return;

    // Aprox. 26% de los edificios inician ya comprados por ciudadanos fundadores
    for (const lot of this.lots) {
      const r = mulberry32(hashStr('founder:' + this.seed + ':' + lot.id))();
      const threshold = lot.settlementScale === 'city' ? 0.30 : 0.22;
      if (r < threshold) {
        const citizen = makeCitizenPersona('owner:' + lot.id, lot.price);
        this.ownership[lot.id] = {
          citizenName: citizen.name,
          profession: citizen.profession,
          project: citizen.project,
          quote: citizen.quote,
          price: citizen.offer,
          boughtAt: Date.now() - Math.floor(r * 86400000 * 14),
          mode: 'founder'
        };
      }
    }

    // Sembrar 4 entradas iniciales en la crónica catastral
    const ownedIds = Object.keys(this.ownership).slice(0, 5);
    for (const id of ownedIds) {
      const lot = this.getLot(id);
      const rec = this.ownership[id];
      if (!lot || !rec) continue;
      this.chronicle.push({
        lotId: lot.id,
        lotName: lot.name,
        address: lot.address,
        settlementName: lot.settlementShort,
        citizenName: rec.citizenName,
        profession: rec.profession,
        price: rec.price,
        at: rec.boughtAt,
        mode: 'founder'
      });
    }
    this.save();
  }

  load() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.ownership && typeof raw.ownership === 'object') this.ownership = { ...raw.ownership };
        if (Array.isArray(raw.chronicle)) this.chronicle = raw.chronicle.slice(0, 40);
        this.totalBrokered = Math.max(0, Math.round(Number(raw.totalBrokered) || 0));
        this.totalCommission = Math.max(0, Math.round(Number(raw.totalCommission) || 0));
      }
    } catch (e) { /* noop */ }
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.serialize()));
    } catch (e) { /* noop */ }
  }

  serialize() {
    return {
      ownership: this.ownership,
      chronicle: this.chronicle.slice(0, 40),
      totalBrokered: this.totalBrokered,
      totalCommission: this.totalCommission
    };
  }

  restore(data) {
    if (!data || typeof data !== 'object') return;
    if (data.ownership && typeof data.ownership === 'object') this.ownership = { ...data.ownership };
    if (Array.isArray(data.chronicle)) this.chronicle = data.chronicle.slice(0, 40);
    this.totalBrokered = Math.max(0, Math.round(Number(data.totalBrokered) || 0));
    this.totalCommission = Math.max(0, Math.round(Number(data.totalCommission) || 0));
    this.save();
  }

  getLot(lotId) {
    return (this.plan && this.plan.lotById) ? (this.plan.lotById.get(lotId) || null) : null;
  }

  getOwner(lotId) {
    return this.ownership[lotId] || null;
  }

  isOwned(lotId) {
    return !!this.ownership[lotId];
  }

  getNearestLot(x, z, maxDist = 14) {
    if (!this.plan || !this.plan.getNearestLot) return null;
    return this.plan.getNearestLot(x, z, maxDist);
  }

  getCandidatesForLot(lot) {
    if (!lot) return [];
    return [0, 1, 2].map((i) => makeCitizenPersona(`cand:${this.seed}:${lot.id}:${i}`, lot.price));
  }

  sellLotToCitizen(lotId, citizen, mode = 'brokered') {
    const lot = this.getLot(lotId);
    if (!lot || this.ownership[lotId]) return null;
    const buyer = citizen || makeCitizenPersona(`auto:${lotId}:${Date.now()}`, lot.price);
    const record = {
      citizenName: buyer.name,
      profession: buyer.profession,
      project: buyer.project,
      quote: buyer.quote,
      price: buyer.offer || lot.price,
      boughtAt: Date.now(),
      mode
    };
    this.ownership[lotId] = record;
    this.chronicle.unshift({
      lotId: lot.id,
      lotName: lot.name,
      address: lot.address,
      settlementName: lot.settlementShort,
      citizenName: record.citizenName,
      profession: record.profession,
      price: record.price,
      at: record.boughtAt,
      mode
    });
    if (this.chronicle.length > 40) this.chronicle.length = 40;

    let commission = 0;
    if (mode === 'brokered') {
      commission = Math.max(30, Math.round(record.price * 0.16));
      this.totalBrokered += 1;
      this.totalCommission += commission;
    }
    this.save();
    const result = { lot, record, commission, mode };
    if (mode === 'brokered') this.onSale(result);
    else if (mode === 'autonomous') this.onAutonomousSale(result);
    return result;
  }

  getSummary() {
    const totalLots = this.lots.length;
    let ownedLots = 0;
    const bySettlement = this.settlements.map((s) => {
      const sLots = this.lots.filter((l) => l.settlementId === s.id);
      let sOwned = 0;
      for (const l of sLots) if (this.ownership[l.id]) sOwned++;
      ownedLots += sOwned;
      return {
        ...s,
        totalLots: sLots.length,
        ownedLots: sOwned,
        availableLots: Math.max(0, sLots.length - sOwned),
        occupancyPct: sLots.length ? Math.round((sOwned / sLots.length) * 100) : 0
      };
    });
    return {
      totalLots,
      ownedLots,
      availableLots: Math.max(0, totalLots - ownedLots),
      occupancyPct: totalLots ? Math.round((ownedLots / totalLots) * 100) : 0,
      totalBrokered: this.totalBrokered,
      totalCommission: this.totalCommission,
      bySettlement,
      chronicle: this.chronicle.slice(0, 20)
    };
  }

  // Simulación viva: los ciudadanos van comprando edificios disponibles con el paso del tiempo
  tickAutonomousMarket(dt, playerPos) {
    if (!this.lots.length) return null;
    this._autoTimer -= dt;
    if (this._autoTimer > 0) return null;
    this._autoTimer = 55 + Math.random() * 35;

    const available = this.lots.filter((l) => !this.ownership[l.id]);
    if (!available.length) return null;

    // Ligera preferencia por el asentamiento donde se encuentra el jugador o G. De la Unión
    let pool = available;
    if (playerPos && this.plan && this.plan.getSettlementAt) {
      const current = this.plan.getSettlementAt(playerPos.x, playerPos.z, 80);
      if (current) {
        const localAvail = available.filter((l) => l.settlementId === current.id);
        if (localAvail.length && Math.random() < 0.65) pool = localAvail;
      }
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const buyer = makeCitizenPersona(`live:${chosen.id}:${this.chronicle.length}`, chosen.price);
    return this.sellLotToCitizen(chosen.id, buyer, 'autonomous');
  }

  // ---------- BALIZAS 3D LIGERAS SOBRE EDIFICIOS CERCANOS ----------
  initVisuals() {
    if (!this.scene || typeof document === 'undefined') return;
    this._crestGroup = new THREE.Group();
    this._crestGroup.name = 'citizen_property_crests';
    this.scene.add(this._crestGroup);

    for (const kind of ['owned', 'available']) {
      const map = makeCrestTexture(kind);
      if (map) {
        this._mats[kind] = new THREE.SpriteMaterial({
          map,
          transparent: true,
          opacity: kind === 'owned' ? 0.92 : 0.78,
          depthWrite: false,
          sizeAttenuation: true
        });
      }
    }

    const POOL = 24;
    for (let i = 0; i < POOL; i++) {
      const sp = new THREE.Sprite(this._mats.owned || new THREE.SpriteMaterial({ color: 0xffd166 }));
      sp.visible = false;
      sp.scale.set(1.8, 1.8, 1);
      sp.renderOrder = 10;
      this._crestGroup.add(sp);
      this._crestPool.push(sp);
    }
  }

  update(dt, playerPos) {
    if (playerPos) this.tickAutonomousMarket(dt, playerPos);
    if (!this._crestGroup || !playerPos || !this.plan) return;
    this._visualTimer -= dt;
    if (this._visualTimer > 0) return;
    this._visualTimer = 0.25;

    const R = 85;
    const nearby = this.plan.getLotsInBounds(playerPos.x - R, playerPos.x + R, playerPos.z - R, playerPos.z + R);
    const sorted = nearby
      .map((lot) => ({ lot, d: Math.hypot(lot.x - playerPos.x, lot.z - playerPos.z), owned: !!this.ownership[lot.id] }))
      .filter((item) => item.owned ? item.d < 82 : item.d < 44)
      .sort((a, b) => a.d - b.d)
      .slice(0, this._crestPool.length);

    const t = typeof performance !== 'undefined' ? performance.now() * 0.0025 : 0;
    for (let i = 0; i < this._crestPool.length; i++) {
      const sp = this._crestPool[i];
      const item = sorted[i];
      if (!item) {
        sp.visible = false;
        continue;
      }
      const lot = item.lot;
      const baseY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(lot.x, lot.z) : 3;
      const mat = item.owned ? this._mats.owned : this._mats.available;
      if (mat && sp.material !== mat) sp.material = mat;
      sp.visible = true;
      sp.position.set(lot.frontX || lot.x, baseY + 3.4 + Math.sin(t + lot.number) * 0.16, lot.frontZ || lot.z);
      const s = item.owned ? 1.55 : 1.35;
      sp.scale.set(s, s, 1);
    }
  }

  // ---------- INTERFAZ MODAL: ESCRITURA DE EDIFICIO Y CATASTRO CIUDADANO ----------
  ensureModal() {
    if (this._modal || typeof document === 'undefined') return;
    injectMarketStyles();
    const el = document.createElement('div');
    el.id = 'citizen-market-modal';
    el.className = 'hk-cm-modal hidden';
    el.innerHTML = `
      <div class="hk-cm-panel" role="dialog" aria-modal="true" aria-label="Catastro Ciudadano de Hikland">
        <header class="hk-cm-head">
          <div>
            <small data-cm-kicker>CATASTRO CIUDADANO DE HIKLAND</small>
            <h2 data-cm-title>Propiedades en Ciudades y Villas</h2>
          </div>
          <div class="hk-cm-pill" data-cm-pill>0 / 0</div>
          <button type="button" class="hk-cm-close" data-cm-close aria-label="Cerrar">×</button>
        </header>
        <div class="hk-cm-body" data-cm-body></div>
      </div>
    `;
    document.body.appendChild(el);
    this._modal = el;
    el.querySelector('[data-cm-close]').addEventListener('click', () => this.close());
    el.addEventListener('click', (e) => { if (e.target === el) this.close(); });
  }

  openLotInspector(lotId) {
    const lot = this.getLot(lotId);
    if (!lot) return false;
    this.ensureModal();
    this.opened = true;
    this._modal.classList.remove('hidden');
    if (document.exitPointerLock) document.exitPointerLock();
    this.renderLotInspector(lot);
    return true;
  }

  openDirectory(settlementId = 'all') {
    this.ensureModal();
    this._filterSettlement = settlementId || 'all';
    this.opened = true;
    this._modal.classList.remove('hidden');
    if (document.exitPointerLock) document.exitPointerLock();
    this.renderDirectory();
    return true;
  }

  close() {
    if (!this.opened) return;
    this.opened = false;
    if (this._modal) this._modal.classList.add('hidden');
    this.onClose();
  }

  renderLotInspector(lot) {
    if (!this._modal || !lot) return;
    const owner = this.getOwner(lot.id);
    const catLabel = CATEGORY_LABELS[lot.category] || 'Edificio';
    this._modal.querySelector('[data-cm-kicker]').textContent = `${lot.settlementName.toUpperCase()} · ${lot.district.toUpperCase()}`;
    this._modal.querySelector('[data-cm-title]').textContent = `${lot.name} (${lot.address})`;
    this._modal.querySelector('[data-cm-pill]').textContent = owner ? 'PROPIEDAD CIUDADANA ✓' : `EN VENTA · ${lot.price} D`;

    const body = this._modal.querySelector('[data-cm-body]');
    if (owner) {
      const modeText = owner.mode === 'brokered'
        ? 'Adquirido con tu mediación'
        : (owner.mode === 'autonomous' ? 'Compra ciudadana reciente' : 'Ciudadano fundador del distrito');
      body.innerHTML = `
        <div class="hk-cm-lore">
          <b style="color:#ffd166;">Propietario actual: ${esc(owner.citizenName)}</b> — ${esc(owner.profession)}<br>
          <b>Uso del edificio:</b> ${esc(owner.project)}<br>
          <em>“${esc(owner.quote)}”</em>
        </div>
        <div class="hk-cm-grid">
          <div class="hk-cm-card owned">
            <small>ESCRITURA CATASTRAL</small>
            <h4>${esc(lot.name)}</h4>
            <p><b>Dirección:</b> ${esc(lot.address)}<br>
               <b>Distrito:</b> ${esc(lot.district)} (${esc(lot.settlementName)})<br>
               <b>Tipología:</b> ${esc(catLabel)} · ${lot.w.toFixed(0)}×${lot.d.toFixed(0)} m · ${lot.h.toFixed(0)} m alto<br>
               <b>Valor escriturado:</b> ${owner.price} Draccoins<br>
               <b>Estado:</b> ${esc(modeText)}</p>
          </div>
          <div class="hk-cm-card">
            <small>LORE DEL DISTRITO</small>
            <h4>${esc(CITIZEN_PROPERTY_LORE.title)}</h4>
            <p>${esc(CITIZEN_PROPERTY_LORE.summary)}</p>
            <div class="hk-cm-actions">
              <button type="button" class="hk-cm-btn gold" data-open-dir>ABRIR CATASTRO COMPLETO</button>
              <button type="button" class="hk-cm-btn" data-mark-lot>MARCAR EN MAPA</button>
            </div>
          </div>
        </div>
      `;
    } else {
      const candidates = this.getCandidatesForLot(lot);
      const cards = candidates.map((c, idx) => {
        const comm = Math.max(30, Math.round(c.offer * 0.16));
        return `
          <div class="hk-cm-card available">
            <small>CIUDADANO INTERESADO #${idx + 1}</small>
            <h4>${esc(c.name)}</h4>
            <p><b style="color:#5ee7ff;">${esc(c.profession)}</b><br>
               <b>Proyecto:</b> ${esc(c.project)}<br>
               <em>“${esc(c.quote)}”</em></p>
            <p style="color:#ffd166;font:700 .74rem monospace;">Oferta: ${c.offer} D · Tu comisión: +${comm} D</p>
            <div class="hk-cm-actions">
              <button type="button" class="hk-cm-btn gold" data-sell-idx="${idx}">VENDER A ${esc(c.name.split(' ')[0].toUpperCase())}</button>
            </div>
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <div class="hk-cm-lore">
          <b style="color:#5ee7ff;">Edificio disponible para ciudadanos</b> · ${esc(catLabel)} en <b>${esc(lot.address)}</b> (${esc(lot.district)}).<br>
          Elige qué ciudadano comprará este edificio para habitarlo y dar vida a ${esc(lot.settlementName)}. Recibirás una comisión inmediata en Draccoins.
        </div>
        <div class="hk-cm-buyers">${cards}</div>
        <div class="hk-cm-actions" style="margin-top:14px;">
          <button type="button" class="hk-cm-btn cyan" data-open-dir>VER TODAS LAS CIUDADES Y VILLAS</button>
          <button type="button" class="hk-cm-btn" data-mark-lot>MARCAR EN MAPA</button>
        </div>
      `;

      body.querySelectorAll('[data-sell-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.sellIdx);
          const chosen = candidates[idx];
          if (!chosen) return;
          this.sellLotToCitizen(lot.id, chosen, 'brokered');
          this.renderLotInspector(lot);
        });
      });
    }

    const dirBtn = body.querySelector('[data-open-dir]');
    if (dirBtn) dirBtn.addEventListener('click', () => this.renderDirectory());
    const markBtn = body.querySelector('[data-mark-lot]');
    if (markBtn) markBtn.addEventListener('click', () => {
      this.onNavigate({ x: lot.frontX || lot.x, z: lot.frontZ || lot.z, name: lot.name });
      this.close();
    });
  }

  renderDirectory() {
    if (!this._modal) return;
    const summary = this.getSummary();
    this._modal.querySelector('[data-cm-kicker]').textContent = 'CARTA DE PROPIEDAD CIUDADANA · AÑO 3000';
    this._modal.querySelector('[data-cm-title]').textContent = 'Ciudades, Pequeñas Villas y Catastro Vivo';
    this._modal.querySelector('[data-cm-pill]').textContent = `${summary.ownedLots} / ${summary.totalLots} COMPRADOS (${summary.occupancyPct}%)`;

    const body = this._modal.querySelector('[data-cm-body]');
    body.innerHTML = this.renderEmbeddedHtml(this._filterSettlement, this._filterStatus);
    this.bindDirectoryEvents(body, true);
  }

  renderEmbeddedHtml(settlementFilter = 'all', statusFilter = 'all') {
    const summary = this.getSummary();
    const settlementCards = summary.bySettlement.map((s) => `
      <div class="hk-cm-card ${s.scale === 'city' ? 'owned' : ''}">
        <small style="color:${s.color};">${esc(s.scaleLabel.toUpperCase())}</small>
        <h4>${esc(s.name)}</h4>
        <p>${esc(s.lore)}</p>
        <div class="hk-cm-bar"><span style="width:${s.occupancyPct}%"></span></div>
        <small>${s.ownedLots} / ${s.totalLots} edificios de ciudadanos (${s.occupancyPct}%) · ${s.roadCount} vialidades</small>
        <div class="hk-cm-actions">
          <button type="button" class="hk-cm-btn gold" data-cm-filter="${esc(s.id)}">VER EDIFICIOS</button>
          <button type="button" class="hk-cm-btn cyan" data-cm-goto-settlement="${esc(s.id)}">MARCAR EN MAPA</button>
        </div>
      </div>
    `).join('');

    let filteredLots = this.lots;
    if (settlementFilter && settlementFilter !== 'all') {
      filteredLots = filteredLots.filter((l) => l.settlementId === settlementFilter);
    }
    if (statusFilter === 'owned') filteredLots = filteredLots.filter((l) => !!this.ownership[l.id]);
    else if (statusFilter === 'available') filteredLots = filteredLots.filter((l) => !this.ownership[l.id]);

    const visibleLots = filteredLots.slice(0, 24);
    const lotCards = visibleLots.map((l) => {
      const owner = this.ownership[l.id];
      return `
        <div class="hk-cm-card ${owner ? 'owned' : 'available'}">
          <small>${esc(l.settlementShort)} · ${esc(l.district)}</small>
          <h4>${esc(l.name)}</h4>
          <p>${esc(l.address)} · ${esc(CATEGORY_LABELS[l.category] || 'Edificio')}<br>
             ${owner
               ? `<b style="color:#ffd166;">Dueño: ${esc(owner.citizenName)}</b> (${esc(owner.profession)})`
               : `<b style="color:#5ee7ff;">Disponible para ciudadanos</b> · ${l.price} D`}</p>
          <div class="hk-cm-actions">
            <button type="button" class="hk-cm-btn ${owner ? '' : 'gold'}" data-cm-inspect="${esc(l.id)}">${owner ? 'VER ESCRITURA' : 'VENDER A CIUDADANO'}</button>
            <button type="button" class="hk-cm-btn" data-cm-mark-lot="${esc(l.id)}">MAPA</button>
          </div>
        </div>
      `;
    }).join('');

    const chronicleHtml = summary.chronicle.slice(0, 6).map((c) => `
      <div class="hk-cm-entry">
        <b>${esc(c.citizenName)}</b> (${esc(c.profession)}) compró <b>${esc(c.lotName)}</b> en ${esc(c.settlementName)} por ${c.price} D.
      </div>
    `).join('');

    const filterBtns = [
      `<button type="button" class="hk-cm-tab ${settlementFilter === 'all' ? 'active' : ''}" data-cm-filter="all">TODAS (${summary.totalLots})</button>`,
      ...summary.bySettlement.map((s) => `<button type="button" class="hk-cm-tab ${settlementFilter === s.id ? 'active' : ''}" data-cm-filter="${esc(s.id)}">${esc(s.shortName)} (${s.ownedLots}/${s.totalLots})</button>`)
    ].join('');

    return `
      <div class="hk-cm-lore">
        <b style="color:#ffd166;">${esc(CITIZEN_PROPERTY_LORE.title)}:</b> ${esc(CITIZEN_PROPERTY_LORE.summary)}
        <div style="margin-top:6px;color:#7dffae;font:700 .7rem monospace;">
          Ventas mediadas por ti: ${summary.totalBrokered} · Comisiones ganadas: ${summary.totalCommission} D · Edificios habitados: ${summary.ownedLots}/${summary.totalLots}
        </div>
      </div>
      <div class="hk-cm-grid" style="margin-bottom:16px;">${settlementCards}</div>
      <h3 style="color:#ffd166;font:.72rem monospace;letter-spacing:.16em;margin:10px 0 8px;">REGISTRO DE EDIFICIOS (${filteredLots.length} resultados · mostrando ${visibleLots.length})</h3>
      <div class="hk-cm-tabs">${filterBtns}</div>
      <div class="hk-cm-tabs">
        <button type="button" class="hk-cm-tab ${statusFilter === 'all' ? 'active' : ''}" data-cm-status="all">TODOS</button>
        <button type="button" class="hk-cm-tab ${statusFilter === 'available' ? 'active' : ''}" data-cm-status="available">EN VENTA PARA CIUDADANOS</button>
        <button type="button" class="hk-cm-tab ${statusFilter === 'owned' ? 'active' : ''}" data-cm-status="owned">YA COMPRADOS</button>
      </div>
      <div class="hk-cm-grid" style="margin-bottom:16px;">${lotCards || '<p style="color:#9db2d4;">No hay edificios en este filtro.</p>'}</div>
      <h3 style="color:#5ee7ff;font:.72rem monospace;letter-spacing:.16em;margin:10px 0 8px;">CRÓNICA CATASTRAL RECIENTE</h3>
      <div class="hk-cm-chronicle">${chronicleHtml || '<div class="hk-cm-entry">Aún no hay operaciones registradas.</div>'}</div>
    `;
  }

  bindDirectoryEvents(container, isOwnModal = false, onRerender = null) {
    if (!container) return;
    container.querySelectorAll('[data-cm-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._filterSettlement = btn.dataset.cmFilter;
        if (isOwnModal) this.renderDirectory();
        else if (onRerender) onRerender();
      });
    });
    container.querySelectorAll('[data-cm-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._filterStatus = btn.dataset.cmStatus;
        if (isOwnModal) this.renderDirectory();
        else if (onRerender) onRerender();
      });
    });
    container.querySelectorAll('[data-cm-inspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.openLotInspector(btn.dataset.cmInspect);
      });
    });
    container.querySelectorAll('[data-cm-mark-lot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lot = this.getLot(btn.dataset.cmMarkLot);
        if (!lot) return;
        this.onNavigate({ x: lot.frontX || lot.x, z: lot.frontZ || lot.z, name: lot.name });
        if (isOwnModal) this.close();
      });
    });
    container.querySelectorAll('[data-cm-goto-settlement]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = this.settlements.find((item) => item.id === btn.dataset.cmGotoSettlement);
        if (!s) return;
        this.onNavigate({ x: s.center.x, z: s.center.z, name: s.name });
        if (isOwnModal) this.close();
      });
    });
  }

  // Mapa interactivo de propiedades disponibles por zona (reemplaza las tarjetas aburridas)
  openPropertyMap(settlementId = 'all', npcName = '') {
    this._filterSettlement = settlementId || 'all';
    this._mapNpcName = npcName || '';
    this.ensureModal();
    this._modal.classList.add('show');
    this.renderPropertyMap();
  }

  renderPropertyMap() {
    if (!this._modal) return;
    const summary = this.getSummary();
    const filter = this._filterSettlement || 'all';
    const availableCount = this.lots.filter((l) => !this.ownership[l.id]).length;
    this._modal.querySelector('[data-cm-kicker]').textContent = this._mapNpcName
      ? `OFRECER PROPIEDAD A ${this._mapNpcName.toUpperCase()}`
      : 'MAPA DE PROPIEDADES · HIKLAND';
    this._modal.querySelector('[data-cm-title]').textContent = 'Propiedades Disponibles por Zona';
    this._modal.querySelector('[data-cm-pill]').textContent = `${availableCount} DISPONIBLES / ${summary.totalLots}`;

    const scoped = filter === 'all' ? this.lots : this.lots.filter((l) => l.settlementId === filter);
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const l of scoped) {
      if (l.x < minX) minX = l.x;
      if (l.x > maxX) maxX = l.x;
      if (l.z < minZ) minZ = l.z;
      if (l.z > maxZ) maxZ = l.z;
    }
    if (!Number.isFinite(minX)) { minX = -200; maxX = 200; minZ = -200; maxZ = 200; }
    const padX = Math.max(24, (maxX - minX) * 0.12);
    const padZ = Math.max(24, (maxZ - minZ) * 0.12);
    minX -= padX; maxX += padX; minZ -= padZ; maxZ += padZ;
    const W = 760, H = 370;
    const px = (x) => Math.round(((x - minX) / Math.max(1, maxX - minX)) * W);
    const py = (z) => Math.round(((z - minZ) / Math.max(1, maxZ - minZ)) * H);

    const pins = scoped.map((l) => {
      const owned = !!this.ownership[l.id];
      const cx = px(l.x), cy = py(l.z);
      const fill = owned ? '#9a7b32' : '#5ee7ff';
      const r = owned ? 5 : 7.5;
      const stroke = owned ? '#3d3115' : '#0b2230';
      return `<g class="hk-map-pin" data-map-lot="${esc(l.id)}" style="cursor:pointer;">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2" opacity="${owned ? 0.55 : 0.96}">
          <title>${esc(l.name)} · ${esc(l.settlementShort)} · ${owned ? 'Vendida' : l.price + ' D'}</title>
        </circle>
        ${owned ? '' : `<text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="#e6f9ff" font-size="9" font-family="monospace" font-weight="700" style="pointer-events:none;">${l.price}D</text>`}
      </g>`;
    }).join('');

    const zoneTabs = [
      `<button type="button" class="hk-cm-tab ${filter === 'all' ? 'active' : ''}" data-map-zone="all">TODAS (${availableCount})</button>`,
      ...summary.bySettlement.map((s) => {
        const av = this.lots.filter((l) => l.settlementId === s.id && !this.ownership[l.id]).length;
        return `<button type="button" class="hk-cm-tab ${filter === s.id ? 'active' : ''}" data-map-zone="${esc(s.id)}">${esc(s.shortName)} (${av})</button>`;
      })
    ].join('');

    const firstAvail = scoped.find((l) => !this.ownership[l.id]) || scoped[0] || null;
    const body = this._modal.querySelector('[data-cm-body]');
    body.innerHTML = `
      <div class="hk-cm-tabs" style="margin-bottom:10px;">${zoneTabs}</div>
      <div style="background:#0a1322;border:1px solid rgba(94,231,255,.28);border-radius:12px;overflow:hidden;position:relative;">
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:radial-gradient(circle at 50% 45%,#132640 0%,#08111e 85%);">
          <g stroke="rgba(94,231,255,0.08)" stroke-width="1">
            <line x1="0" y1="${H * 0.25}" x2="${W}" y2="${H * 0.25}"/>
            <line x1="0" y1="${H * 0.5}" x2="${W}" y2="${H * 0.5}"/>
            <line x1="0" y1="${H * 0.75}" x2="${W}" y2="${H * 0.75}"/>
            <line x1="${W * 0.25}" y1="0" x2="${W * 0.25}" y2="${H}"/>
            <line x1="${W * 0.5}" y1="0" x2="${W * 0.5}" y2="${H}"/>
            <line x1="${W * 0.75}" y1="0" x2="${W * 0.75}" y2="${H}"/>
          </g>
          ${pins}
        </svg>
        <div style="position:absolute;top:8px;right:10px;font:700 10px monospace;color:#9fc2e6;background:rgba(6,12,22,.82);padding:4px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.12);">
          <span style="color:#5ee7ff;">●</span> Disponible · <span style="color:#ffd166;">●</span> Vendida
        </div>
      </div>
      <div id="hk-cm-map-info" style="margin-top:12px;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,209,102,.32);background:rgba(14,24,42,.92);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
      </div>
    `;

    const infoEl = body.querySelector('#hk-cm-map-info');
    const selectLot = (lot) => {
      if (!lot) {
        infoEl.innerHTML = '<span style="color:#9db2d4;">No hay propiedades en esta zona.</span>';
        return;
      }
      const owner = this.ownership[lot.id];
      infoEl.innerHTML = `
        <div>
          <div style="font:800 10px monospace;color:#5ee7ff;">${esc(lot.settlementName)} · ${esc(lot.district)}</div>
          <div style="font-weight:800;font-size:15px;color:#fff;margin:2px 0;">${esc(lot.name)}</div>
          <div style="font-size:12px;color:#c2d4ee;">${esc(lot.address)} · ${esc(CATEGORY_LABELS[lot.category] || 'Propiedad')} · <b style="color:${owner ? '#ffd166' : '#7dffae'};">${owner ? 'Vendida a ' + esc(owner.citizenName) : lot.price + ' D'}</b></div>
        </div>
        <div class="hk-cm-actions">
          <button type="button" class="hk-cm-btn ${owner ? '' : 'gold'}" data-map-open-lot="${esc(lot.id)}">${owner ? 'VER ESCRITURA' : 'OFRECER / VENDER'}</button>
          <button type="button" class="hk-cm-btn cyan" data-map-nav-lot="${esc(lot.id)}">MARCAR EN GPS</button>
        </div>
      `;
      infoEl.querySelector('[data-map-open-lot]').addEventListener('click', () => this.openLotInspector(lot.id));
      infoEl.querySelector('[data-map-nav-lot]').addEventListener('click', () => {
        this.onNavigate({ x: lot.frontX || lot.x, z: lot.frontZ || lot.z, name: lot.name });
        this.close();
      });
    };

    selectLot(firstAvail);
    body.querySelectorAll('[data-map-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._filterSettlement = btn.dataset.mapZone;
        this.renderPropertyMap();
      });
    });
    body.querySelectorAll('[data-map-lot]').forEach((pin) => {
      pin.addEventListener('click', () => {
        const lot = this.getLot(pin.dataset.mapLot);
        if (lot) selectLot(lot);
      });
    });
  }

  dispose() {
    if (this._crestGroup && this.scene) this.scene.remove(this._crestGroup);
    for (const mat of Object.values(this._mats)) {
      if (mat.map) mat.map.dispose();
      mat.dispose();
    }
    this._mats = {};
    this._crestPool = [];
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
  }
}
