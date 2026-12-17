// verify_interiors_multifloor.mjs
// Prueba automatizada: coincidencia de pisos con skin exterior, escaleras caminables (2..5),
// elevador 3D (>5 plantas) y cámara de vistas exteriores reales por ventana.

import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const threeUrl = pathToFileURL(path.resolve('C:/xampp/htdocs/jjw/hikland/libs/three/r152/build/three.module.js')).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { shortCircuit: true, url: threeUrl };
    return nextResolve(specifier, context);
  }
});

const THREE = await import('three');
const { getFacadeFloorCount, pickBuildingVariant } = await import('../engine/buildingTextures.js');
const {
  HouseInteriorSystem,
  INTERIOR_ORIGIN,
  ROOM_H,
  FLOOR_WORLD_HEIGHT,
  getTransportModeForFloors
} = await import('../engine/houseInterior.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ✓', name);
}

console.log('=== Verificación Interiores Multinivel + Vistas Exteriores ===');

check('1. Coincidencia exacta de pisos según el skin exterior', () => {
  assert.equal(getFacadeFloorCount('house_baja_1p', 3.6, 'cabin'), 1);
  assert.equal(getFacadeFloorCount('house_cabana_1p', 3.8, 'cabin'), 1);
  assert.equal(getFacadeFloorCount('house_artdeco', 6.2, 'house'), 2);
  assert.equal(getFacadeFloorCount('house_mediterranea', 6.5, 'house'), 2);
  assert.equal(getFacadeFloorCount('urban_1920', 14, 'building'), 4);
  assert.equal(getFacadeFloorCount('urban_1950', 16, 'building'), 5);
  assert.equal(getFacadeFloorCount('urban_2000', 20, 'building'), 6);
  assert.equal(getFacadeFloorCount('torre_cristal', 24, 'building'), 7);
  assert.equal(getFacadeFloorCount('urban_torre_10', 30, 'building'), 10);
  assert.equal(getFacadeFloorCount('torre_roja', 34, 'building'), 12);
});

check('2. Selección de variante coherente con la altura de casa/edificio', () => {
  const r = () => 0.2;
  assert.equal(getFacadeFloorCount(pickBuildingVariant('countryside', r, false, 3.6), 3.6, 'cabin'), 1);
  assert.equal(getFacadeFloorCount(pickBuildingVariant('countryside', r, false, 6.2), 6.2, 'house'), 2);
  assert.equal(getFacadeFloorCount(pickBuildingVariant('urban_coast', r, true, 28), 28, 'building'), 10);
});

check('3. Regla de transporte: 1 planta libre, 2..5 escaleras, >5 elevador', () => {
  assert.equal(getTransportModeForFloors(1), 'single');
  assert.equal(getTransportModeForFloors(2), 'stairs');
  assert.equal(getTransportModeForFloors(5), 'stairs');
  assert.equal(getTransportModeForFloors(6), 'elevator');
  assert.equal(getTransportModeForFloors(10), 'elevator');
  assert.equal(getTransportModeForFloors(12), 'elevator');
});

check('4. Casa de 2 plantas: escalera 3D caminable sube de PB a Piso 1 y baja de vuelta', () => {
  const scene = new THREE.Scene();
  const sys = new HouseInteriorSystem(scene);
  const spawn = sys.enter({
    houseId: 'casa_2p',
    name: 'Casa Art Déco',
    x: 40, z: -25, baseY: 3.0, w: 8, d: 8, h: 6.4, ry: 0,
    materialKey: 'house_artdeco',
    status: 'empty'
  }, { x: 40, y: 3.0, z: -18, yaw: 0 });

  assert.equal(sys.totalFloors, 2);
  assert.equal(sys.transportMode, 'stairs');
  assert.equal(sys.currentFloor, 0);
  assert.equal(spawn.y, INTERIOR_ORIGIN.y);

  // Caminar por el carril derecho de la escalera (x = +4.2) desde z=+2.4 hasta z=-2.35
  const player = { x: INTERIOR_ORIGIN.x + 4.2, y: INTERIOR_ORIGIN.y, z: INTERIOR_ORIGIN.z + 0.0, velY: 0, onGround: true };
  sys.clampPlayerPosition(player);
  assert.ok(player.y > INTERIOR_ORIGIN.y + 1.5 && player.y < INTERIOR_ORIGIN.y + ROOM_H, 'Debe subir a mitad de escalera');

  // Llegar arriba -> debe promover a Piso 1
  player.z = INTERIOR_ORIGIN.z - 2.3;
  sys.clampPlayerPosition(player);
  assert.equal(sys.currentFloor, 1);
  assert.equal(player.y, INTERIOR_ORIGIN.y + ROOM_H);

  // Bajar de vuelta hacia z=+2.3 -> regresa a PB
  player.z = INTERIOR_ORIGIN.z + 2.3;
  sys.clampPlayerPosition(player);
  assert.equal(sys.currentFloor, 0);
  assert.equal(player.y, INTERIOR_ORIGIN.y);

  sys.exit();
  sys.dispose();
});

check('5. Edificio de 10 plantas: elevador 3D y cámara de ventana a la altura real exacta del mapa', () => {
  const scene = new THREE.Scene();
  const sys = new HouseInteriorSystem(scene);
  sys.enter({
    houseId: 'torre_10',
    name: 'Torre Central 10P',
    x: 120, z: -80, baseY: 5.0, w: 10, d: 10, h: 32, ry: Math.PI / 2,
    materialKey: 'urban_torre_10',
    status: 'empty'
  }, { x: 120, y: 5.0, z: -72, yaw: 0 });

  assert.equal(sys.totalFloors, 10);
  assert.equal(sys.transportMode, 'elevator');
  assert.equal(sys.currentFloor, 0);

  const posePB = sys.getExteriorWindowCameraPose('back', 0);
  assert.ok(Math.abs(posePB.y - (5.0 + 1.85)) < 0.01, 'Altura de ventana PB');

  // Subir al Piso 8 en elevador
  const sp = sys.goToFloor(8);
  assert.ok(sp, 'El elevador debe devolver posición de llegada');
  assert.equal(sys.currentFloor, 8);

  const poseP8 = sys.getExteriorWindowCameraPose('back', 8);
  const expectedY = 5.0 + 8 * FLOOR_WORLD_HEIGHT + 1.85;
  assert.ok(Math.abs(poseP8.y - expectedY) < 0.01, `Altura de ventana Piso 8 (${poseP8.y} vs ${expectedY})`);
  assert.ok(poseP8.lookY < poseP8.y - 3, 'Desde pisos altos la vista se inclina levemente hacia la ciudad');

  // Verificar que tiene ventanas en modo elevador (back, front y side en piso 8)
  const dirs = new Set(sys._windowPlanes.map(w => w.dir));
  assert.ok(dirs.has('back') && dirs.has('front') && dirs.has('side'), 'Debe tener ventanas trasera, frontal y lateral en piso 8');

  sys.exit();
  sys.dispose();
});

check('6. Casa de 1 planta: sin escaleras ni elevador y ventanas listas', () => {
  const scene = new THREE.Scene();
  const sys = new HouseInteriorSystem(scene);
  sys.enter({
    houseId: 'cabana_1p',
    name: 'Cabaña de Planta Baja',
    x: -30, z: 45, baseY: 2.0, w: 6, d: 6, h: 3.6, ry: 0,
    materialKey: 'house_cabana_1p',
    kind: 'cabin',
    status: 'empty'
  }, { x: -30, y: 2.0, z: 50, yaw: 0 });

  assert.equal(sys.totalFloors, 1);
  assert.equal(sys.transportMode, 'single');
  assert.ok(sys._windowPlanes.length >= 2, 'Cabaña debe tener ventana trasera y lateral');
  sys.exit();
  sys.dispose();
});

console.log(`\n✓ TODAS LAS PRUEBAS PASARON (${passed}/6)`);
