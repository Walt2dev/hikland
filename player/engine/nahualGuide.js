import * as THREE from 'three';
import { createNahualForm } from './nahual.js?v=20261210';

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

export class NahualGuide {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.world = options.world || null;
    this.player = options.player || null;
    this.name = options.name || 'Miztli';
    this.onMark = options.onMark || null;
    this.onToast = options.onToast || null;
    this.objective = { chapter: '', title: '', objectives: [], hint: '', target: null, targetName: '' };
    this.time = 0;
    this.helpOpen = false;
    this.hintTimer = 0;
    this.ridingParent = null;
    this.lastDistance = 0;

    this.api = createNahualForm('gato', { seed: 7 });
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
    this.light = new THREE.PointLight(0x66e6ff, 0.35, 7, 2);
    this.light.position.y = 1;
    this.group.add(this.light);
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
    this.panel.innerHTML = `
      <div class="gp-head">
        <span class="gp-avatar">${GUIDE_ICON}</span>
        <span><b>${esc(this.name)}</b><small>GATO NAHUAL · GUÍA</small></span>
        <button type="button" class="gp-close" data-guide-close aria-label="Cerrar">×</button>
      </div>
      <div class="gp-chapter">${esc(o.chapter || 'AVENTURA')}</div>
      <h3>${esc(o.title || 'El Eterno Ahora')}</h3>
      <ul class="gp-objectives">${objectives}</ul>
      ${o.hint ? '<div class="gp-hint">' + esc(o.hint) + '</div>' : ''}
      <div class="gp-actions">
        <button type="button" class="gp-btn" data-guide-mark ${o.target ? '' : 'disabled'}>MARCAR OBJETIVO</button>
      </div>
      <div class="gp-key">Pulsa U en cualquier momento para pedir ayuda.</div>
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

  followFoot(dt) {
    const p = this.player;
    if (!p) return;
    const yaw = Number.isFinite(p.yaw) ? p.yaw : 0;
    const tx = p.x - Math.sin(yaw) * 1.7 + Math.cos(yaw) * 1.0;
    const tz = p.z - Math.cos(yaw) * 1.7 - Math.sin(yaw) * 1.0;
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
      const speed = dist > 8 ? 12 : 5.2;
      const step = Math.min(dist, speed * dt);
      this.group.position.x += (dx / dist) * step;
      this.group.position.z += (dz / dist) * step;
      this.group.position.y += (ty - this.group.position.y) * Math.min(1, dt * 8);
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, dt * 9);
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
      this.followFoot(dt);
    }

    const night = Number(state.dayFactor) < 0.35;
    if (this.ring) {
      this.ring.material.opacity = (night ? 0.42 : 0.26) + Math.sin(this.time * 2.3) * 0.08;
      this.ring.visible = !car;
    }
    if (this.light) {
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
    if (this.light) this.light = null;
    if (this.chip) this.chip.remove();
    if (this.panel) this.panel.remove();
    this.chip = null;
    this.panel = null;
    this.ridingParent = null;
  }
}
