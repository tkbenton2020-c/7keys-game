// Lightweight WebAudio procedural SFX for 7 Keys ARPG (zero external files)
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
  swing()   { this.tone(240, 0.11, 'triangle', 0.09, 90); }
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
}

export const sfx = new SoundFX();
