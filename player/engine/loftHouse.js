// loftHouse.js - Casa estilo Loft inicial del jugador (Sala, Cocina, Escalera, Oficina-Estudio en Mezzanine,
// Balcón abierto con sillas y mesita, y Computadora Virtual interactiva con terminal + puente CMD local opcional).

import * as THREE from 'three';

export const LOFT_EXTERIOR_POS = { x: -14, z: -12 };
export const LOFT_INTERIOR_ORIGIN = { x: 0, y: 620, z: 0 };

function makeLabelTex(title, bg = '#151922', fg = '#f5d073') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fg;
  ctx.font = 'bold 20px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class LoftHouseSystem {
  constructor({ scene, terrain, world, onToast, onCommandAction }) {
    this.scene = scene;
    this.terrain = terrain;
    this.world = world;
    this.onToast = typeof onToast === 'function' ? onToast : null;
    this.onCommandAction = typeof onCommandAction === 'function' ? onCommandAction : null;

    this.active = false;
    this.pcOpen = false;
    this._playerRef = null;
    this.floorY = LOFT_INTERIOR_ORIGIN.y;
    this.upperY = this.floorY + 3.4;

    this.bounds = {
      minX: LOFT_INTERIOR_ORIGIN.x - 6.8,
      maxX: LOFT_INTERIOR_ORIGIN.x + 6.8,
      minZ: LOFT_INTERIOR_ORIGIN.z - 9.8, // incluye balcón abierto
      maxZ: LOFT_INTERIOR_ORIGIN.z + 5.8
    };

    this.extGroup = new THREE.Group();
    this.extGroup.name = 'player_loft_exterior';
    this.scene.add(this.extGroup);

    this.intGroup = new THREE.Group();
    this.intGroup.name = 'player_loft_interior';
    this.intGroup.visible = false;
    this.scene.add(this.intGroup);

    this.colliders = [];
    this.extColliders = [];
    this.extPlatforms = [];
    this.geos = [];
    this.mats = [];
    this.textures = [];
    this.currentZone = 'Planta Baja · Sala y Cocina';

    this.pcPos = { x: LOFT_INTERIOR_ORIGIN.x - 3.6, y: this.upperY, z: LOFT_INTERIOR_ORIGIN.z - 2.6 };
    this.exitPos = { x: LOFT_INTERIOR_ORIGIN.x, y: this.floorY, z: LOFT_INTERIOR_ORIGIN.z + 5.1 };
    this.porchY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(LOFT_EXTERIOR_POS.x, LOFT_EXTERIOR_POS.z) : 0;
    this.returnPos = { x: LOFT_EXTERIOR_POS.x, y: this.porchY + 0.35, z: LOFT_EXTERIOR_POS.z + 7.2, yaw: 0 };

    // Estado de terminal PC
    this.bridgeUrl = 'http://127.0.0.1:8765';
    this.bridgeToken = '';
    this.bridgeConnected = false;

    this._buildExterior();
    this._buildInterior();
    this._buildHUD();
  }

  _m(color, o = {}) {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.roughness != null ? o.roughness : 0.78,
      metalness: o.metalness != null ? o.metalness : 0.06,
      emissive: o.emissive || 0x000000,
      emissiveIntensity: o.emissiveIntensity || 0,
      transparent: !!o.transparent,
      opacity: o.opacity != null ? o.opacity : 1,
      side: o.side || THREE.FrontSide
    });
    this.mats.push(m);
    return m;
  }

  _box(parent, w, h, d, mat, x, y, z, colArr = null, ry = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    this.geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    if (colArr) {
      const hw = Math.abs(Math.cos(ry)) * w * 0.5 + Math.abs(Math.sin(ry)) * d * 0.5;
      const hd = Math.abs(Math.sin(ry)) * w * 0.5 + Math.abs(Math.cos(ry)) * d * 0.5;
      colArr.push({ minX: x - hw, maxX: x + hw, minY: y - h * 0.5, maxY: y + h * 0.5, minZ: z - hd, maxZ: z + hd });
    }
    return m;
  }

  _cyl(parent, rt, rb, h, seg, mat, x, y, z, colArr = null) {
    const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    this.geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    if (colArr) {
      const r = Math.max(rt, rb);
      colArr.push({ minX: x - r, maxX: x + r, minY: y - h * 0.5, maxY: y + h * 0.5, minZ: z - r, maxZ: z + r });
    }
    return m;
  }

  _sign(parent, title, w, h, x, y, z, ry = 0) {
    const tex = makeLabelTex(title);
    if (tex) this.textures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex || null, color: 0xffffff });
    this.mats.push(mat);
    return this._box(parent, w, h, 0.08, mat, x, y, z, null, ry);
  }

  _buildExterior() {
    const bx = LOFT_EXTERIOR_POS.x;
    const bz = LOFT_EXTERIOR_POS.z;
    const y0 = this.porchY;
    this.returnPos.y = y0 + 0.35;

    const brick = this._m(0x9e4b36, { roughness: 0.9 });
    const wood = this._m(0x7c5333, { roughness: 0.8 });
    const darkSteel = this._m(0x232830, { roughness: 0.45, metalness: 0.55 });
    const glass = this._m(0x88d4f2, { transparent: true, opacity: 0.45, roughness: 0.15 });
    const deck = this._m(0xb5895a, { roughness: 0.88 });
    const glowDoor = this._m(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.7 });

    // Base / porche exterior caminable
    this._box(this.extGroup, 13.5, 0.36, 12.0, deck, bx, y0 + 0.18, bz + 0.8);
    if (this.world && this.world.staticPlatforms) {
      const p = { rect: true, x: bx, z: bz + 0.8, hw: 6.8, hd: 6.0, r: 9.2, y: y0 + 0.36, maxRise: 1.5, chunkKey: 'player_loft' };
      this.world.staticPlatforms.push(p);
      this.extPlatforms.push(p);
    }

    // Cuerpo del Loft (2 niveles: ladrillo abajo, madera + grandes ventanales arriba)
    this._box(this.extGroup, 11.4, 3.3, 8.6, brick, bx, y0 + 1.85, bz - 0.8);
    this._box(this.extGroup, 11.4, 3.3, 8.6, wood, bx, y0 + 5.15, bz - 0.8);
    this._box(this.extGroup, 12.2, 0.38, 9.8, darkSteel, bx, y0 + 6.95, bz - 0.8);

    // Balcón frontal exterior en planta alta (con mesita y 2 sillas visibles desde afuera)
    this._box(this.extGroup, 7.6, 0.24, 2.8, deck, bx - 1.2, y0 + 3.5, bz + 4.4);
    this._box(this.extGroup, 7.6, 0.95, 0.14, darkSteel, bx - 1.2, y0 + 4.05, bz + 5.75);
    this._cyl(this.extGroup, 0.45, 0.45, 0.65, 10, darkSteel, bx - 1.2, y0 + 3.95, bz + 4.5);
    for (const sx of [-1.0, 1.0]) {
      this._box(this.extGroup, 0.55, 0.72, 0.55, wood, bx - 1.2 + sx, y0 + 3.98, bz + 4.5);
    }

    // Ventanales panorámicos con marco de acero
    this._box(this.extGroup, 4.4, 2.4, 0.18, glass, bx + 2.8, y0 + 2.1, bz + 3.55);
    this._box(this.extGroup, 4.4, 2.4, 0.18, glass, bx - 1.2, y0 + 5.2, bz + 3.55);
    this._box(this.extGroup, 3.2, 2.4, 0.18, glass, bx + 3.4, y0 + 5.2, bz + 3.55);

    // Puerta de entrada brillante frente al spawn
    this._box(this.extGroup, 2.3, 2.75, 0.28, darkSteel, bx, y0 + 1.55, bz + 3.55);
    this._box(this.extGroup, 1.85, 2.45, 0.16, glowDoor, bx, y0 + 1.5, bz + 3.62);
    this._sign(this.extGroup, 'MI LOFT · [E] ENTRAR', 3.4, 0.68, bx, y0 + 3.35, bz + 3.72, Math.PI);

    if (this.world && this.world.staticColliders) {
      const c = {
        min: new THREE.Vector3(bx - 5.7, y0, bz - 5.1),
        max: new THREE.Vector3(bx + 5.7, y0 + 7.2, bz + 3.5)
      };
      this.world.staticColliders.push(c);
      this.extColliders.push(c);
    }
  }

  _buildInterior() {
    const ox = LOFT_INTERIOR_ORIGIN.x;
    const oy = this.floorY;
    const uy = this.upperY;
    const oz = LOFT_INTERIOR_ORIGIN.z;

    const oak = this._m(0xb98b5c, { roughness: 0.72 });
    const darkWood = this._m(0x4a2f1d, { roughness: 0.78 });
    const brick = this._m(0x8e4230, { roughness: 0.9 });
    const plaster = this._m(0xf2ece0, { roughness: 0.85 });
    const steel = this._m(0x22262e, { roughness: 0.42, metalness: 0.65 });
    const marble = this._m(0xe8e2d7, { roughness: 0.32 });
    const sofaMat = this._m(0xc45c3c, { roughness: 0.88 });
    const cushionMat = this._m(0xf4ead5, { roughness: 0.9 });
    const rugMat = this._m(0x2a5f63, { roughness: 0.95 });
    const glass = this._m(0x9bdcf5, { transparent: true, opacity: 0.36, roughness: 0.12 });
    const glowWarm = this._m(0xffd26a, { emissive: 0xffaa33, emissiveIntensity: 0.75 });
    const screenMat = this._m(0x164e63, { emissive: 0x22d3ee, emissiveIntensity: 0.75 });
    const plantGreen = this._m(0x3a8d48, { roughness: 0.85 });
    const deckMat = this._m(0x9f7146, { roughness: 0.86 });
    const skyBackdrop = this._m(0x255a85, { emissive: 0x163957, emissiveIntensity: 0.55 });

    // Iluminación cálida del Loft
    const amb = new THREE.AmbientLight(0xfff1de, 0.88);
    const sun = new THREE.DirectionalLight(0xffe7c4, 0.95);
    sun.position.set(ox + 8, oy + 14, oz - 12);
    this.intGroup.add(amb, sun);

    // Piso Planta Baja (14m x 12m) y techo alto (6.9m)
    this._box(this.intGroup, 14.2, 0.28, 12.2, oak, ox, oy - 0.14, oz);
    this._box(this.intGroup, 14.2, 0.28, 12.2, plaster, ox, oy + 6.9, oz);

    // Paredes perimetrales (Oeste de ladrillo visto estilo loft, Este y Sur aplanado claro)
    this._box(this.intGroup, 0.35, 7.0, 12.2, brick, ox - 7.1, oy + 3.5, oz);
    this._box(this.intGroup, 0.35, 7.0, 12.2, plaster, ox + 7.1, oy + 3.5, oz);
    this._box(this.intGroup, 14.2, 7.0, 0.35, plaster, ox, oy + 3.5, oz + 6.1);

    // Pared Norte (z = oz - 6.0): Planta baja cerrada + Planta Alta con PUERTA CORREDIZA ABIERTA AL BALCÓN
    this._box(this.intGroup, 14.2, 3.4, 0.35, plaster, ox, oy + 1.7, oz - 6.0);
    // Arriba deja abertura central de 3.2m para salir al balcón (x: -1.6 .. +1.6)
    this._box(this.intGroup, 5.4, 3.6, 0.35, glass, ox - 4.4, uy + 1.8, oz - 6.0, this.colliders);
    this._box(this.intGroup, 5.4, 3.6, 0.35, glass, ox + 4.4, uy + 1.8, oz - 6.0, this.colliders);
    this._box(this.intGroup, 3.4, 0.7, 0.35, steel, ox, uy + 3.25, oz - 6.0);
    this._sign(this.intGroup, 'BALCÓN AL AIRE LIBRE ↑', 3.4, 0.56, ox, uy + 3.1, oz - 5.75, 0);

    // Portal de salida en Planta Baja (Sur: oz + 5.95)
    this._box(this.intGroup, 2.8, 3.1, 0.25, steel, ox, oy + 1.55, oz + 5.92);
    this._box(this.intGroup, 2.2, 2.75, 0.16, glowWarm, ox, oy + 1.45, oz + 5.86);
    this._sign(this.intGroup, 'SALIR AL MUNDO [E]', 3.4, 0.6, ox, oy + 3.2, oz + 5.7, Math.PI);

    // =========================================================================
    // 1. PLANTA BAJA OESTE: SALA COZY
    // =========================================================================
    this._box(this.intGroup, 5.6, 0.04, 4.8, rugMat, ox - 3.6, oy + 0.02, oz + 0.6);
    // Sofá en L
    this._box(this.intGroup, 3.6, 0.52, 1.15, sofaMat, ox - 3.6, oy + 0.26, oz - 1.3, this.colliders);
    this._box(this.intGroup, 3.6, 0.62, 0.28, sofaMat, ox - 3.6, oy + 0.72, oz - 1.75, this.colliders);
    this._box(this.intGroup, 1.15, 0.52, 2.4, sofaMat, ox - 5.2, oy + 0.26, oz + 0.4, this.colliders);
    this._box(this.intGroup, 0.28, 0.62, 2.4, sofaMat, ox - 5.65, oy + 0.72, oz + 0.4, this.colliders);
    // Cojines
    for (const cx of [-4.6, -3.5, -2.4]) {
      this._box(this.intGroup, 0.58, 0.36, 0.22, cushionMat, ox + cx, oy + 0.68, oz - 1.48);
    }
    // Mesa de centro + taza de café
    this._box(this.intGroup, 1.8, 0.42, 0.95, darkWood, ox - 3.3, oy + 0.21, oz + 0.5, this.colliders);
    this._cyl(this.intGroup, 0.08, 0.07, 0.14, 8, cushionMat, ox - 3.1, oy + 0.49, oz + 0.5);
    // Consola de TV frente al sofá
    this._box(this.intGroup, 2.8, 0.55, 0.65, darkWood, ox - 3.5, oy + 0.28, oz + 3.2, this.colliders);
    this._box(this.intGroup, 2.1, 1.18, 0.1, steel, ox - 3.5, oy + 1.25, oz + 3.35);
    this._box(this.intGroup, 1.95, 1.04, 0.08, screenMat, ox - 3.5, oy + 1.25, oz + 3.29);
    // Lámpara de pie cálida
    this._cyl(this.intGroup, 0.05, 0.18, 1.85, 8, steel, ox - 6.0, oy + 0.92, oz - 1.4, this.colliders);
    this._cyl(this.intGroup, 0.24, 0.34, 0.36, 10, glowWarm, ox - 6.0, oy + 1.95, oz - 1.4);

    // =========================================================================
    // 2. PLANTA BAJA ESTE: COCINA MODERNA CON ISLA
    // =========================================================================
    // Barra trasera con fregadero y estufa (x: +3.6, z: -4.8)
    this._box(this.intGroup, 5.2, 0.92, 0.95, darkWood, ox + 3.8, oy + 0.46, oz - 5.1, this.colliders);
    this._box(this.intGroup, 5.3, 0.1, 1.02, marble, ox + 3.8, oy + 0.96, oz - 5.1);
    // Estufa y campana
    this._box(this.intGroup, 1.2, 0.08, 0.72, steel, ox + 3.2, oy + 1.02, oz - 5.1);
    this._box(this.intGroup, 1.35, 0.55, 0.85, steel, ox + 3.2, oy + 2.45, oz - 5.1);
    // Refrigerador
    this._box(this.intGroup, 1.15, 2.25, 0.98, steel, ox + 6.1, oy + 1.12, oz - 5.0, this.colliders);
    // Alacenas superiores
    this._box(this.intGroup, 3.6, 0.95, 0.55, darkWood, ox + 3.2, oy + 2.35, oz - 5.45);
    // Isla central con 3 bancos
    this._box(this.intGroup, 3.4, 0.95, 1.15, darkWood, ox + 3.6, oy + 0.48, oz - 2.2, this.colliders);
    this._box(this.intGroup, 3.6, 0.12, 1.35, marble, ox + 3.6, oy + 0.98, oz - 2.2);
    for (const bx of [2.5, 3.6, 4.7]) {
      this._cyl(this.intGroup, 0.22, 0.24, 0.68, 8, steel, ox + bx, oy + 0.34, oz - 1.2, this.colliders);
    }

    // =========================================================================
    // 3. ESCALERA FLOTANTE (x = +4.8..+6.8, z = +3.2 -> -1.4) HACIA MEZZANINE
    // =========================================================================
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const sy = oy + ((i + 1) / steps) * (uy - oy);
      const sz = oz + 3.4 - i * 0.48;
      this._box(this.intGroup, 1.9, 0.12, 0.52, oak, ox + 5.6, sy - 0.06, sz);
    }
    this._box(this.intGroup, 0.1, 3.8, 5.2, steel, ox + 4.6, oy + 2.2, oz + 1.1, this.colliders);
    this._sign(this.intGroup, '↑ OFICINA / ESTUDIO Y BALCÓN', 3.4, 0.55, ox + 5.4, oy + 2.6, oz + 4.1, Math.PI);

    // =========================================================================
    // 4. PLANTA ALTA (MEZZANINE: OFICINA ESTUDIO + COMPUTADORA VIRTUAL)
    // =========================================================================
    // Piso Mezzanine Norte (x: -7..+7, z: -6.0..-0.6) + Pasillo escalera Este (x: +4.4..+7, z: -0.6..+4.2)
    this._box(this.intGroup, 14.0, 0.26, 5.4, oak, ox, uy - 0.13, oz - 3.3);
    this._box(this.intGroup, 2.6, 0.26, 4.8, oak, ox + 5.7, uy - 0.13, oz + 1.8);
    // Barandal vidrio/acero mirando hacia la sala abajo
    this._box(this.intGroup, 11.4, 1.02, 0.16, glass, ox - 1.3, uy + 0.51, oz - 0.65, this.colliders);
    this._box(this.intGroup, 11.4, 0.1, 0.2, steel, ox - 1.3, uy + 1.04, oz - 0.65);

    // Escritorio Oficina / Estudio (Oeste: x = -4.2, z = -3.4)
    this._box(this.intGroup, 3.4, 0.82, 1.15, darkWood, ox - 3.8, uy + 0.41, oz - 3.5, this.colliders);
    this._box(this.intGroup, 1.0, 0.82, 2.2, darkWood, ox - 5.1, uy + 0.41, oz - 2.6, this.colliders);
    // Silla ergonómica
    this._box(this.intGroup, 0.65, 0.52, 0.65, steel, ox - 3.6, uy + 0.36, oz - 2.2, this.colliders);
    this._box(this.intGroup, 0.65, 0.95, 0.14, sofaMat, ox - 3.6, uy + 0.95, oz - 1.9);
    // COMPUTADORA VIRTUAL (Doble monitor encendido + teclado + torre PC)
    this._box(this.intGroup, 1.05, 0.64, 0.08, steel, ox - 4.15, uy + 1.24, oz - 3.65, null, 0.12);
    this._box(this.intGroup, 0.96, 0.55, 0.06, screenMat, ox - 4.15, uy + 1.24, oz - 3.6, null, 0.12);
    this._box(this.intGroup, 1.05, 0.64, 0.08, steel, ox - 3.05, uy + 1.24, oz - 3.65, null, -0.14);
    this._box(this.intGroup, 0.96, 0.55, 0.06, screenMat, ox - 3.05, uy + 1.24, oz - 3.6, null, -0.14);
    this._box(this.intGroup, 0.72, 0.05, 0.28, steel, ox - 3.6, uy + 0.85, oz - 3.25);
    this._box(this.intGroup, 0.36, 0.56, 0.58, steel, ox - 2.45, uy + 1.1, oz - 3.5);
    this._sign(this.intGroup, 'PC ESTUDIO / CMD [E]', 2.8, 0.54, ox - 3.6, uy + 2.05, oz - 3.85, 0);

    // Librero en el estudio
    this._box(this.intGroup, 2.4, 2.3, 0.55, darkWood, ox + 2.6, uy + 1.15, oz - 5.4, this.colliders);

    // =========================================================================
    // 5. BALCÓN EXTERIOR ABIERTO AL AIRE LIBRE (z: -6.0 -> -9.8)
    // =========================================================================
    this._box(this.intGroup, 12.2, 0.24, 3.8, deckMat, ox, uy - 0.12, oz - 7.9);
    // Barandales del balcón (Norte, Este, Oeste)
    this._box(this.intGroup, 12.2, 1.02, 0.16, steel, ox, uy + 0.51, oz - 9.75, this.colliders);
    this._box(this.intGroup, 0.16, 1.02, 3.8, steel, ox - 6.0, uy + 0.51, oz - 7.9, this.colliders);
    this._box(this.intGroup, 0.16, 1.02, 3.8, steel, ox + 6.0, uy + 0.51, oz - 7.9, this.colliders);
    // Fondo de horizonte tranquilo tras el balcón
    this._box(this.intGroup, 34, 14, 0.2, skyBackdrop, ox, uy + 3.0, oz - 16.5);

    // Mesita de café redonda + 2 sillas cómodas para salir a tomar aire
    this._cyl(this.intGroup, 0.62, 0.62, 0.08, 12, oak, ox, uy + 0.68, oz - 8.1, this.colliders);
    this._cyl(this.intGroup, 0.08, 0.28, 0.68, 8, steel, ox, uy + 0.34, oz - 8.1);
    this._cyl(this.intGroup, 0.08, 0.07, 0.14, 8, cushionMat, ox - 0.18, uy + 0.78, oz - 8.1);
    this._cyl(this.intGroup, 0.08, 0.07, 0.14, 8, cushionMat, ox + 0.18, uy + 0.78, oz - 8.05);

    for (const sx of [-1.45, 1.45]) {
      const chairX = ox + sx;
      const chairZ = oz - 8.1;
      this._box(this.intGroup, 0.75, 0.12, 0.75, cushionMat, chairX, uy + 0.44, chairZ, this.colliders);
      this._box(this.intGroup, 0.14, 0.62, 0.75, oak, chairX + (sx < 0 ? -0.35 : 0.35), uy + 0.75, chairZ, this.colliders);
      this._box(this.intGroup, 0.75, 0.42, 0.14, steel, chairX, uy + 0.21, chairZ);
    }

    // Macetas con plantas en esquinas del balcón
    for (const px of [-4.8, 4.8]) {
      this._cyl(this.intGroup, 0.38, 0.28, 0.56, 8, brick, ox + px, uy + 0.28, oz - 8.9, this.colliders);
      this._cyl(this.intGroup, 0.12, 0.58, 1.15, 7, plantGreen, ox + px, uy + 1.0, oz - 8.9);
    }
  }

  _buildHUD() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hk-loft-style')) {
      const st = document.createElement('style');
      st.id = 'hk-loft-style';
      st.textContent = `
        #hk-loft-hud {
          position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
          z-index: 332; display: none; align-items: center; gap: 10px;
          padding: 7px 14px; border-radius: 999px;
          border: 2px solid #c8b082; background: rgba(20,18,16,0.9);
          color: #f5efe2; font: 700 .76rem 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 8px 24px rgba(0,0,0,0.52);
        }
        #hk-loft-hud.show { display: inline-flex; }
        #hk-loft-hud b { color: #fef08a; }
        #hk-loft-exit-btn {
          padding: 4px 11px; border-radius: 999px; border: 1.5px solid #c8b082;
          background: rgba(245,158,11,0.22); color: #fff; cursor: pointer; font: 700 .7rem system-ui;
        }
        #hk-loft-prompt {
          position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom) + 92px);
          transform: translateX(-50%); z-index: 334; display: none; align-items: center; gap: 8px;
          padding: 9px 16px; border-radius: 999px; cursor: pointer;
          border: 2px solid #c8b082; background: rgba(20,18,16,0.9); color: #f5efe2;
          font: 700 .8rem 'Segoe UI', system-ui, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,0.55);
        }
        #hk-loft-prompt.show { display: inline-flex; }
        #hk-loft-prompt b { color: #fde047; }
        #hk-pc-modal {
          position: fixed; inset: 0; z-index: 1760; display: none;
          align-items: center; justify-content: center; padding: 14px;
          background: rgba(4, 7, 12, 0.84);
        }
        #hk-pc-modal.open { display: flex; }
        .hkpc-win {
          width: min(740px, 100%); height: min(500px, 88vh);
          display: flex; flex-direction: column; border-radius: 12px; overflow: hidden;
          border: 2px solid #c8b082; background: #0b0e14;
          box-shadow: 0 22px 60px rgba(0,0,0,0.78); font-family: 'Cascadia Mono', Consolas, monospace;
        }
        .hkpc-bar {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 8px 14px; background: #141923; border-bottom: 1px solid rgba(200,176,130,0.3);
          color: #f8fafc; font-size: .78rem; font-weight: 700;
        }
        .hkpc-status { color: #6ce3dc; font-size: .68rem; }
        .hkpc-close {
          padding: 4px 10px; border-radius: 6px; border: 1px solid #c8b082;
          background: rgba(255,255,255,0.08); color: #fff; cursor: pointer; font-weight: 700;
        }
        .hkpc-out {
          flex: 1; padding: 12px 14px; overflow-y: auto; color: #e2e8f0;
          font-size: .8rem; line-height: 1.48; white-space: pre-wrap;
        }
        .hkpc-in-row {
          display: flex; align-items: center; gap: 8px; padding: 8px 14px;
          background: #07090d; border-top: 1px solid rgba(255,255,255,0.12);
        }
        .hkpc-prompt { color: #facc15; font-weight: 700; font-size: .82rem; }
        .hkpc-input {
          flex: 1; background: transparent; border: none; outline: none; color: #ffffff;
          font: 600 .84rem Consolas, monospace;
        }
      `;
      document.head.appendChild(st);
    }

    this.hudEl = document.createElement('div');
    this.hudEl.id = 'hk-loft-hud';
    this.hudEl.innerHTML = `<span>🏡 <b id="hk-loft-zone">Mi Loft · Sala</b></span><button type="button" id="hk-loft-exit-btn">Salir al Mundo [E]</button>`;
    document.body.appendChild(this.hudEl);
    this.zoneEl = this.hudEl.querySelector('#hk-loft-zone');
    this.hudEl.querySelector('#hk-loft-exit-btn').addEventListener('click', () => this.exit(this._playerRef));

    this.promptEl = document.createElement('button');
    this.promptEl.type = 'button';
    this.promptEl.id = 'hk-loft-prompt';
    this.promptEl.addEventListener('click', () => {
      if (this._pendingAction) this._pendingAction();
    });
    document.body.appendChild(this.promptEl);

    this.pcModalEl = document.createElement('div');
    this.pcModalEl.id = 'hk-pc-modal';
    this.pcModalEl.innerHTML = `
      <div class="hkpc-win">
        <div class="hkpc-bar">
          <span>💻 TERMINAL DEL ESTUDIO — HIKLAND OS / CMD</span>
          <span class="hkpc-status" id="hkpc-mode">Modo Terminal Web</span>
          <button type="button" class="hkpc-close" id="hkpc-close">✕ Cerrar (Esc)</button>
        </div>
        <div class="hkpc-out" id="hkpc-out"></div>
        <div class="hkpc-in-row">
          <span class="hkpc-prompt">C:\\HIKLAND&gt;</span>
          <input type="text" class="hkpc-input" id="hkpc-input" placeholder="Escribe 'help' o un comando..." autocomplete="off" />
        </div>
      </div>
    `;
    document.body.appendChild(this.pcModalEl);

    this.pcOutEl = this.pcModalEl.querySelector('#hkpc-out');
    this.pcInputEl = this.pcModalEl.querySelector('#hkpc-input');
    this.pcModeEl = this.pcModalEl.querySelector('#hkpc-mode');
    this.pcModalEl.querySelector('#hkpc-close').addEventListener('click', () => this.closePC());
    this.pcModalEl.addEventListener('click', (e) => { if (e.target === this.pcModalEl) this.closePC(); });
    this.pcInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = this.pcInputEl.value.trim();
        this.pcInputEl.value = '';
        if (cmd) this._runTerminalCommand(cmd);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closePC();
      }
    });
  }

  _appendTerm(text) {
    if (!this.pcOutEl) return;
    // Capa preventiva: salida estrictamente por textContent (cero XSS) + tope de memoria DOM
    const next = this.pcOutEl.textContent + String(text) + '\n';
    this.pcOutEl.textContent = next.length > 12000 ? next.slice(-12000) : next;
    this.pcOutEl.scrollTop = this.pcOutEl.scrollHeight;
  }

  _sanitizeClientInput(raw) {
    if (typeof raw !== 'string') return { ok: false, reason: 'Entrada inválida' };
    const clean = raw.trim();
    if (!clean || clean.length > 160) return { ok: false, reason: 'Longitud inválida (máx. 160 caracteres)' };
    if (/[;&|`$><!\r\n\0'"()[\]{}]/.test(clean) || /(__proto__|constructor|prototype|<script|javascript:|onerror=)/i.test(clean)) {
      return { ok: false, reason: 'Entrada bloqueada por capa preventiva (inyección / XSS / metacaracteres)' };
    }
    return { ok: true, clean };
  }

  async _runTerminalCommand(raw) {
    const check = this._sanitizeClientInput(raw);
    const parts = raw.trim().split(/\s+/);
    const cmd = (parts[0] || '').toLowerCase();

    // Capa preventiva: enmascara el token antes de imprimirlo en pantalla
    const displayLine = cmd === 'puente' && parts[1] ? 'puente ********' : raw.trim();
    this._appendTerm(`C:\\HIKLAND> ${displayLine}`);

    if (!check.ok) {
      this._appendTerm(`[SEGURIDAD PREVENTIVA] ${check.reason}\n`);
      return;
    }

    // Capa correctiva: rate limit en cliente (máx 10 comandos / 5s)
    const now = Date.now();
    this._cmdTimes = (this._cmdTimes || []).filter((ts) => now - ts < 5000);
    if (this._cmdTimes.length >= 10) {
      this._appendTerm('[SEGURIDAD CORRECTIVA] Demasiados comandos en poco tiempo. Espera unos segundos.\n');
      return;
    }
    this._cmdTimes.push(now);

    if (cmd === 'cls' || cmd === 'clear') {
      this.pcOutEl.textContent = '';
      return;
    }
    if (cmd === 'exit' || cmd === 'salir') {
      this.closePC();
      return;
    }
    if (cmd === 'help' || cmd === '?') {
      this._appendTerm(
`Comandos disponibles en la PC del Estudio:
  help                 Muestra esta ayuda
  status               Estado del mundo y ubicación
  tp <zona>            Viajar rápido: muelle | zoo | ensenarua | golems | principado
  vestidor             Abre el Vestidor 3D de personaje
  puente <token>       Conecta al puente local endurecido (127.0.0.1:8765)
  desconectar          Cierra y limpia el token de sesión en memoria
  cls / exit           Limpiar pantalla o cerrar PC\n`
      );
      return;
    }
    if (cmd === 'puente') {
      const tok = parts[1] || '';
      if (!tok || !/^[a-f0-9]{12,64}$/i.test(tok)) {
        this._appendTerm('Inicia en local: node tools/hikland_cmd_bridge.mjs\ny luego escribe: puente <TOKEN_HEX>\n');
        return;
      }
      this.bridgeToken = tok;
      try {
        const res = await fetch('http://127.0.0.1:8765/ping', {
          headers: { 'x-hk-token': tok },
          credentials: 'omit',
          cache: 'no-store'
        });
        if (res.ok) {
          this.bridgeConnected = true;
          this.pcModeEl.textContent = 'CMD Local Endurecido (127.0.0.1)';
          this._appendTerm('Puente CMD local conectado con lista blanca segura.\n');
        } else {
          this.bridgeToken = '';
          this._appendTerm(`[SEGURIDAD] Puente rechazó la conexión (HTTP ${res.status}).\n`);
        }
      } catch {
        this.bridgeToken = '';
        this._appendTerm('No se detectó puente activo en 127.0.0.1:8765.\n');
      }
      return;
    }
    if (cmd === 'desconectar') {
      this.bridgeConnected = false;
      this.bridgeToken = '';
      this.pcModeEl.textContent = 'Modo Terminal Web';
      this._appendTerm('Desconectado y token borrado de memoria.\n');
      return;
    }

    if (this.bridgeConnected) {
      try {
        const res = await fetch('http://127.0.0.1:8765/exec', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-hk-token': this.bridgeToken },
          credentials: 'omit',
          cache: 'no-store',
          body: JSON.stringify({ command: check.clean })
        });
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          const data = await res.json().catch(() => ({}));
          if (res.status === 401 || res.status === 429) {
            // Capa correctiva: auto-desconexión y borrado de token ante anomalía de sesión
            this.bridgeConnected = false;
            this.bridgeToken = '';
            this.pcModeEl.textContent = 'Modo Terminal Web';
          }
          this._appendTerm(`[SEGURIDAD HTTP ${res.status}] ${data.error || 'Bloqueado'}\n`);
          return;
        }
        const data = await res.json();
        if (data.stdout) this._appendTerm(data.stdout);
        if (data.stderr) this._appendTerm(data.stderr);
        if (data.error) this._appendTerm('Error: ' + data.error);
        return;
      } catch {
        this.bridgeConnected = false;
        this.bridgeToken = '';
        this.pcModeEl.textContent = 'Modo Terminal Web';
        this._appendTerm('Se perdió la conexión con el puente CMD local.\n');
      }
    }

    if (cmd === 'whoami') {
      this._appendTerm('hikland\\viajero_del_loft\n');
      return;
    }
    if (cmd === 'ver') {
      this._appendTerm('Hikland OS v1.0 [Terminal Segura del Estudio]\n');
      return;
    }
    if (this.onCommandAction) {
      const reply = this.onCommandAction(cmd, parts.slice(1));
      if (reply) { this._appendTerm(reply + '\n'); return; }
    }
    this._appendTerm(`'${check.clean}' no se reconoce como comando interno o puente local. Escribe 'help'.\n`);
  }

  openPC() {
    if (!this.pcModalEl) return;
    this.pcOpen = true;
    this.pcModalEl.classList.add('open');
    if (!this.pcOutEl.textContent) {
      this._appendTerm('Microsoft Windows / Hikland OS [Terminal del Estudio]');
      this._appendTerm('Escribe "help" para ver comandos del mundo o "puente" para enlazar tu CMD local.\n');
    }
    setTimeout(() => this.pcInputEl && this.pcInputEl.focus(), 40);
  }

  closePC() {
    this.pcOpen = false;
    this.bridgeConnected = false;
    this.bridgeToken = '';
    if (this.pcModeEl) this.pcModeEl.textContent = 'Modo Terminal Web';
    if (this.pcModalEl) this.pcModalEl.classList.remove('open');
  }

  enter(player) {
    if (!player) return;
    this._playerRef = player;
    this.active = true;
    this.intGroup.visible = true;
    player.x = LOFT_INTERIOR_ORIGIN.x - 1.2;
    player.y = this.floorY;
    player.z = LOFT_INTERIOR_ORIGIN.z + 2.4;
    player.vy = 0;
    player.yaw = Math.PI;
    player.onGround = true;
    if (this.hudEl) this.hudEl.classList.add('show');
    if (this.onToast) {
      this.onToast('Bienvenido a tu Loft', 'Sala, cocina abajo; sube la escalera hacia tu oficina-estudio con PC y balcón.');
    }
  }

  exit(player) {
    const p = player || this._playerRef;
    this.closePC();
    this.active = false;
    this.intGroup.visible = false;
    if (this.hudEl) this.hudEl.classList.remove('show');
    if (this.promptEl) this.promptEl.classList.remove('show');
    if (p && this.returnPos) {
      p.x = this.returnPos.x;
      p.y = this.returnPos.y;
      p.z = this.returnPos.z;
      p.vy = 0;
      p.yaw = 0;
      p.onGround = true;
    }
  }

  isNearExteriorDoor(px, pz) {
    return Math.hypot(px - LOFT_EXTERIOR_POS.x, pz - (LOFT_EXTERIOR_POS.z + 3.8)) < 3.6;
  }

  isNearInteriorExit(player) {
    if (!this.active || !player) return false;
    return player.y < this.floorY + 1.5 && Math.hypot(player.x - this.exitPos.x, player.z - this.exitPos.z) < 2.8;
  }

  isNearPC(player) {
    if (!this.active || !player) return false;
    return player.y >= this.upperY - 0.8 && Math.hypot(player.x - this.pcPos.x, player.z - this.pcPos.z) < 2.6;
  }

  getFloorAt(x, z, currentY) {
    const ox = LOFT_INTERIOR_ORIGIN.x;
    const oz = LOFT_INTERIOR_ORIGIN.z;
    // Escalera (x: ox+4.6..ox+6.8, z: oz-1.4..oz+3.7)
    if (x >= ox + 4.6 && x <= ox + 6.8 && z >= oz - 1.4 && z <= oz + 3.7) {
      const f = Math.max(0, Math.min(1, (oz + 3.4 - z) / 4.8));
      return this.floorY + f * (this.upperY - this.floorY);
    }
    // Mezzanine Norte + balcón exterior + descanso escalera
    if (currentY >= this.upperY - 0.85) {
      if (z <= oz - 0.5 || (x >= ox + 4.4 && z <= oz + 4.2)) return this.upperY;
    }
    return this.floorY;
  }

  clampPlayerPosition(player) {
    if (!this.active || !player) return;
    player.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, player.x));
    player.z = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, player.z));

    const r = 0.40;
    for (const c of this.colliders) {
      if (player.y + 1.6 < c.minY || player.y + 0.35 > c.maxY) continue;
      const cx = Math.max(c.minX, Math.min(c.maxX, player.x));
      const cz = Math.max(c.minZ, Math.min(c.maxZ, player.z));
      const dx = player.x - cx;
      const dz = player.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 0.0001) {
          player.x = cx + (dx / d) * r;
          player.z = cz + (dz / d) * r;
        } else {
          player.z = c.maxZ + r;
        }
      }
    }

    const gY = this.getFloorAt(player.x, player.z, player.y);
    if (player.y <= gY + 0.14 && player.vy <= 0) {
      player.y = gY;
      player.vy = 0;
      player.onGround = true;
    }
  }

  update(player) {
    if (!player || !this.promptEl) return;
    if (!this.active) {
      if (this.isNearExteriorDoor(player.x, player.z)) {
        this._pendingAction = () => this.enter(player);
        this.promptEl.innerHTML = '🏡 <b>[E]</b> · Entrar a mi Loft';
        this.promptEl.classList.add('show');
      } else {
        this.promptEl.classList.remove('show');
      }
      return;
    }

    // Detección de estancia dentro del Loft
    const ox = LOFT_INTERIOR_ORIGIN.x;
    const oz = LOFT_INTERIOR_ORIGIN.z;
    let zone = 'Planta Baja · Sala';
    if (player.y >= this.upperY - 0.6) {
      zone = player.z < oz - 6.0 ? 'Balcón al Aire Libre' : 'Planta Alta · Oficina / Estudio';
    } else if (player.x > ox + 0.5) {
      zone = 'Planta Baja · Cocina';
    }
    if (zone !== this.currentZone && this.zoneEl) {
      this.currentZone = zone;
      this.zoneEl.textContent = 'Mi Loft · ' + zone;
    }

    if (this.isNearPC(player) && !this.pcOpen) {
      this._pendingAction = () => this.openPC();
      this.promptEl.innerHTML = '💻 <b>[E]</b> · Usar Computadora / CMD';
      this.promptEl.classList.add('show');
    } else if (this.isNearInteriorExit(player)) {
      this._pendingAction = () => this.exit(player);
      this.promptEl.innerHTML = '🚪 <b>[E]</b> · Salir al mundo de Hikland';
      this.promptEl.classList.add('show');
    } else {
      this.promptEl.classList.remove('show');
    }
  }

  dispose() {
    this.closePC();
    this.scene.remove(this.extGroup);
    this.scene.remove(this.intGroup);
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.textures) t.dispose();
    if (this.world && this.world.staticPlatforms) {
      this.world.staticPlatforms = this.world.staticPlatforms.filter((p) => p.chunkKey !== 'player_loft');
    }
    if (this.world && this.world.staticColliders) {
      for (const c of this.extColliders) {
        const idx = this.world.staticColliders.indexOf(c);
        if (idx >= 0) this.world.staticColliders.splice(idx, 1);
      }
    }
    if (this.hudEl && this.hudEl.parentNode) this.hudEl.parentNode.removeChild(this.hudEl);
    if (this.promptEl && this.promptEl.parentNode) this.promptEl.parentNode.removeChild(this.promptEl);
    if (this.pcModalEl && this.pcModalEl.parentNode) this.pcModalEl.parentNode.removeChild(this.pcModalEl);
  }
}
