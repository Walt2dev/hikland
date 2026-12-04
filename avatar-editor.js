// avatar-editor.js - Editor de avatar por partes para la landing.
import { SKIN_LAYOUT } from './player/engine/skinTemplate.js';
import { saveLocalAvatar, setActiveAvatarId, LOCAL_AVATAR_ID } from './player/engine/avatars.js?v=20261205';

const CONFIG_KEY = 'hikland_avatar_editor_v2';
const OLD_CONFIG_KEY = 'hikland_avatar_editor_v1';
const SANDBOX_URL = 'player/sandbox.html?cyprex=1&autostart=1&seed=torre-roja&avatar=' +
  encodeURIComponent(LOCAL_AVATAR_ID);
const FACES = ['right', 'left', 'top', 'bottom', 'front', 'back'];

const HAIR_STYLES = [
  ['short', 'Corto'],
  ['long', 'Largo'],
  ['mohawk', 'Mohawk'],
  ['curly', 'Rizado'],
  ['ponytail', 'Coleta'],
  ['bald', 'Calvo']
];

const SHIRT_TEXTURES = [
  ['plain', 'Playera'],
  ['military', 'Militar'],
  ['urban', 'Urbana'],
  ['formal', 'Formal'],
  ['hippie', 'Hippie'],
  ['sport', 'Deportiva'],
  ['leather', 'Cuero'],
  ['stripes', 'Rayas'],
  ['custom', 'Personalizado (PNG)']
];

const SLEEVES = [
  ['none', 'Sin mangas'],
  ['short', 'Manga corta'],
  ['long', 'Manga larga']
];

const SHOES = [
  ['white', 'Tenis blancos'],
  ['black', 'Tenis negros'],
  ['brown', 'Tenis café'],
  ['gray', 'Tenis grises']
];

const SHOE_STYLES = {
  white: { shoe: '#f2f2f2', sole: '#b9b9b9', lace: '#2b2b2b' },
  black: { shoe: '#1b1b1f', sole: '#0a0a0c', lace: '#e8e8e8' },
  brown: { shoe: '#7a4a25', sole: '#4a2a12', lace: '#f0e6d2' },
  gray: { shoe: '#8a8f99', sole: '#5a5f68', lace: '#f2f2f2' }
};

const DEFAULTS = {
  name: '',
  skin: '#c98d6b',
  eye: '#2a2a33',
  hairStyle: 'short',
  hairColor: '#3a2417',
  shirtTexture: 'plain',
  shirtColorA: '#2f7cd6',
  shirtColorB: '#e8f1ff',
  sleeve: 'short',
  pantsColor: '#2a3550',
  shoes: 'white',
  customImage: null
};

const state = {
  ...DEFAULTS,
  customImg: null,
  els: {}
};

const fieldsRoot = document.getElementById('avatar-fields');

if (fieldsRoot) {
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
  buildFields();
  syncFields();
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

function isHex(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function loadConfig() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
  } catch (e) {
    raw = null;
  }

  if (!raw) {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_CONFIG_KEY) || 'null');
      if (old && old.parts) {
        if (typeof old.name === 'string') state.name = old.name;
        if (old.parts.head && isHex(old.parts.head.color)) state.skin = old.parts.head.color;
        if (old.parts.body && isHex(old.parts.body.color)) state.shirtColorA = old.parts.body.color;
        if (old.parts.legs && isHex(old.parts.legs.color)) state.pantsColor = old.parts.legs.color;
      }
    } catch (e) {
      /* sin configuración anterior */
    }
    return;
  }

  if (typeof raw.name === 'string') state.name = raw.name;
  for (const key of ['skin', 'eye', 'hairColor', 'shirtColorA', 'shirtColorB', 'pantsColor']) {
    if (isHex(raw[key])) state[key] = raw[key];
  }
  if (HAIR_STYLES.some(([value]) => value === raw.hairStyle)) state.hairStyle = raw.hairStyle;
  if (SHIRT_TEXTURES.some(([value]) => value === raw.shirtTexture)) state.shirtTexture = raw.shirtTexture;
  if (SLEEVES.some(([value]) => value === raw.sleeve)) state.sleeve = raw.sleeve;
  if (SHOES.some(([value]) => value === raw.shoes)) state.shoes = raw.shoes;

  if (typeof raw.customImage === 'string' && raw.customImage.startsWith('data:image/')) {
    state.customImage = raw.customImage;
    const img = new Image();
    img.onload = () => {
      state.customImg = img;
      render();
    };
    img.src = raw.customImage;
  }
}

function persistConfig() {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify({
      name: state.name,
      skin: state.skin,
      eye: state.eye,
      hairStyle: state.hairStyle,
      hairColor: state.hairColor,
      shirtTexture: state.shirtTexture,
      shirtColorA: state.shirtColorA,
      shirtColorB: state.shirtColorB,
      sleeve: state.sleeve,
      pantsColor: state.pantsColor,
      shoes: state.shoes,
      customImage: state.customImage
    }));
  } catch (e) {
    /* sin espacio: el avatar final igual se intenta guardar al continuar */
  }
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

function options(list, selected) {
  return list.map(([value, label]) =>
    `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`
  ).join('');
}

function buildFields() {
  fieldsRoot.innerHTML = `
    <div class="avatar-field-row">
      <div class="avatar-field">
        <span class="avatar-field-label">Piel</span>
        <input class="avatar-color" type="color" data-key="skin" value="${state.skin}" aria-label="Color de piel" />
      </div>
      <div class="avatar-field">
        <span class="avatar-field-label">Ojos</span>
        <input class="avatar-color" type="color" data-key="eye" value="${state.eye}" aria-label="Color de ojos" />
      </div>
    </div>

    <div class="avatar-field">
      <span class="avatar-field-label">Cabello</span>
      <span class="avatar-field-inline">
        <select class="avatar-select" data-key="hairStyle" aria-label="Peinado">${options(HAIR_STYLES, state.hairStyle)}</select>
        <input class="avatar-color" type="color" data-key="hairColor" value="${state.hairColor}" aria-label="Color de cabello" />
      </span>
    </div>

    <div class="avatar-field">
      <span class="avatar-field-label">Ropa</span>
      <span class="avatar-field-inline">
        <select class="avatar-select" data-key="shirtTexture" aria-label="Textura de ropa">${options(SHIRT_TEXTURES, state.shirtTexture)}</select>
        <button type="button" class="avatar-upload" id="shirt-upload">PNG</button>
        <button type="button" class="avatar-clear" id="shirt-clear" title="Quitar PNG"${state.customImage ? '' : ' hidden'}>×</button>
        <input class="avatar-file" id="shirt-file" type="file" accept="image/png,image/jpeg,image/webp" hidden />
      </span>
    </div>

    <div class="avatar-field-row">
      <div class="avatar-field">
        <span class="avatar-field-label">Color 1</span>
        <input class="avatar-color" type="color" data-key="shirtColorA" value="${state.shirtColorA}" aria-label="Color principal de ropa" />
      </div>
      <div class="avatar-field">
        <span class="avatar-field-label">Color 2</span>
        <input class="avatar-color" type="color" data-key="shirtColorB" value="${state.shirtColorB}" aria-label="Color secundario de ropa" />
      </div>
    </div>

    <div class="avatar-field">
      <span class="avatar-field-label">Mangas</span>
      <select class="avatar-select" data-key="sleeve" aria-label="Largo de mangas">${options(SLEEVES, state.sleeve)}</select>
    </div>

    <div class="avatar-field-row">
      <div class="avatar-field">
        <span class="avatar-field-label">Pantalón</span>
        <input class="avatar-color" type="color" data-key="pantsColor" value="${state.pantsColor}" aria-label="Color del pantalón" />
      </div>
      <div class="avatar-field">
        <span class="avatar-field-label">Zapatos</span>
        <select class="avatar-select" data-key="shoes" aria-label="Tenis">${options(SHOES, state.shoes)}</select>
      </div>
    </div>
  `;

  fieldsRoot.querySelectorAll('[data-key]').forEach((el) => {
    const update = () => {
      state[el.dataset.key] = el.value;
      render();
      persistConfig();
    };
    if (el.tagName === 'SELECT') el.addEventListener('change', update);
    else el.addEventListener('input', update);
  });

  const upload = fieldsRoot.querySelector('#shirt-upload');
  const clear = fieldsRoot.querySelector('#shirt-clear');
  const file = fieldsRoot.querySelector('#shirt-file');

  upload.addEventListener('click', () => file.click());
  file.addEventListener('change', () => {
    handleShirtFile(file.files && file.files[0]);
  });
  clear.addEventListener('click', () => {
    state.customImage = null;
    state.customImg = null;
    if (state.shirtTexture === 'custom') state.shirtTexture = 'plain';
    file.value = '';
    syncFields();
    render();
    persistConfig();
    setNote('PNG de ropa quitado.');
  });
}

function syncFields() {
  const root = state.els.fields || fieldsRoot;
  if (!root) return;
  root.querySelectorAll('[data-key]').forEach((el) => {
    const value = state[el.dataset.key];
    if (value != null) el.value = value;
  });
  const clear = root.querySelector('#shirt-clear');
  if (clear) clear.hidden = !state.customImage;
}

async function handleShirtFile(file) {
  if (!file) return;
  try {
    const dataUrl = await downscaleImage(file, 256);
    const img = await loadImage(dataUrl);
    state.customImage = dataUrl;
    state.customImg = img;
    state.shirtTexture = 'custom';
    syncFields();
    render();
    persistConfig();
    setNote('PNG de ropa aplicado.', 'ok');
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
// Composición del atlas 64x64
// ---------------------------------------------------------------------------

function forEachFace(partKey, fn) {
  const layout = SKIN_LAYOUT[partKey];
  if (!layout) return;
  for (const face of FACES) {
    const rect = layout[face];
    if (rect) fn(rect[0], rect[1], rect[2], rect[3], face);
  }
}

function shade(hex, amount) {
  const value = parseInt(String(hex).replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, (value >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((value >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (value & 0xff) + amount));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function rand(x, y, seed) {
  const value = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return value - Math.floor(value);
}

function composeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);

  drawSkin(ctx);
  drawHair(ctx);
  drawFace(ctx);
  drawShirt(ctx);
  drawPants(ctx);
  drawShoes(ctx);

  return canvas;
}

function drawSkin(ctx) {
  ctx.fillStyle = state.skin;
  forEachFace('head', (x, y, w, h) => ctx.fillRect(x, y, w, h));
  forEachFace('armR', (x, y, w, h) => ctx.fillRect(x, y, w, h));
  forEachFace('armL', (x, y, w, h) => ctx.fillRect(x, y, w, h));
}

function drawHair(ctx) {
  const style = state.hairStyle;
  if (style === 'bald') return;

  const color = state.hairColor;
  const top = SKIN_LAYOUT.head.top;
  const back = SKIN_LAYOUT.head.back;
  const front = SKIN_LAYOUT.head.front;
  const left = SKIN_LAYOUT.head.left;
  const right = SKIN_LAYOUT.head.right;

  ctx.fillStyle = color;

  if (style === 'mohawk') {
    ctx.fillRect(top[0] + 3, top[1], 2, top[3]);
    ctx.fillRect(back[0] + 3, back[1], 2, back[3]);
    ctx.fillRect(front[0] + 3, front[1], 2, 3);
    ctx.fillRect(left[0] + 3, left[1], 2, 2);
    ctx.fillRect(right[0] + 3, right[1], 2, 2);
    return;
  }

  ctx.fillRect(top[0], top[1], top[2], top[3]);
  ctx.fillRect(back[0], back[1], back[2], back[3]);

  const sideRows = style === 'long' ? 6 : 4;
  ctx.fillRect(left[0], left[1], left[2], sideRows);
  ctx.fillRect(right[0], right[1], right[2], sideRows);

  const fringeRows = style === 'curly' ? 3 : 2;
  ctx.fillRect(front[0], front[1], front[2], fringeRows);

  if (style === 'long') {
    ctx.fillRect(front[0], front[1], 1, 6);
    ctx.fillRect(front[0] + front[2] - 1, front[1], 1, 6);
  }

  if (style === 'curly') {
    for (let i = 0; i < front[2]; i += 2) {
      if (i % 4 === 0) ctx.fillRect(front[0] + i, front[1] + fringeRows, 1, 1);
    }
  }

  if (style === 'ponytail') {
    ctx.fillRect(back[0] + back[2] / 2 - 1, back[1] + 5, 2, 3);
    ctx.fillStyle = shade(color, -35);
    ctx.fillRect(back[0] + back[2] / 2 - 1, back[1] + 4, 2, 1);
  }

  ctx.fillStyle = shade(color, -25);
  ctx.fillRect(front[0], front[1] + fringeRows - 1, front[2], 1);
}

function drawFace(ctx) {
  const [x, y] = SKIN_LAYOUT.head.front;

  ctx.fillStyle = state.eye;
  ctx.fillRect(x + 2, y + 3, 2, 2);
  ctx.fillRect(x + 5, y + 3, 2, 2);

  ctx.fillStyle = shade(state.skin, -25);
  ctx.fillRect(x + 4, y + 5, 1, 1);

  ctx.fillStyle = shade(state.skin, -45);
  ctx.fillRect(x + 3, y + 6, 3, 1);
}

function drawShirt(ctx) {
  forEachFace('body', (x, y, w, h, face) => {
    drawShirtArea(ctx, x, y, w, h, face, false);
  });

  if (state.sleeve === 'none') return;

  const coverage = state.sleeve === 'long' ? 10 : 5;
  for (const partKey of ['armR', 'armL']) {
    forEachFace(partKey, (x, y, w, h, face) => {
      if (face === 'top' || face === 'bottom') {
        drawShirtArea(ctx, x, y, w, h, face, true);
        return;
      }
      const height = Math.min(coverage, h);
      drawShirtArea(ctx, x, y, w, height, face, true);
      if (height < h) {
        ctx.fillStyle = state.shirtColorB;
        ctx.fillRect(x, y + height - 1, w, 1);
      }
    });
  }
}

function drawShirtArea(ctx, x, y, w, h, face, sleeve) {
  const a = state.shirtColorA;
  const b = state.shirtColorB;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = a;
  ctx.fillRect(x, y, w, h);

  if (state.shirtTexture === 'custom' && state.customImg) {
    ctx.drawImage(state.customImg, 0, 0, state.customImg.width, state.customImg.height, x, y, w, h);
    ctx.restore();
    return;
  }

  switch (state.shirtTexture) {
    case 'plain': {
      if (!sleeve && (face === 'front' || face === 'back')) {
        ctx.fillStyle = b;
        ctx.fillRect(x + 2, y, Math.max(1, w - 4), 1);
      }
      break;
    }

    case 'military': {
      ctx.fillStyle = b;
      for (let yy = 0; yy < h; yy += 2) {
        for (let xx = 0; xx < w; xx += 2) {
          if (rand(xx + x, yy + y, 3) > 0.55) ctx.fillRect(x + xx, y + yy, 2, 2);
        }
      }
      if (!sleeve && face === 'front') {
        ctx.fillStyle = shade(b, -20);
        ctx.fillRect(x + 1, y + Math.floor(h * 0.5), Math.max(1, Math.floor(w / 2) - 1), 1);
      }
      break;
    }

    case 'urban': {
      ctx.fillStyle = b;
      for (const band of [1, 3, 5, 8]) {
        if (band < h) ctx.fillRect(x, y + band, w, 1);
      }
      if (!sleeve && face === 'front') ctx.fillRect(x + 2, y + 6, 3, 2);
      break;
    }

    case 'formal': {
      if (!sleeve && face === 'front') {
        ctx.fillStyle = b;
        ctx.fillRect(x + Math.floor(w / 2) - 1, y, 2, 5);

        ctx.fillStyle = shade(a, 25);
        ctx.beginPath();
        ctx.moveTo(x + Math.floor(w / 2) - 1, y);
        ctx.lineTo(x + 1, y + 4);
        ctx.lineTo(x + Math.floor(w / 2) - 1, y + 4);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x + Math.floor(w / 2) + 1, y);
        ctx.lineTo(x + w - 1, y + 4);
        ctx.lineTo(x + Math.floor(w / 2) + 1, y + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = shade(a, -35);
        ctx.fillRect(x + Math.floor(w / 2), y + 6, 1, 1);
        ctx.fillRect(x + Math.floor(w / 2), y + 8, 1, 1);
      } else {
        ctx.fillStyle = shade(a, 12);
        ctx.fillRect(x, y, w, h);
      }
      break;
    }

    case 'hippie': {
      ctx.fillStyle = b;
      const count = sleeve ? 3 : 6;
      for (let i = 0; i < count; i++) {
        const cx = x + ((i * 3 + 1) % w);
        const cy = y + ((i * 5 + 2) % h);
        ctx.beginPath();
        ctx.arc(cx, cy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!sleeve && face === 'front') {
        ctx.fillStyle = shade(b, -25);
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'sport': {
      ctx.fillStyle = b;
      ctx.fillRect(x + 1, y, 1, h);
      ctx.fillRect(x + w - 2, y, 1, h);
      if (!sleeve && face === 'front') {
        ctx.fillRect(x + 3, y + 4, 2, 4);
        ctx.fillRect(x + 2, y + 4, 1, 1);
      }
      break;
    }

    case 'leather': {
      ctx.strokeStyle = b;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 1, y);
      ctx.lineTo(x + w - 2, y + h - 1);
      ctx.stroke();
      ctx.fillStyle = b;
      for (let i = 0; i < h; i += 3) ctx.fillRect(x + 1, y + i, 1, 1);
      break;
    }

    case 'stripes': {
      for (let yy = 0; yy < h; yy++) {
        ctx.fillStyle = yy % 4 < 2 ? a : b;
        ctx.fillRect(x, y + yy, w, 1);
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

function drawPants(ctx) {
  const color = state.pantsColor;
  for (const partKey of ['legR', 'legL']) {
    forEachFace(partKey, (x, y, w, h, face) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      if (face === 'front' || face === 'back' || face === 'left' || face === 'right') {
        ctx.fillStyle = shade(color, -30);
        ctx.fillRect(x, y, w, 1);
      }
    });
  }
}

function drawShoes(ctx) {
  const style = SHOE_STYLES[state.shoes] || SHOE_STYLES.white;
  for (const partKey of ['legR', 'legL']) {
    forEachFace(partKey, (x, y, w, h, face) => {
      if (face === 'top') return;
      if (face === 'bottom') {
        ctx.fillStyle = style.sole;
        ctx.fillRect(x, y, w, h);
        return;
      }

      const shoeHeight = Math.min(3, h);
      ctx.fillStyle = style.shoe;
      ctx.fillRect(x, y + h - shoeHeight, w, shoeHeight);
      ctx.fillStyle = style.lace;
      ctx.fillRect(x + 1, y + h - shoeHeight, Math.max(1, w - 2), 1);
      ctx.fillStyle = shade(style.shoe, -18);
      ctx.fillRect(x, y + h - 2, w, 1);
      ctx.fillStyle = style.sole;
      ctx.fillRect(x, y + h - 1, w, 1);
    });
  }
}

// ---------------------------------------------------------------------------
// Vista previa
// ---------------------------------------------------------------------------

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
  ctx.ellipse(preview.width / 2, preview.height - 8, 7 * unit, 1.4 * unit, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const draw = (layoutKey, faceName, dx, dy, dw, dh) => {
    const layout = SKIN_LAYOUT[layoutKey];
    if (!layout || !layout[faceName]) return;
    const [sx, sy, sw, sh] = layout[faceName];
    ctx.drawImage(atlas, sx, sy, sw, sh, dx * unit, dy * unit, dw * unit, dh * unit);
  };

  draw('head', 'top', 4, 0, 8, 2);
  draw('head', 'left', 2, 2, 2, 8);
  draw('head', 'right', 12, 2, 2, 8);
  draw('head', 'front', 4, 2, 8, 8);
  draw('body', 'front', 4, 10, 8, 12);
  draw('armL', 'front', 0, 10, 4, 12);
  draw('armR', 'front', 12, 10, 4, 12);
  draw('legL', 'front', 4, 22, 4, 12);
  draw('legR', 'front', 8, 22, 4, 12);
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

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomize() {
  state.skin = pick(['#f2c6a0', '#c98d6b', '#8d5a3b', '#5a3a2a', '#e0b090']);
  state.eye = pick(['#2a2a33', '#3a6a8a', '#4a8a5a', '#7a4a2a']);
  state.hairStyle = pick(HAIR_STYLES.map(([value]) => value));
  state.hairColor = pick(['#1a1a1a', '#3a2417', '#7a4a25', '#d9b26a', '#8a5a9a', '#b0b0b0']);
  state.shirtTexture = pick(SHIRT_TEXTURES.filter(([value]) => value !== 'custom').map(([value]) => value));
  state.shirtColorA = pick(['#2f7cd6', '#d64545', '#3aa66b', '#8b5cf6', '#e0a020', '#2b2b2b']);
  state.shirtColorB = pick(['#ffffff', '#e8f1ff', '#ffd166', '#67e8b0', '#ff8fab', '#1a1a1a']);
  state.sleeve = pick(['none', 'short', 'long']);
  state.pantsColor = pick(['#2a3550', '#3a3a3a', '#5a4a3a', '#2f5a3a', '#6a2a3a']);
  state.shoes = pick(['white', 'black', 'brown', 'gray']);
  syncFields();
  render();
  persistConfig();
  setNote('Avatar aleatorio generado.');
}

function reset() {
  const name = state.name;
  Object.assign(state, DEFAULTS);
  state.name = name;
  state.customImg = null;
  const file = fieldsRoot.querySelector('#shirt-file');
  if (file) file.value = '';
  syncFields();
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
