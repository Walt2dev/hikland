// verify_physique_gym.mjs - Verifica gimnasio al aire libre, musculatura (pectorales/brazos) y panza por exceso calórico
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const THREE_URL = pathToFileURL('C:/xampp/htdocs/jjw/hikland/libs/three/r152/build/three.module.js').href;
const ADDONS_BASE = 'C:/xampp/htdocs/jjw/hikland/libs/three/r152/examples/jsm/';
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { url: THREE_URL, shortCircuit: true };
    if (specifier.startsWith('three/addons/')) {
      return { url: pathToFileURL(ADDONS_BASE + specifier.slice('three/addons/'.length)).href, shortCircuit: true };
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
const { createDixarHumanoid } = await import('../engine/dixarHumanoid.js');
const { PhysiqueSystem } = await import('../engine/physiqueSystem.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

const scene = new THREE.Scene();
const terrain = { heightAt: () => 0 };
const hero = createDixarHumanoid({ gender: 'male', isPlayer: true, detail: 'player', seed: 'gym_hero' });
const gym = new PhysiqueSystem({
  scene, terrain, seed: 'gym_test', spawn: { x: 0, z: 0 },
  onChange: (st) => hero.setPhysique(st)
});

const body = hero.group.getObjectByName('body');
const pec = hero.group.getObjectByName('male_pec_contour');
const armR = hero.group.getObjectByName('armR');
const belly = hero.group.getObjectByName('belly_contour');
assert('Gimnasio 3D creado cerca del spawn', !!scene.getObjectByName('hikland_outdoor_gym'));
assert('Panza oculta inicialmente', belly && !belly.visible);
assert('Panza comparte material de ropa (0 clipping)', belly && belly.material === body.material);

// 1. Comer mucho sin ejercitar -> gana panza
for (let i = 0; i < 6; i++) gym.eatMeal(22);
const fatAfterMeals = gym.getState().fat;
assert('Comer en exceso incrementa grasa y muestra panza', fatAfterMeals > 0.3 && belly.visible && belly.scale.z > 0.6, `fat=${fatAfterMeals.toFixed(2)}`);

// 2. Levantar pesas en el gimnasio -> gana músculo en pectorales y brazos y baja grasa
const pecZ0 = pec.scale.z;
const armX0 = armR.scale.x;
for (let i = 0; i < 6; i++) gym.doWorkout(1);
const stAfterGym = gym.getState();
assert('Gimnasio aumenta músculo y reduce grasa', stAfterGym.muscle > 0.5 && stAfterGym.fat < fatAfterMeals, `m=${stAfterGym.muscle.toFixed(2)} f=${stAfterGym.fat.toFixed(2)}`);
assert('Pectorales y brazos crecen visiblemente', pec.scale.z > pecZ0 + 0.2 && armR.scale.x > armX0 + 0.15, `pecZ=${pec.scale.z.toFixed(2)} armX=${armR.scale.x.toFixed(2)}`);

// 3. Correr quema calorías/grasa
const fatBeforeRun = gym.getState().fat;
for (let i = 0; i < 60 * 5; i++) gym.update(1 / 60, { sprinting: true, moving: true });
assert('Correr reduce grasa/calorías progresivamente', gym.getState().fat <= fatBeforeRun);

gym.dispose();
hero.dispose();

const failed = results.filter(r => !r.ok);
console.log(`\nGimnasio + Musculatura + Panza: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
