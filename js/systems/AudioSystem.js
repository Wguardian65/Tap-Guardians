/**
 * Tiny Web Audio SFX — no asset files required.
 * Respects settings.sfxVolume and unlocks on first user gesture.
 */
export class AudioSystem {
  constructor(gameState) {
    this.state = gameState;
    this.ctx = null;
    this.unlocked = false;
    this._bindUnlock();
  }

  _bindUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this._ensure();
      if (this.ctx?.state === 'suspended') this.ctx.resume();
      this.unlocked = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  _ensure() {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    return this.ctx;
  }

  get volume() {
    const s = this.state.data.settings || {};
    if (s.sfxMuted) return 0;
    return Math.max(0, Math.min(1, s.sfxVolume ?? 0.8));
  }

  tone({ freq = 440, dur = 0.08, type = 'square', gain = 0.08, slide = 0, delay = 0 }) {
    const ctx = this._ensure();
    if (!ctx || this.volume <= 0) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    const v = gain * this.volume;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  tap(crit = false) {
    if (crit) {
      this.tone({ freq: 660, dur: 0.07, type: 'triangle', gain: 0.07 });
      this.tone({ freq: 990, dur: 0.09, type: 'square', gain: 0.05, delay: 0.02 });
    } else {
      this.tone({ freq: 220, dur: 0.05, type: 'square', gain: 0.045, slide: -80 });
    }
  }

  kill(isBoss = false) {
    if (isBoss) {
      this.tone({ freq: 180, dur: 0.2, type: 'sawtooth', gain: 0.07, slide: -100 });
      this.tone({ freq: 360, dur: 0.25, type: 'triangle', gain: 0.06, delay: 0.05 });
      this.tone({ freq: 520, dur: 0.3, type: 'square', gain: 0.04, delay: 0.12 });
    } else {
      this.tone({ freq: 320, dur: 0.1, type: 'triangle', gain: 0.055, slide: 120 });
      this.tone({ freq: 480, dur: 0.12, type: 'square', gain: 0.035, delay: 0.04 });
    }
  }

  boss() {
    this.tone({ freq: 110, dur: 0.28, type: 'sawtooth', gain: 0.08, slide: 40 });
    this.tone({ freq: 165, dur: 0.32, type: 'square', gain: 0.05, delay: 0.08 });
  }

  theme() {
    this.tone({ freq: 392, dur: 0.18, type: 'triangle', gain: 0.06 });
    this.tone({ freq: 523, dur: 0.22, type: 'triangle', gain: 0.05, delay: 0.1 });
    this.tone({ freq: 659, dur: 0.28, type: 'sine', gain: 0.04, delay: 0.2 });
  }

  ui() {
    this.tone({ freq: 520, dur: 0.04, type: 'sine', gain: 0.035 });
  }

  gold() {
    this.tone({ freq: 880, dur: 0.06, type: 'triangle', gain: 0.04 });
    this.tone({ freq: 1320, dur: 0.08, type: 'sine', gain: 0.03, delay: 0.03 });
  }
}
