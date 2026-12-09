// touchControls.js - Joysticks y pad de acciones táctiles para jugar desde el móvil.
const ICONS = {
  fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/></svg>',
  jump: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5"/><path d="m5 12 7-7 7 7"/></svg>',
  gas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5"/><path d="m5 12 7-7 7 7"/></svg>',
  brake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15"/><path d="m5 12 7 7 7-7"/></svg>',
  interact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V6a2 2 0 0 1 4 0v5"/><path d="M13 11V5a2 2 0 0 1 4 0v6"/><path d="M17 11V8a2 2 0 0 1 4 0v7a6 6 0 0 1-6 6h-3a6 6 0 0 1-4.8-2.4L5 15a2 2 0 0 1 3.2-2.4L9 14"/></svg>',
  reload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>',
  aim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/></svg>',
  switch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h12l-3-3"/><path d="M20 17H8l3 3"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  flashlight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l1 5-2 2v11H10V10L8 8z"/><path d="M9 3h6"/><path d="M10 13h4"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></svg>',
  gallery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m21 15-5-5L5 20"/></svg>',
  melee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11V7a2 2 0 0 1 4 0v4"/><path d="M11 11V5a2 2 0 0 1 4 0v6"/><path d="M15 11V7a2 2 0 0 1 4 0v8a6 6 0 0 1-6 6h-2a5 5 0 0 1-4-2L3 14a2 2 0 0 1 3-2z"/></svg>',
  kick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h4l2 10 8 2v4H8L6 10z"/><path d="M6 10H3"/></svg>',
  sprint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4a2 2 0 1 0-4 0 2 2 0 0 0 4 0z"/><path d="m10 10 3 3 4-1"/><path d="m9 15-3 5"/><path d="m13 13 3 7"/><path d="M5 8h4"/></svg>',
  crouch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><path d="M12 8v5l-3 3"/><path d="M12 13h5"/><path d="m9 20 3-4 3 4"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  inventory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16v12H4z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/><path d="M4 12h16"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>',
  house: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  exitCar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 8l4 4-4 4"/><path d="M14 12H3"/></svg>',
  paw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="8" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="17" cy="8" r="1.8"/><path d="M12 11c-3 0-5 2.2-5 4.5 0 1.7 1.4 2.8 3 2.8 1 0 1.4-.4 2-.4s1 .4 2 .4c1.6 0 3-1.1 3-2.8C17 13.2 15 11 12 11z"/></svg>',
  grapple: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v6"/><path d="M9 9h6l-1 4h-4z"/><path d="M12 13v4"/><path d="M8 20a4 4 0 0 0 8 0"/><path d="M6 17a2 2 0 0 1 2 2"/><path d="M18 17a2 2 0 0 0-2 2"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M3 9h18"/><path d="M8 20v-6h8v6"/></svg>',
  talk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/><path d="M8 10h8M8 14h5"/></svg>',
  audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>',
  flora: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V11"/><path d="M12 11C7 11 5 8 5 4c4 0 7 2 7 7z"/><path d="M12 14c4 0 6-2.5 6-6-3.5 0-6 2-6 6z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 5h11l-2 4 2 4H5"/></svg>',
  config: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>'
};

const ACTION_DEFS = {
  interact: { label: 'Interactuar', icon: ICONS.interact },
  grapple: { label: 'Gancho', icon: ICONS.grapple },
  flashlight: { label: 'Linterna', icon: ICONS.flashlight },
  photo: { label: 'Foto', icon: ICONS.photo },
  fire: { label: 'Disparar', icon: ICONS.fire, hold: true },
  jump: { label: 'Saltar', icon: ICONS.jump, hold: true },
  aim: { label: 'Apuntar', icon: ICONS.aim, toggle: true },
  reload: { label: 'Recargar', icon: ICONS.reload },
  switch: { label: 'Arma', icon: ICONS.switch },
  melee: { label: 'Puño', icon: ICONS.melee },
  kick: { label: 'Patada', icon: ICONS.kick },
  sprint: { label: 'Correr', icon: ICONS.sprint, toggle: true },
  crouch: { label: 'Agacharse', icon: ICONS.crouch, toggle: true },
  gallery: { label: 'Galería', icon: ICONS.gallery },
  petClue: { label: 'Mascota', icon: ICONS.paw },
  inventory: { label: 'Inventario', icon: ICONS.inventory },
  map: { label: 'Mapa', icon: ICONS.map },
  pause: { label: 'Pausa', icon: ICONS.pause },
  house: { label: 'Casa', icon: ICONS.house },
  exitVehicle: { label: 'Bajar', icon: ICONS.exitCar },
  vehicleAccel: { label: 'Gas', icon: ICONS.gas, hold: true },
  vehicleBrake: { label: 'Freno', icon: ICONS.brake, hold: true }
};

const ACTION_ORDER = Object.keys(ACTION_DEFS);
const PAD_ACTION_ORDER = ACTION_ORDER.filter((action) => action !== 'grapple');
const PAD_SLOTS = ['bottom', 'left', 'top', 'right'];
const DEFAULT_SLOTS = { bottom: 'interact', left: 'jump', top: 'photo', right: 'aim' };
const PAD_KEY = 'hikland_touch_pad_v2';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function loadPadConfig() {
  let raw = {};
  try { raw = JSON.parse(localStorage.getItem(PAD_KEY) || '{}') || {}; } catch (e) { raw = {}; }
  const slots = {};
  const used = new Set();
  for (const slot of PAD_SLOTS) {
    let action = raw.slots && raw.slots[slot];
    if (!PAD_ACTION_ORDER.includes(action) || used.has(action)) action = null;
    if (!action) {
      action = DEFAULT_SLOTS[slot];
      if (used.has(action)) {
        const spare = PAD_ACTION_ORDER.find((a) => !used.has(a) && a !== 'interact');
        action = spare || 'interact';
      }
    }
    used.add(action);
    slots[slot] = action;
  }
  return {
    slots,
    scale: clamp(Number(raw.scale) || 1, 0.75, 1.35),
    opacity: clamp(Number(raw.opacity) || 1, 0.4, 1)
  };
}

function savePadConfig(config) {
  try {
    localStorage.setItem(PAD_KEY, JSON.stringify(config));
  } catch (e) { /* noop */ }
}

function padButtonHtml(action, slot) {
  const def = ACTION_DEFS[action] || ACTION_DEFS.interact;
  return `<button type="button" class="touch-btn pad-slot ${def.hold ? 'is-hold' : ''} ${def.toggle ? 'is-toggle' : ''}" data-action="${action}" data-slot="${slot}" aria-label="${def.label}" title="${def.label}">${def.icon}<span>${def.label}</span></button>`;
}

function moreButtonHtml(action) {
  const def = ACTION_DEFS[action];
  if (!def) return '';
  return `<button type="button" class="touch-btn ${def.hold ? 'is-hold' : ''} ${def.toggle ? 'is-toggle' : ''}" data-action="${action}" aria-label="${def.label}" title="${def.label}">${def.icon}<span>${def.label}</span></button>`;
}

const CONFIG_BUTTON_HTML = `<button type="button" class="touch-btn config" data-action="config" aria-label="Personalizar pad" title="Personalizar pad">${ICONS.config}<span>Pad</span></button>`;

export function createTouchControls(options = {}) {
  const state = options.state;
  const callbacks = options.callbacks || {};
  if (!state) return null;

  let pad = loadPadConfig();

  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.className = 'touch-controls hidden';
  root.innerHTML = `
    <div class="touch-stick touch-move" data-stick="move" aria-label="Movimiento">
      <span class="touch-stick-label">MOVER</span>
      <div class="touch-stick-knob"></div>
    </div>
    <div class="touch-stick touch-look" data-stick="look" aria-label="Cámara">
      <span class="touch-stick-label">CÁMARA</span>
      <div class="touch-stick-knob"></div>
    </div>
    <div class="touch-pad" id="touch-pad" role="group" aria-label="Acciones"></div>
    <div class="touch-vehicle" id="touch-vehicle">
      <button type="button" class="touch-btn vehicle-btn vehicle-exit" data-action="exitVehicle" aria-label="Bajar del vehículo" title="Bajar del vehículo">${ICONS.exitCar}<span>BAJAR</span></button>
      <button type="button" class="touch-btn vehicle-btn vehicle-brake" data-action="vehicleBrake" aria-label="Frenar o retroceder" title="Frenar o retroceder">${ICONS.brake}<span>FRENO</span></button>
      <button type="button" class="touch-btn vehicle-btn vehicle-accel" data-action="vehicleAccel" aria-label="Acelerar" title="Acelerar">${ICONS.gas}<span>GAS</span></button>
    </div>
    <button type="button" class="touch-btn touch-house" data-action="house" aria-label="Negociar casa" title="Negociar casa" hidden>${ICONS.house}<span>Casa</span></button>
    <div class="touch-more" id="touch-more" role="group" aria-label="Más acciones"></div>
    <div class="touch-pad-config" id="touch-pad-config" hidden>
      <div class="tpc-panel" role="dialog" aria-modal="true" aria-label="Personalizar pad de acciones">
        <div class="tpc-head">
          <h3>Personalizar pad</h3>
          <button type="button" class="btn small ghost" data-tpc-close>Cerrar</button>
        </div>
        <p class="tpc-note">Elige qué acción va en cada vértice del diamante. Si repites una acción, se intercambian de sitio. El gancho aparece arriba a la izquierda mientras apuntas.</p>
        <div class="tpc-body">
          <label>Inferior (principal)<select data-tpc-slot="bottom"></select></label>
          <label>Izquierda<select data-tpc-slot="left"></select></label>
          <label>Arriba<select data-tpc-slot="top"></select></label>
          <label>Derecha<select data-tpc-slot="right"></select></label>
          <label>Escala <output data-tpc-scale-out>100%</output><input type="range" data-tpc-scale min="0.75" max="1.35" step="0.05"></label>
          <label>Opacidad <output data-tpc-opacity-out>100%</output><input type="range" data-tpc-opacity min="0.4" max="1" step="0.05"></label>
        </div>
        <div class="tpc-actions">
          <button type="button" class="btn ghost" data-tpc-reset>Restaurar</button>
          <button type="button" class="btn" data-tpc-done>Listo</button>
        </div>
      </div>
    </div>
  `;
  const host = document.getElementById('game-ui') || document.body;
  host.appendChild(root);

  const padEl = root.querySelector('#touch-pad');
  const morePanel = root.querySelector('#touch-more');
  const configPanel = root.querySelector('#touch-pad-config');
  const houseButton = root.querySelector('[data-action="house"]');
  let moreButton = null;
  let moreOpen = false;
  let configOpen = false;
  let cachedContext = null;

  function applyPadStyle() {
    root.style.setProperty('--pad-scale', String(pad.scale));
    root.style.setProperty('--pad-opacity', String(pad.opacity));
  }

  function applyContextTo(scope) {
    if (!cachedContext) return;
    scope.querySelectorAll('[data-action="interact"]').forEach((btn) => {
      btn.innerHTML = cachedContext.icon + '<span>' + cachedContext.label + '</span>';
      btn.classList.toggle('is-ready', cachedContext.ready);
      btn.classList.toggle('is-idle', !cachedContext.ready);
      btn.setAttribute('aria-label', cachedContext.label);
      btn.title = cachedContext.label;
    });
  }

  let toggleStateKey = '';
  function syncToggleStates(force = false) {
    const key = (state.touchAiming ? 1 : 0) + '|' + (state.touchSprint ? 1 : 0) + '|' + (state.touchCrouch ? 1 : 0);
    if (!force && key === toggleStateKey) return;
    toggleStateKey = key;
    root.querySelectorAll('[data-action="aim"]').forEach((btn) => btn.classList.toggle('active', !!state.touchAiming));
    root.querySelectorAll('[data-action="sprint"]').forEach((btn) => btn.classList.toggle('active', !!state.touchSprint));
    root.querySelectorAll('[data-action="crouch"]').forEach((btn) => btn.classList.toggle('active', !!state.touchCrouch));
  }

  function renderPad() {
    padEl.innerHTML = PAD_SLOTS.map((slot) => padButtonHtml(pad.slots[slot], slot)).join('')
      + `<button type="button" class="touch-btn pad-grapple" data-action="grapple" aria-label="Gancho" title="Gancho">${ICONS.grapple}<span>Gancho</span></button>`
      + `<button type="button" class="touch-btn pad-more" data-action="more" aria-label="Más acciones" title="Más acciones">${ICONS.more}<span>Más</span></button>`;
    moreButton = padEl.querySelector('[data-action="more"]');
    applyPadStyle();
    bindButtons(padEl);
    applyContextTo(padEl);
    syncToggleStates(true);
  }

  function renderMore() {
    const used = new Set(PAD_SLOTS.map((slot) => pad.slots[slot]));
    const actions = ACTION_ORDER.filter((action) => action !== 'grapple' && !used.has(action));
    morePanel.innerHTML = actions.map(moreButtonHtml).join('') + CONFIG_BUTTON_HTML;
    bindButtons(morePanel);
    applyContextTo(morePanel);
    syncToggleStates(true);
  }

  function resetStick(stick, kind) {
    const knob = stick.querySelector('.touch-stick-knob');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
    stick.classList.remove('active');
    if (kind === 'move') {
      state.touchMoveX = 0;
      state.touchMoveY = 0;
    } else {
      state.touchLookX = 0;
      state.touchLookY = 0;
    }
  }

  function bindStick(stick) {
    const kind = stick.dataset.stick;
    const knob = stick.querySelector('.touch-stick-knob');
    let pointerId = null;
    let centerX = 0;
    let centerY = 0;
    let radius = 1;

    const move = (event) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      let dx = event.clientX - centerX;
      let dy = event.clientY - centerY;
      const length = Math.hypot(dx, dy);
      if (length > radius) {
        dx = (dx / length) * radius;
        dy = (dy / length) * radius;
      }
      if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
      let nx = dx / radius;
      let ny = dy / radius;
      const magnitude = Math.hypot(nx, ny);
      if (magnitude < 0.12) {
        nx = 0;
        ny = 0;
      }
      if (kind === 'move') {
        state.touchMoveX = nx;
        state.touchMoveY = -ny;
      } else {
        state.touchLookX = nx;
        state.touchLookY = ny;
      }
    };

    const end = () => {
      pointerId = null;
      resetStick(stick, kind);
    };

    stick.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      pointerId = event.pointerId;
      try { stick.setPointerCapture(event.pointerId); } catch (e) { /* noop */ }
      const rect = stick.getBoundingClientRect();
      centerX = rect.left + rect.width / 2;
      centerY = rect.top + rect.height / 2;
      radius = rect.width * 0.42;
      stick.classList.add('active');
      move(event);
    });
    stick.addEventListener('pointermove', (event) => {
      if (pointerId === null) return;
      event.preventDefault();
      move(event);
    });
    stick.addEventListener('pointerup', (event) => {
      event.preventDefault();
      end();
    });
    stick.addEventListener('pointercancel', end);
    stick.addEventListener('lostpointercapture', end);
  }

  root.querySelectorAll('[data-stick]').forEach(bindStick);

  function toggleMore(force) {
    moreOpen = typeof force === 'boolean' ? force : !moreOpen;
    if (morePanel) morePanel.classList.toggle('open', moreOpen);
    if (moreButton) moreButton.classList.toggle('active', moreOpen);
  }

  function bindButton(button) {
    const action = button.dataset.action;
    if (!action) return;

    if (action === 'config') {
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        openConfig();
      });
      return;
    }

    const def = ACTION_DEFS[action];
    const hold = !!(def && def.hold);

    const down = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (action === 'more') {
        toggleMore();
        return;
      }
      button.classList.add('active');
      if (action === 'fire') {
        state.touchFire = true;
        if (callbacks.onFireDown) callbacks.onFireDown();
      } else if (action === 'jump') {
        state.touchJump = true;
      } else if (action === 'aim') {
        state.touchAiming = !state.touchAiming;
        button.classList.toggle('active', state.touchAiming);
      } else if (action === 'sprint') {
        state.touchSprint = !state.touchSprint;
        button.classList.toggle('active', state.touchSprint);
      } else if (action === 'crouch') {
        state.touchCrouch = !state.touchCrouch;
        button.classList.toggle('active', state.touchCrouch);
      } else if (action === 'vehicleAccel') {
        state.touchAccel = true;
      } else if (action === 'vehicleBrake') {
        state.touchBrake = true;
      } else if (action === 'house') {
        if (callbacks.house) callbacks.house();
        toggleMore(false);
      } else if (typeof callbacks[action] === 'function') {
        callbacks[action]();
      }
      if (button.closest('#touch-more')) toggleMore(false);
    };

    const up = (event) => {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (action === 'fire') state.touchFire = false;
      if (action === 'jump') state.touchJump = false;
      if (action === 'vehicleAccel') state.touchAccel = false;
      if (action === 'vehicleBrake') state.touchBrake = false;
      if (hold) button.classList.remove('active');
    };

    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('pointerleave', (event) => {
      if (hold) up(event);
    });
  }

  function bindButtons(scope) {
    scope.querySelectorAll('.touch-btn[data-action]').forEach(bindButton);
  }

  // ----- Personalización del pad -----
  const slotSelects = {};
  const scaleInput = configPanel.querySelector('[data-tpc-scale]');
  const opacityInput = configPanel.querySelector('[data-tpc-opacity]');
  const scaleOut = configPanel.querySelector('[data-tpc-scale-out]');
  const opacityOut = configPanel.querySelector('[data-tpc-opacity-out]');

  for (const slot of PAD_SLOTS) {
    const select = configPanel.querySelector('[data-tpc-slot="' + slot + '"]');
    slotSelects[slot] = select;
    select.innerHTML = PAD_ACTION_ORDER.map((action) => `<option value="${action}">${ACTION_DEFS[action].label}</option>`).join('');
    select.addEventListener('change', () => {
      const action = select.value;
      if (!PAD_ACTION_ORDER.includes(action)) return;
      const otherSlot = PAD_SLOTS.find((s) => s !== slot && pad.slots[s] === action);
      if (otherSlot) pad.slots[otherSlot] = pad.slots[slot];
      pad.slots[slot] = action;
      savePadConfig(pad);
      syncConfigForm();
      renderPad();
      renderMore();
    });
  }

  function syncConfigForm() {
    for (const slot of PAD_SLOTS) {
      if (slotSelects[slot]) slotSelects[slot].value = pad.slots[slot];
    }
    if (scaleInput) scaleInput.value = String(pad.scale);
    if (opacityInput) opacityInput.value = String(pad.opacity);
    if (scaleOut) scaleOut.textContent = Math.round(pad.scale * 100) + '%';
    if (opacityOut) opacityOut.textContent = Math.round(pad.opacity * 100) + '%';
  }

  if (scaleInput) {
    scaleInput.addEventListener('input', () => {
      pad.scale = clamp(Number(scaleInput.value) || 1, 0.75, 1.35);
      if (scaleOut) scaleOut.textContent = Math.round(pad.scale * 100) + '%';
      applyPadStyle();
      savePadConfig(pad);
    });
  }
  if (opacityInput) {
    opacityInput.addEventListener('input', () => {
      pad.opacity = clamp(Number(opacityInput.value) || 1, 0.4, 1);
      if (opacityOut) opacityOut.textContent = Math.round(pad.opacity * 100) + '%';
      applyPadStyle();
      savePadConfig(pad);
    });
  }

  function setConfigOpen(open) {
    configOpen = open;
    configPanel.hidden = !open;
    configPanel.classList.toggle('show', open);
    if (open) {
      toggleMore(false);
      syncConfigForm();
    }
    if (callbacks.onPadConfig) callbacks.onPadConfig(open);
  }

  function openConfig() { setConfigOpen(true); }

  configPanel.querySelector('[data-tpc-close]').addEventListener('click', () => setConfigOpen(false));
  configPanel.querySelector('[data-tpc-done]').addEventListener('click', () => setConfigOpen(false));
  configPanel.querySelector('[data-tpc-reset]').addEventListener('click', () => {
    pad = { slots: { ...DEFAULT_SLOTS }, scale: 1, opacity: 1 };
    savePadConfig(pad);
    syncConfigForm();
    renderPad();
    renderMore();
  });
  configPanel.addEventListener('click', (event) => {
    if (event.target === configPanel) setConfigOpen(false);
  });

  function setVisible(visible) {
    root.classList.toggle('hidden', !visible);
    if (!visible) {
      state.touchMoveX = 0;
      state.touchMoveY = 0;
      state.touchLookX = 0;
      state.touchLookY = 0;
      state.touchJump = false;
      state.touchFire = false;
      state.touchAiming = false;
      state.touchAccel = false;
      state.touchBrake = false;
      toggleMore(false);
      syncToggleStates(true);
      if (configOpen) setConfigOpen(false);
    }
  }

  function setContextInteract(context) {
    const label = (context && context.label) || 'Interactuar';
    const iconKey = (context && context.icon) || 'interact';
    const icon = ICONS[iconKey] || ICONS.interact;
    const ready = !!(context && context.ready);
    if (cachedContext && cachedContext.label === label && cachedContext.icon === icon && cachedContext.ready === ready) return;
    cachedContext = { label, icon, ready };
    applyContextTo(root);
  }

  function update(extra = {}) {
    if (houseButton) houseButton.hidden = !extra.nearNpc;
    const driving = !!extra.driving;
    const aiming = !!extra.aiming;
    const canGrapple = extra.canGrapple === undefined ? true : !!extra.canGrapple;
    root.classList.toggle('is-driving', driving);
    root.classList.toggle('is-aiming', !driving && aiming && canGrapple);
    if (driving) toggleMore(false);
    else { state.touchAccel = false; state.touchBrake = false; }
    if (extra.interact) setContextInteract(extra.interact);
    syncToggleStates();
  }

  renderPad();
  renderMore();
  root.querySelectorAll('#touch-vehicle .touch-btn, .touch-house').forEach(bindButton);
  applyPadStyle();
  syncConfigForm();

  return {
    root,
    setVisible,
    update,
    toggleMore,
    setContextInteract,
    openConfig,
    destroy() {
      root.remove();
    }
  };
}
