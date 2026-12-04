// seasons.js - Ciclo de estaciones con paletas visuales.
export const SEASONS = [
  { key: 'spring', name: 'Primavera', icon: '✿' },
  { key: 'summer', name: 'Verano', icon: '☀' },
  { key: 'autumn', name: 'Otoño', icon: '🍂' },
  { key: 'winter', name: 'Invierno', icon: '❄' }
];

export const SEASON_PALETTES = {
  spring: {
    deciduous: [0x6ecf5a, 0x8ee06a, 0x54b84a, 0x9fdd63],
    pine: 0x2f6b3f, trunk: 0x6a4a2a,
    flowers: 1, flowerScale: 1, snow: 0, grass: 0x5aa04a
  },
  summer: {
    deciduous: [0x2f7d32, 0x3f9a3a, 0x256b2a, 0x4fa53c],
    pine: 0x265b33, trunk: 0x6a4a2a,
    flowers: 0.55, flowerScale: 0.9, snow: 0, grass: 0x4f8f45
  },
  autumn: {
    deciduous: [0xd98a2b, 0xc96b22, 0xb5521f, 0xe0a63a],
    pine: 0x2b5c35, trunk: 0x5e4226,
    flowers: 0.15, flowerScale: 0.7, snow: 0, grass: 0x8a7a3a
  },
  winter: {
    deciduous: [0x6b5a4a, 0x7a6a56, 0x5a4c3e, 0x82705c],
    pine: 0x2f5a43, trunk: 0x4a3a2a,
    flowers: 0, flowerScale: 0, snow: 1, grass: 0x9aa7a3
  }
};

export const COLD_BIOMES = new Set(['cold_plateau', 'highland']);

// Modo Cyprex: las 4 estaciones transcurren dentro de un mismo dia.
// Amanecer -> primavera, mediodia -> verano, atardecer -> otono, noche -> invierno.
export function seasonFromDayTime(dayTime) {
  const t = ((Number(dayTime) || 0) % 1 + 1) % 1;
  let key;
  if (t < 0.2) key = 'winter';
  else if (t < 0.45) key = 'spring';
  else if (t < 0.65) key = 'summer';
  else if (t < 0.8) key = 'autumn';
  else key = 'winter';
  const season = SEASONS.find((s) => s.key === key) || SEASONS[0];
  return {
    ...season,
    index: season === SEASONS[0] ? 0 : SEASONS.indexOf(season),
    progress: t,
    cycleProgress: t,
    palette: SEASON_PALETTES[season.key]
  };
}

export function seasonAt(dayIndex, daysPerSeason = 2) {
  const span = Math.max(0.25, Number(daysPerSeason) || 2);
  const total = span * 4;
  const d = ((Number(dayIndex) || 0) % total + total) % total;
  const index = Math.min(3, Math.floor(d / span));
  const season = SEASONS[index];
  const local = (d - index * span) / span;
  return {
    ...season,
    index,
    progress: local,
    cycleProgress: d / total,
    palette: SEASON_PALETTES[season.key]
  };
}

export class SeasonClock {
  constructor(opts = {}) {
    this.daysPerSeason = Math.max(0.25, Number(opts.daysPerSeason) || 2);
    this.current = seasonAt(opts.startDay || 0, this.daysPerSeason);
    this._appliedKey = null;
  }

  update(dayIndex) {
    const next = seasonAt(dayIndex, this.daysPerSeason);
    const changed = next.key !== this.current.key;
    this.current = next;
    return { season: next, changed };
  }

  takeChange() {
    if (this._appliedKey === this.current.key) return null;
    this._appliedKey = this.current.key;
    return this.current;
  }
}
