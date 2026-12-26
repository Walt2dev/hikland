// world.js - Chunks procedurales, ciudad, aldeas, montanas y cuevas.

import * as THREE from 'three';
import { CITY_RADIUS, ROAD_SPACING, SEA_LEVEL, clamp, lerp, mulberry32, HEIGHT_GRID_STEP } from './terrain.js?v=20261224courts';
import {
  pickBuildingVariant,
  pickHouseVariant,
  pickUrbanVariant,
  getBuildingMaterial,
  getConcreteMaterial,
  getCastleMaterial,
  getFacadeFloorCount
} from './buildingTextures.js?v=20261224floors';
import { getUrbanMaterial, getSkyTexture } from './urbanTextures.js';
import { SEASON_PALETTES } from './seasons.js';
import { COZY_PALETTE } from './cozyPalette.js';
import { addTreesToChunk, pickTreeType, setTreeSeason, updateTreeLOD, updateTreeSeason } from './trees.js?v=20261224trees';
import { createTerrainMaterial, computeSurfaceWeights, createParkGrassTexture } from './groundMaterials.js?v=20261231rustic';
import { buildChunkVegetation, updateVegetationLOD, setVegetationSeason } from './vegetation.js?v=20261224grass';
import {
  buildUrbanNetwork,
  buildGridNetwork,
  furnitureForBounds,
  gridFurnitureForBounds,
  sanitizeUrbanPlacement,
  SIDEWALK_W,
  FURNITURE_OFFSET
} from './urbanLayout.js?v=20261224ensenada';
import { URBAN_BIOMES, JETSKI_SPOTS, getLotsInBounds, getPlazasInBounds, getSettlementAt } from './regions.js?v=20261224courts';
import { buildRegionWonder } from './regionWonders.js?v=20261231zoo';
import { RoadNetworkBuilder } from './roadNetwork.js?v=20261224perf';
import { roadClass } from './roadClasses.js';
import { pickBuildingTemplate, getTemplateFootprint, addPackBuildingBatches } from './buildingPack.js?v=20261224perf';

export const CHUNK_SIZE = 64;
const TERRAIN_SEG = Math.round(CHUNK_SIZE / HEIGHT_GRID_STEP);
const UP = new THREE.Vector3(0, 1, 0);

const REGION_PALETTES = {
  highland: { build: ['#6a5a6a', '#7a4a6a', '#5a4a5a'], roof: '#8a3a5a', leaf: '#4a6a4a', trunk: '#5a4a3a', rock: '#6a6060' },
  river_valley: { build: ['#8a7a5a', '#7a6a4a', '#9a8a6a'], roof: '#7a3030', leaf: '#5a9a4a', trunk: '#6a4a2a', rock: '#7a7a6a' },
  cold_plateau: { build: ['#a8b0b8', '#98a0a8', '#c0c8d0'], roof: '#6a7a8a', leaf: '#5a7a6a', trunk: '#6a5a4a', rock: '#8a9098' },
  desert: { build: ['#c8a070', '#b89060'], roof: '#d8b080', leaf: '#8a9a4a', trunk: '#9a7a4a', rock: '#b09070' },
  sacred: { build: ['#7a5a4a', '#6a4a3a', '#8a6a5a'], roof: '#5a2a2a', leaf: '#3a6a3a', trunk: '#5a3a2a', rock: '#6a5a50' },
  countryside: { build: ['#c8b088', '#a89a70', '#d0c0a0'], roof: '#8a4a3a', leaf: '#5a9a4a', trunk: '#6a4a2a', rock: '#8a8a70' },
  wasteland: { build: ['#8a8a6a', '#7a7a5a'], roof: '#5a5a3a', leaf: '#7a8a5a', trunk: '#5a4a3a', rock: '#7a705a' },
  urban_coast: { build: ['#9a8aa0', '#8a7a90', '#a89ab0'], roof: '#6a4a6a', leaf: '#5a8a5a', trunk: '#6a4a2a', rock: '#8a8890' },
  tropical_coast: { build: ['#c8a870', '#b89860'], roof: '#8a6a3a', leaf: '#3a8a4a', trunk: '#8a6a3a', rock: '#a89880' }
};

function addInstanced(group, geometry, material, items, opts = {}) {
  if (!items.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const color = new THREE.Color();
  items.forEach((it, i) => {
    p.set(it.x, it.y, it.z);
    q.setFromAxisAngle(UP, it.ry || 0);
    s.set(it.sx || 1, it.sy || 1, it.sz || 1);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    if (it.color) {
      color.set(it.color);
      mesh.setColorAt(i, color);
    }
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  group.add(mesh);
  return mesh;
}

function boxCollider(x, y, z, halfX, halfY, halfZ) {
  return {
    min: new THREE.Vector3(x - halfX, y - halfY, z - halfZ),
    max: new THREE.Vector3(x + halfX, y + halfY, z + halfZ)
  };
}

function hash2i(a, b, s = 0) {
  let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul((s + 1) | 0, 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function makeLampGlowTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function vertexColor(zone, y, out) {
  if (zone === 'city') out.setHex(0x6d7a66);
  else if (zone === 'village') out.setHex(0x5f8a4f);
  else if (zone === 'coast') out.setHex(0xd8c89a);
  else if (zone === 'sea') out.setHex(0x6b7f78);
  else if (zone === 'mountain') {
    if (y > 30) out.setHex(0xd7d2c8);
    else if (y > 16) out.setHex(0x8c8072);
    else out.setHex(0x6f7a5f);
  } else out.setHex(0x5b7a4e);
  return out;
}

export class CaveManager {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.built = new Map();
    this.colliders = [];
  }

  update(playerPos) {
    this.updateFoci([playerPos]);
  }

  updateFoci(points) {
    const foci = Array.isArray(points) && points.length ? points : [{ x: 0, z: 0 }];
    for (const cave of this.terrain.caves) {
      let nearest = Infinity;
      for (const p of foci) {
        const d = Math.hypot(p.x - cave.x, p.z - cave.z);
        if (d < nearest) nearest = d;
      }
      if (nearest < 170 && !this.built.has(cave.id)) this.build(cave);
      else if (nearest > 260 && this.built.has(cave.id)) this.dispose(cave.id);
    }
  }

  build(cave) {
    if (this.built.has(cave.id)) return;
    const group = new THREE.Group();
    group.name = cave.id;
    const entranceY = this.terrain.heightAt(cave.x, cave.z);
    let dirX = cave.dirX;
    let dirZ = cave.dirZ;
    const len = 11;
    const width = 7;
    const height = 5.2;
    const segments = [];
    const colliders = [];

    const rockMat = new THREE.MeshLambertMaterial({ color: 0x4a4642 });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x3a3734 });

    let px = cave.x + dirX * 2;
    let pz = cave.z + dirZ * 2;
    let floorY = entranceY - 1.5;
    let angle = Math.atan2(dirX, dirZ);
    let side = 1;

    for (let i = 0; i < 6; i++) {
      const cx = px + dirX * (len / 2);
      const cz = pz + dirZ * (len / 2);
      floorY -= 2.0;
      const cy = floorY;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, len + 2), rockMat);
      floor.position.set(cx, cy, cz);
      floor.rotation.y = angle;
      floor.receiveShadow = true;
      group.add(floor);

      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(width + 1, 0.6, len + 2), wallMat);
      ceiling.position.set(cx, cy + height, cz);
      ceiling.rotation.y = angle;
      group.add(ceiling);

      const perpX = Math.cos(angle);
      const perpZ = -Math.sin(angle);
      for (const s of [-1, 1]) {
        const wx = cx + perpX * (width / 2) * s;
        const wz = cz + perpZ * (width / 2) * s;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, height, len + 3), wallMat);
        wall.position.set(wx, cy + height / 2, wz);
        wall.rotation.y = angle;
        wall.castShadow = true;
        group.add(wall);
        colliders.push(boxCollider(wx, cy + height / 2, wz, 1.2, height / 2, len / 2 + 1.5));
      }

      const ceilCollider = boxCollider(cx, cy + height, cz, width / 2, 0.6, len / 2);
      colliders.push(ceilCollider);

      segments.push({
        x: cx, z: cz, angle, floorY: cy,
        halfW: width / 2, halfL: len / 2, height,
        dirX: Math.sin(angle), dirZ: Math.cos(angle)
      });

      if (i % 2 === 0) {
        // Sin PointLight por cueva (evita recompilar TODOS los shaders de Three.js)
      }

      px += dirX * len;
      pz += dirZ * len;
      if (i % 2 === 1) {
        const turn = side * 0.45;
        side *= -1;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        const ndx = dirX * cos - dirZ * sin;
        const ndz = dirX * sin + dirZ * cos;
        dirX = ndx; dirZ = ndz;
        angle = Math.atan2(dirX, dirZ);
      }
    }

    const roomX = px + dirX * 8;
    const roomZ = pz + dirZ * 8;
    const roomY = floorY - 1.2;
    const room = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 18), rockMat);
    room.position.set(roomX, roomY, roomZ);
    room.receiveShadow = true;
    group.add(room);
    const roomCeil = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 18), wallMat);
    roomCeil.position.set(roomX, roomY + 7, roomZ);
    group.add(roomCeil);
    for (const s of [-1, 1]) {
      const wallA = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 0.6), wallMat);
      wallA.position.set(roomX, roomY + 3.5, roomZ + s * 9);
      group.add(wallA);
      colliders.push(boxCollider(roomX, roomY + 3.5, roomZ + s * 9, 9, 3.5, 1.2));
      const wallB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 18), wallMat);
      wallB.position.set(roomX + s * 9, roomY + 3.5, roomZ);
      group.add(wallB);
      colliders.push(boxCollider(roomX + s * 9, roomY + 3.5, roomZ, 1.2, 3.5, 9));
    }
    // Sin roomLight PointLight (evita recompilación global de shaders)
    segments.push({ x: roomX, z: roomZ, angle: 0, floorY: roomY, halfW: 9, halfL: 9, height: 7, dirX: 0, dirZ: 1 });

    // Entrada: marco de roca abierto y oscuridad interior
    const entranceAngle = Math.atan2(cave.dirX, cave.dirZ);
    const archMat = new THREE.MeshLambertMaterial({ color: 0x2b2a28 });
    const perpX = Math.cos(entranceAngle);
    const perpZ = -Math.sin(entranceAngle);
    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.4, 1.8), archMat);
      pillar.position.set(
        cave.x + perpX * (width / 2 + 1) * s + cave.dirX * 0.6,
        entranceY + 3.2,
        cave.z + perpZ * (width / 2 + 1) * s + cave.dirZ * 0.6
      );
      pillar.rotation.y = entranceAngle;
      group.add(pillar);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 5, 1.4, 2), archMat);
    lintel.position.set(cave.x + cave.dirX * 0.6, entranceY + 5.9, cave.z + cave.dirZ * 0.6);
    lintel.rotation.y = entranceAngle;
    group.add(lintel);
    const hole = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 1, height),
      new THREE.MeshBasicMaterial({ color: 0x050507 })
    );
    hole.position.set(cave.x + dirX * 1.2, entranceY + 1.6, cave.z + dirZ * 1.2);
    hole.rotation.y = entranceAngle;
    group.add(hole);

    this.scene.add(group);
    this.built.set(cave.id, { group, segments, colliders });
    this.colliders.push(...colliders);
  }

  dispose(caveId) {
    const data = this.built.get(caveId);
    if (!data) return;
    this.scene.remove(data.group);
    data.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
    this.colliders = this.colliders.filter(c => !data.colliders.includes(c));
    this.built.delete(caveId);
  }

  groundAt(x, z, currentY) {
    let best = null;
    for (const data of this.built.values()) {
      for (const s of data.segments) {
        const dx = x - s.x, dz = z - s.z;
        const along = dx * s.dirX + dz * s.dirZ;
        const side = dx * s.dirZ - dz * s.dirX;
        if (Math.abs(along) <= s.halfL + 0.6 && Math.abs(side) <= s.halfW + 0.6) {
          const top = s.floorY + 0.25;
          const inside = currentY >= s.floorY - 0.8 && currentY <= s.floorY + s.height + 1.2;
          if (inside && (best === null || top > best)) best = top;
        }
      }
    }
    return best;
  }
}

export class World {
  constructor(scene, terrain, opts = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.chunks = new Map();
    this.viewRadius = 3;
    this.treeLodDistance = Math.max(40, Number(opts.treeLodDistance) || 132);
    this.vegetationDensity = 0.78;
    this.vegetationCullDist = 112;
    this.maxWindowsPerChunk = 260;
    this.onLoad = opts.onLoad || (() => {});
    this.onUnload = opts.onUnload || (() => {});
    this.quality = opts.quality || 'media';
    this.buildBudgetMs = Number(opts.buildBudgetMs) || 3.4;
    this.buildMaxChunks = Number(opts.buildMaxChunks) || 1;
    this._disposeQueue = [];
    this._lodTick = 0;
    this._lastFocusKey = '';
    this.matTerrain = createTerrainMaterial(this.quality);
    this.staticColliders = [];
    this.staticPlatforms = [];
    this.landmarks = terrain.isRegionWorld
      ? (terrain.landmarks || []).map(l => ({ id: l.id, x: l.x, z: l.z, r: l.r || (l.main ? 30 : 18) }))
      : [
        { x: 172, z: 4, r: 30 },
        { x: 64, z: 58, r: 18 },
        { x: -92, z: 66, r: 18 }
      ];
    this.caveManager = new CaveManager(scene, terrain);
    this.rng = mulberry32(terrain.seedHash ^ 0xA5A5A5A5);
    this.roadBuilder = new RoadNetworkBuilder({ terrain, quality: this.quality });
    // Pack de edificios low-poly: solo para el mundo regional torre-roja.
    this.useBuildingPack = !!terrain.isRegionWorld;

    this.matBuilding = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.matCabin = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.cabinWood });
    this.matRoof = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.roofBlueGray });
    this.matTrunk = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.trunk });
    this.matLeaf = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.leafSage });
    this.matRegionLeaf = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.matRegionTrunk = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.matRock = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.rockWarm });
    this.matRoad = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.asphaltFallback });
    this.matLamp = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.lampPole });
    this.matSignalRed = new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0x661111 });
    this.matSignalYellow = new THREE.MeshStandardMaterial({ color: 0xffcc44, emissive: 0x665511 });
    this.matSignalGreen = new THREE.MeshStandardMaterial({ color: 0x33dd66, emissive: 0x115522 });
    this.geoPole = new THREE.CylinderGeometry(0.09, 0.13, 3.2, 6);
    this.geoSignalBox = new THREE.BoxGeometry(0.42, 1.1, 0.3);
    this.geoSignal = new THREE.SphereGeometry(0.14, 8, 8);

    this.geoBox = new THREE.BoxGeometry(1, 1, 1);
    this.geoTrunk = new THREE.CylinderGeometry(0.16, 0.24, 1, 6);
    this.geoLeaf = new THREE.ConeGeometry(1, 1, 7);
    this.geoRock = new THREE.IcosahedronGeometry(1, 0);
    this.geoRoof = new THREE.ConeGeometry(1, 1, 4);
    this.geoLamp = new THREE.CylinderGeometry(0.08, 0.12, 1, 6);
    this.geoBench = new THREE.BoxGeometry(1.7, 0.42, 0.55);
    this.geoHydrant = new THREE.CylinderGeometry(0.14, 0.18, 0.8, 8);
    this.geoDash = new THREE.PlaneGeometry(0.26, 2.6);
    this.geoDash.rotateX(-Math.PI / 2);
    this.geoCross = new THREE.PlaneGeometry(1, 1);
    this.geoCross.rotateX(-Math.PI / 2);
    this.matBench = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.benchWood });
    this.matHydrant = new THREE.MeshStandardMaterial({ color: 0xd43a2a, roughness: 0.55 });

    // Vida urbana 3000: cafeteria, parque y cancha
    this.geoCafeTable = new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12);
    this.geoStool = new THREE.CylinderGeometry(0.2, 0.22, 0.52, 8);
    this.geoHoop = new THREE.TorusGeometry(0.28, 0.035, 6, 14);
    this.geoParkGrass = new THREE.CircleGeometry(7, 30);
    this.geoParkGrass.rotateX(-Math.PI / 2);
    this.geoLadderRung = new THREE.BoxGeometry(0.62, 0.055, 0.09);
    this.matLadder = new THREE.MeshLambertMaterial({ color: 0x5d6673 });
    this._ladderRails = null;
    this._ladderRungs = null;
    this.matCafeWall = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.cafeWall });
    this.matCafeRoof = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.cafeRoof });
    this.matNeon = new THREE.MeshStandardMaterial({ color: 0x7dffae, emissive: 0x1aff9a, emissiveIntensity: 0.4, roughness: 0.45 });
    this.matCourt = new THREE.MeshLambertMaterial({ color: 0x2f6f7a });
    this.matCourtKey = new THREE.MeshLambertMaterial({ color: 0xc25b38 });
    this.matCourtLine = new THREE.MeshBasicMaterial({ color: 0xeaf2ff });
    this.matCourtNet = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    this.matCourtSquare = new THREE.MeshBasicMaterial({ color: 0xe63946 });
    const parkGrassTex = createParkGrassTexture();
    this.matParkGrass = new THREE.MeshLambertMaterial({ map: parkGrassTex || null, color: parkGrassTex ? COZY_PALETTE.parkGrassTint : COZY_PALETTE.parkGrass });
    this.matHoop = new THREE.MeshLambertMaterial({ color: 0xff7028 });
    this.geoBloom = new THREE.ConeGeometry(0.17, 0.24, 6);
    this.geoBloom.translate(0, 0.12, 0);
    this.matBloom = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.matFlowerStem = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.flowerStem });
    this.geoSnowPatch = new THREE.CircleGeometry(1, 10);
    this.geoSnowPatch.rotateX(-Math.PI / 2);
    this.matSnowPatch = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
    this.season = 'spring';
    this.geoWindowGlow = new THREE.PlaneGeometry(1, 1);
    this.matWindowGlow = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, visible: false, depthWrite: false });
    this.matNeonGlow = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, visible: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.nightFactor = 0;
    this._neonTick = 0;
    this._lightingBuildings = null;
    this.neonLights = [];
    for (let i = 0; i < 2; i++) {
      const light = new THREE.PointLight(0xff2fa0, 0, 34, 1.5);
      // Mantener visible=true con intensity=0 evita recompilar TODOS los shaders en r152
      light.visible = true;
      this.scene.add(light);
      this.neonLights.push(light);
    }
    this.streetLightBudget = 2;
    this._streetTick = 0;
    this._streetLamps = null;
    this.geoStreetBulb = new THREE.SphereGeometry(0.24, 8, 6);
    this.geoStreetDisc = new THREE.CircleGeometry(1, 20);
    this.geoStreetDisc.rotateX(-Math.PI / 2);
    this.matStreetBulb = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, visible: false, depthWrite: false });
    this.matStreetGlow = new THREE.MeshBasicMaterial({ map: makeLampGlowTexture(), color: 0xffffff, transparent: true, opacity: 0, visible: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    this.streetLights = [];
    for (let i = 0; i < 4; i++) {
      const spot = new THREE.SpotLight(0xffb15a, 0, 60, 0.82, 0.75, 1.2);
      // Mantener visible=true con intensity=0 evita recompilar TODOS los shaders al anochecer
      spot.visible = true;
      spot.castShadow = false;
      spot.shadow.mapSize.width = 512;
      spot.shadow.mapSize.height = 512;
      spot.shadow.camera.near = 0.5;
      spot.shadow.camera.far = 60;
      spot.shadow.bias = -0.0008;
      spot.shadow.normalBias = 0.03;
      spot.target.position.set(0, 0, 0);
      this.scene.add(spot);
      this.scene.add(spot.target);
      this.streetLights.push(spot);
    }

    for (const g of [this.geoBox, this.geoTrunk, this.geoLeaf, this.geoRock, this.geoRoof, this.geoLamp, this.geoPole, this.geoSignalBox, this.geoSignal, this.geoBench, this.geoHydrant, this.geoDash, this.geoCross, this.geoCafeTable, this.geoStool, this.geoHoop, this.geoParkGrass, this.geoLadderRung, this.geoBloom, this.geoSnowPatch, this.geoWindowGlow, this.geoStreetBulb, this.geoStreetDisc]) {
      g.userData.shared = true;
    }
    for (const m of [this.matBuilding, this.matCabin, this.matRoof, this.matTrunk, this.matLeaf, this.matRegionLeaf, this.matRegionTrunk, this.matRock, this.matRoad, this.matLamp, this.matSignalRed, this.matSignalYellow, this.matSignalGreen, this.matBench, this.matHydrant, this.matCafeWall, this.matCafeRoof, this.matNeon, this.matCourt, this.matCourtKey, this.matCourtLine, this.matCourtNet, this.matCourtSquare, this.matParkGrass, this.matHoop, this.matLadder, this.matBloom, this.matFlowerStem, this.matSnowPatch, this.matWindowGlow, this.matNeonGlow, this.matStreetBulb, this.matStreetGlow]) {
      m.userData.shared = true;
    }

    // Red vial para el continente torre-roja (mobiliario de esquina, banquetas)
    this.urbanNet = terrain.isRegionWorld ? buildUrbanNetwork() : null;
    this.cityNet = !terrain.isRegionWorld ? buildGridNetwork(ROAD_SPACING, -CITY_RADIUS, CITY_RADIUS, -CITY_RADIUS, CITY_RADIUS) : null;

    if (terrain.isRegionWorld) {
      const sky = getSkyTexture();
      if (sky) {
        sky.userData.onFail = () => {
          this.scene.background = new THREE.Color(0x9fc3e0);
        };
        this.scene.background = sky;
      }
      console.log('[torre-roja] capa urbana v2 activa: asfalto, banquetas, semaforos de esquina y muros perimetrales');
    }
  }

  addBuildingBatches(group, items, opts = {}) {
    if (!items.length) return;
    const buckets = new Map();
    for (const item of items) {
      const key = item.materialKey || 'fallback';
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(item);
    }
    for (const [key, list] of buckets) {
      const material = key === 'fallback'
        ? this.matBuilding
        : (getBuildingMaterial(key) || this.matBuilding);
      const clean = key === 'fallback'
        ? list
        : list.map(item => {
          if (!item.color) return item;
          const copy = { ...item };
          delete copy.color;
          return copy;
        });
      addInstanced(group, this.geoBox, material, clean, opts);
    }
  }

  // Adapta una malla plana (calzada/banqueta) a la altura real del terreno.
  // Transforma a mundo, fija la altura y vuelve a local (agnostico a la rotacion).
  drapePlane(mesh, offset = 0.03) {
    const geo = mesh.geometry;
    if (!geo || !this.terrain) return mesh;
    mesh.updateMatrixWorld(true);
    const pos = geo.attributes.position;
    const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld);
      v.y = this.terrain.heightAt(v.x, v.z) + offset;
      v.applyMatrix4(inv);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    mesh.userData.draped = true;
    return mesh;
  }

  // Instancias inclinadas segun la normal del terreno (lineas, cruces)
  addTiltedInstances(group, geometry, material, items, opts = {}) {
    if (!items.length) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    const m = new THREE.Matrix4();
    const qYaw = new THREE.Quaternion();
    const qTilt = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    items.forEach((it, i) => {
      const e = 0.9;
      const hL = this.terrain.heightAt(it.x - e, it.z);
      const hR = this.terrain.heightAt(it.x + e, it.z);
      const hD = this.terrain.heightAt(it.x, it.z - e);
      const hU = this.terrain.heightAt(it.x, it.z + e);
      normal.set(hL - hR, 2 * e, hD - hU).normalize();
      qYaw.setFromAxisAngle(up, it.ry || 0);
      qTilt.setFromUnitVectors(up, normal);
      qTilt.multiply(qYaw);
      p.set(it.x, it.y, it.z);
      s.set(it.sx || 1, it.sy || 1, it.sz || 1);
      m.compose(p, qTilt, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  addBuildingLadder(collider, x, baseY, z, w, d, h) {
    if (!collider || !this._ladderRails) return;
    if (!(h >= 2.4)) return;
    const seed = (Math.imul(Math.round(x * 10) | 0, 73856093) ^ Math.imul(Math.round(z * 10) | 0, 19349663)) >>> 0;
    const sides = [
      { nx: 1, nz: 0, ex: w / 2 + 0.3, ez: 0, ry: Math.PI / 2 },
      { nx: -1, nz: 0, ex: -(w / 2 + 0.3), ez: 0, ry: Math.PI / 2 },
      { nx: 0, nz: 1, ex: 0, ez: d / 2 + 0.3, ry: 0 },
      { nx: 0, nz: -1, ex: 0, ez: -(d / 2 + 0.3), ry: 0 }
    ];
    const side = sides[seed % 4];
    const lx = x + side.ex;
    const lz = z + side.ez;
    const topY = baseY + h;
    const rx = side.ry === 0 ? 0.31 : 0;
    const rz = side.ry === 0 ? 0 : 0.31;
    this._ladderRails.push(
      { x: lx + rx, y: baseY + h / 2, z: lz + rz, ry: side.ry, sx: 0.09, sy: h, sz: 0.09 },
      { x: lx - rx, y: baseY + h / 2, z: lz - rz, ry: side.ry, sx: 0.09, sy: h, sz: 0.09 }
    );
    const rungs = Math.max(2, Math.floor(h / 0.45));
    for (let i = 0; i < rungs; i++) {
      this._ladderRungs.push({ x: lx, y: baseY + 0.35 + i * 0.45, z: lz, ry: side.ry });
    }
    collider.climb = { x: lx, z: lz, baseY, topY, inX: -side.nx, inZ: -side.nz };
  }

  flushLadders(group) {
    const rails = this._ladderRails || [];
    const rungs = this._ladderRungs || [];
    if (rails.length) addInstanced(group, this.geoBox, this.matLadder, rails, { cast: false });
    if (rungs.length) addInstanced(group, this.geoLadderRung, this.matLadder, rungs, { cast: false });
  }

  getClimbZoneAt(x, z, y = 0) {
    for (const c of this.getCollidersNear({ x, z }, 2)) {
      const climb = c.climb;
      if (!climb) continue;
      if (y < climb.baseY - 0.6 || y > climb.topY + 0.6) continue;
      const dx = x - climb.x;
      const dz = z - climb.z;
      const radius = Number.isFinite(climb.radius) ? climb.radius : 1.2;
      if (dx * dx + dz * dz > radius * radius) continue;
      return climb;
    }
    return null;
  }

  tagFoliage(group, biome) {
    const pine = biome === 'cold_plateau' || biome === 'highland';
    group.traverse((o) => {
      if (!o.isInstancedMesh || o.geometry !== this.geoLeaf) return;
      const base = o.instanceColor ? Float32Array.from(o.instanceColor.array) : null;
      o.userData.seasonalFoliage = {
        pine,
        base,
        material: base ? null : o.material,
        materialColor: base ? null : o.material.color.getHex()
      };
    });
  }

  applySeasonToChunk(chunk) {
    if (!chunk || !chunk.group) return;
    const pal = SEASON_PALETTES[this.season] || SEASON_PALETTES.spring;
    const c = new THREE.Color();
    const target = new THREE.Color();
    chunk.group.traverse((o) => {
      if (o.userData.seasonalFoliage) {
        const f = o.userData.seasonalFoliage;
        if (f.base && o.instanceColor) {
          const count = Math.min(o.count, Math.floor(f.base.length / 3));
          for (let i = 0; i < count; i++) {
            const hex = f.pine ? pal.pine : pal.deciduous[i % pal.deciduous.length];
            target.setHex(hex);
            const br = (f.base[i * 3] + f.base[i * 3 + 1] + f.base[i * 3 + 2]) / 3;
            const k = 0.82 + Math.max(0, Math.min(1, br)) * 0.32;
            c.copy(target).multiplyScalar(k);
            o.setColorAt(i, c);
          }
          o.instanceColor.needsUpdate = true;
        } else if (f.material) {
          f.material.color.setHex(f.pine ? pal.pine : pal.deciduous[0]);
        }
      } else if (o.userData.seasonalFlower) {
        const baseCount = o.userData.seasonalFlower.count || o.count;
        const ratio = this.season === 'winter' ? 0 : (this.season === 'autumn' ? 0.25 : (this.season === 'summer' ? 0.6 : 1));
        o.visible = ratio > 0;
        if (!o.userData.seasonalFlower.baseCount) o.userData.seasonalFlower.baseCount = baseCount;
        o.count = Math.max(0, Math.floor(o.userData.seasonalFlower.baseCount * ratio));
      } else if (o.userData.seasonalSnow) {
        o.visible = this.season === 'winter' && pal.snow > 0;
      }
    });
  }

  setPerformanceConfig(cfg = {}) {
    if (Number.isFinite(cfg.vegetationDensity)) this.vegetationDensity = cfg.vegetationDensity;
    if (Number.isFinite(cfg.vegetationCullDist)) this.vegetationCullDist = cfg.vegetationCullDist;
    if (Number.isFinite(cfg.treeLodDistance)) this.treeLodDistance = cfg.treeLodDistance;
    if (Number.isFinite(cfg.maxWindowsPerChunk)) this.maxWindowsPerChunk = cfg.maxWindowsPerChunk;
    if (Number.isFinite(cfg.buildBudgetMs)) this.buildBudgetMs = cfg.buildBudgetMs;
    this._lodTick = 0;
  }

  setSeason(seasonKey) {
    if (!SEASON_PALETTES[seasonKey]) return this.season;
    if (this.season === seasonKey) return this.season;
    this.season = seasonKey;
    const pal = SEASON_PALETTES[seasonKey];
    if (this.matParkGrass) this.matParkGrass.color.setHex(this.matParkGrass.map ? (seasonKey === 'autumn' ? 0xe5ca82 : (seasonKey === 'winter' ? 0xcfdbe0 : 0xdff5d8)) : pal.grass);
    if (this.matTerrain && this.matTerrain.userData && this.matTerrain.userData.seasonUniform) {
      this.matTerrain.userData.seasonUniform.value = seasonKey === 'summer' ? 1 : (seasonKey === 'autumn' ? 2 : (seasonKey === 'winter' ? 3 : 0));
    }
    setTreeSeason(seasonKey);
    setVegetationSeason(seasonKey);
    for (const chunk of this.chunks.values()) this.applySeasonToChunk(chunk);
    return this.season;
  }

  buildSeasonalLayer(group, colliders, centerX, centerZ, region, zone, rng) {
    const biome = region ? region.biome : zone;
    const isSettlement = !!(this.terrain.isRegionWorld && getSettlementAt(centerX, centerZ, 20));
    // Vegetación viva instanciada por bioma (hierbas, helechos, arbustos, flores reales, agaves)
    buildChunkVegetation({
      group,
      terrain: this.terrain,
      colliders,
      centerX,
      centerZ,
      chunkSize: CHUNK_SIZE,
      biome,
      isSettlement,
      density: this.vegetationDensity,
      rng
    });

    const half = CHUNK_SIZE * 0.46;
    const roadCheck = (x, z) => {
      if (this.terrain.roadMask && this.terrain.roadMask(x, z) > 0.05) return true;
      if (this.terrain.roadDistance && this.terrain.roadDistance(x, z) < 3) return true;
      return false;
    };
    const cold = biome === 'cold_plateau' || biome === 'highland' || zone === 'mountain';
    if (cold) {
      const patches = [];
      for (let i = 0; i < 18; i++) {
        const x = centerX + (rng() - 0.5) * half * 2;
        const z = centerZ + (rng() - 0.5) * half * 2;
        const y = this.terrain.heightAt(x, z);
        if (y < SEA_LEVEL + 0.5 || roadCheck(x, z)) continue;
        patches.push({ x, y: y + 0.06, z, sx: 1 + rng() * 2.2, sy: 1, sz: 1 + rng() * 2.2, ry: rng() * Math.PI });
      }
      const snowMesh = addInstanced(group, this.geoSnowPatch, this.matSnowPatch, patches, { cast: false });
      if (snowMesh) snowMesh.userData.seasonalSnow = true;
    }
  }

  addTreeItem(x, z, kind = 'tree', scale = 1) {
    if (!this._treeItems) return;
    // Guardia central anti-árboles en carreteras: nunca generar troncos sobre el asfalto ni en los carriles
    if (this.terrain) {
      if (this.terrain.roadMask) {
        if (this.terrain.roadMask(x, z) > 0.01) return;
        const pad = 2.6;
        if (this.terrain.roadMask(x + pad, z) > 0.05 || this.terrain.roadMask(x - pad, z) > 0.05
          || this.terrain.roadMask(x, z + pad) > 0.05 || this.terrain.roadMask(x, z - pad) > 0.05) return;
      }
      if (this.terrain.roadDistance && this.terrain.roadDistance(x, z) < 5.8) return;
    }
    const seed = hash2i(x * 10, z * 10, 31);
    const type = pickTreeType(this._treeBiome || 'default', kind, seed);
    const variant = seed % 2;
    this._treeItems.push({
      x, z,
      y: this.terrain.heightAt(x, z),
      type,
      scale: scale * (0.9 + ((seed >>> 8) % 100) / 100 * 0.35),
      rot: ((seed >>> 4) % 628) / 100,
      variant
    });
  }
  buildNightLights(group, region, zone) {
    const buildings = this._lightingBuildings || [];
    const metroZone = !!(zone === 'city' || (region && region.biome === 'urban_coast'));
    const windows = [];
    const neons = [];
    const anchors = [];
    const warm = [0xffd9a0, 0xffc478, 0xfff2cc, 0xffe4b5, 0xf7e6c4];
    const cool = [0xbfe0ff, 0xd6ecff];
    const neonColors = [0xff2fa0, 0x22e5ff, 0x9dff3a, 0xff8a2a, 0xb86bff, 0xffe14d];
    const rot = (b, lx, lz) => {
      const c = Math.cos(b.ry || 0);
      const s = Math.sin(b.ry || 0);
      return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c };
    };
    let capped = false;
    for (const b of buildings) {
      if (capped) break;
      const metro = metroZone && b.metro !== false;
      const h = b.h;
      const faceList = h >= 5 ? [
        { len: b.w, ry: 0, nx: 0, nz: 1 },
        { len: b.w, ry: Math.PI, nx: 0, nz: -1 },
        { len: b.d, ry: Math.PI / 2, nx: 1, nz: 0 },
        { len: b.d, ry: -Math.PI / 2, nx: -1, nz: 0 }
      ] : [
        { len: b.w, ry: 0, nx: 0, nz: 1 },
        { len: b.d, ry: Math.PI / 2, nx: 1, nz: 0 }
      ];
      for (const face of faceList) {
        const cols = Math.max(1, Math.floor((face.len - 1.4) / 2.6));
        const rows = Math.max(1, Math.floor((h - 2.2) / 3));
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const seed = hash2i(b.x * 10 + col * 7, b.z * 10 + row * 13, 1);
            if (seed % 100 < 33) continue;
            const along = (col - (cols - 1) / 2) * 2.6;
            let lx = 0;
            let lz = 0;
            if (face.nz === 1) { lx = along; lz = b.d / 2 + 0.04; }
            else if (face.nz === -1) { lx = -along; lz = -(b.d / 2 + 0.04); }
            else if (face.nx === 1) { lz = -along; lx = b.w / 2 + 0.04; }
            else { lz = along; lx = -(b.w / 2 + 0.04); }
            const p = rot(b, lx, lz);
            const colorSet = seed % 23 === 0 ? cool : warm;
            windows.push({
              x: p.x,
              y: b.baseY + 1.7 + row * 3,
              z: p.z,
              ry: face.ry + (b.ry || 0),
              sx: 0.95, sy: 1.35, sz: 1,
              color: colorSet[seed % colorSet.length]
            });
            if (windows.length >= (this.maxWindowsPerChunk || 260)) { capped = true; break; }
          }
          if (capped) break;
        }
        if (capped) break;
      }
      if (!capped) {
        const lp = rot(b, 0, b.d / 2 + 0.08);
        windows.push({ x: lp.x, y: b.baseY + 2.7, z: lp.z, ry: b.ry || 0, sx: 0.6, sy: 0.35, sz: 1, color: 0xffe1a8 });
      }
      if (metro && h >= 8) {
        const seed = hash2i(b.x * 10, b.z * 10, 7);
        const color = neonColors[seed % neonColors.length];
        const p1 = rot(b, b.w / 2 + 0.09, seed % 2 ? -b.d * 0.18 : b.d * 0.18);
        const vh = Math.min(7, h * 0.45);
        neons.push({ x: p1.x, y: b.baseY + h * 0.55, z: p1.z, ry: Math.PI / 2 + (b.ry || 0), sx: 0.4, sy: vh, sz: 1, color });
        anchors.push({ x: p1.x, y: b.baseY + h * 0.55, z: p1.z, color });
        if (seed % 3 !== 0) {
          const p2 = rot(b, 0, b.d / 2 + 0.1);
          const sw = Math.min(b.w * 0.62, 6.5);
          const color2 = neonColors[(seed + 3) % neonColors.length];
          neons.push({ x: p2.x, y: b.baseY + h - 1.6, z: p2.z, ry: b.ry || 0, sx: sw, sy: 1.15, sz: 1, color: color2 });
          anchors.push({ x: p2.x, y: b.baseY + h - 1.6, z: p2.z, color: color2 });
        }
        if (seed % 4 === 0) {
          const p3 = rot(b, 0, b.d / 2 + 0.12);
          neons.push({ x: p3.x, y: b.baseY + 3.1, z: p3.z, ry: b.ry || 0, sx: 1.7, sy: 0.55, sz: 1, color: neonColors[(seed + 1) % neonColors.length] });
        }
      }
    }
    if (windows.length) {
      const mesh = addInstanced(group, this.geoWindowGlow, this.matWindowGlow, windows, { cast: false });
      if (mesh) mesh.renderOrder = 4;
    }
    if (neons.length) {
      const mesh = addInstanced(group, this.geoWindowGlow, this.matNeonGlow, neons, { cast: false });
      if (mesh) mesh.renderOrder = 5;
    }
    return anchors;
  }

  buildStreetLights(group) {
    const anchors = this._streetLamps || [];
    if (!anchors.length) return anchors;
    const bulbs = [];
    const discs = [];
    for (const a of anchors) {
      const seed = hash2i(a.x * 10, a.z * 10, 21);
      bulbs.push({ x: a.x, y: a.y + 4.55, z: a.z, sx: 1, sy: 1, sz: 1, color: a.color });
      const size = 2.3 + (seed % 100) / 100 * 1.1;
      discs.push({ x: a.x, y: a.y + 0.05, z: a.z, sx: size, sy: 1, sz: size, ry: 0, color: a.color });
    }
    const bulbMesh = addInstanced(group, this.geoStreetBulb, this.matStreetBulb, bulbs, { cast: false });
    const discMesh = addInstanced(group, this.geoStreetDisc, this.matStreetGlow, discs, { cast: false });
    if (bulbMesh) bulbMesh.renderOrder = 6;
    if (discMesh) discMesh.renderOrder = 3;
    return anchors;
  }

  setStreetLightBudget(n) {
    this.streetLightBudget = Math.max(1, Math.min(this.streetLights.length, Math.round(Number(n) || 2)));
    return this.streetLightBudget;
  }

  updateStreetLights(focus) {
    const n = this.nightFactor;
    const budget = Math.max(1, Math.min(this.streetLights.length, this.streetLightBudget || 2));
    if (n <= 0.02 || !focus) {
      for (const light of this.streetLights) { light.intensity = 0; }
      return;
    }
    const fx = focus.x;
    const fz = focus.z;
    const best = [];
    for (const chunk of this.chunks.values()) {
      for (const a of chunk.streetLampAnchors || []) {
        const d = (a.x - fx) * (a.x - fx) + (a.z - fz) * (a.z - fz);
        if (d > 3600) continue;
        best.push({ a, d });
      }
    }
    best.sort((p, q) => p.d - q.d);
    for (let i = 0; i < this.streetLights.length; i++) {
      const light = this.streetLights[i];
      const entry = best[i];
      if (!entry || i >= budget) {
        light.intensity = 0;
        continue;
      }
      const a = entry.a;
      light.position.set(a.x, a.y + 4.4, a.z);
      light.target.position.set(a.x, a.y + 0.02, a.z);
      light.target.updateMatrixWorld();
      light.color.setHex(a.color || 0xffb15a);
      light.intensity = n * 30;
    }
  }

  setNightFactor(f, focus) {
    const n = Math.max(0, Math.min(1, Number(f) || 0));
    if (Math.abs(n - this.nightFactor) > 0.004) {
      this.nightFactor = n;
      const on = n > 0.02;
      this.matWindowGlow.visible = on;
      this.matWindowGlow.opacity = 0.92 * n;
      this.matNeonGlow.visible = on;
      this.matNeonGlow.opacity = Math.min(1, 0.25 + n * 0.85);
      this.matStreetBulb.visible = on;
      this.matStreetBulb.opacity = n;
      this.matStreetGlow.visible = on;
      this.matStreetGlow.opacity = 0.6 * n;
    }
    if (n <= 0.02) {
      for (const light of this.neonLights) { light.intensity = 0; }
      this.updateStreetLights(null);
      return;
    }
    if (!focus) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this._neonTick < 350 && this.neonLights.some((l) => l.intensity > 0)) return;
    this._neonTick = now;
    const fx = focus.x;
    const fz = focus.z;
    const best = [];
    for (const chunk of this.chunks.values()) {
      for (const a of chunk.neonAnchors || []) {
        const d = (a.x - fx) * (a.x - fx) + (a.z - fz) * (a.z - fz);
        if (d > 4900) continue;
        best.push({ a, d });
      }
    }
    best.sort((p, q) => p.d - q.d);
    for (let i = 0; i < this.neonLights.length; i++) {
      const light = this.neonLights[i];
      const entry = best[i];
      if (!entry) { light.intensity = 0; continue; }
      light.position.set(entry.a.x, entry.a.y, entry.a.z);
      light.color.setHex(entry.a.color);
      light.intensity = n * 20;
    }
    this.updateStreetLights(focus);
  }

  tickSeason(dt) {
    updateTreeSeason(dt);
  }

  disposeNightLights() {
    for (const light of this.neonLights || []) this.scene.remove(light);
    this.neonLights = [];
    for (const light of this.streetLights || []) {
      this.scene.remove(light);
      if (light.target) this.scene.remove(light.target);
    }
    this.streetLights = [];
  }

  update(playerPos) {
    this.updateFoci([playerPos]);
  }

  updateFoci(points) {
    const foci = Array.isArray(points) && points.length ? points : [{ x: 0, z: 0 }];
    const R = this.viewRadius;
    const unloadR = R + 1; // histéresis de 1 chunk para evitar carga/descarga repetitiva en bordes
    const timeNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const now = timeNow();
    const isInitial = this.chunks.size === 0;

    const focusCells = foci.map((p) => ({
      cx: Math.floor(p.x / CHUNK_SIZE),
      cz: Math.floor(p.z / CHUNK_SIZE)
    }));
    const focusKey = focusCells.map((c) => c.cx + ',' + c.cz).join('|') + ':' + R;
    const focusChanged = focusKey !== this._lastFocusKey;
    if (focusChanged) this._hasMissingChunks = true;

    let built = 0;
    const canBuildNow = isInitial || now >= (this._nextChunkBuildAt || 0);
    if (canBuildNow && (this._hasMissingChunks !== false || focusChanged)) {
      const missing = [];
      for (const cell of focusCells) {
        for (let dz = -R; dz <= R; dz++) {
          for (let dx = -R; dx <= R; dx++) {
            const cx = cell.cx + dx;
            const cz = cell.cz + dz;
            const key = cx + ',' + cz;
            if (!this.chunks.has(key)) {
              missing.push({ cx, cz, key, d: dx * dx + dz * dz });
            }
          }
        }
      }

      if (missing.length) {
        missing.sort((a, b) => a.d - b.d);
        const budgetMs = isInitial ? 14 : (this.buildBudgetMs || 2.0);
        const maxChunks = isInitial ? 4 : 1;
        const start = timeNow();
        for (const item of missing) {
          if (this.chunks.has(item.key)) continue;
          if (built > 0 && (built >= maxChunks || timeNow() - start > budgetMs)) break;
          const builtChunk = this.buildChunk(item.cx, item.cz);
          this.chunks.set(item.key, builtChunk);
          this.onLoad(builtChunk);
          built++;
        }
        this._hasMissingChunks = missing.length > built;
        // Cooldown suave entre chunks para mantener 120 FPS sin ráfagas de GC/GPU
        this._nextChunkBuildAt = timeNow() + 65;
      } else {
        this._hasMissingChunks = false;
      }
    }

    // Descargar chunks viejos SOLO en frames donde NO se construyó un chunk nuevo
    if (built === 0 && this._disposeQueue.length) {
      const oldChunk = this._disposeQueue.shift();
      if (oldChunk) this.disposeChunk(oldChunk);
    }

    if (focusChanged) {
      this._lastFocusKey = focusKey;
      for (const [key, chunk] of this.chunks) {
        let keepChunk = false;
        for (const cell of focusCells) {
          if (Math.abs(chunk.cx - cell.cx) <= unloadR && Math.abs(chunk.cz - cell.cz) <= unloadR) {
            keepChunk = true;
            break;
          }
        }
        if (!keepChunk) {
          this.onUnload(chunk);
          this.chunks.delete(key);
          this._disposeQueue.push(chunk);
        }
      }
    }

    // Nunca ejecutar LOD en el mismo frame que buildChunk (evita doble pico de latencia)
    if (built === 0 && now - this._lodTick >= 340) {
      this._lodTick = now;
      updateTreeLOD(this.chunks, foci, this.treeLodDistance, CHUNK_SIZE);
      updateVegetationLOD(this.chunks, foci, this.vegetationCullDist, CHUNK_SIZE);
      this.caveManager.updateFoci(foci);
    }
  }

  buildChunk(cx, cz) {
    const centerX = cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const centerZ = cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    const zone = this.terrain.zoneAt(centerX, centerZ);
    const region = this.terrain.isRegionWorld ? this.terrain.regionAt(centerX, centerZ) : null;
    const rng = mulberry32((this.terrain.seedHash ^ Math.imul(cx, 374761393) ^ Math.imul(cz, 668265263)) >>> 0);
    const group = new THREE.Group();
    group.name = 'chunk_' + cx + '_' + cz;
    const colliders = [];
    const spawns = [];
    const features = [];

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, TERRAIN_SEG, TERRAIN_SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const surfaces = new Float32Array(pos.count * 4);
    const c = new THREE.Color();
    const inSettlementChunk = !!(this.terrain.isRegionWorld && getSettlementAt(centerX, centerZ, 38));
    for (let i = 0; i < pos.count; i++) {
      const wx = centerX + pos.getX(i);
      const wz = centerZ + pos.getZ(i);
      const y = this.terrain.heightAt(wx, wz);
      pos.setY(i, y);
      const vZone = this.terrain.isRegionWorld ? zone : this.terrain.zoneAt(wx, wz);
      const vRegion = this.terrain.isRegionWorld ? (this.terrain.regionAt(wx, wz) || region) : null;
      if (this.terrain.isRegionWorld) {
        c.set(this.terrain.regionColorAt(wx, wz));
        const shade = 0.72 + Math.min(0.35, Math.max(0, y / 60));
        c.multiplyScalar(shade);
      } else {
        vertexColor(vZone, y, c);
      }
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      const hx = this.terrain.heightAt(wx + 2.5, wz);
      const hz = this.terrain.heightAt(wx, wz + 2.5);
      const slope = (Math.abs(hx - y) + Math.abs(hz - y)) / 2.5;
      const inSett = inSettlementChunk && !!getSettlementAt(wx, wz, 8);
      const sw = computeSurfaceWeights(this.terrain, wx, wz, y, slope, vZone, vRegion, inSett);
      surfaces[i * 4] = sw[0];
      surfaces[i * 4 + 1] = sw[1];
      surfaces[i * 4 + 2] = sw[2];
      surfaces[i * 4 + 3] = sw[3];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSurface', new THREE.BufferAttribute(surfaces, 4));
    geo.computeVertexNormals();
    const terrainMesh = new THREE.Mesh(geo, this.matTerrain);
    terrainMesh.position.set(centerX, 0, centerZ);
    terrainMesh.receiveShadow = true;
    terrainMesh.matrixAutoUpdate = false;
    terrainMesh.updateMatrix();
    terrainMesh.userData.ground = true;
    group.add(terrainMesh);

    const pilotZone = this.terrain.pilotZone;
    if (pilotZone && pilotZone.contains(centerX, centerZ, 28)) {
      this.scene.add(group);
      return {
        cx,
        cz,
        key: cx + ',' + cz,
        group,
        colliders,
        spawns,
        features,
        mapFeatures: features,
        entities: [],
        neonAnchors: [],
        streetLampAnchors: []
      };
    }

    const principadoZone = this.terrain.principadoZone;
    if (principadoZone && principadoZone.contains(centerX, centerZ, 24)) {
      if (region) {
        const pal = REGION_PALETTES[region.biome] || REGION_PALETTES.countryside;
        this.buildRegionLandmark(group, colliders, region, centerX, centerZ, pal, spawns, rng);
      }
      this.scene.add(group);
      return {
        cx,
        cz,
        key: cx + ',' + cz,
        group,
        colliders,
        spawns,
        features,
        mapFeatures: features,
        entities: [],
        neonAnchors: [],
        streetLampAnchors: []
      };
    }

    this._ladderRails = [];
    this._ladderRungs = [];
    this._lightingBuildings = [];
    this._streetLamps = [];
    this._treeItems = [];
    this._treeBiome = region ? region.biome : zone;
    if (this.terrain.isRegionWorld) {
      if (region) this.buildRegion(group, colliders, spawns, features, region, centerX, centerZ, rng);
    } else if (zone === 'city') this.buildCity(group, colliders, spawns, centerX, centerZ, rng, features);
    else if (zone === 'village') this.buildVillage(group, colliders, spawns, centerX, centerZ, rng, features);
    else if (zone === 'mountain') this.buildMountain(group, colliders, spawns, centerX, centerZ, rng);
    else if (zone === 'coast') this.buildCoast(group, colliders, spawns, centerX, centerZ, rng);
    else this.buildRural(group, colliders, spawns, centerX, centerZ, rng);

    // Capa urbana: asfalto, banquetas, lineas, cruces y mobiliario de esquina
    if (this.terrain.isRegionWorld) {
      if (region) {
        this.buildUrbanLayer(group, colliders, centerX, centerZ, region);
        this.buildPlannedPlazas(group, colliders, centerX, centerZ, rng);
      }
    } else if (zone === 'city') {
      this.buildCityUrbanLayer(group, colliders, centerX, centerZ);
    }
    this.tagFoliage(group, region ? region.biome : zone);
    this.buildSeasonalLayer(group, colliders, centerX, centerZ, region, zone, rng);
    addTreesToChunk(this, group, this._treeItems, this.season);
    this._treeItems = null;
    this.applySeasonToChunk({ group });
    const neonAnchors = this.buildNightLights(group, region, zone);
    const streetLampAnchors = this.buildStreetLights(group);
    this._lightingBuildings = null;
    this._streetLamps = null;
    this.flushLadders(group);
    this._ladderRails = null;
    this._ladderRungs = null;

    // Entradas de cueva cercanas
    for (const cave of this.terrain.caves) {
      if (Math.hypot(centerX - cave.x, centerZ - cave.z) < CHUNK_SIZE * 0.8) {
        spawns.push({ type: 'cave', x: cave.x, z: cave.z, caveId: cave.id });
      }
    }

    // Motos acuaticas en la linea de costa (chunks de mar junto a la orilla)
    if (this.terrain.isRegionWorld) {
      for (const spot of JETSKI_SPOTS) {
        const scx = Math.floor(spot.x / CHUNK_SIZE) * CHUNK_SIZE + CHUNK_SIZE / 2;
        const scz = Math.floor(spot.z / CHUNK_SIZE) * CHUNK_SIZE + CHUNK_SIZE / 2;
        if (Math.abs(centerX - scx) < 0.1 && Math.abs(centerZ - scz) < 0.1) {
          spawns.push({ type: 'car', x: spot.x, z: spot.z, angle: spot.angle, preset: 'jetski' });
        }
      }
    }

    this.scene.add(group);
    return { cx, cz, key: cx + ',' + cz, group, colliders, spawns, features, mapFeatures: features, entities: [], neonAnchors, streetLampAnchors };
  }

  buildRegion(group, colliders, spawns, features, region, centerX, centerZ, rng) {
    const pal = REGION_PALETTES[region.biome] || REGION_PALETTES.countryside;
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    const urban = URBAN_BIOMES.includes(region.biome);
    const localSettlement = getSettlementAt(centerX, centerZ, 28);
    const settlement = !!localSettlement || ['sacred', 'urban_coast', 'cold_plateau', 'highland'].includes(region.biome);
    const rural = ['countryside', 'river_valley'].includes(region.biome);
    const desert = region.biome === 'desert';
    const wasteland = region.biome === 'wasteland';
    const tropical = region.biome === 'tropical_coast';
    const nearRoad = (x, z, extra = 0.08) => this.terrain.roadMask && this.terrain.roadMask(x, z) > extra;
    const nearLandmark = (x, z) => (
      this.landmarks.some(l => Math.hypot(x - l.x, z - l.z) < l.r)
      || (x >= 724 && x <= 1068 && z >= 68 && z <= 135)
    );

    const plannedLots = getLotsInBounds(minX, maxX, minZ, maxZ);
    const plannedPlazas = getPlazasInBounds(minX, maxX, minZ, maxZ);
    const nearPlanned = (x, z, pad = 2.2) => {
      for (const lot of plannedLots) {
        const hw = Math.max(lot.w, lot.d) * 0.5 + pad;
        if (Math.abs(x - lot.x) < hw && Math.abs(z - lot.z) < hw) return true;
      }
      for (const pl of plannedPlazas) {
        if (Math.hypot(x - pl.x, z - pl.z) < (pl.radius || 9) + pad) return true;
      }
      return false;
    };

    const buildings = [];
    const packBuildings = [];
    const plinths = [];
    const roofs = [];
    const trunks = [];
    const leaves = [];
    const rocks = [];
    const crops = [];
    const lamps = [];

    const addPlannedLot = (lot) => {
      const lotRng = mulberry32(lot.seed || 1);
      const baseY = this.terrain.heightAt(lot.x, lot.z);
      const ry = lot.ry || 0;
      const cR = Math.abs(Math.cos(ry));
      const sR = Math.abs(Math.sin(ry));
      const metaFields = {
        lotId: lot.id,
        name: lot.name,
        address: lot.address,
        settlementId: lot.settlementId,
        settlementName: lot.settlementName,
        district: lot.district,
        category: lot.category,
        price: lot.price,
        ry
      };

      if (this.useBuildingPack && lot.usePack) {
        const template = pickBuildingTemplate(lot.biome || region.biome, lotRng, { category: lot.category });
        if (template) {
          const baseFp = getTemplateFootprint(template, 1, ry);
          const fitScale = Math.min(
            lot.w / Math.max(1, baseFp.w),
            lot.d / Math.max(1, baseFp.d),
            lot.settlementScale === 'city' ? 1.35 : 1.12
          );
          const scale = Math.max(0.72, fitScale * (0.9 + lotRng() * 0.1));
          const fp = getTemplateFootprint(template, scale, ry);
          const h = template.height * scale;
          packBuildings.push({ x: lot.x, y: baseY, z: lot.z, ry, scale, template });
          if (this._lightingBuildings) {
            this._lightingBuildings.push({ x: lot.x, z: lot.z, w: fp.w, d: fp.d, h, baseY, ry, metro: lot.metro });
          }
          plinths.push({ x: lot.x, y: baseY + 0.2, z: lot.z, ry, sx: fp.w * 1.06, sy: 0.4, sz: fp.d * 1.06 });
          const col = boxCollider(lot.x, baseY + h / 2, lot.z, fp.w / 2, h / 2, fp.d / 2);
          colliders.push(col);
          this.addBuildingLadder(col, lot.x, baseY, lot.z, fp.w, fp.d, h);
          if (features) {
            const packKind = lot.category === 'house' && lot.settlementScale === 'villa' ? 'cabin' : 'building';
            features.push({
              kind: packKind,
              x: lot.x, z: lot.z, baseY, w: fp.w, d: fp.d, h, color: lot.color || '#8a8f96', templateId: template.id,
              floors: getFacadeFloorCount(null, h, packKind),
              ...metaFields
            });
          }
          return;
        }
      }

      const w = lot.w;
      const d = lot.d;
      const h = lot.h;
      const y = baseY + h / 2;
      const materialKey = pickBuildingVariant(lot.biome || region.biome, lotRng, h >= 10, h);
      const floors = getFacadeFloorCount(materialKey, h, lot.category || 'building');
      buildings.push({ x: lot.x, y, z: lot.z, ry, sx: w, sy: h, sz: d, color: lot.color, materialKey });
      if (this._lightingBuildings) {
        this._lightingBuildings.push({ x: lot.x, z: lot.z, w, d, h, baseY, ry, metro: lot.metro });
      }
      plinths.push({ x: lot.x, y: baseY + 0.2, z: lot.z, ry, sx: w * 1.06, sy: 0.4, sz: d * 1.06 });
      const colW = w * cR + d * sR;
      const colD = w * sR + d * cR;
      const col = boxCollider(lot.x, y, lot.z, colW / 2, h / 2, colD / 2);
      colliders.push(col);
      this.addBuildingLadder(col, lot.x, baseY, lot.z, colW, colD, h);
      if (features) {
        features.push({
          kind: lot.category === 'house' && lot.settlementScale === 'villa' ? 'cabin' : 'building',
          x: lot.x, z: lot.z, baseY, w: colW, d: colD, h, color: lot.color,
          materialKey, floors,
          ...metaFields
        });
      }
      if (lot.roof) {
        roofs.push({ x: lot.x, y: y + h / 2 + 0.85, z: lot.z, sx: w * 0.92, sy: 2.1, sz: d * 0.92, ry: ry + Math.PI / 4, color: pal.roof });
      }
    };

    const addTree = (x, z, kind) => {
      this.addTreeItem(x, z, kind, 0.9 + rng() * 0.35);
    };

    // Edificios estructurados por manzanas/villas/ciudad (cero dispersión aleatoria en campo abierto)
    for (const lot of plannedLots) {
      addPlannedLot(lot);
    }

    let treeCount = 0;
    if (region.biome === 'wasteland') treeCount = 2 + Math.floor(rng() * 5);
    else if (region.biome === 'desert') treeCount = 2 + Math.floor(rng() * 5);
    else if (tropical) treeCount = 5 + Math.floor(rng() * 7);
    else if (region.biome === 'urban_coast') treeCount = 2 + Math.floor(rng() * 4);
    else treeCount = localSettlement ? (3 + Math.floor(rng() * 4)) : (7 + Math.floor(rng() * 10));
    for (let i = 0; i < treeCount; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 3);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 3);
      if (nearLandmark(x, z) || nearPlanned(x, z, 3.0)) continue;
      if (urban) continue; // los arboles urbanos van en banquetas (capa urbana)
      const kind = wasteland ? 'dead' : desert ? 'cactus' : tropical ? 'palm' : region.biome === 'cold_plateau' || region.biome === 'highland' ? 'pine' : 'tree';
      if (nearRoad(x, z, 0.05) && this.urbanNet) {
        // Objeto huerfano cerca del asfalto: reubicar a la banqueta mas cercana
        const fixed = sanitizeUrbanPlacement(this.urbanNet, x, z);
        if (fixed && !nearPlanned(fixed.x, fixed.z, 2.2)) addTree(fixed.x, fixed.z, kind);
        continue;
      }
      if (nearRoad(x, z, 0.05)) continue;
      addTree(x, z, kind);
    }

    const rockCount = localSettlement ? 1 : (desert ? 10 : wasteland ? 7 : (region.biome === 'highland' || region.biome === 'cold_plateau') ? 9 : 3);
    for (let i = 0; i < rockCount; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 2);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 2);
      if (nearRoad(x, z, 0.03) || nearPlanned(x, z, 2.6)) continue;
      if ((urban || localSettlement) && this.terrain.roadDistance && this.terrain.roadDistance(x, z) < 9) continue;
      const s = 0.5 + rng() * (desert ? 1.5 : 2.2);
      rocks.push({ x, y: this.terrain.heightAt(x, z) + s * 0.35, z, sx: s, sy: s * 0.7, sz: s, ry: rng() * Math.PI, color: pal.rock });
    }

    if (region.biome === 'river_valley' && !localSettlement) {
      for (let i = 0; i < 8; i++) {
        const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 6);
        const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 6);
        if (nearRoad(x, z, 0.05) || nearPlanned(x, z, 2.0)) continue;
        crops.push({ x, y: this.terrain.heightAt(x, z) + 0.25, z, sx: 1.4, sy: 0.5, sz: 1.4, color: '#8ac060' });
      }
    }

    // El mobiliario urbano (postes, semaforos, bancas, hidrantes) ya no se
    // coloca aleatoriamente: lo genera la capa urbana en esquinas y banquetas.
    if (packBuildings.length) addPackBuildingBatches(this, group, packBuildings, { cast: true });
    this.addBuildingBatches(group, buildings, { cast: true });
    addInstanced(group, this.geoBox, getConcreteMaterial(), plinths, { cast: false });
    addInstanced(group, this.geoRoof, this.matBuilding, roofs, { cast: true });
    addInstanced(group, this.geoTrunk, this.matRegionTrunk, trunks, { cast: false });
    addInstanced(group, this.geoLeaf, this.matRegionLeaf, leaves, { cast: false });
    addInstanced(group, this.geoRock, this.matRock, rocks, { cast: true });
    addInstanced(group, this.geoBox, this.matBuilding, crops, { cast: false });
    addInstanced(group, this.geoLamp, this.matLamp, lamps, { cast: false });

    this.buildRegionLandmark(group, colliders, region, centerX, centerZ, pal, spawns, rng);

    const urbanCoast = region.biome === 'urban_coast';
    if (plannedLots.length > 0 && rng() < (urbanCoast ? 0.72 : 0.45)) {
      const lot = plannedLots[Math.floor(rng() * plannedLots.length)];
      spawns.push({
        type: 'car',
        x: lot.frontX || lot.x,
        z: lot.frontZ || lot.z,
        angle: lot.ry || 0,
        preset: urbanCoast
          ? ['sedan', 'pickup', 'sports', 'moto', 'sedan', 'pickup'][Math.floor(rng() * 6)]
          : ['pickup', 'sedan', 'moto'][Math.floor(rng() * 3)]
      });
    } else if ((rural || region.biome === 'sacred') && rng() < 0.2) {
      spawns.push({ type: 'car', x: centerX + (rng() * 2 - 1) * 20, z: centerZ + (rng() * 2 - 1) * 20, angle: rng() * Math.PI * 2, preset: 'pickup' });
    }
    if (plannedLots.length > 0 && rng() < (urbanCoast ? 0.8 : 0.65)) {
      const lot = plannedLots[Math.floor(rng() * plannedLots.length)];
      spawns.push({ type: 'npc', x: lot.frontX || lot.x, z: lot.frontZ || lot.z, role: urbanCoast ? 'ambient_city' : 'ambient_village' });
    } else if ((settlement || rural) && rng() < 0.25) {
      spawns.push({ type: 'npc', x: centerX + (rng() * 2 - 1) * 18, z: centerZ + (rng() * 2 - 1) * 18, role: urbanCoast ? 'ambient_city' : 'ambient_village' });
    }
    if (!localSettlement && rng() < (wasteland || desert ? 0.22 : 0.08)) {
      spawns.push({ type: 'enemy', x: centerX + (rng() * 2 - 1) * 18, z: centerZ + (rng() * 2 - 1) * 18 });
    }

    // Avioneta: una por desierto (Valle del Sol y V. de la Muerte), junto a su hito
    if (region && (region.biome === 'desert' || region.biome === 'wasteland')) {
      const landmark = (this.terrain.landmarks || []).find(l => l.region === region.id);
      const ax = landmark ? landmark.x + 16 : region.center.x + 12;
      const az = landmark ? landmark.z + 14 : region.center.z + 12;
      const lcx = Math.floor(ax / CHUNK_SIZE) * CHUNK_SIZE + CHUNK_SIZE / 2;
      const lcz = Math.floor(az / CHUNK_SIZE) * CHUNK_SIZE + CHUNK_SIZE / 2;
      if (Math.abs(centerX - lcx) < 0.1 && Math.abs(centerZ - lcz) < 0.1) {
        spawns.push({ type: 'car', x: ax, z: az, angle: -Math.PI * 0.5, preset: 'avioneta' });
      }
    }
  }

  buildRegionLandmark(group, colliders, region, centerX, centerZ, pal, spawns, rng) {
    const cs = CHUNK_SIZE;
    const chunkKey = Math.floor(centerX / cs) + ',' + Math.floor(centerZ / cs);
    for (const lm of this.terrain.landmarks || []) {
      if (lm.main) continue;
      const lcx = Math.floor(lm.x / cs) * cs + cs / 2;
      const lcz = Math.floor(lm.z / cs) * cs + cs / 2;
      if (Math.abs(centerX - lcx) > 0.1 || Math.abs(centerZ - lcz) > 0.1) continue;
      const built = buildRegionWonder({
        group, colliders, spawns, terrain: this.terrain, world: this,
        region, lm, pal, rng, chunkKey, boxCollider, addInstanced
      });
      if (built) continue;
      const y = this.terrain.heightAt(lm.x, lm.z);
      const g = new THREE.Group();
      if (lm.id === 'castle') {
        const wallMaterial = getCastleMaterial('wall')
          || new THREE.MeshLambertMaterial({ color: pal.build[0] });
        const towerMaterial = getCastleMaterial('tower')
          || new THREE.MeshLambertMaterial({ color: pal.build[2] });
        g.add(new THREE.Mesh(new THREE.BoxGeometry(16, 14, 16), wallMaterial));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 22, 8), towerMaterial);
          t.position.set(sx * 8, 4, sz * 8);
          g.add(t);
        }
      } else if (lm.id === 'lighthouse') {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 18, 10), new THREE.MeshLambertMaterial({ color: '#f0e8d8' }));
        tower.position.y = 9;
        g.add(tower);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 2, 10), new THREE.MeshStandardMaterial({ color: 0xffdd66, emissive: 0x886600 }));
        top.position.y = 19;
        g.add(top);
      } else if (lm.id === 'obelisk') {
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.6, 16, 4), new THREE.MeshLambertMaterial({ color: pal.build[0] }));
        ob.position.y = 8;
        g.add(ob);
      } else if (lm.id === 'windmill') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 12, 8), new THREE.MeshLambertMaterial({ color: pal.build[0] }));
        body.position.y = 6;
        g.add(body);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(4, 4, 8), new THREE.MeshLambertMaterial({ color: pal.roof }));
        roof.position.y = 14;
        g.add(roof);
      } else if (lm.id === 'port') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(18, 3, 12), new THREE.MeshLambertMaterial({ color: '#8a7a70' }));
        base.position.y = 1.5;
        g.add(base);
      } else if (lm.id === 'stone_circle' || lm.id === 'ruins') {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const stone = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4 + (i % 3), 1.2), new THREE.MeshLambertMaterial({ color: pal.rock }));
          stone.position.set(Math.cos(a) * 9, 2, Math.sin(a) * 9);
          g.add(stone);
        }
      } else {
        const marker = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 12, 6), new THREE.MeshLambertMaterial({ color: lm.color || pal.build[0] }));
        marker.position.y = 6;
        g.add(marker);
      }
      g.traverse(child => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });
      g.position.set(lm.x, y, lm.z);
      group.add(g);
    }
  }

  buildCity(group, colliders, spawns, centerX, centerZ, rng, features) {
    // Calles en la cuadricula global (jerarquia vial por clase)
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    // Red vial jerarquica: asfalto, banquetas, bordillos y pintura fusionados por chunk.
    if (this.roadBuilder && this.cityNet && this.cityNet.segs) {
      this.roadBuilder.buildChunk({
        group,
        bounds: { minX, maxX, minZ, maxZ },
        network: this.cityNet,
        crosswalks: true
      });
    }

    const roadXs = [];
    const roadZs = [];
    for (let k = Math.ceil(minX / ROAD_SPACING); k <= Math.floor(maxX / ROAD_SPACING); k++) roadXs.push(k * ROAD_SPACING);
    for (let k = Math.ceil(minZ / ROAD_SPACING); k <= Math.floor(maxZ / ROAD_SPACING); k++) roadZs.push(k * ROAD_SPACING);
    // Los semaforos ya no se colocan en posiciones arbitrarias: la capa urbana
    // los genera en las esquinas de las intersecciones mirando al flujo.

    const buildings = [];
    const plinths = [];
    const gridClass = (index) => (index === 0 ? 'arterial' : (Math.abs(index) % 3 === 0 ? 'collector' : 'local'));
    const bx0 = Math.floor(minX / ROAD_SPACING) - 1;
    const bx1 = Math.floor(maxX / ROAD_SPACING);
    const bz0 = Math.floor(minZ / ROAD_SPACING) - 1;
    const bz1 = Math.floor(maxZ / ROAD_SPACING);
    for (let gx = bx0; gx <= bx1; gx++) {
      for (let gz = bz0; gz <= bz1; gz++) {
        const xA = gx * ROAD_SPACING;
        const xB = (gx + 1) * ROAD_SPACING;
        const zA = gz * ROAD_SPACING;
        const zB = (gz + 1) * ROAD_SPACING;
        const cXA = roadClass(gridClass(gx)).width / 2 + roadClass(gridClass(gx)).sidewalk + 2.2;
        const cXB = roadClass(gridClass(gx + 1)).width / 2 + roadClass(gridClass(gx + 1)).sidewalk + 2.2;
        const cZA = roadClass(gridClass(gz)).width / 2 + roadClass(gridClass(gz)).sidewalk + 2.2;
        const cZB = roadClass(gridClass(gz + 1)).width / 2 + roadClass(gridClass(gz + 1)).sidewalk + 2.2;
        const ix0 = xA + cXA, ix1 = xB - cXB;
        const iz0 = zA + cZA, iz1 = zB - cZB;
        if (ix1 - ix0 < 10 || iz1 - iz0 < 10) continue;
        const mx = (ix0 + ix1) * 0.5;
        const mz = (iz0 + iz1) * 0.5;
        const slots = [
          { x: (ix0 + mx - 1.5) * 0.5, z: (iz0 + mz - 1.5) * 0.5, sw: mx - ix0 - 2, sd: mz - iz0 - 2, ry: Math.PI },
          { x: (mx + 1.5 + ix1) * 0.5, z: (iz0 + mz - 1.5) * 0.5, sw: ix1 - mx - 2, sd: mz - iz0 - 2, ry: Math.PI / 2 },
          { x: (ix0 + mx - 1.5) * 0.5, z: (mz + 1.5 + iz1) * 0.5, sw: mx - ix0 - 2, sd: iz1 - mz - 2, ry: -Math.PI / 2 },
          { x: (mx + 1.5 + ix1) * 0.5, z: (mz + 1.5 + iz1) * 0.5, sw: ix1 - mx - 2, sd: iz1 - mz - 2, ry: 0 }
        ];
        for (let sIdx = 0; sIdx < slots.length; sIdx++) {
          const sl = slots[sIdx];
          if (sl.x < minX || sl.x >= maxX || sl.z < minZ || sl.z >= maxZ) continue;
          const lotRng = mulberry32(hash2i(gx * 13 + sIdx, gz * 17 + sIdx, 99));
          if (lotRng() < 0.14) continue;
          let nearLandmark = false;
          for (const lm of this.landmarks) {
            if (Math.hypot(sl.x - lm.x, sl.z - lm.z) < lm.r + 6) { nearLandmark = true; break; }
          }
          if (nearLandmark) continue;
          const w = Math.max(5.5, Math.min(11, sl.sw - 1.2) * (0.78 + lotRng() * 0.2));
          const d = Math.max(5.5, Math.min(11, sl.sd - 1.2) * (0.78 + lotRng() * 0.2));
          const distCenter = Math.hypot(sl.x, sl.z);
          const h = distCenter < 95 ? (14 + lotRng() * 20) : (7 + lotRng() * 16);
          const baseY = this.terrain.heightAt(sl.x, sl.z);
          const y = baseY + h / 2;
          const palette = [0x8a8f96, 0x9a8a7a, 0x6f7d8c, 0xa08f80, 0x7f8f7a];
          const materialKey = pickUrbanVariant(lotRng, true, h);
          const floors = getFacadeFloorCount(materialKey, h, 'building');
          buildings.push({ x: sl.x, y, z: sl.z, sx: w, sy: h, sz: d, ry: sl.ry, color: palette[Math.floor(lotRng() * palette.length)], materialKey });
          if (this._lightingBuildings) this._lightingBuildings.push({ x: sl.x, z: sl.z, w, d, h, baseY, ry: sl.ry, metro: true });
          plinths.push({ x: sl.x, y: baseY + 0.2, z: sl.z, ry: sl.ry, sx: w * 1.06, sy: 0.4, sz: d * 1.06 });
          const col = boxCollider(sl.x, y, sl.z, w / 2, h / 2, d / 2);
          colliders.push(col);
          this.addBuildingLadder(col, sl.x, baseY, sl.z, w, d, h);
          if (features) features.push({ kind: 'building', x: sl.x, z: sl.z, baseY, ry: sl.ry, w, d, h, materialKey, floors, color: '#8a8f96' });
        }
      }
    }
    this.addBuildingBatches(group, buildings, { cast: true });
    addInstanced(group, this.geoBox, getConcreteMaterial(), plinths, { cast: false });

    if (rng() < 0.65) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 10);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 10);
      spawns.push({ type: 'car', x, z, angle: rng() * Math.PI * 2, preset: ['sedan', 'pickup', 'sports', 'moto', 'sedan', 'pickup'][Math.floor(rng() * 6)] });
    }
    if (rng() < 0.35) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      spawns.push({ type: 'npc', x, z, role: 'ambient_city' });
    }
    if (rng() < 0.22) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      spawns.push({ type: 'enemy', x, z });
    }
    if (rng() < 0.18) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      spawns.push({ type: 'explosive', x, z });
    }
  }

  // -------------------------------------------------------------------------
  // Capa urbana torre-roja: calles asfaltadas, banquetas, lineas pintadas,
  // cruces peatonales, mobiliario de esquina y muros perimetrales.
  // -------------------------------------------------------------------------

  segTouchesBounds(s, minX, maxX, minZ, maxZ, pad) {
    const x1 = Math.min(s.x1, s.x2) - pad;
    const x2 = Math.max(s.x1, s.x2) + pad;
    const z1 = Math.min(s.z1, s.z2) - pad;
    const z2 = Math.max(s.z1, s.z2) + pad;
    return x1 < maxX && x2 > minX && z1 < maxZ && z2 > minZ;
  }

  buildUrbanLayer(group, colliders, centerX, centerZ, region) {
    if (!this.urbanNet) return;
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    const urban = URBAN_BIOMES.includes(region.biome);
    const nearVillage = !!this.terrain.villageNear(centerX, centerZ);
    const nearSettlement = !!getSettlementAt(centerX, centerZ, 36);

    // Red vial regional drapeada: arteriales, colectoras, locales y autopista.
    if (this.roadBuilder && this.urbanNet) {
      this.roadBuilder.buildChunk({
        group,
        bounds: { minX, maxX, minZ, maxZ },
        network: this.urbanNet,
        crosswalks: urban || nearVillage || nearSettlement
      });
    }

    const furn = furnitureForBounds(this.urbanNet, minX, maxX, minZ, maxZ, {
      benches: urban || nearVillage || nearSettlement,
      trees: urban || nearVillage || nearSettlement
    });
    this.placeUrbanFurniture(group, furn);
  }

  buildPlannedPlazas(group, colliders, centerX, centerZ, rng) {
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    const plazas = getPlazasInBounds(minX, maxX, minZ, maxZ);
    for (const pl of plazas) {
      if (this.terrain.heightAt(pl.x, pl.z) < SEA_LEVEL + 0.5) continue;
      // Garantiza que ningún parque, plaza ni cancha invada jamás una calle o banqueta
      const minRoadPad = pl.kind === 'court' ? 11.5 : (pl.kind === 'park' ? 10.5 : 8.5);
      if (this.terrain.roadDistance && this.terrain.roadDistance(pl.x, pl.z) < minRoadPad) continue;
      if (pl.kind === 'cafe') this.buildCafe(group, colliders, pl.x, pl.z);
      else if (pl.kind === 'court') this.buildCourt(group, colliders, pl.x, pl.z, rng);
      else this.buildPark(group, pl.x, pl.z);
    }
  }

  buildRegionWalls(group, colliders, centerX, centerZ) {
    const regions = this.terrain.regions || [];
    const vida = regions.find(r => r.id === 'vida');
    if (!vida || !Array.isArray(vida.polygon)) return;
    let minPX = Infinity;
    let maxPX = -Infinity;
    let minPZ = Infinity;
    let maxPZ = -Infinity;
    for (const [px, pz] of vida.polygon) {
      if (px < minPX) minPX = px;
      if (px > maxPX) maxPX = px;
      if (pz < minPZ) minPZ = pz;
      if (pz > maxPZ) maxPZ = pz;
    }
    const pad = 14;
    const half = CHUNK_SIZE / 2;
    if (centerX + half < minPX - pad || centerX - half > maxPX + pad) return;
    if (centerZ + half < minPZ - pad || centerZ - half > maxPZ + pad) return;
    this.buildCityWalls(group, colliders, centerX, centerZ, vida);
  }

  buildRoadPieces(group, s, minX, maxX, minZ, maxZ, mat) {
    const dirX = s.dirX;
    const dirZ = s.dirZ;
    // recorte exacto del segmento al chunk (proyeccion sobre la direccion)
    let tMin = Infinity;
    let tMax = -Infinity;
    for (const [bx, bz] of [[minX, minZ], [minX, maxZ], [maxX, minZ], [maxX, maxZ]]) {
      const t = (bx - s.x1) * dirX + (bz - s.z1) * dirZ;
      if (t < tMin) tMin = t;
      if (t > tMax) tMax = t;
    }
    const dStart = Math.max(0, tMin);
    const dEnd = Math.min(s.len, tMax);
    if (dEnd <= dStart) return;
    const angle = Math.atan2(dirX, dirZ);
    for (let d = dStart; d < dEnd; d += 12) {
      const pieceLen = Math.min(12, dEnd - d);
      const mx = s.x1 + dirX * (d + pieceLen / 2);
      const mz = s.z1 + dirZ * (d + pieceLen / 2);
      const y = this.terrain.heightAt(mx, mz) + 0.025;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(s.width + 0.7, pieceLen + 0.4, 2, 6), mat);
      plane.rotation.x = -Math.PI / 2;
      plane.rotation.z = angle;
      plane.position.set(mx, y, mz);
      this.drapePlane(plane, 0.025);
      plane.receiveShadow = true;
      group.add(plane);
    }
  }

  buildSidewalkPieces(group, s, minX, maxX, minZ, maxZ, mat) {
    const dirX = s.dirX;
    const dirZ = s.dirZ;
    let tMin = Infinity;
    let tMax = -Infinity;
    for (const [bx, bz] of [[minX, minZ], [minX, maxZ], [maxX, minZ], [maxX, maxZ]]) {
      const t = (bx - s.x1) * dirX + (bz - s.z1) * dirZ;
      if (t < tMin) tMin = t;
      if (t > tMax) tMax = t;
    }
    const dStart = Math.max(0, tMin);
    const dEnd = Math.min(s.len, tMax);
    if (dEnd <= dStart) return;
    const angle = Math.atan2(dirX, dirZ);
    for (const side of [-1, 1]) {
      const off = side * (s.halfW + SIDEWALK_W / 2);
      for (let d = dStart; d < dEnd; d += 16) {
        const pieceLen = Math.min(16, dEnd - d);
        const cx = s.x1 + dirX * (d + pieceLen / 2) + s.nx * off;
        const cz = s.z1 + dirZ * (d + pieceLen / 2) + s.nz * off;
        const y = this.terrain.heightAt(cx, cz) + 0.02;
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(SIDEWALK_W + 0.15, pieceLen + 0.4, 2, 8), mat);
        plane.rotation.x = -Math.PI / 2;
        plane.rotation.z = angle;
        plane.position.set(cx, y, cz);
        this.drapePlane(plane, 0.02);
        plane.receiveShadow = true;
        group.add(plane);
      }
    }
  }

  buildCenterDashes(group, s, minX, maxX, minZ, maxZ, mat) {
    const items = [];
    for (let d = 3; d < s.len - 3; d += 6) {
      const x = s.x1 + s.dirX * d;
      const z = s.z1 + s.dirZ * d;
      if (x < minX || x >= maxX || z < minZ || z >= maxZ) continue;
      items.push({ x, y: this.terrain.heightAt(x, z) + 0.035, z, ry: Math.atan2(s.dirX, s.dirZ) });
    }
    this.addTiltedInstances(group, this.geoDash, mat, items);
  }

  buildCrosswalk(group, it, mat) {
    const stripes = [];
    for (const seg of [it.a, it.b]) {
      for (let i = 0; i < 4; i++) {
        const d = -4.6 + i * 0.8;
        const x = it.x + seg.dirX * d;
        const z = it.z + seg.dirZ * d;
        stripes.push({
          x,
          y: this.terrain.heightAt(x, z) + 0.04,
          z,
          ry: Math.atan2(seg.dirX, seg.dirZ),
          sx: seg.width * 0.9,
          sz: 0.6
        });
      }
    }
    this.addTiltedInstances(group, this.geoCross, mat, stripes);
  }

  placeUrbanFurniture(group, furn) {
    const lamps = [];
    for (const l of furn.lamps || []) {
      const y = this.terrain.heightAt(l.x, l.z);
      lamps.push({ x: l.x, y: y + 2.4, z: l.z, sx: 1, sy: 4.8, sz: 1 });
      if (this._streetLamps) {
        const tone = hash2i(l.x * 10, l.z * 10, 11) % 10 < 7 ? 0xffb15a : 0xcfe6ff;
        this._streetLamps.push({ x: l.x, y, z: l.z, color: tone });
      }
    }
    addInstanced(group, this.geoLamp, this.matLamp, lamps, { cast: false });

    const hydrants = [];
    for (const hd of furn.hydrants || []) {
      const y = this.terrain.heightAt(hd.x, hd.z);
      hydrants.push({ x: hd.x, y: y + 0.4, z: hd.z });
    }
    addInstanced(group, this.geoHydrant, this.matHydrant, hydrants, { cast: false });

    const benches = [];
    for (const b of furn.benches || []) {
      const y = this.terrain.heightAt(b.x, b.z);
      benches.push({ x: b.x, y: y + 0.35, z: b.z, ry: b.ry });
    }
    addInstanced(group, this.geoBench, this.matBench, benches, { cast: false });

    for (const t of furn.trees || []) {
      this.addTreeItem(t.x, t.z, 'tree', 0.95 + (Math.abs(t.x * 0.1) % 1) * 0.35);
    }

    // Semaforos: 2 por cruce, mirando al flujo vehicular entrante
    const signals = furn.signals || [];
    if (!signals.length) return;
    const n = signals.length;
    const poles = new THREE.InstancedMesh(this.geoPole, this.matLamp, n);
    const boxes = new THREE.InstancedMesh(this.geoSignalBox, this.matLamp, n);
    const reds = new THREE.InstancedMesh(this.geoSignal, this.matSignalRed, n);
    const yellows = new THREE.InstancedMesh(this.geoSignal, this.matSignalYellow, n);
    const greens = new THREE.InstancedMesh(this.geoSignal, this.matSignalGreen, n);
    const q = new THREE.Quaternion();
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const off = new THREE.Vector3();
    signals.forEach((sig, i) => {
      const y = this.terrain.heightAt(sig.x, sig.z);
      q.setFromAxisAngle(UP, sig.yaw);
      p.set(sig.x, y + 1.6, sig.z);
      m.compose(p, q, one);
      poles.setMatrixAt(i, m);
      off.set(0, 3.5, 0.05).applyQuaternion(q);
      p.set(sig.x + off.x, y + off.y, sig.z + off.z);
      m.compose(p, q, one);
      boxes.setMatrixAt(i, m);
      const lights = [reds, yellows, greens];
      for (let k = 0; k < 3; k++) {
        off.set(0, 3.85 - k * 0.34, 0.2).applyQuaternion(q);
        p.set(sig.x + off.x, y + off.y, sig.z + off.z);
        m.compose(p, q, one);
        lights[k].setMatrixAt(i, m);
      }
    });
    for (const mesh of [poles, boxes, reds, yellows, greens]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      group.add(mesh);
    }
  }

  // Hilera de edificios que enmarca la ciudad (region vida).
  // Nota: los muros perimetrales se retiraron (bloqueaban el paso entre biomas
  // y atrapaban vehiculos). Solo quedan los edificios de la hilera interior.
  buildCityWalls(group, colliders, centerX, centerZ, region) {
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    const ringBuildings = [];
    const ringPack = [];
    const poly = region.polygon;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0];
      const az = poly[j][1];
      const bx = poly[i][0];
      const bz = poly[i][1];
      const len = Math.hypot(bx - ax, bz - az) || 1;
      const dirX = (bx - ax) / len;
      const dirZ = (bz - az) / len;
      const nx = dirZ;
      const nz = -dirX;
      const steps = Math.floor(len / 8);
      for (let k = 0; k < steps; k += 3) {
        const d = k * 8 + 12;
        if (d > len - 10) break;
        const cx = ax + dirX * d + nx * 15;
        const cz = az + dirZ * d + nz * 15;
        if (cx < minX || cx >= maxX || cz < minZ || cz >= maxZ) continue;
        if (this.terrain.roadDistance && this.terrain.roadDistance(cx, cz) < 12) continue;
        const y = this.terrain.heightAt(cx, cz);
        const ry = Math.atan2(dirX, dirZ);

        if (this.useBuildingPack) {
          const ringRng = mulberry32((Math.imul(Math.round(cx), 374761393) ^ Math.imul(Math.round(cz), 668265263) ^ k) >>> 0);
          const category = k % 4 === 0 ? 'civic' : 'tower';
          const template = pickBuildingTemplate((region && region.biome) || 'urban_coast', ringRng, { category });
          if (template) {
            const scale = 0.9 + ringRng() * 0.25;
            const fp = getTemplateFootprint(template, scale, ry);
            const h = template.height * scale;
            ringPack.push({ x: cx, y, z: cz, ry, scale, template });
            if (this._lightingBuildings) this._lightingBuildings.push({ x: cx, z: cz, w: fp.w, d: fp.d, h, baseY: y, ry, metro: !!(region && region.biome === 'urban_coast') });
            const col = boxCollider(cx, y + h / 2, cz, fp.w / 2, h / 2, fp.d / 2);
            colliders.push(col);
            this.addBuildingLadder(col, cx, y, cz, fp.w, fp.d, h);
            continue;
          }
        }

        const w = 8;
        const dd = 8;
        const h = 9 + ((k * 7) % 13);
        ringBuildings.push({ x: cx, y: y + h / 2, z: cz, ry, sx: w, sy: h, sz: dd });
        if (this._lightingBuildings) this._lightingBuildings.push({ x: cx, z: cz, w, d: dd, h, baseY: y, ry, metro: !!(region && region.biome === 'urban_coast') });
        const col = boxCollider(cx, y + h / 2, cz, w / 2, h / 2, dd / 2);
        colliders.push(col);
        this.addBuildingLadder(col, cx, y, cz, w, dd, h);
      }
    }
    if (ringPack.length) addPackBuildingBatches(this, group, ringPack, { cast: true });
    this.addBuildingBatches(group, ringBuildings, { cast: true });
  }

  // Capa urbana para zonas de ciudad (semillas no regionales)
  buildCityUrbanLayer(group, colliders, centerX, centerZ) {
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    const furn = gridFurnitureForBounds(ROAD_SPACING, minX, maxX, minZ, maxZ);
    this.placeUrbanFurniture(group, furn);
  }

  // Vida urbana del año 3000: cafeteria, parque y cancha en suelo libre (nunca sobre calles)
  buildUrbanLife(group, colliders, centerX, centerZ, rng) {
    const minX = centerX - CHUNK_SIZE / 2 + 10;
    const maxX = centerX + CHUNK_SIZE / 2 - 10;
    const minZ = centerZ - CHUNK_SIZE / 2 + 10;
    const maxZ = centerZ + CHUNK_SIZE / 2 - 10;
    const placed = [];
    const roadClear = (x, z, r) => {
      const need = r + 6.5; // mitad de calle + banqueta + margen de seguridad
      if (this.terrain.roadDistance && this.terrain.roadDistance(x, z) < need) return false;
      if (this.terrain.roadMask) {
        if (this.terrain.roadMask(x, z) > 0.02) return false;
        const probes = [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7]];
        for (const [ox, oz] of probes) {
          if (this.terrain.roadMask(x + ox, z + oz) > 0.02) return false;
        }
      }
      return true;
    };
    const freeAt = (x, z, r) => {
      if (x - r < minX || x + r > maxX || z - r < minZ || z + r > maxZ) return false;
      if (!roadClear(x, z, r)) return false;
      for (const lm of this.landmarks || []) {
        if (Math.hypot(x - lm.x, z - lm.z) < (lm.r || 12) + r) return false;
      }
      for (const c of colliders || []) {
        if (!c || !c.min || !c.max) continue;
        if (x + r > c.min.x - 1.5 && x - r < c.max.x + 1.5 && z + r > c.min.z - 1.5 && z - r < c.max.z + 1.5) return false;
      }
      for (const p of placed) if (Math.hypot(x - p.x, z - p.z) < p.r + r) return false;
      return true;
    };
    const kinds = ['cafe', 'park', 'court'];
    const wants = rng() < 0.55 ? 1 : 2;
    for (let n = 0; n < wants; n++) {
      const kind = kinds[Math.floor(rng() * kinds.length)];
      const rNeed = kind === 'court' ? 9.5 : (kind === 'park' ? 8.5 : 7.0);
      let spot = null;
      for (let i = 0; i < 20 && !spot; i++) {
        const x = minX + rng() * (maxX - minX);
        const z = minZ + rng() * (maxZ - minZ);
        if (!freeAt(x, z, rNeed)) continue;
        if (this.terrain.heightAt(x, z) < SEA_LEVEL + 0.6) continue;
        spot = { x, z };
      }
      if (!spot) continue;
      placed.push({ x: spot.x, z: spot.z, r: rNeed });
      if (kind === 'cafe') this.buildCafe(group, colliders, spot.x, spot.z);
      else if (kind === 'park') this.buildPark(group, spot.x, spot.z);
      else this.buildCourt(group, colliders, spot.x, spot.z, rng);
    }
  }

  buildCafe(group, colliders, x, z) {
    const y = this.terrain.heightAt(x, z);
    addInstanced(group, this.geoBox, getConcreteMaterial(), [{ x, y: y + 0.06, z, sx: 9, sy: 0.12, sz: 7 }], { cast: false });
    addInstanced(group, this.geoBox, this.matCafeWall, [
      { x, y: y + 1.55, z: z - 3.2, sx: 9, sy: 3.1, sz: 0.3 },
      { x: x - 4.35, y: y + 1.55, z: z - 0.1, sx: 0.3, sy: 3.1, sz: 6.2 }
    ], { cast: true });
    addInstanced(group, this.geoBox, this.matCafeRoof, [{ x, y: y + 3.15, z, sx: 9.4, sy: 0.22, sz: 7.4 }], { cast: true });
    addInstanced(group, this.geoBox, this.matNeon, [{ x, y: y + 3.4, z: z + 3.55, sx: 4.4, sy: 0.5, sz: 0.12 }], { cast: false });
    addInstanced(group, this.geoBox, this.matCafeWall, [{ x: x + 2, y: y + 0.5, z: z - 2.1, sx: 4, sy: 0.95, sz: 0.8 }], { cast: true });
    const tables = [];
    for (const [tx, tz] of [[-1.8, 1.1], [1.6, 1.4], [-1.2, -0.9]]) {
      tables.push({ x: x + tx, y: y + 0.72, z: z + tz });
      addInstanced(group, this.geoStool, this.matBench, [
        { x: x + tx + 0.9, y: y + 0.26, z: z + tz },
        { x: x + tx - 0.9, y: y + 0.26, z: z + tz }
      ], { cast: false });
    }
    addInstanced(group, this.geoCafeTable, this.matBench, tables, { cast: false });
    colliders.push(boxCollider(x, y + 1.55, z - 3.2, 4.5, 1.6, 0.4));
    colliders.push(boxCollider(x - 4.35, y + 1.55, z - 0.1, 0.4, 1.6, 3.2));
    colliders.push(boxCollider(x + 2, y + 0.5, z - 2.1, 2.1, 0.6, 0.5));
  }

  buildPark(group, x, z) {
    const y = this.terrain.heightAt(x, z);
    const grass = new THREE.Mesh(this.geoParkGrass, this.matParkGrass);
    grass.position.set(x, y + 0.03, z);
    grass.receiveShadow = true;
    group.add(grass);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 13), getUrbanMaterial('banqueta'));
    path.rotation.x = -Math.PI / 2;
    path.position.set(x, y + 0.05, z);
    path.receiveShadow = true;
    group.add(path);
    const benches = [];
    const lamps = [];
    const trunks = [];
    const leaves = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bx = x + Math.cos(a) * 5.2;
      const bz = z + Math.sin(a) * 5.2;
      benches.push({ x: bx, y: y + 0.35, z: bz, ry: Math.atan2(-Math.sin(a), Math.cos(a)) });
      const la = a + Math.PI / 4;
      lamps.push({ x: x + Math.cos(la) * 6.2, y: y + 1.9, z: z + Math.sin(la) * 6.2, sx: 1, sy: 3.8, sz: 1 });
      const ta = a + Math.PI / 8;
      const tx = x + Math.cos(ta) * 3.4;
      const tz = z + Math.sin(ta) * 3.4;
      this.addTreeItem(tx, tz, 'tree', 0.95 + ((Math.abs(tx * 0.1) + Math.abs(tz * 0.1)) % 1) * 0.4);
    }
    addInstanced(group, this.geoBench, this.matBench, benches, { cast: false });
    addInstanced(group, this.geoLamp, this.matLamp, lamps, { cast: false });
    addInstanced(group, this.geoTrunk, this.matTrunk, trunks, { cast: false });
    addInstanced(group, this.geoLeaf, this.matLeaf, leaves, { cast: false });
  }

  buildCourt(group, colliders, x, z, rng) {
    const y = this.terrain.heightAt(x, z);
    // Losa principal de la cancha (16m largo en X × 10m ancho en Z)
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), this.matCourt);
    slab.rotation.x = -Math.PI / 2;
    slab.position.set(x, y + 0.04, z);
    slab.receiveShadow = true;
    group.add(slab);

    // Áreas pintadas de tiros libres (llaves en ambos extremos)
    const keys = [
      { x: x - 5.75, y: y + 0.055, z, sx: 3.7, sy: 0.015, sz: 3.8 },
      { x: x + 5.75, y: y + 0.055, z, sx: 3.7, sy: 0.015, sz: 3.8 }
    ];
    addInstanced(group, this.geoBox, this.matCourtKey, keys, { cast: false });

    // Líneas reglamentarias de borde, media cancha y llaves
    const lines = [
      { x, y: y + 0.072, z: z - 4.6, sx: 15.2, sy: 0.02, sz: 0.14 },
      { x, y: y + 0.072, z: z + 4.6, sx: 15.2, sy: 0.02, sz: 0.14 },
      { x: x - 7.55, y: y + 0.072, z, sx: 0.14, sy: 0.02, sz: 9.34 },
      { x: x + 7.55, y: y + 0.072, z, sx: 0.14, sy: 0.02, sz: 9.34 },
      { x, y: y + 0.072, z, sx: 0.14, sy: 0.02, sz: 9.2 },
      // Líneas de tiro libre y costados de llave
      { x: x - 3.9, y: y + 0.072, z, sx: 0.12, sy: 0.02, sz: 3.85 },
      { x: x + 3.9, y: y + 0.072, z, sx: 0.12, sy: 0.02, sz: 3.85 },
      { x: x - 5.75, y: y + 0.072, z: z - 1.9, sx: 3.7, sy: 0.02, sz: 0.12 },
      { x: x - 5.75, y: y + 0.072, z: z + 1.9, sx: 3.7, sy: 0.02, sz: 0.12 },
      { x: x + 5.75, y: y + 0.072, z: z - 1.9, sx: 3.7, sy: 0.02, sz: 0.12 },
      { x: x + 5.75, y: y + 0.072, z: z + 1.9, sx: 3.7, sy: 0.02, sz: 0.12 }
    ];
    addInstanced(group, this.geoBox, this.matCourtLine, lines, { cast: false });

    // Círculo central
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.055, 4, 24), this.matCourtLine);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.072, z);
    group.add(ring);

    // Canastas correctamente orientadas mirando hacia el centro de la cancha (eje X)
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 3.35, 8);
    const armGeo = new THREE.BoxGeometry(0.72, 0.12, 0.12);
    const boardGeo = new THREE.BoxGeometry(0.10, 1.05, 1.80);
    const squareGeo = new THREE.BoxGeometry(0.025, 0.44, 0.62);
    const netGeo = new THREE.CylinderGeometry(0.26, 0.15, 0.42, 10, 1, true);
    for (const sx of [-1, 1]) {
      const poleX = x + sx * 7.65;
      const boardX = x + sx * 6.95;
      const rimX = boardX - sx * 0.34;

      // Poste detrás de la línea de fondo
      const pole = new THREE.Mesh(poleGeo, this.matLamp);
      pole.position.set(poleX, y + 1.675, z);
      pole.castShadow = true;
      group.add(pole);

      // Brazo de soporte horizontal desde el poste hasta el respaldo del tablero
      const arm = new THREE.Mesh(armGeo, this.matLamp);
      arm.position.set((poleX + boardX) * 0.5, y + 3.24, z);
      group.add(arm);

      // Tablero orientado perpendicular al eje X (1.80m de ancho en Z, mirando a la cancha)
      const board = new THREE.Mesh(boardGeo, this.matCourtLine);
      board.position.set(boardX, y + 3.28, z);
      group.add(board);

      // Recuadro rojo de referencia en la cara frontal del tablero
      const square = new THREE.Mesh(squareGeo, this.matCourtSquare);
      square.position.set(boardX - sx * 0.06, y + 3.12, z);
      group.add(square);

      // Aro naranja acoplado al frente del tablero
      const rim = new THREE.Mesh(this.geoHoop, this.matHoop);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(rimX, y + 2.94, z);
      group.add(rim);

      // Red blanca colgando del aro
      const net = new THREE.Mesh(netGeo, this.matCourtNet);
      net.position.set(rimX, y + 2.72, z);
      group.add(net);

      colliders.push(boxCollider(poleX, y + 1.65, z, 0.35, 1.65, 0.35));
    }
  }

  buildVillage(group, colliders, spawns, centerX, centerZ, rng, features) {
    const minX = centerX - CHUNK_SIZE / 2;
    const maxX = centerX + CHUNK_SIZE / 2;
    const minZ = centerZ - CHUNK_SIZE / 2;
    const maxZ = centerZ + CHUNK_SIZE / 2;
    const cabins = [];
    const plinths = [];
    const roofs = [];
    const trunks = [];
    const leaves = [];
    const village = this.terrain.villageNear ? this.terrain.villageNear(centerX, centerZ) : null;
    if (village) {
      // Pequeña villa organizada en anillo alrededor de su plaza central
      const rings = [
        { r: 19, count: 6 },
        { r: 34, count: 10 }
      ];
      for (let ri = 0; ri < rings.length; ri++) {
        const ring = rings[ri];
        for (let k = 0; k < ring.count; k++) {
          const a = (k / ring.count) * Math.PI * 2 + ri * 0.3;
          const x = village.x + Math.cos(a) * ring.r;
          const z = village.z + Math.sin(a) * ring.r;
          if (x < minX || x >= maxX || z < minZ || z >= maxZ) continue;
          if (this.terrain.roadDistance && this.terrain.roadDistance(x, z) < 10) continue;
          const lotRng = mulberry32(hash2i(Math.round(x * 10), Math.round(z * 10), 47));
          if (lotRng() < 0.15) continue;
          const w = 5.4 + lotRng() * 2.4;
          const d = 5.4 + lotRng() * 2.4;
          const h = 3.2 + lotRng() * 1.6;
          const ry = Math.atan2(village.x - x, village.z - z);
          const baseY = this.terrain.heightAt(x, z);
          const y = baseY + h / 2;
          const materialKey = pickHouseVariant('countryside', lotRng, h < 4.5);
          const floors = getFacadeFloorCount(materialKey, h, 'cabin');
          cabins.push({ x, y, z, sx: w, sy: h, sz: d, ry, color: [0x7a5230, 0x8a6a4a, 0x6a4a30][Math.floor(lotRng() * 3)], materialKey });
          if (this._lightingBuildings) this._lightingBuildings.push({ x, z, w, d, h, baseY, ry, metro: false });
          plinths.push({ x, y: baseY + 0.2, z, ry, sx: w * 1.06, sy: 0.4, sz: d * 1.06 });
          roofs.push({ x, y: y + h / 2 + 1.1, z, sx: w * 0.85, sy: 2.2, sz: d * 0.85, ry: ry + Math.PI / 4 });
          const col = boxCollider(x, y, z, w / 2, h / 2, d / 2);
          colliders.push(col);
          this.addBuildingLadder(col, x, baseY, z, w, d, h);
          if (features) features.push({ kind: 'cabin', x, z, baseY, ry, w, d, h, materialKey, floors, color: '#7a5230' });
        }
      }
    }
    this.addBuildingBatches(group, cabins);
    addInstanced(group, this.geoBox, getConcreteMaterial(), plinths, { cast: false });
    addInstanced(group, this.geoRoof, this.matRoof, roofs, { cast: true });

    const treeCount = 8 + Math.floor(rng() * 8);
    for (let i = 0; i < treeCount; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 4);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 4);
      if (cabins.some(c => Math.hypot(x - c.x, z - c.z) < 7.5)) continue;
      this.addTreeItem(x, z, 'tree', 0.9 + rng() * 0.5);
    }
    addInstanced(group, this.geoTrunk, this.matTrunk, trunks, { cast: false });
    addInstanced(group, this.geoLeaf, this.matLeaf, leaves, { cast: false });

    if (rng() < 0.8) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      spawns.push({ type: 'npc', x, z, role: 'ambient_village' });
    }
    if (rng() < 0.12) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 8);
      spawns.push({ type: 'enemy', x, z });
    }
  }

  buildMountain(group, colliders, spawns, centerX, centerZ, rng) {
    const trunks = [], leaves = [], rocks = [];
    const treeCount = 4 + Math.floor(rng() * 7);
    for (let i = 0; i < treeCount; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 4);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 4);
      const y = this.terrain.heightAt(x, z);
      const th = 2 + rng() * 2;
      const fh = 2 + rng() * 2;
      this.addTreeItem(x, z, 'tree', 0.9 + rng() * 0.5);
    }
    const rockCount = 10 + Math.floor(rng() * 12);
    for (let i = 0; i < rockCount; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 3);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 3);
      const y = this.terrain.heightAt(x, z);
      const s = 0.7 + rng() * 2.2;
      rocks.push({ x, y: y + s * 0.35, z, sx: s, sy: s * 0.7, sz: s, ry: rng() * Math.PI, color: 0x6a6660 });
      if (s > 1.6) colliders.push(boxCollider(x, y + s * 0.35, z, s * 0.7, s * 0.5, s * 0.7));
    }
    addInstanced(group, this.geoTrunk, this.matTrunk, trunks, { cast: false });
    addInstanced(group, this.geoLeaf, this.matLeaf, leaves, { cast: false });
    addInstanced(group, this.geoRock, this.matRock, rocks, { cast: true });
  }

  buildCoast(group, colliders, spawns, centerX, centerZ, rng) {
    const rocks = [];
    for (let i = 0; i < 14; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 3);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 3);
      const y = this.terrain.heightAt(x, z);
      const s = 0.5 + rng() * 1.6;
      rocks.push({ x, y: y + s * 0.3, z, sx: s, sy: s * 0.6, sz: s, ry: rng() * Math.PI, color: 0x8a8478 });
    }
    addInstanced(group, this.geoRock, this.matRock, rocks, { cast: true });
  }

  buildRural(group, colliders, spawns, centerX, centerZ, rng) {
    const trunks = [], leaves = [];
    const count = 6 + Math.floor(rng() * 10);
    for (let i = 0; i < count; i++) {
      const x = centerX + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 4);
      const z = centerZ + (rng() * 2 - 1) * (CHUNK_SIZE / 2 - 4);
      const y = this.terrain.heightAt(x, z);
      const th = 2 + rng() * 2;
      const fh = 2.4 + rng() * 2;
      this.addTreeItem(x, z, 'tree', 0.9 + rng() * 0.5);
    }
    addInstanced(group, this.geoTrunk, this.matTrunk, trunks, { cast: false });
    addInstanced(group, this.geoLeaf, this.matLeaf, leaves, { cast: false });
  }

  disposeChunk(chunk) {
    this.scene.remove(chunk.group);
    chunk.group.traverse(child => {
      if (child.isInstancedMesh && child.dispose) child.dispose();
      if (child.geometry && !child.geometry.userData.shared) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) if (!m.userData.shared) m.dispose();
      }
    });
    if (chunk && chunk.key) {
      this.staticPlatforms = this.staticPlatforms.filter(p => p.chunkKey !== chunk.key);
    }
  }

  getCollidersNear(pos, radius) {
    const out = [];
    const reach = radius + 10;
    const cx0 = Math.floor((pos.x - reach) / CHUNK_SIZE);
    const cx1 = Math.floor((pos.x + reach) / CHUNK_SIZE);
    const cz0 = Math.floor((pos.z - reach) / CHUNK_SIZE);
    const cz1 = Math.floor((pos.z + reach) / CHUNK_SIZE);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const chunk = this.chunks.get(cx + ',' + cz);
        if (!chunk) continue;
        const cols = chunk.colliders;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          if (Math.abs(c.min.x - pos.x) < radius + 8 && Math.abs(c.min.z - pos.z) < radius + 8) out.push(c);
        }
      }
    }
    for (const c of this.caveManager.colliders) {
      if (Math.abs(c.min.x - pos.x) < radius + 8 && Math.abs(c.min.z - pos.z) < radius + 8) out.push(c);
    }
    for (const c of this.staticColliders) {
      if (Math.abs(c.min.x - pos.x) < radius + 8 && Math.abs(c.min.z - pos.z) < radius + 8) out.push(c);
    }
    return out;
  }

  // La altura del terreno ya es la superficie exacta de la malla (ver terrain.js),
  // asi que colision, carreteras y objetos comparten la misma referencia.
  sampleHeight(x, z) {
    return this.terrain.heightAt(x, z);
  }

  // Altura extra de las banquetas (aceras): el terreno ya coincide con la malla,
  // pero las aceras son cintas elevadas por el bordillo. Sin esto el personaje
  // se hunde ~0.15 m al caminar sobre ellas.
  pavementOffsetAt(x, z) {
    const net = this.urbanNet || this.cityNet;
    if (!net || !net.segs) return 0;
    let bestD = Infinity;
    let bestSeg = null;
    for (const s of net.segs) {
      if (s.minX != null) {
        const reach = (s.halfW || 6) + (s.sidewalk || 3) + 1;
        if (x < s.minX - reach || x > s.maxX + reach || z < s.minZ - reach || z > s.maxZ + reach) continue;
      }
      const vx = s.x2 - s.x1;
      const vz = s.z2 - s.z1;
      const len2 = vx * vx + vz * vz;
      if (len2 < 1e-9) continue;
      let t = ((x - s.x1) * vx + (z - s.z1) * vz) / len2;
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      const dx = x - (s.x1 + vx * t);
      const dz = z - (s.z1 + vz * t);
      const d = Math.hypot(dx, dz);
      if (d < bestD) { bestD = d; bestSeg = s; }
    }
    if (!bestSeg) return 0;
    const sidewalk = bestSeg.sidewalk != null ? bestSeg.sidewalk : 0;
    if (sidewalk <= 0) return 0;
    if (bestD <= bestSeg.halfW) return 0;
    if (bestD > bestSeg.halfW + sidewalk) return 0;
    if (this.terrain.isBridge && this.terrain.isBridge(
      (bestSeg.x1 + bestSeg.x2) * 0.5,
      (bestSeg.z1 + bestSeg.z2) * 0.5
    )) return 0;
    const curb = bestSeg.curb != null ? bestSeg.curb : 0;
    return curb + 0.05;
  }

  getGround(x, z, currentY) {
    const cave = this.caveManager.groundAt(x, z, currentY);
    if (cave !== null) return cave;
    const feetY = Number.isFinite(currentY) ? currentY : 0;
    let ground = this.sampleHeight(x, z) + this.pavementOffsetAt(x, z);
    for (const p of this.staticPlatforms) {
      if (p.y <= ground) continue;
      if (p.maxRise && Number.isFinite(currentY) && p.y > feetY + p.maxRise) continue;
      if (p.rect) {
        if (Math.abs(x - p.x) <= p.hw && Math.abs(z - p.z) <= p.hd) ground = p.y;
      } else {
        const dx = x - p.x;
        const dz = z - p.z;
        if (dx * dx + dz * dz <= p.r * p.r) ground = p.y;
      }
    }
    for (const c of this.getCollidersNear({ x, z }, 2)) {
      if (c.max.y <= ground) continue;
      if (c.max.y > feetY + 0.75) continue;
      if (x <= c.min.x + 0.06 || x >= c.max.x - 0.06) continue;
      if (z <= c.min.z + 0.06 || z >= c.max.z - 0.06) continue;
      ground = c.max.y;
    }
    return ground;
  }

  getLoadedChunks() { return this.chunks; }

  getMapFeatures() {
    const out = [];
    const seen = new Set();
    for (const chunk of this.chunks.values()) {
      for (const f of chunk.mapFeatures || []) {
        const key = f.kind + ':' + f.x.toFixed(1) + ':' + f.z.toFixed(1) + ':' + f.w.toFixed(1) + ':' + f.d.toFixed(1);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(f);
      }
    }
    return out;
  }
}
