// gamepad.js - Soporte de mando generico con perfiles, calibracion y remapeo.

const SETTINGS_KEY = 'hikland_gamepad_settings';
const PROFILE_PREFIX = 'hikland_gamepad_profile_';
const MAP_VERSION = 2;

const DEFAULT_MAPPING = {
  mapVersion: MAP_VERSION,
  axes: {
    moveX: { index: 0, sign: 1 },
    moveY: { index: 1, sign: 1 },
    lookX: { index: 2, sign: 1 },
    lookY: { index: 3, sign: 1 }
  },
  buttons: {
    jump: 0,
    interact: 2,
    reload: 3,
    aim: 6,
    fire: 7,
    sprint: 5,
    journal: 8,
    pause: 9,
    exitVehicle: 1,
    refuel: 4,
    handbrake: 6,
    weaponNext: 11,
    weaponPrev: 12,
    melee: 1,
    kick: 16,
    crouch: 17,
    inventory: 4,
    map: 8,
    photo: 10,
    gallery: 13,
    torch: 14,
    record: 15,
    zoomIn: 4,
    zoomOut: 5
  }
};

const DEFAULT_SETTINGS = {
  deadzone: 0.18,
  lookSensitivity: 2.6,
  invertY: false,
  swapSticks: false
};

function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

function profileKey(id) {
  return PROFILE_PREFIX + encodeURIComponent(id || 'default');
}

export function createGamepadManager(options = {}) {
  const boundIndex = Number.isInteger(options.padIndex) ? options.padIndex : null;
  let settings = { ...DEFAULT_SETTINGS };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    settings = { ...settings, ...saved };
  } catch (e) { /* noop */ }

  let activeId = '';
  let mapping = clone(DEFAULT_MAPPING);
  let prevButtons = {};
  let connected = false;

  function loadProfile(id) {
    try {
      const data = JSON.parse(localStorage.getItem(profileKey(id)) || 'null');
      if (data && data.axes && data.buttons) {
        const merged = clone(DEFAULT_MAPPING);
        merged.axes = { ...merged.axes, ...(data.axes || {}) };
        merged.buttons = { ...merged.buttons, ...(data.buttons || {}) };
        if (data.mapVersion !== MAP_VERSION) {
          merged.buttons.sprint = 5;
          merged.buttons.handbrake = 6;
          merged.mapVersion = MAP_VERSION;
          try { localStorage.setItem(profileKey(id), JSON.stringify(merged)); } catch (e) { /* noop */ }
        }
        return merged;
      }
    } catch (e) { /* noop */ }
    return clone(DEFAULT_MAPPING);
  }

  function saveProfile() {
    if (!activeId) return;
    try { localStorage.setItem(profileKey(activeId), JSON.stringify(mapping)); } catch (e) { /* noop */ }
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* noop */ }
  }

  function getPads() {
    try {
      return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function selectPad(pads) {
    if (!pads.length) return null;
    if (boundIndex !== null) {
      return pads.find(p => p.index === boundIndex) || pads[boundIndex] || null;
    }
    return pads.find(p => p.id === activeId) || pads[0] || null;
  }

  function activePad() {
    return selectPad(getPads());
  }

  function deadzone(v) {
    const dz = settings.deadzone;
    const a = Math.abs(v);
    if (a <= dz) return 0;
    return clamp((a - dz) / (1 - dz), 0, 1) * Math.sign(v);
  }

  function readAxis(def) {
    const pad = activePad();
    if (!pad || !def || pad.axes[def.index] === undefined) return 0;
    return deadzone(clamp(pad.axes[def.index] * (def.sign || 1), -1, 1));
  }

  function buttonValue(index) {
    const pad = activePad();
    if (!pad || index === undefined || index === null) return 0;
    const b = pad.buttons[index];
    if (!b) return 0;
    return b.value !== undefined ? b.value : (b.pressed ? 1 : 0);
  }

  function pressed(name) {
    const idx = mapping.buttons[name];
    return buttonValue(idx) > 0.35;
  }

  function poll() {
    const pads = getPads();
    const pad = selectPad(pads);
    if (!pad) {
      connected = false;
      if (boundIndex === null) activeId = '';
      prevButtons = {};
      return { connected: false, id: '', moveX: 0, moveY: 0, lookX: 0, lookY: 0, buttons: {}, justPressed: {}, settings, mapping };
    }
    if (pad.id !== activeId) {
      activeId = pad.id;
      mapping = loadProfile(activeId);
      prevButtons = {};
    }
    connected = true;

    let move = mapping.axes.moveX;
    let moveY = mapping.axes.moveY;
    let look = mapping.axes.lookX;
    let lookY = mapping.axes.lookY;
    if (settings.swapSticks) {
      [move, look] = [look, move];
      [moveY, lookY] = [lookY, moveY];
    }
    let mx = readAxis(move);
    let my = readAxis(moveY);
    let lx = readAxis(look);
    let ly = readAxis(lookY);
    if (settings.invertY) ly = -ly;

    const buttons = {};
    const justPressed = {};
    const buttonNames = ['jump', 'interact', 'reload', 'aim', 'fire', 'sprint', 'journal', 'pause', 'exitVehicle', 'refuel', 'handbrake', 'weaponNext', 'weaponPrev', 'melee', 'kick', 'crouch', 'inventory', 'map', 'photo', 'gallery', 'torch', 'record', 'zoomIn', 'zoomOut'];
    for (const name of buttonNames) {
      const idx = mapping.buttons[name];
      const val = buttonValue(idx);
      const isDown = val > 0.35;
      buttons[name] = isDown;
      buttons[name + 'Value'] = val;
      justPressed[name] = isDown && !prevButtons[name];
      prevButtons[name] = isDown;
    }

    return {
      connected: true,
      id: pad.id,
      mappingType: pad.mapping || '',
      moveX: mx,
      moveY: my,
      lookX: lx,
      lookY: ly,
      buttons,
      justPressed,
      settings,
      mapping
    };
  }

  function setSettings(patch) {
    settings = { ...settings, ...patch };
    saveSettings();
  }

  function setMapping(next) {
    mapping = clone(next);
    saveProfile();
  }

  function resetMapping() {
    mapping = clone(DEFAULT_MAPPING);
    saveProfile();
  }

  function snapshot() {
    const pad = activePad();
    return {
      connected: !!pad,
      id: pad ? pad.id : '',
      mappingType: pad ? (pad.mapping || '') : '',
      rawAxes: pad ? pad.axes.slice() : [],
      rawButtons: pad ? pad.buttons.map((b, i) => ({ index: i, pressed: !!b.pressed, value: b.value !== undefined ? b.value : (b.pressed ? 1 : 0) })) : [],
      mapping: clone(mapping),
      settings: { ...settings }
    };
  }

  return {
    poll,
    snapshot,
    getActivePad: activePad,
    getPads,
    getMapping: () => clone(mapping),
    setMapping,
    resetMapping,
    getSettings: () => ({ ...settings }),
    setSettings,
    buttonValue,
    isConnected: () => connected
  };
}
