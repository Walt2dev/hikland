// garageStore.js - Capa unificada de Garaje + Flota Oficial (12 vehículos).
// Funciona con servidor PHP (api/garage.php) Y en hosting estático / modo local
// (player/garage/index.json + player/content/vehicles.json + localStorage),
// eliminando el error "No se pudo conectar con el garaje".

const LS_LOCAL_GARAGE = 'hikland_local_garage_v1';
const LS_DELETED_GARAGE = 'hikland_deleted_garage_v1';
const LS_ACTIVE_VEHICLE = 'hikland_active_vehicle';
const LS_ACTIVE_DESIGN = 'hikland_active_vehicle_design';

export const VEHICLE_TYPE_DEFS = [
  { id: 'grandi10', label: 'Grand i10', category: 'Urbano', tag: 'Compacto ágil' },
  { id: 'bocho', label: 'Bocho Clásico', category: 'Urbano', tag: 'Icónico ligero' },
  { id: 'sedan', label: 'Sedán', category: 'Carretera', tag: 'Equilibrado' },
  { id: 'moto', label: 'Moto Urbana', category: 'Ágil', tag: 'Turbo 2 ruedas' },
  { id: 'atv4x4', label: 'Moto 4×4 Dunas', category: 'Todoterreno', tag: 'Dunas y grava' },
  { id: 'pickup', label: 'Pick Up 4×4', category: 'Todoterreno', tag: 'Montaña y carga' },
  { id: 'tractor', label: 'Tractor + Remolque', category: 'Trabajo', tag: 'Remolque articulado' },
  { id: 'jetski', label: 'Moto Acuática', category: 'Marino', tag: 'Bahía y olas' },
  { id: 'mustang', label: 'Mustang GT', category: 'Deportivo', tag: 'Muscle · Tríada' },
  { id: 'sports', label: 'Deportivo Turbo', category: 'Deportivo', tag: 'Súper ligero' },
  { id: 'truck', label: 'Tráiler Carretera', category: 'Carga', tag: '10 llantas · Fletes' },
  { id: 'avioneta', label: 'Avioneta Ligera', category: 'Aéreo', tag: 'Vuelo libre' }
];

export const VEHICLE_TYPE_LABELS = Object.fromEntries(VEHICLE_TYPE_DEFS.map(t => [t.id, t.label]));
VEHICLE_TYPE_LABELS.nimfuzz = 'Avioneta Clásica';

export const FALLBACK_OFFICIAL_VEHICLES = [
  { id: 'grandi10', name: 'Grand i10', bodyStyle: 'grandi10', color: '#2a9df4', accentColor: '#1e2430', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic', taillightColor: '#ff2424', turbo: false, maxSpeed: 30, accel: 14, brake: 25, turn: 1.8, fuel: 52, capacity: 56, width: 1.72, length: 3.65, height: 1.48, wheelRadius: 0.38, wheelWidth: 0.28, health: 90, mass: 960 },
  { id: 'bocho', name: 'Bocho Clásico', bodyStyle: 'bocho', color: '#2ec4b6', accentColor: '#f8f9fa', rimId: 'retro', rimColor: '#eef3f8', taillightShape: 'round', taillightColor: '#ff2424', turbo: false, maxSpeed: 27, accel: 12, brake: 20, turn: 1.6, fuel: 42, capacity: 48, width: 1.65, length: 3.6, height: 1.45, wheelRadius: 0.4, wheelWidth: 0.3, health: 75, mass: 780 },
  { id: 'sedan', name: 'Sedán Ejecutivo', bodyStyle: 'sedan', color: '#d8d8d8', accentColor: '#3a3a3a', rimId: 'sport', rimColor: '#c8d0d8', taillightShape: 'classic', taillightColor: '#ff2424', turbo: false, maxSpeed: 34, accel: 15, brake: 26, turn: 1.65, fuel: 55, capacity: 60, width: 1.9, length: 4.2, height: 1.35, wheelRadius: 0.42, wheelWidth: 0.32, health: 100, mass: 1250 },
  { id: 'moto', name: 'Moto Urbana', bodyStyle: 'moto', color: '#ef476f', accentColor: '#111111', rimId: 'racing', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true, maxSpeed: 40, accel: 18, brake: 26, turn: 2.0, fuel: 24, capacity: 30, width: 0.75, length: 2.4, height: 1.2, wheelRadius: 0.42, wheelWidth: 0.18, health: 55, mass: 240 },
  { id: 'atv4x4', name: 'Moto 4×4 de Dunas', bodyStyle: 'atv4x4', color: '#ff6b00', accentColor: '#1a1d24', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true, maxSpeed: 38, accel: 21, brake: 28, turn: 2.15, fuel: 42, capacity: 48, width: 1.38, length: 2.35, height: 1.24, wheelRadius: 0.44, wheelWidth: 0.34, health: 95, mass: 420 },
  { id: 'pickup', name: 'Pick Up 4×4', bodyStyle: 'pickup', color: '#8a5a2b', accentColor: '#2a2a2a', rimId: 'offroad', rimColor: '#a97442', taillightShape: 'classic', taillightColor: '#ff2424', turbo: false, maxSpeed: 31, accel: 14, brake: 23, turn: 1.4, fuel: 70, capacity: 80, width: 2.1, length: 4.8, height: 1.5, wheelRadius: 0.5, wheelWidth: 0.38, health: 125, mass: 1700 },
  { id: 'tractor', name: 'Tractor con Remolque', bodyStyle: 'tractor', color: '#2e7d32', accentColor: '#d4af37', rimId: 'steel', rimColor: '#d4af37', taillightShape: 'round', taillightColor: '#ff2424', turbo: false, maxSpeed: 18, accel: 8, brake: 15, turn: 1.05, fuel: 80, capacity: 100, width: 2.0, length: 4.6, height: 2.15, wheelRadius: 0.62, wheelWidth: 0.38, frontWheelRadius: 0.42, rearWheelRadius: 0.78, health: 190, mass: 3300 },
  { id: 'jetski', name: 'Moto Acuática', bodyStyle: 'jetski', color: '#00d8ff', accentColor: '#101418', rimId: 'sport', rimColor: '#38d9ff', taillightShape: 'bar', taillightColor: '#38d9ff', turbo: true, water: true, maxSpeed: 42, accel: 26, brake: 24, turn: 2.6, fuel: 60, capacity: 70, width: 1.1, length: 2.6, height: 1.05, wheelRadius: 0.2, wheelWidth: 0.18, health: 65, mass: 230 },
  { id: 'mustang', name: 'Mustang GT', bodyStyle: 'mustang', color: '#d91e36', accentColor: '#f8f9fa', rimId: 'racing', rimColor: '#eef3f8', taillightShape: 'tribar', taillightColor: '#ff2424', turbo: true, maxSpeed: 46, accel: 22, brake: 31, turn: 1.88, fuel: 50, capacity: 58, width: 1.98, length: 4.65, height: 1.24, wheelRadius: 0.43, wheelWidth: 0.35, health: 110, mass: 1480 },
  { id: 'sports', name: 'Deportivo Turbo', bodyStyle: 'sports', color: '#c62828', accentColor: '#111111', rimId: 'sport', rimColor: '#d4af37', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true, maxSpeed: 48, accel: 23, brake: 31, turn: 1.9, fuel: 38, capacity: 45, width: 1.85, length: 4.0, height: 1.05, wheelRadius: 0.42, wheelWidth: 0.34, health: 85, mass: 980 },
  { id: 'truck', name: 'Tráiler de Carretera', bodyStyle: 'truck', color: '#c81d25', accentColor: '#e8ecf4', rimId: 'steel', rimColor: '#eef3f8', taillightShape: 'tribar', taillightColor: '#ff2424', turbo: true, maxSpeed: 28, accel: 11, brake: 20, turn: 1.15, fuel: 110, capacity: 130, width: 2.42, length: 6.4, height: 2.65, wheelRadius: 0.56, wheelWidth: 0.42, health: 210, mass: 3800 },
  { id: 'avioneta', name: 'Avioneta Ligera', bodyStyle: 'avioneta', color: '#e8ecf4', accentColor: '#d92b2b', rimId: 'sport', rimColor: '#c8d0d8', taillightShape: 'round', taillightColor: '#ff2424', turbo: true, flight: true, maxSpeed: 46, accel: 22, brake: 20, turn: 2.0, maxAscend: 18, maxDescend: 16, maxAltitude: 120, hoverHeight: 0.9, fuel: 120, capacity: 120, width: 4.6, length: 3.6, height: 1.3, wheelRadius: 0.2, wheelWidth: 0.18, health: 95, mass: 280 }
];

const VALID_STYLES = new Set([
  'grandi10', 'bocho', 'sedan', 'moto', 'atv4x4', 'pickup',
  'tractor', 'jetski', 'mustang', 'sports', 'truck', 'avioneta', 'nimfuzz'
]);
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
  const style = VALID_STYLES.has(p.bodyStyle) ? p.bodyStyle : 'sports';
  const preset = FALLBACK_OFFICIAL_VEHICLES.find(v => v.bodyStyle === style || v.id === style) || FALLBACK_OFFICIAL_VEHICLES[0];
  const out = {
    bodyStyle: style,
    length: Math.round(clamp(p.length, 2.0, 7.5, preset.length || 4.2) * 100) / 100,
    width: Math.round(clamp(p.width, 0.55, 5.0, preset.width || 1.9) * 100) / 100,
    height: Math.round(clamp(p.height, 0.7, 3.2, preset.height || 1.4) * 100) / 100,
    wheelRadius: Math.round(clamp(p.wheelRadius, 0.2, 0.95, preset.wheelRadius || 0.42) * 100) / 100,
    wheelWidth: Math.round(clamp(p.wheelWidth, 0.12, 0.65, preset.wheelWidth || 0.34) * 100) / 100,
    color: safeHex(p.color, preset.color || '#c62828'),
    accentColor: safeHex(p.accentColor, preset.accentColor || '#111111'),
    rimId: VALID_RIMS.has(p.rimId) ? p.rimId : (preset.rimId || 'sport'),
    rimColor: p.rimColor ? safeHex(p.rimColor, '#c8d0d8') : (preset.rimColor || '#c8d0d8'),
    taillightShape: VALID_TAIL_SHAPES.has(p.taillightShape) ? p.taillightShape : (preset.taillightShape || 'classic'),
    taillightColor: safeHex(p.taillightColor, preset.taillightColor || '#ff2424'),
    turbo: p.turbo != null ? !!p.turbo : !!preset.turbo,
    turboLevel: 1,
    condition: Math.round(clamp(p.condition, 0, 1, 1) * 100) / 100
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
    name: p.name || VEHICLE_TYPE_LABELS[p.bodyStyle] || p.id,
    official: true,
    params: sanitizeDesignParams({
      ...p,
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
  if (cachedOfficial) return cachedOfficial.map(v => ({ ...v }));
  const base = normBase(basePath);
  const loaded = await fetchJsonWithTimeout(`${base}/player/content/vehicles.json`, {}, 3000);
  if (Array.isArray(loaded) && loaded.length) {
    cachedOfficial = loaded;
    return loaded.map(v => ({ ...v }));
  }
  return FALLBACK_OFFICIAL_VEHICLES.map(v => ({ ...v }));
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
