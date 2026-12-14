// goldenAestheticDirector.js - Director de Fotografía y Composición Guiada por la Proporción Áurea (φ ≈ 1.618).
// Versión limpia de alto rendimiento: sin anillos semitransparentes, sin prismas ni destellos alrededor del personaje.
// Observador puro y no invasivo: nunca altera físicas, colisiones, controles, velocidades ni estados del juego.

import * as THREE from 'three';

export const PHI = 1.618033988749895;
export const INV_PHI = 1 / PHI; // ≈ 0.6180339887
export const GOLDEN_MINOR = 1 - INV_PHI; // ≈ 0.3819660113
export const GOLDEN_SHIFT = 0.5 - GOLDEN_MINOR; // ≈ 0.1180339887
export const GOLDEN_ANGLE = (Math.PI * 2) / (PHI * PHI); // ≈ 2.399963 rad

const STORAGE_KEY = 'hikland_golden_director_v2';

const DEFAULT_CONFIG = {
  enabled: true,
  cinematicIntensity: 0.65,
  luminescenceIntensity: 0,
  fractalIntensity: 0,
  goldenRatioStrength: 0.7,
  showGoldenGuides: false,
  contemplativeMode: false
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

let stylesInjected = false;
function injectDirectorStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-golden-director-style';
  style.textContent = `
    #golden-director-guides {
      position: fixed; inset: 0; z-index: 89; pointer-events: none; display: none;
      opacity: .42;
    }
    #golden-director-guides.show { display: block; }
    #golden-director-guides svg { width: 100%; height: 100%; display: block; }
    #golden-director-panel {
      position: fixed; right: 16px; bottom: 86px; z-index: 1690;
      width: min(320px, calc(100vw - 24px));
      padding: 14px 16px 15px; border-radius: 18px;
      border: 1px solid rgba(255, 209, 102, .48);
      background: linear-gradient(155deg, rgba(14, 22, 38, .95), rgba(6, 11, 20, .96));
      box-shadow: 0 22px 60px rgba(0, 0, 0, .65);
      backdrop-filter: blur(10px); color: #eef4ff; pointer-events: auto;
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
  `;
  document.head.appendChild(style);
}

function goldenGuidesSvg() {
  const pts = [];
  const cx = 61.8;
  const cy = 61.8;
  for (let i = 0; i <= 72; i++) {
    const t = i / 12;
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

    // Auxiliares reutilizables (0 asignaciones por frame)
    this._camRight = new THREE.Vector3();
    this._camUp = new THREE.Vector3();
    this._camFwd = new THREE.Vector3();
    this._rollQuat = new THREE.Quaternion();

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
          luminescenceIntensity: 0,
          fractalIntensity: 0,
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
    if ('goldenRatioStrength' in patch) this.config.goldenRatioStrength = clamp(Number(patch.goldenRatioStrength) || 0, 0, 1);
    if ('showGoldenGuides' in patch) this.config.showGoldenGuides = !!patch.showGoldenGuides;
    if ('contemplativeMode' in patch) this.config.contemplativeMode = !!patch.contemplativeMode;
    this.config.luminescenceIntensity = 0;
    this.config.fractalIntensity = 0;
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

  _initDOM() {
    if (typeof document === 'undefined') return;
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
          <h3>Cámara y Encuadre Áureo</h3>
        </div>
        <button type="button" class="gd-close" id="gd-close" aria-label="Cerrar">×</button>
      </div>
      <div class="gd-row">
        <div class="gd-row-top"><span>Cinemática reactiva</span><b id="gd-val-cine">65%</b></div>
        <input type="range" id="gd-rng-cine" min="0" max="100" step="1" />
      </div>
      <div class="gd-row">
        <div class="gd-row-top"><span>Encuadre proporción áurea (φ)</span><b id="gd-val-phi">70%</b></div>
        <input type="range" id="gd-rng-phi" min="0" max="100" step="1" />
      </div>
      <div class="gd-toggles">
        <button type="button" class="gd-btn" id="gd-btn-master">Sistema: ON</button>
        <button type="button" class="gd-btn" id="gd-btn-guides">Guías φ: OFF</button>
        <button type="button" class="gd-btn" id="gd-btn-calm">Modo calmo: OFF</button>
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
    setR('#gd-rng-phi', '#gd-val-phi', c.goldenRatioStrength);

    const bm = this._panelEl.querySelector('#gd-btn-master');
    if (bm) { bm.textContent = c.enabled ? 'Sistema: ON' : 'Sistema: OFF'; bm.classList.toggle('on', c.enabled); }
    const bg = this._panelEl.querySelector('#gd-btn-guides');
    if (bg) { bg.textContent = c.showGoldenGuides ? 'Guías φ: ON' : 'Guías φ: OFF'; bg.classList.toggle('on', c.showGoldenGuides); }
    const bc = this._panelEl.querySelector('#gd-btn-calm');
    if (bc) { bc.textContent = c.contemplativeMode ? 'Modo calmo: ON' : 'Modo calmo: OFF'; bc.classList.toggle('on', c.contemplativeMode); }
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
    if (this._guidesEl) {
      this._guidesEl.classList.toggle('show', on && !!this.config.showGoldenGuides);
    }
  }

  // Observa el estado actual por frame (sin crear geometría ni partículas) y actualiza solo la cámara áurea
  update(dt, ctx = {}) {
    if (!this.config.enabled) return;
    const step = clamp(dt || 0.016, 0.001, 0.05);
    this.time += step;

    const state = ctx.state || {};
    const player = ctx.player;
    const cam = ctx.cam;
    const fx = Number.isFinite(ctx.focusX) ? ctx.focusX : (player ? player.x : 0);
    const fy = Number.isFinite(ctx.focusY) ? ctx.focusY : (player ? player.y + 1.1 : 1.1);
    const fz = Number.isFinite(ctx.focusZ) ? ctx.focusZ : (player ? player.z : 0);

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
    this._updateCameraTargets(step, state, speedNorm, boosting, car, exoJet);

    if (this.panelOpen && this._panelEl) {
      const tel = this._panelEl.querySelector('#gd-telemetry');
      if (tel) {
        tel.textContent = `${Math.round(this._smoothSpeed * 3.6)} km/h · φ ${(this._calmFactor > 0.5 ? 'calma' : (boosting ? 'impulso' : 'flujo'))}`;
      }
    }
  }

  _updateCameraTargets(dt, state, speedNorm, boosting, car, exoJet) {
    const cine = this.config.cinematicIntensity;
    const phi = this.config.goldenRatioStrength;
    const manualPrecision = !!(state.telescopeMode || state.photoMode || state.aiming || state.firstPerson || state.mode === 'talk');
    if (manualPrecision || (cine <= 0.01 && phi <= 0.01)) {
      this._camOffsetX = damp(this._camOffsetX, 0, 8, dt);
      this._camOffsetY = damp(this._camOffsetY, 0, 8, dt);
      this._camOffsetZ = damp(this._camOffsetZ, 0, 8, dt);
      this._camFovDelta = damp(this._camFovDelta, 0, 8, dt);
      this._camRoll = damp(this._camRoll, 0, 8, dt);
      return;
    }

    const basePhiBias = GOLDEN_SHIFT * 4.2 * phi;
    const turnLead = clamp(this._smoothTurn * 0.42, -0.75, 0.75) * cine;
    const breathX = Math.sin(this.time * (0.45 * INV_PHI)) * 0.22 * this._calmFactor * phi;
    const targetX = basePhiBias + turnLead + breathX;

    const horizonLift = (GOLDEN_SHIFT * 1.65 * phi) + (this._arrivalPulse * 0.52 * cine) + (exoJet ? 0.35 * cine : 0);
    const breathY = Math.sin(this.time * (0.45 / PHI)) * 0.12 * this._calmFactor * phi;
    const targetY = horizonLift + breathY;

    const targetZ = (speedNorm * 0.65 + (boosting ? 0.55 : 0) + this._arrivalPulse * 0.85) * cine;
    const accelBoost = clamp(this._smoothAccel * 0.16, -1.5, 3.2);
    const targetFov = (speedNorm * 4.2 + (boosting ? 3.2 : 0) + accelBoost + this._arrivalPulse * 2.8 - this._calmFactor * 1.8) * cine;
    const targetRoll = clamp(-this._smoothTurn * 0.018 * (0.4 + speedNorm), -0.042, 0.042) * cine;

    this._camOffsetX = damp(this._camOffsetX, targetX, 3.2, dt);
    this._camOffsetY = damp(this._camOffsetY, targetY, 3.0, dt);
    this._camOffsetZ = damp(this._camOffsetZ, targetZ, 2.8, dt);
    this._camFovDelta = damp(this._camFovDelta, targetFov, 3.6, dt);
    this._camRoll = damp(this._camRoll, targetRoll, 4.4, dt);
  }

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

    camera.updateMatrixWorld();
    this._camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    this._camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    this._camFwd.setFromMatrixColumn(camera.matrixWorld, 2).normalize();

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
      arcCount: 0,
      fractalNodes: 0,
      sparkles: 0
    };
  }

  dispose() {
    if (this._guidesEl && this._guidesEl.parentNode) this._guidesEl.parentNode.removeChild(this._guidesEl);
    if (this._panelEl && this._panelEl.parentNode) this._panelEl.parentNode.removeChild(this._panelEl);
  }
}
