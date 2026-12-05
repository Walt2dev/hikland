// audioSettings.js - Persistencia de opciones de audio (volumen y musica).

export const AUDIO_KEY = 'hikland_audio_v1';

export const DEFAULT_AUDIO = {
  master: 0.55,
  music: 0.7,
  sfx: 0.82,
  musicEnabled: true
};

function clamp01(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
}

export function normalizeAudio(input = {}) {
  const out = { ...DEFAULT_AUDIO, ...input };
  out.master = clamp01(out.master, DEFAULT_AUDIO.master);
  out.music = clamp01(out.music, DEFAULT_AUDIO.music);
  out.sfx = clamp01(out.sfx, DEFAULT_AUDIO.sfx);
  out.musicEnabled = out.musicEnabled !== false;
  return out;
}

export function loadAudio() {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (raw) return normalizeAudio(JSON.parse(raw));
  } catch (e) {
  }
  return normalizeAudio(DEFAULT_AUDIO);
}

export function saveAudio(settings) {
  try { localStorage.setItem(AUDIO_KEY, JSON.stringify(normalizeAudio(settings))); } catch (e) {}
}
