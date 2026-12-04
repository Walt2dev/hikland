import * as THREE from 'three';

export class TracerPool {
  constructor(scene, capacity = 12) {
    this.scene = scene;
    this.capacity = capacity;
    this.items = [];
    this.material = new THREE.LineBasicMaterial({
      color: 0xffdd66,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    for (let i = 0; i < capacity; i++) {
      const positions = new Float32Array(6);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const line = new THREE.Line(geometry, this.material);
      line.visible = false;
      line.frustumCulled = false;
      this.scene.add(line);
      this.items.push({ line, positions, life: 0 });
    }
    this.cursor = 0;
  }

  spawn(from, to, life = 0.075) {
    let item = this.items.find(i => i.life <= 0);
    if (!item) {
      item = this.items[this.cursor++ % this.items.length];
    }
    const p = item.positions;
    p[0] = from.x; p[1] = from.y; p[2] = from.z;
    p[3] = to.x; p[4] = to.y; p[5] = to.z;
    item.line.geometry.attributes.position.needsUpdate = true;
    item.line.visible = true;
    item.life = life;
    return item;
  }

  update(dt) {
    for (const item of this.items) {
      if (item.life <= 0) continue;
      item.life -= dt;
      if (item.life <= 0) item.line.visible = false;
    }
  }

  dispose() {
    for (const item of this.items) {
      this.scene.remove(item.line);
      item.line.geometry.dispose();
    }
    this.material.dispose();
    this.items = [];
  }
}
