const TAU = Math.PI * 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function falloff(distance, radius) {
  const t = clamp(1 - distance / Math.max(0.001, radius), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2(x, z, seed) {
  const n = Math.sin(x * 12.9898 + z * 78.233 + (seed || 0) * 0.0001) * 43758.5453;
  return n - Math.floor(n);
}

export const DEFAULT_MESA_CONFIG = {
  center: { x: 360, z: 290 },
  city: { x: 0, z: 0 },
  seed: 1337,
  lakeRadius: 60,
  lakeBottom: -2.4,
  midInner: 60,
  midOuter: 100,
  midHeight: 11,
  topInner: 100,
  topOuter: 145,
  topHeight: 21,
  innerBand: 2.4,
  outerBand: 3.0,
  gapHalf: 0.72,
  gapSoft: 0.28,
  waterfallAngle: 0.28,
  pathAngle: 0.28,
  pathHalf: 0.19,
  pathCore: 0.12,
  pathFloor: 6,
  pathStart: 60.4,
  pathEnd: 67.6,
  pathWall: 69.0,
  firstFallR: 99.8,
  firstFallHalf: 0.075,
  secondFallTopR: 67.8,
  secondFallBottomR: 60.6,
  secondFallHalf: 0.11,
  poolR: 93,
  poolRadius: 7,
  poolDepth: 0.75,
  poolWaterY: 10.85,
  reservoirR: 122,
  reservoirRadius: 18,
  reservoirDepth: 0.8,
  reservoirWaterY: 20.65,
  reservoirHalf: 0.34,
  guardRailR: 64.6,
  damR: 138,
  damHalf: 0.34
};

export function createMesaProfile(options = {}) {
  const config = {
    ...DEFAULT_MESA_CONFIG,
    ...options,
    center: { ...DEFAULT_MESA_CONFIG.center, ...(options.center || {}) },
    city: { ...DEFAULT_MESA_CONFIG.city, ...(options.city || {}) }
  };
  const cx = config.center.x;
  const cz = config.center.z;
  const gapCenter = Math.atan2(config.city.z - cz, config.city.x - cx);
  const outerRadius = config.topOuter + config.outerBand;
  const influenceRadius = outerRadius + 8;
  const zoneRadius = outerRadius + 44;
  const bounds = {
    minX: cx - influenceRadius,
    maxX: cx + influenceRadius,
    minZ: cz - influenceRadius,
    maxZ: cz + influenceRadius
  };

  const waterfallAngle = config.waterfallAngle;
  const pathAngle = config.pathAngle;
  const pool = {
    x: cx + Math.cos(waterfallAngle) * config.poolR,
    z: cz + Math.sin(waterfallAngle) * config.poolR
  };
  const reservoir = {
    x: cx + Math.cos(waterfallAngle) * config.reservoirR,
    z: cz + Math.sin(waterfallAngle) * config.reservoirR
  };
  const firstFall = {
    x: cx + Math.cos(waterfallAngle) * config.firstFallR,
    z: cz + Math.sin(waterfallAngle) * config.firstFallR
  };
  const secondFall = {
    x: cx + Math.cos(waterfallAngle) * config.secondFallBottomR,
    z: cz + Math.sin(waterfallAngle) * config.secondFallBottomR
  };

  function polar(x, z) {
    const dx = x - cx;
    const dz = z - cz;
    return { r: Math.hypot(dx, dz), angle: Math.atan2(dz, dx) };
  }

  function angularMask(angle) {
    return smoothstep(config.gapHalf, config.gapHalf + config.gapSoft, Math.abs(angleDelta(angle, gapCenter)));
  }

  function pathMasks(r, angle) {
    const angular = 1 - smoothstep(config.pathCore, config.pathHalf, Math.abs(angleDelta(angle, pathAngle)));
    const radial = smoothstep(config.pathStart - 0.8, config.pathStart + 0.2, r)
      * (1 - smoothstep(config.pathEnd - 0.2, config.pathEnd + 1.2, r));
    return { angular, radial, mask: angular * radial };
  }

  function targetHeight(r, base) {
    const { lakeRadius, lakeBottom, midInner, midHeight, midOuter, topInner, topHeight, topOuter, innerBand, outerBand } = config;
    if (r <= midInner) return lakeBottom;
    if (r < midInner + innerBand) return lerp(lakeBottom, midHeight, smoothstep(midInner, midInner + innerBand, r));
    if (r <= topInner) return midHeight;
    if (r < topInner + innerBand) return lerp(midHeight, topHeight, smoothstep(topInner, topInner + innerBand, r));
    if (r <= topOuter) return topHeight;
    if (r < topOuter + outerBand) return lerp(topHeight, base, smoothstep(topOuter, topOuter + outerBand, r));
    return base;
  }

  function insideBounds(x, z) {
    return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
  }

  function contains(x, z, pad = 0) {
    const dx = x - cx;
    const dz = z - cz;
    const radius = zoneRadius + pad;
    return dx * dx + dz * dz <= radius * radius;
  }

  function modifyHeight(x, z, base) {
    if (!insideBounds(x, z)) return base;
    const p = polar(x, z);
    let target = targetHeight(p.r, base);
    const path = pathMasks(p.r, p.angle);
    if (path.mask > 0.001) target = lerp(target, config.pathFloor, path.mask);
    const dp = Math.hypot(x - pool.x, z - pool.z);
    if (dp < config.poolRadius) target -= config.poolDepth * falloff(dp, config.poolRadius);
    const dr = Math.hypot(x - reservoir.x, z - reservoir.z);
    if (dr < config.reservoirRadius) target -= config.reservoirDepth * falloff(dr, config.reservoirRadius);
    const influence = angularMask(p.angle);
    const height = base + (target - base) * influence;
    return Number.isFinite(height) ? height : base;
  }

  function colorAt(x, z, baseColor) {
    if (!insideBounds(x, z)) return baseColor;
    const p = polar(x, z);
    const influence = angularMask(p.angle);
    if (influence < 0.18) return baseColor;
    const path = pathMasks(p.r, p.angle);
    const n = hash2(x * 0.45, z * 0.45, config.seed);
    if (path.mask > 0.55) return n > 0.5 ? '#8f8069' : '#7d705c';
    if (p.r < config.lakeRadius) return n > 0.5 ? '#8f8264' : '#7b7057';
    const { midInner, topInner, topOuter, innerBand, outerBand } = config;
    const nearInner = Math.abs(p.r - midInner) < innerBand + 1.4;
    const nearTop = Math.abs(p.r - topInner) < innerBand + 1.4;
    const nearOuter = Math.abs(p.r - topOuter) < outerBand + 1.4;
    if (nearInner || nearTop || nearOuter || p.r > topOuter) {
      return n > 0.5 ? '#776e5f' : '#625b4f';
    }
    if (p.r < topInner) return n > 0.5 ? '#768f5c' : '#6a8354';
    return n > 0.5 ? '#81966a' : '#73885d';
  }

  return {
    config,
    center: { x: cx, z: cz },
    city: { ...config.city },
    gapCenter,
    waterfallAngle,
    pathAngle,
    outerRadius,
    influenceRadius,
    zoneRadius,
    bounds,
    pool,
    reservoir,
    firstFall,
    secondFall,
    polar,
    angularMask,
    pathMasks,
    targetHeight,
    modifyHeight,
    colorAt,
    insideBounds,
    contains
  };
}
