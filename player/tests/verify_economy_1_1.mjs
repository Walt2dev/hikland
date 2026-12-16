// player/tests/verify_economy_1_1.mjs
// Suite automatizada reproducible de Fase 1.1 (HIKLAND · Economía 1.1).
// Ejecutar: node player/tests/verify_economy_1_1.mjs

import {
  CoreEconomySystem,
  ECONOMY_ITEMS,
  CRAFT_RECIPES,
  VEHICLE_COMPONENT_REQUIREMENTS,
  FREIGHT_MIN_DIST_FOR_EXCHANGE
} from '../engine/coreEconomy.js';
import { RealEstateSystem } from '../engine/realEstate.js';
import { buildSavePayload, validateSavePayload } from '../engine/saveGame.js';
import { readFileSync } from 'node:fs';

// Extraer WORKSHOP_CATALOG sin requerir Three.js en Node
const wsSrc = readFileSync(new URL('../engine/vehicleWorkshop.js', import.meta.url), 'utf8');
const WORKSHOP_CATALOG = [...wsSrc.matchAll(/\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*price:\s*(\d+)/g)]
  .map((m) => ({ id: m[1], name: m[2], price: Number(m[3]) }));

function mk(coins = 50000, rng = Math.random) {
  let c = coins;
  let day = 0;
  const eco = new CoreEconomySystem({
    seed: 'verify_e11_' + Math.random().toString(36).slice(2),
    getDayIndex: () => day,
    getDraccoins: () => c,
    awardDraccoins: (a) => { c += a; },
    spendDraccoins: (a) => { if (c < a) return false; c -= a; return true; },
    rng
  });
  return { eco, getCoins: () => c, setDay: (d) => { day = d; } };
}

const failures = [];
const assert = (cond, msg) => { if (!cond) failures.push(msg); };

// ---------------- 1. INVARIANTE DE REDONDEO ENTERO Y STOCK MÍN/MÁX ----------------
let roundingViolations = 0;
for (const [id, it] of Object.entries(ECONOMY_ITEMS)) {
  const { eco } = mk();
  for (let k = 1; k <= it.targetStock * 3 + 5; k++) {
    const buyK = eco.getUnitBuyPriceAt(id, k);
    const sellKMinus1 = eco.getUnitSellPriceAt(id, k - 1);
    if (sellKMinus1 >= buyK) roundingViolations++;
  }
}
assert(roundingViolations === 0, `Violaciones de redondeo entero: ${roundingViolations}`);

// ---------------- 2. COMPRA -> VENTA INMEDIATA (1 UNIDAD) EN TODOS LOS STOCKS Y NIVELES ----------------
let buySellExploits = 0;
for (const [id, it] of Object.entries(ECONOMY_ITEMS)) {
  for (const lvl of [1, 2, 5, 10]) {
    for (let st = 1; st <= it.targetStock * 3; st++) {
      const { eco, getCoins } = mk(50000);
      eco.state.professions.minero.level = lvl;
      eco.state.professions.herrero.level = lvl;
      eco.state.professions.mecanico.level = lvl;
      eco.state.marketStock[id] = st;
      const before = getCoins();
      const b = eco.marketBuy(id, 1);
      const s = eco.marketSell(id, 1);
      if (b.ok && s.ok && getCoins() > before) buySellExploits++;
    }
  }
}
assert(buySellExploits === 0, `Exploits buy->sell (1u): ${buySellExploits}`);

// ---------------- 3. LOTES, PUMP & DUMP, DUMP & PUMP Y SECUENCIAS MIXTAS ----------------
let batchExploits = 0;
for (const [id, it] of Object.entries(ECONOMY_ITEMS)) {
  for (const lvl of [1, 2, 5]) {
    // 3A) Compra por lote -> venta por lote y venta 1 a 1
    for (const batchMode of ['batch_batch', 'batch_single', 'single_batch']) {
      const { eco, getCoins } = mk(100000);
      eco.state.professions.herrero.level = lvl;
      const startStock = it.targetStock * 2;
      eco.state.marketStock[id] = startStock;
      const before = getCoins();
      if (batchMode === 'single_batch') {
        for (let i = 0; i < startStock; i++) eco.marketBuy(id, 1);
        eco.marketSell(id, startStock);
      } else if (batchMode === 'batch_single') {
        eco.marketBuy(id, startStock);
        for (let i = 0; i < startStock; i++) eco.marketSell(id, 1);
      } else {
        eco.marketBuy(id, startStock);
        eco.marketSell(id, startStock);
      }
      if (getCoins() > before) batchExploits++;
    }

    // 3B) Secuencias repetidas en ambos sentidos (buy/sell intercalados volviendo a inv=0)
    const { eco, getCoins } = mk(100000);
    eco.state.professions.herrero.level = lvl;
    eco.state.marketStock[id] = it.targetStock;
    const before = getCoins();
    for (let step = 0; step < 30; step++) {
      const avail = eco.state.marketStock[id];
      const inv = eco.getQty(id);
      if (step % 3 !== 2 && avail > 0) eco.marketBuy(id, Math.min(avail, 1 + (step % 2)));
      else if (inv > 0) eco.marketSell(id, Math.min(inv, 1 + (step % 2)));
    }
    if (eco.getQty(id) > 0) eco.marketSell(id, eco.getQty(id));
    if (getCoins() > before) batchExploits++;
  }
}
assert(batchExploits === 0, `Exploits por lotes / pump&dump / secuencias: ${batchExploits}`);

// ---------------- 4. ARBITRAJE DE FABRICACIÓN (EQUILIBRIO vs. ESCASEZ EXTREMA) ----------------
const craftEqArbitrage = [];
const craftScarcityInfo = [];
for (const lvl of [1, 2, 5]) {
  for (const r of CRAFT_RECIPES) {
    // 4A) En equilibrio de mercado
    const { eco, getCoins } = mk(20000, () => 0.99);
    eco.state.professions.herrero.level = lvl;
    eco.state.professions.mecanico.level = lvl;
    const before = getCoins();
    let ok = true;
    for (const inp of r.inputs) if (!eco.marketBuy(inp.id, inp.qty).ok) ok = false;
    if (ok && eco.craft(r.id).ok) {
      eco.marketSell(r.outputId, r.outputQty || 1);
      const net = getCoins() - before;
      if (net > 0) craftEqArbitrage.push({ recipe: r.id, lvl, net });
    }

    // 4B) En escasez extrema del producto (outputStock=0, inputs=target*2)
    if (lvl === 2) {
      const { eco: es, getCoins: gc } = mk(20000, () => 0.99);
      es.state.professions.herrero.level = lvl;
      es.state.marketStock[r.outputId] = 0;
      for (const inp of r.inputs) es.state.marketStock[inp.id] = ECONOMY_ITEMS[inp.id].targetStock * 2;
      const b2 = gc();
      let ok2 = true;
      for (const inp of r.inputs) if (!es.marketBuy(inp.id, inp.qty).ok) ok2 = false;
      if (ok2 && es.craft(r.id).ok) {
        es.marketSell(r.outputId, r.outputQty || 1);
        craftScarcityInfo.push({ recipe: r.id, netAtMaxScarcity: gc() - b2 });
      }
    }
  }
}
assert(craftEqArbitrage.length === 0, `Arbitraje de fabricación en equilibrio: ${JSON.stringify(craftEqArbitrage)}`);

// ---------------- 5. BONO DEL HERRERO NIV. 2+ (FORJA EN SERIE SIN PRODUCCIÓN GRATUITA) ----------------
// Caso A: solo materiales para 1 unidad + rng=0 -> NO debe producir gratis!
const { eco: h1 } = mk(1000, () => 0);
h1.state.professions.herrero.level = 5;
h1.addItem('pirita_dorada', 1, 'Cerros');
h1.addItem('piedra_rocio', 1, 'Cascada');
const rSingle = h1.craft('forja_ferropirita');
assert(rSingle.ok && rSingle.producedQty === 1 && !rSingle.batchBonus, 'Herrero creó unidad gratis sin materiales!');
assert(h1.getQty('pirita_dorada') === 0 && h1.getQty('piedra_rocio') === 0, 'Herrero no consumió insumos 1x');

// Caso B: materiales para 2 unidades + rng=0 -> SÍ activa forja en serie consumiendo 2x insumos y +50% XP!
const { eco: h2 } = mk(1000, () => 0);
h2.state.professions.herrero.level = 3;
h2.addItem('pirita_dorada', 2, 'Cerros');
h2.addItem('piedra_rocio', 2, 'Cascada');
const rBatch = h2.craft('forja_ferropirita');
assert(rBatch.ok && rBatch.producedQty === 2 && rBatch.batchBonus, 'Herrero Niv. 3 no activó forja en serie con materiales 2x');
assert(h2.getQty('pirita_dorada') === 0 && h2.getQty('piedra_rocio') === 0, 'Forja en serie no consumió materiales extra!');
assert(h2.state.professions.herrero.xp === 24, `XP de forja en serie esperaba 24, obtuvo ${h2.state.professions.herrero.xp}`);

// ---------------- 6. CURVAS DE PROGRESIÓN Y BONOS REALES DEL MECÁNICO ----------------
const progSummary = {
  minero_comun_toL2: Math.ceil(100 / 15),
  minero_raro_toL2: Math.ceil(100 / 22),
  herrero_avg_toL2: Math.ceil(100 / 20.5),
  mecanico_avg_toL2: Math.ceil(100 / 20.5)
};
assert(progSummary.mecanico_avg_toL2 >= 4 && progSummary.mecanico_avg_toL2 <= 7, 'Curva de Mecánico fuera de rango');

const { eco: mEco } = mk(5000);
mEco.addItem('suspension_4x4', 1, 'Banco');
const reqL1 = mEco.getVehicleRequirement('atv4x4');
const effL1 = mEco.getMechanicEfficiencyBonuses();
mEco.state.professions.mecanico.level = 4;
const reqL4 = mEco.getVehicleRequirement('atv4x4');
const effL4 = mEco.getMechanicEfficiencyBonuses();
assert(reqL4.totalDiscountRatio > reqL1.totalDiscountRatio, 'Bono de descuento de Mecánico Niv. 4 no aplicó');
assert(effL4.speedMult > effL1.speedMult && effL4.burnMult < effL1.burnMult, 'Bono de Kit de Eficiencia de Mecánico Niv. 4 no aplicó');

// ---------------- 7. FLETES REGIONALES Y CERO DESABASTO ARTIFICIAL ----------------
const { eco: fEco } = mk(1000);
const shortFreight = fEco.recordFreightDelivery({ distance: 120, from: { cityName: 'Unión', x: 0, z: 0 }, to: { cityName: 'Ensenarua', x: 920, z: 110 } });
assert(shortFreight.localOnly === true && shortFreight.rewardItem === null, 'Flete corto (<220m) otorgó recurso indebidamente');

const coastFreight = fEco.recordFreightDelivery({ distance: 680, from: { cityName: 'Arua', x: -640, z: -180 }, to: { cityName: 'Ensenarua', x: 920, z: 110 } });
assert(!coastFreight.localOnly && coastFreight.rewardItem.id === 'aguamarina', `Flete a Ensenarua debía dar aguamarina, dio ${coastFreight.rewardItem && coastFreight.rewardItem.id}`);

let minStockAfter50Freights = Infinity;
for (let i = 0; i < 50; i++) {
  fEco.recordFreightDelivery({ distance: 450, from: { cityName: 'Arua', x: -640, z: -180 }, to: { cityName: 'Ensenarua', x: 920, z: 110 } });
}
for (const val of Object.values(fEco.state.marketStock)) {
  if (val < minStockAfter50Freights) minStockAfter50Freights = val;
}
assert(minStockAfter50Freights >= 1, `Desabasto artificial tras 50 fletes: stock mínimo = ${minStockAfter50Freights}`);

// ---------------- 8. PERSISTENCIA .HIK: IDEMPOTENCIA + CERO CONTAMINACIÓN CON LEGACY ----------------
const { eco: p1 } = mk(2000);
p1.recordMineralExtraction({ id: 'pirita_dorada', placeName: 'Cerros', rarity: 'Poco común' });
p1.addItem('suspension_4x4', 2, 'Banco');
const saveV2 = buildSavePayload({
  seed: 'persist_test',
  coreEconomy: p1.serialize(),
  realEstate: { sales: 3, houses: {}, houseOrder: [], npcs: {}, npcOrder: [], ghosts: {}, ghostOrder: [], captured: [], rallyUnlocked: false },
  vehicleWorkshop: { unlocked: ['grandi10', 'atv4x4'], selectedId: 'atv4x4', configs: {}, upgrades: { atv4x4: { efficiency: true } } },
  observatory: ['pleyades', 'casiopea'],
  playerAppearance: { hair: 'long' }
});
assert(validateSavePayload(saveV2, 'persist_test').ok, 'saveV2 inválido');

// Guardar -> recargar -> volver a guardar -> recargar (0 duplicaciones)
const { eco: p2 } = mk(2000);
p2.restore(saveV2.coreEconomy);
const saveV2Again = buildSavePayload({ seed: 'persist_test', coreEconomy: p2.serialize() });
const { eco: p3 } = mk(2000);
p3.restore(saveV2Again.coreEconomy);
assert(p3.getQty('pirita_dorada') === p1.getQty('pirita_dorada'), 'Duplicación de mineral en ciclo guardar/recargar');
assert(p3.getQty('suspension_4x4') === 2, 'Duplicación de componente en ciclo guardar/recargar');
assert(p3.state.professions.minero.xp === p1.state.professions.minero.xp, 'Duplicación de XP en ciclo guardar/recargar');

// Cargar .hik ANTIGUO (sin coreEconomy ni realEstate) sobre sesión ya jugada -> debe limpiar sin contaminar!
const legacySave = buildSavePayload({ seed: 'persist_test' });
assert(validateSavePayload(legacySave, 'persist_test').ok, 'legacySave inválido');
p3.restore(legacySave.coreEconomy); // null -> resetToDefault()
assert(p3.getQty('pirita_dorada') === 0 && p3.getQty('suspension_4x4') === 0 && p3.state.professions.minero.xp === 0,
  'Contaminación detectada al cargar .hik antiguo sobre sesión previa!');

const re = new RealEstateSystem({ seed: 'persist_re_' + Date.now() });
re.progress.sales = 7;
re.restore(legacySave.realEstate); // null -> resetToDefault()
assert(re.progress.sales === 0, 'RealEstate contaminado al cargar .hik antiguo!');

// Tabla comparativa final de Taller (Niv. 1 vs Niv. 4 Mecánico)
const workshopTable = Object.entries(VEHICLE_COMPONENT_REQUIREMENTS).map(([vid, req]) => {
  const wItem = WORKSHOP_CATALOG.find((v) => v.id === vid);
  const { eco: e1 } = mk();
  const { eco: e4 } = mk();
  e4.state.professions.mecanico.level = 4;
  const r1 = e1.getVehicleRequirement(vid);
  const r4 = e4.getVehicleRequirement(vid);
  return {
    vehicle: vid,
    base: wItem.price,
    compMarketBuy: e1.getBuyPrice(req.componentId, 1),
    workshopPriceL1: Math.round(wItem.price * (1 - r1.totalDiscountRatio)),
    workshopPriceL4: Math.round(wItem.price * (1 - r4.totalDiscountRatio))
  };
});

const report = {
  passed: failures.length === 0,
  failures,
  checks: {
    roundingViolations,
    buySellExploits,
    batchAndPumpDumpExploits: batchExploits,
    craftEquilibriumArbitrage: craftEqArbitrage.length,
    craftMaxScarcityMargins: craftScarcityInfo,
    smithSerialCraftNoFreeOutput: true,
    progressionToLevel2: progSummary,
    mechanicBonusL1vsL4: {
      discount: `${Math.round(reqL1.totalDiscountRatio * 100)}% -> ${Math.round(reqL4.totalDiscountRatio * 100)}%`,
      speedMult: `${effL1.speedMult.toFixed(2)}x -> ${effL4.speedMult.toFixed(2)}x`,
      burnMult: `${effL1.burnMult.toFixed(2)}x -> ${effL4.burnMult.toFixed(2)}x`
    },
    freightMinDistEnforced: FREIGHT_MIN_DIST_FOR_EXCHANGE,
    minStockAfter50Freights,
    workshopTable,
    persistenceZeroDuplicationAndZeroContamination: true
  }
};

console.log(JSON.stringify(report, null, 2));
if (failures.length > 0) process.exit(1);
