// avatar-editor.js - Editor sencillo de avatar por partes para la landing.
import { SKIN_LAYOUT } from './player/engine/skinTemplate.js';
import { saveLocalAvatar, setActiveAvatarId, LOCAL_AVATAR_ID } from './player/engine/avatars.js?v=20261205';

const CONFIG_KEY = 'hikland_avatar_editor_v1';
const SANDBOX_URL = 'player/sandbox.html?cyprex=1&autostart=1&seed=torre-roja&avatar=' +
  encodeURIComponent(LOCAL_AVATAR_ID);
const FACES = ['right', 'left', 'top', 'bottom', 'front', 'back'];

const PART_DEFS = [
  { key: 'head', label: 'Cabeza', color: '#3d6fa8', atlas: ['head'] },
  { key: 'arms', label: 'Brazos', color: '#a86a3d', atlas: ['armR', 'armL'] },
  { key: 'body', label: 'Tronco', color: '#3d8a5c', atlas: ['body'] },
  { key: 'legs', label: 'Piernas', color: '#6a4fa8', atlas: ['legR', 'legL'] }
];

const PALETTE = [
  '#ff5d73', '#ffb703', '#7bd389', '#3ddcff', '#8b5cf6',
  '#ff8fab', '#f4a261', '#67e8b0', '#94a3b8', '#e2e8f0'
];

const state = {
  name: '',
  parts: {}
};

PART_DEFS.forEach(def => {
  state.parts[def.key] = { color: def.color, image: null, img: null, el: null };
});

const partsRoot = document.getElementById('avatar-parts');

if (partsRoot) {
  init();
}

function init() {
  const nameInput = document.getElementById('avatar-name');
  const saveBtn = document.getElementById('avatar-save');
  const continueBtn = document.getElementById('avatar-continue');
  const randomBtn = document.getElementById('avatar-random');
  const resetBtn = document.getElementById('avatar-reset');

  loadConfig();
  if (nameInput) nameInput.value = state.name || '';
  buildParts();
  render();

  if (nameInput) {
    nameInput.addEventListener('input', () => {
      state.name = nameInput.value;
      persistConfig();
    });
    nameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        continueToSandbox();
      }
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      try {
        saveAvatar();
        setNote('Avatar guardado. Ya está activo en este navegador.', 'ok');
      } catch (e) {
        setNote('No se pudo guardar el avatar. Revisa el espacio del navegador.', 'error');
      }
    });
  }

  if (continueBtn) continueBtn.addEventListener('click', continueToSandbox);
  if (randomBtn) randomBtn.addEventListener('click', randomize);
  if (resetBtn) resetBtn.addEventListener('click', reset);

  window.hiklandAvatar = {
    state,
    save: saveAvatar,
    continueToSandbox,
    composeAtlas
  };
}

// ---------------------------------------------------------------------------
// Persistencia del editor
// ---------------------------------------------------------------------------

function loadConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return;
    if (typeof raw.name === 'string') state.name = raw.name;
    for (const def of PART_DEFS) {
      const src = raw.parts && raw.parts[def.key];
      if (!src) continue;
      const part = state.parts[def.key];
      if (typeof src.color === 'string' && /^#[0-9a-f]{6}$/i.test(src.color)) {
        part.color = src.color;
      }
      if (typeof src.image === 'string' && src.image.startsWith('data:image/')) {
        const img = new Image();
        img.onload = () => render();
        img.src = src.image;
        part.image = src.image;
        part.img = img;
      }
    }
  } catch (e) {
    /* configuración inválida: se usan los valores por defecto */
  }
}

function persistConfig() {
  try {
    const parts = {};
    for (const def of PART_DEFS) {
      const part = state.parts[def.key];
      parts[def.key] = { color: part.color, image: part.image || null };
    }
    localStorage.setItem(CONFIG_KEY, JSON.stringify({ name: state.name, parts }));
  } catch (e) {
    /* sin espacio: el avatar final igual se intenta guardar al continuar */
  }
}

// ---------------------------------------------------------------------------
// UI de las partes
// ---------------------------------------------------------------------------

function buildParts() {
  partsRoot.innerHTML = '';
  for (const def of PART_DEFS) {
    const part = state.parts[def.key];
    const row = document.createElement('div');
    row.className = 'avatar-part';
    row.dataset.part = def.key;
    row.innerHTML = `
      <span class="avatar-part-label">${def.label}</span>
      <img class="avatar-thumb" alt="" hidden />
      <input class="avatar-color" type="color" value="${part.color}" aria-label="Color de ${def.label}" />
      <button type="button" class="avatar-upload">PNG</button>
      <button type="button" class="avatar-clear" title="Quitar PNG" hidden>×</button>
      <input class="avatar-file" type="file" accept="image/png,image/jpeg,image/webp" hidden />
    `;

    const color = row.querySelector('.avatar-color');
    const upload = row.querySelector('.avatar-upload');
    const clear = row.querySelector('.avatar-clear');
    const file = row.querySelector('.avatar-file');
    const thumb = row.querySelector('.avatar-thumb');

    color.addEventListener('input', () => {
      part.color = color.value;
      render();
      persistConfig();
    });

    upload.addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      handleFile(def.key, file.files && file.files[0]);
    });
    clear.addEventListener('click', () => {
      part.image = null;
      part.img = null;
      file.value = '';
      syncPartRow(def.key);
      render();
      persistConfig();
      setNote('PNG quitado de ' + def.label + '.');
    });

    part.el = { row, color, upload, clear, file, thumb };
    partsRoot.appendChild(row);
    syncPartRow(def.key);
  }
}

function syncPartRow(key) {
  const part = state.parts[key];
  if (!part || !part.el) return;
  part.el.color.value = part.color;
  const hasImage = !!(part.image && part.img);
  part.el.thumb.hidden = !hasImage;
  part.el.clear.hidden = !hasImage;
  if (hasImage) part.el.thumb.src = part.image;
  else part.el.thumb.removeAttribute('src');
}

async function handleFile(key, file) {
  if (!file) return;
  const def = PART_DEFS.find(item => item.key === key);
  if (!def) return;
  try {
    const dataUrl = await downscaleImage(file, 256);
    const img = await loadImage(dataUrl);
    const part = state.parts[key];
    part.image = dataUrl;
    part.img = img;
    syncPartRow(key);
    render();
    persistConfig();
    setNote('PNG aplicado a ' + def.label + '.', 'ok');
  } catch (e) {
    setNote('No se pudo cargar ese PNG.', 'error');
  }
}

function downscaleImage(file, maxSize) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen inválida'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Imagen inválida'));
    img.src = src;
  });
}

// ---------------------------------------------------------------------------
// Composición y vista previa
// ---------------------------------------------------------------------------

function composeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);

  for (const def of PART_DEFS) {
    const part = state.parts[def.key];
    for (const atlasKey of def.atlas) {
      const layout = SKIN_LAYOUT[atlasKey];
      if (!layout) continue;
      for (const face of FACES) {
        const rect = layout[face];
        if (!rect) continue;
        const [x, y, w, h] = rect;
        if (part.img) {
          ctx.drawImage(part.img, 0, 0, part.img.width, part.img.height, x, y, w, h);
        } else {
          ctx.fillStyle = part.color;
          ctx.fillRect(x, y, w, h);
        }
      }
    }
  }
  return canvas;
}

function drawPreview(atlas) {
  const preview = document.getElementById('avatar-preview');
  if (!preview) return;
  const ctx = preview.getContext('2d');
  const unit = 12;
  ctx.clearRect(0, 0, preview.width, preview.height);
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(preview.width / 2, 20 * unit + 6, 7 * unit, 1.4 * unit, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const drawFace = (layoutKey, dx, dy) => {
    const layout = SKIN_LAYOUT[layoutKey];
    if (!layout || !layout.front) return;
    const [sx, sy, sw, sh] = layout.front;
    ctx.drawImage(atlas, sx, sy, sw, sh, dx * unit, dy * unit, sw * unit, sh * unit);
  };

  drawFace('head', 4, 0);
  drawFace('body', 4, 8);
  drawFace('armL', 0, 8);
  drawFace('armR', 12, 8);
  drawFace('legL', 4, 20);
  drawFace('legR', 8, 20);
}

function drawAtlas(atlas) {
  const canvas = document.getElementById('avatar-atlas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas, 0, 0, 64, 64, 0, 0, canvas.width, canvas.height);
}

function render() {
  const atlas = composeAtlas();
  drawPreview(atlas);
  drawAtlas(atlas);
}

// ---------------------------------------------------------------------------
// Acciones
// ---------------------------------------------------------------------------

function saveAvatar() {
  const url = composeAtlas().toDataURL('image/png');
  const name = (state.name || '').trim() || 'Mi avatar';
  state.name = name;
  const avatar = saveLocalAvatar({ name, url });
  setActiveAvatarId(avatar.id);
  persistConfig();
  return avatar;
}

function continueToSandbox() {
  try {
    saveAvatar();
    try {
      localStorage.setItem('hikland_sandbox_cyprex', '1');
      localStorage.setItem('hikland_sandbox_last_seed', 'torre-roja');
      localStorage.setItem('hikland_sandbox_char', 'custom');
    } catch (e) {
      /* sin espacio: el sandbox igual recibe los parámetros de la URL */
    }
    window.location.href = SANDBOX_URL;
  } catch (e) {
    setNote('No se pudo guardar el avatar. Revisa el espacio del navegador.', 'error');
  }
}

function randomize() {
  for (const def of PART_DEFS) {
    const part = state.parts[def.key];
    part.color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    syncPartRow(def.key);
  }
  render();
  persistConfig();
  setNote('Colores aleatorios aplicados.');
}

function reset() {
  for (const def of PART_DEFS) {
    const part = state.parts[def.key];
    part.color = def.color;
    part.image = null;
    part.img = null;
    if (part.el) part.el.file.value = '';
    syncPartRow(def.key);
  }
  render();
  persistConfig();
  setNote('Editor restablecido.');
}

function setNote(text, kind) {
  const note = document.getElementById('avatar-note');
  if (!note) return;
  note.textContent = text;
  note.classList.toggle('ok', kind === 'ok');
  note.classList.toggle('error', kind === 'error');
}
