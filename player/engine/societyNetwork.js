// societyNetwork.js - Fase 3 (HIKLAND · Sociedad y Propiedades).
// Conecta viviendas/negocios vivos (livingCommerce/realEstate), especialización del jugador,
// producción diaria real con consumo de insumos, trueque entre comercios y proyectos cooperativos
// de barrio (diseñados ya como aportes discretos listos para servidor autoritativo en Fase 4).

import { ECONOMY_ITEMS } from './coreEconomy.js?v=20261224fase2';
import { TERRITORIES } from './livingTerritory.js?v=20261224fase2';

const STORAGE_PREFIX = 'hikland_society_network_v1_';

export const PLAYER_SPECIALIZATIONS = {
  minero: {
    id: 'minero',
    icon: '⛏️',
    title: 'Gremio de Mineros',
    perk: '+15% XP de Minero · +10% prosperidad al abastecer barrios con minerales.'
  },
  herrero: {
    id: 'herrero',
    icon: '⚒️',
    title: 'Gremio de Herreros',
    perk: '+15% XP de Herrero · +15% dividendo vecinal en talleres y forjas propias.'
  },
  mecanico: {
    id: 'mecanico',
    icon: '🔧',
    title: 'Gremio de Mecánicos y Transportistas',
    perk: '+15% XP de Mecánico · +15% reputación en pactos comerciales y entregas de barrio.'
  }
};

export const NEIGHBORHOOD_STAGES = [
  { level: 1, minProsperity: 0,   name: 'Asentamiento Inicial' },
  { level: 2, minProsperity: 80,  name: 'Barrio Próspero' },
  { level: 3, minProsperity: 180, name: 'Comunidad Floreciente' }
];

// Proyectos cooperativos de barrio: 1 obra comunitaria por territorio vivo
// Cada aporte consume inventario real y queda registrado como evento discreto (listo para MMO Fase 4)
export const NEIGHBORHOOD_PROJECTS = [
  {
    id: 'proj_valle_forja',
    territoryId: 'valle_central',
    name: 'Forja Comunitaria y Plaza Iluminada',
    icon: '🏛️',
    desc: 'Equipa la plaza central con hornos vecinales y luminarias de cuarzo.',
    requirements: [
      { itemId: 'lingote_ferropirita', qty: 3 },
      { itemId: 'cuarzo_cristalino', qty: 2 }
    ],
    rewardLabel: '+80 Prosperidad en Valle Central · +10% dividendo en negocios del Valle.',
    prosperityGain: 80
  },
  {
    id: 'proj_ensenarua_grua',
    territoryId: 'ensenarua',
    name: 'Grúa Portuaria del Muelle de Ensenarua',
    icon: '⚓',
    desc: 'Permite descargar barcos pesados y agilizar el trueque marítimo con el interior.',
    requirements: [
      { itemId: 'lingote_ferropirita', qty: 2 },
      { itemId: 'eje_carga', qty: 1 }
    ],
    rewardLabel: '+85 Prosperidad en Ensenarua · Desbloquea trueque marítimo preferente.',
    prosperityGain: 85
  },
  {
    id: 'proj_sierra_refugio',
    territoryId: 'sierra_rocio',
    name: 'Refugio de Cartógrafos de la Sierra',
    icon: '🏔️',
    desc: 'Puesto avanzado templado contra el granizo para expediciones a grutas y cumbres.',
    requirements: [
      { itemId: 'placa_obsidiana', qty: 2 },
      { itemId: 'piedra_rocio', qty: 2 }
    ],
    rewardLabel: '+85 Prosperidad en Sierra del Rocío · +20% reputación al explorar la Sierra.',
    prosperityGain: 85
  },
  {
    id: 'proj_cerros_estacion',
    territoryId: 'cerros_aridos',
    name: 'Estación de Dunas de Don Tomás',
    icon: '🏜️',
    desc: 'Taller de refrigeración y suspensiones en el corazón de las dunas áridas.',
    requirements: [
      { itemId: 'suspension_4x4', qty: 1 },
      { itemId: 'aguamarina', qty: 2 }
    ],
    rewardLabel: '+90 Prosperidad en Cerros Áridos · Desbloquea trueque árido preferente.',
    prosperityGain: 90
  }
];

// Planes de producción diaria para negocios/propiedades (siempre consumen insumos reales -> 0 producción gratis)
const BUSINESS_PRODUCTION_PLANS = {
  forjador:    { inputId: 'pirita_dorada',      inputQty: 2, outputId: 'lingote_ferropirita', outputQty: 1, dividend: 22, label: 'Forja Vecinal' },
  constructor: { inputId: 'obsidiana_volcanica',inputQty: 1, outputId: 'placa_obsidiana',     outputQty: 1, dividend: 24, extraInputId: 'cuarzo_cristalino', extraInputQty: 1, label: 'Taller de Obra' },
  mercader:    { inputId: 'piedra_rocio',       inputQty: 2, outputId: 'lingote_ferropirita', outputQty: 1, dividend: 20, label: 'Casa de Intercambio' },
  guia:        { inputId: 'ambar_solar',        inputQty: 1, outputId: 'nucleo_solar',        outputQty: 1, dividend: 26, extraInputId: 'aguamarina', extraInputQty: 1, label: 'Posta de Expedición' },
  default:     { inputId: 'pirita_dorada',      inputQty: 2, outputId: 'lingote_ferropirita', outputQty: 1, dividend: 18, label: 'Cooperativa de Barrio' }
};

// Pactos de trueque entre comercios y regiones (1:1 diario, sin imprimir dinero -> 0 exploits)
export const TRADE_PACTS = [
  {
    id: 'pact_valle_ensenarua',
    name: 'Pacto Valle ↔ Muelle de Ensenarua',
    fromTerritory: 'valle_central',
    toTerritory: 'ensenarua',
    giveId: 'pirita_dorada',
    receiveId: 'aguamarina',
    minBusinesses: 1,
    desc: 'Intercambia 1× Pirita Dorada por 1× Agua-marina una vez al día con el puerto.'
  },
  {
    id: 'pact_cerros_sierra',
    name: 'Pacto Cerros Áridos ↔ Sierra del Rocío',
    fromTerritory: 'cerros_aridos',
    toTerritory: 'sierra_rocio',
    giveId: 'obsidiana_volcanica',
    receiveId: 'cuarzo_cristalino',
    minBusinesses: 2,
    desc: 'Intercambia 1× Obsidiana Volcánica por 1× Cuarzo Cristalino una vez al día.'
  },
  {
    id: 'pact_taller_puerto',
    name: 'Pacto de Aleaciones ↔ Grutas del Norte',
    fromTerritory: 'valle_central',
    toTerritory: 'sierra_rocio',
    giveId: 'lingote_ferropirita',
    receiveId: 'amatista_bio',
    minBusinesses: 3,
    desc: 'Intercambia 1× Lingote de Ferropirita por 1× Amatista Bioluminiscente una vez al día.'
  }
];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function defaultState() {
  const prosperity = {};
  for (const t of TERRITORIES) prosperity[t.id] = 0;
  const projectProgress = {};
  for (const p of NEIGHBORHOOD_PROJECTS) {
    const contributed = {};
    for (const req of p.requirements) contributed[req.itemId] = 0;
    projectProgress[p.id] = { contributed, completed: false, completedDay: -1 };
  }
  return {
    version: 1,
    specialization: 'herrero', // 'minero' | 'herrero' | 'mecanico'
    lastSpecChangeDay: -1,
    prosperity,
    projectProgress,
    businessCycles: {},   // houseId -> { lastSuppliedDay, readyDay, outputId, outputQty, dividend, claimed, territoryId }
    pactLastUsedDay: {},  // pactId -> dayIndex
    totalContributions: 0,
    totalBusinessHarvests: 0,
    contributionLog: []   // eventos discretos { projectId, itemId, qty, day } (preparado para Fase 4 MMO)
  };
}

export class SocietyNetworkSystem {
  constructor(options = {}) {
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.coreEconomy = options.coreEconomy || null;
    this.livingTerritory = options.livingTerritory || null;
    this.getBusinesses = options.getBusinesses || (() => []);
    this.getDayIndex = options.getDayIndex || (() => 0);
    this.awardDraccoins = options.awardDraccoins || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onProjectCompleted = options.onProjectCompleted || (() => {});

    this.state = this.load();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        return this._mergeState(raw);
      }
    } catch (e) { /* noop */ }
    return defaultState();
  }

  _mergeState(raw) {
    const base = defaultState();
    const projectProgress = { ...base.projectProgress };
    if (raw.projectProgress && typeof raw.projectProgress === 'object') {
      for (const p of NEIGHBORHOOD_PROJECTS) {
        const rp = raw.projectProgress[p.id];
        if (!rp) continue;
        projectProgress[p.id] = {
          contributed: { ...base.projectProgress[p.id].contributed, ...(rp.contributed || {}) },
          completed: !!rp.completed,
          completedDay: Number.isFinite(rp.completedDay) ? rp.completedDay : -1
        };
      }
    }
    return {
      ...base,
      ...raw,
      specialization: PLAYER_SPECIALIZATIONS[raw.specialization] ? raw.specialization : 'herrero',
      prosperity: { ...base.prosperity, ...(raw.prosperity || {}) },
      projectProgress,
      businessCycles: raw.businessCycles && typeof raw.businessCycles === 'object' ? JSON.parse(JSON.stringify(raw.businessCycles)) : {},
      pactLastUsedDay: raw.pactLastUsedDay && typeof raw.pactLastUsedDay === 'object' ? { ...raw.pactLastUsedDay } : {},
      contributionLog: Array.isArray(raw.contributionLog) ? raw.contributionLog.slice(-30) : []
    };
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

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
    this.state = this._mergeState(snapshot);
    this.save();
  }

  // ---------------- 1. Especialización Profesional del Jugador ----------------
  getSpecialization() {
    return PLAYER_SPECIALIZATIONS[this.state.specialization] || PLAYER_SPECIALIZATIONS.herrero;
  }

  setSpecialization(specId) {
    if (!PLAYER_SPECIALIZATIONS[specId]) return { ok: false, reason: 'Especialización inválida.' };
    if (this.state.specialization === specId) return { ok: true, unchanged: true };
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    if (this.state.lastSpecChangeDay === day) {
      return { ok: false, reason: 'Ya cambiaste de gremio hoy. Vuelve mañana si deseas cambiar de especialización.' };
    }
    this.state.specialization = specId;
    this.state.lastSpecChangeDay = day;
    this.save();
    const meta = PLAYER_SPECIALIZATIONS[specId];
    this.onToast(`${meta.icon} Especialización: ${meta.title}`, meta.perk);
    return { ok: true, specialization: meta };
  }

  // ---------------- 2. Prosperidad de Barrios ----------------
  getProsperity(territoryId) {
    return Math.max(0, Math.floor(Number(this.state.prosperity[territoryId]) || 0));
  }

  getNeighborhoodStage(territoryId) {
    const val = this.getProsperity(territoryId);
    let best = NEIGHBORHOOD_STAGES[0];
    for (const s of NEIGHBORHOOD_STAGES) {
      if (val >= s.minProsperity) best = s;
    }
    const next = NEIGHBORHOOD_STAGES.find((s) => s.minProsperity > val) || null;
    return { ...best, prosperity: val, nextMin: next ? next.minProsperity : null, nextName: next ? next.name : null };
  }

  addProsperity(territoryId, amount) {
    if (!territoryId || amount <= 0) return 0;
    const prev = this.getNeighborhoodStage(territoryId);
    const mult = this.state.specialization === 'minero' ? 1.10 : 1.0;
    const gain = Math.max(1, Math.round(amount * mult));
    this.state.prosperity[territoryId] = Math.min(300, this.getProsperity(territoryId) + gain);
    const next = this.getNeighborhoodStage(territoryId);
    if (next.level > prev.level) {
      const t = TERRITORIES.find((x) => x.id === territoryId);
      this.onToast(`🏘️ ¡${next.name}!`, `${t ? t.shortName : territoryId} evolucionó gracias a tus negocios y obras comunitarias.`);
    }
    this.save();
    return gain;
  }

  // ---------------- 3. Propiedades y Negocios Vivos (Abastecer hoy -> Recoger mañana) ----------------
  getManagedProperties() {
    const rawBiz = this.getBusinesses() || [];
    const list = rawBiz.map((b) => {
      const terr = this.livingTerritory ? this.livingTerritory.territoryAt(b.x || 0, b.z || 0) : TERRITORIES[0];
      return {
        houseId: b.houseId || b.id,
        name: b.customName || 'Comercio Vecinal',
        ownerName: b.ownerName || 'Vecino socio',
        type: b.type || 'default',
        territoryId: terr.id,
        territoryName: terr.shortName,
        x: b.x || 0,
        z: b.z || 0
      };
    });
    // Garantiza al menos el Taller Cooperativo Base en Valle Central para que todo jugador pueda probar el ciclo
    if (!list.some((p) => p.houseId === 'coop_base_valle')) {
      list.unshift({
        houseId: 'coop_base_valle',
        name: 'Taller Cooperativo de la Plaza',
        ownerName: 'Sofía Almaraz y Gremio Local',
        type: 'forjador',
        territoryId: 'valle_central',
        territoryName: 'Valle Central',
        x: 9.5,
        z: -7.5,
        isBaseCoop: true
      });
    }
    return list;
  }

  getPlanForProperty(prop) {
    return BUSINESS_PRODUCTION_PLANS[prop && prop.type] || BUSINESS_PRODUCTION_PLANS.default;
  }

  getBusinessCycleStatus(prop) {
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    const cyc = this.state.businessCycles[prop.houseId] || null;
    const plan = this.getPlanForProperty(prop);
    if (!cyc || cyc.claimed) {
      const alreadyToday = !!(cyc && cyc.lastSuppliedDay === day);
      return { state: alreadyToday ? 'cooldown' : 'idle', plan, cycle: cyc };
    }
    if (day >= cyc.readyDay) {
      return { state: 'ready', plan, cycle: cyc };
    }
    return { state: 'working', plan, cycle: cyc, daysLeft: Math.max(1, cyc.readyDay - day) };
  }

  // Abastece una propiedad con insumos reales del inventario (1 vez/día/negocio -> produce al día siguiente!)
  supplyProperty(houseId) {
    const prop = this.getManagedProperties().find((p) => p.houseId === houseId);
    if (!prop) return { ok: false, reason: 'Propiedad no encontrada.' };
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    const status = this.getBusinessCycleStatus(prop);
    if (status.state === 'working') return { ok: false, reason: 'Esta propiedad ya está produciendo tu lote para mañana.' };
    if (status.state === 'ready') return { ok: false, reason: 'Recoge primero la producción lista de esta propiedad.' };
    if (status.state === 'cooldown') return { ok: false, reason: 'Esta propiedad ya operó hoy. Vuelve mañana.' };

    const plan = status.plan;
    if (!this.coreEconomy) return { ok: false, reason: 'Núcleo económico no disponible.' };
    const hasMain = this.coreEconomy.getQty(plan.inputId) >= plan.inputQty;
    const hasExtra = !plan.extraInputId || this.coreEconomy.getQty(plan.extraInputId) >= (plan.extraInputQty || 1);
    if (!hasMain || !hasExtra) {
      const need1 = `${plan.inputQty}× ${ECONOMY_ITEMS[plan.inputId].name}`;
      const need2 = plan.extraInputId ? ` + ${plan.extraInputQty || 1}× ${ECONOMY_ITEMS[plan.extraInputId].name}` : '';
      return { ok: false, reason: `Te faltan insumos para abastecer ${prop.name}: ${need1}${need2}.` };
    }

    // Consumo real de insumos
    this.coreEconomy.consumeItem(plan.inputId, plan.inputQty);
    if (plan.extraInputId) this.coreEconomy.consumeItem(plan.extraInputId, plan.extraInputQty || 1);

    const smithDivMult = this.state.specialization === 'herrero' ? 1.15 : 1.0;
    const projDone = this.isProjectCompletedForTerritory(prop.territoryId);
    const projMult = (projDone && prop.territoryId === 'valle_central') ? 1.10 : 1.0;
    const dividend = Math.round(plan.dividend * smithDivMult * projMult);

    this.state.businessCycles[prop.houseId] = {
      lastSuppliedDay: day,
      readyDay: day + 1,
      outputId: plan.outputId,
      outputQty: plan.outputQty,
      dividend,
      claimed: false,
      territoryId: prop.territoryId
    };
    this.addProsperity(prop.territoryId, 12);
    if (this.livingTerritory) {
      this.livingTerritory.addReputation(prop.territoryId, 10, `Abasteciste ${prop.name}`);
    }
    this.save();
    this.onToast(
      `📦 ${prop.name} abastecido`,
      `Producirá ${plan.outputQty}× ${ECONOMY_ITEMS[plan.outputId].name} (+${dividend} D) al amanecer del Día ${day + 2}.`
    );
    return { ok: true, readyDay: day + 1, outputId: plan.outputId, dividend };
  }

  // Recoge la producción del día siguiente
  claimPropertyProduction(houseId) {
    const prop = this.getManagedProperties().find((p) => p.houseId === houseId);
    if (!prop) return { ok: false, reason: 'Propiedad no encontrada.' };
    const status = this.getBusinessCycleStatus(prop);
    if (status.state !== 'ready') return { ok: false, reason: 'La producción aún no está lista (vuelve al día siguiente).' };

    const cyc = status.cycle;
    cyc.claimed = true;
    this.state.totalBusinessHarvests = (this.state.totalBusinessHarvests || 0) + 1;
    if (this.coreEconomy) {
      this.coreEconomy.addItem(cyc.outputId, cyc.outputQty, `Producción · ${prop.name}`);
      const xpSpec = this.state.specialization === 'herrero' ? 14 : 10;
      this.coreEconomy.addProfessionXp('herrero', xpSpec);
    }
    this.awardDraccoins(cyc.dividend);
    this.addProsperity(cyc.territoryId, 10);
    this.save();
    const outItem = ECONOMY_ITEMS[cyc.outputId];
    this.onToast(
      `✨ Producción recogida · ${prop.name}`,
      `+${cyc.outputQty}× ${outItem.icon} ${outItem.name} y +${cyc.dividend} D de dividendo vecinal.`
    );
    return { ok: true, outputItem: outItem, outputQty: cyc.outputQty, dividend: cyc.dividend };
  }

  // ---------------- 4. Proyectos Cooperativos de Barrio ----------------
  isProjectCompletedForTerritory(territoryId) {
    const proj = NEIGHBORHOOD_PROJECTS.find((p) => p.territoryId === territoryId);
    return !!(proj && this.state.projectProgress[proj.id] && this.state.projectProgress[proj.id].completed);
  }

  contributeToProject(projectId, itemId) {
    const proj = NEIGHBORHOOD_PROJECTS.find((p) => p.id === projectId);
    if (!proj) return { ok: false, reason: 'Proyecto no encontrado.' };
    const prog = this.state.projectProgress[proj.id];
    if (!prog || prog.completed) return { ok: false, reason: 'Esta obra comunitaria ya está terminada.' };
    const req = proj.requirements.find((r) => r.itemId === itemId);
    if (!req) return { ok: false, reason: 'Este proyecto no necesita ese material.' };
    const cur = prog.contributed[itemId] || 0;
    if (cur >= req.qty) return { ok: false, reason: `Ya se completó el aporte de ${ECONOMY_ITEMS[itemId].name}.` };
    if (!this.coreEconomy || !this.coreEconomy.consumeItem(itemId, 1)) {
      return { ok: false, reason: `No tienes 1× ${ECONOMY_ITEMS[itemId].name} en tu inventario.` };
    }

    const day = Math.floor(Number(this.getDayIndex()) || 0);
    prog.contributed[itemId] = cur + 1;
    this.state.totalContributions = (this.state.totalContributions || 0) + 1;
    this.state.contributionLog.push({ projectId: proj.id, itemId, qty: 1, day });
    if (this.state.contributionLog.length > 30) this.state.contributionLog.shift();

    const repBoost = this.state.specialization === 'mecanico' ? 22 : 18;
    if (this.livingTerritory) {
      this.livingTerritory.addReputation(proj.territoryId, repBoost, `Aportaste ${ECONOMY_ITEMS[itemId].name} a ${proj.name}`);
    }
    this.addProsperity(proj.territoryId, 15);

    // ¿Quedó completada toda la obra?
    const allDone = proj.requirements.every((r) => (prog.contributed[r.itemId] || 0) >= r.qty);
    let justCompleted = false;
    if (allDone) {
      prog.completed = true;
      prog.completedDay = day;
      justCompleted = true;
      this.addProsperity(proj.territoryId, proj.prosperityGain);
      if (this.livingTerritory) {
        this.livingTerritory.addReputation(proj.territoryId, 45, `Completaste la obra comunitaria: ${proj.name}`);
      }
      this.onToast(`${proj.icon} ¡Obra Comunitaria Completada!`, `${proj.name} ahora transforma el barrio: ${proj.rewardLabel}`);
      this.onProjectCompleted(proj);
    } else {
      this.onToast(`🧱 Aporte registrado · ${proj.name}`, `Entregaste 1× ${ECONOMY_ITEMS[itemId].name} (${prog.contributed[itemId]}/${req.qty}).`);
    }
    this.save();
    return { ok: true, justCompleted, contributed: prog.contributed[itemId], needed: req.qty };
  }

  // ---------------- 5. Pactos Comerciales (Trueque 1:1 diario entre comercios) ----------------
  executeTradePact(pactId) {
    const pact = TRADE_PACTS.find((p) => p.id === pactId);
    if (!pact) return { ok: false, reason: 'Pacto no encontrado.' };
    const bizCount = this.getManagedProperties().length;
    if (bizCount < pact.minBusinesses) {
      return { ok: false, reason: `Requiere al menos ${pact.minBusinesses} negocios/propiedades activas (tienes ${bizCount}).` };
    }
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    if (this.state.pactLastUsedDay[pact.id] === day) {
      return { ok: false, reason: 'Ya usaste este pacto comercial hoy. Vuelve mañana.' };
    }
    if (!this.coreEconomy || !this.coreEconomy.consumeItem(pact.giveId, 1)) {
      return { ok: false, reason: `Necesitas 1× ${ECONOMY_ITEMS[pact.giveId].name} para este intercambio.` };
    }
    this.state.pactLastUsedDay[pact.id] = day;
    this.coreEconomy.addItem(pact.receiveId, 1, `Pacto · ${pact.name}`);
    const repGain = this.state.specialization === 'mecanico' ? 14 : 10;
    if (this.livingTerritory) {
      this.livingTerritory.addReputation(pact.toTerritory, repGain, `Completaste trueque en ${pact.name}`);
    }
    this.addProsperity(pact.fromTerritory, 8);
    this.addProsperity(pact.toTerritory, 8);
    this.save();
    this.onToast(
      `🤝 Trueque Completado`,
      `Entregaste 1× ${ECONOMY_ITEMS[pact.giveId].name} → recibiste 1× ${ECONOMY_ITEMS[pact.receiveId].icon} ${ECONOMY_ITEMS[pact.receiveId].name}.`
    );
    return { ok: true, gave: pact.giveId, received: pact.receiveId };
  }

  // ---------------- UI integrada (6.ª pestaña "🏘️ Sociedad y Barrios" dentro de [7]) ----------------
  renderSocietyTabHtml() {
    const spec = this.getSpecialization();
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    const props = this.getManagedProperties();

    const specBtns = Object.values(PLAYER_SPECIALIZATIONS).map((sp) => `
      <button type="button" class="hk-eco-tab ${sp.id === spec.id ? 'active' : ''}" data-soc-spec="${sp.id}">
        ${sp.icon} ${esc(sp.title)}
      </button>
    `).join('');

    const propsHtml = props.map((p) => {
      const st = this.getBusinessCycleStatus(p);
      const plan = st.plan;
      const needText = `${plan.inputQty}× ${ECONOMY_ITEMS[plan.inputId].name}` + (plan.extraInputId ? ` + ${plan.extraInputQty || 1}× ${ECONOMY_ITEMS[plan.extraInputId].name}` : '');
      const outItem = ECONOMY_ITEMS[plan.outputId];
      let actionBtn = '';
      if (st.state === 'ready') {
        actionBtn = `<button type="button" class="hk-eco-btn" data-soc-claim="${esc(p.houseId)}">✨ Recoger ${plan.outputQty}× ${esc(outItem.name)} (+${st.cycle.dividend} D)</button>`;
      } else if (st.state === 'working') {
        actionBtn = `<button type="button" class="hk-eco-btn" disabled>⏳ Produciendo… listo mañana (Día ${st.cycle.readyDay + 1})</button>`;
      } else if (st.state === 'cooldown') {
        actionBtn = `<button type="button" class="hk-eco-btn" disabled>✓ Ciclo de hoy completado (vuelve mañana)</button>`;
      } else {
        const has1 = this.coreEconomy && this.coreEconomy.getQty(plan.inputId) >= plan.inputQty;
        const has2 = !plan.extraInputId || (this.coreEconomy && this.coreEconomy.getQty(plan.extraInputId) >= (plan.extraInputQty || 1));
        actionBtn = `<button type="button" class="hk-eco-btn sell" data-soc-supply="${esc(p.houseId)}" ${has1 && has2 ? '' : 'disabled'}>📦 Abastecer (${esc(needText)})</button>`;
      }
      return `<div class="hk-eco-card ${st.state === 'ready' ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>🏪 ${esc(p.name)}</h4>
          <span class="hk-eco-tag ${st.state === 'ready' ? 'low' : 'mid'}">${esc(p.territoryName)}</span>
        </div>
        <div style="color:#9eb6da;font-size:.67rem;">Socio: <b>${esc(p.ownerName)}</b> · Produce al día siguiente: <b>${plan.outputQty}× ${outItem.icon} ${esc(outItem.name)}</b></div>
        <div class="hk-eco-btns">${actionBtn}</div>
      </div>`;
    }).join('');

    const projectsHtml = NEIGHBORHOOD_PROJECTS.map((proj) => {
      const prog = this.state.projectProgress[proj.id];
      const stage = this.getNeighborhoodStage(proj.territoryId);
      const reqBtns = proj.requirements.map((r) => {
        const cur = prog.contributed[r.itemId] || 0;
        const it = ECONOMY_ITEMS[r.itemId];
        const have = this.coreEconomy ? this.coreEconomy.getQty(r.itemId) : 0;
        const done = cur >= r.qty;
        return `<button type="button" class="hk-eco-btn" data-soc-contrib="${proj.id}|${r.itemId}" ${done || prog.completed || have < 1 ? 'disabled' : ''}>
          ${done ? '✓' : '🧱'} ${it.icon} ${esc(it.name)} (${cur}/${r.qty})
        </button>`;
      }).join('');
      return `<div class="hk-eco-card ${prog.completed ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>${proj.icon} ${esc(proj.name)}</h4>
          <span class="hk-eco-tag ${prog.completed ? 'low' : 'mid'}">${esc(stage.name)} · ${stage.prosperity} Pr.</span>
        </div>
        <div style="color:#bdd0ec;font-size:.7rem;">${esc(proj.desc)}</div>
        <div style="color:#ffd166;font-size:.66rem;">${prog.completed ? '✓ OBRA COMPLETADA · ' : 'Beneficio: '}${esc(proj.rewardLabel)}</div>
        <div class="hk-eco-btns">${reqBtns}</div>
      </div>`;
    }).join('');

    const pactsHtml = TRADE_PACTS.map((pact) => {
      const usedToday = this.state.pactLastUsedDay[pact.id] === day;
      const unlocked = props.length >= pact.minBusinesses;
      const have = this.coreEconomy ? this.coreEconomy.getQty(pact.giveId) : 0;
      const giveIt = ECONOMY_ITEMS[pact.giveId];
      const recIt = ECONOMY_ITEMS[pact.receiveId];
      return `<div class="hk-eco-card ${unlocked && !usedToday && have > 0 ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>🤝 ${esc(pact.name)}</h4>
          <span class="hk-eco-tag mid">${unlocked ? 'Activo' : `Req. ${pact.minBusinesses} negocios`}</span>
        </div>
        <div style="color:#bdd0ec;font-size:.7rem;">${esc(pact.desc)}</div>
        <div class="hk-eco-btns">
          <button type="button" class="hk-eco-btn" data-soc-pact="${pact.id}" ${!unlocked || usedToday || have < 1 ? 'disabled' : ''}>
            ${usedToday ? '✓ Usado hoy (vuelve mañana)' : `Trueque: 1× ${giveIt.icon} → 1× ${recIt.icon}`}
          </button>
        </div>
      </div>`;
    }).join('');

    return `
      <div class="hk-eco-zones" style="flex-direction:column;align-items:flex-start;gap:6px;">
        <div><b style="color:#ffd166;">🎖️ Tu Especialización Gremial:</b> <span style="color:#cfe2ff;">${esc(spec.perk)}</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${specBtns}</div>
      </div>
      <h4 style="color:#7dffae;margin:6px 0 8px;">🏪 Propiedades y Negocios Vivos (${props.length}) · Abastece hoy, recoge mañana</h4>
      <div class="hk-eco-grid" style="margin-bottom:14px;">${propsHtml}</div>
      <h4 style="color:#ffd166;margin:6px 0 8px;">🏗️ Proyectos Cooperativos de Barrio (Obras Permanentes)</h4>
      <div class="hk-eco-grid" style="margin-bottom:14px;">${projectsHtml}</div>
      <h4 style="color:#5ee7ff;margin:6px 0 8px;">🤝 Acuerdos Comerciales entre Comercios (Trueque 1:1 diario)</h4>
      <div class="hk-eco-grid">${pactsHtml}</div>
    `;
  }
}
