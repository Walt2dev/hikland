function dot2(ax, az, bx, bz) {
  return ax * bx + az * bz;
}

export function carOBB(car, x = car.x, z = car.z, angle = car.angle) {
  const p = car.params || {};
  const width = p.width || car.preset?.width || 1.9;
  const length = p.length || car.preset?.length || 4.2;
  const height = p.height || car.preset?.height || 1.4;
  return {
    x,
    z,
    angle,
    hx: width / 2 + 0.04,
    hz: length / 2 + 0.04,
    height,
    rightX: Math.cos(angle),
    rightZ: -Math.sin(angle),
    forwardX: Math.sin(angle),
    forwardZ: Math.cos(angle),
    y0: car.group ? car.group.position.y : 0,
    y1: (car.group ? car.group.position.y : 0) + height
  };
}

function projectionRadius(obb, ax, az) {
  return obb.hx * Math.abs(dot2(obb.rightX, obb.rightZ, ax, az))
    + obb.hz * Math.abs(dot2(obb.forwardX, obb.forwardZ, ax, az));
}

function hasVerticalOverlap(obb, collider) {
  return obb.y1 > collider.min.y - 0.05 && obb.y0 < collider.max.y + 0.05;
}

export function obbVsAabb(obb, collider) {
  if (!hasVerticalOverlap(obb, collider)) return null;
  const bcx = (collider.min.x + collider.max.x) / 2;
  const bcz = (collider.min.z + collider.max.z) / 2;
  const bhx = (collider.max.x - collider.min.x) / 2;
  const bhz = (collider.max.z - collider.min.z) / 2;
  const dx = obb.x - bcx;
  const dz = obb.z - bcz;
  const axes = [
    [1, 0, bhx, bhz],
    [0, 1, bhx, bhz],
    [obb.rightX, obb.rightZ, bhx, bhz],
    [obb.forwardX, obb.forwardZ, bhx, bhz]
  ];
  let best = null;
  for (const [ax, az, halfX, halfZ] of axes) {
    const dist = Math.abs(dot2(dx, dz, ax, az));
    const rObb = projectionRadius(obb, ax, az);
    const rBox = halfX * Math.abs(ax) + halfZ * Math.abs(az);
    const overlap = rObb + rBox - dist;
    if (overlap <= 0) return null;
    if (!best || overlap < best.depth) {
      const sign = dot2(dx, dz, ax, az) >= 0 ? 1 : -1;
      best = { depth: overlap, nx: ax * sign, nz: az * sign };
    }
  }
  return best;
}

export function obbVsObb(a, b) {
  const acy = a.y0 + a.height / 2;
  const bcy = b.y0 + b.height / 2;
  const ah = a.height / 2;
  const bh = b.height / 2;
  if (Math.abs(acy - bcy) > ah + bh + 0.15) return null;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const axes = [
    [a.rightX, a.rightZ],
    [a.forwardX, a.forwardZ],
    [b.rightX, b.rightZ],
    [b.forwardX, b.forwardZ]
  ];
  let best = null;
  for (const [ax, az] of axes) {
    const dist = Math.abs(dot2(dx, dz, ax, az));
    const overlap = projectionRadius(a, ax, az) + projectionRadius(b, ax, az) - dist;
    if (overlap <= 0) return null;
    if (!best || overlap < best.depth) {
      const sign = dot2(dx, dz, ax, az) >= 0 ? 1 : -1;
      best = { depth: overlap, nx: ax * sign, nz: az * sign };
    }
  }
  return best;
}

export function carWorldVelocity(car) {
  return {
    x: Math.sin(car.angle) * car.speed + (car.knockX || 0),
    z: Math.cos(car.angle) * car.speed + (car.knockZ || 0)
  };
}

export function resolveWorldCollision(car, world, x = car.x, z = car.z, iterations = 3) {
  let px = x;
  let pz = z;
  let hit = false;
  let normal = { x: 0, z: 0 };
  let deepest = 0;
  const reach = Math.max(carOBB(car).hx, carOBB(car).hz) + 6;

  for (let i = 0; i < iterations; i++) {
    const obb = carOBB(car, px, pz);
    const colliders = world.getCollidersNear({ x: px, z: pz }, reach);
    let best = null;
    for (const collider of colliders) {
      const result = obbVsAabb(obb, collider);
      if (result && (!best || result.depth > best.depth)) best = result;
    }
    if (!best) break;
    hit = true;
    px += best.nx * (best.depth + 0.015);
    pz += best.nz * (best.depth + 0.015);
    normal = { x: best.nx, z: best.nz };
    deepest = Math.max(deepest, best.depth);
  }

  return { hit, x: px, z: pz, normal, depth: deepest };
}

export function wallImpactDamage(impact) {
  const effective = Math.max(0, impact - 2.5);
  return Math.min(60, effective * 4.8);
}

export function resolveCarPair(a, b) {
  if (!a || !b || a.destroyed || b.destroyed) return null;
  const oa = carOBB(a);
  const obb = carOBB(b);
  const hit = obbVsObb(oa, obb);
  if (!hit) return null;

  const nx = hit.nx;
  const nz = hit.nz;
  const va = carWorldVelocity(a);
  const vb = carWorldVelocity(b);
  const vaNormal = va.x * nx + va.z * nz;
  const vbNormal = vb.x * nx + vb.z * nz;
  const approachA = Math.max(0, vaNormal - Math.max(0, vbNormal));
  const approachB = Math.max(0, -vbNormal - Math.max(0, -vaNormal));
  const closing = approachA + approachB;

  const massA = a.mass || 1200;
  const massB = b.mass || 1200;
  const total = massA + massB;
  const scaleA = Math.max(0.62, Math.min(1.65, (2 * massB) / total));
  const scaleB = Math.max(0.62, Math.min(1.65, (2 * massA) / total));

  const effA = Math.max(0, approachA - 1.2);
  const effB = Math.max(0, approachB - 1.2);
  const victimDamageA = effB * 4.4 * scaleA;
  const victimDamageB = effA * 4.4 * scaleB;
  const selfDamageA = effA * 1.15 * scaleA;
  const selfDamageB = effB * 1.15 * scaleB;
  const damageA = Math.min(70, victimDamageA + selfDamageA);
  const damageB = Math.min(70, victimDamageB + selfDamageB);

  const pushA = hit.depth * (massB / total);
  const pushB = hit.depth * (massA / total);
  a.x -= nx * (pushA + 0.02);
  a.z -= nz * (pushA + 0.02);
  b.x += nx * (pushB + 0.02);
  b.z += nz * (pushB + 0.02);

  const impulse = Math.min(1, closing / 18);
  if (impulse > 0.01) {
    a.speed *= 1 - 0.42 * impulse;
    b.speed *= 1 - 0.42 * impulse;
    const knock = 2.2 + closing * 0.5;
    a.knockX -= nx * knock * (massB / total);
    a.knockZ -= nz * knock * (massB / total);
    b.knockX += nx * knock * (massA / total);
    b.knockZ += nz * knock * (massA / total);
  }

  return {
    hit: true,
    depth: hit.depth,
    normal: { x: nx, z: nz },
    approachA,
    approachB,
    closing,
    damageA,
    damageB,
    victimDamageA,
    victimDamageB,
    selfDamageA,
    selfDamageB
  };
}
