// vehicles.js - Autos procedurales, conduccion arcade, combustible y tablero.

import * as THREE from 'three';
import { clamp, hashSeed, mulberry32, SEA_LEVEL } from './terrain.js';
import { createVehicle } from './vehicleFactory.js?v=20261229nolight';
import { resolveWorldCollision } from './vehicleCollision.js';
import {
  normalizePartsState,
  computeEffectiveModifiers,
  applyImpactWear,
  repairPart as repairPartState
} from './vehicleParts.js';

const BODY_HEALTH = {
  moto: 55,
  atv4x4: 95,
  jetski: 65,
  avioneta: 95,
  bocho: 75,
  grandi10: 90,
  sports: 85,
  mustang: 110,
  sedan: 100,
  pickup: 125,
  truck: 210,
  tractor: 190,
  trophy: 150,
  monster: 260,
  schoolbus: 230,
  cargo_truck: 220,
  bus_coach: 240,
  buggy: 105,
  suv: 140
};
const BODY_MASS = {
  moto: 240,
  atv4x4: 420,
  jetski: 230,
  avioneta: 280,
  bocho: 780,
  grandi10: 960,
  sports: 980,
  mustang: 1480,
  sedan: 1250,
  pickup: 1700,
  truck: 3800,
  tractor: 3300,
  trophy: 2700,
  monster: 4700,
  schoolbus: 6800,
  cargo_truck: 5200,
  bus_coach: 7400,
  buggy: 900,
  suv: 2100
};

// Perfiles de suspensión por arquetipo (por unidad de masa):
//  travel = recorrido (m), k = rigidez, c = amortiguación, rest = restitución del rebote,
//  air = control de cabeceo en el aire (piloto), slope = peso de la gravedad en pendientes,
//  roll = balanceo en curvas, pitch = squat/dive, launch = conservación de impulso al despegar.
const SUSPENSION_PROFILES = {
  trophy:      { travel: 0.52, k: 70,  c: 9.0,  rest: 0.27, air: 1.6, slope: 0.40, roll: 0.07, pitch: 1.0, launch: 1.02 },
  buggy:       { travel: 0.46, k: 78,  c: 9.4,  rest: 0.25, air: 1.6, slope: 0.40, roll: 0.06, pitch: 1.0, launch: 1.02 },
  monster:     { travel: 0.60, k: 42,  c: 6.4,  rest: 0.36, air: 1.0, slope: 0.45, roll: 0.10, pitch: 1.3, launch: 1.0 },
  moto:        { travel: 0.40, k: 95,  c: 10,   rest: 0.24, air: 2.3, slope: 0.42, roll: 0.0,  pitch: 1.6, launch: 1.03 },
  atv4x4:      { travel: 0.36, k: 90,  c: 10,   rest: 0.22, air: 1.9, slope: 0.42, roll: 0.06, pitch: 1.2, launch: 1.0 },
  pickup:      { travel: 0.30, k: 95,  c: 11,   rest: 0.20, air: 1.0, slope: 0.45, roll: 0.08, pitch: 1.0, launch: 0.98 },
  suv:         { travel: 0.30, k: 95,  c: 11,   rest: 0.19, air: 0.9, slope: 0.45, roll: 0.09, pitch: 1.0, launch: 0.98 },
  tractor:     { travel: 0.18, k: 120, c: 14,   rest: 0.10, air: 0.4, slope: 0.70, roll: 0.05, pitch: 0.6, launch: 0.85 },
  schoolbus:   { travel: 0.22, k: 80,  c: 12,   rest: 0.12, air: 0.4, slope: 0.70, roll: 0.13, pitch: 0.8, launch: 0.88 },
  bus_coach:   { travel: 0.22, k: 80,  c: 12,   rest: 0.12, air: 0.4, slope: 0.70, roll: 0.12, pitch: 0.8, launch: 0.88 },
  cargo_truck: { travel: 0.22, k: 85,  c: 12,   rest: 0.12, air: 0.4, slope: 0.68, roll: 0.12, pitch: 0.8, launch: 0.88 },
  truck:       { travel: 0.20, k: 85,  c: 12,   rest: 0.12, air: 0.4, slope: 0.72, roll: 0.11, pitch: 0.7, launch: 0.86 },
  sports:      { travel: 0.16, k: 150, c: 15,   rest: 0.14, air: 0.6, slope: 0.55, roll: 0.05, pitch: 0.9, launch: 0.95 },
  mustang:     { travel: 0.17, k: 140, c: 14,   rest: 0.15, air: 0.6, slope: 0.55, roll: 0.06, pitch: 1.1, launch: 0.95 },
  default:     { travel: 0.20, k: 120, c: 13,   rest: 0.16, air: 0.7, slope: 0.55, roll: 0.07, pitch: 1.0, launch: 0.95 }
};

export function getSuspensionProfile(style, kit = {}) {
  const base = SUSPENSION_PROFILES[style] || SUSPENSION_PROFILES.default;
  const p = { ...base };
  const motoType = kit && kit.motoType;
  // Motos de campo (cross/baja) y kits de rally/lift: más recorrido, rebote vivo
  if (style === 'moto' && (motoType === 'cross' || motoType === 'baja')) { p.travel = 0.48; p.k = 82; p.rest = 0.27; p.air = 2.6; }
  if (style === 'moto' && (motoType === 'superbike' || motoType === 'chopper')) { p.travel = 0.22; p.k = 130; p.air = 1.2; }
  if (kit && (kit.lift || kit.offroad || kit.rally || kit.bajaBug)) { p.travel = Math.max(p.travel, 0.34); p.rest = Math.max(p.rest, 0.2); p.air = Math.max(p.air, 1.1); }
  return p;
}

export class VehicleManager {
  constructor(scene, presets, opts = {}) {
    this.scene = scene;
    this.presets = presets || [];
    this.active = null;
    this.cars = [];
    this.lastCrimeAt = 0;
    this.onSteal = opts.onSteal || (() => {});
    this.lodFullDistance = 26;
    this.lodCullDistance = 170;
    this.lodTimer = 0;
  }

  // LOD por distancia: coche completo cerca / silueta barata lejos.
  // Evita que muchos vehículos aparcados saturen draw calls y sombras.
  applyLOD(car, focus, fullDistance = this.lodFullDistance, cullDistance = this.lodCullDistance) {
    if (!car || !car.group) return;
    const dx = car.x - focus.x;
    const dz = car.z - focus.z;
    this.applyLODDistance(car, dx * dx + dz * dz, fullDistance, cullDistance);
  }

  applyLODDistance(car, d2, fullDistance = this.lodFullDistance, cullDistance = this.lodCullDistance) {
    if (!car || !car.group) return;
    const ud = car.group.userData;
    const lod = ud && ud.lod;
    const isActive = car === this.active;
    const fullDist = fullDistance * fullDistance;
    const cullDist = cullDistance * cullDistance;
    const full = isActive || d2 <= fullDist;
    const hidden = !isActive && d2 > cullDist;
    car.group.visible = !hidden;
    if (hidden || !lod) return;
    const proxy = lod.proxy;
    const shadow = full && d2 <= 48 * 48;
    for (const mesh of lod.full) {
      const isProxy = proxy.includes(mesh);
      mesh.visible = full || isProxy;
      mesh.castShadow = shadow && isProxy;
      mesh.receiveShadow = full;
    }
    if (car.trailer) car.trailer.visible = full;
    if (!isActive && ud.turboFx && ud.turboFx.flame) ud.turboFx.flame.visible = false;
  }

  updateLOD(focus, now = performance.now(), opts = {}) {
    if (!focus || !this.cars.length) return;
    if (now - this.lodTimer < 90) return;
    this.lodTimer = now;
    const fullDistance = opts.fullDistance || this.lodFullDistance;
    const cullDistance = opts.cullDistance || this.lodCullDistance;
    for (const car of this.cars) this.applyLOD(car, focus, fullDistance, cullDistance);
  }

  // Enciende faros/calaveras de noche y refuerza las calaveras al frenar.
  // El haz de luz real solo se muestra en el vehiculo activo (rendimiento).
  updateLights(darkness = 0) {
    const night = Number(darkness) > 0.45;
    for (const car of this.cars) {
      const ud = car.group && car.group.userData;
      if (!ud || !ud.setLights) continue;
      const driven = car === this.active || !!car.driver;
      const braking = driven && !!car.braking;
      const key = (night ? 1 : 0) | (braking ? 2 : 0) | (driven ? 4 : 0);
      if (ud._lightKey === key) continue;
      ud._lightKey = key;
      ud.setLights(night, braking, driven);
    }
  }

  updateLODMulti(foci, now = performance.now()) {
    if (!foci || !foci.length || !this.cars.length) return;
    if (now - this.lodTimer < 90) return;
    this.lodTimer = now;
    for (const car of this.cars) {
      let best = Infinity;
      for (const f of foci) {
        if (!f) continue;
        const dx = car.x - f.x;
        const dz = car.z - f.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < best) best = d2;
      }
      this.applyLODDistance(car, best);
    }
  }

  getPreset(id) {
    return this.presets.find(p => p.id === id)
      || this.presets.find(p => p.bodyStyle === id)
      || this.presets[0];
  }

  paramsFromPreset(preset, overrides = {}) {
    preset = preset || {};
    const p = {
      bodyStyle: preset.bodyStyle || preset.id || 'sedan',
      length: preset.length || 4.2,
      width: preset.width || 1.9,
      height: preset.height || 1.4,
      wheelRadius: preset.wheelRadius || 0.45,
      wheelWidth: preset.wheelWidth || 0.35,
      color: preset.color || '#d8d8d8',
      accentColor: preset.accentColor || '#222222',
      rimId: preset.rimId || 'sport',
      rimColor: preset.rimColor || null,
      taillightShape: preset.taillightShape || 'classic',
      taillightColor: preset.taillightColor || '#ff2424',
      turbo: !!preset.turbo,
      turboLevel: preset.turboLevel || 1,
      flight: !!preset.flight,
      maxAscend: preset.maxAscend || 17,
      maxDescend: preset.maxDescend || 15,
      maxAltitude: preset.maxAltitude || 105,
      hoverHeight: preset.hoverHeight || 0.9,
      ...overrides,
      presetId: overrides.presetId || preset.presetId || preset.id || null,
      kit: { ...(preset.kit || {}), ...(overrides.kit || {}) },
      parts: normalizePartsState(overrides.parts || preset.parts)
    };
    if (preset.frontWheelRadius && !p.frontWheelRadius) p.frontWheelRadius = preset.frontWheelRadius;
    if (preset.rearWheelRadius && !p.rearWheelRadius) p.rearWheelRadius = preset.rearWheelRadius;
    return p;
  }

  buildCar(params, preset, x, z, angle, chunkKey, y = 0) {
    const num = (v, fallback, min, max) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, n));
    };
    params = {
      ...params,
      length: num(params.length, 4.2, 1.5, 12),
      width: num(params.width, 1.9, 0.9, 6),
      height: num(params.height, 1.4, 0.8, 4),
      wheelRadius: num(params.wheelRadius, 0.45, 0.2, 1.2),
      wheelWidth: num(params.wheelWidth, 0.35, 0.18, 1)
    };
    preset = {
      ...(preset || {}),
      maxSpeed: num(preset && preset.maxSpeed, 34, 1, 90),
      accel: num(preset && preset.accel, 15, 1, 60),
      brake: num(preset && preset.brake, 24, 1, 80),
      turn: num(preset && preset.turn, 1.6, 0.2, 5),
      fuel: num(preset && preset.fuel, 55, 0, 500),
      capacity: num(preset && preset.capacity, 60, 1, 600),
      mass: num(preset && preset.mass, 1200, 50, 8000)
    };
    const group = createVehicle(THREE, params);
    const style = params.bodyStyle || preset.bodyStyle || preset.id || 'sedan';
    const condition = Math.max(0.1, Math.min(1, Number(params.condition ?? 1)));
    const maxHealth = Math.max(1, Math.round((preset.health || BODY_HEALTH[style] || 100) * condition));
    const flight = !!(params.flight || preset.flight || style === 'avioneta' || style === 'nimfuzz');
    const water = !!(params.water || preset.water || style === 'jetski');
    const flightY = flight ? y + (params.hoverHeight || 0.9) : 0;
    const car = {
      id: 'car_' + this.cars.length + '_' + Math.floor(Math.random() * 1e6),
      preset,
      params,
      group,
      wheels: group.userData.wheels,
      trailer: group.userData.trailer,
      x,
      z,
      angle: angle || 0,
      speed: 0,
      steer: 0,
      fuel: (preset.fuel || 55) * (0.6 + Math.random() * 0.4),
      capacity: preset.capacity || 60,
      stolen: false,
      parked: true,
      chunkKey: chunkKey || null,
      hitCooldown: 0,
      turboCharge: 1,
      turboActive: false,
      turboEmpty: false,
      turboInstalled: !!params.turbo,
      braking: false,
      driver: null,
      ownerSlot: null,
      health: maxHealth,
      maxHealth,
      mass: preset.mass || BODY_MASS[style] || 1200,
      lastDamageAt: -100000,
      lastHitBy: null,
      lastDamage: 0,
      damaged: false,
      destroyed: false,
      flight,
      water,
      y: flightY,
      verticalSpeed: 0,
      hoverHeight: params.hoverHeight || 0.9,
      maxAltitude: params.maxAltitude || 105,
      knockX: 0,
      knockZ: 0,
      // Estado físico de suspensión / saltos en dunas
      vy: 0,
      onGround: !flight,
      airTime: 0,
      pitch: 0,
      pitchVel: 0,
      roll: 0,
      rollVel: 0,
      suspOffset: 0,
      suspVel: 0,
      wheelDroop: 0,
      bodyPitch: 0,
      bodyRoll: 0,
      lastImpact: 0,
      susp: getSuspensionProfile(style, params.kit || preset.kit || {}),
      // Sistema Burnout: 6 partes técnicas, desgaste progresivo, giros y explosión
      parts: normalizePartsState(params.parts || preset.parts),
      mods: null,
      engineState: 'ok',
      fireTimer: 0,
      exploded: false,
      spinVel: 0,
      airRollVel: 0,
      flipTimer: 0,
      _partHitCooldown: 0
    };
    car.mods = computeEffectiveModifiers(car.parts);
    car.engineState = car.mods.engineState;
    car.health = Math.max(1, Math.round(car.maxHealth * (car.mods.overallHealth / 100)));
    if (!flight && !water) car.y = y + 0.03;
    for (const mesh of group.userData.hitMeshes || []) {
      mesh.userData = { kind: 'vehicle', car };
    }
    car.hitMeshes = group.userData.hitMeshes || [];
    group.userData.car = car;
    group.position.set(car.x, flight ? car.y : y + 0.03, car.z);
    group.rotation.order = 'YXZ'; // yaw en mundo, luego cabeceo y alabeo locales
    group.rotation.y = car.angle;
    this.scene.add(group);
    this.cars.push(car);
    return car;
  }

  spawnParked(spawn, seedKey) {
    const preset = this.getPreset(spawn.preset);
    const params = this.paramsFromPreset(preset, {
      color: spawn.color || preset.color,
      accentColor: spawn.accentColor || preset.accentColor,
      rimId: spawn.rimId || preset.rimId,
      turbo: spawn.turbo !== undefined ? !!spawn.turbo : !!preset.turbo
    });
    return this.buildCar(params, preset, spawn.x, spawn.z, spawn.angle, spawn.chunkKey, spawn.y || 0);
  }

  spawnCustom(design, x, z, angle, chunkKey, y = 0) {
    const params = { ...(design.params || {}) };
    const preset = (params.presetId && this.presets.find(p => p.id === params.presetId))
      || this.getPreset(params.bodyStyle || 'sedan') || {
      id: params.bodyStyle || 'sedan',
      name: design.name || 'Personalizado',
      maxSpeed: 34, accel: 16, brake: 24, turn: 1.6,
      fuel: 55, capacity: 60
    };
    const merged = this.paramsFromPreset(preset, params);
    return this.buildCar(merged, { ...preset, name: design.name || preset.name }, x, z, angle, chunkKey, y);
  }

  removeCar(car, force = false) {
    if (!car) return;
    if (car === this.active && !force) return;
    if (this.active === car) this.active = null;
    this.scene.remove(car.group);
    car.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
    this.cars = this.cars.filter(c => c !== car);
  }

  removeCarsForChunk(chunkKey) {
    for (const car of [...this.cars]) {
      if (car.chunkKey === chunkKey && car !== this.active) this.removeCar(car);
    }
  }

  findNearest(playerPos, maxDist = 4.2) {
    let best = null, bestD = maxDist;
    for (const car of this.cars) {
      const d = Math.hypot(playerPos.x - car.x, playerPos.z - car.z);
      if (d < bestD) { bestD = d; best = car; }
    }
    return best;
  }

  enter(car, now) {
    if (!car) return null;
    this.active = car;
    car.stolen = true;
    car.parked = false;
    if (car.fuel <= 0.5) car.fuel = Math.max(car.fuel, 8);
    this.lastCrimeAt = now || performance.now();
    this.onSteal(car);
    return car;
  }

  exit(playerPos) {
    const car = this.active;
    if (!car) return null;
    const rightX = Math.cos(car.angle);
    const rightZ = -Math.sin(car.angle);
    const exit = {
      x: car.x + rightX * 2.2,
      z: car.z + rightZ * 2.2,
      y: 0,
      car
    };
    this.active = null;
    car.parked = true;
    car.turboActive = false;
    return exit;
  }

  update(dt, input, world, now, opts = {}) {
    const car = this.active;
    if (!car) return;
    this.updateCar(car, dt, input, world, now, opts);
  }

  updateCar(car, dt, input, world, now, opts = {}) {
    if (!car || car.destroyed) return;
    const flight = !!car.flight;
    const advanced = !!opts.advanced || flight;
    const infiniteFuel = !!opts.infiniteFuel;
    const rally = !!opts.rally;
    const surface = rally && world.getSurfaceInfo ? world.getSurfaceInfo(car.x, car.z) : null;
    const ascend = !!input.ascend;
    const descend = !!input.descend;
    const throttle = input.throttle !== undefined
      ? clamp(input.throttle, -1, 1)
      : ((input.forward ? 1 : 0) - (input.back ? 1 : 0));
    const STEER_SIGN = -1;
    const steerBase = input.steer !== undefined
      ? clamp(input.steer, -1, 1)
      : ((input.right ? 1 : 0) - (input.left ? 1 : 0));
    const steerInput = steerBase * STEER_SIGN;
    const handbrake = !!input.brake;
    const hasFuel = flight || infiniteFuel || car.fuel > 0;
    car.braking = handbrake || (throttle < -0.05 && car.speed > 0.4);
    const airborne = !flight && !car.water && car.onGround === false;
    const prevSpeed = car.speed;

    const mods = car.mods || (car.mods = computeEffectiveModifiers(car.parts));

    if (car.turboInstalled) {
      const wantTurbo = !!input.turbo && hasFuel;
      if (wantTurbo && !car.turboEmpty && car.turboCharge > 0.01) {
        car.turboActive = true;
        car.turboCharge = Math.max(0, car.turboCharge - dt * 0.32);
        if (car.turboCharge <= 0.01) {
          car.turboCharge = 0;
          car.turboActive = false;
          car.turboEmpty = true;
        }
      } else {
        car.turboActive = false;
        if (!wantTurbo) {
          car.turboEmpty = false;
          car.turboCharge = Math.min(1, car.turboCharge + dt * 0.16 * mods.turboRecMult);
        }
      }
    } else {
      car.turboActive = false;
    }

    if (car.hitCooldown > 0) car.hitCooldown -= dt;
    if (car._partHitCooldown > 0) car._partHitCooldown -= dt;

    // Cuenta regresiva de incendio (2.5s) -> explosión estilo Burnout
    if (!flight && !car.water && car.engineState === 'fire' && !car.exploded) {
      car.fireTimer = (car.fireTimer || 0) + dt;
      if (car.fireTimer >= 2.5) {
        this.explodeCar(car, now, opts);
        return;
      }
    } else {
      car.fireTimer = 0;
    }

    const maxSpeed = car.preset.maxSpeed * mods.speedMult * (car.turboActive ? 1.5 : 1);
    const accelBoost = (car.turboActive ? 1.8 : 1) * mods.accelMult;
    const fuelFactor = hasFuel ? 1 : 0;
    if (airborne) {
      // En el aire las ruedas no traccionan: solo arrastre aerodinámico
      car.speed *= Math.pow(0.97, dt);
    } else if (throttle > 0 && fuelFactor) {
      car.speed += car.preset.accel * accelBoost * dt * (1 - clamp(Math.abs(car.speed) / (maxSpeed * 1.08), 0, 0.95));
    } else if (throttle < 0) {
      car.speed -= car.preset.brake * mods.brakeMult * dt * (car.speed > 0 ? 1 : 0.45);
    } else {
      car.speed *= Math.pow(0.62, dt);
    }

    if (handbrake && !flight && !airborne) car.speed *= Math.pow(0.12, dt);
    if (Math.abs(car.speed) < 0.03) car.speed = 0;

    const maxReverse = maxSpeed * 0.38;
    car.speed = clamp(car.speed, -maxReverse, maxSpeed);
    if (surface && surface.drag > 0) car.speed *= Math.pow(1 - surface.drag, dt);

    const speedRatio = Math.min(1, Math.abs(car.speed) / Math.max(1, maxSpeed));
    const steerStrength = car.preset.turn * mods.turnMult * (0.25 + speedRatio * 0.95) * (surface ? surface.grip : 1) * (airborne ? 0.22 : 1);
    const jitter = !airborne && mods.steerJitter > 0 && Math.abs(car.speed) > 4
      ? Math.sin(now * 0.014) * mods.steerJitter : 0;
    car.steer += (steerInput + jitter - car.steer) * Math.min(1, dt * 8);
    if (Math.abs(car.speed) > 0.2) {
      car.angle += car.steer * steerStrength * dt * (car.speed >= 0 ? 1 : -1);
    }
    // Trompos / giros por impacto fuerte estilo Burnout
    if (Math.abs(car.spinVel || 0) > 0.02) {
      car.angle += car.spinVel * dt;
      car.spinVel *= Math.pow(airborne ? 0.55 : 0.08, dt);
    } else {
      car.spinVel = 0;
    }

    const vx = Math.sin(car.angle) * car.speed + (car.knockX || 0);
    const vz = Math.cos(car.angle) * car.speed + (car.knockZ || 0);
    const nx = car.x + vx * dt;
    const nz = car.z + vz * dt;

    if (flight) {
      const ground = world.getGround(nx, nz, car.y);
      const climb = (ascend ? 1 : 0) - (descend ? 1 : 0);
      const maxAscend = car.params.maxAscend || car.preset.maxAscend || 17;
      const maxDescend = car.params.maxDescend || car.preset.maxDescend || 15;
      const targetVY = climb > 0 ? maxAscend : climb < 0 ? -maxDescend : 0;
      car.verticalSpeed += (targetVY - car.verticalSpeed) * Math.min(1, dt * 3.6);
      if (car.y === undefined) car.y = car.group.position.y;
      car.y += car.verticalSpeed * dt;
      car.groundY = ground;
      const minY = ground + (car.hoverHeight || 0.9) * 0.55;
      const maxY = ground + (car.maxAltitude || 105);
      if (car.y < minY) {
        car.y = minY;
        if (car.verticalSpeed < 0) car.verticalSpeed = 0;
      } else if (car.y > maxY) {
        car.y = maxY;
        if (car.verticalSpeed > 0) car.verticalSpeed = 0;
      }
      car.group.position.y = car.y;
    }

    if (advanced) {
      const result = resolveWorldCollision(car, world, nx, nz);
      if (result.hit) {
        car.x = result.x;
        car.z = result.z;
        if (rally) {
          this.slideAlongWall(car, dt, throttle, result.normal, world, now);
        } else {
          const impact = Math.max(0, -(vx * result.normal.x + vz * result.normal.z));
          const vn = (car.knockX || 0) * result.normal.x + (car.knockZ || 0) * result.normal.z;
          if (vn < 0) {
            car.knockX -= result.normal.x * vn * 1.15;
            car.knockZ -= result.normal.z * vn * 1.15;
          }
          if (impact > 0.8) {
            car.speed *= impact > 5 ? -0.18 : 0.35;
            if (car.hitCooldown <= 0) {
              car.hitCooldown = 0.3;
              this.lastCrimeAt = now;
            }
            // Desgaste Burnout + trompo lateral por golpe en muro
            if (impact > 4.2 && !flight && !car.water) {
              const fx = Math.sin(car.angle), fz = Math.cos(car.angle);
              const dotFwd = fx * result.normal.x + fz * result.normal.z;
              const crossY = fx * result.normal.z - fz * result.normal.x;
              const kind = dotFwd < -0.45 ? 'wall_front' : (dotFwd > 0.45 ? 'wall_rear' : 'wall_side');
              if (impact > 6.5) {
                car.spinVel = clamp((car.spinVel || 0) + Math.sign(crossY || (car.steer || 1)) * Math.min(6.2, impact * 0.32), -7, 7);
              }
              this.applyVehicleImpact(car, kind, impact * 1.45, now, opts);
            }
            if (opts.onWallImpact) opts.onWallImpact(car, impact, result.normal, now);
          }
        }
      } else {
        car.x = nx;
        car.z = nz;
      }
      car.knockX = (car.knockX || 0) * Math.pow(0.04, dt);
      car.knockZ = (car.knockZ || 0) * Math.pow(0.04, dt);
    } else {
      const halfW = (car.params.width || car.preset.width) / 2;
      const halfL = (car.params.length || car.preset.length) / 2;
      const cos = Math.abs(Math.cos(car.angle));
      const sin = Math.abs(Math.sin(car.angle));
      const ex = cos * halfW + sin * halfL;
      const ez = sin * halfW + cos * halfL;
      let blocked = false;
      let hitCollider = null;
      const colliders = world.getCollidersNear({ x: nx, z: nz }, Math.max(ex, ez) + 3);
      for (const c of colliders) {
        if (nx + ex > c.min.x && nx - ex < c.max.x && nz + ez > c.min.z && nz - ez < c.max.z) {
          blocked = true;
          hitCollider = c;
          break;
        }
      }
      if (blocked) {
        const impactSpd = Math.abs(car.speed || 0);
        if (car.hitCooldown <= 0 && impactSpd > 2.2) {
          car.hitCooldown = 0.35;
          this.lastCrimeAt = now;
          const isFront = (car.speed || 0) >= 0;
          const hitKind = hitCollider && (hitCollider.kind === 'rock' || hitCollider.kind === 'tree')
            ? (isFront ? 'wall_front' : 'wall_rear')
            : (isFront ? 'wall_front' : 'wall_rear');
          const severity = Math.min(34, Math.max(4, impactSpd * (hitCollider && hitCollider.kind === 'rock' ? 1.15 : 0.92)));
          this.applyVehicleImpact(car, hitKind, severity, now, opts);
        }
        car.speed *= -0.28;
      } else {
        car.x = nx;
        car.z = nz;
      }

      // Colisión carro contra carro (tráfico y vehículos estacionados) con daño Burnout a ambos
      if (Array.isArray(this.cars) && this.cars.length > 1) {
        const myR = Math.max(halfW, halfL) * 0.72;
        const myFx = Math.sin(car.angle || 0);
        const myFz = Math.cos(car.angle || 0);
        const myVx = myFx * (car.speed || 0);
        const myVz = myFz * (car.speed || 0);
        for (let oi = 0; oi < this.cars.length; oi++) {
          const other = this.cars[oi];
          if (!other || other === car || other.destroyed || other.flight || other.water) continue;
          const ow = (other.params && other.params.width) || (other.preset && other.preset.width) || 2;
          const ol = (other.params && other.params.length) || (other.preset && other.preset.length) || 4;
          const oR = Math.max(ow, ol) * 0.36;
          const dx = car.x - other.x;
          const dz = car.z - other.z;
          const minSep = myR + oR;
          const d2 = dx * dx + dz * dz;
          if (d2 >= minSep * minSep || d2 < 0.0001) continue;
          const d = Math.sqrt(d2);
          const nxN = dx / d;
          const nzN = dz / d;
          const push = (minSep - d) * 0.55;
          car.x += nxN * push;
          car.z += nzN * push;
          other.x -= nxN * push;
          other.z -= nzN * push;

          const oFx = Math.sin(other.angle || 0);
          const oFz = Math.cos(other.angle || 0);
          const relSpd = Math.hypot(myVx - oFx * (other.speed || 0), myVz - oFz * (other.speed || 0));
          if (relSpd > 1.8 && car.hitCooldown <= 0) {
            car.hitCooldown = 0.32;
            const fwdDot = myFx * (-nxN) + myFz * (-nzN);
            const myKind = fwdDot > 0.45 ? 'wall_front' : (fwdDot < -0.45 ? 'wall_rear' : 'side_hit');
            const oFwdDot = oFx * nxN + oFz * nzN;
            const oKind = oFwdDot > 0.45 ? 'wall_front' : (oFwdDot < -0.45 ? 'wall_rear' : 'side_hit');
            const severity = Math.min(36, Math.max(5, relSpd * 0.95));
            this.applyVehicleImpact(car, myKind, severity, now, opts);
            this.applyVehicleImpact(other, oKind, severity * 0.85, now, opts);
            other.knockX = (other.knockX || 0) - nxN * Math.min(12, relSpd * 0.45);
            other.knockZ = (other.knockZ || 0) - nzN * Math.min(12, relSpd * 0.45);
            other.speed = (other.speed || 0) * 0.45;
            car.speed *= -0.25;
            this.lastCrimeAt = now;
          }
          break;
        }
      }
    }

    const currentSurface = rally && world.getSurfaceInfo ? world.getSurfaceInfo(car.x, car.z) : surface;
    const groundY = currentSurface ? currentSurface.height : world.terrain.heightAt(car.x, car.z);
    if (flight) {
      car.group.position.set(car.x, car.y, car.z);
      car.group.rotation.x = clamp(-car.verticalSpeed * 0.012, -0.17, 0.17);
    } else if (car.water) {
      // Flotacion: se mantiene en la superficie del mar, con castigo al salir a tierra
      const waterY = Math.max(groundY, SEA_LEVEL - 0.45);
      const onLand = groundY > SEA_LEVEL + 0.2;
      if (onLand) car.speed *= Math.pow(0.32, dt);
      const bob = Math.sin(now * 2.6) * 0.03;
      car.group.position.set(car.x, waterY + 0.1 + bob, car.z);
      car.group.rotation.x = 0;
    } else {
      // Sandbox abierto Y Rally: suspensión real, cabeceo/alabeo por terreno, saltos y rebotes
      this.updateGroundPhysics(car, dt, world, groundY, rally, throttle, prevSpeed, speedRatio, opts);
    }
    car.group.rotation.y = car.angle;
    if (flight || car.water) car.group.rotation.z = -car.steer * 0.06 * speedRatio;

    if (car.group.userData.update) {
      car.group.userData.update(dt, {
        speed: car.speed,
        steer: car.steer,
        turbo: car.turboActive,
        flight,
        suspOffset: car.suspOffset || 0,
        wheelDroop: car.wheelDroop || 0,
        bodyPitch: car.bodyPitch || 0,
        bodyRoll: car.bodyRoll || 0,
        onGround: car.onGround !== false
      });
    }

    if (flight) {
      car.fuel = car.capacity;
    } else if (infiniteFuel) {
      car.fuel = car.capacity;
    } else if (Math.abs(car.speed) > 0.5 && car.fuel > 0) {
      const consumption = (0.035 + Math.abs(throttle) * 0.22 + Math.abs(car.speed) * 0.0018)
        * (car.turboActive ? 1.8 : 1) * (mods.fuelBurnMult || 1);
      car.fuel = Math.max(0, car.fuel - consumption * dt);
    }
    if (car.fuel <= 0) car.speed *= Math.pow(0.5, dt);
  }

  // Física terrestre: muestreo de 4 puntos del terreno, despegue en crestas de dunas,
  // arco balístico, caída de ruedas en el aire, compresión al aterrizar y rebote natural.
  updateGroundPhysics(car, dt, world, groundY, rally, throttle, prevSpeed, speedRatio, opts = {}) {
    dt = Math.min(Math.max(dt, 0), 0.05);
    if (dt <= 0) return;
    const G = 22;
    const style = car.params.bodyStyle || 'sedan';
    const prof = car.susp || (car.susp = getSuspensionProfile(style, car.params.kit || {}));
    const mods = car.mods || (car.mods = computeEffectiveModifiers(car.parts));
    const heightAt = (x, z) => {
      if (rally && world.getSurfaceInfo) {
        const s = world.getSurfaceInfo(x, z);
        if (s && Number.isFinite(s.height)) return s.height;
      }
      return world.terrain ? world.terrain.heightAt(x, z) : groundY;
    };
    const L = car.params.length || 4.2;
    const W = car.params.width || 1.9;
    const fx = Math.sin(car.angle), fz = Math.cos(car.angle);
    const rx = Math.cos(car.angle), rz = -Math.sin(car.angle);
    const hL = L * 0.42, hW = W * 0.42;
    const hf = heightAt(car.x + fx * hL, car.z + fz * hL);
    const hr = heightAt(car.x - fx * hL, car.z - fz * hL);
    const hR = heightAt(car.x + rx * hW, car.z + rz * hW);
    const hLf = heightAt(car.x - rx * hW, car.z - rz * hW);
    const groundPitch = clamp(Math.atan2(hf - hr, hL * 2), -0.75, 0.75);
    const groundRoll = clamp(Math.atan2(hR - hLf, hW * 2), -0.6, 0.6);
    const targetY = Math.max(groundY, (hf + hr) * 0.5) + 0.03;

    if (!Number.isFinite(car.y)) car.y = car.group.position.y;
    if (!Number.isFinite(car.vy)) car.vy = 0;
    if (car.onGround === undefined) car.onGround = true;
    if (!Number.isFinite(car.pitch)) { car.pitch = groundPitch; car.pitchVel = 0; }
    if (!Number.isFinite(car.roll)) { car.roll = groundRoll; car.rollVel = 0; }
    if (!Number.isFinite(car.suspOffset)) { car.suspOffset = 0; car.suspVel = 0; }
    if (!Number.isFinite(car.wheelDroop)) car.wheelDroop = 0;
    const travel = prof.travel * (mods.suspTravelMult || 1);
    car.landed = false;

    if (car.onGround) {
      // Gravedad en pendientes: cuesta arriba frena, cuesta abajo acelera
      car.speed -= Math.sin(groundPitch) * 9.8 * prof.slope * (mods.slopeMult || 1) * dt;
      const ballisticVy = car.vy - G * dt;
      const ballisticY = car.y + ballisticVy * dt;
      const gap = ballisticY - targetY;
      if (gap > 0.06 && Math.abs(car.speed) > 5 && car.vy > 0.8) {
        // Despegue en la cresta de la duna: conserva el impulso vertical de la rampa
        car.onGround = false;
        car.airTime = 0;
        car.vy = Math.min(12.5, ballisticVy * prof.launch);
        car.y = ballisticY;
        car.pitchVel = (car.pitchVel || 0) * 0.5;
        // Acrobacia: si entras girando fuerte a una duna rápida, induce un giro/roll estilo Burnout
        if (Math.abs(car.steer) > 0.65 && Math.abs(car.speed) > 16) {
          car.airRollVel = clamp(-car.steer * (Math.abs(car.speed) / 14) * 1.1, -3.4, 3.4);
          car.spinVel = clamp((car.spinVel || 0) + car.steer * 1.6, -5, 5);
        } else {
          car.airRollVel = 0;
        }
      } else if (gap > 0.18 && Math.abs(car.speed) > 9) {
        // El suelo cae más rápido que la gravedad (borde/bajada abrupta)
        car.onGround = false;
        car.airTime = 0;
        car.vy = ballisticVy;
        car.y = ballisticY;
      } else {
        const terrainVy = clamp((targetY - car.y) / dt, -16, 12);
        // Excitación de suspensión: el terreno acelerando hacia arriba comprime el chasis
        const dVy = terrainVy - car.vy;
        car.suspVel -= clamp(dVy, -8, 8) * 0.06;
        car.vy = terrainVy;
        car.y = targetY;
      }
    }

    if (!car.onGround) {
      car.airTime = (car.airTime || 0) + dt;
      car.vy -= G * dt;
      car.y += car.vy * dt;
      // El morro sigue el arco; el piloto corrige con acelerador (arriba) o freno (abajo)
      const arcPitch = Math.atan2(car.vy, Math.max(4, Math.abs(car.speed))) * 0.55;
      const pilot = throttle * prof.air * (mods.airCtrlMult || 1) * 0.5;
      const pAcc = (arcPitch - car.pitch) * 5 + pilot - car.pitchVel * 2.2;
      car.pitchVel += pAcc * dt;
      car.pitch = clamp(car.pitch + car.pitchVel * dt, -0.85, 0.85);
      if (Math.abs(car.airRollVel || 0) > 0.05) {
        car.roll += car.airRollVel * dt;
        car.airRollVel *= Math.pow(0.7, dt);
      } else {
        car.rollVel += (-car.roll * 3 - car.rollVel * 2) * dt;
        car.roll = clamp(car.roll + car.rollVel * dt, -0.65, 0.65);
      }
      // Ruedas cuelgan al extenderse la suspensión
      car.wheelDroop += (travel * 0.5 - car.wheelDroop) * Math.min(1, dt * 10);
      const sAcc = -prof.k * (car.suspOffset - travel * 0.18) - prof.c * car.suspVel;
      car.suspVel += sAcc * dt;
      car.suspOffset += car.suspVel * dt;

      if (car.y <= targetY) {
        // Aterrizaje: impacto normal a la pendiente (caer alineado con la bajada amortigua)
        const impact = Math.max(0, car.speed * Math.sin(groundPitch) - car.vy * Math.cos(groundPitch));
        const pitchErr = groundPitch - car.pitch;
        car.y = targetY;
        car.onGround = true;
        car.landed = true;
        car.lastImpact = impact;
        car.suspVel -= impact * 0.55;
        car.pitchVel += pitchErr * 4;
        car.wheelDroop *= 0.3;
        // Aterrizar chueco cuesta velocidad y desgasta suspensión/carrocería
        const rollErr = Math.abs(((car.roll % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        const landedUpsideDown = rollErr > 1.25;
        car.speed *= 1 - Math.min(0.45, Math.abs(pitchErr) * 0.45 + impact * 0.008 + (landedUpsideDown ? 0.25 : 0));
        if (landedUpsideDown) {
          car.roll = Math.sign(car.roll || 1) * 1.1;
          car.spinVel = clamp((car.spinVel || 0) + (Math.random() < 0.5 ? -3.2 : 3.2), -6, 6);
          this.applyVehicleImpact(car, 'rollover', Math.max(10, impact * 1.2), performance.now(), opts);
        } else if (impact > 9.5 || (impact > 6.5 && Math.abs(pitchErr) > 0.38)) {
          const stab = Math.max(0.65, mods.suspStabilityMult || 1);
          this.applyVehicleImpact(car, 'landing_hard', ((impact - 5.5) * 1.1) / stab, performance.now(), opts);
        }
        car.airRollVel = 0;
        if (impact > 4.5) {
          // Rebote natural de llantas y resortes (1-2 rebotes que se apagan solos)
          car.vy = Math.min(6.5, impact * prof.rest);
          car.onGround = false;
          car.y = targetY + 0.01;
        } else {
          car.vy = 0;
        }
        if (opts.onLanding) opts.onLanding(car, impact, car.airTime || 0);
        car.airTime = 0;
      }
    }

    if (car.onGround) {
      // Carrocería sigue la superficie con muelle amortiguado (cabeceo y alabeo)
      const pAcc = (groundPitch - car.pitch) * 70 - car.pitchVel * 13;
      car.pitchVel += pAcc * dt;
      car.pitch = clamp(car.pitch + car.pitchVel * dt, -0.8, 0.8);
      const rAcc = (groundRoll - car.roll) * 70 - car.rollVel * 13;
      car.rollVel += rAcc * dt;
      car.roll = clamp(car.roll + car.rollVel * dt, -0.6, 0.6);
      car.wheelDroop += (0 - car.wheelDroop) * Math.min(1, dt * 14);
      const sAcc = -prof.k * car.suspOffset - prof.c * car.suspVel;
      car.suspVel += sAcc * dt;
      car.suspOffset += car.suspVel * dt;
    }
    if (car.suspOffset < -travel) { car.suspOffset = -travel; if (car.suspVel < 0) car.suspVel *= -0.3; }
    if (car.suspOffset > travel * 0.5) { car.suspOffset = travel * 0.5; if (car.suspVel > 0) car.suspVel = 0; }

    // Squat al acelerar / clavada al frenar y balanceo en curva (solo chasis)
    const longAcc = (car.speed - prevSpeed) / dt;
    let pitchTarget = clamp(-longAcc * 0.006 * prof.pitch, -0.09, 0.09);
    if ((style === 'moto' || style === 'atv4x4') && car.onGround && car.turboActive && Math.abs(car.speed) < 16) {
      pitchTarget -= 0.16; // caballito con turbo
    }
    pitchTarget += clamp(car.suspVel * 0.01, -0.04, 0.04);
    car.bodyPitch = (car.bodyPitch || 0) + (pitchTarget - (car.bodyPitch || 0)) * Math.min(1, dt * 8);
    const rollTarget = (car.onGround ? -car.steer * speedRatio * prof.roll : 0) + (mods.leanBias || 0);
    car.bodyRoll = (car.bodyRoll || 0) + (rollTarget - (car.bodyRoll || 0)) * Math.min(1, dt * 6);

    car.groundY = groundY;
    car.group.position.set(car.x, car.y, car.z);
    if (car.group.rotation.order !== 'YXZ') car.group.rotation.order = 'YXZ';
    car.group.rotation.x = -car.pitch;
    car.group.rotation.z = car.roll;
  }

  // Aplica desgaste por impacto a las 6 partes y dispara fuego/explosión si llega a 0%
  applyVehicleImpact(car, kind = 'wall_front', severity = 10, now = performance.now(), opts = {}) {
    if (!car || car.destroyed || car.exploded || car.flight || car.water) return null;
    if ((car._partHitCooldown || 0) > 0 && severity < 18) return null;
    car._partHitCooldown = 0.22;
    const res = applyImpactWear(car.parts, kind, severity);
    car.parts = res.parts;
    car.mods = computeEffectiveModifiers(car.parts);
    car.engineState = car.mods.engineState;
    car.health = Math.round(car.maxHealth * (car.mods.overallHealth / 100));
    car.damaged = car.mods.overallHealth < 98;
    car.lastDamage = res.totalDamage;
    car.lastDamageAt = now;

    // Abolladura sutil visual en chasis al acumular daño (cero creación de geometría)
    const ch = car.group && car.group.userData && car.group.userData.chassis;
    if (ch) {
      const bodyDmg = 1 - (car.parts.wear.body / 100);
      ch.scale.set(1 - bodyDmg * 0.04, 1 - bodyDmg * 0.05, 1 - bodyDmg * 0.03);
    }

    if (opts.onPartDamage) opts.onPartDamage(car, res, kind, severity);
    if (res.exploded || (car.engineState === 'fire' && severity > 16)) {
      this.explodeCar(car, now, opts);
    }
    return res;
  }

  // Explosión estilo Burnout: chasis calcinado, impulso explosivo y callback para FX/expulsar jugador
  explodeCar(car, now = performance.now(), opts = {}) {
    if (!car || car.exploded) return;
    car.exploded = true;
    car.destroyed = true;
    car.engineState = 'exploded';
    car.health = 0;
    car.speed = 0;
    car.turboActive = false;
    if (car.parts && car.parts.wear) {
      car.parts.wear.engine = 0;
      car.parts.wear.body = Math.min(car.parts.wear.body, 10);
      car.parts.wear.chassis = Math.min(car.parts.wear.chassis, 15);
    }
    car.mods = computeEffectiveModifiers(car.parts);
    car.vy = 7.2;
    car.onGround = false;
    car.spinVel = (Math.random() < 0.5 ? -1 : 1) * 4.2;

    // Calcinar visualmente el chasis
    const ch = car.group && car.group.userData && car.group.userData.chassis;
    if (ch) {
      ch.traverse((m) => {
        if (m.isMesh && m.material && m.material.color) {
          if (!m.userData._origColor) m.userData._origColor = m.material.color.getHex();
          m.material.color.setHex(0x1b1d22);
        }
      });
    }
    if (opts.onExplode) opts.onExplode(car, now);
  }

  damageCar(car, amount, source, now, cooldownMs = 280) {
    if (!car || car.destroyed || !Number.isFinite(amount) || amount <= 0) return 0;
    if (now - (car.lastDamageAt || -100000) < cooldownMs) return 0;
    const applied = Math.min(car.health, amount);
    car.health = Math.max(0, car.health - amount);
    car.damage = (car.damage || 0) + applied;
    car.lastDamageAt = now;
    car.lastDamage = applied;
    car.lastHitBy = source || null;
    car.damaged = true;
    if (car.health <= 0) {
      car.health = 0;
      car.destroyed = true;
      car.speed = 0;
      car.knockX = 0;
      car.knockZ = 0;
      car.turboActive = false;
    }
    return applied;
  }

  repairCar(car, partId = 'all') {
    if (!car) return;
    car.parts = repairPartState(car.parts, partId);
    car.mods = computeEffectiveModifiers(car.parts);
    car.engineState = car.mods.engineState;
    car.health = Math.max(1, Math.round((car.maxHealth || BODY_HEALTH[car.params.bodyStyle] || 100) * (car.mods.overallHealth / 100)));
    if (partId === 'all' || car.mods.overallHealth > 20) {
      car.destroyed = false;
      car.exploded = false;
      car.fireTimer = 0;
      const ch = car.group && car.group.userData && car.group.userData.chassis;
      if (ch) {
        ch.scale.set(1, 1, 1);
        ch.traverse((m) => {
          if (m.isMesh && m.material && m.material.color && m.userData._origColor != null) {
            m.material.color.setHex(m.userData._origColor);
          }
        });
      }
    }
    car.damaged = car.mods.overallHealth < 98;
    car.lastDamageAt = -100000;
    car.lastHitBy = null;
    car.lastDamage = 0;
    car.speed = 0;
    car.knockX = 0;
    car.knockZ = 0;
    car.spinVel = 0;
    car.group.visible = true;
  }

  slideAlongWall(car, dt, throttle, hitNormal, world, now) {
    const n = (world && world.getWallNormal)
      ? (world.getWallNormal(car.x, car.z) || hitNormal)
      : hitNormal;
    const fx = Math.sin(car.angle);
    const fz = Math.cos(car.angle);
    const vx = fx * car.speed + (car.knockX || 0);
    const vz = fz * car.speed + (car.knockZ || 0);
    const vn = vx * n.x + vz * n.z;
    if (vn < 0) {
      // v_slide = v - (v·n)*n con rebote leve y amortiguacion
      let svx = vx - n.x * vn * 1.15;
      let svz = vz - n.z * vn * 1.15;
      svx *= 0.93;
      svz *= 0.93;
      const fwd = svx * fx + svz * fz;
      car.speed = fwd;
      car.knockX = svx - fx * fwd;
      car.knockZ = svz - fz * fwd;
      // asistencia de angulo hacia la tangente del muro
      const target = Math.atan2(-n.z, n.x);
      let d = target - car.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const maxTurn = 2.6 * dt;
      car.angle += Math.max(-maxTurn, Math.min(maxTurn, d));
      while (car.angle > Math.PI) car.angle -= Math.PI * 2;
      while (car.angle < -Math.PI) car.angle += Math.PI * 2;
    } else {
      car.speed *= 0.985;
      car.knockX = (car.knockX || 0) * 0.7;
      car.knockZ = (car.knockZ || 0) * 0.7;
    }
    if (car.hitCooldown <= 0) {
      car.hitCooldown = 0.28;
      if (Math.abs(car.speed) < 2.2 && Math.abs(throttle) < 0.5) {
        car.speed = -2.6;
        car.knockX += n.x * 1.4;
        car.knockZ += n.z * 1.4;
      }
    }
  }

  getDashboard() {
    const car = this.active;
    if (!car) return null;
    const maxSpeed = car.preset.maxSpeed * (car.turboActive ? 1.5 : 1);
    const kmh = Math.abs(car.speed) * 3.6;
    const ratio = clamp(Math.abs(car.speed) / maxSpeed, 0, 1);
    const rpm = 800 + ratio * 6200;
    let gear = 'N';
    if (car.speed < -0.5) gear = 'R';
    else if (car.speed > 0.5) gear = String(Math.min(5, 1 + Math.floor(ratio * 5)));
    return {
      speed: kmh,
      rpm,
      maxRpm: 7000,
      ratio,
      fuel: car.fuel,
      capacity: car.capacity,
      fuelRatio: car.flight ? 1 : clamp(car.fuel / car.capacity, 0, 1),
      gear: car.flight ? 'V' : gear,
      flight: !!car.flight,
      altitude: car.flight ? Math.max(0, car.y - (car.groundY || 0)) : 0,
      maxAltitude: car.maxAltitude || 105,
      verticalSpeed: car.flight ? (car.verticalSpeed || 0) : 0,
      stolen: car.stolen,
      preset: car.preset,
      turboInstalled: !!car.turboInstalled,
      turboActive: !!car.turboActive,
      turboCharge: car.turboCharge,
      overallHealth: car.mods ? car.mods.overallHealth : 100,
      engineState: car.engineState || 'ok',
      parts: car.parts || null,
      fireCountdown: car.engineState === 'fire' ? Math.max(0, 2.5 - (car.fireTimer || 0)) : 0,
      exploded: !!car.exploded
    };
  }
}
