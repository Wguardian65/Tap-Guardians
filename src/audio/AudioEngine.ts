/**
 * Original procedural audio: every sound effect and the music bed are synthesized with Web Audio,
 * so there are no third-party audio assets to license. Frequently repeated sounds get small random
 * pitch variations to avoid fatigue.
 */
import { DEFAULT_MUSIC_STYLE, VOICINGS, type MusicStyleId } from './musicStyles';
import { DEFAULT_TAP_SOUND, type TapSound } from './tapSounds';
import { SONGS, STEPS_PER_BAR, barChord, isSongId, songStep, type Song, type SongEvent } from './songs';

export type Sfx =
  | 'swing'
  | 'hit'
  | 'crit'
  | 'death'
  | 'coin'
  | 'upgrade'
  | 'bossAppear'
  | 'bossFail'
  | 'stageClear'
  | 'realm'
  | 'ability'
  | 'discovery'
  | 'companion'
  | 'ui'
  | 'denied';

interface MusicStyle {
  rootMidi: number;
  scale: number[];
  tempo: number;
  song?: string;
}

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private delay: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxVolume = 0.7;
  private musicVolume = 0.45;
  private tapSound: TapSound = DEFAULT_TAP_SOUND;
  private musicStyle: MusicStyleId = DEFAULT_MUSIC_STYLE;
  private style: MusicStyle = { rootMidi: 50, scale: [0, 2, 3, 5, 7, 9, 10], tempo: 76 };
  private boss = false;
  private schedulerId: number | null = null;
  private nextBeatTime = 0;
  private beat = 0;
  private song: Song = SONGS.march;
  private bar = 0;
  private stepInBar = 0;
  private nextStepTime = 0;
  private restartAtBar = false;
  private lastCoin = 0;
  private lastHit = 0;
  private padVoices: { osc: OscillatorNode[]; gain: GainNode } | null = null;
  private chordIndex = 0;
  unlocked = false;

  /** Must be called from a user gesture (browsers block audio until then). */
  unlock(): void {
    if (this.unlocked) {
      void this.ctx?.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxVolume;
    this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.musicVolume * 0.55;
    this.musicBus.connect(this.master);
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 0.36;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    this.delay.connect(fb).connect(this.delay);
    this.delay.connect(wet).connect(this.musicBus);
    const len = ctx.sampleRate;
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.unlocked = true;
    void ctx.resume();
    this.startMusic();
  }

  setVolumes(sfx: number, music: number): void {
    this.sfxVolume = sfx;
    this.musicVolume = music;
    const t = this.ctx?.currentTime ?? 0;
    this.sfxBus?.gain.setTargetAtTime(sfx, t, 0.05);
    this.musicBus?.gain.setTargetAtTime(music * 0.55, t, 0.2);
  }

  setTapSound(sound: TapSound): void {
    this.tapSound = sound;
  }

  /** Plays the chosen tap sound once, so the setting can be auditioned. */
  previewTapSound(sound: TapSound): void {
    const previous = this.tapSound;
    this.tapSound = sound;
    this.play('swing');
    this.play('hit');
    this.tapSound = previous;
  }

  private tapHit(t: number, bus: AudioNode, v: number): void {
    switch (this.tapSound) {
      case 'soft':
        this.tone('sine', 190 * v, t, 0.004, 0.32, 0.1, bus, 95);
        this.noise(t, 0.04, 0.05, 'lowpass', 900, 300, 0.7);
        break;
      case 'wood':
        this.tone('triangle', 640 * v, t, 0.002, 0.3, 0.05, bus, 340);
        this.noise(t, 0.025, 0.12, 'bandpass', 1800, 1200, 2.5);
        break;
      case 'pop':
        this.tone('sine', 360 * v, t, 0.002, 0.3, 0.07, bus, 880 * v);
        break;
      case 'chime': {
        const notes = [659.25, 783.99, 880, 987.77, 1174.66];
        const f = notes[Math.floor(Math.random() * notes.length)];
        this.tone('sine', f, t, 0.003, 0.14, 0.22, bus);
        this.tone('sine', f * 2, t, 0.003, 0.04, 0.14, bus);
        break;
      }
      case 'none':
        break;
      default:
        this.tone('sine', 150 * v, t, 0.003, 0.55, 0.09, bus, 55);
        this.noise(t, 0.05, 0.3, 'highpass', 3000, 1200, 0.7);
    }
  }

  setMusicStyle(id: MusicStyleId): void {
    if (id === this.musicStyle) return;
    this.musicStyle = id;
    this.beat = Math.ceil(this.beat / 16) * 16;
    this.chordIndex = 0;
  }

  setStyle(style: MusicStyle): void {
    this.style = style;
    this.chordIndex = 0;
    const next = isSongId(style.song) ? SONGS[style.song] : SONGS.march;
    if (next !== this.song) {
      this.song = next;
      this.restartAtBar = true;
    }
  }

  setBossMode(on: boolean): void {
    this.boss = on;
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    if (this.unlocked) void this.ctx?.resume();
  }

  private vary(amount = 0.06): number {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  private env(gain: GainNode, t: number, attack: number, peak: number, decay: number): void {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private tone(type: OscillatorType, freq: number, t: number, attack: number, peak: number, decay: number, dest: AudioNode, glideTo?: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + attack + decay);
    const g = ctx.createGain();
    this.env(g, t, attack, peak, decay);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + attack + decay + 0.05);
  }

  private noise(t: number, duration: number, peak: number, filterType: BiquadFilterType, from: number, to: number, q = 1, dest?: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.sfxBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = this.vary(0.1);
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
    const g = ctx.createGain();
    this.env(g, t, 0.004, peak, duration);
    src.connect(f).connect(g).connect(dest ?? this.sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + duration + 0.05);
  }

  play(name: Sfx): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || this.sfxVolume <= 0) return;
    const t = ctx.currentTime + 0.005;
    const v = this.vary();
    switch (name) {
      case 'swing':
        if (this.tapSound === 'classic') this.noise(t, 0.09, 0.25, 'bandpass', 2600 * v, 700, 1.2);
        break;
      case 'hit': {
        if (t - this.lastHit < 0.03) return;
        this.lastHit = t;
        this.tapHit(t, bus, v);
        break;
      }
      case 'crit':
        this.tone('sine', 120 * v, t, 0.003, 0.8, 0.16, bus, 40);
        this.noise(t, 0.12, 0.45, 'bandpass', 4200, 900, 0.9);
        this.tone('triangle', 1320 * v, t, 0.004, 0.18, 0.35, bus);
        this.tone('triangle', 1980 * v, t + 0.01, 0.004, 0.1, 0.3, bus);
        break;
      case 'death':
        this.noise(t, 0.4, 0.4, 'lowpass', 1800 * v, 120, 2);
        this.tone('sawtooth', 220 * v, t, 0.01, 0.12, 0.35, bus, 60);
        break;
      case 'coin': {
        if (t - this.lastCoin < 0.09) return;
        this.lastCoin = t;
        const base = 1568 * this.vary(0.04);
        this.tone('sine', base, t, 0.002, 0.09, 0.07, bus);
        this.tone('sine', base * 1.335, t + 0.05, 0.002, 0.07, 0.12, bus);
        break;
      }
      case 'upgrade':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone('triangle', f, t + i * 0.045, 0.005, 0.2, 0.18, bus));
        break;
      case 'ability':
        [392, 523.25, 783.99].forEach((f, i) => this.tone('sine', f, t + i * 0.05, 0.01, 0.22, 0.35, bus));
        this.noise(t, 0.4, 0.12, 'highpass', 2400, 6000, 1);
        break;
      case 'discovery':
        [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => this.tone('triangle', f, t + i * 0.07, 0.008, 0.2, 0.3, bus));
        break;
      case 'companion':
        this.tone('triangle', 440, t, 0.005, 0.15, 0.2, bus);
        this.tone('triangle', 660, t + 0.08, 0.005, 0.15, 0.25, bus);
        break;
      case 'bossAppear':
        this.tone('sawtooth', 55, t, 0.08, 0.35, 1.3, bus, 41);
        this.tone('sawtooth', 82.4, t, 0.08, 0.25, 1.2, bus, 61);
        this.noise(t, 1.2, 0.35, 'lowpass', 600, 80, 3);
        this.tone('sine', 70, t, 0.005, 0.9, 0.5, bus, 30);
        break;
      case 'bossFail':
        [392, 349.23, 293.66, 246.94].forEach((f, i) => this.tone('triangle', f, t + i * 0.13, 0.01, 0.2, 0.3, bus));
        break;
      case 'stageClear':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone('square', f, t + i * 0.07, 0.005, 0.07, 0.25, bus));
        [261.63, 392].forEach((f) => this.tone('triangle', f, t, 0.01, 0.15, 0.7, bus));
        break;
      case 'realm':
        this.noise(t, 1.2, 0.25, 'bandpass', 300, 5000, 2);
        [0, 7, 12, 19].forEach((n, i) => this.tone('sine', midiToHz(this.style.rootMidi + 24 + n), t + i * 0.12, 0.02, 0.12, 0.9, bus));
        break;
      case 'ui':
        this.tone('sine', 880 * v, t, 0.002, 0.08, 0.05, bus);
        break;
      case 'denied':
        this.tone('square', 180, t, 0.004, 0.06, 0.12, bus, 140);
        break;
    }
  }

  private startMusic(): void {
    if (!this.ctx || this.schedulerId !== null) return;
    this.nextBeatTime = this.ctx.currentTime + 0.2;
    this.schedulerId = window.setInterval(() => this.schedule(), 100);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || ctx.state !== 'running') return;
    const v = VOICINGS[this.musicStyle];
    if (v.composed) {
      if (this.nextStepTime < ctx.currentTime) this.nextStepTime = ctx.currentTime + 0.05;
      const tempo = this.style.tempo * this.song.tempoScale * v.composed.tempo[this.boss ? 1 : 0];
      const stepLen = 60 / tempo / 4;
      while (this.nextStepTime < ctx.currentTime + 0.35) {
        this.playSongStep(this.nextStepTime, stepLen);
        this.nextStepTime += stepLen;
      }
      return;
    }
    if (this.nextBeatTime < ctx.currentTime) this.nextBeatTime = ctx.currentTime + 0.05;
    const tempo = this.style.tempo * (this.boss ? v.bossTempoScale : v.tempoScale);
    const beatLen = 60 / tempo / 2;
    while (this.nextBeatTime < ctx.currentTime + 0.35) {
      this.playBeat(this.beat, this.nextBeatTime, beatLen);
      this.nextBeatTime += beatLen;
      this.beat++;
    }
  }

  private playSongStep(t: number, stepLen: number): void {
    const bus = this.musicBus;
    const v = VOICINGS[this.musicStyle];
    if (!bus || !v.composed) return;
    if (this.stepInBar === 0 && this.restartAtBar) {
      this.bar = 0;
      this.restartAtBar = false;
    }
    if (this.musicVolume > 0) {
      const chip = v.composed.timbre === 'chip';
      if (this.stepInBar === 0) this.playPad(barChord(this.song, this.bar), t, stepLen * STEPS_PER_BAR, 0);
      for (const e of songStep(this.song, this.bar, this.stepInBar, this.boss)) this.playSongEvent(e, t, stepLen, chip);
    }
    this.stepInBar++;
    if (this.stepInBar >= STEPS_PER_BAR) {
      this.stepInBar = 0;
      this.bar++;
    }
  }

  private playSongEvent(e: SongEvent, t: number, stepLen: number, chip: boolean): void {
    const bus = this.musicBus;
    if (!bus) return;
    const dur = e.steps * stepLen;
    switch (e.voice) {
      case 'lead':
        this.leadNote(midiToHz(this.scaleNote(e.degree, chip ? 2 : 1)), t, dur, e.accent, chip);
        break;
      case 'bass':
        this.bassNote(midiToHz(this.scaleNote(e.degree, -1)), t, dur, e.accent, chip);
        break;
      case 'kick':
        this.tone('sine', chip ? 120 : 140, t, 0.002, 0.55 * e.accent, 0.16, bus, 42);
        break;
      case 'snare':
        this.noise(t, 0.13, 0.2 * e.accent, chip ? 'highpass' : 'bandpass', 2400, 1000, 0.9, bus);
        if (!chip) this.tone('triangle', 200, t, 0.002, 0.16 * e.accent, 0.09, bus, 120);
        break;
      case 'hat':
        this.noise(t, 0.04, 0.05 * e.accent, 'highpass', 7000, 9000, 0.7, bus);
        break;
    }
  }

  private leadNote(f: number, t: number, dur: number, accent: number, chip: boolean): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const g = ctx.createGain();
    const peak = (chip ? 0.07 : 0.14) * accent;
    const hold = Math.max(0.12, dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(peak * 0.55, t + Math.min(0.25, hold * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
    const voices: OscillatorNode[] = [];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = chip ? 5000 : this.boss ? 3800 : 2600;
    if (chip) {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      o.connect(filter);
      voices.push(o);
    } else {
      for (const [type, detune, level] of [['triangle', 0, 1], [this.boss ? 'sawtooth' : 'sine', 6, 0.5]] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.detune.value = detune;
        const lg = ctx.createGain();
        lg.gain.value = level;
        o.connect(lg).connect(filter);
        voices.push(o);
        if (hold > 0.5) {
          const lfo = ctx.createOscillator();
          const depth = ctx.createGain();
          lfo.frequency.value = 5.2;
          depth.gain.value = 5;
          lfo.connect(depth).connect(o.detune);
          lfo.start(t + 0.18);
          lfo.stop(t + hold + 0.05);
        }
      }
    }
    filter.connect(g);
    g.connect(bus);
    if (this.delay && !chip) g.connect(this.delay);
    for (const o of voices) {
      o.start(t);
      o.stop(t + hold + 0.05);
    }
  }

  private bassNote(f: number, t: number, dur: number, accent: number, chip: boolean): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const hold = Math.max(0.1, dur * 0.9);
    const g = ctx.createGain();
    const peak = (chip ? 0.16 : 0.13) * accent;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.boss ? 900 : 650;
    const o = ctx.createOscillator();
    o.type = chip ? 'triangle' : 'sawtooth';
    o.frequency.value = f;
    o.connect(filter).connect(g).connect(bus);
    o.start(t);
    o.stop(t + hold + 0.05);
  }

  private scaleNote(degree: number, octave: number): number {
    const s = VOICINGS[this.musicStyle].scale ?? this.style.scale;
    const idx = ((degree % s.length) + s.length) % s.length;
    const oct = Math.floor(degree / s.length);
    return this.style.rootMidi + s[idx] + 12 * (oct + octave);
  }

  private playBeat(beat: number, t: number, beatLen: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.musicVolume <= 0) return;
    const v = VOICINGS[this.musicStyle];
    const progression = [0, 5, 3, 4];
    const barBeats = 16;
    if (beat % barBeats === 0) {
      this.chordIndex = (beat / barBeats) % progression.length;
      this.playPad(progression[this.chordIndex], t, beatLen * barBeats);
    }
    const chordRoot = progression[this.chordIndex];
    const density = v.density[this.boss ? 1 : 0];
    if (Math.random() < density && beat % (this.boss ? 1 : 2) === 0) {
      const deg = chordRoot + v.arpDegrees[Math.floor(Math.random() * v.arpDegrees.length)];
      const f = midiToHz(this.scaleNote(deg, v.arpOctave));
      const decay = beatLen * v.arpDecay;
      this.pluck(v.arpWave, f, t, v.arpGain, decay, bus);
      if (v.bell) this.pluck('sine', f * 2.01, t, v.arpGain * 0.3, decay * 0.5, bus);
    }
    if (!v.drums) return;
    if (this.boss) {
      if (beat % 4 === 0) this.tone('sine', 90, t, 0.003, 0.5, 0.22, bus, 38);
      if (beat % 4 === 2) this.noise(t, 0.06, 0.12, 'highpass', 6000, 3000, 0.7, bus);
    } else if (beat % 16 === 8) {
      this.tone('sine', 70, t, 0.01, 0.18, 0.5, bus, 45);
    }
  }

  private pluck(type: OscillatorType, f: number, t: number, gain: number, decay: number, bus: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    const g = ctx.createGain();
    this.env(g, t, 0.005, gain, decay);
    osc.connect(g);
    g.connect(bus);
    if (this.delay) g.connect(this.delay);
    osc.start(t);
    osc.stop(t + decay + 0.1);
  }

  private playPad(degree: number, t: number, duration: number, octave = -1, chord: number[] = [0, 2, 4]): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    if (this.padVoices) {
      const old = this.padVoices;
      old.gain.gain.setTargetAtTime(0.0001, t, 0.6);
      old.osc.forEach((o) => o.stop(t + 3));
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    const v = VOICINGS[this.musicStyle];
    gain.gain.exponentialRampToValueAtTime(v.padGain[this.boss ? 1 : 0], t + 1.2);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = v.padCutoff[this.boss ? 1 : 0];
    filter.Q.value = 0.8;
    gain.connect(filter).connect(bus);
    const notes = octave === -1 ? [this.scaleNote(degree, -1), this.scaleNote(degree + 2, -1), this.scaleNote(degree + 4, -1), this.scaleNote(degree, -2)] : chord.map((c) => this.scaleNote(degree + c, octave));
    const osc = notes.flatMap((n) =>
      [-6, 6].map((detune) => {
        const o = ctx.createOscillator();
        o.type = v.padWave;
        o.frequency.value = midiToHz(n);
        o.detune.value = detune;
        o.connect(gain);
        o.start(t);
        o.stop(t + duration + 3);
        return o;
      }),
    );
    this.padVoices = { osc, gain };
  }
}
