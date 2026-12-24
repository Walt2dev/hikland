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

function playWonderChord(step = 1, isFinal = false, isRingCinema = false) {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const base = isFinal ? 261.63 : 220 * Math.pow(1.06, Math.min(10, step));

    // Hilo de tensión previo (zumbido grave de anticipación antes del destello azul)
    if (isRingCinema) {
      const hum = ctx.createOscillator();
      const humGain = ctx.createGain();
      hum.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(90, now);
      lp.frequency.exponentialRampToValueAtTime(340, now + 1.85);
      hum.frequency.setValueAtTime(55, now);
      hum.frequency.exponentialRampToValueAtTime(110, now + 1.85);
      humGain.gain.setValueAtTime(0.0001, now);
      humGain.gain.linearRampToValueAtTime(0.055, now + 1.75);
      humGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      hum.connect(lp);
      lp.connect(humGain);
      humGain.connect(ctx.destination);
      hum.start(now);
      hum.stop(now + 2.6);
    }

    const releaseOffset = isRingCinema ? 1.85 : 0;
    const ratios = isFinal ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.25, 1.5, 2];
    ratios.forEach((r, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t0 = now + releaseOffset + idx * 0.14;
      osc.frequency.setValueAtTime(base * r, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09 / ratios.length, t0 + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 3.2);
    });
    setTimeout(() => { try { ctx.close(); } catch (e) { /* noop */ } }, 5600);
  } catch (e) { /* audio bloqueado hasta interacción */ }
}

// Exportado para mostrar el anillo 2D SVG dentro del menú de Pausa desde cualquier lugar.
export function buildRingProgressSvg(completed, total, sizePx = 88) {
  const n = Math.max(1, Number(total) || 10);
  const done = Math.max(0, Math.min(n, Number(completed) || 0));
  const ratio = done / n;
  const spinSec = done > 0 ? Math.max(6, 26 - ratio * 18).toFixed(1) : '0';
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
    segs.push(`<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`);
  }
  const anim = done > 0 ? `animation:hkRingSpin ${spinSec}s linear infinite;` : '';
  return `<style>@keyframes hkRingSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}</style>
  <div style="position:relative;width:${sizePx}px;height:${sizePx}px;flex:0 0 ${sizePx}px;">
    <svg width="${sizePx}" height="${sizePx}" viewBox="0 0 220 220" aria-label="Anillo del Principado" style="${anim}filter:drop-shadow(0 0 8px rgba(0,184,255,${(0.18 + ratio * 0.55).toFixed(2)}));">
      <circle cx="${cx}" cy="${cy}" r="62" fill="rgba(6,22,42,0.75)" stroke="rgba(42,223,255,0.35)" stroke-width="2"/>
      ${segs.join('')}
    </svg>
    <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#67f2ff;font:900 ${Math.round(sizePx * 0.22)}px monospace;pointer-events:none;">${done}/${n}</div>
  </div>`;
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
    wrap.style.cssText = 'position:fixed;inset:0;z-index:19000;pointer-events:none;visibility:hidden;opacity:0;transition:opacity 0.55s ease;display:flex;flex-direction:column;justify-content:space-between;font-family:system-ui,sans-serif;';
    wrap.innerHTML = `
      <div class="hw-bar-top" style="height:11vh;background:linear-gradient(180deg,rgba(4,7,14,.96),rgba(4,7,14,.82));transform:translateY(-100%);transition:transform .55s ease;"></div>
      <div class="hw-center" style="text-align:center;padding:0 24px;color:#fff7e6;text-shadow:0 4px 24px rgba(0,0,0,.9);pointer-events:none;">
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
    return buildRingProgressSvg(completed, total, 200);
  }

  _show({ key, kicker, title, visualHtml = '', rewardTag = '', rewardText = '', hook = '', duration = 6200, chordStep = 1, isFinal = false, isRingCinema = false, onClose = null }) {
    const el = this._ensureOverlay();
    if (!el) return;
    if (key) {
      this.seen.add(key);
      saveSeen(this.seen);
    }
    this.active = true;
    this._onClose = typeof onClose === 'function' ? onClose : null;
    const center = el.querySelector('.hw-center');
    if (center) {
      center.style.marginTop = isRingCinema ? 'auto' : '0';
      center.style.marginBottom = isRingCinema ? '22px' : '0';
    }
    el.querySelector('.hw-kicker').textContent = kicker || 'MOMENT OF WONDER';
    el.querySelector('.hw-visual').innerHTML = visualHtml;
    el.querySelector('.hw-title').textContent = title || '';
    el.querySelector('.hw-reward').innerHTML = rewardTag ? `<b style="color:#ffd166;">${rewardTag}:</b> ${rewardText}` : rewardText;
    el.querySelector('.hw-hook').textContent = hook || '';
    el.style.visibility = 'visible';
    el.style.pointerEvents = 'auto';
    if (center) center.style.pointerEvents = 'auto';
    el.style.opacity = '1';
    el.querySelector('.hw-bar-top').style.transform = 'translateY(0)';
    el.querySelector('.hw-bar-bot').style.transform = 'translateY(0)';
    playWonderChord(chordStep, isFinal, isRingCinema);
    if (this._timer) clearTimeout(this._timer);
    this._timer = setTimeout(() => this.close(), duration);
  }

  close() {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    this.active = false;
    if (this._onClose) {
      const cb = this._onClose;
      this._onClose = null;
      try { cb(); } catch (e) { /* noop */ }
    }
    if (!this._el) return;
    this._el.style.opacity = '0';
    this._el.style.pointerEvents = 'none';
    this._el.style.visibility = 'hidden';
    const center = this._el.querySelector('.hw-center');
    if (center) center.style.pointerEvents = 'none';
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

  // CINEMÁTICA REAL 3D DEL ANILLO GIGANTE: deja el centro despejado para admirar el anillo 3D
  // iluminándose, tambaleándose y empezando a girar rumbo a Espiga.
  checkRingProgress(completed, total, hooks = {}) {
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
    const duration = isFinal ? 7800 : 6600;
    if (hooks.onStart) hooks.onStart({ done, tot, duration, isFinal });
    this._show({
      key,
      kicker: isFinal ? 'ANILLO DEL PRINCIPADO · RUMBO A ESPIGA' : `LUZ AZUL ${done}/${tot} · EL ANILLO DESPIERTA`,
      title: isFinal ? 'El anillo gira por completo hacia Espiga' : 'Se ilumina… tambalea… y comienza a girar',
      visualHtml: '',
      rewardTag: rw.tag,
      rewardText: rw.text,
      hook: isFinal
        ? 'Hikland ya puede avanzar hacia las dos estrellas de Espiga y compartir comercio con las civilizaciones que viven allá.'
        : `Faltan ${left} ${left === 1 ? 'luz' : 'luces'} para avanzar hacia Espiga. (Ve tu progreso 2D en el menú de Pausa)`,
      duration,
      chordStep: done,
      isFinal,
      isRingCinema: true,
      onClose: () => { if (hooks.onEnd) hooks.onEnd(); }
    });
    return true;
  }
}
