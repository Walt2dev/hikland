// touchControls.js - Joysticks y botones táctiles para jugar desde el móvil.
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
  paw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="8" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="17" cy="8" r="1.8"/><path d="M12 11c-3 0-5 2.2-5 4.5 0 1.7 1.4 2.8 3 2.8 1 0 1.4-.4 2-.4s1 .4 2 .4c1.6 0 3-1.1 3-2.8C17 13.2 15 11 12 11z"/></svg>'
};

const MAIN_ACTIONS = [
  { action: 'switch', label: 'Arma', cls: 'switch' },
  { action: 'aim', label: 'Apuntar', cls: 'aim' },
  { action: 'reload', label: 'Recargar', cls: 'reload' },
  { action: 'interact', label: 'Usar', cls: 'interact' },
  { action: 'jump', label: 'Saltar', cls: 'jump' },
  { action: 'fire', label: 'Disparar', cls: 'fire' },
  { action: 'more', label: 'Más', cls: 'more' }
];

const MORE_ACTIONS = [
  { action: 'flashlight', label: 'Linterna', cls: 'flashlight' },
  { action: 'photo', label: 'Foto', cls: 'photo' },
  { action: 'gallery', label: 'Galería', cls: 'gallery' },
  { action: 'melee', label: 'Puño', cls: 'melee' },
  { action: 'kick', label: 'Patada', cls: 'kick' },
  { action: 'petClue', label: 'Mascota', cls: 'paw' },
  { action: 'sprint', label: 'Correr', cls: 'sprint' },
  { action: 'crouch', label: 'Agacharse', cls: 'crouch' },
  { action: 'pause', label: 'Pausa', cls: 'pause' },
  { action: 'inventory', label: 'Inventario', cls: 'inventory' },
  { action: 'map', label: 'Mapa', cls: 'map' }
];

function buttonHtml(item) {
  return `<button type="button" class="touch-btn ${item.cls}" data-action="${item.action}" aria-label="${item.label}" title="${item.label}">${ICONS[item.cls] || ''}<span>${item.label}</span></button>`;
}

export function createTouchControls(options = {}) {
  const state = options.state;
  const callbacks = options.callbacks || {};
  if (!state) return null;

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
    <div class="touch-actions">
      ${MAIN_ACTIONS.map(buttonHtml).join('')}
    </div>
    <div class="touch-vehicle" id="touch-vehicle">
      <button type="button" class="touch-btn vehicle-btn vehicle-exit" data-action="exitVehicle" aria-label="Bajar del vehículo" title="Bajar del vehículo">${ICONS.exitCar}<span>BAJAR</span></button>
      <button type="button" class="touch-btn vehicle-btn vehicle-brake" data-action="vehicleBrake" aria-label="Frenar o retroceder" title="Frenar o retroceder">${ICONS.brake}<span>FRENO</span></button>
      <button type="button" class="touch-btn vehicle-btn vehicle-accel" data-action="vehicleAccel" aria-label="Acelerar" title="Acelerar">${ICONS.gas}<span>GAS</span></button>
    </div>
    <button type="button" class="touch-btn touch-house" data-action="house" aria-label="Negociar casa" title="Negociar casa" hidden>${ICONS.house}<span>Casa</span></button>
    <div class="touch-more" id="touch-more">
      ${MORE_ACTIONS.map(buttonHtml).join('')}
    </div>
  `;
  const host = document.getElementById('game-ui') || document.body;
  host.appendChild(root);

  const morePanel = root.querySelector('#touch-more');
  const moreButton = root.querySelector('[data-action="more"]');
  let moreOpen = false;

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
    const hold = action === 'fire' || action === 'jump' || action === 'aim'
      || action === 'vehicleAccel' || action === 'vehicleBrake';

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
        state.touchAiming = true;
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
      if (action === 'aim') state.touchAiming = false;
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

  root.querySelectorAll('.touch-btn[data-action]').forEach(bindButton);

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
    }
  }

  function update(extra = {}) {
    const house = root.querySelector('[data-action="house"]');
    if (house) house.hidden = !extra.nearNpc;
    const driving = !!extra.driving;
    root.classList.toggle('is-driving', driving);
    if (driving) toggleMore(false);
  }

  return {
    root,
    setVisible,
    update,
    toggleMore,
    destroy() {
      root.remove();
    }
  };
}
