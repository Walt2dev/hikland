import { PROFILE_LABELS, profileOf, settingsForProfile, normalizeGraphics } from './graphics.js?v=20261230doom';

let injected = false;

function ensureStyle() {
  if (injected) return;
  injected = true;
  const style = document.createElement('style');
  style.id = 'graphics-menu-style';
  style.textContent = `
    #graphics-modal { position: fixed; inset: 0; z-index: 1700; display: none; align-items: center; justify-content: center; padding: 18px; background: rgba(3,7,14,.72); backdrop-filter: blur(7px); }
    #graphics-modal.show { display: flex; }
    #graphics-modal .graphics-panel { width: min(640px, 100%); max-height: 90vh; overflow-y: auto; padding: 20px; border-radius: 18px; border: 1px solid rgba(102,217,255,.34); background: linear-gradient(155deg, #0c192d, #060c18); box-shadow: 0 24px 60px rgba(0,0,0,.55); }
    .graphics-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .graphics-head h2 { color: #5ee7ff; font-size: 1.12rem; letter-spacing: .06em; }
    .graphics-head-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
    .graphics-profile-line { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; color: #9fb0d0; font-size: .72rem; }
    .graphics-profile-line b { color: #ffd166; }
    .graphics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 12px; }
    .graphics-grid label { display: grid; gap: 5px; color: #9fb0d0; font-size: .72rem; }
    .graphics-grid select, .graphics-grid input[type=number] { width: 100%; padding: 8px 9px; border-radius: 8px; border: 1px solid rgba(142,172,220,.24); background: rgba(1,5,12,.65); color: #eaf0ff; }
    .graphics-grid input[type=range] { width: 100%; accent-color: #5ee7ff; }
    .graphics-grid input[type=color] { width: 100%; height: 34px; padding: 0; border: 1px solid rgba(142,172,220,.24); border-radius: 8px; background: rgba(1,5,12,.65); cursor: pointer; }
    .graphics-grid label span[data-graphics-outline-thickness-label] { color: #5ee7ff; font-size: .66rem; }
    .graphics-grid label span[data-graphics-render-distance-label], .graphics-grid label span[data-graphics-vignette-label] { color: #5ee7ff; font-size: .66rem; }
    .graphics-check { display: flex; align-items: center; gap: 7px; margin-top: 10px; color: #c7d7ef; font-size: .74rem; }
    .graphics-check input { accent-color: #5ee7ff; }
    .graphics-warning { margin-top: 10px; padding: 8px 10px; border-radius: 8px; border: 1px solid rgba(255,154,60,.35); background: rgba(255,154,60,.08); color: #ffd7a8; font-size: .7rem; line-height: 1.45; }
    .graphics-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
    .graphics-actions .btn { flex: 1; min-width: 120px; }
    #perf-monitor { position: fixed; right: 14px; bottom: 14px; z-index: 800; display: none; gap: 5px 9px; flex-wrap: wrap; max-width: 360px; padding: 7px 10px; border-radius: 9px; border: 1px solid rgba(102,217,255,.32); background: rgba(2,7,14,.78); color: #9fb0d0; font-size: .64rem; font-family: monospace; backdrop-filter: blur(5px); }
    #perf-monitor.show { display: flex; }
    #perf-monitor b { color: #5ee7ff; }
    #perf-monitor span { white-space: nowrap; }
    @media (max-width: 620px) { .graphics-grid { grid-template-columns: 1fr; } }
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
    <div class="graphics-panel">
      <div class="graphics-head">
        <h2>CONFIGURACIÓN GRÁFICA</h2>
        <div class="graphics-head-actions">
          <button class="btn small" data-graphics-apply>Aplicar cambios</button>
          <button class="btn small ghost" data-graphics-close>Cerrar</button>
        </div>
      </div>
      <div class="graphics-profile-line">
        <span>Perfil actual: <b data-graphics-profile>Media</b></span>
        <span>Resolución: <b data-graphics-resolution>100%</b></span>
      </div>
      <div class="graphics-grid">
        <label>Calidad gráfica
          <select data-graphics="profile">
            <option value="low">Fluida (Baja)</option>
            <option value="medium">Equilibrada (Media)</option>
            <option value="high">Vívida (Alta)</option>
            <option value="ultra">Estética (Máxima)</option>
            <option value="custom">Personalizada</option>
          </select>
        </label>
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
        <label>Distancia de dibujado (m) <span data-graphics-render-distance-label>Auto</span>
          <input type="range" data-graphics="renderDistance" min="0" max="1500" step="10" value="0" />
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
        <label>Límite de FPS
          <select data-graphics="fpsLimit">
            <option value="0">Sin límite</option>
            <option value="30">30 FPS</option>
            <option value="60">60 FPS</option>
            <option value="90">90 FPS</option>
            <option value="120">120 FPS</option>
          </select>
        </label>
        <label>Intensidad de viñeta <span data-graphics-vignette-label>45%</span>
          <input type="range" data-graphics="vignette" min="0" max="1" step="0.05" value="0.45" />
        </label>
        <label>Grosor del contorno <span data-graphics-outline-thickness-label>0.008</span>
          <input type="range" data-graphics="outlineThickness" min="0.001" max="0.03" step="0.001" value="0.008" />
        </label>
        <label>Motor de estilo visual
          <select data-graphics="flatCartoon">
            <option value="off">Estándar (Original)</option>
            <option value="cartoon">Modern Flat Cartoon (Cel-Shaded + Tinta)</option>
            <option value="doom">DOOM Retro / Brutal (Pixel + Paleta + Scanlines)</option>
          </select>
        </label>
        <label>Color del contorno
          <input type="color" data-graphics="outlineColor" value="#0f1a29" />
        </label>
      </div>
      <label class="graphics-check"><input type="checkbox" data-graphics="showFps"> Mostrar FPS y métricas</label>
      <label class="graphics-check"><input type="checkbox" data-graphics="autoQuality"> Ajuste automático de calidad</label>
      <label class="graphics-check"><input type="checkbox" data-graphics="comic"> Modo cómic (sin sombras ni espejos)</label>
      <label class="graphics-check"><input type="checkbox" data-graphics="outline"> Contorno de dibujo (cel)</label>
      <label class="graphics-check"><input type="checkbox" data-graphics="clouds"> Nubes</label>
      <div class="graphics-warning" data-graphics-warning></div>
      <div class="graphics-actions">
        <button class="btn ghost" data-graphics-restore>Restaurar valores</button>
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
    const profile = profileOf(settings);
    modal.querySelector('[data-graphics="profile"]').value = profile;
    modal.querySelector('[data-graphics-profile]').textContent = PROFILE_LABELS[profile] || 'Personalizada';
    modal.querySelector('[data-graphics-resolution]').textContent = Math.round(settings.resolution * 100) + '%';
    const rdLabel = modal.querySelector('[data-graphics-render-distance-label]');
    if (rdLabel) rdLabel.textContent = settings.renderDistance > 0 ? settings.renderDistance + ' m' : 'Auto';
    const vigLabel = modal.querySelector('[data-graphics-vignette-label]');
    if (vigLabel) vigLabel.textContent = Math.round(settings.vignette * 100) + '%';
    const otLabel = modal.querySelector('[data-graphics-outline-thickness-label]');
    if (otLabel) otLabel.textContent = settings.outlineThickness;
  };
  const profileSelect = modal.querySelector('[data-graphics="profile"]');
  profileSelect.onchange = onProfile;
  modal.querySelectorAll('[data-graphics]').forEach(input => {
    if (input === profileSelect) return;
    input.onchange = onField;
    if (input.type === 'range') input.oninput = onField;
  });
  modal.querySelector('[data-graphics-apply]').onclick = () => {
    settings = normalizeGraphics(readForm(modal));
    if (options.onApply) options.onApply(settings);
    const p = profileOf(settings);
    if (p === 'custom') profileSelect.value = 'custom';
    if (warning) warning.textContent = 'Cambios aplicados. El antialiasing puede requerir recargar la página para cambiar realmente.';
    writeForm(modal, settings);
  };
  modal.querySelector('[data-graphics-restore]').onclick = () => {
    if (options.onRestore) settings = options.onRestore();
    else settings = normalizeGraphics({ profile: 'medium', ...settingsForProfile('medium') });
    writeForm(modal, settings);
    if (options.onApply) options.onApply(settings);
    if (warning) warning.textContent = 'Valores restaurados al perfil Medio.';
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
