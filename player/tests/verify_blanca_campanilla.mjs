// verify_blanca_campanilla.mjs - Verifica Playa Blanca Campanilla, olas, tortugas y bañistas en Ensenarua
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const THREE_URL = pathToFileURL('C:/xampp/htdocs/jjw/hikland/libs/three/r152/build/three.module.js').href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { url: THREE_URL, shortCircuit: true };
    const clean = specifier.replace(/\?v=[^#]+$/, '');
    if (clean !== specifier) return nextResolve(clean, context);
    return nextResolve(specifier, context);
  }
});

const THREE = await import('three');
const {
  createEnsenaruaCoast,
  ensenaruaCoastHeightOverride,
  ensenaruaCoastColorOverride,
  ENSENARUA_COAST_SPOTS
} = await import('../engine/ensenaruaCoast.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

assert('Spot Blanca Campanilla definido', !!ENSENARUA_COAST_SPOTS.campanilla);
const ySea = ensenaruaCoastHeightOverride(1120, 66, 4);
const yShore = ensenaruaCoastHeightOverride(1120, 94, 4);
const yDry = ensenaruaCoastHeightOverride(1120, 124, 4);
assert('Pendiente suave de arena hacia el mar en Blanca Campanilla', ySea < yShore && yShore < yDry, `sea=${ySea.toFixed(2)} shore=${yShore.toFixed(2)} dry=${yDry.toFixed(2)}`);
assert('Arena blanca nacarada en Blanca Campanilla', ensenaruaCoastColorOverride(1120, 114, 1.8) === '#f4ebd2');

const scene = new THREE.Scene();
const terrain = { heightAt: (x, z) => ensenaruaCoastHeightOverride(x, z, 2.5) };
const coast = createEnsenaruaCoast({ scene, terrain });
const camp = scene.getObjectByName('playa_blanca_campanilla');
assert('Grupo playa_blanca_campanilla creado en escena', !!camp && camp.children.length > 20, `children=${camp ? camp.children.length : 0}`);

// Actualizar animación cerca de la playa (sin errores)
for (let i = 0; i < 60; i++) coast.update(1 / 60, { x: 1120, z: 105 });
coast.dispose();
assert('Animación de olas, tortugas y bañistas corre y libera sin errores', true);

const failed = results.filter(r => !r.ok);
console.log(`\nPlaya Blanca Campanilla: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
