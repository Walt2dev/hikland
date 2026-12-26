// ensenaruaCoast.js - Muelle portuario con barcos (estilo Ensenada, Baja California)
// y Playa Hermosa con palapas y olas de mar animadas en la costa norte de Ensenarua.
// Geometrías y materiales compartidos para alto rendimiento en equipos modestos.

import * as THREE from 'three';

function boxCollider(x, y, z, hx, hy, hz) {
  return {
    min: new THREE.Vector3(x - hx, y - hy, z - hz),
    max: new THREE.Vector3(x + hx, y + hy, z + hz)
  };
}

// Forma la pendiente suave de arena en Playa Hermosa y la bahía del muelle.
// Usada por terrain.js para que la playa baje gradualmente hacia las olas sin acantilado.
export function ensenaruaCoastHeightOverride(x, z, baseHeight) {
  // Playa Hermosa + Playa Blanca Campanilla: x en [870, 1192], transición suave de tierra (+3m en z=132) al mar (-2.6m en z=64)
  if (x >= 870 && x <= 1192 && z >= 58 && z <= 136) {
    const edgeX = Math.min(1, Math.min((x - 870) / 14, (1192 - x) / 16));
    if (edgeX > 0) {
      const t = Math.max(0, Math.min(1, (z - 64) / (132 - 64)));
      // Curva suave S en la zona de arena y bajada natural bajo el agua
      const curve = t * t * (3 - 2 * t);
      const beachY = -2.6 + curve * 5.6; // z=94 queda ~0.15m (orilla de olas)
      return baseHeight + (beachY - baseHeight) * edgeX;
    }
  }
  // Bahía del Muelle: agua limpia frente al malecón (z < 98)
  if (x >= 722 && x <= 874 && z >= 12 && z <= 102) {
    const edgeX = Math.min(1, Math.min((x - 722) / 10, (874 - x) / 10));
    if (z < 96) {
      const bayY = -2.8;
      return baseHeight + (bayY - baseHeight) * edgeX;
    }
    const t = Math.max(0, Math.min(1, (z - 96) / 6));
    const wallY = -2.8 + t * 5.8;
    return baseHeight + (wallY - baseHeight) * edgeX;
  }
  return baseHeight;
}

export function ensenaruaCoastColorOverride(x, z, y) {
  // Arena dorada / arena blanca nacarada en Playa Hermosa y Playa Blanca Campanilla
  if (x >= 874 && x <= 1188 && z >= 68 && z <= 134) {
    const isCampanilla = x >= 1060;
    if (y < 0.08) return isCampanilla ? '#78d2d2' : '#7db8b6';
    if (y < 0.55) return isCampanilla ? '#d6c6a2' : '#c2a777'; // arena mojada donde rompen las olas
    if (y < 2.75) return isCampanilla ? '#f4ebd2' : '#ecd7a6'; // arena blanca cálida en Blanca Campanilla
    return isCampanilla ? '#ece0c0' : '#e2cb98';
  }
  // Explanada clara del malecón de Ensenarua
  if (x >= 726 && x <= 872 && z >= 96 && z <= 118) {
    return '#c6beae';
  }
  return null;
}

export const ENSENARUA_COAST_SPOTS = {
  pier: { x: 795, z: 96, name: 'Muelle de Ensenarua · Barcos' },
  beach: { x: 965, z: 112, name: 'Playa Hermosa · Palapas y Olas' },
  campanilla: { x: 1124, z: 108, name: 'Playa Blanca Campanilla · Tortugas y Olas' }
};

function makeWaveFoamTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 64);

  // Degradado suave de espuma marina orgánica
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0.0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.28, 'rgba(220,250,255,0.45)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.78, 'rgba(235,252,255,0.58)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  // Encaje espumoso irregular
  for (let i = 0; i < 95; i++) {
    const rx = (i * 47) % 256;
    const ry = 20 + ((i * 29) % 26);
    const rad = 3 + (i % 6) * 1.4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(185,242,250,0.45)';
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  return tex;
}

function makeSignTexture(title, subtitle, bg = '#2b5470', border = '#f2d388') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 78);
  ctx.fillStyle = border;
  ctx.font = 'bold 24px Segoe UI, sans-serif';
  ctx.fillText(subtitle, 256, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEnsenaruaCoast({ scene, terrain, world } = {}) {
  if (!scene || !terrain) return null;

  const root = new THREE.Group();
  root.name = 'ensenarua_coast_experience';
  scene.add(root);

  const addedPlatforms = [];
  const addedColliders = [];
  const animatedBoats = [];
  const animatedWaves = [];
  const animatedWash = [];
  let beaconMesh = null;
  let flagMesh = null;

  const geos = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    cone: new THREE.ConeGeometry(0.5, 1, 8),
    pyramid: (() => { const g = new THREE.ConeGeometry(0.72, 1, 4); g.rotateY(Math.PI / 4); return g; })(),
    sphere: new THREE.SphereGeometry(0.5, 8, 6)
  };

  const mats = {
    wood: new THREE.MeshLambertMaterial({ color: 0x8b6239 }),
    woodLight: new THREE.MeshLambertMaterial({ color: 0xb0834f }),
    woodDark: new THREE.MeshLambertMaterial({ color: 0x523620 }),
    stone: new THREE.MeshLambertMaterial({ color: 0xd6cfc0 }),
    concrete: new THREE.MeshLambertMaterial({ color: 0xb8b2a6 }),
    navy: new THREE.MeshLambertMaterial({ color: 0x1d466b }),
    teal: new THREE.MeshLambertMaterial({ color: 0x249ea0 }),
    red: new THREE.MeshLambertMaterial({ color: 0xc93b3b }),
    coral: new THREE.MeshLambertMaterial({ color: 0xef6c4d }),
    white: new THREE.MeshLambertMaterial({ color: 0xf4f2eb }),
    cream: new THREE.MeshLambertMaterial({ color: 0xf7eed8 }),
    glass: new THREE.MeshLambertMaterial({ color: 0x6ec8e8, emissive: 0x13384a, emissiveIntensity: 0.35 }),
    metal: new THREE.MeshLambertMaterial({ color: 0x3b4854 }),
    gold: new THREE.MeshLambertMaterial({ color: 0xe6be56 }),
    lantern: new THREE.MeshBasicMaterial({ color: 0xffe49c }),
    thatch: new THREE.MeshLambertMaterial({ color: 0xc79f56 }),
    thatchDark: new THREE.MeshLambertMaterial({ color: 0x9e7838 }),
    palmBark: new THREE.MeshLambertMaterial({ color: 0x7a593c }),
    palmLeaf: new THREE.MeshLambertMaterial({ color: 0x3e8d42, side: THREE.DoubleSide }),
    sandChairA: new THREE.MeshLambertMaterial({ color: 0x2ec4b6 }),
    sandChairB: new THREE.MeshLambertMaterial({ color: 0xff9f1c }),
    sandChairC: new THREE.MeshLambertMaterial({ color: 0xff5a7a }),
    beacon: new THREE.MeshBasicMaterial({ color: 0xffea75 }),
    flagGreen: new THREE.MeshLambertMaterial({ color: 0x1b7a4a, side: THREE.DoubleSide }),
    flagRed: new THREE.MeshLambertMaterial({ color: 0xc93030, side: THREE.DoubleSide })
  };

  const extraGeos = [];
  const extraMats = [];

  const addMesh = (parent, geo, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0, freeze = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    m.castShadow = false;
    m.receiveShadow = true;
    if (freeze) {
      m.matrixAutoUpdate = false;
      m.updateMatrix();
    }
    parent.add(m);
    return m;
  };

  const addSolid = (x, y, z, hx, hy, hz) => {
    if (!world || !world.staticColliders) return;
    const c = boxCollider(x, y, z, hx, hy, hz);
    world.staticColliders.push(c);
    addedColliders.push(c);
  };

  const addWalkRect = (cx, cz, halfW, halfD, y, maxRise = 4.5) => {
    if (!world || !world.staticPlatforms) return;
    const p = { rect: true, x: cx, z: cz, hw: halfW + 0.35, hd: halfD + 0.35, r: Math.hypot(halfW, halfD), y, maxRise, chunkKey: 'ensenarua_coast' };
    world.staticPlatforms.push(p);
    addedPlatforms.push(p);
  };

  // =========================================================================
  // 1. MALECÓN Y MUELLE DE ENSENARUA (Estilo Ensenada, Baja California)
  // =========================================================================
  const pierGroup = new THREE.Group();
  pierGroup.name = 'muelle_ensenarua';
  root.add(pierGroup);

  const promY = 3.25;
  // Paseo del Malecón (x: 730..865, z: 96..114)
  addMesh(pierGroup, geos.box, mats.stone, 136, 0.55, 18, 797.5, promY - 0.28, 105);
  addMesh(pierGroup, geos.box, mats.woodLight, 134, 0.08, 14, 797.5, promY + 0.02, 104);
  // Muro de contención hacia el agua
  addMesh(pierGroup, geos.box, mats.concrete, 136, 4.2, 1.4, 797.5, 1.2, 96.2);
  addWalkRect(797.5, 105, 68, 9, promY + 0.06, 2.2);

  // Escaleras de acceso desde tierra al malecón
  for (let i = 0; i < 3; i++) {
    addMesh(pierGroup, geos.box, mats.stone, 26, 0.12, 1.0, 795, 3.04 + i * 0.08, 115.6 - i * 0.7);
  }

  // Barandal marítimo y faroles cálidos a lo largo del malecón
  for (let x = 733; x <= 862; x += 6) {
    if (x > 789 && x < 801) continue; // entrada al muelle principal
    addMesh(pierGroup, geos.cyl, mats.metal, 0.14, 1.1, 0.14, x, promY + 0.55, 96.4);
  }
  addMesh(pierGroup, geos.box, mats.navy, 56, 0.12, 0.12, 761, promY + 1.08, 96.4);
  addMesh(pierGroup, geos.box, mats.navy, 61, 0.12, 0.12, 831.5, promY + 1.08, 96.4);

  // Faroles portuarios y bancas en el malecón
  for (let x = 740; x <= 855; x += 19) {
    addMesh(pierGroup, geos.cyl, mats.metal, 0.16, 4.2, 0.16, x, promY + 2.1, 97.6);
    addMesh(pierGroup, geos.sphere, mats.lantern, 0.44, 0.44, 0.44, x, promY + 4.3, 97.6);
    // Banca frente al mar
    addMesh(pierGroup, geos.box, mats.woodDark, 2.6, 0.12, 0.7, x + 5, promY + 0.48, 98.4);
    addMesh(pierGroup, geos.box, mats.woodDark, 2.6, 0.55, 0.1, x + 5, promY + 0.82, 98.75);
  }

  // Asta Bandera Monumental estilo Ventana al Mar (Ensenada)
  const fx = 758;
  const fz = 105;
  addMesh(pierGroup, geos.cyl, mats.stone, 5.2, 0.6, 5.2, fx, promY + 0.3, fz);
  addMesh(pierGroup, geos.cyl, mats.white, 0.32, 16, 0.32, fx, promY + 8.5, fz);
  addMesh(pierGroup, geos.sphere, mats.gold, 0.55, 0.55, 0.55, fx, promY + 16.7, fz);
  addSolid(fx, promY + 3, fz, 1.4, 3, 1.4);
  flagMesh = new THREE.Group();
  flagMesh.position.set(fx, promY + 14.5, fz);
  addMesh(flagMesh, geos.box, mats.flagGreen, 1.8, 2.6, 0.06, 0.9, 0, 0, 0, 0, 0, false);
  addMesh(flagMesh, geos.box, mats.white, 1.8, 2.6, 0.06, 2.7, 0, 0, 0, 0, 0, false);
  addMesh(flagMesh, geos.box, mats.flagRed, 1.8, 2.6, 0.06, 4.5, 0, 0, 0, 0, 0, false);
  pierGroup.add(flagMesh);

  // Letrero de entrada del Muelle de Ensenarua
  const pierSignTex = makeSignTexture('MUELLE DE ENSENARUA', 'PUERTO Y MARINA · BAJA HIKLAND', '#163a54', '#ffd166');
  const pierSignMat = new THREE.MeshLambertMaterial({ map: pierSignTex || null, color: 0xffffff });
  extraMats.push(pierSignMat);
  for (const sx of [-4.6, 4.6]) {
    addMesh(pierGroup, geos.cyl, mats.woodDark, 0.34, 4.8, 0.34, 795 + sx, promY + 2.4, 96.4);
  }
  addMesh(pierGroup, geos.box, pierSignMat, 9.6, 1.8, 0.24, 795, promY + 4.9, 96.4);

  // Mercado de Mariscos (estilo Mercado Negro de Ensenada) en el malecón
  const mx = 834;
  const mz = 108;
  addMesh(pierGroup, geos.box, mats.white, 14, 3.6, 7.5, mx, promY + 1.8, mz);
  addMesh(pierGroup, geos.box, mats.navy, 15.2, 0.55, 8.8, mx, promY + 3.85, mz);
  addMesh(pierGroup, geos.box, mats.teal, 14.4, 0.25, 2.6, mx, promY + 3.2, mz - 4.7, 0.35);
  addMesh(pierGroup, geos.box, mats.woodLight, 10, 1.1, 1.2, mx, promY + 0.55, mz - 4.3);
  addSolid(mx, promY + 1.8, mz, 7.2, 1.8, 4.0);
  // Mesas con sombrillas frente al mercado de mariscos
  for (let i = 0; i < 3; i++) {
    const tx = mx - 4.5 + i * 4.5;
    const tz = mz - 7.4;
    addMesh(pierGroup, geos.cyl, mats.woodDark, 0.16, 0.9, 0.16, tx, promY + 0.45, tz);
    addMesh(pierGroup, geos.cyl, mats.woodLight, 1.5, 0.12, 1.5, tx, promY + 0.92, tz);
    addMesh(pierGroup, geos.cyl, mats.metal, 0.08, 2.4, 0.08, tx, promY + 2.1, tz);
    addMesh(pierGroup, geos.cone, i % 2 === 0 ? mats.teal : mats.coral, 2.8, 0.7, 2.8, tx, promY + 3.25, tz);
  }

  // Rampa suave del Malecón (3.25) al Muelle Principal (2.35)
  for (let i = 0; i < 6; i++) {
    const ry = promY - (i + 1) * 0.15;
    const rz = 95.5 - i * 1.15;
    addMesh(pierGroup, geos.box, mats.wood, 9.0, 0.26, 1.25, 795, ry - 0.13, rz);
    addWalkRect(795, rz, 4.4, 0.7, ry, 1.5);
  }

  // Muelle Principal de Madera extendiéndose 70 m mar adentro (z: 88 hasta z: 18)
  const pierY = 2.35;
  addMesh(pierGroup, geos.box, mats.wood, 9.2, 0.35, 70, 795, pierY - 0.18, 53);
  addWalkRect(795, 53, 4.5, 35, pierY, 2.4);
  // Tablones transversales decorativos y pilotes sumergidos
  for (let z = 86; z >= 20; z -= 6) {
    addMesh(pierGroup, geos.box, mats.woodLight, 8.8, 0.05, 0.6, 795, pierY + 0.03, z);
    for (const sx of [-4.2, 4.2]) {
      addMesh(pierGroup, geos.cyl, mats.woodDark, 0.42, 6.2, 0.42, 795 + sx, pierY - 2.6, z);
      // Bitas de amarre y postes cortos cada 12 m
      if (z % 12 === 0) {
        addMesh(pierGroup, geos.cyl, mats.metal, 0.28, 0.55, 0.28, 795 + sx * 0.96, pierY + 0.28, z);
      }
    }
    if (z % 18 === 0) {
      addMesh(pierGroup, geos.cyl, mats.metal, 0.14, 3.6, 0.14, 795 - 4.1, pierY + 1.8, z);
      addMesh(pierGroup, geos.sphere, mats.lantern, 0.38, 0.38, 0.38, 795 - 4.1, pierY + 3.7, z);
    }
  }

  // Plataforma final del Muelle + Faro Portuario
  addMesh(pierGroup, geos.box, mats.wood, 16, 0.38, 12, 795, pierY - 0.18, 18);
  addWalkRect(795, 18, 8, 6, pierY, 2.4);
  // Faro en la punta (795, 15)
  addMesh(pierGroup, geos.cyl, mats.white, 2.4, 6.5, 2.4, 795, pierY + 3.25, 15);
  addMesh(pierGroup, geos.cyl, mats.red, 2.52, 1.3, 2.52, 795, pierY + 4.4, 15);
  addMesh(pierGroup, geos.cyl, mats.glass, 1.8, 1.6, 1.8, 795, pierY + 7.2, 15);
  addMesh(pierGroup, geos.cone, mats.red, 2.4, 1.5, 2.4, 795, pierY + 8.75, 15);
  beaconMesh = addMesh(pierGroup, geos.sphere, mats.beacon, 0.9, 0.9, 0.9, 795, pierY + 7.2, 15, 0, 0, 0, false);
  addSolid(795, pierY + 3.2, 15, 1.4, 3.2, 1.4);

  // Espigones laterales flotantes (Finger Docks) para abordar y ver de cerca los barcos
  const dockY = 1.25;
  for (const dz of [74, 54, 36]) {
    for (const side of [-1, 1]) {
      const dx = 795 + side * 11.5;
      addMesh(pierGroup, geos.box, mats.woodLight, 14, 0.28, 3.2, dx, dockY - 0.14, dz);
      addWalkRect(dx, dz, 7, 1.6, dockY, 1.6);
      // Pilotes en el extremo del espigón
      addMesh(pierGroup, geos.cyl, mats.woodDark, 0.36, 4.6, 0.36, 795 + side * 18.2, dockY - 1.5, dz);
      // Pequeña escalera de madera bajando del muelle principal al espigón
      addMesh(pierGroup, geos.box, mats.woodDark, 1.8, 0.25, 2.6, 795 + side * 5.2, (pierY + dockY) * 0.5, dz);
      addWalkRect(795 + side * 5.2, dz, 1.2, 1.4, (pierY + dockY) * 0.5 + 0.12, 1.5);
    }
  }

  // =========================================================================
  // 2. FLOTA DE BARCOS EN EL MUELLE DE ENSENARUA (Pilotables GRATIS con motor propio)
  // =========================================================================
  const BOAT_SPECS = {
    panga: { label: 'Panga Pesquera', maxSpeed: 18, accel: 11, turnRate: 2.35, radius: 3.4 },
    yacht: { label: 'Yate Deportivo', maxSpeed: 26, accel: 14, turnRate: 1.95, radius: 5.8 },
    sailboat: { label: 'Velero Oceánico', maxSpeed: 13, accel: 6.5, turnRate: 1.55, radius: 4.8 },
    trawler: { label: 'Barco Camaronero', maxSpeed: 10.5, accel: 4.8, turnRate: 1.15, radius: 6.8 },
    catamaran: { label: 'Catamarán Turístico', maxSpeed: 21, accel: 10.5, turnRate: 1.65, radius: 5.6 }
  };

  const registerBoat = (group, x, z, ry, bobAmp = 0.12, rollAmp = 0.045, type = 'panga') => {
    const spec = BOAT_SPECS[type] || BOAT_SPECS.panga;
    group.position.set(x, 0.05, z);
    group.rotation.y = ry;
    root.add(group);
    animatedBoats.push({
      group,
      type,
      label: spec.label,
      maxSpeed: spec.maxSpeed,
      accel: spec.accel,
      turnRate: spec.turnRate,
      radius: spec.radius,
      x,
      z,
      speed: 0,
      ry,
      baseY: 0.05,
      baseRy: ry,
      phase: (x * 0.17 + z * 0.23) % (Math.PI * 2),
      bobAmp,
      rollAmp,
      piloted: false
    });
  };

  // A) Barco Pesquero / Camaronero de altura (clásico puerto de Ensenada)
  const createTrawler = () => {
    const b = new THREE.Group();
    addMesh(b, geos.box, mats.red, 4.8, 1.3, 12.8, 0, 0.55, 0, 0, 0, 0, false);
    addMesh(b, geos.box, mats.white, 5.0, 0.75, 12.4, 0, 1.45, 0.1, 0, 0, 0, false);
    addMesh(b, geos.cone, mats.red, 4.8, 3.8, 2.0, 0, 0.8, 7.8, Math.PI / 2, 0, 0, false);
    // Puente de mando
    addMesh(b, geos.box, mats.white, 3.6, 2.6, 4.2, 0, 3.0, 1.4, 0, 0, 0, false);
    addMesh(b, geos.box, mats.navy, 3.9, 0.4, 4.6, 0, 4.4, 1.4, 0, 0, 0, false);
    addMesh(b, geos.box, mats.glass, 3.7, 0.95, 2.6, 0, 3.45, 2.35, 0, 0, 0, false);
    // Mástil y pluma de pesca
    addMesh(b, geos.cyl, mats.metal, 0.22, 6.2, 0.22, 0, 6.4, -0.5, 0, 0, 0, false);
    addMesh(b, geos.cyl, mats.gold, 0.16, 5.8, 0.16, 0, 5.2, -2.8, -0.65, 0, 0, false);
    addMesh(b, geos.sphere, mats.lantern, 0.34, 0.34, 0.34, 0, 9.6, -0.5, 0, 0, 0, false);
    // Cubierta de popa y cajas de pesca
    addMesh(b, geos.box, mats.wood, 4.2, 0.2, 5.2, 0, 1.9, -3.4, 0, 0, 0, false);
    addMesh(b, geos.box, mats.teal, 1.2, 0.7, 1.0, -1.1, 2.3, -4.2, 0, 0.3, 0, false);
    addMesh(b, geos.box, mats.coral, 1.1, 0.7, 1.0, 1.0, 2.3, -3.6, 0, -0.2, 0, false);
    return b;
  };

  // B) Yate Deportivo Blanco
  const createYacht = (stripeMat = mats.navy) => {
    const b = new THREE.Group();
    addMesh(b, geos.box, mats.white, 3.8, 1.1, 10.6, 0, 0.55, 0, 0, 0, 0, false);
    addMesh(b, geos.box, stripeMat, 3.9, 0.25, 10.8, 0, 0.95, 0, 0, 0, 0, false);
    addMesh(b, geos.cone, mats.white, 3.8, 3.2, 1.3, 0, 0.6, 6.6, Math.PI / 2, 0, 0, false);
    addMesh(b, geos.box, mats.woodLight, 3.2, 0.12, 4.4, 0, 1.16, 2.4, 0, 0, 0, false);
    // Cabina aerodinámica + flybridge
    addMesh(b, geos.box, mats.white, 3.0, 1.5, 4.8, 0, 1.9, -0.6, 0, 0, 0, false);
    addMesh(b, geos.box, mats.glass, 3.12, 0.7, 3.6, 0, 2.05, 0.15, 0, 0, 0, false);
    addMesh(b, geos.box, mats.white, 2.4, 0.9, 2.6, 0, 3.05, -1.1, 0, 0, 0, false);
    addMesh(b, geos.box, mats.navy, 2.6, 0.14, 2.8, 0, 3.6, -1.1, 0, 0, 0, false);
    return b;
  };

  // C) Velero con mástil alto y velas
  const createSailboat = (hullMat = mats.white, accentMat = mats.teal) => {
    const b = new THREE.Group();
    addMesh(b, geos.box, hullMat, 2.8, 0.95, 8.2, 0, 0.45, 0, 0, 0, 0, false);
    addMesh(b, geos.box, accentMat, 2.9, 0.22, 8.3, 0, 0.78, 0, 0, 0, 0, false);
    addMesh(b, geos.cone, hullMat, 2.8, 2.6, 1.0, 0, 0.45, 5.2, Math.PI / 2, 0, 0, false);
    addMesh(b, geos.box, mats.cream, 2.1, 0.65, 3.2, 0, 1.25, -0.4, 0, 0, 0, false);
    // Mástil y vela mayor triangular
    addMesh(b, geos.cyl, mats.metal, 0.14, 9.2, 0.14, 0, 5.2, 0.3, 0, 0, 0, false);
    addMesh(b, geos.cyl, mats.metal, 0.09, 4.4, 0.09, 0, 2.0, -1.9, Math.PI / 2, 0, 0, false);
    const sailGeo = new THREE.BufferGeometry();
    sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 2.1, 0.2,
      0, 9.4, 0.2,
      0.35, 2.1, -3.9,
      0, 2.2, 0.5,
      0, 8.2, 0.5,
      -0.25, 2.0, 4.5
    ], 3));
    sailGeo.computeVertexNormals();
    extraGeos.push(sailGeo);
    const sailMat = new THREE.MeshLambertMaterial({ color: 0xfbf7ea, side: THREE.DoubleSide });
    extraMats.push(sailMat);
    const sail = new THREE.Mesh(sailGeo, sailMat);
    b.add(sail);
    return b;
  };

  // D) Panga pesquera mexicana
  const createPanga = (hullMat = mats.teal) => {
    const b = new THREE.Group();
    addMesh(b, geos.box, hullMat, 1.85, 0.62, 5.2, 0, 0.3, 0, 0, 0, 0, false);
    addMesh(b, geos.box, mats.white, 1.95, 0.14, 5.3, 0, 0.62, 0, 0, 0, 0, false);
    addMesh(b, geos.cone, hullMat, 1.85, 1.6, 0.65, 0, 0.34, 3.3, Math.PI / 2, 0, 0, false);
    // Bancas interiores y motor fuera de borda
    addMesh(b, geos.box, mats.woodLight, 1.6, 0.1, 0.45, 0, 0.48, 0.9, 0, 0, 0, false);
    addMesh(b, geos.box, mats.woodLight, 1.6, 0.1, 0.45, 0, 0.48, -0.8, 0, 0, 0, false);
    addMesh(b, geos.box, mats.metal, 0.45, 0.95, 0.55, 0, 0.65, -2.75, 0, 0, 0, false);
    return b;
  };

  // E) Catamarán turístico
  const createCatamaran = () => {
    const b = new THREE.Group();
    for (const sx of [-2.1, 2.1]) {
      addMesh(b, geos.box, mats.white, 1.2, 1.0, 9.6, sx, 0.45, 0, 0, 0, 0, false);
      addMesh(b, geos.cone, mats.teal, 1.2, 2.2, 1.0, sx, 0.45, 5.8, Math.PI / 2, 0, 0, false);
    }
    addMesh(b, geos.box, mats.woodLight, 5.2, 0.25, 7.6, 0, 1.1, -0.4, 0, 0, 0, false);
    addMesh(b, geos.box, mats.teal, 4.6, 0.18, 5.6, 0, 3.1, -0.6, 0, 0, 0, false);
    for (const [px, pz] of [[-2.0, 1.8], [2.0, 1.8], [-2.0, -2.8], [2.0, -2.8]]) {
      addMesh(b, geos.cyl, mats.metal, 0.12, 2.0, 0.12, px, 2.1, pz, 0, 0, 0, false);
    }
    return b;
  };

  // Colocar los 10 barcos atracados en los espigones y la bahía de Ensenarua (todos abordables GRATIS)
  registerBoat(createTrawler(), 776, 44, Math.PI * 0.5, 0.11, 0.038, 'trawler');
  registerBoat(createYacht(mats.navy), 815, 44, -Math.PI * 0.5, 0.10, 0.036, 'yacht');
  registerBoat(createYacht(mats.teal), 816, 62, -Math.PI * 0.5, 0.10, 0.034, 'yacht');
  registerBoat(createSailboat(mats.white, mats.navy), 776, 64, Math.PI * 0.5, 0.13, 0.052, 'sailboat');
  registerBoat(createSailboat(mats.navy, mats.gold), 778, 82, Math.PI * 0.5, 0.12, 0.048, 'sailboat');
  registerBoat(createSailboat(mats.white, mats.coral), 842, 30, -0.55, 0.16, 0.06, 'sailboat');
  registerBoat(createPanga(mats.teal), 813, 81, -Math.PI * 0.5, 0.14, 0.055, 'panga');
  registerBoat(createPanga(mats.coral), 813, 87, -Math.PI * 0.5, 0.14, 0.058, 'panga');
  registerBoat(createPanga(mats.navy), 781, 88, Math.PI * 0.5, 0.13, 0.052, 'panga');
  registerBoat(createCatamaran(), 760, 26, 0.42, 0.11, 0.032, 'catamaran');

  // =========================================================================
  // 2b. TERMINAL DE CONTENEDORES OESTE (4 GRÚAS STS AZULES ZPMC FIJAS: x=560..695)
  //     Totalmente separada del Muelle de Cruceros (85+ metros de distancia libre)
  // =========================================================================
  const portGroup = new THREE.Group();
  portGroup.name = 'terminal_cruceros_gruas_ensenarua';
  root.add(portGroup);

  const craneBlue = new THREE.MeshLambertMaterial({ color: 0x1e63b8 });
  const craneDarkBlue = new THREE.MeshLambertMaterial({ color: 0x13427d });
  const craneCabMat = new THREE.MeshLambertMaterial({ color: 0xf4f6f8 });
  const cableMat = new THREE.MeshLambertMaterial({ color: 0x2c343d });
  const cruiseNavy = new THREE.MeshLambertMaterial({ color: 0x132b57 });
  const cruiseRed = new THREE.MeshLambertMaterial({ color: 0xc82333 });
  const cruiseOrange = new THREE.MeshLambertMaterial({ color: 0xf26419 });
  const cruiseYellow = new THREE.MeshLambertMaterial({ color: 0xf5b700 });
  const cruiseSlideBlue = new THREE.MeshLambertMaterial({ color: 0x19a7ce });
  const cruiseWinDark = new THREE.MeshLambertMaterial({ color: 0x1c2b3a });
  const cruiseDoorGlow = new THREE.MeshBasicMaterial({ color: 0x5eead4 });
  extraMats.push(craneBlue, craneDarkBlue, craneCabMat, cableMat, cruiseNavy, cruiseRed, cruiseOrange, cruiseYellow, cruiseSlideBlue, cruiseWinDark, cruiseDoorGlow);

  // Muelle comercial Oeste para las 4 grúas de contenedores (x: 555..705, z: -16..8)
  const termY = 2.6;
  addMesh(portGroup, geos.box, mats.concrete, 150, 4.8, 22, 630, termY - 2.4, -5);
  addMesh(portGroup, geos.box, mats.stone, 150, 0.25, 22, 630, termY + 0.05, -5);
  addWalkRect(630, -5, 75, 11, termY + 0.16, 4.5);

  // Contenedores apilados detrás de las 4 grúas
  const contColors = [mats.red, mats.teal, mats.gold, mats.coral, craneBlue];
  for (let i = 0; i < 6; i++) {
    const cx = 568 + i * 20;
    addMesh(portGroup, geos.box, contColors[i % contColors.length], 12, 2.8, 3.2, cx, termY + 1.5, 2.0);
    if (i % 2 === 0) {
      addMesh(portGroup, geos.box, contColors[(i + 2) % contColors.length], 12, 2.8, 3.2, cx, termY + 4.3, 2.0);
    }
  }

  // 4 Grúas Portuarias STS (Ship-to-Shore) Azules ZPMC Fijas en el muelle Oeste
  const buildSTSCrane = (cx, cz) => {
    const cg = new THREE.Group();
    cg.position.set(cx, termY + 0.12, cz);
    for (const sx of [-4.2, 4.2]) {
      for (const sz of [-3.6, 3.6]) {
        addMesh(cg, geos.box, craneBlue, 1.1, 26, 1.1, sx, 13, sz);
      }
      addMesh(cg, geos.box, craneDarkBlue, 1.0, 1.0, 7.6, sx, 7.5, 0);
      addMesh(cg, geos.box, craneBlue, 1.2, 1.2, 8.2, sx, 16.5, 0);
      addMesh(cg, geos.box, craneDarkBlue, 0.55, 11.2, 0.55, sx, 12, -1.7, 0.34, 0, 0);
      addMesh(cg, geos.box, craneDarkBlue, 0.55, 11.2, 0.55, sx, 12, 1.7, -0.34, 0, 0);
    }
    addMesh(cg, geos.box, craneBlue, 9.8, 1.5, 8.4, 0, 26, 0);
    for (const sx of [-2.8, 2.8]) {
      addMesh(cg, geos.box, craneBlue, 0.9, 13.5, 0.9, sx, 32, 0.8, -0.14, 0, 0);
      addMesh(cg, geos.box, craneBlue, 0.9, 13.5, 0.9, sx, 32, -0.8, 0.14, 0, 0);
    }
    addMesh(cg, geos.box, craneDarkBlue, 6.8, 1.1, 1.4, 0, 38.2, 0);
    addMesh(cg, geos.box, craneBlue, 1.8, 1.25, 36, -2.2, 18.2, -11);
    addMesh(cg, geos.box, craneBlue, 1.8, 1.25, 36, 2.2, 18.2, -11);
    addMesh(cg, geos.box, craneDarkBlue, 6.2, 0.6, 36, 0, 17.6, -11);
    for (const sx of [-2.2, 2.2]) {
      addMesh(cg, geos.cyl, cableMat, 0.14, 30, 0.14, sx, 28, -13, 0.84, 0, 0, false);
      addMesh(cg, geos.cyl, cableMat, 0.14, 21, 0.14, sx, 28, 6.5, -0.52, 0, 0, false);
    }
    addMesh(cg, geos.box, craneCabMat, 2.8, 2.2, 2.8, 0, 16.0, -14);
    addMesh(cg, geos.box, mats.glass, 2.5, 1.1, 2.5, 0, 15.8, -14.3);
    addMesh(cg, geos.box, craneDarkBlue, 2.6, 0.5, 2.2, 0, 12.2, -14);
    addMesh(cg, geos.sphere, mats.lantern, 0.45, 0.45, 0.45, 0, 39.2, 0, 0, 0, 0, false);
    portGroup.add(cg);
    addSolid(cx, termY + 4, cz, 4.6, 4, 4.2);
  };

  for (let i = 0; i < 4; i++) {
    buildSTSCrane(574 + i * 32, -9);
  }

  // Muelle Este de Cruceros (x: 705..900, z: -16..8) conectado al muelle principal (795, 18)
  addMesh(portGroup, geos.box, mats.concrete, 195, 4.8, 22, 802.5, termY - 2.4, -5);
  addMesh(portGroup, geos.box, mats.stone, 195, 0.25, 22, 802.5, termY + 0.05, -5);
  addWalkRect(802.5, -5, 98, 11, termY + 0.16, 4.5);

  // Pasarela conectando el muelle principal (795, 18) con el Muelle de Cruceros y Contenedores
  addMesh(portGroup, geos.box, mats.concrete, 16, 0.45, 24, 795, termY - 0.15, 7);
  addWalkRect(795, 7, 8, 12, termY + 0.12, 4.5);

  // Pasarela de Embarque Caminable subiendo del Muelle (x=824, z=-7, y=2.6) a la Cubierta del Crucero (z=-17.5, y=8.95)
  const gangSteps = 14;
  for (let i = 0; i < gangSteps; i++) {
    const f = (i + 0.5) / gangSteps;
    const gy = termY + 0.16 + f * (8.95 - (termY + 0.16));
    const gz = -7.2 - f * 10.2;
    addMesh(portGroup, geos.box, mats.woodLight, 4.6, 0.28, 1.05, 824, gy - 0.14, gz);
    addMesh(portGroup, geos.box, mats.navy, 0.14, 1.0, 1.05, 821.8, gy + 0.45, gz);
    addMesh(portGroup, geos.box, mats.navy, 0.14, 1.0, 1.05, 826.2, gy + 0.45, gz);
    addWalkRect(824, gz, 2.3, 0.75, gy, 2.4);
  }

  // Crucero Carnival Paradise (Clase Fantasy 1998) atracado en el Muelle Este (x=824, z=-28), sin tocar las grúas
  const cruiseX = 824;
  const cruiseZ = -28;
  const cruiseGroup = new THREE.Group();
  cruiseGroup.name = 'carnival_paradise_cruise';
  cruiseGroup.position.set(cruiseX, 0.08, cruiseZ);
  cruiseGroup.rotation.y = Math.PI * 0.5;

  addMesh(cruiseGroup, geos.box, cruiseNavy, 20, 7.6, 108, 0, 3.8, 0, 0, 0, 0, false);
  addMesh(cruiseGroup, geos.box, cruiseRed, 20.3, 1.15, 109, 0, 7.2, 0, 0, 0, 0, false);
  addMesh(cruiseGroup, geos.box, mats.white, 20.4, 0.9, 109, 0, 8.2, 0, 0, 0, 0, false);
  addMesh(cruiseGroup, geos.cone, cruiseNavy, 14.2, 22, 14.2, 0, 4.2, 62, Math.PI / 2, Math.PI / 4, 0, false);
  addMesh(cruiseGroup, geos.box, mats.white, 19.6, 4.2, 10, 0, 9.8, -51, 0, 0, 0, false);

  // Cubierta de Paseo caminable en el crucero (y = 8.95)
  addMesh(cruiseGroup, geos.box, mats.woodLight, 20.6, 0.28, 106, 0, 8.8, 0, 0, 0, 0, false);
  addWalkRect(cruiseX, cruiseZ, 53, 10.3, 8.95, 3.2);

  // Portal luminoso de entrada al Interior del Crucero frente a la pasarela (lado muelle: x=824, z=-17.6, y=8.95)
  addMesh(portGroup, geos.box, mats.gold, 4.8, 3.4, 0.4, 824, 10.65, -17.9);
  addMesh(portGroup, geos.box, cruiseDoorGlow, 3.6, 2.8, 0.25, 824, 10.4, -17.85);

  const decks = [
    { w: 19.6, h: 3.4, d: 96, y: 10.3, z: -2 },
    { w: 18.8, h: 3.4, d: 86, y: 13.6, z: -4 },
    { w: 17.6, h: 3.2, d: 74, y: 16.8, z: -5 },
    { w: 16.0, h: 2.9, d: 60, y: 19.7, z: -4 }
  ];
  for (const dk of decks) {
    addMesh(cruiseGroup, geos.box, mats.white, dk.w, dk.h, dk.d, 0, dk.y, dk.z, 0, 0, 0, false);
    for (const sx of [-1, 1]) {
      addMesh(cruiseGroup, geos.box, cruiseWinDark, 0.25, dk.h * 0.42, dk.d * 0.92, sx * (dk.w * 0.5 + 0.05), dk.y + 0.3, dk.z, 0, 0, 0, false);
    }
  }
  addMesh(cruiseGroup, geos.box, mats.white, 24.4, 2.2, 6.2, 0, 17.8, 33, 0, 0, 0, false);
  addMesh(cruiseGroup, geos.box, mats.glass, 24.6, 1.0, 5.2, 0, 18.0, 34, 0, 0, 0, false);

  for (const sx of [-1, 1]) {
    for (let z = -34; z <= 22; z += 9.2) {
      addMesh(cruiseGroup, geos.box, cruiseOrange, 1.5, 1.35, 6.2, sx * 10.2, 10.4, z, 0, 0, 0, false);
    }
  }
  // Chimenea icónica "Cola de Ballena" de Carnival
  addMesh(cruiseGroup, geos.box, cruiseRed, 4.6, 9.2, 9.4, 0, 25.0, -10, -0.18, 0, 0, false);
  addMesh(cruiseGroup, geos.box, mats.white, 4.75, 2.4, 9.6, 0, 27.0, -10.35, -0.18, 0, 0, false);
  addMesh(cruiseGroup, geos.box, cruiseNavy, 4.85, 2.2, 9.8, 0, 29.2, -10.75, -0.18, 0, 0, false);
  for (const sx of [-1, 1]) {
    addMesh(cruiseGroup, geos.box, cruiseNavy, 4.6, 1.4, 6.5, sx * 3.1, 29.4, -11.2, -0.18, 0, sx * 0.25, false);
    addMesh(cruiseGroup, geos.box, cruiseRed, 3.2, 0.9, 5.2, sx * 2.8, 28.4, -11.0, -0.18, 0, sx * 0.25, false);
  }
  // Toboganes acuáticos y alberca Lido en cubierta superior
  addMesh(cruiseGroup, geos.cyl, cruiseSlideBlue, 0.95, 11, 0.95, 2.8, 24.0, -28, 0.65, 0, -0.35, false);
  addMesh(cruiseGroup, geos.cyl, cruiseYellow, 0.85, 9, 0.85, -2.8, 23.2, -31, 0.58, 0, 0.32, false);
  addMesh(cruiseGroup, geos.box, mats.white, 6.5, 0.5, 10, 0, 21.5, -23, 0, 0, 0, false);
  addMesh(cruiseGroup, geos.box, cruiseSlideBlue, 4.6, 0.3, 7.2, 0, 21.7, -23, 0, 0, 0, false);
  for (let z = -36; z <= 28; z += 16) {
    addMesh(cruiseGroup, geos.sphere, mats.lantern, 0.55, 0.55, 0.55, 0, 22.1, z, 0, 0, 0, false);
  }
  portGroup.add(cruiseGroup);

  // =========================================================================
  // 3. PLAYA HERMOSA DE ENSENARUA (Palapas, Palmeras, Salvavidas y Olas!)
  // =========================================================================
  const beachGroup = new THREE.Group();
  beachGroup.name = 'playa_hermosa_ensenarua';
  root.add(beachGroup);

  // Pasarela de madera conectando el Malecón (x=865) con Playa Hermosa (x=888)
  addMesh(beachGroup, geos.box, mats.woodLight, 24, 0.26, 4.4, 876.5, 3.08, 114);
  addWalkRect(876.5, 114, 12, 2.2, 3.22, 2.0);

  // Arco de madera de entrada "PLAYA HERMOSA"
  const archX = 958;
  const archZ = 131;
  const archY = terrain.heightAt(archX, archZ);
  for (const sx of [-4.2, 4.2]) {
    addMesh(beachGroup, geos.cyl, mats.woodDark, 0.36, 4.6, 0.36, archX + sx, archY + 2.3, archZ);
    addSolid(archX + sx, archY + 2.2, archZ, 0.4, 2.2, 0.4);
  }
  const beachSignTex = makeSignTexture('PLAYA HERMOSA', 'ENSENARUA · PALAPAS Y OLAS', '#8d5b32', '#ffe08a');
  const beachSignMat = new THREE.MeshLambertMaterial({ map: beachSignTex || null, color: 0xffffff });
  extraMats.push(beachSignMat);
  addMesh(beachGroup, geos.box, beachSignMat, 9.2, 1.75, 0.26, archX, archY + 4.75, archZ);

  // Constructor de Palapa playera mexicana auténtica (techo escalonado de palma + camastros)
  const buildPalapa = (px, pz, scale = 1, chairMat = mats.sandChairA, withBar = false) => {
    const py = terrain.heightAt(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);

    const w = 4.6 * scale;
    const h = 2.85 * scale;
    const hw = w * 0.44;

    // 4 postes rústicos de madera
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addMesh(pg, geos.cyl, mats.woodDark, 0.22 * scale, h, 0.22 * scale, sx * hw, h * 0.5, sz * hw);
      }
    }
    // Vigas superiores perimetrales
    addMesh(pg, geos.box, mats.wood, w * 0.94, 0.16 * scale, 0.16 * scale, 0, h, -hw);
    addMesh(pg, geos.box, mats.wood, w * 0.94, 0.16 * scale, 0.16 * scale, 0, h, hw);
    addMesh(pg, geos.box, mats.wood, 0.16 * scale, 0.16 * scale, w * 0.94, -hw, h, 0);
    addMesh(pg, geos.box, mats.wood, 0.16 * scale, 0.16 * scale, w * 0.94, hw, h, 0);

    // Techo de palma tejida en 2 niveles piramidales con alero amplio
    addMesh(pg, geos.pyramid, mats.thatchDark, w * 1.42, 1.25 * scale, w * 1.42, 0, h + 0.52 * scale, 0);
    addMesh(pg, geos.pyramid, mats.thatch, w * 1.12, 1.25 * scale, w * 1.12, 0, h + 1.08 * scale, 0);
    addMesh(pg, geos.cone, mats.woodDark, 0.45 * scale, 0.42 * scale, 0.45 * scale, 0, h + 1.85 * scale, 0);

    if (withBar) {
      // Barra playera y taburetes bajo la palapa grande
      addMesh(pg, geos.box, mats.woodLight, w * 0.72, 1.05, 1.1, 0, 0.52, 0.5);
      addMesh(pg, geos.box, mats.thatchDark, w * 0.76, 0.14, 1.35, 0, 1.08, 0.5);
      for (let i = -1; i <= 1; i++) {
        addMesh(pg, geos.cyl, mats.woodDark, 0.42, 0.68, 0.42, i * 1.4, 0.34, -0.75);
      }
      addSolid(px, py + 1.2, pz, hw * 0.85, 1.2, hw * 0.85);
    } else {
      // 2 camastros de playa + mesita central mirando hacia las olas (-Z)
      for (const sx of [-1.05, 1.05]) {
        addMesh(pg, geos.box, mats.woodLight, 0.82, 0.24, 1.85, sx * scale, 0.24, 0.1);
        addMesh(pg, geos.box, chairMat, 0.76, 0.12, 1.3, sx * scale, 0.39, -0.1);
        addMesh(pg, geos.box, chairMat, 0.76, 0.12, 0.75, sx * scale, 0.62, 0.72, -0.58);
      }
      addMesh(pg, geos.cyl, mats.wood, 0.65, 0.48, 0.65, 0, 0.24, -0.1);
      addMesh(pg, geos.cyl, mats.sandChairB, 0.16, 0.24, 0.16, -0.14, 0.58, -0.1);
      addMesh(pg, geos.cyl, mats.sandChairC, 0.16, 0.24, 0.16, 0.14, 0.58, -0.15);
    }

    beachGroup.add(pg);
  };

  // 7 Palapas playeras frente al mar + 1 Gran Palapa Bar
  const palapaSpecs = [
    [896, 111, 1.0, mats.sandChairA],
    [918, 108, 1.02, mats.sandChairB],
    [940, 110, 0.98, mats.sandChairC],
    [966, 109, 1.05, mats.sandChairA],
    [990, 108, 1.0, mats.sandChairB],
    [1014, 110, 1.02, mats.sandChairC],
    [1038, 112, 0.98, mats.sandChairA]
  ];
  for (const [px, pz, sc, cMat] of palapaSpecs) {
    buildPalapa(px, pz, sc, cMat, false);
  }
  buildPalapa(976, 124, 1.48, mats.sandChairB, true);

  // Torre de Salvavidas estilo Baja California (azul y blanca)
  const lfx = 952;
  const lfz = 116;
  const lfy = terrain.heightAt(lfx, lfz);
  for (const [ox, oz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
    addMesh(beachGroup, geos.cyl, mats.woodDark, 0.18, 3.0, 0.18, lfx + ox, lfy + 1.5, lfz + oz);
  }
  addMesh(beachGroup, geos.box, mats.woodLight, 3.4, 0.22, 3.4, lfx, lfy + 2.9, lfz);
  addMesh(beachGroup, geos.box, mats.white, 2.8, 2.2, 2.6, lfx, lfy + 4.1, lfz);
  addMesh(beachGroup, geos.box, mats.teal, 2.9, 0.55, 2.7, lfx, lfy + 3.4, lfz);
  addMesh(beachGroup, geos.box, mats.glass, 2.6, 0.85, 2.7, lfx, lfy + 4.45, lfz);
  addMesh(beachGroup, geos.pyramid, mats.navy, 3.6, 1.1, 3.6, lfx, lfy + 5.75, lfz);
  addSolid(lfx, lfy + 2.2, lfz, 1.6, 2.2, 1.6);

  // Tablas de surf clavadas en la arena + fogata playera con troncos
  const surfSpots = [
    [929, 106, mats.coral, 0.25],
    [931, 106.5, mats.sandChairA, -0.18],
    [1002, 107, mats.sandChairB, 0.2]
  ];
  for (const [sx, sz, sMat, tilt] of surfSpots) {
    const sy = terrain.heightAt(sx, sz);
    addMesh(beachGroup, geos.box, sMat, 0.62, 2.15, 0.08, sx, sy + 0.95, sz, 0.12, 0.4, tilt);
    addMesh(beachGroup, geos.box, mats.white, 0.14, 2.0, 0.1, sx, sy + 0.95, sz, 0.12, 0.4, tilt);
  }

  // Palmeras costeras inclinadas enmarcando Playa Hermosa
  const addCoastalPalm = (px, pz, leanDir) => {
    const py = terrain.heightAt(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const segs = 5;
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < segs; i++) {
      const nx = cx + Math.cos(leanDir) * 0.26 * (i + 1) * 0.45;
      const ny = cy + 1.15;
      const nz = cz + Math.sin(leanDir) * 0.26 * (i + 1) * 0.45;
      addMesh(pg, geos.cyl, mats.palmBark, 0.34 - i * 0.04, 1.25, 0.34 - i * 0.04, (cx + nx) * 0.5, (cy + ny) * 0.5, (cz + nz) * 0.5, 0.12 * Math.sin(leanDir), 0, -0.12 * Math.cos(leanDir));
      cx = nx; cy = ny; cz = nz;
    }
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2;
      addMesh(pg, geos.box, mats.palmLeaf, 0.65, 0.06, 2.8, cx + Math.cos(a) * 1.3, cy + 0.15, cz + Math.sin(a) * 1.3, 0.38, -a + Math.PI / 2, 0);
    }
    beachGroup.add(pg);
  };
  for (let x = 890; x <= 1048; x += 22) {
    addCoastalPalm(x, 126 + (x % 3) * 2.5, -Math.PI * 0.5 + ((x % 5) - 2) * 0.18);
  }

  // =========================================================================
  // 4. OLAS DE MAR REALES ANIMADAS Y AGUA TURQUESA EN PLAYA HERMOSA
  // =========================================================================
  const foamTex = makeWaveFoamTexture();

  // Manto de agua somera turquesa brillante cubriendo Playa Hermosa y Playa Blanca Campanilla
  const shallowGeo = new THREE.PlaneGeometry(326, 52, 1, 1);
  shallowGeo.rotateX(-Math.PI / 2);
  extraGeos.push(shallowGeo);
  const shallowMat = new THREE.MeshLambertMaterial({
    color: 0x2ec8cf,
    transparent: true,
    opacity: 0.44,
    depthWrite: false
  });
  extraMats.push(shallowMat);
  const shallowMesh = new THREE.Mesh(shallowGeo, shallowMat);
  shallowMesh.position.set(1032, 0.06, 75);
  shallowMesh.renderOrder = 2;
  shallowMesh.matrixAutoUpdate = false;
  shallowMesh.updateMatrix();
  beachGroup.add(shallowMesh);

  // Geometría curva de cresta de ola 3D (perfil de ola oceánica rompiendo hacia +Z)
  const makeWaveRidgeGeo = (width = 316) => {
    const segX = 36;
    const segZ = 6;
    const geo = new THREE.PlaneGeometry(width, 7.6, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i); // -3.8 (atrás) a +3.8 (frente que rompe)
      const u = (z + 3.8) / 7.6; // 0..1
      const arch = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const organicX = Math.sin(x * 0.05) * 0.18 + Math.cos(x * 0.11) * 0.10;
      pos.setY(i, Math.max(0, arch * 1.05 + organicX * arch));
    }
    geo.computeVertexNormals();
    extraGeos.push(geo);
    return geo;
  };

  const waveGeo = makeWaveRidgeGeo(316);
  const foamStripGeo = new THREE.PlaneGeometry(316, 4.2, 28, 1);
  foamStripGeo.rotateX(-Math.PI / 2);
  extraGeos.push(foamStripGeo);

  const washGeo = new THREE.PlaneGeometry(316, 9.2, 24, 1);
  washGeo.rotateX(-Math.PI / 2);
  extraGeos.push(washGeo);

  // 6 trenes de olas rodando del mar (z=38) hacia la arena (z=94) y rompiendo en espuma blanca
  const WAVE_COUNT = 6;
  for (let i = 0; i < WAVE_COUNT; i++) {
    const bodyMat = new THREE.MeshLambertMaterial({
      color: i % 2 === 0 ? 0x35b9cc : 0x22a6bd,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    const crestMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: foamTex || null,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    extraMats.push(bodyMat, crestMat);

    const waveGroup = new THREE.Group();
    const body = new THREE.Mesh(waveGeo, bodyMat);
    const crest = new THREE.Mesh(foamStripGeo, crestMat);
    crest.position.set(0, 0.68, 1.45);
    crest.rotation.x = 0.24;
    crest.renderOrder = 4;
    body.renderOrder = 3;
    waveGroup.add(body);
    waveGroup.add(crest);
    waveGroup.position.set(1032, 0.04, 42);
    beachGroup.add(waveGroup);

    animatedWaves.push({
      group: waveGroup,
      bodyMat,
      crestMat,
      crest,
      phase: i / WAVE_COUNT,
      xShift: (i % 2 ? 1 : -1) * 1.6
    });
  }

  // 3 sábanas de espuma que suben y se retiran sobre la arena mojada (z=90..102)
  for (let i = 0; i < 3; i++) {
    const washMat = new THREE.MeshBasicMaterial({
      color: 0xf4fdff,
      map: foamTex || null,
      transparent: true,
      opacity: 0.58,
      depthWrite: false
    });
    extraMats.push(washMat);
    const wash = new THREE.Mesh(washGeo, washMat);
    wash.position.set(1032, 0.24, 94);
    wash.rotation.x = -0.075;
    wash.renderOrder = 5;
    beachGroup.add(wash);
    animatedWash.push({ mesh: wash, mat: washMat, phase: i / 3 });
  }

  // =========================================================================
  // 5. PLAYA BLANCA CAMPANILLA (Campanario blanco, Tortugas marinas y Bañistas)
  // =========================================================================
  const campGroup = new THREE.Group();
  campGroup.name = 'playa_blanca_campanilla';
  root.add(campGroup);

  const animatedTurtles = [];
  const animatedBeachgoers = [];
  let campBell = null;

  // Pasarela de madera que conecta Playa Hermosa con Playa Blanca Campanilla
  addMesh(campGroup, geos.box, mats.woodLight, 26, 0.22, 3.6, 1064, terrain.heightAt(1064, 114) + 0.14, 114);

  // Mirador / Campanario icónico "BLANCA CAMPANILLA"
  const bellX = 1138;
  const bellZ = 125;
  const bellY = terrain.heightAt(bellX, bellZ);
  addMesh(campGroup, geos.cyl, mats.white, 4.6, 0.65, 4.6, bellX, bellY + 0.32, bellZ);
  addMesh(campGroup, geos.cyl, mats.white, 4.0, 0.45, 4.0, bellX, bellY + 0.85, bellZ);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    addMesh(campGroup, geos.cyl, mats.white, 0.30, 5.4, 0.30, bellX + Math.cos(a) * 2.45, bellY + 3.6, bellZ + Math.sin(a) * 2.45);
  }
  const domeMat = new THREE.MeshLambertMaterial({ color: 0x2cb7c4 });
  const bellBronzeMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.32, metalness: 0.72 });
  extraMats.push(domeMat, bellBronzeMat);
  addMesh(campGroup, geos.box, mats.white, 4.6, 0.55, 4.6, bellX, bellY + 6.3, bellZ);
  addMesh(campGroup, geos.pyramid, domeMat, 4.8, 2.3, 4.8, bellX, bellY + 7.65, bellZ);
  addMesh(campGroup, geos.cyl, bellBronzeMat, 0.18, 1.3, 0.18, bellX, bellY + 9.2, bellZ);
  // Campana colgando con balanceo suave
  const bellPivot = new THREE.Group();
  bellPivot.position.set(bellX, bellY + 6.0, bellZ);
  const bellBody = new THREE.Mesh(geos.cone, bellBronzeMat);
  bellBody.scale.set(1.15, 1.45, 1.15);
  bellBody.position.set(0, -1.05, 0);
  bellPivot.add(bellBody);
  campGroup.add(bellPivot);
  campBell = bellPivot;
  addSolid(bellX, bellY + 2.4, bellZ, 2.5, 2.4, 2.5);

  // Letrero "PLAYA BLANCA CAMPANILLA"
  const campSignTex = makeSignTexture('BLANCA CAMPANILLA', 'PLAYA · TORTUGAS Y OLAS', '#1e6e7d', '#fff6dc');
  const campSignMat = new THREE.MeshLambertMaterial({ map: campSignTex || null, color: 0xffffff });
  extraMats.push(campSignMat);
  const cArchX = 1114;
  const cArchZ = 128;
  const cArchY = terrain.heightAt(cArchX, cArchZ);
  for (const sx of [-4.2, 4.2]) {
    addMesh(campGroup, geos.cyl, mats.white, 0.34, 4.4, 0.34, cArchX + sx, cArchY + 2.2, cArchZ);
  }
  addMesh(campGroup, geos.box, campSignMat, 9.6, 1.75, 0.26, cArchX, cArchY + 4.55, cArchZ);

  // Palmeras y sombrillas playeras a rayas con toallas en Playa Blanca Campanilla
  for (let x = 1074; x <= 1176; x += 24) {
    addCoastalPalm(x, 125 + (x % 3) * 2.2, -Math.PI * 0.5 + ((x % 4) - 1.5) * 0.16);
  }
  const umbColors = [0xff6b6b, 0x22b8cf, 0xfcc419, 0xf06595, 0x51cf66];
  const towelColors = [0x3bc9db, 0xff8787, 0xffd43b, 0xda77f2, 0x69db7c];
  const umbSpots = [
    [1082, 108], [1096, 111], [1112, 107], [1128, 110], [1146, 108], [1164, 111]
  ];
  umbSpots.forEach(([ux, uz], idx) => {
    const uy = terrain.heightAt(ux, uz);
    const uMat = new THREE.MeshLambertMaterial({ color: umbColors[idx % umbColors.length] });
    const tMat = new THREE.MeshLambertMaterial({ color: towelColors[idx % towelColors.length] });
    extraMats.push(uMat, tMat);
    addMesh(campGroup, geos.cyl, mats.woodLight, 0.08, 2.55, 0.08, ux, uy + 1.25, uz, 0.08, 0, -0.06);
    addMesh(campGroup, geos.cone, uMat, 3.6, 0.85, 3.6, ux - 0.08, uy + 2.55, uz + 0.1, 0.08, 0, -0.06);
    // Toalla extendida sobre la arena
    addMesh(campGroup, geos.box, tMat, 1.05, 0.06, 2.05, ux + 0.9, uy + 0.05, uz + 0.2, 0, 0.12 * (idx % 2 ? 1 : -1), 0);
  });

  // Constructor de Tortuga Marina low-poly animada (caparazón con placas, cabeza y 4 aletas)
  const turtleShellMat = new THREE.MeshLambertMaterial({ color: 0x3b6e4c });
  const turtleScuteMat = new THREE.MeshLambertMaterial({ color: 0x224432 });
  const turtleSkinMat = new THREE.MeshLambertMaterial({ color: 0x6f9968 });
  const turtleBellyMat = new THREE.MeshLambertMaterial({ color: 0xd9cfa8 });
  const turtleShellGeo = new THREE.SphereGeometry(0.52, 9, 7);
  turtleShellGeo.scale(0.86, 0.42, 1.12);
  const turtleFlipperGeo = new THREE.BoxGeometry(0.46, 0.06, 0.18);
  const turtleHeadGeo = new THREE.SphereGeometry(0.16, 7, 6);
  turtleHeadGeo.scale(0.95, 0.82, 1.22);
  extraMats.push(turtleShellMat, turtleScuteMat, turtleSkinMat, turtleBellyMat);
  extraGeos.push(turtleShellGeo, turtleFlipperGeo, turtleHeadGeo);

  const spawnSeaTurtle = (tx, tz, scale, yaw, speed, phase, isWater) => {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(turtleShellGeo, turtleShellMat);
    shell.position.y = 0.18;
    g.add(shell);
    const belly = new THREE.Mesh(turtleShellGeo, turtleBellyMat);
    belly.scale.set(0.88, 0.45, 0.90);
    belly.position.y = 0.09;
    g.add(belly);
    // Placas oscuras sobre el caparazón
    for (const [ox, oz] of [[0, 0], [0, 0.28], [0, -0.26], [0.22, 0.08], [-0.22, 0.08]]) {
      const scute = new THREE.Mesh(geos.cyl, turtleScuteMat);
      scute.scale.set(0.24, 0.08, 0.22);
      scute.position.set(ox, 0.36, oz);
      g.add(scute);
    }
    const head = new THREE.Mesh(turtleHeadGeo, turtleSkinMat);
    head.position.set(0, 0.18, 0.62);
    g.add(head);
    const flippers = [];
    for (const [sx, sz, fl] of [[-1, 0.24, 0.46], [1, 0.24, 0.46], [-1, -0.32, 0.34], [1, -0.32, 0.34]]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.34, 0.12, sz);
      const mesh = new THREE.Mesh(turtleFlipperGeo, turtleSkinMat);
      mesh.position.set(sx * 0.20, 0, 0);
      mesh.scale.x = fl / 0.46;
      pivot.add(mesh);
      g.add(pivot);
      flippers.push({ pivot, side: sx, isFront: sz > 0 });
    }
    g.scale.setScalar(scale);
    g.position.set(tx, isWater ? 0.05 : terrain.heightAt(tx, tz) + 0.04, tz);
    g.rotation.y = yaw;
    campGroup.add(g);
    animatedTurtles.push({ group: g, head, flippers, baseX: tx, baseZ: tz, speed, phase, isWater, yaw });
  };

  // 7 tortugas marinas cerca de las olas de Playa Blanca Campanilla y Playa Hermosa
  const turtleSpecs = [
    [1078, 92, 1.05, 0.2, 0.65, 0.0, true],
    [1094, 96, 0.92, -0.4, 0.38, 1.1, false],
    [1110, 90, 1.18, 0.15, 0.72, 2.2, true],
    [1126, 95, 0.85, 0.35, 0.32, 3.0, false],
    [1144, 89, 1.10, -0.25, 0.68, 4.1, true],
    [1160, 97, 0.95, 0.1, 0.36, 5.2, false],
    [1018, 92, 1.02, -0.2, 0.60, 1.7, true]
  ];
  for (const spec of turtleSpecs) spawnSeaTurtle(...spec);

  // Constructor de bañistas / visitantes vestidos conforme a la playa (0 texturas PNG = alto FPS)
  const bHeadGeo = new THREE.SphereGeometry(0.145, 9, 8);
  const bTorsoGeo = new THREE.CylinderGeometry(0.17, 0.14, 0.50, 9);
  const bLimbGeo = new THREE.CylinderGeometry(0.058, 0.048, 0.52, 7);
  const bHatBrimGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.035, 10);
  const bHatCrownGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.13, 10);
  const bDressGeo = new THREE.ConeGeometry(0.28, 0.42, 10);
  extraGeos.push(bHeadGeo, bTorsoGeo, bLimbGeo, bHatBrimGeo, bHatCrownGeo, bDressGeo);

  const skinTones = [0xf2d3b3, 0xe4b28a, 0xd49a6a, 0xc48558];
  const beachOutfits = [
    { sex: 'f', swim: 0xff6b81, dress: null,     hat: true,  mode: 'wave' },
    { sex: 'm', swim: 0x1e90ff, shirt: 0xfff3d6, hat: false, mode: 'walk' },
    { sex: 'f', swim: 0x2ec4b6, dress: 0xfff8e7, hat: true,  mode: 'sun' },
    { sex: 'm', swim: 0xff9f43, shirt: null,     hat: false, mode: 'wave' },
    { sex: 'f', swim: 0x9b59b6, dress: null,     hat: true,  mode: 'walk' },
    { sex: 'm', swim: 0x20bf6b, shirt: 0x45aaf2, hat: true,  mode: 'sun' },
    { sex: 'f', swim: 0xffd32a, dress: 0xff6b81, hat: true,  mode: 'wave' },
    { sex: 'm', swim: 0xeb3b5a, shirt: null,     hat: false, mode: 'sun' },
    { sex: 'f', swim: 0x48dbfb, dress: null,     hat: false, mode: 'walk' },
    { sex: 'm', swim: 0x576574, shirt: 0xf8f9fa, hat: true,  mode: 'wave' }
  ];
  const hairTones = [0x1c1410, 0x3b2416, 0x6e4826, 0xa87a3c, 0x8f2d24];

  const spawnBeachgoer = (bx, bz, idx, rotY = 0) => {
    const o = beachOutfits[idx % beachOutfits.length];
    const skinM = new THREE.MeshLambertMaterial({ color: skinTones[idx % skinTones.length] });
    const swimM = new THREE.MeshLambertMaterial({ color: o.swim });
    const hairM = new THREE.MeshLambertMaterial({ color: hairTones[idx % hairTones.length] });
    extraMats.push(skinM, swimM, hairM);
    let topM = o.sex === 'f' ? swimM : skinM;
    if (o.shirt != null) {
      topM = new THREE.MeshLambertMaterial({ color: o.shirt });
      extraMats.push(topM);
    }

    const g = new THREE.Group();
    const torso = new THREE.Mesh(bTorsoGeo, topM);
    torso.position.y = 1.06;
    g.add(torso);
    // Short / traje de baño inferior
    const shorts = new THREE.Mesh(bTorsoGeo, swimM);
    shorts.scale.set(1.04, 0.44, 1.02);
    shorts.position.y = 0.78;
    g.add(shorts);
    if (o.dress != null) {
      const dm = new THREE.MeshLambertMaterial({ color: o.dress });
      extraMats.push(dm);
      const skirt = new THREE.Mesh(bDressGeo, dm);
      skirt.position.y = 0.66;
      g.add(skirt);
    }
    const head = new THREE.Mesh(bHeadGeo, skinM);
    head.position.y = 1.48;
    g.add(head);
    const hair = new THREE.Mesh(bHeadGeo, hairM);
    hair.scale.set(1.05, 0.92, 1.05);
    hair.position.set(0, 1.52, -0.02);
    g.add(hair);
    if (o.hat) {
      const brim = new THREE.Mesh(bHatBrimGeo, mats.thatch);
      brim.position.set(0, 1.58, 0);
      const crown = new THREE.Mesh(bHatCrownGeo, mats.thatch);
      crown.position.set(0, 1.64, 0);
      g.add(brim, crown);
    }
    const armL = new THREE.Mesh(bLimbGeo, skinM);
    const armR = new THREE.Mesh(bLimbGeo, skinM);
    armL.position.set(-0.23, 1.04, 0);
    armR.position.set(0.23, 1.04, 0);
    const legL = new THREE.Mesh(bLimbGeo, skinM);
    const legR = new THREE.Mesh(bLimbGeo, skinM);
    legL.position.set(-0.095, 0.46, 0);
    legR.position.set(0.095, 0.46, 0);
    g.add(armL, armR, legL, legR);

    const by = terrain.heightAt(bx, bz);
    if (o.mode === 'sun') {
      g.position.set(bx, by + 0.16, bz);
      g.rotation.set(-Math.PI * 0.48, rotY, 0);
    } else {
      g.position.set(bx, by, bz);
      g.rotation.y = rotY;
    }
    campGroup.add(g);
    animatedBeachgoers.push({ group: g, armL, armR, legL, legR, mode: o.mode, baseX: bx, baseZ: bz, phase: idx * 0.9 });
  };

  const peopleSpots = [
    [1086, 98, 0, Math.PI],          // saludando junto a las olas
    [1102, 102, 1, Math.PI * 0.5],   // caminando por la arena
    [1082.9, 108.2, 2, 0.12],        // tomando el sol en toalla
    [1118, 97, 3, Math.PI],          // mirando tortugas en la orilla
    [1132, 103, 4, -Math.PI * 0.5],  // paseando
    [1112.9, 107.2, 5, -0.12],       // tomando el sol
    [1152, 98, 6, Math.PI],          // saludando en la espuma
    [1146.9, 108.2, 7, 0.12],        // tomando el sol
    [1168, 102, 8, Math.PI * 0.5],   // caminando
    [1030, 100, 9, Math.PI]          // Playa Hermosa junto a las olas
  ];
  peopleSpots.forEach(([px, pz, idx, ry]) => spawnBeachgoer(px, pz, idx, ry));

  function getNearestBoat(px, pz, maxDist = 11.0) {
    let best = null;
    let bestD = maxDist;
    for (const b of animatedBoats) {
      const d = Math.hypot(px - b.x, pz - b.z);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  function isNearCruiseDoor(px, pz, py) {
    return Math.hypot(px - 824, pz - (-17.5)) < 4.8 && Math.abs((py || 8.95) - 8.95) < 3.6;
  }

  // ---------- ANIMACIÓN FLUIDA CON CULLING POR DISTANCIA ----------
  let time = 0;
  function update(dt, focus, pilotInput = null) {
    if (focus && Number.isFinite(focus.x) && Number.isFinite(focus.z)) {
      if (Math.hypot(focus.x - 940, focus.z - 60) > 560) return;
    }
    time += dt;

    // 0) Crucero Carnival Paradise con cabeceo oceánico suave
    if (cruiseGroup) {
      cruiseGroup.position.y = 0.08 + Math.sin(time * 0.72) * 0.18;
      cruiseGroup.rotation.z = Math.sin(time * 0.48) * 0.008;
    }

    // 1) Barcos con oleaje + motorización real cuando el jugador pilota uno
    for (let i = 0; i < animatedBoats.length; i++) {
      const b = animatedBoats[i];
      if (b.piloted && pilotInput) {
        const throttle = (pilotInput.forward ? 1 : 0) - (pilotInput.back ? 1 : 0);
        const steer = (pilotInput.left ? 1 : 0) - (pilotInput.right ? 1 : 0);
        if (throttle !== 0) {
          b.speed += throttle * b.accel * dt;
        } else {
          b.speed *= Math.max(0, 1 - dt * 1.5);
        }
        b.speed = Math.max(-b.maxSpeed * 0.45, Math.min(b.maxSpeed, b.speed));
        if (Math.abs(steer) > 0.01) {
          b.ry += steer * b.turnRate * dt * (b.speed >= -0.5 ? 1 : -1);
        }
        const nx = b.x + Math.sin(b.ry) * b.speed * dt;
        const nz = b.z + Math.cos(b.ry) * b.speed * dt;
        const gy = terrain && terrain.heightAt ? terrain.heightAt(nx, nz) : -1;
        if (gy < 0.25) {
          b.x = nx;
          b.z = nz;
        } else {
          b.speed *= -0.25;
        }
        const t = time * 1.9 + b.phase;
        b.group.position.set(b.x, b.baseY + Math.sin(t) * (b.bobAmp * 0.65), b.z);
        b.group.rotation.y = b.ry;
        b.group.rotation.z = Math.sin(t * 0.8) * b.rollAmp * 0.5 - steer * Math.min(1, Math.abs(b.speed) / b.maxSpeed) * 0.085;
      } else {
        const t = time * 1.35 + b.phase;
        b.group.position.y = b.baseY + Math.sin(t) * b.bobAmp;
        b.group.rotation.z = Math.sin(t * 0.9 + 0.6) * b.rollAmp;
        b.group.rotation.x = Math.cos(t * 0.72) * (b.rollAmp * 0.55);
      }
    }

    // 2) Olas oceánicas rodando hacia Playa Hermosa y Playa Blanca Campanilla
    const cycleSpeed = 0.095;
    for (let i = 0; i < animatedWaves.length; i++) {
      const w = animatedWaves[i];
      const u = (time * cycleSpeed + w.phase) % 1; // 0 = mar adentro, 1 = orilla
      const z = 38 + u * 56; // 38 -> 94
      const heightScale = Math.sin(Math.pow(u, 0.8) * Math.PI) * (0.58 + u * 0.72);
      const fadeIn = Math.min(1, u * 5);
      const fadeOut = Math.min(1, (1 - u) * 5.2);
      const alpha = fadeIn * fadeOut;

      w.group.position.set(1032 + Math.sin(time * 0.4 + i) * w.xShift, 0.03, z);
      w.group.scale.set(1, Math.max(0.08, heightScale), 0.75 + (1 - u) * 0.45);
      w.bodyMat.opacity = 0.74 * alpha;
      const foamStrength = Math.max(0, Math.min(1, (u - 0.34) * 2.1)) * fadeOut;
      w.crestMat.opacity = 0.94 * foamStrength;
      w.crest.position.y = 0.56 + heightScale * 0.22;
    }

    // 3) Espuma de orilla subiendo y retirándose sobre la arena húmeda
    for (let i = 0; i < animatedWash.length; i++) {
      const sw = animatedWash[i];
      const u = (time * 0.16 + sw.phase) % 1;
      const surge = Math.sin(u * Math.PI);
      const z = 91.2 + surge * 8.4;
      const y = 0.12 + surge * 0.48;
      sw.mesh.position.set(1032, y, z);
      sw.mat.opacity = Math.sin(u * Math.PI) * 0.65;
    }

    // 3b) Campana de Blanca Campanilla meciéndose suavemente con la brisa marina
    if (campBell) {
      campBell.rotation.z = Math.sin(time * 1.4) * 0.14;
    }

    // 3c) Tortugas marinas nadando y avanzando cerca de las olas
    for (let i = 0; i < animatedTurtles.length; i++) {
      const t = animatedTurtles[i];
      const s = time * t.speed + t.phase;
      const dx = Math.sin(s * 0.55) * (t.isWater ? 4.2 : 1.6);
      const dz = Math.cos(s * 0.42) * (t.isWater ? 1.8 : 0.75);
      const nx = t.baseX + dx;
      const nz = t.baseZ + dz;
      t.group.position.x = nx;
      t.group.position.z = nz;
      if (t.isWater) {
        t.group.position.y = 0.06 + Math.sin(time * 2.1 + t.phase) * 0.12;
        t.group.rotation.x = Math.cos(time * 1.8 + t.phase) * 0.08;
      } else {
        t.group.position.y = terrain.heightAt(nx, nz) + 0.04;
      }
      t.head.position.y = 0.18 + Math.sin(time * 1.9 + t.phase) * 0.035;
      for (const fl of t.flippers) {
        const beat = Math.sin(time * (fl.isFront ? 3.2 : 2.1) + t.phase + (fl.isFront ? 0 : 1.4));
        fl.pivot.rotation.y = fl.side * beat * 0.42;
        fl.pivot.rotation.z = fl.side * Math.cos(time * 2.6 + t.phase) * (t.isWater ? 0.24 : 0.06);
      }
    }

    // 3d) Bañistas animados (saludando en la espuma, caminando y descansando en toallas)
    for (let i = 0; i < animatedBeachgoers.length; i++) {
      const b = animatedBeachgoers[i];
      const w = time * 2.2 + b.phase;
      if (b.mode === 'wave') {
        b.armR.rotation.x = -2.4;
        b.armR.rotation.z = -0.35 + Math.sin(w * 2.1) * 0.26;
        b.armL.rotation.x = Math.sin(w * 0.8) * 0.12;
      } else if (b.mode === 'walk') {
        const walkX = Math.sin(time * 0.35 + b.phase) * 3.8;
        const dir = Math.cos(time * 0.35 + b.phase) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        b.group.position.x = b.baseX + walkX;
        b.group.position.y = terrain.heightAt(b.group.position.x, b.baseZ);
        b.group.rotation.y = dir;
        const step = Math.sin(w * 2.0) * 0.36;
        b.legL.rotation.x = step;
        b.legR.rotation.x = -step;
        b.armL.rotation.x = -step * 0.7;
        b.armR.rotation.x = step * 0.7;
      }
    }

    // 4) Faro portuario y bandera monumental
    if (beaconMesh) {
      const pulse = 0.85 + Math.sin(time * 3.2) * 0.25;
      beaconMesh.scale.setScalar(pulse);
    }
    if (flagMesh) {
      flagMesh.rotation.y = Math.sin(time * 2.1) * 0.18;
    }
  }

  function dispose() {
    scene.remove(root);
    for (const g of Object.values(geos)) g.dispose();
    for (const g of extraGeos) g.dispose();
    for (const m of Object.values(mats)) m.dispose();
    for (const m of extraMats) m.dispose();
    if (foamTex) foamTex.dispose();
    if (pierSignTex) pierSignTex.dispose();
    if (beachSignTex) beachSignTex.dispose();
    if (world && world.staticPlatforms) {
      world.staticPlatforms = world.staticPlatforms.filter((p) => p.chunkKey !== 'ensenarua_coast');
    }
    if (world && world.staticColliders) {
      for (const c of addedColliders) {
        const idx = world.staticColliders.indexOf(c);
        if (idx >= 0) world.staticColliders.splice(idx, 1);
      }
    }
  }

  return {
    group: root,
    spots: ENSENARUA_COAST_SPOTS,
    boats: animatedBoats,
    getNearestBoat,
    isNearCruiseDoor,
    boatCount: animatedBoats.length,
    waveCount: animatedWaves.length,
    update,
    dispose
  };
}
