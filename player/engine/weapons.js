const FALLBACK = {
  ammo: [
    { id: 'light', name: 'Ligera', short: 'L', color: '#ffd166', pickup: 24, maxReserve: 180 },
    { id: 'medium', name: 'Media', short: 'M', color: '#5ee7ff', pickup: 45, maxReserve: 240 },
    { id: 'heavy', name: 'Pesada', short: 'P', color: '#ff8a4c', pickup: 8, maxReserve: 60 }
  ],
  weapons: [
    { id: 'pistol', name: 'Pistola', ammoType: 'light', damage: 24, magSize: 12, startReserve: 60, cooldown: 0.28, range: 82, pellets: 1, spread: 0.002, reload: 1.0, color: '#ffd166' },
    { id: 'rifle', name: 'Rifle', ammoType: 'medium', damage: 14, magSize: 30, startReserve: 90, cooldown: 0.105, range: 110, pellets: 1, spread: 0.012, reload: 1.35, color: '#5ee7ff' },
    { id: 'shotgun', name: 'Escopeta', ammoType: 'heavy', damage: 9, magSize: 6, startReserve: 24, cooldown: 0.82, range: 34, pellets: 7, spread: 0.085, reload: 1.8, color: '#ff8a4c' }
  ]
};

let config = FALLBACK;
let loadPromise = null;

export function loadWeaponConfig() {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const url = new URL('../content/weapons.json', import.meta.url);
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('No se pudo cargar weapons.json');
      const data = await res.json();
      if (data && Array.isArray(data.ammo) && Array.isArray(data.weapons)) {
        config = {
          ammo: data.ammo.map(a => ({ ...a })),
          weapons: data.weapons.map(w => ({ ...w }))
        };
      }
    } catch (e) {
      config = FALLBACK;
    }
    return config;
  })();
  return loadPromise;
}

export function getAmmoTypes() {
  return config.ammo.map(a => ({ ...a }));
}

export function getAmmoType(id) {
  return config.ammo.find(a => a.id === id) || config.ammo[0];
}

export function getWeaponList() {
  return config.weapons.map(w => ({ ...w }));
}

export function getWeapon(id) {
  return config.weapons.find(w => w.id === id) || config.weapons[0];
}

export function getWeaponForAmmo(type) {
  return config.weapons.find(w => w.ammoType === type) || config.weapons[0];
}

export function createLoadout(options = {}) {
  const requested = Array.isArray(options) ? options : options.ownedWeapons;
  const requestedSet = Array.isArray(requested) ? new Set(requested) : null;
  const weapons = {};
  for (const w of config.weapons) {
    weapons[w.id] = { mag: w.magSize, reserve: w.startReserve };
  }
  let owned = config.weapons
    .filter(w => !requestedSet || requestedSet.has(w.id))
    .map(w => w.id);
  if (!owned.includes(config.weapons[0].id)) owned.unshift(config.weapons[0].id);
  owned = [...new Set(owned)];
  return {
    currentId: owned[0] || config.weapons[0].id,
    weapons,
    owned
  };
}

export function getOwnedWeapons(loadout) {
  if (!loadout) return [];
  const owned = Array.isArray(loadout.owned) ? loadout.owned : config.weapons.map(w => w.id);
  return config.weapons.filter(w => owned.includes(w.id));
}

export function isWeaponOwned(loadout, id) {
  if (!loadout) return false;
  if (!Array.isArray(loadout.owned)) return true;
  return loadout.owned.includes(id);
}

export function unlockWeapon(loadout, id, options = {}) {
  if (!loadout) return null;
  const weapon = config.weapons.find(w => w.id === id);
  if (!weapon) return null;
  if (!Array.isArray(loadout.owned)) loadout.owned = config.weapons.map(w => w.id);
  if (!loadout.owned.includes(id)) loadout.owned.push(id);
  if (!loadout.weapons[id]) loadout.weapons[id] = { mag: weapon.magSize, reserve: weapon.startReserve };
  if (options.fill !== false) {
    loadout.weapons[id].mag = weapon.magSize;
    if (loadout.weapons[id].reserve <= 0) loadout.weapons[id].reserve = weapon.startReserve;
  }
  if (options.equip) loadout.currentId = id;
  return weapon;
}

export function getCurrentWeapon(loadout) {
  if (!loadout) return getWeapon('pistol');
  return getWeapon(loadout.currentId);
}

export function getCurrentAmmo(loadout) {
  if (!loadout) return { mag: 0, reserve: 0, maxReserve: 0 };
  const weapon = getCurrentWeapon(loadout);
  const state = loadout.weapons[weapon.id] || { mag: weapon.magSize, reserve: weapon.startReserve };
  const ammoType = getAmmoType(weapon.ammoType);
  return { mag: state.mag, reserve: state.reserve, maxReserve: ammoType.maxReserve || 999 };
}

export function consumeRound(loadout) {
  if (!loadout) return false;
  const weapon = getCurrentWeapon(loadout);
  const state = loadout.weapons[weapon.id];
  if (!state || state.mag <= 0) return false;
  state.mag -= 1;
  return true;
}

export function completeReload(loadout) {
  if (!loadout) return 0;
  const weapon = getCurrentWeapon(loadout);
  const state = loadout.weapons[weapon.id];
  if (!state) return 0;
  const need = weapon.magSize - state.mag;
  const take = Math.min(need, state.reserve);
  state.mag += take;
  state.reserve -= take;
  return take;
}

export function canReload(loadout) {
  if (!loadout) return false;
  const weapon = getCurrentWeapon(loadout);
  const state = loadout.weapons[weapon.id];
  return !!state && state.mag < weapon.magSize && state.reserve > 0;
}

export function addAmmo(loadout, type, amount) {
  if (!loadout) return 0;
  const ammo = getAmmoType(type);
  const weapon = getWeaponForAmmo(type);
  const state = loadout.weapons[weapon.id];
  if (!state) return 0;
  const max = ammo.maxReserve || 999;
  const before = state.reserve;
  state.reserve = Math.min(max, state.reserve + amount);
  return state.reserve - before;
}

export function switchWeapon(loadout, indexOrId) {
  if (!loadout) return null;
  const weapons = config.weapons;
  const owned = getOwnedWeapons(loadout);
  if (!owned.length) return null;
  let weapon;
  if (typeof indexOrId === 'number') {
    weapon = weapons[indexOrId % weapons.length];
    if (weapon && !isWeaponOwned(loadout, weapon.id)) weapon = null;
  } else if (indexOrId === 'next') {
    const i = weapons.findIndex(w => w.id === loadout.currentId);
    for (let n = 1; n <= weapons.length; n++) {
      const candidate = weapons[(i + n) % weapons.length];
      if (isWeaponOwned(loadout, candidate.id)) { weapon = candidate; break; }
    }
  } else if (indexOrId === 'prev') {
    const i = weapons.findIndex(w => w.id === loadout.currentId);
    for (let n = 1; n <= weapons.length; n++) {
      const candidate = weapons[(i - n + weapons.length) % weapons.length];
      if (isWeaponOwned(loadout, candidate.id)) { weapon = candidate; break; }
    }
  } else weapon = weapons.find(w => w.id === indexOrId);
  if (!weapon || !isWeaponOwned(loadout, weapon.id)) return null;
  loadout.currentId = weapon.id;
  return weapon;
}

export function weaponHudState(loadout) {
  const weapon = getCurrentWeapon(loadout);
  const ammo = getAmmoType(weapon.ammoType);
  const state = getCurrentAmmo(loadout);
  return {
    id: weapon.id,
    name: weapon.name,
    ammoType: weapon.ammoType,
    ammoName: ammo.name,
    color: ammo.color || weapon.color,
    mag: state.mag,
    reserve: state.reserve,
    magSize: weapon.magSize,
    maxReserve: state.maxReserve
  };
}
