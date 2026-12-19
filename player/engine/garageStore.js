// garageStore.js - Capa unificada de Garaje + Flota Oficial (60 vehículos).
// Funciona con servidor PHP (api/garage.php) Y en hosting estático / modo local
// (player/garage/index.json + player/content/vehicles.json + localStorage),
// eliminando el error "No se pudo conectar con el garaje".

import {
  OFFICIAL_VEHICLES,
  VEHICLE_ARCHETYPES,
  VEHICLE_CATEGORIES,
  getOfficialVehicle
} from './vehicleCatalog.js';
import { normalizePartsState } from './vehicleParts.js';

export { VEHICLE_CATEGORIES, OFFICIAL_VEHICLES, getOfficialVehicle };

const LS_LOCAL_GARAGE = 'hikland_local_garage_v1';
const LS_DELETED_GARAGE = 'hikland_deleted_garage_v1';
const LS_ACTIVE_VEHICLE = 'hikland_active_vehicle';
const LS_ACTIVE_DESIGN = 'hikland_active_vehicle_design';

export const VEHICLE_TYPE_DEFS = OFFICIAL_VEHICLES.map(v => ({
  id: v.id,
  bodyStyle: v.bodyStyle,
  label: v.name,
  category: v.category,
  tag: v.tag
}));

export const VEHICLE_TYPE_LABELS = Object.fromEntries(VEHICLE_TYPE_DEFS.map(t => [t.id, t.label]));
for (const v of OFFICIAL_VEHICLES) {
  if (!VEHICLE_TYPE_LABELS[v.bodyStyle]) VEHICLE_TYPE_LABELS[v.bodyStyle] = v.name;
}
VEHICLE_TYPE_LABELS.nimfuzz = 'Avioneta Clásica';

export const FALLBACK_OFFICIAL_VEHICLES = OFFICIAL_VEHICLES;

const VALID_STYLES = new Set([...VEHICLE_ARCHETYPES, 'nimfuzz']);
const VALID_RIMS = new Set(['steel', 'sport', 'offroad', 'retro', 'racing', 'gold']);
const VALID_TAIL_SHAPES = new Set(['classic', 'round', 'bar', 'tribar', 'diamond']);

function normBase(basePath = '..') {
  const clean = String(basePath || '..').replace(/\/+$/, '');
  return clean === '' ? '.' : clean;
}

function clamp(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function safeHex(val, fallback) {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())
    ? val.trim().toLowerCase()
    : fallback;
}

function lsGet(key) {
  try { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null; } catch (e) { return null; }
}
function lsSet(key, val) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, val); } catch (e) { /* noop */ }
}

function readLocalMap() {
  try {
    const parsed = JSON.parse(lsGet(LS_LOCAL_GARAGE) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writeLocalMap(map) {
  lsSet(LS_LOCAL_GARAGE, JSON.stringify(map || {}));
}

function readDeletedSet() {
  try {
    const arr = JSON.parse(lsGet(LS_DELETED_GARAGE) || '[]');
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) {
    return new Set();
  }
}

function writeDeletedSet(set) {
  lsSet(LS_DELETED_GARAGE, JSON.stringify([...set]));
}

export function slugifyVehicleId(name, existingIds = new Set(), keepId = '') {
  const base = String(name || 'vehiculo')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36) || 'vehiculo';
  let candidate = base;
  let n = 2;
  while (existingIds.has(candidate) && candidate !== keepId) {
    candidate = base + '_' + n++;
  }
  return candidate;
}

export function sanitizeDesignParams(input = {}) {
  const p = input && typeof input === 'object' ? input : {};
  const preset = (p.presetId && getOfficialVehicle(p.presetId))
    || (p.id && FALLBACK_OFFICIAL_VEHICLES.find(v => v.id === p.id))
    || FALLBACK_OFFICIAL_VEHICLES.find(v => v.bodyStyle === p.bodyStyle || v.id === p.bodyStyle)
    || FALLBACK_OFFICIAL_VEHICLES[0];
  const style = VALID_STYLES.has(p.bodyStyle) ? p.bodyStyle : (preset.bodyStyle || 'sedan');
  const out = {
    presetId: p.presetId || preset.id || style,
    bodyStyle: style,
    length: Math.round(clamp(p.length, 1.8, 8.5, preset.length || 4.2) * 100) / 100,
    width: Math.round(clamp(p.width, 0.55, 5.0, preset.width || 1.9) * 100) / 100,
    height: Math.round(clamp(p.height, 0.7, 4.0, preset.height || 1.4) * 100) / 100,
    wheelRadius: Math.round(clamp(p.wheelRadius, 0.2, 1.1, preset.wheelRadius || 0.42) * 100) / 100,
    wheelWidth: Math.round(clamp(p.wheelWidth, 0.12, 0.72, preset.wheelWidth || 0.34) * 100) / 100,
    color: safeHex(p.color, preset.color || '#c62828'),
    accentColor: safeHex(p.accentColor, preset.accentColor || '#111111'),
    rimId: VALID_RIMS.has(p.rimId) ? p.rimId : (preset.rimId || 'sport'),
    rimColor: p.rimColor ? safeHex(p.rimColor, '#c8d0d8') : (preset.rimColor || '#c8d0d8'),
    taillightShape: VALID_TAIL_SHAPES.has(p.taillightShape) ? p.taillightShape : (preset.taillightShape || 'classic'),
    taillightColor: safeHex(p.taillightColor, preset.taillightColor || '#ff2424'),
    turbo: p.turbo != null ? !!p.turbo : !!preset.turbo,
    turboLevel: 1,
    condition: Math.round(clamp(p.condition, 0, 1, 1) * 100) / 100,
    kit: (p.kit && typeof p.kit === 'object') ? { ...p.kit } : { ...(preset.kit || {}) },
    parts: normalizePartsState(p.parts)
  };
  if (style === 'avioneta' || style === 'nimfuzz' || p.flight || preset.flight) out.flight = true;
  if (style === 'jetski' || p.water || preset.water) out.water = true;
  if (preset.frontWheelRadius) out.frontWheelRadius = preset.frontWheelRadius;
  if (preset.rearWheelRadius) out.rearWheelRadius = preset.rearWheelRadius;
  return out;
}

export function designSummaryEntry(design, origin = 'local') {
  const params = design && design.params ? design.params : {};
  return {
    id: design.id,
    name: design.name || design.id,
    bodyStyle: params.bodyStyle || design.bodyStyle || 'sedan',
    color: params.color || design.color || '#d8d8d8',
    accentColor: params.accentColor || design.accentColor || '#111111',
    rimId: params.rimId || design.rimId || 'sport',
    rimColor: params.rimColor || design.rimColor || '#c8d0d8',
    taillightShape: params.taillightShape || design.taillightShape || 'classic',
    taillightColor: params.taillightColor || design.taillightColor || '#ff2424',
    turbo: params.turbo != null ? !!params.turbo : !!design.turbo,
    updated: design.updatedAt || design.updated || '',
    origin
  };
}

export function designFromOfficialPreset(preset) {
  const p = preset || FALLBACK_OFFICIAL_VEHICLES[0];
  const id = 'preset:' + (p.id || p.bodyStyle || 'sports');
  return {
    id,
    name: p.name || VEHICLE_TYPE_LABELS[p.id] || p.id,
    official: true,
    params: sanitizeDesignParams({
      ...p,
      presetId: p.id || p.bodyStyle,
      bodyStyle: p.bodyStyle || p.id
    })
  };
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 2600) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
  try {
    const res = await fetch(url, { cache: 'no-store', ...(ctrl ? { signal: ctrl.signal } : {}), ...options });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text || text.trim().startsWith('<')) return null;
    return JSON.parse(text);
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let cachedOfficial = null;
export async function listOfficialVehicles(basePath = '..') {
  if (cachedOfficial) return cachedOfficial.map(v => ({ ...v, kit: { ...(v.kit || {}) } }));
  const base = normBase(basePath);
  const loaded = await fetchJsonWithTimeout(`${base}/player/content/vehicles.json`, {}, 3000);
  if (Array.isArray(loaded) && loaded.length >= OFFICIAL_VEHICLES.length) {
    cachedOfficial = loaded;
    return loaded.map(v => ({ ...v, kit: { ...(v.kit || {}) } }));
  }
  return OFFICIAL_VEHICLES.map(v => ({ ...v, kit: { ...(v.kit || {}) } }));
}

export async function listGarageDesigns(basePath = '..') {
  const base = normBase(basePath);
  const localMap = readLocalMap();
  const deleted = readDeletedSet();
  const merged = new Map();
  let source = 'local';

  // 1) Intentar API PHP si está disponible y responde JSON válido
  const apiRes = await fetchJsonWithTimeout(`${base}/api/garage.php?action=list`, {}, 2200);
  if (apiRes && apiRes.ok && Array.isArray(apiRes.vehicles)) {
    source = 'server';
    for (const v of apiRes.vehicles) {
      if (!v || !v.id || deleted.has(v.id)) continue;
      merged.set(v.id, designSummaryEntry(v, 'server'));
    }
  } else {
    // 2) Fallback estático: player/garage/index.json (garaje incluido en el repo)
    const staticIdx = await fetchJsonWithTimeout(`${base}/player/garage/index.json`, {}, 2500);
    if (Array.isArray(staticIdx)) {
      for (const v of staticIdx) {
        if (!v || !v.id || deleted.has(v.id)) continue;
        merged.set(v.id, designSummaryEntry(v, 'builtin'));
      }
    }
  }

  // 3) Superponer diseños guardados localmente en el navegador (siempre ganan)
  for (const [id, design] of Object.entries(localMap)) {
    if (!design || !design.params) continue;
    merged.set(id, designSummaryEntry({ ...design, id }, 'local'));
  }

  const vehicles = [...merged.values()].sort((a, b) =>
    String(b.updated || '').localeCompare(String(a.updated || ''))
  );
  return { vehicles, source };
}

export async function loadGarageDesign(id, basePath = '..') {
  if (!id) return null;
  const base = normBase(basePath);

  // A) Si es un preset oficial ("preset:mustang" o ID directo de vehicles.json)
  if (id.startsWith('preset:')) {
    const pid = id.slice(7);
    const list = await listOfficialVehicles(base);
    const preset = list.find(v => v.id === pid || v.bodyStyle === pid)
      || FALLBACK_OFFICIAL_VEHICLES.find(v => v.id === pid || v.bodyStyle === pid);
    return preset ? designFromOfficialPreset(preset) : null;
  }

  // B) Diseño guardado en localStorage (máxima prioridad y cero latencia)
  const localMap = readLocalMap();
  if (localMap[id] && localMap[id].params) {
    return {
      ...localMap[id],
      id,
      params: sanitizeDesignParams(localMap[id].params)
    };
  }

  // C) Si coincide con el último vehículo activo cacheado
  try {
    const cached = JSON.parse(lsGet(LS_ACTIVE_DESIGN) || 'null');
    if (cached && cached.id === id && cached.params) {
      return { ...cached, params: sanitizeDesignParams(cached.params) };
    }
  } catch (e) { /* noop */ }

  // D) Intentar API PHP
  const apiRes = await fetchJsonWithTimeout(`${base}/api/garage.php?action=load&id=${encodeURIComponent(id)}`, {}, 2200);
  if (apiRes && apiRes.ok && apiRes.design && apiRes.design.params) {
    return {
      ...apiRes.design,
      id: apiRes.id || id,
      params: sanitizeDesignParams(apiRes.design.params)
    };
  }

  // E) Fallback estático en player/garage/<id>/vehicle.json
  const staticDesign = await fetchJsonWithTimeout(`${base}/player/garage/${encodeURIComponent(id)}/vehicle.json`, {}, 2500);
  if (staticDesign && staticDesign.params) {
    return {
      ...staticDesign,
      id: staticDesign.id || id,
      params: sanitizeDesignParams(staticDesign.params)
    };
  }

  // F) Último recurso: comprobar si el ID coincide con un vehículo oficial directo (ej. "mustang", "truck")
  const official = await listOfficialVehicles(base);
  const directPreset = official.find(v => v.id === id || v.bodyStyle === id);
  if (directPreset) return designFromOfficialPreset(directPreset);

  return null;
}

export async function saveGarageDesign({ id = '', name = '', params = {} }, basePath = '..') {
  const base = normBase(basePath);
  const cleanName = String(name || '').trim().slice(0, 40) || 'Mi Vehículo';
  const cleanParams = sanitizeDesignParams(params);
  const localMap = readLocalMap();
  const deleted = readDeletedSet();

  let cleanId = String(id || '').replace(/^preset:/, '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(cleanId)) cleanId = '';
  const now = new Date().toISOString();

  // Intentar guardar en servidor PHP primero (si existe)
  let syncedToServer = false;
  let serverVehicles = null;
  const apiRes = await fetchJsonWithTimeout(`${base}/api/garage.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'save', id: cleanId, name: cleanName, params: cleanParams })
  }, 2400);

  if (apiRes && apiRes.ok && apiRes.id) {
    syncedToServer = true;
    cleanId = apiRes.id;
    if (Array.isArray(apiRes.vehicles)) serverVehicles = apiRes.vehicles;
  } else if (!cleanId) {
    const existingIds = new Set(Object.keys(localMap));
    cleanId = slugifyVehicleId(cleanName, existingIds);
  }

  const prev = localMap[cleanId] || {};
  const design = {
    id: cleanId,
    name: cleanName,
    params: cleanParams,
    createdAt: prev.createdAt || now,
    updatedAt: now
  };

  deleted.delete(cleanId);
  writeDeletedSet(deleted);
  localMap[cleanId] = design;
  writeLocalMap(localMap);
  setActiveGarageVehicle(cleanId, design);

  const listed = await listGarageDesigns(base);
  return {
    ok: true,
    id: cleanId,
    design,
    vehicles: listed.vehicles.length ? listed.vehicles : (serverVehicles || [designSummaryEntry(design, 'local')]),
    syncedToServer
  };
}

export async function deleteGarageDesign(id, basePath = '..') {
  if (!id) return { ok: false, vehicles: [] };
  const base = normBase(basePath);
  const localMap = readLocalMap();
  delete localMap[id];
  writeLocalMap(localMap);

  const deleted = readDeletedSet();
  deleted.add(id);
  writeDeletedSet(deleted);

  if (lsGet(LS_ACTIVE_VEHICLE) === id) {
    try {
      localStorage.removeItem(LS_ACTIVE_VEHICLE);
      localStorage.removeItem(LS_ACTIVE_DESIGN);
    } catch (e) { /* noop */ }
  }

  await fetchJsonWithTimeout(`${base}/api/garage.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'delete', id })
  }, 2200);

  const listed = await listGarageDesigns(base);
  return { ok: true, vehicles: listed.vehicles };
}

export function setActiveGarageVehicle(id, design = null) {
  if (!id) return;
  lsSet(LS_ACTIVE_VEHICLE, id);
  if (design && design.params) {
    lsSet(LS_ACTIVE_DESIGN, JSON.stringify({
      id,
      name: design.name || id,
      params: sanitizeDesignParams(design.params)
    }));
  }
}

export function getActiveGarageVehicleId() {
  return lsGet(LS_ACTIVE_VEHICLE) || '';
}
