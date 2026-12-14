// settlements.js - Planificador procedural de ciudades y pequeñas villas para Hikland.
// Reemplaza la dispersión aleatoria de edificios por trazados urbanos reales:
//   - G. De la Unión: ciudad costera completa con avenidas, calles locales, cuadras, distritos y plazas.
//   - V. de la Vida: pequeña ciudad histórica alrededor de la Plaza Central.
//   - Pequeñas Villas organizadas en Arua Centro, Abundancia, Country, Valle de la Muerte, Ensenarua y Valle del Sol.
// Cada edificio generado es determinista y posee dirección catastral para el sistema de compra ciudadana.

import { ROAD_CLASSES } from './roadClasses.js';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function distanceToPolygonEdge(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distanceToSegment(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
    if (d < best) best = d;
  }
  return best;
}

function insidePolyWithMargin(x, z, poly, margin) {
  if (!poly || !poly.length) return true;
  if (!pointInPolygon(x, z, poly)) return false;
  return distanceToPolygonEdge(x, z, poly) >= margin;
}

// Zonas especiales fijas que ninguna calle o edificio procedural puede invadir
const STATIC_EXCLUSIONS = [
  { id: 'vida_plaza_central', x: 0, z: 0, r: 34 },
  { id: 'vida_guia', x: 12, z: -62, r: 15 },
  { id: 'vida_observatory', x: 66, z: -68, r: 24 },
  { id: 'vida_muelle', x: 208, z: 43, r: 22 },
  { id: 'shop_ilusionismo', x: 62, z: 2, r: 18 },
  { id: 'shop_optica', x: -12, z: 64, r: 18 },
  { id: 'shop_tecno', x: 88, z: 58, r: 18 },
  { id: 'cafe_city', x: 12, z: 74, r: 18 },
  { id: 'mesa_pilot', x: 360, z: 290, r: 162 },
  { id: 'cave_0', x: -120, z: 540, r: 24 },
  { id: 'cave_1', x: -820, z: 160, r: 24 },
  { id: 'cave_2', x: 250, z: -960, r: 24 }
];

function isInPrincipadoExpansion(x, z, pad = 12) {
  return x >= -610 - pad && x <= 610 + pad && z >= -1175 - pad && z <= -810 + pad;
}

// Definición de asentamientos: 1 Metrópoli completa (G. De la Unión),
// 2 Pequeñas Ciudades (V. de la Vida, Ensenarua) y 5 Pequeñas Villas.
export const SETTLEMENT_DEFS = [
  {
    id: 'union_metropolis',
    regionId: 'union',
    name: 'Ciudad de G. De la Unión',
    shortName: 'G. De la Unión',
    scale: 'city',
    scaleLabel: 'Metrópoli Costera',
    color: '#c08ad0',
    center: { x: -500, z: 650 },
    lore: 'La gran ciudad costera de los Golems de la Unión. Construida alrededor de las Cuatro Torres de Cristal y el Malecón, fue la primera urbe en firmar la Carta de Propiedad Ciudadana.',
    // Cuadrícula completa de avenidas y calles (paso 56 m)
    xs: [-716, -660, -604, -548, -492, -436, -380, -324],
    zs: [426, 482, 538, 594, 650, 706, 762, 818, 874],
    streetNamesX: [
      'Av. del Malecón',
      'Calle del Faro',
      'Av. de las Cuatro Torres',
      'Calle de la Resonancia',
      'Av. de la Unión',
      'Calle de los Artesanos',
      'Av. del Puerto Este',
      'Paseo de los Golems'
    ],
    streetNamesZ: [
      'Calle del Horizonte',
      'Calle Norte',
      'Av. de la Curiosidad',
      'Calle de la Óptica',
      'Blvd. Central de la Unión',
      'Calle del Mercado',
      'Av. de la Bahía',
      'Calle del Cristal',
      'Paseo Costero Sur'
    ],
    arterialXs: [-492],
    collectorXs: [-716, -604, -380],
    arterialZs: [650],
    collectorZs: [538, 762],
    blockDensity: 0.94,
    maxLotsPerBlock: 4,
    towerChance: 0.56,
    plazaEvery: 9,
    basePrice: 420,
    districts: [
      { name: 'Centro de la Unión', cx: -492, cz: 650, r: 120, heightMin: 16, heightMax: 34, bias: { tower: 0.55, civic: 0.25, shop: 0.18, house: 0.02 } },
      { name: 'Distrito de las Cuatro Torres', cx: -600, cz: 800, r: 145, heightMin: 12, heightMax: 26, bias: { civic: 0.38, tower: 0.34, shop: 0.2, house: 0.08 } },
      { name: 'Barrio Puerto Norte', cx: -560, cz: 470, r: 160, heightMin: 8, heightMax: 18, bias: { shop: 0.32, house: 0.38, civic: 0.16, tower: 0.14 } },
      { name: 'Paseo de la Bahía', cx: -355, cz: 650, r: 170, heightMin: 9, heightMax: 21, bias: { house: 0.34, tower: 0.28, shop: 0.24, civic: 0.14 } }
    ]
  },
  {
    id: 'vida_ciudad',
    regionId: 'vida',
    name: 'Ciudad de V. de la Vida',
    shortName: 'V. de la Vida',
    scale: 'town',
    scaleLabel: 'Pequeña Ciudad Histórica',
    color: '#d89b78',
    center: { x: 0, z: 0 },
    lore: 'Corazón histórico de Hikland. Sus avenidas nacen de la Plaza Central y enlazan las tiendas de ciencia, arte y oficios.',
    xs: [-174, -116, -58, 0, 58, 116, 174],
    zs: [-174, -116, -58, 0, 58, 116, 174],
    streetNamesX: ['Ronda Poniente', 'Calle Poniente', 'Av. del Ayuntamiento', 'Eje Central', 'Av. de la Torre', 'Calle Oriente', 'Ronda Oriente'],
    streetNamesZ: ['Ronda Norte', 'Calle del Jardín', 'Av. del Observatorio', 'Calzada de la Vida', 'Av. de los Talleres', 'Calle del Parque', 'Ronda Sur'],
    arterialXs: [0],
    collectorXs: [-116, 116],
    arterialZs: [0],
    collectorZs: [-116, 116],
    blockDensity: 0.90,
    maxLotsPerBlock: 3,
    towerChance: 0.18,
    plazaEvery: 8,
    basePrice: 310,
    districts: [
      { name: 'Casco Antiguo', cx: 0, cz: 0, r: 120, heightMin: 7, heightMax: 14, bias: { civic: 0.38, shop: 0.3, house: 0.22, tower: 0.1 } },
      { name: 'Barrio de los Talleres', cx: 90, cz: 90, r: 140, heightMin: 6, heightMax: 12, bias: { shop: 0.4, house: 0.35, civic: 0.2, tower: 0.05 } },
      { name: 'Mirador del Jardín', cx: -90, cz: -90, r: 140, heightMin: 5, heightMax: 11, bias: { house: 0.5, civic: 0.3, shop: 0.2 } }
    ]
  },
  {
    id: 'villa_arua',
    regionId: 'arua',
    name: 'Villa Arua Centro',
    shortName: 'Villa Arua',
    scale: 'villa',
    scaleLabel: 'Pequeña Villa Alpina',
    color: '#bfe6ff',
    center: { x: -630, z: -108 },
    lore: 'Pequeña villa de piedra clara y techos nevados asentada sobre la meseta fría, conectada a la autopista principal.',
    xs: [-724, -676, -628, -580, -532],
    zs: [-196, -148, -100, -52, 0],
    streetNamesX: ['Sendero Escarcha', 'Calle del Pino', 'Av. Arua', 'Calle del Eco', 'Ronda de la Meseta'],
    streetNamesZ: ['Calle del Norte', 'Calle Nevada', 'Plaza Arua', 'Calle del Mirador', 'Autopista Arua'],
    arterialXs: [],
    collectorXs: [-628],
    arterialZs: [],
    collectorZs: [-100],
    blockDensity: 0.82,
    maxLotsPerBlock: 2,
    towerChance: 0.0,
    plazaEvery: 6,
    basePrice: 210,
    districts: [
      { name: 'Plaza de Escarcha', cx: -628, cz: -100, r: 140, heightMin: 4.2, heightMax: 8.5, bias: { house: 0.62, shop: 0.2, civic: 0.18 } }
    ]
  },
  {
    id: 'villa_abundancia',
    regionId: 'abundancia',
    name: 'Villa de la Abundancia',
    shortName: 'V. Abundancia',
    scale: 'villa',
    scaleLabel: 'Pequeña Villa Agrícola',
    color: '#9fd8b8',
    center: { x: -112, z: -430 },
    lore: 'Pequeña villa de botánicos y cosechadores junto a los Campos Dorados. Sus calles tranquilas miran hacia los cultivos.',
    xs: [-190, -144, -98, -52],
    zs: [-522, -476, -430, -384, -338],
    streetNamesX: ['Camino del Río', 'Calle de la Cosecha', 'Av. de la Abundancia', 'Paseo de los Campos'],
    streetNamesZ: ['Calle del Norte', 'Calle de las Semillas', 'Calle del Molino', 'Calle del Granero', 'Sendero Sur'],
    arterialXs: [],
    collectorXs: [-98],
    arterialZs: [],
    collectorZs: [-430],
    blockDensity: 0.85,
    maxLotsPerBlock: 2,
    towerChance: 0.0,
    plazaEvery: 6,
    basePrice: 195,
    districts: [
      { name: 'Barrio de los Graneros', cx: -112, cz: -430, r: 160, heightMin: 3.8, heightMax: 7.2, bias: { house: 0.72, shop: 0.2, civic: 0.08 } }
    ]
  },
  {
    id: 'villa_country',
    regionId: 'country',
    name: 'Villa Country',
    shortName: 'Villa Country',
    scale: 'villa',
    scaleLabel: 'Pequeña Villa Campestre',
    color: '#8fbfa8',
    center: { x: 472, z: -84 },
    lore: 'Pequeña villa rodeada de praderas y arboledas al norte de Country. Muy buscada por ciudadanos que buscan calma y huertos.',
    xs: [380, 426, 472, 518, 564],
    zs: [-176, -130, -84, -38, 0],
    streetNamesX: ['Sendero del Roble', 'Calle de los Huertos', 'Av. Country', 'Calle de la Pradera', 'Camino Este'],
    streetNamesZ: ['Ronda Norte', 'Calle del Trébol', 'Calle Central Country', 'Paseo de las Flores', 'Calzada Country'],
    arterialXs: [],
    collectorXs: [472],
    arterialZs: [],
    collectorZs: [-84],
    blockDensity: 0.84,
    maxLotsPerBlock: 2,
    towerChance: 0.0,
    plazaEvery: 6,
    basePrice: 225,
    districts: [
      { name: 'Jardines de Country', cx: 472, cz: -84, r: 160, heightMin: 3.8, heightMax: 7.4, bias: { house: 0.72, shop: 0.2, civic: 0.08 } }
    ]
  },
  {
    id: 'villa_muerte',
    regionId: 'muerte',
    name: 'Villa del Valle de la Muerte',
    shortName: 'V. de la Muerte',
    scale: 'villa',
    scaleLabel: 'Pequeña Villa Fronteriza',
    color: '#c8c8a0',
    center: { x: -16, z: 416 },
    lore: 'Antigua villa fronteriza de calles polvorientas. De noche los espíritus nahuales rondan sus casas, pero nuevos ciudadanos sueñan con rehabilitarla.',
    xs: [-108, -62, -16, 30, 76],
    zs: [324, 370, 416, 462, 508],
    streetNamesX: ['Calle del Ocaso', 'Calle Ceniza', 'Av. del Valle', 'Calle del Panteón', 'Camino del Paso'],
    streetNamesZ: ['Calle Alta', 'Calle del Farol', 'Calle Principal del Valle', 'Calle de las Sombras', 'Ronda Sur'],
    arterialXs: [],
    collectorXs: [-16],
    arterialZs: [],
    collectorZs: [416],
    blockDensity: 0.84,
    maxLotsPerBlock: 2,
    towerChance: 0.0,
    plazaEvery: 7,
    basePrice: 175,
    districts: [
      { name: 'Casco del Valle', cx: -16, cz: 416, r: 160, heightMin: 3.6, heightMax: 7.0, bias: { house: 0.68, shop: 0.16, civic: 0.16 } }
    ]
  },
  {
    id: 'ciudad_ensenarua',
    regionId: 'ensenarua',
    name: 'Pequeña Ciudad de Ensenarua',
    shortName: 'Ensenarua',
    scale: 'town',
    scaleLabel: 'Pequeña Ciudad Costera',
    color: '#8fdfc8',
    center: { x: 836, z: 320 },
    lore: 'Luminosa ciudad costera de palmeras y talleres frente al mar tropical, puerta de entrada hacia la Ensenarua Veneciana.',
    xs: [740, 790, 840, 890, 940],
    zs: [216, 266, 316, 366, 416],
    streetNamesX: ['Calle de las Palmas', 'Av. Brisa', 'Av. Ensenarua', 'Calle Coral', 'Paseo del Mar'],
    streetNamesZ: ['Calle de la Arena', 'Calle Tropical', 'Blvd. del Sol Marino', 'Calle de los Músicos', 'Ronda del Canal'],
    arterialXs: [],
    collectorXs: [840],
    arterialZs: [],
    collectorZs: [316],
    blockDensity: 0.84,
    maxLotsPerBlock: 3,
    towerChance: 0.08,
    plazaEvery: 6,
    basePrice: 265,
    districts: [
      { name: 'Centro Costero', cx: 840, cz: 316, r: 150, heightMin: 5.0, heightMax: 11.0, bias: { house: 0.5, shop: 0.3, civic: 0.14, tower: 0.06 } }
    ]
  },
  {
    id: 'villa_sol',
    regionId: 'valle_sol',
    name: 'Villa del Oasis del Sol',
    shortName: 'Oasis del Sol',
    scale: 'villa',
    scaleLabel: 'Pequeña Villa del Desierto',
    color: '#f0b060',
    center: { x: -324, z: -110 },
    lore: 'Pequeña villa de adobe y sombra al norte del Bazar del Sol, punto de descanso para cartógrafos y viajeros de las dunas.',
    xs: [-406, -360, -314, -268, -222],
    zs: [-210, -164, -118, -72, -26],
    streetNamesX: ['Calle de la Duna', 'Av. del Oasis', 'Calle del Cuarzo', 'Sendero Solar', 'Ronda Este'],
    streetNamesZ: ['Ronda del Desierto', 'Calle de la Sombra', 'Calle de los Mercaderes', 'Calle del Sol', 'Paseo del Bazar'],
    arterialXs: [],
    collectorXs: [-314],
    arterialZs: [],
    collectorZs: [-118],
    blockDensity: 0.88,
    maxLotsPerBlock: 2,
    towerChance: 0.0,
    plazaEvery: 5,
    basePrice: 185,
    districts: [
      { name: 'Barrio del Oasis', cx: -324, cz: -110, r: 140, heightMin: 3.5, heightMax: 6.8, bias: { house: 0.65, shop: 0.25, civic: 0.1 } }
    ]
  }
];

function buildExclusions(landmarks = []) {
  const list = STATIC_EXCLUSIONS.map((e) => ({ ...e }));
  for (const lm of landmarks) {
    if (!lm || !Number.isFinite(lm.x) || !Number.isFinite(lm.z)) continue;
    const baseR = Number.isFinite(lm.r) ? lm.r : (lm.main ? 24 : 20);
    // Margen extra para Torres de la Unión y Malecón
    const pad = lm.id === 'crystal_towers' ? 3 : (lm.id === 'malecon_union' ? 2 : 2);
    list.push({ id: lm.id || 'lm', x: lm.x, z: lm.z, r: baseR + pad });
  }
  return list;
}

function hitsExclusion(x, z, radius, exclusions) {
  if (isInPrincipadoExpansion(x, z, radius)) return true;
  for (const ex of exclusions) {
    if (Math.hypot(x - ex.x, z - ex.z) < ex.r + radius) return true;
  }
  return false;
}

function pointValidForRoad(x, z, poly, exclusions, edgeMargin = 16) {
  if (!insidePolyWithMargin(x, z, poly, edgeMargin)) return false;
  if (hitsExclusion(x, z, 3.5, exclusions)) return false;
  return true;
}

function clipGridLine(coords, fixedVal, isVertical, poly, exclusions, cls, idPrefix, streetName, settlementId) {
  const def = ROAD_CLASSES[cls] || ROAD_CLASSES.local;
  const out = [];
  let current = [];
  let partIdx = 0;

  const flush = () => {
    if (current.length >= 2) {
      out.push({
        id: `${idPrefix}_${partIdx++}`,
        settlementId,
        streetName,
        class: cls,
        width: def.width,
        points: current
      });
    }
    current = [];
  };

  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const x1 = isVertical ? fixedVal : a;
    const z1 = isVertical ? a : fixedVal;
    const x2 = isVertical ? fixedVal : b;
    const z2 = isVertical ? b : fixedVal;

    // Verificar 5 puntos a lo largo del subsegmento para no invadir agua ni hitos
    let ok = true;
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      if (!pointValidForRoad(px, pz, poly, exclusions, 15)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      if (!current.length) current.push([x1, z1]);
      current.push([x2, z2]);
    } else {
      flush();
    }
  }
  flush();
  return out;
}

function flattenSegments(roads) {
  const segs = [];
  for (const road of roads) {
    const pts = road.points || [];
    const def = ROAD_CLASSES[road.class] || ROAD_CLASSES.local;
    const width = Number.isFinite(road.width) ? road.width : def.width;
    const sidewalk = def.sidewalk || 0;
    for (let i = 0; i < pts.length - 1; i++) {
      segs.push({
        id: road.id,
        x1: pts[i][0],
        z1: pts[i][1],
        x2: pts[i + 1][0],
        z2: pts[i + 1][1],
        minX: Math.min(pts[i][0], pts[i + 1][0]),
        maxX: Math.max(pts[i][0], pts[i + 1][0]),
        minZ: Math.min(pts[i][1], pts[i + 1][1]),
        maxZ: Math.max(pts[i][1], pts[i + 1][1]),
        halfW: width * 0.5,
        sidewalk,
        clear: width * 0.5 + sidewalk
      });
    }
  }
  return segs;
}

function minClearanceToRoads(x, z, footprintHalf, segs) {
  let worst = Infinity;
  for (const s of segs) {
    const pad = s.clear + footprintHalf + 3;
    if (x < s.minX - pad || x > s.maxX + pad || z < s.minZ - pad || z > s.maxZ + pad) continue;
    const d = distanceToSegment(x, z, s.x1, s.z1, s.x2, s.z2) - (s.clear + footprintHalf);
    if (d < worst) worst = d;
  }
  return worst;
}

function pickDistrict(def, x, z) {
  const list = def.districts || [];
  if (!list.length) {
    return {
      name: def.shortName,
      heightMin: 4,
      heightMax: 10,
      bias: { house: 0.65, shop: 0.2, civic: 0.15 }
    };
  }
  let best = list[0];
  let bestScore = Infinity;
  for (const d of list) {
    const score = Math.hypot(x - d.cx, z - d.cz) / Math.max(1, d.r || 100);
    if (score < bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

function pickCategory(bias, rng) {
  const keys = Object.keys(bias || { house: 1 });
  let total = 0;
  for (const k of keys) total += Math.max(0, bias[k] || 0);
  let roll = rng() * (total || 1);
  for (const k of keys) {
    roll -= Math.max(0, bias[k] || 0);
    if (roll <= 0) return k;
  }
  return keys[keys.length - 1] || 'house';
}

const ARCHITECTURAL_TITLES = {
  tower: ['Torre', 'Residencia Alta', 'Edificio Mirador', 'Torreón Urbano', 'Condominio'],
  civic: ['Casa Cívica', 'Galería', 'Ateneo', 'Centro Vecinal', 'Pabellón'],
  shop: ['Local Comercial', 'Taller', 'Mercado', 'Bazar', 'Casa de Oficios'],
  house: ['Casa', 'Residencia', 'Vivienda', 'Quinta', 'Hogar']
};

const BIOME_COLORS = {
  urban_coast: ['#9a8aa8', '#8391a8', '#b0a2b8', '#7d8a9e', '#a896a4'],
  sacred: ['#8d6b56', '#7b5a49', '#a07c65', '#906f5b'],
  cold_plateau: ['#b5c4ce', '#9fb0bc', '#cad6de', '#8fa2b0'],
  river_valley: ['#a6926c', '#94815c', '#b6a37e'],
  countryside: ['#cbb88f', '#b8a47c', '#d4c4a2'],
  wasteland: ['#8f8d72', '#7e7d63', '#9d9a7f'],
  tropical_coast: ['#d8be8a', '#c9ae78', '#e2cc9c', '#b7cfc2'],
  desert: ['#cfa673', '#be9360', '#dbb584'],
  highland: ['#7b667c', '#6c566d', '#8c748d']
};

let activePlan = null;

export function buildSettlementPlan({ regions = [], landmarks = [], baseRoads = [] } = {}) {
  const regionById = new Map(regions.map((r) => [r.id, r]));
  const exclusions = buildExclusions(landmarks);
  const settlementRoads = [];
  const settlements = [];
  const allLots = [];
  const allPlazas = [];
  const placedBoxes = [];

  const overlapsPlaced = (x, z, w, d, margin = 2.2) => {
    const hx = w * 0.5 + margin;
    const hz = d * 0.5 + margin;
    for (const b of placedBoxes) {
      if (Math.abs(x - b.x) < hx + b.hx && Math.abs(z - b.z) < hz + b.hz) return true;
    }
    return false;
  };

  // 1) Generar primero todas las calles de cada ciudad y villa
  for (const def of SETTLEMENT_DEFS) {
    const region = regionById.get(def.regionId);
    if (!region) continue;
    const poly = region.polygon;
    const roadsHere = [];

    def.xs.forEach((xVal, idx) => {
      const cls = def.arterialXs.includes(xVal)
        ? 'arterial'
        : (def.collectorXs.includes(xVal) ? 'collector' : 'local');
      const sName = (def.streetNamesX && def.streetNamesX[idx]) || `Avenida ${idx + 1}`;
      const pieces = clipGridLine(def.zs, xVal, true, poly, exclusions, cls, `${def.id}_vx_${idx}`, sName, def.id);
      roadsHere.push(...pieces);
    });

    def.zs.forEach((zVal, idx) => {
      const cls = def.arterialZs.includes(zVal)
        ? 'arterial'
        : (def.collectorZs.includes(zVal) ? 'collector' : 'local');
      const sName = (def.streetNamesZ && def.streetNamesZ[idx]) || `Calle ${idx + 1}`;
      const pieces = clipGridLine(def.xs, zVal, false, poly, exclusions, cls, `${def.id}_hz_${idx}`, sName, def.id);
      roadsHere.push(...pieces);
    });

    // Enlace limpio hacia la vialidad troncal si algún eje central quedó cerca
    if (def.id === 'union_metropolis') {
      // Conectar la llegada de arua_union (-600, 600) y vida_muerte_union (-500, 650) a la cuadrícula
      const conn = [
        { id: 'union_conn_west', settlementId: def.id, streetName: 'Enlace Arua-Unión', class: 'collector', width: ROAD_CLASSES.collector.width, points: [[-604, 594], [-600, 600]] }
      ];
      roadsHere.push(...conn);
    }

    settlementRoads.push(...roadsHere);

    // Calcular caja envolvente del asentamiento
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const r of roadsHere) {
      for (const [px, pz] of r.points) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
    }
    if (!Number.isFinite(minX)) {
      minX = def.center.x - 90; maxX = def.center.x + 90;
      minZ = def.center.z - 90; maxZ = def.center.z + 90;
    }
    settlements.push({
      id: def.id,
      regionId: def.regionId,
      biome: region.biome,
      name: def.name,
      shortName: def.shortName,
      scale: def.scale,
      scaleLabel: def.scaleLabel,
      color: def.color,
      center: { ...def.center },
      lore: def.lore,
      bounds: { minX: minX - 24, maxX: maxX + 24, minZ: minZ - 24, maxZ: maxZ + 24 },
      roadCount: roadsHere.length,
      lotCount: 0,
      plazaCount: 0,
      districts: (def.districts || []).map((d) => d.name)
    });
  }

  // Lista plana de TODOS los segmentos viales (troncales + ciudades + villas) para despeje exacto
  const allRoadSegs = flattenSegments([...baseRoads, ...settlementRoads]);
  const settlementById = new Map(settlements.map((s) => [s.id, s]));

  // 2) Subdividir cada manzana/cuadra en lotes alineados a la calle (y plazas cívicas)
  for (const def of SETTLEMENT_DEFS) {
    const region = regionById.get(def.regionId);
    const meta = settlementById.get(def.id);
    if (!region || !meta) continue;
    const poly = region.polygon;
    const rng = mulberry32(hashStr('settlement:' + def.id));
    const palette = BIOME_COLORS[region.biome] || BIOME_COLORS.countryside;
    const isCity = def.scale === 'city';
    const isTown = def.scale === 'town';
    let blockCounter = 0;
    let lotNumber = 1;

    const clearForX = (xVal) => {
      const cls = def.arterialXs.includes(xVal) ? 'arterial' : (def.collectorXs.includes(xVal) ? 'collector' : 'local');
      const d = ROAD_CLASSES[cls];
      return d.width * 0.5 + d.sidewalk + 2.4;
    };
    const clearForZ = (zVal) => {
      const cls = def.arterialZs.includes(zVal) ? 'arterial' : (def.collectorZs.includes(zVal) ? 'collector' : 'local');
      const d = ROAD_CLASSES[cls];
      return d.width * 0.5 + d.sidewalk + 2.4;
    };

    for (let ix = 0; ix < def.xs.length - 1; ix++) {
      for (let iz = 0; iz < def.zs.length - 1; iz++) {
        const xA = def.xs[ix];
        const xB = def.xs[ix + 1];
        const zA = def.zs[iz];
        const zB = def.zs[iz + 1];
        const cx = (xA + xB) * 0.5;
        const cz = (zA + zB) * 0.5;

        if (!insidePolyWithMargin(cx, cz, poly, 18)) continue;
        if (hitsExclusion(cx, cz, 8, exclusions)) continue;

        const ix0 = xA + clearForX(xA);
        const ix1 = xB - clearForX(xB);
        const iz0 = zA + clearForZ(zA);
        const iz1 = zB - clearForZ(zB);
        const bw = ix1 - ix0;
        const bd = iz1 - iz0;
        if (bw < 10 || bd < 10) continue;

        blockCounter++;
        const district = pickDistrict(def, cx, cz);

        // Bloques de parque / plaza / cafetería urbana / cancha planificados (sin chocar con edificios ni calles)
        if (def.plazaEvery && blockCounter % def.plazaEvery === 0) {
          const plazaKinds = isCity ? ['park', 'cafe', 'court'] : ['park', 'cafe'];
          const kind = plazaKinds[blockCounter % plazaKinds.length];
          const neededRad = kind === 'court' ? 10.5 : (kind === 'park' ? 9.5 : 7.5);
          const plazaClear = minClearanceToRoads(cx, cz, neededRad, allRoadSegs);
          if (plazaClear >= 2.2 && !hitsExclusion(cx, cz, 12, exclusions) && !overlapsPlaced(cx, cz, 18, 16, 1.5)) {
            allPlazas.push({
              id: `${def.id}_plaza_${blockCounter}`,
              settlementId: def.id,
              settlementName: def.shortName,
              regionId: def.regionId,
              district: district.name,
              kind,
              x: Math.round(cx * 10) / 10,
              z: Math.round(cz * 10) / 10,
              radius: neededRad
            });
            placedBoxes.push({ x: cx, z: cz, hx: neededRad, hz: neededRad });
            meta.plazaCount += 1;
            continue;
          }
        }

        if (rng() > (def.blockDensity || 0.85)) continue;

        // Subdivisión de la cuadra en 2x2 (ciudad/pueblo grande) o 2x1 / 1x2 (villa)
        const slots = [];
        if (bw >= 24 && bd >= 24 && def.maxLotsPerBlock >= 3) {
          const mx = (ix0 + ix1) * 0.5;
          const mz = (iz0 + iz1) * 0.5;
          const gap = 2.0;
          const sub = [
            { x0: ix0, x1: mx - gap, z0: iz0, z1: mz - gap, ry: Math.PI, street: def.streetNamesZ[iz] || 'Calle' },
            { x0: mx + gap, x1: ix1, z0: iz0, z1: mz - gap, ry: Math.PI / 2, street: def.streetNamesX[ix + 1] || 'Avenida' },
            { x0: ix0, x1: mx - gap, z0: mz + gap, z1: iz1, ry: -Math.PI / 2, street: def.streetNamesX[ix] || 'Avenida' },
            { x0: mx + gap, x1: ix1, z0: mz + gap, z1: iz1, ry: 0, street: def.streetNamesZ[iz + 1] || 'Calle' }
          ];
          // En ciudad grande se usan 3 o 4 lotes; en ciudad pequeña 2 o 3
          const want = def.maxLotsPerBlock === 4
            ? (rng() < 0.72 ? 4 : 3)
            : (rng() < 0.65 ? 3 : 2);
          // Mezcla determinista simple
          for (let k = sub.length - 1; k > 0; k--) {
            const j = Math.floor(rng() * (k + 1));
            const tmp = sub[k]; sub[k] = sub[j]; sub[j] = tmp;
          }
          slots.push(...sub.slice(0, want));
        } else if (bw >= 20 && def.maxLotsPerBlock >= 2) {
          const mx = (ix0 + ix1) * 0.5;
          const gap = 1.8;
          slots.push(
            { x0: ix0, x1: mx - gap, z0: iz0 + 1, z1: iz1 - 1, ry: -Math.PI / 2, street: def.streetNamesX[ix] || 'Calle' },
            { x0: mx + gap, x1: ix1, z0: iz0 + 1, z1: iz1 - 1, ry: Math.PI / 2, street: def.streetNamesX[ix + 1] || 'Calle' }
          );
        } else {
          slots.push({
            x0: ix0 + 1,
            x1: ix1 - 1,
            z0: iz0 + 1,
            z1: iz1 - 1,
            ry: (ix + iz) % 2 === 0 ? 0 : Math.PI,
            street: def.streetNamesZ[iz + 1] || 'Calle Principal'
          });
        }

        for (const sl of slots) {
          const sw = sl.x1 - sl.x0;
          const sd = sl.z1 - sl.z0;
          if (sw < 6.4 || sd < 6.4) continue;
          const lx = Math.round(((sl.x0 + sl.x1) * 0.5) * 10) / 10;
          const lz = Math.round(((sl.z0 + sl.z1) * 0.5) * 10) / 10;

          const category = pickCategory(district.bias, rng);
          const maxW = Math.min(isCity ? 13.5 : (isTown ? 10.5 : 8.6), sw - 1.4);
          const maxD = Math.min(isCity ? 13.5 : (isTown ? 10.5 : 8.6), sd - 1.4);
          const minDim = isCity ? 7.0 : 5.4;
          const w = Math.round((minDim + rng() * Math.max(0.6, maxW - minDim)) * 10) / 10;
          const d = Math.round((minDim + rng() * Math.max(0.6, maxD - minDim)) * 10) / 10;
          const footprintHalf = Math.max(w, d) * 0.5;

          // Validaciones estrictas: dentro del polígono, libre de hitos, libre de carreteras y sin traslapes
          if (!insidePolyWithMargin(lx, lz, poly, footprintHalf + 10)) continue;
          if (hitsExclusion(lx, lz, footprintHalf + 2.5, exclusions)) continue;
          if (minClearanceToRoads(lx, lz, footprintHalf, allRoadSegs) < 1.2) continue;
          if (overlapsPlaced(lx, lz, w, d, 2.0)) continue;

          const hMin = district.heightMin || (isCity ? 10 : 4);
          const hMax = district.heightMax || (isCity ? 26 : 8);
          let h = hMin + rng() * (hMax - hMin);
          if (category === 'tower') h = Math.max(h, isCity ? 18 + rng() * 16 : 11 + rng() * 6);
          else if (category === 'house') h = Math.min(h, isCity ? 13 : 6.8);
          h = Math.round(h * 10) / 10;

          const color = palette[Math.floor(rng() * palette.length)];
          const titles = ARCHITECTURAL_TITLES[category] || ARCHITECTURAL_TITLES.house;
          const titleWord = titles[Math.floor(rng() * titles.length)];
          const num = lotNumber++;
          const address = `${sl.street} #${num}`;
          const buildingName = `${titleWord} ${def.shortName} #${num}`;

          // Precio coherente por tipo, altura y prestigio del asentamiento
          const categoryMult = category === 'tower' ? 2.1 : (category === 'civic' ? 1.65 : (category === 'shop' ? 1.35 : 1.0));
          const sizeFactor = Math.round((w * d * 0.8 + h * 6));
          const price = Math.round((def.basePrice * categoryMult + sizeFactor) / 5) * 5;

          // Punto frontal aproximado hacia la calle
          const frontDist = footprintHalf + 2.6;
          const frontX = Math.round((lx + Math.sin(sl.ry) * frontDist) * 10) / 10;
          const frontZ = Math.round((lz + Math.cos(sl.ry) * frontDist) * 10) / 10;

          const lot = {
            id: `${def.id}_lot_${num}`,
            key: `${Math.round(lx * 10) / 10},${Math.round(lz * 10) / 10}`,
            number: num,
            name: buildingName,
            address,
            settlementId: def.id,
            settlementName: def.name,
            settlementShort: def.shortName,
            settlementScale: def.scale,
            regionId: def.regionId,
            biome: region.biome,
            district: district.name,
            category, // 'tower' | 'civic' | 'shop' | 'house'
            x: lx,
            z: lz,
            frontX,
            frontZ,
            w,
            d,
            h,
            ry: sl.ry,
            color,
            roof: !isCity && (category === 'house' || category === 'shop'),
            metro: isCity,
            price,
            usePack: rng() < (isCity ? 0.52 : 0.62),
            seed: hashStr(`${def.id}:${num}:${lx}:${lz}`)
          };

          allLots.push(lot);
          placedBoxes.push({ x: lx, z: lz, hx: w * 0.5, hz: d * 0.5 });
          meta.lotCount += 1;
        }
      }
    }
  }

  // Índice espacial por celda de 64 m para consultas instantáneas por chunk
  const CELL = 64;
  const lotGrid = new Map();
  const plazaGrid = new Map();
  const lotById = new Map();
  const lotByKey = new Map();

  for (const lot of allLots) {
    const cx = Math.floor(lot.x / CELL);
    const cz = Math.floor(lot.z / CELL);
    const k = cx + ',' + cz;
    let bucket = lotGrid.get(k);
    if (!bucket) { bucket = []; lotGrid.set(k, bucket); }
    bucket.push(lot);
    lotById.set(lot.id, lot);
    lotByKey.set(lot.key, lot);
  }
  for (const pl of allPlazas) {
    const cx = Math.floor(pl.x / CELL);
    const cz = Math.floor(pl.z / CELL);
    const k = cx + ',' + cz;
    let bucket = plazaGrid.get(k);
    if (!bucket) { bucket = []; plazaGrid.set(k, bucket); }
    bucket.push(pl);
  }

  function getLotsInBounds(minX, maxX, minZ, maxZ) {
    const out = [];
    const cx0 = Math.floor(minX / CELL);
    const cx1 = Math.floor((maxX - 0.001) / CELL);
    const cz0 = Math.floor(minZ / CELL);
    const cz1 = Math.floor((maxZ - 0.001) / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = lotGrid.get(cx + ',' + cz);
        if (!list) continue;
        for (const lot of list) {
          if (lot.x >= minX && lot.x < maxX && lot.z >= minZ && lot.z < maxZ) {
            out.push(lot);
          }
        }
      }
    }
    return out;
  }

  function getPlazasInBounds(minX, maxX, minZ, maxZ) {
    const out = [];
    const cx0 = Math.floor(minX / CELL);
    const cx1 = Math.floor((maxX - 0.001) / CELL);
    const cz0 = Math.floor(minZ / CELL);
    const cz1 = Math.floor((maxZ - 0.001) / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = plazaGrid.get(cx + ',' + cz);
        if (!list) continue;
        for (const pl of list) {
          if (pl.x >= minX && pl.x < maxX && pl.z >= minZ && pl.z < maxZ) {
            out.push(pl);
          }
        }
      }
    }
    return out;
  }

  function getSettlementAt(x, z, pad = 0) {
    for (const s of settlements) {
      const b = s.bounds;
      if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
        return s;
      }
    }
    return null;
  }

  function getNearestLot(x, z, maxDist = 20) {
    let best = null;
    let bestD = maxDist;
    const cx0 = Math.floor((x - maxDist) / CELL);
    const cx1 = Math.floor((x + maxDist) / CELL);
    const cz0 = Math.floor((z - maxDist) / CELL);
    const cz1 = Math.floor((z + maxDist) / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = lotGrid.get(cx + ',' + cz);
        if (!list) continue;
        for (const lot of list) {
          const edgeDist = Math.max(0, Math.hypot(x - lot.x, z - lot.z) - Math.max(lot.w, lot.d) * 0.5);
          if (edgeDist < bestD) {
            bestD = edgeDist;
            best = lot;
          }
        }
      }
    }
    return best ? { lot: best, dist: bestD } : null;
  }

  activePlan = {
    settlements,
    roads: settlementRoads,
    lots: allLots,
    plazas: allPlazas,
    lotById,
    lotByKey,
    getLotsInBounds,
    getPlazasInBounds,
    getSettlementAt,
    getNearestLot
  };
  return activePlan;
}

export function getSettlementPlan() {
  return activePlan;
}
