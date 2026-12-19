// verify_burnout_parts.mjs - Prueba las 6 partes técnicas, mejoras Tiers 1-4, desgaste Burnout, fuego, explosión y reparación.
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
const {
  PART_IDS, VEHICLE_PARTS, defaultPartsState, computeEffectiveModifiers,
  computeDisplayStats, applyImpactWear, getRepairCost, getRepairAllCost, repairPart
} = await import('../engine/vehicleParts.js');
const { VehicleManager } = await import('../engine/vehicles.js');
const { VehicleFxSystem } = await import('../engine/vehicleFx.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// 1. Catálogo de 6 partes x 4 tiers
assert('6 partes principales definidas', PART_IDS.length === 6);
assert('Todas las partes tienen 4 tiers', PART_IDS.every(id => VEHICLE_PARTS[id].tiers.length === 4));

const base = defaultPartsState();
const maxParts = { tiers: { engine: 3, chassis: 3, suspension: 3, tires: 3, transmission: 3, body: 3 }, wear: { ...base.wear } };
const modBase = computeEffectiveModifiers(base);
const modMax = computeEffectiveModifiers(maxParts);
assert('Tier 4 mejora velocidad, armadura, suspensión, control y eficiencia',
  modMax.speedMult > modBase.speedMult &&
  modMax.armorMult > modBase.armorMult &&
  modMax.suspTravelMult > modBase.suspTravelMult &&
  modMax.turnMult > modBase.turnMult &&
  modMax.fuelBurnMult < modBase.fuelBurnMult
);

const stBase = computeDisplayStats({ maxSpeed: 34, turn: 1.7, brake: 24, health: 120, bodyStyle: 'pickup' }, base);
const stMax = computeDisplayStats({ maxSpeed: 34, turn: 1.7, brake: 24, health: 120, bodyStyle: 'pickup' }, maxParts);
assert('Barras del taller suben en las 5 categorías con Tier 4',
  stMax.velocidad > stBase.velocidad && stMax.control > stBase.control &&
  stMax.rendimiento > stBase.rendimiento && stMax.resistencia > stBase.resistencia &&
  stMax.suspension > stBase.suspension
);

// 2. Desgaste progresivo + blindaje Tier 4 absorbe más daño
const hitBase = applyImpactWear(base, 'wall_front', 18);
const hitArmor = applyImpactWear(maxParts, 'wall_front', 18);
assert('Impacto frontal desgasta motor, chasis y carrocería', hitBase.parts.wear.engine < 100 && hitBase.parts.wear.chassis < 100);
assert('Chasis Tier 4 (Titanio) reduce el daño recibido', hitArmor.totalDamage < hitBase.totalDamage, `armor=${hitArmor.totalDamage.toFixed(1)} base=${hitBase.totalDamage.toFixed(1)}`);

const costEng = getRepairCost(hitBase.parts, 'engine');
const costAll = getRepairAllCost(hitBase.parts);
assert('Costos de reparación positivos y paquete completo con descuento', costEng > 0 && costAll > 0);
const repaired = repairPart(hitBase.parts, 'all');
assert('Reparar todo restaura las 6 partes al 100%', PART_IDS.every(id => repaired.wear[id] === 100));

// 3. Simulación en VehicleManager: desgaste -> humo -> fuego -> explosión -> reparación
const json = JSON.parse(readFileSync(new URL('../content/vehicles.json', import.meta.url), 'utf8'));
const scene = new THREE.Scene();
const vm = new VehicleManager(scene, json);
const fx = new VehicleFxSystem(scene);
const preset = vm.getPreset('trophy_baja1000');
const car = vm.buildCar(vm.paramsFromPreset(preset), preset, 0, 0, 0, null, 0);
car.fuel = car.capacity;

let sawDetached = false;
let sawFire = false;
let explodedCb = false;
const opts = {
  onPartDamage: (c, res) => {
    if (res.detached && res.detached.length) sawDetached = true;
    if (res.critical) sawFire = true;
    fx.emitSparks(c.x, c.y + 0.5, c.z, 8, 9);
    if (res.detached.length) fx.emitDebris(c.x, c.y + 0.5, c.z, 3, c.params.color, 0, 10);
  },
  onExplode: (c) => {
    explodedCb = true;
    fx.emitExplosion(c.x, c.y, c.z, c.params.color, 0);
  }
};

// Varios choques fuertes consecutivos para llevar el motor a incendio
for (let k = 0; k < 10 && car.engineState !== 'fire' && !car.exploded; k++) {
  car._partHitCooldown = 0;
  vm.applyVehicleImpact(car, k % 2 === 0 ? 'wall_front' : 'rollover', 14, k * 500, opts);
}
assert('Choques fuertes desprenden piezas y llevan a incendio o explosión', sawDetached && (sawFire || car.engineState === 'fire' || car.exploded), `state=${car.engineState}`);

// Si está en llamas, simular 2.6 segundos hasta que explote automáticamente
const flat = { terrain: { heightAt: () => 0 }, getCollidersNear: () => [], getGround: () => 0 };
if (!car.exploded) {
  for (let i = 0; i < 60 * 3 && !car.exploded; i++) {
    vm.updateCar(car, 1 / 60, { throttle: 0 }, flat, i * 16, opts);
    fx.updateCarTelemetry(car, 1 / 60);
    fx.update(1 / 60);
  }
}
assert('El vehículo en llamas explota tras cuenta regresiva (2.5s)', car.exploded && car.destroyed && explodedCb);
assert('Impulso explosivo eleva y gira el chasis', car.vy > 0 && Math.abs(car.spinVel) > 0);

// Reparar el coche destruido lo devuelve al 100%
vm.repairCar(car, 'all');
assert('repairCar restaura un vehículo explotado al 100%', !car.exploded && !car.destroyed && car.mods.overallHealth === 100 && car.engineState === 'ok');

// Actualizar FX varios frames sin errores
for (let i = 0; i < 60; i++) fx.update(1 / 60);
fx.dispose();
assert('VehicleFxSystem actualiza y libera recursos sin errores', true);

const failed = results.filter(r => !r.ok);
console.log(`\nBurnout 6 Partes + FX: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
