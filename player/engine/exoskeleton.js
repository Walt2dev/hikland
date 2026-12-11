// exoskeleton.js - Exoesqueleto como instrumento de exploracion cientifica y artistica.
// Integra el Nexo de Disciplinas (Acustica, Optica/Ilusionismo, Botanica, Astronomia),
// codigo vivo editable, modulos activos en 3D y firmware evolutivo del Bucle de Resiliencia.

import * as THREE from 'three';

const STORAGE_KEY = 'hikland_exoskeleton_v1';

export const DISCIPLINES = {
  acustica: {
    id: 'acustica',
    name: 'Lutería y Acústica',
    domain: 'Ciencia y Música',
    color: '#ffb45e',
    moduleId: 'pulso_sonico',
    moduleName: 'Pulso Sónico',
    keyHint: '1',
    formula: 'f = v / (2L) · Resonancia Armónica',
    desc: 'Física del sonido, resonancia y frecuencias. Rompe obstáculos o impulsa el exoesqueleto mediante ondas.'
  },
  optica: {
    id: 'optica',
    name: 'Ilusionismo y Óptica',
    domain: 'Arte y Ciencia',
    color: '#c58bff',
    moduleId: 'lectura_espectral',
    moduleName: 'Lectura Espectral',
    keyHint: '2',
    formula: 'n₁·sin(θ₁) = n₂·sin(θ₂) · Ley de Snell',
    desc: 'Percepción, luz y geometría. Activa camuflaje por refracción y revela nodos espectrales invisibles.'
  },
  botanica: {
    id: 'botanica',
    name: 'Botánica y Ecología',
    domain: 'Ciencia Viva',
    color: '#7ddc8a',
    moduleId: 'bio_energia',
    moduleName: 'Bio-Purificación',
    keyHint: '3',
    formula: '6CO₂ + 6H₂O + hν → C₆H₁₂O₆ + 6O₂',
    desc: 'Fotosíntesis, ciclos de nutrientes y adaptación climática. Genera bio-energía y purifica microclimas hostiles.'
  },
  astronomia: {
    id: 'astronomia',
    name: 'Astronomía y Trayectoria',
    domain: 'Observatorio y Cima',
    color: '#5ee7ff',
    moduleId: 'calibracion_estelar',
    moduleName: 'Lente Astronómica',
    keyHint: 'E',
    formula: 'θ ≈ 1.22 · λ / D · Límite de Difracción',
    desc: 'Alineación celeste en la cima del observatorio. Se nutre de la sinergia con acústica, óptica y botánica.'
  }
};

export const ACOUSTIC_PHYSICS_BY_FAMILY = {
  'Cuerda': { baseHz: 220, harmonics: '1:2:3:4 (Cuerda vibrante)', principle: 'Ondas estacionarias transversales en cuerdas tensadas; la caja acopla la impedancia al aire.' },
  'Viento': { baseHz: 440, harmonics: 'Columna de aire resonante', principle: 'Ondas longitudinales en tubos abiertos o cerrados; los nodos de presión definen el timbre.' },
  'Percusión': { baseHz: 146, harmonics: 'Modos inarmónicos de membrana', principle: 'Impulsos transitorios de alta energía cinética que transfieren presión acústica inmediata.' },
  'Teclado/Electrónico': { baseHz: 330, harmonics: 'Síntesis espectral aditiva', principle: 'Superposición controlada de osciladores y filtros para esculpir pulsos de precisión.' }
};

export const SHOP_KNOWLEDGE_PRINCIPLES = {
  ilusionismo: {
    discipline: 'optica',
    formula: 'Δθ = arcsin(sin(θ)/n)',
    principle: 'La ilusión óptica explota los puntos ciegos de la atención y la desviación geométrica de haces de luz.',
    codeHint: 'opticRefractionN = 1.72; spectralBand = "sigilo";'
  },
  optica: {
    discipline: 'optica',
    formula: '1/f = (n - 1)·(1/R₁ - 1/R₂)',
    principle: 'Lentes y filtros separan longitudes de onda para hacer visible el espectro infrarrojo y nocturno.',
    codeHint: 'opticRefractionN = 1.88; spectralBand = "espectral";'
  },
  botanica: {
    discipline: 'botanica',
    formula: 'η_bio = Φ_fotosintética · k_adaptación',
    principle: 'Los tejidos vegetales almacenan energía solar y adaptan su metabolismo a humedad, altitud y radiación.',
    codeHint: 'bioPurifyRadius = 16; bioConversionRate = 1.6;'
  },
  aeronautica: {
    discipline: 'acustica',
    formula: 'L = ½·ρ·v²·S·C_L',
    principle: 'Las corrientes térmicas y ondas de presión permiten sustentar el exoesqueleto sin desgaste excesivo.',
    codeHint: 'acousticMode = "impulso"; acousticFreqHz = 528;'
  },
  tecno: {
    discipline: 'astronomia',
    formula: 'Δt\' = Δt / √(1 - v²/c²)',
    principle: 'Los sensores crono-espaciales sincronizan telemetría de campo y decodifican anomalías atmosféricas.',
    codeHint: 'resilienceProfile = "adaptacion_total";'
  }
};

function defaultState() {
  return {
    version: 1,
    firmwareVersion: 1,
    firmwareMinor: 0,
    perspectivePoints: 0,
    fieldDataCollected: 0,
    energy: 100,
    maxEnergy: 100,
    knowledge: {
      acustica: 15,
      optica: 15,
      botanica: 15,
      astronomia: 10
    },
    studiedNodes: {},
    scannedSpecies: {},
    spectralDiscoveries: [],
    resistances: {
      tormenta_ionosferica: 0,
      barrera_armonica: 0,
      sobrecarga_termica: 0
    },
    codeConfig: {
      acousticFreqHz: 432,
      acousticMode: 'equilibrado', // 'ruptura' | 'impulso' | 'equilibrado'
      opticRefractionN: 1.52,
      spectralBand: 'espectral', // 'espectral' | 'infrarrojo' | 'sigilo'
      bioPurifyRadius: 12,
      bioConversionRate: 1.2,
      resilienceProfile: 'estandar' // 'estandar' | 'tormenta_ionosferica' | 'barrera_armonica' | 'adaptacion_total'
    },
    synergies: {
      acustica_astronomia: false,
      botanica_astronomia: false,
      optica_torre: false
    },
    history: []
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class ExoskeletonSystem {
  constructor(options = {}) {
    this.storageKey = options.storageKey || STORAGE_KEY;
    this.onChange = options.onChange || (() => {});
    this.onToast = options.onToast || (() => {});
    this.state = this.load();

    // Runtime states (non-persisted)
    this.spectralActive = false;
    this.spectralTimer = 0;
    this.bioDomeActive = false;
    this.bioDomeTimer = 0;
    this.cooldowns = { pulso_sonico: 0, lectura_espectral: 0, bio_energia: 0 };
    this.activePulseWaves = [];
    this.scanBeams = [];
    this.bioDomeMesh = null;
    this.visualGroup = null;
    this.visualRings = [];
    this.spectralNodes = [];
    this.time = 0;
    this.scene = null;
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (!raw || typeof raw !== 'object') return defaultState();
      const base = defaultState();
      return {
        ...base,
        ...raw,
        knowledge: { ...base.knowledge, ...(raw.knowledge || {}) },
        studiedNodes: { ...(raw.studiedNodes || {}) },
        scannedSpecies: { ...(raw.scannedSpecies || {}) },
        spectralDiscoveries: Array.isArray(raw.spectralDiscoveries) ? raw.spectralDiscoveries.slice() : [],
        resistances: { ...base.resistances, ...(raw.resistances || {}) },
        codeConfig: { ...base.codeConfig, ...(raw.codeConfig || {}) },
        synergies: { ...base.synergies, ...(raw.synergies || {}) },
        history: Array.isArray(raw.history) ? raw.history.slice(-24) : []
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
    const base = defaultState();
    this.state = {
      ...base,
      ...snapshot,
      knowledge: { ...base.knowledge, ...(snapshot.knowledge || {}) },
      studiedNodes: { ...(snapshot.studiedNodes || {}) },
      scannedSpecies: { ...(snapshot.scannedSpecies || {}) },
      spectralDiscoveries: Array.isArray(snapshot.spectralDiscoveries) ? snapshot.spectralDiscoveries.slice() : [],
      resistances: { ...base.resistances, ...(snapshot.resistances || {}) },
      codeConfig: { ...base.codeConfig, ...(snapshot.codeConfig || {}) },
      synergies: { ...base.synergies, ...(snapshot.synergies || {}) },
      history: Array.isArray(snapshot.history) ? snapshot.history.slice(-24) : []
    };
    this.evaluateSynergies(true);
    this.save();
    this.emit('restore');
  }

  emit(type, payload = {}) {
    if (typeof this.onChange === 'function') {
      try { this.onChange({ type, state: this.state, ...payload }); } catch (e) { /* noop */ }
    }
  }

  get firmwareLabel() {
    return `v${this.state.firmwareVersion}.${this.state.firmwareMinor}`;
  }

  levelFor(discipline) {
    const xp = Number(this.state.knowledge[discipline]) || 0;
    if (xp >= 100) return 3;
    if (xp >= 45) return 2;
    return 1;
  }

  progressFor(discipline) {
    return clamp(Math.round(Number(this.state.knowledge[discipline]) || 0), 0, 100);
  }

  addKnowledge(discipline, amount, reason = '', nodeId = null) {
    if (!DISCIPLINES[discipline]) return { added: 0, leveledUp: false };
    if (nodeId) {
      const key = discipline + ':' + nodeId;
      if (this.state.studiedNodes[key]) {
        // Already studied: tiny practice gain
        amount = Math.max(2, Math.round(amount * 0.25));
      } else {
        this.state.studiedNodes[key] = Date.now();
      }
    }
    const prevLevel = this.levelFor(discipline);
    const prevVal = Number(this.state.knowledge[discipline]) || 0;
    const nextVal = clamp(prevVal + Math.max(0, Number(amount) || 0), 0, 100);
    this.state.knowledge[discipline] = nextVal;
    this.state.fieldDataCollected = Math.round((this.state.fieldDataCollected || 0) + Math.max(1, amount));
    const newLevel = this.levelFor(discipline);
    const leveledUp = newLevel > prevLevel;
    const unlockedSynergies = this.evaluateSynergies(false);

    if (reason) {
      this.state.history.push({
        at: Date.now(),
        discipline,
        delta: Math.round(nextVal - prevVal),
        text: reason
      });
      if (this.state.history.length > 24) this.state.history.shift();
    }
    this.save();
    this.emit('knowledge', { discipline, added: nextVal - prevVal, leveledUp, unlockedSynergies, reason });
    return { added: nextVal - prevVal, leveledUp, newLevel, unlockedSynergies };
  }

  recordFloraScan(spec, ecologyData = {}) {
    if (!spec || !spec.id) return null;
    const firstScan = !this.state.scannedSpecies[spec.id];
    const entry = this.state.scannedSpecies[spec.id] || {
      id: spec.id,
      name: spec.name,
      scans: 0,
      photosynthesis: ecologyData.photosynthesis || 65,
      nutrientCycle: ecologyData.nutrientCycle || 'Ciclo carbono-nitrógeno',
      adaptation: ecologyData.adaptation || 'Adaptación climática local',
      weatherSeen: []
    };
    entry.scans += 1;
    entry.photosynthesis = ecologyData.photosynthesis ?? entry.photosynthesis;
    entry.nutrientCycle = ecologyData.nutrientCycle || entry.nutrientCycle;
    entry.adaptation = ecologyData.adaptation || entry.adaptation;
    entry.lastScannedAt = Date.now();
    if (ecologyData.weatherTag && !entry.weatherSeen.includes(ecologyData.weatherTag)) {
      entry.weatherSeen.push(ecologyData.weatherTag);
    }
    this.state.scannedSpecies[spec.id] = entry;
    const gain = firstScan ? 24 : 9;
    const res = this.addKnowledge('botanica', gain, `Escaneo bio-ecológico: ${spec.name} (${entry.photosynthesis}% fotosíntesis)`);
    return { firstScan, entry, ...res };
  }

  evaluateSynergies(silent = false) {
    const k = this.state.knowledge;
    const unlocked = [];
    const rules = [
      {
        id: 'acustica_astronomia',
        cond: (k.acustica || 0) >= 35,
        label: 'Sinergia Acústica ➔ Astronomía/Torre',
        desc: 'Las frecuencias armónicas estabilizan vibraciones de la lente y fracturan barreras del sector.'
      },
      {
        id: 'botanica_astronomia',
        cond: (k.botanica || 0) >= 35,
        label: 'Sinergia Botánica ➔ Astronomía',
        desc: 'La bio-purificación disipa tormentas ionosféricas en la Cima Astronómica.'
      },
      {
        id: 'optica_torre',
        cond: (k.optica || 0) >= 35,
        label: 'Sinergia Óptica ➔ Torre y Ecología',
        desc: 'La lectura espectral revela nodos ocultos, grietas resonantes y patrones nocturnos.'
      }
    ];
    for (const r of rules) {
      if (r.cond && !this.state.synergies[r.id]) {
        this.state.synergies[r.id] = true;
        unlocked.push(r);
        if (!silent) {
          this.onToast('Sinergia de Datos', `${r.label}: ${r.desc}`);
        }
      }
    }
    return unlocked;
  }

  hasSynergy(id) {
    return !!this.state.synergies[id];
  }

  // Reprogramacion desde el Bucle de Resiliencia
  applyResilienceUpgrade({ obstacleId, fieldData = 18, patch = {}, note = '' } = {}) {
    this.state.firmwareMinor += 1;
    if (this.state.firmwareMinor >= 4) {
      this.state.firmwareVersion += 1;
      this.state.firmwareMinor = 0;
    }
    this.state.perspectivePoints = Math.round((this.state.perspectivePoints || 0) + Math.max(5, fieldData));
    this.state.fieldDataCollected = Math.round((this.state.fieldDataCollected || 0) + Math.max(5, fieldData));

    if (obstacleId && this.state.resistances[obstacleId] !== undefined) {
      this.state.resistances[obstacleId] = clamp((this.state.resistances[obstacleId] || 0) + 0.55, 0, 1);
    } else if (obstacleId) {
      this.state.resistances[obstacleId] = 0.65;
    }

    // Apply code patch parameters safely
    if (patch && typeof patch === 'object') {
      this.applyCodePatchObject(patch);
    }
    this.state.maxEnergy = Math.min(180, (this.state.maxEnergy || 100) + 10);
    this.state.energy = this.state.maxEnergy;

    this.state.history.push({
      at: Date.now(),
      discipline: 'resiliencia',
      delta: fieldData,
      text: note || `Firmware ${this.firmwareLabel} compilado tras imprevisto (${obstacleId || 'campo'}).`
    });
    if (this.state.history.length > 24) this.state.history.shift();
    this.evaluateSynergies(false);
    this.save();
    this.emit('resilience_upgrade', { obstacleId, firmware: this.firmwareLabel });
    return this.firmwareLabel;
  }

  getCodeSource() {
    const c = this.state.codeConfig;
    const r = this.state.resistances;
    return [
      `// HIKLAND EXO-KERNEL ${this.firmwareLabel}`,
      `// Modifica parámetros y pulsa COMPILAR para reprogramar el exoesqueleto`,
      `acousticFreqHz = ${Math.round(c.acousticFreqHz)}; // 110..880 Hz (Lutería)`,
      `acousticMode = "${c.acousticMode}"; // "ruptura" | "impulso" | "equilibrado"`,
      `opticRefractionN = ${Number(c.opticRefractionN).toFixed(2)}; // 1.05..2.42 (Óptica/Ilusionismo)`,
      `spectralBand = "${c.spectralBand}"; // "espectral" | "infrarrojo" | "sigilo"`,
      `bioPurifyRadius = ${Math.round(c.bioPurifyRadius)}; // 6..24 m (Botánica)`,
      `bioConversionRate = ${Number(c.bioConversionRate).toFixed(2)}; // 0.80..2.20`,
      `resilienceProfile = "${c.resilienceProfile}"; // "estandar" | "tormenta_ionosferica" | "barrera_armonica" | "adaptacion_total"`,
      `// Resistencias compiladas: tormenta=${Math.round((r.tormenta_ionosferica || 0) * 100)}% · barrera=${Math.round((r.barrera_armonica || 0) * 100)}%`
    ].join('\n');
  }

  applyCodePatchObject(patch = {}) {
    const c = this.state.codeConfig;
    if (Number.isFinite(Number(patch.acousticFreqHz))) {
      c.acousticFreqHz = clamp(Number(patch.acousticFreqHz), 110, 880);
    }
    if (['ruptura', 'impulso', 'equilibrado'].includes(patch.acousticMode)) {
      c.acousticMode = patch.acousticMode;
    }
    if (Number.isFinite(Number(patch.opticRefractionN))) {
      c.opticRefractionN = clamp(Number(patch.opticRefractionN), 1.05, 2.42);
    }
    if (['espectral', 'infrarrojo', 'sigilo'].includes(patch.spectralBand)) {
      c.spectralBand = patch.spectralBand;
    }
    if (Number.isFinite(Number(patch.bioPurifyRadius))) {
      c.bioPurifyRadius = clamp(Number(patch.bioPurifyRadius), 6, 24);
    }
    if (Number.isFinite(Number(patch.bioConversionRate))) {
      c.bioConversionRate = clamp(Number(patch.bioConversionRate), 0.8, 2.2);
    }
    if (['estandar', 'tormenta_ionosferica', 'barrera_armonica', 'adaptacion_total'].includes(patch.resilienceProfile)) {
      c.resilienceProfile = patch.resilienceProfile;
    }
  }

  compileCode(sourceText) {
    if (typeof sourceText !== 'string' || !sourceText.trim()) {
      return { ok: false, error: 'El bloque de código está vacío.' };
    }
    const patch = {};
    const lines = sourceText.split(/\r?\n/);
    let parsedCount = 0;
    for (const rawLine of lines) {
      const line = rawLine.replace(/\/\/.*$/, '').trim();
      if (!line) continue;
      const match = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^;]+);?$/);
      if (!match) continue;
      const key = match[1];
      const valRaw = match[2].trim();
      if (/^["'].*["']$/.test(valRaw)) {
        patch[key] = valRaw.slice(1, -1).trim();
        parsedCount++;
      } else if (!Number.isNaN(Number(valRaw))) {
        patch[key] = Number(valRaw);
        parsedCount++;
      }
    }
    if (!parsedCount) {
      return { ok: false, error: 'No se detectaron asignaciones válidas (ej: acousticFreqHz = 528;).' };
    }
    this.applyCodePatchObject(patch);
    this.save();
    this.emit('compile', { patch });
    return { ok: true, patch, firmware: this.firmwareLabel };
  }

  // ---------- 3D VISUAL EXOSKELETON ----------
  attachVisual(characterApi, scene) {
    this.scene = scene || this.scene;
    if (this.visualGroup && this.visualGroup.parent) {
      this.visualGroup.parent.remove(this.visualGroup);
    }
    this.visualGroup = null;
    this.visualRings = [];
    if (!characterApi || !characterApi.group) return null;

    const exo = new THREE.Group();
    exo.name = 'hikland_exoskeleton';

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x202b3c,
      roughness: 0.38,
      metalness: 0.72
    });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.12), frameMat);
    spine.position.set(0, 0.05, -0.22);
    exo.add(spine);

    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.14), frameMat);
    shoulderL.position.set(-0.22, 0.25, -0.18);
    shoulderL.rotation.z = 0.22;
    exo.add(shoulderL);

    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.22;
    shoulderR.rotation.z = -0.22;
    exo.add(shoulderR);

    // 3 Discipline resonance rings on dorsal pack
    const ringSpecs = [
      { id: 'acustica', color: 0xffb45e, r: 0.17, y: 0.18 },
      { id: 'optica', color: 0xc58bff, r: 0.13, y: 0.05 },
      { id: 'botanica', color: 0x7ddc8a, r: 0.11, y: -0.08 }
    ];
    for (const spec of ringSpecs) {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.color,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.4
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.r, 0.018, 8, 20), mat);
      ring.position.set(0, spec.y, -0.29);
      exo.add(ring);
      this.visualRings.push({ id: spec.id, mesh: ring, mat });
    }

    const coreMat = new THREE.MeshBasicMaterial({ color: 0x5ee7ff });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), coreMat);
    core.position.set(0, 0.05, -0.31);
    exo.add(core);
    this.visualCore = core;

    const body = characterApi.parts && characterApi.parts.body;
    if (body) {
      body.add(exo);
    } else {
      exo.position.set(0, 1.05, 0);
      characterApi.group.add(exo);
    }
    this.visualGroup = exo;
    return exo;
  }

  // ---------- SPECTRAL NODES IN THE 3D WORLD (revealed by Optics/Illusionism) ----------
  buildSpectralNodes(scene, terrain, anchors = []) {
    this.disposeSpectralNodes();
    this.scene = scene || this.scene;
    if (!scene || !terrain) return;

    const specs = anchors.length ? anchors : [
      { id: 'spec_plaza', name: 'Prisma de la Plaza', x: 18, z: -18, discipline: 'optica', note: 'Patrón de interferencia luminosa dejado por los primeros ópticos.' },
      { id: 'spec_tower_n', name: 'Nodo Resonante Norte', x: 156, z: 12, discipline: 'acustica', note: 'Frecuencia armónica de la Torre de San Uriel: 432 Hz.' },
      { id: 'spec_obs_lens', name: 'Espectro de Cima', x: 66, z: -52, discipline: 'astronomia', note: 'Refracción atmosférica medida sobre la cúpula del Observatorio.' },
      { id: 'spec_garden', name: 'Aura Fotosintética', x: 8, z: -76, discipline: 'botanica', note: 'Flujo bioluminiscente de clorofila y nutrientes nocturnos.' },
      { id: 'spec_radio', name: 'Onda Portadora', x: 58, z: 48, discipline: 'acustica', note: 'Modulación electromagnética en la base de la antena.' }
    ];

    for (const def of specs) {
      const y = (terrain.heightAt ? terrain.heightAt(def.x, def.z) : 0) + 1.65;
      const colorHex = (DISCIPLINES[def.discipline] && DISCIPLINES[def.discipline].color) || '#c58bff';
      const group = new THREE.Group();
      const oct = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42),
        new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true, transparent: true, opacity: 0.9 })
      );
      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 10, 8),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.03, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
      );
      ring.rotation.x = Math.PI / 2;
      group.add(oct, inner, ring);
      group.position.set(def.x, y, def.z);
      group.visible = false;
      scene.add(group);
      const discovered = this.state.spectralDiscoveries.includes(def.id);
      this.spectralNodes.push({ def, group, oct, ring, x: def.x, y, z: def.z, discovered });
    }
  }

  disposeSpectralNodes() {
    for (const n of this.spectralNodes) {
      if (n.group && n.group.parent) n.group.parent.remove(n.group);
    }
    this.spectralNodes = [];
  }

  getNearSpectralNode(player, radius = 4.2) {
    if (!this.spectralActive) return null;
    let best = null;
    let bestD = radius;
    for (const n of this.spectralNodes) {
      if (n.discovered) continue;
      const d = Math.hypot(n.x - player.x, n.z - player.z);
      if (d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  collectSpectralNode(node) {
    if (!node || node.discovered) return null;
    node.discovered = true;
    if (!this.state.spectralDiscoveries.includes(node.def.id)) {
      this.state.spectralDiscoveries.push(node.def.id);
    }
    if (node.group) node.group.visible = false;
    const res = this.addKnowledge('optica', 22, `Lectura espectral: ${node.def.name}`);
    if (node.def.discipline && node.def.discipline !== 'optica') {
      this.addKnowledge(node.def.discipline, 12, `Sinergia espectral con ${node.def.name}`);
    }
    this.save();
    return { def: node.def, ...res };
  }

  // ---------- ACTIVE MODULES ----------
  triggerSonicPulse(ctx = {}) {
    if (this.cooldowns.pulso_sonico > 0) {
      return { ok: false, reason: `Pulso Sónico recargando (${Math.ceil(this.cooldowns.pulso_sonico)}s)` };
    }
    const cost = 18;
    if (this.state.energy < cost) {
      return { ok: false, reason: 'Energía de exoesqueleto baja. Activa Bio-Purificación (3) o espera recarga.' };
    }
    const lvl = this.levelFor('acustica');
    const cfg = this.state.codeConfig;
    const radius = 8.5 + lvl * 3.5 + (cfg.acousticMode === 'ruptura' ? 4 : 0);
    const impulseUp = cfg.acousticMode === 'impulso' ? (10.5 + lvl * 1.4) : (cfg.acousticMode === 'equilibrado' ? 7.8 + lvl * 0.8 : 4.2);
    const freqHz = clamp(Number(cfg.acousticFreqHz) || 432, 110, 880);

    this.state.energy = Math.max(0, this.state.energy - cost);
    this.cooldowns.pulso_sonico = Math.max(1.4, 3.2 - lvl * 0.5);

    const { scene, player, destructibles, audio, onBarrierPulse } = ctx;
    if (scene && player) {
      this.spawnSonicWaveMesh(scene, player.x, player.y + 1.0, player.z, radius);
    }
    if (audio && audio.ctx) {
      this.playAcousticSynth(audio, freqHz, cfg.acousticMode);
    }

    // Break nearby destructibles via resonance
    let broken = 0;
    if (destructibles && Array.isArray(destructibles.props) && player) {
      for (const prop of [...destructibles.props]) {
        if (!prop || !prop.active || prop.destroyed) continue;
        const d = Math.hypot(prop.x - player.x, prop.z - player.z);
        if (d <= radius) {
          destructibles.damage(prop, 90 + lvl * 45, 'sonic_pulse');
          broken++;
        }
      }
    }

    // Wave propulsion
    let propelled = false;
    if (player && (cfg.acousticMode === 'impulso' || cfg.acousticMode === 'equilibrado')) {
      player.velY = Math.max(player.velY || 0, impulseUp);
      player.onGround = false;
      propelled = true;
    }

    let barrierHit = false;
    if (typeof onBarrierPulse === 'function') {
      barrierHit = !!onBarrierPulse({ radius, freqHz, level: lvl });
    }

    this.addKnowledge('acustica', 4, `Pulso Sónico ${Math.round(freqHz)} Hz (${cfg.acousticMode})`);
    this.emit('module_used', { module: 'pulso_sonico', broken, propelled, barrierHit, freqHz });
    return { ok: true, radius, broken, propelled, barrierHit, freqHz };
  }

  toggleSpectralReading(ctx = {}) {
    if (this.spectralActive) {
      this.spectralActive = false;
      this.spectralTimer = 0;
      this.emit('spectral_toggle', { active: false });
      return { ok: true, active: false };
    }
    if (this.cooldowns.lectura_espectral > 0) {
      return { ok: false, reason: `Lectura Espectral recargando (${Math.ceil(this.cooldowns.lectura_espectral)}s)` };
    }
    const lvl = this.levelFor('optica');
    const duration = 14 + lvl * 6;
    this.spectralActive = true;
    this.spectralTimer = duration;
    this.cooldowns.lectura_espectral = 3.0;
    if (ctx.audio && ctx.audio.ctx) this.playOpticalChime(ctx.audio);
    this.addKnowledge('optica', 3, `Lectura Espectral (${this.state.codeConfig.spectralBand}, n=${this.state.codeConfig.opticRefractionN})`);
    this.emit('spectral_toggle', { active: true, duration, band: this.state.codeConfig.spectralBand });
    return { ok: true, active: true, duration, band: this.state.codeConfig.spectralBand };
  }

  triggerBioPurification(ctx = {}) {
    if (this.cooldowns.bio_energia > 0) {
      return { ok: false, reason: `Bio-Purificación recargando (${Math.ceil(this.cooldowns.bio_energia)}s)` };
    }
    const lvl = this.levelFor('botanica');
    const cfg = this.state.codeConfig;
    const duration = 10 + lvl * 4;
    const radius = clamp(Number(cfg.bioPurifyRadius) || 12, 6, 24);
    const rate = clamp(Number(cfg.bioConversionRate) || 1.2, 0.8, 2.2);

    this.bioDomeActive = true;
    this.bioDomeTimer = duration;
    this.cooldowns.bio_energia = 8;
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + 35 * rate);

    const { scene, player, state, audio } = ctx;
    if (player) {
      player.hp = Math.min(player.maxHp || 100, (player.hp || 100) + Math.round(22 * rate));
    }
    if (state) {
      state.stamina = 1;
      state.exhausted = false;
    }
    if (scene && player) {
      this.ensureBioDomeMesh(scene, radius);
      this.bioDomeMesh.visible = true;
      this.bioDomeMesh.position.set(player.x, player.y + 0.5, player.z);
    }
    if (audio && audio.ctx) this.playBioHarmonic(audio);
    this.addKnowledge('botanica', 4, `Cúpula de Bio-Purificación (${radius} m · x${rate.toFixed(1)})`);
    this.emit('module_used', { module: 'bio_energia', duration, radius });
    return { ok: true, duration, radius };
  }

  spawnScanBeam(scene, fromPos, toPos, color = 0x7ddc8a) {
    if (!scene || !fromPos || !toPos) return;
    const pts = [fromPos.clone(), toPos.clone()];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geo, mat);
    scene.add(line);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.55, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(toPos.x, toPos.y + 0.12, toPos.z);
    scene.add(ring);

    this.scanBeams.push({ line, ring, life: 0.95, maxLife: 0.95 });
  }

  spawnSonicWaveMesh(scene, x, y, z, maxRadius) {
    const geo = new THREE.TorusGeometry(1, 0.08, 10, 36);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffb45e,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    this.activePulseWaves.push({ mesh, life: 0.65, maxLife: 0.65, maxRadius });
  }

  ensureBioDomeMesh(scene, radius) {
    if (this.bioDomeMesh && this.bioDomeMesh.parent) {
      this.bioDomeMesh.parent.remove(this.bioDomeMesh);
    }
    const geo = new THREE.SphereGeometry(radius, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x58ff9a,
      transparent: true,
      opacity: 0.14,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const dome = new THREE.Mesh(geo, mat);
    const wire = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.995, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshBasicMaterial({ color: 0x7ddc8a, wireframe: true, transparent: true, opacity: 0.22, depthWrite: false })
    );
    dome.add(wire);
    dome.visible = false;
    scene.add(dome);
    this.bioDomeMesh = dome;
  }

  // ---------- SYNTH AUDIO ----------
  playAcousticSynth(audio, freqHz = 432, mode = 'equilibrado') {
    try {
      const ctx = audio.ctx;
      const dest = audio.sfxGain || audio.master || ctx.destination;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime + 0.01;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = mode === 'ruptura' ? 'sawtooth' : 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(freqHz, now);
      osc.frequency.exponentialRampToValueAtTime(mode === 'impulso' ? freqHz * 1.5 : freqHz * 0.45, now + 0.42);
      harm.frequency.setValueAtTime(freqHz * 1.5, now);
      harm.frequency.exponentialRampToValueAtTime(freqHz * 0.75, now + 0.42);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.16, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      osc.connect(env);
      harm.connect(env);
      env.connect(dest);
      osc.start(now); harm.start(now);
      osc.stop(now + 0.5); harm.stop(now + 0.5);
    } catch (e) { /* noop */ }
  }

  playOpticalChime(audio) {
    try {
      const ctx = audio.ctx;
      const dest = audio.sfxGain || audio.master || ctx.destination;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime + 0.01;
      [660, 990, 1320].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = hz;
        env.gain.setValueAtTime(0.0001, now + i * 0.05);
        env.gain.linearRampToValueAtTime(0.07, now + i * 0.05 + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.35);
        osc.connect(env);
        env.connect(dest);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.38);
      });
    } catch (e) { /* noop */ }
  }

  playBioHarmonic(audio) {
    try {
      const ctx = audio.ctx;
      const dest = audio.sfxGain || audio.master || ctx.destination;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime + 0.01;
      [261.6, 329.6, 392.0, 523.2].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = hz;
        env.gain.setValueAtTime(0.0001, now + i * 0.06);
        env.gain.linearRampToValueAtTime(0.06, now + i * 0.06 + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.65);
        osc.connect(env);
        env.connect(dest);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.7);
      });
    } catch (e) { /* noop */ }
  }

  // ---------- FRAME UPDATE ----------
  update(dt, ctx = {}) {
    this.time += dt;
    const { player, state } = ctx;

    // Cooldowns & passive bio-energy recharge
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    const regenRate = 4.5 * (Number(this.state.codeConfig.bioConversionRate) || 1.2) * (this.bioDomeActive ? 2.2 : 1);
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + regenRate * dt);

    // Spectral timer
    if (this.spectralActive) {
      this.spectralTimer -= dt;
      if (this.spectralTimer <= 0) {
        this.spectralActive = false;
        this.spectralTimer = 0;
        this.emit('spectral_toggle', { active: false });
      }
    }

    // Bio purification dome
    if (this.bioDomeActive) {
      this.bioDomeTimer -= dt;
      if (this.bioDomeMesh && player) {
        this.bioDomeMesh.position.set(player.x, player.y + 0.1, player.z);
        this.bioDomeMesh.rotation.y += dt * 0.35;
        this.bioDomeMesh.visible = true;
      }
      if (state) {
        state.stamina = Math.min(1, (state.stamina || 0) + 0.35 * dt);
      }
      if (this.bioDomeTimer <= 0) {
        this.bioDomeActive = false;
        this.bioDomeTimer = 0;
        if (this.bioDomeMesh) this.bioDomeMesh.visible = false;
      }
    }

    // Visual rings on dorsal exoskeleton
    if (this.visualRings.length) {
      for (let i = 0; i < this.visualRings.length; i++) {
        const entry = this.visualRings[i];
        const lvl = this.levelFor(entry.id);
        entry.mesh.rotation.z = this.time * (0.9 + i * 0.35);
        entry.mat.emissiveIntensity = 0.55 + lvl * 0.35 + Math.sin(this.time * 3 + i) * 0.15;
      }
    }
    if (this.visualCore) {
      this.visualCore.rotation.y += dt * 1.8;
      this.visualCore.rotation.x += dt * 1.1;
    }

    // Spectral nodes visibility & spin
    const spectralRange = 48 + this.levelFor('optica') * 28;
    for (const n of this.spectralNodes) {
      if (n.discovered) { n.group.visible = false; continue; }
      const d = player ? Math.hypot(n.x - player.x, n.z - player.z) : 999;
      n.group.visible = this.spectralActive && d <= spectralRange;
      if (n.group.visible) {
        n.group.position.y = n.y + Math.sin(this.time * 2.2 + n.x) * 0.2;
        n.oct.rotation.y += dt * 1.5;
        n.ring.rotation.z -= dt * 1.2;
      }
    }

    // Active pulse waves
    for (let i = this.activePulseWaves.length - 1; i >= 0; i--) {
      const w = this.activePulseWaves[i];
      w.life -= dt;
      const t = 1 - Math.max(0, w.life / w.maxLife);
      const scale = 0.8 + t * w.maxRadius;
      w.mesh.scale.set(scale, scale, 1);
      w.mesh.material.opacity = (1 - t) * 0.85;
      if (w.life <= 0) {
        if (w.mesh.parent) w.mesh.parent.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mesh.material.dispose();
        this.activePulseWaves.splice(i, 1);
      }
    }

    // Active botanical scan beams
    for (let i = this.scanBeams.length - 1; i >= 0; i--) {
      const b = this.scanBeams[i];
      b.life -= dt;
      const a = Math.max(0, b.life / b.maxLife);
      b.line.material.opacity = a;
      b.ring.material.opacity = a * 0.85;
      b.ring.scale.setScalar(1 + (1 - a) * 1.4);
      if (b.life <= 0) {
        if (b.line.parent) b.line.parent.remove(b.line);
        if (b.ring.parent) b.ring.parent.remove(b.ring);
        b.line.geometry.dispose(); b.line.material.dispose();
        b.ring.geometry.dispose(); b.ring.material.dispose();
        this.scanBeams.splice(i, 1);
      }
    }
  }

  getSpectralCssFilter() {
    if (!this.spectralActive) return '';
    const band = this.state.codeConfig.spectralBand;
    if (band === 'infrarrojo') return 'contrast(1.22) saturate(1.45) hue-rotate(-32deg)';
    if (band === 'sigilo') return 'contrast(1.12) brightness(1.06) saturate(0.85) hue-rotate(190deg)';
    return 'contrast(1.15) saturate(1.3) hue-rotate(18deg)';
  }

  dispose() {
    this.disposeSpectralNodes();
    if (this.bioDomeMesh && this.bioDomeMesh.parent) this.bioDomeMesh.parent.remove(this.bioDomeMesh);
    this.bioDomeMesh = null;
    for (const w of this.activePulseWaves) {
      if (w.mesh.parent) w.mesh.parent.remove(w.mesh);
    }
    this.activePulseWaves = [];
    for (const b of this.scanBeams) {
      if (b.line.parent) b.line.parent.remove(b.line);
      if (b.ring.parent) b.ring.parent.remove(b.ring);
    }
    this.scanBeams = [];
  }
}
