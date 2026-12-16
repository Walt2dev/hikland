// player/tests/verify_world_fase5.mjs
// Suite automatizada reproducible de Fase 5 (HIKLAND · Mundo Vivo y Narrativa Integrada).
// Verifica el enlace vertical completo entre Economía 1.1 + Territorio Vivo + Sociedad + Alma v2.
// Ejecutar: node player/tests/verify_world_fase5.mjs

import { HiklandSoulSystem } from '../engine/soulEngine.js';
import { CoreEconomySystem } from '../engine/coreEconomy.js';
import { LivingTerritorySystem } from '../engine/livingTerritory.js';
import { SocietyNetworkSystem, NEIGHBORHOOD_PROJECTS } from '../engine/societyNetwork.js';
import { buildSavePayload } from '../engine/saveGame.js';

const failures = [];
const assert = (cond, msg) => { if (!cond) failures.push(msg); };

let day = 0;
let coins = 1000;
let dawnEvents = 0;
let constellations = 0;

const eco = new CoreEconomySystem({
  seed: 'f5_' + Date.now(),
  getDayIndex: () => day,
  getDraccoins: () => coins,
  awardDraccoins: (a) => { coins += a; },
  spendDraccoins: (a) => { if (coins < a) return false; coins -= a; return true; }
});
const lt = new LivingTerritorySystem({
  seed: 'f5_' + Date.now(),
  coreEconomy: eco,
  getDayIndex: () => day,
  awardDraccoins: (a) => { coins += a; }
});
const soc = new SocietyNetworkSystem({
  seed: 'f5_' + Date.now(),
  coreEconomy: eco,
  livingTerritory: lt,
  getDayIndex: () => day,
  awardDraccoins: (a) => { coins += a; }
});

const snapFn = () => ({
  mineroLevel: eco.getProfessionLevel('minero'),
  herreroLevel: eco.getProfessionLevel('herrero'),
  mecanicoLevel: eco.getProfessionLevel('mecanico'),
  specializedVehicles: 0,
  knownTerritories: ['valle_central', 'ensenarua', 'sierra_rocio', 'cerros_aridos'].filter((id) => lt.getRank(id).level >= 2).length,
  relicsCount: lt.state.relics.length,
  completedProjects: NEIGHBORHOOD_PROJECTS.filter((p) => soc.state.projectProgress[p.id].completed).length,
  prosperousNeighborhoods: ['valle_central', 'ensenarua', 'sierra_rocio', 'cerros_aridos'].filter((id) => soc.getNeighborhoodStage(id).level >= 2).length,
  constellationsCount: constellations
});

const soul = new HiklandSoulSystem({
  seed: 'f5_' + Date.now(),
  getDayIndex: () => day,
  getConstellationsCount: () => constellations,
  getWorldSnapshot: snapFn,
  onDawnRestored: () => { dawnEvents++; }
});

// Estado inicial: 06:55
assert(soul.getWorldClockTime() === '06:55' && !soul.state.dawnRestored, 'Reloj inicial debía ser 06:55');

// Minuto 1 (06:56): subir Minero a Nivel 2
eco.state.professions.minero.level = 2;
let p = soul.evaluateWorldPulse();
assert(p.clock === '06:56' && p.minutes === 1, `Esperaba 06:56, dio ${p.clock}`);

// Minuto 2 (06:57): rango Conocido en 2 Territorios Vivos
lt.addReputation('ensenarua', 50, 'Entrega en muelle');
lt.addReputation('cerros_aridos', 50, 'Minería en dunas');
p = soul.evaluateWorldPulse();
assert(p.clock === '06:57' && p.minutes === 2, `Esperaba 06:57, dio ${p.clock}`);

// Minuto 3 (06:58): completar 1 Proyecto Cooperativo + Eco Diferido de celebración a 2 días
const proj1 = NEIGHBORHOOD_PROJECTS[0];
eco.addItem('lingote_ferropirita', 3, 'Forja');
eco.addItem('cuarzo_cristalino', 2, 'Sierra');
for (let i = 0; i < 3; i++) soc.contributeToProject(proj1.id, 'lingote_ferropirita');
for (let i = 0; i < 2; i++) soc.contributeToProject(proj1.id, 'cuarzo_cristalino');
soul.recordAction('project_completed', 'Obra Valle', { projectId: proj1.id, projectName: proj1.name, territoryName: 'Valle Central' });
assert(soul.state.pendingConsequences.some((c) => c.kind === 'community_celebration'), 'No programó Eco Comunitario diferido a 2 días');
p = soul.evaluateWorldPulse();
assert(p.clock === '06:58' && p.minutes === 3, `Esperaba 06:58, dio ${p.clock}`);

// Minuto 4 (06:59): escuchar 4 Casas-Memoria + 3 Constelaciones
let k = 0;
while (soul.state.visitedHouseMemories.length < 4 && k < 60) soul.recordHouseMemoryVisit('f5_h_' + (k++));
constellations = 3;
p = soul.evaluateWorldPulse();
assert(p.clock === '06:59' && p.minutes === 4, `Esperaba 06:59, dio ${p.clock}`);

// Minuto 5 (07:00 · Nuevo Amanecer): 2.ª Obra Comunitaria + 6 Casas-Memoria
const proj2 = NEIGHBORHOOD_PROJECTS[1]; // Ensenarua: 2 lingotes + 1 eje
eco.addItem('lingote_ferropirita', 2, 'Forja');
eco.addItem('eje_carga', 1, 'Banco');
soc.contributeToProject(proj2.id, 'lingote_ferropirita');
soc.contributeToProject(proj2.id, 'lingote_ferropirita');
soc.contributeToProject(proj2.id, 'eje_carga');
while (soul.state.visitedHouseMemories.length < 6 && k < 120) soul.recordHouseMemoryVisit('f5_h_' + (k++));
p = soul.evaluateWorldPulse();
assert(p.clock === '07:00' && p.dawnRestored && dawnEvents === 1, `Esperaba 07:00 y dawnEvents=1, dio ${p.clock} / ${dawnEvents}`);

// Verificar diálogo integrado de Capitán Mateo Ibarra (consciente de Grúa Portuaria + 07:00!)
const mateoDlg = lt.buildRegionalNpcDialogue('ensenarua', {
  unlockedVehicles: ['truck'],
  worldClock: p.clock,
  dawnRestored: p.dawnRestored,
  constellationsCount: constellations,
  projectCompleted: soc.isProjectCompletedForTerritory('ensenarua')
});
assert(mateoDlg.turns.some((t) => t.includes('Grúa Portuaria')), 'Mateo no comentó la Grúa Portuaria completada');
assert(mateoDlg.turns.some((t) => t.includes('07:00')), 'Mateo no reaccionó a la restauración de las 07:00');

// Verificar persistencia .hik del Pulso del Tiempo
const save = buildSavePayload({ seed: 'f5s', soul: soul.serialize() });
const soul2 = new HiklandSoulSystem({ seed: 'f5_r_' + Date.now() });
soul2.restore(save.soul);
assert(soul2.getWorldClockTime() === '07:00' && soul2.state.dawnRestored === true && soul2.state.pulseMilestones.length === 5,
  'Persistencia .hik del Pulso del Tiempo falló');

console.log(JSON.stringify({
  passed: failures.length === 0,
  failures,
  finalClock: p.clock,
  dawnRestored: p.dawnRestored,
  milestonesUnlocked: soul.state.pulseMilestones,
  mateoIntegratedLines: mateoDlg.turns.length
}, null, 2));

if (failures.length > 0) process.exit(1);
