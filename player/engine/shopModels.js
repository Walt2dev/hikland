import * as THREE from 'three';

function standard(color, opts = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({
    color,
    roughness: 0.55,
    metalness: 0.15
  }, opts));
}

function glowMat(color, intensity = 0.6) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.4,
    metalness: 0.1
  });
}

function glassMat(color, opacity = 0.55) {
  return new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.15,
    metalness: 0.1
  });
}

function add(group, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  group.add(mesh);
  return mesh;
}

const CERAMIC = () => standard('#e8edf4', { roughness: 0.35, metalness: 0.05 });
const DARK = () => standard('#2a2f38', { roughness: 0.5 });
const METAL = () => standard('#aeb6c2', { roughness: 0.3, metalness: 0.75 });
const WOOD = () => standard('#7a5230', { roughness: 0.8, metalness: 0.05 });

function bottle(color) {
  const group = new THREE.Group();
  const body = add(group, new THREE.CylinderGeometry(0.2, 0.22, 0.55, 18), glassMat(color, 0.82), 0, 0, 0);
  body.material.emissive = new THREE.Color(color);
  body.material.emissiveIntensity = 0.22;
  add(group, new THREE.CylinderGeometry(0.09, 0.14, 0.16, 14), glassMat(color, 0.7), 0, 0.35, 0);
  add(group, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), standard('#c9a06a', { roughness: 0.7 }), 0, 0.47, 0);
  add(group, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16), standard('#f0e7d2', { roughness: 0.7 }), 0, 0.05, 0);
  return group;
}

function jar(color, glow = 0) {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.24, 0.24, 0.42, 18), glassMat('#cfe8ff', 0.4), 0, 0, 0);
  add(group, new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16), glow ? glowMat(color, 0.8) : standard(color, { roughness: 0.7 }), 0, -0.04, 0);
  add(group, new THREE.CylinderGeometry(0.26, 0.26, 0.06, 18), standard('#b9895a', { roughness: 0.8 }), 0, 0.24, 0);
  return group;
}

function flower(color) {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.025, 0.035, 0.5, 8), standard('#7bbf5a', { roughness: 0.8 }), 0, 0.05, 0);
  const petalMat = standard(color, { roughness: 0.6 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(group, new THREE.SphereGeometry(0.1, 8, 6), petalMat, Math.cos(a) * 0.13, 0.34, Math.sin(a) * 0.13, 0, 0, 0);
  }
  add(group, new THREE.SphereGeometry(0.075, 8, 6), standard('#ffd166', { roughness: 0.6 }), 0, 0.36, 0);
  return group;
}

function mushroom(color, glow = false) {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.05, 0.07, 0.3, 8), standard('#d9e6c2', { roughness: 0.8 }), 0, 0, 0);
  const cap = add(group, new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glow ? glowMat(color, 0.85) : standard(color, { roughness: 0.6 }), 0, 0.16, 0);
  cap.scale.y = 0.7;
  return group;
}

function alga(color) {
  const group = new THREE.Group();
  const mat = standard(color, { roughness: 0.7 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(group, new THREE.ConeGeometry(0.05, 0.5 + (i % 2) * 0.12, 4), mat, Math.cos(a) * 0.09, 0.14, Math.sin(a) * 0.09, Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3);
  }
  return group;
}

function seedPouch() {
  const group = new THREE.Group();
  const bag = add(group, new THREE.SphereGeometry(0.24, 14, 10), standard('#b98a5a', { roughness: 0.85 }), 0, -0.02, 0);
  bag.scale.set(1, 1.15, 0.8);
  add(group, new THREE.CylinderGeometry(0.1, 0.12, 0.12, 12), standard('#8a5a34', { roughness: 0.8 }), 0, 0.22, 0);
  const seed = add(group, new THREE.IcosahedronGeometry(0.11, 0), glowMat('#cfe8ff', 0.9), 0, 0.36, 0);
  seed.scale.set(1, 0.7, 1);
  return group;
}

function cards() {
  const group = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    add(group, new THREE.BoxGeometry(0.28, 0.4, 0.012), standard(i % 2 ? '#f2f4f8' : '#c62828', { roughness: 0.5 }), 0, 0, i * 0.01, 0, 0, (i - 2) * 0.16);
  }
  return group;
}

function rope() {
  const group = new THREE.Group();
  const mat = standard('#d9c39a', { roughness: 0.85 });
  add(group, new THREE.TorusGeometry(0.26, 0.05, 8, 22), mat, 0, 0.05, 0, Math.PI / 2, 0, 0);
  add(group, new THREE.TorusGeometry(0.22, 0.05, 8, 22), mat, 0, 0.11, 0, Math.PI / 2, 0, 0.3);
  add(group, new THREE.TorusGeometry(0.18, 0.05, 8, 22), mat, 0, 0.17, 0, Math.PI / 2, 0, -0.2);
  return group;
}

function silk() {
  const group = new THREE.Group();
  const mat = standard('#ff7bd0', { roughness: 0.4, side: THREE.DoubleSide, metalness: 0.05 });
  for (let i = 0; i < 3; i++) {
    add(group, new THREE.PlaneGeometry(0.5, 0.4, 6, 6), mat, -0.08 + i * 0.08, -0.05 + i * 0.06, 0, -0.5 + i * 0.2, 0.2 * i, 0.4);
  }
  return group;
}

function itr() {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.18, 0.18, 0.2, 18), DARK(), 0, 0, 0, Math.PI / 2, 0, 0);
  add(group, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), METAL(), 0, 0, 0, Math.PI / 2, 0, 0);
  add(group, new THREE.CylinderGeometry(0.006, 0.006, 1.1, 6), glassMat('#dff7ff', 0.5), 0, 0.1, 0);
  return group;
}

function wand() {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.035, 0.045, 0.72, 10), DARK(), 0, 0, 0, 0, 0, 0.5);
  add(group, new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10), standard('#f2f4f8', { roughness: 0.4 }), 0.18, 0.32, 0, 0, 0, 0.5);
  add(group, new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10), standard('#f2f4f8', { roughness: 0.4 }), -0.18, -0.32, 0, 0, 0, 0.5);
  return group;
}

function cape() {
  const group = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({
    color: '#9fd8ff',
    transparent: true,
    opacity: 0.35,
    roughness: 0.15,
    metalness: 0.4,
    side: THREE.DoubleSide
  });
  const body = add(group, new THREE.ConeGeometry(0.42, 1.0, 18, 1, true), cloth, 0, 0, 0);
  body.rotation.y = 0.3;
  add(group, new THREE.TorusGeometry(0.2, 0.05, 8, 18), METAL(), 0, 0.48, 0, Math.PI / 2, 0, 0);
  return group;
}

function kite(extra) {
  const group = new THREE.Group();
  const fabric = standard('#5ee7ff', { roughness: 0.6, side: THREE.DoubleSide });
  const wing = add(group, new THREE.ConeGeometry(0.44, 0.64, 4), fabric, 0, 0, 0, Math.PI, Math.PI / 4, 0);
  wing.scale.z = 0.12;
  add(group, new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), WOOD(), 0, 0, 0, 0, 0, 0.78);
  add(group, new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), WOOD(), 0, 0, 0, 0, 0, -0.78);
  if (extra) add(group, new THREE.BoxGeometry(0.16, 0.16, 0.16), standard('#ffd166', { roughness: 0.6 }), 0, -0.5, 0);
  return group;
}

function parachute() {
  const group = new THREE.Group();
  const canopy = add(group, new THREE.SphereGeometry(0.46, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), standard('#ff8a5c', { roughness: 0.6, side: THREE.DoubleSide }), 0, 0.35, 0);
  canopy.scale.y = 0.62;
  const lineMat = standard('#e8f8ff', { roughness: 0.4 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(group, new THREE.CylinderGeometry(0.006, 0.006, 0.52, 5), lineMat, Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16, Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
  }
  add(group, new THREE.BoxGeometry(0.16, 0.12, 0.12), standard('#c9a06a', { roughness: 0.7 }), 0, -0.18, 0);
  return group;
}

function glider() {
  const group = new THREE.Group();
  const wing = add(group, new THREE.ConeGeometry(0.5, 0.9, 3), standard('#9be36a', { roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0, Math.PI, 0, 0);
  wing.scale.z = 0.16;
  add(group, new THREE.BoxGeometry(0.08, 0.08, 0.4), DARK(), 0, -0.05, 0.12);
  return group;
}

function anchor() {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), METAL(), 0, 0, 0);
  add(group, new THREE.TorusGeometry(0.09, 0.025, 6, 14), METAL(), 0, 0.42, 0, Math.PI / 2, 0, 0);
  add(group, new THREE.BoxGeometry(0.4, 0.04, 0.04), METAL(), 0, 0.16, 0);
  add(group, new THREE.ConeGeometry(0.07, 0.18, 8), METAL(), -0.2, 0.04, 0, Math.PI, 0, 0.5);
  add(group, new THREE.ConeGeometry(0.07, 0.18, 8), METAL(), 0.2, 0.04, 0, Math.PI, 0, -0.5);
  return group;
}

function lens(long) {
  const group = new THREE.Group();
  const barrel = long ? 0.36 : 0.18;
  add(group, new THREE.CylinderGeometry(0.14, 0.16, barrel, 18), DARK(), 0, 0, 0, 0, 0, Math.PI / 2);
  add(group, new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18), METAL(), barrel / 2, 0, 0, 0, 0, Math.PI / 2);
  add(group, new THREE.CylinderGeometry(0.15, 0.15, 0.02, 18), glassMat('#6fd8ff', 0.6), barrel / 2 + 0.035, 0, 0, 0, 0, Math.PI / 2);
  add(group, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), METAL(), -barrel / 2, 0, 0, 0, 0, Math.PI / 2);
  return group;
}

function filterDisc(color) {
  const group = new THREE.Group();
  add(group, new THREE.TorusGeometry(0.19, 0.03, 8, 20), METAL(), 0, 0, 0, Math.PI / 2, 0, 0);
  add(group, new THREE.CylinderGeometry(0.18, 0.18, 0.015, 20), glassMat(color, 0.75), 0, 0, 0);
  return group;
}

function crystal() {
  const group = new THREE.Group();
  add(group, new THREE.OctahedronGeometry(0.28, 0), glassMat('#bfe9ff', 0.6), 0, 0, 0);
  const core = add(group, new THREE.OctahedronGeometry(0.16, 0), glowMat('#5ee7ff', 0.9), 0, 0, 0);
  core.rotation.y = 0.6;
  return group;
}

function frame(wood) {
  const group = new THREE.Group();
  const mat = wood ? WOOD() : METAL();
  const w = 0.5;
  const h = 0.4;
  add(group, new THREE.BoxGeometry(w, 0.05, 0.05), mat, 0, h / 2, 0);
  add(group, new THREE.BoxGeometry(w, 0.05, 0.05), mat, 0, -h / 2, 0);
  add(group, new THREE.BoxGeometry(0.05, h, 0.05), mat, -w / 2, 0, 0);
  add(group, new THREE.BoxGeometry(0.05, h, 0.05), mat, w / 2, 0, 0);
  add(group, new THREE.PlaneGeometry(w - 0.05, h - 0.05), standard('#0d1a2a', { roughness: 0.4, side: THREE.DoubleSide }), 0, 0, 0);
  return group;
}

function paintCan(color, metallic) {
  const group = new THREE.Group();
  add(group, new THREE.CylinderGeometry(0.24, 0.24, 0.4, 18), METAL(), 0, 0, 0);
  add(group, new THREE.CylinderGeometry(0.245, 0.245, 0.16, 18), standard(color, { roughness: metallic ? 0.25 : 0.8, metalness: metallic ? 0.7 : 0.05 }), 0, -0.05, 0);
  add(group, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 18), METAL(), 0, 0.21, 0);
  add(group, new THREE.TorusGeometry(0.09, 0.02, 6, 14), METAL(), 0, 0.27, 0, Math.PI / 2, 0, 0);
  return group;
}

function skate() {
  const group = new THREE.Group();
  const deck = add(group, new THREE.BoxGeometry(1.0, 0.06, 0.28), standard('#2f333a', { roughness: 0.6 }), 0, 0.12, 0);
  deck.rotation.z = 0.04;
  add(group, new THREE.BoxGeometry(0.9, 0.02, 0.24), glowMat('#5ee7ff', 0.5), 0, 0.155, 0);
  for (const sx of [-0.32, 0.32]) {
    add(group, new THREE.CylinderGeometry(0.07, 0.07, 0.09, 12), standard('#ffb45e', { roughness: 0.5 }), sx, 0.0, 0.13, Math.PI / 2, 0, 0);
    add(group, new THREE.CylinderGeometry(0.07, 0.07, 0.09, 12), standard('#ffb45e', { roughness: 0.5 }), sx, 0.0, -0.13, Math.PI / 2, 0, 0);
  }
  return group;
}

function laptop() {
  const group = new THREE.Group();
  add(group, new THREE.BoxGeometry(0.6, 0.04, 0.42), DARK(), 0, 0, 0);
  const screen = add(group, new THREE.BoxGeometry(0.6, 0.4, 0.03), DARK(), 0, 0.19, -0.2, -0.18, 0, 0);
  add(group, new THREE.PlaneGeometry(0.52, 0.32), glowMat('#5ee7ff', 0.55), 0, 0.19, -0.18, -0.18, 0, 0);
  return group;
}

function moduleBox() {
  const group = new THREE.Group();
  add(group, new THREE.BoxGeometry(0.5, 0.3, 0.3), standard('#3a3f46', { roughness: 0.5 }), 0, 0, 0);
  add(group, new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), METAL(), 0.1, 0.1, 0.16, Math.PI / 2, 0, 0);
  add(group, new THREE.SphereGeometry(0.04, 8, 6), glowMat('#7dffae', 0.8), -0.12, 0.08, 0.16);
  return group;
}

function book(color) {
  const group = new THREE.Group();
  add(group, new THREE.BoxGeometry(0.36, 0.5, 0.09), standard(color, { roughness: 0.6 }), 0, 0, 0);
  add(group, new THREE.BoxGeometry(0.32, 0.46, 0.06), standard('#f0e7d2', { roughness: 0.8 }), 0.015, 0, 0.02);
  add(group, new THREE.BoxGeometry(0.34, 0.05, 0.07), standard('#ffd166', { roughness: 0.5 }), 0, 0.18, 0.01);
  return group;
}

function cup(drink, flavor) {
  const group = new THREE.Group();
  const drinkColors = { americano: '#4a2a18', moka: '#3a1c10', latte: '#b98a5a', capuchino: '#e8d5b5' };
  add(group, new THREE.CylinderGeometry(0.26, 0.28, 0.04, 20), CERAMIC(), 0, -0.16, 0);
  add(group, new THREE.CylinderGeometry(0.19, 0.15, 0.26, 20), CERAMIC(), 0, 0, 0);
  add(group, new THREE.CylinderGeometry(0.17, 0.14, 0.02, 20), standard(drinkColors[drink] || '#4a2a18', { roughness: 0.3 }), 0, 0.12, 0);
  add(group, new THREE.TorusGeometry(0.09, 0.025, 8, 16, Math.PI), CERAMIC(), 0.2, 0, 0, 0, 0, -Math.PI / 2);
  if (flavor === 'vainilla') {
    add(group, new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), standard('#fff2d0', { roughness: 0.6 }), 0.02, 0.2, 0, 0, 0, 0.4);
    add(group, new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), standard('#fff2d0', { roughness: 0.6 }), -0.04, 0.2, 0.02, 0, 0.4, 0.1);
  } else if (flavor === 'crema_irlandesa') {
    const cream = add(group, new THREE.SphereGeometry(0.09, 10, 8), standard('#fff6e8', { roughness: 0.5 }), 0, 0.15, 0);
    cream.scale.y = 0.7;
  } else if (flavor === 'chocolate') {
    add(group, new THREE.BoxGeometry(0.09, 0.05, 0.09), standard('#5a3218', { roughness: 0.6 }), 0.02, 0.15, 0);
  } else if (flavor === 'avellana') {
    add(group, new THREE.SphereGeometry(0.06, 10, 8), standard('#8a5a30', { roughness: 0.6 }), 0, 0.16, 0);
  }
  const steamMat = glassMat('#e8f8ff', 0.28);
  add(group, new THREE.CylinderGeometry(0.008, 0.014, 0.24, 6), steamMat, 0.05, 0.32, 0, 0, 0, 0.16);
  add(group, new THREE.CylinderGeometry(0.008, 0.014, 0.2, 6), steamMat, -0.04, 0.3, 0.02, 0, 0, -0.14);
  return group;
}

function floraModel(id) {
  if (id.startsWith('hongo')) return mushroom(id === 'hongo_brillante' ? '#5ee7ff' : '#b07a4a', id === 'hongo_brillante');
  if (id.startsWith('alga')) return alga('#4fc49a');
  return flower(id === 'flor_desierto' ? '#e0a35a' : '#c9e36a');
}

const TONIC_COLORS = {
  tonico_vision: '#66e3ff',
  tonico_pulmon: '#7dffae',
  tonico_vigor: '#b6ff5e',
  tonico_adaptacion: '#ffb45e'
};

export function createShopItemModel(type, id) {
  const key = String(id || '');
  if (type === 'flora') return floraModel(key);

  if (type === 'botanica') {
    if (key === 'semilla_lunar') return seedPouch();
    if (key === 'esporas_cultivables') return jar('#9dffcf', 1);
    if (key === 'extracto_concentrado') return bottle('#5a2a1a');
    if (TONIC_COLORS[key]) return bottle(TONIC_COLORS[key]);
    return bottle('#7ddc8a');
  }

  if (type === 'ilusionismo') {
    if (key === 'baraja_precision') return cards();
    if (key === 'cuerdas_rutina') return rope();
    if (key === 'panuelos_seda') return silk();
    if (key === 'hilo_invisible') return itr();
    if (key === 'varita') return wand();
    if (key === 'capa_refraccion') return cape();
    return cards();
  }

  if (type === 'aeronautica') {
    if (key === 'cometa_carga') return kite(true);
    if (key === 'cometa_acrobatica') return kite(false);
    if (key === 'paracaidas_rapido') return parachute();
    if (key === 'planeador') return glider();
    if (key === 'ancla_viento') return anchor();
    return kite(false);
  }

  if (type === 'optica') {
    if (key === 'lente_gran_angular') return lens(false);
    if (key === 'lente_tele') return lens(true);
    if (key === 'filtro_ir') return filterDisc('#ff5a3c');
    if (key === 'filtro_nocturno') return filterDisc('#7dffae');
    if (key === 'cristal_observatorio') return crystal();
    if (key === 'marco_madera') return frame(true);
    if (key === 'marco_metal') return frame(false);
    if (key === 'pintura_mate') return paintCan('#2f333a', false);
    if (key === 'pintura_metalica') return paintCan('#93a0b0', true);
    if (key === 'pintura_neon') return paintCan('#2bffc6', true);
    if (key === 'pintura_camaleon') return paintCan('#6a5cff', true);
    return lens(false);
  }

  if (type === 'tecno') {
    if (key === 'patin_electrico') return skate();
    if (key === 'computadora') return laptop();
    if (key === 'modulo_diagnostico') return moduleBox();
    if (key === 'libro_astrobiologia') return book('#3a6ea8');
    if (key === 'libro_paradojas') return book('#8a4ab0');
    if (key === 'libro_civilizaciones') return book('#c9962a');
    return book('#3a6ea8');
  }

  if (type === 'cafeteria') {
    const [drink, flavor] = key.split('_');
    const flavorKey = key.indexOf('crema_irlandesa') >= 0 ? 'crema_irlandesa'
      : key.indexOf('vainilla') >= 0 ? 'vainilla'
        : key.indexOf('chocolate') >= 0 ? 'chocolate'
          : key.indexOf('avellana') >= 0 ? 'avellana' : '';
    return cup(drink, flavorKey || flavor);
  }

  if (type === 'flora') return floraModel(key);
  return new THREE.Group();
}

export function disposeModel(model) {
  if (!model) return;
  model.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  });
}
