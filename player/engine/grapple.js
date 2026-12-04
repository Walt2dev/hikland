import * as THREE from 'three';

function rayAabb(origin, direction, collider) {
  const min = collider.min;
  const max = collider.max;
  let tmin = -Infinity;
  let tmax = Infinity;
  let axis = -1;
  let sign = 1;
  const o = [origin.x, origin.y, origin.z];
  const d = [direction.x, direction.y, direction.z];
  const lo = [min.x, min.y, min.z];
  const hi = [max.x, max.y, max.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-7) {
      if (o[i] < lo[i] || o[i] > hi[i]) return null;
      continue;
    }
    const inv = 1 / d[i];
    let t1 = (lo[i] - o[i]) * inv;
    let t2 = (hi[i] - o[i]) * inv;
    let s = -1;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
    if (t1 > tmin) { tmin = t1; axis = i; sign = s; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (tmax < 0 || tmin < 0) return null;
  const normal = new THREE.Vector3();
  if (axis === 0) normal.set(sign, 0, 0);
  else if (axis === 1) normal.set(0, sign, 0);
  else if (axis === 2) normal.set(0, 0, sign);
  return {
    t: tmin,
    point: new THREE.Vector3(
      origin.x + direction.x * tmin,
      origin.y + direction.y * tmin,
      origin.z + direction.z * tmin
    ),
    normal
  };
}

export class GrappleSystem {
  constructor(scene, world, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.range = opts.range || 52;
    this.pullSpeed = opts.pullSpeed || 20;
    this.stopDistance = opts.stopDistance || 2.25;
    this.color = opts.color || '#5ee7ff';
    this.attached = false;
    this.retracting = false;
    this.anchor = null;
    this.anchorNormal = null;
    this.lastTarget = null;
    this.cooldownUntil = 0;

    this.ropeGeo = new THREE.BufferGeometry();
    this.ropePositions = new Float32Array(6);
    this.ropeGeo.setAttribute('position', new THREE.BufferAttribute(this.ropePositions, 3));
    this.ropeMat = new THREE.LineBasicMaterial({ color: this.color, transparent: true, opacity: 0.9 });
    this.rope = new THREE.Line(this.ropeGeo, this.ropeMat);
    this.rope.frustumCulled = false;
    this.rope.visible = false;
    this.scene.add(this.rope);

    this.hook = new THREE.Group();
    this.hook.visible = false;
    const hookMat = new THREE.MeshStandardMaterial({ color: this.color, emissive: this.color, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.7 });
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 6), hookMat);
    spike.rotation.x = Math.PI / 2;
    this.hook.add(spike);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 5, 14), hookMat);
    ring.position.z = -0.2;
    this.hook.add(ring);
    this.scene.add(this.hook);
  }

  findTarget(origin, direction) {
    if (!origin || !direction || !this.world) return null;
    const dir = direction.clone().normalize();
    const colliders = this.world.getCollidersNear({ x: origin.x, z: origin.z }, this.range);
    let best = null;
    let bestDist = this.range;
    for (const collider of colliders) {
      const hit = rayAabb(origin, dir, collider);
      if (!hit || hit.t <= 0.8 || hit.t > bestDist) continue;
      if (Math.abs(hit.normal.y) > 0.72) continue;
      const ground = this.world.getGround(hit.point.x, hit.point.z, hit.point.y);
      if (hit.point.y < ground + 0.35) continue;
      best = { ...hit, collider };
      bestDist = hit.t;
    }
    this.lastTarget = best;
    return best;
  }

  tryAttach(origin, direction) {
    if (this.attached) return false;
    if (performance.now() < this.cooldownUntil) return false;
    const target = this.findTarget(origin, direction);
    if (!target) return false;
    this.attached = true;
    this.retracting = false;
    this.anchor = target.point.clone();
    this.anchorNormal = target.normal.clone();
    this.rope.visible = true;
    this.hook.visible = true;
    return true;
  }

  startRetract() {
    if (!this.attached) return false;
    this.retracting = true;
    return true;
  }

  release() {
    if (!this.attached) return false;
    this.attached = false;
    this.retracting = false;
    this.anchor = null;
    this.anchorNormal = null;
    this.cooldownUntil = performance.now() + 280;
    this.rope.visible = false;
    this.hook.visible = false;
    this.lastTarget = null;
    return true;
  }

  update(dt, pos) {
    if (!this.attached || !pos) return null;
    const next = { x: pos.x, y: pos.y, z: pos.z };
    if (this.retracting) {
      const dx = this.anchor.x - next.x;
      const dy = this.anchor.y - (next.y + 1.15);
      const dz = this.anchor.z - next.z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance <= this.stopDistance) {
        const result = { ...next, finished: true };
        this.release();
        return result;
      }
      const step = Math.min(distance, this.pullSpeed * dt);
      next.x += (dx / distance) * step;
      next.y += (dy / distance) * step;
      next.z += (dz / distance) * step;
      return { ...next, finished: false };
    }
    return { ...next, finished: false };
  }

  updateVisual(pos) {
    if (!this.attached || !this.anchor || !pos) {
      this.rope.visible = false;
      this.hook.visible = false;
      return;
    }
    this.ropePositions[0] = pos.x + 0.16;
    this.ropePositions[1] = pos.y + 1.35;
    this.ropePositions[2] = pos.z + 0.16;
    this.ropePositions[3] = this.anchor.x;
    this.ropePositions[4] = this.anchor.y;
    this.ropePositions[5] = this.anchor.z;
    this.ropeGeo.attributes.position.needsUpdate = true;
    this.rope.visible = true;
    this.hook.position.copy(this.anchor);
    this.hook.visible = true;
    this.rope.material.opacity = this.retracting ? 0.55 : 0.9;
  }

  dispose() {
    this.scene.remove(this.rope);
    this.scene.remove(this.hook);
    this.ropeGeo.dispose();
    this.ropeMat.dispose();
    this.hook.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
