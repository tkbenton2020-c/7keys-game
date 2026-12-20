// Lightweight WebAudio procedural SFX (zero external audio files, safe on mobile)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  unlock() {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  tone(freq, dur = 0.12, type = 'sine', gain = 0.08, endFreq = null) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }
  noise(dur = 0.10, gain = 0.06, cutoff = 1200) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(cutoff, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
    } catch {}
  }
  swing(step = 0) {
    if (step === 0) {
      this.tone(290, 0.13, 'triangle', 0.095, 115);
      this.noise(0.11, 0.055, 1600);
    } else if (step === 1) {
      this.tone(360, 0.12, 'triangle', 0.095, 145);
      this.noise(0.10, 0.06, 2000);
    } else {
      // Heavy overhead windup whoosh + deep slam cleave
      this.tone(220, 0.18, 'sawtooth', 0.075, 72);
      this.noise(0.16, 0.08, 950);
    }
  }
  heavyImpact() {
    this.tone(115, 0.20, 'triangle', 0.13, 42);
    this.noise(0.15, 0.09, 520);
  }
  breakWood() {
    this.tone(195, 0.09, 'square', 0.075, 68);
    this.noise(0.14, 0.095, 900);
    setTimeout(() => this.tone(135, 0.08, 'triangle', 0.06, 58), 35);
  }
  breakPot() {
    this.tone(680, 0.07, 'triangle', 0.08, 320);
    this.noise(0.12, 0.09, 2600);
    setTimeout(() => this.tone(920, 0.06, 'sine', 0.05, 510), 28);
  }
  pickup()  { this.tone(520, 0.10, 'sine', 0.09, 780); setTimeout(() => this.tone(780, 0.14, 'sine', 0.08, 1040), 70); }
  combine() { this.tone(440, 0.10, 'triangle', 0.09, 660); setTimeout(() => this.tone(660, 0.12, 'triangle', 0.09, 880), 90); setTimeout(() => this.tone(880, 0.22, 'sine', 0.10, 1175), 180); }
  water()   { this.tone(310, 0.18, 'sine', 0.10, 580); setTimeout(() => this.tone(460, 0.22, 'sine', 0.08, 260), 110); }
  douse()   { this.tone(180, 0.35, 'sawtooth', 0.06, 65); setTimeout(() => this.combine(), 220); }
  talk()    { this.tone(360, 0.05, 'triangle', 0.05, 420); }
  potion()  { this.tone(600, 0.14, 'sine', 0.09, 900); setTimeout(() => this.tone(900, 0.18, 'sine', 0.09, 1200), 100); }
  ui()      { this.tone(480, 0.06, 'sine', 0.05, 560); }
  door(opening = true) {
    this.tone(opening ? 190 : 155, 0.06, 'square', 0.04, opening ? 120 : 95);
    setTimeout(() => {
      this.tone(opening ? 165 : 220, 0.22, 'sawtooth', 0.032, opening ? 245 : 135);
    }, 45);
  }
  dogBark() {
    this.tone(420, 0.08, 'triangle', 0.09, 640);
    setTimeout(() => this.tone(480, 0.09, 'triangle', 0.08, 360), 95);
  }
  hawkScreech() {
      if (!this.ctx) return; const ac = this.ctx;
      const now = ac.currentTime;
      const osc = ac.createOscillator(), gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(2150, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.36);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.40);
    }
    horseWhinny() {
    this.tone(540, 0.14, 'sawtooth', 0.05, 780);
    setTimeout(() => this.tone(720, 0.18, 'triangle', 0.06, 380), 110);
  }
}

export const sfx = new SoundFX();
