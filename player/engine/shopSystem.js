const DEFAULT_KEY = 'hikland_shops_v1';

function defaultState() {
  return {
    version: 1,
    owned: {},
    researched: {},
    counts: {},
    unlocked: {},
    equipped: null
  };
}

export class ShopSystem {
  constructor(options = {}) {
    this.storageKey = options.storageKey || DEFAULT_KEY;
    this.state = this.load();
    if (this.state.equipped && !this.state.owned[this.state.equipped]) this.state.equipped = null;
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object') return defaultState();
      const pick = (obj) => (obj && typeof obj === 'object' ? obj : {});
      return {
        version: 1,
        owned: pick(raw.owned),
        researched: pick(raw.researched),
        counts: pick(raw.counts),
        unlocked: pick(raw.unlocked),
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

  isOwned(id) {
    return !!this.state.owned[id];
  }

  isResearched(id) {
    return !!this.state.researched[id];
  }

  research(id) {
    if (this.state.researched[id]) return false;
    this.state.researched[id] = true;
    this.save();
    return true;
  }

  buy(id) {
    if (this.state.owned[id]) return false;
    this.state.owned[id] = Date.now();
    this.save();
    return true;
  }

  count(id) {
    return Math.max(0, Number(this.state.counts[id]) || 0);
  }

  addCount(id, amount = 1) {
    this.state.counts[id] = this.count(id) + Math.max(0, Math.round(amount));
    this.save();
    return this.state.counts[id];
  }

  useCount(id, amount = 1) {
    const next = Math.max(0, this.count(id) - Math.max(0, Math.round(amount)));
    this.state.counts[id] = next;
    this.save();
    return next;
  }

  isUnlocked(id) {
    return !!this.state.unlocked[id];
  }

  unlock(id) {
    if (this.state.unlocked[id]) return false;
    this.state.unlocked[id] = true;
    this.save();
    return true;
  }

  ownedList(ids) {
    if (!Array.isArray(ids)) return [];
    return ids.filter((id) => this.state.owned[id]);
  }

  summary() {
    return {
      owned: Object.keys(this.state.owned).length,
      researched: Object.keys(this.state.researched).length,
      unlocked: Object.keys(this.state.unlocked).length
    };
  }
}
