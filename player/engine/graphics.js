import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

export const GRAPHICS_KEY = 'hikland_graphics_v3';
const LEGACY_GRAPHICS_KEY = 'hikland_graphics_v2';
export const PROFILE_NAMES = ['low', 'medium', 'high', 'ultra'];

export const PROFILE_LABELS = {
  low: 'Fluida (Baja)',
  medium: 'Equilibrada (Media)',
  high: 'Vívida (Alta)',
  ultra: 'Estética (Máxima)',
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
  outline: false,
  outlineThickness: 0.008,
  outlineColor: '#0f1a29',
  comic: false,
  flatCartoon: 'off',
  clouds: true,
  vignette: 0.35,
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
    shadows: 'off',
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
    shadows: 'medium',
    view: 'high',
    particles: 'high',
    effects: 'high',
    antialias: true,
    postprocess: false,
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

// Visibilidad reducida para mejorar el rendimiento y la estabilidad de FPS
const VIEWS = {
  low: { viewRadius: 1, fogNear: 36, fogFar: 130, cameraFar: 190 },
  medium: { viewRadius: 2, fogNear: 52, fogFar: 185, cameraFar: 270 },
  high: { viewRadius: 3, fogNear: 72, fogFar: 255, cameraFar: 380 }
};

const DENSITIES = {
  low: {
    vegetationDensity: 0.35,
    vegetationCullDist: 52,
    treeLodDistance: 64,
    wildlifeCap: 3,
    maxWindowsPerChunk: 90,
    buildBudgetMs: 2.2,
    maxPixelRatio: 1.0
  },
  medium: {
    vegetationDensity: 0.58,
    vegetationCullDist: 78,
    treeLodDistance: 96,
    wildlifeCap: 6,
    maxWindowsPerChunk: 160,
    buildBudgetMs: 2.8,
    maxPixelRatio: 1.15
  },
  high: {
    vegetationDensity: 0.80,
    vegetationCullDist: 108,
    treeLodDistance: 132,
    wildlifeCap: 9,
    maxWindowsPerChunk: 260,
    buildBudgetMs: 3.4,
    maxPixelRatio: 1.35
  }
};

const RENDER_DISTANCE_MIN = 100;
const RENDER_DISTANCE_MAX = 1200;

const SHADOWS = {
  off: { enabled: false, size: 0, type: THREE.BasicShadowMap },
  low: { enabled: true, size: 512, type: THREE.BasicShadowMap },
  medium: { enabled: true, size: 1024, type: THREE.PCFShadowMap },
  high: { enabled: true, size: 1536, type: THREE.PCFSoftShadowMap }
};

const PARTICLES = { off: 0, low: 24, medium: 56, high: 96 };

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
  out.shadows = ['off', 'low', 'medium', 'high'].includes(out.shadows) ? out.shadows : 'off';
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
  out.vignette = clampNumber(out.vignette, 0, 1, 0.35);
  out.showFps = !!out.showFps;
  out.autoQuality = out.autoQuality === true;
  out.fpsLimit = [0, 30, 60, 90, 120].includes(Number(out.fpsLimit)) ? Number(out.fpsLimit) : 0;
  return out;
}

export function loadGraphics() {
  try {
    const raw = localStorage.getItem(GRAPHICS_KEY);
    if (raw) return normalizeGraphics(JSON.parse(raw));
    const prevRaw = localStorage.getItem(LEGACY_GRAPHICS_KEY);
    if (prevRaw) {
      const prev = JSON.parse(prevRaw);
      // Migrar preferencias del usuario sin arrastrar outline/sombras pesadas por defecto
      return normalizeGraphics({
        ...DEFAULT_GRAPHICS,
        showFps: !!prev.showFps,
        fpsLimit: Number(prev.fpsLimit) || 0,
        clouds: prev.clouds !== false
      });
    }
    const legacy = localStorage.getItem('hikland_quality');
    if (legacy === 'baja') return normalizeGraphics(PROFILES.low);
    if (legacy === 'alta') return normalizeGraphics(PROFILES.high);
  } catch (e) { /* noop */ }
  return normalizeGraphics(DEFAULT_GRAPHICS);
}

export function saveGraphics(settings) {
  try { localStorage.setItem(GRAPHICS_KEY, JSON.stringify(normalizeGraphics(settings))); } catch (e) { /* noop */ }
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

export function particleBudgetFor(settings, fallback = 56) {
  const key = settings && settings.particles;
  if (key && Object.prototype.hasOwnProperty.call(PARTICLES, key)) return PARTICLES[key];
  return fallback;
}

export function densityConfigFor(settings) {
  const key = (settings && settings.effects) || (settings && settings.view) || 'medium';
  return DENSITIES[key] || DENSITIES.medium;
}

export function viewConfigFor(settings) {
  const s = settings || {};
  const rd = Number(s.renderDistance) || 0;
  if (rd >= RENDER_DISTANCE_MIN) {
    const fogFar = Math.min(RENDER_DISTANCE_MAX, rd);
    return {
      viewRadius: Math.max(1, Math.min(5, Math.round(fogFar / 115))),
      fogNear: Math.max(30, fogFar * 0.24),
      fogFar,
      cameraFar: Math.max(fogFar + 95, fogFar * 1.45)
    };
  }
  return VIEWS[s.view] || VIEWS.medium;
}

export function shadowConfigFor(settings) {
  return SHADOWS[settings && settings.shadows] || SHADOWS.off;
}

const PostShader = {
  uniforms: {
    tDiffuse: { value: null },
    strength: { value: 0.45 },
    tint: { value: new THREE.Color(0.97, 1.0, 1.03) }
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
      float edge = smoothstep(0.84, 0.16, distance(vUv, vec2(0.5)));
      color.rgb *= mix(1.0, 0.85 + edge * 0.19, strength);
      color.rgb = mix(color.rgb, color.rgb * tint, strength * 0.4);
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
    this._aqWallEma = 16.6;
    this._aqCpuEma = 4;
    this._aqLastStepAt = 0;
    this._aqBaseRes = this.settings.resolution || 1;
    this.renderer.info.autoReset = false;
  }

  effectivePixelRatio(settings = this.settings) {
    const d = densityConfigFor(settings);
    const dpr = Math.min(window.devicePixelRatio || 1, d.maxPixelRatio || 1.25);
    return Math.max(0.5, dpr * (settings.resolution || 1));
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
    this.renderer.setPixelRatio(this.effectivePixelRatio(s));
    this.renderer.setSize(innerWidth, innerHeight);

    const shadow = s.comic ? SHADOWS.off : (SHADOWS[s.shadows] || SHADOWS.off);
    this.renderer.shadowMap.enabled = shadow.enabled;
    this.renderer.shadowMap.autoUpdate = shadow.enabled;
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
      this.sun.shadow.needsUpdate = shadow.enabled;
    }

    const view = viewConfigFor(s);
    const density = densityConfigFor(s);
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
      if (typeof world.setPerformanceConfig === 'function') {
        world.setPerformanceConfig(density);
      }
      if (options.refreshWorld && world.update) world.update({ x: 0, z: 0 });
    }
    this.renderer.toneMappingExposure = s.effects === 'low' ? 0.96 : s.effects === 'high' ? 1.06 : 1.02;

    if (s.outline) this.ensureOutline();
    else this.outline = null;
    if (s.postprocess) {
      this.ensureComposer();
      this.composer.setSize(innerWidth, innerHeight);
      if (this.gradePass) this.gradePass.uniforms.strength.value = s.effects === 'low' ? 0.22 : s.effects === 'high' ? 0.55 : 0.42;
    } else if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.gradePass = null;
    }

    this.renderer.shadowMap.needsUpdate = shadow.enabled;
    if (options.save !== false) saveGraphics(s);
    return this.settings;
  }

  setWorld(world) {
    this.getWorld = () => world;
    const view = viewConfigFor(this.settings);
    const density = densityConfigFor(this.settings);
    if (world && !world.isSector) {
      world.viewRadius = view.viewRadius;
      if (typeof world.setPerformanceConfig === 'function') world.setPerformanceConfig(density);
    }
  }

  setPressure(on) {
    this.pressure = !!on;
  }

  // Ajuste gradual de resolución interna con histéresis (no oculta cuellos de botella de CPU).
  // El HUD HTML permanece nítido e independiente del pixelRatio del canvas 3D.
  updateAutoQuality(wallMs, cpuMs, now = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
    if (!this.settings.autoQuality || !Number.isFinite(wallMs) || wallMs <= 0 || wallMs > 1000) return false;
    const cpu = Number.isFinite(cpuMs) && cpuMs >= 0 ? cpuMs : 0;
    this._aqWallEma = this._aqWallEma * 0.92 + wallMs * 0.08;
    this._aqCpuEma = this._aqCpuEma * 0.92 + cpu * 0.08;
    if (now - this._aqLastStepAt < 2500) return false;

    const cpuBound = this._aqCpuEma > 14 && this._aqCpuEma > this._aqWallEma * 0.72;
    const curRes = this.settings.resolution || 1;
    let nextRes = curRes;

    if (this._aqWallEma > 24.5 && !cpuBound && curRes > 0.65) {
      nextRes = Math.max(0.65, Math.round((curRes - 0.1) * 100) / 100);
    } else if (this._aqWallEma < 13.5 && curRes < this._aqBaseRes) {
      nextRes = Math.min(this._aqBaseRes, Math.round((curRes + 0.05) * 100) / 100);
    }

    if (nextRes !== curRes) {
      this._aqLastStepAt = now;
      this.settings.resolution = nextRes;
      this.renderer.setPixelRatio(this.effectivePixelRatio(this.settings));
      return true;
    }
    return false;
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
    this.renderer.setPixelRatio(this.effectivePixelRatio(this.settings));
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
