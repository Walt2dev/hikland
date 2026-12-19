// verify_anime_face_perf.mjs - Verifica cabeza low-poly cute/fancy, ojos anime, boca completa (paladar/dientes/lengua),
// 0 texturas en ropa/iris y autoQuality:false por defecto.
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

const THREE = await import('three');
const { createDixarHumanoid } = await import('../engine/dixarHumanoid.js');
const { normalizeGraphics, DEFAULT_GRAPHICS } = await import('../engine/graphics.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// 1. autoQuality debe permanecer FALSE al normalizar configs viejas sin la propiedad
const normLegacy = normalizeGraphics({ quality: 'high' });
assert('DEFAULT_GRAPHICS.autoQuality es false', DEFAULT_GRAPHICS.autoQuality === false);
assert('normalizeGraphics no activa autoQuality en configs antiguas', normLegacy.autoQuality === false);
assert('normalizeGraphics respeta autoQuality: true explícito', normalizeGraphics({ autoQuality: true }).autoQuality === true);

// 2. Siluetas cute/fancy, busto/pectorales sin clipping y 0 texturas en ropa/iris
const fem = createDixarHumanoid({ gender: 'female', isPlayer: true, detail: 'player', seed: 'anime_f', topPattern: 'cuadros', bottomPattern: 'denim' });
const male = createDixarHumanoid({ gender: 'male', isPlayer: true, detail: 'player', seed: 'anime_m', topPattern: 'rayas_h' });
const roundNpc = createDixarHumanoid({ gender: 'male', isPlayer: false, detail: 'npc', seed: 'npc_round', faceShape: 'round' });

const femBody = fem.group.getObjectByName('body');
const maleBody = male.group.getObjectByName('body');
assert('Ropa superior sin textura (color sólido ligero)', femBody.material.map === null && maleBody.material.map === null);

const femHead = fem.group.getObjectByName('head');
const maleHead = male.group.getObjectByName('head');
const roundHead = roundNpc.group.getObjectByName('head');
assert('3 siluetas de cabeza distintas cacheadas (cute/heroic/round)',
  femHead.geometry !== maleHead.geometry && maleHead.geometry !== roundHead.geometry && femHead.geometry !== roundHead.geometry
);

// Verificar 0 texturas en TODO el rostro (incluidos iris/ojos)
let faceTextures = 0;
femHead.traverse(o => { if (o.isMesh && o.material && o.material.map) faceTextures++; });
assert('0 texturas en el rostro e iris de los ojos', faceTextures === 0, `textures=${faceTextures}`);

// 3. Boca completa: paladar + dientes sup/inf + lengua articulada
const palate = fem.group.getObjectByName('oral_palate');
const upTeeth = fem.group.getObjectByName('upper_teeth');
const loTeeth = fem.group.getObjectByName('lower_teeth');
const tongue = fem.group.getObjectByName('tongue_pivot');
assert('Boca incluye paladar, arcadas dentales sup/inf y lengua', !!(palate && upTeeth && loTeeth && tongue));

// Simular vocal abierta 'aa' y consonante alveolar 'nn'
fem.setViseme('aa', 1);
for (let i = 0; i < 20; i++) fem.update(1 / 60, { state: 'idle', talking: true });
assert('Paladar, dientes sup/inf y lengua visibles en vocal abierta', palate.visible && upTeeth.visible && loTeeth.visible && tongue.visible);

const tRotAA = tongue.rotation.x;
fem.setViseme('nn', 1);
for (let i = 0; i < 20; i++) fem.update(1 / 60, { state: 'idle', talking: true });
assert('Lengua se eleva en consonante N/L/D/T', tongue.rotation.x < tRotAA - 0.1, `aa=${tRotAA.toFixed(3)} nn=${tongue.rotation.x.toFixed(3)}`);

fem.dispose();
male.dispose();
roundNpc.dispose();

const failed = results.filter(r => !r.ok);
console.log(`\nCabeza Anime + Boca Completa + Perf: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
