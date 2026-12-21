// trafficSystem.js - Sistema de tráfico GTA: spawn dinámico en carreteras, carriles por sentido,
// respeto a semáforos en intersecciones, conductores NPC visibles y expulsión del conductor (hijack).

import * as THREE from 'three';
import { ROAD_SPACING } from './terrain.js';

const LANE_OFFSET = 2.6;     // Carril derecho respecto al eje de la carretera
const MAX_TRAFFIC_CARS = 9;
const SPAWN_MIN_R = 46;
const SPAWN_MAX_R = 128;
const DESPAWN_R = 162;
const STOP_LINE_MIN = 5.5;
const STOP_LINE_MAX = 12.5;
const CRUISE_SPEED = 11.5;   // ~41 km/h urbano fluido

const TRAFFIC_PRESETS = ['sedan', 'grandi10', 'bocho', 'pickup', 'mustang', 'suv_jeep', 'taxi_hikland', 'van_carga'];
const DRIVER_SKINS = [0xf2d3b3, 0xe4b28a, 0xd49a6a, 0xc48558, 0xa8704a];
const DRIVER_SHIRTS = [0x2b547e, 0xc0392b, 0x27ae60, 0x8e44ad, 0xd35400, 0x34495e, 0xf1c40f];
const DRIVER_HAIRS = [0x1c1410, 0x3b2416, 0x6e4826, 0x2a1d15, 0x8c8c8c];

// Estado determinista sincronizado de los semáforos (ciclo de 16 s)
export function getTrafficLightState(timeSec = 0) {
  const t = ((Number(timeSec) || 0) % 16 + 16) % 16;
  if (t < 6.5) return { ns: 'green',  ew: 'red',    phase: t };
  if (t < 8.0) return { ns: 'yellow', ew: 'red',    phase: t };
  if (t < 14.5) return { ns: 'red',   ew: 'green',  phase: t };
  return { ns: 'red', ew: 'yellow', phase: t };
}

export class TrafficSystem {
  constructor({ scene, terrain, vehicles, onHijack = () => {}, onToast = () => {} } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.vehicles = vehicles;
    this.onHijack = onHijack;
    this.onToast = onToast;

    this.time = 0;
    this.spawnTimer = 0.8;
    this.cars = [];       // entradas de tráfico activas
    this.fleeing = [];    // conductores NPC recién expulsados corriendo a pie

    // Geometrías compartidas para conductores (0 texturas PNG, máximo FPS)
    this._headGeo = new THREE.SphereGeometry(0.14, 8, 6);
    this._torsoGeo = new THREE.CylinderGeometry(0.15, 0.14, 0.44, 8);
    this._limbGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.48, 6);
  }

  _buildDriverMesh(seed = 0) {
    const g = new THREE.Group();
    g.name = 'traffic_npc_driver';
    const skin = new THREE.MeshLambertMaterial({ color: DRIVER_SKINS[seed % DRIVER_SKINS.length] });
    const shirt = new THREE.MeshLambertMaterial({ color: DRIVER_SHIRTS[(seed >>> 2) % DRIVER_SHIRTS.length] });
    const hair = new THREE.MeshLambertMaterial({ color: DRIVER_HAIRS[(seed >>> 4) % DRIVER_HAIRS.length] });
    const pants = new THREE.MeshLambertMaterial({ color: 0x2c3440 });

    const torso = new THREE.Mesh(this._torsoGeo, shirt);
    torso.position.y = 0.62;
    const head = new THREE.Mesh(this._headGeo, skin);
    head.position.y = 0.98;
    const cap = new THREE.Mesh(this._headGeo, hair);
    cap.scale.set(1.06, 0.72, 1.06);
    cap.position.set(0, 1.03, -0.02);
    g.add(torso, head, cap);
    g.userData = { mats: [skin, shirt, hair, pants], skin, shirt, hair, pants };
    return g;
  }

  _buildFleeingNpc(worldX, worldZ, groundY, driverMesh) {
    const g = new THREE.Group();
    const ud = (driverMesh && driverMesh.userData) || {};
    const skin = ud.skin || new THREE.MeshLambertMaterial({ color: 0xe4b28a });
    const shirt = ud.shirt || new THREE.MeshLambertMaterial({ color: 0x2b547e });
    const hair = ud.hair || new THREE.MeshLambertMaterial({ color: 0x2a1d15 });
    const pants = ud.pants || new THREE.MeshLambertMaterial({ color: 0x2c3440 });

    const torso = new THREE.Mesh(this._torsoGeo, shirt);
    torso.position.y = 1.02;
    const head = new THREE.Mesh(this._headGeo, skin);
    head.position.y = 1.42;
    const cap = new THREE.Mesh(this._headGeo, hair);
    cap.scale.set(1.06, 0.72, 1.06);
    cap.position.set(0, 1.47, -0.02);
    const armL = new THREE.Mesh(this._limbGeo, skin);
    const armR = new THREE.Mesh(this._limbGeo, skin);
    armL.position.set(-0.22, 1.04, 0);
    armR.position.set(0.22, 1.04, 0);
    const legL = new THREE.Mesh(this._limbGeo, pants);
    const legR = new THREE.Mesh(this._limbGeo, pants);
    legL.position.set(-0.09, 0.44, 0);
    legR.position.set(0.09, 0.44, 0);
    g.add(torso, head, cap, armL, armR, legL, legR);
    g.position.set(worldX, groundY, worldZ);
    this.scene.add(g);
    return { group: g, armL, armR, legL, legR, life: 0, maxLife: 9.0, vx: 0, vz: 0, yaw: 0 };
  }

  // Verifica que (x, z) esté sobre asfalto REAL renderizado (no en la rejilla infinita fuera de ciudad/pueblo).
  _isRealRoad(x, z) {
    const t = this.terrain;
    if (!t) return false;
    if (t.heightAt && t.heightAt(x, z) < -0.15) return false;
    if (t.isRegionWorld && typeof t.settlementAt === 'function') {
      if (!t.settlementAt(x, z, -4)) return false;
    } else if (!t.isRegionWorld && typeof t.zoneAt === 'function') {
      if (t.zoneAt(x, z) !== 'city') return false;
    }
    if (t.roadMask && t.roadMask(x, z) < 0.72) return false;
    return true;
  }

  _snapLaneCoord(entry) {
    const step = ROAD_SPACING;
    if (entry.axis === 'ns') {
      const roadX = Math.round(entry.car.x / step) * step;
      entry.car.x = roadX + (entry.dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
    } else {
      const roadZ = Math.round(entry.car.z / step) * step;
      entry.car.z = roadZ + (entry.dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
    }
  }

  _pickRoadSpawn(px, pz) {
    const step = ROAD_SPACING;
    for (let attempt = 0; attempt < 24; attempt++) {
      const axis = Math.random() < 0.5 ? 'ew' : 'ns'; // ew = mueve en X, ns = mueve en Z
      const dir = Math.random() < 0.5 ? 1 : -1;
      const dist = SPAWN_MIN_R + Math.random() * (SPAWN_MAX_R - SPAWN_MIN_R);

      let x, z, angle;
      if (axis === 'ns') {
        const roadX = Math.round((px + (Math.random() - 0.5) * 140) / step) * step;
        x = roadX + (dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
        z = pz + (Math.random() < 0.5 ? 1 : -1) * dist;
        angle = dir > 0 ? 0 : Math.PI;
      } else {
        const roadZ = Math.round((pz + (Math.random() - 0.5) * 140) / step) * step;
        z = roadZ + (dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
        x = px + (Math.random() < 0.5 ? 1 : -1) * dist;
        angle = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      }

      if (Math.hypot(x - px, z - pz) < SPAWN_MIN_R) continue;
      const fx = Math.sin(angle), fz = Math.cos(angle);
      // Exigir asfalto real en el punto de spawn Y hacia adelante (18m y 34m)
      if (!this._isRealRoad(x, z)) continue;
      if (!this._isRealRoad(x + fx * 18, z + fz * 18)) continue;
      if (!this._isRealRoad(x + fx * 34, z + fz * 34)) continue;
      // Evitar encimar con otro carro de tráfico
      if (this.cars.some(t => Math.hypot(t.car.x - x, t.car.z - z) < 16)) continue;
      return { x, z, axis, dir, angle };
    }
    return null;
  }

  spawnTrafficCar(px, pz) {
    if (!this.vehicles || this.cars.length >= MAX_TRAFFIC_CARS) return null;
    const spot = this._pickRoadSpawn(px, pz);
    if (!spot) return null;

    const presetId = TRAFFIC_PRESETS[Math.floor(Math.random() * TRAFFIC_PRESETS.length)];
    const preset = this.vehicles.getPreset(presetId);
    if (!preset) return null;
    const y = this.terrain ? this.terrain.heightAt(spot.x, spot.z) : 0;
    const params = this.vehicles.paramsFromPreset(preset, { presetId: preset.id });
    const car = this.vehicles.buildCar(params, preset, spot.x, spot.z, spot.angle, 'traffic', y);
    if (!car) return null;

    // Conductor NPC visible sentado en el asiento del conductor
    const seed = Math.floor(Math.random() * 10000);
    const driver = this._buildDriverMesh(seed);
    driver.position.set(0.36, 0.28, 0.18);
    car.group.add(driver);
    car.trafficDriver = driver;
    car.isTraffic = true;
    car.ownedByPlayer = false;
    car.fuel = car.capacity;

    const entry = {
      car,
      axis: spot.axis,
      dir: spot.dir,
      speed: CRUISE_SPEED * 0.75,
      targetSpeed: CRUISE_SPEED * (0.86 + Math.random() * 0.26),
      stoppedForLight: false,
      hijacked: false
    };
    this.cars.push(entry);
    return entry;
  }

  // Saca al conductor NPC del carro (estilo GTA) para poder llevártelo
  pullDriverOut(car, playerPos = null) {
    if (!car || !car.trafficDriver) return false;
    const entry = this.cars.find(t => t.car === car);
    const driverMesh = car.trafficDriver;
    car.group.remove(driverMesh);
    car.trafficDriver = null;
    car.isTraffic = false;
    car.ownedByPlayer = true; // al sacarlo del tráfico puedes conducirlo de inmediato
    if (entry) entry.hijacked = true;

    const outAngle = (car.angle || 0) + Math.PI * 0.5;
    const ex = car.x + Math.sin(outAngle) * 2.1;
    const ez = car.z + Math.cos(outAngle) * 2.1;
    const ey = this.terrain ? this.terrain.heightAt(ex, ez) : (car.y || 0);

    const runner = this._buildFleeingNpc(ex, ez, ey, driverMesh);
    // Corre alejándose del jugador/carro
    const awayA = playerPos ? Math.atan2(ex - playerPos.x, ez - playerPos.z) : outAngle;
    runner.yaw = awayA;
    runner.vx = Math.sin(awayA) * 5.2;
    runner.vz = Math.cos(awayA) * 5.2;
    runner.group.rotation.y = awayA;
    this.fleeing.push(runner);

    // Remover de la lista de IA de tráfico
    if (entry) this.cars = this.cars.filter(t => t !== entry);
    this.onHijack(car);
    this.onToast('🚗 Conductor expulsado', '¡Sacaste al conductor del carro! Ahora puedes conducirlo.');
    return true;
  }

  findNearestTrafficCar(x, z, maxDist = 5.2) {
    let best = null, bestD = maxDist;
    for (const entry of this.cars) {
      if (!entry.car || entry.hijacked || !entry.car.trafficDriver) continue;
      const d = Math.hypot(entry.car.x - x, entry.car.z - z);
      if (d < bestD) { bestD = d; best = entry.car; }
    }
    return best;
  }

  _shouldStopForLight(entry, lights) {
    const step = ROAD_SPACING;
    const pos = entry.axis === 'ns' ? entry.car.z : entry.car.x;
    const nextIdx = entry.dir > 0 ? Math.ceil(pos / step) : Math.floor(pos / step);
    const nextCoord = nextIdx * step;
    const distAhead = (nextCoord - pos) * entry.dir;
    if (distAhead < STOP_LINE_MIN || distAhead > STOP_LINE_MAX) return false;
    const light = entry.axis === 'ns' ? lights.ns : lights.ew;
    return light === 'red' || light === 'yellow';
  }

  _hasObstacleAhead(entry, playerPos) {
    const car = entry.car;
    const fx = Math.sin(car.angle), fz = Math.cos(car.angle);
    if (playerPos) {
      const dx = playerPos.x - car.x, dz = playerPos.z - car.z;
      const fwd = dx * fx + dz * fz;
      const lat = Math.abs(dx * fz - dz * fx);
      if (fwd > 0 && fwd < 10.5 && lat < 2.3) return true;
    }
    for (const other of this.cars) {
      if (other === entry || !other.car) continue;
      const dx = other.car.x - car.x, dz = other.car.z - car.z;
      const fwd = dx * fx + dz * fz;
      const lat = Math.abs(dx * fz - dz * fx);
      if (fwd > 0 && fwd < 12.5 && lat < 2.2) return true;
    }
    return false;
  }

  update(dt, focus = { x: 0, z: 0 }) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    if (safeDt <= 0) return;
    this.time += safeDt;
    const lights = getTrafficLightState(this.time);

    // Spawn periódico en anillo cercano alrededor del jugador (espaciado para 120 FPS)
    this.spawnTimer -= safeDt;
    if (this.spawnTimer <= 0 && this.cars.length < MAX_TRAFFIC_CARS) {
      this.spawnTimer = 1.6;
      this.spawnTrafficCar(focus.x || 0, focus.z || 0);
    }

    // Actualizar cada vehículo de tráfico
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const entry = this.cars[i];
      const car = entry.car;
      if (!car || car.destroyed || car === this.vehicles.active) {
        this.cars.splice(i, 1);
        continue;
      }
      const dist = Math.hypot(car.x - (focus.x || 0), car.z - (focus.z || 0));
      if (dist > DESPAWN_R) {
        this.vehicles.removeCar(car, true);
        this.cars.splice(i, 1);
        continue;
      }

      const stopLight = this._shouldStopForLight(entry, lights);
      const blocked = this._hasObstacleAhead(entry, focus);
      entry.stoppedForLight = stopLight;
      const wantSpeed = (stopLight || blocked) ? 0 : entry.targetSpeed;
      const rate = wantSpeed < entry.speed ? 10.5 : 4.2;
      entry.speed += (wantSpeed - entry.speed) * Math.min(1, safeDt * rate);
      if (entry.speed < 0.15 && wantSpeed === 0) entry.speed = 0;

      let fx = Math.sin(car.angle), fz = Math.cos(car.angle);
      // Guardia estricta: si la carretera termina adelante, dar vuelta en U al carril contrario.
      const lookX = car.x + fx * 10;
      const lookZ = car.z + fz * 10;
      if (!this._isRealRoad(lookX, lookZ)) {
        entry.dir = -entry.dir;
        car.angle = entry.axis === 'ns'
          ? (entry.dir > 0 ? 0 : Math.PI)
          : (entry.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        this._snapLaneCoord(entry);
        fx = Math.sin(car.angle);
        fz = Math.cos(car.angle);
        if (!this._isRealRoad(car.x + fx * 10, car.z + fz * 10)) {
          entry.speed = 0;
        }
      }
      car.x += fx * entry.speed * safeDt;
      car.z += fz * entry.speed * safeDt;
      // Mantener el carro alineado a su carril derecho exacto
      this._snapLaneCoord(entry);
      car.speed = entry.speed;
      const gy = this.terrain ? this.terrain.heightAt(car.x, car.z) : 0;
      car.y = gy + 0.03;
      car.group.position.set(car.x, car.y, car.z);
      car.group.rotation.y = car.angle;
      if (car.group.userData && car.group.userData.update) {
        car.group.userData.update(safeDt, { speed: entry.speed, steer: 0, onGround: true });
      }
    }

    // Animar conductores expulsados corriendo lejos
    for (let i = this.fleeing.length - 1; i >= 0; i--) {
      const r = this.fleeing[i];
      r.life += safeDt;
      if (r.life >= r.maxLife) {
        this.scene.remove(r.group);
        this.fleeing.splice(i, 1);
        continue;
      }
      r.group.position.x += r.vx * safeDt;
      r.group.position.z += r.vz * safeDt;
      r.group.position.y = this.terrain ? this.terrain.heightAt(r.group.position.x, r.group.position.z) : r.group.position.y;
      const step = Math.sin(r.life * 14) * 0.55;
      r.legL.rotation.x = step;
      r.legR.rotation.x = -step;
      r.armL.rotation.x = -2.1 + step * 0.4;
      r.armR.rotation.x = -2.1 - step * 0.4;
    }
  }

  getLights() {
    return getTrafficLightState(this.time);
  }

  dispose() {
    for (const entry of this.cars) {
      if (this.vehicles && entry.car && entry.car !== this.vehicles.active) {
        this.vehicles.removeCar(entry.car, true);
      }
    }
    this.cars = [];
    for (const r of this.fleeing) this.scene.remove(r.group);
    this.fleeing = [];
    this._headGeo.dispose();
    this._torsoGeo.dispose();
    this._limbGeo.dispose();
  }
}
