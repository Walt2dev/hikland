// houseInterior.js - Interior 3D caminable reutilizable (1 sola habitación compartida = 0 impacto FPS).
// Permite entrar a cualquier casa de Hikland al instante, dejar mascotas rescatadas adentro (aura verde),
// ver a la mascota adoptada y al dueño viviendo dentro (aura morada) o interactuar con el negocio.

import * as THREE from 'three';
import { buildSimplePetMesh } from './petFollower.js';
import { createDixarHumanoid } from './dixarHumanoid.js';

export const INTERIOR_ORIGIN = { x: 0, y: 420, z: 0 };
const ROOM_W = 10.0;
const ROOM_H = 3.8;
const ROOM_D = 9.0;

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
  // 06:55 detenido vs 07:00 Nuevo Amanecer (Fase 5)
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

let stylesInjected = false;
function injectInteriorStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-interior-style';
  style.textContent = `
    .hk-int-bar {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
      z-index: 950; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
      padding: 10px 15px; border-radius: 16px; max-width: min(92vw, 720px);
      border: 1px solid rgba(255,209,102,.48);
      background: rgba(10, 17, 30, .90); backdrop-filter: blur(8px);
      color: #eef5ff; font-family: system-ui, sans-serif; font-size: .78rem;
      box-shadow: 0 16px 40px rgba(0,0,0,.6);
    }
    .hk-int-bar.hidden { display: none; }
    .hk-int-tag { padding: 3px 9px; border-radius: 999px; font: 800 .62rem monospace; }
    .hk-int-tag.empty { background: rgba(255,209,102,.18); color: #ffd166; border: 1px solid rgba(255,209,102,.45); }
    .hk-int-tag.green { background: rgba(40,240,132,.18); color: #7dffae; border: 1px solid rgba(40,240,132,.5); }
    .hk-int-tag.purple { background: rgba(176,92,255,.22); color: #dfb6ff; border: 1px solid rgba(176,92,255,.58); }
    .hk-int-btn {
      padding: 7px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,.24);
      background: rgba(255,255,255,.08); color: #fff; font: 800 .68rem monospace; cursor: pointer;
    }
    .hk-int-btn.green { border-color: rgba(40,240,132,.6); background: rgba(40,240,132,.2); color: #d9ffe8; }
    .hk-int-btn.purple { border-color: rgba(176,92,255,.65); background: rgba(176,92,255,.22); color: #f0dbff; }
    .hk-int-btn.exit { border-color: rgba(255,209,102,.55); background: rgba(255,209,102,.16); color: #ffe8a3; }
  `;
  document.head.appendChild(style);
}

export class HouseInteriorSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.onDeliverPet = options.onDeliverPet || null;
    this.onOpenBusiness = options.onOpenBusiness || null;
    this.onHangPhoto = options.onHangPhoto || null;
    this.onExit = options.onExit || null;
    this.onToast = options.onToast || (() => {});

    this.active = false;
    this.currentHouse = null;
    this.returnPos = null;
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

    this.dynamicGroup = new THREE.Group();
    this.dynamicGroup.name = 'interior_occupants';
    this.group.add(this.dynamicGroup);

    this._petMesh = null;
    this._ownerApi = null;
    this._anchorMesh = null;
    this._photoPlane = null;
    this._photoMat = null;
    this._clockMat = null;
    this._dawnRestored = false;
    this._wallMat = null;
    this._rugMat = null;
    this._light = null;
    this._barEl = null;
    this._clock = 0;

    this._buildSharedRoom();
    if (this.scene) this.scene.add(this.group);
    injectInteriorStyles();
    this._ensureBar();
  }

  _buildSharedRoom() {
    const floorTex = makeWoodFloorTexture();
    const floorMat = new THREE.MeshLambertMaterial({ map: floorTex, color: floorTex ? 0xffffff : 0x9b734e, emissive: 0x332418, emissiveIntensity: 0.35 });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xf2eadc, emissive: 0x453d32, emissiveIntensity: 0.38, side: THREE.DoubleSide });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0x6f4e32, emissive: 0x24180e, emissiveIntensity: 0.25 });
    const ceilMat = new THREE.MeshLambertMaterial({ color: 0xf6f3ec, emissive: 0x454038, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    const sofaMat = new THREE.MeshLambertMaterial({ color: 0x3f657a });
    const cushionMat = new THREE.MeshLambertMaterial({ color: 0xd99b42 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x7c5334 });
    const rugTex = makeRugTexture('#3a7c80');
    const rugMat = new THREE.MeshLambertMaterial({ map: rugTex, color: 0xffffff });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xcbe8ff });
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x5c3b24 });
    const matExitMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.75 });

    this._wallMat = wallMat;
    this._rugMat = rugMat;

    // Piso y techo
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM_H;
    this.group.add(ceiling);

    // 4 paredes sólidas
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), wallMat);
    backWall.position.set(0, ROOM_H * 0.5, -ROOM_D * 0.5);
    this.group.add(backWall);

    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), wallMat);
    frontWall.rotation.y = Math.PI;
    frontWall.position.set(0, ROOM_H * 0.5, ROOM_D * 0.5);
    this.group.add(frontWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-ROOM_W * 0.5, ROOM_H * 0.5, 0);
    this.group.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(ROOM_W * 0.5, ROOM_H * 0.5, 0);
    this.group.add(rightWall);

    // Vigas de madera en techo
    for (const bz of [-2.4, 0, 2.4]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.22, 0.26), trimMat);
      beam.position.set(0, ROOM_H - 0.12, bz);
      this.group.add(beam);
    }

    // Alfombra central acogedora
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.015, -0.4);
    this.group.add(rug);

    // Ventana luminosa trasera con marco
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 0.14), trimMat);
    winFrame.position.set(0, 2.1, -ROOM_D * 0.5 + 0.06);
    this.group.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.3), winMat);
    winGlass.position.set(0, 2.1, -ROOM_D * 0.5 + 0.14);
    this.group.add(winGlass);

    // Puerta de salida (+Z) + tapete dorado indicador
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 0.16), trimMat);
    doorFrame.position.set(0, 1.25, ROOM_D * 0.5 - 0.06);
    this.group.add(doorFrame);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, 0.12), doorMat);
    doorPanel.position.set(0, 1.18, ROOM_D * 0.5 - 0.10);
    this.group.add(doorPanel);
    const exitMat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), matExitMat);
    exitMat.rotation.x = -Math.PI / 2;
    exitMat.position.set(0, 0.02, ROOM_D * 0.5 - 0.72);
    this.group.add(exitMat);

    // Mobiliario acogedor ligero (sofá, mesa, librero, planta, lámpara)
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.95), sofaMat);
    sofaBase.position.set(-2.9, 0.225, -1.6);
    sofaBase.rotation.y = Math.PI * 0.5;
    this.group.add(sofaBase);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.22), sofaMat);
    sofaBack.position.set(-3.3, 0.68, -1.6);
    sofaBack.rotation.y = Math.PI * 0.5;
    this.group.add(sofaBack);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.18), cushionMat);
    pillow.position.set(-3.0, 0.58, -2.35);
    pillow.rotation.y = 0.4;
    this.group.add(pillow);

    // Mesa de centro + lámpara
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.85), woodMat);
    tableTop.position.set(-1.3, 0.48, -1.6);
    this.group.add(tableTop);
    for (const sx of [-0.58, 0.58]) for (const sz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.07), woodMat);
      leg.position.set(-1.3 + sx, 0.23, -1.6 + sz);
      this.group.add(leg);
    }

    // Librero / mostrador a la derecha
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 2.2), woodMat);
    shelf.position.set(ROOM_W * 0.5 - 0.38, 1.05, -1.2);
    this.group.add(shelf);
    const bookColors = [0xc95448, 0x3a7c80, 0xd9a84c, 0x5c6ec2];
    for (let r = 0; r < 3; r++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.6), new THREE.MeshLambertMaterial({ color: bookColors[r % bookColors.length] }));
      b.position.set(ROOM_W * 0.5 - 0.52, 0.65 + r * 0.52, -1.2);
      this.group.add(b);
    }

    // Planta interior
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8), new THREE.MeshLambertMaterial({ color: 0xb86644 }));
    pot.position.set(3.5, 0.18, -3.3);
    this.group.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshLambertMaterial({ color: 0x3b8c52 }));
    bush.position.set(3.5, 0.62, -3.3);
    this.group.add(bush);

    // Reloj de pared detenido a las 06:55 (avanza a 07:00 al restaurar el tiempo en Fase 5!)
    const clockTex = makeStoppedClockTexture(false);
    const clockMat = new THREE.MeshBasicMaterial({ map: clockTex, color: clockTex ? 0xffffff : 0xf4ead8 });
    this._clockMat = clockMat;
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20),
      clockMat
    );
    clockFace.position.set(2.8, 2.35, -ROOM_D * 0.5 + 0.08);
    this.group.add(clockFace);

    // Marco para colgar fotografía del jugador en la pared izquierda (huella visible)
    const photoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.15, 1.48), trimMat);
    photoFrame.position.set(-ROOM_W * 0.5 + 0.06, 2.05, 0.85);
    this.group.add(photoFrame);
    const photoMat = new THREE.MeshBasicMaterial({ color: 0x2a3548 });
    const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.98), photoMat);
    photoPlane.rotation.y = Math.PI / 2;
    photoPlane.position.set(-ROOM_W * 0.5 + 0.13, 2.05, 0.85);
    this.group.add(photoPlane);
    this._photoPlane = photoPlane;
    this._photoMat = photoMat;

    // Lámpara colgante cálida (solo ilumina mientras estamos adentro)
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.32, 10), new THREE.MeshBasicMaterial({ color: 0xffe4a8 }));
    lampShade.position.set(0, ROOM_H - 0.55, -0.3);
    this.group.add(lampShade);

    const ptLight = new THREE.PointLight(0xffe9c2, 2.1, 18, 1.1);
    ptLight.position.set(0, ROOM_H - 0.72, -0.3);
    ptLight.visible = false;
    this.group.add(ptLight);
    this._light = ptLight;
  }

  _clearOccupants() {
    if (this._ownerApi) {
      if (this._ownerApi.group && this._ownerApi.group.parent) this.dynamicGroup.remove(this._ownerApi.group);
      if (this._ownerApi.dispose) this._ownerApi.dispose();
      this._ownerApi = null;
    }
    while (this.dynamicGroup.children.length) {
      const ch = this.dynamicGroup.children[this.dynamicGroup.children.length - 1];
      this.dynamicGroup.remove(ch);
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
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

    // Color sutil de pared según estado de la casa
    if (this._wallMat) {
      if (ctx.status === 'sold') this._wallMat.color.setHex(0xf1e8f7); // tono lavanda cálido (casa vendida / aura morada)
      else if (ctx.status === 'pet') this._wallMat.color.setHex(0xeaf5ee); // tono menta suave (casa con mascota / aura verde)
      else this._wallMat.color.setHex(0xf3ece0);
    }

    // Objeto-ancla de la Casa-Memoria sobre la mesa de centro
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

    // Fotografía colgada en la pared si el jugador dejó su huella aquí
    this._applyWallPhoto(ctx.housePhoto || null);

    // Mascota adentro si la casa ya tiene mascota o fue vendida con mascota adoptada
    if (ctx.petRecord) {
      const petMesh = buildSimplePetMesh(ctx.petRecord);
      petMesh.position.set(0.35, 0, -0.5);
      petMesh.rotation.y = 0.35;
      this.dynamicGroup.add(petMesh);
      this._petMesh = petMesh;
    }

    // Dueño (NPC realista Dixar3D) viviendo adentro si la casa ya fue vendida (aura morada)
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
    let tagText = '🏠 CASA DISPONIBLE';
    if (c.status === 'pet') { tagCls = 'green'; tagText = '🟢 AURA VERDE · CASA CON MASCOTA'; }
    else if (c.status === 'sold') { tagCls = 'purple'; tagText = '🟣 AURA MORADA · VENDIDA CON MASCOTA Y DUEÑO'; }

    let actions = '';
    if (c.status === 'empty' && c.canLeavePet) {
      actions += `<button type="button" class="hk-int-btn green" id="hk-int-leave-pet">🐾 Dejar mascota aquí (Aura Verde)</button>`;
    }
    if (c.status === 'sold' && c.business) {
      actions += `<button type="button" class="hk-int-btn purple" id="hk-int-open-biz">🏪 Abrir negocio (${c.business.customName || 'Comercio'})</button>`;
    } else if (c.status === 'sold' && !c.business) {
      actions += `<button type="button" class="hk-int-btn purple" id="hk-int-choose-biz">✨ Elegir profesión del negocio</button>`;
    }
    if (this.onHangPhoto) {
      actions += `<button type="button" class="hk-int-btn" id="hk-int-hang-photo">🖼️ ${c.housePhoto ? 'Cambiar foto colgada' : 'Colgar tu última foto'}</button>`;
    }
    actions += `<button type="button" class="hk-int-btn exit" id="hk-int-exit">🚪 Salir a la calle [E]</button>`;

    const mem = c.memory;
    const clockLabel = this._dawnRestored ? '🌅 07:00 · Tiempo Devuelto' : '🕰️ 06:55';
    const memHtml = mem
      ? `<div style="width:100%;font-size:.72rem;color:#ffe6b5;border-top:1px solid rgba(255,209,102,.22);padding-top:6px;margin-top:2px;line-height:1.4;">
          <b>${clockLabel} · ${mem.name} (${mem.family})</b> — <i>"${mem.oneLine}"</i><br>
          <span style="color:#9eeeff;">✦ Objeto-ancla (${mem.anchorName}): ${mem.fragment}</span>
        </div>`
      : '';

    this._barEl.innerHTML = `
      <span class="hk-int-tag ${tagCls}">${tagText}</span>
      <span><b>${c.name || (mem ? mem.name : 'Casa de Hikland')}</b>${c.ownerName ? ` · Dueño: ${c.ownerName}` : ''}${c.petName ? ` · 🐾 ${c.petName}` : ''}</span>
      ${actions}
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
  }

  enter(houseCtx, exteriorReturnPos) {
    if (!houseCtx) return null;
    this.currentHouse = { ...houseCtx };
    this.returnPos = exteriorReturnPos ? { ...exteriorReturnPos } : { x: houseCtx.x, y: 2, z: houseCtx.z + 6, yaw: 0 };
    this.active = true;
    this.group.visible = true;
    if (this._light) this._light.visible = true;
    this._populateOccupants(this.currentHouse);
    if (this._barEl) {
      this._barEl.classList.remove('hidden');
      this._renderBar();
    }
    return {
      x: INTERIOR_ORIGIN.x,
      y: this.floorY,
      z: INTERIOR_ORIGIN.z + ROOM_D * 0.5 - 1.5,
      yaw: Math.PI
    };
  }

  isNearExitDoor(px, pz) {
    if (!this.active) return false;
    return Math.hypot(px - INTERIOR_ORIGIN.x, pz - (INTERIOR_ORIGIN.z + ROOM_D * 0.5 - 0.8)) < 2.2;
  }

  clampPlayerPosition(player) {
    if (!this.active || !player) return;
    if (player.x < this.bounds.minX) player.x = this.bounds.minX;
    if (player.x > this.bounds.maxX) player.x = this.bounds.maxX;
    if (player.z < this.bounds.minZ) player.z = this.bounds.minZ;
    if (player.z > this.bounds.maxZ) player.z = this.bounds.maxZ;
    player.y = this.floorY;
    player.velY = 0;
    player.onGround = true;
  }

  exit() {
    if (!this.active) return null;
    const ret = this.returnPos;
    this.active = false;
    this.currentHouse = null;
    this.group.visible = false;
    if (this._light) this._light.visible = false;
    this._clearOccupants();
    if (this._barEl) this._barEl.classList.add('hidden');
    if (this.onExit) this.onExit(ret);
    return ret;
  }

  update(dt) {
    if (!this.active) return;
    const safeDt = Math.min(0.06, Math.max(0.001, dt || 0.016));
    this._clock += safeDt;
    if (this._ownerApi && this._ownerApi.update) {
      this._ownerApi.update(safeDt, { state: 'idle', speed: 0 });
    }
    if (this._anchorMesh) {
      this._anchorMesh.rotation.y += safeDt * 1.4;
      this._anchorMesh.position.y = 0.78 + Math.sin(this._clock * 2.6) * 0.04;
    }
    if (this._petMesh) {
      const ud = this._petMesh.userData || {};
      if (ud.tail) ud.tail.rotation.z = Math.sin(this._clock * 7.2) * 0.45;
      if (ud.kind === 'bird') {
        this._petMesh.position.y = Math.sin(this._clock * 3.5) * 0.08;
      } else {
        this._petMesh.position.y = Math.abs(Math.sin(this._clock * 2.2)) * 0.025;
      }
    }
  }

  dispose() {
    this._clearOccupants();
    if (this._barEl && this._barEl.parentNode) this._barEl.parentNode.removeChild(this._barEl);
    this._barEl = null;
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
