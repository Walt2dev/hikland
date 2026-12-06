import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

export const GRAPHICS_KEY = 'hikland_graphics_v2';
export const PROFILE_NAMES = ['low', 'medium', 'high', 'ultra'];

export const PROFILE_LABELS = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  ultra: 'Estética (máxima)',
  custom: 'Personalizada'
};

export const DEFAULT_GRAPHICS = {
  profile: 'medium',
  resolution: 1,
  shadows: 'off',
  view: 'medium',
  renderDistance: 0,
  particles: 'medium',
  effects: 'medium',
  antialias: true,
  postprocess: false,
  outline: true,
  outlineThickness: 0.008,
  outlineColor: '#0f1a29',
  comic: false,
  clouds: true,
  vignette: 0.45,
  fpsLimit: 0,
  showFps: false,
  autoQuality: false
};

export const PROFILES = {
  low: {
    profile: 'low',
    resolution: 0.75,
    shadows: 'off',
    view: 'low',
    particles: 'low',
    effects: 'low',
    antialias: false,
    postprocess: false,
    outline: false
  },
  medium: {
    profile: 'medium',
    resolution: 1,
    shadows: 'medium',
    view: 'medium',
    particles: 'medium',
    effects: 'medium',
    antialias: true,
    postprocess: false,
    outline: false
  },
  high: {
    profile: 'high',
    resolution: 1,
    shadows: 'high',
    view: 'high',
    particles: 'high',
    effects: 'high',
    antialias: true,
    postprocess: true,
    outline: false
  },
  ultra: {
    profile: 'ultra',
    resolution: 1,
    shadows: 'high',
    view: 'high',
    particles: 'high',
    effects: 'high',
    antialias: true,
    postprocess: true,
    outline: true
  }
};

const VIEWS = {
  low: { viewRadius: 2, fogNear: 65, fogFar: 270, cameraFar: 430 },
  medium: { viewRadius: 3, fogNear: 90, fogFar: 410, cameraFar: 680 },
  high: { viewRadius: 4, fogNear: 120, fogFar: 590, cameraFar: 920 }
};

const RENDER_DISTANCE_MIN = 100;
const RENDER_DISTANCE_MAX = 1500;

const SHADOWS = {
  off: { enabled: false, size: 0, type: THREE.BasicShadowMap },
  low: { enabled: true, size: 512, type: THREE.BasicShadowMap },
  medium: { enabled: true, size: 1024, type: THREE.PCFShadowMap },
  high: { enabled: true, size: 2048, type: THREE.PCFSoftShadowMap }
};

const PARTICLES = { off: 0, low: 30, medium: 70, high: 120 };

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#0f1a29'));
  if (!m) return [0.06, 0.10, 0.16];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function normalizeGraphics(input = {}) {
  const base = { ...DEFAULT_GRAPHICS };
  const out = { ...base, ...input };
  out.profile = PROFILE_NAMES.includes(out.profile) ? out.profile : 'custom';
  out.resolution = clampNumber(out.resolution, 0.5, 1, 1);
  out.shadows = ['off', 'low', 'medium', 'high'].includes(out.shadows) ? out.shadows : 'medium';
  out.view = ['low', 'medium', 'high'].includes(out.view) ? out.view : 'medium';
  out.renderDistance = clampNumber(out.renderDistance, 0, RENDER_DISTANCE_MAX, 0);
  out.particles = ['off', 'low', 'medium', 'high'].includes(out.particles) ? out.particles : 'medium';
  out.effects = ['low', 'medium', 'high'].includes(out.effects) ? out.effects : 'medium';
  out.antialias = !!out.antialias;
  out.postprocess = !!out.postprocess;
  out.outline = !!out.outline;
  out.outlineThickness = clampNumber(out.outlineThickness, 0.001, 0.05, 0.008);
  out.outlineColor = (typeof out.outlineColor === 'string' && /^#?[0-9a-f]{6}$/i.test(out.outlineColor)) ? out.outlineColor : '#0f1a29';
  out.comic = !!out.comic;
  out.clouds = out.clouds !== false;
  out.vignette = clampNumber(out.vignette, 0, 1, 0.45);
  out.showFps = !!out.showFps;
  out.autoQuality = !!out.autoQuality;
  out.fpsLimit = [0, 30, 60, 90, 120].includes(Number(out.fpsLimit)) ? Number(out.fpsLimit) : 0;
  return out;
}

export function loadGraphics() {
  try {
    const raw = localStorage.getItem(GRAPHICS_KEY);
    if (raw) return normalizeGraphics(JSON.parse(raw));
    const legacy = localStorage.getItem('hikland_quality');
    if (legacy === 'baja') return normalizeGraphics(PROFILES.low);
    if (legacy === 'alta') return normalizeGraphics(PROFILES.high);
  } catch (e) {
  }
  return normalizeGraphics(DEFAULT_GRAPHICS);
}

export function saveGraphics(settings) {
  try { localStorage.setItem(GRAPHICS_KEY, JSON.stringify(normalizeGraphics(settings))); } catch (e) {}
}

export function settingsForProfile(name) {
  const preset = PROFILES[name] || PROFILES.medium;
  return normalizeGraphics({ ...preset });
}

export function profileOf(settings) {
  const s = normalizeGraphics(settings);
  for (const name of PROFILE_NAMES) {
    const p = PROFILES[name];
    if (s.resolution === p.resolution
      && s.shadows === p.shadows
      && s.view === p.view
      && s.particles === p.particles
      && s.effects === p.effects
      && s.antialias === p.antialias
      && s.postprocess === p.postprocess
      && s.outline === p.outline) return name;
  }
  return 'custom';
}

export function particleBudgetFor(settings, fallback = 70) {
  const key = settings && settings.particles;
  if (key && Object.prototype.hasOwnProperty.call(PARTICLES, key)) return PARTICLES[key];
  return fallback;
}

export function viewConfigFor(settings) {
  const s = settings || {};
  const rd = Number(s.renderDistance) || 0;
  if (rd >= RENDER_DISTANCE_MIN) {
    const fogFar = Math.min(RENDER_DISTANCE_MAX, rd);
    return {
      viewRadius: Math.max(1, Math.min(6, Math.round(fogFar / 140))),
      fogNear: Math.max(30, fogFar * 0.22),
      fogFar,
      cameraFar: Math.max(fogFar + 120, fogFar * 1.6)
    };
  }
  return VIEWS[s.view] || VIEWS.medium;
}

export function shadowConfigFor(settings) {
  return SHADOWS[settings && settings.shadows] || SHADOWS.medium;
}

const PostShader = {
  uniforms: {
    tDiffuse: { value: null },
    strength: { value: 0.55 },
    tint: { value: new THREE.Color(0.96, 0.99, 1.04) }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float strength;
    uniform vec3 tint;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      float edge = smoothstep(0.82, 0.15, distance(vUv, vec2(0.5)));
      color.rgb *= mix(1.0, 0.82 + edge * 0.22, strength);
      color.rgb = mix(color.rgb, color.rgb * tint, strength * 0.45);
      color.a = 1.0;
      gl_FragColor = color;
    }
  `
};

export class GraphicsManager {
  constructor(ctx) {
    this.renderer = ctx.renderer;
    this.scene = ctx.scene;
    this.camera = ctx.camera;
    this.sun = ctx.sun;
    this.hemi = ctx.hemi;
    this.getWorld = ctx.getWorld || (() => null);
    this.getParticles = ctx.getParticles || (() => 0);
    this.settings = normalizeGraphics(ctx.settings || loadGraphics());
    this.composer = null;
    this.gradePass = null;
    this.outline = null;
    this._outlineSig = '';
    this.requiresReload = false;
    this.pressure = false;
    this.basePixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.info.autoReset = false;
  }

  ensureComposer() {
    if (this.composer) return;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.gradePass = new ShaderPass(PostShader);
    this.composer.addPass(this.gradePass);
    this.composer.setSize(innerWidth, innerHeight);
  }

  ensureOutline() {
    const s = this.settings;
    const sig = s.outlineThickness + '|' + s.outlineColor;
    if (this.outline && this._outlineSig === sig) return;
    this.outline = null;
    this._outlineSig = sig;
    this.outline = new OutlineEffect(this.renderer, {
      defaultThickness: s.outlineThickness,
      defaultColor: hexToRgb(s.outlineColor),
      defaultAlpha: 1.0
    });
  }

  apply(settings, options = {}) {
    this.settings = normalizeGraphics(settings);
    const s = this.settings;
    const contextAttrs = this.renderer.getContext().getContextAttributes();
    this.requiresReload = !!contextAttrs && contextAttrs.antialias !== s.antialias;
    this.renderer.setPixelRatio(this.basePixelRatio * s.resolution);
    this.renderer.setSize(innerWidth, innerHeight);
    const shadow = s.comic ? SHADOWS.off : (SHADOWS[s.shadows] || SHADOWS.medium);
    this.renderer.shadowMap.enabled = shadow.enabled;
    this.renderer.shadowMap.type = shadow.type;
    if (this.sun) {
      this.sun.castShadow = shadow.enabled;
      if (shadow.size) {
        this.sun.shadow.mapSize.set(shadow.size, shadow.size);
        if (this.sun.shadow.map) {
          this.sun.shadow.map.dispose();
          this.sun.shadow.map = null;
        }
      }
      this.sun.shadow.needsUpdate = true;
    }
    const view = viewConfigFor(s);
    if (this.scene && this.scene.fog) {
      this.scene.fog.near = view.fogNear;
      this.scene.fog.far = view.fogFar;
    }
    if (this.camera) {
      this.camera.far = view.cameraFar;
      this.camera.updateProjectionMatrix();
    }
    const world = this.getWorld();
    if (world && !world.isSector) {
      world.viewRadius = view.viewRadius;
      if (options.refreshWorld && world.update) world.update({ x: 0, z: 0 });
    }
    this.renderer.toneMappingExposure = s.effects === 'low' ? 0.9 : s.effects === 'high' ? 1.08 : 1.0;
    if (s.outline) this.ensureOutline();
    else this.outline = null;
    if (s.postprocess) this.ensureComposer();
    if (this.composer) {
      this.composer.setSize(innerWidth, innerHeight);
      if (this.gradePass) this.gradePass.uniforms.strength.value = s.effects === 'low' ? 0.22 : s.effects === 'high' ? 0.6 : 0.45;
    }
    this.renderer.shadowMap.needsUpdate = true;
    if (options.save !== false) saveGraphics(s);
    return this.settings;
  }

  setWorld(world) {
    this.getWorld = () => world;
    const view = viewConfigFor(this.settings);
    if (world && !world.isSector) world.viewRadius = view.viewRadius;
  }

  setPressure(on) {
    this.pressure = !!on;
  }

  render(scene = this.scene, camera = this.camera) {
    this.renderer.info.reset();
    if (this.settings.outline && !this.pressure) {
      this.ensureOutline();
      this.outline.render(scene, camera);
    } else if (this.settings.postprocess && !this.pressure) {
      this.ensureComposer();
      this.composer.render();
    } else {
      this.renderer.render(scene, camera);
    }
  }

  resize(width = innerWidth, height = innerHeight) {
    this.renderer.setPixelRatio(this.basePixelRatio * this.settings.resolution);
    this.renderer.setSize(width, height);
    if (this.composer) this.composer.setSize(width, height);
  }

  dispose() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.gradePass = null;
    }
    this.outline = null;
  }
}
