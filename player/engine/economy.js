import { enqueueDraccoinEvent } from './account.js';

const PROFILE_KEY = 'hikland_draccoin_profile_v1';

const DEFAULT_ECONOMY = {
  mpStartingDraccoins: 150,
  grapplePrice: 300,
  weaponPrices: { pistol: 0, rifle: 400, shotgun: 650 },
  ammoPacks: {
    light: { amount: 24, price: 30 },
    medium: { amount: 45, price: 45 },
    heavy: { amount: 8, price: 40 }
  },
  draccoinValues: [5, 5, 5, 15, 15, 30],
  draccoinRespawn: 90,
  grappleRange: 52,
  grapplePullSpeed: 20,
  parachuteFallSpeed: 2.4,
  flashlightPrice: 0,
  batteryPrice: 25,
  flashlightMaxCharge: 1,
  flashlightDuration: 180
};

let economy = { ...DEFAULT_ECONOMY, weaponPrices: { ...DEFAULT_ECONOMY.weaponPrices }, ammoPacks: { ...DEFAULT_ECONOMY.ammoPacks } };
let loadPromise = null;

function cloneEconomy() {
  return {
    ...economy,
    weaponPrices: { ...economy.weaponPrices },
    ammoPacks: Object.fromEntries(Object.entries(economy.ammoPacks).map(([key, value]) => [key, { ...value }])),
    draccoinValues: [...(economy.draccoinValues || [])]
  };
}

export function loadEconomyConfig() {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const url = new URL('../content/economy.json', import.meta.url);
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('No se pudo cargar economy.json');
      const data = await res.json();
      economy = {
        ...DEFAULT_ECONOMY,
        ...data,
        weaponPrices: { ...DEFAULT_ECONOMY.weaponPrices, ...(data.weaponPrices || {}) },
        ammoPacks: {
          light: { ...DEFAULT_ECONOMY.ammoPacks.light, ...((data.ammoPacks || {}).light || {}) },
          medium: { ...DEFAULT_ECONOMY.ammoPacks.medium, ...((data.ammoPacks || {}).medium || {}) },
          heavy: { ...DEFAULT_ECONOMY.ammoPacks.heavy, ...((data.ammoPacks || {}).heavy || {}) }
        }
      };
    } catch (error) {
      economy = { ...DEFAULT_ECONOMY, weaponPrices: { ...DEFAULT_ECONOMY.weaponPrices }, ammoPacks: { ...DEFAULT_ECONOMY.ammoPacks } };
    }
    return cloneEconomy();
  })();
  return loadPromise;
}

export function getEconomy() {
  return cloneEconomy();
}

export function defaultProfile() {
  return {
    version: 1,
    draccoins: 6000,
    ownedWeapons: ['pistol'],
    grappleOwned: false
  };
}

function normalizeProfile(raw) {
  const base = defaultProfile();
  const input = raw && typeof raw === 'object' ? raw : {};
  const owned = Array.isArray(input.ownedWeapons)
    ? [...new Set(input.ownedWeapons.filter(id => typeof id === 'string' && id))]
    : [];
  if (!owned.includes('pistol')) owned.unshift('pistol');
  return {
    version: 1,
    draccoins: Math.max(0, Math.round(Number(input.draccoins) || 0)),
    ownedWeapons: owned,
    grappleOwned: !!input.grappleOwned
  };
}

export function loadProfile() {
  try {
    return normalizeProfile(JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'));
  } catch (error) {
    return defaultProfile();
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(normalizeProfile(profile)));
    return true;
  } catch (error) {
    return false;
  }
}

export function attachProfile(player, profile = loadProfile()) {
  if (!player) return profile;
  player.draccoins = Math.max(0, Math.round(Number(profile.draccoins) || 0));
  player.ownedWeapons = [...new Set((profile.ownedWeapons || ['pistol']).filter(Boolean))];
  if (!player.ownedWeapons.includes('pistol')) player.ownedWeapons.unshift('pistol');
  player.grappleOwned = !!profile.grappleOwned;
  player.persistentProfile = true;
  return profile;
}

export function persistPlayer(player) {
  if (!player || !player.persistentProfile) return false;
  return saveProfile({
    draccoins: player.draccoins,
    ownedWeapons: player.ownedWeapons,
    grappleOwned: player.grappleOwned
  });
}

export function awardDraccoins(player, amount, persist = true, reason = 'juego') {
  if (!player) return 0;
  const value = Math.max(0, Math.round(Number(amount) || 0));
  player.draccoins = Math.max(0, Math.round(Number(player.draccoins) || 0) + value);
  if (persist) {
    persistPlayer(player);
    if (value > 0) enqueueDraccoinEvent(value, reason);
  }
  return value;
}

export function spendDraccoins(player, amount, persist = true, reason = 'compra') {
  if (!player) return false;
  const value = Math.max(0, Math.round(Number(amount) || 0));
  const current = Math.max(0, Math.round(Number(player.draccoins) || 0));
  if (current < value) return false;
  player.draccoins = current - value;
  if (persist) {
    persistPlayer(player);
    if (value > 0) enqueueDraccoinEvent(-value, reason);
  }
  return true;
}

export function weaponPrice(id) {
  return Math.max(0, Math.round(Number(economy.weaponPrices[id]) || 0));
}

export function grapplePrice() {
  return Math.max(0, Math.round(Number(economy.grapplePrice) || 0));
}

export function ammoPack(type) {
  const pack = economy.ammoPacks[type] || economy.ammoPacks.light;
  return { amount: Math.max(1, Math.round(pack.amount)), price: Math.max(0, Math.round(pack.price)) };
}

export function ownsWeapon(player, id) {
  return !!(player && Array.isArray(player.ownedWeapons) && player.ownedWeapons.includes(id));
}

export function grantWeapon(player, id, persist = true) {
  if (!player || !id) return false;
  if (!Array.isArray(player.ownedWeapons)) player.ownedWeapons = ['pistol'];
  if (!player.ownedWeapons.includes(id)) player.ownedWeapons.push(id);
  if (persist) persistPlayer(player);
  return true;
}

export function grantGrapple(player, persist = true) {
  if (!player) return false;
  player.grappleOwned = true;
  if (persist) persistPlayer(player);
  return true;
}

export function draccoinValue(rng) {
  const values = economy.draccoinValues && economy.draccoinValues.length ? economy.draccoinValues : DEFAULT_ECONOMY.draccoinValues;
  return values[Math.floor(rng() * values.length)] || 5;
}

export function mpStartingDraccoins() {
  return Math.max(0, Math.round(Number(economy.mpStartingDraccoins) || 0));
}
