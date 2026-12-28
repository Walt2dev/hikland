// hiklandPillars.js — Identidad central unificada de Hikland:
// "EXPLORE · DISCOVER · COMPETE"
// 1. Exploración y Fotografía (flora, fauna, aves, miradores, mascotas)
// 2. Deslizamiento por colinas (pendientes naturales, velocidad, distancia y circuitos con aros)
// 3. Guerra de bombas de arena (combate ligero por rondas en arena del desierto)
// 4. Circuitos de vehículos (Off-road en tierra/montaña y Vuelo en avioneta)
// 5. Hike: excursiones con NPC (acompañantes por senderos y miradores)
// 6. Sistema transversal único: checkpoints, cronómetro, rivales NPC, podio, insignias, medallas, logros y récords.

import * as THREE from 'three';

const PILLARS_KEY = 'hikland_pillars_v1';

export const BADGE_DEFS = [
  { id: 'explorador_naturalista', icon: '📸', name: 'Ojo Naturalista', desc: 'Registra 3 descubrimientos de flora, fauna o paisajes.' },
  { id: 'rescatista_mascotas', icon: '🐾', name: 'Corazón de Hikland', desc: 'Rescata una mascota perdida y conoce a su dueño.' },
  { id: 'excursionista_amigo', icon: '🥾', name: 'Compañero de Sendero', desc: 'Completa una excursión Hike junto a un NPC.' },
  { id: 'rey_pendiente', icon: '🛷', name: 'Rey de la Pendiente', desc: 'Completa un descenso de colina o supera los 18 m/s deslizando.' },
  { id: 'guerrero_arena', icon: '💣', name: 'Maestro de la Arena', desc: 'Gana una ronda en la Guerra de Bombas de Arena.' },
  { id: 'piloto_offroad', icon: '🚙', name: 'Piloto Todo-Terreno', desc: 'Sube al podio en el Circuito Off-Road.' },
  { id: 'as_cielos', icon: '✈️', name: 'As de los Cielos', desc: 'Completa el Circuito Aéreo en avioneta.' }
];

export const CIRCUITS = {
  slide_cerro: {
    id: 'slide_cerro',
    pillar: 'superarte',
    mode: 'slide',
    name: 'Descenso del Espinazo',
    subtitle: 'Deslizamiento por colinas · Aros dorados y velocidad',
    color: '#ffd166',
    start: { x: -45, z: -260 },
    points: [
      { x: -45, z: -260 }, { x: -34, z: -225 }, { x: -18, z: -190 },
      { x: -4, z: -155 }, { x: 12, z: -120 }, { x: 24, z: -85 }
    ],
    badgeId: 'rey_pendiente',
    reward: 60
  },
  foot_sendero: {
    id: 'foot_sendero',
    pillar: 'competir',
    mode: 'foot',
    name: 'Carrera de Montaña',
    subtitle: 'Carrera a pie · Sendero de Arua contra rivales NPC',
    color: '#6ee7b7',
    start: { x: 12, z: 18 },
    points: [
      { x: 12, z: 18 }, { x: 42, z: 34 }, { x: 76, z: 24 },
      { x: 102, z: -6 }, { x: 88, z: -42 }, { x: 52, z: -38 }
    ],
    badgeId: 'explorador_naturalista',
    reward: 55
  },
  offroad_dunas: {
    id: 'offroad_dunas',
    pillar: 'competir',
    mode: 'offroad',
    name: 'Circuito Off-Road · Tierra y Dunas',
    subtitle: 'Vehículos 4×4 · Checkpoints, cronómetro y rivales NPC',
    color: '#fb923c',
    start: { x: 18, z: -24 },
    points: [
      { x: 18, z: -24 }, { x: 72, z: -64 }, { x: 132, z: -52 },
      { x: 165, z: 14 }, { x: 120, z: 72 }, { x: 54, z: 54 }
    ],
    badgeId: 'piloto_offroad',
    reward: 85
  },
  flight_cumbres: {
    id: 'flight_cumbres',
    pillar: 'competir',
    mode: 'flight',
    name: 'Circuito Aéreo · Aros del Alba',
    subtitle: 'Avionetas · Ruta aérea delimitada y aros flotantes',
    color: '#38bdf8',
    start: { x: 34, z: -24 },
    points: [
      { x: 34, z: -24, yOff: 22 }, { x: 120, z: -90, yOff: 32 },
      { x: 240, z: -45, yOff: 38 }, { x: 270, z: 95, yOff: 34 },
      { x: 145, z: 145, yOff: 28 }, { x: 45, z: 70, yOff: 24 }
    ],
    badgeId: 'as_cielos',
    reward: 110
  },
  hike_ensenarua: {
    id: 'hike_ensenarua',
    pillar: 'hike',
    mode: 'hike',
    name: 'Hike: Mirador de Ensenarua',
    subtitle: 'Excursión con NPC · Senderos, vistas y fotografía',
    color: '#34d399',
    start: { x: 865, z: 132 },
    points: [
      { x: 865, z: 132 }, { x: 895, z: 148 }, { x: 932, z: 162 },
      { x: 966, z: 150 }, { x: 992, z: 128 }
    ],
    badgeId: 'excursionista_amigo',
    reward: 70
  },
  hike_abundancia: {
    id: 'hike_abundancia',
    pillar: 'hike',
    mode: 'hike',
    name: 'Hike: Praderas y Zoológico',
    subtitle: 'Excursión con dueño de mascota · Naturaleza y fauna',
    color: '#a78bfa',
    start: { x: 75, z: -455 },
    points: [
      { x: 75, z: -455 }, { x: 105, z: -485 }, { x: 135, z: -515 },
      { x: 145, z: -545 }
    ],
    badgeId: 'excursionista_amigo',
    reward: 75
  }
};

export const SAND_ARENA_SPEC = {
  id: 'arena_bombas',
  name: 'Guerra de Bombas de Arena',
  center: { x: -245, z: -215 },
  radius: 26,
  rounds: 3,
  rivals: 4,
  badgeId: 'guerrero_arena',
  reward: 95
};

function defaultProgress() {
  return {
    badges: [],
    medals: { gold: 0, silver: 0, bronze: 0 },
    achievements: [],
    records: {},
    photosTaken: 0,
    maxSlideSpeed: 0,
    hikesCompleted: 0,
    arenaWins: 0,
    friendships: {}
  };
}

export class HiklandPillarsSystem {
  constructor({ scene, terrain, world, getPlayer, onToast, onAwardCoins, onExitInterior, onActivityReward, getJourneyHtml }) {
    this.scene = scene;
    this.terrain = terrain;
    this.world = world;
    this.getPlayer = getPlayer;
    this.onToast = typeof onToast === 'function' ? onToast : () => {};
    this.onAwardCoins = typeof onAwardCoins === 'function' ? onAwardCoins : () => {};
    this.onExitInterior = typeof onExitInterior === 'function' ? onExitInterior : () => {};
    this.onActivityReward = typeof onActivityReward === 'function' ? onActivityReward : () => {};
    this.getJourneyHtml = typeof getJourneyHtml === 'function' ? getJourneyHtml : null;

    this.state = this._load();
    this.modalOpen = false;
    this.activeTab = 'explorar';

    // Estado de actividad activa (motor único transversal)
    this.activity = null; // { type: 'race'|'arena'|'hike', ... }
    this.group = new THREE.Group();
    this.group.name = 'hikland_pillars_runtime';
    this.scene.add(this.group);

    this.geos = [];
    this.mats = [];
    this.rings = [];
    this.rivals = [];
    this.bombs = [];
    this.puffs = [];
    this.companion = null;

    // Deslizamiento libre por colinas
    this.sliding = false;
    this.slideVelX = 0;
    this.slideVelZ = 0;
    this.slideRunDist = 0;
    this.time = 0;
    this._throwCooldown = 0;

    this._buildUI();
  }

  _load() {
    try {
      const raw = JSON.parse(localStorage.getItem(PILLARS_KEY) || '{}');
      return { ...defaultProgress(), ...(raw && typeof raw === 'object' ? raw : {}) };
    } catch {
      return defaultProgress();
    }
  }

  _save() {
    try { localStorage.setItem(PILLARS_KEY, JSON.stringify(this.state)); } catch { /* noop */ }
  }

  unlockBadge(badgeId) {
    if (!badgeId || this.state.badges.includes(badgeId)) return false;
    this.state.badges.push(badgeId);
    const def = BADGE_DEFS.find((b) => b.id === badgeId);
    this._save();
    if (def) {
      this.onToast(`${def.icon} Insignia desbloqueada: ${def.name}`, def.desc);
    }
    return true;
  }

  recordDiscovery(kind = 'especie') {
    this.state.photosTaken = (this.state.photosTaken || 0) + 1;
    if (kind === 'pet') {
      this.unlockBadge('rescatista_mascotas');
    }
    if (this.state.photosTaken >= 3) {
      this.unlockBadge('explorador_naturalista');
    }
    this._save();
  }

  // ---------- MOTOR TRANSVERSAL: LIMPIEZA DE CIRCUITOS / ARENA ----------
  clearActivity() {
    this.activity = null;
    while (this.group.children.length) this.group.remove(this.group.children[0]);
    this.rings = [];
    this.rivals = [];
    this.bombs = [];
    this.puffs = [];
    this.companion = null;
    if (this.compHudEl) this.compHudEl.classList.remove('show');
    if (this.throwBtnEl) this.throwBtnEl.style.display = 'none';
  }

  _groundY(x, z) {
    if (this.world && typeof this.world.getGround === 'function') {
      const g = this.world.getGround(x, z, 20);
      if (Number.isFinite(g)) return g;
    }
    return this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
  }

  _makeRingMesh(colorHex, radius = 3.2) {
    const geo = new THREE.TorusGeometry(radius, 0.24, 8, 22);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    this.geos.push(geo);
    this.mats.push(mat);
    const m = new THREE.Mesh(geo, mat);
    return m;
  }

  _makeRivalActor(colorHex, mode = 'foot') {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: colorHex });
    const dark = new THREE.MeshLambertMaterial({ color: 0x1f242c });
    this.mats.push(mat, dark);

    if (mode === 'offroad') {
      const bodyGeo = new THREE.BoxGeometry(1.9, 0.85, 3.4);
      const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.36, 10);
      this.geos.push(bodyGeo, wheelGeo);
      const b = new THREE.Mesh(bodyGeo, mat);
      b.position.y = 0.85;
      g.add(b);
      for (const sx of [-0.95, 0.95]) {
        for (const sz of [-1.05, 1.05]) {
          const w = new THREE.Mesh(wheelGeo, dark);
          w.rotation.z = Math.PI * 0.5;
          w.position.set(sx, 0.48, sz);
          g.add(w);
        }
      }
    } else if (mode === 'flight') {
      const fusGeo = new THREE.BoxGeometry(0.9, 0.85, 4.2);
      const wingGeo = new THREE.BoxGeometry(5.8, 0.16, 1.15);
      this.geos.push(fusGeo, wingGeo);
      g.add(new THREE.Mesh(fusGeo, mat), new THREE.Mesh(wingGeo, dark));
    } else {
      const torsoGeo = new THREE.BoxGeometry(0.62, 0.95, 0.36);
      const headGeo = new THREE.SphereGeometry(0.24, 8, 6);
      this.geos.push(torsoGeo, headGeo);
      const t = new THREE.Mesh(torsoGeo, mat);
      t.position.y = 0.95;
      const h = new THREE.Mesh(headGeo, new THREE.MeshLambertMaterial({ color: 0xf1c7a5 }));
      h.position.y = 1.65;
      g.add(t, h);
    }
    this.group.add(g);
    return g;
  }

  // ---------- INICIAR CIRCUITO / COMPETENCIA UNIFICADA ----------
  startCircuit(circuitId, { getVehicles, spawnVehicleAt } = {}) {
    const c = CIRCUITS[circuitId];
    const player = this.getPlayer();
    if (!c || !player) return;
    this.closeModal();
    this.onExitInterior();
    this.clearActivity();

    // Teletransporta al jugador al punto de salida
    const sy = this._groundY(c.start.x, c.start.z);
    const nextP = c.points[1] || c.start;
    const startYaw = Math.atan2(nextP.x - c.start.x, nextP.z - c.start.z);

    player.x = c.start.x;
    player.z = c.start.z;
    player.y = sy + (c.mode === 'flight' ? 22 : 0.4);
    player.vy = 0;
    player.yaw = startYaw;
    player.onGround = c.mode !== 'flight';

    if ((c.mode === 'offroad' || c.mode === 'flight') && typeof spawnVehicleAt === 'function') {
      spawnVehicleAt(c.mode === 'flight' ? 'avioneta' : 'atv4x4', c.start.x, c.start.z, startYaw, c.mode === 'flight' ? sy + 22 : sy + 0.4);
    }

    // Construir checkpoints compartidos
    const cpColor = new THREE.Color(c.color).getHex();
    const ringRadius = c.mode === 'flight' ? 6.5 : c.mode === 'offroad' ? 4.8 : 3.0;
    const cps = c.points.map((pt, i) => {
      const py = this._groundY(pt.x, pt.z) + (pt.yOff || (c.mode === 'slide' ? 2.1 : 2.2));
      const mesh = this._makeRingMesh(i === 0 ? 0xffffff : cpColor, ringRadius);
      mesh.position.set(pt.x, py, pt.z);
      const prev = c.points[Math.max(0, i - 1)];
      const nxt = c.points[Math.min(c.points.length - 1, i + 1)];
      mesh.rotation.y = Math.atan2(nxt.x - prev.x, nxt.z - prev.z);
      mesh.visible = i <= 2;
      this.group.add(mesh);
      return { x: pt.x, y: py, z: pt.z, radius: ringRadius + 1.8, mesh };
    });

    // Rivales NPC compartidos (3 rivales para carreras, 1 guía compañero para Hike)
    const rivalColors = [0xef4444, 0x3b82f6, 0xa855f7];
    const npcCount = c.mode === 'hike' ? 1 : 3;
    for (let i = 0; i < npcCount; i++) {
      const ox = (i - 1) * 2.4;
      const rx = c.start.x + ox;
      const rz = c.start.z - 2.0;
      const ry = this._groundY(rx, rz) + (c.mode === 'flight' ? 21 : 0);
      const mesh = this._makeRivalActor(c.mode === 'hike' ? 0x10b981 : rivalColors[i % rivalColors.length], c.mode);
      mesh.position.set(rx, ry, rz);
      const baseSpeed = c.mode === 'flight' ? (24 + i * 2.5) : c.mode === 'offroad' ? (15 + i * 1.8) : c.mode === 'slide' ? (12 + i * 1.4) : c.mode === 'hike' ? 4.4 : (7.2 + i * 0.7);
      this.rivals.push({
        name: c.mode === 'hike' ? 'Guía Excursionista' : `Rival ${i + 1}`,
        mesh, x: rx, y: ry, z: rz,
        cpIdx: 1,
        speed: baseSpeed,
        finished: false,
        finishTime: 0
      });
    }

    if (c.mode === 'slide') {
      this.sliding = true;
    }

    this.activity = {
      type: c.mode === 'hike' ? 'hike' : 'race',
      circuit: c,
      cps,
      cpIdx: 1,
      countdown: c.mode === 'hike' ? 0 : 3.2,
      elapsed: 0,
      finished: false
    };

    if (this.compHudEl) this.compHudEl.classList.add('show');
    this.onToast(c.name, c.mode === 'hike' ? 'Sigue al guía NPC por los miradores del sendero.' : '¡Prepárate! Cruza todos los aros de control.');
  }

  // ---------- INICIAR GUERRA DE BOMBAS DE ARENA (ARENA DEL DESIERTO) ----------
  startSandArena() {
    const player = this.getPlayer();
    if (!player) return;
    this.closeModal();
    this.onExitInterior();
    this.clearActivity();

    const cx = SAND_ARENA_SPEC.center.x;
    const cz = SAND_ARENA_SPEC.center.z;
    const py = this._groundY(cx, cz);
    player.x = cx;
    player.z = cz + 14;
    player.y = py + 0.4;
    player.vy = 0;
    player.yaw = Math.PI;
    player.onGround = true;

    // Aro perimetral de arena y rocas naturales de cobertura
    const ringGeo = new THREE.RingGeometry(SAND_ARENA_SPEC.radius - 0.6, SAND_ARENA_SPEC.radius, 36);
    ringGeo.rotateX(-Math.PI * 0.5);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });
    this.geos.push(ringGeo);
    this.mats.push(ringMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(cx, py + 0.28, cz);
    this.group.add(ring);

    const rockGeo = new THREE.DodecahedronGeometry(1.9, 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0xa17a52 });
    this.geos.push(rockGeo);
    this.mats.push(rockMat);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rx = cx + Math.cos(a) * 11;
      const rz = cz + Math.sin(a) * 11;
      const r = new THREE.Mesh(rockGeo, rockMat);
      r.position.set(rx, this._groundY(rx, rz) + 1.0, rz);
      this.group.add(r);
    }

    const spawnArenaRivals = () => {
      for (const r of this.rivals) { if (r.mesh && r.mesh.parent) this.group.remove(r.mesh); }
      this.rivals = [];
      const cols = [0xd946ef, 0xef4444, 0x06b6d4, 0xf97316];
      for (let i = 0; i < SAND_ARENA_SPEC.rivals; i++) {
        const a = (i / SAND_ARENA_SPEC.rivals) * Math.PI * 2;
        const rx = cx + Math.cos(a) * 14;
        const rz = cz + Math.sin(a) * 14;
        const ry = this._groundY(rx, rz);
        const mesh = this._makeRivalActor(cols[i % cols.length], 'foot');
        mesh.position.set(rx, ry, rz);
        this.rivals.push({
          name: `Contrincante ${i + 1}`,
          mesh, x: rx, y: ry, z: rz,
          vx: 0, vz: 0, hp: 3, out: false,
          aiTimer: 0.4 + Math.random() * 1.4
        });
      }
    };
    spawnArenaRivals();

    this.activity = {
      type: 'arena',
      round: 1,
      totalRounds: SAND_ARENA_SPEC.rounds,
      playerHp: 5,
      elapsed: 0,
      spawnArenaRivals
    };

    if (this.compHudEl) this.compHudEl.classList.add('show');
    if (this.throwBtnEl) this.throwBtnEl.style.display = 'inline-flex';
    this.onToast('💣 Guerra de Bombas de Arena', 'Lanza bombas [B] o botón Bombas para sacar a los NPC de la arena.');
  }

  throwSandBomb() {
    const player = this.getPlayer();
    if (!player || !this.activity || this.activity.type !== 'arena' || this._throwCooldown > 0) return;
    this._throwCooldown = 0.42;
    const yaw = player.yaw || 0;
    const bx = player.x + Math.sin(yaw) * 1.0;
    const bz = player.z + Math.cos(yaw) * 1.0;
    const by = player.y + 1.4;
    const geo = new THREE.SphereGeometry(0.28, 7, 5);
    const mat = new THREE.MeshLambertMaterial({ color: 0xf4d38c });
    this.geos.push(geo);
    this.mats.push(mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(bx, by, bz);
    this.group.add(m);
    this.bombs.push({
      owner: 'player', mesh: m,
      x: bx, y: by, z: bz,
      vx: Math.sin(yaw) * 18, vy: 6.2, vz: Math.cos(yaw) * 18
    });
  }

  _spawnSandPuff(x, y, z, color = 0xf0d599, scale = 1) {
    const geo = new THREE.IcosahedronGeometry(0.75 * scale, 0);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 });
    this.geos.push(geo);
    this.mats.push(mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + 0.4, z);
    this.group.add(m);
    this.puffs.push({ mesh: m, mat, life: 0.45, maxLife: 0.45 });
  }

  // ---------- ACTUALIZACIÓN POR FOTOGRAMA ----------
  update(dt, player, input = {}) {
    this.time += dt;
    if (this._throwCooldown > 0) this._throwCooldown = Math.max(0, this._throwCooldown - dt);

    // Nubes de polvo (para deslizamiento y bombas de arena)
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.puffs.splice(i, 1);
      } else {
        const f = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(1 + f * 2.2);
        p.mat.opacity = (1 - f) * 0.65;
      }
    }

    // Deslizamiento natural por pendientes (cuando está activo con [B] o en circuito de deslizamiento)
    if (this.sliding && player && player.onGround) {
      const hC = this._groundY(player.x, player.z);
      const hX = this._groundY(player.x + 1.0, player.z);
      const hZ = this._groundY(player.x, player.z + 1.0);
      const gx = hC - hX; // positivo si baja hacia +X
      const gz = hC - hZ; // positivo si baja hacia +Z
      const slopeMag = Math.hypot(gx, gz);
      if (slopeMag > 0.08) {
        this.slideVelX += gx * 24 * dt;
        this.slideVelZ += gz * 24 * dt;
      }
      // Empuje suave hacia la vista del jugador para controlar dirección
      const yaw = player.yaw || 0;
      this.slideVelX += Math.sin(yaw) * 4.2 * dt;
      this.slideVelZ += Math.cos(yaw) * 4.2 * dt;
      this.slideVelX *= Math.max(0, 1 - dt * 0.85);
      this.slideVelZ *= Math.max(0, 1 - dt * 0.85);

      const spd = Math.hypot(this.slideVelX, this.slideVelZ);
      if (spd > 28) {
        this.slideVelX = (this.slideVelX / spd) * 28;
        this.slideVelZ = (this.slideVelZ / spd) * 28;
      }
      player.x += this.slideVelX * dt;
      player.z += this.slideVelZ * dt;
      player.y = this._groundY(player.x, player.z);
      this.slideRunDist += spd * dt;
      if (spd > (this.state.maxSlideSpeed || 0)) {
        this.state.maxSlideSpeed = Number(spd.toFixed(1));
        if (spd >= 18) this.unlockBadge('rey_pendiente');
        this._save();
      }
      if (Math.random() < 0.35 && spd > 4) {
        this._spawnSandPuff(player.x, player.y, player.z, 0xe8d9b8, 0.55);
      }
    }

    if (!this.activity || !player) return;

    // 1) MOTOR DE CARRERAS / DESLIZAMIENTO / VUELO / EXCURSIÓN HIKE
    if (this.activity.type === 'race' || this.activity.type === 'hike') {
      const act = this.activity;
      if (act.countdown > 0) {
        act.countdown = Math.max(0, act.countdown - dt);
        if (this.compHudTextEl) {
          this.compHudTextEl.textContent = `${act.circuit.name} · Salida en ${Math.ceil(act.countdown)}...`;
        }
        return;
      }
      act.elapsed += dt;

      // Avance de rivales NPC por los checkpoints
      for (const r of this.rivals) {
        if (r.finished) continue;
        const tgt = act.cps[r.cpIdx];
        if (!tgt) { r.finished = true; r.finishTime = act.elapsed; continue; }
        const dx = tgt.x - r.x;
        const dz = tgt.z - r.z;
        const dy = tgt.y - r.y;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.6) {
          r.cpIdx += 1;
          if (r.cpIdx >= act.cps.length) { r.finished = true; r.finishTime = act.elapsed; }
        } else {
          // Si es Hike, el guía espera si el jugador se queda muy atrás
          const distP = Math.hypot(player.x - r.x, player.z - r.z);
          const pace = (act.type === 'hike' && distP > 14) ? 0.2 : 1.0;
          r.x += (dx / dist) * r.speed * pace * dt;
          r.z += (dz / dist) * r.speed * pace * dt;
          r.y = act.circuit.mode === 'flight' ? (r.y + Math.sign(dy) * Math.min(Math.abs(dy), 12 * dt)) : this._groundY(r.x, r.z);
          r.mesh.position.set(r.x, r.y, r.z);
          r.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }

      // Checkpoints del jugador
      const curCp = act.cps[act.cpIdx];
      if (curCp) {
        const dPlayer = act.circuit.mode === 'flight'
          ? Math.hypot(player.x - curCp.x, player.y - curCp.y, player.z - curCp.z)
          : Math.hypot(player.x - curCp.x, player.z - curCp.z);
        if (dPlayer <= curCp.radius) {
          curCp.mesh.visible = false;
          act.cpIdx += 1;
          if (act.cps[act.cpIdx]) act.cps[act.cpIdx].mesh.visible = true;
          if (act.cps[act.cpIdx + 1]) act.cps[act.cpIdx + 1].mesh.visible = true;
          this._spawnSandPuff(curCp.x, curCp.y, curCp.z, 0xfacc15, 1.3);

          if (act.cpIdx >= act.cps.length) {
            this._finishRace(act);
            return;
          }
        }
      }

      // Ranking en tiempo real
      const finishedAhead = this.rivals.filter((r) => r.finished).length;
      const ahead = this.rivals.filter((r) => !r.finished && r.cpIdx > act.cpIdx).length;
      const pos = 1 + finishedAhead + ahead;
      if (this.compHudTextEl) {
        this.compHudTextEl.textContent = act.type === 'hike'
          ? `🥾 ${act.circuit.name} · Mirador ${act.cpIdx}/${act.cps.length - 1} · ${act.elapsed.toFixed(1)}s`
          : `🏁 Posición ${pos}.º/${this.rivals.length + 1} · Aro ${act.cpIdx}/${act.cps.length - 1} · ${act.elapsed.toFixed(1)}s`;
      }
    }

    // 2) GUERRA DE BOMBAS DE ARENA
    if (this.activity.type === 'arena') {
      const act = this.activity;
      act.elapsed += dt;
      const c = SAND_ARENA_SPEC.center;

      // Actualizar proyectiles parabólicos
      for (let i = this.bombs.length - 1; i >= 0; i--) {
        const b = this.bombs[i];
        b.vy -= 18 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.mesh.position.set(b.x, b.y, b.z);
        const gy = this._groundY(b.x, b.z);
        if (b.y <= gy + 0.2) {
          this._spawnSandPuff(b.x, gy, b.z, 0xe8c47a, 2.2);
          // Empuje en área sobre rivales y jugador
          for (const r of this.rivals) {
            if (r.out) continue;
            const d = Math.hypot(r.x - b.x, r.z - b.z);
            if (d < 4.5) {
              const push = (4.5 - d) * 4.2;
              const ang = Math.atan2(r.x - b.x, r.z - b.z);
              r.vx += Math.sin(ang) * push;
              r.vz += Math.cos(ang) * push;
              r.hp -= 1;
            }
          }
          if (b.owner !== 'player') {
            const dp = Math.hypot(player.x - b.x, player.z - b.z);
            if (dp < 3.6) act.playerHp = Math.max(0, act.playerHp - 1);
          }
          if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
          this.bombs.splice(i, 1);
        }
      }

      // IA ligera de los rivales NPC en la arena
      let aliveCount = 0;
      for (const r of this.rivals) {
        if (r.out) continue;
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        r.vx *= Math.max(0, 1 - dt * 3.5);
        r.vz *= Math.max(0, 1 - dt * 3.5);

        const distCenter = Math.hypot(r.x - c.x, r.z - c.z);
        if (distCenter > SAND_ARENA_SPEC.radius || r.hp <= 0) {
          r.out = true;
          r.mesh.visible = false;
          this._spawnSandPuff(r.x, r.y, r.z, 0xfde047, 1.8);
          continue;
        }
        aliveCount += 1;

        // Moverse hacia el centro / rodear al jugador
        const angToCenter = Math.atan2(c.x - r.x, c.z - r.z);
        r.x += Math.sin(angToCenter + Math.sin(this.time + r.aiTimer) * 0.9) * 3.2 * dt;
        r.z += Math.cos(angToCenter + Math.sin(this.time + r.aiTimer) * 0.9) * 3.2 * dt;
        r.y = this._groundY(r.x, r.z);
        r.mesh.position.set(r.x, r.y, r.z);
        r.mesh.rotation.y = Math.atan2(player.x - r.x, player.z - r.z);

        r.aiTimer -= dt;
        if (r.aiTimer <= 0) {
          r.aiTimer = 2.0 + Math.random() * 2.2;
          const dP = Math.hypot(player.x - r.x, player.z - r.z);
          if (dP < 24) {
            const ang = Math.atan2(player.x - r.x, player.z - r.z);
            const geo = new THREE.SphereGeometry(0.25, 6, 4);
            const mat = new THREE.MeshLambertMaterial({ color: 0xe6a15c });
            this.geos.push(geo);
            this.mats.push(mat);
            const m = new THREE.Mesh(geo, mat);
            m.position.set(r.x, r.y + 1.3, r.z);
            this.group.add(m);
            this.bombs.push({ owner: 'npc', mesh: m, x: r.x, y: r.y + 1.3, z: r.z, vx: Math.sin(ang) * 14, vy: 5.5, vz: Math.cos(ang) * 14 });
          }
        }
      }

      if (this.compHudTextEl) {
        this.compHudTextEl.textContent = `💣 Ronda ${act.round}/${act.totalRounds} · Rivales en pie: ${aliveCount} · Vida: ${act.playerHp}`;
      }

      if (aliveCount === 0) {
        if (act.round < act.totalRounds) {
          act.round += 1;
          act.playerHp = 5;
          act.spawnArenaRivals();
          this.onToast(`¡Ronda ${act.round - 1} ganada!`, `Comienza la Ronda ${act.round} de ${act.totalRounds}.`);
        } else {
          this.state.arenaWins = (this.state.arenaWins || 0) + 1;
          this.state.medals.gold += 1;
          this.unlockBadge(SAND_ARENA_SPEC.badgeId);
          this.onAwardCoins(SAND_ARENA_SPEC.reward);
          this.onActivityReward(SAND_ARENA_SPEC.id);
          this._save();
          this.clearActivity();
          this._showPodiumModal('🏆 ¡Campeón de Bombas de Arena!', [
            { pos: 1, name: 'Tú (Explorador)', time: `${act.elapsed.toFixed(1)}s` },
            { pos: 2, name: 'Contrincante 1', time: 'Eliminado' },
            { pos: 3, name: 'Contrincante 2', time: 'Eliminado' }
          ], `+${SAND_ARENA_SPEC.reward} DracCoins · Medalla de Oro y Trofeo de Arena`);
        }
      } else if (act.playerHp <= 0) {
        this.clearActivity();
        this.onToast('Fin de la batalla', '¡Buena partida! Puedes volver a intentarlo desde Competencias.');
      }
    }
  }

  _finishRace(act) {
    const c = act.circuit;
    const finishedAhead = this.rivals.filter((r) => r.finished).length;
    const place = 1 + finishedAhead;
    const timeStr = act.elapsed.toFixed(2) + 's';
    const prevRec = this.state.records[c.id];
    const isRecord = !prevRec || act.elapsed < prevRec;
    if (isRecord) this.state.records[c.id] = Number(act.elapsed.toFixed(2));

    if (act.type === 'hike') {
      this.state.hikesCompleted = (this.state.hikesCompleted || 0) + 1;
      this.unlockBadge(c.badgeId);
      this.onAwardCoins(c.reward);
      this.onActivityReward(c.id);
      this._save();
      this.clearActivity();
      this._showPodiumModal(`🥾 Excursión Completada · ${c.name}`, [
        { pos: 1, name: 'Tú + Guía Excursionista', time: timeStr }
      ], `+${c.reward} DracCoins · Insignia de Excursionismo y Amistad${isRecord ? ' · ¡Nuevo Récord!' : ''}`);
      return;
    }

    if (place === 1) this.state.medals.gold += 1;
    else if (place === 2) this.state.medals.silver += 1;
    else if (place === 3) this.state.medals.bronze += 1;

    this.unlockBadge(c.badgeId);
    const bonus = place === 1 ? c.reward : Math.round(c.reward * 0.65);
    this.onAwardCoins(bonus);
    this.onActivityReward(c.id);
    this._save();

    const standings = [
      { pos: place, name: 'Tú (Explorador)', time: timeStr, me: true },
      ...this.rivals.map((r, i) => ({
        pos: r.finished ? 1 + i : place + 1 + i,
        name: r.name,
        time: r.finished ? r.finishTime.toFixed(2) + 's' : 'En ruta'
      }))
    ].sort((a, b) => a.pos - b.pos).slice(0, 3);

    this.clearActivity();
    this._showPodiumModal(
      `🏆 Podio · ${c.name}`,
      standings,
      `+${bonus} DracCoins${isRecord ? ' · ★ ¡Nuevo récord personal!' : ''}`
    );
  }

  toggleSlide(player) {
    this.sliding = !this.sliding;
    if (!this.sliding) {
      this.slideVelX = 0;
      this.slideVelZ = 0;
    } else if (player) {
      const yaw = player.yaw || 0;
      this.slideVelX = Math.sin(yaw) * 6;
      this.slideVelZ = Math.cos(yaw) * 6;
      this.onToast('🛷 Deslizamiento activo', 'Busca una pendiente natural para ganar velocidad y distancia.');
    }
    return this.sliding;
  }

  // ---------- INTERFAZ UNIFICADA DE 3 PILARES ("EXPLORE · DISCOVER · COMPETE") ----------
  _buildUI() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hk-pillars-style')) {
      const st = document.createElement('style');
      st.id = 'hk-pillars-style';
      st.textContent = `
        #hk-comp-hud {
          position: fixed; top: 58px; left: 50%; transform: translateX(-50%);
          z-index: 335; display: none; align-items: center; gap: 10px;
          padding: 7px 14px; border-radius: 999px;
          border: 2px solid #f5d073; background: rgba(16, 20, 30, 0.9);
          color: #f8fafc; font: 700 .78rem 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 8px 24px rgba(0,0,0,0.52);
        }
        #hk-comp-hud.show { display: inline-flex; }
        #hk-comp-throw {
          display: none; padding: 5px 11px; border-radius: 999px; border: 1.5px solid #fef08a;
          background: linear-gradient(180deg, #f59e0b, #c2410c); color: #fff; font: 800 .72rem system-ui; cursor: pointer;
        }
        #hk-comp-cancel {
          padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.28);
          background: rgba(255,255,255,0.08); color: #cbd5e1; font: 700 .7rem system-ui; cursor: pointer;
        }
        #hk-pillars-modal {
          position: fixed; inset: 0; z-index: 1740; display: none;
          align-items: center; justify-content: center; padding: 14px;
          background: rgba(7, 10, 16, 0.86);
        }
        #hk-pillars-modal.open { display: flex; }
        .hkpil-card {
          width: min(840px, 100%); max-height: 90vh; display: flex; flex-direction: column;
          border-radius: 16px; border: 2px solid #f5d073;
          background: linear-gradient(165deg, #171d2e, #0e121d); color: #f8fafc;
          box-shadow: 0 22px 60px rgba(0,0,0,0.75); overflow: hidden;
          font-family: 'Segoe UI', system-ui, sans-serif;
        }
        .hkpil-head {
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          padding: 14px 18px; border-bottom: 1px solid rgba(245,208,115,0.28);
        }
        .hkpil-head small { display: block; font: 800 .64rem monospace; letter-spacing: .14em; color: #facc15; }
        .hkpil-head h2 { margin: 2px 0 0; font-size: 1.25rem; color: #ffffff; }
        .hkpil-close {
          width: 34px; height: 34px; border-radius: 50%; border: 1.5px solid #f5d073;
          background: rgba(255,255,255,0.06); color: #fff; font-size: 1rem; cursor: pointer;
        }
        .hkpil-tabs {
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 10px 18px;
          background: rgba(0,0,0,0.28); border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        @media (max-width: 640px) { .hkpil-tabs { grid-template-columns: repeat(2, 1fr); } }
        .hkpil-tab {
          padding: 9px 10px; border-radius: 10px; border: 1.5px solid rgba(245,208,115,0.35);
          background: rgba(255,255,255,0.04); color: #e2e8f0; cursor: pointer; text-align: left;
        }
        .hkpil-tab b { display: block; font-size: .82rem; }
        .hkpil-tab span { display: block; font-size: .66rem; color: #94a3b8; }
        .hkpil-tab.active {
          border-color: #fef08a; background: linear-gradient(180deg, rgba(245,158,11,0.3), rgba(194,65,12,0.25));
          color: #fff;
        }
        .hkpil-body { padding: 16px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; }
        .hkpil-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
        .hkpil-item {
          padding: 12px; border-radius: 12px; border: 1.5px solid rgba(245,208,115,0.32);
          background: rgba(255,255,255,0.03); display: flex; flex-direction: column; gap: 6px;
        }
        .hkpil-item b { font-size: .9rem; color: #fef08a; }
        .hkpil-item small { font-size: .74rem; color: #cbd5e1; line-height: 1.38; }
        .hkpil-go {
          margin-top: auto; padding: 7px 12px; border-radius: 8px; border: 1.5px solid #fef08a;
          background: linear-gradient(180deg, #f59e0b, #c2410c); color: #fff;
          font: 800 .74rem system-ui; cursor: pointer; align-self: flex-start;
        }
        .hkpil-badges { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px; }
        .hkpil-badge {
          padding: 9px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12);
          background: rgba(0,0,0,0.25); opacity: .55; font-size: .74rem;
        }
        .hkpil-badge.unlocked { opacity: 1; border-color: #6ee7b7; background: rgba(16,185,129,0.14); }
      `;
      document.head.appendChild(st);
    }

    this.compHudEl = document.createElement('div');
    this.compHudEl.id = 'hk-comp-hud';
    this.compHudEl.innerHTML = `<span id="hk-comp-text"></span><button type="button" id="hk-comp-throw">💣 Bomba [B]</button><button type="button" id="hk-comp-cancel">Salir</button>`;
    document.body.appendChild(this.compHudEl);
    this.compHudTextEl = this.compHudEl.querySelector('#hk-comp-text');
    this.throwBtnEl = this.compHudEl.querySelector('#hk-comp-throw');
    this.throwBtnEl.addEventListener('click', () => this.throwSandBomb());
    this.compHudEl.querySelector('#hk-comp-cancel').addEventListener('click', () => this.clearActivity());

    this.modalEl = document.createElement('div');
    this.modalEl.id = 'hk-pillars-modal';
    this.modalEl.addEventListener('click', (e) => { if (e.target === this.modalEl) this.closeModal(); });
    document.body.appendChild(this.modalEl);
  }

  _showPodiumModal(title, rows, footerMsg) {
    this.modalOpen = true;
    this.modalEl.innerHTML = `
      <div class="hkpil-card" style="max-width:480px;">
        <div class="hkpil-head">
          <div><small>PREMIACIÓN OFICIAL · HIKLAND</small><h2>${title}</h2></div>
          <button type="button" class="hkpil-close" id="hkpil-pod-close">✕</button>
        </div>
        <div class="hkpil-body">
          ${rows.map((r) => `
            <div class="hkpil-item" style="${r.me ? 'border-color:#6ee7b7;background:rgba(16,185,129,0.12);' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <b>${r.pos === 1 ? '🥇' : r.pos === 2 ? '🥈' : '🥉'} ${r.pos}.º · ${r.name}</b>
                <span style="font:800 .8rem monospace;color:#facc15;">${r.time}</span>
              </div>
            </div>
          `).join('')}
          <div style="padding:10px;border-radius:10px;background:rgba(250,204,21,0.12);border:1px solid #f5d073;font:700 .8rem system-ui;color:#fef08a;">
            ${footerMsg}
          </div>
          <button type="button" class="hkpil-go" id="hkpil-pod-ok" style="align-self:stretch;text-align:center;">¡Genial!</button>
        </div>
      </div>
    `;
    this.modalEl.classList.add('open');
    this.modalEl.querySelector('#hkpil-pod-close').addEventListener('click', () => this.closeModal());
    this.modalEl.querySelector('#hkpil-pod-ok').addEventListener('click', () => this.closeModal());
  }

  openModal(tab = 'explorar', actions = {}) {
    this._actions = actions;
    this.activeTab = tab;
    this.modalOpen = true;
    this.modalEl.classList.add('open');
    this._renderModal();
  }

  closeModal() {
    this.modalOpen = false;
    if (this.modalEl) this.modalEl.classList.remove('open');
  }

  _renderModal() {
    const s = this.state;
    const t = this.activeTab;
    let bodyHtml = '';

    if (t === 'explorar') {
      bodyHtml = `
        <div class="hkpil-grid">
          <div class="hkpil-item">
            <b>📸 Fotografía y Descubrimiento</b>
            <small>Recorre colinas, costas y zoológico. Escanea flora con <b>[F]</b>, apunta con la linterna <b>[L]</b> para rescatar mascotas y toma fotos de fauna.<br><br><b>Fotos registradas:</b> ${s.photosTaken || 0}</small>
            <button type="button" class="hkpil-go" data-act="open_map">🗺 Abrir Mapa de Destinos</button>
          </div>
          <div class="hkpil-item">
            <b>🐾 Mascotas y Excursionismo</b>
            <small>Al rescatar una mascota perdida su dueño se vuelve tu compañero de excursión para descubrir miradores y rutas secretas.</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:hike_ensenarua">🥾 Iniciar Excursión Ahora</button>
          </div>
        </div>
      `;
    } else if (t === 'desafios') {
      bodyHtml = `
        <div class="hkpil-grid">
          <div class="hkpil-item">
            <b>🛷 Deslizamiento por Colinas</b>
            <small>Pulsa <b>[B]</b> para activar deslizamiento libre en cualquier pendiente o compite en el descenso con aros.<br><b>Velocidad máx:</b> ${s.maxSlideSpeed || 0} m/s · <b>Récord:</b> ${s.records.slide_cerro ? s.records.slide_cerro + 's' : '—'}</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:slide_cerro">🛷 Competir en Descenso</button>
          </div>
          <div class="hkpil-item">
            <b>🏅 Medallero y Récords</b>
            <small>🥇 Oro: <b>${s.medals.gold}</b> · 🥈 Plata: <b>${s.medals.silver}</b> · 🥉 Bronce: <b>${s.medals.bronze}</b><br>🏆 Bombas de Arena ganadas: <b>${s.arenaWins || 0}</b> · Hikes: <b>${s.hikesCompleted || 0}</b></small>
          </div>
          ${this.getJourneyHtml ? `<div class="hkpil-item" style="grid-column:1 / -1;"><b>📜 Carmen Sine Fine · Inicio y Piezas del Exoesqueleto</b>${this.getJourneyHtml()}</div>` : ''}
        </div>
        <div class="hkpil-badges">
          ${BADGE_DEFS.map((b) => `
            <div class="hkpil-badge ${s.badges.includes(b.id) ? 'unlocked' : ''}">
              <b>${b.icon} ${b.name}</b><br><small style="color:#cbd5e1;">${b.desc}</small>
            </div>
          `).join('')}
        </div>
      `;
    } else if (t === 'competir') {
      bodyHtml = `
        <div class="hkpil-grid">
          <div class="hkpil-item">
            <b>💣 Guerra de Bombas de Arena</b>
            <small>Arena en el desierto contra 4 rivales NPC. Lanza bombas de arena que levantan nubes y empujan rivales fuera del círculo (3 rondas).</small>
            <button type="button" class="hkpil-go" data-act="start_arena">💣 Entrar a la Arena</button>
          </div>
          <div class="hkpil-item">
            <b>🚙 Circuito Off-Road (4×4)</b>
            <small>Terracería, dunas y checkpoints contra 3 pilotos NPC. Récord: ${s.records.offroad_dunas ? s.records.offroad_dunas + 's' : 'Sin récord'}</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:offroad_dunas">🚙 Correr Off-Road</button>
          </div>
          <div class="hkpil-item">
            <b>✈️ Circuito de Vuelo (Avioneta)</b>
            <small>Atraviesa los aros flotantes sobre Arua y Ensenarua contra pilotos NPC. Récord: ${s.records.flight_cumbres ? s.records.flight_cumbres + 's' : 'Sin récord'}</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:flight_cumbres">✈️ Despegar en Circuito</button>
          </div>
          <div class="hkpil-item">
            <b>🏃 Carrera de Montaña a Pie</b>
            <small>Sprint natural por senderos de Arua contra corredores NPC. Récord: ${s.records.foot_sendero ? s.records.foot_sendero + 's' : 'Sin récord'}</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:foot_sendero">🏃 Iniciar Carrera</button>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="hkpil-grid">
          <div class="hkpil-item">
            <b>🥾 Hike: Mirador de Ensenarua</b>
            <small>Camina junto al guía excursionista rumbo al cerro y la costa sacando fotos de miradores. Completados: ${s.hikesCompleted || 0}</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:hike_ensenarua">🥾 Iniciar Excursión</button>
          </div>
          <div class="hkpil-item">
            <b>🦌 Hike: Praderas y Zoológico</b>
            <small>Sendero panorámico hasta el Zoológico de la Abundancia para descubrir especies y ganar amistad.</small>
            <button type="button" class="hkpil-go" data-act="start_circuit:hike_abundancia">🥾 Iniciar Excursión</button>
          </div>
        </div>
      `;
    }

    this.modalEl.innerHTML = `
      <div class="hkpil-card">
        <div class="hkpil-head">
          <div>
            <small>HIKLAND · EXPLORE · DISCOVER · COMPETE</small>
            <h2>Aventura y Competencias al Aire Libre</h2>
          </div>
          <button type="button" class="hkpil-close" id="hkpil-close">✕</button>
        </div>
        <div class="hkpil-tabs">
          <button type="button" class="hkpil-tab ${t === 'explorar' ? 'active' : ''}" data-tab="explorar"><b>🧭 Explorar</b><span>Naturaleza y fotos</span></button>
          <button type="button" class="hkpil-tab ${t === 'desafios' ? 'active' : ''}" data-tab="desafios"><b>🏅 Desafíos</b><span>Logros y récords</span></button>
          <button type="button" class="hkpil-tab ${t === 'competir' ? 'active' : ''}" data-tab="competir"><b>🏁 Competencias</b><span>Carreras y arena</span></button>
          <button type="button" class="hkpil-tab ${t === 'excursiones' ? 'active' : ''}" data-tab="excursiones"><b>🥾 Excursiones</b><span>Hike con NPC</span></button>
        </div>
        <div class="hkpil-body">${bodyHtml}</div>
      </div>
    `;

    this.modalEl.querySelector('#hkpil-close').addEventListener('click', () => this.closeModal());
    this.modalEl.querySelectorAll('.hkpil-tab').forEach((btn) => {
      btn.addEventListener('click', () => { this.activeTab = btn.dataset.tab; this._renderModal(); });
    });
    this.modalEl.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'open_map' && this._actions.openMap) { this.closeModal(); this._actions.openMap(); }
        else if (act === 'start_arena') this.startSandArena();
        else if (act.startsWith('start_circuit:')) this.startCircuit(act.split(':')[1], this._actions);
      });
    });
  }

  dispose() {
    this.clearActivity();
    this.closeModal();
    this.scene.remove(this.group);
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    if (this.compHudEl && this.compHudEl.parentNode) this.compHudEl.parentNode.removeChild(this.compHudEl);
    if (this.modalEl && this.modalEl.parentNode) this.modalEl.parentNode.removeChild(this.modalEl);
  }
}
