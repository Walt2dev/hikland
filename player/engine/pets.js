// pets.js - Mascotas perdidas nocturnas (perros, gatos y aves).
// Reutiliza la mecanica de captura del sistema de fantasmas:
//   1) De noche aparecen mascotas cerca del jugador.
//   2) Con el modo foto (P) les tomas una FOTO para identificarlas (raza + dato).
//   3) Con la linterna (L) apuntando, se "atrapan" para llevarlas a casa.
// Base educativa: cada mascota revela su raza, especie y un dato.
import * as THREE from 'three';

// [nombre de raza, dato corto]
const DOGS = [
  ['Labrador Retriever', 'Cobrador amistoso y buen nadador'],
  ['Golden Retriever', 'Cariñoso y paciente con niños'],
  ['Pastor Alemán', 'Pastor leal y vigilante'],
  ['Bulldog Francés', 'Pequeño, con orejas de murciélago'],
  ['Beagle', 'Sabueso de olfato muy fino'],
  ['Caniche (Poodle)', 'Muy inteligente, de pelo rizado'],
  ['Rottweiler', 'Fuerte y protector'],
  ['Yorkshire Terrier', 'Terrier miniatura de pelo sedoso'],
  ['Dachshund', 'El "perro salchicha" de patas cortas'],
  ['Husky Siberiano', 'Perro de trineo resistente al frío'],
  ['Dóberman', 'Atlético y siempre alerta'],
  ['Shih Tzu', 'Compañero de pelo largo y suave'],
  ['Pomerania', 'Bola de pelo diminuta'],
  ['Border Collie', 'Pastor de ovejas muy veloz'],
  ['Bóxer', 'Juguetón y musculoso'],
  ['Chihuahua', 'La raza más pequeña, muy valiente'],
  ['Gran Danés', 'Gigante de corazón gentil'],
  ['Pug (Carlino)', 'Cara arrugada y muy sociable'],
  ['Bichón Maltés', 'Blanco, pequeño y faldero'],
  ['Samoyedo', 'De la nieve, con "sonrisa" famosa'],
  ['Bulldog Inglés', 'Tranquilo y fornido'],
  ['Cocker Spaniel', 'Orejas largas, buen cazador'],
  ['San Bernardo', 'Rescatista de montaña'],
  ['Akita', 'Japonés, fiel y tranquilo'],
  ['Pitbull', 'Musculoso y muy afectuoso'],
  ['Dálmata', 'Famoso por sus manchas'],
  ['Sabueso', 'Rastreador de rastro y presas'],
  ['Weimaraner', 'Cazador de pelaje plateado'],
  ['Setter Irlandés', 'Rojo y muy energético'],
  ['Mastín', 'Guardián enorme del ganado'],
  ['Galgo', 'Uno de los perros más veloces'],
  ['Chow Chow', 'Lengua azul y gran melena'],
  ['Shar Pei', 'Piel llena de arrugas'],
  ['Bulldog Americano', 'Atlético y leal'],
  ['Basset Hound', 'Orejas largas y gran olfato'],
  ['Jack Russell', 'Terrier incansable y curioso'],
  ['Pinscher', 'Pequeño y buen vigilante'],
  ['Schnauzer', 'Con bigote y barba característicos'],
  ['Vizsla', 'Cazador húngaro de color dorado'],
  ['Bernés de la Montaña', 'Tricolor perro de montaña'],
  ['Galgo Italiano', 'Mini galgo muy elegante'],
  ['Alaskan Malamute', 'Perro de trineo fuerte y peludo']
];

const CATS = [
  ['Persa', 'Pelo largo y cara chata'],
  ['Siamés', 'Elegante y muy vocal'],
  ['Maine Coon', 'Gato gigante y peludo, muy amable'],
  ['Bengalí', 'Manchas que imitan al leopardo'],
  ['Ragdoll', 'Se deja abrazar como un trapo'],
  ['Sphynx', 'Sin pelo, de piel cálida'],
  ['Británico de pelo corto', 'Robusto y tranquilo'],
  ['Azul Ruso', 'Plateado de ojos verdes'],
  ['Abisinio', 'Activo y de pelaje atigrado'],
  ['Birmano', 'Ojos azules y patas blancas'],
  ['Angora Turco', 'Pelo sedoso y muy juguetón'],
  ['Bosque de Noruega', 'Peludo trepador nórdico'],
  ['Escocés Fold', 'Orejas dobladas hacia delante'],
  ['Devon Rex', 'Pelo rizado y orejas enormes'],
  ['Cornish Rex', 'Rizos suaves y cuerpo espigado'],
  ['Manx', 'Sin cola'],
  ['Oriental', 'Delgado y muy comunicativo'],
  ['Bombay', 'Negro como una pantera'],
  ['Exótico de pelo corto', 'Cara de persa con pelo corto'],
  ['American Shorthair', 'Cazador robusto de pelo corto'],
  ['American Curl', 'Orejas curvadas hacia atrás'],
  ['Balinés', 'Como un siamés de pelo largo'],
  ['Sagrado de Birmania', 'Patas blancas y temperamento manso'],
  ['Ceilán', 'Tricolor originario de Sri Lanka'],
  ['Chartreux', 'Gris azulado de Francia'],
  ['Habana Brown', 'Marrón chocolate'],
  ['Bobtail Japonés', 'Cola en forma de pomo'],
  ['LaPerm', 'Rizos sueltos y suaves'],
  ['Nebelung', 'Gris de pelo largo'],
  ['Selkirk Rex', 'Rizos gruesos de oveja'],
  ['Siberiano', 'Gato de bosque ruso resistente'],
  ['Snowshoe', 'Bicolor con "botas" blancas'],
  ['Somalí', 'Abisinio de pelo largo y cola zorra'],
  ['Tonkinés', 'Siamés de tonos dorados'],
  ['Turco Van', 'Le encanta el agua'],
  ['Burmés', 'Ojos dorados y muy sociable'],
  ['Ojos Azules', 'Rarísimo de ojos azules'],
  ['Peterbald', 'Sin pelo y muy delgado'],
  ['Munchkin', 'Patas cortas'],
  ['Khao Manee', 'Blanco, a veces de ojos dispares'],
  ['Donskoy', 'Sin pelo y arrugado'],
  ['Lykoi', 'Su pelo le da aspecto de hombre lobo'],
  ['Cymric', 'Manx de pelo largo'],
  ['Singapura', 'Muy pequeño y curioso'],
  ['Australian Mist', 'Atigrado de tacto suave'],
  ['York Chocolate', 'Marrón de Nueva York'],
  ['Ukrainian Levkoy', 'Sin pelo y orejas dobladas'],
  ['Serengeti', 'Manchado de aspecto salvaje'],
  ['Savannah', 'Híbrido alto y manchado'],
  ['Chausie', 'Híbrido de gato de jungla'],
  ['Ocicat', 'Manchas de ocelote'],
  ['Egyptian Mau', 'Uno de los gatos más rápidos'],
  ['Korat', 'Gris con corazón de ojos verdes'],
  ['Sokoke', 'Atigrado originario de Kenia'],
  ['Aegeo', 'Isleño bicolor de Grecia'],
  ['British Longhair', 'Británico de pelo largo'],
  ['Highland Fold', 'Fold de pelo largo'],
  ['German Rex', 'Rizos alemanes'],
  ['Bambino', 'Sphynx de patas cortas'],
  ['Toyger', 'Mini tigre doméstico'],
  ['Skookum', 'Munchkin de pelo rizado'],
  ['American Wirehair', 'Pelo duro y áspero'],
  ['Ragamuffin', 'Grande, peludo y dócil'],
  ['Manx Longhair', 'Manx peludo de cola corta']
];

const BIRDS = [
  ['Águila Real', 'Cazadora majestuosa de montaña'],
  ['Águila Calva', 'Símbolo de Estados Unidos'],
  ['Águila Imperial Ibérica', 'Muy escasa, vive en España'],
  ['Águila Harpía', 'Una de las más fuertes del mundo'],
  ['Águila Marcial', 'Grande y de las selvas'],
  ['Águila Coronada', 'Lleva una "corona" de plumas'],
  ['Águila de Steller', 'Gigante de las costas del Pacífico'],
  ['Águila Filipina', 'En peligro crítico de extinción'],
  ['Águila Pescadora', 'Se lanza en picado al agua'],
  ['Águila Culebrera', 'Especialista en comer serpientes'],
  ['Águila Perdicera', 'Caza conejos y perdices'],
  ['Águila de Cola Blanca', 'Gran rapaz marina de cola blanca']
];

const SPECIES = [
  { species: 'Perro', list: DOGS, body: 'quad' },
  { species: 'Gato', list: CATS, body: 'quad' },
  { species: 'Ave', list: BIRDS, body: 'bird' }
];

const PALETTE = {
  black: '#23262c', white: '#f2efe6', cream: '#efe3c8', tan: '#c99a63', golden: '#d9a94e',
  brown: '#7a5230', chocolate: '#4e3320', gray: '#8f949c', silver: '#b9c0c8', blue: '#6d7f96',
  red: '#a8412e', orange: '#c97a32', fawn: '#c8a878', pink: '#d9a3a0', slate: '#5b6270',
  dark: '#2a2622', amber: '#d9a73c', green: '#6fae5a', sky: '#6fb7e8', sable: '#4a3626', sand: '#d8c08a'
};

function baseTraits(species) {
  if (species === 'Gato') {
    return {
      species, size: 0.84, bodyW: 0.9, bodyLen: 0.95, legLen: 0.21, headSize: 0.95,
      muzzle: 'short', ears: 'erect', tail: 'long', fur: 'short', pattern: 'solid',
      color: PALETTE.gray, color2: PALETTE.white, eye: PALETTE.green
    };
  }
  if (species === 'Ave') {
    return {
      species, size: 0.95, bodyW: 1, bodyLen: 1.05, legLen: 0.24, headSize: 1,
      muzzle: 'medium', ears: 'none', tail: 'long', fur: 'short', pattern: 'solid',
      color: PALETTE.brown, color2: PALETTE.white, eye: PALETTE.amber,
      bird: { whiteHead: false, crest: 'none', beak: '#d9a73c', wingTip: PALETTE.dark, tailWhite: false, wingspan: 1.05 }
    };
  }
  return {
    species, size: 1, bodyW: 1, bodyLen: 1, legLen: 0.27, headSize: 1,
    muzzle: 'medium', ears: 'floppy', tail: 'long', fur: 'short', pattern: 'solid',
    color: PALETTE.tan, color2: PALETTE.brown, eye: '#2a1a10'
  };
}

const BREED_OVERRIDES = {
  'Labrador Retriever': { color: PALETTE.golden, color2: PALETTE.cream, ears: 'floppy' },
  'Golden Retriever': { color: PALETTE.golden, color2: PALETTE.cream, ears: 'floppy', fur: 'long', tail: 'bushy', size: 1.1 },
  'Pastor Alemán': { color: PALETTE.tan, color2: PALETTE.dark, pattern: 'mask', ears: 'erect', tail: 'bushy', muzzle: 'long' },
  'Bulldog Francés': { size: 0.7, muzzle: 'short', ears: 'large', bodyW: 1.15, legLen: 0.2 },
  'Beagle': { color: PALETTE.white, color2: PALETTE.brown, pattern: 'tricolor', ears: 'long', legLen: 0.28 },
  'Caniche (Poodle)': { color: PALETTE.white, fur: 'curly', ears: 'long', tail: 'pom' },
  'Rottweiler': { color: PALETTE.black, color2: PALETTE.tan, pattern: 'bicolor', size: 1.18, bodyW: 1.12 },
  'Yorkshire Terrier': { size: 0.6, fur: 'long', color: PALETTE.slate, color2: PALETTE.tan, ears: 'erect' },
  'Dachshund': { legLen: 0.13, bodyLen: 1.25, muzzle: 'long', ears: 'long', color: PALETTE.brown },
  'Husky Siberiano': { color: PALETTE.gray, color2: PALETTE.white, pattern: 'mask', ears: 'erect', tail: 'bushy', size: 1.12 },
  'Dóberman': { color: PALETTE.black, color2: PALETTE.tan, pattern: 'bicolor', ears: 'erect', legLen: 0.34, bodyW: 0.9 },
  'Shih Tzu': { size: 0.62, fur: 'long', muzzle: 'short', ears: 'floppy', color: PALETTE.cream, color2: PALETTE.brown },
  'Pomerania': { size: 0.5, fur: 'long', ears: 'erect', tail: 'pom', color: PALETTE.orange },
  'Border Collie': { color: PALETTE.black, color2: PALETTE.white, pattern: 'bicolor', ears: 'erect', fur: 'long' },
  'Bóxer': { muzzle: 'short', ears: 'floppy', color: PALETTE.fawn, color2: PALETTE.dark, pattern: 'mask', bodyW: 1.1 },
  'Chihuahua': { size: 0.45, ears: 'large', color: PALETTE.fawn },
  'Gran Danés': { size: 1.55, legLen: 0.42, color: PALETTE.slate, muzzle: 'long', ears: 'floppy' },
  'Pug (Carlino)': { size: 0.68, muzzle: 'short', ears: 'floppy', tail: 'curled', color: PALETTE.fawn, color2: PALETTE.dark, pattern: 'mask', bodyW: 1.15 },
  'Bichón Maltés': { size: 0.55, color: PALETTE.white, fur: 'long', ears: 'long' },
  'Samoyedo': { color: PALETTE.white, fur: 'long', ears: 'erect', tail: 'curled', size: 1.05 },
  'Bulldog Inglés': { size: 0.85, bodyW: 1.3, legLen: 0.22, muzzle: 'short', ears: 'floppy', color: PALETTE.fawn },
  'Cocker Spaniel': { ears: 'long', fur: 'long', color: PALETTE.golden, tail: 'short' },
  'San Bernardo': { size: 1.45, fur: 'long', color: PALETTE.white, color2: PALETTE.red, pattern: 'bicolor', ears: 'floppy' },
  'Akita': { size: 1.18, ears: 'erect', tail: 'curled', color: PALETTE.cream, color2: PALETTE.white },
  'Pitbull': { bodyW: 1.18, muzzle: 'short', ears: 'floppy', color: PALETTE.slate },
  'Dálmata': { color: PALETTE.white, color2: PALETTE.black, pattern: 'spots', ears: 'floppy', legLen: 0.32 },
  'Sabueso': { muzzle: 'long', ears: 'long', color: PALETTE.brown, color2: PALETTE.dark, pattern: 'bicolor' },
  'Weimaraner': { color: PALETTE.silver, ears: 'long', muzzle: 'long', legLen: 0.34 },
  'Setter Irlandés': { color: PALETTE.red, fur: 'long', ears: 'long', tail: 'bushy' },
  'Mastín': { size: 1.6, bodyW: 1.25, color: PALETTE.fawn, ears: 'floppy', muzzle: 'short' },
  'Galgo': { size: 1.1, bodyW: 0.72, legLen: 0.42, muzzle: 'long', ears: 'folded', color: PALETTE.fawn },
  'Chow Chow': { size: 1.05, fur: 'long', tail: 'curled', ears: 'erect', color: PALETTE.red },
  'Shar Pei': { bodyW: 1.2, muzzle: 'short', color: PALETTE.fawn, wrinkles: true },
  'Bulldog Americano': { bodyW: 1.2, muzzle: 'short', ears: 'floppy', color: PALETTE.white, color2: PALETTE.dark, pattern: 'bicolor' },
  'Basset Hound': { size: 0.9, legLen: 0.14, bodyLen: 1.22, ears: 'long', muzzle: 'long', color: PALETTE.white, color2: PALETTE.brown, pattern: 'tricolor' },
  'Jack Russell': { size: 0.72, color: PALETTE.white, color2: PALETTE.brown, pattern: 'bicolor', ears: 'floppy' },
  'Pinscher': { size: 0.6, ears: 'erect', color: PALETTE.black, color2: PALETTE.tan, pattern: 'bicolor', legLen: 0.3 },
  'Schnauzer': { fur: 'wiry', ears: 'folded', muzzle: 'long', color: PALETTE.slate, color2: PALETTE.silver, beard: true },
  'Vizsla': { color: PALETTE.golden, ears: 'long', legLen: 0.34 },
  'Bernés de la Montaña': { size: 1.4, fur: 'long', color: PALETTE.black, color2: PALETTE.red, pattern: 'tricolor', ears: 'floppy' },
  'Galgo Italiano': { size: 0.55, bodyW: 0.7, legLen: 0.32, muzzle: 'long', ears: 'folded', color: PALETTE.fawn },
  'Alaskan Malamute': { size: 1.25, color: PALETTE.gray, color2: PALETTE.white, pattern: 'mask', ears: 'erect', tail: 'bushy', fur: 'long' },

  'Persa': { fur: 'long', muzzle: 'short', bodyW: 1.08, color: PALETTE.cream, color2: PALETTE.brown, tail: 'bushy' },
  'Siamés': { color: PALETTE.cream, color2: PALETTE.chocolate, pattern: 'pointed', bodyW: 0.78, legLen: 0.23, eye: PALETTE.sky, ears: 'large', tail: 'long' },
  'Maine Coon': { size: 1.28, fur: 'long', tail: 'bushy', ears: 'tufted', color: PALETTE.brown, color2: PALETTE.dark, pattern: 'tabby' },
  'Bengalí': { color: PALETTE.fawn, color2: PALETTE.brown, pattern: 'rosettes', bodyW: 0.95 },
  'Ragdoll': { fur: 'long', pattern: 'pointed', color: PALETTE.cream, color2: PALETTE.slate, eye: PALETTE.sky, tail: 'bushy' },
  'Sphynx': { fur: 'hairless', color: PALETTE.pink, ears: 'large', wrinkles: true },
  'Británico de pelo corto': { bodyW: 1.12, muzzle: 'short', color: PALETTE.blue, color2: PALETTE.silver },
  'Azul Ruso': { color: PALETTE.gray, color2: PALETTE.silver, eye: PALETTE.green, bodyW: 0.85 },
  'Abisinio': { pattern: 'tabby', color: PALETTE.sand, color2: PALETTE.brown, bodyW: 0.85, ears: 'large' },
  'Birmano': { fur: 'long', pattern: 'pointed', color: PALETTE.cream, color2: PALETTE.chocolate, eye: PALETTE.sky },
  'Angora Turco': { fur: 'long', color: PALETTE.white, color2: PALETTE.silver },
  'Bosque de Noruega': { fur: 'long', size: 1.1, tail: 'bushy', ears: 'tufted', color: PALETTE.brown, color2: PALETTE.dark, pattern: 'tabby' },
  'Escocés Fold': { ears: 'folded', bodyW: 1.05, muzzle: 'short', color: PALETTE.gray },
  'Devon Rex': { fur: 'curly', ears: 'large', bodyW: 0.8, color: PALETTE.chocolate },
  'Cornish Rex': { fur: 'curly', bodyW: 0.72, ears: 'large', color: PALETTE.cream },
  'Manx': { tail: 'none', bodyW: 1.05, color: PALETTE.gray },
  'Oriental': { bodyW: 0.7, ears: 'large', muzzle: 'long', color: PALETTE.slate, pattern: 'solid' },
  'Bombay': { color: PALETTE.black, color2: PALETTE.black, eye: PALETTE.amber },
  'Exótico de pelo corto': { muzzle: 'short', bodyW: 1.08, color: PALETTE.cream },
  'American Shorthair': { bodyW: 1.05, pattern: 'tabby', color: PALETTE.silver, color2: PALETTE.dark },
  'American Curl': { ears: 'curled', color: PALETTE.sand, color2: PALETTE.brown },
  'Balinés': { fur: 'long', pattern: 'pointed', color: PALETTE.cream, color2: PALETTE.chocolate, eye: PALETTE.sky },
  'Sagrado de Birmania': { fur: 'long', pattern: 'pointed', color: PALETTE.cream, color2: PALETTE.slate },
  'Ceilán': { pattern: 'tricolor', color: PALETTE.cream, color2: PALETTE.orange },
  'Chartreux': { color: PALETTE.gray, color2: PALETTE.silver, bodyW: 1.1, eye: PALETTE.amber },
  'Habana Brown': { color: PALETTE.chocolate, color2: PALETTE.brown },
  'Bobtail Japonés': { tail: 'pom', color: PALETTE.white, color2: PALETTE.orange },
  'LaPerm': { fur: 'curly', color: PALETTE.sand },
  'Nebelung': { fur: 'long', color: PALETTE.gray, color2: PALETTE.silver, eye: PALETTE.green },
  'Selkirk Rex': { fur: 'curly', bodyW: 1.1, color: PALETTE.cream, color2: PALETTE.brown },
  'Siberiano': { fur: 'long', size: 1.18, tail: 'bushy', color: PALETTE.sand, color2: PALETTE.dark, pattern: 'tabby' },
  'Snowshoe': { pattern: 'pointed', color: PALETTE.cream, color2: PALETTE.slate, eye: PALETTE.sky },
  'Somalí': { fur: 'long', pattern: 'tabby', color: PALETTE.orange, color2: PALETTE.brown, tail: 'bushy' },
  'Tonkinés': { pattern: 'pointed', color: PALETTE.sand, color2: PALETTE.chocolate },
  'Turco Van': { color: PALETTE.white, color2: PALETTE.orange, pattern: 'bicolor', fur: 'long' },
  'Burmés': { pattern: 'pointed', color: PALETTE.sable, color2: PALETTE.chocolate, eye: PALETTE.amber },
  'Ojos Azules': { color: PALETTE.white, eye: PALETTE.sky },
  'Peterbald': { fur: 'hairless', ears: 'large', color: PALETTE.slate, wrinkles: true },
  'Munchkin': { legLen: 0.13, bodyLen: 1.05 },
  'Khao Manee': { color: PALETTE.white, eye: PALETTE.sky },
  'Donskoy': { fur: 'hairless', ears: 'large', color: PALETTE.pink, wrinkles: true },
  'Lykoi': { fur: 'wiry', color: PALETTE.gray, color2: PALETTE.dark },
  'Cymric': { fur: 'long', tail: 'none', bodyW: 1.05 },
  'Singapura': { size: 0.68, color: PALETTE.sand, color2: PALETTE.brown, pattern: 'tabby' },
  'Australian Mist': { pattern: 'spots', color: PALETTE.sand, color2: PALETTE.brown },
  'York Chocolate': { fur: 'long', color: PALETTE.chocolate, color2: PALETTE.brown },
  'Ukrainian Levkoy': { fur: 'hairless', ears: 'folded', color: PALETTE.pink, wrinkles: true },
  'Serengeti': { size: 1.12, ears: 'large', pattern: 'spots', color: PALETTE.orange, color2: PALETTE.dark },
  'Savannah': { size: 1.22, ears: 'large', legLen: 0.27, pattern: 'spots', color: PALETTE.sand, color2: PALETTE.dark },
  'Chausie': { size: 1.15, legLen: 0.26, pattern: 'tabby', color: PALETTE.brown, color2: PALETTE.dark },
  'Ocicat': { pattern: 'spots', color: PALETTE.sand, color2: PALETTE.brown },
  'Egyptian Mau': { pattern: 'spots', color: PALETTE.silver, color2: PALETTE.dark, bodyW: 0.82 },
  'Korat': { color: PALETTE.gray, color2: PALETTE.silver, eye: PALETTE.green },
  'Sokoke': { pattern: 'tabby', color: PALETTE.brown, color2: PALETTE.dark },
  'Aegeo': { pattern: 'bicolor', color: PALETTE.white, color2: PALETTE.orange },
  'British Longhair': { fur: 'long', bodyW: 1.1, color: PALETTE.blue, color2: PALETTE.silver },
  'Highland Fold': { fur: 'long', ears: 'folded', bodyW: 1.05 },
  'German Rex': { fur: 'curly', color: PALETTE.cream },
  'Bambino': { fur: 'hairless', legLen: 0.13, color: PALETTE.pink, wrinkles: true },
  'Toyger': { pattern: 'tabby', color: PALETTE.orange, color2: PALETTE.dark },
  'Skookum': { fur: 'curly', legLen: 0.13, color: PALETTE.sand },
  'American Wirehair': { fur: 'wiry', color: PALETTE.cream, color2: PALETTE.brown },
  'Ragamuffin': { fur: 'long', size: 1.2, tail: 'bushy', color: PALETTE.cream, color2: PALETTE.brown },
  'Manx Longhair': { fur: 'long', tail: 'none', bodyW: 1.05 },

  'Águila Real': { color: PALETTE.brown, color2: PALETTE.golden, bird: { crest: 'none', beak: '#c9a227' } },
  'Águila Calva': { color: PALETTE.brown, color2: PALETTE.white, bird: { whiteHead: true, tailWhite: true, beak: '#e0b23c', wingspan: 1.25 } },
  'Águila Imperial Ibérica': { color: PALETTE.dark, color2: PALETTE.cream, bird: { beak: '#b08a3c' } },
  'Águila Harpía': { color: PALETTE.slate, color2: PALETTE.white, bird: { crest: 'double', beak: '#3a3a3a', wingspan: 1.1 } },
  'Águila Marcial': { color: PALETTE.dark, color2: PALETTE.brown, bird: { crest: 'long', beak: '#d9a73c', wingspan: 1.2 } },
  'Águila Coronada': { color: PALETTE.brown, color2: PALETTE.dark, bird: { crest: 'fan', beak: '#c9a227' } },
  'Águila de Steller': { color: PALETTE.black, color2: PALETTE.white, bird: { tailWhite: true, beak: '#e0b23c', wingspan: 1.3 } },
  'Águila Filipina': { color: PALETTE.brown, color2: PALETTE.cream, bird: { crest: 'shaggy', beak: '#9aa0ad' } },
  'Águila Pescadora': { color: PALETTE.brown, color2: PALETTE.white, bird: { whiteHead: true, beak: '#2a2a2a' } },
  'Águila Culebrera': { color: PALETTE.gray, color2: PALETTE.cream, bird: { eye: PALETTE.amber, beak: '#c9a227' } },
  'Águila Perdicera': { color: PALETTE.brown, color2: PALETTE.cream, bird: { beak: '#9aa0ad' } },
  'Águila de Cola Blanca': { color: PALETTE.brown, color2: PALETTE.white, bird: { tailWhite: true, wingspan: 1.2 } }
};

function applyKeywords(traits, breed) {
  const t = String(breed || '').toLowerCase();
  const has = (...words) => words.some((w) => t.includes(w));
  if (traits.species === 'Perro') {
    if (has('chihuahua', 'yorkshire', 'pomerania', 'maltés', 'maltes', 'shih tzu', 'pinscher', 'jack russell')) traits.size = 0.62;
    if (has('gran danés', 'gran danes', 'san bernardo', 'mastín', 'mastin', 'bernés', 'bernes')) { traits.size = 1.5; traits.legLen = 0.46; }
    if (has('galgo italiano')) traits.size = 0.7;
    if (has('dachshund', 'salchicha')) { traits.legLen = 0.16; traits.bodyLen = 1.2; }
    if (has('basset')) { traits.legLen = 0.2; traits.ears = 'long'; }
    if (has('bulldog', 'pug', 'carlino', 'bóxer', 'boxer', 'shih tzu', 'chow', 'mastín', 'mastin')) traits.muzzle = 'short';
    if (has('galgo', 'sabueso', 'dachshund', 'weimaraner', 'vizsla')) traits.muzzle = 'long';
    if (has('orejas de murciélago', 'murcielago')) traits.ears = 'large';
    if (has('orejas largas', 'cocker', 'basset')) traits.ears = 'long';
    if (has('pelo largo', 'sedoso', 'melena')) traits.fur = 'long';
    if (has('rizado', 'caniche', 'poodle', 'bichón', 'bichon')) traits.fur = 'curly';
    if (has('hirsuto', 'schnauzer')) traits.fur = 'wiry';
    if (has('negro')) traits.color = PALETTE.black;
    if (has('blanco')) traits.color = PALETTE.white;
    if (has('dorado', 'golden')) traits.color = PALETTE.golden;
    if (has('plateado')) traits.color = PALETTE.silver;
    if (has('gris', 'azul')) traits.color = PALETTE.gray;
    if (has('marrón', 'marron', 'chocolate')) traits.color = PALETTE.chocolate;
    if (has('rojo')) traits.color = PALETTE.red;
    if (has('tricolor')) { traits.pattern = 'tricolor'; traits.color = PALETTE.black; traits.color2 = PALETTE.tan; }
    if (has('manchas', 'dálmata', 'dalmata')) { traits.pattern = 'spots'; traits.color = PALETTE.white; traits.color2 = PALETTE.black; }
    if (has('atigrado', 'brindle')) { traits.pattern = 'brindle'; traits.color = PALETTE.brown; traits.color2 = PALETTE.dark; }
  } else if (traits.species === 'Gato') {
    if (has('sphynx', 'peterbald', 'donskoy', 'levkoy', 'bambino')) traits.fur = 'hairless';
    else if (has('rex', 'laperm', 'skookum')) traits.fur = 'curly';
    else if (has('wirehair')) traits.fur = 'wiry';
    else if (has('persa', 'maine coon', 'ragdoll', 'birmano', 'angora', 'noruega', 'balinés', 'balines', 'nebelung', 'siberiano', 'somalí', 'somali', 'ragamuffin', 'cymric', 'longhair', 'york chocolate')) traits.fur = 'long';
    if (has('fold')) traits.ears = 'folded';
    if (has('curl')) traits.ears = 'curled';
    if (has('sphynx', 'devon rex', 'cornish rex', 'oriental', 'serengeti', 'savannah')) traits.ears = 'large';
    if (has('manx', 'cymric')) traits.tail = 'none';
    if (has('bobtail')) traits.tail = 'pom';
    if (has('munchkin', 'bambino', 'skookum')) traits.legLen = 0.16;
    if (has('maine coon', 'ragamuffin', 'siberiano', 'noruega')) traits.size = 1.22;
    if (has('singapura')) traits.size = 0.68;
    if (has('persa', 'exótico', 'exotico', 'británico', 'britanico')) traits.muzzle = 'short';
    if (has('siamés', 'siames', 'oriental', 'balinés', 'balines', 'tonkinés', 'tonkines')) traits.pattern = 'pointed';
    if (has('snowshoe', 'birmano', 'sagrado')) traits.pattern = 'pointed';
    if (has('bengalí', 'bengali', 'savannah', 'serengeti', 'ocicat', 'mau', 'toyger', 'chausie')) { traits.pattern = 'spots'; }
    if (has('atigrado', 'sokoke', 'abisinio', 'australian mist')) traits.pattern = 'tabby';
    if (has('negro', 'bombay')) traits.color = PALETTE.black;
    if (has('azul ruso', 'korat', 'chartreux', 'gris', 'nebelung')) traits.color = PALETTE.gray;
    if (has('habana', 'chocolate', 'york')) traits.color = PALETTE.chocolate;
    if (has('khao manee', 'blanco')) traits.color = PALETTE.white;
    if (has('tricolor', 'calicó', 'calico', 'ceilán', 'ceilan')) { traits.pattern = 'tricolor'; traits.color = PALETTE.white; traits.color2 = PALETTE.orange; }
    if (has('ojos azules')) traits.eye = PALETTE.sky;
  }
}

function deriveTraits(species, breed) {
  const traits = baseTraits(species);
  applyKeywords(traits, breed);
  const over = BREED_OVERRIDES[breed];
  if (over) {
    const bird = over.bird;
    const rest = Object.assign({}, over);
    delete rest.bird;
    Object.assign(traits, rest);
    if (bird) traits.bird = Object.assign({}, traits.bird, bird);
  }
  return traits;
}

function buildCatalog() {
  const out = [];
  for (const group of SPECIES) {
    for (const [breed, fact] of group.list) {
      out.push({
        breed,
        fact,
        species: group.species,
        body: group.body,
        traits: deriveTraits(group.species, breed)
      });
    }
  }
  return out;
}

export const PET_CATALOG = buildCatalog();
export const PET_TOTALS = { Perro: DOGS.length, Gato: CATS.length, Ave: BIRDS.length, total: PET_CATALOG.length };

function hashString(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function makePetModel(def) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.85, metalness: 0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.9 });
  const isBird = def.body === 'bird';

  if (isBird) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 9), bodyMat);
    body.scale.set(1.1, 0.9, 1.3);
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 9), bodyMat);
    head.position.set(0, 0.16, -0.3);
    group.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0xffc24a, roughness: 0.6 }));
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.14, -0.5);
    group.add(beak);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.5), bodyMat);
      wing.position.set(side * 0.34, 0.04, 0.02);
      wing.rotation.z = side * 0.18;
      group.add(wing);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.4), bodyMat);
    tail.position.set(0, 0.02, 0.44);
    group.add(tail);
  } else {
    const bodyGeo = THREE.CapsuleGeometry
      ? new THREE.CapsuleGeometry(0.22, 0.36, 4, 8)
      : new THREE.CylinderGeometry(0.22, 0.22, 0.5, 8);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.42;
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 9), bodyMat);
    head.position.set(0, 0.55, -0.34);
    group.add(head);
    const isCat = def.species === 'Gato';
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, isCat ? 0.16 : 0.1, 5), bodyMat);
      ear.position.set(side * 0.11, 0.72, -0.34);
      group.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), darkMat);
      eye.position.set(side * 0.08, 0.57, -0.5);
      group.add(eye);
    }
    for (const lx of [-0.13, 0.13]) {
      for (const lz of [-0.2, 0.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), bodyMat);
        leg.position.set(lx, 0.17, lz);
        group.add(leg);
      }
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, isCat ? 0.5 : 0.3, 6), bodyMat);
    tail.position.set(0, 0.5, 0.38);
    tail.rotation.x = isCat ? 0.9 : 0.5;
    group.add(tail);
  }

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.78, 24),
    new THREE.MeshBasicMaterial({ color: 0x2fffa8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.02;
  aura.userData.petAura = true;
  group.add(aura);

  group.traverse((child) => {
    if (child.isMesh) { child.castShadow = false; child.receiveShadow = false; }
  });
  return group;
}

function petMaterial(color, opts = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.82, metalness: 0 }, opts));
}

function petMesh(parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function buildQuadBody(root, t, breed) {
  const isCat = t.species === 'Gato';
  const fur = t.fur || 'short';
  const hairless = fur === 'hairless';
  const baseColor = hairless ? (isCat ? '#c6a29b' : '#c1a58d') : (t.color || PALETTE.tan);
  const bodyMat = petMaterial(baseColor);
  const patchMat = petMaterial(t.color2 || PALETTE.brown);
  const darkMat = petMaterial('#1d1f24', { roughness: 0.6 });
  const eyeMat = petMaterial(t.eye || PALETTE.amber, { roughness: 0.3, emissive: t.eye || PALETTE.amber, emissiveIntensity: 0.35 });
  const rnd = (i) => hashString(breed + '|pet|' + i);

  const legLen = Math.max(0.12, t.legLen || (isCat ? 0.27 : 0.34));
  const bodyW = t.bodyW || 1;
  const bodyLen = t.bodyLen || 1;
  const r = 0.2 * bodyW;
  const len = 0.36 * bodyLen;
  const bodyY = legLen + r * 0.8;

  const bodyGeo = THREE.CapsuleGeometry
    ? new THREE.CapsuleGeometry(r, len, 4, 10)
    : new THREE.CylinderGeometry(r, r, len + r * 2, 10);
  petMesh(root, bodyGeo, bodyMat, 0, bodyY, 0, 0, 0, Math.PI / 2);

  const headR = 0.2 * (t.headSize || 1);
  const headZ = -(len / 2 + headR * 0.55);
  const headY = bodyY + r * 0.55 + headR * 0.3;
  petMesh(root, new THREE.SphereGeometry(headR, 12, 10), bodyMat, 0, headY, headZ);

  const mLen = t.muzzle === 'short' ? 0.07 : t.muzzle === 'long' ? 0.2 : 0.13;
  const muzzleMat = (t.pattern === 'mask' || t.pattern === 'pointed') ? patchMat : bodyMat;
  petMesh(root, new THREE.BoxGeometry(headR, headR * 0.68, mLen), muzzleMat, 0, headY - headR * 0.28, headZ - headR * 0.78 - mLen / 2);
  petMesh(root, new THREE.SphereGeometry(headR * 0.16, 6, 5), darkMat, 0, headY - headR * 0.26, headZ - headR * 0.78 - mLen);

  const eyeX = headR * 0.4;
  const eyeY = headY + headR * 0.12;
  const eyeZ = headZ - headR * 0.8;
  for (const side of [-1, 1]) {
    petMesh(root, new THREE.SphereGeometry(headR * 0.17, 8, 6), eyeMat, side * eyeX, eyeY, eyeZ);
    petMesh(root, new THREE.SphereGeometry(headR * 0.075, 6, 5), darkMat, side * eyeX, eyeY, eyeZ - headR * 0.08);
  }

  const earY = headY + headR * 0.72;
  const earX = headR * 0.62;
  const earMat = t.pattern === 'pointed' ? patchMat : bodyMat;
  if (t.ears === 'floppy' || t.ears === 'long') {
    const h = t.ears === 'long' ? 0.3 : 0.2;
    for (const side of [-1, 1]) {
      petMesh(root, new THREE.BoxGeometry(headR * 0.55, h, headR * 0.16), earMat, side * earX, earY - h * 0.45, headZ + 0.02, 0.15, 0, side * 0.35);
    }
  } else if (t.ears === 'large') {
    for (const side of [-1, 1]) {
      petMesh(root, new THREE.ConeGeometry(headR * 0.5, headR * 1.3, 6), earMat, side * earX * 1.05, earY + headR * 0.35, headZ, 0.1, 0, side * 0.14);
    }
  } else if (t.ears === 'folded') {
    for (const side of [-1, 1]) {
      petMesh(root, new THREE.ConeGeometry(headR * 0.42, headR * 0.62, 6), earMat, side * earX, earY + headR * 0.12, headZ, 0.75, 0, side * 0.2);
    }
  } else if (t.ears === 'curled') {
    for (const side of [-1, 1]) {
      petMesh(root, new THREE.TorusGeometry(headR * 0.3, headR * 0.09, 6, 10, Math.PI * 1.2), earMat, side * earX, earY + headR * 0.18, headZ, 0.2, side * 1.2, side * 0.7);
    }
  } else if (t.ears === 'tufted') {
    const h = headR * 1.0;
    for (const side of [-1, 1]) {
      petMesh(root, new THREE.ConeGeometry(headR * 0.34, h, 6), earMat, side * earX, earY + h * 0.45, headZ, 0.06, 0, side * 0.12);
      petMesh(root, new THREE.ConeGeometry(headR * 0.1, h * 0.35, 5), patchMat, side * earX, earY + h * 0.95, headZ, 0.06, 0, side * 0.12);
    }
  } else if (t.ears !== 'none') {
    const h = isCat ? headR * 0.85 : headR * 0.5;
    for (const side of [-1, 1]) {
      petMesh(root, new THREE.ConeGeometry(headR * 0.36, h, 6), earMat, side * earX, earY + h * 0.45, headZ, 0.06, 0, side * 0.12);
    }
  }

  const tailZ = len / 2 + 0.02;
  const tailY = bodyY + r * 0.2;
  const tailAngle = isCat ? 1.5 : 1.45;
  if (t.tail === 'pom') {
    petMesh(root, new THREE.SphereGeometry(0.12, 8, 7), patchMat, 0, tailY + 0.08, tailZ + 0.06);
  } else if (t.tail === 'curled') {
    petMesh(root, new THREE.TorusGeometry(0.13, 0.035, 6, 12, Math.PI * 1.5), bodyMat, 0, tailY + 0.2, tailZ, 0.15, 0, 0);
  } else if (t.tail === 'short') {
    petMesh(root, new THREE.CylinderGeometry(0.03, 0.05, 0.16, 6), bodyMat, 0, tailY + 0.06, tailZ + 0.05, 0.6, 0, 0);
  } else if (t.tail !== 'none') {
    const tl = t.tail === 'bushy' ? (isCat ? 0.5 : 0.36) : (isCat ? 0.5 : 0.34);
    const thick = t.tail === 'bushy' ? 0.06 : 0.04;
    petMesh(root, new THREE.CylinderGeometry(0.025, thick, tl, 6), bodyMat, 0, tailY + tl * 0.32, tailZ + tl * 0.14, tailAngle, 0, 0);
    if (t.pattern === 'pointed') {
      const tipY = tailY + Math.cos(tailAngle) * tl * 0.5;
      const tipZ = tailZ + Math.sin(tailAngle) * tl * 0.5;
      petMesh(root, new THREE.SphereGeometry(thick * 1.1, 6, 5), patchMat, 0, tipY, tipZ);
    }
  }

  const legW = 0.09 * bodyW;
  const legGeo = new THREE.BoxGeometry(legW, legLen, legW);
  const pawMat = t.pattern === 'pointed' ? patchMat : bodyMat;
  for (const lx of [-0.13 * bodyW, 0.13 * bodyW]) {
    for (const lz of [-0.18 * bodyLen, 0.18 * bodyLen]) {
      petMesh(root, legGeo, bodyMat, lx, legLen / 2, lz);
      petMesh(root, new THREE.SphereGeometry(legW * 0.72, 6, 5), pawMat, lx, 0.035, lz - 0.015, 0, 0, 0, 1, 0.6, 1.2);
    }
  }

  if (t.pattern === 'spots' || t.pattern === 'rosettes') {
    const count = t.pattern === 'rosettes' ? 6 : 8;
    for (let i = 0; i < count; i++) {
      const a = rnd(i) * Math.PI * 2;
      const x = Math.cos(a) * r * 0.8;
      const y = bodyY + (rnd(i + 20) - 0.5) * r * 1.4;
      const z = (rnd(i + 40) - 0.5) * len * 0.9;
      const rad = 0.03 + rnd(i + 60) * 0.025;
      petMesh(root, new THREE.SphereGeometry(rad, 6, 5), patchMat, x, y, z);
      if (t.pattern === 'rosettes') petMesh(root, new THREE.SphereGeometry(rad * 0.55, 5, 4), bodyMat, x, y, z + 0.006);
    }
  } else if (t.pattern === 'tabby') {
    for (let i = 0; i < 4; i++) {
      petMesh(root, new THREE.BoxGeometry(r * 2.05, 0.016, 0.045), patchMat, 0, bodyY + (i - 1.5) * r * 0.28, -len / 2 + (i + 0.5) * len / 4);
    }
    petMesh(root, new THREE.BoxGeometry(headR * 0.9, 0.014, 0.03), patchMat, 0, headY + headR * 0.55, headZ);
  } else if (t.pattern === 'brindle') {
    for (let i = 0; i < 5; i++) {
      petMesh(root, new THREE.BoxGeometry(r * 2.0, 0.014, 0.03), patchMat, 0, bodyY + (i - 2) * r * 0.3, -len / 2 + i * len / 5, 0.5, 0, 0.2);
    }
  } else if (t.pattern === 'bicolor' || t.pattern === 'tricolor' || t.pattern === 'tuxedo') {
    petMesh(root, new THREE.SphereGeometry(r * 0.65, 8, 7), patchMat, 0, bodyY - r * 0.25, -len * 0.45, 0, 0, 0, 1, 0.9, 0.6);
    if (t.pattern === 'tricolor') {
      for (let i = 0; i < 3; i++) {
        petMesh(root, new THREE.SphereGeometry(0.06, 6, 5), darkMat, (rnd(i + 5) - 0.5) * r * 1.4, bodyY + r * 0.5, (rnd(i + 7) - 0.5) * len * 0.8);
      }
    }
    if (t.pattern === 'tuxedo') {
      petMesh(root, new THREE.SphereGeometry(headR * 0.45, 7, 6), patchMat, 0, headY - headR * 0.15, headZ - headR * 0.6, 0, 0, 0, 0.8, 1.1, 0.4);
    }
  } else if (t.pattern === 'mask') {
    petMesh(root, new THREE.SphereGeometry(headR * 0.62, 8, 7), patchMat, 0, headY - headR * 0.18, headZ - headR * 0.55, 0, 0, 0, 1.2, 0.8, 0.5);
    petMesh(root, new THREE.SphereGeometry(r * 0.9, 8, 6), patchMat, 0, bodyY + r * 0.5, len * 0.1, 0, 0, 0, 0.9, 0.5, 1.0);
  } else if (t.pattern === 'pointed') {
    petMesh(root, new THREE.SphereGeometry(headR * 0.55, 8, 7), patchMat, 0, headY - headR * 0.18, headZ - headR * 0.6, 0, 0, 0, 1.05, 0.75, 0.5);
  }

  if (fur === 'long') {
    petMesh(root, new THREE.ConeGeometry(r * 1.35, r * 0.85, 10, 1, true), bodyMat, 0, bodyY + r * 0.55, 0, Math.PI, 0, 0);
    petMesh(root, new THREE.ConeGeometry(r * 0.8, r * 0.6, 8, 1, true), bodyMat, 0, bodyY - r * 0.2, -len * 0.35, Math.PI, 0, 0);
    petMesh(root, new THREE.ConeGeometry(0.07, 0.2, 6), bodyMat, 0, tailY + 0.12, tailZ + 0.08, 0.7, 0, 0);
  } else if (fur === 'curly') {
    for (let i = 0; i < 10; i++) {
      petMesh(root, new THREE.SphereGeometry(0.045, 6, 5), bodyMat, (rnd(i + 80) - 0.5) * r * 1.8, bodyY + (rnd(i + 90) - 0.5) * r * 1.6, (rnd(i + 100) - 0.5) * len);
    }
  } else if (fur === 'wiry') {
    for (let i = 0; i < 8; i++) {
      petMesh(root, new THREE.BoxGeometry(0.012, 0.1, 0.012), bodyMat, (rnd(i + 80) - 0.5) * r * 1.8, bodyY + r * 0.4, (rnd(i + 90) - 0.5) * len, (rnd(i + 95) - 0.5) * 0.7, 0, (rnd(i + 98) - 0.5) * 0.7);
    }
  }
  if (hairless || t.wrinkles) {
    for (let i = 0; i < 3; i++) {
      petMesh(root, new THREE.TorusGeometry(r * (0.85 + 0.06 * i), 0.012, 5, 14), darkMat, 0, bodyY + (i - 1) * r * 0.35, 0, 0, Math.PI / 2, 0);
    }
  }
  if (t.beard) {
    petMesh(root, new THREE.ConeGeometry(0.06, 0.14, 6), patchMat, 0, headY - headR * 0.75, headZ - headR * 0.95, 0.3, 0, 0);
  }
}

function buildBirdBody(root, t, breed) {
  const bird = t.bird || {};
  const bodyMat = petMaterial(t.color || PALETTE.brown, { roughness: 0.7 });
  const headMat = bird.whiteHead ? petMaterial(PALETTE.white, { roughness: 0.65 }) : bodyMat;
  const accentMat = petMaterial(t.color2 || PALETTE.white, { roughness: 0.7 });
  const beakMat = petMaterial(bird.beak || PALETTE.amber, { roughness: 0.45 });
  const darkMat = petMaterial('#17181c', { roughness: 0.6 });
  const eyeMat = petMaterial(t.eye || PALETTE.amber, { roughness: 0.3, emissive: t.eye || PALETTE.amber, emissiveIntensity: 0.35 });

  petMesh(root, new THREE.SphereGeometry(0.3, 12, 10), bodyMat, 0, 0, 0, 0, 0, 0, 1.05, 0.9, 1.3);
  petMesh(root, new THREE.SphereGeometry(0.17, 12, 10), headMat, 0, 0.18, -0.3);
  if (bird.whiteHead) {
    petMesh(root, new THREE.CylinderGeometry(0.15, 0.19, 0.09, 10), accentMat, 0, 0.07, -0.24, 0.6, 0, 0);
  }
  petMesh(root, new THREE.ConeGeometry(0.055, 0.2, 6), beakMat, 0, 0.16, -0.5, -Math.PI / 2, 0, 0);
  for (const side of [-1, 1]) {
    petMesh(root, new THREE.SphereGeometry(0.03, 7, 6), eyeMat, side * 0.075, 0.21, -0.44);
    petMesh(root, new THREE.SphereGeometry(0.012, 5, 4), darkMat, side * 0.075, 0.21, -0.465);
  }

  const crest = bird.crest || 'none';
  if (crest !== 'none') {
    const count = crest === 'fan' ? 5 : crest === 'shaggy' ? 4 : crest === 'long' ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.045;
      const h = crest === 'long' ? 0.22 : crest === 'fan' ? 0.16 : 0.14;
      petMesh(root, new THREE.ConeGeometry(0.035, h, 5), headMat, spread, 0.33 + h * 0.3, -0.3 + (crest === 'shaggy' ? 0.03 : 0), -0.25, 0, spread * 2.2);
    }
  }

  const span = bird.wingspan || 1.05;
  for (const side of [-1, 1]) {
    petMesh(root, new THREE.BoxGeometry(0.62 * span, 0.05, 0.46), bodyMat, side * 0.3 * span, 0.06, 0.02, 0, 0, side * 0.3);
    petMesh(root, new THREE.BoxGeometry(0.22 * span, 0.045, 0.34), bodyMat, side * 0.6 * span, 0.13, 0.04, 0, 0, side * 0.36);
    for (let f = 0; f < 3; f++) {
      petMesh(root, new THREE.BoxGeometry(0.16 * span, 0.03, 0.1), accentMat, side * (0.68 * span + f * 0.03), 0.15 + f * 0.012, -0.12 + f * 0.1, 0, 0, side * (0.38 + f * 0.04));
    }
    petMesh(root, new THREE.CylinderGeometry(0.018, 0.018, 0.24, 5), darkMat, side * 0.08, -0.24, 0.04);
    petMesh(root, new THREE.ConeGeometry(0.03, 0.08, 4), darkMat, side * 0.08, -0.36, 0.0, Math.PI, 0, 0);
  }
  petMesh(root, new THREE.BoxGeometry(0.28, 0.04, 0.42), bird.tailWhite ? accentMat : bodyMat, 0, 0.02, 0.46);
  if (t.pattern === 'bicolor') {
    petMesh(root, new THREE.SphereGeometry(0.2, 8, 7), accentMat, 0, -0.05, -0.18, 0, 0, 0, 0.9, 0.7, 0.6);
  }
}

function buildPetModel(def) {
  const t = def.traits || deriveTraits(def.species, def.breed);
  const group = new THREE.Group();
  const root = new THREE.Group();
  root.rotation.y = Math.PI;
  root.scale.setScalar(t.size || 1);
  group.add(root);

  if (def.body === 'bird') buildBirdBody(root, t, def.breed);
  else buildQuadBody(root, t, def.breed);

  const auraScale = Math.max(0.55, 0.5 + (t.size || 1) * 0.35);
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.78, 24),
    new THREE.MeshBasicMaterial({ color: 0x2fffa8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.02;
  aura.scale.setScalar(auraScale);
  aura.userData.petAura = true;
  group.add(aura);

  group.traverse((child) => {
    if (child.isMesh) { child.castShadow = false; child.receiveShadow = false; }
  });
  return group;
}

export function createPetModel(def) {
  return buildPetModel(def);
}

export class PetSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.world = options.world || null;
    this.terrain = options.terrain || null;
    this.player = options.player || null;
    this.seed = options.seed || 'marcopolo';
    this.isNight = options.isNight || (() => false);
    this.getAim = options.getAim || null;
    this.isFlashlightOn = options.isFlashlightOn || (() => false);
    this.onCapture = options.onCapture || null;
    this.onState = options.onState || null;
    this.onToast = options.onToast || null;
    this.onPhoto = options.onPhoto || null;
    this.getWantedBreed = options.getWantedBreed || null;
    this.hasCatMask = options.hasCatMask || (() => false);
    this.isBreedPhotographed = options.isBreedPhotographed || (() => false);
    this.maxPets = options.maxPets || 5;
    this.pets = [];
    this.spawnCount = 0;
    this.nextSpawnAt = 0;
    this.captureTarget = null;
    this.captureProgress = 0;
    this.lastHudKey = '';
    this.notifiedTonight = false;
  }

  nextDef() {
    return PET_CATALOG[this.spawnCount % PET_CATALOG.length];
  }

  dispose() {
    for (const pet of this.pets) this.scene.remove(pet.group);
    this.pets = [];
    this.captureTarget = null;
    this.captureProgress = 0;
    this.pushState(null);
  }

  update(dt, now, ctx = {}) {
    if (!this.player || !this.world) return;
    if (!this.isNight()) {
      if (this.pets.length) {
        for (const pet of this.pets) this.scene.remove(pet.group);
        this.pets = [];
      }
      this.captureTarget = null;
      this.captureProgress = 0;
      this.notifiedTonight = false;
      this.pushState(null);
      return;
    }
    if (this.pets.length < this.maxPets && now >= this.nextSpawnAt) {
      this.spawnPet(now);
      this.nextSpawnAt = now + 4000;
    }
    const px = this.player.x;
    const pz = this.player.z;
    const photoMode = !!(ctx && ctx.photoMode);
    const camPos = ctx && ctx.cameraPos;
    const targetX = photoMode && camPos ? camPos.x : px;
    const targetZ = photoMode && camPos ? camPos.z : pz;
    const masked = !!(photoMode && this.hasCatMask && this.hasCatMask());
    for (let i = this.pets.length - 1; i >= 0; i--) {
      const pet = this.pets[i];
      const distance = Math.hypot(pet.x - px, pet.z - pz);
      if (distance > 200) {
        this.scene.remove(pet.group);
        this.pets.splice(i, 1);
        continue;
      }
      const isCat = !!(pet.def && pet.def.species === 'Gato');
      let moved = false;
      if (photoMode && isCat) {
        const dx = targetX - pet.x;
        const dz = targetZ - pet.z;
        const dist = Math.hypot(dx, dz) || 1;
        if (masked) {
          if (dist > 3.2) {
            const step = Math.min(3.2, 1.2 + dist * 0.12) * dt;
            pet.x += (dx / dist) * step;
            pet.z += (dz / dist) * step;
            moved = true;
          }
          pet.group.rotation.y = Math.atan2(dx, dz);
        } else {
          const step = Math.min(5.2, 3.6 + dist * 0.06) * dt;
          pet.x -= (dx / dist) * step;
          pet.z -= (dz / dist) * step;
          moved = true;
          pet.group.rotation.y = Math.atan2(-dx, -dz);
        }
      } else {
        pet.group.rotation.y = Math.atan2(targetX - pet.x, targetZ - pet.z);
      }
      if (moved) {
        const ground = this.world.getGround ? this.world.getGround(pet.x, pet.z, pet.group.position.y + 1) : pet.baseY;
        if (Number.isFinite(ground)) pet.baseY = ground;
        pet.group.position.x = pet.x;
        pet.group.position.z = pet.z;
      }
      if (!photoMode) {
        pet.group.position.y = pet.baseY + Math.sin(now * 0.003 + pet.phase) * 0.05;
      } else {
        pet.group.position.y = pet.baseY;
      }
      if (photoMode) pet.group.rotation.x = 0;
    }
    this.updateCapture(dt, now);
  }

  bestAimedPet(maxDistance = 22, minDot = 0.95) {
    if (!this.getAim) return null;
    const aim = this.getAim();
    if (!aim || !aim.origin || !aim.dir) return null;
    const origin = aim.origin;
    const direction = aim.dir.clone().normalize();
    let best = null;
    let bestDot = minDot;
    for (const pet of this.pets) {
      const to = pet.group.position.clone();
      to.y += 0.35;
      to.sub(origin);
      const distance = to.length();
      if (distance < 0.2 || distance > maxDistance) continue;
      const dot = to.normalize().dot(direction);
      if (dot > bestDot) { bestDot = dot; best = pet; }
    }
    return best;
  }

  // Llamado al tomar una foto: identifica la mascota apuntada.
  photograph(photoId) {
    const pet = this.bestAimedPet(28, 0.91);
    if (!pet) return null;
    pet.photographed = true;
    pet.photoId = photoId || pet.photoId || null;
    const def = pet.def;
    if (this.onPhoto) this.onPhoto({ petId: pet.id, breed: def.breed, species: def.species, fact: def.fact, photoId: pet.photoId });
    this.pushState({ visible: true, name: def.breed, progress: 0, message: 'Fotografiada · atrápala con la linterna (L)' });
    return { petId: pet.id, breed: def.breed, species: def.species, fact: def.fact, photoId: pet.photoId };
  }

  updateCapture(dt, now) {
    const best = this.bestAimedPet(22, 0.93);
    if (!best) {
      this.captureTarget = null;
      this.captureProgress = Math.max(0, this.captureProgress - dt * 1.8);
      this.pushState(null);
      return;
    }
    const def = best.def;
    if (best !== this.captureTarget) {
      this.captureTarget = best;
      this.captureProgress = 0;
    }
    const alreadyPhoto = !!(best.photographed || (this.isBreedPhotographed && this.isBreedPhotographed(def.breed)));
    if (alreadyPhoto && !best.photographed) best.photographed = true;
    if (!alreadyPhoto) {
      this.pushState({ visible: true, name: def.breed, progress: 0, message: 'Tómale una foto (P) para identificarla' });
      return;
    }
    if (!this.isFlashlightOn()) {
      this.captureProgress = 0;
      this.pushState({ visible: true, name: def.breed, progress: 0, message: 'Enciende la linterna (L)' });
      return;
    }
    this.captureProgress = Math.min(1, this.captureProgress + dt / 1.45);
    this.pushState({
      visible: true,
      name: def.breed,
      progress: this.captureProgress,
      message: this.captureProgress >= 1 ? 'Rescatada' : 'Mantén la linterna apuntando'
    });
    if (this.captureProgress >= 1) this.capturePet(best);
  }

  pushState(state) {
    if (!this.onState) return;
    const key = state
      ? `${state.visible}|${state.name}|${state.message}|${Math.round((state.progress || 0) * 100)}`
      : 'hidden';
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.onState(state);
  }

  spawnPet(now) {
    const px = this.player.x;
    const pz = this.player.z;
    const yaw = Number.isFinite(this.player.yaw) ? this.player.yaw : 0;
    let spot = null;
    for (let attempt = 0; attempt < 9; attempt++) {
      const spread = 10 + hashString(this.seed + '|petspread|' + this.spawnCount + '|' + attempt) * 16;
      const angle = yaw + (hashString(this.seed + '|petangle|' + this.spawnCount + '|' + attempt) * 2 - 1) * 1.3;
      const x = px + Math.sin(angle) * spread;
      const z = pz + Math.cos(angle) * spread;
      let ground = 0;
      try { ground = this.world.getGround(x, z, this.player.y + 2); }
      catch (e) { ground = this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : this.player.y; }
      if (!Number.isFinite(ground) || Math.abs(ground - this.player.y) > 6) continue;
      let blocked = false;
      const colliders = this.world.getCollidersNear ? this.world.getCollidersNear({ x, z }, 2) : [];
      for (const collider of colliders) {
        if (!collider || !collider.min || !collider.max) continue;
        if (x > collider.min.x - 0.4 && x < collider.max.x + 0.4
          && z > collider.min.z - 0.4 && z < collider.max.z + 0.4
          && collider.max.y > ground + 1.2) { blocked = true; break; }
      }
      if (blocked) continue;
      spot = { x, z, ground };
      break;
    }
    if (!spot) {
      const x = px + Math.sin(yaw) * 10;
      const z = pz + Math.cos(yaw) * 10;
      let ground = this.player.y;
      try { ground = this.world.getGround(x, z, this.player.y + 2); } catch (e) { /* noop */ }
      spot = { x, z, ground: Number.isFinite(ground) ? ground : this.player.y };
    }
    this.spawnAt(spot.x, spot.z, spot.ground);
    if (!this.notifiedTonight) {
      this.notifiedTonight = true;
      if (this.onToast) this.onToast('Mascotas perdidas', 'Alguien perdió a su mascota. Tómale una foto (P) y atrápala con la linterna (L).');
    }
  }

  spawnAt(x, z, ground) {
    let def = this.nextDef();
    if (this.getWantedBreed) {
      const wanted = this.getWantedBreed();
      if (wanted) {
        const match = PET_CATALOG.find((p) => p.breed === wanted);
        if (match) def = match;
      }
    }
    const group = buildPetModel(def);
    const baseY = ground;
    group.position.set(x, baseY, z);
    this.scene.add(group);
    const pet = {
      id: 'pet_' + Date.now().toString(36) + '_' + this.spawnCount + '_' + Math.floor(hashString(def.breed + this.spawnCount + ':' + Math.round(x) + ':' + Math.round(z)) * 1e6).toString(36),
      def,
      x,
      z,
      baseY,
      phase: hashString(this.seed + '|petphase|' + this.spawnCount) * Math.PI * 2,
      photographed: false,
      photoId: null,
      group
    };
    this.spawnCount += 1;
    this.pets.push(pet);
    return pet;
  }

  capturePet(pet) {
    const index = this.pets.indexOf(pet);
    if (index >= 0) this.pets.splice(index, 1);
    this.scene.remove(pet.group);
    const record = {
      id: pet.id,
      breed: pet.def.breed,
      species: pet.def.species,
      fact: pet.def.fact,
      photoId: pet.photoId || null,
      capturedAt: Date.now()
    };
    if (this.onCapture) this.onCapture(record);
    this.captureTarget = null;
    this.captureProgress = 0;
    this.pushState(null);
  }

  debug() {
    return {
      active: this.pets.length,
      breeds: this.pets.map((pet) => pet.def.breed),
      progress: this.captureProgress,
      target: this.captureTarget ? this.captureTarget.def.breed : null
    };
  }
}
