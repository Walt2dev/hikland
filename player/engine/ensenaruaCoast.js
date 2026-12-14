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
  // Playa Hermosa: x en [874, 1066], transición suave de tierra (+3m en z=132) al mar (-2.6m en z=64)
  if (x >= 870 && x <= 1072 && z >= 58 && z <= 136) {
    const edgeX = Math.min(1, Math.min((x - 870) / 14, (1072 - x) / 14));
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
  // Arena dorada y arena húmeda en Playa Hermosa
  if (x >= 874 && x <= 1068 && z >= 68 && z <= 134) {
    if (y < 0.08) return '#7db8b6';
    if (y < 0.55) return '#c2a777'; // arena mojada donde rompen las olas
    if (y < 2.75) return '#ecd7a6'; // arena dorada seca para palapas
    return '#e2cb98';
  }
  // Explanada clara del malecón de Ensenarua
  if (x >= 726 && x <= 872 && z >= 96 && z <= 118) {
    return '#c6beae';
  }
  return null;
}

export const ENSENARUA_COAST_SPOTS = {
  pier: { x: 795, z: 96, name: 'Muelle de Ensenarua · Barcos' },
  beach: { x: 965, z: 112, name: 'Playa Hermosa · Palapas y Olas' }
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

  const addWalkRect = (cx, cz, halfW, halfD, y, maxRise = 2.6) => {
    if (!world || !world.staticPlatforms) return;
    const r = Math.max(3.5, Math.min(halfW, halfD) * 0.9);
    const stepX = Math.max(3.5, r * 1.15);
    const stepZ = Math.max(3.5, r * 1.15);
    for (let x = cx - halfW + r * 0.4; x <= cx + halfW - r * 0.4 + 0.1; x += stepX) {
      for (let z = cz - halfD + r * 0.4; z <= cz + halfD - r * 0.4 + 0.1; z += stepZ) {
        const p = { x, z, r, y, maxRise, chunkKey: 'ensenarua_coast' };
        world.staticPlatforms.push(p);
        addedPlatforms.push(p);
      }
    }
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
  // 2. FLOTA DE BARCOS EN EL MUELLE DE ENSENARUA (Animados con el oleaje)
  // =========================================================================
  const registerBoat = (group, x, z, ry, bobAmp = 0.12, rollAmp = 0.045) => {
    group.position.set(x, 0.05, z);
    group.rotation.y = ry;
    root.add(group);
    animatedBoats.push({
      group,
      baseY: 0.05,
      baseRy: ry,
      phase: (x * 0.17 + z * 0.23) % (Math.PI * 2),
      bobAmp,
      rollAmp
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

  // Colocar los 10 barcos atracados en los espigones y la bahía de Ensenarua
  registerBoat(createTrawler(), 776, 44, Math.PI * 0.5, 0.11, 0.038);
  registerBoat(createYacht(mats.navy), 815, 44, -Math.PI * 0.5, 0.10, 0.036);
  registerBoat(createYacht(mats.teal), 816, 62, -Math.PI * 0.5, 0.10, 0.034);
  registerBoat(createSailboat(mats.white, mats.navy), 776, 64, Math.PI * 0.5, 0.13, 0.052);
  registerBoat(createSailboat(mats.navy, mats.gold), 778, 82, Math.PI * 0.5, 0.12, 0.048);
  registerBoat(createSailboat(mats.white, mats.coral), 842, 30, -0.55, 0.16, 0.06);
  registerBoat(createPanga(mats.teal), 813, 81, -Math.PI * 0.5, 0.14, 0.055);
  registerBoat(createPanga(mats.coral), 813, 87, -Math.PI * 0.5, 0.14, 0.058);
  registerBoat(createPanga(mats.navy), 781, 88, Math.PI * 0.5, 0.13, 0.052);
  registerBoat(createCatamaran(), 760, 26, 0.42, 0.11, 0.032);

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

  // Manto de agua somera turquesa brillante junto a la playa
  const shallowGeo = new THREE.PlaneGeometry(196, 48, 1, 1);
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
  shallowMesh.position.set(970, 0.06, 76);
  shallowMesh.renderOrder = 2;
  shallowMesh.matrixAutoUpdate = false;
  shallowMesh.updateMatrix();
  beachGroup.add(shallowMesh);

  // Geometría curva de cresta de ola 3D (perfil de ola oceánica rompiendo hacia +Z)
  const makeWaveRidgeGeo = (width = 186) => {
    const segX = 24;
    const segZ = 6;
    const geo = new THREE.PlaneGeometry(width, 7.2, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i); // -3.6 (atrás) a +3.6 (frente que rompe)
      const u = (z + 3.6) / 7.2; // 0..1
      // Perfil asimétrico de ola: sube suavemente atrás y cae pronunciada al frente
      const arch = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const organicX = Math.sin(x * 0.06) * 0.16 + Math.cos(x * 0.13) * 0.09;
      pos.setY(i, Math.max(0, arch * 0.95 + organicX * arch));
    }
    geo.computeVertexNormals();
    extraGeos.push(geo);
    return geo;
  };

  const waveGeo = makeWaveRidgeGeo(188);
  const foamStripGeo = new THREE.PlaneGeometry(188, 3.8, 18, 1);
  foamStripGeo.rotateX(-Math.PI / 2);
  extraGeos.push(foamStripGeo);

  const washGeo = new THREE.PlaneGeometry(188, 8.5, 16, 1);
  washGeo.rotateX(-Math.PI / 2);
  extraGeos.push(washGeo);

  // 5 trenes de olas que viajan del mar (z=40) hacia la arena (z=93) y rompen con espuma
  const WAVE_COUNT = 5;
  for (let i = 0; i < WAVE_COUNT; i++) {
    const bodyMat = new THREE.MeshLambertMaterial({
      color: 0x35b9cc,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    const crestMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: foamTex || null,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    extraMats.push(bodyMat, crestMat);

    const waveGroup = new THREE.Group();
    const body = new THREE.Mesh(waveGeo, bodyMat);
    const crest = new THREE.Mesh(foamStripGeo, crestMat);
    crest.position.set(0, 0.62, 1.35);
    crest.rotation.x = 0.22;
    crest.renderOrder = 4;
    body.renderOrder = 3;
    waveGroup.add(body);
    waveGroup.add(crest);
    waveGroup.position.set(970, 0.04, 45);
    beachGroup.add(waveGroup);

    animatedWaves.push({
      group: waveGroup,
      bodyMat,
      crestMat,
      crest,
      phase: i / WAVE_COUNT,
      xShift: (i % 2 ? 1 : -1) * 1.4
    });
  }

  // 2 sábanas de espuma que suben y se retiran sobre la arena mojada (z=90..101)
  for (let i = 0; i < 2; i++) {
    const washMat = new THREE.MeshBasicMaterial({
      color: 0xf4fdff,
      map: foamTex || null,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    extraMats.push(washMat);
    const wash = new THREE.Mesh(washGeo, washMat);
    wash.position.set(970, 0.24, 94);
    wash.rotation.x = -0.075; // sigue la inclinación suave de la arena
    wash.renderOrder = 5;
    beachGroup.add(wash);
    animatedWash.push({ mesh: wash, mat: washMat, phase: i * 0.5 });
  }

  // ---------- ANIMACIÓN FLUIDA CON CULLING POR DISTANCIA ----------
  let time = 0;
  function update(dt, focus) {
    if (focus && Number.isFinite(focus.x) && Number.isFinite(focus.z)) {
      if (Math.hypot(focus.x - 900, focus.z - 95) > 380) return;
    }
    time += dt;

    // 1) Barcos meciéndose suavemente en el puerto
    for (let i = 0; i < animatedBoats.length; i++) {
      const b = animatedBoats[i];
      const t = time * 1.35 + b.phase;
      b.group.position.y = b.baseY + Math.sin(t) * b.bobAmp;
      b.group.rotation.z = Math.sin(t * 0.9 + 0.6) * b.rollAmp;
      b.group.rotation.x = Math.cos(t * 0.72) * (b.rollAmp * 0.55);
    }

    // 2) Olas oceánicas rodando hacia Playa Hermosa y rompiendo en espuma blanca
    const cycleSpeed = 0.095;
    for (let i = 0; i < animatedWaves.length; i++) {
      const w = animatedWaves[i];
      const u = (time * cycleSpeed + w.phase) % 1; // 0 = mar adentro, 1 = orilla
      const z = 40 + u * 54; // 40 -> 94
      // Crece al entrar en zona somera y se aplana al romper
      const heightScale = Math.sin(Math.pow(u, 0.8) * Math.PI) * (0.55 + u * 0.65);
      const fadeIn = Math.min(1, u * 5);
      const fadeOut = Math.min(1, (1 - u) * 5.5);
      const alpha = fadeIn * fadeOut;

      w.group.position.set(970 + Math.sin(time * 0.4 + i) * w.xShift, 0.03, z);
      w.group.scale.set(1, Math.max(0.08, heightScale), 0.75 + (1 - u) * 0.45);
      w.bodyMat.opacity = 0.72 * alpha;
      // La espuma blanca se intensifica justo al acercarse y romper (u > 0.52)
      const foamStrength = Math.max(0, Math.min(1, (u - 0.35) * 2.0)) * fadeOut;
      w.crestMat.opacity = 0.92 * foamStrength;
      w.crest.position.y = 0.52 + heightScale * 0.2;
    }

    // 3) Espuma de orilla subiendo y retirándose sobre la arena húmeda
    for (let i = 0; i < animatedWash.length; i++) {
      const sw = animatedWash[i];
      const u = (time * 0.16 + sw.phase) % 1;
      const surge = Math.sin(u * Math.PI);
      const z = 91.5 + surge * 7.8;
      const y = 0.12 + surge * 0.46;
      sw.mesh.position.set(970, y, z);
      sw.mat.opacity = Math.sin(u * Math.PI) * 0.62;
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
    boatCount: animatedBoats.length,
    waveCount: animatedWaves.length,
    update,
    dispose
  };
}
