// bench_120fps_e2e.mjs - Benchmark end-to-end real de generación de chunks, vehículos y tráfico (presupuesto 120fps = 8.33ms)
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const THREE_URL = pathToFileURL('C:/xampp/htdocs/jjw/hikland/libs/three/r152/build/three.module.js').href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { url: THREE_URL, shortCircuit: true };
    if (specifier.startsWith('three/addons/')) {
      return { url: pathToFileURL('C:/xampp/htdocs/jjw/hikland/libs/three/r152/examples/jsm/' + specifier.slice('three/addons/'.length)).href, shortCircuit: true };
    }
    const clean = specifier.replace(/\?v=[^#]+$/, '');
    if (clean !== specifier) return nextResolve(clean, context);
    return nextResolve(specifier, context);
  }
});

const THREE = await import('three');
const { createTerrain } = await import('../engine/terrain.js');
const { World } = await import('../engine/world.js');
const { VehicleManager } = await import('../engine/vehicles.js');
const { TrafficSystem } = await import('../engine/trafficSystem.js');

const json = JSON.parse(readFileSync(new URL('../content/vehicles.json', import.meta.url), 'utf8'));
const scene = new THREE.Scene();
const terrain = createTerrain('marcopolo');
const world = new World(scene, terrain, { viewRadius: 2, buildBudgetMs: 2.0 });
const vm = new VehicleManager(scene, json);
const traffic = new TrafficSystem({ scene, terrain, vehicles: vm });

// 1. Medir tiempo de buildChunk individual
const chunkTimes = [];
const t0 = performance.now();
for (let i = 0; i < 12; i++) {
  const s = performance.now();
  world.update({ x: i * 96, z: i * 48 });
  chunkTimes.push(performance.now() - s);
}
const maxChunkMs = Math.max(...chunkTimes);
const avgChunkMs = chunkTimes.reduce((a, b) => a + b, 0) / chunkTimes.length;

// 2. Simular conducir 600 frames a 120fps (5 segundos) en Trophy Truck Baja 1000 con tráfico activo
const preset = vm.getPreset('trophy_baja1000');
const car = vm.buildCar(vm.paramsFromPreset(preset), preset, 0, 0, 0, null, 0);
car.fuel = car.capacity;
vm.active = car;

const frameTimes = [];
let hitches8 = 0, hitches16 = 0;
for (let f = 0; f < 600; f++) {
  const fs = performance.now();
  vm.update(1 / 120, { throttle: 1, steer: Math.sin(f * 0.04) * 0.4, turbo: f > 200 && f < 300 }, world, f * 8.33, { advanced: true });
  world.update({ x: car.x, z: car.z });
  traffic.update(1 / 120, { x: car.x, z: car.z });
  const dtMs = performance.now() - fs;
  frameTimes.push(dtMs);
  if (dtMs > 8.33) hitches8++;
  if (dtMs > 16.67) hitches16++;
}
const sorted = [...frameTimes].sort((a, b) => a - b);
const p50 = sorted[Math.floor(sorted.length * 0.50)];
const p95 = sorted[Math.floor(sorted.length * 0.95)];
const p99 = sorted[Math.floor(sorted.length * 0.99)];
const maxF = sorted[sorted.length - 1];

console.log(JSON.stringify({
  chunksLoaded: world.chunks.size,
  chunkBuildMs: { avg: +avgChunkMs.toFixed(2), max: +maxChunkMs.toFixed(2) },
  drive600FramesMs: { p50: +p50.toFixed(3), p95: +p95.toFixed(3), p99: +p99.toFixed(3), max: +maxF.toFixed(2) },
  hitchesOver8ms: hitches8,
  hitchesOver16ms: hitches16,
  estFpsP50: Math.round(1000 / Math.max(0.1, p50)),
  carFinalPos: { x: +car.x.toFixed(1), z: +car.z.toFixed(1), speed: +car.speed.toFixed(1) },
  trafficActive: traffic.cars.length
}, null, 2));

traffic.dispose();
