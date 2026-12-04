// loreArtifacts.js - Objetos fisicos del lore con interaccion.
import * as THREE from 'three';

const DEFAULT_ARTIFACTS = [
  {
    id: 'grabadora',
    name: 'Grabadora antigua',
    placeId: 'plaza_central',
    ox: 0,
    oz: -4,
    yOffset: 0.92,
    radius: 2.8,
    mission: 'm01',
    reward: [],
    lines: [
      'La cinta gira. Un zumbido suave llena el aire.',
      '«Una voz recuerda los primeros dias del Eterno Ahora.»',
      '«No habia prisa, solo presencia y caminos por descubrir.»',
      '«Quien escucha, recuerda que siempre se puede elegir la actitud.»',
      'La cinta sigue girando. El Eterno Ahora la reproduce sin pedir nada.'
    ],
    replayLines: [
      'La cinta vuelve a girar en la plaza.',
      '«Siempre estamos. Nunca dejamos. La presencia no lleva reloj.»'
    ]
  }
];

function recorderModel(mats) {
  const group = new THREE.Group();
  group.name = 'artifact_recorder';

  // Pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.7, 14), mats.stone);
  pedestal.position.y = 0.35;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // Cuerpo
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 0.78), mats.body);
  body.position.y = 0.95;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.64), mats.panel);
  top.position.y = 1.23;
  group.add(top);

  // Carretes
  const reelGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16);
  reelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8);
  hubGeo.rotateX(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.035, 0.3, 0.03);
  const reels = [];
  for (const sx of [-0.28, 0.28]) {
    const reel = new THREE.Group();
    reel.position.set(sx, 1.36, 0.02);
    const disc = new THREE.Mesh(reelGeo, mats.reel);
    disc.castShadow = true;
    reel.add(disc);
    const hub = new THREE.Mesh(hubGeo, mats.dark);
    reel.add(hub);
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(spokeGeo, mats.dark);
      spoke.rotation.z = (i / 5) * Math.PI;
      reel.add(spoke);
    }
    group.add(reel);
    reels.push(reel);
  }

  // Casete / cinta
  const cassette = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.24), mats.dark);
  cassette.position.set(0, 1.245, 0.22);
  group.add(cassette);
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.12), mats.green);
  label.position.set(0, 1.25, 0.22);
  group.add(label);

  // Botones y LED
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.12), i === 0 ? mats.green : mats.dark);
    btn.position.set(-0.28 + i * 0.18, 1.265, -0.2);
    group.add(btn);
  }
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x9dffbe, emissive: 0x2bff8a, emissiveIntensity: 1.2 })
  );
  led.position.set(0.44, 1.27, -0.2);
  group.add(led);

  // Rejilla de altavoz
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.02), mats.dark);
    slat.position.set(-0.1, 0.88 + i * 0.05, 0.395);
    group.add(slat);
  }

  // Anillo holografico y marcador
  const holo = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.02, 6, 34),
    new THREE.MeshBasicMaterial({ color: 0x7dffae, transparent: true, opacity: 0.55, depthWrite: false })
  );
  holo.rotation.x = Math.PI / 2;
  holo.position.y = 1.72;
  group.add(holo);
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15),
    new THREE.MeshStandardMaterial({ color: 0xffd966, emissive: 0x664400, emissiveIntensity: 0.85 })
  );
  marker.position.y = 2.05;
  marker.name = 'marker';
  group.add(marker);

  group.rotation.y = Math.PI; // los carretes miran a la puerta (-Z)
  return { group, reels, led, holo, marker };
}

export class LoreArtifactSystem {
  constructor(scene, world, terrain, lore, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.lore = lore;
    this.items = [];
    this.time = 0;
    this.playing = new Set();
    this.mats = {
      stone: new THREE.MeshStandardMaterial({ color: 0x8f7a58, roughness: 0.9, flatShading: true }),
      body: new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.55, metalness: 0.45 }),
      panel: new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.5, metalness: 0.5 }),
      reel: new THREE.MeshStandardMaterial({ color: 0x4a525e, roughness: 0.4, metalness: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.6, metalness: 0.4 }),
      green: new THREE.MeshStandardMaterial({ color: 0x58ff9a, emissive: 0x1fae64, emissiveIntensity: 0.8, roughness: 0.3 })
    };
    const defs = (lore && lore.lore && Array.isArray(lore.lore.artifacts) && lore.lore.artifacts.length)
      ? lore.lore.artifacts
      : DEFAULT_ARTIFACTS;
    for (const def of defs) this.build(def);
  }

  place(def) {
    if (this.lore && this.lore.place) return this.lore.place(def.placeId);
    return null;
  }

  build(def) {
    const place = this.place(def);
    if (!place) return;
    let px;
    let pz;
    if (place.zone === 'village') {
      const v = this.terrain.villageByIndex(place.index || 0);
      px = v.x + (place.ox || 0) + (def.ox || 0);
      pz = v.z + (place.oz || 0) + (def.oz || 0);
    } else {
      px = (place.x || 0) + (def.ox || 0);
      pz = (place.z || 0) + (def.oz || 0);
    }
    const py = this.terrain.heightAt(px, pz) + (def.yOffset !== undefined ? def.yOffset : 0.92);
    const model = recorderModel(this.mats);
    model.group.position.set(px, py, pz);
    this.scene.add(model.group);
    this.items.push({ id: def.id, def, x: px, y: py, z: pz, radius: def.radius || 2.8, model, playing: false });
  }

  get(id) {
    return this.items.find(i => i.id === id) || null;
  }

  isPlayed(id) {
    return !!(this.lore && this.lore.progress && this.lore.progress.flags['artifact_' + id]);
  }

  markPlayed(id) {
    if (this.lore && this.lore.progress) {
      this.lore.progress.flags['artifact_' + id] = true;
      if (typeof this.lore.save === 'function') this.lore.save();
    }
    const item = this.get(id);
    if (item) item.model.marker.visible = false;
  }

  setPlaying(id, on) {
    const item = this.get(id);
    if (item) item.playing = !!on;
  }

  nearest(player) {
    if (!player) return null;
    for (const item of this.items) {
      const dh = Math.hypot(player.x - item.x, player.z - item.z);
      if (dh > item.radius) continue;
      if (Math.abs((player.y || 0) - item.y) > 2.4) continue;
      return item;
    }
    return null;
  }

  prompt(item) {
    if (!item) return '';
    return this.isPlayed(item.id) ? 'E / A: volver a escuchar la cinta' : 'E / A: reproducir la grabadora';
  }

  update(dt, playerPos) {
    this.time += dt;
    for (const item of this.items) {
      const m = item.model;
      const speed = item.playing ? 9 : 0.6;
      for (const reel of m.reels) reel.rotation.z += speed * dt;
      m.holo.rotation.z += dt * (item.playing ? 2.2 : 0.7);
      m.holo.material.opacity = item.playing ? 0.5 + Math.sin(this.time * 6) * 0.25 : 0.45;
      m.marker.visible = !this.isPlayed(item.id);
      if (m.marker.visible) {
        m.marker.position.y = 2.05 + Math.sin(this.time * 2) * 0.09;
        m.marker.rotation.y += dt * 1.6;
      }
      m.led.material.emissiveIntensity = item.playing
        ? 1.1 + Math.sin(this.time * 9) * 0.9
        : 0.6 + Math.sin(this.time * 2.4) * 0.3;
    }
  }

  dispose() {
    for (const item of this.items) {
      this.scene.remove(item.model.group);
      item.model.group.traverse(c => {
        if (c.geometry) c.geometry.dispose();
      });
    }
    this.items = [];
    for (const key of Object.keys(this.mats)) this.mats[key].dispose();
  }
}
