// parallelLogUI.js - Interfaz de la Bitacora de Exploracion (Planes Paralelos,
// Matriz de Sinergia de Datos, Consola de Codigo del Exoesqueleto y Pistas).

import { DISCIPLINES } from './exoskeleton.js?v=20261223exo3d';
import { SYNERGY_MATRIX } from './parallelLog.js?v=20261222curiosidad';

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-parallel-log-style';
  style.textContent = `
    .hk-plog-modal {
      position: fixed; inset: 0; z-index: 1650;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      background: rgba(3, 7, 15, .82); backdrop-filter: blur(8px);
    }
    .hk-plog-modal.hidden { display: none; }
    .hk-plog-panel {
      width: min(1040px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(94, 231, 255, .42);
      background: linear-gradient(155deg, #101928, #070c15 62%, #0a1422);
      box-shadow: 0 30px 90px rgba(0, 0, 0, .7); color: #e9eefb;
    }
    .hk-plog-head {
      display: flex; align-items: center; gap: 14px; padding: 16px 20px;
      border-bottom: 1px solid rgba(94, 231, 255, .18);
      background: radial-gradient(circle at 8% 0%, rgba(94, 231, 255, .15), transparent 52%);
    }
    .hk-plog-head small { display: block; color: #5ee7ff; font: 800 .56rem monospace; letter-spacing: .22em; }
    .hk-plog-head h2 { margin: 2px 0 0; font-size: 1.18rem; color: #fff; }
    .hk-plog-fw {
      margin-left: auto; padding: 6px 12px; border-radius: 999px;
      border: 1px solid rgba(125, 255, 174, .45); background: rgba(125, 255, 174, .1);
      color: #7dffae; font: 800 .66rem monospace; letter-spacing: .06em;
    }
    .hk-plog-close {
      width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, .18); background: rgba(255, 255, 255, .06);
      color: #dfe8ff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-plog-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 20px 0; border-bottom: 1px solid rgba(142, 172, 220, .14); }
    .hk-plog-tab {
      padding: 8px 14px; border-radius: 10px 10px 0 0; border: 1px solid transparent; border-bottom: none;
      background: transparent; color: #8fa2c4; font: 800 .62rem monospace; letter-spacing: .08em; cursor: pointer;
    }
    .hk-plog-tab.active { color: #fff; border-color: rgba(94, 231, 255, .45); background: rgba(94, 231, 255, .1); }
    .hk-plog-body { flex: 1; min-height: 0; overflow-y: auto; padding: 18px 20px 22px; }

    .hk-plan-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .hk-plan-card {
      position: relative; padding: 15px 16px; border-radius: 16px;
      border: 1px solid rgba(142, 172, 220, .2); background: rgba(255, 255, 255, .025);
      display: flex; flex-direction: column; gap: 10px;
    }
    .hk-plan-card.active { border-color: var(--plan-color); box-shadow: 0 0 24px color-mix(in srgb, var(--plan-color) 20%, transparent); background: rgba(255, 255, 255, .045); }
    .hk-plan-card.blocked { border-color: rgba(255, 120, 120, .55); background: rgba(255, 70, 70, .05); }
    .hk-plan-card.completed { border-color: rgba(125, 255, 174, .5); background: rgba(125, 255, 174, .05); }
    .hk-plan-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .hk-plan-slot { font: 800 .58rem monospace; letter-spacing: .16em; color: var(--plan-color); }
    .hk-plan-badge {
      padding: 3px 8px; border-radius: 999px; font: 800 .52rem monospace; letter-spacing: .08em;
      border: 1px solid currentColor;
    }
    .hk-plan-badge.active { color: #7dffae; }
    .hk-plan-badge.shadow { color: #9fb4d8; }
    .hk-plan-badge.blocked { color: #ff8f8f; }
    .hk-plan-badge.completed { color: #ffd166; }
    .hk-plan-card h3 { margin: 0; font-size: .98rem; color: #fff; }
    .hk-plan-bar-wrap { position: relative; height: 9px; border-radius: 999px; background: rgba(255, 255, 255, .09); overflow: hidden; }
    .hk-plan-shadow-bar { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--plan-color) 35%, transparent); }
    .hk-plan-real-bar { position: absolute; inset: 0 auto 0 0; background: var(--plan-color); }
    .hk-plan-meta { display: flex; justify-content: space-between; font: 700 .58rem monospace; color: #8fa2c4; }
    .hk-plan-steps { display: flex; flex-direction: column; gap: 5px; }
    .hk-plan-step { display: flex; gap: 7px; font-size: .74rem; color: #c7d6ee; line-height: 1.35; }
    .hk-plan-step.done { color: #7dffae; text-decoration: line-through; opacity: .75; }
    .hk-plan-block-box {
      padding: 9px 11px; border-radius: 10px;
      border: 1px dashed rgba(255, 130, 130, .5); background: rgba(255, 90, 90, .08);
      color: #ffd0d0; font-size: .72rem; line-height: 1.45;
    }
    .hk-plan-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 4px; }
    .hk-plog-btn {
      padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(142, 172, 220, .3);
      background: rgba(255, 255, 255, .05); color: #e4eeff; font: 800 .6rem monospace; cursor: pointer;
    }
    .hk-plog-btn:hover { border-color: #5ee7ff; color: #fff; }
    .hk-plog-btn.primary { border-color: rgba(125, 255, 174, .6); background: rgba(125, 255, 174, .14); color: #9effc3; }
    .hk-plog-btn.warn { border-color: rgba(255, 180, 94, .6); background: rgba(255, 180, 94, .14); color: #ffd9a8; }

    .hk-disc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
    .hk-disc-box { padding: 14px; border-radius: 14px; border: 1px solid rgba(142, 172, 220, .2); background: rgba(255, 255, 255, .03); }
    .hk-disc-box h4 { margin: 4px 0; color: #fff; font-size: .92rem; }
    .hk-disc-box small { color: var(--dc); font: 800 .56rem monospace; letter-spacing: .12em; }
    .hk-disc-box p { margin: 6px 0; color: #b9cbe6; font-size: .74rem; line-height: 1.45; }
    .hk-disc-formula { font: 700 .66rem monospace; color: #8df4ff; padding: 5px 8px; border-radius: 8px; background: rgba(0, 0, 0, .35); display: inline-block; }

    .hk-syn-list { display: grid; gap: 10px; }
    .hk-syn-card {
      padding: 13px 15px; border-radius: 14px; border: 1px solid rgba(142, 172, 220, .22);
      background: rgba(255, 255, 255, .025);
    }
    .hk-syn-card.on { border-color: rgba(125, 255, 174, .55); background: rgba(125, 255, 174, .07); }
    .hk-syn-card b { color: #fff; font-size: .88rem; }
    .hk-syn-route { color: #5ee7ff; font: 800 .6rem monospace; margin-bottom: 4px; }
    .hk-syn-card p { margin: 4px 0; color: #c4d5ee; font-size: .76rem; line-height: 1.45; }

    .hk-code-console { display: grid; grid-template-columns: 1.2fr .8fr; gap: 14px; }
    .hk-code-area {
      width: 100%; min-height: 240px; padding: 14px; border-radius: 14px;
      border: 1px solid rgba(94, 231, 255, .38); background: rgba(2, 6, 14, .9);
      color: #9ff7c8; font: 600 .8rem/1.55 ui-monospace, Consolas, monospace; outline: none; resize: vertical;
    }
    .hk-code-side { display: flex; flex-direction: column; gap: 10px; }
    .hk-code-card { padding: 12px; border-radius: 12px; border: 1px solid rgba(142, 172, 220, .2); background: rgba(255, 255, 255, .03); font-size: .74rem; color: #c4d5ee; line-height: 1.45; }
    .hk-code-status { min-height: 20px; font: 700 .72rem monospace; color: #7dffae; margin-top: 6px; }
    .hk-code-status.err { color: #ff8f8f; }

    @media (max-width: 780px) {
      .hk-plan-grid, .hk-disc-grid, .hk-code-console { grid-template-columns: 1fr; }
    }
  `;
  document.head.appendChild(style);
}

function esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

export class ParallelLogUI {
  constructor(options = {}) {
    this.exo = options.exoskeleton || null;
    this.log = options.parallelLog || null;
    this.getCitizenMarket = options.getCitizenMarket || (() => null);
    this.getClues = options.getClues || (() => []);
    this.onNavigate = options.onNavigate || (() => {});
    this.onLocateExo = options.onLocateExo || (() => {});
    this.onToggleExo = options.onToggleExo || (() => {});
    this.onSimulateIncident = options.onSimulateIncident || (() => {});
    this.onClose = options.onClose || (() => {});

    this.root = null;
    this.opened = false;
    this.tab = 'plans'; // plans | synergy | code | clues
  }

  ensureDom() {
    if (this.root || typeof document === 'undefined') return;
    injectStyles();
    const root = document.createElement('div');
    root.id = 'parallel-log-modal';
    root.className = 'hk-plog-modal hidden';
    root.innerHTML = `
      <div class="hk-plog-panel" role="dialog" aria-modal="true" aria-label="Bitácora de Planes Paralelos">
        <header class="hk-plog-head">
          <div>
            <small>ECOSISTEMA DE CURIOSIDAD VIVA · BITÁCORA DE EXPLORACIÓN</small>
            <h2>Planes Paralelos y Nexo del Exoesqueleto</h2>
          </div>
          <div class="hk-plog-fw" data-plog-fw>EXO v1.0</div>
          <button type="button" class="hk-plog-close" data-plog-close aria-label="Cerrar">×</button>
        </header>
        <nav class="hk-plog-tabs" data-plog-tabs>
          <button type="button" class="hk-plog-tab active" data-plog-tab="plans">PLANES PARALELOS</button>
          <button type="button" class="hk-plog-tab" data-plog-tab="synergy">NEXO Y SINERGIA DE DATOS</button>
          <button type="button" class="hk-plog-tab" data-plog-tab="code">CÓDIGO DEL EXOESQUELETO</button>
          <button type="button" class="hk-plog-tab" data-plog-tab="cities">CIUDADES Y PROPIEDADES</button>
          <button type="button" class="hk-plog-tab" data-plog-tab="clues">PISTAS Y BIODATOS</button>
        </nav>
        <div class="hk-plog-body" data-plog-body></div>
      </div>
    `;
    document.body.appendChild(root);
    this.root = root;
    this.fwEl = root.querySelector('[data-plog-fw]');
    this.bodyEl = root.querySelector('[data-plog-body]');

    root.querySelector('[data-plog-close]').addEventListener('click', () => this.close());
    root.addEventListener('click', (e) => { if (e.target === root) this.close(); });
    root.querySelector('[data-plog-tabs]').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-plog-tab]');
      if (!btn) return;
      this.tab = btn.dataset.plogTab;
      this.render();
    });
  }

  open(tab = null) {
    this.ensureDom();
    if (tab) this.tab = tab;
    this.opened = true;
    this.root.classList.remove('hidden');
    if (document.exitPointerLock) document.exitPointerLock();
    this.render();
  }

  close() {
    if (!this.opened) return;
    this.opened = false;
    if (this.root) this.root.classList.add('hidden');
    this.onClose();
  }

  render() {
    if (!this.root) return;
    if (this.fwEl && this.exo) {
      this.fwEl.textContent = `EXO ${this.exo.firmwareLabel} · ${this.exo.state.perspectivePoints || 0} Perspectiva`;
    }
    this.root.querySelectorAll('[data-plog-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.plogTab === this.tab);
    });
    if (this.tab === 'plans') this.renderPlans();
    else if (this.tab === 'synergy') this.renderSynergy();
    else if (this.tab === 'code') this.renderCode();
    else if (this.tab === 'cities') this.renderCities();
    else this.renderClues();
  }

  renderCities() {
    const market = this.getCitizenMarket ? this.getCitizenMarket() : null;
    if (!market) {
      this.bodyEl.innerHTML = '<p style="color:#8fa2c4;font-size:.8rem;">El Catastro Ciudadano se activa al entrar al mundo de Hikland.</p>';
      return;
    }
    this.bodyEl.innerHTML = market.renderEmbeddedHtml(market._filterSettlement || 'all', market._filterStatus || 'all');
    market.bindDirectoryEvents(this.bodyEl, false, () => this.renderCities());
  }

  renderPlans() {
    const plans = this.log ? this.log.plans() : [];
    const activeId = this.log ? this.log.state.activePlanId : 'plan_a';
    const statusLabel = {
      active: 'FOCO PRINCIPAL',
      shadow: 'EN SOMBRA',
      blocked: 'BLOQUEADO POR IMPREVISTO',
      completed: 'COMPLETADO'
    };
    const cards = plans.map((p) => {
      const isFocus = p.id === activeId;
      const stepsHtml = p.steps.map((s) => (
        `<div class="hk-plan-step ${s.done ? 'done' : ''}"><span>${s.done ? '✓' : '○'}</span><span>${esc(s.label)}</span></div>`
      )).join('');
      return `
        <article class="hk-plan-card ${p.status} ${isFocus ? 'active' : ''}" style="--plan-color:${p.color}">
          <div class="hk-plan-top">
            <span class="hk-plan-slot">${esc(p.slot)} · ${esc(p.kind.toUpperCase())}</span>
            <span class="hk-plan-badge ${p.status}">${statusLabel[p.status] || p.status}</span>
          </div>
          <h3>${esc(p.title)}</h3>
          <div class="hk-plan-bar-wrap" title="Barra sólida: avance directo · Sombra: progreso preservado por sinergia">
            <div class="hk-plan-shadow-bar" style="width:${Math.min(100, p.shadowProgress || p.progress)}%"></div>
            <div class="hk-plan-real-bar" style="width:${Math.min(100, p.progress || 0)}%"></div>
          </div>
          <div class="hk-plan-meta">
            <span>Avance directo: ${p.progress || 0}%</span>
            <span>Sombra del Progreso: ${Math.max(p.progress || 0, p.shadowProgress || 0)}%</span>
          </div>
          ${p.status === 'blocked' ? `<div class="hk-plan-block-box"><b>Imprevisto:</b> ${esc(p.blockedReason)}<br>${esc(p.unblockHint)}</div>` : ''}
          <div class="hk-plan-steps">${stepsHtml}</div>
          <div class="hk-plan-actions">
            ${!isFocus && p.status !== 'completed' ? `<button type="button" class="hk-plog-btn primary" data-divert="${esc(p.id)}">DESVIAR ENERGÍA AQUÍ</button>` : ''}
            <button type="button" class="hk-plog-btn" data-mark-plan="${esc(p.id)}">MARCAR EN MAPA</button>
          </div>
        </article>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      <p style="color:#a9bdd8;font-size:.78rem;margin-bottom:14px;line-height:1.5;">
        En Hikland nunca dependes de una sola ruta. Si un imprevisto bloquea el <b>Plan A</b>, desvía tu energía hacia el <b>Plan B, C o D</b>:
        la <b>Sombra del Progreso</b> conserva tus avances y los datos de una disciplina desbloquean los obstáculos de otra.
      </p>
      <div class="hk-plan-grid">${cards}</div>
    `;

    this.bodyEl.querySelectorAll('[data-divert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.log) {
          const plan = this.log.divertTo(btn.dataset.divert);
          if (plan) this.onNavigate(plan, false);
          this.render();
        }
      });
    });
    this.bodyEl.querySelectorAll('[data-mark-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const plan = this.log ? this.log.getPlan(btn.dataset.markPlan) : null;
        if (plan) {
          this.onNavigate(plan, true);
          this.close();
        }
      });
    });
  }

  renderSynergy() {
    const exo = this.exo;
    const discCards = Object.values(DISCIPLINES).map((d) => {
      const pct = exo ? exo.progressFor(d.id) : 0;
      const lvl = exo ? exo.levelFor(d.id) : 1;
      return `
        <div class="hk-disc-box" style="--dc:${d.color}">
          <small>${esc(d.domain.toUpperCase())} · NIVEL ${lvl}/3 (${pct}%)</small>
          <h4>${esc(d.name)} ➔ ${esc(d.moduleName)} [${esc(d.keyHint)}]</h4>
          <p>${esc(d.desc)}</p>
          <span class="hk-disc-formula">${esc(d.formula)}</span>
          <div class="hk-plan-bar-wrap" style="margin-top:9px;--plan-color:${d.color}">
            <div class="hk-plan-real-bar" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');

    const synCards = SYNERGY_MATRIX.map((s) => {
      const active = exo ? exo.hasSynergy(s.id) : false;
      return `
        <div class="hk-syn-card ${active ? 'on' : ''}">
          <div class="hk-syn-route">${esc(s.sourceLabel)} ➔ ${esc(s.targetLabel)} · ${active ? 'SINERGIA ACTIVA ✓' : 'REQUIERE 35% EN DISCIPLINA ORIGEN'}</div>
          <b>${esc(s.title)}</b>
          <p>${esc(s.summary)} <span style="color:#7dffae;">${esc(s.effect)}</span></p>
        </div>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      <div class="hk-disc-grid">${discCards}</div>
      <h3 style="color:#8df4ff;font:.72rem monospace;letter-spacing:.16em;margin:12px 0 8px;">MATRIZ DE SINERGIA DE DATOS</h3>
      <div class="hk-syn-list">${synCards}</div>
    `;
  }

  renderCode() {
    const src = this.exo ? this.exo.getCodeSource() : '';
    const r = this.exo ? this.exo.state.resistances : {};
    this.bodyEl.innerHTML = `
      <div class="hk-code-console">
        <div>
          <textarea id="hk-exo-code-input" class="hk-code-area" spellcheck="false">${esc(src)}</textarea>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
            <button type="button" class="hk-plog-btn primary" id="hk-exo-compile">COMPILAR CÓDIGO EN EXOESQUELETO</button>
            <button type="button" class="hk-plog-btn" data-preset="impulso">PRESET: IMPULSO ACÚSTICO</button>
            <button type="button" class="hk-plog-btn" data-preset="sigilo">PRESET: ÓPTICA SIGILO</button>
            <button type="button" class="hk-plog-btn" data-preset="tormenta">PRESET: ESCUDO TORMENTA</button>
          </div>
          <div id="hk-exo-code-status" class="hk-code-status"></div>
        </div>
        <div class="hk-code-side">
          <div class="hk-code-card">
            <b style="color:#ffd166;">Exoesqueleto (${this.exo && this.exo.isEquipped ? 'ACOPLADO ✓' : 'EN G. DE LA UNIÓN'})</b><br>
            ${this.exo && this.exo.isEquipped
              ? '<b>Super Velocidad + Super Salto + Doble Salto (Espacio en aire)</b><br><b>[1]</b> Pulso Sónico · <b>[2]</b> Lectura Espectral<br><b>[3]</b> Bio-Purificación · <b>[4]</b> Propulsores Jet · <b>[F]</b> Escáner'
              : 'Encuéntralo en el centro de los edificios <b>Azul, Amarillo, Verde y Rojo</b> de <b>G. De la Unión</b> y pulsa <b>E</b> para colocártelo.'}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              <button type="button" class="hk-plog-btn primary" id="hk-locate-exo">MARCAR G. DE LA UNIÓN</button>
              ${this.exo && this.exo.isDiscovered ? `<button type="button" class="hk-plog-btn" id="hk-toggle-exo">${this.exo.isEquipped ? 'QUITARSE TRAJE' : 'COLOCARSE TRAJE'}</button>` : ''}
            </div>
          </div>
          <div class="hk-code-card">
            <b style="color:#7dffae;">Firmware de Resiliencia (${this.exo ? this.exo.firmwareLabel : 'v1.0'})</b><br>
            Resistencia Tormenta Ionosférica: <b>${Math.round((r.tormenta_ionosferica || 0) * 100)}%</b><br>
            Resistencia Barrera Armónica: <b>${Math.round((r.barrera_armonica || 0) * 100)}%</b><br>
            Puntos de Perspectiva: <b>${this.exo ? this.exo.state.perspectivePoints : 0}</b>
            <div style="margin-top:10px;">
              <button type="button" class="hk-plog-btn warn" id="hk-sim-resilience">PROBAR BUCLE DE RESILIENCIA (SIMULAR IMPREVISTO)</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const textarea = this.bodyEl.querySelector('#hk-exo-code-input');
    const statusEl = this.bodyEl.querySelector('#hk-exo-code-status');
    const compileBtn = this.bodyEl.querySelector('#hk-exo-compile');
    if (compileBtn && textarea) {
      compileBtn.addEventListener('click', () => {
        if (!this.exo) return;
        const res = this.exo.compileCode(textarea.value);
        if (res.ok) {
          if (this.log) this.log.syncWithExoskeleton();
          statusEl.className = 'hk-code-status';
          statusEl.textContent = `✓ Compilado en EXO ${res.firmware}. Parámetros activos en el mundo 3D.`;
          textarea.value = this.exo.getCodeSource();
        } else {
          statusEl.className = 'hk-code-status err';
          statusEl.textContent = '✗ ' + res.error;
        }
      });
    }
    this.bodyEl.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.exo || !textarea) return;
        const p = btn.dataset.preset;
        if (p === 'impulso') this.exo.applyCodePatchObject({ acousticFreqHz: 528, acousticMode: 'impulso' });
        else if (p === 'sigilo') this.exo.applyCodePatchObject({ opticRefractionN: 1.92, spectralBand: 'sigilo' });
        else if (p === 'tormenta') this.exo.applyCodePatchObject({ bioPurifyRadius: 20, bioConversionRate: 1.7, resilienceProfile: 'tormenta_ionosferica' });
        this.exo.save();
        textarea.value = this.exo.getCodeSource();
        statusEl.className = 'hk-code-status';
        statusEl.textContent = '✓ Preset aplicado y compilado.';
      });
    });
    const locateBtn = this.bodyEl.querySelector('#hk-locate-exo');
    if (locateBtn) {
      locateBtn.addEventListener('click', () => {
        this.close();
        this.onLocateExo();
      });
    }
    const toggleExoBtn = this.bodyEl.querySelector('#hk-toggle-exo');
    if (toggleExoBtn) {
      toggleExoBtn.addEventListener('click', () => {
        this.onToggleExo();
        this.render();
      });
    }
    const simBtn = this.bodyEl.querySelector('#hk-sim-resilience');
    if (simBtn) {
      simBtn.addEventListener('click', () => {
        this.close();
        this.onSimulateIncident();
      });
    }
  }

  renderClues() {
    const clues = this.getClues() || [];
    const scanned = this.exo ? Object.values(this.exo.state.scannedSpecies || {}) : [];
    const history = this.exo ? (this.exo.state.history || []).slice().reverse().slice(0, 8) : [];

    const floraHtml = scanned.length
      ? scanned.map((f) => `
          <div class="hk-syn-card on" style="margin-bottom:8px;">
            <div class="hk-syn-route">CIENCIA VIVA · ${f.scans} ESCANEO(S) · FOTOSÍNTESIS ${f.photosynthesis}%</div>
            <b>${esc(f.name)}</b>
            <p><b>Ciclo de nutrientes:</b> ${esc(f.nutrientCycle)}<br><b>Adaptación:</b> ${esc(f.adaptation)}</p>
          </div>
        `).join('')
      : '<p style="color:#8fa2c4;font-size:.76rem;">Aún no has escaneado especies botánicas. Acércate a una planta y pulsa E o F.</p>';

    const cluesHtml = clues.length
      ? clues.map((c) => `<div class="hk-syn-card" style="margin-bottom:8px;"><b>${esc(c.title)}</b><p>${esc(c.text)}</p></div>`).join('')
      : '<p style="color:#8fa2c4;font-size:.76rem;">Aún no tienes pistas de diálogo. Habla con los habitantes marcados.</p>';

    const histHtml = history.length
      ? history.map((h) => `<div style="font-size:.72rem;color:#9fb4d8;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06);"><b style="color:#5ee7ff;">[${esc(h.discipline)}]</b> ${esc(h.text)}</div>`).join('')
      : '<p style="color:#8fa2c4;font-size:.74rem;">Sin telemetría registrada aún.</p>';

    this.bodyEl.innerHTML = `
      <h3 style="color:#7ddc8a;font:.7rem monospace;letter-spacing:.16em;margin-bottom:8px;">REGISTRO BOTÁNICO Y ECOLÓGICO</h3>
      ${floraHtml}
      <h3 style="color:#ffd166;font:.7rem monospace;letter-spacing:.16em;margin:14px 0 8px;">PISTAS DEL MUNDO</h3>
      ${cluesHtml}
      <h3 style="color:#5ee7ff;font:.7rem monospace;letter-spacing:.16em;margin:14px 0 8px;">TELEMETRÍA RECIENTE DEL EXOESQUELETO</h3>
      ${histHtml}
    `;
  }
}
