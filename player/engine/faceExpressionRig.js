const EPS = 1e-4;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const finite = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const norm = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const CHANNEL_ALIASES = {
  smile: ['mouthsmileleft', 'mouthsmileright', 'mouthsmile', 'smileleft', 'smileright', 'smile'],
  smileleft: ['mouthsmileleft', 'mouthsmile_l', 'smileleft', 'smile_l'],
  smileright: ['mouthsmileright', 'mouthsmile_r', 'smileright', 'smile_r'],
  frown: ['mouthfrownleft', 'mouthfrownright', 'mouthfrown', 'frownleft', 'frownright', 'frown'],
  frownleft: ['mouthfrownleft', 'mouthfrown_l', 'frownleft', 'frown_l'],
  frownright: ['mouthfrownright', 'mouthfrown_r', 'frownright', 'frown_r'],
  jawopen: ['jawopen', 'jaw_open', 'mouthopen', 'mouth_open', 'viseme_aa', 'visemeaa'],
  mouthopen: ['jawopen', 'jaw_open', 'mouthopen', 'mouth_open', 'viseme_aa', 'visemeaa'],
  mouthfunnel: ['mouthfunnel', 'mouth_funnel', 'funnel'],
  mouthpucker: ['mouthpucker', 'mouth_pucker', 'pucker'],
  mouthshrugupper: ['mouthshrugupper', 'mouth_shrug_upper', 'shrugupper'],
  mouthpress: ['mouthpressleft', 'mouthpressright', 'mouthpress', 'mouth_press'],
  tongueout: ['tongueout', 'tongue_out', 'tongue'],
  browup: ['browouterupleft', 'browouterupright', 'browup', 'brow_up', 'browraise', 'brow_raise'],
  browdown: ['browdownleft', 'browdownright', 'browdown', 'brow_down'],
  browdownleft: ['browdownleft', 'browdown_l', 'brow_down_l'],
  browdownright: ['browdownright', 'browdown_r', 'brow_down_r'],
  browinnerup: ['browinnerup', 'brow_inner_up', 'innerbrowup'],
  browouterupleft: ['browouterupleft', 'browouterup_l', 'brow_outer_up_l'],
  browouterupright: ['browouterupright', 'browouterup_r', 'brow_outer_up_r'],
  eyeblink: ['eyeblinkleft', 'eyeblinkright', 'eyeblink', 'eye_blink', 'blink'],
  eyeblinkleft: ['eyeblinkleft', 'eyeblink_l', 'eye_blink_l'],
  eyeblinkright: ['eyeblinkright', 'eyeblink_r', 'eye_blink_r'],
  eyewide: ['eyewideleft', 'eyewideright', 'eyewide', 'eye_wide'],
  eyesquint: ['eyesquintleft', 'eyesquintright', 'eyesquint', 'eye_squint', 'eyelookin'],
  cheekraise: ['cheeksquintleft', 'cheeksquintright', 'cheekraise', 'cheek_raise', 'cheeksquint'],
  cheeksquint: ['cheeksquintleft', 'cheeksquintright', 'cheeksquint'],
  nosesneer: ['nosesneerleft', 'nosesneerright', 'nosesneer', 'nose_sneer'],
  nosesneerleft: ['nosesneerleft', 'nosesneer_l'],
  nosesneerright: ['nosesneerright', 'nosesneer_r']
};

const MIRROR_CHANNELS = {
  smileleft: 'smileright',
  smileright: 'smileleft',
  frownleft: 'frownright',
  frownright: 'frownleft',
  browdownleft: 'browdownright',
  browdownright: 'browdownleft',
  browouterupleft: 'browouterupright',
  browouterupright: 'browouterupleft',
  eyeblinkleft: 'eyeblinkright',
  eyeblinkright: 'eyeblinkleft',
  nosesneerleft: 'nosesneerright',
  nosesneerright: 'nosesneerleft'
};

const DEFAULT_OPTIONS = {
  autoDetect: true,
  autoBlink: true,
  blinkDuration: 0.14,
  blinkInterval: [2.6, 5.8],
  fadeTau: 0.12,
  normalize: true,
  symmetric: true,
  jawAngle: 0.35,
  browAngle: 0.16,
  browLift: 0.012,
  browSpread: 0.008,
  eyelidAngle: 0.2,
  tongueAngle: 0.24,
  recomputeNormals: false,
  allowEmpty: false
};

export const FACE_PRESETS = {
  neutral: {},
  sonrisa: {
    mouth: { smile: 0.85, open: 0.05 },
    eyes: { squint: 0.18 },
    brows: { raise: 0.08 }
  },
  enojado: {
    mouth: { frown: 0.55, open: 0.04 },
    brows: { furrow: 0.9, raise: -0.05 },
    eyes: { squint: 0.35 },
    morphs: { noseSneer: 0.25 }
  },
  sorprendido: {
    eyes: { wide: 0.8 },
    brows: { raise: 0.7 },
    mouth: { open: 0.35 },
    morphs: { browInnerUp: 0.6 }
  },
  triste: {
    brows: { raise: 0.15, tilt: 0.35 },
    mouth: { frown: 0.45, open: 0.04 },
    eyes: { squint: 0.1 },
    morphs: { browInnerUp: 0.4 }
  },
  boca_abierta: {
    mouth: { open: 0.9, funnel: 0.15 },
    jaw: 1
  },
  hablar: {
    mouth: { open: 0.45, funnel: 0.2, pucker: 0.1 },
    jaw: 0.5
  },
  parpadeo: {
    eyes: { blink: 1 }
  }
};

function captureTransform(object) {
  const position = object && object.position;
  const rotation = object && object.rotation;
  return {
    px: finite(position && position.x),
    py: finite(position && position.y),
    pz: finite(position && position.z),
    rx: finite(rotation && rotation.x),
    ry: finite(rotation && rotation.y),
    rz: finite(rotation && rotation.z)
  };
}

function isDescendantOf(child, parent) {
  let node = child && child.parent;
  while (node) {
    if (node === parent) return true;
    node = node.parent;
  }
  return false;
}

function randomBetween(range, fallback) {
  if (Array.isArray(range) && range.length >= 2) {
    const min = finite(range[0], fallback[0]);
    const max = finite(range[1], fallback[1]);
    return min + Math.random() * Math.max(0, max - min);
  }
  return Math.max(0.2, finite(range, fallback[0]));
}

export class FaceExpressionRig {
  constructor(root, options = {}) {
    if (!root) throw new Error('FaceExpressionRig requires a root Object3D');
    this.root = root;
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.presets = { ...FACE_PRESETS, ...(options.presets || {}) };
    this.active = new Map();
    this.targets = new Map();
    this.styleSpec = null;
    this.morphMeshes = [];
    this.morphLookup = new Map();
    this._managed = new Set();
    this._channelCache = new Map();
    this._bones = {};
    this._boneBase = new Map();
    this._fiber = { left: null, right: null };
    this._fiberBase = new Map();
    this._manualBlink = null;
    this._blinkCycle = randomBetween(this.options.blinkInterval, [2.6, 5.8]);
    this._blinkClock = -randomBetween(this.options.blinkInterval, [1.2, 3.2]);
    this._needsNormals = false;
    this._lastBlink = 0;
    this.time = 0;

    if (this.options.autoDetect !== false) this._scan();
    if (this.options.bones) this.bindBones(this.options.bones);
    if (this.options.fiberBrows) this.bindFiberBrows(this.options.fiberBrows);
    if (Array.isArray(this.options.managedMorphs)) {
      for (const name of this.options.managedMorphs) this._resolve(name);
    }
    if (this.options.style) this.setStyle(this.options.style);

    this.supported = this.morphMeshes.length > 0
      || Object.keys(this._bones).length > 0
      || !!(this._fiber.left || this._fiber.right);
  }

  _scan() {
    this.root.traverse((object) => {
      if (!object) return;
      if (object.morphTargetDictionary && object.morphTargetInfluences) {
        this.morphMeshes.push(object);
        for (const [name, index] of Object.entries(object.morphTargetDictionary)) {
          if (!Number.isInteger(index) || index < 0) continue;
          const key = norm(name);
          if (!this.morphLookup.has(key)) this.morphLookup.set(key, []);
          this.morphLookup.get(key).push({ mesh: object, index });
        }
      }
      if (object.isBone) {
        this._classifyBone(object);
      } else if (object.name && !object.isSkinnedMesh) {
        const name = norm(object.name);
        if (!/(eyebrow|brow|ceja)/.test(name)) return;
        if (/(left|_l$|l$)/.test(name) && !/(right|_r$|r$)/.test(name)) {
          if (!this._fiber.left) this._fiber.left = object;
        } else if (/(right|_r$|r$)/.test(name)) {
          if (!this._fiber.right) this._fiber.right = object;
        }
      }
    });
  }

  _classifyBone(bone) {
    const name = norm(bone.name);
    if (!name) return;
    if (!this._bones.jaw && /(jaw|mandible|chin)/.test(name)) {
      this._bones.jaw = bone;
      return;
    }
    if (/(eyelid|eyelid)/.test(name)) {
      if (/(left|_l$|l$)/.test(name) && !this._bones.eyelidL) this._bones.eyelidL = bone;
      else if (/(right|_r$|r$)/.test(name) && !this._bones.eyelidR) this._bones.eyelidR = bone;
      return;
    }
    if (/(eyebrow|brow)/.test(name)) {
      if (/(left|_l$|l$)/.test(name) && !this._bones.browL) this._bones.browL = bone;
      else if (/(right|_r$|r$)/.test(name) && !this._bones.browR) this._bones.browR = bone;
      return;
    }
    if (/(tongue|lingua)/.test(name) && !this._bones.tongue) {
      this._bones.tongue = bone;
      return;
    }
    if (/(eye|eyeball)/.test(name)) {
      if (/(left|_l$|l$)/.test(name) && !this._bones.eyeL) this._bones.eyeL = bone;
      else if (/(right|_r$|r$)/.test(name) && !this._bones.eyeR) this._bones.eyeR = bone;
    }
  }

  _lookupObject(ref) {
    if (!ref) return null;
    if (typeof ref === 'string') return this.root.getObjectByName(ref) || null;
    return ref;
  }

  bindBones(map = {}) {
    for (const [slot, ref] of Object.entries(map)) {
      const object = this._lookupObject(ref);
      if (!object) continue;
      this._bones[slot] = object;
      if (!this._boneBase.has(object)) this._boneBase.set(object, captureTransform(object));
    }
    this.supported = this.morphMeshes.length > 0
      || Object.keys(this._bones).length > 0
      || !!(this._fiber.left || this._fiber.right);
    return this;
  }

  bindFiberBrows(map = {}) {
    const left = this._lookupObject(map.left);
    const right = this._lookupObject(map.right);
    if (left) {
      this._fiber.left = left;
      if (!this._fiberBase.has(left)) this._fiberBase.set(left, captureTransform(left));
    }
    if (right) {
      this._fiber.right = right;
      if (!this._fiberBase.has(right)) this._fiberBase.set(right, captureTransform(right));
    }
    this.supported = this.morphMeshes.length > 0
      || Object.keys(this._bones).length > 0
      || !!(this._fiber.left || this._fiber.right);
    return this;
  }

  definePreset(name, spec) {
    if (name) this.presets[name] = spec || {};
    return this;
  }

  setStyle(style) {
    if (!style) {
      this.styleSpec = null;
    } else if (typeof style === 'string') {
      this.styleSpec = this.presets[style] || null;
    } else {
      this.styleSpec = style;
    }
    return this;
  }

  _resolve(channel) {
    const key = norm(channel);
    if (this._channelCache.has(key)) return this._channelCache.get(key);
    const aliases = CHANNEL_ALIASES[key] || (this.morphLookup.has(key) ? [key] : []);
    const entries = [];
    const seen = new Set();
    for (const alias of aliases) {
      const list = this.morphLookup.get(norm(alias));
      if (!list) continue;
      for (const entry of list) {
        const id = entry.mesh.uuid + ':' + entry.index;
        if (seen.has(id)) continue;
        seen.add(id);
        entries.push(entry);
        this._managed.add(entry);
      }
    }
    if (!entries.length && this.morphLookup.has(key)) {
      for (const entry of this.morphLookup.get(key)) {
        entries.push(entry);
        this._managed.add(entry);
      }
    }
    this._channelCache.set(key, entries);
    return entries;
  }

  _addChannel(pose, channel, value) {
    const amount = finite(value);
    if (Math.abs(amount) < EPS) return;
    for (const entry of this._resolve(channel)) {
      pose.morphs.set(entry, (pose.morphs.get(entry) || 0) + amount);
    }
  }

  _addPair(pose, channel, mirror, value, symmetric) {
    this._addChannel(pose, channel, value);
    if (symmetric && mirror) this._addChannel(pose, mirror, value);
  }

  _accumulate(pose, spec, weight) {
    if (!spec || !Number.isFinite(weight) || weight === 0) return;
    const w = clamp01(weight);
    const symmetric = this.options.symmetric !== false && !spec.asymmetric;

    if (spec.morphs && typeof spec.morphs === 'object') {
      const keys = Object.keys(spec.morphs);
      const set = new Set(keys.map(norm));
      for (const key of keys) {
        const value = finite(spec.morphs[key]) * w;
        this._addChannel(pose, key, value);
        const mirror = MIRROR_CHANNELS[norm(key)];
        if (mirror && !set.has(mirror)) this._addChannel(pose, mirror, value);
      }
    }

    if (spec.mouth && typeof spec.mouth === 'object') {
      const m = spec.mouth;
      this._addChannel(pose, 'jawOpen', finite(m.open) * w);
      if (m.smileLeft !== undefined) {
        this._addChannel(pose, 'smileLeft', finite(m.smileLeft) * w);
        if (symmetric && m.smileRight === undefined) this._addChannel(pose, 'smileRight', finite(m.smileLeft) * w);
      }
      if (m.smileRight !== undefined) {
        this._addChannel(pose, 'smileRight', finite(m.smileRight) * w);
        if (symmetric && m.smileLeft === undefined) this._addChannel(pose, 'smileLeft', finite(m.smileRight) * w);
      }
      if (m.smile !== undefined) this._addChannel(pose, 'smile', finite(m.smile) * w);
      if (m.frown !== undefined) this._addChannel(pose, 'frown', finite(m.frown) * w);
      if (m.frownLeft !== undefined) {
        this._addChannel(pose, 'frownLeft', finite(m.frownLeft) * w);
        if (symmetric && m.frownRight === undefined) this._addChannel(pose, 'frownRight', finite(m.frownLeft) * w);
      }
      if (m.frownRight !== undefined) {
        this._addChannel(pose, 'frownRight', finite(m.frownRight) * w);
        if (symmetric && m.frownLeft === undefined) this._addChannel(pose, 'frownLeft', finite(m.frownRight) * w);
      }
      this._addChannel(pose, 'mouthFunnel', finite(m.funnel) * w);
      this._addChannel(pose, 'mouthPucker', finite(m.pucker) * w);
      this._addChannel(pose, 'mouthShrugUpper', finite(m.shrug) * w);
      this._addChannel(pose, 'mouthPress', finite(m.press) * w);
      this._addChannel(pose, 'tongueOut', finite(m.tongue) * w);
      pose.tongue += finite(m.tongue) * w;
      pose.jaw += finite(m.open) * w;
    }

    if (spec.eyes && typeof spec.eyes === 'object') {
      const e = spec.eyes;
      pose.eyes.blink += finite(e.blink) * w;
      pose.eyes.wide += finite(e.wide) * w;
      pose.eyes.squint += finite(e.squint) * w;
      pose.eyes.lookYaw += finite(e.lookYaw) * w;
      pose.eyes.lookPitch += finite(e.lookPitch) * w;
      this._addChannel(pose, 'eyeBlink', finite(e.blink) * w);
      this._addChannel(pose, 'eyeWide', finite(e.wide) * w);
      this._addChannel(pose, 'eyeSquint', finite(e.squint) * w);
    }

    if (spec.brows && typeof spec.brows === 'object') {
      const b = spec.brows;
      pose.brows.raise += finite(b.raise) * w;
      pose.brows.furrow += finite(b.furrow) * w;
      pose.brows.tilt += finite(b.tilt) * w;
      pose.brows.spread += finite(b.spread) * w;
      this._addChannel(pose, 'browUp', finite(b.raise) * w);
      this._addChannel(pose, 'browDown', finite(b.furrow) * w);
      if (b.innerUp !== undefined) this._addChannel(pose, 'browInnerUp', finite(b.innerUp) * w);
    }

    if (Number.isFinite(Number(spec.jaw))) pose.jaw += finite(spec.jaw) * w;

    if (spec.bones && typeof spec.bones === 'object') {
      const keys = Object.keys(spec.bones);
      const set = new Set(keys.map(norm));
      for (const slot of keys) {
        const value = spec.bones[slot];
        const num = finite(value);
        if (typeof value === 'number' || typeof value === 'string') {
          this._addBoneOffset(pose, slot, 'z', num * w);
        } else if (value && typeof value === 'object') {
          this._addBoneOffset(pose, slot, 'x', finite(value.rotX ?? value.x) * w);
          this._addBoneOffset(pose, slot, 'y', finite(value.rotY ?? value.y) * w);
          this._addBoneOffset(pose, slot, 'z', finite(value.rotZ ?? value.z) * w);
          this._addBoneOffset(pose, slot, 'px', finite(value.px ?? value.moveX) * w);
          this._addBoneOffset(pose, slot, 'py', finite(value.py ?? value.moveY) * w);
          this._addBoneOffset(pose, slot, 'pz', finite(value.pz ?? value.moveZ) * w);
        }
        if (symmetric && norm(slot) === 'browl' && !set.has('browr')) {
          const target = this._boneOffset(pose, 'browR');
          const source = this._boneOffset(pose, 'browL');
          target.x = source.x;
          target.y = source.y;
          target.z = -source.z;
          target.px = -source.px;
          target.py = source.py;
          target.pz = source.pz;
        }
      }
    }
  }

  _boneOffset(pose, slot) {
    if (!pose.bones[slot]) {
      pose.bones[slot] = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 };
    }
    return pose.bones[slot];
  }

  _addBoneOffset(pose, slot, key, value) {
    const amount = finite(value);
    if (Math.abs(amount) < EPS) return;
    const target = this._boneOffset(pose, slot);
    target[key] = finite(target[key]) + amount;
  }

  _buildPose() {
    const pose = {
      morphs: new Map(),
      brows: { raise: 0, furrow: 0, tilt: 0, spread: 0 },
      eyes: { blink: 0, wide: 0, squint: 0, lookYaw: 0, lookPitch: 0 },
      jaw: 0,
      tongue: 0,
      bones: {}
    };
    if (this.styleSpec) this._accumulate(pose, this.styleSpec, 1);
    for (const [name, weight] of this.active) {
      const spec = this.presets[name];
      if (spec) this._accumulate(pose, spec, weight);
    }
    pose.brows.raise = finite(pose.brows.raise);
    pose.brows.furrow = finite(pose.brows.furrow);
    pose.brows.tilt = finite(pose.brows.tilt);
    pose.brows.spread = finite(pose.brows.spread);
    pose.jaw = finite(pose.jaw);
    pose.tongue = finite(pose.tongue);
    return pose;
  }

  _computeBlink(dt) {
    if (this._manualBlink !== null) return clamp01(this._manualBlink);
    if (!this.options.autoBlink) return 0;
    this._blinkClock += dt;
    if (this._blinkClock < 0) return 0;
    if (this._blinkClock >= this._blinkCycle) {
      this._blinkClock -= this._blinkCycle;
      this._blinkCycle = randomBetween(this.options.blinkInterval, [2.6, 5.8]);
    }
    const duration = Math.max(0.05, finite(this.options.blinkDuration, 0.14));
    const t = this._blinkClock;
    return t < duration ? Math.sin((t / duration) * Math.PI) : 0;
  }

  _smoothWeights(dt) {
    const tau = Math.max(0.01, finite(this.options.fadeTau, 0.12));
    const k = 1 - Math.exp(-dt / tau);
    const names = new Set([...this.active.keys(), ...this.targets.keys()]);
    for (const name of names) {
      const target = clamp01(finite(this.targets.get(name), 0));
      let current = clamp01(finite(this.active.get(name), 0));
      current += (target - current) * k;
      if (target === 0 && Math.abs(current) < EPS) {
        this.active.delete(name);
      } else {
        this.active.set(name, clamp01(current));
      }
    }
    if (this.options.normalize !== false && this.active.size) {
      let sum = 0;
      for (const value of this.active.values()) sum += value;
      if (sum > 1) {
        for (const [name, value] of this.active) {
          this.active.set(name, clamp01(value / sum));
        }
      }
    }
  }

  _applyMorphs(pose, blink) {
    for (const entry of this._managed) {
      if (entry && entry.mesh && entry.mesh.morphTargetInfluences) {
        entry.mesh.morphTargetInfluences[entry.index] = 0;
      }
    }
    for (const [entry, value] of pose.morphs) {
      if (!entry || !entry.mesh || !entry.mesh.morphTargetInfluences) continue;
      entry.mesh.morphTargetInfluences[entry.index] = clamp01(finite(value));
    }
    if (blink > EPS) {
      for (const entry of this._resolve('eyeBlink')) {
        const arr = entry.mesh.morphTargetInfluences;
        if (!arr) continue;
        arr[entry.index] = clamp01(finite(arr[entry.index]) + blink);
      }
    }
  }

  _applyBones(pose, blink) {
    const jaw = this._bones.jaw;
    if (jaw) {
      const base = this._boneBase.get(jaw) || captureTransform(jaw);
      jaw.rotation.x = base.rx + clamp01(pose.jaw) * finite(this.options.jawAngle, 0.35);
      jaw.rotation.y = base.ry;
      jaw.rotation.z = base.rz;
    }
    const tongue = this._bones.tongue;
    if (tongue) {
      const base = this._boneBase.get(tongue) || captureTransform(tongue);
      tongue.rotation.x = base.rx + clamp01(pose.tongue) * finite(this.options.tongueAngle, 0.24);
    }
    for (const slot of ['browL', 'browR']) {
      const bone = this._bones[slot];
      if (!bone) continue;
      const base = this._boneBase.get(bone) || captureTransform(bone);
      const custom = pose.bones[slot] || {};
      const sign = slot === 'browL' ? 1 : -1;
      const raise = pose.brows.raise;
      const furrow = pose.brows.furrow;
      const tilt = pose.brows.tilt;
      const spread = pose.brows.spread;
      const rz = (furrow * 0.6 + tilt) * finite(this.options.browAngle, 0.16) * sign;
      const py = raise * finite(this.options.browLift, 0.012);
      const px = spread * finite(this.options.browSpread, 0.008) * sign;
      bone.rotation.x = base.rx + finite(custom.x, 0);
      bone.rotation.y = base.ry + finite(custom.y, 0);
      bone.rotation.z = base.rz + rz + finite(custom.z, 0);
      bone.position.x = base.px + px + finite(custom.px, 0);
      bone.position.y = base.py + py + finite(custom.py, 0);
      bone.position.z = base.pz + finite(custom.pz, 0);
    }
    for (const slot of ['eyelidL', 'eyelidR']) {
      const bone = this._bones[slot];
      if (!bone) continue;
      const base = this._boneBase.get(bone) || captureTransform(bone);
      bone.rotation.x = base.rx + clamp01(blink) * finite(this.options.eyelidAngle, 0.2);
      bone.rotation.y = base.ry;
      bone.rotation.z = base.rz;
    }
    for (const slot of ['eyeL', 'eyeR']) {
      const bone = this._bones[slot];
      if (!bone) continue;
      const base = this._boneBase.get(bone) || captureTransform(bone);
      bone.rotation.x = base.rx + finite(pose.eyes.lookPitch, 0);
      bone.rotation.y = base.ry + finite(pose.eyes.lookYaw, 0);
      bone.rotation.z = base.rz;
    }
    for (const [slot, offset] of Object.entries(pose.bones)) {
      if (slot === 'browL' || slot === 'browR') continue;
      const bone = this._bones[slot];
      if (!bone) continue;
      const base = this._boneBase.get(bone) || captureTransform(bone);
      bone.rotation.x = base.rx + finite(offset.x, 0);
      bone.rotation.y = base.ry + finite(offset.y, 0);
      bone.rotation.z = base.rz + finite(offset.z, 0);
      bone.position.x = base.px + finite(offset.px, 0);
      bone.position.y = base.py + finite(offset.py, 0);
      bone.position.z = base.pz + finite(offset.pz, 0);
    }
  }

  _applyFiberBrows(pose) {
    const browBone = this._bones.browL || this._bones.browR;
    const apply = (object, side) => {
      if (!object) return;
      if (browBone && (isDescendantOf(object, browBone) || isDescendantOf(object, this._bones.browR))) return;
      const base = this._fiberBase.get(object) || captureTransform(object);
      const sign = side === 'left' ? 1 : -1;
      const rz = (pose.brows.furrow * 0.6 + pose.brows.tilt) * finite(this.options.browAngle, 0.16) * sign;
      object.rotation.x = base.rx;
      object.rotation.y = base.ry;
      object.rotation.z = base.rz + rz;
      object.position.x = base.px + pose.brows.spread * finite(this.options.browSpread, 0.008) * sign;
      object.position.y = base.py + pose.brows.raise * finite(this.options.browLift, 0.012);
      object.position.z = base.pz;
    };
    apply(this._fiber.left, 'left');
    apply(this._fiber.right, 'right');
  }

  recomputeNormals() {
    for (const mesh of this.morphMeshes) {
      if (mesh.geometry && typeof mesh.geometry.computeVertexNormals === 'function') {
        mesh.geometry.computeVertexNormals();
        if (mesh.geometry.attributes && mesh.geometry.attributes.normal) {
          mesh.geometry.attributes.normal.needsUpdate = true;
        }
      }
    }
    this._needsNormals = false;
    return this;
  }

  update(dt) {
    const step = Math.min(0.1, Math.max(0, finite(dt, 0)));
    this.time += step;
    this._smoothWeights(step);
    const blink = this._computeBlink(step);
    this._lastBlink = blink;
    const pose = this._buildPose();
    this._applyMorphs(pose, blink);
    this._applyBones(pose, blink);
    this._applyFiberBrows(pose);
    if (this._needsNormals && this.options.recomputeNormals) this.recomputeNormals();
    return this.getState(blink);
  }

  setExpression(name, weight = 1, options = {}) {
    if (!name) return this;
    const value = clamp01(finite(weight, 0));
    if (!options.additive) this.targets.clear();
    if (value > 0) this.targets.set(name, value);
    if (options.fade !== undefined) {
      this.options.fadeTau = Math.max(0.01, finite(options.fade, this.options.fadeTau));
    }
    return this;
  }

  blendExpressions(map = {}, options = {}) {
    this.targets.clear();
    for (const [name, weight] of Object.entries(map)) {
      const value = clamp01(finite(weight, 0));
      if (value > 0) this.targets.set(name, value);
    }
    if (options.fade !== undefined) {
      this.options.fadeTau = Math.max(0.01, finite(options.fade, this.options.fadeTau));
    }
    return this;
  }

  reset(fade = this.options.fadeTau) {
    this.targets.clear();
    this._manualBlink = null;
    if (finite(fade, 0) <= 0) {
      this.active.clear();
      const pose = this._buildPose();
      this._applyMorphs(pose, 0);
      this._applyBones(pose, 0);
      this._applyFiberBrows(pose);
    } else {
      this.options.fadeTau = Math.max(0.01, finite(fade, this.options.fadeTau));
    }
    return this;
  }

  setBlink(value) {
    this._manualBlink = value === null || value === undefined ? null : clamp01(finite(value));
    return this;
  }

  clearBlink() {
    this._manualBlink = null;
    return this;
  }

  getState(blink) {
    return {
      supported: this.supported,
      active: Object.fromEntries(this.active),
      targets: Object.fromEntries(this.targets),
      blink: blink === undefined ? finite(this._lastBlink) : finite(blink),
      morphs: this.morphMeshes.length,
      bones: Object.keys(this._bones).filter((slot) => !!this._bones[slot]),
      fiberBrows: !!(this._fiber.left || this._fiber.right)
    };
  }

  dispose() {
    this.active.clear();
    this.targets.clear();
    this._managed.clear();
    this._channelCache.clear();
    this._boneBase.clear();
    this._fiberBase.clear();
    this.morphLookup.clear();
    this.morphMeshes.length = 0;
  }
}

export function createFaceExpressionRig(root, options = {}) {
  if (!root) return null;
  const rig = new FaceExpressionRig(root, options);
  if (!rig.supported && !options.allowEmpty) {
    rig.dispose();
    return null;
  }
  return rig;
}

export { CHANNEL_ALIASES, DEFAULT_OPTIONS };
