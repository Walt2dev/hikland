import * as THREE from 'three';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number(v) || 0));
}

export class FlashlightSystem {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.maxCharge = Math.max(0.1, Number(opts.maxCharge) || 1);
    this.drainPerSecond = Math.max(0.0001, Number(opts.drainPerSecond) || (1 / 180));
    this.storageKey = 'hikland_flashlight_v1_' + (opts.seed || 'hikland');
    this.quality = opts.quality || 'media';
    this.enabled = false;
    this.charge = this.maxCharge;
    this.batteries = 2;
    this.time = 0;
    this.load();

    this.light = new THREE.SpotLight(0xfff2cc, 0, 60, 0.42, 0.55, 1.0);
    this.light.visible = false;
    this.light.position.set(0, 0, 0);
    this.light.castShadow = this.quality === 'alta';
    if (this.light.castShadow) {
      this.light.shadow.mapSize.width = 512;
      this.light.shadow.mapSize.height = 512;
      this.light.shadow.camera.near = 0.4;
      this.light.shadow.camera.far = 60;
      this.light.shadow.bias = -0.0008;
      this.light.shadow.normalBias = 0.03;
    }
    this.target = new THREE.Object3D();
    this.light.target = this.target;
    this.scene.add(this.light);
    this.scene.add(this.target);

    this.geoBody = new THREE.CylinderGeometry(0.06, 0.085, 0.34, 10);
    this.geoLens = new THREE.CircleGeometry(0.075, 12);
    this.matBody = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.6, roughness: 0.4 });
    this.matLens = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
    this.gizmo = new THREE.Group();
    const body = new THREE.Mesh(this.geoBody, this.matBody);
    body.rotation.x = Math.PI / 2;
    this.gizmo.add(body);
    this.lens = new THREE.Mesh(this.geoLens, this.matLens);
    this.lens.position.z = 0.18;
    this.gizmo.add(this.lens);
    this.gizmo.visible = false;
    this.scene.add(this.gizmo);
  }

  load() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      if (raw && typeof raw === 'object') {
        this.enabled = !!raw.enabled;
        this.charge = clamp(raw.charge, 0, this.maxCharge);
        this.batteries = Math.max(0, Math.round(Number(raw.batteries) || 0));
      }
    } catch (e) { /* noop */ }
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        enabled: this.enabled,
        charge: +Number(this.charge || 0).toFixed(3),
        batteries: this.batteries
      }));
    } catch (e) { /* noop */ }
  }

  get isOn() {
    return this.enabled && this.charge > 0.0001;
  }

  get percent() {
    return Math.round(clamp(this.charge / this.maxCharge, 0, 1) * 100);
  }

  addBattery(count = 1) {
    this.batteries = Math.max(0, this.batteries + Math.round(Number(count) || 0));
    this.save();
    return this.batteries;
  }

  trySwapBattery() {
    if (this.batteries <= 0) return false;
    this.batteries -= 1;
    this.charge = this.maxCharge;
    return true;
  }

  toggle() {
    if (!this.enabled) {
      if (this.charge <= 0.0001 && !this.trySwapBattery()) {
        this.save();
        return { ok: false, reason: 'empty', charge: this.charge, batteries: this.batteries };
      }
      this.enabled = true;
    } else {
      this.enabled = false;
    }
    this.save();
    return { ok: true, enabled: this.enabled, charge: this.charge, batteries: this.batteries };
  }

  update(dt, focus, aimDir, darkness = 0) {
    this.time += dt;
    if (this.enabled) {
      if (this.charge > 0) {
        this.charge = Math.max(0, this.charge - this.drainPerSecond * dt);
      }
      if (this.charge <= 0 && this.batteries > 0) this.trySwapBattery();
      if (this.charge <= 0) this.enabled = false;
    }
    const on = this.isOn;
    this.light.visible = on;
    this.gizmo.visible = on;
    if (!on) {
      this.light.intensity = 0;
      return;
    }
    const fx = focus ? focus.x : 0;
    const fy = focus ? focus.y : 0;
    const fz = focus ? focus.z : 0;
    const dx = aimDir ? aimDir.x : 0;
    const dy = aimDir ? aimDir.y : 0;
    const dz = aimDir ? aimDir.z : 1;
    const len = Math.max(0.0001, Math.hypot(dx, dy, dz));
    const nx = dx / len, ny = dy / len, nz = dz / len;
    const ex = fx + nx * 0.4;
    const ey = fy + 0.05;
    const ez = fz + nz * 0.4;
    this.light.position.set(ex, ey, ez);
    const reach = 20;
    this.target.position.set(ex + nx * reach, ey + ny * reach, ez + nz * reach);
    this.target.updateMatrixWorld();
    const low = clamp(this.charge / this.maxCharge, 0, 1);
    const nf = clamp(darkness, 0, 1);
    this.light.intensity = (6 + nf * 20) * (0.35 + low * 0.65);
    this.light.distance = 45 + nf * 20;
    this.light.angle = 0.40 + nf * 0.04;

    this.gizmo.position.set(fx + nx * 0.15, fy - 0.05, fz + nz * 0.15);
    const dir = new THREE.Vector3(nx, ny, nz);
    this.gizmo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const flicker = low < 0.15 ? 0.7 + Math.sin(this.time * 26) * 0.2 : 1;
    this.matLens.color.setRGB(1 * flicker, 0.95 * flicker, 0.8 * flicker);
  }

  dispose() {
    this.scene.remove(this.light);
    this.scene.remove(this.target);
    this.scene.remove(this.gizmo);
    this.geoBody.dispose();
    this.geoLens.dispose();
    this.matBody.dispose();
    this.matLens.dispose();
  }
}
