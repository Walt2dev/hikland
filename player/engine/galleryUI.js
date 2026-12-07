// galleryUI.js - Galeria de fotos y audios (IndexedDB).
import { mediaStore } from './mediaStore.js';

let root = null;
let currentTab = 'photos';
let options = {};
let opened = false;
let frameStyle = null;

function ensureRoot() {
  if (root) return root;
  const style = document.createElement('style');
  style.textContent = `
    #hk-gallery { position: fixed; inset: 0; z-index: 2700; display: none; align-items: center; justify-content: center; padding: 18px; background: rgba(3,6,12,.9); backdrop-filter: blur(8px); }
    #hk-gallery.show { display: flex; }
    #hk-gallery .hk-gal-panel { width: min(1120px, 97vw); height: min(780px, 94vh); display: flex; flex-direction: column; border-radius: 18px; border: 1px solid rgba(125,255,174,.28); background: linear-gradient(150deg, #0c1828, #070d17); box-shadow: 0 28px 80px rgba(0,0,0,.65); color: #dfe8ff; overflow: hidden; }
    #hk-gallery .hk-gal-head { display: flex; align-items: center; gap: 10px; padding: 13px 18px; border-bottom: 1px solid rgba(120,150,190,.18); }
    #hk-gallery .hk-gal-head h2 { margin: 0; font-size: 1rem; letter-spacing: .08em; color: #7dffae; flex: 1; }
    #hk-gallery .hk-gal-tab { padding: 6px 14px; border-radius: 999px; border: 1px solid rgba(125,255,174,.25); background: rgba(8,18,30,.6); color: #9fc4dd; font: 700 .68rem monospace; cursor: pointer; }
    #hk-gallery .hk-gal-tab.active { background: rgba(125,255,174,.16); border-color: rgba(125,255,174,.7); color: #eafff2; }
    #hk-gallery .hk-gal-body { flex: 1; min-height: 0; overflow-y: auto; padding: 16px; }
    #hk-gallery .hk-gal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
    #hk-gallery .hk-gal-card { border-radius: 12px; border: 1px solid rgba(120,150,190,.18); background: rgba(8,14,24,.72); overflow: hidden; display: flex; flex-direction: column; }
    #hk-gallery .hk-gal-card img { width: 100%; height: 130px; object-fit: cover; display: block; background: #05080e; }
    #hk-gallery .hk-gal-card.hk-frame-wood img { outline: 6px solid #7a5230; outline-offset: -6px; }
    #hk-gallery .hk-gal-card.hk-frame-metal img { outline: 6px solid #9aa4b2; outline-offset: -6px; }
    #hk-gallery .hk-gal-card .hk-gal-audioart { height: 130px; display: grid; place-items: center; font-size: 2.2rem; background: radial-gradient(circle at 50% 40%, #123047, #060c14); color: #7dffae; }
    #hk-gallery .hk-gal-meta { padding: 8px 10px; font-size: .62rem; color: #9fb4cf; line-height: 1.35; flex: 1; }
    #hk-gallery .hk-gal-meta b { color: #eaf3ff; font-size: .7rem; display: block; margin-bottom: 2px; }
    #hk-gallery .hk-gal-actions { display: flex; gap: 5px; padding: 0 10px 9px; flex-wrap: wrap; }
    #hk-gallery .hk-gal-actions button { flex: 1; min-width: 54px; padding: 5px 7px; border-radius: 7px; border: 1px solid rgba(125,255,174,.28); background: rgba(125,255,174,.08); color: #bfffd8; font: 700 .58rem monospace; cursor: pointer; }
    #hk-gallery .hk-gal-actions button.danger { border-color: rgba(255,120,120,.4); background: rgba(255,90,90,.08); color: #ffb4b4; }
    #hk-gallery .hk-gal-empty { height: 100%; display: grid; place-items: center; text-align: center; color: #7c92b0; font: .8rem monospace; line-height: 1.7; }
    #hk-gallery .hk-gal-viewer { position: absolute; inset: 0; z-index: 3; display: none; align-items: center; justify-content: center; flex-direction: column; gap: 12px; background: rgba(2,4,8,.95); padding: 22px; }
    #hk-gallery .hk-gal-viewer.show { display: flex; }
    #hk-gallery .hk-gal-viewer img { max-width: 92vw; max-height: 78vh; border-radius: 10px; box-shadow: 0 20px 60px rgba(0,0,0,.7); }
    #hk-gallery .hk-gal-viewer .hk-gal-vmeta { color: #a9c2dd; font: .72rem monospace; text-align: center; white-space: pre-line; }
    #hk-gallery .hk-gal-viewer button { padding: 7px 16px; border-radius: 9px; border: 1px solid rgba(125,255,174,.35); background: rgba(125,255,174,.1); color: #d9ffe7; font: 700 .7rem monospace; cursor: pointer; }
    #hk-gallery .hk-gal-close { padding: 7px 12px; border-radius: 9px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.06); color: #cfe0fb; font: 700 .68rem monospace; cursor: pointer; }
  `;
  document.head.appendChild(style);
  root = document.createElement('div');
  root.id = 'hk-gallery';
  root.innerHTML = `
    <div class="hk-gal-panel">
      <div class="hk-gal-head">
        <h2>GALERÍA</h2>
        <button class="hk-gal-tab" data-gal-tab="photos">FOTOS</button>
        <button class="hk-gal-tab" data-gal-tab="audio">AUDIOS</button>
        <button class="hk-gal-close" data-gal-close>Cerrar (B)</button>
      </div>
      <div class="hk-gal-body"></div>
      <div class="hk-gal-viewer"><div class="hk-gal-vbody"></div><div class="hk-gal-vmeta"></div><button data-gal-vclose>Cerrar</button></div>
    </div>`;
  document.body.appendChild(root);
  root.querySelectorAll('[data-gal-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { currentTab = btn.dataset.galTab; render(); });
  });
  root.querySelector('[data-gal-close]').addEventListener('click', closeGallery);
  root.querySelector('[data-gal-vclose]').addEventListener('click', closeViewer);
  root.addEventListener('click', (e) => { if (e.target === root) closeGallery(); });
  return root;
}

function closeViewer() {
  const v = root && root.querySelector('.hk-gal-viewer');
  if (v) { v.classList.remove('show'); v.querySelector('.hk-gal-vbody').innerHTML = ''; }
}

function fileFor(item, kind) {
  const ext = kind === 'audio' ? (item.mime && item.mime.includes('ogg') ? 'ogg' : 'webm') : 'png';
  const name = (item.title || 'hikland-' + kind).replace(/[^\w\-]+/g, '_').slice(0, 40);
  if (kind === 'audio' && item.blob) return new File([item.blob], name + '.' + ext, { type: item.mime || 'audio/webm' });
  if (item.dataUrl) {
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = name + '.png';
    return a;
  }
  return null;
}

function download(item, kind) {
  if (kind === 'audio' && item.blob) {
    const url = URL.createObjectURL(item.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (item.title || 'audio').replace(/[^\w\-]+/g, '_') + '.webm';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return;
  }
  if (item.dataUrl) {
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = (item.title || 'foto').replace(/[^\w\-]+/g, '_') + '.png';
    a.click();
  }
}

async function share(item, kind) {
  try {
    const file = fileFor(item, kind);
    if (navigator.share && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: item.title || 'Hikland', text: 'Compartido desde HIKLAND' });
      return;
    }
  } catch (e) { /* fallback */ }
  download(item, kind);
}

function showViewer(item, kind) {
  const v = root.querySelector('.hk-gal-viewer');
  const body = v.querySelector('.hk-gal-vbody');
  body.innerHTML = '';
  if (kind === 'photos') {
    const img = document.createElement('img');
    img.src = item.dataUrl;
    body.appendChild(img);
  } else {
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.autoplay = true;
    audio.src = URL.createObjectURL(item.blob);
    audio.style.width = 'min(520px, 80vw)';
    body.appendChild(audio);
  }
  v.querySelector('.hk-gal-vmeta').textContent = [item.title, item.place, item.timeLabel, item.season].filter(Boolean).join(' · ');
  v.classList.add('show');
}

async function render() {
  ensureRoot();
  const tabs = root.querySelectorAll('[data-gal-tab]');
  tabs.forEach((b) => b.classList.toggle('active', b.dataset.galTab === currentTab));
  const body = root.querySelector('.hk-gal-body');
  body.innerHTML = '<div class="hk-gal-empty">Cargando…</div>';
  if (currentTab === 'photos') {
    const photos = await mediaStore.list('photos');
    if (!photos.length) {
      body.innerHTML = '<div class="hk-gal-empty">Sin fotos todavía.<br>Pulsa <b>P</b> para el modo foto y captura estrellas o flores.</div>';
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'hk-gal-grid';
    for (const item of photos) {
      const card = document.createElement('div');
      card.className = 'hk-gal-card';
      if (frameStyle) card.classList.add('hk-frame-' + frameStyle);
      const img = document.createElement('img');
      img.src = item.dataUrl;
      img.alt = item.title || 'Foto';
      img.addEventListener('click', () => showViewer(item, 'photos'));
      const meta = document.createElement('div');
      meta.className = 'hk-gal-meta';
      meta.innerHTML = '<b>' + escapeHtml(item.title || 'Sin título') + '</b>' +
        [item.place, item.timeLabel, item.season].filter(Boolean).map(escapeHtml).join(' · ');
      const actions = document.createElement('div');
      actions.className = 'hk-gal-actions';
      actions.innerHTML = '<button data-act="share">Compartir</button><button data-act="download">Bajar</button><button class="danger" data-act="delete">Borrar</button>';
      actions.querySelector('[data-act="share"]').addEventListener('click', () => share(item, 'photos'));
      actions.querySelector('[data-act="download"]').addEventListener('click', () => download(item, 'photos'));
      actions.querySelector('[data-act="delete"]').addEventListener('click', async () => {
        if (confirm('¿Borrar esta foto?')) { await mediaStore.remove('photos', item.id); render(); }
      });
      card.append(img, meta, actions);
      grid.appendChild(card);
    }
    body.innerHTML = '';
    body.appendChild(grid);
  } else {
    const audio = await mediaStore.list('audio');
    if (!audio.length) {
      body.innerHTML = '<div class="hk-gal-empty">Sin audios todavía.<br>Mantén <b>V</b> junto a tu grabadora para grabar un momento musical.</div>';
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'hk-gal-grid';
    for (const item of audio) {
      const card = document.createElement('div');
      card.className = 'hk-gal-card';
      const art = document.createElement('div');
      art.className = 'hk-gal-audioart';
      art.textContent = '♪';
      art.addEventListener('click', () => showViewer(item, 'audio'));
      const meta = document.createElement('div');
      meta.className = 'hk-gal-meta';
      meta.innerHTML = '<b>' + escapeHtml(item.title || 'Cinta') + '</b>' +
        [item.place, item.timeLabel, item.season].filter(Boolean).map(escapeHtml).join(' · ');
      const actions = document.createElement('div');
      actions.className = 'hk-gal-actions';
      actions.innerHTML = '<button data-act="play">Escuchar</button><button data-act="share">Compartir</button><button data-act="download">Bajar</button><button class="danger" data-act="delete">Borrar</button>';
      actions.querySelector('[data-act="play"]').addEventListener('click', () => showViewer(item, 'audio'));
      actions.querySelector('[data-act="share"]').addEventListener('click', () => share(item, 'audio'));
      actions.querySelector('[data-act="download"]').addEventListener('click', () => download(item, 'audio'));
      actions.querySelector('[data-act="delete"]').addEventListener('click', async () => {
        if (confirm('¿Borrar esta grabación?')) { await mediaStore.remove('audio', item.id); render(); }
      });
      card.append(art, meta, actions);
      grid.appendChild(card);
    }
    body.innerHTML = '';
    body.appendChild(grid);
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>]/g, (m) => (m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;'));
}

export function openGallery(opts = {}) {
  options = opts;
  ensureRoot();
  opened = true;
  root.classList.add('show');
  render();
}

export function closeGallery() {
  if (!opened) return;
  opened = false;
  closeViewer();
  if (root) root.classList.remove('show');
  if (options && options.onClose) options.onClose();
}

export function isGalleryOpen() {
  return opened;
}

export function setFrameStyle(style) {
  frameStyle = style || null;
  if (opened) render();
}
