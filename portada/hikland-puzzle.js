// hikland-puzzle.js — Rompecabezas numérico deslizante compacto (3x3, 4x4, 5x5) con paleta de Hikland.
// UI minimalista: solo botones de tamaño, tablero, Ordenar y Mezclar.
(function () {
  const WORDS = [
    '', 'uno', 'dos', 'tres', 'cuatro', 'cinco',
    'seis', 'siete', 'ocho', 'nueve', 'diez',
    'once', 'doce', 'trece', 'catorce', 'quince',
    'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
    'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro'
  ];

  function initPuzzle() {
    const root = document.getElementById('hk-puzzle-root');
    if (!root) return;

    let size = 5;
    let tiles = [];
    let solved = false;

    root.innerHTML = `
      <div class="hkp-toolbar" style="justify-content:center;">
        <div class="hkp-sizes" role="group" aria-label="Tamaño">
          <button type="button" class="hkp-size-btn" data-n="3">3×3</button>
          <button type="button" class="hkp-size-btn" data-n="4">4×4</button>
          <button type="button" class="hkp-size-btn active" data-n="5">5×5</button>
        </div>
      </div>
      <div class="hkp-board-wrap">
        <div class="hkp-board hkp-n5" id="hkp-board" aria-label="Tablero deslizante"></div>
      </div>
      <div class="hkp-foot" style="justify-content:center;">
        <div class="hkp-actions">
          <button type="button" class="hkp-btn ghost" id="hkp-order">Ordenar</button>
          <button type="button" class="hkp-btn" id="hkp-shuffle">Mezclar</button>
        </div>
      </div>
    `;

    const boardEl = root.querySelector('#hkp-board');
    const sizeBtns = [...root.querySelectorAll('.hkp-size-btn')];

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
      makeSolved();
      solved = false;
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
    }

    function moveTile(idx) {
      const blank = tiles.indexOf(0);
      const r1 = Math.floor(idx / size), c1 = idx % size;
      const r0 = Math.floor(blank / size), c0 = blank % size;
      if (r1 !== r0 && c1 !== c0) return false;
      if (idx === blank) return false;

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
      solved = isSolved();
      render();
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
          const colorIdx = (val - 1 + Math.floor((val - 1) / size)) % 4;
          btn.className = `hkp-tile c${colorIdx}${solved && val === idx + 1 ? ' correct' : ''}`;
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
      makeSolved();
      solved = true;
      render();
    });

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

    shuffleBoard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPuzzle);
  } else {
    initPuzzle();
  }
})();
