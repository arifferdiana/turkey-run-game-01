// Original WebAudio synth for Gobble After Dark: footsteps, gobbles,
// pickup blips, alert stings and win/lose motifs. Nothing is loaded from
// anywhere; every sound is synthesized. Silent until the first gesture.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.stepTimer = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }

  step(running) {
    if (!this.ctx || this.muted) return;
    this.stepTimer -= 1;
    if (this.stepTimer > 0) return;
    this.stepTimer = running ? 9 : 14;
    this.tone(140 + Math.random() * 40, 0.05, 'triangle', 0.05);
  }

  pickup() {
    this.tone(660, 0.09, 'sine', 0.12, 990);
  }

  feather() {
    this.tone(520, 0.12, 'sine', 0.12, 1040);
    setTimeout(() => this.tone(780, 0.12, 'sine', 0.1, 1170), 70);
  }

  key() {
    this.tone(440, 0.1, 'square', 0.08, 660);
    setTimeout(() => this.tone(660, 0.14, 'square', 0.08, 880), 90);
  }

  gobble() {
    this.tone(220, 0.09, 'sawtooth', 0.1, 160);
    setTimeout(() => this.tone(260, 0.09, 'sawtooth', 0.1, 180), 90);
    setTimeout(() => this.tone(200, 0.12, 'sawtooth', 0.1, 140), 180);
  }

  alert() {
    this.tone(330, 0.16, 'square', 0.12, 220);
  }

  hurt() {
    this.tone(300, 0.25, 'sawtooth', 0.14, 90);
  }

  stageClear() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'sine', 0.12), i * 110));
  }

  escaped() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'sine', 0.12), i * 130));
  }

  caught() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.12), i * 150));
  }
}
