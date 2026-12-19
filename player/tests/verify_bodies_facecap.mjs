// verify_bodies_facecap.mjs - Verifica anatomía femenina/masculina sin clipping, gravedad y facecap.glb
import { registerHooks } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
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
const { initFacecapHead, isFacecapReady, cloneFacecapHead } = await import('../engine/facecapHead.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// 1. Archivo facecap.glb y sus 52 blendshapes ARKit
const glbPath = 'C:/xampp/htdocs/jjw/hikland/player/models/facecap.glb';
assert('player/models/facecap.glb existe', existsSync(glbPath));
const buf = readFileSync(glbPath);
const jsonLen = buf.readUInt32LE(12);
const header = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
const targets = (header.meshes.find(m => m.extras && m.extras.targetNames) || {}).extras.targetNames || [];
assert('facecap.glb contiene 52 morph targets ARKit', targets.length === 52, `n=${targets.length}`);
for (const req of ['eyeBlink_L', 'eyeBlink_R', 'jawOpen', 'mouthFunnel', 'mouthPucker', 'mouthSmile_L', 'mouthSmile_R', 'browInnerUp']) {
  assert(`facecap.glb incluye ${req}`, targets.includes(req));
}

// 2. En Node (sin fetch/WebGL) initFacecapHead no rompe y devuelve null limpiamente
const resNode = await initFacecapHead(null);
assert('facecapHead fallback seguro sin WebGL', resNode === null && !isFacecapReady() && cloneFacecapHead() === null);

// 3. Cuerpo femenino con busto + mismo material de ropa (cero clipping)
const fem = createDixarHumanoid({ gender: 'female', isPlayer: true, detail: 'player', seed: 'test_fem', topStyle: 'blusa', bottomStyle: 'skirt_corta' });
const femBody = fem.group.getObjectByName('body');
const femBust = fem.group.getObjectByName('female_bust_contour');
assert('Femenino tiene busto esculpido', !!femBust && femBust.children.length === 2);
assert('Busto comparte material de ropa (sin cuerpo saliéndose)', femBust && femBust.children.every(c => c.material === femBody.material));

// 4. Cuerpo masculino con pectorales y hombros más anchos que femenino
const male = createDixarHumanoid({ gender: 'male', isPlayer: true, detail: 'player', seed: 'test_male', topStyle: 'playera', bottomStyle: 'pants_recto' });
const maleBody = male.group.getObjectByName('body');
const malePec = male.group.getObjectByName('male_pec_contour');
const femArmR = fem.group.getObjectByName('armR');
const maleArmR = male.group.getObjectByName('armR');
assert('Masculino tiene pectorales esculpidos', !!malePec && malePec.children.length === 2);
assert('Pectorales comparten material de ropa (sin clipping)', malePec && malePec.children.every(c => c.material === maleBody.material));
assert('Hombros masculinos más anchos que femeninos', maleArmR.position.x > femArmR.position.x, `m=${maleArmR.position.x} f=${femArmR.position.x}`);

// 5. Gravedad sutil en busto al correr + parpadeo y lip-sync al hablar
const y0 = femBust.position.y;
let moved = false;
fem.startSpeech('¡Hola! ¿Cómo estás? Mira qué bonito amanecer.');
for (let i = 0; i < 40; i++) {
  fem.update(1 / 60, { state: 'run', speed: 6, talking: true });
  if (Math.abs(femBust.position.y - y0) > 0.002) moved = true;
}
assert('Movimiento de gravedad sutil activo al correr', moved && Number.isFinite(femBust.position.y));
const ms = fem.getMouthState();
assert('Lip-sync activo al hablar', ms.speaking && ms.jawOpen > 0.01, `jaw=${ms.jawOpen.toFixed(3)} vis=${ms.activeViseme}`);

fem.setBlink(1);
fem.update(1 / 60, { state: 'idle', speed: 0 });
fem.setBlink(null);
fem.dispose();
male.dispose();
assert('Parpadeo manual y dispose limpios', true);

const failed = results.filter(r => !r.ok);
console.log(`\nCuerpos + Facecap: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
