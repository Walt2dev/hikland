// weather.js - Lluvia, nieve y hojas otoñales por estación y bioma.
import * as THREE from 'three';

const BUDGET = { baja: 160, media: 320, alta: 520 };

function makePoints(count, color, size, opacity) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 70;
    positions[i * 3 + 1] = Math.random() * 40 - 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    speeds[i] = 0.7 + Math.random() * 0.9;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color, size, sizeAttenuation: true, transparent: true, opacity: 0,
    depthWrite: false, fog: true
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  points.userData.speeds = speeds;
  return points;
}

export function weatherFor(seasonKey, biome, dayIndex = 0, dayTime = 0.4) {
  const wave = Math.sin((Number(dayIndex) || 0) * 0.9 + (Number(dayTime) || 0) * 9);
  if (seasonKey === 'winter') {
    const cold = biome === 'cold_plateau' || biome === 'highland';
    if (cold) return { snow: 0.55 + 0.35 * Math.max(0, wave), rain: 0, leaves: 0, overcast: 0.75 };
    return { snow: 0, rain: 0.35 + 0.3 * Math.max(0, wave), leaves: 0, overcast: 0.65 };
  }
  if (seasonKey === 'spring') {
    return { snow: 0, rain: 0.12 + 0.38 * Math.max(0, wave), leaves: 0, overcast: 0.25 + 0.3 * Math.max(0, wave) };
  }
  if (seasonKey === 'summer') {
    const storm = wave > 0.92 ? 0.35 : 0;
    return { snow: 0, rain: storm, leaves: 0, overcast: storm * 0.6 };
  }
  return { snow: 0, rain: 0.08 * Math.max(0, wave), leaves: 0.75, overcast: 0.2 };
}

export function createWeather(scene, opts = {}) {
  const quality = opts.quality || 'media';
  const budget = BUDGET[quality] || BUDGET.media;
  const rain = makePoints(budget, 0x9fd0ff, 0.16, 0);
  const snow = makePoints(Math.floor(budget * 0.7), 0xffffff, 0.28, 0);
  const leaves = makePoints(Math.floor(budget * 0.35), 0xd98a2b, 0.42, 0);
  for (const p of [rain, snow, leaves]) scene.add(p);
  rain.renderOrder = 9;
  snow.renderOrder = 9;
  leaves.renderOrder = 9;

  let state = { snow: 0, rain: 0, leaves: 0, overcast: 0 };
  const wind = new THREE.Vector3(0.6, 0, 0.35);

  function stepSystem(points, dt, intensity, speed, drift, shimmer) {
    const mat = points.material;
    const target = Math.min(1, intensity);
    mat.opacity += (target - mat.opacity) * Math.min(1, dt * 1.5);
    points.visible = mat.opacity > 0.02;
    if (!points.visible) return;
    const pos = points.geometry.attributes.position;
    const arr = pos.array;
    const speeds = points.userData.speeds;
    const n = pos.count;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      arr[j + 1] -= speeds[i] * speed * dt;
      arr[j] += drift.x * dt;
      arr[j + 2] += drift.z * dt;
      if (shimmer) arr[j] += Math.sin((arr[j + 1] + i) * 1.7) * dt * 0.35;
      if (arr[j + 1] < -8) {
        arr[j] = (Math.random() - 0.5) * 70;
        arr[j + 1] = 26 + Math.random() * 10;
        arr[j + 2] = (Math.random() - 0.5) * 70;
      }
    }
    pos.needsUpdate = true;
  }

  function update(dt, focus, seasonKey, biome, dayIndex = 0, dayTime = 0.4) {
    state = weatherFor(seasonKey, biome, dayIndex, dayTime);
    const f = focus || { x: 0, y: 0, z: 0 };
    for (const p of [rain, snow, leaves]) p.position.set(f.x, f.y, f.z);
    stepSystem(rain, dt, state.rain, 22, wind, false);
    stepSystem(snow, dt, state.snow, 3.2, wind.clone().multiplyScalar(0.4), true);
    stepSystem(leaves, dt, state.leaves, 2.4, wind.clone().multiplyScalar(1.6), true);
    return state;
  }

  function dispose() {
    for (const p of [rain, snow, leaves]) {
      scene.remove(p);
      p.geometry.dispose();
      p.material.dispose();
    }
  }

  return { update, dispose, get state() { return state; } };
}
