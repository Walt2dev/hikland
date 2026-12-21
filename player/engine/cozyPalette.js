// cozyPalette.js - Paleta centralizada "Cozy Low-Poly" de Hikland (identidad mexicana sutil).
// Un solo lugar para colores de cielo, niebla, luz, asfalto azul grisáceo, banquetas crema,
// fachadas cálidas, techos azul grisáceo y vegetación verde salvia. Cero luces ni texturas extra.

export const COZY_PALETTE = {
  // Atmósfera e iluminación cálida diurna
  sky: 0x9ec8e8,
  fog: 0xaed0ea,
  hemiSky: 0xcfe4ff,
  hemiGround: 0x6b7054,
  hemiIntensity: 0.72,
  sunColor: 0xfff0c8,
  sunIntensity: 1.02,

  // Vialidades: asfalto gris azulado + banquetas crema
  asphaltFallback: 0x4f5f72,
  asphaltTexHex: '#7d8fa4',
  sidewalkTexHex: '#ede3d2',
  sidewalkFallback: 0xe6dccb,
  sidewalkTint: 0xf6efe2,
  curb: 0xc2b6a4,
  median: 0x7b9176,
  lampPole: 0x414f5e,

  // Arquitectura cálida de maqueta
  cabinWood: 0xa47449,
  roofBlueGray: 0x4e647a,
  cafeWall: 0xb68557,
  cafeRoof: 0xd7ae7a,
  benchWood: 0x9c744c,
  rockWarm: 0x868178,

  // Vegetación verde salvia
  trunk: 0x7a5b3e,
  leafSage: 0x6b9468,
  parkGrass: 0x7ca371,
  parkGrassTint: 0xe6f2dc,
  flowerStem: 0x568052,

  // Variación determinista sutil de casas (adobe, crema, ocre, azul Talavera, salvia)
  houseTints: [
    0xf4e8d4,
    0xe6c7a8,
    0xdcc1a0,
    0xd2dfd5,
    0xcddae6,
    0xead6c2,
    0xe8cfb8,
    0xdce2d0
  ],
  roofTints: [
    0x4e647a,
    0x5b7085,
    0x43576b,
    0x617386,
    0x52697d
  ],
  // Variación determinista de árboles verde salvia
  treeTints: [
    0x6b9468,
    0x78a173,
    0x5d855c,
    0x83a67b,
    0x648a6a
  ],

  // Ventanas cálidas emisivas (sin luces dinámicas por ventana)
  windowWarm: [0xffe09c, 0xffcc7a, 0xfff0c4],
  // Sombra de contacto económica
  contactShadow: 0x22303c
};

export function pickCozyColor(seed, palette) {
  if (!palette || !palette.length) return 0xffffff;
  const idx = Math.abs(Math.imul(seed | 0, 2654435761)) % palette.length;
  return palette[idx];
}
