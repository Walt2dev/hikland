import { getInstrument, INSTRUMENT_CATALOG } from './instruments.js?v=20261216music';

const STORAGE_KEY = 'hikland_music_shop_v1';

function defaultState() {
  return {
    version: 1,
    researched: {},
    owned: {},
    equipped: null
  };
}

export class MusicShopSystem {
  constructor(options = {}) {
    this.storageKey = options.storageKey || STORAGE_KEY;
    this.state = this.load();
    if (this.state.equipped && !this.state.owned[this.state.equipped]) this.state.equipped = null;
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object') return defaultState();
      return {
        version: 1,
        researched: raw.researched && typeof raw.researched === 'object' ? raw.researched : {},
        owned: raw.owned && typeof raw.owned === 'object' ? raw.owned : {},
        equipped: typeof raw.equipped === 'string' ? raw.equipped : null
      };
    } catch (e) {
      return defaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
      return true;
    } catch (e) {
      return false;
    }
  }

  isResearched(id) {
    return !!this.state.researched[id];
  }

  research(id) {
    if (!getInstrument(id)) return false;
    if (this.state.researched[id]) return false;
    this.state.researched[id] = true;
    this.save();
    return true;
  }

  isOwned(id) {
    return !!this.state.owned[id];
  }

  buy(id) {
    const item = getInstrument(id);
    if (!item || this.state.owned[id]) return null;
    this.state.owned[id] = Date.now();
    this.save();
    return item;
  }

  equip(id) {
    if (!this.isOwned(id)) return null;
    const item = getInstrument(id);
    if (!item) return null;
    this.state.equipped = id;
    this.save();
    return item;
  }

  unequip() {
    this.state.equipped = null;
    this.save();
  }

  get equippedId() {
    return this.state.equipped || null;
  }

  get equippedItem() {
    return this.state.equipped ? getInstrument(this.state.equipped) : null;
  }

  ownedList() {
    return INSTRUMENT_CATALOG.filter((item) => this.state.owned[item.id]);
  }

  researchedList() {
    return INSTRUMENT_CATALOG.filter((item) => this.state.researched[item.id]);
  }

  summary() {
    return {
      catalog: INSTRUMENT_CATALOG.length,
      researched: Object.keys(this.state.researched).length,
      owned: Object.keys(this.state.owned).length,
      equipped: this.state.equipped
    };
  }
}
