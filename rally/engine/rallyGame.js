import * as THREE from 'three';
import { VehicleManager } from '../../player/engine/vehicles.js?v=20261217gauges';
import { createGamepadManager } from '../../player/engine/gamepad.js';
import { RallyTrack, themeFor } from './rallyTrack.js';
import { RallyWorld } from './rallyWorld.js';
import { RallyAtmosphere } from './rallyAtmosphere.js';
import { RallyCoinSystem } from './rallyCoins.js';
import { RecoveryCrane } from './rallyRecovery.js';
import { ItemBoxSystem, RALLY_ITEMS } from './rallyItems.js';
import { RallyAiDriver } from './rallyAi.js';
import { RallyEnemySystem } from './rallyEnemies.js';
import { resolveCarPair } from '../../player/engine/vehicleCollision.js';

const BEST_PREFIX = 'hikland_rally_best_';
const GAUGE_START = 135;
const GAUGE_SWEEP = 270;

function rPolar(r, deg) {
  const a = deg * Math.PI / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
}

function rArc(r, d0, d1, color, w) {
  const a = rPolar(r, d0), b = rPolar(r, d1);
  const large = (d1 - d0) > 180 ? 1 : 0;
  return '<path d="M ' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"/>';
}

function rallyTachSVG(id) {
  let ticks = '', nums = '';
  for (let v = 0; v <= 8 + 1e-6; v += 0.2) {
    const deg = GAUGE_START + (v / 8) * GAUGE_SWEEP;
    const major = Math.abs(v % 1) < 1e-6;
    const red = v >= 6.5 - 1e-6;
    if (major) {
      const p1 = rPolar(84, deg), p2 = rPolar(70, deg);
      ticks += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + (red ? '#ff2a3c' : '#f0f4f8') + '" stroke-width="' + (red ? 5 : 3.4) + '" stroke-linecap="round"/>';
      const pn = rPolar(59, deg);
      nums += '<text x="' + pn[0].toFixed(1) + '" y="' + pn[1].toFixed(1) + '" fill="' + (red ? '#ff2a3c' : '#f0f4f8') + '" font-size="13" font-family="Segoe UI, system-ui, sans-serif" font-weight="700" text-anchor="middle" dominant-baseline="central">' + Math.round(v) + '</text>';
    } else {
      const p1 = rPolar(80, deg), p2 = rPolar(71, deg);
      ticks += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + (red ? '#ff2a3c' : '#aebdd6') + '" stroke-width="' + (red ? 3 : 1.6) + '" stroke-linecap="round"/>';
    }
  }
  return [
    '<defs>',
    '<radialGradient id="' + id + '-bezel" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#7d8898"/><stop offset="45%" stop-color="#2a303a"/><stop offset="100%" stop-color="#0d0f12"/></radialGradient>',
    '<radialGradient id="' + id + '-face" cx="50%" cy="42%" r="70%"><stop offset="0%" stop-color="#161a22"/><stop offset="70%" stop-color="#0d0f12"/><stop offset="100%" stop-color="#07090d"/></radialGradient>',
    '<linearGradient id="' + id + '-needle" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff2a3c"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>',
    '<linearGradient id="' + id + '-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff" stop-opacity=".10"/><stop offset="45%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#fff" stop-opacity=".04"/></linearGradient>',
    '</defs>',
    '<circle cx="100" cy="100" r="97" fill="url(#' + id + '-bezel)"/>',
    '<circle cx="100" cy="100" r="90" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.5"/>',
    '<circle cx="100" cy="100" r="83" fill="url(#' + id + '-face)"/>',
    '<circle cx="100" cy="100" r="83" fill="none" stroke="#3a4353" stroke-width="1"/>',
    rArc(76, GAUGE_START + (6.5 / 8) * GAUGE_SWEEP, GAUGE_START + GAUGE_SWEEP, '#ff2a3c', 7),
    '<g>' + ticks + '</g>',
    '<g>' + nums + '</g>',
    '<g class="needle" id="' + id + '-needle" transform="rotate(-135 100 100)" style="filter: drop-shadow(0 3px 4px rgba(0,0,0,.65)) drop-shadow(0 0 6px rgba(255,42,60,.35))">',
    '<path d="M 100 96 L 96.2 100 L 100 124 L 103.8 100 Z" fill="#0d0f12" stroke="#000" stroke-width=".6"/>',
    '<path d="M 100 92 L 97 100 L 100 120 L 103 100 Z" fill="url(#' + id + '-needle)" opacity=".95"/>',
    '</g>',
    '<circle cx="100" cy="100" r="8" fill="#0d0f12" stroke="#5a667a" stroke-width="1.2"/>',
    '<circle cx="100" cy="100" r="3" fill="#ff2a3c" opacity=".85"/>',
    '<circle cx="100" cy="100" r="83" fill="url(#' + id + '-glass)"/>'
  ].join('');
}

function formatTime(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  const cents = Math.floor((total % 1) * 100);
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '.' + String(cents).padStart(2, '0');
}

const ICON_SVG = {
  turbo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',
  superturbo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 5 12h4l-1 6 4-5"/><path d="M17 6 10 16h4l-1 6 5-6"/></svg>',
  oil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3.2 4 6 7.2 6 10.4A6 6 0 0 1 6 13.4C6 10.2 8.8 7 12 3z"/><path d="M9.5 13.5a2.6 2.6 0 0 0 2.5 2.5"/></svg>',
  ray: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h5"/><path d="M15 12h5"/><path d="M12 4v3"/><path d="M12 17v3"/><path d="m6.3 6.3 2.1 2.1"/><path d="m15.6 15.6 2.1 2.1"/><circle cx="12" cy="12" r="2.4"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  hook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8a4 4 0 0 0 8 0"/><path d="m17 8 3 3 3-3"/><path d="M9 3h6"/></svg>',
  monster: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.4"/><path d="M12 4v3.6M12 16.4V20M4 12h3.6M16.4 12H20"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5.4c0 4.2 2.8 7.4 7 9.6 4.2-2.2 7-5.4 7-9.6V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  projectile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 18 6"/><path d="m13 6 5 5"/><path d="M18 3v3h3"/><path d="M5 15v4h4"/></svg>',
  magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4v7a7 7 0 0 0 14 0V4"/><path d="M5 4h4v7a2 2 0 0 0 4 0V4h4v7a6 6 0 0 1-12 0z"/><path d="M5 10h4M15 10h4"/></svg>'
};


export class RallyGame {
  constructor(options) {
    this.canvas = options.canvas;
    this.trackConfig = options.trackConfig;
    this.presets = options.presets || [];
    this.playerCount = options.playerCount === 2 ? 2 : 1;
    this.playerSpecs = Array.isArray(options.playerSpecs) ? options.playerSpecs : [];
    this.classId = options.classId || '150';
    this.classConfig = options.classConfig || { maxSpeed: 44, accel: 22, brake: 30, turn: 1.95 };
    this.npcCount = Math.max(0, Number(options.npcCount) || 0);
    this.npcNames = Array.isArray(options.npcNames) ? options.npcNames : [];
    this.npcColors = Array.isArray(options.npcColors) ? options.npcColors : [];
    this.gridConfig = options.grid || { rowSpacing: 6, columnOffset: 3.4 };
    this.padIndices = Array.isArray(options.padIndices) ? options.padIndices : [];
    this.recoveryConfig = {
      graceSeconds: 2.2,
      animationSeconds: 2,
      penaltySeconds: 3,
      fallDepth: 12,
      ...(options.trackConfig && options.trackConfig.recovery ? options.trackConfig.recovery : {})
    };
    this.onFinish = options.onFinish || (() => {});
    this.onPause = options.onPause || (() => {});
    this.onCelebrate = options.onCelebrate || (() => {});
    this.firstFinisher = null;
    this.keys = {};
    this.touch = { throttle: 0, steer: 0, brake: false, turbo: false };
    this.players = [];
    this.humans = [];
    this.cameras = [];
    this.padStates = [];
    this.countdown = 3;
    this.started = false;
    this.finished = false;
    this.paused = false;
    this.time = 0;
    this.message = '';
    this.messageUntil = 0;
    this.disposed = false;
    this._hudEls = new Map();
    this._hudCache = new Map();
    this.initRenderer();
    this.initInput();
    this.initWorld();
    this.initHudRefs();
    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  initHudRefs() {
    for (const n of [1, 2]) {
      const slot = this.hudEl('rally-p' + n + '-slot');
      if (slot) slot.addEventListener('animationend', () => slot.classList.remove('use'));
    }
  }

  hudEl(id) {
    let el = this._hudEls.get(id);
    if (el === undefined) {
      el = document.getElementById(id);
      this._hudEls.set(id, el);
    }
    return el;
  }

  setHudText(id, value) {
    const v = String(value);
    if (this._hudCache.get(id) === v) return;
    this._hudCache.set(id, v);
    const el = this.hudEl(id);
    if (el) el.textContent = v;
  }

  setHudWidth(id, pct) {
    const v = (Math.max(0, Math.min(100, Number(pct) || 0))).toFixed(1);
    if (this._hudCache.get(id) === v) return;
    this._hudCache.set(id, v);
    const el = this.hudEl(id);
    if (el) el.style.width = v + '%';
  }

  setHudClass(id, cls, on) {
    const key = id + ':' + cls;
    const next = !!on;
    if (this._hudCache.get(key) === next) return;
    this._hudCache.set(key, next);
    const el = this.hudEl(id);
    if (el) el.classList.toggle(cls, next);
  }

  buildRallyGauge(n) {
    const key = 'gauge' + n;
    if (this._hudCache.get(key)) return;
    this._hudCache.set(key, true);
    const svg = this.hudEl('rally-p' + n + '-tach');
    if (svg) svg.innerHTML = rallyTachSVG('rp' + n + 'tach');
    const fuel = this.hudEl('rally-p' + n + '-fuel');
    if (fuel) {
      fuel.innerHTML = '';
      for (let i = 0; i < 8; i++) fuel.appendChild(document.createElement('i'));
    }
  }

  setRallyNeedle(n, ratio) {
    const el = document.getElementById('rp' + n + 'tach-needle');
    if (!el) return;
    const r = Math.max(0, Math.min(1, ratio || 0));
    const deg = GAUGE_START + r * GAUGE_SWEEP;
    const t = 'rotate(' + (deg - 270) + ' 100 100)';
    if (el.getAttribute('transform') !== t) el.setAttribute('transform', t);
  }

  setRallyFuel(n, ratio) {
    const fuel = this.hudEl('rally-p' + n + '-fuel');
    if (!fuel) return;
    const segs = fuel.children;
    const lit = Math.round(Math.max(0, Math.min(1, ratio || 0)) * segs.length);
    const key = 'fuel' + n + ':' + lit;
    if (this._hudCache.get(key)) return;
    this._hudCache.set(key, true);
    for (let i = 0; i < segs.length; i++) {
      segs[i].classList.toggle('lit', i < lit);
      segs[i].classList.toggle('warn', i < lit && lit <= 2);
      segs[i].classList.toggle('crit', i < lit && lit <= 1);
    }
  }

  pulseSlot(n) {
    const slot = this.hudEl('rally-p' + n + '-slot');
    if (!slot) return;
    slot.classList.remove('use');
    void slot.offsetWidth;
    slot.classList.add('use');
  }

  activeEffect(player) {
    const list = [
      { id: 'star', t: player.starTime, max: 5, color: '#ffd166' },
      { id: 'shield', t: player.shieldTime, max: 4, color: '#7dffae' },
      { id: 'magnet', t: player.magnetTime, max: 6, color: '#a78bfa' },
      { id: 'giant', t: player.giantTime, max: 10, color: '#8dff9e' },
      { id: 'boost', t: player.boostTime, max: 5, color: '#ff9d2d' },
      { id: 'slow', t: player.slowTime, max: 2.5, color: '#ff7b70' },
      { id: 'freeze', t: player.freezeTime, max: 1.4, color: '#8de7ff' },
      { id: 'stun', t: player.enemyStunTime, max: Math.max(1, player.enemyStunMax || 3), color: '#ff6b4a' }
    ];
    for (const effect of list) {
      if (effect.t > 0) {
        return { id: effect.id, ratio: Math.max(0, Math.min(1, effect.t / effect.max)), color: effect.color };
      }
    }
    return null;
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
  }

  initInput() {
    this.gamepads = [];
    if (this.playerCount === 2) {
      for (const index of this.padIndices.slice(0, 2)) {
        this.gamepads.push(createGamepadManager({ padIndex: index }));
      }
    } else {
      this.gamepads.push(createGamepadManager());
    }
    this._onKeyDown = (event) => {
      this.keys[event.code] = true;
      if (event.code === 'Escape') {
        event.preventDefault();
        this.setPaused(!this.paused);
      }
      if (event.code === 'KeyR' && !this.finished && this.players[0]) {
        event.preventDefault();
        this.resetToCheckpoint(this.players[0]);
      }
      if (event.code === 'KeyE' && this.started && !this.paused && !this.finished && this.players[0]) {
        event.preventDefault();
        this.useItem(this.players[0]);
      }
    };
    this._onKeyUp = (event) => { this.keys[event.code] = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  gridPose(index) {
    const start = this.track.startPose();
    const human = index < this.playerCount;
    let row;
    let col;
    if (human) {
      row = 0;
      col = this.playerCount === 1 ? 0 : index;
    } else {
      const n = index - this.playerCount;
      row = 1 + Math.floor(n / 2);
      col = n % 2;
    }
    const lateral = col === 0
      ? (this.playerCount === 1 && human ? 0 : -this.gridConfig.columnOffset)
      : this.gridConfig.columnOffset;
    return {
      x: start.x - start.sample.tx * row * this.gridConfig.rowSpacing + start.sample.nx * lateral,
      z: start.z - start.sample.tz * row * this.gridConfig.rowSpacing + start.sample.nz * lateral,
      y: this.track.heightAt(
        start.x - start.sample.tx * row * this.gridConfig.rowSpacing + start.sample.nx * lateral,
        start.z - start.sample.tz * row * this.gridConfig.rowSpacing + start.sample.nz * lateral
      ),
      angle: start.angle
    };
  }

  makeRacer(spec, index, isHuman) {
    const fallbackPreset = {
      id: 'sports', name: 'Deportivo', bodyStyle: 'sports', maxSpeed: 44, accel: 20, brake: 28, turn: 1.8,
      color: '#c62828', wheelRadius: 0.42, wheelWidth: 0.34
    };
    const preset = this.presets.find(p => p.id === spec.presetId)
      || this.presets.find(p => p.bodyStyle === spec.presetId)
      || this.presets[0]
      || fallbackPreset;
    const pose = this.gridPose(index);
    let car;
    if (spec.design) {
      car = this.vehicles.spawnCustom(spec.design, pose.x, pose.z, pose.angle, 'rally', 0.03);
    } else {
      car = this.vehicles.spawnParked({
        x: pose.x,
        z: pose.z,
        angle: pose.angle,
        preset: preset.id,
        chunkKey: 'rally',
        y: 0.03,
        color: spec.color || preset.color
      }, 'rally');
    }
    car.parked = false;
    car.stolen = true;
    car.vy = 0;
    car.onGround = true;
    car.fuel = car.capacity;
    car.turboInstalled = true;
    car.preset = {
      ...car.preset,
      maxSpeed: this.classConfig.maxSpeed,
      accel: this.classConfig.accel,
      brake: this.classConfig.brake,
      turn: this.classConfig.turn,
      name: spec.carName || car.preset.name
    };
    const style = car.params.bodyStyle || preset.bodyStyle || preset.id;
    if (style === 'avioneta' || style === 'nimfuzz' || style === 'jetski') {
      car.flight = false;
      car.params.flight = false;
      car.preset.flight = false;
      car.y = 0;
    }
    car.group.position.set(pose.x, pose.y + 0.03, pose.z);
    car.group.rotation.y = pose.angle;
    car.displayName = spec.carName || car.preset.name;
    const camera = isHuman ? new THREE.PerspectiveCamera(64, 1, 0.1, 900) : null;
    if (camera) {
      camera.position.set(pose.x, pose.y + 8, pose.z - 12);
      this.cameras.push(camera);
    }
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.08, 5, 22),
      new THREE.MeshBasicMaterial({ color: isHuman ? 0xffd166 : 0x8df4ff, transparent: true, opacity: 0.72, depthWrite: false })
    );
    aura.rotation.x = Math.PI / 2;
    aura.visible = false;
    this.scene.add(aura);
    const racer = {
      slot: index,
      car,
      camera,
      aura,
      isHuman,
      isNpc: !isHuman,
      name: spec.name || (isHuman ? 'Jugador ' + (index + 1) : 'Rally Bot ' + index),
      color: spec.color || '#ffd166',
      vehicleName: car.displayName,
      isLeader: false,
      item: null,
      boostTime: 0,
      starTime: 0,
      shieldTime: 0,
      magnetTime: 0,
      slowTime: 0,
      freezeTime: 0,
      enemyStunTime: 0,
      enemyStunMax: 0,
      giantTime: 0,
      coins: 0,
      nextCheckpoint: 0,
      completedLaps: 0,
      finished: false,
      finishTime: 0,
      offTrack: false,
      offTrackTime: 0,
      penalty: 0,
      recovery: null,
      crane: new RecoveryCrane(this.scene, {
        color: isHuman ? (index === 0 ? '#ffd166' : '#8de7ff') : '#ffb15c',
        duration: this.recoveryConfig.animationSeconds
      }),
      progress: 0,
      cameraReady: false,
      cameraDesired: new THREE.Vector3(pose.x, pose.y + 2, pose.z),
      cameraTarget: new THREE.Vector3(pose.x, pose.y + 2, pose.z),
      ai: null
    };
    if (!isHuman) {
      racer.ai = new RallyAiDriver(racer, this.track, { skill: 0.78 + Math.random() * 0.18 });
    }
    this.players.push(racer);
    if (isHuman) this.humans.push(racer);
    return racer;
  }

  npcSpec(index) {
    const preset = this.presets[Math.floor(Math.random() * Math.max(1, this.presets.length))] || null;
    return {
      name: this.npcNames[index] || ('Rally Bot ' + (index + 1)),
      presetId: preset ? preset.id : 'sports',
      design: null,
      carName: preset ? preset.name : 'Rally Bot',
      color: this.npcColors[index % Math.max(1, this.npcColors.length)] || '#ffb15c'
    };
  }

  initWorld() {
    const theme = themeFor(this.trackConfig.theme);
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog, 120, 620);
    this.hemi = new THREE.HemisphereLight(theme.ambient, theme.hemiGround || 0x101018, theme.ambientIntensity);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(theme.sun, theme.sunIntensity);
    this.sun.position.set(120, 180, 80);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 500;
    this.sun.shadow.camera.left = -180;
    this.sun.shadow.camera.right = 180;
    this.sun.shadow.camera.top = 180;
    this.sun.shadow.camera.bottom = -180;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.track = new RallyTrack(this.scene, this.trackConfig);
    this.atmosphere = new RallyAtmosphere(this.scene, this.track);
    this.coins = new RallyCoinSystem(this.scene, this.track);
    this.projectiles = [];
    this.world = new RallyWorld(this.track);
    this.itemBoxes = new ItemBoxSystem(this.scene, this.track, {
      enableClusters: this.playerCount > 1 || this.npcCount > 0
    });
    this.enemies = new RallyEnemySystem(this.scene, this.track, this.trackConfig, {
      onHit: (enemy, player) => {
        this.showMessage('¡' + enemy.label + '! P' + (player.slot + 1) + ' frenado ' + enemy.stunTime + ' s', 1.9);
      }
    });
    this.oilSlicks = [];
    this.beams = [];
    this.vehicles = new VehicleManager(this.scene, this.presets, {});
    this.checkpointRadius = Math.max(9, this.track.width * 0.8);
    const fallbackSpec = {
      name: 'Jugador 1',
      presetId: 'sports',
      design: null,
      carName: 'Deportivo',
      color: '#c62828'
    };
    const humanSpecs = this.playerCount === 2
      ? [this.playerSpecs[0] || fallbackSpec, this.playerSpecs[1] || { ...fallbackSpec, name: 'Jugador 2', color: '#2f8fd8' }]
      : [this.playerSpecs[0] || fallbackSpec];
    for (let i = 0; i < humanSpecs.length; i++) this.makeRacer(humanSpecs[i], i, true);
    for (let i = 0; i < this.npcCount; i++) this.makeRacer(this.npcSpec(i), this.playerCount + i, false);
    const trackName = document.getElementById('rally-track-name');
    if (trackName) {
      const suffix = (this.playerCount === 2 ? ' · P1' : '') + (this.npcCount ? ' · ' + this.npcCount + ' NPC' : '');
      trackName.textContent = this.trackConfig.name + ' · ' + this.classId + 'cc' + suffix;
    }
    this.countdown = 3;
    this.countdownEndsAt = performance.now() + 3000;
    this.clock.getDelta();
  }

  resize() {
    const parent = this.canvas.parentElement || this.canvas;
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    for (const camera of this.cameras) {
      camera.aspect = this.playerCount === 2 ? (width / 2) / height : width / height;
      camera.updateProjectionMatrix();
    }
  }

  setPaused(paused) {
    if (this.finished) return;
    this.paused = !!paused;
    if (this.paused) this.clearTouchInput();
    this.onPause(this.paused);
    if (!this.paused) this.clock.getDelta();
  }

  checkpointTarget(player) {
    const cp = player.nextCheckpoint > 0 && this.track.checkpoints[player.nextCheckpoint - 1]
      ? this.track.checkpoints[player.nextCheckpoint - 1]
      : this.track.startPose();
    const sample = cp.sample || cp;
    const angle = sample.angle || this.track.startPose().angle;
    const target = {
      x: sample.x + (sample.tx || 0) * 2.4,
      z: sample.z + (sample.tz || 0) * 2.4,
      y: this.track.heightAt(
        sample.x + (sample.tx || 0) * 2.4,
        sample.z + (sample.tz || 0) * 2.4
      ),
      angle
    };
    for (const other of this.players) {
      if (other === player || !other.car) continue;
      if (Math.hypot(other.car.x - target.x, other.car.z - target.z) > 4.5) continue;
      target.x += (sample.nx || 1) * 3.6;
      target.z += (sample.nz || 0) * 3.6;
    }
    return target;
  }

  resetToCheckpoint(player) {
    if (!player || player.finished || !this.track || player.recovery) return;
    const target = this.checkpointTarget(player);
    player.car.x = target.x;
    player.car.z = target.z;
    player.car.angle = target.angle;
    player.car.speed = 0;
    player.car.knockX = 0;
    player.car.knockZ = 0;
    player.car.vy = 0;
    player.car.onGround = true;
    player.car.group.position.set(player.car.x, target.y + 0.03, player.car.z);
    player.car.group.rotation.y = target.angle;
    player.offTrackTime = 0;
    player.offTrack = false;
    player.penalty += this.recoveryConfig.penaltySeconds;
    this.showMessage('P' + (player.slot + 1) + ' recuperado · +' + this.recoveryConfig.penaltySeconds + ' s');
  }

  startRecovery(player) {
    if (!player || player.finished || player.recovery) return;
    const target = this.checkpointTarget(player);
    player.recovery = { target };
    player.car.speed = 0;
    player.car.knockX = 0;
    player.car.knockZ = 0;
    player.crane.start(player, target);
    this.showMessage('P' + (player.slot + 1) + ' · grúa en camino', 2);
  }

  finishRecovery(player) {
    if (!player || !player.recovery) return;
    const target = player.recovery.target;
    player.car.x = target.x;
    player.car.z = target.z;
    player.car.angle = target.angle;
    player.car.speed = 0;
    player.car.knockX = 0;
    player.car.knockZ = 0;
    player.car.vy = 0;
    player.car.onGround = true;
    player.car.group.position.set(target.x, target.y + 0.03, target.z);
    player.car.group.rotation.y = target.angle;
    player.crane.stop();
    player.recovery = null;
    player.offTrackTime = 0;
    player.offTrack = false;
    player.penalty += this.recoveryConfig.penaltySeconds;
    this.showMessage('P' + (player.slot + 1) + ' recuperado · +' + this.recoveryConfig.penaltySeconds + ' s', 2.2);
  }

  resolveRacerContacts() {
    for (let i = 0; i < this.players.length; i++) {
      const a = this.players[i];
      if (!a.car || a.finished || a.recovery) continue;
      for (let j = i + 1; j < this.players.length; j++) {
        const b = this.players[j];
        if (!b.car || b.finished || b.recovery) continue;
        const contact = resolveCarPair(a.car, b.car);
        if (!contact) continue;
        if (Math.abs(a.car.speed) < 1.2) a.car.speed = -2.2;
        if (Math.abs(b.car.speed) < 1.2) b.car.speed = -2.2;
        a.car.knockX -= contact.normal.x * 0.8;
        a.car.knockZ -= contact.normal.z * 0.8;
        b.car.knockX += contact.normal.x * 0.8;
        b.car.knockZ += contact.normal.z * 0.8;
        a.car.group.position.x = a.car.x;
        a.car.group.position.z = a.car.z;
        b.car.group.position.x = b.car.x;
        b.car.group.position.z = b.car.z;
      }
    }
  }

  findTarget(player) {
    let best = null;
    let bestDistance = 45;
    const forwardX = Math.sin(player.car.angle);
    const forwardZ = Math.cos(player.car.angle);
    for (const other of this.players) {
      if (other === player || other.finished) continue;
      const dx = other.car.x - player.car.x;
      const dz = other.car.z - player.car.z;
      const distance = Math.hypot(dx, dz);
      if (distance > bestDistance) continue;
      if (dx * forwardX + dz * forwardZ < 0) continue;
      best = other;
      bestDistance = distance;
    }
    return best;
  }

  spawnOil(player) {
    const car = player.car;
    const x = car.x - Math.sin(car.angle) * 2.6;
    const z = car.z - Math.cos(car.angle) * 2.6;
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 22),
      new THREE.MeshBasicMaterial({ color: 0x15110d, transparent: true, opacity: 0.76, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.08, z);
    this.scene.add(mesh);
    this.oilSlicks.push({ mesh, x, z, life: 12, owner: player.slot, hits: new Set() });
  }

  spawnBeam(from, to, color) {
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(from.car.x, from.car.group.position.y + 1.2, from.car.z),
      new THREE.Vector3(to.car.x, to.car.group.position.y + 0.9, to.car.z)
    ]);
    const line = new THREE.Line(geometry, material);
    this.scene.add(line);
    this.beams.push({ line, life: 0.42 });
  }

  useItem(player) {
    if (!player || !player.item || player.finished || player.recovery || this.paused || this.finished) return false;
    const itemId = player.item;
    const def = RALLY_ITEMS[itemId] || RALLY_ITEMS.turbo;
    if (itemId === 'ray' || itemId === 'hook') {
      const target = this.findTarget(player);
      if (!target) {
        this.showMessage('Sin rival delante', 1.4);
        return false;
      }
      if (target.starTime > 0 || target.shieldTime > 0) {
        this.showMessage('El rival es inmune', 1.4);
        return false;
      }
      if (itemId === 'ray') {
        target.slowTime = Math.max(target.slowTime, 2.5);
        this.spawnBeam(player, target, 0x8de7ff);
        this.showMessage('P' + (player.slot + 1) + ' · rayo desestabilizador', 1.4);
      } else {
        target.freezeTime = Math.max(target.freezeTime, 1.4);
        target.car.speed = 0;
        this.spawnBeam(player, target, 0xff5fd7);
        this.showMessage('P' + (player.slot + 1) + ' · gancho paralizante', 1.4);
      }
    } else if (itemId === 'oil') {
      this.spawnOil(player);
      this.showMessage('P' + (player.slot + 1) + ' · aceite derramado', 1.4);
    } else if (itemId === 'star') {
      player.starTime = 5;
      player.boostTime = Math.max(player.boostTime, 5);
      player.slowTime = 0;
      player.freezeTime = 0;
      this.showMessage('P' + (player.slot + 1) + ' · estrella de poder', 1.4);
    } else if (itemId === 'shield') {
      player.shieldTime = Math.max(player.shieldTime, def.duration || 4);
      this.showMessage('P' + (player.slot + 1) + ' · escudo activado', 1.4);
    } else if (itemId === 'projectile') {
      this.spawnProjectile(player);
      this.showMessage('P' + (player.slot + 1) + ' · proyectil lanzado', 1.4);
    } else if (itemId === 'magnet') {
      player.magnetTime = Math.max(player.magnetTime, def.duration || 6);
      this.showMessage('P' + (player.slot + 1) + ' · imán de monedas', 1.4);
    } else if (itemId === 'monster') {
      const broom = player.car.preset && (player.car.preset.bodyStyle === 'avioneta' || player.car.preset.id === 'avioneta' || player.car.preset.bodyStyle === 'nimfuzz' || player.car.preset.id === 'nimfuzz');
      if (broom) {
        player.boostTime = Math.max(player.boostTime, 4);
        this.showMessage('P' + (player.slot + 1) + ' · súper turbo aéreo', 1.4);
      } else {
        player.giantTime = 10;
        this.showMessage('P' + (player.slot + 1) + ' · llantas gigantes', 1.4);
      }
    } else {
      player.boostTime = Math.max(player.boostTime, def.duration || 2.5);
      this.showMessage('P' + (player.slot + 1) + ' · turbo', 1.4);
    }
    player.item = null;
    this.pulseSlot(player.slot + 1);
    this.updateHud();
    return true;
  }

  updateItemEffects(player, dt) {
    if (player.boostTime > 0) player.boostTime = Math.max(0, player.boostTime - dt);
    if (player.starTime > 0) player.starTime = Math.max(0, player.starTime - dt);
    if (player.shieldTime > 0) player.shieldTime = Math.max(0, player.shieldTime - dt);
    if (player.magnetTime > 0) player.magnetTime = Math.max(0, player.magnetTime - dt);
    if (player.slowTime > 0) player.slowTime = Math.max(0, player.slowTime - dt);
    if (player.giantTime > 0) player.giantTime = Math.max(0, player.giantTime - dt);
    if (player.freezeTime > 0) player.freezeTime = Math.max(0, player.freezeTime - dt);
    if (player.enemyStunTime > 0) player.enemyStunTime = Math.max(0, player.enemyStunTime - dt);
    if (player.starTime > 0 || player.shieldTime > 0) {
      player.slowTime = 0;
      player.freezeTime = 0;
      player.enemyStunTime = 0;
    }
    if (player.aura) {
      player.aura.visible = player.starTime > 0 || player.shieldTime > 0;
      if (player.aura.visible) {
        player.aura.material.color.set(player.starTime > 0 ? 0xffd166 : 0x7dffae);
        player.aura.position.set(player.car.x, player.car.group.position.y + 0.75, player.car.z);
        player.aura.rotation.z += dt * 2.8;
        player.aura.scale.setScalar(1 + Math.sin(performance.now() * 0.006) * 0.08);
      }
    }
    const wheelScale = player.giantTime > 0 ? 1.32 : 1;
    for (const wheel of player.car.wheels || []) {
      if (wheel && wheel.scale) wheel.scale.setScalar(wheelScale);
    }
  }

  updateOilSlicks(dt) {
    for (let i = this.oilSlicks.length - 1; i >= 0; i--) {
      const oil = this.oilSlicks[i];
      oil.life -= dt;
      oil.mesh.material.opacity = Math.max(0, Math.min(0.76, oil.life * 0.08));
      if (oil.life <= 0) {
        this.scene.remove(oil.mesh);
        oil.mesh.geometry.dispose();
        oil.mesh.material.dispose();
        this.oilSlicks.splice(i, 1);
        continue;
      }
      for (const player of this.players) {
        if (player.slot === oil.owner || player.finished || player.starTime > 0 || player.shieldTime > 0 || player.giantTime > 0) continue;
        if (oil.hits.has(player.slot)) continue;
        if (Math.hypot(player.car.x - oil.x, player.car.z - oil.z) > 2.2) continue;
        oil.hits.add(player.slot);
        player.slowTime = Math.max(player.slowTime, 2.0);
        player.car.speed *= 0.45;
        this.showMessage('P' + (player.slot + 1) + ' · derrape por aceite', 1.2);
      }
    }
  }

  spawnProjectile(player) {
    if (!player || !player.car || this.projectiles.length >= 12) return;
    const car = player.car;
    const fx = Math.sin(car.angle);
    const fz = Math.cos(car.angle);
    const x = car.x + fx * 2.4;
    const z = car.z + fz * 2.4;
    const y = this.track.heightAt(x, z) + 0.9;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xff8a5c, emissive: 0xff5a20, emissiveIntensity: 1.2, roughness: 0.3 })
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    this.scene.add(mesh);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffb15c, transparent: true, opacity: 0.35, depthWrite: false })
    );
    glow.position.set(x, y, z);
    this.scene.add(glow);
    this.projectiles.push({ mesh, glow, x, z, fx, fz, owner: player.slot, life: 3, speed: 38 });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.fx * proj.speed * dt;
      proj.z += proj.fz * proj.speed * dt;
      const nearest = this.track.nearest(proj.x, proj.z);
      const y = nearest.onTrack && nearest.sample
        ? nearest.sample.y
        : this.track.heightAt(proj.x, proj.z);
      proj.mesh.position.set(proj.x, y + 0.9, proj.z);
      proj.glow.position.copy(proj.mesh.position);
      proj.glow.scale.setScalar(1 + Math.sin(performance.now() * 0.02) * 0.15);
      let dead = proj.life <= 0 || (!nearest.onTrack && nearest.distance > this.track.width * 0.75 + 4);
      if (!dead) {
        for (const player of this.players) {
          if (player.slot === proj.owner || player.finished || player.recovery || player.starTime > 0 || player.shieldTime > 0) continue;
          if (Math.hypot(player.car.x - proj.x, player.car.z - proj.z) < 1.7) {
            player.slowTime = Math.max(player.slowTime, 2.4);
            player.car.knockX += proj.fx * 2.4;
            player.car.knockZ += proj.fz * 2.4;
            player.car.speed *= 0.6;
            this.showMessage(player.name + ' golpeado por proyectil', 1.4);
            dead = true;
            break;
          }
        }
      }
      if (dead) {
        this.scene.remove(proj.mesh);
        this.scene.remove(proj.glow);
        proj.mesh.geometry.dispose();
        proj.mesh.material.dispose();
        proj.glow.geometry.dispose();
        proj.glow.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  updateBeams(dt) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const beam = this.beams[i];
      beam.life -= dt;
      beam.line.material.opacity = Math.max(0, beam.life / 0.42);
      if (beam.life <= 0) {
        this.scene.remove(beam.line);
        beam.line.geometry.dispose();
        beam.line.material.dispose();
        this.beams.splice(i, 1);
      }
    }
  }

  formatTime(seconds) { return formatTime(seconds); }

  showMessage(text, seconds = 2) {
    this.message = text;
    this.messageUntil = performance.now() + seconds * 1000;
    const el = document.getElementById('rally-message');
    if (el) {
      el.textContent = text;
      el.classList.add('show');
    }
  }

  pollPads() {
    this.padStates = this.gamepads.map(manager => manager.poll());
  }

  setTouchInput(input = {}) {
    this.touch = {
      throttle: Math.max(-1, Math.min(1, Number(input.throttle) || 0)),
      steer: Math.max(-1, Math.min(1, Number(input.steer) || 0)),
      brake: !!input.brake,
      turbo: !!input.turbo
    };
  }

  clearTouchInput() {
    this.touch = { throttle: 0, steer: 0, brake: false, turbo: false };
  }

  inputState(slot) {
    const gp = this.padStates[slot] || null;
    const keyboard = slot === 0;
    const gpConnected = !!(gp && gp.connected);
    const touch = slot === 0 ? this.touch : null;
    const touchThrottle = touch ? touch.throttle : 0;
    const touchSteer = touch ? touch.steer : 0;
    // Acelerar: Espacio / W / boton salto (A) / tactil. Frenar y retroceder: F / S / boton golpe (B) / tactil.
    let throttle = 0;
    if (keyboard && (this.keys.Space || this.keys.KeyW)) throttle += 1;
    if (keyboard && (this.keys.KeyF || this.keys.KeyS)) throttle -= 1;
    if (gpConnected && gp.buttons.jump) throttle += 1;
    if (gpConnected && gp.buttons.melee) throttle -= 1;
    throttle += touchThrottle;
    let steer = 0;
    if (keyboard && this.keys.KeyD) steer += 1;
    if (keyboard && this.keys.KeyA) steer -= 1;
    if (gpConnected) steer += gp.moveX;
    steer += touchSteer;
    return {
      throttle: Math.max(-1, Math.min(1, throttle)),
      steer: Math.max(-1, Math.min(1, steer)),
      brake: !!((keyboard && (this.keys.ControlLeft || this.keys.ControlRight))
        || (gpConnected && gp.buttons.handbrake)
        || (touch && touch.brake)),
      turbo: !!((keyboard && (this.keys.ShiftLeft || this.keys.ShiftRight))
        || (gpConnected && gp.buttons.sprint)
        || (touch && touch.turbo)),
      ascend: false,
      descend: false
    };
  }

  updatePlayerRace(player, realDt = 0) {
    const car = player.car;
    const nearest = this.track.nearest(car.x, car.z);
    const start = this.track.startSample;
    const distanceStart = Math.hypot(car.x - start.x, car.z - start.z);
    const cps = this.track.checkpoints;
    player.offTrack = !nearest.onTrack;
    if (player.offTrack) player.offTrackTime += realDt;
    else player.offTrackTime = 0;
    if (player.offTrack && (player.offTrackTime >= this.recoveryConfig.graceSeconds || car.group.position.y < -this.recoveryConfig.fallDepth)) {
      this.startRecovery(player);
      return;
    }

    if (player.nextCheckpoint < cps.length) {
      const cp = cps[player.nextCheckpoint];
      if (Math.hypot(car.x - cp.x, car.z - cp.z) < this.checkpointRadius) {
        player.nextCheckpoint += 1;
        if (player.isHuman) this.showMessage(player.name + ' · ' + cp.name, 1.1);
      }
    } else if (distanceStart < this.checkpointRadius) {
      player.completedLaps += 1;
      if (player.completedLaps >= this.track.laps) {
        player.finished = true;
        player.finishTime = this.time + player.penalty;
        player.car.speed = 0;
        if (!this.firstFinisher) {
          this.firstFinisher = player;
          this.onCelebrate({
            name: player.name,
            color: player.color,
            isNpc: !!player.isNpc,
            transient: !player.isHuman,
            trackName: this.trackConfig.name,
            classId: this.classId,
            time: player.finishTime
          });
        }
        if (player.isHuman) {
          this.finishRace(player);
        } else {
          this.showMessage(player.name + ' terminó · ' + formatTime(player.finishTime), 2.2);
        }
        return;
      }
      player.nextCheckpoint = 0;
      if (player.isHuman) this.showMessage(player.name + ' · vuelta ' + (player.completedLaps + 1), 1.4);
    }
    player.progress = player.completedLaps + (player.nextCheckpoint / Math.max(1, cps.length));
  }

  sortedRacers() {
    return [...this.players].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  updateLeader() {
    const ordered = this.sortedRacers();
    this.leader = ordered[0] || null;
    for (const player of this.players) player.isLeader = player === this.leader;
    return this.leader;
  }

  finishRace(humanWinner) {
    if (this.finished) return;
    this.finished = true;
    const winner = this.firstFinisher || humanWinner;
    const is2P = this.playerCount === 2;
    const pureRecord = !is2P && this.npcCount === 0;
    let best = 0;
    let isBest = false;
    if (pureRecord) {
      const bestKey = BEST_PREFIX + this.trackConfig.id + '_' + this.classId;
      try { best = Number(localStorage.getItem(bestKey)) || 0; } catch (e) { best = 0; }
      isBest = !best || winner.finishTime < best;
      if (isBest) {
        try { localStorage.setItem(bestKey, String(winner.finishTime)); } catch (e) { /* noop */ }
        best = winner.finishTime;
      }
    }
    const sorted = this.sortedRacers();
    const finish = document.getElementById('rally-finish');
    if (finish) finish.classList.remove('hidden');
    const title = document.getElementById('rally-finish-title');
    if (title) title.textContent = is2P || winner.isNpc ? 'Gana ' + winner.name : 'Circuito completado';
    const sub = document.getElementById('rally-finish-sub');
    if (sub) {
      const bits = [this.trackConfig.name, this.classId + 'cc', this.npcCount + ' NPC'];
      if (is2P) bits.push('2 jugadores');
      sub.textContent = bits.join(' · ');
    }
    const timeEl = document.getElementById('rally-finish-time');
    if (timeEl) timeEl.textContent = formatTime(winner.finishTime);
    const bestEl = document.getElementById('rally-finish-best');
    if (bestEl) {
      if (is2P) bestEl.textContent = winner.name + ' · ' + formatTime(winner.finishTime);
      else if (pureRecord) bestEl.textContent = (isBest ? 'Nuevo récord · ' : 'Mejor · ') + formatTime(best);
      else bestEl.textContent = 'Carrera con NPC · récord puro no modificado';
    }
    const results = document.getElementById('rally-finish-results');
    if (results) {
      results.innerHTML = '';
      sorted.forEach((racer, index) => {
        const row = document.createElement('div');
        row.className = 'rally-result-row' + (racer === winner ? ' winner' : '');
        const pos = document.createElement('b');
        pos.textContent = (index + 1) + '.';
        const name = document.createElement('span');
        name.textContent = racer.name + (racer.isNpc ? ' · NPC' : '');
        const time = document.createElement('em');
        time.textContent = racer.finished ? formatTime(racer.finishTime) : 'EN PISTA';
        row.append(pos, name, time);
        results.appendChild(row);
      });
    }
    this.onFinish({
      time: winner.finishTime,
      best,
      isBest,
      trackId: this.trackConfig.id,
      winnerSlot: winner.slot,
      playerCount: this.playerCount,
      classId: this.classId,
      npcCount: this.npcCount,
      pureRecord,
      results: sorted.map(racer => ({
        name: racer.name,
        npc: racer.isNpc,
        time: racer.finishTime,
        finished: racer.finished
      }))
    });
  }

  updateItemSlot(player, n) {
    const slot = this.hudEl('rally-p' + n + '-slot');
    if (!slot) return;
    slot.classList.remove('hidden');
    const itemId = player.item || '';
    const slotKey = 'slot:' + n;
    if (this._hudCache.get(slotKey) !== itemId) {
      const prev = this._hudCache.get(slotKey);
      this._hudCache.set(slotKey, itemId);
      const def = itemId ? RALLY_ITEMS[itemId] : null;
      const iconEl = this.hudEl('rally-p' + n + '-item-icon');
      const nameEl = this.hudEl('rally-p' + n + '-item');
      if (iconEl) iconEl.innerHTML = def ? (ICON_SVG[itemId] || '<span>?</span>') : '<span>?</span>';
      if (nameEl) nameEl.textContent = def ? def.name : 'Sin objeto';
      slot.classList.toggle('filled', !!def);
      slot.classList.toggle('empty', !def);
      if (def) slot.style.setProperty('--item-color', def.color);
      else slot.style.removeProperty('--item-color');
      if (prev !== undefined && def) this.pulseSlot(n);
    }
    const ring = this.hudEl('rally-p' + n + '-ring');
    if (ring) {
      const effect = this.activeEffect(player);
      const ringKey = 'ring:' + n;
      const ringVal = effect ? effect.id + ':' + Math.round(effect.ratio * 100) : '';
      if (this._hudCache.get(ringKey) !== ringVal) {
        this._hudCache.set(ringKey, ringVal);
        if (effect) {
          ring.classList.add('active');
          ring.style.setProperty('--p', effect.ratio.toFixed(3));
          ring.style.setProperty('--ring-color', effect.color);
        } else {
          ring.classList.remove('active');
        }
      }
    }
  }

  updateHud() {
    for (const n of [1, 2]) {
      const isHuman = this.humans.some(h => h.slot === n - 1);
      if (!isHuman) {
        const panel = this.hudEl('rally-hud-p' + n);
        if (panel) panel.classList.add('hidden');
        const slot = this.hudEl('rally-p' + n + '-slot');
        if (slot) slot.classList.add('hidden');
      }
    }
    const order = this.sortedRacers();
    const total = order.length;
    for (const player of this.humans) {
      const n = player.slot + 1;
      const panel = this.hudEl('rally-hud-p' + n);
      if (panel && panel.classList.contains('hidden')) panel.classList.remove('hidden');
      this.setHudText('rally-p' + n + '-pos', order.indexOf(player) + 1);
      this.setHudText('rally-p' + n + '-total', total);
      this.setHudText('rally-p' + n + '-lap', String(Math.min(this.track.laps, player.completedLaps + 1)) + '/' + this.track.laps);
      this.setHudText('rally-p' + n + '-cp', player.nextCheckpoint >= this.track.checkpoints.length
        ? 'META'
        : (player.nextCheckpoint + 1) + '/' + this.track.checkpoints.length);
      const speedKmh = Math.round(Math.abs(player.car.speed) * 3.6);
      this.setHudText('rally-p' + n + '-speed', speedKmh);
      const presetMax = player.car.preset && player.car.preset.maxSpeed ? player.car.preset.maxSpeed : (this.classConfig.maxSpeed || 44);
      const maxKmh = Math.max(1, presetMax * 3.6);
      this.setHudWidth('rally-p' + n + '-speedbar', (speedKmh / maxKmh) * 100);
      this.buildRallyGauge(n);
      const rpmRatio = Math.min(1, speedKmh / maxKmh);
      this.setRallyNeedle(n, (800 + rpmRatio * 6200) / 7000);
      this.setRallyFuel(n, player.car.capacity ? (player.car.fuel / player.car.capacity) : 1);
      this.setHudText('rally-p' + n + '-time', formatTime(this.time + player.penalty));
      this.setHudText('rally-p' + n + '-coins', String(player.coins || 0));
      let statusText = 'EN PISTA';
      if (player.recovery) statusText = 'GRÚA · ' + Math.max(1, Math.ceil(this.recoveryConfig.animationSeconds - player.crane.time)) + ' s';
      else if (player.enemyStunTime > 0) statusText = 'FRENADO · ' + Math.max(1, Math.ceil(player.enemyStunTime)) + ' s';
      else if (player.freezeTime > 0) statusText = 'PARALIZADO';
      else if (player.starTime > 0) statusText = 'ESTRELLA';
      else if (player.shieldTime > 0) statusText = 'ESCUDO';
      else if (player.magnetTime > 0) statusText = 'IMÁN';
      else if (player.slowTime > 0) statusText = 'DERRAPE';
      else statusText = player.finished ? 'META' : (player.offTrack ? 'FUERA DE PISTA' : (player.car.turboActive ? 'TURBO' : 'EN PISTA'));
      const danger = !player.finished && (!!player.offTrack || !!player.recovery || player.freezeTime > 0 || player.enemyStunTime > 0 || player.slowTime > 0);
      this.setHudText('rally-p' + n + '-status', statusText);
      this.setHudClass('rally-p' + n + '-status', 'danger', danger);
      this.updateItemSlot(player, n);
    }
    if (this.message && performance.now() > this.messageUntil) {
      const el = document.getElementById('rally-message');
      this.message = '';
      if (el) {
        el.textContent = '';
        el.classList.remove('show');
      }
    }
  }

  updateCamera(player) {
    const car = player.car;
    const forwardX = Math.sin(car.angle);
    const forwardZ = Math.cos(car.angle);
    player.cameraDesired.set(car.x - forwardX * 9, car.group.position.y + 5.4, car.z - forwardZ * 9);
    player.cameraTarget.set(car.x + forwardX * 2, car.group.position.y + 1.3, car.z + forwardZ * 2);
    if (!player.cameraReady) {
      player.camera.position.copy(player.cameraDesired);
      player.cameraReady = true;
    } else {
      const smooth = 1 - Math.pow(0.0005, 0.016);
      player.camera.position.lerp(player.cameraDesired, smooth);
    }
    player.camera.lookAt(player.cameraTarget);
  }

  render() {
    if (!this.renderer || !this.scene) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    if (this.playerCount !== 2) {
      const camera = this.cameras[0];
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.setScissorTest(false);
      this.renderer.render(this.scene, camera);
      return;
    }
    this.renderer.setScissorTest(true);
    const half = width / 2;
    for (let i = 0; i < 2; i++) {
      const camera = this.cameras[i];
      camera.aspect = half / height;
      camera.updateProjectionMatrix();
      this.renderer.setViewport(i * half, 0, half, height);
      this.renderer.setScissor(i * half, 0, half, height);
      this.renderer.render(this.scene, camera);
    }
    this.renderer.setScissorTest(false);
  }

  loop() {
    if (this.disposed) return;
    requestAnimationFrame(this.loop);
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.pollPads();
    if (!this.finished && this.padStates.some(pad => pad.connected && pad.justPressed.pause)) {
      this.setPaused(!this.paused);
    }
    if (!this.started) {
      this.countdown = (this.countdownEndsAt - performance.now()) / 1000;
      const el = document.getElementById('rally-countdown');
      if (el) el.textContent = String(Math.max(1, Math.ceil(this.countdown)));
      if (this.countdown <= 0) {
        this.started = true;
        if (el) el.classList.add('hidden');
      }
    } else if (!this.paused && !this.finished) {
      this.time += rawDt;
      this.updateLeader();
      this.itemBoxes.update(rawDt);
      this.coins.update(rawDt, this.players);
      this.updateProjectiles(rawDt);
      for (const player of this.players) {
        const pad = this.padStates[player.slot];
        if (pad && pad.connected && pad.justPressed.interact) this.useItem(player);
        this.updateItemEffects(player, rawDt);
      }
      if (this.enemies) this.enemies.update(rawDt, this.players);
      for (const player of this.players) {
        if (player.finished) continue;
        if (player.recovery) {
          if (player.crane.update(rawDt)) this.finishRecovery(player);
          continue;
        }
        if (player.freezeTime > 0 || player.enemyStunTime > 0) {
          player.car.speed = 0;
          continue;
        }
        let input;
        if (player.isHuman) {
          input = this.inputState(player.slot);
          if (player.boostTime > 0 || player.starTime > 0) input.turbo = true;
        } else {
          input = player.ai ? player.ai.input() : { throttle: 0, steer: 0, brake: true, turbo: false, ascend: false, descend: false };
          if (player.boostTime > 0 || player.starTime > 0) input.turbo = true;
        }
        this.vehicles.updateCar(player.car, dt, input, this.world, performance.now(), { infiniteFuel: true, rally: true, advanced: true });
        if (player.slowTime > 0) player.car.speed *= Math.pow(0.42, rawDt);
        this.updateLeader();
        const picked = this.itemBoxes.tryPickup(player.car, player);
        if (picked) {
          player.item = picked;
          const def = RALLY_ITEMS[picked];
          if (player.isHuman) this.showMessage(player.name + ' · ' + (def ? def.name : picked), 1.3);
        }
        this.updatePlayerRace(player, rawDt);
        if (!player.isHuman && player.ai) player.ai.update(rawDt, this);
        if (this.finished) break;
      }
      this.resolveRacerContacts();
      this.updateOilSlicks(rawDt);
      this.updateBeams(rawDt);
    }
    if (!this.paused && !this.finished) {
      for (const player of this.humans) this.updateCamera(player);
      const focus = this.humans[0] ? this.humans[0].car : null;
      if (focus) {
        this.sun.position.set(focus.x + 80, 120, focus.z + 50);
        this.sun.target.position.set(focus.x, 0, focus.z);
        this.sun.target.updateMatrixWorld();
        if (this.atmosphere) this.atmosphere.update(rawDt, focus.x, focus.z);
      }
    }
    this.updateHud();
    this.render();
  }

  dispose() {
    this.disposed = true;
    this.clearTouchInput();
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('resize', this._onResize);
    if (this.itemBoxes) {
      this.itemBoxes.dispose();
      this.itemBoxes = null;
    }
    if (this.enemies) {
      this.enemies.dispose();
      this.enemies = null;
    }
    for (const oil of this.oilSlicks || []) {
      this.scene.remove(oil.mesh);
      oil.mesh.geometry.dispose();
      oil.mesh.material.dispose();
    }
    this.oilSlicks = [];
    for (const beam of this.beams || []) {
      this.scene.remove(beam.line);
      beam.line.geometry.dispose();
      beam.line.material.dispose();
    }
    this.beams = [];
    if (this.atmosphere) {
      this.atmosphere.dispose();
      this.atmosphere = null;
    }
    if (this.coins) {
      this.coins.dispose();
      this.coins = null;
    }
    for (const proj of this.projectiles || []) {
      this.scene.remove(proj.mesh);
      this.scene.remove(proj.glow);
      proj.mesh.geometry.dispose();
      proj.mesh.material.dispose();
      proj.glow.geometry.dispose();
      proj.glow.material.dispose();
    }
    this.projectiles = [];
    if (this.track) this.track.dispose();
    for (const player of this.players) {
      if (player.crane) player.crane.dispose();
      if (player.aura && this.scene) {
        this.scene.remove(player.aura);
        player.aura.geometry.dispose();
        player.aura.material.dispose();
      }
    }
    if (this.vehicles) {
      for (const car of [...this.vehicles.cars]) this.vehicles.removeCar(car);
    }
    if (this.renderer) this.renderer.dispose();
    this.players = [];
    this.cameras = [];
    this.scene = null;
  }
}
