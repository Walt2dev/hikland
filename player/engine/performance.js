export class PerformanceMonitor {
  constructor(renderer, options = {}) {
    this.renderer = renderer;
    this.getParticles = options.getParticles || (() => 0);
    this.visible = false;
    this.samples = [];
    this.fps = 0;
    this.avgFps = 0;
    this.renderMs = 0;
    this.avgRenderMs = 0;
    this.lastFrame = 0;
    this.frames = 0;
    this.accum = 0;
    this.lastDom = 0;
    this.element = null;
    this.lowFpsTime = 0;
    this.highFpsTime = 0;
  }

  ensureElement() {
    if (this.element) return this.element;
    const el = document.createElement('div');
    el.id = 'perf-monitor';
    el.innerHTML = '<b>FPS</b> <span data-fps>--</span><span data-avg>--</span><span data-ms>--</span><span data-calls>--</span><span data-tris>--</span><span data-particles>--</span>';
    document.body.appendChild(el);
    this.element = el;
    return el;
  }

  setVisible(visible) {
    this.visible = !!visible;
    if (this.visible) this.ensureElement();
    if (this.element) this.element.classList.toggle('show', this.visible);
  }

  frame(now) {
    if (!now) now = performance.now();
    if (this.lastFrame) {
      const dt = now - this.lastFrame;
      this.accum += dt;
      this.frames++;
      this.samples.push(dt);
      if (this.samples.length > 90) this.samples.shift();
    }
    this.lastFrame = now;
    if (this.accum >= 500) {
      this.fps = Math.round((this.frames * 1000) / this.accum);
      const sum = this.samples.reduce((a, b) => a + b, 0);
      this.avgFps = this.samples.length ? Math.round((this.samples.length * 1000) / sum) : this.fps;
      this.accum = 0;
      this.frames = 0;
    }
    if (this.visible && now - this.lastDom > 220) {
      this.lastDom = now;
      this.renderDom();
    }
    return this.fps;
  }

  markRender(ms) {
    this.renderMs = ms;
    this.avgRenderMs = this.avgRenderMs ? this.avgRenderMs * 0.9 + ms * 0.1 : ms;
  }

  renderDom() {
    const el = this.ensureElement();
    const info = this.renderer && this.renderer.info ? this.renderer.info.render : null;
    const fill = (key, value) => {
      const node = el.querySelector('[data-' + key + ']');
      if (node) node.textContent = value;
    };
    fill('fps', this.fps + ' fps');
    fill('avg', 'prom ' + this.avgFps);
    fill('ms', this.avgRenderMs.toFixed(1) + ' ms');
    fill('calls', 'calls ' + (info ? info.calls : 0));
    fill('tris', 'tris ' + (info ? info.triangles : 0));
    fill('particles', 'fx ' + this.getParticles());
  }

  shouldLowerQuality(threshold = 34, seconds = 4) {
    const now = performance.now();
    if (this.avgFps > threshold) {
      this.lowFpsTime = 0;
      return false;
    }
    if (!this.lowFpsTime) this.lowFpsTime = now;
    return now - this.lowFpsTime > seconds * 1000;
  }

  shouldRaiseQuality(threshold = 56, seconds = 8) {
    const now = performance.now();
    if (this.avgFps < threshold) {
      this.highFpsTime = 0;
      return false;
    }
    if (!this.highFpsTime) this.highFpsTime = now;
    return now - this.highFpsTime > seconds * 1000;
  }

  resetStability() {
    this.lowFpsTime = 0;
    this.highFpsTime = 0;
  }

  dispose() {
    if (this.element && this.element.parentNode) this.element.parentNode.removeChild(this.element);
    this.element = null;
  }
}
