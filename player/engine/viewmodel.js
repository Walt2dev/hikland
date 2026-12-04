// viewmodel.js - Brazos y arma simples en primera persona.
import * as THREE from 'three';

const COLORS = {
  skin: 0xc98d6b,
  sleeve: 0x24324a,
  glove: 0x1a1d24,
  metal: 0x4a525e,
  metalLight: 0x8a94a3,
  wood: 0x6b4423,
  accent: 0xffb84a
};

function makeMaterial(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness != null ? opts.roughness : 0.7,
    metalness: opts.metalness != null ? opts.metalness : 0.1
  });
}

function addBox(group, w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function addCylinder(group, radius, height, material, x = 0, y = 0, z = 0, radial = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radial), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function makeLimb(start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = Math.max(0.01, direction.length());
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius, length, 6),
    material
  );
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

function addMuzzleFlash(group, x, y, z) {
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 6, 6),
    new THREE.MeshBasicMaterial({
      color: 0xffd966,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  flash.position.set(x, y, z);
  flash.visible = false;
  group.add(flash);
  group.userData.flash = flash;
}

export function createWeaponMesh(id) {
  const group = new THREE.Group();
  const metal = makeMaterial(COLORS.metal, { metalness: 0.25, roughness: 0.45 });
  const lightMetal = makeMaterial(COLORS.metalLight, { metalness: 0.2, roughness: 0.5 });
  const wood = makeMaterial(COLORS.wood, { roughness: 0.8 });
  const grip = makeMaterial(COLORS.glove, { roughness: 0.9 });
  const accent = makeMaterial(COLORS.accent, { metalness: 0.25, roughness: 0.45 });

  if (id === 'rifle') {
    addBox(group, 0.09, 0.11, 0.72, metal, 0, 0, -0.12);
    addBox(group, 0.065, 0.075, 0.4, lightMetal, 0, 0.005, -0.6);
    addBox(group, 0.08, 0.18, 0.14, metal, 0, -0.12, 0.02);
    addBox(group, 0.075, 0.09, 0.26, wood, 0, -0.02, 0.31);
    addBox(group, 0.035, 0.06, 0.2, lightMetal, 0, 0.1, -0.1);
    addBox(group, 0.12, 0.035, 0.16, wood, 0, -0.17, -0.06);
    addBox(group, 0.02, 0.02, 0.16, accent, 0, 0.075, -0.36);
    addMuzzleFlash(group, 0, 0.005, -0.84);
  } else if (id === 'shotgun') {
    addBox(group, 0.1, 0.12, 0.5, metal, 0, 0, -0.06);
    addCylinder(group, 0.035, 0.62, lightMetal, 0, 0.025, -0.55, 8).rotation.x = Math.PI / 2;
    addBox(group, 0.11, 0.1, 0.3, metal, 0, -0.02, 0.26);
    addBox(group, 0.07, 0.07, 0.28, wood, 0, -0.03, 0.44);
    addBox(group, 0.1, 0.1, 0.2, wood, 0, -0.11, -0.18);
    addBox(group, 0.02, 0.02, 0.04, accent, 0, 0.07, -0.86);
    addMuzzleFlash(group, 0, 0.025, -0.9);
  } else {
    addBox(group, 0.1, 0.1, 0.34, metal, 0, 0.025, -0.08);
    addBox(group, 0.08, 0.2, 0.12, grip, 0, -0.13, 0.06);
    addBox(group, 0.055, 0.055, 0.18, lightMetal, 0, 0.005, -0.3);
    addBox(group, 0.025, 0.03, 0.06, lightMetal, 0, 0.085, 0.12);
    addBox(group, 0.018, 0.018, 0.1, accent, 0, 0.082, -0.1);
    addMuzzleFlash(group, 0, 0.005, -0.42);
  }

  return group;
}

function createArms() {
  const group = new THREE.Group();
  const sleeve = makeMaterial(COLORS.sleeve, { roughness: 0.85 });
  const skin = makeMaterial(COLORS.skin, { roughness: 0.75 });
  const glove = makeMaterial(COLORS.glove, { roughness: 0.9 });

  const rightStart = new THREE.Vector3(0.36, -0.62, -0.05);
  const rightEnd = new THREE.Vector3(0.17, -0.22, -0.44);
  const leftStart = new THREE.Vector3(-0.28, -0.66, -0.02);
  const leftEnd = new THREE.Vector3(0.06, -0.2, -0.4);

  group.add(makeLimb(rightStart, rightEnd, 0.06, sleeve));
  group.add(makeLimb(leftStart, leftEnd, 0.055, sleeve));

  const rightHand = addBox(group, 0.1, 0.09, 0.13, glove, rightEnd.x, rightEnd.y, rightEnd.z);
  rightHand.rotation.set(-0.25, 0.2, 0.1);
  const leftHand = addBox(group, 0.09, 0.08, 0.11, skin, leftEnd.x, leftEnd.y, leftEnd.z);
  leftHand.rotation.set(-0.2, -0.2, -0.1);

  return group;
}

export function createViewmodel() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / Math.max(1, window.innerHeight), 0.01, 6);
  camera.position.set(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3344, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(0.6, 1, 0.4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffd7a0, 0.5);
  fill.position.set(-0.7, -0.2, 0.5);
  scene.add(fill);

  const group = new THREE.Group();
  scene.add(group);

  const arms = createArms();
  group.add(arms);

  const weaponHolder = new THREE.Group();
  weaponHolder.position.set(0.14, -0.16, -0.46);
  group.add(weaponHolder);

  const models = {
    pistol: createWeaponMesh('pistol'),
    rifle: createWeaponMesh('rifle'),
    shotgun: createWeaponMesh('shotgun')
  };
  for (const model of Object.values(models)) {
    model.visible = false;
    weaponHolder.add(model);
  }

  const state = {
    weapon: '',
    visible: false,
    recoil: 0,
    flash: 0,
    reload: 0,
    reloadTotal: 0,
    aiming: false,
    crouch: false,
    speed: 0,
    phase: 0
  };

  const basePosition = new THREE.Vector3(0.11, 0.02, -0.35);
  const baseRotation = new THREE.Euler(0, 0, 0);
  group.scale.setScalar(0.6);

  function setWeapon(id) {
    const key = models[id] ? id : 'pistol';
    if (state.weapon === key) return;
    state.weapon = key;
    for (const [name, model] of Object.entries(models)) {
      model.visible = name === key;
    }
    if (key === 'rifle') {
      weaponHolder.position.set(0.12, -0.2, -0.55);
    } else if (key === 'shotgun') {
      weaponHolder.position.set(0.13, -0.2, -0.52);
    } else {
      weaponHolder.position.set(0.14, -0.16, -0.46);
    }
  }

  function kick() {
    state.recoil = Math.min(1.4, state.recoil + 1.15);
    state.flash = 0.07;
  }

  function startReload(duration) {
    state.reload = Math.max(0.15, duration || 0.8);
    state.reloadTotal = state.reload;
  }

  function setVisible(value) {
    state.visible = !!value;
    group.visible = state.visible;
  }

  function update(dt, now, options = {}) {
    if (!state.visible) return;
    state.aiming = !!options.aiming;
    state.crouch = !!options.crouch;
    state.speed = Math.max(0, Number(options.speed) || 0);
    state.phase += dt;

    state.recoil = Math.max(0, state.recoil - dt * 5.5);
    state.flash = Math.max(0, state.flash - dt);
    if (state.reload > 0) state.reload = Math.max(0, state.reload - dt);

    const moving = state.speed > 0.6;
    const bob = moving ? Math.sin(now * 0.012) * 0.012 : Math.sin(now * 0.0022) * 0.004;
    const sway = moving ? Math.cos(now * 0.006) * 0.01 : Math.sin(now * 0.0017) * 0.003;
    const reloadT = state.reloadTotal > 0 ? 1 - state.reload / state.reloadTotal : 0;
    const reloadArc = state.reload > 0 ? Math.sin(Math.min(1, reloadT) * Math.PI) : 0;

    group.position.copy(basePosition);
    group.position.x += sway + (state.aiming ? -0.02 : 0);
    group.position.y += bob - reloadArc * 0.09 - (state.crouch ? 0.03 : 0) - state.recoil * 0.025;
    group.position.z += state.recoil * 0.13;

    group.rotation.copy(baseRotation);
    group.rotation.x += -state.recoil * 0.26 + reloadArc * 0.16;
    group.rotation.z += reloadArc * 0.45 + sway * 0.6;
    group.rotation.y += state.aiming ? 0.015 : 0;

    for (const model of Object.values(models)) {
      if (model.userData.flash) model.userData.flash.visible = false;
    }
    const active = models[state.weapon];
    if (active && active.userData.flash) active.userData.flash.visible = state.flash > 0;
  }

  setWeapon('pistol');
  setVisible(false);

  return {
    scene,
    camera,
    group,
    setWeapon,
    kick,
    startReload,
    setVisible,
    update
  };
}
