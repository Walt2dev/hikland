// professionsCatalog.js - Catálogo canónico de las 12 Profesiones de Hikland,
// su Compañero Animal y su evolución histórica en 4 Eras.
// Se desbloquean progresivamente rescatando mascotas, conservando intacto el lore de Hikland.

export const ERAS = [
  {
    id: 1,
    roman: 'I',
    name: 'Etapa inicial',
    period: 'Prehistoria y antigüedad',
    unlockRescues: 0,
    upgradeCost: 0,
    dividendMult: 1.0,
    color: '#e5a869',
    hex: 0xe5a869,
    summary: 'Oficios esenciales junto al fuego, la piedra, las fibras y las primeras rutas comunitarias.'
  },
  {
    id: 2,
    roman: 'II',
    name: 'Etapa mediana',
    period: 'Edad Media y Renacimiento',
    unlockRescues: 3,
    upgradeCost: 85,
    dividendMult: 1.45,
    color: '#ffd166',
    hex: 0xffd166,
    summary: 'Gremios de ciudad, boticas, molinos, posadas, telares, imprentas y maestros de taller.'
  },
  {
    id: 3,
    roman: 'III',
    name: 'Etapa actual',
    period: 'Era digital y contemporánea',
    unlockRescues: 6,
    upgradeCost: 150,
    dividendMult: 2.0,
    color: '#5ee7ff',
    hex: 0x5ee7ff,
    summary: 'Manufactura aditiva, bienestar integrativo, cafeterías culturales, diseño sostenible y cartografía satelital.'
  },
  {
    id: 4,
    roman: 'IV',
    name: 'Fantasía utópica',
    period: 'Horizonte Hikland',
    unlockRescues: 10,
    upgradeCost: 240,
    dividendMult: 2.8,
    color: '#c58bff',
    hex: 0xc58bff,
    summary: 'Materia programable, jardines-laboratorio, hábitats vivos, abundancia distribuida y santuarios de encuentro.'
  }
];

export const PROFESSIONS_12 = [
  {
    id: 'forjador',
    order: 1,
    unlockRescues: 0,
    name: 'El forjador y constructor de materia',
    shortLabel: 'Forjador',
    icon: '⚒️',
    color: '#f97316',
    hex: 0xf97316,
    awningHex: 0xb45309,
    companionKind: 'dog',
    animalCompanion: 'Perro guardián junto al fuego y, en eras posteriores, gatos de taller que cazan roedores atraídos por el grano y el cuero.',
    desc: 'Da forma a la materia: desde piedra y bronce hasta manufactura aditiva y materia programable. Reposta el Jet y refuerza el Exoesqueleto.',
    defaultNames: ['Forja del Hogar', 'Yunque de la Unión', 'Taller CAD & Materia', 'Estudio de Bio-Resinas'],
    eras: [
      {
        era: 1,
        title: 'Forja del Hogar',
        desc: 'Tallado de piedra, fundición rudimentaria de cobre y bronce, y forja de herramientas agrícolas o domésticas junto al hogar.'
      },
      {
        era: 2,
        title: 'Gremio de Herreros y Carpinteros',
        desc: 'Gremios de herreros, armeros y carpinteros; el yunque y el torno de madera marcan el ritmo de la aldea y la ciudad.'
      },
      {
        era: 3,
        title: 'Taller CAD, CNC e Impresión 3D',
        desc: 'Talleres de diseño CAD, fresadoras CNC, impresión 3D y microfabricación de piezas a medida.'
      },
      {
        era: 4,
        title: 'Escultores de Materia Programable',
        desc: 'Escultores de materia programable y bio-resinas que "cultivan" objetos funcionales a partir de instrucciones simples, compartiendo estudios abiertos y silenciosos con sus mascotas.'
      }
    ]
  },
  {
    id: 'curandero',
    order: 2,
    unlockRescues: 0,
    name: 'El curandero y boticario de remedios',
    shortLabel: 'Curandero',
    icon: '🌿',
    color: '#22c55e',
    hex: 0x22c55e,
    awningHex: 0x166534,
    companionKind: 'cat',
    animalCompanion: 'Gatos y perros de temperamento calmo, sensibles a cambios en el entorno y la conducta humana.',
    desc: 'Prepara emplastos, tinturas, fitoterapia y medicina regenerativa. Sana salud, resistencia y aporta conocimiento de Botánica al Exoesqueleto.',
    defaultNames: ['Herbolario del Sendero', 'Botica de Barrio', 'Centro de Fitoterapia', 'Jardín-Laboratorio Vivo'],
    eras: [
      {
        era: 1,
        title: 'Recolector de Plantas Medicinales',
        desc: 'Recolector de plantas medicinales, raíces, resinas y emplastos transmitidos por tradición oral.'
      },
      {
        era: 2,
        title: 'Botica de Barrio',
        desc: 'Botica de barrio con morteros, alambiques, tinturas, jarabes y fórmulas magistrales preparadas al momento.'
      },
      {
        era: 3,
        title: 'Centro de Fitoterapia y Bienestar',
        desc: 'Farmacias clínicas, laboratorios de fitoterapia estandarizada y centros de bienestar integrativo.'
      },
      {
        era: 4,
        title: 'Jardín-Laboratorio Regenerativo',
        desc: 'Jardines-laboratorio de medicina preventiva y regenerativa, donde el diagnóstico armoniza datos biológicos, botánica viva y acompañamiento emocional.'
      }
    ]
  },
  {
    id: 'narrador',
    order: 3,
    unlockRescues: 0,
    name: 'El narrador, escriba y cronista',
    shortLabel: 'Cronista',
    icon: '📜',
    color: '#60a5fa',
    hex: 0x60a5fa,
    awningHex: 0x1e3a8a,
    companionKind: 'cat',
    animalCompanion: 'Gatos silenciosos que acompañan las largas vigilias junto a la luz, y aves mensajeras o de compañía.',
    desc: 'Preserva mitos, crónicas y memoria colectiva. Otorga Puntos de Perspectiva y activa pulsos armónicos en el mundo.',
    defaultNames: ['Fogata de Relatos', 'Imprenta y Librería', 'Estudio de Mundos', 'Archivo de Memoria Viva'],
    eras: [
      {
        era: 1,
        title: 'Cuentacuentos de Fogata',
        desc: 'Cuentacuentos de fogata, cantor de gestas y trazador de pictogramas sobre piedra o arcilla.'
      },
      {
        era: 2,
        title: 'Copista, Impresor y Librero',
        desc: 'Copista de manuscritos, impresor de pliegos y librero de ciudad.'
      },
      {
        era: 3,
        title: 'Estudio Editorial e Interactivo',
        desc: 'Escritores, editores, arquitectos de contenidos, periodistas y creadores de mundos interactivos.'
      },
      {
        era: 4,
        title: 'Tejedores de Memoria Colectiva',
        desc: 'Tejedores de memoria colectiva que transforman experiencias, mitos y descubrimientos en entornos sensoriales compartidos y archivos vivos.'
      }
    ]
  },
  {
    id: 'panadero',
    order: 4,
    unlockRescues: 0,
    name: 'El panadero, molinero y maestro del grano',
    shortLabel: 'Panadero',
    icon: '🍞',
    color: '#f59e0b',
    hex: 0xf59e0b,
    awningHex: 0x92400e,
    companionKind: 'dog',
    animalCompanion: 'Perros de corral y gatos de granero que protegen las cosechas y las reservas de harina.',
    desc: 'Transforma el grano en pan de comunidad. Ofrece panes y fermentos que restauran salud, aguante y potencian tu velocidad.',
    defaultNames: ['Piedra y Ceniza', 'Horno de Masa Madre', 'Obrador Artesanal', 'Casa del Grano Circular'],
    eras: [
      {
        era: 1,
        title: 'Molienda de Piedra y Pan Plano',
        desc: 'Molienda manual con piedras y cocción de panes planos sobre ceniza o barro caliente.'
      },
      {
        era: 2,
        title: 'Molino y Horno Comunal',
        desc: 'Molinos de viento o agua, hornos comunales de leña y panaderías de barrio con masa madre.'
      },
      {
        era: 3,
        title: 'Obrador de Fermentación Lenta',
        desc: 'Panaderías artesanales, obradores de fermentación lenta y plantas de procesamiento alimentario.'
      },
      {
        era: 4,
        title: 'Casa del Grano y Fermentación Circular',
        desc: 'Casas del grano y la fermentación circular, integradas a huertos verticales, donde el aroma del pan sigue siendo el ancla social de cada comunidad.'
      }
    ]
  },
  {
    id: 'mercader',
    order: 5,
    unlockRescues: 2,
    name: 'El mercader y casa de intercambio',
    shortLabel: 'Mercader',
    icon: '⚖️',
    color: '#eab308',
    hex: 0xeab308,
    awningHex: 0x854d0e,
    companionKind: 'dog',
    animalCompanion: 'Perros de caravana y de puesto, alertas ante viajeros, ladrones y cambios del camino.',
    desc: 'Conecta trueque, ferias y redes de intercambio justo. Abastece pilas de linterna e impulsa los dividendos comunitarios.',
    defaultNames: ['Plaza de Trueque', 'Casa de Cambio', 'Mercado Especializado', 'Red de Abundancia Justa'],
    eras: [
      {
        era: 1,
        title: 'Trueque de Plaza y Ruta',
        desc: 'Trueque directo en plazas, vados de ríos o rutas de paso con semillas, telas, sal o herramientas.'
      },
      {
        era: 2,
        title: 'Casa de Cambio y Ferias',
        desc: 'Mercaderes, casas de cambio y ferias periódicas con pesos, medidas y monedas acuñadas.'
      },
      {
        era: 3,
        title: 'Comercio Especializado Digital',
        desc: 'Tiendas especializadas, comercios electrónicos, marketplaces y sistemas de pago digitales.'
      },
      {
        era: 4,
        title: 'Red de Intercambio Justo',
        desc: 'Redes de intercambio justo y abundancia distribuida, centradas en la curaduría, la confianza mutua y la circulación de creaciones únicas más que en la escasez.'
      }
    ]
  },
  {
    id: 'guia',
    order: 6,
    unlockRescues: 2,
    name: 'El guía, arriero y explorador de rutas',
    shortLabel: 'Guía',
    icon: '🧭',
    color: '#34d399',
    hex: 0x34d399,
    awningHex: 0x065f46,
    companionKind: 'dog',
    animalCompanion: 'Perros rastreadores y caballos, mulas o camellos de carga y monta.',
    desc: 'Conoce cada sendero y transporte del mundo. Marca rutas rápidas por Hikland y equipa vehículos listos afuera con tanque lleno.',
    defaultNames: ['Sendero de Estrellas', 'Posta de Arrieros', 'Agencia de Expediciones', 'Cartógrafo Contemplativo'],
    eras: [
      {
        era: 1,
        title: 'Conocedor de Senderos y Estrellas',
        desc: 'Conocedor de senderos, fuentes de agua y estrellas que guía grupos entre territorios desconocidos.'
      },
      {
        era: 2,
        title: 'Posta de Arrieros y Cartógrafos',
        desc: 'Arrieros, postas de caminos, cartógrafos y guías de diligencias o rutas marítimas.'
      },
      {
        era: 3,
        title: 'Guía de Montaña y Navegación Satelital',
        desc: 'Guías de montaña y ecoturismo, operadores logísticos y navegadores apoyados en cartografía satelital.'
      },
      {
        era: 4,
        title: 'Cartógrafos de Travesías Contemplativas',
        desc: 'Cartógrafos de espacios físicos y virtuales que diseñan travesías contemplativas, conectando ecosistemas y culturas sin dejar huella destructiva.'
      }
    ]
  },
  {
    id: 'constructor',
    order: 7,
    unlockRescues: 4,
    name: 'El constructor de refugios y espacios',
    shortLabel: 'Constructor',
    icon: '🏛️',
    color: '#fb7185',
    hex: 0xfb7185,
    awningHex: 0x9f1239,
    companionKind: 'dog',
    animalCompanion: 'Perros guardianes del perímetro y gatos que se instalan en los primeros rincones soleados de cada estructura.',
    desc: 'Erige abrigos, patios y hábitats vivos en equilibrio con la naturaleza. Mejora la prosperidad comunitaria e irradia armonía áurea (φ).',
    defaultNames: ['Abrigo Colectivo', 'Maestros de Obra', 'Estudio de Arquitectura Modular', 'Hábitats Vivos'],
    eras: [
      {
        era: 1,
        title: 'Abrigo de Adobe y Piedra',
        desc: 'Levantamiento de abrigos de ramas, barro, adobe o piedra con técnicas colectivas.'
      },
      {
        era: 2,
        title: 'Maestros de Obra y Patios',
        desc: 'Maestros de obra, albañiles y carpinteros que erigen casas con patio, talleres y muros de ladrillo o madera.'
      },
      {
        era: 3,
        title: 'Arquitectura Modular y Eficiencia',
        desc: 'Arquitectos, constructores modulares, diseñadores de interiores y especialistas en eficiencia energética.'
      },
      {
        era: 4,
        title: 'Creadores de Hábitats Vivos',
        desc: 'Creadores de hábitats vivos y modulares —inspirados en el equilibrio del espacio vacío y la naturaleza— que respiran, regulan su clima y se adaptan a cada etapa de la vida.'
      }
    ]
  },
  {
    id: 'musico',
    order: 8,
    unlockRescues: 4,
    name: 'El músico, luthier y creador de ritmos',
    shortLabel: 'Músico',
    icon: '🎻',
    color: '#fb923c',
    hex: 0xfb923c,
    awningHex: 0x9a3412,
    companionKind: 'cat',
    animalCompanion: 'Perros y gatos habituados a los ensayos, las vibraciones de las cuerdas y los cambios de ritmo en casa.',
    desc: 'Construye instrumentos y paisajes sonoros. Otorga impulsos de ritmo, conocimiento de Acústica y recarga sónica para el Exoesqueleto.',
    defaultNames: ['Tambores del Valle', 'Taller de Luthier', 'Estudio de Sonido', 'Arquitectura Acústica'],
    eras: [
      {
        era: 1,
        title: 'Fabricante de Tambores y Flautas',
        desc: 'Fabricante de tambores, flautas de hueso o caña y sonajas para rituales, trabajo y celebración.'
      },
      {
        era: 2,
        title: 'Luthier y Músico de Plaza',
        desc: 'Luthiers de instrumentos de cuerda y viento, compositores y músicos de plaza o corte.'
      },
      {
        era: 3,
        title: 'Productor e Ingeniero de Sonido',
        desc: 'Luthiers contemporáneos, productores musicales, ingenieros de sonido y compositores de bandas sonoras para medios digitales.'
      },
      {
        era: 4,
        title: 'Arquitectos Acústicos Espaciales',
        desc: 'Arquitectos acústicos y compositores espaciales que moldean paisajes sonoros armoniosos para el descanso, el juego y la cohesión comunitaria.'
      }
    ]
  },
  {
    id: 'tejedor',
    order: 9,
    unlockRescues: 6,
    name: 'El tejedor y sastre de abrigo',
    shortLabel: 'Tejedor',
    icon: '🧥',
    color: '#f472b6',
    hex: 0xf472b6,
    awningHex: 0x9d174d,
    companionKind: 'cat',
    animalCompanion: 'Gatos ovillados junto a las fibras y lanas, y perros de pastoreo vinculados a la obtención de lana.',
    desc: 'Hila, tiñe y diseña prendas protectoras e inteligentes. Aquí compras y vistes atuendos 3D en tu personaje en tiempo real.',
    defaultNames: ['Hilado de Fibras', 'Telar y Tintorería', 'Atelier de Moda Sostenible', 'Tejidos Inteligentes'],
    eras: [
      {
        era: 1,
        title: 'Hilado de Fibras y Capas',
        desc: 'Hilado manual de fibras vegetales o animales y confección de capas o túnicas protectoras.'
      },
      {
        era: 2,
        title: 'Telares, Tintoreros y Sastres',
        desc: 'Telares, tintoreros de pigmentos naturales y sastres que ajustan prendas a medida.'
      },
      {
        era: 3,
        title: 'Taller de Moda Sostenible',
        desc: 'Diseñadores textiles, talleres de confección, moda sostenible y reparación o personalización de prendas.'
      },
      {
        era: 4,
        title: 'Tejidos Inteligentes Biodegradables',
        desc: 'Diseñadores de tejidos inteligentes, ligeros y biodegradables que regulan temperatura y protección según el clima y la actividad sin generar residuos.'
      }
    ]
  },
  {
    id: 'astronomo',
    order: 10,
    unlockRescues: 6,
    name: 'El astrónomo, vigía y lector del tiempo',
    shortLabel: 'Astrónomo',
    icon: '🔭',
    color: '#38bdf8',
    hex: 0x38bdf8,
    awningHex: 0x075985,
    companionKind: 'cat',
    animalCompanion: 'Perros de vigilancia nocturna y aves o felinos observadores del crepúsculo y el amanecer.',
    desc: 'Lee el cielo, las mareas y los ciclos vitales. Permite sincronizar la hora del día/noche y sumar conocimiento de Astronomía al Exoesqueleto.',
    defaultNames: ['Mirador de Solsticios', 'Torre del Relojero', 'Centro Meteorológico', 'Crono-Arquitectura Vital'],
    eras: [
      {
        era: 1,
        title: 'Observador de Solsticios y Mareas',
        desc: 'Observador de solsticios, mareas, fases lunares y estaciones para orientar siembras y desplazamientos.'
      },
      {
        era: 2,
        title: 'Relojero y Vigía de Torre',
        desc: 'Relojeros, astrónomos y vigías de torres que miden horas, campanas y calendarios.'
      },
      {
        era: 3,
        title: 'Meteorólogo y Cronometrista Digital',
        desc: 'Analistas de datos, meteorólogos, cronometristas digitales y diseñadores de sistemas de planificación.'
      },
      {
        era: 4,
        title: 'Crono-Arquitectos de Ritmos Vitales',
        desc: 'Crono-arquitectos de ritmos vitales que ayudan a las personas a sincronizar trabajo, descanso, aprendizaje y ciclos naturales sin prisa artificial.'
      }
    ]
  },
  {
    id: 'maestro',
    order: 11,
    unlockRescues: 8,
    name: 'El maestro, mentor y transmisor de oficios',
    shortLabel: 'Maestro',
    icon: '🎓',
    color: '#c084fc',
    hex: 0xc084fc,
    awningHex: 0x6b21a8,
    companionKind: 'dog',
    animalCompanion: 'Mascotas veteranas del taller o el patio, presentes en la rutina diaria de aprendizaje y calma.',
    desc: 'Comparte vocación, técnica y curiosidad viva. Entrena Óptica y disciplinas del Exoesqueleto y otorga Puntos de Perspectiva.',
    defaultNames: ['Círculo de Saberes', 'Escuela de Aprendices', 'Comunidad de Práctica', 'Atelier de Vocación Libre'],
    eras: [
      {
        era: 1,
        title: 'Demostración Directa de Oficios',
        desc: 'Mayor o experto que enseña mediante demostración directa cómo cazar, encender fuego, atar nudos o trabajar un material.'
      },
      {
        era: 2,
        title: 'Maestro de Taller y Aprendices',
        desc: 'Maestros de taller con aprendices y oficiales, además de tutores y escuelas locales.'
      },
      {
        era: 3,
        title: 'Mentores y Comunidades de Práctica',
        desc: 'Docentes, mentores, instructores técnicos y creadores de cursos o comunidades de práctica.'
      },
      {
        era: 4,
        title: 'Facilitadores de Aprendizaje Creativo',
        desc: 'Facilitadores de aprendizaje autónomo y creativo donde cada persona explora su vocación a su propio ritmo, combinando teoría, oficio manual y experimentación.'
      }
    ]
  },
  {
    id: 'anfitrion',
    order: 12,
    unlockRescues: 8,
    name: 'El anfitrión, posadero y cuidador del encuentro',
    shortLabel: 'Anfitrión',
    icon: '☕',
    color: '#fbbf24',
    hex: 0xfbbf24,
    awningHex: 0x78350f,
    companionKind: 'both',
    animalCompanion: 'Perros amigables de recepción y gatos de salón que dan calidez y familiaridad al lugar.',
    desc: 'Reúne a la comunidad alrededor del calor, el café y el cuidado personal. Sirve bebidas con buffs y ofrece estilismo/cortes 3D de salón.',
    defaultNames: ['Fuego Comunal', 'Posada del Camino', 'Cafetería Cultural', 'Santuario de Hospitalidad'],
    eras: [
      {
        era: 1,
        title: 'Guardián del Fuego Comunal',
        desc: 'Guardián del fuego comunal y del espacio de descanso donde los viajeros comparten agua, calor y alimento.'
      },
      {
        era: 2,
        title: 'Posada y Casa de Huéspedes',
        desc: 'Posaderos, taberneros y casas de huéspedes que ofrecen techo, comida caliente y conversación.'
      },
      {
        era: 3,
        title: 'Cafetería y Espacio Cultural',
        desc: 'Cafeterías, espacios culturales, alojamientos boutique y puntos de reunión comunitaria.'
      },
      {
        era: 4,
        title: 'Santuario de Hospitalidad y Pausa',
        desc: 'Santuarios de hospitalidad y pausa donde confluyen personas de distintos lugares para conversar, crear, comer bien y reconectar con lo esencial.'
      }
    ]
  }
];

export const LEGACY_PROFESSION_ALIASES = {
  herreria: 'forjador',
  botanica: 'curandero',
  biblioteca: 'narrador',
  optica: 'mercader',
  cartografia: 'guia',
  concesionaria: 'guia',
  arte: 'constructor',
  luteria: 'musico',
  ropa: 'tejedor',
  astronomia: 'astronomo',
  cafeteria: 'anfitrion',
  barberia: 'anfitrion'
};

export const PROFESSIONS_BY_ID = Object.fromEntries(PROFESSIONS_12.map((p) => [p.id, p]));

export function normalizeProfessionId(id) {
  if (!id) return 'forjador';
  if (PROFESSIONS_BY_ID[id]) return id;
  if (LEGACY_PROFESSION_ALIASES[id]) return LEGACY_PROFESSION_ALIASES[id];
  return 'forjador';
}

export function maxEraForRescues(rescuedCount = 0) {
  const n = Math.max(0, Number(rescuedCount) || 0);
  let best = 1;
  for (const era of ERAS) {
    if (n >= era.unlockRescues) best = era.id;
  }
  return best;
}

export function isProfessionUnlocked(professionId, rescuedCount = 0) {
  const p = PROFESSIONS_BY_ID[normalizeProfessionId(professionId)];
  if (!p) return false;
  return (Math.max(0, Number(rescuedCount) || 0)) >= p.unlockRescues;
}

export function unlockedProfessionsForRescues(rescuedCount = 0) {
  const n = Math.max(0, Number(rescuedCount) || 0);
  return PROFESSIONS_12.filter((p) => n >= p.unlockRescues);
}

export function eraDef(eraId) {
  return ERAS.find((e) => e.id === Number(eraId)) || ERAS[0];
}

export function professionEraStage(professionId, eraId) {
  const p = PROFESSIONS_BY_ID[normalizeProfessionId(professionId)];
  if (!p) return null;
  return p.eras.find((s) => s.era === Number(eraId)) || p.eras[0];
}
