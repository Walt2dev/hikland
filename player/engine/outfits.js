// outfits.js - Outfits rapidos para el avatar principal (skins procedurales 64x64).
import { SKIN_LAYOUT } from './skinTemplate.js';
import { saveLocalAvatar } from './avatars.js';

export const OUTFITS = [
  { id: 'casual', name: 'Casual', skin: '#f2c79a', shirt: '#3f7fd6', pants: '#2a3a52' },
  { id: 'roja', name: 'Chaqueta roja', skin: '#f2c79a', shirt: '#d64545', pants: '#22252b' },
  { id: 'verde', name: 'Overol verde', skin: '#f2c79a', shirt: '#4f8a3a', pants: '#33522a' },
  { id: 'morada', name: 'Morado', skin: '#f2c79a', shirt: '#8a4fc0', pants: '#5a3380' },
  { id: 'espacial', name: 'Espacial', skin: '#f2c79a', shirt: '#ff9a3c', pants: '#d3d7de' },
  { id: 'deportiva', name: 'Deportiva', skin: '#f2c79a', shirt: '#2ec4b6', pants: '#1a2a33' }
];

function fill(ctx, layout, color) {
  ctx.fillStyle = color;
  for (const rect of Object.values(layout)) ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
}

export function makeOutfitTexture(outfit) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  fill(ctx, SKIN_LAYOUT.head, outfit.skin);
  fill(ctx, SKIN_LAYOUT.body, outfit.shirt);
  fill(ctx, SKIN_LAYOUT.armR, outfit.shirt);
  fill(ctx, SKIN_LAYOUT.armL, outfit.shirt);
  fill(ctx, SKIN_LAYOUT.legR, outfit.pants);
  fill(ctx, SKIN_LAYOUT.legL, outfit.pants);
  // Ojos simples en la cara frontal de la cabeza
  const f = SKIN_LAYOUT.head.front;
  ctx.fillStyle = '#1c1c24';
  ctx.fillRect(f[0] + 2, f[1] + 3, 1, 2);
  ctx.fillRect(f[0] + 5, f[1] + 3, 1, 2);
  return canvas.toDataURL('image/png');
}

export function createOutfitAvatar(outfit) {
  const url = makeOutfitTexture(outfit);
  if (!url) return null;
  return saveLocalAvatar({ name: outfit.name, url, id: 'outfit_' + outfit.id });
}
