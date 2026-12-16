// observatory.js - Observatorio: zoom profundo del cielo con imagenes detalladas
// de constelaciones ALINEADAS con las estrellas reales.
//
// Truco de alineacion: cada imagen se coloca en el MISMO marco ecuatorial que
// las estrellas (equatorialVector(ra,dec)*radio). Asi rota con la fecha/hora y
// queda superpuesta al cielo actual. Se hace fade-in cuando el telescopio
// apunta a esa constelacion y esta sobre el horizonte.
import * as THREE from 'three';
import { equatorialVector, equatorialToWorld, OBSERVER_LA } from './sky.js?v=20261216lowgfx';

// RA en grados, Dec en grados. `image` es el archivo dentro de
// player/content/sky/constellations/. `rot` ajusta el giro de la foto.
export const CONSTELLATIONS = [
  { id: 'pleyades', chapter: 1, name: 'Pléyades (M45)', ra: 56.75, dec: 24.1, span: 6, rot: 0, image: 'pleyades.jpg',
    memoryTitle: 'I · Las Siete Voces y el Hombre que Anotaba Segundos',
    memoryScene: 'Hace mil años, siete aldeas encendieron fogatas antes de las 06:55. En lo alto, una sombra silenciosa —el Guardián que no sabe olvidar— empezó a anotar cada segundo para que ninguno se perdiera jamás.',
    fact: 'Cúmulo abierto de unas 1.000 estrellas jóvenes a 444 años luz; también se llama "las Siete Hermanas".' },
  { id: 'orion', chapter: 2, name: 'Orión', ra: 83.8, dec: 0, span: 22, rot: 0, image: 'orion.jpg',
    memoryTitle: 'II · El Caminante del Reloj de Arena',
    memoryScene: 'Un viajero cruzó las montañas llevando los primeros oficios en su mochila. Las tres estrellas del cinturón marcan las tres promesas: crear, cuidar y dejar partir.',
    fact: 'El cazador; alberga la nebulosa de Orión y las tres estrellas del cinturón: Alnitak, Alnilam y Mintaka.' },
  { id: 'osa-mayor', chapter: 3, name: 'Osa Mayor', ra: 165, dec: 55, span: 26, rot: 0, image: 'osa-mayor.jpg',
    memoryTitle: 'III · El Carro de los Oficios',
    memoryScene: 'Aquí giraban las rutas entre herreros, panaderos, músicos y curanderos. Cada casa tenía un reloj distinto, porque cada familia medía el día por su propio trabajo.',
    fact: 'Contiene el "Carro" (El Carro Mayor); sus dos estrellas delanteras señalan la Estrella Polar.' },
  { id: 'casiopea', chapter: 4, name: 'Casiopea', ra: 15, dec: 60, span: 22, rot: 0, image: 'casiopea.jpg',
    memoryTitle: 'IV · La Gata que No Aceptó el Trato',
    memoryScene: 'Cuando los administradores grises ofrecieron guardar las horas en una torre para que nadie envejeciera, una gata nahual se negó y escapó llevando un minuto vivo en los ojos: Miztli.',
    fact: 'Su forma de "W" gira alrededor de la Estrella Polar; reina mitológica de Etiopía.' },
  { id: 'cisne', chapter: 5, name: 'Cisne', ra: 310, dec: 42, span: 22, rot: 0, image: 'cisne.jpg',
    memoryTitle: 'V · El Puente Sobre el Agua Quieta',
    memoryScene: 'La mañana que el tiempo se administró desde arriba, las olas de Ensenarua tardaron tres días en volver a romper y los espíritus del valle olvidaron que podían marcharse.',
    fact: 'La "Cruz del Norte"; su estrella Deneb forma parte del Triángulo de Verano.' },
  { id: 'escorpio', chapter: 6, name: 'Escorpio', ra: 250, dec: -30, span: 26, rot: 0, image: 'escorpio.jpg',
    memoryTitle: 'VI · El Día que la Torre Roja Guardó las Horas',
    memoryScene: 'Antares ardió rojo sobre el valle cuando el Guardián cerró la bóveda de las 06:55. Desde entonces, el Eterno Ahora repite las estaciones sin soltar el pasado.',
    fact: 'Su brillante corazón rojo es Antares, una supergigante unas 700 veces mayor que el Sol.' },
  { id: 'andromeda', chapter: 7, name: 'Andrómeda', ra: 10.7, dec: 38, span: 18, rot: 0, image: 'andromeda.jpg',
    memoryTitle: 'VII · La Memoria Total del Guardián (El Secreto de la Torre Roja)',
    memoryScene: 'El Guardián de la Torre Roja recuerda cada segundo de la historia de Hikland sin olvidar uno solo — y por eso no puede cambiar nada. Tú, que eliges, olvidas y devuelves vidas a las casas, eres la única llave para devolver el tiempo que falta.',
    fact: 'Hogar de la galaxia de Andrómeda (M31), la gran galaxia espiral más cercana a la Vía Láctea.' }
];

const RADIUS = 520;
const DISCOVER_KEY = 'hikland_astronomy_v1';
const DISCOVER_TIME = 1.2;

function loadDiscovered(storageKey = DISCOVER_KEY) {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(raw) ? raw : []);
  } catch (e) {
    return new Set();
  }
}

function makeFallbackTexture(name) {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(150,200,255,0.55)');
  g.addColorStop(0.5, 'rgba(80,120,200,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(230,240,255,0.9)';
  ctx.font = 'bold 20px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, size / 2, size - 22);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ObservatorySystem {
  constructor(options = {}) {
    this.celestial = options.celestial || null;
    this.sky = options.sky || null;
    this.baseUrl = options.baseUrl || null;
    this.radius = options.radius || RADIUS;
    this.onDiscover = options.onDiscover || null;
    this.storageKey = options.storageKey || DISCOVER_KEY;
    this.planes = [];
    this.focused = null;
    this.telescopeMode = false;
    this.discovered = loadDiscovered(this.storageKey);
    this.dwell = 0;
    this.lastFocusId = null;
    this.focusedDiscovered = false;
    this.discoveryProgress = 0;
    this._loader = new THREE.TextureLoader();
    if (this.celestial) this.build();
  }

  isDiscovered(id) {
    return this.discovered.has(id);
  }

  discoveryList() {
    return CONSTELLATIONS.map((def) => ({ ...def, discovered: this.discovered.has(def.id) }));
  }

  discoveredCount() {
    return CONSTELLATIONS.filter((def) => this.discovered.has(def.id)).length;
  }

  saveDiscovered() {
    try { localStorage.setItem(this.storageKey || DISCOVER_KEY, JSON.stringify([...this.discovered])); } catch (e) { /* noop */ }
  }

  serialize() {
    return [...this.discovered];
  }

  resetToDefault() {
    this.discovered = new Set();
    this.saveDiscovered();
  }

  restore(list) {
    if (!Array.isArray(list)) {
      this.resetToDefault();
      return;
    }
    this.discovered = new Set(list.filter((id) => typeof id === 'string'));
    this.saveDiscovered();
  }

  resolveImage(name) {
    if (this.baseUrl) return this.baseUrl + name;
    try {
      return new URL('../content/sky/constellations/' + name, import.meta.url).href;
    } catch (e) {
      return './content/sky/constellations/' + name;
    }
  }

  build() {
    for (const def of CONSTELLATIONS) {
      const geo = new THREE.PlaneGeometry(1, 1);
      const material = new THREE.MeshBasicMaterial({
        transparent: true, opacity: 0, depthTest: false, depthWrite: false,
        blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, material);
      const dir = equatorialVector(def.ra, def.dec);
      mesh.position.copy(dir.clone().multiplyScalar(this.radius));
      mesh.lookAt(0, 0, 0);
      const size = 2 * this.radius * Math.tan(THREE.MathUtils.degToRad(def.span) / 2);
      mesh.scale.set(size, size, 1);
      mesh.renderOrder = 6;
      mesh.frustumCulled = false;
      this.celestial.add(mesh);
      const entry = { def, mesh, material, target: 0, hasImage: false };
      this.planes.push(entry);
      material.map = makeFallbackTexture(def.name);
      material.needsUpdate = true;
      this._loader.load(
        this.resolveImage(def.image),
        (tex) => { tex.colorSpace = THREE.SRGBColorSpace; material.map = tex; material.needsUpdate = true; entry.hasImage = true; },
        undefined,
        () => { /* usa el fallback procedural */ }
      );
    }
  }

  setTelescopeMode(on) {
    this.telescopeMode = !!on;
    if (!on) {
      for (const p of this.planes) { p.target = 0; p.material.opacity = 0; }
      this.focused = null;
    }
  }

  update(dt, aimDir, cameraFar) {
    if (!this.planes.length) return;
    const r = Math.max(60, (cameraFar || 600) * 0.8);
    if (Math.abs(r - this.radius) > 4) {
      this.radius = r;
      for (const p of this.planes) {
        const dir = equatorialVector(p.def.ra, p.def.dec);
        p.mesh.position.copy(dir.clone().multiplyScalar(r));
        const size = 2 * r * Math.tan(THREE.MathUtils.degToRad(p.def.span) / 2);
        p.mesh.scale.set(size, size, 1);
      }
    }
    let lst = 0;
    try { lst = (this.sky && this.sky.state && this.sky.state.lst) || 0; } catch (e) { lst = 0; }
    const lat = OBSERVER_LA.lat;
    let best = null;
    let bestDot = 0.9;
    for (const p of this.planes) {
      let target = 0;
      if (this.telescopeMode && aimDir) {
        const dir = equatorialToWorld(p.def.ra, p.def.dec, lat, lst);
        const above = dir.y > 0.04;
        const dot = dir.dot(aimDir);
        const cosSpan = Math.cos(THREE.MathUtils.degToRad(p.def.span) * 0.55);
        if (above && dot > cosSpan) {
          target = Math.min(1, (dot - cosSpan) / (1 - cosSpan) + 0.35);
          if (dot > bestDot) { bestDot = dot; best = p; }
        }
      }
      p.target = target;
      const k = Math.min(1, dt * 4);
      p.material.opacity += (p.target - p.material.opacity) * k;
    }
    this.focused = best ? best.def : null;

    // Descubrimiento: mantener el telescopio apuntando a una constelacion.
    const focusId = best ? best.def.id : null;
    if (focusId && focusId === this.lastFocusId) this.dwell += dt;
    else { this.dwell = 0; this.lastFocusId = focusId; }
    this.focusedDiscovered = focusId ? this.discovered.has(focusId) : false;
    if (focusId && !this.focusedDiscovered && this.dwell >= DISCOVER_TIME) {
      this.discovered.add(focusId);
      this.saveDiscovered();
      this.focusedDiscovered = true;
      if (this.onDiscover) this.onDiscover(best.def);
    }
    this.discoveryProgress = focusId ? Math.min(1, this.dwell / DISCOVER_TIME) : 0;
  }

  getFocused() {
    return this.focused;
  }

  dispose() {
    for (const p of this.planes) {
      if (this.celestial) this.celestial.remove(p.mesh);
      p.mesh.geometry.dispose();
      if (p.material.map) p.material.map.dispose();
      p.material.dispose();
    }
    this.planes = [];
  }
}
