// dialogue.js - Dialogos pseudo-IA offline, flags persistentes y pistas.

const CLUES = {
  apagon_plaza: { title: 'Apagon en la plaza', text: 'La torre roja se apago antes que el resto de la ciudad.' },
  ruta_mecanico: { title: 'Ruta al mecanico', text: 'El mecanico vive en la aldea al oeste de la torre roja.' },
  pieza_generador: { title: 'Pieza del generador', text: 'Falta una pieza del generador escondida en la cueva de la montana partida.' },
  cueva_montana: { title: 'Cueva de la montana', text: 'La entrada esta en la ladera de la montana partida.' },
  tuneles_montana: { title: 'Tuneles de la montana', text: 'Los tuneles conectan con la base de la torre roja.' },
  luces_bajo_agua: { title: 'Luces bajo el agua', text: 'El pescador vio luces bajo el agua cerca de la montana.' },
  sala_fondo: { title: 'Sala del fondo', text: 'La pieza esta en la sala del fondo de la cueva, junto al agua.' },
  papa_minero: { title: 'El padre minero', text: 'La nina espera a su padre, perdido en la cueva.' },
  transmisor_torre: { title: 'Transmisor invertido', text: 'La torre roja emite una senal invertida que alimenta los tuneles.' },
  auto_rojo: { title: 'Auto rojo', text: 'Un auto rojo subio a la montana y no volvio a bajar.' },
  verdad_torre: { title: 'La verdad de la torre', text: 'Apagar el transmisor detiene el agua, pero alguien debe sostener la reja.' },
  astro_sol: { title: 'El sol y la noche (kiliwa)', text: 'Los kiliwa cuentan que el día y la noche se turnan para que el cielo nunca se quede sin testigo.' },
  astro_via_lactea: { title: 'El espinazo del cielo (kumiai)', text: 'Hat-tat-kurr es la columna de polvo blanco que sostiene la memoria; se dibuja en la tierra para recordar sus huesos.' },
  astro_pleyades: { title: 'Las seis risas (kumiai y pai pai)', text: 'Hatca son seis muchachas que ríen juntas; Amu, el carnero celoso, las persigue por el cielo sin alcanzarlas.' },
  astro_chaup: { title: 'Chaup, la chispa que cae (kumiai)', text: 'Chaup es el fuego que cruza el cielo; su historia recuerda que lo que cae también puede iluminar.' },
  astro_venus: { title: 'El lucero perezoso (kumiai y mexica)', text: 'Kwellyap miwan llega tarde y se va temprano; su ciclo de ocho años enseña paciencia.' },
  astro_orion: { title: 'Amu, el carnero de tres piedras (kumiai y pai pai)', text: 'En el cinturón de Orión los kumiai ven a Amu, el carnero que persigue a las seis risas.' },
  astro_luna: { title: 'La cara rota de la luna (mexica)', text: 'Coyolxauhqui fue desmembrada; su cabeza quedó en el cielo y sus pedazos brillan sobre el agua.' },
  astro_eclipse: { title: 'El sol devorado (mexica)', text: 'Durante el eclipse, las Tzitzimimeh, estrellas oscuras, bajan a probar el mundo; la luz vuelve cuando alguien la sostiene.' },
  astro_escorpio: { title: 'Shuluk, el arquero de lluvia (kumiai)', text: 'Shuluk es el muchacho con arco que hiende el cielo; su cola marca el solsticio de verano.' },
  astro_draco: { title: 'Awi, la serpiente del norte (kumiai)', text: 'Awi es la serpiente de cascabel que se enrosca alrededor del norte; no muerde, pero avisa.' },
  astro_spica: { title: 'Sair, el buitre de las hojas (kumiai)', text: 'Sair es la estrella del buitre, asociada a Spica; cuando pasa, las hojas cambian de color.' },
  astro_sipa: { title: 'Sipa y la primera gente (kukapa)', text: 'Los kukapa cuentan que Sipa y su hermano Komat dieron forma a la primera gente bajo un gran techo de cielo.' }
};

const ACTION_LABELS = {
  stole_car: 'acabas de subir a un auto ajeno',
  shot_fired: 'hiciste un disparo hace poco',
  weapon_drawn: 'llevas el arma desenfundada',
  entered_cave: 'sales de una cueva',
  drove_fast: 'llegaste conduciendo rapido',
  none: 'no has hecho nada raro'
};

export class DialogueEngine {
  constructor(seedHash, opts = {}) {
    this.seedHash = seedHash;
    this.story = null;
    this.flags = {};
    this.clues = {};
    this.storageKey = 'hikland_sandbox_' + (opts.storageId || seedHash);
    this.storyUrl = opts.storyUrl || './content/story.json';
    this.storyData = opts.storyData || null;
    this._npcPersonas = new Map();
    this._usedAmbientOpeners = new Set();
    this.load();
  }

  async loadStory() {
    if (this.storyData) {
      this.story = Array.isArray(this.storyData)
        ? { nodes: this.storyData }
        : (Array.isArray(this.storyData.nodes) ? this.storyData : { nodes: [] });
      return this.story;
    }
    const res = await fetch(this.storyUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar story.json');
    this.story = await res.json();
    return this.story;
  }

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const data = JSON.parse(raw);
        this.flags = data.flags || {};
        this.clues = data.clues || {};
      }
    } catch (e) {
      this.flags = {};
      this.clues = {};
    }
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({ flags: this.flags, clues: this.clues }));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  setFlag(name, value = true) {
    this.flags[name] = { value, ts: Date.now() };
    this.save();
  }

  hasFlag(name) {
    const f = this.flags[name];
    return !!(f && f.value);
  }

  addClue(id) {
    if (!id || this.clues[id]) return false;
    const def = CLUES[id] || { title: id, text: '' };
    this.clues[id] = { id, title: def.title, text: def.text, ts: Date.now() };
    this.save();
    return true;
  }

  getClueList() {
    return Object.values(this.clues).sort((a, b) => a.ts - b.ts);
  }

  getFlags() {
    return Object.entries(this.flags).filter(([, v]) => v && v.value).map(([k]) => k);
  }

  getNode(id) {
    if (!this.story) return null;
    return (this.story.nodes || []).find(n => n.id === id) || null;
  }

  conditionsMet(node) {
    const c = node.conditions || {};
    if (c.requireFlags && !c.requireFlags.every(f => this.hasFlag(f))) return false;
    if (c.notFlags && c.notFlags.some(f => this.hasFlag(f))) return false;
    if (c.anyFlags && !c.anyFlags.some(f => this.hasFlag(f))) return false;
    return true;
  }

  context(app, extra = {}) {
    const lastAction = app.lastAction || 'none';
    const actionText = ACTION_LABELS[lastAction] || lastAction;
    return Object.assign({
      player: app.playerName || 'viajero',
      zone: app.currentZone || 'ciudad',
      timeOfDay: app.timeOfDayLabel || 'dia',
      lastAction,
      lastActionText: actionText,
      hasWeapon: app.hasWeapon ? 'arma en mano' : 'sin arma',
      stoleCar: app.stoleCarRecently ? 'si' : 'no',
      driving: app.driving ? 'si' : 'no',
      clueCount: this.getClueList().length
    }, extra);
  }

  render(text, ctx) {
    if (!text) return '';
    return String(text).replace(/\{([^}]+)\}/g, (m, key) => {
      const k = key.trim();
      if (k === 'player') return ctx.player;
      if (k.startsWith('context.')) {
        const v = ctx[k.slice(8)];
        return v !== undefined && v !== null ? String(v) : m;
      }
      if (k.startsWith('flags.')) {
        const v = this.hasFlag(k.slice(6));
        return v ? 'si' : 'no';
      }
      return ctx[k] !== undefined ? String(ctx[k]) : m;
    });
  }

  buildConversation(node, ctx) {
    if (!node) return { turns: ['...'], locked: false, node: null };
    if (!this.conditionsMet(node)) {
      return {
        turns: ['Aun no tengo nada que decirte. Habla con mas gente primero.'],
        locked: true,
        node
      };
    }
    const done = this.hasFlag('done_' + node.id);
    if (done && node.repeat) {
      return { turns: [this.render(node.repeat, ctx)], locked: false, completed: true, node };
    }
    if (done && !node.repeat) {
      return { turns: [this.render(node.turns?.[node.turns.length - 1] || '...', ctx)], locked: false, completed: true, node };
    }
    return {
      turns: (node.turns || ['...']).map(t => this.render(t, ctx)),
      choices: (node.choices || []).map(c => ({ ...c, text: this.render(c.text, ctx) })),
      locked: false,
      completed: false,
      node
    };
  }

  completeNode(node) {
    if (!node) return;
    this.setFlag('done_' + node.id);
    const effects = node.effects || {};
    (effects.setFlags || []).forEach(f => this.setFlag(f));
    const newClues = [];
    (effects.addClues || []).forEach(c => { if (this.addClue(c)) newClues.push(c); });
    this.save();
    return newClues;
  }

  ambientConversation(role, ctx, npc = null) {
    const npcKey = npc
      ? String(npc.id || npc.storyId || npc.name || `${role}_${Math.round(npc.x || 0)}_${Math.round(npc.z || 0)}`)
      : `${role}_${Math.random().toString(36).slice(2, 8)}`;

    let persona = this._npcPersonas.get(npcKey);
    if (!persona) {
      const hash = (s) => {
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
          h ^= s.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return (h >>> 0);
      };
      const seed = hash(npcKey + '|' + String(this.seedHash || 'hk'));
      const greetings = [
        `¡Qué tal, ${ctx.player}! Qué ${ctx.timeOfDay} tan particular tenemos hoy.`,
        `Oye, ${ctx.player}... se te nota en los pasos que vienes de lejos.`,
        `Buen día, ${ctx.player}. Apenas me iba a tomar un café y apareces tú.`,
        `Ey, ${ctx.player}. Hacía rato que nadie se detenía a saludar por esta esquina.`,
        `Qué gusto verte, ${ctx.player}. El aire huele a aventura nueva.`,
        `¡Saludos, ${ctx.player}! Dicen que los curiosos siempre encuentran algo antes del anochecer.`,
        `Hola, ${ctx.player}. Estaba mirando cómo cambian las sombras de los edificios.`,
        `Buenas, ${ctx.player}. Si buscas historias, en cada cuadra hay una distinta.`,
        `Pasa, ${ctx.player}. Aquí el reloj avanza cuando la gente se atreve a mirar arriba.`,
        `Qué sorpresa, ${ctx.player}. ¿Vienes a explorar o solo a disfrutar el paisaje?`,
        `Eh, ${ctx.player}, cuida dónde pisas: a veces Miztli deja huellas brillantes por aquí.`,
        `¡Hola! Tú eres ${ctx.player}, ¿verdad? Tu nombre ya se escucha en la plaza.`
      ];
      const cityVoices = [
        'Trabajo contando los pasos entre la plaza y el puerto; siempre me sobran siete.',
        'Desde que las aves volvieron al malecón, hasta los motores suenan más tranquilos.',
        'Dicen que el Anillo del Principado guarda doce memorias, una por cada aldea.',
        'En el taller de la avenida me juran que la luz azul solo despierta con hechos reales.',
        'Si alguna vez pierdes el rumbo, sube a una colina: desde arriba todo encaja.',
        'Los panaderos de la esquina dicen que el olor a canela trae buena suerte al viajero.',
        'Me gusta coleccionar postales viejas de antes de que el cielo se quedara quieto.',
        'Un músico callejero tocó tres notas ayer y todas las palomas volaron en círculo.',
        'A veces los semáforos cambian aunque no pase nadie, como si esperaran un recuerdo.',
        'Entre las tiendas de ropa guardan bocetos antiguos de los trajes del principado.',
        'El viento trae sal desde Ensenarua y tierra seca desde el cerro; qué mezcla tan viva.',
        'Yo creo que las estrellas de Espiga nos están saludando desde allá arriba.'
      ];
      const villageVoices = [
        'Aquí cuidamos los senderos de piedra; cada curva tiene el nombre de alguien.',
        'Las seis risas del cielo se esconden de un carnero celoso cuando cae la noche.',
        'Ayer una liebre se detuvo a escuchar cómo cantaba el arroyo durante cinco minutos.',
        'En el mirador el viento viene de dos lados: húmedo del mar y tibio de la sierra.',
        'Si llevas linterna por la sombra, los grillos te siguen como si fueras faro.',
        'Las hojas secas del camino cuentan qué tan rápido pasó el último explorador.',
        'La gente de la aldea deja agua limpia en las esquinas para los perros y los gatos.',
        'Antes de dormir siempre saludo al horizonte; es una costumbre de mis abuelos.',
        'Una chispa que cayó en la montaña dejó piedras de colores que aún brillan de noche.',
        'Si ves a un zorro o a un águila, mejor tómales una foto en silencio; se asustan rápido.',
        'Los árboles más viejos de la ladera crecieron antes de que existiera el camino.',
        'Aquí medimos el día por el color de las nubes y no por el reloj de pared.'
      ];
      const closingHooks = [
        'Pregunta en el zoológico por las especies que llegaron de lejos.',
        'Cuando puedas, date una vuelta por el malecón de Ensenarua al atardecer.',
        'En Golems de la Unión se cuenta la historia del exoesqueleto partido.',
        'Si encuentras una mascota perdida, llévala a tu loft; te va a alegrar la casa.',
        'Prueba deslizarte por las pendientes del cerro cuando tengas impulso.',
        'Un buen explorador escucha el viento antes de sacar el mapa.'
      ];

      const openersPool = greetings.filter((_, i) => !this._usedAmbientOpeners.has(i));
      const pickedIdx = openersPool.length
        ? greetings.indexOf(openersPool[seed % openersPool.length])
        : (seed % greetings.length);
      this._usedAmbientOpeners.add(pickedIdx);
      if (this._usedAmbientOpeners.size >= greetings.length) this._usedAmbientOpeners.clear();

      const voices = role === 'ambient_village' ? villageVoices : cityVoices;
      persona = {
        openerIdx: pickedIdx,
        voiceIdx: (seed >>> 4) % voices.length,
        hookIdx: (seed >>> 8) % closingHooks.length,
        role,
        seed
      };
      this._npcPersonas.set(npcKey, persona);
      persona._opener = greetings[persona.openerIdx];
      persona._voice = voices[persona.voiceIdx];
      persona._hook = closingHooks[persona.hookIdx];
    }

    const lines = [persona._opener];
    if (ctx.lastAction === 'stole_car') {
      lines.push('Por cierto, ese motor sonó fuerte hace un momento... ojalá sea prestado.');
    } else if (ctx.hasWeapon === 'arma en mano') {
      lines.push('Guarda eso un segundo; aquí la gente habla más si no se siente apuntada.');
    } else {
      lines.push(persona._voice);
    }
    lines.push(persona._hook);
    return { turns: lines, locked: false, node: null };
  }

  nextAmbientTopic(ctx, npc = null) {
    const topics = [
      'El viento del Pacífico trae noticias de Ensenarua: dicen que La Bufadora rugió más fuerte esta mañana.',
      'En Golems de la Unión, el Tren Ligero sigue cruzando sobre Ávila Camacho mientras los vecinos saltan en la Cuadra de Papeles.',
      'Si alguna vez ves a Miztli dejando huellas azules en el suelo, síguela sin dudarlo.',
      'Dicen que el Anillo del Principado algún día nos llevará hacia las dos estrellas de Espiga.',
      'En el Zoológico de la Abundancia cada animal tiene una historia de su lugar real en el mundo.',
      'Me encanta caminar sin prisa cuando el sol pinta las fachadas de naranja y violeta.',
      'A veces un buen café en la esquina vale más que mil mapas.',
      'Los antiguos decían que el que fotografía una hoja aprende a mirar el bosque entero.',
      'Si tu exoesqueleto falla en pleno vuelo, recuerda que las cuatro aldeas pueden reconstruirlo.',
      'Cada calle de esta ciudad guarda un nombre que valió la pena recordar.'
    ];
    const seedStr = String((npc && (npc.id || npc.name)) || 'npc') + '|' + Math.floor(Math.random() * 10000);
    let h = 0;
    for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
    return topics[h % topics.length];
  }
}
