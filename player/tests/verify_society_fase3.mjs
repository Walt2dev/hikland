// player/tests/verify_society_fase3.mjs
// Suite automatizada reproducible de Fase 3 (HIKLAND · Sociedad y Propiedades).
// Ejecutar: node player/tests/verify_society_fase3.mjs

import { CoreEconomySystem } from '../engine/coreEconomy.js';
import { LivingTerritorySystem } from '../engine/livingTerritory.js';
import { SocietyNetworkSystem, NEIGHBORHOOD_PROJECTS } from '../engine/societyNetwork.js';
import { buildSavePayload, validateSavePayload } from '../engine/saveGame.js';

const failures = [];
const assert = (cond, msg) => { if (!cond) failures.push(msg); };

let day = 0;
let coins = 1000;
let completedProjects = 0;
let mockBusinesses = [
  { houseId: 'biz_1', customName: 'Herrería del Valle', ownerName: 'Elena', type: 'forjador', x: 10, z: 10 }
];

const eco = new CoreEconomySystem({
  seed: 'f3_' + Date.now(),
  getDayIndex: () => day,
  getDraccoins: () => coins,
  awardDraccoins: (a) => { coins += a; },
  spendDraccoins: (a) => { if (coins < a) return false; coins -= a; return true; }
});
const lt = new LivingTerritorySystem({
  seed: 'f3_' + Date.now(),
  coreEconomy: eco,
  getDayIndex: () => day,
  awardDraccoins: (a) => { coins += a; }
});
const soc = new SocietyNetworkSystem({
  seed: 'f3_' + Date.now(),
  coreEconomy: eco,
  livingTerritory: lt,
  getBusinesses: () => mockBusinesses,
  getDayIndex: () => day,
  awardDraccoins: (a) => { coins += a; },
  onProjectCompleted: () => { completedProjects++; }
});
eco.setLivingTerritory(lt);
eco.setSocietyNetwork(soc);

// 1) Especialización gremial: cambio 1/día + bono real +15% XP
const sp1 = soc.setSpecialization('minero');
assert(sp1.ok, 'No permitió elegir Gremio de Mineros');
const spSameDay = soc.setSpecialization('mecanico');
assert(!spSameDay.ok, 'Permitió cambiar de gremio 2 veces el mismo día');
eco.addProfessionXp('minero', 20);
assert(eco.state.professions.minero.xp === 23, `Bono +15% XP Minero esperaba 23, dio ${eco.state.professions.minero.xp}`);

// 2) Producción diaria de negocios: requiere insumos, produce al día siguiente, 0 gratis
const noInsumos = soc.supplyProperty('biz_1');
assert(!noInsumos.ok, 'Permitió abastecer negocio sin insumos');
eco.addItem('pirita_dorada', 2, 'Cerros');
const supOk = soc.supplyProperty('biz_1');
assert(supOk.ok && eco.getQty('pirita_dorada') === 0, 'Abastecer negocio no consumió 2x pirita_dorada');
const earlyClaim = soc.claimPropertyProduction('biz_1');
assert(!earlyClaim.ok, 'Permitió recoger producción el mismo día sin esperar a mañana');
const doubleSupply = soc.supplyProperty('biz_1');
assert(!doubleSupply.ok, 'Permitió re-abastecer negocio ya trabajando');

day = 1; // Amanece el día siguiente
const coinsPreClaim = coins;
const claimOk = soc.claimPropertyProduction('biz_1');
assert(claimOk.ok && eco.getQty('lingote_ferropirita') === 1 && coins > coinsPreClaim, 'Fallo al recoger producción al día siguiente');
const dupClaim = soc.claimPropertyProduction('biz_1');
assert(!dupClaim.ok, 'Permitió recoger 2 veces la misma producción');

// 3) Proyecto cooperativo de barrio: aportes discretos reales -> obra completada + evolución de barrio
const proj = NEIGHBORHOOD_PROJECTS[0]; // proj_valle_forja (3 lingotes + 2 cuarzos)
eco.addItem('lingote_ferropirita', 2, 'Forja'); // ya tenía 1 -> total 3
eco.addItem('cuarzo_cristalino', 2, 'Sierra');
for (let i = 0; i < 3; i++) assert(soc.contributeToProject(proj.id, 'lingote_ferropirita').ok, 'Falló aporte lingote');
assert(soc.contributeToProject(proj.id, 'cuarzo_cristalino').ok, 'Falló aporte cuarzo 1');
const finalContrib = soc.contributeToProject(proj.id, 'cuarzo_cristalino');
assert(finalContrib.ok && finalContrib.justCompleted && completedProjects === 1, 'No completó la obra comunitaria al último aporte');
assert(eco.getQty('lingote_ferropirita') === 0 && eco.getQty('cuarzo_cristalino') === 0, 'Aportes no consumieron todo el stock');
const stage = soc.getNeighborhoodStage('valle_central');
assert(stage.level >= 2, `El Valle Central no evolucionó de etapa tras obra (prosperity=${stage.prosperity})`);
const extraContrib = soc.contributeToProject(proj.id, 'cuarzo_cristalino');
assert(!extraContrib.ok, 'Permitió aportar a una obra ya completada');

// 4) Pacto comercial (trueque 1:1 diario entre comercios)
eco.addItem('pirita_dorada', 2, 'Cerros');
const pact1 = soc.executeTradePact('pact_valle_ensenarua');
assert(pact1.ok && eco.getQty('pirita_dorada') === 1 && eco.getQty('aguamarina') === 1, 'Pacto de trueque 1:1 falló');
const pactDup = soc.executeTradePact('pact_valle_ensenarua');
assert(!pactDup.ok, 'Permitió usar el mismo pacto 2 veces el mismo día');
const pactLocked = soc.executeTradePact('pact_taller_puerto'); // requiere 3 negocios, tenemos 2 (base + biz_1)
assert(!pactLocked.ok, 'Permitió usar pacto de 3 negocios teniendo solo 2');

// 5) Persistencia .hik + cero contaminación al cargar .hik antiguo
const saveModern = buildSavePayload({ seed: 'f3s', coreEconomy: eco.serialize(), livingTerritory: lt.serialize(), societyNetwork: soc.serialize() });
assert(validateSavePayload(saveModern, 'f3s').ok && saveModern.societyNetwork, 'saveModern sin societyNetwork');

const soc2 = new SocietyNetworkSystem({ seed: 'f3_r_' + Date.now(), coreEconomy: eco, livingTerritory: lt });
soc2.restore(saveModern.societyNetwork);
assert(soc2.state.totalContributions === 5 && soc2.isProjectCompletedForTerritory('valle_central'), 'Restauración .hik de societyNetwork falló');

const saveLegacy = buildSavePayload({ seed: 'f3s' });
soc2.restore(saveLegacy.societyNetwork); // null -> resetToDefault()
assert(soc2.state.totalContributions === 0 && !soc2.isProjectCompletedForTerritory('valle_central') && soc2.getProsperity('valle_central') === 0,
  'Contaminación detectada en societyNetwork al cargar .hik antiguo');

console.log(JSON.stringify({
  passed: failures.length === 0,
  failures,
  valleStage: stage.name,
  valleProsperity: stage.prosperity,
  completedProjects,
  totalContributions: soc.state.totalContributions,
  specialization: soc.state.specialization
}, null, 2));

if (failures.length > 0) process.exit(1);
