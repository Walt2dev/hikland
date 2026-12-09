import * as THREE from 'three';
import { createTerrain, SEA_LEVEL, clamp } from './terrain.js?v=20261219attractions';
import { World } from './world.js?v=20261219wildlife';
import { VehicleManager } from './vehicles.js';
import { createGamepadManager } from './gamepad.js?v=20261201c';
import { createCharacter, loadPngTextureFromUrl } from './characters.js?v=20261218face2';
import { FootPlayer } from './footPlayer.js';
import { resolveCarPair, resolveWorldCollision, wallImpactDamage } from './vehicleCollision.js';
import { AmmoSystem } from './ammoSystem.js';
import { DestructibleSystem, loadDestructibleConfig } from './destructibles.js';
import {
  loadWeaponConfig,
  createLoadout,
  getCurrentWeapon,
  getCurrentAmmo,
  canReload,
  completeReload,
  consumeRound,
  switchWeapon,
  unlockWeapon,
  isWeaponOwned,
  weaponHudState,
  getWeaponList,
  getAmmoTypes,
  addAmmo
} from './weapons.js';
import { loadGraphics, viewConfigFor, shadowConfigFor, particleBudgetFor } from './graphics.js?v=20261216lowgfx';
import { TracerPool } from './tracers.js';
import { PerformanceMonitor } from './performance.js';
import { AntSystem } from './ants.js';
import { createSky } from './sky.js';
import { dampAngle } from './cameraFollow.js';
import { SeasonClock, seasonFromDayTime } from './seasons.js';
import { createNahualForm, NAHUAL_FORMS, NAHUAL_INFO } from './nahual.js?v=20261210';
import { createWeather } from './weather.js';
import { AudioManager } from './audio.js';
import { loadAudio, saveAudio, normalizeAudio } from './audioSettings.js';
import { mediaStore } from './mediaStore.js';
import { SacredGarden } from './sacredGarden.js';
import { MELEE_INFO, isMeleeTargetInRange, spawnMeleeFx } from './melee.js';
import { renderQuickSlots, renderInventory } from './inventoryUI.js?v=20261216cleanup';
import { MpMinimap } from './mpMinimap.js';
import { BalloonSet } from './mpBalloons.js';
import { ORB_POINTS_MULTI, ORBS_PER_EXTRA_LIFE } from './sacred.js';
import { DraccoinSystem } from './draccoinSystem.js';
import { GrappleSystem } from './grapple.js';
import { Parachute } from './parachute.js';
import { HiddenGrapple } from './hiddenGrapple.js';
import {
  loadEconomyConfig,
  getEconomy,
  awardDraccoins,
  spendDraccoins,
  weaponPrice,
  grapplePrice,
  ammoPack,
  grantWeapon,
  grantGrapple,
  ownsWeapon,
  mpStartingDraccoins
} from './economy.js';

const LOOK_X_SIGN = -1;
const LOOK_Y_SIGN = 1;

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * clamp(t, 0, 1);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + String(r).padStart(2, '0');
}

export class MultiplayerGame {
  constructor(options) {
    this.container = options.container;
    this.seed = options.seed || 'marcopolo';
    this.orientation = options.orientation || 'horizontal';
    this.mode = options.mode || 'lives';
    this.timeLimit = options.timeLimit || 180;
    this.livesCount = options.lives || 3;
    this.presets = options.presets || [];
    this.playerSpecs = options.players || [];
    this.padIndices = options.padIndices || [0, 1];
    this.cyprex = !!options.cyprex;
    this.graphicsSettings = loadGraphics();
    this.audioSettings = loadAudio();
    this.audio = null;
    this.raycaster = new THREE.Raycaster();
    this.onPause = options.onPause || (() => {});
    this.onResult = options.onResult || (() => {});
    this.uiNav = options.uiNav || null;
    this.onMap = options.onMap || (() => {});
    this.onReady = options.onReady || (() => {});
    this.container.classList.toggle('vertical', this.orientation === 'vertical');
    this.container.classList.toggle('horizontal', this.orientation !== 'vertical');

    this.players = [];
    this.pads = [];
    this.phase = 'countdown';
    this.countdown = 3.0;
    this.timeLeft = this.timeLimit;
    this.paused = false;
    this.running = false;
    this.disposed = false;
    this.msgTimer = 0;
    this.effects = [];
    this.lastFrame = 0;
    this.lastFrameAt = 0;
    this.dayTime = 0.38;
    this.inventoryOpen = false;
    this.inventoryOwner = null;
    this.mapOpen = false;
    this.mapWasPaused = false;
    this.gamepads = this.padIndices.map(index => createGamepadManager({ padIndex: index }));
    this._onResize = () => this.resize();
    this._onKey = (event) => {
      if (event.code === 'Escape') {
        event.preventDefault();
        if (this.mapOpen) this.closeMap();
        else if (this.inventoryOpen) this.closeInventory();
        else this.togglePause('Pausa');
      }
    };
  }

  async init() {
    await Promise.all([loadWeaponConfig(), loadDestructibleConfig(), loadEconomyConfig()]);
    this.initRenderer();
    this.initScene();
    this.initAudio();
    this.terrain = createTerrain(this.seed);
    this.world = new World(this.scene, this.terrain, {
      quality: this.graphicsSettings.profile === 'low' ? 'baja' : (this.graphicsSettings.profile === 'high' ? 'alta' : 'media')
    });
    this.world.setStreetLightBudget(this.graphicsSettings.profile === 'high' ? 3 : (this.graphicsSettings.profile === 'low' ? 1 : 2));
    this.scene.background = null;
    this.world.viewRadius = viewConfigFor(this.graphicsSettings).viewRadius;
    this.world.updateFoci([{ x: 0, z: 0 }]);
    this.vehicles = new VehicleManager(this.scene, this.presets, {});
    this.spawnPoints = this.findSpawnPair();
    this.world.updateFoci(this.spawnPoints.map(p => ({ x: p.x, z: p.z })));
    this.ammoSystem = new AmmoSystem(this.scene, this.world, this.terrain, {
      maxItems: 12,
      respawnTime: 18,
      onPickup: (type, amount) => this.showMessage('Munición +' + amount)
    });
    this.destructibles = new DestructibleSystem(this.scene, this.world, this.terrain, {
      maxProps: 26,
      maxFragments: particleBudgetFor(this.graphicsSettings, 70),
      particleBudget: Math.max(5, Math.round(particleBudgetFor(this.graphicsSettings, 70) / 8)),
      onDropAmmo: (type, x, z) => {
        if (this.ammoSystem) this.ammoSystem.dropAt(x, z, type);
      },
      onExplosion: (x, y, z, radius, damage, source) => this.applyExplosionToCars(x, z, radius, damage, source)
    });
    this.draccoinSystem = new DraccoinSystem(this.scene, this.world, this.terrain, {
      seed: this.terrain.seedHash,
      maxItems: 60,
      onPickup: (item) => this.showMessage('Draccoin +' + item.value)
    });
    this.hiddenGrapple = new HiddenGrapple(this.scene, this.world, this.terrain);

    for (let i = 0; i < this.playerSpecs.length; i++) {
      await this.createPlayer(i, this.playerSpecs[i], this.spawnPoints[i]);
    }
    this.minimaps = this.players.map((player, index) => new MpMinimap(
      document.getElementById('mp-p' + (index + 1) + '-minimap'),
      this.terrain
    ));

    this.world.updateFoci(this.players.map(p => ({ x: p.car.x, z: p.car.z })));
    this.ammoSystem.syncLoadedChunks(this.world.chunks);
    this.draccoinSystem.syncLoadedChunks(this.world.chunks);
    this.destructibles.syncLoadedChunks(this.world.chunks);
    for (const player of this.players) {
      player.parachute.update(0, { x: player.foot.x, y: player.foot.y, z: player.foot.z }, player.foot.yaw);
    }
    this.ants = new AntSystem(this.scene, this.world, this.terrain, {
      isNight: () => this.dayTime < 0.2 || this.dayTime >= 0.8,
      onAttack: (ant, target, damage) => {
        if (target && target.onAttack) target.onAttack(damage);
      }
    });
    this.sacredGarden = new SacredGarden(this.scene, this.world, this.terrain, {
      onRescue: (orb, collector) => this.rescueOrb(orb, collector)
    });
    this.clock = new THREE.Clock();
    this.resize();
    this.updateHud();
    this.running = true;
    this.showMessage('3... 2... 1...');
    requestAnimationFrame(() => this.loop());
    this.onReady();
    return this;
  }

  initRenderer() {
    const gs = this.graphicsSettings;
    this.renderer = new THREE.WebGLRenderer({ antialias: gs.antialias, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35) * gs.resolution);
    this.renderer.setSize(this.container.clientWidth || innerWidth, this.container.clientHeight || innerHeight);
    const shadow = gs.comic ? { enabled: false, size: 0, type: THREE.BasicShadowMap } : shadowConfigFor(gs);
    this.renderer.shadowMap.enabled = shadow.enabled;
    this.renderer.shadowMap.type = shadow.type;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = gs.effects === 'low' ? 0.95 : gs.effects === 'high' ? 1.12 : 1.05;
    const mount = document.getElementById('mp-canvas') || this.container;
    mount.appendChild(this.renderer.domElement);
    this.perf = new PerformanceMonitor(this.renderer, {
      getParticles: () => (this.destructibles ? this.destructibles.getActiveCount() : 0) + (this.ammoSystem ? this.ammoSystem.activeItems().length : 0)
    });
    this.perf.setVisible(this.graphicsSettings.showFps);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKey);
  }

  initScene() {
    const view = viewConfigFor(this.graphicsSettings);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fc3e0);
    this.scene.fog = new THREE.Fog(0x9fc3e0, view.fogNear, view.fogFar);

    this.cameras = [
      new THREE.PerspectiveCamera(62, 1, 0.1, view.cameraFar),
      new THREE.PerspectiveCamera(62, 1, 0.1, view.cameraFar)
    ];
    for (const camera of this.cameras) camera.position.set(0, 8, 14);

    this.hemi = new THREE.HemisphereLight(0xbfd9ff, 0x4a5a40, 0.95);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff2cc, 1.2);
    this.sun.position.set(60, 100, 40);
    const shadow = this.graphicsSettings.comic ? { enabled: false, size: 0, type: THREE.BasicShadowMap } : shadowConfigFor(this.graphicsSettings);
    this.sun.castShadow = shadow.enabled;
    const shadowSize = shadow.size || 1024;
    this.sun.shadow.mapSize.width = shadowSize;
    this.sun.shadow.mapSize.height = shadowSize;
    this.sun.shadow.camera.left = -75;
    this.sun.shadow.camera.right = 75;
    this.sun.shadow.camera.top = 75;
    this.sun.shadow.camera.bottom = -75;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.moon = new THREE.DirectionalLight(0x9fb8ff, 0);
    this.moon.position.set(-50, 80, -40);
    this.moon.castShadow = false;
    this.scene.add(this.moon);
    this.scene.add(this.moon.target);
    this.sky = createSky(this.scene, {
      far: view.cameraFar,
      quality: this.graphicsSettings.profile === 'low' ? 'baja' : (this.graphicsSettings.profile === 'high' ? 'alta' : 'media'),
      startDate: new Date()
    });
    this.scene.background = null;
    if (this.sky && this.sky.setCloudsEnabled) this.sky.setCloudsEnabled(this.graphicsSettings.clouds !== false);
    this.skyDayIndex = 0;
    this.seasonClock = new SeasonClock({ daysPerSeason: 2 });
    this.weather = createWeather(this.scene, {
      quality: this.graphicsSettings.profile === 'low' ? 'baja' : (this.graphicsSettings.profile === 'high' ? 'alta' : 'media')
    });

    this.water = new THREE.Mesh(
      new THREE.PlaneGeometry(1900, 1900),
      new THREE.MeshStandardMaterial({
        color: 0x1d4f70,
        transparent: true,
        opacity: 0.84,
        roughness: 0.22,
        metalness: 0.15
      })
    );
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = SEA_LEVEL;
    this.water.receiveShadow = true;
    this.scene.add(this.water);
    this.tracers = new TracerPool(this.scene, 16);
  }

  async initAudio() {
    try {
      if (!this.audio) {
        this.audio = new AudioManager();
        await this.audio.load();
      }
      this.audio.applySettings(this.audioSettings);
      this.audio.ensureStarted();
      this._audioResume = () => { if (this.audio) this.audio.ensureStarted(); };
      window.addEventListener('pointerdown', this._audioResume, { once: true });
      window.addEventListener('keydown', this._audioResume, { once: true });
    } catch (e) {
      this.audio = null;
    }
  }

  applyAudioSettings(settings) {
    this.audioSettings = normalizeAudio(settings);
    saveAudio(this.audioSettings);
    if (this.audio) this.audio.applySettings(this.audioSettings);
    return this.audioSettings;
  }

  findSpawnPair() {
    const candidates = [];
    const road = (x, z) => {
      try { return this.terrain.roadMask ? this.terrain.roadMask(x, z) : 0; }
      catch (e) { return 0; }
    };
    for (let ring = 0; ring <= 150; ring += 6) {
      const steps = ring === 0 ? 1 : Math.max(12, Math.floor(ring * 0.7));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Math.cos(a) * ring;
        const z = Math.sin(a) * ring;
        if (road(x, z) < 0.04) continue;
        if (!this.spotFree(x, z, 2.4, 4.8, 1.8)) continue;
        candidates.push({ x, z });
        if (candidates.length > 40) break;
      }
      if (candidates.length > 40) break;
    }
    if (!candidates.length) {
      for (let ring = 0; ring <= 120; ring += 8) {
        const steps = ring === 0 ? 1 : 12;
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const x = Math.cos(a) * ring;
          const z = Math.sin(a) * ring;
          if (this.spotFree(x, z, 2.4, 4.8, 1.8)) {
            candidates.push({ x, z });
            break;
          }
        }
        if (candidates.length >= 2) break;
      }
    }
    const first = candidates[0] || { x: 6, z: 0 };
    let second = null;
    for (const c of candidates) {
      const d = Math.hypot(c.x - first.x, c.z - first.z);
      if (d > 9 && d < 30 && this.spotFree(c.x, c.z, 2.4, 4.8, 1.8)) {
        second = c;
        break;
      }
    }
    if (!second) {
      const options = [[10, 0], [-10, 0], [0, 10], [0, -10], [16, 8], [-16, 8], [16, -8], [-16, -8]];
      for (const [dx, dz] of options) {
        const x = first.x + dx;
        const z = first.z + dz;
        if (Math.hypot(dx, dz) > 8 && this.spotFree(x, z, 2.4, 4.8, 1.8)) {
          second = { x, z };
          break;
        }
      }
    }
    if (!second) second = { x: first.x + 10, z: first.z };
    const angle1 = Math.atan2(second.x - first.x, second.z - first.z);
    const angle2 = angle1 + Math.PI;
    return [
      { x: first.x, z: first.z, angle: angle1 },
      { x: second.x, z: second.z, angle: angle2 }
    ];
  }

  spotFree(x, z, halfW, halfL, height) {
    if (!this.world) return false;
    const ground = this.world.getGround(x, z, 0);
    if (ground < SEA_LEVEL + 0.25) return false;
    const reach = Math.max(halfW, halfL) + 5;
    const colliders = this.world.getCollidersNear({ x, z }, reach);
    for (const c of colliders) {
      if (x + halfW > c.min.x - 0.7 && x - halfW < c.max.x + 0.7
        && z + halfL > c.min.z - 0.7 && z - halfL < c.max.z + 0.7
        && ground + height > c.min.y - 0.3 && ground < c.max.y + 0.3) return false;
    }
    return true;
  }

  async createPlayer(slot, spec, spawn) {
    const preset = this.presets.find(p => p.id === spec.carId)
      || this.presets.find(p => p.bodyStyle === spec.carId)
      || this.presets[0];
    let car;
    if (spec.design) {
      car = this.vehicles.spawnCustom(spec.design, spawn.x, spawn.z, spawn.angle, 'mp', this.world.getGround(spawn.x, spawn.z, 0));
    } else {
      car = this.vehicles.spawnParked({
        x: spawn.x,
        z: spawn.z,
        angle: spawn.angle,
        preset: spec.carId || preset.id,
        chunkKey: 'mp',
        y: this.world.getGround(spawn.x, spawn.z, 0)
      }, this.seed);
    }
    car.ownerSlot = slot;
    car.driver = null;
    car.parked = true;
    car.displayName = spec.carName || car.preset.name || preset.name || 'Vehiculo';
    car.health = car.maxHealth;

    let texture = null;
    if (spec.avatar && spec.avatar.url) {
      try { texture = await loadPngTextureFromUrl(spec.avatar.url); } catch (e) { texture = null; }
    }
    const character = await createCharacter(
      { id: 'mp_' + slot, name: spec.name || ('P' + (slot + 1)), file: null },
      { texture }
    );
    const rightX = Math.cos(spawn.angle);
    const rightZ = -Math.sin(spawn.angle);
    const footX = spawn.x + rightX * 2.1;
    const footZ = spawn.z + rightZ * 2.1;
    const foot = new FootPlayer(this.scene, character, footX, footZ, spawn.angle, this.world, this.terrain);
    const player = {
      slot,
      spec,
      car,
      foot,
      mode: 'foot',
      nahual: 'none',
      nahualGroup: null,
      nahualApi: null,
      cam: { yaw: spawn.angle, pitch: 0.22, snap: true },
      input: { throttle: 0, steer: 0, brake: false, turbo: false, ascend: false, descend: false },
      waypoint: null,
      autopilot: false,
      autopilotStuck: 0,
      autopilotLastDist: 0,
      loadout: createLoadout({ ownedWeapons: ['pistol'] }),
      ownedWeapons: ['pistol'],
      draccoins: mpStartingDraccoins(),
      grappleOwned: true,
      grapple: new GrappleSystem(this.scene, this.world, {
        range: getEconomy().grappleRange || 52,
        pullSpeed: getEconomy().grapplePullSpeed || 20,
        color: slot === 0 ? '#5ee7ff' : '#ffb45e'
      }),
      parachute: new Parachute(this.scene, { color: slot === 0 ? '#5ee7ff' : '#ffb45e' }),
      parachuteActive: false,
      fireCooldown: 0,
      reloadTimer: 0,
      meleeCooldown: 0,
      orbs: 0,
      hp: 100,
      maxHp: 100,
      downed: false,
      reviveAt: 0,
      lives: this.livesCount,
      score: 0,
      kos: 0,
      damage: 0,
      eliminated: false,
      respawnAt: 0,
      destroyedHandled: false,
      flash: 0,
      shake: 0
    };
    if (this.mode === 'balloons') {
      player.balloons = new BalloonSet(this.scene, {
        color: slot === 0 ? '#5ee7ff' : '#ffb45e',
        count: this.livesCount
      });
    }
    this.players.push(player);
    this.updatePlayerHudStatic(player);
    return player;
  }

  updatePlayerHudStatic(player) {
    const slot = player.slot + 1;
    const nameEl = document.getElementById('mp-hud-p' + slot + '-name');
    const carEl = document.getElementById('mp-hud-p' + slot + '-car');
    const avatarEl = document.getElementById('mp-hud-p' + slot + '-avatar');
    if (nameEl) nameEl.textContent = player.spec.name || ('Jugador ' + slot);
    if (carEl) carEl.textContent = player.car.displayName;
    if (avatarEl) {
      if (player.spec.avatar && player.spec.avatar.url) {
        avatarEl.src = player.spec.avatar.url;
        avatarEl.classList.remove('hidden');
      } else {
        avatarEl.removeAttribute('src');
        avatarEl.classList.add('hidden');
      }
    }
  }

  loop() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.loop());
    const now = performance.now();
    const limit = Number(this.graphicsSettings.fpsLimit) || 0;
    if (limit > 0 && now - this.lastFrameAt < 1000 / limit) return;
    this.lastFrameAt = now;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    if (this.mapOpen) {
      for (const manager of this.gamepads) {
        const pad = manager.poll();
        if (pad.connected && (pad.justPressed.map || pad.justPressed.journal)) {
          this.closeMap();
          break;
        }
      }
    } else if (this.paused && !this.inventoryOpen) {
      for (const manager of this.gamepads) {
        const pad = manager.poll();
        if (pad.connected && (pad.justPressed.map || pad.justPressed.journal)) {
          this.openMap();
          break;
        }
      }
    }
    if (this.inventoryOpen) {
      for (const manager of this.gamepads) {
        const pad = manager.poll();
        if (pad.connected && (pad.justPressed.inventory || pad.justPressed.pause)) {
          this.closeInventory();
          break;
        }
      }
    }
    if (this.running && !this.paused) this.update(dt, rawDt);
    this.updateBalloonVisuals(this.paused ? 0 : dt);
    this.updateCameraAll(this.paused ? 0 : dt);
    this.updateHud();
    const renderStart = performance.now();
    this.render();
    if (this.perf) {
      this.perf.frame(now);
      this.perf.markRender(performance.now() - renderStart);
    }
  }

  update(dt, realDt = dt) {
    const pads = this.gamepads.map(g => g.poll());
    this.pads = pads;
    for (const pad of pads) {
      if (pad.connected && (pad.justPressed.map || pad.justPressed.journal)) {
        this.openMap();
        return;
      }
    }
    let pauseRequested = false;
    for (const pad of pads) if (pad.connected && pad.justPressed.pause) pauseRequested = true;
    if (pauseRequested) {
      this.togglePause('Pausa');
      return;
    }
    if (this.phase === 'over') {
      this.updateEffects(dt);
      return;
    }

    const connected = pads.filter(p => p.connected).length;
    if (this.phase === 'playing' && connected < 2 && !this.paused) {
      this.togglePause('Conecta los dos mandos');
      return;
    }

    this.updateDayNight(dt);
    if (this.msgTimer > 0) this.msgTimer = Math.max(0, this.msgTimer - dt);
    for (const player of this.players) {
      if (player.flash > 0) player.flash = Math.max(0, player.flash - dt);
      if (player.shake > 0) player.shake = Math.max(0, player.shake - dt);
      if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);
      if (player.meleeCooldown > 0) player.meleeCooldown = Math.max(0, player.meleeCooldown - dt);
      if (player.reloadTimer > 0) {
        player.reloadTimer = Math.max(0, player.reloadTimer - dt);
        if (player.reloadTimer === 0) {
          completeReload(player.loadout);
          this.showMessage((player.spec.name || 'Jugador') + ': arma recargada');
        }
      }
    }

    if (this.phase === 'countdown') {
      this.countdown -= realDt;
      if (this.countdown <= 0) {
        this.phase = 'playing';
        this.timeLeft = this.timeLimit;
        this.showMessage('¡YA!');
        for (const player of this.players) {
          if (player.car && !player.car.destroyed) this.enterCar(player);
        }
      }
      for (const player of this.players) {
        const pad = pads[player.slot];
        if (pad && pad.connected) this.updateCameraLook(player, pad, dt);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (this.mode === 'time') {
      this.timeLeft = Math.max(0, this.timeLeft - realDt);
      if (this.timeLeft <= 0) {
        this.endGame(this.scoreWinner());
        return;
      }
    }

    for (const player of this.players) {
      const pad = pads[player.slot];
      if (!pad || !pad.connected || player.eliminated || player.downed) continue;
      if (pad.justPressed.inventory) {
        this.openInventory(player);
        return;
      }
      const interactPressed = !!pad.justPressed.interact;
      if (pad.justPressed.weaponNext || pad.justPressed.weaponPrev) {
        this.switchPlayerWeapon(player, pad.justPressed.weaponPrev ? 'prev' : 'next');
      }
      if (player.mode === 'foot') {
        this.updateCameraLook(player, pad, dt);
        if (pad.justPressed.jump && player.grapple && player.grapple.attached) {
          player.grapple.release();
          player.foot.velY = 0;
        }
        if (pad.justPressed.jump && !player.foot.onGround) this.tryDeployParachute(player);
        if (interactPressed) {
          if (!this.tryUseGrapple(player, pad)) {
            if (!this.tryDeployParachute(player)) {
              if (!this.tryPickupAmmo(player)) this.tryEnter(player);
            }
          }
        }
        if (pad.justPressed.melee) this.meleePlayer(player);
        if (pad.justPressed.reload) this.reloadPlayerWeapon(player);
        if (pad.buttons.fire) this.firePlayerWeapon(player);
        if (pad.justPressed.torch && this.cyprex) this.cyclePlayerNahual(player);
        if (player.grapple && player.grapple.attached) {
          const result = player.grapple.update(dt, { x: player.foot.x, y: player.foot.y, z: player.foot.z });
          if (result) {
            player.foot.x = result.x;
            player.foot.y = result.y;
            player.foot.z = result.z;
            if (this.terrain && this.terrain.mapBounds) {
              const b = this.terrain.mapBounds;
              player.foot.x = clamp(player.foot.x, b.minX + 2, b.maxX - 2);
              player.foot.z = clamp(player.foot.z, b.minZ + 2, b.maxZ - 2);
            }
            player.foot.velY = 0;
            player.foot.onGround = false;
            const ground = this.world.getGround(player.foot.x, player.foot.z, player.foot.y);
            if (player.foot.y <= ground + 0.05) {
              player.foot.y = ground;
              player.foot.onGround = true;
              player.grapple.release();
            }
            player.foot.group.position.set(player.foot.x, player.foot.y, player.foot.z);
            player.foot.motion = 'fall';
            if (player.foot.characterApi && player.foot.characterApi.update) {
              player.foot.characterApi.update(dt, { state: 'fall', speed: 0, aiming: false, fly: false });
            }
          }
        } else {
          let footForward = -pad.moveY;
          let footRight = pad.moveX;
          if (player.autopilot) {
            const manual = Math.abs(pad.moveX) > 0.2 || Math.abs(pad.moveY) > 0.2
              || pad.buttons.jump || pad.buttons.melee;
            if (manual || !player.waypoint) {
              player.autopilot = false;
            } else {
              const dx = player.waypoint.x - player.foot.x;
              const dz = player.waypoint.z - player.foot.z;
              const dist = Math.hypot(dx, dz);
              if (dist < 4) {
                player.autopilot = false;
                footForward = 0;
                footRight = 0;
                this.showMessage('P' + (player.slot + 1) + ': destino alcanzado');
              } else {
                const dirx = dx / dist;
                const dirz = dz / dist;
                const cy = player.cam.yaw;
                footForward = dirx * Math.sin(cy) + dirz * Math.cos(cy);
                footRight = dirx * -Math.cos(cy) + dirz * Math.sin(cy);
                if (player.autopilotLastDist - dist < 0.08) player.autopilotStuck += dt;
                else player.autopilotStuck = 0;
                player.autopilotLastDist = dist;
                if (player.autopilotStuck > 2.2 && player.foot.onGround) {
                  player.foot.velY = 6.2;
                  player.foot.onGround = false;
                  player.autopilotStuck = 0;
                } else if (player.autopilotStuck > 5) {
                  player.autopilot = false;
                  footForward = 0;
                  footRight = 0;
                  this.showMessage('P' + (player.slot + 1) + ': piloto sin camino');
                }
              }
            }
          }
          player.foot.update(dt, {
            forward: footForward,
            right: footRight,
            jump: pad.buttons.jump,
            sprint: pad.buttons.sprint,
            parachute: player.parachuteActive,
            parachuteFallSpeed: getEconomy().parachuteFallSpeed || 2.4,
            speedMul: player.nahual !== 'none' && NAHUAL_INFO[player.nahual] ? NAHUAL_INFO[player.nahual].speed : 1,
            jumpMul: player.nahual !== 'none' && NAHUAL_INFO[player.nahual] ? (NAHUAL_INFO[player.nahual].jump || 1) : 1
          }, player.cam.yaw);
        }
        if (player.parachuteActive && player.foot.onGround) {
          player.parachuteActive = false;
          player.parachute.stow();
          this.showMessage((player.spec.name || 'Jugador') + ': paracaídas guardado');
        }
      } else {
        // B queda libre para frenar/retroceder: se sale del vehiculo con X (interact)
        if (pad.justPressed.interact) {
          this.exitCar(player);
          continue;
        }
        // Acelerar: boton salto (A). Frenar y retroceder: boton golpe (B).
        player.input.throttle = (pad.buttons.jump ? 1 : 0) - (pad.buttons.melee ? 1 : 0);
        player.input.steer = clamp(pad.moveX, -1, 1);
        player.input.brake = !!pad.buttons.handbrake;
        player.input.turbo = !!pad.buttons.sprint;
        player.input.ascend = !!pad.buttons.jump;
        player.input.descend = !!pad.buttons.handbrake;
        if (player.autopilot) {
          const manualDrive = Math.abs(pad.moveX) > 0.2 || pad.buttons.jump || pad.buttons.melee
            || pad.buttons.handbrake || pad.buttons.sprint;
          if (manualDrive || !player.waypoint) {
            player.autopilot = false;
          } else {
            const car = player.car;
            const dx = player.waypoint.x - car.x;
            const dz = player.waypoint.z - car.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 12) {
              player.autopilot = false;
              player.input.throttle = 0;
              player.input.steer = 0;
              player.input.brake = true;
              this.showMessage('P' + (player.slot + 1) + ': destino alcanzado');
            } else {
              let diff = Math.atan2(dx, dz) - car.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              player.input.steer = clamp(-diff * 1.6, -1, 1);
              let throttle = 1;
              if (Math.abs(diff) > 1.0) throttle = 0.25;
              else if (Math.abs(diff) > 0.5) throttle = 0.55;
              else if (Math.abs(diff) > 0.25) throttle = 0.8;
              if (dist < 18) throttle = 0.6;
              player.input.throttle = throttle;
              player.input.brake = false;
              player.input.turbo = false;
              player.input.ascend = false;
              player.input.descend = false;
              if (Math.abs(car.speed) < 0.5) player.autopilotStuck += dt;
              else player.autopilotStuck = 0;
              if (player.autopilotStuck > 5) {
                player.autopilot = false;
                player.input.throttle = 0;
                player.input.brake = true;
                this.showMessage('P' + (player.slot + 1) + ': piloto sin camino');
              }
            }
          }
        }
      }
    }

    if (this.cyprex) {
      for (const player of this.players) {
        const night = this.dayTime < 0.2 || this.dayTime >= 0.8;
        if (player.nahual !== 'none' && (player.mode === 'drive' || player.downed || player.eliminated)) {
          this.applyPlayerNahual(player, 'none', 'No puedes estar transformado en el vehiculo.');
        } else if (player.nahual !== 'none' && !night) {
          this.applyPlayerNahual(player, 'none', 'El nahual regresa al amanecer.');
        }
        if (player.nahual !== 'none' && player.nahualGroup && player.nahualApi) {
          const foot = player.foot;
          player.nahualGroup.position.set(foot.x, foot.y, foot.z);
          let diff = foot.yaw - player.nahualGroup.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.nahualGroup.rotation.y += diff * Math.min(1, dt * 12);
          player.nahualApi.update(dt, { state: foot.motion, speed: foot.motionSpeed, aiming: false });
        }
      }
    }

    for (const player of this.players) {
      if (player.mode === 'drive' && player.car && player.car.group.userData.seat && !player.mountedRider) {
        this.mountRider(player);
      }
      if (player.mountedRider && player.foot && player.foot.characterApi) {
        player.foot.characterApi.update(dt, { state: 'ride', speed: Math.abs(player.car.speed || 0), aiming: false, fly: false });
      }
    }

    const now = performance.now();
    const stepPlan = this.players.map(player => {
      const car = player.car;
      if (!car || car.destroyed || player.mode !== 'drive' || player.eliminated) return 0;
      return Math.min(6, Math.max(1, Math.ceil(Math.abs(car.speed) * dt / 0.4)));
    });
    const maxSteps = Math.max(1, ...stepPlan);
    for (let step = 0; step < maxSteps; step++) {
      for (const player of this.players) {
        const car = player.car;
        const steps = stepPlan[player.slot];
        if (!steps || !car || car.destroyed || player.mode !== 'drive' || player.eliminated) continue;
        if (step >= steps) continue;
        this.vehicles.updateCar(car, dt / steps, player.input, this.world, now, {
          advanced: true,
          infiniteFuel: true,
          onWallImpact: (hitCar, impact) => {
            const dmg = wallImpactDamage(impact);
            if (dmg > 0.2) {
              const applied = this.applyDamage(player, dmg, null, now, 'pared');
              if (applied > 0 && !hitCar.destroyed && this.msgTimer <= 0) {
                this.showMessage((player.spec.name || 'Jugador') + ' golpeó una pared');
              }
            }
          }
        });
      }
      this.resolveCarContact(now);
    }
    for (const player of this.players) {
      if (player.car && !player.car.destroyed) this.keepCarInWorld(player.car);
    }

    for (const player of this.players) {
      if (player.car && !player.car.destroyed) {
        this.placeCar(player.car);
        this.updateDamageFx(player.car, dt);
      }
      if (player.mode === 'foot' && player.foot) player.foot.setVisible(!player.eliminated && !player.downed);
    }

    for (const player of this.players) {
      if (player.respawnAt && now >= player.respawnAt && !player.eliminated) this.respawnPlayer(player);
      if (player.downed && !player.eliminated && now >= player.reviveAt) this.revivePlayer(player);
    }

    this.updateEffects(dt);
    if (this.tracers) this.tracers.update(dt);
    const foci = this.players.map(p => {
      if (p.mode === 'drive' && p.car) return { x: p.car.x, z: p.car.z };
      return { x: p.foot.x, z: p.foot.z };
    });
    this.world.updateFoci(foci);
    if (this.vehicles) {
      this.vehicles.updateLODMulti(foci, now);
      const palDay = Number.isFinite(this._palDay) ? this._palDay : 1;
      this.vehicles.updateLights(1 - palDay);
    }
    if (this.ammoSystem) {
      const focus = foci[0] || { x: 0, z: 0 };
      this.ammoSystem.update(dt, { x: focus.x, y: this.world.getGround(focus.x, focus.z, 0) + 1, z: focus.z });
      this.ammoSystem.syncLoadedChunks(this.world.chunks);
    }
    if (this.destructibles) {
      this.destructibles.update(dt);
      this.destructibles.syncLoadedChunks(this.world.chunks);
    }
    if (this.draccoinSystem) {
      this.draccoinSystem.update(dt);
      this.draccoinSystem.syncLoadedChunks(this.world.chunks);
      for (const player of this.players) {
        if (player.downed || player.eliminated) continue;
        const pos = player.mode === 'drive' && player.car ? player.car : player.foot;
        if (!pos) continue;
        const coin = this.draccoinSystem.collectNear(pos.x, pos.z, player, 2.0);
        if (coin) {
          awardDraccoins(player, coin.value, false);
          this.showMessage((player.spec.name || 'Jugador') + ': +' + coin.value + ' Draccoins');
        }
      }
    }
    if (this.hiddenGrapple) {
      this.hiddenGrapple.update(dt);
      for (const player of this.players) {
        if (player.downed || player.eliminated || player.grappleOwned) continue;
        const pos = player.mode === 'drive' && player.car ? player.car : player.foot;
        if (!pos) continue;
        if (this.hiddenGrapple.tryCollect(pos.x, pos.z)) {
          grantGrapple(player, false);
          this.showMessage((player.spec.name || 'Jugador') + ' encontró el gancho antiguo');
        }
      }
    }
    if (this.ants) {
      const targets = this.players
        .filter(p => p.mode === 'foot' && !p.downed && !p.eliminated && p.foot)
        .map(p => ({
          x: p.foot.x,
          z: p.foot.z,
          onAttack: (damage) => this.damagePlayer(p, damage, null, performance.now())
        }));
      this.ants.update(dt, targets);
    }
    if (this.sacredGarden) {
      this.sacredGarden.update(dt);
      for (const player of this.players) {
        if (player.downed || player.eliminated) continue;
        const pos = player.mode === 'drive' && player.car ? player.car : player.foot;
        if (!pos) continue;
        this.sacredGarden.collectNear(pos.x, pos.z, player, 2.0);
      }
    }
    for (const player of this.players) {
      const pos = player.mode === 'drive' && player.car ? player.car : player.foot;
      if (player.grapple) player.grapple.updateVisual(pos ? { x: pos.x, y: pos.y, z: pos.z } : null);
      if (player.parachute && player.foot) {
        player.parachute.update(dt, { x: player.foot.x, y: player.foot.y, z: player.foot.z }, player.foot.yaw);
      }
    }
    this.checkGameOver();
  }

  resolveCarContact(now) {
    const a = this.players[0];
    const b = this.players[1];
    if (!a || !b || !a.car || !b.car || a.car.destroyed || b.car.destroyed) return;
    const pair = resolveCarPair(a.car, b.car);
    if (!pair || pair.closing <= 0.4) return;
    this.resolvePositions(a.car);
    this.resolvePositions(b.car);
    this.applyDamage(a, pair.damageA, b, now, 'choque', pair.victimDamageA);
    this.applyDamage(b, pair.damageB, a, now, 'choque', pair.victimDamageB);
    a.shake = Math.max(a.shake, Math.min(0.45, pair.closing * 0.018));
    b.shake = Math.max(b.shake, Math.min(0.45, pair.closing * 0.018));
    if (this.msgTimer <= 0) {
      if (pair.approachA > 1.8 && pair.approachA > pair.approachB) {
        this.showMessage((a.spec.name || 'P1') + ' embistió a ' + (b.spec.name || 'P2'));
      } else if (pair.approachB > 1.8) {
        this.showMessage((b.spec.name || 'P2') + ' embistió a ' + (a.spec.name || 'P1'));
      }
    }
  }

  updateDayNight(dt) {
    const prev = this.dayTime;
    this.dayTime = (this.dayTime + dt / 240) % 1;
    if (this.dayTime < prev) this.skyDayIndex = ((this.skyDayIndex || 0) + 1) % 100000;
    let focus = null;
    const player = this.players && this.players[0];
    if (player) {
      if (player.mode === 'drive' && player.car && !player.car.destroyed) {
        focus = { x: player.car.x, y: player.car.group.position.y + 1, z: player.car.z };
      } else if (player.foot) {
        focus = { x: player.foot.x, y: player.foot.y + 1, z: player.foot.z };
      }
    }
    if (this.sky && focus) {
      const st = this.sky.update(dt, focus, this.dayTime, this.skyDayIndex || 0);
      const pal = st.palette;
      this._palDay = pal.day;
      if (this.scene.fog) this.scene.fog.color.setRGB(pal.fog[0], pal.fog[1], pal.fog[2]);
      if (this.hemi) {
        this.hemi.intensity = pal.hemiIntensity;
        this.hemi.color.setRGB(0.5 + pal.day * 0.22, 0.6 + pal.day * 0.2, 0.78 + pal.day * 0.12);
      }
      if (this.sun) {
        const dir = st.sunDirection;
        const dy = Math.max(dir.y, 0.06);
        this.sun.position.set(focus.x + dir.x * 150, focus.y + dy * 150, focus.z + dir.z * 150);
        this.sun.target.position.set(focus.x, focus.y, focus.z);
        this.sun.target.updateMatrixWorld();
        const dim = st.eclipse && st.eclipse.type === 'solar' ? 1 - 0.82 * st.eclipse.magnitude : 1;
        this.sun.intensity = (0.05 + pal.sunIntensity * 1.12) * dim;
        this.sun.color.setRGB(pal.sunColor[0], pal.sunColor[1], pal.sunColor[2]);
      }
      if (this.moon) {
        const dir = st.sunDirection;
        this.moon.position.set(focus.x - dir.x * 150, focus.y + Math.max(-dir.y, 0.15) * 150, focus.z - dir.z * 150);
        this.moon.target.position.set(focus.x, focus.y, focus.z);
        this.moon.target.updateMatrixWorld();
        const mcol = pal.moonColor || [0.62, 0.72, 1.0];
        this.moon.color.setRGB(mcol[0], mcol[1], mcol[2]);
        const lunar = st.eclipse && st.eclipse.type === 'lunar' ? 1 + st.eclipse.magnitude * 0.5 : 1;
        this.moon.intensity = (pal.moonIntensity || 0) * 1.2 * lunar;
      }
      if (this.water) this.water.material.color.setRGB(pal.water[0], pal.water[1], pal.water[2]);
      if (this.world && this.world.setNightFactor) this.world.setNightFactor(1 - pal.day, focus);
    }
    if (focus) {
      let biome = '';
      let zone = '';
      if (this.terrain && this.terrain.isRegionWorld && this.terrain.regionAt) {
        const reg = this.terrain.regionAt(focus.x, focus.z);
        biome = reg ? reg.biome : '';
      } else if (this.terrain && this.terrain.zoneAt) {
        biome = this.terrain.zoneAt(focus.x, focus.z);
      }
      if (this.terrain && this.terrain.zoneAt) zone = this.terrain.zoneAt(focus.x, focus.z) || '';
      if (this.audio) this.audio.setBiome(zone, biome);
      if (this.world && this.world.tickSeason) this.world.tickSeason(dt);
      if (this.seasonClock && this.world && this.world.setSeason) {
        const seasonKey = this.cyprex
          ? seasonFromDayTime(this.dayTime).key
          : this.seasonClock.update(this.skyDayIndex || 0).season.key;
        this.world.setSeason(seasonKey);
        if (this.weather) {
          const w = this.weather.update(dt, focus, seasonKey, biome, this.skyDayIndex || 0, this.dayTime);
          const dim = 1 - Math.min(0.55, (w.overcast || 0) * 0.45);
          if (this.sun) this.sun.intensity *= dim;
          if (this.hemi) this.hemi.intensity *= dim;
          const night = 1 - (Number.isFinite(this._palDay) ? this._palDay : 1);
          if (this.hemi && night > 0.3) {
            const fill = 0.16 + night * 0.18;
            if (this.hemi.intensity < fill) this.hemi.intensity = fill;
            this.hemi.color.setRGB(0.46 + night * 0.08, 0.56 + night * 0.08, 0.78 + night * 0.06);
          }
        }
      }
    }
  }

  async playSharedTape() {
    try {
      const rows = await mediaStore.list('audio');
      if (!rows.length) { this.showMessage('No hay cintas grabadas todavía'); return; }
      const item = rows[0];
      if (!item.blob) { this.showMessage('Cinta vacía'); return; }
      const url = URL.createObjectURL(item.blob);
      const audioEl = new Audio(url);
      audioEl.volume = 0.9;
      audioEl.play().catch(() => {});
      const ms = ((item.duration || 20) + 3) * 1000;
      setTimeout(() => URL.revokeObjectURL(url), ms);
      this.showMessage('Cinta compartida: ' + (item.title || 'grabación'));
    } catch (e) {
      this.showMessage('No se pudo reproducir la cinta');
    }
  }

  updateCameraLook(player, pad, dt) {
    const sens = 2.4 * dt;
    player.cam.yaw += pad.lookX * sens * LOOK_X_SIGN;
    player.cam.pitch = clamp(player.cam.pitch + pad.lookY * sens * LOOK_Y_SIGN, -0.42, 1.08);
    if (Math.abs(pad.lookX) > 0.05 || Math.abs(pad.lookY) > 0.05) this.lastLookAt = performance.now();
  }

  resolvePositions(car) {
    const result = resolveWorldCollision(car, this.world, car.x, car.z);
    if (result.hit) {
      car.x = result.x;
      car.z = result.z;
    }
    const y = car.flight ? car.y : this.world.getGround(car.x, car.z, car.group.position.y) + 0.03;
    car.group.position.set(car.x, y, car.z);
    car.group.rotation.y = car.angle;
  }

  placeCar(car) {
    if (!car || !car.group) return;
    const y = car.flight ? car.y
      : car.water ? Math.max(this.world.getGround(car.x, car.z, car.group.position.y), SEA_LEVEL - 0.45) + 0.1
      : this.world.getGround(car.x, car.z, car.group.position.y) + 0.03;
    car.group.position.set(car.x, y, car.z);
    car.group.rotation.y = car.angle;
  }

  keepCarInWorld(car) {
    if (!car) return;
    if (car.flight) {
      if (this.terrain.mapBounds) {
        const b = this.terrain.mapBounds;
        car.x = clamp(car.x, b.minX + 3, b.maxX - 3);
        car.z = clamp(car.z, b.minZ + 3, b.maxZ - 3);
      } else {
        const r = Math.hypot(car.x, car.z);
        if (r > 705) {
          car.x = (car.x / r) * 705;
          car.z = (car.z / r) * 705;
          car.speed *= 0.3;
        }
      }
      if (this.world.bounds) {
        const hw = this.world.bounds.halfW - 3;
        const hd = this.world.bounds.halfD - 3;
        car.x = clamp(car.x, -hw, hw);
        car.z = clamp(car.z, -hd, hd);
      }
      const ground = this.world.getGround(car.x, car.z, car.y);
      car.y = Math.max(car.y, ground + (car.hoverHeight || 0.9) * 0.4);
      car.group.position.y = car.y;
      return;
    }
    const ground = this.world.getGround(car.x, car.z, car.group.position.y);
    if (car.lastSafeX === undefined) {
      car.lastSafeX = car.x;
      car.lastSafeZ = car.z;
    }
    let outside = false;
    if (this.terrain.mapBounds) {
      const b = this.terrain.mapBounds;
      if (car.x < b.minX + 3 || car.x > b.maxX - 3 || car.z < b.minZ + 3 || car.z > b.maxZ - 3) outside = true;
    } else if (Math.hypot(car.x, car.z) > 705) {
      outside = true;
    }
    if (this.world.bounds) {
      const hw = this.world.bounds.halfW - 3;
      const hd = this.world.bounds.halfD - 3;
      if (car.x < -hw || car.x > hw || car.z < -hd || car.z > hd) outside = true;
    }
    if (ground < SEA_LEVEL - 0.2 && !car.water || outside) {
      car.x = car.lastSafeX;
      car.z = car.lastSafeZ;
      car.speed *= 0.2;
      car.knockX = 0;
      car.knockZ = 0;
      car.group.position.y = this.world.getGround(car.x, car.z, car.group.position.y) + 0.03;
    } else {
      car.lastSafeX = car.x;
      car.lastSafeZ = car.z;
    }
  }

  tryDeployParachute(player) {
    if (!player || !player.foot || player.mode !== 'foot') return false;
    if (player.foot.onGround || player.parachuteActive) return false;
    if (player.grapple && player.grapple.attached) return false;
    if (!player.parachute) return false;
    player.parachuteActive = true;
    player.parachute.deploy();
    this.showMessage((player.spec.name || 'Jugador') + ': paracaídas abierto');
    return true;
  }

  tryUseGrapple(player, pad) {
    if (!player || !player.grapple || player.mode !== 'foot' || !player.foot) return false;
    if (player.grapple.attached) {
      if (player.grapple.retracting) {
        player.grapple.release();
        this.showMessage((player.spec.name || 'Jugador') + ': gancho suelto');
      } else {
        player.grapple.startRetract();
        this.showMessage((player.spec.name || 'Jugador') + ': retrayendo gancho');
      }
      return true;
    }
    if (!player.grappleOwned || !pad || !pad.buttons.aim) return false;
    const origin = new THREE.Vector3(player.foot.x, player.foot.y + 1.35, player.foot.z);
    const cosP = Math.cos(player.cam.pitch);
    const dir = new THREE.Vector3(
      Math.sin(player.cam.yaw) * cosP,
      -Math.sin(player.cam.pitch),
      Math.cos(player.cam.yaw) * cosP
    );
    if (!player.grapple.tryAttach(origin, dir)) return false;
    player.foot.onGround = false;
    player.foot.velY = 0;
    player.parachuteActive = false;
    player.parachute.stow();
    this.showMessage((player.spec.name || 'Jugador') + ': enganchado · E retrae');
    return true;
  }

  tryRescueOrb(player) {
    if (!this.sacredGarden || !player || player.mode !== 'foot' || !player.foot) return false;
    const orb = this.sacredGarden.nearestFor(player.foot.x, player.foot.z, 3.0);
    if (!orb) return false;
    this.sacredGarden.rescue(orb, player);
    this.showMessage((player.spec.name || 'Jugador') + ' rescató un orbe verde');
    return true;
  }

  rescueOrb(orb, collector) {
    if (!orb || !collector) return;
    collector.orbs = (collector.orbs || 0) + 1;
    collector.score += ORB_POINTS_MULTI;
    if (collector.orbs % ORBS_PER_EXTRA_LIFE === 0) {
      if (this.mode === 'lives') collector.lives += 1;
      else collector.score += 100;
      this.showMessage((collector.spec.name || 'Jugador') + ': ¡vida extra!');
    }
    this.updateHud();
  }

  nahualNight() {
    return this.dayTime < 0.2 || this.dayTime >= 0.8;
  }

  cyclePlayerNahual(player) {
    if (!player || player.mode !== 'foot' || player.downed || player.eliminated) return;
    if (!this.nahualNight()) {
      this.showMessage('El nahual solo despierta de noche');
      return;
    }
    const idx = player.nahual === 'none' ? 0 : (NAHUAL_FORMS.indexOf(player.nahual) + 1);
    this.applyPlayerNahual(player, idx >= NAHUAL_FORMS.length ? 'none' : NAHUAL_FORMS[idx]);
  }

  applyPlayerNahual(player, form, reason) {
    if (!player || !player.foot) return;
    if (form === 'none') {
      if (player.nahualApi) { player.nahualApi.dispose(); player.nahualApi = null; }
      if (player.nahualGroup) { this.scene.remove(player.nahualGroup); player.nahualGroup = null; }
      player.nahual = 'none';
      player.foot.setVisible(true);
      player.foot.radius = 0.45;
      if (reason) this.showMessage((player.spec.name || 'Jugador') + ': ' + reason);
      this.updateHud();
      return;
    }
    const info = NAHUAL_INFO[form];
    if (!info) return;
    if (player.nahualApi) { player.nahualApi.dispose(); player.nahualApi = null; }
    if (player.nahualGroup) { this.scene.remove(player.nahualGroup); player.nahualGroup = null; }
    player.nahual = form;
    player.foot.setVisible(false);
    player.foot.radius = info.radius || 0.45;
    const api = createNahualForm(form);
    player.nahualApi = api;
    player.nahualGroup = api.group;
    player.nahualGroup.position.set(player.foot.x, player.foot.y, player.foot.z);
    player.nahualGroup.rotation.y = player.foot.yaw;
    this.scene.add(player.nahualGroup);
    this.showMessage((player.spec.name || 'Jugador') + ': ' + info.icon + ' ' + info.name);
    this.updateHud();
  }

  meleePlayer(player) {
    if (!player || player.mode !== 'foot' || player.downed || player.eliminated || player.meleeCooldown > 0 || !player.foot) return;
    if (player.nahual !== 'none') return;
    player.meleeCooldown = MELEE_INFO.cooldown;
    const origin = { x: player.foot.x, z: player.foot.z };
    const yaw = player.cam.yaw;
    const now = performance.now();
    let hit = false;
    spawnMeleeFx(this.scene, player.foot.x, player.foot.y, player.foot.z, yaw, '#8df4ff');

    for (const other of this.players) {
      if (other === player || other.mode !== 'foot' || other.downed || other.eliminated || !other.foot) continue;
      if (!isMeleeTargetInRange(origin, yaw, other.foot, MELEE_INFO.range, MELEE_INFO.arc)) continue;
      this.damagePlayer(other, MELEE_INFO.damage, player, now);
      hit = true;
    }

    if (this.destructibles) {
      for (const prop of [...this.destructibles.props]) {
        if (!prop.active || prop.destroyed) continue;
        if (!isMeleeTargetInRange(origin, yaw, prop, MELEE_INFO.range + 0.4, MELEE_INFO.arc)) continue;
        this.destructibles.damage(prop, MELEE_INFO.damage, player.slot);
        hit = true;
      }
    }

    if (this.ants) {
      for (const ant of this.ants.aliveAnts()) {
        if (!isMeleeTargetInRange(origin, yaw, ant, MELEE_INFO.range, MELEE_INFO.arc)) continue;
        this.ants.damage(ant, MELEE_INFO.damage);
        hit = true;
      }
    }

    for (const other of this.players) {
      if (other === player || !other.car || other.car.destroyed) continue;
      if (!isMeleeTargetInRange(origin, yaw, other.car, MELEE_INFO.range + 1.0, MELEE_INFO.arc)) continue;
      this.applyDamage(other, MELEE_INFO.damage, player, now, 'melee', MELEE_INFO.damage, 40);
      hit = true;
    }

    if (hit) this.showMessage((player.spec.name || 'Jugador') + ': golpe cuerpo a cuerpo');
  }

  renderInventory(player) {
    const overlay = document.getElementById('mp-inventory');
    const content = document.getElementById('mp-inventory-content');
    if (!overlay || !content || !player) return;
    overlay.classList.remove('hidden');
    const weaponPrices = {};
    for (const weapon of getWeaponList()) weaponPrices[weapon.id] = weaponPrice(weapon.id);
    const ammoPacks = {};
    for (const type of getAmmoTypes()) ammoPacks[type.id] = ammoPack(type.id);
    renderInventory(content, player, {
      playerLabel: 'JUGADOR ' + (player.slot + 1),
      points: player.draccoins,
      pointsLabel: 'DRACCOINS',
      orbs: player.orbs || 0,
      extraLives: player.lives,
      extraLivesLabel: 'VIDAS',
      ownedWeapons: player.ownedWeapons,
      grappleOwned: player.grappleOwned,
      weaponPrices,
      ammoPacks,
      grapplePrice: grapplePrice(),
      onClose: () => this.closeInventory(),
      onSelectWeapon: (id) => {
        switchWeapon(player.loadout, id);
        player.reloadTimer = 0;
        this.renderInventory(player);
      },
      onBuyWeapon: (id) => this.buyPlayerWeapon(player, id),
      onBuyAmmo: (type) => this.buyPlayerAmmo(player, type),
      onBuyGrapple: () => this.buyPlayerGrapple(player)
    });
  }

  buyPlayerWeapon(player, id) {
    if (!player || ownsWeapon(player, id)) return;
    const cost = weaponPrice(id);
    if (!spendDraccoins(player, cost, false)) {
      this.showMessage('Sin Draccoins para ' + id);
      return;
    }
    grantWeapon(player, id, false);
    unlockWeapon(player.loadout, id, { equip: true, fill: true });
    player.reloadTimer = 0;
    this.showMessage((player.spec.name || 'Jugador') + ' compró ' + id);
    this.updateHud();
    this.renderInventory(player);
  }

  buyPlayerAmmo(player, typeId) {
    if (!player) return;
    const type = getAmmoTypes().find(t => t.id === typeId);
    const weapon = getWeaponList().find(w => w.ammoType === typeId);
    if (!type || !weapon || !ownsWeapon(player, weapon.id)) return;
    const pack = ammoPack(typeId);
    const state = player.loadout.weapons[weapon.id];
    if (!state) return;
    if (state.reserve >= (type.maxReserve || 999)) {
      this.showMessage('Munición completa');
      return;
    }
    if (!spendDraccoins(player, pack.price, false)) {
      this.showMessage('Sin Draccoins');
      return;
    }
    const added = addAmmo(player.loadout, typeId, pack.amount);
    if (added <= 0) {
      awardDraccoins(player, pack.price, false);
      this.showMessage('Munición completa');
      return;
    }
    this.showMessage((player.spec.name || 'Jugador') + ': +' + added + ' munición');
    this.updateHud();
    this.renderInventory(player);
  }

  buyPlayerGrapple(player) {
    if (!player || player.grappleOwned) return;
    const cost = grapplePrice();
    if (!spendDraccoins(player, cost, false)) {
      this.showMessage('Sin Draccoins para el gancho');
      return;
    }
    grantGrapple(player, false);
    if (this.hiddenGrapple) {
      this.hiddenGrapple.dispose();
      this.hiddenGrapple = null;
    }
    this.showMessage((player.spec.name || 'Jugador') + ' compró el gancho');
    this.updateHud();
    this.renderInventory(player);
  }

  openInventory(player) {
    if (this.inventoryOpen || this.phase === 'over') return;
    this.inventoryOpen = true;
    this.inventoryOwner = player.slot;
    this.paused = true;
    if (this.clock) this.clock.getDelta();
    this.renderInventory(player);
    const overlay = document.getElementById('mp-inventory');
    if (this.uiNav && overlay) {
      this.uiNav.open(overlay, {
        onBack: () => this.closeInventory(),
        hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR'
      });
    }
    this.startInventoryPadTimer();
  }

  startInventoryPadTimer() {
    if (this._inventoryPadTimer) clearInterval(this._inventoryPadTimer);
    this._inventoryPadTimer = setInterval(() => {
      if (!this.inventoryOpen) {
        clearInterval(this._inventoryPadTimer);
        this._inventoryPadTimer = null;
        return;
      }
      for (const manager of this.gamepads) {
        const pad = manager.poll();
        if (pad.connected && (pad.justPressed.inventory || pad.justPressed.pause)) {
          this.closeInventory();
          break;
        }
      }
    }, 80);
  }

  closeInventory() {
    if (this._inventoryPadTimer) {
      clearInterval(this._inventoryPadTimer);
      this._inventoryPadTimer = null;
    }
    this.inventoryOpen = false;
    this.inventoryOwner = null;
    this.paused = false;
    if (this.clock) this.clock.getDelta();
    const overlay = document.getElementById('mp-inventory');
    if (overlay) overlay.classList.add('hidden');
    if (this.uiNav && overlay) this.uiNav.close(overlay);
  }

  tryPickupAmmo(player) {
    if (!this.ammoSystem || !player.foot || player.mode !== 'foot') return false;
    const item = this.ammoSystem.findNearest(player.foot.x, player.foot.y + 0.8, player.foot.z, 2.5);
    if (!item) return false;
    const result = this.ammoSystem.pickupItem(item, player.loadout);
    if (result && result.full) {
      this.showMessage('Munición completa');
    } else if (result) {
      this.showMessage('+' + result.amount + ' munición');
    }
    return true;
  }

  firePlayerWeapon(player) {
    if (!player || player.mode !== 'foot' || player.eliminated || player.fireCooldown > 0 || player.reloadTimer > 0) return;
    if (player.nahual !== 'none') return;
    const weapon = getCurrentWeapon(player.loadout);
    const ammo = getCurrentAmmo(player.loadout);
    if (ammo.mag <= 0) {
      player.fireCooldown = 0.25;
      this.showMessage((player.spec.name || 'Jugador') + ': sin munición');
      return;
    }
    consumeRound(player.loadout);
    player.fireCooldown = weapon.cooldown;
    const aim = new THREE.Vector3(
      Math.sin(player.cam.yaw) * Math.cos(player.cam.pitch),
      -Math.sin(player.cam.pitch),
      Math.cos(player.cam.yaw) * Math.cos(player.cam.pitch)
    ).normalize();
    const forward = new THREE.Vector3(Math.sin(player.cam.yaw), 0, Math.cos(player.cam.yaw));
    const muzzle = new THREE.Vector3(player.foot.x, player.foot.y + 1.25, player.foot.z).addScaledVector(forward, 0.5);
    const targets = [];
    const playerTargets = new Map();
    const balloonTargets = new Map();
    for (const other of this.players) {
      if (other === player || other.downed || other.eliminated) continue;
      if (other.car && !other.car.destroyed) {
        for (const mesh of other.car.hitMeshes || []) targets.push(mesh);
      }
      if (other.mode === 'foot' && other.foot && other.foot.group.visible) {
        other.foot.group.traverse(child => {
          if (child.isMesh) {
            targets.push(child);
            playerTargets.set(child, other);
          }
        });
      }
      if (this.mode === 'balloons' && other.balloons && other.lives > 0) {
        for (const mesh of other.balloons.getHitMeshes()) {
          targets.push(mesh);
          balloonTargets.set(mesh, other);
        }
      }
    }
    if (this.destructibles) targets.push(...this.destructibles.hitMeshes);
    if (this.ants) targets.push(...this.ants.getHitMeshes());
    const carHits = new Map();
    const propHits = new Map();
    const playerHits = new Map();
    const balloonHits = new Set();
    const antHits = new Map();
    for (let i = 0; i < (weapon.pellets || 1); i++) {
      const dir = aim.clone();
      if (weapon.spread) {
        dir.x += (Math.random() - 0.5) * weapon.spread;
        dir.y += (Math.random() - 0.5) * weapon.spread * 0.7;
        dir.z += (Math.random() - 0.5) * weapon.spread;
        dir.normalize();
      }
      this.raycaster.set(this.cameras[player.slot].position, dir);
      this.raycaster.far = weapon.range;
      const hits = this.raycaster.intersectObjects(targets, false);
      let end = muzzle.clone().addScaledVector(dir, weapon.range);
      if (hits.length) {
        const hit = hits[0];
        end = hit.point.clone();
        const playerHit = playerTargets.get(hit.object);
        const balloonOwner = balloonTargets.get(hit.object);
        const data = hit.object.userData;
        if (balloonOwner) {
          balloonHits.add(balloonOwner);
        } else if (playerHit) {
          playerHits.set(playerHit, (playerHits.get(playerHit) || 0) + weapon.damage);
        } else if (data && data.kind === 'vehicle' && data.car) {
          const owner = this.players.find(p => p.slot === data.car.ownerSlot);
          if (owner && owner !== player) carHits.set(owner, (carHits.get(owner) || 0) + weapon.damage);
        } else if (data && data.kind === 'destructible' && data.entity) {
          propHits.set(data.entity, (propHits.get(data.entity) || 0) + weapon.damage);
        } else if (data && data.kind === 'ant' && data.entity) {
          antHits.set(data.entity, (antHits.get(data.entity) || 0) + weapon.damage);
        }
      }
      this.spawnTracer(muzzle, end);
    }
    const now = performance.now();
    for (const target of balloonHits) {
      this.loseBalloon(target, player, 'globo');
    }
    for (const [target, damage] of playerHits) {
      this.damagePlayer(target, damage, player, now);
    }
    for (const [owner, damage] of carHits) {
      this.applyDamage(owner, damage, player, now, 'disparo', damage, 40);
    }
    if (this.destructibles) {
      for (const [entity, damage] of propHits) {
        this.destructibles.damage(entity, damage, player.slot);
      }
    }
    if (this.ants) {
      for (const [entity, damage] of antHits) this.ants.damage(entity, damage);
    }
    this.updateHud();
  }

  reloadPlayerWeapon(player) {
    if (!player || player.reloadTimer > 0 || !canReload(player.loadout)) return;
    player.reloadTimer = getCurrentWeapon(player.loadout).reload;
    this.showMessage((player.spec.name || 'Jugador') + ': recargando');
  }

  switchPlayerWeapon(player, direction = 'next') {
    if (!player || player.eliminated) return;
    const weapon = switchWeapon(player.loadout, direction);
    if (!weapon) return;
    player.reloadTimer = 0;
    this.showMessage((player.spec.name || 'Jugador') + ': ' + weapon.name);
  }

  spawnTracer(from, to) {
    if (this.tracers) this.tracers.spawn(from, to);
  }

  applyExplosionToCars(x, z, radius, damage, source) {
    const sourcePlayer = typeof source === 'number'
      ? this.players.find(p => p.slot === source)
      : source;
    const now = performance.now();
    for (const player of this.players) {
      if (player.car && !player.car.destroyed && Math.hypot(player.car.x - x, player.car.z - z) < radius) {
        this.applyDamage(player, damage * 0.65, sourcePlayer && sourcePlayer !== player ? sourcePlayer : null, now, 'explosion');
      }
      if (player.mode === 'foot' && !player.downed && !player.eliminated && player.foot) {
        if (Math.hypot(player.foot.x - x, player.foot.z - z) < radius) {
          this.damagePlayer(player, damage * 0.75, sourcePlayer && sourcePlayer !== player ? sourcePlayer : null, now);
        }
      }
    }
  }

  tryEnter(player) {
    if (!player || !player.foot || player.mode !== 'foot') return false;
    let car = null;
    let best = 4.8;
    for (const candidate of this.vehicles.cars) {
      if (!candidate || candidate.destroyed) continue;
      if (candidate.driver && candidate.driver !== player) continue;
      const d = Math.hypot(player.foot.x - candidate.x, player.foot.z - candidate.z);
      if (d < best) {
        best = d;
        car = candidate;
      }
    }
    if (!car) {
      this.showMessage('Acércate a un coche libre para subir');
      return false;
    }
    const owner = car.ownerSlot !== null && car.ownerSlot !== undefined
      ? this.players.find(p => p.slot === car.ownerSlot)
      : null;
    this.enterCar(player, car);
    if (owner && owner !== player) {
      this.showMessage((player.spec.name || 'Jugador') + ' robó el coche de ' + (owner.spec.name || 'rival'));
    }
    return true;
  }

  mountRider(player) {
    const car = player.car;
    const seat = car && car.group && car.group.userData.seat;
    if (!seat || !player.foot) return false;
    const group = player.foot.group;
    if (group.parent !== car.group) car.group.add(group);
    group.position.set(seat.x, seat.y, seat.z);
    group.rotation.set(0, 0, 0);
    group.scale.setScalar(seat.scale || 1);
    group.visible = true;
    player.mountedRider = true;
    return true;
  }

  unmountRider(player) {
    if (!player.foot) return;
    const group = player.foot.group;
    if (group.parent !== this.scene) this.scene.add(group);
    group.scale.setScalar(1);
    player.mountedRider = false;
  }

  enterCar(player, car = player.car) {
    if (!car || car.destroyed) return;
    if (car.driver && car.driver !== player) return;
    player.car = car;
    if (player.grapple) player.grapple.release();
    player.parachuteActive = false;
    if (player.parachute) player.parachute.stow();
    player.mode = 'drive';
    car.driver = player;
    car.parked = false;
    car.group.visible = true;
    if (!this.mountRider(player)) player.foot.setVisible(false);
    player.cam.yaw = car.angle;
    player.cam.pitch = 0.28;
    player.cam.snap = true;
    player.input.throttle = 0;
    player.input.steer = 0;
    player.input.brake = false;
    player.input.turbo = false;
    player.input.ascend = false;
    player.input.descend = false;
  }

  exitCar(player) {
    const car = player.car;
    if (!car) return;
    const wasFlight = !!car.flight;
    const wasY = car.group.position.y;
    const rightX = Math.cos(car.angle);
    const rightZ = -Math.sin(car.angle);
    const x = car.x + rightX * 2.4;
    const z = car.z + rightZ * 2.4;
    this.unmountRider(player);
    if (wasFlight) {
      const ground = this.world.getGround(car.x, car.z, wasY);
      car.y = Math.max(ground, SEA_LEVEL - 0.4) + (car.hoverHeight || 0.9);
      car.verticalSpeed = 0;
      car.group.position.y = car.y;
      car.group.rotation.x = 0;
    }
    player.mode = 'foot';
    car.driver = null;
    car.parked = true;
    car.speed = 0;
    car.knockX = 0;
    car.knockZ = 0;
    player.foot.teleport(x, z, car.angle);
    player.parachuteActive = false;
    if (wasFlight) {
      player.foot.y = Math.max(wasY, this.world.getGround(x, z, wasY) + 0.45);
      player.foot.velY = 0;
      player.foot.onGround = false;
      const altitude = player.foot.y - this.world.getGround(x, z, player.foot.y);
      if (altitude > 3.1) {
        player.parachuteActive = true;
        player.parachute.deploy();
      }
      player.foot.group.position.y = player.foot.y;
    }
    if (!player.parachuteActive) player.parachute.stow();
    player.foot.setVisible(true);
    player.cam.yaw = car.angle;
    player.cam.pitch = 0.22;
    player.cam.snap = true;
  }

  applyDamage(player, amount, source, now, cause, scoreAmount = amount, cooldownMs = 280) {
    if (!player || player.eliminated || !player.car || player.car.destroyed) return 0;
    const applied = this.vehicles.damageCar(player.car, amount, source ? source.slot : null, now, cooldownMs);
    if (applied > 0) {
      player.damage += applied;
      player.flash = 0.25;
      if (source && source !== player && scoreAmount > 0) {
        source.score += Math.round(Math.min(scoreAmount, applied));
      }
      if (player.car.destroyed) {
        this.handleDestroyed(player, source, now, cause);
      }
    }
    return applied;
  }

  damagePlayer(player, amount, source, now) {
    if (!player || player.eliminated || player.downed || player.mode !== 'foot') return 0;
    const applied = Math.min(player.hp, Math.max(0, amount));
    player.hp = Math.max(0, player.hp - amount);
    player.damage += applied;
    player.flash = 0.25;
    if (source && source !== player) source.score += Math.round(applied);
    if (player.hp <= 0) this.downPlayer(player, source, now);
    return applied;
  }

  loseBalloon(player, source, reason = 'golpe', announce = true) {
    if (this.mode !== 'balloons' || !player || player.eliminated || player.lives <= 0) return false;
    player.lives = Math.max(0, player.lives - 1);
    if (player.balloons) player.balloons.pop();
    if (source && source !== player && reason === 'globo') source.score += 50;
    if (player.lives <= 0) {
      this.eliminatePlayer(player, source);
      if (announce) this.showMessage((player.spec.name || 'Jugador') + ' se quedó sin globos');
      return true;
    }
    if (announce) {
      this.showMessage((player.spec.name || 'Jugador') + ': globo reventado · quedan ' + player.lives);
    }
    return true;
  }

  eliminatePlayer(player, source) {
    if (!player || player.eliminated) return;
    player.eliminated = true;
    player.downed = false;
    player.respawnAt = 0;
    player.reviveAt = 0;
    player.mode = 'foot';
    if (player.car) {
      player.car.group.visible = false;
      player.car.speed = 0;
    }
    if (player.foot) player.foot.setVisible(false);
    if (player.balloons) player.balloons.hide();
    this.checkGameOver();
  }

  downPlayer(player, source, now) {
    if (!player || player.downed || player.eliminated) return;
    player.downed = true;
    player.hp = 0;
    player.reviveAt = now + 2600;
    player.mode = 'foot';
    player.parachuteActive = false;
    if (player.parachute) player.parachute.stow();
    if (player.grapple) player.grapple.release();
    player.foot.setVisible(false);
    if (this.mode === 'lives') {
      player.lives = Math.max(0, player.lives - 1);
    } else if (this.mode === 'balloons') {
      this.loseBalloon(player, source, 'derribo', false);
    }
    if (player.lives <= 0 && (this.mode === 'lives' || this.mode === 'balloons')) {
      player.eliminated = true;
      player.reviveAt = 0;
    }
    if (source && source !== player) {
      source.kos += 1;
      source.score += 100;
    }
    this.showMessage((player.spec.name || 'Jugador') + ' fue derribado');
  }

  revivePlayer(player) {
    if (!player || !player.downed || player.eliminated) return;
    player.downed = false;
    player.hp = player.maxHp || 100;
    player.reviveAt = 0;
    player.parachuteActive = false;
    if (player.parachute) player.parachute.stow();
    if (player.grapple) player.grapple.release();
    player.foot.setVisible(true);
    const car = player.car;
    if (car && !car.destroyed) {
      const rightX = Math.cos(car.angle);
      const rightZ = -Math.sin(car.angle);
      player.foot.teleport(car.x + rightX * 2.4, car.z + rightZ * 2.4, car.angle);
    }
    player.cam.snap = true;
    this.showMessage((player.spec.name || 'Jugador') + ' se reincorporó');
  }

  handleDestroyed(player, source, now, cause) {
    if (player.destroyedHandled) return;
    player.destroyedHandled = true;
    const car = player.car;
    if (car) {
      car.group.visible = false;
      car.speed = 0;
      car.knockX = 0;
      car.knockZ = 0;
      this.spawnExplosion(car);
    }
    if (player.mode === 'drive') this.exitCarToWreck(player);
    if (this.mode === 'lives') {
      player.lives = Math.max(0, player.lives - 1);
    } else if (this.mode === 'balloons') {
      this.loseBalloon(player, source, 'destruccion', false);
    }
    if (source && source !== player) {
      source.kos += 1;
      source.score += 100;
    }
    player.respawnAt = now + 3200;
    if (player.lives <= 0 && (this.mode === 'lives' || this.mode === 'balloons')) {
      player.eliminated = true;
      player.foot.setVisible(false);
      player.respawnAt = 0;
    }
    const by = source ? ' por ' + (source.spec.name || 'el rival') : '';
    this.showMessage((player.spec.name || 'Jugador') + ' destruyó su coche' + by);
  }

  exitCarToWreck(player) {
    const car = player.car;
    if (!car) return;
    const wasFlight = !!car.flight;
    const wasY = car.group.position.y;
    const rightX = Math.cos(car.angle);
    const rightZ = -Math.sin(car.angle);
    this.unmountRider(player);
    player.mode = 'foot';
    car.driver = null;
    player.foot.teleport(car.x + rightX * 2.7, car.z + rightZ * 2.7, car.angle);
    player.parachuteActive = false;
    if (wasFlight) {
      player.foot.y = Math.max(wasY, this.world.getGround(player.foot.x, player.foot.z, wasY) + 0.35);
      player.foot.velY = 0;
      player.foot.onGround = false;
      const altitude = player.foot.y - this.world.getGround(player.foot.x, player.foot.z, player.foot.y);
      if (altitude > 3.1) {
        player.parachuteActive = true;
        player.parachute.deploy();
      }
      player.foot.group.position.y = player.foot.y;
    }
    if (!player.parachuteActive) player.parachute.stow();
    player.foot.setVisible(true);
    player.cam.snap = true;
  }

  respawnPlayer(player) {
    if (player.eliminated) return;
    const old = player.car;
    if (old) this.vehicles.removeCar(old, true);
    const pos = this.findRespawnNear(player.foot ? player.foot.x : 0, player.foot ? player.foot.z : 0);
    const spec = player.spec;
    let car;
    if (spec.design) {
      car = this.vehicles.spawnCustom(spec.design, pos.x, pos.z, pos.angle, 'mp', this.world.getGround(pos.x, pos.z, 0));
    } else {
      car = this.vehicles.spawnParked({
        x: pos.x,
        z: pos.z,
        angle: pos.angle,
        preset: spec.carId,
        chunkKey: 'mp',
        y: this.world.getGround(pos.x, pos.z, 0)
      }, this.seed);
    }
    car.ownerSlot = player.slot;
    car.driver = null;
    car.parked = true;
    car.displayName = spec.carName || car.preset.name || 'Vehiculo';
    car.health = car.maxHealth;
    car.group.visible = true;
    player.car = car;
    player.respawnAt = 0;
    player.destroyedHandled = false;
    player.mode = 'foot';
    player.parachuteActive = false;
    if (player.parachute) player.parachute.stow();
    if (player.grapple) player.grapple.release();
    if (player.foot) player.foot.setVisible(!player.eliminated);
    this.showMessage('Coche listo · E para subir');
    this.world.updateFoci(this.players.map(p => ({ x: p.car ? p.car.x : 0, z: p.car ? p.car.z : 0 })));
  }

  findRespawnNear(x, z) {
    for (let ring = 4; ring <= 54; ring += 4) {
      const steps = 10;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = x + Math.cos(a) * ring;
        const pz = z + Math.sin(a) * ring;
        if (this.spotFree(px, pz, 2.4, 4.8, 1.8)) return { x: px, z: pz, angle: 0 };
      }
    }
    return { x: x + 6, z: z, angle: 0 };
  }

  scoreWinner() {
    if (this.players[0].score === this.players[1].score) return null;
    return this.players[0].score > this.players[1].score ? this.players[0] : this.players[1];
  }

  checkGameOver() {
    if (this.phase === 'over' || this.phase === 'countdown') return;
    if (this.mode === 'lives' || this.mode === 'balloons') {
      const alive = this.players.filter(p => !p.eliminated && p.lives > 0);
      if (alive.length <= 1) this.endGame(alive.length === 1 ? alive[0] : null);
    }
  }

  endGame(winner) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.paused = false;
    this.onPause(false, '');
    this.onResult({
      winnerSlot: winner ? winner.slot : null,
      winnerName: winner ? (winner.spec.name || 'Jugador ' + (winner.slot + 1)) : 'Empate',
      mode: this.mode,
      players: this.players.map(p => ({
        slot: p.slot,
        name: p.spec.name || 'Jugador ' + (p.slot + 1),
        score: p.score,
        kos: p.kos,
        damage: p.damage,
        lives: p.lives,
        orbs: p.orbs || 0,
        draccoins: p.draccoins || 0,
        eliminated: p.eliminated
      }))
    });
  }

  openMap() {
    if (this.mapOpen || this.phase === 'over') return;
    this.mapOpen = true;
    this.mapWasPaused = this.paused;
    if (!this.paused) this.setPaused(true);
    this.onMap(true);
    this.startMapPadTimer();
  }

  startMapPadTimer() {
    if (this._mapPadTimer) clearInterval(this._mapPadTimer);
    this._mapPadTimer = setInterval(() => {
      if (!this.mapOpen) {
        clearInterval(this._mapPadTimer);
        this._mapPadTimer = null;
        return;
      }
      for (const manager of this.gamepads) {
        const pad = manager.poll();
        if (pad.connected && (pad.justPressed.map || pad.justPressed.journal)) {
          this.closeMap();
          break;
        }
      }
    }, 80);
  }

  closeMap() {
    if (!this.mapOpen) return;
    if (this._mapPadTimer) {
      clearInterval(this._mapPadTimer);
      this._mapPadTimer = null;
    }
    this.mapOpen = false;
    this.onMap(false);
    if (!this.mapWasPaused) this.setPaused(false);
    this.mapWasPaused = false;
  }

  setPlayerWaypoint(slot, x, z, name) {
    const player = this.players[slot];
    if (!player || !Number.isFinite(x) || !Number.isFinite(z)) return;
    player.waypoint = { x, z, name: name || 'Destino' };
    player.autopilotStuck = 0;
    player.autopilotLastDist = Math.hypot(x - (player.mode === 'drive' && player.car ? player.car.x : player.foot.x), z - (player.mode === 'drive' && player.car ? player.car.z : player.foot.z));
  }

  clearPlayerWaypoint(slot) {
    const player = this.players[slot];
    if (!player) return;
    player.waypoint = null;
    player.autopilot = false;
    player.autopilotStuck = 0;
  }

  setPlayerAutopilot(slot, on) {
    const player = this.players[slot];
    if (!player) return;
    if (on && !player.waypoint) {
      this.showMessage('P' + (slot + 1) + ': marca un destino primero');
      return;
    }
    player.autopilot = !!on;
    player.autopilotStuck = 0;
    if (on) {
      const focus = player.mode === 'drive' && player.car ? player.car : player.foot;
      player.autopilotLastDist = Math.hypot(player.waypoint.x - focus.x, player.waypoint.z - focus.z);
      this.showMessage('P' + (slot + 1) + ': piloto automático activo');
    }
  }

  togglePause(reason) {
    if (this.phase === 'over') return;
    this.paused = !this.paused;
    if (!this.paused && this.clock) this.clock.getDelta();
    this.onPause(this.paused, reason || '');
  }

  setPaused(paused) {
    this.paused = !!paused;
    if (!this.paused) this.clock.getDelta();
  }

  updateCameraAll(dt) {
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const camera = this.cameras[i];
      if (!camera) continue;
      this.updateCamera(p, camera, dt);
    }
    const mid = this.players.length === 2
      ? { x: (this.players[0].car.x + this.players[1].car.x) / 2, z: (this.players[0].car.z + this.players[1].car.z) / 2 }
      : { x: 0, z: 0 };
    this.sun.target.position.set(mid.x, this.world ? this.world.getGround(mid.x, mid.z, 0) : 0, mid.z);
    this.sun.position.set(mid.x + 60, 100, mid.z + 40);
  }

  updateCamera(player, camera, dt) {
    const cam = player.cam;
    const smoothing = dt <= 0 ? 1 : 1 - Math.pow(0.0001, dt);
    let target;
    let dist;
    let rightOffset;
    let lookTarget;
    let fov;
    const canAuto = performance.now() - (this.lastLookAt || 0) > 1200;
    if (player.mode === 'drive' && player.car && !player.car.destroyed) {
      const car = player.car;
      target = new THREE.Vector3(car.x, car.group.position.y + 1.1, car.z);
      dist = 7.6;
      rightOffset = 0;
      lookTarget = new THREE.Vector3(car.x, car.group.position.y + 1.0, car.z);
      cam.pitch = clamp(cam.pitch, 0.08, 0.62);
      if (canAuto) cam.yaw = lerpAngle(cam.yaw, car.angle, 0.9 * (dt || 1));
      fov = 68;
    } else {
      const foot = player.foot;
      target = new THREE.Vector3(foot.x, foot.y + 1.35, foot.z);
      dist = 5.4;
      rightOffset = 0.35;
      fov = 62;
      const inputF = foot.moveF || 0;
      const inputR = foot.moveR || 0;
      const forwardIntent = inputF > 0.5 && Math.abs(inputR) < 0.15;
      if (canAuto && forwardIntent && foot.motion && foot.motion !== 'idle') {
        const rate = foot.motion === 'run' ? 1.9 : 2.3;
        cam.yaw = dampAngle(cam.yaw, foot.yaw, dt || 0, rate, 0.05);
      }
    }
    const cosP = Math.cos(cam.pitch);
    const forward = new THREE.Vector3(Math.sin(cam.yaw) * cosP, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cosP);
    const right = new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
    let desired = target.clone().addScaledVector(forward, -dist).addScaledVector(right, rightOffset);
    desired = this.avoidCameraCollision(target, desired);
    const ground = this.world.terrain.heightAt(desired.x, desired.z) + 0.55;
    if (desired.y < ground) desired.y = ground;
    if (player.shake > 0) {
      const s = player.shake * 0.7;
      desired.x += (Math.random() - 0.5) * s;
      desired.y += (Math.random() - 0.5) * s;
      desired.z += (Math.random() - 0.5) * s;
    }
    if (cam.snap) {
      camera.position.copy(desired);
      cam.snap = false;
    } else {
      camera.position.lerp(desired, smoothing);
    }
    if (player.mode === 'drive') {
      camera.lookAt(lookTarget);
    } else {
      const aim = new THREE.Vector3(Math.sin(cam.yaw) * cosP, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cosP);
      camera.lookAt(camera.position.clone().add(aim));
    }
    camera.fov += (fov - camera.fov) * smoothing;
    camera.updateProjectionMatrix();
  }

  avoidCameraCollision(target, desired) {
    const colliders = this.world.getCollidersNear({ x: target.x, z: target.z }, 14);
    const steps = [1, 0.85, 0.7, 0.55, 0.4, 0.28, 0.18];
    const p = new THREE.Vector3();
    for (const t of steps) {
      p.copy(target).lerp(desired, t);
      let inside = false;
      for (const c of colliders) {
        if (p.x > c.min.x - 0.3 && p.x < c.max.x + 0.3
          && p.y > c.min.y - 0.3 && p.y < c.max.y + 0.3
          && p.z > c.min.z - 0.3 && p.z < c.max.z + 0.3) {
          inside = true;
          break;
        }
      }
      if (!inside) return p.clone();
    }
    return target.clone().add(new THREE.Vector3(0, 1.6, 0));
  }

  updateBalloonVisuals(dt) {
    if (this.mode !== 'balloons') return;
    for (const player of this.players) {
      if (!player.balloons) continue;
      const active = !player.eliminated && !player.downed && player.lives > 0 && this.phase !== 'over';
      if (!active) {
        player.balloons.hide();
        continue;
      }
      let anchor = null;
      if (player.mode === 'drive' && player.car && !player.car.destroyed) {
        const car = player.car;
        anchor = {
          x: car.x,
          y: (car.group ? car.group.position.y : (car.y || 0)) + 2.75,
          z: car.z,
          heading: car.angle
        };
      } else if (player.foot) {
        anchor = {
          x: player.foot.x,
          y: player.foot.y + 2.15,
          z: player.foot.z,
          heading: player.cam ? player.cam.yaw : 0
        };
      }
      if (anchor) player.balloons.update(anchor, dt, true);
      else player.balloons.hide();
    }
  }

  updateHud() {
    const balloonMode = this.mode === 'balloons';
    const timer = document.getElementById('mp-timer');
    const mode = document.getElementById('mp-mode-label');
    if (timer) {
      timer.textContent = this.mode === 'time'
        ? formatTime(this.timeLeft)
        : (this.players[0] ? this.players[0].lives + ' / ' + this.players[1].lives + (balloonMode ? ' globos' : ' vidas') : '');
    }
    if (mode) mode.textContent = this.mode === 'time' ? 'CONTRARRELOJ' : (balloonMode ? 'COMBATE GLOBOS' : 'VIDAS');
    const countdown = document.getElementById('mp-countdown');
    if (countdown) {
      if (this.phase === 'countdown') {
        countdown.textContent = Math.max(1, Math.ceil(this.countdown));
        countdown.classList.add('show');
      } else {
        countdown.classList.remove('show');
      }
    }
    for (const player of this.players) {
      const slot = player.slot + 1;
      const car = player.car;
      const onFoot = player.mode === 'foot';
      const health = (player.downed || player.eliminated) ? 0 : (onFoot ? player.hp : (car ? car.health : 0));
      const max = (player.downed || player.eliminated) ? (player.maxHp || 100) : (onFoot ? (player.maxHp || 100) : (car ? car.maxHealth || 100 : 100));
      const ratio = max ? Math.max(0, health) / max : 0;
      const fill = document.getElementById('mp-p' + slot + '-health-fill');
      const val = document.getElementById('mp-p' + slot + '-health');
      const lives = document.getElementById('mp-p' + slot + '-lives');
      const livesLabel = document.getElementById('mp-p' + slot + '-lives-label');
      const balloonStrip = document.getElementById('mp-p' + slot + '-balloons');
      const score = document.getElementById('mp-p' + slot + '-score');
      const draccoinsEl = document.getElementById('mp-p' + slot + '-draccoins');
      const speed = document.getElementById('mp-p' + slot + '-speed');
      const state = document.getElementById('mp-p' + slot + '-state');
      const arrow = document.getElementById('mp-p' + slot + '-arrow');
      const distance = document.getElementById('mp-p' + slot + '-distance');
      const panel = document.getElementById('mp-p' + slot + '-panel');
      const aimEl = document.getElementById('mp-p' + slot + '-aim');
      if (aimEl) aimEl.style.display = player.mode === 'foot' && !player.eliminated && !player.downed ? 'block' : 'none';
      const nahualEl = document.getElementById('mp-p' + slot + '-nahual');
      if (nahualEl) {
        const nInfo = player.nahual !== 'none' ? NAHUAL_INFO[player.nahual] : null;
        if (nInfo) {
          nahualEl.textContent = nInfo.icon + ' ' + nInfo.name.toUpperCase();
          nahualEl.classList.remove('hidden');
        } else {
          nahualEl.classList.add('hidden');
        }
      }
      const kindEl = document.getElementById('mp-p' + slot + '-health-kind');
      if (kindEl) kindEl.textContent = player.eliminated ? 'ELIMINADO' : (player.downed ? 'CAÍDO' : (onFoot ? 'PILOTO' : 'VEHÍCULO'));
      const carLabel = document.getElementById('mp-hud-p' + slot + '-car');
      if (carLabel) carLabel.textContent = car ? car.displayName : 'A PIE';
      const weaponEl = document.getElementById('mp-p' + slot + '-weapon');
      const ammoEl = document.getElementById('mp-p' + slot + '-ammo');
      const ammoTypeEl = document.getElementById('mp-p' + slot + '-ammotype');
      const weaponState = weaponHudState(player.loadout);
      if (weaponEl) weaponEl.textContent = player.reloadTimer > 0 ? 'RECARGANDO' : weaponState.name;
      if (ammoEl) ammoEl.textContent = weaponState.mag + '/' + weaponState.reserve;
      if (ammoTypeEl) {
        ammoTypeEl.textContent = weaponState.ammoName.toUpperCase();
        ammoTypeEl.style.color = weaponState.color;
      }
      const orbsEl = document.getElementById('mp-p' + slot + '-orbs');
      if (orbsEl) orbsEl.textContent = 'ORB ' + (player.orbs || 0);
      renderQuickSlots(document.getElementById('mp-p' + slot + '-slots'), player.loadout);
      if (fill) {
        fill.style.width = Math.round(ratio * 100) + '%';
        fill.classList.toggle('low', ratio <= 0.4 && ratio > 0.18);
        fill.classList.toggle('critical', ratio <= 0.18);
      }
      if (val) val.textContent = Math.round(health);
      if (livesLabel) livesLabel.textContent = balloonMode ? 'GLOBOS' : 'VIDAS';
      if (lives) lives.textContent = balloonMode ? String(player.lives) : (this.mode === 'lives' ? String(player.lives) : '∞');
      if (balloonStrip) {
        balloonStrip.classList.toggle('hidden', !balloonMode);
        [...balloonStrip.children].forEach((icon, index) => {
          icon.classList.toggle('off', index >= player.lives);
        });
      }
      if (score) score.textContent = String(player.score);
      if (draccoinsEl) draccoinsEl.textContent = String(player.draccoins || 0);
      if (panel) panel.classList.toggle('hit', player.flash > 0);
      if (player.eliminated) {
        if (speed) speed.textContent = balloonMode ? 'SIN GLOBOS' : 'ELIMINADO';
        if (state) state.textContent = 'ELIMINADO';
      } else if (player.downed) {
        if (speed) speed.textContent = 'CAÍDO';
        if (state) state.textContent = 'REVIVIENDO...';
      } else if (player.mode === 'drive' && car && !car.destroyed) {
        if (speed) {
          const altitude = car.flight ? ' · ALT ' + Math.round(car.y - (car.groundY || 0)) + 'm' : '';
          speed.textContent = Math.round(Math.abs(car.speed) * 3.6) + ' KM/H' + altitude;
        }
        if (state) state.textContent = car.flight ? 'VUELO · TURBO ' + Math.round((car.turboCharge || 0) * 100) + '%' : 'TURBO ' + Math.round((car.turboCharge || 0) * 100) + '%';
      } else if (car && car.destroyed) {
        if (speed) speed.textContent = 'DESTRUIDO';
        if (state) state.textContent = player.respawnAt ? 'REAPARECE...' : (player.eliminated ? 'ELIMINADO' : 'A PIE');
      } else {
        if (speed) speed.textContent = 'A PIE';
        if (state) {
          const pad = this.pads && this.pads[player.slot];
          if (player.grapple && player.grapple.attached) {
            state.textContent = player.grapple.retracting ? 'GANCHO RETRAYENDO · ESPACIO SUELTA' : 'E: RETRAER GANCHO';
          } else if (player.parachuteActive) {
            state.textContent = 'PARACAÍDAS ABIERTO';
          } else if (player.foot && !player.foot.onGround) {
            state.textContent = 'E / SALTO: PARACAÍDAS';
          } else if (player.reloadTimer > 0) state.textContent = 'RECARGANDO';
          else {
            const nearAmmo = this.ammoSystem && player.foot
              ? this.ammoSystem.findNearest(player.foot.x, player.foot.y + 0.8, player.foot.z, 2.5)
              : null;
            if (player.grappleOwned && pad && pad.buttons.aim) state.textContent = 'E: LANZAR GANCHO';
            else if (nearAmmo) state.textContent = 'E: RECOGER MUNICIÓN';
            else if (car && !car.destroyed && player.foot && Math.hypot(player.foot.x - car.x, player.foot.z - car.z) < 4.8) state.textContent = 'E: SUBIR';
            else if (this.cyprex && this.nahualNight() && player.nahual === 'none') state.textContent = 'A PIE · TORCHA: NAHUAL';
            else state.textContent = 'A PIE';
          }
        }
      }
      const target = this.players[1 - player.slot];
      if (target && arrow && distance) {
        const from = player.mode === 'drive' && car ? car : player.foot;
        const to = target.mode === 'drive' && target.car ? target.car : target.foot;
        if (!from || !to || target.eliminated) {
          arrow.style.display = 'none';
          distance.textContent = '';
        } else {
          const dx = to.x - from.x;
          const dz = to.z - from.z;
          const bearing = Math.atan2(dx, dz);
          const rel = bearing - player.cam.yaw;
          arrow.style.display = 'block';
          arrow.style.transform = 'rotate(' + rel + 'rad)';
          distance.textContent = Math.round(Math.hypot(dx, dz)) + 'm';
        }
      }
    }
    this.updateMinimaps(performance.now());
    const msg = document.getElementById('mp-message');
    if (msg) {
      msg.textContent = this.message || '';
      msg.classList.toggle('show', !!this.message && this.msgTimer > 0);
    }
  }

  updateMinimaps(now) {
    if (!this.minimaps || now - (this._lastMinimapAt || 0) < 120) return;
    this._lastMinimapAt = now;
    for (let i = 0; i < this.players.length; i++) {
      const player = this.players[i];
      const other = this.players[1 - i];
      const minimap = this.minimaps[i];
      if (minimap) minimap.draw(player, other, this.vehicles, now);
      const dist = document.getElementById('mp-p' + (i + 1) + '-vehicle-distance');
      if (dist) {
        if (!player.car) dist.textContent = 'SIN COCHE';
        else if (player.car.destroyed) dist.textContent = 'COCHE DESTRUIDO';
        else if (player.mode === 'drive') dist.textContent = 'EN COCHE';
        else {
          const pos = player.foot || player.car;
          dist.textContent = 'COCHE ' + Math.round(Math.hypot(pos.x - player.car.x, pos.z - player.car.z)) + 'm';
        }
      }
    }
  }

  showMessage(text) {
    this.message = text;
    this.msgTimer = 2.6;
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.life -= dt;
      if (e.life <= 0) {
        this.scene.remove(e.group);
        e.group.traverse(child => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) child.material.dispose();
        });
        this.effects.splice(i, 1);
        continue;
      }
      for (const part of e.parts) {
        part.mesh.position.x += part.vx * dt;
        part.mesh.position.y += part.vy * dt;
        part.mesh.position.z += part.vz * dt;
        part.vy -= 8 * dt;
        if (part.mesh.material) part.mesh.material.opacity = Math.max(0, e.life / e.maxLife);
      }
    }
  }

  updateDamageFx(car, dt) {
    const ratio = car.maxHealth ? car.health / car.maxHealth : 1;
    if (ratio > 0.46) {
      if (car.damageFx) car.damageFx.visible = false;
      return;
    }
    if (!car.damageFx) this.createDamageFx(car);
    const fx = car.damageFx;
    fx.visible = true;
    fx.userData.time = (fx.userData.time || 0) + dt;
    const t = fx.userData.time;
    for (const part of fx.userData.smoke) {
      part.mesh.position.y = part.baseY + Math.sin(t * 2.2 + part.phase) * 0.12 + t % 0.8 * 0.1;
      part.mesh.position.x = part.baseX + Math.sin(t * 1.4 + part.phase) * 0.12;
      part.mesh.material.opacity = 0.18 + Math.sin(t * 2 + part.phase) * 0.06;
      const scale = 1 + Math.sin(t * 2.7 + part.phase) * 0.2;
      part.mesh.scale.setScalar(scale);
    }
    const burning = ratio < 0.22;
    for (const part of fx.userData.fire) {
      part.mesh.visible = burning;
      if (burning) {
        part.mesh.scale.setScalar(0.8 + Math.sin(t * 12 + part.phase) * 0.28);
        part.mesh.material.opacity = 0.45 + Math.sin(t * 9 + part.phase) * 0.18;
      }
    }
  }

  createDamageFx(car) {
    const group = new THREE.Group();
    group.position.y = 0.65;
    const smoke = [];
    const fire = [];
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.1 + Math.random() * 0.1, 5, 4),
        new THREE.MeshBasicMaterial({ color: 0x34343a, transparent: true, opacity: 0.22, depthWrite: false })
      );
      const baseX = (Math.random() - 0.5) * 1.1;
      const baseY = Math.random() * 0.5;
      mesh.position.set(baseX, baseY, (Math.random() - 0.5) * 1.8);
      group.add(mesh);
      smoke.push({ mesh, baseX, baseY, phase: Math.random() * Math.PI * 2 });
    }
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.45, 6),
        new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.6, depthWrite: false })
      );
      mesh.position.set((Math.random() - 0.5) * 0.45, 0.35, (Math.random() - 0.5) * 0.45);
      group.add(mesh);
      fire.push({ mesh, phase: Math.random() * Math.PI * 2 });
    }
    car.group.add(group);
    car.damageFx = group;
    group.userData = { smoke, fire, time: 0 };
  }

  removeDamageFx(car) {
    if (!car || !car.damageFx) return;
    const fx = car.damageFx;
    if (fx.parent) fx.parent.remove(fx);
    fx.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
    car.damageFx = null;
  }

  spawnExplosion(car) {
    this.removeDamageFx(car);
    const group = new THREE.Group();
    const parts = [];
    for (let i = 0; i < 18; i++) {
      const geo = new THREE.OctahedronGeometry(0.12 + Math.random() * 0.18, 0);
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffd166 : (i % 2 === 0 ? 0xff6b35 : 0x3a3a3a),
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(car.x, car.group.position.y + 0.8, car.z);
      group.add(mesh);
      parts.push({
        mesh,
        vx: (Math.random() - 0.5) * 9,
        vy: 2 + Math.random() * 7,
        vz: (Math.random() - 0.5) * 9
      });
    }
    this.scene.add(group);
    this.effects.push({ group, parts, life: 1.2, maxLife: 1.2 });
  }

  render() {
    if (!this.renderer || !this.scene || !this.cameras.length) return;
    const w = this.renderer.domElement.clientWidth || this.container.clientWidth || innerWidth;
    const h = this.renderer.domElement.clientHeight || this.container.clientHeight || innerHeight;
    if (this.renderer.domElement.width !== Math.floor(w * this.renderer.getPixelRatio())
      || this.renderer.domElement.height !== Math.floor(h * this.renderer.getPixelRatio())) {
      this.renderer.setSize(w, h);
    }
    this.renderer.info.reset();
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setScissorTest(true);
    const vertical = this.orientation === 'vertical';
    const views = vertical
      ? [
        { x: 0, y: 0, w: w / 2, h, camera: this.cameras[0] },
        { x: w / 2, y: 0, w: w / 2, h, camera: this.cameras[1] }
      ]
      : [
        { x: 0, y: h / 2, w, h: h / 2, camera: this.cameras[0] },
        { x: 0, y: 0, w, h: h / 2, camera: this.cameras[1] }
      ];
    for (const view of views) {
      if (!view.camera) continue;
      view.camera.aspect = view.w / view.h;
      view.camera.updateProjectionMatrix();
      this.renderer.setViewport(view.x, view.y, view.w, view.h);
      this.renderer.setScissor(view.x, view.y, view.w, view.h);
      this.renderer.render(this.scene, view.camera);
    }
    this.renderer.setScissorTest(false);
  }

  resize() {
    if (!this.renderer) return;
    const w = this.container.clientWidth || innerWidth;
    const h = this.container.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35) * this.graphicsSettings.resolution);
    this.renderer.setSize(w, h);
  }

  setOrientation(orientation) {
    this.orientation = orientation === 'vertical' ? 'vertical' : 'horizontal';
    this.container.classList.toggle('vertical', this.orientation === 'vertical');
    this.container.classList.toggle('horizontal', this.orientation !== 'vertical');
  }

  dispose() {
    this.disposed = true;
    this.running = false;
    if (this._inventoryPadTimer) {
      clearInterval(this._inventoryPadTimer);
      this._inventoryPadTimer = null;
    }
    if (this._mapPadTimer) {
      clearInterval(this._mapPadTimer);
      this._mapPadTimer = null;
    }
    const inventoryOverlay = document.getElementById('mp-inventory');
    if (inventoryOverlay) inventoryOverlay.classList.add('hidden');
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKey);
    for (const effect of this.effects) {
      this.scene.remove(effect.group);
      effect.group.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
    this.effects = [];
    if (this._audioResume) {
      window.removeEventListener('pointerdown', this._audioResume);
      window.removeEventListener('keydown', this._audioResume);
      this._audioResume = null;
    }
    if (this.audio) {
      try { this.audio.destroy(); } catch (e) { /* noop */ }
      this.audio = null;
    }
    if (this.perf) {
      this.perf.dispose();
      this.perf = null;
    }
    if (this.tracers) {
      this.tracers.dispose();
      this.tracers = null;
    }
    if (this.ammoSystem) {
      this.ammoSystem.dispose();
      this.ammoSystem = null;
    }
    if (this.destructibles) {
      this.destructibles.dispose();
      this.destructibles = null;
    }
    if (this.ants) {
      this.ants.dispose();
      this.ants = null;
    }
    if (this.sacredGarden) {
      this.sacredGarden.dispose();
      this.sacredGarden = null;
    }
    if (this.draccoinSystem) {
      this.draccoinSystem.dispose();
      this.draccoinSystem = null;
    }
    if (this.hiddenGrapple) {
      this.hiddenGrapple.dispose();
      this.hiddenGrapple = null;
    }
    for (const player of this.players) {
      if (player.grapple) player.grapple.dispose();
      if (player.parachute) player.parachute.dispose();
      if (player.balloons) player.balloons.dispose();
      if (player.foot) player.foot.dispose();
      if (player.nahualApi) player.nahualApi.dispose();
    }
    if (this.vehicles) {
      for (const car of [...this.vehicles.cars]) this.vehicles.removeCar(car, true);
    }
    if (this.world) {
      for (const [key, chunk] of this.world.chunks) {
        this.world.onUnload(chunk);
        this.world.disposeChunk(chunk);
        this.world.chunks.delete(key);
      }
    }
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
    this.scene = null;
  }

  getInfo() {
    return {
      phase: this.phase,
      paused: this.paused,
      mode: this.mode,
      orientation: this.orientation,
      players: this.players.map(p => ({
        slot: p.slot,
        mode: p.mode,
        health: p.car ? p.car.health : 0,
        maxHealth: p.car ? p.car.maxHealth : 0,
        hp: p.hp,
        downed: p.downed,
        lives: p.lives,
        balloons: this.mode === 'balloons' ? p.lives : 0,
        balloonMeshes: p.balloons ? p.balloons.getHitMeshes().length : 0,
        orbs: p.orbs,
        draccoins: p.draccoins,
        grappleOwned: p.grappleOwned,
        parachuteActive: p.parachuteActive,
        score: p.score,
        kos: p.kos,
        destroyed: p.car ? p.car.destroyed : true,
        car: p.car ? { x: p.car.x, z: p.car.z, speed: p.car.speed } : null,
        foot: p.foot ? { x: p.foot.x, z: p.foot.z } : null,
        loadout: p.loadout,
        eliminated: p.eliminated
      })),
      effectCount: this.effects.length,
      ammoItems: this.ammoSystem ? this.ammoSystem.activeItems().length : 0,
      draccoinItems: this.draccoinSystem ? this.draccoinSystem.activeCount() : 0,
      destructibles: this.destructibles ? this.destructibles.getActiveCount() : 0
    };
  }
}
