// momentsOfWonder.js - "Moments of Wonder": pequeñas cinemáticas emocionales (Dopamine Reward Loop,
// Peak-End Rule, Variable Reward y Zeigarnik Effect) reservadas para logros significativos.
// Cero PNGs, cero backdrop-filter, audio 100% procedural WebAudio.

const STORAGE_KEY = 'hikland_moments_of_wonder_v1';

const VARIABLE_REWARDS = [
  { tag: 'SUSURRO DE MIZTLI', text: '“Cada luz que enciendes le devuelve un segundo a la ciudad dormida.”' },
  { tag: 'MEMORIA DEL CIELO', text: 'Por un instante, el horizonte refleja un cielo de hace mil años.' },
  { tag: 'ECO DEL VALLE', text: 'Una campana lejana responde desde la costa en honor a tu avance.' },
  { tag: 'SEÑAL DEL ANILLO', text: 'El zumbido metálico se vuelve acorde; algo antiguo te reconoce.' },
  { tag: 'RECUERDO ROBADO', text: 'Las sombras en la plaza por fin se mueven una fracción de grado.' }
];

function loadSeen() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) {
    return new Set();
  }
}

function saveSeen(seen) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(seen)));
  } catch (e) { /* noop */ }
}

function playWonderChord(step = 1, isFinal = false) {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const base = isFinal ? 261.63 : 220 * Math.pow(1.06, Math.min(10, step));
    const ratios = isFinal ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.25, 1.5, 2];
    ratios.forEach((r, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t0 = now + idx * 0.14;
      osc.frequency.setValueAtTime(base * r, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.08 / ratios.length, t0 + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 3.1);
    });
    setTimeout(() => { try { ctx.close(); } catch (e) { /* noop */ } }, 3600);
  } catch (e) { /* audio bloqueado hasta interacción */ }
}

export class MomentsOfWonder {
  constructor() {
    this.seen = loadSeen();
    this.active = false;
    this._timer = null;
    this._el = null;
    this._lastHaloCompleted = null;
  }

  _ensureOverlay() {
    if (this._el || typeof document === 'undefined') return this._el;
    const wrap = document.createElement('div');
    wrap.id = 'hk-wonder-overlay';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:19000;pointer-events:none;opacity:0;transition:opacity 0.55s ease;display:flex;flex-direction:column;justify-content:space-between;font-family:system-ui,sans-serif;';
    wrap.innerHTML = `
      <div class="hw-bar-top" style="height:11vh;background:linear-gradient(180deg,rgba(4,7,14,.96),rgba(4,7,14,.82));transform:translateY(-100%);transition:transform .55s ease;"></div>
      <div class="hw-center" style="text-align:center;padding:0 24px;color:#fff7e6;text-shadow:0 4px 24px rgba(0,0,0,.9);pointer-events:auto;">
        <div class="hw-kicker" style="font:800 11px monospace;letter-spacing:.26em;color:#5ee7ff;margin-bottom:8px;"></div>
        <div class="hw-visual" style="margin:0 auto 12px;display:flex;justify-content:center;"></div>
        <h2 class="hw-title" style="margin:0 0 8px;font-size:clamp(1.4rem,3vw,2.2rem);font-weight:800;color:#ffe6b0;"></h2>
        <p class="hw-reward" style="margin:0 auto 8px;max-width:520px;font-size:.96rem;line-height:1.45;color:#eef4ff;opacity:.95;"></p>
        <div class="hw-hook" style="font:700 12px monospace;letter-spacing:.08em;color:#7dffae;margin-top:8px;"></div>
        <button type="button" class="hw-skip" style="margin-top:16px;padding:6px 14px;border-radius:99px;border:1px solid rgba(255,255,255,.3);background:rgba(10,16,28,.7);color:#cbd5e1;font:700 11px monospace;cursor:pointer;">Continuar (Espacio)</button>
      </div>
      <div class="hw-bar-bot" style="height:11vh;background:linear-gradient(0deg,rgba(4,7,14,.96),rgba(4,7,14,.82));transform:translateY(100%);transition:transform .55s ease;"></div>
    `;
    wrap.querySelector('.hw-skip').addEventListener('click', () => this.close());
    document.body.appendChild(wrap);
    this._el = wrap;
    return wrap;
  }

  _buildRingSvg(completed, total) {
    const n = Math.max(1, Number(total) || 10);
    const done = Math.max(0, Math.min(n, Number(completed) || 0));
    const ratio = done / n;
    const spinSec = Math.max(6, 26 - ratio * 18).toFixed(1);
    const cx = 110, cy = 110, r = 82;
    const segs = [];
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2 + 0.04;
      const a1 = -Math.PI / 2 + ((i + 1) / n) * Math.PI * 2 - 0.04;
      const x1 = cx + Math.cos(a0) * r, y1 = cy + Math.sin(a0) * r;
      const x2 = cx + Math.cos(a1) * r, y2 = cy + Math.sin(a1) * r;
      const lit = i < done;
      const isNew = i === done - 1;
      const color = isNew ? '#67f2ff' : (lit ? '#00b8ff' : 'rgba(255,255,255,0.16)');
      const width = isNew ? 14 : (lit ? 10 : 7);
      segs.push(`<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${isNew ? ' style="filter:drop-shadow(0 0 10px #2adfff)"' : ''}/>`);
    }
    return `<style>@keyframes hkRingSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}</style>
    <div style="position:relative;width:220px;height:220px;">
      <svg width="220" height="220" viewBox="0 0 220 220" aria-label="Anillo gigante" style="animation:hkRingSpin ${spinSec}s linear infinite;filter:drop-shadow(0 0 16px rgba(0,184,255,${(0.2 + ratio * 0.55).toFixed(2)}));">
        <circle cx="${cx}" cy="${cy}" r="62" fill="rgba(6,22,42,0.7)" stroke="rgba(42,223,255,0.35)" stroke-width="2"/>
        ${segs.join('')}
      </svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;">
        <div style="color:#67f2ff;font:900 28px monospace;text-shadow:0 0 14px #00b8ff;">${done}/${n}</div>
        <div style="color:#bfefff;font:800 10px monospace;letter-spacing:.14em;">AZUL · EN GIRO</div>
      </div>
    </div>`;
  }

  _show({ key, kicker, title, visualHtml = '', rewardTag = '', rewardText = '', hook = '', duration = 5600, chordStep = 1, isFinal = false }) {
    const el = this._ensureOverlay();
    if (!el) return;
    if (key) {
      this.seen.add(key);
      saveSeen(this.seen);
    }
    this.active = true;
    el.querySelector('.hw-kicker').textContent = kicker || 'MOMENT OF WONDER';
    el.querySelector('.hw-visual').innerHTML = visualHtml;
    el.querySelector('.hw-title').textContent = title || '';
    el.querySelector('.hw-reward').innerHTML = rewardTag ? `<b style="color:#ffd166;">${rewardTag}:</b> ${rewardText}` : rewardText;
    el.querySelector('.hw-hook').textContent = hook || '';
    el.style.pointerEvents = 'auto';
    el.style.opacity = '1';
    el.querySelector('.hw-bar-top').style.transform = 'translateY(0)';
    el.querySelector('.hw-bar-bot').style.transform = 'translateY(0)';
    playWonderChord(chordStep, isFinal);
    if (this._timer) clearTimeout(this._timer);
    this._timer = setTimeout(() => this.close(), duration);
  }

  close() {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    this.active = false;
    if (!this._el) return;
    this._el.style.opacity = '0';
    this._el.style.pointerEvents = 'none';
    this._el.querySelector('.hw-bar-top').style.transform = 'translateY(-100%)';
    this._el.querySelector('.hw-bar-bot').style.transform = 'translateY(100%)';
  }

  // PRIMER MOMENT OF WONDER: levantar la vista al cielo cuando el reloj detenido en 06:55 vuelve a avanzar.
  triggerSkyAwakening() {
    const key = 'wonder_sky_0655';
    if (this.seen.has(key)) return false;
    const visualHtml = `<div style="font:900 44px monospace;letter-spacing:.12em;color:#ffd166;text-shadow:0 0 28px rgba(255,209,102,.7);">06:55 <span style="color:#5ee7ff;">→</span> 06:56</div>`;
    this._show({
      key,
      kicker: 'PRIMER MOMENT OF WONDER · EL CIELO DESPIERTA',
      title: 'El tiempo vuelve a avanzar',
      visualHtml,
      rewardTag: 'MIZTLI',
      rewardText: '“Lo viste… el sol llevaba esperando que alguien levantara la mirada.”',
      hook: 'MISTERIO PENDIENTE: ¿Quién detuvo el reloj a las 06:55?',
      duration: 6200,
      chordStep: 1
    });
    return true;
  }

  // CINEMÁTICA DEL ANILLO GIGANTE: se enciende una luz nueva cada vez que completas una misión.
  checkRingProgress(completed, total) {
    const done = Number(completed) || 0;
    const tot = Math.max(1, Number(total) || 10);
    if (this._lastHaloCompleted === null) {
      this._lastHaloCompleted = done;
      return false;
    }
    if (done <= this._lastHaloCompleted) {
      this._lastHaloCompleted = done;
      return false;
    }
    this._lastHaloCompleted = done;
    const key = `wonder_ring_${done}_${tot}`;
    if (this.seen.has(key)) return false;

    const isFinal = done >= tot;
    const rw = VARIABLE_REWARDS[done % VARIABLE_REWARDS.length];
    const left = Math.max(0, tot - done);
    this._show({
      key,
      kicker: isFinal ? 'ANILLO DEL PRINCIPADO · RUMBO A ESPIGA' : 'ANILLO DEL PRINCIPADO · LUZ AZUL ACTIVADA',
      title: isFinal ? 'El anillo gira por completo hacia Espiga' : `Luz azul ${done} de ${tot} · el anillo acelera`,
      visualHtml: this._buildRingSvg(done, tot),
      rewardTag: rw.tag,
      rewardText: rw.text,
      hook: isFinal
        ? 'Hikland ya puede viajar hacia las dos estrellas de Espiga para compartir comercio con las civilizaciones vecinas.'
        : `Faltan ${left} ${left === 1 ? 'luz' : 'luces'} para viajar hacia Espiga y compartir comercio con sus 2 estrellas.`,
      duration: isFinal ? 7600 : 6000,
      chordStep: done,
      isFinal
    });
    return true;
  }
}
