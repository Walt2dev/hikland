// mirrors.js - Retrovisor real y laterales low-res con WebGLRenderTarget.

import * as THREE from 'three';

function makeTarget(w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true
  });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  return rt;
}

function makePlane(rt, w, h, x, y, flipX = true, z = 0) {
  const mat = new THREE.MeshBasicMaterial({ map: rt.texture });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.scale.x = flipX ? -1 : 1;
  return mesh;
}

function makeFrame(w, h, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: 0x101218 })
  );
  mesh.position.set(x, y, z);
  return mesh;
}

export class MirrorSystem {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = false;
    this.frame = 0;
    this.sideFlip = false;

    this.rearRT = makeTarget(384, 200);
    this.leftRT = makeTarget(160, 96);
    this.rightRT = makeTarget(160, 96);

    this.rearCam = new THREE.PerspectiveCamera(68, 384 / 200, 0.2, 180);
    this.leftCam = new THREE.PerspectiveCamera(76, 160 / 96, 0.2, 160);
    this.rightCam = new THREE.PerspectiveCamera(76, 160 / 96, 0.2, 160);

    this.hudScene = new THREE.Scene();
    this.hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    this.hudCam.position.z = 1;

    const rearW = 0.62, rearH = 0.26;
    const sideW = 0.21, sideH = 0.14;

    this.hudScene.add(makeFrame(rearW * 1.04, rearH * 1.08, 0, 0.7, -0.01));
    this.hudScene.add(makePlane(this.rearRT, rearW, rearH, 0, 0.7, true, 0));

    this.hudScene.add(makeFrame(sideW * 1.05, sideH * 1.1, -0.76, -0.55, -0.01));
    this.hudScene.add(makePlane(this.leftRT, sideW, sideH, -0.76, -0.55, true, 0));

    this.hudScene.add(makeFrame(sideW * 1.05, sideH * 1.1, 0.76, -0.55, -0.01));
    this.hudScene.add(makePlane(this.rightRT, sideW, sideH, 0.76, -0.55, true, 0));

    this.hudScene.visible = false;
  }

  setVisible(v) {
    this.enabled = v;
    this.hudScene.visible = v;
  }

  updateCameras(car) {
    const forward = new THREE.Vector3(Math.sin(car.angle), 0, Math.cos(car.angle));
    const right = new THREE.Vector3(Math.cos(car.angle), 0, -Math.sin(car.angle));
    const pos = car.group.position;

    const rearPos = pos.clone().add(new THREE.Vector3(0, 1.55, 0)).addScaledVector(forward, -0.2);
    this.rearCam.position.copy(rearPos);
    this.rearCam.lookAt(rearPos.clone().addScaledVector(forward, -12).add(new THREE.Vector3(0, 0.35, 0)));

    const leftPos = pos.clone().add(new THREE.Vector3(0, 1.2, 0))
      .addScaledVector(right, -1.05).addScaledVector(forward, 0.35);
    this.leftCam.position.copy(leftPos);
    this.leftCam.lookAt(leftPos.clone().addScaledVector(forward, -10).addScaledVector(right, -2.2));

    const rightPos = pos.clone().add(new THREE.Vector3(0, 1.2, 0))
      .addScaledVector(right, 1.05).addScaledVector(forward, 0.35);
    this.rightCam.position.copy(rightPos);
    this.rightCam.lookAt(rightPos.clone().addScaledVector(forward, -10).addScaledVector(right, 2.2));
  }

  render(scene, car) {
    if (!this.enabled || !car) return;
    this.frame++;
    this.updateCameras(car);

    const r = this.renderer;
    const prevTarget = r.getRenderTarget();
    const prevAuto = r.autoClear;
    r.autoClear = true;

    r.setRenderTarget(this.rearRT);
    r.render(scene, this.rearCam);

    this.sideFlip = !this.sideFlip;
    if (this.sideFlip) {
      r.setRenderTarget(this.leftRT);
      r.render(scene, this.leftCam);
    } else {
      r.setRenderTarget(this.rightRT);
      r.render(scene, this.rightCam);
    }

    r.setRenderTarget(prevTarget);
    r.autoClear = false;
    r.clearDepth();
    r.render(this.hudScene, this.hudCam);
    r.autoClear = prevAuto;
  }
}
