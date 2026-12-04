import * as THREE from 'three';

export const RALLY_ITEMS = {
  turbo: { id: 'turbo', name: 'Turbo', icon: 'T', color: '#ff9d2d', weight: 4, duration: 2.5 },
  oil: { id: 'oil', name: 'Aceite', icon: 'O', color: '#8d6a45', weight: 3, duration: 12 },
  ray: { id: 'ray', name: 'Rayo', icon: 'R', color: '#8de7ff', weight: 3, duration: 2.5 },
  star: { id: 'star', name: 'Estrella', icon: '★', color: '#ffd166', weight: 2, duration: 5 },
  hook: { id: 'hook', name: 'Gancho', icon: 'G', color: '#ff5fd7', weight: 2, duration: 1.4 },
  monster: { id: 'monster', name: 'Llantas', icon: 'L', color: '#8dff9e', weight: 3, duration: 10 },
  superturbo: { id: 'superturbo', name: 'Súper turbo', icon: 'S', color: '#ffb15c', weight: 0, duration: 4 },
  shield: { id: 'shield', name: 'Escudo', icon: 'E', color: '#7dffae', weight: 3, duration: 4 },
  projectile: { id: 'projectile', name: 'Proyectil', icon: 'P', color: '#ff8a5c', weight: 3, duration: 0 },
  magnet: { id: 'magnet', name: 'Imán', icon: 'M', color: '#a78bfa', weight: 3, duration: 6 }
};

const ITEM_POOL = ['turbo', 'oil', 'ray', 'star', 'hook', 'monster'];
const ROW_POOL = ['turbo', 'shield', 'projectile', 'magnet'];

export function randomRallyItem(rng = Math.random) {
  const total = ITEM_POOL.reduce((sum, id) => sum + (RALLY_ITEMS[id].weight || 1), 0);
  let roll = rng() * total;
  for (const id of ITEM_POOL) {
    roll -= RALLY_ITEMS[id].weight || 1;
    if (roll <= 0) return id;
  }
  return 'turbo';
}

export function randomRowItem(rng = Math.random) {
  const total = ROW_POOL.reduce((sum, id) => sum + (RALLY_ITEMS[id].weight || 1), 0);
  let roll = rng() * total;
  for (const id of ROW_POOL) {
    roll -= RALLY_ITEMS[id].weight || 1;
    if (roll <= 0) return id;
  }
  return 'turbo';
}

function questionTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(5, 12, 24, .78)';
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#ffeaa4';
  ctx.font = 'bold 76px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class ItemBoxSystem {
  constructor(scene, track, opts = {}) {
    this.scene = scene;
    this.track = track;
    this.respawnTime = opts.respawnTime || 8;
    this.pickupRadius = opts.pickupRadius || 2.3;
    this.enableClusters = opts.enableClusters !== false;
    this.boxes = [];
    this.time = 0;
    this.texture = questionTexture();
    this.boxGeo = new THREE.BoxGeometry(1.35, 1.35, 1.35);
    this.ringGeo = new THREE.TorusGeometry(1.05, 0.045, 5, 20);
    this.boxMat = new THREE.MeshStandardMaterial({
      color: 0x224a7a,
      emissive: 0x2c8fff,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.45,
      transparent: true,
      opacity: 0.9
    });
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.8 });
    this.clusterMat = new THREE.MeshStandardMaterial({
      color: 0x1d6a52,
      emissive: 0x1aff9a,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.4,
      transparent: true,
      opacity: 0.92
    });
    const rowDefs = Array.isArray(track.config.itemRows) && track.config.itemRows.length
      ? track.config.itemRows
      : (Array.isArray(track.config.itemBoxes) && track.config.itemBoxes.length
        ? track.config.itemBoxes
        : [0.12, 0.30, 0.50, 0.70, 0.88]);
    const rowLaterals = [-0.33, -0.11, 0.11, 0.33];
    for (const entry of rowDefs) {
      const offset = typeof entry === 'number' ? entry : Number(entry.offset);
      const sample = track.sampleAt(offset);
      for (const lateralFraction of rowLaterals) {
        const lateral = lateralFraction * track.width;
        this.addRowBox(sample.x + sample.nx * lateral, sample.z + sample.nz * lateral, sample.y + 1.25, offset);
      }
    }
    if (this.enableClusters) {
      for (const cluster of track.config.itemClusters || []) {
        const offset = Number(cluster.offset);
        const sample = track.sampleAt(offset);
        const laterals = Array.isArray(cluster.lateral) ? cluster.lateral : [-2.4, -0.8, 0.8, 2.4];
        for (const lateral of laterals) {
          const x = sample.x + sample.nx * Number(lateral);
          const z = sample.z + sample.nz * Number(lateral);
          this.addClusterBox(x, z, sample.y + 1.25, cluster.id || ('cluster_' + this.boxes.length));
        }
      }
    }
  }

  addRowBox(x, z, baseY, rowOffset) {
    const group = new THREE.Group();
    group.position.set(x, baseY, z);
    const box = new THREE.Mesh(this.boxGeo, this.boxMat);
    box.castShadow = true;
    group.add(box);
    const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, transparent: true, depthWrite: false }));
    sprite.position.y = 1.15;
    sprite.scale.set(1.2, 1.2, 1);
    group.add(sprite);
    this.scene.add(group);
    this.boxes.push({
      id: 'box_' + this.boxes.length,
      rowOffset,
      x,
      z,
      baseY,
      group,
      box,
      ring,
      cluster: false,
      active: true,
      respawnAt: 0,
      respawnSeconds: 4
    });
  }

  addClusterBox(x, z, baseY, clusterId) {
    const group = new THREE.Group();
    group.position.set(x, baseY, z);
    const box = new THREE.Mesh(this.boxGeo, this.clusterMat);
    box.castShadow = true;
    group.add(box);
    const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, transparent: true, depthWrite: false }));
    sprite.position.y = 1.15;
    sprite.scale.set(1.2, 1.2, 1);
    group.add(sprite);
    this.scene.add(group);
    this.boxes.push({
      id: 'cluster_' + this.boxes.length,
      clusterId,
      x,
      z,
      baseY,
      group,
      box,
      ring,
      cluster: true,
      active: true,
      respawnAt: 0,
      respawnSeconds: this.respawnTime
    });
  }

  update(dt) {
    this.time += dt;
    for (const box of this.boxes) {
      if (!box.active) {
        if (box.respawnAt && performance.now() >= box.respawnAt) {
          box.active = true;
          box.group.visible = true;
          box.group.scale.setScalar(1);
        }
        continue;
      }
      box.group.rotation.y += dt * 1.5;
      box.group.position.y = box.baseY + Math.sin(this.time * 2.2 + box.x * 0.02) * 0.12;
      box.ring.rotation.z += dt * 1.8;
    }
  }

  tryPickup(car, player) {
    if (!car || !player || player.item) return null;
    for (const box of this.boxes) {
      if (!box.active) continue;
      if (box.cluster && player.isLeader) continue;
      if (Math.hypot(car.x - box.x, car.z - box.z) > this.pickupRadius) continue;
      box.active = false;
      box.group.visible = false;
      box.respawnAt = performance.now() + (box.respawnSeconds || this.respawnTime) * 1000;
      return box.cluster ? randomRallyItem() : randomRowItem();
    }
    return null;
  }

  dispose() {
    for (const box of this.boxes) {
      this.scene.remove(box.group);
      box.group.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
    this.boxes = [];
    this.boxGeo.dispose();
    this.ringGeo.dispose();
    this.boxMat.dispose();
    this.clusterMat.dispose();
    this.ringMat.dispose();
    this.texture.dispose();
  }
}
