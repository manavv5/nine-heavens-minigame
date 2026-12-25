// Procedural Web Audio API sound engine inspired by ancient Chinese pentatonic instruments
// Zero external audio assets required — works 100% offline.

const PENTATONIC = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.00, // G4
  440.00, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.00, // A5
  1046.50 // C6
];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.noiseBuffer = null;
    this.lastComboNoteTime = 0;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window['webkitAudioContext'];
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  _ready() {
    return !this.muted && this.ctx && this.master && this.ctx.state === 'running';
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.6);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // Plucked guzheng-style pentatonic note
  playPluck(index, duration = 0.34, volume = 0.24) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const freq = PENTATONIC[Math.max(0, Math.min(PENTATONIC.length - 1, index))];

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.004, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.14);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  // Crisp silk/blade slash whoosh
  playSlash() {
    if (!this._ready() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.9;
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(540, now + 0.13);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.16);
  }

  // Light wind dash
  playDash() {
    if (!this._ready() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.12);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.18);
  }

  // Enemy shatter with ascending pentatonic combo chime
  playHit(combo = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastComboNoteTime > 0.045) {
      const idx = (Math.min(combo, 24) - 1) % 10;
      this.playPluck(idx + 1, 0.28, 0.2);
      this.lastComboNoteTime = now;
    }
    this._playDrum(150, 58, 0.1, 0.16);
  }

  // Resonant jade/bronze bell on Perfect Deflect
  playPerfectDeflect(combo = 1) {
    if (!this._ready()) return;
    const idx = 5 + (combo % 6);
    const freq = PENTATONIC[Math.min(idx, PENTATONIC.length - 1)];
    const now = this.ctx.currentTime;

    [1, 1.5, 2.756].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      const amp = i === 0 ? 0.24 : 0.11 / (i + 0.5);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52 / (i * 0.4 + 1));
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.56);
    });
    this._playDrum(185, 62, 0.16, 0.24);
  }

  // Bonus Tempest Talisman chord
  playTalisman() {
    if (!this._ready()) return;
    const notes = [5, 7, 8, 10];
    notes.forEach((n, i) => {
      setTimeout(() => this.playPluck(n, 0.42, 0.18), i * 48);
    });
  }

  // Gate sealed resonant chime
  playGateSeal() {
    if (!this._ready()) return;
    this.playPluck(5, 0.45, 0.24);
    setTimeout(() => this.playPluck(8, 0.55, 0.22), 55);
    this._playDrum(130, 48, 0.22, 0.28);
  }

  // Core damage deep thud
  playCoreHit() {
    if (!this._ready()) return;
    this._playDrum(120, 38, 0.34, 0.42);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.26);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Nine-Heaven Gale ultimate / round start bronze gong
  playGong(intensity = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const base = 110;
    const partials = [1, 1.49, 2.02, 2.67, 3.19, 4.14];
    partials.forEach((ratio, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      const detune = (i % 2 === 0 ? 1 : -1) * 0.6;
      osc.frequency.setValueAtTime(base * ratio + detune, now);
      osc.frequency.exponentialRampToValueAtTime(base * ratio * 0.985, now + 1.8);
      const amp = (0.24 / (i * 0.75 + 1)) * intensity;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85 / (i * 0.22 + 1));
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.9);
    });
    this._playDrum(110, 42, 0.42, 0.35 * intensity);
  }

  // Sky Dragon arrival war-drum roll
  playDragonEntry() {
    if (!this._ready()) return;
    this.playGong(0.95);
    [0, 140, 260].forEach((delay, idx) => {
      setTimeout(() => this._playDrum(135 - idx * 12, 46, 0.26, 0.32), delay);
    });
  }

  // Victory / End chime arpeggio
  playFinish(victory = true) {
    if (!this._ready()) return;
    const seq = victory ? [0, 2, 3, 5, 7, 10] : [5, 3, 2, 0];
    seq.forEach((idx, i) => {
      setTimeout(() => this.playPluck(idx, 0.52, 0.22), i * 85);
    });
    if (victory) {
      setTimeout(() => this.playGong(0.85), 320);
    }
  }

  playClick() {
    if (!this._ready()) return;
    this.playPluck(6, 0.14, 0.14);
  }

  _playDrum(startFreq, endFreq, duration, volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
