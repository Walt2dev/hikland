// verify_enterprise_bolsa.mjs
// Verifica la cadena manual y delegada de Café (NPCs + nómina) y la Bolsa de Valores
// (spread anti-exploit, subidas y bajadas reales, crisis sin dividendo, dividendos pasivos y .hik).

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

const { EnterpriseMarketSystem, STOCK_COMPANIES } = await import('../engine/enterpriseMarket.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ✓', name);
}

function makeHarness(startCoins = 500) {
  let coins = startCoins;
  let day = 0;
  const sys = new EnterpriseMarketSystem({
    seed: 'test_bolsa_seed',
    getDraccoins: () => coins,
    awardDraccoins: (amt) => { coins += amt; },
    spendDraccoins: (amt) => { if (coins < amt) return false; coins -= amt; return true; },
    getDayIndex: () => day
  });
  return {
    sys,
    getCoins: () => coins,
    setDay: (d) => { day = d; }
  };
}

console.log('=== Verificación Delegación NPC (Café) + Bolsa de Valores ===');

check('1. Cadena manual de café consume insumos reales (0 producción mágica)', () => {
  const { sys, getCoins } = makeHarness(100);
  // Empieza con 2 granos verdes y 0 café tostado
  assert.equal(sys.sellCoffeeManual().ok, false, 'No puede vender sin café tostado');
  assert.equal(sys.roastCoffeeManual().ok, true, 'Tuesta 2 granos -> 1 café tostado');
  assert.equal(sys.state.coffee.greenBeans, 0);
  assert.equal(sys.roastCoffeeManual().ok, false, 'No puede tostar con 0 granos');
  const sold = sys.sellCoffeeManual();
  assert.equal(sold.ok, true);
  assert.ok(sold.earned >= 22 && sold.earned <= 56);
  assert.equal(getCoins(), 100 + sold.earned);
  // Cosecha manual
  sys.harvestCoffeeManual();
  assert.equal(sys.state.coffee.greenBeans, 2);
});

check('2. Delegación NPC completa (Recolector → Tostador → Barista) + nómina diaria real', () => {
  const { sys, getCoins } = makeHarness(1000);
  assert.equal(sys.hireWorker('recolector').ok, true);
  assert.equal(sys.hireWorker('tostador').ok, true);
  assert.equal(sys.hireWorker('barista').ok, true);
  assert.equal(sys.getTotalWorkersCount(), 3);
  assert.equal(sys.getTotalDailyPayroll(), 9 + 12 + 15);

  const beforeCoins = getCoins();
  // Simular 60 segundos de operación delegada (varios ciclos)
  const prod = sys.stepWorkerProduction(60);
  assert.ok(prod.soldByStaff >= 1, 'El equipo delegado debe cosechar, tostar y vender');
  assert.ok(getCoins() > beforeCoins, 'Las ventas del barista acreditan Draccoins');

  // Liquidación de nómina diaria en Día 1
  const preWage = getCoins();
  const settle = sys.processDailySettlement(1);
  assert.equal(settle.wagesPaid, 36, 'Debe descontar nómina diaria exacta (9+12+15 = 36 D)');
  assert.equal(getCoins(), preWage - 36);
});

check('3. Bolsa de Valores: 0 exploits en buy→sell inmediato (1 y 10 acciones en 30 ciclos)', () => {
  const { sys, getCoins } = makeHarness(50000);
  let exploits = 0;
  for (let t = 0; t < 30; t++) {
    for (const co of STOCK_COMPANIES) {
      for (const qty of [1, 10]) {
        const start = getCoins();
        const b = sys.buyStock(co.ticker, qty);
        assert.equal(b.ok, true);
        const s = sys.sellStock(co.ticker, qty);
        assert.equal(s.ok, true);
        if (getCoins() >= start) exploits++;
      }
    }
    sys.tickMarketCycle();
  }
  assert.equal(exploits, 0, 'Nunca debe ganarse dinero comprando y vendiendo en el mismo instante');
});

check('4. Ciclos reales (subidas, bajas y crisis) + dividendos pasivos (0 D en crisis)', () => {
  const { sys, getCoins } = makeHarness(5000);
  let sawRise = false;
  let sawDrop = false;
  let sawCrisis = false;
  for (let i = 0; i < 40; i++) {
    sys.tickMarketCycle();
    for (const co of STOCK_COMPANIES) {
      const st = sys.state.stocks[co.ticker];
      if (st.price > st.prevPrice) sawRise = true;
      if (st.price < st.prevPrice) sawDrop = true;
      if (st.regime === 'crisis') sawCrisis = true;
      assert.ok(st.price >= Math.max(8, Math.round(co.basePrice * 0.35)), 'Respeta mínimo');
      assert.ok(st.price <= Math.round(co.basePrice * 2.8), 'Respeta máximo');
    }
  }
  assert.ok(sawRise && sawDrop, 'Las empresas deben subir y bajar de forma realista');
  assert.ok(sawCrisis, 'Debe ocurrir al menos una crisis sectorial');

  // Probar dividendo pasivo en empresa saludable vs 0 D en crisis
  sys.state.stocks.ALBA.regime = 'auge';
  sys.state.stocks.ALBA.price = 60;
  sys.buyStock('ALBA', 10);
  const resDiv = sys.processDailySettlement(2);
  assert.ok(resDiv.dividendEarned > 0, 'Empresa en auge paga dividendo pasivo');
  const preClaim = getCoins();
  const claimed = sys.claimDividends();
  assert.equal(claimed.ok, true);
  assert.equal(getCoins(), preClaim + resDiv.dividendEarned);

  // Forzar crisis en ALBA -> 0 dividendo en Día 3
  sys.state.stocks.ALBA.regime = 'crisis';
  const resCrisis = sys.processDailySettlement(3);
  assert.equal(resCrisis.dividendEarned, 0, 'Empresa en crisis no reparte dividendo');
});

check('5. Persistencia .hik: serialize/restore sin pérdida y resetToDefault limpio', () => {
  const { sys } = makeHarness(2000);
  sys.hireWorker('recolector');
  sys.buyStock('FORJ', 4);
  const snap = sys.serialize();

  sys.resetToDefault();
  assert.equal(sys.getTotalWorkersCount(), 0);
  assert.equal(sys.getPortfolioMetrics().totalShares, 0);

  sys.restore(snap);
  assert.equal(sys.state.coffee.workers.recolector, 1);
  assert.equal(sys.state.portfolio.FORJ.shares, 4);

  // Partida antigua sin enterpriseMarket -> limpia sin contaminación
  sys.restore(null);
  assert.equal(sys.getTotalWorkersCount(), 0);
  assert.equal(sys.getPortfolioMetrics().totalShares, 0);
});

console.log(`\n✓ TODAS LAS PRUEBAS PASARON (${passed}/5)`);
