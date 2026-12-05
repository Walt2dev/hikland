// pets.js - Mascotas perdidas nocturnas (perros, gatos y aves).
// Reutiliza la mecanica de captura del sistema de fantasmas:
//   1) De noche aparecen mascotas cerca del jugador.
//   2) Con el modo foto (P) les tomas una FOTO para identificarlas (raza + dato).
//   3) Con la linterna (L) apuntando, se "atrapan" para llevarlas a casa.
// Base educativa: cada mascota revela su raza, especie y un dato.
import * as THREE from 'three';

// [nombre de raza, dato corto]
const DOGS = [
  ['Labrador Retriever', 'Cobrador amistoso y buen nadador'],
  ['Golden Retriever', 'Cariñoso y paciente con niños'],
  ['Pastor Alemán', 'Pastor leal y vigilante'],
  ['Bulldog Francés', 'Pequeño, con orejas de murciélago'],
  ['Beagle', 'Sabueso de olfato muy fino'],
  ['Caniche (Poodle)', 'Muy inteligente, de pelo rizado'],
  ['Rottweiler', 'Fuerte y protector'],
  ['Yorkshire Terrier', 'Terrier miniatura de pelo sedoso'],
  ['Dachshund', 'El "perro salchicha" de patas cortas'],
  ['Husky Siberiano', 'Perro de trineo resistente al frío'],
  ['Dóberman', 'Atlético y siempre alerta'],
  ['Shih Tzu', 'Compañero de pelo largo y suave'],
  ['Pomerania', 'Bola de pelo diminuta'],
  ['Border Collie', 'Pastor de ovejas muy veloz'],
  ['Bóxer', 'Juguetón y musculoso'],
  ['Chihuahua', 'La raza más pequeña, muy valiente'],
  ['Gran Danés', 'Gigante de corazón gentil'],
  ['Pug (Carlino)', 'Cara arrugada y muy sociable'],
  ['Bichón Maltés', 'Blanco, pequeño y faldero'],
  ['Samoyedo', 'De la nieve, con "sonrisa" famosa'],
  ['Bulldog Inglés', 'Tranquilo y fornido'],
  ['Cocker Spaniel', 'Orejas largas, buen cazador'],
  ['San Bernardo', 'Rescatista de montaña'],
  ['Akita', 'Japonés, fiel y tranquilo'],
  ['Pitbull', 'Musculoso y muy afectuoso'],
  ['Dálmata', 'Famoso por sus manchas'],
  ['Sabueso', 'Rastreador de rastro y presas'],
  ['Weimaraner', 'Cazador de pelaje plateado'],
  ['Setter Irlandés', 'Rojo y muy energético'],
  ['Mastín', 'Guardián enorme del ganado'],
  ['Galgo', 'Uno de los perros más veloces'],
  ['Chow Chow', 'Lengua azul y gran melena'],
  ['Shar Pei', 'Piel llena de arrugas'],
  ['Bulldog Americano', 'Atlético y leal'],
  ['Basset Hound', 'Orejas largas y gran olfato'],
  ['Jack Russell', 'Terrier incansable y curioso'],
  ['Pinscher', 'Pequeño y buen vigilante'],
  ['Schnauzer', 'Con bigote y barba característicos'],
  ['Vizsla', 'Cazador húngaro de color dorado'],
  ['Bernés de la Montaña', 'Tricolor perro de montaña'],
  ['Galgo Italiano', 'Mini galgo muy elegante'],
  ['Alaskan Malamute', 'Perro de trineo fuerte y peludo']
];

const CATS = [
  ['Persa', 'Pelo largo y cara chata'],
  ['Siamés', 'Elegante y muy vocal'],
  ['Maine Coon', 'Gato gigante y peludo, muy amable'],
  ['Bengalí', 'Manchas que imitan al leopardo'],
  ['Ragdoll', 'Se deja abrazar como un trapo'],
  ['Sphynx', 'Sin pelo, de piel cálida'],
  ['Británico de pelo corto', 'Robusto y tranquilo'],
  ['Azul Ruso', 'Plateado de ojos verdes'],
  ['Abisinio', 'Activo y de pelaje atigrado'],
  ['Birmano', 'Ojos azules y patas blancas'],
  ['Angora Turco', 'Pelo sedoso y muy juguetón'],
  ['Bosque de Noruega', 'Peludo trepador nórdico'],
  ['Escocés Fold', 'Orejas dobladas hacia delante'],
  ['Devon Rex', 'Pelo rizado y orejas enormes'],
  ['Cornish Rex', 'Rizos suaves y cuerpo espigado'],
  ['Manx', 'Sin cola'],
  ['Oriental', 'Delgado y muy comunicativo'],
  ['Bombay', 'Negro como una pantera'],
  ['Exótico de pelo corto', 'Cara de persa con pelo corto'],
  ['American Shorthair', 'Cazador robusto de pelo corto'],
  ['American Curl', 'Orejas curvadas hacia atrás'],
  ['Balinés', 'Como un siamés de pelo largo'],
  ['Sagrado de Birmania', 'Patas blancas y temperamento manso'],
  ['Ceilán', 'Tricolor originario de Sri Lanka'],
  ['Chartreux', 'Gris azulado de Francia'],
  ['Habana Brown', 'Marrón chocolate'],
  ['Bobtail Japonés', 'Cola en forma de pomo'],
  ['LaPerm', 'Rizos sueltos y suaves'],
  ['Nebelung', 'Gris de pelo largo'],
  ['Selkirk Rex', 'Rizos gruesos de oveja'],
  ['Siberiano', 'Gato de bosque ruso resistente'],
  ['Snowshoe', 'Bicolor con "botas" blancas'],
  ['Somalí', 'Abisinio de pelo largo y cola zorra'],
  ['Tonkinés', 'Siamés de tonos dorados'],
  ['Turco Van', 'Le encanta el agua'],
  ['Burmés', 'Ojos dorados y muy sociable'],
  ['Ojos Azules', 'Rarísimo de ojos azules'],
  ['Peterbald', 'Sin pelo y muy delgado'],
  ['Munchkin', 'Patas cortas'],
  ['Khao Manee', 'Blanco, a veces de ojos dispares'],
  ['Donskoy', 'Sin pelo y arrugado'],
  ['Lykoi', 'Su pelo le da aspecto de hombre lobo'],
  ['Cymric', 'Manx de pelo largo'],
  ['Singapura', 'Muy pequeño y curioso'],
  ['Australian Mist', 'Atigrado de tacto suave'],
  ['York Chocolate', 'Marrón de Nueva York'],
  ['Ukrainian Levkoy', 'Sin pelo y orejas dobladas'],
  ['Serengeti', 'Manchado de aspecto salvaje'],
  ['Savannah', 'Híbrido alto y manchado'],
  ['Chausie', 'Híbrido de gato de jungla'],
  ['Ocicat', 'Manchas de ocelote'],
  ['Egyptian Mau', 'Uno de los gatos más rápidos'],
  ['Korat', 'Gris con corazón de ojos verdes'],
  ['Sokoke', 'Atigrado originario de Kenia'],
  ['Aegeo', 'Isleño bicolor de Grecia'],
  ['British Longhair', 'Británico de pelo largo'],
  ['Highland Fold', 'Fold de pelo largo'],
  ['German Rex', 'Rizos alemanes'],
  ['Bambino', 'Sphynx de patas cortas'],
  ['Toyger', 'Mini tigre doméstico'],
  ['Skookum', 'Munchkin de pelo rizado'],
  ['American Wirehair', 'Pelo duro y áspero'],
  ['Ragamuffin', 'Grande, peludo y dócil'],
  ['Manx Longhair', 'Manx peludo de cola corta']
];

const BIRDS = [
  ['Águila Real', 'Cazadora majestuosa de montaña'],
  ['Águila Calva', 'Símbolo de Estados Unidos'],
  ['Águila Imperial Ibérica', 'Muy escasa, vive en España'],
  ['Águila Harpía', 'Una de las más fuertes del mundo'],
  ['Águila Marcial', 'Grande y de las selvas'],
  ['Águila Coronada', 'Lleva una "corona" de plumas'],
  ['Águila de Steller', 'Gigante de las costas del Pacífico'],
  ['Águila Filipina', 'En peligro crítico de extinción'],
  ['Águila Pescadora', 'Se lanza en picado al agua'],
  ['Águila Culebrera', 'Especialista en comer serpientes'],
  ['Águila Perdicera', 'Caza conejos y perdices'],
  ['Águila de Cola Blanca', 'Gran rapaz marina de cola blanca']
];

const SPECIES = [
  { species: 'Perro', list: DOGS, color: 0xb98a5c, body: 'quad' },
  { species: 'Gato', list: CATS, color: 0x9aa0ad, body: 'quad' },
  { species: 'Ave', list: BIRDS, color: 0xe8e2d0, body: 'bird' }
];

function buildCatalog() {
  const out = [];
  for (const group of SPECIES) {
    for (const [breed, fact] of group.list) {
      out.push({ breed, fact, species: group.species, color: group.color, body: group.body });
    }
  }
  return out;
}

export const PET_CATALOG = buildCatalog();
export const PET_TOTALS = { Perro: DOGS.length, Gato: CATS.length, Ave: BIRDS.length, total: PET_CATALOG.length };

function hashString(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function makePetModel(def) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.85, metalness: 0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.9 });
  const isBird = def.body === 'bird';

  if (isBird) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 9), bodyMat);
    body.scale.set(1.1, 0.9, 1.3);
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 9), bodyMat);
    head.position.set(0, 0.16, -0.3);
    group.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0xffc24a, roughness: 0.6 }));
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.14, -0.5);
    group.add(beak);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.5), bodyMat);
      wing.position.set(side * 0.34, 0.04, 0.02);
      wing.rotation.z = side * 0.18;
      group.add(wing);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.4), bodyMat);
    tail.position.set(0, 0.02, 0.44);
    group.add(tail);
  } else {
    const bodyGeo = THREE.CapsuleGeometry
      ? new THREE.CapsuleGeometry(0.22, 0.36, 4, 8)
      : new THREE.CylinderGeometry(0.22, 0.22, 0.5, 8);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.42;
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 9), bodyMat);
    head.position.set(0, 0.55, -0.34);
    group.add(head);
    const isCat = def.species === 'Gato';
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, isCat ? 0.16 : 0.1, 5), bodyMat);
      ear.position.set(side * 0.11, 0.72, -0.34);
      group.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), darkMat);
      eye.position.set(side * 0.08, 0.57, -0.5);
      group.add(eye);
    }
    for (const lx of [-0.13, 0.13]) {
      for (const lz of [-0.2, 0.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), bodyMat);
        leg.position.set(lx, 0.17, lz);
        group.add(leg);
      }
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, isCat ? 0.5 : 0.3, 6), bodyMat);
    tail.position.set(0, 0.5, 0.38);
    tail.rotation.x = isCat ? 0.9 : 0.5;
    group.add(tail);
  }

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.78, 24),
    new THREE.MeshBasicMaterial({ color: 0x2fffa8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.02;
  aura.userData.petAura = true;
  group.add(aura);

  group.traverse((child) => {
    if (child.isMesh) { child.castShadow = false; child.receiveShadow = false; }
  });
  return group;
}

export class PetSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.world = options.world || null;
    this.terrain = options.terrain || null;
    this.player = options.player || null;
    this.seed = options.seed || 'marcopolo';
    this.isNight = options.isNight || (() => false);
    this.getAim = options.getAim || null;
    this.isFlashlightOn = options.isFlashlightOn || (() => false);
    this.onCapture = options.onCapture || null;
    this.onState = options.onState || null;
    this.onToast = options.onToast || null;
    this.onPhoto = options.onPhoto || null;
    this.getWantedBreed = options.getWantedBreed || null;
    this.maxPets = options.maxPets || 5;
    this.pets = [];
    this.spawnCount = 0;
    this.nextSpawnAt = 0;
    this.captureTarget = null;
    this.captureProgress = 0;
    this.lastHudKey = '';
    this.notifiedTonight = false;
  }

  nextDef() {
    return PET_CATALOG[this.spawnCount % PET_CATALOG.length];
  }

  dispose() {
    for (const pet of this.pets) this.scene.remove(pet.group);
    this.pets = [];
    this.captureTarget = null;
    this.captureProgress = 0;
    this.pushState(null);
  }

  update(dt, now) {
    if (!this.player || !this.world) return;
    if (!this.isNight()) {
      if (this.pets.length) {
        for (const pet of this.pets) this.scene.remove(pet.group);
        this.pets = [];
      }
      this.captureTarget = null;
      this.captureProgress = 0;
      this.notifiedTonight = false;
      this.pushState(null);
      return;
    }
    if (this.pets.length < this.maxPets && now >= this.nextSpawnAt) {
      this.spawnPet(now);
      this.nextSpawnAt = now + 4000;
    }
    const px = this.player.x;
    const pz = this.player.z;
    for (let i = this.pets.length - 1; i >= 0; i--) {
      const pet = this.pets[i];
      const distance = Math.hypot(pet.x - px, pet.z - pz);
      if (distance > 200) {
        this.scene.remove(pet.group);
        this.pets.splice(i, 1);
        continue;
      }
      pet.group.position.y = pet.baseY + Math.sin(now * 0.003 + pet.phase) * 0.05;
      pet.group.lookAt(px, pet.group.position.y, pz);
    }
    this.updateCapture(dt, now);
  }

  bestAimedPet(maxDistance = 22, minDot = 0.95) {
    if (!this.getAim) return null;
    const aim = this.getAim();
    if (!aim || !aim.origin || !aim.dir) return null;
    const origin = aim.origin;
    const direction = aim.dir.clone().normalize();
    let best = null;
    let bestDot = minDot;
    for (const pet of this.pets) {
      const to = pet.group.position.clone();
      to.y += 0.35;
      to.sub(origin);
      const distance = to.length();
      if (distance < 0.2 || distance > maxDistance) continue;
      const dot = to.normalize().dot(direction);
      if (dot > bestDot) { bestDot = dot; best = pet; }
    }
    return best;
  }

  // Llamado al tomar una foto: identifica la mascota apuntada.
  photograph() {
    const pet = this.bestAimedPet(26, 0.94);
    if (!pet) return null;
    pet.photographed = true;
    const def = pet.def;
    if (this.onPhoto) this.onPhoto({ breed: def.breed, species: def.species, fact: def.fact });
    this.pushState({ visible: true, name: def.breed, progress: 0, message: 'Fotografiada · atrápala con la linterna (L)' });
    return { breed: def.breed, species: def.species, fact: def.fact };
  }

  updateCapture(dt, now) {
    const best = this.bestAimedPet(19, 0.965);
    if (!best) {
      this.captureTarget = null;
      this.captureProgress = Math.max(0, this.captureProgress - dt * 1.8);
      this.pushState(null);
      return;
    }
    const def = best.def;
    if (best !== this.captureTarget) {
      this.captureTarget = best;
      this.captureProgress = 0;
    }
    if (!best.photographed) {
      this.pushState({ visible: true, name: def.breed, progress: 0, message: 'Tómale una foto (P) para identificarla' });
      return;
    }
    if (!this.isFlashlightOn()) {
      this.captureProgress = 0;
      this.pushState({ visible: true, name: def.breed, progress: 0, message: 'Enciende la linterna (L)' });
      return;
    }
    this.captureProgress = Math.min(1, this.captureProgress + dt / 1.45);
    this.pushState({
      visible: true,
      name: def.breed,
      progress: this.captureProgress,
      message: this.captureProgress >= 1 ? 'Rescatada' : 'Mantén la linterna apuntando'
    });
    if (this.captureProgress >= 1) this.capturePet(best);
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

  spawnPet(now) {
    const px = this.player.x;
    const pz = this.player.z;
    const yaw = Number.isFinite(this.player.yaw) ? this.player.yaw : 0;
    let spot = null;
    for (let attempt = 0; attempt < 9; attempt++) {
      const spread = 10 + hashString(this.seed + '|petspread|' + this.spawnCount + '|' + attempt) * 16;
      const angle = yaw + (hashString(this.seed + '|petangle|' + this.spawnCount + '|' + attempt) * 2 - 1) * 1.3;
      const x = px + Math.sin(angle) * spread;
      const z = pz + Math.cos(angle) * spread;
      let ground = 0;
      try { ground = this.world.getGround(x, z, this.player.y + 2); }
      catch (e) { ground = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : this.player.y; }
      if (!Number.isFinite(ground) || Math.abs(ground - this.player.y) > 6) continue;
      let blocked = false;
      const colliders = this.world.getCollidersNear ? this.world.getCollidersNear({ x, z }, 2) : [];
      for (const collider of colliders) {
        if (!collider || !collider.min || !collider.max) continue;
        if (x > collider.min.x - 0.4 && x < collider.max.x + 0.4
          && z > collider.min.z - 0.4 && z < collider.max.z + 0.4
          && collider.max.y > ground + 1.2) { blocked = true; break; }
      }
      if (blocked) continue;
      spot = { x, z, ground };
      break;
    }
    if (!spot) {
      const x = px + Math.sin(yaw) * 10;
      const z = pz + Math.cos(yaw) * 10;
      let ground = this.player.y;
      try { ground = this.world.getGround(x, z, this.player.y + 2); } catch (e) { /* noop */ }
      spot = { x, z, ground: Number.isFinite(ground) ? ground : this.player.y };
    }
    this.spawnAt(spot.x, spot.z, spot.ground);
    if (!this.notifiedTonight) {
      this.notifiedTonight = true;
      if (this.onToast) this.onToast('Mascotas perdidas', 'Alguien perdió a su mascota. Tómale una foto (P) y atrápala con la linterna (L).');
    }
  }

  spawnAt(x, z, ground) {
    let def = this.nextDef();
    if (this.getWantedBreed) {
      const wanted = this.getWantedBreed();
      if (wanted) {
        const match = PET_CATALOG.find((p) => p.breed === wanted);
        if (match) def = match;
      }
    }
    const group = makePetModel(def);
    const baseY = ground;
    group.position.set(x, baseY, z);
    this.scene.add(group);
    const pet = {
      id: 'pet_' + this.spawnCount + '_' + Math.floor(hashString(def.breed + this.spawnCount) * 1e6).toString(36),
      def,
      x,
      z,
      baseY,
      phase: hashString(this.seed + '|petphase|' + this.spawnCount) * Math.PI * 2,
      photographed: false,
      group
    };
    this.spawnCount += 1;
    this.pets.push(pet);
    return pet;
  }

  capturePet(pet) {
    const index = this.pets.indexOf(pet);
    if (index >= 0) this.pets.splice(index, 1);
    this.scene.remove(pet.group);
    const record = {
      id: pet.id,
      breed: pet.def.breed,
      species: pet.def.species,
      fact: pet.def.fact,
      capturedAt: Date.now()
    };
    if (this.onCapture) this.onCapture(record);
    this.captureTarget = null;
    this.captureProgress = 0;
    this.pushState(null);
  }

  debug() {
    return {
      active: this.pets.length,
      breeds: this.pets.map((pet) => pet.def.breed),
      progress: this.captureProgress,
      target: this.captureTarget ? this.captureTarget.def.breed : null
    };
  }
}
