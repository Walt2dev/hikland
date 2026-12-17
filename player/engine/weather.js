// weather.js - Clima atmosférico sin partículas pesadas (0 THREE.Points, 0 lluvia/nieve/hojas flotantes).
// Conserva el estado climático limpio (overcast suave por estación) para cielos, fotosíntesis y ambientación
// sin saturar CPU/GPU con miles de partículas cada frame.

export function weatherFor(seasonKey, biome, dayIndex = 0, dayTime = 0.4) {
  const wave = Math.sin((Number(dayIndex) || 0) * 0.9 + (Number(dayTime) || 0) * 9);
  if (seasonKey === 'winter') {
    const cold = biome === 'cold_plateau' || biome === 'highland';
    return { snow: 0, rain: 0, leaves: 0, overcast: cold ? 0.34 : 0.26 };
  }
  if (seasonKey === 'spring') {
    return { snow: 0, rain: 0, leaves: 0, overcast: 0.12 + 0.14 * Math.max(0, wave) };
  }
  if (seasonKey === 'summer') {
    return { snow: 0, rain: 0, leaves: 0, overcast: wave > 0.9 ? 0.18 : 0.04 };
  }
  return { snow: 0, rain: 0, leaves: 0, overcast: 0.14 + 0.08 * Math.max(0, wave) };
}

export function createWeather(scene, opts = {}) {
  let state = { snow: 0, rain: 0, leaves: 0, overcast: 0 };

  function update(dt, focus, seasonKey, biome, dayIndex = 0, dayTime = 0.4) {
    state = weatherFor(seasonKey, biome, dayIndex, dayTime);
    return state;
  }

  function dispose() {
    // Sin geometrías ni partículas en escena
  }

  return {
    update,
    dispose,
    particleCount: 0,
    get state() { return state; }
  };
}
