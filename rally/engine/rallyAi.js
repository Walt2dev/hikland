function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class RallyAiDriver {
  constructor(player, track, opts = {}) {
    this.player = player;
    this.track = track;
    this.skill = opts.skill ?? (0.82 + Math.random() * 0.14);
    this.itemDelay = 1.2 + Math.random() * 2.0;
    this.itemTimer = 1.2 + Math.random() * 2.5;
    this.stuckTime = 0;
  }

  input() {
    const player = this.player;
    const car = player.car;
    const samples = this.track.samples;
    const nearest = this.track.nearest(car.x, car.z);
    const speed = Math.abs(car.speed || 0);
    const lookAhead = Math.max(6, Math.min(26, Math.round(6 + speed * 0.55)));
    const target = samples[(nearest.index + lookAhead) % samples.length];
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const desired = Math.atan2(dx, dz);
    const diff = angleDelta(desired, car.angle);
    const absDiff = Math.abs(diff);
    const steer = clamp(-diff * (1.4 + this.skill * 0.6), -1, 1);
    let throttle = 1;
    let brake = false;
    if (absDiff > 1.05) {
      throttle = 0.18;
      brake = speed > 8;
    } else if (absDiff > 0.55) {
      throttle = 0.48;
    } else if (absDiff > 0.28) {
      throttle = 0.78;
    }
    if (nearest.distance > this.track.width * 0.7 && speed > 12) {
      throttle = Math.min(throttle, 0.55);
    }
    return {
      throttle: clamp(throttle, -1, 1),
      steer,
      brake,
      turbo: player.boostTime > 0 || player.starTime > 0,
      ascend: false,
      descend: false
    };
  }

  update(dt, game) {
    const player = this.player;
    if (!player || player.finished || player.recovery) return;
    if (player.item) {
      this.itemTimer -= dt;
      if (this.itemTimer <= 0) {
        const item = player.item;
        const needsTarget = item === 'ray' || item === 'hook';
        const target = game.findTarget(player);
        if (!needsTarget || target) {
          const used = game.useItem(player);
          if (used) this.itemTimer = this.itemDelay + Math.random() * 2.5;
        } else {
          this.itemTimer = 0.8;
        }
      }
    } else {
      this.itemTimer = Math.min(this.itemTimer, 1.0 + Math.random());
    }
  }
}
