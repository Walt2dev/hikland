import * as THREE from 'three';
import { SEA_LEVEL } from './terrain.js';

const CHUNK_SIZE = 64;
const FALLBACK_TYPES = [
  { id: 'crate', name: 'Caja de madera', material: 'wood', shape: 'box', health: 42, size: [1.25, 1.15, 1.25], color: '#9b6b3d', fragments: 10, fragmentColor: '#b98552', dropChance: 0.55, dropType: 'light', explosive: false, respawn: 28 },
  { id: 'barrel_metal', name: 'Barril metálico', material: 'metal', shape: 'cylinder', health: 72, size: [0.8, 1.15, 0.8], color: '#7f8996', fragments: 9, fragmentColor: '#8c98a8', dropChance: 0.35, dropType: 'heavy', explosive: true, respawn: 34 },
  { id: 'container', name: 'Contenedor', material: 'metal', shape: 'box', health: 135, size: [2.5, 1.55, 1.2], color: '#5d716e', fragments: 14, fragmentColor: '#738b87', dropChance: 0.8, dropType: 'medium', explosive: false, respawn: 40 },
  { id: 'glass_panel', name: 'Cristal', material: 'glass', shape: 'box', health: 18, size: [1.35, 1.9, 0.12], color: '#73c8d8', fragments: 16, fragmentColor: '#a8e8f2', dropChance: 0.25, dropType: 'light', explosive: false, respawn: 20 },
  { id: 'metal_debris', name: 'Chatarra metálica', material: 'metal', shape: 'box', health: 95, size: [1.4, 0.7, 0.9], color: '#56606a', fragments: 8, fragmentColor: '#788590', dropChance: 0.45, dropType: 'medium', explosive: false, respawn: 30 },
  { id: 'crate_stack', name: 'Pila de cajas', material: 'wood', shape: 'box', health: 76, size: [1.7, 1.7, 1.1], color: '#8a5d34', fragments: 13, fragmentColor: '#a97a4a', dropChance: 0.65, dropType: 'medium', explosive: false, respawn: 32 }
];

let destructibleConfig = FALLBACK_TYPES;
let loadPromise = null;

export function loadDestructibleConfig() {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const url = new URL('../content/destructibles.json', import.meta.url);
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('No se pudo cargar destructibles.json');
      const data = await res.json();
      if (data && Array.isArray(data.types) && data.types.length) destructibleConfig = data.types;
    } catch (e) {
      destructibleConfig = FALLBACK_TYPES;
    }
    return destructibleConfig;
  })();
  return loadPromise;
}

export function getDestructibleTypes() {
  return destructibleConfig.map(t => ({ ...t }));
}

export function getDestructibleType(id) {
  return destructibleConfig.find(t => t.id === id) || destructibleConfig[0];
}

class FragmentPool {
  constructor(scene, capacity = 100) {
    this.scene = scene;
    this.capacity = capacity;
    this.dummy = new THREE.Object3D();
    this.parts = Array.from({ length: capacity }, () => ({
      active: false, life: 0, maxLife: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0, spin: 0, scale: 0
    }));
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.18, flatShading: true });
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.count = capacity;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    for (let i = 0; i < capacity; i++) {
      this.dummy.position.set(0, -1000, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
    this.cursor = 0;
  }

  spawn(x, y, z, color, count, budget) {
    const max = Math.min(count, budget || 8);
    const c = new THREE.Color(color || 0xffffff);
    for (let i = 0; i < max; i++) {
      let index = -1;
      for (let n = 0; n < this.capacity; n++) {
        const candidate = (this.cursor + n) % this.capacity;
        if (!this.parts[candidate].active) { index = candidate; break; }
      }
      if (index < 0) index = this.cursor % this.capacity;
      this.cursor = (index + 1) % this.capacity;
      const p = this.parts[index];
      p.active = true;
      p.life = p.maxLife = 1.2 + Math.random() * 1.4;
      p.x = x + (Math.random() - 0.5) * 0.7;
      p.y = y + Math.random() * 0.7;
      p.z = z + (Math.random() - 0.5) * 0.7;
      p.vx = (Math.random() - 0.5) * 5.2;
      p.vy = 1.6 + Math.random() * 4.2;
      p.vz = (Math.random() - 0.5) * 5.2;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.spin = (Math.random() - 0.5) * 5;
      p.scale = 0.12 + Math.random() * 0.2;
      this.mesh.setColorAt(index, c);
    }
    this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    for (let i = 0; i < this.capacity; i++) {
      const p = this.parts[i];
      if (!p.active) {
        this.dummy.position.set(0, -1000, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.position.set(0, -1000, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.vy -= 9.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.spin * dt;
      p.ry += p.spin * 0.7 * dt;
      const fade = Math.min(1, p.life / 0.35);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.setScalar(p.scale * fade);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  get activeCount() {
    let n = 0;
    for (const p of this.parts) if (p.active) n++;
    return n;
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export class DestructibleSystem {
  constructor(scene, world, terrain, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.terrain = terrain;
    this.maxProps = opts.maxProps || 34;
    this.maxFragments = opts.maxFragments || 90;
    this.particleBudget = opts.particleBudget || 8;
    this.onDropAmmo = opts.onDropAmmo || (() => {});
    this.onExplosion = opts.onExplosion || (() => {});
    this.onDestroyed = opts.onDestroyed || (() => {});
    this.props = [];
    this.hitMeshes = [];
    this.chunks = new Set();
    this.time = 0;
    this.geometries = new Map();
    this.materials = new Map();
    this.fragments = new FragmentPool(scene, Math.max(40, this.maxFragments * 2));
    this.flashes = [];
  }

  geometryFor(type) {
    const key = type.shape + ':' + type.size.join('x');
    if (this.geometries.has(key)) return this.geometries.get(key);
    let geo;
    if (type.shape === 'cylinder') {
      geo = new THREE.CylinderGeometry(type.size[0] / 2, type.size[0] / 2, type.size[1], 10, 1);
    } else {
      geo = new THREE.BoxGeometry(type.size[0], type.size[1], type.size[2]);
    }
    this.geometries.set(key, geo);
    return geo;
  }

  materialFor(type) {
    if (this.materials.has(type.id)) return this.materials.get(type.id);
    const glass = type.material === 'glass';
    const mat = new THREE.MeshStandardMaterial({
      color: type.color,
      roughness: glass ? 0.12 : (type.material === 'metal' ? 0.55 : 0.82),
      metalness: type.material === 'metal' ? 0.5 : 0.08,
      transparent: glass,
      opacity: glass ? 0.58 : 1,
      flatShading: true
    });
    this.materials.set(type.id, mat);
    return mat;
  }

  validSpot(x, z, clearance = 1.7) {
    if (this.world.bounds) {
      const hw = this.world.bounds.halfW - 2;
      const hd = this.world.bounds.halfD - 2;
      if (x < -hw || x > hw || z < -hd || z > hd) return false;
    }
    const ground = this.world.getGround(x, z, 0);
    if (ground < SEA_LEVEL + 0.3) return false;
    const colliders = this.world.getCollidersNear({ x, z }, clearance + 3);
    for (const c of colliders) {
      if (x + clearance > c.min.x && x - clearance < c.max.x
        && z + clearance > c.min.z && z - clearance < c.max.z
        && ground + 2 > c.min.y && ground < c.max.y + 0.3) return false;
    }
    return true;
  }

  createCollider(prop, type, ground) {
    const hx = type.size[0] / 2;
    const hy = type.size[1] / 2;
    const hz = type.size[2] / 2;
    return {
      min: new THREE.Vector3(prop.x - hx, ground, prop.z - hz),
      max: new THREE.Vector3(prop.x + hx, ground + type.size[1], prop.z + hz),
      destructible: prop
    };
  }

  createProp(typeId, x, z, chunkKey) {
    const type = getDestructibleType(typeId);
    const ground = this.world.getGround(x, z, 0);
    const mesh = new THREE.Mesh(this.geometryFor(type), this.materialFor(type));
    mesh.position.set(x, ground + type.size[1] / 2, z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const prop = {
      id: 'prop_' + type.id + '_' + Math.floor(Math.random() * 1e9),
      type,
      mesh,
      x,
      z,
      y: ground,
      chunkKey,
      health: type.health,
      maxHealth: type.health,
      active: true,
      destroyed: false,
      respawnAt: 0,
      flash: 0,
      baseScale: mesh.scale.clone(),
      collider: null
    };
    mesh.userData = { kind: 'destructible', entity: prop };
    prop.collider = this.createCollider(prop, type, ground);
    this.world.staticColliders.push(prop.collider);
    this.scene.add(mesh);
    this.props.push(prop);
    this.hitMeshes.push(mesh);
    return prop;
  }

  registerChunk(chunk) {
    if (!chunk || this.chunks.has(chunk.key)) return;
    this.chunks.add(chunk.key);
    if (this.props.filter(p => p.active).length >= this.maxProps) return;
    const chance = 0.36;
    const count = Math.random() < 0.12 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      if (Math.random() > chance) continue;
      if (this.props.filter(p => p.active).length >= this.maxProps) break;
      const baseX = chunk.cx * CHUNK_SIZE + CHUNK_SIZE / 2;
      const baseZ = chunk.cz * CHUNK_SIZE + CHUNK_SIZE / 2;
      let placed = false;
      for (let n = 0; n < 12 && !placed; n++) {
        const x = baseX + (Math.random() - 0.5) * CHUNK_SIZE * 0.7;
        const z = baseZ + (Math.random() - 0.5) * CHUNK_SIZE * 0.7;
        if (!this.validSpot(x, z, 1.9)) continue;
        const types = destructibleConfig;
        const type = types[Math.floor(Math.random() * types.length)];
        this.createProp(type.id, x, z, chunk.key);
        placed = true;
      }
    }
  }

  unregisterChunk(chunkKey) {
    this.chunks.delete(chunkKey);
    for (const prop of [...this.props]) {
      if (prop.chunkKey === chunkKey) this.removeProp(prop);
    }
  }

  syncLoadedChunks(chunks) {
    const keys = new Set();
    for (const chunk of chunks.values()) {
      keys.add(chunk.key);
      this.registerChunk(chunk);
    }
    for (const key of [...this.chunks]) {
      if (!keys.has(key)) this.unregisterChunk(key);
    }
  }

  removeProp(prop) {
    if (!prop) return;
    if (prop.mesh && prop.mesh.parent) prop.mesh.parent.remove(prop.mesh);
    if (prop.collider) {
      this.world.staticColliders = this.world.staticColliders.filter(c => c !== prop.collider);
      prop.collider = null;
    }
    this.props = this.props.filter(p => p !== prop);
    this.hitMeshes = this.hitMeshes.filter(m => m !== prop.mesh);
  }

  damage(prop, amount, source = null) {
    if (!prop || !prop.active || prop.destroyed) return 0;
    const applied = Math.min(prop.health, Math.max(0, amount));
    prop.health -= amount;
    prop.flash = 0.12;
    if (prop.health <= 0) {
      prop.health = 0;
      this.destroyProp(prop, source);
    }
    return applied;
  }

  destroyProp(prop, source) {
    if (!prop || prop.destroyed) return;
    prop.destroyed = true;
    prop.active = false;
    prop.mesh.visible = false;
    if (prop.collider) {
      this.world.staticColliders = this.world.staticColliders.filter(c => c !== prop.collider);
      prop.collider = null;
    }
    this.hitMeshes = this.hitMeshes.filter(m => m !== prop.mesh);
    this.fragments.spawn(prop.x, prop.y + prop.type.size[1] * 0.5, prop.z, prop.type.fragmentColor, prop.type.fragments, this.particleBudget);
    if (prop.type.explosive) {
      this.spawnFlash(prop.x, prop.y + 0.8, prop.z, '#ff9a3c');
      this.onExplosion(prop.x, prop.y + 0.8, prop.z, 6.5, 62, source);
      for (const other of [...this.props]) {
        if (other === prop || !other.active) continue;
        if (Math.hypot(other.x - prop.x, other.z - prop.z) < 6.5) this.damage(other, 45, source);
      }
    }
    this.onDestroyed(prop, source);
    if (Math.random() < prop.type.dropChance) {
      this.onDropAmmo(prop.type.dropType, prop.x, prop.z);
    }
    prop.respawnAt = this.time + (prop.type.respawn || 30);
  }

  spawnFlash(x, y, z, color) {
    let flash = this.flashes.find(f => !f.active);
    if (!flash) {
      if (this.flashes.length >= 4) return;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 10, 7),
        new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0, depthWrite: false })
      );
      this.scene.add(mesh);
      flash = { mesh, active: false, life: 0 };
      this.flashes.push(flash);
    }
    flash.active = true;
    flash.life = 0.32;
    flash.mesh.position.set(x, y, z);
    flash.mesh.scale.setScalar(0.35);
    flash.mesh.material.color.set(color);
    flash.mesh.visible = true;
  }

  update(dt) {
    this.time += dt;
    this.fragments.update(dt);
    for (const prop of this.props) {
      if (prop.destroyed) {
        if (prop.respawnAt && this.time >= prop.respawnAt && this.chunks.has(prop.chunkKey)) {
          prop.destroyed = false;
          prop.active = true;
          prop.health = prop.maxHealth;
          prop.mesh.visible = true;
          prop.collider = this.createCollider(prop, prop.type, prop.y);
          this.world.staticColliders.push(prop.collider);
          if (!this.hitMeshes.includes(prop.mesh)) this.hitMeshes.push(prop.mesh);
        }
        continue;
      }
      if (prop.flash > 0) {
        prop.flash = Math.max(0, prop.flash - dt);
        const s = 1 + (prop.flash / 0.12) * 0.08;
        prop.mesh.scale.copy(prop.baseScale).multiplyScalar(s);
      } else if (!prop.mesh.scale.equals(prop.baseScale)) {
        prop.mesh.scale.copy(prop.baseScale);
      }
    }
    for (const flash of this.flashes) {
      if (!flash.active) continue;
      flash.life -= dt;
      const t = Math.max(0, flash.life / 0.32);
      flash.mesh.scale.setScalar(0.35 + (1 - t) * 2.8);
      flash.mesh.material.opacity = t * 0.65;
      if (flash.life <= 0) {
        flash.active = false;
        flash.mesh.visible = false;
      }
    }
  }

  getActiveCount() {
    return this.props.filter(p => p.active && !p.destroyed).length + this.fragments.activeCount;
  }

  dispose() {
    for (const prop of [...this.props]) this.removeProp(prop);
    this.fragments.dispose();
    for (const flash of this.flashes) {
      this.scene.remove(flash.mesh);
      flash.mesh.geometry.dispose();
      flash.mesh.material.dispose();
    }
    for (const geo of this.geometries.values()) geo.dispose();
    for (const mat of this.materials.values()) mat.dispose();
    this.flashes = [];
    this.chunks.clear();
  }
}
