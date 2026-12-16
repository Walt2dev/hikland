// player/tests/verify_territory_fase2.mjs
// Suite automatizada reproducible de Fase 2 (HIKLAND · Territorio Vivo).
// Ejecutar: node player/tests/verify_territory_fase2.mjs

import { CoreEconomySystem } from '../engine/coreEconomy.js';
import { LivingTerritorySystem, TERRITORIES, DAILY_REGIONAL_EVENTS } from '../engine/livingTerritory.js';
import { buildSavePayload, validateSavePayload } from '../engine/saveGame.js';

const failures = [];
const assert = (cond, msg) => { if (!cond) failures.push(msg); };

let day = 0;
let coins = 1000;
let pos = { x: 0, z: 0 };

const eco = new CoreEconomySystem({
  seed: 'f2_' + Date.now(),
  getDayIndex: () => day,
  getDraccoins: () => coins,
  awardDraccoins: (a) => { coins += a; },
  spendDraccoins: (a) => { if (coins < a) return false; coins -= a; return true; }
});

const lt = new LivingTerritorySystem({
  seed: 'f2_' + Date.now(),
  coreEconomy: eco,
  getDayIndex: () => day,
  getPlayerPos: () => pos,
  awardDraccoins: (a) => { coins += a; }
});

// 1) Detección geográfica de los 4 territorios
assert(lt.territoryAt(0, 0).id === 'valle_central', 'Valle Central mal mapeado');
assert(lt.territoryAt(795, 114).id === 'ensenarua', 'Ensenarua mal mapeado');
assert(lt.territoryAt(536, -214).id === 'sierra_rocio', 'Sierra del Rocío mal mapeado');
assert(lt.territoryAt(-305, 145).id === 'cerros_aridos', 'Cerros Áridos mal mapeado');

// 2) Acontecimiento regional diario rota limpiamente con el día
const ev0 = lt.getTodayEvent();
day = 1;
const ev1 = lt.getTodayEvent();
assert(ev0.id !== ev1.id && DAILY_REGIONAL_EVENTS.length === 4, 'Rotación de evento diario falló');
day = 0;

// 3) Encargo diario finito (1/día/región), proximidad requerida en modo remoto, y memoria al día siguiente
const ensOrder = lt.getDailyOrder('ensenarua');
eco.addItem(ensOrder.itemId, ensOrder.qty + 1, 'Forja');

// Desde Valle Central (0,0) con requireProximity=true debe rechazar entrega remota!
const remoteTry = lt.fulfillDailyOrder('ensenarua', true);
assert(!remoteTry.ok, 'Permitió entregar encargo de Ensenarua estando en Valle Central!');

// Viajando a Ensenarua (795, 114) sí permite entregar 1 vez
pos = { x: 795, z: 114 };
const coinsBefore = coins;
const okTry = lt.fulfillDailyOrder('ensenarua', true);
assert(okTry.ok, 'Falló entrega legítima en Ensenarua: ' + okTry.reason);
assert(coins === coinsBefore + ensOrder.pay, 'Pago incorrecto en encargo regional');
assert(eco.getQty(ensOrder.itemId) === 1, 'No consumió exactamente los insumos del encargo');

// Intentar entregar una segunda vez el mismo día -> bloqueado (0 exploits!)
const dupTry = lt.fulfillDailyOrder('ensenarua', false);
assert(!dupTry.ok, 'Permitió entregar el mismo encargo diario 2 veces!');

// Al día siguiente (day=1), el NPC recuerda lo entregado ayer y ofrece nuevo encargo!
day = 1;
const dlgNextDay = lt.buildRegionalNpcDialogue('ensenarua', { unlockedVehicles: ['truck'] });
assert(dlgNextDay.turns.some((t) => t.includes('ayer')), 'El NPC no recordó la acción de ayer');
assert(dlgNextDay.turns.some((t) => t.includes('Tráiler')), 'Mateo Ibarra no reaccionó al Tráiler ensamblado');
const ensOrderDay1 = lt.getDailyOrder('ensenarua');
assert(!ensOrderDay1.completedToday, 'El encargo diario no se renovó al día siguiente');

// 4) Progresión de reputación (Forastero -> Conocido -> Aliado -> Ciudadano de Honor + Reliquia)
lt.addReputation('ensenarua', 280, 'Prueba de reputación');
const rank4 = lt.getRank('ensenarua');
assert(rank4.level === 4 && lt.state.relics.includes('Brújula de Marea de Ensenarua'), 'No otorgó Rango 4 ni Reliquia Territorial');

// 5) Flete vinculado a territorio da reputación + ratio de bono
const fr = lt.onFreightCompleted({ distance: 500, to: { x: 795, z: 114 } });
assert(fr && fr.territory.id === 'ensenarua' && fr.extraPayRatio >= 0.25, 'Bono territorial de flete no aplicó');

// 6) Persistencia .hik + cero contaminación al cargar .hik antiguo
const saveModern = buildSavePayload({ seed: 'f2s', coreEconomy: eco.serialize(), livingTerritory: lt.serialize() });
assert(validateSavePayload(saveModern, 'f2s').ok && saveModern.livingTerritory, 'saveModern sin livingTerritory');

const lt2 = new LivingTerritorySystem({ seed: 'f2_r_' + Date.now(), coreEconomy: eco });
lt2.restore(saveModern.livingTerritory);
assert(lt2.getReputation('ensenarua') === lt.getReputation('ensenarua') && lt2.state.relics.length === 1, 'Restauración .hik de livingTerritory falló');

const saveLegacy = buildSavePayload({ seed: 'f2s' });
lt2.restore(saveLegacy.livingTerritory); // null -> resetToDefault()
assert(lt2.getReputation('ensenarua') === 0 && lt2.state.relics.length === 0, 'Contaminación en livingTerritory al cargar .hik antiguo');

console.log(JSON.stringify({
  passed: failures.length === 0,
  failures,
  territoriesCount: TERRITORIES.length,
  ensenaruaRankTested: rank4.name,
  relicsAwarded: lt.state.relics,
  day0Event: ev0.title,
  day1Event: ev1.title
}, null, 2));

if (failures.length > 0) process.exit(1);
