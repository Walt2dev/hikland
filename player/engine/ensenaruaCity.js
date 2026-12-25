// ensenaruaCity.js - Retrato arquitectónico low-poly de Ensenarua, Baja California.
// Ubicado junto al muelle y Playa Hermosa existentes (x: 730..1120, z: 108..265).
// Geometrías/materiales compartidos, 0 PNGs, 0 PointLights, animaciones ligeras (bandera + La Bufadora).

import * as THREE from 'three';

function makePlaqueTexture(title, sub = '') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#1f2d3d';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#e8c47a';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, sub ? 48 : 66);
  if (sub) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(sub, 256, 88);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlagTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#006847';
  ctx.fillRect(0, 0, 86, 144);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(86, 0, 84, 144);
  ctx.fillStyle = '#ce1126';
  ctx.fillRect(170, 0, 86, 144);
  // Escudo estilizado central
  ctx.fillStyle = '#8b5e34';
  ctx.beginPath();
  ctx.arc(128, 72, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.beginPath();
  ctx.arc(128, 80, 10, 0, Math.PI);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class EnsenaruaCitySystem {
  constructor({ scene, terrain } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.group.name = 'ensenarua_historic_city';
    this.scene.add(this.group);

    this.time = 0;
    this.flagMesh = null;
    this.rivieraJet = null;
    this.miradorBirds = [];
    this.miradorPennant = null;
    this.bufadoraSpray = [];
    this.bufadoraTimer = 0;

    // Paleta compartida cálida costera / colonial californiana
    this.mats = {
      stucco: new THREE.MeshLambertMaterial({ color: 0xf1e5cf }),
      stuccoWarm: new THREE.MeshLambertMaterial({ color: 0xe4c7a4 }),
      terracotta: new THREE.MeshLambertMaterial({ color: 0xb55d42 }),
      stone: new THREE.MeshLambertMaterial({ color: 0x8e887e }),
      stoneDark: new THREE.MeshLambertMaterial({ color: 0x5c5852 }),
      wood: new THREE.MeshLambertMaterial({ color: 0x7c5334 }),
      cedar: new THREE.MeshLambertMaterial({ color: 0x5c3621 }),
      steel: new THREE.MeshLambertMaterial({ color: 0x4b5c6e }),
      sage: new THREE.MeshLambertMaterial({ color: 0x6b9468 }),
      lawn: new THREE.MeshLambertMaterial({ color: 0x5f8f53 }),
      bougainvillea: new THREE.MeshLambertMaterial({ color: 0xd63384 }),
      salonRed: new THREE.MeshLambertMaterial({ color: 0x9b2c2c }),
      sailCream: new THREE.MeshLambertMaterial({ color: 0xfaf4e6, side: THREE.DoubleSide }),
      windowWarm: new THREE.MeshBasicMaterial({ color: 0xffd28a }),
      plaza: new THREE.MeshLambertMaterial({ color: 0xd9d2c4 }),
      water: new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.72 }),
      foam: new THREE.MeshBasicMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.85 }),
      wineBrick: new THREE.MeshLambertMaterial({ color: 0x8a4b3c }),
      containerA: new THREE.MeshLambertMaterial({ color: 0x2b6cb0 }),
      containerB: new THREE.MeshLambertMaterial({ color: 0xc05621 }),
      crane: new THREE.MeshLambertMaterial({ color: 0xd97706 }),
      gold: new THREE.MeshLambertMaterial({ color: 0xc8a464 })
    };

    // Geografía urbana real de Ensenada (Bahía/Puerto al oeste, Centro al interior este,
    // Riviera entre ambos, Parque Revolución y Bodegas Miramar en la cuadrícula interior,
    // Cerro de Chapultepec elevado al este, y Playa Hermosa abierta al Pacífico hacia el sur).
    this.coords = {
      bufadora: { x: 724, z: 72 },
      mercadoNegro: { x: 748, z: 120 },
      ventanaMar: { x: 778, z: 108 },
      asta: { x: 785, z: 142 },
      plazaPatria: { x: 806, z: 152 },
      museo: { x: 812, z: 118 },
      hussongs: { x: 838, z: 136 },
      riviera: { x: 862, z: 176 },
      bodegas: { x: 912, z: 136 },
      parqueRev: { x: 912, z: 184 },
      mirador: { x: 1020, z: 205 }
    };

    this._buildUrbanCorridors();
    this._buildAstaBandera();
    this._buildPlazaTresCabezas();
    this._buildVentanaYMercado();
    this._buildRiviera();
    this._buildHussongs();
    this._buildMuseoYBodegas();
    this._buildParqueRevolucion();
    this._buildMirador();
    this._buildLaBufadora();
  }

  _buildUrbanCorridors() {
    const g = new THREE.Group();
    g.name = 'ensenarua_urban_corridors';
    const asphalt = new THREE.MeshLambertMaterial({ color: 0x4b5563 });
    const addStrip = (x1, z1, x2, z2, width, mat = asphalt) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const my = Math.max(0.2, this._gy(mx, mz)) + 0.14;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, width), mat);
      mesh.position.set(mx, my, mz);
      mesh.rotation.y = -Math.atan2(dz, dx);
      g.add(mesh);
    };
    // 1. Malecón / Blvd. Costero (eje longitudinal separando el puerto de la ciudad)
    addStrip(752, 92, 796, 224, 9.5, this.mats.plaza);
    // 2. Calle Primera — Av. Adolfo López Mateos (paralela al frente marítimo)
    addStrip(796, 98, 846, 212, 8.0, asphalt);
    // 3. Av. Miramar (conecta centro histórico con Patio y Cava Miramar 666)
    addStrip(828, 136, 948, 136, 6.8, asphalt);
    // 4. Eje interior Calle Sexta / Parque Revolución
    addStrip(862, 184, 962, 184, 6.8, asphalt);
    // 5. Prolongación costera al sur hacia Playa Hermosa
    addStrip(796, 224, 910, 260, 8.5, asphalt);

    this._addSign(g, 'BLVD. COSTERO · MALECÓN', 'BAHÍA DE TODOS SANTOS (OESTE)', 774, this._gy(774, 158) + 3.4, 158, 6.4, 1.15);
    this._addSign(g, 'AV. MIRAMAR 666', 'ZONA CENTRO · SANTO TOMÁS', 892, this._gy(892, 132) + 3.2, 132, 5.4, 1.05);
    this._addSign(g, 'CALLE PRIMERA', 'AV. ADOLFO LÓPEZ MATEOS', 822, this._gy(822, 155) + 3.2, 155, 5.6, 1.05);
    this.group.add(g);
  }

  _gy(x, z) {
    return this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
  }

  _addSign(parent, title, sub, x, y, z, w = 6.2, h = 1.4) {
    const tex = makePlaqueTexture(title, sub);
    if (!tex) return;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    parent.add(m);
  }

  _buildAstaBandera() {
    const { x, z } = this.coords.asta;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.2, 8), this.mats.plaza);
    base.position.set(x, y + 0.6, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 34, 8), this.mats.steel);
    pole.position.set(x, y + 17, z);
    const flagTex = makeFlagTexture();
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 8, 6, 1),
      new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide })
    );
    flag.position.set(x + 7.2, y + 29.5, z);
    this.flagMesh = flag;
    g.add(base, pole, flag);
    this._addSign(g, 'ASTA BANDERA MONUMENTAL', 'BOULEVARD COSTERO · ENSENARUA', x, y + 2.8, z + 3.4, 5.8, 1.3);
    this.group.add(g);
  }

  _buildPlazaTresCabezas() {
    const { x, z } = this.coords.plazaPatria;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 16), this.mats.plaza);
    floor.position.set(x, y + 0.17, z);
    g.add(floor);
    // Las Tres Cabezas: Hidalgo, Juárez y Carranza (bustos monumentales low-poly)
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 6.2;
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), this.mats.stone);
      pedestal.position.set(px, y + 1.3, z);
      const bust = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.5, 2.4), this.mats.gold);
      bust.position.set(px, y + 4.1, z);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.45, 2.55), this.mats.stoneDark);
      brow.position.set(px, y + 5.65, z);
      g.add(pedestal, bust, brow);
    }
    this._addSign(g, 'PLAZA CÍVICA DE LA PATRIA', 'LAS TRES CABEZAS', x, y + 2.6, z + 8.6, 6.0, 1.35);
    this.group.add(g);
  }

  _buildVentanaYMercado() {
    // Ventana al Mar + grúa portuaria + contenedores
    const vm = this.coords.ventanaMar;
    const vy = this._gy(vm.x, vm.z);
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(26, 0.4, 10), this.mats.plaza);
    deck.position.set(vm.x, vy + 0.2, vm.z);
    g.add(deck);
    // Grúa portuaria silueta
    const craneLeg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 14, 1.4), this.mats.crane);
    craneLeg.position.set(vm.x - 10, vy + 7, vm.z - 6);
    const craneArm = new THREE.Mesh(new THREE.BoxGeometry(16, 1.0, 1.0), this.mats.crane);
    craneArm.position.set(vm.x - 4, vy + 13.6, vm.z - 6);
    const contA = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.6, 2.5), this.mats.containerA);
    contA.position.set(vm.x - 14, vy + 1.3, vm.z - 3);
    const contB = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.6, 2.5), this.mats.containerB);
    contB.position.set(vm.x - 14, vy + 3.9, vm.z - 3);
    g.add(craneLeg, craneArm, contA, contB);
    this._addSign(g, 'VENTANA AL MAR', 'PASEO PORTUARIO', vm.x + 2, vy + 2.6, vm.z + 5.2, 5.4, 1.25);

    // Mercado Negro de mariscos
    const mn = this.coords.mercadoNegro;
    const my = this._gy(mn.x, mn.z);
    const market = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 9), this.mats.stucco);
    market.position.set(mn.x, my + 2.1, mn.z);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.45, 2.6), this.mats.containerA);
    awning.position.set(mn.x, my + 3.4, mn.z + 5.0);
    g.add(market, awning);
    this._addSign(g, 'MERCADO NEGRO', 'MARISCOS Y PESCA LOCAL', mn.x, my + 5.2, mn.z + 4.7, 5.8, 1.3);
    this.group.add(g);
  }

  _buildRiviera() {
    const { x, z } = this.coords.riviera;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    g.name = 'riviera_ensenarua_1930';

    // === 1. JARDÍN MISIONAL Y SENDEROS AMPLIOS ===
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(58, 0.16, 44), this.mats.lawn);
    lawn.position.set(x, y + 0.08, z + 6);
    g.add(lawn);
    const mainWalk = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.22, 26), this.mats.plaza);
    mainWalk.position.set(x, y + 0.11, z + 16);
    const crossWalk = new THREE.Mesh(new THREE.BoxGeometry(46, 0.21, 5.5), this.mats.plaza);
    crossWalk.position.set(x, y + 0.105, z + 12.5);
    g.add(mainWalk, crossWalk);

    // === 2. PALACIO PRINCIPAL · SALÓN ROJO (Recepción y mural) ===
    const main = new THREE.Mesh(new THREE.BoxGeometry(28, 6.8, 14), this.mats.stucco);
    main.position.set(x, y + 3.4, z);
    // Techo inclinado de teja colonial (pirámide rectangular low-poly)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(21.5, 3.4, 4), this.mats.terracotta);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, 0.56);
    roof.position.set(x, y + 8.4, z);
    // Pórtico / arcada frontal (Salón Rojo con acento interior carmesí)
    const arcadeBack = new THREE.Mesh(new THREE.BoxGeometry(22, 4.4, 0.5), this.mats.salonRed);
    arcadeBack.position.set(x, y + 2.2, z + 7.05);
    const arcadeDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.45, 3.4), this.mats.plaza);
    arcadeDeck.position.set(x, y + 0.22, z + 8.6);
    const arcadeLintel = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.85, 3.2), this.mats.stuccoWarm);
    arcadeLintel.position.set(x, y + 4.65, z + 8.6);
    g.add(main, roof, arcadeBack, arcadeDeck, arcadeLintel);
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.3, 8), this.mats.stucco);
      col.position.set(x + i * 3.4, y + 2.35, z + 9.6);
      g.add(col);
      // Ventanas cálidas superiores sobre la arcada
      if (Math.abs(i) <= 2) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.16), this.mats.windowWarm);
        win.position.set(x + i * 4.2, y + 5.7, z + 7.08);
        g.add(win);
      }
    }

    // === 3. LA TORRE DEL RIVIERA (campanario esbelto señorial) ===
    const tx = x - 11.5, tz = z + 5.2;
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 13.5, 5.6), this.mats.stucco);
    towerBase.position.set(tx, y + 6.75, tz);
    const towerBand = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.55, 6.1), this.mats.stuccoWarm);
    towerBand.position.set(tx, y + 13.6, tz);
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.2, 4.4), this.mats.stuccoWarm);
    belfry.position.set(tx, y + 15.9, tz);
    const bellVoid = new THREE.Mesh(new THREE.BoxGeometry(4.56, 2.2, 2.0), this.mats.stoneDark);
    bellVoid.position.set(tx, y + 15.8, tz);
    const bellVoid2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 4.56), this.mats.stoneDark);
    bellVoid2.position.set(tx, y + 15.8, tz);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 7), this.mats.gold);
    bell.position.set(tx, y + 16.0, tz);
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 3.6, 4), this.mats.terracotta);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.position.set(tx, y + 19.7, tz);
    g.add(towerBase, towerBand, belfry, bellVoid, bellVoid2, bell, towerRoof);

    // === 4. SALÓN CATEDRAL (antes Emperador: nave alta y techo de cedro) ===
    const cx = x - 19.5, cz = z + 1.5;
    const catBody = new THREE.Mesh(new THREE.BoxGeometry(11, 8.6, 15), this.mats.stuccoWarm);
    catBody.position.set(cx, y + 4.3, cz);
    const catRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.8, 4), this.mats.cedar);
    catRoof.rotation.y = Math.PI / 4;
    catRoof.scale.set(0.95, 1.0, 1.25);
    catRoof.position.set(cx, y + 10.4, cz);
    g.add(catBody, catRoof);
    for (let k = -1; k <= 1; k++) {
      const cw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 0.2), this.mats.windowWarm);
      cw.position.set(cx + k * 3.0, y + 4.8, cz + 7.55);
      g.add(cw);
    }
    this._addSign(g, 'SALÓN CATEDRAL', 'TECHO DE CEDRO · PISTA DE MADERA', cx, y + 9.2, cz + 8.0, 5.6, 1.1);

    // === 5. SALÓN CASINO & SALÓN DORADO (ala derecha) ===
    const dx = x + 17.5, dz = z + 1.5;
    const casinoBody = new THREE.Mesh(new THREE.BoxGeometry(10.5, 6.2, 13), this.mats.stuccoWarm);
    casinoBody.position.set(dx, y + 3.1, dz);
    const casinoRoof = new THREE.Mesh(new THREE.ConeGeometry(9.6, 2.8, 4), this.mats.terracotta);
    casinoRoof.rotation.y = Math.PI / 4;
    casinoRoof.scale.set(0.96, 1.0, 1.15);
    casinoRoof.position.set(dx, y + 7.5, dz);
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.4, 13.3), this.mats.gold);
    goldTrim.position.set(dx, y + 6.1, dz);
    g.add(casinoBody, casinoRoof, goldTrim);
    this._addSign(g, 'SALÓN CASINO Y DORADO', 'RETRATOS DE ENSENADA', dx, y + 7.0, dz + 7.0, 5.4, 1.1);

    // === 6. PATIO BUGAMBILIAS Y BAR ANDALUZ (1948 · Cuna de la Margarita) ===
    const bx = x + 16.5, bz = z + 12.2;
    const patioFloor = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.25, 8.5), this.mats.plaza);
    patioFloor.position.set(bx, y + 0.12, bz);
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.1, 1.2), this.mats.cedar);
    barCounter.position.set(bx, y + 0.72, bz - 2.1);
    const pergTop = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.24, 7.6), this.mats.wood);
    pergTop.position.set(bx, y + 3.4, bz);
    g.add(patioFloor, barCounter, pergTop);
    for (const sx of [-4.6, 4.6]) for (const sz of [-3.2, 3.2]) {
      const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 6), this.mats.stucco);
      pp.position.set(bx + sx, y + 1.7, bz + sz);
      g.add(pp);
    }
    const bugGeo = new THREE.DodecahedronGeometry(0.95, 0);
    for (let bi = 0; bi < 7; bi++) {
      const fl = new THREE.Mesh(bugGeo, this.mats.bougainvillea);
      fl.position.set(bx - 4.5 + bi * 1.5, y + 3.7 + (bi % 2) * 0.25, bz + ((bi % 2) ? 2.6 : -2.6));
      fl.scale.set(1.2, 0.72, 1.0);
      g.add(fl);
    }
    this._addSign(g, 'BAR ANDALUZ · 1948', 'PATIO BUGAMBILIAS · MARGARITA', bx, y + 4.8, bz + 3.9, 5.6, 1.15);

    // === 7. FUENTE ORIGINAL DEL RIVIERA (Jardín Misional) ===
    const fx = x, fz = z + 17.5;
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.78, 8), this.mats.plaza);
    fBase.position.set(fx, y + 0.39, fz);
    const fWater = new THREE.Mesh(new THREE.CircleGeometry(2.75, 8), this.mats.water);
    fWater.rotation.x = -Math.PI / 2;
    fWater.position.set(fx, y + 0.80, fz);
    const fPed = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.8, 8), this.mats.stuccoWarm);
    fPed.position.set(fx, y + 1.25, fz);
    const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.55, 0.38, 8), this.mats.plaza);
    fBowl.position.set(fx, y + 2.1, fz);
    const fJet = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 7), this.mats.foam);
    fJet.position.set(fx, y + 2.95, fz);
    this.rivieraJet = fJet;
    g.add(fBase, fWater, fPed, fBowl, fJet);

    // Arbustos de bugambilias flanqueando el camino
    for (const s of [-1, 1]) {
      for (let bi = 0; bi < 3; bi++) {
        const bush = new THREE.Mesh(bugGeo, this.mats.bougainvillea);
        bush.position.set(x + s * (5.6 + bi * 2.2), y + 0.85, z + 14.5 + bi * 2.4);
        bush.scale.setScalar(0.85 + (bi % 2) * 0.25);
        g.add(bush);
      }
    }

    // === 8. LA ROTONDA Y TEATRO AL AIRE LIBRE (Concha acústica + velaría) ===
    const rx = x - 18.0, rz = z + 17.0;
    const rotFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.45, 12), this.mats.plaza);
    rotFloor.position.set(rx, y + 0.22, rz);
    g.add(rotFloor);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.6, 7), this.mats.stucco);
      rc.position.set(rx + Math.cos(a) * 3.8, y + 2.0, rz + Math.sin(a) * 3.8);
      g.add(rc);
    }
    const shell = new THREE.Mesh(new THREE.SphereGeometry(3.8, 10, 6, 0, Math.PI, 0, Math.PI * 0.55), this.mats.sailCream);
    shell.position.set(rx, y + 0.5, rz - 1.0);
    shell.rotation.y = Math.PI;
    const velaria = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.35, 6), this.mats.sailCream);
    velaria.position.set(rx, y + 4.4, rz);
    g.add(shell, velaria);
    this._addSign(g, 'LA ROTONDA · TEATRO', 'CONCHA ACÚSTICA Y VELARÍA', rx, y + 5.9, rz + 3.8, 5.2, 1.1);

    this._addSign(g, 'RIVIERA DE ENSENARUA', 'SALÓN ROJO · PATRIMONIO 1930', x, y + 10.6, z + 8.8, 8.2, 1.65);
    this.group.add(g);
  }

  _buildHussongs() {
    const { x, z } = this.coords.hussongs;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 9), this.mats.stuccoWarm);
    b.position.set(x, y + 2.6, z);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.35, 2.4), this.mats.wood);
    porch.position.set(x, y + 3.2, z + 5.2);
    const doors = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.1, 0.25), this.mats.wood);
    doors.position.set(x, y + 1.05, z + 4.55);
    g.add(b, porch, doors);
    this._addSign(g, "HUSSONG'S CANTINA", 'AV. RUIZ · FUNDADA EN 1892', x, y + 6.1, z + 4.7, 6.2, 1.35);
    this.group.add(g);
  }

  _buildMuseoYBodegas() {
    // Museo Histórico Regional (ex cuartel / cárcel, muros gruesos)
    const mu = this.coords.museo;
    const my = this._gy(mu.x, mu.z);
    const g = new THREE.Group();
    const fort = new THREE.Mesh(new THREE.BoxGeometry(14, 5.6, 12), this.mats.stone);
    fort.position.set(mu.x, my + 2.8, mu.z);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.7, 12.8), this.mats.stoneDark);
    rim.position.set(mu.x, my + 5.8, mu.z);
    g.add(fort, rim);
    this._addSign(g, 'MUSEO HISTÓRICO', 'SIGLO XIX · EX CUARTEL', mu.x, my + 7.2, mu.z + 6.3, 6.0, 1.3);

    // Bodegas de Santo Tomás (1888)
    const bo = this.coords.bodegas;
    const by = this._gy(bo.x, bo.z);
    const cellar = new THREE.Mesh(new THREE.BoxGeometry(16, 6.0, 11), this.mats.wineBrick);
    cellar.position.set(bo.x, by + 3.0, bo.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.0, 11.8), this.mats.terracotta);
    roof.position.set(bo.x, by + 6.4, bo.z);
    const barrelGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.4, 8);
    barrelGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const br = new THREE.Mesh(barrelGeo, this.mats.wood);
      br.position.set(bo.x - 4 + i * 2.5, by + 0.65, bo.z + 6.6);
      g.add(br);
    }
    g.add(cellar, roof);
    this._addSign(g, 'BODEGAS DE SANTO TOMÁS', 'CULTURA DEL VINO · 1888', bo.x, by + 7.8, bo.z + 5.8, 6.8, 1.4);
    this.group.add(g);
  }

  _buildParqueRevolucion() {
    const { x, z } = this.coords.parqueRev;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 24), this.mats.sage);
    pad.position.set(x, y + 0.12, z);
    // Kiosco central
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.9, 8), this.mats.plaza);
    base.position.set(x, y + 0.55, z);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 8), this.mats.terracotta);
    dome.position.set(x, y + 4.4, z);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.8, 6), this.mats.stucco);
      p.position.set(x + Math.cos(a) * 2.6, y + 2.3, z + Math.sin(a) * 2.6);
      g.add(p);
    }
    // Árboles salvia en las esquinas
    for (const sx of [-9, 9]) {
      for (const sz of [-9, 9]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.2, 6), this.mats.wood);
        trunk.position.set(x + sx, y + 1.6, z + sz);
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), this.mats.sage);
        crown.position.set(x + sx, y + 4.6, z + sz);
        g.add(trunk, crown);
      }
    }
    g.add(pad, base, dome);
    this._addSign(g, 'PARQUE REVOLUCIÓN', 'CENTRO DE ENSENARUA', x, y + 2.8, z + 12.2, 5.8, 1.3);
    this.group.add(g);
  }

  _buildMirador() {
    const { x, z } = this.coords.mirador;
    const baseY = this._gy(x, z);
    const g = new THREE.Group();
    g.name = 'cerro_chapultepec_mirador';

    // === 1. CERRO ESCALONADO (tierra seca ocre, roca y matorral costero) ===
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(24, 34, 6.5, 9), this.mats.stone);
    t1.position.set(x, baseY + 3.25, z);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(18, 25, 6.5, 9), this.mats.stuccoWarm);
    t2.position.set(x, baseY + 9.4, z);
    const t3 = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 18.5, 6.0, 9), this.mats.stone);
    t3.position.set(x, baseY + 15.2, z);
    g.add(t1, t2, t3);

    // Sendero ascendente en rampa/escalones de piedra desde la ciudad hacia la cima
    const stepGeo = new THREE.BoxGeometry(4.2, 0.7, 2.8);
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      const ang = Math.PI * 0.45 + u * Math.PI * 1.15;
      const rad = 26 - u * 15;
      const step = new THREE.Mesh(stepGeo, this.mats.plaza);
      step.position.set(x + Math.cos(ang) * rad, baseY + 0.8 + u * 17.0, z + Math.sin(ang) * rad);
      step.rotation.y = -ang;
      g.add(step);
    }

    // Rocas irregulares y matorral costero en las laderas
    const rockGeo = new THREE.DodecahedronGeometry(1.8, 0);
    const bushGeo = new THREE.DodecahedronGeometry(1.3, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const layer = i % 3;
      const rad = layer === 0 ? 27 : (layer === 1 ? 20.5 : 14.2);
      const ry = baseY + (layer === 0 ? 4.8 : (layer === 1 ? 11.2 : 16.4));
      if (i % 2 === 0) {
        const rock = new THREE.Mesh(rockGeo, this.mats.stoneDark);
        rock.position.set(x + Math.cos(a) * rad, ry, z + Math.sin(a) * rad);
        rock.scale.set(1.1 + (i % 3) * 0.3, 0.65 + (i % 2) * 0.35, 1.0);
        rock.rotation.set(i * 0.3, i * 0.7, 0);
        g.add(rock);
      } else {
        const bush = new THREE.Mesh(bushGeo, i % 4 === 1 ? this.mats.sage : this.mats.lawn);
        bush.position.set(x + Math.cos(a) * (rad - 0.8), ry + 0.5, z + Math.sin(a) * (rad - 0.8));
        bush.scale.set(1.15, 0.62, 1.05);
        g.add(bush);
      }
    }

    // === 2. MIRADOR 24 HORAS (balcón abierto sin paredes ni techo sobre el puerto) ===
    const topY = baseY + 18.2;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.9, 12), this.mats.plaza);
    deck.position.set(x, topY, z);
    // Voladizo / balcón natural proyectado hacia el puerto/bahía (-Z)
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 6.2), this.mats.plaza);
    balcony.position.set(x, topY + 0.02, z - 8.5);
    g.add(deck, balcony);

    // Barandal ligero perimetral (mantiene la vista abierta al mar!)
    const railPosts = 10;
    for (let i = 0; i < railPosts; i++) {
      const a = Math.PI * 0.15 + (i / (railPosts - 1)) * Math.PI * 0.70;
      const px = x + Math.cos(a) * 10.8;
      const pz = z - Math.sin(a) * 10.8;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 5), this.mats.steel);
      post.position.set(px, topY + 0.95, pz);
      g.add(post);
    }
    const railBar = new THREE.Mesh(new THREE.TorusGeometry(10.8, 0.08, 5, 18, Math.PI * 0.70), this.mats.steel);
    railBar.rotation.x = Math.PI / 2;
    railBar.rotation.z = -Math.PI * 0.85;
    railBar.position.set(x, topY + 1.48, z);
    g.add(railBar);

    // 2 telescopios panorámicos apuntando hacia la bahía
    for (const sx of [-2.8, 2.8]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.35, 6), this.mats.steel);
      stand.position.set(x + sx, topY + 1.1, z - 9.8);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.95, 7), this.mats.steel);
      scope.rotation.x = Math.PI * 0.45;
      scope.position.set(x + sx, topY + 1.82, z - 10.0);
      g.add(stand, scope);
    }

    // 2 bancas de piedra para contemplar la ciudad y el mar
    for (const sx of [-5.2, 5.2]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.9), this.mats.stuccoWarm);
      bench.position.set(x + sx, topY + 0.68, z + 2.2);
      g.add(bench);
    }

    // Mástil pequeño con banderín de viento costero
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 6), this.mats.steel);
    mast.position.set(x + 7.2, topY + 2.6, z - 4.0);
    const pennant = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.65), this.mats.containerA);
    pennant.material.side = THREE.DoubleSide;
    pennant.position.set(x + 8.2, topY + 4.4, z - 4.0);
    this.miradorPennant = pennant;
    g.add(mast, pennant);

    // Aves costeras volando suavemente alrededor de la cima
    const birdGeo = new THREE.ConeGeometry(0.32, 0.9, 3);
    birdGeo.rotateX(Math.PI / 2);
    for (let bi = 0; bi < 4; bi++) {
      const bird = new THREE.Mesh(birdGeo, this.mats.sailCream);
      g.add(bird);
      this.miradorBirds.push({ mesh: bird, phase: bi * (Math.PI * 0.5), rad: 12 + bi * 2.4, h: topY + 7 + (bi % 2) * 3 });
    }

    this._addSign(g, 'MIRADOR DE ENSENARUA · 24 HRS', 'CERRO DE CHAPULTEPEC', x, topY + 3.2, z + 5.8, 6.8, 1.35);
    this.group.add(g);
  }

  _buildLaBufadora() {
    const { x, z } = this.coords.bufadora;
    const y = Math.max(0, this._gy(x, z));
    const g = new THREE.Group();
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12), this.mats.stoneDark);
    cliff.position.set(x, y + 3, z);
    g.add(cliff);
    // Chorros animados de espuma marina (La Bufadora respirando)
    const dropGeo = new THREE.SphereGeometry(0.9, 6, 5);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(dropGeo, this.mats.foam);
      sp.position.set(x, y + 7, z);
      sp.visible = false;
      g.add(sp);
      this.bufadoraSpray.push({ mesh: sp, phase: i * 0.16, active: false });
    }
    this._addSign(g, 'LA BUFADORA', 'GÉISER MARINO DEL PACÍFICO', x, y + 9.2, z + 6.2, 6.2, 1.35);
    this.group.add(g);
  }

  update(dt) {
    this.time += dt;
    // Bandera monumental ondeando suavemente con el viento del Pacífico
    if (this.flagMesh) {
      this.flagMesh.rotation.y = Math.sin(this.time * 2.2) * 0.14;
    }
    // Banderín del viento costero y aves planeando sobre el Cerro de Chapultepec
    if (this.miradorPennant) {
      this.miradorPennant.rotation.y = Math.sin(this.time * 3.1) * 0.28;
    }
    if (this.miradorBirds.length) {
      const mc = this.coords.mirador;
      for (let i = 0; i < this.miradorBirds.length; i++) {
        const b = this.miradorBirds[i];
        const a = this.time * 0.38 + b.phase;
        b.mesh.position.set(mc.x + Math.cos(a) * b.rad, b.h + Math.sin(this.time * 1.4 + b.phase) * 0.9, mc.z + Math.sin(a) * b.rad);
        b.mesh.rotation.y = -a;
      }
    }
    // Chorro suave de la fuente del Jardín Misional del Riviera
    if (this.rivieraJet) {
      const pulse = 0.88 + Math.sin(this.time * 5.2) * 0.16;
      this.rivieraJet.scale.set(0.92 + Math.cos(this.time * 4.0) * 0.08, pulse, 0.92 + Math.cos(this.time * 4.0) * 0.08);
    }
    // Respiración periódica de La Bufadora cada ~4.5 s
    this.bufadoraTimer += dt;
    const erupt = (this.bufadoraTimer % 4.5) < 1.5;
    const t = this.bufadoraTimer % 4.5;
    const { x, z } = this.coords.bufadora;
    const by = Math.max(0, this._gy(x, z)) + 7;
    for (let i = 0; i < this.bufadoraSpray.length; i++) {
      const s = this.bufadoraSpray[i];
      if (!erupt) { s.mesh.visible = false; continue; }
      s.mesh.visible = true;
      const p = Math.max(0, Math.min(1, (t - s.phase * 0.5) / 1.1));
      s.mesh.position.set(x + Math.sin(i * 1.7 + this.time) * p * 1.8, by + p * 16, z + Math.cos(i * 1.3) * p * 1.8);
      s.mesh.scale.setScalar(0.7 + p * 1.8);
    }
  }

  getLandmarks() {
    const c = this.coords;
    return [
      { id: 'ens_asta', name: 'Asta Bandera Monumental (Blvd. Costero)', x: c.asta.x, z: c.asta.z, color: '#00a86b', main: true },
      { id: 'ens_riviera', name: 'Riviera de Ensenarua (1930)', x: c.riviera.x, z: c.riviera.z, color: '#d97706', main: true },
      { id: 'ens_plaza', name: 'Plaza Cívica · Las Tres Cabezas', x: c.plazaPatria.x, z: c.plazaPatria.z, color: '#eab308' },
      { id: 'ens_hussongs', name: "Hussong's Cantina (Av. Ruiz · 1892)", x: c.hussongs.x, z: c.hussongs.z, color: '#b45309' },
      { id: 'ens_museo', name: 'Museo Histórico Regional', x: c.museo.x, z: c.museo.z, color: '#94a3b8' },
      { id: 'ens_bodegas', name: 'Bodegas de Santo Tomás · Patio Miramar 666', x: c.bodegas.x, z: c.bodegas.z, color: '#991b1b' },
      { id: 'ens_parque', name: 'Parque Revolución (Obregón × Sexta)', x: c.parqueRev.x, z: c.parqueRev.z, color: '#22c55e' },
      { id: 'ens_ventana', name: 'Ventana al Mar · Puerto', x: c.ventanaMar.x, z: c.ventanaMar.z, color: '#0ea5e9' },
      { id: 'ens_mercado', name: 'Mercado Negro (Mariscos)', x: c.mercadoNegro.x, z: c.mercadoNegro.z, color: '#38bdf8' },
      { id: 'ens_mirador', name: 'Mirador Cerro de Chapultepec', x: c.mirador.x, z: c.mirador.z, color: '#a855f7' },
      { id: 'ens_bufadora', name: 'La Bufadora', x: c.bufadora.x, z: c.bufadora.z, color: '#06b6d4', main: true }
    ];
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    Object.values(this.mats).forEach((m) => m.dispose());
  }
}
