// zooAbundancia.js - Recorrido interactivo del Zoológico de la Abundancia (145, -545).
// Incluye: 8 especies low-poly articuladas, origen real + lore en Hikland,
// animaciones de caminata/respiración, reacciones por temperamento al acercarse,
// atriles educativos y guía de campo interactiva con progreso persistido.

import * as THREE from 'three';

export const ZOO_CENTER = { x: 145, z: -545 };
const ZOO_PROGRESS_KEY = 'hikland_zoo_guide_v1';

export const ZOO_SPECIES = [
  {
    id: 'elephant',
    name: 'Elefante Africano de Sabana',
    scientific: 'Loxodonta africana',
    icon: '🐘',
    enclosure: 'Recinto Sabana Gigante',
    temperament: 'curious',
    temperamentLabel: 'Pasivo · Curioso',
    reactionDesc: 'Al acercarte se detiene, agita sus grandes orejas para saludar y levanta suavemente la trompa para olfatear tu presencia.',
    hiklandOrigin: 'Rescatado de las praderas secas del sur del Valle del Sol antes de una gran temporada de sequía.',
    realOrigin: 'África subsahariana (sabanas, bosques abiertos y pastizales de Kenia, Tanzania, Botsuana y Sudáfrica).',
    stats: {
      size: '3.2 – 4.0 m de alto · hasta 6 toneladas',
      diet: 'Herbívoro (pasto, corteza, ramas y fruta)',
      lifespan: '60 – 70 años en libertad',
      status: 'En peligro (UICN)'
    },
    facts: [
      'Su trompa tiene más de 40,000 músculos y puede recoger desde un grano pequeño hasta troncos pesados.',
      'Sus orejas enormes funcionan como radiadores naturales para enfriar su sangre bajo el sol.',
      'Se comunican con infrasonidos que viajan varios kilómetros a través del suelo.'
    ],
    accent: 0xc8b082
  },
  {
    id: 'giraffe',
    name: 'Jirafa Reticulada',
    scientific: 'Giraffa reticulata',
    icon: '🦒',
    enclosure: 'Recinto Acacias Altas',
    temperament: 'curious',
    temperamentLabel: 'Pasiva · Serena',
    reactionDesc: 'Inclina lentamente su largo cuello hacia ti para observarte desde arriba con calma.',
    hiklandOrigin: 'Llegó desde las colinas altas cercanas al Country y las Mesetas de Arua, donde alcanza las copas más elevadas.',
    realOrigin: 'África Oriental (norte de Kenia, sur de Etiopía y Somalia).',
    stats: {
      size: '4.5 – 5.5 m de alto · 800 – 1,200 kg',
      diet: 'Herbívora (hojas de acacia y brotes altos)',
      lifespan: '20 – 25 años en libertad',
      status: 'En peligro (UICN)'
    },
    facts: [
      'Su cuello tiene exactamente 7 vértebras cervicales, el mismo número que un ser humano, pero mucho más largas.',
      'Su lengua mide casi 50 cm y es de color azul oscuro para protegerse de las quemaduras solares.',
      'El patrón de sus manchas es único en cada individuo, como una huella digital.'
    ],
    accent: 0xd8a83e
  },
  {
    id: 'lion',
    name: 'León de la Sabana',
    scientific: 'Panthera leo',
    icon: '🦁',
    enclosure: 'Recinto Roca del Alba',
    temperament: 'territorial',
    temperamentLabel: 'Reactivo · Territorial',
    reactionDesc: 'Al invadir su distancia personal fija la mirada, camina hacia el borde del recinto, agita la cola con tensión y hace un amago de rugido.',
    hiklandOrigin: 'Descendiente de los guardianes dorados del Valle de la Muerte y la Sierra, resguardado aquí tras cerrar la antigua ruta minera.',
    realOrigin: 'África oriental y meridional (Serengeti, Masái Mara, Kruger y sabanas abiertas).',
    stats: {
      size: '1.1 – 1.2 m al hombro · 150 – 250 kg',
      diet: 'Carnívoro (caza en manada)',
      lifespan: '10 – 14 años en libertad',
      status: 'Vulnerable (UICN)'
    },
    facts: [
      'Es el único felino que vive en grupos sociales organizados llamados manadas.',
      'El rugido de un león puede escucharse hasta a 8 kilómetros de distancia.',
      'Duermen entre 16 y 20 horas al día para conservar energía.'
    ],
    accent: 0xc97b2c
  },
  {
    id: 'zebra',
    name: 'Cebra de Llanura',
    scientific: 'Equus quagga',
    icon: '🦓',
    enclosure: 'Recinto Llanura Rayada',
    temperament: 'skittish',
    temperamentLabel: 'Tímida · Alerta',
    reactionDesc: 'Si te acercas demasiado, levanta las orejas y trota con agilidad hacia el lado opuesto del recinto para mantener distancia segura.',
    hiklandOrigin: 'Originaria de los extensos Campos de la Abundancia, junto al antiguo Camino del Río.',
    realOrigin: 'África oriental y austral (sabanas y praderas desde Etiopía hasta Sudáfrica).',
    stats: {
      size: '1.2 – 1.4 m al hombro · 250 – 350 kg',
      diet: 'Herbívora (gramíneas y hierbas bajas)',
      lifespan: '20 – 25 años en libertad',
      status: 'Casi amenazada (UICN)'
    },
    facts: [
      'Sus rayas ayudan a confundir a los depredadores cuando corren juntas y también repelen moscas picadoras.',
      'Pueden correr hasta 65 km/h en ráfagas cortas y duermen de pie para huir rápido.',
      'Al igual que las huellas humanas, no existen dos cebras con el mismo patrón de rayas.'
    ],
    accent: 0xd9d4c7
  },
  {
    id: 'flamingo',
    name: 'Flamenco Americano',
    scientific: 'Phoenicopterus ruber',
    icon: '🦩',
    enclosure: 'Laguna del Flamenco',
    temperament: 'social',
    temperamentLabel: 'Social · Tranquilo',
    reactionDesc: 'Mantiene la calma en la laguna, balanceando suavemente su cuello en forma de “S” mientras se equilibra en sus largas patas.',
    hiklandOrigin: 'Ave migratoria que descansa en las aguas someras y salinas de la Costa de Ensenarua y el Malecón.',
    realOrigin: 'Caribe, península de Yucatán (México), islas Galápagos y costas del norte de Sudamérica.',
    stats: {
      size: '1.2 – 1.45 m de alto · 2 – 4 kg',
      diet: 'Omnívoro filtrador (algas, crustáceos y larvas)',
      lifespan: '20 – 30 años (más en cuidado humano)',
      status: 'Preocupación menor (UICN)'
    },
    facts: [
      'Nacen de color gris o blanco; obtienen su tono rosado de los carotenoides de los crustáceos que comen.',
      'Se alimentan con el pico invertido, usando su lengua como una bomba para filtrar el agua.',
      'Suelen descansar sobre una sola pata para conservar calor corporal y ahorrar energía muscular.'
    ],
    accent: 0xef8aa8
  },
  {
    id: 'jaguar',
    name: 'Jaguar Mexicano',
    scientific: 'Panthera onca',
    icon: '🐆',
    enclosure: 'Recinto Selva Mística',
    temperament: 'territorial',
    temperamentLabel: 'Sigiloso · Territorial',
    reactionDesc: 'Cuando te acercas baja los hombros en postura de acecho, fija su mirada ámbar sobre ti y sacude la punta de la cola.',
    hiklandOrigin: 'Guardián legendario de la espesura entre Golems de la Unión y el Jardín Sagrado.',
    realOrigin: 'América Latina (selvas y humedales de México —Yucatán, Chiapas, Sinaloa— hasta el Amazonas y el norte de Argentina).',
    stats: {
      size: '0.7 – 0.8 m al hombro · 56 – 96 kg',
      diet: 'Carnívoro (depredador tope)',
      lifespan: '12 – 15 años en libertad',
      status: 'Casi amenazada (UICN)'
    },
    facts: [
      'Es el felino más grande de América y posee la mordida más potente en proporción a su tamaño.',
      'A diferencia de muchos felinos, es un excelente nadador que disfruta los ríos y lagunas.',
      'Fue símbolo sagrado de fuerza y noche para las culturas maya y mexica.'
    ],
    accent: 0xd49a3a
  },
  {
    id: 'desert_fox',
    name: 'Zorro del Desierto (Kit)',
    scientific: 'Vulpes macrotis',
    icon: '🦊',
    enclosure: 'Recinto Dunas del Sol',
    temperament: 'skittish',
    temperamentLabel: 'Ágil · Esquivo',
    reactionDesc: 'Orientas sus enormes orejas hacia tu dirección y se escabulle con pasitos rápidos lejos de la cerca.',
    hiklandOrigin: 'Nativo de las Dunas del Sol y las laderas áridas de Baja California / Ensenarua.',
    realOrigin: 'Desiertos de Sonora, Mojave, Baja California (noroeste de México) y suroeste de EE. UU.',
    stats: {
      size: '30 cm de alto · 1.5 – 3 kg',
      diet: 'Omnívoro (roedores, insectos, lagartijas y frutos)',
      lifespan: '5 – 7 años en libertad',
      status: 'Preocupación menor (UICN)'
    },
    facts: [
      'Sus orejas desproporcionadamente grandes detectan insectos bajo la arena y disipan el calor del desierto.',
      'Casi no necesita beber agua libre: obtiene la mayor parte de la humedad de sus presas.',
      'Es principalmente nocturno para evitar las temperaturas extremas del mediodía.'
    ],
    accent: 0xd99b52
  },
  {
    id: 'deer',
    name: 'Venado Cola Blanca',
    scientific: 'Odocoileus virginianus',
    icon: '🦌',
    enclosure: 'Recinto Bosque Templado',
    temperament: 'skittish',
    temperamentLabel: 'Pasivo · Tímido',
    reactionDesc: 'Deja de pastar inmediatamente, levanta la cabeza y las astas para vigilarte y retrocede con pasos suaves.',
    hiklandOrigin: 'Habita los bosques templados de Villa de la Abundancia y las laderas altas del Cerro de Chapultepec.',
    realOrigin: 'América del Norte, México, Centroamérica y parte de Sudamérica.',
    stats: {
      size: '0.9 – 1.05 m al hombro · 45 – 100 kg',
      diet: 'Herbívoro (hojas, bellotas, brotes y hongos)',
      lifespan: '6 – 10 años en libertad',
      status: 'Preocupación menor (UICN)'
    },
    facts: [
      'Al sentir peligro levanta su cola mostrando la parte inferior blanca como señal de alerta para la manada.',
      'Los machos mudan y regeneran sus astas cada año; es el tejido óseo de crecimiento más rápido de la naturaleza.',
      'Puede dar saltos de hasta 2.5 metros de altura y nadar con gran destreza.'
    ],
    accent: 0x9c6c42
  }
];

function flatMat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness != null ? o.roughness : 0.88,
    metalness: o.metalness != null ? o.metalness : 0,
    flatShading: true,
    emissive: o.emissive || 0x000000,
    emissiveIntensity: o.emissiveIntensity || 0
  });
}

function addM(parent, geo, mat, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  if (o.sx != null) m.scale.set(o.sx, o.sy != null ? o.sy : o.sx, o.sz != null ? o.sz : o.sx);
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeLeg(parent, geo, mat, lx, ly, lz, w, h, d, hoofMat, hoofH = 0.14) {
  const piv = new THREE.Group();
  piv.position.set(lx, ly, lz);
  const leg = new THREE.Mesh(geo, mat);
  leg.scale.set(w, h, d);
  leg.position.y = -h * 0.5;
  leg.receiveShadow = true;
  piv.add(leg);
  if (hoofMat) {
    const hoof = new THREE.Mesh(geo, hoofMat);
    hoof.scale.set(w * 1.06, hoofH, d * 1.08);
    hoof.position.y = -h + hoofH * 0.48;
    piv.add(hoof);
  }
  parent.add(piv);
  return piv;
}

// ---------- MODELOS LOW-POLY ARTICULADOS ----------
const GEO_BOX = new THREE.BoxGeometry(1, 1, 1);
const GEO_SPH = new THREE.IcosahedronGeometry(0.5, 1);
const GEO_CYL = new THREE.CylinderGeometry(0.45, 0.52, 1, 7);
const GEO_CONE = new THREE.ConeGeometry(0.5, 1, 5);

function createLowPolyAnimal(speciesId, scale = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // pecho/torso para respiración aislada
  root.add(body);
  const eyeMat = flatMat(0x181818, { roughness: 0.35 });
  const eyeShine = flatMat(0xffffff, { roughness: 0.2, emissive: 0x222222 });
  const legs = [];
  let neck = null;
  let tail = null;
  let trunk = null;
  let ears = [];

  const addEyes = (parent, x, y, z, sep, size = 0.065) => {
    for (const s of [-1, 1]) {
      addM(parent, GEO_BOX, eyeMat, x, y, z + s * sep, { sx: size, sy: size * 1.1, sz: size });
      addM(parent, GEO_BOX, eyeShine, x + size * 0.35, y + size * 0.22, z + s * sep + s * size * 0.12, { sx: size * 0.32 });
    }
  };

  if (speciesId === 'elephant') {
    const gray = flatMat(0x888d92);
    const dark = flatMat(0x63686d);
    const ivory = flatMat(0xf4ecd8, { roughness: 0.55 });
    // Cuerpo facetado + grupa + pecho
    addM(body, GEO_SPH, gray, 0, 1.45, 0, { sx: 2.35, sy: 1.55, sz: 1.48 });
    addM(body, GEO_SPH, dark, -0.78, 1.38, 0, { sx: 1.18, sy: 1.28, sz: 1.28 });
    // Cabeza / cuello
    neck = new THREE.Group();
    neck.position.set(1.05, 1.72, 0);
    addM(neck, GEO_SPH, gray, 0.35, 0.15, 0, { sx: 1.05, sy: 1.08, sz: 0.98 });
    addM(neck, GEO_SPH, gray, 0.55, 0.35, 0, { sx: 0.78, sy: 0.72, sz: 0.72 });
    addEyes(neck, 0.72, 0.26, 0, 0.34, 0.085);
    // Orejas grandes animables
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.18, 0.2, s * 0.42);
      addM(ear, GEO_BOX, dark, -0.1, -0.06, s * 0.36, { sx: 0.14, sy: 0.92, sz: 0.72, rx: -s * 0.15 });
      neck.add(ear);
      ears.push(ear);
    }
    // Trompa articulada
    trunk = new THREE.Group();
    trunk.position.set(0.84, -0.08, 0);
    addM(trunk, GEO_CYL, gray, 0.12, -0.36, 0, { sx: 0.34, sy: 0.78, sz: 0.34, rz: 0.28 });
    addM(trunk, GEO_CYL, dark, 0.28, -0.92, 0, { sx: 0.25, sy: 0.68, sz: 0.25, rz: 0.1 });
    addM(trunk, GEO_SPH, dark, 0.32, -1.26, 0, { sx: 0.22, sy: 0.2, sz: 0.22 });
    neck.add(trunk);
    // Colmillos curvos
    for (const s of [-1, 1]) {
      addM(neck, GEO_CONE, ivory, 0.92, -0.26, s * 0.25, { sx: 0.16, sy: 0.72, sz: 0.16, rz: -2.05 });
    }
    root.add(neck);
    // Cola
    tail = new THREE.Group();
    tail.position.set(-1.26, 1.38, 0);
    addM(tail, GEO_CYL, dark, -0.08, -0.36, 0, { sx: 0.1, sy: 0.72, sz: 0.1, rz: -0.18 });
    addM(tail, GEO_CONE, dark, -0.14, -0.74, 0, { sx: 0.18, sy: 0.24, sz: 0.18, rz: Math.PI });
    root.add(tail);
    // 4 patas columna
    for (const [lx, lz] of [[0.62, -0.42], [0.62, 0.42], [-0.62, -0.42], [-0.62, 0.42]]) {
      legs.push(makeLeg(root, GEO_CYL, dark, lx, 1.05, lz, 0.42, 1.05, 0.42, flatMat(0x55585c), 0.14));
    }
  } else if (speciesId === 'giraffe') {
    const gold = flatMat(0xe0ae46);
    const spot = flatMat(0x8a5422);
    const dark = flatMat(0x46301b);
    addM(body, GEO_BOX, gold, 0, 1.85, 0, { sx: 1.85, sy: 0.88, sz: 0.78 });
    // Manchas reticuladas
    const spots = [[-0.55, 1.98, 0.39], [-0.15, 1.72, 0.39], [0.35, 1.95, 0.39], [0.62, 1.78, 0.39],
                   [-0.5, 1.92, -0.39], [0.0, 1.75, -0.39], [0.42, 1.98, -0.39]];
    for (const [sx, sy, sz] of spots) addM(body, GEO_BOX, spot, sx, sy, sz, { sx: 0.28, sy: 0.26, sz: 0.05 });
    neck = new THREE.Group();
    neck.position.set(0.76, 2.08, 0);
    addM(neck, GEO_CYL, gold, 0.28, 1.15, 0, { sx: 0.44, sy: 2.38, sz: 0.42, rz: -0.22 });
    // Crin dorsal
    addM(neck, GEO_BOX, dark, 0.04, 1.12, 0, { sx: 0.12, sy: 2.15, sz: 0.12, rz: -0.22 });
    // Manchas en cuello
    addM(neck, GEO_BOX, spot, 0.18, 0.75, 0.19, { sx: 0.2, sy: 0.26, sz: 0.05 });
    addM(neck, GEO_BOX, spot, 0.36, 1.48, -0.19, { sx: 0.22, sy: 0.28, sz: 0.05 });
    // Cabeza
    addM(neck, GEO_BOX, gold, 0.62, 2.32, 0, { sx: 0.56, sy: 0.34, sz: 0.36 });
    addM(neck, GEO_BOX, gold, 0.96, 2.26, 0, { sx: 0.34, sy: 0.22, sz: 0.26 });
    addM(neck, GEO_BOX, dark, 1.14, 2.24, 0, { sx: 0.08, sy: 0.14, sz: 0.22 });
    addEyes(neck, 0.74, 2.38, 0, 0.16, 0.065);
    // Osiconos
    for (const s of [-1, 1]) {
      addM(neck, GEO_CYL, spot, 0.52, 2.6, s * 0.11, { sx: 0.08, sy: 0.32, sz: 0.08 });
      addM(neck, GEO_SPH, dark, 0.52, 2.78, s * 0.11, { sx: 0.12 });
      const ear = new THREE.Group();
      ear.position.set(0.46, 2.42, s * 0.18);
      addM(ear, GEO_CONE, gold, -0.06, 0.04, s * 0.12, { sx: 0.12, sy: 0.24, sz: 0.1, rx: s * 1.1 });
      neck.add(ear);
      ears.push(ear);
    }
    root.add(neck);
    tail = new THREE.Group();
    tail.position.set(-0.92, 1.9, 0);
    addM(tail, GEO_CYL, gold, -0.06, -0.45, 0, { sx: 0.08, sy: 0.9, sz: 0.08, rz: -0.15 });
    addM(tail, GEO_CONE, dark, -0.12, -0.92, 0, { sx: 0.14, sy: 0.22, sz: 0.14, rz: Math.PI });
    root.add(tail);
    for (const [lx, lz] of [[0.62, -0.25], [0.62, 0.25], [-0.62, -0.25], [-0.62, 0.25]]) {
      legs.push(makeLeg(root, GEO_CYL, gold, lx, 1.5, lz, 0.19, 1.5, 0.19, dark, 0.14));
    }
  } else if (speciesId === 'lion') {
    const gold = flatMat(0xd4963a);
    const mane = flatMat(0x6c3818);
    const dark = flatMat(0x3a2414);
    const muzzle = flatMat(0xf0d6a4);
    addM(body, GEO_BOX, gold, 0, 0.98, 0, { sx: 1.72, sy: 0.72, sz: 0.72 });
    addM(body, GEO_SPH, gold, 0.56, 1.02, 0, { sx: 0.85, sy: 0.78, sz: 0.82 });
    neck = new THREE.Group();
    neck.position.set(0.84, 1.12, 0);
    addM(neck, GEO_SPH, mane, 0.08, 0.08, 0, { sx: 1.05, sy: 1.08, sz: 0.98 });
    addM(neck, GEO_BOX, gold, 0.36, 0.06, 0, { sx: 0.52, sy: 0.48, sz: 0.48 });
    addM(neck, GEO_BOX, muzzle, 0.62, -0.02, 0, { sx: 0.24, sy: 0.22, sz: 0.32 });
    addM(neck, GEO_BOX, dark, 0.74, 0.03, 0, { sx: 0.08, sy: 0.09, sz: 0.12 });
    addEyes(neck, 0.55, 0.16, 0, 0.16, 0.065);
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.28, 0.38, s * 0.24);
      addM(ear, GEO_SPH, mane, 0, 0, 0, { sx: 0.18 });
      neck.add(ear);
      ears.push(ear);
    }
    root.add(neck);
    tail = new THREE.Group();
    tail.position.set(-0.88, 1.04, 0);
    addM(tail, GEO_CYL, gold, -0.35, -0.1, 0, { sx: 0.09, sy: 0.78, sz: 0.09, rz: 1.2 });
    addM(tail, GEO_SPH, dark, -0.74, -0.22, 0, { sx: 0.18, sy: 0.16, sz: 0.16 });
    root.add(tail);
    for (const [lx, lz] of [[0.56, -0.25], [0.56, 0.25], [-0.56, -0.25], [-0.56, 0.25]]) {
      legs.push(makeLeg(root, GEO_CYL, gold, lx, 0.76, lz, 0.23, 0.76, 0.23, flatMat(0xba7d2b), 0.11));
    }
  } else if (speciesId === 'zebra') {
    const white = flatMat(0xf4f1e8);
    const black = flatMat(0x262626);
    addM(body, GEO_BOX, white, 0, 1.06, 0, { sx: 1.72, sy: 0.72, sz: 0.66 });
    for (let i = -3; i <= 3; i++) {
      addM(body, GEO_BOX, black, i * 0.22, 1.07, 0, { sx: 0.085, sy: 0.74, sz: 0.69 });
    }
    neck = new THREE.Group();
    neck.position.set(0.76, 1.22, 0);
    addM(neck, GEO_CYL, white, 0.22, 0.34, 0, { sx: 0.38, sy: 0.78, sz: 0.36, rz: -0.42 });
    addM(neck, GEO_BOX, black, 0.06, 0.36, 0, { sx: 0.1, sy: 0.72, sz: 0.1, rz: -0.42 });
    addM(neck, GEO_BOX, white, 0.48, 0.62, 0, { sx: 0.56, sy: 0.34, sz: 0.34 });
    addM(neck, GEO_BOX, black, 0.76, 0.56, 0, { sx: 0.24, sy: 0.24, sz: 0.32 });
    addEyes(neck, 0.56, 0.68, 0, 0.15, 0.06);
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.32, 0.82, s * 0.12);
      addM(ear, GEO_CONE, white, 0, 0.12, 0, { sx: 0.1, sy: 0.26, sz: 0.08, rz: 0.18 });
      neck.add(ear);
      ears.push(ear);
    }
    root.add(neck);
    tail = new THREE.Group();
    tail.position.set(-0.88, 1.12, 0);
    addM(tail, GEO_CYL, black, -0.14, -0.32, 0, { sx: 0.09, sy: 0.68, sz: 0.09, rz: -0.38 });
    root.add(tail);
    for (const [lx, lz] of [[0.58, -0.22], [0.58, 0.22], [-0.58, -0.22], [-0.58, 0.22]]) {
      legs.push(makeLeg(root, GEO_CYL, white, lx, 0.82, lz, 0.17, 0.82, 0.17, black, 0.12));
    }
  } else if (speciesId === 'flamingo') {
    const pink = flatMat(0xf48da9);
    const pinkDark = flatMat(0xd45b82);
    const black = flatMat(0x262626);
    addM(body, GEO_SPH, pink, 0, 1.28, 0, { sx: 0.82, sy: 0.56, sz: 0.52 });
    addM(body, GEO_SPH, pinkDark, -0.08, 1.32, 0.22, { sx: 0.54, sy: 0.34, sz: 0.16 });
    addM(body, GEO_SPH, pinkDark, -0.08, 1.32, -0.22, { sx: 0.54, sy: 0.34, sz: 0.16 });
    neck = new THREE.Group();
    neck.position.set(0.32, 1.38, 0);
    addM(neck, GEO_CYL, pink, 0.1, 0.42, 0, { sx: 0.12, sy: 0.85, sz: 0.12, rz: -0.22 });
    addM(neck, GEO_CYL, pink, 0.18, 0.92, 0, { sx: 0.1, sy: 0.46, sz: 0.1, rz: 0.15 });
    addM(neck, GEO_SPH, pinkDark, 0.22, 1.18, 0, { sx: 0.28, sy: 0.24, sz: 0.24 });
    addM(neck, GEO_CONE, black, 0.39, 1.12, 0, { sx: 0.12, sy: 0.32, sz: 0.1, rz: -1.9 });
    addEyes(neck, 0.28, 1.21, 0, 0.11, 0.042);
    root.add(neck);
    for (const s of [-1, 1]) {
      legs.push(makeLeg(root, GEO_CYL, pinkDark, -0.04, 1.05, s * 0.13, 0.065, 1.05, 0.065, black, 0.06));
    }
  } else if (speciesId === 'jaguar') {
    const amber = flatMat(0xdca03c);
    const spot = flatMat(0x2a1c12);
    const cream = flatMat(0xf5e8c8);
    addM(body, GEO_BOX, amber, 0, 0.78, 0, { sx: 1.56, sy: 0.56, sz: 0.62 });
    addM(body, GEO_BOX, cream, 0, 0.56, 0, { sx: 1.38, sy: 0.14, sz: 0.48 });
    const rosettes = [[-0.45, 0.84, 0.31], [-0.08, 0.72, 0.31], [0.28, 0.86, 0.31], [0.54, 0.74, 0.31],
                      [-0.4, 0.82, -0.31], [0.05, 0.74, -0.31], [0.42, 0.85, -0.31]];
    for (const [sx, sy, sz] of rosettes) addM(body, GEO_BOX, spot, sx, sy, sz, { sx: 0.16, sy: 0.14, sz: 0.04 });
    neck = new THREE.Group();
    neck.position.set(0.72, 0.88, 0);
    addM(neck, GEO_SPH, amber, 0.18, 0.08, 0, { sx: 0.58, sy: 0.48, sz: 0.52 });
    addM(neck, GEO_BOX, cream, 0.44, -0.02, 0, { sx: 0.24, sy: 0.2, sz: 0.28 });
    addM(neck, GEO_BOX, spot, 0.56, 0.04, 0, { sx: 0.07, sy: 0.08, sz: 0.1 });
    addEyes(neck, 0.38, 0.14, 0, 0.14, 0.06);
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.14, 0.32, s * 0.18);
      addM(ear, GEO_SPH, spot, 0, 0, 0, { sx: 0.14 });
      neck.add(ear);
      ears.push(ear);
    }
    root.add(neck);
    tail = new THREE.Group();
    tail.position.set(-0.78, 0.82, 0);
    addM(tail, GEO_CYL, amber, -0.36, -0.08, 0, { sx: 0.1, sy: 0.82, sz: 0.1, rz: 1.28 });
    addM(tail, GEO_SPH, spot, -0.76, -0.18, 0, { sx: 0.14 });
    root.add(tail);
    for (const [lx, lz] of [[0.52, -0.21], [0.52, 0.21], [-0.52, -0.21], [-0.52, 0.21]]) {
      legs.push(makeLeg(root, GEO_CYL, amber, lx, 0.6, lz, 0.2, 0.6, 0.2, spot, 0.1));
    }
  } else if (speciesId === 'desert_fox') {
    const sand = flatMat(0xdca86e);
    const cream = flatMat(0xf5ebda);
    const dark = flatMat(0x2c241d);
    addM(body, GEO_BOX, sand, 0, 0.44, 0, { sx: 0.82, sy: 0.34, sz: 0.36 });
    addM(body, GEO_BOX, cream, 0, 0.32, 0, { sx: 0.72, sy: 0.1, sz: 0.28 });
    neck = new THREE.Group();
    neck.position.set(0.38, 0.52, 0);
    addM(neck, GEO_BOX, sand, 0.12, 0.1, 0, { sx: 0.36, sy: 0.28, sz: 0.3 });
    addM(neck, GEO_CONE, cream, 0.38, 0.06, 0, { sx: 0.22, sy: 0.28, sz: 0.2, rz: -Math.PI / 2 });
    addM(neck, GEO_BOX, dark, 0.5, 0.08, 0, { sx: 0.06, sy: 0.06, sz: 0.07 });
    addEyes(neck, 0.26, 0.14, 0, 0.1, 0.048);
    // Orejas grandes características del zorro del desierto
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.06, 0.24, s * 0.11);
      addM(ear, GEO_CONE, sand, 0, 0.18, s * 0.04, { sx: 0.16, sy: 0.36, sz: 0.08, rx: s * 0.25 });
      neck.add(ear);
      ears.push(ear);
    }
    root.add(neck);
    tail = new THREE.Group();
    tail.position.set(-0.4, 0.46, 0);
    addM(tail, GEO_SPH, sand, -0.28, 0.0, 0, { sx: 0.56, sy: 0.26, sz: 0.24 });
    addM(tail, GEO_SPH, dark, -0.58, -0.02, 0, { sx: 0.22, sy: 0.2, sz: 0.2 });
    root.add(tail);
    for (const [lx, lz] of [[0.26, -0.12], [0.26, 0.12], [-0.26, -0.12], [-0.26, 0.12]]) {
      legs.push(makeLeg(root, GEO_CYL, sand, lx, 0.34, lz, 0.1, 0.34, 0.1, dark, 0.07));
    }
  } else {
    // Venado cola blanca
    const coat = flatMat(0x9c6c42);
    const belly = flatMat(0xf0e4d2);
    const antler = flatMat(0xcab99c);
    const dark = flatMat(0x3a2a1e);
    addM(body, GEO_BOX, coat, 0, 1.0, 0, { sx: 1.38, sy: 0.58, sz: 0.56 });
    addM(body, GEO_BOX, belly, 0, 0.74, 0, { sx: 1.18, sy: 0.16, sz: 0.46 });
    neck = new THREE.Group();
    neck.position.set(0.56, 1.12, 0);
    addM(neck, GEO_CYL, coat, 0.16, 0.34, 0, { sx: 0.28, sy: 0.72, sz: 0.28, rz: -0.35 });
    addM(neck, GEO_BOX, coat, 0.38, 0.64, 0, { sx: 0.44, sy: 0.26, sz: 0.28 });
    addM(neck, GEO_BOX, dark, 0.6, 0.62, 0, { sx: 0.08, sy: 0.1, sz: 0.14 });
    addEyes(neck, 0.44, 0.7, 0, 0.13, 0.052);
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.24, 0.78, s * 0.13);
      addM(ear, GEO_CONE, coat, -0.04, 0.1, s * 0.06, { sx: 0.1, sy: 0.24, sz: 0.08, rx: s * 0.35 });
      neck.add(ear);
      ears.push(ear);
      addM(neck, GEO_CYL, antler, 0.28, 0.94, s * 0.1, { sx: 0.05, sy: 0.46, sz: 0.05, rz: 0.18, rx: s * 0.32 });
      addM(neck, GEO_CYL, antler, 0.34, 1.06, s * 0.2, { sx: 0.04, sy: 0.26, sz: 0.04, rz: -0.35, rx: s * 0.45 });
    }
    root.add(neck);
    tail = new THREE.Group();
    tail.position.set(-0.7, 1.08, 0);
    addM(tail, GEO_CONE, belly, -0.1, 0.08, 0, { sx: 0.18, sy: 0.3, sz: 0.16, rz: 0.85 });
    root.add(tail);
    for (const [lx, lz] of [[0.46, -0.19], [0.46, 0.19], [-0.46, -0.19], [-0.46, 0.19]]) {
      legs.push(makeLeg(root, GEO_CYL, coat, lx, 0.82, lz, 0.12, 0.82, 0.12, dark, 0.1));
    }
  }

  root.scale.setScalar(scale);
  root.userData.zooAnim = { body, neck, tail, trunk, ears, legs };
  return root;
}

function buildPlaque(parent, x, y, z, ry, accentColor) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = ry;
  const wood = flatMat(0x52341c);
  const gold = flatMat(0xc8b082, { metalness: 0.45, roughness: 0.4 });
  const board = flatMat(0x1f1c18);
  const glow = flatMat(accentColor, { emissive: accentColor, emissiveIntensity: 0.45, roughness: 0.4 });

  addM(grp, GEO_CYL, wood, 0, 0.62, 0, { sx: 0.14, sy: 1.24, sz: 0.14 });
  addM(grp, GEO_BOX, gold, 0, 1.22, 0, { sx: 1.32, sy: 0.08, sz: 0.86, rx: -0.52 });
  addM(grp, GEO_BOX, board, 0, 1.26, 0.02, { sx: 1.18, sy: 0.07, sz: 0.72, rx: -0.52 });
  const strip = addM(grp, GEO_BOX, glow, 0, 1.44, -0.26, { sx: 1.12, sy: 0.1, sz: 0.08, rx: -0.52 });
  parent.add(grp);
  return { group: grp, strip, glowMat: glow };
}

export class ZooAbundanciaSystem {
  constructor({ scene, terrain, onDiscover }) {
    this.scene = scene;
    this.terrain = terrain;
    this.onDiscover = typeof onDiscover === 'function' ? onDiscover : null;
    this.group = new THREE.Group();
    this.group.name = 'zoo_abundancia_interactive';
    this.scene.add(this.group);

    this.animals = [];
    this.plaques = [];
    this.time = 0;
    this.nearbyPlaque = null;
    this.modalOpen = false;
    this.activeSpeciesId = null;
    this.discovered = this._loadProgress();

    this._buildAll();
    this._buildHUD();
  }

  _loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(ZOO_PROGRESS_KEY) || '[]');
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (e) {
      return new Set();
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(ZOO_PROGRESS_KEY, JSON.stringify([...this.discovered]));
    } catch (e) { /* noop */ }
  }

  _buildAll() {
    const bx = ZOO_CENTER.x;
    const bz = ZOO_CENTER.z;
    const y0 = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(bx, bz) : 3.5;
    const floorY = y0 + 0.15;

    // 6 recintos organizados alrededor de la fuente central del Zoológico
    const layout = [
      // Recinto NW: Elefantes (centro: bx - 27, bz - 25, w=32, d=22)
      {
        speciesId: 'elephant',
        cx: bx - 27, cz: bz - 25, rx: 11.5, rz: 7.0,
        plaque: { x: bx - 27, z: bz - 12.2, ry: 0 },
        spawns: [{ ox: -4.5, oz: -1, ry: 0.4, s: 1.18 }, { ox: 5.5, oz: 1.8, ry: -2.2, s: 0.92 }]
      },
      // Recinto NE: Jirafas (centro: bx + 28, bz - 25, w=30, d=22)
      {
        speciesId: 'giraffe',
        cx: bx + 28, cz: bz - 25, rx: 10.5, rz: 7.0,
        plaque: { x: bx + 28, z: bz - 12.2, ry: 0 },
        spawns: [{ ox: -4, oz: -1.5, ry: 0.7, s: 1.05 }, { ox: 4.5, oz: 2, ry: -1.1, s: 0.92 }]
      },
      // Recinto SW: Leones (centro: bx - 27, bz + 25, w=30, d=22)
      {
        speciesId: 'lion',
        cx: bx - 27, cz: bz + 25, rx: 10.5, rz: 7.0,
        plaque: { x: bx - 27, z: bz + 12.2, ry: Math.PI },
        spawns: [{ ox: -4, oz: 0, ry: -0.5, s: 1.15 }, { ox: 4.8, oz: 1.5, ry: -2.4, s: 0.98 }]
      },
      // Recinto SE (oeste): Cebras
      {
        speciesId: 'zebra',
        cx: bx + 20, cz: bz + 25, rx: 6.2, rz: 6.8,
        plaque: { x: bx + 18, z: bz + 12.2, ry: Math.PI },
        spawns: [{ ox: -1.2, oz: -1.5, ry: 0.3, s: 1.05 }, { ox: 1.5, oz: 2.2, ry: -1.8, s: 0.95 }]
      },
      // Recinto SE (este): Flamencos en la esquina con agua
      {
        speciesId: 'flamingo',
        cx: bx + 36, cz: bz + 25, rx: 5.5, rz: 6.2,
        plaque: { x: bx + 36, z: bz + 12.2, ry: Math.PI },
        spawns: [{ ox: -1.5, oz: -1, ry: 0.5, s: 1.08 }, { ox: 1.4, oz: 0.5, ry: -1.2, s: 1.0 }, { ox: 0.1, oz: 2.4, ry: 2.1, s: 0.94 }]
      },
      // Corredor Norte: Jaguar Mexicano
      {
        speciesId: 'jaguar',
        cx: bx, cz: bz - 31, rx: 6.5, rz: 5.2,
        plaque: { x: bx, z: bz - 22.8, ry: 0 },
        spawns: [{ ox: 0, oz: 0, ry: 1.57, s: 1.18 }]
      },
      // Corredor Sur-Oeste: Zorro del Desierto
      {
        speciesId: 'desert_fox',
        cx: bx - 4, cz: bz + 33, rx: 5.2, rz: 4.5,
        plaque: { x: bx - 4, z: bz + 24.5, ry: Math.PI },
        spawns: [{ ox: -1, oz: 0.5, ry: 0.6, s: 1.25 }, { ox: 1.6, oz: -0.6, ry: -1.5, s: 1.15 }]
      },
      // Corredor Sur-Este: Venado Cola Blanca
      {
        speciesId: 'deer',
        cx: bx + 6, cz: bz + 33, rx: 5.2, rz: 4.5,
        plaque: { x: bx + 6, z: bz + 24.5, ry: Math.PI },
        spawns: [{ ox: 0, oz: 0, ry: -0.8, s: 1.12 }]
      }
    ];

    const speciesMap = new Map(ZOO_SPECIES.map((s) => [s.id, s]));

    // Pequeños hábitats temáticos para especies nuevas (laguna flamencos, roca león, vegetación selva, arena zorro)
    addM(this.group, new THREE.CylinderGeometry(5.8, 6.2, 0.12, 16), flatMat(0x3a9cc7, { roughness: 0.25, metalness: 0.15 }), bx + 36, floorY + 0.02, bz + 25);
    addM(this.group, new THREE.IcosahedronGeometry(2.2, 0), flatMat(0x8e7c66), bx - 31, floorY + 0.65, bz + 28, { sx: 1.8, sy: 0.72, sz: 1.3 });
    addM(this.group, new THREE.BoxGeometry(11.5, 0.08, 9.2), flatMat(0xcfa86a), bx - 4, floorY + 0.01, bz + 33);
    addM(this.group, new THREE.BoxGeometry(13.5, 0.08, 10.6), flatMat(0x2f6b3a), bx, floorY + 0.01, bz - 31);

    for (const zone of layout) {
      const sp = speciesMap.get(zone.speciesId);
      if (!sp) continue;

      const py = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(zone.plaque.x, zone.plaque.z) : y0;
      const pl = buildPlaque(this.group, zone.plaque.x, py + 0.14, zone.plaque.z, zone.plaque.ry, this.discovered.has(sp.id) ? 0x66e3a1 : sp.accent);
      this.plaques.push({ species: sp, x: zone.plaque.x, z: zone.plaque.z, ...pl });

      for (const s of zone.spawns) {
        const ax = zone.cx + s.ox;
        const az = zone.cz + s.oz;
        const ay = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(ax, az) : y0;
        const model = createLowPolyAnimal(sp.id, s.s);
        model.position.set(ax, ay + 0.14, az);
        model.rotation.y = s.ry;
        this.group.add(model);

        this.animals.push({
          species: sp,
          group: model,
          cx: zone.cx, cz: zone.cz, rx: zone.rx, rz: zone.rz,
          x: ax, z: az, y: ay + 0.14,
          yaw: s.ry,
          tx: ax, tz: az,
          wait: 0.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          speed: sp.id === 'elephant' ? 0.55 : sp.id === 'giraffe' ? 0.65 : sp.id === 'desert_fox' ? 1.4 : 0.9,
          mood: 'idle' // 'idle' | 'curious' | 'alert' | 'flee'
        });
      }
    }
  }

  _buildHUD() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hk-zoo-style')) {
      const st = document.createElement('style');
      st.id = 'hk-zoo-style';
      st.textContent = `
        #hk-zoo-prompt {
          position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom) + 92px);
          transform: translateX(-50%); z-index: 320; display: none; align-items: center; gap: 10px;
          padding: 9px 16px; border-radius: 999px; cursor: pointer;
          border: 2px solid #c8b082; background: rgba(20,18,16,0.88); color: #f5efe2;
          font: 700 .8rem 'Segoe UI', system-ui, sans-serif;
          box-shadow: inset 0 0 0 2px rgba(200,176,130,0.22), 0 8px 24px rgba(0,0,0,0.52);
          pointer-events: auto;
        }
        #hk-zoo-prompt.show { display: inline-flex; }
        #hk-zoo-prompt b { color: #f3dfb0; }
        #hk-zoo-modal {
          position: fixed; inset: 0; z-index: 1680; display: none;
          align-items: center; justify-content: center; padding: 16px;
          background: rgba(10, 9, 8, 0.72);
        }
        #hk-zoo-modal.open { display: flex; }
        .hkz-card {
          width: min(520px, 100%); max-height: 88vh; overflow-y: auto;
          border-radius: 18px; border: 2px solid #c8b082;
          background: linear-gradient(160deg, #1d1a16, #13110e); color: #f3ece0;
          padding: 18px 20px; font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: inset 0 0 0 2px rgba(200,176,130,0.2), 0 18px 46px rgba(0,0,0,0.68);
        }
        .hkz-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .hkz-title { display: flex; align-items: center; gap: 10px; }
        .hkz-icon { font-size: 2rem; line-height: 1; }
        .hkz-title h2 { margin: 0; font-size: 1.15rem; color: #f5dfb0; }
        .hkz-sci { font-style: italic; color: #b9ae98; font-size: .78rem; }
        .hkz-badge {
          display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 999px;
          font: 700 .66rem system-ui, sans-serif; letter-spacing: .04em;
          border: 1px solid #c8b082; color: #f5dfb0; background: rgba(200,176,130,0.12);
        }
        .hkz-badge.territorial { border-color: #e07b5a; color: #ffc2ad; background: rgba(224,123,90,0.14); }
        .hkz-badge.skittish { border-color: #88c0d0; color: #cfe9f2; background: rgba(136,192,208,0.14); }
        .hkz-badge.social { border-color: #ef8aa8; color: #ffd1df; background: rgba(239,138,168,0.14); }
        .hkz-close {
          width: 34px; height: 34px; border-radius: 50%; border: 1.5px solid #c8b082;
          background: rgba(255,255,255,0.06); color: #f5efe2; cursor: pointer; font-size: 1rem;
        }
        .hkz-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
        @media (max-width: 520px) { .hkz-grid { grid-template-columns: 1fr; } }
        .hkz-box {
          padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(200,176,130,0.28);
          background: rgba(255,255,255,0.03); font-size: .78rem; line-height: 1.4;
        }
        .hkz-box small { display: block; color: #c8b082; font: 700 .64rem system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 3px; }
        .hkz-facts { margin: 12px 0 0; padding-left: 18px; font-size: .8rem; line-height: 1.48; color: #e8e0d0; }
        .hkz-facts li { margin-bottom: 4px; }
        .hkz-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(200,176,130,0.2); }
        .hkz-prog { font: 700 .74rem system-ui, sans-serif; color: #9fe6b8; }
        .hkz-btn {
          padding: 8px 14px; border-radius: 999px; border: 1.5px solid #c8b082;
          background: rgba(200,176,130,0.18); color: #f5dfb0; cursor: pointer;
          font: 700 .76rem system-ui, sans-serif;
        }
        .hkz-btn:hover { background: rgba(200,176,130,0.3); }
      `;
      document.head.appendChild(st);
    }

    if (!this.promptEl) {
      this.promptEl = document.createElement('button');
      this.promptEl.type = 'button';
      this.promptEl.id = 'hk-zoo-prompt';
      this.promptEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.nearbyPlaque) this.openSpeciesModal(this.nearbyPlaque.species.id);
      });
      document.body.appendChild(this.promptEl);
    }

    if (!this.modalEl) {
      this.modalEl = document.createElement('div');
      this.modalEl.id = 'hk-zoo-modal';
      this.modalEl.addEventListener('click', (e) => {
        if (e.target === this.modalEl) this.closeModal();
      });
      document.body.appendChild(this.modalEl);
    }
  }

  isNearPlaque(px, pz, maxDist = 5.4) {
    let best = null;
    let bestD = maxDist;
    for (const pl of this.plaques) {
      const d = Math.hypot(px - pl.x, pz - pl.z);
      if (d < bestD) { bestD = d; best = pl; }
    }
    return best;
  }

  openNearest() {
    if (!this.nearbyPlaque) return false;
    this.openSpeciesModal(this.nearbyPlaque.species.id);
    return true;
  }

  openSpeciesModal(speciesId) {
    const sp = ZOO_SPECIES.find((s) => s.id === speciesId);
    if (!sp || !this.modalEl) return;
    this.activeSpeciesId = sp.id;
    this.modalOpen = true;

    const isNew = !this.discovered.has(sp.id);
    if (isNew) {
      this.discovered.add(sp.id);
      this._saveProgress();
      const pl = this.plaques.find((p) => p.species.id === sp.id);
      if (pl && pl.glowMat) {
        pl.glowMat.color.setHex(0x66e3a1);
        pl.glowMat.emissive.setHex(0x66e3a1);
      }
      if (this.onDiscover) this.onDiscover(sp, this.discovered.size, ZOO_SPECIES.length);
    }

    const idx = ZOO_SPECIES.findIndex((s) => s.id === sp.id);
    const nextSp = ZOO_SPECIES[(idx + 1) % ZOO_SPECIES.length];

    this.modalEl.innerHTML = `
      <div class="hkz-card">
        <div class="hkz-head">
          <div class="hkz-title">
            <span class="hkz-icon">${sp.icon}</span>
            <div>
              <h2>${sp.name}</h2>
              <div class="hkz-sci">${sp.scientific} · ${sp.enclosure}</div>
              <span class="hkz-badge ${sp.temperament}">${sp.temperamentLabel}</span>
            </div>
          </div>
          <button type="button" class="hkz-close" id="hkz-close-btn" aria-label="Cerrar">✕</button>
        </div>

        <div class="hkz-grid">
          <div class="hkz-box"><small>Origen en Hikland (Lore)</small>${sp.hiklandOrigin}</div>
          <div class="hkz-box"><small>Origen real en la Tierra</small>${sp.realOrigin}</div>
          <div class="hkz-box"><small>Características físicas</small>${sp.stats.size}<br><b>Dieta:</b> ${sp.stats.diet}</div>
          <div class="hkz-box"><small>Vida y conservación</small><b>Longevidad:</b> ${sp.stats.lifespan}<br><b>Estado:</b> ${sp.stats.status}</div>
        </div>

        <div class="hkz-box" style="margin-top:8px;">
          <small>Comportamiento al acercarte</small>
          ${sp.reactionDesc}
        </div>

        <ul class="hkz-facts">
          ${sp.facts.map((f) => `<li>${f}</li>`).join('')}
        </ul>

        <div class="hkz-foot">
          <span class="hkz-prog">Recorrido: ${this.discovered.size}/${ZOO_SPECIES.length} especies descubiertas${isNew ? ' (+10 D)' : ''}</span>
          <button type="button" class="hkz-btn" id="hkz-next-btn">Ver: ${nextSp.icon} ${nextSp.name.split(' ')[0]} →</button>
        </div>
      </div>
    `;
    this.modalEl.classList.add('open');
    const cBtn = this.modalEl.querySelector('#hkz-close-btn');
    if (cBtn) cBtn.addEventListener('click', () => this.closeModal());
    const nBtn = this.modalEl.querySelector('#hkz-next-btn');
    if (nBtn) nBtn.addEventListener('click', () => this.openSpeciesModal(nextSp.id));
  }

  closeModal() {
    this.modalOpen = false;
    if (this.modalEl) this.modalEl.classList.remove('open');
  }

  update(dt, focus) {
    if (!focus) return;
    const distZoo = Math.hypot(focus.x - ZOO_CENTER.x, focus.z - ZOO_CENTER.z);
    if (distZoo > 140) {
      if (this.promptEl && this.promptEl.classList.contains('show')) this.promptEl.classList.remove('show');
      this.nearbyPlaque = null;
      return;
    }

    this.time += dt;

    // Verificar atril educativo cercano
    this.nearbyPlaque = this.modalOpen ? null : this.isNearPlaque(focus.x, focus.z, 5.4);
    if (this.promptEl) {
      if (this.nearbyPlaque) {
        const s = this.nearbyPlaque.species;
        const mark = this.discovered.has(s.id) ? '✓ ' : '';
        this.promptEl.innerHTML = `<span>${s.icon}</span><span>${mark}<b>[E]</b> · Conocer: ${s.name}</span>`;
        this.promptEl.classList.add('show');
      } else {
        this.promptEl.classList.remove('show');
      }
    }

    // Actualizar animación, respiración y reacción por temperamento de cada animal
    for (const a of this.animals) {
      const anim = a.group.userData.zooAnim;
      const dxP = focus.x - a.x;
      const dzP = focus.z - a.z;
      const distP = Math.hypot(dxP, dzP);
      const reactRadius = a.species.temperament === 'territorial' ? 14.5 : 12.5;

      let moving = false;
      let speedMult = 1.0;

      if (distP < reactRadius) {
        if (a.species.temperament === 'territorial') {
          a.mood = 'alert';
          // Se acerca con paso tenso al borde del recinto hacia el jugador
          const clampX = Math.max(a.cx - a.rx + 0.8, Math.min(a.cx + a.rx - 0.8, focus.x));
          const clampZ = Math.max(a.cz - a.rz + 0.8, Math.min(a.cz + a.rz - 0.8, focus.z));
          a.tx = clampX;
          a.tz = clampZ;
          speedMult = 1.35;
        } else if (a.species.temperament === 'skittish') {
          a.mood = 'flee';
          const awayX = a.x - focus.x;
          const awayZ = a.z - focus.z;
          const len = Math.hypot(awayX, awayZ) || 1;
          a.tx = Math.max(a.cx - a.rx + 0.8, Math.min(a.cx + a.rx - 0.8, a.cx + (awayX / len) * (a.rx - 1.0)));
          a.tz = Math.max(a.cz - a.rz + 0.8, Math.min(a.cz + a.rz - 0.8, a.cz + (awayZ / len) * (a.rz - 1.0)));
          speedMult = 1.65;
        } else {
          a.mood = 'curious';
          a.tx = a.x;
          a.tz = a.z;
        }
      } else {
        a.mood = 'idle';
        a.wait -= dt;
        if (a.wait <= 0) {
          a.wait = 2.6 + Math.random() * 4.5;
          a.tx = a.cx + (Math.random() * 2 - 1) * (a.rx - 1.2);
          a.tz = a.cz + (Math.random() * 2 - 1) * (a.rz - 1.2);
        }
      }

      const dx = a.tx - a.x;
      const dz = a.tz - a.z;
      const distT = Math.hypot(dx, dz);

      if (distT > 0.35 && a.mood !== 'curious') {
        const step = Math.min(distT, a.speed * speedMult * dt);
        a.x += (dx / distT) * step;
        a.z += (dz / distT) * step;
        const desiredYaw = Math.atan2(-dz, dx);
        let diff = desiredYaw - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.yaw += diff * Math.min(1, dt * 4.2);
        moving = true;
      } else if (a.mood === 'curious' || a.mood === 'alert') {
        // Girar suavemente para mirar al jugador
        const desiredYaw = Math.atan2(-dzP, dxP);
        let diff = desiredYaw - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.yaw += diff * Math.min(1, dt * 2.8);
      }

      const groundY = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(a.x, a.z) + 0.14 : a.y;
      a.group.position.set(a.x, groundY, a.z);
      a.group.rotation.y = a.yaw;

      if (!anim) continue;

      // Respiración aislada en el torso/pecho
      const breathRate = a.mood === 'alert' ? 3.2 : a.mood === 'flee' ? 4.0 : 1.7;
      const breathAmp = a.mood === 'alert' ? 0.042 : 0.026;
      const breath = 1 + Math.sin(this.time * breathRate + a.phase) * breathAmp;
      anim.body.scale.set(1, breath, 1 + (breath - 1) * 0.7);

      // Caminata contralateral de patas
      const legFreq = moving ? (a.mood === 'flee' ? 11.0 : a.mood === 'alert' ? 8.0 : 5.2) : 0;
      const legAmp = moving ? (a.mood === 'flee' ? 0.5 : 0.34) : 0;
      if (anim.legs.length === 4) {
        const s = moving ? Math.sin(this.time * legFreq + a.phase) * legAmp : 0;
        anim.legs[0].rotation.z += (s - anim.legs[0].rotation.z) * Math.min(1, dt * 8);
        anim.legs[1].rotation.z += (-s - anim.legs[1].rotation.z) * Math.min(1, dt * 8);
        anim.legs[2].rotation.z += (-s - anim.legs[2].rotation.z) * Math.min(1, dt * 8);
        anim.legs[3].rotation.z += (s - anim.legs[3].rotation.z) * Math.min(1, dt * 8);
      } else if (anim.legs.length === 2) {
        const s = moving ? Math.sin(this.time * 5.0 + a.phase) * 0.25 : 0;
        anim.legs[0].rotation.z = s;
        anim.legs[1].rotation.z = a.mood === 'curious' && !moving ? -0.45 : -s;
      }

      // Cuello / cabeza según estado
      if (anim.neck) {
        let targetRx = 0;
        let targetRz = 0;
        if (a.mood === 'curious') {
          if (a.species.id === 'giraffe') targetRz = -0.32 + Math.sin(this.time * 1.4 + a.phase) * 0.05;
          else targetRz = Math.sin(this.time * 1.6 + a.phase) * 0.08;
        } else if (a.mood === 'alert') {
          targetRz = 0.14 + Math.sin(this.time * 6.0 + a.phase) * 0.05;
        } else if (a.species.id === 'deer' && !moving) {
          targetRz = -0.35 + Math.sin(this.time * 1.3 + a.phase) * 0.1;
        } else {
          targetRz = Math.sin(this.time * 1.2 + a.phase) * 0.06;
        }
        anim.neck.rotation.z += (targetRz - anim.neck.rotation.z) * Math.min(1, dt * 4);
        anim.neck.rotation.x += (targetRx - anim.neck.rotation.x) * Math.min(1, dt * 4);
      }

      // Cola
      if (anim.tail) {
        const tFreq = a.mood === 'alert' ? 9.5 : 2.1;
        const tAmp = a.mood === 'alert' ? 0.32 : 0.12;
        anim.tail.rotation.y = Math.sin(this.time * tFreq + a.phase) * tAmp;
      }

      // Trompa del elefante
      if (anim.trunk) {
        const raise = a.mood === 'curious' ? 0.58 + Math.sin(this.time * 2.5 + a.phase) * 0.16 : Math.sin(this.time * 1.2 + a.phase) * 0.18;
        anim.trunk.rotation.z += (raise - anim.trunk.rotation.z) * Math.min(1, dt * 3.5);
      }

      // Orejas
      if (anim.ears.length === 2) {
        const eFreq = a.mood === 'curious' ? 4.5 : a.mood === 'alert' ? 6.0 : 1.4;
        const eAmp = a.species.id === 'elephant' ? (a.mood === 'curious' ? 0.32 : 0.12) : 0.08;
        const eVal = Math.sin(this.time * eFreq + a.phase) * eAmp;
        anim.ears[0].rotation.y = eVal;
        anim.ears[1].rotation.y = -eVal;
      }
    }
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    if (this.promptEl && this.promptEl.parentNode) this.promptEl.parentNode.removeChild(this.promptEl);
    if (this.modalEl && this.modalEl.parentNode) this.modalEl.parentNode.removeChild(this.modalEl);
  }
}
