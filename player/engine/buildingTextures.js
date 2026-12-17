// buildingTextures.js - Generación 100% procedural de texturas arquitectónicas limpias
// para casas, cabañas, edificios urbanos, torres y castillos (cacheadas y compartidas = 0 lag).

import * as THREE from 'three';

const textures = new Map();
const materials = new Map();

function mulberry32(a) {
  let s = a >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shadeHex(hex, factor) {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

function hexCss(hex, alpha = 1) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

const DEFS = {
  // Casas residenciales (alta variedad arquitectónica limpia)
  house_baja_1p: {
    kind: 'house', style: 'mediterranean', floors: 1, wall: 0xf4e4cb, trim: 0xd9b086, accent: 0xc66b47,
    plinth: 0xa6947c, door: 0x69422a, shutter: 0x386a8f, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_cabana_1p: {
    kind: 'house', style: 'timber', floors: 1, wall: 0xc29260, trim: 0xf3eee4, accent: 0x7c5434,
    plinth: 0x7a7165, door: 0x4e321e, shutter: 0x3d5c46, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_artdeco: {
    kind: 'house', style: 'artdeco', floors: 2, wall: 0xefe6d5, trim: 0xd8c39e, accent: 0x3a7c80,
    plinth: 0x9b9284, door: 0x5c3c28, shutter: 0x2f6b70, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_moderna: {
    kind: 'house', style: 'modern', floors: 2, wall: 0xf0ede6, trim: 0x3b424c, accent: 0xb87a4b,
    plinth: 0x6f7378, door: 0x4b382c, shutter: 0x3b424c, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_piedra: {
    kind: 'house', style: 'stone', floors: 2, wall: 0xcab89d, trim: 0x8e7c64, accent: 0x6c4c34,
    plinth: 0x80725f, door: 0x563924, shutter: 0x4c6b53, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_mediterranea: {
    kind: 'house', style: 'mediterranean', floors: 2, wall: 0xf2dcc0, trim: 0xd9a87e, accent: 0xc66b47,
    plinth: 0xa6947c, door: 0x69422a, shutter: 0x386a8f, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_madera: {
    kind: 'house', style: 'timber', floors: 2, wall: 0xc89a6a, trim: 0xf3eee4, accent: 0x7c5434,
    plinth: 0x7f786d, door: 0x4e321e, shutter: 0x3d5c46, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },
  house_costera: {
    kind: 'house', style: 'coastal', floors: 2, wall: 0xf5f4ef, trim: 0xd9e8ec, accent: 0x3b8ea5,
    plinth: 0xb7afa0, door: 0x2f6f85, shutter: 0x4ca3b8, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping
  },

  // Edificios urbanos / ciudad
  urban_1920: {
    kind: 'urban', style: 'beauxarts', wall: 0xd8cdb8, trim: 0xbfb198, glass: 0x3d5870,
    floors: 4, cols: 4, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_1950: {
    kind: 'urban', style: 'midcentury', wall: 0xd9ccb8, trim: 0x9f6b53, glass: 0x426175,
    floors: 5, cols: 4, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_1970: {
    kind: 'urban', style: 'brutalist', wall: 0xb8aa98, trim: 0x7c7165, glass: 0x384857,
    floors: 5, cols: 5, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_2000: {
    kind: 'urban', style: 'glassgrid', wall: 0xc6ccd2, trim: 0x5c6875, glass: 0x4a7596,
    floors: 6, cols: 5, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_actual: {
    kind: 'urban', style: 'loft', wall: 0x9c725c, trim: 0x2f353f, glass: 0x46637a,
    floors: 5, cols: 4, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_racional: {
    kind: 'urban', style: 'rational', wall: 0xe2dcd0, trim: 0x9e978b, glass: 0x46657c,
    floors: 5, cols: 4, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_ladrillo: {
    kind: 'urban', style: 'brick', wall: 0xa45b47, trim: 0xd5cbb8, glass: 0x364f66,
    floors: 4, cols: 4, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_moderno: {
    kind: 'urban', style: 'modern_tower', wall: 0xd8dce0, trim: 0x86929e, glass: 0x5288ad,
    floors: 6, cols: 5, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  urban_torre_10: {
    kind: 'urban', style: 'modern_tower', wall: 0xcbd4de, trim: 0x657587, glass: 0x4a7fa6,
    floors: 10, cols: 5, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },

  // Torres, castillos y concreto
  torre_roja: {
    kind: 'tower', style: 'red', wall: 0x9e2b25, trim: 0x5a1815, glass: 0x2e455c,
    floors: 6, cols: 5, repeat: [1, 2], wrap: THREE.RepeatWrapping
  },
  torre_cristal: {
    kind: 'tower', style: 'glass', wall: 0x5f92b5, trim: 0x36556e, glass: 0x7cb8db,
    floors: 7, cols: 5, repeat: [1, 1], wrap: THREE.RepeatWrapping
  },
  futurista: {
    kind: 'tower', style: 'futurist', wall: 0x7d6da6, trim: 0x4de2ff, glass: 0x354d73,
    floors: 6, cols: 4, repeat: [1, 2], wrap: THREE.RepeatWrapping
  },
  castle_wall: {
    kind: 'castle', style: 'wall', wall: 0x9c907c, trim: 0x6f6454,
    repeat: [2, 2], wrap: THREE.RepeatWrapping
  },
  castle_tower: {
    kind: 'castle', style: 'tower', wall: 0x8e8270, trim: 0x5e5447,
    repeat: [1, 2], wrap: THREE.RepeatWrapping
  },
  concrete: {
    kind: 'concrete', wall: 0xa4a199, trim: 0x85827b,
    repeat: [4, 4], wrap: THREE.RepeatWrapping
  }
};

const HOUSE_VARIANTS = [
  'house_artdeco',
  'house_moderna',
  'house_piedra',
  'house_mediterranea',
  'house_madera',
  'house_costera'
];

const URBAN_VARIANTS = [
  'urban_1920',
  'urban_1950',
  'urban_1970',
  'urban_2000',
  'urban_actual',
  'urban_racional',
  'urban_ladrillo',
  'urban_moderno'
];

function drawStuccoGrain(ctx, W, H, rng, alpha = 0.045) {
  for (let i = 0; i < 1600; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const sz = 1 + rng() * 2.4;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,18,16,${alpha})`;
    ctx.fillRect(x, y, sz, sz);
  }
}

function drawStoneMasonry(ctx, W, H, baseHex, rng, rows = 14, cols = 6) {
  ctx.fillStyle = shadeHex(baseHex, 0.72);
  ctx.fillRect(0, 0, W, H);
  const rh = H / rows;
  const cw = W / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 0.88 + rng() * 0.22;
      ctx.fillStyle = shadeHex(baseHex, shade);
      const x = c * cw + offset + 1.5;
      const y = r * rh + 1.5;
      ctx.fillRect(x, y, cw - 3, rh - 3);
      // Borde superior iluminado para volumen real
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, cw - 3, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y + rh - 5, cw - 3, 2);
    }
  }
}

function drawBrickMasonry(ctx, W, H, baseHex, rng) {
  ctx.fillStyle = '#c8bfb2';
  ctx.fillRect(0, 0, W, H);
  const rows = 28;
  const cols = 10;
  const rh = H / rows;
  const cw = W / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 0.84 + rng() * 0.28;
      ctx.fillStyle = shadeHex(baseHex, shade);
      ctx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }
}

function drawClapboardTimber(ctx, W, H, baseHex, rng) {
  const planks = 18;
  const ph = H / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const g = ctx.createLinearGradient(0, y, 0, y + ph);
    const s = 0.92 + rng() * 0.14;
    g.addColorStop(0, shadeHex(baseHex, s * 1.06));
    g.addColorStop(0.84, shadeHex(baseHex, s * 0.94));
    g.addColorStop(1, shadeHex(baseHex, s * 0.68));
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, ph);
  }
}

function drawArchitecturalWindow(ctx, x, y, w, h, opts = {}) {
  const {
    frame = '#f2eee6',
    glassTop = '#5b8fb8',
    glassBot = '#284560',
    warmLit = false,
    shutter = null,
    mullions = true,
    arched = false,
    balcony = false
  } = opts;

  // Contraventanas laterales opcionales
  if (shutter) {
    const sw = Math.max(8, w * 0.28);
    ctx.fillStyle = shutter;
    ctx.fillRect(x - sw - 2, y, sw, h);
    ctx.fillRect(x + w + 2, y, sw, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let ly = y + 5; ly < y + h - 4; ly += 6) {
      ctx.fillRect(x - sw, ly, sw - 4, 2);
      ctx.fillRect(x + w + 4, ly, sw - 4, 2);
    }
  }

  // Sombra sutil bajo dintel
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 7);

  // Marco exterior
  ctx.fillStyle = frame;
  if (arched) {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + w / 2, w / 2 + 4, Math.PI, 0);
    ctx.lineTo(x + w + 4, y + h + 4);
    ctx.lineTo(x - 4, y + h + 4);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  }

  // Cristal con gradiente (reflejo de cielo o luz interior cálida)
  const gg = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  if (warmLit) {
    gg.addColorStop(0, '#ffe3a8');
    gg.addColorStop(0.55, '#d99a52');
    gg.addColorStop(1, '#7a4d2b');
  } else {
    gg.addColorStop(0, glassTop);
    gg.addColorStop(0.55, glassBot);
    gg.addColorStop(1, '#1d3247');
  }
  ctx.fillStyle = gg;
  if (arched) {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(x, y, w, h);
  }

  // Reflejo diagonal sutil de cristal
  ctx.fillStyle = warmLit ? 'rgba(255,255,255,0.16)' : 'rgba(220,242,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2);
  ctx.lineTo(x + w * 0.52, y + 2);
  ctx.lineTo(x + 2, y + h * 0.56);
  ctx.closePath();
  ctx.fill();

  // Cortinas sutiles interiores
  if (!warmLit && w >= 24) {
    ctx.fillStyle = 'rgba(248,242,232,0.26)';
    ctx.fillRect(x + 1, y + 1, w * 0.22, h - 2);
    ctx.fillRect(x + w * 0.78 - 1, y + 1, w * 0.22, h - 2);
  }

  // Parteluces / crucetas
  if (mullions) {
    ctx.fillStyle = frame;
    ctx.fillRect(x + w * 0.5 - 1.5, y, 3, h);
    ctx.fillRect(x, y + h * 0.46 - 1.5, w, 3);
  }

  // Alféizar inferior (repisa)
  ctx.fillStyle = frame;
  ctx.fillRect(x - 7, y + h + 2, w + 14, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.fillRect(x - 6, y + h + 8, w + 12, 3);

  // Barandal de balcón opcional
  if (balcony) {
    ctx.fillStyle = '#252b34';
    ctx.fillRect(x - 5, y + h - 14, w + 10, 3);
    for (let bx = x - 3; bx <= x + w + 3; bx += 7) {
      ctx.fillRect(bx, y + h - 14, 2, 16);
    }
  }
}

function drawHouseFacade(ctx, W, H, def, rng) {
  // Fondo base según estilo
  if (def.style === 'stone') {
    drawStoneMasonry(ctx, W, H, def.wall, rng, 13, 6);
  } else if (def.style === 'timber') {
    drawClapboardTimber(ctx, W, H, def.wall, rng);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, shadeHex(def.wall, 1.03));
    bg.addColorStop(0.75, hexCss(def.wall));
    bg.addColorStop(1, shadeHex(def.wall, 0.90));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawStuccoGrain(ctx, W, H, rng, 0.042);
  }

  // Zócalo de piedra inferior
  const plinthH = Math.round(H * 0.14);
  ctx.fillStyle = hexCss(def.plinth);
  ctx.fillRect(0, H - plinthH, W, plinthH);
  ctx.fillStyle = shadeHex(def.plinth, 0.78);
  for (let sx = 0; sx < W; sx += 32) {
    ctx.fillRect(sx, H - plinthH, 2, plinthH);
  }
  ctx.fillStyle = hexCss(def.trim);
  ctx.fillRect(0, H - plinthH - 5, W, 6);

  // Cornisa superior limpia bajo techo
  ctx.fillStyle = hexCss(def.trim);
  ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 14, W, 5);

  // Detalles propios del estilo
  if (def.style === 'artdeco') {
    ctx.fillStyle = hexCss(def.accent);
    ctx.fillRect(0, 18, W, 6);
    for (const px of [14, W - 26]) {
      ctx.fillStyle = hexCss(def.trim);
      ctx.fillRect(px, 14, 12, H - plinthH - 14);
      ctx.fillStyle = hexCss(def.accent);
      ctx.fillRect(px + 4, 24, 4, H - plinthH - 36);
    }
  } else if (def.style === 'modern') {
    // Panel de listones de madera cálida en costado derecho
    ctx.fillStyle = hexCss(def.accent);
    ctx.fillRect(W * 0.64, 22, W * 0.30, H - plinthH - 30);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let sx = W * 0.64; sx < W * 0.94; sx += 7) {
      ctx.fillRect(sx, 22, 2, H - plinthH - 30);
    }
  } else if (def.style === 'timber' || def.style === 'coastal') {
    // Esquineros verticales
    ctx.fillStyle = hexCss(def.trim);
    ctx.fillRect(0, 14, 12, H - plinthH - 14);
    ctx.fillRect(W - 12, 14, 12, H - plinthH - 14);
  }

  const frameCol = def.style === 'modern' ? '#2e343d' : '#f4efe6';
  const shutterCol = (def.style === 'mediterranean' || def.style === 'stone' || def.style === 'coastal') ? hexCss(def.shutter) : null;
  const arched = def.style === 'mediterranean' || def.style === 'artdeco';

  // Casa de 1 sola planta (Planta Baja): puerta amplia + 2 ventanales altos, sin segundo piso
  if (def.floors === 1) {
    const doorW = W * 0.22;
    const doorH = H * 0.56;
    const doorX = (W - doorW) * 0.5;
    const doorY = H - doorH - 4;
    ctx.fillStyle = frameCol;
    ctx.fillRect(doorX - 7, doorY - 7, doorW + 14, doorH + 7);
    ctx.fillStyle = hexCss(def.door);
    ctx.fillRect(doorX, doorY, doorW, doorH);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(doorX + 8, doorY + doorH * 0.48, doorW - 16, doorH * 0.20);
    ctx.fillRect(doorX + 8, doorY + doorH * 0.74, doorW - 16, doorH * 0.18);
    ctx.fillStyle = '#ffe5aa';
    ctx.fillRect(doorX + 8, doorY + 10, doorW - 16, doorH * 0.28);
    ctx.fillStyle = '#e8c45e';
    ctx.beginPath();
    ctx.arc(doorX + doorW - 11, doorY + doorH * 0.56, 3.6, 0, Math.PI * 2);
    ctx.fill();

    drawArchitecturalWindow(ctx, W * 0.09, H * 0.30, W * 0.24, H * 0.42, {
      frame: frameCol,
      shutter: shutterCol,
      arched,
      warmLit: rng() < 0.45
    });
    drawArchitecturalWindow(ctx, W * 0.67, H * 0.30, W * 0.24, H * 0.42, {
      frame: frameCol,
      shutter: shutterCol,
      arched,
      warmLit: rng() < 0.40
    });
    return;
  }

  // Banda intermedia entre pisos (Planta Baja + Primer Piso)
  ctx.fillStyle = hexCss(def.trim);
  ctx.fillRect(0, H * 0.49, W, 7);

  // Ventanas planta alta (2 ventanas amplias bien proporcionadas)
  drawArchitecturalWindow(ctx, W * 0.14, H * 0.14, W * 0.26, H * 0.26, {
    frame: frameCol,
    shutter: shutterCol,
    arched,
    warmLit: rng() < 0.35,
    balcony: def.style === 'mediterranean'
  });
  drawArchitecturalWindow(ctx, W * 0.60, H * 0.14, W * 0.26, H * 0.26, {
    frame: frameCol,
    shutter: shutterCol,
    arched,
    warmLit: rng() < 0.45,
    balcony: def.style === 'mediterranean'
  });

  // Planta baja: puerta arquitectónica centrada + 2 ventanas laterales
  const doorW = W * 0.20;
  const doorH = H * 0.34;
  const doorX = (W - doorW) * 0.5;
  const doorY = H - doorH - 4;
  ctx.fillStyle = frameCol;
  ctx.fillRect(doorX - 6, doorY - 6, doorW + 12, doorH + 6);
  ctx.fillStyle = hexCss(def.door);
  ctx.fillRect(doorX, doorY, doorW, doorH);
  // Paneles de puerta + vidrio superior + picaporte dorado
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(doorX + 7, doorY + doorH * 0.45, doorW - 14, doorH * 0.22);
  ctx.fillRect(doorX + 7, doorY + doorH * 0.72, doorW - 14, doorH * 0.20);
  ctx.fillStyle = '#ffe5aa';
  ctx.fillRect(doorX + 8, doorY + 8, doorW - 16, doorH * 0.28);
  ctx.fillStyle = '#e8c45e';
  ctx.beginPath();
  ctx.arc(doorX + doorW - 10, doorY + doorH * 0.54, 3.2, 0, Math.PI * 2);
  ctx.fill();

  drawArchitecturalWindow(ctx, W * 0.10, H * 0.58, W * 0.22, H * 0.22, {
    frame: frameCol,
    shutter: shutterCol,
    warmLit: rng() < 0.5
  });
  drawArchitecturalWindow(ctx, W * 0.68, H * 0.58, W * 0.22, H * 0.22, {
    frame: frameCol,
    shutter: shutterCol,
    warmLit: rng() < 0.35
  });
}

function drawUrbanFacade(ctx, W, H, def, rng) {
  if (def.style === 'brick') {
    drawBrickMasonry(ctx, W, H, def.wall, rng);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, shadeHex(def.wall, 1.04));
    bg.addColorStop(1, shadeHex(def.wall, 0.88));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawStuccoGrain(ctx, W, H, rng, 0.04);
  }

  const floors = def.floors || 5;
  const cols = def.cols || 4;
  const floorH = H / floors;
  const colW = W / cols;

  // Pilastras y cornisas estructurales
  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    // Franja horizontal de losa / cornisa
    ctx.fillStyle = hexCss(def.trim);
    ctx.fillRect(0, fy, W, Math.max(4, floorH * 0.13));
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, fy + Math.max(4, floorH * 0.13), W, 3);

    // Planta baja comercial (solo en la fila inferior)
    const isGround = (f === floors - 1);
    for (let c = 0; c < cols; c++) {
      const cx = c * colW;
      const padX = colW * (def.style === 'glassgrid' || def.style === 'modern_tower' ? 0.09 : 0.16);
      const padY = floorH * (isGround ? 0.18 : 0.22);
      const ww = colW - padX * 2;
      const wh = floorH - padY - floorH * 0.10;
      const warmLit = rng() < (isGround ? 0.6 : 0.28);
      drawArchitecturalWindow(ctx, cx + padX, fy + padY, ww, wh, {
        frame: hexCss(def.trim),
        glassTop: shadeHex(def.glass || 0x456b88, 1.18),
        glassBot: shadeHex(def.glass || 0x456b88, 0.72),
        warmLit,
        mullions: def.style !== 'brutalist',
        balcony: !isGround && (def.style === 'beauxarts' || def.style === 'rational') && (c % 2 === 0)
      });
    }
  }
}

function drawTowerFacade(ctx, W, H, def, rng) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, shadeHex(def.wall, 1.12));
  bg.addColorStop(0.5, hexCss(def.wall));
  bg.addColorStop(1, shadeHex(def.wall, 0.80));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const floors = def.floors || 6;
  const cols = def.cols || 5;
  const fh = H / floors;
  const cw = W / cols;

  for (let f = 0; f < floors; f++) {
    const fy = f * fh;
    ctx.fillStyle = hexCss(def.trim);
    ctx.fillRect(0, fy, W, 5);
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 4;
      const y = fy + 7;
      const w = cw - 8;
      const h = fh - 11;
      const gg = ctx.createLinearGradient(x, y, x + w, y + h);
      const lit = rng() < 0.30;
      gg.addColorStop(0, lit ? '#ffeaad' : shadeHex(def.glass, 1.24));
      gg.addColorStop(1, lit ? '#9c6c38' : shadeHex(def.glass, 0.68));
      ctx.fillStyle = gg;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + 2, y + 2, w * 0.35, h - 4);
    }
    if (def.style === 'futurist' && f % 2 === 0) {
      ctx.fillStyle = 'rgba(77, 226, 255, 0.75)';
      ctx.fillRect(0, fy + 2, W, 2);
    }
  }
}

function drawCastleFacade(ctx, W, H, def, rng) {
  drawStoneMasonry(ctx, W, H, def.wall, rng, 14, 6);
  drawStuccoGrain(ctx, W, H, rng, 0.06);
  // Aspilleras / ventanales de piedra
  ctx.fillStyle = '#25221e';
  ctx.fillRect(W * 0.45, H * 0.25, W * 0.10, H * 0.26);
  ctx.fillStyle = hexCss(def.trim);
  ctx.strokeStyle = hexCss(def.trim);
  ctx.lineWidth = 4;
  ctx.strokeRect(W * 0.45, H * 0.25, W * 0.10, H * 0.26);
}

function drawConcreteFacade(ctx, W, H, def, rng) {
  ctx.fillStyle = hexCss(def.wall);
  ctx.fillRect(0, 0, W, H);
  drawStuccoGrain(ctx, W, H, rng, 0.055);
  ctx.strokeStyle = 'rgba(40,40,40,0.16)';
  ctx.lineWidth = 2;
  for (let y = 0; y < H; y += H / 4) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let x = 0; x < W; x += W / 4) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
}

function createProceduralTexture(key) {
  const def = DEFS[key];
  if (!def) return null;
  if (textures.has(key)) return textures.get(key);
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rng = mulberry32(hashStr('hikland_arch_v2_' + key));
  if (def.kind === 'house') drawHouseFacade(ctx, size, size, def, rng);
  else if (def.kind === 'urban') drawUrbanFacade(ctx, size, size, def, rng);
  else if (def.kind === 'tower') drawTowerFacade(ctx, size, size, def, rng);
  else if (def.kind === 'castle') drawCastleFacade(ctx, size, size, def, rng);
  else drawConcreteFacade(ctx, size, size, def, rng);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = def.wrap;
  texture.wrapT = def.wrap;
  texture.repeat.set(def.repeat[0], def.repeat[1]);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  texture.userData.shared = true;
  textures.set(key, texture);
  return texture;
}

function pick(list, rng) {
  if (!list.length) return null;
  const value = typeof rng === 'function' ? rng() : Math.random();
  return list[Math.min(list.length - 1, Math.floor(value * list.length))];
}

export function getBuildingMaterial(key) {
  if (!DEFS[key]) return null;
  if (materials.has(key)) return materials.get(key);
  const def = DEFS[key];
  const texture = createProceduralTexture(key);
  const material = new THREE.MeshLambertMaterial({
    map: texture || null,
    color: texture ? 0xffffff : (def.wall || 0xd6cfc2)
  });
  material.userData.shared = true;
  material.userData.buildingKey = key;
  materials.set(key, material);
  return material;
}

export function pickHouseVariant(biome, rng, singleStory = false) {
  if (singleStory) {
    if (biome === 'highland' || biome === 'cold_plateau' || biome === 'sacred' || biome === 'countryside') {
      return pick(['house_cabana_1p', 'house_baja_1p'], rng);
    }
    return 'house_baja_1p';
  }
  if (biome === 'desert' || biome === 'wasteland') {
    return pick(['house_piedra', 'house_mediterranea', 'house_moderna'], rng);
  }
  if (biome === 'urban_coast' || biome === 'tropical_coast') {
    return pick(['house_costera', 'house_mediterranea', 'house_artdeco', 'house_moderna'], rng);
  }
  if (biome === 'highland' || biome === 'cold_plateau' || biome === 'sacred') {
    return pick(['house_madera', 'house_piedra', 'house_artdeco'], rng);
  }
  return pick(HOUSE_VARIANTS, rng);
}

export function pickUrbanVariant(rng, tall = true, height = 14) {
  const value = typeof rng === 'function' ? rng() : Math.random();
  if (tall && height >= 24) {
    if (value < 0.42) return 'urban_torre_10';
    if (value < 0.62) return 'torre_cristal';
    if (value < 0.80) return 'torre_roja';
    if (value < 0.92) return 'futurista';
  }
  if (tall && value < 0.025) return 'futurista';
  if (tall && value < 0.055) return 'torre_roja';
  if (tall && value < 0.085) return 'torre_cristal';
  return pick(URBAN_VARIANTS, rng);
}

export function pickBuildingVariant(biome, rng, tall = false, height = 6) {
  if (biome === 'urban_coast' || tall) return pickUrbanVariant(rng, tall, height);
  return pickHouseVariant(biome, rng, height > 0 && height < 4.5);
}

export function getFacadeFloorCount(materialKey, height = 6, kind = 'building') {
  const def = materialKey ? DEFS[materialKey] : null;
  if (def) {
    if (def.kind === 'house') {
      return Math.max(1, Math.min(3, def.floors || 2));
    }
    if (def.kind === 'urban' || def.kind === 'tower') {
      const repY = Array.isArray(def.repeat) ? Math.max(1, Math.round(def.repeat[1] || 1)) : 1;
      const skinFloors = (def.floors || 5) * repY;
      return Math.max(2, Math.min(12, skinFloors));
    }
    if (def.kind === 'castle') {
      return Math.max(2, Math.min(6, Math.round((Number(height) || 10) / 3.5)));
    }
  }
  const h = Number(height) || 5;
  if (kind === 'cabin' && h < 4.5) return 1;
  if (h < 4.5) return 1;
  if (h < 8.6) return 2;
  return Math.max(2, Math.min(12, Math.round(h / 3.4)));
}

export function getBuildingStyleInfo(materialKey) {
  const def = materialKey ? DEFS[materialKey] : null;
  if (!def) return { kind: 'house', style: 'classic', wall: 0xf2eadc, accent: 0x3a7c80, floors: 2 };
  return {
    kind: def.kind || 'house',
    style: def.style || 'classic',
    wall: def.wall || 0xf2eadc,
    accent: def.accent || def.trim || 0x3a7c80,
    floors: getFacadeFloorCount(materialKey)
  };
}

export function getCastleMaterial(kind = 'wall') {
  return getBuildingMaterial(kind === 'tower' ? 'castle_tower' : 'castle_wall');
}

export function getTowerMaterial(kind = 'red') {
  return getBuildingMaterial(kind === 'glass' ? 'torre_cristal' : 'torre_roja');
}

export function getConcreteMaterial() {
  return getBuildingMaterial('concrete');
}

export function getFuturistMaterial() {
  return getBuildingMaterial('futurista');
}
