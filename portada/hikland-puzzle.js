// hikland-puzzle.js — Rompecabezas numérico deslizante compacto (3x3, 4x4, 5x5) con paleta de Hikland.
(function () {
  const WORDS = [
    '', 'uno', 'dos', 'tres', 'cuatro', 'cinco',
    'seis', 'siete', 'ocho', 'nueve', 'diez',
    'once', 'doce', 'trece', 'catorce', 'quince',
    'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
    'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro'
  ];

  const BEST_KEY = 'hikland_slide_puzzle_best_v1';

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }

  function saveBest(obj) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(obj)); }
    catch (e) { /* noop */ }
  }

  function initPuzzle() {
    const root = document.getElementById('hk-puzzle-root');
    if (!root) return;

    let size = 5; // 5x5 (1-24) por defecto como en la imagen
    let tiles = [];
    let moves = 0;
    let seconds = 0;
    let timer = null;
    let started = false;
    let solved = false;
    let bestMap = loadBest();

    root.innerHTML = `
      <div class="hkp-head">
        <span class="hkp-kicker">DESAFÍO HIKLAND · MENTE ÁGIL</span>
        <span class="hkp-tag">1 – <span id="hkp-max">24</span></span>
      </div>
      <p class="hkp-sub">Rompecabezas numérico deslizante compacto: ordena las fichas del 1 al final en el menor número de movimientos.</p>
      <div class="hkp-toolbar">
        <div class="hkp-sizes" role="group" aria-label="Tamaño del tablero">
          <button type="button" class="hkp-size-btn" data-n="3">3×3</button>
          <button type="button" class="hkp-size-btn" data-n="4">4×4</button>
          <button type="button" class="hkp-size-btn active" data-n="5">5×5</button>
        </div>
        <div class="hkp-stats">
          <span>MOV <b id="hkp-moves">0</b></span>
          <span>⏱ <b id="hkp-time">0:00</b></span>
          <span title="Mejor marca">★ <b id="hkp-best">—</b></span>
        </div>
      </div>
      <div class="hkp-board-wrap">
        <div class="hkp-board hkp-n5" id="hkp-board" aria-label="Tablero deslizante"></div>
      </div>
      <div class="hkp-foot">
        <span class="hkp-status" id="hkp-status">Toca una ficha o usa flechas</span>
        <div class="hkp-actions">
          <button type="button" class="hkp-btn ghost" id="hkp-order" title="Ver en orden">Ordenar</button>
          <button type="button" class="hkp-btn" id="hkp-shuffle">Mezclar</button>
        </div>
      </div>
    `;

    const boardEl = root.querySelector('#hkp-board');
    const movesEl = root.querySelector('#hkp-moves');
    const timeEl = root.querySelector('#hkp-time');
    const bestEl = root.querySelector('#hkp-best');
    const maxEl = root.querySelector('#hkp-max');
    const statusEl = root.querySelector('#hkp-status');
    const sizeBtns = [...root.querySelectorAll('.hkp-size-btn')];

    function fmtTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    }

    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function startTimer() {
      if (timer) return;
      timer = setInterval(() => {
        seconds += 1;
        timeEl.textContent = fmtTime(seconds);
      }, 1000);
    }

    function makeSolved() {
      const total = size * size;
      tiles = Array.from({ length: total }, (_, i) => (i + 1 < total ? i + 1 : 0));
    }

    function isSolved() {
      const total = size * size;
      for (let i = 0; i < total - 1; i++) {
        if (tiles[i] !== i + 1) return false;
      }
      return tiles[total - 1] === 0;
    }

    function shuffleBoard() {
      stopTimer();
      makeSolved();
      moves = 0;
      seconds = 0;
      started = false;
      solved = false;

      // Movimientos aleatorios válidos desde el estado resuelto -> 100% resoluble siempre
      const steps = size === 3 ? 60 : size === 4 ? 120 : 180;
      let blank = tiles.length - 1;
      let prev = -1;
      for (let s = 0; s < steps; s++) {
        const r = Math.floor(blank / size);
        const c = blank % size;
        const nbs = [];
        if (r > 0) nbs.push(blank - size);
        if (r < size - 1) nbs.push(blank + size);
        if (c > 0) nbs.push(blank - 1);
        if (c < size - 1) nbs.push(blank + 1);
        const candidates = nbs.filter((idx) => idx !== prev);
        const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? nbs[0];
        tiles[blank] = tiles[pick];
        tiles[pick] = 0;
        prev = blank;
        blank = pick;
      }
      render();
      updateStats();
      statusEl.classList.remove('win');
      statusEl.textContent = 'Toca una ficha o usa flechas';
    }

    function updateStats() {
      maxEl.textContent = String(size * size - 1);
      movesEl.textContent = String(moves);
      timeEl.textContent = fmtTime(seconds);
      const b = bestMap[String(size)];
      bestEl.textContent = b ? `${b} mov` : '—';
    }

    function moveTile(idx) {
      const blank = tiles.indexOf(0);
      const r1 = Math.floor(idx / size), c1 = idx % size;
      const r0 = Math.floor(blank / size), c0 = blank % size;
      if (r1 !== r0 && c1 !== c0) return false;
      if (idx === blank) return false;

      if (!started) {
        started = true;
        startTimer();
      }

      // Desliza una o varias fichas en la misma fila/columna hacia el espacio vacío
      if (r1 === r0) {
        const dir = c1 < c0 ? -1 : 1;
        for (let c = c0; c !== c1; c += dir) {
          tiles[r0 * size + c] = tiles[r0 * size + c + dir];
        }
      } else {
        const dir = r1 < r0 ? -1 : 1;
        for (let r = r0; r !== r1; r += dir) {
          tiles[r * size + c0] = tiles[(r + dir) * size + c0];
        }
      }
      tiles[idx] = 0;
      moves += 1;

      if (isSolved()) {
        solved = true;
        stopTimer();
        const key = String(size);
        if (!bestMap[key] || moves < bestMap[key]) {
          bestMap[key] = moves;
          saveBest(bestMap);
        }
        statusEl.classList.add('win');
        statusEl.textContent = `¡Completado en ${moves} mov y ${fmtTime(seconds)}!`;
      } else {
        statusEl.classList.remove('win');
        statusEl.textContent = 'En juego · sigue ordenando';
      }

      render();
      updateStats();
      return true;
    }

    function render() {
      boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      boardEl.className = `hkp-board hkp-n${size}`;
      const frag = document.createDocumentFragment();
      tiles.forEach((val, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        if (val === 0) {
          btn.className = 'hkp-tile empty';
          btn.setAttribute('aria-hidden', 'true');
          btn.tabIndex = -1;
        } else {
          // Patrón cromático diagonal inspirado en la imagen con la paleta de Hikland
          const colorIdx = (val - 1 + Math.floor((val - 1) / size)) % 4;
          const isOk = val === idx + 1;
          btn.className = `hkp-tile c${colorIdx}${isOk && solved ? ' correct' : ''}`;
          btn.innerHTML = `<span class="hkp-num">${val}</span>${WORDS[val] ? `<span class="hkp-word">${WORDS[val]}</span>` : ''}`;
          btn.setAttribute('aria-label', `Ficha ${val}`);
          btn.addEventListener('click', () => moveTile(idx));
        }
        frag.appendChild(btn);
      });
      boardEl.innerHTML = '';
      boardEl.appendChild(frag);
    }

    sizeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = Number(btn.dataset.n);
        if (n === size) return;
        size = n;
        sizeBtns.forEach((b) => b.classList.toggle('active', b === btn));
        shuffleBoard();
      });
    });

    root.querySelector('#hkp-shuffle').addEventListener('click', shuffleBoard);
    root.querySelector('#hkp-order').addEventListener('click', () => {
      stopTimer();
      makeSolved();
      moves = 0;
      seconds = 0;
      started = false;
      solved = true;
      render();
      updateStats();
      statusEl.classList.remove('win');
      statusEl.textContent = 'Vista ordenada · pulsa Mezclar';
    });

    // Teclas de flecha cuando el cursor está sobre la tarjeta o el tablero tiene foco
    root.addEventListener('keydown', (e) => {
      const blank = tiles.indexOf(0);
      const r = Math.floor(blank / size), c = blank % size;
      let target = -1;
      if (e.key === 'ArrowUp' && r < size - 1) target = blank + size;
      else if (e.key === 'ArrowDown' && r > 0) target = blank - size;
      else if (e.key === 'ArrowLeft' && c < size - 1) target = blank + 1;
      else if (e.key === 'ArrowRight' && c > 0) target = blank - 1;
      if (target >= 0) {
        e.preventDefault();
        moveTile(target);
      }
    });

    // Arranca mezclado listo para jugar
    shuffleBoard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPuzzle);
  } else {
    initPuzzle();
  }
})();
