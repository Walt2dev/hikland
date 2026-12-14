// mountainRanges.js - Nuevas cadenas montañosas y cerros sólidos escalables para Hikland.
// Evoluciona el estilo visual y la integración de altura/colisión de terracedRidge.js
// (makeMeshHeightSampler + terrain.heightAt + terrain.regionColorAt + staticColliders/staticPlatforms).

import * as THREE from 'three';
import { makeMeshHeightSampler, mulberry32 } from './terrain.js?v=20261224mountains';

const TAU = Math.PI * 2;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
}
function lerp(a, b, t) { return a + (b - a) * t; }
function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function boxCollider(x, y, z, halfX, halfY, halfZ) {
  return {
    min: new THREE.Vector3(x - halfX, y - halfY, z - halfZ),
    max: new THREE.Vector3(x + halfX, y + halfY, z + halfZ)
  };
}

function freezeStatic(obj) {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
  return obj;
}

function makeWaterfallTex(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8ad6ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const rng = mulberry32(seed >>> 0);
  for (let i = 0; i < 65; i++) {
    const x = rng() * canvas.width;
    const w = 0.8 + rng() * 2.8;
    const y = rng() * canvas.height;
    const h = 16 + rng() * 90;
    const a = 0.1 + rng() * 0.4;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(36,135,196,${a * 0.78})`;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

// Definición modular de las 4 zonas montañosas diferenciadas (todas validadas con 0 solapamiento
// respecto a ciudades, villas, carreteras, cuevas existentes y la montaña de la cascada).
export const MOUNTAIN_RANGE_DEFS = [
  {
    id: 'sierra_rocio',
    name: 'Sierra del Rocío',
    region: 'country',
    geologyZone: 'cascada',
    center: { x: 585, z: -265 },
    zoneRadius: 84,
    outerR: 76,
    summitR: 22,
    summitRise: 34,
    trailStartAngle: 2.35, // cara suroeste hacia Country
    trailTurns: 1.28,
    trailHalfW: 5.2,
    trailDir: 1,
    hasWaterfall: true,
    waterfallAngle: -0.65,
    hasCrater: false,
    bridgeT: 0.46,
    miradorT: 0.72,
    cave: {
      id: 'gruta_rocio',
      name: 'Gruta del Rocío',
      hint: 'Detrás de la caída de agua en la terraza media de la Sierra del Rocío.',
      angle: -0.65,
      radius: 44,
      chamberR: 9.2,
      entranceLen: 11.5,
      floorRise: 16.5,
      ceilingH: 4.8,
      glowColor: 0x62e8ff,
      beamColor: 0x9ef4ff,
      behindWaterfall: true
    },
    palette: {
      cliffHex: '#776e5f',
      cliffDarkHex: '#5f584d',
      terraceHex: '#768f5c',
      summitHex: '#849b6c',
      trailHex: '#8f8069',
      rockMat: 0x7a7163,
      rockDarkMat: 0x5f584d,
      accentMat: 0x698856
    }
  },
  {
    id: 'cerros_roca_roja',
    name: 'Cerros de Roca Roja',
    region: 'ensenarua',
    geologyZone: 'arido',
    center: { x: 755, z: 640 },
    zoneRadius: 86,
    outerR: 78,
    summitR: 28,
    summitRise: 36,
    trailStartAngle: -2.25, // cara noroeste hacia Ensenarua y la Cascada
    trailTurns: 1.3,
    trailHalfW: 5.4,
    trailDir: 1,
    hasWaterfall: false,
    hasCrater: true,
    craterInnerR: 17.5,
    craterDepth: 9.5,
    craterPassAngle: 0.85,
    bridgeT: 0.52,
    miradorT: 0.68,
    cave: {
      id: 'camara_obsidiana',
      name: 'Cámara de Obsidiana',
      hint: 'Grieta profunda entre columnas de basalto rojo en la ladera este de los Cerros de Roca Roja.',
      angle: 0.15,
      radius: 47,
      chamberR: 9.8,
      entranceLen: 12.0,
      floorRise: 15.0,
      ceilingH: 5.0,
      glowColor: 0xffa642,
      beamColor: 0xffd27d,
      behindWaterfall: false
    },
    palette: {
      cliffHex: '#9d5139',
      cliffDarkHex: '#783926',
      terraceHex: '#c67d4b',
      summitHex: '#b3663e',
      trailHex: '#d5a16e',
      rockMat: 0x9c533c,
      rockDarkMat: 0x6e3524,
      accentMat: 0xc27b4b
    }
  },
  {
    id: 'cumbres_escarcha',
    name: 'Cumbres de Escarcha',
    region: 'arua',
    geologyZone: 'nevado',
    center: { x: -985, z: -185 },
    zoneRadius: 86,
    outerR: 78,
    summitR: 23,
    summitRise: 38,
    trailStartAngle: 0.72, // cara sureste hacia Arua Centro y Templo de Escarcha
    trailTurns: 1.32,
    trailHalfW: 5.3,
    trailDir: -1,
    hasWaterfall: false,
    hasCrater: false,
    bridgeT: 0.44,
    miradorT: 0.74,
    cave: {
      id: 'gruta_amatista',
      name: 'Gruta de Amatista Glacial',
      hint: 'Fisura helada semioculta entre pinos nevados en la cara norte de las Cumbres de Escarcha.',
      angle: -1.65,
      radius: 46,
      chamberR: 9.6,
      entranceLen: 12.0,
      floorRise: 17.0,
      ceilingH: 5.0,
      glowColor: 0xc57aff,
      beamColor: 0xb9e8ff,
      behindWaterfall: false
    },
    palette: {
      cliffHex: '#7d8f9e',
      cliffDarkHex: '#596978',
      terraceHex: '#d2e2ee',
      summitHex: '#e6f1fa',
      trailHex: '#9aa8b4',
      rockMat: 0x778998,
      rockDarkMat: 0x556472,
      accentMat: 0xdbe9f4
    }
  },
  {
    id: 'cerro_pirita',
    name: 'Cerro de Pirita',
    region: 'muerte',
    geologyZone: 'arido',
    center: { x: 205, z: 580 },
    zoneRadius: 68,
    outerR: 61,
    summitR: 18,
    summitRise: 27,
    trailStartAngle: -2.05, // cara noroeste hacia V. de la Muerte y Cascada
    trailTurns: 1.18,
    trailHalfW: 4.8,
    trailDir: 1,
    hasWaterfall: false,
    hasCrater: false,
    bridgeT: 0.48,
    miradorT: 0.7,
    cave: {
      id: 'grieta_ambar',
      name: 'Grieta del Ámbar',
      hint: 'Arco de piedra roja escondido en el flanco sur del Cerro de Pirita.',
      angle: 1.32,
      radius: 37,
      chamberR: 8.2,
      entranceLen: 10.2,
      floorRise: 11.8,
      ceilingH: 4.4,
      glowColor: 0xffc84a,
      beamColor: 0xffe49e,
      behindWaterfall: false
    },
    palette: {
      cliffHex: '#955d42',
      cliffDarkHex: '#6c412e',
      terraceHex: '#b48a58',
      summitHex: '#a37548',
      trailHex: '#c9a678',
      rockMat: 0x915b41,
      rockDarkMat: 0x673e2b,
      accentMat: 0xb68d5c
    }
  }
];

function createRangeProfile(def, baseGroundY) {
  const cx = def.center.x;
  const cz = def.center.z;
  const totalSweep = def.trailTurns * TAU;

  function trailPolarAt(t) {
    const u = clamp(t, 0, 1);
    const r = lerp(def.outerR - 2, def.summitR + 2.5, u);
    const angle = def.trailStartAngle + def.trailDir * totalSweep * u;
    const rise = def.summitRise * u;
    return { r, angle, rise, u };
  }

  function trailWorldAt(t) {
    const p = trailPolarAt(t);
    return {
      x: cx + Math.cos(p.angle) * p.r,
      z: cz + Math.sin(p.angle) * p.r,
      y: baseGroundY + p.rise,
      r: p.r,
      angle: p.angle,
      t: p.u
    };
  }

  // Evalúa cercanía al sendero espiral analíticamente (O(1), sin bucles pesados)
  function evalTrail(r, angle) {
    if (r > def.outerR + 8 || r < def.summitR - 7) return null;
    const tEst = clamp((def.outerR - 2 - r) / ((def.outerR - 2) - (def.summitR + 2.5) || 1), 0, 1);
    // Comprueba las vueltas cercanas k en [-1, 0, 1] alrededor de tEst
    const rawRel = (angle - def.trailStartAngle) * def.trailDir;
    const baseWrap = ((rawRel % TAU) + TAU) % TAU;
    let bestDist = Infinity;
    let bestT = tEst;
    for (let turn = 0; turn <= Math.ceil(def.trailTurns); turn++) {
      const angSpan = baseWrap + turn * TAU;
      const t = angSpan / totalSweep;
      if (t < -0.02 || t > 1.02) continue;
      const tc = clamp(t, 0, 1);
      const tr = lerp(def.outerR - 2, def.summitR + 2.5, tc);
      const radialDist = Math.abs(r - tr);
      if (radialDist < bestDist) {
        bestDist = radialDist;
        bestT = tc;
      }
    }
    return { dist: bestDist, t: bestT, rise: def.summitRise * bestT };
  }

  // Evalúa perfil de terraza rocosa natural (similar a terracedRidgeProfile.js pero más orgánico)
  function rawMountainRise(r, angle) {
    if (r >= def.zoneRadius) return 0;
    const wobble =
      Math.sin(angle * 3 + cx * 0.01) * 3.2 +
      Math.cos(angle * 5 - cz * 0.01) * 1.9 +
      Math.sin(angle * 8 + 1.1) * 0.9;
    const effR = Math.max(0, r + wobble * smoothstep(def.summitR * 0.6, def.outerR, r));
    if (effR >= def.outerR + 5) return 0;

    // 3 escalones/terrazas rocosas inspiradas en terracedRidge
    const u = clamp((def.outerR - effR) / (def.outerR - def.summitR), 0, 1);
    const tier1 = smoothstep(0.0, 0.24, u) * 0.32;
    const tier2 = smoothstep(0.32, 0.56, u) * 0.34;
    const tier3 = smoothstep(0.66, 0.92, u) * 0.34;
    let rise = (tier1 + tier2 + tier3) * def.summitRise;

    // Pequeño relieve de cresta en la cima (o cráter interior oculto)
    if (r < def.summitR + 5) {
      if (def.hasCrater) {
        const rimBoost = Math.exp(-Math.pow((r - (def.craterInnerR + 6.5)) / 5.5, 2)) * 3.8;
        const craterFactor = 1 - smoothstep(def.craterInnerR - 3.5, def.craterInnerR + 3.2, r);
        // Paso secreto que corta el borde del cráter para entrar caminando
        const passAng = Math.abs(angleDelta(angle, def.craterPassAngle));
        const inPass = (1 - smoothstep(0.11, 0.24, passAng)) *
          smoothstep(def.craterInnerR - 4, def.craterInnerR + 1, r) *
          (1 - smoothstep(def.summitR + 1, def.summitR + 9, r));
        rise = rise + rimBoost * (1 - inPass) - def.craterDepth * craterFactor;
        if (inPass > 0.01) {
          const passTarget = def.summitRise - def.craterDepth * 0.85;
          rise = lerp(rise, passTarget, inPass * 0.92);
        }
      } else {
        const crown = (1 - smoothstep(0, def.summitR, r)) * 2.2;
        rise += crown;
      }
    }

    // Fusión suave con el borde del terreno
    const outerFade = 1 - smoothstep(def.outerR - 3, def.zoneRadius, r);
    return rise * outerFade;
  }

  // Evalúa excavación de la gruta/cámara oculta (piso plano + túnel de entrada abierto)
  const cave = def.cave;
  const caveCos = Math.cos(cave.angle);
  const caveSin = Math.sin(cave.angle);
  const caveCenterX = cx + caveCos * cave.radius;
  const caveCenterZ = cz + caveSin * cave.radius;
  const caveFloorY = baseGroundY + cave.floorRise;

  // Punto de mirador panorámico sobre el sendero
  const miradorPt = trailWorldAt(def.miradorT);
  const bridgePt = trailWorldAt(def.bridgeT);

  function evalCave(x, z) {
    const dx = x - caveCenterX;
    const dz = z - caveCenterZ;
    const dChamber = Math.hypot(dx, dz);
    // Coordenadas locales a lo largo del eje radial de entrada (hacia afuera = +along)
    const along = dx * caveCos + dz * caveSin;
    const side = Math.abs(-dx * caveSin + dz * caveCos);
    let influence = 0;
    if (dChamber < cave.chamberR + 4.5) {
      influence = Math.max(influence, 1 - smoothstep(cave.chamberR - 0.8, cave.chamberR + 3.8, dChamber));
    }
    // Túnel de entrada hacia el exterior del cerro (conectando con el sendero / terraza)
    if (along >= -2 && along <= cave.entranceLen + 5 && side < 5.6) {
      const lenMask = smoothstep(-2, 1.5, along) * (1 - smoothstep(cave.entranceLen - 0.5, cave.entranceLen + 4.8, along));
      const sideMask = 1 - smoothstep(2.6, 5.4, side);
      influence = Math.max(influence, lenMask * sideMask);
    }
    return { influence, dChamber, along, side };
  }

  function modifyHeight(x, z, baseH) {
    const dx = x - cx;
    const dz = z - cz;
    const r = Math.hypot(dx, dz);
    if (r >= def.zoneRadius) return baseH;

    const angle = Math.atan2(dz, dx);
    let rise = rawMountainRise(r, angle);

    // Sendero de ascenso continuo y transitable
    const tr = evalTrail(r, angle);
    let trailBlend = 0;
    if (tr && tr.dist < def.trailHalfW + 4.2) {
      trailBlend = 1 - smoothstep(def.trailHalfW * 0.72, def.trailHalfW + 3.8, tr.dist);
      // En el tramo del puente rústico excavamos una pequeña hendidura bajo las tablas
      const dBridge = Math.hypot(x - bridgePt.x, z - bridgePt.z);
      const notch = dBridge < 4.8 ? (1 - smoothstep(2.2, 4.8, dBridge)) * 2.8 : 0;
      const targetRise = tr.rise - notch;
      rise = lerp(rise, targetRise, trailBlend);
    }

    // Mirador panorámico plano (plataforma natural amplia junto al sendero)
    const dMir = Math.hypot(x - miradorPt.x, z - miradorPt.z);
    if (dMir < 11.5) {
      const mBlend = 1 - smoothstep(6.2, 11.5, dMir);
      const mirRise = def.summitRise * def.miradorT;
      rise = lerp(rise, mirRise, mBlend);
    }

    // Altura objetivo de la montaña sobre la base constante del pie (evita escalones bruscos)
    const footBlend = 1 - smoothstep(def.outerR - 6, def.zoneRadius, r);
    const mountainY = lerp(baseH, baseGroundY, footBlend * 0.65) + rise;

    // Excavar la cámara/gruta oculta y su boca de acceso
    const cv = evalCave(x, z);
    if (cv.influence > 0.001) {
      return lerp(mountainY, caveFloorY, cv.influence);
    }
    return mountainY;
  }

  function colorAt(x, z, baseColor) {
    const dx = x - cx;
    const dz = z - cz;
    const r = Math.hypot(dx, dz);
    if (r >= def.zoneRadius) return baseColor;

    const angle = Math.atan2(dz, dx);
    const cv = evalCave(x, z);
    if (cv.influence > 0.45) return def.palette.cliffDarkHex;

    const tr = evalTrail(r, angle);
    if (tr && tr.dist < def.trailHalfW * 0.92) return def.palette.trailHex;

    const dMir = Math.hypot(x - miradorPt.x, z - miradorPt.z);
    if (dMir < 7.2) return def.palette.trailHex;

    if (def.hasCrater && r < def.craterInnerR + 1.5) return def.palette.cliffDarkHex;
    if (r < def.summitR + 2) return def.palette.summitHex;

    // Bandas de terraza vs risco escarpado
    const u = clamp((def.outerR - r) / (def.outerR - def.summitR), 0, 1);
    const isSteep = (u > 0.04 && u < 0.22) || (u > 0.34 && u < 0.54) || (u > 0.68 && u < 0.9);
    if (isSteep) return ((Math.floor(r * 0.35) + Math.floor(angle * 3)) & 1) ? def.palette.cliffHex : def.palette.cliffDarkHex;
    if (r < def.outerR + 2) return def.palette.terraceHex;
    return baseColor;
  }

  return {
    def,
    baseGroundY,
    caveCenterX,
    caveCenterZ,
    caveFloorY,
    caveCos,
    caveSin,
    miradorPt,
    bridgePt,
    trailWorldAt,
    modifyHeight,
    colorAt
  };
}

export function createMountainRanges({ scene, terrain, world }) {
  if (!scene || !terrain || !world) throw new Error('createMountainRanges requires scene, terrain and world');

  const group = new THREE.Group();
  group.name = 'hikland_mountain_ranges';
  scene.add(group);

  const originalHeightAt = terrain.heightAt;
  const baseHeightAt = terrain.heightAt.bind(terrain);
  const originalColorAt = terrain.regionColorAt;
  const baseColorAt = terrain.regionColorAt ? terrain.regionColorAt.bind(terrain) : null;

  // Muestrea altura base promedio del pie de cada montaña antes de envolver heightAt
  const profiles = MOUNTAIN_RANGE_DEFS.map((def) => {
    let sum = 0;
    const samples = 8;
    for (let i = 0; i < samples; i++) {
      const a = (i / samples) * TAU;
      sum += baseHeightAt(def.center.x + Math.cos(a) * def.outerR, def.center.z + Math.sin(a) * def.outerR);
    }
    const avgBase = Math.max(2.0, sum / samples);
    return createRangeProfile(def, avgBase);
  });

  // Envoltorio único con makeMeshHeightSampler para colisión 100% exacta entre malla visual, jugador y vehículos
  const combinedSampler = makeMeshHeightSampler((x, z) => {
    let h = baseHeightAt(x, z);
    for (let i = 0; i < profiles.length; i++) {
      const p = profiles[i];
      const dx = x - p.def.center.x;
      const dz = z - p.def.center.z;
      if (dx * dx + dz * dz < p.def.zoneRadius * p.def.zoneRadius) {
        h = p.modifyHeight(x, z, h);
      }
    }
    return h;
  });

  terrain.heightAt = (x, z) => {
    for (let i = 0; i < profiles.length; i++) {
      const p = profiles[i];
      const dx = x - p.def.center.x;
      const dz = z - p.def.center.z;
      if (dx * dx + dz * dz < p.def.zoneRadius * p.def.zoneRadius) {
        return combinedSampler(x, z);
      }
    }
    return baseHeightAt(x, z);
  };

  if (baseColorAt) {
    terrain.regionColorAt = (x, z) => {
      const base = baseColorAt(x, z);
      for (let i = 0; i < profiles.length; i++) {
        const p = profiles[i];
        const dx = x - p.def.center.x;
        const dz = z - p.def.center.z;
        if (dx * dx + dz * dz < p.def.zoneRadius * p.def.zoneRadius) {
          return p.colorAt(x, z, base);
        }
      }
      return base;
    };
  }

  const colliders = [];
  const platforms = [];
  const animatedWater = [];
  const animatedCrystals = [];
  const animatedLights = [];
  const caveLocations = [];
  const miradorLocations = [];
  const landmarks = [];

  function pushCollider(col) {
    colliders.push(col);
    world.staticColliders.push(col);
  }

  function pushPlatform(x, z, r, y, maxRise = 2.6) {
    const plat = {
      x, z, r, y, maxRise,
      chunkKey: 'mountain_ranges'
    };
    platforms.push(plat);
    world.staticPlatforms.push(plat);
  }

  // Materiales compartidos para mantener draw calls bajos y FPS altos
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7a5634, flatShading: true });
  const woodDarkMat = new THREE.MeshLambertMaterial({ color: 0x563b22, flatShading: true });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const waterTex = makeWaterfallTex((terrain.seedHash || 1) ^ 0x4C51A);
  const waterfallMat = new THREE.MeshLambertMaterial({
    map: waterTex,
    color: 0xbce8ff,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const poolMat = new THREE.MeshLambertMaterial({
    color: 0x5ab7e6,
    transparent: true,
    opacity: 0.78
  });

  // Geometrías reutilizables
  const boulderGeo = new THREE.DodecahedronGeometry(1, 0);
  const crystalGeo = new THREE.OctahedronGeometry(0.65, 0);
  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.35, 6);
  const cairnBaseGeo = new THREE.DodecahedronGeometry(0.62, 0);
  const cairnTopGeo = new THREE.DodecahedronGeometry(0.36, 0);
  const beamGeo = new THREE.CylinderGeometry(0.45, 2.55, 1, 10, 1, true);

  for (let idx = 0; idx < profiles.length; idx++) {
    const p = profiles[idx];
    const def = p.def;
    const rng = mulberry32(((terrain.seedHash || 1337) ^ ((idx + 1) * 0x9E3779B1)) >>> 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: def.palette.rockMat, flatShading: true });
    const rockDarkMat = new THREE.MeshLambertMaterial({ color: def.palette.rockDarkMat, flatShading: true });

    // 1. Puente rústico sobre la hendidura del sendero (plataforma caminable sólida + barandales)
    {
      const bt = def.bridgeT;
      const bp = p.trailWorldAt(bt);
      const bpPrev = p.trailWorldAt(Math.max(0, bt - 0.025));
      const bpNext = p.trailWorldAt(Math.min(1, bt + 0.025));
      const dirX = bpNext.x - bpPrev.x;
      const dirZ = bpNext.z - bpPrev.z;
      const yaw = Math.atan2(dirX, dirZ);
      const deckY = bp.y + 0.16;

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(bp.x, deckY, bp.z);
      bridgeGroup.rotation.y = yaw;

      const deckLen = 8.4;
      const deckW = 4.6;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.24, deckLen), woodMat);
      deck.position.y = -0.12;
      deck.receiveShadow = true;
      bridgeGroup.add(freezeStatic(deck));

      // Travesaños de madera + postes laterales
      for (let s = -1; s <= 1; s += 2) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, deckLen), woodDarkMat);
        rail.position.set(s * (deckW * 0.46), 0.92, 0);
        bridgeGroup.add(freezeStatic(rail));
        for (let k = -3; k <= 3; k += 2) {
          const post = new THREE.Mesh(postGeo, woodDarkMat);
          post.position.set(s * (deckW * 0.46), 0.48, k * 1.25);
          bridgeGroup.add(freezeStatic(post));
        }
      }
      group.add(freezeStatic(bridgeGroup));

      // 3 discos de plataforma caminable a lo largo del puente (100% sólido para jugador y vehículos)
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      for (const off of [-2.8, 0, 2.8]) {
        pushPlatform(bp.x + fwdX * off, bp.z + fwdZ * off, 2.6, deckY, 2.6);
      }
    }

    // 2. Mirador panorámico natural con barandal rústico, banca de observación y antorcha guía
    {
      const mp = p.miradorPt;
      const my = terrain.heightAt(mp.x, mp.z);
      const outAngle = Math.atan2(mp.z - def.center.z, mp.x - def.center.x);
      const mirGroup = new THREE.Group();
      mirGroup.position.set(mp.x, my, mp.z);
      mirGroup.rotation.y = -outAngle + Math.PI / 2;

      const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.35, 10), rockDarkMat);
      deck.position.y = 0.08;
      deck.receiveShadow = true;
      mirGroup.add(freezeStatic(deck));

      // Barandal semicircular mirando al paisaje
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.28;
        const px = Math.sin(a) * 4.05;
        const pz = Math.cos(a) * 4.05;
        const post = new THREE.Mesh(postGeo, woodDarkMat);
        post.position.set(px, 0.72, pz);
        mirGroup.add(freezeStatic(post));
        if (i < 3) {
          const na = (i + 1) * 0.28;
          const mx = (px + Math.sin(na) * 4.05) * 0.5;
          const mz = (pz + Math.cos(na) * 4.05) * 0.5;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.12), woodMat);
          bar.position.set(mx, 1.2, mz);
          bar.rotation.y = -(a + na) * 0.5;
          mirGroup.add(freezeStatic(bar));
        }
      }
      // Banca panorámica
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 0.62), woodMat);
      bench.position.set(0, 0.42, -1.6);
      mirGroup.add(freezeStatic(bench));

      // Farol cálido del mirador
      const beaconPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.3, 6), woodDarkMat);
      beaconPost.position.set(-3.2, 1.2, 1.4);
      mirGroup.add(freezeStatic(beaconPost));
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat);
      bulb.position.set(-3.2, 2.45, 1.4);
      mirGroup.add(freezeStatic(bulb));

      group.add(freezeStatic(mirGroup));
      pushPlatform(mp.x, mp.z, 4.4, my + 0.26, 2.2);
      miradorLocations.push({
        id: def.id + '_mirador',
        mountainId: def.id,
        name: 'Mirador · ' + def.name,
        x: mp.x,
        y: my + 0.3,
        z: mp.z
      });
    }

    // 3. Hitos de piedra (cairns) y faroles discretos a lo largo del sendero de ascenso
    {
      const cairnSteps = 9;
      for (let i = 0; i <= cairnSteps; i++) {
        const t = 0.04 + (i / cairnSteps) * 0.92;
        if (Math.abs(t - def.bridgeT) < 0.06 || Math.abs(t - def.miradorT) < 0.05) continue;
        const pt = p.trailWorldAt(t);
        // Colocar el hito en el borde exterior del sendero para no estorbar el paso
        const sideR = pt.r + def.trailHalfW * 0.88;
        const cxPt = def.center.x + Math.cos(pt.angle) * sideR;
        const czPt = def.center.z + Math.sin(pt.angle) * sideR;
        const cyPt = terrain.heightAt(cxPt, czPt);
        const c1 = new THREE.Mesh(cairnBaseGeo, rockDarkMat);
        c1.position.set(cxPt, cyPt + 0.36, czPt);
        c1.scale.set(1.1, 0.85, 1.1);
        group.add(freezeStatic(c1));
        const c2 = new THREE.Mesh(cairnTopGeo, rockMat);
        c2.position.set(cxPt, cyPt + 0.95, czPt);
        group.add(freezeStatic(c2));
        if (i % 2 === 0) {
          const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternMat);
          glow.position.set(cxPt, cyPt + 1.38, czPt);
          group.add(freezeStatic(glow));
        }
      }
    }

    // 4. Gruta / cámara oculta interior con techo rocoso sólido, haces de luz y cristales bioluminiscentes
    {
      const cv = def.cave;
      const floorY = p.caveFloorY;
      const roofY = floorY + cv.ceilingH;
      const dirAngle = cv.angle;

      // Suelo plano caminable de la cámara y la entrada
      pushPlatform(p.caveCenterX, p.caveCenterZ, cv.chamberR * 0.92, floorY + 0.04, 2.4);
      const midEntX = p.caveCenterX + p.caveCos * (cv.chamberR * 0.72);
      const midEntZ = p.caveCenterZ + p.caveSin * (cv.chamberR * 0.72);
      pushPlatform(midEntX, midEntZ, 4.2, floorY + 0.04, 2.4);

      // Cúpula rocosa sólida que cubre la cámara (dejando una grieta cenital para rayos de luz)
      const roofGroup = new THREE.Group();
      roofGroup.position.set(p.caveCenterX, roofY, p.caveCenterZ);

      const domeRingCount = 10;
      for (let i = 0; i < domeRingCount; i++) {
        const a = (i / domeRingCount) * TAU;
        // Abrir un arco amplio en la dirección exacta de entrada
        if (Math.abs(angleDelta(a, dirAngle)) < 0.42) continue;
        const wx = Math.cos(a) * (cv.chamberR + 0.8);
        const wz = Math.sin(a) * (cv.chamberR + 0.8);
        const wallRock = new THREE.Mesh(boulderGeo, rockDarkMat);
        wallRock.position.set(wx, -cv.ceilingH * 0.42, wz);
        wallRock.scale.set(3.4, cv.ceilingH * 0.65, 3.4);
        wallRock.rotation.set(rng() * 0.5, rng() * TAU, rng() * 0.5);
        roofGroup.add(freezeStatic(wallRock));
        pushCollider(boxCollider(
          p.caveCenterX + wx,
          floorY + cv.ceilingH * 0.48,
          p.caveCenterZ + wz,
          2.2, cv.ceilingH * 0.55, 2.2
        ));
      }

      // Techo de losas rocosas dejando una fisura luminosa central
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        const rx = Math.cos(a) * (cv.chamberR * 0.58);
        const rz = Math.sin(a) * (cv.chamberR * 0.58);
        const cap = new THREE.Mesh(boulderGeo, rockMat);
        cap.position.set(rx, 0.8 + (i % 2) * 0.55, rz);
        cap.scale.set(cv.chamberR * 0.52, 1.9, cv.chamberR * 0.52);
        cap.rotation.set(0.15, a, 0.12);
        roofGroup.add(freezeStatic(cap));
      }
      // Techo sobre el túnel de entrada + piedras que semiocultan la boca
      const lintelX = p.caveCos * (cv.chamberR + 3.2);
      const lintelZ = p.caveSin * (cv.chamberR + 3.2);
      const lintel = new THREE.Mesh(boulderGeo, rockMat);
      lintel.position.set(lintelX, 0.25, lintelZ);
      lintel.scale.set(4.8, 1.8, 4.8);
      roofGroup.add(freezeStatic(lintel));
      pushCollider(boxCollider(p.caveCenterX + lintelX, roofY + 0.4, p.caveCenterZ + lintelZ, 3.6, 1.3, 3.6));

      // Pilares rocosos que disimulan los costados de la entrada
      for (const side of [-1, 1]) {
        const px = p.caveCos * (cv.chamberR + 4.4) - p.caveSin * (side * 3.8);
        const pz = p.caveSin * (cv.chamberR + 4.4) + p.caveCos * (side * 3.8);
        const pillar = new THREE.Mesh(boulderGeo, rockDarkMat);
        pillar.position.set(px, -cv.ceilingH * 0.48, pz);
        pillar.scale.set(2.3, cv.ceilingH * 0.62, 2.3);
        roofGroup.add(freezeStatic(pillar));
        pushCollider(boxCollider(p.caveCenterX + px, floorY + cv.ceilingH * 0.45, p.caveCenterZ + pz, 1.6, cv.ceilingH * 0.5, 1.6));
      }
      group.add(freezeStatic(roofGroup));

      // Haces de luz volumétricos filtrándose por la grieta del techo
      const beamMat = new THREE.MeshBasicMaterial({
        color: cv.beamColor,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      for (let b = 0; b < 2; b++) {
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(
          p.caveCenterX + (b === 0 ? -0.9 : 1.5),
          floorY + cv.ceilingH * 0.52,
          p.caveCenterZ + (b === 0 ? 0.6 : -1.2)
        );
        beam.scale.set(0.95 + b * 0.25, cv.ceilingH + 1.8, 0.95 + b * 0.25);
        beam.rotation.set(0.12 * (b === 0 ? 1 : -1), 0, 0.16);
        group.add(freezeStatic(beam));
      }

      // Cristales bioluminiscentes interiores y luz ambiental de la cámara
      const crystalMat = new THREE.MeshStandardMaterial({
        color: cv.glowColor,
        emissive: cv.glowColor,
        emissiveIntensity: 0.85,
        roughness: 0.22,
        metalness: 0.2,
        flatShading: true
      });
      for (let c = 0; c < 7; c++) {
        const a = (c / 7) * TAU + 0.4;
        if (Math.abs(angleDelta(a, dirAngle)) < 0.55) continue;
        const rad = cv.chamberR * (0.58 + (c % 2) * 0.2);
        const cxC = p.caveCenterX + Math.cos(a) * rad;
        const czC = p.caveCenterZ + Math.sin(a) * rad;
        const spire = new THREE.Mesh(crystalGeo, crystalMat);
        const hScale = 1.2 + (c % 3) * 0.55;
        spire.position.set(cxC, floorY + hScale * 0.52, czC);
        spire.scale.set(0.65, hScale, 0.65);
        spire.rotation.set((rng() - 0.5) * 0.35, rng() * TAU, (rng() - 0.5) * 0.35);
        group.add(spire);
        animatedCrystals.push({ mesh: spire, baseY: spire.position.y, phase: c * 1.1 + idx });
      }

      const caveLight = new THREE.PointLight(cv.glowColor, 2.2, 24, 1.7);
      caveLight.position.set(p.caveCenterX, floorY + 2.8, p.caveCenterZ);
      group.add(caveLight);
      animatedLights.push({ light: caveLight, base: 2.2, x: p.caveCenterX, z: p.caveCenterZ, phase: idx * 2.1 });

      // Si la gruta está detrás de una cascada (Sierra del Rocío), añadimos la cortina de agua + poza!
      if (cv.behindWaterfall) {
        const fallR = cv.radius + cv.chamberR + 5.6;
        const fallX = def.center.x + p.caveCos * fallR;
        const fallZ = def.center.z + p.caveSin * fallR;
        const fallH = cv.ceilingH + 5.8;
        const curtain = new THREE.Mesh(new THREE.PlaneGeometry(7.6, fallH), waterfallMat);
        curtain.position.set(fallX, floorY + fallH * 0.44, fallZ);
        curtain.rotation.y = Math.atan2(p.caveCos, p.caveSin);
        group.add(freezeStatic(curtain));
        animatedWater.push(curtain);

        const poolX = def.center.x + p.caveCos * (fallR + 2.4);
        const poolZ = def.center.z + p.caveSin * (fallR + 2.4);
        const poolY = terrain.heightAt(poolX, poolZ);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(5.6, 16), poolMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(poolX, poolY + 0.14, poolZ);
        group.add(freezeStatic(pool));
      }

      caveLocations.push({
        id: cv.id,
        mountainId: def.id,
        mountainName: def.name,
        name: cv.name,
        hint: cv.hint,
        x: p.caveCenterX,
        y: floorY,
        z: p.caveCenterZ,
        entranceX: p.caveCenterX + p.caveCos * (cv.chamberR + 6.0),
        entranceZ: p.caveCenterZ + p.caveSin * (cv.chamberR + 6.0)
      });
    }

    // 5. Si la montaña tiene Cráter / Valle Interior Oculto (Cerros de Roca Roja), añadir rocas volcánicas y luz cálida
    if (def.hasCrater) {
      const craterFloorY = terrain.heightAt(def.center.x, def.center.z);
      const lavaGlowMat = new THREE.MeshStandardMaterial({
        color: 0xff8b3d,
        emissive: 0xff5a1f,
        emissiveIntensity: 0.9,
        roughness: 0.35,
        flatShading: true
      });
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + 0.2;
        const rad = 5.5 + (k % 2) * 3.8;
        const vx = def.center.x + Math.cos(a) * rad;
        const vz = def.center.z + Math.sin(a) * rad;
        const vy = terrain.heightAt(vx, vz);
        const spire = new THREE.Mesh(crystalGeo, lavaGlowMat);
        spire.position.set(vx, vy + 0.75, vz);
        spire.scale.set(0.75, 1.35, 0.75);
        group.add(spire);
        animatedCrystals.push({ mesh: spire, baseY: spire.position.y, phase: k * 1.4 + 0.5 });
      }
      const craterLight = new THREE.PointLight(0xff9c48, 1.8, 28, 1.6);
      craterLight.position.set(def.center.x, craterFloorY + 3.2, def.center.z);
      group.add(craterLight);
      animatedLights.push({ light: craterLight, base: 1.8, x: def.center.x, z: def.center.z, phase: 4.2 });

      caveLocations.push({
        id: 'crater_obsidiana',
        mountainId: def.id,
        mountainName: def.name,
        name: 'Cráter Oculto de Obsidiana',
        hint: 'Valle hundido en el corazón de los Cerros de Roca Roja, accesible por un paso estrecho desde la cornisa superior.',
        x: def.center.x,
        y: craterFloorY,
        z: def.center.z,
        entranceX: def.center.x + Math.cos(def.craterPassAngle) * (def.craterInnerR + 7),
        entranceZ: def.center.z + Math.sin(def.craterPassAngle) * (def.craterInnerR + 7)
      });
    }

    // 6. Rocas escarpadas decorativas instanciadas (1 solo draw call por montaña) en laderas fuera del sendero
    {
      const count = 34;
      const inst = new THREE.InstancedMesh(boulderGeo, rockMat, count);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const pos = new THREE.Vector3();
      const sc = new THREE.Vector3();
      let placed = 0;
      let guard = 0;
      while (placed < count && guard++ < 260) {
        const a = rng() * TAU;
        const rad = def.summitR + 4 + rng() * (def.outerR - def.summitR - 8);
        const rx = def.center.x + Math.cos(a) * rad;
        const rz = def.center.z + Math.sin(a) * rad;
        // Evitar la boca de la cueva, el mirador, el puente y el corredor del sendero
        if (Math.hypot(rx - p.caveCenterX, rz - p.caveCenterZ) < def.cave.chamberR + 12) continue;
        if (Math.hypot(rx - p.miradorPt.x, rz - p.miradorPt.z) < 11) continue;
        if (Math.hypot(rx - p.bridgePt.x, rz - p.bridgePt.z) < 9) continue;
        const ry = terrain.heightAt(rx, rz);
        const tr = p.trailWorldAt(clamp((def.outerR - rad) / (def.outerR - def.summitR), 0, 1));
        if (Math.hypot(rx - tr.x, rz - tr.z) < def.trailHalfW + 3.5) continue;
        const s = 1.1 + rng() * 2.4;
        pos.set(rx, ry + s * 0.25, rz);
        e.set(rng() * 0.8, rng() * TAU, rng() * 0.8);
        q.setFromEuler(e);
        sc.set(s * (0.85 + rng() * 0.4), s * (0.75 + rng() * 0.55), s * (0.85 + rng() * 0.4));
        m.compose(pos, q, sc);
        inst.setMatrixAt(placed++, m);
      }
      inst.count = placed;
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = false;
      inst.receiveShadow = true;
      group.add(freezeStatic(inst));
    }

    // Registrar marcador de mapa para cada montaña nueva
    landmarks.push({
      id: def.id,
      name: def.name,
      x: def.center.x,
      z: def.center.z,
      color: def.palette.terraceHex,
      region: def.region,
      r: def.zoneRadius,
      wonder: true
    });
  }

  let clock = 0;
  function update(dt, focus) {
    clock += dt;
    if (waterTex) {
      waterTex.offset.y = (waterTex.offset.y + dt * 0.85) % 1;
    }
    const fx = focus ? focus.x : 0;
    const fz = focus ? focus.z : 0;
    for (let i = 0; i < animatedLights.length; i++) {
      const item = animatedLights[i];
      const dx = item.x - fx;
      const dz = item.z - fz;
      const near = (dx * dx + dz * dz) < 120 * 120;
      item.light.visible = near;
      if (near) {
        item.light.intensity = item.base * (0.88 + Math.sin(clock * 2.4 + item.phase) * 0.14);
      }
    }
    for (let i = 0; i < animatedCrystals.length; i++) {
      const c = animatedCrystals[i];
      c.mesh.rotation.y += dt * 0.22;
    }
  }

  function dispose() {
    terrain.heightAt = originalHeightAt;
    if (originalColorAt) terrain.regionColorAt = originalColorAt;
    for (const c of colliders) {
      const idx = world.staticColliders.indexOf(c);
      if (idx >= 0) world.staticColliders.splice(idx, 1);
    }
    for (const pl of platforms) {
      const idx = world.staticPlatforms.indexOf(pl);
      if (idx >= 0) world.staticPlatforms.splice(idx, 1);
    }
    group.traverse((child) => {
      if (child.geometry && child.geometry.dispose) child.geometry.dispose();
      if (child.material && child.material.dispose) child.material.dispose();
    });
    if (waterTex) waterTex.dispose();
    if (group.parent) group.parent.remove(group);
  }

  return {
    group,
    profiles,
    ranges: MOUNTAIN_RANGE_DEFS,
    caves: caveLocations,
    miradores: miradorLocations,
    landmarks,
    update,
    dispose
  };
}
