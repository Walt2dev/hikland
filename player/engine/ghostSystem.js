// ghostSystem.js - Fantasmas nocturnos que se capturan con la linterna.
import * as THREE from 'three';

const LATIN_NAMES = [
  'Spiritus Tardus',
  'Phantasma Ridicula',
  'Anima Perezosa',
  'Spectrum Minimus',
  'Larva Absurda',
  'Umbra Gorda',
  'Nocturnus Bobus',
  'Mane Fantasma',
  'Casper Ineptus',
  'Somnia Flatus',
  'Vaporo Tonto',
  'Ectoplasma Blanda',
  'Lumen Fatuus',
  'Susto Facilis',
  'Miedo Minimus',
  'Nube Espectral',
  'Espanto Bobus',
  'Fantasmo Diminutus',
  'Pavor Blandus',
  'Sombra Ridicula',
  'Aura Torpe',
  'Espiritu Confuso',
  'Terror Minimus',
  'Nebula Fantasma'
];

function hashString(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function makeGhostModel() {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xe8fbff,
    emissive: 0x37d6ff,
    emissiveIntensity: 1.15,
    transparent: true,
    opacity: 0.86,
    roughness: 0.35,
    metalness: 0
  });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x101827, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), bodyMaterial);
  body.scale.set(1, 1.25, 0.9);
  group.add(body);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 8), bodyMaterial);
  tail.position.y = -0.48;
  tail.rotation.x = Math.PI;
  group.add(tail);

  const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 7), bodyMaterial);
  tail2.position.set(-0.22, -0.38, 0);
  tail2.rotation.z = 0.35;
  group.add(tail2);

  const tail3 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 7), bodyMaterial);
  tail3.position.set(0.23, -0.36, 0.02);
  tail3.rotation.z = -0.35;
  group.add(tail3);

  const eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMaterial);
  eyeLeft.position.set(-0.12, 0.1, -0.3);
  group.add(eyeLeft);
  const eyeRight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMaterial);
  eyeRight.position.set(0.12, 0.1, -0.3);
  group.add(eyeRight);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.02), darkMaterial);
  mouth.position.set(0, -0.06, -0.32);
  group.add(mouth);

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0x37d6ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = -0.9;
  group.add(aura);

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });

  return group;
}

export class GhostSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.world = options.world || null;
    this.terrain = options.terrain || null;
    this.player = options.player || null;
    this.seed = options.seed || 'marcopolo';
    this.isNight = options.isNight || (() => false);
    this.getAim = options.getAim || null;
    this.isFlashlightOn = options.isFlashlightOn || (() => false);
    this.getHouses = options.getHouses || (() => []);
    this.onCapture = options.onCapture || null;
    this.onState = options.onState || null;
    this.onToast = options.onToast || null;
    this.modelFactory = options.modelFactory || null;
    this.nameFactory = options.nameFactory || null;
    this.maxGhosts = options.maxGhosts || 6;
    this.spawnToastTitle = options.spawnToastTitle || 'Presencia nocturna';
    this.spawnToastText = options.spawnToastText || 'Un fantasma apareció cerca. Enciende la linterna (L).';
    this.captureToastTitle = options.captureToastTitle || 'Fantasma capturado';
    this.captureToastText = options.captureToastText || null;
    this.ghosts = [];
    this.spawnCount = 0;
    this.nextSpawnAt = 0;
    this.captureTarget = null;
    this.captureProgress = 0;
    this.lastHudKey = '';
    this.notifiedTonight = false;
  }

  dispose() {
    for (const ghost of this.ghosts) {
      this.scene.remove(ghost.group);
      if (ghost.api && ghost.api.dispose) ghost.api.dispose();
    }
    this.ghosts = [];
    this.captureTarget = null;
    this.captureProgress = 0;
    this.pushState(null);
  }

  update(dt, now) {
    if (!this.player || !this.world) return;

    if (!this.isNight()) {
      if (this.ghosts.length) {
        for (const ghost of this.ghosts) {
          this.scene.remove(ghost.group);
          if (ghost.api && ghost.api.dispose) ghost.api.dispose();
        }
        this.ghosts = [];
      }
      this.captureTarget = null;
      this.captureProgress = 0;
      this.notifiedTonight = false;
      this.pushState(null);
      return;
    }

    if (this.ghosts.length < this.maxGhosts && now >= this.nextSpawnAt) {
      this.spawnGhost(now);
      this.nextSpawnAt = now + 3000;
    }

    const px = this.player.x;
    const pz = this.player.z;
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const ghost = this.ghosts[i];
      const distance = Math.hypot(ghost.x - px, ghost.z - pz);
      if (distance > 220) {
        this.scene.remove(ghost.group);
        if (ghost.api && ghost.api.dispose) ghost.api.dispose();
        this.ghosts.splice(i, 1);
        continue;
      }
      ghost.group.position.y = ghost.baseY + Math.sin(now * 0.002 + ghost.phase) * 0.17;
      ghost.group.lookAt(px, ghost.group.position.y + 0.1, pz);
      if (ghost.api && ghost.api.update) ghost.api.update(dt, { state: 'idle', speed: 0 });
    }

    this.updateCapture(dt, now);
  }

  updateCapture(dt, now) {
    if (!this.getAim) return;
    const aim = this.getAim();
    if (!aim || !aim.origin || !aim.dir) return;
    const origin = aim.origin;
    const direction = aim.dir.clone().normalize();

    let best = null;
    let bestDot = 0.965;
    for (const ghost of this.ghosts) {
      const to = ghost.group.position.clone();
      to.y += 0.35;
      to.sub(origin);
      const distance = to.length();
      if (distance < 0.2 || distance > 19) continue;
      const dot = to.normalize().dot(direction);
      if (dot > bestDot) {
        bestDot = dot;
        best = ghost;
      }
    }

    if (!best) {
      this.captureTarget = null;
      this.captureProgress = Math.max(0, this.captureProgress - dt * 1.8);
      this.pushState(null);
      return;
    }

    if (best !== this.captureTarget) {
      this.captureTarget = best;
      this.captureProgress = 0;
    }

    const flashlightOn = !!this.isFlashlightOn();
    if (!flashlightOn) {
      this.captureProgress = 0;
      this.pushState({
        visible: true,
        name: best.latinName,
        progress: 0,
        message: 'Enciende la linterna (L)'
      });
      return;
    }

    this.captureProgress = Math.min(1, this.captureProgress + dt / 1.45);
    this.pushState({
      visible: true,
      name: best.latinName,
      progress: this.captureProgress,
      message: this.captureProgress >= 1 ? 'Capturado' : 'Mantén la linterna apuntando'
    });

    if (this.captureProgress >= 1) {
      this.captureGhost(best);
    }
  }

  pushState(state) {
    if (!this.onState) return;
    const key = state
      ? `${state.visible}|${state.name}|${state.message}|${Math.round((state.progress || 0) * 100)}`
      : 'hidden';
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.onState(state);
  }

  spawnGhost(now) {
    const px = this.player.x;
    const pz = this.player.z;
    const yaw = Number.isFinite(this.player.yaw) ? this.player.yaw : 0;
    const houses = (this.getHouses() || []).filter((house) => {
      const distance = Math.hypot(house.x - px, house.z - pz);
      return distance > 5 && distance < 55;
    });
    const house = houses.length
      ? houses[Math.floor(hashString(this.seed + '|ghosthouse|' + this.spawnCount) * houses.length)]
      : null;

    let spot = null;
    for (let attempt = 0; attempt < 9; attempt++) {
      const spread = 12 + hashString(this.seed + '|ghostspread|' + this.spawnCount + '|' + attempt) * 18;
      const angle = yaw + (hashString(this.seed + '|ghostangle|' + this.spawnCount + '|' + attempt) * 2 - 1) * 1.25;
      const x = px + Math.sin(angle) * spread;
      const z = pz + Math.cos(angle) * spread;
      let ground = 0;
      try {
        ground = this.world.getGround(x, z, this.player.y + 2);
      } catch (e) {
        ground = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : this.player.y;
      }
      if (!Number.isFinite(ground) || Math.abs(ground - this.player.y) > 6) continue;
      let blocked = false;
      const colliders = this.world.getCollidersNear ? this.world.getCollidersNear({ x, z }, 2) : [];
      for (const collider of colliders) {
        if (!collider || !collider.min || !collider.max) continue;
        if (x > collider.min.x - 0.4 && x < collider.max.x + 0.4
          && z > collider.min.z - 0.4 && z < collider.max.z + 0.4
          && collider.max.y > ground + 1.5) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      spot = { x, z, ground };
      break;
    }

    if (!spot) {
      const angle = yaw;
      const x = px + Math.sin(angle) * 10;
      const z = pz + Math.cos(angle) * 10;
      let ground = this.player.y;
      try { ground = this.world.getGround(x, z, this.player.y + 2); } catch (e) { /* noop */ }
      spot = { x, z, ground: Number.isFinite(ground) ? ground : this.player.y };
    }

    this.spawnAt(spot.x, spot.z, spot.ground, house ? house.key : null);
    if (!this.notifiedTonight) {
      this.notifiedTonight = true;
      if (this.onToast) {
        this.onToast(this.spawnToastTitle, this.spawnToastText);
      }
    }
  }

  spawnAt(x, z, ground, originHouseId = null) {
    const model = this.modelFactory ? this.modelFactory(this.spawnCount) : null;
    let group = null;
    if (model && model.group) group = model.group;
    else if (model && model.isObject3D) group = model;
    if (!group) group = makeGhostModel();
    group.scale.setScalar(1.15);
    const name = (model && model.name)
      || (this.nameFactory ? this.nameFactory(this.spawnCount) : LATIN_NAMES[this.spawnCount % LATIN_NAMES.length]);
    const baseY = ground + 1.35;
    group.position.set(x, baseY, z);
    this.scene.add(group);
    const ghost = {
      id: 'ghost_' + Date.now().toString(36) + '_' + this.spawnCount,
      latinName: name,
      breed: model && model.breed ? model.breed : name,
      species: model && model.species ? model.species : 'Espíritu',
      form: model && model.form ? model.form : null,
      api: model && model.api ? model.api : null,
      originHouseId,
      capturedAt: performance.now(),
      x,
      z,
      baseY,
      phase: hashString(this.seed + '|ghostphase|' + this.spawnCount) * Math.PI * 2,
      group
    };
    if (ghost.api && ghost.api.update) ghost.api.update(0, { state: 'idle', speed: 0 });
    this.spawnCount += 1;
    this.ghosts.push(ghost);
    return ghost;
  }

  captureGhost(ghost) {
    const index = this.ghosts.indexOf(ghost);
    if (index >= 0) this.ghosts.splice(index, 1);
    this.scene.remove(ghost.group);
    if (ghost.api && ghost.api.dispose) ghost.api.dispose();
    const record = {
      id: ghost.id,
      latinName: ghost.latinName,
      breed: ghost.breed || ghost.latinName,
      species: ghost.species || 'Espíritu',
      form: ghost.form || null,
      originHouseId: ghost.originHouseId,
      capturedAt: Date.now()
    };
    if (this.onCapture) this.onCapture(record);
    if (this.onToast) {
      const text = typeof this.captureToastText === 'function'
        ? this.captureToastText(record)
        : (this.captureToastText || ghost.latinName);
      this.onToast(this.captureToastTitle, text);
    }
    this.captureTarget = null;
    this.captureProgress = 0;
    this.pushState(null);
  }

  debug() {
    return {
      active: this.ghosts.length,
      names: this.ghosts.map((ghost) => ghost.latinName),
      progress: this.captureProgress,
      target: this.captureTarget ? this.captureTarget.latinName : null
    };
  }
}
