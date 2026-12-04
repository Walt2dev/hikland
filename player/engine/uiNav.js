// uiNav.js - Navegación de menús DOM con mando y teclado (foco espacial visible).
// Uso: const nav = createUiNav(); nav.open(rootEl, { onBack, hint }); nav.close(rootEl);

const STYLE_ID = 'hk-ui-nav-style';

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .hk-nav-focus {
      outline: 3px solid #ffb347 !important;
      outline-offset: 3px !important;
      box-shadow: 0 0 0 5px rgba(255,179,71,.22), 0 0 30px rgba(255,179,71,.55) !important;
      border-radius: inherit;
      position: relative;
      z-index: 6;
      animation: hk-nav-pop .16s ease;
    }
    @keyframes hk-nav-pop { from { transform: scale(.96); } to { transform: scale(1.03); } }
    .hk-nav-focus::after {
      content: '';
      position: absolute; left: -14px; top: 50%; transform: translateY(-50%);
      border: 8px solid transparent; border-left-color: #ffb347;
      filter: drop-shadow(0 0 6px rgba(255,179,71,.9));
      pointer-events: none;
    }
    .hk-nav-hint {
      position: fixed; right: 16px; bottom: 16px; z-index: 99999;
      display: flex; gap: 12px; align-items: center;
      padding: 8px 15px; border-radius: 24px;
      background: rgba(6,10,18,.9); border: 1px solid rgba(255,179,71,.55);
      color: #eaf2ff; font: 600 .62rem 'Segoe UI', system-ui, monospace; letter-spacing: .08em;
      box-shadow: 0 10px 30px rgba(0,0,0,.55), 0 0 22px rgba(255,179,71,.15);
      pointer-events: none;
    }
    .hk-nav-hint b { color: #ffb347; }
  `;
  document.head.appendChild(style);
}

function isVisible(el) {
  if (!el || !el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 1 && rect.height <= 1) return false;
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05;
}

const FOCUS_SELECTOR = 'button, a[href], select, input[type="checkbox"], input[type="radio"], [role="button"], [data-nav], [tabindex]:not([tabindex="-1"])';

export function createUiNav() {
  const nav = {
    stack: [],
    focusEl: null,
    repDir: '',
    repAt: 0,
    lastButtons: {},
    rafId: 0,
    bodyObserver: null,
    rootObserver: null,
    hintEl: null,
    keyBound: false,

    isActive() { return this.stack.length > 0; },
    isOpenFor(root) { return !!root && this.stack.some(e => e.root === root); },

    open(root, opts = {}) {
      if (!root) return;
      injectStyle();
      const existing = this.stack.findIndex(e => e.root === root);
      if (existing >= 0) this.stack.splice(existing, 1);
      this.stack.push({ root, opts, prevFocus: this.focusEl });
      this.bindKeys();
      this.applyTop();
    },

    close(root) {
      if (root) {
        const idx = this.stack.findIndex(e => e.root === root);
        if (idx >= 0) this.stack.splice(idx, 1);
      } else {
        this.stack.pop();
      }
      this.applyTop();
    },

    closeAll() {
      this.stack.length = 0;
      this.applyTop();
    },

    applyTop() {
      const entry = this.stack[this.stack.length - 1];
      if (!entry) {
        this.entry = null;
        this.root = null;
        this.clearFocus();
        this.hideHint();
        this.disconnectObservers();
        this.stopLoop();
        return;
      }
      this.entry = entry;
      this.root = entry.root;
      this.bindObservers();
      this.showHint(entry.opts);
      const first = this.initialFocus(entry);
      if (first) this.setFocus(first, false);
      else this.clearFocus();
      this.resetButtons();
      this.startLoop();
    },

    initialFocus(entry) {
      const root = entry.root;
      const list = this.focusables(root);
      if (!list.length) return null;
      const preferred = root.querySelector('[data-nav-default]');
      if (preferred && list.includes(preferred)) return preferred;
      const primary = list.find(el => el.classList.contains('primary'));
      if (primary) return primary;
      if (entry.prevFocus && list.includes(entry.prevFocus)) return entry.prevFocus;
      return list[0];
    },

    focusables(root) {
      const scope = root || this.root;
      if (!scope) return [];
      return Array.from(scope.querySelectorAll(FOCUS_SELECTOR)).filter(el => {
        if (el.disabled) return false;
        if (!isVisible(el)) return false;
        if (el.tagName === 'INPUT') {
          const t = (el.getAttribute('type') || 'text').toLowerCase();
          if (!['checkbox', 'radio'].includes(t)) return false;
        }
        return true;
      });
    },

    setFocus(el, scroll = true) {
      if (!el) return;
      if (this.focusEl === el) return;
      if (this.focusEl) this.focusEl.classList.remove('hk-nav-focus');
      this.focusEl = el;
      el.classList.add('hk-nav-focus');
      if (scroll) {
        try { el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }
        catch (e) { try { el.scrollIntoView(false); } catch (e2) { /* noop */ } }
      }
    },

    clearFocus() {
      if (this.focusEl) this.focusEl.classList.remove('hk-nav-focus');
      this.focusEl = null;
    },

    move(dx, dy) {
      const list = this.focusables();
      if (!list.length) return;
      if (!this.focusEl || !list.includes(this.focusEl)) { this.setFocus(list[0]); return; }
      const cur = this.focusEl.getBoundingClientRect();
      const cx = cur.left + cur.width / 2;
      const cy = cur.top + cur.height / 2;
      let best = null;
      let bestScore = Infinity;
      for (const el of list) {
        if (el === this.focusEl) continue;
        const r = el.getBoundingClientRect();
        const vx = (r.left + r.width / 2) - cx;
        const vy = (r.top + r.height / 2) - cy;
        if (dy && vy * dy <= 4) continue;
        if (dx && vx * dx <= 4) continue;
        if (dy && Math.abs(vy) < 6) continue;
        if (dx && Math.abs(vx) < 6) continue;
        const primary = dy ? Math.abs(vy) : Math.abs(vx);
        const secondary = dy ? Math.abs(vx) : Math.abs(vy);
        const score = primary + secondary * 2.4;
        if (score < bestScore) { bestScore = score; best = el; }
      }
      if (best) this.setFocus(best);
    },

    confirm() {
      if (this.focusEl) {
        try { this.focusEl.click(); } catch (e) { /* noop */ }
      }
    },

    back() {
      const entry = this.stack[this.stack.length - 1];
      if (!entry) return;
      if (typeof entry.opts.onBack === 'function') entry.opts.onBack();
      else this.close(entry.root);
    },

    start() {
      const entry = this.stack[this.stack.length - 1];
      if (!entry) return;
      if (typeof entry.opts.onStart === 'function') entry.opts.onStart();
      else if (typeof entry.opts.onBack === 'function') entry.opts.onBack();
      else this.close(entry.root);
    },

    showHint(opts) {
      if (!this.hintEl) {
        this.hintEl = document.createElement('div');
        this.hintEl.className = 'hk-nav-hint';
        document.body.appendChild(this.hintEl);
      }
      const text = opts.hint || '<b>A</b> ELEGIR · <b>B</b> VOLVER';
      if (this.hintEl.innerHTML !== text) this.hintEl.innerHTML = text;
      this.hintEl.style.display = 'flex';
    },
    hideHint() {
      if (this.hintEl) this.hintEl.style.display = 'none';
    },

    bindKeys() {
      if (this.keyBound) return;
      this.keyBound = true;
      window.addEventListener('keydown', e => this.onKey(e), true);
      document.addEventListener('pointerdown', e => {
        if (!this.isActive()) return;
        const f = e.target && e.target.closest ? e.target.closest(FOCUS_SELECTOR) : null;
        if (f && this.focusables().includes(f)) this.setFocus(f, false);
      }, true);
    },

    onKey(e) {
      if (!this.isActive()) return;
      const t = e.target;
      const typing = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['checkbox', 'radio'].includes((t.getAttribute('type') || 'text').toLowerCase())));
      if (typing) {
        if (e.key === 'Escape') {
          t.blur();
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }
      let handled = true;
      switch (e.key) {
        case 'ArrowUp': this.move(0, -1); break;
        case 'ArrowDown': this.move(0, 1); break;
        case 'ArrowLeft': this.move(-1, 0); break;
        case 'ArrowRight': this.move(1, 0); break;
        case 'Enter':
        case ' ':
          this.confirm();
          break;
        case 'Escape':
          this.back();
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },

    bindObservers() {
      if (!this.bodyObserver) {
        this.bodyObserver = new MutationObserver(() => {
          const entry = this.stack[this.stack.length - 1];
          if (!entry) return;
          const now = performance.now();
          if (now - (this._obsAt || 0) < 110) return;
          this._obsAt = now;
          if (!isVisible(entry.root)) this.close(entry.root);
          else if (this.focusEl && !this.focusables().includes(this.focusEl)) {
            const first = this.initialFocus(entry);
            if (first) this.setFocus(first, false);
            else this.clearFocus();
          }
        });
        this.bodyObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'], childList: true });
      }
    },

    disconnectObservers() {
      if (this.bodyObserver) {
        this.bodyObserver.disconnect();
        this.bodyObserver = null;
      }
    },

    resetButtons() {
      this.lastButtons = {};
      const pads = this.readPads();
      if (pads[0]) {
        pads[0].buttons.forEach((b, i) => { this.lastButtons[i] = !!(b && (b.pressed || b.value > 0.5)); });
      }
    },

    readPads() {
      try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean); }
      catch (e) { return []; }
    },

    startLoop() {
      if (this.rafId) return;
      const loop = () => {
        if (!this.isActive()) { this.rafId = 0; return; }
        this.rafId = requestAnimationFrame(loop);
        this.pollPad();
      };
      this.rafId = requestAnimationFrame(loop);
    },
    stopLoop() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    },

    pollPad() {
      const pads = this.readPads();
      const pad = pads[0];
      if (!pad) return;
      const now = performance.now();
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      let dx = 0;
      let dy = 0;
      if (Math.abs(ax) > 0.55 || Math.abs(ay) > 0.55) {
        if (Math.abs(ax) > Math.abs(ay)) dx = Math.sign(ax);
        else dy = Math.sign(ay);
      } else {
        const pressed = i => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5));
        if (pressed(12)) dy = -1;
        else if (pressed(13)) dy = 1;
        else if (pressed(14)) dx = -1;
        else if (pressed(15)) dx = 1;
      }
      if (dx || dy) {
        const dirKey = dx + ',' + dy;
        if (this.repDir !== dirKey) {
          this.repDir = dirKey;
          this.repAt = now + 280;
          this.move(dx, dy);
        } else if (now > this.repAt) {
          this.move(dx, dy);
          this.repAt = now + 150;
        }
      } else {
        this.repDir = '';
      }
      const edges = {};
      [0, 1, 4, 5, 9].forEach(i => {
        const b = pad.buttons[i];
        const down = !!(b && (b.pressed || b.value > 0.5));
        edges[i] = down && !this.lastButtons[i];
        this.lastButtons[i] = down;
      });
      if (edges[0]) this.confirm();
      if (edges[1]) this.back();
      if (edges[9]) this.start();
    }
  };

  return nav;
}
