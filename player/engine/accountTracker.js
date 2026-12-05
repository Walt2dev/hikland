import {
  getToken,
  isLoggedIn,
  linkAccount,
  request,
  startAccountRuntime,
} from './account.js';

const HEARTBEAT_MS = 45000;

let sessionId = null;
let sessionKey = null;
let heartbeatTimer = null;
let ending = false;
let started = false;

function guestName() {
  try {
    let id = localStorage.getItem('hikland_guest_id_v1');
    if (!id) {
      id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}`;
      localStorage.setItem('hikland_guest_id_v1', id);
    }
    return `Invitado ${String(id).slice(0, 6)}`;
  } catch (error) {
    return 'Invitado';
  }
}

async function heartbeat() {
  if (!sessionId || !sessionKey) return;
  try {
    await request('/api/hikland/session/heartbeat', {
      method: 'POST',
      body: { sessionId, sessionKey },
    });
  } catch (error) {
    /* la sesión se cerrará por inactividad en el servidor */
  }
}

function endSession() {
  if (!sessionId || ending) return;
  ending = true;
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  const payload = JSON.stringify({ sessionId, sessionKey });
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    fetch(`${apiBase()}/api/hikland/session/end`, {
      method: 'POST',
      headers,
      body: payload,
      cache: 'no-store',
      credentials: 'omit',
      keepalive: true,
    }).catch(() => {});
  } catch (error) {
    /* noop */
  }
  sessionId = null;
  sessionKey = null;
}

function apiBase() {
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

export async function trackGameSession(game) {
  if (started) return sessionId;
  started = true;
  startAccountRuntime();
  if (isLoggedIn()) {
    await linkAccount().catch(() => {});
  }
  const body = { game };
  if (!isLoggedIn()) body.playerName = guestName();
  try {
    const data = await request('/api/hikland/session/start', {
      method: 'POST',
      body,
    });
    sessionId = Number(data?.sessionId) || null;
    sessionKey = typeof data?.sessionKey === 'string' ? data.sessionKey : null;
    if (!sessionKey) sessionId = null;
  } catch (error) {
    sessionId = null;
    sessionKey = null;
  }
  if (sessionId) {
    heartbeatTimer = window.setInterval(() => {
      if (!document.hidden) void heartbeat();
    }, HEARTBEAT_MS);
  }
  window.addEventListener('pagehide', endSession, { capture: true });
  window.addEventListener('beforeunload', endSession);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void heartbeat();
  });
  return sessionId;
}
