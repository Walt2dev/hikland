// urbanLayout.js - Posicionamiento matematico y determinista del mobiliario urbano
// (semaforos, postes, hidrantes, bancas y arboles) para la semilla torre-roja.
// Reglas: mobiliario SOLO en esquinas/banquetas, nunca sobre el asfalto;
// semaforos mirando al flujo vehicular; validacion de objetos huerfanos.

import { REGION_ROADS, distanceToSegment } from './regions.js?v=20261224ensenada';
import { roadClass } from './roadClasses.js';

export const SIDEWALK_W = 3;
export const FURNITURE_OFFSET = 0.5;
export const SAFE_ROAD_EDGE = 0.8;
export const MAX_WALK_DIST = 60;

function numberOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function hash2(seed) {  let h = (seed >>> 0) || 1;
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function segIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax;
  const rz = bz - az;
  const sx = dx - cx;
  const sz = dz - cz;
  const denom = rx * sz - rz * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((cx - ax) * sz - (cz - az) * sx) / denom;
  const u = ((cx - ax) * rz - (cz - az) * rx) / denom;
  if (t < -0.01 || t > 1.01 || u < -0.01 || u > 1.01) return null;
  return { t, u, x: ax + rx * t, z: az + rz * t };
}

export function buildUrbanNetwork(roads = REGION_ROADS) {
  const segs = [];
  for (const road of roads) {
    const pts = road.points;
    const def = roadClass(road.class);
    const width = numberOr(road.width, def.width);
    for (let i = 0; i < pts.length - 1; i++) {
      const x1 = pts[i][0];
      const z1 = pts[i][1];
      const x2 = pts[i + 1][0];
      const z2 = pts[i + 1][1];
      const len = Math.hypot(x2 - x1, z2 - z1) || 1;
      segs.push({
        id: road.id,
        cls: road.class || 'local',
        width,
        halfW: width / 2,
        sidewalk: def.sidewalk,
        curb: def.curb,
        markings: def.markings,
        x1,
        z1,
        x2,
        z2,
        minX: Math.min(x1, x2),
        maxX: Math.max(x1, x2),
        minZ: Math.min(z1, z2),
        maxZ: Math.max(z1, z2),
        len,
        dirX: (x2 - x1) / len,
        dirZ: (z2 - z1) / len,
        nx: (z2 - z1) / len,
        nz: -(x2 - x1) / len
      });
    }
  }
  const intersections = [];
  for (let i = 0; i < segs.length; i++) {
    const a = segs[i];
    for (let j = i + 1; j < segs.length; j++) {
      const b = segs[j];
      if (a.id === b.id) continue;
      if (a.maxX + 2 < b.minX || b.maxX + 2 < a.minX || a.maxZ + 2 < b.minZ || b.maxZ + 2 < a.minZ) continue;
      const hit = segIntersect(
        a.x1, a.z1, a.x2, a.z2,
        b.x1, b.z1, b.x2, b.z2
      );
      if (!hit) continue;
      intersections.push({ x: hit.x, z: hit.z, a, b });
    }
  }
  return { segs, intersections };
}

// 4 anclas de esquina por interseccion: desplazadas respecto a AMBAS calles
// (una por cada combinacion de lado), para que nunca caigan sobre el asfalto
// de la calle perpendicular.
export function cornerAnchors(intersection) {
  const out = [];
  const combos = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const offA = intersection.a.halfW + (intersection.a.sidewalk != null ? intersection.a.sidewalk : SIDEWALK_W) + FURNITURE_OFFSET;
  const offB = intersection.b.halfW + (intersection.b.sidewalk != null ? intersection.b.sidewalk : SIDEWALK_W) + FURNITURE_OFFSET;
  for (const [sa, sb] of combos) {
    out.push({
      x: intersection.x + intersection.a.nx * sa * offA + intersection.b.nx * sb * offB,
      z: intersection.z + intersection.a.nz * sa * offA + intersection.b.nz * sb * offB,
      sideA: sa,
      sideB: sb,
      nx: intersection.a.nx * sa,
      nz: intersection.a.nz * sa
    });
  }
  return out;
}

// Mobiliario determinista dentro de un area (chunk). Sin rng: hash por nodo.
export function furnitureForBounds(net, minX, maxX, minZ, maxZ, opts = {}) {
  const out = { signals: [], lamps: [], hydrants: [], benches: [], trees: [] };
  // Inclusion half-open: cada elemento pertenece a exactamente un chunk
  const inBounds = (x, z) => x >= minX && x < maxX && z >= minZ && z < maxZ;
  // Valida que una posicion no quede sobre el asfalto de ninguna via
  // (T-cruces, vertices compartidos y cruces oblicuos).
  const validSpot = (x, z) => {
    const info = nearestRoadInfo(net, x, z);
    if (!info) return false;
    const sidewalk = info.seg.sidewalk != null ? info.seg.sidewalk : SIDEWALK_W;
    return info.dist >= info.seg.halfW + 0.4
      && info.dist <= info.seg.halfW + sidewalk + FURNITURE_OFFSET + 2.0;
  };
  // Deduplicacion global: vertices compartidos generan varias intersecciones
  // sobre el mismo punto; cada posicion de mobiliario se ocupa una sola vez.
  const used = new Set();
  const claim = (x, z) => {
    const key = Math.round(x * 2) + ',' + Math.round(z * 2);
    if (used.has(key)) return false;
    used.add(key);
    return true;
  };

  // Pasada 1: semaforos (solo en cruces arteriales/colectoras; las villas mantienen esquinas tranquilas)
  const cornerPlans = [];
  for (const it of net.intersections) {
    if (!inBounds(it.x, it.z)) continue;
    const corners = cornerAnchors(it);
    const h = Math.floor(hash2(Math.round(it.x * 3) * 7919 + Math.round(it.z * 3) * 104729) * 4);
    const valid = corners.map(c => validSpot(c.x, c.z));
    const plan = { it, corners, valid, h };
    cornerPlans.push(plan);
    const major = (it.a.cls === 'arterial' || it.a.cls === 'collector' || it.a.cls === 'highway')
      && (it.b.cls === 'arterial' || it.b.cls === 'collector' || it.b.cls === 'highway');
    if (!major) continue;
    const pickA = (h & 1) ? 0 : 1;
    const sigA = valid[pickA] ? pickA : (valid[1 - pickA] ? 1 - pickA : -1);
    if (sigA >= 0 && claim(corners[sigA].x, corners[sigA].z)) {
      out.signals.push({
        x: corners[sigA].x,
        z: corners[sigA].z,
        yaw: Math.atan2(-it.a.dirX, -it.a.dirZ),
        dirX: it.a.dirX,
        dirZ: it.a.dirZ
      });
    }
    const pickB = (h & 2) ? 2 : 3;
    const sigB = valid[pickB] ? pickB : (valid[5 - pickB] ? 5 - pickB : -1);
    if (sigB >= 0 && claim(corners[sigB].x, corners[sigB].z)) {
      out.signals.push({
        x: corners[sigB].x,
        z: corners[sigB].z,
        yaw: Math.atan2(-it.b.dirX, -it.b.dirZ),
        dirX: it.b.dirX,
        dirZ: it.b.dirZ
      });
    }
  }
  // Pasada 2: postes de luz en esquinas
  for (const plan of cornerPlans) {
    const { corners, valid, h } = plan;
    const pickA = (h & 1) ? 0 : 1;
    const lampA = valid[1 - pickA] ? 1 - pickA : (valid[pickA] ? pickA : -1);
    if (lampA >= 0 && claim(corners[lampA].x, corners[lampA].z)) {
      out.lamps.push({ x: corners[lampA].x, z: corners[lampA].z });
    }
    const pickB = (h & 2) ? 2 : 3;
    const lampB = valid[5 - pickB] ? 5 - pickB : (valid[pickB] ? pickB : -1);
    if (lampB >= 0 && claim(corners[lampB].x, corners[lampB].z)) {
      out.lamps.push({ x: corners[lampB].x, z: corners[lampB].z });
    }
  }
  // Pasada 3: hidrantes
  for (const plan of cornerPlans) {
    const { corners, valid, h } = plan;
    const hc = (h + 1) % 4;
    const hc2 = (h + 3) % 4;
    if (valid[hc] && claim(corners[hc].x + corners[hc].nx * 0.8, corners[hc].z + corners[hc].nz * 0.8)) {
      out.hydrants.push({
        x: corners[hc].x + corners[hc].nx * 0.8,
        z: corners[hc].z + corners[hc].nz * 0.8
      });
    }
    if (valid[hc2] && claim(corners[hc2].x + corners[hc2].nx * 0.8, corners[hc2].z + corners[hc2].nz * 0.8)) {
      out.hydrants.push({
        x: corners[hc2].x + corners[hc2].nx * 0.8,
        z: corners[hc2].z + corners[hc2].nz * 0.8
      });
    }
  }

  const segPad = 24;
  for (const s of net.segs) {
    if (s.maxX != null && (s.maxX + segPad < minX || s.minX - segPad > maxX || s.maxZ + segPad < minZ || s.minZ - segPad > maxZ)) continue;
    for (let d = 14; d < s.len - 8; d += 36) {
      const x = s.x1 + s.dirX * d;
      const z = s.z1 + s.dirZ * d;
      if (!inBounds(x, z)) continue;
      const side = (Math.floor(d / 36) % 2) ? 1 : -1;
      const sidewalk = s.sidewalk != null ? s.sidewalk : SIDEWALK_W;
      const off = s.halfW + sidewalk + FURNITURE_OFFSET;
      const lx = x + s.nx * side * off;
      const lz = z + s.nz * side * off;
      if (!validSpot(lx, lz) || !claim(lx, lz)) continue;
      out.lamps.push({ x: lx, z: lz });
    }
    if (opts.benches !== false) {
      for (let d = 10; d < s.len - 10; d += 26) {
        const x = s.x1 + s.dirX * d;
        const z = s.z1 + s.dirZ * d;
        if (!inBounds(x, z)) continue;
        const side = (Math.floor(d / 26) % 2) ? 1 : -1;
        const sidewalk = s.sidewalk != null ? s.sidewalk : SIDEWALK_W;
        const off = s.halfW + sidewalk * 0.6;
        const bx = x + s.nx * side * off;
        const bz = z + s.nz * side * off;
        if (!validSpot(bx, bz) || !claim(bx, bz)) continue;
        out.benches.push({
          x: bx,
          z: bz,
          ry: Math.atan2(s.dirX, s.dirZ) + (side < 0 ? Math.PI : 0)
        });
      }
    }
    if (opts.trees !== false) {
      for (let d = 6; d < s.len - 6; d += 16) {
        const x = s.x1 + s.dirX * d;
        const z = s.z1 + s.dirZ * d;
        if (!inBounds(x, z)) continue;
        const side = (Math.floor(d / 16) % 2) ? 1 : -1;
        const sidewalk = s.sidewalk != null ? s.sidewalk : SIDEWALK_W;
        const off = s.halfW + sidewalk - 1.3;
        const tx = x + s.nx * side * off;
        const tz = z + s.nz * side * off;
        if (!validSpot(tx, tz) || !claim(tx, tz)) continue;
        out.trees.push({ x: tx, z: tz });
      }
    }
  }
  return out;
}

export function nearestRoadInfo(net, x, z) {
  let best = null;
  let bestD = Infinity;
  for (const s of net.segs) {
    if (bestD < Infinity && s.minX != null) {
      if (x < s.minX - bestD || x > s.maxX + bestD || z < s.minZ - bestD || z > s.maxZ + bestD) continue;
    }
    const d = distanceToSegment(x, z, s.x1, s.z1, s.x2, s.z2);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  if (!best) return null;
  const dx = best.x2 - best.x1;
  const dz = best.z2 - best.z1;
  const len = dx * dx + dz * dz;
  let t = len > 0 ? ((x - best.x1) * dx + (z - best.z1) * dz) / len : 0;
  t = Math.max(0, Math.min(1, t));
  return {
    dist: bestD,
    seg: best,
    px: best.x1 + dx * t,
    pz: best.z1 + dz * t,
    t
  };
}

// Validacion de objetos huerfanos: si el objeto quedo sobre el asfalto o en
// area no pavimentada lejana, se reubica al borde exterior de la banqueta
// mas cercana; si no hay vias cercanas se descarta (null).
export function sanitizeUrbanPlacement(net, x, z) {
  const info = nearestRoadInfo(net, x, z);
  if (!info) return null;
  const s = info.seg;
  const sidewalk = s.sidewalk != null ? s.sidewalk : SIDEWALK_W;
  const outer = s.halfW + sidewalk + FURNITURE_OFFSET;
  if (info.dist > MAX_WALK_DIST) return null;
  if (info.dist <= s.halfW + SAFE_ROAD_EDGE) {
    const vx = x - s.x1;
    const vz = z - s.z1;
    const side = (vx * s.nz - vz * s.nx) >= 0 ? 1 : -1;
    return {
      x: info.px + s.nx * side * outer,
      z: info.pz + s.nz * side * outer,
      relocated: true
    };
  }
  return { x, z, relocated: false };
}

// Red de calles en cuadricula (usada por buildCity para zonas de ciudad).
export function buildGridNetwork(spacing, minX, maxX, minZ, maxZ) {
  const segsX = new Map();
  const segsZ = new Map();
  const classFor = (index) => (index === 0 ? 'arterial' : (Math.abs(index) % 3 === 0 ? 'collector' : 'local'));
  for (let k = Math.ceil(minX / spacing); k <= Math.floor(maxX / spacing); k++) {
    const x = k * spacing;
    const cls = classFor(k);
    const def = roadClass(cls);
    segsX.set(k, {
      id: 'gx_' + k,
      cls,
      width: def.width,
      halfW: def.width / 2,
      sidewalk: def.sidewalk,
      curb: def.curb,
      markings: def.markings,
      x1: x, z1: minZ, x2: x, z2: maxZ,
      len: maxZ - minZ,
      dirX: 0, dirZ: 1,
      nx: 1, nz: 0
    });
  }
  for (let m = Math.ceil(minZ / spacing); m <= Math.floor(maxZ / spacing); m++) {
    const z = m * spacing;
    const cls = classFor(m);
    const def = roadClass(cls);
    segsZ.set(m, {
      id: 'gz_' + m,
      cls,
      width: def.width,
      halfW: def.width / 2,
      sidewalk: def.sidewalk,
      curb: def.curb,
      markings: def.markings,
      x1: minX, z1: z, x2: maxX, z2: z,
      len: maxX - minX,
      dirX: 1, dirZ: 0,
      nx: 0, nz: -1
    });
  }
  const segs = [...segsX.values(), ...segsZ.values()];
  const intersections = [];
  for (const [k, a] of segsX) {
    for (const [m, b] of segsZ) {
      intersections.push({ x: k * spacing, z: m * spacing, a, b });
    }
  }
  return { intersections, segs };
}

export function gridFurnitureForBounds(spacing, minX, maxX, minZ, maxZ) {
  const out = { signals: [], lamps: [], hydrants: [], benches: [], trees: [] };
  const classFor = (index) => (index === 0 ? 'arterial' : (Math.abs(index) % 3 === 0 ? 'collector' : 'local'));
  for (let k = Math.ceil(minX / spacing); k * spacing < maxX; k++) {
    for (let m = Math.ceil(minZ / spacing); m * spacing < maxZ; m++) {
      const x = k * spacing;
      const z = m * spacing;
      const defX = roadClass(classFor(k));
      const defZ = roadClass(classFor(m));
      const offX = defX.width / 2 + defX.sidewalk + FURNITURE_OFFSET;
      const offZ = defZ.width / 2 + defZ.sidewalk + FURNITURE_OFFSET;
      const h = Math.floor(hash2((x * 7919 + z * 104729) >>> 0) * 4);
      // 2 semaforos por cruce: uno por eje, mirando al flujo entrante
      if (h % 2 === 0) {
        out.signals.push({ x: x - offX, z, yaw: Math.PI / 2 });
        out.lamps.push({ x: x + offX, z });
      } else {
        out.signals.push({ x: x + offX, z, yaw: -Math.PI / 2 });
        out.lamps.push({ x: x - offX, z });
      }
      if (h % 4 < 2) {
        out.signals.push({ x, z: z - offZ, yaw: Math.PI });
        out.lamps.push({ x, z: z + offZ });
      } else {
        out.signals.push({ x, z: z + offZ, yaw: 0 });
        out.lamps.push({ x, z: z - offZ });
      }
    }
  }
  return out;
}
