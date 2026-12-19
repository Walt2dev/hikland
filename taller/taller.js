// taller.js - TALLER HIKLAND 3D (Showroom de 12 vehículos + Garaje Local/Servidor sin fallos)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createVehicle,
  setPaint,
  swapRims,
  getRimCatalog,
  getRimColors,
  getTaillightShapes,
  getTaillightColors,
  getPaintSwatches
} from '../player/engine/vehicleFactory.js?v=20261225fleet60';
import {
  VEHICLE_TYPE_DEFS,
  VEHICLE_TYPE_LABELS,
  VEHICLE_CATEGORIES,
  listOfficialVehicles,
  listGarageDesigns,
  loadGarageDesign,
  saveGarageDesign,
  deleteGarageDesign,
  setActiveGarageVehicle,
  sanitizeDesignParams
} from '../player/engine/garageStore.js?v=20261226burnout';
import {
  PART_IDS,
  VEHICLE_PARTS,
  normalizePartsState,
  computeDisplayStats
} from '../player/engine/vehicleParts.js';

const ARCHETYPE_CHIPS = [
  { id: 'pickup', label: 'Pick Up 4×4' },
  { id: 'trophy', label: 'Trophy Baja 1000' },
  { id: 'monster', label: 'Monster Truck' },
  { id: 'schoolbus', label: 'Autobús Escolar' },
  { id: 'cargo_truck', label: 'Camión Carga' },
  { id: 'truck', label: 'Tráiler 10 Llantas' },
  { id: 'bus_coach', label: 'Bus Pasajeros' },
  { id: 'buggy', label: 'Buggy Baja' },
  { id: 'suv', label: 'SUV 4×4' },
  { id: 'moto', label: 'Moto / Cross' },
  { id: 'atv4x4', label: 'Cuatrimoto 4×4' },
  { id: 'mustang', label: 'Muscle GT' },
  { id: 'sports', label: 'Deportivo' },
  { id: 'sedan', label: 'Sedán' },
  { id: 'grandi10', label: 'Hatchback' },
  { id: 'bocho', label: 'Bocho / Baja Bug' },
  { id: 'tractor', label: 'Tractor' },
  { id: 'jetski', label: 'Moto Acuática' },
  { id: 'avioneta', label: 'Avioneta' }
];

const $ = id => document.getElementById(id);

const RIM_LABELS = {
  steel: 'Acero',
  sport: 'Deportivo',
  offroad: 'Todoterreno',
  retro: 'Retro',
  racing: 'Racing',
  gold: 'Oro'
};

const state = {
  params: null,
  name: '',
  id: '',
  activeOfficialId: 'pickup',
  activeTab: 'official',
  activeCategory: 'all',
  searchQuery: '',
  official: [],
  presets: {},
  designs: [],
  garageSource: 'local',
  vehicle: null,
  dirty: false,
  saving: false,
  nightMode: false,
  autoRotate: true,
  rebuildTimer: 0,
  viewerReady: false
};

let renderer, scene, camera, controls, resizeObserver;
let hemiLight, keyLight, rimLight, warmLight;
let toastTimer = 0;

function typeLabel(id) {
  return VEHICLE_TYPE_LABELS[id] || id || 'Vehículo';
}

function typeMeta(id) {
  return VEHICLE_TYPE_DEFS.find(t => t.id === id) || { id, label: typeLabel(id), category: 'Vehículo', tag: 'Personalizado' };
}

function clampNum(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function presetFor(idOrStyle) {
  return state.presets[idOrStyle]
    || state.official.find(v => v.id === idOrStyle)
    || state.official.find(v => v.bodyStyle === idOrStyle)
    || state.official[0]
    || { id: 'pickup', bodyStyle: 'pickup', length: 5.15, width: 2.08, height: 1.88, wheelRadius: 0.49, wheelWidth: 0.36, color: '#a84324', accentColor: '#1f232b', rimId: 'offroad', rimColor: '#c8d0d8', taillightShape: 'classic', taillightColor: '#ff2424', turbo: false, kit: {} };
}

function makeParams(idOrStyle, usePresetPaint = true) {
  const p = presetFor(idOrStyle);
  const style = p.bodyStyle || idOrStyle;
  return sanitizeDesignParams({
    ...p,
    presetId: p.id || idOrStyle,
    bodyStyle: style,
    color: usePresetPaint ? p.color : (state.params?.color || p.color),
    accentColor: usePresetPaint ? p.accentColor : (state.params?.accentColor || p.accentColor),
    rimId: usePresetPaint ? p.rimId : (state.params?.rimId || p.rimId),
    rimColor: usePresetPaint ? p.rimColor : (state.params?.rimColor || p.rimColor),
    taillightShape: usePresetPaint ? p.taillightShape : (state.params?.taillightShape || p.taillightShape),
    taillightColor: usePresetPaint ? p.taillightColor : (state.params?.taillightColor || p.taillightColor),
    turbo: usePresetPaint ? !!p.turbo : !!(state.params?.turbo ?? p.turbo),
    condition: usePresetPaint ? 1 : (state.params?.condition ?? 1),
    kit: { ...(p.kit || {}) }
  });
}

function toast(message, error = false) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('error', !!error);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

function updateGarageModePill() {
  const pill = $('garage-mode-pill');
  const footer = $('garage-footer');
  if (!pill) return;
  const isSrv = state.garageSource === 'server';
  pill.classList.toggle('local', !isSrv);
  pill.querySelector('span').textContent = isSrv
    ? `GARAJE ONLINE · ${state.official.length || 60} VEHÍCULOS`
    : `GARAJE LOCAL · ${state.official.length || 60} VEHÍCULOS LISTOS`;
  if (footer) {
    footer.textContent = isSrv
      ? 'Garaje sincronizado con el servidor de Hikland y respaldo local automático.'
      : `Guardado instantáneo en tu navegador + los ${state.official.length || 60} vehículos oficiales listos para Mundo Vivo y Rally.`;
  }
}

function updateStatus() {
  const el = $('design-status');
  if (!el) return;
  if (state.saving) {
    el.textContent = 'Guardando...';
    el.classList.remove('saved');
    return;
  }
  if (state.id && !state.dirty) {
    el.textContent = 'Guardado';
    el.classList.add('saved');
  } else if (state.dirty) {
    el.textContent = 'Sin guardar';
    el.classList.remove('saved');
  } else {
    el.textContent = 'Modelo oficial';
    el.classList.add('saved');
  }
}

function markDirty() {
  state.dirty = true;
  updateStatus();
}

function updateHud() {
  if (!state.params) return;
  const pid = state.params.presetId || state.params.bodyStyle;
  const meta = typeMeta(pid);
  const preset = presetFor(pid);
  $('hud-category').textContent = `${meta.category.toUpperCase()} · ${meta.tag.toUpperCase()}`;
  $('hud-name').textContent = state.name.trim() || preset.name || meta.label;
  $('hud-type').textContent = state.id ? `Garaje · ${meta.label}` : `Flota Oficial · ${preset.name || meta.label}`;

  const speedKmh = Math.round((Number(preset.maxSpeed) || 34) * 3.6);
  $('spec-speed').textContent = `${speedKmh} km/h`;
  $('spec-accel').textContent = `${preset.accel || 16} m/s²`;
  $('spec-fuel').textContent = `${preset.capacity || 60} L`;
  $('spec-turbo').textContent = state.params.turbo ? 'ACTIVADO' : 'ESTÁNDAR';

  const shapeObj = getTaillightShapes().find(s => s.id === state.params.taillightShape);
  const tailEl = $('stats-calavera');
  if (tailEl) tailEl.textContent = 'Calaveras: ' + (shapeObj ? shapeObj.name : 'Clásicas');
}

function updateSwatches() {
  if (!state.params) return;
  document.querySelectorAll('.swatch').forEach(button => {
    const kind = button.dataset.kind;
    const color = String(button.dataset.color || '').toLowerCase();
    let target = '';
    if (kind === 'primary') target = state.params.color;
    else if (kind === 'secondary') target = state.params.accentColor;
    else if (kind === 'rimColor') target = state.params.rimColor;
    else if (kind === 'taillightColor') target = state.params.taillightColor;
    button.classList.toggle('active', String(target || '').toLowerCase() === color);
  });

  const rimColorObj = getRimColors().find(c => c.hex.toLowerCase() === String(state.params.rimColor || '').toLowerCase());
  const rimLabel = $('rim-color-label');
  if (rimLabel) rimLabel.textContent = rimColorObj ? rimColorObj.name : (state.params.rimColor || 'Plata');

  const tailColorObj = getTaillightColors().find(c => c.hex.toLowerCase() === String(state.params.taillightColor || '').toLowerCase());
  const tailLabel = $('taillight-color-label');
  if (tailLabel) tailLabel.textContent = tailColorObj ? tailColorObj.name : (state.params.taillightColor || 'Rojo');
}

function updateStats() {
  if (!state.vehicle) {
    $('stats-tris').textContent = '0 triángulos';
    $('stats-dims').textContent = '0 × 0 × 0 m';
    $('stats-wheels').textContent = '0 ruedas';
    return;
  }
  let tris = 0;
  state.vehicle.traverse(child => {
    if (!child.isMesh || !child.geometry) return;
    const geo = child.geometry;
    if (geo.index) tris += geo.index.count / 3;
    else if (geo.attributes && geo.attributes.position) tris += geo.attributes.position.count / 3;
  });
  const wheelCount = (state.vehicle.userData.wheels || []).length
    + ((state.vehicle.userData.trailer && state.vehicle.userData.trailer.userData.wheels || []).length);
  const triEl = $('stats-tris');
  triEl.textContent = Math.round(tris).toLocaleString('es') + ' triángulos';
  triEl.classList.toggle('warn', tris > 24000);
  const p = state.params || {};
  $('stats-dims').textContent = `${Number(p.length || 0).toFixed(1)} × ${Number(p.width || 0).toFixed(1)} × ${Number(p.height || 0).toFixed(1)} m`;
  $('stats-wheels').textContent = wheelCount + ' ruedas';
}

function syncSlider(key, suffix = ' m', decimals = 1) {
  const input = $(key);
  const out = $(key + '-out');
  if (!input || !out || !state.params) return;
  const value = Number(state.params[key]);
  input.value = String(value);
  out.textContent = value.toFixed(decimals) + suffix;
}

function updateUI() {
  if (!state.params) return;
  const nameInput = $('vehicle-name');
  if (document.activeElement !== nameInput && nameInput.value !== state.name) nameInput.value = state.name;
  $('paint-primary').value = state.params.color;
  $('paint-secondary').value = state.params.accentColor;
  $('turbo-toggle').checked = !!state.params.turbo;
  syncSlider('length', ' m', 1);
  syncSlider('width', ' m', 1);
  syncSlider('height', ' m', 1);
  syncSlider('wheelRadius', ' m', 2);
  syncSlider('wheelWidth', ' m', 2);

  document.querySelectorAll('#type-grid .chip').forEach(b => {
    b.classList.toggle('active', b.dataset.id === state.params.bodyStyle);
  });
  document.querySelectorAll('#rim-grid .chip').forEach(b => {
    b.classList.toggle('active', b.dataset.id === state.params.rimId);
  });
  document.querySelectorAll('#taillight-shape-grid .chip').forEach(b => {
    b.classList.toggle('active', b.dataset.id === state.params.taillightShape);
  });

  const isSpecialNoWheel = state.params.bodyStyle === 'avioneta' || state.params.bodyStyle === 'nimfuzz' || state.params.bodyStyle === 'jetski';
  const rimGroup = $('rim-group');
  if (rimGroup) rimGroup.classList.toggle('hidden', isSpecialNoWheel);
  for (const key of ['wheelRadius', 'wheelWidth']) {
    const row = $(key) ? $(key).closest('.slider') : null;
    if (row) row.classList.toggle('hidden', isSpecialNoWheel);
  }
  $('delete-current').disabled = !state.id;
  renderPartsPanel();
  updateSwatches();
  updateHud();
  updateStatus();
}

function renderPartsPanel() {
  const barsEl = $('parts-bars');
  const gridEl = $('parts-grid');
  if (!barsEl || !gridEl || !state.params) return;
  state.params.parts = normalizePartsState(state.params.parts);
  const preset = presetFor(state.params.presetId || state.params.bodyStyle);
  const stats = computeDisplayStats(preset, state.params.parts);
  barsEl.innerHTML = [
    ['Vel', stats.velocidad],
    ['Ctrl', stats.control],
    ['Rend', stats.rendimiento],
    ['Res', stats.resistencia],
    ['Susp', stats.suspension]
  ].map(([k, v]) => `<div class="pbar">
    <div class="pbar-top"><span>${k}</span><b>${v}</b></div>
    <div class="pbar-track"><div class="pbar-fill" style="width:${v}%"></div></div>
  </div>`).join('');

  gridEl.innerHTML = '';
  for (const pid of PART_IDS) {
    const def = VEHICLE_PARTS[pid];
    const curTier = state.params.parts.tiers[pid] || 0;
    const row = document.createElement('div');
    row.className = 'part-row';
    const label = document.createElement('div');
    label.className = 'part-label';
    label.innerHTML = `<span>${def.icon} ${def.short}</span><small>${def.tiers[curTier].name}</small>`;
    const btns = document.createElement('div');
    btns.className = 'part-tiers';
    def.tiers.forEach((t, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ptier' + (idx === curTier ? ' active' : '');
      b.textContent = 'T' + t.tier;
      b.title = `${def.name}: ${t.name}`;
      b.addEventListener('click', () => {
        state.params.parts = normalizePartsState(state.params.parts);
        state.params.parts.tiers[pid] = idx;
        state.params.parts.wear[pid] = 100;
        renderPartsPanel();
        markDirty();
      });
      btns.append(b);
    });
    row.append(label, btns);
    gridEl.append(row);
  }
}

function buildControls() {
  const typeGrid = $('type-grid');
  typeGrid.innerHTML = '';
  for (const type of ARCHETYPE_CHIPS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.dataset.id = type.id;
    button.textContent = type.label;
    button.addEventListener('click', () => setType(type.id, false));
    typeGrid.append(button);
  }

  const catWrap = $('fleet-cats');
  if (catWrap) {
    catWrap.innerHTML = '';
    for (const c of VEHICLE_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fcat' + (state.activeCategory === c.id ? ' active' : '');
      btn.dataset.cat = c.id;
      btn.textContent = c.label.replace(/\s*\(60\)/, '');
      btn.addEventListener('click', () => {
        state.activeCategory = c.id;
        catWrap.querySelectorAll('.fcat').forEach(b => b.classList.toggle('active', b.dataset.cat === c.id));
        renderOfficialFleet();
      });
      catWrap.append(btn);
    }
  }

  const rimGrid = $('rim-grid');
  rimGrid.innerHTML = '';
  for (const rimId of getRimCatalog()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.dataset.id = rimId;
    button.textContent = RIM_LABELS[rimId] || rimId;
    button.addEventListener('click', () => setRim(rimId));
    rimGrid.append(button);
  }

  const tailGrid = $('taillight-shape-grid');
  tailGrid.innerHTML = '';
  for (const shape of getTaillightShapes()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.dataset.id = shape.id;
    button.textContent = shape.name.replace(' (3 Barras)', '');
    button.addEventListener('click', () => setTaillightShape(shape.id));
    tailGrid.append(button);
  }

  buildColorSwatches('primary-swatches', 'primary', getPaintSwatches().map(hex => ({ hex, name: hex })));
  buildColorSwatches('secondary-swatches', 'secondary', getPaintSwatches().map(hex => ({ hex, name: hex })));
  buildColorSwatches('rim-color-swatches', 'rimColor', getRimColors());
  buildColorSwatches('taillight-color-swatches', 'taillightColor', getTaillightColors());
}

function buildColorSwatches(containerId, kind, list) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = '';
  for (const item of list) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.dataset.kind = kind;
    button.dataset.color = item.hex;
    button.style.background = item.hex;
    button.title = item.name || item.hex;
    button.setAttribute('aria-label', item.name || item.hex);
    button.addEventListener('click', () => setColorControl(kind, item.hex));
    container.append(button);
  }
}

function setColorControl(kind, color) {
  if (!state.params) return;
  if (kind === 'primary') {
    state.params.color = color;
    if (state.vehicle) setPaint(state.vehicle, { primary: color });
    $('paint-primary').value = color;
  } else if (kind === 'secondary') {
    state.params.accentColor = color;
    if (state.vehicle) setPaint(state.vehicle, { secondary: color });
    $('paint-secondary').value = color;
  } else if (kind === 'rimColor') {
    state.params.rimColor = color;
    rebuild(false);
  } else if (kind === 'taillightColor') {
    state.params.taillightColor = color;
    rebuild(false);
  }
  updateSwatches();
  markDirty();
}

function setType(id, loadOfficialDefaults = false) {
  if (!state.params && !loadOfficialDefaults) state.params = makeParams(id, true);
  const p = presetFor(id);
  const targetStyle = p.bodyStyle || id;
  state.activeOfficialId = p.id || id;
  if (loadOfficialDefaults) {
    state.id = '';
    state.name = p.name || typeLabel(id);
    state.params = makeParams(p.id || id, true);
    state.dirty = false;
  } else {
    state.params.presetId = p.id || id;
    state.params.bodyStyle = targetStyle;
    state.params.kit = { ...(p.kit || {}) };
    state.params.length = clampNum(p.length, 1.8, 8.5, state.params.length);
    state.params.width = clampNum(p.width, 0.55, 5, state.params.width);
    state.params.height = clampNum(p.height, 0.7, 4.0, state.params.height);
    state.params.wheelRadius = clampNum(p.wheelRadius, 0.2, 1.08, state.params.wheelRadius);
    state.params.wheelWidth = clampNum(p.wheelWidth, 0.12, 0.70, state.params.wheelWidth);
    if (p.flight) state.params.flight = true; else delete state.params.flight;
    if (p.water) state.params.water = true; else delete state.params.water;
    markDirty();
  }
  updateUI();
  rebuild(true);
  renderOfficialFleet();
  renderGarage();
}

function setRim(rimId) {
  if (!state.params || state.params.rimId === rimId) return;
  state.params.rimId = rimId;
  if (state.vehicle && !state.params.rimColor) swapRims(state.vehicle, rimId);
  else rebuild(false);
  updateUI();
  updateStats();
  markDirty();
}

function setTaillightShape(shapeId) {
  if (!state.params || state.params.taillightShape === shapeId) return;
  state.params.taillightShape = shapeId;
  updateUI();
  rebuild(false);
  markDirty();
}

function scheduleRebuild() {
  clearTimeout(state.rebuildTimer);
  state.rebuildTimer = setTimeout(() => rebuild(false), 70);
}

function disposeObject(object) {
  object.traverse(child => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
      else child.material.dispose();
    }
  });
}

function fitCamera() {
  if (!state.params || !camera || !controls) return;
  const p = state.params;
  const isLong = p.bodyStyle === 'tractor' || p.bodyStyle === 'truck';
  const totalLength = isLong ? p.length * 1.55 : p.length;
  const span = Math.max(totalLength, p.width, p.height * 1.45);
  const distance = Math.max(4.6, span * 1.28 + 2.2);
  const dir = new THREE.Vector3(1, 0.50, 1.18).normalize();
  camera.position.copy(dir.multiplyScalar(distance));
  camera.position.y = Math.max(2.1, p.height * 0.72 + distance * 0.26);
  controls.target.set(0, p.height * 0.46, isLong ? -p.length * 0.28 : 0);
  controls.update();
}

function applyShowroomLighting() {
  if (!scene || !hemiLight || !keyLight) return;
  if (state.nightMode) {
    scene.fog.color.setHex(0x04060d);
    hemiLight.intensity = 0.45;
    keyLight.intensity = 0.85;
    rimLight.intensity = 1.6;
    warmLight.intensity = 18;
  } else {
    scene.fog.color.setHex(0x080a14);
    hemiLight.intensity = 1.25;
    keyLight.intensity = 2.65;
    rimLight.intensity = 1.2;
    warmLight.intensity = 24;
  }
  if (state.vehicle && state.vehicle.userData && state.vehicle.userData.setLights) {
    state.vehicle.userData.setLights(state.nightMode, state.nightMode, true);
  }
}

function rebuild(fit = false) {
  if (!state.params || !scene) return;
  if (state.vehicle) {
    scene.remove(state.vehicle);
    disposeObject(state.vehicle);
    state.vehicle = null;
  }
  state.vehicle = createVehicle(THREE, state.params);
  scene.add(state.vehicle);
  applyShowroomLighting();
  updateStats();
  updateHud();
  if (fit) fitCamera();
}

function initViewer() {
  const container = $('viewport');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x080a14, 15, 38);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.58;

  camera = new THREE.PerspectiveCamera(42, (container.clientWidth || 800) / (container.clientHeight || 500), 0.1, 90);
  camera.position.set(5.4, 3.4, 6.4);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 3.0;
  controls.maxDistance = 16;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.475;
  controls.autoRotate = state.autoRotate;
  controls.autoRotateSpeed = 0.72;
  controls.target.set(0, 0.7, 0);
  controls.update();

  hemiLight = new THREE.HemisphereLight(0xffe7c2, 0x101420, 1.25);
  scene.add(hemiLight);

  keyLight = new THREE.DirectionalLight(0xfff0d0, 2.65);
  keyLight.position.set(6, 9.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  keyLight.shadow.near = 0.5;
  keyLight.shadow.far = 28;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  rimLight = new THREE.DirectionalLight(0x3ae3d8, 1.2);
  rimLight.position.set(-6.5, 4.5, -5.5);
  scene.add(rimLight);

  warmLight = new THREE.PointLight(0xf6b84c, 24, 16, 2);
  warmLight.position.set(-3.8, 2.4, 4.6);
  scene.add(warmLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(10, 72),
    new THREE.MeshStandardMaterial({ color: 0x0b0f1b, roughness: 0.86, metalness: 0.22 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(22, 44, 0x4b3b22, 0x161d2f);
  grid.material.transparent = true;
  grid.material.opacity = 0.42;
  scene.add(grid);

  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.025, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xf6b84c, transparent: true, opacity: 0.58 })
  );
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.012;
  scene.add(ringOuter);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.014, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x3ae3d8, transparent: true, opacity: 0.35 })
  );
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = 0.012;
  scene.add(ringInner);

  const animate = () => {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  const resize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
  } else {
    window.addEventListener('resize', resize);
  }
  state.viewerReady = true;
}

function setRightTab(tab) {
  state.activeTab = tab;
  const isOfficial = tab === 'official';
  $('tab-official').classList.toggle('active', isOfficial);
  $('tab-garage').classList.toggle('active', !isOfficial);
  $('official-list').classList.toggle('hidden', !isOfficial);
  const fbox = $('official-filters');
  if (fbox) fbox.classList.toggle('hidden', !isOfficial);
  $('garage-pane').classList.toggle('hidden', isOfficial);
}

function getFilteredFleet() {
  const q = (state.searchQuery || '').trim().toLowerCase();
  const cat = state.activeCategory || 'all';
  return state.official.filter(p => {
    if (cat !== 'all' && p.category !== cat) return false;
    if (q) {
      const hay = `${p.name || ''} ${p.category || ''} ${p.tag || ''} ${p.id || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function isPresetActive(pid) {
  return !state.id && state.params && (state.params.presetId === pid || (!state.params.presetId && state.params.bodyStyle === pid));
}

function selectFleetPreset(preset, announce = true) {
  const pid = preset.id || preset.bodyStyle;
  setType(pid, true);
  updateUrl();
  if (announce) toast('En plataforma: ' + (preset.name || typeMeta(pid).label));
}

// Carrusel horizontal bajo el showroom: cambia de vehículo sin hacer scroll.
function renderCarousel(filtered) {
  const track = $('carousel-track');
  if (!track) return;
  track.innerHTML = '';
  let activeIdx = -1;
  filtered.forEach((preset, i) => {
    const pid = preset.id || preset.bodyStyle;
    const active = isPresetActive(pid);
    if (active) activeIdx = i;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'cz-card' + (active ? ' active' : '');
    card.setAttribute('role', 'option');
    card.setAttribute('aria-selected', active ? 'true' : 'false');
    card.title = preset.name || pid;
    const sw = document.createElement('span');
    sw.className = 'cz-swatch';
    sw.style.background = `linear-gradient(135deg, ${preset.color || '#f6b84c'} 55%, ${preset.accentColor || '#222'} 55%)`;
    const txt = document.createElement('span');
    txt.className = 'cz-txt';
    const b = document.createElement('b');
    b.textContent = preset.name || typeMeta(pid).label;
    const s = document.createElement('small');
    s.textContent = preset.category || typeMeta(pid).category || '';
    txt.append(b, s);
    card.append(sw, txt);
    card.addEventListener('click', () => selectFleetPreset(preset));
    track.append(card);
  });
  const count = $('carousel-count');
  if (count) count.textContent = filtered.length ? `${activeIdx >= 0 ? activeIdx + 1 : '–'} / ${filtered.length}` : '0 / 0';
  if (activeIdx >= 0) {
    const el = track.children[activeIdx];
    requestAnimationFrame(() => {
      const left = el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    });
  }
}

function stepFleet(dir) {
  const filtered = getFilteredFleet();
  if (!filtered.length) return;
  const cur = filtered.findIndex(p => isPresetActive(p.id || p.bodyStyle));
  const next = cur < 0 ? (dir > 0 ? 0 : filtered.length - 1) : (cur + dir + filtered.length) % filtered.length;
  selectFleetPreset(filtered[next], false);
}

function renderOfficialFleet() {
  const list = $('official-list');
  if (!list) return;
  list.innerHTML = '';
  $('count-official').textContent = String(state.official.length);
  const filtered = getFilteredFleet();
  renderCarousel(filtered);

  for (const preset of filtered) {
    const pid = preset.id || preset.bodyStyle;
    const meta = typeMeta(pid);
    const isActive = isPresetActive(pid);
    const card = document.createElement('div');
    card.className = 'garage-card' + (isActive ? ' active' : '');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');

    const dot = document.createElement('span');
    dot.className = 'garage-dot';
    dot.style.background = preset.color || '#f6b84c';

    const info = document.createElement('div');
    info.className = 'garage-info';
    const name = document.createElement('strong');
    name.textContent = preset.name || meta.label;
    const sub = document.createElement('small');
    const kmh = Math.round((Number(preset.maxSpeed) || 34) * 3.6);
    sub.textContent = `${preset.category || meta.category} · ${kmh} km/h${preset.turbo ? ' · Turbo' : ''}`;
    info.append(name, sub);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'garage-play';
    play.textContent = 'Jugar';
    play.title = 'Conducir ' + (preset.name || meta.label) + ' en Mundo Vivo';
    play.addEventListener('click', (event) => {
      event.stopPropagation();
      launchOfficialInSandbox(preset);
    });

    card.append(dot, info, play);
    card.addEventListener('click', () => selectFleetPreset(preset));
    list.append(card);
    if (isActive) requestAnimationFrame(() => {
      // Solo desplaza la lista interna (nunca la página completa)
      const top = card.offsetTop - list.offsetTop;
      if (top < list.scrollTop || top + card.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = Math.max(0, top - list.clientHeight / 2 + card.offsetHeight / 2);
      }
    });
  }
}

function renderGarage() {
  const list = $('garage-list');
  const empty = $('garage-empty');
  list.innerHTML = '';
  $('count-garage').textContent = String(state.designs.length);
  empty.classList.toggle('show', !state.designs.length);

  for (const design of state.designs) {
    const card = document.createElement('div');
    card.className = 'garage-card' + (state.id === design.id ? ' active' : '');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');

    const dot = document.createElement('span');
    dot.className = 'garage-dot';
    dot.style.background = design.color || '#d8d8d8';

    const info = document.createElement('div');
    info.className = 'garage-info';
    const name = document.createElement('strong');
    name.textContent = design.name || design.id;
    const meta = document.createElement('small');
    const badge = design.origin === 'server' ? 'Servidor' : (design.origin === 'builtin' ? 'Comunidad' : 'Local');
    meta.textContent = `${typeLabel(design.bodyStyle)} · ${badge}`;
    info.append(name, meta);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'garage-play';
    play.textContent = 'Jugar';
    play.title = 'Conducir en Mundo Vivo';
    play.addEventListener('click', (event) => {
      event.stopPropagation();
      setActiveGarageVehicle(design.id);
      location.href = '../player/sandbox.html?vehicle=' + encodeURIComponent(design.id) + '&autostart=1';
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'garage-del';
    del.textContent = '\u00d7';
    del.title = 'Eliminar del garaje';
    del.addEventListener('click', (event) => handleDelete(design.id, event));

    card.append(dot, info, play, del);
    card.addEventListener('click', () => handleLoad(design.id));
    list.append(card);
  }
}

async function refreshGarage(silent = false) {
  const res = await listGarageDesigns('..');
  state.designs = res.vehicles || [];
  state.garageSource = res.source || 'local';
  updateGarageModePill();
  renderGarage();
  if (!silent) {
    toast(state.garageSource === 'server'
      ? `Garaje sincronizado (${state.designs.length} diseños).`
      : `Garaje local actualizado (${state.designs.length} diseños + 12 oficiales).`);
  }
}

async function handleSave(autoName = false) {
  if (state.saving || !state.params) return null;
  let name = ($('vehicle-name').value || '').trim();
  if (!name) {
    if (autoName) {
      name = typeLabel(state.params.bodyStyle) + ' Custom';
      $('vehicle-name').value = name;
    } else {
      toast('Escribe un nombre para guardar tu diseño.', true);
      $('vehicle-name').focus();
      return null;
    }
  }
  state.name = name;
  state.saving = true;
  $('save-btn').disabled = true;
  $('save-btn').textContent = 'Guardando...';
  updateStatus();
  try {
    const res = await saveGarageDesign({ id: state.id, name, params: state.params }, '..');
    state.id = res.id;
    state.name = res.design.name;
    state.designs = res.vehicles;
    state.garageSource = res.syncedToServer ? 'server' : 'local';
    state.dirty = false;
    updateGarageModePill();
    updateUI();
    renderOfficialFleet();
    renderGarage();
    updateUrl();
    toast(res.syncedToServer
      ? 'Guardado en el garaje del servidor y en tu navegador.'
      : 'Guardado en tu Garaje Local · listo para jugar.');
    return state.id;
  } finally {
    state.saving = false;
    $('save-btn').disabled = false;
    $('save-btn').textContent = 'Guardar en Garaje';
    updateStatus();
  }
}

async function handleLoad(id) {
  if (!id) return;
  const design = await loadGarageDesign(id, '..');
  if (!design || !design.params) {
    toast('No se encontró ese vehículo en el garaje.', true);
    return;
  }
  state.params = sanitizeDesignParams(design.params);
  state.id = design.official ? '' : design.id;
  state.name = design.name || typeLabel(state.params.bodyStyle);
  state.dirty = false;
  updateUI();
  rebuild(true);
  renderOfficialFleet();
  renderGarage();
  updateUrl();
  toast('Cargado: ' + state.name);
}

async function handleDelete(id, event) {
  if (event) event.stopPropagation();
  if (!id) return;
  const design = state.designs.find(d => d.id === id);
  if (!confirm('¿Eliminar "' + (design ? design.name : id) + '" del garaje?')) return;
  const res = await deleteGarageDesign(id, '..');
  state.designs = res.vehicles || [];
  if (state.id === id) {
    setType('mustang', true);
  }
  renderGarage();
  toast('Vehículo eliminado del garaje.');
}

function launchOfficialInSandbox(preset) {
  const pid = 'preset:' + (preset.id || preset.bodyStyle);
  setActiveGarageVehicle(pid, {
    id: pid,
    name: preset.name || typeLabel(preset.id || preset.bodyStyle),
    params: makeParams(preset.id || preset.bodyStyle, true)
  });
  location.href = '../player/sandbox.html?vehicle=' + encodeURIComponent(pid) + '&autostart=1';
}

async function launchCurrent(mode = 'sandbox') {
  if (!state.params) return;
  let vehicleParam = '';
  if (!state.id && !state.dirty) {
    const pid = 'preset:' + (state.params.presetId || state.params.bodyStyle);
    setActiveGarageVehicle(pid, {
      id: pid,
      name: state.name || typeLabel(state.params.presetId || state.params.bodyStyle),
      params: state.params
    });
    vehicleParam = pid;
  } else {
    const id = await handleSave(true);
    if (!id) return;
    vehicleParam = mode === 'rally' ? ('garage:' + id) : id;
  }
  if (mode === 'rally') {
    location.href = '../rally/index.html?vehicle=' + encodeURIComponent(vehicleParam);
  } else {
    location.href = '../player/sandbox.html?vehicle=' + encodeURIComponent(vehicleParam) + '&autostart=1';
  }
}

function newDesign() {
  if (state.dirty && !confirm('¿Descartar los cambios sin guardar?')) return;
  state.id = '';
  state.name = '';
  state.params = makeParams('sports', true);
  state.dirty = false;
  updateUI();
  rebuild(true);
  renderOfficialFleet();
  renderGarage();
  updateUrl();
  toast('Nuevo lienzo listo para personalizar.');
}

function updateUrl() {
  const url = new URL(location.href);
  if (state.id) {
    url.searchParams.set('vehicle', state.id);
    url.searchParams.delete('preset');
  } else if (state.params) {
    url.searchParams.delete('vehicle');
    url.searchParams.set('preset', state.params.bodyStyle);
  }
  history.replaceState(null, '', url);
}

async function repairCurrent() {
  if (!state.params) return;
  state.params.condition = 1;
  if (state.vehicle && state.vehicle.userData && state.vehicle.userData.paintMaterials) {
    state.vehicle.userData.paintMaterials.primary.emissive = new THREE.Color(0x3ae3d8);
    state.vehicle.userData.paintMaterials.primary.emissiveIntensity = 0.35;
    setTimeout(() => {
      if (!state.vehicle || !state.vehicle.userData || !state.vehicle.userData.paintMaterials) return;
      state.vehicle.userData.paintMaterials.primary.emissive.setHex(0x000000);
      state.vehicle.userData.paintMaterials.primary.emissiveIntensity = 0;
    }, 360);
  }
  toast('Vehículo restaurado al 100%.');
  if (state.id) await handleSave(true);
}

function bindEvents() {
  $('vehicle-name').addEventListener('input', event => {
    state.name = event.target.value;
    updateHud();
    markDirty();
  });

  for (const key of ['length', 'width', 'height', 'wheelRadius', 'wheelWidth']) {
    const input = $(key);
    input.addEventListener('input', () => {
      if (!state.params) return;
      state.params[key] = clampNum(input.value, Number(input.min), Number(input.max), state.params[key]);
      $(key + '-out').textContent = state.params[key].toFixed(key.includes('wheel') ? 2 : 1) + ' m';
      scheduleRebuild();
      markDirty();
    });
  }

  $('paint-primary').addEventListener('input', event => setColorControl('primary', event.target.value));
  $('paint-secondary').addEventListener('input', event => setColorControl('secondary', event.target.value));
  $('turbo-toggle').addEventListener('change', event => {
    if (!state.params) return;
    state.params.turbo = event.target.checked;
    rebuild(false);
    markDirty();
  });

  $('save-btn').addEventListener('click', () => handleSave(false));
  $('new-btn').addEventListener('click', () => newDesign());
  $('refresh-btn').addEventListener('click', () => refreshGarage(false));
  $('delete-current').addEventListener('click', () => handleDelete(state.id));
  $('repair-current').addEventListener('click', repairCurrent);
  $('test-btn').addEventListener('click', () => launchCurrent('sandbox'));
  $('rally-btn').addEventListener('click', () => launchCurrent('rally'));

  $('tab-official').addEventListener('click', () => setRightTab('official'));
  $('tab-garage').addEventListener('click', () => setRightTab('garage'));
  const fSearch = $('fleet-search');
  if (fSearch) {
    fSearch.addEventListener('input', () => {
      state.searchQuery = fSearch.value || '';
      renderOfficialFleet();
    });
  }

  $('toggle-lights-btn').addEventListener('click', () => {
    state.nightMode = !state.nightMode;
    $('toggle-lights-btn').textContent = state.nightMode ? '☾ Modo Noche (Luces ON)' : '☀ Modo Día';
    $('toggle-lights-btn').classList.toggle('active', state.nightMode);
    applyShowroomLighting();
  });

  $('toggle-rotate-btn').addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    if (controls) controls.autoRotate = state.autoRotate;
    $('toggle-rotate-btn').classList.toggle('active', state.autoRotate);
  });

  $('reset-cam-btn').addEventListener('click', () => fitCamera());

  for (const [id, dir] of [['car-prev', -1], ['car-next', 1], ['carousel-prev', -1], ['carousel-next', 1]]) {
    const btn = $(id);
    if (btn) btn.addEventListener('click', () => stepFleet(dir));
  }
  // Deslizar con el dedo sobre el carrusel en móvil = scroll nativo; rueda vertical = scroll horizontal
  const track = $('carousel-track');
  if (track) {
    track.addEventListener('wheel', event => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        track.scrollBy({ left: event.deltaY, behavior: 'auto' });
      }
    }, { passive: false });
  }

  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      handleSave(false);
      return;
    }
    const tag = (event.target && event.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); stepFleet(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); stepFleet(1); }
  });
}

async function init() {
  buildControls();
  bindEvents();

  state.official = await listOfficialVehicles('..');
  for (const p of state.official) {
    if (p.id) state.presets[p.id] = p;
    if (p.bodyStyle && !state.presets[p.bodyStyle]) state.presets[p.bodyStyle] = p;
  }

  initViewer();
  await refreshGarage(true);
  renderOfficialFleet();

  const qp = new URLSearchParams(location.search);
  const reqVehicle = qp.get('vehicle');
  const reqPreset = qp.get('preset');

  if (reqVehicle) {
    setRightTab(reqVehicle.startsWith('preset:') ? 'official' : 'garage');
    await handleLoad(reqVehicle);
  } else if (reqPreset && state.presets[reqPreset]) {
    setRightTab('official');
    setType(reqPreset, true);
  } else {
    setRightTab('official');
    setType('pickup', true);
  }
}

init();
