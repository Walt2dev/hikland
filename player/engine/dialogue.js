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
  verdad_torre: { title: 'La verdad de la torre', text: 'Apagar el transmisor detiene el agua, pero alguien debe sostener la reja.' }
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

  ambientConversation(role, ctx) {
    const lines = [];
    if (role === 'ambient_city') {
      lines.push(`Buenas, ${ctx.player}. ${ctx.timeOfDay} en la ciudad y la torre sigue apagada.`);
      if (ctx.lastAction === 'stole_car') lines.push('Ese motor que traes... no me suena de fabrica.');
      else if (ctx.hasWeapon === 'arma en mano') lines.push('Guarda eso, aqui la gente se pone nerviosa.');
      else lines.push('Dicen que el mecanico del oeste sabe lo del generador.');
      lines.push('Si vas a las aldeas, no robes autos frente a los ancianos.');
      lines.push('La montana partida tiene una cueva. Yo no entraria sin luz.');
    } else if (role === 'ambient_village') {
      lines.push(`Hola, ${ctx.player}. ${ctx.timeOfDay} y el campo esta raro.`);
      if (ctx.stoleCar === 'si') lines.push('Escuche un auto ajeno bajar por el camino. Mejor no cuentes nada.');
      else lines.push('La tierra tiembla cuando la torre zumba.');
      lines.push('El anciano sabe de los tuneles. Preguntale con respeto.');
      lines.push('Si vas a la costa, el pescador vio luces en el agua.');
    } else {
      lines.push('...');
    }
    return { turns: lines, locked: false, node: null };
  }
}
