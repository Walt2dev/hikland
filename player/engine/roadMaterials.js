// roadMaterials.js - Materiales y texturas procedurales para la red vial.
// Se generan una sola vez y se comparten entre chunks (userData.shared).
import * as THREE from 'three';
import { ROAD_CLASSES, roadClass } from './roadClasses.js';
import { COZY_PALETTE } from './cozyPalette.js';

let cache = null;

function rngFactory(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  };
}

function canvasTexture(size, painter) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  painter(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.userData.shared = true;
  return texture;
}

function makeAsphaltTexture() {
  return canvasTexture(256, (ctx, size) => {
    const rng = rngFactory(0x51a5f00d);
    ctx.fillStyle = COZY_PALETTE.asphaltTexHex;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2600; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 0.4 + rng() * 1.4;
      const v = 78 + Math.floor(rng() * 100);
      ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.08 + rng() * 0.22) + ')';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(45,45,45,0.22)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 10; i++) {
      let x = rng() * size;
      let y = rng() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rng() - 0.5) * 34;
        y += (rng() - 0.5) * 34;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

function makeConcreteTexture() {
  return canvasTexture(256, (ctx, size) => {
    const rng = rngFactory(0xc0c0a55);
    ctx.fillStyle = COZY_PALETTE.sidewalkTexHex;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3800; i++) {
      const v = 160 + Math.floor(rng() * 70);
      ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 4) + ',' + (0.08 + rng() * 0.22) + ')';
      ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1 + rng() * 2);
    }
    ctx.strokeStyle = 'rgba(105,105,100,0.55)';
    ctx.lineWidth = 2;
    const step = size / 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }
  });
}

function makePaintTexture() {
  return canvasTexture(128, (ctx, size) => {
    const rng = rngFactory(0x9a1e5e11);
    ctx.fillStyle = '#f1f1e8';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      const v = 175 + Math.floor(rng() * 60);
      ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.08 + rng() * 0.25) + ')';
      ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 3, 1 + rng() * 3);
    }
  });
}

export function getRoadMaterials(quality = 'media') {
  if (cache) return cache;
  const asphaltTex = makeAsphaltTexture();
  const concreteTex = makeConcreteTexture();
  const paintTex = makePaintTexture();
  const asphalt = {};
  for (const key of Object.keys(ROAD_CLASSES)) {
    const def = roadClass(key);
    const material = new THREE.MeshLambertMaterial({
      map: asphaltTex || null,
      color: asphaltTex ? def.tint : COZY_PALETTE.asphaltFallback,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1
    });
    material.userData.shared = true;
    asphalt[key] = material;
  }
  const sidewalk = new THREE.MeshLambertMaterial({ map: concreteTex || null, color: concreteTex ? COZY_PALETTE.sidewalkTint : COZY_PALETTE.sidewalkFallback });
  sidewalk.userData.shared = true;
  const curb = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.curb, side: THREE.DoubleSide });
  curb.userData.shared = true;
  const paintWhite = new THREE.MeshLambertMaterial({
    map: paintTex || null,
    color: paintTex ? 0xf2f2e8 : 0xf0f0e8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    transparent: !!paintTex,
    opacity: 0.95
  });
  paintWhite.userData.shared = true;
  const paintYellow = new THREE.MeshLambertMaterial({
    map: paintTex || null,
    color: paintTex ? 0xe8c447 : 0xe8c447,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    transparent: !!paintTex,
    opacity: 0.95
  });
  paintYellow.userData.shared = true;
  const guardrail = new THREE.MeshStandardMaterial({ color: 0x8b949c, metalness: 0.35, roughness: 0.55 });
  guardrail.userData.shared = true;
  const median = new THREE.MeshLambertMaterial({ color: COZY_PALETTE.median });
  median.userData.shared = true;

  cache = {
    asphalt,
    sidewalk,
    curb,
    paintWhite,
    paintYellow,
    guardrail,
    median,
    quality
  };
  // Las vias no llevan contorno cel (se verian lineas por chunk).
  for (const mat of Object.values(cache.asphalt)) mat.userData.outlineParameters = { alpha: 0 };
  for (const mat of [sidewalk, curb, paintWhite, paintYellow, guardrail, median]) mat.userData.outlineParameters = { alpha: 0 };
  return cache;
}
