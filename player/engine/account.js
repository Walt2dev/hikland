const TOKEN_KEY = 'hikland_account_token_v1';
const USER_KEY = 'hikland_account_user_v1';
const LINKED_KEY = 'hikland_account_linked_v1';
const QUEUE_KEY = 'hikland_draccoin_queue_v1';
const PROFILE_KEY = 'hikland_draccoin_profile_v1';
const MAX_QUEUE = 200;
const MAX_EVENT = 100000;
const FLUSH_INTERVAL = 30000;
const FLUSH_DELAY = 1500;

let flushing = null;
let flushTimer = null;
let runtimeStarted = false;
let uiStarted = false;

function storageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function storageSet(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

function parseJson(value) {
  if (typeof value !== 'string' || value.length === 0) return null;
  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
}

export function apiBase() {
  const override = globalThis.HIKLAND_API_BASE;
  if (typeof override === 'string' && override.length > 0) {
    return override.replace(/\/$/, '');
  }
  const host = location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
    return 'http://localhost:3000';
  }
  return 'https://rocksoup.xyz';
}

export function getToken() {
  return storageGet(TOKEN_KEY) || '';
}

export function getAccountUser() {
  return parseJson(storageGet(USER_KEY));
}

export function isLoggedIn() {
  return getToken().length > 0;
}

function setAccount(token, user) {
  if (token) storageSet(TOKEN_KEY, token);
  if (user) storageSet(USER_KEY, JSON.stringify(user));
  notifyAccount();
}

function clearAccount() {
  storageSet(TOKEN_KEY, null);
  storageSet(USER_KEY, null);
  notifyAccount();
}

function notifyAccount() {
  try {
    window.dispatchEvent(new CustomEvent('hikland:account', { detail: { user: getAccountUser() } }));
  } catch (error) {
    /* noop */
  }
}

export function localBalance() {
  const profile = parseJson(storageGet(PROFILE_KEY));
  return Math.max(0, Math.round(Number(profile?.draccoins) || 0));
}

export function setLocalBalance(balance, { notify = true } = {}) {
  const value = Math.max(0, Math.round(Number(balance) || 0));
  const profile = parseJson(storageGet(PROFILE_KEY));
  const next = profile && typeof profile === 'object' ? profile : {};
  if (Math.round(Number(next.draccoins) || 0) === value) return value;
  next.draccoins = value;
  storageSet(PROFILE_KEY, JSON.stringify(next));
  if (notify) {
    try {
      window.dispatchEvent(new CustomEvent('hikland:wallet', { detail: { balance: value } }));
    } catch (error) {
      /* noop */
    }
  }
  return value;
}

export async function request(path, { method = 'GET', body = null, auth = true, keepalive = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${apiBase()}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    credentials: 'omit',
    keepalive,
  });
  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }
  if (!response.ok) {
    const failure = new Error(data?.error || `Error ${response.status}`);
    failure.status = response.status;
    failure.code = data?.code ?? null;
    failure.data = data;
    throw failure;
  }
  return data;
}

function readQueue() {
  const value = parseJson(storageGet(QUEUE_KEY));
  return Array.isArray(value) ? value.filter((entry) => entry && typeof entry.id === 'string') : [];
}

function writeQueue(queue) {
  storageSet(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
}

function newEventId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return `evt-${Date.now()}-${readQueue().length}`;
}

function cleanReason(reason) {
  const text = typeof reason === 'string' ? reason.trim().toLowerCase() : '';
  return /^[a-z0-9_.:-]{1,48}$/.test(text) ? text : 'juego';
}

function scheduleFlush(delay = FLUSH_DELAY) {
  if (flushTimer !== null) return;
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushDraccoinQueue();
  }, delay);
}

export function enqueueDraccoinEvent(delta, reason = 'juego') {
  const amount = Math.trunc(Number(delta) || 0);
  if (!amount || !isLoggedIn()) return false;
  const queue = readQueue();
  queue.push({
    id: newEventId(),
    delta: Math.max(-MAX_EVENT, Math.min(MAX_EVENT, amount)),
    reason: cleanReason(reason),
    at: Date.now(),
  });
  writeQueue(queue);
  scheduleFlush();
  return true;
}

async function refreshWallet({ adopt = true, notify = true } = {}) {
  if (!isLoggedIn()) return null;
  const data = await request('/api/economy/wallet');
  const wallet = data?.wallet ?? null;
  if (adopt && wallet) {
    setLocalBalance(wallet.dracCoins, { notify });
  }
  return wallet;
}

export function flushDraccoinQueue() {
  if (flushing) return flushing;
  flushing = (async () => {
    if (!isLoggedIn()) return null;
    const queue = readQueue();
    if (queue.length === 0) {
      try {
        return await refreshWallet();
      } catch (error) {
        if (error.status === 401) clearAccount();
        return null;
      }
    }
    const batch = queue.slice(0, 100);
    try {
      const result = await request('/api/economy/hikland/sync', {
        method: 'POST',
        body: { events: batch },
      });
      const sent = new Set(batch.map((entry) => entry.id));
      const remaining = readQueue().filter((entry) => !sent.has(entry.id));
      writeQueue(remaining);
      if (remaining.length === 0 && result?.wallet) {
        setLocalBalance(result.wallet.dracCoins);
      }
      return result;
    } catch (error) {
      if (error.status === 401) clearAccount();
      return null;
    }
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export async function login({ email, password }) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  setAccount(data?.token ?? '', data?.user ?? null);
  await linkAccount();
  return data?.user ?? null;
}

export async function register({ email, password, name }) {
  const data = await request('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { email, password, name },
  });
  setAccount(data?.token ?? '', data?.user ?? null);
  await linkAccount();
  return data?.user ?? null;
}

export async function logout() {
  try {
    if (isLoggedIn()) await request('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    /* noop */
  }
  clearAccount();
  writeQueue([]);
}

export async function refreshAccount() {
  if (!isLoggedIn()) return null;
  try {
    const data = await request('/api/auth/me');
    if (!data?.user) {
      clearAccount();
      return null;
    }
    setAccount(getToken(), data.user);
    const wallet = await refreshWallet();
    return { user: data.user, wallet };
  } catch (error) {
    if (error.status === 401) clearAccount();
    throw error;
  }
}

export function startAccountRuntime() {
  if (runtimeStarted) return;
  runtimeStarted = true;
  window.addEventListener('online', () => {
    void flushDraccoinQueue();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      void flushDraccoinQueue();
    } else {
      void flushDraccoinQueue();
    }
  });
  window.setInterval(() => {
    if (!document.hidden) void flushDraccoinQueue();
  }, FLUSH_INTERVAL);
}

export async function linkAccount() {
  if (!isLoggedIn()) return null;
  startAccountRuntime();
  const alreadyLinked = storageGet(LINKED_KEY) === '1';
  if (!alreadyLinked) {
    try {
      await request('/api/economy/hikland/import', {
        method: 'POST',
        body: { balance: localBalance() },
      });
      storageSet(LINKED_KEY, '1');
    } catch (error) {
      if (error.status === 401) {
        clearAccount();
        throw error;
      }
      throw error;
    }
  }
  await flushDraccoinQueue();
  return refreshAccount();
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

function injectStyles() {
  if (document.getElementById('hk-account-style')) return;
  const style = document.createElement('style');
  style.id = 'hk-account-style';
  style.textContent = `
    .hk-account{position:fixed;right:18px;bottom:18px;z-index:2147483000;font-family:'Segoe UI',system-ui,sans-serif}
    .hk-account-btn{display:flex;align-items:center;gap:8px;border:1px solid rgba(255,255,255,.18);background:rgba(10,16,28,.88);color:#f8fafc;border-radius:999px;padding:10px 16px;font-size:.82rem;font-weight:700;cursor:pointer;backdrop-filter:blur(10px);box-shadow:0 10px 30px rgba(0,0,0,.35)}
    .hk-account-btn:hover{border-color:#ffb84d;color:#ffd166}
    .hk-account-btn .dot{width:8px;height:8px;border-radius:50%;background:#ffb84d;box-shadow:0 0 10px #ffb84d}
    .hk-account-btn.offline .dot{background:#64748b;box-shadow:none}
    .hk-account-modal{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:rgba(2,6,14,.72);padding:18px}
    .hk-account-modal[hidden]{display:none}
    .hk-account-card{width:min(420px,100%);background:linear-gradient(160deg,#111a2b,#0a101c);border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:24px;color:#e2e8f0;position:relative;box-shadow:0 24px 80px rgba(0,0,0,.5)}
    .hk-account-card h2{margin:0 0 6px;font-size:1.2rem;color:#fff}
    .hk-account-card p{margin:0 0 14px;color:#94a3b8;font-size:.85rem;line-height:1.5}
    .hk-account-card .hk-close{position:absolute;top:12px;right:12px;background:none;border:0;color:#94a3b8;font-size:1.4rem;cursor:pointer}
    .hk-account-card label{display:block;font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;color:#94a3b8;margin:10px 0 4px}
    .hk-account-card input{width:100%;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(2,6,14,.6);color:#fff;font-size:.9rem;outline:none}
    .hk-account-card input:focus{border-color:#ffb84d}
    .hk-account-actions{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}
    .hk-account-actions button{flex:1;min-width:120px;padding:11px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font-weight:700;cursor:pointer}
    .hk-account-actions button.primary{background:#ffb84d;border-color:#ffb84d;color:#151006}
    .hk-account-actions button:hover{filter:brightness(1.08)}
    .hk-account-status{min-height:18px;margin-top:12px;font-size:.8rem;color:#94a3b8}
    .hk-account-status.error{color:#fca5a5}
    .hk-account-summary{display:flex;flex-direction:column;gap:8px;margin:12px 0}
    .hk-account-summary .row{display:flex;justify-content:space-between;gap:12px;font-size:.86rem;border-bottom:1px solid rgba(255,255,255,.08);padding-bottom:6px}
    .hk-account-summary .row b{color:#ffd166}
    .hk-account-hint{font-size:.72rem;color:#64748b;margin-top:14px}
  `;
  document.head.append(style);
}

function buildUi() {
  if (document.getElementById('hk-account')) return null;
  const root = document.createElement('div');
  root.id = 'hk-account';
  root.className = 'hk-account';
  root.innerHTML = `
    <button class="hk-account-btn offline" id="hk-account-btn" type="button" aria-haspopup="dialog">
      <span class="dot"></span><span id="hk-account-label">Cuenta</span>
    </button>
    <div class="hk-account-modal" id="hk-account-modal" hidden>
      <div class="hk-account-card" role="dialog" aria-modal="true" aria-labelledby="hk-account-title">
        <button class="hk-close" id="hk-account-close" type="button" aria-label="Cerrar">×</button>
        <h2 id="hk-account-title">Cuenta Hikland</h2>
        <div id="hk-account-view"></div>
      </div>
    </div>
  `;
  document.body.append(root);
  return root;
}

function renderAccountUi() {
  const view = document.getElementById('hk-account-view');
  const label = document.getElementById('hk-account-label');
  const button = document.getElementById('hk-account-btn');
  if (!view || !label || !button) return;
  const user = getAccountUser();
  const balance = localBalance();
  button.classList.toggle('offline', !user);
  label.textContent = user ? `${user.displayName || user.email || 'Cuenta'} · ${balance} ⛁` : 'Iniciar sesión';
  if (user) {
    view.innerHTML = `
      <div class="hk-account-summary">
        <div class="row"><span>Jugador</span><b>${escapeHtml(user.displayName || 'Jugador')}</b></div>
        <div class="row"><span>Correo</span><b>${escapeHtml(user.email || '-')}</b></div>
        <div class="row"><span>DracCoins</span><b>${balance.toLocaleString('es-MX')}</b></div>
      </div>
      <p>Tu saldo se guarda en tu cuenta de Rocksoup y se sincroniza entre dispositivos.</p>
      <div class="hk-account-actions">
        <button class="primary" type="button" data-action="sync">Sincronizar</button>
        <button type="button" data-action="logout">Cerrar sesión</button>
      </div>
      <p class="hk-account-status" id="hk-account-status"></p>
      <p class="hk-account-hint">Al cerrar sesión se conserva el último saldo en este navegador.</p>
    `;
  } else {
    view.innerHTML = `
      <p>Entra con tu cuenta de Rocksoup para guardar tus DracCoins y tu tiempo de juego.</p>
      <form id="hk-account-form">
        <label for="hk-account-email">Correo</label>
        <input id="hk-account-email" name="email" type="email" autocomplete="email" required />
        <label for="hk-account-password">Contraseña</label>
        <input id="hk-account-password" name="password" type="password" autocomplete="current-password" minlength="8" required />
        <label for="hk-account-name">Nombre (solo al crear cuenta)</label>
        <input id="hk-account-name" name="name" type="text" autocomplete="nickname" maxlength="24" />
        <div class="hk-account-actions">
          <button class="primary" type="submit" data-action="login">Entrar</button>
          <button type="button" data-action="register">Crear cuenta</button>
        </div>
      </form>
      <p class="hk-account-status" id="hk-account-status"></p>
      <p class="hk-account-hint">Se usa la misma cuenta y moneda DracCoins que en rocksoup.xyz.</p>
    `;
  }
}

function setUiStatus(message, isError = false) {
  const status = document.getElementById('hk-account-status');
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('error', isError);
}

async function handleAccountAction(action) {
  const form = document.getElementById('hk-account-form');
  const email = form?.querySelector('[name="email"]')?.value?.trim() ?? '';
  const password = form?.querySelector('[name="password"]')?.value ?? '';
  const name = form?.querySelector('[name="name"]')?.value?.trim() ?? '';
  setUiStatus('Conectando…');
  try {
    if (action === 'register') {
      await register({ email, password, name });
      setUiStatus('Cuenta creada. DracCoins sincronizados.');
    } else if (action === 'login') {
      await login({ email, password });
      setUiStatus('Sesión iniciada.');
    } else if (action === 'logout') {
      await logout();
      setUiStatus('Sesión cerrada.');
    } else if (action === 'sync') {
      await flushDraccoinQueue();
      await refreshAccount();
      setUiStatus('Saldo sincronizado.');
    }
  } catch (error) {
    setUiStatus(error.message || 'No se pudo completar la operación.', true);
    return;
  }
  renderAccountUi();
}

export function initAccountUI() {
  if (uiStarted) return;
  if (!document.body) {
    document.addEventListener('DOMContentLoaded', () => initAccountUI(), { once: true });
    return;
  }
  uiStarted = true;
  startAccountRuntime();
  injectStyles();
  const root = buildUi();
  if (!root) {
    renderAccountUi();
    return;
  }

  const modal = document.getElementById('hk-account-modal');
  const open = () => {
    modal.hidden = false;
    renderAccountUi();
  };
  const close = () => {
    modal.hidden = true;
  };

  document.getElementById('hk-account-btn').addEventListener('click', open);
  document.getElementById('hk-account-close').addEventListener('click', close);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) close();
  });
  root.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    if (target.tagName === 'BUTTON' && target.type === 'submit') return;
    event.preventDefault();
    void handleAccountAction(target.dataset.action);
  });
  root.addEventListener('submit', (event) => {
    event.preventDefault();
    void handleAccountAction('login');
  });

  window.addEventListener('hikland:wallet', () => renderAccountUi());
  window.addEventListener('hikland:account', () => renderAccountUi());
  renderAccountUi();

  if (isLoggedIn()) {
    void linkAccount()
      .catch(() => {})
      .finally(() => renderAccountUi());
  }
}
