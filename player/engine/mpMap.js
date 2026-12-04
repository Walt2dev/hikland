const ZONE_COLORS = {
  city: '#707b65',
  village: '#628e50',
  mountain: '#81786a',
  coast: '#d7c79b',
  sea: '#234b65',
  rural: '#5a794d'
};

function zoneColor(zone) {
  return ZONE_COLORS[zone] || ZONE_COLORS.rural;
}

export class MultiplayerMap {
  constructor(canvas, terrain) {
    this.canvas = canvas;
    this.terrain = terrain;
    this.ctx = canvas ? canvas.getContext('2d') : null;
  }

  draw(players = [], options = {}) {
    if (!this.ctx || !this.canvas || !this.terrain) return;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const bounds = this.terrain.mapBounds || { minX: -760, maxX: 760, minZ: -760, maxZ: 760 };
    const spanX = bounds.maxX - bounds.minX;
    const spanZ = bounds.maxZ - bounds.minZ;
    const pad = 4;
    const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
    const ox = (W - spanX * scale) / 2;
    const oy = (H - spanZ * scale) / 2;
    this.view = { bounds, scale, ox, oy };
    const toCanvas = (x, z) => [ox + (x - bounds.minX) * scale, oy + (z - bounds.minZ) * scale];
    ctx.fillStyle = '#071421';
    ctx.fillRect(0, 0, W, H);
    const cells = 190;
    const cellX = spanX / cells;
    const cellZ = spanZ / cells;
    for (let iz = 0; iz < cells; iz++) {
      for (let ix = 0; ix < cells; ix++) {
        const x = bounds.minX + (ix + 0.5) * cellX;
        const z = bounds.minZ + (iz + 0.5) * cellZ;
        let zone = 'rural';
        let road = 0;
        try {
          zone = this.terrain.zoneAt ? this.terrain.zoneAt(x, z) : 'rural';
          road = this.terrain.roadMask ? this.terrain.roadMask(x, z) : 0;
        } catch (error) { /* noop */ }
        ctx.fillStyle = road > 0.12 ? '#3d454c' : zoneColor(zone);
        const [cx, cy] = toCanvas(x, z);
        ctx.fillRect(cx - cellX * scale / 2 - 0.5, cy - cellZ * scale / 2 - 0.5, cellX * scale + 1, cellZ * scale + 1);
      }
    }
    for (const village of this.terrain.villages || []) {
      const [x, y] = toCanvas(village.x, village.z);
      ctx.fillStyle = '#3c9a55';
      ctx.strokeStyle = '#d9ffe2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const cave of this.terrain.caves || []) {
      const [x, y] = toCanvas(cave.x, cave.z);
      ctx.fillStyle = '#8a69c9';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const lm of this.terrain.landmarks || []) {
      const [x, y] = toCanvas(lm.x, lm.z);
      ctx.fillStyle = lm.color || '#c8d8ef';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, lm.main ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (lm.main || lm.wonder) {
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        const label = (lm.wonder ? '★ ' : '') + lm.name;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(2,8,16,.78)';
        ctx.fillRect(x + 9, y - 8, tw + 6, 14);
        ctx.fillStyle = lm.wonder ? '#ffd166' : '#e6f7ff';
        ctx.fillText(label, x + 12, y + 2);
      }
    }
    const marker = (entity, color, label, foot = false) => {
      if (!entity) return;
      const [x, y] = toCanvas(entity.x, entity.z);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (foot) ctx.arc(x, y, 4, 0, Math.PI * 2);
      else {
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x + 5, y + 5);
        ctx.lineTo(x - 5, y + 5);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      if (label) {
        ctx.fillStyle = 'rgba(2,8,16,.82)';
        ctx.fillRect(x + 7, y - 8, 28, 15);
        ctx.fillStyle = color;
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(label, x + 10, y + 3);
      }
    };
    for (const player of players) {
      if (!player) continue;
      const color = player.slot === 0 ? '#5ee7ff' : '#ff9a3c';
      const label = 'P' + (player.slot + 1);
      if (player.mode === 'drive' && player.car) marker(player.car, color, label, false);
      else marker(player.foot, color, label, true);
    }
    for (const player of players) {
      if (!player || !player.waypoint) continue;
      const color = player.slot === 0 ? '#5ee7ff' : '#ff9a3c';
      const [x, y] = toCanvas(player.waypoint.x, player.waypoint.z);
      ctx.strokeStyle = 'rgba(2,8,16,.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 13);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x + 12, y - 9);
      ctx.lineTo(x, y - 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
      const label = 'P' + (player.slot + 1) + ' · ' + (player.waypoint.name || 'Destino');
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(2,8,16,.8)';
      ctx.fillRect(x + 14, y - 20, tw + 8, 14);
      ctx.fillStyle = color;
      ctx.fillText(label, x + 18, y - 10);
    }
    ctx.strokeStyle = 'rgba(102,217,255,.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.fillStyle = '#e6f7ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('N', 14, 24);
    ctx.fillStyle = 'rgba(2,8,16,.72)';
    ctx.fillRect(10, H - 28, 210, 18);
    ctx.fillStyle = '#9fcbe4';
    ctx.font = '10px monospace';
    ctx.fillText((this.terrain.seedText || 'ciudad') + ' · ' + Math.round(spanX) + 'm', 16, H - 15);
    return bounds;
  }

  clientToWorld(clientX, clientY, rect) {
    if (!this.view || !this.canvas) return null;
    const v = this.view;
    const px = ((clientX - rect.left) / Math.max(1, rect.width)) * this.canvas.width;
    const py = ((clientY - rect.top) / Math.max(1, rect.height)) * this.canvas.height;
    return {
      x: v.bounds.minX + (px - v.ox) / v.scale,
      z: v.bounds.minZ + (py - v.oy) / v.scale,
      px, py
    };
  }

  worldToCanvas(x, z) {
    if (!this.view) return null;
    const v = this.view;
    return { x: v.ox + (x - v.bounds.minX) * v.scale, y: v.oy + (z - v.bounds.minZ) * v.scale };
  }
}
