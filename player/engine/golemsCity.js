// golemsCity.js - Retrato arquitectónico low-poly de Golems de la Unión (La Guadalupana,
// Ávila Camacho con Tren Ligero Línea 3 elevado animado, Centro Monumental y Mercado San Juan de Dios).
// Materiales compartidos, 0 PNGs, 0 PointLights, hitos listos para Street View en el Mapa.

import * as THREE from 'three';

function makePlaque(title, sub = '') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#1d2b3a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#fff8eb';
  ctx.font = 'bold 28px Georgia, serif';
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

export class GolemsCitySystem {
  constructor({ scene, terrain } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.group.name = 'golems_de_la_union_city';
    this.scene.add(this.group);

    this.time = 0;
    this.trainMesh = null;

    this.mats = {
      stone: new THREE.MeshLambertMaterial({ color: 0xd6cfc2 }),
      stoneWarm: new THREE.MeshLambertMaterial({ color: 0xc9b89c }),
      stoneDark: new THREE.MeshLambertMaterial({ color: 0x6b6760 }),
      gold: new THREE.MeshLambertMaterial({ color: 0xe6b83a }),
      terracotta: new THREE.MeshLambertMaterial({ color: 0xb85c42 }),
      white: new THREE.MeshLambertMaterial({ color: 0xf4f0e6 }),
      concrete: new THREE.MeshLambertMaterial({ color: 0x9aa3ad }),
      sage: new THREE.MeshLambertMaterial({ color: 0x6a9467 }),
      water: new THREE.MeshBasicMaterial({ color: 0x4db6e5, transparent: true, opacity: 0.8 }),
      trainBody: new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
      trainStripe: new THREE.MeshLambertMaterial({ color: 0x16a34a }),
      glass: new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      mall: new THREE.MeshLambertMaterial({ color: 0xdbe4ee }),
      arena: new THREE.MeshLambertMaterial({ color: 0x3b4d63 }),
      wood: new THREE.MeshLambertMaterial({ color: 0x7c5334 })
    };

    // Distribución espacial alrededor de Golems de la Unión (-500, 650)
    this.coords = {
      catedral: { x: -500, z: 650 },
      degollado: { x: -468, z: 650 },
      rotonda: { x: -500, z: 622 },
      palacio: { x: -472, z: 676 },
      mercadoSjd: { x: -442, z: 656 },
      expiatorio: { x: -545, z: 668 },
      guadalupana: { x: -565, z: 595 },
      glorietaNormal: { x: -528, z: 565 },
      parqueAvila: { x: -480, z: 552 },
      plazaPatria: { x: -440, z: 552 },
      arenaAstros: { x: -575, z: 545 },
      arcoZapopan: { x: -410, z: 548 },
      acuario: { x: -540, z: 582 }
    };

    this._buildCatedral();
    this._buildDegolladoYPalacio();
    this._buildRotonda();
    this._buildExpiatorio();
    this._buildMercadoSJD();
    this._buildGuadalupanaYNormal();
    this._buildParqueYPlazaPatria();
    this._buildAstrosAcuarioYArco();
    this._buildTrenLigeroL3();
  }

  _gy(x, z) {
    return this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
  }

  _sign(g, title, sub, x, y, z, w = 6.2, h = 1.4) {
    const tex = makePlaque(title, sub);
    if (!tex) return;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    g.add(m);
  }

  _buildCatedral() {
    const { x, z } = this.coords.catedral;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    // Nave monumental
    const nave = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 24), this.mats.stone);
    nave.position.set(x, y + 5.5, z);
    g.add(nave);
    // Dos torres altas con remates AMARILLOS icónicos
    for (const side of [-1, 1]) {
      const tx = x + side * 6.2;
      const tz = z + 9.5;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 21, 4.4), this.mats.stoneWarm);
      tower.position.set(tx, y + 10.5, tz);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.8, 12, 4), this.mats.gold);
      spire.position.set(tx, y + 27, tz);
      spire.rotation.y = Math.PI / 4;
      g.add(tower, spire);
    }
    this._sign(g, 'CATEDRAL METROPOLITANA', 'GOLEMS DE LA UNIÓN · TORRES DORADAS', x, y + 13, z + 12.8, 7.6, 1.55);
    this.group.add(g);
  }

  _buildDegolladoYPalacio() {
    // Teatro Degollado (neoclásico con columnas y frontón)
    const d = this.coords.degollado;
    const dy = this._gy(d.x, d.z);
    const g = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 18), this.mats.stoneWarm);
    hall.position.set(d.x, dy + 4.25, d.z);
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(9.5, 4.0, 3), this.mats.stone);
    pediment.position.set(d.x, dy + 10.4, d.z + 8.5);
    pediment.rotation.y = Math.PI;
    pediment.scale.set(1.15, 0.72, 0.25);
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 7.6, 7), this.mats.white);
      col.position.set(d.x + i * 2.1, dy + 3.8, d.z + 9.4);
      g.add(col);
    }
    g.add(hall, pediment);
    this._sign(g, 'TEATRO DEGOLLADO', 'NEOCLÁSICO · PLAZA DE LA LIBERACIÓN', d.x, dy + 12.8, d.z + 9.6, 6.8, 1.4);

    // Palacio de Gobierno (piedra + balcones)
    const p = this.coords.palacio;
    const py = this._gy(p.x, p.z);
    const pal = new THREE.Mesh(new THREE.BoxGeometry(18, 7.8, 11), this.mats.stone);
    pal.position.set(p.x, py + 3.9, p.z);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.9, 11.8), this.mats.terracotta);
    cornice.position.set(p.x, py + 8.0, p.z);
    g.add(pal, cornice);
    this._sign(g, 'PALACIO DE GOBIERNO', 'MURALES DE OROZCO', p.x, py + 9.6, p.z + 5.8, 6.2, 1.35);
    this.group.add(g);
  }

  _buildRotonda() {
    const { x, z } = this.coords.rotonda;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.0, 0.8, 16), this.mats.stoneDark);
    base.position.set(x, y + 0.4, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.65, 6, 18), this.mats.stoneWarm);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y + 7.2, z);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 6.4, 7), this.mats.stone);
      col.position.set(x + Math.cos(a) * 6.8, y + 3.8, z + Math.sin(a) * 6.8);
      g.add(col);
    }
    g.add(base, ring);
    this._sign(g, 'ROTONDA DE LOS ILUSTRES', 'MONUMENTO CIRCULAR', x, y + 9.2, z + 7.2, 6.4, 1.35);
    this.group.add(g);
  }

  _buildExpiatorio() {
    const { x, z } = this.coords.expiatorio;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    // Estilo neogótico con agujas puntiagudas
    const body = new THREE.Mesh(new THREE.BoxGeometry(14, 12, 20), this.mats.stoneDark);
    body.position.set(x, y + 6, z);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 16, 6), this.mats.stoneWarm);
    spire.position.set(x, y + 20, z + 6.5);
    for (const s of [-1, 1]) {
      const mini = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 6), this.mats.stoneWarm);
      mini.position.set(x + s * 5.2, y + 16.5, z + 7.2);
      g.add(mini);
    }
    const rose = new THREE.Mesh(new THREE.CircleGeometry(2.6, 12), this.mats.glass);
    rose.position.set(x, y + 8.5, z + 10.1);
    g.add(body, spire, rose);
    this._sign(g, 'TEMPLO EXPIATORIO', 'NEOGÓTICO · EXPLANADA', x, y + 13.5, z + 10.6, 6.4, 1.35);
    this.group.add(g);
  }

  _buildMercadoSJD() {
    const { x, z } = this.coords.mercadoSjd;
    const y = this._gy(x, z);
    const g = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 6.8, 18), this.mats.terracotta);
    hall.position.set(x, y + 3.4, z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(23, 0.9, 19), this.mats.concrete);
    roof.position.set(x, y + 7.1, z);
    g.add(hall, roof);
    this._sign(g, 'MERCADO LIBERTAD', 'SAN JUAN DE DIOS', x, y + 8.8, z + 9.4, 6.2, 1.35);
    this.group.add(g);
  }

  _buildGuadalupanaYNormal() {
    // Parroquia de La Guadalupana (El Tepeyac)
    const gu = this.coords.guadalupana;
    const gy = this._gy(gu.x, gu.z);
    const g = new THREE.Group();
    const church = new THREE.Mesh(new THREE.BoxGeometry(11, 7.5, 13), this.mats.white);
    church.position.set(gu.x, gy + 3.75, gu.z);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6.5, 6), this.mats.terracotta);
    bell.position.set(gu.x, gy + 10.7, gu.z + 4.8);
    g.add(church, bell);
    this._sign(g, 'LA GUADALUPANA', 'EL TEPEYAC · BARRIO', gu.x, gy + 9.0, gu.z + 6.9, 6.0, 1.3);

    // Glorieta de La Normal
    const gl = this.coords.glorietaNormal;
    const nly = this._gy(gl.x, gl.z);
    const circle = new THREE.Mesh(new THREE.CylinderGeometry(8, 8.6, 0.5, 18), this.mats.sage);
    circle.position.set(gl.x, nly + 0.25, gl.z);
    const monument = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 7.0, 8), this.mats.stoneWarm);
    monument.position.set(gl.x, nly + 3.8, gl.z);
    g.add(circle, monument);
    this._sign(g, 'GLORIETA DE LA NORMAL', 'CRUCE METROPOLITANO', gl.x, nly + 8.6, gl.z + 8.6, 6.2, 1.3);
    this.group.add(g);
  }

  _buildParqueYPlazaPatria() {
    // Parque Ávila Camacho con lago artificial
    const pa = this.coords.parqueAvila;
    const py = this._gy(pa.x, pa.z);
    const g = new THREE.Group();
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 18), this.mats.sage);
    lawn.position.set(pa.x, py + 0.12, pa.z);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(5.6, 14), this.mats.water);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(pa.x, py + 0.3, pa.z);
    g.add(lawn, lake);
    this._sign(g, 'PARQUE ÁVILA CAMACHO', 'LAGO Y SENDERO · 3.7 HA', pa.x, py + 3.2, pa.z + 9.2, 6.4, 1.3);

    // Plaza Patria (gran centro comercial contemporáneo)
    const pp = this.coords.plazaPatria;
    const ppy = this._gy(pp.x, pp.z);
    const mall = new THREE.Mesh(new THREE.BoxGeometry(26, 7.0, 16), this.mats.mall);
    mall.position.set(pp.x, ppy + 3.5, pp.z);
    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(26.2, 2.2, 16.2), this.mats.glass);
    glassBand.position.set(pp.x, ppy + 4.4, pp.z);
    g.add(mall, glassBand);
    this._sign(g, 'PLAZA PATRIA', 'CENTRO COMERCIAL · NORTE', pp.x, ppy + 8.6, pp.z + 8.4, 6.4, 1.35);
    this.group.add(g);
  }

  _buildAstrosAcuarioYArco() {
    const g = new THREE.Group();
    // Arena Astros
    const aa = this.coords.arenaAstros;
    const ay = this._gy(aa.x, aa.z);
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(11, 12.2, 7.5, 14), this.mats.arena);
    arena.position.set(aa.x, ay + 3.75, aa.z);
    g.add(arena);
    this._sign(g, 'ARENA ASTROS', 'BALONCESTO Y ESPECTÁCULOS', aa.x, ay + 9.0, aa.z + 11.8, 6.4, 1.35);

    // Acuario Michin
    const ac = this.coords.acuario;
    const acy = this._gy(ac.x, ac.z);
    const acuario = new THREE.Mesh(new THREE.BoxGeometry(12, 6.2, 10), this.mats.water);
    acuario.position.set(ac.x, acy + 3.1, ac.z);
    g.add(acuario);
    this._sign(g, 'ACUARIO MICHIN', 'ZONA LA NORMAL', ac.x, acy + 7.6, ac.z + 5.4, 5.8, 1.3);

    // Arco de Ingreso a Zapopan
    const az = this.coords.arcoZapopan;
    const azy = this._gy(az.x, az.z);
    for (const s of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(2.4, 12, 2.4), this.mats.stoneWarm);
      pil.position.set(az.x + s * 6.5, azy + 6, az.z);
      g.add(pil);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 3.0), this.mats.stone);
    top.position.set(az.x, azy + 12.8, az.z);
    g.add(top);
    this._sign(g, 'ARCO DE ZAPOPAN', 'INGRESO METROPOLITANO', az.x, azy + 15.8, az.z, 6.4, 1.35);
    this.group.add(g);
  }

  _buildTrenLigeroL3() {
    // Viaducto elevado Línea 3 corriendo sobre Av. Manuel Ávila Camacho (z = 552)
    const g = new THREE.Group();
    const zRail = 568;
    const railY = this._gy(-500, zRail) + 8.5;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(190, 0.85, 3.4), this.mats.concrete);
    beam.position.set(-500, railY, zRail);
    g.add(beam);
    for (let px = -590; px <= -410; px += 22) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, railY - this._gy(px, zRail), 1.6), this.mats.concrete);
      pillar.position.set(px, this._gy(px, zRail) + (railY - this._gy(px, zRail)) * 0.5, zRail);
      g.add(pillar);
    }
    // Tren Ligero animado (2 vagones)
    const train = new THREE.Group();
    const car = new THREE.Mesh(new THREE.BoxGeometry(18, 2.8, 2.4), this.mats.trainBody);
    car.position.y = 1.9;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(18.1, 0.55, 2.45), this.mats.trainStripe);
    stripe.position.y = 1.2;
    train.add(car, stripe);
    train.position.set(-500, railY, zRail);
    this.trainMesh = train;
    g.add(train);
    this._sign(g, 'ESTACIÓN ÁVILA CAMACHO', 'TREN LIGERO · LÍNEA 3', -500, railY + 4.4, zRail + 2.2, 6.6, 1.35);
    this.group.add(g);
  }

  update(dt) {
    this.time += dt;
    if (this.trainMesh) {
      // Ida y vuelta suave del Tren Ligero L3 sobre el viaducto elevado
      this.trainMesh.position.x = -500 + Math.sin(this.time * 0.22) * 76;
    }
  }

  getLandmarks() {
    const c = this.coords;
    return [
      { id: 'gdl_catedral', name: 'Catedral Metropolitana (Golems)', x: c.catedral.x, z: c.catedral.z, color: '#eab308', main: true },
      { id: 'gdl_degollado', name: 'Teatro Degollado', x: c.degollado.x, z: c.degollado.z, color: '#f59e0b' },
      { id: 'gdl_rotonda', name: 'Rotonda de los Jaliscienses Ilustres', x: c.rotonda.x, z: c.rotonda.z, color: '#cbd5e1' },
      { id: 'gdl_palacio', name: 'Palacio de Gobierno', x: c.palacio.x, z: c.palacio.z, color: '#b45309' },
      { id: 'gdl_mercado', name: 'Mercado Libertad (San Juan de Dios)', x: c.mercadoSjd.x, z: c.mercadoSjd.z, color: '#ef4444', main: true },
      { id: 'gdl_expiatorio', name: 'Templo Expiatorio', x: c.expiatorio.x, z: c.expiatorio.z, color: '#a855f7' },
      { id: 'gdl_guadalupana', name: 'La Guadalupana (El Tepeyac)', x: c.guadalupana.x, z: c.guadalupana.z, color: '#22c55e' },
      { id: 'gdl_normal', name: 'Glorieta de La Normal', x: c.glorietaNormal.x, z: c.glorietaNormal.z, color: '#10b981' },
      { id: 'gdl_parque', name: 'Parque Ávila Camacho', x: c.parqueAvila.x, z: c.parqueAvila.z, color: '#16a34a' },
      { id: 'gdl_patria', name: 'Plaza Patria · Tren Ligero L3', x: c.plazaPatria.x, z: c.plazaPatria.z, color: '#0ea5e9', main: true },
      { id: 'gdl_astros', name: 'Arena Astros', x: c.arenaAstros.x, z: c.arenaAstros.z, color: '#3b82f6' },
      { id: 'gdl_acuario', name: 'Acuario Michin', x: c.acuario.x, z: c.acuario.z, color: '#06b6d4' },
      { id: 'gdl_zapopan', name: 'Arco de Ingreso a Zapopan', x: c.arcoZapopan.x, z: c.arcoZapopan.z, color: '#f97316' }
    ];
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    Object.values(this.mats).forEach((m) => m.dispose());
  }
}
