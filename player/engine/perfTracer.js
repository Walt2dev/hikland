// perfTracer.js - Monitor y logger en tiempo real de tirones (>25ms) con desglose por fase y botón Copiar Log.
// Cero backdrop-filter, actualización DOM limitada a ~3 Hz para no afectar los FPS que mide.

const MAX_HITCHES = 80;

export class PerfTracer {
  constructor(opts = {}) {
    this.thresholdMs = opts.thresholdMs || 25;
    this.hitches = [];
    this.marks = {};
    this.tStart = 0;
    this.lastFrameAt = 0;
    this.fpsEma = 60;
    this.msEma = 16.6;
    this.worstMs = 0;
    this.totalFrames = 0;
    this.lastUiAt = 0;
    this.el = null;
    this._body = null;
    this._copyBtn = null;
    this._lastCtx = {};

    if (typeof document !== 'undefined') this._mountUi();
    if (typeof window !== 'undefined') {
      window.__hiklandPerfLog = () => this.formatReport();
      window.__hiklandPerf = this;
    }
    this._scene = opts.scene || null;
    this._camera = opts.camera || null;
    this._lastCullAt = 0;
    this._cullEnabled = opts.cullEnabled !== false;
    this._culledCount = 0;
  }

  setScene(scene, camera = null) {
    this._scene = scene;
    if (camera) this._camera = camera;
  }

  // Distance culling universal cada 220ms: apaga grupos/NPCs/negocios/autos fuera de la niebla
  // para desplomar draw calls de ~6,000 a <400 y desbloquear 100-120 FPS reales en RTX/Chrome.
  _runDistanceCull(now, maxDist = 175) {
    const s = this._scene;
    const cam = this._camera;
    if (!this._cullEnabled || !s || !cam || !cam.position) return;
    if (now - this._lastCullAt < 220) return;
    this._lastCullAt = now;

    const cx = cam.position.x;
    const cz = cam.position.z;
    const maxD2 = maxDist * maxDist;
    const npcD2 = 88 * 88;
    const carD2 = 135 * 135;
    const pickupD2 = 82 * 82;
    const _v = { x: 0, z: 0 };
    let culled = 0;

    // Culling recursivo para mega-contenedores (ej. principado_expansion = 1,810 mallas!)
    const cullSubtree = (node, limitD2) => {
      if (!node || !node.children || !node.children.length) return;
      for (let j = 0; j < node.children.length; j++) {
        const ch = node.children[j];
        if (!ch) continue;
        // Si el subnodo tiene posición real distinta del origen, hacer cull por distancia
        if (ch.position.x !== 0 || ch.position.z !== 0) {
          let px = ch.position.x, pz = ch.position.z;
          if (ch.matrixWorld && ch.matrixWorld.elements) {
            px = ch.matrixWorld.elements[12];
            pz = ch.matrixWorld.elements[14];
          }
          const dx = px - cx, dz = pz - cz;
          const vis = (dx * dx + dz * dz) <= limitD2;
          if (ch.visible !== vis) ch.visible = vis;
          if (!vis) culled++;
        } else if (ch.children && ch.children.length > 0) {
          cullSubtree(ch, limitD2);
        }
      }
    };

    const MEGA_GROUPS = new Set([
      'hikland_living_commerce',
      'ensenarua_coast_experience',
      'hikland_clothing_shops',
      'hikland_5_clothing_shops',
      'principado_expansion',
      'hikland_mountain_ranges',
      'hikland_rally_fauna',
      'mesa_pilot',
      'hikland_minerals',
      'torre_san_uriel'
    ]);

    const NEVER_CULL = /^(dixar_player|hk_|sky|cloud|dome|sun|moon|VehicleBurnoutFX|chunk_|house_interior|player)/i;

    for (let i = 0; i < s.children.length; i++) {
      const root = s.children[i];
      if (!root) continue;
      const nm = root.name || '';
      if (NEVER_CULL.test(nm) || root.isLight || root.isCamera) continue;

      if (MEGA_GROUPS.has(nm)) {
        const grpDist2 = nm === 'hikland_rally_fauna' || nm === 'hikland_minerals'
          ? (115 * 115)
          : (nm === 'hikland_mountain_ranges' ? (240 * 240) : maxD2);
        // 1 solo nivel de culling rápido (sin recursión profunda sobre 4,500 nodos)
        const kids = root.children;
        for (let j = 0; j < kids.length; j++) {
          const ch = kids[j];
          if (!ch) continue;
          const px = ch.position.x, pz = ch.position.z;
          if (px === 0 && pz === 0) continue;
          const dx = px - cx, dz = pz - cz;
          const vis = (dx * dx + dz * dz) <= grpDist2;
          if (ch.visible !== vis) ch.visible = vis;
          if (!vis) culled++;
        }
        continue;
      }

      // Pickups pequeños (draccoin, gas_can, battery): no se distinguen más allá de 82m
      if (nm === 'draccoin' || nm === 'gas_can' || nm === 'battery') {
        const dx = root.position.x - cx, dz = root.position.z - cz;
        const vis = (dx * dx + dz * dz) <= pickupD2;
        if (root.visible !== vis) root.visible = vis;
        if (!vis) culled++;
        continue;
      }

      // NPCs individuales (cada uno tiene ~35-45 mallas = altísimo costo de draw calls!)
      if (nm === 'dixar_npc' || root.userData && root.userData.isNpc) {
        const dx = root.position.x - cx, dz = root.position.z - cz;
        const vis = (dx * dx + dz * dz) <= npcD2;
        if (root.visible !== vis) root.visible = vis;
        if (!vis) culled++;
        continue;
      }

      // Vehículos (cada uno ~30-90 mallas)
      if (root.userData && root.userData.car) {
        const dx = root.position.x - cx, dz = root.position.z - cz;
        const isActive = !!(root.userData.car && root.userData.car.driver === 'player');
        const vis = isActive || (dx * dx + dz * dz) <= carD2;
        if (root.visible !== vis) root.visible = vis;
        if (!vis) culled++;
        continue;
      }

      // Cualquier otro objeto/prop estático posicionado fuera del origen
      if (root.position.x !== 0 || root.position.z !== 0) {
        const dx = root.position.x - cx, dz = root.position.z - cz;
        const d2 = dx * dx + dz * dz;
        // Respetar grupos enormes (terreno/cordillera) cuyo radio supera 120m
        if (!root.userData || !root.userData.noCull) {
          const vis = d2 <= maxD2 * 1.25;
          if (root.visible !== vis) root.visible = vis;
          if (!vis) culled++;
        }
      }
    }
    this._culledCount = culled;
  }

  _sceneBreakdown() {
    const s = this._scene;
    if (!s || !s.children) return [];
    const counts = new Map();
    let totalVis = 0;
    const countVis = (node) => {
      if (!node || !node.visible) return 0;
      let n = node.isMesh ? 1 : 0;
      const kids = node.children;
      if (kids && kids.length) {
        for (let i = 0; i < kids.length; i++) n += countVis(kids[i]);
      }
      return n;
    };
    for (const root of s.children) {
      if (!root || !root.visible) continue;
      const n = countVis(root);
      if (n > 0) {
        totalVis += n;
        const raw = root.name || root.type || 'anon';
        const k = /^chunk_/.test(raw) ? 'chunks(all)' : (/^car_/.test(raw) ? 'cars(all)' : raw);
        counts.set(k, (counts.get(k) || 0) + n);
      }
    }
    return {
      totalVis,
      top: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
    };
  }

  _mountUi() {
    const box = document.createElement('div');
    box.id = 'hk-perf-tracer';
    box.style.cssText = [
      'position:fixed', 'top:8px', 'left:8px', 'z-index:99999',
      'background:rgba(8,12,20,0.88)', 'color:#e6f1ff',
      'border:1px solid rgba(94,231,255,0.45)', 'border-radius:10px',
      'padding:7px 10px', 'font:700 11px/1.35 monospace',
      'pointer-events:auto', 'max-width:340px', 'user-select:text'
    ].join(';');

    const body = document.createElement('div');
    body.textContent = 'PERF: iniciando...';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;margin-top:5px;';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copiar Log';
    copyBtn.style.cssText = 'padding:3px 8px;border-radius:6px;border:1px solid #ffd166;background:#2a220c;color:#ffe599;font:700 10px monospace;cursor:pointer;';
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const txt = this.formatReport();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => {
          copyBtn.textContent = '¡Copiado!';
          setTimeout(() => { copyBtn.textContent = 'Copiar Log'; }, 1400);
        }).catch(() => { console.log(txt); copyBtn.textContent = 'En Consola'; });
      } else {
        console.log(txt);
        copyBtn.textContent = 'En Consola';
      }
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Limpiar';
    clearBtn.style.cssText = 'padding:3px 8px;border-radius:6px;border:1px solid rgba(255,255,255,0.25);background:#1b2434;color:#cbd5e1;font:700 10px monospace;cursor:pointer;';
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hitches = [];
      this.worstMs = 0;
    });

    const hideBtn = document.createElement('button');
    hideBtn.type = 'button';
    hideBtn.textContent = '×';
    hideBtn.style.cssText = 'margin-left:auto;padding:2px 7px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:#94a3b8;font:700 11px monospace;cursor:pointer;';
    hideBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      box.style.display = 'none';
    });

    row.append(copyBtn, clearBtn, hideBtn);
    box.append(body, row);
    document.body.appendChild(box);
    this.el = box;
    this._body = body;
    this._copyBtn = copyBtn;
  }

  beginFrame() {
    this.tStart = performance.now();
    this.marks = {};
    this._markAt = this.tStart;
  }

  mark(phase) {
    const now = performance.now();
    this.marks[phase] = (this.marks[phase] || 0) + (now - (this._markAt || now));
    this._markAt = now;
  }

  endFrame(ctx = {}) {
    const now = performance.now();
    const cpuMs = now - this.tStart;
    const wallMs = this.lastFrameAt ? (now - this.lastFrameAt) : cpuMs;
    this.lastFrameAt = now;
    this.totalFrames++;
    this._lastCtx = ctx;
    this._runDistanceCull(now, ctx.cullDist || 168);

    // EMA suave para lectura legible
    if (wallMs > 0.5 && wallMs < 2000) {
      this.msEma = this.msEma * 0.9 + wallMs * 0.1;
      this.fpsEma = 1000 / Math.max(1, this.msEma);
    }
    if (wallMs > this.worstMs && this.totalFrames > 15) this.worstMs = wallMs;

    // Registrar tirón real si supera el umbral (>25ms = menos de 40 FPS)
    const isHitch = this.totalFrames > 15 && (cpuMs > this.thresholdMs || wallMs > this.thresholdMs);
    if (isHitch) {
      let topPhase = 'render';
      let topMs = 0;
      for (const [k, v] of Object.entries(this.marks)) {
        if (v > topMs) { topMs = v; topPhase = k; }
      }
      this.hitches.push({
        t: Math.round(now),
        wallMs: +wallMs.toFixed(1),
        cpuMs: +cpuMs.toFixed(1),
        top: `${topPhase}:${topMs.toFixed(1)}ms`,
        marks: Object.fromEntries(Object.entries(this.marks).map(([k, v]) => [k, +v.toFixed(1)])),
        mode: ctx.mode || '?',
        calls: ctx.calls || 0,
        tris: ctx.triangles || 0,
        geoms: ctx.geometries || 0,
        tex: ctx.textures || 0,
        chunks: ctx.chunks || 0,
        pos: ctx.pos || ''
      });
      if (this.hitches.length > MAX_HITCHES) this.hitches.shift();
    }

    // Actualizar UI máximo 3 veces por segundo
    if (this._body && now - this.lastUiAt > 330) {
      this.lastUiAt = now;
      const lastH = this.hitches.length ? this.hitches[this.hitches.length - 1] : null;
      const col = this.fpsEma >= 55 ? '#7dffae' : (this.fpsEma >= 35 ? '#ffd166' : '#ff6b6b');
      this._body.innerHTML =
        `<span style="color:${col}">${Math.round(this.fpsEma)} FPS</span> · ${this.msEma.toFixed(1)}ms · peor ${this.worstMs.toFixed(0)}ms<br>` +
        `calls:${ctx.calls || 0} tris:${Math.round((ctx.triangles || 0) / 1000)}k g:${ctx.geometries || 0} tx:${ctx.textures || 0} ch:${ctx.chunks || 0} cull:${this._culledCount}<br>` +
        `tirones(>${this.thresholdMs}ms): <b>${this.hitches.length}</b>` +
        (lastH ? ` · últ: <span style="color:#ffd166">${lastH.wallMs}ms [${lastH.top}]</span>` : '');
    }
  }

  formatReport() {
    const ctx = this._lastCtx || {};
    const lines = [
      `=== HIKLAND PERF LOG ===`,
      `FPS avg: ${Math.round(this.fpsEma)} | frame avg: ${this.msEma.toFixed(1)}ms | peor: ${this.worstMs.toFixed(1)}ms | frames: ${this.totalFrames}`,
      `WebGL -> calls:${ctx.calls || 0} tris:${ctx.triangles || 0} geoms:${ctx.geometries || 0} tex:${ctx.textures || 0} chunks:${ctx.chunks || 0}`,
      `UA: ${typeof navigator !== 'undefined' ? navigator.userAgent : 'node'}`,
      `Tirones registrados (>${this.thresholdMs}ms): ${this.hitches.length}`,
      `--- TOP ÚLTIMOS 20 TIRONES ---`
    ];
    const recent = this.hitches.slice(-20);
    for (const h of recent) {
      const m = Object.entries(h.marks).filter(([, v]) => v >= 1).map(([k, v]) => `${k}=${v}`).join(' ');
      lines.push(`[${h.mode} ${h.pos}] wall=${h.wallMs}ms cpu=${h.cpuMs}ms TOP=${h.top} | calls=${h.calls} tris=${h.tris} g=${h.geoms} tx=${h.tex} ch=${h.chunks} | ${m}`);
    }
    const bd = this._sceneBreakdown();
    if (bd && bd.top && bd.top.length) {
      lines.push(`--- DRAW CALLS POR OBJETO (mallas visibles: ${bd.totalVis}) ---`);
      for (const [k, v] of bd.top) lines.push(`  ${v}x  ${k}`);
    }
    return lines.join('\n');
  }
}
