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
    this.musicVolume = 0.45;
    this.musicEnabled = true;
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
        this.musicVolume = Number(this.config.musicVolume) || 0.45;
        if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
        if (this.music) this.music.gain.value = this.musicEnabled ? this.musicVolume : 0;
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

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.music) this.music.gain.value = this.musicEnabled ? this.musicVolume : 0;
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
  }

  setMusicEnabled(on) {
    const next = !!on;
    if (this.musicEnabled === next) return;
    this.musicEnabled = next;
    if (this.music) this.music.gain.value = next ? this.musicVolume : 0;
    this._cancelReplay();
    this.applyTrack();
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

  _sfxEntry(name) {
    if (!this.ensureStarted()) return null;
    const def = this._soundDef(name);
    if (!def) return null;
    let entry = this.sfxEntries.get(name);
    if (entry) return entry;
    const el = document.createElement('audio');
    el.loop = false;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    el.style.display = 'none';
    document.body.appendChild(el);
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    let src = null;
    try {
      src = this.ctx.createMediaElementSource(el);
      src.connect(gain);
    } catch (e) { src = null; }
    try { gain.connect(this.sfxGain); } catch (e) { /* noop */ }
    try { el.src = new URL(def.file, CONFIG_URL).href; } catch (e) { /* noop */ }
    entry = { el, gain, src, def, stopTimer: null, token: 0, target: 0 };
    this.sfxEntries.set(name, entry);
    return entry;
  }

  play(name, opts = {}) {
    const entry = this._sfxEntry(name);
    if (!entry) return null;
    const { el, gain, def } = entry;
    el.loop = false;
    try { el.currentTime = 0; } catch (e) { /* noop */ }
    const rate = Math.max(0.35, Math.min(2.5, Number(opts.rate) || 1));
    el.playbackRate = rate;
    const volume = Math.max(0, Math.min(1.5, (Number(def.volume) || 0.4) * (Number(opts.volume) || 1)));
    try {
      gain.gain.cancelScheduledValues(this.ctx.currentTime);
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    } catch (e) { /* noop */ }
    el.play().catch(() => {});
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
    const { el, gain, def } = entry;
    entry.target = active
      ? Math.max(0, Math.min(1.5, (Number(def.volume) || 0.4) * (Number(opts.volume) || 1)))
      : 0;
    el.loop = true;
    const rate = Math.max(0.35, Math.min(2.5, Number(opts.rate) || 1));
    el.playbackRate = rate;
    if (active) {
      if (entry.stopTimer) { clearTimeout(entry.stopTimer); entry.stopTimer = null; }
      entry.token++;
      this._fadeAudioParam(gain.gain, entry.target, 0.18);
      if (el.paused) el.play().catch(() => {});
    } else {
      this._fadeAudioParam(gain.gain, 0, 0.2);
      if (entry.stopTimer) clearTimeout(entry.stopTimer);
      const token = ++entry.token;
      entry.stopTimer = setTimeout(() => {
        if (entry.token !== token || entry.target > 0) return;
        try { el.pause(); el.currentTime = 0; } catch (e) { /* noop */ }
        entry.stopTimer = null;
      }, 240);
    }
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
        entry.el.pause();
        entry.el.src = '';
        entry.el.remove();
        if (entry.src) entry.src.disconnect();
        entry.gain.disconnect();
      } catch (e) { /* noop */ }
    }
    this.sfxEntries.clear();
    this.exclusiveLoops.clear();
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
  }
}
