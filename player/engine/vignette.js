// vignette.js - Capa de bordes (vignette) opcional con intensidad configurable.
// Overlay DOM barato (sin coste de GPU): un gradiente radial oscurece los bordes.

let node = null;
const STYLE_ID = 'hk-vignette-style';

function ensureStyle() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #hk-vignette {
      position: fixed; inset: 0; pointer-events: none; z-index: 5;
      opacity: 0; transition: opacity .25s ease;
      background: radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.85) 100%);
      mix-blend-mode: multiply;
    }
  `;
  document.head.appendChild(style);
}

function ensureNode() {
  ensureStyle();
  if (node && node.isConnected) return node;
  node = document.getElementById('hk-vignette');
  if (!node) {
    node = document.createElement('div');
    node.id = 'hk-vignette';
    document.body.appendChild(node);
  }
  return node;
}

export function applyVignette(intensity = 0.45) {
  if (typeof document === 'undefined') return;
  const value = Math.max(0, Math.min(1, Number(intensity) || 0));
  const el = ensureNode();
  if (value <= 0.001) {
    el.style.display = 'none';
    el.style.opacity = '0';
  } else {
    el.style.display = 'block';
    el.style.opacity = String(value);
  }
}
