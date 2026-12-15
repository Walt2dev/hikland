// clothingShops.js - 5 Tiendas Físicas de Ropa 3D repartidas por Hikland
// Permite entrar a cada boutique para comprar, probar y cambiar tu atuendo en vivo.

import * as THREE from 'three';
import {
  loadPlayerAppearance,
  savePlayerAppearance,
  TOP_STYLE_OPTIONS,
  BOTTOM_STYLE_OPTIONS,
  CLOTH_SWATCHES
} from './playerCustomizer.js?v=20261224customizer';

const STORAGE_PREFIX = 'hikland_clothing_shops_v1_';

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
    tagline: 'Moda urbana, chamarras de expedición y básicos modernos.',
    outfits: [
      { id: 'urbano_clasico', name: 'Explorador de la Unión', price: 0, topStyle: 'chamarra', topColor: 0x224b6e, bottomStyle: 'pants_recto', bottomColor: 0x252d3a, shoeColor: 0x2b1f18, accentColor: 0xd99b42, hasScarf: true, hasCape: false, desc: 'Chamarra técnica azul marino con bufanda mostaza.' },
      { id: 'urbano_grafito', name: 'Streetwear Grafito', price: 35, topStyle: 'playera', topColor: 0x2a2f3a, bottomStyle: 'pants_cargo', bottomColor: 0x3b424d, shoeColor: 0x1a1d24, accentColor: 0x5ee7ff, hasScarf: false, hasCape: false, desc: 'Playera oscura con pantalón cargo urbano.' },
      { id: 'urbano_cuadros', name: 'Leñador Ciudadano', price: 45, topStyle: 'cuadros', topColor: 0x8c3434, bottomStyle: 'pants_slim', bottomColor: 0x283447, shoeColor: 0x3a2618, accentColor: 0xe6c37a, hasScarf: false, hasCape: false, desc: 'Camisa de cuadros carmesí y pantalón slim índigo.' },
      { id: 'urbano_falda', name: 'Chic Avenida Central', price: 50, topStyle: 'blusa', topColor: 0xebe6dd, bottomStyle: 'skirt_mediana', bottomColor: 0x2f3b52, shoeColor: 0x23262e, accentColor: 0xe05d6e, hasScarf: true, hasCape: false, desc: 'Blusa marfil fluida con falda plisada azul noche.' }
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
    tagline: 'Guayaberas frescas, telas ligeras de playa y tonos del Pacífico.',
    outfits: [
      { id: 'costa_guayabera', name: 'Guayabera del Muelle', price: 25, topStyle: 'guayabera', topColor: 0xf2efe6, bottomStyle: 'pants_recto', bottomColor: 0x4b6278, shoeColor: 0x5a402c, accentColor: 0x3ec6e0, hasScarf: false, hasCape: false, desc: 'Clásica guayabera blanca fresca de Ensenarua.' },
      { id: 'costa_turquesa', name: 'Brisa de Playa Hermosa', price: 40, topStyle: 'blusa', topColor: 0x2d9c9c, bottomStyle: 'skirt_corta', bottomColor: 0xe8dec8, shoeColor: 0x6b4e34, accentColor: 0xffd166, hasScarf: false, hasCape: false, desc: 'Blusa turquesa fluida con falda arena clara.' },
      { id: 'costa_coral', name: 'Atardecer Costero', price: 55, topStyle: 'tunic', topColor: 0xd96b52, bottomStyle: 'skirt_larga', bottomColor: 0x2d4a66, shoeColor: 0x3a2a1e, accentColor: 0xffd966, hasScarf: true, hasCape: false, desc: 'Túnica coral y falda larga ondeante al viento marino.' },
      { id: 'costa_capitan', name: 'Capitán de Bahía', price: 65, topStyle: 'chamarra', topColor: 0x1d3f66, bottomStyle: 'pants_slim', bottomColor: 0xe8e4db, shoeColor: 0x2a2420, accentColor: 0xf4c44e, hasScarf: true, hasCape: false, desc: 'Chamarra náutica con detalles dorados y pantalón blanco.' }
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
    tagline: 'Abrigos térmicos, bufandas tejidas y moda de alta montaña.',
    outfits: [
      { id: 'norte_abrigo', name: 'Abrigo Alpino de Arua', price: 45, topStyle: 'chamarra', topColor: 0x7d2934, bottomStyle: 'pants_cargo', bottomColor: 0x2b3038, shoeColor: 0x241a14, accentColor: 0xf4e4c1, hasScarf: true, hasCape: false, desc: 'Chamarra vino térmico con bufanda gruesa de nieve.' },
      { id: 'norte_glaciar', name: 'Viajero del Glaciar', price: 60, topStyle: 'chamarra', topColor: 0x39688a, bottomStyle: 'pants_recto', bottomColor: 0x222c38, shoeColor: 0x1d2026, accentColor: 0x7ae8ff, hasScarf: true, hasCape: true, desc: 'Conjunto azul glaciar con capa protectora contra el viento.' },
      { id: 'norte_bosque', name: 'Tejido de Pino', price: 50, topStyle: 'cuadros', topColor: 0x2f5e44, bottomStyle: 'pants_slim', bottomColor: 0x3d342a, shoeColor: 0x332216, accentColor: 0xd99b42, hasScarf: true, hasCape: false, desc: 'Franela verde bosque con bufanda cálida.' },
      { id: 'norte_nieve', name: 'Dama de la Escarcha', price: 70, topStyle: 'blusa', topColor: 0xdde8f2, bottomStyle: 'skirt_larga', bottomColor: 0x455a78, shoeColor: 0x2b323e, accentColor: 0x8ce4ff, hasScarf: false, hasCape: true, desc: 'Atuendo invernal blanco y acero con capa fluida.' }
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
    tagline: 'Alta sastrería, capas ceremoniales y elegancia de gala.',
    outfits: [
      { id: 'real_gala', name: 'Gala del Principado', price: 65, topStyle: 'royal_coat', topColor: 0x4b1d66, bottomStyle: 'pants_slim', bottomColor: 0x1d1a26, shoeColor: 0x18151d, accentColor: 0xf4c44e, hasScarf: false, hasCape: true, desc: 'Casaca púrpura real con capa fluida y ribetes dorados.' },
      { id: 'real_carmesi', name: 'Nobleza Carmesí', price: 75, topStyle: 'royal_coat', topColor: 0x821d33, bottomStyle: 'skirt_larga', bottomColor: 0x2c1622, shoeColor: 0x221418, accentColor: 0xffd966, hasScarf: false, hasCape: true, desc: 'Vestimenta ceremonial carmesí con falda larga y capa.' },
      { id: 'real_esmeralda', name: 'Canciller Esmeralda', price: 80, topStyle: 'royal_coat', topColor: 0x1d5c4c, bottomStyle: 'pants_recto', bottomColor: 0x1c2826, shoeColor: 0x1d1a16, accentColor: 0xe6c360, hasScarf: false, hasCape: true, desc: 'Saco largo verde esmeralda con capa de canciller.' },
      { id: 'real_blanco', name: 'Sastre de Corte Marfil', price: 70, topStyle: 'guayabera', topColor: 0xf5f0e4, bottomStyle: 'pants_slim', bottomColor: 0x2d3340, shoeColor: 0x2c221a, accentColor: 0xd9a84c, hasScarf: true, hasCape: false, desc: 'Elegancia clásica marfil con acentos dorados.' }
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
    tagline: 'Túnicas ligeras, colores de terracota y ropa de aventura en dunas.',
    outfits: [
      { id: 'sol_nomada', name: 'Nómada de las Dunas', price: 35, topStyle: 'tunic', topColor: 0xd48535, bottomStyle: 'pants_cargo', bottomColor: 0x524030, shoeColor: 0x3b2819, accentColor: 0xf5d693, hasScarf: true, hasCape: false, desc: 'Túnica solar ligera con bufanda para el viento del desierto.' },
      { id: 'sol_terracota', name: 'Artesana Terracota', price: 45, topStyle: 'blusa', topColor: 0xb85238, bottomStyle: 'skirt_mediana', bottomColor: 0xd9b88c, shoeColor: 0x4d3322, accentColor: 0x3fa8a8, hasScarf: false, hasCape: false, desc: 'Blusa terracota con falda arena y detalles turquesa.' },
      { id: 'sol_oasis', name: 'Guía del Oasis', price: 55, topStyle: 'guayabera', topColor: 0xebe0c8, bottomStyle: 'pants_recto', bottomColor: 0x3d5c4c, shoeColor: 0x3a2a1d, accentColor: 0xd97834, hasScarf: true, hasCape: false, desc: 'Camisa fresca de lino arena con pantalón oliva.' },
      { id: 'sol_dorado', name: 'Viajero del Eclipse', price: 85, topStyle: 'chamarra', topColor: 0x2e2638, bottomStyle: 'pants_slim', bottomColor: 0x1f1c26, shoeColor: 0x1a1720, accentColor: 0xffb74d, hasScarf: false, hasCape: true, desc: 'Chamarra nocturna con capa dorada del desierto.' }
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
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#121928';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex || '#5ee7ff';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = accentHex || '#5ee7ff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 32), 256, 50);
  ctx.fillStyle = '#eef5ff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('TIENDA DE ROPA · ' + subtitle.toUpperCase(), 256, 94);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
      width: min(920px, 100%); max-height: 90vh; display: flex; flex-direction: column; overflow: hidden;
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
      background: rgba(255,255,255,.04); color: #d0e2ff; font: 800 .68rem monospace; cursor: pointer;
    }
    .hk-cs-tab.active { border-color: #5ee7ff; background: rgba(94,231,255,.16); color: #fff; }
    .hk-cs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 11px; }
    .hk-cs-card {
      display: flex; flex-direction: column; gap: 7px; padding: 13px; border-radius: 15px;
      border: 1px solid rgba(142,172,220,.26); background: rgba(255,255,255,.04);
    }
    .hk-cs-card h4 { margin: 0; font-size: .92rem; color: #fff; }
    .hk-cs-card p { margin: 0; font-size: .74rem; color: #b7cae6; line-height: 1.4; }
    .hk-cs-palette { display: flex; gap: 6px; align-items: center; }
    .hk-cs-dot { width: 16px; height: 16px; border-radius: 50%; border: 1px solid rgba(255,255,255,.4); display: inline-block; }
    .hk-cs-btn {
      margin-top: auto; padding: 9px 12px; border-radius: 10px;
      border: 1px solid rgba(125,255,174,.55); background: rgba(125,255,174,.16);
      color: #fff; font: 800 .7rem monospace; cursor: pointer;
    }
    .hk-cs-btn.gold { border-color: rgba(255,209,102,.65); background: rgba(255,209,102,.18); color: #ffe7a3; }
    .hk-cs-btn:disabled { opacity: .48; cursor: not-allowed; }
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
        return { version: 1, ownedOutfits: owned };
      }
    } catch (e) { /* noop */ }
    return { version: 1, ownedOutfits: ['urbano_clasico'] };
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
      const shop = {
        ...def,
        x: spot.x,
        y: spot.y,
        z: spot.z
      };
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
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x263144 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xaee8ff, roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.52 });

    // Base / plataforma de entrada
    const pad = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.35, D + 2.4), new THREE.MeshLambertMaterial({ color: 0x8f8a82 }));
    pad.position.set(0, 0.12, 0.5);
    pad.receiveShadow = true;
    g.add(pad);

    // Cuerpo principal de la boutique
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat);
    body.position.set(0, H * 0.5 + 0.25, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Cornisa + techo
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.45, D + 0.6), roofMat);
    roof.position.set(0, H + 0.45, 0);
    g.add(roof);

    // Toldo rayado elegante al frente (+Z)
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(W / 6, 0.14, 1.85),
        new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? shop.awningA : shop.awningB })
      );
      strip.position.set(-W * 0.5 + (i + 0.5) * (W / 6), 3.15, D * 0.5 + 0.85);
      strip.rotation.x = 0.24;
      g.add(strip);
    }

    // Vitrina iluminada frontal con maniquí giratorio
    const showcaseBg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 0.8), new THREE.MeshBasicMaterial({ color: 0xfff3d9 }));
    showcaseBg.position.set(-2.2, 1.55, D * 0.5 - 0.35);
    g.add(showcaseBg);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.2), glassMat);
    glass.position.set(-2.2, 1.55, D * 0.5 + 0.08);
    g.add(glass);

    // Maniquí estilizado con el atuendo estrella de la tienda
    const featured = shop.outfits[0];
    const manGroup = new THREE.Group();
    manGroup.position.set(-2.2, 0.48, D * 0.5 - 0.1);
    const manStand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 10), trimMat);
    manGroup.add(manStand);
    const manTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.72, 10), new THREE.MeshLambertMaterial({ color: featured.topColor }));
    manTorso.position.y = 0.92;
    manGroup.add(manTorso);
    const manBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, featured.bottomStyle.startsWith('skirt_') ? 0.34 : 0.20, 0.58, 10), new THREE.MeshLambertMaterial({ color: featured.bottomColor }));
    manBottom.position.y = 0.35;
    manGroup.add(manBottom);
    const manHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshLambertMaterial({ color: 0xebd7c0 }));
    manHead.position.y = 1.44;
    manGroup.add(manHead);
    g.add(manGroup);
    this._mannequins.push({ mesh: manGroup, x: shop.x, z: shop.z });

    // Puerta de entrada a la derecha
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.6, 0.24), trimMat);
    doorFrame.position.set(2.1, 1.55, D * 0.5 + 0.02);
    g.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.3), glassMat);
    doorGlass.position.set(2.1, 1.55, D * 0.5 + 0.16);
    g.add(doorGlass);

    // Letrero superior de la boutique
    const signTex = makeBoutiqueSignTexture(shop.name, shop.region, shop.color);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.5, 0.26),
      new THREE.MeshBasicMaterial({ map: signTex, color: signTex ? 0xffffff : shop.awningA })
    );
    sign.position.set(0, H + 1.35, D * 0.5 + 0.1);
    g.add(sign);

    this.group.add(g);

    // Colisionador sólido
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
      bottomStyle: outfit.bottomStyle,
      bottomColor: outfit.bottomColor,
      shoeColor: outfit.shoeColor,
      accentColor: outfit.accentColor,
      hasScarf: !!outfit.hasScarf,
      hasCape: !!outfit.hasCape
    });
    this.onApplyAppearance(updated);
    this.onToast('👗 ¡Atuendo cambiado!', `Ahora vistes "${outfit.name}" con tela fluida en tiempo real.`);
    return { ok: true, profile: updated };
  }

  _ensureModal() {
    if (this._modal || typeof document === 'undefined') return this._modal;
    const modal = document.createElement('div');
    modal.id = 'hikland-clothshop-modal';
    modal.className = 'hk-cs-modal hidden';
    modal.innerHTML = `<div class="hk-cs-panel">
      <div class="hk-cs-head">
        <div>
          <small id="hk-cs-kicker">TIENDA DE ROPA · HIKLAND</small>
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
    this._modal.querySelector('#hk-cs-kicker').textContent = `TIENDA DE ROPA · ${shop.region.toUpperCase()}`;
    this._modal.querySelector('#hk-cs-title').textContent = shop.name;
    this._modal.querySelector('#hk-cs-coins').textContent = `${coins} D`;

    const body = this._modal.querySelector('#hk-cs-body');
    const cur = loadPlayerAppearance();

    let html = `
      <div class="hk-cs-tabs">
        <button type="button" class="hk-cs-tab ${tab === 'collection' ? 'active' : ''}" data-cs-tab="collection">👗 Colección de ${esc(shop.region)}</button>
        <button type="button" class="hk-cs-tab ${tab === 'wardrobe' ? 'active' : ''}" data-cs-tab="wardrobe">🎨 Probador Libre (Mezclar Prendas)</button>
      </div>
      <p style="margin:0 0 12px;font-size:.78rem;color:#c2d6f2;">${esc(shop.tagline)}</p>
    `;

    if (tab === 'wardrobe') {
      html += `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <small style="font:800 .62rem monospace;color:#ffd166;">PRENDA SUPERIOR</small>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
              ${TOP_STYLE_OPTIONS.map((t) => `<button type="button" class="hk-cs-tab ${cur.topStyle === t.id ? 'active' : ''}" data-cs-top="${t.id}">${esc(t.name)}</button>`).join('')}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              ${CLOTH_SWATCHES.map((hex) => `<button type="button" style="width:24px;height:24px;border-radius:50%;border:2px solid ${cur.topColor === hex ? '#7dffae' : 'rgba(255,255,255,.3)'};background:${hexToCss(hex)};cursor:pointer;" data-cs-topcol="${hex}"></button>`).join('')}
            </div>
          </div>
          <div>
            <small style="font:800 .62rem monospace;color:#ffd166;">PRENDA INFERIOR (PANTALÓN O FALDA FLUIDA)</small>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
              ${BOTTOM_STYLE_OPTIONS.map((b) => `<button type="button" class="hk-cs-tab ${cur.bottomStyle === b.id ? 'active' : ''}" data-cs-bot="${b.id}">${esc(b.name)}</button>`).join('')}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              ${CLOTH_SWATCHES.map((hex) => `<button type="button" style="width:24px;height:24px;border-radius:50%;border:2px solid ${cur.bottomColor === hex ? '#7dffae' : 'rgba(255,255,255,.3)'};background:${hexToCss(hex)};cursor:pointer;" data-cs-botcol="${hex}"></button>`).join('')}
            </div>
          </div>
          <div>
            <small style="font:800 .62rem monospace;color:#ffd166;">ACCESORIO FLUIDO</small>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
              <button type="button" class="hk-cs-tab ${!cur.hasScarf && !cur.hasCape ? 'active' : ''}" data-cs-acc="none">Sin accesorio</button>
              <button type="button" class="hk-cs-tab ${cur.hasScarf && !cur.hasCape ? 'active' : ''}" data-cs-acc="scarf">🧣 Bufanda fluida</button>
              <button type="button" class="hk-cs-tab ${cur.hasCape ? 'active' : ''}" data-cs-acc="cape">🦸 Capa fluida</button>
            </div>
          </div>
        </div>
      `;
    } else {
      html += `<div class="hk-cs-grid">
        ${shop.outfits.map((o, idx) => {
          const owned = this.state.ownedOutfits.includes(o.id) || o.price === 0;
          const canBuy = owned || coins >= o.price;
          return `<div class="hk-cs-card">
            <div class="hk-cs-palette">
              <span class="hk-cs-dot" style="background:${hexToCss(o.topColor)}" title="Superior"></span>
              <span class="hk-cs-dot" style="background:${hexToCss(o.bottomColor)}" title="Inferior"></span>
              <span class="hk-cs-dot" style="background:${hexToCss(o.accentColor)}" title="Acento"></span>
              <span style="margin-left:auto;font:800 .64rem monospace;color:${owned ? '#7dffae' : '#ffd166'};">${owned ? 'EN ARMARIO' : `${o.price} D`}</span>
            </div>
            <h4>${esc(o.name)}</h4>
            <p>${esc(o.desc)}</p>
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

    const patchWardrobe = (patch) => {
      const next = savePlayerAppearance({ ...loadPlayerAppearance(), ...patch });
      this.onApplyAppearance(next);
      this.renderModal('wardrobe');
    };
    body.querySelectorAll('[data-cs-top]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ topStyle: b.dataset.csTop })));
    body.querySelectorAll('[data-cs-topcol]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ topColor: Number(b.dataset.csTopcol) })));
    body.querySelectorAll('[data-cs-bot]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ bottomStyle: b.dataset.csBot })));
    body.querySelectorAll('[data-cs-botcol]').forEach((b) => b.addEventListener('click', () => patchWardrobe({ bottomColor: Number(b.dataset.csBotcol) })));
    body.querySelectorAll('[data-cs-acc]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.csAcc;
      patchWardrobe({ hasScarf: v === 'scarf', hasCape: v === 'cape' });
    }));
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
