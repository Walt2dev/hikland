// loreMissions.js - Sistema de misiones cronológicas y Códice del lore (Año 3000).
// Estados: bloqueada | disponible | en_progreso | completada.

const DEFAULT_STORAGE = 'hikland_lore_progress_v1';

export class LoreMissions {
  constructor(opts = {}) {
    this.loreUrl = opts.loreUrl || './content/lore.json';
    this.booksUrl = opts.booksUrl || './content/lore_books.json';
    this.storageKey = opts.storageKey || DEFAULT_STORAGE;
    this.lore = null;
    this.books = null;
    this.booksById = new Map();
    this.progress = this.loadProgress();
    this.onChange = opts.onChange || (() => {});
  }

  loadProgress() {
    const base = { started: {}, completed: {}, books: {}, flags: {} };
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      return { ...base, ...(raw || {}), started: { ...base.started, ...((raw && raw.started) || {}) }, completed: { ...base.completed, ...((raw && raw.completed) || {}) }, books: { ...base.books, ...((raw && raw.books) || {}) }, flags: { ...base.flags, ...((raw && raw.flags) || {}) } };
    } catch (e) {
      return base;
    }
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.progress));
    } catch (e) { /* noop */ }
  }

  async load() {
    const [loreRes, booksRes] = await Promise.all([
      fetch(this.loreUrl, { cache: 'no-store' }),
      fetch(this.booksUrl, { cache: 'no-store' })
    ]);
    if (!loreRes.ok) throw new Error('No se pudo cargar lore.json');
    this.lore = await loreRes.json();
    if (booksRes.ok) {
      this.books = await booksRes.json();
      this.booksById = new Map((this.books.books || []).map(b => [b.id, b]));
    } else {
      this.books = { books: [] };
      this.booksById = new Map();
    }
    this.missionsById = new Map((this.lore.missions || []).map(m => [m.id, m]));
    this.npcsById = new Map((this.lore.npcs || []).map(n => [n.id, n]));
    this.placesById = new Map((this.lore.places || []).map(p => [p.id, p]));
    this.order = (this.lore.missions || []).map(m => m.id);
    return this;
  }

  // ---------- Misiones ----------
  mission(id) { return this.missionsById ? this.missionsById.get(id) : null; }
  missions() { return this.lore ? this.lore.missions || [] : []; }
  npc(id) { return this.npcsById ? this.npcsById.get(id) : null; }
  place(id) { return this.placesById ? this.placesById.get(id) : null; }

  status(id) {
    const m = this.mission(id);
    if (!m) return 'bloqueada';
    if (this.progress.completed[id]) return 'completada';
    if (this.progress.started[id]) return 'en_progreso';
    const prereq = Array.isArray(m.prereq) ? m.prereq : [];
    const ok = prereq.every(p => !!this.progress.completed[p]);
    return ok ? 'disponible' : 'bloqueada';
  }

  statusLabel(id) {
    return { bloqueada: 'Bloqueada', disponible: 'Disponible', en_progreso: 'En progreso', completada: 'Completada' }[this.status(id)];
  }

  available() {
    return this.missions().filter(m => this.status(m.id) === 'disponible');
  }

  inProgress() {
    return this.missions().filter(m => this.status(m.id) === 'en_progreso');
  }

  isCompleted(id) { return !!this.progress.completed[id]; }

  start(id) {
    const m = this.mission(id);
    if (!m || this.status(id) !== 'disponible') return null;
    this.progress.started[id] = Date.now();
    this.save();
    this.onChange({ type: 'start', mission: m });
    return m;
  }

  complete(id) {
    const m = this.mission(id);
    if (!m) return null;
    if (this.progress.completed[id]) return null;
    this.progress.completed[id] = Date.now();
    delete this.progress.started[id];
    const unlocked = [];
    for (const bookId of m.reward || []) {
      if (this.unlockBook(bookId)) unlocked.push(bookId);
    }
    for (const flag of m.flags || []) this.progress.flags[flag] = true;
    this.save();
    this.onChange({ type: 'complete', mission: m, unlocked });
    return { mission: m, unlocked };
  }

  // Primera mision en progreso o disponible (actos numericos antes que 'lado')
  currentMission() {
    const inProg = this.inProgress().sort((a, b) => this.order.indexOf(a.id) - this.order.indexOf(b.id));
    if (inProg.length) return inProg[0];
    const avail = this.available().sort((a, b) => this.order.indexOf(a.id) - this.order.indexOf(b.id));
    return avail[0] || null;
  }

  // Conversacion con un NPC del lore: inicia, completa o devuelve ambiente
  talk(npcId) {
    // 1) Mision completable aqui (entrega en otro NPC)
    const completes = this.inProgress().find(m => m.completeAtNpc === npcId);
    if (completes) {
      const lines = Array.isArray(completes.outro) ? completes.outro : ['...'];
      const res = this.complete(completes.id);
      return { mode: 'complete', mission: completes, lines, unlocked: res ? res.unlocked : [] };
    }
    // 2) Mision en progreso cuyo dador es este NPC
    const active = this.inProgress().find(m => m.giver === npcId);
    if (active) {
      const lines = Array.isArray(active.outro) ? active.outro : ['...'];
      const res = this.complete(active.id);
      return { mode: 'complete', mission: active, lines, unlocked: res ? res.unlocked : [] };
    }
    // 3) Mision disponible cuyo dador es este NPC
    const avail = this.available().find(m => m.giver === npcId);
    if (avail) {
      this.start(avail.id);
      return { mode: 'start', mission: avail, lines: Array.isArray(avail.intro) ? avail.intro : ['...'], unlocked: [] };
    }
    // 4) Ambiente
    const npc = this.npc(npcId);
    return {
      mode: 'ambient',
      mission: null,
      lines: npc && npc.description ? [`${npc.name}: ${npc.description}`, 'El Eterno Ahora respira contigo.'] : ['El Eterno Ahora respira contigo.'],
      unlocked: []
    };
  }

  // ---------- Libros / Codice ----------
  booksList() {
    const list = (this.books && this.books.books) || [];
    return list.map(b => {
      let state = 'locked';
      if (b.sealed) state = this.progress.books[b.id] ? 'unlocked' : 'sealed';
      else if (this.progress.books[b.id]) state = 'unlocked';
      return { ...b, state };
    });
  }

  book(id) {
    const b = this.booksById ? this.booksById.get(id) : null;
    if (!b) return null;
    const unlocked = !!this.progress.books[id];
    return { ...b, state: b.sealed ? (unlocked ? 'unlocked' : 'sealed') : (unlocked ? 'unlocked' : 'locked') };
  }

  hasBook(id) {
    const b = this.book(id);
    return !!(b && b.state === 'unlocked');
  }

  unlockBook(id) {
    const b = this.booksById ? this.booksById.get(id) : null;
    if (!b) return false;
    if (b.sealed) return false; // Archivo del Oraculo: aun no puede revelarse
    if (this.progress.books[id]) return false;
    this.progress.books[id] = Date.now();
    this.save();
    return true;
  }

  unlockedCount() {
    return Object.keys(this.progress.books).length;
  }

  totalBooks() {
    return ((this.books && this.books.books) || []).filter(b => !b.sealed).length;
  }

  reset() {
    this.progress = { started: {}, completed: {}, books: {}, flags: {} };
    this.save();
    this.onChange({ type: 'reset' });
  }
}
