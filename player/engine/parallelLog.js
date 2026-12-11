// parallelLog.js - La Bitacora de Planes Paralelos.
// Hilos de mision abiertos simultaneos (Plan A/B/C/D), Sombra del Progreso,
// desvio de energia entre planes y Sinergia de Datos entre disciplinas.

const STORAGE_KEY = 'hikland_parallel_log_v1';

export const SYNERGY_MATRIX = [
  {
    id: 'botanica_astronomia',
    from: 'botanica',
    to: 'astronomia',
    title: 'Purificación Atmosférica',
    sourceLabel: 'Botánica (Ecología)',
    targetLabel: 'Astronomía (Cima)',
    summary: 'La bio-purificación disipa neblinas y tormentas ionosféricas en la cima del observatorio.',
    effect: 'Permite calibrar la lente astronómica sin ser expulsado por tormentas.'
  },
  {
    id: 'acustica_astronomia',
    from: 'acustica',
    to: 'astronomia',
    title: 'Estabilización Resonante',
    sourceLabel: 'Lutería (Acústica)',
    targetLabel: 'Torre y Astronomía',
    summary: 'Las ondas estacionarias contrarrestan vibraciones del viento y fracturan barreras armónicas.',
    effect: 'Rompe la Barrera Armónica de la Torre de San Uriel y estabiliza el telescopio.'
  },
  {
    id: 'optica_torre',
    from: 'optica',
    to: 'acustica',
    title: 'Refracción y Lectura de Grietas',
    sourceLabel: 'Ilusionismo y Óptica',
    targetLabel: 'Torre y Ecología',
    summary: 'La geometría óptica revela nodos invisibles, puntos de resonancia y bioluminiscencia nocturna.',
    effect: 'Duplica el alcance de lectura espectral y acelera el progreso paralelo.'
  }
];

function createDefaultPlans() {
  return [
    {
      id: 'plan_a',
      slot: 'PLAN A',
      kind: 'Misión Principal',
      title: 'Torre de San Uriel · Armonización del Sector',
      discipline: 'acustica',
      color: '#ffb45e',
      status: 'active', // active | shadow | blocked | completed
      progress: 12,
      shadowProgress: 12,
      blockedReason: '',
      unblockHint: 'Estudia Acústica en Lutería o reprograma tu exoesqueleto para superar la barrera armónica.',
      requiredSynergy: 'acustica_astronomia',
      requiredResistance: 'barrera_armonica',
      targetId: 'tower',
      fallbackCoords: { x: 172, z: 4, name: 'Torre de San Uriel' },
      steps: [
        { id: 'a1', label: 'Estudiar resonancia en Lutería o emitir Pulso Sónico (1)', done: false },
        { id: 'a2', label: 'Afrontar la Barrera Armónica del sector de la Torre', done: false },
        { id: 'a3', label: 'Fracturar la barrera con Pulso Sónico adaptado y entrar a la Torre', done: false }
      ]
    },
    {
      id: 'plan_b',
      slot: 'PLAN B',
      kind: 'Investigación Botánica',
      title: 'Ciencia Viva · Fotosíntesis y Adaptación',
      discipline: 'botanica',
      color: '#7ddc8a',
      status: 'shadow',
      progress: 8,
      shadowProgress: 8,
      blockedReason: '',
      unblockHint: '',
      requiredSynergy: null,
      requiredResistance: null,
      targetId: 'sacred_garden',
      fallbackCoords: { x: 0, z: -90, name: 'Jardín Sagrado (Flora)' },
      steps: [
        { id: 'b1', label: 'Escanear flora viva con el exoesqueleto (E / F cerca de plantas)', done: false },
        { id: 'b2', label: 'Registrar 2 especies y sus ciclos de fotosíntesis/nutrientes', done: false },
        { id: 'b3', label: 'Activar Cúpula de Bio-Purificación (3) y desbloquear sinergia climática', done: false }
      ]
    },
    {
      id: 'plan_c',
      slot: 'PLAN C',
      kind: 'Calibración Astronómica',
      title: 'Cima del Observatorio · Lente Celeste',
      discipline: 'astronomia',
      color: '#5ee7ff',
      status: 'shadow',
      progress: 5,
      shadowProgress: 5,
      blockedReason: '',
      unblockHint: 'Desvía energía a Botánica (Plan B) para Purificación Atmosférica o reprograma contra tormentas.',
      requiredSynergy: 'botanica_astronomia',
      requiredResistance: 'tormenta_ionosferica',
      targetId: 'observatory',
      fallbackCoords: { x: 70, z: -70, name: 'Observatorio de Hikland' },
      steps: [
        { id: 'c1', label: 'Llegar a la Cima Astronómica (Observatorio de Hikland)', done: false },
        { id: 'c2', label: 'Neutralizar tormenta atmosférica con Bio-Purificación o Firmware adaptado', done: false },
        { id: 'c3', label: 'Calibrar el telescopio (E) y descubrir una constelación', done: false }
      ]
    },
    {
      id: 'plan_d',
      slot: 'PLAN D',
      kind: 'Ilusionismo y Óptica',
      title: 'Percepción y Código · Ver lo Invisible',
      discipline: 'optica',
      color: '#c58bff',
      status: 'shadow',
      progress: 10,
      shadowProgress: 10,
      blockedReason: '',
      unblockHint: '',
      requiredSynergy: null,
      requiredResistance: null,
      targetId: 'shop_ilusionismo',
      fallbackCoords: { x: 62, z: 2, name: 'Casa de Ilusionismo' },
      steps: [
        { id: 'd1', label: 'Experimentar con luz o percepción en Ilusionismo u Óptica', done: false },
        { id: 'd2', label: 'Activar Lectura Espectral (2) para revelar nodos invisibles', done: false },
        { id: 'd3', label: 'Analizar un Nodo Espectral oculto en el mapa (E)', done: false }
      ]
    }
  ];
}

function defaultState() {
  return {
    version: 1,
    activePlanId: 'plan_a',
    divertedCount: 0,
    plans: createDefaultPlans(),
    synergyLog: []
  };
}

export class ParallelLogSystem {
  constructor(options = {}) {
    this.storageKey = options.storageKey || STORAGE_KEY;
    this.exo = options.exoskeleton || null;
    this.onChange = options.onChange || (() => {});
    this.onToast = options.onToast || (() => {});
    this.state = this.load();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.plans)) return defaultState();
      const defaults = createDefaultPlans();
      const byId = new Map(raw.plans.map((p) => [p.id, p]));
      const merged = defaults.map((def) => {
        const saved = byId.get(def.id);
        if (!saved) return def;
        const stepMap = new Map((saved.steps || []).map((s) => [s.id, !!s.done]));
        return {
          ...def,
          status: saved.status || def.status,
          progress: Number.isFinite(Number(saved.progress)) ? Number(saved.progress) : def.progress,
          shadowProgress: Number.isFinite(Number(saved.shadowProgress)) ? Number(saved.shadowProgress) : def.shadowProgress,
          blockedReason: saved.blockedReason || '',
          steps: def.steps.map((st) => ({ ...st, done: stepMap.has(st.id) ? stepMap.get(st.id) : st.done }))
        };
      });
      return {
        version: 1,
        activePlanId: typeof raw.activePlanId === 'string' ? raw.activePlanId : 'plan_a',
        divertedCount: Number(raw.divertedCount) || 0,
        plans: merged,
        synergyLog: Array.isArray(raw.synergyLog) ? raw.synergyLog.slice(-16) : []
      };
    } catch (e) {
      return defaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
    } catch (e) { /* noop */ }
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
      this.state = this.load();
      this.emit('restore');
    } catch (e) { /* noop */ }
  }

  emit(type, payload = {}) {
    if (typeof this.onChange === 'function') {
      try { this.onChange({ type, state: this.state, ...payload }); } catch (e) { /* noop */ }
    }
  }

  plans() {
    return this.state.plans;
  }

  getPlan(id) {
    return this.state.plans.find((p) => p.id === id) || null;
  }

  activePlan() {
    return this.getPlan(this.state.activePlanId) || this.state.plans[0];
  }

  // Desviar energia / atencion a otro plan paralelo conservando la Sombra del Progreso del anterior
  divertTo(planId, silent = false) {
    const target = this.getPlan(planId);
    if (!target) return null;
    const prev = this.activePlan();
    if (prev && prev.id !== target.id && prev.status === 'active') {
      prev.status = 'shadow';
      prev.shadowProgress = Math.max(prev.shadowProgress || 0, prev.progress || 0);
    }
    this.state.activePlanId = target.id;
    if (target.status === 'shadow') target.status = 'active';
    this.state.divertedCount = (this.state.divertedCount || 0) + 1;
    this.save();
    if (!silent) {
      this.onToast('Energía desviada · ' + target.slot, `Foco paralelo en "${target.title}". El progreso previo se mantiene en sombra.`);
    }
    this.emit('divert', { from: prev ? prev.id : null, to: target.id });
    return target;
  }

  markBlocked(planId, reason, hint = '') {
    const plan = this.getPlan(planId);
    if (!plan || plan.status === 'completed') return null;
    plan.status = 'blocked';
    plan.blockedReason = reason || 'Imprevisto en el sector.';
    if (hint) plan.unblockHint = hint;
    plan.shadowProgress = Math.max(plan.shadowProgress || 0, plan.progress || 0);
    this.save();
    this.emit('blocked', { plan });
    return plan;
  }

  unblockPlan(planId, sourceNote = '') {
    const plan = this.getPlan(planId);
    if (!plan || plan.status !== 'blocked') return false;
    plan.status = this.state.activePlanId === plan.id ? 'active' : 'shadow';
    plan.blockedReason = '';
    if (sourceNote) {
      this.state.synergyLog.push({ at: Date.now(), text: `${plan.slot} desbloqueado: ${sourceNote}` });
      if (this.state.synergyLog.length > 16) this.state.synergyLog.shift();
    }
    this.save();
    this.onToast('Camino desbloqueado', `${plan.slot} (${plan.kind}) ya es superable gracias a tu adaptación.`);
    this.emit('unblocked', { plan, sourceNote });
    return true;
  }

  completeStep(planId, stepId, note = '') {
    const plan = this.getPlan(planId);
    if (!plan) return false;
    const step = plan.steps.find((s) => s.id === stepId);
    if (!step || step.done) return false;
    step.done = true;
    const doneCount = plan.steps.filter((s) => s.done).length;
    plan.progress = Math.round((doneCount / plan.steps.length) * 100);
    plan.shadowProgress = Math.max(plan.shadowProgress || 0, plan.progress);
    if (doneCount >= plan.steps.length) {
      plan.status = 'completed';
      this.onToast('Hilo completado · ' + plan.slot, `${plan.title} completado.`);
    } else if (note) {
      this.onToast('Bitácora · ' + plan.slot, note);
    }

    // Sinergia de datos: avanzar en un plan paralelo nutre la sombra de progreso de los demas!
    for (const other of this.state.plans) {
      if (other.id === plan.id || other.status === 'completed') continue;
      other.shadowProgress = Math.min(95, Math.max(other.shadowProgress || 0, (other.progress || 0) + 12));
    }
    this.syncWithExoskeleton();
    this.save();
    this.emit('step', { plan, step });
    return true;
  }

  syncWithExoskeleton() {
    if (!this.exo) return;
    const s = this.exo.state;
    // Automatically unblock blocked plans if required synergy or firmware resistance is reached
    for (const plan of this.state.plans) {
      if (plan.status !== 'blocked') continue;
      const hasSyn = plan.requiredSynergy && this.exo.hasSynergy(plan.requiredSynergy);
      const hasRes = plan.requiredResistance && (Number(s.resistances[plan.requiredResistance]) || 0) >= 0.5;
      if (hasSyn || hasRes) {
        const why = hasSyn ? 'Sinergia de datos entre disciplinas' : `Firmware ${this.exo.firmwareLabel}`;
        this.unblockPlan(plan.id, why);
      }
    }
  }

  recommendedAlternative(blockedPlanId) {
    const candidates = this.state.plans.filter((p) => p.id !== blockedPlanId && p.status !== 'completed' && p.status !== 'blocked');
    if (!candidates.length) return this.state.plans.find((p) => p.id !== blockedPlanId) || null;
    if (blockedPlanId === 'plan_c') {
      return candidates.find((p) => p.id === 'plan_b') || candidates[0];
    }
    if (blockedPlanId === 'plan_a') {
      return candidates.find((p) => p.id === 'plan_d') || candidates.find((p) => p.id === 'plan_b') || candidates[0];
    }
    return candidates[0];
  }
}
