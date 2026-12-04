import * as THREE from 'three';

export const MELEE_INFO = {
  id: 'melee',
  name: 'Puños',
  damage: 18,
  range: 2.5,
  arc: Math.PI * 0.72,
  cooldown: 0.48,
  knockback: 1.2
};

export const KICK_INFO = {
  id: 'kick',
  name: 'Patada',
  damage: 26,
  range: 2.7,
  arc: Math.PI * 0.5,
  cooldown: 0.85,
  knockback: 2.0
};

export function isMeleeTargetInRange(origin, yaw, target, range = MELEE_INFO.range, arc = MELEE_INFO.arc) {
  if (!origin || !target || target.x === undefined || target.z === undefined) return false;
  const dx = target.x - origin.x;
  const dz = target.z - origin.z;
  const dist = Math.hypot(dx, dz);
  if (dist > range || dist < 0.001) return false;
  const dot = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / dist;
  return dot >= Math.cos(arc * 0.5);
}

export function spawnMeleeFx(scene, x, y, z, yaw, color = '#8df4ff', info = MELEE_INFO) {
  if (!scene) return;
  const geometry = new THREE.RingGeometry(0.28, info.range, 18, 1, -info.arc * 0.5, info.arc);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = yaw;
  mesh.position.set(x, y + 1.0, z);
  scene.add(mesh);
  const start = performance.now();
  const anim = () => {
    const t = (performance.now() - start) / 180;
    if (t >= 1) {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      return;
    }
    mesh.scale.setScalar(0.85 + t * 0.5);
    material.opacity = 0.75 * (1 - t);
    requestAnimationFrame(anim);
  };
  requestAnimationFrame(anim);
}
