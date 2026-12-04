import * as THREE from 'three';
import { mulberry32 } from './rallyNoise.js';

const PLACE = {
  rock: { base: 3.2, spread: 13, scale: [0.55, 2.3], tilt: 0.55 },
  tree: { base: 5.5, spread: 16, scale: [0.7, 1.55], tilt: 0.08 },
  lamp: { base: 0.6, spread: 3.6, scale: [0.85, 1.18], tilt: 0.05 },
  ruin: { base: 5, spread: 13, scale: [0.7, 1.7], tilt: 0.16 }
};

export class RallyDecor {
  constructor(track) {
    this.track = track;
    this.group = new THREE.Group();
    this.group.name = 'rally_decor';
    track.group.add(this.group);
    this.rng = mulberry32((track.terrain.seed ^ 0xD3C0DE) >>> 0);
    const themeDecor = (track.theme && track.theme.decor) || {};
    const cfgDecor = track.config && track.config.decor ? track.config.decor : {};
    const density = Math.max(0, Number(cfgDecor.density) || 1);
    this.palette = { ...themeDecor, ...cfgDecor };
    this.build('rock', Math.round((cfgDecor.rocks ?? themeDecor.rocks ?? 40) * density));
    this.build('tree', Math.round((cfgDecor.trees ?? themeDecor.trees ?? 30) * density));
    this.build('lamp', Math.round((cfgDecor.lamps ?? themeDecor.lamps ?? 12) * density));
    this.build('ruin', Math.round((cfgDecor.ruins ?? themeDecor.ruins ?? 8) * density));
  }

  build(type, count) {
    if (count <= 0) return;
    const rule = PLACE[type];
    const palette = this.palette;
    const items = [];
    const half = this.track.width / 2 + 2.4;
    let guard = 0;
    while (items.length < count && guard < count * 12) {
      guard++;
      const s = this.track.samples[Math.floor(this.rng() * this.track.samples.length)];
      if (this.track.inBarrierGap(s.t)) continue;
      const side = this.rng() < 0.5 ? -1 : 1;
      const lateral = half + rule.base + this.rng() * rule.spread;
      const x = s.x + s.nx * side * lateral + (this.rng() - 0.5) * 2.2;
      const z = s.z + s.nz * side * lateral + (this.rng() - 0.5) * 2.2;
      if (this.track.nearShortcut(x, z, 4.5)) continue;
      if (Math.abs(x) > 320 || Math.abs(z) > 320) continue;
      items.push(this.makeItem(type, x, z, rule));
      if (type === 'ruin' && this.rng() < 0.45 && items.length < count) {
        items.push(this.makeItem(type, x + (this.rng() - 0.5) * 3.4, z + (this.rng() - 0.5) * 3.4, rule));
      }
    }
    if (!items.length) return;
    this.buildInstanced(type, items);
  }

  makeItem(type, x, z, rule) {
    const rng = this.rng;
    const y = this.track.terrain.groundHeightAt(x, z);
    const s = rule.scale[0] + rng() * (rule.scale[1] - rule.scale[0]);
    return {
      x,
      y,
      z,
      rx: (rng() - 0.5) * 2 * rule.tilt,
      ry: rng() * Math.PI * 2,
      rz: (rng() - 0.5) * 2 * rule.tilt,
      sx: s * (0.85 + rng() * 0.3),
      sy: s * (0.9 + rng() * 0.35),
      sz: s * (0.85 + rng() * 0.3)
    };
  }

  buildInstanced(type, items) {
    const palette = this.palette;
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const material = (color, emissive = 0) => new THREE.MeshStandardMaterial({
      color,
      emissive: emissive || color,
      emissiveIntensity: emissive ? 0.85 : 0,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true
    });
    if (type === 'rock') {
      const geo = new THREE.DodecahedronGeometry(1, 0);
      const mesh = new THREE.InstancedMesh(geo, material(palette.rock || 0x77705f), items.length);
      this.apply(mesh, items, matrix, quat, euler, pos, scale, 0.38);
      mesh.castShadow = true;
      this.group.add(mesh);
    } else if (type === 'tree') {
      const trunkGeo = new THREE.CylinderGeometry(0.2, 0.34, 1.6, 5);
      const foliageGeo = new THREE.ConeGeometry(1.25, 2.9, 6);
      foliageGeo.translate(0, 2.1, 0);
      const trunk = new THREE.InstancedMesh(trunkGeo, material(palette.trunk || 0x6b4a2e), items.length);
      const foliage = new THREE.InstancedMesh(foliageGeo, material(palette.foliage || 0x4e8f3f), items.length);
      this.apply(trunk, items, matrix, quat, euler, pos, scale, 0);
      this.apply(foliage, items, matrix, quat, euler, pos, scale, 0);
      trunk.castShadow = true;
      foliage.castShadow = true;
      this.group.add(trunk);
      this.group.add(foliage);
    } else if (type === 'lamp') {
      const poleGeo = new THREE.CylinderGeometry(0.07, 0.11, 3.1, 6);
      const headGeo = new THREE.SphereGeometry(0.27, 8, 6);
      headGeo.translate(0, 3.15, 0);
      const pole = new THREE.InstancedMesh(poleGeo, material(palette.lamp || 0x33322e), items.length);
      const head = new THREE.InstancedMesh(
        headGeo,
        new THREE.MeshStandardMaterial({
          color: palette.lampLight || 0xffd166,
          emissive: palette.lampLight || 0xffd166,
          emissiveIntensity: 0.95,
          roughness: 0.4
        }),
        items.length
      );
      this.apply(pole, items, matrix, quat, euler, pos, scale, 0);
      this.apply(head, items, matrix, quat, euler, pos, scale, 0);
      pole.castShadow = true;
      this.group.add(pole);
      this.group.add(head);
    } else if (type === 'ruin') {
      const geo = new THREE.BoxGeometry(1.15, 2.5, 0.9);
      const mesh = new THREE.InstancedMesh(geo, material(palette.ruin || 0x9a938a), items.length);
      this.apply(mesh, items, matrix, quat, euler, pos, scale, 1.0);
      mesh.castShadow = true;
      this.group.add(mesh);
    }
  }

  apply(mesh, items, matrix, quat, euler, pos, scale, sink) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      pos.set(item.x, item.y + sink, item.z);
      euler.set(item.rx, item.ry, item.rz);
      quat.setFromEuler(euler);
      scale.set(item.sx, item.sy, item.sz);
      matrix.compose(pos, quat, scale);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
    this.track.group.remove(this.group);
  }
}
