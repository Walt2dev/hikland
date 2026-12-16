// livingTerritory.js - Fase 2 (HIKLAND · Territorio Vivo).
// Conecta 4 territorios con identidad geográfica, recursos exclusivos, 4 NPCs con nombre y memoria,
// reputación regional progresiva, acontecimientos diarios y encargos interregionales
// 100% libres de exploits (1 encargo finito/día/región conectado a CoreEconomySystem).

import { ECONOMY_ITEMS } from './coreEconomy.js?v=20261224e11';

const STORAGE_PREFIX = 'hikland_living_territory_v1_';

export const REPUTATION_RANKS = [
  { level: 1, minRep: 0,   name: 'Forastero',         freightBonus: 0,    desc: 'Apenas te conocen en esta región.' },
  { level: 2, minRep: 40,  name: 'Conocido',          freightBonus: 0.05, desc: 'Desbloquea coordenadas de lugares secretos regionales y memoria del NPC.' },
  { level: 3, minRep: 120, name: 'Aliado Regional',   freightBonus: 0.15, desc: '+15% pago en encargos regionales y fletes vinculados a esta región.' },
  { level: 4, minRep: 260, name: 'Ciudadano de Honor',freightBonus: 0.25, desc: 'Reliquia territorial permanente, +25% encargos y legado recordado por los vecinos.' }
];

export const TERRITORIES = [
  {
    id: 'valle_central',
    name: 'Valle Central · Plaza de la Vida',
    shortName: 'Valle Central',
    icon: '🏛️',
    color: '#ffd166',
    center: { x: 0, z: 0 },
    npcPos: { x: 9.5, z: -7.5 },
    npcId: 'sofia_almaraz',
    npcName: 'Sofía Almaraz · Luthier del Mar',
    npcRole: 'Artesana y memoria de la plaza',
    npcColor: '#c27b48',
    abundantIds: ['piedra_rocio', 'lingote_ferropirita'],
    wantedIds: ['cuarzo_cristalino', 'pirita_dorada', 'placa_obsidiana'],
    secretSpot: { x: 18, z: 10, name: 'Taller Hikland y Plaza del Reloj 06:55' },
    relicName: 'Diapasón de las 06:55',
    dailyOrdersPool: [
      { itemId: 'cuarzo_cristalino', qty: 2, rewardCoins: 92,  rep: 32, xpProf: 'minero',   xp: 18, reason: 'Para calibrar resonadores acústicos en la plaza.' },
      { itemId: 'pirita_dorada',     qty: 2, rewardCoins: 98,  rep: 32, xpProf: 'minero',   xp: 18, reason: 'La forja vecinal necesita metal de los Cerros Áridos.' },
      { itemId: 'placa_obsidiana',   qty: 1, rewardCoins: 118, rep: 38, xpProf: 'herrero',  xp: 22, reason: 'Refuerzo para los bancos de taller del centro.' }
    ]
  },
  {
    id: 'ensenarua',
    name: 'Costa de Ensenarua · Muelle y Playa Hermosa',
    shortName: 'Ensenarua',
    icon: '⚓',
    color: '#5ee7ff',
    center: { x: 840, z: 130 },
    npcPos: { x: 795, z: 114 },
    npcId: 'mateo_ibarra',
    npcName: 'Capitán Mateo Ibarra · Muelle de Ensenarua',
    npcRole: 'Capitán portuario y comerciante marítimo',
    npcColor: '#2d7fa8',
    abundantIds: ['aguamarina', 'piedra_rocio'],
    wantedIds: ['lingote_ferropirita', 'obsidiana_volcanica', 'eje_carga'],
    secretSpot: { x: 965, z: 112, name: 'Playa Hermosa · Palapas y Caleta de Marea' },
    relicName: 'Brújula de Marea de Ensenarua',
    dailyOrdersPool: [
      { itemId: 'lingote_ferropirita', qty: 1, rewardCoins: 112, rep: 36, xpProf: 'herrero',  xp: 22, reason: 'Para reparar los cabrestantes de los barcos del muelle.' },
      { itemId: 'obsidiana_volcanica', qty: 2, rewardCoins: 108, rep: 34, xpProf: 'minero',   xp: 20, reason: 'Cuchillas de aparejo resistentes a la sal marina.' },
      { itemId: 'kit_eficiencia',      qty: 1, rewardCoins: 195, rep: 48, xpProf: 'mecanico', xp: 28, reason: 'Motores auxiliares de las lanchas pesqueras.' }
    ]
  },
  {
    id: 'sierra_rocio',
    name: 'Sierra del Rocío y Cumbres del Principado',
    shortName: 'Sierra del Rocío',
    icon: '🏔️',
    color: '#7dffae',
    center: { x: 585, z: -265 },
    npcPos: { x: 536, z: -214 },
    npcId: 'elena_quiroz',
    npcName: 'Maestra Elena Quiroz · Cartógrafa de Altura',
    npcRole: 'Geóloga y cartógrafa de expedición',
    npcColor: '#4c9e76',
    abundantIds: ['cuarzo_cristalino', 'aguamarina', 'amatista_bio'],
    wantedIds: ['placa_obsidiana', 'ambar_solar', 'suspension_4x4'],
    secretSpot: { x: 618, z: -292, name: 'Gruta del Rocío (detrás de la cascada)' },
    relicName: 'Astrolabio de la Sierra',
    dailyOrdersPool: [
      { itemId: 'placa_obsidiana', qty: 1, rewardCoins: 122, rep: 38, xpProf: 'herrero',  xp: 22, reason: 'Escudos contra granizo para las estaciones de altura.' },
      { itemId: 'ambar_solar',     qty: 1, rewardCoins: 92,  rep: 34, xpProf: 'minero',   xp: 20, reason: 'Balizas cálidas para los senderos cubiertos de niebla.' },
      { itemId: 'nucleo_solar',    qty: 1, rewardCoins: 168, rep: 45, xpProf: 'herrero',  xp: 26, reason: 'Calefacción para el campamento cartográfico de cumbre.' }
    ]
  },
  {
    id: 'cerros_aridos',
    name: 'Cerros Áridos · Dunas y Ruta de Arua',
    shortName: 'Cerros Áridos',
    icon: '🏜️',
    color: '#ff9f43',
    center: { x: -330, z: 165 },
    npcPos: { x: -305, z: 145 },
    npcId: 'tomas_beltran',
    npcName: 'Don Tomás Beltrán · Minero de Roca Roja',
    npcRole: 'Veterano minero y mecánico de dunas',
    npcColor: '#c46b32',
    abundantIds: ['pirita_dorada', 'obsidiana_volcanica', 'ambar_solar'],
    wantedIds: ['aguamarina', 'piedra_rocio', 'suspension_4x4'],
    secretSpot: { x: 755, z: 640, name: 'Cráter Oculto de Obsidiana (Cerros de Roca Roja)' },
    relicName: 'Pico de Obsidiana de Don Tomás',
    dailyOrdersPool: [
      { itemId: 'aguamarina',     qty: 1, rewardCoins: 86,  rep: 34, xpProf: 'minero',   xp: 20, reason: 'Refrigerante mineral para las barrenas en las dunas.' },
      { itemId: 'piedra_rocio',   qty: 2, rewardCoins: 94,  rep: 32, xpProf: 'minero',   xp: 18, reason: 'Condensadores de humedad para el campamento árido.' },
      { itemId: 'suspension_4x4', qty: 1, rewardCoins: 245, rep: 54, xpProf: 'mecanico', xp: 30, reason: 'Refacción para los vehículos que cruzan las dunas de Arua.' }
    ]
  }
];

export const DAILY_REGIONAL_EVENTS = [
  {
    id: 'marea_carga_ensenarua',
    territoryId: 'ensenarua',
    icon: '🌊',
    title: 'Marea de Carga en el Muelle de Ensenarua',
    desc: 'Llegaron barcos mercantes al muelle. +20% recompensa en encargos y fletes vinculados a Ensenarua hoy.',
    bonusType: 'order_pay',
    bonusMult: 1.20
  },
  {
    id: 'veta_viva_cerros',
    territoryId: 'cerros_aridos',
    icon: '⛏️',
    title: 'Veta Viva en Cerros Áridos y Dunas',
    desc: 'El viento despejó vetas de roca roja. +25% XP de Minero y +20% reputación en Cerros Áridos hoy.',
    bonusType: 'mining_xp',
    bonusMult: 1.25
  },
  {
    id: 'bruma_cristalina_sierra',
    territoryId: 'sierra_rocio',
    icon: '🌫️',
    title: 'Bruma Cristalina en Sierra del Rocío',
    desc: 'Elena Quiroz abrió expedición cartográfica. +20% recompensa y reputación en Sierra del Rocío hoy.',
    bonusType: 'order_pay',
    bonusMult: 1.20
  },
  {
    id: 'feria_oficios_valle',
    territoryId: 'valle_central',
    icon: '🏮',
    title: 'Feria de Oficios en el Valle Central',
    desc: 'Los talleres y la plaza celebran el intercambio. +20% reputación y +20% recompensa en encargos del Valle Central hoy.',
    bonusType: 'order_pay',
    bonusMult: 1.20
  }
];

function defaultTerritoryState() {
  const rep = {};
  const completedOrders = {};
  const visitedDays = {};
  const lastMemory = {};
  const relics = [];
  for (const t of TERRITORIES) {
    rep[t.id] = 0;
    completedOrders[t.id] = -1; // último dayIndex en que se entregó el encargo diario de esa región
    visitedDays[t.id] = -1;
    lastMemory[t.id] = null; // { day, action, detail } -> lo que el NPC recuerda al día siguiente!
  }
  return {
    version: 1,
    reputation: rep,
    completedOrderDay: completedOrders,
    visitedDays,
    lastMemory,
    relics,
    totalOrdersCompleted: 0,
    lastAnnouncedEventDay: -1
  };
}

export class LivingTerritorySystem {
  constructor(options = {}) {
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.coreEconomy = options.coreEconomy || null;
    this.getDayIndex = options.getDayIndex || (() => 0);
    this.getPlayerPos = options.getPlayerPos || (() => ({ x: 0, z: 0 }));
    this.awardDraccoins = options.awardDraccoins || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onNavigate = options.onNavigate || null;

    this.state = this.load();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        const base = defaultTerritoryState();
        return {
          ...base,
          ...raw,
          reputation: { ...base.reputation, ...(raw.reputation || {}) },
          completedOrderDay: { ...base.completedOrderDay, ...(raw.completedOrderDay || {}) },
          visitedDays: { ...base.visitedDays, ...(raw.visitedDays || {}) },
          lastMemory: { ...base.lastMemory, ...(raw.lastMemory || {}) },
          relics: Array.isArray(raw.relics) ? [...new Set(raw.relics)] : []
        };
      }
    } catch (e) { /* noop */ }
    return defaultTerritoryState();
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  resetToDefault() {
    this.state = defaultTerritoryState();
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
    const base = defaultTerritoryState();
    this.state = {
      ...base,
      ...snapshot,
      reputation: { ...base.reputation, ...(snapshot.reputation || {}) },
      completedOrderDay: { ...base.completedOrderDay, ...(snapshot.completedOrderDay || {}) },
      visitedDays: { ...base.visitedDays, ...(snapshot.visitedDays || {}) },
      lastMemory: { ...base.lastMemory, ...(snapshot.lastMemory || {}) },
      relics: Array.isArray(snapshot.relics) ? [...new Set(snapshot.relics)] : []
    };
    this.save();
  }

  getTerritory(id) {
    return TERRITORIES.find((t) => t.id === id) || TERRITORIES[0];
  }

  // Determina a cuál de los 4 territorios vivos pertenece una coordenada (x, z)
  territoryAt(x, z) {
    const px = Number(x) || 0;
    const pz = Number(z) || 0;
    if (px > 560 && pz > -60) return this.getTerritory('ensenarua');
    if (px < -190) return this.getTerritory('cerros_aridos');
    if (pz < -170 || (px > 320 && pz <= -60)) return this.getTerritory('sierra_rocio');
    return this.getTerritory('valle_central');
  }

  // Acontecimiento regional activo del día actual
  getTodayEvent() {
    const day = Math.max(0, Math.floor(Number(this.getDayIndex()) || 0));
    return DAILY_REGIONAL_EVENTS[day % DAILY_REGIONAL_EVENTS.length];
  }

  // Reputación y rango actual en un territorio
  getReputation(territoryId) {
    return Math.max(0, Math.floor(Number(this.state.reputation[territoryId]) || 0));
  }

  getRank(territoryId) {
    const rep = this.getReputation(territoryId);
    let best = REPUTATION_RANKS[0];
    for (const r of REPUTATION_RANKS) {
      if (rep >= r.minRep) best = r;
    }
    const next = REPUTATION_RANKS.find((r) => r.minRep > rep) || null;
    return { ...best, rep, nextMinRep: next ? next.minRep : null, nextName: next ? next.name : null };
  }

  addReputation(territoryId, amount, memoryDetail = null) {
    const t = this.getTerritory(territoryId);
    if (!t || amount <= 0) return null;
    const prevRank = this.getRank(t.id);
    const todayEv = this.getTodayEvent();
    const evMult = (todayEv && todayEv.territoryId === t.id) ? 1.20 : 1.0;
    const gained = Math.max(1, Math.round(amount * evMult));
    this.state.reputation[t.id] = Math.min(500, this.getReputation(t.id) + gained);

    if (memoryDetail) {
      this.state.lastMemory[t.id] = {
        day: Math.floor(Number(this.getDayIndex()) || 0),
        detail: String(memoryDetail)
      };
    }

    const newRank = this.getRank(t.id);
    if (newRank.level > prevRank.level) {
      this.onToast(
        `${t.icon} ¡${newRank.name} en ${t.shortName}!`,
        newRank.desc
      );
      if (newRank.level >= 4 && !this.state.relics.includes(t.relicName)) {
        this.state.relics.push(t.relicName);
        this.onToast(`🏅 Reliquia Territorial`, `${t.npcName} te entregó: ${t.relicName}.`);
      }
    }
    this.save();
    return { gained, rep: this.state.reputation[t.id], rank: newRank, rankedUp: newRank.level > prevRank.level };
  }

  // Encargo regional del día para una región (1 encargo finito/día/región -> 0 exploits)
  getDailyOrder(territoryId) {
    const t = this.getTerritory(territoryId);
    const day = Math.max(0, Math.floor(Number(this.getDayIndex()) || 0));
    const idx = (day + TERRITORIES.findIndex((x) => x.id === t.id)) % t.dailyOrdersPool.length;
    const base = t.dailyOrdersPool[idx];
    const item = ECONOMY_ITEMS[base.itemId];
    const rank = this.getRank(t.id);
    const todayEv = this.getTodayEvent();
    const evMult = (todayEv && todayEv.territoryId === t.id && todayEv.bonusType === 'order_pay') ? todayEv.bonusMult : 1.0;
    const pay = Math.round(base.rewardCoins * (1 + rank.freightBonus) * evMult);
    const completedToday = (this.state.completedOrderDay[t.id] === day);
    const have = this.coreEconomy ? this.coreEconomy.getQty(base.itemId) : 0;
    return {
      ...base,
      territoryId: t.id,
      territoryName: t.shortName,
      item,
      pay,
      day,
      completedToday,
      have,
      canFulfillNow: !completedToday && have >= base.qty,
      eventBoosted: evMult > 1
    };
  }

  // Entregar el encargo diario regional (consume el recurso real, paga con bono de reputación/evento, deja memoria)
  fulfillDailyOrder(territoryId, requireProximity = false) {
    const t = this.getTerritory(territoryId);
    const order = this.getDailyOrder(t.id);
    if (order.completedToday) {
      return { ok: false, reason: `Ya completaste el encargo de hoy en ${t.shortName}. Vuelve mañana para un nuevo encargo.` };
    }
    if (requireProximity) {
      const p = this.getPlayerPos();
      const curTerr = this.territoryAt(p.x, p.z);
      const distNpc = Math.hypot((p.x || 0) - t.npcPos.x, (p.z || 0) - t.npcPos.z);
      if (curTerr.id !== t.id && distNpc > 160) {
        return { ok: false, reason: `Viaja a ${t.shortName} (o acércate a ${t.npcName}) para entregar este encargo.` };
      }
    }
    if (!this.coreEconomy || !this.coreEconomy.consumeItem(order.itemId, order.qty)) {
      return { ok: false, reason: `Necesitas ${order.qty}× ${order.item.name} en tu inventario (tienes ${order.have}).` };
    }

    this.state.completedOrderDay[t.id] = order.day;
    this.state.totalOrdersCompleted = (this.state.totalOrdersCompleted || 0) + 1;
    this.awardDraccoins(order.pay);
    if (order.xpProf && order.xp > 0) this.coreEconomy.addProfessionXp(order.xpProf, order.xp);
    const repRes = this.addReputation(t.id, order.rep, `Entregaste ${order.qty}× ${order.item.name} en ${t.shortName}`);
    this.save();

    this.onToast(
      `${t.icon} Encargo completado · +${order.pay} D`,
      `${t.npcName} recibió ${order.qty}× ${order.item.name} (+${repRes.gained} Rep en ${t.shortName}).`
    );
    return { ok: true, order, repRes };
  }

  // Conectar eventos reales del mundo: extracción minera, fletes, exploración diaria
  onMineralExtractedAt(x, z, mineralRes) {
    const t = this.territoryAt(x, z);
    const todayEv = this.getTodayEvent();
    const repGain = mineralRes && mineralRes.rarity === 'Muy raro' ? 12 : (mineralRes && mineralRes.rarity === 'Raro' ? 8 : 5);
    this.addReputation(t.id, repGain, `Extrajiste ${mineralRes ? mineralRes.name : 'mineral'} en ${t.shortName}`);
    if (todayEv && todayEv.territoryId === t.id && todayEv.bonusType === 'mining_xp' && this.coreEconomy) {
      this.coreEconomy.addProfessionXp('minero', 5);
    }
  }

  onFreightCompleted(contract) {
    if (!contract || !contract.to) return null;
    const t = this.territoryAt(contract.to.x || 0, contract.to.z || 0);
    const dist = Number(contract.distance) || 0;
    const repGain = dist >= 400 ? 18 : (dist >= 220 ? 12 : 5);
    const repRes = this.addReputation(t.id, repGain, `Trajiste un flete (${Math.round(dist)} m) a ${t.shortName}`);
    const rank = this.getRank(t.id);
    const todayEv = this.getTodayEvent();
    const bonusMult = rank.freightBonus + ((todayEv && todayEv.territoryId === t.id && todayEv.bonusType === 'order_pay') ? 0.20 : 0);
    return { territory: t, repRes, extraPayRatio: bonusMult };
  }

  // Diálogo vivo reactivo para cualquiera de los 3 NPCs regionales (Mateo, Elena, Don Tomás)
  buildRegionalNpcDialogue(territoryId, ctx = {}) {
    const t = this.getTerritory(territoryId);
    const rank = this.getRank(t.id);
    const order = this.getDailyOrder(t.id);
    const todayEv = this.getTodayEvent();
    const mem = this.state.lastMemory[t.id];
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    const minLvl = this.coreEconomy ? this.coreEconomy.getProfessionLevel('minero') : 1;
    const smithLvl = this.coreEconomy ? this.coreEconomy.getProfessionLevel('herrero') : 1;
    const mechLvl = this.coreEconomy ? this.coreEconomy.getProfessionLevel('mecanico') : 1;
    const unlockedVehs = Array.isArray(ctx.unlockedVehicles) ? ctx.unlockedVehicles : [];
    const turns = [];

    // 1. Saludo con memoria real de quién eres y qué hiciste ayer/antes
    if (t.id === 'ensenarua') {
      turns.push(rank.level >= 2
        ? `¡Bienvenido de vuelta al muelle, ${rank.name}! Aquí en Ensenarua las grúas y los barcos recuerdan quién mantiene vivas las rutas.`
        : 'Soy el Capitán Mateo Ibarra. Este muelle mueve el agua-marina de la costa, pero siempre nos faltan fierros y placas del interior.');
    } else if (t.id === 'sierra_rocio') {
      turns.push(rank.level >= 2
        ? `¡Qué gusto verte subir la sierra, ${rank.name}! Mis mapas ya llevan anotadas tus rutas por estas cumbres.`
        : 'Soy la Maestra Elena Quiroz. Cartografío la Sierra del Rocío: aquí abunda el cuarzo y el rocío, pero la altura exige buen equipo.');
    } else {
      turns.push(rank.level >= 2
        ? `¡Mira quién volvió a las dunas, ${rank.name}! La roca roja no perdona a cualquiera, pero ya te ganaste el respeto del campamento.`
        : 'Soy Don Tomás Beltrán. Llevo décadas sacando pirita y obsidiana de estos cerros; sin agua-marina ni buenas suspensiones nadie aguanta el calor.');
    }

    // 2. Memoria diferida: comenta tu última acción en esta región
    if (mem && mem.detail) {
      const daysAgo = Math.max(0, day - (mem.day || 0));
      const when = daysAgo === 0 ? 'hoy' : (daysAgo === 1 ? 'ayer' : `hace ${daysAgo} días`);
      turns.push(`No olvido lo que hiciste ${when}: ${mem.detail}. Eso ayudó de verdad a ${t.shortName}.`);
    }

    // 3. Reacción a tus profesiones y vehículos construidos!
    if (t.id === 'cerros_aridos' && (unlockedVehs.includes('atv4x4') || unlockedVehs.includes('pickup'))) {
      turns.push('¡Vi que ya ensamblaste un 4×4 en el Taller! Con esa suspensión puedes trepar hasta el Cráter de Roca Roja sin atascarte en las dunas.');
    } else if (t.id === 'ensenarua' && unlockedVehs.includes('truck')) {
      turns.push('¡Ese Tráiler de Carretera que ensamblaste es justo lo que necesitaba el puerto! Trae carga larga desde Arua o el Principado y te pagaremos bien.');
    } else if (minLvl >= 2 || smithLvl >= 2 || mechLvl >= 2) {
      turns.push(`Se nota que ya dominas tu oficio (Minero Niv.${minLvl} · Herrero Niv.${smithLvl} · Mecánico Niv.${mechLvl}). La gente aquí valora el trabajo real.`);
    }

    // 4. Acontecimiento activo hoy + lugar secreto + conciencia narrativa de Fase 5 (06:55, obras y constelaciones)
    if (ctx.projectCompleted) {
      if (t.id === 'ensenarua') {
        turns.push('¡Mira esa Grúa Portuaria que levantamos juntos en el muelle! Desde que empezó a girar, hasta la marea de las 06:55 volvió a romper a tiempo.');
      } else if (t.id === 'sierra_rocio') {
        turns.push('El Refugio de Cartógrafos ya protege la sierra. Anoche, desde su techo, las estrellas de hace mil años se veían más claras que nunca.');
      } else {
        turns.push('La Estación de Dunas está viva gracias a tus aportes. Mi hermano Don Aurelio, el relojero de la Casa III, siempre dijo que solo el trabajo compartido rompe la pausa del Guardián.');
      }
    } else if (t.id === 'cerros_aridos' && rank.level >= 2) {
      turns.push('Te cuento algo entre nosotros: mi hermano Don Aurelio Beltrán reparaba los relojes del valle hasta que todos se clavaron en las 06:55. Si encuentras su taller, escucharás su historia.');
    } else if (t.id === 'sierra_rocio' && (Number(ctx.constellationsCount) || 0) >= 2) {
      turns.push(`Supe que ya leíste ${ctx.constellationsCount} constelaciones en el Observatorio. El cielo guarda el mapa que el Guardián intentó borrar de la tierra.`);
    }

    if (ctx.dawnRestored) {
      turns.push('¡Los relojes por fin marcaron las 07:00! Toda la región sabe que tú, Miztli y la comunidad devolvieron el tiempo que faltaba a Hikland.');
    } else if (ctx.worldClock && ctx.worldClock !== '06:55') {
      turns.push(`¿Sentiste el pulso? En el puesto el reloj ya marca las ${ctx.worldClock}… falta poco para que el amanecer sea completamente nuestro.`);
    }

    if (todayEv && todayEv.territoryId === t.id) {
      turns.push(`${todayEv.icon} Hoy ocurre algo especial aquí: ${todayEv.title}. ${todayEv.desc}`);
    }
    if (rank.level >= 2 && t.secretSpot) {
      turns.push(`Como ya eres ${rank.name} aquí, te marco un rincón valioso: ${t.secretSpot.name}.`);
    }

    // 5. Estado del encargo diario
    if (order.completedToday) {
      turns.push(`Ya cumpliste nuestro encargo de hoy (${order.qty}× ${order.item.name}). Descansa, explora otra región y vuelve mañana por un nuevo trato.`);
    } else {
      turns.push(`Encargo de hoy para ${t.shortName}: necesito ${order.qty}× ${order.item.name} (${order.reason}). Pago: ${order.pay} D y +${order.rep} Reputación.`);
    }

    const choices = [];
    if (!order.completedToday) {
      if (order.canFulfillNow) {
        choices.push({
          text: `📦 Entregar ${order.qty}× ${order.item.name} (+${order.pay} D · +${order.rep} Rep)`,
          action: 'fulfillRegionalOrder',
          territoryId: t.id
        });
      } else {
        choices.push({
          text: `⚒️ Abrir Forja / Inventario (${order.have}/${order.qty} ${order.item.name})`,
          action: 'openCoreEconomy',
          tab: order.item && order.item.role === 'minero' ? 'minero' : 'herrero'
        });
      }
    }
    if (rank.level >= 2 && t.secretSpot) {
      choices.push({
        text: `📍 Marcar lugar secreto: ${t.secretSpot.name}`,
        action: 'markTerritorySecret',
        territoryId: t.id
      });
    }
    return { territory: t, rank, order, turns, choices };
  }

  // Anuncio sutil al empezar un nuevo día con el acontecimiento regional activo
  update() {
    const day = Math.max(0, Math.floor(Number(this.getDayIndex()) || 0));
    if (day > this.state.lastAnnouncedEventDay) {
      const prev = this.state.lastAnnouncedEventDay;
      this.state.lastAnnouncedEventDay = day;
      this.save();
      if (prev >= 0) {
        const ev = this.getTodayEvent();
        this.onToast(`${ev.icon} Acontecimiento de Hoy · ${ev.title}`, ev.desc);
      }
    }
  }

  // Render HTML limpio para incrustar como 5.ª pestaña "🗺️ Territorios Vivos" en el modal de CoreEconomySystem
  renderTerritoryTabHtml() {
    const p = this.getPlayerPos();
    const cur = this.territoryAt(p.x, p.z);
    const ev = this.getTodayEvent();
    const evTerr = this.getTerritory(ev.territoryId);

    const cards = TERRITORIES.map((t) => {
      const rank = this.getRank(t.id);
      const order = this.getDailyOrder(t.id);
      const isHere = cur.id === t.id;
      const pct = rank.nextMinRep ? Math.min(100, Math.round((rank.rep / rank.nextMinRep) * 100)) : 100;
      const mem = this.state.lastMemory[t.id];
      return `<div class="hk-eco-card ${isHere || order.canFulfillNow ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>${t.icon} ${t.shortName} ${isHere ? '<span style="color:#7dffae;font-size:.66rem;">(ESTÁS AQUÍ)</span>' : ''}</h4>
          <span class="hk-eco-tag ${rank.level >= 3 ? 'low' : 'mid'}">${rank.name} · ${rank.rep} Rep</span>
        </div>
        <div style="color:#ffd166;font-size:.68rem;">👤 ${t.npcName}</div>
        <div style="color:#9eb6da;font-size:.67rem;">
          Abunda: <b>${t.abundantIds.map((id) => ECONOMY_ITEMS[id].name).join(', ')}</b><br>
          Demanda hoy: <b>${order.qty}× ${order.item.icon} ${order.item.name}</b> → <b style="color:#7dffae;">+${order.pay} D</b> (+${order.rep} Rep)${order.eventBoosted ? ' 🔥' : ''}
        </div>
        <div class="hk-eco-bar"><i style="width:${pct}%"></i></div>
        ${mem ? `<div style="color:#c9b8ff;font-size:.64rem;">💭 Recuerdo: ${mem.detail}</div>` : ''}
        <div class="hk-eco-btns">
          <button type="button" class="hk-eco-btn" data-terr-nav="${t.id}">📍 Ir con ${t.npcName.split('·')[0].trim()}</button>
          ${order.completedToday
            ? '<button type="button" class="hk-eco-btn" disabled>✓ Encargo completado hoy (vuelve mañana)</button>'
            : `<button type="button" class="hk-eco-btn sell" data-terr-deliver="${t.id}" ${order.canFulfillNow ? '' : 'disabled'}>📦 Entregar (${order.have}/${order.qty})</button>`}
          ${rank.level >= 2 ? `<button type="button" class="hk-eco-btn" data-terr-secret="${t.id}">✨ Secreto</button>` : ''}
        </div>
      </div>`;
    }).join('');

    const relicsHtml = this.state.relics.length
      ? `<div style="margin-top:10px;padding:8px 11px;border-radius:10px;border:1px solid rgba(255,209,102,.35);background:rgba(255,209,102,.08);font-size:.72rem;color:#ffe7a1;">
          🏅 <b>Reliquias Territoriales:</b> ${this.state.relics.join(' · ')}
        </div>`
      : '';

    return `
      <div class="hk-eco-zones" style="justify-content:space-between;">
        <div>
          <b style="color:#ffd166;">${ev.icon} Acontecimiento de Hoy (${evTerr.shortName}): ${ev.title}</b><br>
          <span style="color:#cfe2ff;">${ev.desc}</span>
        </div>
        <button type="button" class="hk-eco-btn" data-terr-nav="${ev.territoryId}">📍 Marcar región</button>
      </div>
      <div class="hk-eco-grid">${cards}</div>
      ${relicsHtml}
    `;
  }
}
