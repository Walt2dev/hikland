// resilienceLoop.js - El Bucle de Resiliencia: El Fracaso como Catalizador.
// Imprevistos dinamicos (tormenta ionosferica en cima astronomica, barrera armonica en sector Torre,
// sobrecarga del sistema) que nunca terminan el juego: recogen datos de campo para reprogramar
// el exoesqueleto o desviar energia hacia un Plan B/C.

import * as THREE from 'three';

let stylesInjected = false;

function injectResilienceStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'hikland-resilience-style';
  style.textContent = `
    .hk-res-modal {
      position: fixed; inset: 0; z-index: 1850;
      display: flex; align-items: center; justify-content: center; padding: 18px;
      background: radial-gradient(circle at 50% 35%, rgba(18, 28, 48, .88), rgba(3, 6, 12, .94));
      backdrop-filter: blur(10px);
    }
    .hk-res-modal.hidden { display: none; }
    .hk-res-panel {
      width: min(760px, 100%); max-height: 92vh; overflow-y: auto;
      border-radius: 22px; padding: 22px 24px;
      border: 1px solid rgba(94, 231, 255, .45);
      background: linear-gradient(155deg, rgba(13, 21, 36, .98), rgba(6, 10, 19, .98));
      box-shadow: 0 30px 90px rgba(0, 0, 0, .75), 0 0 42px rgba(94, 231, 255, .14);
      color: #e9eefb;
    }
    .hk-res-kicker { color: #ff9f4a; font: 800 .62rem monospace; letter-spacing: .24em; text-transform: uppercase; }
    .hk-res-panel h2 { margin: 6px 0 8px; font-size: 1.45rem; color: #fff; }
    .hk-res-sub { color: #b8cae6; font-size: .86rem; line-height: 1.55; margin-bottom: 14px; }
    .hk-res-quote {
      margin: 12px 0 16px; padding: 11px 14px; border-radius: 12px;
      border-left: 3px solid #5ee7ff; background: rgba(94, 231, 255, .07);
      color: #cfeaff; font-size: .78rem; line-height: 1.5;
    }
    .hk-res-metrics {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px;
    }
    .hk-res-metric {
      padding: 10px 12px; border-radius: 12px;
      border: 1px solid rgba(142, 172, 220, .2); background: rgba(255, 255, 255, .03);
    }
    .hk-res-metric small { display: block; color: #8fa2c4; font: 700 .56rem monospace; letter-spacing: .12em; }
    .hk-res-metric b { display: block; margin-top: 3px; color: #7dffae; font: 800 1rem monospace; }
    .hk-res-code-wrap { margin: 12px 0 16px; }
    .hk-res-code-wrap label { display: block; color: #8df4ff; font: 700 .62rem monospace; letter-spacing: .14em; margin-bottom: 6px; }
    .hk-res-code {
      width: 100%; min-height: 116px; padding: 12px; border-radius: 12px;
      border: 1px solid rgba(94, 231, 255, .35); background: rgba(2, 6, 14, .88);
      color: #9ff7c8; font: 600 .78rem/1.5 ui-monospace, Consolas, monospace;
      resize: vertical; outline: none;
    }
    .hk-res-code:focus { border-color: #7dffae; box-shadow: 0 0 0 3px rgba(125, 255, 174, .14); }
    .hk-res-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
    .hk-res-btn {
      flex: 1 1 220px; padding: 12px 16px; border-radius: 14px; cursor: pointer;
      font: 800 .74rem monospace; letter-spacing: .04em;
      border: 1px solid rgba(125, 255, 174, .55);
      background: linear-gradient(135deg, rgba(125, 255, 174, .22), rgba(94, 231, 255, .18));
      color: #e9fff4; transition: transform .12s ease, filter .12s ease;
    }
    .hk-res-btn:hover { transform: translateY(-1px); filter: brightness(1.1); }
    .hk-res-btn.alt {
      border-color: rgba(197, 139, 255, .55);
      background: rgba(197, 139, 255, .12);
      color: #ebd9ff;
    }
    @media (max-width: 640px) {
      .hk-res-metrics { grid-template-columns: 1fr; }
    }
  `;
  document.head.appendChild(style);
}

export const OBSTACLE_PROFILES = {
  tormenta_ionosferica: {
    id: 'tormenta_ionosferica',
    planId: 'plan_c',
    title: 'Tormenta Ionosférica en la Cima Astronómica',
    kicker: 'IMPREVISTO ATMOSFÉRICO · NO ES EL FIN',
    narrative: 'Una ráfaga electromagnética desalineó los sensores de tu exoesqueleto justo antes de calibrar la lente del observatorio. Sin embargo, tu intento registró la firma exacta de la tormenta.',
    lesson: 'El fracaso aquí es dato puro: puedes compilar un parche de estabilización térmica ahora mismo, o desviar tu energía hacia la Investigación Botánica (Plan B) para obtener Purificación Atmosférica.',
    recommendedPatch: {
      resilienceProfile: 'tormenta_ionosferica',
      bioPurifyRadius: 18,
      opticRefractionN: 1.78
    },
    patchSnippet: [
      '// Parche compilado con datos de la Cima Astronómica',
      'resilienceProfile = "tormenta_ionosferica";',
      'bioPurifyRadius = 18;',
      'opticRefractionN = 1.78;'
    ].join('\n')
  },
  barrera_armonica: {
    id: 'barrera_armonica',
    planId: 'plan_a',
    title: 'Barrera Armónica en el Sector de la Torre',
    kicker: 'OBSTÁCULO RESONANTE · REPROGRAMACIÓN ACTIVA',
    narrative: 'Al cruzar el perímetro de la Torre de San Uriel, una onda estacionaria bloqueó el paso de tu exoesqueleto. Durante el retroceso, tus sensores capturaron el armónico exacto de la barrera.',
    lesson: 'Reinicias con perspectiva: compila la frecuencia inversa en tu código acústico para fracturarla con Pulso Sónico (1), o desvía energía a Ilusionismo/Botánica mientras reúnes sinergia.',
    recommendedPatch: {
      resilienceProfile: 'barrera_armonica',
      acousticFreqHz: 528,
      acousticMode: 'ruptura'
    },
    patchSnippet: [
      '// Parche de contra-resonancia · Torre de San Uriel',
      'resilienceProfile = "barrera_armonica";',
      'acousticFreqHz = 528;',
      'acousticMode = "ruptura";'
    ].join('\n')
  },
  sobrecarga_termica: {
    id: 'sobrecarga_termica',
    planId: null,
    title: 'Fallo del Sistema · Reinicio con Perspectiva',
    kicker: 'BUCLE DE RESILIENCIA · CATALIZADOR',
    narrative: 'El entorno superó la tolerancia actual de tu exoesqueleto, pero la telemetría de campo sobrevivió intacta. Ninguna caída en Hikland borra lo aprendido.',
    lesson: 'Cada interrupción fortalece tu arquitectura: compila el nuevo firmware de adaptación y elige si reintentar la ruta o explorar otro hilo paralelo.',
    recommendedPatch: {
      resilienceProfile: 'adaptacion_total',
      bioConversionRate: 1.55
    },
    patchSnippet: [
      '// Firmware de recuperación adaptativa',
      'resilienceProfile = "adaptacion_total";',
      'bioConversionRate = 1.55;'
    ].join('\n')
  }
};

export class ResilienceLoopSystem {
  constructor(options = {}) {
    this.exo = options.exoskeleton || null;
    this.log = options.parallelLog || null;
    this.onReprogram = options.onReprogram || (() => {});
    this.onDivert = options.onDivert || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onClose = options.onClose || (() => {});

    this.opened = false;
    this.root = null;
    this.activeIncident = null;

    // 3D world resilience barriers (Tower harmonic dome & Observatory storm ring)
    this.scene = null;
    this.towerBarrier = null;
    this.towerBroken = false;
    this.obsStormRing = null;
    this.obsCalibrated = false;
    this.lastTriggerAt = 0;
    this.time = 0;
    this.fieldTelemetryAccum = 0;
  }

  buildWorldHazards(scene, terrain, { towerPos = { x: 172, z: 4 }, obsPos = null } = {}) {
    this.disposeWorldHazards();
    this.scene = scene;
    if (!scene || !terrain) return;

    // 1) Barrera Armonica en Torre de San Uriel
    if (towerPos) {
      const ty = terrain.heightAt(towerPos.x, towerPos.z);
      const group = new THREE.Group();
      group.position.set(towerPos.x, ty, towerPos.z);
      const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(23.5, 23.5, 11, 32, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xff9f4a,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      shell.position.y = 5.5;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(23.5, 0.22, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.6;
      group.add(shell, ring);
      scene.add(group);
      this.towerBarrier = { group, shell, ring, x: towerPos.x, z: towerPos.z, radius: 23.5 };
      if (this.exo && (this.exo.hasSynergy('acustica_astronomia') || (this.exo.state.resistances.barrera_armonica || 0) >= 0.5)) {
        // Still visible as harmonic field until player breaks it with Sonic Pulse (1), or subtle
        shell.material.color.setHex(0x7dffae);
        shell.material.opacity = 0.09;
      }
    }

    // 2) Anillo de Tormenta Ionosferica en la Cima Astronomica (Observatorio)
    if (obsPos) {
      const oy = terrain.heightAt(obsPos.x, obsPos.z);
      const group = new THREE.Group();
      group.position.set(obsPos.x, oy, obsPos.z);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(13.5, 0.18, 10, 40),
        new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 3.2;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(11, 0.12, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xc58bff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      halo.rotation.x = Math.PI / 2.2;
      halo.position.y = 6.2;
      group.add(ring, halo);
      scene.add(group);
      this.obsStormRing = { group, ring, halo, x: obsPos.x, z: obsPos.z, radius: 13.5 };
    }
  }

  disposeWorldHazards() {
    if (this.towerBarrier && this.towerBarrier.group && this.towerBarrier.group.parent) {
      this.towerBarrier.group.parent.remove(this.towerBarrier.group);
    }
    if (this.obsStormRing && this.obsStormRing.group && this.obsStormRing.group.parent) {
      this.obsStormRing.group.parent.remove(this.obsStormRing.group);
    }
    this.towerBarrier = null;
    this.obsStormRing = null;
  }

  isTowerAdapted() {
    if (!this.exo) return false;
    return this.exo.hasSynergy('acustica_astronomia')
      || (Number(this.exo.state.resistances.barrera_armonica) || 0) >= 0.5
      || this.exo.state.codeConfig.resilienceProfile === 'barrera_armonica'
      || this.exo.state.codeConfig.resilienceProfile === 'adaptacion_total';
  }

  isObservatoryAdapted() {
    if (!this.exo) return false;
    return this.exo.bioDomeActive
      || this.exo.hasSynergy('botanica_astronomia')
      || (Number(this.exo.state.resistances.tormenta_ionosferica) || 0) >= 0.5
      || this.exo.state.codeConfig.resilienceProfile === 'tormenta_ionosferica'
      || this.exo.state.codeConfig.resilienceProfile === 'adaptacion_total';
  }

  handleSonicPulseNearBarrier(player, pulseInfo = {}) {
    if (!this.towerBarrier || this.towerBroken || !player) return false;
    const d = Math.hypot(player.x - this.towerBarrier.x, player.z - this.towerBarrier.z);
    if (d > this.towerBarrier.radius + (pulseInfo.radius || 12)) return false;

    if (this.isTowerAdapted() || (pulseInfo.level || 1) >= 2) {
      this.towerBroken = true;
      this.towerBarrier.group.visible = false;
      if (this.log) {
        this.log.completeStep('plan_a', 'a2');
        this.log.completeStep('plan_a', 'a3', '¡Barrera Armónica fracturada por contra-resonancia! Acceso libre a la Torre de San Uriel.');
      }
      if (this.exo) this.exo.addKnowledge('acustica', 25, 'Contra-resonancia aplicada en Torre de San Uriel');
      return true;
    }
    // Pulse touched barrier without adaptation -> record data & trigger Resilience Loop!
    this.triggerIncident('barrera_armonica', {
      player,
      reason: 'Tu pulso sónico rebotó contra la Barrera Armónica (frecuencia desfasada).'
    });
    return false;
  }

  checkObservatoryAccess(player) {
    if (!this.obsStormRing || this.obsCalibrated) return true;
    if (this.log) this.log.completeStep('plan_c', 'c1');
    if (this.isObservatoryAdapted()) {
      this.obsCalibrated = true;
      if (this.obsStormRing) this.obsStormRing.group.visible = false;
      if (this.log) {
        this.log.completeStep('plan_c', 'c2', 'Tormenta ionosférica neutralizada. Lente lista para calibración.');
      }
      return true;
    }
    this.triggerIncident('tormenta_ionosferica', {
      player,
      reason: 'Una tormenta ionosférica interrumpió la calibración de la lente en la Cima Astronómica.'
    });
    return false;
  }

  update(dt, ctx = {}) {
    this.time += dt;
    const { player, state } = ctx;
    if (!player || this.opened) return;

    // Accumulate passive field telemetry while exploring
    if (state && (state.playerMotionSpeed || 0) > 1) {
      this.fieldTelemetryAccum += dt * 1.4;
    }

    // Animate Tower barrier
    if (this.towerBarrier && !this.towerBroken) {
      this.towerBarrier.ring.rotation.z += dt * 0.6;
      const adapted = this.isTowerAdapted();
      this.towerBarrier.shell.material.color.setHex(adapted ? 0x7dffae : 0xff9f4a);
      this.towerBarrier.shell.material.opacity = (adapted ? 0.08 : 0.16) + Math.sin(this.time * 3) * 0.03;

      const d = Math.hypot(player.x - this.towerBarrier.x, player.z - this.towerBarrier.z);
      if (d < this.towerBarrier.radius && d > this.towerBarrier.radius - 3.2 && !adapted) {
        const now = performance.now();
        if (now - this.lastTriggerAt > 12000) {
          this.lastTriggerAt = now;
          if (this.log) this.log.completeStep('plan_a', 'a2');
          // Gentle push back outside ring
          const ang = Math.atan2(player.x - this.towerBarrier.x, player.z - this.towerBarrier.z);
          player.x = this.towerBarrier.x + Math.sin(ang) * (this.towerBarrier.radius + 3.5);
          player.z = this.towerBarrier.z + Math.cos(ang) * (this.towerBarrier.radius + 3.5);
          this.triggerIncident('barrera_armonica', { player });
        }
      }
    }

    // Animate Observatory storm halo
    if (this.obsStormRing && !this.obsCalibrated) {
      this.obsStormRing.ring.rotation.z -= dt * 0.9;
      this.obsStormRing.halo.rotation.z += dt * 1.3;
      const adapted = this.isObservatoryAdapted();
      this.obsStormRing.ring.material.color.setHex(adapted ? 0x7dffae : 0x5ee7ff);
      this.obsStormRing.ring.material.opacity = adapted ? 0.2 : 0.48 + Math.sin(this.time * 4) * 0.12;
    }
  }

  ensureDom() {
    if (this.root || typeof document === 'undefined') return;
    injectResilienceStyles();
    const root = document.createElement('div');
    root.id = 'resilience-modal';
    root.className = 'hk-res-modal hidden';
    document.body.appendChild(root);
    this.root = root;
  }

  triggerIncident(obstacleId = 'sobrecarga_termica', context = {}) {
    if (this.opened) return false;
    this.ensureDom();
    const profile = OBSTACLE_PROFILES[obstacleId] || OBSTACLE_PROFILES.sobrecarga_termica;
    const harvested = Math.max(16, Math.round(18 + this.fieldTelemetryAccum));
    this.fieldTelemetryAccum = 0;

    if (profile.planId && this.log) {
      this.log.markBlocked(profile.planId, profile.title, profile.lesson);
    }

    const altPlan = this.log ? this.log.recommendedAlternative(profile.planId) : null;
    this.activeIncident = { profile, harvested, altPlan, context };
    this.opened = true;

    const fwCurrent = this.exo ? this.exo.firmwareLabel : 'v1.0';
    const nextMinor = this.exo ? (this.exo.state.firmwareMinor + 1 >= 4 ? `${this.exo.state.firmwareVersion + 1}.0` : `${this.exo.state.firmwareVersion}.${this.exo.state.firmwareMinor + 1}`) : 'v1.1';

    this.root.innerHTML = `
      <div class="hk-res-panel" role="dialog" aria-modal="true" aria-label="Bucle de Resiliencia">
        <div class="hk-res-kicker">${profile.kicker}</div>
        <h2>${profile.title}</h2>
        <p class="hk-res-sub">${context.reason || profile.narrative}</p>
        <div class="hk-res-metrics">
          <div class="hk-res-metric">
            <small>DATOS DE CAMPO RECUPERADOS</small>
            <b>+${harvested} pts</b>
          </div>
          <div class="hk-res-metric">
            <small>EXOESQUELETO ACTUAL</small>
            <b>EXO ${fwCurrent} ➔ v${nextMinor}</b>
          </div>
          <div class="hk-res-metric">
            <small>ESTADO DEL VIAJE</small>
            <b>REINICIO CON PERSPECTIVA</b>
          </div>
        </div>
        <div class="hk-res-quote"><b>Catalizador:</b> ${profile.lesson}</div>
        <div class="hk-res-code-wrap">
          <label for="hk-res-code-editor">CÓDIGO DE REPROGRAMACIÓN DEL EXOESQUELETO (EDITABLE)</label>
          <textarea id="hk-res-code-editor" class="hk-res-code" spellcheck="false">${profile.patchSnippet}</textarea>
        </div>
        <div class="hk-res-actions">
          <button type="button" class="hk-res-btn" data-res-reprogram>
            COMPILAR EXO v${nextMinor} Y REINTENTAR CON PERSPECTIVA
          </button>
          ${altPlan ? `<button type="button" class="hk-res-btn alt" data-res-divert="${altPlan.id}">
            DESVIAR ENERGÍA A ${altPlan.slot} (${altPlan.kind})
          </button>` : ''}
        </div>
      </div>
    `;
    this.root.classList.remove('hidden');
    if (document.exitPointerLock) document.exitPointerLock();

    const codeEditor = this.root.querySelector('#hk-res-code-editor');
    const reproBtn = this.root.querySelector('[data-res-reprogram]');
    if (reproBtn) {
      reproBtn.addEventListener('click', () => {
        const src = codeEditor ? codeEditor.value : profile.patchSnippet;
        if (this.exo) {
          this.exo.compileCode(src);
          this.exo.applyResilienceUpgrade({
            obstacleId: profile.id,
            fieldData: harvested,
            patch: profile.recommendedPatch,
            note: `Reprogramado tras: ${profile.title}`
          });
        }
        if (this.log) this.log.syncWithExoskeleton();
        this.close('reprogram');
        this.onReprogram({ obstacleId: profile.id, harvested });
      });
    }

    const divertBtn = this.root.querySelector('[data-res-divert]');
    if (divertBtn) {
      divertBtn.addEventListener('click', () => {
        const targetPlanId = divertBtn.dataset.resDivert;
        // Still award partial perspective data from the attempt!
        if (this.exo) {
          this.exo.state.perspectivePoints = (this.exo.state.perspectivePoints || 0) + Math.round(harvested * 0.6);
          this.exo.save();
        }
        if (this.log && targetPlanId) this.log.divertTo(targetPlanId);
        this.close('divert');
        this.onDivert({ obstacleId: profile.id, targetPlanId });
      });
    }
    return true;
  }

  close(mode = 'close') {
    if (!this.opened) return;
    this.opened = false;
    if (this.root) this.root.classList.add('hidden');
    this.activeIncident = null;
    this.onClose(mode);
  }
}
