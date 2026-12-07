// tutorial.js - Guía interactiva opcional de controles y mecánicas.
const STORAGE_KEY = 'hikland_tutorial_v1';

export const TUTORIAL_STEPS = [
  { id: 'move', title: 'Moverse', text: 'Usa W A S D para caminar y el ratón para mirar. Shift corre, Espacio salta.' },
  { id: 'car', title: 'Conducir', text: 'Acércate a un vehículo y pulsa E para subir y conducir.' },
  { id: 'grapple', title: 'Usar el gancho', text: 'Mantén clic derecho para apuntar y pulsa E para engancharte.' },
  { id: 'photo', title: 'Tomar una foto', text: 'Pulsa P para entrar al modo foto y clic o Espacio para capturar.' },
  { id: 'gallery', title: 'Abrir la galería', text: 'Pulsa B para ver tus fotos y grabaciones de audio.' },
  { id: 'flashlight', title: 'Encender la linterna', text: 'Pulsa L para encenderla. La necesitas para rescatar mascotas.' },
  { id: 'pet', title: 'Rescatar una mascota', text: 'De noche, hazle una foto (P) para identificarla y luego apunta la linterna hasta atraparla.' },
  { id: 'shop', title: 'Entrar a una tienda', text: 'Acércate a un puesto con letrero y pulsa E: boticario, ilusionismo, aeronáutica, óptica, tecno o una cafetería de Luz.' },
  { id: 'flora', title: 'Recolectar flora', text: 'En bosques, montañas y desiertos crecen flores y hongos. Recógelos con E y véndelos en el boticario.' }
];

function defaultState() {
  return { version: 1, done: {}, skipped: false };
}

export class TutorialSystem {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return defaultState();
      const base = defaultState();
      const state = { ...base, ...raw };
      state.done = raw.done && typeof raw.done === 'object' ? raw.done : {};
      state.skipped = !!raw.skipped;
      return state;
    } catch (e) {
      return defaultState();
    }
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch (e) { /* noop */ }
  }

  isDone(id) {
    return !!this.state.done[id];
  }

  complete(id) {
    if (!id || this.isDone(id)) return false;
    if (!TUTORIAL_STEPS.some((step) => step.id === id)) return false;
    this.state.done[id] = true;
    this.save();
    return true;
  }

  skip() {
    this.state.skipped = true;
    this.save();
  }

  reset() {
    this.state = defaultState();
    this.save();
  }

  get progressCount() {
    return TUTORIAL_STEPS.filter((step) => this.isDone(step.id)).length;
  }

  get total() {
    return TUTORIAL_STEPS.length;
  }

  get allDone() {
    return this.progressCount >= TUTORIAL_STEPS.length;
  }

  get skipped() {
    return this.state.skipped;
  }

  currentStep() {
    return TUTORIAL_STEPS.find((step) => !this.isDone(step.id)) || null;
  }
}
