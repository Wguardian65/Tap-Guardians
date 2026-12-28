/**
 * Sound effects and most music are synthesized with Web Audio, so they need no licensing. The only recordings are
 * the CC0 tracks of the 'Real recordings' music style (see recordings.ts). Frequently repeated sounds get small random
 * pitch variations to avoid fatigue.
 */
import { REALM_RECORDINGS, isRecordingId, recordingUrl, type RecordingId } from './recordings';
import { DEFAULT_MUSIC_STYLE, DEFAULT_MUSIC_TRACK, VOICINGS, type MusicStyleId, type MusicTrackId, type SongTimbre } from './musicStyles';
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
  | 'fury'
  | 'weakPoint'
  | 'bossTrick'
  | 'stagger'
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
  private musicTrack: MusicTrackId = DEFAULT_MUSIC_TRACK;
  private realmSong: Song = SONGS.march;
  private recordings = new Map<RecordingId, AudioBuffer>();
  private recordingLoads = new Map<RecordingId, Promise<void>>();
  private recordingFailed = new Set<RecordingId>();
  private recordingNow: { id: RecordingId; src: AudioBufferSourceNode; gain: GainNode } | null = null;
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
        this.tone('sine', 210 * v, t, 0.003, 0.38, 0.11, bus, 88);
        this.tone('triangle', 420 * v, t, 0.002, 0.12, 0.08, bus, 180);
        this.noise(t, 0.045, 0.07, 'lowpass', 1100, 280, 0.8);
        break;
      case 'wood':
        this.tone('triangle', 680 * v, t, 0.002, 0.34, 0.055, bus, 300);
        this.tone('sine', 160 * v, t, 0.002, 0.18, 0.09, bus, 70);
        this.noise(t, 0.03, 0.16, 'bandpass', 1900, 900, 2.2);
        break;
      case 'pop':
        this.tone('sine', 380 * v, t, 0.002, 0.34, 0.06, bus, 980 * v);
        this.noise(t, 0.02, 0.08, 'bandpass', 2400, 800, 1.4);
        break;
      case 'chime': {
        const notes = [659.25, 783.99, 880, 987.77, 1174.66];
        const f = notes[Math.floor(Math.random() * notes.length)];
        this.tone('sine', f, t, 0.003, 0.16, 0.26, bus);
        this.tone('sine', f * 2, t, 0.003, 0.05, 0.16, bus);
        this.tone('triangle', f * 0.5, t, 0.004, 0.06, 0.2, bus);
        break;
      }
      case 'none':
        break;
      default:
        this.tone('sine', 160 * v, t, 0.002, 0.6, 0.1, bus, 48);
        this.tone('triangle', 520 * v, t, 0.002, 0.16, 0.07, bus, 220);
        this.noise(t, 0.055, 0.34, 'highpass', 3200, 900, 0.75);
    }
  }

  setMusicStyle(id: MusicStyleId): void {
    if (id === this.musicStyle) return;
    this.musicStyle = id;
    this.beat = Math.ceil(this.beat / 16) * 16;
    this.chordIndex = 0;
  }

  /** Picks the song that plays everywhere, or 'auto' to let each realm choose its own. */
  setMusicTrack(id: MusicTrackId): void {
    if (id === this.musicTrack) return;
    this.musicTrack = id;
    this.applySong();
  }

  /** The song that is playing now. */
  get currentSong(): Song {
    return this.song;
  }

  setStyle(style: MusicStyle): void {
    this.style = style;
    this.chordIndex = 0;
    this.realmSong = isSongId(style.song) ? SONGS[style.song] : SONGS.march;
    this.applySong();
  }

  private applySong(): void {
    const next = isSongId(this.musicTrack) ? SONGS[this.musicTrack] : this.realmSong;
    if (next !== this.song) {
      this.song = next;
      this.restartAtBar = true;
    }
  }

  /** The recording that should be playing now, or null when the style plays synthesized music. */
  private wantedRecording(): RecordingId | null {
    if (this.musicStyle !== 'recorded') return null;
    if (isRecordingId(this.musicTrack)) return this.musicTrack;
    const pair = REALM_RECORDINGS[this.realmSong.id];
    return this.boss ? pair.boss : pair.rest;
  }

  /** True when the recorded style has to fall back to the synthesized themes because a file could not load. */
  private recordingsUnavailable(): boolean {
    const want = this.wantedRecording();
    return want !== null && this.recordingFailed.has(want);
  }

  private loadRecording(id: RecordingId): Promise<void> {
    const known = this.recordingLoads.get(id);
    if (known) return known;
    const ctx = this.ctx;
    if (!ctx || this.recordingFailed.has(id)) return Promise.resolve();
    const job = fetch(recordingUrl(id))
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        this.recordings.set(id, buffer);
      })
      .catch(() => {
        this.recordingFailed.add(id);
      });
    this.recordingLoads.set(id, job);
    return job;
  }

  private updateRecording(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const want = this.recordingsUnavailable() ? null : this.wantedRecording();
    if (this.musicStyle === 'recorded') {
      const pair = REALM_RECORDINGS[this.realmSong.id];
      void this.loadRecording(pair.rest);
      void this.loadRecording(pair.boss);
      if (want) void this.loadRecording(want);
    }
    if (this.recordingNow?.id === want) return;
    if (want && !this.recordings.has(want)) return;
    const old = this.recordingNow;
    const t = ctx.currentTime;
    if (old) {
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0, t, 0.5);
      window.setTimeout(() => {
        try {
          old.src.stop();
        } catch {
          /* already stopped */
        }
        old.src.disconnect();
        old.gain.disconnect();
      }, 4000);
      this.recordingNow = null;
    }
    const buffer = want ? this.recordings.get(want) : undefined;
    if (!want || !buffer) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.setTargetAtTime(1, t, 0.5);
    src.connect(gain).connect(this.musicBus);
    src.start(t);
    this.recordingNow = { id: want, src, gain };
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
        if (this.tapSound === 'classic') {
          this.noise(t, 0.1, 0.28, 'bandpass', 2800 * v, 650, 1.15);
          this.tone('triangle', 180 * v, t, 0.004, 0.08, 0.08, bus, 90);
        } else if (this.tapSound !== 'none' && this.tapSound !== 'chime') {
          this.noise(t, 0.06, 0.1, 'bandpass', 2200 * v, 900, 1.1);
        }
        break;
      case 'hit': {
        if (t - this.lastHit < 0.03) return;
        this.lastHit = t;
        this.tapHit(t, bus, v);
        break;
      }
      case 'crit':
        this.tone('sine', 110 * v, t, 0.003, 0.85, 0.18, bus, 36);
        this.noise(t, 0.14, 0.5, 'bandpass', 4600, 700, 0.95);
        this.tone('triangle', 1320 * v, t, 0.003, 0.22, 0.38, bus);
        this.tone('triangle', 1980 * v, t + 0.012, 0.003, 0.14, 0.32, bus);
        this.tone('sine', 990 * v, t + 0.02, 0.003, 0.14, 0.24, bus);
        this.noise(t + 0.02, 0.08, 0.18, 'highpass', 5000, 1800, 0.8);
        break;
      case 'death':
        this.noise(t, 0.48, 0.46, 'lowpass', 2000 * v, 90, 2.2);
        this.tone('sawtooth', 200 * v, t, 0.012, 0.16, 0.4, bus, 48);
        this.tone('triangle', 98 * v, t + 0.05, 0.02, 0.14, 0.55, bus, 32);
        this.tone('sine', 60 * v, t, 0.01, 0.35, 0.35, bus, 28);
        break;
      case 'coin': {
        if (t - this.lastCoin < 0.09) return;
        this.lastCoin = t;
        const base = 1568 * this.vary(0.04);
        this.tone('sine', base, t, 0.002, 0.11, 0.08, bus);
        this.tone('sine', base * 1.335, t + 0.045, 0.002, 0.09, 0.13, bus);
        this.tone('triangle', base * 0.5, t, 0.003, 0.04, 0.1, bus);
        break;
      }
      case 'upgrade':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone('triangle', f, t + i * 0.042, 0.005, 0.22, 0.2, bus));
        this.noise(t + 0.05, 0.2, 0.08, 'highpass', 1800, 5000, 1);
        break;
      case 'ability':
        [349.23, 440, 554.37, 783.99].forEach((f, i) => this.tone('sine', f, t + i * 0.045, 0.01, 0.2, 0.38, bus));
        this.noise(t, 0.45, 0.16, 'highpass', 2200, 7000, 1.1);
        this.tone('triangle', 220, t, 0.02, 0.12, 0.5, bus, 110);
        break;
      case 'fury':
        // A rising roar under a bright rally of notes.
        this.noise(t, 0.55, 0.3, 'bandpass', 300, 3200, 1.3);
        this.tone('sawtooth', 98, t, 0.04, 0.2, 0.55, bus, 196);
        [392, 523.25, 659.25, 783.99].forEach((f, i) => this.tone('triangle', f, t + 0.08 + i * 0.05, 0.005, 0.2, 0.34, bus));
        break;
      case 'weakPoint':
        // Glass-bright, well above the ordinary critical hit.
        this.tone('sine', 130 * v, t, 0.003, 0.6, 0.16, bus, 48);
        [1568, 2349.3, 3136].forEach((f, i) => this.tone('sine', f * v, t + i * 0.025, 0.002, 0.16, 0.32, bus));
        this.noise(t, 0.09, 0.28, 'highpass', 4200, 8000, 0.8);
        break;
      case 'bossTrick':
        // Low and uneasy: something needs an answer.
        this.tone('sawtooth', 110, t, 0.03, 0.22, 0.5, bus, 82);
        this.tone('triangle', 233.08, t + 0.05, 0.02, 0.2, 0.45, bus);
        this.tone('triangle', 329.63, t + 0.2, 0.02, 0.2, 0.45, bus);
        break;
      case 'stagger':
        // The guard shatters and the boss reels.
        this.noise(t, 0.3, 0.45, 'highpass', 2600, 900, 0.9);
        this.tone('sine', 92, t, 0.003, 0.9, 0.4, bus, 30);
        [523.25, 783.99, 1046.5].forEach((f, i) => this.tone('triangle', f, t + 0.06 + i * 0.05, 0.004, 0.2, 0.34, bus));
        break;
      case 'discovery':
        [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => this.tone('triangle', f, t + i * 0.065, 0.008, 0.22, 0.32, bus));
        this.tone('sine', 523.25, t, 0.02, 0.1, 0.55, bus);
        break;
      case 'companion':
        this.tone('triangle', 466, t, 0.005, 0.18, 0.22, bus);
        this.tone('triangle', 698, t + 0.07, 0.005, 0.16, 0.26, bus);
        this.noise(t, 0.08, 0.06, 'bandpass', 1800, 700, 1.2);
        break;
      case 'bossAppear':
        this.tone('sawtooth', 48, t, 0.1, 0.42, 1.45, bus, 34);
        this.tone('sawtooth', 72, t, 0.1, 0.3, 1.35, bus, 52);
        this.noise(t, 1.35, 0.42, 'lowpass', 700, 60, 3.2);
        this.tone('sine', 62, t, 0.005, 1.0, 0.55, bus, 26);
        this.tone('triangle', 311, t + 0.25, 0.02, 0.12, 0.7, bus);
        break;
      case 'bossFail':
        [392, 349.23, 293.66, 246.94, 196].forEach((f, i) => this.tone('triangle', f, t + i * 0.12, 0.012, 0.22, 0.32, bus));
        this.noise(t + 0.1, 0.5, 0.15, 'lowpass', 400, 80, 2);
        break;
      case 'stageClear':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone('square', f, t + i * 0.065, 0.005, 0.08, 0.28, bus));
        [261.63, 392, 523.25].forEach((f, i) => this.tone('triangle', f, t + i * 0.03, 0.012, 0.16, 0.75, bus));
        this.noise(t + 0.15, 0.25, 0.1, 'highpass', 2000, 6000, 1);
        break;
      case 'realm':
        this.noise(t, 1.3, 0.28, 'bandpass', 280, 5200, 2.1);
        [0, 7, 12, 19, 24].forEach((n, i) => this.tone('sine', midiToHz(this.style.rootMidi + 24 + n), t + i * 0.11, 0.02, 0.13, 0.95, bus));
        break;
      case 'ui':
        this.tone('sine', 920 * v, t, 0.002, 0.09, 0.055, bus);
        this.tone('triangle', 1380 * v, t, 0.002, 0.03, 0.04, bus);
        break;
      case 'denied':
        this.tone('square', 170, t, 0.004, 0.07, 0.14, bus, 120);
        this.tone('square', 140, t + 0.07, 0.004, 0.05, 0.12, bus, 100);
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
    this.updateRecording();
    if (this.musicStyle === 'recorded' && !this.recordingsUnavailable()) return;
    const v = VOICINGS[this.musicStyle === 'recorded' ? 'realm' : this.musicStyle];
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
      const timbre = v.composed.timbre;
      if (this.stepInBar === 0) this.playPad(barChord(this.song, this.bar), t, stepLen * STEPS_PER_BAR, 0);
      const at = this.stepInBar % 2 === 1 ? t + stepLen * (v.composed.swing ?? 0) : t;
      for (const e of songStep(this.song, this.bar, this.stepInBar, this.boss)) this.playSongEvent(e, at, stepLen, timbre);
    }
    this.stepInBar++;
    if (this.stepInBar >= STEPS_PER_BAR) {
      this.stepInBar = 0;
      this.bar++;
    }
  }

  private playSongEvent(e: SongEvent, t: number, stepLen: number, timbre: SongTimbre): void {
    const bus = this.musicBus;
    if (!bus) return;
    const dur = e.steps * stepLen;
    switch (e.voice) {
      case 'lead':
        this.leadNote(midiToHz(this.scaleNote(e.degree, timbre === 'chip' ? 2 : timbre === 'organ' ? 0 : 1)), t, dur, e.accent, timbre);
        break;
      case 'bass':
        this.bassNote(midiToHz(this.scaleNote(e.degree, -1)), t, dur, e.accent, timbre);
        break;
      case 'kick':
        this.kickHit(t, e.accent, timbre);
        break;
      case 'snare':
        this.snareHit(t, e.accent, timbre);
        break;
      case 'hat':
        this.hatHit(t, e.accent, timbre);
        break;
    }
  }

  private kickHit(t: number, accent: number, timbre: SongTimbre): void {
    const bus = this.musicBus;
    if (!bus) return;
    switch (timbre) {
      case 'chip':
        this.tone('sine', 120, t, 0.002, 0.55 * accent, 0.16, bus, 42);
        break;
      case 'orchestra':
        this.tone('sine', 110, t, 0.004, 0.6 * accent, 0.5, bus, 52);
        this.noise(t, 0.08, 0.05 * accent, 'lowpass', 400, 150, 0.7, bus);
        break;
      case 'synth':
        this.tone('sine', 160, t, 0.001, 0.7 * accent, 0.2, bus, 40);
        this.noise(t, 0.015, 0.1 * accent, 'highpass', 3000, 2500, 0.7, bus);
        break;
      case 'lofi':
        this.tone('sine', 110, t, 0.004, 0.45 * accent, 0.22, bus, 48);
        break;
      case 'organ':
        this.tone('sine', 90, t, 0.006, 0.5 * accent, 0.6, bus, 40);
        break;
      default:
        this.tone('sine', 140, t, 0.002, 0.55 * accent, 0.16, bus, 42);
    }
  }

  private snareHit(t: number, accent: number, timbre: SongTimbre): void {
    const bus = this.musicBus;
    if (!bus) return;
    switch (timbre) {
      case 'chip':
        this.noise(t, 0.13, 0.2 * accent, 'highpass', 2400, 1000, 0.9, bus);
        break;
      case 'orchestra':
        this.noise(t, 0.22, 0.16 * accent, 'bandpass', 1800, 900, 0.8, bus);
        this.tone('triangle', 170, t, 0.002, 0.12 * accent, 0.12, bus, 110);
        break;
      case 'synth':
        this.noise(t, 0.2, 0.24 * accent, 'bandpass', 2600, 1200, 0.9, bus);
        this.tone('triangle', 220, t, 0.001, 0.2 * accent, 0.1, bus, 130);
        break;
      case 'lofi':
        this.noise(t, 0.12, 0.12 * accent, 'lowpass', 2200, 900, 0.7, bus);
        break;
      case 'organ':
        this.noise(t, 0.3, 0.07 * accent, 'bandpass', 1200, 500, 0.6, bus);
        break;
      default:
        this.noise(t, 0.13, 0.2 * accent, 'bandpass', 2400, 1000, 0.9, bus);
        this.tone('triangle', 200, t, 0.002, 0.16 * accent, 0.09, bus, 120);
    }
  }

  private hatHit(t: number, accent: number, timbre: SongTimbre): void {
    const bus = this.musicBus;
    if (!bus) return;
    switch (timbre) {
      case 'orchestra':
        this.noise(t, 0.12, 0.025 * accent, 'highpass', 6000, 8000, 0.6, bus);
        break;
      case 'synth':
        this.noise(t, 0.05, 0.07 * accent, 'highpass', 8000, 10000, 0.7, bus);
        break;
      case 'lofi':
        this.noise(t, 0.05, 0.035 * accent, 'bandpass', 6000, 5000, 0.8, bus);
        break;
      case 'organ':
        break;
      default:
        this.noise(t, 0.04, 0.05 * accent, 'highpass', 7000, 9000, 0.7, bus);
    }
  }

  private leadNote(f: number, t: number, dur: number, accent: number, timbre: SongTimbre): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const chip = timbre === 'chip';
    const g = ctx.createGain();
    const hold = Math.max(0.12, timbre === 'organ' ? dur * 1.05 : dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const voices: OscillatorNode[] = [];
    const add = (type: OscillatorType, mult: number, detune: number, level: number, vibrato = 0) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f * mult;
      o.detune.value = detune;
      const lg = ctx.createGain();
      lg.gain.value = level;
      o.connect(lg).connect(filter);
      voices.push(o);
      if (vibrato > 0 && hold > 0.5) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 5.2;
        depth.gain.value = vibrato;
        lfo.connect(depth).connect(o.detune);
        lfo.start(t + 0.18);
        lfo.stop(t + hold + 0.05);
      }
    };
    let peak: number;
    switch (timbre) {
      case 'orchestra': {
        peak = 0.1 * accent;
        filter.frequency.value = this.boss ? 3000 : 2000;
        const attack = this.boss ? 0.03 : 0.07;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + attack);
        g.gain.exponentialRampToValueAtTime(peak * 0.7, t + Math.max(attack + 0.01, hold * 0.6));
        g.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.1);
        add('sawtooth', 1, -9, 0.6, 7);
        add('sawtooth', 1, 9, 0.6, 7);
        add('triangle', 2, 0, 0.25);
        break;
      }
      case 'synth': {
        peak = 0.1 * accent;
        filter.frequency.setValueAtTime(this.boss ? 4200 : 3200, t);
        filter.frequency.exponentialRampToValueAtTime(1200, t + Math.min(0.4, hold));
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
        g.gain.exponentialRampToValueAtTime(peak * 0.6, t + Math.min(0.2, hold * 0.4));
        g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
        add('sawtooth', 1, -8, 0.6);
        add('sawtooth', 1, 8, 0.6);
        add('square', 0.5, 0, 0.3);
        break;
      }
      case 'lofi': {
        peak = 0.13 * accent;
        filter.frequency.value = 1900;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.35, Math.min(hold, 1.6)));
        add('sine', 1, 0, 1, 12);
        add('sine', 2, 4, 0.22);
        add('triangle', 4, 0, 0.05);
        break;
      }
      case 'organ': {
        peak = 0.09 * accent;
        filter.frequency.value = 2600;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.05);
        g.gain.setValueAtTime(peak, t + Math.max(0.06, hold - 0.18));
        g.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.2);
        add('sine', 1, 0, 1);
        add('sine', 2, 0, 0.6);
        add('sine', 3, 0, 0.35);
        add('sine', 4, 0, 0.2);
        break;
      }
      case 'chip': {
        peak = 0.07 * accent;
        filter.frequency.value = 5000;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
        g.gain.exponentialRampToValueAtTime(peak * 0.55, t + Math.min(0.25, hold * 0.4));
        g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
        add('square', 1, 0, 1);
        break;
      }
      default: {
        peak = 0.14 * accent;
        filter.frequency.value = this.boss ? 3800 : 2600;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
        g.gain.exponentialRampToValueAtTime(peak * 0.55, t + Math.min(0.25, hold * 0.4));
        g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
        add('triangle', 1, 0, 1, 5);
        add(this.boss ? 'sawtooth' : 'sine', 1, 6, 0.5, 5);
      }
    }
    filter.connect(g);
    g.connect(bus);
    if (this.delay && !chip && timbre !== 'organ') g.connect(this.delay);
    const tail = timbre === 'orchestra' || timbre === 'organ' ? 0.3 : 0.05;
    for (const o of voices) {
      o.start(t);
      o.stop(t + hold + tail);
    }
  }

  private bassNote(f: number, t: number, dur: number, accent: number, timbre: SongTimbre): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const chip = timbre === 'chip';
    const hold = Math.max(0.1, dur * (timbre === 'organ' ? 1.4 : 0.9));
    const g = ctx.createGain();
    const peak = (chip ? 0.16 : timbre === 'organ' ? 0.15 : 0.13) * accent;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (timbre === 'orchestra' || timbre === 'organ' ? 0.03 : 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    switch (timbre) {
      case 'synth':
        filter.frequency.setValueAtTime(this.boss ? 1400 : 1000, t);
        filter.frequency.exponentialRampToValueAtTime(260, t + Math.min(0.25, hold));
        break;
      case 'orchestra':
        filter.frequency.value = this.boss ? 800 : 550;
        break;
      case 'lofi':
        filter.frequency.value = 420;
        break;
      case 'organ':
        filter.frequency.value = 500;
        break;
      default:
        filter.frequency.value = this.boss ? 900 : 650;
    }
    const o = ctx.createOscillator();
    o.type = timbre === 'lofi' ? 'sine' : chip || timbre === 'organ' ? 'triangle' : 'sawtooth';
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
