// aruaRuaId.js - Documento Nacional de Arua Rua Rua (registro ciudadano único por caché o sesión).
// Se solicita únicamente la primera vez y se guarda en localStorage (y por usuario si hay sesión).

const BASE_KEY = 'hikland_arua_rua_id_v1';

function storageKeyFor(sessionKey = '') {
  const clean = String(sessionKey || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return clean ? `${BASE_KEY}_${clean}` : BASE_KEY;
}

function makeFolio(name, age) {
  let h = 2166136261;
  const s = `${name}|${age}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const part = ((h >>> 0) % 9000 + 1000).toString();
  const part2 = (((h >>> 12) >>> 0) % 9000 + 1000).toString();
  return `ARR-${part}-${part2}`;
}

export function loadAruaRuaId(sessionKey = '') {
  try {
    const raw = localStorage.getItem(storageKeyFor(sessionKey)) || localStorage.getItem(BASE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !data.name || !Number.isFinite(Number(data.age))) return null;
    return data;
  } catch (e) {
    return null;
  }
}

export function saveAruaRuaId(doc, sessionKey = '') {
  try {
    const json = JSON.stringify(doc);
    localStorage.setItem(BASE_KEY, json);
    if (sessionKey) localStorage.setItem(storageKeyFor(sessionKey), json);
  } catch (e) { /* noop */ }
}

export function ensureAruaRuaId(opts = {}) {
  const sessionKey = opts.sessionKey || '';
  const existing = loadAruaRuaId(sessionKey);
  if (existing) return Promise.resolve(existing);
  if (typeof document === 'undefined') return Promise.resolve(null);

  return new Promise((resolve) => {
    const prev = document.getElementById('hk-arua-id-modal');
    if (prev) prev.remove();

    const wrap = document.createElement('div');
    wrap.id = 'hk-arua-id-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(5,10,18,0.88);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif;';

    const card = document.createElement('form');
    card.style.cssText = 'width:min(440px,100%);background:linear-gradient(155deg,#f6eedb,#e8dcc0);color:#2c2419;border:3px solid #9c7c45;border-radius:18px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.65);display:flex;flex-direction:column;gap:12px;';
    card.innerHTML = `
      <div style="text-align:center;border-bottom:2px solid rgba(156,124,69,.45);padding-bottom:10px;">
        <div style="font:800 10px monospace;letter-spacing:.18em;color:#7c5b28;">REPÚBLICA DE HIKLAND</div>
        <h2 style="margin:4px 0 2px;font-size:1.25rem;color:#2b1f12;letter-spacing:.03em;">DOCUMENTO NACIONAL</h2>
        <div style="font:800 13px Georgia,serif;color:#8c3b2b;">ARUA RUA RUA</div>
      </div>
      <p style="margin:0;font-size:.82rem;line-height:1.4;color:#4a3c2a;text-align:center;">
        Registro único para convertirte en <b>ciudadano oficial</b>. Se guarda en tu caché/sesión y solo te lo pediremos esta vez.
      </p>
      <label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;font-weight:700;">
        Nombre completo del ciudadano
        <input id="arr-name" type="text" required minlength="2" maxlength="36" placeholder="Ej. Valentina Sierra"
          style="padding:10px 12px;border-radius:10px;border:1.5px solid #a88d5c;background:#fffdf7;color:#231b12;font-size:.95rem;outline:none;">
      </label>
      <label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;font-weight:700;">
        Edad
        <input id="arr-age" type="number" required min="6" max="120" placeholder="Ej. 24"
          style="padding:10px 12px;border-radius:10px;border:1.5px solid #a88d5c;background:#fffdf7;color:#231b12;font-size:.95rem;outline:none;">
      </label>
      <div id="arr-err" style="min-height:16px;font-size:.78rem;color:#b91c1c;font-weight:700;"></div>
      <button type="submit" style="padding:12px;border-radius:12px;border:none;background:linear-gradient(135deg,#1d6b4f,#134e3a);color:#fff7e6;font-weight:800;font-size:.95rem;cursor:pointer;letter-spacing:.04em;">
        EMITIR DOCUMENTO OFICIAL
      </button>
    `;

    wrap.appendChild(card);
    document.body.appendChild(wrap);

    const nameInput = card.querySelector('#arr-name');
    const ageInput = card.querySelector('#arr-age');
    const errEl = card.querySelector('#arr-err');
    setTimeout(() => { try { nameInput.focus(); } catch (e) { /* noop */ } }, 60);

    card.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = String(nameInput.value || '').trim();
      const age = Math.floor(Number(ageInput.value));
      if (name.length < 2) { errEl.textContent = 'Escribe un nombre válido (mínimo 2 letras).'; return; }
      if (!Number.isFinite(age) || age < 6 || age > 120) { errEl.textContent = 'Escribe una edad válida (6–120).'; return; }

      const doc = {
        name,
        age,
        folio: makeFolio(name, age),
        issuedAt: new Date().toISOString(),
        country: 'Arua Rua Rua'
      };
      saveAruaRuaId(doc, sessionKey);
      wrap.remove();
      resolve(doc);
    });
  });
}
