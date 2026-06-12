/** Dźwięki syntezowane WebAudio — bez plików, działa offline. */
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.heli = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  /** Stuk kopyta — krótki filtrowany impuls szumu. */
  clop(gallop = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = 0.06;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.18));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = gallop ? 520 : 380;
    filt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gallop ? 0.5 : 0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(filt).connect(g).connect(this.master);
    src.start(t);
  }

  /** Podniesienie przedmiotu. */
  ding() {
    this._tone([[880, 0], [1320, 0.08]], 0.22, 'sine', 0.3);
  }

  /** Krótka fanfara po ukończeniu zadania. */
  fanfare() {
    this._tone([[523, 0], [659, 0.12], [784, 0.24], [1047, 0.38]], 0.7, 'triangle', 0.32);
  }

  /** Rżenie konia — szybki zjazd częstotliwości z wibracją. */
  neigh() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.55);
    const vib = this.ctx.createOscillator();
    vib.frequency.value = 26;
    const vibGain = this.ctx.createGain();
    vibGain.gain.value = 60;
    vib.connect(vibGain).connect(osc.frequency);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(g).connect(this.master);
    osc.start(t); vib.start(t);
    osc.stop(t + 0.65); vib.stop(t + 0.65);
  }

  /** Pętla śmigłowca; zwraca uchwyt z metodą setIntensity(0..1) i stop(). */
  heliLoop() {
    if (!this.ctx) return { setIntensity() {}, stop() {} };
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.master);

    // Niski warkot silnika.
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 38;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.4;
    osc.connect(oscGain).connect(gain);

    // Łopaty: szum modulowany impulsowo.
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const nFilt = ctx.createBiquadFilter();
    nFilt.type = 'lowpass';
    nFilt.frequency.value = 600;
    const chop = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.35;
    chop.gain.value = 0.4;
    lfo.connect(lfoGain).connect(chop.gain);
    noise.connect(nFilt).connect(chop).connect(gain);

    osc.start(); noise.start(); lfo.start();

    return {
      setIntensity(v) {
        gain.gain.setTargetAtTime(0.45 * v, ctx.currentTime, 0.2);
        lfo.frequency.setTargetAtTime(8 + 10 * v, ctx.currentTime, 0.3);
        osc.frequency.setTargetAtTime(30 + 26 * v, ctx.currentTime, 0.3);
      },
      stop() {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
        setTimeout(() => { osc.stop(); noise.stop(); lfo.stop(); }, 2000);
      },
    };
  }

  _tone(steps, dur, type, vol) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [freq, offset] of steps) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      const t0 = t + offset;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur - offset);
      osc.connect(g).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur);
    }
  }
}
