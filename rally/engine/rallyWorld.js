const SURFACES = {
  asphalt: { grip: 1.0, drag: 0.0 },
  lavaRock: { grip: 0.92, drag: 0.04 },
  snow: { grip: 0.66, drag: 0.08 },
  sand: { grip: 0.78, drag: 0.18 },
  glass: { grip: 0.98, drag: 0.0 },
  offroad: { grip: 0.72, drag: 0.35 }
};

export class RallyWorld {
  constructor(track) {
    this.track = track;
    this.bounds = null;
    this.staticColliders = [];
    this.terrain = {
      heightAt: (x, z) => this.track.heightAt(x, z)
    };
  }

  getGround(x, z) {
    return this.track.heightAt(x, z);
  }

  getSurfaceInfo(x, z) {
    const nearest = this.track.nearest(x, z);
    const surface = nearest.onTrack ? (this.track.config.surface || 'asphalt') : 'offroad';
    const def = SURFACES[surface] || SURFACES.asphalt;
    return {
      height: this.track.heightAt(x, z),
      surface,
      grip: nearest.onTrack ? def.grip : SURFACES.offroad.grip,
      drag: nearest.onTrack ? def.drag : SURFACES.offroad.drag,
      slope: nearest.sample ? (nearest.sample.slope || 0) : 0,
      onTrack: nearest.onTrack
    };
  }

  getCollidersNear(pos, radius = 8) {
    const out = [];
    for (const collider of this.track.barrierColliders || []) {
      if (Math.abs(collider.min.x - pos.x) < radius + 4
        && Math.abs(collider.min.z - pos.z) < radius + 4) out.push(collider);
    }
    return out;
  }

  getWallNormal(x, z, radius = 7) {
    let best = null;
    let bestD2 = radius * radius;
    for (const collider of this.track.barrierColliders || []) {
      if (Math.abs(collider.min.x - x) > radius + 1 || Math.abs(collider.min.z - z) > radius + 1) continue;
      const cx = (collider.min.x + collider.max.x) * 0.5;
      const cz = (collider.min.z + collider.max.z) * 0.5;
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = collider;
      }
    }
    if (!best || !Number.isFinite(best.nx)) return null;
    return { x: best.nx, z: best.nz };
  }

  getMapFeatures() {
    return [];
  }

  update() {}
}
