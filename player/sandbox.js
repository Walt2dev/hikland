// sandbox.js - Runtime 3D en tercera persona: chunks, mira, autos, dialogos, espejos.

import * as THREE from 'three';
import { createTerrain, clamp, lerp, SEA_LEVEL, hashSeed, roadMask } from './engine/terrain.js?v=20261224courts';
import { World, CHUNK_SIZE } from './engine/world.js?v=20261231port';
import { createTerracedRidge } from './engine/terracedRidge.js?v=20261219plantcard';
import { createMountainRanges } from './engine/mountainRanges.js?v=20261224mountains';
import { MineralSystem } from './engine/minerals.js?v=20261224mountains';
import { RallyFaunaWorldSystem } from './engine/rallyFaunaBridge.js?v=20261224photofix';
import { createPrincipadoExpansion } from './engine/principadoExpansion.js?v=20261221anillo';
import { createEnsenaruaCoast } from './engine/ensenaruaCoast.js?v=20261231cruise';
import { CruiseInteriorSystem } from './engine/cruiseInterior.js?v=20261231cruise';
import { getTowerMaterial } from './engine/buildingTextures.js?v=20261224floors';
import { VehicleManager } from './engine/vehicles.js?v=20261229nolight';
import { VehicleFxSystem } from './engine/vehicleFx.js?v=20261226burnout';
import { loadGarageDesign } from './engine/garageStore.js?v=20261225fleet60';
import { resolveWorldCollision } from './engine/vehicleCollision.js';
import { DialogueEngine } from './engine/dialogue.js?v=20261230uniq';
import { FlatCartoonStylePack } from './engine/flatCartoonPack.js?v=20261230doom';
import { SectorWorld } from './engine/sectorWorld.js';
import { createCharacter, loadCharacterManifest, loadPngTexture, loadPngTextureFromUrl, loadGlbGroup } from './engine/characters.js?v=20261231wardrobe';
import { WardrobeEditorModal } from './engine/wardrobeEditor.js?v=20261231wardrobe';
import { LoftHouseSystem } from './engine/loftHouse.js?v=20261231sec';
import { HiklandPillarsSystem } from './engine/hiklandPillars.js?v=20261231poetic';
import { listAvatars, saveAvatar, renameAvatar, deleteAvatar, getActiveAvatarId, setActiveAvatarId, downloadSkinTemplate } from './engine/avatars.js?v=20261205';
import { createGamepadManager } from './engine/gamepad.js?v=20261201c';
import { createUiNav } from './engine/uiNav.js';
import { LoreMissions } from './engine/loreMissions.js';
import { AmbientCrowd } from './engine/crowd.js?v=20261231idle';
import { LoreArtifactSystem } from './engine/loreArtifacts.js';
import { openControlsPanel, closeControlsPanel } from './engine/controls.js?v=20261224ensenada';
import { MirrorSystem } from './engine/mirrors.js';
import { AmmoSystem } from './engine/ammoSystem.js';
import { DestructibleSystem, loadDestructibleConfig } from './engine/destructibles.js';
import {
  loadWeaponConfig,
  createLoadout,
  getCurrentWeapon,
  getCurrentAmmo,
  canReload,
  completeReload,
  consumeRound,
  addAmmo,
  switchWeapon,
  unlockWeapon,
  isWeaponOwned,
  weaponHudState,
  getAmmoTypes,
  getAmmoType,
  getWeapon,
  getWeaponList
} from './engine/weapons.js';
import {
  GraphicsManager,
  loadGraphics,
  normalizeGraphics,
  settingsForProfile,
  profileOf,
  viewConfigFor,
  densityConfigFor,
  particleBudgetFor,
  PROFILE_LABELS
} from './engine/graphics.js?v=20261230doom';
import { PerformanceMonitor } from './engine/performance.js';
import { openGraphicsPanel } from './engine/graphicsMenu.js?v=20261230doom';
import { applyVignette } from './engine/vignette.js';
import { TracerPool } from './engine/tracers.js';
import { SacredGarden } from './engine/sacredGarden.js';
import { MELEE_INFO, KICK_INFO, isMeleeTargetInRange, spawnMeleeFx } from './engine/melee.js';
import { renderQuickSlots, renderInventory } from './engine/inventoryUI.js?v=20261218katti';
import { createViewmodel, createWeaponMesh } from './engine/viewmodel.js?v=20261211';
import { RoofLootSystem } from './engine/roofLoot.js';
import { RealEstateSystem, npcKey, MAX_HOUSES, SALE_PRICE } from './engine/realEstate.js?v=20261224e11';
import { PetSystem } from './engine/pets.js?v=20261224petfix';
import { GhostSystem } from './engine/ghostSystem.js?v=20261216nahualghost';
import { PetQuestSystem } from './engine/petQuests.js?v=20261216petclue';
import { ObservatorySystem } from './engine/observatory.js?v=20261224e11';
import { HouseAuraSystem } from './engine/houseAura.js?v=20261229nolight';
import { TutorialSystem, TUTORIAL_STEPS } from './engine/tutorial.js?v=20261217ux';
import { createTouchControls } from './engine/touchControls.js?v=20261219vehicle';
import { ORB_POINTS_SINGLE, ORBS_PER_EXTRA_LIFE } from './engine/sacred.js';
import { DraccoinSystem } from './engine/draccoinSystem.js';
import { GasCanSystem } from './engine/gasCans.js?v=20261219fuel';
import { WildlifeSystem, resetMobs } from './engine/wildlife.js?v=20261224perf';
import { Parachute } from './engine/parachute.js';
import { GrappleSystem } from './engine/grapple.js';
import { HiddenGrapple } from './engine/hiddenGrapple.js';
import {
  loadEconomyConfig,
  getEconomy,
  loadProfile,
  attachProfile,
  awardDraccoins,
  spendDraccoins,
  weaponPrice,
  grapplePrice,
  ammoPack,
  grantWeapon,
  grantGrapple,
  ownsWeapon,
  persistPlayer,
  mpStartingDraccoins
} from './engine/economy.js';
import { createSky, SUNSET_PALETTES } from './engine/sky.js?v=20261228pixelclouds';
import { dampAngle } from './engine/cameraFollow.js';
import { AudioManager } from './engine/audio.js?v=20261228nomusic';
import { openAudioPanel } from './engine/audioMenu.js?v=20261216lowgfx';
import { loadAudio, saveAudio } from './engine/audioSettings.js?v=20261216lowgfx';
import { GameRecorder } from './engine/recorder.js';
import { mediaStore, newMediaId } from './engine/mediaStore.js';
import { openGallery, closeGallery, isGalleryOpen, setFrameStyle } from './engine/galleryUI.js';
import { SeasonClock, SEASONS, seasonFromDayTime } from './engine/seasons.js';
import { createNahualForm, NAHUAL_FORMS, NAHUAL_INFO } from './engine/nahual.js?v=20261231miztli';
import { createWeather } from './engine/weather.js';
import { TorchSystem } from './engine/torchSystem.js';
import { FlashlightSystem } from './engine/flashlight.js';
import { BatterySystem } from './engine/batterySystem.js';
import { PlayerRoads, ROAD_BUILD_COST, HOUSE_SALE_PRICE } from './engine/playerRoads.js?v=20261216lowgfx';
import {
  buildSavePayload,
  validateSavePayload,
  downloadSaveFile,
  readSaveFile,
  storePendingSave,
  takePendingSave,
  storeAutoSave,
  loadAutoSave,
  clearAutoSave
} from './engine/saveGame.js?v=20261224bolsa';
import { initNpcAppearance, createNpcHumanoid, faceCategoryForRole } from './engine/npcAppearance.js?v=20261231idle';
import { PhysiqueSystem } from './engine/physiqueSystem.js?v=20261227physique';
import { RpgInventorySystem, getVehiclePrice, formatCurrency } from './engine/rpgInventory.js?v=20261227rpgbag';
import { TrafficSystem } from './engine/trafficSystem.js?v=20261227traffic';
import { PerfTracer } from './engine/perfTracer.js?v=20261231clean';
import { COZY_PALETTE } from './engine/cozyPalette.js';
import { getStreetName } from './engine/streetNames.js';
import { MexicanLoreSystem } from './engine/mexicanLore.js';
import { ensureAruaRuaId, loadAruaRuaId } from './engine/aruaRuaId.js';
import { MomentsOfWonder, buildRingProgressSvg } from './engine/momentsOfWonder.js?v=20261231clickfix';
import { EnsenaruaCitySystem } from './engine/ensenaruaCity.js?v=20261231geo';
import { GolemsCitySystem } from './engine/golemsCity.js';
import { ChessPlazaSystem } from './engine/chessPlaza.js';
import { ZooAbundanciaSystem } from './engine/zooAbundancia.js?v=20261231zoo';
import { getInstrument, createInstrumentModel, instrumentHold } from './engine/instruments.js?v=20261216music';
import { MusicShopSystem } from './engine/musicShop.js?v=20261216music';
import { MusicShopUI } from './engine/musicShopUI.js?v=20261222curiosidad';
import { ShopSystem } from './engine/shopSystem.js?v=20261217shops';
import { ShopUI } from './engine/shopUI.js?v=20261222curiosidad';
import { ItemEffects } from './engine/itemEffects.js?v=20261217shops';
import { FloraSystem } from './engine/flora.js?v=20261224perf';
import { Anomalies } from './engine/anomalies.js?v=20261217shops';
import { SHOP_META, getShopItems, getShopItem, getCafeteriaMenu, CAFE_HISTORY_HTML, getFloraSpecimen } from './engine/shopCatalogs.js?v=20261222curiosidad';
import { playInstrumentSound } from './engine/instrumentAudio.js?v=20261216music';
import { NahualGuide } from './engine/nahualGuide.js?v=20261231chip';
import { ADVENTURE_ID, ADVENTURE_TOTAL_SLIDES, loadAdventureSave, saveAdventureProgress, recordAdventureSlideComplete, resetAdventureProgress, getAdventureHaloProgress } from './engine/adventure.js?v=20261221anillo';
import { ExoskeletonSystem, DISCIPLINES, SHOP_KNOWLEDGE_PRINCIPLES } from './engine/exoskeleton.js?v=20261231emit';
import { PoeticJourneySystem } from './engine/poeticJourney.js?v=20261231poetic';
import { LivingCommerceSystem, BUSINESS_TYPES, ERAS, PROFESSIONS_12 } from './engine/livingCommerce.js?v=20261224dixar3d';
import { VehicleWorkshopSystem } from './engine/vehicleWorkshop.js?v=20261226burnout';
import { CircularEconomySystem } from './engine/circularEconomy.js?v=20261224fase1';
import { CoreEconomySystem } from './engine/coreEconomy.js?v=20261224bolsa';
import { LivingTerritorySystem, TERRITORIES } from './engine/livingTerritory.js?v=20261224fase5';
import { SocietyNetworkSystem, NEIGHBORHOOD_PROJECTS } from './engine/societyNetwork.js?v=20261224fase3';
import { EnterpriseMarketSystem, WORKER_ROLES } from './engine/enterpriseMarket.js?v=20261224bolsa';
import { WorldSyncClient } from './engine/worldSync.js?v=20261224fase4';
import { PetFollowerSystem } from './engine/petFollower.js?v=20261224arch';
import { HouseInteriorSystem } from './engine/houseInterior.js?v=20261224floors';
import { PlayerCustomizerModal, loadPlayerAppearance, savePlayerAppearance } from './engine/playerCustomizer.js?v=20261230pop3d';
import { ClothingShopsSystem } from './engine/clothingShops.js?v=20261224customizer';
import { HiklandSoulSystem, NAHUAL_FACTION_LORE, CAMPAIGN_TITLE } from './engine/soulEngine.js?v=20261226ciclos';
import { GoldenAestheticDirector } from './engine/goldenAestheticDirector.js?v=20261224clean';
import { ParallelLogSystem } from './engine/parallelLog.js?v=20261222curiosidad';
import { ResilienceLoopSystem } from './engine/resilienceLoop.js?v=20261222curiosidad';
import { ParallelLogUI } from './engine/parallelLogUI.js?v=20261224cities';
import { CitizenMarketSystem } from './engine/citizenMarket.js?v=20261224cities';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const AUTO_PREF_KEYS = ['seed', 'char', 'avatar', 'cyprex', 'vehicle'];
const wantsAutoStart = params.get('autostart') === '1'
  || (params.get('menu') !== '1' && AUTO_PREF_KEYS.some(k => params.has(k)));
const SENS = 0.0021;
const COMBAT_ENABLED = false; // Fase 1: sin armas ni pelea en un jugador (solo multijugador conserva PvP).
const LOOK_X_SIGN = -1;
const LOOK_Y_SIGN = 1;
const COMPACT_HUD_MQ = window.matchMedia('(max-width: 760px), (pointer: coarse)');

const hudTextCache = new Map();
function setHudText(id, value) {
  const v = String(value);
  if (hudTextCache.get(id) === v) return;
  hudTextCache.set(id, v);
  const el = document.getElementById(id);
  if (el) el.textContent = v;
}

const hudElCache = new Map();
function hudEl(id) {
  let el = hudElCache.get(id);
  if (el === undefined) {
    el = document.getElementById(id);
    hudElCache.set(id, el);
  }
  return el;
}

const EQUIP_ICONS = {
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v10H4z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="2.5"/><circle cx="8" cy="14" r="2"/><path d="M14 12h5M14 16h5"/><path class="eq-wave" d="M8 3v2"/><path class="eq-wave eq-wave2" d="M12 2v3"/></svg>',
  flashlight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l1 5-2 2v11H10V10L8 8z"/><path d="M9 3h6"/><path d="M10 13h4"/></svg>',
  hook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3v9a4 4 0 0 0 8 0"/><path d="m16 9 3 3 3-3"/><path d="M8 3h6"/></svg>',
  instrument: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>',
  weapon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h11l3 2h4v3h-7l-2 2H8v-2H3z"/><path d="M8 15v3"/><path d="M5 20h6"/></svg>'
};
const SEASON_ICONS = {
  spring: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13c0-3-2-5-5-5 0 3 2 5 5 5z"/><path d="M12 15c0-3 2-5 5-5 0 3-2 5-5 5z"/></svg>',
  summer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  autumn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19C5 11 10 5 20 4c0 9-5 15-13 15z"/><path d="M5 19c3-5 7-8 11-10"/></svg>',
  winter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v20M4 6.5l16 11M20 6.5l-16 11"/><path d="M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>'
};
let lastCoinsShown = null;

const QUALITY_PRESETS = {
  baja: { viewRadius: 2, fogNear: 58, fogFar: 215, cameraFar: 320 },
  media: { viewRadius: 3, fogNear: 84, fogFar: 310, cameraFar: 460 },
  alta: { viewRadius: 4, fogNear: 112, fogFar: 440, cameraFar: 660 }
};

const state = {
  started: false,
  starting: false,
  mode: 'menu',
  pointerLocked: false,
  seedText: params.get('seed') || 'marcopolo',
  dayTime: (() => {
    const v = parseFloat(params.get('t'));
    return Number.isFinite(v) ? Math.max(0, Math.min(0.999, v)) : 0.38;
  })(),
  dayIndex: Math.max(0, parseInt(params.get('day') || '0', 10) || 0),
  dayFactor: 1,
  timePaused: false,
  season: 'spring',
  seasonName: 'Primavera',
  seasonOverride: null,
  overcast: 0,
  photoMode: false,
  photoFov: 62,
  photoFilter: 'none',
  skateActive: false,
  skateBattery: 1,
  galleryOpen: false,
  realEstateOpen: false,
  collectionsOpen: false,
  musicShopOpen: false,
  shopOpen: false,
  tutorialOpen: false,
  touchControlsActive: false,
  touchMoveX: 0,
  touchMoveY: 0,
  touchLookX: 0,
  touchLookY: 0,
  touchJump: false,
  touchFire: false,
  touchAiming: false,
  touchSprint: false,
  touchCrouch: false,
  touchAccel: false,
  touchBrake: false,
  recording: false,
  recordTime: 0,
  recordSeconds: 20,
  recPadHeld: false,
  autoCamera: true,
  lastLookAt: 0,
  skyEclipse: null,
  lastAction: 'none',
  lastActionAt: 0,
  stoleCar: false,
  driving: false,
  aiming: false,
  currentZone: 'Ciudad',
  timeLabel: 'Dia',
  _equipSig: '',
  _hudModeClass: '',
  enemies: [],
  npcs: [],
  enemyHitMeshes: [],
  police: [],
  patrols: [],
  policePlane: null,
  wanted: 0,
  wantedFlash: 0,
  wantedDecay: 0,
  wantedRosterT: 0,
  lastCrimeAt: -100000,
  lastWantedDecayAt: 0,
  planeOrbit: 0,
  gpMeleeHold: 0,
  gpMeleeHoldPrev: 0,
  explosives: [],
  explosiveHitMeshes: [],
  dialogueState: null,
  dialogueTarget: null,
  gasPos: { x: -92, z: 66 },
  gasRadius: 13,
  fireCooldown: 0,
  reloadTimer: 0,
  damageCooldown: 0,
  journalOpen: false,
  flyMode: false,
  runaway: false,
  chatOpen: false,
  playerMotion: 'idle',
  playerMotionSpeed: 0,
  stamina: 1,
  staminaMax: 1,
  staminaLevel: 1,
  staminaXp: 0,
  staminaLoaded: false,
  exhausted: false,
  sprinting: false,
  walkHold: 0,
  questMode: false,
  quest: null,
  questId: null,
  questBase: null,
  slide: null,
  questComplete: false,
  lastQuestCheck: 0,
  transitioning: false,
  avatars: [],
  activeAvatar: null,
  quality: localStorage.getItem('hikland_quality') || 'media',
  inventoryOpen: false,
  graphics: loadGraphics(),
  lastFrameAt: 0,
  autoQualityAt: 0,
  renderContextLost: false,
  renderErrorShown: false,
  mapLandmarks: [],
  waypoint: null,
  autopilotActive: false,
  autopilotStuck: 0,
  autopilotLastDist: 0,
  buildMode: false,
  buildClass: 'dirt',
  buildStart: null,
  buildAim: null,
  radioBeacon: null,
  towerBeacon: null,
  mapOpen: false,
  mapZoom: 1,
  mapCenterX: null,
  mapCenterZ: null,
  mapDragging: false,
  mapDragMoved: false,
  mapStaticCanvas: null,
  mapStaticBounds: null,
  mapNextRefresh: 0,
  mapLastDraw: 0,
  mapLastFull: 0,
  mapLastDist: 0,
  mapTab: 'shops',
  mapFocusAnim: null,
  controlsOpen: false,
  mouseAiming: false,
  gp: null,
  snapCamera: false,
  camFollowY: null,
  camLookY: null,
  respawning: false,
  rescueTimer: null,
  rescueDanger: 0,
  swimming: false,
  swimToastAt: 0,
  stuckHintAt: 0,
  carStuck: 0,
  audioThrottle: 0,
  audioBrake: false,
  sfxBraking: false,
  gpBuildHold: 0,
  gpBuildHoldStart: 0,
  gpBuildHoldFired: false,
  gpCameraHoldStart: 0,
  gpCameraHoldFired: false,
  firstPerson: false,
  cameraMode: 'third', // 'third' | 'first' | 'drone'
  thirdPersonZoom: 1.0,
  thirdPersonZoomCur: 1.0,
  droneZoom: 1.0,
  droneZoomCur: 1.0,
  safeTimer: 0,
  lastSafeCar: null,
  lastSafeFoot: null,
  codexOpen: false,
  cyprex: false,
  nahual: 'none'
};

const takenCarSpawns = new Set();
function chunkKeyAt(x, z) {
  return Math.floor(x / CHUNK_SIZE) + ',' + Math.floor(z / CHUNK_SIZE);
}

const savedProfile = loadProfile();
const player = {
  group: null,
  characterApi: null,
  x: 0, y: 0, z: 0,
  yaw: 0,
  velY: 0,
  onGround: true,
  hp: 100, maxHp: 100,
  draccoins: savedProfile.draccoins,
  ownedWeapons: [...savedProfile.ownedWeapons],
  grappleOwned: savedProfile.grappleOwned,
  grappleTest: true,
  persistentProfile: true,
  ammo: 12, magSize: 12, reserve: 60,
  loadout: createLoadout({ ownedWeapons: savedProfile.ownedWeapons }),
  orbsRescued: 0,
  extraLives: 0,
  meleeCooldown: 0,
  kickCooldown: 0,
  crouch: false,
  attackPose: 'none',
  attackPoseT: 0,
  parachuteActive: false,
  radius: 0.45
};

window.addEventListener('hikland:wallet', (event) => {
  const balance = Number(event.detail?.balance);
  if (Number.isFinite(balance)) {
    player.draccoins = Math.max(0, Math.round(balance));
  }
});

const cam = { yaw: 0, pitch: 0.24, fov: 62 };
state.quality = state.graphics.profile === 'low' ? 'baja' : state.graphics.profile === 'high' || state.graphics.profile === 'ultra' ? 'alta' : 'media';

let renderer, scene, camera, clock, world, terrain, vehicles, dialogue, mirrors;
let hemi, sun, moon, water, gasGroup;
let terracedRidge = null;
let kattiNpc = null;
let luthierNpc = null;
let regionalNpcs = [];
let principadoExpansion = null;
let wildlife = null;
let sky = null;
let audio = null;
let recorder = null;
let weatherSystem = null;
let seasonClock = null;
let torchSystem = null;
let flashlight = null;
let batterySystem = null;
let gasCanSystem = null;
let playerRoads = null;
let roofLoot = null;
let viewmodel = null;
let realEstate = null;
let musicShopSystem = null;
let musicShopUI = null;
let musicShops = [];
let shopSystem = null;
let shopUI = null;
let itemEffects = null;
let floraSystem = null;
let anomalies = null;
let exoskeleton = null;
let parallelLog = null;
let resilienceLoop = null;
let parallelLogUI = null;
let citizenMarket = null;
let livingCommerce = null;
let vehicleWorkshop = null;
let vehicleFx = null;
let physiqueSystem = null;
let rpgBag = null;
let trafficSystem = null;
const perfTracer = typeof document !== 'undefined' ? new PerfTracer({ thresholdMs: 25 }) : null;
let circularEconomy = null;
let petFollowers = null;
let houseInterior = null;
let clothingShops = null;
let playerCustomizer = null;
let soulSystem = null;
let coreEconomy = null;
let livingTerritory = null;
let societyNetwork = null;
let enterpriseMarket = null;
let mexicanLore = null;
let ensenaruaCity = null;
let golemsCity = null;
let chessPlaza = null;
let zooAbundancia = null;
let activeBoat = null;
let cruiseInterior = null;
let wardrobeEditor = null;
let loftHouse = null;
let hiklandPillars = null;
let poeticJourney = null;
let flatCartoonPack = null;
let _playerCharBuildSeq = 0;
const momentsOfWonder = new MomentsOfWonder();
let worldSync = null;
let communityMonuments = new Map();
let workshopDeliveredCar = null;
let goldenDirector = null;
let ensenaruaCoast = null;
let mountainRanges = null;
let mineralSystem = null;
let rallyFauna = null;
let waypointSwipeCtrl = null;
let mapFocusSwipeCtrl = null;
let exoHudSwipeCtrl = null;
let petHudState = null;
let ghostHudState = null;
let wildHudState = null;
const wildCapture = { target: null, progress: 0, lastKey: '' };
let lastWeatherState = { rain: 0, snow: 0, leaves: 0, overcast: 0 };
let exoHudSig = '';
let specialtyShops = [];
let cafeterias = [];
let buffHudClock = 0;
let backgroundLoopTimer = null;
let instrumentHolder = null;
let instrumentModel = null;
let instrumentPlayT = 0;
let instrumentCooldown = 0;
let petSystem = null;
let nahualGhosts = null;
let nahualGuide = null;
let petQuests = null;
let observatory = null;
let observatoryPos = null;
let houseAuras = null;
let rallyPortal = null;
let realEstateNpc = null;
let selectedRealEstatePhotoId = null;
let tutorialSystem = null;
let tutorialAutoShown = false;
let touchControls = null;
let autoSaveTimer = 0;
let buildPreview = null;
let recIndicator = null;
let photoOverlay = null;
let ammoSystem = null;
let draccoinSystem = null;
let destructibles = null;
let sacredGarden = null;
let graphics = null;
let perf = null;
let tracers = null;
let grapple = null;
let parachute = null;
let hiddenGrapple = null;
let gamepad = null;
let uiNav = null;
let lore = null;
let crowd = null;
let loreNpcEntries = [];
let loreArtifacts = null;
let missionArrowOn = true;
try { missionArrowOn = localStorage.getItem('hikland_mission_arrow') !== '0'; } catch (e) { missionArrowOn = true; }
let inventoryPadTimer = null;
let vehiclePresets = [];
let charactersManifest = [];
let raycaster;
const keys = {};
let nahualGroup = null;
let nahualApi = null;

// ---------- CORE ----------
function syncWeaponState() {
  const stateAmmo = getCurrentAmmo(player.loadout);
  player.ammo = stateAmmo.mag;
  player.magSize = getCurrentWeapon(player.loadout).magSize;
  player.reserve = stateAmmo.reserve;
}

function initCore() {
  renderer = new THREE.WebGLRenderer({
    antialias: state.graphics.antialias,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
    stencil: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.0;
  document.body.insertBefore(renderer.domElement, document.body.firstChild);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    state.renderContextLost = true;
    showClueToast('Gráficos', 'Se perdió el contexto WebGL. Esperando recuperación…');
    console.warn('[Hikland] WebGL context lost');
  }, false);
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    state.renderContextLost = false;
    state.renderErrorShown = false;
    state.snapCamera = true;
    try { if (graphics) graphics.apply(state.graphics, { save: false }); } catch (e) { /* noop */ }
    showClueToast('Gráficos', 'Contexto WebGL restaurado.');
    console.info('[Hikland] WebGL context restored');
  }, false);

  const quality = QUALITY_PRESETS[state.quality] || QUALITY_PRESETS.media;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(COZY_PALETTE.sky);
  scene.fog = new THREE.Fog(COZY_PALETTE.fog, quality.fogNear, quality.fogFar);

  camera = new THREE.PerspectiveCamera(cam.fov, innerWidth / innerHeight, 0.1, quality.cameraFar);
  camera.position.set(0, 8, 14);
  clock = new THREE.Clock();
  raycaster = new THREE.Raycaster();

  hemi = new THREE.HemisphereLight(COZY_PALETTE.hemiSky, COZY_PALETTE.hemiGround, COZY_PALETTE.hemiIntensity);
  scene.add(hemi);

  sun = new THREE.DirectionalLight(COZY_PALETTE.sunColor, COZY_PALETTE.sunIntensity);
  sun.position.set(60, 100, 40);
  sun.castShadow = false;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.left = -58;
  sun.shadow.camera.right = 58;
  sun.shadow.camera.top = 58;
  sun.shadow.camera.bottom = -58;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 240;
  scene.add(sun);
  scene.add(sun.target);

  moon = new THREE.DirectionalLight(0x9fb8ff, 0);
  moon.position.set(-50, 80, -40);
  moon.castShadow = false;
  scene.add(moon);
  scene.add(moon.target);

  water = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshStandardMaterial({
      color: 0x1d4f70,
      transparent: true,
      opacity: 0.84,
      roughness: 0.4,
      metalness: 0.05
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = SEA_LEVEL;
  water.receiveShadow = true;
  water.material.userData.outlineParameters = { alpha: 0 };
  water.visible = false;
  scene.add(water);

  graphics = new GraphicsManager({
    renderer,
    scene,
    camera,
    sun,
    hemi,
    settings: state.graphics,
    getWorld: () => world,
    getParticles: () => (destructibles ? destructibles.getActiveCount() : 0) + (ammoSystem ? ammoSystem.activeItems().length : 0)
  });
  graphics.apply(state.graphics, { save: false });
  applyVignette(state.graphics.vignette);
  perf = new PerformanceMonitor(renderer, {
    getParticles: () => (destructibles ? destructibles.getActiveCount() : 0) + (ammoSystem ? ammoSystem.activeItems().length : 0)
  });
  perf.setVisible(state.graphics.showFps);

  gamepad = createGamepadManager();
  uiNav = createUiNav();
  mirrors = new MirrorSystem(renderer);
  tutorialSystem = new TutorialSystem();
  musicShopSystem = new MusicShopSystem(
    params.get('quest') === ADVENTURE_ID ? { storageKey: 'hikland_music_shop_aventura_v1' } : {}
  );
  musicShopUI = new MusicShopUI();
  shopSystem = new ShopSystem({
    storageKey: params.get('quest') === ADVENTURE_ID ? 'hikland_shops_aventura_v1' : 'hikland_shops_v1'
  });
  shopUI = new ShopUI();
  itemEffects = new ItemEffects({ onChange: renderBuffBar });
  exoskeleton = new ExoskeletonSystem({
    storageKey: params.get('quest') === ADVENTURE_ID ? 'hikland_exo_aventura_v2' : 'hikland_exoskeleton_v2',
    onToast: (title, text) => showClueToast(title, text),
    onChange: () => {
      if (parallelLog) parallelLog.syncWithExoskeleton();
      updateExoHud();
      if (parallelLogUI && parallelLogUI.opened) parallelLogUI.render();
    }
  });
  poeticJourney = new PoeticJourneySystem();
  flatCartoonPack = new FlatCartoonStylePack();
  if (state.graphics && (state.graphics.flatCartoon === undefined || state.graphics.flatCartoon === false || state.graphics.flatCartoon === true)) {
    state.graphics.flatCartoon = flatCartoonPack.getMode();
  }
  exoskeleton.on('shattered', () => {
    if (parachute && !player.onGround) parachute.deploy();
    if (poeticJourney) poeticJourney.markShattered();
  });
  exoskeleton.on('part_restored', ({ partId, count }) => {
    if (poeticJourney) poeticJourney.markPieceRestored(partId, count);
  });
  parallelLog = new ParallelLogSystem({
    storageKey: params.get('quest') === ADVENTURE_ID ? 'hikland_plog_aventura_v1' : 'hikland_parallel_log_v1',
    exoskeleton,
    onToast: (title, text) => showClueToast(title, text),
    onChange: () => {
      updateExoHud();
      if (parallelLogUI && parallelLogUI.opened) parallelLogUI.render();
    }
  });
  resilienceLoop = new ResilienceLoopSystem({
    exoskeleton,
    parallelLog,
    onToast: (title, text) => showClueToast(title, text),
    onReprogram: ({ obstacleId, harvested }) => {
      player.hp = player.maxHp;
      state.stamina = 1;
      state.exhausted = false;
      showClueToast('Exoesqueleto reprogramado', `EXO ${exoskeleton.firmwareLabel} compilado (+${harvested} perspectiva). Listo para reintentar.`);
      updateExoHud();
      updateHUD();
    },
    onDivert: ({ targetPlanId }) => {
      player.hp = player.maxHp;
      state.stamina = 1;
      state.exhausted = false;
      const targetPlan = parallelLog ? parallelLog.getPlan(targetPlanId) : null;
      if (targetPlan) navigateToParallelPlan(targetPlan, false);
      updateExoHud();
      updateHUD();
    },
    onClose: () => {
      if (state.started && !state.journalOpen && !state.dialogueState && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  parallelLogUI = new ParallelLogUI({
    exoskeleton,
    parallelLog,
    getCitizenMarket: () => citizenMarket,
    getClues: () => (dialogue ? dialogue.getClueList() : []),
    onNavigate: (plan, toast) => navigateToParallelPlan(plan, toast),
    onLocateExo: () => locateExoskeletonShrine(),
    onToggleExo: () => toggleEquippedExoskeleton(),
    onSimulateIncident: () => {
      const active = parallelLog ? parallelLog.activePlan() : null;
      const kind = active && active.id === 'plan_c' ? 'tormenta_ionosferica' : (active && active.id === 'plan_a' ? 'barrera_armonica' : 'sobrecarga_termica');
      if (resilienceLoop) resilienceLoop.triggerIncident(kind, { player });
    },
    onClose: () => {
      state.journalOpen = false;
      if (state.started && !state.dialogueState && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show') && !(resilienceLoop && resilienceLoop.opened)) {
        requestLock();
      }
    }
  });
  bindEvents();
  setupMobileHud();
  const touchParam = params.get('touch');
  const touchDevice = touchParam === '1'
    || (touchParam !== '0' && ((navigator.maxTouchPoints || 0) > 0 || window.matchMedia('(pointer: coarse)').matches));
  state.touchControlsActive = touchDevice;
  if (touchDevice) {
    document.body.classList.add('touch-mode');
    const tutorialResumeBtn = $('tutorial-resume');
    if (tutorialResumeBtn) tutorialResumeBtn.textContent = 'Volver al juego';
    touchControls = createTouchControls({
      state,
      callbacks: {
        onFireDown: () => { if (state.photoMode) capturePhoto(); },
        interact: () => { if (state.dialogueState) advanceDialogue(); else interact(); },
        reload: () => reloadWeapon(),
        switch: () => switchPlayerWeapon('next'),
        grapple: () => touchGrapple(),
        flashlight: () => toggleFlashlight(),
        photo: () => togglePhotoMode(),
        gallery: () => toggleGallery(),
        melee: () => meleeAttack(),
        kick: () => kickAttack(),
        pause: () => showPause(),
        inventory: () => toggleInventory(),
        map: () => toggleMap(true),
        house: () => tryNegotiateHouse(),
        petClue: () => tryAskPetClue(),
        exitVehicle: () => { if (state.mode === 'drive') exitVehicle(); }
      }
    });
  }
  resize();
  requestAnimationFrame(loop);
  if (!backgroundLoopTimer) {
    backgroundLoopTimer = setInterval(() => {
      if (!state.started || !state.autopilotActive) return;
      const rafAlive = performance.now() - (state.rafLastAt || 0) < 400;
      if (rafAlive) return;
      loop(true);
    }, 100);
  }
}

// ---------- MENU ----------
async function initMenu() {
  try {
    const [chars, cars] = await Promise.all([
      loadCharacterManifest('./content/characters.json'),
      fetch('./content/vehicles.json', { cache: 'no-store' }).then(r => r.json())
    ]);
    charactersManifest = chars;
    vehiclePresets = cars;
  } catch (e) {
    charactersManifest = [{ id: 'custom', name: 'Personalizado (PNG)', file: null }];
    vehiclePresets = [];
  }
  await Promise.all([loadWeaponConfig(), loadDestructibleConfig(), loadEconomyConfig()]);
  player.loadout = createLoadout({ ownedWeapons: player.ownedWeapons });
  syncWeaponState();

  const sel = $('character');
  sel.innerHTML = '';
  for (const c of charactersManifest) {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    sel.appendChild(opt);
  }
  const savedChar = params.get('char') || localStorage.getItem('hikland_sandbox_char') || 'custom';
  if (charactersManifest.some(c => c.id === savedChar)) sel.value = savedChar;

  const seed = params.get('seed') || localStorage.getItem('hikland_sandbox_last_seed') || 'marcopolo';
  $('seed').value = seed;

  state.cyprex = params.get('cyprex') === '1' || localStorage.getItem('hikland_sandbox_cyprex') === '1';
  const cyprexToggle = $('cyprex-toggle');
  if (cyprexToggle) {
    cyprexToggle.checked = state.cyprex;
    cyprexToggle.addEventListener('change', () => {
      state.cyprex = cyprexToggle.checked;
      try { localStorage.setItem('hikland_sandbox_cyprex', state.cyprex ? '1' : '0'); } catch (e) { /* noop */ }
      const label = $('cyprex-desc');
      if (label) label.style.opacity = state.cyprex ? '1' : '.55';
    });
  }

  await loadAvatarGallery();
  const wantedAvatar = params.get('avatar') || getActiveAvatarId();
  if (wantedAvatar && state.avatars.some(a => a.id === wantedAvatar)) {
    selectAvatar(wantedAvatar, true);
  } else if (state.activeAvatar) {
    selectAvatar(state.activeAvatar.id, true);
  }

  if (params.get('quest')) {
    state.questMode = true;
    state.questId = params.get('quest');
    state.questBase = '../quests/' + state.questId + '/';
    try {
      const res = await fetch(state.questBase + 'quest.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('No se encontro quest.json');
      state.quest = await res.json();
      const h1 = document.querySelector('#menu h1');
      const sub = document.querySelector('#menu p.sub');
      if (h1) h1.textContent = state.quest.name || 'QUEST';
      if (sub) sub.textContent = 'Modo quest: ' + (state.quest.name || state.questId) + '. Pulsa Entrar para jugar el slide actual.';
      $('start-btn').textContent = 'Entrar al quest';
      $('proc-seed') && ($('proc-seed').disabled = true);
      $('seed').disabled = true;
      $('character').disabled = true;
      const avatarSection = $('avatar-section');
      if (avatarSection) avatarSection.style.display = 'none';
    } catch (e) {
      state.questMode = false;
      state.quest = null;
      console.warn('No se pudo cargar el quest', e);
      alert('No se pudo cargar el quest: ' + e.message);
    }
  }

  if (state.questMode && wantsAutoStart) {
    $('loading').classList.remove('hidden');
    $('menu').classList.add('hidden');
    if (uiNav) uiNav.close($('menu'));
    startGame();
    return;
  }

  if (!state.questMode && wantsAutoStart) {
    $('loading').classList.remove('hidden');
    $('menu').classList.add('hidden');
    if (uiNav) uiNav.close($('menu'));
    startGame();
    return;
  }

  $('loading').classList.add('hidden');
  $('menu').classList.remove('hidden');
  if (uiNav) uiNav.open($('menu'), { hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR', onBack: () => {} });
}

// ---------- AVATARES ----------
async function loadAvatarGallery() {
  try {
    state.avatars = await listAvatars();
  } catch (e) {
    state.avatars = [];
  }
  const id = getActiveAvatarId();
  state.activeAvatar = state.avatars.find(a => a.id === id) || null;
  if (!state.activeAvatar && id) setActiveAvatarId('');
  renderAvatarGallery();
}

function updateCustomizerSummaryChip() {
  const sum = $('customizer-summary');
  if (!sum) return;
  const p = loadPlayerAppearance();
  const gLabel = p.gender === 'female' ? 'Femenino' : 'Masculino';
  sum.innerHTML = `<b>${escapeHtml(p.name || 'Explorador')}</b> · ${gLabel} · Cabello: <b>${escapeHtml(p.hairStyle || 'clasico')}</b> · Ropa: <b>${escapeHtml(p.topStyle || 'chamarra')}</b>`;
}

function renderAvatarGallery() {
  updateCustomizerSummaryChip();
}

function selectAvatar(id, silent) {
  const found = state.avatars.find(a => a.id === id) || null;
  state.activeAvatar = found;
  setActiveAvatarId(found ? found.id : '');
  if (found) {
    const sel = $('character');
    if (sel) sel.value = 'custom';
    localStorage.setItem('hikland_sandbox_char', 'custom');
  }
  renderAvatarGallery();
}

function openAvatarModal() {
  if (!playerCustomizer) {
    playerCustomizer = new PlayerCustomizerModal({
      onSave: (profile) => {
        const sel = $('character');
        if (sel) sel.value = 'custom';
        localStorage.setItem('hikland_sandbox_char', 'custom');
        updateCustomizerSummaryChip();
        if (state.started && player.characterApi) {
          applyPlayerAppearanceLive(profile);
        }
      }
    });
  }
  playerCustomizer.open();
}

function closeAvatarModal() {
  if (playerCustomizer) playerCustomizer.close();
  const legacy = $('avatar-modal');
  if (legacy) legacy.classList.add('hidden');
  if (uiNav && legacy) uiNav.close(legacy);
}

async function saveAvatarFromModal() {
  const name = $('avatar-name').value.trim();
  const file = $('avatar-file').files[0];
  const msg = $('avatar-msg');
  if (!name) { msg.textContent = 'Escribe el nombre del jugador.'; return; }
  if (!file) { msg.textContent = 'Selecciona una imagen PNG.'; return; }
  msg.textContent = 'Guardando...';
  try {
    const res = await saveAvatar({ name, file });
    state.avatars = res.avatars || state.avatars;
    if (res.avatar) selectAvatar(res.avatar.id, true);
    closeAvatarModal();
  } catch (e) {
    msg.textContent = e.message;
  }
}

async function renameAvatarPrompt(id) {
  const avatar = state.avatars.find(a => a.id === id);
  if (!avatar) return;
  const name = prompt('Nuevo nombre del avatar:', avatar.name);
  if (!name || !name.trim()) return;
  try {
    state.avatars = await renameAvatar(id, name.trim());
    if (state.activeAvatar && state.activeAvatar.id === id) {
      state.activeAvatar = state.avatars.find(a => a.id === id) || null;
    }
    renderAvatarGallery();
  } catch (e) {
    alert('No se pudo renombrar: ' + e.message);
  }
}

async function deleteAvatarPrompt(id) {
  const avatar = state.avatars.find(a => a.id === id);
  if (!avatar) return;
  if (!confirm('Eliminar el avatar "' + avatar.name + '"?')) return;
  try {
    state.avatars = await deleteAvatar(id);
    if (state.activeAvatar && state.activeAvatar.id === id) {
      state.activeAvatar = null;
      setActiveAvatarId('');
    }
    renderAvatarGallery();
  } catch (e) {
    alert('No se pudo eliminar: ' + e.message);
  }
}

// ---------- START ----------
async function spawnGarageVehicle() {
  const queryId = params.get('vehicle');
  if (queryId) localStorage.setItem('hikland_active_vehicle', queryId);
  const id = queryId || localStorage.getItem('hikland_active_vehicle');
  if (!id) return null;
  try {
    const design = await loadGarageDesign(id, '..');
    if (!design || !design.params) return null;
    const x = player.x + 5.5;
    const z = player.z + 4.5;
    const y = world.getGround ? world.getGround(x, z, 0) : terrain.heightAt(x, z);
    const car = vehicles.spawnCustom(design, x, z, player.yaw, 'garage', y);
    if (car) {
      placeParkedCarSafely(car);
      car.group.position.y = world.getGround ? world.getGround(car.x, car.z, y) + 0.03 : terrain.heightAt(car.x, car.z) + 0.03;
      state.garageVehicleId = id;
      localStorage.setItem('hikland_active_vehicle', id);
    }
    return car;
  } catch (e) {
    return null;
  }
}

async function startGame() {
  if (state.starting || state.started) return;
  if (state.questMode) { await startQuest(); return; }
  // Registro Arua Rua Rua desactivado al inicio a petición del usuario para entrar directo al mundo.
  if (nahualGuide) { nahualGuide.dispose(); nahualGuide = null; }
  state.starting = true;
  if (state.nahual !== 'none') applyNahual('none');
  resetMapState();
  loadWaypoint();
  updateWaypointChip();
  $('loading').classList.remove('hidden');
  $('loading').textContent = 'Generando ciudad, aldeas y montanas...';
  $('menu').classList.add('hidden');
  if (uiNav) uiNav.close($('menu'));

  try {
    state.seedText = ($('seed').value || '').trim() || 'marcopolo';
    localStorage.setItem('hikland_sandbox_last_seed', state.seedText);
    const charId = $('character').value || 'custom';
    localStorage.setItem('hikland_sandbox_char', charId);
    let entry = charactersManifest.find(c => c.id === charId) || charactersManifest[0];
    let texture = null;
    if (state.activeAvatar) {
      entry = { id: 'custom', name: state.activeAvatar.name || 'Avatar', file: null };
      try { texture = await loadPngTextureFromUrl(state.activeAvatar.url); } catch (e) { texture = null; }
    }

    await buildWorld();
    await createPlayerCharacter(entry, texture);
    attachEquippedInstrument();
    spawnKeyNpcs();
    world.update({ x: player.x, z: player.z });
    const garageCar = await spawnGarageVehicle();
    const loadedFromFile = applyPendingSave();
    if (!loadedFromFile) {
      applyAutoSave();
      // Nada empieza completo: cámara, linterna con 2 pilas, 60 D y 4x4 inicial; el resto se conquista en las aldeas
      if ((player.draccoins || 0) < 60) {
        player.draccoins = 60;
        try { persistPlayer(player); } catch {}
      }
      if (flashlight && flashlight.batteries < 2) flashlight.addBattery(2 - (flashlight.batteries || 0));
      if (vehicles && vehicles.getPreset) {
        const pr = vehicles.getPreset('atv4x4');
        if (pr) {
          const sy = world.getGround ? world.getGround(8, -10, 10) : terrain.heightAt(8, -10);
          const v = vehicles.spawnCustom({ name: pr.name, params: { ...pr, presetId: pr.id } }, 8, -10, 0.3, 'starter', sy);
          if (v) { v.ownedByPlayer = true; v.fuel = v.capacity; placeParkedCarSafely(v); }
        }
      }
      // Inicia en el Loft del jugador en partidas nuevas y recita el primer verso en latín
      if (!localStorage.getItem('hikland_autosave_v1') && loftHouse) {
        loftHouse.enter(player);
        if (poeticJourney) poeticJourney.showVerse('inicio', 'CARMEN SINE FINE · INICIO');
      }
    }
    world.update({ x: player.x, z: player.z });
    updateJournal();
    updateHUD();

    water.visible = true;
    state.started = true;
    state.starting = false;
    if (exoHudSwipeCtrl) exoHudSwipeCtrl.sync();
    if (waypointSwipeCtrl) waypointSwipeCtrl.sync();
    startAutoSave();
    if (audio) audio.ensureStarted();
    state.snapCamera = true;
    state.mode = 'foot';

    // Precarga y calentamiento (~2s) para evitar tirones de compilación de shaders y primer mapa al entrar.
    const preloadEl = $('loading');
    if (preloadEl) {
      preloadEl.classList.remove('hidden');
      preloadEl.textContent = 'Calentando shaders y preparando el mundo…';
    }
    const warmStart = performance.now();
    try {
      if (!state.mapStaticCanvas) buildMapStatic();
      if (perfTracer && scene && camera) {
        perfTracer.setScene(scene, camera);
        perfTracer._lastCullAt = 0;
        perfTracer._runDistanceCull(performance.now(), camera.far ? Math.min(220, camera.far * 0.72) : 168);
      }
      if (renderer && typeof renderer.compile === 'function' && scene && camera) {
        renderer.compile(scene, camera);
      }
      if (renderer && scene && camera) {
        for (let w = 0; w < 3; w++) {
          renderer.render(scene, camera);
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
    } catch (e) { /* warm-up best effort */ }
    const remainingMs = Math.max(0, 2000 - (performance.now() - warmStart));
    if (remainingMs > 0) await new Promise((r) => setTimeout(r, remainingMs));
    if (perfTracer) {
      perfTracer.hitches = [];
      perfTracer.worstMs = 0;
      perfTracer.lastFrameAt = performance.now();
    }

    $('game-ui').classList.remove('hidden');
    if (preloadEl) preloadEl.classList.add('hidden');
    requestLock();
    const shopParam = params.get('shop');
    if (shopParam) {
      const target = specialtyShops.find((entry) => entry.type === shopParam || entry.id === shopParam || String(entry.index) === shopParam);
      if (target) openSpecialtyShop(target);
    }
    const cafeParam = params.get('cafe');
    if (cafeParam) {
      const cafeTarget = cafeterias[Number(cafeParam) || 0];
      if (cafeTarget) openCafeteria(cafeTarget);
    }
    showClueToast('Mundo listo', garageCar ? 'Tu vehículo del taller espera cerca.' : 'Busca a la gente marcada y reconstruye el misterio.');
  } catch (err) {
    console.error(err);
    state.starting = false;
    $('loading').classList.add('hidden');
    $('menu').classList.remove('hidden');
    alert('No se pudo iniciar el sandbox: ' + err.message);
  }
}

function ensureSky() {
  if (!sky) {
    const preset = QUALITY_PRESETS[state.quality] || QUALITY_PRESETS.media;
    const far = camera ? Math.min(preset.cameraFar, camera.far * 0.95) : preset.cameraFar;
    sky = createSky(scene, {
      far,
      quality: state.quality,
      season: state.season || 'spring',
      startDate: new Date()
    });
    if (sky && sky.setCloudsEnabled) sky.setCloudsEnabled(state.graphics.clouds !== false);
  if (flatCartoonPack && scene) {
    flatCartoonPack.setMode(state.graphics.flatCartoon, { scene, renderer, hemi, sun });
  }
  }
  return sky;
}

async function ensureAmbient() {
  await initNpcAppearance();
  if (!audio) {
    audio = new AudioManager();
    await audio.load();
    audio.applySettings(loadAudio());
  }
  if (!weatherSystem) weatherSystem = createWeather(scene, { quality: state.quality });
  if (!seasonClock) seasonClock = new SeasonClock({ daysPerSeason: 2 });
  if (torchSystem) { torchSystem.dispose(); torchSystem = null; }
  torchSystem = new TorchSystem(scene, world, {
    seed: state.seedText || state.questId || 'hikland',
    quality: state.quality,
    price: (getEconomy().torchPrice || 30)
  });
  if (!recorder) {
    recorder = new GameRecorder(audio, {
      seconds: 20,
      onStart: onRecordStart,
      onProgress: onRecordProgress,
      onFinish: onRecordFinish,
      onError: (msg) => showClueToast('Grabadora', msg)
    });
  }
  state.recordSeconds = recorder.seconds;
  if (world && world.setSeason) world.setSeason(seasonClock.current.key);
  state.season = seasonClock.current.key;
  state.seasonName = seasonClock.current.name;
}

async function buildWorld(opts = {}) {
  if (wildlife) { wildlife.dispose(); wildlife = null; }
  resetMobs();
  if (principadoExpansion) { principadoExpansion.dispose(); if (window.hiklandPrincipado === principadoExpansion) delete window.hiklandPrincipado; principadoExpansion = null; }
  if (ensenaruaCoast) { ensenaruaCoast.dispose(); ensenaruaCoast = null; }
  if (cruiseInterior) { cruiseInterior.dispose(); cruiseInterior = null; }
  if (livingCommerce) { livingCommerce.dispose(); livingCommerce = null; }
  if (circularEconomy) { circularEconomy.dispose(); circularEconomy = null; }
  if (clothingShops) { clothingShops.dispose(); clothingShops = null; }
  if (vehicleWorkshop) { vehicleWorkshop.dispose(); vehicleWorkshop = null; }
  workshopDeliveredCar = null;
  if (goldenDirector) { goldenDirector.dispose(); goldenDirector = null; }
  if (rallyFauna) { rallyFauna.dispose(); rallyFauna = null; }
  if (mineralSystem) { mineralSystem.dispose(); mineralSystem = null; }
  if (mountainRanges) { mountainRanges.dispose(); mountainRanges = null; }
  if (kattiNpc) { removeNpc(kattiNpc); kattiNpc = null; }
  if (luthierNpc) { removeNpc(luthierNpc); luthierNpc = null; }
  if (regionalNpcs.length) {
    for (const rn of regionalNpcs) removeNpc(rn);
    regionalNpcs = [];
  }
  if (terracedRidge) { terracedRidge.dispose(); if (window.hiklandPilot === terracedRidge) delete window.hiklandPilot; terracedRidge = null; }
  if (loftHouse) { loftHouse.dispose(); loftHouse = null; }
  if (hiklandPillars) { hiklandPillars.dispose(); hiklandPillars = null; }
  state.seedText = opts.seed || state.seedText;
  terrain = createTerrain(state.seedText);
  if (world && world.disposeNightLights) world.disposeNightLights();
  world = new World(scene, terrain, { onLoad: onChunkLoad, onUnload: onChunkUnload, quality: state.quality });
  if (terrain.isRegionWorld && params.get('pilot') !== '0' && opts.pilot !== false) {
    try {
      terracedRidge = createTerracedRidge({ scene, terrain, world });
      if (params.get('pilotdebug') === '1') window.hiklandPilot = terracedRidge;
    } catch (e) {
      console.warn('Mesa pilot:', e);
      terracedRidge = null;
    }
  }
  if (terracedRidge && terracedRidge.kattiSpot) kattiNpc = spawnKatti(terracedRidge.kattiSpot);
  luthierNpc = spawnLuthier();
  regionalNpcs = spawnRegionalNpcs();
  if (terrain.isRegionWorld && params.get('principado') !== '0') {
    try {
      principadoExpansion = createPrincipadoExpansion({ scene, terrain, world, camera, seed: state.seedText, progress: adventureHaloProgress() });
      if (params.get('principadodebug') === '1') window.hiklandPrincipado = principadoExpansion;
    } catch (e) {
      console.warn('Principado expansion:', e);
      principadoExpansion = null;
    }
  }
  if (terrain.isRegionWorld) {
    try {
      mountainRanges = createMountainRanges({ scene, terrain, world });
    } catch (e) {
      console.warn('Mountain ranges:', e);
      mountainRanges = null;
    }
    try {
      mineralSystem = new MineralSystem({
        scene,
        terrain,
        mountainRanges,
        terracedRidge,
        onCollect: onMineralCollected
      });
    } catch (e) {
      console.warn('Mineral system:', e);
      mineralSystem = null;
    }
    try {
      rallyFauna = new RallyFaunaWorldSystem({ scene, terrain });
    } catch (e) {
      console.warn('Rally fauna world:', e);
      rallyFauna = null;
    }
    try {
      ensenaruaCoast = createEnsenaruaCoast({ scene, terrain, world });
    } catch (e) {
      console.warn('Ensenarua coast:', e);
      ensenaruaCoast = null;
    }
  }
  if (world.setStreetLightBudget) world.setStreetLightBudget(state.quality === 'alta' ? 4 : (state.quality === 'baja' ? 1 : 2));
  ensureSky();
  await ensureAmbient();
  const initialDensity = densityConfigFor(state.graphics);
  if (world && typeof world.setPerformanceConfig === 'function') world.setPerformanceConfig(initialDensity);
  wildlife = new WildlifeSystem(scene, terrain, {
    maxFlocks: 2,
    maxLone: 2,
    maxCritters: initialDensity.wildlifeCap
  });
  world.viewRadius = viewConfigFor(state.graphics).viewRadius;
  vehicles = new VehicleManager(scene, vehiclePresets, {
    onSteal: () => { state.lastAction = 'stole_car'; state.lastActionAt = performance.now(); state.stoleCar = true; }
  });
  rpgBag = new RpgInventorySystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    getCurrency: () => Math.max(0, Math.round(Number(player.draccoins) || 0)),
    setCurrency: (val) => {
      player.draccoins = Math.max(0, Math.round(Number(val) || 0));
      try { persistPlayer(player); } catch {}
      updateHUD();
    },
    onToast: (t, m) => showClueToast(t, m),
    onUseItem: (def) => {
      if (def.hp) player.hp = Math.min(100, (player.hp || 100) + def.hp);
      if (def.stamina) state.stamina = Math.min(1, (state.stamina || 0) + def.stamina);
      if (def.calories && physiqueSystem) physiqueSystem.eatMeal(def.calories);
      updateHUD();
    },
    onSummonVehicle: (vehId) => {
      if (!vehicles) return;
      const preset = vehicles.getPreset(vehId);
      if (!preset) return;
      const sx = player.x + Math.sin(player.yaw || 0) * 5;
      const sz = player.z + Math.cos(player.yaw || 0) * 5;
      const sy = world && world.getGround ? world.getGround(sx, sz, player.y + 2) : terrain.heightAt(sx, sz);
      const car = vehicles.spawnCustom({ name: preset.name, params: { ...preset, presetId: preset.id } }, sx, sz, player.yaw || 0, 'garage', sy);
      if (car) {
        car.ownedByPlayer = true;
        car.fuel = car.capacity;
        showClueToast('🚗 Vehículo invocado', `${preset.name} listo frente a ti.`);
      }
    },
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen) {
        requestLock();
      }
    }
  });
  if (typeof window !== 'undefined') window.__hiklandBag = rpgBag;
  if (trafficSystem) { try { trafficSystem.dispose(); } catch {} }
  trafficSystem = new TrafficSystem({
    scene,
    terrain,
    vehicles,
    onHijack: () => {
      state.stoleCar = true;
      state.lastAction = 'stole_car';
      state.lastActionAt = performance.now();
      if (COMBAT_ENABLED) registerCrime(1, 'Sacaste a un conductor de su carro.');
    },
    onToast: (t, m) => showClueToast(t, m)
  });
  if (vehicleFx) { try { vehicleFx.dispose(); } catch {} }
  vehicleFx = new VehicleFxSystem(scene);
  dialogue = new DialogueEngine(terrain.seedHash, {
    storyUrl: './content/story.json',
    storyData: opts.storyData || null,
    storageId: opts.storageId || null
  });
  await dialogue.loadStory();

  const spawn = opts.spawn || [0, 0, 0];
  player.x = spawn[0] || 0;
  player.z = spawn[2] || 0;
  player.y = (spawn[1] && spawn[1] > 0.05) ? spawn[1] : terrain.heightAt(player.x, player.z) + 0.35;
  player.velY = 0;
  player.onGround = true;
  player.parachuteActive = false;
  if (parachute) parachute.stow();
  if (grapple) grapple.release();
  player.yaw = Math.PI * 0.2;
  cam.yaw = player.yaw;
  cam.pitch = 0.10;
  state.snapCamera = true;

  state.mapLandmarks = [];
  buildGasStation();
  buildLandmarks();
  buildObservatory();
  spawnMusicShops();
  spawnSpecialtyShops();
  spawnCafeterias();
  if (floraSystem) floraSystem.dispose();
  floraSystem = new FloraSystem({
    scene,
    terrain,
    world,
    getPlayer: () => player,
    storageKey: isAdventureMode() ? 'hikland_flora_aventura_v1' : 'hikland_flora_v1',
    onPickup: (spec, count, firstTime) => {
      const total = Number.isFinite(count) ? count : floraSystem.count(spec.id);
      const env = currentEcologyEnv();
      const report = floraSystem.getEcologyReport ? floraSystem.getEcologyReport({ spec }, env) : null;
      const scanRes = exoskeleton ? exoskeleton.recordFloraScan(spec, report || {}) : null;
      if (hiklandPillars) hiklandPillars.recordDiscovery('flora');
      if (poeticJourney) poeticJourney.markPhoto();
      if (exoskeleton && scene) {
        exoskeleton.spawnScanBeam(scene, new THREE.Vector3(player.x, player.y + 1.25, player.z), new THREE.Vector3(player.x + Math.sin(player.yaw) * 1.6, player.y + 0.3, player.z + Math.cos(player.yaw) * 1.6));
      }
      if (parallelLog) {
        parallelLog.completeStep('plan_b', 'b1', 'Primer espécimen botánico escaneado con el exoesqueleto.');
        if (exoskeleton && Object.keys(exoskeleton.state.scannedSpecies || {}).length >= 2) {
          parallelLog.completeStep('plan_b', 'b2', 'Ciclos de fotosíntesis y nutrientes registrados en la Bitácora.');
        }
      }
      const enrichedSpec = report
        ? { ...spec, desc: `${spec.desc} · Fotosíntesis: ${report.photosynthesis}% (${report.weatherTag}). ${report.adaptation}` }
        : spec;
      if (firstTime || (scanRes && scanRes.firstScan)) showPlantCard(enrichedSpec, total, true);
      else showClueToast('Escaneo botánico', `${spec.name} x${total} · Fotosíntesis ${report ? report.photosynthesis : 70}%`);
      if (isAdventureMode()) adventureFlag('av11_harvest', 'Miztli: El buitre del jardin ya te reconoce.');
      completeTutorialStep('flora');
      updateExoHud();
      updateHUD();
    }
  });
  if (anomalies) anomalies.dispose();
  anomalies = new Anomalies({
    scene,
    terrain,
    getPlayer: () => player,
    onDiscover: (info) => {
      awardDraccoins(player, 150);
      if (exoskeleton) exoskeleton.addKnowledge('astronomia', 24, `Anomalía celeste registrada: ${info.name}`);
      if (parallelLog) parallelLog.completeStep('plan_c', 'c3', 'Anomalía registrada en la Calibración Astronómica.');
      updateHUD();
      showClueToast('Anomalía registrada', info.name + ' · +150 Draccoins · +24 Astronomía');
    },
    onSpawn: (info) => showClueToast('Anomalía en el cielo', info.name + ' · fotografía el cielo nocturno.')
  });
  updateAnomaliesUnlock();
  if (!observatory && sky && sky.celestial) {
    observatory = new ObservatorySystem({
      celestial: sky.celestial,
      sky,
      radius: 520,
      storageKey: isAdventureMode() ? 'hikland_astronomy_aventura_v1' : undefined,
      onDiscover: (def) => {
        awardDraccoins(player, 80);
        if (exoskeleton) exoskeleton.addKnowledge('astronomia', 28, `Constelación calibrada: ${def.name}`);
        if (parallelLog) parallelLog.completeStep('plan_c', 'c3', `Constelación ${def.name} calibrada desde la Cima Astronómica.`);
        adventureFlag('av7_star_discover', 'Miztli: El cielo te ha mostrado su memoria.');
        if (soulSystem) {
          soulSystem.recordConstellationDiscovery(def);
          if (soulSystem.isSunFrozenByPrologue()) soulSystem.markSunNoticed('sky');
        }
        showClueToast(def.memoryTitle || '¡Descubrimiento astronómico!', (def.memoryScene || def.fact || '') + ' (+80 D)');
        updateHUD();
      }
    });
  }
  if (exoskeleton) {
    const shrinePos = exoskeleton.buildShrine(scene, terrain);
    if (shrinePos) {
      const lm = {
        id: 'exo_shrine',
        name: 'Exoesqueleto · G. De la Unión',
        x: shrinePos.x,
        z: shrinePos.z,
        color: '#5ee7ff',
        main: true,
        wonder: true,
        type: 'exo'
      };
      state.mapLandmarks.push(lm);
      if (terrain && Array.isArray(terrain.landmarks) && !terrain.landmarks.some((l) => l && l.id === 'exo_shrine')) {
        terrain.landmarks.push({ ...lm, r: 16 });
      }
    }
    exoskeleton.buildSpectralNodes(scene, terrain, [
      { id: 'spec_plaza', name: 'Prisma de la Plaza', x: 18, z: -18, discipline: 'optica', note: 'Patrón de interferencia luminosa de los primeros ópticos.' },
      { id: 'spec_tower_n', name: 'Nodo Resonante de la Torre', x: 152, z: 12, discipline: 'acustica', note: 'Armónico estructural de la Torre de San Uriel (528 Hz).' },
      { id: 'spec_obs_lens', name: 'Espectro de la Cima', x: (observatoryPos ? observatoryPos.x + 8 : 74), z: (observatoryPos ? observatoryPos.z + 8 : -62), discipline: 'astronomia', note: 'Refracción atmosférica medida sobre la cúpula del Observatorio.' },
      { id: 'spec_garden', name: 'Aura Fotosintética', x: 8, z: -76, discipline: 'botanica', note: 'Flujo bioluminiscente de clorofila y nutrientes del jardín.' },
      { id: 'spec_union', name: 'Prisma de las Cuatro Torres', x: (shrinePos ? shrinePos.x + 12 : -588), z: (shrinePos ? shrinePos.z : 800), discipline: 'optica', note: 'Refracción cromática entre las torres Azul, Amarilla, Verde y Roja.' }
    ]);
  }
  if (resilienceLoop) {
    resilienceLoop.buildWorldHazards(scene, terrain, {
      towerPos: { x: 172, z: 4 },
      obsPos: observatoryPos
    });
  }
  await setupLore();
  if (graphics) {
    graphics.setWorld(world);
    graphics.apply(state.graphics, { save: false });
  }

  if (ammoSystem) ammoSystem.dispose();
  if (draccoinSystem) draccoinSystem.dispose();
  if (batterySystem) { batterySystem.dispose(); batterySystem = null; }
  if (gasCanSystem) { gasCanSystem.dispose(); gasCanSystem = null; }
  if (flashlight) { flashlight.dispose(); flashlight = null; }
  if (playerRoads) { playerRoads.dispose(); playerRoads = null; }
  if (houseAuras) { houseAuras.dispose(); houseAuras = null; }
  if (destructibles) destructibles.dispose();
  if (grapple) grapple.dispose();
  if (parachute) parachute.dispose();
  if (hiddenGrapple) hiddenGrapple.dispose();
  draccoinSystem = new DraccoinSystem(scene, world, terrain, {
    seed: terrain.seedHash,
    maxItems: 60,
    onPickup: (item) => {
      showFloatingText('+' + item.value, item.group.position, '#ffd166');
      updateHUD();
    }
  });
  grapple = new GrappleSystem(scene, world, {
    range: getEconomy().grappleRange || 52,
    pullSpeed: getEconomy().grapplePullSpeed || 20
  });
  parachute = new Parachute(scene, { color: '#5ee7ff' });
  flashlight = new FlashlightSystem(scene, {
    seed: terrain.seedHash,
    quality: state.quality,
    maxCharge: getEconomy().flashlightMaxCharge || 1,
    drainPerSecond: 1 / (getEconomy().flashlightDuration || 180)
  });
  batterySystem = new BatterySystem(scene, world, terrain, {
    seed: terrain.seedHash,
    maxItems: 24,
    respawnTime: 75,
    onPickup: () => {
      const total = flashlight ? flashlight.addBattery(1) : 0;
      showClueToast('Pila recogida', 'L enciende la linterna · pilas de repuesto: ' + total);
      updateHUD();
    }
  });
  gasCanSystem = new GasCanSystem(scene, world, terrain, {
    seed: terrain.seedHash,
    maxItems: 32,
    respawnTime: 120,
    onPickup: (item, target) => {
      if (!target) return;
      if (target.isExoJet && exoskeleton && exoskeleton.isEquipped) {
        const amount = Math.max(8, Math.round(exoskeleton.jetFuelCapacity * 0.3));
        const res = exoskeleton.refuelJet(amount);
        if (!res || res.gained <= 0.5) return;
        showFloatingText('+' + Math.round(res.gained) + ' gas Jet', item.group.position, '#ffd166');
        showClueToast('Galón de gasolina · Jet', '+' + Math.round(res.gained) + ' de combustible para el Exoesqueleto. Tanque Jet al ' + Math.round(res.ratio * 100) + '%.');
        updateExoHud();
        updateHUD();
        return;
      }
      if (!target.capacity || !Number.isFinite(target.fuel)) return;
      const amount = Math.max(8, Math.round(target.capacity * 0.3));
      const gained = Math.min(amount, Math.max(0, target.capacity - target.fuel));
      if (gained <= 0.5) return;
      target.fuel = Math.min(target.capacity, target.fuel + gained);
      showFloatingText('+' + Math.round(gained) + ' gasolina', item.group.position, '#ffd166');
      showClueToast('Galón de gasolina', '+' + Math.round(gained) + ' de combustible. Tanque al ' + Math.round((target.fuel / target.capacity) * 100) + '%.');
      updateHUD();
    }
  });
  if (world && world.getLoadedChunks) {
    for (const chunk of world.getLoadedChunks().values()) gasCanSystem.registerChunk(chunk);
  }
  playerRoads = new PlayerRoads({
    scene,
    terrain,
    world,
    seed: state.seedText || terrain.seedText || 'hikland'
  });
  if (roofLoot) roofLoot.dispose();
  roofLoot = new RoofLootSystem(scene, {
    seed: state.seedText || terrain.seedText || 'hikland',
    world,
    terrain
  });
  realEstate = new RealEstateSystem({
    seed: state.seedText || terrain.seedText || 'hikland',
    onChange: () => {
      if (houseAuras) houseAuras.refresh();
      refreshRallyPortal();
    },
    onSale: (sale) => {
      awardDraccoins(player, sale.price);
      showClueToast('Casa vendida', sale.house.name + ' vendida a ' + sale.npc.name + ' por ' + sale.price + ' Draccoins.');
      updateHUD();
      if (houseAuras) houseAuras.refresh();
      refreshRallyPortal();
      if (soulSystem && sale.house) {
        soulSystem.recordAction('house_sold', `Vendiste ${sale.house.name} a ${sale.npc ? sale.npc.name : 'una familia'}`, {
          houseName: sale.house.name,
          houseId: sale.house.id,
          ownerName: sale.npc ? sale.npc.name : 'Familia del barrio',
          x: sale.house.x,
          z: sale.house.z
        });
      }
      if (livingCommerce && sale.house) {
        setTimeout(() => {
          document.exitPointerLock();
          livingCommerce.openBusinessChoiceModal({
            id: sale.house.id,
            name: sale.house.name,
            ownerName: sale.npc ? sale.npc.name : 'Vecino comprador',
            petBreed: sale.house.petBreed || '',
            x: sale.house.x,
            z: sale.house.z,
            w: sale.house.w,
            d: sale.house.d
          });
        }, 350);
      }
    },
    onUnlock: () => {
      refreshRallyPortal();
      showClueToast('Rally desbloqueado', 'Completaste las 12 Casas-Memoria: la pista Villa Hikland te espera en el portal de la plaza.');
    }
  });
  if (houseAuras) houseAuras.dispose();
  if (petFollowers) { petFollowers.dispose(); petFollowers = null; }
  if (houseInterior) { houseInterior.dispose(); houseInterior = null; }
  if (soulSystem) { soulSystem.dispose(); soulSystem = null; }
  soulSystem = new HiklandSoulSystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    getDayIndex: () => state.dayIndex || 0,
    getDayTime: () => state.dayTime || 0.288,
    getSeason: () => state.season || 'spring',
    getPlayerPos: () => ({ x: player.x, y: player.y, z: player.z }),
    getConstellationsCount: () => (observatory && observatory.discoveredCount ? observatory.discoveredCount() : 0),
    getWorldSnapshot: () => buildWorldPulseSnapshot(),
    onToast: (title, text) => showClueToast(title, text),
    onMiztliSpeak: (msg) => showClueToast('🐱 Miztli', msg),
    onMiztliSkyCue: () => { if (nahualGuide && nahualGuide.triggerSkyStareCue) nahualGuide.triggerSkyStareCue(); },
    onWorldMarkAdded: () => { if (houseAuras && houseAuras.syncSoulWorldMarks) houseAuras.syncSoulWorldMarks(); },
    onVillaMemoryUnlock: () => { if (realEstate && realEstate.unlockVillaByMemoryHouses) realEstate.unlockVillaByMemoryHouses(); },
    onDawnRestored: () => { if (houseInterior && houseInterior.setDawnRestored) houseInterior.setDawnRestored(true); },
    onNavigate: (x, z, name) => setWaypoint(x, z, name || 'Memoria', false),
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  if (soulSystem.state.villaUnlockedByMemory && realEstate && !realEstate.progress.rallyUnlocked) {
    realEstate.unlockVillaByMemoryHouses();
  }
  // Si el prólogo del Sol Detenido está activo, fijamos el amanecer en las 06:55
  if (soulSystem.isSunFrozenByPrologue()) {
    state.dayTime = 0.288;
  }
  // Miztli acompaña siempre al jugador (también en Sandbox) como corazón emocional vivo
  if (!isAdventureMode()) {
    if (nahualGuide) { nahualGuide.dispose(); nahualGuide = null; }
    nahualGuide = new NahualGuide({
      scene,
      world,
      player,
      name: 'Miztli',
      soul: soulSystem,
      onOpenChronicle: () => {
        if (soulSystem) {
          document.exitPointerLock();
          soulSystem.openModal('miztli');
        }
      },
      onToast: (title, text) => showClueToast(title, text),
      onMark: (x, z, name) => {
        setWaypoint(x, z, name || 'Objetivo', false);
        showClueToast('Miztli', 'Destino marcado: ' + (name || 'objetivo'));
      }
    });
    nahualGuide.setObjective({
      chapter: CAMPAIGN_TITLE.toUpperCase(),
      title: '¿Por qué todos los relojes marcaron las 06:55?',
      objectives: [
        'Entra a las casas (E) y descubre sus objetos-ancla y memorias familiares.',
        'Rescata mascotas de noche, déjalas en casas (Aura Verde) y véndelas (Aura Morada).',
        'Lee las 7 constelaciones en el Observatorio y escucha a los nahuales.'
      ],
      hint: 'Sigue el rastro fluorescente de Miztli hasta el Vigía del Amanecer (22, -12) para despertar la primera luz azul del Anillo.',
      target: [22, -12],
      targetName: 'Vigía del Amanecer'
    });
    setTimeout(() => advanceMiztliToNextMission(true), 1200);
  }
  houseAuras = new HouseAuraSystem(scene, { world, terrain, realEstate, soul: soulSystem });
  if (world && world.getLoadedChunks) {
    for (const chunk of world.getLoadedChunks().values()) houseAuras.registerChunk(chunk);
  }
  houseAuras.refresh();
  petFollowers = new PetFollowerSystem(scene, {
    terrain,
    getCarriedPets: () => {
      if (!realEstate || !realEstate.progress || !Array.isArray(realEstate.progress.captured)) return [];
      return realEstate.progress.captured
        .map((id) => realEstate.progress.ghosts && realEstate.progress.ghosts[id])
        .filter((r) => r && !isSpiritRecord(r));
    }
  });
  houseInterior = new HouseInteriorSystem(scene, {
    renderer,
    getPlayerGroup: () => player.group,
    getDayTime: () => state.dayTime,
    onDeliverPet: (ctx) => {
      if (!ctx || !realEstate || realEstate.getCapturedCount() <= 0) return null;
      const delivered = deliverPetToHouse({
        key: ctx.houseId,
        x: ctx.x,
        z: ctx.z,
        w: ctx.w || 8,
        d: ctx.d || 8
      });
      if (!delivered) return null;
      return {
        status: 'pet',
        canLeavePet: false,
        petName: delivered.petBreed || 'Mascota',
        petRecord: { id: delivered.petId || delivered.id, breed: delivered.petBreed, species: delivered.petSpecies }
      };
    },
    onOpenBusiness: (ctx, chooseMode) => {
      if (!livingCommerce || !ctx) return;
      document.exitPointerLock();
      if (!chooseMode && ctx.business) {
        livingCommerce.openBusinessModal(ctx.business);
      } else {
        livingCommerce.openBusinessChoiceModal({
          id: ctx.houseId,
          name: ctx.name || 'Casa vendida',
          ownerName: ctx.ownerName || 'Dueño',
          petBreed: ctx.petName || '',
          x: ctx.x,
          z: ctx.z,
          w: ctx.w || 8,
          d: ctx.d || 8
        });
      }
    },
    onHangPhoto: async (ctx) => {
      if (!ctx || !soulSystem) return null;
      try {
        const items = mediaStore && mediaStore.list ? await mediaStore.list() : [];
        const latestPhoto = (items || []).find((m) => m && m.kind === 'photo' && m.blob);
        if (!latestPhoto) {
          showClueToast('Fotografía', 'Aún no tienes fotos en tu galería. Pulsa P para tomar una foto primero y podrás colgarla en esta casa.');
          return null;
        }
        const dataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const rawUrl = typeof reader.result === 'string' ? reader.result : null;
            if (!rawUrl || typeof Image === 'undefined') { resolve(rawUrl); return; }
            const img = new Image();
            img.onload = () => {
              try {
                const c = document.createElement('canvas');
                c.width = 256;
                c.height = 192;
                const ctx2 = c.getContext('2d');
                if (!ctx2) { resolve(rawUrl); return; }
                ctx2.drawImage(img, 0, 0, 256, 192);
                resolve(c.toDataURL('image/jpeg', 0.78));
              } catch (err) {
                resolve(rawUrl);
              }
            };
            img.onerror = () => resolve(rawUrl);
            img.src = rawUrl;
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(latestPhoto.blob);
        });
        if (!dataUrl) return null;
        soulSystem.hangPhotoInHouse(
          ctx.houseId,
          dataUrl,
          latestPhoto.caption || 'Recuerdo de Hikland',
          { x: ctx.x, z: ctx.z }
        );
        showClueToast('🖼️ Huella en el barrio', 'Colgaste tu fotografía en la pared y ahora se ve desde la ventana exterior.');
        return soulSystem.getHousePhoto(ctx.houseId);
      } catch (e) {
        return null;
      }
    },
    onFloorChanged: (_floor, spawn) => {
      if (spawn) {
        player.x = spawn.x;
        player.y = spawn.y;
        player.z = spawn.z;
        player.yaw = spawn.yaw != null ? spawn.yaw : player.yaw;
        if (player.group) {
          player.group.position.set(player.x, player.y, player.z);
          player.group.rotation.y = player.yaw;
        }
        state.snapCamera = true;
      }
    },
    onExit: (ret) => {
      if (ret) {
        player.x = ret.x;
        player.y = ret.y;
        player.z = ret.z;
        player.yaw = ret.yaw || 0;
        if (player.group) {
          player.group.position.set(player.x, player.y, player.z);
          player.group.rotation.y = player.yaw;
        }
      }
      state.snapCamera = true;
    },
    onToast: (title, text) => showClueToast(text ? title : 'Interior', text || title)
  });
  if (citizenMarket) { citizenMarket.dispose(); citizenMarket = null; }
  if (terrain && terrain.settlementPlan) {
    citizenMarket = new CitizenMarketSystem({
      plan: terrain.settlementPlan,
      scene,
      terrain,
      seed: state.seedText || terrain.seedText || 'marcopolo',
      onSale: ({ lot, record, commission }) => {
        if (commission > 0) awardDraccoins(player, commission);
        state.mapStaticCanvas = null;
        showClueToast(
          '¡Edificio vendido a ciudadano!',
          `${record.citizenName} (${record.profession}) compró ${lot.name}. Comisión: +${commission} Draccoins.`
        );
        updateHUD();
        if (livingCommerce && lot) {
          if (citizenMarket && citizenMarket.opened) citizenMarket.closeModal();
          document.exitPointerLock();
          livingCommerce.openBusinessChoiceModal({
            id: lot.id,
            name: lot.name,
            ownerName: record.citizenName,
            cityName: lot.settlementName || lot.settlementShort,
            x: lot.x,
            z: lot.z,
            w: lot.w,
            d: lot.d
          });
        }
      },
      onAutonomousSale: ({ lot, record }) => {
        state.mapStaticCanvas = null;
        if (Math.hypot(player.x - lot.x, player.z - lot.z) < 260) {
          showClueToast('Mercado Ciudadano', `${record.citizenName} acaba de comprar ${lot.name} en ${lot.settlementShort}.`);
        }
      },
      onNavigate: ({ x, z, name }) => {
        setWaypoint(x, z, name || 'Edificio', false);
        showClueToast('Destino marcado', `${name || 'Edificio'} marcado en el mapa.`);
      },
      onClose: () => {
        if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
          requestLock();
        }
      }
    });
  }
  if (livingCommerce) { livingCommerce.dispose(); livingCommerce = null; }
  if (circularEconomy) { circularEconomy.dispose(); circularEconomy = null; }
  if (clothingShops) { clothingShops.dispose(); clothingShops = null; }
  if (vehicleWorkshop) { vehicleWorkshop.dispose(); vehicleWorkshop = null; }
  if (coreEconomy) { coreEconomy.dispose(); coreEconomy = null; }
  livingTerritory = null;
  societyNetwork = null;
  if (enterpriseMarket) { enterpriseMarket.dispose(); enterpriseMarket = null; }
  worldSync = null;
  clearCommunityMonuments();
  workshopDeliveredCar = null;
  if (goldenDirector) { goldenDirector.dispose(); goldenDirector = null; }
  coreEconomy = new CoreEconomySystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    getDayIndex: () => state.dayIndex || 0,
    getDraccoins: () => player.draccoins || 0,
    awardDraccoins: (amt) => { awardDraccoins(player, amt); updateHUD(); },
    spendDraccoins: (amt) => { const ok = spendDraccoins(player, amt); if (ok) updateHUD(); return ok; },
    getMiningZones: () => {
      const zones = [];
      if (mountainRanges && Array.isArray(mountainRanges.profiles)) {
        for (const p of mountainRanges.profiles) {
          if (!p || !p.def || !p.def.center) continue;
          const tag = p.def.geologyZone === 'arido'
            ? 'Pirita · Obsidiana · Ámbar'
            : (p.def.geologyZone === 'nevado' ? 'Cuarzo · Agua-marina · Gruta' : 'Cuarzo · Rocío · Gruta');
          zones.push({
            label: `${p.def.name} (${tag})`,
            x: p.def.center.x,
            z: p.def.center.z
          });
        }
      }
      if (!zones.length) {
        zones.push({ label: 'Riscos de la Cascada (Cuarzo · Rocío)', x: 260, z: -260 });
        zones.push({ label: 'Cerros Áridos (Pirita · Obsidiana)', x: -340, z: 220 });
      }
      return zones;
    },
    onNavigateZone: (x, z, label) => {
      setWaypoint(x, z, label || 'Zona Minera', false);
      showClueToast('📍 Zona minera marcada', `${label} marcada en tu mapa. Recolecta cristales con F.`);
    },
    onCrafted: ({ recipe, item }) => {
      if (soulSystem && item) {
        soulSystem.recordAction('craft_component', `Fabricaste ${item.name} (${recipe.profession})`, { trustDelta: 4, silent: true });
        soulSystem.evaluateWorldPulse();
      }
      updateHUD();
    },
    onOpenWorkshop: () => {
      if (vehicleWorkshop) {
        document.exitPointerLock();
        vehicleWorkshop.openModal();
      }
    },
    onToast: (title, text) => showClueToast(title, text),
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  livingTerritory = new LivingTerritorySystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    coreEconomy,
    getDayIndex: () => state.dayIndex || 0,
    getPlayerPos: () => ({ x: player.x, z: player.z }),
    awardDraccoins: (amt) => { awardDraccoins(player, amt); updateHUD(); },
    onToast: (title, text) => showClueToast(title, text),
    onNavigate: (x, z, label) => setWaypoint(x, z, label || 'Territorio Vivo', false)
  });
  coreEconomy.setLivingTerritory(livingTerritory);
  societyNetwork = new SocietyNetworkSystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    coreEconomy,
    livingTerritory,
    getBusinesses: () => (livingCommerce ? livingCommerce.getBusinesses() : []),
    getDayIndex: () => state.dayIndex || 0,
    awardDraccoins: (amt) => { awardDraccoins(player, amt); updateHUD(); },
    onToast: (title, text) => showClueToast(title, text),
    onProjectCompleted: (proj) => {
      syncCommunityMonuments();
      if (soulSystem && proj) {
        const t = livingTerritory ? livingTerritory.getTerritory(proj.territoryId) : null;
        soulSystem.recordAction('project_completed', `Completaste la obra comunitaria: ${proj.name}`, {
          projectId: proj.id,
          projectName: proj.name,
          territoryName: t ? t.shortName : 'Hikland'
        });
        soulSystem.evaluateWorldPulse();
      }
    }
  });
  coreEconomy.setSocietyNetwork(societyNetwork);
  enterpriseMarket = new EnterpriseMarketSystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    scene,
    terrain,
    spawn: { x: player.x, z: player.z },
    getDraccoins: () => player.draccoins || 0,
    awardDraccoins: (amt) => { awardDraccoins(player, amt); updateHUD(); },
    spendDraccoins: (amt) => { const ok = spendDraccoins(player, amt); if (ok) updateHUD(); return ok; },
    getDayIndex: () => state.dayIndex || 0,
    getCoreEconomy: () => coreEconomy,
    getSocietyNetwork: () => societyNetwork,
    onToast: (title, text) => showClueToast(title, text)
  });
  coreEconomy.setEnterpriseMarket(enterpriseMarket);
  if (mexicanLore) { mexicanLore.dispose(); mexicanLore = null; }
  mexicanLore = new MexicanLoreSystem({
    scene,
    terrain,
    getMoney: () => (player && player.draccoins) || 0,
    spendMoney: (amt) => { const ok = spendDraccoins(player, amt); if (ok) updateHUD(); return ok; },
    addMoney: (amt) => { if (player) player.draccoins = (player.draccoins || 0) + amt; updateHUD(); },
    onToast: (title, text) => showClueToast(title, text)
  });
  if (ensenaruaCity) { ensenaruaCity.dispose(); ensenaruaCity = null; }
  ensenaruaCity = new EnsenaruaCitySystem({ scene, terrain });
  if (golemsCity) { golemsCity.dispose(); golemsCity = null; }
  golemsCity = new GolemsCitySystem({ scene, terrain });
  if (chessPlaza) { chessPlaza.dispose(); chessPlaza = null; }
  chessPlaza = new ChessPlazaSystem({ scene, terrain, onToast: (t, m) => showClueToast(t, m) });
  if (cruiseInterior) { cruiseInterior.dispose(); cruiseInterior = null; }
  cruiseInterior = new CruiseInteriorSystem(scene, {
    onToast: (t, m) => showClueToast(t, m)
  });
  if (loftHouse) { loftHouse.dispose(); loftHouse = null; }
  loftHouse = new LoftHouseSystem({
    scene,
    terrain,
    world,
    onToast: (t, m) => showClueToast(t, m),
    onCommandAction: (cmd, args) => {
      if (cmd === 'status') {
        return `DracCoins: ${player.draccoins || 0} D | Hora Hikland: 06:55 | Semilla: ${state.seedText || 'marcopolo'}`;
      }
      if (cmd === 'vestidor') {
        loftHouse.closePC();
        if (!wardrobeEditor) {
          wardrobeEditor = new WardrobeEditorModal({
            onApply: async (saved) => { await createPlayerCharacter({ id: 'custom', name: 'Viajero', file: null }, null, saved); }
          });
        }
        wardrobeEditor.open();
        return 'Abriendo Vestidor 3D...';
      }
      if (cmd === 'tp') {
        const dest = (args[0] || '').toLowerCase();
        const zones = {
          muelle: [795, 96],
          zoo: [145, -510],
          ensenarua: [920, 140],
          golems: [-492, 650],
          principado: [0, 0],
          playa: [964, 118]
        };
        if (zones[dest]) {
          loftHouse.exit(player);
          player.x = zones[dest][0];
          player.z = zones[dest][1];
          player.y = (world && world.getGround ? world.getGround(player.x, player.z, 10) : 2) + 0.35;
          player.vy = 0;
          state.snapCamera = true;
          return `Viajando a ${dest} (${player.x}, ${player.z})...`;
        }
        return 'Zonas válidas: muelle | zoo | ensenarua | golems | principado | playa';
      }
      return null;
    }
  });
  if (zooAbundancia) { zooAbundancia.dispose(); zooAbundancia = null; }
  zooAbundancia = new ZooAbundanciaSystem({
    scene,
    terrain,
    onDiscover: (sp, count, total) => {
      if (player) { player.draccoins = (player.draccoins || 0) + 10; updateHUD(); }
      if (hiklandPillars) hiklandPillars.recordDiscovery('zoo');
      if (exoskeleton && exoskeleton.state.shatterOccurred) {
        exoskeleton.restorePart('boots', { scene, player }); // Zoológico (Abundancia) -> Botas Cinéticas
      }
      const done = count >= total ? ' ¡Completaste todo el recorrido del Zoológico!' : '';
      showClueToast(`${sp.icon} ${sp.name} (${count}/${total})`, `+10 D · ${sp.realOrigin}${done}`);
    }
  });
  if (hiklandPillars) { hiklandPillars.dispose(); hiklandPillars = null; }
  hiklandPillars = new HiklandPillarsSystem({
    scene,
    terrain,
    world,
    getPlayer: () => player,
    onToast: (t, m) => showClueToast(t, m),
    onAwardCoins: (amt) => { if (amt > 0) { awardDraccoins(player, amt); updateHUD(); } },
    getJourneyHtml: () => (poeticJourney ? poeticJourney.getChecklistHtml(exoskeleton ? exoskeleton.state : null) : ''),
    onActivityReward: (actId) => {
      if (!exoskeleton || !exoskeleton.state.shatterOccurred) return;
      if (actId === 'hike_ensenarua' || actId === 'flight_cumbres') exoskeleton.restorePart('wings', { scene, player });
      else if (actId === 'hike_abundancia' || actId === 'slide_cerro') exoskeleton.restorePart('boots', { scene, player });
      else if (actId === 'arena_bombas' || actId === 'offroad_dunas') exoskeleton.restorePart('chest', { scene, player });
      else if (actId === 'foot_sendero') exoskeleton.restorePart('core', { scene, player });
    },
    onExitInterior: () => {
      if (loftHouse && loftHouse.active) loftHouse.exit(player);
      if (cruiseInterior && cruiseInterior.active) cruiseInterior.exit(player);
      if (houseInterior && houseInterior.active) houseInterior.exit(player);
      if (state.mode === 'drive') exitVehicle();
    }
  });
  syncCommunityMonuments();
  if (soulSystem && houseInterior && houseInterior.setDawnRestored) {
    houseInterior.setDawnRestored(!!soulSystem.state.dawnRestored);
  }
  worldSync = new WorldSyncClient({
    worldId: 'hikland_' + String(state.seedText || terrain.seedText || 'main').replace(/[^a-zA-Z0-9_-]/g, '_'),
    onToast: (title, text) => showClueToast(title, text)
  });
  coreEconomy.setWorldSync(worldSync);
  // Intento silencioso de enlace con el servidor autoritativo (si no hay backend PHP, queda en Modo Local .hik sin errores)
  worldSync.connect().catch(() => {});
  vehicleWorkshop = new VehicleWorkshopSystem({
    scene,
    terrain,
    seed: state.seedText || terrain.seedText || 'marcopolo',
    spawn: { x: player.x, z: player.z },
    getPresets: () => vehiclePresets || [],
    getDraccoins: () => player.draccoins || 0,
    spendDraccoins: (amt) => { const ok = spendDraccoins(player, amt); if (ok) updateHUD(); return ok; },
    coreEconomy,
    onOpenCoreEconomy: (tab) => {
      if (coreEconomy) {
        document.exitPointerLock();
        coreEconomy.openModal(tab || 'mecanico');
      }
    },
    onSpawnVehicle: (design, spot) => {
      if (!vehicles || !design) return null;
      if (workshopDeliveredCar && workshopDeliveredCar !== vehicles.active) {
        vehicles.removeCar(workshopDeliveredCar);
      }
      const sx = spot ? spot.x : player.x + 6;
      const sz = spot ? spot.z : player.z + 6;
      const sy = world && world.getGround ? world.getGround(sx, sz, player.y + 2) : (terrain.heightAt(sx, sz) || 0);
      const car = vehicles.spawnCustom({ name: design.name, params: design }, sx, sz, spot ? (spot.angle || 0) : 0, 'workshop_car', sy);
      if (car) {
        car.fuel = car.capacity;
        car.y = car.water ? SEA_LEVEL : sy + 0.05;
        car.group.position.y = car.y;
        placeParkedCarSafely(car);
        workshopDeliveredCar = car;
      }
      return car;
    },
    onOpenCircularEconomy: () => {
      if (circularEconomy) {
        document.exitPointerLock();
        circularEconomy.openModal('contracts');
      }
    },
    onToast: (title, text) => showClueToast(title, text),
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  if (world && Array.isArray(world.staticColliders) && vehicleWorkshop.colliders) {
    for (const c of vehicleWorkshop.colliders) world.staticColliders.push(c);
  }
  clothingShops = new ClothingShopsSystem({
    scene,
    terrain,
    seed: state.seedText || terrain.seedText || 'marcopolo',
    spawn: { x: player.x, z: player.z },
    getDraccoins: () => player.draccoins || 0,
    spendDraccoins: (amt) => spendDraccoins(player, amt),
    onApplyAppearance: (profile) => applyPlayerAppearanceLive(profile),
    onToast: (title, text) => showClueToast(title, text),
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  if (world && Array.isArray(world.staticColliders) && clothingShops.colliders) {
    for (const c of clothingShops.colliders) world.staticColliders.push(c);
  }
  goldenDirector = new GoldenAestheticDirector({
    scene,
    onClosePanel: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  window.__hiklandDirector = goldenDirector;
  livingCommerce = new LivingCommerceSystem({
    scene,
    terrain,
    seed: state.seedText || terrain.seedText || 'marcopolo',
    getPlayer: () => player,
    getDraccoins: () => player.draccoins || 0,
    spendDraccoins: (amt) => spendDraccoins(player, amt),
    awardDraccoins: (amt) => { awardDraccoins(player, amt); updateHUD(); },
    getRescuedPetsCount: () => getTotalRescuedPetsCount(),
    onProfessionService: (sv, biz) => handleProfessionService(sv, biz),
    onApplyBuff: (item) => {
      if (item.hp) player.hp = Math.min(100, (player.hp || 100) + item.hp);
      if (item.stamina) state.stamina = Math.min(1, (state.stamina || 0) + item.stamina);
      if (item.buff && itemEffects) itemEffects.apply(item.buff);
      // Comer alimentos suma calorías -> sin ejercicio el exceso se vuelve panza
      if (physiqueSystem && (item.hp || item.stamina)) physiqueSystem.eatMeal(item.calories || 20);
      updateHUD();
    },
    onSpawnVehicle: (item, biz) => {
      if (!vehicles || !biz) return null;
      const sx = biz.x + 1.5;
      const sz = biz.z + (biz.d || 8) * 0.5 + 6.8;
      const sy = world && world.getGround ? world.getGround(sx, sz, player.y + 2) : (terrain.heightAt(sx, sz) || 0);
      const car = vehicles.spawnParked({ x: sx, z: sz, angle: 0, preset: item.preset || 'sedan' }, 'dealership_' + biz.houseId);
      if (car) {
        car.fuel = car.capacity;
        car.y = car.water ? SEA_LEVEL : sy + 0.05;
        car.group.position.y = car.y;
        placeParkedCarSafely(car);
      }
      return car;
    },
    onStyleChanged: () => {
      if (player.characterApi && livingCommerce) {
        livingCommerce.applyStyleToCharacter(player.characterApi);
      }
    },
    onNavigate: (x, z, name) => {
      setWaypoint(x, z, name || 'Negocio', false);
      showClueToast('Ruta comercial', `${name || 'Negocio'} marcado en el mapa.`);
    },
    onToast: (title, text) => showClueToast(title, text),
    onClose: () => {
      state.mapStaticCanvas = null;
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    },
    getCityNameAt: (x, z) => {
      if (terrain && terrain.settlementAt) {
        const s = terrain.settlementAt(x, z, 120);
        if (s && s.name) return s.name;
      }
      if (terrain && terrain.regionAt) {
        const r = terrain.regionAt(x, z);
        if (r && r.name) return r.name;
      }
      return 'Hikland';
    },
    getBoughtHouses: () => {
      const out = [];
      const seen = new Set();
      if (realEstate && realEstate.progress && realEstate.progress.houses) {
        for (const id of realEstate.progress.houseOrder || []) {
          const h = realEstate.progress.houses[id];
          if (!h || (h.status !== 'sold' && h.status !== 'paid')) continue;
          seen.add(h.id);
          const npc = h.buyerNpcId ? realEstate.getNpcRecord(h.buyerNpcId) : null;
          out.push({
            id: h.id, name: h.name, ownerName: npc ? npc.name : 'Vecino agradecido',
            petBreed: h.petBreed || '', x: h.x, z: h.z, w: h.w, d: h.d
          });
        }
      }
      if (petQuests && petQuests.state && petQuests.state.owners) {
        for (const id of petQuests.state.order || []) {
          const o = petQuests.state.owners[id];
          if (!o || (o.status !== 'delivered' && !o.paid) || seen.has(o.id)) continue;
          seen.add(o.id);
          out.push({
            id: o.id, name: 'Casa de ' + (o.breed || 'Mascota'), ownerName: 'Dueño agradecido',
            petBreed: o.breed || '', x: o.x, z: o.z, w: o.w, d: o.d
          });
        }
      }
      if (citizenMarket && citizenMarket.ownership) {
        for (const [lotId, rec] of Object.entries(citizenMarket.ownership)) {
          if (!rec || rec.mode !== 'brokered' || seen.has(lotId)) continue;
          const lot = (citizenMarket.lots || []).find((l) => l.id === lotId);
          if (!lot) continue;
          seen.add(lotId);
          out.push({
            id: lot.id, name: lot.name, ownerName: rec.citizenName,
            cityName: lot.settlementName || lot.settlementShort,
            x: lot.x, z: lot.z, w: lot.w, d: lot.d
          });
        }
      }
      return out;
    }
  });
  circularEconomy = new CircularEconomySystem({
    scene,
    terrain,
    seed: state.seedText || terrain.seedText || 'marcopolo',
    getDayIndex: () => state.dayIndex || 0,
    getDayTime: () => state.dayTime || 0,
    getPlayerPos: () => {
      if (state.mode === 'drive' && vehicles && vehicles.active && vehicles.active.group) {
        const p = vehicles.active.group.position;
        return { x: p.x, y: p.y, z: p.z };
      }
      return { x: player.x, y: player.y, z: player.z };
    },
    getActiveVehicle: () => (state.mode === 'drive' && vehicles && vehicles.active ? vehicles.active : workshopDeliveredCar),
    getMerchantNodes: () => {
      const nodes = [];
      const seen = new Set();
      const pushNode = (id, name, cityName, x, z, kind) => {
        if (!id || seen.has(id) || !Number.isFinite(x) || !Number.isFinite(z)) return;
        seen.add(id);
        nodes.push({ id, name, cityName: cityName || 'Hikland', x, z, kind: kind || 'Comerciante' });
      };
      if (livingCommerce) {
        for (const b of livingCommerce.getBusinesses()) {
          pushNode('biz_' + b.houseId, b.customName || b.type, b.cityName || 'Hikland', b.x, b.z, 'Negocio 12 Prof.');
        }
      }
      if (Array.isArray(specialtyShops)) {
        for (const s of specialtyShops) {
          pushNode('shop_' + s.id, s.name || s.type, s.region || 'Ciudad', s.x, s.z, 'Tienda');
        }
      }
      if (Array.isArray(musicShops)) {
        for (const m of musicShops) {
          pushNode('music_' + m.id, m.name || 'Tienda de Música', m.region || 'Ciudad', m.x, m.z, 'Lutería');
        }
      }
      if (vehicleWorkshop && vehicleWorkshop.position) {
        pushNode('hub_taller', 'Taller y Central Logística Hikland', 'Centro', vehicleWorkshop.position.x, vehicleWorkshop.position.z, 'Taller');
      }
      if (terrain && Array.isArray(terrain.settlements)) {
        for (const st of terrain.settlements.slice(0, 8)) {
          if (st && Number.isFinite(st.x) && Number.isFinite(st.z)) {
            pushNode('city_' + (st.id || st.name), `Mercado Central de ${st.name || 'Villa'}`, st.name || 'Hikland', st.x, st.z, 'Mercado');
          }
        }
      }
      if (nodes.length < 4) {
        pushNode('hub_union', 'Mercado de G. De la Unión', 'G. De la Unión', 45, 35, 'Mercado');
        pushNode('hub_ensenarua', 'Muelle Comercial de Ensenarua', 'Ensenarua', 920, 110, 'Puerto');
        pushNode('hub_arua', 'Cooperativa Norte de Arua', 'Arua', -640, -180, 'Cooperativa');
        pushNode('hub_principado', 'Plaza del Principado', 'Principado', 140, -340, 'Plaza');
      }
      return nodes;
    },
    getSocietySnapshot: () => {
      const bizList = livingCommerce ? livingCommerce.getBusinesses() : [];
      const profSet = new Set(bizList.map((b) => b.type).filter(Boolean));
      const maxEra = livingCommerce ? livingCommerce.getCurrentUnlockedEra() : 1;
      const soldHouses = realEstate && realEstate.progress && realEstate.progress.houses
        ? Object.values(realEstate.progress.houses).filter((h) => h && (h.status === 'sold' || h.status === 'paid')).length
        : 0;
      return {
        businessesCount: bizList.length,
        uniqueProfessions: profSet.size,
        maxEra,
        rescuedPets: getTotalRescuedPetsCount(),
        soldHouses,
        businessDividends: livingCommerce ? Math.round((livingCommerce.state.totalEarned || 0) + (livingCommerce.state.pendingDividend || 0)) : 0,
        playerDraccoins: player.draccoins || 0
      };
    },
    getActiveSoldBusinessesCount: () => (livingCommerce ? livingCommerce.getBusinesses().length : 0),
    getWorkshopState: () => (vehicleWorkshop ? vehicleWorkshop.state : { unlocked: ['grandi10'] }),
    onOpenWorkshop: () => {
      if (vehicleWorkshop) {
        document.exitPointerLock();
        vehicleWorkshop.openModal();
      }
    },
    onAwardDraccoins: (amt) => {
      awardDraccoins(player, amt);
      if (soulSystem) soulSystem.recordAction('freight_delivered', `Completaste un traslado circular (+${amt} D)`, { silent: true });
      updateHUD();
    },
    onBoostDividends: (amt) => {
      if (livingCommerce && amt > 0) {
        livingCommerce.state.pendingDividend = Math.min(4000, (livingCommerce.state.pendingDividend || 0) + amt);
        livingCommerce.save();
      }
    },
    onFreightDelivered: (contract, meta) => {
      if (coreEconomy) {
        const res = coreEconomy.recordFreightDelivery(contract);
        if (res && !res.localOnly && res.rewardItem && res.demandItem) {
          showClueToast(
            `📊 Intercambio Regional · ${res.toRegion}`,
            `Recibiste +1× ${res.rewardItem.icon} ${res.rewardItem.name} · Sube demanda de ${res.demandItem.name} [Tecla 7].`
          );
        }
      }
      if (livingTerritory) {
        const ltRes = livingTerritory.onFreightCompleted(contract);
        if (ltRes && ltRes.extraPayRatio > 0 && meta && meta.pay > 0) {
          const bonus = Math.round(meta.pay * ltRes.extraPayRatio);
          if (bonus > 0) {
            awardDraccoins(player, bonus);
            updateHUD();
            showClueToast(`${ltRes.territory.icon} Bono Territorial +${bonus} D`, `Tu reputación y el evento en ${ltRes.territory.shortName} premiaron este flete.`);
          }
        }
      }
    },
    onNavigate: (x, z, name) => {
      setWaypoint(x, z, name || 'Ruta Circular', false);
    },
    onToast: (title, text) => showClueToast(title, text),
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        requestLock();
      }
    }
  });
  if (petQuests) petQuests.dispose();
  petQuests = new PetQuestSystem({
    scene,
    terrain,
    seed: state.seedText || terrain.seedText || 'hikland',
    getHouses: () => (playerRoads && playerRoads.houseList ? playerRoads.houseList() : []),
    getPlayer: () => player,
    onToast: (title, text) => showClueToast(title, text),
    onReward: (amount) => { awardDraccoins(player, amount); updateHUD(); },
    onDeliverHouse: (owner) => {
      if (!realEstate || !owner) return;
      if (!realEstate.canClearHouse(owner.id)) return;
      const feature = { key: owner.id, x: owner.x, z: owner.z, w: owner.w || 6, d: owner.d || 6, h: owner.h || 4, kind: owner.kind || 'building' };
      const pet = { id: 'petquest_' + owner.id, breed: owner.breed, species: owner.species, fact: owner.fact };
      realEstate.registerHouse(feature, pet);
      if (houseAuras) houseAuras.refresh();
    }
  });
  petQuests.restoreAuras();
  if (petSystem) petSystem.dispose();
  petSystem = new PetSystem(scene, {
    seed: state.seedText || terrain.seedText || 'hikland',
    world,
    terrain,
    player,
    isNight: () => (state.dayTime < 0.2 || state.dayTime >= 0.8) && !isDeathValley(),
    getAim: () => ({
      origin: new THREE.Vector3(player.x, player.y + 1.5, player.z),
      dir: getAimDirection()
    }),
    isFlashlightOn: () => !!(flashlight && flashlight.isOn),
    hasCatMask: () => hasCatMask(),
    isBreedPhotographed: (breed) => isPetBreedPhotographed(breed),
    getWantedBreed: () => (petQuests ? petQuests.wantedBreed() : null),
    onPhoto: (pet) => {
      if (petQuests) petQuests.notePhoto(pet.breed);
      showClueToast('Mascota identificada', pet.breed + ' (' + pet.species + '). ' + (pet.fact || ''));
    },
    onCapture: (pet) => {
      const prevRescues = getTotalRescuedPetsCount();
      if (petQuests) petQuests.noteCapture(pet);
      if (realEstate) realEstate.addPet(pet);
    if (soulSystem) soulSystem.recordAction('pet_rescue', `Rescataste a ${pet.breed || 'una mascota'}`);
      const key = 'hikland_pets_v1';
      try {
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        if (!list.some(p => p.id === pet.id)) {
          list.push({ id: pet.id, breed: pet.breed, species: pet.species, fact: pet.fact, photoId: pet.photoId || null, capturedAt: pet.capturedAt });
          localStorage.setItem(key, JSON.stringify(list));
        }
      } catch (e) { /* noop */ }
      markPetCaptured(pet);
      awardDraccoins(player, 25);
      completeTutorialStep('pet');
      adventureFlag('av3_pet_capture', 'Miztli: La has encontrado. Ahora devuélvela a un hogar.');
      showClueToast('Mascota rescatada', pet.breed + ' (' + pet.species + ') · ' + (pet.fact || ''));
      notifyProfessionUnlockMilestone(prevRescues, getTotalRescuedPetsCount());
      updateHUD();
    },
    onState: (captureState) => {
      petHudState = (!isDeathValley() && captureState && captureState.visible) ? captureState : null;
      syncCaptureHud();
    },
    onToast: (title, text) => showClueToast(title, text)
  });
  if (nahualGhosts) nahualGhosts.dispose();
  nahualGhosts = new GhostSystem(scene, {
    seed: state.seedText || terrain.seedText || 'hikland',
    world,
    terrain,
    player,
    isNight: () => (state.dayTime < 0.2 || state.dayTime >= 0.8) && isDeathValley(),
    getAim: () => ({
      origin: new THREE.Vector3(player.x, player.y + 1.5, player.z),
      dir: getAimDirection()
    }),
    isFlashlightOn: () => !!(flashlight && flashlight.isOn),
    getHouses: () => (playerRoads && playerRoads.houseList ? playerRoads.houseList() : []),
    modelFactory: (index) => createNahualGhostModel(index),
    spawnToastTitle: 'Nahuales del valle',
    spawnToastText: 'Espíritus de nahual rondan cerca. Captúralos con la linterna (L) y llévalos a una casa.',
    captureToastTitle: 'Nahual capturado',
    captureToastText: (ghost) => (ghost.breed || ghost.latinName) + ' · llévalo a una casa del valle y habla con un vecino (K).',
    onCapture: (ghost) => {
      const prevRescues = getTotalRescuedPetsCount();
      if (realEstate) realEstate.addGhost(ghost);
    if (soulSystem) soulSystem.recordAction('spirit_freed', `Escuchaste y liberaste a ${ghost.breed || ghost.latinName || 'un espíritu del valle'}`);
      completeTutorialStep('pet');
      adventureFlag('av4_ghost_capture', 'Miztli: El espíritu te sigue. Llévalo a una casa del valle.');
      notifyProfessionUnlockMilestone(prevRescues, getTotalRescuedPetsCount());
      updateHUD();
    },
    onState: (captureState) => {
      ghostHudState = (isDeathValley() && captureState && captureState.visible) ? captureState : null;
      syncCaptureHud();
    },
    onToast: (title, text) => showClueToast(title, text)
  });
  buildRallyPortal();
  refreshRallyPortal();
  const fxBudget = particleBudgetFor(state.graphics, 70);
  destructibles = new DestructibleSystem(scene, world, terrain, {
    maxProps: 34,
    maxFragments: fxBudget <= 0 ? 0 : Math.max(30, fxBudget),
    particleBudget: fxBudget <= 0 ? 0 : Math.max(4, Math.round(fxBudget / 8)),
    onDropAmmo: (type, x, z) => {
      if (ammoSystem) ammoSystem.dropAt(x, z, type);
    },
    onExplosion: (x, y, z, radius, damage, source) => applyExplosionDamage(x, y, z, radius, damage),
    onDestroyed: (prop) => {
      if (state.mode === 'foot') {
        const d = Math.hypot(player.x - prop.x, player.z - prop.z);
        if (d < 20) showClueToast('Objeto destruido', prop.type.name);
      }
    }
  });
  if (sacredGarden) sacredGarden.dispose();
  sacredGarden = new SacredGarden(scene, world, terrain, {
    onRescue: (orb) => rescueSacredOrb(orb)
  });
  state.mapLandmarks.push({ id: 'sacred_garden', name: 'Jardín sagrado', x: 0, z: -90, color: '#7dffae', type: 'sacred' });
  if (!player.grappleOwned) {
    hiddenGrapple = new HiddenGrapple(scene, world, terrain);
    state.mapLandmarks.push({ id: 'hidden_grapple', name: 'Gancho antiguo', x: hiddenGrapple.position.x, z: hiddenGrapple.position.z, color: '#8df4ff', type: 'gear' });
  }
}

function applyGraphicsSettings(settings) {
  state.graphics = normalizeGraphics(settings);
  if (graphics) graphics.apply(state.graphics);
  applyVignette(state.graphics.vignette);
  const density = densityConfigFor(state.graphics);
  if (world && !world.isSector) {
    world.viewRadius = viewConfigFor(state.graphics).viewRadius;
    if (typeof world.setPerformanceConfig === 'function') world.setPerformanceConfig(density);
    const focus = state.mode === 'drive' && vehicles && vehicles.active
      ? { x: vehicles.active.x, z: vehicles.active.z }
      : { x: player.x, z: player.z };
    world.update(focus);
  }
  if (wildlife && typeof wildlife.setMaxCritters === 'function') {
    wildlife.setMaxCritters(density.wildlifeCap);
  }
  if (destructibles) {
    const pb = particleBudgetFor(state.graphics, 70);
    destructibles.particleBudget = pb <= 0 ? 0 : Math.max(4, Math.round(pb / 8));
  }
  if (sky && sky.setCloudsEnabled) sky.setCloudsEnabled(state.graphics.clouds !== false);
  if (flatCartoonPack && scene) {
    flatCartoonPack.setMode(state.graphics.flatCartoon, { scene, renderer, hemi, sun });
  }
  if (perf) {
    perf.setVisible(state.graphics.showFps);
    perf.resetStability();
  }
  state.quality = state.graphics.profile === 'low' ? 'baja' : state.graphics.profile === 'high' || state.graphics.profile === 'ultra' ? 'alta' : 'media';
  localStorage.setItem('hikland_quality', state.quality);
  if (state.started) updateHUD();
  return state.graphics;
}

function applyQuality(name, save = true) {
  const profile = name === 'baja' ? 'low' : name === 'alta' ? 'high' : 'medium';
  applyGraphicsSettings({ ...settingsForProfile(profile), showFps: state.graphics.showFps, autoQuality: state.graphics.autoQuality });
  if (save) localStorage.setItem('hikland_quality', name);
}

function openGraphicsMenu() {
  openGraphicsPanel({
    getSettings: () => state.graphics,
    onApply: (settings) => {
      applyGraphicsSettings(settings);
      showClueToast('Configuración gráfica', PROFILE_LABELS[profileOf(settings)] || 'Personalizada');
    },
    onRestore: () => {
      const restored = { ...settingsForProfile('medium'), showFps: false, autoQuality: false, fpsLimit: 0 };
      applyGraphicsSettings(restored);
      return restored;
    }
  });
  const modal = $('graphics-modal');
  if (modal && uiNav) {
    uiNav.open(modal, {
      onBack: () => {
        const btn = modal.querySelector('[data-graphics-close]');
        if (btn) btn.click();
      },
      hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR'
    });
  }
}

function openAudioMenu() {
  openAudioPanel({
    getSettings: () => loadAudio(),
    onApply: (settings) => {
      saveAudio(settings);
      if (audio) audio.applySettings(settings);
      showClueToast('Audio', 'Volumen y música actualizados.');
    }
  });
  const modal = $('audio-modal');
  if (modal && uiNav) {
    uiNav.open(modal, {
      onBack: () => {
        const btn = modal.querySelector('[data-audio-close]');
        if (btn) btn.click();
      },
      hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR'
    });
  }
}

// ---------- QUEST MODE ----------
function isAdventureMode() {
  return !!(state.questMode && state.questId === ADVENTURE_ID);
}

function adventureTotalSlides() {
  if (Array.isArray(state.quest && state.quest.slides) && state.quest.slides.length) return state.quest.slides.length;
  const save = loadAdventureSave();
  return (save && save.totalSlides) || ADVENTURE_TOTAL_SLIDES;
}

function countCompletedStoryVoices() {
  const nodes = (dialogue && dialogue.story && Array.isArray(dialogue.story.nodes))
    ? dialogue.story.nodes.filter((n) => n && /^av\d+_/i.test(String(n.id || '')))
    : [];
  if (!nodes.length) return { done: 0, total: 12, next: null };
  const skyAwakened = !!(soulSystem && soulSystem.state && soulSystem.state.sunNoticed)
    || !!(momentsOfWonder && momentsOfWonder.seen && momentsOfWonder.seen.has('wonder_sky_0655'));
  let done = 0;
  let next = null;
  for (const n of nodes) {
    const flags = n.effects && Array.isArray(n.effects.setFlags) ? n.effects.setFlags : [];
    let ok = flags.length > 0 && flags.every((f) => dialogue.hasFlag(f));
    // Al completar el 1er anillo (o cualquier luz del Anillo), asegúrate de avanzar también si av1_vigia aún faltaba.
    const haloNow = adventureHaloProgress();
    if (!ok && n.id === 'av1_vigia' && (skyAwakened || haloNow.completed >= 1)) ok = true;
    if (ok) done++;
    else if (!next) next = n;
  }
  return { done, total: nodes.length, next };
}

function resolveStoryNodeCoords(node) {
  if (!node) return null;
  const list = (state && Array.isArray(state.npcs)) ? state.npcs : [];
  const found = list.find((npc) => npc && npc.storyId === node.id && Number.isFinite(npc.x) && Number.isFinite(npc.z));
  if (found) return [found.x, found.z];
  if (node.placement && node.placement.zone === 'city' && Number.isFinite(node.placement.x) && Number.isFinite(node.placement.z)) {
    return [node.placement.x, node.placement.z];
  }
  return null;
}

function advanceMiztliToNextMission(silent = false) {
  if (!nahualGuide || isAdventureMode()) return;
  const info = countCompletedStoryVoices();
  syncHaloProgress();
  if (info.next) {
    const coords = resolveStoryNodeCoords(info.next);
    if (coords) {
      nahualGuide.setObjective({
        chapter: `ANILLO DORMIDO · ${info.done}/${info.total} LUCES`,
        title: `Siguiente voz: ${info.next.name}`,
        objectives: [
          `Encuentra a ${info.next.name} siguiendo el rastro fluorescente de Miztli.`,
          `Luces del Anillo encendidas: ${info.done} de ${info.total}.`,
          'Al completar las 12 voces, el Anillo girará hacia Espiga.'
        ],
        hint: `Sigue el rastro turquesa de Miztli hacia ${info.next.name} (${Math.round(coords[0])}, ${Math.round(coords[1])}).`,
        target: coords,
        targetName: info.next.name
      });
      if (!silent) {
        setWaypoint(coords[0], coords[1], info.next.name, false);
        showClueToast('🐱 Miztli · Nueva pista', `¡Luz ${info.done}/${info.total} encendida! Ahora sígueme hacia ${info.next.name}.`);
      } else if (!state.waypoint || state.waypoint.name === 'Vigía del Amanecer') {
        setWaypoint(coords[0], coords[1], info.next.name, false);
      }
    }
  } else {
    nahualGuide.setObjective({
      chapter: `ANILLO DESPIERTO · ${info.total}/${info.total} LUCES`,
      title: '¡Todas las voces han despertado!',
      objectives: [
        'Dirígete al Anillo Gigante en el Principado (0, -1220).',
        'Hikland está listo para avanzar rumbo a Espiga.'
      ],
      hint: 'Sigue el rastro de Miztli hacia el Anillo Gigante para contemplarlo girar.',
      target: [0, -1220],
      targetName: 'Anillo Gigante del Principado'
    });
    if (!silent) {
      setWaypoint(0, -1220, 'Anillo Gigante', false);
      showClueToast('🐱 Miztli · ¡Anillo completo!', 'Las 12 luces brillan. Sígueme al Anillo Gigante en el Principado.');
    }
  }
}

function adventureHaloProgress() {
  const base = getAdventureHaloProgress(adventureTotalSlides());
  const nodes = (dialogue && dialogue.story && Array.isArray(dialogue.story.nodes))
    ? dialogue.story.nodes.filter((n) => n && /^av\d+_/i.test(String(n.id || '')))
    : [];
  const skyAwakened = !!(soulSystem && soulSystem.state && soulSystem.state.sunNoticed)
    || !!(momentsOfWonder && momentsOfWonder.seen && momentsOfWonder.seen.has('wonder_sky_0655'));
  let storyDone = 0;
  for (const n of nodes) {
    const flags = n.effects && Array.isArray(n.effects.setFlags) ? n.effects.setFlags : [];
    const ok = (flags.length > 0 && flags.every((f) => dialogue.hasFlag(f))) || (n.id === 'av1_vigia' && skyAwakened);
    if (ok) storyDone++;
  }
  const total = Math.max(base.total || 12, nodes.length || 12);
  const completed = Math.max(base.completed || 0, storyDone);
  return { completed: Math.min(total, completed), total };
}

function syncHaloProgress() {
  const halo = adventureHaloProgress();
  if (principadoExpansion && typeof principadoExpansion.setHaloProgress === 'function') {
    principadoExpansion.setHaloProgress(halo.completed, halo.total);
  }
  const svgBox = $('pause-ring-svg');
  const txtBox = $('pause-ring-status');
  if (svgBox) svgBox.innerHTML = buildRingProgressSvg(halo.completed, halo.total, 72);
  if (txtBox) txtBox.textContent = `${halo.completed} / ${halo.total} luces encendidas`;
  if (momentsOfWonder && state.started) {
    momentsOfWonder.checkRingProgress(halo.completed, halo.total, {
      onStart: ({ duration }) => {
        const tgt = principadoExpansion && principadoExpansion.getRingTarget
          ? principadoExpansion.getRingTarget()
          : { x: 0, y: 210, z: -1220, radius: 130 };
        if (principadoExpansion && principadoExpansion.triggerRingAwakeningPulse) {
          principadoExpansion.triggerRingAwakeningPulse(duration / 1000);
        }
        state._ringCinema = {
          target: tgt,
          elapsed: 0,
          duration: duration / 1000,
          prevFar: camera ? camera.far : 270
        };
        if (camera && camera.far < 1800) {
          camera.far = 1800;
          camera.updateProjectionMatrix();
        }
      },
      onEnd: () => {
        if (state._ringCinema && camera) {
          camera.far = state._ringCinema.prevFar || 270;
          camera.updateProjectionMatrix();
        }
        state._ringCinema = null;
        state.snapCamera = true;
      }
    });
  }
}

function adventureFlag(flag, text) {
  if (!isAdventureMode() || !dialogue || !flag) return false;
  const slide = state.slide;
  if (!slide) return false;
  const all = (slide.complete && slide.complete.flagsAll) || [];
  const any = (slide.complete && slide.complete.flagsAny) || [];
  if (!all.includes(flag) && !any.includes(flag)) return false;
  if (dialogue.hasFlag(flag)) return false;
  dialogue.setFlag(flag);
  if (text) showClueToast('Miztli', text);
  return true;
}

function maybeResetAdventureWorld(slide) {
  if (!isAdventureMode() || !slide || slide.id !== 's1') return;
  const previous = loadAdventureSave();
  if (previous && !previous.completed) return;
  const keys = [
    'hikland_petquests_v1_torre-roja',
    'hikland_realestate_v1_torre-roja',
    'hikland_astronomy_aventura_v1',
    'hikland_music_shop_aventura_v1',
    'hikland_sandbox_quest_aventura'
  ];
  for (const key of keys) {
    try { localStorage.removeItem(key); } catch (e) { /* noop */ }
  }
  resetAdventureProgress(adventureTotalSlides());
  musicShopSystem = new MusicShopSystem({ storageKey: 'hikland_music_shop_aventura_v1' });
}

function spawnSlideVehicles(slide) {
  if (!slide || !vehicles) return;
  const defs = Array.isArray(slide.vehicles) ? slide.vehicles : [];
  for (const def of defs) {
    if (!def) continue;
    const offset = Array.isArray(def.offset) ? def.offset : [5, 0, 3];
    const x = player.x + (Number(offset[0]) || 0);
    const z = player.z + (Number(offset[2]) || 0);
    const angle = player.yaw + (Number(def.angle) || 0);
    try {
      const car = vehicles.spawnParked({ x, z, angle, preset: def.preset || 'sedan' }, 'quest_' + state.questId);
      if (!car) continue;
      if (car.flight) {
        const ground = world.getGround(x, z, player.y + 2);
        car.y = ground + 0.05;
      } else if (car.water) {
        car.y = SEA_LEVEL;
      } else {
        car.y = world.getGround(x, z, player.y + 2) + 0.03;
      }
      car.group.position.y = car.y;
      placeParkedCarSafely(car);
    } catch (e) {
      console.warn('[Hikland] vehículo de aventura omitido', def.preset, e);
    }
  }
}

function initAdventureGuide(slide) {
  if (!isAdventureMode()) return;
  if (nahualGuide) { nahualGuide.dispose(); nahualGuide = null; }
  nahualGuide = new NahualGuide({
    scene,
    world,
    player,
    name: 'Miztli',
    soul: soulSystem,
    onOpenChronicle: () => {
      if (soulSystem) {
        document.exitPointerLock();
        soulSystem.openModal('miztli');
      }
    },
    onToast: (title, text) => showClueToast(title, text),
    onMark: (x, z, name) => {
      setWaypoint(x, z, name || 'Objetivo', false);
      showClueToast('Miztli', 'Destino marcado: ' + (name || 'objetivo'));
    }
  });
  let target = Array.isArray(slide.guide && slide.guide.target) ? slide.guide.target : null;
  let targetName = (slide.guide && slide.guide.targetName) || 'Objetivo';
  if (!target && slide.player && slide.player.spawnNear === 'music_shop' && musicShops[0]) {
    target = [musicShops[0].x, musicShops[0].z];
    targetName = 'Lutería';
  }
  if (!target && slide.player && slide.player.spawnNear === 'observatory' && observatoryPos) {
    target = [observatoryPos.x, observatoryPos.z];
    targetName = 'Observatorio';
  }
  nahualGuide.setObjective({
    chapter: 'EL ANILLO DORMIDO · ' + (slide.title || ''),
    title: slide.title || 'El Anillo Dormido',
    objectives: slide.objectives || [],
    hint: (slide.guide && slide.guide.hint) || '',
    target,
    targetName
  });
}

function updateAdventureProgress(dt) {
  if (!isAdventureMode()) return;
  const car = state.mode === 'drive' && vehicles ? vehicles.active : null;
  if (!car || car.destroyed) return;
  if (!car.flight && !car.water && Math.abs(car.speed || 0) > 4) {
    adventureFlag('av6_car_drive', 'Miztli: Bien. La carretera también escucha.');
  }
  if (car.flight) {
    const ground = world.getGround(car.x, car.z, car.group.position.y);
    if (car.group.position.y - ground > 4) {
      adventureFlag('av8_plane_fly', 'Miztli: El cielo se abre ante ti.');
    }
  }
  if (car.water && Math.abs(car.speed || 0) > 2) {
    adventureFlag('av9_jetski_move', 'Miztli: El mar te reconoce.');
  }
}

async function startQuest() {
  if (state.starting || state.started) return;
  state.starting = true;
  if (nahualGuide) { nahualGuide.dispose(); nahualGuide = null; }
  resetMapState();
  $('loading').classList.remove('hidden');
  $('loading').textContent = 'Cargando quest...';
  $('menu').classList.add('hidden');
  if (uiNav) uiNav.close($('menu'));

  try {
    const quest = state.quest;
    if (!quest || !Array.isArray(quest.slides) || !quest.slides.length) throw new Error('Quest sin slides');
    const requested = params.get('slide');
    let slide = quest.slides.find(s => s.id === requested);
    if (!slide) slide = quest.slides.find(s => s.id === quest.entrySlide);
    if (!slide) slide = quest.slides[0];
    state.slide = slide;
    state.currentSlideId = slide.id;
    state.questComplete = false;
    state.lastQuestCheck = 0;
    state.transitioning = false;
    maybeResetAdventureWorld(slide);
    if (isAdventureMode()) {
      saveAdventureProgress({ slide: slide.id, title: slide.title || '', completed: false, totalSlides: adventureTotalSlides() });
    }

    const storyData = Array.isArray(quest.story) ? { nodes: quest.story } : (quest.story || { nodes: [] });

    const charEntry = (quest.characters || []).find(c => c.id === slide.player?.character);
    let texture = null;
    if (slide.player?.skin) {
      try { texture = await loadPngTextureFromUrl(state.questBase + slide.player.skin); } catch (e) { texture = null; }
    }
    const useActiveAvatar = !charEntry && !slide.player?.skin && state.activeAvatar;
    if (useActiveAvatar) {
      try { texture = await loadPngTextureFromUrl(state.activeAvatar.url); } catch (e) { texture = null; }
    }
    const entry = charEntry
      ? { id: charEntry.id, name: charEntry.name, url: state.questBase + charEntry.file }
      : { id: 'custom', name: useActiveAvatar ? state.activeAvatar.name : 'Base', file: null };

    const worldType = slide.world?.type || 'procedural';
    if (worldType === 'sector') {
      await buildSectorWorld(slide);
      await createPlayerCharacter(entry, texture);
      attachEquippedInstrument();
      await spawnSectorLore(slide);
      await spawnSlideActors(slide);
      placePlayerAtSlideSpawn(slide);
    } else {
      await buildWorld({
        seed: slide.world?.seed || 'marcopolo',
        storyData,
        storageId: 'quest_' + state.questId,
        spawn: slide.player?.spawn
      });
      await createPlayerCharacter(entry, texture);
      attachEquippedInstrument();
      if (slide.lore) await spawnSectorLore(slide);
      else spawnKeyNpcs();
      await spawnSlideActors(slide);
      world.update({ x: player.x, z: player.z });
      placePlayerAtSlideSpawn(slide);
      water.visible = true;
    }
    spawnSlideVehicles(slide);
    initAdventureGuide(slide);
    await spawnGarageVehicle();

    applySlideEnter(slide);
    updateQuestHUD();
    updateJournal();
    updateHUD();

    state.started = true;
    state.starting = false;
    if (exoHudSwipeCtrl) exoHudSwipeCtrl.sync();
    if (waypointSwipeCtrl) waypointSwipeCtrl.sync();
    if (audio) audio.ensureStarted();
    state.snapCamera = true;
    state.mode = 'foot';
    $('game-ui').classList.remove('hidden');
    $('loading').classList.add('hidden');
    showClueToast('Quest: ' + (quest.name || state.questId), slide.title || slide.id);
    if (isAdventureMode()) {
      const halo = adventureHaloProgress();
      if (halo.completed > 0) {
        showClueToast('Anillo del Eterno Ahora', 'Luces encendidas: ' + halo.completed + '/' + halo.total + '.');
        if (audio && audio.playCue) audio.playCue('light');
      }
    }
  } catch (err) {
    console.error(err);
    state.starting = false;
    $('loading').classList.add('hidden');
    $('menu').classList.remove('hidden');
    alert('No se pudo iniciar el quest: ' + err.message);
  }
}

function placePlayerAtSlideSpawn(slide) {
  let sp = slide.player?.spawn || [0, 0, 0];
  if (slide.player?.spawnNear === 'music_shop' && musicShops[0]) {
    const shop = musicShops[0];
    sp = [shop.x + Math.sin(shop.rot) * 4.5, 0, shop.z + Math.cos(shop.rot) * 4.5];
  } else if (slide.player?.spawnNear === 'observatory' && observatoryPos) {
    sp = [observatoryPos.x - 5, 0, observatoryPos.z];
  }
  player.x = sp[0] || 0;
  player.z = sp[2] || 0;
  const ground = world.getGround(player.x, player.z, 0);
  player.y = (sp[1] && sp[1] > 0.05) ? Math.max(sp[1], ground) : ground + 0.35;
  player.velY = 0;
  player.onGround = true;
  player.parachuteActive = false;
  if (parachute) parachute.stow();
  if (grapple) grapple.release();
  if (player.group) player.group.position.set(player.x, player.y, player.z);
  cam.yaw = player.yaw;
  cam.pitch = 0.10;
  state.snapCamera = true;
}

function applySlideEnter(slide) {
  const enter = slide.enter || {};
  for (const f of enter.setFlags || []) dialogue.setFlag(f);
  for (const c of enter.clues || []) {
    if (dialogue.addClue(c)) {
      const clue = dialogue.clues[c];
      if (clue) showClueToast('Nueva pista', clue.title);
    }
  }
  if (enter.toast) showClueToast(isAdventureMode() ? 'Miztli' : 'Quest', enter.toast);
  if (Number.isFinite(Number(enter.dayTime))) {
    state.dayTime = Math.max(0, Math.min(0.999, Number(enter.dayTime)));
    state.timePaused = false;
  }
  if (Number.isFinite(Number(enter.dayIndex))) {
    state.dayIndex = Math.max(0, Math.round(Number(enter.dayIndex)));
  }
  if (Number.isFinite(Number(enter.minDraccoins)) && Number(enter.minDraccoins) > player.draccoins) {
    awardDraccoins(player, Math.round(Number(enter.minDraccoins) - player.draccoins));
    updateHUD();
  }
}

async function buildSectorWorld(slide) {
  if (wildlife) { wildlife.dispose(); wildlife = null; }
  resetMobs();
  const path = slide.world?.sector;
  if (!path) throw new Error('El slide no tiene mapa .sector');
  const res = await fetch(state.questBase + path, { cache: 'no-store' });
  if (!res.ok) throw new Error('No se pudo cargar ' + path);
  const sector = await res.json();
  if (principadoExpansion) { principadoExpansion.dispose(); if (window.hiklandPrincipado === principadoExpansion) delete window.hiklandPrincipado; principadoExpansion = null; }
  if (ensenaruaCoast) { ensenaruaCoast.dispose(); ensenaruaCoast = null; }
  if (cruiseInterior) { cruiseInterior.dispose(); cruiseInterior = null; }
  if (livingCommerce) { livingCommerce.dispose(); livingCommerce = null; }
  if (circularEconomy) { circularEconomy.dispose(); circularEconomy = null; }
  if (clothingShops) { clothingShops.dispose(); clothingShops = null; }
  if (vehicleWorkshop) { vehicleWorkshop.dispose(); vehicleWorkshop = null; }
  workshopDeliveredCar = null;
  if (goldenDirector) { goldenDirector.dispose(); goldenDirector = null; }
  if (rallyFauna) { rallyFauna.dispose(); rallyFauna = null; }
  if (mineralSystem) { mineralSystem.dispose(); mineralSystem = null; }
  if (mountainRanges) { mountainRanges.dispose(); mountainRanges = null; }
  if (kattiNpc) { removeNpc(kattiNpc); kattiNpc = null; }
  if (luthierNpc) { removeNpc(luthierNpc); luthierNpc = null; }
  if (regionalNpcs.length) {
    for (const rn of regionalNpcs) removeNpc(rn);
    regionalNpcs = [];
  }
  if (terracedRidge) { terracedRidge.dispose(); if (window.hiklandPilot === terracedRidge) delete window.hiklandPilot; terracedRidge = null; }
  if (loftHouse) { loftHouse.dispose(); loftHouse = null; }
  if (hiklandPillars) { hiklandPillars.dispose(); hiklandPillars = null; }
  if (world && world.disposeNightLights) world.disposeNightLights();
  if (houseAuras) { houseAuras.dispose(); houseAuras = null; }
  world = new SectorWorld(scene, sector, { seedHash: hashSeed('quest:' + state.questId) });
  if (world.setStreetLightBudget) world.setStreetLightBudget(2);
  ensureSky();
  await ensureAmbient();
  terrain = world.terrain;
  const initialDensity = densityConfigFor(state.graphics);
  if (world && typeof world.setPerformanceConfig === 'function') world.setPerformanceConfig(initialDensity);
  wildlife = new WildlifeSystem(scene, terrain, {
    maxFlocks: 2,
    maxLone: 2,
    maxCritters: initialDensity.wildlifeCap
  });
  state.mapLandmarks = [];
  state.radioBeacon = null;
  state.towerBeacon = null;
  water.visible = false;

  vehicles = new VehicleManager(scene, vehiclePresets, {
    onSteal: () => { state.lastAction = 'stole_car'; state.lastActionAt = performance.now(); state.stoleCar = true; }
  });
  rpgBag = new RpgInventorySystem({
    seed: state.seedText || terrain.seedText || 'marcopolo',
    getCurrency: () => Math.max(0, Math.round(Number(player.draccoins) || 0)),
    setCurrency: (val) => {
      player.draccoins = Math.max(0, Math.round(Number(val) || 0));
      try { persistPlayer(player); } catch {}
      updateHUD();
    },
    onToast: (t, m) => showClueToast(t, m),
    onUseItem: (def) => {
      if (def.hp) player.hp = Math.min(100, (player.hp || 100) + def.hp);
      if (def.stamina) state.stamina = Math.min(1, (state.stamina || 0) + def.stamina);
      if (def.calories && physiqueSystem) physiqueSystem.eatMeal(def.calories);
      updateHUD();
    },
    onSummonVehicle: (vehId) => {
      if (!vehicles) return;
      const preset = vehicles.getPreset(vehId);
      if (!preset) return;
      const sx = player.x + Math.sin(player.yaw || 0) * 5;
      const sz = player.z + Math.cos(player.yaw || 0) * 5;
      const sy = world && world.getGround ? world.getGround(sx, sz, player.y + 2) : terrain.heightAt(sx, sz);
      const car = vehicles.spawnCustom({ name: preset.name, params: { ...preset, presetId: preset.id } }, sx, sz, player.yaw || 0, 'garage', sy);
      if (car) {
        car.ownedByPlayer = true;
        car.fuel = car.capacity;
        showClueToast('🚗 Vehículo invocado', `${preset.name} listo frente a ti.`);
      }
    },
    onClose: () => {
      if (state.started && !state.dialogueState && !state.journalOpen && !state.mapOpen && !state.chatOpen && !state.controlsOpen) {
        requestLock();
      }
    }
  });
  if (typeof window !== 'undefined') window.__hiklandBag = rpgBag;
  if (trafficSystem) { try { trafficSystem.dispose(); } catch {} }
  trafficSystem = new TrafficSystem({
    scene,
    terrain,
    vehicles,
    onHijack: () => {
      state.stoleCar = true;
      state.lastAction = 'stole_car';
      state.lastActionAt = performance.now();
      if (COMBAT_ENABLED) registerCrime(1, 'Sacaste a un conductor de su carro.');
    },
    onToast: (t, m) => showClueToast(t, m)
  });
  if (vehicleFx) { try { vehicleFx.dispose(); } catch {} }
  vehicleFx = new VehicleFxSystem(scene);
  const storyData = Array.isArray(state.quest.story) ? { nodes: state.quest.story } : (state.quest.story || { nodes: [] });
  dialogue = new DialogueEngine(world.seedHash, {
    storyData,
    storageId: 'quest_' + state.questId
  });
  await dialogue.loadStory();

  const sp = slide.player?.spawn || [0, 0, 0];
  const presets = ['sedan', 'pickup', 'sports'];
  const offsets = [[5, 4], [-6, 3], [2, -7]];
  offsets.forEach((o, i) => {
    const x = (sp[0] || 0) + o[0];
    const z = (sp[2] || 0) + o[1];
    if (Math.abs(x) > world.bounds.halfW - 3 || Math.abs(z) > world.bounds.halfD - 3) return;
    try {
      const car = vehicles.spawnParked({ x, z, angle: i * 2.1, preset: presets[i % presets.length] }, state.questId);
      placeParkedCarSafely(car);
      car.group.position.y = world.getGround(car.x, car.z, 0) + 0.03;
    } catch (e) {
      console.warn('[Hikland] vehículo de quest omitido', e);
    }
  });
}

async function spawnSectorLore(slide) {
  if (!slide.lore) return;
  let lore = null;
  try {
    const res = await fetch(state.questBase + slide.lore, { cache: 'no-store' });
    lore = await res.json();
  } catch (e) { lore = null; }
  if (!Array.isArray(lore)) return;

  for (const entity of lore) {
    const pos = entity.position || [0, 0, 0];
    const x = pos[0] || 0;
    const z = pos[2] || 0;
    if (entity.isPortal) {
      const y = world.getGround(x, z, 0);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.12, 16, 32),
        new THREE.MeshStandardMaterial({ color: 0x9b59ff, emissive: 0x4b1a88, emissiveIntensity: 0.8 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, y + 1.1, z);
      scene.add(ring);
      const light = new THREE.PointLight(0x9b59ff, 1.2, 18, 2);
      light.position.set(x, y + 1.6, z);
      scene.add(light);
    } else if (entity.isWorldItem) {
      const y = world.getGround(x, z, 0);
      const item = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 12),
        new THREE.MeshStandardMaterial({ color: entity.model?.color || '#90EE90', emissive: entity.model?.color || '#90EE90', emissiveIntensity: 0.45 })
      );
      item.position.set(x, y + 0.5, z);
      scene.add(item);
    } else {
      const nodeByName = (dialogue.story?.nodes || []).find(n => n.name === entity.name);
      const storyId = entity.storyId || (dialogue.getNode(entity.id) ? entity.id : (nodeByName ? nodeByName.id : null));
      const isKey = !!storyId;
      const name = entity.name || entity.id || 'NPC';
      const role = entity.role || 'ambient_village';
      if (entity.model?.type === 'custom_glb' && entity.model?.url) {
        try {
          const loreUrl = new URL(state.questBase + slide.lore, location.href);
          const modelUrl = new URL(entity.model.url, loreUrl).href;
          const group = await loadGlbGroup(modelUrl, 1.8);
          group.position.set(x, world.getGround(x, z, 0), z);
          if (entity.rotation) {
            group.rotation.y = THREE.MathUtils.degToRad(entity.rotation[1] || 0);
          }
          if (isKey) {
            const marker = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.16),
              new THREE.MeshStandardMaterial({ color: 0xffd966, emissive: 0x664400, emissiveIntensity: 0.8 })
            );
            marker.position.y = 2.15;
            marker.name = 'marker';
            group.add(marker);
          }
          scene.add(group);
          const npc = { group, x, z, name, role, storyId, isKey, marker: group.getObjectByName('marker') };
          state.npcs.push(npc);
          continue;
        } catch (e) {
          console.warn('No se pudo cargar NPC GLB, usando primitivo', e);
        }
      }
      createNpc({
        x, z,
        name,
        role,
        color: entity.model?.color || '#c9a07a',
        storyId,
        isKey
      });
    }
  }
}

async function spawnSlideActors(slide) {
  const actors = Array.isArray(slide.actors) ? slide.actors : [];
  for (const actor of actors) {
    const pos = actor.position || [0, 0, 0];
    const x = pos[0] || 0;
    const z = Math.abs(pos[2] || 0) > 0 ? pos[2] : 0;
    const storyId = actor.dialogueNodeId || null;
    const name = actor.name || actor.id || 'Actor';
    let group = null;
    let modelApi = null;
    let charFile = null;
    const known = (state.quest?.characters || []).find(c => c.id === actor.character);
    if (known) charFile = known.file;
    else if (typeof actor.character === 'string' && /\.(glb|gltf)$/i.test(actor.character)) charFile = actor.character;

    if (charFile) {
      try {
        group = await loadGlbGroup(state.questBase + charFile, 1.8);
      } catch (e) {
        console.warn('No se pudo cargar actor GLB', e);
        group = null;
      }
    }
    if (!group) {
      if (actor.skin) {
        let texture = null;
        try { texture = await loadPngTextureFromUrl(state.questBase + actor.skin); } catch (e) { texture = null; }
        const charApi = await createCharacter({ id: actor.id || 'actor', name, file: null }, { texture });
        group = charApi.group;
      } else {
        const biome = world.terrain && world.terrain.regionAt ? ((world.terrain.regionAt(x, z) || {}).biome || '') : '';
        const zone = world.terrain && world.terrain.zoneAt ? world.terrain.zoneAt(x, z) : '';
        const category = faceCategoryForRole(actor.role || 'actor', biome, zone) || 'random';
        modelApi = createNpcHumanoid({ category, seed: name + ':' + (actor.id || ''), color: actor.color, role: actor.role });
        group = modelApi ? modelApi.group : new THREE.Group();
      }
    }

    const ground = world.getGround(x, z, 0);
    const y = pos[1] && pos[1] > 0.05 ? Math.max(pos[1], ground) : ground;
    group.position.set(x, y, z);
    group.rotation.y = THREE.MathUtils.degToRad(actor.rotation || 0);
    const isKey = !!storyId || !!actor.isKey;
    let marker = null;
    if (isKey) {
      marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16),
        new THREE.MeshStandardMaterial({ color: 0xffd966, emissive: 0x664400, emissiveIntensity: 0.8 })
      );
      marker.position.y = 2.15;
      marker.name = 'marker';
      group.add(marker);
    }
    scene.add(group);
    state.npcs.push({
      group, x, z, name,
      modelApi,
      role: 'actor',
      storyId,
      isKey,
      marker,
      flagsOnTalk: actor.flagsOnTalk || [],
      actorId: actor.id
    });
  }
}

function checkQuestProgress() {
  if (!state.questMode || !state.slide || state.questComplete || state.transitioning) return;
  const now = performance.now();
  if (now - state.lastQuestCheck < 450) return;
  state.lastQuestCheck = now;
  const complete = state.slide.complete || {};
  const all = complete.flagsAll || [];
  const any = complete.flagsAny || [];
  const allOk = all.length > 0 && all.every(f => dialogue.hasFlag(f));
  const anyOk = any.length > 0 && any.some(f => dialogue.hasFlag(f));
  if (allOk || anyOk) advanceQuest();
}

function resolveNextSlide() {
  const slide = state.slide;
  if (!slide) return null;
  for (const b of slide.branches || []) {
    if (b && b.flag && b.next && dialogue.hasFlag(b.flag)) return b.next;
  }
  return slide.next || null;
}

function advanceQuest() {
  if (!state.questMode || state.transitioning || state.questComplete) return;
  state.transitioning = true;
  const next = resolveNextSlide();
  const nextSlide = next ? (state.quest?.slides || []).find(s => s.id === next) : null;
  if (isAdventureMode()) recordAdventureSlideComplete(state.slide?.id, adventureTotalSlides());
  if (audio && audio.playCue) audio.playCue('mission');
  if (!nextSlide) {
    showQuestComplete();
    state.transitioning = false;
    return;
  }
  $('loading').textContent = 'Cargando siguiente slide...';
  $('loading').classList.remove('hidden');
  const u = new URLSearchParams({ quest: state.questId, slide: next, autostart: '1' });
  location.href = location.pathname + '?' + u.toString();
}

function showQuestComplete() {
  state.questComplete = true;
  document.exitPointerLock();
  if (isAdventureMode()) {
    const total = adventureTotalSlides();
    recordAdventureSlideComplete(state.slide?.id || 's12', total);
    saveAdventureProgress({ slide: state.slide?.id || 's12', title: state.slide?.title || '', completed: true, totalSlides: total });
    syncHaloProgress();
    const halo = adventureHaloProgress();
    $('quest-complete-text').textContent = 'Has completado "El Anillo Dormido". Miztli: "Doce astros, doce mitos, una sola memoria. El rayo ya mira al cielo."';
    showClueToast('Anillo del Eterno Ahora', 'Luces encendidas: ' + halo.completed + '/' + halo.total + '. El halo empieza a girar y el rayo central despierta.');
    if (audio) audio.playCue && audio.playCue('halo');
  } else {
    $('quest-complete-text').textContent = 'Has completado "' + (state.quest?.name || state.questId) + '".';
  }
  $('quest-complete').classList.add('show');
}

function updateQuestHUD() {
  if (!state.questMode || !state.slide) return;
  $('quest-panel').classList.add('show');
  $('quest-name-label').textContent = state.quest?.name || 'Quest';
  $('quest-slide-label').textContent = state.slide.title || state.slide.id;
  const objectives = state.slide.objectives || [];
  $('quest-objectives').innerHTML = objectives.length
    ? objectives.map(o => '<div>' + escapeHtml(o) + '</div>').join('')
    : '<div>Sin objetivo definido</div>';
  const haloEl = $('quest-halo');
  if (haloEl) {
    const halo = adventureHaloProgress();
    haloEl.textContent = 'Anillo del Eterno Ahora: ' + halo.completed + '/' + halo.total + ' luces';
  }
}

function restartQuest() {
  try { localStorage.removeItem('hikland_sandbox_quest_' + state.questId); } catch (e) { /* noop */ }
  if (isAdventureMode()) resetAdventureProgress(adventureTotalSlides());
  const u = new URLSearchParams({ quest: state.questId, autostart: '1' });
  location.href = location.pathname + '?' + u.toString();
}

function buildObservatory() {
  if (!terrain) return;
  let bx = 60, bz = -60, by = terrain.heightAt(60, -60), found = false;
  const candidates = [[70, -70], [-80, 90], [120, 40], [-40, -120], [150, -150], [-150, -40], [60, -60]];
  for (const [ox, oz] of candidates) {
    const h = terrain.heightAt(ox, oz);
    if (h > SEA_LEVEL + 1.5) { bx = ox; bz = oz; by = h; found = true; break; }
  }
  observatoryPos = { x: bx, z: bz, y: by };
  const g = new THREE.Group();
  g.name = 'observatorio';
  g.position.set(bx, by, bz);
  const stone = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.7, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 1.2, 20), stone);
  base.position.y = 0.6; base.receiveShadow = true; g.add(base);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcfd6dd, roughness: 0.8 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 4, 20), wallMat);
  wall.position.y = 3; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x8f98a3, roughness: 0.6, metalness: 0.35 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = 5; dome.castShadow = true; g.add(dome);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x2a2f36 }));
  slit.position.set(0, 6, -4.2); g.add(slit);
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x3a4652, roughness: 0.4, metalness: 0.6 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 5, 16), tubeMat);
  tube.position.set(0, 7, -3.4); tube.rotation.x = -0.9; tube.castShadow = true; g.add(tube);
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.3, 16),
    new THREE.MeshStandardMaterial({ color: 0x88ccff, emissive: 0x113355, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.7 })
  );
  lens.position.set(0, 8.9, -5.3); lens.rotation.x = -0.9; g.add(lens);
  scene.add(g);
  const lm = { id: 'observatory', name: 'Observatorio de Hikland', x: bx, z: bz, color: '#8fd0ff', type: 'observatory' };
  state.mapLandmarks.push(lm);
  if (terrain && Array.isArray(terrain.landmarks) && !terrain.landmarks.some(l => l && l.id === 'observatory')) {
    terrain.landmarks.push({ id: 'observatory', name: 'Observatorio de Hikland', x: bx, z: bz, r: 12, color: '#8fd0ff', main: false, wonder: false, type: 'observatory' });
  }
}

function buildLandmarks() {
  // ---- Torre de San Uriel: camara redonda estilo Santa Sofia, vitrales verdes ----
  const towerX = 172, towerZ = 4;
  const baseY = terrain.heightAt(towerX, towerZ);
  const floorY = baseY + 0.9;
  const towerGroup = new THREE.Group();
  towerGroup.name = 'torre_san_uriel';
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbb68e, roughness: 0.85, flatShading: true });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x8f7a58, roughness: 0.9, flatShading: true });
  const greenStone = new THREE.MeshStandardMaterial({ color: 0x2f6b4a, roughness: 0.7, metalness: 0.15, flatShading: true });
  const glassGreen = new THREE.MeshStandardMaterial({
    color: 0x58ff9a, emissive: 0x1fae64, emissiveIntensity: 0.8,
    transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide
  });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x1f5a3a, roughness: 0.5, metalness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4b25a, roughness: 0.42, metalness: 0.5 });

  // Jardin circular
  const garden = new THREE.Mesh(new THREE.CircleGeometry(34, 48), new THREE.MeshStandardMaterial({ color: 0x4f8f45, roughness: 0.95 }));
  garden.rotation.x = -Math.PI / 2;
  garden.position.set(towerX, baseY + 0.03, towerZ);
  garden.receiveShadow = true;
  towerGroup.add(garden);
  const pathRing = new THREE.Mesh(new THREE.RingGeometry(9.5, 12.2, 48), new THREE.MeshStandardMaterial({ color: 0xbfb39a, roughness: 0.9 }));
  pathRing.rotation.x = -Math.PI / 2;
  pathRing.position.set(towerX, baseY + 0.05, towerZ);
  towerGroup.add(pathRing);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const r = 25 + (i % 3) * 4;
    const tx = towerX + Math.cos(a) * r;
    const tz = towerZ + Math.sin(a) * r;
    const ty = terrain.heightAt(tx, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6), stoneDark);
    trunk.position.set(tx, ty + 1.1, tz);
    const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.6, 7), new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9, flatShading: true }));
    leaves.position.set(tx, ty + 3.2, tz);
    trunk.castShadow = true; leaves.castShadow = true;
    towerGroup.add(trunk, leaves);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = towerX + Math.cos(a) * 19;
    const lz = towerZ + Math.sin(a) * 19;
    const ly = terrain.heightAt(lx, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.4, 8), stoneDark);
    pole.position.set(lx, ly + 1.7, lz);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), glassGreen);
    head.position.set(lx, ly + 3.5, lz);
    towerGroup.add(pole, head);
  }

  // Plataforma y suelo interior
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(21, 22, 0.9, 48), stoneDark);
  platform.position.set(towerX, baseY + 0.45, towerZ);
  platform.receiveShadow = true;
  towerGroup.add(platform);
  const platformTop = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 0.06, 48), stoneMat);
  platformTop.position.set(towerX, floorY + 0.01, towerZ);
  platformTop.receiveShadow = true;
  towerGroup.add(platformTop);
  world.staticPlatforms = world.staticPlatforms || [];
  world.staticPlatforms.push({ x: towerX, z: towerZ, r: 21, y: floorY });

  // Portico: anillo de columnas con arquitrabes
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cx = towerX + Math.cos(a) * 17;
    const cz = towerZ + Math.sin(a) * 17;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 6.4, 10), stoneMat);
    col.position.set(cx, floorY + 3.2, cz);
    col.castShadow = true;
    towerGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), stoneMat);
    cap.position.set(cx, floorY + 6.55, cz);
    towerGroup.add(cap);
    world.staticColliders.push({
      min: new THREE.Vector3(cx - 0.8, floorY, cz - 0.8),
      max: new THREE.Vector3(cx + 0.8, floorY + 6.4, cz + 0.8)
    });
  }
  const cornice = new THREE.Mesh(new THREE.TorusGeometry(17.2, 0.5, 10, 64), stoneMat);
  cornice.rotation.x = Math.PI / 2;
  cornice.position.set(towerX, floorY + 6.75, towerZ);
  cornice.castShadow = true;
  towerGroup.add(cornice);
  const porticoRoof = new THREE.Mesh(new THREE.RingGeometry(12.2, 17.4, 48), stoneDark);
  porticoRoof.rotation.x = -Math.PI / 2;
  porticoRoof.position.set(towerX, floorY + 7.0, towerZ);
  towerGroup.add(porticoRoof);

  // Tambor redondo con vitrales verdes y puerta al sur (-Z)
  const bays = 20;
  const doorCenter = -Math.PI / 2;
  for (let i = 0; i < bays; i++) {
    const a = (i / bays) * Math.PI * 2;
    const wx = towerX + Math.cos(a) * 12.0;
    const wz = towerZ + Math.sin(a) * 12.0;
    let da = a - doorCenter;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const isDoor = Math.abs(da) < (Math.PI * 2 / bays) * 1.1;
    const ryWall = -a - Math.PI / 2;
    const ryGlass = Math.PI / 2 - a;
    if (!isDoor) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.3, 8.2, 0.55), stoneMat);
      wall.position.set(wx, floorY + 4.1, wz);
      wall.rotation.y = ryWall;
      wall.castShadow = true; wall.receiveShadow = true;
      towerGroup.add(wall);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 6.2), glassGreen);
      glass.position.set(towerX + Math.cos(a) * 11.65, floorY + 4.6, towerZ + Math.sin(a) * 11.65);
      glass.rotation.y = ryGlass;
      towerGroup.add(glass);
      world.staticColliders.push({
        min: new THREE.Vector3(wx - 1.9, floorY, wz - 1.9),
        max: new THREE.Vector3(wx + 1.9, floorY + 8.2, wz + 1.9)
      });
    } else {
      // dintel de la puerta
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 0.7), greenStone);
      lintel.position.set(wx, floorY + 7.6, wz);
      lintel.rotation.y = ryWall;
      towerGroup.add(lintel);
    }
  }
  for (let i = 0; i < bays; i++) {
    const a = (i / bays) * Math.PI * 2 + Math.PI / bays;
    let da = a - doorCenter;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) < (Math.PI * 2 / bays) * 0.5) continue;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 8.2, 8), greenStone);
    col.position.set(towerX + Math.cos(a) * 12.8, floorY + 4.1, towerZ + Math.sin(a) * 12.8);
    col.castShadow = true;
    towerGroup.add(col);
  }
  const drumRing = new THREE.Mesh(new THREE.TorusGeometry(12.4, 0.35, 8, 64), greenStone);
  drumRing.rotation.x = Math.PI / 2;
  drumRing.position.set(towerX, floorY + 8.25, towerZ);
  towerGroup.add(drumRing);

  // Sala interior: columnas, altar y lampara
  const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(11.7, 40), new THREE.MeshStandardMaterial({ color: 0x2a4a3a, roughness: 0.8 }));
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.set(towerX, floorY + 0.04, towerZ);
  innerFloor.receiveShadow = true;
  towerGroup.add(innerFloor);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ix = towerX + Math.cos(a) * 6.4;
    const iz = towerZ + Math.sin(a) * 6.4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 5.6, 8), stoneMat);
    col.position.set(ix, floorY + 2.8, iz);
    col.castShadow = true;
    towerGroup.add(col);
    world.staticColliders.push({
      min: new THREE.Vector3(ix - 0.6, floorY, iz - 0.6),
      max: new THREE.Vector3(ix + 0.6, floorY + 5.6, iz + 0.6)
    });
  }
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 1.1, 16), greenStone);
  altar.position.set(towerX, floorY + 0.55, towerZ);
  altar.castShadow = true;
  const altarTop = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.7, 0.16, 16), goldMat);
  altarTop.position.set(towerX, floorY + 1.18, towerZ);
  const altarOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), glassGreen);
  altarOrb.position.set(towerX, floorY + 1.72, towerZ);
  towerGroup.add(altar, altarTop, altarOrb);
  world.staticColliders.push({
    min: new THREE.Vector3(towerX - 1.8, floorY, towerZ - 1.8),
    max: new THREE.Vector3(towerX + 1.8, floorY + 1.3, towerZ + 1.8)
  });
  const innerLight = new THREE.PointLight(0x7dffae, 2.2, 46, 1.5);
  innerLight.position.set(towerX, floorY + 5.4, towerZ);
  towerGroup.add(innerLight);
  const hanging = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), glassGreen);
  hanging.position.set(towerX, floorY + 5.2, towerZ);
  towerGroup.add(hanging);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), stoneDark);
  chain.position.set(towerX, floorY + 6.4, towerZ);
  towerGroup.add(chain);

  // Cupula y linterna
  const dome = new THREE.Mesh(new THREE.SphereGeometry(12.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.scale.y = 0.62;
  dome.position.set(towerX, floorY + 8.3, towerZ);
  dome.castShadow = true;
  towerGroup.add(dome);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 2.4, 12), greenStone);
  lantern.position.set(towerX, floorY + 16.6, towerZ);
  const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.6, 12), domeMat);
  lanternTop.position.set(towerX, floorY + 18.6, towerZ);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), glassGreen);
  beacon.position.set(towerX, floorY + 19.7, towerZ);
  towerGroup.add(lantern, lanternTop, beacon);
  const beaconLight = new THREE.PointLight(0x58ff9a, 2.4, 110, 1.4);
  beaconLight.position.set(towerX, floorY + 19.7, towerZ);
  towerGroup.add(beaconLight);
  state.towerBeacon = beacon;

  scene.add(towerGroup);
  state.gasGroup = state.gasGroup || null;

  const radioX = 64, radioZ = 58;
  const radioY = terrain.heightAt(radioX, radioZ);
  const radioHeight = 62;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1.9, radioHeight, 10),
    new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.35 })
  );
  mast.position.set(radioX, radioY + radioHeight / 2, radioZ);
  mast.castShadow = true;
  scene.add(mast);

  for (let i = 1; i <= 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.08, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x66707c, metalness: 0.5, roughness: 0.4 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(radioX, radioY + i * (radioHeight / 5), radioZ);
    scene.add(ring);
  }

  const radioBase = new THREE.Mesh(
    new THREE.BoxGeometry(8, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x56606a, roughness: 0.7 })
  );
  radioBase.position.set(radioX, radioY + 2, radioZ);
  radioBase.castShadow = true;
  radioBase.receiveShadow = true;
  scene.add(radioBase);
  const radioWindow = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.2, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xffd966, emissive: 0x886600, emissiveIntensity: 0.7 })
  );
  radioWindow.position.set(radioX, radioY + 2.6, radioZ + 4.05);
  scene.add(radioWindow);

  const radioLight = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff0000, emissiveIntensity: 1.2 })
  );
  radioLight.position.set(radioX, radioY + radioHeight + 1, radioZ);
  scene.add(radioLight);
  const radioPoint = new THREE.PointLight(0xff2222, 3, 140, 1.4);
  radioPoint.position.set(radioX, radioY + radioHeight + 1, radioZ);
  scene.add(radioPoint);
  state.radioBeacon = radioLight;
  state.towerBeacon = beacon;
  state.mapLandmarks = state.mapLandmarks || [];
  state.mapLandmarks.push({ id: 'radio', name: 'Antena de radio', x: radioX, z: radioZ, color: '#ff5a5a', type: 'radio' });
  state.mapLandmarks.push({ id: 'tower', name: 'Torre de San Uriel', x: towerX, z: towerZ, color: '#2f6b4a', type: 'tower' });

  world.staticColliders.push({
    min: new THREE.Vector3(radioX - 1.5, radioY, radioZ - 1.5),
    max: new THREE.Vector3(radioX + 1.5, radioY + radioHeight + 2, radioZ + 1.5)
  });
  world.staticColliders.push({
    min: new THREE.Vector3(radioX - 4.2, radioY, radioZ - 4.2),
    max: new THREE.Vector3(radioX + 4.2, radioY + 4, radioZ + 4.2)
  });
}

function attachPlayerWeapon() {
  if (!COMBAT_ENABLED) return;
  if (!player.characterApi) return;
  if (player.weaponHolder && player.weaponHolder.parent) player.weaponHolder.parent.remove(player.weaponHolder);
  player.weaponHolder = null;
  player.weaponModels = null;

  const holder = new THREE.Group();
  const models = {
    pistol: createWeaponMesh('pistol'),
    rifle: createWeaponMesh('rifle'),
    shotgun: createWeaponMesh('shotgun')
  };
  for (const model of Object.values(models)) {
    model.scale.setScalar(0.85);
    model.rotation.set(0.1, Math.PI, 0);
    model.visible = false;
    model.traverse((child) => {
      if (child.isMesh && child.material && child.material.isMeshStandardMaterial) {
        child.material = child.material.clone();
        child.material.emissive = new THREE.Color(0x1c1c1c);
        child.material.emissiveIntensity = 0.35;
      }
    });
    holder.add(model);
  }
  holder.position.set(0.34, -0.72, 0.34);

  const parts = player.characterApi.parts;
  if (parts && parts.armR) {
    parts.armR.add(holder);
  } else {
    holder.position.set(0.5, 1.15, 0.28);
    player.characterApi.group.add(holder);
  }
  player.weaponHolder = holder;
  player.weaponModels = models;
  updatePlayerWeaponModel();
}

function updatePlayerWeaponModel() {
  if (!player.weaponModels) return;
  const id = player.loadout && player.loadout.currentId;
  for (const [name, model] of Object.entries(player.weaponModels)) {
    model.visible = name === id;
  }
}

async function applyPlayerAppearanceLive(profile) {
  const saved = savePlayerAppearance(profile || loadPlayerAppearance());
  updateCustomizerSummaryChip();
  if (!state.started) return;
  await createPlayerCharacter({ id: 'custom', name: saved.name || 'Explorador', file: null }, null, saved);
}

async function createPlayerCharacter(entry, texture, appearanceOverride = null) {
  const buildId = ++_playerCharBuildSeq;
  const savedAppearance = appearanceOverride || loadPlayerAppearance();
  const isCustom = !entry || entry.id === 'custom' || !entry.file;
  const hasUserTexture = !!texture;
  const charOpts = isCustom
    ? { ...savedAppearance, isPlayer: true, detail: 'player', texture: null, useTexturePalette: false }
    : { texture, useTexturePalette: hasUserTexture, isPlayer: true };
  let nextApi = null;
  try {
    nextApi = await createCharacter(entry, charOpts);
  } catch (e) {
    console.warn('No se pudo cargar el modelo, usando personaje base', e);
    nextApi = await createCharacter({ id: 'custom', name: 'Base', file: null }, { ...savedAppearance, isPlayer: true, detail: 'player' });
  }
  // Si otra reconstrucción empezó mientras esperábamos, descartar esta para no dejar un avatar duplicado en escena.
  if (buildId !== _playerCharBuildSeq) {
    if (nextApi && nextApi.dispose) nextApi.dispose();
    return;
  }
  // Limpiar cualquier avatar previo del jugador tanto en scene como montado en un vehículo.
  if (player.group) {
    if (player.group.parent) player.group.parent.remove(player.group);
    if (player.characterApi && player.characterApi.dispose) player.characterApi.dispose();
  }
  if (scene) {
    const stale = [];
    scene.children.forEach((child) => {
      if (child && child.userData && child.userData.isPlayerAvatar) stale.push(child);
    });
    for (const s of stale) scene.remove(s);
  }
  if (vehicles && vehicles.cars) {
    for (const c of vehicles.cars) {
      if (!c || !c.group) continue;
      const stale = [];
      c.group.children.forEach((child) => {
        if (child && child.userData && child.userData.isPlayerAvatar) stale.push(child);
      });
      for (const s of stale) c.group.remove(s);
    }
  }
  player.characterApi = nextApi;
  player.group = player.characterApi.group;
  player.group.userData.isPlayerAvatar = true;
  player.group.position.set(player.x, player.y, player.z);
  player.group.rotation.y = player.yaw;
  scene.add(player.group);
  flattenMaterials(player.group);
  if (flatCartoonPack && flatCartoonPack.isEnabled()) flatCartoonPack.applyTo(player.group, flatCartoonPack.getMode());
  attachPlayerWeapon();
  if (exoskeleton) exoskeleton.attachVisual(player.characterApi, scene);
  if (livingCommerce) livingCommerce.applyStyleToCharacter(player.characterApi);
  if (physiqueSystem && player.characterApi && player.characterApi.setPhysique) {
    player.characterApi.setPhysique(physiqueSystem.getState());
  }
  if (state.mode === 'drive' && vehicles && vehicles.active && isRiderVehicle(vehicles.active)) {
    mountPlayerOnCar(vehicles.active);
  }
  applyPlayerVisibility();
  if (params.get('facedebug') === '1' && typeof window !== 'undefined') {
    window.hiklandFace = {
      set: (name, weight = 1, options) => player.characterApi?.setExpression?.(name, weight, options),
      blend: (map = {}, options) => player.characterApi?.blendExpressions?.(map, options),
      reset: (fade) => player.characterApi?.resetExpression?.(fade),
      blink: (value) => player.characterApi?.setBlink?.(value),
      state: () => player.characterApi?.faceRig?.getState?.() || null
    };
  }
}

function buildGasStation() {
  if (gasGroup) scene.remove(gasGroup);
  gasGroup = new THREE.Group();
  const y = terrain.heightAt(state.gasPos.x, state.gasPos.z);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 9), new THREE.MeshStandardMaterial({ color: 0xd8d8d8 }));
  canopy.position.set(state.gasPos.x, y + 4.2, state.gasPos.z);
  gasGroup.add(canopy);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x555b66 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 0.4), pillarMat);
      p.position.set(state.gasPos.x + sx * 5.4, y + 2.1, state.gasPos.z + sz * 3.8);
      gasGroup.add(p);
    }
  }
  const pumpMat = new THREE.MeshStandardMaterial({ color: 0xcc3333 });
  for (const sx of [-1, 1]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.9), pumpMat);
    pump.position.set(state.gasPos.x + sx * 3, y + 1.1, state.gasPos.z);
    gasGroup.add(pump);
  }
  scene.add(gasGroup);
  state.mapLandmarks = state.mapLandmarks || [];
  state.mapLandmarks.push({ id: 'gas', name: 'Gasolinera', x: state.gasPos.x, z: state.gasPos.z, color: '#ffd966', type: 'gas' });
}

let musicShopSignMaterial = null;

function getMusicShopSignMaterial() {
  if (musicShopSignMaterial) return musicShopSignMaterial;
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: 0xffb45e });
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, '#2a1420');
    grad.addColorStop(0.55, '#3a1c1e');
    grad.addColorStop(1, '#1a1016');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = 'rgba(255,190,96,.75)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '900 58px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LUTHERÍA', 256, 50);
    ctx.fillStyle = '#ff9a4d';
    ctx.font = '700 22px monospace';
    ctx.fillText('INVESTIGACIÓN · GUITARRAS · CUERDAS', 256, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  musicShopSignMaterial = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xff9a4d,
    emissiveMap: tex,
    emissiveIntensity: 0.45,
    roughness: 0.7,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  return musicShopSignMaterial;
}

function findMusicShopSpot(cx, cz, baseRadius) {
  const start = Math.max(8, Number(baseRadius) || 22);
  const radii = [start, start + 7, start + 14, Math.max(7, start - 6)];
  for (const radius of radii) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + radius * 0.07;
      const x = cx + Math.cos(a) * radius;
      const z = cz + Math.sin(a) * radius;
      const y = terrain.heightAt(x, z);
      if (!Number.isFinite(y) || y < SEA_LEVEL + 1.2) continue;
      let blocked = false;
      const near = world && world.getCollidersNear ? world.getCollidersNear({ x, z }, 4.5) : [];
      for (const c of near) {
        if (!c || !c.min || !c.max) continue;
        if (x > c.min.x - 2.2 && x < c.max.x + 2.2 && z > c.min.z - 2.2 && z < c.max.z + 2.2) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      return { x, z, y };
    }
  }
  const y = terrain.heightAt(cx + 8, cz);
  return { x: cx + 8, z: cz, y: Number.isFinite(y) ? y : terrain.heightAt(cx, cz) };
}

function buildMusicShopStall(shop) {
  const group = new THREE.Group();
  group.name = 'music_shop_' + shop.id;
  group.position.set(shop.x, shop.y, shop.z);
  group.rotation.y = shop.rot;

  const wood = new THREE.MeshStandardMaterial({ color: 0x6d3f22, roughness: 0.78, metalness: 0.04 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.82 });
  const fabricA = new THREE.MeshStandardMaterial({ color: 0xa62f2f, roughness: 0.85 });
  const fabricB = new THREE.MeshStandardMaterial({ color: 0xe0c27a, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9c0ca, roughness: 0.35, metalness: 0.65 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  add(new THREE.BoxGeometry(4.6, 0.22, 3.4), woodDark, 0, 0.11, 0);
  add(new THREE.BoxGeometry(4.2, 2.3, 0.22), wood, 0, 1.3, -1.45);
  add(new THREE.BoxGeometry(0.22, 2.3, 3.1), wood, -2.1, 1.3, 0);
  add(new THREE.BoxGeometry(0.22, 2.3, 3.1), wood, 2.1, 1.3, 0);
  add(new THREE.BoxGeometry(4.2, 0.2, 0.26), woodDark, 0, 2.52, 1.45);
  add(new THREE.BoxGeometry(0.22, 2.2, 0.26), wood, -1.55, 1.25, 1.45);
  add(new THREE.BoxGeometry(0.22, 2.2, 0.26), wood, 1.55, 1.25, 1.45);
  add(new THREE.BoxGeometry(1.9, 0.85, 0.6), wood, -1.0, 0.62, 0.85);
  add(new THREE.BoxGeometry(2.0, 0.08, 0.72), fabricA, -1.0, 1.08, 0.85);
  add(new THREE.BoxGeometry(2.2, 0.025, 1.6), fabricA, 0.45, 0.235, 0.15);
  add(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 10), woodDark, 0.85, 0.45, 0.2);
  add(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 8), metal, 1.72, 1.0, -1.08);
  const lampGlow = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa64a, emissiveIntensity: 0.9, roughness: 0.4 });
  add(new THREE.SphereGeometry(0.18, 10, 8), lampGlow, 1.72, 1.88, -1.08);

  for (const sx of [-2.1, 2.1]) {
    add(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 8), woodDark, sx, 1.4, 1.45);
    add(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 8), woodDark, sx, 1.4, -1.45);
  }
  for (let i = 0; i < 8; i++) {
    const mat = i % 2 ? fabricB : fabricA;
    add(new THREE.BoxGeometry(0.58, 0.12, 3.5), mat, -2.03 + i * 0.58, 2.82, 0, 0, 0, 0.02);
  }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.9, 0.08), getMusicShopSignMaterial());
  sign.position.set(0, 2.25, -1.32);
  sign.rotation.x = -0.2;
  group.add(sign);

  const displayIds = ['guitarra-acustica', 'violin', 'trompeta', 'ukelele'];
  displayIds.forEach((id, index) => {
    const model = createInstrumentModel(id);
    model.scale.setScalar(index === 1 ? 0.62 : 0.55);
    model.position.set(-1.25 + index * 0.83, 1.52 + (index % 2) * 0.22, -1.18);
    model.rotation.set(0.15, index % 2 ? -0.2 : 0.2, index % 2 ? 0.1 : -0.1);
    group.add(model);
  });

  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2),
    new THREE.MeshStandardMaterial({ color: 0xffb45e, emissive: 0xff7a1a, emissiveIntensity: 0.9 })
  );
  marker.position.y = 3.35;
  group.add(marker);
  shop.marker = marker;

  for (const corner of [[-2.05, -1.4], [2.05, -1.4], [-2.05, 1.4], [2.05, 1.4]]) {
    add(new THREE.BoxGeometry(0.14, 0.1, 0.14), metal, corner[0], 2.92, corner[1]);
  }

  scene.add(group);
  shop.group = group;
  return group;
}

function spawnMusicShops() {
  if (!scene || !terrain) return;
  for (const shop of musicShops) {
    if (shop.group && shop.group.parent) scene.remove(shop.group);
    if (shop.npc) removeNpc(shop.npc);
  }
  musicShops = [];

  const v0 = terrain.villageByIndex ? terrain.villageByIndex(0) : null;
  const v2 = terrain.villageByIndex ? terrain.villageByIndex(2) : null;
  if (world && typeof world.updateFoci === 'function') {
    const foci = [{ x: 26, z: 22 }];
    if (v0) foci.push({ x: v0.x, z: v0.z });
    if (v2) foci.push({ x: v2.x, z: v2.z });
    world.updateFoci(foci);
  }
  const specs = [
    { id: 'music_city', name: 'Lutería de San Uriel', cx: 26, cz: 22, r: 24, rot: Math.PI },
    { id: 'music_arua', name: 'Lutería de Arua', cx: v0 ? v0.x : -700, cz: v0 ? v0.z : 0, r: v0 ? (v0.radius || 55) + 9 : 65, rot: 0 },
    { id: 'music_country', name: 'Lutería de Country', cx: v2 ? v2.x : 450, cz: v2 ? v2.z : 0, r: v2 ? (v2.radius || 55) + 9 : 65, rot: Math.PI }
  ];

  specs.forEach((spec, index) => {
    const spot = findMusicShopSpot(spec.cx, spec.cz, spec.r);
    const rot = Math.atan2(spec.cx - spot.x, spec.cz - spot.z);
    const shop = {
      id: spec.id,
      name: spec.name,
      x: spot.x,
      z: spot.z,
      y: spot.y,
      rot,
      index
    };
    buildMusicShopStall(shop);
    const localX = -0.95;
    const localZ = 0.05;
    const npcX = spot.x + localX * Math.cos(rot) + localZ * Math.sin(rot);
    const npcZ = spot.z - localX * Math.sin(rot) + localZ * Math.cos(rot);
    const npc = createNpc({
      x: npcX,
      z: npcZ,
      name: 'Maestro Luthier',
      role: 'luthier',
      color: '#c9a07a',
      isKey: true
    });
    if (npc.group) npc.group.rotation.y = rot;
    npc.musicShopId = shop.id;
    shop.npc = npc;
    musicShops.push(shop);
    state.mapLandmarks = state.mapLandmarks || [];
    state.mapLandmarks.push({ id: shop.id, name: shop.name, x: shop.x, z: shop.z, color: '#ffb45e', type: 'music' });
    if (world && world.landmarks) world.landmarks.push({ x: shop.x, z: shop.z, r: 9 });
    if (terrain && Array.isArray(terrain.landmarks)) {
      terrain.landmarks.push({ id: shop.id, name: shop.name, x: shop.x, z: shop.z, r: 10, color: '#ffb45e', main: false, wonder: false, type: 'music' });
    }
  });
}

function nearestMusicShop(maxDist = 7) {
  let best = null;
  let bestD = maxDist;
  for (const shop of musicShops) {
    const d = Math.hypot(player.x - shop.x, player.z - shop.z);
    if (d < bestD) { best = shop; bestD = d; }
  }
  if (!best) {
    for (const shop of musicShops) {
      if (!shop.npc || !shop.npc.group || !shop.npc.group.parent) continue;
      const d = Math.hypot(player.x - shop.npc.x, player.z - shop.npc.z);
      if (d < Math.min(maxDist, 4.4)) { best = shop; break; }
    }
  }
  return best;
}

const specialtySignMaterials = new Map();

function getSpecialtySignMaterial(type, meta) {
  if (specialtySignMaterials.has(type)) return specialtySignMaterials.get(type);
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: meta.color });
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, '#101720');
    grad.addColorStop(0.55, '#0c1420');
    grad.addColorStop(1, '#080d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#f0f4f8';
    ctx.font = '900 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.sign, 256, 50);
    ctx.fillStyle = meta.color;
    ctx.font = '700 19px monospace';
    ctx.fillText(meta.signSub, 256, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: meta.color,
    emissiveMap: tex,
    emissiveIntensity: 0.4,
    roughness: 0.7,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  specialtySignMaterials.set(type, mat);
  return mat;
}

function buildSpecialtyShopStall(shop) {
  const meta = SHOP_META[shop.type];
  const group = new THREE.Group();
  group.name = 'shop_' + shop.id;
  group.position.set(shop.x, shop.y, shop.z);
  group.rotation.y = shop.rot;

  const wood = new THREE.MeshStandardMaterial({ color: 0x5f4632, roughness: 0.8 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x36271b, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: meta.color, roughness: 0.6 });
  const accentGlow = new THREE.MeshStandardMaterial({ color: meta.color, emissive: meta.color, emissiveIntensity: 0.55, roughness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xaeb6c2, roughness: 0.35, metalness: 0.6 });

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  add(new THREE.BoxGeometry(4.8, 0.2, 3.6), woodDark, 0, 0.1, 0);
  add(new THREE.BoxGeometry(4.6, 0.9, 0.55), wood, 0, 0.66, 1.45);
  add(new THREE.BoxGeometry(4.8, 0.08, 3.4), accentMat, 0, 1.24, 0);
  for (const corner of [[-2.2, -1.5], [2.2, -1.5], [-2.2, 1.5], [2.2, 1.5]]) {
    add(new THREE.CylinderGeometry(0.09, 0.1, 2.6, 8), woodDark, corner[0], 1.4, corner[1]);
  }
  for (let i = 0; i < 8; i++) {
    add(new THREE.BoxGeometry(0.58, 0.12, 3.6), i % 2 ? accentMat : wood, -2.03 + i * 0.58, 2.72, 0);
  }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 0.08), getSpecialtySignMaterial(shop.type, meta));
  sign.position.set(0, 2.2, -1.32);
  sign.rotation.x = -0.2;
  group.add(sign);

  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), accentGlow);
  marker.position.y = 3.2;
  group.add(marker);
  shop.marker = marker;

  if (shop.type === 'botanica') {
    for (let i = 0; i < 4; i++) {
      add(new THREE.CylinderGeometry(0.14, 0.16, 0.5, 8), accentGlow, -1.6 + i * 1.05, 1.5, 1.15);
      add(new THREE.SphereGeometry(0.16, 8, 6), accentMat, -1.6 + i * 1.05, 1.78, 1.15);
    }
    add(new THREE.BoxGeometry(1.1, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: 0x2e5a3a, roughness: 0.8 }), 1.4, 1.6, 0.9);
  } else if (shop.type === 'ilusionismo') {
    for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.5, 0.12, 0.7), i === 1 ? accentMat : metal, -1.2 + i * 1.2, 1.55, 1.05, 0, i * 0.4, 0);
    add(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), accentGlow, 0.6, 1.9, 1.0, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), metal, -1.5, 1.9, 0.6, Math.PI / 2, 0, 0);
  } else if (shop.type === 'aeronautica') {
    for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.4, 0.9, 4), i % 2 ? accentMat : metal, -1.4 + i * 1.3, 2.1, 1.0, Math.PI, i * 0.5, 0);
    add(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), woodDark, 1.8, 1.8, 0.9);
    for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.42, 0.03, 0.08), accentMat, 1.8, 2.85, 0.9, 0, i * 1.05, 0);
  } else if (shop.type === 'optica') {
    for (let i = 0; i < 3; i++) {
      add(new THREE.TorusGeometry(0.22, 0.07, 8, 16), accentGlow, -1.5 + i * 1.2, 1.7, 1.05, Math.PI / 2, 0, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 6), metal, -1.5 + i * 1.2, 1.45, 1.05);
    }
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 10), i === 1 ? accentMat : metal, 0.9 + i * 0.5, 1.5, 0.9);
  } else if (shop.type === 'tecno') {
    for (let i = 0; i < 3; i++) {
      add(new THREE.BoxGeometry(0.62, 0.5, 0.5), woodDark, -1.4 + i * 1.25, 1.65, 1.0);
      add(new THREE.BoxGeometry(0.5, 0.36, 0.04), accentGlow, -1.4 + i * 1.25, 1.65, 1.27);
    }
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), accentMat, 1.6, 1.65, 0.8);
  } else if (shop.type === 'cafeteria') {
    for (let i = 0; i < 2; i++) {
      add(new THREE.CylinderGeometry(0.5, 0.5, 0.07, 16), wood, -1.2 + i * 2.4, 1.0, 0.9);
      add(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), woodDark, -1.2 + i * 2.4, 0.55, 0.9);
      add(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 10), accentGlow, -1.2 + i * 2.4 + 0.2, 1.12, 0.9);
    }
    add(new THREE.BoxGeometry(3.4, 0.9, 0.5), accentMat, 0, 0.66, 1.45);
  }

  scene.add(group);
  shop.group = group;
  return group;
}

function specialtyShopSpecs() {
  const v1 = terrain.villageByIndex ? terrain.villageByIndex(1) : null;
  const obs = observatoryPos;
  return [
    { type: 'ilusionismo', id: 'shop_ilusionismo', name: SHOP_META.ilusionismo.name, cx: 62, cz: 2, r: 26, rot: Math.PI * 0.5 },
    { type: 'optica', id: 'shop_optica', name: SHOP_META.optica.name, cx: -12, cz: 64, r: 26, rot: Math.PI },
    { type: 'tecno', id: 'shop_tecno', name: SHOP_META.tecno.name, cx: 88, cz: 58, r: 26, rot: Math.PI * 0.5 },
    { type: 'botanica', id: 'shop_botanica', name: SHOP_META.botanica.name, cx: v1 ? v1.x : 300, cz: v1 ? v1.z : -260, r: v1 ? (v1.radius || 55) + 9 : 62, rot: 0 },
    { type: 'aeronautica', id: 'shop_aeronautica', name: SHOP_META.aeronautica.name, cx: obs ? obs.x + 50 : 140, cz: obs ? obs.z + 50 : 140, r: 26, rot: Math.PI }
  ];
}

function cafeteriaSpecs() {
  const v0 = terrain.villageByIndex ? terrain.villageByIndex(0) : null;
  const obs = observatoryPos;
  return [
    { id: 'cafe_city', name: 'Cafetería Luz', cx: 12, cz: 74, r: 24, rot: Math.PI },
    { id: 'cafe_arua', name: 'Cafetería Canelita', cx: v0 ? v0.x : -700, cz: v0 ? v0.z : 0, r: v0 ? (v0.radius || 55) + 9 : 62, rot: 0 },
    { id: 'cafe_obs', name: 'Cafetería del Cielo', cx: obs ? obs.x - 42 : 160, cz: obs ? obs.z + 30 : 120, r: 24, rot: Math.PI }
  ];
}

function registerShopLandmark(shop, meta, type, shopType) {
  state.mapLandmarks = state.mapLandmarks || [];
  state.mapLandmarks.push({ id: shop.id, name: shop.name, x: shop.x, z: shop.z, color: meta.color, type, shopType });
  if (world && world.landmarks) world.landmarks.push({ x: shop.x, z: shop.z, r: 9 });
  if (terrain && Array.isArray(terrain.landmarks)) {
    terrain.landmarks.push({ id: shop.id, name: shop.name, x: shop.x, z: shop.z, r: 10, color: meta.color, main: false, wonder: false, type, shopType });
  }
}

const SHOP_GLYPHS = {
  botanica: 'B',
  ilusionismo: 'I',
  aeronautica: 'A',
  optica: 'O',
  tecno: 'T',
  cafeteria: 'C',
  music: '♪'
};

function spawnSpecialtyShops() {
  if (!scene || !terrain) return;
  for (const shop of specialtyShops) {
    if (shop.group && shop.group.parent) scene.remove(shop.group);
    if (shop.npc) removeNpc(shop.npc);
  }
  specialtyShops = [];
  const specs = specialtyShopSpecs();
  if (world && typeof world.updateFoci === 'function') {
    world.updateFoci([...specs, ...cafeteriaSpecs()].map((spec) => ({ x: spec.cx, z: spec.cz })));
  }
  specs.forEach((spec, index) => {
    const spot = findMusicShopSpot(spec.cx, spec.cz, spec.r);
    const rot = Math.atan2(spec.cx - spot.x, spec.cz - spot.z);
    const shop = { id: spec.id, type: spec.type, name: spec.name, x: spot.x, z: spot.z, y: spot.y, rot, index };
    buildSpecialtyShopStall(shop);
    const meta = SHOP_META[spec.type];
    const localX = -0.9;
    const localZ = 0.05;
    const npcX = spot.x + localX * Math.cos(rot) + localZ * Math.sin(rot);
    const npcZ = spot.z - localX * Math.sin(rot) + localZ * Math.cos(rot);
    const npc = createNpc({ x: npcX, z: npcZ, name: meta.npc, role: meta.role, color: meta.color, isKey: true });
    if (npc.group) npc.group.rotation.y = rot;
    npc.shopId = shop.id;
    shop.npc = npc;
    specialtyShops.push(shop);
    registerShopLandmark(shop, meta, 'shop', spec.type);
  });
}

function spawnCafeterias() {
  if (!scene || !terrain) return;
  for (const cafe of cafeterias) {
    if (cafe.group && cafe.group.parent) scene.remove(cafe.group);
    if (cafe.npc) removeNpc(cafe.npc);
  }
  cafeterias = [];
  const specs = cafeteriaSpecs();
  const meta = SHOP_META.cafeteria;
  if (world && typeof world.updateFoci === 'function') {
    world.updateFoci([...specialtyShopSpecs(), ...specs].map((spec) => ({ x: spec.cx, z: spec.cz })));
  }
  specs.forEach((spec, index) => {
    const spot = findMusicShopSpot(spec.cx, spec.cz, spec.r);
    const rot = Math.atan2(spec.cx - spot.x, spec.cz - spot.z);
    const cafe = { id: spec.id, type: 'cafeteria', name: spec.name, x: spot.x, z: spot.z, y: spot.y, rot, index };
    buildSpecialtyShopStall(cafe);
    const localX = -0.9;
    const localZ = 0.05;
    const npcX = spot.x + localX * Math.cos(rot) + localZ * Math.sin(rot);
    const npcZ = spot.z - localX * Math.sin(rot) + localZ * Math.cos(rot);
    const npc = createNpc({ x: npcX, z: npcZ, name: meta.npc, role: meta.role, color: meta.color, isKey: true });
    if (npc.group) npc.group.rotation.y = rot;
    npc.cafeId = cafe.id;
    cafe.npc = npc;
    cafeterias.push(cafe);
    registerShopLandmark(cafe, meta, 'shop', 'cafeteria');
  });
}

function nearestSpecialtyShop(maxDist = 7) {
  let best = null;
  let bestD = maxDist;
  for (const shop of specialtyShops) {
    const d = Math.hypot(player.x - shop.x, player.z - shop.z);
    if (d < bestD) { best = shop; bestD = d; }
  }
  if (!best) {
    for (const shop of specialtyShops) {
      if (!shop.npc || !shop.npc.group || !shop.npc.group.parent) continue;
      const d = Math.hypot(player.x - shop.npc.x, player.z - shop.npc.z);
      if (d < Math.min(maxDist, 4.4)) { best = shop; break; }
    }
  }
  return best;
}

function nearestCafeteria(maxDist = 7) {
  let best = null;
  let bestD = maxDist;
  for (const cafe of cafeterias) {
    const d = Math.hypot(player.x - cafe.x, player.z - cafe.z);
    if (d < bestD) { best = cafe; bestD = d; }
  }
  if (!best) {
    for (const cafe of cafeterias) {
      if (!cafe.npc || !cafe.npc.group || !cafe.npc.group.parent) continue;
      const d = Math.hypot(player.x - cafe.npc.x, player.z - cafe.npc.z);
      if (d < Math.min(maxDist, 4.4)) { best = cafe; break; }
    }
  }
  return best;
}

function decorateShopItem(item) {
  const decorated = Object.assign({}, item);
  decorated.owned = shopSystem ? shopSystem.isOwned(item.id) : false;
  decorated.researched = shopSystem ? shopSystem.isResearched(item.id) : false;
  decorated.count = shopSystem ? shopSystem.count(item.id) : 0;
  if (item.unlock) {
    const specId = item.unlock.startsWith('spec:') ? item.unlock.slice(5) : item.unlock;
    decorated.locked = !(shopSystem && shopSystem.isUnlocked(specId));
    if (decorated.locked) {
      const spec = getFloraSpecimen(specId);
      decorated.lockText = 'Vende en el boticario una muestra de ' + (spec ? spec.name : specId) + ' para desbloquear esta receta.';
    }
  }
  return decorated;
}

function specialtyCatalog(type) {
  if (!shopSystem) return [];
  return getShopItems(type).map((item) => decorateShopItem(item));
}

function openSpecialtyShop(shop) {
  if (!shop || !shopSystem || !shopUI || state.shopOpen || state.musicShopOpen) return;
  state.shopOpen = true;
  document.exitPointerLock();
  const meta = SHOP_META[shop.type];
  const canSell = shop.type === 'botanica' && typeof getFloraSellList === 'function';
  completeTutorialStep('shop');
  shopUI.open({
    title: meta.name,
    subtitle: meta.sub,
    accent: meta.color,
    shopType: shop.type,
    getDraccoins: () => player.draccoins,
    getItems: () => specialtyCatalog(shop.type),
    getSellItems: canSell ? () => getFloraSellList() : null,
    onResearch: (id) => {
      if (shopSystem.research(id)) {
        const info = SHOP_KNOWLEDGE_PRINCIPLES[shop.type];
        if (info && exoskeleton) exoskeleton.addKnowledge(info.discipline, 10, `Investigación en ${meta.short}: ${id}`, id);
        showClueToast('Investigación', 'Anotaste los detalles científicos de esta pieza.');
      }
    },
    onExperiment: (id) => experimentAtShop(shop.type, id),
    onBuy: (id, qty) => buyShopItem(shop.type, id, qty),
    onUse: (id) => useShopItem(shop.type, id),
    onSell: canSell ? (id, qty) => sellFlora(id, qty) : null,
    onClose: closeShopModal
  });
  const modal = $('shop-modal');
  if (uiNav && modal) uiNav.open(modal, { onBack: closeShopModal, hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR' });
}

function openCafeteria(cafe) {
  if (!cafe || !shopSystem || !shopUI || state.shopOpen || state.musicShopOpen) return;
  state.shopOpen = true;
  document.exitPointerLock();
  const meta = SHOP_META.cafeteria;
  completeTutorialStep('shop');
  shopUI.open({
    title: cafe.name,
    subtitle: meta.sub,
    accent: meta.color,
    shopType: 'cafeteria',
    historyHtml: CAFE_HISTORY_HTML,
    getDraccoins: () => player.draccoins,
    getItems: () => getCafeteriaMenu().map((item) => decorateShopItem(item)),
    onResearch: () => {},
    onBuy: (id, qty) => buyShopItem('cafeteria', id, qty),
    onUse: (id) => useShopItem('cafeteria', id),
    onClose: closeShopModal
  });
  const modal = $('shop-modal');
  if (uiNav && modal) uiNav.open(modal, { onBack: closeShopModal, hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR' });
}

function closeShopModal() {
  if (!state.shopOpen) return;
  state.shopOpen = false;
  if (shopUI) shopUI.close();
  const modal = $('shop-modal');
  if (uiNav && modal) uiNav.close(modal);
  if (state.started && !state.dialogueState && !state.journalOpen && !state.chatOpen && !state.mapOpen
    && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
    requestLock();
  }
}

function buyShopItem(type, id, qty = 1) {
  const item = getShopItem(type, id) || getCafeteriaMenu().find((entry) => entry.id === id);
  if (!item || !shopSystem) return false;
  if (item.unlock) {
    const specId = item.unlock.startsWith('spec:') ? item.unlock.slice(5) : item.unlock;
    if (!shopSystem.isUnlocked(specId)) {
      showClueToast('Receta bloqueada', 'Necesitas la muestra correspondiente.');
      return false;
    }
  }
  if (item.kind === 'consumable') {
    const amount = Math.max(1, Math.round(Number(qty) || 1));
    const total = item.price * amount;
    if (!spendDraccoins(player, total, true, 'compra_' + type)) {
      showClueToast('Sin Draccoins', 'Necesitas ' + total + ' Draccoins.');
      return false;
    }
    shopSystem.addCount(item.id, amount);
    shopSystem.unlock(item.id);
    updateHUD();
    showClueToast('Comprado', item.name + ' x' + amount + ' · ' + total + ' D');
    return true;
  }
  if (shopSystem.isOwned(item.id)) return true;
  if (!spendDraccoins(player, item.price, true, 'compra_' + type)) {
    showClueToast('Sin Draccoins', 'Necesitas ' + item.price + ' Draccoins.');
    return false;
  }
  shopSystem.buy(item.id);
  if (item.id === 'marco_madera') setFrameStyle('wood');
  if (item.id === 'marco_metal') setFrameStyle('metal');
  updateAnomaliesUnlock();
  updateHUD();
  showClueToast('Comprado', item.name + ' ya es tuyo.');
  return true;
}

function useShopItem(type, id) {
  const item = getShopItem(type, id) || getCafeteriaMenu().find((entry) => entry.id === id);
  if (!item || !item.effect || !shopSystem) return false;
  if (shopSystem.count(id) <= 0) return false;
  shopSystem.useCount(id, 1);
  applyShopEffect(item.effect);
  updateHUD();
  return true;
}

function updateAnomaliesUnlock() {
  if (!anomalies || !shopSystem) return;
  const types = [];
  const bookTypes = {
    libro_astrobiologia: 'ovni',
    libro_paradojas: 'temporal',
    libro_civilizaciones: 'signal'
  };
  for (const bookId of Object.keys(bookTypes)) {
    if (shopSystem.isOwned(bookId)) types.push(bookTypes[bookId]);
  }
  const laptop = shopSystem.isOwned('computadora');
  if (!types.length && laptop) types.push('ovni');
  anomalies.setUnlocked({ enabled: types.length > 0, showMap: laptop, types });
}

function handleInstantShopEffect(effect) {
  const mods = effect && effect.mods ? effect.mods : {};
  if (mods.paint) {
    applyVehiclePaint(mods.paint);
    return;
  }
  if (effect && effect.label) showClueToast('Efecto', effect.label);
}

function applyVehiclePaint(finish) {
  const active = vehicles && vehicles.active;
  if (!active || !active.group) {
    showClueToast('Pintura', 'Sube a un vehículo para repintarlo.');
    return;
  }
  const finishes = {
    mate: { primary: '#2f333a', accent: '#1c1f24', roughness: 0.9, metalness: 0.05, emissive: 0x000000, glow: 0 },
    metallic: { primary: '#93a0b0', accent: '#3a3f46', roughness: 0.28, metalness: 0.85, emissive: 0x000000, glow: 0 },
    neon: { primary: '#2bffc6', accent: '#ff2a3c', roughness: 0.4, metalness: 0.2, emissive: 0x18ffb0, glow: 0.55 },
    chameleon: { primary: '#6a5cff', accent: '#2ec4b6', roughness: 0.35, metalness: 0.6, emissive: 0x351bff, glow: 0.25 }
  };
  const f = finishes[finish];
  if (!f) return;
  const ud = active.group.userData;
  if (ud && ud.paintMaterials) {
    const primary = ud.paintMaterials.primary;
    if (primary) {
      primary.color.set(f.primary);
      primary.roughness = f.roughness;
      primary.metalness = f.metalness;
      if (primary.emissive) {
        primary.emissive.setHex(f.emissive);
        primary.emissiveIntensity = f.glow;
      }
      primary.needsUpdate = true;
    }
    const secondary = ud.paintMaterials.secondary;
    if (secondary) {
      secondary.color.set(f.accent);
      secondary.needsUpdate = true;
    }
    if (ud.params) ud.params.color = f.primary;
  }
  showClueToast('Pintura aplicada', 'Acabado ' + finish + '.');
}

function renderBuffBar(list) {
  const bar = $('buff-bar');
  if (!bar) return;
  const items = Array.isArray(list) ? list : (itemEffects ? itemEffects.activeList() : []);
  const chips = items.map((buff) => (
    '<span class="buff-chip">' + buff.label + ' <b class="buff-time">' + buff.remaining + 's</b></span>'
  ));
  if (state.skateActive) {
    chips.unshift('<span class="buff-chip">Patín <b class="buff-time">' + Math.round(state.skateBattery * 100) + '%</b></span>');
  }
  if (!chips.length) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML = chips.join('');
}

function getFloraSellList() {
  return floraSystem ? floraSystem.getSellList() : [];
}

function sellFlora(id, qty) {
  if (!floraSystem) return 0;
  const spec = getFloraSpecimen(id);
  const removed = floraSystem.sell(id, qty);
  if (!removed) return 0;
  const gain = removed * (spec ? spec.price : 0);
  if (gain > 0) {
    awardDraccoins(player, gain);
    showClueToast('Vendido', (spec ? spec.name : id) + ' x' + removed + ' · +' + gain + ' D');
  }
  if (shopSystem) shopSystem.unlock(id);
  updateHUD();
  return removed;
}

function findConsumableMeta(id) {
  for (const type of Object.keys(SHOP_META)) {
    if (type === 'cafeteria') continue;
    const item = getShopItem(type, id);
    if (item) return { name: item.name, category: item.category || 'Consumible', desc: item.desc || '' };
  }
  const cafe = getCafeteriaMenu().find((entry) => entry.id === id);
  if (cafe) return { name: cafe.name, category: 'Café', desc: cafe.desc || '' };
  return { name: id, category: 'Consumible', desc: '' };
}

function listConsumables() {
  if (!shopSystem) return [];
  const out = [];
  for (const id of Object.keys(shopSystem.state.counts)) {
    const count = shopSystem.count(id);
    if (!count) continue;
    const meta = findConsumableMeta(id);
    out.push({ id, name: meta.name, category: meta.category, desc: meta.desc, count });
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

function useConsumableById(id) {
  for (const type of Object.keys(SHOP_META)) {
    if (type === 'cafeteria') continue;
    if (getShopItem(type, id)) {
      useShopItem(type, id);
      return;
    }
  }
  if (getCafeteriaMenu().some((entry) => entry.id === id)) useShopItem('cafeteria', id);
}

function applyShopEffect(effect) {
  if (!effect) return;
  const mods = effect.mods || {};
  if (mods.heal) {
    player.hp = Math.min(player.maxHp, player.hp + mods.heal);
    showClueToast('Curación', '+' + mods.heal + ' de vida');
  }
  if (effect.seconds > 0 && itemEffects) {
    itemEffects.apply({ id: effect.id, label: effect.label, seconds: effect.seconds, mods });
    showClueToast('Efecto activo', effect.label + ' · ' + effect.seconds + ' s');
  } else if (typeof handleInstantShopEffect === 'function') {
    handleInstantShopEffect(effect);
  }
}

function placeParkedCarSafely(car) {
  if (!car || !car.group || !world) return;
  if (world.getGround) car.group.position.y = world.getGround(car.x, car.z, car.group.position.y) + 0.03;
  const safe = resolveWorldCollision(car, world, car.x, car.z, 5);
  if (safe.hit) {
    car.x = safe.x;
    car.z = safe.z;
    car.group.position.x = safe.x;
    car.group.position.z = safe.z;
  }
}

// ---------- ENTIDADES ----------
function flattenMaterials(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    for (const m of mats) {
      if (!m || !m.isMeshStandardMaterial || m.userData.flat) continue;
      m.metalness = 0;
      m.roughness = Math.max(0.92, m.roughness != null ? m.roughness : 0.92);
      m.userData.flat = true;
    }
  });
}

function onChunkLoad(chunk) {
  flattenMaterials(chunk.group);
  if (flatCartoonPack && flatCartoonPack.isEnabled()) flatCartoonPack.applyTo(chunk.group, flatCartoonPack.getMode());
  if (ammoSystem) ammoSystem.registerChunk(chunk);
  if (draccoinSystem) draccoinSystem.registerChunk(chunk);
  if (batterySystem) batterySystem.registerChunk(chunk);
  if (gasCanSystem) gasCanSystem.registerChunk(chunk);
  if (destructibles) destructibles.registerChunk(chunk);
  if (roofLoot) roofLoot.registerChunk(chunk);
  if (houseAuras) houseAuras.registerChunk(chunk);
  const list = [];
  for (let spawnIndex = 0; spawnIndex < chunk.spawns.length; spawnIndex++) {
    const s = chunk.spawns[spawnIndex];
    if (s.type === 'car') {
      const spawnKey = chunk.key + ':' + spawnIndex;
      if (takenCarSpawns.has(spawnKey)) continue;
      try {
        const car = vehicles.spawnParked({ ...s, chunkKey: chunk.key }, terrain.seedText);
        car.spawnKey = spawnKey;
        placeParkedCarSafely(car);
        flattenMaterials(car.group);
        const carGround = terrain.heightAt(car.x, car.z);
        if (car.flight) {
          const parksLow = car.params.bodyStyle === 'avioneta';
          car.y = carGround + (parksLow ? 0.05 : (car.hoverHeight || 0.9));
          car.group.position.y = car.y;
        } else if (car.water) {
          car.y = SEA_LEVEL;
          car.group.position.y = SEA_LEVEL;
        } else {
          car.group.position.y = carGround + 0.03;
        }
        list.push({ type: 'car', ref: car });
      } catch (e) {
        console.warn('[Hikland] vehículo omitido en chunk', s.preset, e);
      }
    } else if (s.type === 'npc') {
      const npc = createNpc({ x: s.x, z: s.z, name: 'Aldeano', role: s.role, color: '#c9a07a' });
      list.push({ type: 'npc', ref: npc });
    } else if (s.type === 'enemy') {
      const enemy = createEnemy(s.x, s.z);
      list.push({ type: 'enemy', ref: enemy });
    } else if (s.type === 'explosive') {
      const exp = createExplosive(s.x, s.z);
      list.push({ type: 'explosive', ref: exp });
    }
  }
  chunk.entities = list;
  if (playerRoads) playerRoads.refreshConnections();
}

function onChunkUnload(chunk) {
  if (ammoSystem) ammoSystem.unregisterChunk(chunk.key);
  if (draccoinSystem) draccoinSystem.unregisterChunk(chunk.key);
  if (batterySystem) batterySystem.unregisterChunk(chunk.key);
  if (gasCanSystem) gasCanSystem.unregisterChunk(chunk.key);
  if (destructibles) destructibles.unregisterChunk(chunk.key);
  if (roofLoot) roofLoot.unregisterChunk(chunk.key);
  if (houseAuras) houseAuras.unregisterChunk(chunk.key);
  for (const ent of chunk.entities || []) {
    if (ent.type === 'car') {
      if (ent.ref !== vehicles.active) vehicles.removeCar(ent.ref);
    } else if (ent.type === 'npc') removeNpc(ent.ref);
    else if (ent.type === 'enemy') removeEnemy(ent.ref);
    else if (ent.type === 'explosive') removeExplosive(ent.ref);
  }
  vehicles.removeCarsForChunk(chunk.key);
  chunk.entities = [];
  if (playerRoads) playerRoads.refreshConnections();
}

function npcFaceCategory(x, z, role) {
  const biome = terrain && terrain.isRegionWorld && terrain.regionAt ? ((terrain.regionAt(x, z) || {}).biome || '') : '';
  const zone = terrain && terrain.zoneAt ? terrain.zoneAt(x, z) : '';
  return faceCategoryForRole(role, biome, zone);
}

function createNpc(opts) {
  const category = opts.faceCategory !== undefined ? opts.faceCategory : npcFaceCategory(opts.x, opts.z, opts.role);
  const seed = [opts.name, opts.role, opts.loreId, opts.storyId, opts.x, opts.z].filter(Boolean).join(':');
  const modelApi = category ? createNpcHumanoid({ category, seed, color: opts.color, role: opts.role, name: opts.name, loreId: opts.loreId, storyId: opts.storyId }) : null;
  let group;
  if (modelApi) {
    group = modelApi.group;
  } else {
    group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: opts.color || '#c9a07a', roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.05, 8), bodyMat);
    body.position.y = 0.65;
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf0c8a0 }));
    head.position.y = 1.45;
    group.add(head);
  }
  if (opts.isKey) {
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16),
      new THREE.MeshStandardMaterial({ color: 0xffd966, emissive: 0x664400, emissiveIntensity: 0.8 })
    );
    marker.position.y = 2.15;
    marker.name = 'marker';
    group.add(marker);
  }
  group.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  const npcY = opts.y !== undefined ? opts.y : terrain.heightAt(opts.x, opts.z);
  group.position.set(opts.x, npcY, opts.z);
  scene.add(group);
  const npc = {
    group,
    x: opts.x,
    z: opts.z,
    name: opts.name || 'Aldeano',
    role: opts.role || 'ambient_village',
    storyId: opts.storyId || null,
    loreId: opts.loreId || null,
    isKey: !!opts.isKey,
    modelApi,
    faceCategory: category,
    marker: group.getObjectByName('marker'),
    hp: 30,
    maxHp: 30,
    alive: true,
    hostile: false,
    attackCd: 0,
    lastCombatAt: 0,
    hitFlashT: 0,
    bodyMat: modelApi && modelApi.parts && modelApi.parts.body ? modelApi.parts.body.material : null
  };
  if (modelApi && modelApi.parts) {
    for (const key of ['body', 'head']) {
      const part = modelApi.parts[key];
      if (part) part.userData = { kind: 'npc', part: key, entity: npc };
    }
  }
  state.npcs.push(npc);
  return npc;
}

function removeNpc(npc) {
  if (!npc) return;
  scene.remove(npc.group);
  npc.group.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
      else c.material.dispose();
    }
  });
  state.npcs = state.npcs.filter(n => n !== npc);
}

function spawnKatti(spot) {
  if (!spot) return null;
  const npc = createNpc({
    x: spot.x,
    y: spot.y,
    z: spot.z,
    name: 'Katti',
    role: 'katti',
    color: '#d76a8a',
    isKey: true,
    faceCategory: 'random'
  });
  if (!npc) return null;
  npc.katti = true;
  npc.baseYaw = Number.isFinite(spot.yaw) ? spot.yaw : 0;
  npc.group.rotation.y = npc.baseYaw;
  decorateKatti(npc);
  return npc;
}

// Capa humana nombrada: Sofía Almaraz, la Luthier del Mar (Casa I).
// NPC recurrente en la plaza central que recuerda tus fotos, tus nahuales, el sol de las 06:55 y te enseña canciones.
function spawnLuthier() {
  if (!terrain) return null;
  const x = 9.5;
  const z = -7.5;
  const y = world && world.getGround ? world.getGround(x, z, 2) : (terrain.heightAt ? terrain.heightAt(x, z) : 0);
  const npc = createNpc({
    x,
    y,
    z,
    name: 'Sofía Almaraz · Luthier del Mar',
    role: 'luthier',
    color: '#c27b48',
    isKey: true,
    faceCategory: 'city'
  });
  if (!npc) return null;
  npc.luthier = true;
  npc.baseYaw = Math.PI * 0.78;
  npc.group.rotation.y = npc.baseYaw;
  // Pequeño violín artesanal junto a Sofía
  const violin = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.56, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x9e5428, roughness: 0.45, metalness: 0.1 })
  );
  violin.position.set(0.32, 1.08, 0.14);
  violin.rotation.z = -0.35;
  npc.group.add(violin);
  return npc;
}

// Fase 2 · Territorio Vivo: 3 NPCs regionales nombrados con memoria y encargos propios
// (Capitán Mateo Ibarra en Ensenarua, Maestra Elena Quiroz en Sierra del Rocío, Don Tomás Beltrán en Cerros Áridos)
function spawnRegionalNpcs() {
  if (!terrain) return [];
  const spawned = [];
  for (const t of TERRITORIES) {
    if (t.id === 'valle_central') continue; // Sofía Almaraz ya cubre Valle Central
    const x = t.npcPos.x;
    const z = t.npcPos.z;
    const y = world && world.getGround ? world.getGround(x, z, 20) : (terrain.heightAt ? terrain.heightAt(x, z) : 0);
    const npc = createNpc({
      x,
      y,
      z,
      name: t.npcName,
      role: t.npcRole,
      color: t.npcColor,
      isKey: true,
      faceCategory: 'city'
    });
    if (!npc) continue;
    npc.territoryId = t.id;
    npc.baseYaw = Math.PI * 0.15;
    npc.group.rotation.y = npc.baseYaw;
    // Farol / emblema artesanal en su puesto para reconocerlos a distancia
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: t.color })
    );
    lantern.position.set(0.36, 1.35, 0.12);
    npc.group.add(lantern);
    spawned.push(npc);
  }
  return spawned;
}

function clearCommunityMonuments() {
  for (const g of communityMonuments.values()) {
    if (scene) scene.remove(g);
    g.traverse((o) => {
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
  }
  communityMonuments.clear();
}

// Huella física permanente en el barrio cuando se completa un Proyecto Cooperativo (Fase 3)
function syncCommunityMonuments() {
  if (!scene || !societyNetwork || !livingTerritory) return;
  for (const proj of NEIGHBORHOOD_PROJECTS) {
    const prog = societyNetwork.state.projectProgress && societyNetwork.state.projectProgress[proj.id];
    const done = !!(prog && prog.completed);
    const existing = communityMonuments.get(proj.id);
    if (!done && existing) {
      scene.remove(existing);
      communityMonuments.delete(proj.id);
      continue;
    }
    if (!done || existing) continue;
    const t = livingTerritory.getTerritory(proj.territoryId);
    if (!t || !t.npcPos) continue;
    const mx = t.npcPos.x + 3.8;
    const mz = t.npcPos.z - 2.6;
    const my = world && world.getGround ? world.getGround(mx, mz, 20) : (terrain && terrain.heightAt ? terrain.heightAt(mx, mz) : 0);
    const g = new THREE.Group();
    g.name = 'community_monument_' + proj.id;
    g.position.set(mx, my, mz);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.55, 8),
      new THREE.MeshLambertMaterial({ color: 0x5c554a })
    );
    base.position.y = 0.28;
    g.add(base);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 3.1, 8),
      new THREE.MeshLambertMaterial({ color: 0x2e3b52 })
    );
    pillar.position.y = 1.95;
    g.add(pillar);

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: t.color || '#ffd166' })
    );
    beacon.position.y = 3.85;
    g.add(beacon);

    const glow = new THREE.PointLight(new THREE.Color(t.color || '#ffd166'), 1.35, 14, 1.6);
    glow.position.y = 3.85;
    g.add(glow);

    scene.add(g);
    communityMonuments.set(proj.id, g);
  }
}

// Fase 5 · Snapshot unificado de Economía, Territorios, Sociedad y Observatorio para el Pulso del Tiempo (06:55 -> 07:00)
function buildWorldPulseSnapshot() {
  const mineroLevel = coreEconomy ? coreEconomy.getProfessionLevel('minero') : 1;
  const herreroLevel = coreEconomy ? coreEconomy.getProfessionLevel('herrero') : 1;
  const mecanicoLevel = coreEconomy ? coreEconomy.getProfessionLevel('mecanico') : 1;
  const unlockedVehs = vehicleWorkshop && vehicleWorkshop.state && Array.isArray(vehicleWorkshop.state.unlocked)
    ? vehicleWorkshop.state.unlocked
    : [];
  const specializedVehicles = ['atv4x4', 'pickup', 'truck', 'avioneta'].filter((id) => unlockedVehs.includes(id)).length;
  let knownTerritories = 0;
  let relicsCount = 0;
  if (livingTerritory) {
    for (const t of TERRITORIES) {
      if (livingTerritory.getRank(t.id).level >= 2) knownTerritories++;
    }
    relicsCount = Array.isArray(livingTerritory.state.relics) ? livingTerritory.state.relics.length : 0;
  }
  let completedProjects = 0;
  let prosperousNeighborhoods = 0;
  if (societyNetwork) {
    for (const p of NEIGHBORHOOD_PROJECTS) {
      const pr = societyNetwork.state.projectProgress && societyNetwork.state.projectProgress[p.id];
      if (pr && pr.completed) completedProjects++;
    }
    for (const t of TERRITORIES) {
      if (societyNetwork.getNeighborhoodStage(t.id).level >= 2) prosperousNeighborhoods++;
    }
  }
  const constellationsCount = observatory && observatory.discoveredCount ? observatory.discoveredCount() : 0;
  return {
    mineroLevel,
    herreroLevel,
    mecanicoLevel,
    specializedVehicles,
    knownTerritories,
    relicsCount,
    completedProjects,
    prosperousNeighborhoods,
    constellationsCount
  };
}

function decorateKatti(npc) {
  const group = npc.group;
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.56, 0.58, 8),
    new THREE.MeshStandardMaterial({ color: 0xc94f86, roughness: 0.82 })
  );
  skirt.position.y = 0.82;
  group.add(skirt);
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 })
  );
  belt.position.y = 1.08;
  group.add(belt);
  const earMat = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.9 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0xff9ad5, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 5), earMat);
    ear.position.set(side * 0.16, 2.09, 0);
    group.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 5), innerMat);
    inner.position.set(side * 0.16, 2.1, 0.045);
    group.add(inner);
  }
  const flowerColors = [0xff9ad5, 0xffd166, 0x8df4ff, 0xffb45e];
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const color = flowerColors[i % flowerColors.length];
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 6, 5),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25 })
    );
    flower.position.set(Math.cos(angle) * 0.22, 2.0, Math.sin(angle) * 0.22);
    group.add(flower);
  }
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createEnemy(x, z) {
  const modelApi = createNpcHumanoid({ category: 'random', seed: 'enemy:' + x + ':' + z, color: '#a02020', role: 'enemy' });
  let group;
  let body;
  let head;
  let bodyMat;
  if (modelApi) {
    group = modelApi.group;
    body = modelApi.parts.body;
    head = modelApi.parts.head;
    bodyMat = body.material;
  } else {
    group = new THREE.Group();
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xa02020, roughness: 0.65 });
    body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.45), bodyMat);
    body.position.y = 0.72;
    head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), new THREE.MeshStandardMaterial({ color: 0xd05050 }));
    head.position.y = 1.48;
    group.add(body);
    group.add(head);
  }
  const alertMark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2),
    new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff0000, emissiveIntensity: 0.9 })
  );
  alertMark.position.y = 2.1;
  alertMark.visible = false;
  group.add(alertMark);
  group.traverse(c => { if (c.isMesh) { c.castShadow = true; } });
  group.position.set(x, terrain.heightAt(x, z), z);
  scene.add(group);

  const enemy = {
    group, body, head, x, z,
    modelApi,
    hp: 40, maxHp: 40, alive: true,
    attackCd: 0,
    hostile: false,
    lastCombatAt: 0,
    bodyMat,
    alertMark
  };
  body.userData = { kind: 'enemy', part: 'body', entity: enemy };
  head.userData = { kind: 'enemy', part: 'head', entity: enemy };
  state.enemies.push(enemy);
  state.enemyHitMeshes.push(body, head);
  return enemy;
}

function createExplosive(x, z) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.5, 1.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xcc4422, emissive: 0x331100, roughness: 0.7 })
  );
  mesh.position.set(x, terrain.heightAt(x, z) + 0.55, z);
  scene.add(mesh);
  const exp = { mesh, x, z, alive: true };
  mesh.userData = { kind: 'explosive', entity: exp };
  state.explosives.push(exp);
  state.explosiveHitMeshes.push(mesh);
  return exp;
}

function removeExplosive(exp) {
  if (!exp || !exp.alive) return;
  exp.alive = false;
  scene.remove(exp.mesh);
  exp.mesh.geometry.dispose();
  exp.mesh.material.dispose();
  state.explosives = state.explosives.filter(e => e !== exp);
  state.explosiveHitMeshes = state.explosiveHitMeshes.filter(m => m !== exp.mesh);
}

function rescueSacredOrb(orb) {
  if (!orb) return;
  player.orbsRescued += 1;
  awardDraccoins(player, ORB_POINTS_SINGLE);
  let extra = false;
  if (player.orbsRescued % ORBS_PER_EXTRA_LIFE === 0) {
    player.extraLives += 1;
    extra = true;
  }
  showFloatingText('+' + ORB_POINTS_SINGLE, new THREE.Vector3(orb.x, terrain.heightAt(orb.x, orb.z) + 1.8, orb.z), '#7dffae');
  showClueToast(extra ? '¡Vida extra!' : 'Orbe verde rescatado', extra ? '3 orbes: +1 vida extra.' : '+' + ORB_POINTS_SINGLE + ' Draccoins · orbes ' + player.orbsRescued);
  updateHUD();
}

function applyExplosionDamage(x, y, z, radius, damage) {
  for (const enemy of [...state.enemies]) {
    if (Math.hypot(enemy.x - x, enemy.z - z) < radius) {
      markEnemyHostile(enemy);
      enemy.hp -= damage;
      if (enemy.hp <= 0) {
        removeEnemy(enemy);
        awardDraccoins(player, 5);
      }
    }
  }
  if (state.mode === 'foot') {
    const d = Math.hypot(player.x - x, player.z - z);
    if (d < radius) damagePlayer(damage * 0.45);
  }
  if (vehicles) {
    for (const car of vehicles.cars) {
      if (car.destroyed) continue;
      const d = Math.hypot(car.x - x, car.z - z);
      if (d < radius) {
        car.speed *= 0.45;
      }
    }
  }
}

function explode(exp) {
  if (!exp || !exp.alive) return;
  const pos = exp.mesh.position.clone();
  removeExplosive(exp);

  const light = new THREE.PointLight(0xffaa44, 4, 34, 2);
  light.position.copy(pos).add(new THREE.Vector3(0, 1, 0));
  scene.add(light);
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffaa44, transparent: true, opacity: 0.85 })
  );
  flash.position.copy(pos);
  scene.add(flash);

  setTimeout(() => {
    scene.remove(light);
    scene.remove(flash);
    flash.geometry.dispose();
    flash.material.dispose();
  }, 260);

  for (const enemy of [...state.enemies]) {
    if (Math.hypot(enemy.x - pos.x, enemy.z - pos.z) < 9) {
      markEnemyHostile(enemy);
      enemy.hp -= 90;
      if (enemy.hp <= 0) {
        removeEnemy(enemy);
        awardDraccoins(player, 5);
      }
    }
  }
  if (Math.hypot(player.x - pos.x, player.z - pos.z) < 7 && state.mode === 'foot') {
    damagePlayer(28);
  }
  showClueToast('Explosion', 'El barril estallo.');
}

function removeEnemy(enemy) {
  if (!enemy || !enemy.alive) return;
  enemy.alive = false;
  scene.remove(enemy.group);
  enemy.group.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
      else c.material.dispose();
    }
  });
  state.enemies = state.enemies.filter(e => e !== enemy);
  state.enemyHitMeshes = state.enemyHitMeshes.filter(m => m !== enemy.body && m !== enemy.head);
}

function spawnKeyNpcs() {
  if (!dialogue || !dialogue.story) return;
  for (const node of dialogue.story.nodes) {
    const p = node.placement;
    if (!p) continue;
    let x = 0, z = 0;
    if (p.zone === 'city') {
      x = p.x; z = p.z;
    } else if (p.zone === 'village') {
      const v = terrain.villageByIndex(p.index || 0);
      x = v.x + (p.x || 0); z = v.z + (p.z || 0);
    } else if (p.zone === 'cave') {
      const c = terrain.caveByIndex(p.index || 0);
      x = c.x + (p.x || 0) + c.dirX * 6;
      z = c.z + (p.z || 0) + c.dirZ * 6;
    }
    const npc = createNpc({
      x, z,
      name: node.name,
      role: node.role,
      color: node.color,
      storyId: node.id,
      isKey: true
    });
    if (world && world.landmarks) world.landmarks.push({ x: npc.x, z: npc.z, r: 8 });
  }
}

// ---------- LORE · AÑO 3000 ----------
async function setupLore() {
  if (crowd) { crowd.dispose(); crowd = null; }
  for (const e of loreNpcEntries) removeNpc(e);
  loreNpcEntries = [];
  if (loreArtifacts) { loreArtifacts.dispose(); loreArtifacts = null; }
  lore = new LoreMissions({
    onChange: () => {
      updateLoreTracker();
      refreshLoreNpcMarkers();
    }
  });
  try {
    await lore.load();
  } catch (e) {
    console.warn('[lore] no disponible', e);
    lore = null;
    return;
  }
  spawnLoreNpcs();
  crowd = new AmbientCrowd(scene, world, terrain, { count: 12, center: { x: player.x, z: player.z } });
  loreArtifacts = new LoreArtifactSystem(scene, world, terrain, lore);
  updateLoreTracker();
  refreshLoreNpcMarkers();
  updateMissionArrow(true);
}

function spawnLoreNpcs() {
  if (!lore || !lore.lore) return;
  for (const def of lore.lore.npcs || []) {
    const place = lore.place(def.placeId);
    if (!place) continue;
    let x;
    let z;
    if (place.zone === 'village') {
      const v = terrain.villageByIndex(place.index || 0);
      x = v.x + (place.ox || 0) + (def.ox || 0);
      z = v.z + (place.oz || 0) + (def.oz || 0);
    } else {
      x = (place.x || 0) + (def.ox || 0);
      z = (place.z || 0) + (def.oz || 0);
    }
    const y = terrain.heightAt(x, z) + (def.yOffset || 0);
    const npc = createNpc({
      x, z, y,
      name: def.name,
      color: def.color,
      role: def.role,
      loreId: def.id,
      isKey: true
    });
    npc.loreDef = def;
    loreNpcEntries.push(npc);
    if (world && world.landmarks) world.landmarks.push({ x, z, r: 7 });
  }
}

function missionForNpc(id) {
  if (!lore) return null;
  for (const m of lore.missions()) {
    if (m.giver !== id && m.completeAtNpc !== id) continue;
    const st = lore.status(m.id);
    if (st === 'disponible' || st === 'en_progreso') return m;
  }
  return null;
}

function refreshLoreNpcMarkers() {
  for (const npc of loreNpcEntries) {
    if (npc.marker) npc.marker.visible = !!missionForNpc(npc.loreId);
  }
}

function startLoreDialogue(npc) {
  const res = lore.talk(npc.loreId);
  state.dialogueState = {
    turns: res.lines.slice(),
    index: 0,
    node: null,
    npc,
    locked: true,
    choices: [],
    loreResult: res
  };
  state.dialogueTarget = npc;
  state.mode = 'talk';
  state.aiming = false;
  state.mouseAiming = false;
  beginTalkCinema(npc);
  $('crosshair').classList.add('hidden');
  $('dialogue').classList.add('show');
  document.exitPointerLock();
  renderDialogueTurn();
}

function updateLoreTracker() {
  const box = $('lore-tracker');
  if (!box) return;
  const m = lore ? lore.currentMission() : null;
  if (!m) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const act = box.querySelector('.lt-act');
  const title = box.querySelector('.lt-title');
  const obj = box.querySelector('.lt-obj');
  const st = box.querySelector('.lt-state');
  const books = box.querySelector('.lt-books');
  if (act) act.textContent = m.act === 'lado' ? 'MISIÓN SECUNDARIA' : 'ACTO ' + m.act;
  if (title) title.textContent = m.title;
  if (obj) obj.textContent = m.objective || '';
  if (st) st.textContent = lore.status(m.id) === 'en_progreso' ? 'EN PROGRESO' : 'DISPONIBLE';
  if (books) books.textContent = 'CÓDICE ' + lore.unlockedCount() + '/' + lore.totalBooks();
}

let codexBookId = null;
const CODEX_COLLECTIONS = { epistolas: 'Epístolas', cartas: 'Cartas', muelle: 'Muelle', eterno: 'Libro Eterno' };

function openCodex() {
  if (!lore) { showClueToast('Códice', 'El lore aún no está disponible.'); return; }
  if (state.codexOpen) return;
  state.codexOpen = true;
  document.exitPointerLock();
  $('codex').classList.remove('hidden');
  renderCodex();
  if (uiNav) {
    uiNav.open($('codex'), { onBack: closeCodex, hint: '<b>A</b> LEER · <b>B</b> CERRAR' });
  }
}

function closeCodex() {
  state.codexOpen = false;
  $('codex').classList.add('hidden');
  if (uiNav) uiNav.close($('codex'));
  if (state.started && !state.dialogueState && !$('pause').classList.contains('show') && !state.mapOpen && !state.journalOpen && !state.chatOpen) requestLock();
}

function renderCodex() {
  if (!lore) return;
  const list = $('codex-list');
  list.innerHTML = '';
  const books = lore.booksList();
  const groups = {};
  for (const b of books) (groups[b.collection] = groups[b.collection] || []).push(b);
  for (const key of Object.keys(CODEX_COLLECTIONS)) {
    const items = groups[key];
    if (!items || !items.length) continue;
    const head = document.createElement('div');
    head.className = 'codex-collection';
    head.textContent = CODEX_COLLECTIONS[key];
    list.appendChild(head);
    for (const b of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'codex-book ' + (b.state === 'locked' ? 'locked' : b.state === 'sealed' ? 'sealed' : '') + (codexBookId === b.id ? ' active' : '');
      btn.innerHTML = '<span>' + (b.title || b.id) + '</span><small>' +
        (b.state === 'unlocked' ? 'Desbloqueado' : b.state === 'sealed' ? 'Sellado' : 'Bloqueado') + '</small>';
      btn.addEventListener('click', () => { codexBookId = b.id; renderCodex(); renderCodexBook(); });
      list.appendChild(btn);
    }
  }
  if (!codexBookId) {
    const first = books.find(b => b.state === 'unlocked') || books[0];
    codexBookId = first ? first.id : null;
  }
  renderCodexBook();
}

function renderCodexBook() {
  const reader = $('codex-reader');
  if (!reader) return;
  const b = codexBookId ? lore.book(codexBookId) : null;
  if (!b) {
    reader.innerHTML = '<p class="cx-locked">Aún no hay tomos en el Códice.</p>';
    return;
  }
  if (b.state === 'sealed') {
    reader.innerHTML = '<h3>' + escapeHtml(b.title) + '</h3><p class="cx-locked">Archivo del Oráculo. Su sello aún no puede revelarse en el Año 3000.</p>';
    return;
  }
  if (b.state === 'locked') {
    reader.innerHTML = '<h3>' + escapeHtml(b.title) + '</h3><p class="cx-locked">Tomo aún no desbloqueado. Completa las misiones cronológicas para recuperarlo.</p>';
    return;
  }
  const paras = (b.paragraphs || []).map(p => '<p>' + escapeHtml(p) + '</p>').join('');
  reader.innerHTML = '<h3>' + escapeHtml(b.title) + '</h3><div class="cx-meta">' +
    escapeHtml(b.author || '') + (b.subtitle ? ' · ' + escapeHtml(b.subtitle) : '') + '</div>' + paras;
  reader.scrollTop = 0;
}

// ---------- ARTEFACTO · GRABADORA Y FLECHA GUIA ----------
function playArtifact(item) {
  if (!item || !lore) return;
  const played = loreArtifacts.isPlayed(item.id);
  const lines = played ? item.def.replayLines : item.def.lines;
  state.dialogueState = {
    turns: (Array.isArray(lines) ? lines : ['...']).slice(),
    index: 0,
    node: null,
    npc: { name: item.def.name },
    locked: true,
    choices: [],
    loreResult: { mode: 'artifact', artifact: item, firstTime: !played }
  };
  loreArtifacts.setPlaying(item.id, true);
  state.dialogueTarget = null;
  state.mode = 'talk';
  state.aiming = false;
  state.mouseAiming = false;
  $('crosshair').classList.add('hidden');
  $('dialogue').classList.add('show');
  document.exitPointerLock();
  renderDialogueTurn();
}

function missionTarget() {
  if (!lore) return null;
  const m = lore.currentMission();
  if (!m) return null;
  if (m.id === 'm01' && loreArtifacts && !loreArtifacts.isPlayed('grabadora')) {
    const art = loreArtifacts.get('grabadora');
    if (art) return { x: art.x, z: art.z, label: 'Grabadora' };
  }
  const st = lore.status(m.id);
  const targetId = (st === 'en_progreso' && m.completeAtNpc) ? m.completeAtNpc : m.giver;
  const npc = loreNpcEntries.find(n => n.loreId === targetId);
  if (npc) return { x: npc.x, z: npc.z, label: npc.name };
  return null;
}

function updateMissionArrow() {
  const el = $('mission-arrow');
  if (!el) return;
  if (!missionArrowOn || !state.started || !lore || state.mode === 'talk' || state.codexOpen ||
      state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen ||
      $('pause').classList.contains('show') || $('inventory-modal').classList.contains('show')) {
    el.classList.add('hidden');
    return;
  }
  const target = missionTarget();
  if (!target) {
    el.classList.add('hidden');
    return;
  }
  const dx = target.x - player.x;
  const dz = target.z - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 6) {
    el.classList.add('hidden');
    return;
  }
  const rel = Math.atan2(dx, dz) - cam.yaw;
  el.classList.remove('hidden');
  const rot = el.querySelector('.ma-rot');
  if (rot) rot.style.transform = 'rotate(' + (rel * 180 / Math.PI).toFixed(1) + 'deg)';
  const lbl = $('mission-arrow-dist');
  if (lbl) lbl.textContent = target.label + ' · ' + Math.round(dist) + ' m';
}

function setMissionArrow(on) {
  missionArrowOn = !!on;
  try { localStorage.setItem('hikland_mission_arrow', missionArrowOn ? '1' : '0'); } catch (e) { /* noop */ }
  const btn = $('pause-arrow');
  if (btn) btn.textContent = 'Flecha de misión: ' + (missionArrowOn ? 'ON' : 'OFF');
  updateMissionArrow();
}

// ---------- INPUT ----------
function requestLock() {
  if (state.tutorialOpen || state.touchControlsActive) return;
  try { renderer.domElement.requestPointerLock(); } catch (e) { /* sin pointer lock */ }
}

function openControlsMenu() {
  if (!gamepad) gamepad = createGamepadManager();
  state.controlsOpen = true;
  document.exitPointerLock();
  $('controls-modal').classList.remove('hidden');
  openControlsPanel({
    gamepad,
    getQuality: () => state.quality,
    onQuality: (q) => applyQuality(q),
    onClose: () => {}
  });
  if (uiNav) uiNav.open($('controls-modal'), { onBack: closeControlsMenu, hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR' });
}

function closeControlsMenu() {
  closeControlsPanel();
  state.controlsOpen = false;
  $('controls-modal').classList.add('hidden');
  if (uiNav) uiNav.close($('controls-modal'));
  if (state.started && !$('pause').classList.contains('show') && !state.mapOpen && !state.dialogueState && !state.journalOpen && !state.chatOpen) {
    requestLock();
  }
}

function openWorkshop() {
  const id = localStorage.getItem('hikland_active_vehicle');
  window.open('../taller/index.html' + (id ? '?vehicle=' + encodeURIComponent(id) : ''), '_blank');
}

function openMultiplayer() {
  window.open('./multiplayer.html', '_blank');
}

function setupMobileHud() {
  const hud = $('hud');
  const moneyCard = $('money-card');
  const topRight = $('top-right-stack');
  const lore = $('lore-tracker');
  const loreToggle = $('lore-toggle');
  let loreUserSet = false;

  const applyLayout = () => {
    if (!moneyCard) return;
    if (topRight && moneyCard.parentElement !== topRight) topRight.appendChild(moneyCard);
    moneyCard.classList.toggle('hud-money', COMPACT_HUD_MQ.matches);
    if (lore && COMPACT_HUD_MQ.matches && !loreUserSet) lore.classList.add('is-collapsed');
    if (lore && !COMPACT_HUD_MQ.matches) lore.classList.remove('is-collapsed');
    if (loreToggle && lore) {
      const collapsed = lore.classList.contains('is-collapsed');
      loreToggle.setAttribute('aria-expanded', String(!collapsed));
      loreToggle.title = collapsed ? 'Expandir misión' : 'Colapsar misión';
    }
  };

  applyLayout();
  if (COMPACT_HUD_MQ.addEventListener) COMPACT_HUD_MQ.addEventListener('change', applyLayout);

  if (loreToggle && lore) {
    loreToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      loreUserSet = true;
      const collapsed = lore.classList.toggle('is-collapsed');
      loreToggle.setAttribute('aria-expanded', String(!collapsed));
      loreToggle.title = collapsed ? 'Expandir misión' : 'Colapsar misión';
    });
  }
}

function updateTouchControls() {
  if (!touchControls) return;
  const hide = !state.touchControlsActive || !state.started || !!state.dialogueState
    || state.realEstateOpen || state.collectionsOpen || (livingCommerce && livingCommerce.opened) || (vehicleWorkshop && vehicleWorkshop.opened) || (circularEconomy && circularEconomy.opened) || (clothingShops && clothingShops.opened) || (soulSystem && soulSystem.opened) || (coreEconomy && coreEconomy.opened) || state.musicShopOpen || state.shopOpen || state.mapOpen
    || state.inventoryOpen || state.codexOpen || state.galleryOpen
    || state.controlsOpen || $('pause').classList.contains('show');
  touchControls.setVisible(!hide);
  if (!hide) touchControls.update({
    nearNpc: !!findNearestNpc(3.6),
    driving: state.mode === 'drive',
    aiming: !!(state.touchAiming || state.aiming),
    canGrapple: state.mode === 'foot' && hasGrapple()
  });
}

function bindEvents() {
  $('start-btn').addEventListener('click', () => { requestLock(); startGame(); });
  $('menu-controls').addEventListener('click', openControlsMenu);
  $('pause-controls').addEventListener('click', openControlsMenu);
  const hudMenuBtn = $('hud-menu-btn');
  if (hudMenuBtn) hudMenuBtn.addEventListener('click', () => {
    if ($('pause').classList.contains('show')) hidePause(); else showPause();
  });
  const hudEconPill = $('hud-econ-pill');
  if (hudEconPill) hudEconPill.addEventListener('click', (e) => {
    e.stopPropagation();
    if (coreEconomy) {
      document.exitPointerLock();
      coreEconomy.openModal('minero');
    }
  });
  const openPillarsTab = (tab) => {
    if (!hiklandPillars) return;
    hidePause();
    document.exitPointerLock();
    hiklandPillars.openModal(tab, {
      openMap: () => toggleMap(true),
      spawnVehicleAt: (presetId, x, z, ry, yOverride) => {
        if (!vehicles || !vehicles.getPreset) return;
        const pr = vehicles.getPreset(presetId);
        if (!pr) return;
        const gy = Number.isFinite(yOverride) ? yOverride : (world.getGround ? world.getGround(x, z, 20) : terrain.heightAt(x, z));
        const car = vehicles.spawnCustom({ name: pr.name, params: { ...pr, presetId: pr.id } }, x, z, ry, 'circuit', gy);
        if (car) {
          car.ownedByPlayer = true;
          car.fuel = car.capacity;
          enterVehicle(car);
        }
      }
    });
  };
  for (const [id, tab] of [
    ['pause-pillars-explore', 'explorar'],
    ['pause-pillars-challenges', 'desafios'],
    ['pause-pillars-compete', 'competir'],
    ['pause-pillars-hike', 'excursiones']
  ]) {
    const b = $(id);
    if (b) b.addEventListener('click', () => openPillarsTab(tab));
  }
  const pauseMapBtn = $('pause-map');
  if (pauseMapBtn) pauseMapBtn.addEventListener('click', () => { hidePause(); toggleMap(true); });
  const pauseWardrobeBtn = $('pause-wardrobe');
  if (pauseWardrobeBtn) {
    pauseWardrobeBtn.addEventListener('click', () => {
      hidePause();
      document.exitPointerLock();
      if (!wardrobeEditor) {
        wardrobeEditor = new WardrobeEditorModal({
          onApply: async (saved) => {
            await createPlayerCharacter({ id: 'custom', name: 'Viajero', file: null }, null, saved);
            showClueToast('Vestidor aplicado', 'Tu nuevo estilo y complexión ya están activos en el mundo 3D.');
          }
        });
      }
      wardrobeEditor.open();
    });
  }
  $('menu-graphics').addEventListener('click', openGraphicsMenu);
  $('pause-graphics').addEventListener('click', openGraphicsMenu);
  const pauseAudioBtn = $('pause-audio');
  if (pauseAudioBtn) pauseAudioBtn.addEventListener('click', openAudioMenu);
  $('menu-multiplayer').addEventListener('click', openMultiplayer);
  $('pause-multiplayer').addEventListener('click', openMultiplayer);
  $('menu-taller').addEventListener('click', openWorkshop);
  $('pause-taller').addEventListener('click', openWorkshop);
  const codexBtn = $('pause-codex');
  if (codexBtn) codexBtn.addEventListener('click', openCodex);
  const pauseParallelBtn = $('pause-parallel-log');
  if (pauseParallelBtn) pauseParallelBtn.addEventListener('click', () => { hidePause(); toggleJournal(true); });
  const exoHudOpen = $('exo-hud-open');
  if (exoHudOpen) exoHudOpen.addEventListener('click', (e) => { e.stopPropagation(); toggleJournal(true); });
  const exoBtnSonic = $('exo-btn-sonic');
  if (exoBtnSonic) exoBtnSonic.addEventListener('click', (e) => { e.stopPropagation(); useExoSonicPulse(); });
  const exoBtnSpectral = $('exo-btn-spectral');
  if (exoBtnSpectral) exoBtnSpectral.addEventListener('click', (e) => { e.stopPropagation(); toggleExoSpectral(); });
  const exoBtnBio = $('exo-btn-bio');
  if (exoBtnBio) exoBtnBio.addEventListener('click', (e) => { e.stopPropagation(); useExoBioPurify(); });
  const exoBtnJet = $('exo-btn-jet');
  if (exoBtnJet) exoBtnJet.addEventListener('click', (e) => { e.stopPropagation(); useExoJetBoost(); });
  const exoBtnScan = $('exo-btn-scan');
  if (exoBtnScan) exoBtnScan.addEventListener('click', (e) => { e.stopPropagation(); scanNearbyFlora(); });
  const exoBtnLocate = $('exo-btn-locate');
  if (exoBtnLocate) exoBtnLocate.addEventListener('click', (e) => { e.stopPropagation(); locateExoskeletonShrine(); });
  const codexClose = $('codex-close');
  if (codexClose) codexClose.addEventListener('click', closeCodex);
  const collectionsBtn = $('pause-collections');
  if (collectionsBtn) collectionsBtn.addEventListener('click', () => openCollections('houses'));
  const workshopBtn = $('pause-workshop');
  if (workshopBtn) workshopBtn.addEventListener('click', () => {
    hidePause();
    if (vehicleWorkshop) {
      document.exitPointerLock();
      vehicleWorkshop.openModal();
    }
  });
  const commerceBtn = $('pause-commerce');
  if (commerceBtn) commerceBtn.addEventListener('click', () => {
    hidePause();
    if (livingCommerce) {
      document.exitPointerLock();
      livingCommerce.openCityCommerceModal();
    }
  });
  const coreEconBtn = $('pause-core-econ');
  if (coreEconBtn) coreEconBtn.addEventListener('click', () => {
    hidePause();
    if (coreEconomy) {
      document.exitPointerLock();
      coreEconomy.openModal('herrero');
    }
  });
  const circularBtn = $('pause-circular');
  if (circularBtn) circularBtn.addEventListener('click', () => {
    hidePause();
    if (circularEconomy) {
      document.exitPointerLock();
      circularEconomy.openModal('contracts');
    }
  });
  const soulBtn = $('pause-soul');
  if (soulBtn) soulBtn.addEventListener('click', () => {
    hidePause();
    if (soulSystem) {
      document.exitPointerLock();
      soulSystem.openModal('miztli');
    }
  });
  const directorBtn = $('pause-director');
  if (directorBtn) directorBtn.addEventListener('click', () => {
    hidePause();
    if (goldenDirector) {
      document.exitPointerLock();
      goldenDirector.togglePanel(true);
    }
  });
  const mineralsBtn = $('pause-minerals');
  if (mineralsBtn) mineralsBtn.addEventListener('click', () => openCollections('minerals'));
  const discoveriesBtn = $('pause-discoveries');
  if (discoveriesBtn) discoveriesBtn.addEventListener('click', () => { hidePause(); openDiscoveries(); });
  const reCloseBtn = $('re-close-btn');
  if (reCloseBtn) reCloseBtn.addEventListener('click', closeRealEstateModal);
  const colCloseBtn = $('col-close-btn');
  if (colCloseBtn) colCloseBtn.addEventListener('click', closeCollections);
  const reModal = $('realestate-modal');
  if (reModal) reModal.addEventListener('click', (e) => { if (e.target.id === 'realestate-modal') closeRealEstateModal(); });
  const colModal = $('collections-modal');
  if (colModal) {
    colModal.addEventListener('click', (e) => { if (e.target.id === 'collections-modal') closeCollections(); });
    colModal.querySelectorAll('[data-col-tab]').forEach((btn) => {
      btn.addEventListener('click', () => renderCollections(btn.dataset.colTab));
    });
  }
  const pauseTutorialBtn = $('pause-tutorial');
  if (pauseTutorialBtn) pauseTutorialBtn.addEventListener('click', () => { hidePause(); openTutorial(); });
  const tutorialSkip = $('tutorial-skip');
  if (tutorialSkip) tutorialSkip.addEventListener('click', skipTutorial);
  const tutorialClose = $('tutorial-close');
  if (tutorialClose) tutorialClose.addEventListener('click', closeTutorial);
  const tutorialNextBtn = $('tutorial-next');
  if (tutorialNextBtn) tutorialNextBtn.addEventListener('click', tutorialNext);
  const tutorialResume = $('tutorial-resume');
  if (tutorialResume) tutorialResume.addEventListener('click', closeTutorial);
  const tutorialChip = $('tutorial-chip');
  if (tutorialChip) tutorialChip.addEventListener('click', openTutorial);
  const equipWidget = $('equipped-widget');
  if (equipWidget) equipWidget.addEventListener('click', () => {
    if (equipWidget.dataset.mode === 'flashlight') toggleFlashlight();
  });
  const arrowBtn = $('pause-arrow');
  if (arrowBtn) {
    arrowBtn.textContent = 'Flecha de misión: ' + (missionArrowOn ? 'ON' : 'OFF');
    arrowBtn.addEventListener('click', () => setMissionArrow(!missionArrowOn));
  }
  $('controls-close').addEventListener('click', closeControlsMenu);
  $('back-btn').addEventListener('click', () => { location.href = '../launcher.html'; });
  $('resume-btn').addEventListener('click', () => { requestLock(); hidePause(); });
  const restartBtn = $('pause-restart');
  if (restartBtn) restartBtn.addEventListener('click', () => {
    if (!window.confirm('¿Reiniciar la partida? Se conservarán semilla y ajustes.')) return;
    clearAutoSave();
    const u = new URL(location.href);
    u.searchParams.delete('continue');
    u.searchParams.delete('loadsave');
    u.searchParams.set('autostart', '1');
    location.href = u.toString();
  });
  const nahualBtn = $('nahual-hud');
  if (nahualBtn) nahualBtn.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleNahualFromHud();
  });
  const saveBtn = $('pause-save');
  if (saveBtn) saveBtn.addEventListener('click', () => saveGameToFile());
  const loadBtn = $('pause-load');
  if (loadBtn) loadBtn.addEventListener('click', () => requestLoadSave());
  const menuLoadBtn = $('menu-load');
  if (menuLoadBtn) menuLoadBtn.addEventListener('click', () => requestLoadSave());
  const saveInput = $('save-load-input');
  if (saveInput) saveInput.addEventListener('change', () => {
    const file = saveInput.files && saveInput.files[0];
    if (file) handleSaveFileSelection(file);
  });
  $('pause-back').addEventListener('click', () => { location.href = '../launcher.html'; });
  $('close-journal').addEventListener('click', () => toggleJournal(false));

  const createAvBtn = $('create-avatar');
  if (createAvBtn) createAvBtn.addEventListener('click', openAvatarModal);
  const dlTplBtn = $('download-skin-template');
  if (dlTplBtn) dlTplBtn.addEventListener('click', downloadSkinTemplate);
  const avTplBtn = $('avatar-template');
  if (avTplBtn) avTplBtn.addEventListener('click', downloadSkinTemplate);
  const avCancelBtn = $('avatar-cancel');
  if (avCancelBtn) avCancelBtn.addEventListener('click', closeAvatarModal);
  const avSaveBtn = $('avatar-save');
  if (avSaveBtn) avSaveBtn.addEventListener('click', saveAvatarFromModal);
  $('avatar-file').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => { $('avatar-preview').src = ev.target.result; };
    reader.readAsDataURL(f);
  });
  $('avatar-modal').addEventListener('click', e => {
    if (e.target.id === 'avatar-modal') closeAvatarModal();
  });
  $('character').addEventListener('change', () => {
    if (state.activeAvatar) {
      state.activeAvatar = null;
      setActiveAvatarId('');
      renderAvatarGallery();
    }
  });
  $('quest-next').addEventListener('click', advanceQuest);
  $('quest-restart').addEventListener('click', restartQuest);
  $('quest-to-studio').addEventListener('click', () => { location.href = '../launcher.html'; });
  $('minimap-wrap').addEventListener('click', () => toggleMap(true));
  $('minimap-wrap').addEventListener('contextmenu', e => {
    e.preventDefault();
    const p = minimapPointFromEvent(e);
    if (p) {
      setWaypoint(p.x, p.z, 'Punto marcado');
      showClueToast('Marcador', 'Destino marcado. Abre M para iniciar el piloto.');
    }
  });
  $('map-close').addEventListener('click', () => toggleMap(false));
  // Toggle colapsable del bottom sheet Tiendas / Destinos
  const dockToggle = $('map-dock-toggle');
  const mapDockEl = $('map-dock');
  if (dockToggle && mapDockEl) {
    dockToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const col = mapDockEl.classList.toggle('collapsed');
      dockToggle.textContent = col ? '▴' : '▾';
    });
  }
  // Buscador flotante estilo Google Maps (filtra POIs, tiendas y calles)
  const searchInput = $('map-search-input');
  const searchClear = $('map-search-clear');
  const searchResults = $('map-search-results');
  if (searchInput && searchResults) {
    const buildSearchIndex = () => {
      const items = [];
      const seen = new Set();
      for (const lm of currentMapMarks()) {
        const key = 'poi:' + lm.name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({
          name: lm.name,
          sub: lm.type === 'music' ? 'Lutería / Música' : (lm.type === 'shop' ? 'Tienda' : (lm.wonder ? 'Maravilla' : 'Lugar / POI')),
          color: lm.color || '#1a73e8',
          x: lm.x, z: lm.z, zoom: 2.6
        });
      }
      if (terrain && Array.isArray(terrain.roads)) {
        let ewI = 0, nsI = 0;
        for (const r of terrain.roads) {
          if (!r || !r.points || r.points.length < 2) continue;
          const mid = r.points[Math.floor(r.points.length / 2)];
          const p0 = r.points[0], p1 = r.points[r.points.length - 1];
          const isEW = Math.abs(p1[0] - p0[0]) >= Math.abs(p1[1] - p0[1]);
          const nm = isEW ? getStreetName('ew', ewI++) : getStreetName('ns', nsI++);
          const key = 'st:' + nm.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          items.push({ name: nm, sub: 'Avenida / Calle', color: '#5f6368', x: mid[0], z: mid[1], zoom: 2.8 });
        }
      }
      return items;
    };
    const renderResults = () => {
      const q = (searchInput.value || '').trim().toLowerCase();
      if (searchClear) searchClear.classList.toggle('show', q.length > 0);
      if (!q) { searchResults.classList.remove('show'); searchResults.innerHTML = ''; return; }
      const matches = buildSearchIndex().filter((it) => it.name.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q)).slice(0, 8);
      if (!matches.length) {
        searchResults.innerHTML = '<div class="map-sr-item"><span><small>Sin resultados para "' + q.replace(/[<>&]/g, '') + '"</small></span></div>';
        searchResults.classList.add('show');
        return;
      }
      searchResults.innerHTML = '';
      for (const it of matches) {
        const row = document.createElement('div');
        row.className = 'map-sr-item';
        const d = Math.round(Math.hypot(it.x - player.x, it.z - player.z));
        row.innerHTML = `<i class="map-sr-dot" style="background:${it.color}"></i><span><b>${it.name}</b><small>${it.sub} · ${d} m</small></span>`;
        row.addEventListener('click', (ev) => {
          ev.stopPropagation();
          searchInput.value = it.name;
          searchResults.classList.remove('show');
          state.mapZoom = Math.max(state.mapZoom || 1, it.zoom);
          state.mapCenterX = it.x;
          state.mapCenterZ = it.z;
          clampMapView();
          state.selectedMapPlace = { name: it.name, kind: it.sub, street: it.name, x: Math.round(it.x), z: Math.round(it.z) };
          selectMapDestination({ x: it.x, z: it.z, name: it.name });
          drawFullMap();
        });
        searchResults.appendChild(row);
      }
      searchResults.classList.add('show');
    };
    searchInput.addEventListener('input', renderResults);
    searchInput.addEventListener('focus', () => { if (searchInput.value.trim()) renderResults(); });
    searchInput.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { searchResults.classList.remove('show'); searchInput.blur(); } });
    if (searchClear) {
      searchClear.addEventListener('click', (e) => {
        e.stopPropagation();
        searchInput.value = '';
        searchClear.classList.remove('show');
        searchResults.classList.remove('show');
        searchResults.innerHTML = '';
      });
    }
  }
  $('map-zoom-in').addEventListener('click', () => adjustMapZoom(0.5));
  $('map-zoom-out').addEventListener('click', () => adjustMapZoom(-0.5));
  $('map-zoom-reset').addEventListener('click', () => { resetMapView(); drawFullMap(); });
  const mapZoom100 = $('map-zoom-label');
  if (mapZoom100 && mapZoom100.tagName === 'BUTTON') {
    mapZoom100.addEventListener('click', () => {
      cancelMapFocus();
      state.mapZoom = 1;
      clampMapView();
      updateMapZoomLabel();
      drawFullMap();
    });
  }
  const mapLegendBtn = $('map-legend-btn');
  const mapLegend = $('map-legend');
  if (mapLegendBtn && mapLegend) {
    mapLegendBtn.addEventListener('click', () => {
      const collapsed = mapLegend.classList.toggle('collapsed');
      mapLegendBtn.setAttribute('aria-expanded', String(!collapsed));
    });
  }
  document.querySelectorAll('[data-map-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mapTab = btn.dataset.mapTab === 'destinations' ? 'destinations' : 'shops';
      renderMapDock();
    });
  });
  $('map-overlay').addEventListener('click', e => {
    if (e.target.id === 'map-overlay') toggleMap(false);
  });
  document.querySelectorAll('[data-map-layer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = btn.dataset.mapLayer || 'streets';
      if (state.mapLayer === layer) return;
      state.mapLayer = layer;
      document.querySelectorAll('[data-map-layer]').forEach((b) => {
        b.classList.toggle('ghost', b.dataset.mapLayer !== layer);
      });
      state.mapStaticCanvas = null;
      buildMapStatic();
      drawFullMap();
    });
  });
  const fullMapCanvas = $('full-map');
  let mapDrag = null;
  fullMapCanvas.addEventListener('wheel', e => {
    if (!state.mapOpen) return;
    e.preventDefault();
    e.stopPropagation();
    cancelMapFocus();
    adjustMapZoom(e.deltaY > 0 ? -0.35 : 0.35);
  }, { passive: false });
  fullMapCanvas.addEventListener('pointerdown', e => {
    if (!state.mapOpen) return;
    cancelMapFocus();
    const view = currentMapView();
    mapDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: view.cx, cz: view.cz, view };
    state.mapDragMoved = false;
    state.mapDragging = true;
    try { fullMapCanvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  });
  fullMapCanvas.addEventListener('pointermove', e => {
    if (!mapDrag || e.pointerId !== mapDrag.id || !state.mapOpen) return;
    const dx = e.clientX - mapDrag.x;
    const dy = e.clientY - mapDrag.y;
    // Tolerancia táctil de 12 px para no confundir un tap en celular con un arrastre
    if (Math.hypot(dx, dy) > 12) state.mapDragMoved = true;
    if (!state.mapDragMoved) return;
    if ((Number(state.mapZoom) || 1) <= 1.001) return;
    const rect = fullMapCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const span = mapDrag.view;
    state.mapCenterX = mapDrag.cx - (dx / rect.width) * span.viewW;
    state.mapCenterZ = mapDrag.cz - (dy / rect.height) * span.viewH;
    clampMapView();
    drawFullMap();
  });
  let lastMapTapAt = 0;
  const handleMapTap = (e) => {
    const now = performance.now();
    if (now - lastMapTapAt < 280) return;
    lastMapTapAt = now;
    const p = fullMapPointFromEvent(e);
    if (!p) return;
    const canvas = $('full-map');
    const signs = Array.isArray(state._mapStreetSigns) ? state._mapStreetSigns : [];
    let hitSign = null;
    for (let si = signs.length - 1; si >= 0; si--) {
      const s = signs[si];
      if (Math.abs(p.cx - s.cx) <= s.hw + 12 && Math.abs(p.cy - s.cy) <= s.hh + 12) {
        hitSign = s;
        break;
      }
    }
    if (hitSign) {
      state.selectedMapPlace = {
        name: hitSign.label,
        kind: 'Calle · Street View disponible',
        street: hitSign.label,
        x: Math.round(hitSign.x),
        z: Math.round(hitSign.z)
      };
      selectMapDestination({ x: hitSign.x, z: hitSign.z, name: hitSign.label });
      drawFullMap();
      return;
    }
    const marks = currentMapMarks();
    let best = null;
    let bestD = 28;
    for (const lm of marks) {
      const lx = ((lm.x - p.bounds.minX) / (p.bounds.maxX - p.bounds.minX)) * canvas.width;
      const ly = ((lm.z - p.bounds.minZ) / (p.bounds.maxZ - p.bounds.minZ)) * canvas.height;
      const d = Math.hypot(lx - p.cx, ly - p.cy);
      if (d < bestD) { bestD = d; best = lm; }
    }
    if (best) {
      const step = ROAD_SPACING || 48;
      const ewName = getStreetName('ew', Math.round(best.z / step));
      const nsName = getStreetName('ns', Math.round(best.x / step));
      const kindLabel = best.type === 'music' ? 'Lutería / Música'
        : (best.type === 'shop' ? 'Tienda especializada'
          : (best.wonder ? 'Maravilla de Hikland' : (best.main ? 'Lugar principal' : 'Punto de interés')));
      state.selectedMapPlace = {
        name: best.name,
        kind: kindLabel,
        street: `${ewName} × ${nsName}`,
        x: Math.round(best.x),
        z: Math.round(best.z)
      };
      selectMapDestination({ x: best.x, z: best.z, name: best.name });
      drawFullMap();
    } else {
      const step = ROAD_SPACING || 48;
      const ewName = getStreetName('ew', Math.round(p.z / step));
      const nsName = getStreetName('ns', Math.round(p.x / step));
      state.selectedMapPlace = {
        name: 'Destino marcado',
        kind: 'Ubicación libre',
        street: `${ewName} × ${nsName}`,
        x: Math.round(p.x),
        z: Math.round(p.z)
      };
      selectMapDestination({ x: p.x, z: p.z, name: 'Destino marcado' }, true);
      drawFullMap();
    }
  };
  fullMapCanvas.addEventListener('dblclick', (e) => {
    const p = fullMapPointFromEvent(e);
    if (!p) return;
    selectMapDestination({ x: p.x, z: p.z, name: 'Destino marcado' }, true);
    const sv = $('map-streetview-btn');
    if (sv) sv.click();
  });
  const endMapDrag = (e) => {
    if (!mapDrag) return;
    const wasMoved = state.mapDragMoved;
    mapDrag = null;
    state.mapDragging = false;
    if (!wasMoved && e && e.type === 'pointerup') {
      handleMapTap(e);
    } else if (wasMoved) {
      setTimeout(() => { state.mapDragMoved = false; }, 250);
    }
  };
  fullMapCanvas.addEventListener('pointerup', endMapDrag);
  fullMapCanvas.addEventListener('pointercancel', endMapDrag);
  fullMapCanvas.addEventListener('lostpointercapture', endMapDrag);
  fullMapCanvas.addEventListener('click', (e) => {
    if (state.mapDragMoved) { state.mapDragMoved = false; return; }
    handleMapTap(e);
  });
  const svBtn = $('map-streetview-btn');
  if (svBtn) {
    svBtn.addEventListener('click', () => {
      if (!state.waypoint) { showClueToast('Street View', 'Toca una calle o punto en el mapa primero.'); return; }
      const tx = Number(state.waypoint.x) || 0;
      const tz = Number(state.waypoint.z) || 0;
      const gy = terrain ? terrain.heightAt(tx, tz) : 0;
      const label = state.waypoint.name || 'Ubicación';
      stopAutopilot('manual');
      if (state.mode === 'drive' && vehicles && vehicles.active) {
        const car = vehicles.active;
        car.x = tx;
        car.z = tz;
        car.y = Math.max(gy, 0) + 0.25;
        car.speed = 0;
        if (car.group) car.group.position.set(car.x, car.y, car.z);
      } else {
        player.x = tx;
        player.z = tz;
        player.y = Math.max(gy, 0) + 0.4;
        player.vy = 0;
        if (player.group) player.group.position.set(player.x, player.y, player.z);
      }
      if (world && typeof world.update === 'function') world.update({ x: tx, z: tz });
      state.snapCamera = true;
      toggleMap(false);
      showClueToast('Street View', `Llegaste a ${label} (${Math.round(tx)}, ${Math.round(tz)}).`);
    });
  }
  $('map-auto-btn').addEventListener('click', () => {
    if (!state.waypoint) { showClueToast('Piloto', 'Marca un destino en el mapa.'); return; }
    startAutopilot();
    toggleMap(false);
  });
  $('map-stop-btn').addEventListener('click', () => stopAutopilot('manual'));
  $('map-clear-btn').addEventListener('click', () => {
    clearWaypoint();
    drawFullMap();
  });
  $('waypoint-chip').addEventListener('click', () => {
    const chip = $('waypoint-chip');
    if (chip && chip._justSwiped) return;
    if (state.autopilotActive) stopAutopilot('manual');
    else if (state.waypoint) startAutopilot();
  });
  initSwipeableHudPanels();

  document.addEventListener('pointerlockchange', () => {
    state.pointerLocked = document.pointerLockElement === renderer.domElement;
    if (state.pointerLocked) { hidePause(); return; }
    // Nunca abrir pausa automáticamente recién al cerrar un diálogo o modal
    if (state._suppressPauseUntil && performance.now() < state._suppressPauseUntil) return;
    const resOpen = !!(resilienceLoop && resilienceLoop.opened);
    const bizOpen = !!(livingCommerce && livingCommerce.opened);
    const wsOpen = !!(vehicleWorkshop && vehicleWorkshop.opened);
    const ceOpen = !!(circularEconomy && circularEconomy.opened);
    const csOpen = !!(clothingShops && clothingShops.opened);
    const soulOpen = !!(soulSystem && soulSystem.opened);
    const ecoOpen = !!(coreEconomy && coreEconomy.opened);
    const dirOpen = !!(goldenDirector && goldenDirector.panelOpen);
    const cmOpen = !!(citizenMarket && citizenMarket._modal && citizenMarket._modal.classList.contains('show'));
    const jobOpen = !!document.getElementById('hk-job-neg-modal');
    const bagOpen = !!(document.getElementById('hk-rpg-bag') && !document.getElementById('hk-rpg-bag').classList.contains('hidden'));
    const anyModal = resOpen || bizOpen || wsOpen || ceOpen || csOpen || soulOpen || ecoOpen || dirOpen || cmOpen || jobOpen || bagOpen || !!state.realEstateOpen || !!state.customizerOpen;
    if (state.started && state.mode !== 'talk' && !state.journalOpen && !anyModal && !state.chatOpen && !state.mapOpen && !state.controlsOpen && !state.codexOpen && !state.galleryOpen && !state.photoMode && !state.tutorialOpen && !state.touchControlsActive && !state.musicShopOpen && !state.shopOpen && !state.autopilotActive) showPause();
  });

  window.addEventListener('blur', () => {
    if (state.autopilotActive && $('pause').classList.contains('show')) hidePause();
  });

  document.addEventListener('mousemove', e => {
    if (!state.pointerLocked || !state.started) return;
    if (state.mode === 'talk') return;
    if (state.cameraMode === 'drone' && !state.photoMode && !state.telescopeMode) return;
    const limits = cameraPitchLimits();
    // Acumular deltas para suavizado exponencial por frame (cámara sedosa, sin saltos bruscos)
    const dx = clamp(Number(e.movementX) || 0, -90, 90);
    const dy = clamp(Number(e.movementY) || 0, -90, 90);
    state._lookPendingX = (state._lookPendingX || 0) + dx * SENS * LOOK_X_SIGN;
    state._lookPendingY = (state._lookPendingY || 0) + dy * SENS * LOOK_Y_SIGN;
    // Respuesta inmediata muy sutil (25%) + suavizado del resto en updateCamera
    cam.yaw += dx * SENS * LOOK_X_SIGN * 0.25;
    cam.pitch = clamp(cam.pitch + dy * SENS * LOOK_Y_SIGN * 0.25, limits.min, limits.max);
    state._lookPendingX -= dx * SENS * LOOK_X_SIGN * 0.25;
    state._lookPendingY -= dy * SENS * LOOK_Y_SIGN * 0.25;
    state.lastLookAt = performance.now();
  });

  window.addEventListener('wheel', (e) => {
    if (state.telescopeMode) {
      e.preventDefault();
      state.telescopeFov = clamp((state.telescopeFov || 14) + Math.sign(e.deltaY) * 2.5, shopSystem && shopSystem.isOwned('cristal_observatorio') ? 3 : 5, 40);
      return;
    }
    if (state.photoMode) {
      e.preventDefault();
      const maxFov = shopSystem && shopSystem.isOwned('lente_gran_angular') ? 118 : 90;
      const minFov = shopSystem && shopSystem.isOwned('lente_tele') ? 8 : 15;
      state.photoFov = clamp(state.photoFov + Math.sign(e.deltaY) * 4, minFov, maxFov);
      const fovEl = document.getElementById('ph-fov');
      if (fovEl) fovEl.textContent = Math.round(state.photoFov) + '°';
      return;
    }
    if (!state.started || state.mode === 'menu' || state.mode === 'talk') return;
    const anyModal = state.journalOpen || state.mapOpen || state.chatOpen || state.controlsOpen || state.inventoryOpen
      || state.codexOpen || state.galleryOpen || state.musicShopOpen || state.shopOpen || state.realEstateOpen || state.collectionsOpen
      || (livingCommerce && livingCommerce.opened) || (vehicleWorkshop && vehicleWorkshop.opened)
      || (circularEconomy && circularEconomy.opened) || (clothingShops && clothingShops.opened) || (soulSystem && soulSystem.opened) || (coreEconomy && coreEconomy.opened)
      || (playerCustomizer && playerCustomizer.opened) || $('pause').classList.contains('show');
    if (anyModal) return;
    if (state.cameraMode === 'drone') {
      e.preventDefault();
      state.droneZoom = clamp((state.droneZoom || 1.0) + Math.sign(e.deltaY) * 0.14, 0.55, 2.25);
    } else if (state.cameraMode === 'third' && !state.firstPerson) {
      e.preventDefault();
      state.thirdPersonZoom = clamp((state.thirdPersonZoom || 1.0) + Math.sign(e.deltaY) * 0.12, 0.45, 2.35);
    }
  }, { passive: false });

  document.addEventListener('mousedown', e => {
    if (!state.started || state.mode === 'menu') return;
    if (state.photoMode) {
      if (state.touchControlsActive) return;
      if (e.target && e.target.closest && e.target.closest('#photo-overlay button, #touch-controls, #clue-toast')) return;
      if (e.button === 0) { e.preventDefault(); capturePhoto(); }
      return;
    }
    if (state.tutorialOpen || state.touchControlsActive) return;
    if (state.journalOpen || (resilienceLoop && resilienceLoop.opened) || (livingCommerce && livingCommerce.opened) || (vehicleWorkshop && vehicleWorkshop.opened) || (circularEconomy && circularEconomy.opened) || (clothingShops && clothingShops.opened) || (soulSystem && soulSystem.opened) || (coreEconomy && coreEconomy.opened) || (goldenDirector && goldenDirector.panelOpen) || state.chatOpen || state.mapOpen || state.controlsOpen || state.musicShopOpen || state.shopOpen || $('pause').classList.contains('show')) return;
    if (e.target && e.target.closest && e.target.closest('#journal,#pause,#dialogue,#chat,#waypoint-chip,#waypoint-peek-tab,#exo-hud,#exo-hud-peek,#parallel-log-modal,#resilience-modal,#golden-director-panel,#hikland-circular-hud,#hikland-circular-modal,#hikland-interior-bar,#hikland-clothshop-modal,#hikland-player-customizer,#hikland-soul-modal,#hikland-core-econ-modal,#hud-econ-pill')) return;
    if (state.buildMode && state.mode === 'foot') {
      if (e.button === 0) { e.preventDefault(); handleBuildClick(); return; }
      if (e.button === 2) {
        e.preventDefault();
        if (state.buildStart) cancelBuildStart();
        else toggleBuildMode(false);
        return;
      }
    }
    if (e.button === 2) {
      e.preventDefault();
      if (state.mode === 'foot') { state.mouseAiming = true; }
    } else if (e.button === 0) {
      if (state.mode === 'foot') fireWeapon();
    }
  });
  document.addEventListener('mouseup', e => {
    if (e.button === 2) state.mouseAiming = false;
  });
  window.addEventListener('wheel', e => {
    if (!state.started || state.inventoryOpen || state.mode !== 'foot') return;
    if (state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen || state.musicShopOpen || state.shopOpen || $('pause').classList.contains('show')) return;
    e.preventDefault();
    if (state.buildMode) {
      const order = ['dirt', 'collector', 'arterial'];
      const idx = order.indexOf(state.buildClass);
      const next = order[(idx + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length];
      setBuildClass(next);
      return;
    }
    switchPlayerWeapon(e.deltaY > 0 ? 'next' : 'prev');
  }, { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
  renderer.domElement.addEventListener('click', () => {
    if (state.started && !state.pointerLocked && state.mode !== 'talk' && !state.journalOpen && !(resilienceLoop && resilienceLoop.opened) && !state.chatOpen && !state.mapOpen && !state.controlsOpen && !state.realEstateOpen && !state.collectionsOpen && !state.musicShopOpen && !state.shopOpen && !state.tutorialOpen && !state.touchControlsActive) requestLock();
  });

  window.addEventListener('keydown', e => {
    if (resilienceLoop && resilienceLoop.opened) {
      if (e.code === 'Escape') { e.preventDefault(); resilienceLoop.close('esc'); }
      return;
    }
    if (state.journalOpen) {
      if (e.code === 'Escape' || (e.code === 'KeyJ' && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT')) {
        e.preventDefault();
        toggleJournal(false);
      }
      return;
    }
    if (e.code === 'KeyG' && e.altKey && !e.repeat && goldenDirector) {
      e.preventDefault();
      const opened = goldenDirector.togglePanel();
      if (opened) document.exitPointerLock();
      return;
    }
    if (goldenDirector && goldenDirector.panelOpen && e.code === 'Escape') {
      e.preventDefault();
      goldenDirector.togglePanel(false);
      return;
    }
    if (livingCommerce && livingCommerce.opened) {
      if (e.code === 'Escape') { e.preventDefault(); livingCommerce.closeModal(); }
      return;
    }
    if (vehicleWorkshop && vehicleWorkshop.opened) {
      if (e.code === 'Escape') { e.preventDefault(); vehicleWorkshop.closeModal(); }
      return;
    }
    if (circularEconomy && circularEconomy.opened) {
      if (e.code === 'Escape' || e.code === 'Digit8') { e.preventDefault(); circularEconomy.closeModal(); }
      return;
    }
    if (clothingShops && clothingShops.opened) {
      if (e.code === 'Escape') { e.preventDefault(); clothingShops.closeModal(); }
      return;
    }
    if (soulSystem && soulSystem.opened) {
      if (e.code === 'Escape' || e.code === 'Digit9') { e.preventDefault(); soulSystem.closeModal(); }
      return;
    }
    if (coreEconomy && coreEconomy.opened) {
      if (e.code === 'Escape' || e.code === 'Digit7') { e.preventDefault(); coreEconomy.closeModal(); }
      return;
    }
    if (playerCustomizer && playerCustomizer.opened) {
      if (e.code === 'Escape') { e.preventDefault(); playerCustomizer.close(); }
      return;
    }
    if (state.shopOpen) {
      if (e.code === 'Escape') { e.preventDefault(); closeShopModal(); }
      return;
    }
    if (state.musicShopOpen) {
      if (e.code === 'Escape') { e.preventDefault(); closeMusicShop(); }
      return;
    }
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (state.photoMode) {
      if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); togglePhotoMode(false); }
      else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); keys.Space = false; capturePhoto(); }
      else if (e.code === 'KeyB') { e.preventDefault(); toggleGallery(); }
      else if (e.code === 'KeyF') { e.preventDefault(); cyclePhotoFilter(); }
      return;
    }
    if (state.galleryOpen) {
      if (e.code === 'KeyB' || e.code === 'Escape') { e.preventDefault(); closeGallery(); }
      return;
    }
    if (state.codexOpen) {
      if (e.code === 'KeyC' || e.code === 'Escape') { e.preventDefault(); closeCodex(); }
      return;
    }
    if (state.realEstateOpen) {
      if (e.code === 'Escape') { e.preventDefault(); closeRealEstateModal(); }
      return;
    }
    if (state.collectionsOpen) {
      if (e.code === 'Escape') { e.preventDefault(); closeCollections(); }
      return;
    }
    if (e.code === 'KeyC' && state.started && !state.dialogueState && !state.chatOpen && !state.inventoryOpen) {
      e.preventDefault();
      openCodex();
      return;
    }
    if (state.controlsOpen) {
      if (e.code === 'Escape') { e.preventDefault(); closeControlsMenu(); }
      return;
    }
    if (!state.started) return;
    if (state.tutorialOpen) {
      if (e.code === 'Escape' || e.code === 'KeyQ') { e.preventDefault(); closeTutorial(); return; }
      if (e.code === 'Enter' || e.code === 'KeyN') { e.preventDefault(); tutorialNext(); return; }
    }
    if (citizenMarket && citizenMarket.opened) {
      if (e.code === 'Escape' || e.code === 'KeyU') { e.preventDefault(); citizenMarket.close(); }
      return;
    }
    if (state.dialogueState) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); advanceDialogue(); }
      else if (e.code === 'Escape') closeDialogue(false);
      return;
    }
    if (state.mapOpen) {
      keys.KeyW = false;
      keys.KeyA = false;
      keys.KeyS = false;
      keys.KeyD = false;
      keys.Space = false;
      if (e.code === 'KeyM' || e.code === 'Escape') { e.preventDefault(); toggleMap(false); }
      else if (e.code === 'Equal' || e.code === 'NumpadAdd') { e.preventDefault(); adjustMapZoom(0.5); }
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { e.preventDefault(); adjustMapZoom(-0.5); }
      else if (e.code === 'Digit0' || e.code === 'Numpad0') { e.preventDefault(); resetMapView(); drawFullMap(); }
      return;
    }
    if (state.chatOpen) {
      if (e.code === 'Escape') closeChat();
      return;
    }
    if (state.inventoryOpen) {
      if (e.code === 'KeyI' || e.code === 'Tab' || e.code === 'Escape') {
        e.preventDefault();
        closeInventory();
      }
      return;
    }
    if (e.code === 'Space' && state.mode === 'foot' && grapple && grapple.attached) {
      e.preventDefault();
      grapple.release();
      player.velY = 0;
      return;
    }
    if (e.code === 'Space' && !e.repeat && state.mode === 'foot' && !player.onGround && !player.parachuteActive && !state.flyMode && !state.swimming && exoskeleton && exoskeleton.isEquipped) {
      if (exoskeleton.triggerDoubleJump({ scene, player, audio })) {
        e.preventDefault();
        return;
      }
    }
    if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); toggleInventory(); return; }
    if (e.code === 'KeyM') { e.preventDefault(); toggleMap(true); return; }
    if (e.code === 'KeyT') { e.preventDefault(); openChat(); return; }
    if (e.code === 'KeyB') { e.preventDefault(); toggleGallery(); return; }
    if (e.code === 'KeyP') { e.preventDefault(); togglePhotoMode(); return; }
    if (e.code === 'KeyN') { e.preventDefault(); useTorch(); return; }
    if (e.code === 'KeyL') { e.preventDefault(); toggleFlashlight(); return; }
    if (e.code === 'KeyV') { e.preventDefault(); startRecording(); return; }
    if (e.code === 'KeyX') { e.preventDefault(); cycleNahual(); return; }
    if (e.code === 'KeyZ') { e.preventDefault(); toggleSkate(); return; }
    if (e.code === 'KeyO') { e.preventDefault(); toggleCape(); return; }
    if (e.code === 'KeyU') {
      if (isAdventureMode() && nahualGuide) {
        if (!state.dialogueState && !state.journalOpen && !state.chatOpen && !state.mapOpen
          && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
          e.preventDefault();
          nahualGuide.toggleHelp();
          return;
        }
      } else if (citizenMarket && !state.dialogueState && !state.journalOpen && !state.chatOpen && !state.mapOpen
        && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
        e.preventDefault();
        const cur = terrain && terrain.settlementAt ? terrain.settlementAt(player.x, player.z, 60) : null;
        citizenMarket.openDirectory(cur ? cur.id : 'all');
        return;
      }
    }
    if (e.code === 'KeyH') { e.preventDefault(); toggleFirstPerson(); return; }
    if (e.code === 'KeyK') { e.preventDefault(); tryAskPetClue(); return; }
    if (e.code === 'KeyY') { e.preventDefault(); toggleBuildMode(); return; }
    if (e.code === 'KeyQ') { e.preventDefault(); toggleTutorial(); return; }
    if (state.buildMode && (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3')) {
      e.preventDefault();
      setBuildClass(e.code === 'Digit1' ? 'dirt' : e.code === 'Digit2' ? 'collector' : 'arterial');
      return;
    }
    if (e.code === 'Digit1') {
      if (state.mode === 'foot') useExoSonicPulse();
      else switchPlayerWeapon(0);
      return;
    }
    if (e.code === 'Digit2') {
      if (state.mode === 'foot') toggleExoSpectral();
      else switchPlayerWeapon(1);
      return;
    }
    if (e.code === 'Digit3') {
      if (state.mode === 'foot') useExoBioPurify();
      else switchPlayerWeapon(2);
      return;
    }
    if (e.code === 'Digit4' && state.mode === 'foot' && !state.buildMode) {
      useExoJetBoost();
      return;
    }
    if (e.code === 'Digit7' && !e.repeat && coreEconomy) {
      e.preventDefault();
      document.exitPointerLock();
      coreEconomy.openModal('herrero');
      return;
    }
    if (e.code === 'Digit8' && !e.repeat && circularEconomy) {
      e.preventDefault();
      document.exitPointerLock();
      circularEconomy.openModal('contracts');
      return;
    }
    if (e.code === 'Digit9' && !e.repeat && soulSystem) {
      e.preventDefault();
      document.exitPointerLock();
      soulSystem.openModal('miztli');
      return;
    }
    if (e.code === 'KeyF' && !e.repeat && state.mode === 'foot') {
      const nearMin = mineralSystem ? mineralSystem.getNear(player, 3.8) : null;
      if (nearMin) {
        mineralSystem.collect(nearMin);
        return;
      }
      scanNearbyFlora();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat) interact();
    else if (e.code === 'KeyB' && !e.repeat && hiklandPillars) {
      if (hiklandPillars.activity && hiklandPillars.activity.type === 'arena') hiklandPillars.throwSandBomb();
      else hiklandPillars.toggleSlide(player);
    }
    else if (e.code === 'KeyR') reloadWeapon();
    else if (e.code === 'KeyJ') toggleJournal();
    else if (e.code === 'KeyG') {
      if (state.mode === 'drive') tryRefuel();
      else if (exoskeleton && exoskeleton.isEquipped && Math.hypot(player.x - state.gasPos.x, player.z - state.gasPos.z) <= state.gasRadius) tryRefuel();
      else inspectNearestBuilding();
    }
    else if ((e.code === 'PageUp' || e.code === 'BracketRight') && houseInterior && houseInterior.active && houseInterior.totalFloors > 1) {
      e.preventDefault();
      houseInterior.stepFloor(1, player);
    }
    else if ((e.code === 'PageDown' || e.code === 'BracketLeft') && houseInterior && houseInterior.active && houseInterior.totalFloors > 1) {
      e.preventDefault();
      houseInterior.stepFloor(-1, player);
    }
    else if (e.code === 'Escape') {
      if (houseInterior && houseInterior.active) {
        houseInterior.exit();
      } else if (state.buildMode) {
        if (state.buildStart) cancelBuildStart();
        else toggleBuildMode(false);
      } else if (state.journalOpen) toggleJournal(false);
      else document.exitPointerLock();
    }
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === 'KeyV') stopRecording();
  });

  $('dialogue').addEventListener('click', e => {
    if (e.target.closest('#dialogue-choices')) return;
    advanceDialogue();
  });

  $('chat-input').addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.code === 'Enter') { e.preventDefault(); sendChatMessage(); }
    else if (e.code === 'Escape') { e.preventDefault(); closeChat(); }
  });

  window.addEventListener('resize', resize);
}

function resize() {
  if (!renderer || !camera) return;
  if (graphics) graphics.resize(innerWidth, innerHeight);
  else renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

function resumeFromPause() {
  hidePause();
  requestLock();
}

function showPause() {
  $('pause').classList.add('show');
  if (uiNav) uiNav.open($('pause'), { onBack: resumeFromPause, hint: '<b>A</b> ELEGIR · <b>B</b>/<b>START</b> REANUDAR' });
}

function hidePause() {
  $('pause').classList.remove('show');
  if (uiNav) uiNav.close($('pause'));
}

// ---------- CHAT / COMANDOS ----------
function appendChat(text) {
  const log = $('chat-log');
  const div = document.createElement('div');
  div.textContent = text;
  log.appendChild(div);
  while (log.children.length > 12) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}

function openChat() {
  if (!state.started || state.dialogueState || state.journalOpen || state.mapOpen || state.controlsOpen || $('pause').classList.contains('show')) return;
  state.chatOpen = true;
  for (const k in keys) keys[k] = false;
  $('chat').classList.add('show');
  document.exitPointerLock();
  const input = $('chat-input');
  input.value = '';
  input.focus();
  if (!$('chat-log').children.length) {
    appendChat('Comandos: /flywme 1, /flywme 0, /runaway, /krono is stop, /krono is play, /help');
  }
}

function closeChat() {
  if (!state.chatOpen) return;
  state.chatOpen = false;
  $('chat').classList.remove('show');
  $('chat-input').blur();
  if (state.started && !state.dialogueState && !state.journalOpen) requestLock();
}

function sendChatMessage() {
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text) { closeChat(); return; }
  appendChat('> ' + text);
  input.value = '';
  if (text.startsWith('/')) runChatCommand(text);
  else appendChat('Chat local: ' + text);
  setTimeout(() => closeChat(), 140);
}

function runChatCommand(text) {
  const parts = text.trim().split(/\s+/);
  const cmd = (parts[0] || '').toLowerCase();
  const arg = parts[1] !== undefined ? parts[1].toLowerCase() : undefined;

  if (cmd === '/flywme') {
    if (arg === '1') setFlyMode(true);
    else if (arg === '0') setFlyMode(false);
    else if (arg === undefined) setFlyMode(!state.flyMode);
    else {
      appendChat('Uso: /flywme 1  o  /flywme 0');
      showClueToast('Comando', 'Uso: /flywme 1 | /flywme 0');
    }
    return;
  }

  if (cmd === '/callofgaia') {
    const map = { ice: 'winter', hot: 'summer', flower: 'spring', sunset: 'autumn' };
    const key = parts.length === 2 ? map[(parts[1] || '').toLowerCase()] : null;
    if (!key) {
      appendChat('Uso: /callofgaia ice | hot | flower | sunset');
      showClueToast('CallofGaia', 'Uso: /callofgaia ice | hot | flower | sunset');
      return;
    }
    const info = SEASONS.find((s) => s.key === key) || SEASONS[0];
    state.seasonOverride = key;
    state.season = key;
    state.seasonName = info.name;
    if (world && world.setSeason) world.setSeason(key);
    updateSeasonUI();
    appendChat('CallofGaia: estación cambiada a ' + info.name + '.');
    showClueToast('CallofGaia', 'Estación: ' + info.name);
    return;
  }

  if (cmd === '/krono') {
    if (arg === 'is') {
      const sub = (parts[2] || '').toLowerCase();
      if (sub === 'stop') {
        if (!state.timePaused) {
          state.timePaused = true;
          state.timeLabel = state.timeLabel.replace(/ ⏸$/, '') + ' ⏸';
        }
        appendChat('Krono: tiempo detenido.');
        showClueToast('Krono', 'Tiempo detenido ⏸');
      } else if (sub === 'play') {
        state.timePaused = false;
        appendChat('Krono: tiempo reanudado.');
        showClueToast('Krono', 'Tiempo en marcha ▶');
      } else {
        appendChat('Uso: /krono is stop  |  /krono is play');
        showClueToast('Krono', 'Uso: /krono is stop | /krono is play');
      }
      return;
    }
    const raw = (arg === 'at' ? parts[2] : parts[1]) || '';
    if (!/^\d{3,4}$/.test(raw)) {
      appendChat('Uso: /krono at HHMM (0000 medianoche, 1200 mediodia)');
      showClueToast('Krono', 'Uso: /krono at 0000 | /krono at 1200');
      return;
    }
    const digits = raw.padStart(4, '0');
    const hours = Number(digits.slice(0, 2));
    const minutes = Number(digits.slice(2));
    if (hours > 23 || minutes > 59) {
      appendChat('Hora invalida. Usa /krono at HHMM.');
      return;
    }
    state.dayTime = (hours * 60 + minutes) / 1440;
    updateSeasonUI();
    const label = String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0');
    appendChat('Krono: hora ajustada a ' + label + '.');
    showClueToast('Krono', 'Hora del mundo: ' + label);
    return;
  }

  if (cmd === '/runaway') {
    if (arg === '1') state.runaway = true;
    else if (arg === '0') state.runaway = false;
    else if (arg === undefined) state.runaway = !state.runaway;
    else {
      appendChat('Uso: /runaway  |  /runaway 1  |  /runaway 0');
      showClueToast('Runaway', 'Uso: /runaway | /runaway 1 | /runaway 0');
      return;
    }
    if (state.runaway) {
      state.stamina = 1;
      state.exhausted = false;
    }
    appendChat('Runaway: ' + (state.runaway ? 'activo. Corres sin gastar stamina.' : 'desactivado.'));
    showClueToast('Runaway', state.runaway ? 'Sprint infinito activado' : 'Sprint infinito desactivado');
    updateHUD();
    return;
  }

  if (cmd === '/exo') {
    if (arg === 'equip') {
      if (exoskeleton) {
        exoskeleton.equip({ scene, player, audio });
        showOnomatopoeia('¡EXO ACTIVO!', { color: '#5ee7ff', cue: 'discover' });
        showClueToast('Exoesqueleto acoplado', 'Super Velocidad · Super Salto + Doble Salto · [1] Sónico · [2] Espectral · [3] Bio · [4] Jet.');
        updateExoHud();
      }
      appendChat('Exoesqueleto acoplado.');
      return;
    }
    if (exoskeleton && exoskeleton.shrinePos) {
      const sp = exoskeleton.shrinePos;
      if (state.mode === 'drive') exitVehicle();
      player.x = sp.x;
      player.z = sp.z + 5.2;
      player.y = world.getGround(player.x, player.z, sp.y) + 0.35;
      player.velY = 0;
      player.onGround = true;
      player.yaw = Math.PI;
      cam.yaw = Math.PI;
      state.snapCamera = true;
      if (player.group) player.group.position.set(player.x, player.y, player.z);
      world.update({ x: player.x, z: player.z });
      appendChat('Teletransportado al pedestal del Exoesqueleto en ' + sp.name + '.');
      showClueToast('G. De la Unión', 'Estás frente al Exoesqueleto, en el centro de las torres Azul, Amarilla, Verde y Roja. Pulsa E para colocártelo.');
    }
    return;
  }

  if (cmd === '/imprevisto') {
    const map = { tormenta: 'tormenta_ionosferica', barrera: 'barrera_armonica', sistema: 'sobrecarga_termica' };
    const id = map[arg] || 'tormenta_ionosferica';
    if (resilienceLoop) resilienceLoop.triggerIncident(id, { player });
    appendChat('Bucle de Resiliencia activado: ' + id);
    return;
  }

  if (cmd === '/loft' || cmd === '/casa') {
    if (state.mode === 'drive') exitVehicle();
    if (loftHouse) {
      loftHouse.enter(player);
      state.snapCamera = true;
      appendChat('Entraste a tu Loft (Sala, Cocina, Oficina-Estudio, PC y Balcón).');
    }
    return;
  }

  if (cmd === '/ciudad' || cmd === '/union') {
    if (state.mode === 'drive') exitVehicle();
    player.x = -492;
    player.z = 650;
    player.y = world.getGround(player.x, player.z, 5) + 0.35;
    player.velY = 0;
    player.onGround = true;
    player.yaw = Math.PI;
    cam.yaw = Math.PI;
    state.snapCamera = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    appendChat('Teletransportado al centro de la Ciudad de G. De la Unión (Av. de la Unión y Blvd. Central).');
    showClueToast('Ciudad de G. De la Unión', 'Bienvenido a la metrópoli costera. Acércate a cualquier edificio y pulsa G para venderlo a un ciudadano o pulsa U para abrir el Catastro.');
    return;
  }

  if (cmd === '/catastro') {
    if (citizenMarket) {
      const cur = terrain && terrain.settlementAt ? terrain.settlementAt(player.x, player.z, 60) : null;
      citizenMarket.openDirectory(cur ? cur.id : 'all');
      appendChat('Catastro Ciudadano abierto.');
    } else {
      appendChat('El Catastro Ciudadano solo está disponible en el continente regional.');
    }
    return;
  }

  if (cmd === '/muelle') {
    if (state.mode === 'drive') exitVehicle();
    player.x = 795;
    player.z = 102;
    player.y = world.getGround(player.x, player.z, 4) + 0.35;
    player.velY = 0;
    player.onGround = true;
    player.yaw = Math.PI;
    cam.yaw = Math.PI;
    state.snapCamera = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    appendChat('Teletransportado al Muelle de Ensenarua (barcos, marina y mercado de mariscos).');
    showClueToast('Muelle de Ensenarua', 'Recorre el muelle con barcos pesqueros, yates y veleros. Hacia tu derecha continúa Playa Hermosa con palapas y olas.');
    return;
  }

  if (cmd === '/playa') {
    if (state.mode === 'drive') exitVehicle();
    player.x = 964;
    player.z = 114;
    player.y = world.getGround(player.x, player.z, 4) + 0.35;
    player.velY = 0;
    player.onGround = true;
    player.yaw = Math.PI;
    cam.yaw = Math.PI;
    state.snapCamera = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    appendChat('Teletransportado a Playa Hermosa en Ensenarua (palapas y olas de mar).');
    showClueToast('Playa Hermosa · Ensenarua', 'Disfruta las palapas frente al mar y las olas rompiendo en la arena. A tu izquierda está el Muelle con barcos.');
    return;
  }

  if (cmd === '/montanas' || cmd === '/montañas') {
    const targetKey = (parts[1] || 'rocio').toLowerCase();
    const spots = {
      rocio: { x: 530, z: -206, name: 'Sierra del Rocío (inicio del sendero)' },
      roja: { x: 706, z: 580, name: 'Cerros de Roca Roja (inicio del sendero)' },
      escarcha: { x: -926, z: -135, name: 'Cumbres de Escarcha (inicio del sendero)' },
      pirita: { x: 176, z: 525, name: 'Cerro de Pirita (inicio del sendero)' }
    };
    const sp = spots[targetKey] || spots.rocio;
    if (state.mode === 'drive') exitVehicle();
    player.x = sp.x;
    player.z = sp.z;
    player.y = world.getGround(player.x, player.z, 10) + 0.4;
    player.velY = 0;
    player.onGround = true;
    state.snapCamera = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    appendChat('Teletransportado a ' + sp.name + '. Opciones: /montanas rocio | roja | escarcha | pirita');
    showClueToast('Cordillera', sp.name);
    return;
  }

  if (cmd === '/minerales') {
    openCollections('minerals');
    appendChat('Abriendo registro de minerales descubiertos por zona.');
    return;
  }

  if (cmd === '/serpientes') {
    if (state.mode === 'drive') exitVehicle();
    player.x = -334;
    player.z = 212;
    player.y = world.getGround(player.x, player.z, 8) + 0.4;
    player.velY = 0;
    player.onGround = true;
    state.snapCamera = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    appendChat('Teletransportado a las Dunas del Sol (hábitat de serpientes del Rally).');
    showClueToast('Valle del Sol', 'Observa las serpientes del Rally recorriendo las dunas.');
    return;
  }

  if (cmd === '/focas') {
    if (state.mode === 'drive') exitVehicle();
    player.x = -1068;
    player.z = -124;
    player.y = world.getGround(player.x, player.z, 14) + 0.4;
    player.velY = 0;
    player.onGround = true;
    state.snapCamera = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    appendChat('Teletransportado a la costa nevada de Arua (hábitat de focas del Rally).');
    showClueToast('Arua Nevada', 'Observa las focas del Rally deslizándose sobre la nieve.');
    return;
  }

  if (cmd === '/cine' || cmd === '/aurea') {
    if (!goldenDirector) return;
    const sub = (parts[1] || '').toLowerCase();
    if (sub === 'on') {
      goldenDirector.setEnabled(true);
      appendChat('Director Estético Áureo (φ) activado.');
    } else if (sub === 'off') {
      goldenDirector.setEnabled(false);
      appendChat('Director Estético Áureo desactivado (comportamiento 100% original).');
    } else if (sub === 'guias' || sub === 'guías') {
      const cfg = goldenDirector.toggleGuides();
      appendChat('Guías de proporción áurea (φ): ' + (cfg.showGoldenGuides ? 'ON' : 'OFF'));
    } else {
      document.exitPointerLock();
      goldenDirector.togglePanel(true);
      appendChat('Panel del Director Estético (φ) abierto. También puedes usar /cine on|off|guias o Alt+G.');
    }
    return;
  }

  if (cmd === '/negocios' || cmd === '/comercio') {
    if (livingCommerce) {
      document.exitPointerLock();
      livingCommerce.openCityCommerceModal('cities');
      appendChat('Abriendo panel de Negocios y Comercio de tus ciudades.');
    }
    return;
  }

  if (cmd === '/profesiones' || cmd === '/eras' || cmd === '/atlas') {
    if (livingCommerce) {
      document.exitPointerLock();
      livingCommerce.openCityCommerceModal('professions');
      appendChat('Abriendo Atlas de las 12 Profesiones y su evolución en 4 Eras.');
    }
    return;
  }

  if (cmd === '/nubes') {
    const st = sky && sky.getCloudStatus ? sky.getCloudStatus() : null;
    if (!st) {
      appendChat('Sistema de nubes procedurales aún inicializándose.');
      return;
    }
    const lt = st.lunarTide;
    const sunName = st.sunset ? st.sunset.name : 'Dorado';
    appendChat(
      `Nubes: ${st.cloudType} · Estación: ${st.seasonName} · Luna: Día ${lt.lunarDayDisplay}/28 (${lt.lunarPhaseName}) · ${lt.tideLabel} · Paleta: ${sunName} (cobertura ${Math.round(st.coverage * 100)}%).`
    );
    return;
  }

  if (cmd === '/alma' || cmd === '/miztli' || cmd === '/cronica') {
    if (!soulSystem) {
      appendChat('La Crónica de «El tiempo que falta» aún no está lista.');
      return;
    }
    document.exitPointerLock();
    soulSystem.openModal('miztli');
    appendChat('Abriendo Crónica de «El tiempo que falta» y memoria de Miztli (tecla 9).');
    return;
  }

  if (cmd === '/forja' || cmd === '/economia' || cmd === '/mercado' || cmd === '/herrero' || cmd === '/mecanico' || cmd === '/territorios' || cmd === '/regiones' || cmd === '/sociedad' || cmd === '/barrios' || cmd === '/gremio' || cmd === '/mmo' || cmd === '/servidor' || cmd === '/p2p') {
    if (!coreEconomy) {
      appendChat('El Núcleo Económico aún no está listo.');
      return;
    }
    document.exitPointerLock();
    const tab = (cmd === '/mmo' || cmd === '/servidor' || cmd === '/p2p')
      ? 'mundo'
      : ((cmd === '/sociedad' || cmd === '/barrios' || cmd === '/gremio')
        ? 'sociedad'
        : ((cmd === '/territorios' || cmd === '/regiones')
          ? 'territorios'
          : (cmd === '/mercado' ? 'mercado' : (cmd === '/mecanico' ? 'mecanico' : 'herrero'))));
    coreEconomy.openModal(tab);
    appendChat('Abriendo Núcleo Económico y Mundo Compartido (tecla 7).');
    return;
  }

  if (cmd === '/ropa' || cmd === '/boutique') {
    if (!clothingShops || !clothingShops.shops.length) {
      appendChat('Las 5 tiendas de ropa aún se están cargando.');
      return;
    }
    const idxArg = parseInt(parts[1], 10);
    if (Number.isFinite(idxArg) && idxArg >= 1 && idxArg <= clothingShops.shops.length) {
      const sh = clothingShops.shops[idxArg - 1];
      player.x = sh.x; player.z = sh.z + 7.5;
      player.y = (world.getGround ? world.getGround(player.x, player.z, 4) : terrain.heightAt(player.x, player.z)) + 0.35;
      if (player.group) player.group.position.set(player.x, player.y, player.z);
      world.update({ x: player.x, z: player.z });
      appendChat(`Teletransportado a ${sh.name}. Pulsa E para probarte ropa.`);
    } else {
      const list = clothingShops.shops.map((s, i) => `${i + 1}) ${s.name}`).join(' | ');
      appendChat(`5 Tiendas de Ropa en Hikland: ${list}. Usa /ropa 1..5 para ir.`);
    }
    return;
  }

  if (cmd === '/economia' || cmd === '/flete' || cmd === '/claudicar') {
    if (!circularEconomy) {
      appendChat('El sistema de Economía Circular aún no está listo.');
      return;
    }
    document.exitPointerLock();
    if (cmd === '/claudicar') {
      circularEconomy.openModal('report');
      appendChat('Abriendo panel de Claudicación e Informe de Comercio y Sociedad.');
    } else {
      circularEconomy.openModal('contracts');
      appendChat('Abriendo Logística de Economía Circular (Decenio de 10 Años).');
    }
    return;
  }

  if (cmd === '/taller') {
    if (!vehicleWorkshop) {
      appendChat('El Taller Hikland aún no está listo.');
      return;
    }
    const sub = (parts[1] || '').toLowerCase();
    if (sub === 'abrir') {
      document.exitPointerLock();
      vehicleWorkshop.openModal();
      appendChat('Abriendo Taller Hikland (12 vehículos y personalización).');
    } else {
      player.x = vehicleWorkshop.position.x;
      player.z = vehicleWorkshop.position.z + 7.2;
      player.y = (world.getGround ? world.getGround(player.x, player.z, 4) : terrain.heightAt(player.x, player.z)) + 0.35;
      player.velY = 0; player.onGround = true;
      if (player.group) player.group.position.set(player.x, player.y, player.z);
      world.update({ x: player.x, z: player.z });
      appendChat('Has llegado al Taller Hikland. Pulsa E para ver vehículos, personalizar color/rines/calaveras o desbloquear nuevos.');
    }
    return;
  }

  if (cmd === '/atardecer' || cmd === '/iridiscente') {
    const rawArg = (parts[1] || '').toLowerCase();
    if (!rawArg) {
      const names = SUNSET_PALETTES.map((p, i) => `${i}:${p.id}`).join(', ');
      appendChat(`Paletas de atardecer/iridiscencia: ${names}. Usa /atardecer <nombre|0-5|auto> (salta directo a la hora dorada).`);
      return;
    }
    if (rawArg === 'auto') {
      state.sunsetOverride = null;
      if (sky && sky.setSunsetOverride) sky.setSunsetOverride(null);
      appendChat('Paletas de atardecer devueltas a rotación automática por día, estación y ciclo lunar.');
      return;
    }
    const match = /^\d+$/.test(rawArg)
      ? SUNSET_PALETTES[((Number(rawArg) % SUNSET_PALETTES.length) + SUNSET_PALETTES.length) % SUNSET_PALETTES.length]
      : SUNSET_PALETTES.find((p) => p.id === rawArg);
    if (!match) {
      appendChat('Paleta no reconocida. Opciones: dorado, flamingo, amatista, volcanico, opalo, aurora o auto.');
      return;
    }
    state.sunsetOverride = match.id;
    if (sky && sky.setSunsetOverride) sky.setSunsetOverride(match.id);
    if (state.dayTime < 0.64 || state.dayTime > 0.78) {
      state.dayTime = 0.725;
    }
    appendChat(`Atardecer activo: ${match.name} · mira hacia el Sol para ver la iridiscencia y los rayos atravesando las nubes.`);
    return;
  }

  if (cmd === '/marea') {
    const mode = (parts[1] || '').toLowerCase();
    if (mode === 'alta' || mode === 'baja') {
      state.tideOverride = mode;
      if (sky && sky.setTideOverride) sky.setTideOverride(mode);
      appendChat(`Marea fijada en MAREA ${mode.toUpperCase()}. Las nubes procedurales se adaptarán ahora.`);
    } else {
      state.tideOverride = null;
      if (sky && sky.setTideOverride) sky.setTideOverride(null);
      appendChat('Marea devuelta al ciclo lunar automático de 28 días.');
    }
    return;
  }

  if (cmd === '/luna') {
    const d = Number(parts[1]);
    if (!Number.isFinite(d)) {
      const lt = state.lunarTide;
      appendChat(lt
        ? `Ciclo lunar: Día ${lt.lunarDayDisplay}/28 · ${lt.lunarPhaseName} · ${lt.tideLabel}. Usa /luna <0-28> para cambiar de día.`
        : 'Usa /luna <0-28> (ej. /luna 0 Luna Nueva, /luna 7 Cuarto Creciente, /luna 14 Luna Llena).');
      return;
    }
    const targetDay = ((d % 28) + 28) % 28;
    const baseDay = ((state.dayIndex + state.dayTime) % 28 + 28) % 28;
    state.lunarDayOffset = targetDay - baseDay;
    if (sky && sky.setLunarDayOffset) sky.setLunarDayOffset(state.lunarDayOffset);
    appendChat(`Ciclo lunar ajustado al día ${Math.floor(targetDay) + 1}/28. Usa /nubes para ver el clima y marea actual.`);
    return;
  }

  if (cmd === '/help') {
    appendChat('/taller [abrir]  viaja al Taller físico Hikland (12 vehículos, rines y calaveras)');
    appendChat('/atardecer [dorado|flamingo|amatista|volcanico|opalo|aurora|auto]  cambia paleta de atardecer iridiscente y rayos');
    appendChat('/nubes  muestra tipo de nubes procedurales, estación, luna (28 días) y marea');
    appendChat('/luna <0-28>  salta a un día del ciclo lunar de 28 días (0 Nueva, 14 Llena)');
    appendChat('/marea alta|baja|auto  prueba marea alta, marea baja o ciclo lunar automático');
    appendChat('/profesiones  abre el Atlas de las 12 Profesiones y su evolución en 4 Eras');
    appendChat('/negocios  abre el panel de negocios personalizados por ciudad');
    appendChat('/cine [on|off|guias]  abre o controla el Director Estético Áureo (φ) y fractales');
    appendChat('/minerales  abre el registro de minerales descubiertos');
    appendChat('/serpientes  viaja al desierto con serpientes del Rally');
    appendChat('/focas  viaja a la zona nevada con focas del Rally');
    appendChat('/muelle  viaja al Muelle de Ensenarua con barcos');
    appendChat('/playa  viaja a Playa Hermosa con palapas y olas de mar');
    appendChat('/ciudad  viaja al centro de la Ciudad de G. De la Unión');
    appendChat('/catastro  abre el Catastro Ciudadano de edificios y villas');
    appendChat('/exo  viaja al pedestal del Exoesqueleto en G. De la Unión');
    appendChat('/imprevisto [tormenta|barrera|sistema]  prueba el Bucle de Resiliencia');
    appendChat('/flywme 1  activa el modo vuelo');
    appendChat('/flywme 0  desactiva el modo vuelo');
    appendChat('/runaway  activa/desactiva sprint infinito');
    appendChat('/callofgaia ice|hot|flower|sunset  cambia la estacion');
    appendChat('/krono at 0000  salta a medianoche');
    appendChat('/krono at 1200  salta a mediodia');
    appendChat('/krono is stop  detiene el tiempo');
    appendChat('/krono is play  reanuda el tiempo');
    appendChat('/help  muestra esta ayuda');
    appendChat('/status  muestra tu estado');
    return;
  }

  if (cmd === '/status') {
    appendChat(`Modo: ${state.mode} | Vuelo: ${state.flyMode ? 'SI' : 'NO'} | Runaway: ${state.runaway ? 'SI' : 'NO'} | Zona: ${state.currentZone} | HP: ${Math.round(player.hp)}`);
    return;
  }

  appendChat('Comando desconocido: ' + cmd);
  showClueToast('Comando desconocido', 'Usa /help para ver la lista.');
}

function setFlyMode(enabled) {
  if (enabled && state.mode !== 'foot') {
    showClueToast('Vuelo', 'Baja del vehiculo para activar el vuelo.');
    appendChat('Sistema: baja del vehiculo para volar.');
    return;
  }
  state.flyMode = !!enabled;
  syncFlyIndicator();
  if (graphics) graphics.setPressure(state.flyMode);
  if (state.flyMode) {
    if (world) world.viewRadius = Math.max(2, Math.min(world.viewRadius, 3));
    player.parachuteActive = false;
    if (parachute) parachute.stow();
    if (grapple) grapple.release();
    player.y += 1.2;
    player.velY = 0;
    player.onGround = false;
    state.playerMotion = 'fly';
    showClueToast('Vuelo activado', 'Espacio subir, Ctrl bajar, Shift boost.');
    appendChat('Sistema: vuelo activado.');
  } else {
    if (world) world.viewRadius = viewConfigFor(state.graphics).viewRadius;
    player.velY = 0;
    state.playerMotion = player.onGround ? 'idle' : 'fall';
    showClueToast('Vuelo desactivado', 'La gravedad vuelve a actuar.');
    appendChat('Sistema: vuelo desactivado.');
  }
}

// ---------- GAME LOOP ----------
function renderViewmodel(dt, now) {
  if (!viewmodel || !state.started) return;
  if (!COMBAT_ENABLED) { viewmodel.setVisible(false); return; }
  const paused = $('pause').classList.contains('show')
    || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen
    || state.inventoryOpen || state.codexOpen || state.galleryOpen
    || state.realEstateOpen || state.collectionsOpen || state.musicShopOpen || state.shopOpen;
  const visible = state.firstPerson
    && state.mode === 'foot'
    && !state.photoMode
    && state.nahual === 'none'
    && !state.dialogueState
    && !state.buildMode
    && !paused;
  viewmodel.setVisible(visible);
  if (!visible) return;

  const aspect = camera.aspect || 1;
  viewmodel.camera.aspect = aspect;
  viewmodel.camera.fov = aspect < 1 ? 72 : 55;
  viewmodel.camera.updateProjectionMatrix();
  viewmodel.setWeapon(player.loadout.currentId);
  viewmodel.update(dt, now, {
    aiming: !!state.aiming,
    crouch: !!player.crouch,
    speed: state.playerMotionSpeed || 0
  });

  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(viewmodel.scene, viewmodel.camera);
  renderer.autoClear = true;
}

function loop(external = false) {
  const isExternal = external === true;
  if (!isExternal) {
    requestAnimationFrame(loop);
    state.rafLastAt = performance.now();
  }
  const now = performance.now();
  const limit = state.graphics ? Number(state.graphics.fpsLimit) : 0;
  if (limit > 0 && now - state.lastFrameAt < 1000 / limit) return;
  state.lastFrameAt = now;
  const dt = isExternal
    ? Math.min(0.1, Math.max(0.02, (now - (state.bgLastAt || now)) / 1000))
    : Math.min(clock.getDelta(), 0.05);
  if (isExternal) state.bgLastAt = now;
  if (!state.started) {
    if (graphics) graphics.render(scene, camera);
    else if (renderer && scene && camera) renderer.render(scene, camera);
    return;
  }
  if (state.mode === 'drive' && vehicles
    && (!vehicles.active || !vehicles.active.group || !vehicles.active.group.parent)) {
    recoverFromMissingVehicle('El vehículo se perdió; vuelves a pie.');
  }

  if (perfTracer) {
    perfTracer.setScene(scene, camera);
    perfTracer.beginFrame();
  }
  updateDayNight(dt);
  updateAmbientSystems(dt);
  animateLandmarks();
  if (perfTracer) perfTracer.mark('ambient');
  if (gamepad) state.gp = gamepad.poll();
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  state.damageCooldown = Math.max(0, state.damageCooldown - dt);
  if (state.reloadTimer > 0) {
    state.reloadTimer -= dt;
    if (state.reloadTimer <= 0) finishReload();
  }

  const mapAuto = state.mapOpen && state.autopilotActive;
  const paused = $('pause').classList.contains('show') || state.journalOpen || !!(resilienceLoop && resilienceLoop.opened) || !!(citizenMarket && citizenMarket.opened) || state.chatOpen || (state.mapOpen && !mapAuto) || state.controlsOpen || state.inventoryOpen || state.codexOpen || state.galleryOpen || state.realEstateOpen || state.collectionsOpen || state.musicShopOpen || state.shopOpen;
  maybeAutoOpenTutorial();
  updateTutorialVisibility();
  updateTouchControls();
  if (state.playerMotionSpeed > 0.5) {
    completeTutorialStep('move');
    adventureFlag('av1_moved', 'Miztli: Bien. El primer paso siempre despierta algo.');
  }
  const gp = state.gp && state.gp.connected ? state.gp : null;
  if (gp) {
    if (state.galleryOpen) {
      if (gp.justPressed.gallery || gp.justPressed.pause) closeGallery();
    } else if (state.photoMode) {
      if (gp.justPressed.photo || gp.justPressed.pause) togglePhotoMode(false);
      else if (gp.justPressed.fire) capturePhoto();
      const zoomDir = (gp.buttons.zoomOut ? 1 : 0) - (gp.buttons.zoomIn ? 1 : 0);
      if (zoomDir !== 0) adjustPhotoFov(zoomDir * 32 * dt);
    } else if (!state.inventoryOpen && !state.mapOpen && !state.journalOpen && !state.codexOpen && !state.chatOpen && !$('pause').classList.contains('show')) {
      // Mostrar/ocultar la guia con el boton de golpe (B/Circulo) a pie.
      if (gp.justPressed.melee && state.mode === 'foot' && !state.dialogueState && !state.buildMode) toggleTutorial();
      if (gp.justPressed.photo) togglePhotoMode();
      if (gp.justPressed.gallery) toggleGallery();
      if (gp.justPressed.torch) useTorch();
      const recDown = !!(gp.buttons && gp.buttons.record);
      if (recDown && !state.recPadHeld) { state.recPadHeld = true; startRecording(); }
      if (!recDown && state.recPadHeld) { state.recPadHeld = false; stopRecording(); }
    }
  }
  if (state.inventoryOpen && gp && gp.justPressed.pause) {
    closeInventory();
    return;
  }
  if (!paused && gp && state.mode !== 'talk') {
    const sens = gp.settings.lookSensitivity;
    const limits = cameraPitchLimits();
    cam.yaw += gp.lookX * sens * dt * LOOK_X_SIGN;
    cam.pitch = clamp(cam.pitch + gp.lookY * sens * dt, limits.min, limits.max);
    if (Math.abs(gp.lookX) > 0.05 || Math.abs(gp.lookY) > 0.05) state.lastLookAt = performance.now();
  }
  if (!paused && state.touchControlsActive && state.mode !== 'talk') {
    const touchSens = 2.35;
    const limits = cameraPitchLimits();
    cam.yaw += state.touchLookX * touchSens * dt * LOOK_X_SIGN;
    cam.pitch = clamp(cam.pitch + state.touchLookY * touchSens * dt, limits.min, limits.max);
    if (Math.abs(state.touchLookX) + Math.abs(state.touchLookY) > 0.05) state.lastLookAt = performance.now();
  }
  if (state.mode === 'foot') {
    state.aiming = !!(state.nahual === 'none' && (state.mouseAiming || state.touchAiming || (gp && gp.buttons.aim)));
  } else if (state.mode !== 'talk') {
    state.aiming = false;
  }
  if (!paused && state.touchControlsActive && state.touchFire && !state.photoMode) fireWeapon();

  const wasOnGround = player.onGround;
  if (!paused && !state.respawning) {
    if (state.mode === 'foot' || state.mode === 'talk') updatePlayerOnFoot(dt);
    if (state.mode === 'foot') updateAimState();

    if (gp) {
      // Diálogos con lore: continuar con A (si no hay elecciones abiertas)
      if (state.dialogueState && gp.justPressed.jump && !(uiNav && uiNav.isOpenFor($('dialogue-choices')))) {
        advanceDialogue();
      }
      if (gp.justPressed.jump && state.mode === 'foot' && grapple && grapple.attached) {
        grapple.release();
        player.velY = 0;
      }
      if (gp.justPressed.jump && state.mode === 'foot' && !wasOnGround && !player.onGround) deployParachute();
      // Mando: mantener Y/Triangle para entrar o salir del modo carretera.
      if (state.mode === 'foot' && !state.dialogueState) {
        if (gp.buttons.reload) {
          if (!state.gpBuildHoldStart) state.gpBuildHoldStart = performance.now();
          state.gpBuildHold = (performance.now() - state.gpBuildHoldStart) / 1000;
          if (state.gpBuildHold > 0.5 && !state.gpBuildHoldFired) {
            state.gpBuildHoldFired = true;
            toggleBuildMode();
          }
        } else {
          state.gpBuildHold = 0;
          state.gpBuildHoldStart = 0;
          state.gpBuildHoldFired = false;
        }
      } else {
        state.gpBuildHold = 0;
        state.gpBuildHoldStart = 0;
        state.gpBuildHoldFired = false;
      }
      // Mantener View/Back 0.5 s alterna camara; toque corto abre bitacora.
      if (gp.buttons.journal) {
        if (!state.gpCameraHoldStart) state.gpCameraHoldStart = performance.now();
        if (performance.now() - state.gpCameraHoldStart > 500 && !state.gpCameraHoldFired) {
          state.gpCameraHoldFired = true;
          toggleFirstPerson();
        }
      } else {
        if (state.gpCameraHoldStart && !state.gpCameraHoldFired
          && performance.now() - state.gpCameraHoldStart < 500) {
          toggleJournal();
        }
        state.gpCameraHoldStart = 0;
        state.gpCameraHoldFired = false;
      }
      if (state.buildMode && state.mode === 'foot') {
        if (gp.justPressed.fire) handleBuildClick();
        if (gp.justPressed.weaponNext) cycleBuildClass(1);
        if (gp.justPressed.weaponPrev) cycleBuildClass(-1);
        if (gp.justPressed.exitVehicle) {
          if (state.buildStart) cancelBuildStart();
          else toggleBuildMode(false);
        }
      }
      if (gp.justPressed.interact) interact();
      if (gp.justPressed.reload && !state.buildMode) reloadWeapon();
      if (gp.justPressed.refuel) tryRefuel();
      // B queda libre para frenar/retroceder: se sale del vehiculo con X (interact)
      if (gp.justPressed.pause) document.exitPointerLock();
      if (gp.justPressed.weaponNext && state.mode === 'foot' && !state.buildMode) switchPlayerWeapon('next');
      if (gp.justPressed.weaponPrev && state.mode === 'foot' && !state.buildMode) switchPlayerWeapon('prev');
    }

    if (state.mode === 'drive' && vehicles.active) {
      // Acelerar: Espacio / W / boton salto (A) / tactil. Frenar y retroceder: F / S / boton golpe (B) / tactil.
      let touchThrottle = 0;
      if (state.touchControlsActive) {
        if (state.touchAccel || state.touchJump) touchThrottle = 1;
        else if (Math.abs(state.touchMoveY || 0) > 0.12) touchThrottle = Math.max(-1, Math.min(1, state.touchMoveY));
        if (state.touchBrake) touchThrottle = -1;
      }
      const touchSteer = state.touchControlsActive ? (state.touchMoveX || 0) : 0;
      const accel = !!keys.Space || !!keys.KeyW || !!(gp && gp.buttons.jump) || touchThrottle > 0.12;
      const reverse = !!keys.KeyF || !!keys.KeyS || !!(gp && gp.buttons.melee) || touchThrottle < -0.12;
      let throttle = (accel ? 1 : 0) - (reverse ? 1 : 0);
      if (touchThrottle !== 0) throttle = touchThrottle;
      let steer = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (gp ? gp.moveX : 0) + touchSteer;
      let brakeInput = !!(keys.ControlLeft || keys.ControlRight || (gp && gp.buttons.handbrake));
      let turboInput = !!(keys.ShiftLeft || keys.ShiftRight || (gp && gp.buttons.sprint));
      let ascendInput = !!(keys.Space || (gp && gp.buttons.jump) || state.touchJump);
      let descendInput = !!(keys.ControlLeft || keys.ControlRight || (gp && gp.buttons.handbrake) || state.touchBrake);
      if (state.autopilotActive) {
        const manual = accel || reverse || keys.KeyD || keys.KeyA
          || keys.ControlLeft || keys.ControlRight || keys.ShiftLeft || keys.ShiftRight
          || (state.touchControlsActive && (state.touchAccel || state.touchBrake || state.touchJump
            || Math.abs(state.touchMoveX) > 0.2 || Math.abs(state.touchMoveY) > 0.2))
          || (gp && (Math.abs(gp.moveX) > 0.2 || gp.buttons.jump || gp.buttons.melee || gp.buttons.handbrake));
        if (manual) {
          stopAutopilot('manual');
        } else if (!state.waypoint) {
          stopAutopilot('manual');
        } else {
          const car = vehicles.active;
          const dx = state.waypoint.x - car.x;
          const dz = state.waypoint.z - car.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 12) {
            stopAutopilot('arrived');
            throttle = 0;
            steer = 0;
            brakeInput = true;
          } else {
            let tx = state.waypoint.x;
            let tz = state.waypoint.z;
            if (dist > 80 && !car.flight && !car.water && typeof nearestRoadPoint === 'function') {
              const rp = nearestRoadPoint(tx, tz);
              if (rp) { tx = rp.x; tz = rp.z; }
            }
            const desired = Math.atan2(tx - car.x, tz - car.z);
            let heading = desired;
            const halfW = (car.width ? car.width * 0.5 : 1.2) + 0.5;
            const blockedAhead = !car.flight && !car.water
              && autoVehicleBlocked(car.x, car.z, car.angle, 5.5, halfW);
            if (blockedAhead) {
              const leftClear = !autoVehicleBlocked(car.x, car.z, car.angle - 0.55, 5, halfW);
              const rightClear = !autoVehicleBlocked(car.x, car.z, car.angle + 0.55, 5, halfW);
              let turn;
              if (leftClear && !rightClear) turn = -0.55;
              else if (rightClear && !leftClear) turn = 0.55;
              else if (leftClear && rightClear) turn = (state.autopilotSide || 1) * 0.55;
              else turn = (state.autopilotSide || 1) * 0.95;
              heading = car.angle + turn;
              if (Math.abs(turn) > 0.01) state.autopilotSide = Math.sign(turn) || state.autopilotSide || 1;
            }
            let diff = heading - car.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            steer = clamp(-diff * 1.6, -1, 1);
            throttle = blockedAhead ? 0.5 : 1;
            if (!blockedAhead) {
              if (Math.abs(diff) > 1.0) throttle = 0.25;
              else if (Math.abs(diff) > 0.5) throttle = 0.55;
              else if (Math.abs(diff) > 0.25) throttle = 0.8;
              if (dist < 18) throttle = 0.6;
            }
            brakeInput = false;
            turboInput = false;
            ascendInput = false;
            descendInput = false;
            if (state.autoRecoverUntil && performance.now() < state.autoRecoverUntil) {
              throttle = -0.7;
              steer = clamp(steer + (state.autopilotSide || 1) * 0.4, -1, 1);
              brakeInput = false;
            } else if (state.autoRecoverUntil) {
              state.autoRecoverUntil = 0;
            }
            if ((state.carStuck || 0) > 1.8) {
              if ((state.autoRetries || 0) >= 3) {
                stopAutopilot('stuck');
                throttle = 0;
                brakeInput = true;
              } else if (!state.autoRecoverUntil) {
                state.autoRetries = (state.autoRetries || 0) + 1;
                state.autoRecoverUntil = performance.now() + 950;
              }
            }
          }
        }
      }
      vehicles.update(dt, {
        throttle: clamp(throttle, -1, 1),
        steer: clamp(steer, -1, 1),
        brake: brakeInput,
        turbo: turboInput,
        ascend: ascendInput,
        descend: descendInput
      }, world, performance.now(), {
        advanced: true,
        onPartDamage: (car, res, kind, sev) => {
          if (vehicleFx) {
            vehicleFx.emitSparks(car.x, (car.y || 0) + 0.6, car.z, Math.min(18, 6 + Math.round(sev * 0.6)), 8 + sev * 0.35);
            if ((res.detached && res.detached.length) || sev > 13) {
              const cnt = Math.max(2, (res.detached ? res.detached.length * 2 : 2));
              vehicleFx.emitDebris(car.x, (car.y || 0) + 0.6, car.z, cnt, car.params && car.params.color, car.groundY || 0, 8 + sev * 0.25);
            }
          }
          const vid = (car.params && (car.params.presetId || car.params.id)) || (car.preset && car.preset.id);
          if (vehicleWorkshop && vid && vehicleWorkshop.syncVehicleWear) vehicleWorkshop.syncVehicleWear(vid, car.parts);
          if (res.critical && !car._fireToastShown) {
            car._fireToastShown = true;
            showClueToast('🔥 ¡MOTOR EN LLAMAS!', '¡Sal del vehículo con E antes de que explote! Repáralo en el Taller.');
          }
        },
        onExplode: (car) => {
          if (vehicleFx) {
            vehicleFx.emitExplosion(car.x, car.y || 0, car.z, (car.params && car.params.color) || '#e63946', car.groundY || 0);
          }
          const vid = (car.params && (car.params.presetId || car.params.id)) || (car.preset && car.preset.id);
          if (vehicleWorkshop && vid && vehicleWorkshop.syncVehicleWear) vehicleWorkshop.syncVehicleWear(vid, car.parts);
          if (vehicles && vehicles.active === car) {
            exitVehicle();
            player.x += Math.cos(car.angle || 0) * 2.4;
            player.z -= Math.sin(car.angle || 0) * 2.4;
          }
          showClueToast('💥 ¡VEHÍCULO DESTRUIDO!', 'El vehículo explotó por daño acumulado. Acércate al Taller Hikland para repararlo o sacar otro.');
        }
      });
      if (vehicleFx && vehicles && vehicles.active) vehicleFx.updateCarTelemetry(vehicles.active, dt);
      state.audioThrottle = throttle;
      state.audioBrake = brakeInput;
      keepCarOutOfSea();
      // Deteccion de atasco: acelerando pero sin avanzar durante varios segundos
      state.carStuck = (Math.abs(vehicles.active.speed) < 0.5 && throttle > 0 && vehicles.active.onGround)
        ? (state.carStuck || 0) + dt
        : 0;
    }
    updateEnemies(dt);
    updateNpcAi(dt);
    updatePolice(dt);
    updatePatrols(dt);
    updatePolicePlane(dt);
    updateWanted(dt);
  }

  updateSafePoints(dt);
  if (!paused) updateRescue(dt);
  updateRespawnFx(dt);
  if (vehicleFx && !paused) vehicleFx.update(dt);
  // Aplicar suavizado exponencial residual del mouse para movimiento de cámara fluido
  if (state._lookPendingX || state._lookPendingY) {
    const smoothK = 1 - Math.exp(-16 * Math.min(dt, 0.05));
    const sx = (state._lookPendingX || 0) * smoothK;
    const sy = (state._lookPendingY || 0) * smoothK;
    const limits = cameraPitchLimits();
    cam.yaw += sx;
    cam.pitch = clamp(cam.pitch + sy, limits.min, limits.max);
    state._lookPendingX = (state._lookPendingX || 0) - sx;
    state._lookPendingY = (state._lookPendingY || 0) - sy;
    if (Math.abs(state._lookPendingX) < 1e-5) state._lookPendingX = 0;
    if (Math.abs(state._lookPendingY) < 1e-5) state._lookPendingY = 0;
  }
  if (perfTracer) perfTracer.mark('vehicles');
  if (trafficSystem && !paused) {
    const tfX = state.mode === 'drive' && vehicles && vehicles.active ? vehicles.active.x : player.x;
    const tfZ = state.mode === 'drive' && vehicles && vehicles.active ? vehicles.active.z : player.z;
    trafficSystem.update(dt, { x: tfX, z: tfZ });
  }
  if (perfTracer) perfTracer.mark('traffic');
  if (crowd) crowd.update(dt, { x: player.x, z: player.z }, state.dialogueTarget);
  if (perfTracer) perfTracer.mark('crowd');
  if (state.mode === 'talk' && state.dialogueTarget) updateTalkActors(dt);
  if (loreArtifacts) loreArtifacts.update(dt, { x: player.x, y: player.y, z: player.z });
  updateMissionArrow();

  const streamFocus = (houseInterior && houseInterior.active && houseInterior.returnPos)
    ? { x: houseInterior.returnPos.x, z: houseInterior.returnPos.z }
    : { x: state.mode === 'drive' && vehicles.active ? vehicles.active.x : player.x, z: state.mode === 'drive' && vehicles.active ? vehicles.active.z : player.z };
  world.update(streamFocus);
  if (perfTracer) perfTracer.mark('world');
  if (terracedRidge) terracedRidge.update(dt);
  if (principadoExpansion) principadoExpansion.update(dt);
  const focusX = state.mode === 'drive' && vehicles.active ? vehicles.active.x : player.x;
  const focusY = state.mode === 'drive' && vehicles.active ? vehicles.active.group.position.y + 1 : player.y;
  const focusZ = state.mode === 'drive' && vehicles.active ? vehicles.active.z : player.z;
  if (mountainRanges) mountainRanges.update(dt, { x: focusX, z: focusZ });
  if (mineralSystem) mineralSystem.update(dt, { x: focusX, z: focusZ });
  if (rallyFauna && !paused) rallyFauna.update(dt, { x: focusX, z: focusZ });
  if (ensenaruaCoast) {
    const pilotInput = activeBoat && !paused ? {
      forward: !!(controls && (controls.keys.has('KeyW') || controls.keys.has('ArrowUp'))),
      back: !!(controls && (controls.keys.has('KeyS') || controls.keys.has('ArrowDown'))),
      left: !!(controls && (controls.keys.has('KeyA') || controls.keys.has('ArrowLeft'))),
      right: !!(controls && (controls.keys.has('KeyD') || controls.keys.has('ArrowRight')))
    } : null;
    ensenaruaCoast.update(dt, { x: focusX, z: focusZ }, pilotInput);
    if (activeBoat) {
      player.x = activeBoat.x;
      player.z = activeBoat.z;
      player.y = activeBoat.group.position.y + 1.35;
      player.vy = 0;
      player.yaw = activeBoat.ry;
      player.onGround = true;
    }
  }
  if (wildlife && !paused) {
    const wildlifeNight = state.dayTime < 0.22 || state.dayTime >= 0.78;
    wildlife.update(dt, { x: focusX, y: focusY, z: focusZ }, wildlifeNight);
  }
  if (vehicles) {
    const lowPerf = !!(perf && perf.avgFps > 0 && perf.avgFps < 38);
    vehicles.updateLOD({ x: focusX, z: focusZ }, performance.now(),
      lowPerf ? { fullDistance: 14, cullDistance: 110 } : undefined);
    vehicles.updateLights(1 - clamp(state.dayFactor || 0, 0, 1));
  }
  if (player.meleeCooldown > 0) player.meleeCooldown = Math.max(0, player.meleeCooldown - dt);
  if (player.kickCooldown > 0) player.kickCooldown = Math.max(0, player.kickCooldown - dt);
  if (player.attackPoseT > 0) player.attackPoseT = Math.max(0, player.attackPoseT - dt);
  if (ammoSystem) ammoSystem.update(dt, { x: focusX, y: focusY, z: focusZ });
  if (roofLoot) roofLoot.update(dt, performance.now(), player);
  if (houseAuras) houseAuras.update(dt);
  if (houseInterior && houseInterior.active) houseInterior.update(dt, player);
  if (cruiseInterior && cruiseInterior.active) {
    cruiseInterior.update(dt, player);
  } else if (cruiseInterior && cruiseInterior.setDoorPrompt && ensenaruaCoast && ensenaruaCoast.isNearCruiseDoor) {
    const nearCruise = ensenaruaCoast.isNearCruiseDoor(player.x, player.z, player.y);
    cruiseInterior.setDoorPrompt(nearCruise, () => cruiseInterior.enter(player, { x: 824, y: 8.95, z: -16.5, yaw: Math.PI }));
  }
  if (loftHouse) loftHouse.update(player);
  if (hiklandPillars && !paused) {
    const actor = state.mode === 'drive' && vehicles && vehicles.active
      ? { x: vehicles.active.x, y: vehicles.active.group.position.y, z: vehicles.active.z, yaw: vehicles.active.ry, onGround: false }
      : player;
    hiklandPillars.update(dt, actor);
  }
  if (enterpriseMarket && !paused) enterpriseMarket.update(dt);
  if (mexicanLore && !paused) mexicanLore.update(dt, player);
  if (ensenaruaCity && !paused) ensenaruaCity.update(dt);
  if (golemsCity && !paused) golemsCity.update(dt);
  if (zooAbundancia && !paused) zooAbundancia.update(dt, { x: focusX, z: focusZ });
  if (petFollowers) {
    const showPets = state.started && state.mode === 'foot' && !(houseInterior && houseInterior.active);
    petFollowers.update(dt, player, player.yaw, showPets);
  }
  if (citizenMarket && !paused) citizenMarket.update(dt, { x: focusX, z: focusZ });
  if (livingCommerce && !paused) livingCommerce.update(dt, { x: focusX, z: focusZ });
  if (vehicleWorkshop && !paused) vehicleWorkshop.update(dt);
  if (clothingShops && !paused) clothingShops.update(dt, { x: focusX, z: focusZ });
  if (circularEconomy) {
    circularEconomy.setHudVisible(state.started && !state.photoMode && state.mode !== 'menu');
    if (!paused) circularEconomy.update(dt);
  }
  if (coreEconomy && !paused) coreEconomy.update();
  if (livingTerritory && !paused) livingTerritory.update();
  if (petSystem) petSystem.update(dt, performance.now(), { photoMode: state.photoMode, cameraPos: camera.position });
  if (nahualGhosts) nahualGhosts.update(dt, performance.now());
  if (!paused) updateWildAnimalCapture(dt);
  if (petQuests) petQuests.update(dt);
  if (draccoinSystem) {
    draccoinSystem.update(dt);
    if (!paused) {
      const coin = draccoinSystem.collectNear(focusX, focusZ, player, 2.0);
      if (coin) {
        awardDraccoins(player, coin.value);
        showClueToast('Draccoin', '+' + coin.value + ' · total ' + player.draccoins);
        updateHUD();
      }
    }
  }
  if (batterySystem) {
    batterySystem.update(dt);
    if (!paused) batterySystem.collectNear(focusX, focusZ, player, 2.0);
  }
  if (gasCanSystem) {
    gasCanSystem.update(dt);
    if (!paused && state.mode === 'drive' && vehicles.active) {
      const car = vehicles.active;
      if (car.fuel < car.capacity - 0.5) gasCanSystem.collectNear(car.x, car.z, car, 3.6);
    } else if (!paused && state.mode === 'foot' && exoskeleton && exoskeleton.isEquipped) {
      if (exoskeleton.jetFuel < exoskeleton.jetFuelCapacity - 0.5) {
        const ground = world.getGround ? world.getGround(player.x, player.z, player.y) : player.y;
        if (Math.abs(player.y - ground) < 4.5) {
          gasCanSystem.collectNear(player.x, player.z, { isExoJet: true }, 3.4);
        }
      }
    }
  }
  if (hiddenGrapple) {
    hiddenGrapple.update(dt);
    if (!paused && !player.grappleOwned && hiddenGrapple.tryCollect(focusX, focusZ)) {
      grantGrapple(player);
      state.mapLandmarks = state.mapLandmarks.filter(lm => lm.id !== 'hidden_grapple');
      state.mapStaticCanvas = null;
      showClueToast('Gancho antiguo', 'Has desbloqueado el gancho. Apunta a una pared y pulsa E.');
      updateHUD();
    }
  }
  if (destructibles) destructibles.update(dt);
  if (sacredGarden) {
    sacredGarden.setPlayerPosition({ x: focusX, z: focusZ });
    sacredGarden.update(dt);
    if (!paused) sacredGarden.collectNear(focusX, focusZ, player, 2.0);
  }
  if (grapple) grapple.updateVisual({ x: player.x, y: player.y, z: player.z });
  if (parachute) parachute.update(dt, { x: player.x, y: player.y, z: player.z }, player.yaw);
  if (tracers) tracers.update(dt);
  updateNpcMarkers(dt);
  updateCamera(dt);
  if (state._ringCinema && camera) {
    const rc = state._ringCinema;
    rc.elapsed += dt;
    const p = Math.min(1, rc.elapsed / Math.max(0.5, rc.duration));
    const t = rc.target;
    // Órbita heroica lenta mirando hacia el Anillo Gigante 3D real mientras se ilumina y tambalea
    const ang = -0.36 + p * 0.72;
    const dist = 340 - p * 55;
    const cx = t.x + Math.sin(ang) * dist;
    const cz = t.z + Math.cos(ang) * dist;
    const cy = t.y - 42 + Math.sin(p * Math.PI) * 28;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 3.5));
    camera.lookAt(t.x, t.y, t.z);
  }
  if (observatory) observatory.update(dt, getAimDirection(), camera ? camera.far : 600);
  updateTelescopeUI();
  updatePrompt();
  const _hudNow = performance.now();
  if (_hudNow - (state._lastHudAt || 0) >= 100) {
    state._lastHudAt = _hudNow;
    updateHUD();
  }
  updateDashboard();
  if (perfTracer) perfTracer.mark('hud');
  updateMapSystem(_hudNow);
  if (perfTracer) perfTracer.mark('map');
  checkQuestProgress();

  if (state.mode === 'drive' && vehicles.active && isRiderVehicle(vehicles.active)) {
    if (player.group.parent !== vehicles.active.group) mountPlayerOnCar(vehicles.active);
    state.playerMotion = 'ride';
    state.playerMotionSpeed = Math.abs(vehicles.active.speed || 0);
  }
  if (player.characterApi && player.group && player.group.visible) {
    const poseState = player.attackPoseT > 0
      ? player.attackPose
      : (player.crouch && state.mode === 'foot' ? 'crouch' : state.playerMotion);
    player.characterApi.update(dt, {
      state: poseState,
      speed: state.playerMotionSpeed,
      aiming: state.aiming,
      fly: state.flyMode,
      weapon: !!player.weaponModels
    });
  }
  if (player.weaponHolder) {
    player.weaponHolder.visible = COMBAT_ENABLED && state.mode === 'foot'
      && !state.firstPerson && !state.photoMode && state.nahual === 'none';
  }
  updatePlayerWeaponModel();
  updateInstrumentAttachment(dt);
  if (itemEffects) {
    itemEffects.update(dt);
    const stealthNow = itemEffects.flag('stealth');
    if (stealthNow !== state._stealth) {
      state._stealth = stealthNow;
      applyPlayerVisibility();
    }
  }
  if (floraSystem) floraSystem.update(dt, currentEcologyEnv());
  if (anomalies) anomalies.update(dt, { dayFactor: state.dayFactor });
  if (exoskeleton) {
    exoskeleton.update(dt, { player, state });
    const specVig = $('spectral-vignette');
    if (specVig) specVig.classList.toggle('show', !!exoskeleton.spectralActive && !state.photoMode);
    if (!state.photoMode && renderer) {
      const spectral = exoskeleton.getSpectralCssFilter();
      const styleF = flatCartoonPack ? flatCartoonPack.getCssFilter() : '';
      const targetFilter = [styleF, spectral].filter(Boolean).join(' ');
      if (renderer.domElement.style.filter !== targetFilter) {
        renderer.domElement.style.filter = targetFilter;
      }
    }
    const exoStealth = !!(exoskeleton.spectralActive && exoskeleton.state.codeConfig.spectralBand === 'sigilo');
    if (exoStealth !== state._exoStealth) {
      state._exoStealth = exoStealth;
      applyPlayerVisibility();
    }
  }
  if (resilienceLoop && !paused) resilienceLoop.update(dt, { player, state });
  buffHudClock += dt;
  if (buffHudClock >= 0.4) { buffHudClock = 0; renderBuffBar(); updateExoHud(); }
  if (nahualGuide) {
    nahualGuide.update(dt, {
      state,
      vehicles,
      flying: !!(state.flyMode || (exoskeleton && exoskeleton.jetActive)),
      playingMusic: performance.now() < (state.lastMusicPlayedAt || 0) + 6000,
      flashlightOn: !!(flashlight && flashlight.isOn),
      aimDir: getAimDirection()
    });
  }
  if (soulSystem && !paused) {
    soulSystem.update(dt, { valleyPoint: { x: -420, z: 360 } });
    state._pulseCheckT = (state._pulseCheckT || 0) + dt;
    if (state._pulseCheckT >= 4.0) {
      state._pulseCheckT = 0;
      soulSystem.evaluateWorldPulse();
    }
    // Detección orgánica del prólogo: si el jugador mira al cielo/sol mientras está detenido en las 06:55
    if (soulSystem.isSunFrozenByPrologue() && state.started && state.mode === 'foot') {
      if (cam.pitch < -0.34) {
        state._skyLookTime = (state._skyLookTime || 0) + dt;
        if (state._skyLookTime >= 1.15) {
          soulSystem.markSunNoticed('sky');
          if (dialogue && !dialogue.hasFlag('hablo_vigia')) {
            dialogue.setFlag('hablo_vigia', true);
          }
          if (momentsOfWonder) momentsOfWonder.triggerSkyAwakening();
          advanceMiztliToNextMission(false);
          state._skyLookTime = 0;
        }
      } else {
        state._skyLookTime = Math.max(0, (state._skyLookTime || 0) - dt * 0.8);
      }
    }
  }
  updateAdventureProgress(dt);
  if (player.weaponRecoil > 0) {
    const armR = player.characterApi && player.characterApi.parts && player.characterApi.parts.armR;
    if (armR) armR.rotation.x -= player.weaponRecoil * 0.35;
    player.weaponRecoil = Math.max(0, player.weaponRecoil - dt * 7);
  }
  if (state.cyprex) {
    if (state.nahual !== 'none' && state.mode === 'drive') {
      applyNahual('none', 'No puedes conducir transformado.');
    } else if (state.nahual !== 'none' && !nahualIsNight()) {
      applyNahual('none', 'El nahual regresa al cuerpo al amanecer.');
    }
    if (nahualApi && nahualGroup) {
      nahualGroup.position.set(player.x, player.y, player.z);
      const targetRot = player.yaw;
      let diff = targetRot - nahualGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      nahualGroup.rotation.y += diff * Math.min(1, dt * 12);
      nahualApi.update(dt, {
        state: state.playerMotion,
        speed: state.playerMotionSpeed,
        aiming: false
      });
    }
    updateNahualHud();
  }

  updateAudioSfx(dt);
  if (playerRoads && playerRoads.update) playerRoads.update(dt);

  if (perfTracer) perfTracer.mark('systems');
  if (!isExternal) {
    const renderStart = performance.now();
    if (!state.renderContextLost) {
      try {
        if (goldenDirector) {
          goldenDirector.update(dt, { state, player, cam, vehicles, exoskeleton, terrain, focusX, focusY, focusZ, paused });
          goldenDirector.applyCameraFraming(camera);
        }
        if (graphics) graphics.render(scene, camera);
        else renderer.render(scene, camera);
        if (goldenDirector) goldenDirector.restoreCamera(camera);
        // Desactivado el re-render completo de espejos al conducir (duplicaba/triplicaba el costo de GPU cada frame)
  if (false && !state.graphics.comic && state.mode === 'drive' && vehicles.active) mirrors.render(scene, vehicles.active);
        renderViewmodel(dt, now);
        state.renderErrorShown = false;
      } catch (err) {
        if (goldenDirector) goldenDirector.restoreCamera(camera);
        console.error('[Hikland] Error de render:', err);
        if (!state.renderErrorShown) {
          state.renderErrorShown = true;
          showClueToast('Gráficos', 'Error de render. Si la vista queda congelada, reinicia la partida desde Pausa.');
        }
      }
    }
    if (perfTracer) {
      perfTracer.mark('render');
      const ri = renderer && renderer.info ? renderer.info : null;
      perfTracer.endFrame({
        mode: state.mode,
        calls: ri ? ri.render.calls : 0,
        triangles: ri ? ri.render.triangles : 0,
        geometries: ri ? ri.memory.geometries : 0,
        textures: ri ? ri.memory.textures : 0,
        chunks: world && world.chunks ? world.chunks.size : 0,
        cullDist: camera && camera.far ? Math.min(220, camera.far * 0.72) : 168,
        pos: `${Math.round(focusX)},${Math.round(focusZ)}`
      });
    }
    if (perf) {
      perf.frame(now);
      perf.markRender(performance.now() - renderStart);
      maybeAutoQuality();
    }
  }
}

function maybeAutoQuality() {
  if (!state.graphics.autoQuality || !state.started) return;
  const now = performance.now();
  if (graphics && typeof graphics.updateAutoQuality === 'function' && perfTracer) {
    const cpuEst = Math.max(0, (perfTracer.marks.systems || 0) + (perfTracer.marks.world || 0) + (perfTracer.marks.vehicles || 0));
    if (graphics.updateAutoQuality(perfTracer.msEma, cpuEst, now)) {
      state.autoQualityAt = now;
      return;
    }
    // Si aún hay margen para bajar resolución o el freno es de CPU, no degradar el perfil completo.
    if ((graphics.settings.resolution || 1) > 0.66) return;
  }
  if (now - state.autoQualityAt < 14000) return;
  if ($('pause').classList.contains('show') || state.controlsOpen) return;
  const profile = profileOf(state.graphics);
  if (perf.shouldLowerQuality && perf.shouldLowerQuality(24, 8) && profile !== 'low') {
    const next = profile === 'high' || profile === 'ultra' ? 'medium' : 'low';
    const nextSettings = {
      ...settingsForProfile(next),
      resolution: Math.max(0.88, settingsForProfile(next).resolution),
      showFps: state.graphics.showFps,
      autoQuality: true,
      fpsLimit: state.graphics.fpsLimit
    };
    applyGraphicsSettings(nextSettings);
    state.autoQualityAt = now;
    perf.resetStability();
    showClueToast('Calidad automática', 'Ajustando a ' + PROFILE_LABELS[next]);
  } else if (perf.avgFps > 58 && profile === 'low') {
    applyGraphicsSettings({ ...settingsForProfile('medium'), showFps: state.graphics.showFps, autoQuality: true, fpsLimit: state.graphics.fpsLimit });
    state.autoQualityAt = now;
    perf.resetStability();
    showClueToast('Calidad automática', 'Subiendo a Media');
  }
}

// ---------- MOVIMIENTO ----------
function updatePlayerOnFoot(dt) {
  state.playerInputF = 0;
  state.playerInputR = 0;
  if (state.galleryOpen) return;
  if (state.mode === 'talk') return;
  if ($('pause').classList.contains('show') || state.journalOpen || state.chatOpen) return;
  if (state.flyMode) { updateFlight(dt, { isExoJet: false }); return; }
  if (exoskeleton && exoskeleton.isEquipped && exoskeleton.jetFlightActive) {
    updateFlight(dt, { isExoJet: true });
    return;
  }

  if (hasGrapple() && grapple && grapple.attached) {
    const result = grapple.update(dt, { x: player.x, y: player.y, z: player.z });
    if (result) {
      player.x = result.x;
      player.y = result.y;
      player.z = result.z;
      const ground = world.getGround(player.x, player.z, player.y);
      if (player.y <= ground + 0.05) {
        player.y = ground;
        player.onGround = true;
        grapple.release();
      } else {
        player.onGround = false;
      }
      if (terrain && terrain.mapBounds) {
        const b = terrain.mapBounds;
        player.x = clamp(player.x, b.minX + 2, b.maxX - 2);
        player.z = clamp(player.z, b.minZ + 2, b.maxZ - 2);
      }
      player.velY = 0;
      state.playerMotion = 'fall';
      state.playerMotionSpeed = 0;
      if (player.group) {
        player.group.position.set(player.x, player.y, player.z);
        player.group.rotation.y = player.yaw;
      }
    }
    return;
  }

  const forward = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
  const right = new THREE.Vector3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
  let f = 0, r = 0;
  if (keys.KeyW) f += 1;
  if (keys.KeyS) f -= 1;
  if (keys.KeyD) r += 1;
  if (keys.KeyA) r -= 1;
  const gp = state.gp && state.gp.connected ? state.gp : null;
  if (gp) {
    f += -gp.moveY;
    r += gp.moveX;
  }
  if (state.touchControlsActive) {
    f += state.touchMoveY;
    r += state.touchMoveX;
  }
  state.playerInputF = f;
  state.playerInputR = r;

  if (state.autopilotActive) {
    const manual = keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.Space
      || (state.touchControlsActive && (Math.abs(state.touchMoveX) > 0.2 || Math.abs(state.touchMoveY) > 0.2))
      || (gp && (Math.abs(gp.moveX) > 0.2 || Math.abs(gp.moveY) > 0.2 || gp.buttons.jump));
    if (manual) {
      stopAutopilot('manual');
    } else if (!state.waypoint) {
      stopAutopilot('manual');
    } else {
      const dx = state.waypoint.x - player.x;
      const dz = state.waypoint.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4) {
        stopAutopilot('arrived');
        f = 0; r = 0;
      } else {
        const dirx = dx / dist;
        const dirz = dz / dist;
        const baseAngle = Math.atan2(dirx, dirz);
        const moveAngle = autoChooseDirection(baseAngle);
        const mvx = Math.sin(moveAngle);
        const mvz = Math.cos(moveAngle);
        f = mvx * Math.sin(cam.yaw) + mvz * Math.cos(cam.yaw);
        r = mvx * -Math.cos(cam.yaw) + mvz * Math.sin(cam.yaw);
        player.yaw = Math.atan2(mvx, mvz);
        if (state.autopilotLastDist - dist < 0.08) state.autopilotStuck += dt;
        else state.autopilotStuck = 0;
        state.autopilotLastDist = dist;
        if (state.autopilotStuck > 2.5 && player.onGround) {
          player.velY = 6.2;
          player.onGround = false;
          state.autopilotStuck = 0;
        } else if (state.autopilotStuck > 6) {
          stopAutopilot('stuck');
          f = 0; r = 0;
        }
      }
    }
  }

  const jumpHeld = keys.Space || state.touchJump || (gp && gp.buttons.jump);
  const ladder = world.getClimbZoneAt ? world.getClimbZoneAt(player.x, player.z, player.y) : null;
  if (ladder) {
    const climbUp = !!(keys.KeyW || jumpHeld || (gp && -gp.moveY > 0.3));
    const climbDown = !!(keys.KeyS || (gp && gp.moveY > 0.3));
    const atTop = player.y >= ladder.topY - 0.05;
    const atBase = player.y <= ladder.baseY + 0.05;
    if ((climbUp && !atTop) || (climbDown && !atBase)) {
      const up = climbUp ? 1 : -1;
      player.y = clamp(player.y + up * 3.4 * dt, ladder.baseY, ladder.topY + 0.1);
      player.x += (ladder.x - player.x) * Math.min(1, dt * 10);
      player.z += (ladder.z - player.z) * Math.min(1, dt * 10);
      player.velY = 0;
      player.onGround = false;
      player.yaw = Math.atan2(ladder.inX, ladder.inZ);
      if (up > 0 && player.y >= ladder.topY - 0.02) {
        player.y = ladder.topY;
        const exit = Number.isFinite(ladder.exit) ? ladder.exit : 0.75;
        player.x += ladder.inX * exit;
        player.z += ladder.inZ * exit;
        player.onGround = true;
      }
      state.playerMotion = 'walk';
      state.playerMotionSpeed = 3.4;
      if (player.group) {
        player.group.position.set(player.x, player.y, player.z);
        player.group.rotation.y = player.yaw;
      }
      return;
    }
  }

  const move = new THREE.Vector3();
  move.addScaledVector(forward, f);
  move.addScaledVector(right, r);
  const moving = move.lengthSq() > 0;
  if (moving) move.normalize();

  if (houseInterior && houseInterior.active) {
    const intSpeed = (keys.ShiftLeft || keys.ShiftRight) ? 5.6 : 3.8;
    player.x += move.x * intSpeed * dt;
    player.z += move.z * intSpeed * dt;
    houseInterior.clampPlayerPosition(player);
    state.swimming = false;
    state.playerMotion = moving ? 'walk' : 'idle';
    state.playerMotionSpeed = moving ? intSpeed : 0;
    if (moving) player.yaw = dampAngle(player.yaw, Math.atan2(move.x, move.z), 12, dt);
    if (player.group) {
      player.group.position.set(player.x, player.y, player.z);
      player.group.rotation.y = player.yaw;
    }
    return;
  }

  if (cruiseInterior && cruiseInterior.active) {
    const intSpeed = (keys.ShiftLeft || keys.ShiftRight) ? 6.4 : 4.4;
    player.x += move.x * intSpeed * dt;
    player.z += move.z * intSpeed * dt;
    cruiseInterior.clampPlayerPosition(player);
    state.swimming = false;
    state.playerMotion = moving ? 'walk' : 'idle';
    state.playerMotionSpeed = moving ? intSpeed : 0;
    if (moving) player.yaw = dampAngle(player.yaw, Math.atan2(move.x, move.z), 12, dt);
    if (player.group) {
      player.group.position.set(player.x, player.y, player.z);
      player.group.rotation.y = player.yaw;
    }
    return;
  }

  if (loftHouse && loftHouse.active) {
    if (loftHouse.pcOpen) return;
    const intSpeed = (keys.ShiftLeft || keys.ShiftRight) ? 5.8 : 4.0;
    player.x += move.x * intSpeed * dt;
    player.z += move.z * intSpeed * dt;
    loftHouse.clampPlayerPosition(player);
    state.swimming = false;
    state.playerMotion = moving ? 'walk' : 'idle';
    state.playerMotionSpeed = moving ? intSpeed : 0;
    if (moving) player.yaw = dampAngle(player.yaw, Math.atan2(move.x, move.z), 12, dt);
    if (player.group) {
      player.group.position.set(player.x, player.y, player.z);
      player.group.rotation.y = player.yaw;
    }
    return;
  }

  const crouchHeld = !!(keys.ControlLeft || keys.ControlRight || state.touchCrouch || (gp && gp.buttons.crouch));
  if (moving && !crouchHeld && !player.parachuteActive) {
    state.walkHold = (state.walkHold || 0) + dt;
  } else {
    state.walkHold = 0;
  }
  const wantsSprint = moving && !player.parachuteActive && !crouchHeld && (state.runaway || state.walkHold >= 3);
  const drainMul = (itemEffects ? itemEffects.mult('staminaDrain', 1) : 1) * (itemEffects && itemEffects.flag('climateResist') ? 0.85 : 1);
  const regenMul = itemEffects ? itemEffects.mult('staminaRegen', 1) : 1;
  // Acondicionamiento progresivo/exponencial: cuanto más corres, más dura la barra de resistencia
  const stKey = 'hikland_stamina_cond_' + (state.seedText || 'default');
  if (!state.staminaLoaded) {
    state.staminaLoaded = true;
    try {
      const saved = JSON.parse(localStorage.getItem(stKey) || 'null');
      if (saved && Number.isFinite(saved.level)) {
        state.staminaLevel = Math.max(1, Math.min(15, Math.round(saved.level)));
        state.staminaXp = Math.max(0, Number(saved.xp) || 0);
        state.staminaMax = Math.pow(1.22, state.staminaLevel - 1);
      }
    } catch {}
  }
  const staminaCap = Math.max(1, state.staminaMax || 1);
  const regenBoost = 1 + Math.max(0, (state.staminaLevel || 1) - 1) * 0.06;
  if (state.runaway) {
    state.stamina = 1;
    state.exhausted = false;
    state.sprinting = wantsSprint;
  } else {
    if (state.exhausted && state.stamina > 0.2) state.exhausted = false;
    if (wantsSprint && !state.exhausted && state.stamina > 0) {
      state.sprinting = true;
      // Base duplicada (~9.1s en Niv. 1) dividida entre capacidad exponencial (hasta ~2.5 min en Niv. 15)
      state.stamina = Math.max(0, state.stamina - (0.11 / staminaCap) * dt * drainMul);
      if (state.stamina <= 0.001) state.exhausted = true;
      // Ganancia de experiencia de resistencia al correr
      if ((state.staminaLevel || 1) < 15) {
        state.staminaXp = (state.staminaXp || 0) + dt;
        const needXp = Math.round(10 * Math.pow(1.32, (state.staminaLevel || 1) - 1));
        if (state.staminaXp >= needXp) {
          state.staminaXp -= needXp;
          state.staminaLevel = (state.staminaLevel || 1) + 1;
          state.staminaMax = Math.pow(1.22, state.staminaLevel - 1);
          const approxSec = Math.round(state.staminaMax / 0.11);
          try { localStorage.setItem(stKey, JSON.stringify({ level: state.staminaLevel, xp: state.staminaXp })); } catch {}
          showClueToast(`🏃 ¡Resistencia Niv. ${state.staminaLevel}!`, `Tu resistencia creció a ×${state.staminaMax.toFixed(2)} (~${approxSec}s corriendo seguido).`);
        } else if ((state._stSaveTimer = (state._stSaveTimer || 0) + dt) > 6) {
          state._stSaveTimer = 0;
          try { localStorage.setItem(stKey, JSON.stringify({ level: state.staminaLevel, xp: state.staminaXp })); } catch {}
        }
      }
    } else {
      state.sprinting = false;
      state.stamina = Math.min(1, state.stamina + 0.16 * dt * (moving ? 0.8 : 1.25) * regenMul * regenBoost);
    }
  }
  if (!physiqueSystem) {
    physiqueSystem = new PhysiqueSystem({
      scene,
      terrain,
      seed: state.seedText || terrain.seedText || 'marcopolo',
      spawn: { x: player.x, z: player.z },
      onToast: (t, m) => showClueToast(t, m),
      onChange: (st) => {
        if (player.characterApi && player.characterApi.setPhysique) player.characterApi.setPhysique(st);
      }
    });
    if (player.characterApi && player.characterApi.setPhysique) player.characterApi.setPhysique(physiqueSystem.getState());
  }
  const sprint = state.sprinting;
  if (physiqueSystem) physiqueSystem.update(dt, { sprinting: sprint, moving });
  const nahualInfo = state.nahual !== 'none' ? NAHUAL_INFO[state.nahual] : null;
  const nahualSpeed = nahualInfo ? nahualInfo.speed : 1;
  const waterAtStart = world.terrain.heightAt(player.x, player.z) < SEA_LEVEL - 0.35;
  player.crouch = crouchHeld && !player.parachuteActive;
  let speed = (player.parachuteActive
    ? (shopSystem && shopSystem.isOwned('planeador') ? 11 : 4.6)
    : (sprint ? 9.2 : 5.4) * (state.aiming ? 0.55 : 1) * (player.crouch ? 0.55 : 1)) * nahualSpeed;
  if (itemEffects) speed *= itemEffects.speedMult();
  if (exoskeleton && exoskeleton.isEquipped) {
    speed *= sprint ? 1.48 : 1.24;
  }
  if (state.skateActive) {
    if (state.mode !== 'foot' || state.swimming) {
      state.skateActive = false;
    } else if (moving) {
      speed *= 1.7;
      state.skateBattery = Math.max(0, state.skateBattery - dt * 0.04);
      if (state.skateBattery <= 0) {
        state.skateActive = false;
        showClueToast('Patín', 'Batería agotada. Recarga en el laboratorio o espera.');
      }
    } else {
      state.skateBattery = Math.max(0, state.skateBattery - dt * 0.008);
    }
  } else {
    state.skateBattery = Math.min(1, state.skateBattery + dt * 0.015);
  }
  if (nahualInfo && nahualInfo.jumpForward && performance.now() < (player.jumpBoostUntil || 0)) {
    speed *= nahualInfo.jumpForward;
  }
  if (state.swimming || waterAtStart) {
    speed *= 0.55;
    if (moving && !state.runaway) state.stamina = Math.max(0, state.stamina - 0.1 * dt);
  }
  let nx0 = player.x + move.x * speed * dt;
  let nz0 = player.z + move.z * speed * dt;
  if (exoskeleton && exoskeleton.isEquipped && player.exoDashUntil && performance.now() < player.exoDashUntil) {
    nx0 += (player.exoDashVx || 0) * dt;
    nz0 += (player.exoDashVz || 0) * dt;
  }

  let nx = nx0, nz = nz0;
  if (moving) {
    const colliders = world.getCollidersNear({ x: nx, z: nz }, 3);
    for (const c of colliders) {
      if (c.max.y <= player.y + 0.12) continue;
      if (c.min.y >= player.y + 1.6) continue;
      const minX = c.min.x - player.radius, maxX = c.max.x + player.radius;
      const minZ = c.min.z - player.radius, maxZ = c.max.z + player.radius;
      if (nx > minX && nx < maxX && nz > minZ && nz < maxZ) {
        const penX = Math.min(nx - minX, maxX - nx);
        const penZ = Math.min(nz - minZ, maxZ - nz);
        if (penX < penZ) nx = (nx - minX < maxX - nx) ? minX : maxX;
        else nz = (nz - minZ < maxZ - nz) ? minZ : maxZ;
      }
    }
  }

  if (terrain && terrain.mapBounds) {
    const b = terrain.mapBounds;
    nx = clamp(nx, b.minX + 2, b.maxX - 2);
    nz = clamp(nz, b.minZ + 2, b.maxZ - 2);
  } else {
    const seaR = Math.hypot(nx, nz);
    if (seaR > 702) {
      nx = (nx / seaR) * 702;
      nz = (nz / seaR) * 702;
    }
  }
  if (world.bounds) {
    const hw = world.bounds.halfW - 1.2;
    const hd = world.bounds.halfD - 1.2;
    nx = clamp(nx, -hw, hw);
    nz = clamp(nz, -hd, hd);
  }

  const ground = world.getGround(nx, nz, player.y);
  if (player.onGround && ground - player.y > 1.35
    && world.terrain.heightAt(nx, nz) >= SEA_LEVEL - 0.35) {
    nx = player.x;
    nz = player.z;
  }

  player.x = nx;
  player.z = nz;

  const waterGround = world.terrain.heightAt(player.x, player.z);
  const inWater = waterGround < SEA_LEVEL - 0.35;
  if (inWater) {
    state.swimming = true;
    player.parachuteActive = false;
    if (parachute) parachute.stow();
    player.velY = 0;
    player.onGround = false;
    player.y = SEA_LEVEL + 0.2 + Math.sin(performance.now() * 0.002) * 0.035;
    if (!state.swimToastAt || performance.now() - state.swimToastAt > 8000) {
      state.swimToastAt = performance.now();
      showClueToast('Nadando', 'Nadas en la superficie. Shift para impulso; E para subir a un vehículo.');
    }
  } else {
    state.swimming = false;
    const newGround = world.getGround(player.x, player.z, player.y);
    if (!player.parachuteActive && jumpHeld && player.onGround) {
      const baseJump = (exoskeleton && exoskeleton.isEquipped) ? 10.8 : 6.4;
      player.velY = baseJump * (nahualInfo && nahualInfo.jump ? nahualInfo.jump : 1);
      if (nahualInfo && nahualInfo.jumpForward) {
        player.jumpBoostUntil = performance.now() + 520;
      }
      player.onGround = false;
    }
    if (player.parachuteActive) {
      const gliderOwned = !!(shopSystem && shopSystem.isOwned('planeador'));
      const fastChute = !!(shopSystem && shopSystem.isOwned('paracaidas_rapido'));
      let fallSpeed = getEconomy().parachuteFallSpeed || 2.4;
      if (gliderOwned) fallSpeed = 1.5;
      if (fastChute) fallSpeed *= 0.85;
      const lift = gliderOwned && (keys.Space || state.touchJump);
      if (lift) player.velY = Math.min(player.velY + 7 * dt, 1.6);
      else player.velY = Math.max(player.velY - 4.2 * dt, -fallSpeed);
    } else {
      const heightAbove = player.y - newGround;
      const highFall = player.velY < 0 && heightAbove > 3;
      const gravity = highFall ? 8.5 : 19;
      const terminal = highFall ? -7.5 : -26;
      player.velY = Math.max(player.velY - gravity * dt, terminal);
    }
    let ny = player.y + player.velY * dt;
    const stepDrop = player.y - newGround;
    if (player.onGround && stepDrop <= 1.35 && stepDrop >= -1.35) {
      ny = newGround;
      player.velY = 0;
    }
    if (ny <= newGround) {
      ny = newGround;
      player.velY = 0;
      player.onGround = true;
      if (player.parachuteActive) {
        player.parachuteActive = false;
        if (parachute) parachute.stow();
        showClueToast('Aterrizaje', 'Paracaídas guardado.');
      }
    } else if (ny > newGround + 0.05) {
      player.onGround = false;
    }
    player.y = ny;
  }

  if (inWater) {
    state.playerMotion = 'swim';
    state.playerMotionSpeed = moving ? speed : 0;
  } else if (!player.onGround) {
    state.playerMotion = player.parachuteActive ? 'fall' : (player.velY > 0 ? 'jump' : 'fall');
    state.playerMotionSpeed = moving ? speed : 0;
  } else if (moving) {
    state.playerMotion = sprint ? 'run' : 'walk';
    state.playerMotionSpeed = speed;
  } else {
    state.playerMotion = 'idle';
    state.playerMotionSpeed = 0;
  }

  if (moving) {
    player.yaw = Math.atan2(move.x, move.z);
  }
  if (state.aiming) player.yaw = cam.yaw;
  if (player.group) {
    player.group.position.set(player.x, player.y, player.z);
    if (player.group.rotation.order !== 'YXZ') player.group.rotation.order = 'YXZ';
    const targetRot = player.yaw;
    let diff = targetRot - player.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.group.rotation.y += diff * Math.min(1, dt * 12);

    let targetPitch = 0;
    let targetRoll = 0;
    if (player.onGround && !state.swimming && !player.parachuteActive) {
      const sampleH = (sx, sz) => (world.sampleHeight ? world.sampleHeight(sx, sz) : world.terrain.heightAt(sx, sz));
      const e = 0.35;
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
      const hF = sampleH(player.x + fx * e, player.z + fz * e);
      const hB = sampleH(player.x - fx * e, player.z - fz * e);
      const hR = sampleH(player.x + rx * e, player.z + rz * e);
      const hL = sampleH(player.x - rx * e, player.z - rz * e);
      targetPitch = clamp(Math.atan2(hB - hF, 2 * e), -0.35, 0.35);
      targetRoll = clamp(Math.atan2(hR - hL, 2 * e), -0.35, 0.35);
    }
    player.group.rotation.x += (targetPitch - player.group.rotation.x) * Math.min(1, dt * 8);
    player.group.rotation.z += (targetRoll - player.group.rotation.z) * Math.min(1, dt * 8);
  }
}

function updateFlight(dt, opts = {}) {
  const isExoJet = !!opts.isExoJet;
  if (world && world.viewRadius > 3) world.viewRadius = 3;
  const gp = state.gp && state.gp.connected ? state.gp : null;
  const boost = keys.ShiftLeft || keys.ShiftRight || state.touchSprint || (gp && gp.buttons.sprint);
  const speed = boost ? 34 : 18;
  const cosP = Math.cos(cam.pitch);
  const forward = new THREE.Vector3(Math.sin(cam.yaw) * cosP, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cosP);
  const right = new THREE.Vector3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));

  let f = 0, r = 0, v = 0;
  if (keys.KeyW) f += 1;
  if (keys.KeyS) f -= 1;
  if (keys.KeyD) r += 1;
  if (keys.KeyA) r -= 1;
  if (gp) {
    f += -gp.moveY;
    r += gp.moveX;
  }
  if (state.touchControlsActive) {
    f += state.touchMoveY;
    r += state.touchMoveX;
  }
  if (keys.Space || state.touchJump || (gp && gp.buttons.jump)) v += 1;
  if (keys.ControlLeft || keys.ControlRight || state.touchCrouch || (gp && gp.buttons.handbrake)) v -= 1;

  const move = new THREE.Vector3();
  move.addScaledVector(forward, f).addScaledVector(right, r);
  const moving = move.lengthSq() > 0.001;
  const vertical = Math.abs(v) > 0.01;
  if (moving) move.normalize();

  player.x += move.x * speed * dt;
  player.z += move.z * speed * dt;
  player.y += move.y * speed * dt + v * speed * 0.85 * dt;

  const ground = world.getGround(player.x, player.z, player.y);
  if (player.y < ground + 0.55) player.y = ground + 0.55;
  if (player.y > 245) player.y = 245;

  if (terrain && terrain.mapBounds) {
    const b = terrain.mapBounds;
    player.x = clamp(player.x, b.minX + 2, b.maxX - 2);
    player.z = clamp(player.z, b.minZ + 2, b.maxZ - 2);
  } else {
    const radius = Math.hypot(player.x, player.z);
    if (radius > 742) {
      player.x = (player.x / radius) * 742;
      player.z = (player.z / radius) * 742;
    }
  }
  if (world.bounds) {
    const hw = world.bounds.halfW - 1.2;
    const hd = world.bounds.halfD - 1.2;
    player.x = clamp(player.x, -hw, hw);
    player.z = clamp(player.z, -hd, hd);
  }

  if (moving) player.yaw = Math.atan2(move.x, move.z);
  if (state.aiming) player.yaw = cam.yaw;
  player.velY = 0;
  player.onGround = false;
  state.playerMotion = 'fly';
  state.playerMotionSpeed = speed;

  if (player.group) {
    player.group.position.set(player.x, player.y, player.z);
    const targetRot = player.yaw;
    let diff = targetRot - player.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.group.rotation.y += diff * Math.min(1, dt * 10);
  }

  if (isExoJet && exoskeleton) {
    const fuelRes = exoskeleton.consumeJetFuel(dt, { moving, vertical, turbo: !!boost, speed });
    syncFlyIndicator();
    if (fuelRes && fuelRes.empty) {
      showClueToast('Sin gasolina · Jet del Exoesqueleto', 'Descendiendo. Recoge galones de gasolina o recarga en la gasolinera (G).');
      updateExoHud();
    }
  }
}

function syncFlyIndicator() {
  const el = $('fly-indicator');
  if (!el) return;
  const exoJetOn = !!(exoskeleton && exoskeleton.isEquipped && exoskeleton.jetFlightActive && state.mode === 'foot');
  if (state.flyMode) {
    el.textContent = 'VUELO ACTIVO · Espacio/Ctrl/Shift';
    el.classList.add('show');
  } else if (exoJetOn) {
    const pct = Math.round(exoskeleton.jetFuelRatio * 100);
    el.textContent = `JET EXOESQUELETO · GAS ${pct}% · Espacio sube / Ctrl baja / 4 salir`;
    el.classList.add('show');
  } else {
    el.classList.remove('show');
  }
}

function isInsideWorld(x, z) {
  if (terrain && terrain.mapBounds) {
    const b = terrain.mapBounds;
    return x > b.minX + 4 && x < b.maxX - 4 && z > b.minZ + 4 && z < b.maxZ - 4;
  }
  return Math.hypot(x, z) < 700;
}

function keepCarOutOfSea() {
  const car = vehicles.active;
  if (!car || (!car.flight && !car.water)) return; // los coches de suelo los gestiona el rescate
  if (terrain && terrain.mapBounds) {
    const b = terrain.mapBounds;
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
  if (world.bounds) {
    const hw = world.bounds.halfW - 3;
    const hd = world.bounds.halfD - 3;
    car.x = clamp(car.x, -hw, hw);
    car.z = clamp(car.z, -hd, hd);
  }
  const ground = world.getGround(car.x, car.z, car.y);
  if (car.water) return; // la flotacion la maneja updateCar
  car.y = Math.max(car.y, ground + (car.hoverHeight || 0.9) * 0.4);
  car.group.position.y = car.y;
}

// ---------- RESCATE (agua / abismo / fuera de limites / atasco) ----------
function updateSafePoints(dt) {
  if (houseInterior && houseInterior.active) return;
  state.safeTimer = (state.safeTimer || 0) - dt;
  if (state.safeTimer > 0) return;
  state.safeTimer = 0.4;
  if (state.mode === 'drive' && vehicles.active) {
    const car = vehicles.active;
    if (!car.flight && car.onGround && car.group.position.y > SEA_LEVEL + 0.6
      && isInsideWorld(car.x, car.z)
      && world.terrain.heightAt(car.x, car.z) > SEA_LEVEL + 0.4) {
      state.lastSafeCar = { x: car.x, z: car.z, y: car.group.position.y, angle: car.angle };
    }
  } else if (state.mode === 'foot' || state.mode === 'talk') {
    if (player.onGround && player.y > SEA_LEVEL + 0.6
      && isInsideWorld(player.x, player.z)
      && world.terrain.heightAt(player.x, player.z) > SEA_LEVEL + 0.4) {
      state.lastSafeFoot = { x: player.x, z: player.z, y: player.y, angle: player.yaw != null ? player.yaw : cam.yaw };
    }
  }
}

function isWaterVehicle(car) {
  if (!car) return false;
  return !!(car.water
    || (car.preset && (car.preset.water || car.preset.bodyStyle === 'jetski' || car.preset.id === 'jetski'))
    || (car.params && (car.params.water || car.params.bodyStyle === 'jetski')));
}

function updateRescue(dt) {
  if (state.respawning || (houseInterior && houseInterior.active)) return;
  if (state.mode === 'drive' && vehicles.active) {
    const car = vehicles.active;
    const waterVehicle = isWaterVehicle(car);
    const groundH = world.terrain.heightAt(car.x, car.z);
    const inWater = groundH < SEA_LEVEL - 0.2 && car.group.position.y < SEA_LEVEL + 1.6;
    const inAbyss = car.group.position.y < -6;
    const outside = !isInsideWorld(car.x, car.z);
    if (!car.flight && !waterVehicle && (inWater || inAbyss || outside)) {
      state.rescueDanger = (state.rescueDanger || 0) + dt;
      if (state.rescueDanger > 0.8) startRescue('drive');
    } else {
      state.rescueDanger = 0;
      if (!car.flight && !waterVehicle && (state.carStuck || 0) > 4) {
        const now = performance.now();
        if (now - (state.stuckHintAt || 0) > 6000) {
          state.stuckHintAt = now;
          showClueToast('Vehículo atascado', 'Retrocede o pulsa E para bajar.');
        }
      }
    }
  } else if (state.mode === 'foot') {
    const inAbyss = player.y < -6;
    const outside = !isInsideWorld(player.x, player.z);
    if (inAbyss || outside) startRescue('foot');
  }
}

function nearestRoadPoint(x, z) {
  const roads = terrain && terrain.roads;
  if (!Array.isArray(roads) || !roads.length) return null;
  let best = null;
  let bestD = Infinity;
  for (const road of roads) {
    const pts = road.points || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0];
      const az = pts[i][1];
      const bx = pts[i + 1][0];
      const bz = pts[i + 1][1];
      const dx = bx - ax;
      const dz = bz - az;
      const len2 = dx * dx + dz * dz || 1;
      let t = ((x - ax) * dx + (z - az) * dz) / len2;
      t = clamp(t, 0, 1);
      const px = ax + dx * t;
      const pz = az + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < bestD) {
        bestD = d;
        best = { x: px, z: pz, angle: Math.atan2(dx, dz) };
      }
    }
  }
  return best ? { ...best, dist: bestD } : null;
}

function pickRescuePoint(mode) {
  const base = mode === 'drive' ? state.lastSafeCar : state.lastSafeFoot;
  if (!base) {
    const gy = world.getGround(0, 0, 0);
    return { x: 0, z: 0, angle: 0, y: gy };
  }
  const snap = nearestRoadPoint(base.x, base.z);
  if (snap && snap.dist < 45) {
    return { x: snap.x, z: snap.z, angle: snap.angle };
  }
  return { x: base.x, z: base.z, angle: base.angle };
}

function cancelRescue() {
  if (!state.respawning) return;
  state.respawning = false;
  state.rescueDanger = 0;
  if (state.rescueTimer) {
    clearTimeout(state.rescueTimer);
    state.rescueTimer = null;
  }
  const flash = $('respawn-flash');
  if (flash) flash.classList.remove('show');
}

function startRescue(mode) {
  if (state.respawning) return;
  state.respawning = true;
  state.rescueDanger = 0;
  state.carStuck = 0;
  const car = mode === 'drive' ? vehicles.active : null;
  if (car) {
    car.speed = 0;
    car.knockX = 0;
    car.knockZ = 0;
    car.vy = 0;
  } else {
    player.velY = 0;
  }
  const origin = car
    ? { x: car.x, y: car.group.position.y + 0.7, z: car.z }
    : { x: player.x, y: player.y + 0.7, z: player.z };
  const flash = $('respawn-flash');
  if (flash) {
    flash.classList.remove('show');
    void flash.offsetWidth;
    flash.classList.add('show');
  }
  spawnRespawnBurst(origin.x, origin.y, origin.z);
  showClueToast('Rescate', 'Recuperando vehículo… E para cancelar.');

  if (state.rescueTimer) clearTimeout(state.rescueTimer);
  state.rescueTimer = setTimeout(() => {
    state.rescueTimer = null;
    const target = pickRescuePoint(mode);
    if (car) {
      const gy = world.getGround(target.x, target.z, 0);
      car.x = target.x;
      car.z = target.z;
      car.angle = target.angle;
      car.speed = 0;
      car.vy = 0;
      car.knockX = 0;
      car.knockZ = 0;
      car.onGround = true;
      car.group.position.set(target.x, gy + 0.03, target.z);
      car.group.rotation.y = target.angle;
    } else {
      player.x = target.x;
      player.z = target.z;
      player.y = world.getGround(target.x, target.z, 0) + 0.35;
      player.yaw = target.angle;
      player.velY = 0;
      player.onGround = true;
      player.group.position.set(player.x, player.y, player.z);
    }
    cam.yaw = target.angle;
    cam.pitch = mode === 'drive' ? 0.28 : 0.1;
    state.snapCamera = true;
    state.camFollowY = null;
    state.camLookY = null;
    state.respawning = false;
    showClueToast('Rescate', 'Vuelves a la vía más cercana.');
    if (flash) setTimeout(() => flash.classList.remove('show'), 240);
  }, 200);
}

let respawnFx = [];
function spawnRespawnBurst(x, y, z) {
  if (!scene) return;
  const count = 28;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const vel = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.6;
    pos[i * 3] = x + Math.cos(a) * r;
    pos[i * 3 + 1] = y + Math.random() * 0.7;
    pos[i * 3 + 2] = z + Math.sin(a) * r;
    vel.push({
      x: Math.cos(a) * (1.6 + Math.random() * 2.2),
      y: 1.4 + Math.random() * 2.6,
      z: Math.sin(a) * (1.6 + Math.random() * 2.2)
    });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xcfd8e6,
    size: 0.5,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  respawnFx.push({ points, vel, life: 0.8 });
}

function updateRespawnFx(dt) {
  for (let i = respawnFx.length - 1; i >= 0; i--) {
    const fx = respawnFx[i];
    fx.life -= dt;
    const arr = fx.points.geometry.attributes.position.array;
    for (let k = 0; k < fx.vel.length; k++) {
      const v = fx.vel[k];
      arr[k * 3] += v.x * dt;
      arr[k * 3 + 1] += v.y * dt;
      arr[k * 3 + 2] += v.z * dt;
      v.y -= 6 * dt;
    }
    fx.points.geometry.attributes.position.needsUpdate = true;
    fx.points.material.opacity = Math.max(0, fx.life / 0.8) * 0.9;
    if (fx.life <= 0) {
      scene.remove(fx.points);
      fx.points.geometry.dispose();
      fx.points.material.dispose();
      respawnFx.splice(i, 1);
    }
  }
}

// ---------- CAMARA ----------
function applyPlayerVisibility() {
  const car = vehicles && vehicles.active;
  const closedCar = state.mode === 'drive' && car && !isRiderVehicle(car);
  const hasNahual = state.nahual !== 'none';
  const stealth = !!(itemEffects && itemEffects.flag('stealth'))
    || !!(exoskeleton && exoskeleton.spectralActive && exoskeleton.state.codeConfig.spectralBand === 'sigilo');
  if (player.group) player.group.visible = !state.firstPerson && !state.photoMode && !hasNahual && !closedCar && !stealth;
  if (scene) {
    for (const child of scene.children) {
      if (child !== player.group && child && child.userData && child.userData.isPlayerAvatar) {
        child.visible = false;
      }
    }
  }
  if (nahualGroup) nahualGroup.visible = hasNahual && !state.firstPerson;
}

function toggleFirstPerson(force) {
  if (state.photoMode) return;
  let nextMode;
  if (typeof force === 'boolean') {
    nextMode = force ? 'first' : 'third';
  } else if (typeof force === 'string' && (force === 'third' || force === 'first' || force === 'drone')) {
    nextMode = force;
  } else {
    // Ciclo de 3 modos con H:
    // 1ª vez: Tercera persona -> Primera persona
    // 2ª vez: Primera persona -> Modo Drone (vista cenital estilo GTA 1)
    // 3ª vez: Modo Drone -> Tercera persona
    const cur = state.cameraMode || (state.firstPerson ? 'first' : 'third');
    nextMode = cur === 'third' ? 'first' : (cur === 'first' ? 'drone' : 'third');
  }
  if (nextMode === state.cameraMode && state.firstPerson === (nextMode === 'first')) return;
  state.cameraMode = nextMode;
  state.firstPerson = nextMode === 'first';
  if (nextMode === 'first' && state.mode === 'drive' && vehicles.active) {
    cam.yaw = vehicles.active.angle;
    cam.pitch = 0.05;
  } else if (nextMode === 'drone') {
    // Vista cenital fija estilo GTA 1 (W = arriba, S = abajo, A = izq, D = der)
    cam.yaw = Math.PI;
    cam.pitch = 1.45;
  }
  const limits = cameraPitchLimits();
  cam.pitch = clamp(cam.pitch, limits.min, limits.max);
  state.snapCamera = true;
  state.camFollowY = null;
  applyPlayerVisibility();
  if (mirrors) {
    mirrors.setVisible(nextMode === 'third' && state.mode === 'drive'
      && !!vehicles.active && !vehicles.active.flight && !state.graphics.comic);
  }
  const msg = nextMode === 'first'
    ? 'Primera persona (pulsa H para Modo Drone)'
    : (nextMode === 'drone'
      ? 'Modo Drone · Vista cenital GTA 1 (Scroll para zoom · H para 3ª persona)'
      : 'Tercera persona (Scroll para zoom in/out · H para 1ª persona)');
  showClueToast('Cámara', msg);
}

function cameraPitchLimits() {
  if (state.telescopeMode) return { min: -1.55, max: 1.55 };
  if (state.photoMode) return { min: -1.45, max: 1.45 };
  if (state.firstPerson) return { min: -1.15, max: 1.15 };
  return { min: -0.42, max: 1.08 };
}

function getAimDirection() {
  const cosP = Math.cos(cam.pitch);
  return new THREE.Vector3(
    Math.sin(cam.yaw) * cosP,
    -Math.sin(cam.pitch),
    Math.cos(cam.yaw) * cosP
  ).normalize();
}

function updateCamera(dt) {
  const smoothing = 1 - Math.pow(0.0001, dt);
  if (state.telescopeMode) {
    const dir = getAimDirection();
    camera.position.set(player.x, player.y + 1.55, player.z);
    camera.lookAt(camera.position.clone().add(dir));
    camera.fov = THREE.MathUtils.damp(camera.fov, state.telescopeFov || 14, 10, dt);
    camera.updateProjectionMatrix();
    return;
  }
  if (state.photoMode) {
    const dir = getAimDirection();
    camera.position.set(player.x, player.y + 1.55, player.z);
    camera.lookAt(camera.position.clone().add(dir));
    camera.fov = THREE.MathUtils.damp(camera.fov, state.photoFov, 10, dt);
    camera.updateProjectionMatrix();
    return;
  }
  if (state.firstPerson && state.mode !== 'talk') {
    const dir = getAimDirection();
    let targetFov = state.aiming ? 50 : 68;
    if (state.mode === 'drive' && vehicles.active) {
      const car = vehicles.active;
      const nowMs = performance.now();
      const canAuto = state.autoCamera !== false && nowMs - (state.lastLookAt || 0) > 1100;
      if (canAuto && Math.abs(car.speed || 0) > 1.5) {
        cam.yaw = dampAngle(cam.yaw, car.angle, dt, 2.4, 0.03);
      }
      car.group.updateWorldMatrix(true, false);
      const anchor = car.group.userData.camera || { x: 0, y: 1.1, z: 0 };
      camera.position.set(anchor.x, anchor.y, anchor.z);
      car.group.localToWorld(camera.position);
      camera.lookAt(camera.position.clone().add(dir));
      targetFov = 72;
    } else {
      let eye = 1.58;
      if (player.crouch) eye = 1.05;
      else if (state.swimming) eye = 1.0;
      camera.position.set(player.x, player.y + eye, player.z);
      camera.lookAt(camera.position.clone().add(dir));
    }
    state.snapCamera = false;
    state.camFollowY = null;
    camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, dt);
    camera.updateProjectionMatrix();
    return;
  }
  if (state.cameraMode === 'drone' && state.mode !== 'talk') {
    const inHouse = !!(houseInterior && houseInterior.active);
    const isDrive = state.mode === 'drive' && vehicles && vehicles.active;
    const car = isDrive ? vehicles.active : null;
    const tx = isDrive ? car.x : player.x;
    const ty = isDrive ? car.group.position.y + 0.8 : player.y + 0.9;
    const tz = isDrive ? car.z : player.z;
    state.droneZoomCur = THREE.MathUtils.damp(state.droneZoomCur || 1.0, state.droneZoom || 1.0, 9, dt);
    const speedBoost = isDrive ? Math.min(18, Math.abs(car.speed || 0) * 0.65) : 0;
    const rawAlt = (isDrive ? 28 + speedBoost : 20) * state.droneZoomCur;
    const alt = inHouse ? 3.35 : clamp(rawAlt, 11, 64);
    // Pequeño desplazamiento +Z (0.22) evita bloqueo de gimbal y mantiene el Norte arriba (estilo GTA 1)
    const desired = new THREE.Vector3(tx, ty + alt, tz + 0.22);
    if (state.snapCamera) {
      camera.position.copy(desired);
      state.snapCamera = false;
    } else {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desired.x, 9, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desired.y, 7, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desired.z, 9, dt);
    }
    camera.lookAt(tx, ty, tz);
    camera.fov = THREE.MathUtils.damp(camera.fov, 54, 8, dt);
    camera.updateProjectionMatrix();
    return;
  }
  const nahualLow = state.nahual !== 'none' && !state.flyMode;
  state.thirdPersonZoomCur = THREE.MathUtils.damp(state.thirdPersonZoomCur || 1.0, state.thirdPersonZoom || 1.0, 10, dt);
  let target = new THREE.Vector3(player.x, player.y + (nahualLow ? 0.55 : 1.35), player.z);
  let dist = (nahualLow ? 3.8 : 5.4) * state.thirdPersonZoomCur;
  let rightOffset = nahualLow ? 0.25 : 0.35;
  let useAimLook = true;
  let lookTarget = target.clone();
  let isDrive = false;

  if (state.mode === 'drive' && vehicles.active) {
    const car = vehicles.active;
    isDrive = true;
    target.set(car.x, car.group.position.y + 1.1, car.z);
    dist = 7.6 * state.thirdPersonZoomCur;
    rightOffset = 0;
    cam.pitch = clamp(cam.pitch, 0.08, 0.62);
    lookTarget = new THREE.Vector3(car.x, car.group.position.y + 1.0, car.z);
    useAimLook = false;
    // La orbita es 100% manual: sin re-centrado automatico al rumbo del coche.
  } else if (state.mode === 'talk' && state.dialogueTarget) {
    const npc = state.dialogueTarget;
    state.talkCamClock = (state.talkCamClock || 0) + dt;
    const t = state.talkCamClock;
    const nx = npc.group ? npc.group.position.x : npc.x;
    const ny = npc.group ? npc.group.position.y : (terrain.heightAt(npc.x, npc.z) || player.y);
    const nz = npc.group ? npc.group.position.z : npc.z;
    const dx = nx - player.x;
    const dz = nz - player.z;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    const fwdX = dx / len, fwdZ = dz / len; // jugador -> NPC
    const side = state.talkCamSide || 1;
    const perpX = -fwdZ * side, perpZ = fwdX * side;
    const drift = Math.sin(t * 0.42) * 0.16;
    const breathY = Math.cos(t * 0.65) * 0.035;
    const shot = (state.talkCamShot || 0) % 3;

    let desired;
    let lookAtPos;
    let targetFov;
    if (shot === 0) {
      // Plano sobre el hombro (encuadre áureo enfocado en el rostro expresivo del NPC)
      desired = new THREE.Vector3(
        player.x - fwdX * 0.95 + perpX * (1.28 + drift),
        player.y + 1.66 + breathY,
        player.z - fwdZ * 0.95 + perpZ * (1.28 + drift)
      );
      lookAtPos = new THREE.Vector3(
        nx - perpX * 0.14,
        ny + 1.52,
        nz - perpZ * 0.14
      );
      targetFov = 42;
    } else if (shot === 1) {
      // Plano medio cinematográfico de ambos personajes cara a cara
      const midX = (player.x + nx) * 0.5;
      const midZ = (player.z + nz) * 0.5;
      desired = new THREE.Vector3(
        midX + perpX * (3.15 + drift * 0.8) + fwdX * 0.25,
        Math.max(player.y, ny) + 1.56 + breathY,
        midZ + perpZ * (3.15 + drift * 0.8) + fwdZ * 0.25
      );
      lookAtPos = new THREE.Vector3(midX, Math.max(player.y, ny) + 1.38, midZ);
      targetFov = 46;
    } else {
      // Primer plano íntimo del rostro Dixar3D del NPC gesticulando
      desired = new THREE.Vector3(
        nx - fwdX * 1.48 + perpX * (0.52 + drift * 0.4),
        ny + 1.64 + breathY,
        nz - fwdZ * 1.48 + perpZ * (0.52 + drift * 0.4)
      );
      lookAtPos = new THREE.Vector3(nx, ny + 1.60, nz);
      targetFov = 36;
    }

    desired = avoidCameraCollision(lookAtPos, desired);
    const camFloor = (world.sampleHeight ? world.sampleHeight(desired.x, desired.z) : world.terrain.heightAt(desired.x, desired.z)) + 0.55;
    if (desired.y < camFloor) desired.y = camFloor;

    const kPos = 1 - Math.exp(-dt * 6.5);
    camera.position.lerp(desired, kPos);
    if (!state._talkLookVec) state._talkLookVec = lookAtPos.clone();
    else state._talkLookVec.lerp(lookAtPos, 1 - Math.exp(-dt * 8.0));
    camera.lookAt(state._talkLookVec);
    camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
    camera.updateProjectionMatrix();
    return;
  } else if (state.aiming) {
    dist = 2.5;
    rightOffset = 0.68;
    target.y += 0.15;
  }

  const forward3 = getAimDirection();
  const nowMs = performance.now();
  const canAuto = state.autoCamera !== false && !state.aiming && state.mode !== 'talk' &&
    nowMs - (state.lastLookAt || 0) > 1200;
  if (canAuto) {
    if (state.mode === 'drive' && vehicles && vehicles.active) {
      const spd = Math.abs(vehicles.active.speed || 0);
      if (spd > 1.5) {
        const rate = 1.2 + Math.min(1.8, spd / 18);
        cam.yaw = dampAngle(cam.yaw, vehicles.active.angle, dt, rate, 0.03);
      }
    } else if (state.mode === 'foot' && !state.flyMode) {
      const motion = state.playerMotion;
      const inputF = state.playerInputF || 0;
      const inputR = state.playerInputR || 0;
      const forwardIntent = inputF > 0.5 && Math.abs(inputR) < 0.15;
      if (forwardIntent && (motion === 'walk' || motion === 'run' || motion === 'jump' || motion === 'fall')) {
        const rate = motion === 'run' ? 1.9 : 2.3;
        cam.yaw = dampAngle(cam.yaw, player.yaw, dt, rate, 0.05);
      }
    }
  }
  const right = new THREE.Vector3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
  const inHouse = !!(houseInterior && houseInterior.active);
  const inCruise = !!(cruiseInterior && cruiseInterior.active);
  const inLoft = !!(loftHouse && loftHouse.active);
  const effDist = (inHouse || inCruise || inLoft) ? Math.min(dist, 3.0) : dist;
  let desired = target.clone().addScaledVector(forward3, -effDist).addScaledVector(right, (inHouse || inCruise || inLoft) ? 0.15 : rightOffset);
  if (inHouse) {
    const b = houseInterior.bounds;
    const cy = houseInterior.getCameraClampY ? houseInterior.getCameraClampY(player.y) : { minY: houseInterior.floorY + 0.65, maxY: houseInterior.floorY + 3.35 };
    desired.x = clamp(desired.x, b.minX + 0.15, b.maxX - 0.15);
    desired.z = clamp(desired.z, b.minZ + 0.15, b.maxZ - 0.15);
    desired.y = clamp(desired.y, cy.minY, cy.maxY);
  } else if (inCruise) {
    const b = cruiseInterior.bounds;
    desired.x = clamp(desired.x, b.minX + 0.35, b.maxX - 0.35);
    desired.z = clamp(desired.z, b.minZ + 0.35, b.maxZ - 0.35);
    desired.y = clamp(desired.y, cruiseInterior.floorY + 0.85, cruiseInterior.upperY + 3.6);
  } else if (inLoft) {
    const b = loftHouse.bounds;
    desired.x = clamp(desired.x, b.minX + 0.25, b.maxX - 0.25);
    desired.z = clamp(desired.z, b.minZ + 0.25, b.maxZ - 0.25);
    desired.y = clamp(desired.y, loftHouse.floorY + 0.75, loftHouse.upperY + 3.1);
  } else {
    desired = avoidCameraCollision(target, desired);
    const camGround = (world.sampleHeight ? world.sampleHeight(desired.x, desired.z) : world.terrain.heightAt(desired.x, desired.z)) + 0.55;
    if (desired.y < camGround) desired.y = camGround;
  }

  const lambdaH = isDrive ? 12 : 16;
  const lambdaV = isDrive ? 4.2 : 10;

  if (state.snapCamera) {
    camera.position.copy(desired);
    state.camFollowY = desired.y;
    state.camLookY = lookTarget.y;
    state.snapCamera = false;
  } else {
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desired.x, lambdaH, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desired.z, lambdaH, dt);
    if (state.camFollowY == null) state.camFollowY = desired.y;
    state.camFollowY = THREE.MathUtils.damp(state.camFollowY, desired.y, lambdaV, dt);
    if (inHouse) {
      camera.position.y = clamp(state.camFollowY, houseInterior.floorY + 0.6, houseInterior.floorY + 3.4);
    } else {
      const floorY = (world.sampleHeight ? world.sampleHeight(camera.position.x, camera.position.z) : world.terrain.heightAt(camera.position.x, camera.position.z)) + 0.4;
      camera.position.y = Math.max(state.camFollowY, floorY);
    }
  }

  if (useAimLook) {
    camera.lookAt(camera.position.clone().add(getAimDirection()));
  } else {
    if (state.camLookY == null) state.camLookY = lookTarget.y;
    state.camLookY = THREE.MathUtils.damp(state.camLookY, lookTarget.y, lambdaV * 1.15, dt);
    camera.lookAt(lookTarget.x, state.camLookY, lookTarget.z);
  }
  const targetFov = state.mode === 'drive' ? 68 : (state.aiming ? 47 : 62);
  camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 8, dt);
  camera.updateProjectionMatrix();
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * clamp(t, 0, 1);
}

function avoidCameraCollision(target, desired) {
  const colliders = world.getCollidersNear({ x: target.x, z: target.z }, 12);
  const steps = [1, 0.85, 0.7, 0.55, 0.4, 0.28, 0.18];
  const p = new THREE.Vector3();
  for (const t of steps) {
    p.copy(target).lerp(desired, t);
    let inside = false;
    for (const c of colliders) {
      if (p.x > c.min.x - 0.3 && p.x < c.max.x + 0.3 && p.y > c.min.y - 0.3 && p.y < c.max.y + 0.3 && p.z > c.min.z - 0.3 && p.z < c.max.z + 0.3) {
        inside = true;
        break;
      }
    }
    if (!inside) return p.clone();
  }
  return target.clone().add(new THREE.Vector3(0, 1.6, 0));
}

// ---------- ACCIONES ----------
function deployParachute() {
  if (state.mode !== 'foot' || player.onGround || player.parachuteActive || state.flyMode || state.swimming) return false;
  if (grapple && grapple.attached) return false;
  player.parachuteActive = true;
  player.velY = Math.min(player.velY, -0.5);
  if (parachute) parachute.deploy();
  showClueToast('Paracaídas', 'Paracaídas abierto. E o Salto en el aire.');
  return true;
}

function touchGrapple() {
  if (state.mode !== 'foot' || !hasGrapple() || !grapple) return;
  if (grapple.attached) {
    if (grapple.retracting) {
      grapple.release();
      showClueToast('Gancho', 'Cuerda suelta.');
    } else {
      grapple.startRetract();
      showClueToast('Gancho', 'Retrayendo... Pulsa de nuevo para soltar.');
    }
    return;
  }
  const origin = new THREE.Vector3(player.x, player.y + 1.35, player.z);
  const cosP = Math.cos(cam.pitch);
  const dir = new THREE.Vector3(Math.sin(cam.yaw) * cosP, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cosP);
  if (grapple.tryAttach(origin, dir)) {
    player.parachuteActive = false;
    if (parachute) parachute.stow();
    player.onGround = false;
    player.velY = 0;
    grapple.startRetract();
    completeTutorialStep('grapple');
    showClueToast('Gancho', 'Enganchado: te lleva al punto.');
  } else {
    showClueToast('Gancho', 'Apunta a una pared cercana.');
  }
}

function interact() {
  if ($('pause').classList.contains('show') || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen || state.realEstateOpen || state.collectionsOpen || state.musicShopOpen || state.shopOpen) return;
  const piOverlay = document.getElementById('pet-interior');
  if (piOverlay && piOverlay.classList.contains('show')) return;
  if (state.telescopeMode) return;
  if (state.respawning) {
    cancelRescue();
    if (state.mode === 'drive') exitVehicle();
    return;
  }
  if (state.mode === 'drive') { exitVehicle(); return; }
  if (state.mode === 'talk') return;

  if (state.mode === 'foot' && nearRallyPortal()) {
    enterRallyPortal();
    return;
  }

  if (state.mode === 'foot' && exoskeleton && exoskeleton.isNearShrine(player, 6.2)) {
    interactExoskeletonShrine();
    return;
  }

  if (state.mode === 'foot' && exoskeleton) {
    const specNode = exoskeleton.getNearSpectralNode(player, 4.4);
    if (specNode) {
      const res = exoskeleton.collectSpectralNode(specNode);
      if (res) {
        if (audio && audio.playCue) audio.playCue('discover');
        showClueToast('Lectura Espectral', `${res.def.name}: ${res.def.note}`);
        if (parallelLog) parallelLog.completeStep('plan_d', 'd3', `Nodo espectral "${res.def.name}" decodificado.`);
        updateExoHud();
      }
      return;
    }
  }

  if (state.mode === 'foot' && observatoryPos) {
    const dObs = Math.hypot(player.x - observatoryPos.x, player.z - observatoryPos.z);
    if (dObs < 7.5) { enterTelescope(); return; }
  }

  if (state.mode === 'foot' && hasGrapple() && grapple) {
    if (grapple.attached) {
      if (grapple.retracting) {
        grapple.release();
        showClueToast('Gancho', 'Cuerda suelta.');
      } else {
        grapple.startRetract();
        showClueToast('Gancho', 'Retrayendo... Espacio para soltar.');
      }
      return;
    }
    if (state.aiming) {
      const origin = new THREE.Vector3(player.x, player.y + 1.35, player.z);
      const cosP = Math.cos(cam.pitch);
      const dir = new THREE.Vector3(Math.sin(cam.yaw) * cosP, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cosP);
      if (grapple.tryAttach(origin, dir)) {
        player.parachuteActive = false;
        if (parachute) parachute.stow();
        player.onGround = false;
        player.velY = 0;
        grapple.startRetract();
        completeTutorialStep('grapple');
        showClueToast('Gancho', 'Enganchado: te lleva al punto · Espacio suelta.');
        return;
      }
    }
  }

  if (deployParachute()) return;

  if (roofLoot && roofLoot.getNear()) {
    const loot = roofLoot.pickup();
    if (loot) grantRoofLoot(loot);
    return;
  }

  if (mineralSystem) {
    const nearMineral = mineralSystem.getNear(player, 3.8);
    if (nearMineral) {
      mineralSystem.collect(nearMineral);
      return;
    }
  }

  if (houseInterior && houseInterior.active) {
    if (houseInterior.isNearElevator && houseInterior.isNearElevator(player.x, player.z)) {
      houseInterior.stepFloor(1, player);
      return;
    }
    if (houseInterior.isNearExitDoor(player.x, player.z)) {
      houseInterior.exit();
      return;
    }
    const ch = houseInterior.currentHouse;
    if (ch && houseInterior.currentFloor === 0 && ch.status === 'empty' && realEstate && realEstate.getCapturedCount() > 0) {
      const updated = houseInterior.onDeliverPet ? houseInterior.onDeliverPet(ch) : null;
      if (updated) {
        houseInterior.currentHouse = { ...ch, ...updated };
        houseInterior._populateOccupants(houseInterior.currentHouse);
        houseInterior._renderBar();
      }
      return;
    }
    if (houseInterior.currentFloor > 0) {
      showClueToast('Interior', 'Usa las escaleras o la botonera para bajar a Planta Baja, o pulsa Esc para salir a la calle.');
      return;
    }
    houseInterior.exit();
    return;
  }

  if (soulSystem && soulSystem.state.miztliLostInValley && soulSystem.state.miztliValleyPos) {
    const mp = soulSystem.state.miztliValleyPos;
    if (Math.hypot(player.x - mp.x, player.z - mp.z) < 6.0) {
      soulSystem.rescueLostMiztli();
      return;
    }
  }

  if (terracedRidge && terracedRidge.getNearFood) {
    const crop = terracedRidge.getNearFood(player, 3.2);
    if (crop) {
      const food = terracedRidge.harvestFood(crop);
      if (food) { grantMesaFood(food); return; }
    }
  }

  if (floraSystem && floraSystem.getNear(shopSystem && shopSystem.isOwned('hilo_invisible') ? 12 : 3.2)) {
    const specimen = floraSystem.pickup();
    if (specimen) return;
  }

  if ((isDeathValley() || isAdventureMode()) && realEstate && realEstate.getCapturedCount() > 0) {
    const house = findNearestHouseForDelivery(12);
    if (house) {
      deliverPetToHouse(house);
      return;
    }
  }

  if (!isDeathValley() && petQuests && state.mode === 'foot') {
    const owner = petQuests.nearestOwnerHouse(player.x, player.z, 9);
    if (owner) {
      interactPetOwner(owner);
      return;
    }
  }

  if (realEstate && realEstate.getCapturedCount() > 0) {
    const house = findNearestHouseForDelivery(12);
    if (house) {
      deliverPetToHouse(house);
      return;
    }
  }

  if (physiqueSystem && physiqueSystem.isNearGym(player.x, player.z)) {
    physiqueSystem.doWorkout(1);
    return;
  }
  if (trafficSystem && state.mode === 'foot') {
    const tCar = trafficSystem.findNearestTrafficCar(player.x, player.z, 5.2);
    if (tCar) {
      trafficSystem.pullDriverOut(tCar, player);
      enterVehicle(tCar);
      return;
    }
  }
  if (vehicleWorkshop && vehicleWorkshop.isNearWorkshop(player.x, player.z, 11.5)) {
    document.exitPointerLock();
    vehicleWorkshop.openModal();
    return;
  }

  if (mexicanLore && mexicanLore.isNearSepulturero(player.x, player.z, 7.0)) {
    document.exitPointerLock();
    openSepultureroModal();
    return;
  }

  if (chessPlaza && chessPlaza.isNearBoard(player.x, player.z, 14.0)) {
    document.exitPointerLock();
    chessPlaza.openModal('Vecino de Ensenarua');
    return;
  }

  if (loftHouse && loftHouse.active) {
    if (loftHouse.isNearPC(player)) {
      document.exitPointerLock();
      loftHouse.openPC();
      return;
    }
    if (loftHouse.isNearInteriorExit(player)) {
      loftHouse.exit(player);
      showClueToast('Saliste de tu Loft', 'Puedes volver a entrar por la puerta o escribiendo /loft.');
      return;
    }
    showClueToast(loftHouse.currentZone || 'Mi Loft', 'Sube la escalera hacia la Oficina / PC [E], sal al balcón o ve a la puerta Sur para salir.');
    return;
  }

  if (loftHouse && loftHouse.isNearExteriorDoor(player.x, player.z)) {
    loftHouse.enter(player);
    return;
  }

  if (cruiseInterior && cruiseInterior.active) {
    if (cruiseInterior.isNearExit(player)) {
      cruiseInterior.exit(player);
      showClueToast('Cubierta del Carnival Paradise', 'Volviste a la cubierta exterior frente al muelle.');
      return;
    }
    showClueToast(cruiseInterior.currentZoneName || 'Interior del Crucero', 'Baja por las escaleras y camina hacia el portal Sur "SALIDA A CUBIERTA [E]" para salir.');
    return;
  }

  if (ensenaruaCoast && ensenaruaCoast.isNearCruiseDoor && ensenaruaCoast.isNearCruiseDoor(player.x, player.z, player.y) && cruiseInterior) {
    cruiseInterior.enter(player, { x: 824, y: 8.95, z: -16.5, yaw: Math.PI });
    return;
  }

  if (activeBoat) {
    activeBoat.piloted = false;
    activeBoat.speed = 0;
    const disembarkX = activeBoat.x + Math.cos(activeBoat.ry) * 3.8;
    const disembarkZ = activeBoat.z - Math.sin(activeBoat.ry) * 3.8;
    const oldName = activeBoat.label;
    activeBoat = null;
    player.x = disembarkX;
    player.z = disembarkZ;
    player.y = Math.max(2.6, world ? world.getGround(disembarkX, disembarkZ, player.y + 2) : 2.6);
    player.vy = 0;
    showClueToast('Desembarcaste', `Dejaste el ${oldName} anclado.`);
    return;
  }

  if (zooAbundancia && zooAbundancia.isNearPlaque(player.x, player.z, 5.8)) {
    document.exitPointerLock();
    zooAbundancia.openNearest();
    return;
  }

  if (ensenaruaCoast && ensenaruaCoast.getNearestBoat) {
    const nearBoat = ensenaruaCoast.getNearestBoat(player.x, player.z, 12.5);
    if (nearBoat) {
      activeBoat = nearBoat;
      nearBoat.piloted = true;
      showClueToast(`${nearBoat.label} · GRATIS`, `Velocidad máx: ${nearBoat.maxSpeed} m/s · Usa WASD para navegar y [E] para bajar.`);
      return;
    }
  }

  if (enterpriseMarket && enterpriseMarket.isNearCafetal(player.x, player.z, 9.0) && coreEconomy) {
    document.exitPointerLock();
    coreEconomy.openModal('delegacion');
    return;
  }

  const nearClothingShop = clothingShops ? clothingShops.getNearestShop(player.x, player.z, 9.5) : null;
  if (nearClothingShop) {
    document.exitPointerLock();
    clothingShops.openModal(nearClothingShop, 'collection');
    return;
  }

  const nearPlayerBiz = livingCommerce ? livingCommerce.getNearestBusiness(player.x, player.z, 9.5) : null;
  if (nearPlayerBiz) {
    document.exitPointerLock();
    livingCommerce.openBusinessModal(nearPlayerBiz);
    return;
  }

  const nearMusicShop = nearestMusicShop(7.2);
  if (nearMusicShop) {
    openMusicShop(nearMusicShop);
    return;
  }

  const nearCafeteriaShop = nearestCafeteria(7.2);
  if (nearCafeteriaShop) {
    openCafeteria(nearCafeteriaShop);
    return;
  }

  const nearSpecialty = nearestSpecialtyShop(7.2);
  if (nearSpecialty) {
    openSpecialtyShop(nearSpecialty);
    return;
  }

  if (ammoSystem && ammoSystem.getNear()) {
    const result = ammoSystem.pickup(player, player.loadout);
    if (result && result.full) showClueToast('Munición completa', 'No puedes llevar más de ese tipo.');
    syncWeaponState();
    updateHUD();
    return;
  }

  if (loreArtifacts) {
    const artifact = loreArtifacts.nearest(player);
    if (artifact) { playArtifact(artifact); return; }
  }

  const car = vehicles.findNearest({ x: player.x, z: player.z }, 4.4);
  if (car) { enterVehicle(car); return; }

  const npc = findNearestNpc(3.4);
  if (npc) { startDialogue(npc); return; }

  const enterHouse = findNearestEnterableHouse(8.5);
  if (enterHouse && houseInterior && state.mode === 'foot') {
    enterHouse3D(enterHouse);
    return;
  }
}

function grantMesaFood(item) {
  if (!item || !shopSystem) return;
  shopSystem.addCount(item.id, 1);
  shopSystem.unlock(item.id);
  const meta = findConsumableMeta(item.id);
  showClueToast('Cosechado', meta.name + ' x' + shopSystem.count(item.id));
  completeTutorialStep('flora');
  updateHUD();
}

function grantRoofLoot(loot) {
  if (!loot) return;
  if (loot.kind === 'weapon') {
    const weapon = getWeapon(loot.type);
    if (ownsWeapon(player, loot.type) || isWeaponOwned(player.loadout, loot.type)) {
      const ammoType = weapon.ammoType;
      const added = addAmmo(player.loadout, ammoType, loot.amount);
      const def = getAmmoType(ammoType);
      showClueToast('Munición ' + def.name, '+' + added + ' balas');
    } else {
      grantWeapon(player, loot.type);
      unlockWeapon(player.loadout, loot.type, { equip: true, fill: true });
      showClueToast('Arma encontrada', weapon.name + ' desbloqueada y equipada.');
    }
  } else {
    const added = addAmmo(player.loadout, loot.type, loot.amount);
    const def = getAmmoType(loot.type);
    if (added <= 0) showClueToast('Munición completa', 'No puedes llevar más ' + def.name + '.');
    else showClueToast('Munición ' + def.name, '+' + added + ' balas');
  }
  syncWeaponState();
  updateHUD();
}

function hasGrapple() {
  return !!(player.grappleOwned || player.grappleTest);
}

function findNearestNpc(maxDist) {
  let best = null, bestD = maxDist;
  const consider = (npc) => {
    if (!npc || !npc.group || !npc.group.parent) return;
    const d = Math.hypot(player.x - npc.x, player.z - npc.z);
    if (d < bestD) { bestD = d; best = npc; }
  };
  for (const npc of state.npcs) consider(npc);
  if (crowd && crowd.items) for (const npc of crowd.items) consider(npc);
  return best;
}

function isRiderVehicle(car) {
  return !!(car && car.group && car.group.userData.seat);
}

function mountPlayerOnCar(car) {
  if (!player.group || !isRiderVehicle(car)) return;
  const seat = car.group.userData.seat;
  if (player.group.parent !== car.group) car.group.add(player.group);
  player.group.position.set(seat.x, seat.y, seat.z);
  player.group.rotation.set(0, 0, 0);
  player.group.scale.setScalar(seat.scale || 1);
  state.mountedRider = true;
  applyPlayerVisibility();
}

function unmountPlayerFromCar(car) {
  if (!player.group) return;
  if (player.group.parent !== scene) scene.add(player.group);
  player.group.scale.setScalar(1);
  player.group.position.set(player.x, player.y, player.z);
  player.group.rotation.set(0, player.yaw, 0);
  state.mountedRider = false;
}

function recoverFromMissingVehicle(reason) {
  if (state.mode !== 'drive') return;
  const lost = vehicles.active;
  if (lost) vehicles.removeCar(lost, true);
  const base = state.lastSafeCar || state.lastSafeFoot;
  if (base && (!world || !world.terrain || isInsideWorld(base.x, base.z))) {
    player.x = base.x;
    player.z = base.z;
    if (world && world.getGround) player.y = world.getGround(base.x, base.z, base.y || 0);
    else player.y = base.y || player.y;
    if (Number.isFinite(base.angle)) player.yaw = base.angle;
  } else if (world && world.getGround) {
    player.y = world.getGround(player.x, player.z, player.y);
  }
  player.velY = 0;
  player.onGround = true;
  player.parachuteActive = false;
  if (parachute) parachute.stow();
  if (player.group) {
    if (player.group.parent !== scene) scene.add(player.group);
    player.group.scale.setScalar(1);
    player.group.position.set(player.x, player.y, player.z);
    player.group.rotation.set(0, player.yaw, 0);
  }
  state.mountedRider = false;
  state.mode = 'foot';
  state.driving = false;
  state.aiming = false;
  state.mouseAiming = false;
  state.swimming = false;
  applyPlayerVisibility();
  state.snapCamera = true;
  if (mirrors) mirrors.setVisible(false);
  $('dashboard').classList.remove('show');
  $('crosshair').classList.remove('hidden');
  if (reason) showClueToast('Vehículo', reason);
}

function enterVehicle(car) {
  // Regla: NO se permite conducir vehículos estacionados en la calle sin antes comprarlos
  if (rpgBag && car && !car.patrol && !car.policePlane && !car.ownedByPlayer && car.chunkKey !== 'garage' && car.chunkKey !== 'player') {
    const key = car.spawnKey || (car.params && car.params.presetId) || (car.preset && car.preset.id) || null;
    if (!rpgBag.ownsVehicle(key)) {
      const price = getVehiclePrice({ ...(car.preset || {}), ...(car.params || {}) });
      document.exitPointerLock();
      rpgBag.promptVehiclePurchase({
        id: (car.params && car.params.presetId) || (car.preset && car.preset.id) || (car.params && car.params.bodyStyle) || 'sedan',
        streetKey: car.spawnKey || null,
        name: (car.preset && car.preset.name) || (car.params && car.params.bodyStyle) || 'Vehículo',
        bodyStyle: (car.params && car.params.bodyStyle) || 'sedan',
        color: (car.params && car.params.color) || '#2a9df4',
        price
      }, () => {
        car.ownedByPlayer = true;
        enterVehicle(car);
      });
      return;
    }
    car.ownedByPlayer = true;
  }
  const wasStolen = !!car.stolen;
  vehicles.enter(car, performance.now());
  player.parachuteActive = false;
  state.swimming = false;
  if (state.buildMode) toggleBuildMode(false);
  if (parachute) parachute.stow();
  if (grapple) grapple.release();
  if (exoskeleton && exoskeleton.jetFlightActive) {
    exoskeleton.setJetFlight(false);
    syncFlyIndicator();
  }
  state.mode = 'drive';
  state.driving = true;
  completeTutorialStep('car');
  state.aiming = false;
  state.mouseAiming = false;
  state.stoleCar = true;
  state.lastAction = 'stole_car';
  state.lastActionAt = performance.now();
  if (COMBAT_ENABLED && car.chunkKey !== 'garage' && !car.patrol && !car.policePlane && !wasStolen) {
    registerCrime(1, 'Robaste un auto.');
  }
  if (car.spawnKey) takenCarSpawns.add(car.spawnKey);
  car.chunkKey = 'player';
  if (isRiderVehicle(car)) mountPlayerOnCar(car);
  applyPlayerVisibility();
  cam.yaw = car.angle;
  cam.pitch = state.firstPerson ? 0.05 : 0.28;
  state.snapCamera = true;
  mirrors.setVisible(false);
  $('dashboard').classList.add('show');
  $('crosshair').classList.add('hidden');
  if (car.flight) {
    adventureFlag('av8_plane_enter', 'Miztli: El cielo te espera. Despega cuando quieras.');
    showClueToast('Avioneta', 'WASD volar · Espacio subir · Ctrl bajar · Shift boost · E saltar.');
  } else if (car.water) {
    adventureFlag('av9_jetski_enter', 'Miztli: El agua también recuerda. Navega con cuidado.');
    showClueToast('Moto acuática', 'WASD navegar · Shift boost · E bajar.');
  } else {
    adventureFlag('av6_car_enter', 'Miztli: La carretera nos llevará más lejos.');
    showClueToast('Auto tomado', 'Conduce con WASD. G recarga en la gasolinera. Recoge galones por el mapa. E baja.');
  }
}

function exitVehicle() {
  const car = vehicles.active;
  if (!car) {
    recoverFromMissingVehicle('El vehículo ya no está; vuelves a pie.');
    return;
  }
  cancelRescue();
  const wasFlight = !!car.flight;
  const wasY = car.group.position.y;
  const exit = vehicles.exit({ x: player.x, z: player.z });
  if (!exit) return;
  if (wasFlight) {
    const ground = world.getGround(car.x, car.z, wasY);
    car.y = Math.max(ground, SEA_LEVEL - 0.4) + (car.hoverHeight || 0.9);
    car.verticalSpeed = 0;
    car.group.position.y = car.y;
    car.group.rotation.x = 0;
  }
  player.x = exit.x;
  player.z = exit.z;
  player.parachuteActive = false;
  if (wasFlight) {
    player.y = Math.max(wasY, world.getGround(player.x, player.z, wasY) + 0.45);
    player.velY = 0;
    player.onGround = false;
    const altitude = player.y - world.getGround(player.x, player.z, player.y);
    if (altitude > 3.1) {
      player.parachuteActive = true;
      if (parachute) parachute.deploy();
    }
  } else {
    const ground = world.getGround(player.x, player.z, player.y);
    if (ground < SEA_LEVEL - 0.2) {
      player.y = SEA_LEVEL + 0.2;
      player.velY = 0;
      player.onGround = false;
      state.swimming = true;
    } else {
      player.y = ground;
      player.velY = 0;
      player.onGround = true;
      state.swimming = false;
    }
  }
  if (!player.parachuteActive && parachute) parachute.stow();
  if (isRiderVehicle(car)) unmountPlayerFromCar(car);
  player.group.position.set(player.x, player.y, player.z);
  state.mode = 'foot';
  state.driving = false;
  state.aiming = false;
  state.mouseAiming = false;
  state.snapCamera = true;
  applyPlayerVisibility();
  mirrors.setVisible(false);
  $('dashboard').classList.remove('show');
  $('crosshair').classList.remove('hidden');
  car.chunkKey = chunkKeyAt(car.x, car.z);
  if (wasFlight) {
    showClueToast('Salto épico', player.parachuteActive
      ? 'Paracaídas abierto automáticamente; la avioneta desciende sola.'
      : 'Saltas desde la avioneta; desciende en círculos.');
  }
}

function tryRefuel() {
  if (state.mode === 'foot' && exoskeleton && exoskeleton.isEquipped) {
    const d = Math.hypot(player.x - state.gasPos.x, player.z - state.gasPos.z);
    if (d > state.gasRadius) {
      showClueToast('Gasolinera', 'Acércate a la gasolinera marcada en la ciudad o recoge un galón de gasolina.');
      return;
    }
    if (exoskeleton.jetFuel >= exoskeleton.jetFuelCapacity - 0.5) {
      showClueToast('Tanque Jet lleno', 'El Jet del Exoesqueleto ya tiene gasolina al 100%.');
      return;
    }
    if (!spendDraccoins(player, 15)) {
      showClueToast('Sin Draccoins', 'Necesitas 15 Draccoins para llenar el tanque del Jet.');
      return;
    }
    exoskeleton.refuelJet(exoskeleton.jetFuelCapacity);
    updateExoHud();
    updateHUD();
    showClueToast('Tanque Jet lleno', 'Gasolina del Exoesqueleto al 100% (misma duración que un vehículo).');
    return;
  }
  if (state.mode !== 'drive' || !vehicles.active) return;
  const car = vehicles.active;
  const d = Math.hypot(car.x - state.gasPos.x, car.z - state.gasPos.z);
  if (d > state.gasRadius) {
    showClueToast('Gasolinera', 'Acercate a la gasolinera marcada en la ciudad.');
    return;
  }
  if (!spendDraccoins(player, 15)) {
    showClueToast('Sin Draccoins', 'Necesitas 15 Draccoins para llenar el tanque.');
    return;
  }
  car.fuel = car.capacity;
  adventureFlag('av6_car_refuel', 'Miztli: Listo. El viaje continúa.');
  showClueToast('Tanque lleno', 'Combustible al 100%.');
}

// ---------- ARMA ----------
function updateAimState() {
  const ch = $('crosshair');
  ch.classList.toggle('aim', state.aiming);
}

function fireWeapon() {
  if (!state.buildMode && state.mode === 'foot' && musicShopSystem && musicShopSystem.equippedId) {
    playEquippedInstrument();
    return;
  }
  if (!COMBAT_ENABLED) return;
  if (state.mode !== 'foot' || state.fireCooldown > 0 || state.reloadTimer > 0) return;
  if (state.nahual !== 'none') return;
  const weapon = getCurrentWeapon(player.loadout);
  const ammoState = getCurrentAmmo(player.loadout);
  if (ammoState.mag <= 0) {
    showClueToast('Sin munición', 'Pulsa R para recargar.');
    state.fireCooldown = 0.3;
    return;
  }
  state.fireCooldown = weapon.cooldown;
  if (viewmodel) viewmodel.kick();
  player.weaponRecoil = 1;
  completeTutorialStep('shoot');
  consumeRound(player.loadout);
  syncWeaponState();
  state.lastAction = 'shot_fired';
  state.lastActionAt = performance.now();
  alertEnemies(weapon.range > 60 ? 42 : 28);

  const aimDir = getAimDirection();
  const horizontal = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
  const muzzle = new THREE.Vector3(player.x, player.y + 1.25, player.z).addScaledVector(horizontal, 0.55);
  const vehicleMeshes = vehicles ? vehicles.cars.flatMap(c => c.hitMeshes || []) : [];
  const destructibleMeshes = destructibles ? destructibles.hitMeshes : [];
  const targetMeshes = state.enemyHitMeshes.concat(vehicleMeshes, state.explosiveHitMeshes, destructibleMeshes);
  let hitSomething = false;

  for (let pellet = 0; pellet < (weapon.pellets || 1); pellet++) {
    const dir = aimDir.clone();
    if (weapon.spread) {
      dir.x += (Math.random() - 0.5) * weapon.spread;
      dir.y += (Math.random() - 0.5) * weapon.spread * 0.7;
      dir.z += (Math.random() - 0.5) * weapon.spread;
      dir.normalize();
    }
    raycaster.set(camera.position, dir);
    raycaster.far = weapon.range;
    const hits = raycaster.intersectObjects(targetMeshes, false);
    let end = muzzle.clone().addScaledVector(dir, weapon.range);
    if (hits.length) {
      const hit = hits[0];
      end = hit.point.clone();
      const data = hit.object.userData;
      hitSomething = true;
      if (data && data.kind === 'enemy' && data.entity) {
        const enemy = data.entity;
        markEnemyHostile(enemy);
        const dmg = data.part === 'head' ? weapon.damage * 2.2 : weapon.damage;
        enemy.hp -= dmg;
        showFloatingText('-' + Math.round(dmg), enemy.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), data.part === 'head' ? '#ffd966' : '#ff7a7a');
        if (enemy.hp <= 0) {
          removeEnemy(enemy);
          awardDraccoins(player, 5);
          showClueToast('Enemigo vencido', '+5 Draccoins.');
        }
      } else if (data && data.kind === 'vehicle' && data.car) {
        data.car.speed *= 0.78;
        showFloatingText('impacto', hit.point, '#ffd966');
      } else if (data && data.kind === 'explosive' && data.entity) {
        explode(data.entity);
      } else if (data && data.kind === 'destructible' && data.entity && destructibles) {
        destructibles.damage(data.entity, weapon.damage, null);
        showFloatingText('-' + Math.round(weapon.damage), hit.point, data.entity.type.material === 'glass' ? '#8de7ff' : '#ffd166');
      }
    }
    addTracer(muzzle, end);
  }
  if (hitSomething) flashHitMarker();
  updateHUD();
}

function meleeAttack() { meleeStrike(MELEE_INFO, '#8df4ff'); }
function kickAttack() { meleeStrike(KICK_INFO, '#ffb14a'); }

function meleeStrike(info, fxColor) {
  if (!COMBAT_ENABLED) return;
  const cdKey = info.id === 'kick' ? 'kickCooldown' : 'meleeCooldown';
  if (state.mode !== 'foot' || state.inventoryOpen || player[cdKey] > 0) return;
  if (state.nahual !== 'none') return;
  if ($('pause').classList.contains('show') || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen) return;
  player[cdKey] = info.cooldown;
  player.attackPose = info.id === 'kick' ? 'kick' : 'punch';
  player.attackPoseT = 0.24;
  const yaw = cam.yaw;
  const origin = { x: player.x, z: player.z };
  let hitSomething = false;
  spawnMeleeFx(scene, player.x, player.y, player.z, yaw, fxColor, info);

  const knock = (t) => {
    const dx = t.x - player.x;
    const dz = t.z - player.z;
    const d = Math.hypot(dx, dz) || 1;
    t.x += (dx / d) * info.knockback;
    t.z += (dz / d) * info.knockback;
  };

  for (const enemy of [...state.enemies]) {
    if (!enemy.alive) continue;
    if (!isMeleeTargetInRange(origin, yaw, enemy, info.range, info.arc)) continue;
    markEnemyHostile(enemy);
    enemy.hp -= info.damage;
    knock(enemy);
    showFloatingText('-' + info.damage, enemy.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), '#ff7a7a');
    hitSomething = true;
    if (enemy.hp <= 0) {
      removeEnemy(enemy);
      awardDraccoins(player, 5);
      showClueToast('Enemigo vencido', '+5 Draccoins.');
    }
  }

  for (const npc of [...state.npcs]) {
    if (!npc.alive) continue;
    if (!isMeleeTargetInRange(origin, yaw, npc, info.range, info.arc)) continue;
    npc.hp -= info.damage;
    npc.hitFlashT = 0.25;
    knock(npc);
    showFloatingText('-' + info.damage, npc.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), '#ffb14a');
    rollWitnesses(npc);
    hitSomething = true;
    if (npc.hp <= 0) {
      const diePos = npc.group.position.clone();
      npc.alive = false;
      removeNpc(npc);
      registerCrime(1);
      showFloatingText('¡NOQUEADO!', diePos.add(new THREE.Vector3(0, 1.9, 0)), '#ff5a5a');
    }
  }

  if (crowd) {
    for (const cit of [...crowd.items]) {
      if (cit.alive === false) continue;
      if (!isMeleeTargetInRange(origin, yaw, cit, info.range, info.arc)) continue;
      if (cit.hp === undefined) cit.hp = 30;
      cit.hp -= info.damage;
      knock(cit);
      showFloatingText('-' + info.damage, cit.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), '#ffb14a');
      rollWitnesses(cit);
      hitSomething = true;
      if (cit.hp <= 0) {
        const diePos = cit.group.position.clone();
        cit.alive = false;
        scene.remove(cit.group);
        if (cit.api) cit.api.dispose();
        crowd.items = crowd.items.filter(i => i !== cit);
        registerCrime(1);
        showFloatingText('¡NOQUEADO!', diePos.add(new THREE.Vector3(0, 1.9, 0)), '#ff5a5a');
      }
    }
  }

  for (const cop of [...state.police]) {
    if (!cop.alive) continue;
    if (!isMeleeTargetInRange(origin, yaw, cop, info.range, info.arc)) continue;
    cop.hp -= info.damage;
    cop.hitFlashT = 0.25;
    knock(cop);
    showFloatingText('-' + info.damage, cop.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), '#7ab0ff');
    if (performance.now() - state.lastCrimeAt > 2500) registerCrime(1);
    hitSomething = true;
    if (cop.hp <= 0) {
      const diePos = cop.group.position.clone();
      cop.alive = false;
      removePolice(cop);
      registerCrime(1);
      showFloatingText('¡Policía caído!', diePos.add(new THREE.Vector3(0, 1.9, 0)), '#ff5a5a');
    }
  }

  if (destructibles) {
    for (const prop of [...destructibles.props]) {
      if (!prop.active || prop.destroyed) continue;
      if (!isMeleeTargetInRange(origin, yaw, prop, info.range + 0.4, info.arc)) continue;
      destructibles.damage(prop, info.damage, null);
      showFloatingText('-' + info.damage, new THREE.Vector3(prop.x, prop.y + 1.1, prop.z), '#ffd166');
      hitSomething = true;
    }
  }

  if (vehicles) {
    for (const car of vehicles.cars) {
      if (car.destroyed) continue;
      if (!isMeleeTargetInRange(origin, yaw, car, info.range + 1.0, info.arc)) continue;
      car.speed *= 0.6;
      hitSomething = true;
    }
  }

  if (hitSomething) flashHitMarker();
  updateHUD();
}

function rollWitnesses(victim) {
  let joined = 0;
  for (const npc of state.npcs) {
    if (!npc.alive || npc === victim || npc.hostile) continue;
    const d = Math.hypot(npc.x - player.x, npc.z - player.z);
    if (d > 14) continue;
    if (Math.random() < 0.5 && joined < 3) {
      npc.hostile = true;
      npc.lastCombatAt = performance.now();
      if (npc.bodyMat) npc.bodyMat.emissive.setHex(0x551111);
      joined++;
      showFloatingText('¡Te vio!', npc.group.position.clone().add(new THREE.Vector3(0, 2.1, 0)), '#ffd166');
    }
  }
  if (crowd) {
    for (const cit of crowd.items) {
      if (cit.alive === false || cit === victim || cit.hostile) continue;
      const d = Math.hypot(cit.x - player.x, cit.z - player.z);
      if (d > 14) continue;
      if (Math.random() < 0.5 && joined < 3) {
        cit.hostile = true;
        cit.lastCombatAt = performance.now();
        cit.attackCd = 0;
        joined++;
        showFloatingText('¡Te vio!', cit.group.position.clone().add(new THREE.Vector3(0, 2.1, 0)), '#ffd166');
      }
    }
  }
}

function updateNpcAi(dt) {
  const now = performance.now();
  for (const npc of [...state.npcs]) {
    if (!npc.alive) continue;
    const y = world.getGround(npc.x, npc.z, npc.group.position.y);
    if (npc.hitFlashT > 0) {
      npc.hitFlashT -= dt;
      if (npc.bodyMat) npc.bodyMat.emissive.setHex(npc.hitFlashT > 0 ? 0x441111 : 0x000000);
    }
    if (npc.hostile) {
      const dx = player.x - npc.x;
      const dz = player.z - npc.z;
      const dist = Math.hypot(dx, dz);
      if (now - npc.lastCombatAt > 15000 || state.mode === 'talk') {
        npc.hostile = false;
        if (npc.bodyMat) npc.bodyMat.emissive.setHex(0x000000);
      } else {
        if (dist > 1.4 && dist < 26 && state.mode !== 'drive') {
          const step = 2.1 * dt;
          npc.x += (dx / dist) * step;
          npc.z += (dz / dist) * step;
        }
        npc.group.rotation.y = Math.atan2(dx, dz);
        npc.attackCd = Math.max(0, npc.attackCd - dt);
        if (dist < 1.7 && state.mode === 'foot' && npc.attackCd <= 0) {
          npc.attackCd = 1.4;
          npc.lastCombatAt = now;
          damagePlayer(6);
        }
      }
      if (npc.modelApi) npc.modelApi.update(dt, { state: npc.hostile && dist > 1.4 ? 'walk' : 'idle', speed: npc.hostile && dist > 1.4 ? 2.0 : 0 });
    }
    npc.group.position.set(npc.x, y, npc.z);
    if (npc.katti && !npc.talking && npc !== state.dialogueTarget) {
      npc.group.rotation.y = (npc.baseYaw || 0) + Math.sin(now * 0.0013) * 0.28;
      npc.group.position.y += Math.abs(Math.sin(now * 0.0027)) * 0.035;
      if (npc.modelApi) npc.modelApi.update(dt, { state: 'idle', speed: 0 });
    }
  }

  if (crowd) {
    for (const cit of [...crowd.items]) {
      if (cit.alive === false || !cit.hostile) continue;
      const dx = player.x - cit.x;
      const dz = player.z - cit.z;
      const dist = Math.hypot(dx, dz);
      if (now - (cit.lastCombatAt || 0) > 15000 || state.mode === 'talk') {
        cit.hostile = false;
        continue;
      }
      if (dist > 1.4 && dist < 26 && state.mode !== 'drive') {
        const step = 2.1 * dt;
        cit.x += (dx / dist) * step;
        cit.z += (dz / dist) * step;
      }
      cit.group.rotation.y = Math.atan2(dx, dz);
      cit.attackCd = Math.max(0, (cit.attackCd || 0) - dt);
      if (dist < 1.7 && state.mode === 'foot' && (cit.attackCd || 0) <= 0) {
        cit.attackCd = 1.4;
        cit.lastCombatAt = now;
        damagePlayer(6);
      }
      if (cit.api) cit.api.update(dt, { state: dist > 1.4 ? 'walk' : 'idle', speed: 2.0 });
      const y = world.getGround(cit.x, cit.z, cit.group.position.y);
      cit.group.position.set(cit.x, y, cit.z);
    }
  }
}

// ---------- BUSQUEDA (WANTED) Y POLICIA ----------

function registerCrime(stars = 1, reason = '') {
  state.lastCrimeAt = performance.now();
  addWanted(stars, reason);
}

function addWanted(stars, reason = '') {
  const prev = state.wanted;
  state.wanted = Math.min(6, state.wanted + stars);
  if (state.wanted === prev) return;
  const msgs = {
    1: 'La policía te busca con calma.',
    2: 'Más policías se suman a la búsqueda.',
    3: 'Patrullas en camino.',
    4: 'La persecución se intensifica.',
    5: 'Toda la patrulla está tras de ti.',
    6: 'Búsqueda aérea: la avioneta te ilumina.'
  };
  showClueToast('NIVEL DE BÚSQUEDA ' + '★'.repeat(state.wanted), reason || msgs[state.wanted] || '');
  const el = $('wanted-stars');
  if (el) {
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }
  updateWantedRoster(true);
  updateHUD();
}

function wantedFootPoliceCount() {
  if (state.wanted <= 0) return 0;
  if (state.wanted === 1) return 2;
  return state.wanted + 2;
}

function wantedPatrolCount() {
  if (state.wanted < 3) return 0;
  if (state.wanted === 3) return 1;
  if (state.wanted === 4) return 2;
  if (state.wanted === 5) return 3;
  return 2;
}

function wantedSpeed() {
  if (state.wanted === 1) return 1.9;
  if (state.wanted === 2) return 2.4;
  if (state.wanted === 3) return 2.7;
  if (state.wanted === 4) return 3.0;
  return 3.4;
}

function pickPoliceSpawn() {
  const focusX = state.mode === 'drive' && vehicles.active ? vehicles.active.x : player.x;
  const focusZ = state.mode === 'drive' && vehicles.active ? vehicles.active.z : player.z;
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 34 + Math.random() * 22;
    const x = focusX + Math.sin(a) * d;
    const z = focusZ + Math.cos(a) * d;
    if (!isInsideWorld(x, z)) continue;
    const h = terrain.heightAt(x, z);
    if (h < SEA_LEVEL + 0.4) continue;
    let blocked = false;
    const colliders = world.getCollidersNear({ x, z }, 3);
    for (const c of colliders) {
      if (x > c.min.x - 1 && x < c.max.x + 1 && z > c.min.z - 1 && z < c.max.z + 1) { blocked = true; break; }
    }
    if (blocked) continue;
    return { x, z };
  }
  return { x: focusX + 30, z: focusZ + 30 };
}

function createPolice(x, z) {
  const modelApi = createNpcHumanoid({ category: 'city', seed: 'police:' + x + ':' + z, color: '#2b4a8a', role: 'police' });
  let group;
  if (modelApi) {
    group = modelApi.group;
  } else {
    group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b4a8a, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.05, 8), bodyMat);
    body.position.y = 0.65;
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshStandardMaterial({ color: 0xe8c8a0 }));
    head.position.y = 1.45;
    group.add(head);
  }
  const alertMark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2),
    new THREE.MeshStandardMaterial({ color: 0x4a90ff, emissive: 0x2244ff, emissiveIntensity: 0.9 })
  );
  alertMark.position.y = 2.1;
  alertMark.visible = false;
  group.add(alertMark);
  group.traverse(c => { if (c.isMesh) { c.castShadow = true; } });
  group.position.set(x, terrain.heightAt(x, z), z);
  scene.add(group);
  const cop = {
    group, x, z, modelApi,
    hp: 45, maxHp: 45, alive: true,
    attackCd: 0, hitFlashT: 0,
    lastSeenX: x, lastSeenZ: z,
    searchAngle: Math.random() * Math.PI * 2,
    bodyMat: modelApi && modelApi.parts && modelApi.parts.body ? modelApi.parts.body.material : null,
    alertMark
  };
  state.police.push(cop);
  return cop;
}

function removePolice(cop) {
  if (!cop) return;
  scene.remove(cop.group);
  cop.group.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
      else c.material.dispose();
    }
  });
  state.police = state.police.filter(p => p !== cop);
}

function spawnPatrol() {
  const focusX = player.x;
  const focusZ = player.z;
  const roadPt = nearestRoadPoint(focusX, focusZ);
  const spawn = roadPt || { x: focusX + 60, z: focusZ + 60 };
  const angle = Math.atan2(focusX - spawn.x, focusZ - spawn.z);
  const y = world.getGround(spawn.x, spawn.z, 0);
  const car = vehicles.spawnParked({
    x: spawn.x, z: spawn.z, angle, preset: 'sedan',
    color: '#1a2f5a', accentColor: '#e8e8e8', chunkKey: 'patrol', y
  }, terrain.seedText);
  car.stolen = true;
  car.parked = false;
  car.patrol = true;
  car.fuel = car.capacity;
  const lightBar = new THREE.Group();
  lightBar.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0x111111 })));
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  red.position.set(-0.2, 0.08, 0);
  const blue = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x2244ff }));
  blue.position.set(0.2, 0.08, 0);
  lightBar.add(red, blue);
  lightBar.position.set(0, 1.35, -0.15);
  car.group.add(lightBar);
  const pat = { car, red, blue, attackCd: 0 };
  state.patrols.push(pat);
  return pat;
}

function removePatrol(pat) {
  if (!pat) return;
  vehicles.removeCar(pat.car);
  state.patrols = state.patrols.filter(p => p !== pat);
}

function spawnPolicePlane() {
  const focusX = player.x;
  const focusZ = player.z;
  const y = world.getGround(focusX, focusZ, 0);
  const car = vehicles.spawnCustom({
    name: 'Busqueda Aerea',
    params: {
      bodyStyle: 'avioneta', color: '#e8ecf4', accentColor: '#2b4a8a',
      length: 3.6, width: 4.6, height: 1.3, wheelRadius: 0.2, wheelWidth: 0.18,
      rimId: 'sport', turbo: false, flight: true,
      maxAltitude: 80, hoverHeight: 2
    }
  }, focusX + 20, focusZ + 20, 0, 'police', y);
  car.stolen = true;
  car.parked = false;
  car.policePlane = true;
  const spot = new THREE.SpotLight(0xbfe0ff, 0, 70, 0.5, 0.6, 1.4);
  spot.position.set(0, -0.6, 0);
  spot.target.position.set(focusX, 0, focusZ);
  car.group.add(spot);
  car.group.add(spot.target);
  const beamHolder = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 30, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.rotation.x = Math.PI / 2;
  beam.position.z = 15;
  beamHolder.add(beam);
  car.group.add(beamHolder);
  state.policePlane = { car, spot, beamHolder, beam };
}

function removePolicePlane() {
  const pl = state.policePlane;
  if (!pl) return;
  vehicles.removeCar(pl.car);
  state.policePlane = null;
}

function clearPolice() {
  for (const cop of [...state.police]) removePolice(cop);
  for (const pat of [...state.patrols]) removePatrol(pat);
  removePolicePlane();
}

function updateWantedRoster(force = false) {
  if (state.wanted <= 0) {
    if (state.police.length || state.patrols.length || state.policePlane) clearPolice();
    return;
  }
  const footCap = wantedFootPoliceCount();
  const patrolCap = wantedPatrolCount();
  if (force) {
    while (state.police.length > footCap) removePolice(state.police[0]);
  }
  if (force || state.police.length < footCap) {
    let guard = 0;
    while (state.police.length < footCap && guard++ < 12) {
      const s = pickPoliceSpawn();
      createPolice(s.x, s.z);
    }
  }
  let guard = 0;
  while (state.patrols.length < patrolCap && guard++ < 6) spawnPatrol();
  while (state.patrols.length > patrolCap) removePatrol(state.patrols[0]);
  if (state.wanted >= 6 && !state.policePlane) spawnPolicePlane();
  if (state.wanted < 6 && state.policePlane) removePolicePlane();
}

function updatePolice(dt) {
  const now = performance.now();
  const target = state.mode === 'drive' && vehicles.active
    ? { x: vehicles.active.x, z: vehicles.active.z }
    : { x: player.x, z: player.z };
  const speed = wantedSpeed();
  const detect = (player.crouch ? 10 : 14) + Math.min(9, state.wanted * 1.5);
  for (const cop of [...state.police]) {
    if (!cop.alive) continue;
    const dx = target.x - cop.x;
    const dz = target.z - cop.z;
    const dist = Math.hypot(dx, dz);
    const seen = dist < detect;
    if (seen) {
      cop.lastSeenX = target.x;
      cop.lastSeenZ = target.z;
      cop.alertMark.visible = true;
    }
    const ldx = cop.lastSeenX - cop.x;
    const ldz = cop.lastSeenZ - cop.z;
    const ldist = Math.hypot(ldx, ldz);
    if (ldist > 1.3) {
      const step = (seen ? speed : Math.min(speed, 1.9)) * dt;
      cop.x += (ldx / ldist) * step;
      cop.z += (ldz / ldist) * step;
    } else if (!seen) {
      cop.searchAngle += dt * 0.8;
      cop.x += Math.sin(cop.searchAngle) * 1.2 * dt;
      cop.z += Math.cos(cop.searchAngle) * 1.2 * dt;
    }
    const y = world.getGround(cop.x, cop.z, cop.group.position.y);
    cop.group.position.set(cop.x, y, cop.z);
    const faceDx = seen ? dx : ldx;
    const faceDz = seen ? dz : ldz;
    if (Math.hypot(faceDx, faceDz) > 0.1) cop.group.rotation.y = Math.atan2(faceDx, faceDz);
    cop.attackCd = Math.max(0, cop.attackCd - dt);
    if (cop.hitFlashT > 0) {
      cop.hitFlashT -= dt;
      if (cop.bodyMat) cop.bodyMat.emissive.setHex(cop.hitFlashT > 0 ? 0x223366 : 0x000000);
    }
    if (dist < 1.7 && cop.attackCd <= 0 && state.mode !== 'talk') {
      cop.attackCd = 1.3;
      damagePlayer(state.wanted >= 4 ? 12 : 8);
    }
    if (cop.modelApi) cop.modelApi.update(dt, { state: ldist > 1.3 ? 'walk' : 'idle', speed: ldist > 1.3 ? (seen ? speed : 1.6) : 0 });
  }
}

function updatePatrols(dt) {
  const now = performance.now();
  const focusX = state.mode === 'drive' && vehicles.active ? vehicles.active.x : player.x;
  const focusZ = state.mode === 'drive' && vehicles.active ? vehicles.active.z : player.z;
  for (const pat of [...state.patrols]) {
    const car = pat.car;
    if (!car || car.destroyed) { removePatrol(pat); continue; }
    const blink = Math.sin(now * 0.008) > 0;
    if (pat.red) pat.red.material.color.setHex(blink ? 0xff2222 : 0x660000);
    if (pat.blue) pat.blue.material.color.setHex(blink ? 0x2244ff : 0x000066);
    const dist = Math.hypot(focusX - car.x, focusZ - car.z);
    let tx;
    let tz;
    if (dist < 60) {
      tx = focusX;
      tz = focusZ;
    } else {
      const pt = nearestRoadPoint(focusX, focusZ);
      if (pt && Math.hypot(pt.x - car.x, pt.z - car.z) < 10) {
        tx = focusX;
        tz = focusZ;
      } else if (pt) {
        tx = pt.x;
        tz = pt.z;
      } else {
        tx = focusX;
        tz = focusZ;
      }
    }
    const dx = tx - car.x;
    const dz = tz - car.z;
    const desired = Math.atan2(dx, dz);
    let diff = desired - car.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const steer = clamp(-diff * 1.6, -1, 1);
    let throttle = 1;
    if (Math.abs(diff) > 1.0) throttle = 0.25;
    else if (Math.abs(diff) > 0.5) throttle = 0.55;
    else if (Math.abs(diff) > 0.25) throttle = 0.8;
    if (dist < 9) throttle = 0.45;
    vehicles.updateCar(car, dt, { throttle, steer, brake: false, turbo: false, ascend: false, descend: false }, world, now, { advanced: true, infiniteFuel: true });
    pat.attackCd = Math.max(0, pat.attackCd - dt);
    if (dist < 2.6 && pat.attackCd <= 0 && Math.abs(car.speed) > 4 && state.mode !== 'talk') {
      pat.attackCd = 1.5;
      damagePlayer(6);
      showFloatingText('¡EMBESTIDA!', new THREE.Vector3(player.x, player.y + 1.5, player.z), '#ffd166');
    }
  }
}

function updatePolicePlane(dt) {
  const pl = state.policePlane;
  if (!pl) return;
  const car = pl.car;
  const focusX = state.mode === 'drive' && vehicles.active ? vehicles.active.x : player.x;
  const focusZ = state.mode === 'drive' && vehicles.active ? vehicles.active.z : player.z;
  const focusY = state.mode === 'drive' && vehicles.active ? vehicles.active.group.position.y : player.y;
  state.planeOrbit += dt * 0.45;
  const R = 20;
  const alt = 26 + Math.sin(state.planeOrbit * 1.3) * 3;
  const px = focusX + Math.sin(state.planeOrbit) * R;
  const pz = focusZ + Math.cos(state.planeOrbit) * R;
  const ground = world.getGround(px, pz, alt);
  car.x = px;
  car.z = pz;
  car.group.position.set(px, ground + alt, pz);
  car.group.rotation.y = Math.atan2(focusX - px, focusZ - pz);
  car.group.rotation.x = clamp(-(focusY - car.group.position.y) * 0.015, -0.25, 0.25);
  const darkness = 1 - clamp(state.dayFactor || 0, 0, 1);
  pl.spot.intensity = 8 + darkness * 46;
  pl.spot.target.position.set(focusX, focusY, focusZ);
  pl.spot.target.updateMatrixWorld();
  pl.beam.material.opacity = 0.08 + darkness * 0.2;
  car.group.updateMatrixWorld();
  const aimLocal = car.group.worldToLocal(new THREE.Vector3(focusX, focusY + 1, focusZ)).normalize();
  pl.beamHolder.rotation.set(0, 0, 0);
  pl.beamHolder.lookAt(aimLocal);
}

function updateWanted(dt) {
  const now = performance.now();
  if (state.wanted <= 0) return;
  state.wantedRosterT = (state.wantedRosterT || 0) - dt;
  if (state.wantedRosterT <= 0) {
    state.wantedRosterT = 2;
    updateWantedRoster(false);
  }
  const focusX = state.mode === 'drive' && vehicles.active ? vehicles.active.x : player.x;
  const focusZ = state.mode === 'drive' && vehicles.active ? vehicles.active.z : player.z;
  for (const cop of [...state.police]) {
    const d = Math.hypot(cop.x - focusX, cop.z - focusZ);
    if (d > 260) {
      removePolice(cop);
      const s = pickPoliceSpawn();
      createPolice(s.x, s.z);
    }
  }
  let nearest = Infinity;
  for (const cop of state.police) nearest = Math.min(nearest, Math.hypot(cop.x - focusX, cop.z - focusZ));
  for (const pat of state.patrols) nearest = Math.min(nearest, Math.hypot(pat.car.x - focusX, pat.car.z - focusZ));
  const safe = nearest > 55;
  const calm = now - state.lastCrimeAt > 8000;
  if (safe && calm) {
    state.wantedDecay += (player.crouch ? 1.35 : 1) * dt;
    if (state.wantedDecay >= 4) {
      state.wantedDecay = 0;
      state.wanted -= 1;
      if (state.wanted <= 0) {
        state.wanted = 0;
        updateWantedRoster(true);
        showClueToast('Búsqueda terminada', 'Perdiste a la policía.');
      } else {
        showClueToast('Búsqueda reducida', 'Nivel ' + '★'.repeat(state.wanted));
        updateWantedRoster(true);
      }
    }
  } else {
    state.wantedDecay = 0;
  }
}

function reloadWeapon() {
  if ($('pause').classList.contains('show') || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen) return;
  if (state.mode !== 'foot' || state.reloadTimer > 0) return;
  if (!canReload(player.loadout)) return;
  state.reloadTimer = getCurrentWeapon(player.loadout).reload;
  if (viewmodel) viewmodel.startReload(state.reloadTimer);
  showClueToast('Recargando', getCurrentWeapon(player.loadout).name + '...');
}

function finishReload() {
  const take = completeReload(player.loadout);
  syncWeaponState();
  if (take > 0) showClueToast('Arma lista', '+' + take + ' balas cargadas.');
  updateHUD();
}

function switchPlayerWeapon(indexOrId) {
  if (state.mode !== 'foot') return;
  const weapon = switchWeapon(player.loadout, indexOrId);
  if (!weapon) return;
  completeTutorialStep('switch');
  state.reloadTimer = 0;
  syncWeaponState();
  updatePlayerWeaponModel();
  updateHUD();
  showClueToast('Arma equipada', weapon.name + ' · ' + getCurrentAmmo(player.loadout).mag + '/' + getCurrentAmmo(player.loadout).reserve);
}

function openInventory() {
  if (!state.started || state.inventoryOpen || state.mode === 'talk') return;
  state.inventoryOpen = true;
  adventureFlag('av2_inventory', 'Miztli: Revisa lo que llevas. Todo cuenta en el Eterno Ahora.');
  document.exitPointerLock();
  $('inventory-modal').classList.add('show');
  if (uiNav) uiNav.open($('inventory-modal'), { onBack: closeInventory, hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR' });
  if (inventoryPadTimer) clearInterval(inventoryPadTimer);
  inventoryPadTimer = setInterval(() => {
    if (!state.inventoryOpen) {
      clearInterval(inventoryPadTimer);
      inventoryPadTimer = null;
      return;
    }
    if (!gamepad) return;
    const pad = gamepad.poll();
    if (pad.connected && pad.justPressed.pause) closeInventory();
  }, 80);
  renderSingleInventory();
}

function inventoryOptions() {
  const weaponPrices = {};
  for (const weapon of getWeaponList()) weaponPrices[weapon.id] = weaponPrice(weapon.id);
  const ammoPacks = {};
  for (const type of getAmmoTypes()) ammoPacks[type.id] = ammoPack(type.id);
  return {
    points: player.draccoins,
    pointsLabel: 'DRACCOINS',
    orbs: player.orbsRescued,
    extraLives: player.extraLives,
    combat: false,
    grappleOwned: hasGrapple(),
    catMaskOwned: hasCatMask(),
    weaponPrices,
    ammoPacks,
    grapplePrice: grapplePrice(),
    torchCount: torchSystem ? torchSystem.owned : 0,
    torchPlaced: torchSystem ? torchSystem.placedCount : 0,
    torchPrice: Math.max(0, Math.round(Number(getEconomy().torchPrice) || 30)),
    flashlightEnabled: !!(flashlight && flashlight.isOn),
    flashlightCharge: flashlight ? flashlight.percent : 0,
    flashlightBatteries: flashlight ? flashlight.batteries : 0,
    batteryPrice: Math.max(0, Math.round(Number(getEconomy().batteryPrice) || 25)),
    instruments: musicShopSystem ? musicShopSystem.ownedList() : [],
    equippedInstrumentId: musicShopSystem ? musicShopSystem.equippedId : null,
    consumables: listConsumables(),
    onUseConsumable: (id) => {
      useConsumableById(id);
      renderSingleInventory();
    },
    onClose: closeInventory,
    onSelectWeapon: (id) => {
      switchPlayerWeapon(id);
      closeInventory();
    },
    onBuyWeapon: buySingleWeapon,
    onBuyAmmo: buySingleAmmo,
    onBuyGrapple: buySingleGrapple,
    onBuyTorch: buyTorch,
    onToggleFlashlight: toggleFlashlight,
    onBuyBattery: buyBattery,
    onEquipInstrument: (id) => {
      equipInstrument(id);
      renderSingleInventory();
    },
    onUnequipInstrument: () => {
      unequipInstrument();
      renderSingleInventory();
    }
  };
}

function renderSingleInventory() {
  const content = $('inventory-content');
  if (!content) return;
  renderInventory(content, player, inventoryOptions());
}

function buySingleWeapon(id) {
  if (ownsWeapon(player, id)) return;
  const cost = weaponPrice(id);
  if (!spendDraccoins(player, cost)) {
    showClueToast('Sin Draccoins', 'Necesitas ' + cost + ' Draccoins para ' + id + '.');
    return;
  }
  grantWeapon(player, id);
  unlockWeapon(player.loadout, id, { equip: true, fill: true });
  syncWeaponState();
  showClueToast('Arma comprada', id + ' desbloqueada y equipada.');
  updateHUD();
  renderSingleInventory();
}

function buySingleAmmo(typeId) {
  const types = getAmmoTypes();
  const type = types.find(t => t.id === typeId);
  const weapon = getWeaponList().find(w => w.ammoType === typeId);
  if (!type || !weapon || !ownsWeapon(player, weapon.id)) return;
  const pack = ammoPack(typeId);
  const stateAmmo = player.loadout.weapons[weapon.id];
  if (!stateAmmo) return;
  const max = type.maxReserve || 999;
  if (stateAmmo.reserve >= max) {
    showClueToast('Munición completa', 'No puedes llevar más ' + type.name + '.');
    return;
  }
  if (!spendDraccoins(player, pack.price)) {
    showClueToast('Sin Draccoins', 'Necesitas ' + pack.price + ' Draccoins.');
    return;
  }
  const added = addAmmo(player.loadout, typeId, pack.amount);
  if (added <= 0) {
    awardDraccoins(player, pack.price);
    showClueToast('Munición completa', 'No puedes llevar más ' + type.name + '.');
    return;
  }
  syncWeaponState();
  showClueToast('Munición comprada', '+' + added + ' ' + type.name);
  updateHUD();
  renderSingleInventory();
}

function buySingleGrapple() {
  if (player.grappleOwned) return;
  const cost = grapplePrice();
  if (!spendDraccoins(player, cost)) {
    showClueToast('Sin Draccoins', 'Necesitas ' + cost + ' Draccoins para el gancho.');
    return;
  }
  grantGrapple(player);
  if (hiddenGrapple) {
    hiddenGrapple.dispose();
    hiddenGrapple = null;
  }
  state.mapLandmarks = (state.mapLandmarks || []).filter(lm => lm.id !== 'hidden_grapple');
  state.mapStaticCanvas = null;
  showClueToast('Gancho comprado', 'Apunta a una pared y pulsa E para lanzarlo.');
  updateHUD();
  renderSingleInventory();
}

function closeInventory() {
  if (!state.inventoryOpen) return;
  state.inventoryOpen = false;
  if (inventoryPadTimer) {
    clearInterval(inventoryPadTimer);
    inventoryPadTimer = null;
  }
  $('inventory-modal').classList.remove('show');
  if (uiNav) uiNav.close($('inventory-modal'));
  if (state.started && !$('pause').classList.contains('show') && !state.mapOpen && !state.journalOpen && !state.chatOpen) requestLock();
}

function toggleInventory() {
  if (rpgBag) {
    if (!rpgBag.opened) document.exitPointerLock();
    rpgBag.toggleModal('bag');
    return;
  }
  if (state.inventoryOpen) closeInventory();
  else openInventory();
}

function previewInstrumentSound(id) {
  if (!audio) return false;
  audio.ensureStarted();
  return playInstrumentSound(id, audio, { preview: true });
}

function researchInstrument(id) {
  if (!musicShopSystem) return false;
  const item = getInstrument(id);
  if (!item) return false;
  if (musicShopSystem.research(id)) {
    if (exoskeleton) exoskeleton.addKnowledge('acustica', 10, `Investigación en Lutería: ${item.name}`, id);
    if (parallelLog) parallelLog.completeStep('plan_a', 'a1', 'Fundamentos acústicos estudiados en Lutería.');
    showClueToast('Investigación musical', item.name + ': ' + item.fact);
  }
  adventureFlag('av5_research', 'Miztli: Ahora conoces su historia. La memoria también suena.');
  return true;
}

function buyInstrument(id) {
  if (!musicShopSystem) return false;
  const item = getInstrument(id);
  if (!item) return false;
  if (musicShopSystem.isOwned(id)) {
    adventureFlag('av5_buy', 'Miztli: Ese instrumento ya es tuyo.');
    return true;
  }
  if (!spendDraccoins(player, item.price)) {
    showClueToast('Sin Draccoins', 'Necesitas ' + item.price + ' Draccoins para ' + item.name + '.');
    return false;
  }
  musicShopSystem.buy(id);
  adventureFlag('av5_buy', 'Miztli: El instrumento es tuyo. Ahora hazlo sonar.');
  updateHUD();
  updateEquippedWidget();
  showClueToast('Instrumento comprado', item.name + ' · investígalo o equípalo para tocar.');
  return true;
}

function equipInstrument(id) {
  if (!musicShopSystem || !musicShopSystem.isOwned(id)) return false;
  const item = musicShopSystem.equip(id);
  if (!item) return false;
  attachEquippedInstrument();
  adventureFlag('av5_equip', 'Miztli: Llévalo contigo. La música es parte del viaje.');
  updateEquippedWidget();
  showClueToast('Instrumento equipado', item.name + ' · clic o botón de disparo para tocar.');
  return true;
}

function unequipInstrument() {
  if (!musicShopSystem) return;
  musicShopSystem.unequip();
  attachEquippedInstrument();
  updateEquippedWidget();
  showClueToast('Instrumento guardado', 'Vuelves a llevar las manos libres.');
}

function attachEquippedInstrument() {
  if (instrumentHolder && instrumentHolder.parent) instrumentHolder.parent.remove(instrumentHolder);
  instrumentHolder = null;
  instrumentModel = null;
  player.instrumentHolder = null;
  if (!musicShopSystem || !musicShopSystem.equippedId) return;
  if (!player.characterApi) return;
  const id = musicShopSystem.equippedId;
  const item = getInstrument(id);
  if (!item) return;
  const holder = new THREE.Group();
  const model = createInstrumentModel(id);
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.sub(center);
  const hold = instrumentHold(id);
  model.scale.setScalar(hold.scale);
  holder.add(model);
  holder.position.set(hold.pos[0], hold.pos[1], hold.pos[2]);
  holder.rotation.set(hold.rot[0], hold.rot[1], hold.rot[2]);
  holder.userData.baseRot = holder.rotation.clone();
  const parts = player.characterApi.parts;
  if (parts && parts.armR) parts.armR.add(holder);
  else player.characterApi.group.add(holder);
  instrumentHolder = holder;
  instrumentModel = model;
  player.instrumentHolder = holder;
}

function updateInstrumentAttachment(dt) {
  if (instrumentCooldown > 0) instrumentCooldown = Math.max(0, instrumentCooldown - dt);
  if (instrumentPlayT > 0) instrumentPlayT = Math.max(0, instrumentPlayT - dt);
  if (!instrumentHolder) return;
  const visible = state.mode === 'foot' && !state.firstPerson
    && !state.photoMode && state.nahual === 'none' && !state.driving && !state.swimming;
  instrumentHolder.visible = visible;
  const base = instrumentHolder.userData.baseRot || { x: 0, y: 0, z: 0 };
  const strum = instrumentPlayT > 0 ? Math.sin((1 - instrumentPlayT / 0.45) * Math.PI * 3) * 0.28 : 0;
  instrumentHolder.rotation.set(base.x, base.y + strum, base.z + strum * 0.5);
}

function playEquippedInstrument() {
  if (!musicShopSystem || !musicShopSystem.equippedId) return false;
  if (state.mode !== 'foot' || state.driving || state.photoMode) return false;
  if (instrumentCooldown > 0) return false;
  instrumentCooldown = 0.34;
  instrumentPlayT = 0.45;
  if (audio) audio.ensureStarted();
  adventureFlag('av5_play', 'Miztli: Esa melodía ya forma parte del Eterno Ahora.');
  if (exoskeleton) {
    const nowMs = performance.now();
    if (!state._lastMusicExoAt || nowMs - state._lastMusicExoAt > 5000) {
      state._lastMusicExoAt = nowMs;
      exoskeleton.addKnowledge('acustica', 4, 'Práctica acústica en campo');
    }
  }
  state.lastMusicPlayedAt = performance.now();
  if (soulSystem) {
    const inst = getInstrument(musicShopSystem.equippedId);
    soulSystem.recordAction('music_played', `Tocaste ${inst ? inst.name : 'tu instrumento'} en Hikland`);
  }
  return playInstrumentSound(musicShopSystem.equippedId, audio, { preview: false });
}

function openMusicShop(shop) {
  if (!shop || !musicShopSystem || !musicShopUI || state.musicShopOpen) return;
  state.musicShopOpen = true;
  document.exitPointerLock();
  musicShopUI.open({
    shop: musicShopSystem,
    callbacks: {
      getDraccoins: () => player.draccoins,
      onResearch: researchInstrument,
      onStudyAcoustics: studyInstrumentAcoustics,
      onBuy: buyInstrument,
      onEquip: equipInstrument,
      onUnequip: unequipInstrument,
      onPreview: previewInstrumentSound,
      onClose: handleMusicShopClosed
    }
  });
  const modal = $('music-shop-modal');
  if (uiNav && modal) uiNav.open(modal, { onBack: closeMusicShop, hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR' });
}

function handleMusicShopClosed() {
  state.musicShopOpen = false;
  const modal = $('music-shop-modal');
  if (uiNav && modal) uiNav.close(modal);
  if (state.started && !state.dialogueState && !state.journalOpen && !state.chatOpen && !state.mapOpen
    && !state.controlsOpen && !state.inventoryOpen && !$('pause').classList.contains('show')) {
    requestLock();
  }
}

function closeMusicShop() {
  if (!state.musicShopOpen) return;
  if (musicShopUI) musicShopUI.close();
  if (state.musicShopOpen) handleMusicShopClosed();
}

function addTracer(from, to) {
  if (tracers) tracers.spawn(from, to);
}

function flashHitMarker() {
  const ch = $('crosshair');
  ch.classList.add('hit');
  setTimeout(() => ch.classList.remove('hit'), 120);
}

// ---------- ENEMIGOS ----------
function markEnemyHostile(enemy, now = performance.now()) {
  if (!enemy || !enemy.alive) return;
  enemy.hostile = true;
  enemy.lastCombatAt = now;
  if (enemy.alertMark) enemy.alertMark.visible = true;
  if (enemy.bodyMat) {
    enemy.bodyMat.emissive.setHex(0x551111);
    enemy.bodyMat.emissiveIntensity = 0.65;
  }
}

function calmEnemy(enemy) {
  if (!enemy) return;
  enemy.hostile = false;
  if (enemy.alertMark) enemy.alertMark.visible = false;
  if (enemy.bodyMat) {
    enemy.bodyMat.emissive.setHex(0x000000);
    enemy.bodyMat.emissiveIntensity = 0;
  }
}

function alertEnemies(radius = 32, specific = null) {
  const now = performance.now();
  state.lastAttackAt = now;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const d = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    if (enemy === specific || d <= radius) markEnemyHostile(enemy, now);
  }
}

function updateEnemies(dt) {
  const now = performance.now();
  const target = state.mode === 'drive' && vehicles.active
    ? new THREE.Vector3(vehicles.active.x, 0, vehicles.active.z)
    : new THREE.Vector3(player.x, 0, player.z);

  for (const enemy of [...state.enemies]) {
    if (!enemy.alive) continue;
    const dx = target.x - enemy.x;
    const dz = target.z - enemy.z;
    const dist = Math.hypot(dx, dz);
    const y = world.getGround(enemy.x, enemy.z, enemy.group.position.y);

    if (enemy.hostile) {
      if (now - enemy.lastCombatAt > 18000) {
        calmEnemy(enemy);
      } else {
        if (dist < 26 && dist > 1.4) {
          const step = 2.6 * dt;
          enemy.x += (dx / dist) * step;
          enemy.z += (dz / dist) * step;
        }
        enemy.group.rotation.y = Math.atan2(dx, dz);
        enemy.attackCd = Math.max(0, enemy.attackCd - dt);
        if (dist < 1.7 && state.mode === 'foot' && enemy.attackCd <= 0) {
          enemy.attackCd = 1.2;
          enemy.lastCombatAt = now;
          damagePlayer(9);
        }
      }
    } else if (enemy.alertMark) {
      enemy.alertMark.visible = false;
    }

    if (enemy.modelApi) enemy.modelApi.update(dt, { state: enemy.hostile && dist > 1.4 ? 'walk' : 'idle', speed: enemy.hostile && dist > 1.4 ? 2.4 : 0 });
    enemy.group.position.set(enemy.x, y, enemy.z);
  }
}

function damagePlayer(dmg) {
  if (state.damageCooldown > 0 || state.mode === 'talk' || state.mapOpen) return;
  state.damageCooldown = 0.6;
  player.hp = Math.max(0, player.hp - dmg);
  const flash = $('damage-flash');
  flash.style.opacity = '1';
  setTimeout(() => { flash.style.opacity = '0'; }, 180);
  if (player.hp <= 0) {
    player.parachuteActive = false;
    if (parachute) parachute.stow();
    if (grapple) grapple.release();
    if (player.extraLives > 0) {
      player.extraLives -= 1;
      player.hp = player.maxHp;
      showClueToast('Vida extra usada', 'Los orbes sagrados te devolvieron al combate.');
    } else {
      if (state.mode === 'drive') exitVehicle();
      player.hp = player.maxHp;
      player.x = 0; player.z = 0; player.y = terrain.heightAt(0, 0); player.velY = 0;
      player.parachuteActive = false;
      if (parachute) parachute.stow();
      if (grapple) grapple.release();
      if (player.group) player.group.position.set(player.x, player.y, player.z);
      if (state.wanted > 0) {
        state.wanted = 0;
        state.wantedDecay = 0;
        updateWantedRoster(true);
        showClueToast('Te atraparon', 'La policía te derrotó; la búsqueda terminó.');
      } else if (resilienceLoop) {
        resilienceLoop.triggerIncident('sobrecarga_termica', {
          player,
          reason: 'El esfuerzo superó la tolerancia actual del exoesqueleto. Tus datos de campo quedaron a salvo para reprogramarte.'
        });
      } else {
        showClueToast('Caiste', 'Despertaste en la plaza de la ciudad.');
      }
    }
  }
  updateHUD();
}

function updateNpcMarkers(dt) {
  const t = performance.now() * 0.002;
  for (const npc of state.npcs) {
    if (!npc.hostile && npc.modelApi) npc.modelApi.update(dt, { state: 'idle', speed: 0 });
    if (npc.marker) {
      npc.marker.position.y = 2.15 + Math.sin(t + npc.x) * 0.12;
      npc.marker.rotation.y += dt * 1.5;
    }
  }
}

// ---------- DIALOGOS ----------
function currentContext() {
  const recentAction = (performance.now() - state.lastActionAt < 45000) ? state.lastAction : 'none';
  return {
    playerName: 'viajero',
    currentZone: state.currentZone,
    timeOfDayLabel: state.timeLabel,
    lastAction: recentAction,
    hasWeapon: state.mode === 'foot' && state.aiming,
    stoleCarRecently: (recentAction === 'stole_car') || (performance.now() - vehicles.lastCrimeAt < 45000),
    driving: state.mode === 'drive'
  };
}

function hasCatMask() {
  return !!(shopSystem && shopSystem.isOwned('mascara_gato'));
}

function grantCatMask() {
  if (!shopSystem || hasCatMask()) return;
  shopSystem.buy('mascara_gato');
  showClueToast('Máscara de gato', 'Katti te dio su máscara. Los gatos se acercarán cuando les tomes fotos.');
  updateHUD();
}

function startKattiDialogue(npc) {
  const already = hasCatMask();
  const turns = already
    ? [
        '¡Volviste! Qué alegría verte otra vez por la cascada.',
        'Los gatitos ya conocen tu máscara. Cuando saques la cámara, se acercarán confiados.',
        'Si quieres, quédate un rato: estoy ensayando una canción para ellos.'
      ]
    : [
        '¡Hola! Soy Katti. Qué bonito encontrarte aquí, entre la cascada y las luces.',
        'De noche bailo y canto por Ensenarua. La música me lleva a los tejados y callejones donde se esconden los gatitos perdidos.',
        'Les llevo comida, les hablo bajito y me quedo hasta que se duermen. Amo los gatos y amo el arte; para mí, cuidarlos también es una forma de arte.',
        'Toma esta máscara de gato. Si te la pones, los gatos se acercarán a tu cámara en vez de huir. Úsala con cariño.'
      ];
  state.dialogueState = {
    turns,
    index: 0,
    node: null,
    npc,
    locked: false,
    choices: [],
    onComplete: already ? null : () => grantCatMask()
  };
  state.dialogueTarget = npc;
  state.mode = 'talk';
  state.aiming = false;
  state.mouseAiming = false;
  beginTalkCinema(npc);
  $('crosshair').classList.add('hidden');
  $('dialogue').classList.add('show');
  document.exitPointerLock();
  renderDialogueTurn();
}

function startLuthierDialogue(npc) {
  const s = soulSystem ? soulSystem.state : {};
  const turns = [];
  const nahualNow = state.nahual || 'none';
  const visited = Array.isArray(s.visitedHouseMemories) ? s.visitedHouseMemories : [];
  const photosCount = s.housePhotos ? Object.keys(s.housePhotos).length : 0;
  const songs = Array.isArray(s.learnedSongs) ? s.learnedSongs : [];
  const hasVals = songs.some((x) => x.id === 'vals_0655');

  if (nahualNow === 'perro') {
    turns.push('¡Oh! Vienes con la piel del perro nahual… Mi abuelo decía que solo los perros leales escuchan el verdadero nombre de cada casa.');
  } else if (nahualNow === 'gato') {
    turns.push('Un doble felino frente a mi banco de madera… Entonces ya hablas el mismo silencio que Miztli. Cuídala; ella recuerda cosas que nadie más se atreve a nombrar.');
  } else if (nahualNow === 'aguila') {
    turns.push('¡El águila nahual bajó a la plaza! Dime la verdad: desde arriba la sombra de la Torre Roja no apunta adonde debería, ¿verdad?');
  } else if (!s.luthierMet) {
    turns.push('Soy Sofía Almaraz. Afinaba violines frente a la marea en la Casa I hasta la mañana en que el tiempo se quedó quieto a las 06:55.');
  } else {
    turns.push('Qué bueno volver a verte por la plaza. El sonido de las calles cambia cada vez que alguien decide recordar.');
  }

  if (s.prologueNoticedSun) {
    turns.push('Vi que miraste al cielo cuando el sol estaba detenido en las 06:55. Casi nadie levanta la vista; por eso el Guardián de la Memoria Total pudo archivar la mañana sin que el pueblo protestara.');
  } else if (s.prologueMissed) {
    turns.push('¿No lo sentiste al despertar? El sol estuvo tres minutos inmóvil en las 06:55 antes de avanzar. Así trabaja la sombra que guarda las horas en la Torre Roja: espera a que nadie mire.');
  } else {
    turns.push('Fíjate bien en tu sombra y en el sol… llevan demasiado tiempo en el mismo ángulo exacto de las 06:55. Alguien allá arriba no soporta que un segundo se pierda.');
  }

  if (photosCount > 0) {
    turns.push(`Hoy pasé frente a una casa y vi ${photosCount === 1 ? 'la fotografía que colgaste en su ventana' : `las ${photosCount} fotografías que has colgado en el barrio`}. Cuando alguien deja su mirada en una casa, la calle vuelve a tener pulso.`);
  }
  if (visited.includes(1)) {
    turns.push('Entraste a mi antiguo taller y viste el violín sin afinar… Sí, fui yo quien talló esa marca en el clavijero al ver la sombra alta del Guardián anotando los segundos.');
  } else if (visited.length > 0) {
    turns.push(`Ya escuchaste ${visited.length} de las 12 Casas-Memoria. Cuando completes las 12, se abrirá el camino a Villa Hikland y entenderás qué es realmente la Torre Roja.`);
  }

  let onComplete = null;
  if (!hasVals) {
    turns.push('Antes de que sigas caminando, guarda esta melodía: el "Vals de las 06:55". Si tocas música en la plaza, los vecinos la recordarán días después.');
    onComplete = () => {
      if (soulSystem) {
        soulSystem.state.luthierMet = true;
        soulSystem.state.luthierTalkCount = (soulSystem.state.luthierTalkCount || 0) + 1;
        soulSystem.learnSong({
          id: 'vals_0655',
          title: 'Vals de las 06:55',
          desc: 'Enseñada por Sofía Almaraz en la plaza: el compás que el mar dejó inconcluso.'
        });
        soulSystem.unlockMemoryFragment(
          'luthier_guardian_seed',
          'Sofía Almaraz (Luthier del Mar): "Una sombra alta —el Guardián de la Memoria Total— anota cada segundo desde la Torre Roja para que nada cambie."',
          false
        );
        soulSystem.recordAction('luthier_talk', 'Conversaste con Sofía Almaraz en la plaza', { trustDelta: 4, silent: true });
        showClueToast('🎵 Canción aprendida', 'Sofía Almaraz te enseñó el "Vals de las 06:55" (guardado en tu Crónica Viva · tecla 9).');
      }
    };
  } else {
    onComplete = () => {
      if (soulSystem) {
        soulSystem.state.luthierMet = true;
        soulSystem.state.luthierTalkCount = (soulSystem.state.luthierTalkCount || 0) + 1;
        soulSystem.save();
      }
    };
  }

  const luthierChoices = [];
  if (soulSystem) {
    const pulse = soulSystem.evaluateWorldPulse();
    if (pulse.dawnRestored) {
      turns.push('¡Lo lograste! Mira el reloj de la plaza: por fin marca las 07:00. El Guardián no pudo contra una comunidad que recuerda y construye.');
    } else if (pulse.clock !== '06:55') {
      turns.push(`¿Notas el pulso de la ciudad? El tiempo ya avanzó hasta las ${pulse.clock} gracias a tus oficios y a los barrios vivos.`);
    }
  }
  if (societyNetwork && societyNetwork.isProjectCompletedForTerritory('valle_central')) {
    turns.push('La Forja Comunitaria y la Plaza Iluminada transformaron este lugar. Ahora afinamos instrumentos incluso al anochecer.');
  }
  if (livingTerritory) {
    const vOrder = livingTerritory.getDailyOrder('valle_central');
    if (vOrder && !vOrder.completedToday) {
      turns.push(`Por cierto, encargo del Valle Central hoy: necesito ${vOrder.qty}× ${vOrder.item.name} (${vOrder.reason}) por ${vOrder.pay} D y +${vOrder.rep} Reputación.`);
      if (vOrder.canFulfillNow) {
        luthierChoices.push({
          text: `📦 Entregar ${vOrder.qty}× ${vOrder.item.name} (+${vOrder.pay} D · +${vOrder.rep} Rep)`,
          action: 'fulfillRegionalOrder',
          territoryId: 'valle_central'
        });
      } else {
        luthierChoices.push({
          text: `🗺️ Ver Territorios y Forja (${vOrder.have}/${vOrder.qty} ${vOrder.item.name})`,
          action: 'openCoreEconomy',
          tab: 'territorios'
        });
      }
    }
  }

  state.dialogueState = {
    turns,
    index: 0,
    node: null,
    npc,
    locked: false,
    choices: luthierChoices,
    onComplete
  };
  state.dialogueTarget = npc;
  state.mode = 'talk';
  state.aiming = false;
  state.mouseAiming = false;
  beginTalkCinema(npc);
  $('crosshair').classList.add('hidden');
  $('dialogue').classList.add('show');
  document.exitPointerLock();
  renderDialogueTurn();
}

function startRegionalNpcDialogue(npc) {
  if (!npc || !npc.territoryId || !livingTerritory) return;
  const unlockedVehs = vehicleWorkshop && vehicleWorkshop.state && Array.isArray(vehicleWorkshop.state.unlocked)
    ? vehicleWorkshop.state.unlocked
    : [];
  const data = livingTerritory.buildRegionalNpcDialogue(npc.territoryId, {
    unlockedVehicles: unlockedVehs,
    worldClock: soulSystem ? soulSystem.getWorldClockTime() : '06:55',
    dawnRestored: !!(soulSystem && soulSystem.state && soulSystem.state.dawnRestored),
    constellationsCount: observatory && observatory.discoveredCount ? observatory.discoveredCount() : 0,
    projectCompleted: !!(societyNetwork && societyNetwork.isProjectCompletedForTerritory(npc.territoryId))
  });
  state.dialogueState = {
    turns: data.turns,
    index: 0,
    node: null,
    npc,
    locked: false,
    choices: data.choices || [],
    onComplete: null
  };
  state.dialogueTarget = npc;
  state.mode = 'talk';
  state.aiming = false;
  state.mouseAiming = false;
  beginTalkCinema(npc);
  $('crosshair').classList.add('hidden');
  $('dialogue').classList.add('show');
  document.exitPointerLock();
  renderDialogueTurn();
}

function beginTalkCinema(npc) {
  if (!npc) return;
  npc.talking = true;
  state.talkCamShot = 0;
  state.talkCamClock = 0;
  state.talkCamSide = (Math.random() < 0.5 ? 1 : -1);
  state._talkLookVec = null;
  document.body.classList.add('talk-cinema');
  const dx = player.x - npc.x;
  const dz = player.z - npc.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.01 && dist < 1.65) {
    const push = (1.85 - dist);
    player.x += (dx / dist) * push;
    player.z += (dz / dist) * push;
    const gy = world && world.getGround ? world.getGround(player.x, player.z, player.y + 1) : player.y;
    if (Number.isFinite(gy) && Math.abs(gy - player.y) < 1.2) player.y = gy;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
  }
  state.playerMotion = 'idle';
  state.playerMotionSpeed = 0;
}

function updateTalkActors(dt) {
  const npc = state.dialogueTarget;
  if (!npc) return;
  const nx = npc.group ? npc.group.position.x : npc.x;
  const nz = npc.group ? npc.group.position.z : npc.z;
  const dx = nx - player.x;
  const dz = nz - player.z;
  if (dx * dx + dz * dz > 1e-4) {
    player.yaw = dampAngle(player.yaw, Math.atan2(dx, dz), dt, 10, 0.01);
    if (player.group) player.group.rotation.y = player.yaw;
    const npcYaw = Math.atan2(-dx, -dz);
    if (npc.group) {
      npc.group.rotation.y = dampAngle(npc.group.rotation.y, npcYaw, dt, 10, 0.01);
      if (npc.yaw !== undefined) npc.yaw = npc.group.rotation.y;
    }
  }
  state.playerMotion = 'idle';
  state.playerMotionSpeed = 0;
  const api = npc.modelApi || npc.api;
  if (api) {
    const isCrowdNpc = !!(crowd && Array.isArray(crowd.items) && crowd.items.includes(npc));
    if (!isCrowdNpc && typeof api.update === 'function') {
      api.update(dt, { state: 'idle', speed: 0, talking: true });
    }
    // Si es un modelo legacy sin motor de visemas startSpeech, mantener pulso suave de boca
    if (typeof api.startSpeech !== 'function' && typeof api.setExpression === 'function') {
      const t = state.talkCamClock || 0;
      const pulse = (Math.sin(t * 9.5) * 0.5 + 0.5) * 0.65;
      api.setExpression('hablar', pulse);
    }
  }
}

function startDialogue(npc) {
  if (itemEffects && itemEffects.flag('stealth')) {
    showClueToast('Capa de refracción', 'Nadie puede verte ahora.');
    return;
  }
  if (npc && npc.katti) {
    startKattiDialogue(npc);
    return;
  }
  if (npc && npc.luthier) {
    startLuthierDialogue(npc);
    return;
  }
  if (npc && npc.territoryId && livingTerritory) {
    startRegionalNpcDialogue(npc);
    return;
  }
  if (npc && npc.cafeId) {
    const cafe = cafeterias.find((entry) => entry.id === npc.cafeId) || nearestCafeteria(8);
    if (cafe) { openCafeteria(cafe); return; }
  }
  if (npc && npc.shopId) {
    const shop = specialtyShops.find((entry) => entry.id === npc.shopId) || nearestSpecialtyShop(8);
    if (shop) { openSpecialtyShop(shop); return; }
  }
  if (npc && npc.musicShopId) {
    const shop = musicShops.find((entry) => entry.id === npc.musicShopId) || nearestMusicShop(8);
    if (shop) { openMusicShop(shop); return; }
  }
  if (npc && npc.loreId && lore) { startLoreDialogue(npc); return; }
  if (Array.isArray(npc.flagsOnTalk)) {
    for (const f of npc.flagsOnTalk) dialogue.setFlag(f);
  }
  const node = npc.storyId ? dialogue.getNode(npc.storyId) : null;
  const ctx = currentContext();
  const conv = node
    ? dialogue.buildConversation(node, dialogue.context(ctx))
    : dialogue.ambientConversation(npc.role, dialogue.context(ctx), npc);

  if (playerRoads) {
    const counts = playerRoads.getCounts();
    if (counts.connectedUnsold > 0) {
      conv.choices = conv.choices || [];
      conv.choices.push({
        text: 'Vender ' + counts.connectedUnsold + ' casas conectadas (+' + (counts.connectedUnsold * HOUSE_SALE_PRICE) + ' D)',
        action: 'sellDev'
      });
    }
  }
  conv.choices = conv.choices || [];
  // Solo mostrar "Ofrecer propiedad" si tienes propiedades o fondos suficientes (mínimo 4,200 D).
  const ownedLots = (citizenMarket && typeof citizenMarket.getSummary === 'function')
    ? (citizenMarket.getSummary().ownedLots || 0) : 0;
  const playerCoins = (player && player.draccoins) || 0;
  if (citizenMarket && (ownedLots > 0 || playerCoins >= 4200)) {
    const curSet = (terrain && terrain.settlementAt) ? terrain.settlementAt(player.x, player.z, 90) : null;
    conv.choices.push({
      text: curSet
        ? `Ofrecer una propiedad (mapa · ${curSet.shortName})`
        : 'Ofrecer una propiedad (ver mapa)',
      action: 'openPropertyMap',
      settlementId: curSet ? curSet.id : 'all'
    });
  }
  // Solo mostrar "Ofrecer empleo" si tienes negocio y fondos mínimos para el alta (95 D).
  if (enterpriseMarket && playerCoins >= 95) {
    conv.choices.push({
      text: 'Ofrecer un empleo (negociar tarea y sueldo)',
      action: 'offerJobToNpc'
    });
  }
  // Opción táctil / móvil y PC para preguntar por mascotas perdidas sin necesitar la tecla K.
  conv.choices.push({
    text: '🐾 Preguntar por mascotas',
    action: 'askPetClue'
  });
  // Siempre ofrecer seguir platicando (otro tema o recuerdos de tu avance).
  conv.choices.push({
    text: 'Seguir platicando',
    action: 'keepTalking'
  });

  // Memoria viva de los NPCs: de vez en cuando recuerdan logros reales de tus misiones y acciones.
  if (conv.turns && conv.turns.length && Math.random() < 0.45) {
    const mem = buildNpcMemoryLine();
    if (mem) conv.turns = [mem, ...conv.turns];
  }

  const firstLine = String((conv.turns && conv.turns[0]) || '...').split(/[.!?]/)[0].slice(0, 96);
  const anchor = npc && npc.group && npc.group.position
    ? npc.group.position.clone().add(new THREE.Vector3(0, 2.25, 0))
    : null;
  if (npc) showComicBubble({ title: npc.name || '', text: firstLine, anchor, duration: 2400, tone: 'npc' });

  state.dialogueState = { turns: conv.turns || ['...'], index: 0, node: conv.node, npc, locked: !!conv.locked, choices: conv.choices || [] };
  state.dialogueTarget = npc;
  state.mode = 'talk';
  state.aiming = false;
  state.mouseAiming = false;
  beginTalkCinema(npc);
  $('crosshair').classList.add('hidden');
  $('dialogue').classList.add('show', 'comic-dialogue', 'comic-text');
  document.exitPointerLock();
  renderDialogueTurn();
}

function renderDialogueTurn() {
  const d = state.dialogueState;
  if (!d) return;
  state.talkCamShot = (d.index || 0) % 3;
  const box = $('dialogue');
  if (box) {
    box.classList.add('comic-dialogue', 'comic-text');
    box.style.setProperty('--comic-tilt', comicTilt());
  }
  const npc = d.npc;
  const turnText = d.turns[d.index] || '...';
  $('dialogue-name').textContent = npc ? npc.name : 'Voz';
  $('dialogue-text').textContent = turnText;
  // Gesticulación bucal (visemas Dixar3D) sincronizada con la línea hablada en la cinemática
  const npcApi = npc ? (npc.modelApi || npc.api) : null;
  if (npcApi && typeof npcApi.startSpeech === 'function') {
    npcApi.startSpeech(turnText);
  }
  if (player.characterApi && typeof player.characterApi.setExpression === 'function') {
    player.characterApi.setExpression('sonrisa', 0.28);
  }
  const choices = $('dialogue-choices');
  choices.innerHTML = '';
  const last = d.index >= d.turns.length - 1;
  if (last && d.choices && d.choices.length) {
    for (const c of d.choices) {
      const b = document.createElement('button');
      b.className = 'btn small';
      b.textContent = c.text;
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        applyChoices(c);
      });
      choices.appendChild(b);
    }
    if (uiNav) uiNav.open(choices, { onBack: () => closeDialogue(false), hint: '<b>A</b> ELEGIR · <b>B</b> SALIR · <b>▲</b> CONTINUAR' });
  } else if (uiNav) {
    uiNav.close($('dialogue-choices'));
  }
  $('dialogue-hint').textContent = last
    ? 'Espacio / clic / mando A para cerrar'
    : 'Espacio / clic / mando A para continuar';
}

function buildNpcMemoryLine() {
  const lines = [];
  const halo = adventureHaloProgress();
  if (halo && halo.completed > 0) {
    lines.push(`Todos hablan de las ${halo.completed} ${halo.completed === 1 ? 'luz azul' : 'luces azules'} que encendiste en el Anillo del Principado… dicen que pronto girará hacia Espiga.`);
  }
  if (momentsOfWonder && momentsOfWonder.seen && momentsOfWonder.seen.has('wonder_sky_0655')) {
    lines.push('Dicen que fuiste tú quien levantó la mirada cuando el sol estaba detenido a las 06:55. Desde entonces el aire se siente distinto.');
  }
  if (mexicanLore && (mexicanLore.scoreAlly > 0 || mexicanLore.warActive)) {
    lines.push('Me contaron de tu guerra de botellas con tierra junto al Panteón del Valle. ¡Qué puntería!');
  }
  if (citizenMarket && citizenMarket.getSummary().ownedLots > 0) {
    lines.push('Oí que ya ayudaste a vecinos a escriturar casas en la ciudad. El barrio está cobrando vida.');
  }
  if (enterpriseMarket && enterpriseMarket.state && enterpriseMarket.state.coffee) {
    const totalW = Object.values(enterpriseMarket.state.coffee.workers || {}).reduce((a, b) => a + (b || 0), 0);
    if (totalW > 0) lines.push(`Tus ${totalW} trabajadores del Cafetal Alba han hecho famoso el aroma a café en todo Hikland.`);
  }
  if (!lines.length) return '';
  return lines[Math.floor(Math.random() * lines.length)];
}

function applyChoices(choice) {
  if (choice.action === 'askPetClue') {
    const d = state.dialogueState;
    if (d && d.node && dialogue && typeof dialogue.completeNode === 'function') {
      dialogue.completeNode(d.node);
    }
    closeDialogue(true);
    advanceMiztliToNextMission(false);
    setTimeout(() => { tryAskPetClue(); }, 60);
    return;
  }
  if (choice.action === 'keepTalking') {
    const d = state.dialogueState;
    if (d) {
      const mem = Math.random() < 0.35 ? buildNpcMemoryLine() : null;
      const nextLine = mem || (dialogue && dialogue.nextAmbientTopic ? dialogue.nextAmbientTopic(currentContext(), d.npc) : 'Cada calle guarda una historia distinta.');
      d.turns = [nextLine];
      d.index = 0;
      renderDialogueTurn();
    }
    return;
  }
  if (choice.action === 'sellDev') sellRealEstate();
  if (choice.action === 'openPropertyMap' && citizenMarket) {
    const sid = choice.settlementId || 'all';
    const npcName = state.dialogueTarget ? (state.dialogueTarget.name || '') : '';
    closeDialogue(true);
    citizenMarket.openPropertyMap(sid, npcName);
    return;
  }
  if (choice.action === 'offerJobToNpc') {
    const npcTarget = state.dialogueTarget || null;
    closeDialogue(true);
    openJobNegotiationModal(npcTarget);
    return;
  }
  if (choice.action === 'openCitizenMarket' && citizenMarket) {
    const sid = choice.settlementId || 'all';
    closeDialogue(true);
    citizenMarket.openDirectory(sid);
    return;
  }
  if (choice.action === 'fulfillRegionalOrder' && livingTerritory && choice.territoryId) {
    const res = livingTerritory.fulfillDailyOrder(choice.territoryId, false);
    if (!res.ok) showClueToast('Territorio Vivo', res.reason);
    else if (soulSystem) {
      soulSystem.recordAction('territory_order', `Entregaste un encargo en ${res.order.territoryName}`);
      soulSystem.evaluateWorldPulse();
    }
    closeDialogue(true);
    return;
  }
  if (choice.action === 'openCoreEconomy' && coreEconomy) {
    const tab = choice.tab || 'herrero';
    closeDialogue(true);
    document.exitPointerLock();
    coreEconomy.openModal(tab);
    return;
  }
  if (choice.action === 'markTerritorySecret' && livingTerritory && choice.territoryId) {
    const t = livingTerritory.getTerritory(choice.territoryId);
    if (t && t.secretSpot) {
      setWaypoint(t.secretSpot.x, t.secretSpot.z, `✨ ${t.secretSpot.name}`, false);
      showClueToast('📍 Lugar secreto marcado', t.secretSpot.name);
    }
    closeDialogue(true);
    return;
  }
  if (choice.effects) {
    (choice.effects.setFlags || []).forEach(f => dialogue.setFlag(f));
    (choice.effects.addClues || []).forEach(c => { if (dialogue.addClue(c)) showClueToast('Nueva pista', c); });
  }
  closeDialogue(true);
}

function advanceDialogue() {
  const d = state.dialogueState;
  if (!d) return;
  if (d.index < d.turns.length - 1) {
    d.index++;
    renderDialogueTurn();
  } else {
    closeDialogue(true);
  }
}

function closeDialogue(completed) {
  const d = state.dialogueState;
  const prevNpc = state.dialogueTarget || (d && d.npc) || null;
  if (prevNpc) {
    prevNpc.talking = false;
    const api = prevNpc.modelApi || prevNpc.api;
    if (api && typeof api.stopSpeech === 'function') api.stopSpeech();
    if (api && typeof api.resetExpression === 'function') api.resetExpression();
  }
  if (player.characterApi) {
    if (typeof player.characterApi.stopSpeech === 'function') player.characterApi.stopSpeech();
    if (typeof player.characterApi.resetExpression === 'function') player.characterApi.resetExpression();
  }
  document.body.classList.remove('talk-cinema');
  state._talkLookVec = null;
  $('dialogue').classList.remove('show');
  if (uiNav) uiNav.close($('dialogue-choices'));
  state.dialogueState = null;
  state.dialogueTarget = null;
  state.mode = 'foot';
  // Evita que pointerlockchange abra Pausa justo al terminar una conversación
  state._suppressPauseUntil = performance.now() + 900;
  $('crosshair').classList.remove('hidden');
  if (completed && d && typeof d.onComplete === 'function') d.onComplete();
  if (completed && d && d.node && !d.locked) {
    const newClues = dialogue.completeNode(d.node) || [];
    for (const id of newClues) {
      const clue = dialogue.clues[id];
      if (clue) showClueToast('Nueva pista', clue.title);
    }
    if (d.node.id === 'av10_guardian_torre' || d.node.id === 'av_guardian') {
      adventureFlag('av10_guardian', 'Miztli: La torre no es la causa. El mar guarda el siguiente paso.');
    } else {
      adventureFlag('av2_talked', 'Miztli: Bien. Escuchar también es avanzar.');
    }
    advanceMiztliToNextMission(false);
    updateJournal();
    updateHUD();
  }
  if (d && d.loreResult) {
    const res = d.loreResult;
    if (res.mode === 'artifact' && loreArtifacts) {
      loreArtifacts.setPlaying(res.artifact.id, false);
      if (completed && res.firstTime) {
        loreArtifacts.markPlayed(res.artifact.id);
        let done = null;
        if (lore) {
          if (lore.status('m01') === 'disponible') lore.start('m01');
          if (lore.status('m01') === 'en_progreso') done = lore.complete('m01');
        }
        showClueToast('Cinta reproducida', 'La grabadora antigua ha hablado.');
        if (done && done.unlocked && done.unlocked.length) {
          showClueToast('Códice', 'Tomos desbloqueados: ' + done.unlocked.length);
        }
        updateMissionArrow();
      }
    } else if (completed) {
      if (res.mode === 'complete') {
        showClueToast('Misión completada', res.mission.title);
        if (res.unlocked && res.unlocked.length) {
          showClueToast('Códice', 'Tomo desbloqueado (' + res.unlocked.length + ')');
        }
      } else if (res.mode === 'start') {
        showClueToast('Misión iniciada', res.mission.title);
      }
    }
    updateLoreTracker();
    refreshLoreNpcMarkers();
  }
  requestLock();
}

function toggleJournal(force) {
  if (state.chatOpen || state.mapOpen || state.controlsOpen || (resilienceLoop && resilienceLoop.opened)) return;
  const open = typeof force === 'boolean' ? force : !state.journalOpen;
  if (open === state.journalOpen) return;
  state.journalOpen = open;
  if (parallelLogUI) {
    if (open) {
      document.exitPointerLock();
      parallelLogUI.open();
    } else {
      parallelLogUI.close();
    }
    return;
  }
  const panel = $('journal');
  panel.classList.toggle('show', state.journalOpen);
  if (state.journalOpen) {
    document.exitPointerLock();
    renderJournal();
    if (uiNav) uiNav.open(panel, { onBack: () => toggleJournal(false), hint: '<b>A</b> ELEGIR · <b>B</b> CERRAR' });
  } else if (state.started && !state.dialogueState) {
    if (uiNav) uiNav.close(panel);
    requestLock();
  }
}

function renderJournal() {
  const list = $('journal-list');
  const clues = dialogue ? dialogue.getClueList() : [];
  list.innerHTML = '';
  if (!clues.length) {
    list.innerHTML = '<p style="color:#7c8fb0;font-size:.8rem;">Aun no tienes pistas. Habla con la gente marcada.</p>';
    return;
  }
  for (const c of clues) {
    const div = document.createElement('div');
    div.className = 'journal-clue';
    div.innerHTML = `<b>${escapeHtml(c.title)}</b><p>${escapeHtml(c.text)}</p>`;
    list.appendChild(div);
  }
}

function updateJournal() {
  renderJournal();
}

// ---------- HUD ----------
function updateHUD() {
  const modeClass = state.mode === 'drive' ? 'hud-drive' : 'hud-foot';
  if (state._hudModeClass !== modeClass) {
    document.body.classList.toggle('hud-drive', modeClass === 'hud-drive');
    document.body.classList.toggle('hud-foot', modeClass === 'hud-foot');
    state._hudModeClass = modeClass;
  }
  const minimapWrap = $('minimap-wrap');
  if (minimapWrap) {
    minimapWrap.classList.toggle('minimap-active', (state.playerMotionSpeed || 0) > 0.6);
  }
  let urbanZone = state.currentZone === 'Ciudad';
  if (terrain && terrain.isRegionWorld && terrain.regionAt) {
    const region = terrain.regionAt(player.x, player.z);
    urbanZone = !!(region && (region.biome === 'sacred' || region.biome === 'urban_coast'));
  }
  const cityNight = (state.dayTime < 0.2 || state.dayTime >= 0.8) && urbanZone;
  if (state._hudCityNight !== cityNight) {
    state._hudCityNight = cityNight;
    document.body.classList.toggle('city-night', cityNight);
  }
  const hud = weaponHudState(player.loadout);
  setHudText('hp-val', Math.round(player.hp));
  setHudText('ammo-val', hud.mag + '/' + hud.reserve);
  const weaponEl = hudEl('weapon-name');
  if (weaponEl) weaponEl.textContent = hud.name;
  const ammoTypeEl = hudEl('ammo-type');
  if (ammoTypeEl) {
    ammoTypeEl.textContent = hud.ammoName.toUpperCase();
    ammoTypeEl.style.color = hud.color;
  }
  const poolsEl = hudEl('ammo-pools');
  if (poolsEl) {
    const parts = [];
    for (const def of getAmmoTypes()) {
      const weaponDef = getWeaponList().find(w => w.ammoType === def.id);
      if (!weaponDef || !isWeaponOwned(player.loadout, weaponDef.id)) continue;
      const pool = player.loadout.weapons[weaponDef.id];
      parts.push('<span style="color:' + def.color + '">' + def.short + ' ' + (pool ? pool.reserve : 0) + '</span>');
    }
    poolsEl.innerHTML = parts.join(' · ');
  }
  const coins = Math.max(0, Math.round(Number(player.draccoins) || 0));
  setHudText('coins-val', coins.toLocaleString('en-US'));
  const moneyCard = hudEl('money-card');
  if (moneyCard && lastCoinsShown !== null && coins !== lastCoinsShown) {
    moneyCard.classList.remove('gain', 'loss');
    void moneyCard.offsetWidth;
    moneyCard.classList.add(coins > lastCoinsShown ? 'gain' : 'loss');
  }
  lastCoinsShown = coins;
  if (hudEl('grapple-status')) {
    setHudText('grapple-status', hasGrapple()
      ? (grapple && grapple.attached ? (grapple.retracting ? 'RETRAYENDO' : 'ENGANCHADO') : (player.grappleTest && !player.grappleOwned ? 'LISTO (PRUEBA)' : 'LISTO'))
      : 'SIN GANCHO');
  }
  if (hudEl('flashlight-val') && flashlight) {
    setHudText('flashlight-val', (flashlight.isOn ? 'ON ' : 'OFF ') + flashlight.percent + '% · ' + flashlight.batteries + 'P');
  }
  if (hudEl('orb-val')) setHudText('orb-val', player.orbsRescued || 0);
  if (hudEl('extra-life-val')) setHudText('extra-life-val', player.extraLives || 0);
  renderQuickSlots(hudEl('weapon-slots'), player.loadout);
  const clues = dialogue ? dialogue.getClueList().length : 0;
  setHudText('clue-count', clues);
  const inCombat = state.enemies.some(e => e.alive && e.hostile) || state.wanted > 0;
  const combatEl = hudEl('combat-indicator');
  if (combatEl) combatEl.style.display = inCombat ? '' : 'none';

  const wantedEl = hudEl('wanted-stars');
  if (wantedEl) {
    const shown = state.wanted > 0;
    if (shown !== state.lastWantedShown || state.wanted !== state.lastWantedValue) {
      state.lastWantedShown = shown;
      state.lastWantedValue = state.wanted;
      if (shown) {
        wantedEl.classList.remove('hidden');
        wantedEl.classList.toggle('wanted-max', state.wanted >= 6);
        wantedEl.innerHTML = '<b>BÚSQUEDA</b> ' + '★'.repeat(state.wanted) + '<span class="wanted-empty">' + '☆'.repeat(6 - state.wanted) + '</span>';
      } else {
        wantedEl.classList.add('hidden');
      }
    }
  }

  const zone = computeZoneLabel();
  state.currentZone = zone;
  setHudText('zone-name', zone);
  setHudText('time-label', state.timeLabel);
  const staminaWrap = hudEl('stamina-wrap');
  if (staminaWrap) {
    staminaWrap.style.display = state.mode === 'drive' ? 'none' : '';
    staminaWrap.classList.toggle('low', state.exhausted || state.stamina < 0.25);
    staminaWrap.classList.toggle('sprint', !!state.sprinting);
  }
  const staminaBar = hudEl('stamina-bar');
  if (staminaBar) staminaBar.style.width = Math.round(clamp(state.stamina, 0, 1) * 100) + '%';
  updateEquippedWidget();
  updateBuildPreview();
  updateQuestHUD();
}

function updateEquippedWidget() {
  const widget = hudEl('equipped-widget');
  if (!widget) return;
  let mode = 'weapon';
  let label = 'EQUIPADO';
  let name = '—';
  let hint = '';
  if (state.photoMode) {
    mode = 'camera'; label = 'MODO FOTO'; name = 'Cámara'; hint = 'P: salir · clic: capturar';
  } else if (state.recording) {
    mode = 'radio'; label = 'GRABANDO'; name = 'Grabadora'; hint = 'V: detener · captura la música';
  } else if (grapple && grapple.attached) {
    mode = 'hook'; label = 'ENGANCHADO'; name = 'Gancho'; hint = 'Te lleva al punto · Espacio: soltar';
  } else if (musicShopSystem && musicShopSystem.equippedItem) {
    mode = 'instrument'; label = 'INSTRUMENTO'; name = musicShopSystem.equippedItem.name;
    hint = 'Clic o disparo: tocar · Lutería: E';
  } else if (flashlight) {
    mode = 'flashlight';
    label = flashlight.isOn ? 'ENCENDIDA' : 'APAGADA';
    name = 'Linterna';
    hint = (flashlight.isOn ? 'L: apagar' : 'L: encender') + ' · ' + flashlight.percent + '% · ' + flashlight.batteries + ' pilas';
  } else {
    const hud = weaponHudState(player.loadout);
    mode = 'weapon'; label = 'EQUIPADO'; name = hud.name || 'Puños'; hint = '1/2/3 · rueda · F puño';
  }
  const off = mode === 'flashlight' && flashlight && !flashlight.isOn;
  const sig = mode + '|' + label + '|' + name + '|' + hint + '|' + (off ? 'off' : 'on');
  if (state._equipSig === sig) return;
  state._equipSig = sig;
  widget.classList.toggle('off', !!off);
  const iconEl = hudEl('equip-icon');
  if (iconEl) {
    iconEl.innerHTML = EQUIP_ICONS[mode] || EQUIP_ICONS.weapon;
    iconEl.dataset.mode = mode;
  }
  widget.dataset.mode = mode;
  setHudText('equip-label', label);
  setHudText('equip-name', name);
  setHudText('equip-hint', hint);
  setHudText('equip-percent', flashlight ? flashlight.percent + '%' : '');
}

const GAUGE_START = 135;
const GAUGE_SWEEP = 270;
const FUEL_SEGMENTS = 10;
const _dashGauges = { tach: null, speedKey: null, speedNeedle: null, speedDialMax: 200 };
let _fuelSegs = null;

function dashClamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

function gaugePt(r, deg) {
  const a = deg * Math.PI / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
}

function gaugeArc(r, degA, degB, color, width) {
  const p1 = gaugePt(r, degA), p2 = gaugePt(r, degB);
  const large = (degB - degA) > 180 ? 1 : 0;
  return '<path d="M ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round"/>';
}

function gaugeTicks(cfg) {
  const minor = cfg.majorStep / cfg.minorDivs;
  let ticks = '', numbers = '';
  for (let v = cfg.min; v <= cfg.max + 1e-6; v += minor) {
    const deg = cfg.startDeg + (v - cfg.min) / (cfg.max - cfg.min) * cfg.sweepDeg;
    const isMajor = Math.abs(v % cfg.majorStep) < 1e-6 || Math.abs(v - cfg.max) < 1e-6;
    const red = cfg.redlineFrom != null && v >= cfg.redlineFrom - 1e-6;
    if (isMajor) {
      const p1 = gaugePt(84, deg), p2 = gaugePt(70, deg);
      ticks += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + (red ? '#ff2a3c' : '#f0f4f8') + '" stroke-width="' + (red ? 5 : 3.4) + '" stroke-linecap="round"/>';
      const pn = gaugePt(59, deg);
      numbers += '<text x="' + pn[0].toFixed(1) + '" y="' + pn[1].toFixed(1) + '" fill="' + (red ? '#ff2a3c' : '#f0f4f8') + '" font-size="13" font-family="Segoe UI, system-ui, sans-serif" font-weight="700" text-anchor="middle" dominant-baseline="central">' + cfg.num(v) + '</text>';
    } else {
      const p1 = gaugePt(80, deg), p2 = gaugePt(71, deg);
      ticks += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + (red ? '#ff2a3c' : '#aebdd6') + '" stroke-width="' + (red ? 3 : 1.6) + '" stroke-linecap="round"/>';
    }
  }
  return { ticks: ticks, numbers: numbers };
}

function gaugeSVG(cfg) {
  const t = gaugeTicks(cfg);
  const redlineArc = cfg.redlineFrom != null
    ? gaugeArc(76, cfg.startDeg + (cfg.redlineFrom - cfg.min) / (cfg.max - cfg.min) * cfg.sweepDeg, cfg.startDeg + cfg.sweepDeg, '#ff2a3c', 7)
    : '';
  return [
    '<defs>',
    '<radialGradient id="' + cfg.id + '-bezel" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#7d8898"/><stop offset="45%" stop-color="#2a303a"/><stop offset="100%" stop-color="#0d0f12"/></radialGradient>',
    '<radialGradient id="' + cfg.id + '-face" cx="50%" cy="42%" r="70%"><stop offset="0%" stop-color="#161a22"/><stop offset="70%" stop-color="#0d0f12"/><stop offset="100%" stop-color="#07090d"/></radialGradient>',
    '<linearGradient id="' + cfg.id + '-needle-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + cfg.needleColor + '"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>',
    '<linearGradient id="' + cfg.id + '-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff" stop-opacity=".10"/><stop offset="45%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#fff" stop-opacity=".04"/></linearGradient>',
    '</defs>',
    '<circle cx="100" cy="100" r="97" fill="url(#' + cfg.id + '-bezel)"/>',
    '<circle cx="100" cy="100" r="90" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.5"/>',
    '<circle cx="100" cy="100" r="83" fill="url(#' + cfg.id + '-face)"/>',
    '<circle cx="100" cy="100" r="83" fill="none" stroke="#3a4353" stroke-width="1"/>',
    redlineArc,
    '<g>' + t.ticks + '</g>',
    '<g>' + t.numbers + '</g>',
    '<g class="needle" id="' + cfg.id + '-needle" transform="rotate(45 100 100)" style="filter: drop-shadow(0 3px 4px rgba(0,0,0,.65)) drop-shadow(0 0 6px ' + cfg.needleColor + '55)">',
    '<path d="M 100 84 L 96 100 L 100 172 L 104 100 Z" fill="#0d0f12" stroke="#000" stroke-width=".6"/>',
    '<path d="M 100 88 L 97.2 100 L 100 168 L 102.8 100 Z" fill="url(#' + cfg.id + '-needle-grad)" stroke="none" opacity=".95"/>',
    '</g>',
    '<circle cx="100" cy="100" r="8" fill="#0d0f12" stroke="#5a667a" stroke-width="1.2"/>',
    '<circle cx="100" cy="100" r="3" fill="' + cfg.needleColor + '" opacity=".85"/>',
    '<circle cx="100" cy="100" r="83" fill="url(#' + cfg.id + '-glass)"/>'
  ].join('');
}

function setNeedle(el, ratio) {
  if (!el) return;
  const deg = GAUGE_START + dashClamp(ratio, 0, 1) * GAUGE_SWEEP;
  // La aguja apunta hacia abajo (+90°); restar 90° la alinea con GAUGE_START (135°) hasta 405°.
  el.setAttribute('transform', 'rotate(' + (deg - 90) + ' 100 100)');
}

function niceCeil(v, step) { return Math.max(step, Math.ceil(v / step) * step); }

function buildTachGauge() {
  if (_dashGauges.tach) return _dashGauges.tach;
  const cfg = {
    id: 'g-tach', min: 0, max: 8, majorStep: 1, minorDivs: 5,
    startDeg: GAUGE_START, sweepDeg: GAUGE_SWEEP, redlineFrom: 6.5,
    num: function (v) { return Math.round(v); }, needleColor: '#ff2a3c'
  };
  $('tach-svg').innerHTML = gaugeSVG(cfg);
  _dashGauges.tach = document.getElementById('g-tach-needle');
  return _dashGauges.tach;
}

function buildSpeedGauge(flight, maxKmh, altMax) {
  const dialMax = flight ? niceCeil(altMax * 1.2, 20) : niceCeil(maxKmh * 1.6, 20);
  const key = flight ? 'alt:' + dialMax : 'spd:' + dialMax;
  if (_dashGauges.speedKey === key) return _dashGauges.speedNeedle;
  const cfg = {
    id: 'g-spd', min: 0, max: dialMax,
    majorStep: dialMax > 200 ? 40 : 20, minorDivs: 2,
    startDeg: GAUGE_START, sweepDeg: GAUGE_SWEEP, redlineFrom: null,
    num: function (v) { return Math.round(v); }, needleColor: '#00a8e8'
  };
  $('speed-svg').innerHTML = gaugeSVG(cfg);
  _dashGauges.speedKey = key;
  _dashGauges.speedNeedle = document.getElementById('g-spd-needle');
  _dashGauges.speedDialMax = dialMax;
  const cap = $('speed-caption');
  if (cap) cap.textContent = flight ? 'ALT · m' : 'KM/H';
  return _dashGauges.speedNeedle;
}

function fuelSegs() {
  if (_fuelSegs) return _fuelSegs;
  const box = $('fuel-segments');
  _fuelSegs = [];
  for (let i = 0; i < FUEL_SEGMENTS; i++) {
    const s = document.createElement('i');
    box.appendChild(s);
    _fuelSegs.push(s);
  }
  return _fuelSegs;
}

function updateFuelSegments(ratio) {
  const segs = fuelSegs();
  const lit = Math.round(dashClamp(ratio, 0, 1) * segs.length);
  for (let i = 0; i < segs.length; i++) {
    const on = i < lit;
    segs[i].classList.toggle('lit', on);
    segs[i].classList.toggle('warn', on && lit <= 3);
    segs[i].classList.toggle('crit', on && lit <= 1);
  }
  const icon = $('fuel-icon');
  if (icon) icon.classList.toggle('low', dashClamp(ratio, 0, 1) < 0.2);
}

function updateDashboard() {
  if (state.mode !== 'drive' || !vehicles) return;
  const d = vehicles.getDashboard();
  if (!d) return;
  $('speed-value').textContent = Math.round(d.speed);
  $('gear').textContent = d.gear;
  $('fuel-percent').textContent = Math.round(d.fuelRatio * 100);

  const tachNeedle = buildTachGauge();
  setNeedle(tachNeedle, d.rpm / d.maxRpm);

  const maxKmh = Math.max(1, (d.preset && d.preset.maxSpeed ? d.preset.maxSpeed : 44) * 3.6);
  const altMax = d.maxAltitude || 105;
  const speedNeedle = buildSpeedGauge(!!d.flight, maxKmh, altMax);
  const val = d.flight ? (d.altitude || 0) : Math.abs(d.speed) * 3.6;
  setNeedle(speedNeedle, val / _dashGauges.speedDialMax);

  const flightInfo = $('flight-info');
  if (flightInfo) flightInfo.classList.toggle('show', !!d.flight);
  if (d.flight) {
    $('altitude-val').textContent = Math.round(d.altitude || 0);
    $('vertical-val').textContent = (d.verticalSpeed >= 0 ? '+' : '') + (d.verticalSpeed || 0).toFixed(1);
  }

  updateFuelSegments(d.fuelRatio);

  const tl = $('turbo-light');
  if (tl) {
    tl.classList.toggle('active', !!d.turboActive);
    tl.classList.toggle('ready', !!(d.turboInstalled && (d.turboCharge || 0) >= 0.999));
  }

  const hint = $('dash-hint');
  if (hint) {
    if (d.flight) {
      hint.textContent = 'Espacio subir · Ctrl bajar · E saltar';
      hint.style.color = '';
    } else if (d.engineState === 'fire') {
      hint.textContent = `🔥 ¡FUEGO! SAL CON E (${(d.fireCountdown || 0).toFixed(1)}s)`;
      hint.style.color = '#ff6b6b';
    } else {
      const hp = Number.isFinite(d.overallHealth) ? d.overallHealth : 100;
      hint.textContent = `E bajar · G gas · Integridad ${hp}%${hp < 50 ? ' (Ve al Taller)' : ''}`;
      hint.style.color = hp < 35 ? '#ff7b7b' : (hp < 65 ? '#ffd166' : '');
    }
  }
}

const SPECIALTY_TOUCH_LABELS = {
  botanica: 'Boticario',
  ilusionismo: 'Ilusionismo',
  aeronautica: 'Aeronáutica',
  optica: 'Óptica',
  tecno: 'Tecno'
};

function updatePrompt() {
  const prompt = $('prompt');
  const touchHouse = $('touch-house');
  if (touchHouse) touchHouse.hidden = true;
  let text = '';
  let ctx = { label: 'Interactuar', icon: 'interact', ready: false };
  if (state.started && state.mode !== 'talk' && !state.journalOpen && !state.chatOpen && !state.mapOpen && !state.controlsOpen && !state.realEstateOpen && !state.collectionsOpen && !state.musicShopOpen && !state.shopOpen && !state.shopOpen) {
    if (state.mode === 'drive' && vehicles.active) {
      ctx = { label: 'Bajar', icon: 'car', ready: true };
      if (vehicles.active.flight) {
        text = 'Espacio: subir · Ctrl: bajar · Shift: boost · E: saltar';
      } else {
        const d = Math.hypot(vehicles.active.x - state.gasPos.x, vehicles.active.z - state.gasPos.z);
        text = d < state.gasRadius ? 'G: recargar combustible (15 Draccoins) | E: bajar' : 'E: bajar del auto';
      }
    } else if (state.mode === 'foot') {
      const ammoPrompt = ammoSystem ? ammoSystem.prompt() : '';
      const roofPrompt = roofLoot ? roofLoot.prompt() : '';
      const artifact = loreArtifacts ? loreArtifacts.nearest(player) : null;
      const car = vehicles.findNearest({ x: player.x, z: player.z }, 4.4);
      const npc = findNearestNpc(3.4);
      if (touchHouse) touchHouse.hidden = !npc;
      const portalNear = nearRallyPortal();
      const nearGym = !!(physiqueSystem && physiqueSystem.isNearGym(player.x, player.z));
  const nearWorkshop = !!(vehicleWorkshop && vehicleWorkshop.isNearWorkshop(player.x, player.z, 11.5));
      const nearCafetal = !!(enterpriseMarket && enterpriseMarket.isNearCafetal(player.x, player.z, 9.0));
      const nearClothingShop = clothingShops ? clothingShops.getNearestShop(player.x, player.z, 9.5) : null;
      const nearPlayerBiz = livingCommerce ? livingCommerce.getNearestBusiness(player.x, player.z, 9.5) : null;
      const musicShop = nearestMusicShop(7.2);
      const cafeNearby = nearestCafeteria(7.2);
      const specialtyNearby = nearestSpecialtyShop(7.2);
      const floraNear = floraSystem ? floraSystem.getNear(shopSystem && shopSystem.isOwned('hilo_invisible') ? 12 : 3.2) : null;
      const mineralNear = mineralSystem ? mineralSystem.getNear(player, 3.8) : null;
      const mesaFood = terracedRidge && terracedRidge.getNearFood ? terracedRidge.getNearFood(player, 3.2) : null;
      const deliverHouse = realEstate && realEstate.getCapturedCount() > 0
        ? findNearestHouseForDelivery(12)
        : null;
      const obsNear = !!observatoryPos && Math.hypot(player.x - observatoryPos.x, player.z - observatoryPos.z) < 7.5;
      const nearExoShrine = !!(exoskeleton && exoskeleton.isNearShrine(player, 6.2));
      const specNode = exoskeleton ? exoskeleton.getNearSpectralNode(player, 4.4) : null;
      const petOwner = (!isDeathValley() && petQuests && state.mode === 'foot')
        ? petQuests.nearestOwnerHouse(player.x, player.z, 9)
        : null;
      if (houseInterior && houseInterior.active) {
        if (houseInterior.isNearElevator && houseInterior.isNearElevator(player.x, player.z)) {
          text = `E: subir piso en elevador (${houseInterior.currentFloor + 1}/${houseInterior.totalFloors}) · Botonera o RePág/AvPág`;
          ctx = { label: 'Elevador', icon: 'interact', ready: true };
        } else if (houseInterior.isNearExitDoor(player.x, player.z)) {
          text = 'E: salir a la calle';
          ctx = { label: 'Salir', icon: 'interact', ready: true };
        } else if (houseInterior.transportMode === 'stairs') {
          text = `Planta ${houseInterior.currentFloor + 1}/${houseInterior.totalFloors} · Sube por las escaleras 3D o mira por las ventanas · Esc: salir`;
          ctx = { label: 'Escaleras', icon: 'interact', ready: true };
        } else if (houseInterior.transportMode === 'elevator') {
          text = `Planta ${houseInterior.currentFloor + 1}/${houseInterior.totalFloors} · Usa el elevador (E / botonera) o mira por las ventanas · Esc: salir`;
          ctx = { label: 'Elevador', icon: 'interact', ready: true };
        } else {
          text = 'Dentro de la casa · Mira por las ventanas o sal por la puerta (E / Esc)';
          ctx = { label: 'Salir', icon: 'interact', ready: true };
        }
      } else if (nearGym && physiqueSystem) {
        text = physiqueSystem.getPrompt(player.x, player.z);
        ctx = { label: 'Entrenar', icon: 'interact', ready: true };
      } else if (trafficSystem && state.mode === 'foot' && trafficSystem.findNearestTrafficCar(player.x, player.z, 5.2)) {
        text = 'E: sacar al conductor y tomar vehículo';
        ctx = { label: 'Tomar auto', icon: 'interact', ready: true };
      } else if (state.swimming) {
        text = car
          ? 'E: subir al vehículo · Shift: impulso en el agua'
          : 'Nadando en la superficie · Shift: impulso';
        ctx = car
          ? { label: 'Subir', icon: 'car', ready: true }
          : { label: 'Interactuar', icon: 'interact', ready: false };
      } else if (grapple && grapple.attached) {
        text = grapple.retracting ? 'Gancho: te lleva al punto · Espacio/E suelta' : 'Gancho enganchado · Espacio: soltar';
        ctx = { label: 'Soltar', icon: 'grapple', ready: true };
      } else if (!player.onGround && !player.parachuteActive) {
        text = (exoskeleton && exoskeleton.isEquipped && !exoskeleton.doubleJumpUsed)
          ? 'Espacio: Doble Salto Propulsor · E: paracaídas'
          : 'E / Salto: abrir paracaídas';
        ctx = { label: 'Paracaídas', icon: 'jump', ready: true };
      } else if (nearExoShrine) {
        text = exoskeleton.isEquipped
          ? 'E: quitarse el Exoesqueleto (dejar en pedestal de G. De la Unión)'
          : 'E: colocarse el Exoesqueleto · activar superpoderes';
        ctx = { label: 'Exoesqueleto', icon: 'interact', ready: true };
      } else if (specNode) {
        text = 'E: analizar nodo espectral · ' + specNode.def.name;
        ctx = { label: 'Espectral', icon: 'map', ready: true };
      } else if (portalNear) {
        text = 'E: entrar al rally Villa Hikland';
        ctx = { label: 'Rally', icon: 'flag', ready: true };
      } else if (obsNear) {
        text = 'E: mirar por el telescopio del observatorio';
        ctx = { label: 'Telescopio', icon: 'map', ready: true };
      } else if (roofPrompt) {
        text = roofPrompt;
        ctx = { label: 'Recoger', icon: 'inventory', ready: true };
      } else if (deliverHouse) {
        const carried = realEstate ? realEstate.peekCaptured() : null;
        text = 'E: dejar ' + (isSpiritRecord(carried) ? 'espíritu' : 'mascota') + ' en esta casa (Aura Verde · ' + realEstate.getCapturedCount() + ')';
        ctx = { label: 'Entregar', icon: 'paw', ready: true };
      } else if (petOwner) {
        text = 'E: hablar con el dueño de la mascota';
        ctx = { label: 'Mascota', icon: 'paw', ready: true };
      } else if (nearWorkshop) {
        text = 'E: entrar al Taller Hikland (elegir vehículo, color, rines y calaveras)';
        ctx = { label: 'Taller', icon: 'car', ready: true };
      } else if (nearCafetal) {
        text = 'E: Cafetal & Tostaduría Alba (cosechar, tostar, contratar NPCs y Bolsa)';
        ctx = { label: 'Cafetal', icon: 'shop', ready: true };
      } else if (nearClothingShop) {
        text = `E: entrar a ${nearClothingShop.name} (cambiar atuendo y probador)`;
        ctx = { label: 'Ropa', icon: 'shop', ready: true };
      } else if (nearPlayerBiz) {
        const bDef = BUSINESS_TYPES[nearPlayerBiz.type] || BUSINESS_TYPES.cafeteria;
        text = `E: entrar a ${nearPlayerBiz.customName} (${bDef.name})`;
        ctx = { label: bDef.shortLabel, icon: 'shop', ready: true };
      } else if (musicShop) {
        text = 'E: entrar a la lutería · investiga y compra instrumentos';
        ctx = { label: 'Lutería', icon: 'audio', ready: true };
      } else if (cafeNearby) {
        text = SHOP_META.cafeteria.prompt;
        ctx = { label: 'Cafetería', icon: 'shop', ready: true };
      } else if (specialtyNearby) {
        text = SHOP_META[specialtyNearby.type].prompt;
        ctx = { label: SPECIALTY_TOUCH_LABELS[specialtyNearby.type] || 'Tienda', icon: 'shop', ready: true };
      } else if (findNearestEnterableHouse(8.5)) {
        const eh = findNearestEnterableHouse(8.5);
        const reg = realEstate ? (realEstate.getHouse(eh.key) || Object.values(realEstate.progress?.houses || {}).find((h) => h && Math.hypot(h.x - eh.x, h.z - eh.z) < 3.5)) : null;
        if (reg && (reg.status === 'sold' || reg.status === 'paid')) {
          text = 'E: entrar a la casa vendida (🟣 Aura Morada · Dueño y mascota)';
        } else if (reg) {
          text = 'E: entrar a la casa con mascota (🟢 Aura Verde)';
        } else {
          text = 'E: entrar a esta casa';
        }
        ctx = { label: 'Entrar', icon: 'interact', ready: true };
      } else if (hasGrapple() && state.aiming && grapple) {
        const origin = new THREE.Vector3(player.x, player.y + 1.35, player.z);
        const cosP = Math.cos(cam.pitch);
        const dir = new THREE.Vector3(Math.sin(cam.yaw) * cosP, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cosP);
        const target = grapple.findTarget(origin, dir);
        if (target) {
          text = 'E: lanzar gancho (' + Math.round(target.t) + ' m)';
          ctx = { label: 'Gancho', icon: 'grapple', ready: true };
        } else if (artifact) {
          text = loreArtifacts.prompt(artifact);
          ctx = { label: 'Escuchar', icon: 'audio', ready: true };
        } else if (ammoPrompt) {
          text = ammoPrompt;
          ctx = { label: 'Recoger', icon: 'inventory', ready: true };
        } else if (car) {
          text = 'E: subir al auto';
          ctx = { label: 'Subir', icon: 'car', ready: true };
        } else if (npc) {
          text = 'E: hablar con ' + npc.name + ' · K: preguntar por mascotas';
          ctx = { label: 'Hablar', icon: 'talk', ready: true };
        }
      } else if (artifact) {
        text = loreArtifacts.prompt(artifact);
        ctx = { label: 'Escuchar', icon: 'audio', ready: true };
      } else if (ammoPrompt) {
        text = ammoPrompt;
        ctx = { label: 'Recoger', icon: 'inventory', ready: true };
      } else if (car) {
        text = 'E: subir al auto';
        ctx = { label: 'Subir', icon: 'car', ready: true };
      } else if (mineralNear) {
        text = `[E] / [F] Recolectar mineral · ${mineralNear.def.name} (${mineralNear.def.rarity})`;
        ctx = { label: 'Mineral', icon: 'flora', ready: true };
      } else if (mesaFood) {
        text = 'E: cosechar ' + mesaFood.name;
        ctx = { label: 'Cosechar', icon: 'flora', ready: true };
      } else if (floraNear) {
        text = floraSystem.prompt(floraNear);
        ctx = { label: 'Recoger', icon: 'flora', ready: true };
      } else if (npc) {
        text = 'E: hablar con ' + npc.name + ' · K: preguntar por mascotas';
        ctx = { label: 'Hablar', icon: 'talk', ready: true };
      } else {
        const d = Math.hypot(player.x - state.gasPos.x, player.z - state.gasPos.z);
        const nearLot = citizenMarket ? citizenMarket.getNearestLot(player.x, player.z, 8.5) : null;
        if (nearLot && nearLot.lot) {
          const owner = citizenMarket.getOwner(nearLot.lot.id);
          text = owner
            ? `G: escritura · ${nearLot.lot.name} (Dueño: ${owner.citizenName})`
            : `G: vender a ciudadano · ${nearLot.lot.name} (${nearLot.lot.price} D)`;
          ctx = { label: owner ? 'Escritura' : 'Vender', icon: 'shop', ready: true };
        } else if (d < state.gasRadius) {
          text = (exoskeleton && exoskeleton.isEquipped)
            ? 'G: recargar gasolina del Jet del Exoesqueleto (15 D) · o sube a un auto'
            : 'Gasolinera: sube a un auto para recargar';
          ctx = { label: 'Gasolinera', icon: 'shop', ready: true };
        }
      }
    }
  }
  if (COMPACT_HUD_MQ.matches) text = compactPrompt(text);
  prompt.textContent = text;
  prompt.classList.toggle('show', !!text);
  if (touchControls && touchControls.setContextInteract) touchControls.setContextInteract(ctx);
}

function compactPrompt(text) {
  if (!text) return '';
  let out = text
    .replace(/\bE\s*\/\s*Salto\s*:\s*/g, '')
    .replace(/\b(?:E|G|F|L|X|N|B|P|V|I|J|C|M|R|K)\s*:\s*/g, '')
    .replace(/\b(?:Espacio|Ctrl|Shift|Esc|Tab)\s*:\s*/g, '')
    .replace(/\s*\|\s*/g, ' · ')
    .replace(/\s*·\s*·\s*/g, ' · ')
    .trim();
  if (out) out = out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}

function computeZoneLabel() {
  if (world && world.isSector) return 'Mapa';
  const px = state.mode === 'drive' && vehicles && vehicles.active ? vehicles.active.x : player.x;
  const pz = state.mode === 'drive' && vehicles && vehicles.active ? vehicles.active.z : player.z;
  const py = state.mode === 'drive' && vehicles && vehicles.active ? vehicles.active.group.position.y + 1 : player.y;
  if (world.caveManager.groundAt(px, pz, py) !== null) return 'Cueva';
  if (terrain && terrain.isRegionWorld) {
    if (terrain.isBridge && terrain.isBridge(px, pz)) return 'Puente del Principado';
    if (px >= 725 && px <= 872 && pz >= 12 && pz <= 118) return 'Muelle de Ensenarua';
    if (px >= 872 && px <= 1070 && pz >= 55 && pz <= 136) return 'Playa Hermosa · Ensenarua';
    const reg = terrain.regionAt(px, pz);
    const settle = terrain.settlementAt ? terrain.settlementAt(px, pz, 8) : null;
    if (settle) return settle.name;
    if (reg) return reg.name;
    const zone = terrain.zoneAt(px, pz);
    if (zone === 'dark_band') return 'Franja Oscura';
    return 'Mar';
  }
  const z = terrain.zoneAt(px, pz);
  if (z === 'city') return 'Ciudad';
  if (z === 'village') {
    const v = terrain.villageNear(px, pz);
    return v ? v.name : 'Aldea';
  }
  if (z === 'mountain') return 'Montana';
  if (z === 'coast') return 'Costa';
  if (z === 'sea') return 'Mar';
  return 'Campo';
}

function animateLandmarks() {
  const t = performance.now() * 0.003;
  for (const beacon of [state.radioBeacon, state.towerBeacon]) {
    if (!beacon) continue;
    const s = 1 + Math.sin(t) * 0.16;
    beacon.scale.setScalar(s);
    if (beacon.material) beacon.material.emissiveIntensity = 0.9 + Math.sin(t) * 0.5;
  }
}

// ---------- MAPA ----------
function getMapBounds() {
  if (world && world.isSector && world.bounds) {
    return {
      minX: -world.bounds.halfW,
      maxX: world.bounds.halfW,
      minZ: -world.bounds.halfD,
      maxZ: world.bounds.halfD,
      sector: true
    };
  }
  if (terrain && terrain.mapBounds) {
    return { ...terrain.mapBounds, sector: false };
  }
  return { minX: -760, maxX: 760, minZ: -760, maxZ: 760, sector: false };
}

const MAP_ZOOM_MIN = 1;
const MAP_ZOOM_MAX = 6;

function currentMapView() {
  const bounds = state.mapStaticBounds || getMapBounds();
  const fullW = Math.max(1, bounds.maxX - bounds.minX);
  const fullH = Math.max(1, bounds.maxZ - bounds.minZ);
  const zoom = clamp(Number(state.mapZoom) || 1, MAP_ZOOM_MIN, MAP_ZOOM_MAX);
  const canvas = $('full-map');
  const stage = canvas && canvas.parentElement ? canvas.parentElement : null;
  const cw = stage && stage.clientWidth ? stage.clientWidth : (canvas && canvas.clientWidth ? canvas.clientWidth : 900);
  const ch = stage && stage.clientHeight ? stage.clientHeight : (canvas && canvas.clientHeight ? canvas.clientHeight : 900);
  const aspect = clamp(cw / Math.max(1, ch), 0.5, 3.0);
  let viewH = fullH / zoom;
  let viewW = viewH * aspect;
  if (viewW > fullW) { viewW = fullW; viewH = viewW / aspect; }
  const cx = Number.isFinite(state.mapCenterX) ? state.mapCenterX : player.x;
  const cz = Number.isFinite(state.mapCenterZ) ? state.mapCenterZ : player.z;
  const minX = clamp(cx - viewW / 2, bounds.minX, bounds.maxX - viewW);
  const minZ = clamp(cz - viewH / 2, bounds.minZ, bounds.maxZ - viewH);
  return {
    bounds,
    zoom,
    fullW,
    fullH,
    viewW,
    viewH,
    minX,
    maxX: minX + viewW,
    minZ,
    maxZ: minZ + viewH,
    cx: minX + viewW / 2,
    cz: minZ + viewH / 2
  };
}

function clampMapView() {
  const view = currentMapView();
  state.mapZoom = view.zoom;
  state.mapCenterX = view.cx;
  state.mapCenterZ = view.cz;
  return view;
}

function resetMapView() {
  cancelMapFocus();
  state.mapZoom = 1;
  state.mapCenterX = player.x;
  state.mapCenterZ = player.z;
  clampMapView();
  updateMapZoomLabel();
}

function updateMapZoomLabel() {
  const label = $('map-zoom-label');
  if (label) label.textContent = Math.round((Number(state.mapZoom) || 1) * 100) + '%';
}

function adjustMapZoom(delta) {
  if (!state.mapOpen) return;
  cancelMapFocus();
  const next = clamp((Number(state.mapZoom) || 1) + delta, MAP_ZOOM_MIN, MAP_ZOOM_MAX);
  if (Math.abs(next - state.mapZoom) < 0.001) return;
  state.mapZoom = next;
  clampMapView();
  updateMapZoomLabel();
  drawFullMap();
}

function buildMapStatic() {
  const bounds = getMapBounds();
  const layer = state.mapLayer || 'streets';
  const size = 1024;
  let canvas = state.mapStaticCanvas;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    state.mapStaticCanvas = canvas;
  }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = layer === 'streets' ? '#aadaff' : (layer === 'relief' ? '#95c4e6' : '#0f3554');
  ctx.fillRect(0, 0, size, size);
  const res = 128;
  const streetsZones = {
    city: '#f1f3f4',
    village: '#eef2eb',
    mountain: '#e8e4da',
    coast: '#f7efd8',
    sea: '#aadaff',
    rural: '#cfe8cf',
    sector: '#cfe8cf'
  };
  const satZones = {
    city: '#4c5652',
    village: '#3e5c3a',
    mountain: '#6b6255',
    coast: '#c2ad7a',
    sea: '#0f3554',
    rural: '#2e5430',
    sector: '#2e5430'
  };
  const cellW = Math.ceil(size / res) + 1;
  const cellH = Math.ceil(size / res) + 1;
  const stepX = (bounds.maxX - bounds.minX) / (res - 1);
  const stepZ = (bounds.maxZ - bounds.minZ) / (res - 1);
  for (let iz = 0; iz < res; iz++) {
    for (let ix = 0; ix < res; ix++) {
      const x = bounds.minX + ix * stepX;
      const z = bounds.minZ + iz * stepZ;
      const h = terrain ? terrain.heightAt(x, z) : 0;
      let color;
      if (layer === 'relief') {
        const hx = terrain ? terrain.heightAt(x + stepX * 0.5, z) : h;
        const hz = terrain ? terrain.heightAt(x, z + stepZ * 0.5) : h;
        const shade = clamp(((h - hx) + (h - hz)) * 0.08, -0.18, 0.18);
        if (h < -0.2) {
          const depth = clamp(-h / 18, 0, 1);
          color = `hsl(204, ${42 + depth * 14}%, ${clamp(62 - depth * 22, 30, 70)}%)`;
        } else {
          const t = clamp(h / 45, 0, 1);
          const hue = t < 0.35 ? 95 - t * 60 : (t < 0.72 ? 52 - (t - 0.35) * 40 : 34);
          const light = clamp(82 - t * 26 + shade * 65, 28, 92);
          color = `hsl(${Math.round(hue)}, ${t > 0.78 ? 14 : 28}%, ${Math.round(light)}%)`;
        }
      } else if (layer === 'satellite') {
        if (bounds.sector) {
          const t = clamp((h + 2) / 10, 0, 1);
          color = `hsl(${105 - t * 35}, ${36}%, ${18 + t * 28}%)`;
        } else if (terrain && terrain.isRegionWorld) {
          color = terrain.roadMask(x, z) > 0.12 ? '#2c333b' : terrain.regionColorAt(x, z);
        } else {
          const zone = terrain.zoneAt(x, z);
          color = satZones[zone] || satZones.rural;
          if (zone === 'sea' && h > -2.5) color = '#1e5f78';
          if (zone === 'city' && roadMask(x, z) > 0.55) color = '#2b3138';
          if (zone === 'mountain') {
            const t = clamp(h / 45, 0, 1);
            color = t > 0.72 ? '#d8dde2' : `hsl(${36 - t * 14}, 18%, ${26 + t * 32}%)`;
          }
        }
      } else {
        // Calles (Google Maps limpio y cálido)
        if (h < -0.25) {
          color = '#a9cce3';
        } else if (bounds.sector) {
          const t = clamp((h + 2) / 10, 0, 1);
          color = `hsl(${102 - t * 18}, 26%, ${86 - t * 12}%)`;
        } else if (terrain && terrain.isRegionWorld) {
          const baseZone = terrain.settlementAt && terrain.settlementAt(x, z, 0) ? '#e7e5dd' : '#dce8d3';
          color = terrain.roadMask(x, z) > 0.16 ? '#ffffff' : baseZone;
        } else {
          const zone = terrain.zoneAt(x, z);
          color = streetsZones[zone] || streetsZones.rural;
          if (zone === 'city' && roadMask(x, z) > 0.55) color = '#ffffff';
        }
      }
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(ix * size / res), Math.floor(iz * size / res), cellW, cellH);
    }
  }

  const toCanvas = (x, z) => [
    ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * size,
    ((z - bounds.minZ) / (bounds.maxZ - bounds.minZ)) * size
  ];

  // Trazado nítido de calles estilo Google Maps
  if (!bounds.sector && terrain && Array.isArray(terrain.roads)) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const isLight = layer === 'streets' || layer === 'relief';
    for (const road of terrain.roads) {
      const pts = road.points;
      if (!pts || pts.length < 2) continue;
      const cls = road.class || 'local';
      const w = cls === 'highway' ? 5.2 : (cls === 'arterial' ? 3.8 : (cls === 'collector' ? 2.8 : 2.0));
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [rx, ry] = toCanvas(pts[i][0], pts[i][1]);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      if (isLight) {
        ctx.strokeStyle = cls === 'highway' ? '#d49d3a' : '#bcc6d1';
        ctx.lineWidth = w + 1.4;
        ctx.stroke();
        ctx.strokeStyle = cls === 'highway' ? '#f7d070' : '#ffffff';
        ctx.lineWidth = w;
        ctx.stroke();
      } else {
        ctx.strokeStyle = cls === 'highway' ? '#e6b85a' : '#3a424d';
        ctx.lineWidth = w;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Bloques de edificios sutiles (sin saturar la vista)
  if (!bounds.sector && terrain && terrain.settlementPlan && Array.isArray(terrain.settlementPlan.lots)) {
    for (const lot of terrain.settlementPlan.lots) {
      const [cx, cy] = toCanvas(lot.x, lot.z);
      const w = Math.max(2.0, (lot.w / (bounds.maxX - bounds.minX)) * size);
      const d = Math.max(2.0, (lot.d / (bounds.maxZ - bounds.minZ)) * size);
      const owned = !!(citizenMarket && citizenMarket.isOwned(lot.id));
      ctx.fillStyle = owned
        ? 'rgba(245, 190, 75, 0.85)'
        : (layer === 'satellite' ? 'rgba(185, 200, 215, 0.65)' : 'rgba(196, 194, 186, 0.82)');
      ctx.fillRect(cx - w / 2, cy - d / 2, w, d);
    }
  } else {
    const features = world && world.getMapFeatures ? world.getMapFeatures() : [];
    for (const f of features) {
      const [cx, cy] = toCanvas(f.x, f.z);
      const w = Math.max(2, (f.w / (bounds.maxX - bounds.minX)) * size);
      const d = Math.max(2, (f.d / (bounds.maxZ - bounds.minZ)) * size);
      ctx.fillStyle = layer === 'satellite'
        ? (f.kind === 'cabin' ? 'rgba(175,130,85,0.75)' : 'rgba(195,205,215,0.78)')
        : 'rgba(198,195,186,0.85)';
      ctx.fillRect(cx - w / 2, cy - d / 2, w, d);
    }
  }

  if (!bounds.sector && terrain) {
    for (const v of terrain.villages || []) {
      const [cx, cy] = toCanvas(v.x, v.z);
      ctx.fillStyle = '#3a8a4a';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const c of terrain.caves || []) {
      const [cx, cy] = toCanvas(c.x, c.z);
      ctx.fillStyle = '#4a3a6a';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const mapMarks = (terrain && terrain.landmarks && terrain.landmarks.length)
    ? terrain.landmarks
    : (state.mapLandmarks || []);
  for (const lm of mapMarks) {
    const [cx, cy] = toCanvas(lm.x, lm.z);
    ctx.fillStyle = lm.color;
    ctx.beginPath();
    ctx.arc(cx, cy, lm.main ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  state.mapStaticBounds = bounds;
  state.mapNextRefresh = performance.now() + 3000;
  return canvas;
}

function drawPlayerArrow(ctx, cx, cy, yaw, scale = 1) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  ctx.beginPath();
  ctx.moveTo(cx + fx * 11 * scale, cy + fz * 11 * scale);
  ctx.lineTo(cx - fx * 6 * scale + rx * 6 * scale, cy - fz * 6 * scale + rz * 6 * scale);
  ctx.lineTo(cx - fx * 6 * scale - rx * 6 * scale, cy - fz * 6 * scale - rz * 6 * scale);
  ctx.closePath();
  ctx.fillStyle = '#66d9ff';
  ctx.fill();
  ctx.strokeStyle = '#04121e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function currentMapMarks() {
  const base = (terrain && terrain.landmarks && terrain.landmarks.length)
    ? terrain.landmarks
    : (state.mapLandmarks || []);
  const bizMarks = livingCommerce ? livingCommerce.getMapLandmarks() : [];
  const wsMark = vehicleWorkshop ? [vehicleWorkshop.getMapLandmark()] : [];
  const clothMarks = clothingShops ? clothingShops.getMapLandmarks() : [];
  const loreMarks = mexicanLore ? mexicanLore.getLandmarks() : [];
  const ensMarks = ensenaruaCity ? ensenaruaCity.getLandmarks() : [];
  const gdlMarks = golemsCity ? golemsCity.getLandmarks() : [];
  const chessMarks = chessPlaza ? chessPlaza.getLandmarks() : [];
  return (bizMarks.length || wsMark.length || clothMarks.length || loreMarks.length || ensMarks.length || gdlMarks.length || chessMarks.length)
    ? [...base, ...wsMark, ...clothMarks, ...bizMarks, ...loreMarks, ...ensMarks, ...gdlMarks, ...chessMarks]
    : base;
}

function saveWaypoint() {
  try {
    if (state.waypoint) localStorage.setItem('hikland_waypoint', JSON.stringify(state.waypoint));
    else localStorage.removeItem('hikland_waypoint');
  } catch (e) { /* noop */ }
}
function loadWaypoint() {
  try {
    const raw = JSON.parse(localStorage.getItem('hikland_waypoint') || 'null');
    if (raw && Number.isFinite(raw.x) && Number.isFinite(raw.z)) {
      state.waypoint = { x: raw.x, z: raw.z, name: raw.name || 'Punto marcado', id: raw.id || null };
      state.autopilotLastDist = waypointDistance();
    }
  } catch (e) { /* noop */ }
}
function focusPosition() {
  if (state.mode === 'drive' && vehicles && vehicles.active) return vehicles.active;
  return player;
}
function waypointDistance() {
  if (!state.waypoint) return 0;
  const f = focusPosition();
  return Math.hypot(state.waypoint.x - f.x, state.waypoint.z - f.z);
}
function attachLateralSwipeHide({ element, peekButton, storageKey, direction = 'both', threshold = 36, isEligible = () => true }) {
  if (!element) return null;
  let dismissed = false;
  try { dismissed = localStorage.getItem(storageKey) === '1'; } catch (e) { dismissed = false; }
  let drag = null;
  let hiddenDir = direction === 'left' ? -1 : 1;

  function sync() {
    const eligible = !!isEligible();
    const shouldHide = eligible && dismissed;
    element.classList.toggle('swiped-hidden', shouldHide && hiddenDir >= 0);
    element.classList.toggle('swiped-hidden-left', shouldHide && hiddenDir < 0);
    if (peekButton) {
      peekButton.classList.toggle('hidden', !shouldHide);
    }
  }

  function setDismissed(next, dir = hiddenDir) {
    dismissed = !!next;
    hiddenDir = dir < 0 ? -1 : 1;
    try { localStorage.setItem(storageKey, dismissed ? '1' : '0'); } catch (e) { /* noop */ }
    element.style.transform = '';
    element.style.opacity = '';
    sync();
  }

  // Evita que un gesto de arrastre dispare clics en botones internos al soltar
  element.addEventListener('click', (e) => {
    if (element._justSwiped) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.active) {
      if (Math.abs(dx) < 7) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.4) { finishDrag(false); return; }
      if (direction === 'left' && dx > 0) return;
      if (direction === 'right' && dx < 0) return;
      drag.active = true;
      element.classList.add('is-swiping');
      try { element.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    }
    const clampedDx = direction === 'left' ? Math.min(0, dx) : (direction === 'right' ? Math.max(0, dx) : dx);
    drag.dx = clampedDx;
    const ratio = Math.min(1, Math.abs(clampedDx) / 110);
    element.style.transform = `translateX(${Math.round(clampedDx)}px)`;
    element.style.opacity = String(Math.max(0.15, 1 - ratio * 0.85));
  };

  function finishDrag(evaluate) {
    if (!drag) return;
    const cur = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    element.classList.remove('is-swiping');
    try { element.releasePointerCapture(cur.id); } catch (err) { /* noop */ }
    if (!cur.active) return;
    element._justSwiped = true;
    setTimeout(() => { element._justSwiped = false; }, 200);
    const dt = Math.max(1, performance.now() - cur.t0);
    const velocity = Math.abs(cur.dx) / dt;
    if (evaluate && (Math.abs(cur.dx) >= threshold || (Math.abs(cur.dx) >= 18 && velocity > 0.32))) {
      setDismissed(true, cur.dx < 0 ? -1 : 1);
    } else {
      element.style.transform = '';
      element.style.opacity = '';
    }
  }

  const onEnd = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    finishDrag(true);
  };

  element.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (!isEligible()) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, active: false, t0: performance.now() };
    element._justSwiped = false;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  });

  if (peekButton) {
    peekButton.addEventListener('click', (e) => {
      e.stopPropagation();
      setDismissed(false);
    });
  }

  sync();
  return { sync, setDismissed, isDismissed: () => dismissed };
}

function initSwipeableHudPanels() {
  waypointSwipeCtrl = attachLateralSwipeHide({
    element: $('waypoint-chip'),
    peekButton: $('waypoint-peek-tab'),
    storageKey: 'hikland_hud_waypoint_swiped',
    direction: 'both',
    threshold: 34,
    isEligible: () => !!state.waypoint
  });
  mapFocusSwipeCtrl = attachLateralSwipeHide({
    element: $('map-focus-bar'),
    peekButton: $('map-focus-peek'),
    storageKey: 'hikland_hud_mapbar_swiped',
    direction: 'both',
    threshold: 40,
    isEligible: () => !!state.waypoint && !!state.mapOpen
  });
  exoHudSwipeCtrl = attachLateralSwipeHide({
    element: $('exo-hud'),
    peekButton: $('exo-hud-peek'),
    storageKey: 'hikland_hud_exo_swiped',
    direction: 'both',
    threshold: 40,
    isEligible: () => !!state.started
  });
}

function updateWaypointChip() {
  const chip = $('waypoint-chip');
  if (!chip) return;
  if (!state.waypoint) {
    chip.classList.add('hidden');
    if (waypointSwipeCtrl) waypointSwipeCtrl.sync();
    updateMapFocusBar();
    return;
  }
  chip.classList.remove('hidden');
  chip.classList.toggle('auto', state.autopilotActive);
  const nameEl = $('waypoint-name');
  const distEl = $('waypoint-dist');
  if (nameEl) nameEl.textContent = state.waypoint.name || 'Destino';
  if (distEl) distEl.textContent = Math.round(waypointDistance()) + ' m · ' + (state.autopilotActive ? 'AUTO (clic para parar)' : 'marcado');
  if (waypointSwipeCtrl) waypointSwipeCtrl.sync();
  updateMapFocusBar();
}
function autoProbeBlocked(x, z, y, pad = 0.45) {
  if (!world || !world.getCollidersNear) return false;
  const cols = world.getCollidersNear({ x, z }, 2);
  for (const c of cols) {
    if (!c || !c.min || !c.max) continue;
    if (c.max.y <= y + 0.4) continue;
    if (c.min.y >= y + 1.7) continue;
    const r = (player.radius || 0.45) + pad;
    if (x > c.min.x - r && x < c.max.x + r && z > c.min.z - r && z < c.max.z + r) return true;
  }
  return false;
}

function autoChooseDirection(baseAngle) {
  const offsets = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4];
  const side = state.autopilotSide || 1;
  const ordered = offsets.slice().sort((a, b) => {
    const sa = Math.abs(a);
    const sb = Math.abs(b);
    if (sa !== sb) return sa - sb;
    return (a * side) - (b * side);
  });
  let fallback = baseAngle;
  let fallbackScore = -1;
  for (const off of ordered) {
    const ang = baseAngle + off;
    const dx = Math.sin(ang);
    const dz = Math.cos(ang);
    const p1 = autoProbeBlocked(player.x + dx * 1.8, player.z + dz * 1.8, player.y);
    const p2 = autoProbeBlocked(player.x + dx * 3.2, player.z + dz * 3.2, player.y);
    if (!p1 && !p2) {
      if (Math.abs(off) > 0.01) state.autopilotSide = Math.sign(off) || side;
      return ang;
    }
    const score = (p1 ? 0 : 1) + (p2 ? 0 : 1);
    if (score > fallbackScore) {
      fallbackScore = score;
      fallback = ang;
    }
  }
  return fallback;
}

function autoVehicleBlocked(x, z, angle, lookAhead, halfWidth) {
  if (!world || !world.getCollidersNear) return false;
  const dx = Math.sin(angle);
  const dz = Math.cos(angle);
  const px = x + dx * lookAhead;
  const pz = z + dz * lookAhead;
  const carY = vehicles && vehicles.active && vehicles.active.group ? vehicles.active.group.position.y : 0;
  const cols = world.getCollidersNear({ x: px, z: pz }, Math.max(3, halfWidth + 2));
  for (const c of cols) {
    if (!c || !c.min || !c.max) continue;
    if (c.max.y <= carY + 0.5) continue;
    if (c.min.y >= carY + 2.3) continue;
    const pad = halfWidth || 1.6;
    if (px > c.min.x - pad && px < c.max.x + pad && pz > c.min.z - pad && pz < c.max.z + pad) return true;
  }
  return false;
}

function startAutopilot() {
  if (!state.waypoint) {
    showClueToast('Piloto', 'Marca un destino primero.');
    return;
  }
  state.autopilotActive = true;
  state.autopilotStuck = 0;
  state.autopilotSide = state.autopilotSide || 1;
  state.autoRecoverUntil = 0;
  state.autoRetries = 0;
  state.autopilotLastDist = waypointDistance();
  updateWaypointChip();
  showClueToast('Piloto automático', 'Avanzando hacia ' + (state.waypoint.name || 'el destino') + '. Puedes abrir el mapa o cambiar de ventana.');
}
function stopAutopilot(reason) {
  if (!state.autopilotActive) return;
  state.autopilotActive = false;
  state.autoRecoverUntil = 0;
  updateWaypointChip();
  if (reason === 'arrived') showClueToast('Piloto', 'Destino alcanzado.');
  else if (reason === 'stuck') showClueToast('Piloto', 'Sin camino despejado. Piloto detenido.');
}
function setWaypoint(x, z, name, auto = false) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  state.waypoint = { x, z, name: name || 'Punto marcado' };
  state.autopilotStuck = 0;
  state.autoRetries = 0;
  state.autoRecoverUntil = 0;
  state.autopilotLastDist = waypointDistance();
  saveWaypoint();
  updateWaypointChip();
  renderMapDestinations();
  if (auto) startAutopilot();
}
function clearWaypoint() {
  state.waypoint = null;
  state.autopilotActive = false;
  state.autopilotStuck = 0;
  saveWaypoint();
  updateWaypointChip();
  renderMapDestinations();
  if (state.mapOpen) drawFullMap();
}

const BUILD_CLASS_LABELS = { dirt: 'TIERRA', collector: 'COLECTORA', arterial: 'ARTERIAL' };

function currentSavePayload() {
  const car = state.mode === 'drive' && vehicles ? vehicles.active : null;
  const snapshotPlayer = car ? {
    ...player,
    x: car.x,
    y: car.group && car.group.position ? car.group.position.y : player.y,
    z: car.z,
    yaw: Number.isFinite(car.angle) ? car.angle : player.yaw
  } : player;
  return buildSavePayload({
    seed: state.seedText,
    mode: state.cyprex ? 'cyprex' : 'clasico',
    charId: $('character') ? $('character').value : 'custom',
    avatarId: state.activeAvatar ? state.activeAvatar.id : '',
    player: snapshotPlayer,
    profile: {
      draccoins: player.draccoins,
      ownedWeapons: player.ownedWeapons,
      grappleOwned: hasGrapple(),
      orbsRescued: player.orbsRescued,
      extraLives: player.extraLives,
      loadout: player.loadout
    },
    dayTime: state.dayTime,
    dayIndex: state.dayIndex,
    season: state.season,
    timeLabel: state.timeLabel,
    timePaused: state.timePaused,
    waypoint: state.waypoint,
    playerRoads: playerRoads ? playerRoads.serialize() : { segments: [], soldHouses: [], connectedHouses: [] },
    clues: dialogue ? dialogue.getClueList() : [],
    exoskeleton: exoskeleton ? exoskeleton.serialize() : null,
    parallelLog: parallelLog ? parallelLog.serialize() : null,
    citizenMarket: citizenMarket ? citizenMarket.serialize() : null,
    minerals: mineralSystem ? mineralSystem.exportSave() : null,
    wildAnimals: loadWildAnimalAlbum(),
    livingCommerce: livingCommerce ? livingCommerce.serialize() : null,
    circularEconomy: circularEconomy ? circularEconomy.serialize() : null,
    soul: soulSystem ? soulSystem.serialize() : null,
    coreEconomy: coreEconomy ? coreEconomy.serialize() : null,
    livingTerritory: livingTerritory ? livingTerritory.serialize() : null,
    societyNetwork: societyNetwork ? societyNetwork.serialize() : null,
    enterpriseMarket: enterpriseMarket ? enterpriseMarket.serialize() : null,
    realEstate: realEstate && realEstate.serialize ? realEstate.serialize() : null,
    vehicleWorkshop: vehicleWorkshop && vehicleWorkshop.serialize ? vehicleWorkshop.serialize() : null,
    observatory: observatory && observatory.serialize ? observatory.serialize() : null,
    playerAppearance: loadPlayerAppearance(),
    questMode: state.questMode,
    questId: state.questId
  });
}

function saveGameToFile() {
  if (!state.started) return;
  persistPlayer(player);
  downloadSaveFile(currentSavePayload());
  showClueToast('Partida guardada', 'Archivo .hik descargado.');
}

function requestLoadSave() {
  const input = $('save-load-input');
  if (!input) return;
  input.value = '';
  input.click();
}

async function handleSaveFileSelection(file) {
  try {
    const data = await readSaveFile(file);
    const check = validateSavePayload(data);
    if (!check.ok) throw new Error(check.error);
    if (!storePendingSave(data)) throw new Error('No se pudo preparar la partida para cargar.');
    const p = new URLSearchParams();
    p.set('seed', data.seed);
    p.set('autostart', '1');
    p.set('loadsave', '1');
    if (data.charId) p.set('char', data.charId);
    if (data.avatarId) p.set('avatar', data.avatarId);
    if (data.mode === 'cyprex') p.set('cyprex', '1');
    location.href = location.pathname + '?' + p.toString();
  } catch (err) {
    showClueToast('No se pudo cargar', err.message || 'Archivo .hik inválido.');
  }
}

function applySaveData(save) {
  const ps = save.player || {};
  player.x = Number.isFinite(ps.x) ? ps.x : 0;
  player.z = Number.isFinite(ps.z) ? ps.z : 0;
  player.y = Number.isFinite(ps.y) ? ps.y : world.getGround(player.x, player.z, 0) + 0.35;
  player.yaw = Number.isFinite(ps.yaw) ? ps.yaw : 0;
  player.hp = Math.max(1, Math.min(100, Number(ps.hp) || 100));
  state.stamina = Math.max(0, Math.min(1, Number(ps.stamina) || 1));
  player.onGround = false;
  player.velY = 0;
  player.parachuteActive = false;
  state.swimming = false;
  if (player.group) player.group.position.set(player.x, player.y, player.z);
  if (save.time) {
    if (Number.isFinite(save.time.dayTime)) state.dayTime = save.time.dayTime;
    if (Number.isFinite(save.time.dayIndex)) state.dayIndex = save.time.dayIndex;
    state.timePaused = !!save.time.timePaused;
    if (save.time.season) state.season = save.time.season;
  }
  const prof = save.profile || {};
  player.draccoins = Math.max(0, Math.round(Number(prof.draccoins) || 0));
  player.ownedWeapons = Array.isArray(prof.ownedWeapons) && prof.ownedWeapons.length ? [...prof.ownedWeapons] : ['pistol'];
  if (!player.ownedWeapons.includes('pistol')) player.ownedWeapons.unshift('pistol');
  player.grappleOwned = !!prof.grappleOwned;
  player.orbsRescued = Math.max(0, Math.round(Number(prof.orbsRescued) || 0));
  player.extraLives = Math.max(0, Math.round(Number(prof.extraLives) || 0));
  player.loadout = createLoadout({ ownedWeapons: player.ownedWeapons });
  const snap = prof.loadout;
  if (snap) {
    for (const [id, ws] of Object.entries(snap.weapons || {})) {
      if (!player.loadout.weapons[id]) continue;
      player.loadout.weapons[id].mag = Math.max(0, Math.round(Number(ws.mag) || 0));
      player.loadout.weapons[id].reserve = Math.max(0, Math.round(Number(ws.reserve) || 0));
    }
    if (snap.currentId && player.loadout.weapons[snap.currentId]) player.loadout.currentId = snap.currentId;
  }
  syncWeaponState();
  persistPlayer(player);
  state.waypoint = save.waypoint || null;
  saveWaypoint();
  updateWaypointChip();
  if (playerRoads) playerRoads.loadSnapshot(save.playerRoads || { segments: [], soldHouses: [], connectedHouses: [] });
  if (dialogue && Array.isArray(save.clues)) {
    for (const clue of save.clues) {
      if (clue && clue.id) dialogue.addClue(clue.id);
    }
  }
  if (exoskeleton && save.exoskeleton) exoskeleton.restore(save.exoskeleton);
  if (parallelLog && save.parallelLog) parallelLog.restore(save.parallelLog);
  if (citizenMarket && save.citizenMarket) citizenMarket.restore(save.citizenMarket);
  if (mineralSystem && save.minerals) mineralSystem.applySave(save.minerals);
  if (save.wildAnimals && typeof save.wildAnimals === 'object') saveWildAnimalAlbum(save.wildAnimals);
  if (livingCommerce && save.livingCommerce) livingCommerce.restore(save.livingCommerce);
  if (circularEconomy && save.circularEconomy) circularEconomy.restore(save.circularEconomy);
  if (soulSystem && save.soul) {
    soulSystem.restore(save.soul);
    if (houseAuras && houseAuras.syncSoulWorldMarks) houseAuras.syncSoulWorldMarks();
    if (houseInterior && houseInterior.setDawnRestored) houseInterior.setDawnRestored(!!soulSystem.state.dawnRestored);
  }
  // Higiene de persistencia .hik: si la partida es antigua y omite un subsistema,
  // lo inicializamos limpio a valores por defecto para evitar contaminación entre sesiones.
  if (coreEconomy) {
    if (save.coreEconomy) coreEconomy.restore(save.coreEconomy);
    else if (coreEconomy.resetToDefault) coreEconomy.resetToDefault();
  }
  if (livingTerritory) {
    if (save.livingTerritory) livingTerritory.restore(save.livingTerritory);
    else if (livingTerritory.resetToDefault) livingTerritory.resetToDefault();
  }
  if (societyNetwork) {
    if (save.societyNetwork) societyNetwork.restore(save.societyNetwork);
    else if (societyNetwork.resetToDefault) societyNetwork.resetToDefault();
    syncCommunityMonuments();
  }
  if (enterpriseMarket) {
    if (save.enterpriseMarket) enterpriseMarket.restore(save.enterpriseMarket);
    else if (enterpriseMarket.resetToDefault) enterpriseMarket.resetToDefault();
  }
  if (realEstate) {
    if (save.realEstate && realEstate.restore) realEstate.restore(save.realEstate);
    else if (realEstate.resetToDefault) realEstate.resetToDefault();
    if (houseAuras) houseAuras.refresh();
    refreshRallyPortal();
  }
  if (vehicleWorkshop) {
    if (save.vehicleWorkshop && vehicleWorkshop.restore) vehicleWorkshop.restore(save.vehicleWorkshop);
    else if (vehicleWorkshop.resetToDefault) vehicleWorkshop.resetToDefault();
  }
  if (observatory) {
    if (save.observatory && observatory.restore) observatory.restore(save.observatory);
    else if (observatory.resetToDefault) observatory.resetToDefault();
  }
  if (save.playerAppearance && typeof save.playerAppearance === 'object') {
    savePlayerAppearance(save.playerAppearance);
    if (typeof applyPlayerAppearanceLive === 'function') applyPlayerAppearanceLive(save.playerAppearance);
  }
  state.snapCamera = true;
  state.camFollowY = null;
  state.camLookY = null;
  world.update({ x: player.x, z: player.z });
  updateHUD();
  renderMapDestinations();
  updateBuildHud();
  showClueToast('Partida cargada', 'Progreso restaurado · ' + player.draccoins + ' Draccoins');
  return true;
}

function applyPendingSave() {
  if (params.get('loadsave') !== '1') return false;
  const data = takePendingSave();
  if (!data) {
    showClueToast('Cargar partida', 'No se encontró la partida pendiente.');
    return false;
  }
  const check = validateSavePayload(data, state.seedText);
  if (!check.ok) {
    showClueToast('Cargar partida', check.error);
    return false;
  }
  const applied = applySaveData(data);
  try {
    const u = new URL(location.href);
    u.searchParams.delete('loadsave');
    history.replaceState(null, '', u);
  } catch (e) { /* noop */ }
  return applied;
}

function applyAutoSave() {
  if (params.get('continue') !== '1') return false;
  const data = loadAutoSave();
  if (!data) return false;
  const check = validateSavePayload(data, state.seedText);
  if (!check.ok) return false;
  return applySaveData(data);
}

function saveAutoNow() {
  if (!state.started || state.questMode) return false;
  return storeAutoSave(currentSavePayload());
}

function startAutoSave() {
  if (autoSaveTimer) return;
  const scheduleIdleSave = () => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => saveAutoNow(), { timeout: 2500 });
    } else {
      saveAutoNow();
    }
  };
  autoSaveTimer = setInterval(scheduleIdleSave, 30000);
  window.addEventListener('pagehide', saveAutoNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveAutoNow();
  });
  scheduleIdleSave();
}

function updateBuildHud() {
  const hud = $('build-hud');
  if (!hud) return;
  hud.classList.toggle('hidden', !state.buildMode);
  if (!state.buildMode) return;
  const counts = playerRoads ? playerRoads.getCounts() : { connected: 0, connectedUnsold: 0, sold: 0, segments: 0 };
  const cls = BUILD_CLASS_LABELS[state.buildClass] || 'TIERRA';
  const perMeter = ROAD_BUILD_COST[state.buildClass] || ROAD_BUILD_COST.dirt;
  let costText = perMeter + ' D/m';
  if (state.buildStart && state.buildAim) {
    const dist = Math.hypot(state.buildAim.x - state.buildStart.x, state.buildAim.z - state.buildStart.z);
    costText = Math.round(dist) + ' m · ' + (playerRoads ? playerRoads.getBuildCost(state.buildClass, dist) : Math.round(perMeter * dist)) + ' D';
  }
  const sig = cls + '|' + costText + '|' + counts.connected + '|' + counts.connectedUnsold + '|' + counts.sold + '|' + counts.segments;
  if (hud.dataset.sig === sig) return;
  hud.dataset.sig = sig;
  const classEl = $('build-class');
  const costEl = $('build-cost');
  const countsEl = $('build-counts');
  const helpEl = $('build-help');
  if (classEl) classEl.textContent = cls;
  if (costEl) costEl.textContent = costText;
  if (countsEl) countsEl.textContent = 'Casas ' + counts.connectedUnsold + '/' + counts.connected + ' · vendidas ' + counts.sold;
  if (helpEl) {
    helpEl.textContent = state.buildStart
      ? 'Inicio fijado · clic/RT construye · B/Esc cancela'
      : 'Clic/RT fija inicio · 1/2/3 o LB/RB clase · mantener Y sale';
  }
}

function buildAimPoint() {
  if (!camera || !terrain) return null;
  const origin = camera.position.clone();
  const dir = getAimDirection();
  for (let t = 2; t <= 170; t += 1.5) {
    const p = origin.clone().addScaledVector(dir, t);
    const g = terrain.heightAt(p.x, p.z);
    if (p.y <= g + 0.25) return { x: p.x, z: p.z, y: g };
  }
  return null;
}

function ensureBuildPreview() {
  if (buildPreview) return buildPreview;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const mat = new THREE.LineDashedMaterial({
    color: 0x7dffae, dashSize: 1.4, gapSize: 0.9, transparent: true, opacity: 0.9, depthWrite: false
  });
  buildPreview = new THREE.Line(geo, mat);
  buildPreview.frustumCulled = false;
  buildPreview.visible = false;
  scene.add(buildPreview);
  return buildPreview;
}

function updateBuildPreview() {
  if (!state.buildMode) {
    state.buildAim = null;
    if (buildPreview) buildPreview.visible = false;
    updateBuildHud();
    return;
  }
  const line = ensureBuildPreview();
  state.buildAim = buildAimPoint();
  if (!state.buildStart || !state.buildAim) {
    if (line) line.visible = false;
  } else {
    const a = state.buildStart;
    const b = state.buildAim;
    const y1 = terrain.heightAt(a.x, a.z) + 0.25;
    const y2 = terrain.heightAt(b.x, b.z) + 0.25;
    const arr = line.geometry.attributes.position.array;
    arr[0] = a.x; arr[1] = y1; arr[2] = a.z;
    arr[3] = b.x; arr[4] = y2; arr[5] = b.z;
    line.geometry.attributes.position.needsUpdate = true;
    line.geometry.computeBoundingSphere();
    line.computeLineDistances();
    line.visible = true;
  }
  updateBuildHud();
}

function toggleBuildMode(force) {
  const next = typeof force === 'boolean' ? force : !state.buildMode;
  if (next && (state.mode !== 'foot' || state.flyMode)) {
    showClueToast('Carretera', 'Baja del vehículo o del vuelo para construir.');
    return;
  }
  if (next) stopAutopilot('manual');
  state.buildMode = next;
  state.buildStart = null;
  if (!next && buildPreview) buildPreview.visible = false;
  updateBuildHud();
  if (next) showClueToast('Modo carretera', 'Elige clase (1/2/3 o LB/RB), clic/RT inicio y fin. Y/Esc/B para salir.');
}

function setBuildClass(cls) {
  if (!BUILD_CLASS_LABELS[cls]) return;
  state.buildClass = cls;
  updateBuildHud();
}

function cycleBuildClass(dir = 1) {
  const order = ['dirt', 'collector', 'arterial'];
  const idx = Math.max(0, order.indexOf(state.buildClass));
  setBuildClass(order[(idx + (dir >= 0 ? 1 : -1) + order.length) % order.length]);
}

function cancelBuildStart() {
  state.buildStart = null;
  if (buildPreview) buildPreview.visible = false;
  updateBuildHud();
}

function handleBuildClick() {
  if (!state.buildMode || !playerRoads) return true;
  const aim = state.buildAim || buildAimPoint();
  if (!aim) {
    showClueToast('Carretera', 'Apunta al suelo para construir.');
    return true;
  }
  if (terrain.heightAt(aim.x, aim.z) < SEA_LEVEL - 0.35) {
    showClueToast('Carretera', 'No puedes construir sobre agua.');
    return true;
  }
  if (!state.buildStart) {
    state.buildStart = { x: aim.x, z: aim.z };
    showClueToast('Carretera', 'Inicio fijado. Clic en el destino.');
    updateBuildHud();
    return true;
  }
  const a = state.buildStart;
  const dist = Math.hypot(aim.x - a.x, aim.z - a.z);
  if (dist < 4) {
    showClueToast('Carretera', 'Tramo demasiado corto.');
    return true;
  }
  if (dist > 120) {
    showClueToast('Carretera', 'Tramo demasiado largo (máx. 120 m).');
    return true;
  }
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const sx = a.x + (aim.x - a.x) * t;
    const sz = a.z + (aim.z - a.z) * t;
    if (terrain.heightAt(sx, sz) < SEA_LEVEL - 0.35) {
      showClueToast('Carretera', 'El tramo cruza agua. Elige otro trazado.');
      return true;
    }
  }
  const cost = playerRoads.getBuildCost(state.buildClass, dist);
  if (!spendDraccoins(player, cost)) {
    showClueToast('Sin Draccoins', 'Necesitas ' + cost + ' D para este tramo.');
    return true;
  }
  playerRoads.addSegment(a.x, a.z, aim.x, aim.z, state.buildClass);
  state.buildStart = { x: aim.x, z: aim.z };
  const counts = playerRoads.getCounts();
  showClueToast('Tramo construido', '-' + cost + ' D · casas conectadas: ' + counts.connectedUnsold);
  updateHUD();
  updateBuildHud();
  return true;
}

function sellRealEstate() {
  if (!playerRoads) return;
  const result = playerRoads.sellConnectedHouses();
  if (!result.count) {
    showClueToast('Venta inmobiliaria', 'No hay casas conectadas sin vender.');
    return;
  }
  awardDraccoins(player, result.total);
  showClueToast('Venta inmobiliaria', result.count + ' casas vendidas · +' + result.total + ' Draccoins');
  updateHUD();
  updateBuildHud();
}

function getMapShopEntries() {
  const focus = focusPosition();
  const entries = [];
  for (const shop of specialtyShops) {
    const meta = SHOP_META[shop.type];
    if (!meta) continue;
    entries.push({ x: shop.x, z: shop.z, name: shop.name, color: meta.color, glyph: SHOP_GLYPHS[shop.type] || '•' });
  }
  for (const cafe of cafeterias) {
    entries.push({ x: cafe.x, z: cafe.z, name: cafe.name, color: SHOP_META.cafeteria.color, glyph: SHOP_GLYPHS.cafeteria });
  }
  for (const shop of musicShops) {
    entries.push({ x: shop.x, z: shop.z, name: shop.name, color: '#ffb45e', glyph: SHOP_GLYPHS.music });
  }
  for (const item of entries) item.dist = Math.hypot(item.x - focus.x, item.z - focus.z);
  return entries.sort((a, b) => a.dist - b.dist);
}

function getMapDestinationEntries() {
  const focus = focusPosition();
  const marks = currentMapMarks();
  const items = marks.map((lm) => ({
    x: lm.x, z: lm.z, name: lm.name || 'Destino', color: lm.color || '#8fa2c4',
    dist: Math.hypot(lm.x - focus.x, lm.z - focus.z), wonder: !!lm.wonder
  }));
  if (state.waypoint && !marks.some((lm) => Math.hypot(lm.x - state.waypoint.x, lm.z - state.waypoint.z) < 3)) {
    items.unshift({
      x: state.waypoint.x, z: state.waypoint.z, name: state.waypoint.name || 'Punto marcado',
      color: '#7dffae', dist: waypointDistance(), wonder: false, custom: true
    });
  }
  return items.sort((a, b) => a.dist - b.dist);
}

function mapCardButton(item, active) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'map-card' + (active ? ' active' : '');
  btn.dataset.x = String(item.x);
  btn.dataset.z = String(item.z);
  btn.dataset.name = item.name;
  const glyph = item.glyph
    ? '<i class="mc-glyph" style="background:' + item.color + '">' + item.glyph + '</i>'
    : '<i class="mc-dot" style="background:' + item.color + '"></i>';
  btn.innerHTML = '<span class="mc-top">' + glyph
    + (item.wonder ? '<span class="mc-star">★</span>' : '')
    + '<span class="mc-name">' + escapeHtml(item.name) + '</span></span>'
    + '<span class="mc-meta"><span class="mc-dist">' + Math.round(item.dist) + ' m</span></span>';
  btn.addEventListener('click', () => selectMapDestination(item));
  return btn;
}

function renderMapDock() {
  const track = $('map-card-track');
  if (!track) return;
  const tab = state.mapTab === 'destinations' ? 'destinations' : 'shops';
  const items = tab === 'shops' ? getMapShopEntries() : getMapDestinationEntries();
  const countEl = $('map-shops-count');
  if (countEl) countEl.textContent = items.length + (tab === 'shops' ? ' tiendas' : ' destinos');
  document.querySelectorAll('[data-map-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mapTab === tab);
  });
  const isActive = (x, z) => !!state.waypoint && Math.hypot(state.waypoint.x - x, state.waypoint.z - z) < 3;
  track.innerHTML = '';
  for (const item of items) track.appendChild(mapCardButton(item, isActive(item.x, item.z)));
}

function renderMapShops() {
  renderMapDock();
}

function renderMapDestinations() {
  renderMapDock();
}

function updateMapCardDistances() {
  if (!state.mapOpen) return;
  const focus = focusPosition();
  document.querySelectorAll('#map-card-track .map-card').forEach((card) => {
    const x = Number(card.dataset.x);
    const z = Number(card.dataset.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const distEl = card.querySelector('.mc-dist');
    if (distEl) distEl.textContent = Math.round(Math.hypot(x - focus.x, z - focus.z)) + ' m';
  });
}

function cancelMapFocus() {
  if (state.mapFocusAnim) {
    cancelAnimationFrame(state.mapFocusAnim);
    state.mapFocusAnim = null;
  }
}

function focusMapOn(x, z, targetZoom, duration = 420) {
  const safeX = Number(x);
  const safeZ = Number(z);
  if (!Number.isFinite(safeX) || !Number.isFinite(safeZ)) return;
  cancelMapFocus();
  const start = currentMapView();
  const fromZoom = start.zoom;
  const fromX = start.cx;
  const fromZ = start.cz;
  const zoom = clamp(Number(targetZoom) || 2.2, MAP_ZOOM_MIN, MAP_ZOOM_MAX);
  const t0 = performance.now();
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now) => {
    const t = Math.min(1, (now - t0) / duration);
    const e = ease(t);
    state.mapZoom = fromZoom + (zoom - fromZoom) * e;
    state.mapCenterX = fromX + (safeX - fromX) * e;
    state.mapCenterZ = fromZ + (safeZ - fromZ) * e;
    clampMapView();
    updateMapZoomLabel();
    drawFullMap();
    if (t < 1) {
      state.mapFocusAnim = requestAnimationFrame(step);
    } else {
      state.mapFocusAnim = null;
      clampMapView();
      drawFullMap();
    }
  };
  state.mapFocusAnim = requestAnimationFrame(step);
}

function selectMapDestination(item, skipZoom = false) {
  if (!item) return;
  setWaypoint(item.x, item.z, item.name, false);
  if (!skipZoom) focusMapOn(item.x, item.z, Math.max(Number(state.mapZoom) || 1, 2.0));
  const bar = $('map-focus-bar');
  if (bar) {
    bar.classList.remove('hidden', 'swiped-hidden', 'swiped-hidden-left');
  }
  if (mapFocusSwipeCtrl && typeof mapFocusSwipeCtrl.show === 'function') {
    mapFocusSwipeCtrl.show();
  }
  try { localStorage.removeItem('hikland_hud_mapbar_swiped'); } catch (e) { /* noop */ }
  updateMapFocusBar();
  drawFullMap();
}

function updateMapFocusBar() {
  const bar = $('map-focus-bar');
  if (!bar) return;
  const hasWaypoint = !!state.waypoint;
  bar.classList.toggle('hidden', !hasWaypoint);
  if (mapFocusSwipeCtrl) mapFocusSwipeCtrl.sync();
  if (!hasWaypoint) return;
  const nameEl = $('map-focus-name');
  const distEl = $('map-focus-dist');
  const name = state.waypoint.name || 'Destino';
  if (nameEl && nameEl.textContent !== name) nameEl.textContent = name;
  if (distEl) {
    const dist = Math.round(waypointDistance());
    const distLabel = dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m';
    const speedMps = state.mode === 'vehicle' ? 14 : 4.8;
    const mins = Math.max(1, Math.round(dist / speedMps / 60));
    const eta = `${mins} min`;
    const info = state.selectedMapPlace && Math.hypot(state.selectedMapPlace.x - state.waypoint.x, state.selectedMapPlace.z - state.waypoint.z) < 6
      ? state.selectedMapPlace
      : null;
    if (info) {
      distEl.textContent = `${distLabel} · ${eta} · ${info.kind}`;
    } else {
      distEl.textContent = `${distLabel} · ${eta} · ${state.autopilotActive ? 'en ruta' : 'toca Ir'}`;
    }
  }
  const autoBtn = $('map-auto-btn');
  if (autoBtn) {
    const autoLabel = state.autopilotActive ? 'En ruta' : 'Ir';
    autoBtn.disabled = state.autopilotActive;
    if (autoBtn.textContent !== autoLabel) autoBtn.textContent = autoLabel;
  }
  const stopBtn = $('map-stop-btn');
  if (stopBtn) stopBtn.disabled = !state.autopilotActive;
}
function fullMapPointFromEvent(e) {
  const canvas = $('full-map');
  if (!canvas) return null;
  const view = currentMapView();
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const u = (e.clientX - rect.left) / rect.width;
  const v = (e.clientY - rect.top) / rect.height;
  if (u < 0 || v < 0 || u > 1 || v > 1) return null;
  return {
    x: view.minX + u * view.viewW,
    z: view.minZ + v * view.viewH,
    cx: u * canvas.width,
    cy: v * canvas.height,
    bounds: view
  };
}
function minimapPointFromEvent(e) {
  const canvas = $('minimap');
  if (!canvas) return null;
  if (!state.mapStaticCanvas) buildMapStatic();
  const staticCanvas = state.mapStaticCanvas;
  if (!staticCanvas) return null;
  const bounds = state.mapStaticBounds || getMapBounds();
  const range = bounds.sector ? Math.max(60, (bounds.maxX - bounds.minX) * 0.5) : 260;
  const fullW = bounds.maxX - bounds.minX;
  const fullH = bounds.maxZ - bounds.minZ;
  const ppuX = staticCanvas.width / fullW;
  const ppuZ = staticCanvas.height / fullH;
  const srcW = Math.min(staticCanvas.width, range * ppuX);
  const srcH = Math.min(staticCanvas.height, range * ppuZ);
  const srcX = clamp((player.x - bounds.minX) * ppuX - srcW / 2, 0, Math.max(0, staticCanvas.width - srcW));
  const srcY = clamp((player.z - bounds.minZ) * ppuZ - srcH / 2, 0, Math.max(0, staticCanvas.height - srcH));
  const rect = canvas.getBoundingClientRect();
  const mx = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
  const my = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
  return {
    x: bounds.minX + ((srcX + mx * srcW) / staticCanvas.width) * fullW,
    z: bounds.minZ + ((srcY + my * srcH) / staticCanvas.height) * fullH
  };
}
function drawWaypointFlag(ctx, x, y, color, label, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(3,8,14,.9)';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -12 * scale);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -12 * scale);
  ctx.lineTo(14 * scale, -8 * scale);
  ctx.lineTo(0, -4 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.2 * scale;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 3 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  if (label) {
    ctx.font = 'bold ' + Math.round(11 * scale) + 'px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(2,8,16,.8)';
    ctx.fillRect(16 * scale, -16 * scale, tw + 8, 14 * scale);
    ctx.fillStyle = '#d9ffe9';
    ctx.fillText(label, 20 * scale, -9 * scale);
  }
  ctx.restore();
}

function drawMinimap(now) {
  const canvas = $('minimap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  // Solo construir el mapa estático si no existe; evita tirones de ~87ms caminando o manejando.
  if (!state.mapStaticCanvas) buildMapStatic();
  const staticCanvas = state.mapStaticCanvas;
  const bounds = state.mapStaticBounds || getMapBounds();
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#08101e';
  ctx.fillRect(0, 0, w, h);

  const range = bounds.sector ? Math.max(60, (bounds.maxX - bounds.minX) * 0.5) : 260;
  const fullW = bounds.maxX - bounds.minX;
  const fullH = bounds.maxZ - bounds.minZ;
  const ppuX = staticCanvas.width / fullW;
  const ppuZ = staticCanvas.height / fullH;
  const srcW = Math.min(staticCanvas.width, range * ppuX);
  const srcH = Math.min(staticCanvas.height, range * ppuZ);
  let srcX = (player.x - bounds.minX) * ppuX - srcW / 2;
  let srcY = (player.z - bounds.minZ) * ppuZ - srcH / 2;
  srcX = clamp(srcX, 0, Math.max(0, staticCanvas.width - srcW));
  srcY = clamp(srcY, 0, Math.max(0, staticCanvas.height - srcH));
  ctx.drawImage(staticCanvas, srcX, srcY, srcW, srcH, 0, 0, w, h);

  const miniMarks = (terrain && terrain.landmarks && terrain.landmarks.length)
    ? terrain.landmarks
    : (state.mapLandmarks || []);
  for (const lm of miniMarks) {
    const mx = (lm.x - bounds.minX) * ppuX;
    const my = (lm.z - bounds.minZ) * ppuZ;
    if (mx >= srcX && mx <= srcX + srcW && my >= srcY && my <= srcY + srcH) {
      const sx = ((mx - srcX) / srcW) * w;
      const sy = ((my - srcY) / srcH) * h;
      const isShopMark = lm.type === 'shop' || lm.type === 'music';
      if (isShopMark) {
        const s = lm.type === 'music' ? 6 : 7;
        ctx.fillStyle = lm.color;
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - s / 2, sy - s / 2, s, s);
      } else {
        ctx.fillStyle = lm.color;
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  // Waypoint marcado
  if (state.waypoint) {
    const mx = (state.waypoint.x - bounds.minX) * ppuX;
    const my = (state.waypoint.z - bounds.minZ) * ppuZ;
    const inView = mx >= srcX && mx <= srcX + srcW && my >= srcY && my <= srcY + srcH;
    if (inView) {
      const sx = ((mx - srcX) / srcW) * w;
      const sy = ((my - srcY) / srcH) * h;
      ctx.strokeStyle = 'rgba(125,255,174,.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.setLineDash([]);
      drawWaypointFlag(ctx, sx, sy, '#7dffae', null, 0.8);
    } else {
      const dx = state.waypoint.x - player.x;
      const dz = state.waypoint.z - player.z;
      const ang = Math.atan2(dx, dz);
      const ax = w / 2 + Math.sin(ang) * (w / 2 - 14);
      const ay = h / 2 + Math.cos(ang) * (h / 2 - 14);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(-ang);
      ctx.fillStyle = '#7dffae';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 5);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#04121e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Policia / patrullas / avioneta en el minimapa
  for (const cop of state.police) {
    if (!cop.alive) continue;
    const mx = (cop.x - bounds.minX) * ppuX;
    const my = (cop.z - bounds.minZ) * ppuZ;
    if (mx >= srcX && mx <= srcX + srcW && my >= srcY && my <= srcY + srcH) {
      const sx = ((mx - srcX) / srcW) * w;
      const sy = ((my - srcY) / srcH) * h;
      ctx.fillStyle = '#4a90ff';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0a1a33';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  for (const pat of state.patrols) {
    const mx = (pat.car.x - bounds.minX) * ppuX;
    const my = (pat.car.z - bounds.minZ) * ppuZ;
    if (mx >= srcX && mx <= srcX + srcW && my >= srcY && my <= srcY + srcH) {
      const sx = ((mx - srcX) / srcW) * w;
      const sy = ((my - srcY) / srcH) * h;
      ctx.fillStyle = '#ff4a4a';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.policePlane) {
    const mx = (state.policePlane.car.x - bounds.minX) * ppuX;
    const my = (state.policePlane.car.z - bounds.minZ) * ppuZ;
    if (mx >= srcX && mx <= srcX + srcW && my >= srcY && my <= srcY + srcH) {
      const sx = ((mx - srcX) / srcW) * w;
      const sy = ((my - srcY) / srcH) * h;
      ctx.fillStyle = Math.sin(now * 0.012) > 0 ? '#ffffff' : '#ffb14a';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Zona difusa en el minimapa cuando Miztli se pierde de noche en el Valle de la Muerte (NO punto exacto!)
  if (soulSystem && soulSystem.state && soulSystem.state.miztliLostInValley && soulSystem.state.miztliValleyPos) {
    const mp = soulSystem.state.miztliValleyPos;
    // Desfase sutil del centro de zona para invitar a barrer con la linterna (L) y seguir los maullidos
    const zx = mp.x + 12;
    const zz = mp.z - 10;
    const mx = (zx - bounds.minX) * ppuX;
    const my = (zz - bounds.minZ) * ppuZ;
    const sx = ((mx - srcX) / srcW) * w;
    const sy = ((my - srcY) / srcH) * h;
    const radPx = Math.max(16, (48 / range) * w);
    const pulse = 0.55 + Math.sin(now * 0.004) * 0.25;
    ctx.save();
    ctx.fillStyle = `rgba(176, 118, 255, ${(0.18 * pulse).toFixed(3)})`;
    ctx.strokeStyle = `rgba(216, 180, 254, ${(0.65 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(sx, sy, radPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawPlayerArrow(ctx, w / 2, h / 2, cam.yaw, 0.8);
  ctx.restore();
  ctx.strokeStyle = 'rgba(102,217,255,.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFullMap() {
  const canvas = $('full-map');
  if (!canvas) return;
  const stage = canvas.parentElement;
  const w = Math.max(320, Math.round((stage && stage.clientWidth) || window.innerWidth || 900));
  const h = Math.max(320, Math.round((stage && stage.clientHeight) || window.innerHeight || 700));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  const layer = state.mapLayer || 'streets';
  const isLight = layer === 'streets' || layer === 'relief';
  if (!state.mapStaticCanvas) buildMapStatic();
  const view = clampMapView();
  const staticCanvas = state.mapStaticCanvas;
  const bounds = view.bounds;
  ctx.fillStyle = isLight ? '#aadaff' : '#0f3554';
  ctx.fillRect(0, 0, w, h);
  const srcX = ((view.minX - bounds.minX) / view.fullW) * staticCanvas.width;
  const srcY = ((view.minZ - bounds.minZ) / view.fullH) * staticCanvas.height;
  const srcW = Math.max(1, (view.viewW / view.fullW) * staticCanvas.width);
  const srcH = Math.max(1, (view.viewH / view.fullH) * staticCanvas.height);
  ctx.drawImage(staticCanvas, srcX, srcY, srcW, srcH, 0, 0, w, h);
  const toCanvas = (x, z) => [
    ((x - view.minX) / view.viewW) * w,
    ((z - view.minZ) / view.viewH) * h
  ];
  const zoom = Number(view.zoom) || 1;
  const markerScale = clamp(0.95 + Math.min(0.25, (zoom - 1) * 0.05), 0.95, 1.2);

  // Control anti-solapamiento y deduplicación de etiquetas (estilo Google Maps)
  const placedLabels = [];
  const canPlaceLabel = (x, y, lw, lh, pad = 10) => {
    for (let k = 0; k < placedLabels.length; k++) {
      const b = placedLabels[k];
      if (x < b.x + b.w + pad && x + lw + pad > b.x && y < b.y + b.h + pad && y + lh + pad > b.y) return false;
    }
    placedLabels.push({ x, y, w: lw, h: lh });
    return true;
  };

  // Calles reales en estilo Google Maps: texto plano sutil con halo blanco + deduplicación
  state._mapStreetSigns = [];
  {
    const hasRealRoads = !!(terrain && Array.isArray(terrain.roads) && terrain.roads.length > 0);
    if (hasRealRoads && layer !== 'satellite') {
      // Trazo blanco con contorno gris fino estilo Google Maps
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const roadW = clamp(zoom * 3.8, 3.2, 14);
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? '#dadce0' : '#ffffff';
        ctx.lineWidth = pass === 0 ? roadW + 2.2 : roadW;
        for (let ri = 0; ri < terrain.roads.length; ri++) {
          const pts = terrain.roads[ri] && terrain.roads[ri].points;
          if (!pts || pts.length < 2) continue;
          ctx.beginPath();
          for (let pi = 0; pi < pts.length; pi++) {
            const [pxC, pyC] = toCanvas(pts[pi][0], pts[pi][1]);
            if (pi === 0) ctx.moveTo(pxC, pyC);
            else ctx.lineTo(pxC, pyC);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    const signFont = zoom >= 2.2 ? 13 : 12;
    ctx.save();
    ctx.font = `600 ${signFont}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const seenStreetNames = new Map();
    const minSameDist = 340;
    const drawPlainStreetLabel = (label, sx, sy, angle, worldX, worldZ) => {
      const prev = seenStreetNames.get(label);
      if (prev && Math.hypot(sx - prev.x, sy - prev.y) < minSameDist) return false;
      const tw = ctx.measureText(label).width;
      const isVert = Math.abs(Math.sin(angle)) > 0.65;
      const bw = isVert ? signFont + 8 : tw + 12;
      const bh = isVert ? tw + 12 : signFont + 8;
      if (!canPlaceLabel(sx - bw / 2, sy - bh / 2, bw, bh, 12)) return false;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle);
      ctx.lineWidth = 4;
      ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.94)' : 'rgba(15,23,42,0.88)';
      ctx.strokeText(label, 0, 0);
      ctx.fillStyle = isLight ? '#5f6368' : '#e2e8f0';
      ctx.fillText(label, 0, 0);
      ctx.restore();
      seenStreetNames.set(label, { x: sx, y: sy });
      state._mapStreetSigns.push({ label, x: worldX, z: worldZ, cx: sx, cy: sy, hw: bw / 2, hh: bh / 2 });
      return true;
    };

    if (hasRealRoads) {
      let ewIdx = 0, nsIdx = 0, drawn = 0;
      const maxSigns = zoom >= 2.2 ? 14 : (zoom >= 1.5 ? 9 : 6);
      for (let ri = 0; ri < terrain.roads.length && drawn < maxSigns; ri++) {
        const pts = terrain.roads[ri] && terrain.roads[ri].points;
        if (!pts || pts.length < 2) continue;
        let bestIdx = -1, bestDist = Infinity, bestSx = 0, bestSy = 0;
        for (let pi = 0; pi < pts.length; pi++) {
          const [pxC, pyC] = toCanvas(pts[pi][0], pts[pi][1]);
          if (pxC < 70 || pxC > w - 70 || pyC < 80 || pyC > h - 135) continue;
          const d = Math.hypot(pxC - w * 0.5, pyC - h * 0.5);
          if (d < bestDist) { bestDist = d; bestIdx = pi; bestSx = pxC; bestSy = pyC; }
        }
        if (bestIdx < 0) continue;
        const prev = pts[Math.max(0, bestIdx - 1)];
        const next = pts[Math.min(pts.length - 1, bestIdx + 1)];
        const dx = next[0] - prev[0], dz = next[1] - prev[1];
        const isEW = Math.abs(dx) >= Math.abs(dz);
        const rawIdx = isEW ? ewIdx++ : nsIdx++;
        // Jerarquía: en zoom medio solo avenidas principales (pares); locales en zoom cercano (>= 1.8)
        if (zoom < 1.8 && rawIdx % 2 === 1) continue;
        const label = isEW ? getStreetName('ew', rawIdx) : getStreetName('ns', rawIdx);
        let ang = Math.atan2(dz, dx);
        if (ang > Math.PI / 2) ang -= Math.PI;
        if (ang < -Math.PI / 2) ang += Math.PI;
        if (Math.abs(ang) < 0.28) ang = 0;
        if (drawPlainStreetLabel(label, bestSx, bestSy, ang, pts[bestIdx][0], pts[bestIdx][1])) drawn++;
      }
    }
    ctx.restore();
  }

  if (terrain && terrain.isRegionWorld && Array.isArray(terrain.regions)) {
    ctx.save();
    ctx.font = `700 ${Math.round(16 * markerScale)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const reg of terrain.regions) {
      const [rx, ry] = toCanvas(reg.center.x, reg.center.z);
      if (rx < -80 || ry < -80 || rx > w + 80 || ry > h + 80) continue;
      const labelY = ry - 22;
      ctx.lineWidth = 4;
      ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.95)' : 'rgba(6,12,20,0.92)';
      ctx.strokeText(reg.name, rx, labelY);
      ctx.fillStyle = isLight ? '#3c4043' : '#f8fafc';
      ctx.fillText(reg.name, rx, labelY);
    }
    ctx.restore();
  }

  // Pines circulares compactos estilo Google Maps con sombra sutil
  const fullMarks = currentMapMarks();
  const markerFont = Math.round(12.5 * markerScale);
  ctx.font = `600 ${markerFont}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const lm of fullMarks) {
    const [cx, cy] = toCanvas(lm.x, lm.z);
    if (cx < -30 || cy < -30 || cx > w + 30 || cy > h + 30) continue;
    const isMusic = lm.type === 'music';
    const isShop = lm.type === 'shop';
    const isSelected = !!state.waypoint && Math.hypot(lm.x - state.waypoint.x, lm.z - state.waypoint.z) < 3;
    const isMajor = isSelected || lm.main || lm.wonder;

    if (zoom < 1.25 && !isMajor) continue;
    if (zoom < 1.65 && !isMajor && !isShop && !isMusic) continue;

    const radius = isSelected ? 12 : (isMajor ? 10 : (isShop || isMusic ? 9 : 7));
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = isSelected ? '#ea4335' : (lm.color || '#1a73e8');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (isShop || isMusic) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 9.5px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isMusic ? '♪' : (SHOP_GLYPHS[lm.shopType] || '•'), cx, cy + 0.5);
      ctx.restore();
      ctx.font = `600 ${markerFont}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
    }

    const wantLabel = isSelected || isMajor || (zoom >= 1.5 && (isShop || isMusic)) || zoom >= 2.0;
    if (wantLabel) {
      const label = lm.name;
      const tw = ctx.measureText(label).width;
      const lx = cx + radius + 5;
      const ly = cy - markerFont * 0.5;
      if (isSelected || canPlaceLabel(lx, ly, tw + 6, markerFont + 4, 8)) {
        ctx.save();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(6,10,18,0.92)';
        ctx.strokeText(label, lx, cy);
        ctx.fillStyle = isSelected ? '#c5221f' : (isLight ? '#202124' : '#f8fafc');
        ctx.fillText(label, lx, cy);
        ctx.restore();
      }
    }
  }

  // Ruta azul estilo Google Maps desde tu posición actual hasta el destino
  const [px, py] = toCanvas(player.x, player.z);
  if (state.waypoint) {
    const [wx, wy] = toCanvas(state.waypoint.x, state.waypoint.z);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(wx, wy);
    ctx.stroke();

    ctx.strokeStyle = '#1a73e8';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.restore();

    // Pin rojo Google Maps en destino
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#ea4335';
    ctx.beginPath();
    ctx.arc(wx, wy - 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wx - 7, wy - 4);
    ctx.lineTo(wx + 7, wy - 4);
    ctx.lineTo(wx, wy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(wx, wy - 10, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Punto azul de ubicación del jugador estilo Google Maps
  ctx.save();
  ctx.fillStyle = 'rgba(26,115,232,0.18)';
  ctx.beginPath();
  ctx.arc(px, py, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a73e8';
  ctx.beginPath();
  ctx.arc(px, py, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  updateMapZoomLabel();
}

function updateMapSystem(now) {
  if (!state.started) return;
  // Nunca reconstruir el mapa estático gigante en medio de la conducción (evita freezes de 85–126ms)
  if ((!state.mapStaticCanvas || (state.mapOpen && now > state.mapNextRefresh)) && !state.driving) {
    buildMapStatic();
  } else if (!state.mapStaticCanvas) {
    state.mapNextRefresh = now + 5000;
  }
  if (now - state.mapLastDraw > 200) {
    state.mapLastDraw = now;
    drawMinimap(now);
  }
  if (state.mapOpen && now - state.mapLastFull > 250) {
    state.mapLastFull = now;
    drawFullMap();
    updateMapCardDistances();
    updateMapFocusBar();
  }
  if (now - state.mapLastDist > 500) {
    state.mapLastDist = now;
    updateWaypointChip();
  }
}

function resetMapState() {
  state.mapOpen = false;
  state.autopilotActive = false;
  state.autopilotStuck = 0;
  state.mapStaticCanvas = null;
  state.mapStaticBounds = null;
  state.mapNextRefresh = 0;
  state.mapLastDraw = 0;
  state.mapLastFull = 0;
  state.mapLastDist = 0;
  cancelMapFocus();
  state.mapZoom = 1;
  state.mapCenterX = null;
  state.mapCenterZ = null;
  state.mapDragging = false;
  state.mapDragMoved = false;
  state.mapTab = 'shops';
  state.wanted = 0;
  state.wantedDecay = 0;
  state.lastCrimeAt = -100000;
  clearPolice();
  const overlay = $('map-overlay');
  if (overlay) overlay.classList.add('hidden');
}

function toggleMap(force) {
  const open = typeof force === 'boolean' ? force : !state.mapOpen;
  if (open === state.mapOpen) return;
  state.mapOpen = open;
  $('map-overlay').classList.toggle('hidden', !open);
  if (open) {
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']) keys[code] = false;
    document.exitPointerLock();
    buildMapStatic();
    resetMapView();
    renderMapDestinations();
    drawFullMap();
    updateMapFocusBar();
    if (uiNav) uiNav.open($('map-overlay'), { onBack: () => toggleMap(false), hint: '<b>B</b> CERRAR MAPA' });
  } else if (state.started && !state.dialogueState && !state.journalOpen && !state.chatOpen) {
    cancelMapFocus();
    if (mapFocusSwipeCtrl) mapFocusSwipeCtrl.sync();
    if (uiNav) uiNav.close($('map-overlay'));
    requestLock();
  }
}

function updateSeasonUI() {
  const info = hudEl('season-info');
  if (!info) return;
  const iconEl = hudEl('season-icon');
  if (iconEl && iconEl.dataset.season !== state.season) {
    iconEl.dataset.season = state.season;
    iconEl.innerHTML = SEASON_ICONS[state.season] || SEASON_ICONS.spring;
  }
  const label = state.seasonName || 'Primavera';
  if (info.title !== label) info.title = label;
  info.classList.toggle('winter', state.season === 'winter');
  info.classList.toggle('autumn', state.season === 'autumn');
  info.classList.toggle('summer', state.season === 'summer');
}

function audioSurfaceKey() {
  if (!player.onGround && !state.swimming) return null;
  if (state.swimming || state.playerMotion === 'swim') return 'foot_water';
  const moving = state.playerMotionSpeed > 0.25
    && ['walk', 'run', 'swim', 'crouch'].includes(state.playerMotion);
  if (!moving) return null;
  const ladder = world && world.getClimbZoneAt
    ? world.getClimbZoneAt(player.x, player.z, player.y)
    : null;
  if (ladder) return 'foot_stairs';
  let biome = '';
  if (terrain && terrain.isRegionWorld && terrain.regionAt) biome = (terrain.regionAt(player.x, player.z) || {}).biome || '';
  if (!biome && terrain && terrain.zoneAt) biome = terrain.zoneAt(player.x, player.z) || '';
  if (biome === 'cold_plateau' || state.season === 'winter') return 'foot_snow';
  if (biome === 'desert' || biome === 'wasteland') return 'foot_gravel';
  if (state.sprinting || state.playerMotion === 'run') return 'foot_run';
  return 'foot_walk';
}

function updateAudioSfx(dt) {
  if (!audio || !audio.started) return;
  if (state.mode === 'talk' || state.mode === 'menu' || state.journalOpen || state.chatOpen
    || state.mapOpen || state.controlsOpen || state.inventoryOpen || state.codexOpen
    || $('pause').classList.contains('show')) {
    audio.setExclusiveLoop('foot', null);
    audio.setExclusiveLoop('engine', null);
    state.sfxBraking = false;
    return;
  }

  const footKey = state.mode === 'foot' ? audioSurfaceKey() : null;
  if (footKey) {
    const fast = footKey === 'foot_run';
    audio.setExclusiveLoop('foot', footKey, {
      volume: fast ? 0.85 : 0.7,
      rate: Math.min(1.35, 0.84 + Math.max(0, state.playerMotionSpeed) / 28)
    });
  } else {
    audio.setExclusiveLoop('foot', null);
  }

  const car = state.mode === 'drive' ? vehicles.active : null;
  if (!car || car.destroyed) {
    audio.setExclusiveLoop('engine', null);
    state.sfxBraking = false;
    return;
  }
  const style = (car.params && car.params.bodyStyle) || (car.preset && car.preset.bodyStyle) || 'sedan';
  const speed = Math.abs(car.speed || 0);
  const maxSpeed = Math.max(1, Number(car.preset && car.preset.maxSpeed) || 34);
  const ratio = clamp(speed / maxSpeed, 0, 1);
  const throttle = Number(state.audioThrottle) || 0;
  const braking = !!state.audioBrake || (throttle < -0.05 && speed > 0.5);
  const onRoad = !!(terrain && terrain.roadMask && terrain.roadMask(car.x, car.z) > 0.08);
  let biome = '';
  if (terrain && terrain.isRegionWorld && terrain.regionAt) biome = (terrain.regionAt(car.x, car.z) || {}).biome || '';
  const offroad = !onRoad || biome === 'desert' || biome === 'wasteland';
  let key = null;
  if (car.flight) key = 'plane_accel';
  else if (car.water || style === 'jetski') key = 'jetski_accel';
  else if (style === 'moto') key = 'moto_accel';
  else if (throttle > 0.05 || speed > 0.9) {
    key = offroad ? 'car_accel_offroad' : 'car_accel';
  } else {
    key = 'car_idle';
  }
  audio.setExclusiveLoop('engine', key, {
    volume: 0.82 + ratio * 0.55 + (throttle > 0.05 ? 0.15 : 0),
    rate: 0.78 + ratio * 0.42 + (throttle > 0.05 ? 0.08 : 0)
  });
  if (braking && !state.sfxBraking) audio.play('brake', { volume: 0.9 });
  state.sfxBraking = braking;
}

function isDeathValley(x, z) {
  if (!terrain || typeof terrain.regionAt !== 'function') return false;
  let fx = x;
  let fz = z;
  if (!Number.isFinite(fx) || !Number.isFinite(fz)) {
    if (state.mode === 'drive' && vehicles && vehicles.active) {
      fx = vehicles.active.x;
      fz = vehicles.active.z;
    } else {
      fx = player.x;
      fz = player.z;
    }
  }
  const region = terrain.regionAt(fx, fz);
  return !!(region && (region.id === 'muerte' || region.biome === 'wasteland'));
}

function createNahualGhostModel(index) {
  const form = NAHUAL_FORMS[index % NAHUAL_FORMS.length];
  const info = NAHUAL_INFO[form] || { name: form };
  const api = createNahualForm(form, { seed: index + 1 });
  const group = api.group;
  group.scale.setScalar(1.12);
  group.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = false;
    node.receiveShadow = false;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.transparent = true;
      mat.opacity = 0.58;
      mat.depthWrite = false;
      mat.emissiveIntensity = Math.max(1.5, Number(mat.emissiveIntensity) || 0);
      mat.needsUpdate = true;
    }
  });
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 1.08, 28),
    new THREE.MeshBasicMaterial({
      color: 0x66e6ff,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.04;
  group.add(aura);
  return {
    group,
    api,
    form,
    name: 'Nahual ' + info.name,
    breed: 'Nahual ' + info.name,
    species: 'Espíritu'
  };
}

function currentBiomeKey(focus) {
  if (!terrain) return '';
  const x = focus ? focus.x : player.x;
  const z = focus ? focus.z : player.z;
  if (terrain.isRegionWorld && terrain.regionAt) {
    const reg = terrain.regionAt(x, z);
    return reg ? reg.biome : '';
  }
  return terrain.zoneAt ? terrain.zoneAt(x, z) : '';
}

function currentZoneKey(focus) {
  if (!terrain) return '';
  if (terrain.isRegionWorld) return '';
  const x = focus ? focus.x : player.x;
  const z = focus ? focus.z : player.z;
  return terrain.zoneAt ? terrain.zoneAt(x, z) : '';
}

function updateAmbientSystems(dt) {
  if (!world || !terrain) return;
  let focus = { x: player.x, y: player.y + 1, z: player.z };
  if (state.mode === 'drive' && vehicles && vehicles.active) {
    focus = { x: vehicles.active.x, y: vehicles.active.group.position.y + 1, z: vehicles.active.z };
  }
  const biome = currentBiomeKey(focus);
  const zone = currentZoneKey(focus);
  if (seasonClock) {
    let key, info;
    if (state.seasonOverride) {
      key = state.seasonOverride;
      info = SEASONS.find((s) => s.key === key) || seasonClock.current;
    } else if (state.cyprex) {
      key = seasonFromDayTime(state.dayTime).key;
      info = SEASONS.find((s) => s.key === key) || seasonClock.current;
    } else {
      const r = seasonClock.update(state.dayIndex);
      key = r.season.key;
      info = r.season;
    }
    state.season = info.key;
    state.seasonName = info.name;
    if (world.setSeason) world.setSeason(info.key);
  }
  if (weatherSystem) {
    const w = weatherSystem.update(dt, focus, state.season, biome, state.dayIndex, state.dayTime);
    lastWeatherState = w || { rain: 0, snow: 0, leaves: 0, overcast: 0 };
    const purified = !!(exoskeleton && exoskeleton.bioDomeActive);
    state.overcast = purified ? (w.overcast || 0) * 0.15 : (w.overcast || 0);
    const dim = 1 - Math.min(0.55, state.overcast * 0.45);
    if (sun) sun.intensity *= dim;
    if (hemi) hemi.intensity *= dim;
  }
  if (world.tickSeason) world.tickSeason(dt);
  const darkness = 1 - clamp(state.dayFactor || 0, 0, 1);
  if (darkness > 0.3 && hemi) {
    const fill = 0.16 + darkness * 0.18;
    if (hemi.intensity < fill) hemi.intensity = fill;
    hemi.color.setRGB(0.46 + darkness * 0.08, 0.56 + darkness * 0.08, 0.78 + darkness * 0.06);
  }
  if (world.setNightFactor) world.setNightFactor(darkness, focus);
  if (torchSystem) torchSystem.update(dt, focus, darkness);
  if (flashlight) flashlight.update(dt, focus, getAimDirection(), darkness);
  if (audio) {
    audio.setBiome(zone, biome);
    audio.setWanted(state.wanted > 0);
  }
  if (recorder) {
    recorder.update();
    if (state.recording) updateRecIndicator();
  }
  updateSeasonUI();
}

function ensureRecIndicator() {
  if (recIndicator) return recIndicator;
  recIndicator = document.createElement('div');
  recIndicator.id = 'rec-indicator';
  recIndicator.innerHTML = '<i></i><span>GRABANDO</span><b>0.0s</b>';
  document.body.appendChild(recIndicator);
  return recIndicator;
}

function onRecordStart(seconds) {
  state.recording = true;
  state.recordTime = 0;
  state.recordSeconds = seconds;
  const el = ensureRecIndicator();
  el.classList.add('show');
  updateRecIndicator();
  showClueToast('Grabando', 'Capturando la música del momento (' + seconds + ' s)…');
}

function onRecordProgress(t) {
  state.recordTime = t;
}

function updateRecIndicator() {
  if (!recIndicator) return;
  const b = recIndicator.querySelector('b');
  if (b) b.textContent = state.recordTime.toFixed(1) + 's / ' + state.recordSeconds + 's';
}

async function onRecordFinish(blob, mime) {
  state.recording = false;
  if (recIndicator) recIndicator.classList.remove('show');
  if (!blob || !blob.size) {
    showClueToast('Grabadora', 'La grabación salió vacía.');
    return;
  }
  const item = {
    id: newMediaId('audio'),
    type: 'audio',
    createdAt: Date.now(),
    title: 'Cinta · ' + (state.timeLabel || '') + ' ' + (state.seasonName || ''),
    place: computeZoneLabel(),
    timeLabel: state.timeLabel,
    season: state.seasonName,
    seed: state.seedText,
    duration: state.recordSeconds,
    mime,
    blob
  };
  await mediaStore.put('audio', item);
  showClueToast('Cinta guardada', 'B abre la galería · puedes compartirla o reproducirla.');
}

function startRecording() {
  if (!recorder) return;
  if (state.recording) return;
  if (!audio || !audio.ensureStarted()) {
    showClueToast('Grabadora', 'No se pudo iniciar el audio del juego.');
    return;
  }
  recorder.start();
}

function stopRecording() {
  if (recorder && state.recording) recorder.stop();
}

function buyTorch() {
  if (!torchSystem) return;
  const price = Math.max(0, Math.round(Number(getEconomy().torchPrice) || 30));
  if (spendDraccoins(player, price)) {
    torchSystem.add(1);
    showClueToast('Antorcha comprada', 'N para colocarla de noche.');
    renderSingleInventory();
  } else {
    showClueToast('Sin Draccoins', 'Necesitas ' + price + ' Draccoins para una antorcha.');
  }
}

function useTorch() {
  if (!torchSystem || state.mode !== 'foot') return;
  const near = torchSystem.nearestTo(player.x, player.z, player.y, 2.6);
  if (near) {
    torchSystem.remove(near);
    showClueToast('Antorcha recogida', 'Vuelve a tenerla en la mochila.');
    return;
  }
  if (!torchSystem.canPlace()) {
    showClueToast('Sin antorchas', 'Compra antorchas en el inventario (I).');
    return;
  }
  const x = player.x + Math.sin(cam.yaw) * 2.1;
  const z = player.z + Math.cos(cam.yaw) * 2.1;
  torchSystem.placeAt(x, z);
  showClueToast('Antorcha colocada', 'Iluminará la noche. N cerca para recogerla.');
}

function toggleFlashlight() {
  if (!flashlight || state.mode !== 'foot') return;
  const res = flashlight.toggle();
  if (res.ok && res.enabled) {
    completeTutorialStep('flashlight');
    if (poeticJourney) poeticJourney.markFlashlight();
  }
  if (!res.ok) {
    showClueToast('Linterna sin carga', 'Recoge pilas por el mapa o compra en el inventario (I).');
  } else if (res.enabled) {
    showClueToast('Linterna encendida', 'Carga ' + flashlight.percent + '% · pilas de repuesto ' + flashlight.batteries);
  } else {
    showClueToast('Linterna apagada', 'Carga ' + flashlight.percent + '%');
  }
  updateHUD();
  if (state.inventoryOpen) renderSingleInventory();
}

function buyBattery() {
  if (!flashlight) return;
  const price = Math.max(0, Math.round(Number(getEconomy().batteryPrice) || 25));
  if (spendDraccoins(player, price)) {
    flashlight.addBattery(1);
    showClueToast('Pila comprada', 'Pilas de repuesto: ' + flashlight.batteries);
    renderSingleInventory();
    updateHUD();
  } else {
    showClueToast('Sin Draccoins', 'Necesitas ' + price + ' Draccoins para una pila.');
  }
}

function ensurePhotoOverlay() {
  if (photoOverlay) return photoOverlay;
  photoOverlay = document.createElement('div');
  photoOverlay.id = 'photo-overlay';
  photoOverlay.innerHTML = `
    <div class="ph-cross"></div>
    <div class="ph-top-left">
      <button type="button" class="ph-ctrl-btn" id="ph-zoom-out" aria-label="Alejar zoom">−</button>
      <span class="ph-fov-pill" id="ph-fov">62°</span>
      <button type="button" class="ph-ctrl-btn" id="ph-zoom-in" aria-label="Acercar zoom">+</button>
      <button type="button" class="ph-ctrl-btn" id="ph-filter-btn" aria-label="Cambiar filtro">Filtro</button>
    </div>
    <button type="button" class="ph-exit-btn" id="ph-exit-btn" aria-label="Salir del modo fotografía">✕ Salir</button>
    <div class="ph-shutter-wrap">
      <button type="button" class="ph-shutter-btn" id="ph-shutter-btn" aria-label="Tomar foto" title="Tomar foto">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></svg>
      </button>
      <div class="ph-bar"><span>MODO FOTO</span><em>WASD/Joystick mover · P/Esc salir · clic/Espacio capturar</em></div>
    </div>
    <div class="ph-flash"></div>
  `;
  const stopTap = (el, fn) => {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
  };
  stopTap(photoOverlay.querySelector('#ph-exit-btn'), () => togglePhotoMode(false));
  stopTap(photoOverlay.querySelector('#ph-shutter-btn'), () => capturePhoto());
  stopTap(photoOverlay.querySelector('#ph-zoom-in'), () => adjustPhotoFov(-8));
  stopTap(photoOverlay.querySelector('#ph-zoom-out'), () => adjustPhotoFov(8));
  stopTap(photoOverlay.querySelector('#ph-filter-btn'), () => cyclePhotoFilter());
  document.body.appendChild(photoOverlay);
  return photoOverlay;
}

function togglePhotoMode(force) {
  const on = typeof force === 'boolean' ? force : !state.photoMode;
  if (on === state.photoMode) return;
  if (on && state.mode !== 'foot') { showClueToast('Modo foto', 'Bájate del vehículo para fotografiar.'); return; }
  state.photoMode = on;
  document.body.classList.toggle('photo-mode', on);
  const overlay = ensurePhotoOverlay();
  overlay.classList.toggle('show', on);
  if (on) {
    state.photoFov = clamp(camera ? camera.fov : 62, 15, 90);
    state.photoFilter = 'none';
    applyPhotoFilter();
    updatePhotoFovLabel();
    applyPlayerVisibility();
    showClueToast('Modo foto', 'Mira al cielo o a las flores y captura.');
  } else {
    state.photoFov = 62;
    state.photoFilter = 'none';
    if (renderer) renderer.domElement.style.filter = '';
    applyPlayerVisibility();
    const flash = overlay.querySelector('.ph-flash');
    if (flash) {
      if (flash._flashTimer) clearTimeout(flash._flashTimer);
      flash._flashTimer = null;
      flash.classList.remove('on');
    }
  }
}

function updatePhotoFovLabel() {
  const el = document.getElementById('ph-fov');
  if (el) el.textContent = Math.round(state.photoFov) + '°';
}

function adjustPhotoFov(delta) {
  const maxFov = shopSystem && shopSystem.isOwned('lente_gran_angular') ? 118 : 90;
  const minFov = shopSystem && shopSystem.isOwned('lente_tele') ? 8 : 15;
  state.photoFov = clamp(state.photoFov + delta, minFov, maxFov);
  updatePhotoFovLabel();
}

function photoFilterCss(filter) {
  if (filter === 'ir') return 'grayscale(1) contrast(1.4) brightness(1.05)';
  if (filter === 'night') return 'grayscale(0.35) sepia(0.55) hue-rotate(65deg) brightness(1.5) contrast(1.25)';
  return 'none';
}

function ownedPhotoFilters() {
  const list = ['none'];
  if (shopSystem && shopSystem.isOwned('filtro_ir')) list.push('ir');
  if (shopSystem && shopSystem.isOwned('filtro_nocturno')) list.push('night');
  return list;
}

function applyPhotoFilter() {
  if (!renderer) return;
  const css = state.photoMode ? photoFilterCss(state.photoFilter) : 'none';
  renderer.domElement.style.filter = css === 'none' ? '' : css;
}

function cyclePhotoFilter() {
  const list = ownedPhotoFilters();
  if (list.length <= 1) {
    showClueToast('Sin filtros', 'Compra filtros en la óptica.');
    return;
  }
  const idx = list.indexOf(state.photoFilter);
  state.photoFilter = list[(idx + 1) % list.length];
  applyPhotoFilter();
  const label = state.photoFilter === 'none' ? 'Sin filtro' : (state.photoFilter === 'ir' ? 'Infrarrojo' : 'Nocturno');
  showClueToast('Filtro de cámara', label);
}

function toggleCape() {
  if (!shopSystem || !shopSystem.isOwned('capa_refraccion')) {
    showClueToast('Capa de refracción', 'Cómprala en la Casa de Ilusionismo.');
    return;
  }
  if (itemEffects && itemEffects.has('capa_refraccion')) {
    showClueToast('Capa de refracción', 'Ya está activa.');
    return;
  }
  const now = performance.now();
  if (state.capeCooldownUntil && now < state.capeCooldownUntil) {
    showClueToast('Capa de refracción', 'Recargando: ' + Math.ceil((state.capeCooldownUntil - now) / 1000) + ' s.');
    return;
  }
  itemEffects.apply({ id: 'capa_refraccion', label: 'Capa de refracción', seconds: 12, mods: { stealth: true } });
  state.capeCooldownUntil = now + 90000;
  showClueToast('Capa de refracción', 'Indetectable 12 s. La luz te rodea.');
}

function toggleSkate() {
  if (state.mode !== 'foot') {
    showClueToast('Patín', 'Bájate del vehículo para usarlo.');
    return;
  }
  if (!shopSystem || !shopSystem.isOwned('patin_electrico')) {
    showClueToast('Patín', 'Cómpralo en Tecno-Cronología.');
    return;
  }
  if (!state.skateActive && state.skateBattery <= 0.02) {
    showClueToast('Patín', 'Batería agotada. Espera a que recargue.');
    return;
  }
  state.skateActive = !state.skateActive;
  showClueToast('Patín', state.skateActive
    ? 'Patín activo. Batería al ' + Math.round(state.skateBattery * 100) + '%.'
    : 'Patín guardado.');
}

function ensureTelescopeOverlay() {
  let overlay = document.getElementById('telescope-overlay');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'telescope-overlay';
  overlay.innerHTML = '<div class="tele-mask"></div><div class="tele-zoom" id="tele-zoom">14°</div><div class="tele-info"><b id="tele-name">Telescopio</b><p id="tele-fact">Apunta a una constelación y ajusta el zoom.</p></div>';
  document.body.appendChild(overlay);
  return overlay;
}

function onTelescopeKey(e) {
  if (e.code === 'Escape' || e.code === 'KeyB') {
    e.preventDefault();
    e.stopPropagation();
    exitTelescope();
  }
}

function enterTelescope() {
  if (state.telescopeMode) return;
  if (resilienceLoop && !resilienceLoop.checkObservatoryAccess(player)) return;
  if (state.photoMode) togglePhotoMode(false);
  state.telescopeMode = true;
  state.telescopeFov = state.telescopeFov || (shopSystem && shopSystem.isOwned('cristal_observatorio') ? 9 : 14);
  document.body.classList.add('telescope-mode');
  const overlay = ensureTelescopeOverlay();
  overlay.classList.add('show');
  applyPlayerVisibility();
  if (observatory) observatory.setTelescopeMode(true);
  window.addEventListener('keydown', onTelescopeKey, true);
  showClueToast('Telescopio', 'Apunta al cielo y mantén la mira para descubrir constelaciones. Rueda o LB/RB para zoom. Esc o B para salir.');
  if (isAdventureMode() && observatory && observatory.discoveredCount() > 0) {
    adventureFlag('av7_star_discover', 'Miztli: El cielo ya te reconoce. Una constelación es tuya.');
  }
}

function exitTelescope() {
  if (!state.telescopeMode) return;
  state.telescopeMode = false;
  document.body.classList.remove('telescope-mode');
  const overlay = document.getElementById('telescope-overlay');
  if (overlay) overlay.classList.remove('show');
  if (observatory) observatory.setTelescopeMode(false);
  applyPlayerVisibility();
  window.removeEventListener('keydown', onTelescopeKey, true);
  showClueToast('Telescopio', 'Saliste del observatorio.');
}

function updateTelescopeUI() {
  if (!state.telescopeMode) return;
  const zoomEl = document.getElementById('tele-zoom');
  if (zoomEl) zoomEl.textContent = Math.round(state.telescopeFov || 14) + '°';
  const nameEl = document.getElementById('tele-name');
  const factEl = document.getElementById('tele-fact');
  const focused = observatory ? observatory.getFocused() : null;
  if (nameEl) {
    const discovered = !!(focused && observatory && observatory.focusedDiscovered);
    nameEl.textContent = focused ? focused.name + (discovered ? ' — descubierta' : '') : 'Telescopio';
  }
  if (factEl) {
    if (!focused) {
      factEl.textContent = 'Apunta a una constelación y ajusta el zoom con la rueda.';
    } else if (observatory && observatory.focusedDiscovered) {
      factEl.textContent = focused.fact;
    } else {
      const pct = Math.round((observatory ? observatory.discoveryProgress : 0) * 100);
      factEl.textContent = 'Descubriendo… ' + pct + '% (mantén la mira)';
    }
  }
}

function flashPhoto() {
  const overlay = ensurePhotoOverlay();
  const flash = overlay.querySelector('.ph-flash');
  if (!flash) return;
  if (flash._flashTimer) clearTimeout(flash._flashTimer);
  flash.classList.remove('on');
  void flash.offsetWidth;
  flash.classList.add('on');
  flash._flashTimer = setTimeout(() => {
    flash.classList.remove('on');
    flash._flashTimer = null;
  }, 90);
}

function capturePhoto() {
  if (!state.photoMode) return;
  try {
    if (graphics) graphics.render(scene, camera);
    else if (renderer) renderer.render(scene, camera);
    let dataUrl = null;
    const filterCss = photoFilterCss(state.photoFilter);
    if (filterCss !== 'none' && renderer) {
      const src = renderer.domElement;
      const shot = document.createElement('canvas');
      shot.width = src.width;
      shot.height = src.height;
      const g = shot.getContext('2d');
      if (g) {
        g.filter = filterCss;
        g.drawImage(src, 0, 0);
        dataUrl = shot.toDataURL('image/png');
      }
    }
    if (!dataUrl) dataUrl = renderer.domElement.toDataURL('image/png');
    const anomaly = anomalies ? anomalies.checkPhoto(camera) : null;
    const item = {
      id: newMediaId('photo'),
      type: 'photo',
      createdAt: Date.now(),
      title: 'Foto · ' + (state.seasonName || ''),
      place: computeZoneLabel(),
      timeLabel: state.timeLabel,
      season: state.seasonName,
      seed: state.seedText,
      width: renderer.domElement.width,
      height: renderer.domElement.height,
      dataUrl
    };
    const taggedHouse = realEstate ? realEstate.tagPhoto(item, player.x, player.z) : null;
    mediaStore.put('photos', item);
    flashPhoto();
    const pops = ['¡CLIC!', '¡FLASH!', '¡ZAS!'];
    showOnomatopoeia(pops[Math.floor(Math.random() * pops.length)], { cue: 'photo' });
    const photographedPet = petSystem && petSystem.photograph ? petSystem.photograph(item.id) : null;
    if (photographedPet) {
      recordPetPhoto(photographedPet);
      completeTutorialStep('photo');
      showClueToast('Foto de mascota', photographedPet.breed + ' guardada · Enciende la linterna (L) para almacenarla.');
      return;
    }
    const photographedWild = photographAimedWildAnimal(item.id);
    if (photographedWild) {
      completeTutorialStep('photo');
      showClueToast('Animal fotografiado · ' + photographedWild.name, 'Apúntale ahora con la linterna (L) para cargar su barra y almacenarlo.');
      return;
    }
    if (anomaly) {
      completeTutorialStep('photo');
      return;
    }
    showClueToast(
      taggedHouse ? 'Foto de casa' : 'Foto guardada',
      taggedHouse ? 'Foto de ' + taggedHouse.name + ' guardada. Llévala al comprador.' : 'B abre la galería.'
    );
    completeTutorialStep('photo');
  } catch (e) {
    showClueToast('Foto', 'No se pudo capturar la imagen.');
  }
}

function toggleGallery() {
  if (state.galleryOpen) {
    closeGallery();
    return;
  }
  if (state.journalOpen) toggleJournal(false);
  if (state.mapOpen) toggleMap(false);
  state.galleryOpen = true;
  completeTutorialStep('gallery');
  if (document.exitPointerLock) document.exitPointerLock();
  openGallery({
    onClose: () => {
      state.galleryOpen = false;
      if (state.started && !$('pause').classList.contains('show')) requestLock();
    }
  });
}

function updateEclipseBanner(eclipse) {
  const el = $('eclipse-banner');
  if (!el) return;
  if (!eclipse || eclipse.magnitude < 0.12) {
    if (!el.classList.contains('hidden')) el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  const title = eclipse.type === 'solar' ? 'ECLIPSE SOLAR' : 'ECLIPSE LUNAR';
  const pct = Math.round(clamp(eclipse.magnitude, 0, 1) * 100);
  el.innerHTML = '<b>' + title + '</b><span>' + pct + '%</span>';
}

function updateDayNight(dt) {
  if (state.timePaused) return;
  const prev = state.dayTime;
  if (soulSystem && soulSystem.isSunFrozenByPrologue()) {
    // Prólogo: el sol permanece detenido en las 06:55 durante los primeros 3 minutos
    state.dayTime = 0.288;
  } else {
    state.dayTime = (state.dayTime + dt / 620) % 1;
    if (state.dayTime < prev) state.dayIndex = (state.dayIndex + 1) % 100000;
  }

  let focus = { x: player.x, y: player.y + 1, z: player.z };
  if (state.mode === 'drive' && vehicles && vehicles.active) {
    focus = { x: vehicles.active.x, y: vehicles.active.group.position.y + 1, z: vehicles.active.z };
  }

  if (sky) {
    const skyState = sky.update(dt, focus, state.dayTime, state.dayIndex, {
      season: state.season || 'spring',
      tideOverride: state.tideOverride || null,
      lunarDayOffset: state.lunarDayOffset || 0,
      sunsetOverride: state.sunsetOverride || null
    });
    state.skyEclipse = skyState.eclipse;
    state.lunarTide = skyState.lunarTide || null;
    state.cloudProfile = skyState.clouds || null;
    const pal = skyState.palette;
    state.dayFactor = pal.day;
    scene.fog.color.setRGB(pal.fog[0], pal.fog[1], pal.fog[2]);
    // Fondo = color del cielo: evita el "circulo negro" si el domo se recorta
    // por la distancia de dibujado (p. ej. en graficos bajos).
    if (!scene.background || !scene.background.isColor) scene.background = new THREE.Color();
    scene.background.setRGB(pal.fog[0], pal.fog[1], pal.fog[2]);
    if (hemi) {
      hemi.intensity = pal.hemiIntensity;
      if (itemEffects && itemEffects.flag('nightVision')) hemi.intensity = Math.max(hemi.intensity, 0.85);
      hemi.color.setRGB(0.5 + pal.day * 0.22, 0.6 + pal.day * 0.2, 0.78 + pal.day * 0.12);
    }
    if (sun) {
      const dir = skyState.sunDirection;
      const dy = Math.max(dir.y, 0.06);
      sun.position.set(focus.x + dir.x * 150, focus.y + dy * 150, focus.z + dir.z * 150);
      sun.target.position.set(focus.x, focus.y, focus.z);
      sun.target.updateMatrixWorld();
      const dim = skyState.eclipse && skyState.eclipse.type === 'solar' ? 1 - 0.82 * skyState.eclipse.magnitude : 1;
      sun.intensity = (0.05 + pal.sunIntensity * 0.9) * dim;
      sun.color.setRGB(pal.sunColor[0], pal.sunColor[1], pal.sunColor[2]);
    }
    if (moon) {
      const dir = skyState.sunDirection;
      moon.position.set(focus.x - dir.x * 150, focus.y + Math.max(-dir.y, 0.15) * 150, focus.z - dir.z * 150);
      moon.target.position.set(focus.x, focus.y, focus.z);
      moon.target.updateMatrixWorld();
      const mcol = pal.moonColor || [0.62, 0.72, 1.0];
      moon.color.setRGB(mcol[0], mcol[1], mcol[2]);
      const lunar = skyState.eclipse && skyState.eclipse.type === 'lunar' ? 1 + skyState.eclipse.magnitude * 0.5 : 1;
      moon.intensity = (pal.moonIntensity || 0) * 1.0 * lunar;
    }
    if (water) {
      water.material.color.setRGB(pal.water[0], pal.water[1], pal.water[2]);
      if (skyState.lunarTide) {
        water.position.y = SEA_LEVEL + skyState.lunarTide.tideLevel * 0.36;
      }
    }
    updateEclipseBanner(skyState.eclipse);
  }

  if (state.dayTime < 0.2) state.timeLabel = 'Noche';
  else if (state.dayTime < 0.3) state.timeLabel = 'Amanecer';
  else if (state.dayTime < 0.65) state.timeLabel = 'Dia';
  else if (state.dayTime < 0.8) state.timeLabel = 'Atardecer';
  else state.timeLabel = 'Noche';
}

// ---------- NAHUAL (modo Cyprex) ----------
function nahualIsNight() {
  return state.dayTime < 0.2 || state.dayTime >= 0.8;
}

function cycleNahual() {
  if (!state.cyprex) return;
  if (!state.started || state.mode !== 'foot') return;
  if (state.dialogueState || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen || state.inventoryOpen) return;
  if (!nahualIsNight()) {
    showClueToast('Nahual', 'El espiritu nahual solo despierta de noche.');
    return;
  }
  const idx = state.nahual === 'none' ? 0 : (NAHUAL_FORMS.indexOf(state.nahual) + 1);
  if (idx >= NAHUAL_FORMS.length) applyNahual('none');
  else applyNahual(NAHUAL_FORMS[idx]);
}

function toggleNahualFromHud() {
  if (!state.cyprex) return;
  if (!state.started || state.mode !== 'foot') return;
  if (state.dialogueState || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen || state.inventoryOpen || state.tutorialOpen || state.photoMode) return;
  if (state.nahual !== 'none') { applyNahual('none'); return; }
  if (!nahualIsNight()) {
    showClueToast('Nahual', 'El espiritu nahual solo despierta de noche.');
    return;
  }
  applyNahual(NAHUAL_FORMS[0]);
}

function applyNahual(form, reason) {
  const isNahual = form !== 'none' && !!NAHUAL_INFO[form];
  document.body.classList.toggle('nahual-mode', isNahual);
  if (form === 'none') {
    state.nahual = 'none';
    if (nahualApi) { nahualApi.dispose(); nahualApi = null; }
    if (nahualGroup) { scene.remove(nahualGroup); nahualGroup = null; }
    applyPlayerVisibility();
    player.radius = 0.45;
    if (state.flyMode) setFlyMode(false);
    updateNahualHud();
    if (reason) showClueToast('Nahual', reason);
    else showClueToast('Nahual', 'De vuelta a la forma humana.');
    return;
  }
  if (!NAHUAL_INFO[form]) return;
  state.nahual = form;
  if (soulSystem) {
    const lore = NAHUAL_FACTION_LORE[form];
    if (lore) {
      soulSystem.unlockMemoryFragment('nahual_' + form, `Vínculo Nahual (${lore.bond}): ${lore.whisper}`, false);
      // Reacción pública si hay vecinos cerca al transformarte!
      let witness = null;
      const checkWitness = (list) => {
        if (!Array.isArray(list)) return;
        for (const n of list) {
          if (!n || !Number.isFinite(n.x) || !Number.isFinite(n.z)) continue;
          if (Math.hypot(n.x - player.x, n.z - player.z) < 18) {
            if (n.group) n.group.rotation.y = Math.atan2(player.x - n.x, player.z - n.z);
            if (!witness) witness = n;
          }
        }
      };
      checkWitness(state.npcs);
      if (crowd && crowd.items) checkWitness(crowd.items);
      if (witness) {
        const line = lore.publicReactions[Math.floor(Math.random() * lore.publicReactions.length)];
        showClueToast(`${witness.name || 'Vecino'} te vio transformarte`, `"${line}"`);
        soulSystem.recordAction('nahual_public', `Te transformaste en ${form} frente a vecinos`);
      } else {
        soulSystem.recordAction('nahual_shift', `Caminaste como nahual ${form}`, { silent: true });
        showClueToast(`Nahual · ${lore.bond}`, lore.whisper);
      }
    }
  }
  if (nahualApi) { nahualApi.dispose(); nahualApi = null; }
  if (nahualGroup) { scene.remove(nahualGroup); nahualGroup = null; }
  applyPlayerVisibility();

  const api = createNahualForm(form);
  nahualApi = api;
  nahualGroup = api.group;
  nahualGroup.position.set(player.x, player.y, player.z);
  nahualGroup.rotation.y = player.yaw;
  scene.add(nahualGroup);
  applyPlayerVisibility();

  const info = NAHUAL_INFO[form];
  player.radius = info.radius || 0.45;
  state.aiming = false;
  state.mouseAiming = false;
  if (info.fly) {
    setFlyMode(true);
  } else if (state.flyMode) {
    setFlyMode(false);
  }
  updateNahualHud();
  showClueToast('Nahual ' + info.name, info.fly
    ? 'Vuela con WASD y Espacio. X cambia de forma.'
    : 'Te has transformado. X cambia de forma.');
}

let lastNahualHudKey = '';
function updateNahualHud() {
  const el = $('nahual-hud');
  if (!el) return;
  if (!state.cyprex) { el.classList.remove('show'); return; }
  const info = NAHUAL_INFO[state.nahual] || null;
  const touch = !!state.touchControlsActive;
  const key = state.nahual + (nahualIsNight() ? ':night' : ':day') + (touch ? ':touch' : ':key');
  if (key === lastNahualHudKey) return;
  lastNahualHudKey = key;
  const formEl = el.querySelector('#nahual-form');
  const hintEl = el.querySelector('#nahual-hint');
  if (info) {
    if (formEl) formEl.textContent = info.icon + ' ' + info.name.toUpperCase();
    if (hintEl) {
      if (touch) hintEl.textContent = 'Toca para desactivar';
      else hintEl.textContent = info.fly ? 'WASD + Espacio volar' : (info.speed > 1 ? '+' + Math.round((info.speed - 1) * 100) + '% velocidad' : '');
    }
    el.classList.add('show');
  } else {
    if (formEl) formEl.textContent = 'NAHUAL';
    if (hintEl) hintEl.textContent = touch ? (nahualIsNight() ? 'Toca para activar' : 'Solo de noche') : 'X transformarse';
    if (nahualIsNight() || touch) el.classList.add('show');
    else el.classList.remove('show');
  }
}

const FLORA_BIOME_LABELS = {
  mountain: 'Montaña',
  forest: 'Bosque',
  desert: 'Desierto',
  coast: 'Costa',
  highland: 'Altura',
  cold_plateau: 'Páramo',
  wasteland: 'Yermo',
  river_valley: 'Valle',
  countryside: 'Campo',
  sacred: 'Sagrado',
  urban_coast: 'Costa urbana',
  tropical_coast: 'Costa tropical'
};
let plantCardTimer = null;

function floraArt(spec) {
  const color = spec.color || '#9be36a';
  const id = spec.id || '';
  const glow = id === 'hongo_brillante';
  const star = (x, y, r, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="${o}"/>`;
  let plant = '';
  if (id.startsWith('hongo')) {
    plant = `
      ${glow ? `<circle cx="80" cy="68" r="48" fill="${color}" opacity=".17"/>` : ''}
      <path d="M78 134 Q68 112 78 88" stroke="#e7f2d8" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M32 92 Q38 46 80 40 Q122 46 128 92 Q104 110 80 110 Q56 110 32 92Z" fill="${color}" stroke="#ffffff" stroke-opacity=".32" stroke-width="2"/>
      <ellipse cx="62" cy="72" rx="9" ry="5" fill="#ffffff" opacity=".42" transform="rotate(-16 62 72)"/>
      <ellipse cx="96" cy="82" rx="7" ry="4" fill="#ffffff" opacity=".34" transform="rotate(13 96 82)"/>
      <ellipse cx="94" cy="58" rx="4" ry="3" fill="#ffffff" opacity=".28"/>
      <ellipse cx="80" cy="111" rx="14" ry="3" fill="#000000" opacity=".25"/>
    `;
  } else if (id.startsWith('alga')) {
    plant = `
      <path d="M56 138 Q38 112 52 86 Q64 62 48 42" stroke="${color}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>
      <path d="M78 140 Q70 108 84 80 Q94 58 84 32" stroke="#bffcff" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M100 138 Q114 110 98 82 Q88 62 102 38" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>
      <path d="M116 136 Q130 112 118 92" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      <circle cx="48" cy="58" r="3" fill="#bffcff" opacity=".55"/>
      <circle cx="114" cy="48" r="2" fill="#bffcff" opacity=".45"/>
    `;
  } else {
    const petals = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const x = 80 + Math.cos(a) * 23;
      const y = 70 + Math.sin(a) * 23;
      petals.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="15" ry="9" fill="${color}" opacity=".9" transform="rotate(${(a * 180 / Math.PI).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
    }
    plant = `
      <path d="M80 138 Q72 112 78 94 Q82 82 80 68" stroke="#b9df8a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M78 112 Q55 108 48 90" stroke="#8fcb62" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M80 98 Q104 96 112 78" stroke="#8fcb62" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${petals.join('')}
      <circle cx="80" cy="70" r="13" fill="#ffe9a0"/>
      <circle cx="80" cy="70" r="7" fill="#ffc64d"/>
    `;
  }
  return `<svg viewBox="0 0 160 160" aria-hidden="true">
    <defs>
      <radialGradient id="plantCardGlow" cx="50%" cy="40%" r="65%">
        <stop offset="0%" stop-color="${color}" stop-opacity=".36"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="160" height="160" fill="#07121b"/>
    <circle cx="80" cy="70" r="62" fill="url(#plantCardGlow)"/>
    <circle cx="80" cy="80" r="58" fill="none" stroke="${color}" stroke-opacity=".22" stroke-dasharray="3 7"/>
    <circle cx="80" cy="80" r="49" fill="none" stroke="#ffffff" stroke-opacity=".06"/>
    ${plant}
    ${star(30, 36, 2.2, .7)}${star(130, 48, 1.8, .6)}${star(120, 122, 2.4, .5)}${star(40, 118, 1.6, .45)}
  </svg>`;
}

function showPlantCard(spec, count, firstTime = true) {
  const card = $('plant-card');
  if (!card || !spec) return;
  card.classList.add('comic-card', 'comic-text');
  card.style.setProperty('--comic-tilt', comicTilt());
  const art = $('plant-card-art');
  const kicker = $('plant-card-kicker');
  const name = $('plant-card-name');
  const desc = $('plant-card-desc');
  const countEl = $('plant-card-count');
  const biomeEl = $('plant-card-biome');
  const valueEl = $('plant-card-value');
  const owned = Number.isFinite(count) ? count : (floraSystem ? floraSystem.count(spec.id) : 1);
  const isNew = !!firstTime;
  if (isNew && audio && audio.playCue) audio.playCue('discover');
  if (art) art.innerHTML = floraArt(spec);
  if (kicker) kicker.textContent = isNew ? 'NUEVO ESPÉCIMEN' : 'ESPÉCIMEN RECOLECTADO';
  if (name) name.textContent = spec.name || 'Espécimen';
  if (desc) desc.textContent = spec.desc || 'Una muestra única del mundo de Hikland.';
  if (countEl) countEl.textContent = 'x' + owned;
  if (biomeEl) biomeEl.textContent = FLORA_BIOME_LABELS[spec.biome] || 'Muestra';
  if (valueEl) valueEl.textContent = (Number(spec.price) || 0) + ' D';
  card.classList.toggle('new', isNew);
  card.classList.remove('show');
  void card.offsetWidth;
  card.classList.add('show');
  if (plantCardTimer) clearTimeout(plantCardTimer);
  plantCardTimer = setTimeout(() => {
    card.classList.remove('show');
    plantCardTimer = null;
  }, 4400);
}
function comicTilt() {
  return (Math.random() * 16 - 8).toFixed(2) + 'deg';
}

function projectWorldToScreen(position) {
  if (!position || !camera) return null;
  const v = position.clone().project(camera);
  return {
    x: Math.max(110, Math.min(innerWidth - 110, (v.x + 1) * innerWidth / 2)),
    y: Math.max(90, Math.min(innerHeight - 80, (-v.y + 1) * innerHeight / 2))
  };
}

function showComicBubble({ title = '', text = '', anchor = null, duration = 2600, tone = 'npc' } = {}) {
  const el = document.createElement('div');
  el.id = 'comic-bubble';
  el.style.setProperty('--comic-tilt', comicTilt());
  el.innerHTML = (title ? `<span class="comic-bubble-kicker">${escapeHtml(title)}</span>` : '') + escapeHtml(text || '');
  document.body.appendChild(el);
  const place = () => {
    let x = innerWidth / 2;
    let y = innerHeight * 0.32;
    if (anchor) {
      const p = projectWorldToScreen(anchor);
      if (p) { x = p.x; y = p.y - 22; }
    }
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  };
  place();
  const follow = anchor ? setInterval(place, 140) : null;
  setTimeout(() => {
    if (follow) clearInterval(follow);
    el.remove();
  }, Math.max(900, Number(duration) || 2600));
  if (audio && audio.playCue) audio.playCue(tone);
  return el;
}

function showOnomatopoeia(text, { x = null, y = null, color = '', cue = 'photo', duration = 900 } = {}) {
  const el = document.createElement('div');
  el.id = 'comic-pop';
  el.textContent = text || '¡ZAS!';
  el.style.setProperty('--comic-tilt', comicTilt());
  if (color) el.style.color = color;
  el.style.left = (x != null ? x : innerWidth / 2) + 'px';
  el.style.top = (y != null ? y : innerHeight * 0.44) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), Math.max(650, Number(duration) || 900));
  if (audio && audio.playCue) audio.playCue(cue);
  return el;
}

function ensureToastToggleBtn() {
  if (typeof document === 'undefined' || document.getElementById('hk-toast-toggle')) return;
  const btn = document.createElement('button');
  btn.id = 'hk-toast-toggle';
  btn.type = 'button';
  btn.title = 'Ocultar o mostrar notificaciones';
  btn.style.cssText = 'position:fixed;top:172px;right:14px;z-index:120;padding:4px 9px;border-radius:99px;border:1px solid rgba(94,231,255,.35);background:rgba(8,16,28,.82);color:#bfefff;font:800 10px monospace;cursor:pointer;';
  const syncLabel = () => {
    const hidden = !!state._toastsMuted;
    btn.textContent = hidden ? '🔔 Avisos OFF' : '🔕 Ocultar avisos';
    const box = $('clue-toast');
    if (box) box.style.display = hidden ? 'none' : '';
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    state._toastsMuted = !state._toastsMuted;
    syncLabel();
  });
  document.body.appendChild(btn);
  syncLabel();
}

function openToastDetailPanel(selectedItem = null) {
  const prev = document.getElementById('hk-toast-detail-panel');
  if (prev) prev.remove();
  const hist = Array.isArray(state._toastHistory) ? state._toastHistory : [];
  const wrap = document.createElement('div');
  wrap.id = 'hk-toast-detail-panel';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:10080;background:rgba(4,9,18,0.78);display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,sans-serif;';
  const card = document.createElement('div');
  card.style.cssText = 'width:min(480px,100%);max-height:80vh;overflow-y:auto;background:linear-gradient(155deg,#122036,#0b1322);border:1px solid rgba(94,231,255,.4);border-radius:16px;padding:18px;color:#edf4ff;box-shadow:0 20px 55px rgba(0,0,0,.6);';
  const listHtml = hist.slice(0, 12).map((it) => `
    <div style="padding:9px 11px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid ${selectedItem === it ? '#ffd166' : 'rgba(255,255,255,.08)'};margin-bottom:7px;">
      <div style="display:flex;justify-content:space-between;gap:8px;">
        <b style="color:#ffd166;font-size:.86rem;">${escapeHtml(it.title)}</b>
        <small style="color:#8fa8c8;font:700 10px monospace;">${it.time}</small>
      </div>
      <div style="font-size:.8rem;color:#cfe0f5;margin-top:3px;line-height:1.38;">${escapeHtml(it.text || 'Sin detalles adicionales.')}</div>
    </div>
  `).join('');
  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:8px;">
      <div>
        <div style="font:800 10px monospace;color:#5ee7ff;letter-spacing:.12em;">PANEL DE AVISOS Y CONTEXTO</div>
        <div style="font-size:17px;font-weight:800;">${escapeHtml(selectedItem ? selectedItem.title : 'Notificaciones recientes')}</div>
      </div>
      <button type="button" data-td-close style="background:#1e2d45;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>
    </div>
    ${listHtml || '<p style="color:#9db2d4;font-size:.85rem;">Aún no hay notificaciones registradas.</p>'}
    <div style="display:flex;justify-content:space-between;margin-top:10px;gap:8px;">
      <button type="button" data-td-toggle style="padding:7px 12px;border-radius:9px;border:1px solid rgba(94,231,255,.4);background:#122b3e;color:#bfefff;font-weight:700;cursor:pointer;">
        ${state._toastsMuted ? 'Mostrar avisos en pantalla' : 'Ocultar avisos en pantalla'}
      </button>
      <button type="button" data-td-close style="padding:7px 14px;border-radius:9px;border:none;background:#f59e0b;color:#14171d;font-weight:800;cursor:pointer;">Cerrar</button>
    </div>
  `;
  card.querySelectorAll('[data-td-close]').forEach((b) => b.addEventListener('click', () => wrap.remove()));
  card.querySelector('[data-td-toggle]').addEventListener('click', () => {
    const btn = document.getElementById('hk-toast-toggle');
    if (btn) btn.click();
    wrap.remove();
  });
  wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
  wrap.appendChild(card);
  document.body.appendChild(wrap);
}

function showClueToast(title, text) {
  ensureToastToggleBtn();
  const entry = { title: String(title || 'Aviso'), text: String(text || ''), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
  if (!Array.isArray(state._toastHistory)) state._toastHistory = [];
  state._toastHistory.unshift(entry);
  if (state._toastHistory.length > 30) state._toastHistory.length = 30;
  if (state._toastsMuted) return;

  const box = $('clue-toast');
  if (!box) return;
  const div = document.createElement('div');
  div.className = 'clue-item comic-item comic-text';
  div.style.setProperty('--comic-tilt', comicTilt());
  div.style.cursor = 'pointer';
  div.title = 'Clic: ver detalles · Desliza a un lado: ocultar';
  div.innerHTML = `<b>${escapeHtml(title)}</b>${escapeHtml(text || '')}`;
  div.addEventListener('click', (e) => {
    if (div.classList.contains('is-swiping')) return;
    e.stopPropagation();
    openToastDetailPanel(entry);
  });
  let removed = false;
  const removeToast = () => {
    if (removed) return;
    removed = true;
    div.remove();
  };
  let drag = null;
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.active && Math.abs(dx) < 6) return;
    drag.active = true;
    drag.dx = dx;
    div.classList.add('is-swiping');
    div.style.transform = `translateX(${Math.round(dx)}px)`;
    div.style.opacity = String(Math.max(0.15, 1 - Math.abs(dx) / 110));
  };
  const onEnd = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const cur = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    div.classList.remove('is-swiping');
    if (cur.active && Math.abs(cur.dx) >= 34) {
      div.style.transform = `translateX(${cur.dx < 0 ? -320 : 320}px)`;
      div.style.opacity = '0';
      setTimeout(removeToast, 180);
    } else {
      div.style.transform = '';
      div.style.opacity = '';
    }
  };
  div.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    drag = { id: e.pointerId, x0: e.clientX, dx: 0, active: false };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  });
  box.appendChild(div);
  setTimeout(removeToast, 5200);
}

function showFloatingText(text, pos, color) {
  if (!camera) return;
  const div = document.createElement('div');
  div.style.position = 'fixed';
  div.style.color = color || '#fff';
  div.style.fontWeight = 'bold';
  div.style.fontSize = '1.2rem';
  div.style.pointerEvents = 'none';
  div.style.textShadow = '0 0 6px #000';
  div.textContent = text;
  document.body.appendChild(div);
  const v = pos.clone().project(camera);
  div.style.left = ((v.x + 1) * innerWidth / 2) + 'px';
  div.style.top = ((-v.y + 1) * innerHeight / 2) + 'px';
  setTimeout(() => div.remove(), 750);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>]/g, m => (m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;'));
}

// ---------- INMOBILIARIA / FANTASMAS / COLECCIONES / FAUNA FOTOGRAFIADA ----------
const WILD_ANIMAL_ALBUM_KEY = 'hikland_wild_animals_v1';
const WILD_ANIMAL_META = {
  deer: { name: 'Venado', habitat: 'Bosque y Pradera', fact: 'Ágil habitante de los claros y valles verdes de Hikland.' },
  rabbit: { name: 'Conejo Silvestre', habitat: 'Pradera y Aldeas', fact: 'Salta veloz entre la hierba buscando brotes frescos.' },
  fox: { name: 'Zorro', habitat: 'Bosques y Montañas', fact: 'Curioso explorador de laderas, cerros y zonas frías.' },
  duck: { name: 'Pato Costero', habitat: 'Ríos y Costa', fact: 'Habita cerca de humedales, ríos y playas tranquilas.' },
  lizard: { name: 'Lagartija del Desierto', habitat: 'Zonas Áridas', fact: 'Se desplaza rápido sobre arena cálida y roca roja.' },
  butterfly: { name: 'Mariposa', habitat: 'Praderas y Jardines', fact: 'Polinizadora de colores vivos activa durante el día.' },
  firefly: { name: 'Luciérnaga', habitat: 'Bosques Nocturnos', fact: 'Ilumina la noche con destellos bioluminiscentes.' },
  cobra: { name: 'Cobra del Desierto', habitat: 'Valle del Sol', fact: 'Serpiente encapuchada oriunda de las dunas ardientes.' },
  viper: { name: 'Víbora de las Dunas', habitat: 'Valle del Sol', fact: 'Serpiente veloz que serpentea entre los médanos.' },
  seal: { name: 'Foca Polar', habitat: 'Zona Nevada de Arua', fact: 'Se desliza alegremente por la nieve y costas heladas.' },
  bird: { name: 'Ave de Hikland', habitat: 'Cielos de Hikland', fact: 'Surca en bandada los valles, montañas y costas.' }
};

function loadWildAnimalAlbum() {
  try {
    const raw = JSON.parse(localStorage.getItem(WILD_ANIMAL_ALBUM_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch (e) {
    return {};
  }
}

function saveWildAnimalAlbum(map) {
  try { localStorage.setItem(WILD_ANIMAL_ALBUM_KEY, JSON.stringify(map || {})); } catch (e) { /* noop */ }
}

function isWildAnimalPhotographed(kind) {
  if (!kind) return false;
  const album = loadWildAnimalAlbum();
  return !!(album[kind] && album[kind].photographed);
}

function isPetBreedPhotographed(breed) {
  if (!breed) return false;
  const album = loadPetAlbum();
  return album.some((item) => item && item.breed === breed);
}

function findAimedWildAnimal(maxDistance = 24, minDot = 0.91) {
  const origin = new THREE.Vector3(player.x, player.y + 1.5, player.z);
  const dir = getAimDirection();
  let best = null;
  let bestDot = minDot;

  const checkEntity = (source, entity, kind, pos, yOff = 0.4) => {
    if (!pos) return;
    const to = new THREE.Vector3(pos.x - origin.x, (pos.y + yOff) - origin.y, pos.z - origin.z);
    const dist = to.length();
    if (dist < 0.3 || dist > maxDistance) return;
    const dot = to.normalize().dot(dir);
    if (dot > bestDot) {
      bestDot = dot;
      best = { source, entity, kind };
    }
  };

  if (wildlife && Array.isArray(wildlife.critters)) {
    for (const c of wildlife.critters) {
      if (!c || !c.group || !c.group.visible) continue;
      checkEntity('wildlife', c, c.kind || 'rabbit', c.group.position, c.hover ? 0.15 : 0.42);
    }
  }
  if (rallyFauna) {
    for (const s of rallyFauna.snakes || []) {
      if (!s || !s.built || !s.built.group || !s.built.group.visible || (s.capturedUntil && rallyFauna.time < s.capturedUntil)) continue;
      checkEntity('rally', s, s.kind || 'viper', s.built.group.position, 0.55);
    }
    for (const f of rallyFauna.seals || []) {
      if (!f || !f.built || !f.built.group || !f.built.group.visible || (f.capturedUntil && rallyFauna.time < f.capturedUntil)) continue;
      checkEntity('rally', f, 'seal', f.built.group.position, 0.45);
    }
  }
  if (wildlife && Array.isArray(wildlife.flocks)) {
    for (const fl of wildlife.flocks) {
      if (!fl || !fl.group || !fl.group.visible) continue;
      checkEntity('flock', fl, 'bird', fl.group.position, 0);
    }
  }
  return best;
}

function photographAimedWildAnimal(photoId) {
  const hit = findAimedWildAnimal(30, 0.90);
  if (!hit) return null;
  const meta = WILD_ANIMAL_META[hit.kind] || { name: 'Animal silvestre', habitat: 'Hikland', fact: 'Fauna viva de Hikland.' };
  hit.entity.photographed = true;
  hit.entity.photoId = photoId || hit.entity.photoId || null;
  const album = loadWildAnimalAlbum();
  const prev = album[hit.kind] || { kind: hit.kind, name: meta.name, habitat: meta.habitat, fact: meta.fact, capturedCount: 0 };
  album[hit.kind] = {
    ...prev,
    name: meta.name,
    habitat: meta.habitat,
    fact: meta.fact,
    photographed: true,
    photoId: photoId || prev.photoId || null,
    photographedAt: prev.photographedAt || Date.now()
  };
  saveWildAnimalAlbum(album);
  if (hiklandPillars) hiklandPillars.recordDiscovery('fauna');
  if (poeticJourney) poeticJourney.markPhoto();
  // Si fotografía aves o está en la Aldea de las Aves (Ensenarua) con el traje fracturado, restaura las Alas
  if (exoskeleton && exoskeleton.state.shatterOccurred && (hit.kind === 'bird' || hit.kind === 'seal' || (player.x > 650))) {
    exoskeleton.restorePart('wings', { scene, player });
  }
  return album[hit.kind];
}

function captureWildAnimal(hit) {
  if (!hit || !hit.entity) return;
  if (hiklandPillars) hiklandPillars.recordDiscovery('pet');
  if (poeticJourney) poeticJourney.markPetHome();
  if (exoskeleton && exoskeleton.state.shatterOccurred) {
    exoskeleton.restorePart('core', { scene, player });
  }
  const prevRescues = getTotalRescuedPetsCount();
  const meta = WILD_ANIMAL_META[hit.kind] || { name: 'Animal silvestre', habitat: 'Hikland', fact: 'Fauna viva de Hikland.' };
  const album = loadWildAnimalAlbum();
  const prev = album[hit.kind] || { kind: hit.kind, name: meta.name, habitat: meta.habitat, fact: meta.fact, photographed: true, capturedCount: 0 };
  const nextCount = (Number(prev.capturedCount) || 0) + 1;
  album[hit.kind] = {
    ...prev,
    name: meta.name,
    habitat: meta.habitat,
    fact: meta.fact,
    photographed: true,
    photoId: hit.entity.photoId || prev.photoId || null,
    capturedCount: nextCount,
    capturedAt: Date.now()
  };
  saveWildAnimalAlbum(album);

  if (hit.source === 'wildlife' && wildlife && wildlife.removeCritter) {
    wildlife.removeCritter(hit.entity);
  } else if (hit.source === 'rally' && rallyFauna && rallyFauna.captureEntity) {
    rallyFauna.captureEntity(hit.entity);
  } else if (hit.source === 'flock' && wildlife && wildlife.removeFlock) {
    wildlife.removeFlock(hit.entity);
  }

  awardDraccoins(player, 20);
  if (realEstate) {
    realEstate.addPet({
      id: 'wild_' + hit.kind + '_' + Date.now().toString(36) + '_' + nextCount,
      breed: meta.name,
      species: 'Fauna rescatada',
      fact: meta.fact,
      photoId: hit.entity.photoId || prev.photoId || null,
      capturedAt: Date.now()
    });
  }
  showClueToast(
    'Animal rescatado · ' + meta.name,
    `Guardado en Colecciones (×${nextCount}) y listo para llevar a una casa · +20 D.`
  );
  notifyProfessionUnlockMilestone(prevRescues, getTotalRescuedPetsCount());
  updateHUD();
  if (state.collectionsOpen) renderCollections('ghosts');
}

function getTotalRescuedPetsCount() {
  const rePets = realEstate && realEstate.progress ? Math.max(
    (realEstate.progress.ghostOrder || []).length,
    (realEstate.progress.houseOrder || []).length
  ) : 0;
  let savedPets = 0;
  try {
    const list = JSON.parse(localStorage.getItem('hikland_pets_v1') || '[]');
    if (Array.isArray(list)) savedPets = list.length;
  } catch (e) { /* noop */ }
  const delivered = petQuests && petQuests.summary ? (petQuests.summary().delivered || 0) : 0;
  let wildCaptured = 0;
  try {
    const album = loadWildAnimalAlbum();
    for (const entry of Object.values(album)) {
      if (entry && Number(entry.capturedCount) > 0) wildCaptured += Number(entry.capturedCount);
    }
  } catch (e) { /* noop */ }
  return Math.max(rePets, savedPets, delivered) + wildCaptured;
}

function notifyProfessionUnlockMilestone(prevCount, nextCount) {
  if (nextCount <= prevCount) return;
  const newlyUnlockedProfs = PROFESSIONS_12.filter(
    (p) => p.unlockRescues > prevCount && p.unlockRescues <= nextCount
  );
  const newlyUnlockedEras = ERAS.filter(
    (e) => e.unlockRescues > prevCount && e.unlockRescues <= nextCount
  );
  if (newlyUnlockedProfs.length) {
    const names = newlyUnlockedProfs.map((p) => `${p.icon} ${p.name}`).join(' y ');
    setTimeout(() => {
      showClueToast(
        '¡Nuevas profesiones desbloqueadas!',
        `${names} ya están disponibles para ofrecer a los NPCs (${nextCount} rescates). Escribe /profesiones.`
      );
    }, 950);
  }
  if (newlyUnlockedEras.length) {
    const era = newlyUnlockedEras[newlyUnlockedEras.length - 1];
    setTimeout(() => {
      showClueToast(
        `¡Nueva Era alcanzada: Era ${era.roman}!`,
        `Ahora puedes evolucionar tus negocios a ${era.name} (dividendos ×${era.dividendMult}).`
      );
    }, newlyUnlockedProfs.length ? 2200 : 950);
  }
}

function handleProfessionService(sv, biz) {
  if (!sv) return { message: 'Servicio completado.' };
  const action = sv.action;
  if (action === 'heal_stamina') {
    if (sv.hp) player.hp = Math.min(100, (player.hp || 100) + sv.hp);
    if (sv.stamina) state.stamina = Math.min(1, (state.stamina || 0) + sv.stamina);
    updateHUD();
    return { message: `${sv.name}: salud y energía restauradas.` };
  }
  if (action === 'buff') {
    if (sv.buff && itemEffects) itemEffects.apply(sv.buff);
    updateHUD();
    return { message: `${sv.name} activo (${sv.buff ? sv.buff.seconds : 60} s).` };
  }
  if (action === 'exo_knowledge') {
    if (exoskeleton) {
      exoskeleton.addKnowledge(sv.discipline || 'botanica', sv.amount || 18, `Práctica en ${biz ? biz.customName : 'Taller'}: ${sv.name}`);
      updateExoHud();
      return { message: `+${sv.amount || 18} conocimiento en ${sv.discipline} para tu Exoesqueleto.` };
    }
    return { message: `${sv.name} registrado en tus notas de campo.` };
  }
  if (action === 'exo_energy') {
    if (exoskeleton && exoskeleton.state) {
      exoskeleton.state.energy = exoskeleton.state.maxEnergy || 100;
      exoskeleton.save();
      updateExoHud();
    }
    player.hp = 100;
    updateHUD();
    return { message: `${sv.name}: energía del Exoesqueleto y salud al 100%.` };
  }
  if (action === 'exo_jet_fuel') {
    if (exoskeleton && exoskeleton.refuelJet) {
      const res = exoskeleton.refuelJet(sv.amount || 30);
      updateExoHud();
      syncFlyIndicator();
      const pct = res && res.capacity ? Math.round((res.fuel / res.capacity) * 100) : 100;
      return { message: `Gasolina del Jet del Exoesqueleto al ${pct}%.` };
    }
    return { message: `${sv.name} completado.` };
  }
  if (action === 'flashlight_batteries') {
    const count = sv.amount || 2;
    const total = flashlight ? flashlight.addBattery(count) : count;
    updateHUD();
    return { message: `+${count} pilas de linterna añadidas (reserva total: ${total}).` };
  }
  if (action === 'set_time') {
    if (Number.isFinite(Number(sv.dayTime))) {
      state.dayTime = Math.max(0, Math.min(0.999, Number(sv.dayTime)));
      updateHUD();
    }
    return { message: `${sv.name}: reloj celeste sincronizado.` };
  }
  if (action === 'city_dividend_boost') {
    const gain = sv.amount || 45;
    if (livingCommerce && livingCommerce.state) {
      livingCommerce.state.pendingDividend = Math.min(4000, (livingCommerce.state.pendingDividend || 0) + gain);
      livingCommerce.save();
    }
    return { message: `Exposición exitosa: +${gain} D sumados a tus dividendos comunitarios.` };
  }
  if (action === 'golden_pulse') {
    if (goldenDirector) {
      if (!goldenDirector.config.enabled) goldenDirector.setEnabled(true);
      goldenDirector.triggerArrivalPulse(1.35);
    }
    return { message: 'Pulso Estético Áureo (φ) irradiado en la galería.' };
  }
  if (action === 'exo_perspective') {
    const pts = sv.amount || 2;
    if (exoskeleton && exoskeleton.state) {
      exoskeleton.state.perspectivePoints = (exoskeleton.state.perspectivePoints || 0) + pts;
      if (pts >= 5) exoskeleton.state.energy = exoskeleton.state.maxEnergy || 100;
      exoskeleton.save();
      updateExoHud();
    }
    return { message: `+${pts} Puntos de Perspectiva añadidos al Exoesqueleto.` };
  }
  return { message: `${sv.name} completado.` };
}

function updateWildAnimalCapture(dt) {
  if (state.mode !== 'foot' || state.photoMode || (petHudState && petHudState.visible) || (ghostHudState && ghostHudState.visible)) {
    wildCapture.target = null;
    wildCapture.progress = 0;
    if (wildHudState) {
      wildHudState = null;
      syncCaptureHud();
    }
    return;
  }
  const lightOn = !!(flashlight && flashlight.isOn);
  const hit = lightOn ? findAimedWildAnimal(22, 0.915) : null;
  if (!hit) {
    wildCapture.target = null;
    wildCapture.progress = Math.max(0, wildCapture.progress - dt * 2.0);
    if (wildHudState) {
      wildHudState = null;
      syncCaptureHud();
    }
    return;
  }
  const meta = WILD_ANIMAL_META[hit.kind] || { name: 'Animal silvestre', habitat: 'Hikland' };
  const isPhotographed = !!(hit.entity.photographed || isWildAnimalPhotographed(hit.kind));
  if (!isPhotographed) {
    wildCapture.target = hit.entity;
    wildCapture.progress = 0;
    wildHudState = {
      visible: true,
      name: meta.name,
      progress: 0,
      message: 'Tómale una foto primero (P) para almacenarlo'
    };
    syncCaptureHud();
    return;
  }
  if (hit.entity !== wildCapture.target) {
    wildCapture.target = hit.entity;
    wildCapture.progress = 0;
  }
  // Calma ligeramente al animal mientras lo ilumina la linterna
  if (hit.source === 'wildlife' && hit.entity) {
    hit.entity.fleeTimer = 0;
    hit.entity.wait = Math.max(hit.entity.wait || 0, 0.4);
  }
  wildCapture.progress = Math.min(1, wildCapture.progress + dt / 1.4);
  wildHudState = {
    visible: true,
    name: meta.name,
    progress: wildCapture.progress,
    message: wildCapture.progress >= 1 ? '¡Almacenado!' : 'Mantén la linterna apuntando para almacenarlo'
  };
  syncCaptureHud();
  if (wildCapture.progress >= 1) {
    captureWildAnimal(hit);
    wildCapture.target = null;
    wildCapture.progress = 0;
    wildHudState = null;
    syncCaptureHud();
  }
}

function syncCaptureHud() {
  const active = (petHudState && petHudState.visible)
    ? petHudState
    : ((ghostHudState && ghostHudState.visible)
      ? ghostHudState
      : ((wildHudState && wildHudState.visible) ? wildHudState : null));
  updateGhostCaptureUI(active);
}

function updateGhostCaptureUI(captureState) {
  const box = $('ghost-capture');
  if (!box) return;
  if (!captureState || !captureState.visible) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const name = box.querySelector('.gc-name');
  const hint = box.querySelector('.gc-hint');
  const bar = box.querySelector('.gc-bar i');
  if (name) name.textContent = captureState.name || 'Fantasma';
  if (hint) hint.textContent = captureState.message || '';
  if (bar) bar.style.width = Math.round(Math.max(0, Math.min(1, captureState.progress || 0)) * 100) + '%';
}

function petClueText(owner) {
  if (!owner) return '';
  const breed = owner.breed ? owner.breed : '';
  const species = owner.species ? owner.species : '';
  const fact = owner.fact ? owner.fact : '';
  let head = breed || species || 'mascota';
  if (breed && species) head += ' (' + species + ')';
  return 'Un vecino busca a su ' + head + '. ' + (fact ? fact + '.' : '');
}

function interactPetOwner(owner) {
  if (!petQuests || !owner) return;
  const res = petQuests.talk(owner.id);
  const fact = res.fact ? ' ' + res.fact + '.' : '';
  if (res.type === 'request') {
    showClueToast('Dueño', 'Perdí a mi ' + res.breed + ' (' + res.species + ').' + fact + ' Tómale una foto (P) de noche y tráemela.');
  } else if (res.type === 'searching') {
    showClueToast('Dueño', 'Aún no encuentro a mi ' + res.breed + ' (' + res.species + ').' + fact + ' Búscala de noche y atrápala con la linterna (L).');
  } else if (res.type === 'delivered') {
    showClueToast('¡Gracias!', 'Recuperaste a ' + res.breed + ' (' + res.species + '). +' + res.reward + ' Draccoins. ¡El dueño quiere abrir un negocio contigo!');
    updateHUD();
    if (livingCommerce && res.owner) {
      setTimeout(() => {
        document.exitPointerLock();
        livingCommerce.openBusinessChoiceModal({
          id: res.owner.id,
          name: 'Casa de ' + (res.breed || 'Mascota'),
          ownerName: 'Dueño de ' + (res.breed || 'la mascota'),
          petBreed: res.breed || '',
          x: res.owner.x,
          z: res.owner.z,
          w: res.owner.w,
          d: res.owner.d
        });
      }, 350);
    }
  } else if (res.type === 'enter') {
    const existingBiz = livingCommerce && res.owner ? livingCommerce.getBusinessByHouse(res.owner.id) : null;
    if (existingBiz) {
      document.exitPointerLock();
      livingCommerce.openBusinessModal(existingBiz);
    } else {
      showPetInterior(res);
    }
  }
}

function tryAskPetClue() {
  if ($('pause').classList.contains('show') || state.journalOpen || state.chatOpen || state.mapOpen || state.controlsOpen || state.realEstateOpen || state.collectionsOpen || state.tutorialOpen || state.photoMode) return;
  const piOverlay = document.getElementById('pet-interior');
  if (piOverlay && piOverlay.classList.contains('show')) return;
  if (state.mode !== 'foot') return;
  const npc = findNearestNpc(4.2);
  if (!npc) {
    showClueToast('Vecinos', 'Acércate a un vecino y pulsa K para preguntar por su mascota.');
    return;
  }
  if (realEstate && (realEstate.nearestHouse(player.x, player.z, 65, ['available']) || realEstate.getCapturedCount() > 0)) {
    tryNegotiateHouse(npc);
    return;
  }
  if (isDeathValley()) {
    showClueToast('Vecino', 'En el valle rondan nahuales de noche. Captúralos con la linterna (L) y llévalos a una casa para despejarla.');
    return;
  }
  if (!petQuests) {
    tryNegotiateHouse(npc);
    return;
  }
  const active = petQuests.wantedOwner();
  if (active) {
    showClueToast('Pista de ' + npc.name, petClueText(active));
    return;
  }
  const idle = petQuests.nearestOwnerHouse(player.x, player.z, Infinity, ['idle']);
  if (idle) {
    petQuests.talk(idle.id);
    showClueToast('Pista de ' + npc.name, petClueText(idle) + ' Tómale una foto (P) y atrápala con la linterna (L).');
    return;
  }
  tryNegotiateHouse(npc);
}

function showPetInterior(res) {
  let overlay = document.getElementById('pet-interior');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'pet-interior';
    overlay.className = 'pet-interior';
    document.body.appendChild(overlay);
  }
  const owner = res.owner || {};
  overlay.innerHTML =
    '<div class="pi-room">' +
      '<div class="pi-window"></div>' +
      '<div class="pi-scene">' +
        '<div class="pi-owner"><span class="pi-head"></span><span class="pi-body"></span></div>' +
        '<div class="pi-pet"><span class="pi-pet-body"></span><span class="pi-pet-head"></span></div>' +
      '</div>' +
      '<h2>' + escapeHtml(res.species || 'Mascota') + ' en casa</h2>' +
      '<p><b>' + escapeHtml(res.breed || '') + '</b> volvió con su dueño' +
        (owner.name ? ' (' + escapeHtml(owner.name) + ')' : '') + '. ' + escapeHtml(res.fact || '') + '</p>' +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
        '<button type="button" class="btn small" data-pi-biz>Convertir en negocio</button>' +
        '<button type="button" class="btn small ghost" data-pi-close>Cerrar</button>' +
      '</div>' +
    '</div>';
  overlay.classList.add('show');
  const close = () => {
    overlay.classList.remove('show');
    window.removeEventListener('keydown', onKey, true);
  };
  const onKey = (e) => {
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  };
  const bizBtn = overlay.querySelector('[data-pi-biz]');
  if (bizBtn) bizBtn.onclick = () => {
    close();
    if (livingCommerce && owner && owner.id) {
      document.exitPointerLock();
      livingCommerce.openBusinessChoiceModal({
        id: owner.id,
        name: 'Casa de ' + (res.breed || 'Mascota'),
        ownerName: owner.name || ('Dueño de ' + (res.breed || 'la mascota')),
        petBreed: res.breed || '',
        x: owner.x,
        z: owner.z,
        w: owner.w,
        d: owner.d
      });
    }
  };
  overlay.querySelector('[data-pi-close]').onclick = close;
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
  window.addEventListener('keydown', onKey, true);
}

function collectCandidateHousesForDelivery() {
  const out = [];
  const seen = new Map();
  const pushHouse = (key, x, z, w = 8, d = 8, h = 4, kind = 'building', extra = null) => {
    if (!key || !Number.isFinite(x) || !Number.isFinite(z)) return;
    if (seen.has(key)) {
      const prev = seen.get(key);
      if (extra) {
        if (extra.materialKey && !prev.materialKey) prev.materialKey = extra.materialKey;
        if (extra.floors && !prev.floors) prev.floors = extra.floors;
        if (Number.isFinite(extra.ry) && !Number.isFinite(prev.ry)) prev.ry = extra.ry;
        if (Number.isFinite(extra.baseY) && !Number.isFinite(prev.baseY)) prev.baseY = extra.baseY;
        if (Number.isFinite(h) && h > (prev.h || 0)) prev.h = h;
      }
      return;
    }
    const rec = { key, x, z, w, d, h, kind, ...(extra || {}) };
    seen.set(key, rec);
    out.push(rec);
  };
  if (playerRoads && playerRoads.houseList) {
    for (const h of playerRoads.houseList()) {
      if (h) pushHouse(h.key, h.x, h.z, h.w || 6, h.d || 6, h.h || 4, h.kind || 'building', { ry: h.ry || 0 });
    }
  }
  if (terrain && terrain.settlementPlan && Array.isArray(terrain.settlementPlan.lots)) {
    for (const lot of terrain.settlementPlan.lots) {
      if (!lot || !lot.id) continue;
      if (lot.category === 'park' || lot.category === 'plaza' || lot.category === 'court') continue;
      pushHouse(lot.id, lot.x, lot.z, lot.w || 10, lot.d || 10, lot.h || 6, lot.category || 'building', { ry: lot.ry || 0 });
    }
  }
  if (world && world.getLoadedChunks) {
    for (const chunk of world.getLoadedChunks().values()) {
      for (const f of chunk.features || []) {
        if (!f || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
        if (f.kind !== 'building' && f.kind !== 'house' && f.kind !== 'cabin') continue;
        const key = f.lotId || f.key || ('bld_' + Math.round(f.x) + '_' + Math.round(f.z));
        pushHouse(key, f.x, f.z, f.w || 8, f.d || 8, f.h || 5, f.kind, {
          materialKey: f.materialKey || null,
          floors: f.floors || null,
          ry: Number.isFinite(f.ry) ? f.ry : 0,
          baseY: Number.isFinite(f.baseY) ? f.baseY : undefined
        });
      }
    }
  }
  return out;
}

function findNearestEnterableHouse(radius = 6.5) {
  const houses = collectCandidateHousesForDelivery();
  let best = null;
  let bestDist = radius;
  for (const h of houses) {
    const centerDist = Math.hypot(player.x - h.x, player.z - h.z);
    const edgeDist = Math.max(0, centerDist - Math.max(h.w || 6, h.d || 6) * 0.5);
    if (edgeDist < bestDist) {
      best = h;
      bestDist = edgeDist;
    }
  }
  return best;
}

function enterHouse3D(house) {
  if (!houseInterior || !house) return;
  let reg = realEstate ? realEstate.getHouse(house.key) : null;
  if (!reg && realEstate && realEstate.progress && realEstate.progress.houses) {
    reg = Object.values(realEstate.progress.houses).find((h) => h && Math.hypot(h.x - house.x, h.z - house.z) < 3.5) || null;
  }
  const houseId = (reg && reg.id) || house.key;
  const biz = livingCommerce ? livingCommerce.getBusinessByHouse(houseId) : null;
  const isSold = !!(reg && (reg.status === 'sold' || reg.status === 'paid'));
  const hasPet = !!(reg && !isSold);
  const npcRec = (reg && reg.buyerNpcId && realEstate) ? realEstate.getNpcRecord(reg.buyerNpcId) : null;

  const memory = soulSystem ? soulSystem.recordHouseMemoryVisit(houseId) : null;
  const housePhoto = soulSystem ? soulSystem.getHousePhoto(houseId) : null;
  const baseGroundY = Number.isFinite(house.baseY)
    ? house.baseY
    : (world && world.terrain ? world.terrain.heightAt(house.x, house.z) : player.y);
  const spawnIn = houseInterior.enter({
    houseId,
    name: (reg && reg.name) || (biz && biz.customName) || (memory && memory.name) || (house.floors >= 6 ? 'Edificio de Hikland' : 'Casa de Hikland'),
    x: house.x,
    z: house.z,
    baseY: baseGroundY,
    w: house.w || 8,
    d: house.d || 8,
    h: house.h || 6,
    ry: house.ry || 0,
    kind: house.kind || 'building',
    materialKey: house.materialKey || null,
    floors: house.floors || null,
    status: isSold ? 'sold' : (hasPet ? 'pet' : 'empty'),
    canLeavePet: !reg && !!(realEstate && realEstate.getCapturedCount() > 0),
    ownerName: (biz && biz.ownerName) || (npcRec && npcRec.name) || (isSold ? 'Dueño adoptivo' : ''),
    petName: (reg && reg.petBreed) || (biz && biz.petBreed) || '',
    petRecord: reg ? { id: reg.petId || reg.id, breed: reg.petBreed, species: reg.petSpecies } : null,
    business: biz,
    memory,
    housePhoto
  }, { x: player.x, y: player.y, z: player.z, yaw: player.yaw });

  if (spawnIn) {
    state.respawning = false;
    state.rescueDanger = 0;
    state.swimming = false;
    player.x = spawnIn.x;
    player.y = spawnIn.y;
    player.z = spawnIn.z;
    player.yaw = spawnIn.yaw;
    if (player.group) {
      player.group.position.set(player.x, player.y, player.z);
      player.group.rotation.y = player.yaw;
    }
    state.snapCamera = true;
  }
}

function findNearestHouseForDelivery(radius = 20) {
  if (!realEstate) return null;
  const houses = collectCandidateHousesForDelivery();
  let best = null;
  let bestDistance = radius;
  for (const house of houses) {
    if (!realEstate.canClearHouse(house.key)) continue;
    const centerDist = Math.hypot(player.x - house.x, player.z - house.z);
    const edgeDist = Math.max(0, centerDist - Math.max(house.w || 6, house.d || 6) * 0.5);
    if (edgeDist < bestDistance) {
      best = house;
      bestDistance = edgeDist;
    }
  }
  return best;
}

function isSpiritRecord(record) {
  if (!record) return false;
  return record.species === 'Espíritu' || !!record.form || (!record.species && !!record.latinName);
}

function carriedCreatureLabel(record) {
  const spirit = isSpiritRecord(record);
  const name = record ? (record.breed || record.latinName) : '';
  return { spirit, name: name || (spirit ? 'El espíritu' : 'La mascota') };
}

function deliverPetToHouse(house, opts = {}) {
  if (!realEstate || !house || !realEstate.canClearHouse(house.key)) return null;
  const pet = realEstate.consumePet();
  if (!pet) {
    if (!opts.silent) showClueToast('Criaturas', 'No llevas criaturas rescatadas.');
    return null;
  }
  const record = realEstate.registerHouse(house, pet);
  if (!record) {
    if (!opts.silent) showClueToast('Casa', 'No se pudo registrar la casa.');
    return null;
  }
  if (!opts.silent) {
    const creature = carriedCreatureLabel(pet);
    const left = realEstate.getCapturedCount();
    const leftTxt = left > 0 ? ` (Te quedan ${left} rescatadas).` : '';
    if (creature.spirit) {
      showClueToast('Espíritu en paz', creature.name + ' descansa en ' + record.name + '. Habla con un vecino (K).' + leftTxt);
      adventureFlag('av4_ghost_deliver', 'Miztli: La casa está en paz. Habla con un vecino para cerrar el trato.');
    } else {
      showClueToast('🟢 Aura Verde · Mascota en casa', creature.name + ' ya vive en ' + record.name + '. Habla con un vecino (K) para venderla y que adopte a la mascota (Aura Morada).' + leftTxt);
      adventureFlag('av3_pet_deliver', 'Miztli: La mascota está a salvo. Una vida ha vuelto a casa.');
      if (poeticJourney) poeticJourney.markPetHome();
      if (exoskeleton && exoskeleton.state.shatterOccurred) {
        exoskeleton.restorePart('core', { scene, player });
      }
    }
  }
  if (houseAuras) houseAuras.refresh();
  if (soulSystem) {
    soulSystem.recordAction('house_pet', `Dejaste a ${carriedCreatureLabel(pet).name} en ${record.name}`, { silent: true });
  }
  updateGhostCaptureUI(null);
  return record;
}

function tryNegotiateHouse(npcOverride) {
  if (!realEstate) {
    showClueToast('Casas', 'El sistema de casas aun no esta listo.');
    return;
  }
  if (state.realEstateOpen || state.collectionsOpen || state.musicShopOpen || state.shopOpen) return;
  const npc = npcOverride || findNearestNpc(4.2);
  if (!npc) {
    showClueToast('Vecino', 'Acercate a un vecino para que te agradezca.');
    return;
  }
  let house = realEstate.nearestHouse(player.x, player.z, 75, ['available']);
  // Si ya vendiste la casa cercana pero llevas más mascotas rescatadas, vincula automáticamente
  // una mascota rescatada a la siguiente casa/edificio disponible más cercano.
  if (!house && realEstate.getCapturedCount() > 0) {
    const candidate = findNearestHouseForDelivery(75);
    if (candidate) {
      house = deliverPetToHouse(candidate, { silent: true });
    } else {
      const carried = realEstate.getCapturedCount();
      showClueToast('Mascotas rescatadas', `Llevas ${carried} ${carried === 1 ? 'mascota rescatada' : 'mascotas rescatadas'}. Acércate a otra casa o ciudad para venderla a un vecino.`);
      return;
    }
  }
  if (!house) {
    if (isDeathValley()) {
      showClueToast('Vecino', 'Aún no hay casas despejadas en el valle. Captura un nahual de noche con la linterna y llévalo a una casa.');
    } else {
      showClueToast('Vecino', 'Aún no hay casas con criaturas rescatadas. Rescata una de noche (foto + linterna) y tráela a una casa.');
    }
    return;
  }
  const paid = realEstate.payHouse(house.id);
  if (!paid) {
    showClueToast('Vecino', 'Esa casa ya fue agradecida.');
    return;
  }
  if (houseAuras) houseAuras.refresh();
  if (soulSystem) {
    soulSystem.recordAction('house_sold', `Vendiste ${paid.name} con mascota adoptada`, {
      houseName: paid.name,
      houseId: paid.id,
      ownerName: npc ? npc.name : 'Familia del barrio',
      x: paid.x,
      z: paid.z
    });
  }
  const spirit = paid.petSpecies === 'Espíritu';
  const remaining = realEstate.getCapturedCount();
  const remText = remaining > 0 ? ` · Aún llevas ${remaining} rescatadas para más casas.` : '';
  awardDraccoins(player, 100);
  if (spirit) adventureFlag('av4_house_sold', 'Miztli: El trato está hecho. El valle respira un poco mejor.');
  showClueToast(spirit ? '🟣 Aura Morada · Casa vendida' : '🟣 Aura Morada · ¡Casa vendida y mascota adoptada!', (spirit ? 'El espíritu de ' : (npc ? npc.name : 'El dueño') + ' adoptó a ') + (paid.petBreed || (spirit ? 'un nahual' : 'la mascota')) + '. +100 D. ¡Elige qué comercio abrirá!' + remText);
  updateHUD();
  if (livingCommerce && paid) {
    setTimeout(() => {
      document.exitPointerLock();
      livingCommerce.openBusinessChoiceModal({
        id: paid.id,
        name: paid.name,
        ownerName: npc ? npc.name : 'Vecino comprador',
        petBreed: paid.petBreed || '',
        x: paid.x,
        z: paid.z,
        w: paid.w,
        d: paid.d
      });
    }, 300);
  }
}

function openJobNegotiationModal(npc) {
  if (!enterpriseMarket) {
    showClueToast('Empleos', 'Primero inicia tu negocio (Cafetal Alba) para contratar personal.');
    return;
  }
  const npcName = (npc && npc.name) || 'Ciudadano';
  const existing = document.getElementById('hk-job-neg-modal');
  if (existing) existing.remove();

  const wrap = document.createElement('div');
  wrap.id = 'hk-job-neg-modal';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(4,9,18,0.82);display:flex;align-items:center;justify-content:center;padding:18px;';

  const roles = Object.values(WORKER_ROLES || {});
  let selRole = roles[0] ? roles[0].id : 'recolector';
  let offeredWage = roles[0] ? roles[0].wagePerDay : 9;

  const box = document.createElement('div');
  box.style.cssText = 'width:min(460px,100%);background:linear-gradient(155deg,#132036,#0b1322);border:1px solid rgba(94,231,255,.38);border-radius:16px;padding:18px;color:#edf4ff;font-family:system-ui,sans-serif;box-shadow:0 20px 55px rgba(0,0,0,.6);';
  wrap.appendChild(box);
  document.body.appendChild(wrap);
  document.exitPointerLock();

  const close = () => {
    wrap.remove();
  };

  const render = () => {
    const def = WORKER_ROLES[selRole] || roles[0];
    const count = (enterpriseMarket.state && enterpriseMarket.state.coffee && enterpriseMarket.state.coffee.workers[selRole]) || 0;
    const full = count >= def.maxCount;
    const ratio = offeredWage / Math.max(1, def.wagePerDay);
    const chance = Math.min(100, Math.max(5, Math.round(ratio >= 1.15 ? 98 : ratio >= 1 ? 82 : ratio >= 0.8 ? 50 : 18)));
    const mood = chance >= 85 ? '“¡Me encanta esa oferta!”' : (chance >= 55 ? '“Suena razonable, lo pensaré…”' : '“Ese sueldo es demasiado bajo.”');
    const moodCol = chance >= 85 ? '#7dffae' : (chance >= 55 ? '#ffd166' : '#ff7b7b');
    const hireCost = enterpriseMarket.getNextHireCost ? enterpriseMarket.getNextHireCost(selRole) : def.hireCost;
    const curPayroll = enterpriseMarket.getTotalDailyPayroll ? enterpriseMarket.getTotalDailyPayroll() : 0;

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <div>
          <div style="font:800 10px monospace;color:#5ee7ff;letter-spacing:.1em;">NEGOCIACIÓN LABORAL · ${npcName.toUpperCase()}</div>
          <div style="font-size:17px;font-weight:800;">Ofrecer empleo en tu negocio</div>
        </div>
        <button type="button" data-jn-close style="background:#1e2d45;color:#cfd8ea;border:1px solid rgba(255,255,255,.16);border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>
      </div>
      <div style="font-size:12px;color:#b8cbe6;margin-bottom:10px;">Elige la tarea y negocia el sueldo diario. Nómina actual: <b style="color:#ffd166;">${curPayroll} D/día</b></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        ${roles.map((r) => `<button type="button" data-jn-role="${r.id}" style="flex:1;min-width:110px;padding:8px 6px;border-radius:10px;border:1px solid ${selRole === r.id ? '#ffd166' : 'rgba(255,255,255,.16)'};background:${selRole === r.id ? 'rgba(255,209,102,.16)' : '#172338'};color:#fff;font-size:11px;font-weight:700;cursor:pointer;">${r.icon} ${r.title.split(' ')[0]}</button>`).join('')}
      </div>
      <div style="background:#0d1728;border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px;margin-bottom:12px;">
        <div style="font-size:12px;color:#d6e6ff;margin-bottom:6px;">${def.desc}</div>
        <div style="font:700 11px monospace;color:#9fc0e8;">Plazas: ${count}/${def.maxCount} · Sueldo base sugerido: ${def.wagePerDay} D/día · Alta: ${hireCost} D</div>
      </div>
      <label style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px;">
        <span>Sueldo ofrecido:</span>
        <span style="color:#7dffae;">${offeredWage} D / día</span>
      </label>
      <input type="range" data-jn-wage min="4" max="28" step="1" value="${offeredWage}" style="width:100%;margin-bottom:10px;">
      <div style="font-size:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:${moodCol};font-style:italic;">${mood}</span>
        <span style="font:800 11px monospace;color:${moodCol};">${chance}% aceptación</span>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" data-jn-close style="padding:8px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:#1b2940;color:#dce8ff;font-weight:700;cursor:pointer;">Cancelar</button>
        <button type="button" data-jn-submit ${full ? 'disabled' : ''} style="padding:8px 14px;border-radius:9px;border:none;background:${full ? '#334155' : 'linear-gradient(135deg,#f59e0b,#fbbf24)'};color:${full ? '#94a3b8' : '#14171d'};font-weight:800;cursor:${full ? 'default' : 'pointer'};">
          ${full ? 'Plantilla completa' : `Proponer contrato (${hireCost} D)`}
        </button>
      </div>
    `;

    box.querySelectorAll('[data-jn-close]').forEach((b) => b.addEventListener('click', close));
    box.querySelectorAll('[data-jn-role]').forEach((b) => {
      b.addEventListener('click', () => {
        selRole = b.dataset.jnRole;
        offeredWage = WORKER_ROLES[selRole].wagePerDay;
        render();
      });
    });
    const slider = box.querySelector('[data-jn-wage]');
    if (slider) slider.addEventListener('input', () => { offeredWage = Number(slider.value); render(); });
    const submit = box.querySelector('[data-jn-submit]');
    if (submit && !full) {
      submit.addEventListener('click', () => {
        const roll = Math.random() * 100;
        if (roll > chance) {
          showClueToast('Oferta rechazada', `${npcName} rechazó ${offeredWage} D/día. Intenta ofrecer un poco más.`);
          close();
          return;
        }
        const res = enterpriseMarket.hireWorker(selRole, { customName: npcName, wagePerDay: offeredWage, hireCost });
        if (!res.ok) {
          showClueToast('Contratación', res.error || 'No se pudo contratar.');
        } else {
          showClueToast('🤝 ¡Contrato aceptado!', `${npcName} ahora es ${def.title} por ${offeredWage} D/día.`);
          updateHUD();
        }
        close();
      });
    }
  };

  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  render();
}

function openSepultureroModal() {
  if (!mexicanLore) return;
  const old = document.getElementById('hk-sepulturero-modal');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.id = 'hk-sepulturero-modal';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:10060;background:rgba(4,9,18,0.82);display:flex;align-items:center;justify-content:center;padding:18px;';
  const box = document.createElement('div');
  box.style.cssText = 'width:min(420px,100%);background:linear-gradient(155deg,#1f1a17,#100e0d);border:1px solid rgba(212,180,131,.45);border-radius:16px;padding:18px;color:#fff3d6;font-family:system-ui,sans-serif;';
  wrap.appendChild(box);
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  const render = () => {
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <div>
          <div style="font:800 10px monospace;color:#d4b483;letter-spacing:.12em;">PANTEÓN DEL VALLE</div>
          <div style="font-size:18px;font-weight:800;">El Sepulturero</div>
        </div>
        <button type="button" data-sp-close style="background:#2d2520;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>
      </div>
      <div style="font-size:12px;color:#d9c4a3;margin-bottom:12px;">
        Vacías: <b>${mexicanLore.emptyBottles}</b> · Con tierra: <b>${mexicanLore.filledBottles}</b> · Escudo cartón: <b>${mexicanLore.shieldHp}%</b>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" data-sp-buy="bottles" style="padding:10px;border-radius:10px;border:1px solid #d4b483;background:#3a2d22;color:#fff3d6;font-weight:700;cursor:pointer;">🍾 Comprar 5 botellas vacías (120 D)</button>
        <button type="button" data-sp-buy="shield" style="padding:10px;border-radius:10px;border:1px solid #7dffae;background:#1e3528;color:#d9ffe9;font-weight:700;cursor:pointer;">🛡 Comprar escudo de cartón (90 D)</button>
        <button type="button" data-sp-buy="refill" style="padding:10px;border-radius:10px;border:1px solid #f59e0b;background:#3a2b15;color:#fde68a;font-weight:700;cursor:pointer;">⛱ Rellenar botellas con arena (R)</button>
        <button type="button" data-sp-buy="war" style="padding:10px;border-radius:10px;border:none;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;font-weight:800;cursor:pointer;">⚔ Iniciar Guerra de Botellas (Equipo Verde vs Rojo)</button>
      </div>
      <div style="margin-top:10px;font-size:11px;color:#b8a384;">Tip: Lanza botellas con tierra con <b>F</b> y rellena en la arena con <b>R</b>.</div>
    `;
    box.querySelector('[data-sp-close]').addEventListener('click', close);
    box.querySelector('[data-sp-buy="bottles"]').addEventListener('click', () => { mexicanLore.buyBottles(5, 120); render(); });
    box.querySelector('[data-sp-buy="shield"]').addEventListener('click', () => { mexicanLore.buyCardboardShield(90); render(); });
    box.querySelector('[data-sp-buy="refill"]').addEventListener('click', () => { mexicanLore.refillBottles(); render(); });
    box.querySelector('[data-sp-buy="war"]').addEventListener('click', () => { mexicanLore.startBottleWar(); close(); });
  };
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  render();
}

// Atajos rápidos en pie: R rellena botellas con arena, F lanza botella con tierra
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (!state.started || state.mode !== 'foot' || !mexicanLore) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space' && momentsOfWonder && momentsOfWonder.active) {
      momentsOfWonder.close();
      return;
    }
    if (e.code === 'KeyR' && mexicanLore.emptyBottles > 0) {
      mexicanLore.refillBottles();
    } else if (e.code === 'KeyF' && (mexicanLore.filledBottles > 0 || mexicanLore.warActive)) {
      const yaw = cam.yaw || player.yaw || 0;
      const dir = { x: -Math.sin(yaw), z: -Math.cos(yaw) };
      mexicanLore.throwBottle({ x: player.x, y: player.y, z: player.z, isPlayer: true }, dir, 'ally');
    }
  });
}

function openRealEstateModal(npc) {
  if (!realEstate || !npc) return;
  const record = realEstate.registerNpc(npc);
  if (!record) {
    showClueToast('Inmobiliaria', 'Ya hay 100 compradores registrados.');
    return;
  }
  realEstateNpc = { npc, record };
  selectedRealEstatePhotoId = null;
  state.realEstateOpen = true;
  const modal = $('realestate-modal');
  if (modal) modal.classList.remove('hidden');
  document.exitPointerLock();
  if (uiNav) uiNav.open(modal, { onBack: closeRealEstateModal, hint: '<b>Esc</b> CERRAR' });
  renderRealEstateModal();
}

async function renderRealEstateModal() {
  const body = $('re-body');
  if (!body || !realEstateNpc || !realEstate) return;
  const { record } = realEstateNpc;
  const house = realEstate.getNpcHouse(record.id);
  const summary = realEstate.getSummary();
  if (!house) {
    body.innerHTML = `<div class="re-empty">
      <h3>${escapeHtml(record.name)}</h3>
      <p>No hay casas despejadas disponibles. Captura un fantasma de noche con la linterna, libéralo en una casa y vuelve a hablar conmigo.</p>
      <p class="re-meta">Casas despejadas: ${summary.cleared} / ${MAX_HOUSES} · Compradores: ${summary.npcs} / 100</p>
      <button type="button" class="btn ghost" data-re-close>Cerrar</button>
    </div>`;
    const closeBtn = body.querySelector('[data-re-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeRealEstateModal);
    return;
  }
  if (house.status === 'sold') {
    body.innerHTML = `<div class="re-empty">
      <h3>${escapeHtml(record.name)}</h3>
      <p>Ya compré ${escapeHtml(house.name)}. Gracias por la venta.</p>
      <button type="button" class="btn ghost" data-re-close>Cerrar</button>
    </div>`;
    const closeBtn = body.querySelector('[data-re-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeRealEstateModal);
    return;
  }

  const photos = await mediaStore.list('photos');
  const housePhotos = photos.filter((photo) => photo && photo.houseId === house.id);
  if (!selectedRealEstatePhotoId || !housePhotos.some((photo) => photo.id === selectedRealEstatePhotoId)) {
    selectedRealEstatePhotoId = housePhotos.length ? housePhotos[0].id : null;
  }
  const distance = Math.round(Math.hypot(house.x - player.x, house.z - player.z));
  const photoHtml = housePhotos.length
    ? `<div class="re-photos">${housePhotos.map((photo) => `
        <button type="button" class="re-photo ${photo.id === selectedRealEstatePhotoId ? 'selected' : ''}" data-photo-id="${photo.id}">
          <img src="${photo.dataUrl}" alt="${escapeHtml(house.name)}" />
        </button>`).join('')}</div>`
    : '<p class="re-warning">No tienes fotos de esta casa. Toma una con el modo foto (P) cerca de ella.</p>';

  body.innerHTML = `
    <div class="re-headline">
      <div>
        <small>COMPRADOR</small>
        <h3>${escapeHtml(record.name)}</h3>
        <span>${escapeHtml(record.role || 'Vecino')} · interesado en ${escapeHtml(house.name)}</span>
      </div>
      <div class="re-house-meta">
        <b>${escapeHtml(house.name)}</b>
        <span>X ${Math.round(house.x)} · Z ${Math.round(house.z)} · ${distance} m</span>
      </div>
    </div>
    <div class="re-actions">
      <button type="button" class="btn ghost" data-re-map>Marcar casa en el mapa</button>
      <button type="button" class="btn ghost" data-re-close>Cerrar</button>
    </div>
    <div class="re-section">
      <b>1. Foto de la casa</b>
      ${photoHtml}
    </div>
    <div class="re-section">
      <b>2. Reseña</b>
      <textarea id="re-review" rows="5" placeholder="Escribe una reseña sincera de la casa...">${escapeHtml(house.review || '')}</textarea>
      <small class="re-hint">La reseña debe mencionar la casa y tener al menos 20 caracteres.</small>
    </div>
    <div id="re-response" class="re-response"></div>
    <button type="button" class="btn primary" id="re-submit">Enviar reseña</button>
  `;

  body.querySelectorAll('[data-photo-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedRealEstatePhotoId = btn.dataset.photoId;
      body.querySelectorAll('[data-photo-id]').forEach((other) => other.classList.toggle('selected', other === btn));
    });
  });
  const mapBtn = body.querySelector('[data-re-map]');
  if (mapBtn) mapBtn.addEventListener('click', () => {
    setWaypoint(house.x, house.z, house.name, false);
    showClueToast('Mapa', house.name + ' marcada como destino.');
    closeRealEstateModal();
    requestLock();
  });
  body.querySelectorAll('[data-re-close]').forEach((btn) => btn.addEventListener('click', closeRealEstateModal));
  const submit = body.querySelector('#re-submit');
  if (submit) submit.addEventListener('click', submitRealEstateReview);
}

function closeRealEstateModal() {
  state.realEstateOpen = false;
  realEstateNpc = null;
  selectedRealEstatePhotoId = null;
  const modal = $('realestate-modal');
  if (modal) modal.classList.add('hidden');
  if (uiNav) uiNav.close(modal);
  if (state.started && !state.dialogueState && !state.journalOpen && !state.chatOpen && !state.mapOpen && !state.controlsOpen && !state.inventoryOpen && !state.codexOpen && !state.galleryOpen && !state.collectionsOpen) {
    requestLock();
  }
}

function submitRealEstateReview() {
  if (!realEstate || !realEstateNpc) return;
  const body = $('re-body');
  const review = body && body.querySelector('#re-review') ? body.querySelector('#re-review').value : '';
  const response = body && body.querySelector('#re-response') ? body.querySelector('#re-response') : null;
  const { record } = realEstateNpc;
  const house = realEstate.getNpcHouse(record.id);
  if (!house) return;
  const result = realEstate.evaluate(record.id, house.id, review, selectedRealEstatePhotoId);
  if (response) {
    response.className = 're-response ' + (result.ok ? 'ok' : 'error');
    response.textContent = result.ok
      ? '¡Trato hecho! ' + house.name + ' vendida por ' + result.price + ' Draccoins.'
      : (result.reason || 'No me convence la reseña.');
  }
  if (result.ok) {
    const submit = body ? body.querySelector('#re-submit') : null;
    if (submit) {
      submit.textContent = 'Cerrar';
      submit.onclick = closeRealEstateModal;
    }
    realEstateNpc = null;
  }
}

function openDiscoveries() {
  let overlay = document.getElementById('discoveries-modal');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'discoveries-modal';
    overlay.className = 'discoveries-modal';
    document.body.appendChild(overlay);
  }
  const list = observatory ? observatory.discoveryList() : [];
  const done = observatory ? observatory.discoveredCount() : 0;
  const cards = list.map((c) => `<article class="disc-card ${c.discovered ? 'done' : 'locked'}">
      <div class="disc-badge">${c.discovered ? 'OK' : '??'}</div>
      <h4>${escapeHtml(c.name)}</h4>
      <small>${c.discovered ? escapeHtml(c.fact) : 'Sin descubrir · usa el observatorio de noche'}</small>
    </article>`).join('');
  overlay.innerHTML = `<div class="disc-panel">
      <div class="disc-head">
        <h2>Descubrimientos astronómicos</h2>
        <button type="button" class="btn small ghost" data-disc-close>Cerrar</button>
      </div>
      <p class="disc-sub">${done} / ${list.length} constelaciones descubiertas</p>
      <div class="disc-grid">${cards}</div>
    </div>`;
  overlay.classList.add('show');
  const close = () => {
    overlay.classList.remove('show');
    window.removeEventListener('keydown', onKey, true);
    if (state.started) requestLock();
  };
  const onKey = (e) => { if (e.code === 'Escape' || e.code === 'KeyB') { e.preventDefault(); e.stopPropagation(); close(); } };
  overlay.querySelector('[data-disc-close]').onclick = close;
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
  window.addEventListener('keydown', onKey, true);
  document.exitPointerLock();
}

function onMineralCollected(res) {
  if (!res) return;
  let ecoNote = '';
  if (coreEconomy) {
    const ext = coreEconomy.recordMineralExtraction(res);
    if (ext) {
      const ready = Array.isArray(ext.readyRecipes) && ext.readyRecipes.length
        ? ` · ✨ Listo para forjar: ${ext.readyRecipes[0].name}`
        : '';
      ecoNote = ` · +${ext.added} a Forja${ext.bonus > 0 ? ' (¡Veta Doble!)' : ''}${ready} [7]`;
    }
  }
  if (livingTerritory) {
    livingTerritory.onMineralExtractedAt(player.x, player.z, res);
  }
  if (worldSync && worldSync.online) {
    worldSync.extract(res.id).catch(() => {});
  }
  const tag = res.isNew ? 'NUEVO MINERAL DESCUBIERTO' : 'MINERAL RECOLECTADO';
  showClueToast(
    `${tag} · ${res.name} (${res.rarity})`,
    `${res.placeName} · Registro: ${res.totalFound}/${res.totalCatalog}${ecoNote}`
  );
  if (state.collectionsOpen) renderCollections('minerals');
}

function openCollections(initialTab = 'houses') {
  if (!realEstate && initialTab !== 'minerals') return;
  if ($('pause').classList.contains('show')) hidePause();
  state.collectionsOpen = true;
  const modal = $('collections-modal');
  if (modal) modal.classList.remove('hidden');
  document.exitPointerLock();
  renderCollections(typeof initialTab === 'string' ? initialTab : 'houses');
  if (uiNav) uiNav.open(modal, { onBack: closeCollections, hint: '<b>Esc</b> CERRAR' });
}

function closeCollections() {
  state.collectionsOpen = false;
  const modal = $('collections-modal');
  if (modal) modal.classList.add('hidden');
  if (uiNav) uiNav.close(modal);
  if (state.started && !state.dialogueState && !state.journalOpen && !state.chatOpen && !state.mapOpen && !state.controlsOpen && !state.inventoryOpen && !state.codexOpen && !state.galleryOpen && !state.realEstateOpen) {
    requestLock();
  }
}

function ghostIconSvg() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V10a7 7 0 0 1 14 0v10l-2.5-2-2.5 2-2-2-2.5 2L7 18l-2 2Z"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/></svg>';
}

const PET_ALBUM_KEY = 'hikland_pet_album_v1';

function loadPetAlbum() {
  try {
    const raw = JSON.parse(localStorage.getItem(PET_ALBUM_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function savePetAlbum(list) {
  try {
    localStorage.setItem(PET_ALBUM_KEY, JSON.stringify(list));
  } catch (e) { /* noop */ }
}

function recordPetPhoto(pet) {
  if (!pet || !pet.breed) return;
  const list = loadPetAlbum();
  let entry = pet.petId ? list.find((item) => item.petId === pet.petId) : null;
  if (!entry) entry = list.find((item) => item.breed === pet.breed && !item.capturedAt && !item.petId);
  if (!entry) {
    entry = {
      id: 'petphoto_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      petId: pet.petId || null,
      breed: pet.breed,
      photographedAt: Date.now()
    };
    list.push(entry);
  }
  entry.petId = pet.petId || entry.petId || null;
  entry.breed = pet.breed;
  entry.species = pet.species || entry.species || '';
  entry.fact = pet.fact || entry.fact || '';
  entry.photoId = pet.photoId || entry.photoId || null;
  savePetAlbum(list);
}

function markPetCaptured(pet) {
  if (!pet || !pet.breed) return;
  const list = loadPetAlbum();
  let entry = pet.id ? list.find((item) => item.petId === pet.id) : null;
  if (!entry) entry = list.find((item) => item.breed === pet.breed && !item.capturedAt);
  if (entry) {
    entry.capturedAt = pet.capturedAt || Date.now();
    entry.petId = pet.id || entry.petId || null;
    if (pet.photoId) entry.photoId = pet.photoId;
    savePetAlbum(list);
  }
}

function hydrateCollectionPhotos(body) {
  if (!body) return;
  body.querySelectorAll('[data-photo]').forEach((card) => {
    const id = card.dataset.photo;
    if (!id) return;
    mediaStore.get('photos', id).then((photo) => {
      if (photo && photo.dataUrl) {
        const title = card.parentElement && card.parentElement.querySelector('h4');
        card.innerHTML = '<img src="' + photo.dataUrl + '" alt="' + escapeHtml(title ? title.textContent : 'Foto') + '" />';
      }
    });
  });
}

async function renderCollections(tab = 'houses') {
  const body = $('col-body');
  if (!body) return;
  const modal = $('collections-modal');
  if (modal) {
    modal.querySelectorAll('[data-col-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.colTab === tab);
    });
  }
  if (tab === 'minerals') {
    const list = mineralSystem ? mineralSystem.getRegistry() : [];
    const foundCount = list.filter((m) => m.found).length;
    const totalSamples = list.reduce((acc, m) => acc + (m.count || 0), 0);
    const groups = [
      { key: 'cascada', title: 'Zona Alta · Riscos de la Cascada y Cumbres' },
      { key: 'arido', title: 'Cerros Áridos · Laderas de Roca Roja' },
      { key: 'gruta', title: 'Grutas Profundas y Cámaras Ocultas' }
    ];
    let html = `<div class="col-counts">
      <span><b>${foundCount}</b> / ${list.length} minerales descubiertos</span>
      <span><b>${totalSamples}</b> muestras recolectadas</span>
      <span>Usa <b>[E]</b> o <b>[F]</b> cerca de un cristal en montañas y grutas</span>
    </div>`;
    for (const g of groups) {
      const items = list.filter((m) => m.zoneKey === g.key);
      html += `<h3 style="color:#ffd966;font-size:.76rem;margin:12px 0 8px;letter-spacing:.06em;text-transform:uppercase;">${escapeHtml(g.title)}</h3>`;
      html += '<div class="col-grid">';
      for (const m of items) {
        const badgeStyle = `display:inline-block;padding:2px 7px;border-radius:999px;font-size:.54rem;font-weight:800;border:1px solid ${m.rarityColor};color:${m.rarityColor};margin-bottom:6px;`;
        html += `<article class="col-card ${m.found ? 'sold' : ''}" style="${m.found ? '' : 'opacity:.62;'}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="${badgeStyle}">${escapeHtml(m.rarity)}</span>
            <small style="margin:0;color:${m.found ? '#7dffae' : '#8fa2c4'};">${m.found ? '×' + m.count : 'Sin hallar'}</small>
          </div>
          <h4>${m.found ? escapeHtml(m.name) : '??? · Mineral de ' + escapeHtml(g.key === 'gruta' ? 'gruta oculta' : g.key === 'arido' ? 'roca roja' : 'altura')}</h4>
          <span>${m.found ? escapeHtml(m.desc) : 'Explora ' + escapeHtml(m.zone) + ' para descubrirlo.'}</span>
          <small>${m.found && m.firstPlace ? 'Hallado en: ' + escapeHtml(m.firstPlace) : escapeHtml(m.zone)}</small>
        </article>`;
      }
      html += '</div>';
    }
    body.innerHTML = html;
    return;
  }
  if (!realEstate) return;
  const summary = realEstate.getSummary();
  const collections = realEstate.getCollections();
  const counts = `<div class="col-counts">
    <span><b>${summary.sold}</b> / ${summary.totalHouses} agradecidas</span>
    <span><b>${summary.available}</b> con criatura rescatada</span>
    <span><b>${collections.ghosts.length}</b> mascotas y espíritus</span>
    <span><b>${summary.captured}</b> por entregar</span>
  </div>`;

  if (tab === 'ghosts') {
    const ghosts = collections.ghosts;
    const album = loadPetAlbum();
    const cards = [];
    const usedAlbum = new Set();
    for (const ghost of ghosts) {
      let photoId = ghost.photoId || null;
      const albumEntry = album.find((item) => item.petId === ghost.id)
        || album.find((item) => item.breed === ghost.breed && item.photoId && (!photoId || item.photoId === photoId))
        || null;
      if (albumEntry) {
        usedAlbum.add(albumEntry.id);
        if (!photoId) photoId = albumEntry.photoId;
      }
      const house = ghost.deliveredTo ? realEstate.getHouse(ghost.deliveredTo) : null;
      const label = ghost.breed || ghost.latinName || 'Criatura';
      const species = ghost.species ? ' (' + escapeHtml(ghost.species) + ')' : '';
      const status = ghost.status === 'delivered'
        ? 'A salvo en ' + escapeHtml(house ? house.name : 'una casa')
        : (ghost.status === 'captured' ? 'Rescatada' : 'Identificada');
      cards.push(`<article class="col-card ghost">
        ${photoId ? `<div class="col-photo" data-photo="${escapeHtml(photoId)}"></div>` : `<div class="col-ghost-icon">${ghostIconSvg()}</div>`}
        <h4>${escapeHtml(label)}${species}</h4>
        <span>${status}</span>
        <small>${ghost.fact ? escapeHtml(ghost.fact) + ' · ' : ''}${new Date(ghost.capturedAt || Date.now()).toLocaleDateString()}</small>
      </article>`);
    }
    for (const entry of album) {
      if (usedAlbum.has(entry.id) || entry.capturedAt) continue;
      cards.push(`<article class="col-card ghost">
        ${entry.photoId ? `<div class="col-photo" data-photo="${escapeHtml(entry.photoId)}"></div>` : `<div class="col-ghost-icon">${ghostIconSvg()}</div>`}
        <h4>${escapeHtml(entry.breed || 'Mascota')}${entry.species ? ' (' + escapeHtml(entry.species) + ')' : ''}</h4>
        <span>Identificada · aún sin rescatar</span>
        <small>${entry.fact ? escapeHtml(entry.fact) + ' · ' : ''}${new Date(entry.photographedAt || Date.now()).toLocaleDateString()}</small>
      </article>`);
    }
    const wildAlbum = loadWildAnimalAlbum();
    const wildList = Object.values(wildAlbum).filter((w) => w && (w.photographed || w.capturedCount > 0));
    for (const w of wildList) {
      const stored = (Number(w.capturedCount) || 0) > 0;
      cards.push(`<article class="col-card ${stored ? 'sold' : 'ghost'}">
        ${w.photoId ? `<div class="col-photo" data-photo="${escapeHtml(w.photoId)}"></div>` : `<div class="col-ghost-icon">${ghostIconSvg()}</div>`}
        <h4>${escapeHtml(w.name || w.kind)} ${stored ? '· ×' + w.capturedCount : ''}</h4>
        <span>${stored ? 'Almacenado con linterna' : 'Fotografiado · apunta con linterna (L)'}</span>
        <small>${escapeHtml(w.habitat || 'Hikland')}${w.fact ? ' · ' + escapeHtml(w.fact) : ''}</small>
      </article>`);
    }
    body.innerHTML = counts + (cards.length
      ? `<div class="col-grid">${cards.join('')}</div>`
      : '<p class="re-empty">Aún no has almacenado mascotas ni animales. Fotografía cualquier animal o mascota (P) y apúntale con la linterna (L) para cargar su barra y almacenarlo.</p>');
    hydrateCollectionPhotos(body);
    return;
  }

  const houses = collections.houses;
  const cards = houses.map((house) => {
    const paid = house.status === 'paid' || house.status === 'sold';
    return `<article class="col-card house ${paid ? 'sold' : 'available'}">
      <div class="col-photo" data-photo="${house.photoId || ''}">${paid ? 'Gracias' : 'A salvo'}</div>
      <h4>${escapeHtml(house.name)}</h4>
      <span>${paid ? 'Vecino agradecido' : 'Criatura rescatada · sin agradecer'}</span>
      <small>${house.petBreed ? escapeHtml(house.petBreed) + ' · ' : ''}X ${Math.round(house.x)} · Z ${Math.round(house.z)}</small>
    </article>`;
  }).join('');
  const pending = Math.max(0, summary.totalHouses - houses.length);
  body.innerHTML = counts
    + (houses.length ? `<div class="col-grid">${cards}</div>` : '<p class="re-empty">Aún no hay casas con criaturas rescatadas. Rescata de noche y llévalas a una casa.</p>')
    + `<p class="col-pending">Faltan ${pending} casas por completar.</p>`;

  hydrateCollectionPhotos(body);
}

function buildRallyPortal() {
  if (!scene || !terrain) return;
  if (rallyPortal && rallyPortal.parent) rallyPortal.parent.remove(rallyPortal);
  rallyPortal = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.12, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  ring.position.y = 2.2;
  rallyPortal.add(ring);
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(2.05, 32),
    new THREE.MeshBasicMaterial({ color: 0x3ddcff, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  inner.position.y = 2.2;
  rallyPortal.add(inner);
  const base = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 2.8, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.05;
  rallyPortal.add(base);
  const x = 6;
  const z = -20;
  const y = world && world.getGround ? world.getGround(x, z, 5) : terrain.heightAt(x, z);
  rallyPortal.position.set(x, y, z);
  state.rallyPortalPos = { x, y, z };
  scene.add(rallyPortal);
  refreshRallyPortal();
}

function refreshRallyPortal() {
  if (!rallyPortal) return;
  rallyPortal.visible = !!(realEstate && realEstate.progress.rallyUnlocked);
}

function nearRallyPortal() {
  if (!rallyPortal || !rallyPortal.visible || !state.rallyPortalPos) return false;
  return Math.hypot(player.x - state.rallyPortalPos.x, player.z - state.rallyPortalPos.z) < 5;
}

function enterRallyPortal() {
  if (!nearRallyPortal()) return false;
  location.href = '../rally/index.html?track=villa_hikland';
  return true;
}

// ---------- GUÍA INTERACTIVA ----------
function renderTutorial() {
  if (!tutorialSystem) return;
  const steps = $('tutorial-steps');
  const count = $('tutorial-count');
  const chip = $('tutorial-chip');
  if (!steps) return;
  const current = tutorialSystem.currentStep();
  const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';
  steps.innerHTML = TUTORIAL_STEPS.map((step, index) => {
    const done = tutorialSystem.isDone(step.id);
    const isCurrent = !!current && current.id === step.id;
    return `<div class="tut-step ${done ? 'done' : ''} ${isCurrent ? 'current' : ''}">
      <span class="tut-check">${done ? checkSvg : (index + 1)}</span>
      <div class="tut-body"><b>${escapeHtml(step.title)}</b><p>${escapeHtml(step.text)}</p></div>
    </div>`;
  }).join('');
  if (count) count.textContent = tutorialSystem.progressCount + '/' + tutorialSystem.total;
  if (chip) {
    const title = current ? current.title : 'Completada';
    chip.innerHTML = '<span class="tut-chip-mark">!</span> Guía · <b>'
      + tutorialSystem.progressCount + '/' + tutorialSystem.total + '</b> · ' + escapeHtml(title);
  }
}

function updateTutorialVisibility() {
  if (!tutorialSystem) return;
  const panel = $('tutorial-panel');
  const chip = $('tutorial-chip');
  if (!panel || !chip) return;
  const suppress = state.photoMode || state.galleryOpen || state.mapOpen
    || state.realEstateOpen || state.collectionsOpen || state.musicShopOpen || state.shopOpen || state.inventoryOpen
    || state.codexOpen || state.controlsOpen || state.dialogueState || state.chatOpen
    || $('pause').classList.contains('show');
  const showPanel = state.tutorialOpen && !suppress;
  const showChip = !state.tutorialOpen && !suppress && !tutorialSystem.skipped && !tutorialSystem.allDone;
  panel.classList.toggle('hidden', !showPanel);
  chip.classList.toggle('hidden', !showChip);
}

function resumePointerAfterTutorial() {
  if (state.started && !state.touchControlsActive
    && !state.journalOpen && !state.chatOpen && !state.mapOpen && !state.controlsOpen
    && !state.inventoryOpen && !state.codexOpen && !state.galleryOpen
    && !state.realEstateOpen && !state.collectionsOpen && !state.musicShopOpen && !state.shopOpen
    && !$('pause').classList.contains('show')) {
    requestLock();
  }
}

function openTutorial() {
  if (!tutorialSystem) return;
  if ($('pause').classList.contains('show')) hidePause();
  state.tutorialOpen = true;
  if (document.pointerLockElement) document.exitPointerLock();
  renderTutorial();
  updateTutorialVisibility();
}

function closeTutorial() {
  state.tutorialOpen = false;
  updateTutorialVisibility();
  resumePointerAfterTutorial();
}

function toggleTutorial(force) {
  if (!tutorialSystem) return;
  const next = typeof force === 'boolean' ? force : !state.tutorialOpen;
  if (next) openTutorial();
  else closeTutorial();
}

function skipTutorial() {
  if (!tutorialSystem) return;
  tutorialSystem.skip();
  state.tutorialOpen = false;
  renderTutorial();
  updateTutorialVisibility();
  resumePointerAfterTutorial();
  showClueToast('Guía', 'Guía saltada. Puedes volver a abrirla en Pausa > Guía / Tutorial.');
}

function tutorialNext() {
  if (!tutorialSystem) return;
  const current = tutorialSystem.currentStep();
  if (!current) {
    closeTutorial();
    return;
  }
  completeTutorialStep(current.id);
}

function completeTutorialStep(id) {
  if (!tutorialSystem) return false;
  if (tutorialSystem.isDone(id)) return false;
  const step = TUTORIAL_STEPS.find((item) => item.id === id);
  const ok = tutorialSystem.complete(id);
  if (!ok) return false;
  renderTutorial();
  if (!tutorialSystem.skipped) {
    showClueToast('Guía completada', step ? step.title : id);
  }
  if (tutorialSystem.allDone && !tutorialSystem.skipped) {
    showClueToast('Guía completa', 'Ya conoces los controles básicos de Hikland.');
  }
  updateTutorialVisibility();
  return true;
}

function maybeAutoOpenTutorial() {
  if (!tutorialSystem || tutorialAutoShown) return;
  if (!state.started || state.questMode) return;
  tutorialAutoShown = true;
  if (tutorialSystem.skipped || tutorialSystem.allDone) return;
  // No abrir el panel automaticamente: deja el chip y la camara libre al iniciar.
  // El jugador lo muestra/oculta con Q o con el boton de golpe del mando.
  state.tutorialOpen = false;
  renderTutorial();
  updateTutorialVisibility();
}

// ---------- ECOSISTEMA DE CURIOSIDAD VIVA · EXOESQUELETO Y PLANES PARALELOS ----------
function currentEcologyEnv() {
  return {
    dayFactor: state.dayFactor,
    dayTime: state.dayTime,
    season: state.season,
    rain: lastWeatherState ? lastWeatherState.rain : 0,
    snow: lastWeatherState ? lastWeatherState.snow : 0,
    overcast: lastWeatherState ? lastWeatherState.overcast : 0
  };
}

function studyInstrumentAcoustics(item, phys) {
  if (!exoskeleton || !item) return;
  const hz = (phys && phys.baseHz) || 432;
  exoskeleton.applyCodePatchObject({ acousticFreqHz: hz });
  const res = exoskeleton.addKnowledge('acustica', 16, `Estudio acústico de ${item.name} (${hz} Hz)`, 'ac_' + item.id);
  if (parallelLog) parallelLog.completeStep('plan_a', 'a1', `Frecuencia ${hz} Hz codificada en el módulo de Pulso Sónico.`);
  if (audio) {
    audio.ensureStarted();
    exoskeleton.playAcousticSynth(audio, hz, exoskeleton.state.codeConfig.acousticMode);
  }
  showClueToast('Acústica ➔ Código Exo', `${item.name} (${hz} Hz) integrado al Pulso Sónico. Acústica: ${exoskeleton.progressFor('acustica')}%${res.leveledUp ? ' · ¡NIVEL ' + res.newLevel + '!' : ''}`);
  updateExoHud();
}

function experimentAtShop(shopType, itemId) {
  if (!exoskeleton) return;
  const info = SHOP_KNOWLEDGE_PRINCIPLES[shopType];
  if (!info) return;
  const item = getShopItem(shopType, itemId);
  const label = item ? item.name : itemId;
  if (shopType === 'ilusionismo') {
    exoskeleton.applyCodePatchObject({ opticRefractionN: 1.72, spectralBand: 'sigilo' });
  } else if (shopType === 'optica') {
    exoskeleton.applyCodePatchObject({ opticRefractionN: 1.88, spectralBand: 'espectral' });
  } else if (shopType === 'botanica') {
    exoskeleton.applyCodePatchObject({ bioPurifyRadius: 16, bioConversionRate: 1.5 });
  } else if (shopType === 'aeronautica') {
    exoskeleton.applyCodePatchObject({ acousticMode: 'impulso', acousticFreqHz: 528 });
  } else if (shopType === 'tecno') {
    exoskeleton.applyCodePatchObject({ resilienceProfile: 'adaptacion_total' });
  }
  const res = exoskeleton.addKnowledge(info.discipline, 18, `Experimento en ${shopType}: ${label}`, 'exp_' + itemId);
  if (parallelLog) {
    if (shopType === 'ilusionismo' || shopType === 'optica') {
      parallelLog.completeStep('plan_d', 'd1', `Principio óptico de ${label} codificado en el exoesqueleto.`);
    } else if (shopType === 'botanica') {
      parallelLog.completeStep('plan_b', 'b1', `Bioquímica de ${label} integrada al exoesqueleto.`);
    }
  }
  if (audio && audio.ctx) {
    if (info.discipline === 'optica') exoskeleton.playOpticalChime(audio);
    else if (info.discipline === 'botanica') exoskeleton.playBioHarmonic(audio);
    else exoskeleton.playAcousticSynth(audio, exoskeleton.state.codeConfig.acousticFreqHz, exoskeleton.state.codeConfig.acousticMode);
  }
  const disc = DISCIPLINES[info.discipline];
  showClueToast('Código del Exoesqueleto', `${label} ➔ ${disc ? disc.moduleName : info.discipline} (${exoskeleton.progressFor(info.discipline)}%).`);
  updateExoHud();
}

function useExoSonicPulse() {
  if (!exoskeleton || !state.started || state.mode !== 'foot') return;
  const res = exoskeleton.triggerSonicPulse({
    scene,
    player,
    destructibles,
    audio,
    onBarrierPulse: (info) => (resilienceLoop ? resilienceLoop.handleSonicPulseNearBarrier(player, info) : false)
  });
  if (!res.ok) {
    showClueToast('Pulso Sónico', res.reason);
    return;
  }
  if (parallelLog) parallelLog.completeStep('plan_a', 'a1');
  const details = [];
  if (res.broken > 0) details.push(`${res.broken} obstáculo(s) fracturado(s)`);
  if (res.barrierHit) details.push('¡Barrera de la Torre superada!');
  else if (res.propelled) details.push('impulso de onda');
  showClueToast('Pulso Sónico · ' + Math.round(res.freqHz) + ' Hz', details.length ? details.join(' · ') : 'Onda acústica emitida.');
  updateExoHud();
}

function toggleExoSpectral() {
  if (!exoskeleton || !state.started || state.mode !== 'foot') return;
  const res = exoskeleton.toggleSpectralReading({ audio });
  if (!res.ok) {
    showClueToast('Lectura Espectral', res.reason);
    return;
  }
  if (res.active) {
    if (parallelLog) parallelLog.completeStep('plan_d', 'd2', 'Lectura Espectral activada: busca los nodos luminosos ocultos.');
    showClueToast('Lectura Espectral', `Banda "${res.band}" activa (${res.duration} s). Los nodos invisibles son ahora visibles.`);
  } else {
    showClueToast('Lectura Espectral', 'Visor espectral desactivado.');
  }
  applyPlayerVisibility();
  updateExoHud();
}

function useExoBioPurify() {
  if (!exoskeleton || !state.started || state.mode !== 'foot') return;
  const res = exoskeleton.triggerBioPurification({ scene, player, state, audio });
  if (!res.ok) {
    showClueToast('Bio-Purificación', res.reason);
    return;
  }
  if (parallelLog) parallelLog.completeStep('plan_b', 'b3', 'Cúpula de Bio-Purificación activa: protege contra tormentas climáticas.');
  showClueToast('Bio-Energía y Purificación', `Cúpula activa (${res.duration} s · ${res.radius} m). Energía regenerada y microclima purificado.`);
  updateExoHud();
  updateHUD();
}

function interactExoskeletonShrine() {
  if (!exoskeleton) return;
  if (!exoskeleton.isEquipped) {
    if (exoskeleton.state.shatterOccurred && exoskeleton.state.parts && !exoskeleton.state.parts.chest) {
      exoskeleton.restorePart('chest', { scene, player });
    }
    const res = exoskeleton.equip({ scene, player, audio });
    showOnomatopoeia('¡EXO ACTIVO!', { color: '#5ee7ff', cue: 'discover' });
    showClueToast(
      res.firstTime ? '¡Exoesqueleto encontrado en G. De la Unión!' : 'Exoesqueleto acoplado',
      'Superpoderes activos: Super Velocidad, Super Salto + Doble Salto (Espacio en aire), [1] Pulso Sónico, [2] Lectura Espectral, [3] Bio-Purificación, [4] Propulsores Jet, [F] Escáner.'
    );
  } else {
    exoskeleton.unequip();
    showClueToast('Exoesqueleto guardado', 'Dejaste el traje en el pedestal de G. De la Unión. Pulsa E para volver a ponértelo.');
  }
  applyPlayerVisibility();
  updateExoHud();
}

function toggleEquippedExoskeleton() {
  if (!exoskeleton) return;
  if (!exoskeleton.isDiscovered) {
    locateExoskeletonShrine();
    return;
  }
  if (exoskeleton.isEquipped) {
    exoskeleton.unequip();
    showClueToast('Exoesqueleto desacoplado', 'Puedes volver a colocártelo desde la Bitácora (J) o el pedestal.');
  } else {
    exoskeleton.equip({ scene, player, audio });
    showOnomatopoeia('¡EXO ACTIVO!', { color: '#5ee7ff', cue: 'discover' });
    showClueToast('Exoesqueleto acoplado', 'Todos los superpoderes del traje están en línea.');
  }
  applyPlayerVisibility();
  updateExoHud();
}

function locateExoskeletonShrine() {
  if (!exoskeleton || !exoskeleton.shrinePos) return;
  const sp = exoskeleton.shrinePos;
  setWaypoint(sp.x, sp.z, 'Exoesqueleto · G. De la Unión', false);
  showClueToast('Ruta marcada · G. De la Unión', 'El Exoesqueleto te espera en el centro de los edificios Azul, Amarillo, Verde y Rojo. Abre el mapa (M) para Auto o usa /exo en el chat (T).');
}

function useExoJetBoost() {
  if (!exoskeleton || !state.started || state.mode !== 'foot') return;
  const res = exoskeleton.triggerJetBoost({ scene, player, cam, audio });
  if (!res.ok) {
    showClueToast('Modo Jet del Exoesqueleto', res.reason);
    syncFlyIndicator();
    updateExoHud();
    return;
  }
  syncFlyIndicator();
  if (res.active) {
    showClueToast('Modo Jet activado [4]', `Vuelo libre activo (Gasolina ${res.fuelPct}%). Espacio sube · Ctrl baja · Shift turbo · 4 desactiva.`);
  } else {
    showClueToast('Modo Jet desactivado', `Aterrizando (Gasolina restante: ${res.fuelPct}%).`);
  }
  updateExoHud();
}

function scanNearbyFlora() {
  if (!exoskeleton || !floraSystem || !state.started || state.mode !== 'foot') return;
  if (!exoskeleton.isEquipped) {
    showClueToast('Escáner del Exoesqueleto', 'Encuentra y colócate el Exoesqueleto en G. De la Unión (centro de las torres Azul, Amarilla, Verde y Roja).');
    return;
  }
  const hit = floraSystem.scanNear(9.5, currentEcologyEnv());
  if (!hit) {
    showClueToast('Escáner Ecológico', 'Acércate a una planta o hongo (< 9 m) para escanear fotosíntesis y adaptación.');
    return;
  }
  exoskeleton.spawnScanBeam(
    scene,
    new THREE.Vector3(player.x, player.y + 1.25, player.z),
    new THREE.Vector3(hit.node.x, hit.node.y + 0.35, hit.node.z),
    0x7ddc8a
  );
  if (audio && audio.ctx) exoskeleton.playBioHarmonic(audio);
  const scanRes = exoskeleton.recordFloraScan(hit.spec, hit.report);
  if (parallelLog) {
    parallelLog.completeStep('plan_b', 'b1', `Escaneo ecológico de ${hit.spec.name}.`);
    if (Object.keys(exoskeleton.state.scannedSpecies || {}).length >= 2) {
      parallelLog.completeStep('plan_b', 'b2', 'Ciclos ecológicos documentados en Ciencia Viva.');
    }
  }
  const enriched = {
    ...hit.spec,
    desc: `Fotosíntesis: ${hit.report.photosynthesis}% (${hit.report.weatherTag}). ${hit.report.nutrientCycle} ${hit.report.adaptation}`
  };
  showPlantCard(enriched, floraSystem.count(hit.spec.id), !!(scanRes && scanRes.firstScan));
  updateExoHud();
}

function navigateToParallelPlan(plan, showToast = true) {
  if (!plan) return;
  let coords = plan.fallbackCoords || { x: 0, z: 0, name: plan.title };
  if (plan.targetId === 'observatory' && observatoryPos) {
    coords = { x: observatoryPos.x, z: observatoryPos.z, name: 'Observatorio de Hikland' };
  } else if (plan.targetId) {
    const marks = (terrain && terrain.landmarks && terrain.landmarks.length) ? terrain.landmarks : (state.mapLandmarks || []);
    const found = marks.find((m) => m && m.id === plan.targetId);
    if (found) coords = { x: found.x, z: found.z, name: found.name || plan.title };
  }
  setWaypoint(coords.x, coords.z, `${plan.slot} · ${coords.name}`, false);
  if (showToast) {
    showClueToast('Ruta paralela marcada', `${plan.slot}: ${coords.name}. Pulsa M para ver el mapa o seguir el marcador.`);
  }
}

function updateExoHud() {
  if (!exoskeleton || !parallelLog) return;
  const plan = parallelLog.activePlan();
  const equipped = exoskeleton.isEquipped;
  const energyPct = Math.round((exoskeleton.state.energy / Math.max(1, exoskeleton.state.maxEnergy)) * 100);
  const fuelPct = Math.round(exoskeleton.jetFuelRatio * 100);
  const sig = `${equipped ? 1 : 0}|${plan ? plan.id + ':' + plan.status + ':' + plan.progress : ''}|${exoskeleton.firmwareLabel}|${energyPct}|${fuelPct}|${exoskeleton.jetFlightActive ? 1 : 0}|${exoskeleton.spectralActive ? 1 : 0}|${exoskeleton.bioDomeActive ? 1 : 0}|${Math.ceil(exoskeleton.cooldowns.pulso_sonico)}|${Math.ceil(exoskeleton.cooldowns.jet_boost)}`;
  if (exoHudSig === sig) return;
  exoHudSig = sig;
  const slotEl = $('exo-plan-slot');
  const titleEl = $('exo-plan-title');
  const fwEl = $('exo-fw-badge');
  const barEl = $('exo-energy-bar');
  const fuelRow = $('exo-fuel-row');
  const fuelBar = $('exo-fuel-bar');
  const fuelPctEl = $('exo-fuel-pct');
  const locateBtn = $('exo-btn-locate');
  const modsBar = $('exo-mods-bar');

  if (!equipped) {
    if (slotEl) {
      slotEl.textContent = 'EXOESQUELETO SIN EQUIPAR · G. DE LA UNIÓN';
      slotEl.style.color = '#5ee7ff';
    }
    if (titleEl) titleEl.textContent = 'Centro de torres Azul, Amarilla, Verde y Roja';
    if (fwEl) fwEl.textContent = 'PEDESTAL';
    if (barEl) barEl.style.width = '100%';
    if (fuelRow) fuelRow.classList.add('hidden');
    if (locateBtn) locateBtn.classList.remove('hidden');
    if (modsBar) modsBar.classList.add('hidden');
    return;
  }

  if (locateBtn) locateBtn.classList.add('hidden');
  if (modsBar) modsBar.classList.remove('hidden');
  if (fuelRow) {
    fuelRow.classList.remove('hidden');
    fuelRow.classList.toggle('low', fuelPct <= 20);
  }
  if (fuelBar) fuelBar.style.width = fuelPct + '%';
  if (fuelPctEl) fuelPctEl.textContent = fuelPct + '%';
  if (slotEl && plan) {
    const st = plan.status === 'blocked' ? ' · BLOQUEADO (J: DESVIAR)' : (plan.status === 'completed' ? ' · COMPLETADO' : ` · ${plan.progress}% (J: BITÁCORA)`);
    slotEl.textContent = `${plan.slot}${st}`;
    slotEl.style.color = plan.status === 'blocked' ? '#ff8f8f' : (plan.color || '#5ee7ff');
  }
  if (titleEl && plan) titleEl.textContent = plan.title;
  if (fwEl) fwEl.textContent = 'EXO ' + exoskeleton.firmwareLabel;
  if (barEl) barEl.style.width = energyPct + '%';
  const bSpec = $('exo-btn-spectral');
  if (bSpec) bSpec.classList.toggle('active', !!exoskeleton.spectralActive);
  const bBio = $('exo-btn-bio');
  if (bBio) bBio.classList.toggle('active', !!exoskeleton.bioDomeActive);
  const bSonic = $('exo-btn-sonic');
  if (bSonic) bSonic.classList.toggle('active', exoskeleton.cooldowns.pulso_sonico > 0);
  const bJet = $('exo-btn-jet');
  if (bJet) bJet.classList.toggle('active', !!exoskeleton.jetFlightActive || exoskeleton.jetBoostTimer > 0);
}

function inspectNearestBuilding() {
  if (!citizenMarket) {
    showClueToast('Catastro', 'Acércate a una ciudad o villa para inspeccionar edificios.');
    return;
  }
  const near = citizenMarket.getNearestLot(player.x, player.z, 12);
  if (near && near.lot) {
    citizenMarket.openLotInspector(near.lot.id);
    return;
  }
  const cur = terrain && terrain.settlementAt ? terrain.settlementAt(player.x, player.z, 80) : null;
  citizenMarket.openDirectory(cur ? cur.id : 'all');
}

// ---------- DEBUG LOCAL ----------
window.__hiklandSandbox = {
  state, player, cam, keys, THREE,
  get exoskeleton() { return exoskeleton; },
  get parallelLog() { return parallelLog; },
  get resilienceLoop() { return resilienceLoop; },
  get parallelLogUI() { return parallelLogUI; },
  get citizenMarket() { return citizenMarket; },
  get livingCommerce() { return livingCommerce; },
  get vehicleWorkshop() { return vehicleWorkshop; },
  get goldenDirector() { return goldenDirector; },
  get ensenaruaCoast() { return ensenaruaCoast; },
  get mountainRanges() { return mountainRanges; },
  get mineralSystem() { return mineralSystem; },
  get rallyFauna() { return rallyFauna; },
  teleportToEnsenaruaPier() {
    player.x = 795; player.z = 102;
    player.y = world.getGround(player.x, player.z, 4) + 0.35;
    player.velY = 0; player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  teleportToPlayaHermosa() {
    player.x = 964; player.z = 114;
    player.y = world.getGround(player.x, player.z, 4) + 0.35;
    player.velY = 0; player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  teleportToUnionCity() {
    player.x = -492;
    player.z = 650;
    player.y = world.getGround(player.x, player.z, 5) + 0.35;
    player.velY = 0;
    player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  teleportToExoShrine() {
    if (!exoskeleton || !exoskeleton.shrinePos) return false;
    const sp = exoskeleton.shrinePos;
    player.x = sp.x;
    player.z = sp.z + 5.2;
    player.y = world.getGround(player.x, player.z, sp.y) + 0.35;
    player.velY = 0;
    player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  equipExoDebug: () => interactExoskeletonShrine(),
  triggerExoSonic: () => useExoSonicPulse(),
  toggleExoSpectral: () => toggleExoSpectral(),
  triggerExoBio: () => useExoBioPurify(),
  triggerExoJet: () => useExoJetBoost(),
  scanFlora: () => scanNearbyFlora(),
  triggerResilience: (id = 'tormenta_ionosferica') => resilienceLoop ? resilienceLoop.triggerIncident(id, { player }) : false,
  startDialogue: (npc) => startDialogue(npc),
  advanceDialogue: () => advanceDialogue(),
  hasCatMask: () => hasCatMask(),
  get world() { return world; },
  get terrain() { return terrain; },
  get vehicles() { return vehicles; },
  get ammoSystem() { return ammoSystem; },
  get draccoinSystem() { return draccoinSystem; },
  get destructibles() { return destructibles; },
  get ants() { return null; },
  get sacredGarden() { return sacredGarden; },
  get grapple() { return grapple; },
  get parachute() { return parachute; },
  get hiddenGrapple() { return hiddenGrapple; },
  get graphics() { return graphics; },
  get perf() { return perf; },
  get dialogue() { return dialogue; },
  get cars() { return vehicles ? vehicles.cars : []; },
  get audio() { return audio; },
  get camera() { return camera; },
  get playerRoads() { return playerRoads; },
  get realEstate() { return realEstate; },
  get houseAuras() { return houseAuras; },
  get mirrors() { return mirrors; },
  get floraSystem() { return floraSystem; },
  get gasCanSystem() { return gasCanSystem; },
  get wildlife() { return wildlife; },
  get character() { return player.group; },
  info() {
    const active = vehicles && vehicles.active;
    return {
      mode: state.mode,
      zone: state.currentZone,
      started: state.started,
      pos: [player.x, player.y, player.z],
      hp: player.hp,
      ammo: player.ammo,
      coins: player.draccoins,
      draccoins: player.draccoins,
      ownedWeapons: [...(player.ownedWeapons || [])],
      grappleOwned: !!player.grappleOwned,
      grappleAttached: !!(grapple && grapple.attached),
      parachuteActive: !!player.parachuteActive,
      coinItems: draccoinSystem ? draccoinSystem.activeCount() : 0,
      hiddenGrapple: !!(hiddenGrapple && hiddenGrapple.active),
      chunks: world ? world.chunks.size : 0,
      npcs: state.npcs.length,
      enemies: state.enemies.length,
      explosives: state.explosives.length,
      caves: world ? world.caveManager.built.size : 0,
      water: water ? water.visible : false,
      characterChildren: player.group ? player.group.children.length : 0,
      activeCar: active ? { x: active.x, z: active.z, speed: active.speed, fuel: active.fuel } : null,
      mirrors: mirrors ? mirrors.enabled : false,
      dashboard: $('dashboard').classList.contains('show'),
      dialogue: !!state.dialogueState,
      clues: dialogue ? dialogue.getClueList().length : 0,
      questMode: state.questMode,
      questId: state.questId,
      slide: state.slide ? state.slide.id : null,
      questComplete: state.questComplete,
      fly: state.flyMode,
      cyprex: state.cyprex,
      nahual: state.nahual,
      nahualNight: nahualIsNight(),
      sector: !!(world && world.isSector)
    };
  },
  spawnGasCanNear() {
    if (!gasCanSystem) return null;
    return gasCanSystem.spawnAt(player.x + 2.6, player.z);
  },
  spawnCarNear() {
    if (!vehicles || !terrain) return null;
    const car = vehicles.spawnParked({ x: player.x + 3, z: player.z, angle: cam.yaw, preset: 'sedan' }, 'debug');
    car.group.position.y = terrain.heightAt(car.x, car.z) + 0.03;
    return car;
  },
  spawnNpcNear() {
    if (!terrain) return null;
    return createNpc({ x: player.x + 2.2, z: player.z, name: 'Vecino', role: 'ambient_city', color: '#c9a07a' });
  },
  talkNearest() {
    const npc = findNearestNpc(10);
    if (npc) startDialogue(npc);
    return !!npc;
  },
  showPlantCard: (spec, count, firstTime) => showPlantCard(spec, count, firstTime),
  enterNearestCar() {
    if (!vehicles) return false;
    const car = vehicles.findNearest({ x: player.x, z: player.z }, 10);
    if (car) { enterVehicle(car); return true; }
    return false;
  },
  exitCar() {
    if (state.mode === 'drive') { exitVehicle(); return true; }
    return false;
  },
  fire() { fireWeapon(); },
  setAim(v) { state.aiming = !!v; },
  nextSlide() { advanceQuest(); },
  detonateNear() {
    if (state.explosives.length) { explode(state.explosives[0]); return true; }
    return false;
  },
  renderInfo() {
    if (!renderer) return null;
    return {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures
    };
  },
  roofLootInfo() {
    return roofLoot ? roofLoot.debug() : null;
  },
  teleportToRoofLoot(index = 0) {
    if (!roofLoot || !roofLoot.items[index]) return false;
    const item = roofLoot.items[index];
    player.x = item.x;
    player.z = item.z;
    player.y = item.baseY;
    player.velY = 0;
    player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  viewmodelVisible() {
    return !!(viewmodel && viewmodel.group.visible);
  },
  realEstateSummary() {
    return realEstate ? realEstate.getSummary() : null;
  },
  realEstateCollections() {
    return realEstate ? realEstate.getCollections() : null;
  },
  musicShopInfo() {
    return {
      shops: musicShops.map((shop) => ({ id: shop.id, name: shop.name, x: Math.round(shop.x), z: Math.round(shop.z) })),
      summary: musicShopSystem ? musicShopSystem.summary() : null,
      equipped: musicShopSystem ? musicShopSystem.equippedId : null,
      open: state.musicShopOpen
    };
  },
  teleportToMusicShop(index = 0) {
    const shop = musicShops[index];
    if (!shop) return false;
    player.x = shop.x + Math.sin(shop.rot) * 4;
    player.z = shop.z + Math.cos(shop.rot) * 4;
    player.y = world.getGround(player.x, player.z, player.y) + 0.35;
    player.velY = 0;
    player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  openMusicShopDebug(index = 0) {
    const shop = musicShops[index];
    if (!shop) return false;
    openMusicShop(shop);
    return true;
  },
  closeMusicShopDebug() {
    closeMusicShop();
    return true;
  },
  specialtyShopInfo() {
    return {
      shops: specialtyShops.map((shop) => ({ id: shop.id, type: shop.type, name: shop.name, x: Math.round(shop.x), z: Math.round(shop.z) })),
      cafeterias: cafeterias.map((cafe) => ({ id: cafe.id, name: cafe.name, x: Math.round(cafe.x), z: Math.round(cafe.z) })),
      summary: shopSystem ? shopSystem.summary() : null,
      open: state.shopOpen
    };
  },
  teleportToSpecialtyShop(index = 0) {
    const shop = specialtyShops[index];
    if (!shop) return false;
    player.x = shop.x + Math.sin(shop.rot) * 4;
    player.z = shop.z + Math.cos(shop.rot) * 4;
    player.y = world.getGround(player.x, player.z, player.y) + 0.35;
    player.velY = 0;
    player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  openSpecialtyShopDebug(index = 0) {
    const shop = specialtyShops[index];
    if (!shop) return false;
    openSpecialtyShop(shop);
    return true;
  },
  teleportToCafeteria(index = 0) {
    const cafe = cafeterias[index];
    if (!cafe) return false;
    player.x = cafe.x + Math.sin(cafe.rot) * 4;
    player.z = cafe.z + Math.cos(cafe.rot) * 4;
    player.y = world.getGround(player.x, player.z, player.y) + 0.35;
    player.velY = 0;
    player.onGround = true;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  openCafeteriaDebug(index = 0) {
    const cafe = cafeterias[index];
    if (!cafe) return false;
    openCafeteria(cafe);
    return true;
  },
  closeShopDebug() {
    closeShopModal();
    return true;
  },
  setWaypointDebug(x, z, name = 'Prueba') {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    setWaypoint(x, z, name, false);
    return true;
  },
  startAutopilotDebug() {
    if (!state.waypoint) return false;
    startAutopilot();
    return state.autopilotActive;
  },
  autopilotInfo() {
    return {
      active: state.autopilotActive,
      stuck: state.autopilotStuck,
      side: state.autopilotSide || 1,
      waypoint: state.waypoint || null
    };
  },
  dropFromHeightDebug(height = 12) {
    if (!world || !world.getGround) return false;
    const ground = world.getGround(player.x, player.z, player.y);
    player.y = ground + Math.max(2, Number(height) || 12);
    player.velY = 0;
    player.onGround = false;
    player.parachuteActive = false;
    if (parachute) parachute.stow();
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    return true;
  },
  grantDraccoinsDebug(amount = 1000) {
    awardDraccoins(player, Math.max(0, Math.round(Number(amount) || 0)));
    updateHUD();
    return player.draccoins;
  },
  instrumentInfo() {
    return {
      equipped: musicShopSystem ? musicShopSystem.equippedId : null,
      holder: !!instrumentHolder,
      model: !!instrumentModel,
      visible: !!(instrumentHolder && instrumentHolder.visible),
      playing: instrumentPlayT > 0
    };
  },
  playInstrumentDebug() {
    return playEquippedInstrument();
  },
  rallyInfo() {
    return {
      unlocked: !!(realEstate && realEstate.progress.rallyUnlocked),
      visible: !!(rallyPortal && rallyPortal.visible),
      pos: state.rallyPortalPos || null
    };
  },
  ghostInfo() {
    return {
      pets: petSystem ? petSystem.debug() : null,
      nahualGhosts: nahualGhosts ? nahualGhosts.debug() : null,
      deathValley: isDeathValley()
    };
  },
  tutorialInfo() {
    return tutorialSystem
      ? {
        progress: tutorialSystem.progressCount,
        total: tutorialSystem.total,
        skipped: tutorialSystem.skipped,
        current: tutorialSystem.currentStep()
      }
      : null;
  },
  tutorialComplete(id) {
    return completeTutorialStep(id);
  },
  setNight(on = true) {
    state.dayTime = on ? 0.9 : 0.45;
    return state.dayTime;
  },
  spawnGhostNear() {
    if (!nahualGhosts) return false;
    nahualGhosts.spawnGhost(performance.now());
    return true;
  },
  spawnGhostInFront() {
    if (!nahualGhosts) return false;
    const direction = getAimDirection();
    const x = player.x + direction.x * 6;
    const z = player.z + direction.z * 6;
    nahualGhosts.spawnAt(x, z, player.y);
    return true;
  },
  captureGhostNow() {
    if (!nahualGhosts || !nahualGhosts.ghosts.length) return false;
    nahualGhosts.captureGhost(nahualGhosts.ghosts[0]);
    return true;
  },
  spawnPetNear() {
    if (!petSystem) return false;
    petSystem.spawnPet(performance.now());
    return true;
  },
  houseDeliveryInfo() {
    const houses = playerRoads && playerRoads.houseList ? playerRoads.houseList() : [];
    const nearest = houses
      .map((house) => ({
        key: house.key,
        x: Math.round(house.x),
        z: Math.round(house.z),
        d: Math.round(Math.hypot(house.x - player.x, house.z - player.z)),
        clearable: realEstate ? realEstate.canClearHouse(house.key) : null
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 6);
    return {
      px: Math.round(player.x),
      pz: Math.round(player.z),
      py: Math.round(player.y * 10) / 10,
      mode: state.mode,
      onGround: player.onGround,
      captured: realEstate ? realEstate.getCapturedCount() : 0,
      houses: houses.length,
      nearest
    };
  },
  teleportToNearestHouse() {
    if (!playerRoads) return false;
    const houses = playerRoads.houseList();
    if (!houses.length) return false;
    let best = houses[0];
    let bestDistance = Infinity;
    for (const house of houses) {
      const distance = Math.hypot(house.x - player.x, house.z - player.z);
      if (distance < bestDistance) {
        best = house;
        bestDistance = distance;
      }
    }
    player.x = best.x + (best.w || 4) / 2 + 2.5;
    player.z = best.z;
    player.y = world.getGround(player.x, player.z, player.y);
    player.velY = 0;
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x: player.x, z: player.z });
    return true;
  },
  showCollections() {
    openCollections();
    return true;
  },
  teleport(x, z) {
    player.x = x; player.z = z;
    player.y = world.getGround(x, z, player.y);
    player.velY = 0;
    player.parachuteActive = false;
    if (parachute) parachute.stow();
    if (grapple) grapple.release();
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    world.update({ x, z });
  },
  talkStory(id) {
    const npc = state.npcs.find(n => n.storyId === id);
    if (!npc) return false;
    player.x = npc.x - 2;
    player.z = npc.z;
    player.y = world.getGround(player.x, player.z, player.y);
    if (player.group) player.group.position.set(player.x, player.y, player.z);
    startDialogue(npc);
    return true;
  }
};

// ---------- BOOT ----------
try {
  initCore();
  initMenu();
} catch (err) {
  console.error('[Hikland BOOT]', err);
  const el = document.getElementById('loading');
  if (el) {
    el.classList.remove('hidden');
    el.innerHTML = `<div style="max-width:520px;padding:18px 22px;text-align:center;line-height:1.45;">
      <div style="font-weight:800;color:#fca5a5;margin-bottom:8px;">Error al iniciar Hikland Sandbox</div>
      <div style="font-family:monospace;font-size:12px;color:#e5e7eb;word-break:break-word;margin-bottom:12px;">${String(err && (err.message || err)).replace(/[<>]/g, '')}</div>
      <button type="button" onclick="location.reload()" style="padding:8px 16px;border-radius:10px;border:1px solid #f59e0b;background:#1f2937;color:#fde68a;font-weight:700;cursor:pointer;">Reintentar</button>
    </div>`;
  }
}
