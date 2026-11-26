/**
 * Music styles. All of them except 'recorded' are played by the original Web Audio synthesizer, so they use no
 * recording, sample or third-party tune. 'recorded' plays the CC0 tracks listed in recordings.ts.
 */
import { isRecordingId, type RecordingId } from './recordings';
import { isSongId, type SongId } from './songs';

/** 'auto' follows the realm; any song id plays that song everywhere. */
export type MusicTrackId = 'auto' | SongId | RecordingId;

export const DEFAULT_MUSIC_TRACK: MusicTrackId = 'auto';

export function isMusicTrackId(v: unknown): v is MusicTrackId {
  return v === 'auto' || isSongId(v) || isRecordingId(v);
}

/** How the composed songs are voiced: the instrument set that plays the lead, bass and drums. */
export type SongTimbre = 'soft' | 'chip' | 'orchestra' | 'synth' | 'lofi' | 'organ';

export interface MusicVoicing {
  padWave: OscillatorType;
  /** Pad volume at rest and during boss fights. */
  padGain: [number, number];
  padCutoff: [number, number];
  arpWave: OscillatorType;
  arpGain: number;
  /** Chance of a note on an eligible beat at rest and during boss fights. */
  density: [number, number];
  /** Octave offset of the plucked notes. */
  arpOctave: number;
  /** Chord tones a pluck can choose from, as scale degrees above the chord root. */
  arpDegrees: number[];
  /** Pluck decay length in beats. */
  arpDecay: number;
  /** Adds a quiet octave-up partial to each pluck (bell-like). */
  bell: boolean;
  tempoScale: number;
  bossTempoScale: number;
  /** Low drum hits during boss fights and a soft pulse at rest. */
  drums: boolean;
  /** Fixed scale to use instead of the realm's own. */
  scale?: number[];
  /** Plays the composed songs from songs.ts (melody, bass and drums) instead of random plucks. */
  composed?: { timbre: SongTimbre; tempo: [number, number]; swing?: number };
}

export const MUSIC_STYLES = [
  { id: 'realm', label: 'Realm themes', hint: 'A composed theme for every realm, with a harder remix during boss fights' },
  { id: 'calm', label: 'Calm drift', hint: 'Slow, soft pads with the occasional note' },
  { id: 'musicbox', label: 'Music box', hint: 'Gentle bell-like plucks over a faint pad' },
  { id: 'chiptune', label: 'Retro chiptune', hint: 'The same themes as retro square-wave chiptune' },
  { id: 'orchestra', label: 'Orchestral', hint: 'Strings and brass with timpani, playing the composed songs' },
  { id: 'synthwave', label: 'Synthwave', hint: 'Bright saw leads, pulsing bass and punchy drums' },
  { id: 'lofi', label: 'Lo-fi chill', hint: 'Soft electric piano, a laid-back swing and mellow drums' },
  { id: 'organ', label: 'Cathedral', hint: 'A pipe organ with a deep pedal bass and slow drums' },
  { id: 'recorded', label: 'Real recordings', hint: 'Eight free-to-use (CC0) tracks by independent composers, with battle music for bosses' },
] as const;

export type MusicStyleId = (typeof MUSIC_STYLES)[number]['id'];

export const DEFAULT_MUSIC_STYLE: MusicStyleId = 'realm';

export function isMusicStyleId(v: unknown): v is MusicStyleId {
  return MUSIC_STYLES.some((s) => s.id === v);
}

const MAJOR_PENTATONIC_PLUS = [0, 2, 4, 5, 7, 9, 11];

export const VOICINGS: Record<MusicStyleId, MusicVoicing> = {
  realm: {
    padWave: 'sawtooth',
    padGain: [0.06, 0.07],
    padCutoff: [900, 1400],
    arpWave: 'triangle',
    arpGain: 0.09,
    density: [0.45, 0.85],
    arpOctave: 1,
    arpDegrees: [0, 2, 4, 7, 9],
    arpDecay: 3,
    bell: false,
    tempoScale: 1,
    bossTempoScale: 1.45,
    drums: true,
    composed: { timbre: 'soft', tempo: [1, 1.18] },
  },
  calm: {
    padWave: 'sine',
    padGain: [0.09, 0.1],
    padCutoff: [700, 900],
    arpWave: 'sine',
    arpGain: 0.06,
    density: [0.12, 0.3],
    arpOctave: 1,
    arpDegrees: [0, 2, 4],
    arpDecay: 6,
    bell: false,
    tempoScale: 0.75,
    bossTempoScale: 1.1,
    drums: false,
  },
  recorded: {
    padWave: 'sine',
    padGain: [0, 0],
    padCutoff: [700, 900],
    arpWave: 'sine',
    arpGain: 0,
    density: [0, 0],
    arpOctave: 1,
    arpDegrees: [0],
    arpDecay: 1,
    bell: false,
    tempoScale: 1,
    bossTempoScale: 1,
    drums: false,
  },
  musicbox: {
    padWave: 'triangle',
    padGain: [0.025, 0.03],
    padCutoff: [600, 800],
    arpWave: 'sine',
    arpGain: 0.11,
    density: [0.55, 0.8],
    arpOctave: 2,
    arpDegrees: [0, 2, 4, 7, 9, 11],
    arpDecay: 2.2,
    bell: true,
    tempoScale: 0.95,
    bossTempoScale: 1.25,
    drums: false,
  },
  chiptune: {
    padWave: 'square',
    padGain: [0.018, 0.024],
    padCutoff: [1200, 1800],
    arpWave: 'square',
    arpGain: 0.045,
    density: [0.7, 0.95],
    arpOctave: 1,
    arpDegrees: [0, 2, 4, 7, 9, 11],
    arpDecay: 1.1,
    bell: false,
    tempoScale: 1.25,
    bossTempoScale: 1.4,
    drums: true,
    scale: MAJOR_PENTATONIC_PLUS,
    composed: { timbre: 'chip', tempo: [1.06, 1.2] },
  },
  orchestra: {
    padWave: 'sawtooth',
    padGain: [0.05, 0.065],
    padCutoff: [800, 1300],
    arpWave: 'triangle',
    arpGain: 0.09,
    density: [0.45, 0.85],
    arpOctave: 1,
    arpDegrees: [0, 2, 4, 7, 9],
    arpDecay: 3,
    bell: false,
    tempoScale: 1,
    bossTempoScale: 1.4,
    drums: true,
    composed: { timbre: 'orchestra', tempo: [0.95, 1.12] },
  },
  synthwave: {
    padWave: 'sawtooth',
    padGain: [0.045, 0.06],
    padCutoff: [1100, 1700],
    arpWave: 'sawtooth',
    arpGain: 0.07,
    density: [0.6, 0.9],
    arpOctave: 1,
    arpDegrees: [0, 2, 4, 7, 9],
    arpDecay: 1.6,
    bell: false,
    tempoScale: 1.1,
    bossTempoScale: 1.4,
    drums: true,
    composed: { timbre: 'synth', tempo: [1.05, 1.22] },
  },
  lofi: {
    padWave: 'triangle',
    padGain: [0.06, 0.07],
    padCutoff: [650, 900],
    arpWave: 'sine',
    arpGain: 0.08,
    density: [0.3, 0.5],
    arpOctave: 1,
    arpDegrees: [0, 2, 4, 7],
    arpDecay: 3,
    bell: false,
    tempoScale: 0.85,
    bossTempoScale: 1.1,
    drums: true,
    composed: { timbre: 'lofi', tempo: [0.82, 0.98], swing: 0.3 },
  },
  organ: {
    padWave: 'triangle',
    padGain: [0.08, 0.095],
    padCutoff: [900, 1400],
    arpWave: 'sine',
    arpGain: 0.07,
    density: [0.2, 0.5],
    arpOctave: 0,
    arpDegrees: [0, 2, 4],
    arpDecay: 4,
    bell: false,
    tempoScale: 0.9,
    bossTempoScale: 1.2,
    drums: true,
    composed: { timbre: 'organ', tempo: [0.88, 1.05] },
  },
};
