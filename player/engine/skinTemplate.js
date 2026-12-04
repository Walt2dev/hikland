// skinTemplate.js - Layout clasico 64x64 para skins de avatar y plantilla descargable.

export const SKIN_LAYOUT = {
  head: {
    right: [0, 8, 8, 8],
    left: [16, 8, 8, 8],
    top: [8, 0, 8, 8],
    bottom: [16, 0, 8, 8],
    front: [8, 8, 8, 8],
    back: [24, 8, 8, 8]
  },
  body: {
    right: [16, 20, 4, 12],
    left: [28, 20, 4, 12],
    top: [20, 16, 8, 4],
    bottom: [28, 16, 8, 4],
    front: [20, 20, 8, 12],
    back: [32, 20, 8, 12]
  },
  armR: {
    right: [40, 20, 4, 12],
    left: [48, 20, 4, 12],
    top: [44, 16, 4, 4],
    bottom: [48, 16, 4, 4],
    front: [44, 20, 4, 12],
    back: [52, 20, 4, 12]
  },
  armL: {
    right: [32, 52, 4, 12],
    left: [40, 52, 4, 12],
    top: [36, 48, 4, 4],
    bottom: [40, 48, 4, 4],
    front: [36, 52, 4, 12],
    back: [44, 52, 4, 12]
  },
  legR: {
    right: [0, 20, 4, 12],
    left: [8, 20, 4, 12],
    top: [4, 16, 4, 4],
    bottom: [8, 16, 4, 4],
    front: [4, 20, 4, 12],
    back: [12, 20, 4, 12]
  },
  legL: {
    right: [0, 52, 4, 12],
    left: [8, 52, 4, 12],
    top: [4, 48, 4, 4],
    bottom: [8, 48, 4, 4],
    front: [4, 52, 4, 12],
    back: [12, 52, 4, 12]
  }
};

const PART_INFO = [
  { key: 'head', label: 'CABEZA', color: '#3d6fa8' },
  { key: 'body', label: 'TORSO', color: '#3d8a5c' },
  { key: 'armR', label: 'BRAZO R', color: '#a86a3d' },
  { key: 'armL', label: 'BRAZO L', color: '#a86a3d' },
  { key: 'legR', label: 'PIERNA R', color: '#6a4fa8' },
  { key: 'legL', label: 'PIERNA L', color: '#6a4fa8' }
];

export function downloadSkinTemplate() {
  const scale = 8;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size * scale;
  canvas.height = size * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const part of PART_INFO) {
    const layout = SKIN_LAYOUT[part.key];
    for (const [face, rect] of Object.entries(layout)) {
      const x = rect[0] * scale;
      const y = rect[1] * scale;
      const w = rect[2] * scale;
      const h = rect[3] * scale;
      ctx.fillStyle = part.color;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (face === 'front' && w >= 48 && h >= 40) {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(part.label, x + w / 2, y + 12);
      }
    }
  }

  ctx.fillStyle = '#ffd966';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HIKLAND SKIN 64x64', canvas.width / 2, canvas.height - 10);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'hikland_skin_template.png';
  a.click();
}
