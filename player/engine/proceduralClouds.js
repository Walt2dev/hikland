// proceduralClouds.js - Sistema de nubes 100% procedurales en GPU (1 draw call)
// impulsado por la estación del año, el ciclo lunar de 28 días (marea alta / baja),
// paletas distintas de atardeceres, iridiscencia solar/nubosa y rayos crepusculares cruzando las nubes.

import * as THREE from 'three';

export const LUNAR_CYCLE_DAYS = 28;

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function damp(cur, target, lambda, dt) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

// 6 paletas distintas de atardeceres / amaneceres e iridiscencia atmosférica
export const SUNSET_PALETTES = [
  {
    id: 'dorado',
    name: 'Atardecer Dorado Imperial',
    horizon: [0.98, 0.56, 0.24],
    zenith: [0.22, 0.20, 0.44],
    cloudLit: [1.0, 0.84, 0.46],
    cloudShadow: [0.56, 0.30, 0.38],
    rayColor: [1.0, 0.86, 0.52],
    iridescence: 0.72
  },
  {
    id: 'flamingo',
    name: 'Atardecer Rosa Flamingo y Coral',
    horizon: [0.99, 0.46, 0.54],
    zenith: [0.24, 0.26, 0.52],
    cloudLit: [1.0, 0.72, 0.76],
    cloudShadow: [0.52, 0.24, 0.46],
    rayColor: [1.0, 0.76, 0.64],
    iridescence: 0.88
  },
  {
    id: 'amatista',
    name: 'Crepúsculo Amatista y Magenta',
    horizon: [0.92, 0.38, 0.64],
    zenith: [0.16, 0.12, 0.38],
    cloudLit: [1.0, 0.66, 0.88],
    cloudShadow: [0.38, 0.18, 0.48],
    rayColor: [0.98, 0.68, 0.94],
    iridescence: 0.95
  },
  {
    id: 'volcanico',
    name: 'Atardecer Fuego Volcánico y Cobre',
    horizon: [0.96, 0.32, 0.18],
    zenith: [0.28, 0.14, 0.26],
    cloudLit: [1.0, 0.64, 0.28],
    cloudShadow: [0.46, 0.16, 0.24],
    rayColor: [1.0, 0.70, 0.36],
    iridescence: 0.66
  },
  {
    id: 'opalo',
    name: 'Atardecer Ópalo Pastel Iridiscente',
    horizon: [0.94, 0.66, 0.62],
    zenith: [0.20, 0.36, 0.56],
    cloudLit: [0.98, 0.88, 0.94],
    cloudShadow: [0.42, 0.44, 0.64],
    rayColor: [0.94, 0.92, 1.0],
    iridescence: 1.0
  },
  {
    id: 'aurora',
    name: 'Crepúsculo Zafiro y Aurora Violeta',
    horizon: [0.64, 0.46, 0.86],
    zenith: [0.10, 0.18, 0.40],
    cloudLit: [0.76, 0.88, 1.0],
    cloudShadow: [0.28, 0.22, 0.52],
    rayColor: [0.78, 0.90, 1.0],
    iridescence: 0.92
  }
];

export function pickSunsetPalette(dayIndex = 0, seasonKey = 'spring', lunarTide = null, override = null) {
  if (override !== null && override !== undefined && override !== '' && override !== 'auto') {
    if (typeof override === 'number' || /^\d+$/.test(String(override))) {
      const idx = ((Math.floor(Number(override)) % SUNSET_PALETTES.length) + SUNSET_PALETTES.length) % SUNSET_PALETTES.length;
      return SUNSET_PALETTES[idx];
    }
    const found = SUNSET_PALETTES.find((p) => p.id === String(override).toLowerCase());
    if (found) return found;
  }
  const seasonOffset = seasonKey === 'summer' ? 1 : (seasonKey === 'autumn' ? 3 : (seasonKey === 'winter' ? 5 : 0));
  const tideBias = lunarTide && lunarTide.tideState === 'alta' ? 3 : 0;
  const d = Math.abs(Math.floor(Number(dayIndex) || 0));
  const idx = (d + seasonOffset + tideBias) % SUNSET_PALETTES.length;
  return SUNSET_PALETTES[idx];
}

// Perfiles meteorológicos base por estación del año
export const SEASON_CLOUD_PRESETS = {
  spring: {
    key: 'spring',
    seasonName: 'Primavera',
    baseType: 'Cúmulos esponjosos (Cumulus)',
    coverage: 0.46,
    density: 0.84,
    puffiness: 0.82,
    cirrus: 0.24,
    scale: 2.35,
    stretch: 1.12,
    speed: 0.017,
    altitude: 0.24,
    topTint: [1.0, 0.99, 0.97],
    bottomTint: [0.74, 0.82, 0.92]
  },
  summer: {
    key: 'summer',
    seasonName: 'Verano',
    baseType: 'Cúmulos altos y Cirros cálidos',
    coverage: 0.34,
    density: 0.76,
    puffiness: 0.92,
    cirrus: 0.44,
    scale: 2.05,
    stretch: 1.05,
    speed: 0.013,
    altitude: 0.30,
    topTint: [1.0, 0.97, 0.91],
    bottomTint: [0.76, 0.80, 0.88]
  },
  autumn: {
    key: 'autumn',
    seasonName: 'Otoño',
    baseType: 'Estratocúmulos ondulados (Stratocumulus)',
    coverage: 0.60,
    density: 0.92,
    puffiness: 0.56,
    cirrus: 0.30,
    scale: 2.85,
    stretch: 1.72,
    speed: 0.025,
    altitude: 0.21,
    topTint: [0.99, 0.93, 0.86],
    bottomTint: [0.64, 0.65, 0.72]
  },
  winter: {
    key: 'winter',
    seasonName: 'Invierno',
    baseType: 'Estratos densos y Nimbostratos',
    coverage: 0.75,
    density: 1.05,
    puffiness: 0.32,
    cirrus: 0.14,
    scale: 1.85,
    stretch: 1.55,
    speed: 0.029,
    altitude: 0.17,
    topTint: [0.90, 0.94, 0.99],
    bottomTint: [0.54, 0.60, 0.70]
  }
};

// Calcula el ciclo lunar exacto de 28 días y la marea (alta/baja + viva/muerta)
export function computeLunarTide(dayIndex = 0, dayTime = 0.38, opts = {}) {
  const offset = Number(opts.lunarDayOffset) || 0;
  const totalDays = (Number(dayIndex) || 0) + (Number(dayTime) || 0) + offset;
  const lunarDay = ((totalDays % LUNAR_CYCLE_DAYS) + LUNAR_CYCLE_DAYS) % LUNAR_CYCLE_DAYS;
  const cycleNorm = lunarDay / LUNAR_CYCLE_DAYS;
  const phaseAngle = cycleNorm * Math.PI * 2;
  const illumination = 0.5 - 0.5 * Math.cos(phaseAngle);
  const waxing = cycleNorm < 0.5;

  const springTide = 0.5 + 0.5 * Math.cos(phaseAngle * 2);
  const lunarHourAngle = (((Number(dayTime) || 0) - cycleNorm) * Math.PI * 2);
  const amplitude = 0.56 + 0.44 * springTide;
  let tideLevel = clamp(Math.cos(lunarHourAngle * 2) * amplitude, -1, 1);

  const override = opts.tideOverride || null;
  if (override === 'alta') tideLevel = 0.88;
  else if (override === 'baja') tideLevel = -0.88;

  const tideState = tideLevel > 0.22 ? 'alta' : (tideLevel < -0.22 ? 'baja' : 'media');
  const isSpring = springTide >= 0.68;

  let lunarPhaseName = 'Luna Nueva';
  if (lunarDay < 1.75 || lunarDay >= 26.25) lunarPhaseName = 'Luna Nueva';
  else if (lunarDay < 5.25) lunarPhaseName = 'Luna Creciente';
  else if (lunarDay < 8.75) lunarPhaseName = 'Cuarto Creciente';
  else if (lunarDay < 12.25) lunarPhaseName = 'Gibosa Creciente';
  else if (lunarDay < 15.75) lunarPhaseName = 'Luna Llena';
  else if (lunarDay < 19.25) lunarPhaseName = 'Gibosa Menguante';
  else if (lunarDay < 22.75) lunarPhaseName = 'Cuarto Menguante';
  else lunarPhaseName = 'Luna Menguante';

  let tideLabel = 'Marea en Transición';
  if (tideState === 'alta') tideLabel = isSpring ? 'Marea Alta Viva' : 'Marea Alta';
  else if (tideState === 'baja') tideLabel = isSpring ? 'Marea Baja Viva' : 'Marea Baja';

  return {
    cycleDays: LUNAR_CYCLE_DAYS,
    lunarDay,
    lunarDayDisplay: Math.floor(lunarDay) + 1,
    cycleNorm,
    illumination,
    waxing,
    lunarPhaseName,
    springTide,
    isSpring,
    tideLevel,
    tideNorm: (tideLevel + 1) * 0.5,
    tideState,
    tideLabel,
    override: override || 'auto'
  };
}

// Combina la estación del año con la marea lunar de 28 días para determinar el tipo de nubes
export function resolveCloudProfile(seasonKey = 'spring', lunarTide = null, opts = {}) {
  const base = SEASON_CLOUD_PRESETS[seasonKey] || SEASON_CLOUD_PRESETS.spring;
  const lt = lunarTide || computeLunarTide(0, 0.38);

  const high = Math.max(0, lt.tideLevel);
  const low = Math.max(0, -lt.tideLevel);
  const springBoost = 0.72 + 0.48 * lt.springTide;

  const coverage = clamp(base.coverage + high * 0.21 * springBoost - low * 0.17, 0.16, 0.90);
  const density = clamp(base.density + high * 0.24 * springBoost - low * 0.16, 0.45, 1.32);
  const puffiness = clamp(base.puffiness + high * 0.16 - low * 0.24, 0.18, 1.0);
  const cirrus = clamp(base.cirrus - high * 0.14 + low * 0.38, 0.05, 0.85);
  const scale = clamp(base.scale - high * 0.22 + low * 0.28, 1.5, 3.4);
  const stretch = clamp(base.stretch - high * 0.10 + low * 0.45, 1.0, 2.4);
  const speed = clamp(base.speed * (1 + high * 0.28 + lt.springTide * 0.14), 0.008, 0.055);
  const altitude = clamp(base.altitude - high * 0.045 + low * 0.055, 0.13, 0.38);

  let cloudType = base.baseType;
  if (lt.tideState === 'alta') {
    if (base.key === 'spring') cloudType = lt.isSpring ? 'Cúmulos Marinos de Marea Viva' : 'Cúmulos Húmedos de Marea Alta';
    else if (base.key === 'summer') cloudType = 'Torres Convectivas y Cúmulos Costeros';
    else if (base.key === 'autumn') cloudType = 'Estratocúmulos Marinos Densos';
    else cloudType = lt.isSpring ? 'Nimbostratos de Marea Viva' : 'Estratos Invernales Bajos';
  } else if (lt.tideState === 'baja') {
    if (base.key === 'spring') cloudType = 'Cúmulos Suaves y Cirros Altos';
    else if (base.key === 'summer') cloudType = 'Cirros de Verano y Cielo Despejado';
    else if (base.key === 'autumn') cloudType = 'Altocúmulos Finos de Marea Baja';
    else cloudType = 'Cirrostratos Fríos de Marea Baja';
  }

  const sunset = pickSunsetPalette(opts.dayIndex || 0, base.key, lt, opts.sunsetOverride);

  return {
    seasonKey: base.key,
    seasonName: base.seasonName,
    cloudType,
    coverage,
    density,
    puffiness,
    cirrus,
    scale,
    stretch,
    speed,
    altitude,
    topTint: base.topTint,
    bottomTint: base.bottomTint,
    lunarTide: lt,
    sunset
  };
}

function buildCloudFragmentShader(octaves = 4, raySteps = 6) {
  const oct = Math.max(3, Math.min(5, Math.round(octaves)));
  const steps = Math.max(4, Math.min(8, Math.round(raySteps)));
  return [
    'precision highp float;',
    'uniform float uTime;',
    'uniform float uCoverage;',
    'uniform float uDensity;',
    'uniform float uPuffiness;',
    'uniform float uCirrus;',
    'uniform float uScale;',
    'uniform float uStretch;',
    'uniform float uAltitude;',
    'uniform float uOpacity;',
    'uniform float uDay;',
    'uniform float uWarm;',
    'uniform float uMoonIllum;',
    'uniform float uEclipseDim;',
    'uniform float uIridescence;',
    'uniform vec3 uSunDir;',
    'uniform vec3 uMoonDir;',
    'uniform vec3 uTopColor;',
    'uniform vec3 uBottomColor;',
    'uniform vec3 uSunColor;',
    'uniform vec3 uHorizonColor;',
    'uniform vec3 uSunsetLit;',
    'uniform vec3 uSunsetShadow;',
    'uniform vec3 uRayColor;',
    'varying vec3 vDir;',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  float a = hash21(i);',
    '  float b = hash21(i + vec2(1.0, 0.0));',
    '  float c = hash21(i + vec2(0.0, 1.0));',
    '  float d = hash21(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
    '}',
    '',
    'const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);',
    '',
    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    `  for (int i = 0; i < ${oct}; i++) {`,
    '    v += a * noise(p);',
    '    p = ROT * p * 2.04 + vec2(13.1, 7.7);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',
    '',
    'float billow(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.54;',
    `  for (int i = 0; i < ${Math.max(3, oct - 1)}; i++) {`,
    '    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);',
    '    v += a * (n * n);',
    '    p = ROT * p * 2.07 + vec2(4.2, 9.5);',
    '    a *= 0.48;',
    '  }',
    '  return v;',
    '}',
    '',
    '// Espectro iridiscente nacarado (difracción en gotas y cristales de hielo de las nubes)',
    'vec3 iridescentColor(float phase) {',
    '  return 0.56 + 0.44 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));',
    '}',
    '',
    '// Densidad rápida para el ray-march de rayos crepusculares atravesando las nubes',
    'float fastCloudMask(vec2 uvSample, vec2 wind) {',
    '  vec2 q = vec2(uvSample.x / uStretch, uvSample.y) * uScale + wind;',
    '  float n = noise(q) * 0.62 + noise(ROT * q * 2.05 + vec2(9.1, 4.3)) * 0.38;',
    '  float th = 1.0 - clamp(uCoverage, 0.12, 0.92);',
    '  return smoothstep(th - 0.12, th + 0.26, n);',
    '}',
    '',
    'void main() {',
    '  vec3 d = normalize(vDir);',
    '  if (d.y < 0.012 || uOpacity <= 0.005) discard;',
    '',
    '  vec3 sDir = normalize(uSunDir);',
    '  vec3 mDir = normalize(uMoonDir);',
    '  float sunAlign = max(dot(d, sDir), 0.0);',
    '  float moonAlign = max(dot(d, mDir), 0.0);',
    '',
    '  // Proyección perspectiva sobre plano celeste curvo',
    '  vec2 uv = d.xz / (d.y + uAltitude);',
    '  vec2 wind = vec2(uTime, uTime * 0.38);',
    '  vec2 pMain = vec2(uv.x / uStretch, uv.y) * uScale + wind;',
    '',
    '  // Forma principal: cúmulos algodonosos (billow) <-> estratos suaves (fbm)',
    '  float nBase = fbm(pMain);',
    '  float nBill = billow(pMain * 1.18 - wind * 0.25);',
    '  float shape = mix(nBase, nBill * 0.86 + nBase * 0.26, uPuffiness);',
    '',
    '  float thresh = 1.0 - clamp(uCoverage, 0.12, 0.92);',
    '  float mainCloud = smoothstep(thresh - 0.14, thresh + 0.30, shape);',
    '  mainCloud = pow(clamp(mainCloud, 0.0, 1.0), mix(1.35, 0.85, uDensity * 0.55));',
    '',
    '  // Capa superior de cirros filamentosos',
    '  vec2 pCir = vec2(uv.x * 0.55, uv.y * 2.65) * (uScale * 0.95) + wind * 1.45;',
    '  float warp = noise(pCir * 0.65);',
    '  float cNoise = fbm(pCir + vec2(warp * 1.6, -warp * 0.8));',
    '  float cirrusMask = smoothstep(0.54, 0.84, cNoise) * uCirrus * 0.75;',
    '',
    '  // Iluminación direccional solar/lunar sobre el volumen nuboso',
    '  vec3 lightDir = uDay > 0.25 ? sDir : mDir;',
    '  vec2 lightStep = normalize(lightDir.xz + vec2(0.0001)) * (0.14 / max(0.28, d.y + 0.18));',
    '  float nLit = fbm(pMain + lightStep * uScale * 0.25);',
    '  float selfLit = clamp(0.56 + (shape - nLit) * 2.35, 0.10, 1.0);',
    '',
    '  // Coloración rica de atardeceres distintos (múltiples tonalidades en cimas y bases)',
    '  float sunsetMix = clamp(uWarm * 1.15, 0.0, 1.0);',
    '  vec3 dayTop = mix(uTopColor, uSunsetLit, sunsetMix * 0.88);',
    '  vec3 dayBot = mix(uBottomColor, uSunsetShadow, sunsetMix * 0.86);',
    '  // Variación tonal a través del cielo: las nubes lejanas al sol toman tonos más violeta/fríos',
    '  vec3 antiSunTint = mix(dayBot, uSunsetShadow * 0.85 + vec3(0.08, 0.06, 0.16), (1.0 - sunAlign) * sunsetMix * 0.65);',
    '  vec3 nightTop = vec3(0.16, 0.21, 0.34) * (0.45 + uMoonIllum * 0.95);',
    '  vec3 nightBot = vec3(0.04, 0.06, 0.12) * (0.55 + uMoonIllum * 0.65);',
    '',
    '  vec3 topCol = mix(nightTop, dayTop, uDay) * uEclipseDim;',
    '  vec3 botCol = mix(nightBot, antiSunTint, uDay) * uEclipseDim;',
    '  vec3 col = mix(botCol, topCol, selfLit);',
    '',
    '  // Iridiscencia real en bordes delgados de nubes, cirros y corona alrededor del Sol',
    '  float cloudBody = clamp(mainCloud * uDensity * 0.88 + cirrusMask * (1.0 - mainCloud * 0.62), 0.0, 0.94);',
    '  float thinEdge = smoothstep(0.03, 0.36, cloudBody) * (1.0 - smoothstep(0.42, 0.90, cloudBody));',
    '  float iridZone = smoothstep(0.45, 0.97, sunAlign) * (1.0 - smoothstep(0.985, 1.0, sunAlign));',
    '  float iridPhase = (1.0 - sunAlign) * 7.5 + shape * 1.8 + cNoise * 0.9 + uTime * 0.22;',
    '  vec3 iridCol = iridescentColor(iridPhase);',
    '  float iridStrength = uIridescence * uDay * uEclipseDim * (thinEdge * (0.28 + iridZone * 1.15) + cirrusMask * iridZone * 0.95);',
    '  col = mix(col, mix(col, iridCol, 0.72) + iridCol * 0.26, clamp(iridStrength, 0.0, 0.85));',
    '',
    '  // Destello solar plateado + halo iridiscente en bordes cercanos al Sol y Luna',
    '  float silverSun = pow(sunAlign, 6.0) * (0.48 + sunsetMix * 0.62) * uDay;',
    '  float silverMoon = pow(moonAlign, 8.0) * (0.28 + uMoonIllum * 0.55) * (1.0 - uDay);',
    '  col += mix(uSunColor, iridCol, uIridescence * 0.35) * silverSun * (1.0 - mainCloud * 0.42) * uEclipseDim;',
    '  col += vec3(0.68, 0.80, 1.0) * silverMoon * (1.0 - mainCloud * 0.4);',
    '',
    '  vec3 cirCol = mix(topCol * 1.08, mix(uSunsetLit, iridCol, uIridescence * 0.38), (0.35 + sunsetMix * 0.55) * uDay);',
    '  col = mix(cirCol, col, clamp(mainCloud * 1.15, 0.0, 1.0));',
    '',
    '  // Rayos crepusculares (God Rays) que atraviesan y se cruzan entre los claros de las nubes',
    '  float sunVis = smoothstep(-0.08, 0.16, sDir.y) * uDay * uEclipseDim;',
    '  float godRayAlpha = 0.0;',
    '  vec3 godRayCol = vec3(0.0);',
    '  if (sunVis > 0.01 && sunAlign > 0.22) {',
    '    vec2 sunUv = sDir.xz / (max(sDir.y, 0.08) + uAltitude);',
    '    vec2 rayDelta = (sunUv - uv) * 0.115;',
    '    // Limita longitud del paso cerca del horizonte para mantener rayos nítidos y suaves',
    '    float dLen = length(rayDelta);',
    '    if (dLen > 0.42) rayDelta *= (0.42 / dLen);',
    '    float accum = 0.0;',
    '    float weight = 1.0;',
    '    vec2 samplePos = uv;',
    `    for (int i = 0; i < ${steps}; i++) {`,
    '      samplePos += rayDelta;',
    '      float occ = fastCloudMask(samplePos, wind);',
    '      // Luz que se filtra por los huecos entre nubes',
    '      accum += (1.0 - occ) * weight;',
    '      weight *= 0.82;',
    '    }',
    `    accum /= ${(steps * 0.58).toFixed(2)};`,
    '    // Dos abanicos de haces cruzados modulados por el ángulo alrededor del Sol y los bordes nubosos',
    '    vec3 upRef = abs(sDir.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);',
    '    vec3 tanU = normalize(cross(upRef, sDir));',
    '    vec3 tanV = cross(sDir, tanU);',
    '    float ang = atan(dot(d, tanV), dot(d, tanU));',
    '    float shaftA = pow(0.5 + 0.5 * sin(ang * 11.0 + uTime * 0.7 + warp * 2.2), 2.6);',
    '    float shaftB = pow(0.5 + 0.5 * sin(ang * 17.0 - uTime * 0.55 - nBase * 3.1), 3.0);',
    '    float crossedShafts = clamp(shaftA * 0.65 + shaftB * 0.55 + shaftA * shaftB * 0.65, 0.0, 1.35);',
    '    float radialFalloff = pow(sunAlign, 2.4) * smoothstep(0.22, 0.65, sunAlign);',
    '    // Se potencian cuando hay nubes parciales y en atardecer/amanecer',
    '    float cloudGapBoost = 0.48 + 0.52 * smoothstep(0.18, 0.65, uCoverage);',
    '    float rayStrength = accum * crossedShafts * radialFalloff * sunVis * cloudGapBoost * (0.48 + sunsetMix * 0.62);',
    '    vec3 rayIrid = iridescentColor(ang * 0.25 + (1.0 - sunAlign) * 4.5 + uTime * 0.12);',
    '    godRayCol = mix(uRayColor, rayIrid, uIridescence * 0.34) * (1.18 + sunsetMix * 0.35);',
    '    godRayAlpha = clamp(rayStrength * 0.64, 0.0, 0.58);',
    '  }',
    '',
    '  // Integración atmosférica suave hacia el horizonte',
    '  float horizonFade = smoothstep(0.015, 0.22, d.y);',
    '  col = mix(uHorizonColor, col, smoothstep(0.03, 0.30, d.y));',
    '  float cloudAlpha = cloudBody * horizonFade * uOpacity;',
    '  float rayVisAlpha = godRayAlpha * smoothstep(0.01, 0.14, d.y) * uOpacity;',
    '  float finalAlpha = clamp(cloudAlpha + rayVisAlpha * (1.0 - cloudAlpha * 0.55), 0.0, 0.96);',
    '  if (finalAlpha < 0.008) discard;',
    '  // Los rayos cruzan y bañan tanto los huecos del cielo como los bordes de las nubes',
    '  vec3 outCol = mix(godRayCol, col, clamp(cloudAlpha / max(finalAlpha, 0.001), 0.0, 1.0));',
    '  outCol += godRayCol * rayVisAlpha * (0.45 + thinEdge * 0.75);',
    '  gl_FragColor = vec4(outCol, finalAlpha);',
    '}'
  ].join('\n');
}

export class ProceduralCloudDome {
  constructor(parent, opts = {}) {
    this.parent = parent || null;
    this.radius = opts.radius || 760;
    this.quality = opts.quality || 'media';
    this.enabled = opts.enabled !== false;

    this.season = opts.season || 'spring';
    this.tideOverride = null;
    this.lunarDayOffset = 0;
    this.sunsetOverride = null;

    this._driftClock = 0;
    this._currentProfile = resolveCloudProfile(this.season, computeLunarTide(0, 0.38));

    const octaves = this.quality === 'baja' ? 3 : (this.quality === 'alta' ? 5 : 4);
    const raySteps = this.quality === 'baja' ? 4 : (this.quality === 'alta' ? 8 : 6);
    const segW = this.quality === 'baja' ? 24 : 36;
    const segH = this.quality === 'baja' ? 14 : 20;

    const sunPal = this._currentProfile.sunset;
    this.uniforms = {
      uTime: { value: 0 },
      uCoverage: { value: this._currentProfile.coverage },
      uDensity: { value: this._currentProfile.density },
      uPuffiness: { value: this._currentProfile.puffiness },
      uCirrus: { value: this._currentProfile.cirrus },
      uScale: { value: this._currentProfile.scale },
      uStretch: { value: this._currentProfile.stretch },
      uAltitude: { value: this._currentProfile.altitude },
      uOpacity: { value: this.enabled ? 0.95 : 0 },
      uDay: { value: 1 },
      uWarm: { value: 0 },
      uMoonIllum: { value: 0.5 },
      uEclipseDim: { value: 1 },
      uIridescence: { value: sunPal.iridescence },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uTopColor: { value: new THREE.Color(...this._currentProfile.topTint) },
      uBottomColor: { value: new THREE.Color(...this._currentProfile.bottomTint) },
      uSunColor: { value: new THREE.Color(1, 0.95, 0.86) },
      uHorizonColor: { value: new THREE.Color(0.66, 0.80, 0.90) },
      uSunsetLit: { value: new THREE.Color(...sunPal.cloudLit) },
      uSunsetShadow: { value: new THREE.Color(...sunPal.cloudShadow) },
      uRayColor: { value: new THREE.Color(...sunPal.rayColor) }
    };

    // Semiesfera superior abierta: 1 solo draw call GPU (nubes + iridiscencia + rayos crepusculares)
    this.geometry = new THREE.SphereGeometry(this.radius, segW, segH, 0, Math.PI * 2, 0, Math.PI * 0.52);
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = position;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: buildCloudFragmentShader(octaves, raySteps)
    });
    this.material.userData.outlineParameters = { alpha: 0 };

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.name = 'hikland_procedural_clouds';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
    this.mesh.visible = this.enabled;
    if (this.parent) this.parent.add(this.mesh);

    this._tmpTop = new THREE.Color();
    this._tmpBot = new THREE.Color();
    this._tmpSunLit = new THREE.Color();
    this._tmpSunShad = new THREE.Color();
    this._tmpRay = new THREE.Color();
  }

  setEnabled(on) {
    this.enabled = on !== false;
    if (!this.enabled) {
      this.mesh.visible = false;
      this.uniforms.uOpacity.value = 0;
    }
  }

  setSeason(seasonKey) {
    if (SEASON_CLOUD_PRESETS[seasonKey]) this.season = seasonKey;
  }

  setTideOverride(mode) {
    if (mode === 'alta' || mode === 'baja') this.tideOverride = mode;
    else this.tideOverride = null;
  }

  setLunarDayOffset(days) {
    this.lunarDayOffset = Number.isFinite(Number(days)) ? Number(days) : 0;
  }

  setSunsetOverride(preset) {
    if (preset === null || preset === undefined || preset === '' || preset === 'auto') {
      this.sunsetOverride = null;
    } else {
      this.sunsetOverride = preset;
    }
  }

  getStatus() {
    return {
      enabled: this.enabled,
      ...this._currentProfile
    };
  }

  update(dt, params = {}) {
    const step = clamp(Number(dt) || 0.016, 0.001, 0.1);
    if (params.season && SEASON_CLOUD_PRESETS[params.season]) {
      this.season = params.season;
    }
    if ('tideOverride' in params) {
      this.setTideOverride(params.tideOverride);
    }
    if ('lunarDayOffset' in params && Number.isFinite(Number(params.lunarDayOffset))) {
      this.lunarDayOffset = Number(params.lunarDayOffset);
    }
    if ('sunsetOverride' in params) {
      this.setSunsetOverride(params.sunsetOverride);
    }

    const lunarTide = params.lunarTide || computeLunarTide(params.dayIndex || 0, params.dayTime || 0.38, {
      tideOverride: this.tideOverride,
      lunarDayOffset: this.lunarDayOffset
    });
    const profile = resolveCloudProfile(this.season, lunarTide, {
      dayIndex: params.dayIndex || 0,
      sunsetOverride: this.sunsetOverride
    });
    this._currentProfile = profile;

    if (!this.enabled) {
      this.mesh.visible = false;
      this.uniforms.uOpacity.value = 0;
      return profile;
    }

    this.mesh.visible = true;
    this._driftClock += step * profile.speed;
    this.uniforms.uTime.value = this._driftClock;

    const rate = 1.6;
    const u = this.uniforms;
    u.uCoverage.value = damp(u.uCoverage.value, profile.coverage, rate, step);
    u.uDensity.value = damp(u.uDensity.value, profile.density, rate, step);
    u.uPuffiness.value = damp(u.uPuffiness.value, profile.puffiness, rate, step);
    u.uCirrus.value = damp(u.uCirrus.value, profile.cirrus, rate, step);
    u.uScale.value = damp(u.uScale.value, profile.scale, rate, step);
    u.uStretch.value = damp(u.uStretch.value, profile.stretch, rate, step);
    u.uAltitude.value = damp(u.uAltitude.value, profile.altitude, rate, step);
    u.uIridescence.value = damp(u.uIridescence.value, profile.sunset.iridescence, rate, step);

    const pal = params.palette || {};
    const day = clamp(pal.day != null ? pal.day : 0.9, 0, 1);
    const warm = clamp(pal.warm || 0, 0, 1);
    const eclipseDim = clamp(params.eclipseDim != null ? params.eclipseDim : 1, 0.14, 1);
    const nightVis = 0.24 + lunarTide.illumination * 0.44 + Math.max(0, lunarTide.tideLevel) * 0.16;
    const targetOpacity = clamp(day * 0.94 + (1 - day) * nightVis, 0.22, 0.96);
    u.uOpacity.value = damp(u.uOpacity.value, targetOpacity, 2.2, step);
    u.uDay.value = day;
    u.uWarm.value = warm;
    u.uMoonIllum.value = lunarTide.illumination;
    u.uEclipseDim.value = eclipseDim;

    if (params.sunDir) u.uSunDir.value.copy(params.sunDir);
    if (params.moonDir) u.uMoonDir.value.copy(params.moonDir);
    if (pal.sunColor) u.uSunColor.value.setRGB(pal.sunColor[0], pal.sunColor[1], pal.sunColor[2]);
    if (pal.horizon) u.uHorizonColor.value.setRGB(pal.horizon[0] * eclipseDim, pal.horizon[1] * eclipseDim, pal.horizon[2] * eclipseDim);

    const colLerp = Math.min(1, step * 2.0);
    this._tmpTop.setRGB(profile.topTint[0], profile.topTint[1], profile.topTint[2]);
    this._tmpBot.setRGB(profile.bottomTint[0], profile.bottomTint[1], profile.bottomTint[2]);
    this._tmpSunLit.setRGB(profile.sunset.cloudLit[0], profile.sunset.cloudLit[1], profile.sunset.cloudLit[2]);
    this._tmpSunShad.setRGB(profile.sunset.cloudShadow[0], profile.sunset.cloudShadow[1], profile.sunset.cloudShadow[2]);
    this._tmpRay.setRGB(profile.sunset.rayColor[0], profile.sunset.rayColor[1], profile.sunset.rayColor[2]);
    u.uTopColor.value.lerp(this._tmpTop, colLerp);
    u.uBottomColor.value.lerp(this._tmpBot, colLerp);
    u.uSunsetLit.value.lerp(this._tmpSunLit, colLerp);
    u.uSunsetShadow.value.lerp(this._tmpSunShad, colLerp);
    u.uRayColor.value.lerp(this._tmpRay, colLerp);

    return profile;
  }

  dispose() {
    if (this.mesh && this.mesh.parent) this.mesh.parent.remove(this.mesh);
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
  }
}
