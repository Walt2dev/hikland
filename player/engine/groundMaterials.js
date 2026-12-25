// groundMaterials.js - Suelos procedurales multi-superficie de alto detalle (1 draw call por chunk).
// Mezcla orgánicamente en coordenadas del mundo: Pasto, Grava/Roca, Pavimento urbano/Adoquín y Arena (desierto/playa).

import * as THREE from 'three';

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

// Calcula los pesos de superficie [pasto, grava, pavimento, arena] en cualquier punto (wx, wz)
export function computeSurfaceWeights(terrain, wx, wz, y, slope, zone, region, inSettlement = false) {
  let grass = 0;
  let gravel = 0;
  let pavement = 0;
  let sand = 0;

  const biome = region ? region.biome : zone;
  const seaLevel = 0;

  // 1. Base por bioma / zona
  if (biome === 'desert') {
    sand = 0.92;
    gravel = 0.08;
  } else if (biome === 'tropical_coast' || biome === 'coast') {
    if (y < seaLevel + 3.2) {
      sand = 0.92;
      grass = 0.08;
    } else {
      grass = 0.65;
      sand = 0.35;
    }
  } else if (biome === 'urban_coast' || zone === 'city') {
    pavement = 0.74;
    grass = 0.18;
    gravel = 0.08;
  } else if (biome === 'cold_plateau') {
    gravel = 0.68;
    grass = 0.32;
  } else if (biome === 'highland' || zone === 'mountain') {
    if (y > 26) {
      gravel = 0.92;
      grass = 0.08;
    } else if (y > 14) {
      gravel = 0.68;
      grass = 0.32;
    } else {
      grass = 0.62;
      gravel = 0.38;
    }
  } else if (biome === 'wasteland') {
    gravel = 0.64;
    sand = 0.24;
    grass = 0.12;
  } else if (biome === 'sacred') {
    grass = 0.72;
    pavement = 0.16;
    gravel = 0.12;
  } else {
    // river_valley, countryside, village, rural: praderas frondosas de pasto
    grass = 0.88;
    gravel = 0.12;
  }

  // 2. Playa Hermosa y orillas de agua -> arena dorada natural
  if (y < seaLevel + 2.15) {
    const shore = clamp(1 - (y - (seaLevel - 0.5)) / 2.65, 0, 1);
    sand += shore * 1.45;
    grass *= (1 - shore * 0.78);
    pavement *= (1 - shore * 0.65);
  }
  // Explanada del malecón de Ensenarua
  if (wx >= 726 && wx <= 872 && wz >= 96 && wz <= 118) {
    pavement += 1.4;
    sand *= 0.15;
  }
  // Playa Hermosa explícita
  if (wx >= 874 && wx <= 1068 && wz >= 62 && wz <= 134) {
    sand += 1.8;
    grass *= 0.1;
    pavement *= 0.1;
  }

  // 3. Ciudades, villas y cercanía a vialidades -> pavimento y bordes de grava
  if (inSettlement) {
    pavement += 0.95;
    grass *= 0.45;
  }
  if (terrain && terrain.roadMask) {
    const rm = terrain.roadMask(wx, wz);
    if (rm > 0.04) {
      pavement += rm * 1.85;
      gravel += (1 - rm) * rm * 0.6;
      grass *= (1 - rm * 0.85);
      sand *= (1 - rm * 0.7);
    }
  } else if (terrain && terrain.roadDistance) {
    const rd = terrain.roadDistance(wx, wz);
    if (rd < 5.5) {
      const t = clamp(1 - rd / 5.5, 0, 1);
      pavement += t * 1.5;
      gravel += t * 0.45;
      grass *= (1 - t * 0.75);
    }
  }

  // 4. Laderas empinadas de montañas y cerros -> grava y piedra expuesta
  if (slope > 0.24) {
    const rocky = clamp((slope - 0.24) / 0.45, 0, 1);
    gravel += rocky * 1.55;
    grass *= (1 - rocky * 0.82);
    pavement *= (1 - rocky * 0.85);
    sand *= (1 - rocky * 0.45);
  }

  const sum = grass + gravel + pavement + sand;
  if (sum <= 0.0001) return [1, 0, 0, 0];
  return [grass / sum, gravel / sum, pavement / sum, sand / sum];
}

// Crea el material de terreno multi-superficie con shader procedural en coordenadas de mundo (0 costuras entre chunks)
export function createTerrainMaterial(quality = 'media') {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.userData.shared = true;
  mat.userData.outlineParameters = { alpha: 0 };
  mat.userData.seasonUniform = { value: 0 }; // 0=spring, 1=summer, 2=autumn, 3=winter
  const highDetail = quality !== 'baja';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSeasonMode = mat.userData.seasonUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aSurface;
        varying vec4 vSurface;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSurface = aSurface;
        vec4 hkWp = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = hkWp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSeasonMode;
        varying vec4 vSurface;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        float hkHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float hkNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hkHash(i), hkHash(i + vec2(1.0, 0.0)), u.x),
            mix(hkHash(i + vec2(0.0, 1.0)), hkHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float hkFbm2(vec2 p) {
          return hkNoise(p) * 0.65 + hkNoise(p * 2.13 + vec2(11.7, 5.3)) * 0.35;
        }
        vec2 hkHash2(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453123);
        }
        // Losa/adoquín rústico irregular (Voronoi 3x3 rápido): x=distancia a junta, y=id de piedra, z=distancia al centro
        vec3 hkCobble(vec2 x) {
          vec2 n = floor(x);
          vec2 f = fract(x);
          vec2 mg, mr;
          float md = 8.0;
          float cellId = 0.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hkHash2(n + g) * 0.78 + 0.11;
              vec2 r = g + o - f;
              float d = dot(r, r);
              if (d < md) {
                md = d;
                mr = r;
                mg = g;
                cellId = hkHash(n + g);
              }
            }
          }
          float edge = 8.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = mg + vec2(float(i), float(j));
              vec2 o = hkHash2(n + g) * 0.78 + 0.11;
              vec2 r = g + o - f;
              if (dot(mr - r, mr - r) > 0.0001) {
                edge = min(edge, dot(0.5 * (mr + r), normalize(r - mr)));
              }
            }
          }
          return vec3(edge, cellId, sqrt(md));
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 wp = vWorldPos.xz;
        vec4 w = vSurface;
        float wSum = w.x + w.y + w.z + w.w;
        if (wSum < 0.001) w = vec4(1.0, 0.0, 0.0, 0.0);
        else w /= wSum;

        // 1. PASTO: briznas finas + parches de trébol y luz solar cálida
        float gMacro = hkFbm2(wp * 0.09);
        float gBlade = hkNoise(wp * 2.35);
        float gFine = ${highDetail ? 'hkNoise(wp * 6.8)' : '0.5'};
        vec3 grassSpring = mix(vec3(0.28, 0.46, 0.17), vec3(0.45, 0.62, 0.23), gMacro);
        vec3 grassAutumn = mix(vec3(0.46, 0.42, 0.18), vec3(0.62, 0.48, 0.21), gMacro);
        vec3 grassWinter = mix(vec3(0.50, 0.56, 0.53), vec3(0.76, 0.80, 0.82), gMacro);
        vec3 grassBase = uSeasonMode > 2.5 ? grassWinter : (uSeasonMode > 1.5 ? grassAutumn : grassSpring);
        vec3 colGrass = grassBase * (0.82 + gBlade * 0.24 + (gFine - 0.5) * 0.14);

        // 2. GRAVA Y ROCA: piedritas angulosas + tierra cálida de sendero
        float grMacro = hkFbm2(wp * 0.14);
        float grPebble = hkNoise(wp * 3.8);
        float grSpeck = ${highDetail ? 'hkHash(floor(wp * 8.5))' : '0.5'};
        vec3 gravelBase = mix(vec3(0.41, 0.36, 0.31), vec3(0.57, 0.50, 0.43), grMacro);
        float pebbleLift = smoothstep(0.62, 0.92, grPebble) * 0.18 - smoothstep(0.08, 0.32, 1.0 - grPebble) * 0.12;
        vec3 colGravel = gravelBase * (0.86 + pebbleLift + (grSpeck - 0.5) * 0.16);

        // 3. PAVIMENTO RÚSTICO / LAJAS DE PIEDRA: empedrado irregular estilo RPG con juntas terrosas y musgo sutil
        vec2 warp = (vec2(hkNoise(wp * 0.35), hkNoise(wp * 0.35 + vec2(7.3, 19.1))) - 0.5) * 0.28;
        vec3 cobble = hkCobble(wp * 0.68 + warp);
        float edgeDist = cobble.x;
        float stoneId = cobble.y;
        float centerDist = cobble.z;
        float stoneMask = smoothstep(0.032, 0.095, edgeDist);
        float bevel = smoothstep(0.03, 0.19, edgeDist);
        float pMacro = hkFbm2(wp * 0.22);
        float pGrain = ${highDetail ? 'hkNoise(wp * 5.2)' : '0.5'};
        vec3 stoneWarm = vec3(0.55, 0.51, 0.45);   // #8c8273 taupe cálido
        vec3 stoneCool = vec3(0.44, 0.42, 0.39);   // #706b63 gris piedra
        vec3 stoneOchre = vec3(0.58, 0.52, 0.42);  // #94856b ocre suave
        vec3 slabCol = mix(stoneCool, stoneWarm, stoneId);
        slabCol = mix(slabCol, stoneOchre, smoothstep(0.62, 0.94, hkHash(vec2(stoneId * 31.7, 4.3))) * 0.65);
        slabCol *= 0.88 + pMacro * 0.16 + (pGrain - 0.5) * 0.14;
        slabCol *= 0.90 + bevel * 0.14 - centerDist * 0.08;
        // Juntas oscuras de tierra/mortero con toque sutil de musgo
        float mossPatch = smoothstep(0.52, 0.86, hkFbm2(wp * 0.48 + vec2(3.1, 9.7)));
        vec3 mortarCol = mix(vec3(0.20, 0.18, 0.15), vec3(0.22, 0.26, 0.16), mossPatch * 0.55);
        vec3 colPavement = mix(mortarCol, slabCol, stoneMask);

        // 4. ARENA (Desierto y Playa): ondas esculpidas por el viento + destello mineral sutil
        float ripplePhase = wp.x * 1.45 + wp.y * 0.72 + hkNoise(wp * 0.18) * 3.8;
        float ripple = sin(ripplePhase) * 0.5 + 0.5;
        float sandMacro = hkFbm2(wp * 0.07);
        float sandSpark = ${highDetail ? 'smoothstep(0.92, 1.0, hkHash(floor(wp * 9.0))) * 0.18' : '0.0'};
        vec3 sandWarm = mix(vec3(0.79, 0.68, 0.47), vec3(0.91, 0.80, 0.58), sandMacro);
        // Arena húmeda más oscura cerca del agua
        float wetShore = 1.0 - smoothstep(-0.2, 1.1, vWorldPos.y);
        sandWarm = mix(sandWarm, sandWarm * vec3(0.74, 0.72, 0.68), wetShore * 0.55);
        vec3 colSand = sandWarm * (0.91 + ripple * 0.12) + vec3(sandSpark);

        // Combina las 4 superficies y armoniza con el tinte regional del vertex color
        vec3 surfaceCol = colGrass * w.x + colGravel * w.y + colPavement * w.z + colSand * w.w;
        float slopeDark = clamp(0.84 + vWorldNormal.y * 0.18, 0.76, 1.04);
        diffuseColor.rgb = mix(diffuseColor.rgb * surfaceCol * 1.65, surfaceCol, 0.62) * slopeDark;`
      );
  };
  mat.customProgramCacheKey = () => 'hikland_multisurface_ground_rustic_' + (highDetail ? 'hi' : 'lo');
  return mat;
}

// Textura procedural de pasto frondoso para parques y áreas verdes
export function createParkGrassTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  let s = 0x7a129e31 >>> 0;
  const rng = () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return (s >>> 0) / 4294967296;
  };
  ctx.fillStyle = '#538e42';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const len = 3 + rng() * 6;
    const g = 115 + Math.floor(rng() * 75);
    const r = Math.floor(g * (0.52 + rng() * 0.16));
    const b = Math.floor(g * (0.34 + rng() * 0.12));
    ctx.strokeStyle = `rgba(${r},${g},${b},0.65)`;
    ctx.lineWidth = 1 + rng() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 3, y - len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  tex.userData.shared = true;
  return tex;
}
