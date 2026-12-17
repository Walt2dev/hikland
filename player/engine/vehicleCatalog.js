// vehicleCatalog.js - Catálogo maestro de los 60 vehículos de Hikland (12 originales corregidos + 48 nuevos).
// Fuente única de verdad para Taller 3D, Taller Físico en Sandbox, Garaje Unificado, Rally y vehicles.json.

export const VEHICLE_ARCHETYPES = [
  'grandi10', 'bocho', 'sedan', 'moto', 'atv4x4', 'pickup', 'tractor', 'jetski',
  'mustang', 'sports', 'truck', 'avioneta', 'trophy', 'monster', 'schoolbus',
  'cargo_truck', 'bus_coach', 'buggy', 'suv'
];

export const VEHICLE_CATEGORIES = [
  { id: 'all', label: 'Todos (60)' },
  { id: 'Baja 1000', label: 'Baja 1000 & Trophy' },
  { id: 'Monster Truck', label: 'Monster Trucks' },
  { id: 'Escolar & Bus', label: 'Escolares y Buses' },
  { id: 'Transporte', label: 'Camiones y Carga' },
  { id: 'Todoterreno', label: 'Pickups y 4×4' },
  { id: 'Motos & ATV', label: 'Motos y Quads' },
  { id: 'Deportivo', label: 'Deportivos y Rally' },
  { id: 'Urbano', label: 'Urbanos y Servicio' },
  { id: 'Especial', label: 'Marino y Aéreo' }
];

function v(cfg) {
  return {
    rimId: 'sport',
    rimColor: '#c8d0d8',
    taillightShape: 'classic',
    taillightColor: '#ff2424',
    turbo: false,
    kit: {},
    ...cfg
  };
}

// =========================================================================
// 60 VEHÍCULOS OFICIALES (12 ORIGINALES CORREGIDOS + 48 NUEVOS)
// =========================================================================
export const OFFICIAL_VEHICLES = [
  // ---- 12 ORIGINALES CORREGIDOS (IDs 100% compatibles con partidas .hik) ----
  v({
    id: 'grandi10', name: 'Grand i10', bodyStyle: 'grandi10', category: 'Urbano', price: 0,
    tag: 'Inicial · Compacto', desc: 'Hatchback urbano ágil de 5 puertas con portón vertical y alerón trasero.',
    color: '#2a9df4', accentColor: '#1e2430', rimId: 'steel', rimColor: '#c8d0d8',
    maxSpeed: 31, accel: 15, brake: 26, turn: 1.85, fuel: 52, capacity: 56,
    width: 1.72, length: 3.68, height: 1.48, wheelRadius: 0.36, wheelWidth: 0.25, health: 90, mass: 960,
    kit: { roofSpoiler: true }
  }),
  v({
    id: 'bocho', name: 'Bocho Clásico', bodyStyle: 'bocho', category: 'Urbano', price: 90,
    tag: 'Urbano · Clásico', desc: 'Escarabajo icónico con salpicaderas redondas, faros cromados y defensas vintage.',
    color: '#2ec4b6', accentColor: '#f8f9fa', rimId: 'retro', rimColor: '#eef3f8', taillightShape: 'round',
    maxSpeed: 28, accel: 13, brake: 22, turn: 1.7, fuel: 44, capacity: 48,
    width: 1.66, length: 3.85, height: 1.48, wheelRadius: 0.37, wheelWidth: 0.25, health: 80, mass: 780
  }),
  v({
    id: 'sedan', name: 'Sedán Ejecutivo', bodyStyle: 'sedan', category: 'Urbano', price: 140,
    tag: 'Carretera · Equilibrado', desc: 'Sedán de 3 volúmenes bien definidos, parrilla cromada y andar estable.',
    color: '#d8d8d8', accentColor: '#2c3240', rimId: 'sport', rimColor: '#c8d0d8',
    maxSpeed: 35, accel: 16, brake: 27, turn: 1.7, fuel: 55, capacity: 60,
    width: 1.88, length: 4.45, height: 1.42, wheelRadius: 0.39, wheelWidth: 0.28, health: 100, mass: 1250
  }),
  v({
    id: 'moto', name: 'Moto Urbana', bodyStyle: 'moto', category: 'Motos & ATV', price: 190,
    tag: 'Ágil · Turbo', desc: 'Motocicleta naked ligera con horquilla telescópica, tanque esculpido y escape doble.',
    color: '#ef476f', accentColor: '#171920', rimId: 'racing', rimColor: '#1e222b', taillightShape: 'bar', turbo: true,
    maxSpeed: 42, accel: 20, brake: 28, turn: 2.15, fuel: 26, capacity: 30,
    width: 0.78, length: 2.25, height: 1.18, wheelRadius: 0.36, wheelWidth: 0.16, health: 58, mass: 220,
    kit: { motoType: 'street' }
  }),
  v({
    id: 'atv4x4', name: 'Moto 4×4 de Dunas', bodyStyle: 'atv4x4', category: 'Motos & ATV', price: 240,
    tag: '4×4 · Dunas', desc: 'Cuatrimoto todoterreno con suspensión visible, parrillas y llantas anchas para dunas.',
    color: '#ff6b00', accentColor: '#1a1d24', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 39, accel: 22, brake: 28, turn: 2.2, fuel: 42, capacity: 48,
    width: 1.38, length: 2.35, height: 1.24, wheelRadius: 0.42, wheelWidth: 0.34, health: 95, mass: 380,
    kit: { duneFlag: true }
  }),
  v({
    id: 'pickup', name: 'Pick Up 4×4', bodyStyle: 'pickup', category: 'Todoterreno', price: 300,
    tag: '4×4 · Caja Real', desc: 'Camioneta 4×4 elevada con caja trasera abierta real, barra antivuelco LED y tumba-burros.',
    color: '#a84324', accentColor: '#1f232b', rimId: 'offroad', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 34, accel: 16, brake: 24, turn: 1.5, fuel: 74, capacity: 82,
    width: 2.08, length: 5.15, height: 1.88, wheelRadius: 0.49, wheelWidth: 0.36, health: 135, mass: 1850,
    kit: { rollbar: true, bullbar: true, lightbar: true, steps: true, cabType: 'regular' }
  }),
  v({
    id: 'tractor', name: 'Tractor con Remolque', bodyStyle: 'tractor', category: 'Transporte', price: 360,
    tag: 'Campo · Remolque', desc: 'Tractor agrícola con cofre angosto, chimenea, cabina alta y remolque articulado.',
    color: '#2e7d32', accentColor: '#d4af37', rimId: 'steel', rimColor: '#d4af37', taillightShape: 'round',
    maxSpeed: 20, accel: 9, brake: 16, turn: 1.15, fuel: 84, capacity: 100,
    width: 2.05, length: 4.3, height: 2.35, wheelRadius: 0.62, wheelWidth: 0.38, frontWheelRadius: 0.44, rearWheelRadius: 0.78, health: 195, mass: 3300
  }),
  v({
    id: 'jetski', name: 'Moto Acuática', bodyStyle: 'jetski', category: 'Especial', price: 420,
    tag: 'Marino · Olas', desc: 'Moto acuática deportiva para surcar las olas de Playa Hermosa y la bahía.',
    color: '#00d8ff', accentColor: '#101418', rimId: 'sport', rimColor: '#38d9ff', taillightShape: 'bar', taillightColor: '#38d9ff', turbo: true, water: true,
    maxSpeed: 42, accel: 26, brake: 24, turn: 2.6, fuel: 60, capacity: 70,
    width: 1.1, length: 2.6, height: 1.05, wheelRadius: 0.2, wheelWidth: 0.18, health: 65, mass: 230
  }),
  v({
    id: 'mustang', name: 'Mustang GT', bodyStyle: 'mustang', category: 'Deportivo', price: 500,
    tag: 'Muscle · Tríada', desc: 'Muscle car fastback de cofre largo, toma de aire, franjas de carrera y calaveras tríada.',
    color: '#d91e36', accentColor: '#f8f9fa', rimId: 'racing', rimColor: '#eef3f8', taillightShape: 'tribar', turbo: true,
    maxSpeed: 47, accel: 23, brake: 31, turn: 1.9, fuel: 52, capacity: 60,
    width: 1.98, length: 4.72, height: 1.32, wheelRadius: 0.41, wheelWidth: 0.33, health: 112, mass: 1480,
    kit: { stripes: true, scoop: true, spoiler: 'lip' }
  }),
  v({
    id: 'sports', name: 'Deportivo Turbo', bodyStyle: 'sports', category: 'Deportivo', price: 600,
    tag: 'Supercar · Cuña', desc: 'Deportivo de motor central en cuña afilada con tomas laterales y alerón GT.',
    color: '#c62828', accentColor: '#14171f', rimId: 'sport', rimColor: '#d4af37', taillightShape: 'bar', turbo: true,
    maxSpeed: 50, accel: 25, brake: 33, turn: 1.98, fuel: 42, capacity: 48,
    width: 2.02, length: 4.42, height: 1.16, wheelRadius: 0.40, wheelWidth: 0.34, health: 88, mass: 1120,
    kit: { spoiler: 'gt', diffuser: true }
  }),
  v({
    id: 'truck', name: 'Tráiler de Carretera', bodyStyle: 'truck', category: 'Transporte', price: 720,
    tag: 'Tractocamión · 10 Llantas', desc: 'Tractocamión americano con chimeneas cromadas y caja seca articulada de 10 llantas.',
    color: '#c81d25', accentColor: '#e8ecf4', rimId: 'steel', rimColor: '#eef3f8', taillightShape: 'tribar', turbo: true,
    maxSpeed: 29, accel: 12, brake: 21, turn: 1.18, fuel: 120, capacity: 140,
    width: 2.48, length: 6.4, height: 2.95, wheelRadius: 0.54, wheelWidth: 0.40, health: 225, mass: 4200,
    kit: { trailerType: 'box' }
  }),
  v({
    id: 'avioneta', name: 'Avioneta Ligera', bodyStyle: 'avioneta', category: 'Especial', price: 880,
    tag: 'Aéreo · Vuelo Libre', desc: 'Avioneta monomotor para despegar y sobrevolar las cordilleras y costas de Hikland.',
    color: '#e8ecf4', accentColor: '#d92b2b', rimId: 'sport', rimColor: '#c8d0d8', taillightShape: 'round', turbo: true, flight: true,
    maxSpeed: 46, accel: 22, brake: 20, turn: 2.0, maxAscend: 18, maxDescend: 16, maxAltitude: 120, hoverHeight: 0.9, fuel: 120, capacity: 120,
    width: 4.6, length: 3.6, height: 1.3, wheelRadius: 0.2, wheelWidth: 0.18, health: 95, mass: 280
  }),

  // =========================================================================
  // 48 NUEVOS VEHÍCULOS
  // =========================================================================

  // ---- TROPHY TRUCKS & BAJA 1000 (10 NUEVOS) ----
  v({
    id: 'trophy_baja1000', name: 'Trophy Truck Baja 1000 #1', bodyStyle: 'trophy', category: 'Baja 1000', price: 620,
    tag: 'Baja 1000 · Rey Dunas', desc: 'Trophy Truck de competencia con suspensión larga expuesta, jaula trasera y doble refacción.',
    color: '#ff5a1f', accentColor: '#161922', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 47, accel: 24, brake: 30, turn: 1.88, fuel: 90, capacity: 100,
    width: 2.38, length: 5.35, height: 1.98, wheelRadius: 0.56, wheelWidth: 0.42, health: 170, mass: 1950,
    kit: { spareTires: 2, lightbar: true, shockColor: '#38d9ff', duneFlag: true, numberPlate: true }
  }),
  v({
    id: 'trophy_desierto', name: 'Trophy Truck Sol Rojo #42', bodyStyle: 'trophy', category: 'Baja 1000', price: 660,
    tag: 'Baja 1000 · Desierto', desc: 'Chasis ancho de fibra, barra LED doble, amortiguadores bypass dorados y vuelo equilibrado.',
    color: '#c91f2f', accentColor: '#ffd166', rimId: 'offroad', rimColor: '#d4af37', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 48, accel: 25, brake: 30, turn: 1.90, fuel: 92, capacity: 105,
    width: 2.42, length: 5.4, height: 2.0, wheelRadius: 0.57, wheelWidth: 0.43, health: 175, mass: 1980,
    kit: { spareTires: 2, lightbar: true, doubleLightbar: true, shockColor: '#ffd166', duneFlag: true }
  }),
  v({
    id: 'trophy_v8', name: 'Trophy Truck V8 Coyote #77', bodyStyle: 'trophy', category: 'Baja 1000', price: 700,
    tag: 'Baja 1000 · V8 Pro', desc: 'V8 de 900 HP con recorrido extremo de suspensión y jaula tubular de titanio.',
    color: '#1b6ca8', accentColor: '#f8f9fa', rimId: 'offroad', rimColor: '#eef3f8', taillightShape: 'tribar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 49, accel: 26, brake: 31, turn: 1.92, fuel: 95, capacity: 110,
    width: 2.44, length: 5.45, height: 2.02, wheelRadius: 0.58, wheelWidth: 0.44, health: 180, mass: 2020,
    kit: { spareTires: 2, lightbar: true, shockColor: '#ff3e3e', hoodVent: true, duneFlag: true }
  }),
  v({
    id: 'trophy_6100', name: 'Trophy Spec 6100 #19', bodyStyle: 'trophy', category: 'Baja 1000', price: 540,
    tag: 'Baja 1000 · Spec 6100', desc: 'Versión más ligera y ágil de Trophy Truck ideal para encadenar saltos en dunas.',
    color: '#2ec4b6', accentColor: '#181e28', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 45, accel: 23, brake: 29, turn: 1.98, fuel: 82, capacity: 92,
    width: 2.26, length: 5.1, height: 1.92, wheelRadius: 0.53, wheelWidth: 0.40, health: 155, mass: 1720,
    kit: { spareTires: 1, lightbar: true, shockColor: '#2dff88', duneFlag: true }
  }),
  v({
    id: 'baja_bug', name: 'Baja Bug Clásico #5', bodyStyle: 'bocho', category: 'Baja 1000', price: 320,
    tag: 'Baja 1000 · Leyenda', desc: 'Bocho recortado Baja 1000 elevado, motor trasero expuesto con escapes, barra LED y llantas anchas.',
    color: '#f4a261', accentColor: '#1b1f27', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'round', turbo: true,
    maxSpeed: 41, accel: 21, brake: 27, turn: 2.05, fuel: 60, capacity: 68,
    width: 1.96, length: 3.95, height: 1.68, wheelRadius: 0.47, wheelWidth: 0.36, health: 120, mass: 920,
    kit: { bajaBug: true, lightbar: true, duneFlag: true }
  }),
  v({
    id: 'baja_buggy1', name: 'Buggy Clase 1 Baja #104', bodyStyle: 'buggy', category: 'Baja 1000', price: 490,
    tag: 'Baja 1000 · Clase 1', desc: 'Jaula tubular abierta ultraligera con suspensión de largo recorrido y motor trasero.',
    color: '#06d6a0', accentColor: '#141923', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 46, accel: 26, brake: 30, turn: 2.22, fuel: 64, capacity: 72,
    width: 2.18, length: 4.35, height: 1.56, wheelRadius: 0.49, wheelWidth: 0.38, health: 125, mass: 880,
    kit: { buggyType: 'class1', lightbar: true, duneFlag: true, spareTire: true }
  }),
  v({
    id: 'baja_sandrail', name: 'Sand Rail V6 Dunas #88', bodyStyle: 'buggy', category: 'Baja 1000', price: 410,
    tag: 'Dunas · Saltos', desc: 'Arenero tubular ultraligero con trompa estrecha, llantas traseras anchas y vuelos largos.',
    color: '#ffd166', accentColor: '#1c1f28', rimId: 'racing', rimColor: '#1e222b', taillightShape: 'round', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 44, accel: 27, brake: 29, turn: 2.35, fuel: 50, capacity: 56,
    width: 2.05, length: 3.95, height: 1.46, wheelRadius: 0.46, wheelWidth: 0.36, health: 100, mass: 680,
    kit: { buggyType: 'sandrail', lightbar: true, duneFlag: true }
  }),
  v({
    id: 'baja_utv', name: 'UTV Side-by-Side 4×4 #912', bodyStyle: 'buggy', category: 'Baja 1000', price: 380,
    tag: 'Dunas · UTV Turbo', desc: 'Side-by-Side compacto 4×4 con jaula deportiva, techo corto y gran agilidad en arena.',
    color: '#7c3aed', accentColor: '#1a1d26', rimId: 'offroad', rimColor: '#38d9ff', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 42, accel: 24, brake: 29, turn: 2.28, fuel: 54, capacity: 60,
    width: 1.84, length: 3.45, height: 1.66, wheelRadius: 0.43, wheelWidth: 0.33, health: 115, mass: 740,
    kit: { buggyType: 'utv', lightbar: true, duneFlag: true }
  }),
  v({
    id: 'baja_moto450', name: 'Moto Enduro Baja 450X #1X', bodyStyle: 'moto', category: 'Baja 1000', price: 290,
    tag: 'Baja 1000 · Enduro', desc: 'Moto de rally del desierto con salpicadera alta, horquilla larga, torre de navegación y saltos.',
    color: '#e63946', accentColor: '#f8f9fa', rimId: 'offroad', rimColor: '#d4af37', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 44, accel: 24, brake: 29, turn: 2.32, fuel: 34, capacity: 40,
    width: 0.84, length: 2.28, height: 1.32, wheelRadius: 0.41, wheelWidth: 0.16, health: 72, mass: 145,
    kit: { motoType: 'baja', highFender: true, handguards: true }
  }),
  v({
    id: 'baja_quad700', name: 'Quad Raptor 700 Dunas', bodyStyle: 'atv4x4', category: 'Baja 1000', price: 310,
    tag: 'Dunas · Racing Quad', desc: 'Cuatrimoto deportiva de suspensión ancha, alerones aerodinámicos y banderín de arena.',
    color: '#118ab2', accentColor: '#ffd166', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 43, accel: 25, brake: 30, turn: 2.32, fuel: 46, capacity: 52,
    width: 1.46, length: 2.32, height: 1.20, wheelRadius: 0.43, wheelWidth: 0.36, health: 100, mass: 320,
    kit: { duneFlag: true, sportQuad: true }
  }),

  // ---- MONSTER TRUCKS (6 NUEVOS) ----
  v({
    id: 'monster_titan', name: 'Monster Truck Titán 4×4', bodyStyle: 'monster', category: 'Monster Truck', price: 780,
    tag: 'Monster · Coloso', desc: 'Pick Up montada sobre chasis tubular colosal, 4 amortiguadores gigantes y llantas de 1.8m.',
    color: '#1d4ed8', accentColor: '#ffd166', rimId: 'offroad', rimColor: '#ffd166', taillightShape: 'classic', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 37, accel: 19, brake: 24, turn: 1.55, fuel: 110, capacity: 125,
    width: 3.45, length: 5.55, height: 3.15, wheelRadius: 0.92, wheelWidth: 0.64, health: 260, mass: 4500,
    kit: { bodyVariant: 'pickup', blower: true, shockColor: '#ffd166', rollbar: true }
  }),
  v({
    id: 'monster_el_toro', name: 'Monster Truck El Toro Bravo', bodyStyle: 'monster', category: 'Monster Truck', price: 820,
    tag: 'Monster · Show', desc: 'Furia roja y dorada con supercargador cromado, barra de luces y rebotes espectaculares.',
    color: '#dc2626', accentColor: '#f59e0b', rimId: 'gold', rimColor: '#d4af37', taillightShape: 'tribar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 38, accel: 20, brake: 24, turn: 1.58, fuel: 112, capacity: 128,
    width: 3.52, length: 5.6, height: 3.2, wheelRadius: 0.94, wheelWidth: 0.65, health: 270, mass: 4600,
    kit: { bodyVariant: 'pickup', blower: true, shockColor: '#ff5533', horns: true, rollbar: true }
  }),
  v({
    id: 'monster_tiburon', name: 'Monster Truck Tiburón Azul', bodyStyle: 'monster', category: 'Monster Truck', price: 800,
    tag: 'Monster · SUV', desc: 'Carrocería SUV agresiva con aleta superior, amortiguadores cian y llantas gigantes.',
    color: '#0284c7', accentColor: '#38d9ff', rimId: 'offroad', rimColor: '#38d9ff', taillightShape: 'bar', taillightColor: '#38d9ff', turbo: true,
    maxSpeed: 38, accel: 20, brake: 25, turn: 1.6, fuel: 108, capacity: 122,
    width: 3.48, length: 5.45, height: 3.18, wheelRadius: 0.92, wheelWidth: 0.64, health: 265, mass: 4450,
    kit: { bodyVariant: 'suv', blower: true, shockColor: '#38d9ff', fin: true }
  }),
  v({
    id: 'monster_craneo', name: 'Monster Truck Sombra Nocturna', bodyStyle: 'monster', category: 'Monster Truck', price: 840,
    tag: 'Monster · Nocturno', desc: 'Negro mate con jaula violeta neón, escapes hacia arriba y calaveras diamante.',
    color: '#181a22', accentColor: '#b55cff', rimId: 'offroad', rimColor: '#b55cff', taillightShape: 'diamond', taillightColor: '#b55cff', turbo: true,
    maxSpeed: 39, accel: 21, brake: 25, turn: 1.62, fuel: 115, capacity: 130,
    width: 3.50, length: 5.55, height: 3.2, wheelRadius: 0.95, wheelWidth: 0.65, health: 275, mass: 4550,
    kit: { bodyVariant: 'pickup', blower: true, shockColor: '#b55cff', rollbar: true }
  }),
  v({
    id: 'monster_dunas', name: 'Monster Truck Rey de Dunas', bodyStyle: 'monster', category: 'Monster Truck', price: 850,
    tag: 'Monster · Dunas', desc: 'Ajustado con resortes ultra suaves para devorar y rebotar sobre las dunas más altas.',
    color: '#f97316', accentColor: '#1e293b', rimId: 'offroad', rimColor: '#eef3f8', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 40, accel: 22, brake: 25, turn: 1.66, fuel: 115, capacity: 130,
    width: 3.55, length: 5.5, height: 3.22, wheelRadius: 0.95, wheelWidth: 0.65, health: 265, mass: 4250,
    kit: { bodyVariant: 'pickup', blower: true, shockColor: '#2dff88', rollbar: true, duneFlag: true }
  }),
  v({
    id: 'monster_escolar', name: 'Monster Bus Escolar', bodyStyle: 'monster', category: 'Monster Truck', price: 890,
    tag: 'Monster · Bus Escolar', desc: '¡Un autobús escolar amarillo montado sobre chasis y ruedas colosales de Monster Truck!',
    color: '#f5b700', accentColor: '#181a20', rimId: 'steel', rimColor: '#ffd166', taillightShape: 'round', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 35, accel: 18, brake: 23, turn: 1.45, fuel: 125, capacity: 145,
    width: 3.55, length: 6.4, height: 3.45, wheelRadius: 0.94, wheelWidth: 0.64, health: 300, mass: 5400,
    kit: { bodyVariant: 'schoolbus', shockColor: '#ff3e3e', stopArm: true }
  }),

  // ---- AUTOBUSES ESCOLARES Y DE PASAJEROS (6 NUEVOS) ----
  v({
    id: 'schoolbus_clasico', name: 'Autobús Escolar Clásico', bodyStyle: 'schoolbus', category: 'Escolar & Bus', price: 460,
    tag: 'Escolar · Icónico', desc: 'Autobús escolar amarillo con trompa, franjas negras, señal lateral ALTO y luces de techo.',
    color: '#f5b700', accentColor: '#17191f', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'round',
    maxSpeed: 28, accel: 11, brake: 20, turn: 1.15, fuel: 115, capacity: 135,
    width: 2.48, length: 7.4, height: 2.95, wheelRadius: 0.52, wheelWidth: 0.36, health: 220, mass: 5200,
    kit: { busStyle: 'classic', stopArm: true, roofLights: true }
  }),
  v({
    id: 'schoolbus_corto', name: 'Microbús Escolar Hikland', bodyStyle: 'schoolbus', category: 'Escolar & Bus', price: 340,
    tag: 'Escolar · Barrio', desc: 'Autobús escolar compacto y ágil para recoger estudiantes en villas y colinas.',
    color: '#f7c21b', accentColor: '#1c2028', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'round',
    maxSpeed: 31, accel: 13, brake: 23, turn: 1.42, fuel: 85, capacity: 98,
    width: 2.24, length: 5.5, height: 2.68, wheelRadius: 0.46, wheelWidth: 0.32, health: 175, mass: 3400,
    kit: { busStyle: 'short', stopArm: true, roofLights: true }
  }),
  v({
    id: 'schoolbus_4x4', name: 'Autobús Escolar 4×4 Sierra', bodyStyle: 'schoolbus', category: 'Escolar & Bus', price: 540,
    tag: 'Escolar · 4×4', desc: 'Autobús escolar elevado con tracción 4×4, portaequipaje de expedición y defensa reforzada.',
    color: '#e5a100', accentColor: '#1c242b', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'classic', turbo: true,
    maxSpeed: 32, accel: 14, brake: 22, turn: 1.32, fuel: 110, capacity: 130,
    width: 2.44, length: 6.4, height: 3.10, wheelRadius: 0.58, wheelWidth: 0.42, health: 235, mass: 4600,
    kit: { busStyle: 'offroad', stopArm: true, roofRack: true, bullbar: true, roofLights: true }
  }),
  v({
    id: 'bus_urbano', name: 'Autobús Urbano Ruta 06:55', bodyStyle: 'bus_coach', category: 'Escolar & Bus', price: 480,
    tag: 'Urbano · Pasajeros', desc: 'Autobús de transporte público de frente panorámico con letrero luminoso de ruta.',
    color: '#2563eb', accentColor: '#f8fafc', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 29, accel: 11, brake: 21, turn: 1.18, fuel: 120, capacity: 140,
    width: 2.50, length: 7.4, height: 2.98, wheelRadius: 0.52, wheelWidth: 0.36, health: 220, mass: 5600,
    kit: { coachType: 'city', acUnit: true }
  }),
  v({
    id: 'bus_turismo', name: 'Autobús Turismo Panorámico', bodyStyle: 'bus_coach', category: 'Escolar & Bus', price: 610,
    tag: 'Turismo · 3 Ejes', desc: 'Autocar ejecutivo de carretera con doble eje trasero, ventanas corridas y gran autonomía.',
    color: '#0f766e', accentColor: '#f6b84c', rimId: 'sport', rimColor: '#eef3f8', taillightShape: 'bar', turbo: true,
    maxSpeed: 34, accel: 13, brake: 22, turn: 1.12, fuel: 150, capacity: 170,
    width: 2.55, length: 7.5, height: 3.15, wheelRadius: 0.54, wheelWidth: 0.38, health: 240, mass: 6400,
    kit: { coachType: 'tour', dualRear: true, acUnit: true }
  }),
  v({
    id: 'van_escolar', name: 'Van Escolar / Combi', bodyStyle: 'cargo_truck', category: 'Escolar & Bus', price: 230,
    tag: 'Escolar · Combi', desc: 'Furgoneta escolar acristalada con portaequipaje y franja de seguridad.',
    color: '#fbbf24', accentColor: '#1f2430', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 32, accel: 14, brake: 24, turn: 1.62, fuel: 66, capacity: 74,
    width: 1.98, length: 4.85, height: 2.15, wheelRadius: 0.41, wheelWidth: 0.30, health: 135, mass: 1950,
    kit: { cargoType: 'van_window', roofRack: true }
  }),

  // ---- CAMIONES DE TRANSPORTE Y CARGA (10 NUEVOS) ----
  v({
    id: 'camion_caja', name: 'Camión de Reparto Caja Seca', bodyStyle: 'cargo_truck', category: 'Transporte', price: 420,
    tag: 'Transporte · Logística', desc: 'Camión chato de carga con caja seca rígida ideal para fletes entre comercios.',
    color: '#f1f5f9', accentColor: '#2563eb', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 30, accel: 12, brake: 21, turn: 1.30, fuel: 95, capacity: 110,
    width: 2.32, length: 6.2, height: 2.85, wheelRadius: 0.49, wheelWidth: 0.35, health: 190, mass: 3600,
    kit: { cargoType: 'box', cabOver: true }
  }),
  v({
    id: 'camion_volteo', name: 'Camión de Volteo / Dompe', bodyStyle: 'cargo_truck', category: 'Transporte', price: 560,
    tag: 'Minería · Dompe 3 Ejes', desc: 'Camión minero pesado con tolva de acero reforzado y doble eje trasero para acarrear mineral.',
    color: '#d97706', accentColor: '#272b33', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'round',
    maxSpeed: 27, accel: 11, brake: 19, turn: 1.18, fuel: 115, capacity: 135,
    width: 2.48, length: 6.6, height: 2.95, wheelRadius: 0.56, wheelWidth: 0.42, health: 250, mass: 5800,
    kit: { cargoType: 'dump', dualRear: true, beacon: true }
  }),
  v({
    id: 'camion_plataforma', name: 'Camión Plataforma Plana', bodyStyle: 'cargo_truck', category: 'Transporte', price: 450,
    tag: 'Transporte · Madera/Acero', desc: 'Camión de plataforma abierta con tablones, barandales bajos y carga de vigas.',
    color: '#1e3a5f', accentColor: '#b45309', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 30, accel: 12, brake: 21, turn: 1.28, fuel: 98, capacity: 115,
    width: 2.36, length: 6.4, height: 2.55, wheelRadius: 0.50, wheelWidth: 0.36, health: 195, mass: 3800,
    kit: { cargoType: 'flatbed', cabOver: true, cargoLoad: true }
  }),
  v({
    id: 'camion_pipa', name: 'Camión Pipa Cisterna', bodyStyle: 'cargo_truck', category: 'Transporte', price: 580,
    tag: 'Transporte · Cisterna', desc: 'Camión cisterna cromado de 3 ejes para transportar combustible y agua entre regiones.',
    color: '#e2e8f0', accentColor: '#dc2626', rimId: 'steel', rimColor: '#eef3f8', taillightShape: 'round',
    maxSpeed: 28, accel: 11, brake: 20, turn: 1.18, fuel: 145, capacity: 165,
    width: 2.44, length: 6.8, height: 2.88, wheelRadius: 0.54, wheelWidth: 0.39, health: 220, mass: 5200,
    kit: { cargoType: 'tanker', dualRear: true }
  }),
  v({
    id: 'camion_mudanza', name: 'Camión de Mudanzas Express', bodyStyle: 'cargo_truck', category: 'Transporte', price: 440,
    tag: 'Transporte · Mudanzas', desc: 'Camión de gran volumen con copete aerodinámico sobre cabina para traslados urbanos.',
    color: '#ea580c', accentColor: '#fef3c7', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 29, accel: 12, brake: 21, turn: 1.26, fuel: 98, capacity: 112,
    width: 2.38, length: 6.6, height: 3.05, wheelRadius: 0.50, wheelWidth: 0.36, health: 195, mass: 3900,
    kit: { cargoType: 'moving', cabOver: false }
  }),
  v({
    id: 'camion_grua', name: 'Grúa de Rescate Vial', bodyStyle: 'cargo_truck', category: 'Transporte', price: 520,
    tag: 'Servicio · Grúa', desc: 'Camión grúa con pluma trasera inclinada, torreta ámbar y defensas pesadas.',
    color: '#eab308', accentColor: '#1e293b', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'bar', taillightColor: '#ff9f1c', turbo: true,
    maxSpeed: 32, accel: 14, brake: 23, turn: 1.38, fuel: 92, capacity: 105,
    width: 2.30, length: 5.9, height: 2.58, wheelRadius: 0.50, wheelWidth: 0.37, health: 210, mass: 3700,
    kit: { cargoType: 'tow', beacon: true, bullbar: true }
  }),
  v({
    id: 'camion_bomberos', name: 'Camión de Bomberos Hikland', bodyStyle: 'cargo_truck', category: 'Transporte', price: 690,
    tag: 'Emergencia · Escalera', desc: 'Autobomba roja con escalera telescópica en techo, compartimentos cromados y torreta.',
    color: '#b91c1c', accentColor: '#f8fafc', rimId: 'steel', rimColor: '#eef3f8', taillightShape: 'bar', turbo: true,
    maxSpeed: 34, accel: 15, brake: 23, turn: 1.24, fuel: 120, capacity: 140,
    width: 2.48, length: 7.2, height: 3.02, wheelRadius: 0.55, wheelWidth: 0.40, health: 255, mass: 5900,
    kit: { cargoType: 'fire', cabOver: true, dualRear: true, siren: true }
  }),
  v({
    id: 'trailer_pipa', name: 'Tráiler Cisterna Largo', bodyStyle: 'truck', category: 'Transporte', price: 790,
    tag: 'Tráiler · Pipa 10 Llantas', desc: 'Tractocamión con enorme semirremolque cisterna cilíndrico cromado.',
    color: '#1e40af', accentColor: '#e2e8f0', rimId: 'steel', rimColor: '#eef3f8', taillightShape: 'round', turbo: true,
    maxSpeed: 29, accel: 12, brake: 20, turn: 1.15, fuel: 155, capacity: 180,
    width: 2.48, length: 6.4, height: 2.95, wheelRadius: 0.54, wheelWidth: 0.40, health: 235, mass: 4600,
    kit: { trailerType: 'tanker' }
  }),
  v({
    id: 'trailer_plataforma', name: 'Tráiler Plataforma Pesada', bodyStyle: 'truck', category: 'Transporte', price: 760,
    tag: 'Tráiler · Cama Baja', desc: 'Tractocamión de ruta pesada con semirremolque de plataforma y contenedores.',
    color: '#166534', accentColor: '#f59e0b', rimId: 'steel', rimColor: '#eef3f8', taillightShape: 'tribar', turbo: true,
    maxSpeed: 28, accel: 11, brake: 20, turn: 1.15, fuel: 135, capacity: 155,
    width: 2.48, length: 6.4, height: 2.95, wheelRadius: 0.54, wheelWidth: 0.40, health: 240, mass: 4700,
    kit: { trailerType: 'flatbed' }
  }),
  v({
    id: 'van_carga', name: 'Furgoneta de Carga Express', bodyStyle: 'cargo_truck', category: 'Transporte', price: 250,
    tag: 'Reparto · Ágil', desc: 'Panel cerrada de reparto rápido perfecta para entregas urbanas.',
    color: '#f8fafc', accentColor: '#0ea5e9', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 34, accel: 15, brake: 25, turn: 1.65, fuel: 68, capacity: 76,
    width: 1.98, length: 4.95, height: 2.18, wheelRadius: 0.40, wheelWidth: 0.29, health: 140, mass: 1900,
    kit: { cargoType: 'van' }
  }),

  // ---- PICKUPS, SUVS Y 4x4 ESPECIALES (6 NUEVOS) ----
  v({
    id: 'pickup_doble', name: 'Pick Up Doble Cabina 4×4', bodyStyle: 'pickup', category: 'Todoterreno', price: 370,
    tag: '4×4 · Doble Cabina', desc: 'Pick Up amplia de 4 puertas con caja abierta, estribos metálicos y barra LED en techo.',
    color: '#1e3a8a', accentColor: '#1e2430', rimId: 'offroad', rimColor: '#c8d0d8', taillightShape: 'bar', turbo: true,
    maxSpeed: 36, accel: 17, brake: 26, turn: 1.52, fuel: 80, capacity: 90,
    width: 2.12, length: 5.45, height: 1.92, wheelRadius: 0.49, wheelWidth: 0.36, health: 150, mass: 2050,
    kit: { cabType: 'crew', rollbar: true, lightbar: true, steps: true }
  }),
  v({
    id: 'pickup_raptor', name: 'Pick Up Raptor Desierto', bodyStyle: 'pickup', category: 'Todoterreno', price: 470,
    tag: '4×4 · Dunas Sport', desc: 'Pick Up ensanchada de alto desempeño con parrilla deportiva, skid plate y suspensión off-road.',
    color: '#0284c7', accentColor: '#111827', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 42, accel: 21, brake: 28, turn: 1.68, fuel: 86, capacity: 96,
    width: 2.26, length: 5.40, height: 2.02, wheelRadius: 0.54, wheelWidth: 0.42, health: 165, mass: 2150,
    kit: { cabType: 'crew', rollbar: true, bullbar: true, lightbar: true, wideFenders: true, spareInBed: true }
  }),
  v({
    id: 'pickup_clasica', name: 'Pick Up Clásica 1978', bodyStyle: 'pickup', category: 'Todoterreno', price: 270,
    tag: 'Clásica · Vintage', desc: 'Camioneta clásica bicolor de líneas rectas, defensas cromadas y caja larga.',
    color: '#0f766e', accentColor: '#f5efe2', rimId: 'retro', rimColor: '#eef3f8', taillightShape: 'classic',
    maxSpeed: 32, accel: 14, brake: 23, turn: 1.48, fuel: 70, capacity: 78,
    width: 2.00, length: 5.05, height: 1.80, wheelRadius: 0.46, wheelWidth: 0.33, health: 135, mass: 1750,
    kit: { cabType: 'regular', chromeBumpers: true, twoTone: true }
  }),
  v({
    id: 'suv_jeep', name: 'Jeep 4×4 Expedición', bodyStyle: 'suv', category: 'Todoterreno', price: 350,
    tag: '4×4 · Roca y Duna', desc: 'Todoterreno corto de parrilla vertical, salpicaderas cuadradas, llanta trasera y snorkel.',
    color: '#4d7c0f', accentColor: '#1c1f26', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'classic', turbo: true,
    maxSpeed: 36, accel: 18, brake: 26, turn: 1.85, fuel: 72, capacity: 80,
    width: 1.98, length: 4.35, height: 1.92, wheelRadius: 0.50, wheelWidth: 0.38, health: 155, mass: 1720,
    kit: { suvType: 'jeep', spareBack: true, snorkel: true, lightbar: true, bullbar: true }
  }),
  v({
    id: 'suv_expedicion', name: 'SUV Expedición Cordillera', bodyStyle: 'suv', category: 'Todoterreno', price: 430,
    tag: '4×4 · Aventura', desc: 'Camioneta familiar todoterreno con canastilla de techo, faros auxiliares y gran tanque.',
    color: '#d97706', accentColor: '#1f2430', rimId: 'offroad', rimColor: '#a97442', taillightShape: 'bar', turbo: true,
    maxSpeed: 38, accel: 18, brake: 27, turn: 1.65, fuel: 92, capacity: 105,
    width: 2.08, length: 4.95, height: 1.96, wheelRadius: 0.48, wheelWidth: 0.35, health: 165, mass: 2150,
    kit: { suvType: 'expedition', roofRack: true, spareBack: true, bullbar: true, lightbar: true }
  }),
  v({
    id: 'suv_humvee', name: 'Todoterreno Blindado 4×4', bodyStyle: 'suv', category: 'Todoterreno', price: 640,
    tag: '4×4 · Ultra Ancho', desc: 'Vehículo ancho y plano de máxima estabilidad en pendientes extremas y terreno roto.',
    color: '#57534e', accentColor: '#1c1917', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'round', turbo: true,
    maxSpeed: 34, accel: 16, brake: 25, turn: 1.52, fuel: 105, capacity: 120,
    width: 2.38, length: 4.85, height: 1.95, wheelRadius: 0.53, wheelWidth: 0.42, health: 240, mass: 2950,
    kit: { suvType: 'humvee', snorkel: true, roofRack: true, bullbar: true }
  }),

  // ---- MOTOS, RALLY, DEPORTIVOS Y SERVICIO URBANO (10 NUEVOS) ----
  v({
    id: 'moto_cross', name: 'Motocross 250 Saltos', bodyStyle: 'moto', category: 'Motos & ATV', price: 220,
    tag: 'Cross · Dunas y Rampas', desc: 'Motocross ultraligera de suspensión altísima diseñada para volar y rebotar en las dunas.',
    color: '#16a34a', accentColor: '#f8fafc', rimId: 'offroad', rimColor: '#1e222b', taillightShape: 'bar', turbo: true,
    maxSpeed: 41, accel: 24, brake: 30, turn: 2.45, fuel: 24, capacity: 28,
    width: 0.80, length: 2.18, height: 1.28, wheelRadius: 0.40, wheelWidth: 0.14, health: 65, mass: 115,
    kit: { motoType: 'cross', highFender: true }
  }),
  v({
    id: 'moto_superbike', name: 'Superbike GP 1000', bodyStyle: 'moto', category: 'Motos & ATV', price: 480,
    tag: 'Pista · 190+ km/h', desc: 'Moto deportiva carenada con parabrisas aerodinámico y aceleración instantánea.',
    color: '#dc2626', accentColor: '#111827', rimId: 'racing', rimColor: '#d4af37', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 52, accel: 27, brake: 34, turn: 2.28, fuel: 28, capacity: 32,
    width: 0.78, length: 2.16, height: 1.14, wheelRadius: 0.35, wheelWidth: 0.19, health: 62, mass: 195,
    kit: { motoType: 'superbike', fairing: true }
  }),
  v({
    id: 'moto_chopper', name: 'Moto Chopper Ruta 1', bodyStyle: 'moto', category: 'Motos & ATV', price: 280,
    tag: 'Cruiser · Cromo', desc: 'Cruiser larga con horquilla cromada inclinada, manubrio alto y doble escape brillante.',
    color: '#1e293b', accentColor: '#d97706', rimId: 'retro', rimColor: '#eef3f8', taillightShape: 'round',
    maxSpeed: 37, accel: 17, brake: 24, turn: 1.85, fuel: 36, capacity: 42,
    width: 0.86, length: 2.52, height: 1.18, wheelRadius: 0.37, wheelWidth: 0.20, health: 75, mass: 290,
    kit: { motoType: 'chopper' }
  }),
  v({
    id: 'rally_wrc', name: 'Hatchback Rally WRC', bodyStyle: 'grandi10', category: 'Deportivo', price: 520,
    tag: 'Rally · WRC 4×4', desc: 'Hatchback de competición con faros auxiliares de rally, pasos anchos y gran alerón.',
    color: '#1d4ed8', accentColor: '#facc15', rimId: 'racing', rimColor: '#d4af37', taillightShape: 'bar', turbo: true,
    maxSpeed: 46, accel: 25, brake: 32, turn: 2.15, fuel: 62, capacity: 70,
    width: 1.94, length: 4.05, height: 1.44, wheelRadius: 0.40, wheelWidth: 0.31, health: 120, mass: 1180,
    kit: { rallyPods: true, bigWing: true, wideFenders: true, stripes: true }
  }),
  v({
    id: 'rally_lancia', name: 'Clásico Rally Grupo B', bodyStyle: 'sports', category: 'Deportivo', price: 590,
    tag: 'Rally · Grupo B', desc: 'Leyenda retro de terracería con 4 faros frontales redondos, tomas de aire y alerón.',
    color: '#f8fafc', accentColor: '#dc2626', rimId: 'racing', rimColor: '#eef3f8', taillightShape: 'round', turbo: true,
    maxSpeed: 48, accel: 26, brake: 32, turn: 2.08, fuel: 58, capacity: 66,
    width: 1.94, length: 4.18, height: 1.24, wheelRadius: 0.40, wheelWidth: 0.32, health: 110, mass: 1050,
    kit: { rallyPods: true, spoiler: 'gt', stripes: true }
  }),
  v({
    id: 'muscle_charger', name: 'Muscle V8 Interceptor', bodyStyle: 'mustang', category: 'Deportivo', price: 560,
    tag: 'Muscle · Blower V8', desc: 'Coupé americano negro mate con supercargador cromado sobresaliendo del cofre.',
    color: '#171920', accentColor: '#ef4444', rimId: 'racing', rimColor: '#c8d0d8', taillightShape: 'bar', taillightColor: '#ff2424', turbo: true,
    maxSpeed: 48, accel: 24, brake: 30, turn: 1.86, fuel: 56, capacity: 64,
    width: 2.02, length: 4.92, height: 1.32, wheelRadius: 0.42, wheelWidth: 0.35, health: 128, mass: 1620,
    kit: { blower: true, spoiler: 'lip', stripes: true }
  }),
  v({
    id: 'supercar_gt', name: 'Hiperdeportivo Amanecer GT', bodyStyle: 'sports', category: 'Deportivo', price: 860,
    tag: 'Hiper · 205 km/h', desc: 'La máquina de asfalto más veloz de Hikland: perfil ultrabajo, difusor y luz LED cian.',
    color: '#f59e0b', accentColor: '#0f172a', rimId: 'gold', rimColor: '#d4af37', taillightShape: 'diamond', taillightColor: '#38d9ff', turbo: true,
    maxSpeed: 55, accel: 28, brake: 36, turn: 2.06, fuel: 52, capacity: 60,
    width: 2.10, length: 4.62, height: 1.12, wheelRadius: 0.41, wheelWidth: 0.36, health: 100, mass: 1180,
    kit: { spoiler: 'gt', diffuser: true, stripes: true }
  }),
  v({
    id: 'taxi_hikland', name: 'Taxi Urbano Hikland', bodyStyle: 'sedan', category: 'Urbano', price: 180,
    tag: 'Servicio · Taxi', desc: 'Sedán amarillo con franja ajedrezada y letrero TAXI luminoso en el techo.',
    color: '#facc15', accentColor: '#18181b', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'classic',
    maxSpeed: 35, accel: 16, brake: 27, turn: 1.78, fuel: 62, capacity: 68,
    width: 1.88, length: 4.48, height: 1.44, wheelRadius: 0.39, wheelWidth: 0.28, health: 105, mass: 1280,
    kit: { taxiSign: true }
  }),
  v({
    id: 'patrulla_hikland', name: 'Patrulla Hikland', bodyStyle: 'sedan', category: 'Urbano', price: 390,
    tag: 'Servicio · Interceptor', desc: 'Sedán interceptor blanco y negro con defensa frontal y torreta de luces azul/rojo.',
    color: '#111827', accentColor: '#f8fafc', rimId: 'steel', rimColor: '#1e222b', taillightShape: 'bar', turbo: true,
    maxSpeed: 44, accel: 21, brake: 30, turn: 1.88, fuel: 70, capacity: 78,
    width: 1.92, length: 4.62, height: 1.46, wheelRadius: 0.40, wheelWidth: 0.30, health: 145, mass: 1520,
    kit: { policeBar: true, bullbar: true, twoToneDoors: true }
  }),
  v({
    id: 'ambulancia_hikland', name: 'Ambulancia de Rescate', bodyStyle: 'cargo_truck', category: 'Urbano', price: 430,
    tag: 'Servicio · Rescate', desc: 'Unidad médica de respuesta rápida con franjas rojas y torreta luminosa superior.',
    color: '#f8fafc', accentColor: '#dc2626', rimId: 'steel', rimColor: '#c8d0d8', taillightShape: 'bar', turbo: true,
    maxSpeed: 38, accel: 17, brake: 26, turn: 1.56, fuel: 84, capacity: 94,
    width: 2.16, length: 5.55, height: 2.48, wheelRadius: 0.45, wheelWidth: 0.33, health: 175, mass: 2800,
    kit: { cargoType: 'ambulance', siren: true }
  })
];

export const OFFICIAL_VEHICLE_MAP = Object.fromEntries(OFFICIAL_VEHICLES.map(item => [item.id, item]));

export function getOfficialVehicle(id) {
  if (!id) return OFFICIAL_VEHICLES[0];
  return OFFICIAL_VEHICLE_MAP[id]
    || OFFICIAL_VEHICLES.find(item => item.bodyStyle === id)
    || OFFICIAL_VEHICLES[0];
}
