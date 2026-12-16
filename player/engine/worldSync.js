// worldSync.js - Fase 4 (HIKLAND · Multijugador Persistente · Cliente Autoritativo).
// Se comunica con api/world_economy.php (fuente de verdad en servidor).
// Si no hay servidor disponible (modo offline o hosting estático), degrada limpiamente a Modo Local (.hik).

import { ECONOMY_ITEMS } from './coreEconomy.js?v=20261224fase3';

const SESSION_PREFIX = 'hikland_world_session_v1_';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

export class WorldSyncClient {
  constructor(options = {}) {
    this.worldId = String(options.worldId || 'hikland_main').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'hikland_main';
    this.endpoint = options.endpoint || (typeof window !== 'undefined' && window.HIKLAND_WORLD_API) || '../api/world_economy.php';
    this.storageKey = SESSION_PREFIX + this.worldId;
    this.onToast = options.onToast || (() => {});
    this.onWorldUpdated = options.onWorldUpdated || (() => {});

    this.session = this._loadSession();
    this.online = false;
    this.lastError = '';
    this.worldView = null;
    this.busy = false;
  }

  _loadSession() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          playerId: String(raw.playerId || ''),
          sessionToken: String(raw.sessionToken || ''),
          displayName: String(raw.displayName || 'Viajero')
        };
      }
    } catch (e) { /* noop */ }
    return { playerId: '', sessionToken: '', displayName: 'Viajero' };
  }

  _saveSession() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.session)); } catch (e) { /* noop */ }
  }

  async _post(action, extra = {}) {
    if (typeof fetch !== 'function') {
      this.online = false;
      this.lastError = 'Fetch no disponible en este entorno.';
      return { ok: false, error: this.lastError };
    }
    this.busy = true;
    try {
      const body = {
        action,
        worldId: this.worldId,
        playerId: this.session.playerId,
        sessionToken: this.session.sessionToken,
        ...extra
      };
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store'
      });
      const data = await res.json().catch(() => null);
      if (!data || typeof data !== 'object') {
        this.online = false;
        this.lastError = 'Servidor autoritativo no disponible (usando Modo Local .hik).';
        return { ok: false, error: this.lastError };
      }
      if (data.world) {
        this.worldView = data.world;
        this.online = true;
        this.lastError = '';
        if (data.world.me && data.world.me.playerId) {
          this.session.playerId = data.world.me.playerId;
          this.session.displayName = data.world.me.displayName || this.session.displayName;
        }
        if (data.sessionToken) this.session.sessionToken = String(data.sessionToken);
        this._saveSession();
        this.onWorldUpdated(this.worldView);
      }
      if (!data.ok) {
        this.lastError = data.error || 'Operación rechazada por el servidor.';
      }
      return data;
    } catch (err) {
      this.online = false;
      this.lastError = 'Sin conexión al servidor autoritativo (Modo Local .hik activo).';
      return { ok: false, error: this.lastError };
    } finally {
      this.busy = false;
    }
  }

  async connect(displayName = null) {
    if (displayName && String(displayName).trim()) {
      this.session.displayName = String(displayName).trim().slice(0, 28);
      this._saveSession();
    }
    const res = await this._post('join', { displayName: this.session.displayName });
    if (!res.ok && res.error && res.error.includes('pertenece a otra sesión')) {
      // Genera una nueva identidad limpia si el ID local chocó con otro jugador
      this.session.playerId = '';
      this.session.sessionToken = '';
      this._saveSession();
      return this._post('join', { displayName: this.session.displayName });
    }
    return res;
  }

  async refresh() {
    if (!this.session.playerId || !this.session.sessionToken) return this.connect();
    return this._post('state');
  }

  async extract(itemId) {
    if (!this.online) return { ok: false, offline: true };
    return this._post('extract', { itemId });
  }

  async marketBuy(itemId, qty = 1) {
    return this._post('market_buy', { itemId, qty });
  }

  async marketSell(itemId, qty = 1) {
    return this._post('market_sell', { itemId, qty });
  }

  async craft(recipeId) {
    return this._post('craft', { recipeId });
  }

  async contributeProject(projectId, itemId) {
    return this._post('contribute_project', { projectId, itemId });
  }

  async p2pList(itemId, qty, totalPrice) {
    return this._post('p2p_list', { itemId, qty, totalPrice });
  }

  async p2pBuy(listingId) {
    return this._post('p2p_buy', { listingId });
  }

  async p2pCancel(listingId) {
    return this._post('p2p_cancel', { listingId });
  }

  async setSpecialization(specialization) {
    if (!this.online) return { ok: false, offline: true };
    return this._post('set_specialization', { specialization });
  }

  // Render limpio para la 7.ª pestaña "🌐 Mundo Compartido" dentro del modal [7]
  renderWorldTabHtml() {
    const w = this.worldView;
    const me = w && w.me ? w.me : null;
    const statusBadge = this.online
      ? `<span class="hk-eco-tag low">🟢 SERVIDOR AUTORITATIVO ACTIVO · ${w.playerCount || 1} ciudadanos</span>`
      : `<span class="hk-eco-tag high">⚪ MODO LOCAL (.hik) · ${esc(this.lastError || 'Conecta para sincronizar')}</span>`;

    const headBar = `
      <div class="hk-eco-zones" style="justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          ${statusBadge}
          <input type="text" id="hk-wsync-name" value="${esc(this.session.displayName)}" maxlength="28"
            style="padding:5px 9px;border-radius:8px;border:1px solid rgba(142,172,220,.35);background:rgba(6,12,24,.9);color:#fff;font-size:.74rem;width:155px;"
            placeholder="Tu nombre ciudadano" />
          <button type="button" class="hk-eco-btn" id="hk-wsync-connect">${this.online ? '🔄 Sincronizar' : '🌐 Conectar al Servidor'}</button>
        </div>
        ${me ? `<div style="font:800 .72rem monospace;color:#ffd166;">Saldo Servidor: ${me.draccoins} D · Aportes: ${me.contributions || 0}</div>` : ''}
      </div>
    `;

    if (!this.online || !w || !me) {
      return `${headBar}
        <div class="hk-eco-card">
          <h4>🏛️ Autoridad del Servidor (Fase 4 · MMO Persistente)</h4>
          <p style="margin:0;color:#bdd0ec;">
            En modo conectado, <b>api/world_economy.php</b> valida saldos, inventarios, precios del Mercado Global, proyectos cooperativos multi-jugador y el mercado P2P con custodia (<i>escrow</i>).<br><br>
            Mientras juegues sin servidor PHP activo, todas las fases locales (Economía 1.1, Territorios Vivos, Sociedad y Alma v2) siguen funcionando al 100% con tu guardado <b>.hik</b>.
          </p>
        </div>`;
    }

    // 1) Inventario del servidor + Mercado Global compartido
    const invEntries = Object.entries(me.inventory || {}).filter(([, q]) => q > 0);
    const publishOptions = invEntries.map(([id, q]) => {
      const it = ECONOMY_ITEMS[id];
      return `<option value="${esc(id)}">${it ? `${it.icon} ${esc(it.name)}` : esc(id)} (x${q})</option>`;
    }).join('');

    const p2pForm = invEntries.length
      ? `<div class="hk-eco-zones" style="gap:8px;">
          <b style="color:#ffd166;">📣 Publicar en Mercado P2P (Escrow):</b>
          <select id="hk-p2p-item" style="padding:5px 8px;border-radius:8px;background:#0a1324;color:#fff;border:1px solid rgba(142,172,220,.35);font-size:.72rem;">${publishOptions}</select>
          <input type="number" id="hk-p2p-qty" value="1" min="1" max="20" style="width:54px;padding:5px;border-radius:8px;background:#0a1324;color:#fff;border:1px solid rgba(142,172,220,.35);font-size:.72rem;" />
          <input type="number" id="hk-p2p-price" value="60" min="5" max="9999" style="width:76px;padding:5px;border-radius:8px;background:#0a1324;color:#fff;border:1px solid rgba(142,172,220,.35);font-size:.72rem;" placeholder="Precio D" />
          <button type="button" class="hk-eco-btn sell" id="hk-p2p-publish">Publicar oferta</button>
        </div>`
      : `<div class="hk-eco-zones" style="color:#9eb6da;">Extrae minerales en el mundo o compra en el Mercado Global para publicar ofertas en el Mercado P2P entre jugadores.</div>`;

    const listings = w.p2pListings || [];
    const p2pHtml = listings.length
      ? listings.map((l) => {
          const isMine = l.sellerId === me.playerId;
          const it = ECONOMY_ITEMS[l.itemId];
          return `<div class="hk-eco-card ${!isMine && me.draccoins >= l.totalPrice ? 'ready' : ''}">
            <div class="hk-eco-card-top">
              <h4>${it ? it.icon : '📦'} ${l.qty}× ${esc(l.itemName || l.itemId)}</h4>
              <span class="hk-eco-tag mid">${l.totalPrice} D</span>
            </div>
            <div style="color:#9eb6da;font-size:.68rem;">Vendedor: <b>${esc(l.sellerName)}</b> ${isMine ? '(Tú)' : ''}</div>
            <div class="hk-eco-btns">
              ${isMine
                ? `<button type="button" class="hk-eco-btn sell" data-p2p-cancel="${esc(l.id)}">↩ Cancelar y recuperar del escrow</button>`
                : `<button type="button" class="hk-eco-btn" data-p2p-buy="${esc(l.id)}" ${me.draccoins < l.totalPrice ? 'disabled' : ''}>🛒 Comprar · ${l.totalPrice} D</button>`}
            </div>
          </div>`;
        }).join('')
      : '<div class="hk-eco-card"><span style="color:#9eb6da;">No hay anuncios P2P activos aún. ¡Publica el primero!</span></div>';

    // 2) Mercado Global compartido (top 6 recursos clave para compra/venta autoritativa)
    const featuredIds = ['pirita_dorada', 'cuarzo_cristalino', 'obsidiana_volcanica', 'aguamarina', 'lingote_ferropirita', 'suspension_4x4'];
    const globalMarketHtml = featuredIds.map((id) => {
      const m = w.market && w.market[id];
      const it = ECONOMY_ITEMS[id];
      if (!m || !it) return '';
      const myQty = (me.inventory && me.inventory[id]) || 0;
      return `<div class="hk-eco-card">
        <div class="hk-eco-card-top">
          <h4>${it.icon} ${esc(it.name)}</h4>
          <span class="hk-eco-tag mid">Global: ${m.stock} · Tuyo: ${myQty}</span>
        </div>
        <div class="hk-eco-btns">
          <button type="button" class="hk-eco-btn" data-srv-buy="${id}" ${m.stock <= 0 || me.draccoins < m.buyPrice ? 'disabled' : ''}>Comprar · ${m.buyPrice} D</button>
          <button type="button" class="hk-eco-btn sell" data-srv-sell="${id}" ${myQty <= 0 ? 'disabled' : ''}>Vender · +${m.sellPrice} D</button>
        </div>
      </div>`;
    }).join('');

    // 3) Proyectos Cooperativos Globales (multi-jugador)
    const projMeta = {
      proj_valle_forja:     { name: '🏛️ Forja Comunitaria y Plaza Iluminada', reqs: { lingote_ferropirita: 12, cuarzo_cristalino: 10 } },
      proj_ensenarua_grua:  { name: '⚓ Grúa Portuaria de Ensenarua',          reqs: { lingote_ferropirita: 10, eje_carga: 4 } },
      proj_sierra_refugio:  { name: '🏔️ Refugio de Cartógrafos de la Sierra',  reqs: { placa_obsidiana: 10, piedra_rocio: 10 } },
      proj_cerros_estacion: { name: '🏜️ Estación de Dunas de Don Tomás',       reqs: { suspension_4x4: 5, aguamarina: 10 } }
    };
    const projHtml = Object.entries(projMeta).map(([pid, pm]) => {
      const st = (w.projects && w.projects[pid]) || { contributed: {}, completed: false, recentContributors: [] };
      const btns = Object.entries(pm.reqs).map(([iid, need]) => {
        const cur = (st.contributed && st.contributed[iid]) || 0;
        const have = (me.inventory && me.inventory[iid]) || 0;
        const it = ECONOMY_ITEMS[iid];
        return `<button type="button" class="hk-eco-btn" data-srv-contrib="${pid}|${iid}" ${st.completed || cur >= need || have < 1 ? 'disabled' : ''}>
          ${cur >= need ? '✓' : '🧱'} ${it ? it.icon : ''} ${it ? esc(it.name) : iid} (${cur}/${need})
        </button>`;
      }).join('');
      const lastC = (st.recentContributors || []).slice(-3).map((c) => esc(c.displayName)).join(', ');
      return `<div class="hk-eco-card ${st.completed ? 'ready' : ''}">
        <div class="hk-eco-card-top">
          <h4>${pm.name}</h4>
          <span class="hk-eco-tag ${st.completed ? 'low' : 'mid'}">${st.completed ? '✓ COMPLETADO' : 'COOPERATIVO'}</span>
        </div>
        ${lastC ? `<div style="color:#c9b8ff;font-size:.66rem;">Últimos aportes: ${lastC}</div>` : ''}
        <div class="hk-eco-btns">${btns}</div>
      </div>`;
    }).join('');

    // 4) Ciudadanos activos en el servidor
    const commHtml = (w.community || []).slice(0, 8).map((c) =>
      `<span class="hk-eco-tag mid">${esc(c.displayName)} · ${esc(c.specialization)} · ${c.contributions} aportes</span>`
    ).join(' ');

    return `
      ${headBar}
      ${p2pForm}
      <h4 style="color:#ffd166;margin:6px 0 8px;">🤝 Mercado P2P entre Jugadores (Custodia Escrow · 5% tasa)</h4>
      <div class="hk-eco-grid" style="margin-bottom:12px;">${p2pHtml}</div>
      <h4 style="color:#5ee7ff;margin:6px 0 8px;">📊 Mercado Global Compartido (Precios Autoritativos)</h4>
      <div class="hk-eco-grid" style="margin-bottom:12px;">${globalMarketHtml}</div>
      <h4 style="color:#7dffae;margin:6px 0 8px;">🏗️ Proyectos Cooperativos Globales (Todos los Jugadores)</h4>
      <div class="hk-eco-grid" style="margin-bottom:12px;">${projHtml}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.72rem;">
        <b style="color:#cde2ff;">👥 Comunidad registrada:</b> ${commHtml || '<span style="color:#9eb6da;">Sé el primero en aportar.</span>'}
      </div>
    `;
  }
}
