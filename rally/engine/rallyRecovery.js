import * as THREE from 'three';

export class RecoveryCrane {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.color = opts.color || '#ffd166';
    this.duration = Number(opts.duration) || 2;
    this.group = new THREE.Group();
    this.group.name = 'rally_recovery_crane';
    this.group.visible = false;
    const yellow = new THREE.MeshStandardMaterial({ color: this.color, roughness: 0.5, metalness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.6, metalness: 0.35 });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 3.4), yellow);
    cabin.position.y = 0.6;
    cabin.castShadow = true;
    this.group.add(cabin);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 5.8), yellow);
    arm.position.set(0, 1.5, -1.6);
    arm.castShadow = true;
    this.group.add(arm);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.0, 8), dark);
    mast.position.set(0, 1.9, -4.0);
    this.group.add(mast);
    this.cable = new THREE.Group();
    this.cable.position.set(0, 1.9, -4.0);
    const cableMat = new THREE.MeshBasicMaterial({ color: 0xdcefff });
    this.cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 5), cableMat);
    this.cableMesh.position.y = -0.5;
    this.cable.add(this.cableMesh);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 5, 12, Math.PI * 1.3), dark);
    hook.rotation.x = Math.PI / 2;
    hook.position.y = -1;
    this.cable.add(hook);
    this.group.add(this.cable);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff7a32 }));
    beacon.position.set(0, 1.35, 1.45);
    this.group.add(beacon);
    this.beacon = beacon;
    this.scene.add(this.group);
    this.active = false;
    this.time = 0;
    this.player = null;
    this.target = null;
  }

  start(player, target) {
    if (!player || !player.car) return;
    this.active = true;
    this.time = 0;
    this.player = player;
    this.target = target;
    this.group.visible = true;
    this.group.position.set(player.car.x, player.car.group.position.y + 10, player.car.z);
    this.group.rotation.y = player.car.angle;
    this.cable.scale.y = 1;
    this.cableMesh.scale.y = 1;
  }

  update(dt) {
    if (!this.active || !this.player) return false;
    this.time += dt;
    const car = this.player.car;
    const targetY = car.group.position.y + 4.2;
    const startY = car.group.position.y + 10;
    const down = Math.min(1, this.time / 0.9);
    this.group.position.set(
      car.x + Math.sin(car.angle + Math.PI) * 0.2,
      startY + (targetY - startY) * down + Math.sin(this.time * 14) * 0.025,
      car.z + Math.cos(car.angle + Math.PI) * 0.2
    );
    this.group.rotation.y = car.angle;
    const cableLen = Math.max(0.7, this.group.position.y - car.group.position.y - 1.0);
    this.cableMesh.scale.y = cableLen;
    this.cableMesh.position.y = -cableLen * 0.5;
    this.beacon.material.color.setHex(Math.sin(this.time * 16) > 0 ? 0xff7a32 : 0x55e8ff);
    return this.time >= this.duration;
  }

  stop() {
    this.active = false;
    this.time = 0;
    this.player = null;
    this.target = null;
    this.group.visible = false;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
