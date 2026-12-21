// audio.js - Musica ambiental con WebAudio y bus para la grabadora.
const CONFIG_URL = new URL('../content/audio.json', import.meta.url);

export class AudioManager {
  constructor(opts = {}) {
    this.configUrl = opts.configUrl || CONFIG_URL;
    this.config = null;
    this.ctx = null;
    this.master = null;
    this.music = null;
    this.analyser = null;
    this.streamDest = null;
    this.channels = [];
    this.sfxGain = null;
    this.sfxVolume = 0.82;
    this.musicVolume = 0;
    this.musicEnabled = false;
    this.sfxEntries = new Map();
    this.exclusiveLoops = new Map();
    this.baseKey = null;
    this.wanted = false;
    this.started = false;
    this.paused = false;
    this.muted = false;
    this.volume = 0.5;
    this.fadeDuration = 1.5;
    this.musicStartDelay = opts.musicStartDelay != null ? Math.max(0, Number(opts.musicStartDelay) || 0) : 45000;
    this.musicFadeIn = opts.musicFadeIn != null ? Math.max(0, Number(opts.musicFadeIn) || 0) : 6;
    this._musicStartAt = 0;
    this._musicStartTimer = null;
    this._firstMusicStarted = false;
    this.repeatMin = 180;
    this.repeatMax = 300;
    this._replayTimer = null;
    this._replayKey = null;
    this._variantBase = null;
    this._variantKey = null;
    this._loading = null;
    this._cueLast = new Map();
    this._cueVariant = new Map();
  }

  load() {
    if (this._loading) return this._loading;
    this._loading = fetch(this.configUrl instanceof URL ? this.configUrl.href : this.configUrl, { cache: 'no-store' })
      .then((r) => r.json())
      .catch(() => null)
      .then((cfg) => {
        this.config = cfg || {
          masterVolume: 0.5, musicVolume: 0.45, tracks: {},
          biome: {}, zone: {}, default: 'campo'
        };
        this.volume = Number(this.config.masterVolume) || 0.5;
        this.sfxVolume = Number(this.config.sfxVolume) || 0.82;
        this.musicVolume = 0;
        if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
        if (this.music) this.music.gain.value = 0;
        this.repeatMin = Math.max(0, Number(this.config.repeatMinSeconds) || 180);
        this.repeatMax = Math.max(this.repeatMin, Number(this.config.repeatMaxSeconds) || 300);
        if (this.started && this.baseKey && !this._replayTimer) this.applyTrack();
        return this.config;
      });
    return this._loading;
  }

  get supported() {
    return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  ensureStarted() {
    if (!this.supported) return false;
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      if (this.ctx.createMediaStreamDestination) {
        try {
          this.streamDest = this.ctx.createMediaStreamDestination();
          this.master.connect(this.streamDest);
        } catch (e) { this.streamDest = null; }
      }
      this.music = this.ctx.createGain();
      this.music.gain.value = this.musicEnabled ? this.musicVolume : 0;
      this.music.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.master);
      for (let i = 0; i < 2; i++) {
        const el = document.createElement('audio');
        el.loop = false;
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.style.display = 'none';
        document.body.appendChild(el);
        let srcNode = null;
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        try {
          srcNode = this.ctx.createMediaElementSource(el);
          srcNode.connect(gain);
          gain.connect(this.music);
        } catch (e) {
          srcNode = null;
          try { gain.connect(this.music); } catch (err) { /* noop */ }
        }
        const channel = { el, srcNode, key: null, gain, token: 0, stopTimer: null };
        el.addEventListener('ended', () => this._handleEnded(channel));
        this.channels.push(channel);
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.started = true;
    if (!this._musicStartAt) this._musicStartAt = Date.now() + this.musicStartDelay;
    if (this.baseKey && !this._replayTimer) this.applyTrack();
    return true;
  }

  trackFor(zone, biome) {
    const cfg = this.config || {};
    if (biome && cfg.biome && cfg.biome[biome]) return cfg.biome[biome];
    if (zone && cfg.zone && cfg.zone[zone]) return cfg.zone[zone];
    return cfg.default || 'campo';
  }

  _playlistFor(base) {
    const lists = this.config && this.config.playlists;
    const list = lists && lists[base];
    if (!Array.isArray(list) || !list.length) return null;
    const tracks = this.config.tracks || {};
    const valid = list.filter((key) => tracks[key]);
    return valid.length ? valid : null;
  }

  _chooseVariant(base, avoid) {
    const list = this._playlistFor(base);
    if (!list) return base;
    const pool = list.length > 1 && avoid ? list.filter((key) => key !== avoid) : list;
    const choices = pool.length ? pool : list;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  _resolveKey(base) {
    if (this._variantBase !== base || !this._variantKey) {
      this._variantBase = base;
      this._variantKey = this._chooseVariant(base, this._variantKey);
    }
    return this._variantKey;
  }

  desiredKey() {
    if (this.wanted || !this.musicEnabled) return null;
    const base = this.baseKey || (this.config && this.config.default) || 'campo';
    return this._resolveKey(base);
  }

  setBiome(zone, biome) {
    const key = this.trackFor(zone, biome);
    if (key === this.baseKey) return;
    this.baseKey = key;
    this._variantBase = null;
    this._variantKey = null;
    this._cancelReplay();
    this.applyTrack();
  }

  setWanted(on) {
    const next = !!on;
    if (this.wanted === next) return;
    this.wanted = next;
    this._cancelReplay();
    this.applyTrack();
  }

  _cancelReplay() {
    if (this._replayTimer) { clearTimeout(this._replayTimer); this._replayTimer = null; }
    this._replayKey = null;
  }

  _scheduleReplay(key) {
    this._cancelReplay();
    if (!key || this.wanted || this.desiredKey() !== key) return;
    const min = Math.max(0, Number(this.repeatMin) || 0);
    const max = Math.max(min, Number(this.repeatMax) || min);
    const delay = (min + Math.random() * (max - min)) * 1000;
    this._replayKey = key;
    this._replayTimer = setTimeout(() => {
      this._replayTimer = null;
      const k = this._replayKey;
      this._replayKey = null;
      if (!k || this.wanted || this.desiredKey() !== k) return;
      const base = this.baseKey || (this.config && this.config.default) || 'campo';
      if (this._playlistFor(base)) {
        this._variantBase = base;
        this._variantKey = this._chooseVariant(base, k);
      }
      this.applyTrack();
    }, delay);
  }

  _handleEnded(channel) {
    if (!channel || channel.key == null) return;
    const endedKey = channel.key;
    channel.key = null;
    channel.stopTimer = null;
    if (this.wanted || this.desiredKey() !== endedKey) return;
    this._scheduleReplay(endedKey);
  }

  _setGain(channel, value) {
    if (!channel || !channel.gain || !this.ctx) return;
    const g = channel.gain.gain;
    const now = this.ctx.currentTime;
    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(value, now);
    } catch (e) { /* noop */ }
  }

  _fadeGain(channel, target, duration) {
    if (!channel || !channel.gain || !this.ctx) return;
    const g = channel.gain.gain;
    const now = this.ctx.currentTime;
    try {
      const from = typeof g.value === 'number' ? g.value : target;
      g.cancelScheduledValues(now);
      g.setValueAtTime(from, now);
      g.linearRampToValueAtTime(target, now + Math.max(0.05, duration));
    } catch (e) { /* noop */ }
  }

  _scheduleStop(channel, delayMs) {
    if (!channel || !channel.el) return;
    if (channel.stopTimer) { clearTimeout(channel.stopTimer); channel.stopTimer = null; }
    channel.token = (channel.token || 0) + 1;
    const token = channel.token;
    channel.stopTimer = setTimeout(() => {
      if (channel.token !== token) return;
      try { channel.el.pause(); } catch (e) { /* noop */ }
      channel.key = null;
      channel.stopTimer = null;
    }, Math.max(0, delayMs));
  }

  _releaseChannel(channel, duration) {
    if (!channel || !channel.el) return;
    if (channel.el.paused) {
      if (channel.stopTimer) { clearTimeout(channel.stopTimer); channel.stopTimer = null; }
      channel.token = (channel.token || 0) + 1;
      channel.key = null;
      return;
    }
    this._fadeGain(channel, 0, duration);
    this._scheduleStop(channel, duration * 1000 + 80);
  }

  fadeOut(channel) {
    this._releaseChannel(channel, this.fadeDuration);
  }

  silenceAll() {
    for (const c of this.channels) this._releaseChannel(c, this.fadeDuration);
  }

  applyTrack() {
    // Música ambiental eliminada por completo (solo SFX)
    return null;
    if (!this.started || !this.ctx) return;
    const key = this.desiredKey();
    if (!key) {
      this.silenceAll();
      return;
    }
    const track = this.config && this.config.tracks ? this.config.tracks[key] : null;
    if (!track) return;
    if (this._musicStartAt && Date.now() < this._musicStartAt) {
      if (!this._musicStartTimer) {
        const wait = this._musicStartAt - Date.now();
        this._musicStartTimer = setTimeout(() => {
          this._musicStartTimer = null;
          this.applyTrack();
        }, wait);
      }
      return;
    }
    const active = this.channels.find((c) => c.key === key && !c.el.paused && !c.stopTimer);
    if (active) return;
    let next = this.channels.find((c) => !c.key && c.el.paused)
      || this.channels.find((c) => !c.key)
      || this.channels.find((c) => c.key !== key)
      || this.channels[0];
    if (!next) return;
    if (next.stopTimer) { clearTimeout(next.stopTimer); next.stopTimer = null; }
    next.token = (next.token || 0) + 1;
    for (const c of this.channels) {
      if (c === next) continue;
      if (c.el && !c.el.paused) this._releaseChannel(c, this.fadeDuration);
    }
    const url = new URL(track.file, CONFIG_URL);
    next.key = key;
    if (next.el.src !== url.href) next.el.src = url.href;
    try { next.el.currentTime = 0; } catch (e) { /* noop */ }
    next.el.volume = 1;
    this._setGain(next, 0);
    next.el.play().then(() => {
      if (!this.ctx || next.key !== key) return;
      const fade = this._firstMusicStarted ? this.fadeDuration : this.musicFadeIn;
      this._fadeGain(next, 1, fade);
      this._firstMusicStarted = true;
    }).catch(() => { next.el.src = ''; next.key = null; });
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  setMusicVolume() {
    this.musicVolume = 0;
    if (this.music) this.music.gain.value = 0;
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
  }

  setMusicEnabled() {
    this.musicEnabled = false;
    this.musicVolume = 0;
    if (this.music) this.music.gain.value = 0;
    this._cancelReplay();
    for (const ch of this.channels) {
      try { ch.el.pause(); ch.el.removeAttribute('src'); } catch {}
    }
  }

  applySettings(settings = {}) {
    if (settings.master != null) this.setVolume(settings.master);
    if (settings.music != null) this.setMusicVolume(settings.music);
    if (settings.sfx != null) this.setSfxVolume(settings.sfx);
    if (settings.musicEnabled != null) this.setMusicEnabled(settings.musicEnabled);
  }

  pause() {
    this.paused = true;
    if (this.ctx) this.ctx.suspend().catch(() => {});
  }

  resume() {
    this.paused = false;
    if (this.ctx) this.ctx.resume().catch(() => {});
  }

  getRecordStream() {
    if (!this.ensureStarted()) return null;
    if (!this.streamDest) {
      try {
        this.streamDest = this.ctx.createMediaStreamDestination();
        this.master.connect(this.streamDest);
      } catch (e) { return null; }
    }
    return this.streamDest.stream;
  }

  _soundDef(name) {
    const sounds = this.config && this.config.sounds;
    return sounds && sounds[name] ? sounds[name] : null;
  }

  _fadeAudioParam(param, target, duration) {
    if (!param || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      const from = typeof param.value === 'number' ? param.value : target;
      param.cancelScheduledValues(now);
      param.setValueAtTime(from, now);
      param.linearRampToValueAtTime(target, now + Math.max(0.02, duration));
    } catch (e) { /* noop */ }
  }

  _ensureNoiseBuffer() {
    if (this._noiseBuf || !this.ctx) return this._noiseBuf;
    const sr = this.ctx.sampleRate || 44100;
    const len = sr;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  _procSpec(name) {
    const specs = {
      foot_walk: { kind: 'step', freq: 520, q: 1.6, dur: 0.08, interval: 440, vol: 0.22 },
      foot_run: { kind: 'step', freq: 640, q: 1.4, dur: 0.075, interval: 270, vol: 0.28 },
      foot_snow: { kind: 'step', freq: 1150, q: 0.8, dur: 0.14, interval: 430, vol: 0.24 },
      foot_gravel: { kind: 'step', freq: 1600, q: 1.2, dur: 0.1, interval: 410, vol: 0.24 },
      foot_water: { kind: 'step', freq: 920, q: 2.2, dur: 0.16, interval: 460, vol: 0.26 },
      foot_stairs: { kind: 'step', freq: 340, q: 2.8, dur: 0.09, interval: 390, vol: 0.24 },
      car_idle: { kind: 'engine', wave: 'sawtooth', base: 52, filter: 180, noise: 0.08, vol: 0.18 },
      car_accel: { kind: 'engine', wave: 'sawtooth', base: 78, filter: 420, noise: 0.14, vol: 0.24 },
      car_accel_offroad: { kind: 'engine', wave: 'sawtooth', base: 72, filter: 360, noise: 0.28, vol: 0.25 },
      car_road: { kind: 'engine', wave: 'triangle', base: 64, filter: 310, noise: 0.22, vol: 0.2 },
      brake: { kind: 'noise', freq: 1850, q: 5.5, vol: 0.22 },
      moto_accel: { kind: 'engine', wave: 'square', base: 118, filter: 680, noise: 0.1, vol: 0.2 },
      jetski_accel: { kind: 'engine', wave: 'sawtooth', base: 92, filter: 480, noise: 0.32, vol: 0.22 },
      plane_accel: { kind: 'engine', wave: 'triangle', base: 110, filter: 520, noise: 0.35, vol: 0.22 }
    };
    return specs[name] || { kind: 'step', freq: 520, q: 1.4, dur: 0.09, interval: 420, vol: 0.2 };
  }

  _triggerStep(entry, rate = 1, volume = 1) {
    if (!this.ctx) return;
    const spec = entry.spec;
    const buf = this._ensureNoiseBuffer();
    if (!buf) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const jitter = 0.9 + Math.random() * 0.22;
    filter.frequency.setValueAtTime(Math.max(120, spec.freq * rate * jitter), now);
    filter.Q.value = spec.q || 1.5;
    const env = this.ctx.createGain();
    const peak = Math.max(0.001, Math.min(0.65, spec.vol * volume));
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + spec.dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(entry.gain);
    src.start(now, Math.random() * 0.4, spec.dur + 0.04);
  }

  _sfxEntry(name) {
    if (!this.ensureStarted()) return null;
    const def = this._soundDef(name) || { volume: 0.4 };
    let entry = this.sfxEntries.get(name);
    if (entry) return entry;
    const spec = this._procSpec(name);
    const gain = this.ctx.createGain();
    gain.gain.value = spec.kind === 'step' ? 1 : 0;
    try { gain.connect(this.sfxGain || this.master); } catch (e) { /* noop */ }
    entry = {
      name, def, spec, gain,
      osc: null, noise: null, filter: null,
      stepTimer: null, stopTimer: null,
      active: false, token: 0, target: 0, rate: 1, volume: 1
    };
    if (spec.kind === 'engine' || spec.kind === 'noise') {
      const filter = this.ctx.createBiquadFilter();
      filter.type = spec.kind === 'noise' ? 'bandpass' : 'lowpass';
      filter.frequency.value = spec.filter || spec.freq || 400;
      filter.Q.value = spec.q || 1.2;
      filter.connect(gain);
      entry.filter = filter;

      if (spec.kind === 'engine') {
        const osc = this.ctx.createOscillator();
        osc.type = spec.wave || 'sawtooth';
        osc.frequency.value = spec.base || 70;
        const oscGain = this.ctx.createGain();
        oscGain.gain.value = 0.72;
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        entry.osc = osc;
      }

      const buf = this._ensureNoiseBuffer();
      if (buf && (spec.kind === 'noise' || spec.noise > 0)) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        noise.loop = true;
        const nGain = this.ctx.createGain();
        nGain.gain.value = spec.kind === 'noise' ? 0.9 : spec.noise;
        noise.connect(nGain);
        nGain.connect(filter);
        noise.start();
        entry.noise = noise;
      }
    }
    this.sfxEntries.set(name, entry);
    return entry;
  }

  play(name, opts = {}) {
    const entry = this._sfxEntry(name);
    if (!entry) return null;
    const rate = Math.max(0.35, Math.min(2.5, Number(opts.rate) || 1));
    const volume = Math.max(0, Math.min(1.5, (Number(entry.def.volume) || 0.4) * (Number(opts.volume) || 1)));
    if (entry.spec.kind === 'step') {
      this._triggerStep(entry, rate, volume);
      return entry;
    }
    const now = this.ctx.currentTime;
    if (entry.osc) entry.osc.frequency.setTargetAtTime(entry.spec.base * rate, now, 0.04);
    entry.gain.gain.cancelScheduledValues(now);
    entry.gain.gain.setValueAtTime(Math.min(0.65, entry.spec.vol * volume), now);
    entry.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    return entry;
  }

  playCue(kind, opts = {}) {
    if (!this.ensureStarted() || !this.ctx) return false;
    const key = kind || 'npc';
    const now = this.ctx.currentTime;
    const last = this._cueLast.get(key) || 0;
    const cooldown = Math.max(0.2, Math.min(1.2, Number(opts.cooldown) || 0.45));
    if (now - last < cooldown) return false;
    this._cueLast.set(key, now);
    const variant = ((this._cueVariant.get(key) || 0) + 1) % 3;
    this._cueVariant.set(key, variant);
    const volume = Math.max(0, Math.min(1, opts.volume != null ? Number(opts.volume) : 0.55));
    if (volume <= 0) return false;
    const profiles = {
      npc: { type: ['triangle', 'sine', 'square'][variant], freq: [520, 620, 700][variant], end: [380, 480, 540][variant], dur: 0.36 },
      light: { type: ['sine', 'triangle', 'sine'][variant], freq: [880, 990, 1046][variant], end: [1320, 1480, 1568][variant], dur: 0.42 },
      photo: { type: ['square', 'sawtooth', 'triangle'][variant], freq: [1400, 1200, 1600][variant], end: [300, 260, 340][variant], dur: 0.38 },
      discover: { type: ['sine', 'triangle', 'sine'][variant], freq: [660, 740, 784][variant], end: [990, 1180, 1318][variant], dur: 0.46 },
      mission: { type: ['triangle', 'sine', 'triangle'][variant], freq: [440, 523, 392][variant], end: [880, 1046, 784][variant], dur: 0.5 },
      halo: { type: 'sine', freq: [220, 330, 440][variant], end: [880, 990, 1320][variant], dur: 0.5 }
    };
    const p = profiles[key] || profiles.npc;
    const t0 = now + 0.01;
    const out = this.ctx.createGain();
    out.gain.value = volume;
    out.connect(this.sfxGain || this.master);
    const makeTone = (type, from, to, dur, level, delay = 0) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const start = t0 + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, from), start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + dur * 0.9);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(level, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(env);
      env.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    };
    makeTone(p.type, p.freq, p.end, p.dur, 0.9);
    if (key === 'light' || key === 'halo' || key === 'mission') {
      makeTone('sine', p.freq * 2, p.end * 1.5, p.dur * 0.72, 0.28, 0.05);
    }
    setTimeout(() => {
      try { out.disconnect(); } catch (e) { /* noop */ }
    }, Math.ceil((p.dur + 0.12) * 1000));
    return true;
  }

  setLoop(name, active, opts = {}) {
    const entry = this._sfxEntry(name);
    if (!entry) return null;
    const rate = Math.max(0.35, Math.min(2.5, Number(opts.rate) || 1));
    const volScale = Number(opts.volume) || 1;
    entry.rate = rate;
    entry.volume = volScale;
    entry.target = active
      ? Math.max(0, Math.min(0.65, entry.spec.vol * (Number(entry.def.volume) || 0.4) * volScale * 1.6))
      : 0;

    if (entry.spec.kind === 'step') {
      if (active) {
        entry.active = true;
        if (!entry.stepTimer) {
          this._triggerStep(entry, rate, volScale);
          const interval = Math.max(160, Math.round((entry.spec.interval || 420) / rate));
          entry.stepTimer = setInterval(() => {
            if (!entry.active) return;
            this._triggerStep(entry, entry.rate, entry.volume);
          }, interval);
        }
      } else {
        entry.active = false;
        if (entry.stepTimer) { clearInterval(entry.stepTimer); entry.stepTimer = null; }
      }
      return entry;
    }

    const now = this.ctx ? this.ctx.currentTime : 0;
    if (entry.osc && this.ctx) {
      entry.osc.frequency.setTargetAtTime(Math.max(28, entry.spec.base * rate), now, 0.06);
    }
    if (entry.filter && this.ctx && entry.spec.kind === 'engine') {
      entry.filter.frequency.setTargetAtTime(Math.max(120, (entry.spec.filter || 320) * (0.75 + rate * 0.45)), now, 0.08);
    }
    this._fadeAudioParam(entry.gain.gain, entry.target, active ? 0.14 : 0.18);
    return entry;
  }

  setExclusiveLoop(slot, name, opts = {}) {
    const current = this.exclusiveLoops.get(slot) || null;
    if (name === current) {
      if (name) this.setLoop(name, true, opts);
      return;
    }
    if (current) this.setLoop(current, false);
    if (name) {
      this.setLoop(name, true, opts);
      this.exclusiveLoops.set(slot, name);
    } else {
      this.exclusiveLoops.delete(slot);
    }
  }

  stopAllSfx() {
    for (const name of this.exclusiveLoops.values()) this.setLoop(name, false);
    this.exclusiveLoops.clear();
  }

  destroy() {
    this._cancelReplay();
    if (this._musicStartTimer) { clearTimeout(this._musicStartTimer); this._musicStartTimer = null; }
    for (const c of this.channels) {
      try { c.el.pause(); c.el.src = ''; c.el.remove(); } catch (e) { /* noop */ }
    }
    this.channels = [];
    for (const entry of this.sfxEntries.values()) {
      try {
        if (entry.stepTimer) clearInterval(entry.stepTimer);
        if (entry.osc) entry.osc.stop();
        if (entry.noise) entry.noise.stop();
        entry.gain.disconnect();
      } catch (e) { /* noop */ }
    }
    this.sfxEntries.clear();
    this.exclusiveLoops.clear();
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
  }
}
