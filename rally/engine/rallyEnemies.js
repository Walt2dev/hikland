import * as THREE from 'three';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function wrap01(v) {
  const r = v % 1;
  return r < 0 ? r + 1 : r;
}

function wrapDelta(v) {
  let d = v;
  while (d > 0.5) d -= 1;
  while (d < -0.5) d += 1;
  return d;
}

function stdMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82,
    metalness: 0.05,
    flatShading: true,
    ...extra
  });
}

function part(parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildSnake({ hooded = false, scale = 1, body = 0xb21d1d, hood = 0x7c0d0d, eye = 0xffe14d } = {}) {
  const group = new THREE.Group();
  const bodyMat = stdMat(body, { roughness: 0.55 });
  const hoodMat = stdMat(hood, { roughness: 0.5, emissive: 0x330000, emissiveIntensity: 0.35 });
  const eyeMat = stdMat(eye, { emissive: 0xffcc00, emissiveIntensity: 0.9, roughness: 0.3 });
  const dark = stdMat(0x140404, { roughness: 0.4 });
  const tongueMat = stdMat(0xff3b5c, { emissive: 0x7a0010, emissiveIntensity: 0.6, roughness: 0.4 });

  part(group, new THREE.TorusGeometry(1.25, 0.36, 8, 18), bodyMat, 0, 0.38, -0.75, Math.PI / 2);
  const segments = [];
  for (let i = 0; i < 6; i++) {
    const r = 0.52 - i * 0.045;
    const z = -0.35 + i * 0.42;
    const y = 0.55 + i * 0.34;
    const seg = part(group, new THREE.SphereGeometry(r, 9, 7), bodyMat, 0, y, z);
    segments.push(seg);
  }
  if (hooded) {
    part(group, new THREE.SphereGeometry(0.95, 12, 9), hoodMat, 0, 2.55, 2.05, 0, 0, 0, 1.5, 1.15, 0.5);
  }
  const head = part(group, new THREE.SphereGeometry(0.55, 10, 8), bodyMat, 0, 2.58, 2.7, 0, 0, 0, 1.15, 0.85, 1.25);
  part(group, new THREE.SphereGeometry(0.11, 8, 6), eyeMat, -0.26, 2.74, 3.05);
  part(group, new THREE.SphereGeometry(0.11, 8, 6), eyeMat, 0.26, 2.74, 3.05);
  part(group, new THREE.SphereGeometry(0.05, 6, 5), dark, -0.26, 2.76, 3.14);
  part(group, new THREE.SphereGeometry(0.05, 6, 5), dark, 0.26, 2.76, 3.14);
  const tongue = part(group, new THREE.BoxGeometry(0.09, 0.05, 0.7), tongueMat, 0, 2.3, 3.2);
  group.scale.setScalar(scale);

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      for (let i = 0; i < segments.length; i++) {
        segments[i].position.x = Math.sin(time * 6 - i * 0.8 + ph) * 0.13 * ((i + 1) / segments.length);
      }
      head.rotation.z = Math.sin(time * 4 + ph) * 0.14;
      head.position.x = Math.sin(time * 6 + ph) * 0.12;
      tongue.scale.z = 0.6 + Math.abs(Math.sin(time * 7 + ph)) * 0.9;
      tongue.position.x = head.position.x;
    }
  };
}

export function buildSeal() {
  const group = new THREE.Group();
  const fur = stdMat(0x8f9aa6, { roughness: 0.75 });
  const light = stdMat(0xd8e2e8, { roughness: 0.7 });
  const dark = stdMat(0x0a0d12, { roughness: 0.35 });

  part(group, new THREE.CapsuleGeometry(0.72, 2.0, 5, 12), fur, 0, 0.85, 0, Math.PI / 2, 0, 0, 1, 1, 0.95);
  part(group, new THREE.SphereGeometry(0.6, 10, 8), light, 0, 0.5, 0.1, 0, 0, 0, 1, 0.5, 2.2);
  part(group, new THREE.SphereGeometry(0.55, 10, 8), fur, 0, 1.05, 1.55, 0, 0, 0, 1, 0.95, 1.05);
  part(group, new THREE.SphereGeometry(0.3, 8, 6), light, 0, 0.98, 2.0, 0, 0, 0, 1, 0.8, 1.2);
  part(group, new THREE.SphereGeometry(0.06, 6, 5), dark, 0, 1.06, 2.24);
  part(group, new THREE.SphereGeometry(0.08, 7, 6), dark, -0.22, 1.22, 1.85);
  part(group, new THREE.SphereGeometry(0.08, 7, 6), dark, 0.22, 1.22, 1.85);

  const flippers = [];
  for (const side of [-1, 1]) {
    const front = part(group, new THREE.ConeGeometry(0.35, 1.4, 6), fur, side * 0.72, 0.55, 0.85, 0, 0, side * -1.1);
    flippers.push({ mesh: front, side });
    part(group, new THREE.ConeGeometry(0.3, 1.1, 5), light, side * 0.5, 0.4, -1.7, 0, 0, side * -0.5);
  }

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      for (const f of flippers) {
        f.mesh.rotation.z = f.side * -1.1 + Math.sin(time * 4 + ph + f.side) * 0.28;
      }
      group.rotation.z = Math.sin(time * 2.4 + ph) * 0.05;
    }
  };
}

function buildGull() {
  const group = new THREE.Group();
  const white = stdMat(0xf4f8fb, { roughness: 0.6 });
  const grey = stdMat(0xbfc9d4, { roughness: 0.7 });
  const dark = stdMat(0x1a1f26, { roughness: 0.4 });
  const beak = stdMat(0xffa22b, { roughness: 0.5 });

  part(group, new THREE.SphereGeometry(0.5, 10, 8), white, 0, 0, 0, 0, 0, 0, 0.9, 0.85, 1.5);
  part(group, new THREE.SphereGeometry(0.34, 9, 7), white, 0, 0.32, 0.62);
  part(group, new THREE.ConeGeometry(0.12, 0.4, 6), beak, 0, 0.28, 1.0, Math.PI / 2);
  part(group, new THREE.SphereGeometry(0.05, 6, 5), dark, -0.14, 0.4, 0.85);
  part(group, new THREE.SphereGeometry(0.05, 6, 5), dark, 0.14, 0.4, 0.85);
  const wings = [];
  for (const side of [-1, 1]) {
    const inner = part(group, new THREE.BoxGeometry(1.1, 0.06, 0.55), grey, side * 0.7, 0.05, 0.05, 0, 0, side * 0.15);
    const outer = part(group, new THREE.BoxGeometry(0.8, 0.05, 0.38), white, side * 1.5, 0.05, -0.05, 0, 0, side * 0.1);
    wings.push({ inner, outer, side });
  }
  part(group, new THREE.ConeGeometry(0.22, 0.6, 5), grey, 0, -0.05, -0.9, -Math.PI / 2);

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      for (const w of wings) {
        const flap = w.side * (0.2 + Math.sin(time * 12 + ph) * 0.65);
        w.inner.rotation.z = flap;
        w.outer.rotation.z = flap * 1.2;
      }
    }
  };
}

function buildSpider({ scale = 1, dark = false } = {}) {
  const group = new THREE.Group();
  const bodyMat = stdMat(dark ? 0x2a1a14 : 0x3a2a20, { roughness: 0.85 });
  const legMat = stdMat(dark ? 0x1a100c : 0x241812, { roughness: 0.9 });
  const eyeMat = stdMat(0xff3b2f, { emissive: 0xff1a0a, emissiveIntensity: 0.9, roughness: 0.3 });

  part(group, new THREE.SphereGeometry(1.0, 10, 8), bodyMat, 0, 1.05, -1.0, 0, 0, 0, 1.15, 0.95, 1.5);
  part(group, new THREE.SphereGeometry(0.75, 9, 7), bodyMat, 0, 1.0, 0.5, 0, 0, 0, 1, 0.8, 1);
  for (const [ex, ey] of [[-0.22, 1.25], [0.22, 1.25], [-0.4, 1.1], [0.4, 1.1]]) {
    part(group, new THREE.SphereGeometry(0.1, 7, 6), eyeMat, ex, ey, 1.15);
  }
  part(group, new THREE.ConeGeometry(0.12, 0.45, 6), legMat, -0.2, 0.75, 1.25, 0.3, 0, 0);
  part(group, new THREE.ConeGeometry(0.12, 0.45, 6), legMat, 0.2, 0.75, 1.25, 0.3, 0, 0);

  const thighs = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -0.6 + i * 0.5;
      const thigh = part(group, new THREE.CylinderGeometry(0.09, 0.12, 1.5, 6), legMat, side * 0.6, 1.0, z, 0, 0, side * 1.2);
      part(group, new THREE.CylinderGeometry(0.06, 0.09, 1.4, 6), legMat, side * 1.35, 0.55, z + 0.15, 0.2, 0, side * 0.45);
      thighs.push({ mesh: thigh, side, index: i });
    }
  }
  group.scale.setScalar(scale);

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      for (const t of thighs) {
        t.mesh.rotation.z = t.side * 1.2 + Math.sin(time * 6 + ph + t.index) * 0.12;
      }
    }
  };
}

function buildUfo() {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x6fd8ff, emissive: 0x1c6b8a, emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.85 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xc9f6ff, emissive: 0x2aa7c8, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x8de7ff, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false });

  part(group, new THREE.CylinderGeometry(1.3, 2.5, 0.55, 18), hullMat, 0, 0, 0);
  part(group, new THREE.TorusGeometry(2.35, 0.18, 8, 24), hullMat, 0, 0.1, 0, Math.PI / 2);
  part(group, new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, 0, 0.3, 0);
  const lights = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = part(group, new THREE.SphereGeometry(0.17, 7, 6), stdMat(0xff5fd7, { emissive: 0xff5fd7, emissiveIntensity: 1.2, roughness: 0.3 }), Math.cos(a) * 2.15, 0.02, Math.sin(a) * 2.15);
    lights.push(m);
  }
  part(group, new THREE.ConeGeometry(1.5, 2.2, 16, 1, true), beamMat, 0, -1.3, 0, Math.PI, 0, 0);

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      hullMat.color.setHSL(wrap01(time * 0.12 + ph), 0.85, 0.6);
      hullMat.emissive.setHSL(wrap01(time * 0.12 + ph + 0.3), 0.9, 0.35);
      domeMat.color.setHSL(wrap01(time * 0.1 + ph + 0.5), 0.8, 0.7);
      for (let i = 0; i < lights.length; i++) {
        lights[i].material.emissiveIntensity = 0.6 + Math.sin(time * 6 + i * 0.8) * 0.6;
      }
      group.rotation.y = time * 1.6 + ph;
    }
  };
}

function buildGrey() {
  const group = new THREE.Group();
  const skin = stdMat(0x9aa0a8, { roughness: 0.75 });
  const dark = stdMat(0x090a0f, { roughness: 0.25 });

  part(group, new THREE.CapsuleGeometry(0.32, 0.8, 5, 10), skin, 0, 0.95, 0);
  part(group, new THREE.SphereGeometry(0.42, 10, 8), skin, 0, 1.72, 0, 0, 0, 0, 1, 1.18, 0.95);
  part(group, new THREE.SphereGeometry(0.17, 8, 6), dark, -0.22, 1.78, 0.28, 0, 0, 0.35, 1, 1.35, 0.5);
  part(group, new THREE.SphereGeometry(0.17, 8, 6), dark, 0.22, 1.78, 0.28, 0, 0, 0.35, 1, 1.35, 0.5);
  part(group, new THREE.BoxGeometry(0.12, 0.03, 0.03), dark, 0, 1.55, 0.34);

  const limbs = [];
  for (const side of [-1, 1]) {
    limbs.push(part(group, new THREE.CylinderGeometry(0.07, 0.08, 0.9, 6), skin, side * 0.4, 0.95, 0, 0, 0, side * 0.25));
    limbs.push(part(group, new THREE.CylinderGeometry(0.08, 0.1, 0.8, 6), skin, side * 0.2, 0.35, 0));
  }
  group.scale.setScalar(1.05);

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      const w = Math.sin(time * 5 + ph);
      limbs[0].rotation.x = w * 0.5;
      limbs[2].rotation.x = -w * 0.5;
      limbs[1].rotation.x = -w * 0.4;
      limbs[3].rotation.x = w * 0.4;
    }
  };
}

function buildHornedBeast({ color, headColor, hornColor, tusks = false, mane = false }) {
  const group = new THREE.Group();
  const bodyMat = stdMat(color, { roughness: 0.85 });
  const headMat = stdMat(headColor || color, { roughness: 0.85 });
  const hornMat = stdMat(hornColor || 0xf0e6d2, { roughness: 0.5 });
  const dark = stdMat(0x0b0a09, { roughness: 0.3 });

  part(group, new THREE.SphereGeometry(1.0, 10, 8), bodyMat, 0, 1.2, 0, 0, 0, 0, 1.15, 0.95, 1.9);
  if (mane) part(group, new THREE.SphereGeometry(0.7, 9, 7), bodyMat, 0, 1.35, 1.1, 0, 0, 0, 1, 1, 0.6);
  const head = part(group, new THREE.SphereGeometry(0.62, 9, 7), headMat, 0, 1.35, 1.9, 0, 0, 0, 0.95, 0.95, 1.05);
  part(group, new THREE.SphereGeometry(0.3, 7, 6), headMat, 0, 1.2, 2.45, 0, 0, 0, 1, 0.8, 1);
  part(group, new THREE.SphereGeometry(0.06, 6, 5), dark, -0.22, 1.6, 2.2);
  part(group, new THREE.SphereGeometry(0.06, 6, 5), dark, 0.22, 1.6, 2.2);
  part(group, new THREE.ConeGeometry(0.13, 0.9, 6), hornMat, -0.45, 1.85, 1.95, 0, 0, 0.9);
  part(group, new THREE.ConeGeometry(0.13, 0.9, 6), hornMat, 0.45, 1.85, 1.95, 0, 0, -0.9);
  if (tusks) {
    part(group, new THREE.ConeGeometry(0.08, 0.7, 5), hornMat, -0.25, 1.05, 2.6, -0.4, 0, -0.3);
    part(group, new THREE.ConeGeometry(0.08, 0.7, 5), hornMat, 0.25, 1.05, 2.6, -0.4, 0, 0.3);
  }
  const legs = [];
  for (const sx of [-0.55, 0.55]) {
    for (const sz of [-1.0, 1.0]) {
      legs.push(part(group, new THREE.CylinderGeometry(0.16, 0.22, 1.2, 6), bodyMat, sx, 0.55, sz));
    }
  }
  part(group, new THREE.ConeGeometry(0.16, 1.0, 5), bodyMat, 0, 1.35, -1.9, Math.PI / 2);
  group.scale.setScalar(1.1);

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      const w = Math.sin(time * 9 + ph);
      for (let i = 0; i < legs.length; i++) {
        legs[i].rotation.x = (i % 2 ? w : -w) * 0.35;
      }
      head.rotation.z = Math.sin(time * 3 + ph) * 0.05;
    }
  };
}

function buildBee() {
  const group = new THREE.Group();
  const yellow = stdMat(0xffc93c, { roughness: 0.6 });
  const black = stdMat(0x18140f, { roughness: 0.5 });
  const wingMat = stdMat(0xbfe9ff, { roughness: 0.2, transparent: true, opacity: 0.55, metalness: 0.1, side: THREE.DoubleSide });
  const eyeMat = stdMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4 });

  part(group, new THREE.SphereGeometry(0.3, 9, 7), black, 0, 0, 0.75);
  part(group, new THREE.SphereGeometry(0.05, 6, 5), eyeMat, -0.13, 0.12, 0.95);
  part(group, new THREE.SphereGeometry(0.05, 6, 5), eyeMat, 0.13, 0.12, 0.95);
  part(group, new THREE.SphereGeometry(0.42, 9, 7), yellow, 0, 0, 0.2, 0, 0, 0, 1, 0.9, 1.1);
  part(group, new THREE.SphereGeometry(0.44, 9, 7), black, 0, 0, -0.35, 0, 0, 0, 1.02, 0.92, 0.55);
  part(group, new THREE.SphereGeometry(0.4, 9, 7), yellow, 0, 0, -0.85, 0, 0, 0, 0.98, 0.9, 0.7);
  part(group, new THREE.ConeGeometry(0.12, 0.5, 5), black, 0, 0, -1.35, -Math.PI / 2);
  const wings = [];
  for (const side of [-1, 1]) {
    wings.push({ mesh: part(group, new THREE.BoxGeometry(0.85, 0.04, 0.5), wingMat, side * 0.35, 0.35, 0.1), side });
  }

  return {
    group,
    animate(e, dt, time) {
      const ph = e.phase || 0;
      for (const w of wings) {
        w.mesh.rotation.z = w.side * (0.4 + Math.sin(time * 28 + ph) * 0.7);
      }
    }
  };
}

function buildToad() {
  const group = new THREE.Group();
  const skin = stdMat(0x4f8f3a, { roughness: 0.8 });
  const belly = stdMat(0xbcd98a, { roughness: 0.8 });
  const dark = stdMat(0x0a0d08, { roughness: 0.3 });

  part(group, new THREE.SphereGeometry(0.55, 10, 8), skin, 0, 0.4, 0, 0, 0, 0, 1.15, 0.7, 1.25);
  part(group, new THREE.SphereGeometry(0.5, 9, 7), belly, 0, 0.3, 0.1, 0, 0, 0, 1.05, 0.4, 1.1);
  part(group, new THREE.SphereGeometry(0.16, 8, 6), skin, -0.24, 0.72, 0.4);
  part(group, new THREE.SphereGeometry(0.16, 8, 6), skin, 0.24, 0.72, 0.4);
  part(group, new THREE.SphereGeometry(0.08, 6, 5), dark, -0.24, 0.74, 0.52);
  part(group, new THREE.SphereGeometry(0.08, 6, 5), dark, 0.24, 0.74, 0.52);
  for (const side of [-1, 1]) {
    part(group, new THREE.SphereGeometry(0.1, 6, 5), skin, side * 0.6, 0.2, 0.35);
    part(group, new THREE.SphereGeometry(0.12, 6, 5), skin, side * 0.55, 0.18, -0.4);
  }
  group.scale.setScalar(1.1);

  return {
    group,
    animate(e, dt, time) {
      group.rotation.z = Math.sin(time * 6 + (e.phase || 0)) * 0.06;
    }
  };
}

const BUILDERS = {
  cobra: () => buildSnake({ hooded: true, scale: 1.0, body: 0xb21d1d, hood: 0x7c0d0d, eye: 0xffe14d }),
  viper: () => buildSnake({ hooded: false, scale: 0.55, body: 0xe0662a, hood: 0x8a2a10, eye: 0xfff07a }),
  seal: buildSeal,
  gull: buildGull,
  spider: () => buildSpider({ scale: 1.25, dark: false }),
  spiderling: () => buildSpider({ scale: 0.42, dark: true }),
  ufo: buildUfo,
  grey: buildGrey,
  bull: () => buildHornedBeast({ color: 0xc9a227, headColor: 0xe0bf55, hornColor: 0xf5efe0 }),
  boar: () => buildHornedBeast({ color: 0x4a3a2e, headColor: 0x5a4636, hornColor: 0xf2e8d0, tusks: true, mane: true }),
  bee: buildBee,
  toad: buildToad
};

const TYPE_CONFIG = {
  cobra: { behavior: 'reverse', radius: 2.6, speed: 11, weave: 2.6, waveSpeed: 1.6 },
  viper: { behavior: 'reverse', radius: 1.3, speed: 8, weave: 1.6, waveSpeed: 2.4 },
  seal: { behavior: 'slide', radius: 2.6, speed: 9, weave: 2.2, waveSpeed: 1.4 },
  gull: { behavior: 'cross', radius: 1.2, crossSpeed: 9, retarget: 2.0, flying: true, flyHeight: 1.4 },
  spider: { behavior: 'burrow', radius: 3.0, speed: 6.5 },
  spiderling: { behavior: 'stroll', radius: 1.2, speed: 4, weave: 1.2, waveSpeed: 1.8 },
  ufo: { behavior: 'leap', radius: 3.0, flying: true },
  grey: { behavior: 'stroll', radius: 1.2, speed: 3.5, weave: 0.8, waveSpeed: 1.4 },
  bull: { behavior: 'charge', radius: 2.8, speed: 9 },
  boar: { behavior: 'charge', radius: 2.8, speed: 8.5 },
  bee: { behavior: 'cross', radius: 1.0, crossSpeed: 10, retarget: 1.6, flying: true, flyHeight: 1.7 },
  toad: { behavior: 'cross', radius: 1.1, crossSpeed: 6, retarget: 2.4, hop: true }
};

const THEME_TYPES = {
  volcano: { major: 'cobra', minor: 'viper' },
  frost: { major: 'seal', minor: 'gull' },
  desert: { major: 'spider', minor: 'spiderling' },
  cosmos: { major: 'ufo', minor: 'grey' },
  pradera: { major: 'bull', minor: 'bee' },
  bosque: { major: 'boar', minor: 'toad' }
};

const LABELS = {
  cobra: 'Cobra de Lava',
  viper: 'Víbora de Lava',
  seal: 'Foca',
  gull: 'Gaviota',
  spider: 'Araña Gigante',
  spiderling: 'Araña',
  ufo: 'Nave Alien',
  grey: 'Alien Gris',
  bull: 'Toro Dorado',
  boar: 'Jabalí Sombrío',
  bee: 'Abejorro',
  toad: 'Sapo'
};

export class RallyEnemySystem {
  constructor(scene, track, trackConfig = {}, opts = {}) {
    this.scene = scene;
    this.track = track;
    this.config = trackConfig || {};
    this.onHit = opts.onHit || (() => {});
    this.enemies = [];
    this.holes = [];
    this.time = 0;
    this.length = track.curve && track.curve.getLength
      ? Math.max(120, track.curve.getLength())
      : Math.max(120, track.samples.length * 1.3);
    const themeId = this.config.theme || (track.config && track.config.theme) || track.themeId || 'volcano';
    const mapping = THEME_TYPES[themeId] || THEME_TYPES.volcano;
    if (themeId === 'desert') this.buildHoles();
    this.enemies.push(this.createEnemy(mapping.major, 'major', 0.5, 0));
    const minorOffsets = [0.2, 0.42, 0.66];
    const minorLats = [1.6, -1.8, 0.4];
    for (let i = 0; i < 3; i++) {
      this.enemies.push(this.createEnemy(mapping.minor, 'minor', minorOffsets[i], minorLats[i]));
    }
  }

  buildHoles() {
    const terrain = this.track.terrain;
    const defs = [
      { offset: 0.14, side: 1 },
      { offset: 0.33, side: -1 },
      { offset: 0.55, side: 1 },
      { offset: 0.78, side: -1 }
    ];
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x120b06 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x7a5a34, roughness: 1, flatShading: true, side: THREE.DoubleSide });
    for (const def of defs) {
      const s = this.track.sampleAt(def.offset);
      const lateral = def.side * (this.track.width / 2 + 1.6);
      const x = s.x + s.nx * lateral;
      const z = s.z + s.nz * lateral;
      const y = terrain ? terrain.groundHeightAt(x, z) : s.y;
      const group = new THREE.Group();
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), holeMat);
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = 0.04;
      const rim = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 20), rimMat);
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.05;
      group.add(hole, rim);
      group.position.set(x, y, z);
      group.rotation.y = s.angle;
      this.scene.add(group);
      this.holes.push({ group, x, z, y, offset: def.offset, side: def.side });
    }
  }

  createEnemy(type, role, startProgress, startLateral) {
    const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.viper;
    const builder = BUILDERS[type] || BUILDERS.viper;
    const built = builder();
    const group = built.group;
    this.scene.add(group);
    const e = {
      type,
      role,
      label: LABELS[type] || type,
      group,
      animateFn: built.animate,
      behavior: cfg.behavior,
      radius: cfg.radius || 1.4,
      stunTime: role === 'major' ? 3 : 1,
      speed: cfg.speed || 6,
      weave: cfg.weave || 0,
      waveSpeed: cfg.waveSpeed || 1.5,
      crossSpeed: cfg.crossSpeed || 7,
      retarget: cfg.retarget || 2.2,
      flying: !!cfg.flying,
      hop: !!cfg.hop,
      flyHeight: cfg.flyHeight || 1.4,
      baseScale: cfg.baseScale || 1,
      scaleFactor: 1,
      progress: startProgress,
      lateral: startLateral,
      baseLateral: startLateral,
      dir: (type === 'cobra' || type === 'viper') ? -1 : 1,
      drift: (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.2),
      phase: Math.random() * Math.PI * 2,
      timer: 1 + Math.random() * 2,
      crossDir: 1,
      lateralTarget: startLateral,
      boost: 1,
      hopPhase: Math.random() * Math.PI * 2,
      state: 'active',
      stateTimer: 0,
      holeIndex: -1,
      side: 1,
      hidden: false,
      leap: null,
      cooldowns: new Map(),
      x: 0,
      y: 0,
      z: 0,
      angle: 0,
      sample: null
    };
    if (e.behavior === 'burrow') {
      e.state = 'hidden';
      e.hidden = true;
      e.stateTimer = 0.6 + Math.random() * 1.6;
      e.scaleFactor = 0.12;
    }
    this.placeOnTrack(e);
    group.position.set(e.x, e.y, e.z);
    group.rotation.y = e.angle;
    group.scale.setScalar(e.baseScale);
    group.visible = !e.hidden;
    return e;
  }

  placeOnTrack(e) {
    const s = this.sampleAt(e.progress);
    e.sample = s;
    e.x = s.x + s.nx * e.lateral;
    e.z = s.z + s.nz * e.lateral;
    e.y = s.y + 0.02;
    e.angle = s.angle;
  }

  sampleAt(progress) {
    return this.track.sampleAt(wrap01(progress));
  }

  playerProgress(player, fallback = 0) {
    const n = this.track.nearest(player.car.x, player.car.z);
    if (n.sample && n.path && n.path.main) return n.sample.t;
    return fallback;
  }

  nearestPlayer(e, players, maxDist = Infinity) {
    let best = null;
    const sample = this.sampleAt(e.progress);
    for (const player of players) {
      if (!player || !player.car || player.finished || player.recovery) continue;
      const dx = player.car.x - e.x;
      const dz = player.car.z - e.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxDist) continue;
      if (best && dist >= best.dist) continue;
      const lat = (player.car.x - sample.x) * sample.nx + (player.car.z - sample.z) * sample.nz;
      best = { player, dist, dx, dz, playerLat: lat };
    }
    return best;
  }

  update(dt, players = []) {
    this.time += dt;
    for (const e of this.enemies) {
      this.stepEnemy(e, dt, players);
      this.applyTransform(e);
      if (e.animateFn) e.animateFn(e, dt, this.time);
      this.resolveHit(e, players);
    }
  }

  applyTransform(e) {
    const g = e.group;
    g.position.set(e.x, e.y, e.z);
    g.rotation.y = e.angle;
    g.scale.setScalar(e.baseScale * (e.scaleFactor || 1));
    g.visible = !e.hidden;
  }

  stepEnemy(e, dt, players) {
    switch (e.behavior) {
      case 'reverse': this.stepReverse(e, dt, players); break;
      case 'slide': this.stepSlide(e, dt, players); break;
      case 'cross': this.stepCross(e, dt, players); break;
      case 'burrow': this.stepBurrow(e, dt); break;
      case 'leap': this.stepLeap(e, dt, players); break;
      case 'charge': this.stepCharge(e, dt, players); break;
      case 'stroll':
      default: this.stepStroll(e, dt, players); break;
    }
  }

  stepReverse(e, dt, players) {
    e.progress = wrap01(e.progress + (e.dir * e.speed * dt) / this.length);
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    const near = this.nearestPlayer(e, players, 60);
    const wave = Math.sin(this.time * e.waveSpeed + e.phase) * e.weave;
    let desired = wave;
    if (near) {
      const target = clamp(near.playerLat, -this.track.width * 0.42, this.track.width * 0.42);
      desired = target * 0.8 + wave * 0.4;
    }
    e.lateral += (desired - e.lateral) * Math.min(1, dt * 2.4);
    e.lateral = clamp(e.lateral, -this.track.width * 0.6, this.track.width * 0.6);
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = sample.y + 0.05;
    e.angle = Math.atan2(sample.tx, sample.tz) + (e.dir < 0 ? Math.PI : 0);
  }

  stepSlide(e, dt, players) {
    e.progress = wrap01(e.progress + (e.dir * e.speed * dt) / this.length);
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    const wave = Math.sin(this.time * e.waveSpeed + e.phase) * e.weave;
    e.lateral += (wave - e.lateral) * Math.min(1, dt * 2);
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = sample.y + Math.abs(Math.sin(this.time * 4 + e.phase)) * 0.06;
    e.angle = Math.atan2(sample.tx, sample.tz) + (e.dir < 0 ? Math.PI : 0);
  }

  stepCross(e, dt, players) {
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    const near = this.nearestPlayer(e, players, 48);
    e.timer -= dt;
    if (e.timer <= 0) {
      let target;
      if (near && near.dist < 46) target = clamp(near.playerLat, -this.track.width * 0.55, this.track.width * 0.55);
      else target = (Math.random() < 0.5 ? -1 : 1) * this.track.width * 0.6;
      e.lateralTarget = target;
      e.timer = e.retarget + Math.random() * 1.5;
    }
    const delta = (e.lateralTarget || 0) - e.lateral;
    const moveDir = Math.sign(delta) || e.crossDir || 1;
    e.crossDir = moveDir;
    const step = Math.min(Math.abs(delta), e.crossSpeed * dt);
    e.lateral += moveDir * step;
    e.progress = wrap01(e.progress + (e.drift * dt) / this.length);

    let yOff = 0;
    if (e.hop) {
      if (step > 0.001) e.hopPhase += dt * 9;
      yOff = Math.abs(Math.sin(e.hopPhase)) * 0.7;
    } else if (e.flying) {
      yOff = e.flyHeight + Math.sin(this.time * 3 + e.phase) * 0.25;
    }
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = sample.y + yOff;
    e.angle = Math.atan2(sample.nx * moveDir, sample.nz * moveDir);
  }

  stepBurrow(e, dt) {
    if (!this.holes.length) {
      this.stepStroll(e, dt, []);
      return;
    }
    e.stateTimer -= dt;
    if (e.state === 'hidden') {
      e.hidden = true;
      if (e.stateTimer <= 0) {
        const n = this.holes.length;
        e.holeIndex = (e.holeIndex + 1 + Math.floor(Math.random() * Math.max(1, n - 1))) % n;
        const hole = this.holes[e.holeIndex];
        e.progress = hole.offset;
        e.side = hole.side;
        e.lateral = hole.side * (this.track.width * 0.5 + 1.8);
        e.lateralTarget = -hole.side * (this.track.width * 0.5 + 1.2);
        e.state = 'emerging';
        e.stateTimer = 0.8;
        e.hidden = false;
        e.scaleFactor = 0.12;
      }
      const sample = this.sampleAt(e.progress);
      e.sample = sample;
      e.x = sample.x + sample.nx * e.lateral;
      e.z = sample.z + sample.nz * e.lateral;
      e.y = sample.y;
      e.angle = sample.angle;
      return;
    }
    if (e.state === 'emerging') {
      const u = 1 - Math.max(0, e.stateTimer) / 0.8;
      e.scaleFactor = 0.12 + 0.88 * u;
      if (e.stateTimer <= 0) {
        e.state = 'crossing';
        e.scaleFactor = 1;
      }
    } else if (e.state === 'crossing') {
      const delta = e.lateralTarget - e.lateral;
      const moveDir = Math.sign(delta) || 1;
      const step = Math.min(Math.abs(delta), e.speed * dt);
      e.lateral += moveDir * step;
      if (Math.abs(delta) < 0.05) {
        e.state = 'burrowing';
        e.stateTimer = 0.7;
      }
    } else if (e.state === 'burrowing') {
      const u = Math.max(0, e.stateTimer) / 0.7;
      e.scaleFactor = 0.12 + 0.88 * u;
      if (e.stateTimer <= 0) {
        e.state = 'hidden';
        e.hidden = true;
        e.stateTimer = 2.4 + Math.random() * 2.4;
        e.scaleFactor = 0.12;
      }
    }
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = this.track.heightAt(e.x, e.z);
    const moveDir = e.state === 'crossing' ? (Math.sign(e.lateralTarget - e.lateral) || 1) : (e.side || 1);
    e.angle = Math.atan2(sample.nx * moveDir, sample.nz * moveDir);
  }

  stepStroll(e, dt, players) {
    e.progress = wrap01(e.progress + (e.dir * e.speed * dt) / this.length);
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    const wave = e.baseLateral + Math.sin(this.time * e.waveSpeed + e.phase) * e.weave;
    e.lateral += (wave - e.lateral) * Math.min(1, dt * 2);
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = sample.y + 0.03;
    e.angle = Math.atan2(sample.tx, sample.tz) + (e.dir < 0 ? Math.PI : 0);
  }

  stepLeap(e, dt, players) {
    const near = this.nearestPlayer(e, players, 200);
    if (e.leap) {
      e.leap.u += dt / e.leap.duration;
      const u = Math.min(1, e.leap.u);
      e.progress = wrap01(e.leap.p0 + (e.leap.p1 - e.leap.p0) * u);
      e.lateral = e.leap.l0 + (e.leap.l1 - e.leap.l0) * u;
      const sample = this.sampleAt(e.progress);
      e.sample = sample;
      e.x = sample.x + sample.nx * e.lateral;
      e.z = sample.z + sample.nz * e.lateral;
      e.y = sample.y + 3.0 - Math.sin(Math.PI * u) * e.leap.height;
      e.angle = Math.atan2(sample.tx, sample.tz);
      if (u >= 1) {
        e.leap = null;
        e.timer = 1.4 + Math.random() * 1.6;
      }
      return;
    }
    e.timer -= dt;
    const targetProg = near ? this.playerProgress(near.player, e.progress) : wrap01(e.progress + 0.01);
    const dp = wrapDelta(targetProg - e.progress);
    e.progress = wrap01(e.progress + dp * Math.min(1, dt * 0.7));
    const desiredLat = Math.sin(this.time * 1.1 + e.phase) * this.track.width * 0.55;
    e.lateral += (desiredLat - e.lateral) * Math.min(1, dt * 1.5);
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = sample.y + 3.2 + Math.sin(this.time * 2 + e.phase) * 0.35;
    e.angle = sample.angle;
    if (e.timer <= 0) {
      const base = near ? this.playerProgress(near.player, e.progress) : e.progress;
      const dir = e.lateral >= 0 ? -1 : 1;
      e.leap = {
        u: 0,
        duration: 1.25,
        p0: base - 0.01,
        p1: base + 0.02,
        l0: dir * this.track.width * 0.72,
        l1: -dir * this.track.width * 0.72,
        height: 2.6
      };
    }
  }

  stepCharge(e, dt, players) {
    const near = this.nearestPlayer(e, players, 60);
    e.timer -= dt;
    if (e.timer <= 0) {
      if (near && near.dist < 55) {
        e.lateralTarget = clamp(near.playerLat, -this.track.width * 0.45, this.track.width * 0.45);
        e.boost = 1.7;
        e.timer = 1.2 + Math.random() * 0.8;
      } else {
        e.lateralTarget = (Math.random() < 0.5 ? -1 : 1) * this.track.width * 0.55;
        e.boost = 1;
        e.timer = 1.6 + Math.random() * 1.4;
      }
    }
    const delta = (e.lateralTarget || 0) - e.lateral;
    const moveDir = Math.sign(delta) || 1;
    const step = Math.min(Math.abs(delta), e.speed * (e.boost || 1) * dt);
    e.lateral += moveDir * step;
    if (near) {
      const dp = wrapDelta(this.playerProgress(near.player, e.progress) - e.progress);
      e.progress = wrap01(e.progress + clamp(dp, -0.04, 0.04) * Math.min(1, dt * 0.5));
    } else {
      e.progress = wrap01(e.progress + (e.dir * e.speed * 0.3 * dt) / this.length);
    }
    const sample = this.sampleAt(e.progress);
    e.sample = sample;
    e.x = sample.x + sample.nx * e.lateral;
    e.z = sample.z + sample.nz * e.lateral;
    e.y = sample.y + 0.03;
    e.angle = Math.atan2(sample.nx * moveDir, sample.nz * moveDir);
  }

  resolveHit(e, players) {
    if (e.hidden) return;
    for (const player of players) {
      if (!player || !player.car || player.finished || player.recovery) continue;
      if (player.enemyStunTime > 0) continue;
      if (player.starTime > 0 || player.shieldTime > 0) continue;
      const cd = e.cooldowns.get(player.slot) || 0;
      if (this.time < cd) continue;
      const dx = player.car.x - e.x;
      const dz = player.car.z - e.z;
      const flat = Math.hypot(dx, dz);
      const reach = e.radius + 1.7;
      if (flat > reach) continue;
      if (e.flying) {
        const carY = player.car.group.position.y;
        if (Math.abs(carY + 0.6 - e.y) > 2.4) continue;
      }
      e.cooldowns.set(player.slot, this.time + 3.2);
      const inv = 1 / Math.max(0.001, flat);
      player.enemyStunTime = Math.max(player.enemyStunTime || 0, e.stunTime);
      player.enemyStunMax = e.stunTime;
      player.car.speed = 0;
      player.car.knockX += dx * inv * 3.0;
      player.car.knockZ += dz * inv * 3.0;
      this.onHit(e, player);
    }
  }

  dispose() {
    const geometries = new Set();
    const materials = new Set();
    const collect = (root) => {
      root.traverse(child => {
        if (child.geometry) geometries.add(child.geometry);
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => materials.add(m));
          else materials.add(child.material);
        }
      });
    };
    for (const e of this.enemies) {
      collect(e.group);
      this.scene.remove(e.group);
    }
    for (const hole of this.holes) {
      collect(hole.group);
      this.scene.remove(hole.group);
    }
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    this.enemies = [];
    this.holes = [];
  }
}
