// facecapHead.js - Cargador cacheado y controlador de 52 blendshapes ARKit para player/models/facecap.glb
// Se carga UNA sola vez en segundo plano (sin bloquear FPS ni el inicio), comparte geometría entre
// todos los personajes (jugador y NPCs) y actualiza parpadeo natural + lip-sync al hablar.

import * as THREE from 'three';

let _gltfPromise = null;
let _templateRoot = null;
let _templateMeta = null;
let _sharedRenderer = null;
let _loadFailed = false;
const _pendingUpgrades = new Set();

const DEFAULT_MODEL_URL = './models/facecap.glb';
const DEFAULT_BASIS_PATH = '../libs/three/r152/examples/jsm/libs/basis/';

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function normKey(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function setFacecapRenderer(renderer) {
  _sharedRenderer = renderer || _sharedRenderer;
}

export function isFacecapReady() {
  return !!_templateRoot;
}

export function registerFacecapUpgrade(fn) {
  if (typeof fn !== 'function') return () => {};
  if (_templateRoot) {
    try { fn(_templateRoot, _templateMeta); } catch {}
    return () => {};
  }
  _pendingUpgrades.add(fn);
  return () => _pendingUpgrades.delete(fn);
}

// Carga única lazy de facecap.glb usando GLTFLoader + KTX2Loader + MeshoptDecoder
export function initFacecapHead(renderer = null, opts = {}) {
  if (renderer) _sharedRenderer = renderer;
  if (_templateRoot) return Promise.resolve(_templateRoot);
  if (_gltfPromise) return _gltfPromise;
  if (_loadFailed) return Promise.resolve(null);
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve(null);
  }

  const url = opts.url || DEFAULT_MODEL_URL;
  const basisPath = opts.basisPath || DEFAULT_BASIS_PATH;

  _gltfPromise = (async () => {
    try {
      const [
        { GLTFLoader },
        { KTX2Loader },
        { MeshoptDecoder }
      ] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/loaders/KTX2Loader.js'),
        import('three/addons/libs/meshopt_decoder.module.js')
      ]);

      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      try {
        const ktx2 = new KTX2Loader();
        ktx2.setTranscoderPath(basisPath);
        if (_sharedRenderer) {
          try { ktx2.detectSupport(_sharedRenderer); } catch {}
        }
        loader.setKTX2Loader(ktx2);
      } catch (e) {
        console.warn('facecapHead: KTX2Loader no disponible:', e);
      }
      loader.setMeshoptDecoder(MeshoptDecoder);

      const gltf = await loader.loadAsync(url);
      const scene = gltf && gltf.scene ? gltf.scene : null;
      if (!scene) throw new Error('facecap.glb vacío');

      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      // Centrar y guardar metadata de escala normalizada
      _templateRoot = scene;
      _templateMeta = {
        size,
        center,
        maxDim: Math.max(size.x, size.y, size.z, 0.001)
      };

      // Mejorar automáticamente todos los humanoides ya creados en escena
      const list = [..._pendingUpgrades];
      _pendingUpgrades.clear();
      for (const fn of list) {
        try { fn(_templateRoot, _templateMeta); } catch {}
      }
      return _templateRoot;
    } catch (err) {
      _loadFailed = true;
      console.warn('facecapHead: usando rostro procedural fallback:', err && err.message ? err.message : err);
      return null;
    }
  })();

  return _gltfPromise;
}

// Clona la cabeza facecap compartiendo geometrías (muy bajo consumo de VRAM)
// y devuelve un controlador rápido de los 52 morph targets ARKit.
export function cloneFacecapHead(opts = {}) {
  if (!_templateRoot || !_templateMeta) return null;

  const isFemale = !!opts.isFemale;
  const targetHeight = Number.isFinite(opts.targetHeight) ? opts.targetHeight : (isFemale ? 0.298 : 0.312);
  const skinHex = opts.skinColor != null ? opts.skinColor : 0xe8b98f;
  const eyeHex = opts.eyeColor != null ? opts.eyeColor : 0x3b2a1c;
  const detail = opts.detail || 'player';
  const isPlayer = detail === 'player';

  const wrapper = new THREE.Group();
  wrapper.name = 'facecap_head_pivot';

  const inner = _templateRoot.clone(true);
  inner.name = 'facecap_mesh_root';

  // Escalar para que encaje con el cuello de Hikland
  const baseScale = targetHeight / Math.max(0.001, _templateMeta.size.y);
  inner.scale.set(
    baseScale * (isFemale ? 0.94 : 1.00),
    baseScale,
    baseScale * (isFemale ? 0.96 : 1.00)
  );
  // Centrar exactamente en el pivote de la cabeza
  const sx = inner.scale.x;
  const sy = inner.scale.y;
  const sz = inner.scale.z;
  inner.position.set(
    -_templateMeta.center.x * sx,
    -_templateMeta.center.y * sy - 0.008,
    -_templateMeta.center.z * sz + 0.018
  );

  // Recolectar mallas con morph targets y aplicar tono de piel por personaje
  const morphMeshes = [];
  const lookup = new Map();
  const skinTone = new THREE.Color(skinHex);
  const eyeTone = new THREE.Color(eyeHex);

  inner.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = isPlayer;
    obj.receiveShadow = true;
    obj.frustumCulled = false;

    const nm = String(obj.name || '').toLowerCase();
    const isEye = nm.includes('eye');
    const isTeeth = nm.includes('teeth');

    if (isEye) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf4ece2,
        roughness: 0.14,
        metalness: 0.02
      });
      // Tinte sutil en iris si usa textura
      if (obj.material && obj.material.map) {
        mat.map = obj.material.map;
        mat.color.setHex(0xffffff).lerp(eyeTone, 0.18);
      }
      obj.material = mat;
    } else if (isTeeth) {
      obj.material = new THREE.MeshStandardMaterial({
        color: 0xf3eee3,
        roughness: 0.35,
        metalness: 0.0
      });
    } else {
      // Malla principal de la cabeza (con 52 morph targets ARKit)
      const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const mat = isPlayer
        ? new THREE.MeshStandardMaterial({
            color: skinTone.clone().lerp(new THREE.Color(0xffffff), origMat && origMat.map ? 0.38 : 0.0),
            map: (origMat && origMat.map) || null,
            roughness: 0.56,
            metalness: 0.02
          })
        : new THREE.MeshLambertMaterial({
            color: skinTone.clone().lerp(new THREE.Color(0xffffff), origMat && origMat.map ? 0.38 : 0.0),
            map: (origMat && origMat.map) || null
          });
      obj.material = mat;
    }

    // Clonar solo el arreglo de influencias (NO la geometría) para que cada personaje gesticule independiente
    if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
      obj.morphTargetInfluences = obj.morphTargetInfluences.slice();
      morphMeshes.push(obj);
      for (const [k, idx] of Object.entries(obj.morphTargetDictionary)) {
        const nk = normKey(k);
        if (!lookup.has(nk)) lookup.set(nk, []);
        lookup.get(nk).push({ mesh: obj, index: idx });
      }
    }
  });

  wrapper.add(inner);

  function setRaw(name, val) {
    const hits = lookup.get(normKey(name));
    if (!hits) return 0;
    const v = clamp(Number(val) || 0, 0, 1);
    for (let i = 0; i < hits.length; i++) {
      hits[i].mesh.morphTargetInfluences[hits[i].index] = v;
    }
    return hits.length;
  }

  function applyFaceState(st = {}) {
    const blink = clamp(Number(st.blink) || 0, 0, 1);
    const jaw = clamp(Number(st.jawOpen) || 0, 0, 1);
    const width = clamp(Number(st.mouthWidth) || 0, -0.5, 0.7);
    const pucker = clamp(Number(st.lipPucker) || 0, 0, 1);
    const upper = clamp(Number(st.upperRaise) || 0, 0, 0.6);
    const smile = clamp(Number(st.smile) || 0, 0, 1);
    const brow = clamp(Number(st.browLift) || 0, -0.5, 1);

    // Parpadeo realista bilateral + ligero squint en sonrisa
    const squint = Math.max(0, smile * 0.28);
    setRaw('eyeBlink_L', blink);
    setRaw('eyeBlink_R', blink);
    setRaw('eyeSquint_L', squint);
    setRaw('eyeSquint_R', squint);
    setRaw('cheekSquint_L', smile * 0.35);
    setRaw('cheekSquint_R', smile * 0.35);

    // Mandíbula y apertura vocal (lip-sync)
    setRaw('jawOpen', jaw);
    setRaw('mouthFunnel', pucker * 0.55 + (jaw > 0.45 && width < -0.1 ? 0.35 : 0));
    setRaw('mouthPucker', pucker);
    setRaw('mouthUpperUp_L', Math.max(upper, smile * 0.16));
    setRaw('mouthUpperUp_R', Math.max(upper, smile * 0.16));
    setRaw('mouthLowerDown_L', jaw * 0.35);
    setRaw('mouthLowerDown_R', jaw * 0.35);

    // Sonrisa / estiramiento lateral / fruncir
    const smileAmt = clamp(smile * 0.85 + Math.max(0, width) * 0.65, 0, 1);
    const frownAmt = clamp(Math.max(0, -width) * 0.35, 0, 1);
    setRaw('mouthSmile_L', smileAmt);
    setRaw('mouthSmile_R', smileAmt);
    setRaw('mouthFrown_L', frownAmt);
    setRaw('mouthFrown_R', frownAmt);

    // Bilabiales (P/B/M): cierre de labios cuando la mandíbula está casi cerrada y hay pucker leve
    const pressAmt = jaw < 0.08 && pucker > 0.15 ? 0.45 : 0;
    setRaw('mouthClose', jaw < 0.06 ? 0.12 : 0);
    setRaw('mouthPress_L', pressAmt);
    setRaw('mouthPress_R', pressAmt);

    // Cejas expresivas
    const bUp = Math.max(0, brow);
    const bDown = Math.max(0, -brow);
    setRaw('browInnerUp', bUp * 0.85);
    setRaw('browOuterUp_L', bUp * 0.65);
    setRaw('browOuterUp_R', bUp * 0.65);
    setRaw('browDown_L', bDown * 0.85);
    setRaw('browDown_R', bDown * 0.85);
  }

  return {
    object: wrapper,
    morphCount: lookup.size,
    setRaw,
    applyFaceState,
    dispose: () => {
      wrapper.traverse((o) => {
        if (o.isMesh && o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m && m.dispose && m.dispose());
          else if (o.material.dispose) o.material.dispose();
        }
      });
    }
  };
}
