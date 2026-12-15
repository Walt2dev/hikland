// vehicleFactory.js - Vehiculos estilizados procedurales (8k-20k tris) para el taller y el juego.
// Tecnicas: casco esculpido por barrido 3D (loft del perfil lateral con seccion superelipse,
// arcos de rueda recortados en la malla), carrocerias auxiliares y cristales con
// THREE.Shape + ExtrudeGeometry biselado, llantas LatheGeometry de 44-48 segmentos,
// rines 3D con profundidad, accesorios automotrices, PBR clearcoat y geometria fusionada.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const RIM_IDS = ['steel', 'sport', 'offroad', 'racing', 'retro', 'gold'];
const RIM_COLORS = [
  { id: 'silver', name: 'Plata', hex: '#c8d0d8' },
  { id: 'gold', name: 'Dorado', hex: '#d4af37' },
  { id: 'matte_black', name: 'Negro Mate', hex: '#1e222b' },
  { id: 'chrome', name: 'Cromado', hex: '#eef3f8' },
  { id: 'bronze', name: 'Bronce', hex: '#a97442' },
  { id: 'crimson', name: 'Rojo Racing', hex: '#d62839' },
  { id: 'cyan', name: 'Cian Neón', hex: '#38d9ff' }
];
const TAILLIGHT_SHAPES = [
  { id: 'classic', name: 'Clásicas Rectangulares' },
  { id: 'round', name: 'Dobles Redondas' },
  { id: 'bar', name: 'Barra LED Continua' },
  { id: 'tribar', name: 'Tríada Mustang (3 Barras)' },
  { id: 'diamond', name: 'Diamante Futurista' }
];
const TAILLIGHT_COLORS = [
  { id: 'red', name: 'Rojo Clásico', hex: '#ff2424' },
  { id: 'amber', name: 'Ámbar', hex: '#ff9f1c' },
  { id: 'xenon', name: 'Blanco Xenón', hex: '#f0f8ff' },
  { id: 'ice', name: 'Azul Hielo', hex: '#38d9ff' },
  { id: 'violet', name: 'Violeta Neón', hex: '#b55cff' },
  { id: 'emerald', name: 'Verde Esmeralda', hex: '#2dff88' },
  { id: 'pink', name: 'Rosa Neón', hex: '#ff3ea5' }
];
const PAINT_SWATCHES = [
  '#ff5533', '#2ec4b6', '#ffd166', '#ef476f',
  '#06d6a0', '#118ab2', '#f4a261', '#8d99ae',
  '#d91e36', '#2a9df4', '#ff6b00', '#7c3aed',
  '#111111', '#f8f9fa'
];
const BODY_STYLES = ['truck', 'bocho', 'tractor', 'moto', 'atv4x4', 'avioneta', 'jetski', 'sports', 'mustang', 'sedan', 'grandi10', 'pickup'];

export function getRimCatalog() { return [...RIM_IDS]; }
export function getRimColors() { return RIM_COLORS.map(c => ({ ...c })); }
export function getTaillightShapes() { return TAILLIGHT_SHAPES.map(s => ({ ...s })); }
export function getTaillightColors() { return TAILLIGHT_COLORS.map(c => ({ ...c })); }
export function getPaintSwatches() { return [...PAINT_SWATCHES]; }
export function getVehicleTypes() { return [...BODY_STYLES]; }

// ---------------------------------------------------------------------------
// Materiales PBR
// ---------------------------------------------------------------------------

function paintMaterial(color, clearcoat = 0.8) {
  // MeshStandard es mucho mas barato que Physical/clearcoat y en un mapa
  // abierto con docenas de vehiculos la diferencia de GPU es grande.
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.35,
    side: THREE.DoubleSide
  });
}

function glassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0x0d1b26,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });
}

function chromeMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide });
}

function darkMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.7, metalness: 0.35, side: THREE.DoubleSide });
}

function rubberMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.96, metalness: 0.02 });
}

function headMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe9a0, emissiveIntensity: 1.1, roughness: 0.25, side: THREE.DoubleSide });
}

function tailMaterial(hex = '#ff2424') {
  const safe = typeof hex === 'string' && /^#?[0-9a-f]{3,8}$/i.test(hex) ? hex : '#ff2424';
  const col = new THREE.Color(safe);
  const em = col.clone().multiplyScalar(0.82);
  return new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.95, roughness: 0.25, side: THREE.DoubleSide });
}

function addCustomTaillights(pb, style, d, shapeId = 'classic') {
  const { W, H, R, y0, half } = d;
  const tailY = style === 'moto' || style === 'atv4x4'
    ? y0 + H * 0.52
    : (style === 'tractor' ? y0 + H * 0.5 : y0 + H * 0.34);
  const zBack = -half + 0.032;
  const housingZ = zBack + 0.025;
  const spanX = style === 'moto' ? 0 : (style === 'atv4x4' ? W * 0.26 : W * 0.34);

  if (shapeId === 'bar') {
    const bw = style === 'moto' ? W * 0.28 : W * 0.72;
    pb.part('dark', new THREE.BoxGeometry(bw + 0.06, R * 0.16, 0.05), 0, tailY, housingZ);
    pb.part('tail', new THREE.BoxGeometry(bw, R * 0.11, 0.05), 0, tailY, zBack);
    return;
  }
  if (shapeId === 'round') {
    const r = Math.min(R * 0.14, H * 0.085);
    if (style === 'moto') {
      pb.part('tail', new THREE.CylinderGeometry(r, r, 0.05, 14).rotateX(Math.PI / 2), 0, tailY, zBack);
    } else {
      for (const sx of [-1, 1]) {
        pb.part('dark', new THREE.BoxGeometry(r * 4.5, r * 2.5, 0.04), sx * spanX, tailY, housingZ);
        pb.part('tail', new THREE.CylinderGeometry(r, r, 0.05, 14).rotateX(Math.PI / 2), sx * (spanX - r * 1.05), tailY, zBack);
        pb.part('tail', new THREE.CylinderGeometry(r, r, 0.05, 14).rotateX(Math.PI / 2), sx * (spanX + r * 1.05), tailY, zBack);
      }
    }
    return;
  }
  if (shapeId === 'tribar') {
    const barH = Math.max(0.14, H * 0.14);
    const barW = Math.max(0.036, W * 0.028);
    if (style === 'moto') {
      for (const ox of [-0.06, 0, 0.06]) pb.part('tail', new THREE.BoxGeometry(barW, barH, 0.05), ox, tailY, zBack);
    } else {
      for (const sx of [-1, 1]) {
        pb.part('dark', new THREE.BoxGeometry(barW * 5.6, barH + 0.04, 0.045), sx * spanX, tailY, housingZ);
        for (const k of [-1, 0, 1]) {
          pb.part('tail', new THREE.BoxGeometry(barW, barH, 0.055), sx * spanX + k * (barW * 1.65), tailY, zBack);
        }
      }
    }
    return;
  }
  if (shapeId === 'diamond') {
    const sz = Math.max(0.12, H * 0.11);
    if (style === 'moto') {
      pb.part('tail', new THREE.OctahedronGeometry(sz * 0.65, 0), 0, tailY, zBack);
    } else {
      for (const sx of [-1, 1]) {
        pb.part('dark', new THREE.BoxGeometry(sz * 1.85, sz * 1.35, 0.04), sx * spanX, tailY, housingZ);
        pb.part('tail', new THREE.BoxGeometry(sz, sz, 0.055), sx * spanX, tailY, zBack, 0, 0, Math.PI / 4);
      }
    }
    return;
  }
  // classic
  if (style === 'moto') {
    pb.part('tail', new THREE.BoxGeometry(W * 0.22, R * 0.16, 0.05), 0, tailY, zBack);
  } else {
    for (const sx of [-1, 1]) {
      pb.part('dark', new THREE.BoxGeometry(W * 0.22, H * 0.12, 0.045), sx * spanX, tailY, housingZ);
      pb.part('tail', new THREE.BoxGeometry(W * 0.18, H * 0.09, 0.055), sx * spanX, tailY, zBack);
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers de geometria
// ---------------------------------------------------------------------------

// Matriz que mapea el perfil (X = largo, Y = alto) extrudo en Z (ancho)
// al espacio final: largo -> +Z, alto -> +Y, ancho -> X centrado.
const PROFILE_TO_WORLD = new THREE.Matrix4().set(
  0, 0, 1, 0,
  0, 1, 0, 0,
  1, 0, 0, 0,
  0, 0, 0, 1
);

function extrudeProfile(shape, width, bevel = 0.05) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    steps: 1,
    curveSegments: 32
  });
  geo.applyMatrix4(PROFILE_TO_WORLD);
  geo.translate(-width / 2, 0, 0);
  return geo;
}

function baseShape() {
  const shape = new THREE.Shape();
  shape.curveSegments = 32;
  return shape;
}

function samplePath(cmds, perCurve = 24) {
  const pts = [];
  let px = 0;
  let py = 0;
  for (const c of cmds) {
    if (c[0] === 'M') {
      px = c[1];
      py = c[2];
      pts.push([px, py]);
    } else if (c[0] === 'L') {
      px = c[1];
      py = c[2];
      pts.push([px, py]);
    } else if (c[0] === 'Q') {
      const qx = c[1];
      const qy = c[2];
      const ex = c[3];
      const ey = c[4];
      const sx = px;
      const sy = py;
      for (let i = 1; i <= perCurve; i++) {
        const t = i / perCurve;
        const mt = 1 - t;
        pts.push([
          mt * mt * sx + 2 * mt * t * qx + t * t * ex,
          mt * mt * sy + 2 * mt * t * qy + t * t * ey
        ]);
      }
      px = ex;
      py = ey;
    }
  }
  return pts;
}

function resamplePoly(pts, n) {
  const xs = pts.map(p => p[0]);
  const x0 = xs[0];
  const x1 = xs[xs.length - 1];
  const out = [];
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    while (idx < pts.length - 2 && xs[idx + 1] < x) idx++;
    const a = pts[idx];
    const b = pts[idx + 1];
    const span = (xs[idx + 1] - xs[idx]) || 1;
    const t = Math.min(1, Math.max(0, (x - xs[idx]) / span));
    out.push([x, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

// Casco 3D: perfil lateral muestreado + semiancho por estacion con seccion superelipse.
// Los arcos de rueda se recortan sujetando los vertices al limite del arco.
function bodySweep(topPoly, hwFn, opts = {}) {
  const radial = opts.radial || 10;
  const exp = opts.exp || 1.35;
  const shoulder = opts.shoulder || 1.4;
  const yBottom = opts.yBottom || 0;
  const archs = opts.archs || [];
  const n = topPoly.length;
  const cols = radial * 2 + 1;
  const positions = new Float32Array(n * cols * 3);
  const uvs = new Float32Array(n * cols * 2);
  const indices = [];
  for (let i = 0; i < n; i++) {
    const x = topPoly[i][0];
    const yT = topPoly[i][1];
    const hw = Math.max(0.14, hwFn(x));
    const ut = i / (n - 1);
    for (let j = 0; j < cols; j++) {
      const sideJ = j <= radial ? j : cols - 1 - j;
      const u = sideJ / radial;
      const side = j <= radial ? 1 : -1;
      let px = hw * Math.pow(u, 1 / exp) * side;
      let py = yBottom + (yT - yBottom) * Math.pow(1 - u, shoulder);
      for (const a of archs) {
        const dx = x - a.x;
        if (Math.abs(dx) < a.r && Math.abs(px) > a.r * 0.2) {
          const archY = a.yBase + Math.sqrt(Math.max(0, a.r * a.r - dx * dx));
          if (py < archY) py = archY;
        }
      }
      const o = (i * cols + j) * 3;
      positions[o] = px;
      positions[o + 1] = py;
      positions[o + 2] = x;
      const ou = (i * cols + j) * 2;
      uvs[ou] = j / (cols - 1);
      uvs[ou + 1] = ut;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + cols;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function floorShape(topPoly, hwFn) {
  const s = new THREE.Shape();
  const n = topPoly.length;
  s.moveTo(hwFn(topPoly[0][0]), topPoly[0][0]);
  for (let i = 1; i < n; i++) s.lineTo(hwFn(topPoly[i][0]), topPoly[i][0]);
  for (let i = n - 1; i >= 0; i--) s.lineTo(-hwFn(topPoly[i][0]), topPoly[i][0]);
  s.closePath();
  return s;
}

function tireGeometry(radius, width, kind = 'road') {
  const w2 = width / 2;
  const N = 18;
  const pts = [];
  const offroad = kind === 'offroad';
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const ax = -w2 + 2 * w2 * t;
    const u = Math.abs(ax) / w2;
    let r = radius * (1 - 0.1 * u * u);
    if (u > 0.78) {
      const k = (u - 0.78) / 0.22;
      r += radius * 0.15 * k * k;
    }
    if (u < 0.55) {
      r += radius * (offroad ? 0.05 : 0.011) * Math.sin(t * Math.PI * (offroad ? 6 : 7));
    }
    pts.push(new THREE.Vector2(Math.max(radius * 0.3, r), ax));
  }
  const geo = new THREE.LatheGeometry(pts, offroad ? 36 : 38);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

class PartsBuilder {
  constructor(groups) {
    this.buckets = new Map();
    this.mats = new Map();
    this.groups = groups;
  }
  mat(key, material) {
    this.mats.set(key, material);
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    return material;
  }
  part(key, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const bucket = this.buckets.get(key);
    if (!bucket) return;
    const clone = geo.clone();
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz)
    );
    clone.applyMatrix4(m);
    bucket.push(clone);
  }
  build() {
    const meshes = [];
    for (const [key, geos] of this.buckets) {
      if (!geos.length) continue;
      const hasUv = geos.some(g => g.getAttribute('uv'));
      const flat = [];
      for (const g of geos) {
        if (hasUv && !g.getAttribute('uv')) {
          const count = g.getAttribute('position').count;
          g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
        }
        flat.push(g.index ? g.toNonIndexed() : g);
      }
      const merged = mergeGeometries(flat);
      geos.forEach(g => g.dispose());
      flat.forEach(g => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, this.mats.get(key));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.partKey = key;
      const parent = this.groups[key] || this.groups.paint;
      parent.add(mesh);
      meshes.push(mesh);
    }
    return meshes;
  }
}

// ---------------------------------------------------------------------------
// Rines 3D
// ---------------------------------------------------------------------------

const RIM_BUILDERS = {
  steel(rim, r, w, push) {
    const dishPts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      dishPts.push(new THREE.Vector2(r * (0.24 + 0.52 * t * t), -w * 0.52 + w * 1.04 * t));
    }
    const dish = new THREE.LatheGeometry(dishPts, 28);
    dish.rotateZ(Math.PI / 2);
    push(dish);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hole = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.09, r * 0.09, w * 1.2, 8).rotateZ(Math.PI / 2),
        rim.darkMat
      );
      hole.position.set(0, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
      rim.add(hole);
    }
    push(new THREE.TorusGeometry(r * 0.72, w * 0.1, 8, 18).rotateY(Math.PI / 2));
    pushHub(r, w, push, 0.2);
  },
  sport(rim, r, w, push) {
    barrel(r, w, push);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      for (const da of [-0.07, 0.07]) {
        push(new THREE.BoxGeometry(r * 0.17, r * 0.92, w * 0.34), 0, 0, 0, da + a, 0, 0);
      }
    }
    bolts(r, w, push, 5);
    pushHub(r, w, push, 0.14);
  },
  offroad(rim, r, w, push) {
    barrel(r, w, push);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      push(new THREE.BoxGeometry(r * 0.24, r * 0.88, w * 0.5), 0, 0, 0, a, 0, 0);
    }
    push(new THREE.TorusGeometry(r * 0.74, w * 0.15, 8, 18).rotateY(Math.PI / 2));
    bolts(r, w, push, 8, r * 0.86);
    pushHub(r, w, push, 0.2);
  },
  racing(rim, r, w, push) {
    barrel(r, w, push, 0.6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      push(new THREE.BoxGeometry(r * 0.11, r * 0.94, w * 0.2), 0, 0, 0, a, 0, 0);
    }
    const discPts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      discPts.push(new THREE.Vector2(r * 0.52, -w * 0.36 + w * 0.72 * t));
    }
    const disc = new THREE.LatheGeometry(discPts, 32);
    disc.rotateZ(Math.PI / 2);
    const discMesh = new THREE.Mesh(disc, rim.brakeMat);
    rim.add(discMesh);
    pushHub(r, w, push, 0.12);
  },
  retro(rim, r, w, push) {
    barrel(r, w, push);
    const capPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      capPts.push(new THREE.Vector2(r * (0.1 + 0.42 * Math.sin(t * Math.PI * 0.62)), -w * 0.5 + w * t));
    }
    const cap = new THREE.LatheGeometry(capPts, 28);
    cap.rotateZ(Math.PI / 2);
    push(cap);
    push(new THREE.TorusGeometry(r * 0.78, w * 0.11, 8, 18).rotateY(Math.PI / 2));
    bolts(r, w, push, 6, r * 0.62);
  },
  gold(rim, r, w, push) {
    barrel(r, w, push);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      for (const da of [-0.08, 0.08]) {
        push(new THREE.BoxGeometry(r * 0.16, r * 0.9, w * 0.36), 0, 0, 0, da + a, 0, 0);
      }
    }
    push(new THREE.TorusGeometry(r * 0.8, w * 0.09, 8, 18).rotateY(Math.PI / 2));
    pushHub(r, w, push, 0.13);
  }
};

function barrel(r, w, push, lip = 0.72) {
  const pts = [];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    pts.push(new THREE.Vector2(r * (0.3 + (lip - 0.3) * t), -w * 0.5 + w * t));
  }
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.rotateZ(Math.PI / 2);
  push(geo);
}

function pushHub(r, w, push, hubR) {
  const hubPts = [
    new THREE.Vector2(r * 0.05, -w * 0.6),
    new THREE.Vector2(r * hubR, -w * 0.55),
    new THREE.Vector2(r * hubR, w * 0.55),
    new THREE.Vector2(r * 0.05, w * 0.6)
  ];
  const hub = new THREE.LatheGeometry(hubPts, 12);
  hub.rotateZ(Math.PI / 2);
  push(hub);
}

function bolts(r, w, push, count, radius = 0) {
  const rr = radius || r * 0.66;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    push(new THREE.CylinderGeometry(r * 0.045, r * 0.045, w * 1.2, 6).rotateZ(Math.PI / 2),
      0, Math.cos(a) * rr, Math.sin(a) * rr);
  }
}

export function createRim(THREEArg, rimId = 'sport', opts = {}) {
  const radius = opts.radius || 0.4;
  const width = opts.width || 0.3;
  const gold = rimId === 'gold';
  const mat = opts.material || new THREE.MeshStandardMaterial({
    color: gold ? '#d4af37' : '#b8c0c8',
    metalness: gold ? 0.7 : 0.55,
    roughness: gold ? 0.35 : 0.32
  });
  const group = new THREE.Group();
  group.name = 'rim';
  group.userData.rimId = rimId;
  group.darkMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.5, metalness: 0.4 });
  group.brakeMat = new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.45, metalness: 0.55 });
  const parts = [];
  const push = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const clone = geo.clone();
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1)
    );
    clone.applyMatrix4(m);
    parts.push(clone);
  };
  const builder = RIM_BUILDERS[rimId] || RIM_BUILDERS.sport;
  builder(group, radius, width, push);
  if (parts.length) {
    const flat = parts.map(g => (g.index ? g.toNonIndexed() : g));
    const merged = mergeGeometries(flat);
    parts.forEach(g => g.dispose());
    flat.forEach(g => g.dispose());
    if (merged) {
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  group.traverse(child => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });
  return group;
}

// ---------------------------------------------------------------------------
// Ruedas
// ---------------------------------------------------------------------------

function createWheelGroup(parent, name, x, z, radius, width, isFront, side, rimId, rimMaterial, tireKind = 'road') {
  const steerPivot = new THREE.Group();
  steerPivot.name = name;
  steerPivot.position.set(x, radius, z);
  parent.add(steerPivot);
  const spinPivot = new THREE.Group();
  steerPivot.add(spinPivot);
  const tire = new THREE.Mesh(tireGeometry(radius, width, tireKind), rimMaterial._rubber || rubberMaterial());
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinPivot.add(tire);
  const rim = createRim(THREE, rimId, { radius, width, material: rimMaterial });
  spinPivot.add(rim);
  return { name, group: steerPivot, steerPivot, spinPivot, tire, rim, isFront, side, radius, width, scale: spinPivot.scale };
}

// ---------------------------------------------------------------------------
// Pintura y rines en vivo
// ---------------------------------------------------------------------------

export function setPaint(vehicle, { primary, secondary }) {
  const ud = vehicle && vehicle.userData;
  if (!ud || !ud.paintMaterials) return;
  if (primary) {
    ud.paintMaterials.primary.color.set(primary);
    ud.params.color = primary;
  }
  if (secondary) {
    ud.paintMaterials.secondary.color.set(secondary);
    ud.params.accentColor = secondary;
  }
}

export function setRimMaterial(vehicle, { color, metalness, roughness }) {
  const mat = vehicle && vehicle.userData && vehicle.userData.rimMaterial;
  if (!mat) return;
  if (color) mat.color.set(color);
  if (metalness !== undefined) mat.metalness = metalness;
  if (roughness !== undefined) mat.roughness = roughness;
  mat.needsUpdate = true;
}

export function swapRims(vehicle, rimId) {
  const ud = vehicle && vehicle.userData;
  if (!ud || !ud.wheels) return;
  const allWheels = [...ud.wheels, ...(ud.trailer ? ud.trailer.userData.wheels : [])];
  if (rimId === 'gold') {
    ud.rimMaterial.color.set('#d4af37');
    ud.rimMaterial.metalness = 0.7;
    ud.rimMaterial.roughness = 0.35;
  } else {
    ud.rimMaterial.color.set('#b8c0c8');
    ud.rimMaterial.metalness = 0.55;
    ud.rimMaterial.roughness = 0.32;
  }
  ud.rimMaterial.needsUpdate = true;
  for (const wheel of allWheels) {
    if (wheel.rim) {
      wheel.spinPivot.remove(wheel.rim);
      wheel.rim.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
    const newRim = createRim(THREE, rimId, {
      radius: wheel.radius,
      width: wheel.width,
      material: ud.rimMaterial
    });
    wheel.spinPivot.add(newRim);
    wheel.rim = newRim;
  }
  ud.params.rimId = rimId;
  ud.rimId = rimId;
}

// ---------------------------------------------------------------------------
// Perfiles laterales por estilo (cmds para el barrido 3D)
// ---------------------------------------------------------------------------

function profileCmds(style, d) {
  const { L, H, y0, half } = d;
  const h = half;
  if (style === 'sports') {
    return [
      ['M', -h + 0.06, y0 + 0.1],
      ['Q', -h + 0.16, y0 + H * 0.4, -L * 0.2, y0 + H * 0.5],
      ['Q', -L * 0.08, y0 + H * 0.88, -L * 0.02, y0 + H * 0.82],
      ['Q', L * 0.1, y0 + H * 0.8, L * 0.22, y0 + H * 0.52],
      ['Q', L * 0.3, y0 + H * 0.44, L * 0.36, y0 + H * 0.4],
      ['Q', L * 0.44, y0 + H * 0.36, h - 0.08, y0 + H * 0.3],
      ['Q', h - 0.03, y0 + 0.18, h - 0.02, y0 + 0.04]
    ];
  } else if (style === 'mustang') {
    // Muscle car fastback: cofre largo musculoso + techo tendido hacia la cola
    return [
      ['M', -h + 0.05, y0 + 0.1],
      ['L', -h + 0.08, y0 + H * 0.56],
      ['Q', -L * 0.32, y0 + H * 0.64, -L * 0.12, y0 + H * 0.88],
      ['L', L * 0.06, y0 + H * 0.88],
      ['Q', L * 0.16, y0 + H * 0.64, L * 0.22, y0 + H * 0.54],
      ['L', h - 0.12, y0 + H * 0.5],
      ['Q', h - 0.03, y0 + H * 0.32, h - 0.02, y0 + 0.05]
    ];
  } else if (style === 'grandi10') {
    // Hatchback compacto urbano: portón vertical trasero y techo elevado
    return [
      ['M', -h + 0.05, y0 + 0.08],
      ['Q', -h + 0.07, y0 + H * 0.55, -L * 0.36, y0 + H * 0.86],
      ['L', L * 0.16, y0 + H * 0.88],
      ['Q', L * 0.28, y0 + H * 0.62, L * 0.34, y0 + H * 0.48],
      ['Q', L * 0.44, y0 + H * 0.44, h - 0.06, y0 + H * 0.38],
      ['Q', h - 0.02, y0 + 0.2, h - 0.02, y0 + 0.04]
    ];
  } else if (style === 'sedan') {
    return [
      ['M', -h + 0.06, y0 + 0.08],
      ['Q', -h + 0.16, y0 + H * 0.46, -L * 0.34, y0 + H * 0.54],
      ['Q', -L * 0.1, y0 + H * 0.8, -L * 0.02, y0 + H * 0.78],
      ['L', L * 0.2, y0 + H * 0.78],
      ['Q', L * 0.3, y0 + H * 0.56, L * 0.36, y0 + H * 0.45],
      ['Q', L * 0.45, y0 + H * 0.42, h - 0.06, y0 + H * 0.4],
      ['Q', h - 0.03, y0 + 0.2, h - 0.02, y0 + 0.04]
    ];
  } else if (style === 'pickup') {
    return [
      ['M', -h + 0.05, y0 + 0.08],
      ['L', -h + 0.07, y0 + H * 0.4],
      ['L', -L * 0.16, y0 + H * 0.42],
      ['Q', -L * 0.08, y0 + H * 0.7, -L * 0.03, y0 + H * 0.76],
      ['L', L * 0.16, y0 + H * 0.76],
      ['Q', L * 0.26, y0 + H * 0.56, L * 0.3, y0 + H * 0.46],
      ['Q', L * 0.42, y0 + H * 0.42, h - 0.06, y0 + H * 0.4],
      ['Q', h - 0.03, y0 + 0.2, h - 0.02, y0 + 0.04]
    ];
  } else if (style === 'bocho') {
    return [
      ['M', -h + 0.06, y0 + 0.1],
      ['Q', -h + 0.12, y0 + H * 0.46, -L * 0.2, y0 + H * 0.66],
      ['Q', -L * 0.08, y0 + H * 0.94, -L * 0.02, y0 + H * 0.9],
      ['Q', L * 0.1, y0 + H * 0.8, L * 0.2, y0 + H * 0.56],
      ['Q', L * 0.3, y0 + H * 0.46, L * 0.36, y0 + H * 0.42],
      ['Q', L * 0.44, y0 + H * 0.38, h - 0.06, y0 + H * 0.34],
      ['Q', h - 0.03, y0 + 0.2, h - 0.02, y0 + 0.05]
    ];
  } else if (style === 'truck') {
    return [
      ['M', -h + 0.05, y0 + 0.06],
      ['L', -h + 0.07, y0 + H * 0.96],
      ['L', L * 0.1, y0 + H * 0.96],
      ['Q', L * 0.18, y0 + H * 0.8, L * 0.24, y0 + H * 0.6],
      ['Q', L * 0.32, y0 + H * 0.55, h - 0.08, y0 + H * 0.53],
      ['Q', h - 0.03, y0 + 0.22, h - 0.02, y0 + 0.04]
    ];
  } else if (style === 'tractor') {
    return [
      ['M', -h + 0.05, y0 + 0.06],
      ['L', -h + 0.07, y0 + H * 0.86],
      ['L', -L * 0.18, y0 + H * 0.86],
      ['Q', -L * 0.28, y0 + H * 0.62, -L * 0.32, y0 + H * 0.44],
      ['L', h - 0.1, y0 + H * 0.42],
      ['Q', h - 0.04, y0 + 0.2, h - 0.03, y0 + 0.03]
    ];
  } else if (style === 'moto') {
    return [
      ['M', -h + 0.06, y0 + 0.16],
      ['Q', -L * 0.28, y0 + H * 0.42, -L * 0.2, y0 + H * 0.62],
      ['Q', -L * 0.1, y0 + H * 0.74, -L * 0.02, y0 + H * 0.6],
      ['Q', L * 0.08, y0 + H * 0.66, L * 0.16, y0 + H * 0.62],
      ['Q', L * 0.3, y0 + H * 0.42, h - 0.06, y0 + H * 0.3],
      ['Q', h - 0.03, y0 + 0.16, h - 0.03, y0 + 0.02],
      ['L', -h + 0.06, y0]
    ];
  }
  return [];
}

function motoShape(d) {
  const { L, H, y0, half } = d;
  const s = baseShape();
  s.moveTo(-half + 0.06, y0 + 0.16);
  s.quadraticCurveTo(-L * 0.28, y0 + H * 0.42, -L * 0.2, y0 + H * 0.62);
  s.quadraticCurveTo(-L * 0.1, y0 + H * 0.74, -L * 0.02, y0 + H * 0.6);
  s.quadraticCurveTo(L * 0.08, y0 + H * 0.66, L * 0.16, y0 + H * 0.62);
  s.quadraticCurveTo(L * 0.3, y0 + H * 0.42, half - 0.06, y0 + H * 0.3);
  s.quadraticCurveTo(half - 0.03, y0 + 0.16, half - 0.03, y0 + 0.02);
  s.lineTo(half - 0.03, y0);
  s.lineTo(-half + 0.06, y0);
  s.closePath();
  return s;
}

// ---------------------------------------------------------------------------
// Guardafangos y pocillos de rueda
// ---------------------------------------------------------------------------

function addFenderSet(pb, wheels) {
  for (const w of wheels) {
    const archR = w.radius * 1.26;
    const fender = new THREE.TorusGeometry(archR * 0.97, archR * 0.22, 8, 20, Math.PI * 1.04);
    fender.rotateZ(-Math.PI * 0.02);
    pb.part('paint', fender, w.x, w.radius * 0.82, w.z, 0, Math.PI / 2, 0);
    const well = new THREE.CylinderGeometry(archR * 0.95, archR * 0.95, w.width * 1.55, 26, 1, true, -Math.PI / 2, Math.PI);
    well.rotateX(Math.PI / 2);
    well.rotateY(Math.PI / 2);
    pb.part('dark', well, w.x, w.radius, w.z);
  }
}

// ---------------------------------------------------------------------------
// Cabina de cristal (losas de vidrio a lo ancho, orgullosas del casco)
// ---------------------------------------------------------------------------

function cabinGlass(pb, style, d) {
  const { L, W, H, y0, half } = d;
  const gd = W * 1.03;
  if (style === 'bocho') {
    const g = baseShape();
    g.curveSegments = 14;
    g.moveTo(-L * 0.22, y0 + H * 0.3);
    g.quadraticCurveTo(-L * 0.06, y0 + H * 0.8, L * 0.1, y0 + H * 0.72);
    g.lineTo(L * 0.1, y0 + H * 0.66);
    g.quadraticCurveTo(-L * 0.06, y0 + H * 0.72, -L * 0.24, y0 + H * 0.26);
    g.closePath();
    pb.part('glass', extrudeProfile(g, gd, 0.014), 0, 0, 0);
    return;
  }
  let roofX0;
  let roofX1;
  let roofY;
  let cowlX;
  let cowlY;
  let rearX;
  let rearY;
  if (style === 'sports') {
    roofX0 = -L * 0.02; roofX1 = -L * 0.02; roofY = y0 + H * 0.82;
    cowlX = L * 0.36; cowlY = y0 + H * 0.4;
    rearX = -L * 0.2; rearY = y0 + H * 0.5;
  } else if (style === 'truck') {
    roofX0 = L * 0.1; roofX1 = L * 0.1; roofY = y0 + H * 0.94;
    cowlX = L * 0.24; cowlY = y0 + H * 0.58;
    rearX = -half + 0.07; rearY = y0 + H * 0.9;
  } else if (style === 'pickup') {
    roofX0 = -L * 0.03; roofX1 = L * 0.16; roofY = y0 + H * 0.74;
    cowlX = L * 0.3; cowlY = y0 + H * 0.46;
    rearX = -L * 0.14; rearY = y0 + H * 0.42;
  } else if (style === 'tractor') {
    roofX0 = -L * 0.18; roofX1 = -L * 0.18; roofY = y0 + H * 0.84;
    cowlX = -L * 0.32; cowlY = y0 + H * 0.44;
    rearX = -half + 0.07; rearY = y0 + H * 0.8;
  } else if (style === 'mustang') {
    roofX0 = -L * 0.12; roofX1 = L * 0.06; roofY = y0 + H * 0.86;
    cowlX = L * 0.22; cowlY = y0 + H * 0.54;
    rearX = -L * 0.34; rearY = y0 + H * 0.62;
  } else if (style === 'grandi10') {
    roofX0 = -L * 0.34; roofX1 = L * 0.16; roofY = y0 + H * 0.86;
    cowlX = L * 0.34; cowlY = y0 + H * 0.48;
    rearX = -half + 0.08; rearY = y0 + H * 0.54;
  } else {
    roofX0 = -L * 0.02; roofX1 = L * 0.2; roofY = y0 + H * 0.76;
    cowlX = L * 0.36; cowlY = y0 + H * 0.45;
    rearX = -L * 0.34; rearY = y0 + H * 0.54;
  }
  // Parabrisas
  const ws = baseShape();
  ws.moveTo(cowlX, cowlY);
  ws.lineTo(roofX0, roofY);
  ws.lineTo(roofX0, roofY - 0.05);
  ws.lineTo(cowlX - 0.06, cowlY - 0.05);
  ws.closePath();
  pb.part('glass', extrudeProfile(ws, gd, 0.014), 0, 0, 0);
  // Tira de techo
  if (roofX1 > roofX0 + 0.05) {
    const rs = baseShape();
    rs.moveTo(roofX0, roofY + 0.004);
    rs.lineTo(roofX1, roofY + 0.004);
    rs.lineTo(roofX1, roofY - 0.05);
    rs.lineTo(roofX0, roofY - 0.05);
    rs.closePath();
    pb.part('glass', extrudeProfile(rs, gd, 0.012), 0, 0, 0);
  }
  // Luneta trasera
  const tw = baseShape();
  if (style === 'truck' || style === 'tractor') {
    tw.moveTo(-0.02, y0 + H * 0.35);
    tw.lineTo(-0.02, y0 + H * 0.88);
    tw.lineTo(0.02, y0 + H * 0.88);
    tw.lineTo(0.02, y0 + H * 0.35);
    tw.closePath();
    pb.part('glass', extrudeProfile(tw, gd, 0.01), 0, 0, rearX - 0.02);
  } else {
    tw.moveTo(roofX1, roofY);
    tw.lineTo(rearX, rearY);
    tw.lineTo(rearX - 0.02, rearY - 0.05);
    tw.lineTo(roofX1 - 0.05, roofY - 0.05);
    tw.closePath();
    pb.part('glass', extrudeProfile(tw, gd, 0.014), 0, 0, 0);
  }
}

// ---------------------------------------------------------------------------
// Accesorios por estilo
// ---------------------------------------------------------------------------

function addAccessories(pb, style, d, opts = {}) {
  const { L, W, H, R, y0, half, frontZ, rearZ } = d;
  const chrome = 'chrome';
  const dark = 'dark';
  const tail = 'tail';
  const head = 'head';
  const tailShape = opts.taillightShape || (style === 'mustang' ? 'tribar' : (style === 'sports' ? 'bar' : (style === 'bocho' ? 'round' : 'classic')));

  // Faros delanteros
  if (style === 'bocho' || style === 'tractor') {
    for (const sx of [-1, 1]) {
      pb.part(chrome, new THREE.TorusGeometry(R * 0.16, R * 0.05, 8, 16), sx * W * 0.3, y0 + H * 0.26, half - 0.04);
      pb.part(head, new THREE.SphereGeometry(R * 0.15, 12, 8), sx * W * 0.3, y0 + H * 0.26, half - 0.025);
    }
  } else if (style === 'sports') {
    for (const sx of [-1, 1]) {
      pb.part(head, new THREE.BoxGeometry(W * 0.17, R * 0.14, 0.05), sx * W * 0.33, y0 + H * 0.08, half - 0.015);
      pb.part(dark, new THREE.BoxGeometry(W * 0.2, R * 0.18, 0.06), sx * W * 0.33, y0 + H * 0.08, half - 0.05);
    }
  } else if (style === 'moto') {
    pb.part(chrome, new THREE.TorusGeometry(R * 0.17, R * 0.05, 8, 16), 0, y0 + H * 0.5, half - 0.05);
    pb.part(head, new THREE.SphereGeometry(R * 0.15, 14, 10), 0, y0 + H * 0.5, half - 0.04);
  } else {
    for (const sx of [-1, 1]) {
      pb.part(head, new THREE.BoxGeometry(W * 0.16, H * 0.09, 0.05), sx * W * 0.32, y0 + H * 0.36, half - 0.015);
      pb.part(chrome, new THREE.BoxGeometry(W * 0.19, H * 0.12, 0.04), sx * W * 0.32, y0 + H * 0.36, half - 0.05);
    }
  }

  // Calaveras traseras personalizables (forma + color de luz)
  addCustomTaillights(pb, style, d, tailShape);

  // Espejos retrovisores
  if (style !== 'moto' && style !== 'tractor') {
    for (const sx of [-1, 1]) {
      const mirrorGeo = new THREE.SphereGeometry(R * 0.11, 10, 8);
      mirrorGeo.scale(0.6, 1, 1.15);
      pb.part('paint', mirrorGeo, sx * (W * 0.52), y0 + H * (style === 'truck' ? 0.6 : 0.46), L * (style === 'truck' ? 0.24 : 0.26));
      pb.part(dark, new THREE.BoxGeometry(W * 0.04, R * 0.12, R * 0.08), sx * (W * 0.47), y0 + H * (style === 'truck' ? 0.56 : 0.42), L * (style === 'truck' ? 0.24 : 0.26));
    }
  } else if (style === 'moto') {
    for (const sx of [-1, 1]) {
      pb.part(dark, new THREE.BoxGeometry(W * 0.05, R * 0.1, R * 0.14), sx * (W * 0.42), y0 + H * 0.78, L * 0.28);
      pb.part('paint', new THREE.SphereGeometry(R * 0.08, 8, 6), sx * (W * 0.5), y0 + H * 0.78, L * 0.28);
    }
  }

  // Parrilla frontal
  if (style !== 'bocho' && style !== 'moto' && style !== 'tractor' && style !== 'sports') {
    const grillH = style === 'truck' ? H * 0.3 : H * 0.14;
    pb.part(dark, new THREE.BoxGeometry(W * 0.5, grillH, 0.05), 0, y0 + (style === 'truck' ? H * 0.5 : H * 0.3), half - 0.03);
    for (let i = 0; i < 4; i++) {
      pb.part(chrome, new THREE.BoxGeometry(W * 0.46, grillH * 0.08, 0.05), 0, y0 + (style === 'truck' ? H * 0.46 + i * H * 0.07 : H * 0.28 + i * H * 0.035), half - 0.055);
    }
  }

  // Defensas esculpidas (perfil extruido rotado sobre el ancho)
  if (style !== 'moto' && style !== 'tractor') {
    const fb = baseShape();
    fb.moveTo(-W * 0.46, 0);
    fb.quadraticCurveTo(0, R * 0.3, W * 0.46, 0);
    fb.lineTo(W * 0.46, -R * 0.08);
    fb.quadraticCurveTo(0, R * 0.16, -W * 0.46, -R * 0.08);
    fb.closePath();
    const frontB = extrudeProfile(fb, 0.1, 0.02);
    pb.part(style === 'truck' ? chrome : dark, frontB, 0, y0 + 0.01, half + 0.02, 0, Math.PI / 2, 0);
    const rearB = frontB.clone();
    pb.part(style === 'truck' ? chrome : dark, rearB, 0, y0 + 0.01, -half - 0.02, 0, Math.PI / 2, 0);
  }

  // Escapes cromados
  if (style === 'sports' || style === 'moto') {
    for (const sx of [-1, 1]) {
      pb.part(chrome, new THREE.CylinderGeometry(R * 0.09, R * 0.1, R * 0.3, 12).rotateX(Math.PI / 2),
        sx * W * 0.3, y0 + H * 0.05, -half + 0.08);
    }
  } else if (style === 'truck' || style === 'tractor') {
    pb.part(chrome, new THREE.CylinderGeometry(R * 0.1, R * 0.13, H * 0.55, 12), W * 0.3, y0 + H * 0.42, -L * 0.2);
  } else {
    pb.part(chrome, new THREE.CylinderGeometry(R * 0.08, R * 0.09, R * 0.26, 12).rotateX(Math.PI / 2),
      W * 0.28, y0 + H * 0.05, -half + 0.06);
  }

  // Aleron del deportivo
  if (style === 'sports') {
    const wing = baseShape();
    wing.moveTo(-W * 0.3, 0);
    wing.quadraticCurveTo(-W * 0.3, -R * 0.28, -W * 0.05, -R * 0.28);
    wing.quadraticCurveTo(0, -R * 0.3, W * 0.05, -R * 0.28);
    wing.quadraticCurveTo(W * 0.3, -R * 0.28, W * 0.3, 0);
    wing.quadraticCurveTo(0, R * 0.06, -W * 0.3, 0);
    wing.closePath();
    pb.part('paint2', extrudeProfile(wing, L * 0.34, 0.02), 0, y0 + H * 0.6, -L * 0.32, 0, Math.PI / 2, 0);
    for (const sx of [-1, 1]) {
      pb.part(dark, new THREE.BoxGeometry(0.06, R * 0.22, L * 0.1), sx * W * 0.3, y0 + H * 0.48, -L * 0.32);
    }
  }

  // Aleron, toma de aire y franjas de carreras del Mustang GT
  if (style === 'mustang') {
    for (const sx of [-1, 1]) {
      pb.part('paint2', new THREE.BoxGeometry(W * 0.095, 0.03, L * 0.34), sx * W * 0.12, y0 + H * 0.55, L * 0.29);
      pb.part('paint2', new THREE.BoxGeometry(W * 0.095, 0.03, L * 0.24), sx * W * 0.12, y0 + H * 0.89, -L * 0.03);
    }
    pb.part(dark, new THREE.BoxGeometry(W * 0.34, H * 0.075, L * 0.16), 0, y0 + H * 0.57, L * 0.28);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.84, 0.055, L * 0.09), 0, y0 + H * 0.68, -half + 0.16);
    for (const sx of [-1, 1]) {
      pb.part(dark, new THREE.BoxGeometry(0.06, H * 0.12, 0.1), sx * W * 0.32, y0 + H * 0.61, -half + 0.16);
      pb.part(chrome, new THREE.CylinderGeometry(0.055, 0.06, 0.24, 10).rotateX(Math.PI / 2), sx * W * 0.28, y0 + 0.08, -half + 0.04);
    }
  }

  // Detalles de Grand i10 (parrilla deportiva + alerón superior hatchback)
  if (style === 'grandi10') {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.78, 0.06, 0.18), 0, y0 + H * 0.88, -L * 0.36);
    pb.part(dark, new THREE.BoxGeometry(W * 0.56, H * 0.16, 0.06), 0, y0 + H * 0.24, half - 0.02);
  }

  // Accesorios de pickup
  if (style === 'pickup') {
    for (const sx of [-1, 1]) {
      pb.part('paint2', new THREE.BoxGeometry(W * 0.06, H * 0.07, L * 0.34), sx * W * 0.43, y0 + H * 0.45, -L * 0.31);
    }
    pb.part(dark, new THREE.BoxGeometry(W * 0.82, H * 0.03, L * 0.3), 0, y0 + H * 0.41, -L * 0.31);
  }

  // Accesorios de camion
  if (style === 'truck') {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.86, H * 0.04, L * 0.2), 0, y0 + H * 0.98, -L * 0.1);
    pb.part(chrome, new THREE.CylinderGeometry(R * 0.07, R * 0.1, H * 0.6, 12), -W * 0.36, y0 + H * 0.4, -L * 0.2);
  }

  // Accesorios de moto
  if (style === 'moto') {
    for (const sx of [-1, 1]) {
      pb.part(chrome, new THREE.CylinderGeometry(0.025, 0.03, H * 0.72, 10), sx * W * 0.16, y0 + H * 0.52, L * 0.3);
      pb.part(dark, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10).rotateZ(Math.PI / 2), sx * W * 0.16, y0 + H * 0.86, L * 0.3);
    }
    const bar = new THREE.TorusGeometry(W * 0.3, 0.03, 8, 16, Math.PI);
    pb.part(chrome, bar, 0, y0 + H * 0.88, L * 0.29, Math.PI / 2, 0, 0);
    pb.part(dark, new THREE.BoxGeometry(W * 0.26, 0.16, 0.4), 0, y0 + H * 0.24, -L * 0.04);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.3, 0.09, L * 0.3), 0, y0 + H * 0.58, -L * 0.12);
    for (const z of [frontZ, rearZ]) {
      pb.part(dark, new THREE.CylinderGeometry(R * 0.3, R * 0.3, W * 0.1, 20).rotateZ(Math.PI / 2), 0, y0 + H * 0.02, z);
    }
  }
}

// ---------------------------------------------------------------------------
// Ensamblaje del vehiculo
// ---------------------------------------------------------------------------

const HW_KEYS = {
  sports: [[-0.5, 0.42], [-0.3, 0.48], [0, 0.5], [0.35, 0.5], [0.5, 0.36]],
  mustang: [[-0.5, 0.46], [-0.25, 0.50], [0.2, 0.50], [0.46, 0.47], [0.5, 0.43]],
  grandi10: [[-0.5, 0.45], [-0.28, 0.49], [0.25, 0.49], [0.5, 0.42]],
  sedan: [[-0.5, 0.44], [-0.3, 0.49], [0.3, 0.5], [0.5, 0.42]],
  pickup: [[-0.5, 0.47], [0.2, 0.5], [0.5, 0.46]],
  bocho: [[-0.5, 0.42], [-0.15, 0.49], [0.2, 0.49], [0.5, 0.4]],
  truck: [[-0.5, 0.48], [0.5, 0.48]],
  tractor: [[-0.5, 0.46], [0.1, 0.5], [0.5, 0.44]]
};

const SWEEP_EXP = { sports: 1.15, mustang: 1.45, grandi10: 1.38, sedan: 1.35, pickup: 1.6, bocho: 1.05, truck: 1.9, tractor: 1.3 };

function makeHw(style, L, W, archs) {
  const keys = HW_KEYS[style] || HW_KEYS.sedan;
  return (x) => {
    const xr = x / L;
    let a = keys[0];
    let b = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (xr >= keys[i][0] && xr <= keys[i + 1][0]) {
        a = keys[i];
        b = keys[i + 1];
        break;
      }
    }
    const span = (b[0] - a[0]) || 1;
    let v = a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (xr - a[0]) / span));
    for (const ar of archs) {
      const dx = (x - ar.x) / (ar.r * 1.6);
      v += 0.035 * Math.exp(-dx * dx);
    }
    return v * W;
  };
}

export function createVehicle(THREEArg, params = {}) {
  const p = {
    length: 4.2,
    width: 1.9,
    height: 1.4,
    wheelRadius: 0.45,
    wheelWidth: 0.35,
    color: '#ff5533',
    accentColor: '#222222',
    rimId: 'sport',
    bodyStyle: 'sports',
    seed: 1234,
    turbo: false,
    turboLevel: 1,
    ...params
  };
  const L = Math.max(1.5, Number.isFinite(Number(p.length)) ? Number(p.length) : 4.2);
  const W = Math.max(0.9, Number.isFinite(Number(p.width)) ? Number(p.width) : 1.9);
  const H = Math.max(0.8, Number.isFinite(Number(p.height)) ? Number(p.height) : 1.4);
  const R = Math.max(0.2, Number.isFinite(Number(p.wheelRadius)) ? Number(p.wheelRadius) : 0.45);
  const WW = Math.max(0.18, Number.isFinite(Number(p.wheelWidth)) ? Number(p.wheelWidth) : 0.35);
  const rawStyle = p.bodyStyle === 'nimfuzz' ? 'avioneta' : p.bodyStyle;
  const style = BODY_STYLES.includes(rawStyle) ? rawStyle : 'sports';
  const safeColor = typeof p.color === 'string' && /^#?[0-9a-f]{3,8}$/i.test(p.color) ? p.color : '#d8d8d8';
  const safeAccent = typeof p.accentColor === 'string' && /^#?[0-9a-f]{3,8}$/i.test(p.accentColor) ? p.accentColor : '#222222';

  const paintPrimary = paintMaterial(safeColor);
  const paintSecondary = paintMaterial(safeAccent, 0.7);
  const glassMat = glassMaterial();
  const safeRimCol = typeof p.rimColor === 'string' && /^#?[0-9a-f]{3,8}$/i.test(p.rimColor)
    ? p.rimColor
    : (p.rimId === 'gold' ? '#d4af37' : '#b8c0c8');
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: safeRimCol,
    metalness: safeRimCol === '#1e222b' ? 0.35 : (p.rimId === 'gold' ? 0.72 : 0.62),
    roughness: safeRimCol === '#1e222b' ? 0.62 : 0.3
  });
  rimMaterial._rubber = rubberMaterial();

  const vehicle = new THREE.Group();
  vehicle.name = 'vehicle_' + style;
  const body = new THREE.Group(); body.name = 'body';
  const accent = new THREE.Group(); accent.name = 'accent';
  const glass = new THREE.Group(); glass.name = 'glass';
  const lights = new THREE.Group(); lights.name = 'lights';
  vehicle.add(body, accent, glass, lights);

  const axles = {
    truck: { track: W * 0.47, base: L * 0.66, frontR: R, rearR: R },
    bocho: { track: W * 0.46, base: L * 0.55, frontR: R, rearR: R },
    sports: { track: W * 0.52, base: L * 0.66, frontR: R, rearR: R },
    mustang: { track: W * 0.52, base: L * 0.64, frontR: R, rearR: R },
    grandi10: { track: W * 0.49, base: L * 0.64, frontR: R, rearR: R },
    sedan: { track: W * 0.5, base: L * 0.62, frontR: R, rearR: R },
    pickup: { track: W * 0.52, base: L * 0.63, frontR: R, rearR: R },
    tractor: { track: W * 0.54, base: L * 0.56, frontR: Number.isFinite(Number(p.frontWheelRadius)) ? Number(p.frontWheelRadius) : R * 0.68, rearR: Number.isFinite(Number(p.rearWheelRadius)) ? Number(p.rearWheelRadius) : R * 1.22 },
    moto: { track: 0, base: L * 0.72, frontR: R, rearR: R },
    atv4x4: { track: W * 0.48, base: L * 0.66, frontR: R, rearR: R * 1.04 },
    avioneta: { track: W * 0.4, base: L * 0.72, frontR: R, rearR: R },
    jetski: { track: 0, base: L * 0.78, frontR: R, rearR: R }
  };
  const axle = axles[style];
  const frontZ = axle.base / 2;
  const rearZ = -axle.base / 2;
  const y0 = R * 0.34;
  const half = L / 2;
  const archRf = Math.min(Math.max(axle.frontR, axle.rearR) * 1.26, (half - frontZ) * 0.92, Math.max(1, (frontZ - rearZ) * 0.46));
  const archRr = Math.min(axle.rearR * 1.26, (rearZ + half) * 0.92, Math.max(1, (frontZ - rearZ) * 0.46));

  const pb = new PartsBuilder({
    paint: body,
    paint2: accent,
    glass,
    chrome: body,
    dark: body,
    head: lights,
    tail: lights
  });
  const headMat = headMaterial();
  const tailMat = tailMaterial(p.taillightColor || '#ff2424');
  pb.mat('paint', paintPrimary);
  pb.mat('paint2', paintSecondary);
  pb.mat('glass', glassMat);
  pb.mat('chrome', chromeMaterial());
  pb.mat('dark', darkMaterial());
  pb.mat('head', headMat);
  pb.mat('tail', tailMat);

  const wheels = [];
  const makeWheel = (parent, name, x, z, radius, isFront, side, width) => {
    const wheel = createWheelGroup(parent, name, x, z, radius, width, isFront, side, p.rimId, rimMaterial,
      style === 'tractor' || style === 'pickup' || style === 'truck' || style === 'atv4x4' ? 'offroad' : 'road');
    wheels.push(wheel);
    return wheel;
  };

  let turboFx = null;
  let trailer = null;
  let trailerTailMat = null;
  let propRef = null;
  let planeY = 0;

  if (style === 'truck') {
    // ---- TRÁILER REAL DE CARRETERA: Tractocamión americano + Semirremolque articulado ----
    const chY = R * 1.05;
    pb.part('dark', new THREE.BoxGeometry(W * 0.56, 0.28, L * 0.94), 0, chY, -0.05);
    const hoodL = L * 0.36;
    const hoodZ = half - hoodL * 0.5 - 0.15;
    pb.part('paint', new THREE.BoxGeometry(W * 0.68, H * 0.44, hoodL), 0, chY + H * 0.25, hoodZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.70, 0.14, hoodL * 0.94), 0, chY + H * 0.26, hoodZ);
    for (const sx of [-1, 1]) {
      pb.part('paint', new THREE.BoxGeometry(W * 0.22, H * 0.22, R * 2.3), sx * W * 0.42, chY + H * 0.12, frontZ);
      pb.part('head', new THREE.BoxGeometry(0.28, 0.16, 0.06), sx * W * 0.41, chY + H * 0.14, half - 0.1);
      pb.part('chrome', new THREE.BoxGeometry(0.32, 0.20, 0.04), sx * W * 0.41, chY + H * 0.14, half - 0.13);
    }
    pb.part('chrome', new THREE.BoxGeometry(W * 0.64, H * 0.42, 0.12), 0, chY + H * 0.25, half - 0.11);
    pb.part('dark', new THREE.BoxGeometry(W * 0.54, H * 0.34, 0.14), 0, chY + H * 0.25, half - 0.1);
    for (let i = -3; i <= 3; i++) {
      pb.part('chrome', new THREE.BoxGeometry(0.055, H * 0.35, 0.16), i * (W * 0.072), chY + H * 0.25, half - 0.08);
    }
    pb.part('chrome', new THREE.BoxGeometry(W * 0.98, 0.36, 0.26), 0, chY - 0.04, half + 0.02);
    const cabL = L * 0.34;
    const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.48;
    pb.part('paint', new THREE.BoxGeometry(W * 0.92, H * 0.78, cabL), 0, chY + H * 0.44, cabZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.95, 0.22, cabL * 0.96), 0, chY + H * 0.28, cabZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.86, H * 0.22, cabL * 0.62), 0, chY + H * 0.92, cabZ - cabL * 0.14, -0.24, 0, 0);
    pb.part('glass', new THREE.BoxGeometry(W * 0.82, H * 0.28, 0.08), 0, chY + H * 0.62, cabZ + cabL * 0.5 + 0.01);
    pb.part('glass', new THREE.BoxGeometry(W * 0.94, H * 0.24, cabL * 0.46), 0, chY + H * 0.62, cabZ + cabL * 0.14);
    pb.part('chrome', new THREE.BoxGeometry(W * 0.90, 0.11, 0.26), 0, chY + H * 0.79, cabZ + cabL * 0.56, 0.22, 0, 0);
    for (let i = -2; i <= 2; i++) {
      pb.part('head', new THREE.BoxGeometry(0.11, 0.07, 0.08), i * 0.32, chY + H * 0.86, cabZ + cabL * 0.48);
    }
    for (const sx of [-1, 1]) {
      pb.part('chrome', new THREE.CylinderGeometry(0.085, 0.095, H * 0.98, 12), sx * W * 0.50, chY + H * 0.52, cabZ - cabL * 0.42);
      pb.part('chrome', new THREE.CylinderGeometry(0.28, 0.28, L * 0.26, 14).rotateX(Math.PI / 2), sx * W * 0.44, chY - 0.02, cabZ + 0.1);
      pb.part('chrome', new THREE.BoxGeometry(0.07, 0.44, 0.16), sx * W * 0.58, chY + H * 0.60, cabZ + cabL * 0.35);
      pb.part('dark', new THREE.BoxGeometry(0.24, 0.04, 0.04), sx * W * 0.50, chY + H * 0.72, cabZ + cabL * 0.35);
      pb.part('dark', new THREE.BoxGeometry(0.24, 0.04, 0.04), sx * W * 0.50, chY + H * 0.48, cabZ + cabL * 0.35);
    }
    pb.part('dark', new THREE.CylinderGeometry(0.55, 0.58, 0.16, 16), 0, chY + 0.20, rearZ + 0.55);
    addCustomTaillights(pb, style, { L, W, H: H * 0.7, R, y0: chY - 0.2, half }, p.taillightShape || 'tribar');
  } else if (style === 'atv4x4') {
    // ---- MOTO 4x4 / CUATRIMOTO DE DUNAS ----
    const chY = R * 1.18;
    pb.part('dark', new THREE.BoxGeometry(W * 0.52, 0.22, L * 0.74), 0, chY, 0);
    pb.part('paint', new THREE.BoxGeometry(W * 0.68, 0.26, L * 0.76), 0, chY + 0.20, 0.04);
    for (const sx of [-1, 1]) {
      pb.part('paint', new THREE.BoxGeometry(W * 0.32, 0.10, R * 1.5), sx * W * 0.42, chY + 0.26, frontZ - 0.04, 0.12, 0, 0);
      pb.part('paint', new THREE.BoxGeometry(W * 0.34, 0.10, R * 1.55), sx * W * 0.43, chY + 0.28, rearZ + 0.04, -0.1, 0, 0);
      pb.part('chrome', new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), sx * W * 0.34, chY + 0.02, frontZ, 0, 0, sx * 0.3);
      pb.part('chrome', new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), sx * W * 0.34, chY + 0.02, rearZ, 0, 0, sx * 0.26);
    }
    pb.part('paint2', new THREE.BoxGeometry(W * 0.38, 0.18, L * 0.36), 0, chY + 0.40, -L * 0.10);
    pb.part('paint', new THREE.BoxGeometry(W * 0.42, 0.22, L * 0.24), 0, chY + 0.42, L * 0.18);
    pb.part('dark', new THREE.BoxGeometry(W * 0.62, 0.08, L * 0.22), 0, chY + 0.36, -L * 0.34);
    pb.part('chrome', new THREE.BoxGeometry(W * 0.66, 0.24, 0.08), 0, chY + 0.22, half - 0.04);
    pb.part('chrome', new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), 0, chY + 0.56, L * 0.22, -0.25, 0, 0);
    pb.part('chrome', new THREE.CylinderGeometry(0.026, 0.026, W * 0.62, 8).rotateZ(Math.PI / 2), 0, chY + 0.74, L * 0.18);
    for (const sx of [-1, 1]) {
      pb.part('head', new THREE.BoxGeometry(0.18, 0.11, 0.07), sx * W * 0.18, chY + 0.36, half - 0.06);
    }
    addCustomTaillights(pb, 'atv4x4', { L, W, H, R, y0: chY - 0.32, half }, p.taillightShape || 'bar');
  } else if (style !== 'moto' && style !== 'avioneta' && style !== 'jetski') {
    const archs = [
      { x: frontZ, yBase: y0, r: archRf },
      { x: rearZ, yBase: y0, r: archRr }
    ];
    const hwFn = makeHw(style, L, W, archs);
    const topPoly = resamplePoly(samplePath(profileCmds(style, { L, W, H, R, y0, half })), 80);
    const hull = bodySweep(topPoly, hwFn, {
      exp: SWEEP_EXP[style] || 1.35,
      shoulder: 1.4,
      yBottom: y0,
      archs
    });
    pb.part('paint', hull, 0, 0, 0);
    const floorGeo = new THREE.ShapeGeometry(floorShape(topPoly, hwFn), 8);
    floorGeo.rotateX(Math.PI / 2);
    pb.part('dark', floorGeo, 0, y0 - 0.04, 0);
    cabinGlass(pb, style, { L, W, H, R, y0, half });
  } else if (style === 'moto') {
    pb.part('paint', extrudeProfile(motoShape({ L, W, H, R, y0, half }), W * 0.42, 0.045), 0, 0, 0);
    pb.part('paint2', extrudeProfile(motoShape({ L: L * 0.5, W, H: H * 0.55, R, y0, half: L * 0.25 }), W * 0.36, 0.04), 0, y0 + H * 0.3, -L * 0.12);
    const mw = baseShape();
    mw.moveTo(L * 0.24, y0 + H * 0.72);
    mw.lineTo(L * 0.32, y0 + H * 0.92);
    mw.lineTo(L * 0.3, y0 + H * 0.96);
    mw.lineTo(L * 0.24, y0 + H * 0.78);
    mw.closePath();
    pb.part('glass', extrudeProfile(mw, W * 0.36, 0.02), 0, 0, 0);
  }

  const fenderWheels = [];
  if (style === 'moto') {
    fenderWheels.push(
      { x: 0, z: frontZ, radius: R, width: WW },
      { x: 0, z: rearZ, radius: R, width: WW }
    );
  } else if (style === 'tractor') {
    fenderWheels.push(
      { x: -axle.track, z: frontZ, radius: axle.frontR, width: WW },
      { x: axle.track, z: frontZ, radius: axle.frontR, width: WW },
      { x: -axle.track, z: rearZ, radius: axle.rearR, width: WW * 1.5 },
      { x: axle.track, z: rearZ, radius: axle.rearR, width: WW * 1.5 }
    );
  } else if (style !== 'avioneta' && style !== 'jetski' && style !== 'truck' && style !== 'atv4x4') {
    fenderWheels.push(
      { x: -axle.track, z: frontZ, radius: axle.frontR, width: WW },
      { x: axle.track, z: frontZ, radius: axle.frontR, width: WW },
      { x: -axle.track, z: rearZ, radius: axle.rearR, width: WW * 1.1 },
      { x: axle.track, z: rearZ, radius: axle.rearR, width: WW * 1.1 }
    );
  }
  addFenderSet(pb, fenderWheels);

  if (style !== 'avioneta' && style !== 'jetski' && style !== 'truck' && style !== 'atv4x4') {
    addAccessories(pb, style, { L, W, H, R, y0, half, frontZ, rearZ }, { taillightShape: p.taillightShape });
  }

  // Proporciones heroicas: rake ligero y suspension baja
  const rake = style === 'tractor' ? 0.006 : 0.015;
  for (const g of [body, accent, glass, lights]) g.rotation.x = rake;

  if (style === 'truck') {
    // Caja / Semirremolque articulado real de tráiler (7.6 m con doble eje trasero tándem)
    const boxL = 7.6;
    const boxW = W * 1.02;
    const boxH = H * 1.02;
    const boxY = R * 2.0 + boxH * 0.5;
    const tb = new PartsBuilder({ paint: body, paint2: accent, dark: body, chrome: body, tail: lights, head: lights });
    trailerTailMat = tailMaterial(p.taillightColor || '#ff2424');
    tb.mat('paint', paintSecondary);
    tb.mat('paint2', paintPrimary);
    tb.mat('dark', darkMaterial());
    tb.mat('chrome', chromeMaterial());
    tb.mat('tail', trailerTailMat);
    tb.mat('head', headMat);
    tb.part('paint', new THREE.BoxGeometry(boxW, boxH, boxL), 0, boxY, -boxL * 0.42);
    tb.part('paint2', new THREE.BoxGeometry(boxW + 0.04, boxH * 0.24, boxL * 0.96), 0, boxY - boxH * 0.05, -boxL * 0.42);
    tb.part('dark', new THREE.BoxGeometry(boxW * 0.72, 0.26, boxL * 0.92), 0, R * 1.85, -boxL * 0.42);
    tb.part('chrome', new THREE.BoxGeometry(boxW * 0.94, 0.16, 0.14), 0, R * 1.15, -boxL * 0.91);
    for (const sx of [-1, 1]) {
      tb.part('chrome', new THREE.BoxGeometry(0.06, 0.12, boxL * 0.46), sx * boxW * 0.48, R * 1.25, -boxL * 0.36);
      tb.part('head', new THREE.BoxGeometry(0.08, 0.08, 0.14), sx * boxW * 0.49, boxY + boxH * 0.44, -boxL * 0.02);
      tb.part('tail', new THREE.BoxGeometry(0.08, 0.08, 0.14), sx * boxW * 0.49, boxY + boxH * 0.44, -boxL * 0.88);
    }
    addCustomTaillights(tb, 'truck', { L: boxL, W: boxW, H: boxH * 0.65, R, y0: R * 1.2, half: boxL * 0.92 }, p.taillightShape || 'tribar');
    trailer = new THREE.Group();
    trailer.name = 'trailer';
    trailer.position.set(0, 0, rearZ + 0.55);
    vehicle.add(trailer);
    const trailerMeshes = tb.build();
    trailerMeshes.forEach(m => trailer.add(m));
    const trailerWheels = [];
    for (const tz of [-boxL * 0.68, -boxL * 0.82]) {
      for (const sx of [-1, 1]) {
        trailerWheels.push(createWheelGroup(trailer, 'semiWheel_' + tz + '_' + sx, sx * axle.track, tz, R * 0.96, WW * 1.15, false, sx < 0 ? 'left' : 'right', p.rimId, rimMaterial, 'offroad'));
      }
    }
    trailer.userData.wheels = trailerWheels;
  }

  if (style === 'tractor') {
    const tb = new PartsBuilder({ paint2: accent, dark: body, chrome: body, tail: lights });
    trailerTailMat = tailMaterial(p.taillightColor || '#ff2424');
    tb.mat('paint2', paintSecondary);
    tb.mat('dark', darkMaterial());
    tb.mat('chrome', chromeMaterial());
    tb.mat('tail', trailerTailMat);
    const bedShape = baseShape();
    const bedL = L * 0.82;
    const bedY = axle.rearR * 0.62;
    bedShape.moveTo(-bedL / 2, bedY + 0.05);
    bedShape.lineTo(-bedL / 2, bedY + H * 0.3);
    bedShape.lineTo(bedL / 2, bedY + H * 0.3);
    bedShape.lineTo(bedL / 2, bedY + 0.05);
    bedShape.closePath();
    tb.part('paint2', extrudeProfile(bedShape, W * 0.94, 0.04), 0, 0, 0);
    tb.part('dark', new THREE.BoxGeometry(W * 0.98, H * 0.05, bedL * 0.94), 0, bedY + H * 0.31, 0);
    tb.part('chrome', new THREE.CylinderGeometry(0.05, 0.05, W * 0.9, 10).rotateZ(Math.PI / 2), 0, bedY + 0.12, bedL / 2 + 0.4);
    trailer = new THREE.Group();
    trailer.name = 'trailer';
    trailer.position.set(0, 0, -L * 0.58);
    vehicle.add(trailer);
    const trailerMeshes = tb.build();
    trailerMeshes.forEach(m => trailer.add(m));
    const trailerWheels = [];
    for (const sx of [-1, 1]) {
      trailerWheels.push(createWheelGroup(trailer, 'trailerWheel' + (sx < 0 ? 'L' : 'R'), sx * axle.track, -L * 0.5, axle.rearR * 0.82, WW, false, sx < 0 ? 'left' : 'right', p.rimId, rimMaterial, 'offroad'));
    }
    trailer.userData.wheels = trailerWheels;
  }

  if (style === 'moto') {
    makeWheel(vehicle, 'wheelF', 0, frontZ, R, true, 'center', WW);
    makeWheel(vehicle, 'wheelR', 0, rearZ, R, false, 'center', WW * 1.12);
  } else if (style === 'avioneta') {
    // ---- Avioneta epica 1 plaza: fuselaje torneado, cabina, ala, cola, helice y tren de aterrizaje
    planeY = R * 2 + H * 0.4;
    const fusR = H * 0.26;
    const fusPts = [];
    const FN = 40;
    for (let i = 0; i <= FN; i++) {
      const t = i / FN;
      let r;
      if (t < 0.12) r = fusR * (0.55 + (t / 0.12) * 0.3);
      else if (t < 0.35) r = fusR * (0.85 + ((t - 0.12) / 0.23) * 0.15);
      else if (t < 0.72) r = fusR;
      else if (t < 0.92) r = fusR * (1 - ((t - 0.72) / 0.2) * 0.55);
      else r = fusR * (0.45 - ((t - 0.92) / 0.08) * 0.25);
      fusPts.push(new THREE.Vector2(Math.max(0.02, r), -L * 0.5 + L * t));
    }
    pb.part('paint', new THREE.LatheGeometry(fusPts, 24), 0, planeY, 0, Math.PI / 2, 0, 0);
    // Cabina de cristal
    const canopy = new THREE.SphereGeometry(H * 0.3, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
    pb.part('glass', canopy, 0, planeY + H * 0.05, L * 0.02);
    // Ala principal con perfil aerodinamico
    const chord = L * 0.36;
    const thick = H * 0.075;
    const wing = baseShape();
    wing.moveTo(-chord / 2, -thick * 0.25);
    wing.quadraticCurveTo(0, thick * 0.55, chord / 2, 0);
    wing.quadraticCurveTo(0, -thick * 0.28, -chord / 2, -thick * 0.25);
    wing.closePath();
    pb.part('paint', extrudeProfile(wing, W * 0.92, thick * 0.14), 0, planeY + H * 0.12, 0);
    for (const sx of [-1, 1]) {
      pb.part('paint2', new THREE.BoxGeometry(W * 0.07, thick * 1.35, chord * 0.62), sx * W * 0.42, planeY + H * 0.12, 0);
    }
    // Estabilizador vertical y horizontal
    const finShape = baseShape();
    finShape.moveTo(-L * 0.05, planeY + H * 0.1);
    finShape.lineTo(L * 0.06, planeY + H * 0.1);
    finShape.lineTo(-L * 0.04, planeY + H * 0.58);
    finShape.closePath();
    pb.part('paint2', extrudeProfile(finShape, W * 0.045, 0.02), 0, 0, -L * 0.44);
    const stabShape = baseShape();
    stabShape.moveTo(-L * 0.1, planeY + H * 0.1);
    stabShape.quadraticCurveTo(0, planeY + H * 0.18, L * 0.1, planeY + H * 0.1);
    stabShape.lineTo(L * 0.06, planeY + H * 0.04);
    stabShape.quadraticCurveTo(0, planeY + H * 0.12, -L * 0.06, planeY + H * 0.04);
    stabShape.closePath();
    pb.part('paint', extrudeProfile(stabShape, W * 0.3, 0.02), 0, 0, -L * 0.44);
    // Nariz cromada + helice animada
    const noseZ = L * 0.5 + H * 0.05;
    pb.part('chrome', new THREE.CylinderGeometry(H * 0.05, H * 0.12, H * 0.16, 18).rotateX(Math.PI / 2), 0, planeY, noseZ);
    propRef = new THREE.Group();
    propRef.name = 'propeller';
    propRef.position.set(0, planeY, noseZ + H * 0.06);
    const bladeMat = darkMaterial();
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(H * 0.05, H * 0.66, H * 0.03), bladeMat);
      blade.position.y = H * 0.3;
      blade.rotation.z = (i / 3) * Math.PI * 2;
      propRef.add(blade);
    }
    vehicle.add(propRef);
    // Tren de aterrizaje (2 ruedas principales + patin de cola)
    const gearX = Math.max(0.34, W * 0.085);
    const gearZ = -L * 0.06;
    for (const sx of [-1, 1]) {
      pb.part('chrome', new THREE.CylinderGeometry(0.022, 0.022, R * 2.2, 8), sx * gearX, R * 1.45, gearZ);
      makeWheel(vehicle, 'wheel' + (sx < 0 ? 'L' : 'R'), sx * gearX, gearZ, R, false, sx < 0 ? 'left' : 'right', WW);
    }
    pb.part('chrome', new THREE.CylinderGeometry(0.02, 0.02, R * 1.1, 8), 0, R * 0.85, -L * 0.44);
    makeWheel(vehicle, 'wheelT', 0, -L * 0.44, R * 0.62, false, 'center', WW);
  } else if (style === 'jetski') {
    // ---- Moto acuatica epica: casco en V, asiento, manubrio y tobera
    const hull = baseShape();
    hull.moveTo(-half + 0.05, y0 + 0.12);
    hull.lineTo(half * 0.55, y0 + 0.15);
    hull.quadraticCurveTo(half * 0.8, y0 + 0.42, half * 0.62, y0 + 0.55);
    hull.quadraticCurveTo(half * 0.25, y0 + H * 0.92, L * 0.02, y0 + H * 0.66);
    hull.quadraticCurveTo(-L * 0.18, y0 + H * 0.7, -half * 0.6, y0 + H * 0.62);
    hull.lineTo(-half + 0.05, y0 + H * 0.45);
    hull.lineTo(-half + 0.05, y0 + 0.12);
    hull.closePath();
    pb.part('paint', extrudeProfile(hull, W * 0.9, 0.05), 0, 0, 0);
    // Franja de cubierta
    pb.part('paint2', new THREE.BoxGeometry(W * 0.94, H * 0.08, L * 0.3), 0, y0 + H * 0.52, L * 0.1);
    // Asiento 1 plaza
    const seatShape = baseShape();
    seatShape.moveTo(-L * 0.08, y0 + H * 0.55);
    seatShape.lineTo(L * 0.1, y0 + H * 0.55);
    seatShape.lineTo(L * 0.09, y0 + H * 0.85);
    seatShape.lineTo(-L * 0.06, y0 + H * 0.85);
    seatShape.closePath();
    pb.part('paint2', extrudeProfile(seatShape, W * 0.42, 0.04), 0, 0, -L * 0.02);
    // Manubrio
    pb.part('chrome', new THREE.TorusGeometry(H * 0.15, 0.02, 8, 20, Math.PI), 0, y0 + H * 0.88, L * 0.12, -0.5, 0, 0);
    pb.part('chrome', new THREE.CylinderGeometry(0.02, 0.02, H * 0.32, 8), 0, y0 + H * 0.76, L * 0.12, 0.15, 0, 0);
    // Tobera trasera y luces
    pb.part('dark', new THREE.CylinderGeometry(H * 0.1, H * 0.12, H * 0.16, 16).rotateX(Math.PI / 2), 0, y0 + H * 0.3, -half + 0.02);
    pb.part('tail', new THREE.BoxGeometry(W * 0.3, 0.05, 0.04), 0, y0 + H * 0.5, -half + 0.04);
    pb.part('head', new THREE.SphereGeometry(H * 0.07, 12, 10), 0, y0 + H * 0.42, half - 0.05);
  } else if (style === 'truck') {
    // Tractocamión real de 3 ejes (6 llantas): eje delantero + tándem motriz doble trasero
    makeWheel(vehicle, 'wheelFL', -axle.track, frontZ, axle.frontR, true, 'left', WW);
    makeWheel(vehicle, 'wheelFR', axle.track, frontZ, axle.frontR, true, 'right', WW);
    makeWheel(vehicle, 'wheelRL1', -axle.track, rearZ + 0.88, axle.rearR, false, 'left', WW * 1.25);
    makeWheel(vehicle, 'wheelRR1', axle.track, rearZ + 0.88, axle.rearR, false, 'right', WW * 1.25);
    makeWheel(vehicle, 'wheelRL2', -axle.track, rearZ - 0.35, axle.rearR, false, 'left', WW * 1.25);
    makeWheel(vehicle, 'wheelRR2', axle.track, rearZ - 0.35, axle.rearR, false, 'right', WW * 1.25);
  } else {
    const rearWidth = style === 'tractor' ? WW * 1.5 : (style === 'atv4x4' ? WW * 1.2 : WW * 1.1);
    makeWheel(vehicle, 'wheelFL', -axle.track, frontZ, axle.frontR, true, 'left', WW);
    makeWheel(vehicle, 'wheelFR', axle.track, frontZ, axle.frontR, true, 'right', WW);
    makeWheel(vehicle, 'wheelRL', -axle.track, rearZ, axle.rearR, false, 'left', rearWidth);
    makeWheel(vehicle, 'wheelRR', axle.track, rearZ, axle.rearR, false, 'right', rearWidth);
  }

  pb.build();

  // Haz real de los faros (solo se activa en el vehiculo que conduces y de noche)
  const headBeam = new THREE.SpotLight(0xfff2cc, 0, 58, 0.62, 0.5, 1.25);
  headBeam.position.set(0, y0 + H * 0.4, half * 0.92);
  headBeam.target.position.set(0, y0 + H * 0.05, half + 16);
  headBeam.castShadow = false;
  headBeam.visible = false;
  vehicle.add(headBeam, headBeam.target);

  const lightMaterials = { head: headMat, tail: tailMat, trailerTail: trailerTailMat };
  const setLights = (night, brake, active) => {
    const n = !!night;
    const b = !!brake;
    headMat.emissiveIntensity = n ? 1.7 : 0.0;
    const tailI = b ? 2.7 : (n ? 0.9 : 0.12);
    tailMat.emissiveIntensity = tailI;
    if (trailerTailMat) trailerTailMat.emissiveIntensity = tailI;
    const beamOn = n && !!active;
    headBeam.visible = beamOn;
    headBeam.intensity = beamOn ? 30 : 0;
  };
  setLights(false, false, false);

  if (p.turbo) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff4400, emissiveIntensity: 1.4, roughness: 0.3 })
    );
    flame.rotation.x = Math.PI / 2;
    flame.position.set(style === 'moto' ? 0 : (style === 'avioneta' || style === 'jetski') ? 0 : W * 0.32, R + 0.18, -L * 0.5);
    flame.visible = false;
    accent.add(flame);
    turboFx = { flame };
  }

  const hitMeshes = [];
  body.traverse(child => { if (child.isMesh) hitMeshes.push(child); });
  accent.traverse(child => { if (child.isMesh && child !== (turboFx && turboFx.flame)) hitMeshes.push(child); });
  glass.traverse(child => { if (child.isMesh) hitMeshes.push(child); });
  lights.traverse(child => { if (child.isMesh) hitMeshes.push(child); });

  // LOD: a distancia solo se dibuja la silueta pintada + cristales.
  // Así 15 coches aparcados no cuestan 15x40 draw calls.
  const lodFull = [];
  const lodProxy = [];
  vehicle.traverse(child => {
    if (!child.isMesh) return;
    if (turboFx && child === turboFx.flame) return;
    lodFull.push(child);
    if (child.userData.partKey === 'paint' || child.userData.partKey === 'glass') lodProxy.push(child);
  });
  if (!lodProxy.length) lodProxy.push(...lodFull.slice(0, 2));

  vehicle.userData = {
    wheels,
    trailer,
    paintMaterials: { primary: paintPrimary, secondary: paintSecondary },
    rimMaterial,
    params: p,
    bodyStyle: style,
    rimId: p.rimId,
    hitMeshes,
    lod: { full: lodFull, proxy: lodProxy },
    turboFx,
    headBeam,
    lightMaterials,
    setLights,
    flight: style === 'avioneta',
    water: style === 'jetski',
    seat: style === 'moto'
      ? { x: 0, y: R + H * 0.46, z: -L * 0.08, scale: 0.78 }
      : style === 'atv4x4'
        ? { x: 0, y: R * 1.18 + 0.48, z: -L * 0.08, scale: 0.82 }
      : style === 'avioneta'
        ? { x: 0, y: planeY + H * 0.28, z: -L * 0.1, scale: 0.8 }
        : style === 'jetski'
          ? { x: 0, y: y0 + H * 0.95, z: -L * 0.04, scale: 0.78 }
          : null,
    camera: style === 'moto'
      ? { x: 0, y: R + H * 0.82, z: -L * 0.02 }
      : style === 'atv4x4'
        ? { x: 0, y: R * 1.18 + 0.95, z: -L * 0.02 }
      : style === 'avioneta'
        ? { x: 0, y: planeY + H * 0.50, z: L * 0.08 }
        : style === 'jetski'
          ? { x: 0, y: y0 + H * 1.0, z: -L * 0.02 }
          : { x: 0, y: y0 + H * 0.95, z: half * 0.9 },
    update: (dt, motion = {}) => {
      const speed = motion.speed || 0;
      const steer = motion.steer || 0;
      const turbo = !!motion.turbo;
      for (const wheel of wheels) {
        wheel.spinPivot.rotation.x -= (speed * dt) / Math.max(0.15, wheel.radius);
        if (wheel.isFront) wheel.steerPivot.rotation.y = steer * 0.55;
      }
      if (trailer) {
        for (const wheel of trailer.userData.wheels || []) {
          wheel.spinPivot.rotation.x -= (speed * dt) / Math.max(0.15, wheel.radius);
        }
        trailer.rotation.y += (-steer * 0.55 - trailer.rotation.y) * Math.min(1, dt * 4);
      }
      if (style === 'moto') {
        const lean = -steer * Math.min(1, Math.abs(speed) / 8) * 0.32;
        body.rotation.z = lean;
        accent.rotation.z = lean;
        glass.rotation.z = lean;
      } else if (style === 'avioneta') {
        const t = performance.now() * 0.001;
        const lean = -steer * Math.min(1, Math.abs(speed) / 10) * 0.4;
        body.rotation.z = lean;
        accent.rotation.z = lean;
        glass.rotation.z = lean;
        const wob = Math.sin(t * 2.6) * 0.02;
        body.position.y = wob;
        accent.position.y = wob;
        glass.position.y = wob;
        if (propRef) propRef.rotation.z += dt * (9 + Math.abs(speed) * 1.1);
      } else if (style === 'jetski') {
        const t = performance.now() * 0.001;
        const lean = -steer * Math.min(1, Math.abs(speed) / 9) * 0.16;
        body.rotation.z = lean;
        accent.rotation.z = lean;
        glass.rotation.z = lean;
        body.position.y = Math.sin(t * 3.0) * 0.03;
        accent.position.y = Math.sin(t * 3.0 + 0.5) * 0.03;
        glass.position.y = Math.sin(t * 3.0) * 0.03;
      }
      if (turboFx) {
        turboFx.flame.visible = turbo && speed > 1;
        const pulse = 0.8 + Math.sin(performance.now() * 0.02) * 0.18;
        turboFx.flame.scale.set(pulse, turbo ? 1.15 : 0.4, pulse);
      }
      vehicle.userData.turboActive = turbo;
    }
  };

  vehicle.traverse(child => {
    if (child.isMesh) {
      // Solo la silueta proyecta sombra: evita duplicar decenas de draw calls
      // de ruedas, cristales y detalles en el shadow map.
      child.castShadow = lodProxy.includes(child);
      child.receiveShadow = true;
    }
  });
  return vehicle;
}
