// recorder.js - Grabadora portatil: graba el audio del juego con MediaRecorder.
export class GameRecorder {
  constructor(audio, opts = {}) {
    this.audio = audio;
    this.seconds = Math.max(3, Math.min(120, Number(opts.seconds) || 20));
    this.recorder = null;
    this.chunks = [];
    this.active = false;
    this.startedAt = 0;
    this.onStart = opts.onStart || null;
    this.onProgress = opts.onProgress || null;
    this.onFinish = opts.onFinish || null;
    this.onError = opts.onError || null;
  }

  get supported() {
    return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!this.audio && !!this.audio.supported;
  }

  mimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (const type of options) {
      try { if (MediaRecorder.isTypeSupported(type)) return type; } catch (e) { /* noop */ }
    }
    return '';
  }

  start() {
    if (this.active) return false;
    if (!this.supported) {
      if (this.onError) this.onError('La grabadora no esta disponible en este navegador.');
      return false;
    }
    const stream = this.audio.getRecordStream();
    if (!stream) {
      if (this.onError) this.onError('No hay audio del juego para grabar.');
      return false;
    }
    this.chunks = [];
    try {
      const mime = this.mimeType();
      this.recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch (e) {
      if (this.onError) this.onError('No se pudo iniciar la grabacion.');
      return false;
    }
    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size) this.chunks.push(ev.data);
    };
    this.recorder.onstop = () => {
      this.active = false;
      const mime = (this.recorder && this.recorder.mimeType) || 'audio/webm';
      const blob = new Blob(this.chunks, { type: mime });
      this.chunks = [];
      if (this.onFinish) this.onFinish(blob, mime, this.seconds);
    };
    try {
      this.recorder.start(500);
    } catch (e) {
      this.active = false;
      if (this.onError) this.onError('No se pudo iniciar la grabacion.');
      return false;
    }
    this.active = true;
    this.startedAt = Date.now();
    if (this.onStart) this.onStart(this.seconds);
    return true;
  }

  elapsed() {
    return this.active ? (Date.now() - this.startedAt) / 1000 : 0;
  }

  update() {
    if (!this.active) return;
    const t = this.elapsed();
    if (this.onProgress) this.onProgress(t, this.seconds);
    if (t >= this.seconds + 0.4) this.stop();
  }

  stop() {
    if (!this.active || !this.recorder) return false;
    try { this.recorder.stop(); } catch (e) { /* noop */ }
    this.active = false;
    return true;
  }

  cancel() {
    if (this.recorder) {
      try { this.recorder.onstop = null; this.recorder.stop(); } catch (e) { /* noop */ }
    }
    this.active = false;
    this.chunks = [];
  }
}
