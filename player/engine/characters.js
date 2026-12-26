// characters.js - Modelos GLB disponibles y personaje personalizado con PNG.
// Incluye animacion procedural: caminar, correr, saltar, caer, volar y apuntar.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SKIN_LAYOUT } from './skinTemplate.js';
import { createFaceExpressionRig } from './faceExpressionRig.js?v=20261218face2';
import { createDixarHumanoid } from './dixarHumanoid.js?v=20261231sharp';
import { findCastForNpc, createStylizedCastHumanoid } from './stylizedCastBuilder.js?v=20261231wardrobe';

const gltfLoader = new GLTFLoader();
let textureLoader = null;

export async function loadCharacterManifest(url = './content/characters.json') {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('No se pudo cargar characters.json');
  return res.json();
}

export function loadPngTexture(file) {
  if (!file) return Promise.resolve(null);
  if (!textureLoader) textureLoader = new THREE.TextureLoader();
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    textureLoader.load(url, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      URL.revokeObjectURL(url);
      resolve(tex);
    }, undefined, err => {
      URL.revokeObjectURL(url);
      reject(err);
    });
  });
}

export function loadPngTextureFromUrl(url) {
  if (!url) return Promise.resolve(null);
  if (!textureLoader) textureLoader = new THREE.TextureLoader();
  return new Promise((resolve, reject) => {
    textureLoader.load(url, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      resolve(tex);
    }, undefined, reject);
  });
}

function disposeNode(node) {
  if (node.geometry) node.geometry.dispose();
  if (node.material) {
    if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
    else node.material.dispose();
  }
}

function lerpAngle(current, target, t) {
  return current + (target - current) * Math.min(1, t);
}

function attachFaceRig(group, config) {
  if (config === false) return null;
  const options = config === true ? {} : (config || {});
  try {
    return createFaceExpressionRig(group, {
      autoBlink: true,
      recomputeNormals: false,
      ...options
    });
  } catch (e) {
    console.warn('[characters] face rig unavailable:', e);
    return null;
  }
}

const FACE_ORDER = ['right', 'left', 'top', 'bottom', 'front', 'back'];

function makeSkinnedBox(w, h, d, layout, atlasSize = 64) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const rect = layout[FACE_ORDER[f]] || layout.front;
    const u0 = rect[0] / 64;
    const u1 = (rect[0] + rect[2]) / 64;
    const v0 = 1 - rect[1] / 64;
    const v1 = 1 - (rect[1] + rect[3]) / 64;
    const corners = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]];
    for (let i = 0; i < 4; i++) {
      uv.setXY(f * 4 + i, corners[i][0], corners[i][1]);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function createCustomHumanoid(texture, opts = {}) {
  // Por defecto usa el modelo oficial 6.8 HEADS del elenco Hikland para el protagonista
  // (con su bufanda, color de ropa, brazos separados, respiración y parpadeo de ojos).
  if (!opts.legacyBlocky) {
    const isNpc = !!opts.isNpc;
    if (!isNpc) {
      const heroCfg = findCastForNpc({ id: 'player_hero' });
      if (heroCfg) {
        let savedWardrobe = {};
        try {
          const raw = JSON.parse(localStorage.getItem('hikland_player_wardrobe_v1') || '{}');
          if (raw && typeof raw === 'object') savedWardrobe = raw;
        } catch (e) { /* noop */ }
        return createStylizedCastHumanoid(heroCfg, {
          ...opts,
          ...savedWardrobe,
          isPlayer: true,
          hasScarf: opts.hasScarf !== undefined
            ? !!opts.hasScarf
            : (savedWardrobe.hasScarf !== undefined ? !!savedWardrobe.hasScarf : true)
        });
      }
    }
    return createDixarHumanoid({
      ...opts,
      isPlayer: opts.isPlayer !== undefined ? !!opts.isPlayer : !isNpc,
      detail: opts.detail || (isNpc ? 'npc' : 'player')
    }, texture);
  }
  const group = new THREE.Group();
  group.name = 'custom_skin';
  const motionRoot = new THREE.Group();
  group.add(motionRoot);

  const skinMat = texture ? new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02
  }) : null;
  const bodyMat = skinMat || new THREE.MeshStandardMaterial({
    color: 0x3355aa,
    roughness: 0.65,
    metalness: 0.05
  });
  const headMat = skinMat || new THREE.MeshStandardMaterial({
    color: 0xffcc99,
    roughness: 0.8
  });
  const limbMat = skinMat || bodyMat;
  const skinToneMat = new THREE.MeshStandardMaterial({ color: 0xffcc99, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.9 });

  const bodyGeo = texture ? makeSkinnedBox(0.72, 0.95, 0.36, SKIN_LAYOUT.body) : new THREE.BoxGeometry(0.72, 0.95, 0.36);
  const headGeo = texture ? makeSkinnedBox(0.5, 0.5, 0.5, SKIN_LAYOUT.head) : new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const armGeoL = texture ? makeSkinnedBox(0.2, 0.82, 0.22, SKIN_LAYOUT.armL) : new THREE.BoxGeometry(0.2, 0.82, 0.22);
  const armGeoR = texture ? makeSkinnedBox(0.2, 0.82, 0.22, SKIN_LAYOUT.armR) : new THREE.BoxGeometry(0.2, 0.82, 0.22);
  const legGeoL = texture ? makeSkinnedBox(0.24, 0.78, 0.28, SKIN_LAYOUT.legL) : new THREE.BoxGeometry(0.24, 0.78, 0.28);
  const legGeoR = texture ? makeSkinnedBox(0.24, 0.78, 0.28, SKIN_LAYOUT.legR) : new THREE.BoxGeometry(0.24, 0.78, 0.28);

  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.02;
  motionRoot.add(body);

  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.76;
  motionRoot.add(head);
  let face = null;
  if (opts.faceTexture) {
    const faceMat = new THREE.MeshStandardMaterial({ map: opts.faceTexture, roughness: 0.86, metalness: 0.0 });
    face = new THREE.Mesh(new THREE.PlaneGeometry(opts.faceSize || 0.47, opts.faceSize || 0.47), faceMat);
    face.position.set(0, 1.77, 0.256);
    face.castShadow = false;
    face.receiveShadow = true;
    motionRoot.add(face);
  }

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  armL.position.set(-0.5, 1.45, 0);
  armR.position.set(0.5, 1.45, 0);
  legL.position.set(-0.18, 0.78, 0);
  legR.position.set(0.18, 0.78, 0);

  const armMeshL = new THREE.Mesh(armGeoL, limbMat); armMeshL.position.y = -0.41;
  const armMeshR = new THREE.Mesh(armGeoR, limbMat); armMeshR.position.y = -0.41;
  const legMeshL = new THREE.Mesh(legGeoL, limbMat); legMeshL.position.y = -0.39;
  const legMeshR = new THREE.Mesh(legGeoR, limbMat); legMeshR.position.y = -0.39;
  armL.add(armMeshL); armR.add(armMeshR);
  legL.add(legMeshL); legR.add(legMeshR);
  motionRoot.add(armL, armR, legL, legR);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), skinToneMat);
  neck.position.y = 1.5;
  motionRoot.add(neck);

  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skinToneMat);
  handL.position.set(0, -0.86, 0);
  armL.add(handL);
  const handR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skinToneMat);
  handR.position.set(0, -0.86, 0);
  armR.add(handR);

  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.3), shoeMat);
  footL.position.set(0, -0.82, 0.07);
  legL.add(footL);
  const footR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.3), shoeMat);
  footR.position.set(0, -0.82, 0.07);
  legR.add(footR);

  if (!texture) {
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111122 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(s * 0.13, 1.8, 0.26);
      motionRoot.add(eye);
    }
  }

  group.traverse(child => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });

  const faceRig = opts.faceRig ? attachFaceRig(group, opts.faceRig) : null;
  let phase = 0;
  let time = 0;
  const baseY = 0;

  return {
    group,
    parts: { body, head, armL, armR, legL, legR, face, neck, handL, handR, footL, footR },
    faceRig,
    setExpression: (name, weight, options) => (faceRig ? faceRig.setExpression(name, weight, options) : false),
    blendExpressions: (map, options) => (faceRig ? faceRig.blendExpressions(map, options) : false),
    resetExpression: (fade) => { if (faceRig) faceRig.reset(fade); return faceRig; },
    setBlink: (value) => { if (faceRig) faceRig.setBlink(value); return faceRig; },
    update: (dt, motion = {}) => {
      time += dt;
      if (faceRig) faceRig.update(dt);
      const state = motion.state || 'idle';
      const speed = motion.speed || 0;
      const aiming = !!motion.aiming;
      phase += speed * dt * (state === 'run' ? 2.6 : 2.1);

      let bob = 0;
      let lean = 0;
      let roll = 0;
      let legSwing = 0;
      let armSwing = 0;
      let armZ = 0.08;
      let armX = 0;
      let legTuck = 0;

      if (state === 'walk') {
        legSwing = Math.sin(phase) * 0.55;
        armSwing = -legSwing * 0.8;
        bob = Math.abs(Math.sin(phase)) * 0.035;
        lean = -0.05;
      } else if (state === 'run') {
        legSwing = Math.sin(phase) * 0.9;
        armSwing = -legSwing * 0.9;
        bob = Math.abs(Math.sin(phase)) * 0.06;
        lean = -0.16;
      } else if (state === 'jump') {
        legTuck = 0.55;
        armX = -0.9;
        lean = -0.08;
      } else if (state === 'fall') {
        legTuck = 0.25;
        armX = -0.5;
        lean = 0.05;
      } else if (state === 'ride') {
        legSwing = 0;
        legTuck = 1.05;
        armX = -0.45;
        armZ = 0.24;
        lean = -0.08;
      } else if (state === 'fly') {
        armZ = 1.25;
        armX = -0.15;
        legSwing = 0.12;
        bob = Math.sin(time * 2.2) * 0.12;
        lean = -0.3;
        roll = Math.sin(time * 1.3) * 0.06;
      } else if (state === 'swim') {
        armSwing = Math.sin(phase) * 0.7;
        armX = -0.9;
        armZ = 0.45;
        legSwing = Math.sin(phase) * 0.35;
        legTuck = 0.2;
        bob = Math.sin(time * 2.4) * 0.035;
        lean = -0.32;
      } else if (state === 'crouch') {
        legTuck = 0.85;
        lean = 0.12;
        armX = 0.28;
        bob = -0.3;
      } else if (state === 'punch') {
        armX = 0.15;
        lean = -0.1;
      } else if (state === 'kick') {
        lean = -0.14;
        legTuck = 0.15;
      } else {
        bob = Math.sin(time * 1.8) * 0.012;
        armZ = 0.08 + Math.sin(time * 1.8) * 0.03;
      }

      armL.rotation.x = lerpAngle(armL.rotation.x, armSwing + armX, dt * 12);
      armR.rotation.x = lerpAngle(armR.rotation.x, -armSwing + armX, dt * 12);
      armL.rotation.z = lerpAngle(armL.rotation.z, armZ, dt * 10);
      armR.rotation.z = lerpAngle(armR.rotation.z, -armZ, dt * 10);
      legL.rotation.x = lerpAngle(legL.rotation.x, legSwing + legTuck, dt * 12);
      legR.rotation.x = lerpAngle(legR.rotation.x, -legSwing + legTuck, dt * 12);
      if (state === 'ride') {
        legL.rotation.z = lerpAngle(legL.rotation.z, 0.22, dt * 12);
        legR.rotation.z = lerpAngle(legR.rotation.z, -0.22, dt * 12);
      } else {
        legL.rotation.z = lerpAngle(legL.rotation.z, 0, dt * 12);
        legR.rotation.z = lerpAngle(legR.rotation.z, 0, dt * 12);
      }

      if (aiming && state !== 'fly') {
        armL.rotation.x = lerpAngle(armL.rotation.x, -1.35, dt * 14);
        armR.rotation.x = lerpAngle(armR.rotation.x, -1.35, dt * 14);
        armL.rotation.z = lerpAngle(armL.rotation.z, 0.18, dt * 14);
        armR.rotation.z = lerpAngle(armR.rotation.z, -0.18, dt * 14);
      }

      if (state === 'punch') {
        armR.rotation.x = lerpAngle(armR.rotation.x, -1.5, dt * 18);
        armL.rotation.x = lerpAngle(armL.rotation.x, 0.3, dt * 12);
      } else if (state === 'kick') {
        legR.rotation.x = lerpAngle(legR.rotation.x, -1.4, dt * 18);
        legL.rotation.x = lerpAngle(legL.rotation.x, 0.2, dt * 12);
      }

      if (motion.weapon && !aiming && state !== 'punch' && state !== 'kick' && state !== 'fly') {
        armR.rotation.x = lerpAngle(armR.rotation.x, armSwing * 0.2 - 0.55, dt * 10);
        armR.rotation.z = lerpAngle(armR.rotation.z, -0.32, dt * 10);
      }

      motionRoot.position.y = lerpAngle(motionRoot.position.y, baseY + bob, dt * 12);
      motionRoot.rotation.x = lerpAngle(motionRoot.rotation.x, lean, dt * 8);
      motionRoot.rotation.z = lerpAngle(motionRoot.rotation.z, roll, dt * 8);
      head.rotation.x = lerpAngle(head.rotation.x, lean * -0.4, dt * 8);
    },
    dispose: () => {
      if (faceRig) faceRig.dispose();
      group.traverse(disposeNode);
    }
  };
}

export async function loadGlbGroup(url, targetHeight = 1.8) {
  const gltf = await gltfLoader.loadAsync(url);
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0) model.scale.multiplyScalar(targetHeight / size.y);
  model.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  box2.getCenter(center);
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box2.min.y;
  const group = new THREE.Group();
  group.add(model);
  group.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material && child.material.map) child.material.map.colorSpace = THREE.SRGBColorSpace;
    }
  });
  return group;
}

export async function createCharacter(entry, opts = {}) {
  if (!entry || (!entry.file && !entry.url)) {
    return createCustomHumanoid(opts.texture || null, opts);
  }

  const url = entry.url || ('./assets/characters/' + entry.file);
  const gltf = await gltfLoader.loadAsync(url);
  const model = gltf.scene;
  const targetHeight = opts.targetHeight || 1.78;

  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0) {
    const scale = targetHeight / size.y;
    model.scale.multiplyScalar(scale);
  }
  model.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  box2.getCenter(center);
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box2.min.y;

  const group = new THREE.Group();
  group.name = 'character_' + entry.id;
  group.rotation.y = entry.rotate || 0;
  const motionRoot = new THREE.Group();
  motionRoot.add(model);
  group.add(motionRoot);

  group.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material && child.material.map) child.material.map.colorSpace = THREE.SRGBColorSpace;
    }
  });

  const faceRig = attachFaceRig(group, opts.faceRig);
  let mixer = null;
  if (gltf.animations && gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    const action = mixer.clipAction(gltf.animations[0]);
    action.play();
  }

  let phase = 0;
  let time = 0;

  return {
    group,
    faceRig,
    setExpression: (name, weight, options) => (faceRig ? faceRig.setExpression(name, weight, options) : false),
    blendExpressions: (map, options) => (faceRig ? faceRig.blendExpressions(map, options) : false),
    resetExpression: (fade) => { if (faceRig) faceRig.reset(fade); return faceRig; },
    setBlink: (value) => { if (faceRig) faceRig.setBlink(value); return faceRig; },

    update: (dt, motion = {}) => {
      time += dt;
      if (mixer) mixer.update(dt);
      if (faceRig) faceRig.update(dt);
      const state = motion.state || 'idle';
      const speed = motion.speed || 0;
      phase += speed * dt * 2.2;

      let bob = 0;
      let lean = 0;
      let roll = 0;
      if (state === 'walk') {
        bob = Math.abs(Math.sin(phase)) * 0.045;
        lean = -0.06;
      } else if (state === 'run') {
        bob = Math.abs(Math.sin(phase)) * 0.08;
        lean = -0.16;
      } else if (state === 'jump') {
        lean = -0.12;
        bob = 0.03;
      } else if (state === 'fall') {
        lean = 0.04;
      } else if (state === 'fly') {
        bob = Math.sin(time * 2.2) * 0.14;
        lean = -0.32;
        roll = Math.sin(time * 1.3) * 0.07;
      } else if (state === 'swim') {
        bob = Math.sin(time * 2.4) * 0.05;
        lean = -0.3;
        roll = Math.sin(time * 2.0) * 0.05;
      } else {
        bob = Math.sin(time * 1.6) * 0.015;
      }

      motionRoot.position.y = lerpAngle(motionRoot.position.y, bob, dt * 10);
      motionRoot.rotation.x = lerpAngle(motionRoot.rotation.x, lean, dt * 7);
      motionRoot.rotation.z = lerpAngle(motionRoot.rotation.z, roll, dt * 7);
    },
    dispose: () => {
      if (faceRig) faceRig.dispose();
      group.traverse(disposeNode);
    }
  };
}
