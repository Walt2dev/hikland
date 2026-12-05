import { normalizeAudio, DEFAULT_AUDIO } from './audioSettings.js';

let injected = false;

function ensureStyle() {
  if (injected) return;
  injected = true;
  const style = document.createElement('style');
  style.id = 'audio-menu-style';
  style.textContent = `
    #audio-modal { position: fixed; inset: 0; z-index: 1700; display: none; align-items: center; justify-content: center; padding: 18px; background: rgba(3,7,14,.72); backdrop-filter: blur(7px); }
    #audio-modal.show { display: flex; }
    #audio-modal .audio-panel { width: min(560px, 100%); max-height: 90vh; overflow-y: auto; padding: 20px; border-radius: 18px; border: 1px solid rgba(125,255,174,.34); background: linear-gradient(155deg, #0c192d, #060c18); box-shadow: 0 24px 60px rgba(0,0,0,.55); }
    .audio-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .audio-head h2 { color: #7dffae; font-size: 1.12rem; letter-spacing: .06em; }
    .audio-row { display: grid; gap: 14px; }
    .audio-row label { display: grid; gap: 6px; color: #9fb0d0; font-size: .72rem; }
    .audio-row .audio-label { display: flex; justify-content: space-between; align-items: baseline; }
    .audio-row .audio-label b { color: #7dffae; font-weight: 600; }
    .audio-row input[type=range] { width: 100%; accent-color: #7dffae; }
    .audio-check { display: flex; align-items: center; gap: 8px; margin-top: 10px; color: #c7d7ef; font-size: .74rem; }
    .audio-check input { accent-color: #7dffae; }
    .audio-warning { margin-top: 10px; padding: 8px 10px; border-radius: 8px; border: 1px solid rgba(125,255,174,.35); background: rgba(125,255,174,.08); color: #c9ffdc; font-size: .7rem; line-height: 1.45; }
    .audio-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
    .audio-actions .abtn { flex: 1; min-width: 120px; padding: 10px 14px; border-radius: 10px; border: 1px solid rgba(142,172,220,.28); background: rgba(1,5,12,.65); color: #eaf0ff; cursor: pointer; font-weight: 600; letter-spacing: .02em; }
    .audio-actions .abtn:hover { border-color: rgba(125,255,174,.5); }
    .audio-actions .abtn.primary { border-color: transparent; background: linear-gradient(135deg, #2ec4b6, #1a8f86); color: #06111d; }
    .audio-actions .abtn.primary:hover { filter: brightness(1.08); }
    .audio-actions .abtn.ghost { background: rgba(1,5,12,.4); }
  `;
  document.head.appendChild(style);
}

function ensureModal() {
  ensureStyle();
  let modal = document.getElementById('audio-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'audio-modal';
  modal.innerHTML = `
    <div class="audio-panel">
      <div class="audio-head">
        <h2>CONFIGURACIÓN DE AUDIO</h2>
        <button class="abtn ghost" data-audio-close>Cerrar</button>
      </div>
      <div class="audio-row">
        <label>
          <span class="audio-label"><span>Volumen general</span><b data-audio-master>55%</b></span>
          <input type="range" data-audio="master" min="0" max="1" step="0.01" value="0.55" />
        </label>
        <label>
          <span class="audio-label"><span>Volumen de música</span><b data-audio-music>70%</b></span>
          <input type="range" data-audio="music" min="0" max="1" step="0.01" value="0.7" />
        </label>
        <label>
          <span class="audio-label"><span>Volumen de efectos</span><b data-audio-sfx>82%</b></span>
          <input type="range" data-audio="sfx" min="0" max="1" step="0.01" value="0.82" />
        </label>
      </div>
      <label class="audio-check"><input type="checkbox" data-audio="musicEnabled"> Música ambiental activada</label>
      <div class="audio-warning" data-audio-warning></div>
      <div class="audio-actions">
        <button class="abtn primary" data-audio-apply>Aplicar cambios</button>
        <button class="abtn ghost" data-audio-restore>Restaurar valores</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  return modal;
}

function readForm(modal) {
  const value = key => {
    const input = modal.querySelector('[data-audio="' + key + '"]');
    if (!input) return undefined;
    if (input.type === 'checkbox') return input.checked;
    const num = Number(input.value);
    return Number.isFinite(num) ? num : input.value;
  };
  return {
    master: value('master'),
    music: value('music'),
    sfx: value('sfx'),
    musicEnabled: value('musicEnabled')
  };
}

function writeForm(modal, settings) {
  const s = normalizeAudio(settings);
  const set = (key, value) => {
    const input = modal.querySelector('[data-audio="' + key + '"]');
    if (!input) return;
    if (input.type === 'checkbox') input.checked = !!value;
    else input.value = value;
  };
  for (const key of ['master', 'music', 'sfx']) set(key, s[key]);
  set('musicEnabled', s.musicEnabled);
  modal.querySelector('[data-audio-master]').textContent = Math.round(s.master * 100) + '%';
  modal.querySelector('[data-audio-music]').textContent = Math.round(s.music * 100) + '%';
  modal.querySelector('[data-audio-sfx]').textContent = Math.round(s.sfx * 100) + '%';
  return s;
}

export function openAudioPanel(options = {}) {
  const modal = ensureModal();
  let settings = normalizeAudio(options.getSettings ? options.getSettings() : {});
  writeForm(modal, settings);
  const warning = modal.querySelector('[data-audio-warning]');
  if (warning) warning.textContent = '';

  const onField = () => {
    settings = normalizeAudio(readForm(modal));
    modal.querySelector('[data-audio-master]').textContent = Math.round(settings.master * 100) + '%';
    modal.querySelector('[data-audio-music]').textContent = Math.round(settings.music * 100) + '%';
    modal.querySelector('[data-audio-sfx]').textContent = Math.round(settings.sfx * 100) + '%';
  };

  modal.querySelectorAll('[data-audio]').forEach(input => {
    if (input.type === 'range') {
      input.oninput = onField;
      input.onchange = onField;
    } else {
      input.onchange = onField;
    }
  });

  modal.querySelector('[data-audio-apply]').onclick = () => {
    settings = normalizeAudio(readForm(modal));
    if (options.onApply) options.onApply(settings);
    if (warning) warning.textContent = 'Cambios de audio aplicados.';
    writeForm(modal, settings);
  };
  modal.querySelector('[data-audio-restore]').onclick = () => {
    if (options.onRestore) settings = options.onRestore();
    else settings = normalizeAudio(DEFAULT_AUDIO);
    writeForm(modal, settings);
    if (options.onApply) options.onApply(settings);
    if (warning) warning.textContent = 'Valores de audio restaurados.';
  };
  const close = () => {
    modal.classList.remove('show');
    if (options.onClose) options.onClose();
  };
  modal.querySelector('[data-audio-close]').onclick = close;
  modal.onclick = event => { if (event.target === modal) close(); };
  modal.classList.add('show');
  return { close, refresh: () => writeForm(modal, options.getSettings ? options.getSettings() : settings) };
}
