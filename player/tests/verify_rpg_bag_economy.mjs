// verify_rpg_bag_economy.mjs - Verifica economía inicial 6,000, precios mínimos (3,000 autos / 4,200 casas),
// Bag con stacking, Sort, Lock, Deleted, collectedHistory/Logros y compra obligatoria de vehículos.
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    const clean = specifier.replace(/\?v=[^#]+$/, '');
    if (clean !== specifier) return nextResolve(clean, context);
    return nextResolve(specifier, context);
  }
});

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};

const { defaultProfile } = await import('../engine/economy.js');
const {
  STARTING_CURRENCY, MIN_CAR_PRICE, MIN_HOUSE_PRICE,
  RpgInventorySystem, getVehiclePrice, getPropertyPrice
} = await import('../engine/rpgInventory.js');

const results = [];
function assert(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('FAIL:', name, detail);
}

// 1. Economía inicial exacta = 6,000 y precios mínimos
assert('defaultProfile inicia con 6,000 DracCoins', defaultProfile().draccoins === 6000);
assert('STARTING_CURRENCY = 6,000', STARTING_CURRENCY === 6000);
assert('Carro más barato >= 3,000', getVehiclePrice({ id: 'grandi10', price: 0 }) >= MIN_CAR_PRICE && MIN_CAR_PRICE === 3000);
assert('Casa más barata >= 4,200', getPropertyPrice({ price: 150 }) >= MIN_HOUSE_PRICE && MIN_HOUSE_PRICE === 4200);

// 2. Stacking, Sort, Lock, Deleted/Papelera y Logros por collectedHistory
const bag = new RpgInventorySystem({ seed: 'rpg_test_1' });
assert('RpgInventorySystem inicia con 6,000', bag.getCurrency() === 6000);
bag.addItem('hongo_bosque', 3, true);
bag.addItem('hongo_bosque', 4, true);
const mushroomSlot = bag.state.gridSlots.find(s => s && s.defId === 'hongo_bosque');
assert('Stacking automático en Bag (3 + 4 = 7)', mushroomSlot && mushroomSlot.qty === 7);

bag.addItem('hongo_dorado', 1, true);
assert('Logro Recolector de Hongos desbloqueado automáticamente (+250)',
  bag.state.unlockedAchievements.some(a => a.id === 'ach_hongos_init') && bag.getCurrency() === 6250,
  `bal=${bag.getCurrency()}`
);

// Borrar el hongo y verificar que se va a papelera y puede restaurarse, sin perder el historial
const mIdx = bag.state.gridSlots.findIndex(s => s && s.defId === 'hongo_dorado');
bag.state.locked = true;
assert('Lock bloquea Sort y Delete', !bag.sortBag() && !bag.deleteSlot(mIdx));
bag.state.locked = false;
assert('Delete mueve item a papelera (Deleted)', bag.deleteSlot(mIdx) && bag.state.deletedSlots.length === 1);
assert('collectedHistory conserva el item aunque se borre', bag.state.collectedHistory.hongo_dorado >= 1);
assert('Restaurar desde papelera devuelve el item', bag.restoreDeleted(0) && bag.state.deletedSlots.length === 0);

// 3. Compra obligatoria de vehículos y propiedades
const carBuy = bag.buyVehicle({ id: 'grandi10', name: 'Grand i10', bodyStyle: 'grandi10', price: 0 });
assert('Compra de vehículo >= 3,000 y agrega a Garage + logro Primeras Llaves',
  carBuy.ok && carBuy.price === 3000 && bag.ownsVehicle('grandi10') && bag.state.unlockedAchievements.some(a => a.id === 'ach_primer_carro')
);
const cantBuyExpensive = bag.buyVehicle({ id: 'avioneta', name: 'Avioneta', bodyStyle: 'avioneta', price: 12000 });
assert('No permite comprar vehículo sin saldo suficiente', !cantBuyExpensive.ok);

// 4. Reinicio devuelve saldo exacto a 6,000
bag.resetProgress();
assert('resetProgress restaura saldo a 6,000 y limpia vehículos/logros',
  bag.getCurrency() === 6000 && bag.state.ownedVehicles.length === 0 && bag.state.unlockedAchievements.length === 0
);

const failed = results.filter(r => !r.ok);
console.log(`\nRPG Bag + Economía: ${results.length - failed.length}/${results.length} pruebas OK`);
if (failed.length) process.exit(1);
