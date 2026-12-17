// vehicleFactory.js - Fábrica 3D Low-Poly Detallada para los 60 vehículos de Hikland.
// Cada arquetipo (Pick Up 4×4, Trophy Truck Baja 1000, Monster Truck, Autobús Escolar,
// Camiones de Transporte, Tráiler, Buggy, SUV, Moto, ATV, Muscle, Deportivo, Bocho, Sedán,
// Hatchback, Tractor, Moto Acuática y Avioneta) cuenta con geometría fiel a su nombre,
// bajo conteo de triángulos (2k-5k tris) y suspensión animable para saltos y rebotes en dunas.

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
  '#111111', '#f8f9fa', '#f5b700', '#166534'
];
const BODY_STYLES = [
  'grandi10', 'bocho', 'sedan', 'moto', 'atv4x4', 'pickup', 'tractor',
  'jetski', 'mustang', 'sports', 'truck', 'avioneta',
  'trophy', 'monster', 'schoolbus', 'cargo_truck', 'bus_coach', 'buggy', 'suv'
];

export function getRimCatalog() { return [...RIM_IDS]; }
export function getRimColors() { return RIM_COLORS.map(c => ({ ...c })); }
export function getTaillightShapes() { return TAILLIGHT_SHAPES.map(s => ({ ...s })); }
export function getTaillightColors() { return TAILLIGHT_COLORS.map(c => ({ ...c })); }
export function getPaintSwatches() { return [...PAINT_SWATCHES]; }
export function getVehicleTypes() { return [...BODY_STYLES]; }

// ---------------------------------------------------------------------------
// Materiales PBR ligeros
// ---------------------------------------------------------------------------
function paintMaterial(color, roughness = 0.36, metalness = 0.34) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
}
function glassMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0x0f2030, roughness: 0.10, metalness: 0.25, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
}
function chromeMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.24, metalness: 0.72, side: THREE.DoubleSide });
}
function darkMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0x191b20, roughness: 0.72, metalness: 0.28, side: THREE.DoubleSide });
}
function rubberMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.96, metalness: 0.04 });
}
function headMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe9a0, emissiveIntensity: 1.0, roughness: 0.22, side: THREE.DoubleSide });
}
function tailMaterial(hex = '#ff2424') {
  const safe = typeof hex === 'string' && /^#?[0-9a-f]{3,8}$/i.test(hex) ? hex : '#ff2424';
  const col = new THREE.Color(safe);
  const em = col.clone().multiplyScalar(0.82);
  return new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.95, roughness: 0.25, side: THREE.DoubleSide });
}
function shockMaterial(hex = '#38d9ff') {
  const safe = typeof hex === 'string' && /^#?[0-9a-f]{3,8}$/i.test(hex) ? hex : '#38d9ff';
  return new THREE.MeshStandardMaterial({ color: safe, roughness: 0.28, metalness: 0.55 });
}

// ---------------------------------------------------------------------------
// Helpers geométricos low-poly (rápidos, nítidos y ligeros)
// ---------------------------------------------------------------------------
const PROFILE_TO_WORLD = new THREE.Matrix4().set(
  0, 0, 1, 0,
  0, 1, 0, 0,
  1, 0, 0, 0,
  0, 0, 0, 1
);

function extrudeProfile(shape, width, bevel = 0.03) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 1,
    steps: 1,
    curveSegments: 10
  });
  geo.applyMatrix4(PROFILE_TO_WORLD);
  geo.translate(-width / 2, 0, 0);
  return geo;
}

function baseShape() {
  const shape = new THREE.Shape();
  shape.curveSegments = 10;
  return shape;
}

function trapezoidBox(wBot, wTop, h, lBot, lTop, topShiftZ = 0) {
  // Caja trapezoidal low-poly (ideal para cabinas, cofres inclinados, salpicaderas)
  const g = new THREE.BoxGeometry(1, 1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const isTop = y > 0;
    const w = isTop ? wTop : wBot;
    const l = isTop ? lTop : lBot;
    pos.setXYZ(i, x * w, y * h, z * l + (isTop ? topShiftZ : 0));
  }
  g.computeVertexNormals();
  return g;
}

function tireGeometry(radius, width, kind = 'road') {
  const w2 = width / 2;
  const offroad = kind === 'offroad' || kind === 'monster';
  const segs = kind === 'monster' ? 20 : 18;
  const N = offroad ? 10 : 8;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const ax = -w2 + 2 * w2 * t;
    const u = Math.abs(ax) / w2;
    let r = radius * (1 - 0.08 * u * u);
    if (u > 0.78) {
      const k = (u - 0.78) / 0.22;
      r += radius * 0.11 * k * k;
    }
    if (u < 0.65 && offroad) {
      r += radius * (kind === 'monster' ? 0.065 : 0.04) * Math.sin(t * Math.PI * 5);
    }
    pts.push(new THREE.Vector2(Math.max(radius * 0.35, r), ax));
  }
  const geo = new THREE.LatheGeometry(pts, segs);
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
  tube(key, x1, y1, z1, x2, y2, z2, r = 0.04, segs = 6) {
    const a = new THREE.Vector3(x1, y1, z1);
    const b = new THREE.Vector3(x2, y2, z2);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const cyl = new THREE.CylinderGeometry(r, r, len, segs);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    cyl.applyMatrix4(m);
    const bucket = this.buckets.get(key);
    if (bucket) bucket.push(cyl);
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
// Rines 3D low-poly detallados
// ---------------------------------------------------------------------------
function barrel(r, w, push, lip = 0.70) {
  const pts = [
    new THREE.Vector2(r * 0.34, -w * 0.48),
    new THREE.Vector2(r * lip, -w * 0.42),
    new THREE.Vector2(r * lip, w * 0.42),
    new THREE.Vector2(r * 0.34, w * 0.48)
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.rotateZ(Math.PI / 2);
  push(geo);
}
function pushHub(r, w, push, hubR) {
  push(new THREE.CylinderGeometry(r * hubR, r * hubR, w * 1.05, 8).rotateZ(Math.PI / 2));
}
function bolts(r, w, push, count, radius = 0) {
  const rr = radius || r * 0.52;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    push(new THREE.CylinderGeometry(r * 0.045, r * 0.045, w * 1.12, 5).rotateZ(Math.PI / 2),
      0, Math.cos(a) * rr, Math.sin(a) * rr);
  }
}

const RIM_BUILDERS = {
  steel(rim, r, w, push) {
    barrel(r, w, push, 0.72);
    push(new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.34, 14).rotateZ(Math.PI / 2));
    bolts(r, w, push, 6, r * 0.46);
    pushHub(r, w, push, 0.22);
  },
  sport(rim, r, w, push) {
    barrel(r, w, push, 0.72);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      push(new THREE.BoxGeometry(w * 0.34, r * 1.24, r * 0.14), 0, 0, 0, a, 0, 0);
    }
    bolts(r, w, push, 5, r * 0.36);
    pushHub(r, w, push, 0.16);
  },
  offroad(rim, r, w, push) {
    barrel(r, w, push, 0.74);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      push(new THREE.BoxGeometry(w * 0.46, r * 1.26, r * 0.18), 0, 0, 0, a, 0, 0);
    }
    push(new THREE.TorusGeometry(r * 0.68, w * 0.12, 6, 14).rotateY(Math.PI / 2));
    bolts(r, w, push, 8, r * 0.64);
    pushHub(r, w, push, 0.22);
  },
  racing(rim, r, w, push) {
    barrel(r, w, push, 0.68);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      push(new THREE.BoxGeometry(w * 0.22, r * 1.26, r * 0.10), 0, 0, 0, a, 0, 0);
    }
    pushHub(r, w, push, 0.15);
  },
  retro(rim, r, w, push) {
    barrel(r, w, push, 0.72);
    push(new THREE.SphereGeometry(r * 0.44, 10, 6).scale(0.55, 1, 1));
    push(new THREE.TorusGeometry(r * 0.70, w * 0.10, 6, 14).rotateY(Math.PI / 2));
  },
  gold(rim, r, w, push) {
    barrel(r, w, push, 0.74);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      for (const da of [-0.08, 0.08]) {
        push(new THREE.BoxGeometry(w * 0.32, r * 1.26, r * 0.11), 0, 0, 0, da + a, 0, 0);
      }
    }
    push(new THREE.TorusGeometry(r * 0.72, w * 0.09, 6, 14).rotateY(Math.PI / 2));
    pushHub(r, w, push, 0.15);
  }
};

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
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}

function createWheelGroup(parent, name, x, z, radius, width, isFront, side, rimId, rimMaterial, tireKind = 'road') {
  const steerPivot = new THREE.Group();
  steerPivot.name = name;
  steerPivot.position.set(x, radius, z);
  parent.add(steerPivot);
  const spinPivot = new THREE.Group();
  steerPivot.add(spinPivot);
  const tire = new THREE.Mesh(tireGeometry(radius, width, tireKind), rimMaterial._rubber || rubberMaterial());
  tire.castShadow = false;
  tire.receiveShadow = true;
  spinPivot.add(tire);
  const rim = createRim(THREE, rimId, { radius, width, material: rimMaterial });
  spinPivot.add(rim);
  return { name, group: steerPivot, steerPivot, spinPivot, tire, rim, isFront, side, radius, width, baseY: radius, scale: spinPivot.scale };
}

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
  } else if (!ud.params.rimColor) {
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
        if (child.material && child.material !== ud.rimMaterial) child.material.dispose();
      });
    }
    const newRim = createRim(THREE, rimId, { radius: wheel.radius, width: wheel.width, material: ud.rimMaterial });
    wheel.spinPivot.add(newRim);
    wheel.rim = newRim;
  }
  ud.params.rimId = rimId;
  ud.rimId = rimId;
}

// ---------------------------------------------------------------------------
// Luces traseras personalizables + accesorios comunes
// ---------------------------------------------------------------------------
function addCustomTaillights(pb, style, d, shapeId = 'classic') {
  const { W, H, R, tailY, zBack } = d;
  const housingZ = zBack + 0.025;
  const isNarrow = style === 'moto';
  const spanX = isNarrow ? 0 : (style === 'atv4x4' ? W * 0.26 : W * 0.36);

  if (shapeId === 'bar') {
    const bw = isNarrow ? W * 0.30 : W * 0.76;
    pb.part('dark', new THREE.BoxGeometry(bw + 0.06, 0.13, 0.05), 0, tailY, housingZ);
    pb.part('tail', new THREE.BoxGeometry(bw, 0.085, 0.05), 0, tailY, zBack);
    return;
  }
  if (shapeId === 'round') {
    const r = Math.min(0.11, Math.max(0.055, H * 0.055));
    if (isNarrow) {
      pb.part('tail', new THREE.CylinderGeometry(r, r, 0.05, 10).rotateX(Math.PI / 2), 0, tailY, zBack);
    } else {
      for (const sx of [-1, 1]) {
        pb.part('dark', new THREE.BoxGeometry(r * 4.4, r * 2.4, 0.04), sx * spanX, tailY, housingZ);
        pb.part('tail', new THREE.CylinderGeometry(r, r, 0.05, 10).rotateX(Math.PI / 2), sx * (spanX - r * 1.05), tailY, zBack);
        pb.part('tail', new THREE.CylinderGeometry(r, r, 0.05, 10).rotateX(Math.PI / 2), sx * (spanX + r * 1.05), tailY, zBack);
      }
    }
    return;
  }
  if (shapeId === 'tribar') {
    const barH = Math.min(0.24, Math.max(0.13, H * 0.11));
    const barW = Math.min(0.06, Math.max(0.032, W * 0.026));
    if (isNarrow) {
      for (const ox of [-0.05, 0, 0.05]) pb.part('tail', new THREE.BoxGeometry(barW, barH, 0.05), ox, tailY, zBack);
    } else {
      for (const sx of [-1, 1]) {
        pb.part('dark', new THREE.BoxGeometry(barW * 5.6, barH + 0.04, 0.045), sx * spanX, tailY, housingZ);
        for (const k of [-1, 0, 1]) pb.part('tail', new THREE.BoxGeometry(barW, barH, 0.055), sx * spanX + k * (barW * 1.65), tailY, zBack);
      }
    }
    return;
  }
  if (shapeId === 'diamond') {
    const sz = Math.min(0.18, Math.max(0.10, H * 0.08));
    if (isNarrow) {
      pb.part('tail', new THREE.OctahedronGeometry(sz * 0.65, 0), 0, tailY, zBack);
    } else {
      for (const sx of [-1, 1]) {
        pb.part('dark', new THREE.BoxGeometry(sz * 1.85, sz * 1.35, 0.04), sx * spanX, tailY, housingZ);
        pb.part('tail', new THREE.BoxGeometry(sz, sz, 0.055), sx * spanX, tailY, zBack, 0, 0, Math.PI / 4);
      }
    }
    return;
  }
  if (isNarrow) {
    pb.part('tail', new THREE.BoxGeometry(W * 0.24, 0.09, 0.05), 0, tailY, zBack);
  } else {
    for (const sx of [-1, 1]) {
      pb.part('dark', new THREE.BoxGeometry(W * 0.20, 0.16, 0.045), sx * spanX, tailY, housingZ);
      pb.part('tail', new THREE.BoxGeometry(W * 0.16, 0.12, 0.055), sx * spanX, tailY, zBack);
    }
  }
}

function addFenderFlares(pb, wheelPositions, R, W, matKey = 'dark', thick = 0.09) {
  for (const wp of wheelPositions) {
    const sx = wp.x >= 0 ? 1 : -1;
    const archR = wp.r * 1.16;
    const arch = new THREE.TorusGeometry(archR, thick, 5, 10, Math.PI * 1.02);
    arch.rotateY(Math.PI / 2);
    pb.part(matKey, arch, sx * (W * 0.50), wp.y, wp.z);
  }
}

function addLightbar(pb, y, z, width) {
  pb.part('dark', new THREE.BoxGeometry(width, 0.09, 0.11), 0, y, z);
  pb.part('head', new THREE.BoxGeometry(width * 0.90, 0.06, 0.05), 0, y, z + 0.05);
  for (const sx of [-1, 1]) {
    pb.part('dark', new THREE.BoxGeometry(0.05, 0.12, 0.08), sx * width * 0.45, y - 0.07, z);
  }
}

function addDuneFlag(pb, x, yBase, z) {
  pb.part('chrome', new THREE.CylinderGeometry(0.014, 0.018, 1.45, 5), x, yBase + 0.72, z);
  pb.part('tail', new THREE.BoxGeometry(0.02, 0.22, 0.34), x, yBase + 1.32, z - 0.16);
}

function addPoliceOrSirenBar(pb, y, z, width, amberOnly = false) {
  pb.part('dark', new THREE.BoxGeometry(width, 0.08, 0.22), 0, y, z);
  if (amberOnly) {
    pb.part('head', new THREE.BoxGeometry(width * 0.86, 0.11, 0.18), 0, y + 0.06, z);
  } else {
    pb.part('tail', new THREE.BoxGeometry(width * 0.40, 0.11, 0.18), -width * 0.24, y + 0.06, z);
    pb.part('head', new THREE.BoxGeometry(width * 0.16, 0.10, 0.18), 0, y + 0.06, z);
    pb.part('shock', new THREE.BoxGeometry(width * 0.40, 0.11, 0.18), width * 0.24, y + 0.06, z);
  }
}

function addSideMirrors(pb, W, y, z) {
  for (const sx of [-1, 1]) {
    pb.part('dark', new THREE.BoxGeometry(0.14, 0.04, 0.05), sx * (W * 0.48 + 0.05), y, z);
    pb.part('paint', new THREE.BoxGeometry(0.12, 0.13, 0.10), sx * (W * 0.48 + 0.13), y + 0.02, z - 0.02);
  }
}

function addBlower(pb, y, z) {
  pb.part('chrome', new THREE.BoxGeometry(0.46, 0.24, 0.56), 0, y + 0.12, z);
  pb.part('dark', new THREE.BoxGeometry(0.40, 0.12, 0.44), 0, y + 0.26, z + 0.04);
  for (const ox of [-0.11, 0, 0.11]) {
    pb.part('tail', new THREE.CylinderGeometry(0.042, 0.042, 0.05, 8).rotateX(Math.PI / 2), ox, y + 0.26, z + 0.27);
  }
}

// ===========================================================================
// CONSTRUCTORES LOW-POLY DETALLADOS POR ARQUETIPO
// ===========================================================================

// 1) PICK UP 4x4 REAL (chasis elevado, cabina cuadrada con pilares y CAJA ABIERTA REAL)
function buildPickup(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const crew = kit.cabType === 'crew';
  const chY = R * 1.18;
  const bodyH = H * 0.40;
  const cabH = H * 0.44;
  const beltY = chY + bodyH;
  const hoodL = L * 0.30;
  const cabL = crew ? L * 0.36 : L * 0.25;
  const bedL = L - hoodL - cabL - 0.18;

  const hoodZ = half - hoodL * 0.5 - 0.06;
  const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.5;
  const bedZ = cabZ - cabL * 0.5 - bedL * 0.5 - 0.02;

  // Chasis / largueros visibles + placa protectora frontal (skid plate)
  pb.part('dark', new THREE.BoxGeometry(W * 0.58, 0.18, L * 0.90), 0, chY - 0.06, 0);
  pb.part('chrome', new THREE.BoxGeometry(W * 0.56, 0.22, 0.34), 0, chY - 0.08, half - 0.20, -0.45, 0, 0);

  // Cofre musculoso + parrilla frontal + faros
  pb.part('paint', new THREE.BoxGeometry(W * 0.96, bodyH, hoodL), 0, chY + bodyH * 0.5, hoodZ);
  pb.part('paint', trapezoidBox(W * 0.92, W * 0.78, 0.11, hoodL * 0.96, hoodL * 0.84), 0, beltY + 0.05, hoodZ - 0.02);
  pb.part('dark', new THREE.BoxGeometry(W * 0.58, bodyH * 0.62, 0.08), 0, chY + bodyH * 0.54, half - 0.05);
  for (let i = -1; i <= 1; i++) {
    pb.part('chrome', new THREE.BoxGeometry(W * 0.54, 0.045, 0.10), 0, chY + bodyH * 0.54 + i * 0.11, half - 0.04);
  }
  for (const sx of [-1, 1]) {
    pb.part('head', new THREE.BoxGeometry(W * 0.17, bodyH * 0.34, 0.08), sx * W * 0.37, chY + bodyH * 0.62, half - 0.05);
    pb.part('chrome', new THREE.BoxGeometry(W * 0.19, bodyH * 0.38, 0.05), sx * W * 0.37, chY + bodyH * 0.62, half - 0.07);
  }

  // Cabina cuadrada real (cuerpo inferior + techo + parabrisas inclinado + ventanas con pilares)
  pb.part('paint', new THREE.BoxGeometry(W * 0.96, bodyH, cabL + 0.04), 0, chY + bodyH * 0.5, cabZ);
  if (kit.twoTone) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.98, bodyH * 0.38, L * 0.92), 0, chY + bodyH * 0.44, 0);
  }
  const roofY = beltY + cabH;
  pb.part('paint', new THREE.BoxGeometry(W * 0.86, 0.09, cabL * 0.82), 0, roofY, cabZ - 0.06);
  // Parabrisas y bloque de cristal interior
  pb.part('glass', trapezoidBox(W * 0.90, W * 0.82, cabH * 0.92, cabL * 0.96, cabL * 0.78, -0.06), 0, beltY + cabH * 0.48, cabZ);
  // Pilares A, B (en crew) y C
  for (const sx of [-1, 1]) {
    pb.tube('paint', sx * W * 0.45, beltY, cabZ + cabL * 0.48, sx * W * 0.41, roofY, cabZ + cabL * 0.34, 0.045, 6);
    pb.tube('paint', sx * W * 0.45, beltY, cabZ - cabL * 0.46, sx * W * 0.41, roofY, cabZ - cabL * 0.44, 0.055, 6);
    if (crew) pb.tube('paint', sx * W * 0.45, beltY, cabZ + 0.04, sx * W * 0.41, roofY, cabZ + 0.02, 0.045, 6);
  }

  // CAJA TRASERA ABIERTA REAL (piso acanalado, paredes laterales izquierda/derecha, pared frontal y compuerta trasera)
  const wallT = 0.13;
  const bedFloorY = chY + bodyH * 0.34;
  pb.part('dark', new THREE.BoxGeometry(W * 0.90, 0.10, bedL), 0, bedFloorY, bedZ);
  // Pared frontal de caja
  pb.part('paint', new THREE.BoxGeometry(W * 0.94, bodyH * 0.72, wallT), 0, bedFloorY + bodyH * 0.34, bedZ + bedL * 0.5 - wallT * 0.5);
  // Paredes laterales de caja (izquierda y derecha)
  for (const sx of [-1, 1]) {
    pb.part('paint', new THREE.BoxGeometry(wallT, bodyH, bedL), sx * (W * 0.48 - wallT * 0.5), chY + bodyH * 0.5, bedZ);
    pb.part('dark', new THREE.BoxGeometry(wallT + 0.03, 0.06, bedL + 0.02), sx * (W * 0.48 - wallT * 0.5), beltY + 0.02, bedZ);
    // Paso de rueda dentro de la caja
    pb.part('dark', new THREE.BoxGeometry(0.24, 0.24, R * 1.4), sx * (W * 0.48 - wallT - 0.10), bedFloorY + 0.14, rearZ);
  }
  // Compuerta trasera
  pb.part('paint', new THREE.BoxGeometry(W * 0.94, bodyH, wallT), 0, chY + bodyH * 0.5, -half + wallT * 0.5 + 0.04);
  pb.part('dark', new THREE.BoxGeometry(0.28, 0.07, 0.05), 0, beltY - 0.12, -half + 0.02);

  // Defensas frontal y trasera + tumbaburros opcional
  const bumpMat = kit.chromeBumpers ? 'chrome' : 'dark';
  pb.part(bumpMat, new THREE.BoxGeometry(W * 1.02, 0.22, 0.24), 0, chY + 0.04, half + 0.04);
  pb.part(bumpMat, new THREE.BoxGeometry(W * 1.00, 0.20, 0.22), 0, chY + 0.04, -half - 0.02);
  if (kit.bullbar) {
    pb.part('dark', new THREE.BoxGeometry(W * 0.66, 0.07, 0.08), 0, chY + 0.46, half + 0.12);
    for (const sx of [-1, 1]) {
      pb.tube('dark', sx * W * 0.28, chY + 0.06, half + 0.12, sx * W * 0.30, chY + 0.48, half + 0.12, 0.04, 6);
    }
  }
  // Barra antivuelco trasera en la caja + faros LED
  if (kit.rollbar) {
    const rbZ = bedZ + bedL * 0.36;
    for (const sx of [-1, 1]) {
      pb.tube('dark', sx * W * 0.40, beltY, rbZ, sx * W * 0.36, roofY + 0.08, rbZ, 0.048, 6);
      pb.tube('dark', sx * W * 0.36, roofY + 0.04, rbZ, sx * W * 0.40, beltY, bedZ - bedL * 0.22, 0.04, 6);
    }
    pb.tube('dark', -W * 0.36, roofY + 0.08, rbZ, W * 0.36, roofY + 0.08, rbZ, 0.048, 6);
    if (kit.lightbar) addLightbar(pb, roofY + 0.18, rbZ + 0.04, W * 0.64);
  } else if (kit.lightbar) {
    addLightbar(pb, roofY + 0.12, cabZ + cabL * 0.24, W * 0.66);
  }
  // Estribos laterales + suspensión visible
  if (kit.steps) {
    for (const sx of [-1, 1]) {
      pb.part('dark', new THREE.BoxGeometry(0.18, 0.07, cabL * 1.15), sx * (W * 0.52), chY - 0.10, cabZ);
    }
  }
  if (kit.spareInBed) {
    const sp = new THREE.CylinderGeometry(R * 0.85, R * 0.85, 0.32, 14).rotateZ(Math.PI / 2);
    pb.part('dark', sp, 0, bedFloorY + R * 0.58, bedZ - 0.06, 0, Math.PI / 2, 0.45);
  }
  // Amortiguadores 4x4 visibles
  for (const sx of [-1, 1]) {
    pb.tube('shock', sx * W * 0.36, R * 0.85, frontZ, sx * W * 0.30, chY + 0.12, frontZ, 0.04, 6);
    pb.tube('shock', sx * W * 0.36, R * 0.85, rearZ, sx * W * 0.30, chY + 0.12, rearZ, 0.04, 6);
  }
  addSideMirrors(pb, W, beltY + 0.16, cabZ + cabL * 0.30);
  addFenderFlares(pb, [
    { x: -W * 0.5, y: R * 0.98, z: frontZ, r: R }, { x: W * 0.5, y: R * 0.98, z: frontZ, r: R },
    { x: -W * 0.5, y: R * 0.98, z: rearZ, r: R }, { x: W * 0.5, y: R * 0.98, z: rearZ, r: R }
  ], R, W, 'dark', kit.wideFenders ? 0.14 : 0.09);
  pb.part('chrome', new THREE.CylinderGeometry(0.055, 0.06, 0.28, 8).rotateX(Math.PI / 2), W * 0.34, chY - 0.06, -half + 0.02);
  addCustomTaillights(pb, 'pickup', { W, H, R, tailY: chY + bodyH * 0.52, zBack: -half + 0.02 }, d.tailShape);
}

// 2) TROPHY TRUCK BAJA 1000 (salpicaderas anchas, suspensión larga expuesta, jaula trasera con 2 refacciones)
function buildTrophy(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 1.24;
  const bodyH = H * 0.34;
  const cabH = H * 0.38;
  const beltY = chY + bodyH;
  const roofY = beltY + cabH;

  // Chasis tubular inferior + enorme skid plate delantero de aluminio
  pb.part('dark', new THREE.BoxGeometry(W * 0.52, 0.20, L * 0.88), 0, chY - 0.06, 0);
  pb.part('chrome', new THREE.BoxGeometry(W * 0.60, 0.30, 0.58), 0, chY - 0.10, half - 0.26, -0.58, 0, 0);
  pb.tube('dark', -W * 0.44, chY + 0.10, half + 0.08, W * 0.44, chY + 0.10, half + 0.08, 0.055, 6);
  pb.tube('dark', -W * 0.36, chY + 0.34, half + 0.12, W * 0.36, chY + 0.34, half + 0.12, 0.045, 6);

  // Brazos de suspensión largos (A-arms) y amortiguadores coilover/bypass de color expuestos
  for (const sx of [-1, 1]) {
    pb.tube('dark', sx * W * 0.20, chY - 0.08, frontZ, sx * W * 0.46, R * 0.92, frontZ, 0.05, 6);
    pb.tube('dark', sx * W * 0.22, chY + 0.10, frontZ, sx * W * 0.44, R * 1.06, frontZ, 0.042, 6);
    pb.tube('shock', sx * W * 0.38, R * 0.98, frontZ - 0.06, sx * W * 0.28, beltY + 0.14, frontZ - 0.04, 0.055, 7);
    pb.tube('chrome', sx * W * 0.34, R * 0.98, frontZ + 0.07, sx * W * 0.26, beltY + 0.10, frontZ + 0.06, 0.038, 6);
    // Brazos trailing arms traseros + amortiguadores largos
    pb.tube('dark', sx * W * 0.24, chY - 0.12, 0.0, sx * W * 0.42, R * 0.92, rearZ, 0.055, 6);
    pb.tube('shock', sx * W * 0.36, R * 1.02, rearZ + 0.10, sx * W * 0.28, roofY - 0.10, rearZ + 0.28, 0.06, 7);
  }

  // Cofre ancho agresivo con salpicaderas cortadas (bulge fenders)
  const hoodL = L * 0.34;
  const hoodZ = half - hoodL * 0.5 - 0.06;
  pb.part('paint', new THREE.BoxGeometry(W * 0.86, bodyH * 0.85, hoodL), 0, chY + bodyH * 0.48, hoodZ);
  pb.part('paint2', new THREE.BoxGeometry(W * 0.50, 0.09, hoodL * 0.72), 0, beltY + 0.02, hoodZ - 0.04);
  for (const sx of [-1, 1]) {
    // Salpicaderas ensanchadas de fibra de vidrio
    pb.part('paint', trapezoidBox(0.32, 0.20, 0.24, hoodL * 0.92, hoodL * 0.76), sx * W * 0.43, chY + bodyH * 0.78, hoodZ + 0.02);
    pb.part('paint', trapezoidBox(0.32, 0.22, 0.34, L * 0.38, L * 0.32), sx * W * 0.43, chY + bodyH * 0.72, rearZ - 0.06);
  }
  // Parrilla + faros LED Baja
  pb.part('dark', new THREE.BoxGeometry(W * 0.58, bodyH * 0.54, 0.08), 0, chY + bodyH * 0.50, half - 0.05);
  for (const sx of [-1, 1]) {
    pb.part('head', new THREE.BoxGeometry(W * 0.16, 0.14, 0.08), sx * W * 0.33, chY + bodyH * 0.56, half - 0.04);
  }

  // Cabina baja de competencia con parabrisas y red lateral
  const cabL = L * 0.26;
  const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.48;
  pb.part('paint', new THREE.BoxGeometry(W * 0.84, bodyH, cabL), 0, chY + bodyH * 0.5, cabZ);
  pb.part('paint2', new THREE.BoxGeometry(W * 0.80, 0.08, cabL * 0.88), 0, roofY, cabZ - 0.04);
  pb.part('glass', trapezoidBox(W * 0.78, W * 0.72, cabH * 0.94, cabL * 0.94, cabL * 0.74, -0.08), 0, beltY + cabH * 0.46, cabZ);
  for (const sx of [-1, 1]) {
    pb.tube('paint', sx * W * 0.40, beltY, cabZ + cabL * 0.45, sx * W * 0.37, roofY, cabZ + cabL * 0.28, 0.045, 6);
    pb.tube('paint', sx * W * 0.40, beltY, cabZ - cabL * 0.45, sx * W * 0.37, roofY, cabZ - cabL * 0.42, 0.05, 6);
    // Toma de aire lateral / escape lateral
    pb.part('chrome', new THREE.CylinderGeometry(0.055, 0.055, 0.45, 7).rotateZ(Math.PI / 2), sx * W * 0.42, chY + 0.05, cabZ - 0.25);
  }

  // JAULA TUBULAR TRASERA EXPUESTA + 1 o 2 LLANTAS DE REFACCIÓN INCLINADAS
  const bedZ0 = cabZ - cabL * 0.48;
  const bedZ1 = -half + 0.18;
  for (const sx of [-1, 1]) {
    pb.tube('dark', sx * W * 0.36, roofY, bedZ0, sx * W * 0.34, beltY + 0.08, bedZ1, 0.048, 6);
    pb.tube('dark', sx * W * 0.38, beltY, bedZ0, sx * W * 0.36, beltY, bedZ1, 0.045, 6);
    pb.tube('dark', sx * W * 0.34, beltY, rearZ, sx * W * 0.34, roofY - 0.12, rearZ + 0.35, 0.042, 6);
  }
  pb.tube('dark', -W * 0.35, roofY - 0.14, rearZ + 0.35, W * 0.35, roofY - 0.14, rearZ + 0.35, 0.045, 6);
  pb.tube('dark', -W * 0.36, beltY + 0.08, bedZ1, W * 0.36, beltY + 0.08, bedZ1, 0.045, 6);
  // Radiador trasero con ventiladores
  pb.part('chrome', new THREE.BoxGeometry(W * 0.56, 0.38, 0.12), 0, beltY + 0.34, bedZ0 - 0.25, -0.35, 0, 0);

  // Refacciones reales inclinadas en la cola (icónico Baja 1000!)
  const spareCount = kit.spareTires === 1 ? 1 : 2;
  const spareGeo = tireGeometry(R * 0.86, d.WW * 0.82, 'offroad');
  spareGeo.rotateZ(Math.PI / 2);
  if (spareCount === 2) {
    for (const sx of [-1, 1]) {
      pb.part('dark', spareGeo, sx * W * 0.20, chY + R * 0.62, rearZ - 0.28, 0.42, 0, 0);
      pb.part('chrome', new THREE.CylinderGeometry(R * 0.42, R * 0.42, d.WW * 0.86, 10), sx * W * 0.20, chY + R * 0.62, rearZ - 0.28, 0.42, 0, 0);
    }
  } else {
    pb.part('dark', spareGeo, 0, chY + R * 0.62, rearZ - 0.24, 0.42, 0, 0);
    pb.part('chrome', new THREE.CylinderGeometry(R * 0.42, R * 0.42, d.WW * 0.86, 10), 0, chY + R * 0.62, rearZ - 0.24, 0.42, 0, 0);
  }

  // Barra LED en techo + barra frontal opcional + banderín de dunas
  if (kit.lightbar) addLightbar(pb, roofY + 0.10, cabZ + cabL * 0.32, W * 0.66);
  if (kit.doubleLightbar) addLightbar(pb, chY + 0.44, half + 0.10, W * 0.52);
  if (kit.duneFlag) addDuneFlag(pb, -W * 0.36, beltY + 0.08, bedZ1);

  // Luces LED traseras en la barra superior de la jaula
  addCustomTaillights(pb, 'trophy', { W: W * 0.86, H, R, tailY: roofY - 0.08, zBack: bedZ0 - 0.08 }, d.tailShape);
}

// 3) MONSTER TRUCK (jaula tubular colosal, ejes rígidos, 4 amortiguadores gigantes, cuerpo elevado + blower)
function buildMonster(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const frameY = R * 1.48; // Muy elevado por encima de los ejes!
  const bodyBaseY = frameY + 0.28;

  // Ejes rígidos masivos + diferenciales centrales + 4-link + 4 amortiguadores gigantes de color
  for (const az of [frontZ, rearZ]) {
    pb.part('dark', new THREE.CylinderGeometry(0.11, 0.11, W * 0.86, 8).rotateZ(Math.PI / 2), 0, R, az);
    pb.part('chrome', new THREE.SphereGeometry(0.22, 8, 6), 0, R, az);
    for (const sx of [-1, 1]) {
      pb.tube('shock', sx * W * 0.26, R + 0.08, az, sx * W * 0.22, frameY + 0.22, az * 0.85, 0.085, 7);
      pb.tube('chrome', sx * W * 0.26, R + 0.08, az + 0.14, sx * W * 0.22, frameY + 0.22, az * 0.85 + 0.10, 0.055, 6);
      pb.tube('dark', sx * W * 0.18, R - 0.06, az, sx * W * 0.16, frameY - 0.12, 0, 0.06, 6);
    }
  }
  // Chasis tubular gigante en rejilla
  pb.part('dark', new THREE.BoxGeometry(W * 0.44, 0.34, L * 0.78), 0, frameY, 0);
  for (const sx of [-1, 1]) {
    pb.tube('paint2', sx * W * 0.24, frameY - 0.18, frontZ * 0.9, sx * W * 0.24, frameY - 0.18, rearZ * 0.9, 0.055, 6);
    pb.tube('paint2', sx * W * 0.24, frameY + 0.16, frontZ * 0.9, sx * W * 0.24, frameY - 0.18, 0, 0.05, 6);
    pb.tube('paint2', sx * W * 0.24, frameY + 0.16, rearZ * 0.9, sx * W * 0.24, frameY - 0.18, 0, 0.05, 6);
  }

  const bW = W * 0.64;
  const bH = H * 0.34;
  if (kit.bodyVariant === 'schoolbus') {
    // MONSTER BUS ESCOLAR!!
    const busL = L * 0.94;
    const hoodL = busL * 0.20;
    const cabinL = busL * 0.76;
    const hoodZ = busL * 0.5 - hoodL * 0.5;
    const cabZ = hoodZ - hoodL * 0.5 - cabinL * 0.5;
    pb.part('paint', new THREE.BoxGeometry(bW * 0.84, bH * 0.62, hoodL), 0, bodyBaseY + bH * 0.34, hoodZ);
    pb.part('chrome', new THREE.BoxGeometry(bW * 0.66, bH * 0.46, 0.08), 0, bodyBaseY + bH * 0.34, hoodZ + hoodL * 0.5 + 0.02);
    pb.part('paint', new THREE.BoxGeometry(bW, bH * 1.18, cabinL), 0, bodyBaseY + bH * 0.64, cabZ);
    pb.part('paint2', new THREE.BoxGeometry(bW + 0.04, 0.14, cabinL * 0.98), 0, bodyBaseY + bH * 0.52, cabZ);
    pb.part('glass', new THREE.BoxGeometry(bW + 0.03, bH * 0.42, cabinL * 0.88), 0, bodyBaseY + bH * 0.92, cabZ);
    pb.part('glass', new THREE.BoxGeometry(bW * 0.88, bH * 0.40, 0.08), 0, bodyBaseY + bH * 0.92, cabZ + cabinL * 0.5 + 0.02);
    pb.part('tail', new THREE.OctahedronGeometry(0.18, 0), -bW * 0.58, bodyBaseY + bH * 0.66, cabZ + cabinL * 0.38);
    addCustomTaillights(pb, 'monster', { W: bW, H, R, tailY: bodyBaseY + bH * 0.35, zBack: cabZ - cabinL * 0.5 - 0.02 }, d.tailShape);
    return;
  }

  // Carrocería Pickup o SUV montada en la cima
  const isSuv = kit.bodyVariant === 'suv';
  const bodyL = L * 0.88;
  const hoodL = bodyL * 0.32;
  const cabL = isSuv ? bodyL * 0.62 : bodyL * 0.28;
  const bedL = bodyL - hoodL - cabL;
  const hoodZ = bodyL * 0.5 - hoodL * 0.5;
  const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.5;
  const bedZ = cabZ - cabL * 0.5 - bedL * 0.5;
  const beltY = bodyBaseY + bH * 0.55;
  const roofY = beltY + bH * 0.62;

  pb.part('paint', new THREE.BoxGeometry(bW, bH * 0.55, hoodL), 0, bodyBaseY + bH * 0.28, hoodZ);
  pb.part('dark', new THREE.BoxGeometry(bW * 0.68, bH * 0.34, 0.08), 0, bodyBaseY + bH * 0.30, hoodZ + hoodL * 0.5 + 0.01);
  for (const sx of [-1, 1]) {
    pb.part('head', new THREE.BoxGeometry(bW * 0.16, 0.16, 0.08), sx * bW * 0.36, bodyBaseY + bH * 0.32, hoodZ + hoodL * 0.5 + 0.02);
  }
  pb.part('paint', new THREE.BoxGeometry(bW, bH * 0.55, cabL), 0, bodyBaseY + bH * 0.28, cabZ);
  pb.part('paint', new THREE.BoxGeometry(bW * 0.90, 0.09, cabL * 0.86), 0, roofY, cabZ - 0.04);
  pb.part('glass', trapezoidBox(bW * 0.92, bW * 0.84, bH * 0.56, cabL * 0.94, cabL * 0.78, -0.05), 0, beltY + bH * 0.29, cabZ);
  if (!isSuv && bedL > 0.3) {
    pb.part('dark', new THREE.BoxGeometry(bW * 0.90, 0.10, bedL), 0, bodyBaseY + 0.16, bedZ);
    for (const sx of [-1, 1]) pb.part('paint', new THREE.BoxGeometry(0.14, bH * 0.55, bedL), sx * (bW * 0.5 - 0.07), bodyBaseY + bH * 0.28, bedZ);
    pb.part('paint', new THREE.BoxGeometry(bW, bH * 0.55, 0.14), 0, bodyBaseY + bH * 0.28, bedZ - bedL * 0.5 + 0.07);
  }
  if (kit.blower) addBlower(pb, beltY, hoodZ + 0.06);
  if (kit.rollbar && !isSuv) {
    const rbZ = bedZ + bedL * 0.30;
    for (const sx of [-1, 1]) pb.tube('chrome', sx * bW * 0.40, beltY, rbZ, sx * bW * 0.36, roofY + 0.14, rbZ, 0.055, 6);
    pb.tube('chrome', -bW * 0.36, roofY + 0.14, rbZ, bW * 0.36, roofY + 0.14, rbZ, 0.055, 6);
    addLightbar(pb, roofY + 0.24, rbZ + 0.04, bW * 0.68);
  }
  if (kit.fin) {
    const fin = baseShape();
    fin.moveTo(-0.4, roofY); fin.lineTo(0.45, roofY); fin.lineTo(-0.25, roofY + 0.58); fin.closePath();
    pb.part('paint2', extrudeProfile(fin, 0.09, 0.015), 0, 0, cabZ);
  }
  if (kit.horns) {
    for (const sx of [-1, 1]) pb.tube('chrome', sx * bW * 0.25, roofY, cabZ + cabL * 0.35, sx * bW * 0.58, roofY + 0.35, cabZ + cabL * 0.55, 0.045, 6);
  }
  if (kit.duneFlag) addDuneFlag(pb, -bW * 0.42, beltY, -bodyL * 0.46);
  addCustomTaillights(pb, 'monster', { W: bW, H, R, tailY: bodyBaseY + bH * 0.32, zBack: -bodyL * 0.5 - 0.02 }, d.tailShape);
}

// 4) AUTOBÚS ESCOLAR (trompa clásica, franjas negras, hilera de ventanas, señal ALTO y torretas)
function buildSchoolBus(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 1.10;
  const hoodL = L * 0.19;
  const cabinL = L - hoodL - 0.12;
  const hoodZ = half - hoodL * 0.5 - 0.06;
  const cabZ = hoodZ - hoodL * 0.5 - cabinL * 0.5;
  const bodyH = H * 0.72;
  const hoodH = bodyH * 0.48;

  // Chasis y defensas pesadas negras
  pb.part('dark', new THREE.BoxGeometry(W * 0.72, 0.20, L * 0.94), 0, chY - 0.06, 0);
  pb.part('dark', new THREE.BoxGeometry(W * 1.04, 0.26, 0.24), 0, chY + 0.06, half + 0.04);
  pb.part('dark', new THREE.BoxGeometry(W * 1.02, 0.26, 0.22), 0, chY + 0.06, -half - 0.02);

  // Trompa amarilla clásica + parrilla cromada + faros redondos
  pb.part('paint', new THREE.BoxGeometry(W * 0.74, hoodH, hoodL), 0, chY + hoodH * 0.5, hoodZ);
  pb.part('chrome', new THREE.BoxGeometry(W * 0.56, hoodH * 0.72, 0.08), 0, chY + hoodH * 0.52, half - 0.05);
  pb.part('dark', new THREE.BoxGeometry(W * 0.48, hoodH * 0.62, 0.10), 0, chY + hoodH * 0.52, half - 0.04);
  for (let i = -2; i <= 2; i++) pb.part('chrome', new THREE.BoxGeometry(W * 0.46, 0.04, 0.11), 0, chY + hoodH * 0.52 + i * 0.11, half - 0.03);
  for (const sx of [-1, 1]) {
    pb.part('paint', new THREE.BoxGeometry(W * 0.15, hoodH * 0.62, hoodL * 0.92), sx * W * 0.42, chY + hoodH * 0.34, hoodZ);
    pb.part('head', new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10).rotateX(Math.PI / 2), sx * W * 0.39, chY + hoodH * 0.48, half - 0.05);
  }

  // Cuerpo largo del autobús escolar + techo curvado low-poly
  pb.part('paint', new THREE.BoxGeometry(W * 0.98, bodyH, cabinL), 0, chY + bodyH * 0.5, cabZ);
  pb.part('paint', trapezoidBox(W * 0.96, W * 0.80, 0.22, cabinL, cabinL * 0.96), 0, chY + bodyH + 0.11, cabZ);
  // Franjas negras características de autobús escolar
  pb.part('paint2', new THREE.BoxGeometry(W * 1.01, 0.12, cabinL * 0.98), 0, chY + bodyH * 0.48, cabZ);
  pb.part('paint2', new THREE.BoxGeometry(W * 1.01, 0.08, cabinL * 0.98), 0, chY + bodyH * 0.22, cabZ);

  // Parabrisas panorámico + hilera de ventanas laterales con postes
  pb.part('glass', new THREE.BoxGeometry(W * 0.88, bodyH * 0.36, 0.08), 0, chY + bodyH * 0.74, cabZ + cabinL * 0.5 + 0.01);
  pb.part('paint2', new THREE.BoxGeometry(0.07, bodyH * 0.38, 0.10), 0, chY + bodyH * 0.74, cabZ + cabinL * 0.5 + 0.02);
  const winCount = Math.max(4, Math.min(7, Math.round(cabinL / 0.82)));
  const winSpan = (cabinL - 0.6) / winCount;
  for (let i = 0; i < winCount; i++) {
    const wz = cabZ + cabinL * 0.5 - 0.35 - (i + 0.5) * winSpan;
    pb.part('glass', new THREE.BoxGeometry(W * 1.01, bodyH * 0.34, winSpan * 0.76), 0, chY + bodyH * 0.74, wz);
  }
  // Puerta de emergencia trasera + ventana trasera
  pb.part('glass', new THREE.BoxGeometry(W * 0.42, bodyH * 0.30, 0.08), 0, chY + bodyH * 0.74, -half + 0.04);

  // SEÑAL OCTOGONAL ROJA DE ALTO (STOP) en el costado izquierdo!
  if (kit.stopArm) {
    pb.part('dark', new THREE.BoxGeometry(0.18, 0.05, 0.05), -W * 0.56, chY + bodyH * 0.56, cabZ + cabinL * 0.36);
    pb.part('tail', new THREE.CylinderGeometry(0.19, 0.19, 0.04, 8).rotateX(Math.PI / 2), -W * 0.66, chY + bodyH * 0.56, cabZ + cabinL * 0.36);
  }
  // Luces escolares de advertencia arriba del parabrisas y atrás
  if (kit.roofLights) {
    for (const sx of [-1, 1]) {
      pb.part('tail', new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8).rotateX(Math.PI / 2), sx * W * 0.34, chY + bodyH + 0.02, cabZ + cabinL * 0.50);
      pb.part('head', new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8).rotateX(Math.PI / 2), sx * W * 0.22, chY + bodyH + 0.02, cabZ + cabinL * 0.50);
    }
  }
  if (kit.roofRack) {
    pb.part('dark', new THREE.BoxGeometry(W * 0.78, 0.10, cabinL * 0.68), 0, chY + bodyH + 0.28, cabZ - 0.2);
  }
  if (kit.bullbar) {
    pb.part('dark', new THREE.BoxGeometry(W * 0.74, 0.42, 0.10), 0, chY + 0.34, half + 0.14);
  }
  // Espejos de brazo largo escolares
  for (const sx of [-1, 1]) {
    pb.tube('chrome', sx * W * 0.48, chY + hoodH * 0.85, hoodZ + hoodL * 0.32, sx * W * 0.58, chY + hoodH * 1.15, hoodZ + hoodL * 0.38, 0.022, 5);
    pb.part('dark', new THREE.BoxGeometry(0.08, 0.24, 0.10), sx * W * 0.58, chY + hoodH * 1.15, hoodZ + hoodL * 0.38);
  }
  addCustomTaillights(pb, 'schoolbus', { W, H, R, tailY: chY + bodyH * 0.32, zBack: -half + 0.02 }, d.tailShape);
}

// 5) AUTOBÚS DE PASAJEROS / TURISMO (frente panorámico aerodinámico, ventanas corridas, AC en techo)
function buildBusCoach(pb, d, kit) {
  const { L, W, H, R, half } = d;
  const chY = R * 0.96;
  const bodyH = H * 0.78;
  pb.part('paint', new THREE.BoxGeometry(W * 0.98, bodyH, L * 0.98), 0, chY + bodyH * 0.5, 0);
  pb.part('paint2', new THREE.BoxGeometry(W * 1.01, bodyH * 0.26, L * 0.96), 0, chY + bodyH * 0.34, 0);
  pb.part('paint', trapezoidBox(W * 0.96, W * 0.86, 0.18, L * 0.96, L * 0.90), 0, chY + bodyH + 0.09, 0);
  // Parabrisas panorámico grande + letrero LED de ruta
  pb.part('glass', new THREE.BoxGeometry(W * 0.92, bodyH * 0.44, 0.08), 0, chY + bodyH * 0.68, half - 0.02);
  pb.part('head', new THREE.BoxGeometry(W * 0.64, 0.18, 0.08), 0, chY + bodyH * 0.92, half - 0.01);
  // Ventanales panorámicos corridos laterales
  pb.part('glass', new THREE.BoxGeometry(W * 1.01, bodyH * 0.40, L * 0.86), 0, chY + bodyH * 0.70, -0.05);
  for (let i = -3; i <= 3; i++) {
    pb.part('dark', new THREE.BoxGeometry(W * 1.02, bodyH * 0.41, 0.06), 0, chY + bodyH * 0.70, i * (L * 0.12));
  }
  // Aire acondicionado en techo
  if (kit.acUnit) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.56, 0.24, L * 0.36), 0, chY + bodyH + 0.26, -L * 0.04);
  }
  // Faros y defensa
  pb.part('dark', new THREE.BoxGeometry(W * 1.02, 0.24, 0.18), 0, chY + 0.10, half);
  for (const sx of [-1, 1]) {
    pb.part('head', new THREE.BoxGeometry(0.28, 0.16, 0.08), sx * W * 0.36, chY + 0.28, half - 0.01);
  }
  addCustomTaillights(pb, 'bus_coach', { W, H, R, tailY: chY + 0.42, zBack: -half + 0.02 }, d.tailShape);
}

// 6) CAMIONES DE TRANSPORTE / CARGA / BOMBEROS / GRÚA / VOLTEO / PIPA / VAN
function buildCargoTruck(pb, d, kit) {
  const { L, W, H, R, half } = d;
  const cType = kit.cargoType || 'box';
  const chY = R * 1.05;

  // Furgoneta / Van / Combi Escolar / Ambulancia compacta
  if (cType === 'van' || cType === 'van_window') {
    const bodyH = H * 0.72;
    pb.part('paint', new THREE.BoxGeometry(W * 0.96, bodyH * 0.48, L * 0.96), 0, chY + bodyH * 0.24, 0);
    pb.part('paint', trapezoidBox(W * 0.94, W * 0.84, bodyH * 0.52, L * 0.92, L * 0.76, -L * 0.07), 0, chY + bodyH * 0.72, 0);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.99, 0.14, L * 0.94), 0, chY + bodyH * 0.38, 0);
    pb.part('glass', new THREE.BoxGeometry(W * 0.84, bodyH * 0.34, 0.08), 0, chY + bodyH * 0.68, half - L * 0.14, -0.32, 0, 0);
    pb.part('glass', new THREE.BoxGeometry(W * 0.98, bodyH * 0.30, cType === 'van_window' ? L * 0.72 : L * 0.22), 0, chY + bodyH * 0.68, cType === 'van_window' ? -0.15 : L * 0.22);
    pb.part('dark', new THREE.BoxGeometry(W * 1.00, 0.20, 0.18), 0, chY + 0.08, half - 0.02);
    pb.part('dark', new THREE.BoxGeometry(W * 0.52, 0.22, 0.08), 0, chY + bodyH * 0.24, half - 0.03);
    for (const sx of [-1, 1]) pb.part('head', new THREE.BoxGeometry(0.24, 0.15, 0.08), sx * W * 0.36, chY + bodyH * 0.26, half - 0.02);
    if (kit.roofRack) pb.part('dark', new THREE.BoxGeometry(W * 0.72, 0.10, L * 0.56), 0, chY + bodyH + 0.06, -L * 0.08);
    addCustomTaillights(pb, 'cargo_truck', { W, H, R, tailY: chY + bodyH * 0.34, zBack: -half + 0.02 }, d.tailShape);
    return;
  }

  // Chasis de camión comercial
  pb.part('dark', new THREE.BoxGeometry(W * 0.64, 0.22, L * 0.94), 0, chY - 0.04, 0);
  const cabL = kit.cabOver ? L * 0.25 : L * 0.32;
  const cabZ = half - cabL * 0.5 - 0.06;
  const cabH = H * 0.58;
  // Cabina chata (cab-over) o con trompa corta
  if (kit.cabOver) {
    pb.part('paint', new THREE.BoxGeometry(W * 0.92, cabH, cabL), 0, chY + cabH * 0.5, cabZ);
    pb.part('glass', new THREE.BoxGeometry(W * 0.84, cabH * 0.42, 0.08), 0, chY + cabH * 0.70, half - 0.05);
    pb.part('glass', new THREE.BoxGeometry(W * 0.94, cabH * 0.38, cabL * 0.52), 0, chY + cabH * 0.70, cabZ + cabL * 0.10);
  } else {
    const noseL = cabL * 0.42;
    const houseL = cabL * 0.58;
    const noseZ = half - noseL * 0.5 - 0.06;
    const houseZ = noseZ - noseL * 0.5 - houseL * 0.5;
    pb.part('paint', new THREE.BoxGeometry(W * 0.78, cabH * 0.52, noseL), 0, chY + cabH * 0.28, noseZ);
    pb.part('paint', new THREE.BoxGeometry(W * 0.92, cabH, houseL), 0, chY + cabH * 0.5, houseZ);
    pb.part('glass', new THREE.BoxGeometry(W * 0.84, cabH * 0.36, 0.08), 0, chY + cabH * 0.74, houseZ + houseL * 0.5 + 0.01);
    pb.part('glass', new THREE.BoxGeometry(W * 0.94, cabH * 0.34, houseL * 0.68), 0, chY + cabH * 0.74, houseZ);
  }
  // Parrilla, defensa y faros
  pb.part('dark', new THREE.BoxGeometry(W * 0.58, 0.34, 0.08), 0, chY + 0.36, half - 0.05);
  pb.part('chrome', new THREE.BoxGeometry(W * 0.98, 0.24, 0.22), 0, chY + 0.06, half + 0.02);
  for (const sx of [-1, 1]) pb.part('head', new THREE.BoxGeometry(0.24, 0.15, 0.08), sx * W * 0.36, chY + 0.32, half - 0.04);

  const cargoL = L - cabL - 0.22;
  const cargoZ = cabZ - cabL * 0.5 - cargoL * 0.5 - 0.08;
  const cargoH = H * 0.74;

  if (cType === 'dump') {
    // Tolva de volteo minera con costillas de refuerzo y visera sobre cabina
    pb.part('paint2', new THREE.BoxGeometry(W * 0.98, cargoH * 0.76, cargoL), 0, chY + cargoH * 0.42, cargoZ);
    pb.part('dark', new THREE.BoxGeometry(W * 0.84, 0.12, cargoL * 0.88), 0, chY + cargoH * 0.76, cargoZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.94, 0.14, cabL * 0.72), 0, chY + cabH + 0.16, cabZ - 0.10);
    for (let i = -2; i <= 2; i++) pb.part('paint', new THREE.BoxGeometry(W * 1.02, cargoH * 0.68, 0.10), 0, chY + cargoH * 0.42, cargoZ + i * (cargoL * 0.20));
  } else if (cType === 'tanker') {
    // Cisterna cilíndrica cromada con aros y pasarela superior
    const tR = Math.min(W * 0.46, cargoH * 0.48);
    pb.part('chrome', new THREE.CylinderGeometry(tR, tR, cargoL * 0.94, 14).rotateX(Math.PI / 2), 0, chY + tR + 0.16, cargoZ);
    pb.part('paint2', new THREE.CylinderGeometry(tR + 0.02, tR + 0.02, cargoL * 0.26, 14).rotateX(Math.PI / 2), 0, chY + tR + 0.16, cargoZ);
    pb.part('dark', new THREE.BoxGeometry(0.46, 0.10, cargoL * 0.80), 0, chY + tR * 2 + 0.20, cargoZ);
  } else if (cType === 'flatbed') {
    // Plataforma plana con vigas/carga amarrada
    pb.part('dark', new THREE.BoxGeometry(W * 0.98, 0.18, cargoL), 0, chY + 0.16, cargoZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.96, 0.88, 0.12), 0, chY + 0.64, cargoZ + cargoL * 0.48);
    if (kit.cargoLoad) {
      for (const ox of [-W * 0.24, 0, W * 0.24]) {
        pb.part('paint2', new THREE.BoxGeometry(0.32, 0.32, cargoL * 0.84), ox, chY + 0.42, cargoZ - 0.05);
      }
    }
  } else if (cType === 'tow') {
    // Grúa de rescate con plataforma baja + brazo pluma inclinado
    pb.part('dark', new THREE.BoxGeometry(W * 0.96, 0.22, cargoL), 0, chY + 0.18, cargoZ);
    pb.part('paint', new THREE.BoxGeometry(W * 0.96, 0.46, cargoL * 0.88), 0, chY + 0.42, cargoZ);
    pb.tube('chrome', 0, chY + 0.35, cargoZ + cargoL * 0.35, 0, chY + 1.55, cargoZ - cargoL * 0.42, 0.09, 6);
    pb.part('dark', new THREE.BoxGeometry(0.36, 0.14, 0.24), 0, chY + 1.48, cargoZ - cargoL * 0.44);
  } else if (cType === 'fire') {
    // Camión de bomberos con compartimentos cromados + escalera larga en techo
    pb.part('paint', new THREE.BoxGeometry(W * 0.98, cargoH * 0.82, cargoL), 0, chY + cargoH * 0.44, cargoZ);
    for (let i = -1; i <= 1; i++) pb.part('chrome', new THREE.BoxGeometry(W * 1.01, cargoH * 0.48, cargoL * 0.24), 0, chY + cargoH * 0.38, cargoZ + i * (cargoL * 0.30));
    pb.part('paint2', new THREE.BoxGeometry(W * 1.02, 0.12, L * 0.94), 0, chY + 0.48, 0);
    // Escalera superior
    for (const sx of [-1, 1]) pb.part('chrome', new THREE.BoxGeometry(0.08, 0.16, cargoL * 1.10), sx * 0.34, chY + cargoH * 0.92, cargoZ + 0.25);
    for (let k = -4; k <= 4; k++) pb.part('chrome', new THREE.BoxGeometry(0.68, 0.06, 0.06), 0, chY + cargoH * 0.92, cargoZ + 0.25 + k * 0.45);
  } else if (cType === 'ambulance') {
    // Caja médica blanca con franjas rojas y cruz
    pb.part('paint', new THREE.BoxGeometry(W * 0.98, cargoH * 0.86, cargoL), 0, chY + cargoH * 0.46, cargoZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 1.01, 0.18, cargoL * 0.98), 0, chY + cargoH * 0.44, cargoZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 1.02, 0.44, 0.14), 0, chY + cargoH * 0.68, cargoZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 1.02, 0.14, 0.44), 0, chY + cargoH * 0.68, cargoZ);
  } else {
    // Caja seca / mudanza
    pb.part('paint', new THREE.BoxGeometry(W * 0.98, cargoH, cargoL), 0, chY + cargoH * 0.52, cargoZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 1.01, cargoH * 0.24, cargoL * 0.96), 0, chY + cargoH * 0.52, cargoZ);
    if (cType === 'moving') {
      // Copete aerodinámico de mudanza sobre la cabina
      pb.part('paint', new THREE.BoxGeometry(W * 0.94, cargoH * 0.34, cabL * 0.72), 0, chY + cabH + cargoH * 0.16, cabZ - 0.12);
    }
  }

  if (kit.siren) addPoliceOrSirenBar(pb, chY + cabH + 0.08, cabZ + 0.10, W * 0.72, false);
  else if (kit.beacon) addPoliceOrSirenBar(pb, chY + cabH + 0.08, cabZ + 0.10, W * 0.54, true);
  if (kit.bullbar) pb.part('dark', new THREE.BoxGeometry(W * 0.72, 0.38, 0.10), 0, chY + 0.34, half + 0.12);

  addCustomTaillights(pb, 'cargo_truck', { W, H, R, tailY: chY + 0.34, zBack: -half + 0.02 }, d.tailShape);
}

// 7) BAJA BUGGY / SAND RAIL / UTV (jaula tubular abierta, asientos, motor trasero y suspensión larga)
function buildBuggy(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 1.15;
  const isUtv = kit.buggyType === 'utv';
  const cageW = isUtv ? W * 0.74 : W * 0.60;
  const roofY = chY + H * 0.68;

  // Piso y trompa aerodinámica
  pb.part('dark', new THREE.BoxGeometry(cageW * 0.96, 0.14, L * 0.78), 0, chY, 0);
  pb.part('paint', trapezoidBox(cageW * 0.92, cageW * 0.56, 0.28, L * 0.34, L * 0.26, -0.06), 0, chY + 0.20, half - L * 0.22);
  for (const sx of [-1, 1]) {
    pb.part('paint', new THREE.BoxGeometry(0.10, 0.28, L * 0.44), sx * cageW * 0.48, chY + 0.20, 0);
    // Brazos de suspensión largos + amortiguadores expuestos
    pb.tube('dark', sx * cageW * 0.42, chY, frontZ, sx * W * 0.47, R, frontZ, 0.04, 6);
    pb.tube('shock', sx * W * 0.40, R + 0.04, frontZ, sx * cageW * 0.36, chY + 0.56, frontZ - 0.06, 0.045, 6);
    pb.tube('dark', sx * cageW * 0.42, chY, rearZ, sx * W * 0.47, R, rearZ, 0.045, 6);
    pb.tube('shock', sx * W * 0.40, R + 0.04, rearZ, sx * cageW * 0.36, chY + 0.64, rearZ + 0.14, 0.05, 6);
  }
  // Jaula antivuelco tubular completa
  for (const sx of [-1, 1]) {
    pb.tube('paint2', sx * cageW * 0.46, chY + 0.26, L * 0.22, sx * cageW * 0.40, roofY, L * 0.02, 0.042, 6);
    pb.tube('paint2', sx * cageW * 0.40, roofY, L * 0.02, sx * cageW * 0.40, roofY, -L * 0.24, 0.042, 6);
    pb.tube('paint2', sx * cageW * 0.40, roofY, -L * 0.24, sx * cageW * 0.44, chY + 0.22, -L * 0.44, 0.042, 6);
    pb.tube('paint2', sx * cageW * 0.44, chY + 0.14, -L * 0.44, sx * cageW * 0.46, chY + 0.14, L * 0.24, 0.04, 6);
  }
  pb.tube('paint2', -cageW * 0.40, roofY, L * 0.02, cageW * 0.40, roofY, L * 0.02, 0.042, 6);
  pb.tube('paint2', -cageW * 0.40, roofY, -L * 0.24, cageW * 0.40, roofY, -L * 0.24, 0.042, 6);
  // Techo corto de fibra
  pb.part('paint', new THREE.BoxGeometry(cageW * 0.82, 0.06, L * 0.28), 0, roofY + 0.02, -L * 0.11);
  // Dos asientos deportivos visibles
  for (const sx of [-1, 1]) {
    pb.part('dark', new THREE.BoxGeometry(cageW * 0.36, 0.46, 0.14), sx * cageW * 0.22, chY + 0.38, -L * 0.14, -0.18, 0, 0);
    pb.part('dark', new THREE.BoxGeometry(cageW * 0.36, 0.10, 0.38), sx * cageW * 0.22, chY + 0.14, -L * 0.02);
  }
  // Motor trasero expuesto + escapes
  pb.part('chrome', new THREE.BoxGeometry(cageW * 0.56, 0.36, 0.52), 0, chY + 0.26, -L * 0.34);
  for (const sx of [-1, 1]) {
    pb.part('chrome', new THREE.CylinderGeometry(0.045, 0.055, 0.46, 6).rotateX(Math.PI / 2), sx * cageW * 0.24, chY + 0.32, -half + 0.05);
    pb.part('head', new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8).rotateX(Math.PI / 2), sx * cageW * 0.24, chY + 0.34, half - 0.12);
  }
  if (kit.spareTire) {
    const sp = tireGeometry(R * 0.80, d.WW * 0.78, 'offroad');
    sp.rotateZ(Math.PI / 2);
    pb.part('dark', sp, 0, chY + 0.62, -L * 0.38, 0.52, 0, 0);
  }
  if (kit.lightbar) addLightbar(pb, roofY + 0.10, L * 0.02, cageW * 0.78);
  if (kit.duneFlag) addDuneFlag(pb, -cageW * 0.42, chY + 0.30, -L * 0.44);
  addCustomTaillights(pb, 'buggy', { W: cageW, H, R, tailY: roofY - 0.04, zBack: -L * 0.26 }, d.tailShape);
}

// 8) SUV / JEEP / HUMVEE 4x4 (carrocería alta robusta, parrilla clásica, llanta trasera, snorkel, rack)
function buildSuv(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 1.12;
  const isHumvee = kit.suvType === 'humvee';
  const bodyH = H * (isHumvee ? 0.36 : 0.40);
  const cabH = H * (isHumvee ? 0.34 : 0.42);
  const beltY = chY + bodyH;
  const roofY = beltY + cabH;
  const hoodL = L * (isHumvee ? 0.34 : 0.28);
  const cabL = L - hoodL - 0.16;
  const hoodZ = half - hoodL * 0.5 - 0.06;
  const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.5;

  pb.part('dark', new THREE.BoxGeometry(W * 0.64, 0.18, L * 0.90), 0, chY - 0.06, 0);
  // Cofre + parrilla vertical de 7 barras (Jeep/Humvee)
  pb.part('paint', new THREE.BoxGeometry(W * (isHumvee ? 0.96 : 0.84), bodyH, hoodL), 0, chY + bodyH * 0.5, hoodZ);
  pb.part('dark', new THREE.BoxGeometry(W * 0.56, bodyH * 0.64, 0.08), 0, chY + bodyH * 0.52, half - 0.05);
  for (let i = -3; i <= 3; i++) {
    pb.part('paint', new THREE.BoxGeometry(0.05, bodyH * 0.56, 0.10), i * (W * 0.072), chY + bodyH * 0.52, half - 0.04);
  }
  for (const sx of [-1, 1]) {
    pb.part('head', new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10).rotateX(Math.PI / 2), sx * W * 0.36, chY + bodyH * 0.58, half - 0.04);
  }
  // Cuerpo principal de 2 volúmenes + techo
  pb.part('paint', new THREE.BoxGeometry(W * 0.96, bodyH, cabL + 0.04), 0, chY + bodyH * 0.5, cabZ);
  pb.part('paint2', new THREE.BoxGeometry(W * 0.88, 0.10, cabL * 0.94), 0, roofY, cabZ - 0.04);
  pb.part('glass', trapezoidBox(W * 0.90, W * 0.84, cabH * 0.92, cabL * 0.94, cabL * 0.86, -0.05), 0, beltY + cabH * 0.46, cabZ);
  for (const sx of [-1, 1]) {
    pb.tube('paint', sx * W * 0.45, beltY, cabZ + cabL * 0.46, sx * W * 0.42, roofY, cabZ + cabL * 0.36, 0.045, 6);
    pb.tube('paint', sx * W * 0.45, beltY, cabZ, sx * W * 0.42, roofY, cabZ, 0.045, 6);
    pb.tube('paint', sx * W * 0.45, beltY, cabZ - cabL * 0.46, sx * W * 0.42, roofY, cabZ - cabL * 0.44, 0.055, 6);
  }
  // Defensas + snorkel + canastilla + llanta trasera
  pb.part('dark', new THREE.BoxGeometry(W * 1.02, 0.22, 0.24), 0, chY + 0.05, half + 0.04);
  pb.part('dark', new THREE.BoxGeometry(W * 1.00, 0.22, 0.20), 0, chY + 0.05, -half - 0.02);
  if (kit.bullbar) {
    pb.part('dark', new THREE.BoxGeometry(W * 0.64, 0.07, 0.08), 0, chY + 0.46, half + 0.12);
    for (const sx of [-1, 1]) pb.tube('dark', sx * W * 0.26, chY + 0.08, half + 0.12, sx * W * 0.28, chY + 0.48, half + 0.12, 0.038, 6);
  }
  if (kit.snorkel) {
    pb.tube('dark', W * 0.46, beltY - 0.08, cabZ + cabL * 0.46, W * 0.44, roofY + 0.08, cabZ + cabL * 0.36, 0.045, 6);
  }
  if (kit.roofRack) {
    pb.part('dark', new THREE.BoxGeometry(W * 0.78, 0.10, cabL * 0.76), 0, roofY + 0.12, cabZ - 0.06);
  }
  if (kit.lightbar) addLightbar(pb, roofY + 0.12, cabZ + cabL * 0.34, W * 0.66);
  if (kit.spareBack) {
    const sp = tireGeometry(R * 0.88, d.WW * 0.78, 'offroad');
    sp.rotateY(Math.PI / 2);
    pb.part('dark', sp, 0, chY + bodyH * 0.68, -half - 0.16);
  }
  addSideMirrors(pb, W, beltY + 0.16, cabZ + cabL * 0.36);
  addFenderFlares(pb, [
    { x: -W * 0.5, y: R * 0.96, z: frontZ, r: R }, { x: W * 0.5, y: R * 0.96, z: frontZ, r: R },
    { x: -W * 0.5, y: R * 0.96, z: rearZ, r: R }, { x: W * 0.5, y: R * 0.96, z: rearZ, r: R }
  ], R, W, 'dark', 0.10);
  addCustomTaillights(pb, 'suv', { W, H, R, tailY: chY + bodyH * 0.50, zBack: -half + 0.02 }, d.tailShape);
}

// 9) SEDÁN / TAXI / PATRULLA (3 volúmenes nítidos: cofre, cabina con pilares, cajuela real)
function buildSedan(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 0.72;
  const bodyH = H * 0.42;
  const cabH = H * 0.42;
  const beltY = chY + bodyH;
  const roofY = beltY + cabH;
  const hoodL = L * 0.28;
  const cabL = L * 0.44;
  const trunkL = L - hoodL - cabL - 0.08;
  const hoodZ = half - hoodL * 0.5 - 0.04;
  const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.5;
  const trunkZ = cabZ - cabL * 0.5 - trunkL * 0.5;

  // Carrocería baja de 3 volúmenes
  pb.part('paint', trapezoidBox(W * 0.98, W * 0.92, bodyH, L * 0.96, L * 0.92), 0, chY + bodyH * 0.5, 0);
  if (kit.twoToneDoors) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.99, bodyH * 0.94, cabL * 0.96), 0, chY + bodyH * 0.5, cabZ);
  }
  // Cabina trapezoidal con parabrisas y luneta inclinados
  pb.part('paint', new THREE.BoxGeometry(W * 0.78, 0.07, cabL * 0.54), 0, roofY, cabZ - 0.04);
  if (kit.twoToneDoors) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.79, 0.08, cabL * 0.54), 0, roofY + 0.005, cabZ - 0.04);
  }
  pb.part('glass', trapezoidBox(W * 0.88, W * 0.76, cabH * 0.94, cabL * 0.96, cabL * 0.56, -0.04), 0, beltY + cabH * 0.47, cabZ);
  for (const sx of [-1, 1]) {
    pb.tube('paint', sx * W * 0.43, beltY, cabZ + cabL * 0.46, sx * W * 0.37, roofY, cabZ + cabL * 0.24, 0.036, 6);
    pb.tube('paint', sx * W * 0.43, beltY, cabZ, sx * W * 0.37, roofY, cabZ - 0.02, 0.036, 6);
    pb.tube('paint', sx * W * 0.43, beltY, cabZ - cabL * 0.46, sx * W * 0.37, roofY, cabZ - cabL * 0.28, 0.045, 6);
  }
  // Parrilla, faros y defensas
  pb.part('dark', new THREE.BoxGeometry(W * 0.48, bodyH * 0.34, 0.07), 0, chY + bodyH * 0.54, half - 0.02);
  pb.part('chrome', new THREE.BoxGeometry(W * 0.44, 0.04, 0.09), 0, chY + bodyH * 0.54, half - 0.01);
  for (const sx of [-1, 1]) pb.part('head', new THREE.BoxGeometry(W * 0.18, bodyH * 0.26, 0.07), sx * W * 0.34, chY + bodyH * 0.58, half - 0.02);
  pb.part('dark', new THREE.BoxGeometry(W * 0.98, 0.16, 0.16), 0, chY + 0.06, half + 0.02);
  pb.part('dark', new THREE.BoxGeometry(W * 0.98, 0.16, 0.16), 0, chY + 0.06, -half - 0.01);
  if (kit.bullbar) {
    pb.part('dark', new THREE.BoxGeometry(W * 0.56, 0.34, 0.12), 0, chY + 0.30, half + 0.10);
  }
  if (kit.taxiSign) {
    pb.part('head', new THREE.BoxGeometry(0.46, 0.15, 0.18), 0, roofY + 0.10, cabZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 1.00, 0.09, L * 0.88), 0, chY + bodyH * 0.50, 0);
  }
  if (kit.policeBar) {
    addPoliceOrSirenBar(pb, roofY + 0.08, cabZ, W * 0.62, false);
  }
  addSideMirrors(pb, W, beltY + 0.10, cabZ + cabL * 0.36);
  addFenderFlares(pb, [
    { x: -W * 0.5, y: R * 0.92, z: frontZ, r: R }, { x: W * 0.5, y: R * 0.92, z: frontZ, r: R },
    { x: -W * 0.5, y: R * 0.92, z: rearZ, r: R }, { x: W * 0.5, y: R * 0.92, z: rearZ, r: R }
  ], R, W, 'dark', 0.055);
  pb.part('chrome', new THREE.CylinderGeometry(0.045, 0.05, 0.22, 8).rotateX(Math.PI / 2), W * 0.28, chY + 0.02, -half + 0.02);
  addCustomTaillights(pb, 'sedan', { W, H, R, tailY: chY + bodyH * 0.60, zBack: -half + 0.02 }, d.tailShape);
}

// 10) HATCHBACK COMPACTO (Grand i10 / Rally WRC)
function buildHatch(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 0.72;
  const bodyH = H * 0.42;
  const cabH = H * 0.44;
  const beltY = chY + bodyH;
  const roofY = beltY + cabH;
  const hoodL = L * 0.24;
  const cabL = L - hoodL - 0.10;
  const cabZ = -half + cabL * 0.5 + 0.06;

  pb.part('paint', trapezoidBox(W * 0.98, W * 0.93, bodyH, L * 0.96, L * 0.90), 0, chY + bodyH * 0.5, 0);
  pb.part('paint', new THREE.BoxGeometry(W * 0.80, 0.08, cabL * 0.74), 0, roofY, cabZ - 0.08);
  pb.part('glass', trapezoidBox(W * 0.88, W * 0.78, cabH * 0.92, cabL * 0.96, cabL * 0.76, -0.10), 0, beltY + cabH * 0.46, cabZ);
  for (const sx of [-1, 1]) {
    pb.tube('paint', sx * W * 0.43, beltY, cabZ + cabL * 0.46, sx * W * 0.38, roofY, cabZ + cabL * 0.28, 0.038, 6);
    pb.tube('paint', sx * W * 0.43, beltY, cabZ - cabL * 0.44, sx * W * 0.38, roofY, cabZ - cabL * 0.40, 0.048, 6);
  }
  pb.part('dark', new THREE.BoxGeometry(W * 0.54, bodyH * 0.40, 0.07), 0, chY + bodyH * 0.42, half - 0.02);
  for (const sx of [-1, 1]) pb.part('head', new THREE.BoxGeometry(W * 0.18, bodyH * 0.28, 0.07), sx * W * 0.34, chY + bodyH * 0.60, half - 0.02);
  pb.part('dark', new THREE.BoxGeometry(W * 0.98, 0.16, 0.16), 0, chY + 0.06, half + 0.02);
  pb.part('dark', new THREE.BoxGeometry(W * 0.98, 0.16, 0.16), 0, chY + 0.06, -half - 0.01);

  if (kit.bigWing) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.90, 0.06, 0.30), 0, roofY + 0.10, -half + 0.14);
    for (const sx of [-1, 1]) pb.part('paint2', new THREE.BoxGeometry(0.06, 0.26, 0.28), sx * W * 0.44, roofY, -half + 0.14);
  } else if (kit.roofSpoiler) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.78, 0.06, 0.18), 0, roofY + 0.02, -half + 0.12);
  }
  if (kit.rallyPods) {
    for (const ox of [-0.30, -0.10, 0.10, 0.30]) {
      pb.part('head', new THREE.CylinderGeometry(0.075, 0.075, 0.08, 8).rotateX(Math.PI / 2), ox, chY + bodyH * 0.74, half + 0.04);
    }
  }
  if (kit.stripes) {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.16, 0.04, L * 0.32), 0, beltY + 0.02, half - L * 0.18);
  }
  addSideMirrors(pb, W, beltY + 0.10, cabZ + cabL * 0.34);
  addFenderFlares(pb, [
    { x: -W * 0.5, y: R * 0.92, z: frontZ, r: R }, { x: W * 0.5, y: R * 0.92, z: frontZ, r: R },
    { x: -W * 0.5, y: R * 0.92, z: rearZ, r: R }, { x: W * 0.5, y: R * 0.92, z: rearZ, r: R }
  ], R, W, kit.wideFenders ? 'paint' : 'dark', kit.wideFenders ? 0.11 : 0.055);
  addCustomTaillights(pb, 'grandi10', { W, H, R, tailY: chY + bodyH * 0.62, zBack: -half + 0.02 }, d.tailShape);
}

// 11) MUSCLE CAR / MUSTANG GT / CHARGER (cofre largo plano, fastback, franjas, blower opcional)
function buildMuscle(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 0.68;
  const bodyH = H * 0.44;
  const cabH = H * 0.40;
  const beltY = chY + bodyH;
  const roofY = beltY + cabH;
  const cabL = L * 0.44;
  const cabZ = -L * 0.06;

  pb.part('paint', trapezoidBox(W * 1.00, W * 0.94, bodyH, L * 0.98, L * 0.94), 0, chY + bodyH * 0.5, 0);
  // Cabina fastback tensa
  pb.part('paint', new THREE.BoxGeometry(W * 0.78, 0.07, cabL * 0.42), 0, roofY, cabZ + 0.08);
  pb.part('glass', trapezoidBox(W * 0.88, W * 0.76, cabH * 0.92, cabL * 1.08, cabL * 0.44, 0.08), 0, beltY + cabH * 0.46, cabZ - 0.04);
  for (const sx of [-1, 1]) {
    pb.tube('paint', sx * W * 0.43, beltY, cabZ + cabL * 0.44, sx * W * 0.37, roofY, cabZ + cabL * 0.28, 0.038, 6);
    pb.tube('paint', sx * W * 0.43, beltY, -half + 0.24, sx * W * 0.37, roofY, cabZ - cabL * 0.12, 0.055, 6);
  }
  // Parrilla agresiva remetida + faros + splitter delantero
  pb.part('dark', new THREE.BoxGeometry(W * 0.56, bodyH * 0.38, 0.09), 0, chY + bodyH * 0.56, half - 0.01);
  pb.part('dark', new THREE.BoxGeometry(W * 1.02, 0.11, 0.22), 0, chY + 0.04, half + 0.04);
  for (const sx of [-1, 1]) {
    pb.part('head', new THREE.BoxGeometry(W * 0.16, bodyH * 0.26, 0.08), sx * W * 0.36, chY + bodyH * 0.58, half - 0.01);
    pb.part('chrome', new THREE.CylinderGeometry(0.055, 0.06, 0.24, 8).rotateX(Math.PI / 2), sx * W * 0.28, chY + 0.06, -half + 0.02);
  }
  if (kit.stripes) {
    for (const sx of [-1, 1]) {
      pb.part('paint2', new THREE.BoxGeometry(W * 0.09, 0.025, L * 0.36), sx * W * 0.12, beltY + 0.012, half - L * 0.20);
      pb.part('paint2', new THREE.BoxGeometry(W * 0.09, 0.025, cabL * 0.42), sx * W * 0.12, roofY + 0.042, cabZ + 0.08);
    }
  }
  if (kit.blower) addBlower(pb, beltY, half - L * 0.24);
  else if (kit.scoop) pb.part('dark', new THREE.BoxGeometry(W * 0.30, 0.11, L * 0.16), 0, beltY + 0.05, half - L * 0.24);

  if (kit.spoiler === 'lip') {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.88, 0.07, 0.16), 0, beltY + 0.07, -half + 0.12);
  }
  addSideMirrors(pb, W, beltY + 0.10, cabZ + cabL * 0.36);
  addFenderFlares(pb, [
    { x: -W * 0.5, y: R * 0.92, z: frontZ, r: R }, { x: W * 0.5, y: R * 0.92, z: frontZ, r: R },
    { x: -W * 0.5, y: R * 0.92, z: rearZ, r: R }, { x: W * 0.5, y: R * 0.92, z: rearZ, r: R }
  ], R, W, 'paint', 0.06);
  addCustomTaillights(pb, 'mustang', { W, H, R, tailY: chY + bodyH * 0.58, zBack: -half + 0.01 }, d.tailShape);
}

// 12) DEPORTIVO / SUPERCAR / RALLY GRUPO B (cuña baja, tomas laterales, alerón GT, difusor)
function buildSports(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 0.58;
  const bodyH = H * 0.44;
  const cabH = H * 0.42;
  const beltY = chY + bodyH;
  const roofY = beltY + cabH;

  // Cuerpo en cuña aerodinámica
  pb.part('paint', trapezoidBox(W * 1.00, W * 0.92, bodyH, L * 0.98, L * 0.86, -0.10), 0, chY + bodyH * 0.5, 0);
  // Cabina adelantada tipo motor central
  pb.part('paint2', new THREE.BoxGeometry(W * 0.68, 0.06, L * 0.24), 0, roofY, L * 0.02);
  pb.part('glass', trapezoidBox(W * 0.84, W * 0.68, cabH * 0.94, L * 0.56, L * 0.24, -0.02), 0, beltY + cabH * 0.46, L * 0.02);
  // Tomas laterales de aire + splitter + difusor trasero
  pb.part('dark', new THREE.BoxGeometry(W * 1.02, 0.08, 0.24), 0, chY + 0.02, half + 0.03);
  pb.part('dark', new THREE.BoxGeometry(W * 0.90, 0.16, 0.18), 0, chY + 0.08, -half - 0.01);
  for (const sx of [-1, 1]) {
    pb.part('dark', new THREE.BoxGeometry(0.14, bodyH * 0.54, L * 0.22), sx * W * 0.47, chY + bodyH * 0.46, -L * 0.12);
    pb.part('head', new THREE.BoxGeometry(W * 0.18, 0.10, 0.12), sx * W * 0.34, chY + bodyH * 0.62, half - 0.12, 0.22, 0, 0);
    pb.part('chrome', new THREE.CylinderGeometry(0.055, 0.06, 0.22, 8).rotateX(Math.PI / 2), sx * W * 0.22, chY + 0.10, -half + 0.02);
  }
  // Alerón GT trasero
  if (kit.spoiler === 'gt') {
    pb.part('paint2', new THREE.BoxGeometry(W * 0.94, 0.06, 0.28), 0, beltY + 0.28, -half + 0.18);
    for (const sx of [-1, 1]) pb.part('dark', new THREE.BoxGeometry(0.05, 0.28, 0.18), sx * W * 0.34, beltY + 0.14, -half + 0.18);
  }
  if (kit.rallyPods) {
    for (const ox of [-0.30, -0.10, 0.10, 0.30]) pb.part('head', new THREE.CylinderGeometry(0.075, 0.075, 0.08, 8).rotateX(Math.PI / 2), ox, chY + bodyH * 0.80, half - 0.04);
  }
  if (kit.stripes) pb.part('paint2', new THREE.BoxGeometry(W * 0.18, 0.03, L * 0.32), 0, beltY + 0.01, half - L * 0.22);
  addSideMirrors(pb, W, beltY + 0.08, L * 0.16);
  addCustomTaillights(pb, 'sports', { W, H, R, tailY: chY + bodyH * 0.68, zBack: -half + 0.02 }, d.tailShape);
}

// 13) BOCHO CLÁSICO & BAJA BUG (techo curvo icónico + salpicaderas redondas + motor expuesto en Baja Bug)
function buildBocho(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const isBaja = !!kit.bajaBug;
  const chY = isBaja ? R * 1.15 : R * 0.72;
  const bodyH = H * 0.34;
  const cabH = H * 0.44;
  const beltY = chY + bodyH;

  // Chasis + cuerpo central angosto + domo icónico del Escarabajo
  pb.part('dark', new THREE.BoxGeometry(W * 0.74, 0.14, L * 0.84), 0, chY, 0);
  pb.part('paint', trapezoidBox(W * 0.76, W * 0.72, bodyH, L * 0.90, L * 0.80), 0, chY + bodyH * 0.5, 0);
  const dome = baseShape();
  dome.moveTo(-L * 0.38, beltY);
  dome.quadraticCurveTo(-L * 0.18, beltY + cabH * 1.18, 0, beltY + cabH * 1.12);
  dome.quadraticCurveTo(L * 0.22, beltY + cabH * 0.96, L * 0.30, beltY);
  dome.closePath();
  pb.part('paint', extrudeProfile(dome, W * 0.72, 0.04), 0, 0, 0);
  // Ventanas laterales y parabrisas
  pb.part('glass', trapezoidBox(W * 0.76, W * 0.68, cabH * 0.64, L * 0.50, L * 0.30), 0, beltY + cabH * 0.42, -0.02);

  // Salpicaderas redondas icónicas + faros redondos cromados
  for (const sx of [-1, 1]) {
    const fW = isBaja ? 0.18 : 0.28;
    pb.part('paint', new THREE.CylinderGeometry(R * 1.16, R * 1.16, fW, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), sx * W * 0.42, R * 0.95, frontZ);
    pb.part('paint', new THREE.CylinderGeometry(R * 1.18, R * 1.18, fW, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), sx * W * 0.42, R * 0.95, rearZ);
    if (!isBaja) pb.part('dark', new THREE.BoxGeometry(0.24, 0.06, frontZ - rearZ - R * 1.4), sx * W * 0.42, chY + 0.04, 0);
    pb.part('chrome', new THREE.TorusGeometry(0.11, 0.024, 6, 12), sx * W * 0.36, chY + bodyH * 0.78, half - 0.10);
    pb.part('head', new THREE.SphereGeometry(0.10, 8, 6), sx * W * 0.36, chY + bodyH * 0.78, half - 0.08);
  }
  if (isBaja) {
    // Motor trasero expuesto + escapes stinger + defensa tubular Baja 1000
    pb.part('chrome', new THREE.BoxGeometry(W * 0.48, 0.34, 0.46), 0, chY + 0.26, -half + 0.04);
    pb.tube('chrome', 0, chY + 0.22, -half - 0.06, 0, chY + 0.68, -half - 0.36, 0.048, 7);
    pb.tube('dark', -W * 0.40, chY + 0.20, half + 0.08, W * 0.40, chY + 0.20, half + 0.08, 0.045, 6);
    if (kit.lightbar) addLightbar(pb, beltY + cabH + 0.06, 0.10, W * 0.56);
    if (kit.duneFlag) addDuneFlag(pb, -W * 0.34, beltY + 0.10, -half + 0.18);
  } else {
    pb.part('chrome', new THREE.BoxGeometry(W * 0.92, 0.12, 0.14), 0, chY + 0.12, half + 0.04);
    pb.part('chrome', new THREE.BoxGeometry(W * 0.92, 0.12, 0.14), 0, chY + 0.12, -half - 0.04);
  }
  addCustomTaillights(pb, 'bocho', { W, H, R, tailY: chY + bodyH * 0.64, zBack: -half + 0.04 }, d.tailShape);
}

// 14) MOTOS REALES (Street / Cross / Baja Enduro / Superbike / Chopper)
function buildMoto(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const mType = kit.motoType || 'street';
  const chY = R * 1.05;
  const isCross = mType === 'cross' || mType === 'baja';
  const isChopper = mType === 'chopper';
  const isSuper = mType === 'superbike';

  // Cuadro tubular + motor central + escape cromado
  pb.tube('dark', 0, chY + 0.34, frontZ * 0.52, 0, chY + 0.08, -0.05, 0.045, 6);
  pb.tube('dark', 0, chY + 0.34, frontZ * 0.52, 0, chY + 0.28, -L * 0.14, 0.042, 6);
  pb.tube('dark', 0, chY + 0.02, -0.05, 0, R, rearZ, 0.045, 6);
  pb.part('chrome', new THREE.BoxGeometry(0.30, 0.32, 0.42), 0, chY + 0.06, -0.04);
  pb.tube('chrome', 0.18, chY - 0.04, 0.06, 0.20, chY + (isCross ? 0.24 : 0.04), rearZ - 0.06, 0.048, 7);

  // Horquilla delantera telescópica + manubrio + puños
  const forkTopY = chY + (isChopper ? 0.62 : (isCross ? 0.68 : 0.52));
  const forkTopZ = frontZ * (isChopper ? 0.36 : 0.58);
  for (const sx of [-1, 1]) {
    pb.tube('chrome', sx * 0.13, R, frontZ, sx * 0.12, forkTopY, forkTopZ, 0.028, 6);
  }
  const barY = forkTopY + (isChopper ? 0.14 : 0.04);
  pb.tube('chrome', -0.34, barY, forkTopZ - 0.04, 0.34, barY, forkTopZ - 0.04, 0.022, 6);
  for (const sx of [-1, 1]) pb.part('dark', new THREE.CylinderGeometry(0.028, 0.028, 0.12, 6).rotateZ(Math.PI / 2), sx * 0.32, barY, forkTopZ - 0.04);

  // Tanque de gasolina esculpido + asiento + cola deportiva
  pb.part('paint', trapezoidBox(0.34, 0.24, 0.24, 0.56, 0.42), 0, chY + (isCross ? 0.46 : 0.38), L * 0.08);
  pb.part('dark', new THREE.BoxGeometry(0.28, 0.11, 0.56), 0, chY + (isChopper ? 0.24 : (isCross ? 0.44 : 0.34)), -L * 0.16);
  pb.part('paint', trapezoidBox(0.26, 0.18, 0.14, 0.46, 0.32), 0, chY + (isCross ? 0.44 : 0.34), -L * 0.32, isCross ? -0.18 : -0.08, 0, 0);

  // Salpicadera delantera (alta en Cross/Baja!) y carenado deportivo en Superbike
  if (isCross) {
    pb.part('paint', new THREE.BoxGeometry(0.18, 0.05, 0.54), 0, chY + 0.42, frontZ - 0.06, -0.18, 0, 0);
    pb.part('paint2', new THREE.BoxGeometry(0.22, 0.26, 0.06), 0, forkTopY - 0.06, forkTopZ + 0.10, -0.20, 0, 0);
    pb.part('head', new THREE.BoxGeometry(0.16, 0.10, 0.07), 0, forkTopY - 0.06, forkTopZ + 0.13);
  } else if (isSuper) {
    pb.part('paint', trapezoidBox(0.42, 0.32, 0.44, 0.68, 0.42), 0, chY + 0.30, L * 0.24);
    pb.part('glass', new THREE.BoxGeometry(0.28, 0.22, 0.06), 0, forkTopY + 0.04, forkTopZ + 0.14, -0.55, 0, 0);
    pb.part('head', new THREE.BoxGeometry(0.28, 0.09, 0.07), 0, chY + 0.38, frontZ + 0.04);
  } else {
    pb.part('chrome', new THREE.CylinderGeometry(0.10, 0.10, 0.12, 10).rotateX(Math.PI / 2), 0, forkTopY - 0.08, forkTopZ + 0.14);
    pb.part('head', new THREE.SphereGeometry(0.09, 8, 6), 0, forkTopY - 0.08, forkTopZ + 0.19);
  }
  addCustomTaillights(pb, 'moto', { W, H, R, tailY: chY + (isCross ? 0.46 : 0.36), zBack: -half + 0.08 }, d.tailShape);
}

// 15) CUATRIMOTO 4x4 DUNAS / RAPTOR 700
function buildAtv(pb, d, kit) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 1.15;
  pb.part('dark', new THREE.BoxGeometry(W * 0.48, 0.20, L * 0.74), 0, chY, 0);
  pb.part('paint', new THREE.BoxGeometry(W * 0.66, 0.24, L * 0.76), 0, chY + 0.18, 0.04);
  for (const sx of [-1, 1]) {
    pb.part('paint', new THREE.BoxGeometry(W * 0.30, 0.09, R * 1.45), sx * W * 0.42, chY + 0.26, frontZ - 0.04, 0.14, 0, 0);
    pb.part('paint', new THREE.BoxGeometry(W * 0.32, 0.09, R * 1.48), sx * W * 0.43, chY + 0.28, rearZ + 0.04, -0.10, 0, 0);
    pb.tube('dark', sx * W * 0.22, chY - 0.04, frontZ, sx * W * 0.44, R, frontZ, 0.036, 6);
    pb.tube('shock', sx * W * 0.36, R + 0.02, frontZ, sx * W * 0.24, chY + 0.26, frontZ, 0.036, 6);
    pb.tube('shock', sx * W * 0.36, R + 0.02, rearZ, sx * W * 0.24, chY + 0.28, rearZ, 0.036, 6);
  }
  pb.part('dark', new THREE.BoxGeometry(W * 0.34, 0.16, L * 0.36), 0, chY + 0.36, -L * 0.10);
  pb.part('paint2', new THREE.BoxGeometry(W * 0.38, 0.20, L * 0.24), 0, chY + 0.38, L * 0.18);
  pb.part('dark', new THREE.BoxGeometry(W * 0.62, 0.07, L * 0.22), 0, chY + 0.34, -L * 0.34);
  pb.part('chrome', new THREE.BoxGeometry(W * 0.60, 0.22, 0.08), 0, chY + 0.20, half - 0.04);
  pb.tube('chrome', 0, chY + 0.38, L * 0.24, 0, chY + 0.72, L * 0.18, 0.026, 6);
  pb.tube('chrome', -W * 0.32, chY + 0.72, L * 0.18, W * 0.32, chY + 0.72, L * 0.18, 0.024, 6);
  for (const sx of [-1, 1]) pb.part('head', new THREE.BoxGeometry(0.18, 0.10, 0.07), sx * W * 0.18, chY + 0.34, half - 0.06);
  if (kit.duneFlag) addDuneFlag(pb, -W * 0.30, chY + 0.36, -L * 0.38);
  addCustomTaillights(pb, 'atv4x4', { W, H, R, tailY: chY + 0.26, zBack: -half + 0.06 }, d.tailShape);
}

// 16) TRACTOR AGRÍCOLA REAL (cofre angosto expuesto, chimenea, cabina alta con pilares)
function buildTractor(pb, d) {
  const { L, W, H, R, frontZ, rearZ, half } = d;
  const chY = R * 0.92;
  const hoodL = L * 0.46;
  const cabL = L * 0.38;
  const hoodZ = half - hoodL * 0.5 - 0.12;
  const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.5;
  const hoodH = H * 0.34;
  const cabH = H * 0.62;

  pb.part('dark', new THREE.BoxGeometry(W * 0.42, 0.28, L * 0.86), 0, chY, 0);
  // Cofre angosto agrícola + parrilla frontal + chimenea
  pb.part('paint', new THREE.BoxGeometry(W * 0.44, hoodH, hoodL), 0, chY + hoodH * 0.54, hoodZ);
  pb.part('dark', new THREE.BoxGeometry(W * 0.38, hoodH * 0.76, 0.08), 0, chY + hoodH * 0.54, half - 0.10);
  pb.part('chrome', new THREE.CylinderGeometry(0.055, 0.07, H * 0.52, 8), W * 0.26, chY + hoodH + 0.24, hoodZ + 0.18);
  for (const sx of [-1, 1]) pb.part('head', new THREE.CylinderGeometry(0.09, 0.09, 0.08, 8).rotateX(Math.PI / 2), sx * W * 0.28, chY + hoodH * 0.62, half - 0.14);
  // Cabina alta agrícola acristalada + techo + guardafangos traseros
  pb.part('paint', new THREE.BoxGeometry(W * 0.66, 0.12, cabL), 0, chY + cabH + 0.20, cabZ);
  pb.part('glass', new THREE.BoxGeometry(W * 0.58, cabH * 0.72, cabL * 0.88), 0, chY + cabH * 0.64, cabZ);
  for (const sx of [-1, 1]) {
    pb.tube('dark', sx * W * 0.30, chY + 0.20, cabZ + cabL * 0.46, sx * W * 0.30, chY + cabH + 0.18, cabZ + cabL * 0.44, 0.04, 6);
    pb.tube('dark', sx * W * 0.30, chY + 0.20, cabZ - cabL * 0.46, sx * W * 0.30, chY + cabH + 0.18, cabZ - cabL * 0.44, 0.04, 6);
    pb.part('paint', new THREE.BoxGeometry(0.46, 0.10, 1.35), sx * W * 0.52, d.rearR * 2.02, rearZ);
  }
  addCustomTaillights(pb, 'tractor', { W: W * 0.72, H, R, tailY: chY + 0.55, zBack: cabZ - cabL * 0.5 - 0.02 }, d.tailShape);
}

// ---------------------------------------------------------------------------
// Ensamblaje principal
// ---------------------------------------------------------------------------
export function createVehicle(THREEArg, params = {}) {
  const p = {
    length: 4.2,
    width: 1.9,
    height: 1.4,
    wheelRadius: 0.42,
    wheelWidth: 0.32,
    color: '#ff5533',
    accentColor: '#222222',
    rimId: 'sport',
    bodyStyle: 'sports',
    kit: {},
    seed: 1234,
    turbo: false,
    turboLevel: 1,
    ...params
  };
  const L = Math.max(1.5, Number.isFinite(Number(p.length)) ? Number(p.length) : 4.2);
  const W = Math.max(0.65, Number.isFinite(Number(p.width)) ? Number(p.width) : 1.9);
  const H = Math.max(0.75, Number.isFinite(Number(p.height)) ? Number(p.height) : 1.4);
  const R = Math.max(0.2, Number.isFinite(Number(p.wheelRadius)) ? Number(p.wheelRadius) : 0.42);
  const WW = Math.max(0.12, Number.isFinite(Number(p.wheelWidth)) ? Number(p.wheelWidth) : 0.32);
  const rawStyle = p.bodyStyle === 'nimfuzz' ? 'avioneta' : p.bodyStyle;
  const style = BODY_STYLES.includes(rawStyle) ? rawStyle : 'sedan';
  const kit = (p.kit && typeof p.kit === 'object') ? p.kit : {};
  const safeColor = typeof p.color === 'string' && /^#?[0-9a-f]{3,8}$/i.test(p.color) ? p.color : '#d8d8d8';
  const safeAccent = typeof p.accentColor === 'string' && /^#?[0-9a-f]{3,8}$/i.test(p.accentColor) ? p.accentColor : '#222222';

  const paintPrimary = paintMaterial(safeColor);
  const paintSecondary = paintMaterial(safeAccent, 0.48, 0.25);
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

  // Grupo de chasis suspendido (permite compresión/rebote independiente de las ruedas en dunas!)
  const chassis = new THREE.Group();
  chassis.name = 'chassis_sprung';
  const body = new THREE.Group(); body.name = 'body';
  const accent = new THREE.Group(); accent.name = 'accent';
  const glass = new THREE.Group(); glass.name = 'glass';
  const lights = new THREE.Group(); lights.name = 'lights';
  chassis.add(body, accent, glass, lights);
  vehicle.add(chassis);

  const axles = {
    truck: { track: W * 0.46, base: L * 0.66, frontR: R, rearR: R },
    cargo_truck: { track: W * 0.45, base: L * 0.62, frontR: R, rearR: R },
    schoolbus: { track: W * 0.45, base: L * 0.62, frontR: R, rearR: R },
    bus_coach: { track: W * 0.45, base: L * 0.64, frontR: R, rearR: R },
    monster: { track: W * 0.42, base: L * 0.62, frontR: R, rearR: R },
    trophy: { track: W * 0.46, base: L * 0.64, frontR: R, rearR: R },
    buggy: { track: W * 0.47, base: L * 0.68, frontR: R, rearR: R * 1.06 },
    suv: { track: W * 0.48, base: L * 0.62, frontR: R, rearR: R },
    bocho: { track: W * 0.46, base: L * 0.58, frontR: R, rearR: R },
    sports: { track: W * 0.48, base: L * 0.64, frontR: R, rearR: R },
    mustang: { track: W * 0.48, base: L * 0.62, frontR: R, rearR: R },
    grandi10: { track: W * 0.47, base: L * 0.64, frontR: R, rearR: R },
    sedan: { track: W * 0.47, base: L * 0.62, frontR: R, rearR: R },
    pickup: { track: W * 0.48, base: L * 0.62, frontR: R, rearR: R },
    tractor: { track: W * 0.48, base: L * 0.58, frontR: Number.isFinite(Number(p.frontWheelRadius)) ? Number(p.frontWheelRadius) : R * 0.70, rearR: Number.isFinite(Number(p.rearWheelRadius)) ? Number(p.rearWheelRadius) : R * 1.24 },
    moto: { track: 0, base: L * 0.68, frontR: R, rearR: R },
    atv4x4: { track: W * 0.46, base: L * 0.64, frontR: R, rearR: R * 1.04 },
    avioneta: { track: W * 0.40, base: L * 0.72, frontR: R, rearR: R },
    jetski: { track: 0, base: L * 0.78, frontR: R, rearR: R }
  };
  const axle = axles[style] || axles.sedan;
  const frontZ = axle.base / 2;
  const rearZ = -axle.base / 2;
  const y0 = R * 0.38;
  const half = L / 2;

  const pb = new PartsBuilder({
    paint: body,
    paint2: accent,
    glass,
    chrome: body,
    dark: body,
    shock: accent,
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
  pb.mat('shock', shockMaterial(kit.shockColor || '#38d9ff'));
  pb.mat('head', headMat);
  pb.mat('tail', tailMat);

  const tireKind = style === 'monster'
    ? 'monster'
    : (['tractor', 'pickup', 'truck', 'atv4x4', 'trophy', 'buggy', 'suv', 'cargo_truck', 'schoolbus'].includes(style) || kit.bajaBug || kit.motoType === 'cross' || kit.motoType === 'baja'
      ? 'offroad' : 'road');

  const wheels = [];
  const makeWheel = (parent, name, x, z, radius, isFront, side, width) => {
    const wheel = createWheelGroup(parent, name, x, z, radius, width, isFront, side, p.rimId, rimMaterial, tireKind);
    wheels.push(wheel);
    return wheel;
  };

  let turboFx = null;
  let trailer = null;
  let trailerTailMat = null;
  let propRef = null;
  let planeY = 0;

  const d = { L, W, H, R, WW, y0, half, frontZ, rearZ, frontR: axle.frontR, rearR: axle.rearR, tailShape: p.taillightShape || 'classic' };

  if (style === 'pickup') {
    buildPickup(pb, d, kit);
  } else if (style === 'trophy') {
    buildTrophy(pb, d, kit);
  } else if (style === 'monster') {
    buildMonster(pb, d, kit);
  } else if (style === 'schoolbus') {
    buildSchoolBus(pb, d, kit);
  } else if (style === 'bus_coach') {
    buildBusCoach(pb, d, kit);
  } else if (style === 'cargo_truck') {
    buildCargoTruck(pb, d, kit);
  } else if (style === 'buggy') {
    buildBuggy(pb, d, kit);
  } else if (style === 'suv') {
    buildSuv(pb, d, kit);
  } else if (style === 'sedan') {
    buildSedan(pb, d, kit);
  } else if (style === 'grandi10') {
    buildHatch(pb, d, kit);
  } else if (style === 'mustang') {
    buildMuscle(pb, d, kit);
  } else if (style === 'sports') {
    buildSports(pb, d, kit);
  } else if (style === 'bocho') {
    buildBocho(pb, d, kit);
  } else if (style === 'moto') {
    buildMoto(pb, d, kit);
  } else if (style === 'atv4x4') {
    buildAtv(pb, d, kit);
  } else if (style === 'tractor') {
    buildTractor(pb, d);
  } else if (style === 'truck') {
    // ---- TRÁILER AMERICANO + SEMIRREMOLQUE ARTICULADO ----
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
    for (let i = -3; i <= 3; i++) pb.part('chrome', new THREE.BoxGeometry(0.055, H * 0.35, 0.16), i * (W * 0.072), chY + H * 0.25, half - 0.08);
    pb.part('chrome', new THREE.BoxGeometry(W * 0.98, 0.36, 0.26), 0, chY - 0.04, half + 0.02);
    const cabL = L * 0.34;
    const cabZ = hoodZ - hoodL * 0.5 - cabL * 0.48;
    pb.part('paint', new THREE.BoxGeometry(W * 0.92, H * 0.78, cabL), 0, chY + H * 0.44, cabZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.95, 0.22, cabL * 0.96), 0, chY + H * 0.28, cabZ);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.86, H * 0.22, cabL * 0.62), 0, chY + H * 0.92, cabZ - cabL * 0.14, -0.24, 0, 0);
    pb.part('glass', new THREE.BoxGeometry(W * 0.82, H * 0.28, 0.08), 0, chY + H * 0.62, cabZ + cabL * 0.5 + 0.01);
    pb.part('glass', new THREE.BoxGeometry(W * 0.94, H * 0.24, cabL * 0.46), 0, chY + H * 0.62, cabZ + cabL * 0.14);
    pb.part('chrome', new THREE.BoxGeometry(W * 0.90, 0.11, 0.26), 0, chY + H * 0.79, cabZ + cabL * 0.56, 0.22, 0, 0);
    for (let i = -2; i <= 2; i++) pb.part('head', new THREE.BoxGeometry(0.11, 0.07, 0.08), i * 0.32, chY + H * 0.86, cabZ + cabL * 0.48);
    for (const sx of [-1, 1]) {
      pb.part('chrome', new THREE.CylinderGeometry(0.085, 0.095, H * 0.98, 8), sx * W * 0.50, chY + H * 0.52, cabZ - cabL * 0.42);
      pb.part('chrome', new THREE.CylinderGeometry(0.28, 0.28, L * 0.26, 10).rotateX(Math.PI / 2), sx * W * 0.44, chY - 0.02, cabZ + 0.1);
      pb.part('chrome', new THREE.BoxGeometry(0.07, 0.44, 0.16), sx * W * 0.58, chY + H * 0.60, cabZ + cabL * 0.35);
    }
    pb.part('dark', new THREE.CylinderGeometry(0.55, 0.58, 0.16, 12), 0, chY + 0.20, rearZ + 0.55);
    addCustomTaillights(pb, 'truck', { W, H, R, tailY: chY + 0.22, zBack: -half + 0.04 }, d.tailShape);
  } else if (style === 'avioneta') {
    planeY = R * 2 + H * 0.4;
    const fusR = H * 0.26;
    const fusPts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const r = t < 0.15 ? fusR * (0.55 + t * 3) : (t < 0.72 ? fusR : fusR * (1 - ((t - 0.72) / 0.28) * 0.72));
      fusPts.push(new THREE.Vector2(Math.max(0.03, r), -L * 0.5 + L * t));
    }
    pb.part('paint', new THREE.LatheGeometry(fusPts, 14), 0, planeY, 0, Math.PI / 2, 0, 0);
    pb.part('glass', new THREE.SphereGeometry(H * 0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), 0, planeY + H * 0.05, L * 0.02);
    const chord = L * 0.36;
    const thick = H * 0.075;
    pb.part('paint', new THREE.BoxGeometry(W * 0.94, thick, chord), 0, planeY + H * 0.12, 0);
    for (const sx of [-1, 1]) pb.part('paint2', new THREE.BoxGeometry(W * 0.08, thick * 1.25, chord * 0.7), sx * W * 0.43, planeY + H * 0.12, 0);
    pb.part('paint2', trapezoidBox(0.06, 0.04, H * 0.48, 0.45, 0.24, -0.06), 0, planeY + H * 0.34, -L * 0.44);
    pb.part('paint', new THREE.BoxGeometry(W * 0.30, 0.05, 0.42), 0, planeY + H * 0.14, -L * 0.44);
    const noseZ = L * 0.5 + H * 0.05;
    pb.part('chrome', new THREE.CylinderGeometry(H * 0.05, H * 0.12, H * 0.16, 12).rotateX(Math.PI / 2), 0, planeY, noseZ);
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
    chassis.add(propRef);
    const gearX = Math.max(0.34, W * 0.085);
    const gearZ = -L * 0.06;
    for (const sx of [-1, 1]) {
      pb.part('chrome', new THREE.CylinderGeometry(0.022, 0.022, R * 2.2, 6), sx * gearX, R * 1.45, gearZ);
      makeWheel(vehicle, 'wheel' + (sx < 0 ? 'L' : 'R'), sx * gearX, gearZ, R, false, sx < 0 ? 'left' : 'right', WW);
    }
    pb.part('chrome', new THREE.CylinderGeometry(0.02, 0.02, R * 1.1, 6), 0, R * 0.85, -L * 0.44);
    makeWheel(vehicle, 'wheelT', 0, -L * 0.44, R * 0.62, false, 'center', WW);
  } else if (style === 'jetski') {
    const hull = baseShape();
    hull.moveTo(-half + 0.05, y0 + 0.12);
    hull.lineTo(half * 0.55, y0 + 0.15);
    hull.quadraticCurveTo(half * 0.8, y0 + 0.42, half * 0.62, y0 + 0.55);
    hull.quadraticCurveTo(half * 0.25, y0 + H * 0.92, L * 0.02, y0 + H * 0.66);
    hull.quadraticCurveTo(-L * 0.18, y0 + H * 0.7, -half * 0.6, y0 + H * 0.62);
    hull.lineTo(-half + 0.05, y0 + H * 0.45);
    hull.closePath();
    pb.part('paint', extrudeProfile(hull, W * 0.9, 0.04), 0, 0, 0);
    pb.part('paint2', new THREE.BoxGeometry(W * 0.94, H * 0.08, L * 0.34), 0, y0 + H * 0.52, L * 0.08);
    pb.part('dark', new THREE.BoxGeometry(W * 0.40, H * 0.28, L * 0.38), 0, y0 + H * 0.68, -L * 0.08);
    pb.tube('chrome', -W * 0.30, y0 + H * 0.92, L * 0.14, W * 0.30, y0 + H * 0.92, L * 0.14, 0.022, 6);
    pb.part('dark', new THREE.CylinderGeometry(H * 0.1, H * 0.12, H * 0.16, 10).rotateX(Math.PI / 2), 0, y0 + H * 0.3, -half + 0.02);
    pb.part('tail', new THREE.BoxGeometry(W * 0.3, 0.05, 0.04), 0, y0 + H * 0.5, -half + 0.04);
    pb.part('head', new THREE.SphereGeometry(H * 0.07, 8, 6), 0, y0 + H * 0.42, half - 0.05);
  }

  // Semirremolque para Tráiler (caja seca, cisterna o plataforma)
  if (style === 'truck') {
    const boxL = 7.6;
    const boxW = W * 1.02;
    const boxH = H * 0.94;
    const boxY = R * 2.0 + boxH * 0.5;
    const tType = kit.trailerType || 'box';
    const tb = new PartsBuilder({ paint: body, paint2: accent, dark: body, chrome: body, tail: lights, head: lights });
    trailerTailMat = tailMaterial(p.taillightColor || '#ff2424');
    tb.mat('paint', paintSecondary);
    tb.mat('paint2', paintPrimary);
    tb.mat('dark', darkMaterial());
    tb.mat('chrome', chromeMaterial());
    tb.mat('tail', trailerTailMat);
    tb.mat('head', headMat);
    tb.part('dark', new THREE.BoxGeometry(boxW * 0.72, 0.26, boxL * 0.92), 0, R * 1.85, -boxL * 0.42);
    if (tType === 'tanker') {
      const tr = Math.min(boxW * 0.48, boxH * 0.48);
      tb.part('chrome', new THREE.CylinderGeometry(tr, tr, boxL * 0.94, 14).rotateX(Math.PI / 2), 0, R * 2.0 + tr + 0.08, -boxL * 0.42);
      tb.part('paint2', new THREE.CylinderGeometry(tr + 0.02, tr + 0.02, boxL * 0.24, 14).rotateX(Math.PI / 2), 0, R * 2.0 + tr + 0.08, -boxL * 0.42);
    } else if (tType === 'flatbed') {
      tb.part('dark', new THREE.BoxGeometry(boxW, 0.24, boxL), 0, R * 2.0 + 0.14, -boxL * 0.42);
      tb.part('paint2', new THREE.BoxGeometry(boxW * 0.82, boxH * 0.56, boxL * 0.68), 0, R * 2.0 + boxH * 0.34, -boxL * 0.42);
    } else {
      tb.part('paint', new THREE.BoxGeometry(boxW, boxH, boxL), 0, boxY, -boxL * 0.42);
      tb.part('paint2', new THREE.BoxGeometry(boxW + 0.04, boxH * 0.24, boxL * 0.96), 0, boxY - boxH * 0.05, -boxL * 0.42);
    }
    tb.part('chrome', new THREE.BoxGeometry(boxW * 0.94, 0.16, 0.14), 0, R * 1.15, -boxL * 0.91);
    addCustomTaillights(tb, 'truck', { W: boxW, H: boxH, R, tailY: R * 1.75, zBack: -boxL * 0.92 }, p.taillightShape || 'tribar');
    trailer = new THREE.Group();
    trailer.name = 'trailer';
    trailer.position.set(0, 0, rearZ + 0.55);
    vehicle.add(trailer);
    tb.build().forEach(m => trailer.add(m));
    const trailerWheels = [];
    for (const tz of [-boxL * 0.68, -boxL * 0.82]) {
      for (const sx of [-1, 1]) {
        trailerWheels.push(createWheelGroup(trailer, 'semiWheel_' + tz + '_' + sx, sx * axle.track, tz, R * 0.96, WW * 1.15, false, sx < 0 ? 'left' : 'right', p.rimId, rimMaterial, 'offroad'));
      }
    }
    trailer.userData.wheels = trailerWheels;
  }

  // Remolque articulado para Tractor
  if (style === 'tractor') {
    const tb = new PartsBuilder({ paint2: accent, dark: body, chrome: body, tail: lights });
    trailerTailMat = tailMaterial(p.taillightColor || '#ff2424');
    tb.mat('paint2', paintSecondary);
    tb.mat('dark', darkMaterial());
    tb.mat('chrome', chromeMaterial());
    tb.mat('tail', trailerTailMat);
    const bedL = L * 0.78;
    const bedY = axle.rearR * 0.72;
    tb.part('dark', new THREE.BoxGeometry(W * 0.94, 0.12, bedL), 0, bedY, 0);
    for (const sx of [-1, 1]) tb.part('paint2', new THREE.BoxGeometry(0.10, H * 0.24, bedL), sx * W * 0.44, bedY + H * 0.14, 0);
    tb.part('paint2', new THREE.BoxGeometry(W * 0.94, H * 0.24, 0.10), 0, bedY + H * 0.14, -bedL * 0.48);
    tb.part('paint2', new THREE.BoxGeometry(W * 0.94, H * 0.24, 0.10), 0, bedY + H * 0.14, bedL * 0.48);
    tb.part('chrome', new THREE.CylinderGeometry(0.05, 0.05, 0.85, 6).rotateX(Math.PI / 2), 0, bedY, bedL * 0.5 + 0.36);
    trailer = new THREE.Group();
    trailer.name = 'trailer';
    trailer.position.set(0, 0, -L * 0.58);
    vehicle.add(trailer);
    tb.build().forEach(m => trailer.add(m));
    const trailerWheels = [];
    for (const sx of [-1, 1]) {
      trailerWheels.push(createWheelGroup(trailer, 'trailerWheel' + (sx < 0 ? 'L' : 'R'), sx * axle.track, -L * 0.22, axle.rearR * 0.72, WW, false, sx < 0 ? 'left' : 'right', p.rimId, rimMaterial, 'offroad'));
    }
    trailer.userData.wheels = trailerWheels;
  }

  // Ruedas del vehículo principal
  if (style === 'moto') {
    makeWheel(vehicle, 'wheelF', 0, frontZ, R, true, 'center', WW);
    makeWheel(vehicle, 'wheelR', 0, rearZ, R, false, 'center', WW * 1.15);
  } else if (style === 'truck') {
    makeWheel(vehicle, 'wheelFL', -axle.track, frontZ, axle.frontR, true, 'left', WW);
    makeWheel(vehicle, 'wheelFR', axle.track, frontZ, axle.frontR, true, 'right', WW);
    makeWheel(vehicle, 'wheelRL1', -axle.track, rearZ + 0.88, axle.rearR, false, 'left', WW * 1.22);
    makeWheel(vehicle, 'wheelRR1', axle.track, rearZ + 0.88, axle.rearR, false, 'right', WW * 1.22);
    makeWheel(vehicle, 'wheelRL2', -axle.track, rearZ - 0.35, axle.rearR, false, 'left', WW * 1.22);
    makeWheel(vehicle, 'wheelRR2', axle.track, rearZ - 0.35, axle.rearR, false, 'right', WW * 1.22);
  } else if (kit.dualRear) {
    makeWheel(vehicle, 'wheelFL', -axle.track, frontZ, axle.frontR, true, 'left', WW);
    makeWheel(vehicle, 'wheelFR', axle.track, frontZ, axle.frontR, true, 'right', WW);
    makeWheel(vehicle, 'wheelRL1', -axle.track, rearZ + 0.62, axle.rearR, false, 'left', WW * 1.18);
    makeWheel(vehicle, 'wheelRR1', axle.track, rearZ + 0.62, axle.rearR, false, 'right', WW * 1.18);
    makeWheel(vehicle, 'wheelRL2', -axle.track, rearZ - 0.56, axle.rearR, false, 'left', WW * 1.18);
    makeWheel(vehicle, 'wheelRR2', axle.track, rearZ - 0.56, axle.rearR, false, 'right', WW * 1.18);
  } else if (style !== 'avioneta' && style !== 'jetski') {
    const rearWidth = style === 'tractor' ? WW * 1.45 : (style === 'atv4x4' || style === 'buggy' ? WW * 1.18 : WW * 1.08);
    makeWheel(vehicle, 'wheelFL', -axle.track, frontZ, axle.frontR, true, 'left', WW);
    makeWheel(vehicle, 'wheelFR', axle.track, frontZ, axle.frontR, true, 'right', WW);
    makeWheel(vehicle, 'wheelRL', -axle.track, rearZ, axle.rearR, false, 'left', rearWidth);
    makeWheel(vehicle, 'wheelRR', axle.track, rearZ, axle.rearR, false, 'right', rearWidth);
  }

  pb.build();

  // Haz real de faros (solo activo de noche en el vehículo conducido)
  const headBeam = new THREE.SpotLight(0xfff2cc, 0, 58, 0.62, 0.5, 1.25);
  headBeam.position.set(0, y0 + H * 0.45, half * 0.92);
  headBeam.target.position.set(0, y0 + H * 0.05, half + 16);
  headBeam.castShadow = false;
  headBeam.visible = false;
  chassis.add(headBeam, headBeam.target);

  const lightMaterials = { head: headMat, tail: tailMat, trailerTail: trailerTailMat };
  const setLights = (night, brake, active) => {
    const n = !!night;
    const b = !!brake;
    headMat.emissiveIntensity = n ? 1.75 : 0.05;
    const tailI = b ? 2.8 : (n ? 0.95 : 0.14);
    tailMat.emissiveIntensity = tailI;
    if (trailerTailMat) trailerTailMat.emissiveIntensity = tailI;
    const beamOn = n && !!active;
    headBeam.visible = beamOn;
    headBeam.intensity = beamOn ? 30 : 0;
  };
  setLights(false, false, false);

  if (p.turbo) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.55, 7),
      new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff4400, emissiveIntensity: 1.4, roughness: 0.3 })
    );
    flame.rotation.x = Math.PI / 2;
    flame.position.set(style === 'moto' || style === 'avioneta' || style === 'jetski' ? 0 : W * 0.26, R + 0.22, -half - 0.04);
    flame.visible = false;
    accent.add(flame);
    turboFx = { flame };
  }

  const hitMeshes = [];
  chassis.traverse(child => { if (child.isMesh && child !== (turboFx && turboFx.flame)) hitMeshes.push(child); });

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
    chassis,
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
      ? { x: 0, y: R + H * 0.42, z: -L * 0.10, scale: 0.78 }
      : style === 'atv4x4'
        ? { x: 0, y: R * 1.15 + 0.44, z: -L * 0.08, scale: 0.82 }
      : style === 'buggy'
        ? { x: -W * 0.14, y: R * 1.15 + 0.22, z: -L * 0.06, scale: 0.80 }
      : style === 'avioneta'
        ? { x: 0, y: planeY + H * 0.28, z: -L * 0.1, scale: 0.8 }
      : style === 'jetski'
        ? { x: 0, y: y0 + H * 0.92, z: -L * 0.04, scale: 0.78 }
        : null,
    camera: style === 'moto'
      ? { x: 0, y: R + H * 0.82, z: -L * 0.02 }
      : style === 'atv4x4'
        ? { x: 0, y: R * 1.15 + 0.95, z: -L * 0.02 }
      : style === 'monster'
        ? { x: 0, y: H * 0.88, z: L * 0.22 }
      : style === 'avioneta'
        ? { x: 0, y: planeY + H * 0.50, z: L * 0.08 }
      : style === 'jetski'
        ? { x: 0, y: y0 + H * 1.0, z: -L * 0.02 }
        : { x: 0, y: y0 + H * 0.90, z: half * 0.82 },
    update: (dt, motion = {}) => {
      const speed = motion.speed || 0;
      const steer = motion.steer || 0;
      const turbo = !!motion.turbo;
      const suspOffset = Number.isFinite(motion.suspOffset) ? motion.suspOffset : 0;
      const wheelDroop = Number.isFinite(motion.wheelDroop) ? motion.wheelDroop : 0;
      const bodyPitch = Number.isFinite(motion.bodyPitch) ? motion.bodyPitch : 0;
      const bodyRoll = Number.isFinite(motion.bodyRoll) ? motion.bodyRoll : 0;

      for (const wheel of wheels) {
        wheel.spinPivot.rotation.x -= (speed * dt) / Math.max(0.15, wheel.radius);
        if (wheel.isFront) wheel.steerPivot.rotation.y = steer * 0.55;
        // Las ruedas cuelgan al saltar (droop) y suben en compresión de aterrizaje
        wheel.group.position.y = wheel.baseY - wheelDroop;
      }
      if (trailer) {
        for (const wheel of trailer.userData.wheels || []) {
          wheel.spinPivot.rotation.x -= (speed * dt) / Math.max(0.15, wheel.radius);
        }
        trailer.rotation.y += (-steer * 0.55 - trailer.rotation.y) * Math.min(1, dt * 4);
      }

      if (style === 'avioneta') {
        const t = performance.now() * 0.001;
        chassis.rotation.z = -steer * Math.min(1, Math.abs(speed) / 10) * 0.4;
        chassis.position.y = Math.sin(t * 2.6) * 0.02;
        if (propRef) propRef.rotation.z += dt * (9 + Math.abs(speed) * 1.1);
      } else if (style === 'jetski') {
        const t = performance.now() * 0.001;
        chassis.rotation.z = -steer * Math.min(1, Math.abs(speed) / 9) * 0.18;
        chassis.position.y = Math.sin(t * 3.0) * 0.03;
      } else {
        // Suspensión dinámica real del chasis (compresión + rebote + cabeceo + inclinación)
        chassis.position.y = suspOffset;
        chassis.rotation.x = bodyPitch;
        if (style === 'moto') {
          const motoLean = -steer * Math.min(1, Math.abs(speed) / 7) * 0.36;
          chassis.rotation.z = motoLean + bodyRoll * 0.4;
        } else {
          chassis.rotation.z = bodyRoll;
        }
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
      child.castShadow = lodProxy.includes(child);
      child.receiveShadow = true;
    }
  });
  return vehicle;
}
