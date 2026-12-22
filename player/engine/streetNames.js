// streetNames.js - Nomenclatura de calles de Hikland.
// Eje Este–Oeste (Z constante): Premios Nobel y gigantes de la ciencia en orden alfabético
// (incluye Calle Carl Sagan y Calle Michael Faraday).
// Eje Norte–Sur (X constante): Artistas que han dejado huella en la humanidad.

export const NOBEL_STREETS_EW = [
  'Calle Albert Einstein',
  'Calle Alexander Fleming',
  'Calle Barbara McClintock',
  'Calle Carl Sagan',
  'Calle Charles Kao',
  'Calle C. V. Raman',
  'Calle Dorothy Hodgkin',
  'Calle Enrico Fermi',
  'Calle Erwin Schrödinger',
  'Calle Gabriel García Márquez',
  'Calle Harold Urey',
  'Calle Irène Joliot-Curie',
  'Calle Marie Curie',
  'Calle Mario Molina',
  'Calle Michael Faraday',
  'Calle Niels Bohr',
  'Calle Octavio Paz',
  'Calle Paul Dirac',
  'Calle Richard Feynman',
  'Calle Subrahmanyan Chandrasekhar',
  'Calle Werner Heisenberg'
];

export const ARTIST_STREETS_NS = [
  'Av. Frida Kahlo',
  'Av. Diego Rivera',
  'Av. Vincent van Gogh',
  'Av. Leonardo da Vinci',
  'Av. Remedios Varo',
  'Av. Leonora Carrington',
  'Av. Pablo Picasso',
  'Av. Claude Monet',
  'Av. Wolfgang A. Mozart',
  'Av. Ludwig van Beethoven',
  'Av. Frédéric Chopin',
  'Av. Rufino Tamayo',
  'Av. José Clemente Orozco',
  'Av. Salvador Dalí',
  'Av. Miguel Ángel',
  'Av. Francisco de Goya',
  'Av. Johannes Vermeer',
  'Av. Georgia O’Keeffe',
  'Av. Katsushika Hokusai',
  'Av. Nina Simone',
  'Av. Hayao Miyazaki'
];

// Índice entero de calle respecto al origen (e.g. coord / ROAD_SPACING)
export function getStreetName(axis, gridIndex) {
  const list = axis === 'ew' ? NOBEL_STREETS_EW : ARTIST_STREETS_NS;
  const n = list.length;
  // Asegura que Calle Carl Sagan (idx 0) y Av. Frida Kahlo (idx 0) queden visibles en el corazón del mapa.
  if (axis === 'ew' && gridIndex === 0) return 'Calle Carl Sagan';
  if (axis === 'ew' && gridIndex === 1) return 'Calle Michael Faraday';
  const idx = ((Math.round(gridIndex) % n) + n) % n;
  return list[idx];
}
