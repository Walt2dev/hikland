// controls.js - Menu de controles, calibracion y remapeo de mando.

const ACTIONS = [
  ['jump', 'Saltar'],
  ['interact', 'Interactuar / entrar'],
  ['reload', 'Recargar / camino (mantener)'],
  ['aim', 'Apuntar'],
  ['fire', 'Disparar'],
  ['sprint', 'Correr / Boost'],
  ['journal', 'Bitacora'],
  ['pause', 'Pausa'],
  ['exitVehicle', 'Bajar del auto'],
  ['refuel', 'Recargar combustible'],
  ['handbrake', 'Freno de mano / Bajar vuelo'],
  ['weaponNext', 'Siguiente arma'],
  ['weaponPrev', 'Arma anterior'],
  ['melee', 'Ataque cuerpo a cuerpo'],
  ['kick', 'Patada'],
  ['crouch', 'Agacharse (mantener)'],
  ['inventory', 'Inventario / tienda (MP)'],
  ['map', 'Mapa completo'],
  ['photo', 'Camara / modo foto'],
  ['gallery', 'Galeria'],
  ['torch', 'Antorcha'],
  ['record', 'Grabadora (mantener)'],
  ['zoomIn', 'Zoom acercar (camara)'],
  ['zoomOut', 'Zoom alejar (camara)']
];

let timer = null;
let captureAction = null;
let ignoreButtons = true;
let calibration = null;
let panelCtx = null;

function $(id) { return document.getElementById(id); }

function labelForButton(index, mapping) {
  if (index === undefined || index === null) return '---';
  return 'Boton ' + index;
}

function renderMapping() {
  if (!panelCtx) return;
  const { gamepad } = panelCtx;
  const mapping = gamepad.getMapping();
  const box = $('ctl-mapping');
  if (!box) return;
  box.innerHTML = '';
  for (const [action, label] of ACTIONS) {
    const row = document.createElement('div');
    row.className = 'ctl-map-row';
    const idx = mapping.buttons[action];
    row.innerHTML = `<span class="ctl-map-name">${label}</span><span class="ctl-map-btn">${labelForButton(idx, mapping)}</span>`;
    const b = document.createElement('button');
    b.className = 'btn small ghost';
    b.textContent = captureAction === action ? 'Pulsa un boton...' : 'Asignar';
    b.addEventListener('click', () => {
      captureAction = action;
      ignoreButtons = true;
      renderMapping();
      $('ctl-status').textContent = 'Pulsa el boton para: ' + label;
    });
    row.appendChild(b);
    box.appendChild(row);
  }
}

function readMaxAxis(snapshot) {
  let best = { index: -1, value: 0 };
  const axes = snapshot.rawAxes || [];
  for (let i = 0; i < Math.min(axes.length, 8); i++) {
    const v = axes[i];
    if (Math.abs(v) > Math.abs(best.value)) best = { index: i, value: v };
  }
  return best;
}

function tick() {
  if (!panelCtx) return;
  const { gamepad } = panelCtx;
  gamepad.poll();
  const snap = gamepad.snapshot();
  const status = $('ctl-status');
  const detail = $('ctl-detail');
  if (status) {
    status.textContent = snap.connected
      ? 'Mando conectado: ' + snap.id
      : 'Conecta el mando Bluetooth y pulsa un boton.';
    status.style.color = snap.connected ? '#66e08a' : '#ffd966';
  }
  if (detail) detail.textContent = snap.connected
    ? ('Tipo de mapeo reportado: ' + (snap.mappingType || 'generico'))
    : 'El navegador solo muestra el mando despues de pulsar un boton.';

  const bars = $('ctl-axes');
  if (bars) {
    const axes = snap.rawAxes || [];
    bars.innerHTML = '';
    for (let i = 0; i < Math.min(axes.length, 8); i++) {
      const v = axes[i] || 0;
      const row = document.createElement('div');
      row.className = 'ctl-axis-row';
      row.innerHTML = `<span>A${i}</span><div class="ctl-axis-bar"><div style="width:${Math.round((v + 1) * 50)}%"></div></div><b>${v.toFixed(2)}</b>`;
      bars.appendChild(row);
    }
  }
  const pressedBox = $('ctl-pressed');
  if (pressedBox) {
    const pressed = (snap.rawButtons || []).filter(b => b.pressed).map(b => b.index);
    pressedBox.textContent = 'Botones pulsados: ' + (pressed.length ? pressed.join(', ') : 'ninguno');
  }

  if (captureAction) {
    const anyPressed = (snap.rawButtons || []).some(b => b.pressed || b.value > 0.35);
    if (ignoreButtons) {
      if (!anyPressed) ignoreButtons = false;
    } else {
      const btn = (snap.rawButtons || []).find(b => b.pressed || b.value > 0.35);
      if (btn) {
        const mapping = gamepad.getMapping();
        mapping.buttons[captureAction] = btn.index;
        gamepad.setMapping(mapping);
        $('ctl-status').textContent = 'Boton asignado a ' + captureAction + ': ' + btn.index;
        captureAction = null;
        renderMapping();
      }
    }
  }

  if (calibration) {
    const best = readMaxAxis(snap);
    if (Math.abs(best.value) > 0.65) {
      const mapping = gamepad.getMapping();
      mapping.axes[calibration.axis] = {
        index: best.index,
        sign: calibration.desired / Math.sign(best.value)
      };
      gamepad.setMapping(mapping);
      $('ctl-status').textContent = 'Eje calibrado para ' + calibration.axis + ': A' + best.index;
      calibration = null;
      renderMapping();
    }
  }

  if (snap.connected) {
    const mapping = gamepad.getMapping();
    const current = $('ctl-current');
    if (current) {
      current.textContent = `Sticks: mover A${mapping.axes.moveX.index}/A${mapping.axes.moveY.index} · camara A${mapping.axes.lookX.index}/A${mapping.axes.lookY.index}`;
    }
  }
}

function renderPanel() {
  const { gamepad, getQuality } = panelCtx;
  const settings = gamepad.getSettings();
  const body = $('controls-body');
  body.innerHTML = `
    <div class="ctl-section">
      <h3>Estado del mando</h3>
      <p id="ctl-status" class="ctl-status">Detectando...</p>
      <p id="ctl-detail" class="muted"></p>
      <p id="ctl-current" class="muted"></p>
    </div>
    <div class="ctl-section">
      <h3>Calidad de distancia</h3>
      <label>Distancia de dibujado</label>
      <select id="ctl-quality">
        <option value="baja">Baja (mejor FPS)</option>
        <option value="media">Media</option>
        <option value="alta">Alta (mas edificios y antena)</option>
      </select>
      <p class="muted">Afecta niebla, distancia de camara y chunks cargados.</p>
    </div>
    <div class="ctl-section">
      <h3>Sensibilidad</h3>
      <label>Deadzone <span id="ctl-dz-val"></span></label>
      <input id="ctl-deadzone" type="range" min="0" max="0.5" step="0.01" />
      <label>Sensibilidad de camara <span id="ctl-sens-val"></span></label>
      <input id="ctl-sensitivity" type="range" min="0.5" max="5" step="0.1" />
      <label class="ctl-check"><input id="ctl-invert" type="checkbox" /> Invertir camara Y</label>
      <label class="ctl-check"><input id="ctl-swap" type="checkbox" /> Intercambiar sticks</label>
    </div>
    <div class="ctl-section">
      <h3>Calibrar sticks</h3>
      <p class="muted">Pulsa una opcion y mueve el stick indicado al maximo.</p>
      <div class="ctl-calibrate">
        <button class="btn small ghost" data-cal="moveY:up">Stick izq. arriba</button>
        <button class="btn small ghost" data-cal="moveX:right">Stick izq. derecha</button>
        <button class="btn small ghost" data-cal="lookY:up">Stick der. arriba</button>
        <button class="btn small ghost" data-cal="lookX:right">Stick der. derecha</button>
      </div>
    </div>
    <div class="ctl-section">
      <h3>Botones</h3>
      <div id="ctl-mapping" class="ctl-mapping"></div>
      <button id="ctl-reset" class="btn small danger" style="margin-top:8px;width:100%;">Restablecer mando a estandar</button>
    </div>
    <div class="ctl-section">
      <h3>Prueba en vivo</h3>
      <div id="ctl-axes" class="ctl-axes"></div>
      <p id="ctl-pressed" class="muted"></p>
    </div>
    <div class="ctl-section">
      <h3>Teclado y raton</h3>
      <p class="muted">WASD mover · raton camara · Espacio saltar (Doble Salto con Exoesqueleto) · Shift correr · E interactuar/colocarse Exoesqueleto/escanear/observar · G inspeccionar edificio/vender a ciudadanos (o recargar combustible en auto) · U Catastro Ciudadano (ciudades y villas) · 1 Pulso Sónico · 2 Lectura Espectral · 3 Bio-Purificación · 4 Propulsores Jet · F Escáner Ecológico · J Bitácora de Planes y Propiedades · T chat (/muelle, /playa, /ciudad, /exo, /catastro, /imprevisto) · M mapa · P foto · L linterna · B galería · Esc pausa.</p>
      <p class="muted">Ciudades, Villas y Propiedad Ciudadana: G. De la Unión es ahora una ciudad completa con avenidas, calles y cuadras, y cada región tiene su propia pequeña villa o ciudad. Acércate a cualquier edificio y pulsa G para ver su escritura catastral o venderlo a uno de los ciudadanos interesados (recibes comisión en Draccoins). Pulsa U para abrir el Catastro Ciudadano completo o usa /ciudad en el chat (T) para viajar al centro de G. De la Unión.</p>
      <p class="muted">Exoesqueleto: encuéntralo en G. De la Unión, en el centro exacto de las torres Azul, Amarilla, Verde y Roja (Torres de la Unión), y pulsa E para ponértelo y activar tus superpoderes. También puedes usar /exo en el chat (T) para viajar directo al pedestal.</p>
      <p class="muted">Mascotas: de noche aparecen perros, gatos y aves fuera del Valle de la Muerte; hazles una foto (P) para identificarlas y atraparlas con la linterna (L); llévalas a una casa y habla con un vecino (K) para recibir la recompensa; junto a cualquier vecino, K te da características del perro, gato o ave que busca. En el Valle de la Muerte aparecen fantasmas de nahuales: captúralos con la linterna (L) y llévalos a una casa para despejarla y venderla. En Cyprex, X transforma en nahual; en móvil toca el recuadro NAHUAL para activar o desactivar. Lutería: entra con E en las tiendas de música, investiga instrumentos, cómpralos con Draccoins y equípalos; clic o botón de disparo para tocarlos. Aventura: Miztli, el gato nahual, te acompaña de día y de noche; pulsa U o toca su recuadro para pedir ayuda y marcar el objetivo.<br>Observatorio: acércate y pulsa E para el telescopio; apunta a una constelación y mantén la mira para descubrirla (rueda para zoom, Esc/B para salir).<br>Gancho: manten apuntar y pulsa E; Espacio suelta. Paracaidas: automatico al saltar de la Avioneta. Agua: nadas en la superficie (Shift impulso).<br>Mapa: M; clic derecho en el minimapa marca un destino; botón Auto activa el piloto automático; sigue avanzando con el mapa abierto y en segundo plano. Carretera: Y activa el modo constructor; 1/2/3 elige tierra/colectora/arterial. Cámara: H alterna primera/tercera persona. Reiniciar y guardar/cargar (.hik): menú Pausa. Antorchas: compralas en el inventario y colocalas de noche. Linterna: L; recoge pilas por el mapa. Grabadora: V graba 20 s de la musica; escúchalas en la galería (B).</p>
    </div>`;

  const quality = $('ctl-quality');
  quality.value = getQuality ? getQuality() : 'media';
  quality.addEventListener('change', () => {
    if (panelCtx.onQuality) panelCtx.onQuality(quality.value);
  });

  const dz = $('ctl-deadzone');
  dz.value = settings.deadzone;
  $('ctl-dz-val').textContent = Number(settings.deadzone).toFixed(2);
  dz.addEventListener('input', () => {
    gamepad.setSettings({ deadzone: parseFloat(dz.value) });
    $('ctl-dz-val').textContent = Number(dz.value).toFixed(2);
  });

  const sens = $('ctl-sensitivity');
  sens.value = settings.lookSensitivity;
  $('ctl-sens-val').textContent = Number(settings.lookSensitivity).toFixed(1);
  sens.addEventListener('input', () => {
    gamepad.setSettings({ lookSensitivity: parseFloat(sens.value) });
    $('ctl-sens-val').textContent = Number(sens.value).toFixed(1);
  });

  const invert = $('ctl-invert');
  invert.checked = !!settings.invertY;
  invert.addEventListener('change', () => gamepad.setSettings({ invertY: invert.checked }));
  const swap = $('ctl-swap');
  swap.checked = !!settings.swapSticks;
  swap.addEventListener('change', () => gamepad.setSettings({ swapSticks: swap.checked }));

  body.querySelectorAll('[data-cal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [axis, dir] = btn.dataset.cal.split(':');
      calibration = {
        axis,
        desired: dir === 'up' ? -1 : 1
      };
      $('ctl-status').textContent = 'Mueve el stick ahora para calibrar ' + axis + '...';
    });
  });

  $('ctl-reset').addEventListener('click', () => {
    gamepad.resetMapping();
    renderMapping();
    $('ctl-status').textContent = 'Mapeo restablecido al estandar.';
  });

  renderMapping();
}

export function openControlsPanel(options) {
  panelCtx = options;
  const modal = $('controls-modal');
  modal.classList.remove('hidden');
  options.gamepad.poll();
  renderPanel();
  tick();
  clearInterval(timer);
  timer = setInterval(tick, 100);
}

export function closeControlsPanel() {
  clearInterval(timer);
  timer = null;
  captureAction = null;
  calibration = null;
  panelCtx = null;
  const modal = $('controls-modal');
  if (modal) modal.classList.add('hidden');
}
