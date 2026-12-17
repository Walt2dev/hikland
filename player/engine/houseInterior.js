// houseInterior.js - Interiores 3D multinivel reutilizables (0 impacto FPS fuera de la casa).
// - El número de plantas (PB + pisos superiores) coincide con el skin exterior de la casa o edificio.
// - 1 planta: Planta Baja limpia y acogedora.
// - 2 a 5 plantas: Escaleras 3D caminables paso a paso entre cada nivel (pisos apilados).
// - > 5 plantas (6 a 12+): Elevador 3D interactivo con puertas corredizas, pantalla digital y botonera.
// - Ventanas con vista real al exterior desde la ubicación y altura exacta del piso en el mapa
//   (renderizado ligero de una pequeña franja cercana con WebGLRenderTarget 384x224 + profundidad 3D).

import * as THREE from 'three';
import { buildSimplePetMesh } from './petFollower.js';
import { createDixarHumanoid } from './dixarHumanoid.js';
import { getFacadeFloorCount, getBuildingStyleInfo } from './buildingTextures.js?v=20261224floors';

export const INTERIOR_ORIGIN = { x: 0, y: 420, z: 0 };
export const ROOM_W = 10.6;
export const ROOM_H = 3.8;
export const ROOM_D = 9.4;
export const FLOOR_WORLD_HEIGHT = 3.4;
export const ELEVATOR_MIN_FLOORS = 6; // > 5 plantas usa elevador; 2..5 usa escaleras caminables

const STAIR_Z_BOTTOM = 2.4;
const STAIR_Z_TOP = -2.4;
const STAIR_LEN = STAIR_Z_BOTTOM - STAIR_Z_TOP; // 4.8m
const STAIR_INNER_X = 3.30;
const STAIR_OUTER_X = ROOM_W * 0.5 - 0.15; // 5.15

const FLOOR_THEMES = [
  'Planta Baja · Sala',
  '1.º Piso · Dormitorio',
  '2.º Piso · Estudio y Taller',
  '3.º Piso · Galería',
  '4.º Piso · Sala de Estar',
  '5.º Piso · Oficina',
  '6.º Piso · Residencia',
  '7.º Piso · Estudio Alto',
  '8.º Piso · Balcón Urbano',
  '9.º Piso · Suite Panorámica',
  '10.º Piso · Observatorio',
  '11.º Piso · Ático Mirador'
];

export function getTransportModeForFloors(totalFloors) {
  const n = Math.max(1, Math.round(Number(totalFloors) || 1));
  if (n <= 1) return 'single';
  if (n >= ELEVATOR_MIN_FLOORS) return 'elevator';
  return 'stairs';
}

export function getFloorLabel(floorIndex, totalFloors) {
  if (floorIndex <= 0) return 'PB · Planta Baja';
  if (totalFloors > 1 && floorIndex === totalFloors - 1 && totalFloors >= 4) {
    return `Piso ${floorIndex} · Ático Mirador`;
  }
  return FLOOR_THEMES[floorIndex] || `Piso ${floorIndex}`;
}

export function getFloorShortTag(floorIndex) {
  return floorIndex <= 0 ? 'PB' : `P${floorIndex}`;
}

function makeWoodFloorTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const planks = 8;
  const ph = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = 148 + ((i * 23) % 28);
    ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.72)}, ${Math.round(shade * 0.48)})`;
    ctx.fillRect(0, i * ph, 256, ph - 1);
    ctx.fillStyle = 'rgba(40,22,10,0.28)';
    ctx.fillRect(0, (i + 1) * ph - 2, 256, 2);
    const seam = ((i * 89) % 200) + 28;
    ctx.fillRect(seam, i * ph, 2, ph);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function makeTileFloorTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ddd7cc';
  ctx.fillRect(0, 0, 256, 256);
  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = alt ? '#e4dfd5' : '#d2cbc0';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function makeRugTexture(accentHex = '#3a7c80') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#efe5d4';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 108, 108);
  ctx.strokeStyle = '#c88c4a';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 80, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStoppedClockTexture(isRestoredDawn = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = isRestoredDawn ? '#fff8e1' : '#f6efe2';
  ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = isRestoredDawn ? '#d9a441' : '#4a3524'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#2b241d'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.sin(a) * 44, 64 - Math.cos(a) * 44);
    ctx.lineTo(64 + Math.sin(a) * 52, 64 - Math.cos(a) * 52);
    ctx.stroke();
  }
  const hourAng = (isRestoredDawn ? (7 / 12) : ((6 + 55 / 60) / 12)) * Math.PI * 2;
  const minAng = (isRestoredDawn ? 0 : (55 / 60)) * Math.PI * 2;
  ctx.strokeStyle = '#1b1815'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.sin(hourAng) * 29, 64 - Math.cos(hourAng) * 29); ctx.stroke();
  ctx.strokeStyle = isRestoredDawn ? '#2e9e66' : '#8f2424'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.sin(minAng) * 42, 64 - Math.cos(minAng) * 42); ctx.stroke();
  ctx.fillStyle = isRestoredDawn ? '#2e9e66' : '#8f2424';
  ctx.beginPath(); ctx.arc(64, 64, 4.5, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorSignTexture(text, sub = '', dark = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = dark ? '#101824' : '#2a2016';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = dark ? '#f6b84c' : '#d8b478';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = dark ? '#ffe09a' : '#fff5e0';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, sub ? 36 : 48);
  if (sub) {
    ctx.fillStyle = dark ? '#7ee6dc' : '#d8c29d';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(sub, 128, 70);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFallbackWindowTexture(dayTime = 0.32, floorIndex = 0) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const isNight = dayTime < 0.22 || dayTime > 0.80;
  const isDawn = (dayTime >= 0.22 && dayTime < 0.34) || (dayTime > 0.70 && dayTime <= 0.80);
  const g = ctx.createLinearGradient(0, 0, 0, 144);
  if (isNight) {
    g.addColorStop(0, '#091024');
    g.addColorStop(0.65, '#192a48');
    g.addColorStop(1, '#121822');
  } else if (isDawn) {
    g.addColorStop(0, '#2a4674');
    g.addColorStop(0.55, '#e89d5e');
    g.addColorStop(0.82, '#ffd699');
    g.addColorStop(1, '#4c624d');
  } else {
    g.addColorStop(0, '#3e88d4');
    g.addColorStop(0.62, '#9ed4f7');
    g.addColorStop(1, '#587c52');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 144);
  const horizonY = Math.min(118, 86 + floorIndex * 3.2);
  ctx.fillStyle = isNight ? '#151e2c' : '#536e55';
  ctx.fillRect(0, horizonY, 256, 144 - horizonY);
  // Siluetas de casas/árboles a la altura del piso
  ctx.fillStyle = isNight ? '#1c2638' : '#3e544c';
  for (let i = 0; i < 8; i++) {
    const bw = 20 + ((i * 13) % 24);
    const bh = Math.max(8, 36 - floorIndex * 2 + ((i * 17) % 18));
    ctx.fillRect(i * 33, horizonY - bh + 12, bw, bh);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let stylesInjected = false;
function injectInteriorStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-interior-style';
  style.textContent = `
    .hk-int-bar {
      position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
      z-index: 950; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center;
      padding: 10px 14px; border-radius: 16px; max-width: min(94vw, 820px);
      border: 1px solid rgba(246,184,76,.48);
      background: rgba(9, 13, 24, .92); backdrop-filter: blur(10px);
      color: #eef5ff; font-family: system-ui, sans-serif; font-size: .76rem;
      box-shadow: 0 18px 44px rgba(0,0,0,.64);
    }
    .hk-int-bar.hidden { display: none; }
    .hk-int-tag { padding: 3px 9px; border-radius: 999px; font: 800 .6rem monospace; white-space: nowrap; }
    .hk-int-tag.empty { background: rgba(246,184,76,.18); color: #ffd98a; border: 1px solid rgba(246,184,76,.45); }
    .hk-int-tag.green { background: rgba(40,240,132,.18); color: #7dffae; border: 1px solid rgba(40,240,132,.5); }
    .hk-int-tag.purple { background: rgba(176,92,255,.22); color: #dfb6ff; border: 1px solid rgba(176,92,255,.58); }
    .hk-int-tag.floor { background: rgba(58,227,216,.14); color: #9bf7f0; border: 1px solid rgba(58,227,216,.44); }
    .hk-int-btn {
      padding: 6px 11px; border-radius: 10px; border: 1px solid rgba(255,255,255,.22);
      background: rgba(255,255,255,.07); color: #fff; font: 800 .66rem monospace; cursor: pointer;
    }
    .hk-int-btn:hover { background: rgba(255,255,255,.16); }
    .hk-int-btn.green { border-color: rgba(40,240,132,.6); background: rgba(40,240,132,.2); color: #d9ffe8; }
    .hk-int-btn.purple { border-color: rgba(176,92,255,.65); background: rgba(176,92,255,.22); color: #f0dbff; }
    .hk-int-btn.exit { border-color: rgba(246,184,76,.58); background: rgba(246,184,76,.18); color: #ffe8a3; }
    .hk-int-floors {
      width: 100%; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: center;
      padding-top: 6px; margin-top: 2px; border-top: 1px solid rgba(255,255,255,.10);
    }
    .hk-int-floors small { color: #9eb0cc; font: 700 .6rem monospace; margin-right: 4px; }
    .hk-fl-btn {
      min-width: 32px; height: 26px; padding: 0 7px; border-radius: 8px;
      border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.05);
      color: #d7e3f7; font: 800 .62rem monospace; cursor: pointer;
    }
    .hk-fl-btn:hover { border-color: rgba(246,184,76,.7); color: #fff; }
    .hk-fl-btn.active {
      border-color: #f6b84c; background: rgba(246,184,76,.26); color: #fff4cf;
      box-shadow: 0 0 12px rgba(246,184,76,.28);
    }
    .hk-int-bar.collapsed .hk-int-floors,
    .hk-int-bar.collapsed .hk-int-mem,
    .hk-int-bar.collapsed .hk-int-tag.empty,
    .hk-int-bar.collapsed .hk-int-tag.green,
    .hk-int-bar.collapsed .hk-int-tag.purple { display: none; }
    @media (max-width: 820px), (pointer: coarse) {
      .hk-int-bar {
        top: calc(env(safe-area-inset-top, 0px) + 54px);
        bottom: auto;
        left: 50%;
        transform: translateX(-50%);
        width: calc(100vw - 16px);
        max-width: 520px;
        max-height: 30vh;
        overflow-y: auto;
        padding: 7px 10px;
        gap: 5px;
        border-radius: 13px;
        font-size: .68rem;
        box-shadow: 0 10px 28px rgba(0,0,0,.55);
      }
      .hk-int-tag { padding: 2px 7px; font-size: .54rem; }
      .hk-int-btn { padding: 5px 8px; font-size: .6rem; border-radius: 8px; }
      .hk-int-floors { padding-top: 4px; gap: 4px; }
      .hk-fl-btn { min-width: 28px; height: 24px; padding: 0 6px; font-size: .58rem; }
      body.hk-in-house #minimap-wrap,
      body.hk-in-house #zone-info,
      body.hk-in-house #waypoint-chip { opacity: 0 !important; pointer-events: none !important; }
    }
  `;
  document.head.appendChild(style);
}

export class HouseInteriorSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.renderer = options.renderer || null;
    this.getPlayerGroup = options.getPlayerGroup || null;
    this.getDayTime = options.getDayTime || (() => 0.34);
    this.onDeliverPet = options.onDeliverPet || null;
    this.onOpenBusiness = options.onOpenBusiness || null;
    this.onHangPhoto = options.onHangPhoto || null;
    this.onExit = options.onExit || null;
    this.onFloorChanged = options.onFloorChanged || null;
    this.onToast = options.onToast || (() => {});

    this.active = false;
    this.currentHouse = null;
    this.returnPos = null;

    this.totalFloors = 1;
    this.currentFloor = 0;
    this.transportMode = 'single'; // 'single' | 'stairs' | 'elevator'
    this.floorY = INTERIOR_ORIGIN.y;
    this.bounds = {
      minX: INTERIOR_ORIGIN.x - ROOM_W * 0.5 + 0.65,
      maxX: INTERIOR_ORIGIN.x + ROOM_W * 0.5 - 0.65,
      minZ: INTERIOR_ORIGIN.z - ROOM_D * 0.5 + 0.65,
      maxZ: INTERIOR_ORIGIN.z + ROOM_D * 0.5 - 0.70
    };

    this.group = new THREE.Group();
    this.group.name = 'hikland_shared_house_interior';
    this.group.position.set(INTERIOR_ORIGIN.x, INTERIOR_ORIGIN.y, INTERIOR_ORIGIN.z);
    this.group.visible = false;

    this.structureGroup = new THREE.Group();
    this.structureGroup.name = 'interior_structure';
    this.group.add(this.structureGroup);

    this.dynamicGroup = new THREE.Group();
    this.dynamicGroup.name = 'interior_occupants';
    this.group.add(this.dynamicGroup);

    this._sharedMats = this._createSharedMaterials();
    this._petMesh = null;
    this._ownerApi = null;
    this._anchorMesh = null;
    this._photoMat = null;
    this._clockMat = null;
    this._dawnRestored = false;
    this._lights = [];
    this._barEl = null;
    this._barCollapsed = false;
    this._clock = 0;

    // Elevador (> 5 plantas)
    this._elevDoorL = null;
    this._elevDoorR = null;
    this._elevSignMat = null;
    this._elevAnim = null;

    // Ventanas con vista real al exterior + profundidad 3D y paralaje sin costo extra de render
    this._windowPlanes = []; // { dir: 'back'|'front'|'side', floor: number, mat, viewPlane, rotY, localPos: {x,y,z} }
    this._winRT = {};
    this._winCam = new THREE.PerspectiveCamera(74, 320 / 200, 0.5, 142);
    this._winRefreshTimer = 0;
    this._winRefreshCursor = 0;

    if (this.scene) this.scene.add(this.group);
    injectInteriorStyles();
    this._ensureBar();
  }

  _createSharedMaterials() {
    const woodTex = makeWoodFloorTexture();
    const tileTex = makeTileFloorTexture();
    const rugTex = makeRugTexture('#3a7c80');
    const clockTex = makeStoppedClockTexture(false);
    const clockMat = new THREE.MeshBasicMaterial({ map: clockTex, color: clockTex ? 0xffffff : 0xf4ead8 });
    this._clockMat = clockMat;
    const photoMat = new THREE.MeshBasicMaterial({ color: 0x2a3548 });
    this._photoMat = photoMat;

    return {
      woodFloor: new THREE.MeshLambertMaterial({ map: woodTex, color: woodTex ? 0xffffff : 0x9b734e, emissive: 0x332418, emissiveIntensity: 0.34 }),
      tileFloor: new THREE.MeshLambertMaterial({ map: tileTex, color: tileTex ? 0xffffff : 0xd6d0c6, emissive: 0x2c2a26, emissiveIntensity: 0.30 }),
      wall: new THREE.MeshLambertMaterial({ color: 0xf2eadc, emissive: 0x453d32, emissiveIntensity: 0.38, side: THREE.DoubleSide }),
      wallUpper: new THREE.MeshLambertMaterial({ color: 0xece6db, emissive: 0x3c3730, emissiveIntensity: 0.34, side: THREE.DoubleSide }),
      trim: new THREE.MeshLambertMaterial({ color: 0x6f4e32, emissive: 0x24180e, emissiveIntensity: 0.24 }),
      ceil: new THREE.MeshLambertMaterial({ color: 0xf6f3ec, emissive: 0x454038, emissiveIntensity: 0.35, side: THREE.DoubleSide }),
      sofa: new THREE.MeshLambertMaterial({ color: 0x3f657a }),
      cushion: new THREE.MeshLambertMaterial({ color: 0xd99b42 }),
      wood: new THREE.MeshLambertMaterial({ color: 0x7c5334 }),
      stairWood: new THREE.MeshLambertMaterial({ color: 0x8d5f3a, emissive: 0x26170b, emissiveIntensity: 0.25 }),
      railMetal: new THREE.MeshLambertMaterial({ color: 0x353c48 }),
      rug: new THREE.MeshLambertMaterial({ map: rugTex, color: 0xffffff }),
      door: new THREE.MeshLambertMaterial({ color: 0x5c3b24 }),
      exitMat: new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.78 }),
      glassPane: new THREE.MeshBasicMaterial({ color: 0xdcf0ff, transparent: true, opacity: 0.11, depthWrite: false }),
      recessWall: new THREE.MeshLambertMaterial({ color: 0x2b2c32, side: THREE.DoubleSide }),
      embrasure: new THREE.MeshLambertMaterial({ color: 0xe6ded0, emissive: 0x3b352c, emissiveIntensity: 0.34, side: THREE.DoubleSide }),
      extTrim: new THREE.MeshLambertMaterial({ color: 0x5c5046, emissive: 0x221d18, emissiveIntensity: 0.28 }),
      extSkyBox: new THREE.MeshBasicMaterial({ color: 0x5d7288, side: THREE.DoubleSide }),
      bedSheet: new THREE.MeshLambertMaterial({ color: 0x4d738a }),
      pillow: new THREE.MeshLambertMaterial({ color: 0xf7f2e8 }),
      elevFrame: new THREE.MeshLambertMaterial({ color: 0x2c3340, emissive: 0x10141c, emissiveIntensity: 0.3 }),
      elevDoor: new THREE.MeshLambertMaterial({ color: 0x9aa6b5, emissive: 0x252c36, emissiveIntensity: 0.28 }),
      elevGlow: new THREE.MeshBasicMaterial({ color: 0xf6b84c }),
      plantPot: new THREE.MeshLambertMaterial({ color: 0xb86644 }),
      plantLeaf: new THREE.MeshLambertMaterial({ color: 0x3b8c52 }),
      lampShade: new THREE.MeshBasicMaterial({ color: 0xffe4a8 }),
      bookMats: [0xc95448, 0x3a7c80, 0xd9a84c, 0x5c6ec2].map(c => new THREE.MeshLambertMaterial({ color: c })),
      clockMat,
      photoMat
    };
  }

  _disposeGroupChildren(grp, keepShared = true) {
    const sharedSet = new Set();
    if (keepShared && this._sharedMats) {
      for (const v of Object.values(this._sharedMats)) {
        if (Array.isArray(v)) v.forEach(m => sharedSet.add(m));
        else if (v) sharedSet.add(v);
      }
    }
    while (grp.children.length) {
      const ch = grp.children[grp.children.length - 1];
      grp.remove(ch);
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (keepShared && sharedSet.has(m)) continue;
            if (m.map && !m._usesRenderTarget) m.map.dispose();
            m.dispose();
          }
        }
      });
    }
  }

  _ensureWindowRT(dir) {
    if (!this.renderer) return null;
    if (!this._winRT[dir]) {
      const rt = new THREE.WebGLRenderTarget(320, 200, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true
      });
      if (rt.texture) rt.texture.colorSpace = THREE.SRGBColorSpace;
      this._winRT[dir] = rt;
    }
    return this._winRT[dir];
  }

  // Calcula la posición y dirección exacta de la cámara de ventana fuera del edificio en el mapa
  getExteriorWindowCameraPose(dirName, floorIndex = this.currentFloor) {
    const h = this.currentHouse || { x: 0, z: 0, baseY: 0, w: 8, d: 8, ry: 0 };
    const ry = Number(h.ry) || 0;
    const sinR = Math.sin(ry);
    const cosR = Math.cos(ry);
    const halfW = Math.max(3, (Number(h.w) || 8) * 0.5);
    const halfD = Math.max(3, (Number(h.d) || 8) * 0.5);

    let dirX = 0;
    let dirZ = -1;
    let halfSpan = halfD;
    if (dirName === 'back') {
      dirX = -sinR;
      dirZ = -cosR;
      halfSpan = halfD;
    } else if (dirName === 'front') {
      dirX = sinR;
      dirZ = cosR;
      halfSpan = halfD;
    } else {
      // 'side' (-X local)
      dirX = -cosR;
      dirZ = sinR;
      halfSpan = halfW;
    }

    const offset = halfSpan + 0.72;
    const baseY = Number.isFinite(h.baseY) ? h.baseY : (this.returnPos ? (this.returnPos.y - 0.1) : 0);
    const eyeY = baseY + floorIndex * FLOOR_WORLD_HEIGHT + 1.85;
    const lookDrop = floorIndex === 0 ? 0.35 : Math.min(10.0, 1.1 + floorIndex * 0.85);
    return {
      x: (Number(h.x) || 0) + dirX * offset,
      y: eyeY,
      z: (Number(h.z) || 0) + dirZ * offset,
      lookX: (Number(h.x) || 0) + dirX * (offset + 42),
      lookY: eyeY - lookDrop,
      lookZ: (Number(h.z) || 0) + dirZ * (offset + 42)
    };
  }

  _captureWindowView(dirName, floorIndex = this.currentFloor) {
    const targetPlanes = this._windowPlanes.filter(wp => wp.dir === dirName && (this.transportMode === 'elevator' || wp.floor === floorIndex));
    if (!targetPlanes.length) return false;

    const rt = this._ensureWindowRT(dirName);
    if (!rt || !this.renderer || !this.scene) {
      const fallbackTex = makeFallbackWindowTexture(this.getDayTime(), floorIndex);
      for (const wp of targetPlanes) {
        if (wp.mat.map && !wp.mat._usesRenderTarget) wp.mat.map.dispose();
        wp.mat.map = fallbackTex;
        wp.mat._usesRenderTarget = false;
        wp.mat.color.setHex(0xffffff);
        wp.mat.needsUpdate = true;
      }
      return false;
    }

    const pose = this.getExteriorWindowCameraPose(dirName, floorIndex);
    this._winCam.position.set(pose.x, pose.y, pose.z);
    this._winCam.lookAt(pose.lookX, pose.lookY, pose.lookZ);
    this._winCam.updateMatrixWorld();

    const prevGroupVis = this.group.visible;
    const playerGrp = this.getPlayerGroup ? this.getPlayerGroup() : null;
    const prevPlayerVis = playerGrp ? playerGrp.visible : true;
    const prevTarget = this.renderer.getRenderTarget();
    const prevShadowAuto = this.renderer.shadowMap ? this.renderer.shadowMap.autoUpdate : false;

    try {
      this.group.visible = false;
      if (playerGrp) playerGrp.visible = false;
      if (this.renderer.shadowMap) this.renderer.shadowMap.autoUpdate = false;
      this.renderer.setRenderTarget(rt);
      this.renderer.clear(true, true, false);
      this.renderer.render(this.scene, this._winCam);
    } finally {
      this.renderer.setRenderTarget(prevTarget);
      if (this.renderer.shadowMap) this.renderer.shadowMap.autoUpdate = prevShadowAuto;
      this.group.visible = prevGroupVis;
      if (playerGrp) playerGrp.visible = prevPlayerVis;
    }

    for (const wp of targetPlanes) {
      wp.mat.map = rt.texture;
      wp.mat._usesRenderTarget = true;
      wp.mat.color.setHex(0xffffff);
      wp.mat.needsUpdate = true;
    }
    return true;
  }

  _captureAllWindowsForFloor(floorIndex = this.currentFloor) {
    if (this._sharedMats && this._sharedMats.extSkyBox) {
      const dt0 = Number(this.getDayTime ? this.getDayTime() : 0.34) || 0.34;
      const isNight = dt0 < 0.2 || dt0 > 0.8;
      const isDawn = (dt0 >= 0.2 && dt0 < 0.32) || (dt0 > 0.7 && dt0 <= 0.8);
      this._sharedMats.extSkyBox.color.setHex(isNight ? 0x162238 : (isDawn ? 0xb88662 : 0x6f94b8));
    }
    const dirs = new Set();
    for (const wp of this._windowPlanes) {
      if (this.transportMode === 'elevator' || wp.floor === floorIndex) {
        dirs.add(wp.dir);
      }
    }
    for (const d of dirs) this._captureWindowView(d, floorIndex);
  }

  // Ventana 3D con profundidad arquitectónica real (3 planos de paralaje: jamba interior -> repisa/barandal exterior -> vista del mapa a 1.02m)
  // Cero shaders extra y cero pases de render por frame: la profundidad surge de geometría real + micro-paralaje O(1).
  _addRecessedWindow(parent, { dir, floor, x, y, z, width, height, rotY }) {
    const m = this._sharedMats;
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = rotY;
    parent.add(holder);

    const revealDepth = 0.24; // Grosor arquitectónico de muro interior
    const totalDepth = 1.04;  // Profundidad óptica detrás del vidrio

    // 1) Marco perimetral interior + alféizar cálido
    const frameThick = 0.11;
    const topF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, frameThick, 0.16), m.trim);
    topF.position.set(0, height * 0.5 + frameThick * 0.4, 0.04);
    holder.add(topF);
    const botF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.32, frameThick * 1.25, 0.28), m.trim);
    botF.position.set(0, -height * 0.5 - frameThick * 0.4, 0.08);
    holder.add(botF);
    for (const sx of [-1, 1]) {
      const sideF = new THREE.Mesh(new THREE.BoxGeometry(frameThick, height + 0.14, 0.16), m.trim);
      sideF.position.set(sx * (width * 0.5 + frameThick * 0.4), 0, 0.04);
      holder.add(sideF);
    }

    // Jambas interiores claras que dan grosor real a la pared (0 .. -0.24m)
    const revTop = new THREE.Mesh(new THREE.PlaneGeometry(width, revealDepth), m.embrasure);
    revTop.rotation.x = Math.PI * 0.5;
    revTop.position.set(0, height * 0.5, -revealDepth * 0.5);
    holder.add(revTop);
    const revBot = new THREE.Mesh(new THREE.PlaneGeometry(width, revealDepth), m.embrasure);
    revBot.rotation.x = -Math.PI * 0.5;
    revBot.position.set(0, -height * 0.5, -revealDepth * 0.5);
    holder.add(revBot);
    for (const sx of [-1, 1]) {
      const revSide = new THREE.Mesh(new THREE.PlaneGeometry(revealDepth, height), m.embrasure);
      revSide.rotation.y = sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      revSide.position.set(sx * width * 0.5, 0, -revealDepth * 0.5);
      holder.add(revSide);
    }

    // 2) Cristal y parteluces remetidos dentro de la jamba (z = -0.14m)
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), m.glassPane);
    glass.position.set(0, 0, -0.14);
    holder.add(glass);

    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.045, height, 0.045), m.trim);
    mullV.position.set(0, 0, -0.12);
    holder.add(mullV);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.045), m.trim);
    mullH.position.set(0, height * 0.10, -0.12);
    holder.add(mullH);

    // 3) Plano intermedio exterior fuera del vidrio (alero + repisa + barandal/jardinera) para paralaje intermedio real
    const extEave = new THREE.Mesh(new THREE.BoxGeometry(width + 0.42, 0.08, 0.34), m.extTrim);
    extEave.position.set(0, height * 0.5 + 0.05, -0.38);
    holder.add(extEave);

    const extSill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.36, 0.09, 0.34), m.extTrim);
    extSill.position.set(0, -height * 0.5 - 0.05, -0.38);
    holder.add(extSill);

    if (floor >= 1) {
      // Barandal exterior en plantas altas (profundidad clara al asomarse)
      const railH = Math.min(0.42, height * 0.28);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.045, 0.045), m.railMetal);
      topRail.position.set(0, -height * 0.5 + railH, -0.46);
      holder.add(topRail);
      for (const rx of [-0.36, 0, 0.36]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, railH, 0.032), m.railMetal);
        post.position.set(rx * width, -height * 0.5 + railH * 0.5, -0.46);
        holder.add(post);
      }
    } else {
      // Jardinera exterior en planta baja (toque hogareño con paralaje real)
      const boxW = Math.min(1.2, width * 0.44);
      const planter = new THREE.Mesh(new THREE.BoxGeometry(boxW, 0.16, 0.18), m.plantPot);
      planter.position.set(0, -height * 0.5 + 0.06, -0.40);
      holder.add(planter);
      for (const lx of [-0.26, 0.26]) {
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), m.plantLeaf);
        tuft.position.set(lx * boxW, -height * 0.5 + 0.18, -0.41);
        holder.add(tuft);
      }
    }

    // 4) Cámara profunda exterior ligeramente abocinada (-0.24 .. -1.04m) + vista real del mapa al fondo
    const extDepth = totalDepth - revealDepth;
    const extMidZ = -revealDepth - extDepth * 0.5;
    const splayW = width * 1.48;
    const splayH = height * 1.42;

    const farTop = new THREE.Mesh(new THREE.PlaneGeometry(splayW, extDepth), m.extSkyBox);
    farTop.rotation.x = Math.PI * 0.5 + 0.24;
    farTop.position.set(0, height * 0.5 + 0.16, extMidZ);
    holder.add(farTop);
    const farBot = new THREE.Mesh(new THREE.PlaneGeometry(splayW, extDepth), m.extSkyBox);
    farBot.rotation.x = -Math.PI * 0.5 - 0.22;
    farBot.position.set(0, -height * 0.5 - 0.15, extMidZ);
    holder.add(farBot);
    for (const sx of [-1, 1]) {
      const farSide = new THREE.Mesh(new THREE.PlaneGeometry(extDepth, splayH), m.extSkyBox);
      farSide.rotation.y = sx > 0 ? (-Math.PI * 0.5 - 0.28) : (Math.PI * 0.5 + 0.28);
      farSide.position.set(sx * (width * 0.5 + 0.22), 0, extMidZ);
      holder.add(farSide);
    }

    // Plano con la vista exterior real capturada desde el mapa (más amplio que el vano para paralaje sin bordes)
    const viewMat = new THREE.MeshBasicMaterial({ color: 0xbcdcf7 });
    const viewPlane = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.62, height * 1.54), viewMat);
    viewPlane.position.set(0, 0, -totalDepth + 0.02);
    holder.add(viewPlane);

    this._windowPlanes.push({
      dir,
      floor,
      mat: viewMat,
      viewPlane,
      rotY,
      localPos: { x, y: (this.transportMode === 'stairs' ? floor * ROOM_H : 0) + y, z }
    });
  }

  // Construye una pared con recorte limpio para ventana (sin tapar el hueco con el plano de pared)
  _addWallWithWindowOpening(parent, wallMat, totalW, totalH, winCenterX, winCenterY, winW, winH, pos, rotY) {
    const wallGrp = new THREE.Group();
    wallGrp.position.set(pos.x, pos.y, pos.z);
    wallGrp.rotation.y = rotY;
    parent.add(wallGrp);

    const leftW = Math.max(0.1, (totalW * 0.5) + (winCenterX - winW * 0.5));
    const rightW = Math.max(0.1, (totalW * 0.5) - (winCenterX + winW * 0.5));
    const botH = Math.max(0.1, winCenterY - winH * 0.5);
    const topH = Math.max(0.1, totalH - (winCenterY + winH * 0.5));

    // Izquierda y derecha
    const leftMesh = new THREE.Mesh(new THREE.PlaneGeometry(leftW, totalH), wallMat);
    leftMesh.position.set(-totalW * 0.5 + leftW * 0.5, totalH * 0.5, 0);
    wallGrp.add(leftMesh);

    const rightMesh = new THREE.Mesh(new THREE.PlaneGeometry(rightW, totalH), wallMat);
    rightMesh.position.set(totalW * 0.5 - rightW * 0.5, totalH * 0.5, 0);
    wallGrp.add(rightMesh);

    // Inferior y superior de la ventana
    const botMesh = new THREE.Mesh(new THREE.PlaneGeometry(winW, botH), wallMat);
    botMesh.position.set(winCenterX, botH * 0.5, 0);
    wallGrp.add(botMesh);

    const topMesh = new THREE.Mesh(new THREE.PlaneGeometry(winW, topH), wallMat);
    topMesh.position.set(winCenterX, totalH - topH * 0.5, 0);
    wallGrp.add(topMesh);
  }

  _getStairSideForFlight(flightFloorIndex) {
    // Vuelo 0->1, 2->3 en pared derecha (+1); vuelo 1->2, 3->4 en pared izquierda (-1)
    return (flightFloorIndex % 2 === 0) ? 1 : -1;
  }

  _addFloorSlabWithOptionalOpening(parent, floorMat, yLocal, openingSide = 0) {
    if (!openingSide) {
      const full = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
      full.rotation.x = -Math.PI / 2;
      full.position.y = yLocal;
      full.receiveShadow = true;
      parent.add(full);
      return;
    }
    // Losa en 3 piezas rodeando el hueco de escalera (z en [-2.55, 2.55], x en [3.25..5.3] o [-5.3..-3.25])
    const cutX = STAIR_INNER_X - 0.08;
    const laneW = ROOM_W * 0.5 - cutX;
    const mainW = ROOM_W - laneW;
    const mainX = openingSide > 0 ? (-laneW * 0.5) : (laneW * 0.5);
    const mainSlab = new THREE.Mesh(new THREE.PlaneGeometry(mainW, ROOM_D), floorMat);
    mainSlab.rotation.x = -Math.PI / 2;
    mainSlab.position.set(mainX, yLocal, 0);
    parent.add(mainSlab);

    const laneCenterX = openingSide * (cutX + laneW * 0.5);
    // Descanso norte (z < STAIR_Z_TOP) y descanso sur (z > STAIR_Z_BOTTOM)
    const northD = (ROOM_D * 0.5) + STAIR_Z_TOP;
    const northSlab = new THREE.Mesh(new THREE.PlaneGeometry(laneW, northD), floorMat);
    northSlab.rotation.x = -Math.PI / 2;
    northSlab.position.set(laneCenterX, yLocal, -ROOM_D * 0.5 + northD * 0.5);
    parent.add(northSlab);

    const southD = (ROOM_D * 0.5) - STAIR_Z_BOTTOM;
    const southSlab = new THREE.Mesh(new THREE.PlaneGeometry(laneW, southD), floorMat);
    southSlab.rotation.x = -Math.PI / 2;
    southSlab.position.set(laneCenterX, yLocal, ROOM_D * 0.5 - southD * 0.5);
    parent.add(southSlab);

    // Barandal de seguridad alrededor del hueco de escalera
    const m = this._sharedMats;
    const railX = openingSide * cutX;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, STAIR_LEN + 0.16), m.trim);
    topBar.position.set(railX, yLocal + 0.92, 0);
    parent.add(topBar);
    for (const pz of [-2.4, -0.8, 0.8, 2.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.92, 0.07), m.railMetal);
      post.position.set(railX, yLocal + 0.46, pz);
      parent.add(post);
    }
  }

  _addStaircaseFlight(parent, floorIndex, yBase) {
    const m = this._sharedMats;
    const side = this._getStairSideForFlight(floorIndex);
    const laneCenterX = side * ((STAIR_INNER_X + STAIR_OUTER_X) * 0.5);
    const stairW = (STAIR_OUTER_X - STAIR_INNER_X) - 0.08;
    const steps = 12;
    const stepH = ROOM_H / steps;
    const stepD = STAIR_LEN / steps;

    for (let i = 0; i < steps; i++) {
      const sy = yBase + (i + 0.5) * stepH;
      const sz = STAIR_Z_BOTTOM - (i + 0.5) * stepD;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairW, stepH, stepD + 0.04), m.stairWood);
      step.position.set(laneCenterX, sy, sz);
      parent.add(step);
    }

    // Pasamanos inclinado
    const diag = Math.hypot(STAIR_LEN, ROOM_H);
    const pitch = Math.atan2(ROOM_H, STAIR_LEN);
    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, diag), m.trim);
    handrail.position.set(side * STAIR_INNER_X, yBase + ROOM_H * 0.5 + 0.88, 0);
    handrail.rotation.x = pitch;
    parent.add(handrail);

    // Letrero de dirección al pie de la escalera
    const signTex = makeFloorSignTexture(`↑ PISO ${floorIndex + 1}`, 'Escaleras', false);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, color: 0xffffff });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), signMat);
    sign.position.set(side * (ROOM_W * 0.5 - 0.08), yBase + 2.35, STAIR_Z_BOTTOM + 0.55);
    sign.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    parent.add(sign);
  }

  _addElevatorUnit(parent, yBase) {
    const m = this._sharedMats;
    const ex = ROOM_W * 0.5 - 0.14;
    const holder = new THREE.Group();
    holder.position.set(ex, yBase, 0);
    holder.rotation.y = -Math.PI * 0.5;
    parent.add(holder);

    // Marco metálico del elevador
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.75, 0.22), m.elevFrame);
    frame.position.set(0, 1.375, 0);
    holder.add(frame);

    // Fondo oscuro de cabina
    const cab = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 2.42), m.recessWall);
    cab.position.set(0, 1.24, 0.09);
    holder.add(cab);

    // Puertas corredizas izquierda y derecha
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.40, 0.08), m.elevDoor);
    doorL.position.set(-0.465, 1.24, 0.11);
    holder.add(doorL);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.40, 0.08), m.elevDoor);
    doorR.position.set(0.465, 1.24, 0.11);
    holder.add(doorR);
    this._elevDoorL = doorL;
    this._elevDoorR = doorR;

    // Indicador digital de piso encima de las puertas
    const signTex = makeFloorSignTexture(getFloorShortTag(this.currentFloor), `DE ${this.totalFloors} PLANTAS`, true);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, color: 0xffffff });
    this._elevSignMat = signMat;
    const display = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.54), signMat);
    display.position.set(0, 3.05, 0.12);
    holder.add(display);

    // Botonera lateral luminosa
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 0.06), m.elevFrame);
    panel.position.set(1.36, 1.32, 0.11);
    holder.add(panel);
    const btnGlow = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), m.elevGlow);
    btnGlow.position.set(1.36, 1.38, 0.15);
    holder.add(btnGlow);
  }

  _updateElevatorDisplay() {
    if (!this._elevSignMat) return;
    if (this._elevSignMat.map) this._elevSignMat.map.dispose();
    this._elevSignMat.map = makeFloorSignTexture(
      getFloorShortTag(this.currentFloor),
      `${this.currentFloor + 1}/${this.totalFloors} · ELEVADOR`,
      true
    );
    this._elevSignMat.needsUpdate = true;
  }

  _addFloorFurniture(parent, floorIndex, yBase) {
    const m = this._sharedMats;
    const isTop = floorIndex === this.totalFloors - 1 && this.totalFloors > 1;
    const hasLeftStairs = this.transportMode === 'stairs' && (
      (floorIndex > 0 && this._getStairSideForFlight(floorIndex - 1) < 0)
      || (floorIndex < this.totalFloors - 1 && this._getStairSideForFlight(floorIndex) < 0)
    );
    const leftOffset = hasLeftStairs ? 1.15 : 0;

    // Alfombra central
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.8), m.rug);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(leftOffset * 0.25, yBase + 0.015, -0.35);
    parent.add(rug);

    // Lámpara colgante
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.40, 0.30, 10), m.lampShade);
    lampShade.position.set(0, yBase + ROOM_H - 0.55, -0.3);
    parent.add(lampShade);

    if (floorIndex === 0) {
      // PLANTA BAJA: Sala / Recepción + Mesa de centro (para Objeto-Ancla) + Reloj 06:55 + Marco de foto + Puerta de salida
      const sofaX = -2.85 + leftOffset;
      const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.45, 0.92), m.sofa);
      sofaBase.position.set(sofaX, yBase + 0.225, -1.55);
      sofaBase.rotation.y = Math.PI * 0.5;
      parent.add(sofaBase);
      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.54, 0.22), m.sofa);
      sofaBack.position.set(sofaX - 0.40, yBase + 0.67, -1.55);
      sofaBack.rotation.y = Math.PI * 0.5;
      parent.add(sofaBack);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.18), m.cushion);
      pillow.position.set(sofaX - 0.1, yBase + 0.58, -2.25);
      pillow.rotation.y = 0.4;
      parent.add(pillow);

      // Mesa de centro (donde flota el objeto-ancla de Casas-Memoria)
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.84), m.wood);
      tableTop.position.set(-1.3, yBase + 0.48, -1.6);
      parent.add(tableTop);
      for (const sx of [-0.56, 0.56]) for (const sz of [-0.30, 0.30]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.07), m.wood);
        leg.position.set(-1.3 + sx, yBase + 0.23, -1.6 + sz);
        parent.add(leg);
      }

      // Planta decorativa
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8), m.plantPot);
      pot.position.set(2.35, yBase + 0.18, -3.5);
      parent.add(pot);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), m.plantLeaf);
      bush.position.set(2.35, yBase + 0.62, -3.5);
      parent.add(bush);

      // Reloj de pared detenido 06:55 (o 07:00)
      const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.40, 20), m.clockMat);
      clockFace.position.set(2.95, yBase + 2.45, -ROOM_D * 0.5 + 0.08);
      parent.add(clockFace);

      // Marco de foto del jugador en pared izquierda (+Z)
      const photoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.15, 1.48), m.trim);
      photoFrame.position.set(-ROOM_W * 0.5 + 0.06, yBase + 2.05, 1.75);
      parent.add(photoFrame);
      const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.98), m.photoMat);
      photoPlane.rotation.y = Math.PI / 2;
      photoPlane.position.set(-ROOM_W * 0.5 + 0.13, yBase + 2.05, 1.75);
      parent.add(photoPlane);

      // Puerta de salida (+Z) + tapete dorado
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 0.16), m.trim);
      doorFrame.position.set(0, yBase + 1.25, ROOM_D * 0.5 - 0.06);
      parent.add(doorFrame);
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, 0.12), m.door);
      doorPanel.position.set(0, yBase + 1.18, ROOM_D * 0.5 - 0.10);
      parent.add(doorPanel);
      const exitMat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), m.exitMat);
      exitMat.rotation.x = -Math.PI / 2;
      exitMat.position.set(0, yBase + 0.02, ROOM_D * 0.5 - 0.72);
      parent.add(exitMat);
      return;
    }

    if (floorIndex === 1 || (floorIndex % 3 === 1 && !isTop)) {
      // DORMITORIO / RECÁMARA: cama, buró y escritorio
      const bedX = -1.65 + leftOffset * 0.6;
      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.4), m.wood);
      bedFrame.position.set(bedX, yBase + 0.21, -2.0);
      parent.add(bedFrame);
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 1.75), m.bedSheet);
      blanket.position.set(bedX, yBase + 0.48, -1.68);
      parent.add(blanket);
      const pill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.46), m.pillow);
      pill.position.set(bedX, yBase + 0.50, -2.85);
      parent.add(pill);

      // Escritorio frente a ventana o pared
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.8), m.wood);
      desk.position.set(1.4, yBase + 0.76, -2.4);
      parent.add(desk);
      for (const dx of [-0.74, 0.74]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.68), m.wood);
        leg.position.set(1.4 + dx, yBase + 0.38, -2.4);
        parent.add(leg);
      }
    } else if (isTop) {
      // ÁTICO MIRADOR: sillones mirando al gran ventanal panorámico + plantas
      for (const sx of [-1.45, 1.45]) {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.44, 0.95), m.sofa);
        chair.position.set(sx, yBase + 0.22, -1.65);
        parent.add(chair);
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.5, 0.2), m.cushion);
        back.position.set(sx, yBase + 0.65, -1.25);
        parent.add(back);
      }
      const lowTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.7), m.wood);
      lowTable.position.set(0, yBase + 0.18, -1.85);
      parent.add(lowTable);
      for (const px of [-2.8 + leftOffset, 2.7]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8), m.plantPot);
        pot.position.set(px, yBase + 0.18, -3.5);
        parent.add(pot);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), m.plantLeaf);
        bush.position.set(px, yBase + 0.64, -3.5);
        parent.add(bush);
      }
    } else {
      // ESTUDIO / OFICINA / GALERÍA
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.10, 1.15), m.wood);
      table.position.set(-0.2, yBase + 0.76, -0.8);
      parent.add(table);
      for (const tx of [-0.95, 0.95]) for (const tz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), m.wood);
        leg.position.set(-0.2 + tx, yBase + 0.38, -0.8 + tz);
        parent.add(leg);
      }
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 2.1), m.wood);
      shelf.position.set(-2.9 + leftOffset, yBase + 1.05, -2.2);
      parent.add(shelf);
      for (let r = 0; r < 3; r++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.55), m.bookMats[(r + floorIndex) % m.bookMats.length]);
        b.position.set(-2.76 + leftOffset, yBase + 0.65 + r * 0.52, -2.2);
        parent.add(b);
      }
    }
  }

  _buildSingleFloorChamber(floorIndex, yBase, isTopFloor) {
    const m = this._sharedMats;
    const isUrban = this.totalFloors >= 4;
    const floorMat = (isUrban && floorIndex === 0) ? m.tileFloor : m.woodFloor;
    const wallMat = floorIndex === 0 ? m.wall : m.wallUpper;

    // Losa de piso (con hueco de escalera si venimos de piso inferior en modo escaleras)
    const incomingSide = (this.transportMode === 'stairs' && floorIndex > 0)
      ? this._getStairSideForFlight(floorIndex - 1)
      : 0;
    this._addFloorSlabWithOptionalOpening(this.structureGroup, floorMat, yBase, incomingSide);

    // Techo en el último piso (o siempre en modo elevador / 1 planta)
    if (isTopFloor || this.transportMode !== 'stairs') {
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), m.ceil);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = yBase + ROOM_H;
      this.structureGroup.add(ceiling);
      for (const bz of [-2.4, 0, 2.4]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.20, 0.24), m.trim);
        beam.position.set(0, yBase + ROOM_H - 0.11, bz);
        this.structureGroup.add(beam);
      }
    }

    // PARED TRASERA (-Z): Siempre tiene ventanal exterior real! (más ancho en pisos altos / ático)
    const backWinW = (isTopFloor && this.totalFloors >= 3) ? 4.4 : 3.2;
    const backWinH = (isTopFloor && this.totalFloors >= 3) ? 1.85 : 1.60;
    const backWinY = 2.02;
    this._addWallWithWindowOpening(
      this.structureGroup, wallMat, ROOM_W, ROOM_H, 0, backWinY, backWinW, backWinH,
      { x: 0, y: yBase, z: -ROOM_D * 0.5 }, 0
    );
    this._addRecessedWindow(this.structureGroup, {
      dir: 'back', floor: floorIndex,
      x: 0, y: yBase + backWinY, z: -ROOM_D * 0.5,
      width: backWinW, height: backWinH, rotY: 0
    });

    // PARED FRONTAL (+Z): En Planta Baja puerta a la calle; en pisos superiores ventanal a la calle!
    if (floorIndex === 0) {
      const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), wallMat);
      frontWall.rotation.y = Math.PI;
      frontWall.position.set(0, yBase + ROOM_H * 0.5, ROOM_D * 0.5);
      this.structureGroup.add(frontWall);
    } else {
      const frontWinW = 3.0;
      const frontWinH = 1.55;
      this._addWallWithWindowOpening(
        this.structureGroup, wallMat, ROOM_W, ROOM_H, 0, 2.02, frontWinW, frontWinH,
        { x: 0, y: yBase, z: ROOM_D * 0.5 }, Math.PI
      );
      this._addRecessedWindow(this.structureGroup, {
        dir: 'front', floor: floorIndex,
        x: 0, y: yBase + 2.02, z: ROOM_D * 0.5,
        width: frontWinW, height: frontWinH, rotY: Math.PI
      });
    }

    // PARED IZQUIERDA (-X): Ventana lateral real si no hay escalera en ese costado
    const leftBlockedByStairs = this.transportMode === 'stairs' && (
      (floorIndex > 0 && this._getStairSideForFlight(floorIndex - 1) < 0)
      || (floorIndex < this.totalFloors - 1 && this._getStairSideForFlight(floorIndex) < 0)
    );
    if (!leftBlockedByStairs) {
      const sideWinCenterOnWall = 1.75; // z = -1.75 en mundo local de pared (-X rotada +PI/2)
      this._addWallWithWindowOpening(
        this.structureGroup, wallMat, ROOM_D, ROOM_H, sideWinCenterOnWall, 2.02, 2.1, 1.45,
        { x: -ROOM_W * 0.5, y: yBase, z: 0 }, Math.PI / 2
      );
      this._addRecessedWindow(this.structureGroup, {
        dir: 'side', floor: floorIndex,
        x: -ROOM_W * 0.5, y: yBase + 2.02, z: -1.75,
        width: 2.1, height: 1.45, rotY: Math.PI / 2
      });
    } else {
      const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.position.set(-ROOM_W * 0.5, yBase + ROOM_H * 0.5, 0);
      this.structureGroup.add(leftWall);
    }

    // PARED DERECHA (+X)
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(ROOM_W * 0.5, yBase + ROOM_H * 0.5, 0);
    this.structureGroup.add(rightWall);

    // Transporte vertical
    if (this.transportMode === 'stairs' && floorIndex < this.totalFloors - 1) {
      this._addStaircaseFlight(this.structureGroup, floorIndex, yBase);
    } else if (this.transportMode === 'elevator') {
      this._addElevatorUnit(this.structureGroup, yBase);
    }

    // Mobiliario específico del nivel
    this._addFloorFurniture(this.structureGroup, floorIndex, yBase);

    // Luz cálida por piso (1 sola en elevador/1p; 1 por piso en escaleras <= 5)
    const ptLight = new THREE.PointLight(0xffe9c2, 1.9, 18, 1.15);
    ptLight.position.set(0, yBase + ROOM_H - 0.72, -0.3);
    this.structureGroup.add(ptLight);
    this._lights.push(ptLight);
  }

  _rebuildStructure() {
    this._disposeGroupChildren(this.structureGroup, true);
    this._windowPlanes = [];
    this._lights = [];
    this._elevDoorL = null;
    this._elevDoorR = null;
    this._elevSignMat = null;

    if (this.transportMode === 'stairs') {
      // Construye físicamente las 2..5 plantas apiladas con escaleras caminables
      for (let f = 0; f < this.totalFloors; f++) {
        this._buildSingleFloorChamber(f, f * ROOM_H, f === this.totalFloors - 1);
      }
    } else {
      // 1 planta o edificio alto con elevador (> 5 plantas): renderiza solo el piso activo (0 costo extra)
      this._buildSingleFloorChamber(
        this.currentFloor,
        0,
        this.currentFloor === this.totalFloors - 1
      );
    }

    // Ocupantes (dueño, mascota, objeto-ancla) solo visibles en Planta Baja (o siempre en PB cuando estamos en PB)
    this.dynamicGroup.visible = (this.transportMode === 'stairs' || this.currentFloor === 0);
  }

  _clearOccupants() {
    if (this._ownerApi) {
      if (this._ownerApi.group && this._ownerApi.group.parent) this.dynamicGroup.remove(this._ownerApi.group);
      if (this._ownerApi.dispose) this._ownerApi.dispose();
      this._ownerApi = null;
    }
    this._disposeGroupChildren(this.dynamicGroup, false);
    this._petMesh = null;
    this._anchorMesh = null;
  }

  setDawnRestored(restored) {
    const next = !!restored;
    if (next === this._dawnRestored) return;
    this._dawnRestored = next;
    if (this._clockMat) {
      if (this._clockMat.map) this._clockMat.map.dispose();
      this._clockMat.map = makeStoppedClockTexture(next);
      this._clockMat.needsUpdate = true;
    }
    if (this.active) this._renderBar();
  }

  _applyWallPhoto(photoObj) {
    if (!this._photoMat) return;
    if (this._photoMat.map) {
      this._photoMat.map.dispose();
      this._photoMat.map = null;
    }
    if (!photoObj || !photoObj.dataUrl || typeof Image === 'undefined') {
      this._photoMat.color.setHex(0x2a3548);
      this._photoMat.needsUpdate = true;
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (!this._photoMat) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      this._photoMat.map = tex;
      this._photoMat.color.setHex(0xffffff);
      this._photoMat.needsUpdate = true;
    };
    img.src = photoObj.dataUrl;
  }

  _populateOccupants(ctx) {
    this._clearOccupants();
    if (!ctx) return;

    const styleInfo = getBuildingStyleInfo(ctx.materialKey);
    const wallMat = this._sharedMats.wall;
    if (wallMat) {
      if (ctx.status === 'sold') wallMat.color.setHex(0xf1e8f7);
      else if (ctx.status === 'pet') wallMat.color.setHex(0xeaf5ee);
      else wallMat.color.setHex(styleInfo.wall || 0xf3ece0);
    }

    if (ctx.memory) {
      const aCol = ctx.memory.anchorColor || 0xf4c44e;
      const anchorMat = new THREE.MeshStandardMaterial({
        color: aCol,
        emissive: aCol,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.25
      });
      const anchor = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), anchorMat);
      anchor.position.set(-1.3, 0.78, -1.6);
      this.dynamicGroup.add(anchor);
      this._anchorMesh = anchor;
    }

    this._applyWallPhoto(ctx.housePhoto || null);

    if (ctx.petRecord) {
      const petMesh = buildSimplePetMesh(ctx.petRecord);
      petMesh.position.set(0.35, 0, -0.5);
      petMesh.rotation.y = 0.35;
      this.dynamicGroup.add(petMesh);
      this._petMesh = petMesh;
    }

    if (ctx.status === 'sold') {
      const ownerApi = createDixarHumanoid({
        isNpc: true,
        isPlayer: false,
        detail: 'npc',
        seed: 'owner_' + (ctx.houseId || ctx.name || 'casa'),
        role: ctx.business ? 'merchant' : 'villager',
        category: 'city'
      });
      ownerApi.group.position.set(-0.65, 0, -0.85);
      ownerApi.group.rotation.y = 0.25;
      this.dynamicGroup.add(ownerApi.group);
      this._ownerApi = ownerApi;
    }
  }

  _ensureBar() {
    if (this._barEl || typeof document === 'undefined') return;
    const el = document.createElement('div');
    el.id = 'hikland-interior-bar';
    el.className = 'hk-int-bar hidden';
    document.body.appendChild(el);
    this._barEl = el;
  }

  _renderBar() {
    if (!this._barEl || !this.currentHouse) return;
    const c = this.currentHouse;
    let tagCls = 'empty';
    let tagText = this.totalFloors >= 4 ? '🏢 EDIFICIO' : '🏠 CASA DISPONIBLE';
    if (c.status === 'pet') { tagCls = 'green'; tagText = '🟢 AURA VERDE · CASA CON MASCOTA'; }
    else if (c.status === 'sold') { tagCls = 'purple'; tagText = '🟣 AURA MORADA · VENDIDA CON MASCOTA Y DUEÑO'; }

    const transportIcon = this.transportMode === 'elevator'
      ? '🛗 Elevador'
      : (this.transportMode === 'stairs' ? '🪜 Escaleras' : '1 Planta');
    const floorTag = `${transportIcon} · ${getFloorLabel(this.currentFloor, this.totalFloors)} (${this.currentFloor + 1}/${this.totalFloors})`;

    let actions = '';
    if (c.status === 'empty' && c.canLeavePet && this.currentFloor === 0) {
      actions += `<button type="button" class="hk-int-btn green" id="hk-int-leave-pet">🐾 Dejar mascota aquí</button>`;
    }
    if (c.status === 'sold' && c.business) {
      actions += `<button type="button" class="hk-int-btn purple" id="hk-int-open-biz">🏪 ${c.business.customName || 'Comercio'}</button>`;
    } else if (c.status === 'sold' && !c.business) {
      actions += `<button type="button" class="hk-int-btn purple" id="hk-int-choose-biz">✨ Elegir negocio</button>`;
    }
    if (this.onHangPhoto && this.currentFloor === 0) {
      actions += `<button type="button" class="hk-int-btn" id="hk-int-hang-photo">🖼️ ${c.housePhoto ? 'Cambiar foto' : 'Colgar foto'}</button>`;
    }
    actions += `<button type="button" class="hk-int-btn" id="hk-int-toggle-bar" title="Contraer o expandir barra">${this._barCollapsed ? '▼' : '▲'}</button>`;
    actions += `<button type="button" class="hk-int-btn exit" id="hk-int-exit">🚪 Salir [Esc]</button>`;

    // Botonera de pisos (elevador para >5 pisos, o acceso rápido/indicador en escaleras 2..5)
    let floorsHtml = '';
    if (this.totalFloors > 1) {
      const label = this.transportMode === 'elevator' ? '🛗 ELEVADOR:' : '🪜 PLANTAS:';
      let btns = '';
      for (let f = 0; f < this.totalFloors; f++) {
        btns += `<button type="button" class="hk-fl-btn ${f === this.currentFloor ? 'active' : ''}" data-floor="${f}">${getFloorShortTag(f)}</button>`;
      }
      floorsHtml = `<div class="hk-int-floors"><small>${label}</small>${btns}</div>`;
    }

    const mem = c.memory;
    const clockLabel = this._dawnRestored ? '🌅 07:00' : '🕰️ 06:55';
    const memHtml = mem && this.currentFloor === 0
      ? `<div class="hk-int-mem" style="width:100%;font-size:.7rem;color:#ffe6b5;border-top:1px solid rgba(246,184,76,.2);padding-top:5px;margin-top:2px;line-height:1.38;">
          <b>${clockLabel} · ${mem.name} (${mem.family})</b> — <i>"${mem.oneLine}"</i>
          <span style="color:#9eeeff;"> · ✦ ${mem.anchorName}</span>
        </div>`
      : '';

    this._barEl.classList.toggle('collapsed', !!this._barCollapsed);

    this._barEl.innerHTML = `
      <span class="hk-int-tag ${tagCls}">${tagText}</span>
      <span class="hk-int-tag floor">${floorTag}</span>
      <span><b>${c.name || (mem ? mem.name : 'Interior de Hikland')}</b>${c.ownerName ? ` · ${c.ownerName}` : ''}${c.petName ? ` · 🐾 ${c.petName}` : ''}</span>
      ${actions}
      ${floorsHtml}
      ${memHtml}
    `;

    const leaveBtn = this._barEl.querySelector('#hk-int-leave-pet');
    if (leaveBtn && this.onDeliverPet) {
      leaveBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const updated = this.onDeliverPet(this.currentHouse);
        if (updated) {
          this.currentHouse = { ...this.currentHouse, ...updated };
          this._populateOccupants(this.currentHouse);
          this._renderBar();
        }
      });
    }
    const openBizBtn = this._barEl.querySelector('#hk-int-open-biz');
    if (openBizBtn && this.onOpenBusiness) {
      openBizBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onOpenBusiness(this.currentHouse, false);
      });
    }
    const chooseBizBtn = this._barEl.querySelector('#hk-int-choose-biz');
    if (chooseBizBtn && this.onOpenBusiness) {
      chooseBizBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onOpenBusiness(this.currentHouse, true);
      });
    }
    const exitBtn = this._barEl.querySelector('#hk-int-exit');
    if (exitBtn) {
      exitBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.exit();
      });
    }
    const toggleBtn = this._barEl.querySelector('#hk-int-toggle-bar');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._barCollapsed = !this._barCollapsed;
        this._renderBar();
      });
    }
    const photoBtn = this._barEl.querySelector('#hk-int-hang-photo');
    if (photoBtn && this.onHangPhoto) {
      photoBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const photoObj = await this.onHangPhoto(this.currentHouse);
        if (photoObj) {
          this.currentHouse.housePhoto = photoObj;
          this._applyWallPhoto(photoObj);
          this._renderBar();
        }
      });
    }
    this._barEl.querySelectorAll('.hk-fl-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = parseInt(btn.dataset.floor || '0', 10);
        this.goToFloor(target);
      });
    });
  }

  enter(houseCtx, exteriorReturnPos) {
    if (!houseCtx) return null;
    const computedFloors = Number.isFinite(houseCtx.floors) && houseCtx.floors >= 1
      ? Math.max(1, Math.min(12, Math.round(houseCtx.floors)))
      : getFacadeFloorCount(houseCtx.materialKey, houseCtx.h || 6, houseCtx.kind || 'building');

    this.currentHouse = { ...houseCtx, floors: computedFloors };
    this.returnPos = exteriorReturnPos ? { ...exteriorReturnPos } : { x: houseCtx.x, y: 2, z: houseCtx.z + 6, yaw: 0 };
    if (!Number.isFinite(this.currentHouse.baseY)) {
      this.currentHouse.baseY = this.returnPos.y || 0;
    }

    this.totalFloors = computedFloors;
    this.currentFloor = 0;
    this.transportMode = getTransportModeForFloors(this.totalFloors);
    this.floorY = INTERIOR_ORIGIN.y;
    this._elevAnim = null;

    this.active = true;
    this._rebuildStructure();
    this._populateOccupants(this.currentHouse);
    this.group.visible = true;

    // Captura 1-shot de la vista exterior real para todas las ventanas de Planta Baja
    this._captureAllWindowsForFloor(0);
    if (this.transportMode === 'stairs') {
      // Precarga ligera de las ventanas de las plantas superiores una sola vez
      for (let f = 1; f < this.totalFloors; f++) {
        this._captureAllWindowsForFloor(f);
      }
    }

    if (this._barEl) {
      this._barEl.classList.remove('hidden');
      this._renderBar();
    }
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('hk-in-house');
    }

    return {
      x: INTERIOR_ORIGIN.x,
      y: INTERIOR_ORIGIN.y,
      z: INTERIOR_ORIGIN.z + ROOM_D * 0.5 - 1.5,
      yaw: Math.PI
    };
  }

  goToFloor(targetFloor, playerRef = null) {
    if (!this.active) return null;
    const next = Math.max(0, Math.min(this.totalFloors - 1, Math.round(targetFloor)));
    if (next === this.currentFloor) return null;

    this.currentFloor = next;
    let spawn = null;

    if (this.transportMode === 'elevator') {
      this.floorY = INTERIOR_ORIGIN.y;
      this._rebuildStructure();
      this._updateElevatorDisplay();
      this._captureAllWindowsForFloor(next);
      this._elevAnim = { t: 0, dur: 0.55 };
      spawn = {
        x: INTERIOR_ORIGIN.x + ROOM_W * 0.5 - 1.55,
        y: INTERIOR_ORIGIN.y,
        z: INTERIOR_ORIGIN.z,
        yaw: -Math.PI * 0.5
      };
      this.onToast(`🛗 Elevador → ${getFloorLabel(next, this.totalFloors)}`);
    } else if (this.transportMode === 'stairs') {
      this.floorY = INTERIOR_ORIGIN.y + next * ROOM_H;
      this._captureAllWindowsForFloor(next);
      spawn = {
        x: INTERIOR_ORIGIN.x,
        y: this.floorY,
        z: INTERIOR_ORIGIN.z + 0.6,
        yaw: Math.PI
      };
      this.onToast(`🪜 ${getFloorLabel(next, this.totalFloors)}`);
    }

    if (playerRef && spawn) {
      playerRef.x = spawn.x;
      playerRef.y = spawn.y;
      playerRef.z = spawn.z;
      playerRef.yaw = spawn.yaw;
    }
    if (this.onFloorChanged && spawn) this.onFloorChanged(next, spawn);
    this._renderBar();
    return spawn;
  }

  stepFloor(delta, playerRef = null) {
    if (!this.active || this.totalFloors <= 1) return null;
    const next = (this.currentFloor + delta + this.totalFloors) % this.totalFloors;
    return this.goToFloor(next, playerRef);
  }

  isNearExitDoor(px, pz) {
    if (!this.active || this.currentFloor !== 0) return false;
    return Math.hypot(px - INTERIOR_ORIGIN.x, pz - (INTERIOR_ORIGIN.z + ROOM_D * 0.5 - 0.8)) < 2.2;
  }

  isNearElevator(px, pz) {
    if (!this.active || this.transportMode !== 'elevator') return false;
    return Math.hypot(px - (INTERIOR_ORIGIN.x + ROOM_W * 0.5 - 1.1), pz - INTERIOR_ORIGIN.z) < 2.3;
  }

  getCameraClampY(playerY) {
    const base = this.transportMode === 'stairs'
      ? Math.max(INTERIOR_ORIGIN.y, Math.min(INTERIOR_ORIGIN.y + (this.totalFloors - 1) * ROOM_H, playerY || this.floorY))
      : INTERIOR_ORIGIN.y;
    return {
      minY: base + 0.65,
      maxY: base + ROOM_H - 0.45
    };
  }

  clampPlayerPosition(player) {
    if (!this.active || !player) return;
    if (player.x < this.bounds.minX) player.x = this.bounds.minX;
    if (player.x > this.bounds.maxX) player.x = this.bounds.maxX;
    if (player.z < this.bounds.minZ) player.z = this.bounds.minZ;
    if (player.z > this.bounds.maxZ) player.z = this.bounds.maxZ;

    if (this.transportMode !== 'stairs') {
      player.y = INTERIOR_ORIGIN.y;
      this.floorY = INTERIOR_ORIGIN.y;
      player.velY = 0;
      player.onGround = true;
      return;
    }

    // Física caminable de escaleras 3D entre plantas (2..5 pisos)
    const lx = player.x - INTERIOR_ORIGIN.x;
    const lz = player.z - INTERIOR_ORIGIN.z;
    const f = this.currentFloor;
    let targetY = INTERIOR_ORIGIN.y + f * ROOM_H;

    // 1) ¿En tramo de SUBIDA desde piso actual f hacia f + 1?
    let onStairs = false;
    if (f < this.totalFloors - 1) {
      const upSide = this._getStairSideForFlight(f);
      const inUpLane = upSide > 0 ? (lx >= STAIR_INNER_X - 0.15) : (lx <= -STAIR_INNER_X + 0.15);
      if (inUpLane && lz <= STAIR_Z_BOTTOM + 0.2 && lz >= STAIR_Z_TOP - 0.2) {
        const t = Math.max(0, Math.min(1, (STAIR_Z_BOTTOM - lz) / STAIR_LEN));
        targetY = INTERIOR_ORIGIN.y + (f + t) * ROOM_H;
        onStairs = true;
        if (t >= 0.94) {
          this.currentFloor = f + 1;
          targetY = INTERIOR_ORIGIN.y + this.currentFloor * ROOM_H;
          this.floorY = targetY;
          this._captureAllWindowsForFloor(this.currentFloor);
          this._renderBar();
        }
      }
    }

    // 2) ¿En tramo de BAJADA desde piso actual f hacia f - 1?
    if (!onStairs && f > 0) {
      const downSide = this._getStairSideForFlight(f - 1);
      const inDownLane = downSide > 0 ? (lx >= STAIR_INNER_X - 0.15) : (lx <= -STAIR_INNER_X + 0.15);
      if (inDownLane && lz <= STAIR_Z_BOTTOM + 0.2 && lz >= STAIR_Z_TOP - 0.2) {
        const t = Math.max(0, Math.min(1, (STAIR_Z_BOTTOM - lz) / STAIR_LEN));
        targetY = INTERIOR_ORIGIN.y + ((f - 1) + t) * ROOM_H;
        onStairs = true;
        if (t <= 0.06) {
          this.currentFloor = f - 1;
          targetY = INTERIOR_ORIGIN.y + this.currentFloor * ROOM_H;
          this.floorY = targetY;
          this._captureAllWindowsForFloor(this.currentFloor);
          this._renderBar();
        }
      }
    }

    player.y = targetY;
    this.floorY = targetY;
    player.velY = 0;
    player.onGround = true;
  }

  exit() {
    if (!this.active) return null;
    const ret = this.returnPos;
    this.active = false;
    this.currentHouse = null;
    this.group.visible = false;
    this._elevAnim = null;
    this._clearOccupants();
    this._disposeGroupChildren(this.structureGroup, true);
    this._windowPlanes = [];
    this._lights = [];
    if (this._barEl) this._barEl.classList.add('hidden');
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('hk-in-house');
    }
    if (this.onExit) this.onExit(ret);
    return ret;
  }

  update(dt, playerRef = null) {
    if (!this.active) return;
    const safeDt = Math.min(0.06, Math.max(0.001, dt || 0.016));
    this._clock += safeDt;

    if (this._ownerApi && this._ownerApi.update && this.dynamicGroup.visible) {
      this._ownerApi.update(safeDt, { state: 'idle', speed: 0 });
    }
    if (this._anchorMesh && this.dynamicGroup.visible) {
      this._anchorMesh.rotation.y += safeDt * 1.4;
      this._anchorMesh.position.y = 0.78 + Math.sin(this._clock * 2.6) * 0.04;
    }
    if (this._petMesh && this.dynamicGroup.visible) {
      const ud = this._petMesh.userData || {};
      if (ud.tail) ud.tail.rotation.z = Math.sin(this._clock * 7.2) * 0.45;
      if (ud.kind === 'bird') {
        this._petMesh.position.y = Math.sin(this._clock * 3.5) * 0.08;
      } else {
        this._petMesh.position.y = Math.abs(Math.sin(this._clock * 2.2)) * 0.025;
      }
    }

    // Animación suave de apertura/cierre de puertas del elevador al llegar al piso
    if (this._elevAnim && this._elevDoorL && this._elevDoorR) {
      this._elevAnim.t += safeDt;
      const p = Math.min(1, this._elevAnim.t / this._elevAnim.dur);
      const slide = Math.sin(p * Math.PI) * 0.62;
      this._elevDoorL.position.x = -0.465 - slide;
      this._elevDoorR.position.x = 0.465 + slide;
      if (p >= 1) {
        this._elevDoorL.position.x = -0.465;
        this._elevDoorR.position.x = 0.465;
        this._elevAnim = null;
      }
    }

    // Micro-paralaje óptico en tiempo real (O(1), 0 renders extra) + refresco ligero 1.5 Hz cerca de ventanas
    if (playerRef && this._windowPlanes.length) {
      const lx = playerRef.x - INTERIOR_ORIGIN.x;
      const ly = (playerRef.y - INTERIOR_ORIGIN.y) + 1.55;
      const lz = playerRef.z - INTERIOR_ORIGIN.z;
      for (const wp of this._windowPlanes) {
        if (!wp.viewPlane) continue;
        if (this.transportMode !== 'elevator' && wp.floor !== this.currentFloor) continue;
        const dx = lx - wp.localPos.x;
        const dz = lz - wp.localPos.z;
        const cosR = Math.cos(-(wp.rotY || 0));
        const sinR = Math.sin(-(wp.rotY || 0));
        // Desplazamiento lateral relativo al plano de la ventana
        const localSide = dx * cosR - dz * sinR;
        const localElev = ly - wp.localPos.y;
        const shiftX = Math.max(-0.26, Math.min(0.26, localSide * 0.075));
        const shiftY = Math.max(-0.12, Math.min(0.12, localElev * 0.055));
        wp.viewPlane.position.x = shiftX;
        wp.viewPlane.position.y = shiftY;
      }

      if (this.renderer) {
        this._winRefreshTimer += safeDt;
        if (this._winRefreshTimer >= 0.7) {
          this._winRefreshTimer = 0;
          const activeWindows = this._windowPlanes.filter(wp =>
            (this.transportMode === 'elevator' || wp.floor === this.currentFloor)
            && Math.hypot(lx - wp.localPos.x, lz - wp.localPos.z) < 4.4
            && Math.abs((playerRef.y - INTERIOR_ORIGIN.y) - (wp.localPos.y - 1.8)) < 2.4
          );
          if (activeWindows.length) {
            const pick = activeWindows[this._winRefreshCursor % activeWindows.length];
            this._winRefreshCursor++;
            this._captureWindowView(pick.dir, this.currentFloor);
          }
        }
      }
    }
  }

  dispose() {
    this._clearOccupants();
    this._disposeGroupChildren(this.structureGroup, false);
    for (const rt of Object.values(this._winRT)) {
      if (rt && rt.dispose) rt.dispose();
    }
    this._winRT = {};
    if (this._barEl && this._barEl.parentNode) this._barEl.parentNode.removeChild(this._barEl);
    this._barEl = null;
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
