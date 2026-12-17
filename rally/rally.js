import { RallyGame } from './engine/rallyGame.js?v=20261217gauges';
import { createRallyTouchControls } from './engine/rallyTouch.js?v=20261215touch';
import {
  listGarageDesigns,
  loadGarageDesign,
  listOfficialVehicles,
  VEHICLE_TYPE_LABELS
} from '../player/engine/garageStore.js?v=20261224mv2';

const $ = id => document.getElementById(id);
const BEST_PREFIX = 'hikland_rally_best_';
const TYPE_LABELS = {
  ...VEHICLE_TYPE_LABELS,
  nimfuzz: 'Avioneta'
};

const state = {
  tracks: [],
  configs: new Map(),
  presets: [],
  garage: [],
  garageCache: new Map(),
  rallyConfig: null,
  classes: {},
  npcNames: [],
  npcColors: [],
  grid: { rowSpacing: 6, columnOffset: 3.4 },
  selected: null,
  playerCount: 1,
  padIndices: [],
  classId: '150',
  npcCount: 0,
  vehicleValues: ['', ''],
  game: null,
  starting: false
};

function formatTime(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  const cents = Math.floor((total % 1) * 100);
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '.' + String(cents).padStart(2, '0');
}

let celebrationTimer = null;
let touchControls = null;

function showCelebration(data = {}) {
  const root = $('rally-celebration');
  if (!root) return;
  const name = $('rally-celebration-name');
  const meta = $('rally-celebration-meta');
  const confetti = $('rally-confetti');
  if (name) name.textContent = data.name || 'Ganador';
  if (meta) {
    const bits = [];
    if (data.trackName) bits.push(data.trackName);
    if (data.classId) bits.push(data.classId + 'cc');
    if (data.time !== undefined) bits.push(formatTime(data.time));
    if (data.isNpc) bits.push('NPC');
    meta.textContent = bits.join(' · ');
  }
  if (confetti) {
    confetti.innerHTML = '';
    const colors = ['#ffd166', '#5ee7ff', '#ff73c8', '#7dffae', '#ff8a4c', '#e9f4ff'];
    for (let i = 0; i < 46; i++) {
      const piece = document.createElement('span');
      piece.style.left = (Math.random() * 100) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = (1.8 + Math.random() * 1.8) + 's';
      piece.style.animationDelay = (Math.random() * 0.8) + 's';
      piece.style.setProperty('--drift', ((Math.random() - 0.5) * 180) + 'px');
      piece.style.transform = 'rotate(' + (Math.random() * 180) + 'deg)';
      confetti.appendChild(piece);
    }
  }
  root.classList.remove('hidden', 'show');
  void root.offsetWidth;
  root.classList.add('show');
  clearTimeout(celebrationTimer);
  celebrationTimer = setTimeout(() => {
    root.classList.add('hidden');
    root.classList.remove('show');
  }, data.transient ? 2600 : 3600);
}

function hideCelebration() {
  clearTimeout(celebrationTimer);
  celebrationTimer = null;
  const root = $('rally-celebration');
  if (root) {
    root.classList.add('hidden');
    root.classList.remove('show');
  }
}

function bestKey(trackId, classId = state.classId) {
  return BEST_PREFIX + trackId + '_' + classId;
}

function bestFor(trackId, classId = state.classId) {
  try {
    const value = Number(localStorage.getItem(bestKey(trackId, classId))) || 0;
    return value > 0 ? value : 0;
  } catch (error) {
    return 0;
  }
}

function presetById(id) {
  return state.presets.find(p => p.id === id) || state.presets.find(p => p.bodyStyle === id) || null;
}

function garageById(id) {
  return state.garage.find(v => v.id === id) || null;
}

function typeLabel(id) {
  return TYPE_LABELS[id] || id || 'Vehículo';
}

async function loadData() {
  const results = await Promise.allSettled([
    fetch('./content/tracks/index.json', { cache: 'no-store' }).then(res => {
      if (!res.ok) throw new Error('Índice de pistas');
      return res.json();
    }),
    listOfficialVehicles('..'),
    listGarageDesigns('..'),
    fetch('./content/rally-config.json', { cache: 'no-store' }).then(res => res.ok ? res.json() : null)
  ]);
  if (results[0].status !== 'fulfilled') throw new Error('No se pudo cargar el índice de pistas');
  const villaUnlocked = localStorage.getItem('hikland_rally_villa_unlocked') === '1';
  state.tracks = (Array.isArray(results[0].value) ? results[0].value : [])
    .filter(item => !item.locked || villaUnlocked);
  state.presets = results[1].status === 'fulfilled' && Array.isArray(results[1].value) ? results[1].value : [];
  state.garage = results[2].status === 'fulfilled' && Array.isArray(results[2].value.vehicles) ? results[2].value.vehicles : [];
  state.rallyConfig = results[3].status === 'fulfilled' ? results[3].value : null;
  state.classes = state.rallyConfig && state.rallyConfig.classes
    ? state.rallyConfig.classes
    : {
      50: { label: '50cc', maxSpeed: 24, accel: 10, brake: 18, turn: 1.55 },
      100: { label: '100cc', maxSpeed: 33, accel: 16, brake: 24, turn: 1.75 },
      150: { label: '150cc', maxSpeed: 44, accel: 22, brake: 30, turn: 1.95 }
    };
  if (!state.classes[state.classId]) state.classId = Object.keys(state.classes)[0] || '150';
  state.npcNames = state.rallyConfig?.npcNames || ['Rally Bot 1', 'Rally Bot 2', 'Rally Bot 3', 'Rally Bot 4', 'Rally Bot 5'];
  state.npcColors = state.rallyConfig?.npcColors || ['#ef476f', '#ffd166', '#06d6a0', '#a78bfa', '#f97316'];
  state.grid = state.rallyConfig?.grid || state.grid;
  await Promise.all(state.tracks.map(async item => {
    const res = await fetch('./content/tracks/' + item.file, { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar ' + item.name);
    state.configs.set(item.id, await res.json());
  }));
}

function renderCards() {
  const box = $('rally-cards');
  if (!box) return;
  box.innerHTML = '';
  for (const item of state.tracks) {
    const config = state.configs.get(item.id);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'rally-card';
    card.dataset.track = item.id;
    card.innerHTML = `
      <div class="rally-card-thumb ${item.theme}"></div>
      <div class="rally-card-body">
        <h3>${item.name}</h3>
        <p>${config.description || ''}</p>
        <div class="rally-card-meta">
          <span>${config.laps || 3} vueltas</span>
          <span>${config.checkpoints ? config.checkpoints.length : 0} checkpoints</span>
          <span>${config.shortcuts ? config.shortcuts.length : 0} atajos</span>
          <span>${config.jumps ? config.jumps.length : 0} saltos</span>
          <span>${config.width || 14} m de ancho</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => selectTrack(item.id));
    box.appendChild(card);
  }
}

function renderVehicleOptions(slot, preferred) {
  const select = $('rally-p' + (slot + 1) + '-car');
  if (!select) return;
  const current = preferred || state.vehicleValues[slot] || select.value || '';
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
  const base = document.createElement('optgroup');
  base.label = 'Vehículos base';
  for (const preset of state.presets) {
    const option = document.createElement('option');
    option.value = 'preset:' + preset.id;
    option.textContent = preset.name + ' · ' + typeLabel(preset.bodyStyle || preset.id);
    base.appendChild(option);
  }
  if (!state.presets.length) {
    for (const id of ['sports', 'sedan', 'pickup', 'moto', 'truck', 'avioneta']) {
      const option = document.createElement('option');
      option.value = 'preset:' + id;
      option.textContent = typeLabel(id);
      base.appendChild(option);
    }
  }
  select.appendChild(base);
  if (current) {
    select.value = current;
  } else {
    const garageItem = state.garage[slot];
    if (garageItem) {
      select.value = 'garage:' + garageItem.id;
    } else if (state.presets.length) {
      const preferredPreset = slot === 1
        ? state.presets.find(p => p.id === 'pickup') || state.presets[0]
        : state.presets[0];
      select.value = 'preset:' + preferredPreset.id;
    }
  }
  state.vehicleValues[slot] = select.value;
  syncVehicle(slot);
}

function syncVehicle(slot) {
  const select = $('rally-p' + (slot + 1) + '-car');
  const info = $('rally-p' + (slot + 1) + '-carinfo');
  if (!select || !info) return;
  const value = select.value;
  if (value.startsWith('garage:')) {
    const item = garageById(value.slice(7));
    info.textContent = item ? item.name + ' · ' + typeLabel(item.bodyStyle) : 'Vehículo del garaje';
  } else if (value.startsWith('preset:')) {
    const preset = presetById(value.slice(7));
    info.textContent = preset ? preset.name + ' · ' + typeLabel(preset.bodyStyle || preset.id) : 'Vehículo base';
  } else {
    info.textContent = 'Elige un vehículo';
  }
  state.vehicleValues[slot] = value;
}

function updateBestLabel() {
  if (!state.selected || !state.classes[state.classId]) return;
  const best = bestFor(state.selected, state.classId);
  $('rally-selected-best').textContent = best
    ? 'Mejor ' + state.classes[state.classId].label + ': ' + formatTime(best)
    : 'Mejor ' + state.classes[state.classId].label + ': —';
}

function updateStartState() {
  const pads = state.padIndices.length;
  const ready = !!state.selected && !state.starting && (state.playerCount === 1 || pads >= 2);
  $('rally-start').disabled = !ready;
  $('rally-start').textContent = state.starting
    ? 'Preparando...'
    : state.playerCount === 2
      ? 'Correr 2 jugadores · ' + state.classId + 'cc'
      : 'Correr ' + state.classId + 'cc' + (state.npcCount ? ' · ' + state.npcCount + ' NPC' : '');
  const p2Wrap = $('rally-p2-vehicle');
  if (p2Wrap) p2Wrap.classList.toggle('hidden', state.playerCount !== 2);
  const status = $('rally-pad-status');
  if (status) {
    if (state.playerCount === 2) {
      status.textContent = pads >= 2 ? '2 mandos conectados' : 'Conecta 2 mandos para 2P';
    } else {
      status.textContent = pads ? '1 mando conectado · teclado disponible' : 'Teclado · mando opcional';
    }
  }
  updateBestLabel();
}

function selectTrack(id) {
  const item = state.tracks.find(t => t.id === id);
  if (!item) return;
  state.selected = id;
  document.querySelectorAll('.rally-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.track === id);
  });
  const config = state.configs.get(id);
  $('rally-selected-name').textContent = item.name;
  $('rally-selected-desc').textContent = config.description || '';
  updateStartState();
}

function setPlayerCount(count) {
  state.playerCount = count === 2 ? 2 : 1;
  document.querySelectorAll('#rally-mode button').forEach(button => {
    button.classList.toggle('active', Number(button.dataset.players) === state.playerCount);
  });
  updateStartState();
}

function pollPads() {
  let pads = [];
  try {
    pads = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean);
  } catch (error) {
    pads = [];
  }
  pads.sort((a, b) => a.index - b.index);
  state.padIndices = pads.map(pad => pad.index);
  updateStartState();
}

async function resolveVehicle(value) {
  if (value && value.startsWith('garage:')) {
    const id = value.slice(7);
    if (state.garageCache.has(id)) return state.garageCache.get(id);
    const design = await loadGarageDesign(id, '..');
    if (!design || !design.params) throw new Error('No se pudo cargar el vehículo del garaje');
    const resolved = {
      presetId: design.params?.bodyStyle || 'sedan',
      design,
      carName: design.name || id,
      color: design.params?.color || '#d8d8d8'
    };
    state.garageCache.set(id, resolved);
    return resolved;
  }
  const preset = presetById((value || '').replace('preset:', '')) || state.presets[0] || {
    id: 'sports', name: 'Deportivo', bodyStyle: 'sports', color: '#c62828'
  };
  return {
    presetId: preset.id,
    design: null,
    carName: preset.name,
    color: preset.color || '#c62828'
  };
}

function showMenu() {
  touchControls?.setGame(null);
  touchControls?.setVisible(false);
  if (state.game) {
    state.game.dispose();
    state.game = null;
    window.__hiklandRally = null;
  }
  state.starting = false;
  hideCelebration();
  $('rally-game').classList.add('hidden');
  $('rally-menu').classList.remove('hidden');
  $('rally-pause').classList.add('hidden');
  $('rally-finish').classList.add('hidden');
  updateStartState();
}

async function startRace() {
  if (!state.selected || state.starting) return;
  const config = state.configs.get(state.selected);
  if (!config) return;
  state.starting = true;
  updateStartState();
  try {
    const specs = [];
    for (let slot = 0; slot < state.playerCount; slot++) {
      const value = $('rally-p' + (slot + 1) + '-car').value || state.vehicleValues[slot];
      const vehicle = await resolveVehicle(value);
      specs.push({
        name: 'Jugador ' + (slot + 1),
        presetId: vehicle.presetId,
        design: vehicle.design,
        carName: vehicle.carName,
        color: vehicle.color || (slot === 0 ? '#c62828' : '#2f8fd8')
      });
    }
    if (state.game) {
      touchControls?.setGame(null);
      touchControls?.setVisible(false);
      state.game.dispose();
      state.game = null;
      window.__hiklandRally = null;
    }
    hideCelebration();
    $('rally-menu').classList.add('hidden');
    $('rally-game').classList.remove('hidden');
    $('rally-pause').classList.add('hidden');
    $('rally-finish').classList.add('hidden');
    $('rally-message').textContent = '';
    $('rally-message').classList.remove('show');
    const countdown = $('rally-countdown');
    countdown.textContent = '3';
    countdown.classList.remove('hidden');
    state.game = new RallyGame({
      canvas: $('rally-canvas'),
      trackConfig: config,
      presets: state.presets,
      playerCount: state.playerCount,
      padIndices: state.padIndices,
      playerSpecs: specs,
      classId: state.classId,
      classConfig: state.classes[state.classId],
      npcCount: state.npcCount,
      npcNames: state.npcNames,
      npcColors: state.npcColors,
      grid: state.grid,
      onPause: (paused) => {
        $('rally-pause').classList.toggle('hidden', !paused);
        touchControls?.setVisible(!paused && state.playerCount === 1);
      },
      onCelebrate: (data) => showCelebration(data),
      onFinish: () => {
        touchControls?.setVisible(false);
        updateBestLabel();
      }
    });
    window.__hiklandRally = state.game;
    touchControls?.setGame(state.game);
    touchControls?.setVisible(state.playerCount === 1);
  } catch (error) {
    touchControls?.setVisible(false);
    $('rally-game').classList.add('hidden');
    $('rally-menu').classList.remove('hidden');
    $('rally-pad-status').textContent = 'Error: ' + error.message;
    console.error(error);
  } finally {
    state.starting = false;
    updateStartState();
  }
}

function bind() {
  $('rally-start').addEventListener('click', startRace);
  document.querySelectorAll('#rally-mode button').forEach(button => {
    button.addEventListener('click', () => setPlayerCount(Number(button.dataset.players)));
  });
  $('rally-class').addEventListener('change', () => {
    state.classId = $('rally-class').value;
    updateStartState();
  });
  $('rally-npc').addEventListener('change', () => {
    state.npcCount = Number($('rally-npc').value) || 0;
    updateStartState();
  });
  for (const slot of [0, 1]) {
    const select = $('rally-p' + (slot + 1) + '-car');
    if (select) select.addEventListener('change', () => syncVehicle(slot));
  }
  $('rally-resume').addEventListener('click', () => {
    if (state.game) state.game.setPaused(false);
  });
  $('rally-pause-exit').addEventListener('click', showMenu);
  $('rally-finish-menu').addEventListener('click', showMenu);
  $('rally-restart').addEventListener('click', startRace);
}

async function init() {
  bind();
  touchControls = createRallyTouchControls({
    onItem: () => {
      if (!state.game || state.game.paused || state.game.finished) return;
      const player = state.game.players && state.game.players[0];
      if (player) state.game.useItem(player);
    },
    onPause: () => {
      if (state.game && !state.game.paused && !state.game.finished) state.game.setPaused(true);
    }
  });
  touchControls.setVisible(false);
  pollPads();
  setInterval(pollPads, 700);
  try {
    await loadData();
    renderCards();
    $('rally-cards').querySelector('.rally-loading')?.remove();
    renderVehicleOptions(0);
    renderVehicleOptions(1);
    updateStartState();
    // Deep-link del launcher o taller: rally/index.html?track=id&class=100&vehicle=garage:id
    const qp = new URLSearchParams(location.search);
    const qTrack = qp.get('track');
    const qClass = qp.get('class');
    const qVeh = qp.get('vehicle');
    if (qTrack && state.configs.has(qTrack)) {
      selectTrack(qTrack);
    } else if (state.tracks.length && !state.selected) {
      selectTrack(state.tracks[0].id);
    }
    if (qClass && state.classes[qClass]) {
      state.classId = qClass;
      $('rally-class').value = qClass;
      updateStartState();
    }
    if (qVeh) {
      let val = qVeh;
      if (!val.startsWith('garage:') && !val.startsWith('preset:')) {
        val = garageById(val) ? ('garage:' + val) : ('preset:' + val);
      }
      renderVehicleOptions(0, val);
    }
  } catch (error) {
    const box = $('rally-cards');
    if (box) box.innerHTML = '<p class="rally-loading">No se pudieron cargar las pistas: ' + error.message + '</p>';
    console.error(error);
  }
}

init();
