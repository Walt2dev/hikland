// regions.js - Mapa continental de 9 regiones para la semilla torre-roja.

import { ROAD_CLASSES } from './roadClasses.js';
import { buildSettlementPlan } from './settlements.js?v=20261224courts';

export const REGION_MAP_BOUNDS = { minX: -1200, maxX: 1200, minZ: -1200, maxZ: 1200 };

export const DUNE_FIELD = { x: -330, z: 225, radius: 135 };

export const REGIONS = [
  {
    id: 'principado',
    name: 'El Principado',
    biome: 'highland',
    color: '#7a2a52',
    ground: '#6a2448',
    accent: '#a04a7a',
    height: 24,
    roughness: 3.2,
    coastal: true,
    center: { x: 0, z: -960 },
    polygon: [[-650, -1150], [650, -1150], [700, -820], [-700, -820]]
  },
  {
    id: 'abundancia',
    name: 'V. de la Abundancia',
    biome: 'river_valley',
    color: '#9fd8b8',
    ground: '#8fc8a8',
    accent: '#c8f0d8',
    height: 3.5,
    roughness: 0.8,
    coastal: true,
    center: { x: 0, z: -430 },
    polygon: [[-240, -650], [240, -650], [220, -230], [-220, -230]]
  },
  {
    id: 'arua',
    name: 'Arua Centro',
    biome: 'cold_plateau',
    color: '#c8d8dd',
    ground: '#b8ccd8',
    accent: '#e8f0f4',
    height: 18,
    roughness: 2.2,
    coastal: true,
    center: { x: -700, z: 0 },
    polygon: [[-1150, -320], [-470, -320], [-450, 0], [-470, 320], [-1150, 320]]
  },
  {
    id: 'valle_sol',
    name: 'Valle del Sol',
    biome: 'desert',
    color: '#d9822a',
    ground: '#c97224',
    accent: '#f0b060',
    height: 3,
    roughness: 1.4,
    coastal: false,
    center: { x: -320, z: 50 },
    polygon: [[-450, -320], [-220, -230], [-190, 230], [-350, 350], [-470, 300]]
  },
  {
    id: 'vida',
    name: 'V. de la Vida',
    biome: 'sacred',
    color: '#6a3a30',
    ground: '#5a2b24',
    accent: '#9a5a48',
    height: 18,
    roughness: 1.8,
    coastal: false,
    center: { x: 0, z: 0 },
    polygon: [[-220, -230], [220, -230], [240, 0], [220, 240], [-220, 240], [-240, 0]]
  },
  {
    id: 'country',
    name: 'Country',
    biome: 'countryside',
    color: '#8fbfa8',
    ground: '#9ac8a8',
    accent: '#c8e8c0',
    height: 4,
    roughness: 1.2,
    coastal: false,
    center: { x: 450, z: 0 },
    polygon: [[220, -380], [700, -380], [800, 300], [550, 400], [220, 240]]
  },
  {
    id: 'muerte',
    name: 'V. de la Muerte',
    biome: 'wasteland',
    color: '#a8b58a',
    ground: '#98a87a',
    accent: '#c8c8a0',
    height: 6,
    roughness: 2.4,
    coastal: true,
    center: { x: 80, z: 430 },
    polygon: [[-220, 240], [220, 240], [300, 650], [-200, 680]]
  },
  {
    id: 'union',
    name: 'G. De la Unión',
    biome: 'urban_coast',
    color: '#8a5a9a',
    ground: '#9a6aa8',
    accent: '#c08ad0',
    height: 2,
    roughness: 0.8,
    coastal: true,
    center: { x: -500, z: 650 },
    polygon: [[-800, 380], [-300, 380], [-200, 650], [-420, 920], [-800, 920]]
  },
  {
    id: 'ensenarua',
    name: 'Ensenarua',
    biome: 'tropical_coast',
    color: '#c8d8a8',
    ground: '#d8c89a',
    accent: '#8fbf8f',
    height: 2,
    roughness: 1.1,
    coastal: true,
    center: { x: 850, z: 350 },
    polygon: [[650, 100], [1100, 100], [1150, 650], [700, 850], [600, 420]]
  }
];

export const BASE_REGION_ROADS = [
  { id: 'vida_abundancia', class: 'arterial', width: ROAD_CLASSES.arterial.width, points: [[0, 0], [0, -230], [0, -430], [0, -650], [0, -820], [0, -960]] },
  { id: 'vida_valle_arua', class: 'highway', width: ROAD_CLASSES.highway.width, points: [[0, 0], [-300, 0], [-470, 0], [-700, 0], [-1000, 0]] },
  { id: 'vida_country_ensenarua', class: 'arterial', width: ROAD_CLASSES.arterial.width, points: [[0, 0], [220, 0], [450, 0], [700, 150], [850, 350], [1050, 500]] },
  { id: 'vida_muerte_union', class: 'collector', width: ROAD_CLASSES.collector.width, points: [[0, 0], [80, 430], [80, 650], [-300, 700], [-500, 650]] },
  { id: 'arua_union', class: 'collector', width: ROAD_CLASSES.collector.width, points: [[-700, 0], [-750, 300], [-600, 600], [-500, 650]] },
  { id: 'country_abundancia', class: 'local', width: ROAD_CLASSES.local.width, points: [[450, 0], [420, -300], [240, -430], [0, -430]] },
  { id: 'ensenarua_costera', class: 'collector', width: ROAD_CLASSES.collector.width, points: [[840, 216], [840, 144], [795, 144], [795, 126]] },
  { id: 'ensenarua_playa', class: 'local', width: ROAD_CLASSES.local.width, points: [[840, 144], [958, 144], [958, 136]] }
];

export const REGION_VILLAGES = [
  { id: 'village_0', index: 0, name: 'Arua Centro', x: -700, z: 0, radius: 58, baseHeight: 18 },
  { id: 'village_1', index: 1, name: 'V. de la Abundancia', x: 0, z: -430, radius: 62, baseHeight: 3.5 },
  { id: 'village_2', index: 2, name: 'Country', x: 450, z: 0, radius: 60, baseHeight: 4 },
  { id: 'village_3', index: 3, name: 'V. de la Muerte', x: 80, z: 430, radius: 55, baseHeight: 6 },
  { id: 'village_4', index: 4, name: 'Ensenarua', x: 850, z: 350, radius: 60, baseHeight: 2 }
];

export const REGION_CAVES = [
  { id: 'cave_0', index: 0, name: 'Cueva de la Montana Partida', x: -120, z: 540, radius: 14, dirX: -0.2, dirZ: -1 },
  { id: 'cave_1', index: 1, name: 'Cueva del Eco', x: -820, z: 160, radius: 14, dirX: 1, dirZ: -0.2 },
  { id: 'cave_2', index: 2, name: 'Cueva del Agua', x: 250, z: -960, radius: 14, dirX: -0.3, dirZ: 1 }
];

export const REGION_LANDMARKS = [
  { id: 'tower', name: 'Torre de San Uriel', x: 172, z: 4, color: '#2f6b4a', region: 'vida', main: true },
  { id: 'radio', name: 'Antena de radio', x: 64, z: 58, color: '#ff5a5a', region: 'vida', main: true },
  { id: 'gas', name: 'Gasolinera', x: -92, z: 66, color: '#ffd966', region: 'vida', main: true },
  { id: 'castle', name: 'Castillo del Principado', x: 0, z: -1000, color: '#b06090', region: 'principado', r: 75, wonder: true },
  { id: 'abundancia', name: 'Campos de la Abundancia', x: 0, z: -430, color: '#e8c85a', region: 'abundancia', r: 60, wonder: true },
  { id: 'arua_temple', name: 'Templo de Escarcha', x: -760, z: 40, color: '#bfe6ff', region: 'arua', r: 50, wonder: true },
  { id: 'bazaar', name: 'Bazar del Sol', x: -320, z: 50, color: '#f0b060', region: 'valle_sol', r: 55, wonder: true },
  { id: 'golf', name: 'Club Country', x: 300, z: 40, color: '#9fd88a', region: 'country', r: 55, wonder: true },
  { id: 'chapel', name: 'Capilla del Panteón', x: 130, z: 470, color: '#c8c8b0', region: 'muerte', r: 60, wonder: true },
  { id: 'crystal_towers', name: 'Torres de la Unión', x: -600, z: 800, color: '#c08ad0', region: 'union', r: 65, wonder: true },
  { id: 'venice', name: 'Ensenarua Veneciana', x: 950, z: 600, color: '#8fdfc8', region: 'ensenarua', r: 65, wonder: true },
  { id: 'town_hall', name: 'Primer Ayuntamiento', x: -170, z: -80, color: '#d8c8a0', region: 'vida', r: 35, wonder: true },
  { id: 'great_well', name: 'Gran Pozo de Cadenas', x: -120, z: 110, color: '#a8a890', region: 'vida', r: 28, wonder: true },
  { id: 'parque_am', name: 'Parque Andrés Manuel', x: 134, z: 152, color: '#7dffae', region: 'vida', r: 40, wonder: true },
  { id: 'temple', name: 'Templo de la Vida', x: 0, z: -90, color: '#b08060', region: 'vida', r: 24 },
  { id: 'zoologico', name: 'Zoológico de la Abundancia', x: 145, z: -545, color: '#7dd88a', region: 'abundancia', r: 72, wonder: true },
  { id: 'malecon_union', name: 'Malecón de la Unión', x: -760, z: 890, color: '#5ee7ff', region: 'union', r: 110, wonder: true },
  { id: 'dunas_sol', name: 'Dunas del Sol', x: -330, z: 225, color: '#f0b060', region: 'valle_sol', r: 135, wonder: true },
  { id: 'muelle_ensenarua', name: 'Muelle de Ensenarua · Barcos', x: 795, z: 96, color: '#4cc9f0', region: 'ensenarua', r: 42, wonder: true },
  { id: 'playa_hermosa', name: 'Playa Hermosa · Palapas y Olas', x: 965, z: 112, color: '#ffd166', region: 'ensenarua', r: 48, wonder: true },
  { id: 'sierra_rocio', name: 'Sierra del Rocío · Gruta y Mirador', x: 585, z: -265, color: '#768f5c', region: 'country', r: 84, wonder: true },
  { id: 'cerros_roca_roja', name: 'Cerros de Roca Roja · Cráter Oculto', x: 755, z: 640, color: '#c67d4b', region: 'ensenarua', r: 86, wonder: true },
  { id: 'cumbres_escarcha', name: 'Cumbres de Escarcha · Gruta Glacial', x: -985, z: -185, color: '#d2e2ee', region: 'arua', r: 86, wonder: true },
  { id: 'cerro_pirita', name: 'Cerro de Pirita · Grieta del Ámbar', x: 205, z: 580, color: '#b48a58', region: 'muerte', r: 68, wonder: true }
];

// Plan maestro procedural de ciudades (G. De la Unión, V. de la Vida, Ensenarua) y pequeñas villas
export const SETTLEMENT_PLAN = buildSettlementPlan({
  regions: REGIONS,
  landmarks: REGION_LANDMARKS,
  baseRoads: BASE_REGION_ROADS
});

export const SETTLEMENTS = SETTLEMENT_PLAN.settlements;
export const SETTLEMENT_LOTS = SETTLEMENT_PLAN.lots;
export const SETTLEMENT_PLAZAS = SETTLEMENT_PLAN.plazas;
export const REGION_ROADS = [...BASE_REGION_ROADS, ...SETTLEMENT_PLAN.roads];

const ROAD_SEGMENTS_INDEX = (() => {
  const out = [];
  for (const road of REGION_ROADS) {
    const pts = road.points || [];
    const halfW = (road.width || 7) * 0.5;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0];
      const az = pts[i][1];
      const bx = pts[i + 1][0];
      const bz = pts[i + 1][1];
      out.push({
        ax, az, bx, bz, halfW,
        minX: Math.min(ax, bx),
        maxX: Math.max(ax, bx),
        minZ: Math.min(az, bz),
        maxZ: Math.max(az, bz)
      });
    }
  }
  return out;
})();

export function getSettlementAt(x, z, pad = 0) {
  return SETTLEMENT_PLAN.getSettlementAt(x, z, pad);
}

export function getLotsInBounds(minX, maxX, minZ, maxZ) {
  return SETTLEMENT_PLAN.getLotsInBounds(minX, maxX, minZ, maxZ);
}

export function getPlazasInBounds(minX, maxX, minZ, maxZ) {
  return SETTLEMENT_PLAN.getPlazasInBounds(minX, maxX, minZ, maxZ);
}

export function getNearestLot(x, z, maxDist = 20) {
  return SETTLEMENT_PLAN.getNearestLot(x, z, maxDist);
}

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len = dx * dx + dz * dz;
  let t = len > 0 ? ((px - ax) * dx + (pz - az) * dz) / len : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cz = az + dz * t;
  return Math.hypot(px - cx, pz - cz);
}

export function regionAt(x, z) {
  for (const r of REGIONS) {
    if (pointInPolygon(x, z, r.polygon)) return r;
  }
  return null;
}

export function regionById(id) {
  return REGIONS.find(r => r.id === id) || null;
}

export function distanceToPolygonEdge(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distanceToSegment(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
    if (d < best) best = d;
  }
  return best;
}

export function roadMaskAt(x, z) {
  let best = 0;
  for (const s of ROAD_SEGMENTS_INDEX) {
    if (x < s.minX - s.halfW || x > s.maxX + s.halfW || z < s.minZ - s.halfW || z > s.maxZ + s.halfW) continue;
    const d = distanceToSegment(x, z, s.ax, s.az, s.bx, s.bz);
    const m = 1 - Math.min(1, d / s.halfW);
    if (m > best) {
      best = m;
      if (best >= 0.999) return 1;
    }
  }
  return Math.max(best, 0);
}

// Distancia real al eje de la via mas cercana (para banquetas y mobiliario).
export function roadDistanceAt(x, z) {
  let best = Infinity;
  for (const s of ROAD_SEGMENTS_INDEX) {
    if (best < Infinity) {
      if (x < s.minX - best || x > s.maxX + best || z < s.minZ - best || z > s.maxZ + best) continue;
    }
    const d = distanceToSegment(x, z, s.ax, s.az, s.bx, s.bz);
    if (d < best) best = d;
  }
  return best;
}

// Biomas con tratamiento urbano (banquetas, mobiliario de esquina, muros).
export const URBAN_BIOMES = ['sacred', 'urban_coast'];

export function isBridgePath(x, z) {
  return z < -650 && z > -820 && Math.abs(x) < 6.5;
}

export function isDarkBand(x, z) {
  return z < -650 && z > -820 && Math.abs(x) >= 6.5;
}

// Puntos fijos de la linea de costa donde aparecen motos acuaticas.
// Deterministas: se calculan desde el perimetro de las regiones costeras,
// desplazados mar adentro y validados contra el agua visible (|x|,|z| < 940).
export const JETSKI_SPOTS = (() => {
  const spots = [];
  const STEP = 95;
  const OFFSET = 4;
  const WATER_LIMIT = 930;
  for (const r of REGIONS) {
    if (!r.coastal) continue;
    const poly = r.polygon;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 1) continue;
      const nx = -dz / len;
      const nz = dx / len;
      const mx = (a[0] + b[0]) / 2 + nx * 2;
      const mz = (a[1] + b[1]) / 2 + nz * 2;
      const outX = pointInPolygon(mx, mz, poly) ? -nx : nx;
      const outZ = pointInPolygon(mx, mz, poly) ? -nz : nz;
      const steps = Math.max(2, Math.floor(len / STEP));
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        const x = a[0] + dx * t + outX * OFFSET;
        const z = a[1] + dz * t + outZ * OFFSET;
        if (Math.abs(x) > WATER_LIMIT || Math.abs(z) > WATER_LIMIT) continue;
        if (regionAt(x, z) !== null) continue;
        spots.push({
          x: Math.round(x * 10) / 10,
          z: Math.round(z * 10) / 10,
          angle: Math.atan2(-outX, -outZ)
        });
      }
    }
  }
  return spots;
})();
