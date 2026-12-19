// physiqueSystem.js - Gimnasio al aire libre + metabolismo dinámico (músculo por pesas / panza por comer sin ejercitar).
// Geometrías low-poly ligeras (0 texturas PNG) y guardado automático en localStorage por semilla.

import * as THREE from 'three';

const STORAGE_PREFIX = 'hikland_physique_v1_';

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

export class PhysiqueSystem {
  constructor({ scene, terrain, seed = 'default', spawn = { x: 0, z: 0 }, onToast = () => {}, onChange = () => {} } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.seed = seed;
    this.onToast = onToast;
    this.onChange = onChange;
    this.storageKey = STORAGE_PREFIX + String(seed || 'default');

    this.state = {
      muscle: 0.0,    // 0..1 (crece al levantar pesas en el gimnasio)
      fat: 0.0,       // 0..1 (panza: crece al comer mucho sin hacer ejercicio)
      calories: 0.0,  // reserva calórica: exceso se convierte en grasa
      reps: 0,        // repeticiones acumuladas
      meals: 0        // comidas ingeridas
    };
    this.load();

    // Ubicación del gimnasio al aire libre cerca del spawn
    this.gymPos = { x: (spawn.x || 0) - 22, z: (spawn.z || 0) + 18 };
    this.group = new THREE.Group();
    this.group.name = 'hikland_outdoor_gym';
    this._geos = [];
    this._mats = [];
    this._barbell = null;
    this._animTimer = 0;

    if (this.scene && this.terrain) {
      this._buildGym();
      this.scene.add(this.group);
    }
  }

  _buildGym() {
    const gx = this.gymPos.x;
    const gz = this.gymPos.z;
    const gy = this.terrain.heightAt(gx, gz);
    this.group.position.set(gx, gy, gz);

    const floorMat = new THREE.MeshLambertMaterial({ color: 0x2d3544 });
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x1b2029 });
    const accentMat = new THREE.MeshLambertMaterial({ color: 0xff9f1c });
    const plateMat = new THREE.MeshLambertMaterial({ color: 0x21242b });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.72 });
    const benchMat = new THREE.MeshLambertMaterial({ color: 0x8b1e24 });
    this._mats.push(floorMat, frameMat, accentMat, plateMat, steelMat, benchMat);

    const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); this._geos.push(g); return g; };
    const cyl = (rt, rb, h, s = 10) => { const g = new THREE.CylinderGeometry(rt, rb, h, s); this._geos.push(g); return g; };

    // Tapete de caucho deportivo
    const pad = new THREE.Mesh(box(9.5, 0.14, 7.5), floorMat);
    pad.position.set(0, 0.05, 0);
    this.group.add(pad);

    // Borde amarillo de área
    const border = new THREE.Mesh(box(9.7, 0.08, 7.7), accentMat);
    border.position.set(0, 0.01, 0);
    this.group.add(border);

    // Banca de press con barra cargada
    const bench = new THREE.Mesh(box(0.75, 0.18, 2.0), benchMat);
    bench.position.set(-1.6, 0.56, 0);
    this.group.add(bench);
    for (const sz of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(box(0.16, 0.48, 0.16), frameMat);
      leg.position.set(-1.6, 0.28, sz);
      this.group.add(leg);
    }
    for (const sx of [-0.7, 0.7]) {
      const post = new THREE.Mesh(box(0.12, 1.35, 0.12), frameMat);
      post.position.set(-1.6 + sx, 0.72, -0.78);
      this.group.add(post);
    }
    // Barra olímpica + discos
    const barbell = new THREE.Group();
    barbell.position.set(-1.6, 1.28, -0.78);
    const bar = new THREE.Mesh(cyl(0.032, 0.032, 2.5, 8), steelMat);
    bar.rotation.z = Math.PI * 0.5;
    barbell.add(bar);
    for (const side of [-1, 1]) {
      for (const [off, r] of [[0.92, 0.28], [1.02, 0.22]]) {
        const plate = new THREE.Mesh(cyl(r, r, 0.07, 10), plateMat);
        plate.rotation.z = Math.PI * 0.5;
        plate.position.x = side * off;
        barbell.add(plate);
      }
    }
    this.group.add(barbell);
    this._barbell = barbell;

    // Rack de mancuernas
    const rack = new THREE.Mesh(box(2.6, 0.82, 0.55), frameMat);
    rack.position.set(1.8, 0.46, -1.8);
    this.group.add(rack);
    for (let i = -2; i <= 2; i++) {
      const db = new THREE.Mesh(cyl(0.09, 0.09, 0.36, 8), steelMat);
      db.rotation.x = Math.PI * 0.5;
      db.position.set(1.8 + i * 0.46, 0.96, -1.8);
      this.group.add(db);
    }

    // Estructura de barra de dominadas
    for (const sx of [-1.2, 1.2]) {
      const post = new THREE.Mesh(box(0.14, 2.65, 0.14), accentMat);
      post.position.set(2.2 + sx, 1.38, 1.6);
      this.group.add(post);
    }
    const pullBar = new THREE.Mesh(cyl(0.038, 0.038, 2.55, 8), steelMat);
    pullBar.rotation.z = Math.PI * 0.5;
    pullBar.position.set(2.2, 2.62, 1.6);
    this.group.add(pullBar);
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        this.state.muscle = clamp(Number(raw.muscle) || 0, 0, 1);
        this.state.fat = clamp(Number(raw.fat) || 0, 0, 1);
        this.state.calories = clamp(Number(raw.calories) || 0, 0, 100);
        this.state.reps = Math.max(0, Math.round(Number(raw.reps) || 0));
        this.state.meals = Math.max(0, Math.round(Number(raw.meals) || 0));
      }
    } catch {}
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch {}
  }

  isNearGym(x, z, maxDist = 6.2) {
    return Math.hypot((x || 0) - this.gymPos.x, (z || 0) - this.gymPos.z) <= maxDist;
  }

  getPrompt(x, z) {
    if (!this.isNearGym(x, z)) return null;
    const mPct = Math.round(this.state.muscle * 100);
    const fPct = Math.round(this.state.fat * 100);
    return `Pulsa E para levantar pesas en el Gimnasio (Músculo ${mPct}% · Grasa ${fPct}%)`;
  }

  // Comer comida: suma calorías; el exceso sin ejercicio se convierte poco a poco en panza
  eatMeal(calories = 18) {
    const cal = Math.max(1, Number(calories) || 18);
    this.state.meals++;
    this.state.calories = clamp(this.state.calories + cal, 0, 100);
    if (this.state.calories > 22) {
      const surplus = (this.state.calories - 22) * 0.0085;
      this.state.fat = clamp(this.state.fat + surplus, 0, 1);
    }
    this.save();
    this.onChange({ ...this.state });
    if (this.state.fat >= 0.35 && this.state.calories > 45) {
      this.onToast('🍔 Muchas calorías', `Panza subiendo (${Math.round(this.state.fat * 100)}%). Ve al Gimnasio o corre para quemar grasa.`);
    }
    return { ...this.state };
  }

  // Levantar pesas en el gimnasio: gana musculatura en pectorales y brazos, quema grasa
  doWorkout(intensity = 1) {
    const k = Math.max(0.2, Number(intensity) || 1);
    this.state.reps += Math.round(8 * k);
    this.state.muscle = clamp(this.state.muscle + 0.095 * k, 0, 1);
    this.state.calories = Math.max(0, this.state.calories - 14 * k);
    this.state.fat = clamp(this.state.fat - 0.065 * k, 0, 1);
    this._animTimer = 1.6;
    this.save();
    this.onChange({ ...this.state });
    this.onToast('💪 ¡Buen entrenamiento!', `Músculo ${Math.round(this.state.muscle * 100)}% · Grasa ${Math.round(this.state.fat * 100)}% (${this.state.reps} reps).`);
    return { ...this.state };
  }

  // Metabolismo continuo por frame: correr quema grasa; exceso calórico en reposo aumenta la panza
  update(dt, { sprinting = false, moving = false } = {}) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.06);
    if (this._animTimer > 0 && this._barbell) {
      this._animTimer = Math.max(0, this._animTimer - safeDt);
      this._barbell.position.y = 1.28 + Math.sin(this._animTimer * 10) * 0.22;
    } else if (this._barbell) {
      this._barbell.position.y = 1.28;
    }
    if (safeDt <= 0) return;

    let dirty = false;
    if (sprinting) {
      if (this.state.calories > 0) {
        this.state.calories = Math.max(0, this.state.calories - 1.2 * safeDt);
        dirty = true;
      }
      if (this.state.fat > 0) {
        this.state.fat = Math.max(0, this.state.fat - 0.008 * safeDt);
        dirty = true;
      }
    } else if (this.state.calories > 35 && !moving) {
      // Sin ejercicio y con muchas calorías -> crece la panza progresivamente
      const prevF = this.state.fat;
      this.state.fat = clamp(this.state.fat + 0.004 * safeDt, 0, 1);
      this.state.calories = Math.max(30, this.state.calories - 0.4 * safeDt);
      if (this.state.fat !== prevF) dirty = true;
    }

    if (dirty && ((this._saveAcc = (this._saveAcc || 0) + safeDt) > 4)) {
      this._saveAcc = 0;
      this.save();
      this.onChange({ ...this.state });
    }
  }

  getState() {
    return { ...this.state };
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    for (const g of this._geos) g.dispose();
    for (const m of this._mats) m.dispose();
    this._geos = [];
    this._mats = [];
  }
}
