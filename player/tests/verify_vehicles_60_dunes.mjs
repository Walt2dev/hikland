// verify_vehicles_60_dunes.mjs - Verifica flota de 60 vehículos, modelos low-poly y física de dunas/saltos/rebotes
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
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};

const THREE = await import('three');
const { OFFICIAL_VEHICLES, VEHICLE_CATEGORIES, VEHICLE_ARCHETYPES } = await import('../engine/vehicleCatalog.js');
const { createVehicle } = await import('../engine/vehicleFactory.js');
const { VehicleManager, getSuspensionProfile } = await import('../engine/vehicles.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// ---------- 1. Catálogo ----------
const ORIGINAL = ['grandi10', 'bocho', 'sedan', 'moto', 'atv4x4', 'pickup', 'tractor', 'jetski', 'mustang', 'sports', 'truck', 'avioneta'];
const ids = OFFICIAL_VEHICLES.map(v => v.id);
assert('Catálogo con 60 vehículos oficiales', OFFICIAL_VEHICLES.length === 60, `n=${OFFICIAL_VEHICLES.length}`);
assert('IDs únicos', new Set(ids).size === ids.length);
assert('12 IDs originales preservados', ORIGINAL.every(id => ids.includes(id)));
assert('48 vehículos nuevos', ids.filter(id => !ORIGINAL.includes(id)).length === 48);
const cats = new Set(OFFICIAL_VEHICLES.map(v => v.category));
for (const c of VEHICLE_CATEGORIES.filter(c => c.id !== 'all')) {
  assert(`Categoría con vehículos: ${c.id}`, cats.has(c.id));
}
assert('Todos los bodyStyle son arquetipos válidos', OFFICIAL_VEHICLES.every(v => VEHICLE_ARCHETYPES.includes(v.bodyStyle)));
const json = JSON.parse(readFileSync(new URL('../content/vehicles.json', import.meta.url), 'utf8'));
assert('vehicles.json sincronizado (60)', json.length === 60 && json.every((v, i) => v.id === ids[i]));
for (const need of ['camion_caja', 'schoolbus_clasico', 'monster_titan', 'trophy_baja1000', 'baja_moto450']) {
  assert(`Incluye ${need}`, ids.includes(need));
}

// ---------- 2. Modelos ----------
function stats(group) {
  let tris = 0, meshes = 0;
  group.traverse(o => {
    if (o.isMesh && o.geometry) {
      meshes++;
      const g = o.geometry;
      tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    }
  });
  return { tris, meshes };
}
let totalTris = 0, buildErrors = 0, maxTris = 0;
const built = {};
for (const v of OFFICIAL_VEHICLES) {
  try {
    const g = createVehicle(THREE, { ...v, presetId: v.id });
    const s = stats(g);
    built[v.id] = { g, s };
    totalTris += s.tris;
    maxTris = Math.max(maxTris, s.tris);
    if (!s.meshes || !(g.userData.wheels || []).length && v.bodyStyle !== 'jetski' && v.bodyStyle !== 'avioneta') {
      buildErrors++;
      console.error('Sin mallas/ruedas:', v.id);
    }
  } catch (err) {
    buildErrors++;
    console.error('Error creando', v.id, err.message);
  }
}
const avgTris = totalTris / OFFICIAL_VEHICLES.length;
assert('Los 60 vehículos se construyen sin errores', buildErrors === 0, `errores=${buildErrors}`);
assert('Low-poly: promedio < 6000 tris', avgTris < 6000, `avg=${avgTris.toFixed(0)} max=${maxTris}`);
const pk = built.pickup && built.pickup.g;
assert('Pick Up 4×4 tiene chasis suspendido separado de ruedas', pk && pk.userData.chassis && pk.userData.wheels.length >= 4);
const monster = OFFICIAL_VEHICLES.find(v => v.id === 'monster_titan');
assert('Monster Truck con llantas gigantes (R ≥ 0.90)', monster.wheelRadius >= 0.9, `R=${monster.wheelRadius}`);
const bus = OFFICIAL_VEHICLES.find(v => v.id === 'schoolbus_clasico');
assert('Autobús escolar largo (≥ 5.5 m)', bus.length >= 5.5, `L=${bus.length}`);
const tt = built.trophy_baja1000 && built.trophy_baja1000.s;
assert('Trophy Truck Baja 1000 con más detalle que un sedán', tt && tt.meshes > built.sedan.s.meshes, `tt=${tt && tt.meshes} sedan=${built.sedan.s.meshes}`);

// ---------- 3. Física de dunas ----------
// Duna sintética: rampa de 10 m (pendiente 0.30) que termina en una cresta con bajada abrupta.
function duneHeight(x, z) {
  if (z < 20) return 0;
  if (z < 32) return (z - 20) * 0.30;
  if (z < 33) return 3.6 * (33 - z);
  return 0;
}
const world = {
  terrain: { heightAt: duneHeight },
  getCollidersNear: () => [],
  getGround: (x, z) => duneHeight(x, z)
};

function simulateJump(id, startSpeed) {
  const vm = new VehicleManager(new THREE.Scene(), json);
  const preset = vm.getPreset(id);
  const car = vm.buildCar(vm.paramsFromPreset(preset), preset, 0, 0, 0, null, 0);
  car.fuel = car.capacity;
  car.speed = startSpeed;
  const dt = 1 / 60;
  const rec = { maxRampPitch: 0, launched: false, peakAbove: 0, maxDroop: 0, minSusp: 0, landed: false, rebound: false, suspRecovered: false, finalOnGround: false };
  let landedOnce = false;
  for (let i = 0; i < 60 * 6; i++) {
    vm.updateCar(car, dt, { throttle: 1 }, world, i * 16, {});
    const g = duneHeight(car.x, car.z);
    if (car.onGround && car.z > 22 && car.z < 31) rec.maxRampPitch = Math.max(rec.maxRampPitch, car.pitch);
    if (!car.onGround) {
      rec.launched = true;
      rec.peakAbove = Math.max(rec.peakAbove, car.y - g);
      rec.maxDroop = Math.max(rec.maxDroop, car.wheelDroop);
      if (landedOnce && car.vy > 0) rec.rebound = true;
    }
    if (car.landed) { landedOnce = true; rec.landed = true; }
    if (landedOnce) {
      rec.minSusp = Math.min(rec.minSusp, car.suspOffset);
      if (rec.minSusp < -0.05 && car.suspOffset > rec.minSusp * 0.4) rec.suspRecovered = true;
    }
  }
  rec.finalOnGround = car.onGround;
  rec.finalSusp = car.suspOffset;
  return rec;
}

for (const [id, speed] of [['moto_cross', 22], ['atv4x4', 20], ['trophy_baja1000', 26], ['monster_titan', 22], ['pickup', 22]]) {
  const r = simulateJump(id, speed);
  const tag = `[${id}]`;
  assert(`${tag} sube la duna inclinándose (pitch > 0.08)`, r.maxRampPitch > 0.08, `pitch=${r.maxRampPitch.toFixed(3)}`);
  assert(`${tag} despega en la cresta`, r.launched);
  assert(`${tag} altura de vuelo > 0.5 m`, r.peakAbove > 0.5, `peak=${r.peakAbove.toFixed(2)}`);
  assert(`${tag} ruedas cuelgan en el aire`, r.maxDroop > 0.05, `droop=${r.maxDroop.toFixed(3)}`);
  assert(`${tag} aterriza comprimiendo suspensión`, r.landed && r.minSusp < -0.05, `minSusp=${r.minSusp.toFixed(3)}`);
  assert(`${tag} rebote natural (rebote o recuperación del resorte)`, r.rebound || r.suspRecovered, `rebound=${r.rebound} recovered=${r.suspRecovered}`);
  assert(`${tag} se asienta al final`, r.finalOnGround && Math.abs(r.finalSusp) < 0.08, `susp=${r.finalSusp.toFixed(3)}`);
}
const monsterRun = simulateJump('monster_titan', 24);
assert('Monster Truck da un rebote real tras el impacto', monsterRun.rebound);
const pBus = getSuspensionProfile('schoolbus');
const pTT = getSuspensionProfile('trophy');
assert('Trophy Truck con más recorrido y rebote que el autobús', pTT.travel > pBus.travel && pTT.rest > pBus.rest);

// Terreno plano: nada de saltos fantasma
{
  const vm = new VehicleManager(new THREE.Scene(), json);
  const preset = vm.getPreset('sedan');
  const car = vm.buildCar(vm.paramsFromPreset(preset), preset, 0, 0, 0, null, 0);
  car.fuel = car.capacity;
  const flat = { terrain: { heightAt: () => 0 }, getCollidersNear: () => [], getGround: () => 0 };
  let air = false;
  for (let i = 0; i < 300; i++) { vm.updateCar(car, 1 / 60, { throttle: 1, steer: i > 150 ? 1 : 0 }, flat, i * 16, {}); if (!car.onGround) air = true; }
  assert('Terreno plano: sin despegues fantasma', !air);
}

const failed = results.filter(r => !r.ok);
console.log(`\nVehículos 60 + Dunas: ${results.length - failed.length}/${results.length} pruebas OK  (avg ${avgTris.toFixed(0)} tris, max ${maxTris})`);
if (failed.length) process.exit(1);
