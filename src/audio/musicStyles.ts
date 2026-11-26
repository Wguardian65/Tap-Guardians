/**
 * Music styles. All of them are played by the same original Web Audio synthesizer, so none of them
 * uses a recording, a sample or a third-party tune: there is nothing to license or attribute.
 */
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
  composed?: { timbre: 'soft' | 'chip'; tempo: [number, number] };
}

export const MUSIC_STYLES = [
  { id: 'realm', label: 'Realm themes', hint: 'A composed theme for every realm, with a harder remix during boss fights' },
  { id: 'calm', label: 'Calm drift', hint: 'Slow, soft pads with the occasional note' },
  { id: 'musicbox', label: 'Music box', hint: 'Gentle bell-like plucks over a faint pad' },
  { id: 'chiptune', label: 'Retro chiptune', hint: 'The same themes as retro square-wave chiptune' },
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
};
