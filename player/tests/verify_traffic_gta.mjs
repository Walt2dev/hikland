// verify_traffic_gta.mjs - Verifica bloqueo de árboles en carreteras, tráfico GTA, semáforos y expulsión de conductores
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
const { ROAD_SPACING, roadMask } = await import('../engine/terrain.js');
const { VehicleManager } = await import('../engine/vehicles.js');
const { TrafficSystem, getTrafficLightState } = await import('../engine/trafficSystem.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// 1. Verificar guardia central anti-árboles en world.js
const worldSrc = readFileSync(new URL('../engine/world.js', import.meta.url), 'utf8');
assert('addTreeItem bloquea árboles en carretera (roadMask + roadDistance)',
  worldSrc.includes('roadMask(x, z) > 0.01') && worldSrc.includes('roadDistance(x, z) < 5.8')
);

// 2. Ciclo de semáforos NS / EW
assert('Semáforo t=2: NS verde, EW rojo', getTrafficLightState(2).ns === 'green' && getTrafficLightState(2).ew === 'red');
assert('Semáforo t=7: NS amarillo, EW rojo', getTrafficLightState(7).ns === 'yellow' && getTrafficLightState(7).ew === 'red');
assert('Semáforo t=10: NS rojo, EW verde', getTrafficLightState(10).ns === 'red' && getTrafficLightState(10).ew === 'green');

// 3. Spawn en carreteras con conductor NPC visible
const json = JSON.parse(readFileSync(new URL('../content/vehicles.json', import.meta.url), 'utf8'));
const scene = new THREE.Scene();
const terrain = { heightAt: () => 0, roadMask: (x, z) => roadMask(x, z) };
const vm = new VehicleManager(scene, json);
let hijacked = false;
const traffic = new TrafficSystem({ scene, terrain, vehicles: vm, onHijack: () => { hijacked = true; } });

const entry = traffic.spawnTrafficCar(0, 0);
assert('Spawnea vehículo de tráfico en carretera', !!entry && !!entry.car);
assert('Vehículo tiene conductor NPC sentado', !!entry.car.trafficDriver);
assert('Spawnea dentro de carretera (roadMask >= 0.15)', roadMask(entry.car.x, entry.car.z) >= 0.15, `mask=${roadMask(entry.car.x, entry.car.z).toFixed(2)}`);

// 4. Respeto de semáforo rojo antes de la intersección
entry.axis = 'ns';
entry.dir = 1;
entry.car.x = 2.6;
entry.car.z = ROAD_SPACING - 8.0; // justo antes de la línea de alto
entry.car.angle = 0;
entry.speed = 10;
traffic.time = 10; // NS = rojo
for (let i = 0; i < 40; i++) traffic.update(1 / 60, { x: 40, z: ROAD_SPACING });
assert('Frena ante semáforo en rojo', entry.stoppedForLight && entry.speed < 2.0, `spd=${entry.speed.toFixed(2)}`);

// 5. Al cambiar a verde, acelera y avanza
traffic.time = 1.0; // NS = verde
for (let i = 0; i < 40; i++) traffic.update(1 / 60, { x: 40, z: ROAD_SPACING });
assert('Avanza al cambiar semáforo a verde', !entry.stoppedForLight && entry.speed > 4.0, `spd=${entry.speed.toFixed(2)}`);

// 6. Sacar conductor NPC del carro (estilo GTA)
const okPull = traffic.pullDriverOut(entry.car, { x: entry.car.x - 1.5, z: entry.car.z });
assert('Expulsa al conductor NPC del carro y huye a pie', okPull && hijacked && !entry.car.trafficDriver && traffic.fleeing.length === 1);
assert('Vehículo queda disponible para conducir por el jugador', entry.car.ownedByPlayer === true && entry.car.isTraffic === false);

// Animar huida y limpiar
for (let i = 0; i < 30; i++) traffic.update(1 / 60, { x: entry.car.x, z: entry.car.z });
traffic.dispose();

const failed = results.filter(r => !r.ok);
console.log(`\nTráfico GTA + Semáforos + Anti-árboles: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
