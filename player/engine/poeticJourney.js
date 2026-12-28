// poeticJourney.js — "Carmen Sine Fine": Poesía en Latín + Arco Inicial ("Nada empieza completo")
// y Rastreo de Piezas del Exoesqueleto por Aldea (Ensenarua -> Alas, Abundancia -> Botas, Golems -> Peto, Arua -> Núcleo).

const JOURNEY_KEY = 'hikland_poetic_journey_v1';

export const LATIN_VERSES = {
  inicio: {
    latin: 'In principio incipimus, quod iam coepit ponderare; rota volvitur sine fine, et vestigium salvat praesens.',
    spanish: 'Empezamos a empezar lo que ya empieza a pesar; la rueda gira sin fin, y cada paso pasado salva el presente.'
  },
  camara: {
    latin: 'Lumen capit formam; folium, avis et caelum in memoria vivunt.',
    spanish: 'La luz guarda la forma; cada hoja, cada ave y cada cielo viven en la memoria.'
  },
  linterna_mascota: {
    latin: 'Lux in tenebris vocat amicum; domus parva cor magnum custodit.',
    spanish: 'La luz en la sombra llama al amigo; un hogar pequeño custodia un gran corazón.'
  },
  fractura_10s: {
    latin: 'Alae franguntur in alto, ut quattuor vici restituant carmen corporis.',
    spanish: 'Las alas se quiebran a los diez segundos en lo alto, para que las cuatro aldeas recompongan la sinfonía del cuerpo.'
  },
  pieza_restaurada: {
    latin: 'Ex partibus surgit unitas; quod cecidit in terra, iterum ad caelum volat.',
    spanish: 'De las piezas nace la unidad; lo que cayó en tierra vuelve a volar hacia los cielos.'
  },
  completo: {
    latin: 'Carmen sine fine resonat: omnia vici unum corpus fiunt.',
    spanish: 'La canción sin fin resuena: todas las aldeas se vuelven un solo cuerpo en vuelo.'
  }
};

export const EXO_VILLAGE_PIECES = [
  { id: 'wings', name: 'Alas de Vuelo', village: 'Aldea de las Aves · Ensenarua', icon: '🪽', desc: 'Aves marinas, Malecón o Hike de Ensenarua.' },
  { id: 'boots', name: 'Botas Cinéticas', village: 'Aldea Animal · Zoológico Abundancia', icon: '🥾', desc: 'Descubre fauna del Zoológico o corre la Pradera.' },
  { id: 'chest', name: 'Peto / Coraza Central', village: 'Reino de Golems de la Unión', icon: '🛡️', desc: 'Completa una misión o desafío en Golems de la Unión.' },
  { id: 'core',  name: 'Núcleo de Pulso', village: 'Aldea de Arua / Valle del Sol', icon: '💠', desc: 'Lleva tu 1.ª mascota a tu Loft o completa un circuito.' }
];

export class PoeticJourneySystem {
  constructor({ onVerse } = {}) {
    this.onVerse = typeof onVerse === 'function' ? onVerse : null;
    this.state = this._load();
    this._buildOverlay();
  }

  _load() {
    try {
      const raw = JSON.parse(localStorage.getItem(JOURNEY_KEY) || '{}');
      return {
        photoDone: false,
        flashlightUsed: false,
        petRescuedHome: false,
        exoFound: false,
        exoShattered: false,
        versesSeen: [],
        ...(raw && typeof raw === 'object' ? raw : {})
      };
    } catch {
      return { photoDone: false, flashlightUsed: false, petRescuedHome: false, exoFound: false, exoShattered: false, versesSeen: [] };
    }
  }

  _save() {
    try { localStorage.setItem(JOURNEY_KEY, JSON.stringify(this.state)); } catch { /* noop */ }
  }

  showVerse(key, titleOverride = null) {
    const v = LATIN_VERSES[key];
    if (!v || !this.bannerEl) return;
    if (!this.state.versesSeen.includes(key)) {
      this.state.versesSeen.push(key);
      this._save();
    }
    this.latinEl.textContent = `“${v.latin}”`;
    this.spanishEl.textContent = v.spanish;
    if (titleOverride) this.titleEl.textContent = titleOverride;
    else this.titleEl.textContent = 'CARMEN SINE FINE · HIKLAND';

    this.bannerEl.classList.add('show');
    clearTimeout(this._hideTimer);
    this._hideTimer = setTimeout(() => {
      if (this.bannerEl) this.bannerEl.classList.remove('show');
    }, 8200);
    if (this.onVerse) this.onVerse(key, v);
  }

  markPhoto() {
    if (this.state.photoDone) return false;
    this.state.photoDone = true;
    this._save();
    this.showVerse('camara', 'PASO 1 · CÁMARA Y ASOMBRO');
    return true;
  }

  markFlashlight() {
    if (this.state.flashlightUsed) return false;
    this.state.flashlightUsed = true;
    this._save();
    return true;
  }

  markPetHome() {
    if (this.state.petRescuedHome) return false;
    this.state.petRescuedHome = true;
    this._save();
    this.showVerse('linterna_mascota', 'PASO 2 · LINTERNA Y PRIMER HOGAR');
    return true;
  }

  markShattered() {
    this.state.exoShattered = true;
    this._save();
    this.showVerse('fractura_10s', 'A LOS 10 SEGUNDOS DE VUELO · FRACTURA');
  }

  markPieceRestored(partId, totalCount) {
    const def = EXO_VILLAGE_PIECES.find((p) => p.id === partId);
    if (totalCount >= 4) {
      this.showVerse('completo', 'EXOSQUELETO COMPLETO · 4/4 ALDEAS');
    } else {
      this.showVerse('pieza_restaurada', `${def ? def.icon + ' ' + def.name.toUpperCase() : 'PIEZA'} RESTAURADA (${totalCount}/4)`);
    }
  }

  getChecklistHtml(exoState) {
    const parts = (exoState && exoState.parts) || { wings: false, boots: false, chest: false, core: false };
    return `
      <div style="display:flex;flex-direction:column;gap:6px;font-size:.76rem;">
        <div>${this.state.photoDone ? '✅' : '⬜'} <b>1. Cámara:</b> Toma tu primera fotografía de naturaleza o fauna (<code>[F]</code> / Foto)</div>
        <div>${this.state.flashlightUsed ? '✅' : '⬜'} <b>2. Linterna:</b> Enciende la linterna (<code>[L]</code>) para explorar la sombra</div>
        <div>${this.state.petRescuedHome ? '✅' : '⬜'} <b>3. Primera Mascota:</b> Atrapa una mascota y llévala a tu Loft</div>
        <div style="margin-top:4px;color:#facc15;font-weight:700;">Piezas del Exoesqueleto por Aldea:</div>
        ${EXO_VILLAGE_PIECES.map((p) => `<div>${parts[p.id] ? '✅' : '🔸'} <b>${p.icon} ${p.name}</b> — ${p.village}</div>`).join('')}
      </div>
    `;
  }

  _buildOverlay() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hk-poetic-style')) {
      const st = document.createElement('style');
      st.id = 'hk-poetic-style';
      st.textContent = `
        #hk-poetic-banner {
          position: fixed; left: 50%; top: 96px; transform: translate(-50%, -12px);
          z-index: 340; width: min(560px, calc(100vw - 28px));
          padding: 12px 18px; border-radius: 14px;
          border: 1.5px solid #e0ca98;
          background: linear-gradient(155deg, rgba(22, 19, 15, 0.94), rgba(14, 16, 24, 0.95));
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62);
          color: #f5efe2; text-align: center; pointer-events: auto;
          opacity: 0; visibility: hidden; transition: opacity .35s ease, transform .35s ease;
        }
        #hk-poetic-banner.show {
          opacity: 1; visibility: visible; transform: translate(-50%, 0);
        }
        #hk-poetic-title { font: 800 .64rem monospace; letter-spacing: .16em; color: #facc15; margin-bottom: 4px; }
        #hk-poetic-latin { font: italic 600 .92rem Georgia, serif; color: #fff6dc; margin-bottom: 3px; }
        #hk-poetic-es { font: 500 .78rem 'Segoe UI', system-ui, sans-serif; color: #cbd5e1; line-height: 1.38; }
      `;
      document.head.appendChild(st);
    }
    this.bannerEl = document.createElement('div');
    this.bannerEl.id = 'hk-poetic-banner';
    this.bannerEl.innerHTML = `<div id="hk-poetic-title"></div><div id="hk-poetic-latin"></div><div id="hk-poetic-es"></div>`;
    this.bannerEl.addEventListener('click', () => this.bannerEl.classList.remove('show'));
    document.body.appendChild(this.bannerEl);
    this.titleEl = this.bannerEl.querySelector('#hk-poetic-title');
    this.latinEl = this.bannerEl.querySelector('#hk-poetic-latin');
    this.spanishEl = this.bannerEl.querySelector('#hk-poetic-es');
  }

  dispose() {
    clearTimeout(this._hideTimer);
    if (this.bannerEl && this.bannerEl.parentNode) this.bannerEl.parentNode.removeChild(this.bannerEl);
  }
}
