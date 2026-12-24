// nahual.js - Modo Cyprex: transformaciones de noche en perro, gato o aguila.
// Modelos low-poly procedurales con texturas alebrije neon (rosa, azul,
// amarillo, rojo, morado y verde brillante).

import * as THREE from 'three';

export const NAHUAL_FORMS = ['perro', 'gato', 'aguila'];

export const NAHUAL_INFO = {
  perro: { name: 'Perro', icon: '🐕', speed: 1.25, jump: 1.55, jumpForward: 1.45, radius: 0.42 },
  gato: { name: 'Gato', icon: '🐈', speed: 1.6, jump: 1.3, radius: 0.3 },
  aguila: { name: 'Aguila', icon: '🦅', speed: 1.5, jump: 1.6, radius: 0.5, fly: true }
};

const ALEBRIJE_COLORS = [
  '#ff2ec4', // rosa neon
  '#00d4ff', // azul neon
  '#ffe600', // amarillo neon
  '#ff2b2b', // rojo neon
  '#a020ff', // morado neon
  '#39ff14'  // verde brillante
];

// CanvasTexture procedural estilo alebrije: fondo oscuro con remolinos,
// puntos y rayas en colores neon. Sirve como map y emissiveMap.
export function makeAlebrijeTexture(seed = 1) {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0a0616';
  ctx.fillRect(0, 0, size, size);

  const rand = (() => {
    let s = (Number(seed) || 1) * 9301 + 49297;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  })();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Remolinos
  for (let i = 0; i < 26; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 44;
    ctx.strokeStyle = ALEBRIJE_COLORS[Math.floor(rand() * ALEBRIJE_COLORS.length)];
    ctx.lineWidth = 3 + rand() * 6;
    ctx.globalAlpha = 0.55 + rand() * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r, rand() * Math.PI * 2, rand() * Math.PI * 2 + Math.PI * (1.2 + rand() * 2.4));
    ctx.stroke();
  }

  // Puntos
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 6;
    ctx.fillStyle = ALEBRIJE_COLORS[Math.floor(rand() * ALEBRIJE_COLORS.length)];
    ctx.globalAlpha = 0.5 + rand() * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rayas diagonales
  for (let i = 0; i < 14; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.strokeStyle = ALEBRIJE_COLORS[Math.floor(rand() * ALEBRIJE_COLORS.length)];
    ctx.lineWidth = 4 + rand() * 5;
    ctx.globalAlpha = 0.45 + rand() * 0.4;
    ctx.beginPath();
    const len = 24 + rand() * 60;
    const ang = rand() * Math.PI;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function neonMat(texture, emissiveIntensity = 1.35) {
  return new THREE.MeshStandardMaterial({
    map: texture || undefined,
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveMap: texture || undefined,
    emissiveIntensity,
    roughness: 0.55,
    metalness: 0.12
  });
}

function lerpAngle(current, target, t) {
  return current + (target - current) * Math.min(1, t);
}

function disposeNode(node) {
  if (node.geometry && !(node.geometry.userData && node.geometry.userData.shared)) node.geometry.dispose();
  if (node.material) {
    if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
    else node.material.dispose();
  }
}

// 8 variantes alebrije mexicanas para Miztli (comparten la geometría base del gato low-poly).
export const MIZTLI_ALEBRIJE_VARIANTS = [
  { id: 'oaxaca', name: 'Oaxaca', base: 0x00e5d4, accent: 0xff3ea5, phase: 0.0 },
  { id: 'cempasuchil', name: 'Cempasúchil', base: 0xff9f1c, accent: 0x9b5de5, phase: 0.79 },
  { id: 'quetzal', name: 'Quetzal', base: 0x10d48e, accent: 0x38bdf8, phase: 1.57 },
  { id: 'jaguar', name: 'Jaguar', base: 0xffbe0b, accent: 0xfb5607, phase: 2.36 },
  { id: 'talavera', name: 'Talavera', base: 0x3a86ff, accent: 0xf4f1de, phase: 3.14 },
  { id: 'bugambilia', name: 'Bugambilia', base: 0xff006e, accent: 0x8338ec, phase: 3.93 },
  { id: 'copal', name: 'Copal', base: 0xc084fc, accent: 0x5eead4, phase: 4.71 },
  { id: 'obsidiana', name: 'Obsidiana', base: 0x64dfdf, accent: 0x7400b8, phase: 5.50 }
];

let _sharedGatoGeos = null;
function getSharedGatoGeometries() {
  if (_sharedGatoGeos) return _sharedGatoGeos;
  const mark = (g) => { g.userData.shared = true; return g; };
  // Geometrías Low-Poly Pop 3D compartidas por las 8 variantes alebrije (cero duplicación de buffers).
  const body = new THREE.SphereGeometry(0.24, 10, 8);
  body.scale(0.88, 0.72, 1.56);
  const head = new THREE.SphereGeometry(0.185, 10, 8);
  head.scale(1.12, 0.96, 1.02);
  const ear = new THREE.ConeGeometry(0.068, 0.165, 4);
  const innerEar = new THREE.ConeGeometry(0.036, 0.10, 4);
  const eye = new THREE.SphereGeometry(0.036, 8, 6);
  eye.scale(0.95, 1.15, 0.45);
  const catchlight = new THREE.SphereGeometry(0.012, 6, 5);
  const nose = new THREE.ConeGeometry(0.022, 0.026, 3);
  nose.rotateX(Math.PI * 0.5);
  const tailSeg = new THREE.CylinderGeometry(0.028, 0.038, 0.24, 6);
  tailSeg.rotateX(Math.PI * 0.42);
  const leg = new THREE.CylinderGeometry(0.044, 0.034, 0.30, 6);
  const paw = new THREE.SphereGeometry(0.042, 7, 5);
  paw.scale(1.0, 0.62, 1.22);
  _sharedGatoGeos = {
    body: mark(body),
    head: mark(head),
    ear: mark(ear),
    innerEar: mark(innerEar),
    eye: mark(eye),
    catchlight: mark(catchlight),
    nose: mark(nose),
    tail: mark(tailSeg),
    leg: mark(leg),
    paw: mark(paw)
  };
  return _sharedGatoGeos;
}

export function resolveMiztliVariant(variant = 0) {
  if (typeof variant === 'string') {
    const found = MIZTLI_ALEBRIJE_VARIANTS.find((v) => v.id === variant);
    if (found) return found;
  }
  const idx = Math.abs(Math.floor(Number(variant) || 0)) % MIZTLI_ALEBRIJE_VARIANTS.length;
  return MIZTLI_ALEBRIJE_VARIANTS[idx];
}

function finishGroup(group) {
  group.traverse(child => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });
  return group;
}

// ---------- PERRO ----------
function buildPerro(mat) {
  const group = new THREE.Group();
  group.name = 'nahual_perro';
  const motionRoot = new THREE.Group();
  group.add(motionRoot);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 1.02), mat);
  body.position.y = 0.62;
  motionRoot.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.34), mat);
  head.position.set(0, 0.82, 0.58);
  motionRoot.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.22), mat);
  snout.position.set(0, 0.78, 0.86);
  motionRoot.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }));
  nose.position.set(0, 0.8, 0.98);
  motionRoot.add(nose);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), mat);
    ear.position.set(s * 0.13, 1.06, 0.54);
    ear.rotation.z = s * 0.25;
    motionRoot.add(ear);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.68, -0.54);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), mat);
  tailMesh.position.z = -0.2;
  tail.add(tailMesh);
  motionRoot.add(tail);

  const legs = [];
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.21, 0.46, f * 0.34);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.12), mat);
      leg.position.y = -0.23;
      pivot.add(leg);
      motionRoot.add(pivot);
      legs.push(pivot);
    }
  }

  finishGroup(group);

  let phase = 0;
  let time = 0;
  return {
    group,
    update: (dt, motion = {}) => {
      time += dt;
      const state = motion.state || 'idle';
      const speed = motion.speed || 0;
      phase += speed * dt * 3.1;

      let bob = 0;
      let legSwing = 0;
      if (state === 'walk') {
        legSwing = Math.sin(phase) * 0.5;
        bob = Math.abs(Math.sin(phase)) * 0.05;
      } else if (state === 'run') {
        legSwing = Math.sin(phase) * 0.85;
        bob = Math.abs(Math.sin(phase)) * 0.09;
      } else if (state === 'jump' || state === 'fall') {
        legSwing = 0.18;
      } else if (state === 'fly') {
        legSwing = 0;
        bob = Math.sin(time * 2) * 0.03;
      } else {
        bob = Math.sin(time * 1.8) * 0.015;
      }

      legs[0].rotation.x = lerpAngle(legs[0].rotation.x, legSwing, dt * 10);
      legs[1].rotation.x = lerpAngle(legs[1].rotation.x, -legSwing, dt * 10);
      legs[2].rotation.x = lerpAngle(legs[2].rotation.x, -legSwing, dt * 10);
      legs[3].rotation.x = lerpAngle(legs[3].rotation.x, legSwing, dt * 10);
      tail.rotation.y = lerpAngle(tail.rotation.y, Math.sin(time * 2.2) * 0.35, dt * 8);
      motionRoot.position.y = bob;
      motionRoot.rotation.z = lerpAngle(motionRoot.rotation.z, (state === 'run' ? 0.06 : 0), dt * 8);
    },
    dispose: () => group.traverse(disposeNode)
  };
}

// ---------- GATO ----------
function buildGato(mat, opts = {}) {
  const variant = resolveMiztliVariant(opts.variant ?? ((opts.seed || 7) % MIZTLI_ALEBRIJE_VARIANTS.length));
  const geos = getSharedGatoGeometries();
  const cBase = new THREE.Color(variant.base);
  const cAccent = new THREE.Color(variant.accent);
  const cMix = new THREE.Color();
  if (mat && mat.emissive) mat.emissive.copy(cBase);

  const group = new THREE.Group();
  group.name = 'nahual_gato';
  group.userData.miztliVariant = variant.id;
  const motionRoot = new THREE.Group();
  group.add(motionRoot);

  const body = new THREE.Mesh(geos.body, mat);
  body.position.set(0, 0.42, -0.02);
  motionRoot.add(body);

  const head = new THREE.Mesh(geos.head, mat);
  head.position.set(0, 0.59, 0.37);
  motionRoot.add(head);

  // Materiales expresivos ligeros (compartidos en el gatito, sin texturas ni luces)
  const earPinkMat = new THREE.MeshBasicMaterial({ color: 0xffa8c5 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0b1220 });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const noseMat = new THREE.MeshBasicMaterial({ color: 0xff7da8 });

  const eyePairs = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(geos.ear, mat);
    ear.position.set(s * 0.115, 0.76, 0.35);
    ear.rotation.z = s * 0.26;
    ear.rotation.y = s * 0.2;
    motionRoot.add(ear);

    const innerEar = new THREE.Mesh(geos.innerEar, earPinkMat);
    innerEar.position.set(s * 0.118, 0.75, 0.382);
    innerEar.rotation.z = s * 0.26;
    motionRoot.add(innerEar);

    // Ojos grandes tiernos estilo Pop 3D + brillo blanco (animables para parpadeo lento)
    const eye = new THREE.Mesh(geos.eye, eyeMat);
    eye.position.set(s * 0.088, 0.605, 0.535);
    eye.rotation.y = s * 0.24;
    motionRoot.add(eye);

    const hi = new THREE.Mesh(geos.catchlight, sparkleMat);
    hi.position.set(s * 0.082 + 0.012, 0.622, 0.552);
    motionRoot.add(hi);
    eyePairs.push({ eye, hi });
  }

  // Nariz triangular rosita
  const nose = new THREE.Mesh(geos.nose, noseMat);
  nose.position.set(0, 0.555, 0.562);
  motionRoot.add(nose);

  // Cola grácil articulada en 2 segmentos
  const tail = new THREE.Group();
  tail.position.set(0, 0.48, -0.35);
  const tailBase = new THREE.Mesh(geos.tail, mat);
  tailBase.position.set(0, 0.06, -0.10);
  const tailTip = new THREE.Mesh(geos.tail, mat);
  tailTip.position.set(0, 0.20, -0.22);
  tailTip.rotation.x = 0.58;
  tailTip.scale.setScalar(0.82);
  tail.add(tailBase, tailTip);
  motionRoot.add(tail);

  // Patas estilizadas con almohadillas suaves
  const legs = [];
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.125, 0.30, f * 0.22);
      const leg = new THREE.Mesh(geos.leg, mat);
      leg.position.y = -0.15;
      const paw = new THREE.Mesh(geos.paw, mat);
      paw.position.set(0, -0.29, 0.025);
      pivot.add(leg, paw);
      motionRoot.add(pivot);
      legs.push(pivot);
    }
  }

  // Mariposa/luciérnaga brillante para la conducta "chase_bug" (geometría mínima, 0 luces)
  const butterfly = new THREE.Group();
  butterfly.visible = false;
  const wingGeo = new THREE.CircleGeometry(0.085, 6);
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide });
  const wL = new THREE.Mesh(wingGeo, wingMat); wL.position.x = -0.055;
  const wR = new THREE.Mesh(wingGeo, wingMat); wR.position.x = 0.055;
  butterfly.add(wL, wR);
  group.add(butterfly);

  finishGroup(group);

  const IDLE_BEHAVIORS = ['slow_blink', 'belly_sleep', 'kneading', 'groom_back', 'chase_bug'];
  let idleTime = 0;
  let idleIdx = Math.floor(Math.random() * IDLE_BEHAVIORS.length);
  let idleCycle = 0;
  let activeBehavior = null;
  let phase = 0;
  let time = 0;
  return {
    group,
    variant,
    getIdleBehavior: () => activeBehavior,
    update: (dt, motion = {}) => {
      time += dt;
      // Pulso lento de color neón alebrije con fase propia (sin luces dinámicas ni bloom).
      if (mat && mat.emissive) {
        const w = 0.5 + 0.5 * Math.sin(time * 0.55 + variant.phase);
        cMix.copy(cBase).lerp(cAccent, w);
        mat.emissive.copy(cMix);
        mat.emissiveIntensity = 0.78 + w * 0.42;
      }
      const state = motion.state || 'idle';
      const speed = motion.speed || 0;
      phase += speed * dt * 4.1;

      const isCalmIdle = state === 'idle' && speed < 0.15;
      if (isCalmIdle) {
        idleTime += dt;
        if (idleTime > 2.2) {
          idleCycle += dt;
          if (idleCycle > 6.5) {
            idleCycle = 0;
            idleIdx = (idleIdx + 1) % IDLE_BEHAVIORS.length;
          }
          activeBehavior = IDLE_BEHAVIORS[idleIdx];
        } else {
          activeBehavior = null;
        }
      } else {
        idleTime = 0;
        idleCycle = 0;
        activeBehavior = null;
      }

      let bob = 0;
      let legSwing = 0;
      let crouch = 0;
      let rollZ = 0;
      let yawY = 0;
      let eyeScaleY = 1;
      let bodyScaleX = 1;
      let bodyScaleZ = 1;
      let flRot = null; // patas delanteras: indices 1 (izq) y 3 (der)
      let frRot = null;
      butterfly.visible = false;

      if (activeBehavior === 'slow_blink') {
        // 1) Te mira y cierra lentamente los ojos en señal de confianza
        bob = -0.04 + Math.sin(time * 1.4) * 0.01;
        crouch = 0.08;
        const slow = 0.5 + 0.5 * Math.sin(idleCycle * 1.7);
        eyeScaleY = 0.12 + slow * 0.88;
      } else if (activeBehavior === 'belly_sleep') {
        // 2) Se duerme exponiendo el abdomen
        bob = -0.11 + Math.sin(time * 1.3) * 0.012;
        rollZ = 2.08;
        eyeScaleY = 0.10;
        const br = Math.sin(time * 1.35);
        bodyScaleX = 1 + br * 0.05;
        bodyScaleZ = 1 + br * 0.04;
      } else if (activeBehavior === 'kneading') {
        // 3) Amasa con sus patitas delanteras
        bob = -0.05 + Math.sin(time * 2.2) * 0.012;
        flRot = -0.25 + Math.sin(time * 4.2) * 0.42;
        frRot = -0.25 - Math.sin(time * 4.2) * 0.42;
        eyeScaleY = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.1));
      } else if (activeBehavior === 'groom_back') {
        // 4) Se sienta dándote la espalda y se acicala con la patita
        bob = -0.055;
        yawY = Math.PI;
        crouch = 0.16;
        frRot = -1.25 + Math.sin(time * 5.2) * 0.34;
        eyeScaleY = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 1.5));
      } else if (activeBehavior === 'chase_bug') {
        // 5) Persigue jugando una mariposa / insecto luminoso
        butterfly.visible = true;
        const ba = time * 2.4;
        const bx = Math.sin(ba) * 0.85;
        const bz = 0.65 + Math.sin(ba * 2) * 0.32;
        const by = 0.82 + Math.sin(ba * 3.1) * 0.18;
        butterfly.position.set(bx, by, bz);
        butterfly.rotation.y = Math.atan2(Math.cos(ba) * 0.85, Math.cos(ba * 2) * 0.64);
        const flap = Math.sin(time * 26) * 0.85;
        wL.rotation.y = flap;
        wR.rotation.y = -flap;
        yawY = Math.atan2(bx, bz) * 0.7;
        bob = Math.abs(Math.sin(time * 6.0)) * 0.11;
        flRot = -0.65 + Math.sin(time * 7.2) * 0.45;
        frRot = -0.45 - Math.sin(time * 7.2) * 0.45;
        crouch = -0.10;
      } else if (state === 'walk') {
        legSwing = Math.sin(phase) * 0.45;
        bob = Math.abs(Math.sin(phase)) * 0.035;
      } else if (state === 'run') {
        legSwing = Math.sin(phase) * 0.8;
        bob = Math.abs(Math.sin(phase)) * 0.06;
      } else if (state === 'jump' || state === 'fall') {
        legSwing = 0.2;
        crouch = -0.06;
      } else if (state === 'fly') {
        bob = Math.sin(time * 2) * 0.03;
      } else {
        bob = Math.sin(time * 1.6) * 0.012;
      }

      for (const ep of eyePairs) {
        ep.eye.scale.y = lerpAngle(ep.eye.scale.y, eyeScaleY, dt * 8);
        ep.hi.visible = ep.eye.scale.y > 0.35;
      }

      legs[0].rotation.x = lerpAngle(legs[0].rotation.x, legSwing, dt * 11);
      legs[1].rotation.x = lerpAngle(legs[1].rotation.x, flRot !== null ? flRot : -legSwing, dt * 11);
      legs[2].rotation.x = lerpAngle(legs[2].rotation.x, -legSwing, dt * 11);
      legs[3].rotation.x = lerpAngle(legs[3].rotation.x, frRot !== null ? frRot : legSwing, dt * 11);
      tail.rotation.z = lerpAngle(tail.rotation.z, Math.sin(time * (activeBehavior === 'chase_bug' ? 6.0 : 2.6)) * 0.5, dt * 9);
      motionRoot.position.y = lerpAngle(motionRoot.position.y, bob, dt * 7);
      motionRoot.rotation.x = lerpAngle(motionRoot.rotation.x, crouch, dt * 6);
      motionRoot.rotation.z = lerpAngle(motionRoot.rotation.z, rollZ, dt * 4.5);
      motionRoot.rotation.y = lerpAngle(motionRoot.rotation.y, yawY, dt * 4.5);
      motionRoot.scale.x = lerpAngle(motionRoot.scale.x, bodyScaleX, dt * 5);
      motionRoot.scale.z = lerpAngle(motionRoot.scale.z, bodyScaleZ, dt * 5);
    },
    dispose: () => group.traverse(disposeNode)
  };
}

// ---------- AGUILA ----------
function buildAguila(mat) {
  const group = new THREE.Group();
  group.name = 'nahual_aguila';
  const motionRoot = new THREE.Group();
  group.add(motionRoot);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.78), mat);
  body.position.y = 0.34;
  motionRoot.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), mat);
  head.position.set(0, 0.44, 0.46);
  motionRoot.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), mat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 0.42, 0.62);
  motionRoot.add(beak);

  const tailFan = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.3), mat);
  tailFan.position.set(0, 0.36, -0.5);
  motionRoot.add(tailFan);

  const wings = [];
  for (const s of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(s * 0.18, 0.4, 0);
    const wingMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.34), mat);
    wingMesh.position.x = s * 0.28;
    wingMesh.position.z = -0.08;
    wing.add(wingMesh);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.2), mat);
    tip.position.x = s * 0.5;
    tip.position.z = -0.18;
    wing.add(tip);
    motionRoot.add(wing);
    wings.push(wing);
  }

  finishGroup(group);

  let phase = 0;
  let time = 0;
  return {
    group,
    update: (dt, motion = {}) => {
      time += dt;
      const state = motion.state || 'idle';
      const speed = motion.speed || 0;
      phase += dt * (state === 'fly' ? 9.5 : 3);

      let flap = Math.sin(phase) * 0.55;
      let bob = 0;
      let lean = 0;
      if (state === 'fly') {
        bob = Math.sin(time * 2.1) * 0.05;
        lean = -0.24;
      } else if (state === 'run') {
        flap = Math.sin(phase) * 0.22;
        lean = -0.08;
      } else if (state === 'jump' || state === 'fall') {
        flap = Math.sin(phase) * 0.6;
      } else {
        flap = Math.sin(time * 1.4) * 0.08;
      }

      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
      motionRoot.position.y = bob;
      motionRoot.rotation.x = lerpAngle(motionRoot.rotation.x, lean, dt * 7);
    },
    dispose: () => group.traverse(disposeNode)
  };
}

export function createNahualForm(form, opts = {}) {
  const seed = opts.seed || (form === 'perro' ? 11 : form === 'gato' ? 7 : 13);
  const texture = opts.texture || makeAlebrijeTexture(seed);
  const mat = neonMat(texture, opts.emissiveIntensity || 1.35);
  if (form === 'perro') return buildPerro(mat);
  if (form === 'gato') return buildGato(mat, opts);
  return buildAguila(mat);
}
