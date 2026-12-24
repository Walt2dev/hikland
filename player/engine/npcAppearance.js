// npcAppearance.js - Genera humanos 3D Hikland:
// Usa los 19 personajes aprobados (6.8 HEADS) de stylizedCastBuilder.js para el elenco oficial,
// y paletas armoniosas deterministas para transeúntes ambientales (0 fugas de VRAM).
import { createCustomHumanoid } from './characters.js?v=20261227physique';
import { findCastForNpc, createStylizedCastHumanoid } from './stylizedCastBuilder.js?v=20261231cast';

let initPromise = null;

// Paletas agradables por rol / bioma (cero descargas PNG, cero CanvasTexture por NPC)
const SKINS = [0xf2d3b3, 0xe8b98f, 0xd9a066, 0xc98f63, 0xb97a4a, 0x8d6242, 0x6e4832];
const HAIRS = [0x1c1410, 0x352216, 0x593a24, 0x8a6436, 0x9c3926, 0x2a1d15, 0xadb4be];
const ROYAL_TOPS = [0x4b1d66, 0x821d33, 0x1d5c4c, 0x263f73, 0x6c3254];
const CITY_TOPS = [0x2b547e, 0x3b6e58, 0x525d6e, 0x8a4236, 0x456b7d, 0xd8d2c5, 0x705182, 0xb87a3d];
const COUNTRY_TOPS = [0x3d6b4f, 0x9e5638, 0xc29348, 0x526b4a, 0x7d4c38, 0xd4c29c, 0x4a6670];

const ROYAL = new Set(['prince', 'princess', 'king', 'queen', 'mentor', 'spirit', 'noble', 'royal', 'guardian']);
const CITY = new Set(['witness', 'guard', 'mechanic', 'technician', 'host', 'guide', 'merchant', 'magician', 'optician', 'engineer', 'barista']);
const COUNTRY = new Set(['farmer', 'fisher', 'miner', 'child', 'elder', 'dreamer', 'villager', 'shepherd', 'herbalist', 'aeronaut']);

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || 'npc');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function faceCategoryForRole(role, biome = '', zone = '') {
  const r = String(role || '').toLowerCase();
  if (r === 'cat') return null;
  if (ROYAL.has(r)) return 'royal';
  if (CITY.has(r)) return 'city';
  if (COUNTRY.has(r)) return 'country';
  if (biome === 'urban_coast' || biome === 'tropical_coast' || zone === 'city') return 'city';
  if (biome && biome !== 'sea') return 'country';
  return 'random';
}

// Instantáneo: ya no descarga ni sube decenas de imágenes PNG de rostros a la GPU.
export function initNpcAppearance() {
  if (!initPromise) initPromise = Promise.resolve({});
  return initPromise;
}

export function createNpcHumanoid(opts = {}) {
  const category = opts.category === undefined ? 'random' : opts.category;
  if (!category) return null;

  // Si coincide con uno de los 19 personajes oficiales elegidos en hikland_cast_v2, usa su modelo 6.8 HEADS exacto!
  const castCfg = findCastForNpc(opts);
  if (castCfg) {
    const castApi = createStylizedCastHumanoid(castCfg, opts);
    castApi.faceCategory = category;
    castApi.castId = castCfg.id;
    return castApi;
  }

  const seedText = String(opts.seed || opts.name || opts.role || 'npc') + ':' + category;
  const seed = hashStr(seedText);
  const skinColor = opts.skinColor || SKINS[seed % SKINS.length];
  const hairColor = opts.hairColor || HAIRS[(seed >>> 5) % HAIRS.length];
  const palette = category === 'royal' ? ROYAL_TOPS : (category === 'country' ? COUNTRY_TOPS : CITY_TOPS);
  const topColor = opts.topColor || (!opts.color ? palette[(seed >>> 9) % palette.length] : undefined);

  const api = createCustomHumanoid(null, {
    isNpc: true,
    isPlayer: false,
    detail: 'npc',
    category,
    role: opts.role,
    color: opts.color,
    topColor,
    seed: seedText,
    seedNum: seed,
    skinColor,
    hairColor
  });
  if (!api) return null;
  const size = 0.94 + ((seed >>> 8) % 100) / 100 * 0.12;
  api.group.scale.setScalar(size);
  api.faceCategory = category;
  api.faceIndex = seed % 16;
  return api;
}
