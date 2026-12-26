// stylizedCastBuilder.js - Constructor oficial 6.8 HEADS del elenco Hikland (cast_v2).
// Genera personajes estilizados con ojos centrados + brillo, cejas, sonrisa, 10 peinados,
// barbas/bigotes, lentes, 4 estilos de ropa (urbano/casual/formal/playero), manos mitón y AO.
import * as THREE from 'three';

export const HIKLAND_CAST = [
  { id: 'player_hero', name: 'Viajero (Protagonista)', castRole: 'protagonist', gender: 'male', outfitStyle: 'urban', facialHair: 'none', glasses: 'none', skin: 14855042, blush: 15505288, jacket: 3563645, inner: 16249578, pants: 4486051, hair: 3351580, shoes: 5061683, sole: 15525594, accent: 7054294, eye: 2838638, build: 1, shoulder: 1.06, headScale: 1.13, style: 'jacket', hairType: 'pomp', pose: 'relaxed', expression: 'smile' },
  { id: 'npc_guia', name: 'La Guía', castRole: 'ally', gender: 'female', outfitStyle: 'casual', facialHair: 'none', glasses: 'none', skin: 15448724, blush: 15505288, jacket: 2984582, inner: 16249578, pants: 4608870, hair: 3351580, shoes: 5061683, sole: 15525594, accent: 7262445, eye: 2903634, build: 0.96, shoulder: 1, headScale: 1.14, style: 'jacket', hairType: 'long', pose: 'open', expression: 'warm' },
  { id: 'npc_artesano', name: 'El Artesano', castRole: 'npc', gender: 'male', outfitStyle: 'urban', facialHair: 'beard', glasses: 'none', skin: 13932140, blush: 14250854, jacket: 14058806, inner: 3555666, pants: 4741230, hair: 2366487, shoes: 6045484, sole: 14669768, accent: 14919767, eye: 3877408, build: 1.06, shoulder: 1.1, headScale: 1.12, style: 'vest', hairType: 'short', pose: 'pocket', expression: 'grin' },
  { id: 'npc_explorador', name: 'El Explorador', castRole: 'ally', gender: 'male', outfitStyle: 'formal', facialHair: 'stubble', glasses: 'classic', skin: 13932140, blush: 13200222, jacket: 7031930, inner: 15265269, pants: 5720130, hair: 4862498, shoes: 4863273, sole: 15525594, accent: 10980346, eye: 4807539, build: 0.98, shoulder: 1.03, headScale: 1.13, style: 'jacket', hairType: 'swept', pose: 'stride', expression: 'smile' },
  { id: 'av1_vigia', name: 'Vigía del Amanecer', castRole: 'npc', gender: 'male', outfitStyle: 'beach', facialHair: 'stubble', glasses: 'shades', skin: 12946266, blush: 13200222, jacket: 12088900, inner: 16249578, pants: 14272422, hair: 2366487, shoes: 5061683, sole: 15525594, accent: 16096779, eye: 3877408, build: 1.02, shoulder: 1.06, headScale: 1.12, style: 'vest', hairType: 'spiky', pose: 'look', expression: 'warm' },
  { id: 'av2_tejedora', name: 'Tejedora del Espinazo', castRole: 'npc', gender: 'female', outfitStyle: 'casual', facialHair: 'none', glasses: 'classic', skin: 12813402, blush: 13200222, jacket: 8219471, inner: 16116956, pants: 5720130, hair: 3951452, shoes: 4863273, sole: 14669768, accent: 14919767, eye: 3877408, build: 0.97, shoulder: 1, headScale: 1.13, style: 'jacket', hairType: 'bun', pose: 'open', expression: 'warm' },
  { id: 'av3_ninera', name: 'Niñera Seis Risas', castRole: 'ally', gender: 'female', outfitStyle: 'beach', facialHair: 'none', glasses: 'none', skin: 15777431, blush: 15505288, jacket: 10046566, inner: 15916256, pants: 14272422, hair: 4862498, shoes: 7031347, sole: 16052454, accent: 12739954, eye: 2581150, build: 0.94, shoulder: 0.98, headScale: 1.15, style: 'jacket', hairType: 'ponytail', pose: 'hip', expression: 'grin' },
  { id: 'av4_guardian_valle', name: 'Guardián del Valle', castRole: 'npc', gender: 'male', outfitStyle: 'urban', facialHair: 'goatee', glasses: 'none', skin: 13932140, blush: 14250854, jacket: 3563645, inner: 15265269, pants: 4082526, hair: 2303536, shoes: 3816775, sole: 14935788, accent: 7054294, eye: 2838638, build: 1.05, shoulder: 1.08, headScale: 1.12, style: 'jacket', hairType: 'buzz', pose: 'relaxed', expression: 'serious' },
  { id: 'av5_laudero', name: 'Laudero del Lucero', castRole: 'npc', gender: 'male', outfitStyle: 'formal', facialHair: 'mustache', glasses: 'none', skin: 13602918, blush: 13398622, jacket: 10383162, inner: 15918281, pants: 6056273, hair: 3351580, shoes: 6045484, sole: 15525594, accent: 14919767, eye: 6044968, build: 1, shoulder: 1.04, headScale: 1.13, style: 'jacket', hairType: 'swept', pose: 'pocket', expression: 'smile' },
  { id: 'av6_pastor', name: 'Pastor Tres Piedras', castRole: 'npc', gender: 'male', outfitStyle: 'casual', facialHair: 'beard', glasses: 'none', skin: 12090965, blush: 13200222, jacket: 5665613, inner: 16116956, pants: 6707790, hair: 2366487, shoes: 4863273, sole: 14669768, accent: 9089149, eye: 3023128, build: 1.04, shoulder: 1.07, headScale: 1.12, style: 'vest', hairType: 'short', pose: 'stride', expression: 'warm' },
  { id: 'av7_astronoma', name: 'Astrónoma Cara Rota', castRole: 'ally', gender: 'female', outfitStyle: 'formal', facialHair: 'none', glasses: 'classic', skin: 14855042, blush: 14910580, jacket: 4157026, inner: 14413544, pants: 3886435, hair: 2303536, shoes: 3029838, sole: 14935788, accent: 7262445, eye: 2903634, build: 0.95, shoulder: 0.99, headScale: 1.14, style: 'jacket', hairType: 'bob', pose: 'look', expression: 'smile' },
  { id: 'av8_mensajera', name: 'Mensajera Sol Devorado', castRole: 'ally', gender: 'female', outfitStyle: 'urban', facialHair: 'none', glasses: 'shades', skin: 14393462, blush: 13925739, jacket: 7031930, inner: 15916256, pants: 4608870, hair: 5842470, shoes: 3816775, sole: 15525594, accent: 10980346, eye: 4017766, build: 0.96, shoulder: 1.01, headScale: 1.13, style: 'jacket', hairType: 'wavy', pose: 'hip', expression: 'warm' },
  { id: 'av9_remera', name: 'Remera de la Serpiente', castRole: 'npc', gender: 'female', outfitStyle: 'beach', facialHair: 'none', glasses: 'none', skin: 12813402, blush: 13200222, jacket: 2974842, inner: 16249578, pants: 14272422, hair: 2366487, shoes: 6045484, sole: 16052454, accent: 5940157, eye: 2838638, build: 0.98, shoulder: 1.02, headScale: 1.13, style: 'vest', hairType: 'long', pose: 'open', expression: 'smile' },
  { id: 'av10_guardian_torre', name: 'Guardián de la Torre', castRole: 'antagonist', gender: 'male', outfitStyle: 'formal', facialHair: 'goatee', glasses: 'shades', skin: 14066814, blush: 14250854, jacket: 9189958, inner: 15265269, pants: 4082526, hair: 2303536, shoes: 3816775, sole: 14935788, accent: 12739954, eye: 4017766, build: 1.03, shoulder: 1.08, headScale: 1.12, style: 'jacket', hairType: 'pomp', pose: 'look', expression: 'serious' },
  { id: 'av11_jardinera', name: 'Jardinera del Buitre', castRole: 'npc', gender: 'female', outfitStyle: 'casual', facialHair: 'none', glasses: 'none', skin: 15448724, blush: 15505288, jacket: 6060606, inner: 16116956, pants: 6056273, hair: 7227179, shoes: 4863273, sole: 15525594, accent: 9089149, eye: 2903634, build: 0.95, shoulder: 0.99, headScale: 1.14, style: 'vest', hairType: 'ponytail', pose: 'relaxed', expression: 'warm' },
  { id: 'av12_guardian_anillo', name: 'Guardián del Anillo', castRole: 'ally', gender: 'male', outfitStyle: 'formal', facialHair: 'none', glasses: 'none', skin: 15976613, blush: 14977912, jacket: 3380149, inner: 16777215, pants: 4486051, hair: 3951452, shoes: 3029838, sole: 16052454, accent: 7262445, eye: 2581150, build: 1.02, shoulder: 1.06, headScale: 1.14, style: 'jacket', hairType: 'swept', pose: 'open', expression: 'smile' },
  { id: 'npc_sepulturero', name: 'El Sepulturero', castRole: 'npc', gender: 'male', outfitStyle: 'urban', facialHair: 'beard', glasses: 'none', skin: 11038537, blush: 13200222, jacket: 4537144, inner: 3555666, pants: 5720130, hair: 2366487, shoes: 3816775, sole: 14669768, accent: 16096779, eye: 3877408, build: 1.07, shoulder: 1.08, headScale: 1.12, style: 'jacket', hairType: 'buzz', pose: 'pocket', expression: 'serious' },
  { id: 'npc_ajedrez', name: 'Rival de Ensenarua', castRole: 'npc', gender: 'female', outfitStyle: 'formal', facialHair: 'none', glasses: 'none', skin: 14855042, blush: 14910580, jacket: 12884538, inner: 16249578, pants: 4486051, hair: 3351580, shoes: 6045484, sole: 15525594, accent: 7054294, eye: 2838638, build: 0.96, shoulder: 1, headScale: 1.14, style: 'jacket', hairType: 'bob', pose: 'hip', expression: 'smile' },
  { id: 'npc_arena', name: 'Campeón Arena', castRole: 'antagonist', gender: 'male', outfitStyle: 'urban', facialHair: 'stubble', glasses: 'shades', skin: 13602918, blush: 14250854, jacket: 12079677, inner: 15265269, pants: 3886435, hair: 2303536, shoes: 7221810, sole: 14935788, accent: 16096779, eye: 4807539, build: 1.08, shoulder: 1.12, headScale: 1.12, style: 'vest', hairType: 'spiky', pose: 'stride', expression: 'grin' }
];

const CAST_BY_ID = new Map(HIKLAND_CAST.map((c) => [c.id, c]));

export function findCastForNpc(opts = {}) {
  const direct = opts.castId || opts.storyId || opts.loreId || opts.id;
  if (direct && CAST_BY_ID.has(direct)) return CAST_BY_ID.get(direct);
  const hay = [opts.seed, opts.name, opts.storyId, opts.loreId].filter(Boolean).join(' ').toLowerCase();
  if (!hay) return null;
  for (const c of HIKLAND_CAST) {
    if (c.id === 'player_hero' && !hay.includes('player_hero')) continue;
    if (hay.includes(c.id.toLowerCase())) return c;
  }
  const byName = [
    ['la guía', 'npc_guia'], ['la guia', 'npc_guia'], ['el artesano', 'npc_artesano'],
    ['el explorador', 'npc_explorador'], ['vigía', 'av1_vigia'], ['vigia', 'av1_vigia'],
    ['tejedora', 'av2_tejedora'], ['niñera', 'av3_ninera'], ['ninera', 'av3_ninera'],
    ['guardián del valle', 'av4_guardian_valle'], ['laudero', 'av5_laudero'],
    ['pastor', 'av6_pastor'], ['astrónoma', 'av7_astronoma'], ['astronoma', 'av7_astronoma'],
    ['mensajera', 'av8_mensajera'], ['remera', 'av9_remera'],
    ['guardián de la torre', 'av10_guardian_torre'], ['jardinera', 'av11_jardinera'],
    ['guardián del anillo', 'av12_guardian_anillo'], ['sepulturero', 'npc_sepulturero'],
    ['ajedrez', 'npc_ajedrez'], ['campeón arena', 'npc_arena']
  ];
  for (const [kw, id] of byName) {
    if (hay.includes(kw)) return CAST_BY_ID.get(id);
  }
  return null;
}

function applyVertexColors(geo, baseHex, shadeFn) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(baseHex), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const f = shadeFn ? shadeFn(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1.0;
    tmp.copy(base).multiplyScalar(f);
    if (f < 0.9) { tmp.r *= 0.96; tmp.b *= 1.04; }
    col[i * 3] = Math.min(1, tmp.r); col[i * 3 + 1] = Math.min(1, tmp.g); col[i * 3 + 2] = Math.min(1, tmp.b);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: opts.vertexColors ? 0xffffff : color,
    vertexColors: !!opts.vertexColors,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.02,
    flatShading: true
  });
}
function tubeAO(rings, segs, baseHex, shadeFn, capTop = true, capBottom = true) {
  const verts = [], idx = [];
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i], ox = r.ox || 0, oz = r.oz || 0;
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      verts.push(Math.cos(a) * r.rx + ox, r.y, Math.sin(a) * r.rz + oz);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < segs; j++) {
    const jn = (j + 1) % segs, a = i * segs + j, b = i * segs + jn, c = (i + 1) * segs + j, d = (i + 1) * segs + jn;
    idx.push(a, c, b, b, c, d);
  }
  if (capBottom) { const r0 = rings[0], ct = verts.length / 3; verts.push(r0.ox || 0, r0.y, r0.oz || 0); for (let j = 0; j < segs; j++) idx.push(ct, j, (j + 1) % segs); }
  if (capTop) { const rt = rings[rings.length - 1], bs = (rings.length - 1) * segs, ct = verts.length / 3; verts.push(rt.ox || 0, rt.y, rt.oz || 0); for (let j = 0; j < segs; j++) idx.push(ct, bs + (j + 1) % segs, bs + j); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  if (baseHex !== null) applyVertexColors(geo, baseHex, shadeFn);
  return geo;
}
function beveledBox(w, h, d, r = 0.014, bevel = 0.010, baseHex = null, shadeFn = null) {
  const hw = w * 0.5, hh = h * 0.5, rr = Math.min(r, hw * 0.45, hh * 0.45), s = new THREE.Shape();
  s.moveTo(-hw + rr, -hh); s.lineTo(hw - rr, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr); s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr); s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.004, d - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 2 });
  geo.center(); geo.computeVertexNormals();
  if (baseHex !== null) applyVertexColors(geo, baseHex, shadeFn);
  return geo;
}
function makeJacketShell(rings, openStartDeg, openEndDeg, segs, baseHex, shadeFn) {
  const start = (openEndDeg * Math.PI) / 180, sweep = Math.PI * 2 - ((openEndDeg - openStartDeg) * Math.PI) / 180;
  const thick = 0.019, cols = segs + 1, verts = [], idx = [], totalOuter = rings.length * cols;
  for (let layer = 0; layer < 2; layer++) {
    const tOff = layer === 0 ? thick : 0;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      for (let j = 0; j < cols; j++) {
        const a = start + (j / segs) * sweep;
        verts.push(Math.cos(a) * (r.rx + tOff) + (r.ox || 0), r.y, Math.sin(a) * (r.rz + tOff) + (r.oz || 0));
      }
    }
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * cols + j, b = a + 1, c = (i + 1) * cols + j, d = c + 1;
    idx.push(a, c, b, b, c, d, totalOuter + a, totalOuter + b, totalOuter + c, totalOuter + b, totalOuter + d, totalOuter + c);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const o0 = i * cols, o1 = (i + 1) * cols, ro0 = o0 + segs, ro1 = o1 + segs;
    idx.push(o0, totalOuter + o0, o1, o1, totalOuter + o0, totalOuter + o1, ro0, ro1, totalOuter + ro0, ro1, totalOuter + ro1, totalOuter + ro0);
  }
  for (let j = 0; j < segs; j++) {
    const top = (rings.length - 1) * cols;
    idx.push(j, j + 1, totalOuter + j, j + 1, totalOuter + j + 1, totalOuter + j, top + j, totalOuter + top + j, top + j + 1, top + j + 1, totalOuter + top + j, totalOuter + top + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  applyVertexColors(geo, baseHex, shadeFn);
  return geo;
}

export const BODY_PRESETS = {
  flaco:     { label: 'Flaco',     build: 0.78, shoulder: 0.88, belly: 0.78, armScale: 0.80 },
  delgado:   { label: 'Delgado',   build: 0.87, shoulder: 0.94, belly: 0.88, armScale: 0.88 },
  esbelto:   { label: 'Esbelto',   build: 0.95, shoulder: 1.05, belly: 0.90, armScale: 0.98 },
  normal:    { label: 'Clásico',   build: 1.00, shoulder: 1.06, belly: 1.00, armScale: 1.00 },
  gordito:   { label: 'Gordito',   build: 1.18, shoulder: 1.12, belly: 1.32, armScale: 1.14 },
  obeso:     { label: 'Obeso',     build: 1.34, shoulder: 1.18, belly: 1.58, armScale: 1.26 },
  muy_gordo: { label: 'Muy Gordo', build: 1.50, shoulder: 1.24, belly: 1.88, armScale: 1.38 }
};

export function createStylizedCastHumanoid(cfg, opts = {}) {
  const merged = { ...cfg, ...opts };
  const isF = (merged.gender === 'female');
  const g = new THREE.Group();
  g.name = 'hikland_cast_' + (merged.id || 'hero');

  const bodyPreset = BODY_PRESETS[merged.bodyType] || null;
  const b = (bodyPreset ? bodyPreset.build : (merged.build || 1)) * (isF ? 0.93 : 1.0);
  const sh = (isF ? 0.184 : 0.218) * (bodyPreset ? bodyPreset.shoulder : (merged.shoulder || 1));
  const belly = bodyPreset ? bodyPreset.belly : 1.0;
  const armB = bodyPreset ? bodyPreset.armScale : b;

  const jacketHex = merged.topColor !== undefined ? merged.topColor : (merged.color !== undefined ? new THREE.Color(merged.color).getHex() : merged.jacket);
  const innerHex = merged.inner !== undefined ? merged.inner : 0xf7f4ec;
  const pantsHex = merged.pants !== undefined ? merged.pants : 0x4474a3;
  const shoesHex = merged.shoes !== undefined ? merged.shoes : 0x4d3b33;
  const soleHex = merged.sole !== undefined ? merged.sole : 0xece6da;
  const accentHex = merged.accentColor !== undefined ? merged.accentColor : (merged.accent !== undefined ? merged.accent : 0x6ba2d6);
  const hasScarf = opts.hasScarf !== undefined ? !!opts.hasScarf : (merged.hasScarf !== undefined ? !!merged.hasScarf : (merged.id === 'player_hero' || !!opts.isPlayer));

  const topStyle = merged.topStyle || null;
  const bottomStyle = merged.bottomStyle || null;
  const shoeStyle = merged.shoeStyle || 'tenis';

  const outfit = merged.outfitStyle || 'urban';
  const isShorts = bottomStyle ? (bottomStyle === 'shorts') : (outfit === 'beach');
  const isCargo = bottomStyle === 'pantalon_cargo';
  const isSlim = bottomStyle === 'pantalon_slim';
  const pantWidth = isSlim ? 0.86 : (isCargo ? 1.10 : 1.0);

  const skinMat = makeMat(merged.skin, { vertexColors: true, roughness: 0.66 });
  const innerMat = makeMat(innerHex, { vertexColors: true, roughness: 0.84 });
  const jackMat = makeMat(jacketHex, {
    vertexColors: true,
    roughness: topStyle === 'chamarra_cuero' ? 0.36 : (topStyle === 'saco' ? 0.58 : 0.68),
    metalness: topStyle === 'chamarra_cuero' ? 0.18 : 0.03
  });
  const pantsMat = makeMat(pantsHex, { vertexColors: true, roughness: 0.82 });
  const hairMat = makeMat(merged.hair, { vertexColors: true, roughness: 0.72 });

  const isBeach = topStyle ? (topStyle === 'camisa_playera') : (outfit === 'beach');
  const isFormal = topStyle ? (topStyle === 'saco' || topStyle === 'cuello_solapa') : (outfit === 'formal');
  const isCasual = topStyle ? (topStyle === 'playera' || topStyle === 'cuello_v' || topStyle === 'deportiva') : (outfit === 'casual');

  // Geometría articulada de pierna adaptada a complexión + pantalón recto/slim/cargo/shorts
  const thighGeo = tubeAO([
    { y: -0.39, rx: 0.072 * b * pantWidth, rz: 0.074 * b * pantWidth, oz: 0.004 },
    { y: -0.18, rx: 0.094 * b * pantWidth, rz: 0.096 * b * pantWidth, oz: 0.004 },
    { y: 0.02,  rx: 0.102 * b * pantWidth, rz: 0.102 * b * pantWidth }
  ], 10, pantsHex, (x, y) => 0.88 + (y + 0.39) * 0.24);
  const shinPantsGeo = tubeAO([
    { y: -0.40, rx: 0.056 * b * pantWidth, rz: 0.060 * b * pantWidth },
    { y: -0.22, rx: 0.072 * b * pantWidth, rz: 0.076 * b * pantWidth, oz: -0.006 },
    { y: 0.00,  rx: 0.070 * b * pantWidth, rz: 0.072 * b * pantWidth, oz: 0.006 }
  ], 10, pantsHex, (x, y) => 0.86 + (y + 0.40) * 0.24);
  const shinSkinGeo = tubeAO([
    { y: -0.40, rx: 0.052 * b, rz: 0.056 * b },
    { y: -0.22, rx: 0.068 * b, rz: 0.072 * b, oz: -0.006 },
    { y: 0.00,  rx: 0.068 * b, rz: 0.070 * b, oz: 0.006 }
  ], 10, merged.skin, (x, y) => 0.90 + (y + 0.40) * 0.22);
  const kneeCapGeo = new THREE.SphereGeometry(0.068 * b, 7, 5);

  const isSandals = shoeStyle === 'sandalias';
  const isBoots = shoeStyle === 'botas';
  const isDressShoes = shoeStyle === 'zapatos';
  const shoeSoleGeo = beveledBox(0.114, isBoots ? 0.040 : 0.028, 0.244, 0.028, 0.006);
  const shoeUpperGeo = beveledBox(
    0.106,
    isBoots ? 0.135 : (isSandals ? 0.026 : 0.064),
    isDressShoes ? 0.238 : 0.222,
    0.026,
    0.011,
    isSandals ? merged.skin : shoesHex,
    (x, y) => 0.84 + (y + 0.03) * 3
  );
  const shoeSoleMat = makeMat(isDressShoes ? 0x1a1512 : soleHex, { roughness: isDressShoes ? 0.35 : 0.88 });
  const shoeUpperMat = makeMat(isSandals ? merged.skin : shoesHex, {
    vertexColors: true,
    roughness: isDressShoes ? 0.28 : (isBoots ? 0.72 : 0.62),
    metalness: isDressShoes ? 0.15 : 0.02
  });
  const strapMat = makeMat(shoesHex, { roughness: 0.7 });

  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.88, 0);
  g.add(pelvisPivot);

  const pelvisMesh = new THREE.Mesh(tubeAO([
    { y: -0.07, rx: (isF ? 0.194 : 0.172) * b * Math.max(1, belly * 0.85), rz: (isF ? 0.128 : 0.120) * b * Math.max(1, belly * 0.92) },
    { y: 0.06,  rx: (isF ? 0.160 : 0.160) * b * Math.max(1, belly * 0.88), rz: 0.112 * b * Math.max(1, belly * 0.96) }
  ], 10, pantsHex, (x, y) => y < -0.02 ? 0.84 : 0.96), pantsMat);
  pelvisPivot.add(pelvisMesh);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.162 * b * Math.max(1, belly * 0.88), 0.166 * b * Math.max(1, belly * 0.88), 0.042, 12), makeMat(0x2d2420, { roughness: 0.56 }));
  belt.scale.set(1, 1, 0.72 * Math.max(1, belly * 0.92)); belt.position.set(0, 0.06, 0); pelvisPivot.add(belt);

  const legs = [];
  for (const s of [-1, 1]) {
    const thigh = new THREE.Group();
    thigh.position.set(s * (isF ? 0.098 : 0.106) * Math.max(0.92, b * 0.88), -0.02, 0);
    thigh.add(new THREE.Mesh(thighGeo, pantsMat));
    if (isCargo) {
      const pocket = new THREE.Mesh(beveledBox(0.036, 0.11, 0.095, 0.008, 0.004, pantsHex, () => 0.90), pantsMat);
      pocket.position.set(s * 0.096 * b * pantWidth, -0.19, 0.01);
      thigh.add(pocket);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.39, 0);
    knee.add(new THREE.Mesh(kneeCapGeo, isShorts ? skinMat : pantsMat));
    knee.add(new THREE.Mesh(isShorts ? shinSkinGeo : shinPantsGeo, isShorts ? skinMat : pantsMat));

    const foot = new THREE.Group();
    foot.position.set(0, -0.40, 0);
    const sole = new THREE.Mesh(shoeSoleGeo, shoeSoleMat);
    sole.position.set(0, -0.055, 0.034);
    const upper = new THREE.Mesh(shoeUpperGeo, shoeUpperMat);
    upper.position.set(0, isBoots ? 0.018 : -0.018, isBoots ? 0.014 : 0.030);
    foot.add(sole, upper);
    if (isSandals) {
      const strap = new THREE.Mesh(beveledBox(0.112, 0.022, 0.065, 0.006, 0.003), strapMat);
      strap.position.set(0, -0.014, 0.052);
      foot.add(strap);
    }

    knee.add(foot);
    thigh.add(knee);
    pelvisPivot.add(thigh);
    legs.push({ thigh, knee, foot });
  }

  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.07, 0);
  // Solo chestGroup se expande al respirar (brazos, cuello y cabeza NO se deforman!)
  const chestGroup = new THREE.Group();
  upperBody.add(chestGroup);
  const pufferBoost = topStyle === 'chamarra_frio' ? 1.14 : 1.0;
  const innerRings = isF ? [
    { y: 0,    rx: 0.130 * b * Math.max(1, belly * 0.90) * pufferBoost, rz: 0.094 * belly * pufferBoost, oz: (belly - 1) * 0.035 - 0.004 },
    { y: 0.13, rx: 0.152 * b * Math.max(1, belly * 0.96) * pufferBoost, rz: 0.118 * belly * pufferBoost, oz: (belly - 1) * 0.052 + 0.008 },
    { y: 0.25, rx: 0.180 * b * pufferBoost, rz: 0.152 * (0.65 + belly * 0.35) * pufferBoost, oz: (belly - 1) * 0.025 + 0.024 },
    { y: 0.38, rx: sh * 0.92 * pufferBoost, rz: 0.118 * (0.75 + belly * 0.25) * pufferBoost, oz: 0.004 },
    { y: 0.44, rx: 0.114 * b, rz: 0.090 * b, oz: -0.004 }
  ] : [
    { y: 0,    rx: 0.154 * b * Math.max(1, belly * 0.92) * pufferBoost, rz: 0.106 * belly * pufferBoost, oz: (belly - 1) * 0.042 - 0.004 },
    { y: 0.14, rx: 0.174 * b * Math.max(1, belly * 0.98) * pufferBoost, rz: 0.122 * belly * pufferBoost, oz: (belly - 1) * 0.058 + 0.006 },
    { y: 0.27, rx: 0.200 * b * pufferBoost, rz: 0.136 * (0.68 + belly * 0.32) * pufferBoost, oz: (belly - 1) * 0.028 + 0.014 },
    { y: 0.39, rx: sh * 0.94 * pufferBoost, rz: 0.122 * (0.78 + belly * 0.22) * pufferBoost, oz: 0.006 },
    { y: 0.45, rx: 0.126 * b, rz: 0.096 * b, oz: -0.002 }
  ];

  if (isCasual) {
    chestGroup.add(new THREE.Mesh(tubeAO(innerRings, 12, jacketHex, (x, y) => 0.90 + y * 0.24 - (y < 0.05 ? 0.10 : 0)), jackMat));
    if (topStyle === 'cuello_v') {
      // Cuello en V contrastante
      for (const s of [-1, 1]) {
        const vBar = new THREE.Mesh(beveledBox(0.028, 0.115, 0.022, 0.006, 0.003), innerMat);
        vBar.position.set(s * 0.040, 0.395, 0.126 * (0.7 + belly * 0.3));
        vBar.rotation.z = s * 0.36;
        chestGroup.add(vBar);
      }
    } else {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.036, 12), innerMat);
      rib.position.set(0, 0.44, 0.002);
      chestGroup.add(rib);
    }
    if (topStyle === 'deportiva') {
      // Franja deportiva atlética en pecho
      const stripe = new THREE.Mesh(beveledBox(0.32 * b * pufferBoost, 0.056, 0.26 * (0.7 + belly * 0.3), 0.012, 0.005), innerMat);
      stripe.position.set(0, 0.29, (belly - 1) * 0.03);
      chestGroup.add(stripe);
    }
  } else {
    chestGroup.add(new THREE.Mesh(tubeAO(innerRings, 12, innerHex, (x, y) => 0.94 + y * 0.16), innerMat));
    const openHalf = topStyle === 'chamarra_frio' ? 8 : (topStyle === 'chamarra_cuero' ? 14 : (isFormal ? 16 : 28));
    chestGroup.add(new THREE.Mesh(makeJacketShell(innerRings, 90 - openHalf, 90 + openHalf, 12, jacketHex, (x, y) => 0.88 + y * 0.25), jackMat));
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(beveledBox(isFormal ? 0.062 : 0.052, isFormal ? 0.175 : 0.135, 0.032, 0.012, 0.007, jacketHex, () => 1.02), jackMat);
      lapel.position.set(s * (isFormal ? 0.064 : 0.088), isFormal ? 0.355 : 0.375, 0.120 * belly * pufferBoost);
      lapel.rotation.z = s * (isFormal ? 0.20 : 0.26); lapel.rotation.y = s * 0.32;
      chestGroup.add(lapel);
    }
    const backCollar = new THREE.Mesh(beveledBox(0.19, topStyle === 'chamarra_frio' ? 0.105 : 0.062, 0.052, 0.018, 0.009, jacketHex, () => 0.94), jackMat);
    backCollar.position.set(0, topStyle === 'chamarra_frio' ? 0.45 : 0.435, -0.095);
    chestGroup.add(backCollar);

    if (topStyle === 'chamarra_frio') {
      // Costuras horizontales acolchadas de chamarra de frío + cuello suave
      for (const py of [0.10, 0.21, 0.32]) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.185 * b, 0.014, 6, 14), jackMat);
        rib.rotation.x = Math.PI * 0.5;
        rib.scale.set(1, 0.72 * belly, 1);
        rib.position.set(0, py, (belly - 1) * 0.03);
        chestGroup.add(rib);
      }
    } else if (topStyle === 'chamarra_cuero') {
      // Cierre metálico diagonal biker
      const zipMat = makeMat(0xcfd8e3, { roughness: 0.25, metalness: 0.8 });
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.32, 0.022), zipMat);
      zip.position.set(0.048, 0.23, 0.125 * belly);
      zip.rotation.z = -0.08;
      chestGroup.add(zip);
    } else if (isFormal && topStyle !== 'cuello_solapa') {
      const tieMat = makeMat(accentHex, { roughness: 0.45 });
      if (isF) {
        const nk = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 14), tieMat);
        nk.rotation.x = Math.PI * 0.42; nk.position.set(0, 0.415, 0.028); chestGroup.add(nk);
      } else {
        const blade = new THREE.Mesh(beveledBox(0.036, 0.23, 0.018, 0.008, 0.004), tieMat);
        blade.position.set(0, 0.28, 0.132 * belly); chestGroup.add(blade);
      }
    }
  }

  // Bufanda icónica del protagonista (cuello + cola fluida animada)
  let scarfTail = null;
  if (hasScarf) {
    const scarfMat = makeMat(accentHex, { roughness: 0.78 });
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(isF ? 0.105 : 0.118, 0.034, 7, 14), scarfMat);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.set(0, 0.448, 0.008);
    upperBody.add(collarRing);

    const knot = new THREE.Mesh(beveledBox(0.088, 0.064, 0.068, 0.018, 0.009), scarfMat);
    knot.position.set(0.035, 0.428, 0.122 * belly);
    upperBody.add(knot);

    scarfTail = new THREE.Group();
    scarfTail.position.set(0.045, 0.418, -0.108 * belly);
    const tailMain = new THREE.Mesh(beveledBox(0.095, 0.34, 0.024, 0.010, 0.005), scarfMat);
    tailMain.position.set(0, -0.17, -0.025);
    const tailTip = new THREE.Mesh(beveledBox(0.086, 0.18, 0.020, 0.008, 0.004), scarfMat);
    tailTip.position.set(0, -0.39, -0.048);
    tailTip.rotation.x = 0.16;
    scarfTail.add(tailMain, tailTip);
    upperBody.add(scarfTail);

    const frontTail = new THREE.Mesh(beveledBox(0.072, 0.22, 0.020, 0.008, 0.004), scarfMat);
    frontTail.position.set(-0.042, 0.325, 0.140 * belly);
    frontTail.rotation.z = -0.12;
    frontTail.rotation.x = -0.08;
    upperBody.add(frontTail);
  }

  const shortSleeve = topStyle
    ? (topStyle === 'playera' || topStyle === 'cuello_v' || topStyle === 'camisa_playera' || topStyle === 'deportiva')
    : (isBeach || merged.style === 'vest');
  const sleeveHex = (merged.style === 'vest' && !isFormal && !isCasual && !topStyle) ? merged.skin : jacketHex;
  const sleeveMat = sleeveHex === merged.skin ? skinMat : jackMat;
  const armJointGeo = new THREE.SphereGeometry(0.066 * armB * pufferBoost, 8, 6);
  const upperArmGeo = tubeAO([{ y: 0, rx: 0.058 * armB * pufferBoost, rz: 0.058 * armB * pufferBoost }, { y: -0.14, rx: 0.056 * armB * pufferBoost, rz: 0.054 * armB * pufferBoost, oz: 0.005 }, { y: -0.25, rx: 0.048 * armB, rz: 0.048 * armB }], 8, sleeveHex, (x, y) => (y > -0.06 ? 0.88 : 0.98));
  const foreArmGeo = tubeAO([{ y: 0, rx: 0.048 * armB, rz: 0.048 * armB }, { y: -0.14, rx: 0.042 * armB, rz: 0.042 * armB }, { y: -0.24, rx: 0.035 * armB, rz: 0.035 * armB }], 8, shortSleeve ? merged.skin : sleeveHex, (x, y) => 0.92 + (y + 0.24) * 0.28);

  const arms = [];
  const elbows = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    // Hombro integrado limpiamente sin hueco oscuro y brazos relajados afuera del torso
    arm.position.set(s * (sh * pufferBoost + 0.020), 0.380, 0);
    arm.rotation.z = s * (0.12 + (belly - 1) * 0.14);
    const cap = new THREE.Mesh(armJointGeo, sleeveMat); cap.scale.set(1.16, 1.0, 1.0); cap.position.set(-s * 0.016, 0.004, 0);
    arm.add(cap, new THREE.Mesh(upperArmGeo, sleeveMat));
    const fore = new THREE.Group(); fore.position.set(0, -0.245, 0); fore.rotation.x = -0.20;
    fore.add(new THREE.Mesh(foreArmGeo, shortSleeve ? skinMat : sleeveMat));
    const hand = new THREE.Mesh(beveledBox(0.062, 0.086, 0.042, 0.018, 0.008, merged.skin, () => 0.96), skinMat);
    hand.position.set(0, -0.285, 0.006);
    fore.add(hand); arm.add(fore); arms.push(arm); elbows.push(fore); upperBody.add(arm);
  }

  const neck = new THREE.Mesh(tubeAO([{ y: 0, rx: 0.068, rz: 0.064 }, { y: 0.11, rx: 0.056, rz: 0.054 }], 8, merged.skin, (x, y) => (y > 0.07 ? 0.80 : 0.92)), skinMat);
  neck.position.set(0, 0.435, -0.004); upperBody.add(neck);

  // Cabeza 6.8 HEADS
  const head = new THREE.Group();
  head.position.set(0, 0.615, 0.014);
  head.scale.setScalar(merged.headScale || 1.13);
  head.add(new THREE.Mesh(tubeAO([
    { y: -0.098, rx: 0.042, rz: 0.040, oz: 0.020 }, { y: -0.072, rx: 0.082, rz: 0.076, oz: 0.016 },
    { y: -0.028, rx: 0.108, rz: 0.100, oz: 0.010 }, { y: 0.022, rx: 0.114, rz: 0.106, oz: 0.002 },
    { y: 0.078, rx: 0.106, rz: 0.102, oz: -0.004 }, { y: 0.116, rx: 0.068, rz: 0.066, oz: -0.008 }
  ], 10, merged.skin, (x, y, z) => (y < -0.06 ? 0.88 : 1) * (y > 0.068 ? 0.92 : 1) * (z < -0.05 ? 0.93 : 1)), skinMat));

  const nose = new THREE.Mesh(beveledBox(0.022, 0.032, 0.026, 0.008, 0.004, merged.skin, () => 1.04), skinMat);
  nose.position.set(0, -0.018, 0.112); nose.rotation.x = -0.18; head.add(nose);

  const isSerious = merged.expression === 'serious';
  const eyeGroups = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * 0.044, 0.008, 0.099); eg.rotation.y = s * 0.18;
    const sc = new THREE.Mesh(new THREE.CircleGeometry(0.024, 8), new THREE.MeshBasicMaterial({ color: 0xfbf8f2 })); sc.scale.set(1.06, isSerious ? 0.88 : (isF ? 1.14 : 1.02), 1);
    const ir = new THREE.Mesh(new THREE.CircleGeometry(0.0155, 8), new THREE.MeshBasicMaterial({ color: merged.eye || 0x2b5a8a })); ir.position.set(0, -0.001, 0.0015);
    const pu = new THREE.Mesh(new THREE.CircleGeometry(0.0088, 7), new THREE.MeshBasicMaterial({ color: 0x151820 })); pu.position.set(0, -0.001, 0.003);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.0052, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.set(0.0055, 0.0065, 0.0042);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: 0x201916 })); lid.position.set(0, isSerious ? 0.019 : (isF ? 0.025 : 0.022), 0.003); lid.rotation.z = s * (isSerious ? -0.14 : -0.07);
    eg.add(sc, ir, pu, gl, lid); eyeGroups.push(eg); head.add(eg);
    const brow = new THREE.Mesh(beveledBox(0.046, 0.012, 0.014, 0.004, 0.002, merged.hair, () => 0.94), hairMat);
    brow.position.set(s * 0.045, isSerious ? 0.036 : 0.044, 0.100); brow.rotation.y = s * 0.18; brow.rotation.z = s * (isSerious ? -0.18 : 0.09);
    head.add(brow);
  }
  const mouthMat = new THREE.MeshBasicMaterial({ color: isF ? 0xaa4f4a : 0x8f453e });
  const mw = merged.expression === 'grin' ? 0.032 : 0.026, mh = merged.expression === 'grin' ? 0.011 : 0.008;
  for (const s of [-1, 1]) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, 0.010), mouthMat);
    seg.position.set(s * (mw * 0.44), -0.056 + (isSerious ? 0 : 0.003), 0.095); seg.rotation.z = s * (isSerious ? -0.06 : 0.16); seg.rotation.y = s * 0.16;
    head.add(seg);
  }

  // Barba / bigote
  const fh = merged.facialHair || 'none';
  if (fh !== 'none' && !isF) {
    if (fh === 'mustache' || fh === 'goatee' || fh === 'beard') {
      const m = new THREE.Mesh(beveledBox(0.068, 0.017, 0.022, 0.006, 0.004, merged.hair, () => 0.90), hairMat);
      m.position.set(0, -0.042, 0.104); head.add(m);
    }
    if (fh === 'goatee' || fh === 'beard') {
      const ch = new THREE.Mesh(beveledBox(fh === 'beard' ? 0.118 : 0.056, fh === 'beard' ? 0.062 : 0.044, 0.052, 0.016, 0.008, merged.hair, () => 0.86), hairMat);
      ch.position.set(0, -0.082, 0.072); head.add(ch);
    }
    if (fh === 'beard') for (const s of [-1, 1]) {
      const jb = new THREE.Mesh(beveledBox(0.040, 0.078, 0.098, 0.014, 0.007, merged.hair, () => 0.84), hairMat);
      jb.position.set(s * 0.086, -0.052, 0.036); jb.rotation.z = s * -0.14; head.add(jb);
    }
  }
  // Lentes
  const gl = merged.glasses || 'none';
  if (gl !== 'none') {
    const fMat = makeMat(gl === 'shades' ? 0x171a22 : 0x3b2f26, { roughness: 0.35, metalness: 0.4 });
    const lMat = gl === 'shades'
      ? new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.15, metalness: 0.75, transparent: true, opacity: 0.84 })
      : new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.22, depthWrite: false });
    for (const s of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.034, 0.008), lMat); lens.position.set(s * 0.044, 0.009, 0.114);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.008, 0.012), fMat); top.position.set(s * 0.044, 0.027, 0.114);
      head.add(lens, top);
    }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.007, 0.012), fMat); br.position.set(0, 0.014, 0.114); head.add(br);
  }

  // Cabello (10 estilos)
  const ht = merged.hairType || 'short', hs = (x, y, z) => 0.86 + Math.max(0, y + 0.05) * 1.4 + (z > 0 ? 0.06 : -0.05);
  const cap = new THREE.Mesh(beveledBox(ht === 'buzz' ? 0.232 : 0.250, ht === 'buzz' ? 0.086 : 0.118, 0.238, 0.056, ht === 'buzz' ? 0.010 : 0.018, merged.hair, hs), hairMat);
  cap.position.set(0, ht === 'buzz' ? 0.082 : 0.088, -0.008); head.add(cap);
  if (ht !== 'buzz') {
    const back = new THREE.Mesh(beveledBox(ht === 'long' ? 0.252 : 0.236, ht === 'long' ? 0.34 : (ht === 'bob' || isF ? 0.22 : 0.15), 0.105, 0.036, 0.016, merged.hair, hs), hairMat);
    back.position.set(0, ht === 'long' ? -0.065 : (ht === 'bob' || isF ? -0.008 : 0.022), -0.082); head.add(back);
    for (const s of [-1, 1]) {
      const lock = new THREE.Mesh(beveledBox(0.048, ht === 'long' ? 0.295 : (ht === 'bob' || ht === 'wavy' ? 0.195 : 0.098), 0.074, 0.016, 0.009, merged.hair, hs), hairMat);
      lock.position.set(s * 0.110, ht === 'long' ? -0.050 : (ht === 'bob' || ht === 'wavy' ? -0.002 : 0.032), 0.024); head.add(lock);
    }
  }
  if (ht === 'pomp') {
    const p = new THREE.Mesh(beveledBox(0.185, 0.078, 0.145, 0.028, 0.014, merged.hair, hs), hairMat); p.position.set(0.012, 0.132, 0.056); p.rotation.x = -0.20; head.add(p);
  } else if (ht === 'spiky') {
    for (let k = -1; k <= 1; k++) {
      const sp = new THREE.Mesh(beveledBox(0.062, 0.088, 0.072, 0.014, 0.007, merged.hair, hs), hairMat);
      sp.position.set(k * 0.056, 0.146 + (k === 0 ? 0.018 : 0), 0.036); sp.rotation.z = k * -0.28; head.add(sp);
    }
  } else if (ht === 'ponytail') {
    const tail = new THREE.Mesh(beveledBox(0.082, 0.245, 0.072, 0.028, 0.012, merged.hair, hs), hairMat);
    tail.position.set(0, -0.025, -0.165); tail.rotation.x = 0.22; head.add(tail);
  } else if (ht === 'bun') {
    const bun = new THREE.Mesh(beveledBox(0.118, 0.106, 0.108, 0.044, 0.018, merged.hair, hs), hairMat);
    bun.position.set(0, 0.165, -0.042); head.add(bun);
  } else if (ht !== 'buzz') {
    const fr = new THREE.Mesh(beveledBox(0.185, 0.056, 0.068, 0.020, 0.010, merged.hair, hs), hairMat);
    fr.position.set(0.018, 0.094, 0.084); fr.rotation.z = -0.12; head.add(fr);
  }

  upperBody.add(head);
  pelvisPivot.add(upperBody);

  // Estado biomecánico continuo (Idle -> Walk -> Jog -> Run) + gestos humanos en reposo
  let phase = Math.random() * Math.PI * 2;
  let breathPhase = Math.random() * Math.PI * 2;
  let blinkTimer = 2.4 + Math.random() * 2.8;
  let blinkT = 0;
  let smoothSpeed = 0;
  let prevSpeed = 0;
  let accelImpulse = 0;
  let scarfPitch = 0.08;
  let scarfRoll = 0;

  const FIDGETS = ['scratch_head', 'hand_stretch', 'look_around', 'adjust_collar'];
  let fidgetCooldown = 3.2 + Math.random() * 4.0;
  let fidgetT = 0;
  let activeFidget = null;

  const damp = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));

  return {
    group: g,
    castId: cfg.id,
    isStylizedCast: true,
    update(dt = 0.016, state = {}) {
      const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
      const rawSpeed = (state.state === 'idle' && !state.speed) ? 0 : Math.max(0, Number(state.speed) || 0);
      smoothSpeed = damp(smoothSpeed, rawSpeed, 9.0, safeDt);
      const rawAccel = (smoothSpeed - prevSpeed) / safeDt;
      prevSpeed = smoothSpeed;
      accelImpulse = damp(accelImpulse, Math.max(-1, Math.min(1, rawAccel * 0.08)), 7.5, safeDt);

      // Pesos continuos entre reposo, caminata, trote y carrera
      const moveWeight = Math.min(1, smoothSpeed / 1.15);
      const jogWeight = Math.max(0, Math.min(1, (smoothSpeed - 2.6) / 2.2));
      const runWeight = Math.max(0, Math.min(1, (smoothSpeed - 4.8) / 3.0));

      // Longitud de zancada adaptativa para evitar deslizamiento de pies
      const strideLen = 1.25 + jogWeight * 0.55 + runWeight * 0.60;
      const cadence = moveWeight > 0.02 ? (smoothSpeed / strideLen) * Math.PI * 2 : 0;
      phase += cadence * safeDt;
      breathPhase += safeDt * (1.65 + moveWeight * 1.1 + runWeight * 1.8);

      // Respiración orgánica SOLO en el tórax (NO escala brazos, cuello ni cabeza!)
      const br = Math.sin(breathPhase);
      const brAmp = 1 + runWeight * 0.55;
      chestGroup.scale.set(1 + br * 0.018 * brAmp, 1 + br * 0.010 * brAmp, 1 + br * 0.036 * brAmp);

      // Parpadeo natural independiente
      blinkTimer -= safeDt;
      if (blinkTimer <= 0 && blinkT <= 0) {
        blinkT = 0.15;
        blinkTimer = 2.4 + Math.random() * 2.8;
      }
      let eyeScaleY = 1;
      if (blinkT > 0) {
        blinkT = Math.max(0, blinkT - safeDt);
        const u = 1 - blinkT / 0.15;
        eyeScaleY = u < 0.5 ? 1 - u * 1.85 : 0.075 + (u - 0.5) * 1.85;
      }
      for (const eg of eyeGroups) eg.scale.y = eyeScaleY;

      // Gestos humanos espontáneos cuando el personaje está quieto
      if (moveWeight < 0.08 && !state.talking) {
        if (activeFidget) {
          fidgetT += safeDt;
          if (fidgetT > 2.4) {
            activeFidget = null;
            fidgetT = 0;
            fidgetCooldown = 4.2 + Math.random() * 4.8;
          }
        } else {
          fidgetCooldown -= safeDt;
          if (fidgetCooldown <= 0) {
            activeFidget = FIDGETS[Math.floor(Math.random() * FIDGETS.length)];
            fidgetT = 0;
          }
        }
      } else {
        activeFidget = null;
        fidgetT = 0;
      }
      const fEnv = activeFidget ? Math.sin(Math.min(1, fidgetT / 2.4) * Math.PI) : 0;

      // Biomecánica de cadera, torso y piernas (heel-strike -> stance -> toe-off -> swing)
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);
      const ampLeg = (0.44 + jogWeight * 0.20 + runWeight * 0.24) * moveWeight;

      for (let i = 0; i < 2; i++) {
        const pLeg = phase + (i === 1 ? Math.PI : 0);
        const sp = Math.sin(pLeg);
        const cp = Math.cos(pLeg);

        const thighX = -sp * ampLeg;
        const swingLift = Math.max(0, cp);
        const impactBend = Math.max(0, -cp) * 0.18;
        const kneeBend = (swingLift * (0.62 + jogWeight * 0.42 + runWeight * 0.52) + impactBend) * moveWeight;
        const heelToToe = Math.sin(pLeg + 0.55) * (0.26 + runWeight * 0.16) * moveWeight;

        legs[i].thigh.rotation.x = damp(legs[i].thigh.rotation.x, thighX, 18, safeDt);
        legs[i].knee.rotation.x = damp(legs[i].knee.rotation.x, kneeBend, 18, safeDt);
        legs[i].foot.rotation.x = damp(legs[i].foot.rotation.x, heelToToe, 18, safeDt);

        // Brazos RELAJADOS en reposo (caen suaves a los lados con ligera flexión natural)
        const armAmp = (0.36 + jogWeight * 0.28 + runWeight * 0.34) * moveWeight;
        let armX = sp * armAmp + (1 - moveWeight) * (0.04 + Math.sin(breathPhase * 0.8 + i) * 0.025);
        let armZ = (i === 0 ? -1 : 1) * (0.095 + moveWeight * 0.075);
        let elbowBend = -0.26 - moveWeight * (0.12 + jogWeight * 0.50 + runWeight * 0.54) - Math.max(0, -sp) * 0.26 * moveWeight;

        // Aplicar gesto natural de reposo si toca
        if (activeFidget === 'scratch_head' && i === 1) {
          armX = -1.65 * fEnv + armX * (1 - fEnv);
          armZ = 0.24 * fEnv + armZ * (1 - fEnv);
          elbowBend = (-1.15 + Math.sin(fidgetT * 14) * 0.20) * fEnv + elbowBend * (1 - fEnv);
        } else if (activeFidget === 'hand_stretch') {
          armX = (-0.36 + Math.sin(fidgetT * 4.5 + i) * 0.12) * fEnv + armX * (1 - fEnv);
          elbowBend = (-0.75 + Math.cos(fidgetT * 5.0 + i) * 0.18) * fEnv + elbowBend * (1 - fEnv);
        } else if (activeFidget === 'adjust_collar' && i === 0) {
          armX = -0.92 * fEnv + armX * (1 - fEnv);
          armZ = -0.22 * fEnv + armZ * (1 - fEnv);
          elbowBend = (-1.28 + Math.sin(fidgetT * 6.0) * 0.08) * fEnv + elbowBend * (1 - fEnv);
        }

        arms[i].rotation.x = damp(arms[i].rotation.x, armX, 14, safeDt);
        arms[i].rotation.z = damp(arms[i].rotation.z, armZ, 12, safeDt);
        elbows[i].rotation.x = damp(elbows[i].rotation.x, elbowBend, 14, safeDt);
      }

      // Centro de masa: apoyo doble + fase aérea ligera al trotar/correr
      const groundBob = Math.abs(sinP) * (0.030 + jogWeight * 0.032 + runWeight * 0.045) * moveWeight;
      const aerialLift = runWeight * Math.max(0, Math.abs(sinP) - 0.55) * 0.14;
      const idleBob = br * 0.004 * (1 - moveWeight);
      pelvisPivot.position.y = damp(pelvisPivot.position.y, 0.88 + groundBob + aerialLift + idleBob - moveWeight * 0.015, 16, safeDt);
      pelvisPivot.position.x = damp(pelvisPivot.position.x, -cosP * 0.022 * moveWeight * (1 - runWeight * 0.35), 14, safeDt);
      pelvisPivot.rotation.y = damp(pelvisPivot.rotation.y, sinP * (0.09 + runWeight * 0.06) * moveWeight, 14, safeDt);
      pelvisPivot.rotation.z = damp(pelvisPivot.rotation.z, cosP * 0.042 * moveWeight, 14, safeDt);

      // Contra-rotación contralateral de torso + inclinación proporcional a velocidad y aceleración
      const forwardLean = moveWeight * (0.05 + jogWeight * 0.10 + runWeight * 0.14) + accelImpulse * 0.14;
      upperBody.rotation.y = damp(upperBody.rotation.y, -sinP * (0.16 + runWeight * 0.09) * moveWeight, 14, safeDt);
      upperBody.rotation.x = damp(upperBody.rotation.x, forwardLean, 12, safeDt);
      upperBody.rotation.z = damp(upperBody.rotation.z, -cosP * 0.028 * moveWeight, 14, safeDt);

      // Estabilización natural de cabeza + mirar alrededor / rascarse en reposo
      const talkNod = state.talking ? Math.sin(breathPhase * 2.4) * 0.05 : 0;
      const talkTurn = state.talking ? Math.sin(breathPhase * 1.1) * 0.10 : 0;
      const lookYaw = activeFidget === 'look_around' ? Math.sin(fidgetT * 2.1) * 0.42 * fEnv : 0;
      const scratchTilt = activeFidget === 'scratch_head' ? -0.14 * fEnv : 0;
      head.rotation.x = damp(head.rotation.x, -forwardLean * 0.68 + talkNod + br * 0.008 * (1 - moveWeight), 14, safeDt);
      head.rotation.y = damp(head.rotation.y, sinP * 0.07 * moveWeight + talkTurn + lookYaw, 10, safeDt);
      head.rotation.z = damp(head.rotation.z, scratchTilt, 10, safeDt);

      // Física secundaria de la bufanda
      if (scarfTail) {
        const tgtPitch = 0.08 + smoothSpeed * 0.095 + Math.max(0, accelImpulse) * 0.35 + Math.sin(phase * 1.3) * 0.07 * moveWeight;
        const tgtRoll = -sinP * 0.10 * moveWeight + Math.sin(breathPhase * 0.8) * 0.03;
        scarfPitch = damp(scarfPitch, Math.min(1.05, tgtPitch), 8.5, safeDt);
        scarfRoll = damp(scarfRoll, tgtRoll, 8.5, safeDt);
        scarfTail.rotation.x = scarfPitch;
        scarfTail.rotation.z = scarfRoll;
      }
    },
    setPhysique() {},
    getPhysique() { return { muscle: 0, fat: 0 }; },
    applyOutfit() {},
    setExpression() {},
    setTalking() {},
    dispose() {
      g.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && !Array.isArray(o.material)) o.material.dispose();
      });
    }
  };
}
