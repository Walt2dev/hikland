// goldenAestheticDirector.js - Director de Fotografía, Luminiscencia, Secuencias Fractales Hipnóticas
// y Composición Guiada por la Proporción Áurea (φ ≈ 1.618) para Hikland.
// REGLA DE ORO: Observador puro y no invasivo. Nunca altera físicas, colisiones, controles,
// velocidades ni estados del juego. Si se desactiva, el juego se comporta 100% igual que antes.

import * as THREE from 'three';

export const PHI = 1.618033988749895;
export const INV_PHI = 1 / PHI; // ≈ 0.6180339887
export const GOLDEN_MINOR = 1 - INV_PHI; // ≈ 0.3819660113
export const GOLDEN_SHIFT = 0.5 - GOLDEN_MINOR; // ≈ 0.1180339887 (desplazamiento del centro a la línea áurea)
export const GOLDEN_ANGLE = (Math.PI * 2) / (PHI * PHI); // ≈ 2.399963 rad (137.5077°)

const STORAGE_KEY = 'hikland_golden_director_v1';
const TRAIL_SAMPLES = 48;
const ARC_COUNT = 16;
const FRACTAL_BRANCHES = 3;
const FRACTAL_NODES = ARC_COUNT * FRACTAL_BRANCHES; // 48 nodos autosimilares en 1 draw call
const SPARKLE_COUNT = 132;

const DEFAULT_CONFIG = {
  enabled: true,
  cinematicIntensity: 0.72,
  luminescenceIntensity: 0.78,
  fractalIntensity: 0.80,
  goldenRatioStrength: 0.75,
  showGoldenGuides: false,
  contemplativeMode: false
};

// Paletas armónicas por bioma/región y ciclo día-noche
const BIOME_PALETTES = {
  ensenarua: { primary: 0x5ee7ff, secondary: 0xffd166, glow: '#5ee7ff' },
  tropical_coast: { primary: 0x4ee8d8, secondary: 0xffd97d, glow: '#4ee8d8' },
  valle_sol: { primary: 0xffb84d, secondary: 0xffe28a, glow: '#ffb84d' },
  desert: { primary: 0xffae42, secondary: 0xffe082, glow: '#ffae42' },
  arua: { primary: 0x9ce8ff, secondary: 0xd9a8ff, glow: '#9ce8ff' },
  cold_plateau: { primary: 0xa6ecff, secondary: 0xd7b5ff, glow: '#a6ecff' },
  union: { primary: 0xc58bff, secondary: 0x5ee7ff, glow: '#c58bff' },
  urban_coast: { primary: 0xb985ff, secondary: 0x5ee7ff, glow: '#b985ff' },
  principado: { primary: 0xf08cff, secondary: 0xffd166, glow: '#f08cff' },
  highland: { primary: 0x8ef2c4, secondary: 0xffd97d, glow: '#8ef2c4' },
  country: { primary: 0xa6ffbd, secondary: 0xffdf80, glow: '#a6ffbd' },
  abundancia: { primary: 0x8dffb0, secondary: 0xffe484, glow: '#8dffb0' },
  muerte: { primary: 0xff9e66, secondary: 0xc58bff, glow: '#ff9e66' },
  vida: { primary: 0xffd166, secondary: 0x6ee7ff, glow: '#ffd166' },
  default: { primary: 0xffd166, secondary: 0x5ee7ff, glow: '#ffd166' }
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

function makeSparkleTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.24, 'rgba(255,248,220,0.9)');
  g.addColorStop(0.55, 'rgba(255,215,130,0.34)');
  g.addColorStop(1, 'rgba(255,215,130,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  // Destello en cruz sutil de 4 puntas
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(32, 8); ctx.lineTo(32, 56);
  ctx.moveTo(8, 32); ctx.lineTo(56, 32);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let stylesInjected = false;
function injectDirectorStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-golden-director-style';
  style.textContent = `
    #golden-director-glow {
      position: fixed; inset: 0; z-index: 88; pointer-events: none; opacity: 0;
      transition: opacity .35s ease;
      background:
        radial-gradient(ellipse at 61.8% 38.2%, rgba(255, 214, 118, .08) 0%, transparent 54%),
        radial-gradient(circle at 50% 50%, transparent 56%, rgba(255, 198, 92, .14) 100%);
      mix-blend-mode: screen;
    }
    #golden-director-guides {
      position: fixed; inset: 0; z-index: 89; pointer-events: none; display: none;
      opacity: .42;
    }
    #golden-director-guides.show { display: block; }
    #golden-director-guides svg { width: 100%; height: 100%; display: block; }
    #golden-director-panel {
      position: fixed; right: 16px; bottom: 86px; z-index: 1690;
      width: min(332px, calc(100vw - 24px));
      padding: 14px 16px 15px; border-radius: 18px;
      border: 1px solid rgba(255, 209, 102, .48);
      background: linear-gradient(155deg, rgba(14, 22, 38, .95), rgba(6, 11, 20, .96));
      box-shadow: 0 22px 60px rgba(0, 0, 0, .65), 0 0 28px rgba(255, 209, 102, .12);
      backdrop-filter: blur(12px); color: #eef4ff; pointer-events: auto;
      font-family: 'Segoe UI', system-ui, monospace;
    }
    #golden-director-panel.hidden { display: none; }
    .gd-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
    .gd-head small { display: block; color: #ffd166; font: 800 .52rem monospace; letter-spacing: .2em; }
    .gd-head h3 { margin: 2px 0 0; font-size: .92rem; color: #fff; }
    .gd-close {
      width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(255,255,255,.18);
      background: rgba(255,255,255,.06); color: #eef4ff; cursor: pointer; font-size: 1rem;
    }
    .gd-row { display: flex; flex-direction: column; gap: 4px; margin-bottom: 9px; }
    .gd-row-top { display: flex; justify-content: space-between; font: 700 .66rem monospace; color: #bfd2ee; }
    .gd-row-top b { color: #ffd166; }
    .gd-row input[type="range"] { width: 100%; accent-color: #ffd166; cursor: pointer; }
    .gd-toggles { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 10px 0 8px; }
    .gd-btn {
      padding: 7px 9px; border-radius: 10px; border: 1px solid rgba(142,172,220,.28);
      background: rgba(255,255,255,.05); color: #cfe0fb; font: 800 .58rem monospace;
      cursor: pointer; text-align: center;
    }
    .gd-btn.on { border-color: #ffd166; background: rgba(255, 209, 102, .16); color: #ffe7a3; }
    .gd-foot { display: flex; justify-content: space-between; align-items: center; font: 700 .54rem monospace; color: #88a0c2; margin-top: 6px; }
    body.photo-mode #golden-director-glow { opacity: 0 !important; }
  `;
  document.head.appendChild(style);
}

// Genera una espiral logarítmica áurea SVG limpia para la guía visual opcional (φ ≈ 1.618)
function goldenGuidesSvg() {
  const pts = [];
  const cx = 61.8;
  const cy = 61.8;
  for (let i = 0; i <= 72; i++) {
    const t = i / 12; // 6 cuartos de vuelta
    const r = 1.15 * Math.pow(PHI, t * 0.62);
    const a = t * (Math.PI / 2) + Math.PI * 0.5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <line x1="38.2" y1="0" x2="38.2" y2="100" stroke="#ffd166" stroke-width="0.16" stroke-dasharray="1.2,1.2"/>
    <line x1="61.8" y1="0" x2="61.8" y2="100" stroke="#ffd166" stroke-width="0.22"/>
    <line x1="0" y1="38.2" x2="100" y2="38.2" stroke="#ffd166" stroke-width="0.22"/>
    <line x1="0" y1="61.8" x2="100" y2="61.8" stroke="#ffd166" stroke-width="0.16" stroke-dasharray="1.2,1.2"/>
    <circle cx="61.8" cy="38.2" r="1.2" fill="none" stroke="#7dffae" stroke-width="0.28"/>
    <circle cx="38.2" cy="38.2" r="0.85" fill="none" stroke="#5ee7ff" stroke-width="0.2"/>
    <path d="${pts.join(' ')}" fill="none" stroke="#ffd166" stroke-width="0.24" opacity="0.82"/>
  </svg>`;
}

export class GoldenAestheticDirector {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.onClosePanel = options.onClosePanel || (() => {});
    this.config = this.loadConfig();

    this.group = new THREE.Group();
    this.group.name = 'hikland_golden_director';
    if (this.scene) this.scene.add(this.group);

    this.time = 0;
    this.panelOpen = false;

    // Estado observado (solo lectura respecto a las mecánicas del juego)
    this._prevPos = new THREE.Vector3();
    this._hasPrevPos = false;
    this._prevYaw = 0;
    this._lastZone = '';
    this._arrivalPulse = 0;
    this._calmTimer = 0;
    this._calmFactor = 0;
    this._smoothSpeed = 0;
    this._smoothAccel = 0;
    this._smoothTurn = 0;
    this._smoothEnergy = 0;
    this._colorPrimary = new THREE.Color(0xffd166);
    this._colorSecondary = new THREE.Color(0x5ee7ff);
    this._targetPrimary = new THREE.Color(0xffd166);
    this._targetSecondary = new THREE.Color(0x5ee7ff);

    // Memoria de curva de trayectoria para la secuencia progresiva fractal
    this._trail = [];
    for (let i = 0; i < TRAIL_SAMPLES; i++) {
      this._trail.push(new THREE.Vector3());
    }
    this._trailHead = 0;
    this._trailTimer = 0;
    this._trailInitialized = false;

    // Estado amortiguado de composición áurea de cámara (nunca muta cam.yaw/pitch ni físicas)
    this._camOffsetX = 0;
    this._camOffsetY = 0;
    this._camOffsetZ = 0;
    this._camFovDelta = 0;
    this._camRoll = 0;
    this._savedCam = {
      applied: false,
      pos: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      fov: 62
    };

    // Objetos auxiliares reutilizables (0 asignaciones por frame)
    this._mat4 = new THREE.Matrix4();
    this._pos = new THREE.Vector3();
    this._posNext = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._quat = new THREE.Quaternion();
    this._scale = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._colorTmp = new THREE.Color();
    this._camRight = new THREE.Vector3();
    this._camUp = new THREE.Vector3();
    this._camFwd = new THREE.Vector3();
    this._rollQuat = new THREE.Quaternion();

    this._initSceneFX();
    injectDirectorStyles();
    this._initDOM();
    this.syncVisibility();
  }

  loadConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...DEFAULT_CONFIG,
          ...raw,
          enabled: raw.enabled !== undefined ? !!raw.enabled : DEFAULT_CONFIG.enabled,
          cinematicIntensity: clamp(Number(raw.cinematicIntensity ?? DEFAULT_CONFIG.cinematicIntensity), 0, 1),
          luminescenceIntensity: clamp(Number(raw.luminescenceIntensity ?? DEFAULT_CONFIG.luminescenceIntensity), 0, 1),
          fractalIntensity: clamp(Number(raw.fractalIntensity ?? DEFAULT_CONFIG.fractalIntensity), 0, 1),
          goldenRatioStrength: clamp(Number(raw.goldenRatioStrength ?? DEFAULT_CONFIG.goldenRatioStrength), 0, 1),
          showGoldenGuides: !!raw.showGoldenGuides,
          contemplativeMode: !!raw.contemplativeMode
        };
      }
    } catch (e) { /* noop */ }
    return { ...DEFAULT_CONFIG };
  }

  saveConfig() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config)); } catch (e) { /* noop */ }
  }

  setConfig(patch = {}) {
    if (!patch || typeof patch !== 'object') return this.getConfig();
    if ('enabled' in patch) this.config.enabled = !!patch.enabled;
    if ('cinematicIntensity' in patch) this.config.cinematicIntensity = clamp(Number(patch.cinematicIntensity) || 0, 0, 1);
    if ('luminescenceIntensity' in patch) this.config.luminescenceIntensity = clamp(Number(patch.luminescenceIntensity) || 0, 0, 1);
    if ('fractalIntensity' in patch) this.config.fractalIntensity = clamp(Number(patch.fractalIntensity) || 0, 0, 1);
    if ('goldenRatioStrength' in patch) this.config.goldenRatioStrength = clamp(Number(patch.goldenRatioStrength) || 0, 0, 1);
    if ('showGoldenGuides' in patch) this.config.showGoldenGuides = !!patch.showGoldenGuides;
    if ('contemplativeMode' in patch) this.config.contemplativeMode = !!patch.contemplativeMode;
    this.saveConfig();
    this.syncVisibility();
    this._syncPanelUI();
    return this.getConfig();
  }

  getConfig() {
    return { ...this.config };
  }

  setEnabled(on) {
    return this.setConfig({ enabled: !!on });
  }

  toggleEnabled() {
    return this.setConfig({ enabled: !this.config.enabled });
  }

  toggleGuides(force) {
    const next = typeof force === 'boolean' ? force : !this.config.showGoldenGuides;
    return this.setConfig({ showGoldenGuides: next });
  }

  triggerArrivalPulse(strength = 1) {
    this._arrivalPulse = Math.max(this._arrivalPulse, clamp(Number(strength) || 1, 0.2, 1.4));
  }

  _initSceneFX() {
    // 1. Secuencia Progresiva A: 16 arcos luminosos idénticos escalados por φ en 1 solo InstancedMesh
    const arcGeo = new THREE.TorusGeometry(1.0, 0.032, 6, 26, Math.PI * 1.45);
    this._arcMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this._arcMesh = new THREE.InstancedMesh(arcGeo, this._arcMat, ARC_COUNT);
    this._arcMesh.frustumCulled = false;
    this._arcMesh.renderOrder = 3;
    this.group.add(this._arcMesh);

    // 2. Secuencia Fractal B: 48 nodos-prisma autosimilares siguiendo la curva fractal de filotaxis (1 draw call)
    const nodeGeo = new THREE.OctahedronGeometry(0.11, 0);
    this._nodeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this._nodeMesh = new THREE.InstancedMesh(nodeGeo, this._nodeMat, FRACTAL_NODES);
    this._nodeMesh.frustumCulled = false;
    this._nodeMesh.renderOrder = 3;
    this.group.add(this._nodeMesh);

    // 3. Campo de partículas brillantes / destellos armónicos (1 draw call GPU)
    const positions = new Float32Array(SPARKLE_COUNT * 3);
    const colors = new Float32Array(SPARKLE_COUNT * 3);
    this._sparkSeeds = [];
    for (let i = 0; i < SPARKLE_COUNT; i++) {
      // Distribución inicial en espiral de Vogel (ángulo áureo 137.5°)
      const u = (i + 0.5) / SPARKLE_COUNT;
      const r = 2.6 + Math.sqrt(u) * 24;
      const a = i * GOLDEN_ANGLE;
      const h = (Math.sin(i * PHI) * 0.5 + 0.5) * 9.5 + 0.4;
      this._sparkSeeds.push({ r, a, h, phase: i * INV_PHI, speed: 0.25 + (i % 7) * 0.07 });
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = h;
      positions[i * 3 + 2] = Math.sin(a) * r;
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 0.88;
      colors[i * 3 + 2] = 0.55;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this._sparkTex = makeSparkleTexture();
    this._sparkMat = new THREE.PointsMaterial({
      size: 0.68,
      map: this._sparkTex || null,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    this._sparkPoints = new THREE.Points(sparkGeo, this._sparkMat);
    this._sparkPoints.frustumCulled = false;
    this._sparkPoints.renderOrder = 3;
    this.group.add(this._sparkPoints);

    // 4. Luz armónica cálida/espectral reactiva (sin sombras para cero impacto de FPS)
    this._auraLight = new THREE.PointLight(0xffd166, 0, 18, 1.8);
    this.group.add(this._auraLight);
  }

  _initDOM() {
    if (typeof document === 'undefined') return;
    this._glowEl = document.createElement('div');
    this._glowEl.id = 'golden-director-glow';
    document.body.appendChild(this._glowEl);

    this._guidesEl = document.createElement('div');
    this._guidesEl.id = 'golden-director-guides';
    this._guidesEl.innerHTML = goldenGuidesSvg();
    document.body.appendChild(this._guidesEl);

    this._panelEl = document.createElement('div');
    this._panelEl.id = 'golden-director-panel';
    this._panelEl.className = 'hidden';
    this._panelEl.innerHTML = `
      <div class="gd-head">
        <div>
          <small>DIRECTOR VISUAL · φ = 1.618</small>
          <h3>Cinemática y Fractales Áureos</h3>
        </div>
        <button type="button" class="gd-close" id="gd-close" aria-label="Cerrar">×</button>
      </div>
      <div class="gd-row">
        <div class="gd-row-top"><span>Cinemática reactiva</span><b id="gd-val-cine">72%</b></div>
        <input type="range" id="gd-rng-cine" min="0" max="100" step="1" />
      </div>
      <div class="gd-row">
        <div class="gd-row-top"><span>Brillo y luminiscencia</span><b id="gd-val-lum">78%</b></div>
        <input type="range" id="gd-rng-lum" min="0" max="100" step="1" />
      </div>
      <div class="gd-row">
        <div class="gd-row-top"><span>Secuencia fractal hipnótica</span><b id="gd-val-frac">80%</b></div>
        <input type="range" id="gd-rng-frac" min="0" max="100" step="1" />
      </div>
      <div class="gd-row">
        <div class="gd-row-top"><span>Encuadre proporción áurea (φ)</span><b id="gd-val-phi">75%</b></div>
        <input type="range" id="gd-rng-phi" min="0" max="100" step="1" />
      </div>
      <div class="gd-toggles">
        <button type="button" class="gd-btn" id="gd-btn-master">Sistema: ON</button>
        <button type="button" class="gd-btn" id="gd-btn-guides">Guías φ: OFF</button>
        <button type="button" class="gd-btn" id="gd-btn-calm">Trance calmo: OFF</button>
        <button type="button" class="gd-btn" id="gd-btn-reset">Restablecer</button>
      </div>
      <div class="gd-foot">
        <span>Atajo: Alt+G · Chat: /cine</span>
        <span id="gd-telemetry">φ activo</span>
      </div>
    `;
    document.body.appendChild(this._panelEl);

    const bindSlider = (id, key) => {
      const el = this._panelEl.querySelector(id);
      if (!el) return;
      el.addEventListener('input', () => {
        this.setConfig({ [key]: Number(el.value) / 100 });
      });
    };
    bindSlider('#gd-rng-cine', 'cinematicIntensity');
    bindSlider('#gd-rng-lum', 'luminescenceIntensity');
    bindSlider('#gd-rng-frac', 'fractalIntensity');
    bindSlider('#gd-rng-phi', 'goldenRatioStrength');

    this._panelEl.querySelector('#gd-btn-master').addEventListener('click', () => this.toggleEnabled());
    this._panelEl.querySelector('#gd-btn-guides').addEventListener('click', () => this.toggleGuides());
    this._panelEl.querySelector('#gd-btn-calm').addEventListener('click', () => this.setConfig({ contemplativeMode: !this.config.contemplativeMode }));
    this._panelEl.querySelector('#gd-btn-reset').addEventListener('click', () => this.setConfig({ ...DEFAULT_CONFIG }));
    this._panelEl.querySelector('#gd-close').addEventListener('click', () => this.togglePanel(false));

    this._syncPanelUI();
  }

  _syncPanelUI() {
    if (!this._panelEl) return;
    const c = this.config;
    const setR = (rngId, valId, v) => {
      const r = this._panelEl.querySelector(rngId);
      const b = this._panelEl.querySelector(valId);
      const pct = Math.round(v * 100);
      if (r) r.value = String(pct);
      if (b) b.textContent = pct + '%';
    };
    setR('#gd-rng-cine', '#gd-val-cine', c.cinematicIntensity);
    setR('#gd-rng-lum', '#gd-val-lum', c.luminescenceIntensity);
    setR('#gd-rng-frac', '#gd-val-frac', c.fractalIntensity);
    setR('#gd-rng-phi', '#gd-val-phi', c.goldenRatioStrength);

    const bm = this._panelEl.querySelector('#gd-btn-master');
    if (bm) { bm.textContent = c.enabled ? 'Sistema: ON' : 'Sistema: OFF'; bm.classList.toggle('on', c.enabled); }
    const bg = this._panelEl.querySelector('#gd-btn-guides');
    if (bg) { bg.textContent = c.showGoldenGuides ? 'Guías φ: ON' : 'Guías φ: OFF'; bg.classList.toggle('on', c.showGoldenGuides); }
    const bc = this._panelEl.querySelector('#gd-btn-calm');
    if (bc) { bc.textContent = c.contemplativeMode ? 'Trance calmo: ON' : 'Trance calmo: OFF'; bc.classList.toggle('on', c.contemplativeMode); }
  }

  togglePanel(force) {
    if (!this._panelEl) return false;
    const next = typeof force === 'boolean' ? force : !this.panelOpen;
    this.panelOpen = next;
    this._panelEl.classList.toggle('hidden', !next);
    if (next) this._syncPanelUI();
    else this.onClosePanel();
    return next;
  }

  syncVisibility() {
    const on = !!this.config.enabled;
    this.group.visible = on;
    if (this._guidesEl) {
      this._guidesEl.classList.toggle('show', on && !!this.config.showGoldenGuides);
    }
    if (!on && this._glowEl) {
      this._glowEl.style.opacity = '0';
    }
  }

  _pickPalette(ctx) {
    const state = ctx.state || {};
    const terrain = ctx.terrain;
    let key = 'default';
    if (terrain && terrain.regionAt && Number.isFinite(ctx.focusX) && Number.isFinite(ctx.focusZ)) {
      const reg = terrain.regionAt(ctx.focusX, ctx.focusZ);
      if (reg && BIOME_PALETTES[reg.id]) key = reg.id;
      else if (reg && BIOME_PALETTES[reg.biome]) key = reg.biome;
    }
    const base = BIOME_PALETTES[key] || BIOME_PALETTES.default;
    this._targetPrimary.setHex(base.primary);
    this._targetSecondary.setHex(base.secondary);

    // Acento dorado al atardecer / aurora bioluminiscente de noche
    const dayFactor = clamp(Number(state.dayFactor ?? 0.8), 0, 1);
    if (dayFactor < 0.25) {
      this._targetPrimary.lerp(this._colorTmp.setHex(0x66e6ff), 0.35);
      this._targetSecondary.lerp(this._colorTmp.setHex(0xc58bff), 0.35);
    } else if (dayFactor < 0.55) {
      this._targetPrimary.lerp(this._colorTmp.setHex(0xffc966), 0.4);
    }
  }

  // Observa el estado actual por frame (sin modificar ninguna mecánica) y actualiza secuencias y partículas
  update(dt, ctx = {}) {
    if (!this.config.enabled) {
      if (this.group.visible) this.syncVisibility();
      return;
    }
    const step = clamp(dt || 0.016, 0.001, 0.05);
    this.time += step;

    const state = ctx.state || {};
    const player = ctx.player;
    const cam = ctx.cam;
    const fx = Number.isFinite(ctx.focusX) ? ctx.focusX : (player ? player.x : 0);
    const fy = Number.isFinite(ctx.focusY) ? ctx.focusY : (player ? player.y + 1.1 : 1.1);
    const fz = Number.isFinite(ctx.focusZ) ? ctx.focusZ : (player ? player.z : 0);

    // 1. Observación pasiva de velocidad, aceleración, giro y cambio de zona
    let instSpeed = 0;
    if (this._hasPrevPos) {
      const dist = Math.hypot(fx - this._prevPos.x, fy - this._prevPos.y, fz - this._prevPos.z);
      instSpeed = dist < 45 ? dist / step : 0;
    }
    this._prevPos.set(fx, fy, fz);
    this._hasPrevPos = true;

    const prevSmooth = this._smoothSpeed;
    this._smoothSpeed = damp(this._smoothSpeed, instSpeed, 4.2, step);
    const rawAccel = (this._smoothSpeed - prevSmooth) / step;
    this._smoothAccel = damp(this._smoothAccel, clamp(rawAccel, -24, 24), 5.0, step);

    const yaw = cam && Number.isFinite(cam.yaw) ? cam.yaw : (player ? player.yaw || 0 : 0);
    let dyaw = yaw - this._prevYaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    this._prevYaw = yaw;
    this._smoothTurn = damp(this._smoothTurn, clamp(dyaw / step, -3.5, 3.5), 5.5, step);

    const zone = String(state.currentZone || '');
    if (zone && this._lastZone && zone !== this._lastZone) {
      this._arrivalPulse = 1.0;
    }
    this._lastZone = zone;
    if (this._arrivalPulse > 0) {
      this._arrivalPulse = Math.max(0, this._arrivalPulse - step / 3.4);
    }

    const car = state.mode === 'drive' && ctx.vehicles && ctx.vehicles.active ? ctx.vehicles.active : null;
    const exoJet = !!(ctx.exoskeleton && ctx.exoskeleton.isEquipped && ctx.exoskeleton.jetFlightActive);
    const boosting = !!(exoJet || state.flyMode || (car && car.turboActive) || (car && car.flight) || state.sprinting);

    if (this._smoothSpeed < 0.85 && !boosting) {
      this._calmTimer = Math.min(8, this._calmTimer + step);
    } else {
      this._calmTimer = Math.max(0, this._calmTimer - step * 2.5);
    }
    const targetCalm = this.config.contemplativeMode
      ? clamp(0.65 + this._calmTimer * 0.15, 0, 1)
      : clamp((this._calmTimer - 1.8) / 2.6, 0, 1);
    this._calmFactor = damp(this._calmFactor, targetCalm, 2.0, step);

    const speedNorm = clamp(this._smoothSpeed / (car ? 30 : 14), 0, 1);
    const targetEnergy = clamp(speedNorm * 0.72 + (boosting ? 0.35 : 0) + this._arrivalPulse * 0.45, 0, 1.25);
    this._smoothEnergy = damp(this._smoothEnergy, targetEnergy, 3.5, step);

    this._pickPalette(ctx);
    this._colorPrimary.lerp(this._targetPrimary, Math.min(1, step * 2.2));
    this._colorSecondary.lerp(this._targetSecondary, Math.min(1, step * 2.2));

    // 2. Actualizar curva de trayectoria
    this._updateTrail(step, fx, fy, fz);

    // 3. Actualizar Secuencia Progresiva + Curva Fractal Hipnótica
    this._updateFractalSequence(fx, fy, fz, yaw, speedNorm, boosting);

    // 4. Actualizar Luminiscencia, Partículas Brillantes y Glow
    this._updateLuminescence(step, fx, fy, fz, speedNorm, boosting, state);

    // 5. Calcular objetivos suavizados de cámara áurea (se aplican en applyCameraFraming)
    this._updateCameraTargets(step, state, speedNorm, boosting, car, exoJet);

    if (this.panelOpen && this._panelEl) {
      const tel = this._panelEl.querySelector('#gd-telemetry');
      if (tel) {
        tel.textContent = `${Math.round(this._smoothSpeed * 3.6)} km/h · φ ${(this._calmFactor > 0.5 ? 'calma' : (boosting ? 'impulso' : 'flujo'))}`;
      }
    }
  }

  _updateTrail(dt, x, y, z) {
    if (!this._trailInitialized) {
      for (let i = 0; i < TRAIL_SAMPLES; i++) {
        this._trail[i].set(x, y, z);
      }
      this._trailInitialized = true;
      return;
    }
    const head = this._trail[this._trailHead];
    const d = Math.hypot(x - head.x, y - head.y, z - head.z);
    this._trailTimer += dt;
    if (d > 0.55 || this._trailTimer > 0.085) {
      this._trailTimer = 0;
      this._trailHead = (this._trailHead + 1) % TRAIL_SAMPLES;
      this._trail[this._trailHead].set(x, y, z);
    }
  }

  _sampleTrail(stepsBack, out) {
    const idx = (this._trailHead - Math.min(TRAIL_SAMPLES - 1, Math.max(0, stepsBack)) + TRAIL_SAMPLES) % TRAIL_SAMPLES;
    out.copy(this._trail[idx]);
    return out;
  }

  _updateFractalSequence(fx, fy, fz, yaw, speedNorm, boosting) {
    const fracAmt = this.config.fractalIntensity;
    const phiAmt = this.config.goldenRatioStrength;
    const visible = fracAmt > 0.02;
    this._arcMesh.visible = visible;
    this._nodeMesh.visible = visible;
    if (!visible) return;

    const tempo = (1.6 + speedNorm * 2.1 + (boosting ? 1.1 : 0)) * INV_PHI;
    const calmBlend = this._calmFactor;
    const baseOpacity = (0.14 + this._smoothEnergy * 0.24 + calmBlend * 0.16) * fracAmt;
    this._arcMat.opacity = clamp(baseOpacity, 0.06, 0.56);
    this._nodeMat.opacity = clamp((0.30 + this._smoothEnergy * 0.42 + calmBlend * 0.24) * fracAmt, 0.14, 0.88);

    // Secuencia progresiva de 16 arcos idénticos a lo largo de la curva fractal de atención
    let nodeIdx = 0;
    for (let k = 0; k < ARC_COUNT; k++) {
      const frac = k / (ARC_COUNT - 1);
      // Progresión geométrica áurea: cada módulo siguiente escala suavemente por φ^(-k * α)
      const phiScale = Math.pow(PHI, -k * (0.095 + 0.045 * phiAmt));
      // Onda hipnótica rítmica viajando por la secuencia en intervalos de φ
      const wave = 0.5 + 0.5 * Math.sin(this.time * tempo * 2.0 - k * INV_PHI * Math.PI);
      const subWave = 0.5 + 0.5 * Math.sin(this.time * tempo * PHI - k * GOLDEN_ANGLE);

      // Mezcla orgánica entre:
      // - Estela progresiva de movimiento (cuando caminas/corres/manejas/vuelas)
      // - Espiral logarítmica contemplativa en calma (envuelve suavemente alrededor sin tapar el centro)
      const trailStep = Math.round(2 + k * 2.5);
      this._sampleTrail(trailStep, this._pos);
      this._sampleTrail(Math.max(0, trailStep - 2), this._posNext);

      const spiralAngle = yaw + k * GOLDEN_ANGLE + this.time * (0.28 + 0.12 * calmBlend);
      const spiralR = 2.8 + Math.pow(PHI, k * 0.24) * (1.2 + calmBlend * 0.65);
      const calmX = fx + Math.cos(spiralAngle) * spiralR;
      const calmY = fy + 0.55 + Math.sin(this.time * INV_PHI + k * INV_PHI) * (0.65 + frac * 1.15) + frac * 1.8;
      const calmZ = fz + Math.sin(spiralAngle) * spiralR;

      // En movimiento, desplazamos ligeramente en espiral fractal alrededor de la estela para crear túnel hipnótico
      const wakeA = k * GOLDEN_ANGLE + this.time * tempo;
      const wakeOff = (0.35 + frac * 1.65) * (0.4 + 0.6 * phiAmt);
      const moveX = this._pos.x + Math.cos(wakeA) * wakeOff;
      const moveY = this._pos.y + 0.45 + Math.sin(wakeA * INV_PHI) * (0.32 + frac * 0.7) + frac * 0.55;
      const moveZ = this._pos.z + Math.sin(wakeA) * wakeOff;

      const mixCalm = clamp(calmBlend * 0.92 + (1 - speedNorm) * 0.35, 0, 1);
      this._pos.set(
        moveX + (calmX - moveX) * mixCalm,
        moveY + (calmY - moveY) * mixCalm,
        moveZ + (calmZ - moveZ) * mixCalm
      );

      // Orientación suave alineada a la curva + giro por ángulo áureo progresivo
      this._dir.subVectors(this._posNext, this._pos);
      const dirLen = this._dir.length();
      const rotY = dirLen > 0.05 ? Math.atan2(this._dir.x, this._dir.z) : (spiralAngle + Math.PI * 0.5);
      const spin = this.time * (0.45 * INV_PHI) + k * GOLDEN_ANGLE;
      this._euler.set(Math.sin(spin * 0.5) * 0.35, rotY, spin);
      this._quat.setFromEuler(this._euler);

      const rArc = (1.35 + 0.55 * speedNorm + 0.35 * this._arrivalPulse) * phiScale * (0.86 + wave * 0.28);
      this._scale.set(rArc, rArc, rArc);
      this._mat4.compose(this._pos, this._quat, this._scale);
      this._arcMesh.setMatrixAt(k, this._mat4);

      this._colorTmp.copy(this._colorPrimary).lerp(this._colorSecondary, frac * 0.65 + wave * 0.35);
      this._colorTmp.multiplyScalar(0.55 + wave * 0.55);
      this._arcMesh.setColorAt(k, this._colorTmp);

      // Ramificación fractal autosimilar (3 nodos satélites en proporción 1/φ alrededor de cada arco)
      for (let b = 0; b < FRACTAL_BRANCHES; b++) {
        const ba = spin + b * ((Math.PI * 2) / FRACTAL_BRANCHES) + k * GOLDEN_ANGLE;
        const br = rArc * (0.95 + subWave * 0.32);
        const nx = this._pos.x + Math.cos(ba) * br;
        const ny = this._pos.y + Math.sin(ba * INV_PHI) * (rArc * 0.55);
        const nz = this._pos.z + Math.sin(ba) * br;
        const ns = (0.72 + wave * 0.65) * phiScale * (1 - b * 0.16);
        this._euler.set(this.time + k, ba, this.time * INV_PHI + b);
        this._quat.setFromEuler(this._euler);
        this._scale.set(ns, ns * PHI, ns);
        this._mat4.compose(this._posNext.set(nx, ny, nz), this._quat, this._scale);
        this._nodeMesh.setMatrixAt(nodeIdx, this._mat4);

        this._colorTmp.copy(this._colorSecondary).lerp(this._colorPrimary, (b / FRACTAL_BRANCHES) * 0.5 + subWave * 0.5);
        this._colorTmp.multiplyScalar(0.65 + subWave * 0.6);
        this._nodeMesh.setColorAt(nodeIdx, this._colorTmp);
        nodeIdx++;
      }
    }

    this._arcMesh.instanceMatrix.needsUpdate = true;
    if (this._arcMesh.instanceColor) this._arcMesh.instanceColor.needsUpdate = true;
    this._nodeMesh.instanceMatrix.needsUpdate = true;
    if (this._nodeMesh.instanceColor) this._nodeMesh.instanceColor.needsUpdate = true;
  }

  _updateLuminescence(dt, fx, fy, fz, speedNorm, boosting, state) {
    const lum = this.config.luminescenceIntensity;
    this._sparkPoints.visible = lum > 0.02;
    this._auraLight.visible = lum > 0.02;
    if (lum <= 0.02) {
      if (this._glowEl) this._glowEl.style.opacity = '0';
      return;
    }

    // Partículas brillantes en espiral áurea reactivas a velocidad y entorno
    const posAttr = this._sparkPoints.geometry.getAttribute('position');
    const colAttr = this._sparkPoints.geometry.getAttribute('color');
    const pArr = posAttr.array;
    const cArr = colAttr.array;
    const driftSpeed = 0.22 + speedNorm * 0.65 + (boosting ? 0.55 : 0);

    for (let i = 0; i < SPARKLE_COUNT; i++) {
      const s = this._sparkSeeds[i];
      const ang = s.a + this.time * s.speed * driftSpeed * INV_PHI;
      const rad = s.r * (0.78 + 0.22 * Math.sin(this.time * 0.55 + s.phase));
      const height = s.h + Math.sin(this.time * (0.9 + s.speed) + s.phase * PHI) * 1.15;
      pArr[i * 3] = fx + Math.cos(ang) * rad;
      pArr[i * 3 + 1] = fy - 0.6 + height;
      pArr[i * 3 + 2] = fz + Math.sin(ang) * rad;

      const twinkle = 0.45 + 0.55 * Math.sin(this.time * (2.6 + s.speed * 3) + s.phase * 7);
      const mix = (i % 3 === 0) ? 0.85 : 0.22;
      this._colorTmp.copy(this._colorPrimary).lerp(this._colorSecondary, mix);
      const bright = (0.55 + twinkle * 0.55 + this._arrivalPulse * 0.4) * lum;
      cArr[i * 3] = clamp(this._colorTmp.r * bright, 0, 1);
      cArr[i * 3 + 1] = clamp(this._colorTmp.g * bright, 0, 1);
      cArr[i * 3 + 2] = clamp(this._colorTmp.b * bright, 0, 1);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this._sparkMat.size = (0.48 + 0.32 * lum + 0.22 * this._smoothEnergy);
    this._sparkMat.opacity = clamp((0.35 + 0.48 * lum + 0.16 * this._arrivalPulse), 0, 0.92);

    // Luz armónica reactiva siguiendo al sujeto sin sombras
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 2.2) + 0.08 * Math.sin(this.time * 2.2 * PHI);
    this._auraLight.color.copy(this._colorPrimary);
    this._auraLight.position.set(fx, fy + 2.1, fz);
    this._auraLight.intensity = (0.55 + this._smoothEnergy * 1.15 + this._arrivalPulse * 1.1) * lum * pulse;

    // Brillo periférico ultra sutil en pantalla (dopamina visual sin restar legibilidad)
    if (this._glowEl) {
      const sheen = (0.14 + this._smoothEnergy * 0.36 + this._arrivalPulse * 0.45) * lum;
      this._glowEl.style.opacity = state.photoMode ? '0' : String(clamp(sheen, 0, 0.68).toFixed(3));
    }
  }

  _updateCameraTargets(dt, state, speedNorm, boosting, car, exoJet) {
    const cine = this.config.cinematicIntensity;
    const phi = this.config.goldenRatioStrength;
    // Cede por completo en modos de precisión (telescopio, foto, apuntar, primera persona)
    const manualPrecision = !!(state.telescopeMode || state.photoMode || state.aiming || state.firstPerson || state.mode === 'talk');
    if (manualPrecision || (cine <= 0.01 && phi <= 0.01)) {
      this._camOffsetX = damp(this._camOffsetX, 0, 8, dt);
      this._camOffsetY = damp(this._camOffsetY, 0, 8, dt);
      this._camOffsetZ = damp(this._camOffsetZ, 0, 8, dt);
      this._camFovDelta = damp(this._camFovDelta, 0, 8, dt);
      this._camRoll = damp(this._camRoll, 0, 8, dt);
      return;
    }

    // 1. Desplazamiento lateral guiado por φ (ubica el sujeto hacia la línea áurea 0.382 / 0.618)
    // Se inclina suavemente hacia el lado del giro o respira de forma armónica en calma
    const basePhiBias = GOLDEN_SHIFT * 4.2 * phi; // ~0.50 m sutil en 3ª persona
    const turnLead = clamp(this._smoothTurn * 0.42, -0.75, 0.75) * cine;
    const breathX = Math.sin(this.time * (0.45 * INV_PHI)) * 0.22 * this._calmFactor * phi;
    const targetX = basePhiBias + turnLead + breathX;

    // 2. Elevación de horizonte áureo + suave ascenso panorámico al entrar a una zona nueva
    const horizonLift = (GOLDEN_SHIFT * 1.65 * phi) + (this._arrivalPulse * 0.52 * cine) + (exoJet ? 0.35 * cine : 0);
    const breathY = Math.sin(this.time * (0.45 / PHI)) * 0.12 * this._calmFactor * phi;
    const targetY = horizonLift + breathY;

    // 3. Profundidad reactiva (ligero retroceso cinemático al acelerar o entrar a bioma)
    const targetZ = (speedNorm * 0.65 + (boosting ? 0.55 : 0) + this._arrivalPulse * 0.85) * cine;

    // 4. FOV dinámico suave (respiración en calma, apertura heroica en velocidad/jet/llegada)
    const accelBoost = clamp(this._smoothAccel * 0.16, -1.5, 3.2);
    const targetFov = (speedNorm * 4.2 + (boosting ? 3.2 : 0) + accelBoost + this._arrivalPulse * 2.8 - this._calmFactor * 1.8) * cine;

    // 5. Inclinación sutil en giros (banking suave tipo cine, máximo ~2.4°)
    const targetRoll = clamp(-this._smoothTurn * 0.018 * (0.4 + speedNorm), -0.042, 0.042) * cine;

    this._camOffsetX = damp(this._camOffsetX, targetX, 3.2, dt);
    this._camOffsetY = damp(this._camOffsetY, targetY, 3.0, dt);
    this._camOffsetZ = damp(this._camOffsetZ, targetZ, 2.8, dt);
    this._camFovDelta = damp(this._camFovDelta, targetFov, 3.6, dt);
    this._camRoll = damp(this._camRoll, targetRoll, 4.4, dt);
  }

  // Aplica composición áurea SOLO justo antes de render() y restoreCamera() la revierte justo después
  applyCameraFraming(camera) {
    this._savedCam.applied = false;
    if (!this.config.enabled || !camera) return;
    const hasEffect =
      Math.abs(this._camOffsetX) > 1e-4 ||
      Math.abs(this._camOffsetY) > 1e-4 ||
      Math.abs(this._camOffsetZ) > 1e-4 ||
      Math.abs(this._camFovDelta) > 1e-3 ||
      Math.abs(this._camRoll) > 1e-4;
    if (!hasEffect) return;

    this._savedCam.applied = true;
    this._savedCam.pos.copy(camera.position);
    this._savedCam.quat.copy(camera.quaternion);
    this._savedCam.fov = camera.fov;

    // Extraer ejes locales de la cámara
    camera.updateMatrixWorld();
    this._camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    this._camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    this._camFwd.setFromMatrixColumn(camera.matrixWorld, 2).normalize(); // apunta hacia atrás de la cámara

    camera.position.addScaledVector(this._camRight, this._camOffsetX);
    camera.position.addScaledVector(this._camUp, this._camOffsetY);
    camera.position.addScaledVector(this._camFwd, this._camOffsetZ);

    if (Math.abs(this._camRoll) > 1e-4) {
      this._rollQuat.setFromAxisAngle(this._camFwd, this._camRoll);
      camera.quaternion.premultiply(this._rollQuat);
    }
    const nextFov = clamp(camera.fov + this._camFovDelta, 32, 102);
    if (Math.abs(nextFov - camera.fov) > 0.01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  restoreCamera(camera) {
    if (!this._savedCam.applied || !camera) return;
    camera.position.copy(this._savedCam.pos);
    camera.quaternion.copy(this._savedCam.quat);
    if (camera.fov !== this._savedCam.fov) {
      camera.fov = this._savedCam.fov;
      camera.updateProjectionMatrix();
    }
    this._savedCam.applied = false;
  }

  getTelemetry() {
    return {
      phi: PHI,
      enabled: this.config.enabled,
      speed: Number(this._smoothSpeed.toFixed(2)),
      calmFactor: Number(this._calmFactor.toFixed(2)),
      arrivalPulse: Number(this._arrivalPulse.toFixed(2)),
      camOffset: [
        Number(this._camOffsetX.toFixed(3)),
        Number(this._camOffsetY.toFixed(3)),
        Number(this._camOffsetZ.toFixed(3))
      ],
      fovDelta: Number(this._camFovDelta.toFixed(2)),
      arcCount: ARC_COUNT,
      fractalNodes: FRACTAL_NODES,
      sparkles: SPARKLE_COUNT
    };
  }

  dispose() {
    if (this._glowEl && this._glowEl.parentNode) this._glowEl.parentNode.removeChild(this._glowEl);
    if (this._guidesEl && this._guidesEl.parentNode) this._guidesEl.parentNode.removeChild(this._guidesEl);
    if (this._panelEl && this._panelEl.parentNode) this._panelEl.parentNode.removeChild(this._panelEl);
    this.group.traverse((ch) => {
      if (ch.geometry && ch.geometry.dispose) ch.geometry.dispose();
      if (ch.material && ch.material.dispose) ch.material.dispose();
    });
    if (this._sparkTex) this._sparkTex.dispose();
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
