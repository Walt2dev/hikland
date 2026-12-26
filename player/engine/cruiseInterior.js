// cruiseInterior.js - Interior 3D completo y caminable del Crucero Carnival Paradise (Clase Fantasy).
// Incluye: Gran Atrio estilo Joe Farcus con cúpula y elevador panorámico, Recepción,
// Comedor Principal, Casino, Teatro/Show Lounge, Bar, Escaleras reales a Cubierta Superior
// y Pasillo de Camarotes con 4 Cabinas reales entrables (Interior, Oceanview, Balcón, Gran Suite).

import * as THREE from 'three';

export const CRUISE_INTERIOR_ORIGIN = { x: 0, y: 520, z: 0 };

function makeSign(title, bg = '#132b57', fg = '#ffd166') {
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CruiseInteriorSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.onExit = typeof options.onExit === 'function' ? options.onExit : null;
    this.onToast = typeof options.onToast === 'function' ? options.onToast : null;

    this.active = false;
    this.group = new THREE.Group();
    this.group.name = 'carnival_paradise_interior';
    this.group.visible = false;
    this.scene.add(this.group);

    this.returnPos = { x: 808, y: 8.95, z: -20, yaw: 0 };
    this.floorY = CRUISE_INTERIOR_ORIGIN.y; // Cubierta 1: Atrio, Comedor, Casino, Teatro, Bar
    this.upperY = this.floorY + 4.2;       // Cubierta 2: Pasillo de Camarotes y Balcón Superior
    this.bounds = {
      minX: CRUISE_INTERIOR_ORIGIN.x - 22.5,
      maxX: CRUISE_INTERIOR_ORIGIN.x + 22.5,
      minZ: CRUISE_INTERIOR_ORIGIN.z - 26.5,
      maxZ: CRUISE_INTERIOR_ORIGIN.z + 26.5
    };

    this.colliders = []; // cajas sólidas para muebles y paredes externas/divisorias
    this.textures = [];
    this.mats = [];
    this.geos = [];
    this.elevCar = null;
    this.exitMesh = null;
    this.currentZoneName = '';
    this.time = 0;

    this._buildInterior();
    this._buildHUD();
  }

  _m(color, o = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: o.roughness != null ? o.roughness : 0.72,
      metalness: o.metalness != null ? o.metalness : 0.08,
      emissive: o.emissive || 0x000000,
      emissiveIntensity: o.emissiveIntensity || 0,
      transparent: !!o.transparent,
      opacity: o.opacity != null ? o.opacity : 1,
      side: o.side || THREE.FrontSide
    });
    this.mats.push(mat);
    return mat;
  }

  _box(w, h, d, mat, x, y, z, solid = false, ry = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    this.geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    this.group.add(m);
    if (solid) {
      const hw = Math.abs(Math.cos(ry)) * w * 0.5 + Math.abs(Math.sin(ry)) * d * 0.5;
      const hd = Math.abs(Math.sin(ry)) * w * 0.5 + Math.abs(Math.cos(ry)) * d * 0.5;
      this.colliders.push({
        minX: x - hw, maxX: x + hw,
        minY: y - h * 0.5, maxY: y + h * 0.5,
        minZ: z - hd, maxZ: z + hd
      });
    }
    return m;
  }

  _cyl(rt, rb, h, seg, mat, x, y, z, solid = false) {
    const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    this.geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    this.group.add(m);
    if (solid) {
      const r = Math.max(rt, rb);
      this.colliders.push({
        minX: x - r, maxX: x + r,
        minY: y - h * 0.5, maxY: y + h * 0.5,
        minZ: z - r, maxZ: z + r
      });
    }
    return m;
  }

  _sign(title, w, h, x, y, z, ry = 0, bg = '#132b57', fg = '#ffd166') {
    const tex = makeSign(title, bg, fg);
    if (tex) this.textures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex || null, color: 0xffffff });
    this.mats.push(mat);
    return this._box(w, h, 0.1, mat, x, y, z, false, ry);
  }

  _buildInterior() {
    const ox = CRUISE_INTERIOR_ORIGIN.x;
    const oy = this.floorY;
    const uy = this.upperY;
    const oz = CRUISE_INTERIOR_ORIGIN.z;

    // Paleta náutica & Joe Farcus (atrio luminoso, latón, mármol, terciopelo, madera)
    const marble = this._m(0xf0eadf, { roughness: 0.35, metalness: 0.1 });
    const carpetBlue = this._m(0x1b3764, { roughness: 0.92 });
    const carpetRed = this._m(0x7c1c2c, { roughness: 0.92 });
    const carpetEmerald = this._m(0x195e4c, { roughness: 0.92 });
    const wood = this._m(0x6e4124, { roughness: 0.72 });
    const darkWood = this._m(0x3a2112, { roughness: 0.8 });
    const wallCream = this._m(0xf4efe4, { roughness: 0.85 });
    const wallNavy = this._m(0x162a4c, { roughness: 0.75 });
    const gold = this._m(0xdcb45a, { roughness: 0.3, metalness: 0.65 });
    const brassGlow = this._m(0xffd26a, { emissive: 0xffaa33, emissiveIntensity: 0.55, roughness: 0.3 });
    const tealGlow = this._m(0x3ee4d8, { emissive: 0x1aa89c, emissiveIntensity: 0.6, roughness: 0.25 });
    const magentaGlow = this._m(0xf45ca8, { emissive: 0xc22b7a, emissiveIntensity: 0.55, roughness: 0.3 });
    const whiteCloth = this._m(0xfcfaf2, { roughness: 0.85 });
    const glass = this._m(0x88d4f2, { transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.25 });
    const oceanView = this._m(0x1c79a8, { emissive: 0x15577c, emissiveIntensity: 0.5, roughness: 0.2 });

    // Iluminación interior cálida y teatral
    const amb = new THREE.AmbientLight(0xfff0dc, 0.82);
    const dir = new THREE.DirectionalLight(0xffe7c2, 0.88);
    dir.position.set(ox + 12, oy + 20, oz + 16);
    this.group.add(amb, dir);

    // =========================================================================
    // ESTRUCTURA GENERAL: PISO CUBIERTA 1 (46m x 54m) Y PAREDES PERIMETRALES
    // =========================================================================
    this._box(46, 0.3, 54, marble, ox, oy - 0.15, oz);
    this._box(46, 0.3, 54, wallCream, ox, uy + 4.35, oz); // techo general

    // Paredes perimetrales (altura 8.6m cubriendo ambas cubiertas)
    this._box(0.5, 8.6, 54, wallCream, ox - 23, oy + 4.3, oz);
    this._box(0.5, 8.6, 54, wallCream, ox + 23, oy + 4.3, oz);
    this._box(46, 8.6, 0.5, wallCream, ox, oy + 4.3, oz - 27);
    this._box(46, 8.6, 0.5, wallCream, ox, oy + 4.3, oz + 27);

    // Ojos de buey luminosos vista al mar en las paredes exteriores
    for (let z = -20; z <= 20; z += 10) {
      this._cyl(0.95, 0.95, 0.2, 12, gold, ox - 22.68, uy + 1.8, oz + z);
      this._box(0.18, 1.4, 1.4, oceanView, ox - 22.62, uy + 1.8, oz + z);
      this._cyl(0.95, 0.95, 0.2, 12, gold, ox + 22.68, uy + 1.8, oz + z);
      this._box(0.18, 1.4, 1.4, oceanView, ox + 22.62, uy + 1.8, oz + z);
    }

    // =========================================================================
    // 1. GRAN ATRIO CENTRAL ("JOE FARCUS", DOBLE ALTURA + ELEVADOR PANORÁMICO)
    // =========================================================================
    this._box(18, 0.05, 18, marble, ox, oy + 0.025, oz);
    this._box(12, 0.06, 12, carpetBlue, ox, oy + 0.04, oz);
    // Tira de neón en techo y barandales
    this._box(14, 0.16, 0.16, brassGlow, ox, oy + 3.9, oz - 7);
    this._box(14, 0.16, 0.16, tealGlow, ox, oy + 3.9, oz + 7);
    this._box(10, 0.2, 10, glass, ox, uy + 4.18, oz); // cúpula translúcida

    // Mostrador de Recepción / Purser's Desk (lado Sur-Oeste del atrio)
    this._box(6.4, 1.1, 1.2, wood, ox - 4.5, oy + 0.55, oz + 6.5, true);
    this._box(6.7, 0.12, 1.45, marble, ox - 4.5, oy + 1.14, oz + 6.5);
    this._sign('RECEPCIÓN · CARNIVAL PARADISE', 4.6, 0.9, ox - 4.5, oy + 2.6, oz + 7.2, Math.PI);

    // Columna de Elevador Panorámico de Cristal en el centro-norte del atrio
    this._box(2.8, 8.4, 0.25, gold, ox, oy + 4.2, oz - 6.8, true);
    this._box(2.8, 8.4, 2.6, glass, ox, oy + 4.2, oz - 5.4);
    this.elevCar = new THREE.Group();
    this.elevCar.position.set(ox, oy + 0.1, oz - 5.4);
    const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.0), gold);
    carBody.position.y = 1.3;
    const carGlow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.2, 1.7), brassGlow);
    carGlow.position.y = 1.3;
    this.elevCar.add(carBody, carGlow);
    this.group.add(this.elevCar);

    // Escaleras reales caminables desde Cubierta 1 (Atrio, x=6) hacia Cubierta 2 (Pasarela/Camarotes, uy)
    // Tramo en Z desde oz+4 hacia oz-3
    const stairSteps = 12;
    for (let i = 0; i < stairSteps; i++) {
      const sy = oy + ((i + 1) / stairSteps) * (uy - oy);
      const sz = oz + 4.5 - i * 0.65;
      this._box(2.6, 0.35, 0.72, wood, ox + 6.8, sy - 0.18, sz);
      this._box(2.5, 0.06, 0.66, carpetRed, ox + 6.8, sy + 0.02, sz);
    }
    this._box(0.14, 4.4, 8.2, gold, ox + 5.45, oy + 2.5, oz + 0.9, true);
    this._sign('↑ CUBIERTA 2 · CAMAROTES Y BALCÓN', 4.4, 0.85, ox + 6.8, oy + 3.2, oz + 5.6, Math.PI);

    // Portal de Salida al Malecón / Cubierta Exterior (Sur: oz + 25.5)
    this._box(4.2, 3.4, 0.4, gold, ox, oy + 1.7, oz + 26.4);
    this.exitMesh = this._box(3.4, 2.9, 0.2, tealGlow, ox, oy + 1.5, oz + 26.2);
    this._sign('SALIDA A CUBIERTA [E]', 4.2, 0.8, ox, oy + 3.7, oz + 26.1, Math.PI, '#134e4a', '#a7f3d0');

    // =========================================================================
    // 2. GRAN COMEDOR PRINCIPAL (Ala Oeste: x = -22..-9, z = -22..-2)
    // =========================================================================
    this._box(13, 0.06, 22, carpetRed, ox - 15.5, oy + 0.03, oz - 12);
    this._sign('COMEDOR PRINCIPAL', 4.8, 0.9, ox - 15.5, oy + 3.3, oz - 25.5, 0);
    for (const tx of [-19, -12.5]) {
      for (const tz of [-19, -11, -3]) {
        this._cyl(0.22, 0.35, 0.82, 8, gold, ox + tx, oy + 0.41, oz + tz, true);
        this._cyl(1.45, 1.45, 0.14, 12, whiteCloth, ox + tx, oy + 0.86, oz + tz, true);
        this._cyl(0.14, 0.18, 0.38, 6, brassGlow, ox + tx, oy + 1.1, oz + tz);
        for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
          this._box(0.56, 0.5, 0.56, carpetRed, ox + tx + Math.cos(a) * 1.75, oy + 0.25, oz + tz + Math.sin(a) * 1.75, true);
        }
      }
    }

    // =========================================================================
    // 3. CASINO PARADISE & BAR PROMENADE (Ala Oeste-Sur: x = -22..-9, z = +4..+22)
    // =========================================================================
    this._box(13, 0.06, 18, carpetEmerald, ox - 15.5, oy + 0.03, oz + 13);
    this._sign('CASINO & BAR PARADISE', 5.0, 0.9, ox - 15.5, oy + 3.3, oz + 25.5, Math.PI, '#4a154b', '#f9a8d4');
    // Mesas de juego (Blackjack/Ruleta)
    for (const tz of [8, 15]) {
      this._box(2.8, 0.88, 1.6, darkWood, ox - 16.5, oy + 0.44, oz + tz, true);
      this._box(2.5, 0.08, 1.3, carpetEmerald, ox - 16.5, oy + 0.9, oz + tz);
    }
    // Tragamonedas luminosas
    for (let i = 0; i < 4; i++) {
      this._box(1.1, 1.9, 0.95, darkWood, ox - 21.2, oy + 0.95, oz + 6 + i * 3.4, true);
      this._box(0.12, 0.75, 0.75, magentaGlow, ox - 20.6, oy + 1.35, oz + 6 + i * 3.4);
    }
    // Barra de Bar náutico con taburetes
    this._box(1.4, 1.08, 7.6, wood, ox - 11.2, oy + 0.54, oz + 15, true);
    this._box(1.6, 0.12, 7.8, marble, ox - 11.2, oy + 1.1, oz + 15);
    for (let i = 0; i < 4; i++) {
      this._cyl(0.32, 0.32, 0.72, 8, gold, ox - 9.7, oy + 0.36, oz + 12.2 + i * 1.85, true);
    }

    // =========================================================================
    // 4. TEATRO / SHOW LOUNGE (Ala Este: x = +10..+22, z = -22..+20)
    // =========================================================================
    this._box(13, 0.06, 40, carpetRed, ox + 16, oy + 0.03, oz - 1);
    this._sign('TEATRO SHOW LOUNGE', 5.0, 0.9, ox + 16, oy + 3.4, oz - 25.5, 0, '#7c1c2c', '#ffd166');
    // Escenario elevado al fondo Norte del teatro
    this._box(11.5, 0.72, 8.2, darkWood, ox + 16, oy + 0.36, oz - 20, true);
    this._box(11.8, 0.12, 8.5, brassGlow, ox + 16, oy + 0.74, oz - 20);
    // Cortinas rojas de teatro
    this._box(1.6, 3.8, 1.2, carpetRed, ox + 10.6, oy + 2.2, oz - 16.5, true);
    this._box(1.6, 3.8, 1.2, carpetRed, ox + 21.4, oy + 2.2, oz - 16.5, true);
    // Piano de cola en escenario
    this._box(2.2, 0.95, 1.8, this._m(0x141418, { roughness: 0.2 }), ox + 16, oy + 1.2, oz - 20);
    // Filas de butacas de terciopelo
    for (let r = 0; r < 4; r++) {
      this._box(9.2, 0.9, 1.1, carpetRed, ox + 16, oy + 0.45, oz - 10 + r * 4.2, true);
    }

    // =========================================================================
    // 5. CUBIERTA 2 SUPERIOR: GALERÍA DEL ATRIO + PASILLO DE 4 CABINAS REALES
    // =========================================================================
    // Piso Cubierta 2 rodeando el hueco central del atrio (deja hueco central x=-4.5..4.5, z=-6.5..6.5)
    this._box(46, 0.32, 19.5, carpetBlue, ox, uy - 0.16, oz - 16.8); // Pasillo Norte
    this._box(46, 0.32, 19.5, carpetBlue, ox, uy - 0.16, oz + 16.8); // Pasillo Sur
    this._box(18, 0.32, 16, carpetBlue, ox - 14, uy - 0.16, oz);      // Galería Oeste
    this._box(18, 0.32, 16, carpetBlue, ox + 14, uy - 0.16, oz);      // Galería Este

    // Barandales dorados del balcón mirando hacia el Gran Atrio (evita caer por el hueco)
    this._box(10.5, 1.05, 0.22, gold, ox, uy + 0.52, oz - 6.9, true);
    this._box(10.5, 1.05, 0.22, gold, ox, uy + 0.52, oz + 6.9, true);
    this._box(0.22, 1.05, 14.0, gold, ox - 5.1, uy + 0.52, oz, true);

    // Helper para construir una cabina real con paredes abiertas en la puerta para entrar libremente
    const buildCabin = (label, cx, cz, doorSide, accentMat, tier) => {
      const cw = 9.2;
      const cd = 8.4;
      const wallH = 3.8;
      // Piso alfombrado de cabina
      this._box(cw, 0.06, cd, accentMat, cx, uy + 0.03, cz);
      // Paredes laterales sólidas
      this._box(0.28, wallH, cd, wallCream, cx - cw * 0.5, uy + wallH * 0.5, cz, true);
      this._box(0.28, wallH, cd, wallCream, cx + cw * 0.5, uy + wallH * 0.5, cz, true);
      // Pared trasera
      const backZ = doorSide === 'south' ? cz - cd * 0.5 : cz + cd * 0.5;
      this._box(cw, wallH, 0.28, wallCream, cx, uy + wallH * 0.5, backZ, true);
      // Pared frontal con PUERTA ABIERTA ANCHA (2.4m libres en el centro)
      const frontZ = doorSide === 'south' ? cz + cd * 0.5 : cz - cd * 0.5;
      this._box(3.2, wallH, 0.28, wallCream, cx - 3.0, uy + wallH * 0.5, frontZ, true);
      this._box(3.2, wallH, 0.28, wallCream, cx + 3.0, uy + wallH * 0.5, frontZ, true);
      this._box(2.8, 1.1, 0.28, wood, cx, uy + 3.25, frontZ);
      this._sign(label, 3.6, 0.68, cx, uy + 3.15, frontZ + (doorSide === 'south' ? 0.22 : -0.22), doorSide === 'south' ? Math.PI : 0);

      // Cama matrimonial/king mirando al centro
      const bedZ = doorSide === 'south' ? cz - 1.6 : cz + 1.6;
      this._box(2.4, 0.48, 2.8, wood, cx, uy + 0.24, bedZ, true);
      this._box(2.25, 0.34, 2.6, whiteCloth, cx, uy + 0.56, bedZ);
      this._box(2.25, 0.16, 1.4, accentMat, cx, uy + 0.68, bedZ + (doorSide === 'south' ? 0.55 : -0.55));
      this._box(0.85, 0.18, 0.5, whiteCloth, cx - 0.58, uy + 0.8, bedZ + (doorSide === 'south' ? -0.9 : 0.9));
      this._box(0.85, 0.18, 0.5, whiteCloth, cx + 0.58, uy + 0.8, bedZ + (doorSide === 'south' ? -0.9 : 0.9));
      // Mesitas de noche + lámparas cálidas
      for (const sx of [-1.75, 1.75]) {
        this._box(0.75, 0.62, 0.75, wood, cx + sx, uy + 0.31, bedZ, true);
        this._cyl(0.18, 0.26, 0.42, 8, brassGlow, cx + sx, uy + 0.84, bedZ);
      }
      // Escritorio/tocador con espejo + TV
      this._box(2.6, 0.85, 0.75, wood, cx + 2.7, uy + 0.42, cz, true);
      this._box(1.4, 0.9, 0.1, this._m(0x11151d), cx + 2.7, uy + 1.45, cz);
      // Baño / tocador compacto en esquina opuesta
      this._box(2.2, 0.88, 1.1, whiteCloth, cx - 3.1, uy + 0.44, cz, true);
      this._cyl(0.32, 0.25, 0.2, 8, marble, cx - 3.1, uy + 0.95, cz);

      if (tier === 'oceanview' || tier === 'balcony' || tier === 'suite') {
        this._cyl(0.8, 0.8, 0.25, 12, gold, cx, uy + 2.1, backZ + (doorSide === 'south' ? 0.18 : -0.18));
        this._box(1.1, 1.1, 0.18, oceanView, cx, uy + 2.1, backZ + (doorSide === 'south' ? 0.2 : -0.2));
      }
      if (tier === 'balcony' || tier === 'suite') {
        // Sillón sala de estar + mesita de centro
        this._box(2.2, 0.72, 1.0, wallNavy, cx - 2.4, uy + 0.36, doorSide === 'south' ? cz + 2.0 : cz - 2.0, true);
        this._cyl(0.55, 0.55, 0.48, 8, glass, cx - 2.4, uy + 0.24, doorSide === 'south' ? cz + 0.7 : cz - 0.7, true);
      }
    };

    // 4 Cabinas Reales en Cubierta 2 (Pasillo Norte & Pasillo Sur)
    buildCabin('CABINA 201 · INTERIOR', ox - 13, oz - 19.5, 'south', carpetBlue, 'interior');
    buildCabin('CABINA 202 · OCEANVIEW', ox + 13, oz - 19.5, 'south', carpetEmerald, 'oceanview');
    buildCabin('CABINA 203 · SUITE BALCÓN', ox - 13, oz + 19.5, 'north', carpetRed, 'balcony');
    buildCabin('CABINA 204 · GRAN SUITE CAPITÁN', ox + 13, oz + 19.5, 'north', gold, 'suite');
  }

  _buildHUD() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hk-cruise-int-style')) {
      const st = document.createElement('style');
      st.id = 'hk-cruise-int-style';
      st.textContent = `
        #hk-cruise-hud {
          position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
          z-index: 330; display: none; align-items: center; gap: 12px;
          padding: 8px 16px; border-radius: 999px;
          border: 2px solid #c8b082; background: rgba(20, 18, 16, 0.88);
          color: #f5efe2; font: 700 .78rem 'Segoe UI', system-ui, sans-serif;
          box-shadow: inset 0 0 0 2px rgba(200,176,130,0.2), 0 8px 24px rgba(0,0,0,0.52);
        }
        #hk-cruise-hud.show { display: inline-flex; }
        #hk-cruise-hud b { color: #f5dfb0; }
        #hk-cruise-exit-btn {
          padding: 5px 12px; border-radius: 999px; border: 1.5px solid #c8b082;
          background: rgba(200,176,130,0.2); color: #fff4d6; cursor: pointer;
          font: 700 .72rem system-ui, sans-serif;
        }
        #hk-cruise-exit-btn:hover { background: rgba(200,176,130,0.36); }
      `;
      document.head.appendChild(st);
    }
    if (!this.hudEl) {
      this.hudEl = document.createElement('div');
      this.hudEl.id = 'hk-cruise-hud';
      this.hudEl.innerHTML = `<span>🚢 <b id="hk-cruise-zone">Carnival Paradise · Gran Atrio</b></span><button type="button" id="hk-cruise-exit-btn">[E] Salir a cubierta</button>`;
      document.body.appendChild(this.hudEl);
      this.zoneLabelEl = this.hudEl.querySelector('#hk-cruise-zone');
      this.hudEl.querySelector('#hk-cruise-exit-btn').addEventListener('click', () => this.exit(this._playerRef));
    }
    if (!this.doorPromptEl) {
      this.doorPromptEl = document.createElement('button');
      this.doorPromptEl.type = 'button';
      this.doorPromptEl.id = 'hk-cruise-door-prompt';
      this.doorPromptEl.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translateX(-50%);z-index:325;display:none;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;cursor:pointer;border:2px solid #c8b082;background:rgba(20,18,16,0.9);color:#f5efe2;font:700 .8rem "Segoe UI",system-ui,sans-serif;box-shadow:inset 0 0 0 2px rgba(200,176,130,0.22),0 8px 24px rgba(0,0,0,0.52);';
      this.doorPromptEl.innerHTML = '🚢 <b>[E]</b> · Entrar al Crucero Carnival Paradise';
      this.doorPromptEl.addEventListener('click', () => {
        if (this._pendingEnterCb) this._pendingEnterCb();
      });
      document.body.appendChild(this.doorPromptEl);
    }
  }

  setDoorPrompt(visible, onClick) {
    this._pendingEnterCb = onClick || null;
    if (this.doorPromptEl) this.doorPromptEl.style.display = visible ? 'inline-flex' : 'none';
  }

  enter(player, returnPos) {
    if (!player) return;
    this._playerRef = player;
    if (returnPos) this.returnPos = { ...returnPos };
    this.active = true;
    this.group.visible = true;
    if (this.doorPromptEl) this.doorPromptEl.style.display = 'none';
    player.x = CRUISE_INTERIOR_ORIGIN.x;
    player.y = this.floorY;
    player.z = CRUISE_INTERIOR_ORIGIN.z + 18.0;
    player.vy = 0;
    player.yaw = 0;
    player.onGround = true;
    if (this.hudEl) this.hudEl.classList.add('show');
    if (this.onToast) {
      this.onToast('Bienvenido a bordo · Carnival Paradise', 'Explora el Gran Atrio, Comedor, Casino, Teatro y sube por las escaleras a las 4 Cabinas.');
    }
  }

  exit(player) {
    const p = player || this._playerRef;
    this.active = false;
    this.group.visible = false;
    if (this.hudEl) this.hudEl.classList.remove('show');
    if (p && this.returnPos) {
      p.x = this.returnPos.x;
      p.y = this.returnPos.y;
      p.z = this.returnPos.z;
      p.vy = 0;
      p.yaw = this.returnPos.yaw || 0;
      p.onGround = true;
    }
    if (this.onExit) this.onExit();
  }

  getFloorAt(x, z, currentY) {
    const ox = CRUISE_INTERIOR_ORIGIN.x;
    const oz = CRUISE_INTERIOR_ORIGIN.z;
    // Hueco central del atrio (x: ox-5..ox+5, z: oz-6.8..oz+6.8) -> Cubierta 1 debajo
    const inAtriumHole = Math.abs(x - ox) < 5.0 && Math.abs(z - oz) < 6.8;
    // Escalera real (x: ox+5.3..ox+8.3, z: oz-3.3..oz+4.9)
    if (x >= ox + 5.3 && x <= ox + 8.3 && z >= oz - 3.3 && z <= oz + 4.9) {
      const f = Math.max(0, Math.min(1, (oz + 4.5 - z) / 7.8));
      return this.floorY + f * (this.upperY - this.floorY);
    }
    if (!inAtriumHole && currentY >= this.upperY - 0.85) {
      return this.upperY;
    }
    return this.floorY;
  }

  clampPlayerPosition(player) {
    if (!this.active || !player) return;
    player.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, player.x));
    player.z = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, player.z));

    const r = 0.42;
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
    if (player.y <= gY + 0.12 && player.vy <= 0) {
      player.y = gY;
      player.vy = 0;
      player.onGround = true;
    }
  }

  isNearExit(player) {
    if (!this.active || !player) return false;
    return player.y < this.floorY + 1.5 && Math.hypot(player.x - CRUISE_INTERIOR_ORIGIN.x, player.z - (CRUISE_INTERIOR_ORIGIN.z + 24.5)) < 4.5;
  }

  _detectZone(x, y, z) {
    const ox = CRUISE_INTERIOR_ORIGIN.x;
    const oz = CRUISE_INTERIOR_ORIGIN.z;
    if (y >= this.upperY - 0.6) {
      if (z < oz - 14.5) return x < ox ? 'Cubierta 2 · Cabina 201 (Interior)' : 'Cubierta 2 · Cabina 202 (Oceanview)';
      if (z > oz + 14.5) return x < ox ? 'Cubierta 2 · Cabina 203 (Suite Balcón)' : 'Cubierta 2 · Cabina 204 (Gran Suite Capitán)';
      return 'Cubierta 2 · Balcón del Gran Atrio';
    }
    if (x > ox + 9) return 'Cubierta 1 · Teatro Show Lounge';
    if (x < ox - 8 && z < oz) return 'Cubierta 1 · Gran Comedor Principal';
    if (x < ox - 8 && z >= oz) return 'Cubierta 1 · Casino & Bar Paradise';
    return 'Cubierta 1 · Gran Atrio & Recepción';
  }

  update(dt, player) {
    if (!this.active) return;
    this.time += dt;
    if (this.elevCar) {
      const h = (Math.sin(this.time * 0.45) * 0.5 + 0.5) * (this.upperY - this.floorY);
      this.elevCar.position.y = this.floorY + 0.1 + h;
    }
    if (player && this.zoneLabelEl) {
      const zName = this._detectZone(player.x, player.y, player.z);
      if (zName !== this.currentZoneName) {
        this.currentZoneName = zName;
        this.zoneLabelEl.textContent = zName;
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.textures) t.dispose();
    if (this.hudEl && this.hudEl.parentNode) this.hudEl.parentNode.removeChild(this.hudEl);
    if (this.doorPromptEl && this.doorPromptEl.parentNode) this.doorPromptEl.parentNode.removeChild(this.doorPromptEl);
  }
}
