import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';

const WONDER_IDS = new Set([
  'castle', 'abundancia', 'arua_temple', 'bazaar', 'golf',
  'chapel', 'crystal_towers', 'venice', 'town_hall', 'great_well', 'parque_am'
]);

function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness != null ? o.roughness : 0.85,
    metalness: o.metalness != null ? o.metalness : 0,
    flatShading: o.flat !== false,
    transparent: !!o.transparent,
    opacity: o.opacity != null ? o.opacity : 1,
    emissive: o.emissive != null ? o.emissive : 0x000000,
    emissiveIntensity: o.emissiveIntensity != null ? o.emissiveIntensity : 0,
    side: o.side || THREE.FrontSide,
    depthWrite: o.depthWrite !== false
  });
}

function addMesh(parent, geo, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.receive !== false;
  parent.add(m);
  return m;
}

function box(parent, w, h, d, material, x, y, z, o) {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z, o);
}
function cyl(parent, rt, rb, h, seg, material, x, y, z, o) {
  return addMesh(parent, new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z, o);
}
function cone(parent, r, h, seg, material, x, y, z, o) {
  return addMesh(parent, new THREE.ConeGeometry(r, h, seg), material, x, y, z, o);
}
function sphere(parent, r, seg, material, x, y, z, o) {
  return addMesh(parent, new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1)), material, x, y, z, o);
}
function solid(ctx, x, y, z, hx, hy, hz) {
  ctx.colliders.push(ctx.boxCollider(x, y, z, hx, hy, hz));
}
function platform(ctx, x, z, r, y) {
  ctx.world.staticPlatforms.push({ x, z, r, y, chunkKey: ctx.chunkKey, maxRise: 1.0 });
}
function platformRect(ctx, cx, cz, halfX, halfZ, step, y, r) {
  for (let x = -halfX; x <= halfX; x += step) {
    for (let z = -halfZ; z <= halfZ; z += step) {
      platform(ctx, cx + x, cz + z, r, y);
    }
  }
}
function pointLight(parent, x, y, z, color, intensity, distance) {
  const l = new THREE.PointLight(color, intensity, distance, 1.4);
  l.position.set(x, y, z);
  l.castShadow = false;
  parent.add(l);
  return l;
}

function barrel(g, x, y, z, wood, band, s = 1) {
  const h = 1.1 * s;
  cyl(g, 0.5 * s, 0.5 * s, h, 10, wood, x, y + h / 2, z);
  cyl(g, 0.53 * s, 0.53 * s, 0.08, 10, band, x, y + h * 0.25, z, { cast: false });
  cyl(g, 0.53 * s, 0.53 * s, 0.08, 10, band, x, y + h * 0.75, z, { cast: false });
}
function crate(g, x, y, z, s, wood, ry = 0) {
  box(g, s, s, s, wood, x, y + s / 2, z, { ry });
  box(g, s * 1.02, 0.06, s * 1.02, mat(0x000000, { roughness: 1 }), x, y + s - 0.03, z, { ry, cast: false });
}
function sacks(g, x, y, z, material, count = 3) {
  for (let i = 0; i < count; i++) {
    const m = sphere(g, 0.42, 8, material, x + (i - 1) * 0.8, y + 0.35, z + (i % 2) * 0.4);
    m.scale.set(1, 1.2, 1);
  }
}
function lantern(g, x, y, z, color, glowColor) {
  cyl(g, 0.05, 0.07, 2.4, 6, mat(0x3a3a40, { metalness: 0.6, roughness: 0.5 }), x, y + 1.2, z);
  sphere(g, 0.22, 8, mat(glowColor || color, { emissive: glowColor || color, emissiveIntensity: 1.1, roughness: 0.3 }), x, y + 2.5, z, { cast: false });
}
function candle(g, x, y, z, h = 0.6) {
  cyl(g, 0.07, 0.08, h, 6, mat(0xe8e0c8, { roughness: 0.8 }), x, y + h / 2, z, { cast: false });
  sphere(g, 0.07, 6, mat(0xffd070, { emissive: 0xffb030, emissiveIntensity: 1.2 }), x, y + h + 0.06, z, { cast: false });
}
function rug(g, x, y, z, w, d, color) {
  box(g, w, 0.06, d, mat(color, { roughness: 0.95 }), x, y + 0.04, z, { cast: false });
}
function banner(g, x, y, z, w, h, color) {
  box(g, w, h, 0.08, mat(color, { roughness: 0.9 }), x, y, z, { cast: false });
  box(g, w * 0.78, 0.16, 0.12, mat(0xd4b25a, { metalness: 0.6, roughness: 0.4 }), x, y + h * 0.42, z, { cast: false });
}
function statue(g, x, y, z, stone, gold) {
  cyl(g, 1.0, 1.2, 1.4, 8, stone, x, y + 0.7, z);
  box(g, 0.4, 1.2, 0.4, stone, x - 0.45, y + 1.4, z);
  box(g, 0.4, 1.2, 0.4, stone, x + 0.45, y + 1.4, z);
  box(g, 1.2, 0.9, 0.5, stone, x, y + 1.55, z);
  sphere(g, 0.32, 8, stone, x, y + 2.35, z);
  box(g, 0.9, 0.12, 0.9, gold, x, y + 1.45, z, { cast: false });
}
function plant(g, x, y, z, potMat) {
  cyl(g, 0.4, 0.3, 0.5, 8, potMat, x, y + 0.25, z);
  cone(g, 0.55, 1.2, 6, mat(0x3f8a4a, { roughness: 0.9 }), x, y + 1.1, z);
  cone(g, 0.4, 0.9, 6, mat(0x4faa58, { roughness: 0.9 }), x, y + 1.55, z);
}
function bench(g, x, y, z, ry, wood) {
  box(g, 2.4, 0.18, 0.7, wood, x, y + 0.55, z, { ry });
  box(g, 2.4, 0.45, 0.12, wood, x, y + 0.85, z - Math.cos(ry) * 0.3, { ry });
  for (const s of [-1, 1]) box(g, 0.14, 0.5, 0.6, wood, x + Math.cos(ry) * s * 1.0, y + 0.27, z + Math.sin(ry) * s * 1.0, { ry });
}
function animal(g, x, y, z, ry, bodyColor, legColor) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = ry;
  box(grp, 1.5, 0.75, 0.65, mat(bodyColor, { roughness: 0.9 }), 0, 1.0, 0);
  box(grp, 0.55, 0.5, 0.55, mat(bodyColor, { roughness: 0.9 }), 0.95, 1.15, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(grp, 0.16, 0.9, 0.16, mat(legColor, { roughness: 0.95 }), sx * 0.5, 0.45, sz * 0.22);
  g.add(grp);
}

function buildCastle(ctx) {
  const { group: g, lm, terrain } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const marble = mat(0xf2ecdc, { roughness: 0.6 });
  const trim = mat(0xcbb68e, { roughness: 0.8 });
  const wood = mat(0x6b3f22, { roughness: 0.95 });
  const gold = mat(0xd4b25a, { metalness: 0.7, roughness: 0.3 });
  const red = mat(0x7a1f2a, { roughness: 0.8 });
  const bannerMat = mat(0x2a4a8a, { roughness: 0.8 });

  box(g, 66, 1.2, 44, trim, bx, y0 + 0.6, bz, { cast: false });
  platformRect(ctx, bx, bz, 28, 18, 8, y0 + 1.2, 6.5);
  for (let i = 0; i < 4; i++) {
    const sz = bz + 21 - i * 1.2;
    box(g, 22, 0.3, 1.3, trim, bx, y0 + 0.15 + i * 0.3, sz, { cast: false });
    platform(ctx, bx, sz, 11, y0 + 0.3 + i * 0.3);
  }
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const cx = bx + i * 5.4;
    cyl(g, 0.85, 0.95, 9, 10, marble, cx, y0 + 5.7, bz + 20);
    solid(ctx, cx, y0 + 5.7, bz + 20, 1.0, 4.5, 1.0);
  }
  box(g, 1.2, 9, 38, marble, bx - 22, y0 + 5.7, bz - 1);
  solid(ctx, bx - 22, y0 + 5.7, bz - 1, 0.6, 4.5, 19);
  box(g, 1.2, 9, 38, marble, bx + 22, y0 + 5.7, bz - 1);
  solid(ctx, bx + 22, y0 + 5.7, bz - 1, 0.6, 4.5, 19);
  box(g, 45.2, 9, 1.2, marble, bx, y0 + 5.7, bz - 20);
  solid(ctx, bx, y0 + 5.7, bz - 20, 22.6, 4.5, 0.6);
  box(g, 18, 9, 1.2, marble, bx - 13.5, y0 + 5.7, bz + 20);
  solid(ctx, bx - 13.5, y0 + 5.7, bz + 20, 9, 4.5, 0.6);
  box(g, 18, 9, 1.2, marble, bx + 13.5, y0 + 5.7, bz + 20);
  solid(ctx, bx + 13.5, y0 + 5.7, bz + 20, 9, 4.5, 0.6);
  box(g, 9, 2.6, 1.2, marble, bx, y0 + 7.7, bz + 20);
  solid(ctx, bx, y0 + 7.7, bz + 20, 4.5, 1.3, 0.6);
  for (const sx of [-1, 1]) {
    box(g, 0.9, 8, 15, marble, bx + sx * 10.5, y0 + 5.2, bz - 8);
    box(g, 2.2, 3.2, 0.9, marble, bx + sx * 10.5, y0 + 4.4, bz - 1.4);
  }
  box(g, 11, 0.7, 8, trim, bx, y0 + 1.55, bz - 15);
  solid(ctx, bx, y0 + 1.55, bz - 15, 5.5, 0.35, 4);
  box(g, 2.4, 1.1, 2.2, red, bx, y0 + 2.5, bz - 16.4);
  box(g, 2.4, 3.4, 0.5, red, bx, y0 + 3.6, bz - 17.4);
  box(g, 2.9, 0.4, 2.7, gold, bx, y0 + 2.0, bz - 16.4);
  box(g, 0.5, 7.2, 4.2, wood, bx - 4.7, y0 + 4.8, bz + 20.6, { ry: 0.55 });
  box(g, 0.5, 7.2, 4.2, wood, bx + 4.7, y0 + 4.8, bz + 20.6, { ry: -0.55 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = bx + sx * 25, tz = bz + sz * 19;
      cyl(g, 3.2, 3.6, 17, 10, trim, tx, y0 + 8.5, tz);
      cone(g, 4.2, 3.4, 10, red, tx, y0 + 18.6, tz);
      solid(ctx, tx, y0 + 8.5, tz, 3.6, 8.5, 3.6);
    }
  }
  box(g, 46, 0.8, 40, trim, bx, y0 + 10.6, bz - 1, { cast: false });
  addMesh(g, new THREE.CylinderGeometry(4.4, 4.4, 40.5, 3), trim, bx, y0 + 12.2, bz - 1, { rx: Math.PI / 2, cast: false });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box(g, 0.2, 3.2, 2.0, bannerMat, bx + sx * 21.2, y0 + 6.4, bz - 12 + i * 8, { cast: false });
    }
  }
  pointLight(g, bx, y0 + 6.5, bz - 10, 0xffd9a0, 4.5, 34);
  pointLight(g, bx, y0 + 6.5, bz - 17, 0xffb070, 3, 26);
  pointLight(g, bx, y0 + 3.0, bz + 16, 0xffe0b0, 2.4, 20);
  rug(g, bx, y0 + 1.2, bz - 6, 5, 26, 0x7a1f2a);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const tx = bx + sx * 14, tz = bz - 4 - i * 9;
      box(g, 3.2, 0.2, 1.6, wood, tx, y0 + 2.1, tz, { cast: false });
      for (const s of [-1, 1]) box(g, 0.2, 0.9, 0.2, wood, tx + s * 1.3, y0 + 1.65, tz);
      crate(g, tx, y0 + 1.2, tz + 3.2, 1.0, wood, ctx.rng() * Math.PI);
      barrel(g, tx - 2.6, y0 + 1.2, tz - 2.2, wood, gold, 1);
    }
    statue(g, bx + sx * 18, y0 + 1.2, bz + 14, marble, gold);
    banner(g, bx + sx * 21.2, y0 + 6.5, bz + 5, 2.2, 4.2, sx > 0 ? 0x2a4a8a : 0x8a2a2a);
    for (let i = 0; i < 3; i++) candle(g, bx + sx * 3.4, y0 + 1.2, bz - 10 - i * 3, 0.9);
  }
}

function buildAbundancia(ctx) {
  const { group: g, lm, terrain, rng } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const wood = mat(0x7a5230, { roughness: 0.95 });
  const woodDark = mat(0x5a3a20, { roughness: 0.95 });
  const straw = mat(0xd8b84a, { roughness: 0.95 });
  const gold = mat(0xe8c85a, { metalness: 0.65, roughness: 0.3, emissive: 0x5a4300, emissiveIntensity: 0.4 });
  const stone = mat(0xb8b0a0, { roughness: 0.9 });
  const water = mat(0x2f8fbf, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.8 });

  cyl(g, 16, 16, 0.3, 32, stone, bx, y0 + 0.15, bz, { cast: false });
  for (const [ox, oz] of [[-44, -20], [44, -20], [-44, 24], [44, 24]]) {
    const items = [];
    for (let ix = -4; ix <= 4; ix++) {
      for (let iz = -3; iz <= 3; iz++) {
        const x = bx + ox + ix * 1.7;
        const z = bz + oz + iz * 1.7;
        const y = terrain.heightAt(x, z);
        items.push({ x, y: y + 0.55, z, sx: 1, sy: 0.8 + rng() * 0.5, sz: 1, ry: rng() * Math.PI });
      }
    }
    ctx.addInstanced(g, new THREE.ConeGeometry(0.2, 1.2, 4), gold, items, { cast: false });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = bx + Math.cos(a) * 10, z = bz + Math.sin(a) * 10;
    sphere(g, 0.55, 8, gold, x, y0 + 0.7, z);
  }
  const sx0 = bx - 38, sz0 = bz + 6;
  box(g, 20, 7, 13, wood, sx0, y0 + 3.5, sz0);
  box(g, 22, 1.2, 15, woodDark, sx0, y0 + 7.2, sz0);
  addMesh(g, new THREE.ConeGeometry(9, 4, 4), mat(0x8a4a2a), sx0, y0 + 9.6, sz0, { ry: Math.PI / 4 });
  solid(ctx, sx0, y0 + 3.5, sz0, 10, 3.5, 6.5);
  for (const side of [-1, 1]) {
    box(g, 0.6, 5, 10, woodDark, sx0 + side * 6, y0 + 2.5, sz0 + 0.5);
    box(g, 8, 1.0, 1.2, woodDark, sx0 + side * 3, y0 + 5.0, sz0 + 5.4);
  }
  for (let i = 0; i < 3; i++) box(g, 2.2, 1.4, 1.6, straw, sx0 - 5 + i * 2.6, y0 + 0.7, sz0 + 4.6);
  const cx = bx + 38, cz = bz + 10;
  addMesh(g, new THREE.CylinderGeometry(6, 6, 3.2, 18, 1, true), stone, cx, y0 + 1.6, cz, { cast: false });
  cyl(g, 6.2, 6.2, 0.4, 18, stone, cx, y0 + 0.2, cz, { cast: false });
  cyl(g, 5.4, 5.4, 0.12, 20, water, cx, y0 + 1.5, cz, { cast: false });
  solid(ctx, cx, y0 + 1.6, cz - 5.6, 6, 1.6, 0.7);
  solid(ctx, cx, y0 + 1.6, cz + 5.6, 6, 1.6, 0.7);
  solid(ctx, cx - 5.6, y0 + 1.6, cz, 0.7, 1.6, 6);
  solid(ctx, cx + 5.6, y0 + 1.6, cz, 0.7, 1.6, 6);
  cyl(g, 0.3, 0.3, 7, 8, woodDark, cx - 4.6, y0 + 6, cz);
  cyl(g, 0.3, 0.3, 7, 8, woodDark, cx + 4.6, y0 + 6, cz);
  box(g, 10, 0.4, 0.4, woodDark, cx, y0 + 9.4, cz);
  for (let i = 0; i < 6; i++) {
    addMesh(g, new THREE.TorusGeometry(0.22, 0.06, 5, 8), gold, cx + (i % 2 ? 0.12 : -0.12), y0 + 8.4 - i * 0.55, cz, { rx: i % 2 ? 0 : Math.PI / 2, cast: false });
  }
  box(g, 1.0, 1.0, 1.0, woodDark, cx, y0 + 4.6, cz);
  for (let i = 0; i < 3; i++) {
    ctx.spawns.push({ type: 'npc', x: bx + (rng() * 2 - 1) * 18, z: bz + (rng() * 2 - 1) * 18, role: 'ambient_village' });
  }
  for (let i = 0; i < 2; i++) animal(g, sx0 - 12 + i * 4, y0, sz0 - 2, 1.2, 0xb08a5a, 0x6a4a30);
  for (let i = 0; i < 4; i++) chicken(g, sx0 + (rng() * 2 - 1) * 8, y0 + 0.05, sz0 + (rng() * 2 - 1) * 6, rng() * Math.PI * 2, mat(0xf0f0e8), mat(0xe8c85a));
  box(g, 6, 0.5, 1.2, stone, sx0, y0 + 0.9, sz0 - 6);
  box(g, 5.4, 0.2, 0.9, water, sx0, y0 + 1.05, sz0 - 6, { cast: false });
  barrel(g, bx - 12, y0, bz + 6, wood, gold, 1);
  barrel(g, bx - 10.6, y0, bz + 7, wood, gold, 0.9);
  barrel(g, bx + 12, y0, bz - 8, wood, gold, 1);
  crate(g, bx - 14, y0, bz + 1, 1.0, woodDark, 0.3);
  crate(g, bx - 12.8, y0, bz + 1.4, 0.8, woodDark, 0.8);
  sacks(g, bx + 14, y0, bz + 2, mat(0xc8a868, { roughness: 0.9 }), 3);
  box(g, 3.2, 1.0, 0.2, woodDark, bx + 16, y0 + 1.2, bz + 8, { ry: 0.4 });
}

function buildAruaTemple(ctx) {
  const { group: g, lm, terrain } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const ice = mat(0xbfe6ff, { roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.82, emissive: 0x2a5a8a, emissiveIntensity: 0.25 });
  const stone = mat(0xc8d8dd, { roughness: 0.85 });
  const glow = mat(0x8fe0ff, { emissive: 0x3aa0ff, emissiveIntensity: 0.9, roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    cyl(g, 19 - i * 2.6, 19 - i * 2.6, 0.8, 24, stone, bx, y0 + 0.4 + i * 0.8, bz, { cast: false });
    platform(ctx, bx, bz, 17 - i * 2.4, y0 + 0.8 + i * 0.8);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = bx + Math.cos(a) * 12, z = bz + Math.sin(a) * 12;
    cyl(g, 0.7, 0.9, 8, 8, ice, x, y0 + 6, z);
    solid(ctx, x, y0 + 6, z, 0.9, 4, 0.9);
    cone(g, 0.5, 2.2, 6, glow, x, y0 + 11.2, z);
  }
  cyl(g, 6, 7, 1.4, 20, stone, bx, y0 + 3.1, bz, { cast: false });
  cyl(g, 4.6, 4.6, 0.3, 20, mat(0x7fd0ff, { emissive: 0x2a80c0, emissiveIntensity: 0.6 }), bx, y0 + 3.8, bz);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    cone(g, 0.7, 3.6 + (i % 3), 5, glow, bx + Math.cos(a) * 2.4, y0 + 5.6, bz + Math.sin(a) * 2.4);
  }
  addMesh(g, new THREE.CylinderGeometry(10, 10, 0.5, 10), ice, bx, y0 + 13, bz, { cast: false });
  pointLight(g, bx, y0 + 6, bz, 0x8fd8ff, 3.4, 30);
  for (let i = 0; i < 14; i++) {
    const a = ctx.rng() * Math.PI * 2;
    const r = 5 + ctx.rng() * 14;
    cone(g, 0.3 + ctx.rng() * 0.4, 1.2 + ctx.rng() * 2.4, 5, glow, bx + Math.cos(a) * r, y0 + 3.2, bz + Math.sin(a) * r);
  }
  for (const sx of [-1, 1]) lantern(g, bx + sx * 15, y0 + 2.4, bz + 6, 0x8fd8ff, 0x6ac8ff);
  for (let i = 0; i < 10; i++) {
    const a = ctx.rng() * Math.PI * 2;
    const r = 8 + ctx.rng() * 14;
    cyl(g, 1.2 + ctx.rng() * 2, 1.2 + ctx.rng() * 2, 0.08, 10, mat(0xe8f4ff, { roughness: 0.8 }), bx + Math.cos(a) * r, y0 + 0.16, bz + Math.sin(a) * r, { cast: false });
  }
}

function buildBazaar(ctx) {
  const { group: g, lm, terrain, rng } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const sand = mat(0xd8b070, { roughness: 0.95 });
  const stone = mat(0xc8a878, { roughness: 0.9 });
  const wood = mat(0x7a5230, { roughness: 0.95 });
  const gold = mat(0xe8c85a, { metalness: 0.6, roughness: 0.35 });
  const awningColors = [0xb84a6a, 0x4a7ac8, 0x4a9a6a, 0xc88a3a, 0x8a5ab8];
  cyl(g, 18, 18, 0.2, 28, sand, bx, y0 + 0.1, bz, { cast: false });
  cyl(g, 2.2, 3.0, 0.8, 4, stone, bx, y0 + 0.5, bz, { cast: false, ry: Math.PI / 4 });
  cyl(g, 0.7, 1.5, 16, 4, stone, bx, y0 + 8.8, bz, { ry: Math.PI / 4 });
  cone(g, 0.9, 1.6, 4, gold, bx, y0 + 17.6, bz, { ry: Math.PI / 4 });
  solid(ctx, bx, y0 + 8, bz, 1.6, 8, 1.6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const sx = bx + Math.cos(a) * 11, sz = bz + Math.sin(a) * 11;
    const ry = -a;
    const color = awningColors[i % awningColors.length];
    const cloth = mat(color, { roughness: 0.85 });
    for (const s of [-1, 1]) {
      cyl(g, 0.1, 0.1, 3.2, 6, wood, sx + Math.cos(a) * s * 1.8, y0 + 1.6, sz + Math.sin(a) * s * 1.8);
    }
    box(g, 4.4, 0.25, 3.4, cloth, sx, y0 + 3.2, sz, { ry });
    box(g, 3.4, 0.9, 2.2, wood, sx, y0 + 0.75, sz, { ry });
    solid(ctx, sx, y0 + 0.75, sz, 1.8, 0.45, 1.2);
    for (let k = 0; k < 3; k++) {
      box(g, 0.7, 0.7, 0.7, mat(k % 2 ? 0x9a6a3a : 0xc89a5a), sx + Math.cos(ry) * (k - 1) * 0.9, y0 + 1.55, sz + Math.sin(ry) * (k - 1) * 0.9, { ry });
    }
  }
  const wx = bx + 22, wz = bz - 10;
  box(g, 4.2, 1.4, 2.2, wood, wx, y0 + 1.0, wz);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      cyl(g, 0.7, 0.7, 0.3, 10, wood, wx + s * 1.7, y0 + 0.35, wz + f * 1.3, { rx: Math.PI / 2 });
    }
  }
  for (let i = 0; i < 3; i++) {
    ctx.spawns.push({ type: 'npc', x: bx + (rng() * 2 - 1) * 14, z: bz + (rng() * 2 - 1) * 14, role: 'ambient_village' });
  }
  rug(g, bx, y0 + 0.12, bz, 9, 9, 0x7a2a3a);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    lantern(g, bx + Math.cos(a) * 15, y0 + 0.2, bz + Math.sin(a) * 15, 0xffd070, 0xffb040);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 14 + (i % 2) * 4;
    const m = sphere(g, 0.4, 8, mat(i % 2 ? 0xd88a3a : 0x8ab04a, { roughness: 0.9 }), bx + Math.cos(a) * r, y0 + 0.35, bz + Math.sin(a) * r);
    m.scale.set(1, 1.15, 1);
  }
  for (let i = 0; i < 3; i++) {
    barrel(g, wx - 3 + i * 1.2, y0, wz + 3, wood, gold, 0.9);
    crate(g, wx + 3 + i * 1.1, y0, wz - 2, 0.8, wood, i * 0.5);
  }
  box(g, 16, 0.08, 2.4, mat(0x4a7ac8, { roughness: 0.9 }), bx, y0 + 3.4, bz + 9, { ry: 0.2, cast: false });
  box(g, 16, 0.08, 2.4, mat(0xc88a3a, { roughness: 0.9 }), bx, y0 + 3.4, bz - 9, { ry: -0.2, cast: false });
}

function chicken(g, x, y, z, ry, white, beak) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = ry;
  sphere(grp, 0.28, 8, white, 0, 0.34, 0, { cast: false });
  sphere(grp, 0.16, 8, white, 0.22, 0.56, 0, { cast: false });
  cone(grp, 0.07, 0.18, 5, beak, 0.37, 0.54, 0, { rz: -Math.PI / 2, cast: false });
  for (const s of [-1, 1]) cyl(grp, 0.03, 0.03, 0.26, 4, beak, s * 0.1, 0.13, 0, { cast: false });
  g.add(grp);
}

function buildGolf(ctx) {
  const { group: g, lm, terrain, rng } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const grass = mat(0x5a9a4a, { roughness: 0.95 });
  const green = mat(0x7dd86a, { roughness: 0.9 });
  const sand = mat(0xe0cc90, { roughness: 0.95 });
  const wood = mat(0x8a6a4a, { roughness: 0.95 });
  const white = mat(0xf0f0e8, { roughness: 0.8 });
  const red = mat(0xc83a3a, { roughness: 0.8 });
  const yellow = mat(0xe8c85a, { roughness: 0.7 });
  const cx = bx - 14, cz = bz - 10;
  box(g, 16, 5, 11, wood, cx, y0 + 2.5, cz);
  box(g, 18, 0.8, 13, mat(0x6a4a2a), cx, y0 + 5.2, cz);
  addMesh(g, new THREE.ConeGeometry(8, 3.4, 4), mat(0x4a6a9a), cx, y0 + 7.0, cz, { ry: Math.PI / 4 });
  solid(ctx, cx, y0 + 2.5, cz, 8, 2.5, 5.5);
  box(g, 12, 0.3, 3, wood, cx, y0 + 0.15, cz + 6.4, { cast: false });
  for (const s of [-1, 1]) cyl(g, 0.18, 0.18, 3.2, 6, wood, cx + s * 5, y0 + 1.6, cz + 7.2);
  for (let i = 0; i < 3; i++) {
    const hx = bx + 8 + i * 12, hz = bz + 14 - i * 10;
    cyl(g, 4.2, 4.2, 0.12, 20, green, hx, y0 + 0.08, hz, { cast: false });
    cyl(g, 0.08, 0.08, 3.4, 6, white, hx, y0 + 1.7, hz);
    box(g, 1.5, 0.7, 0.08, i % 2 ? yellow : red, hx + 0.75, y0 + 3.0, hz);
    sphere(g, 0.16, 8, white, hx + 2.2, y0 + 0.18, hz + 1.4);
    const bunker = bx + 4 + i * 10, bz2 = bz - 8 - i * 6;
    cyl(g, 2.4, 2.4, 0.1, 14, sand, bunker, y0 + 0.06, bz2, { cast: false });
  }
  const cart = new THREE.Group();
  cart.position.set(cx + 10, y0, cz + 2);
  box(cart, 2.6, 1.2, 1.8, white, 0, 0.8, 0);
  for (const s of [-1, 1]) for (const f of [-1, 1]) cyl(cart, 0.4, 0.4, 0.25, 10, mat(0x222222), s * 1.2, 0.4, f * 0.7, { rx: Math.PI / 2 });
  g.add(cart);
  for (let i = 0; i < 3; i++) {
    chicken(g, bx + (rng() * 2 - 1) * 26, y0 + 0.05, bz + (rng() * 2 - 1) * 22, rng() * Math.PI * 2, white, yellow);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cyl(g, 0.09, 0.09, 1.2, 5, wood, bx + Math.cos(a) * 30, y0 + 0.6, bz + Math.sin(a) * 26);
  }
  for (const s of [-1, 1]) bench(g, cx + s * 7, y0, cz + 7, s * 0.4, wood);
  box(g, 4, 0.8, 2, wood, cx, y0 + 0.8, cz + 5);
  for (let i = 0; i < 3; i++) {
    const bagx = cx + 8 + i * 1.6, bagz = cz + 5.8;
    cyl(g, 0.35, 0.28, 1.1, 8, white, bagx, y0 + 0.55, bagz);
    for (let k = 0; k < 3; k++) cyl(g, 0.03, 0.03, 1.4, 4, mat(0x333333), bagx + (k - 1) * 0.12, y0 + 1.2, bagz, { rz: (k - 1) * 0.12 });
  }
}

function buildChapel(ctx) {
  const { group: g, lm, terrain } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const stone = mat(0xc8c8b8, { roughness: 0.9 });
  const dark = mat(0x8a8a7a, { roughness: 0.95 });
  const wood = mat(0x5a3a22, { roughness: 0.95 });
  const glass = mat(0x6a9ad8, { emissive: 0x2a4a8a, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 });
  const crossMat = mat(0x2a2a2a, { metalness: 0.5, roughness: 0.5 });
  const nz = bz - 8;
  box(g, 13, 9, 20, stone, bx, y0 + 4.5, nz);
  box(g, 11.5, 8.2, 18.6, mat(0xdfdccf, { roughness: 0.95 }), bx, y0 + 4.1, nz, { cast: false });
  box(g, 13.4, 0.8, 20.4, dark, bx, y0 + 9.3, nz);
  addMesh(g, new THREE.ConeGeometry(8.2, 4.2, 4), mat(0x5a5a50), bx, y0 + 11.4, nz, { ry: Math.PI / 4 });
  box(g, 0.4, 2.6, 0.4, crossMat, bx, y0 + 14.6, nz);
  box(g, 1.4, 0.4, 0.4, crossMat, bx, y0 + 14.6, nz);
  box(g, 3.2, 5.2, 0.6, wood, bx, y0 + 2.6, nz + 10.2);
  solid(ctx, bx, y0 + 4.5, nz - 10, 6.5, 4.5, 0.5);
  solid(ctx, bx - 6.5, y0 + 4.5, nz, 0.5, 4.5, 10);
  solid(ctx, bx + 6.5, y0 + 4.5, nz, 0.5, 4.5, 10);
  solid(ctx, bx - 3.4, y0 + 4.5, nz + 10, 3.1, 4.5, 0.5);
  solid(ctx, bx + 3.4, y0 + 4.5, nz + 10, 3.1, 4.5, 0.5);
  solid(ctx, bx, y0 + 8.2, nz + 10, 1.7, 1.2, 0.5);
  for (const s of [-1, 1]) {
    box(g, 0.1, 4.6, 2.6, glass, bx + s * 6.55, y0 + 4.8, nz - 3);
    box(g, 0.1, 4.6, 2.6, glass, bx + s * 6.55, y0 + 4.8, nz + 3);
  }
  box(g, 3.6, 1.0, 1.2, dark, bx, y0 + 1.5, nz - 8);
  box(g, 2.6, 0.6, 2.0, wood, bx, y0 + 2.0, nz - 8);
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) box(g, 2.2, 0.5, 0.9, wood, bx + s * 2.6, y0 + 0.55, nz - 3 + i * 3);
  }
  pointLight(g, bx, y0 + 6, nz - 4, 0xffe0a0, 3, 24);
  const px = bx, pz = bz + 24;
  for (let i = 0; i < 4; i++) box(g, 0.4, 1.6, 26, dark, px - 13, y0 + 0.8, pz, { cast: false });
  for (let i = 0; i < 4; i++) box(g, 0.4, 1.6, 26, dark, px + 13, y0 + 0.8, pz, { cast: false });
  box(g, 26, 1.6, 0.4, dark, px, y0 + 0.8, pz + 13, { cast: false });
  box(g, 9, 1.6, 0.4, dark, px - 8.5, y0 + 0.8, pz - 13, { cast: false });
  box(g, 9, 1.6, 0.4, dark, px + 8.5, y0 + 0.8, pz - 13, { cast: false });
  solid(ctx, px, y0 + 0.8, pz + 13, 13, 0.8, 0.3);
  solid(ctx, px - 13, y0 + 0.8, pz, 0.3, 0.8, 13);
  solid(ctx, px + 13, y0 + 0.8, pz, 0.3, 0.8, 13);
  for (let i = 0; i < 24; i++) {
    const gx = px - 10 + (i % 6) * 4;
    const gz = pz - 8 + Math.floor(i / 6) * 5;
    box(g, 0.8, 1.4, 0.5, dark, gx, y0 + 0.7, gz);
    box(g, 0.16, 0.9, 0.16, stone, gx, y0 + 1.7, gz);
    box(g, 0.6, 0.16, 0.16, stone, gx, y0 + 1.8, gz);
  }
  box(g, 4, 1.2, 3, stone, px, y0 + 0.6, pz - 14);
  box(g, 1.2, 2.6, 0.3, crossMat, px, y0 + 2.6, pz - 14);
  for (let i = -1; i <= 1; i++) candle(g, bx + i * 1.1, y0 + 2.0, nz - 8, 0.5 + (i === 0 ? 0.3 : 0));
  for (const s of [-1, 1]) {
    statue(g, bx + s * 5.4, y0, nz - 1, stone, mat(0xb8a060, { metalness: 0.5, roughness: 0.5 }));
    lantern(g, px + s * 6, y0, pz - 13, 0xffd070, 0xffb040);
  }
  box(g, 6, 3, 4, dark, px - 8, y0 + 1.5, pz + 6);
  addMesh(g, new THREE.ConeGeometry(4.4, 2.2, 4), stone, px - 8, y0 + 4.1, pz + 6, { ry: Math.PI / 4 });
  box(g, 1.4, 2.2, 0.2, wood, px - 8, y0 + 1.1, pz + 8.1);
  for (let i = 0; i < 12; i++) {
    const gx = px - 9 + (i % 6) * 3.6;
    const gz = pz - 7 + Math.floor(i / 6) * 4.6;
    sphere(g, 0.22, 6, mat(i % 2 ? 0xd84a5a : 0xe8d060, { emissive: i % 2 ? 0x5a0a10 : 0x5a4a10, emissiveIntensity: 0.4 }), gx + 0.6, y0 + 0.28, gz + 0.4, { cast: false });
  }
}

function findWaterDir(ctx, bx, bz) {
  let best = { x: 1, z: 0, wet: 0 };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    let wet = 0;
    for (let r = 20; r <= 80; r += 10) {
      if (ctx.terrain.heightAt(bx + Math.cos(a) * r, bz + Math.sin(a) * r) < SEA_LEVEL - 0.2) wet++;
    }
    if (wet > best.wet) best = { x: Math.cos(a), z: Math.sin(a), wet };
  }
  return best;
}

function buildVenice(ctx) {
  const { group: g, lm, terrain, rng } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const dir = findWaterDir(ctx, bx, bz);
  const px = -dir.z, pz = dir.x;
  const wood = mat(0x8a6a48, { roughness: 0.95 });
  const woodDark = mat(0x6a4a30, { roughness: 0.95 });
  const white = mat(0xf2efe6, { roughness: 0.7 });
  const gold = mat(0xe8c85a, { metalness: 0.7, roughness: 0.3 });
  const wallColors = [0xe8b07a, 0xd87a6a, 0x8ab0d8, 0x9ac89a, 0xd8c87a, 0xc88aa8];
  const deckY = Math.max(SEA_LEVEL + 0.9, y0 + 0.2);
  box(g, 9, 0.4, 7, wood, bx + dir.x * 3.5, deckY, bz + dir.z * 3.5, { ry: Math.atan2(dir.x, dir.z), cast: false });
  platform(ctx, bx + dir.x * 3.5, bz + dir.z * 3.5, 5.4, deckY);
  const segLen = 5;
  for (let i = 0; i < 12; i++) {
    const t = i * segLen;
    const dx = bx + dir.x * (6 + t);
    const dz = bz + dir.z * (6 + t);
    box(g, 9, 0.4, segLen + 0.2, wood, dx, deckY, dz, { ry: Math.atan2(dir.x, dir.z), cast: false });
    platform(ctx, dx, dz, 5.4, deckY);
    for (const s of [-1, 1]) {
      cyl(g, 0.2, 0.24, deckY - (SEA_LEVEL - 2), 6, woodDark, dx + px * s * 4, (deckY + SEA_LEVEL - 2) / 2, dz + pz * s * 4);
    }
  }
  for (let i = 0; i < 6; i++) {
    const t = 8 + i * 8;
    for (const s of [-1, 1]) {
      const hx = bx + dir.x * (6 + t) + px * s * 8;
      const hz = bz + dir.z * (6 + t) + pz * s * 8;
      const color = wallColors[(i * 2 + (s > 0 ? 1 : 0)) % wallColors.length];
      const wm = mat(color, { roughness: 0.85 });
      const h = 6 + rng() * 3;
      box(g, 5.5, h, 5, wm, hx, deckY + h / 2, hz, { ry: Math.atan2(dir.x, dir.z) });
      box(g, 6.2, 0.5, 5.7, woodDark, hx, deckY + h + 0.25, hz, { ry: Math.atan2(dir.x, dir.z) });
      for (const f of [-1, 1]) {
        box(g, 0.5, 2.2, 0.5, wood, hx + px * f * 2.2, deckY + 1.1, hz + pz * f * 2.2);
      }
      solid(ctx, hx, deckY + h / 2, hz, 3, h / 2, 2.7);
    }
  }
  const ax = bx, az = bz;
  for (const s of [-1, 1]) box(g, 0.6, 8, 0.6, gold, ax + s * 4, y0 + 4, az);
  box(g, 8.6, 0.6, 0.6, gold, ax, y0 + 8, az);
  cyl(g, 2.2, 2.6, 14, 10, white, ax, y0 + 7, az - 5);
  cyl(g, 2.6, 2.6, 1.2, 10, gold, ax, y0 + 14.2, az - 5);
  cone(g, 3.0, 4.2, 10, mat(0x4a6a9a), ax, y0 + 16.8, az - 5);
  sphere(g, 0.6, 10, gold, ax, y0 + 14.2, az - 5);
  solid(ctx, ax, y0 + 7, az - 5, 2.6, 7, 2.6);
  for (let i = 0; i < 3; i++) {
    const boatX = bx + dir.x * (18 + i * 12) + px * (i % 2 ? -3 : 3);
    const boatZ = bz + dir.z * (18 + i * 12) + pz * (i % 2 ? -3 : 3);
    box(g, 4.2, 0.7, 1.5, wood, boatX, SEA_LEVEL + 0.5, boatZ, { ry: Math.atan2(dir.x, dir.z) });
    box(g, 1.2, 0.5, 1.2, white, boatX, SEA_LEVEL + 0.9, boatZ, { ry: Math.atan2(dir.x, dir.z), cast: false });
  }
  pointLight(g, ax, y0 + 6, az - 3, 0xffe0a0, 2.6, 22);
  for (let i = 0; i < 6; i++) {
    const t = 8 + i * 8;
    for (const s of [-1, 1]) {
      const hx = bx + dir.x * (6 + t) + px * s * 8;
      const hz = bz + dir.z * (6 + t) + pz * s * 8;
      const fx = hx - px * s * 2.4;
      const fz = hz - pz * s * 2.4;
      box(g, 1.9, 0.3, 0.55, woodDark, fx, deckY + 2.2, fz, { ry: Math.atan2(dir.x, dir.z), cast: false });
      for (let k = -1; k <= 1; k++) {
        sphere(g, 0.14, 6, mat(k === 0 ? 0xd84a5a : 0xe8d060, { roughness: 0.8 }), fx + px * k * 0.55, deckY + 2.45, fz + pz * k * 0.55, { cast: false });
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const t = 10 + i * 10;
    for (const s of [-1, 1]) {
      lantern(g, bx + dir.x * (6 + t) + px * s * 5.2, deckY, bz + dir.z * (6 + t) + pz * s * 5.2, 0xffd070, 0xffb040);
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = 12 + i * 10;
    const s = i % 2 ? 1 : -1;
    const x = bx + dir.x * (6 + t) + px * s * 3.4;
    const z = bz + dir.z * (6 + t) + pz * s * 3.4;
    if (i % 2) crate(g, x, deckY, z, 0.9, wood, i * 0.4);
    else barrel(g, x, deckY, z, wood, gold, 0.9);
  }
  for (let i = 0; i < 2; i++) {
    const t = 22 + i * 16;
    const s = i % 2 ? 1 : -1;
    const x = bx + dir.x * (6 + t) + px * s * 3.0;
    const z = bz + dir.z * (6 + t) + pz * s * 3.0;
    cyl(g, 0.12, 0.12, 1.6, 6, woodDark, x, deckY + 0.8, z);
    cyl(g, 0.9, 0.9, 0.12, 12, wood, x, deckY + 1.65, z, { cast: false });
  }
}

function buildGlassTower(ctx, cx, cz, color, glassMat, frameMat, y0) {
  const g = ctx.group;
  const levels = [y0 + 4.4, y0 + 8.8];
  box(g, 11, 0.5, 11, frameMat, cx, y0 + 0.25, cz, { cast: false });
  for (const fy of levels) {
    const zc = cz - 2.5;
    box(g, 10, 0.3, 5, glassMat, cx, fy, zc, { cast: false });
    solid(ctx, cx, fy - 0.15, zc, 5, 0.15, 2.5);
    const xc = cx - 2.5;
    box(g, 5, 0.3, 5, glassMat, xc, fy, cz + 2.5, { cast: false });
    solid(ctx, xc, fy - 0.15, cz + 2.5, 2.5, 0.15, 2.5);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(g, 0.5, 9.6, 0.5, frameMat, cx + sx * 5, y0 + 4.8, cz + sz * 5);
      solid(ctx, cx + sx * 5, y0 + 4.8, cz + sz * 5, 0.35, 4.8, 0.35);
    }
  }
  for (const side of [-1, 1]) {
    if (side === 1) {
      box(g, 3.5, 4.2, 0.14, glassMat, cx - 3.25, y0 + 2.1, cz + 5, { cast: false });
      box(g, 3.5, 4.2, 0.14, glassMat, cx + 3.25, y0 + 2.1, cz + 5, { cast: false });
    } else {
      box(g, 10, 4.2, 0.14, glassMat, cx, y0 + 2.1, cz - 5, { cast: false });
    }
    box(g, 10, 4.2, 0.14, glassMat, cx, y0 + 6.6, cz + side * 5, { cast: false });
    box(g, 0.14, 4.2, 10, glassMat, cx + side * 5, y0 + 2.1, cz, { cast: false });
    box(g, 0.14, 4.2, 10, glassMat, cx + side * 5, y0 + 6.6, cz, { cast: false });
  }
  solid(ctx, cx - 5, y0 + 2.1, cz + 5, 1.75, 2.1, 0.2);
  solid(ctx, cx + 5, y0 + 2.1, cz + 5, 1.75, 2.1, 0.2);
  solid(ctx, cx - 5, y0 + 2.1, cz, 0.2, 2.1, 5);
  solid(ctx, cx + 5, y0 + 2.1, cz, 0.2, 2.1, 5);
  solid(ctx, cx - 5, y0 + 2.1, cz - 5, 5, 2.1, 0.2);
  solid(ctx, cx + 5, y0 + 2.1, cz - 5, 5, 2.1, 0.2);
  box(g, 11, 0.5, 11, frameMat, cx, y0 + 9.6, cz, { cast: false });
  const stairX = cx + 2.5;
  const stairZ0 = cz + 0;
  for (let i = 0; i < 20; i++) {
    const t = (i + 1) / 20;
    const sy = y0 + 0.44 * (i + 1);
    const sz = stairZ0 + t * 5;
    box(g, 2.4, 0.2, 0.56, frameMat, stairX, sy - 0.1, sz, { cast: false });
    platform(ctx, stairX, sz, 0.7, sy);
  }
  pointLight(g, cx, y0 + 3, cz, color, 2.4, 18);
  pointLight(g, cx, y0 + 7.4, cz, color, 1.8, 14);
  box(g, 3.4, 1.0, 1.2, frameMat, cx - 3.2, y0 + 0.5, cz - 3.4);
  plant(g, cx + 3.6, y0, cz - 3.6, frameMat);
  plant(g, cx - 3.6, y0, cz + 3.6, frameMat);
  lantern(g, cx + 4.2, y0, cz + 6.4, color, color);
  sphere(g, 0.3, 8, mat(color, { emissive: color, emissiveIntensity: 1.0 }), cx, y0 + 10.1, cz, { cast: false });
}

function buildCrystalTowers(ctx) {
  const { group: g, lm, terrain } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const plaza = mat(0x9a9aa8, { roughness: 0.85 });
  cyl(g, 24, 24, 0.2, 36, plaza, bx, y0 + 0.1, bz, { cast: false });
  const glass = mat(0xbfe8ff, { transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const specs = [
    [-15, -15, 0x3a8aff], [15, -15, 0xe8c83a],
    [-15, 15, 0x3ad86a], [15, 15, 0xe84a4a]
  ];
  for (const [ox, oz, color] of specs) {
    const frame = mat(color, { metalness: 0.6, roughness: 0.3, emissive: color, emissiveIntensity: 0.18 });
    buildGlassTower(ctx, bx + ox, bz + oz, color, glass, frame, y0);
  }
  box(g, 20, 0.6, 20, mat(0x6a6a7a), bx, y0 + 0.05, bz, { cast: false });
  const deco = mat(0xd8d8e0, { roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    bench(g, bx + Math.cos(a) * 21, y0 + 0.1, bz + Math.sin(a) * 21, -a, deco);
    lantern(g, bx + Math.cos(a) * 23, y0 + 0.1, bz + Math.sin(a) * 23, 0x8fd8ff, 0x5ab8ff);
  }
  cyl(g, 6, 7, 0.6, 16, deco, bx, y0 + 0.3, bz, { cast: false });
  cyl(g, 3.2, 3.2, 0.25, 16, mat(0x6ac8ff, { emissive: 0x2a80c0, emissiveIntensity: 0.5 }), bx, y0 + 0.7, bz);
}

function buildTownHall(ctx) {
  const { group: g, lm, terrain } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const white = mat(0xf0ead8, { roughness: 0.7 });
  const stone = mat(0xc8b898, { roughness: 0.85 });
  const wood = mat(0x6a4a2a, { roughness: 0.95 });
  const glass = mat(0x8fd0ff, { emissive: 0x2a6a9a, emissiveIntensity: 0.35 });
  const red = mat(0x8a3a3a, { roughness: 0.8 });
  box(g, 22, 9, 16, stone, bx, y0 + 4.5, bz);
  box(g, 20.6, 8, 14.6, white, bx, y0 + 4.2, bz, { cast: false });
  box(g, 23, 0.8, 17, red, bx, y0 + 9.2, bz);
  addMesh(g, new THREE.ConeGeometry(11, 4, 4), mat(0x7a3a3a), bx, y0 + 11.6, bz, { ry: Math.PI / 4 });
  for (let i = -3; i <= 3; i++) {
    cyl(g, 0.6, 0.7, 7, 8, white, bx + i * 2.8, y0 + 4, bz + 8.6);
  }
  box(g, 9, 2.4, 1, stone, bx, y0 + 8.2, bz + 8.6);
  box(g, 4, 5.4, 0.8, wood, bx, y0 + 2.7, bz + 8.2);
  solid(ctx, bx - 11, y0 + 4.5, bz, 0.6, 4.5, 8);
  solid(ctx, bx + 11, y0 + 4.5, bz, 0.6, 4.5, 8);
  solid(ctx, bx, y0 + 4.5, bz - 8, 11, 4.5, 0.6);
  solid(ctx, bx - 6.6, y0 + 4.5, bz + 8, 4.4, 4.5, 0.6);
  solid(ctx, bx + 6.6, y0 + 4.5, bz + 8, 4.4, 4.5, 0.6);
  solid(ctx, bx, y0 + 7.4, bz + 8, 2.2, 1.4, 0.6);
  box(g, 4, 0.4, 0.4, stone, bx, y0 + 13.6, bz);
  box(g, 0.4, 2.4, 0.4, stone, bx, y0 + 14.2, bz);
  for (const s of [-1, 1]) box(g, 0.16, 4, 2.4, glass, bx + s * 10.05, y0 + 5, bz);
  box(g, 3.6, 1.0, 1.4, wood, bx, y0 + 1.4, bz - 6);
  pointLight(g, bx, y0 + 5.5, bz, 0xffe0a0, 3.4, 26);
  rug(g, bx, y0 + 0.1, bz + 1.5, 4, 10, 0x7a1f2a);
  box(g, 4.2, 1.1, 1.6, wood, bx, y0 + 0.85, bz - 4);
  box(g, 4.6, 0.16, 2.0, wood, bx, y0 + 1.42, bz - 4, { cast: false });
  bench(g, bx - 3.4, y0, bz - 1, 0, wood);
  bench(g, bx + 3.4, y0, bz - 1, Math.PI, wood);
  for (let i = -1; i <= 1; i++) candle(g, bx + i * 0.9, y0 + 1.5, bz - 4.3, 0.4);
  for (const s of [-1, 1]) {
    banner(g, bx + s * 10.1, y0 + 5.4, bz + 1, 1.6, 3.2, s > 0 ? 0x2a4a8a : 0x8a2a2a);
    box(g, 1.6, 2.0, 0.12, mat(0x6a4a2a, { roughness: 0.8 }), bx + s * 10.2, y0 + 5.6, bz - 3);
    lantern(g, bx + s * 7.2, y0, bz + 8.8, 0xffd070, 0xffb040);
  }
  cyl(g, 1.4, 1.4, 0.16, 16, mat(0xf0ead8, { roughness: 0.6 }), bx, y0 + 8.8, bz + 8.2, { rx: Math.PI / 2, cast: false });
  cyl(g, 1.1, 1.1, 0.2, 16, mat(0x2a3a4a, { roughness: 0.6 }), bx, y0 + 8.8, bz + 8.12, { rx: Math.PI / 2, cast: false });
  box(g, 0.08, 1.0, 0.06, mat(0xf0ead8), bx, y0 + 8.95, bz + 8.04, { cast: false });
  box(g, 0.7, 0.08, 0.06, mat(0xf0ead8), bx, y0 + 8.8, bz + 8.04, { cast: false });
}

function buildGreatWell(ctx) {
  const { group: g, lm, terrain } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const stone = mat(0xa8a890, { roughness: 0.9 });
  const wood = mat(0x7a5230, { roughness: 0.95 });
  const iron = mat(0x3a3a40, { metalness: 0.7, roughness: 0.4 });
  const water = mat(0x2a6a8a, { roughness: 0.2, transparent: true, opacity: 0.8 });
  addMesh(g, new THREE.CylinderGeometry(5.5, 5.8, 2.6, 20, 1, true), stone, bx, y0 + 1.3, bz, { cast: false });
  cyl(g, 5.2, 5.2, 0.2, 20, water, bx, y0 + 0.5, bz, { cast: false });
  solid(ctx, bx, y0 + 1.3, bz - 5.2, 5.4, 1.3, 0.7);
  solid(ctx, bx, y0 + 1.3, bz + 5.2, 5.4, 1.3, 0.7);
  solid(ctx, bx - 5.2, y0 + 1.3, bz, 0.7, 1.3, 5.4);
  solid(ctx, bx + 5.2, y0 + 1.3, bz, 0.7, 1.3, 5.4);
  for (const s of [-1, 1]) cyl(g, 0.3, 0.35, 8, 8, wood, bx + s * 4.8, y0 + 4, bz);
  box(g, 11, 0.5, 0.5, wood, bx, y0 + 7.8, bz);
  cyl(g, 0.9, 0.9, 0.6, 12, wood, bx, y0 + 7.4, bz, { rx: Math.PI / 2 });
  for (let i = 0; i < 10; i++) {
    addMesh(g, new THREE.TorusGeometry(0.26, 0.08, 5, 8), iron, bx, y0 + 6.6 - i * 0.5, bz, { rx: i % 2 ? 0 : Math.PI / 2, cast: false });
  }
  box(g, 1.2, 1.0, 1.2, iron, bx, y0 + 2.2, bz);
  for (const s of [-1, 1]) cone(g, 3.4, 2.2, 4, mat(0x5a4a3a), bx + s * 4.8, y0 + 8.8, bz, { ry: Math.PI / 4, rz: s * 0.35 });
  cyl(g, 0.03, 0.03, 4.6, 4, mat(0x2a2a2a, { roughness: 0.9 }), bx, y0 + 5.5, bz, { cast: false });
  cyl(g, 3.2, 3.2, 0.04, 16, mat(0x2a5a6a, { roughness: 0.3, transparent: true, opacity: 0.8 }), bx, y0 + 0.08, bz, { cast: false });
  for (let i = 0; i < 3; i++) barrel(g, bx + 7 + i * 1.1, y0, bz - 3 + i * 0.4, wood, iron, 0.9);
  crate(g, bx - 7, y0, bz + 2, 0.9, wood, 0.4);
  crate(g, bx - 6.1, y0, bz + 2.3, 0.7, wood, 0.9);
  for (const s of [-1, 1]) lantern(g, bx + s * 7, y0, bz + 5, 0xffd070, 0xffb040);
  for (const s of [-1, 1]) box(g, 0.16, 2.2, 0.16, wood, bx + s * 3.2, y0 + 1.1, bz + 7.4);
  box(g, 4.2, 1.2, 0.16, wood, bx, y0 + 2.2, bz + 7.4);
}

function buildParque(ctx) {
  const { group: g, lm, terrain, rng } = ctx;
  const bx = lm.x, bz = lm.z;
  const y0 = terrain.heightAt(bx, bz);
  const grass = mat(0x5a9a4a, { roughness: 0.95 });
  const path = mat(0xc8b890, { roughness: 0.9 });
  const stone = mat(0xd8d0c0, { roughness: 0.85 });
  const wood = mat(0x7a5a3a, { roughness: 0.9 });
  const flowerColors = [0xff7aa8, 0xffd166, 0xffffff, 0xb07aff, 0xff8a5c];
  cyl(g, 24, 24, 0.15, 32, grass, bx, y0 + 0.08, bz, { cast: false });
  cyl(g, 3, 3, 0.16, 20, path, bx, y0 + 0.1, bz, { cast: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    box(g, 20, 0.1, 3, path, bx + Math.cos(a) * 11, y0 + 0.11, bz + Math.sin(a) * 11, { ry: a, cast: false });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const r = 7 + (i % 2) * 12;
    const fx = bx + Math.cos(a) * r, fz = bz + Math.sin(a) * r;
    box(g, 2.4, 0.5, 1.0, wood, fx, y0 + 0.45, fz, { ry: -a });
    box(g, 2.4, 0.4, 0.16, wood, fx, y0 + 0.85, fz - 0.42, { ry: -a });
    for (const s of [-1, 1]) box(g, 0.16, 0.5, 0.9, wood, fx + s * 1.1, y0 + 0.3, fz, { ry: -a });
  }
  const flowerItems = [];
  for (let i = 0; i < 70; i++) {
    const a = rng() * Math.PI * 2;
    const r = 6 + rng() * 15;
    const x = bx + Math.cos(a) * r, z = bz + Math.sin(a) * r;
    flowerItems.push({ x, y: y0 + 0.4, z, sx: 1, sy: 0.8 + rng() * 0.5, sz: 1, ry: rng() * Math.PI, color: flowerColors[i % flowerColors.length] });
  }
  ctx.addInstanced(g, new THREE.ConeGeometry(0.16, 0.5, 5), mat(0xffffff), flowerItems, { cast: false });
  cyl(g, 5, 5.4, 0.6, 16, stone, bx, y0 + 0.3, bz, { cast: false });
  platform(ctx, bx, bz, 5, y0 + 0.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(g, 0.22, 0.26, 3.6, 8, stone, bx + Math.cos(a) * 4.2, y0 + 2.4, bz + Math.sin(a) * 4.2);
    solid(ctx, bx + Math.cos(a) * 4.2, y0 + 2.4, bz + Math.sin(a) * 4.2, 0.3, 1.8, 0.3);
  }
  cyl(g, 4.8, 4.8, 0.4, 16, stone, bx, y0 + 4.4, bz, { cast: false });
  addMesh(g, new THREE.ConeGeometry(5.4, 3, 16), mat(0x5a7a9a), bx, y0 + 6.1, bz, { cast: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cyl(g, 0.1, 0.14, 3.2, 6, wood, bx + Math.cos(a) * 12, y0 + 1.6, bz + Math.sin(a) * 12);
    sphere(g, 0.28, 8, mat(0xffe6a0, { emissive: 0xaa7720, emissiveIntensity: 0.7 }), bx + Math.cos(a) * 12, y0 + 3.4, bz + Math.sin(a) * 12);
  }
  for (let i = 0; i < 2; i++) {
    ctx.spawns.push({ type: 'npc', x: bx + (rng() * 2 - 1) * 12, z: bz + (rng() * 2 - 1) * 12, role: 'ambient_village' });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    bench(g, bx + Math.cos(a) * 17, y0 + 0.08, bz + Math.sin(a) * 17, -a, wood);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    lantern(g, bx + Math.cos(a) * 19, y0 + 0.08, bz + Math.sin(a) * 19, 0xffd070, 0xffb040);
  }
  statue(g, bx + 12, y0 + 0.08, bz + 8, stone, mat(0xd4b25a, { metalness: 0.5, roughness: 0.4 }));
  for (let i = 0; i < 2; i++) {
    const tx = bx - 12 + i * 24, tz = bz - 10;
    cyl(g, 0.18, 0.18, 1.6, 6, wood, tx, y0 + 0.8, tz);
    cyl(g, 1.1, 1.1, 0.14, 12, wood, tx, y0 + 1.62, tz, { cast: false });
    for (const s of [-1, 1]) box(g, 0.16, 0.9, 0.16, wood, tx + s * 0.8, y0 + 0.45, tz);
  }
}

const BUILDERS = {
  castle: buildCastle,
  abundancia: buildAbundancia,
  arua_temple: buildAruaTemple,
  bazaar: buildBazaar,
  golf: buildGolf,
  chapel: buildChapel,
  crystal_towers: buildCrystalTowers,
  venice: buildVenice,
  town_hall: buildTownHall,
  great_well: buildGreatWell,
  parque_am: buildParque
};

export function buildRegionWonder(ctx) {
  if (!ctx || !ctx.lm) return false;
  const fn = BUILDERS[ctx.lm.id];
  if (!fn || !WONDER_IDS.has(ctx.lm.id)) return false;
  fn(ctx);
  return true;
}
