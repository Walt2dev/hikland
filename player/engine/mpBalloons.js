import * as THREE from 'three';

const OFFSETS = [
  [-0.85, 0.15, 0.08],
  [0, 0.82, -0.08],
  [0.85, 0.15, 0.08]
];

export class BalloonSet {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.color = opts.color || '#5ee7ff';
    this.count = Math.max(1, opts.count || 3);
    this.group = new THREE.Group();
    this.group.name = 'mp-balloons';
    this.group.visible = false;
    this.time = 0;
    this.balloons = [];
    this.balloonGeo = new THREE.SphereGeometry(0.44, 14, 10);
    this.knotGeo = new THREE.ConeGeometry(0.09, 0.18, 6);
    this.stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -0.5, 0),
      new THREE.Vector3(0, -1.25, 0)
    ]);

    const base = new THREE.Color(this.color);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0xe8f8ff,
      transparent: true,
      opacity: 0.72
    });

    for (let i = 0; i < this.count; i++) {
      const color = base.clone().offsetHSL(0, i === 1 ? -0.05 : 0, i * 0.035);
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.26,
        metalness: 0.04,
        emissive: color,
        emissiveIntensity: 0.16,
        transparent: true
      });
      const group = new THREE.Group();
      const offset = OFFSETS[i % OFFSETS.length];
      group.position.set(offset[0], offset[1], offset[2]);

      const mesh = new THREE.Mesh(this.balloonGeo, material);
      mesh.scale.set(1, 1.16, 1);
      mesh.userData.kind = 'balloon';
      mesh.userData.balloonIndex = i;
      group.add(mesh);

      const knot = new THREE.Mesh(this.knotGeo, material);
      knot.position.y = -0.48;
      group.add(knot);

      const string = new THREE.Line(this.stringGeo, lineMaterial);
      group.add(string);

      this.group.add(group);
      this.balloons.push({
        group,
        mesh,
        material,
        active: true,
        pop: 0,
        baseX: offset[0],
        baseY: offset[1],
        baseZ: offset[2],
        phase: i * 2.1
      });
    }

    this.stringMaterial = lineMaterial;
    this.scene.add(this.group);
  }

  update(anchor, dt, visible = true) {
    this.group.visible = !!visible;
    if (!visible) return;
    this.time += dt;
    this.group.position.set(anchor.x, anchor.y, anchor.z);
    this.group.rotation.y = anchor.heading || 0;

    for (const balloon of this.balloons) {
      if (balloon.pop > 0) {
        balloon.pop = Math.max(0, balloon.pop - dt);
        const k = balloon.pop / 0.24;
        balloon.group.visible = true;
        balloon.group.scale.setScalar(Math.max(0.01, k));
        balloon.material.opacity = Math.max(0.1, k);
        if (balloon.pop === 0) balloon.group.visible = false;
        continue;
      }
      if (!balloon.active) {
        balloon.group.visible = false;
        continue;
      }
      balloon.group.visible = true;
      balloon.group.scale.setScalar(1);
      balloon.material.opacity = 1;
      balloon.group.position.x = balloon.baseX + Math.sin(this.time * 1.7 + balloon.phase) * 0.06;
      balloon.group.position.y = balloon.baseY + Math.sin(this.time * 2.2 + balloon.phase) * 0.09;
      balloon.group.position.z = balloon.baseZ + Math.cos(this.time * 1.5 + balloon.phase) * 0.05;
      balloon.group.rotation.z = Math.sin(this.time * 1.9 + balloon.phase) * 0.08;
    }
  }

  pop() {
    const balloon = this.balloons.find(item => item.active);
    if (!balloon) return false;
    balloon.active = false;
    balloon.pop = 0.24;
    return true;
  }

  getActiveCount() {
    return this.balloons.filter(item => item.active).length;
  }

  getHitMeshes() {
    if (!this.group.visible) return [];
    return this.balloons
      .filter(item => item.active && item.pop <= 0)
      .map(item => item.mesh);
  }

  hide() {
    this.group.visible = false;
  }

  dispose() {
    if (this.scene) this.scene.remove(this.group);
    for (const balloon of this.balloons) balloon.material.dispose();
    this.stringMaterial.dispose();
    this.balloonGeo.dispose();
    this.knotGeo.dispose();
    this.stringGeo.dispose();
    this.balloons = [];
    this.group = null;
    this.scene = null;
  }
}
