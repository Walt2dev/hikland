// launcher.js - HIKLAND Neural Game Launcher (v3 · pestañas + navegación con mando)
import * as THREE from 'three';
import { createVehicle } from './player/engine/vehicleFactory.js?v=20261225fleet60';
import {
  listOfficialVehicles,
  listGarageDesigns,
  loadGarageDesign,
  setActiveGarageVehicle,
  VEHICLE_TYPE_LABELS
} from './player/engine/garageStore.js?v=20261225fleet60';
import { RallyTrack, themeFor } from './rally/engine/rallyTrack.js';
import { loadGlbGroup, loadCharacterManifest } from './player/engine/characters.js';
import { createTerrain } from './player/engine/terrain.js';
import {
  listAvatars, saveAvatar, renameAvatar, deleteAvatar,
  setActiveAvatarId, downloadSkinTemplate
} from './player/engine/avatars.js?v=20261205';
import { createGamepadManager } from './player/engine/gamepad.js';
import { loadProfile } from './player/engine/economy.js';
import { mountModesOverworld } from './portada/smb3-modes-map.js?v=20261231smb3';
import {
  getAccountUser,
  initAccountUI,
  localBalance,
  startAccountRuntime,
} from './player/engine/account.js';
import { loadGraphics, PROFILE_LABELS, profileOf } from './player/engine/graphics.js?v=20261216lowgfx';
import { loadAutoSave } from './player/engine/saveGame.js';
import { loadAdventureSave, adventureSlideUrl } from './player/engine/adventure.js?v=20261221anillo';
import { OUTFITS, createOutfitAvatar } from './player/engine/outfits.js';

const LS_STATE = 'hikland_launcher_v1';
const LS_SEEN_TRACKS = 'hikland_launcher_seen_tracks';
const BEST_PREFIX = 'hikland_rally_best_';

const LS = {
  get(key) {
    try { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null; } catch (e) { return null; }
  },
  set(key, val) {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, val); } catch (e) { /* noop */ }
  }
};

const THEME_GRAD = {
  volcano: 'linear-gradient(180deg,#1a0a07,#3a1c10 55%,#8a4020)',
  frost: 'linear-gradient(180deg,#8fc4de,#c7deeb 60%,#f2f9ff)',
  desert: 'linear-gradient(180deg,#6fa8d0,#d8c39b 65%,#ffdfa8)',
  cosmos: 'linear-gradient(180deg,#04050f,#1c1440 60%,#3a2470)',
  pradera: 'linear-gradient(180deg,#4a9ed8,#87c8e8 55%,#ffd9a0 80%,#6f9c5e)',
  bosque: 'linear-gradient(180deg,#0e2736,#1b3a2e 60%,#2f5334)'
};
const THEME_LABEL = {
  volcano: 'Roca volcánica', frost: 'Hielo y nieve', desert: 'Arena y dunas',
  cosmos: 'Vía suspendida', pradera: 'Pradera', bosque: 'Bosque'
};
const CLASS_LABELS = { 50: '50cc', 100: '100cc', 150: '150cc' };

// Secciones y páginas (pestañas superiores)
const SECTIONS = [
  { id: 'jugar', label: 'JUGAR', icon: 'play', pages: [
    ['inicio', 'Inicio'], ['modos', 'Nuevo Juego'], ['campana', 'Campaña'], ['mundos', 'Mundos'], ['sandbox', 'Sandbox'],
    ['multijugador', 'Multijugador'], ['rally', 'Rally'], ['clasicos', 'Clásicos']
  ] },
  { id: 'taller', label: 'TALLER', icon: 'garage', pages: [
    ['garaje', 'Garaje'], ['perfiles', 'Perfiles']
  ] },
  { id: 'sistema', label: 'SISTEMA', icon: 'system', pages: [
    ['logros', 'Logros'], ['estado', 'Estado y ayuda']
  ] }
];
const PAGE_SECTION = {};
SECTIONS.forEach(s => s.pages.forEach(([p]) => { PAGE_SECTION[p] = s.id; }));
const DEFAULT_PAGE = Object.fromEntries(SECTIONS.map(s => [s.id, s.pages[0][0]]));

// Estadísticas derivadas de los JSON reales de pista (sin datos inventados)
export function deriveTrackStats(config) {
  const route = Array.isArray(config.route) ? config.route : [];
  let length = 0;
  for (let i = 0; i < route.length; i++) {
    const a = route[i];
    const b = route[(i + 1) % route.length];
    length += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const shortcuts = (config.shortcuts || []).length;
  const jumps = (config.jumps || []).length;
  const score = (shortcuts >= 2 ? 1 : 0) + (jumps >= 1 ? 1 : 0) + ((shortcuts >= 3 || jumps >= 2) ? 1 : 0);
  const difficulty = Math.max(1, Math.min(4, 1 + score));
  return {
    lengthKm: +(length / 1000).toFixed(1),
    difficulty,
    difficultyLabel: ['', 'Fácil', 'Media', 'Difícil', 'Experta'][difficulty],
    terrain: THEME_LABEL[config.theme] || config.theme || 'Mixto',
    laps: config.laps || 3,
    width: config.width || 14,
    shortcuts,
    jumps,
    checkpoints: (config.checkpoints || []).length
  };
}

// ---------------------------------------------------------------------------
// Estado persistente
// ---------------------------------------------------------------------------

function defaultState() {
  return {
    section: 'jugar',
    page: 'inicio',
    rally: {
      trackId: 'volcano_rush',
      vehicleKey: 'preset:sports',
      classId: '150',
      driverType: 'character',
      driverId: 'king',
      innerTab: 'circuitos'
    },
    sandbox: {
      seed: LS.get('hikland_sandbox_last_seed') || 'marcopolo',
      biome: 'bosque',
      charId: 'custom',
      avatarId: LS.get('hikland_active_avatar') || '',
      vehicleId: '',
      worldId: '',
      mode: 'clasico'
    },
    mp: { seed: 'marcopolo', cyprex: false, mode: 'balloons' }
  };
}

function loadState() {
  try {
    const raw = JSON.parse(LS.get(LS_STATE) || 'null');
    const def = defaultState();
    return {
      ...def,
      ...(raw || {}),
      rally: { ...def.rally, ...((raw && raw.rally) || {}) },
      sandbox: { ...def.sandbox, ...((raw && raw.sandbox) || {}) },
      mp: { ...def.mp, ...((raw && raw.mp) || {}) }
    };
  } catch (e) {
    return defaultState();
  }
}

const state = loadState();
let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => LS.set(LS_STATE, JSON.stringify(state)), 150);
}

function sandboxLaunchUrl(extra = {}) {
  const p = new URLSearchParams();
  p.set('seed', extra.seed || state.sandbox.seed || 'marcopolo');
  const charId = extra.charId != null ? extra.charId : state.sandbox.charId;
  if (charId) p.set('char', charId);
  const avatarId = extra.avatarId != null ? extra.avatarId : state.sandbox.avatarId;
  if (avatarId) p.set('avatar', avatarId);
  const mode = extra.mode != null ? extra.mode : state.sandbox.mode;
  if (mode === 'cyprex') p.set('cyprex', '1');
  if (extra.vehicle) p.set('vehicle', extra.vehicle);
  if (extra.continue) p.set('continue', '1');
  p.set('autostart', '1');
  return 'player/sandbox.html?' + p.toString();
}

function seenList(key) {
  try { return new Set(JSON.parse(LS.get(key) || '[]')); } catch (e) { return new Set(); }
}
function markSeen(key, id) {
  const s = seenList(key);
  s.add(id);
  LS.set(key, JSON.stringify([...s]));
}

// ---------------------------------------------------------------------------
// Utilidades DOM
// ---------------------------------------------------------------------------

const $ = id => document.getElementById(id);
function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, m => (m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'));
}
function toast(msg, isError = false) {
  const t = $('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.toggle('error', isError);
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}
const fmtTime = s => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const c = Math.floor((s % 1) * 100);
  return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') + '.' + String(c).padStart(2, '0');
};

// ---------------------------------------------------------------------------
// Datos (con caché)
// ---------------------------------------------------------------------------

const Data = {
  cache: new Map(),
  async json(url) {
    if (this.cache.has(url)) return this.cache.get(url);
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    this.cache.set(url, data);
    return data;
  },
  async tracks() {
    const unlocked = localStorage.getItem('hikland_rally_villa_unlocked') === '1';
    const index = (await this.json('rally/content/tracks/index.json'))
      .filter(it => !it.locked || unlocked);
    const configs = await Promise.all(index.map(it => this.json('rally/content/tracks/' + it.file)));
    return configs;
  },
  presets() { return listOfficialVehicles('.'); },
  characters() { return loadCharacterManifest('./player/content/characters.json'); },
  garageList() { return listGarageDesigns('.').then(r => r.vehicles || []); },
  garageDesign(id) {
    return loadGarageDesign(id, '.').then(d => (d && d.params) || null);
  },
  worlds() { return this.json('worlds/index.json').then(d => (Array.isArray(d) ? d : (d.worlds || []))); },
  async quests() {
    try {
      const data = await this.json('api/quests.php?action=list');
      const list = data && Array.isArray(data.quests) ? data.quests : [];
      if (list.length) return list;
    } catch (e) { /* fallback estatico */ }
    try {
      const data = await this.json('quests/index.json?static=1');
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.quests)) return data.quests;
    } catch (e) { /* fallback integrado */ }
    return [{ id: 'aventura', name: 'Aventura: El Anillo Dormido', description: 'Doce astros y doce mitos con Miztli.', slides: 12 }];
  }
};

// ---------------------------------------------------------------------------
// Visor 3D único (perezoso y reutilizado)
// ---------------------------------------------------------------------------

const Preview3D = {
  renderer: null, scene: null, camera: null, canvas: null,
  mount: null, kind: null, key: null,
  track: null, vehicle: null, charGroup: null, terrainGeo: null,
  target: new THREE.Vector3(0, 1, 0),
  orbitR: 12, orbitH: 5, orbitSpeed: 0.16, t: 0,
  running: false, rafId: 0, lastNow: 0, staticMode: false,

  ensure() {
    if (this.renderer) return;
    this.canvas = document.createElement('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1200);
  },

  disposeGroup(obj) {
    if (!obj) return;
    obj.traverse(c => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        mats.forEach(m => m.dispose());
      }
    });
    if (this.scene) this.scene.remove(obj);
  },

  clearScene() {
    if (this.track) { try { this.track.dispose(); } catch (e) { /* noop */ } this.track = null; }
    if (this.vehicle) { this.disposeGroup(this.vehicle); this.vehicle = null; }
    if (this.charGroup) { this.disposeGroup(this.charGroup); this.charGroup = null; }
    if (this.terrainGeo) { this.terrainGeo.dispose(); this.terrainGeo = null; }
    if (this.scene) {
      for (const c of [...this.scene.children]) {
        if (c.isMesh || c.isGroup) this.disposeGroup(c);
        else this.scene.remove(c);
      }
      this.scene.background = null;
      this.scene.fog = null;
    }
  },

  lights(theme) {
    const hemi = new THREE.HemisphereLight(theme ? theme.ambient : 0xbcd8ff, theme ? (theme.hemiGround || 0x141824) : 0x141824, theme ? theme.ambientIntensity : 1.25);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(theme ? theme.sun : 0xfff1d6, theme ? theme.sunIntensity : 2.6);
    key.position.set(20, 26, 14);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const ext = 30;
    key.shadow.camera.left = -ext; key.shadow.camera.right = ext;
    key.shadow.camera.top = ext; key.shadow.camera.bottom = -ext;
    key.shadow.camera.near = 1; key.shadow.camera.far = 120;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x66d9ff, 0.9);
    rim.position.set(-18, 10, -12);
    this.scene.add(rim);
  },

  buildRally(payload) {
    const { track, vehicleParams, driver } = payload;
    const theme = themeFor(track.theme);
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog, 90, 420);
    this.lights(theme);
    this.track = new RallyTrack(this.scene, track);
    const pose = this.track.startPose();
    this.vehicle = createVehicle(THREE, vehicleParams);
    this.vehicle.position.set(pose.x, pose.y + 0.03, pose.z);
    this.vehicle.rotation.y = pose.angle;
    this.scene.add(this.vehicle);
    const s = pose.sample || pose;
    if (driver && driver.file) {
      const px = s.x + (s.nx || 0) * 2.6;
      const pz = s.z + (s.nz || 0) * 2.6;
      const sceneKey = this.key;
      loadGlbGroup('./player/assets/characters/' + driver.file, 1.8).then(g => {
        if (this.kind !== 'rally' || this.key !== sceneKey) { this.disposeGroup(g); return; }
        g.position.set(px, s.y, pz);
        g.rotation.y = pose.angle + Math.PI * 0.25;
        this.charGroup = g;
        this.scene.add(g);
      }).catch(() => {});
    }
    this.target.set(pose.x, pose.y + 0.7, pose.z);
    this.orbitR = Math.max(11, track.width + 8);
    this.orbitH = 5.6;
    this.orbitSpeed = 0.14;
  },

  buildVehicle(payload) {
    const { params } = payload;
    this.scene.background = new THREE.Color(0x0a0f18);
    this.lights();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 60), new THREE.MeshStandardMaterial({ color: 0x0b1423, roughness: 0.9, metalness: 0.18 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.02, 8, 90), new THREE.MeshBasicMaterial({ color: 0x168cff, transparent: true, opacity: 0.5 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    this.scene.add(ring);
    this.vehicle = createVehicle(THREE, params);
    this.scene.add(this.vehicle);
    this.target.set(0, (params.height || 1.4) * 0.5, 0);
    this.orbitR = Math.max(6, (params.length || 4) * 1.25);
    this.orbitH = 2.6;
    this.orbitSpeed = 0.22;
  },

  buildCharacter(payload) {
    const { file } = payload;
    this.scene.background = new THREE.Color(0x0a0f18);
    this.lights();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshStandardMaterial({ color: 0x0b1423, roughness: 0.9, metalness: 0.18 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const sceneKey = this.key;
    loadGlbGroup('./player/assets/characters/' + file, 1.8).then(g => {
      if (this.kind !== 'character' || this.key !== sceneKey) { this.disposeGroup(g); return; }
      g.position.y = 0.02;
      this.charGroup = g;
      this.scene.add(g);
    }).catch(() => {});
    this.target.set(0, 0.95, 0);
    this.orbitR = 3.8;
    this.orbitH = 1.5;
    this.orbitSpeed = 0.3;
  },

  buildTerrain(payload) {
    const { seed, preview } = payload;
    const terrain = createTerrain(seed);
    const span = preview ? 150 : 360;
    const seg = preview ? 36 : 120;
    const geo = new THREE.PlaneGeometry(span, span, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = terrain.heightAt(x, z);
      pos.setY(i, y);
      if (terrain.regionColorAt) c.set(terrain.regionColorAt(x, z));
      else c.set(0x5b7a4e);
      const shade = 0.7 + Math.min(0.4, Math.max(0, y / 70));
      c.multiplyScalar(shade);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    this.terrainGeo = geo;
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.scene.add(mesh);
    this.scene.background = new THREE.Color(0x0d1626);
    this.scene.fog = new THREE.Fog(0x0d1626, preview ? 70 : 180, preview ? 260 : 520);
    this.scene.add(new THREE.HemisphereLight(0xbcd8ff, 0x141824, 1.1));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(60, 90, 40);
    this.scene.add(sun);
    this.target.set(0, preview ? 6 : 12, 0);
    this.orbitR = preview ? 34 : 60;
    this.orbitH = preview ? 20 : 34;
    this.orbitSpeed = 0.05;
  },

  renderFrame() {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.camera.position.set(
      this.target.x + Math.sin(this.t) * this.orbitR,
      this.target.y + this.orbitH,
      this.target.z + Math.cos(this.t) * this.orbitR
    );
    this.camera.lookAt(this.target);
    this.renderer.render(this.scene, this.camera);
  },

  renderOnce() {
    if (!this.mount) return;
    this.resize();
    this.renderFrame();
  },

  setScene(kind, payload, key) {
    const isStatic = !!(payload && payload.static);
    const isPreview = !!(payload && payload.preview);
    if (this.kind === kind && this.key === key) {
      this.attach(this.mount);
      this.resize();
      if (isStatic) this.renderOnce();
      else this.start();
      return;
    }
    this.ensure();
    this.renderer.setPixelRatio(isPreview ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !isPreview;
    this.staticMode = isStatic;
    this.clearScene();
    this.kind = kind;
    this.key = key;
    try {
      if (kind === 'rally') this.buildRally(payload);
      else if (kind === 'vehicle') this.buildVehicle(payload);
      else if (kind === 'character') this.buildCharacter(payload);
      else if (kind === 'terrain') this.buildTerrain(payload);
    } catch (e) {
      console.error('[launcher] error de escena', e);
    }
    this.resize();
    if (isStatic) {
      this.stop();
      this.renderOnce();
    } else {
      this.start();
    }
  },

  attach(mountEl) {
    this.ensure();
    if (this.mount !== mountEl) {
      this.mount = mountEl;
      mountEl.appendChild(this.canvas);
      this.resize();
    }
  },
  detach() { this.stop(); },
  resume() {
    if (this.staticMode) this.renderOnce();
    else this.start();
  },
  start() {
    if (this.running) return;
    this.ensure();
    this.running = true;
    this.lastNow = performance.now();
    const loop = () => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastNow) / 1000);
      this.lastNow = now;
      this.t += dt * this.orbitSpeed;
      this.renderFrame();
    };
    this.rafId = requestAnimationFrame(loop);
  },
  stop() { this.running = false; if (this.rafId) cancelAnimationFrame(this.rafId); this.rafId = 0; },
  resize() {
    if (!this.mount || !this.renderer) return;
    const w = this.mount.clientWidth || 320;
    const h = this.mount.clientHeight || 260;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
};

// ---------------------------------------------------------------------------
// Partículas
// ---------------------------------------------------------------------------

const Particles = {
  items: [],
  init() {
    const canvas = $('bg-particles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    for (let i = 0; i < 42; i++) {
      this.items.push({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00012,
        vy: (Math.random() - 0.5) * 0.00008,
        r: 0.6 + Math.random() * 1.4,
        a: 0.08 + Math.random() * 0.3,
        c: Math.random() < 0.75 ? '22,140,255' : '255,112,40'
      });
    }
    const loop = () => {
      requestAnimationFrame(loop);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of this.items) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
        if (p.y < 0) p.y = 1;
        if (p.y > 1) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.c + ',' + p.a + ')';
        ctx.fill();
      }
    };
    loop();
  }
};

// ---------------------------------------------------------------------------
// Iconos
// ---------------------------------------------------------------------------

const ICONS = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>',
  garage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12l2-6h14l2 6M4 12h16v9H4zM8 21v-6h8v6"/></svg>',
  create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18M3 12h18M5 5l14 14M19 5L5 19"/></svg>',
  system: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>',
  sandbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 20l5-5 4 3 6-8 3 4"/></svg>',
  quest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v14H4zM8 3v4M16 3v4M7 12h10"/></svg>',
  mp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="5"/><circle cx="16" cy="14" r="5"/><path d="M3 20h12"/></svg>',
  rally: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 16a4 4 0 1 1 4-4M19 8a4 4 0 1 1-4 4M3 12h8l3-4h5"/></svg>',
  classic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h4M15 9h2M7 15h2"/></svg>',
  profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/></svg>'
};

// ---------------------------------------------------------------------------
// Vistas
// ---------------------------------------------------------------------------

const Views = {};

function shell(kicker, title, bodyHtml) {
  return el(`
    <section class="view">
      <div class="lk-scroll">
        <p class="lk-kicker">${kicker}</p>
        <h2 class="lk-title">${title}</h2>
        ${bodyHtml}
      </div>
    </section>`);
}

// ---------- Inicio ----------
const COVER_SLIDES = [
  { tag: 'MUNDO VIVO 1.0', title: 'El Tiempo que Falta (06:55)', desc: 'Miztli, 12 Casas-Memoria, 4 Territorios Vivos y el Pulso hacia las 07:00.', page: 'sandbox', icon: 'sandbox', grad: 'linear-gradient(135deg,#f6b84c,#b85d19)' },
  { tag: 'TALLER 3D', title: 'Showroom de 12 Vehículos', desc: 'Mustang GT, Moto 4×4, Tráiler, Avioneta, rines y calaveras listas para conducir.', href: 'taller/index.html', icon: 'garage', grad: 'linear-gradient(135deg,#3ae3d8,#0d6f7c)' },
  { tag: 'ECONOMÍA 1.1', title: 'Minero → Herrero → Mecánico', desc: 'Extrae por región, forja aleaciones y abastece fletes y Mercado P2P.', page: 'sandbox', icon: 'mp', grad: 'linear-gradient(135deg,#b67bff,#4c1d95)' },
  { tag: 'COMPETIR', title: 'Rally Extremo & Villa Hikland', desc: 'Circuitos, 12 vehículos del taller y pista especial por las 12 Casas-Memoria.', page: 'rally', icon: 'rally', grad: 'linear-gradient(135deg,#ff7b3b,#a83216)' }
];

// Lee el resumen vivo real de Mundo Vivo 1.0 (Alma v2, Economía 1.1, Territorios y Sociedad)
function readLivingWorldSummary(seed) {
  const sKey = String(seed || 'marcopolo');
  const parse = (k) => { try { return JSON.parse(LS.get(k) || 'null'); } catch (e) { return null; } };
  const soul = parse('hikland_soul_v1_' + sKey) || {};
  const eco = parse('hikland_core_economy_v1_' + sKey) || {};
  const terr = parse('hikland_living_territory_v1_' + sKey) || {};
  const soc = parse('hikland_society_network_v1_' + sKey) || {};
  const mins = Math.max(0, Math.min(5, Number(soul.pulseMinutes) || 0));
  const worldClock = (mins >= 5 || soul.dawnRestored) ? '07:00' : ('06:' + String(55 + mins));
  const houses = Array.isArray(soul.visitedHouseMemories) ? soul.visitedHouseMemories.length : 0;
  const profs = eco.professions || {};
  const maxProf = Math.max(
    (profs.minero && profs.minero.level) || 1,
    (profs.herrero && profs.herrero.level) || 1,
    (profs.mecanico && profs.mecanico.level) || 1
  );
  const relics = Array.isArray(terr.relics) ? terr.relics.length : 0;
  let projectsDone = 0;
  if (soc.projectProgress && typeof soc.projectProgress === 'object') {
    for (const pr of Object.values(soc.projectProgress)) {
      if (pr && pr.completed) projectsDone++;
    }
  }
  return { worldClock, dawnRestored: !!soul.dawnRestored, houses, maxProf, relics, projectsDone, crafts: Number(eco.craftsCount) || 0 };
}

function coverAvatar(a) {
  if (a && (a.url || a.path)) return `<img src="${esc(a.url || a.path)}" alt="${esc(a.name || 'Avatar')}">`;
  return '<span class="pf-avatar">HK</span>';
}

function ensureActiveAvatar() {
  const list = state.avatars || [];
  if (list.length && !list.some(a => a.id === state.sandbox.avatarId)) {
    state.sandbox.avatarId = list[0].id;
    try { setActiveAvatarId(list[0].id); } catch (e) { /* noop */ }
    persist();
  }
}

function updateCoverProfile() {
  ensureActiveAvatar();
  const box = document.querySelector('#cover-profile');
  if (!box) return;
  const a = (state.avatars || []).find(x => x.id === state.sandbox.avatarId);
  const coins = localBalance();
  const user = getAccountUser();
  const accountLabel = user ? (user.displayName || user.email || 'Cuenta') : 'Cuenta local';
  const pct = Math.max(4, Math.min(100, (coins % 1000) / 10 || 4));
  box.innerHTML = `
    ${coverAvatar(a)}
    <div class="pf-main">
      <span class="pf-name">${esc(a ? a.name : 'Sin avatar')}</span>
      <span class="pf-sub">⛁ ${coins} Draccoins · ${esc(accountLabel)}</span>
      <span class="pf-bar"><i style="width:${pct}%"></i></span>
    </div>
    <svg class="pf-crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 8l4 3 5-6 5 6 4-3-2 11H5L3 8zm2 13h14v2H5v-2z"/></svg>`;
}

function updateCoverContinue(root) {
  const btn = root.querySelector('#cv-continue');
  if (!btn) return;
  const saved = loadAutoSave();
  const avatarId = saved && saved.avatarId != null ? saved.avatarId : state.sandbox.avatarId;
  const a = (state.avatars || []).find(x => x.id === avatarId);
  const seed = (saved && saved.seed) || state.sandbox.seed || 'marcopolo';
  const live = readLivingWorldSummary(seed);
  const clockChip = $('chip-clock');
  if (clockChip) {
    clockChip.classList.toggle('online', live.dawnRestored);
    clockChip.lastChild.textContent = ` ${live.worldClock}${live.dawnRestored ? ' ✓' : ''}`;
  }
  const titleEl = btn.querySelector('.cp-copy b');
  if (titleEl) titleEl.textContent = 'Continuar Mundo Vivo';
  const meta = btn.querySelector('.cp-copy small');
  if (meta) {
    meta.textContent = `Semilla ${seed} · Reloj ${live.worldClock} · Casas ${live.houses}/12 · Oficios Niv.${live.maxProf}${live.projectsDone ? ` · Obras ${live.projectsDone}/4` : ''}`;
  }
  const thumb = btn.querySelector('.cp-thumb');
  if (thumb) thumb.style.background = a && (a.url || a.path)
    ? `linear-gradient(0deg, rgba(6,10,18,.55), rgba(6,10,18,.55)), url('${esc(a.url || a.path)}') center/cover`
    : 'linear-gradient(150deg,#6a3b12,#142235 60%,#0a1322)';

  const pulseVal = root.querySelector('#cv-pulse-clock');
  const pulseFill = root.querySelector('#cv-pulse-fill');
  const pulseStats = root.querySelector('#cv-pulse-stats');
  const pulsePill = root.querySelector('#cv-pill-clock');
  const pct = live.dawnRestored ? 100 : Math.max(16, Math.round(((Number(live.worldClock.slice(3)) - 55) / 5) * 100) || 16);
  if (pulseVal) pulseVal.textContent = live.worldClock;
  if (pulseFill) pulseFill.style.width = pct + '%';
  if (pulsePill) pulsePill.textContent = `RELOJ ${live.worldClock}${live.dawnRestored ? ' · AMANECER' : ' · DETENIDO'}`;
  if (pulseStats) {
    pulseStats.innerHTML = `
      <div><small>CASAS-MEMORIA</small><b>${live.houses} / 12</b></div>
      <div><small>OFICIOS</small><b>Niv. ${live.maxProf}</b></div>
      <div><small>OBRAS BARRIO</small><b>${live.projectsDone} / 4</b></div>
      <div><small>RELIQUIAS</small><b>${live.relics}</b></div>`;
  }
}

Views.inicio = () => {
  const root = el(`
    <section class="view cover-view">
      <div class="cover-brand">
        <div class="cv-pills">
          <span class="cv-pill amber"><i class="dot"></i>MUNDO VIVO 1.0</span>
          <span class="cv-pill teal" id="cv-pill-clock">RELOJ 06:55 · DETENIDO</span>
          <span class="cv-pill" id="cv-pill-srv">MODO LOCAL .HIK</span>
        </div>
        <h1 class="cover-logo-h1"><img class="brand-logo-img" src="./portada/logo-hikland.png" alt="HIKLAND" width="960" height="269" decoding="async" /></h1>
        <p>EL TIEMPO QUE FALTA · 06:55 → 07:00</p>
      </div>

      <button class="cover-profile" id="cover-profile" type="button" title="Perfiles y avatares"></button>

      <div class="cover-nav">
        <button class="cover-primary" id="cv-continue" type="button">
          <span class="cp-play">${ICONS.play}</span>
          <span class="cp-copy">
            <b>Continuar Mundo Vivo</b>
            <small>Cargando última partida...</small>
          </span>
          <span class="cp-thumb"></span>
        </button>
        <div class="cover-secondary" id="cv-secondary"></div>
      </div>

      <div class="cover-right-col">
        <div class="cover-pulse-card" id="cv-pulse-card">
          <div class="cpc-top">
            <div>
              <span class="cpc-kicker">PULSO DEL MUNDO · ALMA V2</span>
              <strong class="cpc-clock" id="cv-pulse-clock">06:55</strong>
            </div>
            <button type="button" class="cpc-btn" id="cv-open-taller">Taller 3D · 12 Vehículos ›</button>
          </div>
          <div class="cpc-bar"><i id="cv-pulse-fill" style="width:16%"></i></div>
          <div class="cpc-stats" id="cv-pulse-stats">
            <div><small>CASAS-MEMORIA</small><b>0 / 12</b></div>
            <div><small>OFICIOS</small><b>Niv. 1</b></div>
            <div><small>OBRAS BARRIO</small><b>0 / 4</b></div>
            <div><small>RELIQUIAS</small><b>0</b></div>
          </div>
        </div>

        <div class="cover-promo">
          <div class="cover-promo-card" id="cv-promo" tabindex="0" role="button"></div>
          <div class="cover-dots" id="cv-dots"></div>
        </div>
      </div>

      <div class="cover-hints">
        <span class="hint"><kbd>Enter</kbd> Seleccionar</span>
        <span class="hint-sep"></span>
        <span class="hint"><kbd>Esc</kbd> Volver</span>
        <span class="hint-sep"></span>
        <span class="hint"><kbd>F1</kbd> Ayuda</span>
        <span class="hint-sep"></span>
        <span class="hint"><kbd>A</kbd><kbd>B</kbd> Mando</span>
        <span class="hint-right">HIKLAND / MUNDO VIVO 1.0 · HIKLAND.XYZ</span>
      </div>
    </section>`);

  root.querySelector('#cover-profile').addEventListener('click', () => navigate('perfiles'));
  root.querySelector('#cv-open-taller').addEventListener('click', () => { location.href = 'taller/index.html'; });
  root.querySelector('#cv-continue').addEventListener('click', () => {
    const saved = loadAutoSave();
    const extra = { vehicle: state.sandbox.vehicleId || '', continue: true };
    if (saved) {
      if (saved.seed) extra.seed = saved.seed;
      if (saved.charId) extra.charId = saved.charId;
      if (saved.avatarId != null) extra.avatarId = saved.avatarId;
      if (saved.mode) extra.mode = saved.mode;
    }
    location.href = sandboxLaunchUrl(extra);
  });

  const secondary = [
    { page: 'modos', icon: 'play', title: 'Nuevo Juego', sub: 'Mundo Vivo · Rally · Historia' },
    { href: 'taller/index.html', icon: 'garage', title: 'Taller 3D', sub: '12 vehículos · Rines · Calaveras' },
    { page: 'garaje', icon: 'garage', title: 'Garaje 3D', sub: 'Flota oficial y guardados' },
    { page: 'rally', icon: 'rally', title: 'Rally Extremo', sub: 'Circuitos y Villa Hikland' },
    { page: 'mundos', icon: 'classic', title: 'Mundos', sub: 'Escenarios y modos clásicos' },
    { page: 'logros', icon: 'profile', title: 'Crónica y Logros', sub: '06:55 · Casas · Oficios' },
    { page: 'estado', icon: 'system', title: 'Opciones', sub: 'Gráficos, atajos y estado' },
    { href: 'index.html', icon: 'sandbox', title: 'Portada Web', sub: 'Volver a hikland.xyz' }
  ];
  const secondaryBox = root.querySelector('#cv-secondary');
  for (const item of secondary) {
    const btn = el(`
      <button type="button">
        <span class="cs-icon">${ICONS[item.icon] || ''}</span>
        <span class="cs-copy"><b>${item.title}</b><small>${item.sub || ''}</small></span>
      </button>`);
    btn.addEventListener('click', () => {
      if (item.href) { location.href = item.href; return; }
      navigate(item.page);
    });
    secondaryBox.appendChild(btn);
  }

  const promo = root.querySelector('#cv-promo');
  const dots = root.querySelector('#cv-dots');
  let slide = 0;
  let timer = 0;

  const paintPromo = () => {
    const s = COVER_SLIDES[slide];
    promo.style.setProperty('--promo-grad', s.grad);
    promo.innerHTML = `
      <span class="promo-glow"></span>
      <span class="promo-tag">${s.tag}</span>
      <span class="promo-art">${ICONS[s.icon] || ''}</span>
      <span class="promo-copy"><b>${s.title}</b><small>${s.desc}</small></span>
      <span class="promo-arrow">›</span>`;
    dots.innerHTML = '';
    COVER_SLIDES.forEach((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = i === slide ? 'on' : '';
      d.setAttribute('aria-label', 'Ir al modo ' + (i + 1));
      d.addEventListener('click', e => {
        e.stopPropagation();
        slide = i;
        paintPromo();
        restartPromoTimer();
      });
      dots.appendChild(d);
    });
  };
  const nextPromo = () => { slide = (slide + 1) % COVER_SLIDES.length; paintPromo(); };
  const restartPromoTimer = () => {
    clearInterval(timer);
    timer = setInterval(nextPromo, 6500);
  };
  const openPromoSlide = () => {
    const s = COVER_SLIDES[slide];
    if (s.href) location.href = s.href;
    else navigate(s.page);
  };
  promo.addEventListener('click', openPromoSlide);
  promo.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPromoSlide(); }
  });

  return {
    el: root,
    activate: async () => {
      try { state.avatars = await listAvatars(); } catch (e) { /* noop */ }
      updateCoverProfile();
      updateCoverContinue(root);
      paintPromo();
      restartPromoTimer();
    },
    deactivate: () => { clearInterval(timer); }
  };
};

// ---------- Nuevo Juego · selector de modos estilo mapa SMB3 (SNES pixel art) ----------
Views.modos = () => {
  const root = el(`
    <section class="view modes-view">
      <header class="sel-head">
        <div class="sel-brand"><span class="sb-arc"></span><div><img class="brand-logo-img" src="./portada/logo-hikland.png" alt="HIKLAND" width="960" height="269" decoding="async" /><small>NUEVO JUEGO</small></div></div>
        <div class="sel-head-right">
          <button class="sel-back" id="modes-back" type="button">‹ VOLVER</button>
          <p class="sel-slogan">ELIGE TU DESTINO <i></i><i></i><i></i></p>
        </div>
      </header>
      <div class="modes-body" style="max-width:1120px;width:100%;margin:0 auto;padding:8px 14px 12px;">
        <span class="modes-kicker">MAPA DEL REINO · 16-BIT</span>
        <h2 class="modes-title" style="margin-bottom:10px;">Elige cómo quieres jugar</h2>
        <div id="smb3-modes-root"></div>
      </div>
      <footer class="sel-footer">
        <span class="hint"><kbd>←</kbd><kbd>→</kbd> Mover caballero</span>
        <span class="hint"><kbd>Enter</kbd> Entrar</span>
        <span class="hint"><kbd>Esc</kbd> Menú</span>
        <span class="foot-brand">HIKLAND / SNES OVERWORLD</span>
      </footer>
    </section>`);
  root.querySelector('#modes-back').addEventListener('click', () => navigate('inicio'));
  const mountEl = root.querySelector('#smb3-modes-root');
  let unmount = null;
  return {
    el: root,
    activate: () => {
      if (unmount) unmount();
      unmount = mountModesOverworld(mountEl, (page) => {
        // Lanzamiento directo al mundo 3D sin pantallas intermediarias
        if (page === 'sandbox') {
          location.href = sandboxLaunchUrl();
        } else if (page === 'campana') {
          location.href = 'player/sandbox.html?quest=aventura&autostart=1';
        } else if (page === 'rally') {
          location.href = 'rally/index.html';
        } else if (page === 'multijugador') {
          location.href = 'player/multiplayer.html';
        } else {
          navigate(page);
        }
      });
    },
    deactivate: () => {
      if (unmount) { unmount(); unmount = null; }
    }
  };
};

async function renderReco(root) {
  const box = root.querySelector('#hub-reco');
  if (!box || box.dataset.done) return;
  box.dataset.done = '1';
  try {
    const tracks = await Data.tracks();
    const seen = seenList(LS_SEEN_TRACKS);
    const fresh = tracks.filter(t => !seen.has(t.id));
    const pick = fresh.length ? fresh[0] : tracks[0];
    if (pick) {
      const stats = deriveTrackStats(pick);
      const card = el(`<div class="lk-card hoverable" style="flex:1;min-width:230px;display:flex;gap:12px;align-items:center;">
        <div style="width:64px;height:44px;border-radius:10px;background:${THEME_GRAD[pick.theme] || THEME_GRAD.volcano};border:1px solid rgba(255,255,255,.14);flex:0 0 auto;"></div>
        <div><span class="lk-kicker">${fresh.length ? 'Nuevo circuito' : 'Recomendado'}</span><b style="display:block;font-size:.82rem;margin-top:2px">${esc(pick.name)}</b><small style="color:var(--gray-tech);font-size:.64rem">${stats.terrain} · ${stats.lengthKm} km · ${stats.difficultyLabel}</small></div>
      </div>`);
      card.addEventListener('click', () => navigate('rally'));
      box.appendChild(card);
    }
  } catch (e) { /* noop */ }
}

// ---------- Campaña ----------
Views.campana = () => {
  const root = el(`
    <section class="view story-view">
      <header class="sel-head">
        <div class="sel-brand"><span class="sb-arc"></span><div><img class="brand-logo-img" src="./portada/logo-hikland.png" alt="HIKLAND" width="960" height="269" decoding="async" /><small>AVENTURA</small></div></div>
        <div class="sel-head-right">
          <button class="sel-back" type="button" data-back="modos">‹ Modos</button>
          <button class="sel-back" type="button" data-back="inicio">VOLVER</button>
          <p class="sel-slogan">TU AVENTURA, TUS REGLAS <i></i><i></i><i></i></p>
        </div>
      </header>
      <div class="story-hero">
        <span class="modes-kicker">MODO HISTORIA</span>
        <h2>Continúa la aventura</h2>
        <p>Misiones con NPCs, secretos y decisiones. Entra directo a la historia o explora las misiones de la comunidad.</p>
        <div class="story-actions">
          <button class="lk-energy-btn" type="button" id="story-continue">CONTINUAR HISTORIA</button>
          <button class="lk-btn" type="button" data-back="modos">Cambiar modo</button>
        </div>
      </div>
      <div class="story-grid" id="quest-grid"><p class="story-empty">Cargando misiones...</p></div>
      <footer class="sel-footer">
        <span class="hint"><kbd>Esc</kbd> Modos</span>
        <span class="hint"><kbd>A</kbd> Jugar</span>
        <span class="foot-brand">HIKLAND / NEURAL GAME EXPERIENCE</span>
      </footer>
    </section>`);
  root.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.back));
  });
  const continueBtn = root.querySelector('#story-continue');
  continueBtn.addEventListener('click', () => {
    const saved = loadAdventureSave();
    if (saved && !saved.completed) {
      location.href = adventureSlideUrl(saved.slide || 's1');
      return;
    }
    const first = root.querySelector('#quest-grid [data-quest]');
    if (first) {
      const id = first.dataset.quest;
      location.href = id === 'aventura' ? adventureSlideUrl('s1') : 'player/sandbox.html?quest=' + encodeURIComponent(id) + '&autostart=1';
    } else {
      navigate('modos');
    }
  });
  return {
    el: root,
    activate: async () => {
      const grid = root.querySelector('#quest-grid');
      if (grid.dataset.done) return;
      grid.dataset.done = '1';
      try {
        const quests = await Data.quests();
        grid.innerHTML = '';
        if (!quests.length) {
          grid.innerHTML = `
            <div class="quest-card empty">
              <span class="lk-kicker">Sin misiones</span>
              <b>Aún no hay historia guardada</b>
              <small>Explora otro modo mientras se publican nuevas misiones.</small>
            </div>`;
          return;
        }
        quests.forEach((q, i) => {
          const card = el(`
            <div class="quest-card" data-quest="${esc(q.id)}">
              <span class="quest-index">${String(i + 1).padStart(2, '0')}</span>
              <span class="lk-kicker">${q.id === 'hola_mundo' || q.id === 'aventura' ? 'Incluida' : 'Comunidad'}</span>
              <b>${esc(q.name || q.id)}</b>
              <small>${esc(q.description || 'Una nueva historia te espera en Hikland.')}</small>
              <button class="lk-btn primary" type="button">Jugar misión</button>
            </div>`);
          card.querySelector('button').addEventListener('click', () => {
            if (q.id === 'aventura') {
              const saved = loadAdventureSave();
              location.href = adventureSlideUrl(saved && !saved.completed ? (saved.slide || 's1') : 's1');
            } else {
              location.href = 'player/sandbox.html?quest=' + encodeURIComponent(q.id) + '&autostart=1';
            }
          });
          grid.appendChild(card);
        });
      } catch (e) {
        grid.innerHTML = '<div class="quest-card empty"><span class="lk-kicker">Sin conexión</span><b>No se pudo cargar la historia</b><small>Comprueba que XAMPP esté encendido.</small></div>';
      }
    }
  };
};

// ---------- Helpers de selección (pantalla 2) ----------
const MAP_PATHS = [
  'M22 80 C10 46 50 18 84 26 C118 34 128 58 104 68 C82 77 58 64 68 46 C78 28 112 30 134 44 C154 57 170 44 176 24',
  'M20 28 C44 10 86 16 104 38 C122 60 96 74 76 62 C58 51 66 30 88 34 C112 38 124 62 148 70 C162 75 172 64 180 50',
  'M18 62 C30 34 60 18 92 24 C124 30 138 52 122 66 C106 80 76 74 74 54 C72 34 106 26 136 34 C158 40 172 54 182 72',
  'M24 24 C48 40 46 70 74 78 C102 86 116 58 100 44 C84 30 60 44 72 62 C86 83 132 82 156 64 C170 54 176 38 180 24'
];
function mapSvg(index = 0) {
  const d = MAP_PATHS[Math.abs(index) % MAP_PATHS.length];
  return `<svg viewBox="0 0 200 100" aria-hidden="true"><path class="track-line" d="${d}"/></svg>`;
}

function windowAround(list, index, size = 4) {
  if (!list.length) return [];
  const n = Math.min(size, list.length);
  const start = Math.max(0, Math.min(index - Math.floor(n / 2), list.length - n));
  return list.slice(start, start + n);
}

function selectShell(kicker, actionsId, columnsHtml) {
  const root = el(`
    <section class="view select-view">
      <header class="sel-head">
        <div class="sel-brand">
          <span class="sb-arc"></span>
          <div><img class="brand-logo-img" src="./portada/logo-hikland.png" alt="HIKLAND" width="960" height="269" decoding="async" /><small>${esc(kicker)}</small></div>
        </div>
        <div class="sel-head-right">
          <button class="sel-back" type="button" data-back="modos">‹ Modos</button>
          <button class="sel-back" type="button" data-back="inicio">VOLVER</button>
          <p class="sel-slogan">TU AVENTURA, TUS REGLAS <i></i><i></i><i></i></p>
        </div>
      </header>
      <div class="sel-cols">${columnsHtml}</div>
      <div class="sel-actions" id="${actionsId}"></div>
      <footer class="sel-footer">
        <span class="hint"><kbd>Esc</kbd> Modos</span>
        <span class="hint"><kbd>A</kbd> Seleccionar</span>
        <span class="hint"><kbd>←</kbd><kbd>→</kbd> Cambiar</span>
        <span class="foot-brand">HIKLAND / NEURAL GAME EXPERIENCE</span>
      </footer>
    </section>`);
  root.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.back));
  });
  return root;
}

// ---------- Sandbox ----------
Views.sandbox = () => {
  const root = selectShell('SANDBOX · MUNDO LIBRE', 'sb-prep', `
    <div class="sel-card char">
      <div class="sel-card-head"><span class="sch-icon">${ICONS.profile}</span><div><b>PERSONAJE</b><small>Elige tu avatar y piloto</small></div></div>
      <div class="skin-preview" id="sb-skin-preview"></div>
      <div class="sel-thumbs" id="sb-avatars"></div>
      <div class="sel-field"><label>Personaje</label><select id="sb-char"></select></div>
      <div class="sel-arrows"><button type="button" data-dir="-1">‹</button><button type="button" data-dir="1">›</button></div>
    </div>
    <div class="sel-card posta">
      <div class="sel-card-head"><span class="sch-icon">${ICONS.sandbox}</span><div><b>MUNDO</b><small>Semilla, modo y mundo diseñado</small></div></div>
      <div class="sel-map world-preview" id="sb-map">
        <div class="preview-stage" id="sb-world-stage"></div>
        <span class="map-seed" id="sb-map-seed"></span>
      </div>
      <div class="sel-field"><label>Semilla del mundo</label><input id="sb-seed" value="${esc(state.sandbox.seed)}" placeholder="marcopolo" autocomplete="off" /></div>
      <div class="sel-field"><label>Modo de juego</label><select id="sb-mode">
        <option value="clasico">Clásico</option><option value="cyprex">Cyprex · 4 estaciones + nahuales</option>
      </select></div>
      <div class="sel-field"><label>Mundo diseñado</label><select id="sb-world"><option value="">— Sin mundo —</option></select></div>
      <div class="sel-dots" id="sb-dots"></div>
      <div class="sel-arrows"><button type="button" data-seed="-1">‹</button><button type="button" data-seed="1">›</button></div>
    </div>
    <div class="sel-card veh">
      <div class="sel-card-head"><span class="sch-icon">${ICONS.garage}</span><div><b>VEHÍCULO</b><small>Tu garaje para empezar</small></div></div>
      <div class="sel-thumbs" id="sb-vehicles"></div>
      <div class="sel-info" id="sb-vehicle-info"></div>
      <div class="sel-arrows"><button type="button" data-veh="-1">‹</button><button type="button" data-veh="1">›</button></div>
    </div>`);

  const seedInput = root.querySelector('#sb-seed');
  const charSel = root.querySelector('#sb-char');
  const worldSel = root.querySelector('#sb-world');
  const modeSel = root.querySelector('#sb-mode');
  const avatarBox = root.querySelector('#sb-avatars');
  const vehicleBox = root.querySelector('#sb-vehicles');
  const dotsBox = root.querySelector('#sb-dots');
  const mapSeed = root.querySelector('#sb-map-seed');
  const skinPreview = root.querySelector('#sb-skin-preview');
  const worldStage = root.querySelector('#sb-world-stage');
  const SEEDS = ['marcopolo', 'torre-roja', 'costa-dorada', 'valle-verde', 'puerto-neon', 'bosque-ancestral'];
  let worldTimer = 0;

  modeSel.value = state.sandbox.mode || 'clasico';

  const avatarIndex = () => Math.max(0, (state.avatars || []).findIndex(a => a.id === state.sandbox.avatarId));
  const vehicleItems = () => {
    const custom = (state.garage || []).map(g => ({ id: g.id, name: g.name || g.id, color: g.color || '#f6b84c', kind: 'Garaje' }));
    const official = (state.presets || []).map(p => ({ id: 'preset:' + p.id, name: p.name || p.id, color: p.color || '#3ae3d8', kind: 'Oficial' }));
    return [{ id: '', name: 'A pie', color: '', kind: 'Libre' }].concat(custom, official);
  };
  const vehicleIndex = () => Math.max(0, vehicleItems().findIndex(v => v.id === (state.sandbox.vehicleId || '')));

  const updateWorldLabel = () => {
    const world = (state.worlds || []).find(w => w.id === state.sandbox.worldId);
    mapSeed.textContent = 'SEED · ' + (state.sandbox.seed || 'marcopolo') + (world ? ' · ' + (world.name || world.id) : '');
  };
  const renderWorldPreview = () => {
    const seed = state.sandbox.seed || 'marcopolo';
    Preview3D.attach(worldStage);
    Preview3D.setScene('terrain', { seed, preview: true, static: true }, 'sb-preview:' + seed);
  };
  const scheduleWorldPreview = () => {
    clearTimeout(worldTimer);
    worldTimer = setTimeout(renderWorldPreview, 350);
  };
  const renderSkinPreview = () => {
    const a = (state.avatars || []).find(x => x.id === state.sandbox.avatarId);
    if (a && (a.url || a.path)) {
      skinPreview.innerHTML = `
        <img src="${esc(a.url || a.path)}" alt="${esc(a.name)}">
        <span class="skin-meta"><b>${esc(a.name)}</b><small>SKIN ACTIVA</small></span>`;
    } else {
      skinPreview.innerHTML = `
        <span class="skin-fallback">${ICONS.profile}</span>
        <span class="skin-meta"><b>Sin skin</b><small>ELIGE UN AVATAR</small></span>`;
    }
  };

  const renderDots = () => {
    const checks = [
      !!(state.sandbox.avatarId || state.sandbox.charId),
      !!String(state.sandbox.seed || '').trim(),
      !!state.sandbox.mode,
      !!(state.sandbox.worldId || state.sandbox.vehicleId),
      !!state.sandbox.worldId
    ];
    dotsBox.innerHTML = checks.map(on => `<i class="${on ? 'on' : ''}"></i>`).join('');
  };

  const renderAvatars = () => {
    avatarBox.innerHTML = '';
    const list = state.avatars || [];
    if (!list.length) {
      const add = el(`<button class="sel-thumb selected" type="button">${ICONS.profile}<span class="st-name">Crear avatar</span></button>`);
      add.addEventListener('click', () => navigate('perfiles'));
      avatarBox.appendChild(add);
      renderSkinPreview();
      return;
    }
    for (const a of windowAround(list, avatarIndex(), 4)) {
      const b = el(`<button class="sel-thumb ${a.id === state.sandbox.avatarId ? 'selected' : ''}" type="button">
        <img src="${esc(a.url || a.path)}" alt="${esc(a.name)}"><span class="st-name">${esc(a.name)}</span>
      </button>`);
      b.addEventListener('click', () => {
        state.sandbox.avatarId = a.id;
        setActiveAvatarId(a.id);
        persist();
        renderAvatars();
        renderDots();
        renderPrep();
        updateCoverProfile();
      });
      avatarBox.appendChild(b);
    }
    renderSkinPreview();
  };

  const renderVehicles = () => {
    vehicleBox.innerHTML = '';
    const items = vehicleItems();
    if (items.length === 1) {
      const add = el(`<button class="sel-thumb" type="button">${ICONS.garage}<span class="st-name">Diseñar</span></button>`);
      add.addEventListener('click', () => navigate('garaje'));
      vehicleBox.appendChild(add);
    }
    for (const v of windowAround(items, vehicleIndex(), 4)) {
      const b = el(`<button class="sel-thumb ${v.id === (state.sandbox.vehicleId || '') ? 'selected' : ''}" type="button" style="${v.color ? 'background:' + v.color + '33' : ''}">
        ${ICONS.garage}<span class="st-name">${esc(v.name)}</span>
      </button>`);
      b.addEventListener('click', () => {
        state.sandbox.vehicleId = v.id;
        persist();
        renderVehicles();
        renderDots();
        renderPrep();
      });
      vehicleBox.appendChild(b);
    }
    const sel = vehicleItems().find(v => v.id === (state.sandbox.vehicleId || ''));
    root.querySelector('#sb-vehicle-info').innerHTML = `
      <div class="si-row"><span>Vehículo</span><b>${esc(sel ? sel.name : 'A pie')}</b></div>
      <div class="si-row"><span>Garaje</span><b>${(state.garage || []).length} diseños</b></div>`;
  };

  const renderPrep = () => {
    const prep = root.querySelector('#sb-prep');
    const charName = (state.chars || []).find(c => c.id === state.sandbox.charId) || null;
    const avName = (state.avatars || []).find(a => a.id === state.sandbox.avatarId) || null;
    const worldName = (state.worlds || []).find(w => w.id === state.sandbox.worldId) || null;
    const veh = vehicleItems().find(v => v.id === (state.sandbox.vehicleId || ''));
    prep.innerHTML = '';
    const summary = el('<div class="summary"></div>');
    summary.appendChild(el(`<span class="lk-sum-chip">SEMILLA <b>${esc(state.sandbox.seed || 'marcopolo')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">PERSONAJE <b>${esc(charName ? charName.name : 'Personalizado')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">AVATAR <b>${esc(avName ? avName.name : 'Ninguno')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">VEHÍCULO <b>${esc(veh ? veh.name : 'A pie')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">MODO <b>${esc(state.sandbox.mode === 'cyprex' ? 'Cyprex' : 'Clásico')}</b></span>`));
    if (worldName) summary.appendChild(el(`<span class="lk-sum-chip">MUNDO <b>${esc(worldName.name || worldName.id)}</b></span>`));
    const btn = el('<button class="lk-energy-btn" style="margin-left:auto">JUGAR</button>');
    btn.addEventListener('click', () => {
      btn.classList.add('charging');
      setTimeout(() => {
        location.href = state.sandbox.worldId
          ? ('player/index.html?world=' + encodeURIComponent(state.sandbox.worldId))
          : sandboxLaunchUrl({ vehicle: state.sandbox.vehicleId || '' });
      }, 350);
    });
    prep.append(summary, btn);
  };

  seedInput.addEventListener('input', () => {
    state.sandbox.seed = seedInput.value.trim();
    updateWorldLabel();
    persist(); renderDots(); renderPrep();
    scheduleWorldPreview();
  });
  charSel.addEventListener('change', () => { state.sandbox.charId = charSel.value; persist(); renderDots(); renderPrep(); });
  worldSel.addEventListener('change', () => { state.sandbox.worldId = worldSel.value; persist(); renderDots(); renderPrep(); updateWorldLabel(); scheduleWorldPreview(); });
  modeSel.addEventListener('change', () => { state.sandbox.mode = modeSel.value; persist(); renderDots(); renderPrep(); });

  root.querySelectorAll('[data-dir]').forEach(b => {
    b.addEventListener('click', () => {
      const list = state.avatars || [];
      if (!list.length) return;
      const idx = (avatarIndex() + Number(b.dataset.dir) + list.length) % list.length;
      state.sandbox.avatarId = list[idx].id;
      setActiveAvatarId(list[idx].id);
      persist(); renderAvatars(); renderDots(); renderPrep(); updateCoverProfile();
    });
  });
  root.querySelectorAll('[data-veh]').forEach(b => {
    b.addEventListener('click', () => {
      const list = vehicleItems();
      const idx = (vehicleIndex() + Number(b.dataset.veh) + list.length) % list.length;
      state.sandbox.vehicleId = list[idx].id;
      persist(); renderVehicles(); renderDots(); renderPrep();
    });
  });
  root.querySelectorAll('[data-seed]').forEach(b => {
    b.addEventListener('click', () => {
      const cur = SEEDS.findIndex(s => s === state.sandbox.seed);
      const idx = ((cur < 0 ? 0 : cur) + Number(b.dataset.seed) + SEEDS.length) % SEEDS.length;
      state.sandbox.seed = SEEDS[idx];
      seedInput.value = state.sandbox.seed;
      updateWorldLabel();
      persist(); renderDots(); renderPrep();
      scheduleWorldPreview();
    });
  });

  return {
    el: root,
    activate: async () => {
      if (!state.chars) {
        try { state.chars = await Data.characters(); } catch (e) { state.chars = [{ id: 'custom', name: 'Personalizado (PNG)', file: null }]; }
      }
      charSel.innerHTML = '';
      for (const c of state.chars) {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = c.name;
        charSel.appendChild(o);
      }
      charSel.value = (state.chars.some(c => c.id === state.sandbox.charId) ? state.sandbox.charId : (state.chars[0] || {}).id) || '';
      if (!state.avatars) { try { state.avatars = await listAvatars(); } catch (e) { state.avatars = []; } }
      ensureActiveAvatar();
      if (!state.worlds) {
        try { state.worlds = await Data.worlds(); } catch (e) { state.worlds = []; }
        worldSel.innerHTML = '<option value="">— Sin mundo —</option>';
        for (const w of state.worlds) {
          const o = document.createElement('option');
          o.value = w.id;
          o.textContent = w.name || w.id;
          worldSel.appendChild(o);
        }
      }
      worldSel.value = state.sandbox.worldId || '';
      if (!state.garage) { try { state.garage = await Data.garageList(); } catch (e) { state.garage = []; } }
      if (!state.presets) { try { state.presets = await Data.presets(); } catch (e) { state.presets = []; } }
      if (state.sandbox.vehicleId && !vehicleItems().some(v => v.id === state.sandbox.vehicleId)) state.sandbox.vehicleId = '';
      updateWorldLabel();
      renderSkinPreview();
      renderAvatars();
      renderVehicles();
      renderDots();
      renderPrep();
      scheduleWorldPreview();
    },
    deactivate: () => {
      clearTimeout(worldTimer);
      Preview3D.detach();
    }
  };
};

// ---------- Multijugador ----------
Views.multijugador = () => {
  const root = shell('JUGAR · 2 jugadores', 'Multijugador Local', `
    <div class="lk-grid cols-2">
      <div class="lk-card">
        <div class="lk-field"><label>Semilla del mundo</label><input id="mp-seed" value="${esc(state.mp.seed)}" autocomplete="off" /></div>
        <div class="lk-field" style="margin-top:12px"><label>Modo de combate</label>
          <select id="mp-mode-launcher">
            <option value="balloons" ${state.mp.mode === 'balloons' ? 'selected' : ''}>Combate · 3 globos</option>
            <option value="lives" ${state.mp.mode === 'lives' ? 'selected' : ''}>Vidas</option>
            <option value="time" ${state.mp.mode === 'time' ? 'selected' : ''}>Contrarreloj</option>
          </select>
        </div>
        <label for="mp-cyprex" style="display:flex;align-items:center;gap:8px;margin-top:12px;color:#ff9af0;font-size:.72rem;cursor:pointer;">
          <input type="checkbox" id="mp-cyprex" style="width:auto;margin:0;accent-color:#ff2ec4;" ${state.mp.cyprex ? 'checked' : ''} />
          Modo Cyprex: 4 estaciones por día + nahuales de noche
        </label>
        <p style="color:var(--gray-tech);font-size:.68rem;margin-top:10px;line-height:1.5">Pantalla dividida para dos jugadores con mandos. Elige semilla y entra directo a la partida.</p>
      </div>
      <div class="lk-card">
        <span class="lk-kicker">Cómo se juega</span>
        <p style="color:var(--gray-tech);font-size:.7rem;margin-top:8px;line-height:1.6">Conecta 2 mandos antes de entrar. P1 usa el mando 1 o teclado; P2 el mando 2. En <b>Combate · 3 globos</b>, revienta los tres globos del rival para eliminarlo y gana la partida.</p>
      </div>
    </div>
    <div class="lk-prep" id="mp-prep"></div>`);
  const seedInput = root.querySelector('#mp-seed');
  seedInput.addEventListener('input', () => { state.mp.seed = seedInput.value.trim(); persist(); renderMpPrep(); });
  const modeSelect = root.querySelector('#mp-mode-launcher');
  modeSelect.addEventListener('change', () => { state.mp.mode = modeSelect.value; persist(); renderMpPrep(); });
  const cyprexBox = root.querySelector('#mp-cyprex');
  cyprexBox.addEventListener('change', () => { state.mp.cyprex = cyprexBox.checked; persist(); renderMpPrep(); });
  const renderMpPrep = () => {
    const prep = root.querySelector('#mp-prep');
    prep.innerHTML = '';
    const summary = el('<div class="summary"></div>');
    const modeLabel = state.mp.mode === 'balloons' ? 'COMBATE 3 GLOBOS' : (state.mp.mode === 'time' ? 'CONTRARRELOJ' : 'VIDAS');
    summary.appendChild(el(`<span class="lk-sum-chip">MODO <b>${modeLabel}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">SEMILLA <b>${esc(state.mp.seed || 'marcopolo')}</b></span>`));
    if (state.mp.cyprex) summary.appendChild(el(`<span class="lk-sum-chip">CYPREX <b>SI</b></span>`));
    const btn = el('<button class="lk-energy-btn" style="margin-left:auto">JUGAR</button>');
    btn.addEventListener('click', () => {
      btn.classList.add('charging');
      setTimeout(() => {
        const p = new URLSearchParams({
          seed: state.mp.seed || 'marcopolo',
          mode: state.mp.mode || 'balloons'
        });
        if (state.mp.cyprex) p.set('cyprex', '1');
        location.href = 'player/multiplayer.html?' + p.toString();
      }, 350);
    });
    prep.append(summary, btn);
  };
  return { el: root, activate: renderMpPrep };
};

// ---------- Rally ----------
Views.rally = () => {
  const root = selectShell('RALLY EXTREMO · CONFIGURACIÓN', 'ry-prep', `
    <div class="sel-card char">
      <div class="sel-card-head"><span class="sch-icon">${ICONS.profile}</span><div><b>PERSONAJE</b><small>Tu piloto para la carrera</small></div></div>
      <div class="sel-thumbs" id="ry-drivers"></div>
      <div class="sel-info" id="ry-driver-info"></div>
      <div class="sel-arrows"><button type="button" data-driver="-1">‹</button><button type="button" data-driver="1">›</button></div>
    </div>
    <div class="sel-card veh">
      <div class="sel-card-head"><span class="sch-icon">${ICONS.garage}</span><div><b>VEHÍCULO</b><small>Coche y clase de competición</small></div></div>
      <div class="sel-thumbs" id="ry-cars"></div>
      <div class="sel-class" id="ry-class">
        ${[50, 100, 150].map(c => `<button type="button" data-class="${c}" class="${state.rally.classId === String(c) ? 'on' : ''}">${CLASS_LABELS[c]}</button>`).join('')}
      </div>
      <div class="sel-arrows"><button type="button" data-car="-1">‹</button><button type="button" data-car="1">›</button></div>
    </div>
    <div class="sel-card posta">
      <div class="sel-card-head"><span class="sch-icon">${ICONS.rally}</span><div><b>POSTA</b><small>Circuito y dificultad</small></div></div>
      <div class="sel-map rally-preview" id="ry-preview">
        <div class="preview-stage" id="ry-preview-stage"></div>
        <span class="map-seed" id="ry-preview-name"></span>
      </div>
      <div class="sel-stars" id="ry-stars"></div>
      <div class="sel-dots" id="ry-dots"></div>
      <div class="sel-info" id="ry-info"></div>
      <div class="sel-arrows"><button type="button" data-track="-1">‹</button><button type="button" data-track="1">›</button></div>
    </div>`);

  let trackConfigs = [];
  const vehicleCache = new Map();
  let previewTimer = 0;
  let previewToken = 0;

  const trackNow = () => trackConfigs.find(t => t.id === state.rally.trackId) || trackConfigs[0];
  const driverItems = () => {
    const list = (state.chars || []).filter(c => c.file);
    return list.length ? list : [{ id: '', name: 'Personalizado', file: null }];
  };
  const carItems = () => {
    const items = [];
    for (const p of state.presets || []) items.push({ key: 'preset:' + (p.id || p.bodyStyle), name: p.name || p.id, sub: 'Base · ' + (p.bodyStyle || p.id), color: p.color || '#168CFF' });
    for (const g of state.garage || []) items.push({ key: 'garage:' + g.id, name: g.name || g.id, sub: 'Tu garaje', color: g.color || '#FF7028' });
    if (!items.length) items.push({ key: 'preset:sports', name: 'Sports', sub: 'Base · sports', color: '#FF7028' });
    return items;
  };
  const vehicleNameFor = (key) => (carItems().find(x => x.key === key) || {}).name || 'Sports';
  const driverNameFor = () => {
    const list = driverItems();
    return (list.find(c => c.id === state.rally.driverId) || list[0] || {}).name || 'Piloto';
  };
  const bestFor = (trackId) => {
    try { return Number(localStorage.getItem(BEST_PREFIX + trackId + '_' + state.rally.classId)) || 0; } catch (e) { return 0; }
  };
  const vehicleParamsNow = async () => {
    const key = state.rally.vehicleKey || 'preset:sports';
    if (vehicleCache.has(key)) return vehicleCache.get(key);
    let params = null;
    if (key.startsWith('garage:')) {
      params = await Data.garageDesign(key.slice(7)).catch(() => null);
    } else {
      const preset = (state.presets || []).find(p => (p.id || p.bodyStyle) === key.slice(7));
      if (preset) params = { bodyStyle: preset.bodyStyle || preset.id, ...preset };
    }
    if (!params) params = { bodyStyle: 'sports', length: 4.0, width: 1.85, height: 1.05, wheelRadius: 0.42, wheelWidth: 0.34, color: '#c62828', accentColor: '#111111', rimId: 'sport', turbo: true };
    vehicleCache.set(key, params);
    return params;
  };
  const renderPreview = async () => {
    const stage = root.querySelector('#ry-preview-stage');
    const track = trackNow();
    if (!stage || !track) return;
    const token = ++previewToken;
    const params = await vehicleParamsNow();
    if (token !== previewToken) return;
    const driver = (state.chars || []).find(c => c.id === state.rally.driverId) || null;
    Preview3D.attach(stage);
    Preview3D.setScene('rally', { track, vehicleParams: params, driver }, 'ry:' + track.id + ':' + state.rally.vehicleKey + ':' + state.rally.driverId);
  };
  const schedulePreview = () => {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(renderPreview, 140);
  };
  const driverIndex = () => Math.max(0, driverItems().findIndex(c => c.id === state.rally.driverId));
  const carIndex = () => Math.max(0, carItems().findIndex(c => c.key === state.rally.vehicleKey));
  const trackIndex = () => Math.max(0, trackConfigs.findIndex(t => t.id === state.rally.trackId));

  const renderDrivers = () => {
    const box = root.querySelector('#ry-drivers');
    const list = driverItems();
    box.innerHTML = '';
    for (const c of windowAround(list, driverIndex(), 4)) {
      const b = el(`<button class="sel-thumb ${c.id === state.rally.driverId ? 'selected' : ''}" type="button">
        ${ICONS.profile}<span class="st-name">${esc(c.name)}</span>
      </button>`);
      b.addEventListener('click', () => {
        state.rally.driverType = 'character';
        state.rally.driverId = c.id;
        persist(); renderDrivers(); renderPrep(); schedulePreview();
      });
      box.appendChild(b);
    }
    root.querySelector('#ry-driver-info').innerHTML = `
      <div class="si-row"><span>Piloto</span><b>${esc(driverNameFor())}</b></div>
      <div class="si-row"><span>Tipo</span><b>GLB / PNG</b></div>`;
  };

  const renderCars = () => {
    const box = root.querySelector('#ry-cars');
    const list = carItems();
    box.innerHTML = '';
    for (const c of windowAround(list, carIndex(), 4)) {
      const b = el(`<button class="sel-thumb ${c.key === state.rally.vehicleKey ? 'selected' : ''}" type="button" style="background:linear-gradient(135deg,${c.color || '#FF7028'}55,rgba(6,10,20,.9))">
        ${ICONS.garage}<span class="st-name">${esc(c.name)}</span>
      </button>`);
      b.addEventListener('click', () => {
        state.rally.vehicleKey = c.key;
        persist(); renderCars(); renderPrep(); schedulePreview();
      });
      box.appendChild(b);
    }
  };

  const renderTrack = () => {
    const track = trackNow();
    if (!track) return;
    const stats = deriveTrackStats(track);
    root.querySelector('#ry-preview-name').textContent = track.name + ' · ' + (THEME_LABEL[track.theme] || 'circuito');
    root.querySelector('#ry-stars').innerHTML = [1, 2, 3].map(i => `<span class="${i <= Math.min(3, stats.difficulty) ? '' : 'off'}">★</span>`).join('');
    const dots = Math.min(5, Math.max(1, stats.checkpoints || stats.laps || 3));
    root.querySelector('#ry-dots').innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < dots ? 'on' : ''}"></i>`).join('');
    const best = bestFor(state.rally.trackId);
    root.querySelector('#ry-info').innerHTML = `
      <div class="si-row"><span>Distancia</span><b>${stats.lengthKm} km</b></div>
      <div class="si-row"><span>Terreno</span><b>${esc(stats.terrain)}</b></div>
      <div class="si-row"><span>Vueltas</span><b>${stats.laps}</b></div>
      <div class="si-row"><span>Dificultad</span><b>${stats.difficultyLabel}</b></div>
      <div class="si-row"><span>Mejor tiempo</span><b style="color:#ffd45f">${best ? fmtTime(best) : '—'}</b></div>`;
  };

  const renderPrep = () => {
    const prep = root.querySelector('#ry-prep');
    const track = trackNow();
    prep.innerHTML = '';
    const summary = el('<div class="summary"></div>');
    summary.appendChild(el(`<span class="lk-sum-chip">CIRCUITO <b>${esc(track ? track.name : '—')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">VEHÍCULO <b>${esc(vehicleNameFor(state.rally.vehicleKey))}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">PILOTO <b>${esc(driverNameFor())}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">CLASE <b>${CLASS_LABELS[state.rally.classId] || '150cc'}</b></span>`));
    const btn = el('<button class="lk-energy-btn" style="margin-left:auto">JUGAR</button>');
    btn.addEventListener('click', () => {
      btn.classList.add('charging');
      setTimeout(() => {
        location.href = 'rally/index.html?track=' + encodeURIComponent(state.rally.trackId)
          + '&class=' + encodeURIComponent(state.rally.classId)
          + '&vehicle=' + encodeURIComponent(state.rally.vehicleKey || '');
      }, 350);
    });
    prep.append(summary, btn);
  };

  root.querySelectorAll('[data-driver]').forEach(b => {
    b.addEventListener('click', () => {
      const list = driverItems();
      const item = list[(driverIndex() + Number(b.dataset.driver) + list.length) % list.length];
      state.rally.driverType = 'character';
      state.rally.driverId = item.id;
      persist(); renderDrivers(); renderPrep(); schedulePreview();
    });
  });
  root.querySelectorAll('[data-car]').forEach(b => {
    b.addEventListener('click', () => {
      const list = carItems();
      const item = list[(carIndex() + Number(b.dataset.car) + list.length) % list.length];
      state.rally.vehicleKey = item.key;
      persist(); renderCars(); renderPrep(); schedulePreview();
    });
  });
  root.querySelectorAll('[data-track]').forEach(b => {
    b.addEventListener('click', () => {
      if (!trackConfigs.length) return;
      const item = trackConfigs[(trackIndex() + Number(b.dataset.track) + trackConfigs.length) % trackConfigs.length];
      state.rally.trackId = item.id;
      markSeen(LS_SEEN_TRACKS, item.id);
      persist(); renderTrack(); renderPrep(); refreshRallyDot(); schedulePreview();
    });
  });
  root.querySelectorAll('[data-class]').forEach(b => {
    b.addEventListener('click', () => {
      state.rally.classId = b.dataset.class;
      persist();
      root.querySelectorAll('[data-class]').forEach(x => x.classList.toggle('on', x === b));
      renderTrack(); renderPrep();
    });
  });

  return {
    el: root,
    activate: async () => {
      try {
        if (!trackConfigs.length) trackConfigs = await Data.tracks();
        if (!state.presets) state.presets = await Data.presets();
        if (!state.garage) state.garage = await Data.garageList();
        if (!state.chars) state.chars = await Data.characters();
      } catch (e) { /* se usa lo disponible */ }
      if (trackConfigs.length && !trackConfigs.some(t => t.id === state.rally.trackId)) state.rally.trackId = trackConfigs[0].id;
      const drivers = driverItems();
      if (!drivers.some(c => c.id === state.rally.driverId)) state.rally.driverId = drivers[0] ? drivers[0].id : '';
      const cars = carItems();
      if (!cars.some(c => c.key === state.rally.vehicleKey)) state.rally.vehicleKey = cars[0].key;
      renderDrivers();
      renderCars();
      renderTrack();
      renderPrep();
      schedulePreview();
    },
    deactivate: () => {
      clearTimeout(previewTimer);
      previewToken++;
      Preview3D.detach();
    }
  };
};

function refreshRallyDot() {
  const seen = seenList(LS_SEEN_TRACKS);
  Data.tracks().then(tracks => {
    const hasNew = tracks.some(t => !seen.has(t.id));
    const sub = document.querySelector('#sub-tabs .lk-tab[data-page="rally"]');
    if (sub) {
      let dot = sub.querySelector('.dot-new');
      if (hasNew && !dot) {
        dot = document.createElement('span');
        dot.className = 'dot-new small-dot';
        sub.appendChild(dot);
      } else if (!hasNew && dot) {
        dot.remove();
      }
    }
  }).catch(() => {});
}

// ---------- Clásicos ----------
Views.clasicos = () => {
  const root = shell('JUGAR · Legado', 'Modos Clásicos', `
    <div class="lk-grid cols-3">
      <div class="lk-card hoverable" data-href="index_clasico.html">
        <span class="lk-kicker">Original</span>
        <b style="display:block;font-size:.9rem;margin:6px 0">HIKLAND Clásico</b>
        <small style="display:block;color:var(--gray-tech);font-size:.68rem">El juego de biomas, misiones y battleship.</small>
      </div>
      <div class="lk-card hoverable" data-href="player/index.html">
        <span class="lk-kicker">Libre</span>
        <b style="display:block;font-size:.9rem;margin:6px 0">Player Libre</b>
        <small style="display:block;color:var(--gray-tech);font-size:.68rem">Abre el player y carga archivos manualmente.</small>
      </div>
    </div>`);
  root.querySelectorAll('[data-href]').forEach(c => c.addEventListener('click', () => { location.href = c.dataset.href; }));
  return { el: root };
};

// ---------- Mundos ----------
Views.mundos = () => {
  const root = shell('JUGAR · Mundos', 'Mundos diseñados', `
    <p class="lk-sub" style="margin-bottom:14px">Abre un mundo de la comunidad o explora la biblioteca local.</p>
    <div class="lk-grid cols-3" id="worlds-grid"><p style="color:var(--gray-tech);font-size:.74rem">Cargando mundos...</p></div>`);
  return {
    el: root,
    activate: async () => {
      const grid = root.querySelector('#worlds-grid');
      if (grid.dataset.done) return;
      grid.dataset.done = '1';
      let worlds = [];
      try { worlds = await Data.worlds(); } catch (e) { worlds = []; }
      grid.innerHTML = '';
      for (const w of worlds) {
        const card = el(`<div class="lk-card hoverable">
          <span class="lk-kicker">Mundo</span>
          <b style="display:block;font-size:.9rem;margin:6px 0">${esc(w.name || w.id)}</b>
          <small style="display:block;color:var(--gray-tech);font-size:.66rem;min-height:30px">${esc(w.description || 'Mundo diseñado en Hikland.')}</small>
          <button class="lk-btn primary" style="margin-top:10px;width:100%">Explorar</button>
        </div>`);
        card.querySelector('button').addEventListener('click', () => {
          location.href = 'player/index.html?world=' + encodeURIComponent(w.id);
        });
        grid.appendChild(card);
      }
      const classic = el(`<div class="lk-card hoverable">
        <span class="lk-kicker">Legado</span>
        <b style="display:block;font-size:.9rem;margin:6px 0">Modos clásicos</b>
        <small style="display:block;color:var(--gray-tech);font-size:.66rem;min-height:30px">El HIKLAND original y el player libre.</small>
        <button class="lk-btn" style="margin-top:10px;width:100%">Ver clásicos</button>
      </div>`);
      classic.querySelector('button').addEventListener('click', () => navigate('clasicos'));
      grid.appendChild(classic);
      if (!worlds.length) {
        grid.insertAdjacentHTML('afterbegin', '<p style="color:var(--gray-tech);font-size:.7rem;grid-column:1/-1">Todavía no hay mundos guardados.</p>');
      }
    }
  };
};

// ---------- Logros ----------
Views.logros = () => {
  const root = shell('SISTEMA · Progreso', 'Logros y estadísticas', `
    <div class="lk-grid cols-3" id="lg-stats"><p style="color:var(--gray-tech);font-size:.74rem">Calculando progreso...</p></div>
    <div style="height:14px"></div>
    <div class="lk-grid cols-3" id="lg-achievements"></div>
    <div class="lk-reco" style="margin-top:14px" id="lg-links"></div>`);
  return {
    el: root,
    activate: async () => {
      const statsBox = root.querySelector('#lg-stats');
      if (statsBox.dataset.done) return;
      statsBox.dataset.done = '1';
      try { state.avatars = await listAvatars(); } catch (e) { state.avatars = state.avatars || []; }
      if (!state.garage) { try { state.garage = await Data.garageList(); } catch (e) { state.garage = []; } }
      if (!state.worlds) { try { state.worlds = await Data.worlds(); } catch (e) { state.worlds = []; } }
      let tracks = [];
      try { tracks = await Data.tracks(); } catch (e) { tracks = []; }
      const prof = loadProfile();
      const coins = Number(prof.draccoins) || 0;
      const avatars = (state.avatars || []).length;
      const garage = (state.garage || []).length;
      const worlds = (state.worlds || []).length;
      const seen = seenList(LS_SEEN_TRACKS).size;
      const live = readLivingWorldSummary(state.sandbox.seed || 'marcopolo');
      const stats = [
        { label: 'Pulso del Tiempo', value: live.worldClock + (live.dawnRestored ? ' ✓' : ''), color: live.dawnRestored ? '#7dffae' : '#ffd45f' },
        { label: 'Casas-Memoria', value: live.houses + ' / 12', color: '#be6eff' },
        { label: 'Obras de Barrio', value: live.projectsDone + ' / 4', color: '#48e0ff' },
        { label: 'Draccoins', value: coins, color: '#ffd45f' },
        { label: 'Oficios (Máx. Niv.)', value: 'Niv. ' + live.maxProf, color: '#7dffae' },
        { label: 'Reliquias / Circuitos', value: `${live.relics} rel. · ${seen}/${tracks.length}`, color: '#ffaa3c' }
      ];
      statsBox.innerHTML = stats.map(s => `
        <div class="lk-card">
          <span class="lk-kicker">${s.label}</span>
          <b style="display:block;font-size:1.5rem;margin-top:6px;color:${s.color}">${esc(String(s.value))}</b>
        </div>`).join('');
      const achievements = [
        { ok: live.maxProf >= 2, title: '06:56 · Maestro de Oficio', desc: 'Alcanza Nivel 2 en Minero, Herrero o Mecánico.' },
        { ok: live.houses >= 1, title: 'Escucha de Casas', desc: 'Descubre tu primera Casa-Memoria y su objeto-ancla.' },
        { ok: live.projectsDone >= 1, title: 'Constructor Comunitario', desc: 'Completa un Proyecto Cooperativo de Barrio.' },
        { ok: live.dawnRestored, title: '07:00 · Nuevo Amanecer', desc: 'Devuelve el tiempo completo a Hikland.' },
        { ok: garage > 0 || live.crafts > 0, title: 'Forja y Taller', desc: 'Forja una aleación o personaliza un vehículo.' },
        { ok: seen > 0, title: 'Corredor de Rally', desc: 'Completa o visita un circuito de rally.' }
      ];
      root.querySelector('#lg-achievements').innerHTML = achievements.map(a => `
        <div class="lk-card ${a.ok ? 'selected' : ''}">
          <span class="lk-kicker">${a.ok ? 'Desbloqueado' : 'Pendiente'}</span>
          <b style="display:block;font-size:.86rem;margin:6px 0">${a.title}</b>
          <small style="color:var(--gray-tech);font-size:.66rem">${a.desc}</small>
        </div>`).join('');
      const links = root.querySelector('#lg-links');
      links.innerHTML = '';
      for (const l of [{ label: 'Perfiles', page: 'perfiles' }, { label: 'Garaje', page: 'garaje' }, { label: 'Mundos', page: 'mundos' }]) {
        const b = el(`<button class="lk-btn">${l.label}</button>`);
        b.addEventListener('click', () => navigate(l.page));
        links.appendChild(b);
      }
    }
  };
};

// ---------- Garaje ----------
Views.garaje = () => {
  const root = shell('TALLER · Tu flota', 'Garaje & 12 Vehículos Oficiales', `
    <div class="lk-split" style="grid-template-columns: 310px 1fr;">
      <div class="lk-pane">
        <div class="lk-card">
          <span class="lk-cat-head">Mi Garaje (personalizados)</span>
          <div class="lk-cat" id="gr-list" style="margin-top:6px"></div>
        </div>
        <div class="lk-card">
          <span class="lk-cat-head">Flota Oficial (12 modelos)</span>
          <div class="lk-cat" id="gr-official" style="margin-top:6px"></div>
        </div>
      </div>
      <div class="lk-pane">
        <div class="lk-stage" id="gr-stage"><div class="stage-hint">Showroom 3D interactivo · Arrastra en el Taller para personalizar</div><div class="stage-loading" id="gr-loading">Cargando vehículos...</div></div>
        <div class="lk-card lk-info" id="gr-info"></div>
      </div>
    </div>
    <div class="lk-prep" id="gr-prep"></div>`);
  let garage = [];
  let official = [];
  const designCache = new Map();
  const allItems = () => [
    ...garage.map(g => ({ ...g, key: g.id, isOfficial: false })),
    ...official.map(p => ({ id: p.id, key: 'preset:' + p.id, name: p.name || p.id, bodyStyle: p.bodyStyle || p.id, color: p.color || '#f6b84c', turbo: !!p.turbo, maxSpeed: p.maxSpeed, capacity: p.capacity, isOfficial: true }))
  ];
  const selected = () => {
    const list = allItems();
    return list.find(g => g.key === state.garageSel) || list[0] || null;
  };

  const renderList = () => {
    const cur = selected();
    const curKey = cur ? cur.key : '';
    const box = root.querySelector('#gr-list');
    box.innerHTML = '';
    if (!garage.length) {
      box.innerHTML = '<p style="color:var(--gray-tech);font-size:.7rem">Aún no guardas diseños propios. Personaliza cualquier vehículo en el Taller 3D.</p>';
    } else {
      for (const g of garage) {
        const item = el(`<div class="lk-ticket ${g.id === curKey ? 'selected' : ''}" data-id="${esc(g.id)}">
          <div class="tt-thumb" style="background:${esc(g.color || '#f6b84c')}"></div>
          <div class="tt-body"><b>${esc(g.name || g.id)}</b><small>${esc(VEHICLE_TYPE_LABELS[g.bodyStyle] || g.bodyStyle || 'Personalizado')}</small></div>
        </div>`);
        item.addEventListener('click', () => {
          state.garageSel = g.id;
          persist();
          renderList();
          renderInfo();
          renderScene();
          renderPrep();
        });
        box.appendChild(item);
      }
    }

    const offBox = root.querySelector('#gr-official');
    offBox.innerHTML = '';
    for (const p of official) {
      const k = 'preset:' + p.id;
      const kmh = Math.round((Number(p.maxSpeed) || 34) * 3.6);
      const item = el(`<div class="lk-ticket ${k === curKey ? 'selected' : ''}" data-id="${esc(k)}">
        <div class="tt-thumb" style="background:${esc(p.color || '#3ae3d8')}"></div>
        <div class="tt-body"><b>${esc(p.name || p.id)}</b><small>${kmh} km/h · ${p.turbo ? 'Turbo' : 'Estándar'}</small></div>
      </div>`);
      item.addEventListener('click', () => {
        state.garageSel = k;
        persist();
        renderList();
        renderInfo();
        renderScene();
        renderPrep();
      });
      offBox.appendChild(item);
    }
  };
  const renderInfo = () => {
    const g = selected();
    const info = root.querySelector('#gr-info');
    if (!g) { info.innerHTML = '<p style="color:var(--gray-tech);font-size:.72rem">Sin vehículos.</p>'; return; }
    const kmh = g.maxSpeed ? Math.round(Number(g.maxSpeed) * 3.6) + ' km/h' : 'Personalizado';
    info.innerHTML = `
      <p class="lk-kicker">${g.isOfficial ? 'Flota Oficial Hikland' : 'Diseño de tu Garaje'}</p>
      <b style="font-size:1.05rem;display:block;margin:4px 0">${esc(g.name || g.id)}</b>
      <div class="stat-row"><span>Tipo</span><b>${esc(VEHICLE_TYPE_LABELS[g.bodyStyle] || g.bodyStyle || '—')}</b></div>
      <div class="stat-row"><span>Color</span><b style="color:${esc(g.color || '#fff')}">● ${esc(g.color || '—')}</b></div>
      <div class="stat-row"><span>Velocidad / Turbo</span><b>${kmh} · ${g.turbo ? 'Turbo ON' : 'Estándar'}</b></div>`;
  };
  const renderScene = async () => {
    const stage = root.querySelector('#gr-stage');
    const g = selected();
    if (!g) return;
    if (!designCache.has(g.key)) designCache.set(g.key, await Data.garageDesign(g.key).catch(() => null));
    const params = designCache.get(g.key);
    if (params) {
      Preview3D.attach(stage);
      Preview3D.setScene('vehicle', { params }, 'garage:' + g.key);
    }
  };
  const renderPrep = () => {
    const prep = root.querySelector('#gr-prep');
    prep.innerHTML = '';
    const g = selected();
    const summary = el('<div class="summary"></div>');
    summary.appendChild(el(`<span class="lk-sum-chip">VEHÍCULO <b>${esc(g ? (g.name || g.id) : '—')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">FLOTA <b>${official.length} oficiales · ${garage.length} guardados</b></span>`));
    const openTaller = el('<button class="lk-btn">Personalizar en Taller 3D</button>');
    openTaller.addEventListener('click', () => {
      if (!g) { location.href = 'taller/index.html'; return; }
      location.href = g.isOfficial
        ? ('taller/index.html?preset=' + encodeURIComponent(g.id))
        : ('taller/index.html?vehicle=' + encodeURIComponent(g.id));
    });
    const runRally = el('<button class="lk-btn accent">Correr en Rally</button>');
    runRally.addEventListener('click', () => {
      if (!g) return;
      const rv = g.isOfficial ? g.key : ('garage:' + g.id);
      location.href = 'rally/index.html?vehicle=' + encodeURIComponent(rv);
    });
    const btn = el('<button class="lk-energy-btn" style="margin-left:auto">JUGAR EN MUNDO VIVO</button>');
    btn.addEventListener('click', () => {
      if (!g) { toast('Selecciona un vehículo primero', true); return; }
      btn.classList.add('charging');
      setActiveGarageVehicle(g.key);
      setTimeout(() => {
        location.href = sandboxLaunchUrl({ vehicle: g.key });
      }, 280);
    });
    prep.append(summary, openTaller, runRally, btn);
  };
  return {
    el: root,
    activate: async () => {
      try { garage = await Data.garageList(); } catch (e) { garage = []; }
      try { official = await Data.presets(); } catch (e) { official = []; }
      state.garage = garage;
      state.presets = official;
      const loading = root.querySelector('#gr-loading');
      if (loading) loading.style.display = 'none';
      renderList();
      renderInfo();
      renderScene();
      renderPrep();
    },
    deactivate: () => { Preview3D.detach(); }
  };
};

// ---------- Perfiles ----------
function renderAvatarsBox(box, avatars, activeId, onSelect) {
  box.innerHTML = '';
  for (const a of avatars) {
    const card = el(`<div class="lk-avatar-card ${activeId === a.id ? 'selected' : ''}">
      <img src="${esc(a.url || a.path)}" alt="${esc(a.name)}">
      <div class="name">${esc(a.name)}</div>
      <div class="mini"><button data-edit="${a.id}" title="Renombrar">e</button><button data-del="${a.id}" title="Eliminar">×</button></div>
    </div>`);
    card.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      onSelect(a.id);
    });
    card.querySelector('[data-edit]').addEventListener('click', e => { e.stopPropagation(); renamePrompt(a.id); });
    card.querySelector('[data-del]').addEventListener('click', e => { e.stopPropagation(); deletePrompt(a.id); });
    box.appendChild(card);
  }
}

Views.perfiles = () => {
  const root = shell('TALLER · Identidad', 'Perfiles y Avatares', `
    <div class="lk-split" style="grid-template-columns: 320px 1fr;">
      <div class="lk-pane">
        <div class="lk-card">
          <span class="lk-kicker">Tus avatares</span>
          <div class="lk-avatar-grid" id="pf-avatars" style="margin-top:8px"></div>
          <div class="lk-reco" style="margin-top:12px">
            <button class="lk-btn primary" id="pf-create">Crear avatar</button>
            <button class="lk-btn" id="pf-template">Plantilla</button>
          </div>
          <span class="lk-kicker" style="display:block;margin-top:14px">Outfits rápidos</span>
          <div class="lk-reco" id="pf-outfits" style="margin-top:8px;flex-wrap:wrap"></div>
        </div>
      </div>
      <div class="lk-pane">
        <div class="lk-card" style="display:flex;flex-direction:column">
          <span class="lk-kicker">Vista previa</span>
          <img id="pf-preview" alt="Avatar" style="width:100%;min-height:220px;max-height:300px;object-fit:contain;image-rendering:pixelated;background:#08101e;border:1px solid var(--line);border-radius:12px;margin-top:8px" />
          <div class="lk-info" id="pf-info" style="margin-top:12px"></div>
        </div>
      </div>
    </div>
    <div class="lk-prep" id="pf-prep"></div>`);
  const box = root.querySelector('#pf-avatars');
  const previewImg = root.querySelector('#pf-preview');
  const renderInfo = () => {
    const info = root.querySelector('#pf-info');
    const a = (state.avatars || []).find(x => x.id === state.sandbox.avatarId);
    info.innerHTML = a
      ? `<p class="lk-kicker">Avatar activo</p><b style="font-size:1rem;display:block;margin:4px 0">${esc(a.name)}</b>
         <div class="stat-row"><span>ID</span><b>${esc(a.id)}</b></div>
         <div class="stat-row"><span>Modelo</span><b>${esc(a.model || 'custom')}</b></div>`
      : '<p style="color:var(--gray-tech);font-size:.72rem">Elige o crea un avatar para identificarte en el sandbox.</p>';
    previewImg.src = a ? (a.url || a.path) : '';
    previewImg.style.visibility = a ? 'visible' : 'hidden';
  };
  const renderPrep = () => {
    const prep = root.querySelector('#pf-prep');
    prep.innerHTML = '';
    const a = (state.avatars || []).find(x => x.id === state.sandbox.avatarId);
    const summary = el('<div class="summary"></div>');
    summary.appendChild(el(`<span class="lk-sum-chip">AVATAR <b>${esc(a ? a.name : 'Ninguno')}</b></span>`));
    summary.appendChild(el(`<span class="lk-sum-chip">MODO <b>SANDBOX</b></span>`));
    const btn = el('<button class="lk-energy-btn" style="margin-left:auto">JUGAR</button>');
    btn.addEventListener('click', () => {
      btn.classList.add('charging');
      setTimeout(() => { location.href = sandboxLaunchUrl({ avatarId: a ? a.id : '' }); }, 350);
    });
    prep.append(summary, btn);
  };
  const refresh = () => {
    renderAvatarsBox(box, state.avatars, state.sandbox.avatarId, id => {
      state.sandbox.avatarId = id;
      setActiveAvatarId(id);
      persist();
      refresh();
      renderInfo();
      renderPrep();
      refreshProfileChip();
    });
  };
  root.querySelector('#pf-create').addEventListener('click', openAvatarModal);
  root.querySelector('#pf-template').addEventListener('click', downloadSkinTemplate);
  const outfitsBox = root.querySelector('#pf-outfits');
  if (outfitsBox) {
    for (const outfit of OUTFITS) {
      const btn = el(`<button class="lk-btn" type="button">${esc(outfit.name)}</button>`);
      btn.addEventListener('click', async () => {
        const avatar = createOutfitAvatar(outfit);
        if (!avatar) { toast('No se pudo crear el outfit'); return; }
        try { state.avatars = await listAvatars(); } catch (e) { state.avatars = state.avatars || []; }
        state.sandbox.avatarId = avatar.id;
        setActiveAvatarId(avatar.id);
        persist();
        refresh();
        renderInfo();
        renderPrep();
        toast('Outfit "' + outfit.name + '" aplicado');
      });
      outfitsBox.appendChild(btn);
    }
  }
  return {
    el: root,
    activate: async () => {
      if (!state.avatars) {
        try { state.avatars = await listAvatars(); } catch (e) { state.avatars = []; }
      }
      refresh();
      renderInfo();
      renderPrep();
    }
  };
};

// ---------- Estado y ayuda ----------
Views.estado = () => {
  const root = shell('SISTEMA · Estado local', 'Estado y Ayuda', `
    <div class="lk-grid cols-2">
      <div class="lk-card" id="sys-state"></div>
      <div class="lk-card">
        <span class="lk-kicker">Ayuda</span>
        <div class="lk-sys-row"><span>Servir con</span><b>http://localhost (XAMPP/PHP)</b></div>
        <div class="lk-sys-row"><span>Three.js</span><b>vendorizado en libs/three</b></div>
        <div class="lk-sys-row"><span>Mandos</span><b>Gamepad API · 2 jugadores</b></div>
        <div class="lk-sys-row"><span>Núcleo Económico</span><b>Tecla 7 (Forja · Territorios · Sociedad · MMO)</b></div>
        <div class="lk-sys-row"><span>Crónica Viva</span><b>Tecla 9 (Miztli · 12 Casas-Memoria · 06:55)</b></div>
        <div class="lk-sys-row"><span>Cámaras</span><b>Tecla H (3.ª · 1.ª · Modo Dron) + Scroll Zoom</b></div>
        <div class="lk-sys-row"><span>Semillas</span><b>marcopolo / torre-roja (ciudad)</b></div>
        <div class="lk-sys-row"><span>Menús</span><b>Mando + teclado</b></div>
        <p style="color:var(--gray-tech);font-size:.68rem;margin-top:10px;line-height:1.6">DRACXGAMES · HIKLAND. Todo se ejecuta localmente: mundos, garaje, avatares y misiones viven en tu disco.</p>
      </div>
    </div>`);
  return {
    el: root,
    activate: () => {
      const box = root.querySelector('#sys-state');
      if (box.dataset.done) return;
      box.dataset.done = '1';
      const g = loadGraphics();
      const profileName = PROFILE_LABELS[profileOf(g)] || 'Personalizado';
      const prof = loadProfile();
      box.innerHTML = `
        <span class="lk-kicker">Configuración actual</span>
        <div class="lk-sys-row"><span>Perfil gráfico</span><b>${profileName}</b></div>
        <div class="lk-sys-row"><span>Sombras</span><b>${g.shadows ? 'Activadas' : 'Desactivadas'}</b></div>
        <div class="lk-sys-row"><span>Antialias</span><b>${g.antialias ? 'Sí' : 'No'}</b></div>
        <div class="lk-sys-row"><span>Partículas</span><b>${g.particles ? g.particles : 'estándar'}</b></div>
        <div class="lk-sys-row"><span>Draccoins</span><b style="color:#ffd166">⛁ ${prof.draccoins}</b></div>
        <div class="lk-sys-row"><span>Motor</span><b>THREE r152 · WebGL</b></div>
        <p style="color:var(--gray-tech);font-size:.66rem;margin-top:8px">Los ajustes gráficos se cambian dentro del juego (Esc → Gráficos).</p>`;
    }
  };
};

// ---------------------------------------------------------------------------
// Modal de avatar
// ---------------------------------------------------------------------------

function openAvatarModal() {
  let modal = $('avatar-modal');
  if (!modal) {
    modal = el(`
      <div class="lk-modal hidden" id="avatar-modal">
        <div class="panel">
          <h2>Crear avatar</h2>
          <div class="lk-field"><label>Nombre del jugador</label><input id="av-name" placeholder="Ej: Andy" autocomplete="off" /></div>
          <div class="lk-field" style="margin-top:8px"><label>Skin PNG</label><input id="av-file" type="file" accept="image/png,image/jpeg" /></div>
          <img id="av-preview" class="lk-avatar-preview" alt="Vista previa" />
          <p class="err" id="av-err"></p>
          <div class="lk-reco" style="margin-top:10px">
            <button class="lk-btn" id="av-template">Descargar plantilla</button>
            <button class="lk-btn primary" id="av-save">Guardar avatar</button>
          </div>
          <button class="lk-btn" id="av-cancel" style="margin-top:8px;width:100%">Cancelar</button>
        </div>
      </div>`);
    document.body.appendChild(modal);
    modal.querySelector('#av-cancel').addEventListener('click', () => modal.classList.add('hidden'));
    modal.querySelector('#av-template').addEventListener('click', downloadSkinTemplate);
    modal.querySelector('#av-file').addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = ev => { modal.querySelector('#av-preview').src = ev.target.result; };
      reader.readAsDataURL(f);
    });
    modal.querySelector('#av-save').addEventListener('click', async () => {
      const name = modal.querySelector('#av-name').value.trim();
      const file = modal.querySelector('#av-file').files[0];
      const err = modal.querySelector('#av-err');
      if (!name) { err.textContent = 'Escribe el nombre.'; return; }
      if (!file) { err.textContent = 'Selecciona un PNG.'; return; }
      err.textContent = 'Guardando...';
      try {
        const res = await saveAvatar({ name, file });
        state.avatars = res.avatars || state.avatars;
        if (res.avatar) {
          state.sandbox.avatarId = res.avatar.id;
          setActiveAvatarId(res.avatar.id);
          persist();
        }
        modal.classList.add('hidden');
        toast('Avatar guardado en el servidor local');
        refreshProfileChip();
      } catch (e2) {
        err.textContent = e2.message;
      }
    });
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.add('hidden'); });
  }
  modal.querySelector('#av-name').value = '';
  modal.querySelector('#av-file').value = '';
  modal.querySelector('#av-preview').removeAttribute('src');
  modal.querySelector('#av-err').textContent = '';
  modal.classList.remove('hidden');
  setTimeout(() => Nav.setFocus(modal.querySelector('#av-name')), 60);
}

function closeAvatarModal() {
  const modal = $('avatar-modal');
  if (modal) modal.classList.add('hidden');
}
function avatarModalOpen() {
  const modal = $('avatar-modal');
  return modal && !modal.classList.contains('hidden');
}

async function renamePrompt(id) {
  const a = (state.avatars || []).find(x => x.id === id);
  if (!a) return;
  const name = prompt('Nuevo nombre del avatar:', a.name);
  if (!name || !name.trim()) return;
  try {
    state.avatars = await renameAvatar(id, name.trim());
    toast('Avatar renombrado');
  } catch (e) {
    toast('No se pudo renombrar: ' + e.message, true);
  }
}
async function deletePrompt(id) {
  const a = (state.avatars || []).find(x => x.id === id);
  if (!a) return;
  if (!confirm('Eliminar el avatar "' + a.name + '"?')) return;
  try {
    state.avatars = await deleteAvatar(id);
    if (state.sandbox.avatarId === id) {
      state.sandbox.avatarId = '';
      setActiveAvatarId('');
    }
    persist();
    toast('Avatar eliminado');
  } catch (e) {
    toast('No se pudo eliminar: ' + e.message, true);
  }
}

// ---------------------------------------------------------------------------
// Topbar
// ---------------------------------------------------------------------------

function refreshProfileChip() {
  const chip = $('top-profile');
  const a = (state.avatars || []).find(x => x.id === state.sandbox.avatarId);
  if (chip) {
    chip.innerHTML = a
      ? `<img src="${esc(a.url || a.path)}" alt=""><span class="pname">${esc(a.name)}</span>`
      : `<span class="pname" style="padding-left:10px">Sin avatar</span>`;
  }
  updateCoverProfile();
}

async function refreshTopbar() {
  const php = $('chip-php');
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch('api/avatars.php?action=list', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(t);
    php.classList.toggle('online', res.ok);
    php.classList.toggle('offline', !res.ok);
    php.lastChild.textContent = res.ok ? ' PHP LOCAL OK' : ' PHP SIN RESPUESTA';
  } catch (e) {
    php.classList.remove('online');
    php.classList.add('offline');
    php.lastChild.textContent = ' PHP SIN CONEXIÓN';
  }
  const prof = loadProfile();
  const coins = $('chip-coins');
  if (coins) coins.lastChild.textContent = ' ⛁ ' + (prof.draccoins || 0);
  const live = readLivingWorldSummary(state.sandbox.seed || 'marcopolo');
  const clockChip = $('chip-clock');
  if (clockChip) {
    clockChip.classList.toggle('online', live.dawnRestored);
    clockChip.lastChild.textContent = ` ${live.worldClock}${live.dawnRestored ? ' ✓' : ''}`;
  }
  const wsrv = $('chip-world-srv');
  if (wsrv) {
    try {
      const ctrl2 = new AbortController();
      const t2 = setTimeout(() => ctrl2.abort(), 3000);
      const wid = 'hikland_' + String(state.sandbox.seed || 'marcopolo').replace(/[^a-zA-Z0-9_-]/g, '_');
      const r2 = await fetch('api/world_economy.php?worldId=' + encodeURIComponent(wid), { cache: 'no-store', signal: ctrl2.signal });
      clearTimeout(t2);
      const d2 = r2.ok ? await r2.json().catch(() => null) : null;
      const isSrvOk = !!(d2 && d2.ok && d2.world);
      wsrv.classList.toggle('online', isSrvOk);
      wsrv.classList.toggle('offline', !isSrvOk);
      const srvLabel = isSrvOk
        ? `MUNDO ONLINE · ${d2.world.playerCount || 0}`
        : 'MODO LOCAL .HIK';
      wsrv.lastChild.textContent = ' ' + srvLabel;
      const cvSrv = document.querySelector('#cv-pill-srv');
      if (cvSrv) {
        cvSrv.textContent = srvLabel;
        cvSrv.classList.toggle('teal', isSrvOk);
      }
    } catch (e) {
      wsrv.classList.remove('online');
      wsrv.lastChild.textContent = ' MODO LOCAL .HIK';
    }
  }
  try { state.avatars = await listAvatars(); } catch (e) { /* noop */ }
  refreshProfileChip();
}

// ---------------------------------------------------------------------------
// Router (2 niveles) y pestañas
// ---------------------------------------------------------------------------

const viewCache = new Map();
let activeView = null;

function findSection(id) { return SECTIONS.find(s => s.id === id) || SECTIONS[0]; }
function findPage(sectionId, pageId) {
  const sec = findSection(sectionId);
  return sec.pages.some(([p]) => p === pageId) ? pageId : sec.pages[0][0];
}

function renderTabs() {
  const main = $('main-tabs');
  main.innerHTML = '';
  for (const sec of SECTIONS) {
    const btn = el(`<button class="lk-tab ${sec.id === state.section ? 'active' : ''}" data-section="${sec.id}">${ICONS[sec.icon] || ''}<span>${sec.label}</span></button>`);
    btn.addEventListener('click', () => navigate(DEFAULT_PAGE[sec.id]));
    main.appendChild(btn);
  }
  const sub = $('sub-tabs');
  sub.innerHTML = '';
  const sec = findSection(state.section);
  for (const [page, label] of sec.pages) {
    const btn = el(`<button class="lk-tab small ${page === state.page ? 'active' : ''}" data-page="${page}">${label}</button>`);
    btn.addEventListener('click', () => navigate(page));
    sub.appendChild(btn);
  }
  refreshRallyDot();
}

function navigate(page) {
  const section = PAGE_SECTION[page] || state.section;
  state.section = section;
  state.page = findPage(section, page);
  persist();
  const hash = '#/' + state.section + '/' + state.page;
  if (location.hash !== hash) location.hash = hash;
  renderTabs();
  activateView(state.page);
}

function activateView(page) {
  const immersive = page === 'inicio' || page === 'modos' || page === 'campana' || page === 'sandbox' || page === 'rally';
  document.body.classList.toggle('cover-mode', page === 'inicio');
  document.body.classList.toggle('select-mode', page === 'modos' || page === 'campana' || page === 'sandbox' || page === 'rally');
  document.body.classList.toggle('immersive', immersive);
  if (activeView) {
    activeView.el.classList.remove('active');
    if (activeView.deactivate) activeView.deactivate();
  }
  if (!viewCache.has(page)) {
    const view = Views[page] ? Views[page]() : Views.inicio();
    viewCache.set(page, view);
    $('main').appendChild(view.el);
  }
  const view = viewCache.get(page);
  view.el.classList.add('active');
  activeView = view;
  if (view.activate) view.activate(view.el);
  // Parar el visor 3D si la vista no tiene escenario
  if (!view.el.querySelector('.lk-stage, .preview-stage')) Preview3D.stop();
  $('main').scrollTop = 0;
  Nav.autoFocus(view.el);
}

// ---------------------------------------------------------------------------
// Navegación con mando + teclado (foco espacial)
// ---------------------------------------------------------------------------

const Nav = {
  pad: null,
  focusEl: null,
  repDir: '',
  repAt: 0,
  lastY: false,
  polling: false,

  init() {
    try { this.pad = createGamepadManager(); } catch (e) { this.pad = null; }
    window.addEventListener('keydown', e => this.onKey(e));
    document.addEventListener('pointerdown', e => {
      const f = e.target.closest('.lk-ticket, .lk-avatar-card, .lk-card.hoverable, .lk-mode-tile, .lk-editor-card, .lk-btn, .lk-energy-btn, .lk-tab, .mode-card, .cover-primary, .cover-secondary button, .sel-thumb');
      if (f) this.setFocus(f, false);
    });
    const loop = () => {
      requestAnimationFrame(loop);
      this.onPad();
    };
    loop();
  },

  focusables() {
    if (avatarModalOpen()) {
      return Array.from(document.querySelectorAll('#avatar-modal button, #avatar-modal input')).filter(el => el.offsetParent !== null && !el.disabled);
    }
    const sel = '#main-tabs .lk-tab, #sub-tabs .lk-tab, #topbar button, #main .lk-ticket, #main .lk-card.hoverable, #main .lk-mode-tile, #main .lk-editor-card, #main .lk-avatar-card, #main .lk-tabs-inline button, #main .lk-btn, #main .lk-energy-btn, #main button, #main a, #main input, #main select';
    return Array.from(document.querySelectorAll(sel)).filter(el => el.offsetParent !== null && !el.disabled);
  },

  setFocus(el, scroll = true) {
    if (!el) return;
    if (this.focusEl && this.focusEl !== el) this.focusEl.classList.remove('focused');
    this.focusEl = el;
    el.classList.add('focused');
    if (scroll) {
      try { el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(false); }
    }
  },

  autoFocus(root) {
    const preferred = root.querySelector('.sel-thumb.selected') || root.querySelector('.cover-primary') || root.querySelector('.mode-card') || root.querySelector('.lk-ticket.selected') || root.querySelector('.lk-ticket') || root.querySelector('.lk-btn.primary') || root.querySelector('.lk-ticket, .lk-btn, .lk-mode-tile, .lk-card.hoverable, .lk-avatar-card, .lk-editor-card, .lk-tab.small');
    if (preferred) this.setFocus(preferred, false);
    else this.focusEl = null;
  },

  move(dx, dy) {
    const list = this.focusables();
    if (!list.length) return;
    if (!this.focusEl || !list.includes(this.focusEl)) {
      this.setFocus(list[0]);
      return;
    }
    const cur = this.focusEl.getBoundingClientRect();
    const cx = cur.left + cur.width / 2;
    const cy = cur.top + cur.height / 2;
    let best = null;
    let bestScore = Infinity;
    for (const el of list) {
      if (el === this.focusEl) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const vx = ex - cx;
      const vy = ey - cy;
      if (dy && (vy * dy <= 4 || Math.abs(vy) < 6)) continue;
      if (dx && (vx * dx <= 4 || Math.abs(vx) < 6)) continue;
      const primary = dy ? Math.abs(vy) : Math.abs(vx);
      const secondary = dy ? Math.abs(vx) : Math.abs(vy);
      const score = primary + secondary * 2.4;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) this.setFocus(best);
  },

  confirm() {
    if (this.focusEl) {
      this.focusEl.click();
    }
  },

  back() {
    if (avatarModalOpen()) { closeAvatarModal(); return; }
    if (state.page === 'modos') { navigate('inicio'); return; }
    if (state.page === 'campana' || state.page === 'sandbox' || state.page === 'multijugador' || state.page === 'rally') {
      navigate('modos');
      return;
    }
    if (state.page !== 'inicio') { navigate('inicio'); return; }
    if (history.length > 1) history.back();
    else navigate('inicio');
  },

  cycleTab(dir) {
    const sec = findSection(state.section);
    if (sec.pages.length < 2) { this.cycleSection(dir); return; }
    const idx = sec.pages.findIndex(([p]) => p === state.page);
    const next = sec.pages[(idx + dir + sec.pages.length) % sec.pages.length][0];
    navigate(next);
  },

  cycleSection(dir) {
    const idx = SECTIONS.findIndex(s => s.id === state.section);
    const next = SECTIONS[(idx + dir + SECTIONS.length) % SECTIONS.length];
    navigate(DEFAULT_PAGE[next.id]);
  },

  start() {
    const btn = document.querySelector('#main .view.active .lk-energy-btn');
    if (btn) btn.click();
  },

  onKey(e) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      if (e.key === 'Escape') { e.target.blur(); e.preventDefault(); }
      return;
    }
    switch (e.key) {
      case 'ArrowUp': this.move(0, -1); e.preventDefault(); break;
      case 'ArrowDown': this.move(0, 1); e.preventDefault(); break;
      case 'ArrowLeft': this.move(-1, 0); e.preventDefault(); break;
      case 'ArrowRight': this.move(1, 0); e.preventDefault(); break;
      case 'Enter':
      case ' ':
        this.confirm();
        e.preventDefault();
        break;
      case 'Escape':
        this.back();
        e.preventDefault();
        break;
      case 'F1':
        navigate('estado');
        e.preventDefault();
        break;
      case 'q':
      case 'Q':
        this.cycleTab(-1);
        break;
      case 'e':
      case 'E':
        this.cycleTab(1);
        break;
      case '1': navigate(DEFAULT_PAGE.jugar); break;
      case '2': navigate(DEFAULT_PAGE.taller); break;
      case '3': navigate(DEFAULT_PAGE.creadores); break;
      case '4': navigate(DEFAULT_PAGE.sistema); break;
      default: break;
    }
  },

  onPad() {
    if (!this.pad) return;
    const chip = $('chip-pad');
    let p;
    try { p = this.pad.poll(); } catch (e) { return; }
    if (chip) {
      chip.classList.toggle('online', p.connected);
      chip.classList.toggle('offline', !p.connected);
      const txt = p.connected ? ' MANDO OK' : ' MANDO';
      if (chip.lastChild && chip.lastChild.textContent !== txt) chip.lastChild.textContent = txt;
    }
    if (!p.connected) return;
    const now = performance.now();
    const ax = p.moveX || 0;
    const ay = p.moveY || 0;
    let dx = 0;
    let dy = 0;
    if (Math.abs(ax) > 0.55 || Math.abs(ay) > 0.55) {
      if (Math.abs(ax) > Math.abs(ay)) dx = Math.sign(ax);
      else dy = Math.sign(ay);
    }
    if (dx || dy) {
      const dirKey = dx + ',' + dy;
      if (this.repDir !== dirKey) {
        this.repDir = dirKey;
        this.repAt = now + 280;
        this.move(dx, dy);
      } else if (now > this.repAt) {
        this.move(dx, dy);
        this.repAt = now + 150;
      }
    } else {
      this.repDir = '';
    }
    const jp = p.justPressed || {};
    if (jp.jump) this.confirm();
    if (jp.exitVehicle) this.back();
    if (jp.refuel) this.cycleTab(-1);
    if (jp.handbrake) this.cycleTab(1);
    if (jp.pause) this.start();
    if (jp.interact) this.cycleSection(1);
    let yVal = 0;
    try { yVal = this.pad.buttonValue(3); } catch (e) { yVal = 0; }
    if (yVal > 0.5 && !this.lastY) navigate(DEFAULT_PAGE.sistema);
    this.lastY = yVal > 0.5;
  }
};

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

export function bootLauncher() {
  Particles.init();
  Nav.init();
  // El launcher siempre abre en el menú principal. El hash viejo o la última
  // página guardada no deben saltarse la portada.
  state.section = 'jugar';
  state.page = 'inicio';
  state.page = findPage(state.section, state.page);
  try {
    const cleanHash = '#/jugar/inicio';
    if (location.hash !== cleanHash) {
      history.replaceState(null, '', location.pathname + location.search + cleanHash);
    }
  } catch (e) { /* noop */ }
  window.addEventListener('hashchange', () => {
    const mm = (location.hash || '').match(/^#\/([a-z]+)(?:\/([a-z]+))?/);
    if (!mm) return;
    let sec = state.section;
    let pg = state.page;
    if (PAGE_SECTION[mm[2]] === mm[1]) { sec = mm[1]; pg = mm[2]; }
    else if (PAGE_SECTION[mm[1]]) { pg = mm[1]; sec = PAGE_SECTION[pg]; }
    if (pg !== state.page || sec !== state.section) {
      state.section = sec;
      state.page = findPage(sec, pg);
      persist();
      renderTabs();
      activateView(state.page);
    }
  });
  $('top-profile').addEventListener('click', () => navigate('perfiles'));
  $('btn-config').addEventListener('click', () => navigate('estado'));
  renderTabs();
  activateView(state.page);
  refreshTopbar();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Preview3D.stop();
    else if (activeView && activeView.el.querySelector('.lk-stage, .preview-stage')) Preview3D.resume();
  });
  window.addEventListener('resize', () => {
    Preview3D.resize();
    if (Preview3D.staticMode) Preview3D.renderOnce();
  });
}

if (typeof document !== 'undefined') {
  initAccountUI();
  startAccountRuntime();
  window.addEventListener('hikland:wallet', () => updateCoverProfile());
  window.addEventListener('hikland:account', () => updateCoverProfile());
  bootLauncher();
}

