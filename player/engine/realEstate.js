// realEstate.js - Progreso del modo inmobiliario y fantasmas.
const PROGRESS_PREFIX = 'hikland_realestate_v1_';
const RALLY_UNLOCK_KEY = 'hikland_rally_villa_unlocked';
export const MAX_HOUSES = 100; // Casas comunes de comercio en todo el mundo
export const MEMORY_HOUSES_TARGET = 12; // Las 12 Casas-Memoria que desbloquean Villa Hikland
export const MAX_NPCS = 100;
export const SALE_PRICE = 150;

function hashString(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

export function npcKey(npc) {
  if (!npc) return '';
  if (npc.storyId) return 'story:' + npc.storyId;
  if (npc.loreId) return 'lore:' + npc.loreId;
  return 'npc:' + (npc.name || 'Vecino') + ':' + (npc.role || '') + ':'
    + Math.round(npc.x || 0) + ':' + Math.round(npc.z || 0);
}

function defaultProgress() {
  return {
    version: 1,
    houses: {},
    houseOrder: [],
    npcs: {},
    npcOrder: [],
    ghosts: {},
    ghostOrder: [],
    captured: [],
    sales: 0,
    rallyUnlocked: false
  };
}

export class RealEstateSystem {
  constructor(options = {}) {
    this.seed = options.seed || 'marcopolo';
    this.onSale = options.onSale || null;
    this.onChange = options.onChange || null;
    this.onUnlock = options.onUnlock || null;
    this.progress = this.load();
    if (this.progress.rallyUnlocked) this.setGlobalUnlock();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_PREFIX + this.seed) || 'null');
      if (!raw || typeof raw !== 'object') return defaultProgress();
      const base = defaultProgress();
      const progress = { ...base, ...raw };
      progress.houses = raw.houses && typeof raw.houses === 'object' ? raw.houses : {};
      progress.npcs = raw.npcs && typeof raw.npcs === 'object' ? raw.npcs : {};
      progress.ghosts = raw.ghosts && typeof raw.ghosts === 'object' ? raw.ghosts : {};
      progress.houseOrder = Array.isArray(raw.houseOrder) ? raw.houseOrder : [];
      progress.npcOrder = Array.isArray(raw.npcOrder) ? raw.npcOrder : [];
      progress.ghostOrder = Array.isArray(raw.ghostOrder) ? raw.ghostOrder : [];
      progress.captured = Array.isArray(raw.captured) ? raw.captured.filter((id) => progress.ghosts[id] && progress.ghosts[id].status === 'captured') : [];
      for (const id of progress.ghostOrder) {
        const g = progress.ghosts[id];
        if (g && g.status === 'captured' && !progress.captured.includes(id)) {
          progress.captured.push(id);
        }
      }
      progress.sales = Number(progress.sales) || 0;
      progress.rallyUnlocked = !!progress.rallyUnlocked;
      return progress;
    } catch (e) {
      return defaultProgress();
    }
  }

  save() {
    try {
      localStorage.setItem(PROGRESS_PREFIX + this.seed, JSON.stringify(this.progress));
    } catch (e) {
      /* sin espacio: el progreso se mantiene en memoria */
    }
    if (this.onChange) this.onChange();
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.progress));
  }

  resetToDefault() {
    this.progress = defaultProgress();
    this.save();
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      this.resetToDefault();
      return;
    }
    const base = defaultProgress();
    this.progress = {
      ...base,
      ...snapshot,
      houses: snapshot.houses && typeof snapshot.houses === 'object' ? snapshot.houses : {},
      npcs: snapshot.npcs && typeof snapshot.npcs === 'object' ? snapshot.npcs : {},
      ghosts: snapshot.ghosts && typeof snapshot.ghosts === 'object' ? snapshot.ghosts : {},
      houseOrder: Array.isArray(snapshot.houseOrder) ? snapshot.houseOrder : [],
      npcOrder: Array.isArray(snapshot.npcOrder) ? snapshot.npcOrder : [],
      ghostOrder: Array.isArray(snapshot.ghostOrder) ? snapshot.ghostOrder : [],
      captured: Array.isArray(snapshot.captured) ? snapshot.captured : [],
      sales: Number(snapshot.sales) || 0,
      rallyUnlocked: !!snapshot.rallyUnlocked
    };
    if (this.progress.rallyUnlocked) this.setGlobalUnlock();
    this.save();
  }

  setGlobalUnlock() {
    try { localStorage.setItem(RALLY_UNLOCK_KEY, '1'); } catch (e) { /* noop */ }
  }

  // Reconciliación 12 vs 100: Villa Hikland se desbloquea al completar las 12 Casas-Memoria
  // (las demás casas siguen disponibles como casas comunes de comercio).
  unlockVillaByMemoryHouses() {
    if (this.progress.rallyUnlocked) return false;
    this.progress.rallyUnlocked = true;
    this.setGlobalUnlock();
    this.save();
    if (this.onUnlock) this.onUnlock();
    return true;
  }

  get soldCount() {
    return this.progress.houseOrder.filter((id) => {
      const h = this.progress.houses[id];
      return h && (h.status === 'sold' || h.status === 'paid');
    }).length;
  }

  get clearedCount() {
    return this.progress.houseOrder.length;
  }

  get availableCount() {
    return this.progress.houseOrder.filter((id) => this.progress.houses[id] && this.progress.houses[id].status === 'available').length;
  }

  get capturedCount() {
    return this.progress.captured.length;
  }

  getCapturedCount() {
    return this.progress.captured.length;
  }

  getHouse(id) {
    return this.progress.houses[id] || null;
  }

  getNpcRecord(npcOrId) {
    const id = typeof npcOrId === 'string' ? npcOrId : npcKey(npcOrId);
    return this.progress.npcs[id] || null;
  }

  canClearHouse(key) {
    if (!key) return false;
    if (this.progress.houses[key]) return false;
    return this.progress.houseOrder.length < MAX_HOUSES;
  }

  addGhost(ghost) {
    if (!ghost || !ghost.id) return null;
    let id = String(ghost.id);
    if (this.progress.ghosts[id]) {
      const existing = this.progress.ghosts[id];
      if (existing.status === 'captured') {
        if (!this.progress.captured.includes(id)) {
          this.progress.captured.push(id);
          this.save();
        }
        return existing;
      }
      // Si el ID coincide con un registro ya entregado de otra sesión, crea un ID único nuevo
      id = id + '_' + Date.now().toString(36) + '_' + this.progress.ghostOrder.length;
    }
    const record = {
      id,
      latinName: ghost.latinName || 'Spiritus Anonimus',
      breed: ghost.breed || ghost.latinName || 'Espíritu',
      species: ghost.species || 'Espíritu',
      fact: ghost.fact || '',
      form: ghost.form || null,
      originHouseId: ghost.originHouseId || null,
      capturedAt: ghost.capturedAt || Date.now(),
      status: 'captured',
      deliveredTo: null
    };
    this.progress.ghosts[id] = record;
    this.progress.ghostOrder.push(id);
    this.progress.captured.push(id);
    this.save();
    return record;
  }

  peekCaptured() {
    const id = this.progress.captured[0];
    return id ? (this.progress.ghosts[id] || null) : null;
  }

  consumeCapturedGhost() {
    const id = this.progress.captured.shift();
    if (!id) return null;
    const ghost = this.progress.ghosts[id] || null;
    if (ghost) ghost.status = 'carried';
    this.save();
    return ghost;
  }

  addPet(pet) {
    if (!pet || !pet.id) return null;
    let id = String(pet.id);
    if (this.progress.ghosts[id]) {
      const existing = this.progress.ghosts[id];
      if (existing.status === 'captured') {
        if (!this.progress.captured.includes(id)) {
          this.progress.captured.push(id);
          this.save();
        }
        return existing;
      }
      // Evita perder mascotas recién rescatadas si el ID coincide con una sesión previa
      id = id + '_' + Date.now().toString(36) + '_' + this.progress.ghostOrder.length;
    }
    const record = {
      id,
      latinName: pet.breed || 'Mascota',
      breed: pet.breed || 'Mascota',
      species: pet.species || '',
      fact: pet.fact || '',
      photoId: pet.photoId || null,
      originHouseId: null,
      capturedAt: pet.capturedAt || Date.now(),
      status: 'captured',
      deliveredTo: null
    };
    this.progress.ghosts[id] = record;
    this.progress.ghostOrder.push(id);
    this.progress.captured.push(id);
    this.save();
    return record;
  }

  consumePet() {
    return this.consumeCapturedGhost();
  }

  payHouse(houseId) {
    const house = this.getHouse(houseId);
    if (!house || house.status !== 'available') return null;
    house.status = 'paid';
    house.soldAt = Date.now();
    this.progress.sales += 1;
    // Nota de diseño (Alma v2): Villa Hikland se desbloquea al completar las 12 Casas-Memoria;
    // las demás ventas corresponden a casas comunes de comercio.
    this.save();
    return house;
  }

  registerHouse(feature, ghost) {
    if (!feature || !feature.key) return null;
    if (!this.canClearHouse(feature.key)) return null;
    const index = this.progress.houseOrder.length;
    const house = {
      id: feature.key,
      name: 'Casa ' + (index + 1),
      x: Number(feature.x) || 0,
      z: Number(feature.z) || 0,
      w: Number(feature.w) || 0,
      d: Number(feature.d) || 0,
      h: Number(feature.h) || 0,
      kind: feature.kind || 'building',
      status: 'available',
      ghostId: ghost ? ghost.id : null,
      petBreed: ghost ? (ghost.breed || ghost.latinName || null) : null,
      petSpecies: ghost ? (ghost.species || '') : '',
      buyerNpcId: null,
      photoId: null,
      review: null,
      attempts: 0,
      soldAt: null
    };
    this.progress.houses[house.id] = house;
    this.progress.houseOrder.push(house.id);
    if (ghost) {
      ghost.status = 'delivered';
      ghost.deliveredTo = house.id;
    }
    this.assignWaitingNpc();
    this.save();
    return house;
  }

  registerNpc(npc) {
    if (!npc) return null;
    const id = npcKey(npc);
    if (this.progress.npcs[id]) return this.progress.npcs[id];
    if (this.progress.npcOrder.length >= MAX_NPCS) return null;
    const record = {
      id,
      name: npc.name || 'Vecino',
      role: npc.role || '',
      houseId: null,
      attempts: 0,
      sold: false,
      firstSeenAt: Date.now()
    };
    this.progress.npcs[id] = record;
    this.progress.npcOrder.push(id);
    this.assignHouseToNpc(record);
    this.save();
    return record;
  }

  assignHouseToNpc(npc) {
    if (!npc || npc.houseId || npc.sold) return null;
    const house = this.progress.houseOrder
      .map((id) => this.progress.houses[id])
      .find((item) => item && item.status === 'available' && !item.buyerNpcId);
    if (!house) return null;
    house.buyerNpcId = npc.id;
    npc.houseId = house.id;
    return house;
  }

  assignWaitingNpc() {
    const npc = this.progress.npcOrder
      .map((id) => this.progress.npcs[id])
      .find((item) => item && !item.houseId && !item.sold);
    if (npc) this.assignHouseToNpc(npc);
  }

  getNpcHouse(npcOrId) {
    const npc = this.getNpcRecord(npcOrId);
    if (!npc || !npc.houseId) return null;
    return this.getHouse(npc.houseId);
  }

  nearestHouse(x, z, maxDistance, statuses = ['available']) {
    let best = null;
    let bestDistance = maxDistance;
    for (const id of this.progress.houseOrder) {
      const house = this.progress.houses[id];
      if (!house || !statuses.includes(house.status)) continue;
      const distance = Math.hypot(house.x - x, house.z - z);
      if (distance < bestDistance) {
        best = house;
        bestDistance = distance;
      }
    }
    return best;
  }

  tagPhoto(item, x, z) {
    if (!item) return null;
    const house = this.nearestHouse(x, z, 35, ['available']);
    if (!house) return null;
    item.kind = 'house';
    item.houseId = house.id;
    item.houseName = house.name;
    item.title = 'Foto de ' + house.name;
    return house;
  }

  evaluate(npcId, houseId, review, photoId) {
    const npc = this.getNpcRecord(npcId);
    const house = this.getHouse(houseId);
    if (!npc || !house) return { ok: false, reason: 'No encuentro la casa o al comprador.' };
    if (npc.sold) return { ok: false, reason: 'Ya compraste una casa conmigo.' };
    if (house.status === 'sold') return { ok: false, reason: 'Esta casa ya está vendida.' };
    if (house.buyerNpcId && house.buyerNpcId !== npc.id) {
      return { ok: false, reason: 'Esa casa ya tiene otro comprador interesado.' };
    }
    if (!photoId) return { ok: false, reason: 'Necesito una foto de la casa para evaluar la reseña.' };

    const text = String(review || '').trim();
    if (text.length < 20) return { ok: false, reason: 'La reseña es demasiado corta. Escribe al menos 20 caracteres.' };
    if (!/(casa|hogar|vivienda)/i.test(text)) {
      return { ok: false, reason: 'La reseña debe mencionar la casa, el hogar o la vivienda.' };
    }

    npc.attempts = (npc.attempts || 0) + 1;
    const extra = Math.min(0.15, Math.max(0, text.length - 20) / 300);
    const chance = Math.min(0.92, 0.35 + (npc.attempts - 1) * 0.2 + extra);
    const roll = hashString(npc.id + '|' + house.id + '|' + npc.attempts + '|' + text.length);

    if (roll > chance) {
      this.save();
      return {
        ok: false,
        reason: 'No me convence la reseña. Intenta describir mejor la casa (intento ' + npc.attempts + ').',
        attempts: npc.attempts
      };
    }

    house.status = 'sold';
    house.buyerNpcId = npc.id;
    house.photoId = photoId;
    house.review = text;
    house.soldAt = Date.now();
    house.attempts = npc.attempts;
    npc.sold = true;
    this.progress.sales += 1;
    // Nota de diseño (Alma v2): Villa Hikland se desbloquea al completar las 12 Casas-Memoria;
    // las demás ventas corresponden a casas comunes de comercio.
    this.save();
    const sale = {
      house,
      npc,
      price: SALE_PRICE,
      total: this.progress.sales,
      unlocked: this.progress.rallyUnlocked
    };
    if (this.onSale) this.onSale(sale);
    return { ok: true, sale, house, npc, price: SALE_PRICE, total: this.progress.sales };
  }

  getSummary() {
    return {
      sold: this.soldCount,
      cleared: this.clearedCount,
      available: this.availableCount,
      captured: this.capturedCount,
      npcs: this.progress.npcOrder.length,
      houses: this.progress.houseOrder.length,
      totalHouses: MAX_HOUSES,
      memoryHousesTarget: MEMORY_HOUSES_TARGET,
      totalNpcs: MAX_NPCS,
      rallyUnlocked: this.progress.rallyUnlocked
    };
  }

  getCollections() {
    return {
      houses: this.progress.houseOrder.map((id) => this.progress.houses[id]).filter(Boolean),
      ghosts: this.progress.ghostOrder.map((id) => this.progress.ghosts[id]).filter(Boolean),
      npcs: this.progress.npcOrder.map((id) => this.progress.npcs[id]).filter(Boolean)
    };
  }
}
