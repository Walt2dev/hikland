// verify_perf_face_wardrobe.mjs - Verifica limpieza de rendimiento, armario CSS y rostro Dixar3D con lip-sync
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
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

// Shim mínimo de localStorage para pruebas en Node
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};

const THREE = await import('three');
const { createWeather, weatherFor } = await import('../engine/weather.js');
const { DEFAULT_GRAPHICS } = await import('../engine/graphics.js');
const { initNpcAppearance, createNpcHumanoid } = await import('../engine/npcAppearance.js');
const { createDixarHumanoid, textToVisemeTrack, DIXAR_VISEMES } = await import('../engine/dixarHumanoid.js');
const { CSS_PATTERN_OPTIONS, CLOTH_SWATCHES, cssPatternStyle, defaultPlayerAppearance } = await import('../engine/playerCustomizer.js');
const { CLOTHING_SHOP_DEFS, ClothingShopsSystem } = await import('../engine/clothingShops.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// 1) Sin hormigas en sandbox.js ni mpGame.js
const sandboxSrc = readFileSync('C:/xampp/htdocs/jjw/hikland/player/sandbox.js', 'utf8');
const mpSrc = readFileSync('C:/xampp/htdocs/jjw/hikland/player/engine/mpGame.js', 'utf8');
assert('Sin AntSystem en sandbox.js y mpGame.js', !sandboxSrc.includes('AntSystem') && !mpSrc.includes('AntSystem'));

// 2) Sin partículas pesadas en weather.js
const scene = new THREE.Scene();
const w = createWeather(scene, { quality: 'alta' });
let pointsInScene = 0;
scene.traverse((o) => { if (o.isPoints) pointsInScene++; });
const seasons = ['spring', 'summer', 'autumn', 'winter'];
const allZeroPrecip = seasons.every((s) => {
  const st = weatherFor(s, 'highland', 3, 0.5);
  return st.rain === 0 && st.snow === 0 && st.leaves === 0;
});
assert('Clima sin partículas THREE.Points', pointsInScene === 0 && w.particleCount === 0 && allZeroPrecip, `points=${pointsInScene}`);

// 3) Auto-quality desactivado por defecto para no bajar texturas silenciosamente
assert('autoQuality apagado por defecto', DEFAULT_GRAPHICS.autoQuality === false);

// 4) NPCs sin carga de imágenes PNG + geometrías y materiales compartidos
let fetchCalled = false;
globalThis.fetch = () => { fetchCalled = true; throw new Error('No debería hacer fetch'); };
await initNpcAppearance();
const npcA = createNpcHumanoid({ category: 'city', role: 'merchant', seed: 'npc_a', gender: 'male', skinColor: 0xe8b98f, topColor: 0x224b6e });
const npcB = createNpcHumanoid({ category: 'city', role: 'merchant', seed: 'npc_b', gender: 'male', skinColor: 0xe8b98f, topColor: 0x224b6e });
assert('initNpcAppearance sin fetch PNG', !fetchCalled);
assert('NPCs comparten geometría de cabeza y torso',
  npcA.parts.head.geometry === npcB.parts.head.geometry &&
  npcA.parts.body.geometry === npcB.parts.body.geometry &&
  npcA.parts.head.material === npcB.parts.head.material &&
  npcA.parts.head.material.isMeshLambertMaterial === true
);

// 5) Armario CSS completo (0 URLs PNG, 5 tiendas x 6 atuendos = 30, 10 estampados CSS)
const totalOutfits = CLOTHING_SHOP_DEFS.reduce((acc, s) => acc + s.outfits.length, 0);
const allCssPure = CSS_PATTERN_OPTIONS.every((p) => {
  const css = cssPatternStyle(p.id, 0x224b6e, 0xd99b42);
  return css.includes('background-color:') && !css.includes('.png') && !css.includes('url(');
});
const shops = new ClothingShopsSystem({
  scene: new THREE.Scene(),
  terrain: { heightAt: () => 5, roadMask: () => 0 },
  getDraccoins: () => 500,
  spendDraccoins: () => true
});
const equipRes = shops.buyOrEquipOutfit(CLOTHING_SHOP_DEFS[0].outfits[1]);
const savedPreset = shops.saveCustomPreset('Look Urbano');
assert('Armario CSS 30 atuendos + 10 estampados puros',
  totalOutfits === 30 && CSS_PATTERN_OPTIONS.length === 10 && CLOTH_SWATCHES.length >= 20 && allCssPure &&
  equipRes.ok && equipRes.profile.topPattern === 'rayas_h' && savedPreset.topPattern === 'rayas_h',
  `outfits=${totalOutfits}, pats=${CSS_PATTERN_OPTIONS.length}`
);
assert('Perfil por defecto incluye topPattern y bottomPattern',
  defaultPlayerAppearance().topPattern === 'liso' && defaultPlayerAppearance().bottomPattern === 'liso'
);

// 6) Rostro realista Dixar3D con mandíbula/labios/dientes y lip-sync por visemas en español
const speaker = createDixarHumanoid({ isPlayer: false, detail: 'npc', seed: 'luthier_mar', gender: 'female' });
const track = textToVisemeTrack('¡Hola! ¿Cómo estás hoy en Hikland?');
const visemeSet = new Set(track.map((t) => t.v));
assert('Secuencia de visemas Dixar3D en español',
  track.length >= 15 && visemeSet.has('O') && visemeSet.has('aa') && visemeSet.has('E') && visemeSet.has('SS') && Object.keys(DIXAR_VISEMES).length === 15,
  `len=${track.length}, visemes=${[...visemeSet].join(',')}`
);

speaker.startSpeech('¡Hola amigo! ¿Cómo estás hoy en Hikland?');
let maxJawOpen = 0;
let sawCavity = false;
let sawTeeth = false;
let maxBrowLift = 0;
for (let i = 0; i < 45; i++) {
  speaker.update(0.035, { state: 'idle', speed: 0, talking: true });
  const ms = speaker.getMouthState();
  if (ms.jawOpen > maxJawOpen) maxJawOpen = ms.jawOpen;
  if (ms.browLift > maxBrowLift) maxBrowLift = ms.browLift;
  if (speaker.parts.oralCavity.visible) sawCavity = true;
  if (speaker.parts.upperTeeth.visible) sawTeeth = true;
}
const jawRotDuringSpeech = speaker.parts.jawPivot.rotation.x;
speaker.stopSpeech();
for (let i = 0; i < 20; i++) speaker.update(0.04, { state: 'idle', speed: 0 });
const closedState = speaker.getMouthState();
assert('Rostro Dixar3D gesticula boca, dientes y cejas al hablar y cierra al terminar',
  speaker.hasDixarFace && maxJawOpen > 0.35 && sawCavity && sawTeeth && maxBrowLift > 0.2 && closedState.jawOpen < 0.05 && !speaker.parts.oralCavity.visible,
  `maxJaw=${maxJawOpen.toFixed(2)}, cavity=${sawCavity}, teeth=${sawTeeth}, brow=${maxBrowLift.toFixed(2)}, closedJaw=${closedState.jawOpen.toFixed(3)}, jawRot=${jawRotDuringSpeech.toFixed(3)}`
);

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ passed: failed.length === 0, total: results.length, failed: failed.length, results }, null, 2));
if (failed.length) process.exit(1);
