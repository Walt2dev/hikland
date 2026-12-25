// smb3-modes-map.js — Selector de modos estilo mapa de Super Mario Bros. 3 (SNES 16-bit pixel art 320x180).
// Incluye un caballero con escudo que camina por el sendero entre los 4 destinos:
// 1. Mundo Vivo 1.0 (montañas con cascada animada)
// 2. Aventura (dragón descansando + dos espadas y escudo)
// 3. Rally Extremo (monster truck + kart)
// 4. Multijugador Local (dos personajes con controles DualShock 4 blanco y negro)

const W = 320;
const H = 180;

const NODES = [
  {
    id: 'sandbox',
    title: 'MUNDO VIVO 1.0',
    desc: 'Montañas, cascada, economía Minero→Herrero→Mecánico, 4 territorios y el reloj detenido a las 06:55.',
    color: '#48e0ff',
    badge: '1-1',
    // Posición del pad en el canvas 320x180
    x: 58,
    y: 120
  },
  {
    id: 'campana',
    title: 'AVENTURA',
    desc: 'Dragón guardián, 12 mitos y campaña guiada junto a Miztli para encender el Anillo.',
    color: '#c084fc',
    badge: '1-2',
    x: 132,
    y: 78
  },
  {
    id: 'rally',
    title: 'RALLY EXTREMO',
    desc: 'Monster Truck, Kart, circuitos extremos y 12 vehículos personalizables.',
    color: '#ffaa3c',
    badge: '1-3',
    x: 204,
    y: 124
  },
  {
    id: 'multijugador',
    title: 'MULTIJUGADOR',
    desc: '2 jugadores, pantalla dividida, mandos DualShock y combate de 3 globos.',
    color: '#2ec4b6',
    badge: '1-4',
    x: 266,
    y: 80
  }
];

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPixelCloud(ctx, x, y, scale = 1) {
  const s = scale;
  px(ctx, x + 4 * s, y, 14 * s, 4 * s, '#fffdf5');
  px(ctx, x, y + 3 * s, 22 * s, 5 * s, '#fffdf5');
  px(ctx, x + 2 * s, y + 7 * s, 18 * s, 2 * s, '#cfe9f7');
}

function drawPine(ctx, x, y) {
  px(ctx, x + 3, y + 10, 2, 3, '#5a3820');
  px(ctx, x, y + 7, 8, 3, '#1f6a3b');
  px(ctx, x + 1, y + 4, 6, 3, '#2b8a4e');
  px(ctx, x + 2, y + 1, 4, 3, '#3db063');
  px(ctx, x + 3, y, 2, 1, '#5cd680');
}

function drawBush(ctx, x, y) {
  px(ctx, x + 1, y, 6, 2, '#3db063');
  px(ctx, x, y + 2, 8, 3, '#267843');
  px(ctx, x + 2, y + 1, 1, 1, '#ff6b6b');
  px(ctx, x + 5, y + 2, 1, 1, '#ffd166');
}

function drawStonePath(ctx, p1, p2, t) {
  const steps = 11;
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    const x = p1.x + (p2.x - p1.x) * f;
    const y = p1.y + (p2.y - p1.y) * f;
    px(ctx, x - 3, y - 1, 6, 4, '#6f5133');
    px(ctx, x - 2, y - 2, 4, 4, '#d9b584');
    if (Math.floor(t * 4 + i) % 8 === 0) {
      px(ctx, x - 1, y - 1, 2, 1, '#fff3c4');
    }
  }
}

function drawPad(ctx, node, selected, t) {
  const { x, y, color } = node;
  // Sombra
  px(ctx, x - 12, y - 2, 24, 9, '#1b4024');
  // Base de piedra
  px(ctx, x - 11, y - 4, 22, 9, '#5e462e');
  px(ctx, x - 10, y - 5, 20, 8, selected ? '#ffe28a' : '#e8c48e');
  px(ctx, x - 8, y - 4, 16, 6, selected ? '#fff6cc' : color);
  px(ctx, x - 6, y - 3, 12, 4, selected ? color : '#202b36');

  // Anillo pulsante si está seleccionado
  if (selected) {
    const pulse = Math.sin(t * 6) > 0;
    px(ctx, x - 13, y - 6, 26, 1, pulse ? '#ffffff' : '#ffd166');
    px(ctx, x - 13, y + 6, 26, 1, pulse ? '#ffffff' : '#ffd166');
  }
}

// ---------- DIORAMA 1: MUNDO VIVO 1.0 (Montañas + Cascada animada) ----------
function drawMundoVivo(ctx, cx, cy, t) {
  // Poza de agua turquesa
  px(ctx, cx - 26, cy - 18, 52, 16, '#1e6e8c');
  px(ctx, cx - 22, cy - 16, 44, 12, '#2cb1d4');
  // Destellos de agua
  const wOff = Math.floor(t * 8) % 6;
  for (let i = -18; i <= 14; i += 10) {
    px(ctx, cx + i + (wOff % 4), cy - 13, 5, 1, '#9bf0ff');
    px(ctx, cx + i + 3 - (wOff % 3), cy - 8, 4, 1, '#d9fbff');
  }

  // Montaña izquierda
  for (let row = 0; row < 28; row++) {
    const w = 2 + row * 1.65;
    const y = cy - 48 + row;
    px(ctx, cx - 12 - w / 2, y, w, 1, row < 8 ? '#eef7fc' : (row < 12 ? '#8ca8b8' : '#4a6475'));
    if (row >= 12) px(ctx, cx - 12, y, w / 2, 1, '#314552');
  }
  // Montaña derecha (más alta)
  for (let row = 0; row < 34; row++) {
    const w = 2 + row * 1.65;
    const y = cy - 54 + row;
    px(ctx, cx + 12 - w / 2, y, w, 1, row < 9 ? '#ffffff' : (row < 14 ? '#9ab6c7' : '#567285'));
    if (row >= 14) px(ctx, cx + 12, y, w / 2, 1, '#394f5e');
  }

  // Cascada animada cayendo entre las dos montañas
  px(ctx, cx - 5, cy - 36, 10, 26, '#38bdf8');
  px(ctx, cx - 3, cy - 36, 6, 26, '#93e5ff');
  const fall = Math.floor(t * 16) % 8;
  for (let y = cy - 36; y < cy - 10; y += 6) {
    px(ctx, cx - 4, y + (fall % 6), 2, 3, '#ffffff');
    px(ctx, cx + 2, y + ((fall + 3) % 6), 2, 3, '#ffffff');
  }
  // Espuma en la base
  const foam = Math.sin(t * 10) > 0 ? 1 : 0;
  px(ctx, cx - 9, cy - 12, 18, 3, '#e0faff');
  px(ctx, cx - 6 - foam, cy - 14, 12 + foam * 2, 2, '#ffffff');

  // Pinos al pie
  drawPine(ctx, cx - 28, cy - 28);
  drawPine(ctx, cx + 22, cy - 26);
}

// ---------- DIORAMA 2: AVENTURA (Dragón descansando + Espadas y Escudo) ----------
function drawAventura(ctx, cx, cy, t) {
  // Base de piedra antigua / pradera mística
  px(ctx, cx - 28, cy - 20, 56, 10, '#2a4d30');
  px(ctx, cx - 24, cy - 18, 48, 8, '#3b6b42');

  // Dragón descansando (respiración suave)
  const breath = Math.sin(t * 2.2) > 0.2 ? 1 : 0;
  const dx = cx + 6;
  const dy = cy - 24;
  // Cola enroscada
  px(ctx, dx + 10, dy + 4, 8, 3, '#2b8a57');
  px(ctx, dx + 15, dy + 1, 5, 4, '#2b8a57');
  px(ctx, dx + 18, dy - 1, 3, 2, '#f5c542');
  // Cuerpo principal
  px(ctx, dx - 10, dy - breath, 22, 10 + breath, '#2b8a57');
  px(ctx, dx - 8, dy + 4, 18, 5, '#e8c45a'); // vientre dorado
  // Ala plegada
  px(ctx, dx - 4, dy - 6 - breath, 12, 7, '#1d5e3b');
  px(ctx, dx - 2, dy - 5 - breath, 8, 4, '#45b877');
  px(ctx, dx - 3, dy - 7 - breath, 2, 2, '#f5c542');
  // Cabeza dormida apoyada
  px(ctx, dx - 18, dy + 1, 10, 7, '#34a366');
  px(ctx, dx - 21, dy + 4, 4, 3, '#e8c45a'); // hocico
  px(ctx, dx - 15, dy + 3, 3, 1, '#11181c'); // ojo cerrado
  px(ctx, dx - 14, dy - 2, 2, 3, '#f5c542'); // cuerno
  px(ctx, dx - 11, dy - 3, 2, 4, '#f5c542'); // cuerno
  // "zZ" flotando animado
  const zY = Math.floor(t * 5) % 8;
  px(ctx, dx - 22, dy - 8 - zY, 4, 1, '#fef08a');
  px(ctx, dx - 20, dy - 7 - zY, 2, 1, '#fef08a');
  px(ctx, dx - 22, dy - 6 - zY, 4, 1, '#fef08a');
  const z2Y = Math.floor(t * 5 + 4) % 10;
  px(ctx, dx - 16, dy - 13 - z2Y, 3, 1, '#c4b5fd');
  px(ctx, dx - 16, dy - 11 - z2Y, 3, 1, '#c4b5fd');

  // Par de espadas cruzadas + escudo real a la izquierda
  const sx = cx - 18;
  const sy = cy - 22;
  // Espada 1 diagonal
  for (let i = 0; i < 12; i++) px(ctx, sx - 6 + i, sy + 6 - i, 2, 2, i < 2 ? '#8b5a2b' : (i === 2 ? '#ffd166' : '#d8e6f2'));
  // Espada 2 diagonal
  for (let i = 0; i < 12; i++) px(ctx, sx + 6 - i, sy + 6 - i, 2, 2, i < 2 ? '#8b5a2b' : (i === 2 ? '#ffd166' : '#d8e6f2'));
  // Escudo real al frente
  px(ctx, sx - 4, sy - 1, 10, 11, '#ffd166');
  px(ctx, sx - 3, sy, 8, 9, '#2563eb');
  px(ctx, sx, sy + 1, 2, 7, '#ffd166');
  px(ctx, sx - 2, sy + 3, 6, 2, '#ffd166');
  px(ctx, sx - 2, sy + 10, 6, 2, '#ffd166');
  px(ctx, sx, sy + 12, 2, 1, '#ffd166');
}

// ---------- DIORAMA 3: RALLY EXTREMO (Monster Truck + Kart) ----------
function drawRally(ctx, cx, cy, t) {
  // Pista de tierra con línea de meta ajedrezada
  px(ctx, cx - 32, cy - 20, 64, 14, '#7a5432');
  px(ctx, cx - 30, cy - 18, 60, 10, '#a67549');
  for (let i = 0; i < 5; i++) {
    px(ctx, cx - 30 + i * 2, cy - 18 + (i % 2) * 2, 2, 2, '#ffffff');
    px(ctx, cx - 28 + i * 2, cy - 18 + (i % 2) * 2, 2, 2, '#1c1917');
  }
  const bounce = Math.floor(t * 9) % 2;

  // Monster Truck (izquierda, rojo/naranja con llantas gigantes)
  const mx = cx - 18;
  const my = cy - 28 - bounce;
  // Chasis y carrocería
  px(ctx, mx - 2, my + 2, 22, 6, '#e85d04');
  px(ctx, mx + 2, my - 3, 12, 6, '#ff7b00');
  px(ctx, mx + 9, my - 2, 4, 3, '#aadaff'); // parabrisas
  px(ctx, mx - 1, my - 1, 2, 3, '#d4d4d8'); // rollbar
  // Llantas gigantes
  px(ctx, mx - 3, my + 7, 9, 9, '#1f2937');
  px(ctx, mx - 1, my + 9, 5, 5, '#9ca3af');
  px(ctx, mx + 12, my + 7, 9, 9, '#1f2937');
  px(ctx, mx + 14, my + 9, 5, 5, '#9ca3af');
  // Humo de escape
  const puff = Math.floor(t * 10) % 5;
  px(ctx, mx - 6 - puff, my + 2 - (puff >> 1), 3, 3, '#e5e7eb');

  // Kart de carreras (derecha, turquesa y amarillo)
  const kx = cx + 10;
  const ky = cy - 20 - ((Math.floor(t * 12) + 1) % 2);
  px(ctx, kx, ky + 3, 18, 4, '#14b8a6');
  px(ctx, kx + 3, ky + 1, 10, 3, '#facc15');
  // Alerón trasero
  px(ctx, kx - 2, ky - 2, 3, 5, '#0f172a');
  px(ctx, kx - 3, ky - 3, 5, 2, '#facc15');
  // Piloto con casco
  px(ctx, kx + 7, ky - 4, 5, 5, '#ffffff');
  px(ctx, kx + 10, ky - 3, 2, 2, '#1e293b');
  // Ruedas kart
  px(ctx, kx + 1, ky + 5, 5, 5, '#111827');
  px(ctx, kx + 12, ky + 5, 5, 5, '#111827');
  px(ctx, kx + 3, ky + 7, 1, 1, '#9ca3af');
  px(ctx, kx + 14, ky + 7, 1, 1, '#9ca3af');
}

// ---------- DIORAMA 4: MULTIJUGADOR (2 personajes con DualShock 4 blanco y negro) ----------
function drawDualShock4(ctx, x, y, glow) {
  // Cuerpo principal blanco y grips negros estilo DS4 White/Black
  px(ctx, x, y, 8, 4, '#f8fafc');
  px(ctx, x - 1, y + 2, 2, 4, '#111827');
  px(ctx, x + 7, y + 2, 2, 4, '#111827');
  // Panel táctil / botones negros
  px(ctx, x + 2, y, 4, 2, '#1f2937');
  px(ctx, x + 1, y + 2, 2, 1, '#111827');
  px(ctx, x + 5, y + 2, 2, 1, '#111827');
  // Lightbar
  px(ctx, x + 3, y - 1, 2, 1, glow);
}

function drawMultijugador(ctx, cx, cy, t) {
  // Tapete arcade
  px(ctx, cx - 24, cy - 16, 48, 8, '#134e4a');
  px(ctx, cx - 22, cy - 15, 44, 6, '#1f7a73');

  const bob1 = Math.sin(t * 5) > 0 ? 1 : 0;
  const bob2 = Math.sin(t * 5 + Math.PI) > 0 ? 1 : 0;

  // Personaje P1 (izquierda, azul)
  const p1x = cx - 15;
  const p1y = cy - 34 - bob1;
  px(ctx, p1x, p1y, 8, 3, '#2563eb'); // gorra
  px(ctx, p1x + 1, p1y + 3, 6, 5, '#f2c19b'); // rostro
  px(ctx, p1x + 2, p1y + 5, 1, 1, '#111827');
  px(ctx, p1x + 5, p1y + 5, 1, 1, '#111827');
  px(ctx, p1x, p1y + 8, 8, 8, '#3b82f6'); // torso
  px(ctx, p1x + 1, p1y + 16, 2, 4, '#1e3a8a');
  px(ctx, p1x + 5, p1y + 16, 2, 4, '#1e3a8a');
  drawDualShock4(ctx, p1x + 3, p1y + 10, '#38bdf8');

  // Personaje P2 (derecha, coral/rojo)
  const p2x = cx + 7;
  const p2y = cy - 34 - bob2;
  px(ctx, p2x, p2y, 8, 3, '#e11d48'); // gorra
  px(ctx, p2x + 1, p2y + 3, 6, 5, '#e8ae86'); // rostro
  px(ctx, p2x + 2, p2y + 5, 1, 1, '#111827');
  px(ctx, p2x + 5, p2y + 5, 1, 1, '#111827');
  px(ctx, p2x, p2y + 8, 8, 8, '#f43f5e'); // torso
  px(ctx, p2x + 1, p2y + 16, 2, 4, '#881337');
  px(ctx, p2x + 5, p2y + 16, 2, 4, '#881337');
  drawDualShock4(ctx, p2x - 3, p2y + 10, '#fb7185');

  // Chispa VS / cooperación arriba
  if (Math.floor(t * 4) % 2 === 0) {
    px(ctx, cx - 1, cy - 42, 2, 2, '#fde047');
    px(ctx, cx - 3, cy - 40, 2, 1, '#fde047');
    px(ctx, cx + 1, cy - 40, 2, 1, '#fde047');
  }
}

// ---------- CABALLERO CON ESCUDO (Cursor animado tipo SMB3) ----------
function drawKnight(ctx, x, y, t, facingRight, walking) {
  const step = walking ? (Math.floor(t * 14) % 2) : 0;
  const bob = walking ? -step : (Math.sin(t * 3.2) > 0.35 ? -1 : 0);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (!facingRight) ctx.scale(-1, 1);

  // Sombra en el pad
  px(ctx, -6, 0, 12, 3, 'rgba(0,0,0,0.45)');

  // Piernas / botas
  px(ctx, -4 + step, -5, 3, 5, '#475569');
  px(ctx, 1 - step, -5, 3, 5, '#334155');
  px(ctx, -4 + step, -2, 4, 2, '#92400e');
  px(ctx, 1 - step, -2, 4, 2, '#78350f');

  // Capa roja ondeando
  px(ctx, -7, -14 + bob, 4, 10, '#b91c1c');
  px(ctx, -9 + (step ? 1 : 0), -11 + bob, 3, 7, '#ef4444');

  // Armadura torso
  px(ctx, -4, -14 + bob, 8, 9, '#cbd5e1');
  px(ctx, -3, -13 + bob, 6, 7, '#94a3b8');
  px(ctx, -4, -8 + bob, 8, 2, '#78350f'); // cinturón

  // Casco + visera + penacho rojo
  px(ctx, -4, -22 + bob, 8, 8, '#e2e8f0');
  px(ctx, -2, -20 + bob, 6, 3, '#0f172a'); // visera
  px(ctx, 1, -19 + bob, 2, 1, '#fef08a'); // brillo ojo
  px(ctx, -5, -24 + bob, 6, 3, '#ef4444'); // penacho
  px(ctx, -7, -23 + bob, 3, 2, '#f87171');

  // Espada levantada
  px(ctx, 4, -20 + bob, 2, 9, '#f1f5f9');
  px(ctx, 3, -12 + bob, 4, 2, '#facc15');

  // Escudo al frente
  px(ctx, -6, -13 + bob, 7, 9, '#facc15');
  px(ctx, -5, -12 + bob, 5, 7, '#1d4ed8');
  px(ctx, -3, -11 + bob, 1, 5, '#fef08a');
  px(ctx, -4, -9 + bob, 3, 1, '#fef08a');

  ctx.restore();
}

export function mountModesOverworld(container, onSelectMode) {
  if (!document.getElementById('hk-smb3-style')) {
    const st = document.createElement('style');
    st.id = 'hk-smb3-style';
    st.textContent = `
      .smb3-wrap {
        width: min(100%, 1040px);
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .smb3-frame {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        border-radius: 14px;
        border: 4px solid #f5d073;
        box-shadow: 0 0 0 3px #1b140d, 0 18px 46px rgba(0,0,0,0.68);
        overflow: hidden;
        background: #3aa0d8;
        cursor: pointer;
      }
      .smb3-canvas {
        width: 100%;
        height: 100%;
        display: block;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
      }
      .smb3-hud {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 12px 16px;
        border-radius: 12px;
        border: 3px solid #f5d073;
        background: linear-gradient(180deg, #1b2236, #101522);
        box-shadow: 0 0 0 2px #090c14, 0 10px 24px rgba(0,0,0,0.45);
        color: #f8fafc;
        font-family: 'Segoe UI', system-ui, monospace;
      }
      .smb3-hud-left { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .smb3-kicker { font: 800 .66rem monospace; letter-spacing: .12em; color: #facc15; }
      .smb3-title { font: 900 1.08rem monospace; letter-spacing: .04em; color: #ffffff; }
      .smb3-desc { font-size: .78rem; color: #cbd5e1; line-height: 1.35; }
      .smb3-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
      .smb3-go {
        padding: 10px 18px;
        border-radius: 10px;
        border: 2px solid #fef08a;
        background: linear-gradient(180deg, #f59e0b, #c2410c);
        color: #ffffff;
        font: 900 .86rem monospace;
        letter-spacing: .06em;
        cursor: pointer;
        box-shadow: 0 4px 0 #7c2d12;
      }
      .smb3-go:active { transform: translateY(2px); box-shadow: 0 2px 0 #7c2d12; }
      .smb3-pills { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
      .smb3-pill {
        padding: 6px 12px;
        border-radius: 999px;
        border: 2px solid rgba(245,208,115,0.45);
        background: rgba(16,21,34,0.88);
        color: #e2e8f0;
        font: 800 .7rem monospace;
        cursor: pointer;
      }
      .smb3-pill.active {
        border-color: #fef08a;
        background: rgba(245,158,11,0.28);
        color: #ffffff;
      }
      @media (max-width: 720px) {
        .smb3-hud { flex-direction: column; align-items: stretch; }
        .smb3-go { width: 100%; }
      }
    `;
    document.head.appendChild(st);
  }

  container.innerHTML = `
    <div class="smb3-wrap">
      <div class="smb3-frame">
        <canvas class="smb3-canvas" width="${W}" height="${H}"></canvas>
      </div>
      <div class="smb3-pills" id="smb3-pills">
        ${NODES.map((n, i) => `<button type="button" class="smb3-pill${i === 0 ? ' active' : ''}" data-idx="${i}">${n.badge} · ${n.title}</button>`).join('')}
      </div>
      <div class="smb3-hud">
        <div class="smb3-hud-left">
          <span class="smb3-kicker" id="smb3-kicker">NIVEL 1-1 · MOVER CON ← → O CLIC</span>
          <b class="smb3-title" id="smb3-title">${NODES[0].title}</b>
          <span class="smb3-desc" id="smb3-desc">${NODES[0].desc}</span>
        </div>
        <div class="smb3-actions">
          <button type="button" class="smb3-go" id="smb3-enter">▶ ENTRAR</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.smb3-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const kickerEl = container.querySelector('#smb3-kicker');
  const titleEl = container.querySelector('#smb3-title');
  const descEl = container.querySelector('#smb3-desc');
  const enterBtn = container.querySelector('#smb3-enter');
  const pills = [...container.querySelectorAll('.smb3-pill')];

  let activeIdx = 0;
  let knightX = NODES[0].x;
  let knightY = NODES[0].y;
  let facingRight = true;
  let walking = false;
  let rafId = 0;
  let lastT = performance.now();
  let t = 0;

  function syncHud() {
    const n = NODES[activeIdx];
    kickerEl.textContent = `NIVEL ${n.badge} · FLECHAS ← → O CLIC PARA MOVER`;
    titleEl.textContent = n.title;
    titleEl.style.color = n.color;
    descEl.textContent = n.desc;
    pills.forEach((p, i) => p.classList.toggle('active', i === activeIdx));
  }

  function setActive(idx) {
    const clamped = (idx + NODES.length) % NODES.length;
    if (clamped === activeIdx) return;
    facingRight = NODES[clamped].x >= knightX;
    activeIdx = clamped;
    syncHud();
  }

  function launchActive() {
    if (typeof onSelectMode === 'function') onSelectMode(NODES[activeIdx].id);
  }

  enterBtn.addEventListener('click', launchActive);
  pills.forEach((p) => {
    p.addEventListener('click', () => {
      const idx = Number(p.dataset.idx);
      if (idx === activeIdx) launchActive();
      else setActive(idx);
    });
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;
    let best = -1;
    let bestD = 48;
    NODES.forEach((n, i) => {
      const d = Math.hypot(cx - n.x, cy - (n.y - 16));
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0) {
      if (best === activeIdx) launchActive();
      else setActive(best);
    }
  });

  const onKeyDown = (e) => {
    if (!container.isConnected) return;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault(); setActive(activeIdx + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault(); setActive(activeIdx - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement !== enterBtn) return;
      e.preventDefault(); launchActive();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  function render(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    t += dt;

    // Movimiento suave del caballero hacia el pad seleccionado
    const target = NODES[activeIdx];
    const dx = target.x - knightX;
    const dy = target.y - knightY;
    const dist = Math.hypot(dx, dy);
    if (dist > 1.2) {
      const sp = 115 * dt;
      knightX += (dx / dist) * Math.min(dist, sp);
      knightY += (dy / dist) * Math.min(dist, sp);
      facingRight = dx >= 0;
      walking = true;
    } else {
      knightX = target.x;
      knightY = target.y;
      walking = false;
    }

    // 1. Mar SNES animado de fondo
    px(ctx, 0, 0, W, H, '#2b95cc');
    px(ctx, 0, 0, W, 22, '#5cc5f2');
    const wave = Math.floor(t * 3) % 8;
    for (let y = 12; y < H; y += 22) {
      for (let x = ((y % 44) ? 0 : 12) - 8 + wave; x < W; x += 32) {
        px(ctx, x, y, 8, 2, '#6ed1f7');
      }
    }

    // 2. Isla principal estilo mapa de Super Mario Bros. 3
    px(ctx, 14, 30, 292, 132, '#1d4c2c'); // borde oscuro acantilado
    px(ctx, 16, 26, 288, 130, '#e3be7d'); // playa / borde
    px(ctx, 20, 30, 280, 120, '#3da151'); // pasto base
    // Parches de relieve
    px(ctx, 28, 38, 110, 48, '#4db862');
    px(ctx, 168, 42, 120, 56, '#4db862');
    px(ctx, 88, 96, 152, 46, '#4db862');

    // Nubes flotantes sutiles
    drawPixelCloud(ctx, ((t * 6) % (W + 40)) - 25, 6, 1);
    drawPixelCloud(ctx, ((t * 4.5 + 160) % (W + 40)) - 25, 10, 0.85);

    // Árboles y arbustos decorativos
    drawPine(ctx, 26, 132);
    drawPine(ctx, 284, 126);
    drawPine(ctx, 156, 136);
    drawBush(ctx, 94, 42);
    drawBush(ctx, 224, 38);
    drawBush(ctx, 102, 138);

    // 3. Sendero punteado estilo SMB3
    for (let i = 0; i < NODES.length - 1; i++) {
      drawStonePath(ctx, NODES[i], NODES[i + 1], t);
    }

    // 4. Pads de nivel
    NODES.forEach((n, i) => drawPad(ctx, n, i === activeIdx, t));

    // 5. Los 4 dioramas SNES pixel-art
    drawMundoVivo(ctx, NODES[0].x, NODES[0].y, t);
    drawAventura(ctx, NODES[1].x, NODES[1].y, t);
    drawRally(ctx, NODES[2].x, NODES[2].y, t);
    drawMultijugador(ctx, NODES[3].x, NODES[3].y, t);

    // 6. Etiquetas cortas crisp sobre cada nodo
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    NODES.forEach((n, i) => {
      const ly = n.y + 16;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(n.x - 30, ly - 7, 60, 10);
      ctx.fillStyle = i === activeIdx ? '#fef08a' : '#f1f5f9';
      ctx.fillText(n.badge + ' ' + n.title.split(' ')[0], n.x, ly);
    });

    // 7. Flecha dorada rebotando sobre el nivel seleccionado
    const arrowY = target.y - 52 + (Math.sin(t * 7) > 0 ? 2 : 0);
    px(ctx, target.x - 4, arrowY, 8, 2, '#facc15');
    px(ctx, target.x - 3, arrowY + 2, 6, 2, '#facc15');
    px(ctx, target.x - 1, arrowY + 4, 2, 2, '#fff7cc');

    // 8. Caballero con escudo caminando sobre el mapa
    drawKnight(ctx, knightX, knightY + 1, t, facingRight, walking);

    rafId = requestAnimationFrame(render);
  }

  syncHud();
  rafId = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
  };
}
