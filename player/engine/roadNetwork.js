// roadNetwork.js - Constructor de red vial jerarquica por chunks para Hikland.
// Integrado en world.js: usa terrain.heightAt para drapear las vias y fusiona
// geometrias por material para reducir draw calls.
//
// Uso dentro del mundo (ya cableado en world.js):
//   const builder = new RoadNetworkBuilder({ terrain, quality: 'media' });
//   builder.buildChunk({ group, bounds, network });
//
// Ejemplo de escena independiente (referencia):
//   const scene = new THREE.Scene();
//   const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 2000);
//   camera.position.set(120, 90, 140); camera.lookAt(0, 0, 0);
//   const renderer = new THREE.WebGLRenderer({ antialias: true });
//   renderer.setSize(innerWidth, innerHeight);
//   document.body.appendChild(renderer.domElement);
//   scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x4a5a40, 1.0));
//   const sun = new THREE.DirectionalLight(0xfff2cc, 1.2); sun.position.set(80, 120, 60);
//   scene.add(sun);
//   scene.add(new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2),
//     new THREE.MeshLambertMaterial({ color: 0x5a794d })));
//   const terrain = { heightAt: () => 0 };
//   const builder = new RoadNetworkBuilder({ terrain });
//   const network = { segs: [...], intersections: [...] };
//   builder.buildChunk({ group: scene, bounds: { minX: -400, maxX: 400, minZ: -400, maxZ: 400 }, network });
//   renderer.render(scene, camera);

import * as THREE from 'three';
import { roadClass } from './roadClasses.js';
import { getRoadMaterials } from './roadMaterials.js?v=20261216lowgfx';

const SAMPLE_STEP = 6;
const TILE_METERS = 4;
const JUNCTION_PAD = 0.25;
const SURFACE_Y = { highway: 0.028, arterial: 0.031, collector: 0.034, local: 0.037 };

function mergeGeometries(list) {
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  let total = 0;
  for (const g of list) total += g.index ? g.index.count : g.attributes.position.count;
  const position = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let offset = 0;
  for (const g of list) {
    const p = g.attributes.position;
    const u = g.attributes.uv;
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) {
        const vi = g.index.getX(i);
        position[offset * 3] = p.getX(vi);
        position[offset * 3 + 1] = p.getY(vi);
        position[offset * 3 + 2] = p.getZ(vi);
        if (u) {
          uv[offset * 2] = u.getX(vi);
          uv[offset * 2 + 1] = u.getY(vi);
        }
        offset++;
      }
    } else {
      position.set(p.array, offset * 3);
      if (u) uv.set(u.array, offset * 2);
      offset += p.count;
    }
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}

function pushTriangle(pos, uv, a, b, c) {
  pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  uv.push(a.u, a.v, b.u, b.v, c.u, c.v);
}

function sampleSegment(seg, dStart, dEnd, step = SAMPLE_STEP) {
  const out = [];
  const count = Math.max(1, Math.ceil((dEnd - dStart) / step));
  for (let i = 0; i <= count; i++) {
    const d = dStart + ((dEnd - dStart) * i) / count;
    out.push({ x: seg.x1 + seg.dirX * d, z: seg.z1 + seg.dirZ * d, d });
  }
  return out;
}

function clipSegment(seg, bounds) {
  const dx = seg.x2 - seg.x1;
  const dz = seg.z2 - seg.z1;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dz, dz];
  const q = [seg.x1 - bounds.minX, bounds.maxX - seg.x1, seg.z1 - bounds.minZ, bounds.maxZ - seg.z1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-9) {
      if (q[i] < 0) return null;
      continue;
    }
    const r = q[i] / p[i];
    if (p[i] < 0) {
      if (r > t1) return null;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return null;
      if (r < t1) t1 = r;
    }
  }
  if (t1 <= t0) return null;
  return { dStart: t0 * seg.len, dEnd: t1 * seg.len };
}

function ribbonGeometry(terrain, seg, samples, offset, width, yOffset, cuts = null, tile = TILE_METERS) {
  const pos = [];
  const uv = [];
  const half = width / 2;
  let prev = null;
  for (const s of samples) {
    if (isCut(s.d, cuts)) { prev = null; continue; }
    const cx = s.x + seg.nx * offset;
    const cz = s.z + seg.nz * offset;
    const left = {
      x: cx - seg.nx * half,
      z: cz - seg.nz * half
    };
    const right = {
      x: cx + seg.nx * half,
      z: cz + seg.nz * half
    };
    left.y = terrain.heightAt(left.x, left.z) + yOffset;
    right.y = terrain.heightAt(right.x, right.z) + yOffset;
    const a = { ...left, u: left.x / tile, v: left.z / tile };
    const b = { ...right, u: right.x / tile, v: right.z / tile };
    if (prev) {
      pushTriangle(pos, uv, prev.left, a, prev.right);
      pushTriangle(pos, uv, prev.right, a, b);
    }
    prev = { left: a, right: b };
  }
  return finishGeometry(pos, uv);
}

function curbGeometry(terrain, seg, samples, offset, height, cuts = null, tile = TILE_METERS) {
  const pos = [];
  const uv = [];
  let prev = null;
  for (const s of samples) {
    if (isCut(s.d, cuts)) { prev = null; continue; }
    const x = s.x + seg.nx * offset;
    const z = s.z + seg.nz * offset;
    const ground = terrain.heightAt(x, z);
    const bottom = { x, y: ground + 0.02, z, u: s.d / tile, v: 0 };
    const top = { x, y: ground + height, z, u: s.d / tile, v: height / tile };
    if (prev) {
      pushTriangle(pos, uv, prev.bottom, bottom, prev.top);
      pushTriangle(pos, uv, prev.top, bottom, top);
    }
    prev = { bottom, top };
  }
  return finishGeometry(pos, uv);
}

function quadGeometry(terrain, points, yOffset = 0.04, tile = TILE_METERS) {
  const pos = [];
  const uv = [];
  const verts = points.map((p) => ({
    x: p.x,
    y: terrain.heightAt(p.x, p.z) + yOffset,
    z: p.z
  }));
  const uvs = points.map((p, i) => ({ u: p.u != null ? p.u : i % 2, v: p.v != null ? p.v : (i > 1 ? 1 : 0) }));
  const a = { ...verts[0], ...uvs[0] };
  const b = { ...verts[1], ...uvs[1] };
  const c = { ...verts[2], ...uvs[2] };
  const d = { ...verts[3], ...uvs[3] };
  pushTriangle(pos, uv, a, c, b);
  pushTriangle(pos, uv, a, d, c);
  return finishGeometry(pos, uv);
}

function finishGeometry(pos, uv) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function lineQuad(terrain, seg, d1, d2, offset, width, yOffset) {
  const half = width / 2;
  const ax = seg.x1 + seg.dirX * d1 + seg.nx * offset;
  const az = seg.z1 + seg.dirZ * d1 + seg.nz * offset;
  const bx = seg.x1 + seg.dirX * d2 + seg.nx * offset;
  const bz = seg.z1 + seg.dirZ * d2 + seg.nz * offset;
  return quadGeometry(terrain, [
    { x: ax - seg.nx * half, z: az - seg.nz * half, u: 0, v: d1 / 4 },
    { x: ax + seg.nx * half, z: az + seg.nz * half, u: width / 4, v: d1 / 4 },
    { x: bx + seg.nx * half, z: bz + seg.nz * half, u: width / 4, v: d2 / 4 },
    { x: bx - seg.nx * half, z: bz - seg.nz * half, u: 0, v: d2 / 4 }
  ], yOffset);
}

function nearIntersection(x, z, chunkIntersections, margin) {
  for (const it of chunkIntersections) {
    const m = margin + Math.max(it.a.halfW || 6, it.b.halfW || 6);
    if (Math.hypot(x - it.x, z - it.z) < m) return true;
  }
  return false;
}

function isCut(d, cuts) {
  if (!cuts || !cuts.length) return false;
  for (const c of cuts) {
    if (Math.abs(d - c.d) <= c.h) return true;
  }
  return false;
}

function segmentsRunsX(seg) {
  return Math.abs(seg.dirX || 0) >= Math.abs(seg.dirZ || 0);
}

function junctionExtents(it) {
  const a = it.a;
  const b = it.b;
  const aRunsX = segmentsRunsX(a);
  const bRunsX = segmentsRunsX(b);
  let halfX;
  let halfZ;
  if (!aRunsX && bRunsX) {
    halfX = a.halfW || 4;
    halfZ = b.halfW || 4;
  } else if (aRunsX && !bRunsX) {
    halfX = b.halfW || 4;
    halfZ = a.halfW || 4;
  } else {
    halfX = Math.max(a.halfW || 4, b.halfW || 4);
    halfZ = halfX;
  }
  return { halfX, halfZ };
}

function cutsForSegment(seg, intersections) {
  const cuts = [];
  for (const it of intersections) {
    if (it.a !== seg && it.b !== seg) continue;
    const ex = junctionExtents(it);
    const h = (segmentsRunsX(seg) ? ex.halfX : ex.halfZ) + JUNCTION_PAD;
    const d = (it.x - seg.x1) * seg.dirX + (it.z - seg.z1) * seg.dirZ;
    cuts.push({ d, h });
  }
  return cuts;
}

function junctionGeometry(terrain, rect, yOffset, tile = TILE_METERS, n = 3) {
  const pos = [];
  const uv = [];
  const { x, z, halfX, halfZ } = rect;
  const rows = [];
  for (let iz = 0; iz <= n; iz++) {
    const row = [];
    for (let ix = 0; ix <= n; ix++) {
      const px = x - halfX + (2 * halfX) * (ix / n);
      const pz = z - halfZ + (2 * halfZ) * (iz / n);
      row.push({ x: px, y: terrain.heightAt(px, pz) + yOffset, z: pz, u: px / tile, v: pz / tile });
    }
    rows.push(row);
  }
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const a = rows[iz][ix];
      const b = rows[iz][ix + 1];
      const c = rows[iz + 1][ix + 1];
      const d = rows[iz + 1][ix];
      pushTriangle(pos, uv, a, c, b);
      pushTriangle(pos, uv, a, d, c);
    }
  }
  return finishGeometry(pos, uv);
}

function solidLine(bucket, terrain, seg, dStart, dEnd, offset, width, yOffset, chunkIntersections, margin) {
  const step = 8;
  for (let d = dStart; d < dEnd; d += step) {
    const end = Math.min(dEnd, d + step);
    const mx = seg.x1 + seg.dirX * ((d + end) / 2);
    const mz = seg.z1 + seg.dirZ * ((d + end) / 2);
    if (nearIntersection(mx, mz, chunkIntersections, margin)) continue;
    bucket(lineQuad(terrain, seg, d, end, offset, width, yOffset));
  }
}

function dashedLine(bucket, terrain, seg, dStart, dEnd, offset, width, yOffset, dashLen, gap, intersections, margin, detail) {
  const step = dashLen + gap;
  const stride = detail < 0.7 ? step * 2 : step;
  for (let d = dStart; d < dEnd; d += stride) {
    const end = Math.min(dEnd, d + dashLen);
    if (end <= d) continue;
    const mx = seg.x1 + seg.dirX * ((d + end) / 2);
    const mz = seg.z1 + seg.dirZ * ((d + end) / 2);
    if (nearIntersection(mx, mz, intersections, margin)) continue;
    bucket(lineQuad(terrain, seg, d, end, offset, width, yOffset));
  }
}

export class RoadNetworkBuilder {
  constructor(options = {}) {
    this.terrain = options.terrain;
    this.quality = options.quality || 'media';
    this.materials = getRoadMaterials(this.quality);
    this.detail = this.quality === 'baja' ? 0.55 : (this.quality === 'alta' ? 1 : 0.82);
    this.stats = { meshes: 0, segments: 0, vertices: 0 };
  }

  materialFor(key) {
    if (key.startsWith('asphalt:')) return this.materials.asphalt[key.slice(8)] || this.materials.asphalt.local;
    if (key === 'sidewalk') return this.materials.sidewalk;
    if (key === 'curb' || key === 'median') return this.materials.curb;
    if (key === 'paintWhite') return this.materials.paintWhite;
    if (key === 'paintYellow') return this.materials.paintYellow;
    if (key === 'guardrail') return this.materials.guardrail;
    return this.materials.asphalt.local;
  }

  buildChunk({ group, bounds, network, crosswalks = true }) {
    if (!group || !bounds || !network || !this.terrain) return this.stats;
    const buckets = new Map();
    const bucket = (key, geo) => {
      if (!geo) return;
      let list = buckets.get(key);
      if (!list) { list = []; buckets.set(key, list); }
      list.push(geo);
      this.stats.vertices += geo.attributes.position.count;
    };
    const intersections = Array.isArray(network.intersections) ? network.intersections : [];
    const nearPad = 40;
    const chunkIntersections = intersections.filter(it =>
      it.x + nearPad >= bounds.minX && it.x - nearPad <= bounds.maxX &&
      it.z + nearPad >= bounds.minZ && it.z - nearPad <= bounds.maxZ
    );

    for (const seg of network.segs || []) {
      const def = roadClass(seg.cls || seg.class || 'local');
      const width = seg.width || def.width;
      const sidewalk = seg.sidewalk != null ? seg.sidewalk : def.sidewalk;
      const curb = seg.curb != null ? seg.curb : def.curb;
      const clip = clipSegment(seg, bounds);
      if (!clip) continue;
      const samples = sampleSegment(seg, clip.dStart, clip.dEnd);
      const cls = def.id;
      const surfaceY = SURFACE_Y[cls] || 0.034;
      const midD = (clip.dStart + clip.dEnd) / 2;
      const onBridge = !!(this.terrain.isBridge && this.terrain.isBridge(
        seg.x1 + seg.dirX * midD,
        seg.z1 + seg.dirZ * midD
      ));
      const cuts = cutsForSegment(seg, chunkIntersections);

      bucket('asphalt:' + cls, ribbonGeometry(this.terrain, seg, samples, 0, width, surfaceY, cuts));
      if (sidewalk > 0 && !onBridge) {
        for (const side of [-1, 1]) {
          const off = side * (width / 2 + sidewalk / 2);
          bucket('sidewalk', ribbonGeometry(this.terrain, seg, samples, off, sidewalk, surfaceY + curb + 0.02, cuts));
          bucket('curb', curbGeometry(this.terrain, seg, samples, side * (width / 2), curb, cuts));
        }
      }
      if (def.divided) {
        bucket('median', ribbonGeometry(this.terrain, seg, samples, 0, def.median || 1.2, 0.1, cuts));
      }
      if (def.guardrail) {
        this.buildGuardrail(bucket, seg, clip, width);
      }

      const margin = 1.5;
      if (def.edgeLines) {
        solidLine((g) => bucket('paintWhite', g), this.terrain, seg, clip.dStart, clip.dEnd, width / 2 - 0.45, 0.13, 0.06, chunkIntersections, margin);
        solidLine((g) => bucket('paintWhite', g), this.terrain, seg, clip.dStart, clip.dEnd, -width / 2 + 0.45, 0.13, 0.06, chunkIntersections, margin);
      }
      if (def.markings === 'doubleCenter') {
        solidLine((g) => bucket('paintYellow', g), this.terrain, seg, clip.dStart, clip.dEnd, 0.22, 0.14, 0.07, chunkIntersections, margin);
        solidLine((g) => bucket('paintYellow', g), this.terrain, seg, clip.dStart, clip.dEnd, -0.22, 0.14, 0.07, chunkIntersections, margin);
        for (const side of [-1, 1]) {
          const laneOff = side * def.laneWidth;
          dashedLine((g) => bucket('paintWhite', g), this.terrain, seg, clip.dStart, clip.dEnd, laneOff, 0.12, 0.06, 3, 6, chunkIntersections, margin, this.detail);
        }
      } else if (def.markings === 'dashedCenter') {
        dashedLine((g) => bucket('paintWhite', g), this.terrain, seg, clip.dStart, clip.dEnd, 0, 0.13, 0.06, 3, 6, chunkIntersections, margin, this.detail);
      } else if (def.markings === 'dashedLanes') {
        for (const side of [-1, 1]) {
          dashedLine((g) => bucket('paintWhite', g), this.terrain, seg, clip.dStart, clip.dEnd, side * (def.median ? (def.median / 2 + def.laneWidth) : def.laneWidth), 0.12, 0.06, 3, 7, chunkIntersections, margin, this.detail);
        }
      }
    }

    // Superficie solida por cruce: rellena la interseccion con una sola capa de
    // asfalto (evita el solapamiento/z-fighting entre asfaltos de distinta altura).
    // Se agrupa por ubicacion (varias vias pueden compartir el mismo vertice) para
    // generar un unico parche y no superponer varios.
    const junctionOverlap = JUNCTION_PAD + 0.1;
    const junctionGroups = new Map();
    for (const it of chunkIntersections) {
      if (it.x < bounds.minX || it.x >= bounds.maxX || it.z < bounds.minZ || it.z >= bounds.maxZ) continue;
      const key = Math.round(it.x) + ',' + Math.round(it.z);
      let g = junctionGroups.get(key);
      if (!g) {
        g = { x: it.x, z: it.z, halfX: 0, halfZ: 0, wideHalf: 0, wideCls: 'local', surf: 0 };
        junctionGroups.set(key, g);
      }
      for (const seg of [it.a, it.b]) {
        if (!seg) continue;
        const halfW = seg.halfW || 0;
        const cls = roadClass(seg.cls || seg.class || 'local').id;
        if (segmentsRunsX(seg)) g.halfZ = Math.max(g.halfZ, halfW);
        else g.halfX = Math.max(g.halfX, halfW);
        if (halfW > g.wideHalf) { g.wideHalf = halfW; g.wideCls = cls; }
        g.surf = Math.max(g.surf, SURFACE_Y[cls] || 0.034);
      }
    }
    for (const g of junctionGroups.values()) {
      const halfX = Math.max(4, g.halfX) + junctionOverlap;
      const halfZ = Math.max(4, g.halfZ) + junctionOverlap;
      const yOff = Math.max(0.034, g.surf) + 0.002;
      bucket('asphalt:' + (g.wideCls || 'local'), junctionGeometry(this.terrain, { x: g.x, z: g.z, halfX, halfZ }, yOff));
    }

    for (const it of chunkIntersections) {
      if (!crosswalks) break;
      if (it.x < bounds.minX || it.x >= bounds.maxX || it.z < bounds.minZ || it.z >= bounds.maxZ) continue;
      this.buildCrosswalks(bucket, it);
    }

    for (const [key, list] of buckets) {
      const geo = mergeGeometries(list);
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, this.materialFor(key));
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mesh.name = 'road_' + key;
      group.add(mesh);
      this.stats.meshes += 1;
    }
    this.stats.segments += network.segs ? network.segs.length : 0;
    return this.stats;
  }

  buildGuardrail(bucket, seg, clip, width) {
    const step = 8;
    const angle = Math.atan2(seg.dirX, seg.dirZ);
    for (const side of [-1, 1]) {
      const off = width / 2 + 0.35;
      for (let d = clip.dStart; d < clip.dEnd; d += step) {
        const end = Math.min(clip.dEnd, d + step);
        const x = seg.x1 + seg.dirX * ((d + end) / 2) + seg.nx * side * off;
        const z = seg.z1 + seg.dirZ * ((d + end) / 2) + seg.nz * side * off;
        const y = this.terrain.heightAt(x, z);
        const post = new THREE.BoxGeometry(0.16, 1.0, 0.16);
        post.translate(x, y + 0.5, z);
        bucket('guardrail', post);
        const rail = new THREE.BoxGeometry(0.12, 0.22, end - d);
        rail.rotateY(angle);
        rail.translate(
          seg.x1 + seg.dirX * ((d + end) / 2) + seg.nx * side * off,
          this.terrain.heightAt(x, z) + 0.86,
          seg.z1 + seg.dirZ * ((d + end) / 2) + seg.nz * side * off
        );
        bucket('guardrail', rail);
      }
    }
  }

  buildCrosswalks(bucket, it) {
    for (const seg of [it.a, it.b]) {
      if (!seg) continue;
      for (let i = 0; i < 4; i++) {
        const d = -4.6 + i * 0.8;
        const cx = it.x + seg.dirX * d;
        const cz = it.z + seg.dirZ * d;
        const half = seg.width * 0.45;
        bucket('paintWhite', quadGeometry(this.terrain, [
          { x: cx - seg.nx * half - seg.dirX * 0.3, z: cz - seg.nz * half - seg.dirZ * 0.3, u: 0, v: 0 },
          { x: cx + seg.nx * half - seg.dirX * 0.3, z: cz + seg.nz * half - seg.dirZ * 0.3, u: 1, v: 0 },
          { x: cx + seg.nx * half + seg.dirX * 0.3, z: cz + seg.nz * half + seg.dirZ * 0.3, u: 1, v: 1 },
          { x: cx - seg.nx * half + seg.dirX * 0.3, z: cz - seg.nz * half + seg.dirZ * 0.3, u: 0, v: 1 }
        ], 0.07));
      }
    }
  }
}

export function createRoadOverlay(terrain, segments, opts = {}) {
  const group = new THREE.Group();
  group.name = 'player_roads';
  if (!terrain || !Array.isArray(segments) || !segments.length) {
    return { group, dispose: () => {} };
  }
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const seg of segments) {
    minX = Math.min(minX, seg.x1, seg.x2);
    maxX = Math.max(maxX, seg.x1, seg.x2);
    minZ = Math.min(minZ, seg.z1, seg.z2);
    maxZ = Math.max(maxZ, seg.z1, seg.z2);
  }
  const margin = 16;
  const builder = new RoadNetworkBuilder({ terrain, quality: opts.quality || 'media' });
  builder.buildChunk({
    group,
    bounds: { minX: minX - margin, maxX: maxX + margin, minZ: minZ - margin, maxZ: maxZ + margin },
    network: { segs: segments, intersections: [] },
    crosswalks: false
  });
  return {
    group,
    dispose: () => {
      group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
      });
      if (group.parent) group.parent.remove(group);
    }
  };
}
