export const SHOP_META = {
  botanica: {
    id: 'botanica',
    name: 'Boticario de Alquimia Botánica',
    short: 'Boticario',
    sub: 'Olfato · Gusto · Bioquímica',
    sign: 'BOTICARIO',
    signSub: 'ALQUIMIA BOTÁNICA',
    npc: 'Maestra Botánica',
    role: 'herbalist',
    color: '#7ddc8a',
    accent: '#7ddc8a',
    prompt: 'E: entrar al boticario · vende flora y prepara tónicos'
  },
  ilusionismo: {
    id: 'ilusionismo',
    name: 'Casa de Ilusionismo y Cartomagia',
    short: 'Ilusionismo',
    sub: 'Percepción · Destreza · Psicología',
    sign: 'ILUSIONISMO',
    signSub: 'CARTOMAGIA · SIGILO',
    npc: 'Maestro Ilusionista',
    role: 'magician',
    color: '#c58bff',
    accent: '#c58bff',
    prompt: 'E: entrar a la casa de ilusionismo · técnica y sigilo'
  },
  aeronautica: {
    id: 'aeronautica',
    name: 'Taller de Aeronáutica y Vuelo Libre',
    short: 'Aeronáutica',
    sub: 'El Aire · La Gravedad',
    sign: 'AERONÁUTICA',
    signSub: 'COMETAS · PLANEADORES',
    npc: 'Maestra Aeronauta',
    role: 'aeronaut',
    color: '#5ee7ff',
    accent: '#5ee7ff',
    prompt: 'E: entrar al taller de aeronáutica · vuela más lejos'
  },
  optica: {
    id: 'optica',
    name: 'Óptica, Cromática y Galería',
    short: 'Óptica',
    sub: 'La Vista · La Luz',
    sign: 'ÓPTICA',
    signSub: 'LENTES · PINTURA · MARCOS',
    npc: 'Maestro Óptico',
    role: 'optician',
    color: '#6ea8ff',
    accent: '#6ea8ff',
    prompt: 'E: entrar a la óptica · lentes, marcos y pintura'
  },
  tecno: {
    id: 'tecno',
    name: 'Laboratorio de Tecno-Cronología y Movilidad',
    short: 'Tecno-Cronología',
    sub: 'El Tiempo · El Espacio',
    sign: 'TECNO',
    signSub: 'MOVILIDAD · SEÑALES',
    npc: 'Maestro Técnico',
    role: 'engineer',
    color: '#ffb45e',
    accent: '#ffb45e',
    prompt: 'E: entrar al laboratorio · patín, portátil y anomalías'
  },
  cafeteria: {
    id: 'cafeteria',
    name: 'Cafetería Luz',
    short: 'Cafetería Luz',
    sub: 'Café de especialidad',
    sign: 'CAFETERÍA LUZ',
    signSub: 'AMERICANO · MOKA · LATTE',
    npc: 'Empleado de Luz',
    role: 'barista',
    color: '#d9a066',
    accent: '#d9a066',
    prompt: 'E: pedir un café · conoce la historia de Luz'
  }
};

export const FLORA_SPECIMENS = [
  {
    id: 'flor_montana', name: 'Flor de montaña', price: 12, biome: 'mountain', color: '#c9e36a',
    desc: 'Crece en laderas barridas por el viento. Sus pétalos resisten el frío y guardan un aroma limpio a nieve.',
    nutrientCycle: 'Fijación simbiótica de nitrógeno en suelos rocosos de alta montaña.',
    adaptation: 'Tricomas térmicos y pigmentos UV que convierten radiación intensa en bio-energía.',
    preferredTime: 'day', preferredWeather: 'snow'
  },
  {
    id: 'hongo_bosque', name: 'Hongo de bosque', price: 15, biome: 'forest', color: '#b07a4a',
    desc: 'Sombrero terroso que prospera bajo la hojarasca húmeda. Los boticarios lo buscan por su pulpa densa.',
    nutrientCycle: 'Red micorrízica que recicla lignina y carbono orgánico hacia las raíces vecinas.',
    adaptation: 'Esporulación acelerada con humedad atmosférica y lluvia ligera.',
    preferredTime: 'dusk', preferredWeather: 'rain'
  },
  {
    id: 'flor_desierto', name: 'Flor de desierto', price: 14, biome: 'desert', color: '#e0a35a',
    desc: 'Resiste el sol extremo y florece cuando el rocío alcanza sus raíces. Un pequeño milagro de arena.',
    nutrientCycle: 'Metabolismo CAM: absorbe CO₂ nocturno para minimizar la pérdida de agua diurna.',
    adaptation: 'Apertura estomática nocturna y almacenamiento osmótico tras lluvias breves.',
    preferredTime: 'dawn', preferredWeather: 'clear'
  },
  {
    id: 'hongo_brillante', name: 'Hongo brillante', price: 22, biome: 'forest', color: '#5ee7ff',
    desc: 'Bioluminiscente. Su luz azul tiñe la noche del bosque y guía a quien se atreve a caminar a oscuras.',
    nutrientCycle: 'Oxidación enzimática de luciferina acoplada a la descomposición mineral.',
    adaptation: 'Emisión espectral nocturna (~480 nm) que purifica aerosoles del sotobosque.',
    preferredTime: 'night', preferredWeather: 'rain'
  },
  {
    id: 'alga_costera', name: 'Alga costera', price: 10, biome: 'coast', color: '#4fc49a',
    desc: 'Se mece entre las rocas saladas de la costa. Conserva la humedad y un brillo verde profundo.',
    nutrientCycle: 'Alta captura de CO₂ disuelto y liberación directa de oxígeno costero.',
    adaptation: 'Ficobilinas capaces de realizar fotosíntesis incluso bajo niebla o luz crepuscular.',
    preferredTime: 'day', preferredWeather: 'rain'
  }
];

const FLORA_BY_ID = new Map(FLORA_SPECIMENS.map((f) => [f.id, f]));

export function getFloraSpecimen(id) {
  return FLORA_BY_ID.get(id) || null;
}

function tonic(id, name, price, unlock, seconds, mods, desc, fact) {
  return {
    id, name, price, kind: 'consumable', category: 'Tónicos',
    unlock: 'spec:' + unlock, effect: { id, label: name, seconds, mods },
    desc, fact
  };
}

const CATALOGS = {
  botanica: [
    tonic('tonico_vision', 'Tónico de visión lunar', 55, 'hongo_brillante', 90,
      { nightVision: true },
      'Extracto de hongo brillante. Aclara la noche y revela lo que la oscuridad esconde.',
      'Los hongos bioluminiscentes del bosque concentran luz durante el día.'),
    tonic('tonico_pulmon', 'Aliento de montaña', 50, 'flor_montana', 120,
      { staminaDrain: 0.55 },
      'Respiración profunda: corres más tiempo antes de agotarte.',
      'La flor de montaña crece donde el aire es más fino; su néctar amplía la respiración.'),
    tonic('tonico_vigor', 'Vigor de bosque', 45, 'hongo_bosque', 120,
      { staminaRegen: 1.9 },
      'Recupera energía más rápido entre carreras y escaladas.',
      'El hongo de bosque fermenta azúcares lentos que el cuerpo aprovecha sin fatiga.'),
    tonic('tonico_adaptacion', 'Piel de desierto', 60, 'flor_desierto', 180,
      { climateResist: true, staminaDrain: 0.8 },
      'Reduce el desgaste en biomas extremos: frío de cumbre y calor de dunas.',
      'La flor de desierto cierra sus pétalos de día y sobrevive a la helada nocturna.'),
    { id: 'extracto_concentrado', name: 'Extracto concentrado', price: 30, kind: 'consumable', category: 'Preparados',
      effect: { id: 'extracto_concentrado', label: 'Extracto concentrado', seconds: 1, mods: { heal: 25 } },
      desc: 'Un trago amargo que repara el cuerpo al instante.',
      fact: 'Destilado de raíces y esporas; los botánicos lo llaman "el pulso del bosque".' },
    { id: 'semilla_lunar', name: 'Semilla lunar', price: 60, kind: 'permanent', category: 'Semillas',
      desc: 'Semilla rara que reacciona a la luz de la luna. Pieza de colección.',
      fact: 'Solo germina durante un eclipse, según los registros más antiguos.' },
    { id: 'esporas_cultivables', name: 'Esporas cultivables', price: 45, kind: 'permanent', category: 'Semillas',
      desc: 'Esporas listas para cultivar hongos brillantes en casa.',
      fact: 'Los terrarios del boticario mantienen la humedad exacta del sotobosque.' }
  ],
  ilusionismo: [
    { id: 'baraja_precision', name: 'Baraja de precisión', price: 70, kind: 'permanent', category: 'Cartomagia',
      passive: 'distraction', desc: 'Cartas calibradas para lanzar y distraer a quien tengas cerca.',
      fact: 'Cada baraja se corta a mano con tolerancia menor a un milímetro.' },
    { id: 'cuerdas_rutina', name: 'Cuerdas de rutina', price: 40, kind: 'permanent', category: 'Utileria',
      desc: 'Cuerdas tratadas para nudos que se deshacen a voluntad.',
      fact: 'La cera vegetal evita que se marquen en la piel durante la rutina.' },
    { id: 'panuelos_seda', name: 'Pañuelos de seda', price: 35, kind: 'permanent', category: 'Utileria',
      desc: 'Seda ligera que oculta pequeños objetos a la vista.',
      fact: 'El truco no es esconder la mano: es guiar la mirada.' },
    { id: 'hilo_invisible', name: 'Hilo invisible (ITR)', price: 260, kind: 'permanent', category: 'Mecanismos',
      passive: 'itr', desc: 'Hilo de alta tensión para atraer objetos y activar mecanismos a distancia.',
      fact: 'Se ancla con una gota de cera y no deja rastro en el aire.' },
    { id: 'varita', name: 'Varita de prestidigitador', price: 50, kind: 'permanent', category: 'Utileria',
      desc: 'La clásica varita que aparece y desaparece entre los dedos.',
      fact: 'Ninguna magia: solo un resorte y una muñeca entrenada.' },
    { id: 'capa_refraccion', name: 'Capa de refracción', price: 480, kind: 'permanent', category: 'Óptica escénica',
      passive: 'cape', desc: 'Prototipo óptico que curva la luz a tu alrededor y te vuelve difícil de ver.',
      fact: 'No es magia: es un arreglo de microprismas que desvía la luz del entorno.' }
  ],
  aeronautica: [
    { id: 'cometa_acrobatica', name: 'Cometa acrobática', price: 90, kind: 'permanent', category: 'Cometas',
      desc: 'Cometa ligera que responde al viento y sube alto con poco hilo.',
      fact: 'Las telas se tensan con fibra de carbono para no perder forma en la térmica.' },
    { id: 'cometa_carga', name: 'Cometa de carga', price: 140, kind: 'permanent', category: 'Cometas',
      passive: 'kite_camera', desc: 'Cometa con arnés para elevar sensores y cámaras.',
      fact: 'Puede sostener hasta 2 kg de equipo sin perder sustentación.' },
    { id: 'paracaidas_rapido', name: 'Paracaídas de despliegue rápido', price: 120, kind: 'permanent', category: 'Descenso',
      passive: 'fast_chute', desc: 'Se abre en una fracción de segundo al caer.',
      fact: 'El sistema de bolsa deslizante reduce el tirón de apertura.' },
    { id: 'planeador', name: 'Planeador personal', price: 520, kind: 'permanent', category: 'Descenso',
      passive: 'glider', desc: 'Convierte el paracaídas en un ala: avanza y planea sobre el mapa.',
      fact: 'Su perfil alar imita a las aves que aprovechan las térmicas del volcán.' },
    { id: 'ancla_viento', name: 'Ancla de viento', price: 180, kind: 'permanent', category: 'Anclajes',
      passive: 'wind_anchor', desc: 'Anclaje ligero para fijarte en corrientes ascendentes.',
      fact: 'Los anemómetros del taller giran incluso en calma: siempre hay viento arriba.' }
  ],
  optica: [
    { id: 'lente_gran_angular', name: 'Lente gran angular', price: 120, kind: 'permanent', category: 'Lentes',
      passive: 'lens_wide', desc: 'Amplía el campo de visión de tu cámara.',
      fact: 'Corrige la distorsión de barrilete con once elementos de vidrio.' },
    { id: 'lente_tele', name: 'Lente teleobjetivo', price: 160, kind: 'permanent', category: 'Lentes',
      passive: 'lens_tele', desc: 'Acerca detalles lejanos sin perder nitidez.',
      fact: 'Ideal para retratar fauna sin espantarla.' },
    { id: 'filtro_ir', name: 'Filtro infrarrojo', price: 200, kind: 'permanent', category: 'Filtros',
      passive: 'filter_ir', desc: 'Revela el calor y las formas ocultas bajo la luz visible.',
      fact: 'Corta el espectro visible y deja pasar solo el infrarrojo cercano.' },
    { id: 'filtro_nocturno', name: 'Filtro nocturno', price: 200, kind: 'permanent', category: 'Filtros',
      passive: 'filter_night', desc: 'Captura escenas nocturnas con claridad.',
      fact: 'Los recubrimientos antirreflejo evitan las estelas de luz.' },
    { id: 'cristal_observatorio', name: 'Cristal de observatorio', price: 240, kind: 'permanent', category: 'Cristales',
      passive: 'scope_crystal', desc: 'Mejora el zoom y la claridad del telescopio.',
      fact: 'Pulido a mano con polvo de sílice durante tres días.' },
    { id: 'marco_madera', name: 'Marco de madera', price: 60, kind: 'permanent', category: 'Marcos',
      passive: 'frame_wood', desc: 'Marco cálido para exhibir tus fotos.',
      fact: 'Madera de nogal curada al sol del desierto.' },
    { id: 'marco_metal', name: 'Marco de metal', price: 80, kind: 'permanent', category: 'Marcos',
      passive: 'frame_metal', desc: 'Marco frío y minimalista para tus capturas.',
      fact: 'Aluminio cepillado que no refleja el flash.' },
    { id: 'pintura_mate', name: 'Lata de pintura mate', price: 70, kind: 'consumable', category: 'Pintura',
      effect: { id: 'pintura_mate', label: 'Pintura mate', seconds: 0, mods: { paint: 'mate' } },
      desc: 'Repinta tu vehículo al instante con acabado mate.',
      fact: 'Pigmentos minerales que absorben la luz en lugar de reflejarla.' },
    { id: 'pintura_metalica', name: 'Lata de pintura metálica', price: 90, kind: 'consumable', category: 'Pintura',
      effect: { id: 'pintura_metalica', label: 'Pintura metálica', seconds: 0, mods: { paint: 'metallic' } },
      desc: 'Acabado metálico de alto brillo para tu vehículo.',
      fact: 'Microescamas de aluminio orientadas por el campo magnético del taller.' },
    { id: 'pintura_neon', name: 'Lata de pintura neón', price: 110, kind: 'consumable', category: 'Pintura',
      effect: { id: 'pintura_neon', label: 'Pintura neón', seconds: 0, mods: { paint: 'neon' } },
      desc: 'Pintura fluorescente que brilla de noche.',
      fact: 'Fósforos que recargan su brillo con cualquier fuente de luz.' },
    { id: 'pintura_camaleon', name: 'Lata de pintura camaleónica', price: 150, kind: 'consumable', category: 'Pintura',
      effect: { id: 'pintura_camaleon', label: 'Pintura camaleónica', seconds: 0, mods: { paint: 'chameleon' } },
      desc: 'Acabado que cambia de tono según el ángulo.',
      fact: 'Cristales líquidos que reflejan distinto color según la incidencia.' }
  ],
  tecno: [
    { id: 'patin_electrico', name: 'Patín eléctrico', price: 420, kind: 'permanent', category: 'Movilidad',
      passive: 'skate', desc: 'Movilidad ágil y silenciosa por la ciudad, con batería.',
      fact: 'Motor silencioso de rueda directa y freno regenerativo.' },
    { id: 'computadora', name: 'Computadora portátil', price: 350, kind: 'permanent', category: 'Equipo',
      passive: 'laptop', desc: 'Gestiona datos de campo y desbloquea la lente de señales del HUD.',
      fact: 'Pantalla monocromática de bajo consumo, legible bajo el sol.' },
    { id: 'modulo_diagnostico', name: 'Módulo de diagnóstico', price: 90, kind: 'permanent', category: 'Equipo',
      passive: 'diagnostics', desc: 'Lee el estado de tu equipo y de los vehículos.',
      fact: 'Conecta por contacto: sin cables ni configuración.' },
    { id: 'libro_astrobiologia', name: 'Libro de astrobiología', price: 120, kind: 'permanent', category: 'Libros',
      passive: 'book_astro', desc: 'Abre misiones secundarias de avistamientos en el cielo nocturno.',
      fact: 'Escrito por una comunicóloga que aprendió a leer el cielo con la cámara.' },
    { id: 'libro_paradojas', name: 'Libro de paradojas temporales', price: 140, kind: 'permanent', category: 'Libros',
      passive: 'book_paradox', desc: 'Abre misiones secundarias de anomalías temporales.',
      fact: 'Las notas al margen parecen escritas con la misma tinta que el texto.' },
    { id: 'libro_civilizaciones', name: 'Libro de civilizaciones avanzadas', price: 160, kind: 'permanent', category: 'Libros',
      passive: 'book_civ', desc: 'Revela señales y estructuras antiguas en el mapa.',
      fact: 'Incluye un mapa desplegable que no coincide con ningún territorio conocido.' }
  ]
};

export function getShopMeta(type) {
  return SHOP_META[type] || null;
}

export function getShopItems(type) {
  return CATALOGS[type] ? CATALOGS[type].slice() : [];
}

export function getShopItem(type, id) {
  const list = CATALOGS[type] || [];
  return list.find((item) => item.id === id) || null;
}

const CAFE_DRINKS = [
  { id: 'americano', name: 'Americano', price: 20, mods: { staminaRegen: 1.7 }, seconds: 120, note: 'Energía serena para caminar largo.' },
  { id: 'moka', name: 'Moka', price: 28, mods: { speed: 1.16 }, seconds: 90, note: 'Impulso dulce que acelera el paso.' },
  { id: 'latte', name: 'Latte', price: 26, mods: { staminaDrain: 0.6, staminaRegen: 1.35 }, seconds: 120, note: 'Calma y aliento para subir sin prisa.' },
  { id: 'capuchino', name: 'Capuchino', price: 30, mods: { nightVision: true }, seconds: 90, note: 'Espuma que aclara la mirada nocturna.' }
];

const CAFE_FLAVORS = [
  { id: 'vainilla', name: 'Vainilla', price: 6, extraSeconds: 30, scene: 'un fondo de vainilla que suaviza el amanecer' },
  { id: 'crema_irlandesa', name: 'Crema irlandesa', price: 8, mods: { climateResist: true }, scene: 'crema irlandesa que abriga como una bufanda' },
  { id: 'chocolate', name: 'Chocolate', price: 7, mods: { speed: 1.08 }, scene: 'chocolate que endulza el pulso' },
  { id: 'avellana', name: 'Avellana', price: 7, mods: { photoSharp: true }, scene: 'avellana tostada que afina la mirada' }
];

export const MESA_FOODS = [
  {
    id: 'mazorca_meseta',
    name: 'Mazorca de meseta',
    price: 18,
    kind: 'consumable',
    category: 'Cosecha',
    note: 'Grano dorado de las terrazas.',
    effect: { id: 'mazorca_meseta', label: 'Mazorca asada', seconds: 0, mods: { heal: 18 } },
    desc: 'Mazorca cultivada en las mesetas y asada al fuego. Recupera 18 de vida.',
    fact: 'Las terrazas altas reciben sol directo casi todo el dia.'
  },
  {
    id: 'calabaza_acantilado',
    name: 'Calabaza del acantilado',
    price: 24,
    kind: 'consumable',
    category: 'Cosecha',
    note: 'Dulce y densa.',
    effect: { id: 'calabaza_acantilado', label: 'Calabaza asada', seconds: 0, mods: { heal: 30 } },
    desc: 'Calabaza de pulpa densa. Recupera 30 de vida.',
    fact: 'Crece apoyada en el borde de la terraza, donde el aire es mas fresco.'
  },
  {
    id: 'bayas_meseta',
    name: 'Bayas de la terraza',
    price: 16,
    kind: 'consumable',
    category: 'Cosecha',
    note: 'Frescas y acidas.',
    effect: { id: 'bayas_meseta', label: 'Bayas frescas', seconds: 90, mods: { staminaRegen: 1.55 } },
    desc: 'Bayas frescas que reactivan el aliento durante 90 segundos.',
    fact: 'Los arbustos de bayas crecen entre las piedras de la meseta.'
  },
  {
    id: 'hongo_terraza',
    name: 'Hongo de terraza',
    price: 20,
    kind: 'consumable',
    category: 'Cosecha',
    note: 'Sombrero tostado.',
    effect: { id: 'hongo_terraza', label: 'Hongo tostado', seconds: 0, mods: { heal: 14 } },
    desc: 'Hongo tostado y salado. Recupera 14 de vida.',
    fact: 'Aparece en la sombra de los bloques de roca.'
  }
];

export function getCafeteriaMenu() {
  const items = [];
  for (const drink of CAFE_DRINKS) {
    for (const flavor of CAFE_FLAVORS) {
      const mods = Object.assign({}, drink.mods, flavor.mods || {});
      items.push({
        id: drink.id + '_' + flavor.id,
        name: drink.name + ' �� ' + flavor.name,
        price: drink.price + flavor.price,
        kind: 'consumable',
        category: drink.name,
        note: drink.note,
        effect: {
          id: drink.id + '_' + flavor.id,
          label: drink.name + ' ' + flavor.name,
          seconds: (drink.seconds || 90) + (flavor.extraSeconds || 0),
          mods
        },
        desc: 'CafǸ de especialidad preparado al momento, con ' + (flavor.scene || flavor.name.toLowerCase()) + '. ' + drink.note,
        fact: 'La due��a, Luz, elige el grano y la escena de cada taza antes de servirlo.'
      });
    }
  }
  for (const food of MESA_FOODS) items.push({ ...food });
  return items;
}

export const CAFE_HISTORY_HTML = `
  <h3>Luz, también llamada Canelita</h3>
  <p>La dueña de las cafeterías aprendió a mirar el mundo por una lente antes que por una taza.
  Es <b>fotógrafa y comunicóloga</b>: estudia cómo la luz cuenta historias y cómo las palabras
  las ordenan. Dice que un buen café y una buena fotografía comparten lo mismo: el instante exacto.</p>
  <p>Abrió sus cafeterías para que viajeros y vecinos tuvieran un lugar donde detenerse a escuchar.
  Por eso siempre hay música baja, una ventana generosa y un empleado que conoce la historia de la casa.</p>
  <p>En la barra se sirven cuatro casas: <b>americano</b> de energía serena, <b>moka</b> de impulso dulce,
  <b>latte</b> de calma y aliento, y <b>capuchino</b> que aclara la mirada nocturna. Cada taza se
  acompaña de una escena: <b>vainilla</b>, <b>crema irlandesa</b>, <b>chocolate</b> o <b>avellana</b>.
  Nadie sabe si Luz las eligió por sabor o por memoria.</p>
  <p class="cafe-lore-hint">Prueba el modo foto (P) y la galería (B): Luz guarda algunas de sus
  capturas favoritas en las paredes de sus locales.</p>
`;
