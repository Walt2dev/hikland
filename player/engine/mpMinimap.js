export class MpMinimap {
  constructor(canvas, terrain, opts = {}) {
    this.canvas = canvas;
    this.terrain = terrain;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.range = opts.range || 150;
    this.last = 0;
  }

  project(center, x, z, w, h) {
    return [
      w / 2 + (x - center.x) / this.range * w,
      h / 2 + (z - center.z) / this.range * h
    ];
  }

  draw(player, other, vehicles, now = 0) {
    if (!this.ctx || !this.canvas || !player) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const center = player.mode === 'drive' && player.car ? player.car : player.foot;
    if (!center) return;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#07111d';
    ctx.fillRect(0, 0, w, h);
    const step = 20;
    for (let gx = -this.range; gx <= this.range; gx += step) {
      const [x1] = this.project(center, center.x + gx, center.z, w, h);
      ctx.strokeStyle = 'rgba(102,217,255,.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, h);
      ctx.stroke();
    }
    for (let gz = -this.range; gz <= this.range; gz += step) {
      const [, y1] = this.project(center, center.x, center.z + gz, w, h);
      ctx.beginPath();
      ctx.moveTo(0, y1);
      ctx.lineTo(w, y1);
      ctx.stroke();
    }
    if (this.terrain) {
      const cells = 18;
      const cell = (this.range * 2) / cells;
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          const x = center.x - this.range + (i + 0.5) * cell;
          const z = center.z - this.range + (j + 0.5) * cell;
          let road = 0;
          try { road = this.terrain.roadMask ? this.terrain.roadMask(x, z) : 0; } catch (e) { road = 0; }
          const [px, py] = this.project(center, x, z, w, h);
          const size = w / cells + 1;
          if (road > 0.08) {
            ctx.fillStyle = 'rgba(116,132,148,.42)';
            ctx.fillRect(px - size / 2, py - size / 2, size, size);
          } else if (i % 2 === 0 && j % 2 === 0) {
            ctx.fillStyle = 'rgba(44,74,68,.18)';
            ctx.fillRect(px - size / 2, py - size / 2, size, size);
          }
        }
      }
    }
    const marker = (obj, color, isFoot = false) => {
      if (!obj) return;
      const [mx, my] = this.project(center, obj.x, obj.z, w, h);
      if (mx < -10 || mx > w + 10 || my < -10 || my > h + 10) return;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#06111d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (isFoot) ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
      else {
        ctx.moveTo(mx, my - 6);
        ctx.lineTo(mx + 5, my + 5);
        ctx.lineTo(mx - 5, my + 5);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    };
    const otherCar = other && other.mode === 'drive' ? other.car : null;
    const otherFoot = other && other.mode === 'foot' ? other.foot : null;
    if (otherCar) marker(otherCar, '#ff9a3c');
    if (otherFoot) marker(otherFoot, 'rgba(255,154,60,.6)', true);
    if (player.car && player.mode !== 'drive') marker(player.car, '#5ee7ff');
    if (player.mode === 'drive' && player.car) marker(player.car, '#5ee7ff');
    else marker(player.foot, '#ffffff', true);

    const waypointFlag = (wp, color) => {
      if (!wp) return;
      const [wx, wy] = this.project(center, wp.x, wp.z, w, h);
      if (wx < -4 || wx > w + 4 || wy < -4 || wy > h + 4) return;
      ctx.strokeStyle = 'rgba(6,17,29,.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx, wy - 10);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(wx, wy - 10);
      ctx.lineTo(wx + 9, wy - 7);
      ctx.lineTo(wx, wy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#06111d';
      ctx.lineWidth = 1;
      ctx.stroke();
    };
    waypointFlag(other && other.waypoint, '#ff9a3c');
    waypointFlag(player.waypoint, '#5ee7ff');

    ctx.restore();
    ctx.strokeStyle = 'rgba(102,217,255,.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#cfe8ff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', w / 2, 11);
  }
}
