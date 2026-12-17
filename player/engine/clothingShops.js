// clothingShops.js - 5 Tiendas Físicas de Ropa 3D + Armario CSS Completo (0 imágenes PNG)
// Usa estampados y maniquíes generados 100% con CSS para máximo rendimiento gráfico y variedad total.

import * as THREE from 'three';
import {
  loadPlayerAppearance,
  savePlayerAppearance,
  TOP_STYLE_OPTIONS,
  BOTTOM_STYLE_OPTIONS,
  CSS_PATTERN_OPTIONS,
  CLOTH_SWATCHES,
  cssPatternStyle
} from './playerCustomizer.js?v=20261224customizer';

const STORAGE_PREFIX = 'hikland_clothing_shops_v2_';

export const SHOE_SWATCHES = [0x21242b, 0x3a2618, 0x5c3d28, 0x4b5563, 0xd8d2c7, 0x1d344a, 0x6b2c36, 0x2f4d3c];
export const ACCENT_SWATCHES = [0xd99b42, 0x5ee7ff, 0xe05d6e, 0x7dffae, 0xc98eff, 0xf2ece0, 0x3b8a8a, 0xd46a45, 0xf4c44e, 0x2c3e50];

export const CLOTHING_SHOP_DEFS = [
  {
    id: 'boutique_union',
    name: 'Boutique Central · G. De la Unión',
    region: 'G. De la Unión',
    anchor: 'spawn',
    offset: [-26, 20],
    color: '#5ee7ff',
    wallColor: 0xf4eee4,
    awningA: 0x224b6e,
    awningB: 0xf6f1e6,
    tagline: 'Moda urbana, chamarras de expedición y estampados modernos en tejido CSS.',
    outfits: [
      { id: 'urbano_clasico', name: 'Explorador de la Unión', price: 0, topStyle: 'chamarra', topColor: 0x224b6e, topPattern: 'liso', bottomStyle: 'pants_recto', bottomColor: 0x252d3a, bottomPattern: 'denim', shoeColor: 0x2b1f18, accentColor: 0xd99b42, hasScarf: true, hasCape: false, desc: 'Chamarra técnica azul marino con mezclilla y bufanda ocre.' },
      { id: 'urbano_grafito', name: 'Streetwear Grafito', price: 30, topStyle: 'playera', topColor: 0x282e3b, topPattern: 'rayas_h', bottomStyle: 'pants_cargo', bottomColor: 0x3b424d, bottomPattern: 'liso', shoeColor: 0x1a1d24, accentColor: 0x5ee7ff, hasScarf: false, hasCape: false, desc: 'Playera rayada grafito con pantalón cargo urbano.' },
      { id: 'urbano_cuadros', name: 'Leñador Ciudadano', price: 40, topStyle: 'cuadros', topColor: 0x8c3434, topPattern: 'cuadros', bottomStyle: 'pants_slim', bottomColor: 0x283447, bottomPattern: 'denim', shoeColor: 0x3a2618, accentColor: 0xe6c37a, hasScarf: false, hasCape: false, desc: 'Camisa de cuadros carmesí y pantalón slim índigo.' },
      { id: 'urbano_falda', name: 'Chic Avenida Central', price: 45, topStyle: 'blusa', topColor: 0xebe6db, topPattern: 'vichy', bottomStyle: 'skirt_mediana', bottomColor: 0x2f3b52, bottomPattern: 'liso', shoeColor: 0x23262e, accentColor: 0xe05d6e, hasScarf: true, hasCape: false, desc: 'Blusa vichy marfil fluida con falda plisada azul noche.' },
      { id: 'urbano_espiga', name: 'Sastre de Estudio', price: 55, topStyle: 'chamarra', topColor: 0x4b5563, topPattern: 'espiga', bottomStyle: 'pants_slim', bottomColor: 0x282e3b, bottomPattern: 'rayas_v', shoeColor: 0x21242b, accentColor: 0xd9b36c, hasScarf: false, hasCape: false, desc: 'Tejido espiga pizarra con pantalón de raya diplomática.' },
      { id: 'urbano_salvia', name: 'Paseo Botánico', price: 40, topStyle: 'tunic', topColor: 0x5c8a66, topPattern: 'rombos', bottomStyle: 'pants_recto', bottomColor: 0xd8c8b0, bottomPattern: 'liso', shoeColor: 0x5c3d28, accentColor: 0xf2ece0, hasScarf: false, hasCape: false, desc: 'Túnica salvia de rombos suaves con pantalón lino.' }
    ]
  },
  {
    id: 'moda_ensenarua',
    name: 'Moda Costera · Ensenarua',
    region: 'Ensenarua',
    anchor: 'world',
    pos: [860, 125],
    color: '#3ec6e0',
    wallColor: 0xf7f5ef,
    awningA: 0x2a8e9c,
    awningB: 0xfff8e8,
    tagline: 'Guayaberas frescas, rayas náuticas y colores suaves del Pacífico.',
    outfits: [
      { id: 'costa_guayabera', name: 'Guayabera del Muelle', price: 25, topStyle: 'guayabera', topColor: 0xf2efe6, topPattern: 'rayas_v', bottomStyle: 'pants_recto', bottomColor: 0x4b749f, bottomPattern: 'liso', shoeColor: 0x5c3d28, accentColor: 0x3ec6e0, hasScarf: false, hasCape: false, desc: 'Clásica guayabera blanca con líneas verticales marinas.' },
      { id: 'costa_turquesa', name: 'Brisa de Playa Hermosa', price: 35, topStyle: 'blusa', topColor: 0x2d8b94, topPattern: 'costero', bottomStyle: 'skirt_corta', bottomColor: 0xd8c8b0, bottomPattern: 'liso', shoeColor: 0x6b4e34, accentColor: 0xf4c44e, hasScarf: false, hasCape: false, desc: 'Blusa costera turquesa fluida con falda arena clara.' },
      { id: 'costa_coral', name: 'Atardecer Costero', price: 50, topStyle: 'tunic', topColor: 0xc2674a, topPattern: 'costero', bottomStyle: 'skirt_larga', bottomColor: 0x224b6e, bottomPattern: 'liso', shoeColor: 0x3a2618, accentColor: 0xd9b36c, hasScarf: true, hasCape: false, desc: 'Túnica coral de franja cálida y falda larga ondeante.' },
      { id: 'costa_capitan', name: 'Capitán de Bahía', price: 60, topStyle: 'chamarra', topColor: 0x1d3f66, topPattern: 'gala_borde', bottomStyle: 'pants_slim', bottomColor: 0xebe6db, bottomPattern: 'liso', shoeColor: 0x2a2420, accentColor: 0xf4c44e, hasScarf: true, hasCape: false, desc: 'Chamarra náutica con ribete dorado y pantalón marfil.' },
      { id: 'costa_marinero', name: 'Marinero de Regata', price: 35, topStyle: 'playera', topColor: 0xebe6db, topPattern: 'rayas_h', bottomStyle: 'pants_recto', bottomColor: 0x224b6e, bottomPattern: 'denim', shoeColor: 0xd8d2c7, accentColor: 0x224b6e, hasScarf: false, hasCape: false, desc: 'Rayas marineras azul sobre marfil y denim ligero.' },
      { id: 'costa_espuma', name: 'Verano en Vichy', price: 45, topStyle: 'blusa', topColor: 0x4b749f, topPattern: 'vichy', bottomStyle: 'skirt_mediana', bottomColor: 0xebe6db, bottomPattern: 'liso', shoeColor: 0x5c3d28, accentColor: 0x5ee7ff, hasScarf: false, hasCape: false, desc: 'Cuadros vichy celeste fresco con falda blanca de verano.' }
    ]
  },
  {
    id: 'atelier_arua',
    name: 'Atelier del Norte · Arua',
    region: 'Arua',
    anchor: 'world',
    pos: [-610, -140],
    color: '#9fd8ff',
    wallColor: 0xe9eef4,
    awningA: 0x3b5878,
    awningB: 0xdce8f2,
    tagline: 'Abrigos térmicos, tejidos de espiga, rombos y franelas de montaña.',
    outfits: [
      { id: 'norte_abrigo', name: 'Abrigo Alpino de Arua', price: 45, topStyle: 'chamarra', topColor: 0x8c3434, topPattern: 'espiga', bottomStyle: 'pants_cargo', bottomColor: 0x282e3b, bottomPattern: 'liso', shoeColor: 0x241a14, accentColor: 0xebe6db, hasScarf: true, hasCape: false, desc: 'Chamarra vino en espiga con bufanda térmica crema.' },
      { id: 'norte_glaciar', name: 'Viajero del Glaciar', price: 60, topStyle: 'chamarra', topColor: 0x354d59, topPattern: 'gala_borde', bottomStyle: 'pants_recto', bottomColor: 0x222c38, bottomPattern: 'denim', shoeColor: 0x1d2026, accentColor: 0x5ee7ff, hasScarf: true, hasCape: true, desc: 'Conjunto azul glaciar con ribete claro y capa protectora.' },
      { id: 'norte_bosque', name: 'Tejido de Pino', price: 45, topStyle: 'cuadros', topColor: 0x2f6e52, topPattern: 'cuadros', bottomStyle: 'pants_slim', bottomColor: 0x6b5344, bottomPattern: 'liso', shoeColor: 0x3a2618, accentColor: 0xd99b42, hasScarf: true, hasCape: false, desc: 'Franela verde pino a cuadros con bufanda ocre.' },
      { id: 'norte_nieve', name: 'Dama de la Escarcha', price: 65, topStyle: 'blusa', topColor: 0xebe6db, topPattern: 'rombos', bottomStyle: 'skirt_larga', bottomColor: 0x4b749f, bottomPattern: 'liso', shoeColor: 0x2b323e, accentColor: 0x5ee7ff, hasScarf: false, hasCape: true, desc: 'Atuendo invernal marfil de rombos con capa fluida.' },
      { id: 'norte_cabana', name: 'Suéter de Cabaña', price: 40, topStyle: 'playera', topColor: 0x6b5344, topPattern: 'rombos', bottomStyle: 'pants_recto', bottomColor: 0x282e3b, bottomPattern: 'liso', shoeColor: 0x3a2618, accentColor: 0xd8c8b0, hasScarf: true, hasCape: false, desc: 'Tejido argyle cacao cálido con bufanda tejida.' },
      { id: 'norte_aurora', name: 'Túnica de la Cumbre', price: 55, topStyle: 'tunic', topColor: 0x876fa8, topPattern: 'rayas_h', bottomStyle: 'skirt_mediana', bottomColor: 0x354d59, bottomPattern: 'liso', shoeColor: 0x21242b, accentColor: 0xf2ece0, hasScarf: true, hasCape: false, desc: 'Túnica lavanda invernal con franjas suaves.' }
    ]
  },
  {
    id: 'sastreria_principado',
    name: 'Sastrería Real · Principado',
    region: 'Principado',
    anchor: 'world',
    pos: [125, -260],
    color: '#d99bff',
    wallColor: 0xf2eaf6,
    awningA: 0x5c2478,
    awningB: 0xf4d68c,
    tagline: 'Alta sastrería, casacas con ribete de gala y elegancia ceremonial.',
    outfits: [
      { id: 'real_gala', name: 'Gala del Principado', price: 65, topStyle: 'royal_coat', topColor: 0x3b2a4a, topPattern: 'gala_borde', bottomStyle: 'pants_slim', bottomColor: 0x1d1a26, bottomPattern: 'liso', shoeColor: 0x18151d, accentColor: 0xf4c44e, hasScarf: false, hasCape: true, desc: 'Casaca púrpura real con ribetes dorados y capa fluida.' },
      { id: 'real_carmesi', name: 'Nobleza Carmesí', price: 75, topStyle: 'royal_coat', topColor: 0x8c3434, topPattern: 'gala_borde', bottomStyle: 'skirt_larga', bottomColor: 0x3b2a4a, bottomPattern: 'liso', shoeColor: 0x221418, accentColor: 0xf4c44e, hasScarf: false, hasCape: true, desc: 'Vestimenta ceremonial carmesí con falda larga y capa.' },
      { id: 'real_esmeralda', name: 'Canciller Esmeralda', price: 80, topStyle: 'royal_coat', topColor: 0x1d5c4c, topPattern: 'rayas_v', bottomStyle: 'pants_recto', bottomColor: 0x1c2826, bottomPattern: 'liso', shoeColor: 0x1d1a16, accentColor: 0xd9b36c, hasScarf: false, hasCape: true, desc: 'Saco largo verde esmeralda con rayas finas y capa.' },
      { id: 'real_blanco', name: 'Sastre de Corte Marfil', price: 70, topStyle: 'guayabera', topColor: 0xebe6db, topPattern: 'gala_borde', bottomStyle: 'pants_slim', bottomColor: 0x282e3b, bottomPattern: 'liso', shoeColor: 0x2c221a, accentColor: 0xd99b42, hasScarf: true, hasCape: false, desc: 'Elegancia clásica marfil con acentos dorados.' },
      { id: 'real_lavanda', name: 'Velada de Palacio', price: 60, topStyle: 'blusa', topColor: 0x876fa8, topPattern: 'rombos', bottomStyle: 'skirt_larga', bottomColor: 0xebe6db, bottomPattern: 'liso', shoeColor: 0x3a2618, accentColor: 0xf4c44e, hasScarf: false, hasCape: false, desc: 'Blusa lavanda tejida en rombos y falda larga marfil.' },
      { id: 'real_rosa', name: 'Diplomacia de Jardín', price: 55, topStyle: 'chamarra', topColor: 0xb84a72, topPattern: 'espiga', bottomStyle: 'pants_slim', bottomColor: 0xebe6db, bottomPattern: 'liso', shoeColor: 0x5c3d28, accentColor: 0xd9b36c, hasScarf: true, hasCape: false, desc: 'Chamarra bugambilia suave con pantalón crema.' }
    ]
  },
  {
    id: 'mercado_sol',
    name: 'Mercado Textil del Sol · Dunas',
    region: 'Desierto del Sol',
    anchor: 'world',
    pos: [-285, 195],
    color: '#ffb74d',
    wallColor: 0xf2dec2,
    awningA: 0xc2622d,
    awningB: 0xf7e3be,
    tagline: 'Túnicas ligeras, tejidos de telar artesanal y tonos terracota.',
    outfits: [
      { id: 'sol_nomada', name: 'Nómada de las Dunas', price: 35, topStyle: 'tunic', topColor: 0xd48535, topPattern: 'costero', bottomStyle: 'pants_cargo', bottomColor: 0x6b5344, bottomPattern: 'liso', shoeColor: 0x3a2618, accentColor: 0xf2ece0, hasScarf: true, hasCape: false, desc: 'Túnica ocre con franja tejida y bufanda para dunas.' },
      { id: 'sol_terracota', name: 'Artesana Terracota', price: 45, topStyle: 'blusa', topColor: 0xc2674a, topPattern: 'rombos', bottomStyle: 'skirt_mediana', bottomColor: 0xd8c8b0, bottomPattern: 'liso', shoeColor: 0x5c3d28, accentColor: 0x2d8b94, hasScarf: false, hasCape: false, desc: 'Blusa terracota en rombos con falda arena y turquesa.' },
      { id: 'sol_oasis', name: 'Guía del Oasis', price: 50, topStyle: 'guayabera', topColor: 0xd8c8b0, topPattern: 'rayas_v', bottomStyle: 'pants_recto', bottomColor: 0x2f6e52, bottomPattern: 'liso', shoeColor: 0x3a2618, accentColor: 0xd48535, hasScarf: true, hasCape: false, desc: 'Camisa fresca de lino arena con pantalón bosque.' },
      { id: 'sol_dorado', name: 'Viajero del Eclipse', price: 80, topStyle: 'chamarra', topColor: 0x3b2a4a, topPattern: 'gala_borde', bottomStyle: 'pants_slim', bottomColor: 0x282e3b, bottomPattern: 'liso', shoeColor: 0x21242b, accentColor: 0xf4c44e, hasScarf: false, hasCape: true, desc: 'Chamarra nocturna con ribete solar y capa dorada.' },
      { id: 'sol_telar', name: 'Telar de Mediodía', price: 40, topStyle: 'tunic', topColor: 0xd9b36c, topPattern: 'vichy', bottomStyle: 'pants_recto', bottomColor: 0xc2674a, bottomPattern: 'liso', shoeColor: 0x5c3d28, accentColor: 0xebe6db, hasScarf: false, hasCape: false, desc: 'Tejido artesanal dorado claro con pantalón terracota.' },
      { id: 'sol_duna', name: 'Danza del Viento', price: 55, topStyle: 'blusa', topColor: 0xebe6db, topPattern: 'espiga', bottomStyle: 'skirt_larga', bottomColor: 0xd48535, bottomPattern: 'costero', shoeColor: 0x5c3d28, accentColor: 0x2d8b94, hasScarf: true, hasCape: false, desc: 'Blusa espiga ligera con falda larga ocre y acento turquesa.' }
    ]
  }
];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function hexToCss(hex) {
  return '#' + (Number(hex) & 0xffffff).toString(16).padStart(6, '0');
}

function makeBoutiqueSignTexture(title, subtitle, accentHex) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#121928';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = accentHex || '#5ee7ff';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = accentHex || '#5ee7ff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 28), 128, 25);
  ctx.fillStyle = '#eef5ff';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('ARMARIO CSS · ' + subtitle.toUpperCase(), 128, 46);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

// Renderiza una silueta/maniquí 100% en CSS (0 PNG, 0 WebGL extra, instantáneo)
function renderCssMannequinHtml(o, compact = false) {
  const topCss = cssPatternStyle(o.topPattern || (o.topStyle === 'cuadros' ? 'cuadros' : 'liso'), o.topColor, o.accentColor);
  const botCss = cssPatternStyle(o.bottomPattern || 'liso', o.bottomColor, o.accentColor);
  const accCss = hexToCss(o.accentColor || 0xd99b42);
  const shoeCss = hexToCss(o.shoeColor || 0x2b1f18);
  const isSkirt = String(o.bottomStyle || '').startsWith('skirt_');
  const isLongCoat = o.topStyle === 'royal_coat' || o.topStyle === 'chamarra';
  return `<div class="hk-cs-mannequin ${compact ? 'compact' : ''}">
    ${o.hasCape ? `<span class="hk-mq-cape" style="background:${accCss};"></span>` : ''}
    <span class="hk-mq-head"></span>
    ${o.hasScarf ? `<span class="hk-mq-scarf" style="background:${accCss};"></span>` : ''}
    <span class="hk-mq-top ${isLongCoat ? 'coat' : ''}" style="${topCss}">
      ${isLongCoat ? `<i class="hk-mq-lapel" style="background:${accCss};"></i>` : ''}
    </span>
    <span class="hk-mq-bot ${isSkirt ? 'skirt' : 'pants'}" style="${botCss}"></span>
    <span class="hk-mq-shoes"><i style="background:${shoeCss};"></i><i style="background:${shoeCss};"></i></span>
  </div>`;
}

let stylesInjected = false;
function injectShopStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-clothshop-style';
  style.textContent = `
    .hk-cs-modal {
      position: fixed; inset: 0; z-index: 1890; display: flex; align-items: center; justify-content: center;
      padding: 14px; background: rgba(5, 10, 20, .86); backdrop-filter: blur(8px);
    }
    .hk-cs-modal.hidden { display: none; }
    .hk-cs-panel {
      width: min(1020px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(94,231,255,.45);
      background: linear-gradient(155deg, #111d32, #080f1c 70%, #101a2e);
      box-shadow: 0 30px 90px rgba(0,0,0,.78); color: #eef5ff; font-family: system-ui, sans-serif;
    }
    .hk-cs-head {
      display: flex; align-items: center; gap: 12px; padding: 14px 18px; flex-wrap: wrap;
      border-bottom: 1px solid rgba(94,231,255,.22);
    }
    .hk-cs-head small { display: block; color: #5ee7ff; font: 800 .58rem monospace; letter-spacing: .16em; }
    .hk-cs-head h2 { margin: 2px 0 0; font-size: 1.12rem; color: #fff; }
    .hk-cs-coins {
      margin-left: auto; padding: 5px 12px; border-radius: 999px;
      border: 1px solid rgba(125,255,174,.5); background: rgba(125,255,174,.14);
      color: #7dffae; font: 800 .7rem monospace;
    }
    .hk-cs-close {
      width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,.22);
      background: rgba(255,255,255,.07); color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-cs-body { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 18px 20px; }
    .hk-cs-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
    .hk-cs-tab {
      padding: 8px 13px; border-radius: 999px; border: 1px solid rgba(142,172,220,.3);
      background: rgba(255,255,255,.04); color: #d0e2ff; font: 800 .66rem monospace; cursor: pointer;
    }
    .hk-cs-tab.active { border-color: #5ee7ff; background: rgba(94,231,255,.18); color: #fff; }
    .hk-cs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(235px, 1fr)); gap: 11px; }
    .hk-cs-card {
      display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 15px;
      border: 1px solid rgba(142,172,220,.26); background: rgba(255,255,255,.04);
    }
    .hk-cs-card-top { display: flex; gap: 10px; align-items: center; }
    .hk-cs-card h4 { margin: 0; font-size: .9rem; color: #fff; }
    .hk-cs-card p { margin: 0; font-size: .73rem; color: #b7cae6; line-height: 1.38; }
    .hk-cs-swatches { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; }
    .hk-cs-sw {
      width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgba(255,255,255,.28);
      cursor: pointer; padding: 0; transition: transform .12s;
    }
    .hk-cs-sw:hover { transform: scale(1.1); }
    .hk-cs-sw.active { border-color: #7dffae; box-shadow: 0 0 0 2px rgba(125,255,174,.38); transform: scale(1.12); }
    .hk-cs-pat {
      display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px; border-radius: 10px;
      border: 1px solid rgba(142,172,220,.28); background: rgba(0,0,0,.28); color: #d8e7ff;
      font: 700 .66rem system-ui, sans-serif; cursor: pointer;
    }
    .hk-cs-pat.active { border-color: #5ee7ff; background: rgba(94,231,255,.2); color: #fff; }
    .hk-cs-pat-box {
      width: 18px; height: 18px; border-radius: 5px; border: 1px solid rgba(255,255,255,.35); display: inline-block;
    }
    .hk-cs-wardrobe-layout {
      display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 16px; align-items: start;
    }
    .hk-cs-preview-box {
      position: sticky; top: 0; display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding: 16px 12px; border-radius: 18px; border: 1px solid rgba(94,231,255,.3);
      background: radial-gradient(circle at 50% 24%, rgba(36,68,108,.6), rgba(8,14,26,.92));
      text-align: center;
    }
    .hk-cs-mannequin {
      position: relative; width: 112px; height: 188px; display: flex; flex-direction: column;
      align-items: center; justify-content: flex-start; padding-top: 8px;
    }
    .hk-cs-mannequin.compact { width: 54px; height: 92px; padding-top: 4px; flex: 0 0 auto; }
    .hk-mq-head {
      width: 24%; height: 15%; border-radius: 50%; background: linear-gradient(145deg, #f2d2b1, #c99469);
      border: 1px solid rgba(255,255,255,.25); z-index: 2; margin-bottom: 3px;
    }
    .hk-mq-scarf {
      width: 34%; height: 6%; border-radius: 999px; margin-top: -2px; margin-bottom: -2px; z-index: 4;
      box-shadow: 0 2px 4px rgba(0,0,0,.35);
    }
    .hk-mq-cape {
      position: absolute; top: 20%; width: 78%; height: 60%; border-radius: 14px 14px 28px 28px;
      opacity: .82; z-index: 1; box-shadow: inset 0 -10px 18px rgba(0,0,0,.35);
    }
    .hk-mq-top {
      position: relative; width: 54%; height: 34%; border-radius: 14px 14px 6px 6px;
      border: 1px solid rgba(255,255,255,.22); z-index: 3; overflow: hidden;
      box-shadow: 0 4px 10px rgba(0,0,0,.3);
    }
    .hk-mq-top.coat { border-radius: 14px 14px 10px 10px; height: 38%; }
    .hk-mq-lapel {
      position: absolute; left: 50%; top: 0; bottom: 0; width: 5px; transform: translateX(-50%); opacity: .85;
    }
    .hk-mq-bot {
      width: 48%; height: 36%; margin-top: -2px; z-index: 2; border: 1px solid rgba(255,255,255,.16);
      box-shadow: 0 4px 10px rgba(0,0,0,.28);
    }
    .hk-mq-bot.pants { border-radius: 4px 4px 8px 8px; clip-path: polygon(0 0,100% 0,94% 100%,58% 100%,50% 24%,42% 100%,6% 100%); }
    .hk-mq-bot.skirt { width: 64%; border-radius: 6px 6px 20px 20px; clip-path: polygon(16% 0,84% 0,100% 100%,0 100%); }
    .hk-mq-shoes { display: flex; gap: 18%; width: 44%; height: 7%; margin-top: 2px; z-index: 3; }
    .hk-mq-shoes i { flex: 1; border-radius: 4px 4px 6px 6px; border: 1px solid rgba(255,255,255,.2); }
    .hk-cs-sec {
      padding: 11px 13px; border-radius: 14px; border: 1px solid rgba(142,172,220,.22);
      background: rgba(255,255,255,.035); margin-bottom: 10px;
    }
    .hk-cs-sec small { display: block; font: 800 .62rem monospace; color: #ffd166; letter-spacing: .08em; margin-bottom: 6px; }
    .hk-cs-btn {
      margin-top: auto; padding: 9px 12px; border-radius: 10px;
      border: 1px solid rgba(125,255,174,.55); background: rgba(125,255,174,.16);
      color: #fff; font: 800 .7rem monospace; cursor: pointer;
    }
    .hk-cs-btn.gold { border-color: rgba(255,209,102,.65); background: rgba(255,209,102,.18); color: #ffe7a3; }
    .hk-cs-btn.ghost { border-color: rgba(255,255,255,.24); background: rgba(255,255,255,.06); color: #d8e7ff; }
    .hk-cs-btn:disabled { opacity: .48; cursor: not-allowed; }
    @media (max-width: 720px) {
      .hk-cs-wardrobe-layout { grid-template-columns: 1fr; }
      .hk-cs-preview-box { position: static; }
    }
  `;
  document.head.appendChild(style);
}

export class ClothingShopsSystem {
  constructor(options = {}) {
    this.scene = options.scene || null;
    this.terrain = options.terrain || null;
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.getDraccoins = options.getDraccoins || (() => 0);
    this.spendDraccoins = options.spendDraccoins || (() => false);
    this.onApplyAppearance = options.onApplyAppearance || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onClose = options.onClose || (() => {});

    this.state = this.load();
    this.group = new THREE.Group();
    this.group.name = 'hikland_5_clothing_shops';
    if (this.scene) this.scene.add(this.group);

    this.shops = [];
    this.colliders = [];
    this._mannequins = [];
    this._modal = null;
    this.opened = false;
    this._activeShop = null;

    injectShopStyles();
    this._placeAllShops(options.spawn || { x: 0, z: 0 });
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        const owned = Array.isArray(raw.ownedOutfits) ? [...new Set(['urbano_clasico', ...raw.ownedOutfits])] : ['urbano_clasico'];
        const presets = Array.isArray(raw.customPresets) ? raw.customPresets.slice(0, 8) : [];
        return { version: 2, ownedOutfits: owned, customPresets: presets };
      }
    } catch (e) { /* noop */ }
    return { version: 2, ownedOutfits: ['urbano_clasico'], customPresets: [] };
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  _findDryFlatSpot(baseX, baseZ) {
    const offsets = [[0, 0], [16, 8], [-16, 8], [16, -16], [-16, -16], [28, 0], [-28, 0], [0, 26], [0, -26]];
    let best = { x: baseX, z: baseZ, y: 0, score: -1e9 };
    for (const [ox, oz] of offsets) {
      const cx = baseX + ox;
      const cz = baseZ + oz;
      const y = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(cx, cz) : 0;
      const roadMask = this.terrain && this.terrain.roadMask ? this.terrain.roadMask(cx, cz) : 0;
      let score = 0;
      if (y < 0.9) score -= 600;
      if (roadMask > 0.05) score -= 220;
      if (this.terrain && this.terrain.heightAt) {
        const slope = Math.abs(this.terrain.heightAt(cx + 5, cz) - y) + Math.abs(this.terrain.heightAt(cx, cz + 5) - y);
        score -= slope * 22;
      }
      if (score > best.score) best = { x: cx, z: cz, y, score };
    }
    return best;
  }

  _placeAllShops(spawn) {
    const sx = Number(spawn.x) || 0;
    const sz = Number(spawn.z) || 0;

    for (const def of CLOTHING_SHOP_DEFS) {
      const targetX = def.anchor === 'spawn' ? sx + def.offset[0] : def.pos[0];
      const targetZ = def.anchor === 'spawn' ? sz + def.offset[1] : def.pos[1];
      const spot = this._findDryFlatSpot(targetX, targetZ);
      const shop = { ...def, x: spot.x, y: spot.y, z: spot.z };
      this.shops.push(shop);
      this._buildShopMesh(shop);
    }
  }

  _buildShopMesh(shop) {
    const g = new THREE.Group();
    g.name = 'clothing_shop_' + shop.id;
    g.position.set(shop.x, shop.y, shop.z);

    const W = 9.0, H = 4.6, D = 7.6;
    const wallMat = new THREE.MeshLambertMaterial({ color: shop.wallColor });
    const trimMat = new THREE.MeshLambertMaterial({ color: shop.awningA });
    const trimAltMat = new THREE.MeshLambertMaterial({ color: shop.awningB });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x263144 });
    const glassMat = new THREE.MeshLambertMaterial({ color: 0xaee8ff, transparent: true, opacity: 0.48 });

    const pad = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.35, D + 2.4), new THREE.MeshLambertMaterial({ color: 0x8f8a82 }));
    pad.position.set(0, 0.12, 0.5);
    pad.receiveShadow = true;
    g.add(pad);

    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat);
    body.position.set(0, H * 0.5 + 0.25, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.45, D + 0.6), roofMat);
    roof.position.set(0, H + 0.45, 0);
    g.add(roof);

    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(W / 6, 0.14, 1.85),
        i % 2 === 0 ? trimMat : trimAltMat
      );
      strip.position.set(-W * 0.5 + (i + 0.5) * (W / 6), 3.15, D * 0.5 + 0.85);
      strip.rotation.x = 0.24;
      g.add(strip);
    }

    const showcaseBg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 0.8), new THREE.MeshBasicMaterial({ color: 0xfff3d9 }));
    showcaseBg.position.set(-2.2, 1.55, D * 0.5 - 0.35);
    g.add(showcaseBg);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.2), glassMat);
    glass.position.set(-2.2, 1.55, D * 0.5 + 0.08);
    g.add(glass);

    const featured = shop.outfits[0];
    const manGroup = new THREE.Group();
    manGroup.position.set(-2.2, 0.48, D * 0.5 - 0.1);
    const manStand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 8), trimMat);
    manGroup.add(manStand);
    const manTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.72, 8), new THREE.MeshLambertMaterial({ color: featured.topColor }));
    manTorso.position.y = 0.92;
    manGroup.add(manTorso);
    const manBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, featured.bottomStyle.startsWith('skirt_') ? 0.34 : 0.20, 0.58, 8), new THREE.MeshLambertMaterial({ color: featured.bottomColor }));
    manBottom.position.y = 0.35;
    manGroup.add(manBottom);
    const manHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), new THREE.MeshLambertMaterial({ color: 0xebd7c0 }));
    manHead.position.y = 1.44;
    manGroup.add(manHead);
    g.add(manGroup);
    this._mannequins.push({ mesh: manGroup, x: shop.x, z: shop.z });

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.6, 0.24), trimMat);
    doorFrame.position.set(2.1, 1.55, D * 0.5 + 0.02);
    g.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.3), glassMat);
    doorGlass.position.set(2.1, 1.55, D * 0.5 + 0.16);
    g.add(doorGlass);

    const signTex = makeBoutiqueSignTexture(shop.name, shop.region, shop.color);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.5, 0.26),
      new THREE.MeshBasicMaterial({ map: signTex, color: signTex ? 0xffffff : shop.awningA })
    );
    sign.position.set(0, H + 1.35, D * 0.5 + 0.1);
    g.add(sign);

    this.group.add(g);

    this.colliders.push({
      min: new THREE.Vector3(shop.x - W * 0.5, shop.y - 1, shop.z - D * 0.5),
      max: new THREE.Vector3(shop.x + W * 0.5, shop.y + H + 1, shop.z + D * 0.5)
    });
  }

  getMapLandmarks() {
    return this.shops.map((s) => ({
      id: 'cloth_' + s.id,
      name: `👗 ${s.name}`,
      x: s.x,
      z: s.z,
      color: s.color,
      region: s.region,
      wonder: false,
      clothingShop: true
    }));
  }

  getNearestShop(px, pz, maxDist = 9.5) {
    let best = null;
    let bestD = maxDist;
    for (const s of this.shops) {
      const d = Math.hypot(px - s.x, pz - s.z);
      if (d < bestD) { best = s; bestD = d; }
    }
    return best;
  }

  buyOrEquipOutfit(outfit) {
    if (!outfit) return { ok: false };
    const owned = this.state.ownedOutfits.includes(outfit.id);
    if (!owned && outfit.price > 0) {
      if (!this.spendDraccoins(outfit.price)) {
        this.onToast('Draccoins insuficientes', `Necesitas ${outfit.price} D para comprar "${outfit.name}".`);
        return { ok: false };
      }
      this.state.ownedOutfits.push(outfit.id);
      this.save();
    }
    const cur = loadPlayerAppearance();
    const updated = savePlayerAppearance({
      ...cur,
      topStyle: outfit.topStyle,
      topColor: outfit.topColor,
      topPattern: outfit.topPattern || (outfit.topStyle === 'cuadros' ? 'cuadros' : 'liso'),
      bottomStyle: outfit.bottomStyle,
      bottomColor: outfit.bottomColor,
      bottomPattern: outfit.bottomPattern || 'liso',
      shoeColor: outfit.shoeColor,
      accentColor: outfit.accentColor,
      hasScarf: !!outfit.hasScarf,
      hasCape: !!outfit.hasCape
    });
    this.onApplyAppearance(updated);
    this.onToast('👗 ¡Atuendo cambiado!', `Ahora vistes "${outfit.name}" (estampado CSS ligero, 0 imágenes).`);
    return { ok: true, profile: updated };
  }

  saveCustomPreset(label = '') {
    const cur = loadPlayerAppearance();
    const name = label || `Mi Conjunto ${this.state.customPresets.length + 1}`;
    const entry = {
      id: 'custom_' + Date.now().toString(36),
      name,
      price: 0,
      topStyle: cur.topStyle,
      topColor: cur.topColor,
      topPattern: cur.topPattern || 'liso',
      bottomStyle: cur.bottomStyle,
      bottomColor: cur.bottomColor,
      bottomPattern: cur.bottomPattern || 'liso',
      shoeColor: cur.shoeColor,
      accentColor: cur.accentColor,
      hasScarf: !!cur.hasScarf,
      hasCape: !!cur.hasCape,
      desc: 'Combinación guardada en tu Armario CSS.'
    };
    this.state.customPresets = [entry, ...this.state.customPresets].slice(0, 8);
    this.save();
    return entry;
  }

  _ensureModal() {
    if (this._modal || typeof document === 'undefined') return this._modal;
    const modal = document.createElement('div');
    modal.id = 'hikland-clothshop-modal';
    modal.className = 'hk-cs-modal hidden';
    modal.innerHTML = `<div class="hk-cs-panel">
      <div class="hk-cs-head">
        <div>
          <small id="hk-cs-kicker">TIENDA DE ROPA · ARMARIO CSS</small>
          <h2 id="hk-cs-title">Boutique</h2>
        </div>
        <span class="hk-cs-coins" id="hk-cs-coins">0 D</span>
        <button type="button" class="hk-cs-close" id="hk-cs-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-cs-body" id="hk-cs-body"></div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });
    modal.querySelector('#hk-cs-close').addEventListener('click', () => this.closeModal());
    document.body.appendChild(modal);
    this._modal = modal;
    return modal;
  }

  openModal(shop, tab = 'collection') {
    const modal = this._ensureModal();
    if (!modal || !shop) return;
    this._activeShop = shop;
    this.opened = true;
    modal.classList.remove('hidden');
    this.renderModal(tab);
  }

  closeModal() {
    if (!this._modal) return;
    this._modal.classList.add('hidden');
    this.opened = false;
    this._activeShop = null;
    this.onClose();
  }

  renderModal(tab = 'collection') {
    if (!this._modal || !this._activeShop) return;
    const shop = this._activeShop;
    const coins = Math.round(Number(this.getDraccoins()) || 0);
    this._modal.querySelector('#hk-cs-kicker').textContent = `ARMARIO CSS SIN IMÁGENES · ${shop.region.toUpperCase()}`;
    this._modal.querySelector('#hk-cs-title').textContent = shop.name;
    this._modal.querySelector('#hk-cs-coins').textContent = `${coins} D`;

    const body = this._modal.querySelector('#hk-cs-body');
    const cur = loadPlayerAppearance();
    const curTopPat = cur.topPattern || 'liso';
    const curBotPat = cur.bottomPattern || 'liso';

    let html = `
      <div class="hk-cs-tabs">
        <button type="button" class="hk-cs-tab ${tab === 'collection' ? 'active' : ''}" data-cs-tab="collection">👗 Colección de ${esc(shop.region)} (${shop.outfits.length})</button>
        <button type="button" class="hk-cs-tab ${tab === 'wardrobe' ? 'active' : ''}" data-cs-tab="wardrobe">🎨 Armario CSS Completo (Colores y Estampados)</button>
        <button type="button" class="hk-cs-tab ${tab === 'saved' ? 'active' : ''}" data-cs-tab="saved">⭐ Mis Conjuntos (${this.state.customPresets.length})</button>
      </div>
      <p style="margin:0 0 12px;font-size:.77rem;color:#c2d6f2;">${esc(shop.tagline)} · 100% estilos y estampados CSS de bajo consumo gráfico.</p>
    `;

    if (tab === 'wardrobe') {
      html += `
        <div class="hk-cs-wardrobe-layout">
          <div class="hk-cs-preview-box">
            <small style="font:800 .58rem monospace;color:#5ee7ff;letter-spacing:.14em;">VISTA CSS EN VIVO</small>
            ${renderCssMannequinHtml(cur, false)}
            <div style="font-size:.7rem;color:#b8cce8;">
              <div>Superior: <b style="color:#fff;">${esc(cur.topStyle)}</b> · ${esc(curTopPat)}</div>
              <div>Inferior: <b style="color:#fff;">${esc(cur.bottomStyle)}</b> · ${esc(curBotPat)}</div>
            </div>
            <button type="button" class="hk-cs-btn ghost" style="width:100%;" data-cs-random>🎲 Combinación armoniosa</button>
            <button type="button" class="hk-cs-btn" style="width:100%;" data-cs-save-preset>⭐ Guardar en Mis Conjuntos</button>
          </div>
          <div>
            <div class="hk-cs-sec">
              <small>PRENDA SUPERIOR</small>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${TOP_STYLE_OPTIONS.map((t) => `<button type="button" class="hk-cs-tab ${cur.topStyle === t.id ? 'active' : ''}" data-cs-top="${t.id}">${esc(t.name)}</button>`).join('')}
              </div>
              <small style="margin-top:10px;">ESTAMPADO SUPERIOR (CSS)</small>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${CSS_PATTERN_OPTIONS.map((pat) => `<button type="button" class="hk-cs-pat ${curTopPat === pat.id ? 'active' : ''}" data-cs-toppat="${pat.id}"><span class="hk-cs-pat-box" style="${cssPatternStyle(pat.id, cur.topColor, cur.accentColor)}"></span>${esc(pat.name)}</button>`).join('')}
              </div>
              <small style="margin-top:10px;">COLOR SUPERIOR (PALETA AGRADABLE)</small>
              <div class="hk-cs-swatches">
                ${CLOTH_SWATCHES.map((hex) => `<button type="button" class="hk-cs-sw ${cur.topColor === hex ? 'active' : ''}" style="background:${hexToCss(hex)};" data-cs-topcol="${hex}"></button>`).join('')}
              </div>
            </div>

            <div class="hk-cs-sec">
              <small>PRENDA INFERIOR (PANTALÓN O FALDA FLUIDA)</small>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${BOTTOM_STYLE_OPTIONS.map((b) => `<button type="button" class="hk-cs-tab ${cur.bottomStyle === b.id ? 'active' : ''}" data-cs-bot="${b.id}">${esc(b.name)}</button>`).join('')}
              </div>
              <small style="margin-top:10px;">ESTAMPADO INFERIOR (CSS)</small>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${CSS_PATTERN_OPTIONS.slice(0, 7).map((pat) => `<button type="button" class="hk-cs-pat ${curBotPat === pat.id ? 'active' : ''}" data-cs-botpat="${pat.id}"><span class="hk-cs-pat-box" style="${cssPatternStyle(pat.id, cur.bottomColor, cur.accentColor)}"></span>${esc(pat.name)}</button>`).join('')}
              </div>
              <small style="margin-top:10px;">COLOR INFERIOR</small>
              <div class="hk-cs-swatches">
                ${CLOTH_SWATCHES.map((hex) => `<button type="button" class="hk-cs-sw ${cur.bottomColor === hex ? 'active' : ''}" style="background:${hexToCss(hex)};" data-cs-botcol="${hex}"></button>`).join('')}
              </div>
            </div>

            <div class="hk-cs-sec">
              <small>ACCESORIO FLUIDO, ACENTO Y CALZADO</small>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                <button type="button" class="hk-cs-tab ${!cur.hasScarf && !cur.hasCape ? 'active' : ''}" data-cs-acc="none">Sin accesorio</button>
                <button type="button" class="hk-cs-tab ${cur.hasScarf && !cur.hasCape ? 'active' : ''}" data-cs-acc="scarf">🧣 Bufanda fluida</button>
                <button type="button" class="hk-cs-tab ${cur.hasCape ? 'active' : ''}" data-cs-acc="cape">🦸 Capa fluida</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:14px;">
                <div>
                  <span style="font:700 .6rem monospace;color:#9eb5d8;">ACENTO / ESTAMPADO</span>
                  <div class="hk-cs-swatches">
                    ${ACCENT_SWATCHES.map((hex) => `<button type="button" class="hk-cs-sw ${cur.accentColor === hex ? 'active' : ''}" style="background:${hexToCss(hex)};" data-cs-acccol="${hex}"></button>`).join('')}
                  </div>
                </div>
                <div>
                  <span style="font:700 .6rem monospace;color:#9eb5d8;">CALZADO</span>
                  <div class="hk-cs-swatches">
                    ${SHOE_SWATCHES.map((hex) => `<button type="button" class="hk-cs-sw ${cur.shoeColor === hex ? 'active' : ''}" style="background:${hexToCss(hex)};" data-cs-shoecol="${hex}"></button>`).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (tab === 'saved') {
      if (!this.state.customPresets.length) {
        html += `<div class="hk-cs-sec" style="text-align:center;padding:24px;">
          <p style="margin:0 0 10px;color:#b8cce8;">Todavía no has guardado conjuntos propios. Crea tu combinación en <b>Armario CSS Completo</b> y pulsa <b>Guardar</b>.</p>
          <button type="button" class="hk-cs-btn" data-cs-tab="wardrobe">🎨 Abrir Armario CSS</button>
        </div>`;
      } else {
        html += `<div class="hk-cs-grid">
          ${this.state.customPresets.map((o, idx) => `<div class="hk-cs-card">
            <div class="hk-cs-card-top">
              ${renderCssMannequinHtml(o, true)}
              <div style="min-width:0;flex:1;">
                <span style="font:800 .6rem monospace;color:#7dffae;">GUARDADO · CSS</span>
                <h4>${esc(o.name)}</h4>
                <p>${esc(o.topStyle)} (${esc(o.topPattern || 'liso')}) · ${esc(o.bottomStyle)}</p>
              </div>
            </div>
            <div style="display:flex;gap:6px;margin-top:auto;">
              <button type="button" class="hk-cs-btn" style="flex:1;" data-cs-equip-custom="${idx}">👗 Vestir</button>
              <button type="button" class="hk-cs-btn ghost" data-cs-del-custom="${idx}">🗑</button>
            </div>
          </div>`).join('')}
        </div>`;
      }
    } else {
      html += `<div class="hk-cs-grid">
        ${shop.outfits.map((o, idx) => {
          const owned = this.state.ownedOutfits.includes(o.id) || o.price === 0;
          const canBuy = owned || coins >= o.price;
          return `<div class="hk-cs-card">
            <div class="hk-cs-card-top">
              ${renderCssMannequinHtml(o, true)}
              <div style="min-width:0;flex:1;">
                <span style="font:800 .62rem monospace;color:${owned ? '#7dffae' : '#ffd166'};">${owned ? 'EN ARMARIO' : `${o.price} D`}</span>
                <h4>${esc(o.name)}</h4>
                <p>${esc(o.desc)}</p>
              </div>
            </div>
            <button type="button" class="hk-cs-btn ${owned ? '' : 'gold'}" data-cs-equip="${idx}" ${!canBuy ? 'disabled' : ''}>
              ${owned ? '👗 Ponerse atuendo' : (canBuy ? `Comprar y vestir · ${o.price} D` : `Faltan ${o.price - coins} D`)}
            </button>
          </div>`;
        }).join('')}
      </div>`;
    }

    body.innerHTML = html;

    body.querySelectorAll('[data-cs-tab]').forEach((b) => {
      b.addEventListener('click', () => this.renderModal(b.dataset.csTab));
    });
    body.querySelectorAll('[data-cs-equip]').forEach((b) => {
      b.addEventListener('click', () => {
        const o = shop.outfits[Number(b.dataset.csEquip)];
        if (o && this.buyOrEquipOutfit(o).ok) this.renderModal('collection');
      });
    });
    body.querySelectorAll('[data-cs-equip-custom]').forEach((b) => {
      b.addEventListener('click', () => {
        const o = this.state.customPresets[Number(b.dataset.csEquipCustom)];
        if (o) this.buyOrEquipOutfit(o);
      });
    });
    body.querySelectorAll('[data-cs-del-custom]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.csDelCustom);
        if (idx >= 0 && idx < this.state.customPresets.length) {
          this.state.customPresets.splice(idx, 1);
          this.save();
          this.renderModal('saved');
        }
      });
    });

    const patchWardrobe = (patch) => {
      const next = savePlayerAppearance({ ...loadPlayerAppearance(), ...patch });
      this.onApplyAppearance(next);
      this.renderModal('wardrobe');
    };
    body.querySelectorAll('[data-cs-top]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ topStyle: b.dataset.csTop })));
    body.querySelectorAll('[data-cs-toppat]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ topPattern: b.dataset.csToppat })));
    body.querySelectorAll('[data-cs-topcol]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ topColor: Number(b.dataset.csTopcol) })));
    body.querySelectorAll('[data-cs-bot]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ bottomStyle: b.dataset.csBot })));
    body.querySelectorAll('[data-cs-botpat]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ bottomPattern: b.dataset.csBotpat })));
    body.querySelectorAll('[data-cs-botcol]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ bottomColor: Number(b.dataset.csBotcol) })));
    body.querySelectorAll('[data-cs-acccol]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ accentColor: Number(b.dataset.csAcccol) })));
    body.querySelectorAll('[data-cs-shoecol]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ shoeColor: Number(b.dataset.csShoecol) })));
    body.querySelectorAll('[data-cs-acc]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.csAcc;
      patchWardrobe({ hasScarf: v === 'scarf', hasCape: v === 'cape' });
    }));
    const randBtn = body.querySelector('[data-cs-random]');
    if (randBtn) {
      randBtn.addEventListener('click', () => {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        patchWardrobe({
          topStyle: pick(TOP_STYLE_OPTIONS).id,
          topColor: pick(CLOTH_SWATCHES),
          topPattern: pick(CSS_PATTERN_OPTIONS).id,
          bottomStyle: pick(BOTTOM_STYLE_OPTIONS).id,
          bottomColor: pick(CLOTH_SWATCHES),
          bottomPattern: Math.random() < 0.72 ? 'liso' : pick(['denim', 'rayas_v', 'cuadros', 'espiga']),
          accentColor: pick(ACCENT_SWATCHES),
          shoeColor: pick(SHOE_SWATCHES),
          hasScarf: Math.random() < 0.45,
          hasCape: Math.random() < 0.2
        });
      });
    }
    const savePresetBtn = body.querySelector('[data-cs-save-preset]');
    if (savePresetBtn) {
      savePresetBtn.addEventListener('click', () => {
        const entry = this.saveCustomPreset();
        this.onToast('⭐ Conjunto guardado', `"${entry.name}" añadido a tu Armario CSS.`);
        this.renderModal('saved');
      });
    }
  }

  update(dt, focus) {
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    const maxSq = 95 * 95;
    for (const m of this._mannequins) {
      if ((m.x - fx) * (m.x - fx) + (m.z - fz) * (m.z - fz) > maxSq) continue;
      m.mesh.rotation.y += dt * 0.9;
    }
  }

  dispose() {
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}
