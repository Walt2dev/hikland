// vehicles.js - Autos procedurales, conduccion arcade, combustible y tablero.

import * as THREE from 'three';
import { clamp, hashSeed, mulberry32, SEA_LEVEL } from './terrain.js';
import { createVehicle } from './vehicleFactory.js?v=20261224workshop';
import { resolveWorldCollision } from './vehicleCollision.js';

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
  tractor: 190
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
  tractor: 3300
};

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
      ...overrides
    };
    if (preset.frontWheelRadius) p.frontWheelRadius = preset.frontWheelRadius;
    if (preset.rearWheelRadius) p.rearWheelRadius = preset.rearWheelRadius;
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
      knockZ: 0
    };
    for (const mesh of group.userData.hitMeshes || []) {
      mesh.userData = { kind: 'vehicle', car };
    }
    car.hitMeshes = group.userData.hitMeshes || [];
    group.userData.car = car;
    group.position.set(car.x, flight ? car.y : y + 0.03, car.z);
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
    const preset = this.getPreset(params.bodyStyle || 'sedan') || {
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
          car.turboCharge = Math.min(1, car.turboCharge + dt * 0.16);
        }
      }
    } else {
      car.turboActive = false;
    }

    if (car.hitCooldown > 0) car.hitCooldown -= dt;

    const maxSpeed = car.preset.maxSpeed * (car.turboActive ? 1.5 : 1);
    const accelBoost = car.turboActive ? 1.8 : 1;
    const fuelFactor = hasFuel ? 1 : 0;
    if (throttle > 0 && fuelFactor) {
      car.speed += car.preset.accel * accelBoost * dt * (1 - clamp(Math.abs(car.speed) / (maxSpeed * 1.08), 0, 0.95));
    } else if (throttle < 0) {
      car.speed -= car.preset.brake * dt * (car.speed > 0 ? 1 : 0.45);
    } else {
      car.speed *= Math.pow(0.62, dt);
    }

    if (handbrake && !flight) car.speed *= Math.pow(0.12, dt);
    if (Math.abs(car.speed) < 0.03) car.speed = 0;

    const maxReverse = maxSpeed * 0.38;
    car.speed = clamp(car.speed, -maxReverse, maxSpeed);
    if (surface && surface.drag > 0) car.speed *= Math.pow(1 - surface.drag, dt);

    const speedRatio = Math.min(1, Math.abs(car.speed) / maxSpeed);
    const steerStrength = car.preset.turn * (0.25 + speedRatio * 0.95) * (surface ? surface.grip : 1);
    car.steer += (steerInput - car.steer) * Math.min(1, dt * 8);
    if (Math.abs(car.speed) > 0.2) {
      car.angle += car.steer * steerStrength * dt * (car.speed >= 0 ? 1 : -1);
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
      const colliders = world.getCollidersNear({ x: nx, z: nz }, Math.max(ex, ez) + 3);
      for (const c of colliders) {
        if (nx + ex > c.min.x && nx - ex < c.max.x && nz + ez > c.min.z && nz - ez < c.max.z) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        car.speed *= -0.22;
        if (car.hitCooldown <= 0) {
          car.hitCooldown = 0.35;
          this.lastCrimeAt = now;
        }
      } else {
        car.x = nx;
        car.z = nz;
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
    } else if (rally) {
      const targetY = groundY + 0.03;
      car.vy = (car.vy || 0) - 19 * dt;
      let nextY = car.group.position.y + car.vy * dt;
      if (nextY <= targetY) {
        nextY = targetY;
        car.vy = 0;
        car.onGround = true;
      } else {
        car.onGround = false;
      }
      car.group.position.set(car.x, nextY, car.z);
      car.group.rotation.x = clamp(-(currentSurface ? currentSurface.slope || 0 : 0), -0.22, 0.22);
    } else {
      car.group.position.set(car.x, groundY + 0.03, car.z);
      car.group.rotation.x = 0;
    }
    car.group.rotation.y = car.angle;
    car.group.rotation.z = -car.steer * 0.06 * speedRatio;

    if (car.group.userData.update) {
      car.group.userData.update(dt, { speed: car.speed, steer: car.steer, turbo: car.turboActive, flight });
    }

    if (flight) {
      car.fuel = car.capacity;
    } else if (infiniteFuel) {
      car.fuel = car.capacity;
    } else if (Math.abs(car.speed) > 0.5 && car.fuel > 0) {
      const consumption = (0.035 + Math.abs(throttle) * 0.22 + Math.abs(car.speed) * 0.0018) * (car.turboActive ? 1.8 : 1);
      car.fuel = Math.max(0, car.fuel - consumption * dt);
    }
    if (car.fuel <= 0) car.speed *= Math.pow(0.5, dt);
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

  repairCar(car) {
    if (!car) return;
    car.health = car.maxHealth || BODY_HEALTH[car.params.bodyStyle] || 100;
    car.destroyed = false;
    car.damaged = false;
    car.lastDamageAt = -100000;
    car.lastHitBy = null;
    car.lastDamage = 0;
    car.speed = 0;
    car.knockX = 0;
    car.knockZ = 0;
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
      turboCharge: car.turboCharge
    };
  }
}
