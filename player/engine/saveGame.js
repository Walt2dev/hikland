// saveGame.js - Exportacion/importacion de partidas Hikland en archivo .hik.
// El archivo es JSON con extension .hik para distinguirlo de otros guardados.

export const SAVE_SCHEMA = 'hikland-save';
export const SAVE_VERSION = 1;
export const PENDING_SAVE_KEY = 'hikland_pending_save_v1';
export const AUTO_SAVE_KEY = 'hikland_autosave_v1';

export function buildSavePayload(input = {}) {
  const player = input.player || {};
  const profile = input.profile || {};
  const loadout = profile.loadout || null;
  const loadoutSnapshot = loadout ? {
    currentId: loadout.currentId || null,
    owned: Array.isArray(loadout.owned) ? [...loadout.owned] : [],
    weapons: Object.fromEntries(
      Object.entries(loadout.weapons || {}).map(([id, w]) => [id, { mag: Number(w.mag) || 0, reserve: Number(w.reserve) || 0 }])
    )
  } : null;
  return {
    schema: SAVE_SCHEMA,
    version: SAVE_VERSION,
    createdAt: new Date().toISOString(),
    seed: input.seed || 'marcopolo',
    mode: input.mode || 'clasico',
    charId: input.charId || 'custom',
    avatarId: input.avatarId || '',
    player: {
      x: Number(player.x) || 0,
      y: Number(player.y) || 0,
      z: Number(player.z) || 0,
      yaw: Number(player.yaw) || 0,
      hp: Number(player.hp) || 100,
      stamina: Number(player.stamina) || 1
    },
    profile: {
      draccoins: Math.max(0, Math.round(Number(profile.draccoins) || 0)),
      ownedWeapons: Array.isArray(profile.ownedWeapons) ? [...profile.ownedWeapons] : ['pistol'],
      grappleOwned: !!profile.grappleOwned,
      orbsRescued: Math.max(0, Math.round(Number(profile.orbsRescued) || 0)),
      extraLives: Math.max(0, Math.round(Number(profile.extraLives) || 0)),
      loadout: loadoutSnapshot
    },
    time: {
      dayTime: Number(input.dayTime) || 0,
      dayIndex: Math.max(0, Math.round(Number(input.dayIndex) || 0)),
      season: input.season || null,
      timeLabel: input.timeLabel || null,
      timePaused: !!input.timePaused
    },
    waypoint: input.waypoint || null,
    playerRoads: input.playerRoads && typeof input.playerRoads === 'object'
      ? input.playerRoads
      : { segments: [], soldHouses: [], connectedHouses: [] },
    clues: Array.isArray(input.clues) ? input.clues : [],
    exoskeleton: input.exoskeleton && typeof input.exoskeleton === 'object' ? input.exoskeleton : null,
    parallelLog: input.parallelLog && typeof input.parallelLog === 'object' ? input.parallelLog : null,
    citizenMarket: input.citizenMarket && typeof input.citizenMarket === 'object' ? input.citizenMarket : null,
    minerals: input.minerals && typeof input.minerals === 'object' ? input.minerals : null,
    wildAnimals: input.wildAnimals && typeof input.wildAnimals === 'object' ? input.wildAnimals : null,
    livingCommerce: input.livingCommerce && typeof input.livingCommerce === 'object' ? input.livingCommerce : null,
    circularEconomy: input.circularEconomy && typeof input.circularEconomy === 'object' ? input.circularEconomy : null,
    soul: input.soul && typeof input.soul === 'object' ? input.soul : null,
    coreEconomy: input.coreEconomy && typeof input.coreEconomy === 'object' ? input.coreEconomy : null,
    livingTerritory: input.livingTerritory && typeof input.livingTerritory === 'object' ? input.livingTerritory : null,
    societyNetwork: input.societyNetwork && typeof input.societyNetwork === 'object' ? input.societyNetwork : null,
    enterpriseMarket: input.enterpriseMarket && typeof input.enterpriseMarket === 'object' ? input.enterpriseMarket : null,
    realEstate: input.realEstate && typeof input.realEstate === 'object' ? input.realEstate : null,
    vehicleWorkshop: input.vehicleWorkshop && typeof input.vehicleWorkshop === 'object' ? input.vehicleWorkshop : null,
    observatory: Array.isArray(input.observatory) ? [...input.observatory] : null,
    playerAppearance: input.playerAppearance && typeof input.playerAppearance === 'object' ? input.playerAppearance : null,
    quest: input.questMode ? { id: input.questId || null, slide: input.questSlide || 0 } : null
  };
}

export function validateSavePayload(data, expectedSeed = null) {
  if (!data || typeof data !== 'object') return { ok: false, error: 'El archivo no contiene una partida válida.' };
  if (data.schema !== SAVE_SCHEMA) return { ok: false, error: 'El archivo no es una partida de Hikland (.hik).' };
  if (Number(data.version) > SAVE_VERSION) return { ok: false, error: 'La partida fue creada con una versión más reciente.' };
  if (!data.seed || typeof data.seed !== 'string') return { ok: false, error: 'La partida no tiene semilla de mundo.' };
  if (expectedSeed && data.seed !== expectedSeed) {
    return { ok: false, error: 'La partida pertenece a otra semilla (' + data.seed + ').' };
  }
  return { ok: true };
}

function safeFilePart(value) {
  return String(value == null ? '' : value).replace(/[^\w\-]+/g, '_').slice(0, 48) || 'partida';
}

export function downloadSaveFile(data, filename = null) {
  const body = JSON.stringify(data, null, 2);
  const blob = new Blob([body], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  a.href = url;
  a.download = filename || ('hikland_' + safeFilePart(data.seed) + '_' + stamp + '.hik');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function readSaveFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) { reject(new Error('No se seleccionó ningún archivo.')); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(String(reader.result || '')));
      } catch (e) {
        reject(new Error('El archivo .hik no contiene JSON válido.'));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsText(file);
  });
}

export function storePendingSave(data) {
  try {
    localStorage.setItem(PENDING_SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function takePendingSave() {
  try {
    const raw = localStorage.getItem(PENDING_SAVE_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_SAVE_KEY);
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

export function storeAutoSave(data) {
  try {
    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadAutoSave() {
  try {
    const raw = localStorage.getItem(AUTO_SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function clearAutoSave() {
  try {
    localStorage.removeItem(AUTO_SAVE_KEY);
    return true;
  } catch (e) {
    return false;
  }
}
