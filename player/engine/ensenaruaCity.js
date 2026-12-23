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
      steel: new THREE.MeshLambertMaterial({ color: 0x4b5c6e }),
      sage: new THREE.MeshLambertMaterial({ color: 0x6b9468 }),
      plaza: new THREE.MeshLambertMaterial({ color: 0xd9d2c4 }),
      water: new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.72 }),
      foam: new THREE.MeshBasicMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.85 }),
      wineBrick: new THREE.MeshLambertMaterial({ color: 0x8a4b3c }),
      containerA: new THREE.MeshLambertMaterial({ color: 0x2b6cb0 }),
      containerB: new THREE.MeshLambertMaterial({ color: 0xc05621 }),
      crane: new THREE.MeshLambertMaterial({ color: 0xd97706 }),
      gold: new THREE.MeshLambertMaterial({ color: 0xc8a464 })
    };

    // Coordenadas de los hitos (junto al puerto/malecón y Playa Hermosa existentes)
    this.coords = {
      asta: { x: 785, z: 112 },
      plazaPatria: { x: 815, z: 116 },
      ventanaMar: { x: 842, z: 108 },
      mercadoNegro: { x: 748, z: 120 },
      riviera: { x: 895, z: 162 },
      hussongs: { x: 825, z: 178 },
      museo: { x: 782, z: 184 },
      bodegas: { x: 942, z: 192 },
      parqueRev: { x: 860, z: 215 },
      mirador: { x: 1020, z: 245 },
      bufadora: { x: 724, z: 72 }
    };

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
    // Conjunto colonial español californiano (1930): poca altura, muros robustos, arcos y teja
    const main = new THREE.Mesh(new THREE.BoxGeometry(28, 6.2, 16), this.mats.stucco);
    main.position.set(x, y + 3.1, z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(29.2, 1.6, 17.2), this.mats.terracotta);
    roof.position.set(x, y + 6.9, z);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(9, 4.8, 10), this.mats.stuccoWarm);
    wingL.position.set(x - 16, y + 2.4, z + 3);
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.1, 10.8), this.mats.terracotta);
    roofL.position.set(x - 16, y + 5.3, z + 3);
    const wingR = wingL.clone();
    wingR.position.x = x + 16;
    const roofR = roofL.clone();
    roofR.position.x = x + 16;
    // Columnata frontal + fuente
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 7), this.mats.stuccoWarm);
      col.position.set(x + i * 3.4, y + 2.1, z + 9.0);
      g.add(col);
    }
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.7, 10), this.mats.plaza);
    fountain.position.set(x, y + 0.35, z + 13.5);
    const fWater = new THREE.Mesh(new THREE.CircleGeometry(2.2, 10), this.mats.water);
    fWater.rotation.x = -Math.PI / 2;
    fWater.position.set(x, y + 0.72, z + 13.5);
    g.add(main, roof, wingL, roofL, wingR, roofR, fountain, fWater);
    this._addSign(g, 'RIVIERA DE ENSENARUA', 'PATRIMONIO CULTURAL · 1930', x, y + 8.6, z + 8.8, 7.6, 1.6);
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
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(14, 24, 18, 8), this.mats.stone);
    hill.position.set(x, baseY + 9, z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 10), this.mats.plaza);
    deck.position.set(x, baseY + 18.2, z);
    g.add(hill, deck);
    this._addSign(g, 'MIRADOR DE ENSENARUA', 'CERRO DE CHAPULTEPEC', x, baseY + 21.0, z - 4.8, 6.4, 1.4);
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
      { id: 'ens_bodegas', name: 'Bodegas de Santo Tomás (1888)', x: c.bodegas.x, z: c.bodegas.z, color: '#991b1b' },
      { id: 'ens_parque', name: 'Parque Revolución', x: c.parqueRev.x, z: c.parqueRev.z, color: '#22c55e' },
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
