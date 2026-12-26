class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone(freq, endFreq, dur, type = 'triangle', gainVal = 0.14) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + dur);
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  playNoise(dur, filterFreq = 900, gainVal = 0.12) {
    if (this.muted || !this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gainVal;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  swordSwing(comboIdx = 0) {
    const base = [420, 500, 340][comboIdx % 3];
    this.playNoise(0.11, base * 2.2, 0.11);
    this.playTone(base, base * 0.45, 0.11, 'sawtooth', 0.06);
  }

  swordHit(heavy = false) {
    this.playNoise(heavy ? 0.14 : 0.09, heavy ? 520 : 880, heavy ? 0.18 : 0.13);
    this.playTone(heavy ? 170 : 230, 55, heavy ? 0.16 : 0.10, 'triangle', heavy ? 0.2 : 0.14);
  }

  heroHurt() {
    this.playTone(180, 68, 0.18, 'sawtooth', 0.16);
    this.playNoise(0.12, 420, 0.14);
  }

  dodgeRoll() {
    this.playNoise(0.16, 1300, 0.09);
    this.playTone(260, 420, 0.14, 'sine', 0.07);
  }

  perfectEvade() {
    this.playTone(587, 880, 0.16, 'sine', 0.14);
    setTimeout(() => this.playTone(880, 1175, 0.18, 'triangle', 0.12), 65);
  }

  crateSmash(kind = 'crate') {
    if (kind === 'barrel') {
      this.playNoise(0.18, 520, 0.19);
      this.playTone(135, 42, 0.16, 'triangle', 0.14);
      setTimeout(() => this.playNoise(0.09, 1180, 0.11), 45);
    } else {
      this.playNoise(0.16, 760, 0.18);
      this.playTone(170, 52, 0.14, 'square', 0.10);
      setTimeout(() => this.playNoise(0.08, 1450, 0.10), 40);
    }
  }

  coin() {
    this.playTone(980, 1320, 0.09, 'sine', 0.11);
  }

  flask() {
    this.playTone(360, 740, 0.22, 'sine', 0.13);
  }

  beaconRelight() {
    [293.6, 369.9, 440, 587.3].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 1.02, 0.36, 'triangle', 0.15), i * 95);
    });
  }
}

export const sfx = new SoundEngine();
