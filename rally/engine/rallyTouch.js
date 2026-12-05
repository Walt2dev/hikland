const HOLD_ACTIONS = new Set(['left', 'right', 'accel', 'brake', 'turbo']);

function touchEnabled() {
  const forced = new URLSearchParams(location.search).get('touch');
  if (forced === '1') return true;
  if (forced === '0') return false;
  return (navigator.maxTouchPoints || 0) > 0
    || window.matchMedia('(pointer: coarse)').matches;
}

export function createRallyTouchControls(options = {}) {
  const root = document.getElementById('rally-touch');
  const enabled = !!root && touchEnabled();
  if (!enabled) {
    if (root) root.classList.add('hidden');
    return {
      enabled: false,
      setGame() {},
      setVisible() {},
      reset() {},
      destroy() {}
    };
  }

  document.body.classList.add('touch-rally');
  const pressed = { left: false, right: false, accel: false, brake: false, turbo: false };
  const buttons = new Map();
  const releases = [];
  let game = null;

  root.querySelectorAll('[data-touch]').forEach((button) => {
    buttons.set(button.dataset.touch, button);
  });

  function apply() {
    if (!game || typeof game.setTouchInput !== 'function') return;
    const throttle = (pressed.accel ? 1 : 0) - (pressed.brake ? 1 : 0);
    const steer = (pressed.right ? 1 : 0) - (pressed.left ? 1 : 0);
    game.setTouchInput({ throttle, steer, brake: false, turbo: pressed.turbo });
  }

  function reset() {
    for (const release of releases) release();
    if (game && typeof game.clearTouchInput === 'function') game.clearTouchInput();
  }

  function bind(button) {
    const action = button.dataset.touch;
    let pointerId = null;

    const release = () => {
      const id = pointerId;
      pointerId = null;
      button.classList.remove('active');
      if (HOLD_ACTIONS.has(action)) pressed[action] = false;
      if (id !== null) {
        try { button.releasePointerCapture(id); } catch (error) { /* noop */ }
      }
    };
    releases.push(release);

    const down = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (action === 'item' || action === 'pause') {
        try { button.setPointerCapture(event.pointerId); } catch (error) { /* noop */ }
        button.classList.add('active');
        if (action === 'item' && options.onItem) options.onItem();
        if (action === 'pause' && options.onPause) options.onPause();
        return;
      }
      if (!HOLD_ACTIONS.has(action) || pointerId !== null) return;
      pointerId = event.pointerId;
      try { button.setPointerCapture(event.pointerId); } catch (error) { /* noop */ }
      button.classList.add('active');
      pressed[action] = true;
      apply();
    };

    const up = (event) => {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (!HOLD_ACTIONS.has(action)) {
        button.classList.remove('active');
        return;
      }
      if (pointerId !== null && event && event.pointerId !== pointerId) return;
      release();
      apply();
    };

    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
  }

  buttons.forEach(bind);

  function setGame(nextGame) {
    game = nextGame || null;
    reset();
    apply();
  }

  function setVisible(visible) {
    root.classList.toggle('hidden', !visible);
    if (!visible) reset();
  }

  function destroy() {
    reset();
    document.body.classList.remove('touch-rally');
  }

  return { enabled: true, setGame, setVisible, reset, destroy };
}
