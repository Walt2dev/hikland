// exoskeleton.js - Exoesqueleto 3D articulado de cuerpo completo + Santuario en G. De la Union.
// Integra el Nexo de Disciplinas (Acustica, Optica/Ilusionismo, Botanica, Astronomia),
// codigo vivo editable, superpoderes, modulos 3D y firmware evolutivo del Bucle de Resiliencia.

import * as THREE from 'three';

const STORAGE_KEY = 'hikland_exoskeleton_v2';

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
    version: 2,
    discovered: false,
    equipped: false,
    shatterOccurred: false,
    firstFlightSeconds: 0,
    parts: { wings: true, boots: true, chest: true, core: true },
    firmwareVersion: 1,
    firmwareMinor: 0,
    perspectivePoints: 0,
    fieldDataCollected: 0,
    energy: 100,
    maxEnergy: 100,
    jetFuel: 60,
    jetFuelCapacity: 60,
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
      acousticMode: 'equilibrado',
      opticRefractionN: 1.52,
      spectralBand: 'espectral',
      bioPurifyRadius: 12,
      bioConversionRate: 1.2,
      resilienceProfile: 'estandar'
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

// ---------- CONSTRUCTORES 3D DEL EXOESQUELETO DE CUERPO COMPLETO ----------
function makeExoMaterials() {
  return {
    titanium: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.78 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.45 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdbe6f4, roughness: 0.2, metalness: 0.9 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.28, metalness: 0.82 }),
    cyanGlow: new THREE.MeshStandardMaterial({ color: 0x5ee7ff, emissive: 0x38d9ff, emissiveIntensity: 1.55, roughness: 0.18, metalness: 0.25 }),
    amberGlow: new THREE.MeshStandardMaterial({ color: 0xffb45e, emissive: 0xff8c24, emissiveIntensity: 1.35, roughness: 0.22, metalness: 0.2 }),
    violetGlow: new THREE.MeshStandardMaterial({ color: 0xc58bff, emissive: 0x9b59ff, emissiveIntensity: 1.35, roughness: 0.22, metalness: 0.2 }),
    bioGlow: new THREE.MeshStandardMaterial({ color: 0x7ddc8a, emissive: 0x36e67a, emissiveIntensity: 1.35, roughness: 0.22, metalness: 0.2 }),
    visor: new THREE.MeshStandardMaterial({
      color: 0x5ee7ff, emissive: 0x38d9ff, emissiveIntensity: 1.15,
      transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.35
    }),
    flame: new THREE.MeshBasicMaterial({
      color: 0x6ef2ff, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    }),
    holoWing: new THREE.MeshBasicMaterial({
      color: 0x5ee7ff, transparent: true, opacity: 0.24,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    })
  };
}

function buildTorsoArmor(mats) {
  const g = new THREE.Group();
  g.name = 'exo_torso';

  // Coraza pectoral esculpida
  const chestMain = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 0.44), mats.titanium);
  chestMain.position.set(0, 0.16, 0.01);
  g.add(chestMain);

  // Placas pectorales anguladas + ribetes dorados
  for (const s of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.1), mats.carbon);
    plate.position.set(s * 0.2, 0.2, 0.21);
    plate.rotation.y = s * -0.18;
    plate.rotation.z = s * -0.08;
    g.add(plate);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.05), mats.gold);
    trim.position.set(s * 0.2, 0.37, 0.23);
    trim.rotation.z = s * -0.14;
    g.add(trim);

    // Claviculas hidraulicas
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), mats.chrome);
    strut.position.set(s * 0.26, 0.44, 0.04);
    strut.rotation.z = s * 0.65;
    g.add(strut);
  }

  // Reactor central en el pecho (Arc/Prism Core)
  const coreHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12), mats.chrome);
  coreHousing.rotation.x = Math.PI / 2;
  coreHousing.position.set(0, 0.2, 0.23);
  g.add(coreHousing);

  const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 24), mats.cyanGlow);
  chestRing.position.set(0, 0.2, 0.27);
  g.add(chestRing);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068), mats.cyanGlow);
  chestGem.position.set(0, 0.2, 0.28);
  g.add(chestGem);

  // Arnés abdominal y cinturon tactico con celdas de energia
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.42), mats.carbon);
  waist.position.set(0, -0.34, 0);
  g.add(waist);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.08), mats.gold);
  buckle.position.set(0, -0.34, 0.21);
  g.add(buckle);

  for (const s of [-1, 1]) {
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), mats.bioGlow);
    cell.position.set(s * 0.39, -0.32, 0.06);
    g.add(cell);
  }

  // Columna dorsal articulada (vertebras de titanio)
  const spineBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.18), mats.carbon);
  spineBase.position.set(0, 0.04, -0.24);
  g.add(spineBase);

  for (let i = 0; i < 5; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.32 - i * 0.02, 0.09, 0.12), mats.chrome);
    v.position.set(0, 0.32 - i * 0.15, -0.31);
    g.add(v);
  }

  // Propulsores dorsales gemelos + alas holograficas
  const flames = [];
  const wings = [];
  for (const s of [-1, 1]) {
    const pod = new THREE.Group();
    pod.position.set(s * 0.29, 0.22, -0.29);
    pod.rotation.z = s * -0.22;
    pod.rotation.x = 0.14;

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.56, 10), mats.titanium);
    pod.add(shell);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.18, 10), mats.gold);
    cap.position.y = 0.36;
    pod.add(cap);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.065, 0.12, 10), mats.chrome);
    nozzle.position.y = -0.31;
    pod.add(nozzle);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.52, 8), mats.flame);
    flame.rotation.x = Math.PI;
    flame.position.y = -0.58;
    flame.scale.set(0.7, 0.4, 0.7);
    pod.add(flame);
    flames.push(flame);

    // Aleta energetica / ala desplegable
    const wingFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.045), mats.chrome);
    wingFrame.position.set(s * 0.32, 0.14, -0.02);
    wingFrame.rotation.z = s * 0.32;
    pod.add(wingFrame);

    const wingBlade = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.28), mats.holoWing);
    wingBlade.position.set(s * 0.38, 0.02, -0.03);
    wingBlade.rotation.z = s * 0.28;
    wingBlade.rotation.y = s * -0.18;
    pod.add(wingBlade);
    wings.push(wingBlade);

    g.add(pod);
  }

  // 3 Anillos orbitales de disciplina en el nucleo dorsal
  const rings = [];
  const ringSpecs = [
    { id: 'acustica', mat: mats.amberGlow, r: 0.23, y: 0.18 },
    { id: 'optica', mat: mats.violetGlow, r: 0.17, y: 0.04 },
    { id: 'botanica', mat: mats.bioGlow, r: 0.13, y: -0.1 }
  ];
  for (const rs of ringSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rs.r, 0.02, 8, 24), rs.mat);
    ring.position.set(0, rs.y, -0.38);
    g.add(ring);
    rings.push({ id: rs.id, mesh: ring, mat: rs.mat });
  }

  const dorsalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), mats.cyanGlow);
  dorsalCore.position.set(0, 0.05, -0.39);
  g.add(dorsalCore);

  return { group: g, rings, flames, wings, cores: [chestGem, dorsalCore] };
}

function buildHeadArmor(mats) {
  const g = new THREE.Group();
  g.name = 'exo_head';

  // Diadema / casco tactico superior (deja ver el rostro con visor luminoso)
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), mats.titanium);
  crown.position.set(0, 0.24, 0);
  g.add(crown);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.58), mats.gold);
  crest.position.set(0, 0.33, -0.02);
  g.add(crest);

  // Visor holografico frontal
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.12), mats.visor);
  visor.position.set(0, 0.04, 0.24);
  g.add(visor);

  // Aletas auriculares / antenas de telemetria
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 10), mats.chrome);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(s * 0.29, 0.05, 0);
    g.add(ear);

    const ant = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.06), mats.cyanGlow);
    ant.position.set(s * 0.32, 0.22, -0.08);
    ant.rotation.x = -0.35;
    g.add(ant);
  }

  return { group: g, visor };
}

function buildArmArmor(mats, side) {
  const g = new THREE.Group();
  g.name = side < 0 ? 'exo_armL' : 'exo_armR';

  // Hombrera blindada con aleta
  const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.32), mats.titanium);
  pauldron.position.set(side * 0.04, -0.04, 0);
  pauldron.rotation.z = side * -0.18;
  g.add(pauldron);

  const shoulderGlow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.12), side > 0 ? mats.amberGlow : mats.violetGlow);
  shoulderGlow.position.set(side * 0.05, 0.05, 0);
  shoulderGlow.rotation.z = side * -0.18;
  g.add(shoulderGlow);

  // Piston hidraulico lateral del brazo
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.66, 8), mats.chrome);
  piston.position.set(side * 0.13, -0.4, -0.02);
  g.add(piston);

  // Guantelete de antebrazo con anillo emisor
  const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.28), mats.carbon);
  gauntlet.position.set(0, -0.62, 0);
  g.add(gauntlet);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 16), side > 0 ? mats.amberGlow : mats.violetGlow);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.76, 0);
  g.add(cuff);

  return g;
}

function buildLegArmor(mats, side) {
  const g = new THREE.Group();
  g.name = side < 0 ? 'exo_legL' : 'exo_legR';

  // Armadura de muslo y piston lateral
  const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.34), mats.titanium);
  thigh.position.set(0, -0.2, 0);
  g.add(thigh);

  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 8), mats.chrome);
  piston.position.set(side * 0.15, -0.38, 0);
  g.add(piston);

  // Servo-articulacion de rodilla
  const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 12), mats.cyanGlow);
  knee.rotation.z = Math.PI / 2;
  knee.position.set(side * 0.15, -0.4, 0.04);
  g.add(knee);

  const kneeCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), mats.gold);
  kneeCap.position.set(0, -0.4, 0.17);
  g.add(kneeCap);

  // Greba y bota propulsora
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.32, 0.38), mats.carbon);
  boot.position.set(0, -0.72, 0.05);
  g.add(boot);

  const bootTrim = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.05, 0.4), mats.cyanGlow);
  bootTrim.position.set(0, -0.82, 0.05);
  g.add(bootTrim);

  const bootFlame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 8), mats.flame);
  bootFlame.rotation.x = Math.PI;
  bootFlame.position.set(0, -1.04, 0.04);
  bootFlame.scale.set(0.7, 0.3, 0.7);
  g.add(bootFlame);

  return { group: g, flame: bootFlame };
}

// Crea una estatua completa del Exoesqueleto (para exhibirla flotando en G. De la Union)
export function createStandaloneExoskeletonModel() {
  const mats = makeExoMaterials();
  const root = new THREE.Group();
  root.name = 'exo_standalone_suit';

  const torso = buildTorsoArmor(mats);
  torso.group.position.set(0, 1.02, 0);
  root.add(torso.group);

  const head = buildHeadArmor(mats);
  head.group.position.set(0, 1.76, 0);
  root.add(head.group);

  // Visor interior oscuro para la estatua hueca
  const innerHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), mats.carbon);
  innerHead.position.set(0, 1.76, 0);
  root.add(innerHead);

  const armL = buildArmArmor(mats, -1);
  armL.position.set(-0.52, 1.45, 0);
  armL.rotation.z = 0.14;
  root.add(armL);

  const armR = buildArmArmor(mats, 1);
  armR.position.set(0.52, 1.45, 0);
  armR.rotation.z = -0.14;
  root.add(armR);

  const legL = buildLegArmor(mats, -1);
  legL.group.position.set(-0.2, 0.78, 0);
  root.add(legL.group);

  const legR = buildLegArmor(mats, 1);
  legR.group.position.set(0.2, 0.78, 0);
  root.add(legR.group);

  return {
    group: root,
    rings: torso.rings,
    cores: torso.cores,
    flames: [...torso.flames, legL.flame, legR.flame]
  };
}

export class ExoskeletonSystem {
  constructor(options = {}) {
    this.storageKey = options.storageKey || STORAGE_KEY;
    this.onChange = options.onChange || (() => {});
    this.onToast = options.onToast || (() => {});
    this._listeners = new Map();
    this.state = this.load();

    // Runtime states
    this.spectralActive = false;
    this.spectralTimer = 0;
    this.bioDomeActive = false;
    this.bioDomeTimer = 0;
    this.jetBoostTimer = 0;
    this.jetFlightActive = false;
    this._jetFuelSaveTick = 0;
    this.doubleJumpUsed = false;
    this.cooldowns = { pulso_sonico: 0, lectura_espectral: 0, bio_energia: 0, jet_boost: 0 };
    this.activePulseWaves = [];
    this.scanBeams = [];
    this.bioDomeMesh = null;

    // Player-attached 3D armor parts
    this.visualParts = [];
    this.visualRings = [];
    this.visualCores = [];
    this.visualFlames = [];
    this.visualWings = [];
    this.visualVisor = null;
    this.characterApi = null;

    // World Shrine in G. De la Union
    this.shrine = null;
    this.shrinePos = null;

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
        discovered: !!raw.discovered,
        equipped: !!raw.equipped,
        jetFuel: Number.isFinite(raw.jetFuel) ? clamp(raw.jetFuel, 0, Number(raw.jetFuelCapacity) || base.jetFuelCapacity) : base.jetFuel,
        jetFuelCapacity: Number(raw.jetFuelCapacity) > 0 ? Number(raw.jetFuelCapacity) : base.jetFuelCapacity,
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
      discovered: !!snapshot.discovered,
      equipped: !!snapshot.equipped,
      jetFuel: Number.isFinite(snapshot.jetFuel) ? clamp(snapshot.jetFuel, 0, Number(snapshot.jetFuelCapacity) || base.jetFuelCapacity) : base.jetFuel,
      jetFuelCapacity: Number(snapshot.jetFuelCapacity) > 0 ? Number(snapshot.jetFuelCapacity) : base.jetFuelCapacity,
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
    this.syncVisualVisibility();
    this.save();
    this.emit('restore');
  }

  emit(type, payload = {}) {
    if (typeof this.onChange === 'function') {
      try { this.onChange({ type, state: this.state, ...payload }); } catch (e) { /* noop */ }
    }
  }

  get isEquipped() {
    return !!this.state.equipped;
  }

  get jetFuel() {
    return clamp(Number.isFinite(this.state.jetFuel) ? this.state.jetFuel : 60, 0, this.jetFuelCapacity);
  }

  get jetFuelCapacity() {
    return Number(this.state.jetFuelCapacity) > 0 ? Number(this.state.jetFuelCapacity) : 60;
  }

  get jetFuelRatio() {
    return clamp(this.jetFuel / Math.max(1, this.jetFuelCapacity), 0, 1);
  }

  get isDiscovered() {
    return !!this.state.discovered;
  }

  get firmwareLabel() {
    return `v${this.state.firmwareVersion}.${this.state.firmwareMinor}`;
  }

  equip(ctx = {}) {
    const firstTime = !this.state.discovered;
    this.state.discovered = true;
    this.state.equipped = true;
    this.state.energy = this.state.maxEnergy;
    this.syncVisualVisibility();
    if (ctx.scene && ctx.player) {
      this.spawnSonicWaveMesh(ctx.scene, ctx.player.x, ctx.player.y + 1.0, ctx.player.z, 10, 0x5ee7ff);
    }
    if (ctx.audio && ctx.audio.ctx) {
      this.playPowerUpChord(ctx.audio);
    }
    this.state.history.push({
      at: Date.now(),
      discipline: 'exoesqueleto',
      delta: 1,
      text: firstTime ? 'Exoesqueleto encontrado y acoplado en G. De la Unión.' : 'Exoesqueleto acoplado.'
    });
    if (this.state.history.length > 24) this.state.history.shift();
    this.save();
    this.emit('equip', { equipped: true, firstTime });
    return { firstTime, equipped: true };
  }

  unequip() {
    if (!this.state.equipped) return false;
    this.state.equipped = false;
    this.spectralActive = false;
    this.bioDomeActive = false;
    this.jetBoostTimer = 0;
    this.jetFlightActive = false;
    if (this.bioDomeMesh) this.bioDomeMesh.visible = false;
    this.syncVisualVisibility();
    this.save();
    this.emit('equip', { equipped: false, firstTime: false });
    return true;
  }

  syncVisualVisibility() {
    const showSuit = !!this.state.equipped;
    const p = this.state.parts || { wings: true, boots: true, chest: true, core: true };
    const activeByPart = (part) => {
      if (!showSuit) return false;
      const tag = part && part.userData && part.userData.exoPart;
      if (!tag || p[tag] === undefined) return true;
      return !!p[tag];
    };
    for (const part of this.visualParts) {
      if (part) part.visible = activeByPart(part);
    }
    for (const w of this.visualWings) {
      if (w) w.visible = showSuit && !!p.wings;
    }
    if (this.shrine && this.shrine.suit) {
      this.shrine.suit.group.visible = !showSuit;
      if (this.shrine.beam) this.shrine.beam.material.opacity = showSuit ? 0.08 : 0.24;
    }
  }

  on(event, fn) {
    if (typeof fn !== 'function') return () => {};
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    const set = this._listeners.get(event);
    set.add(fn);
    return () => set.delete(fn);
  }

  emit(event, payload) {
    const set = this._listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try { fn(payload); } catch (e) { console.error('[ExoskeletonSystem] listener error:', event, e); }
    }
  }

  getRestoredCount() {
    const p = this.state.parts || {};
    return ['wings', 'boots', 'chest', 'core'].filter((k) => !!p[k]).length;
  }

  shatter(ctx = {}) {
    if (this.state.shatterOccurred) return false;
    this.state.shatterOccurred = true;
    this.state.parts = { wings: false, boots: false, chest: false, core: false };
    this.jetFlightActive = false;
    this.jetBoostTimer = 0;
    this.syncVisualVisibility();
    this.save();
    if (ctx.scene && ctx.player) {
      this.spawnSonicWaveMesh(ctx.scene, ctx.player.x, ctx.player.y + 1.0, ctx.player.z, 14, 0xff8c24);
    }
    this.emit('shattered', { parts: this.state.parts });
    return true;
  }

  restorePart(partId, ctx = {}) {
    if (!this.state.parts || !Object.prototype.hasOwnProperty.call(this.state.parts, partId)) return false;
    if (this.state.parts[partId]) return false;
    this.state.parts[partId] = true;
    this.state.energy = this.state.maxEnergy;
    this.syncVisualVisibility();
    this.save();
    if (ctx.scene && ctx.player) {
      this.spawnSonicWaveMesh(ctx.scene, ctx.player.x, ctx.player.y + 1.0, ctx.player.z, 9, 0x6ee7b7);
    }
    this.emit('part_restored', { partId, count: this.getRestoredCount() });
    return true;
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

    if (patch && typeof patch === 'object') {
      this.applyCodePatchObject(patch);
    }
    this.state.maxEnergy = Math.min(200, (this.state.maxEnergy || 100) + 12);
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
      `// HIKLAND EXO-KERNEL ${this.firmwareLabel} · Estado: ${this.state.equipped ? 'ACOPLADO' : 'EN G. DE LA UNIÓN'}`,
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

  // ---------- SANTUARIO 3D DEL EXOESQUELETO EN G. DE LA UNION ----------
  // Centro exacto de los edificios Azul, Amarillo, Verde y Rojo (Torres de la Union: -600, 800)
  buildShrine(scene, terrain) {
    this.disposeShrine();
    this.scene = scene || this.scene;
    if (!scene || !terrain) return null;

    let sx = -600;
    let sz = 800;
    let placeName = 'G. De la Unión · Torres de la Unión';
    if (!terrain.isRegionWorld) {
      sx = 18;
      sz = -14;
      placeName = 'Plaza Central · Pedestal del Exoesqueleto';
    } else if (Array.isArray(terrain.landmarks)) {
      const ct = terrain.landmarks.find((l) => l && l.id === 'crystal_towers');
      if (ct) { sx = ct.x; sz = ct.z; }
    }

    const groundY = Number.isFinite(terrain.heightAt(sx, sz)) ? terrain.heightAt(sx, sz) : 2;
    const baseY = terrain.isRegionWorld ? groundY + 0.84 : groundY + 0.05;
    this.shrinePos = { x: sx, y: baseY, z: sz, name: placeName };

    const group = new THREE.Group();
    group.name = 'exoskeleton_shrine';
    group.position.set(sx, baseY, sz);

    // Base tecnologica octogonal
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x162234, roughness: 0.4, metalness: 0.75 });
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 0.34, 16), baseMat);
    baseRing.position.y = 0.17;
    group.add(baseRing);

    const glowDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 0.08, 24),
      new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.72 })
    );
    glowDisc.position.y = 0.36;
    group.add(glowDisc);

    // 4 pilones con los colores exactos de las torres (Azul, Amarillo, Verde, Rojo)
    const pylonColors = [0x3a8aff, 0xe8c83a, 0x3ad86a, 0xe84a4a];
    const pylons = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = Math.cos(a) * 2.25;
      const pz = Math.sin(a) * 2.25;
      const col = pylonColors[i];
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.22), baseMat);
      post.position.set(px, 0.9, pz);
      post.rotation.y = -a;
      group.add(post);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.35, roughness: 0.2 })
      );
      crystal.position.set(px, 1.9, pz);
      group.add(crystal);
      pylons.push(crystal);
    }

    // Haz vertical de contencion visible a distancia entre las 4 torres
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.45, 22, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x5ee7ff, transparent: true, opacity: 0.24,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    beam.position.y = 11.2;
    group.add(beam);

    // Anillos orbitales del pedestal
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.045, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.78 })
    );
    orbitRing.rotation.x = Math.PI / 2;
    orbitRing.position.y = 1.6;
    group.add(orbitRing);

    // El modelo 3D completo del Exoesqueleto flotando en el centro
    const suit = createStandaloneExoskeletonModel();
    suit.group.position.y = 0.65;
    suit.group.scale.setScalar(1.22);
    group.add(suit.group);

    const light = new THREE.PointLight(0x5ee7ff, 3.2, 26, 1.5);
    light.position.set(0, 2.4, 0);
    group.add(light);

    scene.add(group);
    this.shrine = { group, suit, beam, orbitRing, pylons, glowDisc };
    this.syncVisualVisibility();
    return this.shrinePos;
  }

  disposeShrine() {
    if (this.shrine && this.shrine.group && this.shrine.group.parent) {
      this.shrine.group.parent.remove(this.shrine.group);
    }
    this.shrine = null;
  }

  isNearShrine(player, radius = 5.8) {
    if (!this.shrinePos || !player) return false;
    return Math.hypot(player.x - this.shrinePos.x, player.z - this.shrinePos.z) < radius;
  }

  // ---------- 3D FULL-BODY ARTICULATED EXOSKELETON ON PLAYER ----------
  attachVisual(characterApi, scene) {
    this.scene = scene || this.scene;
    for (const part of this.visualParts) {
      if (part && part.parent) part.parent.remove(part);
    }
    this.visualParts = [];
    this.visualRings = [];
    this.visualCores = [];
    this.visualFlames = [];
    this.visualWings = [];
    this.visualVisor = null;
    this.characterApi = characterApi || null;
    if (!characterApi || !characterApi.group) return null;

    const mats = makeExoMaterials();
    const parts = characterApi.parts || null;

    if (parts && parts.body && parts.head && parts.armL && parts.armR && parts.legL && parts.legR) {
      const realistic = !!characterApi.isRealistic;
      const torso = buildTorsoArmor(mats);
      if (realistic) {
        torso.group.scale.set(0.76, 0.78, 0.80);
        torso.group.position.set(0, 0.04, 0);
      }
      parts.body.add(torso.group);
      torso.group.userData.exoPart = 'chest';
      this.visualParts.push(torso.group);
      this.visualRings.push(...torso.rings);
      this.visualCores.push(...torso.cores);
      this.visualFlames.push(...torso.flames);
      this.visualWings.push(...torso.wings);

      const head = buildHeadArmor(mats);
      if (realistic) {
        head.group.scale.set(0.58, 0.58, 0.58);
        head.group.position.set(0, 0.015, 0.01);
      }
      parts.head.add(head.group);
      head.group.userData.exoPart = 'core';
      this.visualParts.push(head.group);
      this.visualVisor = head.visor;

      const armL = buildArmArmor(mats, -1);
      if (realistic) {
        armL.scale.set(0.68, 0.72, 0.68);
        armL.position.set(0, 0.01, 0);
      }
      parts.armL.add(armL);
      armL.userData.exoPart = 'chest';
      this.visualParts.push(armL);

      const armR = buildArmArmor(mats, 1);
      if (realistic) {
        armR.scale.set(0.68, 0.72, 0.68);
        armR.position.set(0, 0.01, 0);
      }
      parts.armR.add(armR);
      armR.userData.exoPart = 'chest';
      this.visualParts.push(armR);

      const legL = buildLegArmor(mats, -1);
      if (realistic) {
        legL.group.scale.set(0.74, 0.86, 0.74);
        legL.group.position.set(0, 0.02, 0);
      }
      parts.legL.add(legL.group);
      legL.group.userData.exoPart = 'boots';
      this.visualParts.push(legL.group);
      this.visualFlames.push(legL.flame);

      const legR = buildLegArmor(mats, 1);
      if (realistic) {
        legR.group.scale.set(0.74, 0.86, 0.74);
        legR.group.position.set(0, 0.02, 0);
      }
      parts.legR.add(legR.group);
      legR.group.userData.exoPart = 'boots';
      this.visualParts.push(legR.group);
      this.visualFlames.push(legR.flame);
    } else {
      // Fallback para modelos GLB sin despiece manual
      const torso = buildTorsoArmor(mats);
      torso.group.position.set(0, 1.05, 0);
      characterApi.group.add(torso.group);
      this.visualParts.push(torso.group);
      this.visualRings.push(...torso.rings);
      this.visualCores.push(...torso.cores);
      this.visualFlames.push(...torso.flames);
      this.visualWings.push(...torso.wings);

      const head = buildHeadArmor(mats);
      head.group.position.set(0, 1.62, 0);
      characterApi.group.add(head.group);
      this.visualParts.push(head.group);
      this.visualVisor = head.visor;
    }

    this.syncVisualVisibility();
    return this.visualParts;
  }

  // ---------- SPECTRAL NODES IN THE 3D WORLD ----------
  buildSpectralNodes(scene, terrain, anchors = []) {
    this.disposeSpectralNodes();
    this.scene = scene || this.scene;
    if (!scene || !terrain) return;

    const specs = anchors.length ? anchors : [
      { id: 'spec_plaza', name: 'Prisma de la Plaza', x: 18, z: -18, discipline: 'optica', note: 'Patrón de interferencia luminosa dejado por los primeros ópticos.' },
      { id: 'spec_tower_n', name: 'Nodo Resonante Norte', x: 156, z: 12, discipline: 'acustica', note: 'Frecuencia armónica de la Torre de San Uriel: 528 Hz.' },
      { id: 'spec_obs_lens', name: 'Espectro de Cima', x: 66, z: -52, discipline: 'astronomia', note: 'Refracción atmosférica medida sobre la cúpula del Observatorio.' },
      { id: 'spec_garden', name: 'Aura Fotosintética', x: 8, z: -76, discipline: 'botanica', note: 'Flujo bioluminiscente de clorofila y nutrientes nocturnos.' },
      { id: 'spec_union', name: 'Prisma de las Cuatro Torres', x: -586, z: 800, discipline: 'optica', note: 'Refracción cromática entre las torres Azul, Amarilla, Verde y Roja.' }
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

  getNearSpectralNode(player, radius = 4.4) {
    if (!this.isEquipped || !this.spectralActive) return null;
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

  // ---------- SUPERPODERES Y MODULOS ACTIVOS ----------
  requireEquipped() {
    if (this.state.equipped) return { ok: true };
    return {
      ok: false,
      reason: 'Encuentra y colócate el Exoesqueleto en G. De la Unión (centro de los edificios Azul, Amarillo, Verde y Rojo).'
    };
  }

  triggerSonicPulse(ctx = {}) {
    const req = this.requireEquipped();
    if (!req.ok) return req;
    if (this.cooldowns.pulso_sonico > 0) {
      return { ok: false, reason: `Pulso Sónico recargando (${Math.ceil(this.cooldowns.pulso_sonico)}s)` };
    }
    const cost = 16;
    if (this.state.energy < cost) {
      return { ok: false, reason: 'Energía de exoesqueleto baja. Activa Bio-Purificación (3) o espera recarga.' };
    }
    const lvl = this.levelFor('acustica');
    const cfg = this.state.codeConfig;
    const radius = 10 + lvl * 3.8 + (cfg.acousticMode === 'ruptura' ? 4.5 : 0);
    const impulseUp = cfg.acousticMode === 'impulso' ? (13.5 + lvl * 1.6) : (cfg.acousticMode === 'equilibrado' ? 10.5 + lvl * 1.0 : 5.5);
    const freqHz = clamp(Number(cfg.acousticFreqHz) || 432, 110, 880);

    this.state.energy = Math.max(0, this.state.energy - cost);
    this.cooldowns.pulso_sonico = Math.max(1.2, 2.8 - lvl * 0.45);

    const { scene, player, destructibles, audio, onBarrierPulse } = ctx;
    if (scene && player) {
      this.spawnSonicWaveMesh(scene, player.x, player.y + 1.0, player.z, radius, 0xffb45e);
    }
    if (audio && audio.ctx) {
      this.playAcousticSynth(audio, freqHz, cfg.acousticMode);
    }

    let broken = 0;
    if (destructibles && Array.isArray(destructibles.props) && player) {
      for (const prop of [...destructibles.props]) {
        if (!prop || !prop.active || prop.destroyed) continue;
        const d = Math.hypot(prop.x - player.x, prop.z - player.z);
        if (d <= radius) {
          destructibles.damage(prop, 110 + lvl * 50, 'sonic_pulse');
          broken++;
        }
      }
    }

    let propelled = false;
    if (player && (cfg.acousticMode === 'impulso' || cfg.acousticMode === 'equilibrado')) {
      player.velY = Math.max(player.velY || 0, impulseUp);
      player.onGround = false;
      this.jetBoostTimer = Math.max(this.jetBoostTimer, 0.55);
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
    const req = this.requireEquipped();
    if (!req.ok) return req;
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
    const duration = 16 + lvl * 6;
    this.spectralActive = true;
    this.spectralTimer = duration;
    this.cooldowns.lectura_espectral = 2.5;
    if (ctx.audio && ctx.audio.ctx) this.playOpticalChime(ctx.audio);
    this.addKnowledge('optica', 3, `Lectura Espectral (${this.state.codeConfig.spectralBand}, n=${this.state.codeConfig.opticRefractionN})`);
    this.emit('spectral_toggle', { active: true, duration, band: this.state.codeConfig.spectralBand });
    return { ok: true, active: true, duration, band: this.state.codeConfig.spectralBand };
  }

  triggerBioPurification(ctx = {}) {
    const req = this.requireEquipped();
    if (!req.ok) return req;
    if (this.cooldowns.bio_energia > 0) {
      return { ok: false, reason: `Bio-Purificación recargando (${Math.ceil(this.cooldowns.bio_energia)}s)` };
    }
    const lvl = this.levelFor('botanica');
    const cfg = this.state.codeConfig;
    const duration = 12 + lvl * 4;
    const radius = clamp(Number(cfg.bioPurifyRadius) || 12, 6, 24);
    const rate = clamp(Number(cfg.bioConversionRate) || 1.2, 0.8, 2.2);

    this.bioDomeActive = true;
    this.bioDomeTimer = duration;
    this.cooldowns.bio_energia = 7;
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + 42 * rate);

    const { scene, player, state, audio } = ctx;
    if (player) {
      player.hp = Math.min(player.maxHp || 100, (player.hp || 100) + Math.round(28 * rate));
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

  // Superpoder [4]: Modo Vuelo Jet alimentado por gasolina (misma duración y tanque que un vehículo: 60 uds)
  setJetFlight(active) {
    const next = !!active;
    if (next === this.jetFlightActive) return this.jetFlightActive;
    this.jetFlightActive = next;
    if (!next) this.save();
    return this.jetFlightActive;
  }

  refuelJet(amount) {
    const cap = this.jetFuelCapacity;
    const cur = this.jetFuel;
    const gained = Math.min(Math.max(0, Number(amount) || 0), Math.max(0, cap - cur));
    this.state.jetFuel = clamp(cur + gained, 0, cap);
    this.save();
    this.emit('jet_refuel', { gained, fuel: this.state.jetFuel, capacity: cap });
    return { gained, fuel: this.state.jetFuel, capacity: cap, ratio: this.jetFuelRatio };
  }

  // Consumo idéntico al de un vehículo estándar (capacity=60):
  // ~0.30/s en vuelo crucero (~200s = 3.3 min), ~0.54/s en turbo (~111s), ~0.045/s flotando.
  consumeJetFuel(dt, { moving = false, vertical = false, turbo = false, speed = 18 } = {}) {
    if (!this.jetFlightActive) return { empty: false, fuel: this.jetFuel };
    const throttle = (moving || vertical) ? 1 : 0;
    const effSpeed = moving || vertical ? Math.abs(speed || 18) : 0;
    const baseRate = throttle > 0
      ? (0.035 + throttle * 0.22 + effSpeed * 0.0018)
      : 0.045;
    const consumption = baseRate * (turbo ? 1.8 : 1);
    this.state.jetFuel = Math.max(0, this.jetFuel - consumption * dt);
    this._jetFuelSaveTick += dt;
    if (this._jetFuelSaveTick >= 2.5) {
      this._jetFuelSaveTick = 0;
      this.save();
    }
    if (this.state.jetFuel <= 0.01) {
      this.state.jetFuel = 0;
      this.jetFlightActive = false;
      this.save();
      this.emit('jet_empty');
      return { empty: true, fuel: 0 };
    }
    return { empty: false, fuel: this.state.jetFuel };
  }

  triggerJetBoost(ctx = {}) {
    const req = this.requireEquipped();
    if (!req.ok) return req;
    const { scene, player, audio } = ctx;
    if (this.state.shatterOccurred && !(this.state.parts && this.state.parts.wings)) {
      return {
        ok: false,
        reason: `Alas fracturadas (${this.getRestoredCount()}/4 piezas). Restaura las Alas en la Aldea de las Aves (Ensenarua) y las demás piezas en Abundancia y Golems de la Unión.`
      };
    }
    if (this.jetFlightActive) {
      this.setJetFlight(false);
      this.emit('module_used', { module: 'jet_boost', active: false });
      return { ok: true, active: false, fuelPct: Math.round(this.jetFuelRatio * 100) };
    }
    if (this.jetFuel <= 0.15) {
      return { ok: false, reason: 'Sin gasolina en el Jet. Recoge un galón de gasolina o recarga en la gasolinera (G).' };
    }
    this.setJetFlight(true);
    this.jetBoostTimer = 0.9;
    if (player) {
      player.onGround = false;
      player.velY = 0;
      player.y += 0.65;
    }
    if (scene && player) {
      this.spawnSonicWaveMesh(scene, player.x, player.y + 0.3, player.z, 6.5, 0x5ee7ff);
    }
    if (audio && audio.ctx) this.playJetSynth(audio);
    this.emit('module_used', { module: 'jet_boost', active: true });
    return { ok: true, active: true, fuelPct: Math.round(this.jetFuelRatio * 100) };
  }

  triggerDoubleJump(ctx = {}) {
    if (!this.state.equipped || this.doubleJumpUsed) return false;
    if (this.state.energy < 8) return false;
    this.doubleJumpUsed = true;
    this.state.energy = Math.max(0, this.state.energy - 8);
    this.jetBoostTimer = Math.max(this.jetBoostTimer, 0.55);
    const { scene, player, audio } = ctx;
    if (player) {
      player.velY = 11.4;
      player.onGround = false;
    }
    if (scene && player) {
      this.spawnSonicWaveMesh(scene, player.x, player.y + 0.15, player.z, 4.2, 0x5ee7ff);
    }
    if (audio && audio.ctx) this.playJetSynth(audio);
    return true;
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

  spawnSonicWaveMesh(scene, x, y, z, maxRadius, color = 0xffb45e) {
    const geo = new THREE.TorusGeometry(1, 0.085, 10, 36);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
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
  playPowerUpChord(audio) {
    try {
      const ctx = audio.ctx;
      const dest = audio.sfxGain || audio.master || ctx.destination;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime + 0.01;
      [220, 330, 440, 554.37, 659.25, 880].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = i % 2 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(hz * 0.85, now + i * 0.06);
        osc.frequency.exponentialRampToValueAtTime(hz, now + i * 0.06 + 0.14);
        env.gain.setValueAtTime(0.0001, now + i * 0.06);
        env.gain.linearRampToValueAtTime(0.085, now + i * 0.06 + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.72);
        osc.connect(env);
        env.connect(dest);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.76);
      });
    } catch (e) { /* noop */ }
  }

  playJetSynth(audio) {
    try {
      const ctx = audio.ctx;
      const dest = audio.sfxGain || audio.master || ctx.destination;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime + 0.01;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.11, now + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) { /* noop */ }
  }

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

    // Reset double jump when grounded
    if (player && player.onGround) this.doubleJumpUsed = false;

    // Animate G. De la Union Shrine
    if (this.shrine) {
      if (this.shrine.suit && this.shrine.suit.group.visible) {
        this.shrine.suit.group.rotation.y += dt * 0.7;
        this.shrine.suit.group.position.y = 0.68 + Math.sin(this.time * 2.1) * 0.16;
        for (let i = 0; i < this.shrine.suit.rings.length; i++) {
          this.shrine.suit.rings[i].mesh.rotation.z = this.time * (1.1 + i * 0.4);
        }
        for (const c of this.shrine.suit.cores) {
          c.rotation.y += dt * 2.1;
          c.rotation.x += dt * 1.4;
        }
      }
      if (this.shrine.orbitRing) {
        this.shrine.orbitRing.rotation.z += dt * 0.85;
        this.shrine.orbitRing.position.y = 1.55 + Math.sin(this.time * 1.8) * 0.22;
      }
      if (this.shrine.pylons) {
        this.shrine.pylons.forEach((c, idx) => {
          c.rotation.y += dt * 1.6;
          c.position.y = 1.9 + Math.sin(this.time * 2.6 + idx * 1.5) * 0.1;
        });
      }
    }

    // Cooldowns & recharge
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    if (this.jetBoostTimer > 0) this.jetBoostTimer = Math.max(0, this.jetBoostTimer - dt);

    const regenRate = 5.5 * (Number(this.state.codeConfig.bioConversionRate) || 1.2) * (this.bioDomeActive ? 2.2 : 1);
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

    // Evento narrativo: tras 10 segundos del primer vuelo, el exoesqueleto se fractura y reparte sus piezas por las aldeas
    if (this.state.equipped && this.jetFlightActive && !this.state.shatterOccurred) {
      this.state.firstFlightSeconds = (this.state.firstFlightSeconds || 0) + dt;
      if (this.state.firstFlightSeconds >= 10.0) {
        this.shatter({ scene: this.scene, player });
      }
    }

    // Animate equipped player armor rings, cores, visor, wings and thruster flames
    if (this.state.equipped) {
      for (let i = 0; i < this.visualRings.length; i++) {
        const entry = this.visualRings[i];
        const lvl = this.levelFor(entry.id);
        entry.mesh.rotation.z = this.time * (1.1 + i * 0.4);
        entry.mat.emissiveIntensity = 0.75 + lvl * 0.38 + Math.sin(this.time * 3.2 + i) * 0.2;
      }
      for (const c of this.visualCores) {
        c.rotation.y += dt * 2.2;
        c.rotation.x += dt * 1.4;
      }
      const jetOn = !!this.jetFlightActive;
      const boosting = jetOn || this.jetBoostTimer > 0 || (player && !player.onGround) || (state && state.sprinting);
      const flameScaleY = (jetOn || this.jetBoostTimer > 0) ? (1.45 + Math.sin(this.time * 38) * 0.28)
        : (player && !player.onGround ? (0.95 + Math.sin(this.time * 30) * 0.2)
          : (state && state.sprinting ? 0.65 : 0.01));
      for (const f of this.visualFlames) {
        f.visible = boosting;
        f.scale.set((jetOn || this.jetBoostTimer > 0) ? 1.2 : 0.85, Math.max(0.01, flameScaleY), (jetOn || this.jetBoostTimer > 0) ? 1.2 : 0.85);
      }
      for (const w of this.visualWings) {
        const wingAlpha = (jetOn || this.jetBoostTimer > 0 || (player && !player.onGround)) ? 0.58 : 0.22;
        w.material.opacity = wingAlpha + Math.sin(this.time * 4) * 0.06;
      }
      if (this.visualVisor) {
        const targetColor = this.spectralActive ? 0xc58bff : (this.bioDomeActive ? 0x7ddc8a : 0x5ee7ff);
        this.visualVisor.material.color.setHex(targetColor);
        this.visualVisor.material.emissive.setHex(targetColor);
      }
    }

    // Spectral nodes visibility
    const spectralRange = 54 + this.levelFor('optica') * 28;
    for (const n of this.spectralNodes) {
      if (n.discovered) { n.group.visible = false; continue; }
      const d = player ? Math.hypot(n.x - player.x, n.z - player.z) : 999;
      n.group.visible = this.state.equipped && this.spectralActive && d <= spectralRange;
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
    if (!this.state.equipped || !this.spectralActive) return '';
    const band = this.state.codeConfig.spectralBand;
    if (band === 'infrarrojo') return 'contrast(1.22) saturate(1.45) hue-rotate(-32deg)';
    if (band === 'sigilo') return 'contrast(1.12) brightness(1.06) saturate(0.85) hue-rotate(190deg)';
    return 'contrast(1.15) saturate(1.3) hue-rotate(18deg)';
  }

  dispose() {
    this.disposeShrine();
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
