import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createVehicle,
  setPaint,
  swapRims,
  getRimCatalog,
  getPaintSwatches
} from '../player/engine/vehicleFactory.js';

const $ = id => document.getElementById(id);
const API = '../api/garage.php';

const TYPE_DEFS = [
  { id: 'sports', label: 'Deportivo' },
  { id: 'sedan', label: 'Sedán' },
  { id: 'pickup', label: 'Pickup' },
  { id: 'bocho', label: 'Bocho' },
  { id: 'truck', label: 'Camión' },
  { id: 'tractor', label: 'Tractor + tráiler' },
  { id: 'moto', label: 'Moto' },
  { id: 'avioneta', label: 'Avioneta' },
  { id: 'jetski', label: 'Moto Acuática' }
];
const TYPE_LABELS = Object.fromEntries(TYPE_DEFS.map(t => [t.id, t.label]));
const RIM_LABELS = {
  steel: 'Acero',
  sport: 'Deportivo',
  offroad: 'Todo terreno',
  retro: 'Retro',
  racing: 'Carreras',
  gold: 'Oro'
};

const FALLBACK_PRESETS = {
  sports: { length: 4.0, width: 1.85, height: 1.05, wheelRadius: 0.42, wheelWidth: 0.34, color: '#c62828', accentColor: '#111111', rimId: 'sport', turbo: true },
  sedan: { length: 4.2, width: 1.9, height: 1.35, wheelRadius: 0.42, wheelWidth: 0.32, color: '#d8d8d8', accentColor: '#3a3a3a', rimId: 'steel', turbo: false },
  pickup: { length: 4.8, width: 2.1, height: 1.5, wheelRadius: 0.5, wheelWidth: 0.38, color: '#8a5a2b', accentColor: '#2a2a2a', rimId: 'offroad', turbo: false },
  bocho: { length: 3.6, width: 1.65, height: 1.45, wheelRadius: 0.4, wheelWidth: 0.3, color: '#2ec4b6', accentColor: '#f8f9fa', rimId: 'retro', turbo: false },
  truck: { length: 5.6, width: 2.3, height: 2.05, wheelRadius: 0.58, wheelWidth: 0.42, color: '#f0a030', accentColor: '#2a2a2a', rimId: 'offroad', turbo: true },
  tractor: { length: 4.6, width: 2.0, height: 2.15, wheelRadius: 0.62, wheelWidth: 0.38, color: '#2e7d32', accentColor: '#d4af37', rimId: 'steel', turbo: false },
  moto: { length: 2.4, width: 0.75, height: 1.2, wheelRadius: 0.42, wheelWidth: 0.18, color: '#ef476f', accentColor: '#111111', rimId: 'racing', turbo: true },
  avioneta: { length: 3.6, width: 4.6, height: 1.3, wheelRadius: 0.2, wheelWidth: 0.18, color: '#e8ecf4', accentColor: '#d92b2b', rimId: 'sport', turbo: true, flight: true },
  jetski: { length: 2.6, width: 1.1, height: 1.05, wheelRadius: 0.2, wheelWidth: 0.18, color: '#00d8ff', accentColor: '#101418', rimId: 'sport', turbo: true, water: true }
};

const state = {
  params: null,
  name: '',
  id: '',
  designs: [],
  presets: {},
  vehicle: null,
  dirty: false,
  saving: false,
  rebuildTimer: 0,
  viewerReady: false
};

let renderer, scene, camera, controls, resizeObserver;
let toastTimer = 0;

function typeLabel(id) { return TYPE_LABELS[id] || id || 'Vehículo'; }
function clampNum(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
function round2(n) { return Math.round(Number(n) * 100) / 100; }

function fallbackFor(style) {
  return FALLBACK_PRESETS[style] || FALLBACK_PRESETS.sports;
}

function presetFor(style) {
  return state.presets[style] || fallbackFor(style);
}

function makeParams(style, usePaint = true) {
  const p = presetFor(style);
  return {
    bodyStyle: style,
    length: clampNum(p.length, 2, 7.5, 4.2),
    width: clampNum(p.width, 0.55, 5, 1.9),
    height: clampNum(p.height, 0.7, 3.2, 1.4),
    wheelRadius: clampNum(p.wheelRadius, 0.2, 0.95, 0.45),
    wheelWidth: clampNum(p.wheelWidth, 0.12, 0.65, 0.35),
    color: usePaint ? (p.color || '#c62828') : (state.params?.color || p.color || '#c62828'),
    accentColor: usePaint ? (p.accentColor || '#111111') : (state.params?.accentColor || p.accentColor || '#111111'),
    rimId: usePaint ? (p.rimId || 'sport') : (state.params?.rimId || p.rimId || 'sport'),
    turbo: usePaint ? !!p.turbo : !!(state.params?.turbo ?? p.turbo),
    turboLevel: 1,
    condition: usePaint ? 1 : (state.params?.condition ?? 1)
  };
}

function defaultNewParams() {
  return makeParams('sports', true);
}

async function loadPresets() {
  try {
    const res = await fetch('../player/content/vehicles.json', { cache: 'no-store' });
    if (!res.ok) return;
    const list = await res.json();
    if (!Array.isArray(list)) return;
    for (const p of list) {
      const id = p.bodyStyle || p.id;
      if (id) state.presets[id] = p;
    }
  } catch (e) {
  }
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
  } else {
    el.textContent = state.id ? 'Cambios sin guardar' : 'Nuevo';
    el.classList.remove('saved');
  }
}

function markDirty() {
  state.dirty = true;
  updateStatus();
}

function updateHud() {
  if (!state.params) return;
  $('hud-name').textContent = state.name.trim() || 'Nuevo vehículo';
  $('hud-type').textContent = typeLabel(state.params.bodyStyle);
}

function updateSwatches() {
  if (!state.params) return;
  document.querySelectorAll('.swatch').forEach(button => {
    const kind = button.dataset.kind;
    const color = String(button.dataset.color || '').toLowerCase();
    const active = (kind === 'primary' ? state.params.color : state.params.accentColor).toLowerCase() === color;
    button.classList.toggle('active', active);
  });
}

function updateStats() {
  if (!state.vehicle) {
    $('stats-tris').textContent = '0 triángulos';
    $('stats-tris').classList.remove('warn');
    $('stats-dims').textContent = '0 x 0 x 0';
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
  triEl.classList.toggle('warn', tris > 20000);
  const p = state.params || {};
  $('stats-dims').textContent = Number(p.length || 0).toFixed(1) + ' x ' + Number(p.width || 0).toFixed(1) + ' x ' + Number(p.height || 0).toFixed(1) + ' m';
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
  document.querySelectorAll('#type-grid .chip').forEach(button => {
    button.classList.toggle('active', button.dataset.id === state.params.bodyStyle);
  });
  document.querySelectorAll('#rim-grid .chip').forEach(button => {
    button.classList.toggle('active', button.dataset.id === state.params.rimId);
  });
  const isBroom = state.params.bodyStyle === 'avioneta' || state.params.bodyStyle === 'nimfuzz' || state.params.bodyStyle === 'jetski';
  const rimSection = $('rim-grid') ? $('rim-grid').closest('.group') : null;
  if (rimSection) rimSection.classList.toggle('hidden', isBroom);
  for (const key of ['wheelRadius', 'wheelWidth']) {
    const input = $(key);
    const row = input ? input.closest('.slider') : null;
    if (row) row.classList.toggle('hidden', isBroom);
  }
  $('delete-current').disabled = !state.id;
  const repair = $('repair-current');
  if (repair) repair.disabled = !state.id;
  updateSwatches();
  updateHud();
  updateStatus();
}

function buildChips() {
  const typeGrid = $('type-grid');
  typeGrid.innerHTML = '';
  for (const type of TYPE_DEFS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.dataset.id = type.id;
    button.textContent = type.label;
    button.addEventListener('click', () => setType(type.id));
    typeGrid.append(button);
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
}

function buildSwatches(containerId, kind) {
  const container = $(containerId);
  container.innerHTML = '';
  for (const color of getPaintSwatches()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.dataset.kind = kind;
    button.dataset.color = color;
    button.style.background = color;
    button.title = color;
    button.setAttribute('aria-label', 'Color ' + color);
    button.addEventListener('click', () => setPaintColor(kind, color));
    container.append(button);
  }
}

function setPaintColor(kind, color) {
  if (!state.params) return;
  const key = kind === 'primary' ? 'color' : 'accentColor';
  state.params[key] = color;
  if (state.vehicle) {
    setPaint(state.vehicle, kind === 'primary' ? { primary: color } : { secondary: color });
  }
  $(kind === 'primary' ? 'paint-primary' : 'paint-secondary').value = color;
  updateSwatches();
  markDirty();
}

function setType(id) {
  if (!state.params || state.params.bodyStyle === id) return;
  const p = presetFor(id);
  state.params.bodyStyle = id;
  state.params.length = clampNum(p.length, 2, 7.5, state.params.length);
  state.params.width = clampNum(p.width, 0.55, 3, state.params.width);
  state.params.height = clampNum(p.height, 0.7, 3.2, state.params.height);
  state.params.wheelRadius = clampNum(p.wheelRadius, 0.2, 0.95, state.params.wheelRadius);
  state.params.wheelWidth = clampNum(p.wheelWidth, 0.12, 0.65, state.params.wheelWidth);
  updateUI();
  rebuild(true);
  markDirty();
}

function setRim(rimId) {
  if (!state.params || !state.vehicle || state.params.rimId === rimId) return;
  state.params.rimId = rimId;
  swapRims(state.vehicle, rimId);
  updateUI();
  updateStats();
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
  const isTrailer = p.bodyStyle === 'tractor';
  const totalLength = isTrailer ? p.length * 1.65 : p.length;
  const distance = Math.max(4.4, Math.max(totalLength, p.width) * 1.28 + 2.0);
  const dir = new THREE.Vector3(1, 0.62, 1.2).normalize();
  camera.position.copy(dir.multiplyScalar(distance));
  camera.position.y = Math.max(2.2, p.height * 0.7 + distance * 0.3);
  controls.target.set(0, p.height * 0.48, isTrailer ? -p.length * 0.3 : 0);
  controls.update();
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
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x070b14, 14, 34);

  // Iluminacion de entorno para reflejos clearcoat (PBR)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.55;

  camera = new THREE.PerspectiveCamera(42, (container.clientWidth || 800) / (container.clientHeight || 500), 0.1, 80);
  camera.position.set(5.4, 3.6, 6.4);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 14;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = Math.PI * 0.475;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.7;
  controls.target.set(0, 0.7, 0);
  controls.update();

  const hemi = new THREE.HemisphereLight(0xbcd8ff, 0x141824, 1.25);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1d6, 2.6);
  key.position.set(5.5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 25;
  key.shadow.bias = -0.0008;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x66d9ff, 1.25);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const warm = new THREE.PointLight(0xff9a3c, 22, 14, 2);
  warm.position.set(-3.5, 2.2, 4.5);
  scene.add(warm);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9, 72),
    new THREE.MeshStandardMaterial({ color: 0x0b1423, roughness: 0.9, metalness: 0.18 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(20, 40, 0x2d4a70, 0x15243a);
  grid.material.transparent = true;
  grid.material.opacity = 0.42;
  scene.add(grid);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.022, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x2f8fd8, transparent: true, opacity: 0.5 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.01;
  scene.add(ring);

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

async function apiFetch(url, options = {}) {
  const res = await fetch(url, { cache: 'no-store', ...options });
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok || !data || data.ok === false) {
    throw new Error((data && data.error) || 'No se pudo conectar con el garaje');
  }
  return data;
}

function renderGarage() {
  const list = $('garage-list');
  const empty = $('garage-empty');
  list.innerHTML = '';
  empty.classList.toggle('show', !state.designs.length);
  for (const design of state.designs) {
    const card = document.createElement('div');
    card.className = 'garage-card' + (state.id === design.id ? ' active' : '');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Cargar ' + design.name);

    const dot = document.createElement('span');
    dot.className = 'garage-dot';
    dot.style.background = design.color || '#d8d8d8';

    const info = document.createElement('div');
    info.className = 'garage-info';
    const name = document.createElement('strong');
    name.textContent = design.name || design.id;
    const meta = document.createElement('small');
    meta.textContent = typeLabel(design.bodyStyle) + ' / ' + (design.turbo ? 'Turbo' : 'Sin turbo');
    info.append(name, meta);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'garage-del';
    del.textContent = '\u00d7';
    del.title = 'Eliminar del garaje';
    del.setAttribute('aria-label', 'Eliminar ' + design.name);
    del.addEventListener('click', (event) => deleteDesign(design.id, event));

    card.append(dot, info, del);
    card.addEventListener('click', () => loadDesign(design.id));
    card.addEventListener('keydown', (event) => {
      if (event.target !== card) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        loadDesign(design.id);
      }
    });
    list.append(card);
  }
}

async function refreshGarage(silent = false) {
  try {
    const data = await apiFetch(API + '?action=list');
    state.designs = Array.isArray(data.vehicles) ? data.vehicles : [];
    renderGarage();
  } catch (e) {
    if (!silent) toast(e.message, true);
    renderGarage();
  }
}

async function saveDesign() {
  if (state.saving || !state.params) return null;
  const name = ($('vehicle-name').value || '').trim();
  if (!name) {
    toast('Ponle un nombre al vehículo antes de guardar.', true);
    $('vehicle-name').focus();
    return null;
  }
  state.name = name;
  state.saving = true;
  $('save-btn').disabled = true;
  $('save-btn').textContent = 'Guardando...';
  updateStatus();
  try {
    const data = await apiFetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save', id: state.id, name, params: state.params })
    });
    state.id = data.id;
    state.name = data.design && data.design.name ? data.design.name : name;
    state.designs = Array.isArray(data.vehicles) ? data.vehicles : state.designs;
    state.dirty = false;
    updateUI();
    renderGarage();
    updateUrl();
    toast('Vehículo guardado en el garaje.');
    return state.id;
  } catch (e) {
    toast(e.message, true);
    return null;
  } finally {
    state.saving = false;
    $('save-btn').disabled = false;
    $('save-btn').textContent = 'Guardar';
    updateStatus();
  }
}

async function loadDesign(id) {
  if (!id) return;
  try {
    const data = await apiFetch(API + '?action=load&id=' + encodeURIComponent(id));
    const design = data.design;
    if (!design || !design.params) throw new Error('Vehículo inválido');
    const style = design.params.bodyStyle || 'sports';
    state.params = { ...makeParams(style, true), ...design.params };
    state.id = data.id || id;
    state.name = design.name || state.id;
    state.dirty = false;
    updateUI();
    rebuild(true);
    renderGarage();
    updateUrl();
    toast('Cargado: ' + state.name);
  } catch (e) {
    toast(e.message, true);
  }
}

async function deleteDesign(id, event) {
  if (event) event.stopPropagation();
  if (!id) return;
  const design = state.designs.find(d => d.id === id);
  if (!confirm('Eliminar "' + (design ? design.name : id) + '" del garaje?')) return;
  try {
    const data = await apiFetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id })
    });
    state.designs = Array.isArray(data.vehicles) ? data.vehicles : [];
    if (localStorage.getItem('hikland_active_vehicle') === id) localStorage.removeItem('hikland_active_vehicle');
    if (state.id === id) {
      state.id = '';
      state.name = '';
      state.params = defaultNewParams();
      state.dirty = false;
      updateUI();
      rebuild(true);
      updateUrl();
    }
    renderGarage();
    toast('Vehículo eliminado.');
  } catch (e) {
    toast(e.message, true);
  }
}

function newDesign(skipConfirm = false) {
  if (!skipConfirm && state.dirty && !confirm('Descartar los cambios sin guardar?')) return;
  state.id = '';
  state.name = '';
  state.params = defaultNewParams();
  state.dirty = false;
  updateUI();
  rebuild(true);
  renderGarage();
  updateUrl();
  toast('Nuevo diseño listo.');
}

function updateUrl() {
  const url = new URL(location.href);
  if (state.id) url.searchParams.set('vehicle', state.id);
  else url.searchParams.delete('vehicle');
  history.replaceState(null, '', url);
}

async function repairCurrent() {
  if (!state.params) return;
  state.params.condition = 1;
  if (state.vehicle && state.vehicle.userData && state.vehicle.userData.paintMaterials) {
    state.vehicle.userData.paintMaterials.primary.emissive = new THREE.Color(0x66e8ff);
    state.vehicle.userData.paintMaterials.primary.emissiveIntensity = 0.35;
    setTimeout(() => {
      if (!state.vehicle || !state.vehicle.userData || !state.vehicle.userData.paintMaterials) return;
      state.vehicle.userData.paintMaterials.primary.emissive.setHex(0x000000);
      state.vehicle.userData.paintMaterials.primary.emissiveIntensity = 0;
    }, 360);
  }
  markDirty();
  toast('Vehículo restaurado al 100%.');
  if (state.id) await saveDesign();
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
      const min = Number(input.min);
      const max = Number(input.max);
      state.params[key] = clampNum(input.value, min, max, state.params[key]);
      const out = $(key + '-out');
      out.textContent = state.params[key].toFixed(key.includes('wheel') ? 2 : 1) + ' m';
      scheduleRebuild();
      markDirty();
    });
  }

  $('paint-primary').addEventListener('input', event => setPaintColor('primary', event.target.value));
  $('paint-secondary').addEventListener('input', event => setPaintColor('secondary', event.target.value));
  $('turbo-toggle').addEventListener('change', event => {
    if (!state.params) return;
    state.params.turbo = event.target.checked;
    rebuild(false);
    markDirty();
  });

  $('save-btn').addEventListener('click', () => saveDesign());
  $('new-btn').addEventListener('click', () => newDesign(false));
  $('refresh-btn').addEventListener('click', () => refreshGarage(false));
  $('delete-current').addEventListener('click', () => deleteDesign(state.id));
  $('repair-current').addEventListener('click', repairCurrent);

  $('test-btn').addEventListener('click', async () => {
    const preview = window.open('', '_blank');
    const id = await saveDesign();
    if (!id) {
      if (preview) preview.close();
      return;
    }
    localStorage.setItem('hikland_active_vehicle', id);
    const url = '../player/sandbox.html?vehicle=' + encodeURIComponent(id);
    if (preview) preview.location.href = url;
    else location.href = url;
  });

  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      saveDesign();
    }
  });
}

async function init() {
  buildChips();
  buildSwatches('primary-swatches', 'primary');
  buildSwatches('secondary-swatches', 'secondary');
  bindEvents();

  await loadPresets();
  state.params = defaultNewParams();
  state.name = '';
  updateUI();

  initViewer();
  rebuild(true);

  await refreshGarage(true);

  const requested = new URLSearchParams(location.search).get('vehicle');
  if (requested) await loadDesign(requested);
}

init();
