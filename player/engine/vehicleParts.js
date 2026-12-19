// vehicleParts.js - Sistema técnico de 6 partes, mejoras (Tier 1-4) y desgaste estilo Burnout.
// Fuente única de verdad para Taller Físico, Taller 3D, vehicles.js y Sandbox.

export const PART_IDS = ['engine', 'chassis', 'suspension', 'tires', 'transmission', 'body'];

export const VEHICLE_PARTS = {
  engine: {
    id: 'engine',
    name: 'Motor y Turbo',
    short: 'Motor',
    icon: '🔥',
    statLabel: 'Velocidad y aceleración',
    tiers: [
      { tier: 1, name: 'Estándar',   price: 0,    speed: 1.00, accel: 1.00 },
      { tier: 2, name: 'Sport',      price: 220,  speed: 1.12, accel: 1.16 },
      { tier: 3, name: 'V8 Biturbo', price: 540,  speed: 1.24, accel: 1.32 },
      { tier: 4, name: 'Baja Pro',   price: 1050, speed: 1.36, accel: 1.48 }
    ]
  },
  chassis: {
    id: 'chassis',
    name: 'Chasis y Defensas',
    short: 'Chasis',
    icon: '🛡️',
    statLabel: 'Resistencia a golpes',
    tiers: [
      { tier: 1, name: 'Fábrica',          price: 0,   armor: 1.00 },
      { tier: 2, name: 'Reforzado',        price: 180, armor: 1.30 },
      { tier: 3, name: 'Jaula Rally',      price: 460, armor: 1.65 },
      { tier: 4, name: 'Blindaje Titanio', price: 920, armor: 2.10 }
    ]
  },
  suspension: {
    id: 'suspension',
    name: 'Suspensión',
    short: 'Suspensión',
    icon: '🌀',
    statLabel: 'Saltos en dunas y rebote',
    tiers: [
      { tier: 1, name: 'Urbana',           price: 0,   travel: 1.00, stability: 1.00 },
      { tier: 2, name: 'Coilover Sport',   price: 200, travel: 1.18, stability: 1.18 },
      { tier: 3, name: 'Off-Road Largo',   price: 490, travel: 1.38, stability: 1.35 },
      { tier: 4, name: 'Bypass Baja 1000', price: 980, travel: 1.60, stability: 1.55 }
    ]
  },
  tires: {
    id: 'tires',
    name: 'Llantas y Frenos',
    short: 'Llantas',
    icon: '🛞',
    statLabel: 'Control, giro y frenado',
    tiers: [
      { tier: 1, name: 'Calle',        price: 0,   turn: 1.00, brake: 1.00 },
      { tier: 2, name: 'Todo Terreno', price: 170, turn: 1.12, brake: 1.16 },
      { tier: 3, name: 'Arena/Dunas',  price: 420, turn: 1.24, brake: 1.32 },
      { tier: 4, name: 'Competición',  price: 860, turn: 1.36, brake: 1.48 }
    ]
  },
  transmission: {
    id: 'transmission',
    name: 'Transmisión',
    short: 'Transmisión',
    icon: '⚙️',
    statLabel: 'Rendimiento y recarga turbo',
    tiers: [
      { tier: 1, name: 'Estándar',       price: 0,   fuelBurn: 1.00, turboRec: 1.00, slope: 1.00 },
      { tier: 2, name: 'Relación Corta', price: 190, fuelBurn: 0.88, turboRec: 1.20, slope: 0.90 },
      { tier: 3, name: '4×4 Bloqueable', price: 450, fuelBurn: 0.76, turboRec: 1.42, slope: 0.78 },
      { tier: 4, name: 'Secuencial Pro', price: 890, fuelBurn: 0.64, turboRec: 1.68, slope: 0.65 }
    ]
  },
  body: {
    id: 'body',
    name: 'Carrocería / Aero',
    short: 'Carrocería',
    icon: '🏁',
    statLabel: 'Estabilidad aérea y estética',
    tiers: [
      { tier: 1, name: 'Serie',          price: 0,   airCtrl: 1.00, durability: 1.00 },
      { tier: 2, name: 'Kit Sport',      price: 160, airCtrl: 1.18, durability: 1.20 },
      { tier: 3, name: 'Kit Dunas',      price: 390, airCtrl: 1.36, durability: 1.42 },
      { tier: 4, name: 'Carbono Ligero', price: 820, airCtrl: 1.56, durability: 1.70 }
    ]
  }
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function defaultPartsState() {
  const tiers = {};
  const wear = {};
  for (const id of PART_IDS) {
    tiers[id] = 0; // índice 0..3 -> Tier 1..4
    wear[id] = 100; // 100 = intacto, 0 = destruido
  }
  return { tiers, wear };
}

export function normalizePartsState(raw) {
  const def = defaultPartsState();
  if (!raw || typeof raw !== 'object') return def;
  for (const id of PART_IDS) {
    const t = raw.tiers && Number.isFinite(Number(raw.tiers[id])) ? Math.round(Number(raw.tiers[id])) : 0;
    const w = raw.wear && Number.isFinite(Number(raw.wear[id])) ? Number(raw.wear[id]) : 100;
    def.tiers[id] = clamp(t, 0, 3);
    def.wear[id] = clamp(w, 0, 100);
  }
  return def;
}

export function getPartTierSpec(partId, tierIndex = 0) {
  const part = VEHICLE_PARTS[partId];
  if (!part) return null;
  return part.tiers[clamp(Math.round(Number(tierIndex) || 0), 0, part.tiers.length - 1)];
}

export function getUpgradeInfo(parts, partId) {
  const p = normalizePartsState(parts);
  const part = VEHICLE_PARTS[partId];
  if (!part) return null;
  const curIdx = p.tiers[partId];
  const current = part.tiers[curIdx];
  const next = curIdx < part.tiers.length - 1 ? part.tiers[curIdx + 1] : null;
  return { partId, part, curIdx, current, next, maxed: !next };
}

export function getRepairCost(parts, partId) {
  const p = normalizePartsState(parts);
  const missing = Math.max(0, 100 - (p.wear[partId] ?? 100));
  if (missing < 1) return 0;
  const tierFactor = 1 + (p.tiers[partId] || 0) * 0.25;
  return Math.max(5, Math.round(missing * 0.65 * tierFactor));
}

export function getRepairAllCost(parts) {
  let sum = 0;
  for (const id of PART_IDS) sum += getRepairCost(parts, id);
  return sum > 0 ? Math.max(5, Math.round(sum * 0.85)) : 0; // 15% descuento por paquete completo
}

export function repairPart(parts, partId) {
  const p = normalizePartsState(parts);
  if (partId === 'all') {
    for (const id of PART_IDS) p.wear[id] = 100;
  } else if (PART_IDS.includes(partId)) {
    p.wear[partId] = 100;
  }
  return p;
}

export function computeOverallHealth(parts) {
  const p = normalizePartsState(parts);
  // Motor y Chasis pesan más en la integridad global
  const weighted =
    p.wear.engine * 0.26 +
    p.wear.chassis * 0.24 +
    p.wear.suspension * 0.14 +
    p.wear.tires * 0.14 +
    p.wear.transmission * 0.11 +
    p.wear.body * 0.11;
  return Math.round(clamp(weighted, 0, 100));
}

// Multiplicadores físicos efectivos en tiempo real (combina Tier instalado + desgaste actual)
export function computeEffectiveModifiers(parts) {
  const p = normalizePartsState(parts);
  const engT = getPartTierSpec('engine', p.tiers.engine);
  const chsT = getPartTierSpec('chassis', p.tiers.chassis);
  const susT = getPartTierSpec('suspension', p.tiers.suspension);
  const tirT = getPartTierSpec('tires', p.tiers.tires);
  const trnT = getPartTierSpec('transmission', p.tiers.transmission);
  const bodT = getPartTierSpec('body', p.tiers.body);

  const wEng = p.wear.engine / 100;
  const wChs = p.wear.chassis / 100;
  const wSus = p.wear.suspension / 100;
  const wTir = p.wear.tires / 100;
  const wTrn = p.wear.transmission / 100;
  const wBod = p.wear.body / 100;

  // El desgaste penaliza suavemente al principio y fuerte debajo del 40%
  const engPenalty = wEng < 0.45 ? 0.58 + (wEng / 0.45) * 0.42 : 1;
  const tirPenalty = wTir < 0.40 ? 0.52 + (wTir / 0.40) * 0.48 : 1;
  const susPenalty = wSus < 0.40 ? 0.55 + (wSus / 0.40) * 0.45 : 1;
  const trnBurnPenalty = wTrn < 0.45 ? 1 + (0.45 - wTrn) * 1.4 : 1;

  const overall = computeOverallHealth(p);
  let engineState = 'ok';
  if (p.wear.engine <= 0 || overall <= 0) engineState = 'exploded';
  else if (p.wear.engine <= 14 || overall <= 14) engineState = 'fire';
  else if (p.wear.engine <= 28 || overall <= 28) engineState = 'dark_smoke';
  else if (p.wear.engine <= 50 || overall <= 48) engineState = 'smoke';

  return {
    speedMult: engT.speed * engPenalty,
    accelMult: engT.accel * engPenalty,
    armorMult: chsT.armor * (0.72 + wChs * 0.28),
    suspTravelMult: susT.travel * susPenalty,
    suspStabilityMult: susT.stability * susPenalty,
    turnMult: tirT.turn * tirPenalty,
    brakeMult: tirT.brake * tirPenalty,
    fuelBurnMult: trnT.fuelBurn * trnBurnPenalty,
    turboRecMult: trnT.turboRec * (0.65 + wTrn * 0.35),
    slopeMult: trnT.slope,
    airCtrlMult: bodT.airCtrl * (0.7 + wBod * 0.3),
    bodyDurabilityMult: bodT.durability,
    // Efectos visuales/físicos de desgaste
    leanBias: wSus < 0.4 ? (0.4 - wSus) * 0.22 : 0, // chasis caído hacia un lado
    steerJitter: wTir < 0.35 ? (0.35 - wTir) * 0.28 : 0,
    headlightFlicker: wChs < 0.32 || wBod < 0.25,
    overallHealth: overall,
    engineState
  };
}

// 5 barras técnicas (0-100) para mostrar en el Taller Físico y Taller 3D
export function computeDisplayStats(preset = {}, parts = null) {
  const p = normalizePartsState(parts);
  const engT = getPartTierSpec('engine', p.tiers.engine);
  const chsT = getPartTierSpec('chassis', p.tiers.chassis);
  const susT = getPartTierSpec('suspension', p.tiers.suspension);
  const tirT = getPartTierSpec('tires', p.tiers.tires);
  const trnT = getPartTierSpec('transmission', p.tiers.transmission);
  const bodT = getPartTierSpec('body', p.tiers.body);

  const baseSpd = Number(preset.maxSpeed) || 32;
  const baseTurn = Number(preset.turn) || 1.6;
  const baseBrake = Number(preset.brake) || 24;
  const baseHealth = Number(preset.health) || 110;
  const style = preset.bodyStyle || 'sedan';
  const baseSusp = style === 'trophy' || style === 'monster' ? 68
    : (style === 'buggy' || style === 'moto' || style === 'atv4x4' ? 62
      : (style === 'pickup' || style === 'suv' ? 54 : 38));

  return {
    velocidad:   Math.round(clamp(((baseSpd * engT.speed) / 62) * 100, 12, 100)),
    control:     Math.round(clamp((((baseTurn * tirT.turn) * 16 + (baseBrake * tirT.brake) * 0.85) / 72) * 100, 15, 100)),
    rendimiento: Math.round(clamp((1 / trnT.fuelBurn) * 48 + (trnT.turboRec - 1) * 32 + 12, 15, 100)),
    resistencia: Math.round(clamp(((baseHealth * chsT.armor) / 420) * 100, 15, 100)),
    suspension:  Math.round(clamp(baseSusp * susT.travel * (0.9 + bodT.airCtrl * 0.1), 15, 100))
  };
}

// Distribución de desgaste según el tipo de golpe/acrobacia (estilo Burnout)
const IMPACT_WEIGHTS = {
  wall_front:   { engine: 0.42, chassis: 0.28, body: 0.24, suspension: 0.06 },
  wall_side:    { body: 0.38, chassis: 0.30, tires: 0.22, suspension: 0.10 },
  wall_rear:    { transmission: 0.36, body: 0.32, chassis: 0.24, suspension: 0.08 },
  landing_hard: { suspension: 0.46, tires: 0.26, chassis: 0.16, engine: 0.12 },
  rollover:     { body: 0.40, chassis: 0.32, engine: 0.16, suspension: 0.12 },
  collision:    { chassis: 0.32, body: 0.28, engine: 0.22, tires: 0.10, suspension: 0.08 }
};

export function applyImpactWear(parts, kind = 'wall_front', rawSeverity = 10) {
  const p = normalizePartsState(parts);
  const sev = Math.max(0, Number(rawSeverity) || 0);
  if (sev <= 0.5) return { parts: p, totalDamage: 0, damageByPart: {}, detached: [], overallHealth: computeOverallHealth(p) };

  const mods = computeEffectiveModifiers(p);
  const weights = IMPACT_WEIGHTS[kind] || IMPACT_WEIGHTS.collision;
  const effectiveSev = sev / Math.max(0.75, mods.armorMult);

  const damageByPart = {};
  const detached = [];
  let totalDamage = 0;

  for (const [partId, w] of Object.entries(weights)) {
    const prev = p.wear[partId];
    const durDiv = partId === 'body' ? mods.bodyDurabilityMult : 1;
    const dmg = Math.min(prev, (effectiveSev * w * 2.1) / durDiv);
    if (dmg > 0.1) {
      p.wear[partId] = clamp(prev - dmg, 0, 100);
      damageByPart[partId] = dmg;
      totalDamage += dmg;
      // Si cruza umbrales de 70% o 35%, suelta una pieza externa visual
      if ((prev > 70 && p.wear[partId] <= 70) || (prev > 35 && p.wear[partId] <= 35)) {
        detached.push(partId);
      }
    }
  }

  const overallHealth = computeOverallHealth(p);
  const nextMods = computeEffectiveModifiers(p);
  return {
    parts: p,
    totalDamage,
    damageByPart,
    detached,
    overallHealth,
    engineState: nextMods.engineState,
    critical: nextMods.engineState === 'fire',
    exploded: nextMods.engineState === 'exploded'
  };
}

export function wearStatusColor(wearPct) {
  if (wearPct >= 70) return '#7dffae';
  if (wearPct >= 38) return '#ffd166';
  if (wearPct > 0) return '#ff6b6b';
  return '#ff2a55';
}
