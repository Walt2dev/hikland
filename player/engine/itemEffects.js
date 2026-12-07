export class ItemEffects {
  constructor(options = {}) {
    this.active = new Map();
    this.onChange = options.onChange || null;
  }

  apply(def) {
    if (!def || !def.id) return null;
    const seconds = Math.max(0, Number(def.seconds) || 0);
    if (seconds <= 0) return null;
    this.active.set(def.id, {
      id: def.id,
      label: def.label || def.id,
      remaining: seconds,
      mods: def.mods || {}
    });
    this.changed();
    return this.active.get(def.id);
  }

  update(dt) {
    if (!this.active.size) return;
    let changed = false;
    for (const [id, buff] of this.active) {
      buff.remaining -= dt;
      if (buff.remaining <= 0) {
        this.active.delete(id);
        changed = true;
      }
    }
    if (changed) this.changed();
  }

  has(id) {
    return this.active.has(id);
  }

  mult(key, base = 1) {
    let value = base;
    for (const buff of this.active.values()) {
      const n = buff.mods[key];
      if (typeof n === 'number') value *= n;
    }
    return value;
  }

  flag(key) {
    for (const buff of this.active.values()) {
      if (buff.mods[key]) return true;
    }
    return false;
  }

  speedMult() {
    return this.mult('speed', 1);
  }

  activeList() {
    return Array.from(this.active.values()).map((buff) => ({
      id: buff.id,
      label: buff.label,
      remaining: Math.max(0, Math.ceil(buff.remaining)),
      mods: buff.mods
    }));
  }

  clear() {
    this.active.clear();
    this.changed();
  }

  changed() {
    if (this.onChange) this.onChange(this.activeList());
  }
}
