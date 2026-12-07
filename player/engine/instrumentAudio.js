import { getInstrument } from './instruments.js?v=20261216music';

function noteHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function destination(audio) {
  if (!audio || !audio.ctx) return null;
  return audio.sfxGain || audio.master || audio.ctx.destination;
}

function pluck(ctx, dest, midi, when, duration, gain = 0.12, type = 'triangle') {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.value = noteHz(midi);
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(gain, when + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(env);
  env.connect(dest);
  osc.start(when);
  osc.stop(when + duration + 0.03);
}

function tone(ctx, dest, midi, when, duration, gain = 0.1, type = 'sine') {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  const vibrato = ctx.createOscillator();
  const vibGain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = noteHz(midi);
  vibrato.type = 'sine';
  vibrato.frequency.value = 5.2;
  vibGain.gain.value = 2.4;
  vibrato.connect(vibGain);
  vibGain.connect(osc.frequency);
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(gain, when + 0.07);
  env.gain.setValueAtTime(gain, when + Math.max(0.08, duration - 0.18));
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(env);
  env.connect(dest);
  osc.start(when);
  vibrato.start(when);
  osc.stop(when + duration + 0.03);
  vibrato.stop(when + duration + 0.03);
}

function noiseHit(ctx, dest, when, duration, gain = 0.16, freq = 1800) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.9;
  env.gain.setValueAtTime(gain, when);
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  src.connect(filter);
  filter.connect(env);
  env.connect(dest);
  src.start(when);
  src.stop(when + duration + 0.02);
}

function thump(ctx, dest, when, gain = 0.15) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(110, when);
  osc.frequency.exponentialRampToValueAtTime(48, when + 0.18);
  env.gain.setValueAtTime(gain, when);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
  osc.connect(env);
  env.connect(dest);
  osc.start(when);
  osc.stop(when + 0.27);
}

function playStrings(ctx, dest, now, preview) {
  const notes = preview ? [52, 59, 64, 67, 71, 76] : [52, 59, 64];
  notes.forEach((n, i) => {
    pluck(ctx, dest, n, now + i * 0.075, 0.7 + (i % 3) * 0.12, 0.09, i % 2 ? 'sawtooth' : 'triangle');
  });
}

function playWind(ctx, dest, now, preview) {
  const base = preview ? 64 : 67;
  tone(ctx, dest, base, now, preview ? 1.1 : 0.6, 0.085, 'triangle');
  if (preview) tone(ctx, dest, base + 7, now + 0.18, 0.75, 0.055, 'sine');
}

function playPercussion(ctx, dest, now, preview) {
  noiseHit(ctx, dest, now, 0.18, 0.15, 2200);
  thump(ctx, dest, now, 0.12);
  if (preview) {
    noiseHit(ctx, dest, now + 0.22, 0.13, 0.11, 3200);
    noiseHit(ctx, dest, now + 0.42, 0.2, 0.13, 1500);
  }
}

function playKeys(ctx, dest, now, preview) {
  const notes = preview ? [60, 64, 67, 72, 76] : [60, 64, 67];
  notes.forEach((n, i) => {
    pluck(ctx, dest, n, now + i * 0.1, 0.55, 0.075, 'square');
    pluck(ctx, dest, n + 12, now + i * 0.1, 0.38, 0.035, 'sine');
  });
}

export function playInstrumentSound(id, audio, opts = {}) {
  if (!audio || !audio.ctx) return false;
  const item = getInstrument(id);
  const dest = destination(audio);
  if (!item || !dest) return false;
  try {
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    const ctx = audio.ctx;
    const now = ctx.currentTime + 0.01;
    const preview = !!opts.preview;
    if (item.family === 'Cuerda') playStrings(ctx, dest, now, preview);
    else if (item.family === 'Viento') playWind(ctx, dest, now, preview);
    else if (item.family === 'Percusión') playPercussion(ctx, dest, now, preview);
    else playKeys(ctx, dest, now, preview);
    return true;
  } catch (e) {
    return false;
  }
}
