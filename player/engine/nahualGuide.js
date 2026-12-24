import * as THREE from 'three';
import { createNahualForm } from './nahual.js?v=20261231miztli';

const GUIDE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 5.5 3 10 7h4l4.5-4L20 9v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><circle cx="9" cy="13" r=".8" fill="currentColor"/><circle cx="15" cy="13" r=".8" fill="currentColor"/><path d="M10 16h4"/></svg>';

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-guide-style';
  style.textContent = `
    .guide-chip { position: fixed; left: 14px; bottom: 198px; z-index: 130; display: flex; align-items: center; gap: 8px; padding: 7px 11px 7px 8px; border-radius: 13px; border: 1px solid rgba(94,231,255,.45); background: rgba(8,16,28,.82); color: #dffaff; font: 800 .62rem monospace; letter-spacing: .05em; cursor: pointer; backdrop-filter: blur(8px); box-shadow: 0 8px 24px rgba(0,0,0,.38); pointer-events: auto; }
    .guide-chip:hover { border-color: rgba(255,209,102,.6); color: #fff; }
    .guide-chip .gc-icon { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px; background: rgba(94,231,255,.14); color: #8df4ff; }
    .guide-chip .gc-icon svg, .guide-panel .gp-avatar svg { width: 18px; height: 18px; }
    .guide-chip .gc-copy { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; }
    .guide-chip .gc-copy b { color: #8df4ff; font-size: .66rem; }
    .guide-chip .gc-copy small { color: #9fb0d0; font-size: .5rem; font-weight: 600; letter-spacing: .08em; }
    .guide-panel { position: fixed; left: 14px; bottom: 250px; z-index: 131; width: min(340px, calc(100vw - 28px)); max-height: min(52vh, 420px); overflow-y: auto; padding: 14px 15px 13px; border-radius: 16px; border: 1px solid rgba(94,231,255,.38); background: linear-gradient(155deg, rgba(12,24,38,.96), rgba(5,10,18,.96)); color: #e9eefb; box-shadow: 0 18px 50px rgba(0,0,0,.55); backdrop-filter: blur(12px); pointer-events: auto; }
    .guide-panel.hidden { display: none; }
    .guide-panel .gp-head { display: flex; align-items: center; gap: 9px; }
    .guide-panel .gp-avatar { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 11px; border: 1px solid rgba(255,209,102,.4); background: radial-gradient(circle at 35% 30%, rgba(255,209,102,.3), rgba(20,30,50,.8)); color: #ffd166; }
    .guide-panel .gp-head b { color: #ffd9a8; font-size: .82rem; }
    .guide-panel .gp-head small { display: block; color: #8fa2c4; font-size: .54rem; letter-spacing: .08em; }
    .guide-panel .gp-close { margin-left: auto; width: 26px; height: 26px; border-radius: 8px; border: 1px solid rgba(255,255,255,.15); background: rgba(255,255,255,.05); color: #cfd8ea; cursor: pointer; }
    .guide-panel .gp-chapter { margin-top: 11px; color: #5ee7ff; font: 800 .56rem monospace; letter-spacing: .12em; }
    .guide-panel h3 { margin: 5px 0 9px; font-size: .92rem; color: #fff; }
    .guide-panel .gp-objectives { display: grid; gap: 5px; margin: 0 0 11px; padding: 0; list-style: none; }
    .guide-panel .gp-objectives li { display: flex; gap: 7px; align-items: flex-start; color: #c8d7ef; font-size: .72rem; line-height: 1.35; }
    .guide-panel .gp-objectives li::before { content: '◆'; color: #7dffae; font-size: .56rem; margin-top: 2px; }
    .guide-panel .gp-hint { padding: 9px 10px; border-radius: 10px; border-left: 3px solid rgba(255,209,102,.65); background: rgba(255,209,102,.075); color: #ffe6b0; font-size: .7rem; line-height: 1.45; }
    .guide-panel .gp-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 11px; }
    .guide-panel .gp-btn { padding: 7px 10px; border-radius: 8px; border: 1px solid rgba(142,172,220,.28); background: rgba(255,255,255,.05); color: #dfe8ff; font: 800 .58rem monospace; letter-spacing: .04em; cursor: pointer; }
    .guide-panel .gp-btn:hover:not(:disabled) { border-color: rgba(255,209,102,.55); color: #fff; }
    .guide-panel .gp-btn:disabled { opacity: .38; cursor: default; }
    .guide-panel .gp-key { margin-top: 9px; color: #8fa2c4; font: 700 .52rem monospace; letter-spacing: .06em; }
    @media (max-width: 760px) {
      .guide-chip { left: 10px; bottom: 184px; }
      .guide-panel { left: 10px; bottom: 240px; width: calc(100vw - 20px); }
    }
  `;
  document.head.appendChild(style);
}

function esc(text) {
  return String(text == null ? '' : text).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

// Maullido felino sutil sintetizado con WebAudio (atenuable por distancia para el ritual del Valle y los 90s del prólogo)
let _meowCtx = null;
export function playMiztliMeow(volume = 0.22) {
  if (typeof window === 'undefined') return;
  const vol = Math.max(0.01, Math.min(0.35, Number(volume) || 0.16));
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!_meowCtx) _meowCtx = new AudioCtx();
    if (_meowCtx.state === 'suspended') _meowCtx.resume().catch(() => {});
    const now = _meowCtx.currentTime;
    const osc = _meowCtx.createOscillator();
    const harm = _meowCtx.createOscillator();
    const filter = _meowCtx.createBiquadFilter();
    const gain = _meowCtx.createGain();

    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(790, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.56);

    harm.frequency.setValueAtTime(1040, now);
    harm.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
    harm.frequency.exponentialRampToValueAtTime(840, now + 0.56);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.setValueAtTime(2.6, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    osc.connect(filter);
    harm.connect(filter);
    filter.connect(gain);
    gain.connect(_meowCtx.destination);
    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.65);
    harm.stop(now + 0.65);
  } catch (e) { /* audio bloqueado hasta interacción */ }
}

export class NahualGuide {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.world = options.world || null;
    this.player = options.player || null;
    this.name = options.name || 'Miztli';
    this.soul = options.soul || null;
    this.onOpenChronicle = options.onOpenChronicle || null;
    this.onMark = options.onMark || null;
    this.onToast = options.onToast || null;
    this.objective = { chapter: '', title: '', objectives: [], hint: '', target: null, targetName: '' };
    this.time = 0;
    this.helpOpen = false;
    this.hintTimer = 0;
    this.ridingParent = null;
    this.lastDistance = 0;
    this.skyStareTimer = 0;
    this.valleyMeowTimer = 4;
    this.valleyLitAmount = 0;
    this._trailGeo = new THREE.CircleGeometry(0.32, 10);
    this._trailGeo.rotateX(-Math.PI / 2);
    this._trailDots = [];
    this._trailTimer = 0;
    this._trailCursor = 0;
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(
        this._trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0x2adfff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      m.visible = false;
      this.scene.add(m);
      this._trailDots.push({ mesh: m, life: 0, maxLife: 7.5 });
    }

    this.api = createNahualForm('gato', { seed: 7, variant: options.variant ?? 0 });
    this.group = this.api.group;
    this.group.name = 'nahual_guia_' + this.name.toLowerCase();
    this.group.scale.setScalar(0.42);
    this.group.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = false;
      node.receiveShadow = false;
    });
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.5, 24),
      new THREE.MeshBasicMaterial({
        color: 0x66e6ff,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.015;
    this.group.add(this.ring);
    // Sin PointLight por gato: el anillo aditivo + el material emisivo alebrije evitan recompilar shaders.
    this.light = null;
    // Halo vertical sutil que se enciende cuando la linterna (60° / 30m) ilumina a Miztli en el Valle
    this.revealBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 4.8, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xd8b4fe,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.revealBeacon.position.y = 2.4;
    this.revealBeacon.visible = false;
    this.group.add(this.revealBeacon);
    this.scene.add(this.group);
    const p = this.player;
    this.group.position.set((p ? p.x : 0) + 1.2, p ? p.y : 0, (p ? p.z : 0) + 1.2);
    this.group.rotation.y = p ? p.yaw : 0;

    injectStyles();
    this.createUi();
  }

  createUi() {
    this.chip = document.createElement('button');
    this.chip.type = 'button';
    this.chip.className = 'guide-chip';
    this.chip.innerHTML = '<span class="gc-icon">' + GUIDE_ICON + '</span><span class="gc-copy"><b>' + esc(this.name) + '</b><small>PEDIR AYUDA · U</small></span>';
    document.body.appendChild(this.chip);
    this.panel = document.createElement('div');
    this.panel.className = 'guide-panel hidden';
    document.body.appendChild(this.panel);
    this.chip.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.toggleHelp();
    });
    this.panel.addEventListener('click', (event) => {
      event.stopPropagation();
      if (event.target && event.target.closest('[data-guide-close]')) this.toggleHelp(false);
      if (event.target && event.target.closest('[data-guide-mark]')) this.markObjective();
      if (event.target && event.target.closest('[data-guide-chronicle]')) {
        this.toggleHelp(false);
        if (this.onOpenChronicle) this.onOpenChronicle();
      }
    });
    this.renderPanel();
  }

  setObjective(data = {}) {
    this.objective = {
      chapter: data.chapter || '',
      title: data.title || '',
      objectives: Array.isArray(data.objectives) ? data.objectives.filter(Boolean) : [],
      hint: data.hint || '',
      target: Array.isArray(data.target) && data.target.length >= 2 ? [Number(data.target[0]), Number(data.target[1])] : null,
      targetName: data.targetName || 'Objetivo'
    };
    this.renderPanel();
  }

  renderPanel() {
    if (!this.panel) return;
    const o = this.objective;
    const objectives = o.objectives.length
      ? o.objectives.map((text) => '<li>' + esc(text) + '</li>').join('')
      : '<li>Sigue a ' + esc(this.name) + ' y explora Hikland.</li>';
    const mood = (this.soul && this.soul.state && this.soul.state.miztliMood) || 'curioso';
    const moodText = mood === 'carinoso' ? 'CARIÑOSO' : (mood === 'asustado' ? 'ASUSTADO' : 'CURIOSO');
    if (this.chip) {
      const sm = this.chip.querySelector('.gc-copy small');
      if (sm) sm.textContent = moodText + ' · EL TIEMPO QUE FALTA';
    }
    this.panel.innerHTML = `
      <div class="gp-head">
        <span class="gp-avatar">${GUIDE_ICON}</span>
        <span><b>${esc(this.name)}</b><small>GATO NAHUAL · ÁNIMO: ${moodText}</small></span>
        <button type="button" class="gp-close" data-guide-close aria-label="Cerrar">×</button>
      </div>
      <div class="gp-chapter">${esc(o.chapter || 'EL TIEMPO QUE FALTA')}</div>
      <h3>${esc(o.title || 'El tiempo que falta')}</h3>
      <ul class="gp-objectives">${objectives}</ul>
      ${o.hint ? '<div class="gp-hint">' + esc(o.hint) + '</div>' : ''}
      <div class="gp-actions">
        <button type="button" class="gp-btn" data-guide-mark ${o.target ? '' : 'disabled'}>MARCAR OBJETIVO</button>
        ${this.onOpenChronicle ? '<button type="button" class="gp-btn" data-guide-chronicle>📖 CRÓNICA Y MEMORIA</button>' : ''}
      </div>
      <div class="gp-key">Miztli recuerda tus últimas 5 acciones y reacciona a cómo tratas Hikland.</div>
    `;
  }

  toggleHelp(force) {
    const next = typeof force === 'boolean' ? force : !this.helpOpen;
    this.helpOpen = next;
    if (!this.panel) return;
    this.panel.classList.toggle('hidden', !next);
    if (next) this.renderPanel();
  }

  notify(text) {
    if (text && this.onToast) this.onToast(this.name, text);
  }

  // Señal orgánica de los 90s del prólogo: Miztli se detiene en seco, mira al cielo y maúlla una sola vez
  triggerSkyStareCue() {
    this.skyStareTimer = 6.5;
    playMiztliMeow(0.24);
  }

  markObjective() {
    if (!this.objective.target) return false;
    if (this.onMark) this.onMark(this.objective.target[0], this.objective.target[1], this.objective.targetName || this.objective.title);
    this.notify('He marcado el destino. Sigue la flecha de misión.');
    return true;
  }

  detachFromVehicle() {
    if (!this.ridingParent) return;
    this.ridingParent.remove(this.group);
    this.ridingParent = null;
    if (this.scene) this.scene.add(this.group);
    this.group.scale.setScalar(0.42);
    this.group.rotation.set(0, this.player ? this.player.yaw : 0, 0);
  }

  rideVehicle(car) {
    if (!car || !car.group) return false;
    if (this.ridingParent !== car.group) {
      if (this.group.parent) this.group.parent.remove(this.group);
      car.group.add(this.group);
      this.ridingParent = car.group;
    }
    const style = car.params && car.params.bodyStyle;
    const y = car.flight ? 1.35 : (car.water || style === 'jetski' ? 0.82 : 1.5);
    const z = car.flight ? 0.15 : (car.water || style === 'jetski' ? -0.25 : 0.2);
    this.group.position.set(0, y, z);
    this.group.rotation.set(0, 0, 0);
    this.group.scale.setScalar(0.36);
    if (this.api) this.api.update(0.016, { state: 'idle', speed: 0 });
    return true;
  }

  followFoot(dt, ctx = {}) {
    const p = this.player;
    if (!p) return;
    const mood = (this.soul && this.soul.state && this.soul.state.miztliMood) || 'curioso';
    const lostPos = (this.soul && this.soul.state && this.soul.state.miztliLostInValley) ? this.soul.state.miztliValleyPos : null;

    // Color del aura según estado de ánimo vivo de Miztli
    const auraHex = lostPos ? 0xa78bfa : (mood === 'carinoso' ? 0xffd166 : (mood === 'asustado' ? 0x9d8df1 : 0x66e6ff));
    if (this.ring && this.ring.material) this.ring.material.color.setHex(auraHex);
    if (this.light) this.light.color.setHex(auraHex);

    // Si Miztli se perdió de noche en el Valle de la Muerte: rescate sensorial (linterna 60° a 30m + maullido cada 15s)
    if (lostPos && Number.isFinite(lostPos.x) && Number.isFinite(lostPos.z)) {
      const gy = this.world && this.world.getGround ? this.world.getGround(lostPos.x, lostPos.z, 10) : 2;
      this.group.position.set(lostPos.x, gy + 0.05, lostPos.z);
      this.group.rotation.x = 0;
      this.group.rotation.y = Math.atan2(p.x - lostPos.x, p.z - lostPos.z);
      this.group.scale.setScalar(0.46);

      const toMx = lostPos.x - p.x;
      const toMz = lostPos.z - p.z;
      const dist = Math.hypot(toMx, toMz);
      let revealed = dist < 7.0;
      if (!revealed && ctx.flashlightOn && ctx.aimDir && dist <= 30.0 && dist > 0.1) {
        const aimLen = Math.hypot(ctx.aimDir.x, ctx.aimDir.z) || 1;
        const dot = (toMx / dist) * (ctx.aimDir.x / aimLen) + (toMz / dist) * (ctx.aimDir.z / aimLen);
        // Barrido de 60° total (±30° => cos(30°) ≈ 0.866)
        if (dot >= 0.866) revealed = true;
      }
      const targetLit = revealed ? 1 : 0;
      this.valleyLitAmount += (targetLit - this.valleyLitAmount) * Math.min(1, dt * 6);
      if (this.revealBeacon) {
        this.revealBeacon.visible = this.valleyLitAmount > 0.03;
        this.revealBeacon.material.opacity = this.valleyLitAmount * (0.42 + Math.sin(this.time * 4.5) * 0.12);
      }
      if (this.ring && this.ring.material) {
        this.ring.material.opacity = 0.08 + this.valleyLitAmount * 0.78;
      }
      if (this.light) {
        this.light.intensity = 0.15 + this.valleyLitAmount * 2.2;
      }

      // Maullido cada 15s atenuado por distancia
      this.valleyMeowTimer -= dt;
      if (this.valleyMeowTimer <= 0) {
        this.valleyMeowTimer = 15.0;
        if (dist < 160) {
          const att = 0.28 / (1 + dist / 24);
          playMiztliMeow(att);
          if (dist < 75 && dist > 7 && this.onToast) {
            const closeness = dist < 24 ? 'muy cerca en la niebla' : (dist < 48 ? 'no muy lejos' : 'a lo lejos en el valle');
            this.onToast('🐾 Maullido de Miztli', `Escuchas un maullido ${closeness}… barre con tu linterna (L) para revelar su aura.`);
          }
        }
      }
      if (this.api) this.api.update(dt, { state: 'idle', speed: 0 });
      return;
    }

    if (this.revealBeacon) this.revealBeacon.visible = false;

    // A los 90s del prólogo: Miztli se detiene en seco y mira hacia arriba al cielo
    if (this.skyStareTimer > 0) {
      this.skyStareTimer = Math.max(0, this.skyStareTimer - dt);
      this.group.rotation.x = -0.34;
      if (this.api) this.api.update(dt, { state: 'idle', speed: 0 });
      return;
    }
    this.group.rotation.x = 0;

    // Si el jugador vuela (modo vuelo o jet del exoesqueleto), Miztli se agarra a tu hombro
    if (ctx.flying && p.group) {
      const yaw = Number.isFinite(p.yaw) ? p.yaw : 0;
      const sx = p.x + Math.cos(yaw) * 0.34 - Math.sin(yaw) * 0.14;
      const sz = p.z - Math.sin(yaw) * 0.34 - Math.cos(yaw) * 0.14;
      this.group.position.set(sx, p.y + 1.48, sz);
      this.group.rotation.y = yaw;
      this.group.scale.setScalar(0.30);
      if (this.api) this.api.update(dt, { state: 'idle', speed: 0 });
      return;
    }

    const yaw = Number.isFinite(p.yaw) ? p.yaw : 0;
    // Guía fluorescente: si hay objetivo activo, Miztli se adelanta hacia él dejando un rastro luminoso en el suelo.
    const rawTarget = (this.objective && Array.isArray(this.objective.target) && this.objective.target.length >= 2)
      ? this.objective.target
      : null;
    const gdx = rawTarget ? (rawTarget[0] - p.x) : 0;
    const gdz = rawTarget ? (rawTarget[1] - p.z) : 0;
    const gDist = rawTarget ? Math.hypot(gdx, gdz) : Infinity;
    const guiding = !!(rawTarget && gDist > 4.2 && gDist < 2400 && !ctx.playingMusic);

    let tx, tz;
    if (guiding) {
      const lead = Math.min(gDist - 1.2, 8.5);
      tx = p.x + (gdx / gDist) * lead;
      tz = p.z + (gdz / gDist) * lead;
    } else {
      // Distancia emocional: muy cerca si tocas música o está cariñosa; lejos si está asustada
      const followDist = ctx.playingMusic ? 0.95 : (mood === 'carinoso' ? 1.15 : (mood === 'asustado' ? 4.4 : 1.75));
      const sideOff = ctx.playingMusic ? 0.45 : (mood === 'asustado' ? 1.8 : 0.95);
      tx = p.x - Math.sin(yaw) * followDist + Math.cos(yaw) * sideOff;
      tz = p.z - Math.cos(yaw) * followDist - Math.sin(yaw) * sideOff;
    }
    let ground = p.y;
    try {
      ground = this.world && this.world.getGround ? this.world.getGround(tx, tz, p.y + 2) : p.y;
    } catch (e) {
      ground = p.y;
    }
    const inWater = ground < 0.1;
    const ty = inWater ? 0.12 : ground + 0.04;
    const dx = tx - this.group.position.x;
    const dz = tz - this.group.position.z;
    const dist = Math.hypot(dx, dz);
    this.lastDistance = dist;
    if (dist > 34) {
      this.group.position.set(tx, ty, tz);
    } else if (dist > 0.08) {
      const speed = guiding ? 6.8 : (dist > 8 ? 12 : 5.2);
      const step = Math.min(dist, speed * dt);
      this.group.position.x += (dx / dist) * step;
      this.group.position.z += (dz / dist) * step;
      this.group.position.y += (ty - this.group.position.y) * Math.min(1, dt * 8);
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, dt * 9);
    } else if (guiding) {
      // Espera al jugador mirándolo para invitarlo a seguir el rastro
      const lookYaw = Math.atan2(p.x - this.group.position.x, p.z - this.group.position.z);
      let diff = lookYaw - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, dt * 6);
    }

    // Rastro fluorescente en el suelo mientras Miztli guía al objetivo
    if (this._trailDots && this._trailDots.length) {
      this._trailTimer += dt;
      if (guiding && this._trailTimer >= 0.36) {
        this._trailTimer = 0;
        const dot = this._trailDots[this._trailCursor];
        this._trailCursor = (this._trailCursor + 1) % this._trailDots.length;
        const gy = this.group.position.y + 0.06;
        dot.mesh.position.set(this.group.position.x, gy, this.group.position.z);
        dot.mesh.scale.setScalar(0.9);
        dot.mesh.visible = true;
        dot.life = 0;
      }
      for (let i = 0; i < this._trailDots.length; i++) {
        const d = this._trailDots[i];
        if (!d.mesh.visible) continue;
        d.life += dt;
        const frac = d.life / d.maxLife;
        if (frac >= 1) {
          d.mesh.visible = false;
          d.mesh.material.opacity = 0;
        } else {
          d.mesh.material.opacity = (1 - frac) * 0.78;
          d.mesh.scale.setScalar(0.85 + Math.sin(this.time * 5 + i) * 0.14);
        }
      }
    }
    this.group.scale.setScalar(0.42);
    if (this.api) {
      const moving = dist > 0.25;
      this.api.update(dt, { state: moving ? 'walk' : 'idle', speed: moving ? 3.2 : 0 });
    }
  }

  update(dt, ctx = {}) {
    if (!this.group || !this.scene) return;
    this.time += dt;
    const state = ctx.state || {};
    const car = state.mode === 'drive' && ctx.vehicles && ctx.vehicles.active && !ctx.vehicles.active.destroyed
      ? ctx.vehicles.active
      : null;
    if (car) {
      this.rideVehicle(car);
    } else {
      this.detachFromVehicle();
      this.followFoot(dt, ctx);
    }

    const night = Number(state.dayFactor) < 0.35;
    const lostInValley = !!(this.soul && this.soul.state && this.soul.state.miztliLostInValley);
    if (this.ring && !lostInValley) {
      this.ring.material.opacity = (night ? 0.42 : 0.26) + Math.sin(this.time * 2.3) * 0.08;
      this.ring.visible = !car;
    }
    if (this.light && !lostInValley) {
      this.light.intensity = night ? 0.9 : 0.18;
    }

    this.hintTimer += dt;
    if (this.hintTimer > 95 && this.objective.hint) {
      this.hintTimer = 0;
      if (!this.helpOpen) this.notify(this.objective.hint);
    }
  }

  dispose() {
    if (this.group) {
      if (this.group.parent) this.group.parent.remove(this.group);
      if (this.api && this.api.dispose) this.api.dispose();
      this.group = null;
    }
    if (this.ring) {
      this.ring.geometry.dispose();
      this.ring.material.dispose();
      this.ring = null;
    }
    if (this.revealBeacon) {
      this.revealBeacon.geometry.dispose();
      this.revealBeacon.material.dispose();
      this.revealBeacon = null;
    }
    if (this._trailDots) {
      for (const d of this._trailDots) {
        if (d.mesh.parent) d.mesh.parent.remove(d.mesh);
        if (d.mesh.material) d.mesh.material.dispose();
      }
      this._trailDots = [];
    }
    if (this._trailGeo) {
      this._trailGeo.dispose();
      this._trailGeo = null;
    }
    if (this.light) this.light = null;
    if (this.chip) this.chip.remove();
    if (this.panel) this.panel.remove();
    this.chip = null;
    this.panel = null;
    this.ridingParent = null;
  }
}
