// soulEngine.js - «El tiempo que falta» (Alma v2): Motor de Alma y las 5 Costuras de Hikland.
// Une los sistemas existentes (Miztli, 12 Casas-Memoria, Mascotas, Constelaciones, Nahuales,
// Estaciones, Música, Fotos y Valle de la Muerte) mediante:
//  - Prólogo de 3 minutos (06:55) con señalización orgánica (90s/150s/180s) y fallo legible
//  - Reveal de Miztli en 3 capas (prólogo -> Casiopea -> rescate tardío con 2+ Casas-Memoria)
//  - Ecos diferidos que dejan huellas físicas en el barrio y devuelven memoria/canciones/llaves (no calderilla)
//  - Crónica Viva como mapa emocional visual de 5 nodos (hover/click, sin muro de texto)

const STORAGE_PREFIX = 'hikland_soul_v1_';

export const CAMPAIGN_TITLE = 'El tiempo que falta';
export const PHENOMENON_NAME = 'El Eterno Ahora';
export const FROZEN_CLOCK_TIME = '06:55';
export const PROLOGUE_FREEZE_SECONDS = 180; // 3 minutos reales con el sol detenido al despertar
export const MEMORY_HOUSES_TARGET = 12;

// Fase 5 · Pulso del Tiempo: cada gran hito comunitario/narrativo devuelve 1 minuto real a Hikland (06:55 -> 07:00)
export const WORLD_PULSE_MILESTONES = [
  {
    minute: 1, clock: '06:56', id: 'pulse_craft',
    title: '06:56 · Despertar del Oficio',
    requirement: 'Alcanza Nivel 2 en Minero, Herrero o Mecánico, o ensambla un vehículo especializado.',
    miztliLine: '¿Escuchaste ese tictac en la plaza? Al dominar un oficio real, las manecillas avanzaron a las 06:56.'
  },
  {
    minute: 2, clock: '06:57', id: 'pulse_territory',
    title: '06:57 · Pulso de los Territorios',
    requirement: 'Alcanza rango Conocido en 2 Territorios Vivos o consigue 1 Reliquia Territorial.',
    miztliLine: 'Los caminos entre la costa, la sierra y las dunas vuelven a hablarse. El reloj marca las 06:57.'
  },
  {
    minute: 3, clock: '06:58', id: 'pulse_community',
    title: '06:58 · Obra de la Comunidad',
    requirement: 'Completa al menos 1 Proyecto Cooperativo de Barrio o lleva un barrio a Barrio Próspero.',
    miztliLine: 'Cuando la gente construye junta algo que permanece, el Guardián pierde fuerza: ya son las 06:58.'
  },
  {
    minute: 4, clock: '06:59', id: 'pulse_memory',
    title: '06:59 · Archivo del Cielo y la Memoria',
    requirement: 'Escucha 4 Casas-Memoria y calibra 3 Constelaciones (o revela el secreto de Miztli).',
    miztliLine: 'Falta un solo minuto… las estrellas y las casas por fin cantan la misma hora: 06:59.'
  },
  {
    minute: 5, clock: '07:00', id: 'pulse_dawn',
    title: '07:00 · El Nuevo Amanecer (Tiempo Devuelto)',
    requirement: 'Reúne los 4 minutos previos + 2 Obras Comunitarias y 6+ Casas-Memoria (o las 12 Casas-Memoria).',
    miztliLine: '¡07:00! El tiempo volvió a Hikland… no porque vencieras a nadie, sino porque devolviste la vida a las casas, los oficios y la comunidad.'
  }
];

// ---------------- 12 CASAS-MEMORIA (La casa como archivo emocional) ----------------
export const MEMORY_HOUSES_12 = [
  {
    index: 1,
    id: 'mem_house_1',
    name: 'Casa de la Luthier del Mar',
    family: 'Familia Almaraz',
    anchorName: 'Violín sin afinar',
    anchorColor: 0xc27b48,
    anchorShape: 'lute',
    oneLine: 'Aquí vivió Sofía Almaraz afinando cuerdas junto a la marea; dejó el arco sobre la mesa esperando una nota que nunca sonó.',
    fragment: 'En el clavijero hay una marca: "06:55 — vi una sombra alta anotando cada segundo en la torre; el hombre que no sabe olvidar detuvo el compás".'
  },
  {
    index: 2,
    id: 'mem_house_2',
    name: 'Botica de las Raíces Quietud',
    family: 'Familia Heredia',
    anchorName: 'Frasco de resina ámbar',
    anchorColor: 0x52c47c,
    anchorShape: 'vial',
    oneLine: 'Los Heredia preparaban infusiones para dormir sin pesadillas, pero el día que faltó el tiempo nadie volvió a soñar.',
    fragment: 'Una etiqueta manuscrita dice: "Las plantas siguen creciendo, pero los relojes ya no; alguien archivó la mañana".'
  },
  {
    index: 3,
    id: 'mem_house_3',
    name: 'Taller del Relojero Silente',
    family: 'Familia Beltrán',
    anchorName: 'Reloj de bolsillo detenido',
    anchorColor: 0xf4c44e,
    anchorShape: 'clock',
    oneLine: 'Don Aurelio reparaba todos los relojes del valle hasta que comprendió que no estaban descompuestos: alguien había guardado la hora.',
    fragment: 'Todas las manecillas del pueblo se detuvieron a las 06:55, mirando hacia la Torre Roja y su Guardián.'
  },
  {
    index: 4,
    id: 'mem_house_4',
    name: 'Casa del Horno de Ceniza Tibia',
    family: 'Familia Morales',
    anchorName: 'Hogaza petrificada en harina',
    anchorColor: 0xe6b85c,
    anchorShape: 'loaf',
    oneLine: 'El pan se quedó tibio dentro del horno durante años, como si el desayuno de toda una aldea siguiera esperando a los que salieron.',
    fragment: 'Un vecino escribió en la harina: "Quien alimenta a un perro perdido rompe la repetición".'
  },
  {
    index: 5,
    id: 'mem_house_5',
    name: 'Cuarto de los Mapas Inacabados',
    family: 'Familia Quiroz',
    anchorName: 'Brújula sin norte',
    anchorColor: 0x5ee7ff,
    anchorShape: 'compass',
    oneLine: 'Una cartógrafa dibujó siete veces la costa de Ensenarua y en cada mapa faltaba un camino que ayer sí existía.',
    fragment: 'Nota al margen: "Solo el águila desde arriba ve la costura del horizonte".'
  },
  {
    index: 6,
    id: 'mem_house_6',
    name: 'Sala del Telar de Sombras',
    family: 'Familia Nájera',
    anchorName: 'Carrete de hilo índigo',
    anchorColor: 0x9b72e8,
    anchorShape: 'spool',
    oneLine: 'Tejían capas con tintes de noche para que los caminantes no fueran reconocidos por los recaudadores de horas.',
    fragment: 'Bordado en el forro: "Lo que se teje con paciencia no cabe en las bóvedas grises".'
  },
  {
    index: 7,
    id: 'mem_house_7',
    name: 'Casa del Correo que Nunca Llegó',
    family: 'Familia Salgado',
    anchorName: 'Sobre lacrado sin abrir',
    anchorColor: 0xe8d5b5,
    anchorShape: 'letter',
    oneLine: 'Siete cartas dirigidas al mismo destinatario, escritas en años distintos pero fechadas todas en el mismo martes.',
    fragment: 'Postdata: "Si ves una gata con ojos de estrella, no le preguntes su edad; síguela".'
  },
  {
    index: 8,
    id: 'mem_house_8',
    name: 'Patio de los Perros Guardianes',
    family: 'Familia Zambrano',
    anchorName: 'Collar de cuero trenzado',
    anchorColor: 0xb87440,
    anchorShape: 'collar',
    oneLine: 'Aquí dormían tres perros fieles que ladraban cuando el viento traía voces de otro siglo desde el Valle de la Muerte.',
    fragment: 'Grabado en la placa: "El nahual perro recuerda los nombres que las familias olvidan".'
  },
  {
    index: 9,
    id: 'mem_house_9',
    name: 'Mirador del Astrónomo Ciego',
    family: 'Familia Iturbe',
    anchorName: 'Lente de cristal ahumado',
    anchorColor: 0x7cb8db,
    anchorShape: 'lens',
    oneLine: 'Dejó de mirar los relojes y empezó a leer las constelaciones: descubrió que el cielo todavía conserva el día antes del silencio.',
    fragment: 'Anotación astronómica: "Andrómeda guarda el secreto del hombre que no sabe olvidar".'
  },
  {
    index: 10,
    id: 'mem_house_10',
    name: 'Posada de las Sillas Vacías',
    family: 'Familia Córdova',
    anchorName: 'Taza de barro humeante',
    anchorColor: 0xc2622d,
    anchorShape: 'cup',
    oneLine: 'Cada noche ponen un plato extra en la mesa para los vecinos del valle que aún repiten su última conversación sin saber que partieron.',
    fragment: 'En la pared del fondo: "Escuchar a un espíritu no es vencerlo: es dejarlo ir en paz".'
  },
  {
    index: 11,
    id: 'mem_house_11',
    name: 'Estudio del Fotógrafo del Umbral',
    family: 'Familia Solís',
    anchorName: 'Cámara de fuelle antigua',
    anchorColor: 0x3b424c,
    anchorShape: 'camera',
    oneLine: 'Retrataba a las mascotas antes de que se extraviaran en la niebla; sus placas muestran sombras que no pertenecen a quien posó.',
    fragment: 'Detrás de un retrato: "Una foto colgada en la ventana obliga al tiempo a avanzar un paso".'
  },
  {
    index: 12,
    id: 'mem_house_12',
    name: 'Casa XII · Antesala de la Torre Roja',
    family: 'El Guardián de la Memoria Total',
    anchorName: 'Cronómetro de vidrio rojo',
    anchorColor: 0xff4d6d,
    anchorShape: 'hourglass',
    oneLine: 'Aquí vivió quien recuerda cada segundo de Hikland sin olvidar uno solo — y por miedo a perder un instante, detuvo todos los demás.',
    fragment: 'Verdad de El Eterno Ahora: La Torre Roja no es un enemigo, es una bóveda de horas guardadas; solo quien elige, olvida y sigue caminando puede devolver el tiempo que falta.'
  }
];

// ---------------- RITUALES DE LAS 4 ESTACIONES ----------------
export const SEASON_RITUALS = {
  spring: {
    key: 'spring',
    icon: '✿',
    title: 'Feria de la Luz Nueva',
    desc: 'Primavera en Hikland: las plazas florecen, las casas con mascotas estrenan jardín y los oficios intercambian semillas.',
    miztliLine: 'Huele a tierra mojada y pan recién salido. En primavera hasta los relojes viejos intentan caminar.'
  },
  summer: {
    key: 'summer',
    icon: '☀',
    title: 'Fiesta y Rally del Solsticio',
    desc: 'Verano en Hikland: es la temporada del Rally y las carreteras costeras hacia Ensenarua brillan con el sol alto.',
    miztliLine: 'Mucho sol, mucho ruido de motores. Si corres en el Rally o por la costa, no olvides mirar el horizonte.'
  },
  autumn: {
    key: 'autumn',
    icon: '🍂',
    title: 'Cosecha de Casas y Memorias',
    desc: 'Otoño en Hikland: caen hojas doradas sobre los barrios restaurados y las familias comparten historias de sobremesa.',
    miztliLine: 'Las hojas caen como páginas arrancadas. Es buen momento para entrar a una casa y escuchar qué guardan sus paredes.'
  },
  winter: {
    key: 'winter',
    icon: '❄',
    title: 'Noche en que los Espíritus Recuerdan su Nombre',
    desc: 'Invierno en Hikland: el velo con el Valle de la Muerte se adelgaza y las constelaciones brillan con máxima claridad.',
    miztliLine: 'En invierno el frío aquieta las calles, pero en el cielo se lee clarísimo lo que pasó antes de las 06:55.'
  }
};

// ---------------- REACCIONES DE NAHUALES (Relaciones y Facción) ----------------
export const NAHUAL_FACTION_LORE = {
  perro: {
    bond: 'Lealtad a las Familias',
    whisper: 'Tu doble perro olfatea historias antiguas tras las puertas: las familias que vivieron aquí aún esperan volver.',
    publicReactions: [
      '¡Mira, un nahual perro! Dicen que solo aparecen cuando el barrio necesita un guardián.',
      'Los antiguos perros nahuales conocían el nombre de cada casa del pueblo…',
      '¡Cuidado! Se transformó delante de todos… aunque su mirada es noble.'
    ]
  },
  gato: {
    bond: 'Conocimiento de los que se Quedan',
    whisper: 'Miztli entrecierra los ojos y ronronea: "En cuatro patas por fin oyes lo que los humanos olvidan entre pared y pared."',
    publicReactions: [
      '¡Un nahual felino a plena vista! Los gatos saben lo que el tiempo esconde.',
      '¿Viste eso? Caminaba como persona y en un parpadeo era sombra de gato…',
      'Dicen que quien camina como gato puede hablar de igual a igual con Miztli.'
    ]
  },
  aguila: {
    bond: 'Perspectiva de los que se Van',
    whisper: 'Desde lo alto del cielo ves una grieta sutil en el horizonte: la sombra de la Torre Roja no coincide con la posición del sol.',
    publicReactions: [
      '¡Al cielo! ¡Un águila nahual levantó vuelo desde la plaza!',
      'Solo el águila ve qué pieza falta en el mapa de Hikland…',
      '¡Un doble del aire! Los mayores decían que anuncian un cambio de era.'
    ]
  }
};

const ECHO_SONGS = [
  { id: 'vals_0655', title: 'Vals de las 06:55', desc: 'Melodía que Sofía Almaraz dejó inconclusa frente al mar.' },
  { id: 'nana_marea', title: 'Nana de la Marea Quieta', desc: 'Tarareada en la plaza dos noches después de tu concierto.' },
  { id: 'canto_nahual', title: 'Canto del Doble Nocturno', desc: 'Ritmo suave con el que los vecinos llaman a las mascotas perdidas.' }
];

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'soul');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (m) => (
    m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : '&quot;'
  ));
}

function defaultState() {
  return {
    version: 2,
    prologueElapsed: 0,
    prologueDone: false,
    prologueCue90: false,
    prologueCue150: false,
    prologueNoticedSun: false, // Sí/No explícito en Crónica Viva
    prologueMissed: false,     // Fallo legible si pasaron 180s sin notarlo
    miztliMood: 'curioso',     // 'curioso' | 'carinoso' | 'asustado'
    miztliTrust: 15,           // -50..100
    miztliRevealLayer: 1,      // 1 = rara en prólogo, 2 = Casiopea (escapó hace 1000 años), 3 = rescate tardío (06:55)
    miztliLostInValley: false,
    miztliValleyPos: null,
    miztliSecretRevealed: false,
    miztliMinorRescues: 0,
    miztliLastGiftDay: -1,
    recentActions: [],         // últimas 5 acciones significativas { type, label, day, at }
    discoveredMemories: [],    // fragmentos descubiertos
    visitedHouseMemories: [],  // índices 1..12 visitados
    villaUnlockedByMemory: false,
    housePhotos: {},           // houseId -> { dataUrl, caption, savedAt, x, z }
    worldMarks: {},            // houseId -> { houseId, x, z, familyName, note, lit, kind, createdDay }
    learnedSongs: [],          // [{ id, title, desc, day }]
    unlockedKeys: [],          // [{ id, label, day }]
    luthierMet: false,
    luthierTalkCount: 0,
    plazaMusicDays: [],
    pulseMinutes: 0,          // 0..5 -> 06:55 .. 07:00 (Pulso del Tiempo de Fase 5)
    pulseMilestones: [],      // ids de WORLD_PULSE_MILESTONES desbloqueados
    dawnRestored: false,      // true al alcanzar las 07:00
    pendingConsequences: [],   // [{ id, dueDay, kind, title, message, rewardKind, rewardData, houseId, x, z, familyName }]
    resolvedConsequences: [],
    lastMorningDay: -1,
    lastDuskDay: -1,
    lastSeasonAnnounced: null
  };
}

let stylesInjected = false;
function injectSoulStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-soul-style';
  style.textContent = `
    .hk-soul-modal {
      position: fixed; inset: 0; z-index: 1900; display: flex; align-items: center; justify-content: center;
      padding: 14px; background: rgba(4, 8, 18, .90); backdrop-filter: blur(9px);
    }
    .hk-soul-modal.hidden { display: none; }
    .hk-soul-panel {
      width: min(980px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
      border-radius: 22px; border: 1px solid rgba(255, 209, 102, .45);
      background: linear-gradient(155deg, #11182c, #070b16 68%, #151129);
      box-shadow: 0 30px 90px rgba(0,0,0,.85); color: #eef3ff; font-family: system-ui, sans-serif;
    }
    .hk-soul-head {
      display: flex; align-items: center; gap: 12px; padding: 14px 18px; flex-wrap: wrap;
      border-bottom: 1px solid rgba(255,209,102,.2);
      background: radial-gradient(circle at 12% 0%, rgba(176,92,255,.18), transparent 55%);
    }
    .hk-soul-head small { display: block; color: #ffd166; font: 800 .58rem monospace; letter-spacing: .18em; }
    .hk-soul-head h2 { margin: 2px 0 0; font-size: 1.12rem; color: #fff; }
    .hk-soul-badge {
      padding: 4px 10px; border-radius: 999px; font: 800 .6rem monospace;
      border: 1px solid rgba(255,209,102,.35); background: rgba(255,209,102,.10); color: #ffe6a8;
    }
    .hk-soul-badge.missed { border-color: rgba(248,113,113,.45); background: rgba(248,113,113,.12); color: #fca5a5; }
    .hk-soul-badge.ok { border-color: rgba(125,255,174,.5); background: rgba(125,255,174,.14); color: #b7ffd3; }
    .hk-soul-mood {
      margin-left: auto; padding: 5px 12px; border-radius: 999px; font: 800 .64rem monospace;
      border: 1px solid rgba(102,217,255,.45); background: rgba(102,217,255,.14); color: #aef4ff;
    }
    .hk-soul-mood.carinoso { border-color: rgba(255,209,102,.6); background: rgba(255,209,102,.16); color: #ffe59e; }
    .hk-soul-mood.asustado { border-color: rgba(168,139,250,.6); background: rgba(168,139,250,.18); color: #ddd6fe; }
    .hk-soul-close {
      width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,.22);
      background: rgba(255,255,255,.07); color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .hk-soul-body {
      flex: 1; min-height: 0; overflow-y: auto; padding: 14px 18px 18px;
      display: grid; grid-template-columns: minmax(290px, 390px) minmax(0, 1fr); gap: 16px; align-items: start;
    }
    @media (max-width: 780px) { .hk-soul-body { grid-template-columns: 1fr; } }
    .hk-soul-map-wrap {
      position: relative; aspect-ratio: 1 / 1; width: 100%; max-width: 390px; margin: 0 auto;
      border-radius: 18px; border: 1px solid rgba(142,172,220,.22);
      background: radial-gradient(circle at 50% 50%, rgba(255,209,102,.10), rgba(10,16,32,.92) 72%);
      overflow: hidden;
    }
    .hk-soul-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hk-soul-core {
      position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: 84px; height: 84px; border-radius: 50%; display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center;
      border: 2px solid rgba(255,209,102,.72); background: radial-gradient(circle, rgba(255,190,85,.25), rgba(18,16,36,.95));
      box-shadow: 0 0 28px rgba(255,209,102,.28); pointer-events: none;
    }
    .hk-soul-core b { font: 900 1.05rem monospace; color: #ffd166; letter-spacing: .06em; }
    .hk-soul-core small { font: 700 .48rem monospace; color: #cbd9f0; letter-spacing: .08em; margin-top: 2px; }
    .hk-soul-node {
      position: absolute; transform: translate(-50%, -50%);
      width: 104px; padding: 8px 6px; border-radius: 14px; cursor: pointer; text-align: center;
      border: 1px solid rgba(142,172,220,.32); background: rgba(12, 20, 38, .88);
      color: #dbe8ff; transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease;
    }
    .hk-soul-node:hover, .hk-soul-node.active {
      transform: translate(-50%, -50%) scale(1.06);
      border-color: #ffd166; box-shadow: 0 0 22px rgba(255,209,102,.32); background: rgba(24, 30, 56, .96);
    }
    .hk-soul-node.lit { border-color: rgba(125,255,174,.55); box-shadow: 0 0 16px rgba(125,255,174,.18); }
    .hk-soul-node .n-ico { font-size: 1.25rem; line-height: 1; display: block; margin-bottom: 3px; }
    .hk-soul-node b { display: block; font-size: .72rem; color: #fff; }
    .hk-soul-node small { display: block; font: 800 .56rem monospace; color: #ffd166; margin-top: 2px; }
    .hk-soul-detail {
      border-radius: 16px; border: 1px solid rgba(142,172,220,.24);
      background: rgba(10, 16, 30, .72); padding: 14px 16px; min-height: 350px;
    }
    .hk-soul-detail-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
    .hk-soul-detail-head h3 { margin: 0; font-size: 1rem; color: #ffd166; }
    .hk-soul-quote {
      padding: 10px 13px; border-radius: 12px; border-left: 3px solid #ffd166;
      background: rgba(255,209,102,.07); color: #f6e7c6; font-size: .8rem; line-height: 1.48; margin-bottom: 12px;
    }
    .hk-soul-mini-list { display: grid; gap: 7px; max-height: 270px; overflow-y: auto; padding-right: 4px; }
    .hk-soul-item {
      padding: 8px 11px; border-radius: 10px; border: 1px solid rgba(142,172,220,.22);
      background: rgba(255,255,255,.03); font-size: .74rem; line-height: 1.4; color: #c7d9f4;
    }
    .hk-soul-item.found { border-color: rgba(125,255,174,.45); background: rgba(125,255,174,.06); }
    .hk-soul-item b { color: #fff; }
    .hk-soul-item small { display: block; color: #ffd166; font: 800 .58rem monospace; margin-bottom: 2px; }
    .hk-soul-action-btn {
      padding: 7px 12px; border-radius: 999px; border: 1px solid #ffd166;
      background: rgba(255,209,102,.18); color: #fff; font: 800 .66rem monospace; cursor: pointer; margin-bottom: 10px;
    }
  `;
  document.head.appendChild(style);
}

export class HiklandSoulSystem {
  constructor(options = {}) {
    this.seed = String(options.seed || 'marcopolo');
    this.storageKey = STORAGE_PREFIX + this.seed;
    this.getDayIndex = options.getDayIndex || (() => 0);
    this.getDayTime = options.getDayTime || (() => 0.288);
    this.getSeason = options.getSeason || (() => 'spring');
    this.getPlayerPos = options.getPlayerPos || (() => ({ x: 0, y: 0, z: 0 }));
    this.getConstellationsCount = options.getConstellationsCount || (() => 0);
    this.getWorldSnapshot = options.getWorldSnapshot || (() => ({}));
    this.onToast = options.onToast || (() => {});
    this.onMiztliSpeak = options.onMiztliSpeak || ((msg) => this.onToast('🐱 Miztli', msg));
    this.onMiztliSkyCue = options.onMiztliSkyCue || (() => {});
    this.onWorldMarkAdded = options.onWorldMarkAdded || (() => {});
    this.onVillaMemoryUnlock = options.onVillaMemoryUnlock || (() => {});
    this.onDawnRestored = options.onDawnRestored || (() => {});
    this.onNavigate = options.onNavigate || (() => {});
    this.onClose = options.onClose || (() => {});

    this.state = this.load();
    this.opened = false;
    this._modal = null;
    this._activeNode = 'miztli';
    injectSoulStyles();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        const base = defaultState();
        const merged = {
          ...base,
          ...raw,
          recentActions: Array.isArray(raw.recentActions) ? raw.recentActions.slice(-5) : [],
          discoveredMemories: Array.isArray(raw.discoveredMemories) ? raw.discoveredMemories : [],
          visitedHouseMemories: Array.isArray(raw.visitedHouseMemories) ? raw.visitedHouseMemories : [],
          housePhotos: raw.housePhotos && typeof raw.housePhotos === 'object' ? raw.housePhotos : {},
          worldMarks: raw.worldMarks && typeof raw.worldMarks === 'object' ? raw.worldMarks : {},
          learnedSongs: Array.isArray(raw.learnedSongs) ? raw.learnedSongs : [],
          unlockedKeys: Array.isArray(raw.unlockedKeys) ? raw.unlockedKeys : [],
          plazaMusicDays: Array.isArray(raw.plazaMusicDays) ? raw.plazaMusicDays : [],
          pulseMinutes: Math.max(0, Math.min(5, Number(raw.pulseMinutes) || 0)),
          pulseMilestones: Array.isArray(raw.pulseMilestones) ? [...new Set(raw.pulseMilestones)] : [],
          dawnRestored: !!raw.dawnRestored,
          pendingConsequences: Array.isArray(raw.pendingConsequences) ? raw.pendingConsequences : [],
          resolvedConsequences: Array.isArray(raw.resolvedConsequences) ? raw.resolvedConsequences.slice(-24) : []
        };
        if (raw.miztliSecretRevealed) merged.miztliRevealLayer = 3;
        return merged;
      }
    } catch (e) { /* noop */ }
    return defaultState();
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return;
    const base = defaultState();
    this.state = {
      ...base,
      ...snapshot,
      recentActions: Array.isArray(snapshot.recentActions) ? snapshot.recentActions.slice(-5) : [],
      discoveredMemories: Array.isArray(snapshot.discoveredMemories) ? snapshot.discoveredMemories : [],
      visitedHouseMemories: Array.isArray(snapshot.visitedHouseMemories) ? snapshot.visitedHouseMemories : [],
      housePhotos: snapshot.housePhotos && typeof snapshot.housePhotos === 'object' ? snapshot.housePhotos : {},
      worldMarks: snapshot.worldMarks && typeof snapshot.worldMarks === 'object' ? snapshot.worldMarks : {},
      learnedSongs: Array.isArray(snapshot.learnedSongs) ? snapshot.learnedSongs : [],
      unlockedKeys: Array.isArray(snapshot.unlockedKeys) ? snapshot.unlockedKeys : [],
      pulseMinutes: Math.max(0, Math.min(5, Number(snapshot.pulseMinutes) || 0)),
      pulseMilestones: Array.isArray(snapshot.pulseMilestones) ? [...new Set(snapshot.pulseMilestones)] : [],
      dawnRestored: !!snapshot.dawnRestored,
      pendingConsequences: Array.isArray(snapshot.pendingConsequences) ? snapshot.pendingConsequences : [],
      resolvedConsequences: Array.isArray(snapshot.resolvedConsequences) ? snapshot.resolvedConsequences.slice(-24) : []
    };
    this.save();
  }

  // ---------------- Prólogo del Sol Detenido (180s legibles) ----------------
  isSunFrozenByPrologue() {
    return !this.state.prologueDone && (this.state.prologueElapsed || 0) < PROLOGUE_FREEZE_SECONDS;
  }

  // Se llama cuando el jugador mira al sol/cielo, entra a una casa y ve el reloj 06:55,
  // toma foto al cielo o usa el observatorio durante el prólogo.
  markSunNoticed(reason = 'sky') {
    if (this.state.prologueNoticedSun) return false;
    if (this.state.prologueDone) return false;
    this.state.prologueNoticedSun = true;
    this.state.prologueMissed = false;
    this.state.prologueDone = true;
    this.unlockMemoryFragment(
      'prologue_sun_0655',
      'Notaste el sol detenido a las 06:55 antes de que volviera a caminar. Miztli te miró como a alguien que sí sabe ver.',
      false
    );
    this.save();
    const line = reason === 'clock'
      ? 'Miraste el reloj detenido en las 06:55 y afuera el sol acaba de soltarse. Alguien guarda las horas en la Torre Roja.'
      : 'Lo notaste… El sol llevaba minutos clavado en las 06:55 y acaba de dar un paso. Nadie más miraba arriba.';
    this.onMiztliSpeak(line);
    return true;
  }

  // Asigna determinísticamente una de las 12 Casas-Memoria a una propiedad
  getMemoryForHouse(houseId) {
    const idx = hashStr(String(houseId || 'casa')) % MEMORY_HOUSES_12.length;
    return MEMORY_HOUSES_12[idx];
  }

  recordHouseMemoryVisit(houseId) {
    const mem = this.getMemoryForHouse(houseId);
    if (!this.state.visitedHouseMemories.includes(mem.index)) {
      this.state.visitedHouseMemories.push(mem.index);
      this.state.visitedHouseMemories.sort((a, b) => a - b);
      this.unlockMemoryFragment(mem.id, `${mem.name}: ${mem.fragment}`, false);
      this.recordAction('house_memory', `Escuchaste la memoria de ${mem.name}`, { silent: true });
      if (!this.state.prologueDone && !this.state.prologueNoticedSun) {
        this.markSunNoticed('clock');
      }
      // Reconciliación 12 vs 100: al completar las 12 Casas-Memoria se desbloquea Villa Hikland
      if (this.state.visitedHouseMemories.length >= MEMORY_HOUSES_TARGET && !this.state.villaUnlockedByMemory) {
        this.state.villaUnlockedByMemory = true;
        this.onVillaMemoryUnlock();
      }
      this.save();
    }
    return mem;
  }

  // Capa 2 del reveal de Miztli al descubrir Casiopea + siembra del Guardián en Pléyades
  recordConstellationDiscovery(def) {
    if (!def || !def.id) return;
    const memText = def.memoryTitle
      ? `${def.memoryTitle}: ${def.memoryScene}`
      : `${def.name}: ${def.fact || ''}`;
    this.unlockMemoryFragment('const_' + def.id, memText, false);
    if (def.id === 'casiopea' && (this.state.miztliRevealLayer || 1) < 2) {
      this.state.miztliRevealLayer = 2;
      this.save();
      this.onMiztliSpeak('Miztli baja las orejas al ver Casiopea en tu telescopio. "Hace mil años sí escapé de una bóveda… pero todavía no es hora de contar la última parte."');
    } else if (def.id === 'pleyades') {
      this.onMiztliSpeak('¿Oíste ese nombre en las Pléyades? El Guardián que anota cada segundo ya observaba desde entonces.');
    }
    this.recordAction('constellation_found', `Leíste ${def.name} en el Observatorio`);
  }

  // Colgar una foto tomada por el jugador dentro de una casa (y visible desde la ventana exterior)
  hangPhotoInHouse(houseId, dataUrl, caption = 'Recuerdo de Hikland', pos = null) {
    if (!houseId || !dataUrl) return false;
    this.state.housePhotos[houseId] = {
      dataUrl,
      caption,
      savedAt: Date.now(),
      x: pos && Number.isFinite(pos.x) ? pos.x : null,
      z: pos && Number.isFinite(pos.z) ? pos.z : null
    };
    this.recordAction('photo_hung', 'Colgaste tu fotografía en la ventana de una casa', { trustDelta: 6 });
    this.save();
    this.onWorldMarkAdded({ type: 'photo', houseId, photo: this.state.housePhotos[houseId] });
    return true;
  }

  getHousePhoto(houseId) {
    return (houseId && this.state.housePhotos && this.state.housePhotos[houseId]) || null;
  }

  getAllHousePhotos() {
    return this.state.housePhotos || {};
  }

  getAllWorldMarks() {
    return this.state.worldMarks || {};
  }

  learnSong(songObj) {
    if (!songObj || !songObj.id) return false;
    if (this.state.learnedSongs.some((s) => s.id === songObj.id)) return false;
    const entry = {
      id: songObj.id,
      title: songObj.title || songObj.id,
      desc: songObj.desc || '',
      day: Math.floor(Number(this.getDayIndex()) || 0)
    };
    this.state.learnedSongs.push(entry);
    this.save();
    return true;
  }

  grantKey(id, label) {
    if (!id) return false;
    if (this.state.unlockedKeys.some((k) => k.id === id)) return false;
    this.state.unlockedKeys.push({ id, label: label || id, day: Math.floor(Number(this.getDayIndex()) || 0) });
    this.save();
    return true;
  }

  unlockMemoryFragment(id, text, notify = true) {
    if (!id) return false;
    if (this.state.discoveredMemories.some((m) => m.id === id)) return false;
    const entry = { id, text: text || id, day: Math.floor(Number(this.getDayIndex()) || 0), at: Date.now() };
    this.state.discoveredMemories.push(entry);
    this.save();
    if (notify) this.onToast(`✦ Fragmento · ${CAMPAIGN_TITLE}`, text);
    return true;
  }

  // ---------------- Fase 5 · Pulso del Tiempo (06:55 -> 07:00) ----------------
  getWorldClockTime() {
    const mins = Math.max(0, Math.min(5, Number(this.state.pulseMinutes) || 0));
    if (mins >= 5 || this.state.dawnRestored) return '07:00';
    return '06:' + String(55 + mins);
  }

  evaluateWorldPulse(snapshot = null) {
    const snap = snapshot || (this.getWorldSnapshot ? this.getWorldSnapshot() : {}) || {};
    const maxProfLvl = Math.max(
      Number(snap.mineroLevel) || 1,
      Number(snap.herreroLevel) || 1,
      Number(snap.mecanicoLevel) || 1
    );
    const specializedVehicles = Number(snap.specializedVehicles) || 0;
    const knownTerritories = Number(snap.knownTerritories) || 0;
    const relicsCount = Number(snap.relicsCount) || 0;
    const completedProjects = Number(snap.completedProjects) || 0;
    const prosperousNeighborhoods = Number(snap.prosperousNeighborhoods) || 0;
    const visitedHouses = this.state.visitedHouseMemories.length;
    const constellations = Number(snap.constellationsCount != null ? snap.constellationsCount : this.getConstellationsCount()) || 0;

    const checks = {
      pulse_craft: maxProfLvl >= 2 || specializedVehicles >= 1,
      pulse_territory: knownTerritories >= 2 || relicsCount >= 1,
      pulse_community: completedProjects >= 1 || prosperousNeighborhoods >= 1,
      pulse_memory: (visitedHouses >= 4 && constellations >= 3) || !!this.state.miztliSecretRevealed
    };
    const fourReady = checks.pulse_craft && checks.pulse_territory && checks.pulse_community && checks.pulse_memory;
    checks.pulse_dawn = (fourReady && completedProjects >= 2 && visitedHouses >= 6) || visitedHouses >= MEMORY_HOUSES_TARGET;

    const unlockedNow = [];
    for (const m of WORLD_PULSE_MILESTONES) {
      if (checks[m.id] && !this.state.pulseMilestones.includes(m.id)) {
        this.state.pulseMilestones.push(m.id);
        unlockedNow.push(m);
        this.unlockMemoryFragment('pulse_' + m.id, `${m.title}: ${m.miztliLine}`, false);
      }
    }
    const prevMins = this.state.pulseMinutes || 0;
    this.state.pulseMinutes = Math.min(5, this.state.pulseMilestones.length);
    if (checks.pulse_dawn || this.state.pulseMinutes >= 5) {
      this.state.pulseMinutes = 5;
      if (!this.state.dawnRestored) {
        this.state.dawnRestored = true;
        this.onDawnRestored();
      }
    }
    if (unlockedNow.length > 0 || this.state.pulseMinutes !== prevMins) {
      this.save();
      const latest = unlockedNow[unlockedNow.length - 1];
      if (latest) {
        this.onToast(`🕰️ Pulso del Tiempo · ${latest.title}`, latest.miztliLine);
        this.onMiztliSpeak(latest.miztliLine);
      }
    }
    return {
      clock: this.getWorldClockTime(),
      minutes: this.state.pulseMinutes,
      dawnRestored: this.state.dawnRestored,
      milestones: WORLD_PULSE_MILESTONES.map((m) => ({
        ...m,
        done: this.state.pulseMilestones.includes(m.id)
      })),
      unlockedNow
    };
  }

  // ---------------- Memoria de Miztli (últimas 5 acciones + 3 estados de ánimo) ----------------
  _recomputeMood() {
    const t = this.state.miztliTrust || 0;
    const recentHarm = this.state.recentActions.filter((a) => a.type === 'combat_harm').length;
    if (recentHarm >= 2 || t <= -10) this.state.miztliMood = 'asustado';
    else if (t >= 32) this.state.miztliMood = 'carinoso';
    else this.state.miztliMood = 'curioso';
  }

  getMiztliReactionFor(type, label) {
    const mood = this.state.miztliMood;
    const count = this.state.recentActions.length;
    if (type === 'combat_harm') {
      return 'Miztli retrocede unos pasos y eriza el lomo. "No todo lo que vaga de noche es enemigo."';
    }
    if (type === 'pet_rescue') {
      return mood === 'carinoso'
        ? 'Miztli ronronea rozando tu tobillo. "Otra vida que vuelve a tener nombre. Me agradas."'
        : 'Miztli inclina la cabeza mirando a la mascota. "Ella también recordaba otra hora."';
    }
    if (type === 'house_sold') {
      return 'Miztli observa la luz morada de la casa. "Cuando vuelve una familia, el barrio despierta. Vuelve por aquí en tres días y mira su puerta."';
    }
    if (type === 'music_played') {
      return 'Miztli se sienta muy cerca a escuchar. "La música es de lo poco que el Guardián no pudo encerrar en la Torre Roja."';
    }
    if (type === 'constellation_found') {
      return 'Miztli alza la mirada al cielo. "Las estrellas no mienten… aunque yo prefiero cambiar de tema."';
    }
    if (type === 'nahual_shift') {
      return 'Miztli parpadea despacio. "Cuidado con cambiar de piel frente a la gente; no todos olvidaron el miedo antiguo."';
    }
    if (type === 'territory_order') {
      return 'Miztli agita la cola mirando el camino. "Cuando una región ayuda a otra, el tiempo vuelve a correr por las carreteras."';
    }
    if (type === 'project_completed') {
      return 'Miztli salta sobre una piedra cerca de la obra. "Eso que levantaron juntos no puede encerrarlo ninguna torre."';
    }
    if (type === 'business_harvest') {
      return 'Miztli ronronea al oír el ritmo del taller. "Otro amanecer donde el barrio despertó trabajando por su cuenta."';
    }
    if (count >= 5) {
      return `Miztli te observa con atención (${mood}). "Ya sé cómo caminas por este mundo: ${label}."`;
    }
    return null;
  }

  recordAction(type, label, opts = {}) {
    const day = Math.floor(Number(this.getDayIndex()) || 0);
    const trustMap = {
      pet_rescue: 10,
      house_pet: 8,
      house_sold: 12,
      music_played: 6,
      constellation_found: 7,
      spirit_freed: 9,
      photo_hung: 6,
      freight_delivered: 5,
      territory_order: 8,
      project_completed: 14,
      business_harvest: 6,
      relic_earned: 12,
      nahual_shift: 2,
      combat_harm: -18
    };
    const delta = opts.trustDelta != null ? opts.trustDelta : (trustMap[type] || 2);
    this.state.miztliTrust = Math.max(-50, Math.min(100, (this.state.miztliTrust || 0) + delta));

    this.state.recentActions.push({ type, label: label || type, day, at: Date.now() });
    if (this.state.recentActions.length > 5) this.state.recentActions.shift();
    this._recomputeMood();

    // Consecuencias diferidas (2-3 días) -> HUELLAS FÍSICAS Y MEMORIA (nunca calderilla!)
    if (type === 'house_sold') {
      const fam = opts.ownerName || 'Nueva Familia';
      this.scheduleDeferredConsequence({
        delayDays: 3,
        kind: 'neighborhood_party',
        title: '🏮 Eco del Barrio (3 días después)',
        message: `${opts.houseName || 'La casa vendida'} amaneció con faroles encendidos y una placa de bienvenida de ${fam} en su puerta.`,
        rewardKind: 'house_mark',
        houseId: opts.houseId || null,
        x: Number.isFinite(opts.x) ? opts.x : null,
        z: Number.isFinite(opts.z) ? opts.z : null,
        familyName: fam,
        note: `Gracias por devolver la luz a ${opts.houseName || 'esta casa'} — ${fam}`
      });
    } else if (type === 'spirit_freed') {
      this.scheduleDeferredConsequence({
        delayDays: 2,
        kind: 'grateful_echo',
        title: '🗝️ Eco del Valle (2 días después)',
        message: 'Un vecino despertó recordando al espíritu que escuchaste y dejó una llave antigua de memoria junto al camino.',
        rewardKind: 'key',
        keyId: 'llave_valle_' + day,
        keyLabel: 'Llave de memoria del Valle (Eco agradecido)'
      });
    } else if (type === 'music_played') {
      if (!this.state.plazaMusicDays.includes(day)) {
        this.state.plazaMusicDays.push(day);
        const nextSong = ECHO_SONGS.find((s) => !this.state.learnedSongs.some((l) => l.id === s.id)) || ECHO_SONGS[0];
        this.scheduleDeferredConsequence({
          delayDays: 2,
          kind: 'music_echo',
          title: '🎵 Eco Musical (2 días después)',
          message: `Los vecinos aún tararean tu melodía en la plaza. Has grabado en tu memoria la canción "${nextSong.title}".`,
          rewardKind: 'song',
          song: nextSong
        });
      }
    } else if (type === 'project_completed') {
      this.scheduleDeferredConsequence({
        delayDays: 2,
        kind: 'community_celebration',
        title: '🏛️ Eco Comunitario (2 días después)',
        message: `Los vecinos de ${opts.territoryName || 'la región'} se reunieron junto a "${opts.projectName || 'la obra comunitaria'}" para celebrar que el tiempo vuelve a avanzar.`,
        rewardKind: 'memory',
        memoryId: 'eco_obra_' + (opts.projectId || day),
        memoryText: `Celebración comunitaria en ${opts.territoryName || 'Hikland'} junto a ${opts.projectName || 'la nueva obra'}.`
      });
    } else if (type === 'nahual_public') {
      this.scheduleDeferredConsequence({
        delayDays: 2,
        kind: 'nahual_rumor',
        title: '🐾 Rumor del Nahual (2 días después)',
        message: 'En la plaza hablan de alguien que cambia de piel al caer la tarde. Sofía Almaraz quiere comentarte algo sobre los antiguos nahuales.',
        rewardKind: 'memory',
        memoryId: 'rumor_nahual_' + day,
        memoryText: 'Rumor de la plaza: los vecinos recuerdan que los nahuales eran el puente entre el pueblo y las horas perdidas.'
      });
    }

    this.save();
    if (!opts.silent) {
      const line = this.getMiztliReactionFor(type, label);
      if (line) this.onMiztliSpeak(line);
    }
  }

  scheduleDeferredConsequence(cfg) {
    const curDay = Math.floor(Number(this.getDayIndex()) || 0);
    const id = `${cfg.kind || 'echo'}_${curDay}_${this.state.pendingConsequences.length}_${Date.now().toString(36)}`;
    this.state.pendingConsequences.push({
      id,
      dueDay: curDay + Math.max(1, cfg.delayDays || 2),
      kind: cfg.kind || 'echo',
      title: cfg.title || 'Eco del mundo',
      message: cfg.message || 'El mundo recuerda lo que hiciste.',
      rewardKind: cfg.rewardKind || 'memory',
      houseId: cfg.houseId || null,
      x: Number.isFinite(cfg.x) ? cfg.x : null,
      z: Number.isFinite(cfg.z) ? cfg.z : null,
      familyName: cfg.familyName || null,
      note: cfg.note || null,
      song: cfg.song || null,
      keyId: cfg.keyId || null,
      keyLabel: cfg.keyLabel || null,
      memoryId: cfg.memoryId || null,
      memoryText: cfg.memoryText || null
    });
    if (this.state.pendingConsequences.length > 24) this.state.pendingConsequences.shift();
    this.save();
  }

  // Rescatar a Miztli en el Valle de la Muerte:
  // Timing en 3 capas -> Solo dispara el Reveal Completo (Capa 3) si ya completaste 2+ Casas-Memoria!
  rescueLostMiztli() {
    if (!this.state.miztliLostInValley) return false;
    this.state.miztliLostInValley = false;
    this.state.miztliValleyPos = null;
    this.state.miztliTrust = Math.min(100, (this.state.miztliTrust || 0) + 20);
    this._recomputeMood();

    const housesDone = this.state.visitedHouseMemories.length;
    if (housesDone >= 2) {
      this.state.miztliSecretRevealed = true;
      this.state.miztliRevealLayer = 3;
      this.unlockMemoryFragment(
        'miztli_secret',
        'Secreto de Miztli (Capa 3): Ella misma nació a las 06:55 — es un fragmento vivo del tiempo que falta, escapado de la bóveda del Guardián.',
        false
      );
      this.save();
      this.onMiztliSpeak('Me encontraste con tu luz entre las cenizas… Ya escuchaste suficientes casas para entenderlo: yo nací a las 06:55, cuando el Guardián cerró la puerta del tiempo.');
      return { ok: true, fullReveal: true };
    }

    // Rescate temprano (<2 Casas-Memoria): pista menor sin quemar el giro principal!
    this.state.miztliMinorRescues = (this.state.miztliMinorRescues || 0) + 1;
    this.unlockMemoryFragment(
      'miztli_valley_hint_' + this.state.miztliMinorRescues,
      'Pista de Miztli en el Valle: "Escuché mi propio eco en las cenizas, pero aún no puedo decirte por qué. Entra al menos a 2 Casas-Memoria primero."',
      false
    );
    this.save();
    this.onMiztliSpeak('Gracias por traer tu linterna… Oí un reloj latiendo bajo las cenizas, pero aún te faltan recuerdos. Escucha al menos 2 Casas-Memoria y te contaré quién soy.');
    return { ok: true, fullReveal: false };
  }

  // ---------------- Loop por frame (Prólogo 90s/150s/180s, Rituales, Ecos Físicos) ----------------
  update(dt, ctx = {}) {
    const safeDt = Math.min(0.1, Math.max(0.001, dt || 0.016));
    const dayIndex = Math.floor(Number(this.getDayIndex()) || 0);
    const dayTime = Number(this.getDayTime()) || 0;
    const season = String(this.getSeason() || 'spring');

    // 1) Prólogo del Sol Detenido (180s) con señales orgánicas a 90s y 150s + fallo legible a 180s
    if (!this.state.prologueDone) {
      this.state.prologueElapsed = (this.state.prologueElapsed || 0) + safeDt;
      if (!this.state.prologueCue90 && this.state.prologueElapsed >= 90) {
        this.state.prologueCue90 = true;
        this.save();
        this.onMiztliSkyCue(); // Miztli se detiene en seco, mira al cielo y maúlla una sola vez
        this.onMiztliSpeak('Miztli se detiene en seco, alza la cabeza hacia el cielo… y maúlla una sola vez.');
      }
      if (!this.state.prologueCue150 && this.state.prologueElapsed >= 150) {
        this.state.prologueCue150 = true;
        this.save();
        this.onToast('🕰️ 06:55', 'Tu sombra lleva minutos en el mismo ángulo exacto y el reloj de la plaza no corre.');
      }
      if (this.state.prologueElapsed >= PROLOGUE_FREEZE_SECONDS) {
        this.state.prologueDone = true;
        if (!this.state.prologueNoticedSun) {
          this.state.prologueMissed = true;
          this.onMiztliSpeak('El sol acaba de dar un paso por fin… y casi nadie notó que llevaba tres minutos detenido en las 06:55.');
        }
        this.save();
      }
    }

    // 2) Ritual de Mañana + Consecuencias Diferidas Físicas + Regalo de Memoria de Miztli
    const isMorning = dayTime >= 0.24 && dayTime <= 0.36;
    if (isMorning && dayIndex > this.state.lastMorningDay) {
      this.state.lastMorningDay = dayIndex;
      const due = [];
      const stillPending = [];
      for (const c of this.state.pendingConsequences) {
        if (dayIndex >= c.dueDay) due.push(c);
        else stillPending.push(c);
      }
      this.state.pendingConsequences = stillPending;
      for (const item of due) {
        this.state.resolvedConsequences.push({ ...item, resolvedDay: dayIndex });
        if (item.rewardKind === 'house_mark' && item.houseId) {
          const mark = {
            houseId: item.houseId,
            x: item.x,
            z: item.z,
            familyName: item.familyName || 'Familia del barrio',
            note: item.note || item.message,
            lit: true,
            kind: item.kind,
            createdDay: dayIndex
          };
          this.state.worldMarks[item.houseId] = mark;
          this.onWorldMarkAdded({ type: 'house_mark', mark });
        } else if (item.rewardKind === 'song' && item.song) {
          this.learnSong(item.song);
        } else if (item.rewardKind === 'key' && item.keyId) {
          this.grantKey(item.keyId, item.keyLabel || 'Llave antigua del valle');
        } else if (item.rewardKind === 'memory' && item.memoryId) {
          this.unlockMemoryFragment(item.memoryId, item.memoryText || item.message, false);
        }
        this.onToast(item.title, item.message);
      }

      // Regalo emocional de Miztli en mañanas posteriores (pista/recuerdo, no dinero)
      if (dayIndex > 0 && this.state.miztliMood !== 'asustado' && dayIndex - (this.state.miztliLastGiftDay || -1) >= 2) {
        this.state.miztliLastGiftDay = dayIndex;
        const unvisited = MEMORY_HOUSES_12.find((m) => !this.state.visitedHouseMemories.includes(m.index)) || MEMORY_HOUSES_12[0];
        this.unlockMemoryFragment(
          'miztli_gift_' + unvisited.index,
          `Regalo de Miztli: una astilla del objeto "${unvisited.anchorName}" de la ${unvisited.name}.`,
          false
        );
        this.onMiztliSpeak(`Buenos días. Dejé frente a ti una pista de "${unvisited.name}" (${unvisited.anchorName}). Entra a escucharla cuando puedas.`);
      }
      this.save();
    }

    // 3) Ritual de Noche + Miztli perdida en el Valle de la Muerte (rescate sensorial)
    const isNight = dayTime < 0.20 || dayTime >= 0.80;
    if (isNight && dayIndex > this.state.lastDuskDay) {
      this.state.lastDuskDay = dayIndex;
      const canLose = !this.state.miztliSecretRevealed && !this.state.miztliLostInValley && dayIndex >= 1
        && (this.state.visitedHouseMemories.length >= 2 || (this.state.discoveredMemories.length >= 2 && (this.state.miztliMinorRescues || 0) === 0));
      if (canLose) {
        this.state.miztliLostInValley = true;
        this.state.miztliValleyPos = ctx.valleyPoint || { x: -420, z: 360 };
        this.onMiztliSpeak('Oí un reloj latiendo en el Valle de la Muerte… iré a escuchar. Búscame con tu linterna (L) y sigue mis maullidos en la zona morada del mapa.');
      } else if (dayIndex > 0) {
        this.onToast('🌙 Ritual de la Noche', 'Las linternas despiertan: las mascotas perdidas buscan voz y el Observatorio lee el pasado en las estrellas.');
      }
      this.save();
    }

    // 4) Ritual de Estación
    if (season && season !== this.state.lastSeasonAnnounced) {
      const prev = this.state.lastSeasonAnnounced;
      this.state.lastSeasonAnnounced = season;
      this.save();
      const rit = SEASON_RITUALS[season];
      if (prev !== null && rit) {
        this.onToast(`${rit.icon} ${rit.title}`, rit.desc);
        this.onMiztliSpeak(rit.miztliLine);
      }
    }
  }

  // ---------------- Modal de Crónica Viva: MAPA EMOCIONAL VISUAL DE 5 NODOS ----------------
  _ensureModal() {
    if (this._modal || typeof document === 'undefined') return this._modal;
    const modal = document.createElement('div');
    modal.id = 'hikland-soul-modal';
    modal.className = 'hk-soul-modal hidden';
    modal.innerHTML = `<div class="hk-soul-panel">
      <div class="hk-soul-head">
        <div>
          <small>MAPA EMOCIONAL · ${PHENOMENON_NAME.toUpperCase()}</small>
          <h2>${CAMPAIGN_TITLE}</h2>
        </div>
        <span class="hk-soul-badge" id="hk-soul-prologue-pill">Sol 06:55 · En curso</span>
        <span class="hk-soul-mood" id="hk-soul-mood-pill">Miztli · Curioso</span>
        <button type="button" class="hk-soul-close" id="hk-soul-close" aria-label="Cerrar">×</button>
      </div>
      <div class="hk-soul-body" id="hk-soul-body"></div>
    </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });
    modal.querySelector('#hk-soul-close').addEventListener('click', () => this.closeModal());
    document.body.appendChild(modal);
    this._modal = modal;
    return modal;
  }

  openModal(nodeId = 'miztli') {
    const modal = this._ensureModal();
    if (!modal) return;
    this.opened = true;
    this._activeNode = nodeId || 'miztli';
    modal.classList.remove('hidden');
    this.renderModal(this._activeNode);
  }

  closeModal() {
    if (!this._modal) return;
    this._modal.classList.add('hidden');
    this.opened = false;
    this.onClose();
  }

  _renderNodeDetail(nodeId) {
    const mood = this.state.miztliMood || 'curioso';
    const season = SEASON_RITUALS[this.getSeason()] || SEASON_RITUALS.spring;
    const visitedCount = this.state.visitedHouseMemories.length;
    const layer = this.state.miztliRevealLayer || 1;
    const sunStatus = this.state.prologueNoticedSun
      ? 'Notaste el sol detenido (06:55): Sí ✓'
      : (this.state.prologueMissed ? 'Notaste el sol detenido (06:55): No ✗ (el sol se movió sin que lo vieras)' : 'El sol sigue detenido a las 06:55… mira arriba o revisa un reloj.');

    if (nodeId === 'houses') {
      return `
        <div class="hk-soul-detail-head">
          <h3>🏠 12 Casas-Memoria (${visitedCount}/12)</h3>
          <span class="hk-soul-badge ${visitedCount >= 12 ? 'ok' : ''}">${visitedCount >= 12 ? 'Villa Hikland desbloqueada ✓' : 'Desbloquea Villa Hikland'}</span>
        </div>
        <div class="hk-soul-quote">
          Las 12 Casas-Memoria guardan el reloj detenido a las <b>${FROZEN_CLOCK_TIME}</b> y un objeto-ancla. Las demás casas del mundo son casas comunes de comercio.
        </div>
        <div class="hk-soul-mini-list">
          ${MEMORY_HOUSES_12.map((m) => {
            const found = this.state.visitedHouseMemories.includes(m.index);
            return `<div class="hk-soul-item ${found ? 'found' : ''}">
              <small>CASA ${m.index}/12 · ${esc(m.family)} · ${found ? 'ESCUCHADA ✓' : 'PENDIENTE'}</small>
              <b>${esc(m.name)}</b><br>
              ${found ? `${esc(m.oneLine)}<br><span style="color:#ffd166;">✦ ${esc(m.anchorName)}: ${esc(m.fragment)}</span>` : 'Entra a casas del mundo con E para descubrir su historia.'}
            </div>`;
          }).join('')}
        </div>`;
    }

    if (nodeId === 'echoes') {
      const pending = this.state.pendingConsequences;
      const resolved = this.state.resolvedConsequences;
      const marks = Object.values(this.state.worldMarks || {});
      const photos = Object.keys(this.state.housePhotos || {}).length;
      const songs = this.state.learnedSongs || [];
      const keys = this.state.unlockedKeys || [];
      return `
        <div class="hk-soul-detail-head">
          <h3>⏳ Ecos, Huellas y Recuerdos</h3>
          <span class="hk-soul-badge">${marks.length} huellas · ${photos} fotos en ventanas</span>
        </div>
        <div class="hk-soul-quote">
          El mundo devuelve <b>memoria, faroles en las puertas, canciones y llaves</b> (no monedas) 2–3 días después de tus actos.
        </div>
        <div class="hk-soul-mini-list">
          ${songs.map((s) => `<div class="hk-soul-item found"><small>🎵 CANCIÓN APRENDIDA</small><b>${esc(s.title)}</b> — ${esc(s.desc)}</div>`).join('')}
          ${keys.map((k) => `<div class="hk-soul-item found"><small>🗝️ LLAVE DE MEMORIA</small><b>${esc(k.label)}</b></div>`).join('')}
          ${marks.map((mk) => `<div class="hk-soul-item found"><small>🏮 HUELLA FÍSICA EN EL BARRIO</small><b>${esc(mk.familyName)}</b> — ${esc(mk.note)}</div>`).join('')}
          ${pending.map((e) => `<div class="hk-soul-item"><small>⏳ EN CAMINO · DÍA ${e.dueDay + 1}</small><b>${esc(e.title)}</b></div>`).join('')}
          ${!songs.length && !keys.length && !marks.length && !pending.length && !resolved.length
            ? '<div class="hk-soul-item">Vende casas con mascotas, toca música en la plaza o cuelga una fotografía en una ventana para dejar tu huella.</div>'
            : ''}
        </div>`;
    }

    if (nodeId === 'rituals') {
      const constCount = Number(this.getConstellationsCount()) || 0;
      return `
        <div class="hk-soul-detail-head">
          <h3>${season.icon} Rituales y Archivo del Cielo</h3>
          <span class="hk-soul-badge">${constCount}/7 Constelaciones</span>
        </div>
        <div class="hk-soul-quote">
          <b>${esc(season.title)}:</b> ${esc(season.desc)}<br>
          <i>Miztli: "${esc(season.miztliLine)}"</i>
        </div>
        <div class="hk-soul-mini-list">
          ${Object.values(SEASON_RITUALS).map((r) => `<div class="hk-soul-item ${r.key === season.key ? 'found' : ''}">
            <small>${r.icon} ${r.key.toUpperCase()}</small><b>${esc(r.title)}</b><br>${esc(r.desc)}
          </div>`).join('')}
        </div>`;
    }

    if (nodeId === 'nahuales') {
      return `
        <div class="hk-soul-detail-head">
          <h3>🐺 Los Tres Nahuales (Vínculos)</h3>
          <span class="hk-soul-badge">Transformarse en público deja huella</span>
        </div>
        <div class="hk-soul-quote">
          Cada forma nahual es una relación viva con Hikland. Sofía Almaraz y los vecinos reaccionan distinto según la piel que lleves.
        </div>
        <div class="hk-soul-mini-list">
          ${Object.entries(NAHUAL_FACTION_LORE).map(([k, n]) => `<div class="hk-soul-item">
            <small>NAHUAL ${k.toUpperCase()} · ${esc(n.bond)}</small>
            ${esc(n.whisper)}
          </div>`).join('')}
        </div>`;
    }

    // Nodo principal: Miztli + Prólogo + Últimas 5 acciones
    const actions = this.state.recentActions;
    const frags = this.state.discoveredMemories;
    const pulse = this.evaluateWorldPulse();
    const layerText = layer >= 3
      ? 'Capa 3/3 · Revelado: Miztli nació a las 06:55 como fragmento vivo del tiempo que falta.'
      : (layer === 2
        ? 'Capa 2/3 · Casiopea: Escapó de una bóveda hace 1.000 años llevando un minuto vivo.'
        : 'Capa 1/3 · Prólogo: Miztli observa el cielo y no explica su pasado.');
    return `
      <div class="hk-soul-detail-head">
        <h3>🐱 Miztli y Pulso del Tiempo (${pulse.clock})</h3>
        <span class="hk-soul-badge ${pulse.dawnRestored ? 'ok' : ''}">${pulse.dawnRestored ? '07:00 · Nuevo Amanecer ✓' : `${pulse.minutes}/5 min devueltos`}</span>
      </div>
      <div class="hk-soul-quote">
        <b>${esc(sunStatus)}</b><br>
        <span>${esc(layerText)}</span>
      </div>
      ${this.state.miztliLostInValley && this.state.miztliValleyPos ? `
        <button type="button" class="hk-soul-action-btn" id="hk-soul-mark-miztli">🔦 Zona de Miztli en el Valle (usa linterna L + oído)</button>
      ` : ''}
      <div class="hk-soul-mini-list">
        <div class="hk-soul-item ${pulse.dawnRestored ? 'found' : ''}">
          <small>🕰️ PULSO DEL TIEMPO (06:55 → 07:00 · INTEGRA ECONOMÍA, TERRITORIOS, SOCIEDAD Y ALMA)</small>
          ${pulse.milestones.map((m) => `${m.done ? '✅' : '⬜'} <b>${esc(m.title)}</b> — <span style="opacity:.82;">${esc(m.requirement)}</span>`).join('<br>')}
        </div>
        <div class="hk-soul-item">
          <small>ÚLTIMAS 5 ACCIONES QUE MIZTLI RECUERDA (${mood.toUpperCase()})</small>
          ${actions.length ? actions.slice().reverse().map((a) => `• ${esc(a.label)} <span style="opacity:.6;">(Día ${a.day + 1})</span>`).join('<br>') : 'Miztli observa en silencio esperando tu primer paso.'}
        </div>
        <div class="hk-soul-item found">
          <small>FRAGMENTOS REUNIDOS (${frags.length})</small>
          ${frags.length ? frags.slice(-5).reverse().map((f) => `✦ ${esc(f.text)}`).join('<br>') : 'Mira el cielo, habla con Sofía Almaraz en la plaza o entra a una Casa-Memoria.'}
        </div>
      </div>`;
  }

  renderModal(activeNode = 'miztli') {
    if (!this._modal) return;
    this._activeNode = activeNode || 'miztli';
    const mood = this.state.miztliMood || 'curioso';
    const moodLabels = { curioso: '🐱 Miztli · Curioso', carinoso: '💛 Miztli · Cariñoso', asustado: '🌙 Miztli · Asustado' };
    const pill = this._modal.querySelector('#hk-soul-mood-pill');
    if (pill) {
      pill.textContent = moodLabels[mood] || moodLabels.curioso;
      pill.className = 'hk-soul-mood ' + mood;
    }
    const proPill = this._modal.querySelector('#hk-soul-prologue-pill');
    if (proPill) {
      if (this.state.prologueNoticedSun) {
        proPill.textContent = 'Sol 06:55: Notado ✓';
        proPill.className = 'hk-soul-badge ok';
      } else if (this.state.prologueMissed) {
        proPill.textContent = 'Sol 06:55: Inadvertido ✗';
        proPill.className = 'hk-soul-badge missed';
      } else {
        proPill.textContent = 'Sol 06:55: Detenido…';
        proPill.className = 'hk-soul-badge';
      }
    }

    const body = this._modal.querySelector('#hk-soul-body');
    const visitedCount = this.state.visitedHouseMemories.length;
    const echoesTotal = Object.keys(this.state.worldMarks || {}).length + (this.state.learnedSongs || []).length + (this.state.unlockedKeys || []).length + Object.keys(this.state.housePhotos || {}).length;
    const constCount = Number(this.getConstellationsCount()) || 0;
    const nahualCount = this.state.discoveredMemories.filter((m) => String(m.id).startsWith('nahual_')).length;

    // 5 nodos en pentágono alrededor del núcleo central 06:55
    const nodes = [
      { id: 'miztli',   x: 50, y: 15, ico: '🐱', title: 'Miztli',   sub: `Capa ${this.state.miztliRevealLayer || 1}/3`, lit: (this.state.miztliRevealLayer || 1) >= 2 || this.state.prologueNoticedSun },
      { id: 'houses',   x: 84, y: 40, ico: '🏠', title: 'Casas',    sub: `${visitedCount}/12`, lit: visitedCount > 0 },
      { id: 'echoes',   x: 72, y: 82, ico: '⏳', title: 'Ecos',     sub: `${echoesTotal} huellas`, lit: echoesTotal > 0 },
      { id: 'rituals',  x: 28, y: 82, ico: '✦',  title: 'Rituales', sub: `${constCount}/7 cielo`, lit: constCount > 0 },
      { id: 'nahuales', x: 16, y: 40, ico: '🐺', title: 'Nahuales', sub: `${nahualCount}/3 lazos`, lit: nahualCount > 0 }
    ];

    const svgLines = nodes.map((n) => `
      <line x1="50%" y1="50%" x2="${n.x}%" y2="${n.y}%"
        stroke="${n.id === this._activeNode ? '#ffd166' : (n.lit ? 'rgba(125,255,174,0.45)' : 'rgba(142,172,220,0.22)')}"
        stroke-width="${n.id === this._activeNode ? '2.5' : '1.4'}"
        stroke-dasharray="${n.lit ? '' : '4 4'}" />
    `).join('');

    const nodesHtml = nodes.map((n) => `
      <button type="button" class="hk-soul-node ${n.lit ? 'lit' : ''} ${n.id === this._activeNode ? 'active' : ''}"
        style="left:${n.x}%;top:${n.y}%;" data-soul-node="${n.id}">
        <span class="n-ico">${n.ico}</span>
        <b>${n.title}</b>
        <small>${n.sub}</small>
      </button>
    `).join('');

    body.innerHTML = `
      <div class="hk-soul-map-wrap">
        <svg class="hk-soul-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          <circle cx="50" cy="50" r="35" fill="none" stroke="rgba(255,209,102,0.14)" stroke-width="0.6" stroke-dasharray="2 2"/>
          ${svgLines}
        </svg>
        <div class="hk-soul-core" style="${this.state.dawnRestored ? 'border-color:#7dffae;box-shadow:0 0 32px rgba(125,255,174,.45);' : ''}">
          <b style="${this.state.dawnRestored ? 'color:#7dffae;' : ''}">${this.getWorldClockTime()}</b>
          <small>${this.state.dawnRestored ? 'AMANECER' : 'HOVER / CLIC'}</small>
        </div>
        ${nodesHtml}
      </div>
      <div class="hk-soul-detail" id="hk-soul-detail">${this._renderNodeDetail(this._activeNode)}</div>
    `;

    const bindDetail = () => {
      const markBtn = body.querySelector('#hk-soul-mark-miztli');
      if (markBtn && this.state.miztliValleyPos) {
        markBtn.addEventListener('click', () => {
          // Marca el centro aproximado de la zona (no punto exacto, para el ritual con linterna!)
          this.onNavigate(this.state.miztliValleyPos.x + 12, this.state.miztliValleyPos.z - 10, 'Zona de Miztli (Valle)');
          this.closeModal();
        });
      }
    };
    bindDetail();

    const selectNode = (id) => {
      if (!id || id === this._activeNode) return;
      this._activeNode = id;
      body.querySelectorAll('[data-soul-node]').forEach((el) => {
        el.classList.toggle('active', el.dataset.soulNode === id);
      });
      const det = body.querySelector('#hk-soul-detail');
      if (det) det.innerHTML = this._renderNodeDetail(id);
      bindDetail();
    };

    body.querySelectorAll('[data-soul-node]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => selectNode(btn.dataset.soulNode));
      btn.addEventListener('click', () => selectNode(btn.dataset.soulNode));
    });
  }

  dispose() {
    if (this._modal && this._modal.parentNode) this._modal.parentNode.removeChild(this._modal);
    this._modal = null;
  }
}
