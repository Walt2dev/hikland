import { listAvatars, getActiveAvatarId } from './engine/avatars.js?v=20261205';
import { MultiplayerGame } from './engine/mpGame.js?v=20261218principado';
import { MultiplayerMap } from './engine/mpMap.js';
import { createTerrain } from './engine/terrain.js?v=20261218mesa';
import { openGraphicsPanel } from './engine/graphicsMenu.js?v=20261217applytop';
import { loadGraphics, saveGraphics } from './engine/graphics.js?v=20261216lowgfx';
import { openAudioPanel } from './engine/audioMenu.js';
import { loadAudio, saveAudio } from './engine/audioSettings.js';
import { applyVignette } from './engine/vignette.js';
import { createUiNav } from './engine/uiNav.js';

const uiNav = createUiNav();

const $ = id => document.getElementById(id);
const GARAGE_API = '../api/garage.php';
const TYPE_LABELS = {
  sports: 'Deportivo',
  sedan: 'Sedan',
  pickup: 'Pickup',
  bocho: 'Bocho',
  truck: 'Camion',
  tractor: 'Tractor',
  moto: 'Moto',
  avioneta: 'Avioneta',
  jetski: 'Moto Acuatica',
  nimfuzz: 'Avioneta'
};

const state = {
  avatars: [],
  garage: [],
  presets: [],
  garageCache: new Map(),
  mode: 'balloons',
  lives: 3,
  timeLimit: 180,
  orientation: 'horizontal',
  swapped: false,
  padSlots: [null, null],
  padIndices: [],
  game: null,
  starting: false,
  previewTerrain: null,
  mapOpen: false,
  mapWasPaused: false,
  mapPlayer: 0,
  mapInstance: null
};

function avatarById(id) {
  return state.avatars.find(a => a.id === id) || null;
}
function presetById(id) {
  return state.presets.find(p => p.id === id) || state.presets.find(p => p.bodyStyle === id) || null;
}
function garageById(id) {
  return state.garage.find(v => v.id === id) || null;
}
function typeLabel(id) {
  return TYPE_LABELS[id] || id || 'Vehiculo';
}
function setHint(text) {
  const el = $('mp-start-hint');
  if (el) el.textContent = text;
}
function escapeHtml(str) {
  return String(str == null ? '' : str).replace(/[&<>]/g, m => (m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;'));
}

async function loadData() {
  const results = await Promise.allSettled([
    listAvatars(),
    fetch(GARAGE_API + '?action=list', { cache: 'no-store' }).then(r => r.json()),
    fetch('./content/vehicles.json', { cache: 'no-store' }).then(r => r.json())
  ]);
  state.avatars = results[0].status === 'fulfilled' ? results[0].value : [];
  state.garage = results[1].status === 'fulfilled' && Array.isArray(results[1].value.vehicles)
    ? results[1].value.vehicles : [];
  state.presets = results[2].status === 'fulfilled' && Array.isArray(results[2].value)
    ? results[2].value : [];

  const active = getActiveAvatarId();
  const p1Avatar = state.avatars.find(a => a.id === active) || state.avatars[0] || null;
  const p2Avatar = state.avatars.find(a => a.id !== (p1Avatar && p1Avatar.id)) || state.avatars[0] || null;

  renderAvatarOptions(0);
  renderAvatarOptions(1);
  renderCarOptions(0);
  renderCarOptions(1);
  $('mp-p1-avatar').value = p1Avatar ? p1Avatar.id : '';
  $('mp-p2-avatar').value = p2Avatar ? p2Avatar.id : '';
  $('mp-p1-car').value = state.garage[0] ? 'garage:' + state.garage[0].id : 'preset:sports';
  $('mp-p2-car').value = state.garage[1] ? 'garage:' + state.garage[1].id : 'preset:pickup';
  if (!$('mp-p1-car').value) $('mp-p1-car').value = 'preset:sports';
  if (!$('mp-p2-car').value) $('mp-p2-car').value = 'preset:pickup';
  syncAvatar(0);
  syncAvatar(1);
  syncCar(0);
  syncCar(1);
}

function renderAvatarOptions(slot) {
  const select = $('mp-p' + (slot + 1) + '-avatar');
  const current = select.value;
  select.innerHTML = '';
  const base = document.createElement('option');
  base.value = '';
  base.textContent = 'Skin base';
  select.appendChild(base);
  for (const avatar of state.avatars) {
    const option = document.createElement('option');
    option.value = avatar.id;
    option.textContent = avatar.name || avatar.id;
    select.appendChild(option);
  }
  if (current) select.value = current;
  if (!select.value && state.avatars.length) select.value = state.avatars[Math.min(slot, state.avatars.length - 1)].id;
}

function renderCarOptions(slot) {
  const select = $('mp-p' + (slot + 1) + '-car');
  const current = select.value;
  select.innerHTML = '';
  if (state.garage.length) {
    const group = document.createElement('optgroup');
    group.label = 'Mi garaje';
    for (const item of state.garage) {
      const option = document.createElement('option');
      option.value = 'garage:' + item.id;
      option.textContent = item.name + ' · ' + typeLabel(item.bodyStyle);
      group.appendChild(option);
    }
    select.appendChild(group);
  }
  const baseGroup = document.createElement('optgroup');
  baseGroup.label = 'Vehiculos base';
  for (const preset of state.presets) {
    const option = document.createElement('option');
    option.value = 'preset:' + preset.id;
    option.textContent = preset.name + ' · ' + typeLabel(preset.bodyStyle || preset.id);
    baseGroup.appendChild(option);
  }
  if (!state.presets.length) {
    for (const id of ['sports', 'sedan', 'pickup', 'moto', 'truck']) {
      const option = document.createElement('option');
      option.value = 'preset:' + id;
      option.textContent = typeLabel(id);
      baseGroup.appendChild(option);
    }
  }
  select.appendChild(baseGroup);
  if (current) select.value = current;
  if (!select.value) select.value = state.presets[0] ? 'preset:' + state.presets[0].id : '';
}

function syncAvatar(slot) {
  const select = $('mp-p' + (slot + 1) + '-avatar');
  const img = $('mp-p' + (slot + 1) + '-avatar-img');
  const hint = $('mp-p' + (slot + 1) + '-avatar-hint');
  const avatar = avatarById(select.value);
  if (avatar) {
    img.src = avatar.url;
    img.classList.remove('hidden');
    hint.textContent = avatar.name || avatar.id;
  } else {
    img.removeAttribute('src');
    img.classList.add('hidden');
    hint.textContent = 'Skin base del juego';
  }
}

function syncCar(slot) {
  const select = $('mp-p' + (slot + 1) + '-car');
  const info = $('mp-p' + (slot + 1) + '-carinfo');
  const swatch = $('mp-p' + (slot + 1) + '-swatch');
  const value = select.value || '';
  let name = 'Vehiculo';
  let type = 'sedan';
  let color = '#66d9ff';
  let turbo = false;
  if (value.startsWith('garage:')) {
    const item = garageById(value.slice(7));
    if (item) {
      name = item.name;
      type = item.bodyStyle || 'sedan';
      color = item.color || color;
      turbo = !!item.turbo;
    }
  } else if (value.startsWith('preset:')) {
    const preset = presetById(value.slice(7));
    if (preset) {
      name = preset.name;
      type = preset.bodyStyle || preset.id;
      color = preset.color || color;
      turbo = !!preset.turbo;
    }
  }
  if (info) {
    const label = typeLabel(type);
    const typePart = label && label.toLowerCase() !== String(name).toLowerCase() ? ' · ' + label : '';
    info.textContent = name + typePart + (turbo ? ' · Turbo' : '');
  }
  if (swatch) {
    swatch.style.background = color;
    swatch.style.boxShadow = '0 0 12px ' + color + '66';
  }
}

function readPlayer(slot) {
  const num = slot + 1;
  const avatar = avatarById($('mp-p' + num + '-avatar').value);
  return {
    name: ($('mp-p' + num + '-name').value || '').trim() || ('Jugador ' + num),
    avatar,
    carValue: $('mp-p' + num + '-car').value
  };
}

async function resolveCar(value) {
  if (value.startsWith('preset:')) {
    const id = value.slice(7);
    const preset = presetById(id);
    return { carId: preset ? preset.id : id, carName: preset ? preset.name : typeLabel(id), design: null };
  }
  if (value.startsWith('garage:')) {
    const id = value.slice(7);
    if (state.garageCache.has(id)) return state.garageCache.get(id);
    const res = await fetch(GARAGE_API + '?action=load&id=' + encodeURIComponent(id), { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || !data.ok || !data.design) throw new Error(data.error || 'No se pudo cargar el coche del garaje');
    const design = data.design;
    const resolved = {
      carId: design.params?.bodyStyle || 'sedan',
      carName: design.name || id,
      design
    };
    state.garageCache.set(id, resolved);
    return resolved;
  }
  throw new Error('Coche no seleccionado');
}

function setModeUi() {
  const selected = $('mp-mode').value;
  const balloons = selected === 'balloons';
  const time = selected === 'time';
  state.mode = balloons ? 'balloons' : (time ? 'time' : 'lives');
  $('mp-lives-wrap').classList.toggle('hidden', time || balloons);
  $('mp-time-wrap').classList.toggle('hidden', !time);
}

function setOrientation(value) {
  state.orientation = value === 'vertical' ? 'vertical' : 'horizontal';
  document.querySelectorAll('#mp-orientation .mp-seg').forEach(button => {
    button.classList.toggle('active', button.dataset.value === state.orientation);
  });
  if (state.game) state.game.setOrientation(state.orientation);
}

function pollPads() {
  let pads = [];
  try {
    pads = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean);
  } catch (e) {
    pads = [];
  }
  pads.sort((a, b) => a.index - b.index);
  const ordered = state.swapped ? [pads[1], pads[0]] : [pads[0], pads[1]];
  state.padSlots = [ordered[0] || null, ordered[1] || null];
  state.padIndices = state.padSlots.filter(Boolean).map(pad => pad.index);
  for (let i = 0; i < 2; i++) {
    const slot = $('mp-pad-slot-' + (i + 1));
    const pad = state.padSlots[i];
    if (!slot) continue;
    slot.classList.toggle('connected', !!pad);
    const small = slot.querySelector('small');
    if (small) small.textContent = pad ? (pad.id || 'Mando conectado') : 'Pulsa un botón para detectarlo';
  }
  const ready = state.padIndices.length >= 2 && !state.starting;
  const start = $('mp-start');
  if (start) {
    start.disabled = !ready;
    start.textContent = ready ? 'Iniciar batalla' : 'Conecta los dos mandos';
  }
  if (!state.starting) {
    const modeHint = state.mode === 'balloons'
      ? ' Combate: revienta los 3 globos del rival.'
      : (state.mode === 'time' ? ' Contrarreloj: consigue la mayor puntuación.' : '');
    setHint(ready ? 'Listo. Stick izquierdo conduce; botón 1/2 sube o baja del coche; sprint activa turbo.' + modeHint : 'Conecta dos mandos por Bluetooth y pulsa un botón en cada uno.');
  }
}

async function buildSpec(slot) {
  const data = readPlayer(slot);
  const car = await resolveCar(data.carValue);
  return {
    name: data.name,
    avatar: data.avatar,
    carId: car.carId,
    carName: car.carName,
    design: car.design
  };
}

let mapRefreshTimer = null;

function refreshLobbyMap() {
  const canvas = $('mp-lobby-map');
  if (!canvas) return;
  const seed = ($('mp-seed').value || '').trim() || 'marcopolo';
  try {
    state.previewTerrain = createTerrain(seed);
    const map = new MultiplayerMap(canvas, state.previewTerrain);
    map.draw([]);
  } catch (error) {
    console.warn('No se pudo generar el mapa previo', error);
  }
}

function mpMapTerrain() {
  return state.game ? state.game.terrain : state.previewTerrain;
}
function mpMapFocus(slot) {
  const player = state.game && state.game.players[slot];
  if (!player) return { x: 0, z: 0 };
  return player.mode === 'drive' && player.car ? player.car : player.foot;
}
function updateMpMapTabs() {
  const p1 = $('mp-map-p1');
  const p2 = $('mp-map-p2');
  if (p1) p1.classList.toggle('active', state.mapPlayer === 0);
  if (p2) p2.classList.toggle('active', state.mapPlayer === 1);
  const hint = $('mp-map-hint');
  if (hint) hint.textContent = 'Jugador activo: P' + (state.mapPlayer + 1);
}
function renderMpMapDestinations() {
  const box = $('mp-map-dest-list');
  if (!box) return;
  const terrain = mpMapTerrain();
  const focus = mpMapFocus(state.mapPlayer);
  const player = state.game && state.game.players[state.mapPlayer];
  const waypoint = player && player.waypoint;
  const marks = ((terrain && terrain.landmarks) || [])
    .map(lm => ({ ...lm, dist: Math.hypot(lm.x - focus.x, lm.z - focus.z) }))
    .sort((a, b) => a.dist - b.dist);
  box.innerHTML = '';
  if (waypoint && !marks.some(lm => Math.hypot(lm.x - waypoint.x, lm.z - waypoint.z) < 3)) {
    marks.unshift({
      x: waypoint.x, z: waypoint.z, name: waypoint.name || 'Punto marcado',
      color: state.mapPlayer === 0 ? '#5ee7ff' : '#ff9a3c',
      dist: Math.hypot(waypoint.x - focus.x, waypoint.z - focus.z), custom: true
    });
  }
  for (const lm of marks) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mp-map-dest-btn' + (waypoint && Math.hypot(waypoint.x - lm.x, waypoint.z - lm.z) < 3 ? ' active' : '');
    btn.innerHTML = '<i class="md-dot" style="background:' + (lm.color || '#8fa2c4') + '"></i>'
      + (lm.wonder ? '<span class="md-star">★</span>' : '')
      + '<span class="md-name">' + escapeHtml(lm.name) + '</span>'
      + '<span class="md-dist">' + Math.round(lm.dist) + 'm</span>';
    btn.addEventListener('click', () => {
      setMpWaypoint(lm.x, lm.z, lm.name, true);
    });
    box.appendChild(btn);
  }
}
function setMpWaypoint(x, z, name, auto) {
  if (!state.game) {
    setHint('Inicia una partida para usar waypoints y piloto automático.');
    const hint = $('mp-map-hint');
    if (hint) hint.textContent = 'Inicia una partida para usar destinos';
    return;
  }
  state.game.setPlayerWaypoint(state.mapPlayer, x, z, name);
  if (auto) state.game.setPlayerAutopilot(state.mapPlayer, true);
  if (auto) {
    state.game.closeMap();
  } else {
    if (state.mapInstance && state.game) state.mapInstance.draw(state.game.players);
    renderMpMapDestinations();
  }
}
function mpMinimapToWorld(canvas, eventX, eventY, center, range = 150) {
  const rect = canvas.getBoundingClientRect();
  const px = ((eventX - rect.left) / Math.max(1, rect.width)) * canvas.width;
  const py = ((eventY - rect.top) / Math.max(1, rect.height)) * canvas.height;
  return {
    x: center.x + ((px - canvas.width / 2) / canvas.width) * range * 2,
    z: center.z + ((py - canvas.height / 2) / canvas.height) * range * 2
  };
}
function bindMpMinimap(canvasId, slot) {
  const canvas = $(canvasId);
  if (!canvas) return;
  canvas.addEventListener('contextmenu', e => {
    if (!state.game) return;
    e.preventDefault();
    const player = state.game.players[slot];
    if (!player) return;
    const center = player.mode === 'drive' && player.car ? player.car : player.foot;
    const p = mpMinimapToWorld(canvas, e.clientX, e.clientY, center);
    state.game.setPlayerWaypoint(slot, p.x, p.z, 'Punto marcado');
    state.mapPlayer = slot;
    if (state.game.mapOpen) {
      state.mapInstance && state.mapInstance.draw(state.game.players);
      renderMpMapDestinations();
      updateMpMapTabs();
    }
    setHint('P' + (slot + 1) + ': destino marcado. View/M para piloto automático.');
    if (state.game && typeof state.game.showMessage === 'function') {
      state.game.showMessage('P' + (slot + 1) + ': destino marcado');
    }
  });
  canvas.addEventListener('click', () => {
    if (!state.game) return;
    state.mapPlayer = slot;
    state.game.openMap();
  });
}

function showFullMap() {
  let terrain = mpMapTerrain();
  if (!terrain) {
    refreshLobbyMap();
    terrain = state.previewTerrain;
  }
  if (!terrain) return;
  const canvas = $('mp-full-map-canvas');
  if (!canvas) return;
  const map = new MultiplayerMap(canvas, terrain);
  map.draw(state.game ? state.game.players : []);
  state.mapInstance = map;
  renderMpMapDestinations();
  updateMpMapTabs();
  const title = $('mp-map-title');
  if (title) title.textContent = (terrain.seedText || ($('mp-seed').value || 'marcopolo')) + ' · Mapa completo';
  state.mapOpen = true;
  $('mp-full-map').classList.remove('hidden');
  if (uiNav) uiNav.open($('mp-full-map'), { onBack: hideFullMap, hint: '<b>B</b> CERRAR MAPA' });
}

function hideFullMap() {
  state.mapOpen = false;
  state.mapInstance = null;
  const modal = $('mp-full-map');
  if (modal) modal.classList.add('hidden');
  if (uiNav) uiNav.close($('mp-full-map'));
}

function requestMap() {
  if (state.mapOpen) {
    if (state.game && state.game.mapOpen) state.game.closeMap();
    else hideFullMap();
    return;
  }
  if (state.game) state.game.openMap();
  else showFullMap();
}

async function startGame() {
  if (state.starting || state.padIndices.length < 2) return;
  state.starting = true;
  $('mp-start').disabled = true;
  $('mp-start').textContent = 'Preparando...';
  setHint('Cargando ciudad, skins y vehículos...');
  try {
    const specs = [await buildSpec(0), await buildSpec(1)];
    const game = new MultiplayerGame({
      container: $('mp-game'),
      seed: ($('mp-seed').value || '').trim() || 'marcopolo',
      orientation: state.orientation,
      mode: state.mode,
      timeLimit: Number($('mp-time').value) || 180,
      lives: state.mode === 'balloons' ? 3 : (Number($('mp-lives').value) || 3),
      presets: state.presets,
      players: specs,
      padIndices: state.padIndices,
      cyprex: new URLSearchParams(location.search).get('cyprex') === '1' || localStorage.getItem('hikland_sandbox_cyprex') === '1',
      uiNav,
      onPause: (paused, reason) => {
        state.paused = paused;
        $('mp-pause').classList.toggle('hidden', !paused);
        $('mp-pause-reason').textContent = reason || 'Partida en pausa.';
        if (paused && uiNav) {
          uiNav.open($('mp-pause'), {
            onBack: () => {
              if (state.game) state.game.setPaused(false);
              $('mp-pause').classList.add('hidden');
              uiNav.close($('mp-pause'));
            },
            onStart: () => {},
            hint: '<b>A</b> ELEGIR · <b>B</b> REANUDAR · <b>START</b> REANUDAR'
          });
        } else if (!paused && uiNav) {
          uiNav.close($('mp-pause'));
        }
      },
      onResult: (result) => showResult(result),
      onMap: (open) => {
        if (open) showFullMap();
        else hideFullMap();
      },
      onReady: () => {
        $('mp-loading').classList.add('hidden');
      }
    });
    state.game = game;
    window.__hiklandMP = game;
    hideFullMap();
    $('mp-menu').classList.add('hidden');
    $('mp-game').classList.remove('hidden');
    $('mp-loading').classList.remove('hidden');
    $('mp-result').classList.add('hidden');
    $('mp-pause').classList.add('hidden');
    state.starting = false;
    await game.init();
    applyVignette((game.graphicsSettings && game.graphicsSettings.vignette) || 0);
  } catch (error) {
    state.starting = false;
    $('mp-game').classList.add('hidden');
    $('mp-menu').classList.remove('hidden');
    $('mp-loading').classList.add('hidden');
    setHint('No se pudo iniciar: ' + error.message);
    openLobbyNav();
    console.error(error);
    if (state.game) {
      state.game.dispose();
      state.game = null;
      window.__hiklandMP = null;
    }
  }
}

function showResult(result) {
  hideFullMap();
  $('mp-pause').classList.add('hidden');
  if (uiNav) uiNav.close($('mp-pause'));
  $('mp-result').classList.remove('hidden');
  if (uiNav) uiNav.open($('mp-result'), { onBack: () => {}, hint: '<b>A</b> ELEGIR' });
  const title = $('mp-result-title');
  const sub = $('mp-result-sub');
  if (title) title.textContent = result.winnerSlot === null ? 'Empate' : '¡Gana ' + (result.winnerName || 'Jugador') + '!';
  if (sub) {
    sub.textContent = result.mode === 'time'
      ? 'Se acabó el tiempo.'
      : (result.mode === 'balloons' ? 'Último jugador con globos.' : 'Último coche en pie.');
  }
  const box = $('mp-result-stats');
  if (box) {
    box.innerHTML = '';
    for (const p of result.players) {
      const row = document.createElement('div');
      row.className = 'mp-result-row';
      const name = document.createElement('span');
      name.textContent = (p.slot === 0 ? 'P1 · ' : 'P2 · ') + p.name;
      const stats = document.createElement('span');
      stats.innerHTML = 'PTS <b>' + p.score + '</b> · D <b>' + (p.draccoins || 0) + '</b> · KOs <b>' + p.kos + '</b> · Daño <b>' + Math.round(p.damage) + '</b> · Orbes <b>' + (p.orbs || 0) + '</b>'
        + (result.mode === 'balloons' ? ' · Globos <b>' + (p.lives || 0) + '</b>' : '');
      row.append(name, stats);
      box.appendChild(row);
    }
  }
}

function openLobbyNav() {
  if (uiNav && !$('mp-menu').classList.contains('hidden')) {
    uiNav.open($('mp-menu'), { onBack: () => {}, hint: '<b>A</b> ELEGIR · <b>LB/RB</b> MAPA' });
  }
}

function openMenu() {
  if (state.game) {
    state.game.dispose();
    state.game = null;
    window.__hiklandMP = null;
  }
  hideFullMap();
  $('mp-game').classList.add('hidden');
  $('mp-menu').classList.remove('hidden');
  $('mp-result').classList.add('hidden');
  $('mp-pause').classList.add('hidden');
  $('mp-loading').classList.add('hidden');
  if (uiNav) uiNav.close($('mp-pause'));
  if (uiNav) uiNav.close($('mp-result'));
  applyVignette(0);
  pollPads();
  openLobbyNav();
}

function bind() {
  $('mp-mode').addEventListener('change', setModeUi);
  document.querySelectorAll('#mp-orientation .mp-seg').forEach(button => {
    button.addEventListener('click', () => setOrientation(button.dataset.value));
  });
  $('mp-swap-pads').addEventListener('click', () => {
    state.swapped = !state.swapped;
    pollPads();
  });
  for (const slot of [0, 1]) {
    const num = slot + 1;
    $('mp-p' + num + '-avatar').addEventListener('change', () => syncAvatar(slot));
    $('mp-p' + num + '-car').addEventListener('change', () => syncCar(slot));
  }
  $('mp-graphics').addEventListener('click', () => {
    openGraphicsPanel({
      getSettings: () => loadGraphics(),
      onApply: (settings) => {
        saveGraphics(settings);
        if (state.game) applyVignette(settings.vignette);
        setHint('Gráficos guardados. Se aplicarán al iniciar la partida.');
      }
    });
  });
  $('mp-audio').addEventListener('click', () => {
    openAudioPanel({
      getSettings: () => loadAudio(),
      onApply: (settings) => {
        saveAudio(settings);
        if (state.game) state.game.applyAudioSettings(settings);
        setHint('Audio guardado.');
      }
    });
  });
  $('mp-start').addEventListener('click', startGame);
  $('mp-resume').addEventListener('click', () => {
    if (state.game) state.game.setPaused(false);
    $('mp-pause').classList.add('hidden');
  });
  $('mp-pause-map').addEventListener('click', requestMap);
  const mpRestart = $('mp-pause-restart');
  if (mpRestart) mpRestart.addEventListener('click', () => {
    if (window.confirm('¿Reiniciar la partida?')) location.reload();
  });
  $('mp-lobby-map-open').addEventListener('click', showFullMap);
  $('mp-full-map-close').addEventListener('click', () => {
    if (state.game && state.game.mapOpen) state.game.closeMap();
    else hideFullMap();
  });
  $('mp-map-p1').addEventListener('click', () => { state.mapPlayer = 0; updateMpMapTabs(); renderMpMapDestinations(); });
  $('mp-map-p2').addEventListener('click', () => { state.mapPlayer = 1; updateMpMapTabs(); renderMpMapDestinations(); });
  $('mp-map-auto').addEventListener('click', () => {
    if (!state.game) {
      setHint('Inicia una partida para usar el piloto automático.');
      const hint = $('mp-map-hint');
      if (hint) hint.textContent = 'Inicia una partida para usar el piloto';
      return;
    }
    state.game.setPlayerAutopilot(state.mapPlayer, true);
    state.game.closeMap();
  });
  $('mp-map-stop').addEventListener('click', () => {
    if (!state.game) return;
    state.game.setPlayerAutopilot(state.mapPlayer, false);
    if (state.mapInstance) state.mapInstance.draw(state.game.players);
    renderMpMapDestinations();
  });
  $('mp-map-clear').addEventListener('click', () => {
    if (!state.game) return;
    state.game.clearPlayerWaypoint(state.mapPlayer);
    if (state.mapInstance) state.mapInstance.draw(state.game.players);
    renderMpMapDestinations();
  });
  $('mp-full-map-canvas').addEventListener('click', e => {
    if (!state.game || !state.mapInstance) return;
    const canvas = $('mp-full-map-canvas');
    const p = state.mapInstance.clientToWorld(e.clientX, e.clientY, canvas.getBoundingClientRect());
    if (!p) return;
    let best = null;
    let bestD = 22;
    for (const lm of (state.game.terrain.landmarks || [])) {
      const pt = state.mapInstance.worldToCanvas(lm.x, lm.z);
      if (!pt) continue;
      const d = Math.hypot(pt.x - p.px, pt.y - p.py);
      if (d < bestD) { bestD = d; best = lm; }
    }
    if (best) {
      setMpWaypoint(best.x, best.z, best.name, true);
    } else {
      state.game.setPlayerWaypoint(state.mapPlayer, p.x, p.z, 'Punto marcado');
      state.mapInstance.draw(state.game.players);
      renderMpMapDestinations();
      setHint('P' + (state.mapPlayer + 1) + ': destino marcado. Pulsa Auto para ir.');
    }
  });
  bindMpMinimap('mp-p1-minimap', 0);
  bindMpMinimap('mp-p2-minimap', 1);
  $('mp-seed').addEventListener('input', () => {
    clearTimeout(mapRefreshTimer);
    mapRefreshTimer = setTimeout(refreshLobbyMap, 260);
  });
  window.addEventListener('keydown', (event) => {
    if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (state.mapOpen && (event.code === 'Escape' || event.code === 'KeyM')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (state.game && state.game.mapOpen) state.game.closeMap();
      else hideFullMap();
      return;
    }
    if (event.code === 'KeyC' && !state.starting && state.game) {
      event.preventDefault();
      state.game.playSharedTape();
      return;
    }
    if (event.code === 'KeyM' && !state.starting) {
      event.preventDefault();
      if (state.game) state.game.openMap();
      else showFullMap();
    }
  }, true);
  $('mp-pause-menu').addEventListener('click', openMenu);
  $('mp-result-menu').addEventListener('click', openMenu);
  $('mp-rematch').addEventListener('click', () => {
    if (state.game) {
      state.game.dispose();
      state.game = null;
      window.__hiklandMP = null;
    }
    $('mp-result').classList.add('hidden');
    $('mp-game').classList.add('hidden');
    $('mp-menu').classList.remove('hidden');
    pollPads();
    openLobbyNav();
    if (state.padIndices.length >= 2 && !state.starting) startGame();
  });
}

async function init() {
  // Deep-link del launcher: multiplayer.html?seed=torre-roja
  const qp = new URLSearchParams(location.search);
  const qSeed = (qp.get('seed') || '').trim();
  if (qSeed) $('mp-seed').value = qSeed;
  const qMode = qp.get('mode');
  if (qMode === 'balloons' || qMode === 'lives' || qMode === 'time') $('mp-mode').value = qMode;
  setModeUi();
  bind();
  await loadData();
  refreshLobbyMap();
  pollPads();
  setInterval(pollPads, 600);
  openLobbyNav();
}

init();
