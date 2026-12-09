import { getWeaponList, weaponHudState, getAmmoTypes, isWeaponOwned } from './weapons.js';
import { MELEE_INFO } from './melee.js';

let injected = false;

function injectStyles() {
  if (injected) return;
  injected = true;
  const style = document.createElement('style');
  style.id = 'hikland-inventory-style';
  style.textContent = `
    .hk-quick-slots { display: flex; gap: 5px; align-items: stretch; flex-wrap: wrap; }
    .hk-quick-slot { min-width: 66px; padding: 5px 7px; border-radius: 7px; border: 1px solid rgba(142,172,220,.2); background: rgba(3,8,16,.62); color: #aebfe0; font-size: .62rem; line-height: 1.15; }
    .hk-quick-slot.active { border-color: rgba(255,154,60,.72); background: rgba(255,154,60,.13); color: #fff1dc; }
    .hk-quick-slot .hk-key { display: inline-block; margin-right: 4px; color: #5ee7ff; font-weight: 800; }
    .hk-quick-slot strong { display: block; font-size: .65rem; color: inherit; }
    .hk-quick-slot small { display: block; margin-top: 2px; color: #8fa2c4; font-size: .58rem; font-variant-numeric: tabular-nums; }
    .hk-quick-slot.active small { color: #ffd6a2; }
    .hk-melee-slot { min-width: 58px; padding: 5px 7px; border-radius: 7px; border: 1px dashed rgba(102,217,255,.26); background: rgba(3,8,16,.4); color: #8fa2c4; font-size: .6rem; }
    .hk-melee-slot b { display: block; color: #8df4ff; font-size: .64rem; }
    .hk-inventory-panel { width: min(760px, 100%); max-height: 88vh; overflow-y: auto; padding: 20px; border-radius: 18px; border: 1px solid rgba(102,217,255,.32); background: linear-gradient(155deg, #0c192d, #060c18); box-shadow: 0 24px 60px rgba(0,0,0,.55); }
    .hk-inv-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .hk-inv-head h2 { color: #5ee7ff; font-size: 1.05rem; letter-spacing: .1em; }
    .hk-inv-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
    .hk-inv-stat { padding: 9px 10px; border-radius: 9px; border: 1px solid rgba(142,172,220,.14); background: rgba(255,255,255,.035); }
    .hk-inv-stat span { display: block; color: #8fa2c4; font-size: .62rem; letter-spacing: .06em; }
    .hk-inv-stat b { display: block; margin-top: 3px; color: #ffd166; font-size: 1.05rem; }
    .hk-inv-section h3 { margin: 12px 0 7px; color: #9fb0d0; font-size: .66rem; letter-spacing: .1em; text-transform: uppercase; }
    .hk-inv-weapon { display: grid; grid-template-columns: 34px minmax(0,1fr) auto; gap: 9px; align-items: center; width: 100%; text-align: left; padding: 8px 9px; margin-bottom: 6px; border-radius: 8px; border: 1px solid rgba(142,172,220,.16); background: rgba(3,8,16,.48); color: #cfe0fb; }
    .hk-inv-weapon.active { border-color: rgba(255,154,60,.6); background: rgba(255,154,60,.1); }
    .hk-inv-weapon .hk-key { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 6px; color: #06111d; background: #5ee7ff; font-weight: 900; font-size: .7rem; }
    .hk-inv-weapon b { font-size: .78rem; }
    .hk-inv-weapon small { display: block; margin-top: 2px; color: #8fa2c4; font-size: .6rem; }
    .hk-inv-weapon .hk-ammo { color: #ffd166; font-family: monospace; font-size: .72rem; }
    .hk-inv-weapon.locked { grid-template-columns: 34px minmax(0,1fr) auto; border-color: rgba(255,154,60,.2); background: rgba(255,154,60,.045); }
    .hk-inv-weapon.locked .hk-key { background: #805d33; color: #fff5df; }
    .hk-inv-buy { border: 1px solid rgba(255,209,102,.55); background: rgba(255,209,102,.12); color: #ffd166; border-radius: 6px; padding: 4px 7px; font: 800 .58rem/1.1 monospace; cursor: pointer; white-space: nowrap; }
    .hk-inv-buy:disabled { opacity: .38; cursor: default; }
    .hk-inv-owned { color: #7dffae; font-size: .54rem; font-weight: 800; letter-spacing: .05em; }
    .hk-inv-shop-row { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 8px; align-items: center; padding: 8px 9px; margin-bottom: 6px; border-radius: 8px; border: 1px solid rgba(142,172,220,.14); background: rgba(3,8,16,.36); }
    .hk-inv-shop-row b { display: block; color: #cfe0fb; font-size: .74rem; }
    .hk-inv-shop-row small { display: block; color: #8fa2c4; margin-top: 2px; font-size: .6rem; }
    .hk-inv-shop-row .hk-price { color: #ffd166; font-family: monospace; font-size: .67rem; font-weight: 800; }
    .hk-inv-melee { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 10px; border-radius: 8px; border: 1px dashed rgba(102,217,255,.28); background: rgba(3,8,16,.4); color: #b9cde8; font-size: .72rem; }
    .hk-inv-help { margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(142,172,220,.14); color: #8fa2c4; font-size: .66rem; line-height: 1.5; }
    .hk-inv-close { margin-top: 12px; width: 100%; }
    @media (max-width: 520px) { .hk-inv-stats { grid-template-columns: 1fr 1fr; } }
  `;
  document.head.appendChild(style);
}

export function renderQuickSlots(container, loadout) {
  if (!container || !loadout) return;
  injectStyles();
  const weapons = getWeaponList();
  let signature = loadout.currentId + '|' + (Array.isArray(loadout.owned) ? loadout.owned.join(',') : '') + '|';
  for (const w of weapons) {
    const state = loadout.weapons[w.id];
    signature += w.id + ':' + (state ? state.mag + '/' + state.reserve : '') + ';';
  }
  if (container.dataset.hiklandSignature === signature) return;
  container.dataset.hiklandSignature = signature;
  container.innerHTML = '';
  weapons.forEach((weapon, index) => {
    if (!isWeaponOwned(loadout, weapon.id)) return;
    const state = loadout.weapons[weapon.id] || { mag: 0, reserve: 0 };
    const item = document.createElement('div');
    item.className = 'hk-quick-slot' + (loadout.currentId === weapon.id ? ' active' : '');
    item.innerHTML = '<span class="hk-key">' + (index + 1) + '</span><strong>' + weapon.name + '</strong><small>' + state.mag + '/' + state.reserve + '</small>';
    container.appendChild(item);
  });
  const melee = document.createElement('div');
  melee.className = 'hk-melee-slot';
  melee.innerHTML = '<b>Puños</b>F puño · Z patada · Ctrl agacharse';
  container.appendChild(melee);
}

export function renderInventory(container, player, options = {}) {
  if (!container || !player) return;
  injectStyles();
  container.classList.add('hk-inventory-panel');
  const loadout = player.loadout;
  const weapons = getWeaponList();
  const ammoTypes = getAmmoTypes();
  const current = loadout ? weaponHudState(loadout) : null;
  const orbs = options.orbs || 0;
  const extraLives = options.extraLives || 0;
  const extraLivesLabel = options.extraLivesLabel || 'VIDAS EXTRA';
  const points = Math.max(0, Math.round(Number(options.points) || 0));
  const pointsLabel = options.pointsLabel || 'DRACCOINS';
  const weaponPrices = options.weaponPrices || {};
  const ammoPacks = options.ammoPacks || {};
  const grappleOwned = !!options.grappleOwned;
  const catMaskOwned = !!options.catMaskOwned;
  const grappleCost = Math.max(0, Math.round(Number(options.grapplePrice) || 0));
  const torchCount = Math.max(0, Math.round(Number(options.torchCount) || 0));
  const torchPlaced = Math.max(0, Math.round(Number(options.torchPlaced) || 0));
  const torchCost = Math.max(0, Math.round(Number(options.torchPrice) || 30));
  const flashlightEnabled = !!options.flashlightEnabled;
  const flashlightCharge = Math.max(0, Math.min(100, Math.round(Number(options.flashlightCharge) || 0)));
  const flashlightBatteries = Math.max(0, Math.round(Number(options.flashlightBatteries) || 0));
  const batteryCost = Math.max(0, Math.round(Number(options.batteryPrice) || 25));
  const instruments = Array.isArray(options.instruments) ? options.instruments : [];
  const equippedInstrumentId = options.equippedInstrumentId || null;
  const consumables = Array.isArray(options.consumables) ? options.consumables : [];
  container.innerHTML = `
    <div class="hk-inv-head">
      <h2>INVENTARIO${options.playerLabel ? ' · ' + options.playerLabel : ''}</h2>
      <button class="btn small ghost hk-inv-close" data-hk-close>Cerrar</button>
    </div>
    <div class="hk-inv-stats">
      <div class="hk-inv-stat"><span>${pointsLabel}</span><b>${points}</b></div>
      <div class="hk-inv-stat"><span>ORBES VERDES</span><b>${orbs}</b></div>
      <div class="hk-inv-stat"><span>${extraLivesLabel}</span><b>${extraLives}</b></div>
    </div>
    <div class="hk-inv-section">
      <h3>Armas y tienda</h3>
      ${weapons.map((weapon, index) => {
        const state = loadout && loadout.weapons[weapon.id] ? loadout.weapons[weapon.id] : { mag: 0, reserve: 0 };
        const ammo = ammoTypes.find(a => a.id === weapon.ammoType);
        const owned = isWeaponOwned(loadout, weapon.id);
        const price = Math.max(0, Math.round(Number(weaponPrices[weapon.id]) || 0));
        if (owned) {
          return `<button class="hk-inv-weapon${loadout && loadout.currentId === weapon.id ? ' active' : ''}" data-hk-weapon="${weapon.id}">
            <span class="hk-key">${index + 1}</span>
            <span><b>${weapon.name}</b><small>${ammo ? ammo.name : weapon.ammoType} · daño ${weapon.damage} · alcance ${weapon.range}</small><span class="hk-inv-owned">COMPRADA</span></span>
            <span class="hk-ammo">${state.mag}/${state.reserve}</span>
          </button>`;
        }
        return `<div class="hk-inv-weapon locked">
          <span class="hk-key">${index + 1}</span>
          <span><b>${weapon.name}</b><small>${ammo ? ammo.name : weapon.ammoType} · daño ${weapon.damage} · alcance ${weapon.range}</small><small class="hk-price">${price} Draccoins</small></span>
          <button class="hk-inv-buy" data-hk-buy-weapon="${weapon.id}" ${points < price ? 'disabled' : ''}>Comprar</button>
        </div>`;
      }).join('')}
    </div>
    <div class="hk-inv-section">
      <h3>Munición</h3>
      ${ammoTypes.map(type => {
        const weapon = weapons.find(w => w.ammoType === type.id);
        const owned = weapon ? isWeaponOwned(loadout, weapon.id) : false;
        const pack = ammoPacks[type.id] || { amount: type.pickup || 0, price: 0 };
        return `<div class="hk-inv-shop-row">
          <span><b>${type.name}</b><small>+${pack.amount} balas · ${owned ? (weapon ? weapon.name : 'lista') : 'requiere arma'}</small></span>
          <button class="hk-inv-buy" data-hk-buy-ammo="${type.id}" ${!owned || points < pack.price ? 'disabled' : ''}>${pack.price} D</button>
        </div>`;
      }).join('')}
    </div>
    <div class="hk-inv-section">
      <h3>Equipo</h3>
      <div class="hk-inv-shop-row">
        <span><b>Gancho de pared</b><small>${grappleOwned ? 'Desbloqueado · apunta y pulsa E' : 'Lanza, retrae y alcanza lugares lejanos'}</small></span>
        ${grappleOwned
          ? '<span class="hk-inv-owned">COMPRADO</span>'
          : `<button class="hk-inv-buy" data-hk-buy-grapple ${points < grappleCost ? 'disabled' : ''}>${grappleCost} D</button>`}
      </div>
      <div class="hk-inv-shop-row">
        <span><b>Mascara de gato</b><small>${catMaskOwned ? 'Los gatos se acercan a tu camara' : 'Aun no la tienes; habla con Katti en la caverna'}</small></span>
        ${catMaskOwned ? '<span class="hk-inv-owned">EQUIPADA</span>' : '<span class="hk-inv-owned">BLOQUEADA</span>'}
      </div>
    </div>
    ${instruments.length ? `<div class="hk-inv-section">
      <h3>Instrumentos</h3>
      ${instruments.map((instrument) => {
        const equipped = instrument.id === equippedInstrumentId;
        return `<div class="hk-inv-shop-row">
          <span><b>${instrument.name}</b><small>${instrument.family} · ${equipped ? 'equipado · clic para tocar' : 'en tu colección'}</small></span>
          <button class="hk-inv-buy" data-hk-instrument="${instrument.id}" data-hk-equipped="${equipped ? '1' : '0'}">${equipped ? 'Desequipar' : 'Equipar'}</button>
        </div>`;
      }).join('')}
    </div>` : ''}
    ${consumables.length ? `<div class="hk-inv-section">
      <h3>Consumibles</h3>
      ${consumables.map((entry) => `<div class="hk-inv-shop-row">
        <span><b>${entry.name}</b><small>${entry.category || 'Consumible'} · ${entry.count} en mochila</small></span>
        <button class="hk-inv-buy" data-hk-use-consumable="${entry.id}">Usar</button>
      </div>`).join('')}
    </div>` : ''}
    <div class="hk-inv-section">
      <h3>Antorchas</h3>
      <div class="hk-inv-shop-row">
        <span><b>Antorcha de mano</b><small>${torchCount} en mochila · ${torchPlaced} colocadas · N para colocar/recoger</small></span>
        <button class="hk-inv-buy" data-hk-buy-torch ${points < torchCost ? 'disabled' : ''}>${torchCost} D</button>
      </div>
    </div>
    <div class="hk-inv-section">
      <h3>Linterna</h3>
      <div class="hk-inv-shop-row">
        <span><b>Linterna ${flashlightEnabled ? 'encendida' : 'apagada'}</b><small>Carga ${flashlightCharge}% · pilas de repuesto ${flashlightBatteries} · L para encender/apagar</small></span>
        <button class="hk-inv-buy" data-hk-toggle-flashlight>${flashlightEnabled ? 'Apagar' : 'Encender'}</button>
      </div>
      <div class="hk-inv-shop-row">
        <span><b>Pila recargable</b><small>Recarga la linterna al agotarse · también aparecen por el mapa</small></span>
        <button class="hk-inv-buy" data-hk-buy-battery ${points < batteryCost ? 'disabled' : ''}>${batteryCost} D</button>
      </div>
    </div>
    <div class="hk-inv-section">
      <h3>Cuerpo a cuerpo</h3>
      <div class="hk-inv-melee"><span><b>${MELEE_INFO.name}</b> · daño ${MELEE_INFO.damage} · alcance ${MELEE_INFO.range} m</span><span>F / Botón 1</span></div>
    </div>
    <div class="hk-inv-help">
      ${options.combat === false
        ? 'Mascotas: hazles una foto (P) de noche y atrápalas con la linterna (L).<br>Observatorio: pulsa E cerca del domo y apunta a una constelación para descubrirla.<br>Inventario: I / Tab · Mapa: M · Foto: P · Galería: B · Linterna: L'
        : 'Cambio rápido: 1/2/3 · rueda del ratón · Botón 11 del mando.<br>Inventario: I / Tab · Botón 4 del mando. Melee: F o Botón 1 a pie.<br>Gancho: mantén apuntar y pulsa E; E retrae; Espacio suelta.<br>Antorcha: N colocas/recoges · Linterna: L enciende/apaga · Galería: B · Foto: P · Grabar (mantener): V'}
    </div>
    <button class="btn hk-inv-close" data-hk-close>Cerrar inventario</button>
  `;
  if (options.combat === false) {
    container.querySelectorAll('.hk-inv-section').forEach((sec) => {
      const h3 = sec.querySelector('h3');
      const t = h3 ? h3.textContent : '';
      if (t.indexOf('Armas') === 0 || t.indexOf('Munici') === 0 || t.indexOf('Cuerpo a cuerpo') === 0) sec.remove();
    });
  }
  const close = () => { if (options.onClose) options.onClose(); };
  container.querySelectorAll('[data-hk-close]').forEach(btn => btn.addEventListener('click', close));
  if (options.onSelectWeapon) {
    container.querySelectorAll('[data-hk-weapon]').forEach(btn => {
      btn.addEventListener('click', () => options.onSelectWeapon(btn.dataset.hkWeapon));
    });
  }
  if (options.onBuyWeapon) {
    container.querySelectorAll('[data-hk-buy-weapon]').forEach(btn => {
      btn.addEventListener('click', () => options.onBuyWeapon(btn.dataset.hkBuyWeapon));
    });
  }
  if (options.onBuyAmmo) {
    container.querySelectorAll('[data-hk-buy-ammo]').forEach(btn => {
      btn.addEventListener('click', () => options.onBuyAmmo(btn.dataset.hkBuyAmmo));
    });
  }
  if (options.onBuyGrapple) {
    container.querySelectorAll('[data-hk-buy-grapple]').forEach(btn => {
      btn.addEventListener('click', () => options.onBuyGrapple());
    });
  }
  if (options.onEquipInstrument || options.onUnequipInstrument) {
    container.querySelectorAll('[data-hk-instrument]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.hkEquipped === '1') {
          if (options.onUnequipInstrument) options.onUnequipInstrument();
        } else if (options.onEquipInstrument) {
          options.onEquipInstrument(btn.dataset.hkInstrument);
        }
      });
    });
  }
  if (options.onBuyTorch) {
    container.querySelectorAll('[data-hk-buy-torch]').forEach(btn => {
      btn.addEventListener('click', () => options.onBuyTorch());
    });
  }
  if (options.onToggleFlashlight) {
    container.querySelectorAll('[data-hk-toggle-flashlight]').forEach(btn => {
      btn.addEventListener('click', () => options.onToggleFlashlight());
    });
  }
  if (options.onBuyBattery) {
    container.querySelectorAll('[data-hk-buy-battery]').forEach(btn => {
      btn.addEventListener('click', () => options.onBuyBattery());
    });
  }
  if (options.onUseConsumable) {
    container.querySelectorAll('[data-hk-use-consumable]').forEach(btn => {
      btn.addEventListener('click', () => options.onUseConsumable(btn.dataset.hkUseConsumable));
    });
  }
  return current;
}
