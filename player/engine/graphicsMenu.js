import { PROFILE_LABELS, profileOf, settingsForProfile, normalizeGraphics } from './graphics.js?v=20261230doom';

let injected = false;

function ensureStyle() {
  if (injected) return;
  injected = true;
  const style = document.createElement('style');
  style.id = 'graphics-menu-style';
  style.textContent = `
    #graphics-modal {
      position: fixed; inset: 0; z-index: 1700; display: none;
      align-items: center; justify-content: center; padding: 16px;
      background: rgba(4, 8, 16, .76); backdrop-filter: blur(10px);
    }
    #graphics-modal.show { display: flex; }

    #graphics-modal .graphics-panel {
      width: min(680px, 100%); max-height: 90vh; overflow: hidden;
      display: flex; flex-direction: column;
      border-radius: 22px;
      border: 1px solid rgba(110, 215, 255, .28);
      background: linear-gradient(165deg, rgba(14, 24, 44, .98), rgba(7, 12, 24, .99));
      box-shadow: 0 28px 80px rgba(0, 0, 0, .65), inset 0 1px 0 rgba(255, 255, 255, .07);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }

    .gfx-head {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 18px 22px 14px;
      border-bottom: 1px solid rgba(148, 163, 184, .14);
    }
    .gfx-head-title { display: flex; flex-direction: column; gap: 2px; }
    .gfx-head h2 {
      margin: 0; color: #f8fafc; font-size: 1.15rem; font-weight: 800; letter-spacing: .04em;
    }
    .gfx-head-sub {
      color: #94a3b8; font-size: .74rem;
    }
    .gfx-head-sub b { color: #fde68a; font-weight: 700; }
    .gfx-x {
      width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(148, 163, 184, .22);
      background: rgba(255, 255, 255, .04); color: #cbd5e1; font-size: 1.1rem; line-height: 1;
      cursor: pointer; transition: .15s ease;
    }
    .gfx-x:hover { background: rgba(255, 255, 255, .1); color: #fff; border-color: rgba(255, 255, 255, .35); }

    .gfx-body {
      padding: 18px 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 18px;
    }

    .gfx-section-label {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-bottom: 9px; color: #94a3b8; font-size: .68rem; font-weight: 800;
      letter-spacing: .12em; text-transform: uppercase;
    }
    .gfx-section-label span { color: #64748b; font-weight: 600; letter-spacing: 0; text-transform: none; font-size: .72rem; }

    /* Hero cards: Estilo visual */
    .gfx-style-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
    }
    .gfx-style-card {
      position: relative; padding: 10px; border-radius: 14px; cursor: pointer;
      border: 2px solid rgba(148, 163, 184, .18);
      background: rgba(15, 23, 42, .65);
      color: #e2e8f0; text-align: left;
      transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease, background .16s ease;
    }
    .gfx-style-card:hover {
      transform: translateY(-2px);
      border-color: rgba(125, 211, 252, .55);
      background: rgba(22, 34, 60, .82);
    }
    .gfx-style-card.active {
      border-color: #fbbf24;
      background: linear-gradient(155deg, rgba(251, 191, 36, .14), rgba(15, 23, 42, .92));
      box-shadow: 0 0 0 1px rgba(251, 191, 36, .35), 0 10px 24px rgba(0, 0, 0, .35);
    }
    .gfx-style-badge {
      position: absolute; top: 14px; right: 14px; z-index: 2;
      padding: 2px 7px; border-radius: 999px;
      background: #fbbf24; color: #111827;
      font-size: .58rem; font-weight: 900; letter-spacing: .06em;
      box-shadow: 0 2px 6px rgba(0, 0, 0, .4);
      opacity: 0; transform: scale(.9); transition: .15s ease;
    }
    .gfx-style-card.active .gfx-style-badge { opacity: 1; transform: scale(1); }

    .gfx-swatch {
      height: 54px; border-radius: 9px; margin-bottom: 9px; overflow: hidden;
      position: relative; border: 1px solid rgba(255, 255, 255, .1);
    }
    .gfx-swatch-off {
      background: linear-gradient(160deg, #1d4e89 0%, #3b82a6 48%, #e2a46f 76%, #1f2937 100%);
    }
    .gfx-swatch-cartoon {
      background: linear-gradient(180deg, #4ecbff 0%, #9ee6ff 55%, #6ee7a8 56%, #22c55e 100%);
      border: 2px solid #0f1224;
      box-shadow: inset -14px -10px 0 rgba(72, 68, 118, .28);
    }
    .gfx-swatch-doom {
      background:
        repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0px, rgba(0,0,0,.35) 2px, transparent 2px, transparent 4px),
        linear-gradient(180deg, #1b0b2e 0%, #7f1d1d 45%, #ea580c 66%, #110608 67%);
      border: 2px solid #050204;
      image-rendering: pixelated;
    }
    .gfx-swatch-shape {
      position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
      width: 34px; height: 22px; border-radius: 4px 4px 0 0;
    }
    .gfx-swatch-off .gfx-swatch-shape { background: linear-gradient(135deg, #cbd5e1, #475569); }
    .gfx-swatch-cartoon .gfx-swatch-shape { background: #ffda47; border: 2px solid #0f1224; border-bottom: 0; box-shadow: inset -10px 0 0 #d99b1e; }
    .gfx-swatch-doom .gfx-swatch-shape { background: #f97316; border: 2px solid #050204; border-bottom: 0; box-shadow: inset -14px 0 0 #450a0a; }

    .gfx-style-name { display: block; font-size: .84rem; font-weight: 800; color: #f8fafc; margin-bottom: 2px; }
    .gfx-style-desc { display: block; font-size: .68rem; color: #94a3b8; line-height: 1.3; }

    /* Presets de calidad */
    .gfx-preset-row {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
    }
    .gfx-preset-btn {
      padding: 9px 10px; border-radius: 12px; cursor: pointer;
      border: 1px solid rgba(148, 163, 184, .2);
      background: rgba(15, 23, 42, .65);
      color: #cbd5e1; font-size: .78rem; font-weight: 700;
      transition: .14s ease;
    }
    .gfx-preset-btn:hover { border-color: rgba(94, 231, 255, .45); color: #fff; }
    .gfx-preset-btn.active {
      border-color: #38bdf8;
      background: rgba(56, 189, 248, .18);
      color: #e0f2fe;
      box-shadow: 0 0 0 1px rgba(56, 189, 248, .3);
    }
    .gfx-preset-btn small { display: block; font-size: .62rem; font-weight: 500; color: #94a3b8; margin-top: 1px; }
    .gfx-preset-btn.active small { color: #bae6fd; }

    /* Chips de opciones rápidas */
    .gfx-chips {
      display: flex; flex-wrap: wrap; gap: 8px;
    }
    .gfx-chip {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 7px 12px; border-radius: 999px; cursor: pointer;
      border: 1px solid rgba(148, 163, 184, .22);
      background: rgba(15, 23, 42, .6);
      color: #cbd5e1; font-size: .75rem; font-weight: 600;
      user-select: none; transition: .14s ease;
    }
    .gfx-chip:hover { border-color: rgba(148, 163, 184, .45); color: #fff; }
    .gfx-chip input { accent-color: #38bdf8; width: 15px; height: 15px; margin: 0; cursor: pointer; }
    .gfx-chip:has(input:checked) {
      border-color: rgba(56, 189, 248, .55);
      background: rgba(56, 189, 248, .14);
      color: #e0f2fe;
    }

    /* Acordeón avanzado */
    details.gfx-adv {
      border-radius: 14px;
      border: 1px solid rgba(148, 163, 184, .18);
      background: rgba(6, 10, 20, .5);
    }
    details.gfx-adv > summary {
      list-style: none; cursor: pointer;
      padding: 11px 14px; color: #cbd5e1; font-size: .78rem; font-weight: 700;
      display: flex; align-items: center; justify-content: space-between;
      user-select: none;
    }
    details.gfx-adv > summary::-webkit-details-marker { display: none; }
    details.gfx-adv > summary span { color: #64748b; font-size: .7rem; font-weight: 600; }
    details.gfx-adv[open] > summary { border-bottom: 1px solid rgba(148, 163, 184, .14); color: #7dd3fc; }
    .gfx-adv-body { padding: 14px; }

    .graphics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }
    .graphics-grid label { display: grid; gap: 5px; color: #94a3b8; font-size: .72rem; font-weight: 600; }
    .graphics-grid select, .graphics-grid input[type=number] {
      width: 100%; padding: 8px 10px; border-radius: 10px;
      border: 1px solid rgba(148, 163, 184, .22);
      background: rgba(2, 6, 15, .75); color: #f1f5f9; font-size: .78rem;
    }
    .graphics-grid input[type=range] { width: 100%; accent-color: #38bdf8; }
    .graphics-grid input[type=color] {
      width: 100%; height: 34px; padding: 2px; border-radius: 10px;
      border: 1px solid rgba(148, 163, 184, .22); background: rgba(2, 6, 15, .75); cursor: pointer;
    }
    .graphics-grid label span[data-graphics-outline-thickness-label],
    .graphics-grid label span[data-graphics-render-distance-label],
    .graphics-grid label span[data-graphics-vignette-label] { color: #7dd3fc; font-weight: 700; }

    .gfx-status {
      min-height: 16px; color: #fde68a; font-size: .72rem; font-weight: 600;
      padding: 0 2px;
    }

    /* Footer sticky */
    .gfx-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 14px 22px;
      border-top: 1px solid rgba(148, 163, 184, .14);
      background: rgba(6, 10, 20, .85);
    }
    .gfx-btn-ghost {
      padding: 9px 14px; border-radius: 11px; cursor: pointer;
      border: 1px solid rgba(148, 163, 184, .24); background: transparent;
      color: #cbd5e1; font-size: .8rem; font-weight: 600; transition: .14s ease;
    }
    .gfx-btn-ghost:hover { border-color: rgba(248, 250, 252, .4); color: #fff; background: rgba(255, 255, 255, .05); }
    .gfx-btn-primary {
      padding: 10px 22px; border-radius: 11px; cursor: pointer;
      border: 0;
      background: linear-gradient(135deg, #fbbf24, #f59e0b);
      color: #0f172a; font-size: .84rem; font-weight: 800; letter-spacing: .02em;
      box-shadow: 0 6px 20px rgba(245, 158, 11, .35);
      transition: transform .12s ease, box-shadow .12s ease;
    }
    .gfx-btn-primary:hover { transform: translateY(-1px); box-shadow: 0 8px 26px rgba(245, 158, 11, .5); }

    .gfx-hidden-select { display: none; }

    #perf-monitor { position: fixed; right: 14px; bottom: 14px; z-index: 800; display: none; gap: 5px 9px; flex-wrap: wrap; max-width: 360px; padding: 7px 10px; border-radius: 9px; border: 1px solid rgba(102,217,255,.32); background: rgba(2,7,14,.78); color: #9fb0d0; font-size: .64rem; font-family: monospace; backdrop-filter: blur(5px); }
    #perf-monitor.show { display: flex; }
    #perf-monitor b { color: #5ee7ff; }
    #perf-monitor span { white-space: nowrap; }

    @media (max-width: 600px) {
      .gfx-style-grid { grid-template-columns: 1fr; }
      .gfx-preset-row { grid-template-columns: repeat(2, 1fr); }
      .graphics-grid { grid-template-columns: 1fr; }
      .gfx-head, .gfx-body, .gfx-foot { padding-left: 14px; padding-right: 14px; }
    }
  `;
  document.head.appendChild(style);
}

function ensureModal() {
  ensureStyle();
  let modal = document.getElementById('graphics-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'graphics-modal';
  modal.innerHTML = `
    <div class="graphics-panel" role="dialog" aria-modal="true" aria-label="Configuración gráfica">
      <div class="gfx-head">
        <div class="gfx-head-title">
          <h2>Gráficos y Estilo Visual</h2>
          <div class="gfx-head-sub">Perfil: <b data-graphics-profile>Media</b> · Resolución: <b data-graphics-resolution>100%</b></div>
        </div>
        <button type="button" class="gfx-x" data-graphics-close aria-label="Cerrar">×</button>
      </div>

      <div class="gfx-body">
        <!-- 1. Hero Visual Style Selector -->
        <section>
          <div class="gfx-section-label">
            Estilo visual del juego
            <span>Cambia todo el motor 3D al instante</span>
          </div>
          <select class="gfx-hidden-select" data-graphics="flatCartoon">
            <option value="off">Estándar (Original)</option>
            <option value="cartoon">Modern Flat Cartoon</option>
            <option value="doom">DOOM Retro / Brutal</option>
          </select>
          <div class="gfx-style-grid">
            <button type="button" class="gfx-style-card" data-style-pick="off">
              <span class="gfx-style-badge">ACTIVO</span>
              <div class="gfx-swatch gfx-swatch-off"><div class="gfx-swatch-shape"></div></div>
              <span class="gfx-style-name">Original</span>
              <span class="gfx-style-desc">Iluminación estándar y colores naturales.</span>
            </button>
            <button type="button" class="gfx-style-card" data-style-pick="cartoon">
              <span class="gfx-style-badge">ACTIVO</span>
              <div class="gfx-swatch gfx-swatch-cartoon"><div class="gfx-swatch-shape"></div></div>
              <span class="gfx-style-name">Flat Cartoon</span>
              <span class="gfx-style-desc">Cel-shading 3 tonos, tinta y color vibrante.</span>
            </button>
            <button type="button" class="gfx-style-card" data-style-pick="doom">
              <span class="gfx-style-badge">ACTIVO</span>
              <div class="gfx-swatch gfx-swatch-doom"><div class="gfx-swatch-shape"></div></div>
              <span class="gfx-style-name">DOOM Retro</span>
              <span class="gfx-style-desc">Pixelado, alto contraste, carmesí y scanlines.</span>
            </button>
          </div>
        </section>

        <!-- 2. Presets rápidos de rendimiento -->
        <section>
          <div class="gfx-section-label">
            Calidad / Rendimiento
            <span>Elige un perfil rápido</span>
          </div>
          <select class="gfx-hidden-select" data-graphics="profile">
            <option value="low">Fluida (Baja)</option>
            <option value="medium">Equilibrada (Media)</option>
            <option value="high">Vívida (Alta)</option>
            <option value="ultra">Estética (Máxima)</option>
            <option value="custom">Personalizada</option>
          </select>
          <div class="gfx-preset-row">
            <button type="button" class="gfx-preset-btn" data-preset-pick="low">Fluida<small>Más FPS</small></button>
            <button type="button" class="gfx-preset-btn" data-preset-pick="medium">Equilibrada<small>Recomendado</small></button>
            <button type="button" class="gfx-preset-btn" data-preset-pick="high">Vívida<small>Alta calidad</small></button>
            <button type="button" class="gfx-preset-btn" data-preset-pick="ultra">Máxima<small>Todo al tope</small></button>
          </div>
        </section>

        <!-- 3. Opciones rápidas esenciales -->
        <section>
          <div class="gfx-chips">
            <label class="gfx-chip"><input type="checkbox" data-graphics="showFps"> Mostrar FPS</label>
            <label class="gfx-chip"><input type="checkbox" data-graphics="autoQuality"> Ajuste automático</label>
            <label class="gfx-chip"><input type="checkbox" data-graphics="clouds"> Nubes</label>
          </div>
        </section>

        <!-- 4. Opciones avanzadas ocultas por defecto -->
        <details class="gfx-adv">
          <summary>Ajustes avanzados <span>Sombras, resolución, contornos y efectos</span></summary>
          <div class="gfx-adv-body">
            <div class="graphics-grid">
              <label>Resolución de renderizado
                <select data-graphics="resolution">
                  <option value="0.5">50%</option>
                  <option value="0.75">75%</option>
                  <option value="1">100%</option>
                </select>
              </label>
              <label>Sombras
                <select data-graphics="shadows">
                  <option value="off">Desactivadas</option>
                  <option value="low">Bajas</option>
                  <option value="medium">Medias</option>
                  <option value="high">Altas</option>
                </select>
              </label>
              <label>Distancia de dibujado
                <select data-graphics="view">
                  <option value="low">Baja</option>
                  <option value="medium">Media</option>
                  <option value="high">Alta</option>
                </select>
              </label>
              <label>Límite de FPS
                <select data-graphics="fpsLimit">
                  <option value="0">Sin límite</option>
                  <option value="30">30 FPS</option>
                  <option value="60">60 FPS</option>
                  <option value="90">90 FPS</option>
                  <option value="120">120 FPS</option>
                </select>
              </label>
              <label>Distancia manual (m) <span data-graphics-render-distance-label>Auto</span>
                <input type="range" data-graphics="renderDistance" min="0" max="1500" step="10" value="0" />
              </label>
              <label>Intensidad de viñeta <span data-graphics-vignette-label>45%</span>
                <input type="range" data-graphics="vignette" min="0" max="1" step="0.05" value="0.45" />
              </label>
              <label>Partículas
                <select data-graphics="particles">
                  <option value="off">Desactivadas</option>
                  <option value="low">Bajas</option>
                  <option value="medium">Medias</option>
                  <option value="high">Altas</option>
                </select>
              </label>
              <label>Efectos visuales
                <select data-graphics="effects">
                  <option value="low">Bajo</option>
                  <option value="medium">Medio</option>
                  <option value="high">Alto</option>
                </select>
              </label>
              <label>Antialiasing
                <select data-graphics="antialias">
                  <option value="true">Activado</option>
                  <option value="false">Desactivado</option>
                </select>
              </label>
              <label>Postprocesamiento
                <select data-graphics="postprocess">
                  <option value="true">Activado</option>
                  <option value="false">Desactivado</option>
                </select>
              </label>
              <label>Grosor del contorno <span data-graphics-outline-thickness-label>0.008</span>
                <input type="range" data-graphics="outlineThickness" min="0.001" max="0.03" step="0.001" value="0.008" />
              </label>
              <label>Color del contorno
                <input type="color" data-graphics="outlineColor" value="#0f1a29" />
              </label>
            </div>
            <div class="gfx-chips" style="margin-top:12px;">
              <label class="gfx-chip"><input type="checkbox" data-graphics="comic"> Modo cómic (sin sombras)</label>
              <label class="gfx-chip"><input type="checkbox" data-graphics="outline"> Contorno cel global</label>
            </div>
          </div>
        </details>

        <div class="gfx-status" data-graphics-warning></div>
      </div>

      <div class="gfx-foot">
        <button type="button" class="gfx-btn-ghost" data-graphics-restore>Restaurar</button>
        <button type="button" class="gfx-btn-primary" data-graphics-apply>Aplicar cambios</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  return modal;
}

function readForm(modal) {
  const value = key => {
    const input = modal.querySelector('[data-graphics="' + key + '"]');
    if (!input) return undefined;
    if (input.type === 'checkbox') return input.checked;
    if (input.tagName === 'SELECT') {
      if (input.value === 'true') return true;
      if (input.value === 'false') return false;
      const num = Number(input.value);
      return Number.isFinite(num) && input.value !== '' ? num : input.value;
    }
    return input.value;
  };
  return {
    profile: value('profile'),
    resolution: value('resolution'),
    shadows: value('shadows'),
    view: value('view'),
    renderDistance: value('renderDistance'),
    particles: value('particles'),
    effects: value('effects'),
    antialias: value('antialias'),
    postprocess: value('postprocess'),
    vignette: value('vignette'),
    fpsLimit: value('fpsLimit'),
    showFps: value('showFps'),
    autoQuality: value('autoQuality'),
    comic: value('comic'),
    flatCartoon: value('flatCartoon'),
    outline: value('outline'),
    outlineThickness: value('outlineThickness'),
    outlineColor: value('outlineColor'),
    clouds: value('clouds')
  };
}

function syncVisualCards(modal, s) {
  const styleVal = (s.flatCartoon === 'cartoon' || s.flatCartoon === 'doom') ? s.flatCartoon : 'off';
  modal.querySelectorAll('[data-style-pick]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-style-pick') === styleVal);
  });
  const profile = profileOf(s);
  modal.querySelectorAll('[data-preset-pick]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-preset-pick') === profile);
  });
}

function writeForm(modal, settings) {
  const s = normalizeGraphics(settings);
  const set = (key, value) => {
    const input = modal.querySelector('[data-graphics="' + key + '"]');
    if (!input) return;
    if (input.type === 'checkbox') input.checked = !!value;
    else input.value = typeof value === 'boolean' ? String(value) : String(value);
  };
  for (const key of ['resolution', 'shadows', 'view', 'renderDistance', 'particles', 'effects', 'antialias', 'postprocess', 'vignette', 'fpsLimit', 'showFps', 'autoQuality', 'comic', 'flatCartoon', 'outline', 'outlineThickness', 'outlineColor', 'clouds']) set(key, s[key]);
  const profile = profileOf(s);
  modal.querySelector('[data-graphics="profile"]').value = profile;
  modal.querySelector('[data-graphics-profile]').textContent = PROFILE_LABELS[profile] || 'Personalizada';
  modal.querySelector('[data-graphics-resolution]').textContent = Math.round(s.resolution * 100) + '%';
  const rdLabel = modal.querySelector('[data-graphics-render-distance-label]');
  if (rdLabel) rdLabel.textContent = s.renderDistance > 0 ? s.renderDistance + ' m' : 'Auto';
  const vigLabel = modal.querySelector('[data-graphics-vignette-label]');
  if (vigLabel) vigLabel.textContent = Math.round(s.vignette * 100) + '%';
  const otLabel = modal.querySelector('[data-graphics-outline-thickness-label]');
  if (otLabel) otLabel.textContent = s.outlineThickness;
  syncVisualCards(modal, s);
  return s;
}

export function openGraphicsPanel(options = {}) {
  const modal = ensureModal();
  let settings = normalizeGraphics(options.getSettings ? options.getSettings() : {});
  writeForm(modal, settings);
  const warning = modal.querySelector('[data-graphics-warning]');
  if (warning) warning.textContent = '';

  const onProfile = () => {
    const select = modal.querySelector('[data-graphics="profile"]');
    if (select.value !== 'custom') {
      settings = {
        ...settingsForProfile(select.value),
        showFps: settings.showFps,
        autoQuality: settings.autoQuality,
        fpsLimit: settings.fpsLimit,
        vignette: settings.vignette,
        comic: settings.comic,
        flatCartoon: settings.flatCartoon,
        clouds: settings.clouds
      };
      writeForm(modal, settings);
    }
  };
  const onField = () => {
    settings = normalizeGraphics(readForm(modal));
    writeForm(modal, settings);
  };

  const profileSelect = modal.querySelector('[data-graphics="profile"]');
  const styleSelect = modal.querySelector('[data-graphics="flatCartoon"]');
  profileSelect.onchange = onProfile;

  modal.querySelectorAll('[data-style-pick]').forEach(btn => {
    btn.onclick = () => {
      styleSelect.value = btn.getAttribute('data-style-pick') || 'off';
      settings = normalizeGraphics(readForm(modal));
      syncVisualCards(modal, settings);
      if (options.onApply) options.onApply(settings);
      if (warning) warning.textContent = 'Estilo aplicado en vivo.';
    };
  });

  modal.querySelectorAll('[data-preset-pick]').forEach(btn => {
    btn.onclick = () => {
      profileSelect.value = btn.getAttribute('data-preset-pick') || 'medium';
      onProfile();
    };
  });

  modal.querySelectorAll('[data-graphics]').forEach(input => {
    if (input === profileSelect) return;
    input.onchange = onField;
    if (input.type === 'range') input.oninput = onField;
  });

  modal.querySelector('[data-graphics-apply]').onclick = () => {
    settings = normalizeGraphics(readForm(modal));
    if (options.onApply) options.onApply(settings);
    writeForm(modal, settings);
    if (warning) warning.textContent = 'Cambios aplicados.';
  };
  modal.querySelector('[data-graphics-restore]').onclick = () => {
    if (options.onRestore) settings = options.onRestore();
    else settings = normalizeGraphics({ profile: 'medium', ...settingsForProfile('medium'), flatCartoon: 'off' });
    writeForm(modal, settings);
    if (options.onApply) options.onApply(settings);
    if (warning) warning.textContent = 'Valores restaurados.';
  };
  const close = () => {
    modal.classList.remove('show');
    if (options.onClose) options.onClose();
  };
  modal.querySelector('[data-graphics-close]').onclick = close;
  modal.onclick = event => { if (event.target === modal) close(); };
  modal.classList.add('show');
  return { close, refresh: () => writeForm(modal, options.getSettings ? options.getSettings() : settings) };
}
