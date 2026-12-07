import * as THREE from 'three';

export const INSTRUMENT_CATALOG = [
  {
    id: 'guitarra-acustica', name: 'Guitarra acústica', family: 'Cuerda', origin: 'España', era: 'Siglo XIX',
    price: 180, model: 'guitarAcoustic',
    description: 'Caja de madera con cuerdas de nailon o acero. Su cuerpo hueco amplifica el sonido sin electricidad.',
    fact: 'La guitarra española moderna nació de la suma de la vihuela y la guitarra latina.'
  },
  {
    id: 'guitarra-electrica', name: 'Guitarra eléctrica', family: 'Cuerda', origin: 'Estados Unidos', era: 'Años 1930',
    price: 260, model: 'guitarElectric',
    description: 'Cuerdas metálicas sobre pastillas magnéticas que convierten la vibración en señal eléctrica.',
    fact: 'La primera guitarra eléctrica de producción fue la Rickenbacker "Frying Pan" en 1932.'
  },
  {
    id: 'bajo-electrico', name: 'Bajo eléctrico', family: 'Cuerda', origin: 'Estados Unidos', era: 'Años 1950',
    price: 240, model: 'bass',
    description: 'Instrumento de cuatro cuerdas graves que sostiene la base armónica de muchas bandas.',
    fact: 'El Fender Precision Bass de 1951 fue el primer bajo eléctrico producido en masa.'
  },
  {
    id: 'ukelele', name: 'Ukelele', family: 'Cuerda', origin: 'Hawái', era: 'Siglo XIX',
    price: 90, model: 'ukulele',
    description: 'Pequeña guitarra de cuatro cuerdas con sonido dulce y brillante, ligada a la música hawaiana.',
    fact: 'Su nombre significa "pulga saltarina", quizá por el movimiento de los dedos al tocarlo.'
  },
  {
    id: 'violin', name: 'Violín', family: 'Cuerda', origin: 'Italia', era: 'Siglo XVI',
    price: 200, model: 'violin',
    description: 'Instrumento de arco con cuatro cuerdas y caja de resonancia en forma de reloj de arena.',
    fact: 'Los violines de Stradivarius siguen siendo un misterio por su sonido y su barniz.'
  },
  {
    id: 'violonchelo', name: 'Violonchelo', family: 'Cuerda', origin: 'Italia', era: 'Siglo XVI',
    price: 280, model: 'cello',
    description: 'Instrumento de arco más grande que el violín, se toca sentado y abarca registros graves y cálidos.',
    fact: 'El chelo tiene cuatro cuerdas afinadas en do, sol, re y la.'
  },
  {
    id: 'contrabajo', name: 'Contrabajo', family: 'Cuerda', origin: 'Europa', era: 'Siglo XVI',
    price: 300, model: 'doublebass',
    description: 'El instrumento de cuerda frotada más grande de la orquesta, con un sonido profundo y rotundo.',
    fact: 'En el jazz suele tocarse pulsando las cuerdas con los dedos en lugar del arco.'
  },
  {
    id: 'arpa', name: 'Arpa', family: 'Cuerda', origin: 'Mesopotamia y Egipto', era: 'Antigüedad',
    price: 320, model: 'harp',
    description: 'Marco triangular con muchas cuerdas de longitud variable que se pulsan con ambas manos.',
    fact: 'El arpa es uno de los instrumentos más antiguos: apareció hace más de 4.000 años.'
  },
  {
    id: 'flauta', name: 'Flauta travesera', family: 'Viento', origin: 'Europa y Asia', era: 'Antigüedad',
    price: 80, model: 'flute',
    description: 'Tubo metálico que se sostiene de lado. El aire se dirige contra el bisel para producir el sonido.',
    fact: 'Las flautas de hueso de hace 40.000 años son algunos de los instrumentos más antiguos conocidos.'
  },
  {
    id: 'clarinete', name: 'Clarinete', family: 'Viento', origin: 'Alemania', era: 'Siglo XVIII',
    price: 140, model: 'clarinet',
    description: 'Tubo cilíndrico con lengüeta simple y llaves metálicas, de sonido cálido y flexible.',
    fact: 'El clarinete puede sonar muy agudo o muy grave gracias a su extensión de casi cuatro octavas.'
  },
  {
    id: 'saxofon', name: 'Saxofón', family: 'Viento', origin: 'Bélgica', era: 'Siglo XIX',
    price: 220, model: 'sax',
    description: 'Instrumento de viento-metal con lengüeta de caña, asociado al jazz y a la música de baile.',
    fact: 'Su inventor, Adolphe Sax, era también fabricante de instrumentos y sufrió varios atentados.'
  },
  {
    id: 'trompeta', name: 'Trompeta', family: 'Viento', origin: 'Europa y Egipto', era: 'Antigüedad',
    price: 160, model: 'trumpet',
    description: 'Instrumento de metal con boquilla y tres pistones, brillante y penetrante.',
    fact: 'Las trompetas antiguas se usaban para señales militares y ceremonias antes de la música escrita.'
  },
  {
    id: 'trombon', name: 'Trombón', family: 'Viento', origin: 'Europa', era: 'Siglo XV',
    price: 190, model: 'trombone',
    description: 'Instrumento de metal con una vara deslizante que cambia la longitud del tubo y la afinación.',
    fact: 'El trombón es uno de los pocos instrumentos de viento con una vara de afinación continua.'
  },
  {
    id: 'armonica', name: 'Armónica', family: 'Viento', origin: 'Alemania', era: 'Siglo XIX',
    price: 60, model: 'harmonica',
    description: 'Pequeño instrumento de lengüetas libres que se toca con la boca y las manos.',
    fact: 'La armónica de diez orificios es común en blues, folk y música de carretera.'
  },
  {
    id: 'bateria', name: 'Batería', family: 'Percusión', origin: 'Estados Unidos', era: 'Siglos XIX-XX',
    price: 300, model: 'drums',
    description: 'Conjunto de tambores y platillos que se toca con baquetas y pedal.',
    fact: 'La batería moderna se formó al juntar tambores de banda militar y platillos de teatro.'
  },
  {
    id: 'bongo', name: 'Bongó', family: 'Percusión', origin: 'Cuba', era: 'Siglo XIX',
    price: 70, model: 'bongo',
    description: 'Par de tambores pequeños unidos que se tocan con las manos y marca el ritmo en la música latina.',
    fact: 'El bongó tiene dos tonos: el tambor pequeño se llama "hembra" y el grande "macho".'
  },
  {
    id: 'maracas', name: 'Maracas', family: 'Percusión', origin: 'América Latina', era: 'Antigüedad',
    price: 50, model: 'maracas',
    description: 'Pares de sonajas huecas con semillas o piedras dentro, que se agitan al ritmo.',
    fact: 'Las maracas aparecen en culturas amazónicas, caribeñas y andinas con formas muy variadas.'
  },
  {
    id: 'xilofono', name: 'Xilófono', family: 'Percusión', origin: 'Asia y África', era: 'Antigüedad',
    price: 150, model: 'xylophone',
    description: 'Barras de madera ordenadas por tamaño que se golpean con mazas y producen notas afinadas.',
    fact: 'El xilófono es pariente de la marimba, que añade tubos resonadores bajo cada barra.'
  },
  {
    id: 'piano', name: 'Piano', family: 'Teclado/Electrónico', origin: 'Italia', era: 'Siglo XVIII',
    price: 320, model: 'piano',
    description: 'Instrumento de teclado con martillos y cuerdas, capaz de tocar suave o fuerte según la pulsación.',
    fact: 'Bartolomeo Cristofori lo llamó "gravicembalo col piano e forte": clave con suave y fuerte.'
  },
  {
    id: 'sintetizador', name: 'Sintetizador', family: 'Teclado/Electrónico', origin: 'Estados Unidos', era: 'Siglo XX',
    price: 280, model: 'synth',
    description: 'Instrumento electrónico que genera sonidos con osciladores, filtros y envolventes.',
    fact: 'El Moog Modular de 1964 popularizó el sintetizador analógico en la música pop.'
  }
];

export const INSTRUMENT_FAMILIES = ['Cuerda', 'Viento', 'Percusión', 'Teclado/Electrónico'];

const HOLD_BY_FAMILY = {
  'Cuerda': { scale: 0.52, pos: [0.34, -0.62, 0.34], rot: [0.1, Math.PI, -0.35] },
  'Viento': { scale: 0.62, pos: [0.34, -0.58, 0.4], rot: [0, Math.PI, 0.2] },
  'Percusión': { scale: 0.46, pos: [0.34, -0.62, 0.34], rot: [0.1, Math.PI, 0] },
  'Teclado/Electrónico': { scale: 0.42, pos: [0.34, -0.66, 0.34], rot: [0.15, Math.PI, 0] }
};

const HOLD_OVERRIDES = {
  'trompeta': { scale: 0.58, pos: [0.34, -0.55, 0.42], rot: [0, Math.PI, 0.35] },
  'trombon': { scale: 0.5, pos: [0.36, -0.55, 0.45], rot: [0, Math.PI, 0.45] },
  'saxofon': { scale: 0.55, pos: [0.34, -0.55, 0.4], rot: [0, Math.PI, 0.25] },
  'arpa': { scale: 0.4, pos: [0.36, -0.6, 0.32], rot: [0.1, Math.PI, -0.2] },
  'piano': { scale: 0.34, pos: [0.36, -0.66, 0.36], rot: [0.1, Math.PI, 0] },
  'bateria': { scale: 0.38, pos: [0.36, -0.62, 0.34], rot: [0.1, Math.PI, 0] }
};

const GEO = new Map();

function cachedGeo(key, factory) {
  let geo = GEO.get(key);
  if (!geo) {
    geo = factory();
    GEO.set(key, geo);
  }
  return geo;
}

function boxGeo(w, h, d) {
  return cachedGeo('b:' + w + ':' + h + ':' + d, () => new THREE.BoxGeometry(w, h, d));
}

function cylGeo(rt, rb, h, seg = 12) {
  return cachedGeo('c:' + rt + ':' + rb + ':' + h + ':' + seg, () => new THREE.CylinderGeometry(rt, rb, h, seg));
}

function sphereGeo(r, ws = 12, hs = 8) {
  return cachedGeo('s:' + r + ':' + ws + ':' + hs, () => new THREE.SphereGeometry(r, ws, hs));
}

function coneGeo(r, h, seg = 12) {
  return cachedGeo('k:' + r + ':' + h + ':' + seg, () => new THREE.ConeGeometry(r, h, seg));
}

function torusGeo(r, tube, rs = 8, ts = 16) {
  return cachedGeo('t:' + r + ':' + tube + ':' + rs + ':' + ts, () => new THREE.TorusGeometry(r, tube, rs, ts));
}

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color: 0x9a5a2a, roughness: 0.62, metalness: 0.04 }),
  woodLight: new THREE.MeshStandardMaterial({ color: 0xd6a05a, roughness: 0.6, metalness: 0.04 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x5a3218, roughness: 0.68, metalness: 0.04 }),
  woodRed: new THREE.MeshStandardMaterial({ color: 0x8a2f22, roughness: 0.6, metalness: 0.05 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xcfd6df, roughness: 0.26, metalness: 0.78 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.4, metalness: 0.55 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe0b84a, roughness: 0.32, metalness: 0.6 }),
  black: new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.55, metalness: 0.12 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf1f1ea, roughness: 0.5, metalness: 0.05 }),
  red: new THREE.MeshStandardMaterial({ color: 0xb52a2a, roughness: 0.5, metalness: 0.1 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x2a5ab5, roughness: 0.5, metalness: 0.1 }),
  string: new THREE.MeshStandardMaterial({ color: 0xe8e6d8, roughness: 0.35, metalness: 0.4 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.7 })
};

function mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function groupWith(...items) {
  const g = new THREE.Group();
  for (const item of items) if (item) g.add(item);
  return g;
}

function buildGuitar(kind) {
  const g = new THREE.Group();
  const electric = kind === 'guitarElectric';
  const bass = kind === 'bass';
  const uke = kind === 'ukulele';
  const bodyMat = electric ? (kind === 'guitarElectric' ? MAT.red : MAT.blue) : (uke ? MAT.woodLight : MAT.wood);
  const neckLen = bass ? 1.55 : (uke ? 0.7 : 1.15);
  const bodyScale = uke ? 0.7 : 1;
  const bodyY = uke ? 0 : 0.05;

  g.add(mesh(sphereGeo(0.5, 14, 10), bodyMat, 0, bodyY - 0.34 * bodyScale, 0, 0, 0, 0));
  g.children[0].scale.set(1.02 * bodyScale, 0.92 * bodyScale, 0.36);
  const upper = mesh(sphereGeo(0.5, 14, 10), bodyMat, 0, bodyY + 0.36 * bodyScale, 0);
  upper.scale.set(0.76 * bodyScale, 0.72 * bodyScale, 0.34);
  g.add(upper);
  const waist = mesh(boxGeo(0.52 * bodyScale, 0.3 * bodyScale, 0.18), bodyMat, 0, bodyY, 0);
  g.add(waist);

  const neck = mesh(boxGeo(0.13, neckLen, 0.09), MAT.woodDark, 0, bodyY + 0.55 * bodyScale + neckLen / 2, 0.03);
  g.add(neck);
  const headY = bodyY + 0.55 * bodyScale + neckLen + 0.1;
  const head = mesh(boxGeo(0.24, 0.28, 0.07), electric ? MAT.black : MAT.woodDark, 0, headY, 0.03, 0, 0, 0.08);
  g.add(head);

  if (!electric) {
    g.add(mesh(torusGeo(0.15, 0.035, 6, 16), MAT.black, 0, bodyY - 0.08, 0.19));
    g.add(mesh(cylGeo(0.13, 0.13, 0.02, 16), MAT.black, 0, bodyY - 0.08, 0.16, Math.PI / 2, 0, 0));
  } else {
    g.add(mesh(boxGeo(0.3, 0.09, 0.04), MAT.black, -0.12, bodyY - 0.18, 0.19, 0, 0, 0.15));
    g.add(mesh(boxGeo(0.3, 0.09, 0.04), MAT.black, 0.12, bodyY + 0.08, 0.19, 0, 0, -0.15));
    g.add(mesh(cylGeo(0.035, 0.035, 0.04, 8), MAT.gold, 0.34, bodyY - 0.28, 0.2));
    g.add(mesh(cylGeo(0.035, 0.035, 0.04, 8), MAT.gold, 0.42, bodyY - 0.38, 0.2));
  }

  g.add(mesh(boxGeo(0.22, 0.05, 0.06), MAT.black, 0, bodyY - 0.56 * bodyScale, 0.16));
  for (let i = 0; i < 4; i++) {
    g.add(mesh(boxGeo(0.14, 0.014, 0.1), MAT.metal, 0, bodyY + 0.65 + i * 0.22, 0.075));
  }
  for (const sx of [-0.09, -0.03, 0.03, 0.09]) {
    g.add(mesh(boxGeo(0.007, 2.05, 0.006), MAT.string, sx, bodyY + 0.52, 0.085));
  }
  return g;
}

function buildViolin(kind) {
  const g = new THREE.Group();
  const size = kind === 'cello' ? 1.55 : (kind === 'doublebass' ? 2.35 : 1);
  const bodyMat = kind === 'violin' ? MAT.woodRed : MAT.woodDark;
  const lower = mesh(sphereGeo(0.5, 14, 10), bodyMat, 0, -0.3 * size, 0);
  lower.scale.set(0.92 * size, 1.0 * size, 0.3);
  g.add(lower);
  const upper = mesh(sphereGeo(0.5, 14, 10), bodyMat, 0, 0.34 * size, 0);
  upper.scale.set(0.7 * size, 0.82 * size, 0.28);
  g.add(upper);
  g.add(mesh(boxGeo(0.34 * size, 0.55 * size, 0.16), bodyMat, 0, 0.02 * size, 0));
  const neckLen = 0.9 * size;
  g.add(mesh(boxGeo(0.09 * size, neckLen, 0.07), MAT.woodDark, 0, 0.62 * size + neckLen / 2, 0.02));
  g.add(mesh(boxGeo(0.16 * size, 0.24 * size, 0.07), MAT.woodDark, 0, 0.7 * size + neckLen, 0.02));
  g.add(mesh(torusGeo(0.09 * size, 0.025, 6, 12), MAT.woodDark, 0, 0.76 * size + neckLen, 0.02));
  g.add(mesh(boxGeo(0.025 * size, neckLen * 0.9, 0.02), MAT.black, 0, 0.6 * size + neckLen / 2, 0.065));
  g.add(mesh(boxGeo(0.2 * size, 0.03, 0.04), MAT.black, 0, -0.38 * size, 0.13));
  for (const sx of [-0.05, -0.018, 0.018, 0.05]) {
    g.add(mesh(boxGeo(0.006, 1.55 * size, 0.005), MAT.string, sx * size, 0.25 * size, 0.08));
  }
  g.add(mesh(boxGeo(0.03 * size, 0.14 * size, 0.01), MAT.black, -0.2 * size, -0.05 * size, 0.13, 0, 0, 0.25));
  g.add(mesh(boxGeo(0.03 * size, 0.14 * size, 0.01), MAT.black, 0.2 * size, -0.05 * size, 0.13, 0, 0, -0.25));
  return g;
}

function buildHarp() {
  const g = new THREE.Group();
  g.add(mesh(boxGeo(1.0, 0.14, 0.5), MAT.woodDark, 0, 0, 0));
  g.add(mesh(cylGeo(0.07, 0.08, 2.3, 8), MAT.woodDark, -0.5, 1.15, 0));
  g.add(mesh(boxGeo(1.5, 0.1, 0.12), MAT.woodDark, 0.15, 2.25, 0, 0, 0, -0.25));
  g.add(mesh(boxGeo(0.1, 2.3, 0.12), MAT.woodDark, 0.72, 1.12, 0, 0, 0, 0.18));
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = -0.35 + t * 0.95;
    const top = 2.2 - t * 0.68;
    const h = top - 0.08;
    g.add(mesh(boxGeo(0.008, h, 0.008), MAT.string, x, 0.08 + h / 2, 0.02));
  }
  g.add(mesh(boxGeo(1.05, 0.06, 0.18), MAT.gold, 0, 0.08, 0.01));
  return g;
}

function buildFlute() {
  const g = new THREE.Group();
  g.add(mesh(cylGeo(0.055, 0.06, 1.7, 12), MAT.metal, 0, 0, 0, 0, 0, Math.PI / 2));
  g.add(mesh(cylGeo(0.075, 0.075, 0.09, 12), MAT.metal, -0.87, 0, 0, 0, 0, Math.PI / 2));
  g.add(mesh(cylGeo(0.07, 0.07, 0.08, 12), MAT.metal, 0.87, 0, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) {
    g.add(mesh(cylGeo(0.022, 0.022, 0.01, 8), MAT.black, -0.1 + i * 0.12, 0.058, 0, Math.PI / 2, 0, 0));
  }
  return g;
}

function buildClarinet() {
  const g = new THREE.Group();
  g.add(mesh(cylGeo(0.07, 0.075, 1.0, 12), MAT.black, 0, 0, 0));
  g.add(mesh(coneGeo(0.16, 0.22, 12), MAT.black, 0, -0.6, 0, Math.PI, 0, 0));
  g.add(mesh(boxGeo(0.09, 0.14, 0.07), MAT.black, 0, 0.57, 0, 0, 0, 0.1));
  for (let i = 0; i < 6; i++) {
    g.add(mesh(cylGeo(0.022, 0.022, 0.03, 8), MAT.metal, 0.08, 0.4 - i * 0.15, 0, 0, 0, Math.PI / 2));
  }
  return g;
}

function buildSax() {
  const g = new THREE.Group();
  g.add(mesh(cylGeo(0.075, 0.08, 0.85, 12), MAT.gold, 0, 0.1, 0));
  g.add(mesh(cylGeo(0.06, 0.07, 0.4, 12), MAT.gold, 0.12, 0.64, 0, 0, 0, 0.6));
  g.add(mesh(coneGeo(0.26, 0.35, 14), MAT.gold, 0.19, -0.48, 0.05, Math.PI, 0, -0.2));
  g.add(mesh(boxGeo(0.08, 0.12, 0.07), MAT.black, 0.02, 0.86, 0));
  for (let i = 0; i < 5; i++) {
    g.add(mesh(cylGeo(0.025, 0.025, 0.03, 8), MAT.black, 0.08, 0.36 - i * 0.13, 0, 0, 0, Math.PI / 2));
  }
  return g;
}

function buildTrumpet() {
  const g = new THREE.Group();
  g.add(mesh(cylGeo(0.05, 0.06, 1.1, 12), MAT.gold, 0, 0, 0, 0, 0, Math.PI / 2));
  g.add(mesh(coneGeo(0.26, 0.32, 14), MAT.gold, 0.68, 0, 0, 0, 0, -Math.PI / 2));
  g.add(mesh(cylGeo(0.035, 0.035, 0.12, 8), MAT.metal, -0.6, 0, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) {
    g.add(mesh(cylGeo(0.035, 0.035, 0.28, 8), MAT.metal, -0.12 + i * 0.12, 0.12, 0));
    g.add(mesh(cylGeo(0.045, 0.045, 0.03, 8), MAT.white, -0.12 + i * 0.12, 0.27, 0));
  }
  return g;
}

function buildTrombone() {
  const g = new THREE.Group();
  g.add(mesh(cylGeo(0.05, 0.06, 1.5, 12), MAT.gold, 0, 0, 0, 0, 0, Math.PI / 2));
  g.add(mesh(cylGeo(0.035, 0.04, 1.0, 10), MAT.metal, 0, -0.16, 0, 0, 0, Math.PI / 2));
  g.add(mesh(coneGeo(0.3, 0.4, 14), MAT.gold, 0.85, 0, 0, 0, 0, -Math.PI / 2));
  g.add(mesh(boxGeo(0.12, 0.05, 0.3), MAT.metal, 0.42, -0.12, 0));
  return g;
}

function buildHarmonica() {
  const g = new THREE.Group();
  g.add(mesh(boxGeo(0.7, 0.12, 0.11), MAT.metal, 0, 0, 0));
  g.add(mesh(boxGeo(0.72, 0.04, 0.08), MAT.gold, 0, 0.07, 0));
  for (let i = 0; i < 10; i++) {
    g.add(mesh(boxGeo(0.03, 0.025, 0.02), MAT.black, -0.3 + i * 0.067, 0.075, 0.04));
  }
  return g;
}

function buildDrums() {
  const g = new THREE.Group();
  g.add(mesh(cylGeo(0.62, 0.62, 0.46, 20), MAT.red, -0.2, 0.62, 0, Math.PI / 2, 0, 0));
  g.add(mesh(cylGeo(0.34, 0.34, 0.26, 16), MAT.white, 0.62, 0.48, 0.1));
  g.add(mesh(cylGeo(0.26, 0.26, 0.24, 14), MAT.white, 0.72, 0.76, -0.32));
  g.add(mesh(cylGeo(0.24, 0.24, 0.2, 14), MAT.white, 0.38, 0.78, -0.38));
  g.add(mesh(cylGeo(0.42, 0.42, 0.035, 20), MAT.gold, 0.9, 1.18, -0.1, 0.3, 0, 0.2));
  g.add(mesh(cylGeo(0.32, 0.32, 0.03, 18), MAT.gold, 0.28, 1.1, -0.52, -0.2, 0, -0.2));
  for (const [x, z, h] of [[0.62, 0.1, 0.46], [0.72, -0.32, 0.7], [0.38, -0.38, 0.7], [0.9, -0.1, 1.1], [0.28, -0.52, 1.02]]) {
    g.add(mesh(cylGeo(0.02, 0.02, h, 8), MAT.darkMetal, x, h / 2, z));
  }
  g.add(mesh(boxGeo(0.04, 0.65, 0.04), MAT.woodLight, 0.95, 0.35, 0.28, 0, 0, 0.35));
  g.add(mesh(boxGeo(0.04, 0.65, 0.04), MAT.woodLight, -0.75, 0.35, 0.28, 0, 0, -0.35));
  return g;
}

function buildBongo() {
  const g = new THREE.Group();
  for (const [x, r, h] of [[-0.18, 0.22, 0.38], [0.18, 0.19, 0.34]]) {
    g.add(mesh(cylGeo(r, r * 0.86, h, 16), MAT.wood, x, h / 2, 0));
    g.add(mesh(cylGeo(r * 1.02, r * 1.02, 0.03, 16), MAT.white, x, h + 0.01, 0));
  }
  g.add(mesh(boxGeo(0.5, 0.06, 0.2), MAT.woodDark, 0, 0.02, 0));
  return g;
}

function buildMaracas() {
  const g = new THREE.Group();
  for (const [x, rz] of [[-0.18, 0.25], [0.18, -0.25]]) {
    const handle = mesh(cylGeo(0.035, 0.045, 0.4, 8), MAT.woodDark, x, 0.2, 0, 0, 0, rz);
    g.add(handle);
    g.add(mesh(sphereGeo(0.14, 12, 10), MAT.woodLight, x + Math.sin(rz) * -0.22, 0.44, 0));
  }
  return g;
}

function buildXylophone() {
  const g = new THREE.Group();
  g.add(mesh(boxGeo(1.25, 0.08, 0.5), MAT.woodDark, 0, 0.1, 0));
  for (let i = 0; i < 8; i++) {
    const len = 0.72 - i * 0.055;
    g.add(mesh(boxGeo(0.11, 0.06, len), MAT.woodLight, -0.56 + i * 0.16, 0.17, 0));
  }
  g.add(mesh(boxGeo(0.04, 0.04, 0.7), MAT.woodDark, 0, 0.02, 0.32));
  g.add(mesh(boxGeo(0.04, 0.04, 0.7), MAT.woodDark, 0, 0.02, -0.32));
  g.add(mesh(cylGeo(0.02, 0.02, 0.7, 8), MAT.woodLight, 0.7, 0.2, 0.2, 0, 0, 0.5));
  g.add(mesh(cylGeo(0.02, 0.02, 0.7, 8), MAT.woodLight, 0.78, 0.2, -0.2, 0, 0, 0.5));
  return g;
}

function buildPiano() {
  const g = new THREE.Group();
  g.add(mesh(boxGeo(1.7, 0.7, 0.9), MAT.black, 0, 0.9, 0));
  g.add(mesh(boxGeo(1.75, 0.08, 0.95), MAT.woodDark, 0, 1.28, 0));
  g.add(mesh(boxGeo(1.55, 0.1, 0.32), MAT.white, 0, 1.24, 0.32));
  for (let i = 0; i < 14; i++) {
    g.add(mesh(boxGeo(0.035, 0.04, 0.16), MAT.black, -0.68 + i * 0.105, 1.31, 0.25));
  }
  for (const [x, z] of [[-0.72, -0.3], [0.72, -0.3], [-0.72, 0.3], [0.72, 0.3]]) {
    g.add(mesh(boxGeo(0.07, 0.55, 0.07), MAT.black, x, 0.28, z));
  }
  g.add(mesh(boxGeo(1.4, 0.05, 0.05), MAT.gold, 0, 0.55, 0.48));
  return g;
}

function buildSynth() {
  const g = new THREE.Group();
  g.add(mesh(boxGeo(1.5, 0.16, 0.55), MAT.blue, 0, 0.16, 0));
  g.add(mesh(boxGeo(1.42, 0.04, 0.2), MAT.white, 0, 0.25, 0.12));
  for (let i = 0; i < 15; i++) {
    g.add(mesh(boxGeo(0.05, 0.015, 0.12), MAT.black, -0.66 + i * 0.094, 0.275, 0.1));
  }
  for (let i = 0; i < 5; i++) {
    g.add(mesh(cylGeo(0.04, 0.04, 0.04, 8), MAT.black, -0.42 + i * 0.17, 0.26, -0.14));
  }
  g.add(mesh(boxGeo(0.5, 0.03, 0.16), MAT.gold, 0.33, 0.25, -0.13));
  return g;
}

export function getInstrument(id) {
  return INSTRUMENT_CATALOG.find((item) => item.id === id) || null;
}

export function instrumentHold(id) {
  return HOLD_OVERRIDES[id] || HOLD_BY_FAMILY[(getInstrument(id) || {}).family] || HOLD_BY_FAMILY['Cuerda'];
}

export function createInstrumentModel(id) {
  const item = getInstrument(id);
  const kind = item ? item.model : 'guitarAcoustic';
  let group;
  switch (kind) {
    case 'guitarAcoustic': group = buildGuitar('guitarAcoustic'); break;
    case 'guitarElectric': group = buildGuitar('guitarElectric'); break;
    case 'bass': group = buildGuitar('bass'); break;
    case 'ukulele': group = buildGuitar('ukulele'); break;
    case 'violin': group = buildViolin('violin'); break;
    case 'cello': group = buildViolin('cello'); break;
    case 'doublebass': group = buildViolin('doublebass'); break;
    case 'harp': group = buildHarp(); break;
    case 'flute': group = buildFlute(); break;
    case 'clarinet': group = buildClarinet(); break;
    case 'sax': group = buildSax(); break;
    case 'trumpet': group = buildTrumpet(); break;
    case 'trombone': group = buildTrombone(); break;
    case 'harmonica': group = buildHarmonica(); break;
    case 'drums': group = buildDrums(); break;
    case 'bongo': group = buildBongo(); break;
    case 'maracas': group = buildMaracas(); break;
    case 'xylophone': group = buildXylophone(); break;
    case 'piano': group = buildPiano(); break;
    case 'synth': group = buildSynth(); break;
    default: group = buildGuitar('guitarAcoustic'); break;
  }
  group.name = 'instrument_' + id;
  group.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = false;
      node.receiveShadow = false;
    }
  });
  return group;
}
