import * as THREE from 'three';

const CANOPY_GEO = new THREE.SphereGeometry(1.35, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);

export class Parachute {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.color = opts.color || '#5ee7ff';
    this.group = new THREE.Group();
    this.group.name = 'parachute';
    this.group.visible = false;
    const canopyMat = new THREE.MeshStandardMaterial({
      color: this.color,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });
    this.canopy = new THREE.Mesh(CANOPY_GEO, canopyMat);
    this.canopy.castShadow = true;
    this.canopy.receiveShadow = true;
    this.group.add(this.canopy);

    const lineMat = new THREE.LineBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.82 });
    const lineGeo = new THREE.BufferGeometry();
    this.linePositions = new Float32Array(8 * 3 * 2);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    this.lines = new THREE.LineSegments(lineGeo, lineMat);
    this.group.add(this.lines);

    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(1.33, 0.035, 5, 20),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x5a3b00, emissiveIntensity: 0.4, roughness: 0.5 })
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.01;
    this.group.add(trim);

    this.scene.add(this.group);
    this.active = false;
    this.time = 0;
    this.updateLines();
  }

  updateLines() {
    const attr = this.lines.geometry.getAttribute('position');
    const arr = attr.array;
    const topY = 0.02;
    const bottomY = -2.28;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * 1.28;
      const z = Math.sin(a) * 1.28;
      const idx = i * 6;
      arr[idx] = x;
      arr[idx + 1] = topY;
      arr[idx + 2] = z;
      arr[idx + 3] = 0.05;
      arr[idx + 4] = bottomY;
      arr[idx + 5] = 0.05;
    }
    attr.needsUpdate = true;
  }

  deploy() {
    this.active = true;
    this.time = 0;
    this.group.visible = true;
    this.group.scale.setScalar(0.08);
  }

  stow() {
    this.active = false;
    this.group.visible = false;
  }

  update(dt, pos, yaw = 0) {
    if (!this.active || !pos) return;
    this.time += dt;
    if (this.group.scale.x < 1) {
      const s = Math.min(1, this.group.scale.x + dt * 2.8);
      this.group.scale.setScalar(s);
    }
    this.group.position.set(pos.x, pos.y + 2.55, pos.z);
    this.group.rotation.y = yaw + Math.sin(this.time * 1.7) * 0.08;
    this.group.rotation.z = Math.sin(this.time * 1.35) * 0.035;
    this.canopy.rotation.y += dt * 0.15;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry && child.geometry !== CANOPY_GEO) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
