/**
 * Original composed themes. Every song is a short score written as data: a chord for each bar, a lead
 * melody, a bass line and a drum pattern. A realm supplies the key, scale and tempo, so the same score
 * sounds different in each realm. Nothing here is a recording or a third-party tune.
 *
 * Bars have 16 steps (sixteenth notes). Melody notation, one character per step:
 *   '.' rest, '-' hold the previous note, '0'-'9' scale degree above the key note (7 is the next octave),
 *   'a', 'b', 'c' the degrees just below the key note (-1, -2, -3).
 * Bass notation: '0' chord root, '5' chord fifth, '8' chord root an octave up. Drums: 'x' hit, '.' rest.
 */
export type SongId =
  | 'march'
  | 'lullaby'
  | 'drive'
  | 'shimmer'
  | 'dirge'
  | 'bounce'
  | 'anthem'
  | 'ballad'
  | 'chase'
  | 'dawn'
  | 'forge'
  | 'voyage'
  | 'twilight'
  | 'siege'
  | 'jubilee'
  | 'abyss';

export const SONG_BARS = 16;
export const STEPS_PER_BAR = 16;

export interface Song {
  id: SongId;
  name: string;
  /** One line shown in Settings under the track picker. */
  hint: string;
  /** Multiplies the realm's tempo so slow realms can still carry an energetic song. */
  tempoScale: number;
  /** Chord roots as scale degrees: four bars for the first phrase, four for the second. */
  chords: number[];
  /** Two four-bar phrases of lead melody. */
  phrases: [string[], string[]];
  /** Replaces the last bar of each phrase the second time it is played. */
  endings: [string, string];
  bass: string;
  kick: string;
  snare: string;
  hat: string;
  /** How long a short lead note keeps ringing, in steps. */
  ring: number;
}

export const SONGS: Record<SongId, Song> = {
  march: {
    id: 'march',
    name: 'Banner March',
    hint: 'Marching drums and a bold horn-like theme',
    tempoScale: 1.45,
    chords: [0, 5, 3, 4, 0, 3, 5, 4],
    phrases: [
      ['4--2--0-2--4--7-', '9--7--5-7-9-7-5-', '7--5--3-5--7--9-', '8--6--4-6--8--6-'],
      ['7--9--7-4-2-4-7-', '5--7--5-3--5--7-', '9--9--7-5--7--9-', '8--6--4-6--8--6-'],
    ],
    endings: ['8--9--8-6-4-6-7-', '8--6--4-2--4--6-'],
    bass: '0.0.8.0.0.0.5.8.',
    kick: 'x.....x.x.....x.',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    ring: 2,
  },
  lullaby: {
    id: 'lullaby',
    name: 'Moonlit Drift',
    hint: 'Slow and dreamy, with no drums at first',
    tempoScale: 1,
    chords: [0, 2, 3, 0, 5, 3, 4, 0],
    phrases: [
      ['4-------2-----0-', '2-------4-------', '5-----3-5-----7-', '4-------0-------'],
      ['7-----9-7-------', '5-------3-5-----', '6-----4-6-----8-', '7---------------'],
    ],
    endings: ['4---2---0---2---', '7-------4---2---'],
    bass: '0.......5.......',
    kick: 'x.......x.......',
    snare: '................',
    hat: '................',
    ring: 4,
  },
  drive: {
    id: 'drive',
    name: 'Stormrunner',
    hint: 'Fast and driving, built for racing through monsters',
    tempoScale: 1.4,
    chords: [0, 0, 5, 6, 0, 3, 5, 4],
    phrases: [
      ['4.4.2.4.7.4.2.0.', '2.4.7.9.7.4.2.4.', '5.7.9.7.5.7.9.7.', '6.8.6.4.6.8.6.4.'],
      ['7.4.2.4.7.9.7.4.', '5.3.5.7.5.3.2.3.', '9.7.5.7.9.7.5.2.', '8.6.4.6.8.9.8.6.'],
    ],
    endings: ['6.8.9.8.6.4.6.7.', '8.6.4.2.4.6.4.2.'],
    bass: '0.0.8.0.0.0.5.0.',
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.xx',
    ring: 2,
  },
  shimmer: {
    id: 'shimmer',
    name: 'Crystal Tide',
    hint: 'Light, flowing arpeggios like moving water',
    tempoScale: 1.3,
    chords: [0, 5, 3, 4, 0, 2, 3, 4],
    phrases: [
      ['0..2..4..7..4..2', '5..7..9..7..5..4', '3..5..7..5..3..5', '4..6..8..6..4..6'],
      ['7..9..7..4..2..4', '2..4..6..4..2..4', '7..5..3..5..7..9', '8..6..4..6..8..6'],
    ],
    endings: ['4..6..8..9..8..6', '8..6..4..2..4..6'],
    bass: '0.....5.0.....5.',
    kick: 'x.......x.....x.',
    snare: '........x.......',
    hat: '..x...x...x...x.',
    ring: 5,
  },
  dirge: {
    id: 'dirge',
    name: 'Hollow Crown',
    hint: 'Slow and heavy, a funeral march for a fallen crown',
    tempoScale: 1.15,
    chords: [0, 5, 0, 6, 3, 5, 6, 0],
    phrases: [
      ['0-----2-4-----2-', '5-------7-----5-', '0-----2-4-----7-', '6-------3-----4-'],
      ['3-----5-7-----5-', '5-----7-9-----7-', '6-----8-6-----4-', '0---------------'],
    ],
    endings: ['6-----8-9-----8-', '0-------2---4---'],
    bass: '0.......0.....5.',
    kick: 'x.......x.....x.',
    snare: '........x.......',
    hat: '................',
    ring: 5,
  },
  bounce: {
    id: 'bounce',
    name: 'Sunward Road',
    hint: 'Cheerful and bouncy, made for walking a long road',
    tempoScale: 1.35,
    chords: [0, 3, 4, 0, 5, 3, 4, 0],
    phrases: [
      ['4..2..0.2..4.7..', '5..3..5.7..5.3..', '6..4..6.8..6.4..', '4..7..4.2..0....'],
      ['9..7..5.7..9.7..', '7..5..3.5..7.5..', '8..6..4.6..8.6..', '7..4..2.4..7....'],
    ],
    endings: ['4..7..9.7..4.2..', '7..9..7.4..2.0..'],
    bass: '0.0...0.0.0...5.',
    kick: 'x.....x.x.x.....',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.xx',
    ring: 2,
  },
  anthem: {
    id: 'anthem',
    name: 'Rising Heroes',
    hint: 'Heroic and rising, the big moment before a boss',
    tempoScale: 1.3,
    chords: [0, 4, 5, 3, 3, 4, 0, 4],
    phrases: [
      ['0--4--7-7--9--7-', '6--4--6-4--6--8-', '5--7--9-7--5--7-', '5--3--5-3-----2-'],
      ['3--5--7-5--7--9-', '4--6--8-6--4--6-', '7--9--7-4--2--4-', '6-------4-----6-'],
    ],
    endings: ['5--7--9-7-9-7-5-', '6--8--9-8--6--4-'],
    bass: '0.0.8.0.0.0.8.5.',
    kick: 'x.....x.x.....x.',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    ring: 2,
  },
  ballad: {
    id: 'ballad',
    name: 'Ember Hearth',
    hint: 'Warm and slow, like a campfire after the fight',
    tempoScale: 0.95,
    chords: [0, 5, 3, 4, 3, 1, 4, 0],
    phrases: [
      ['4-----2-0-------', '5-----7-5-----2-', '5-----3-5-----7-', '6-------4-------'],
      ['3-----5-7-----5-', '5-----3-1-----3-', '4-----6-8-----6-', '7---------------'],
    ],
    endings: ['6---4---1---4---', '4---2---0-------'],
    bass: '0.....5.0.....5.',
    kick: 'x.....x.........',
    snare: '................',
    hat: '..x...x...x...x.',
    ring: 4,
  },
  chase: {
    id: 'chase',
    name: 'Night Chase',
    hint: 'Fast minor-key runs over a pounding beat',
    tempoScale: 1.5,
    chords: [0, 6, 5, 6, 0, 3, 4, 4],
    phrases: [
      ['0.2.4.2.0.2.4.7.', '6.1.3.1.6.1.3.1.', '5.7.9.7.5.7.9.7.', '6.8.6.1.3.1.6.8.'],
      ['4.7.9.7.4.2.0.2.', '5.7.5.3.5.7.9.7.', '6.8.6.4.6.8.6.4.', '4.6.8.9.8.6.4.6.'],
    ],
    endings: ['6.8.9.8.6.4.3.1.', '8.6.4.6.8.9.8.9.'],
    bass: '0.0.8.0.0.0.8.0.',
    kick: 'x...x...x...x...',
    snare: '....x.......x..x',
    hat: 'x.x.x.x.x.x.x.xx',
    ring: 2,
  },
  dawn: {
    id: 'dawn',
    name: 'Dawnlight',
    hint: 'Calm and hopeful, the sun coming up over the realm',
    tempoScale: 1.1,
    chords: [0, 3, 4, 0, 5, 3, 4, 0],
    phrases: [
      ['0---2---4---7---', '5---3---5---7---', '6---4---6---8---', '7---4-2-0-------'],
      ['5---7---9---7---', '5---3---0---3---', '6---8---6---4---', '7-------4-------'],
    ],
    endings: ['7---9---7---4---', '9---7---4---2---'],
    bass: '0.......0...5...',
    kick: 'x.......x.......',
    snare: '........x.......',
    hat: '..x...x...x...x.',
    ring: 4,
  },
  forge: {
    id: 'forge',
    name: 'Anvil Chorus',
    hint: 'Heavy, hammering rhythm with a stubborn melody',
    tempoScale: 1.2,
    chords: [0, 0, 6, 5, 0, 3, 6, 5],
    phrases: [
      ['0..0..0.2..4..2.', '0..0..0.4..2..0.', '6..6..6.1..3..1.', '5..5..5.0..2..0.'],
      ['4..4..4.2..0..2.', '3..3..3.5..7..5.', '6..6..6.8..6..3.', '5..7..9.7..5..2.'],
    ],
    endings: ['5..7..9.7..5..0.', '9..7..5.7..9..7.'],
    bass: '0..0..0.0.0.0.5.',
    kick: 'x..x..x.x..x..x.',
    snare: '....x.......x...',
    hat: 'x...x...x...x...',
    ring: 2,
  },
  voyage: {
    id: 'voyage',
    name: 'Open Sea',
    hint: 'A rolling, lilting tune for long journeys',
    tempoScale: 1.25,
    chords: [0, 4, 5, 3, 3, 1, 4, 0],
    phrases: [
      ['4..2..0..2..4..7', '6..4..6..8..6..4', '5..7..9..7..5..0', '5..3..5..7..5..3'],
      ['3..5..7..5..3..5', '1..3..5..3..1..3', '4..6..8..6..4..6', '7..4..2..4..0..2'],
    ],
    endings: ['5..7..9..7..5..3', '7..9..7..4..2..0'],
    bass: '0..0..5..0..5...',
    kick: 'x.....x..x..x...',
    snare: '........x.......',
    hat: '..x..x..x..x..x.',
    ring: 5,
  },
  twilight: {
    id: 'twilight',
    name: 'Twilight Garden',
    hint: 'Relaxed and sleepy, easy to leave on for hours',
    tempoScale: 0.9,
    chords: [0, 2, 5, 3, 1, 4, 0, 0],
    phrases: [
      ['4-------2-0-----', '4-----6-4-----2-', '5-----7---5---2-', '5---3---0-------'],
      ['3-----5-3-----1-', '6-----4-6-----8-', '7---4---2-------', '4---2---0-------'],
    ],
    endings: ['5---3-5-7-------', '4-----7-9-----7-'],
    bass: '0......0..5.....',
    kick: 'x.......x.x.....',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    ring: 4,
  },
  siege: {
    id: 'siege',
    name: 'Iron Siege',
    hint: 'Slow, stomping and grim, a wall of drums',
    tempoScale: 1.1,
    chords: [0, 6, 5, 4, 0, 5, 6, 0],
    phrases: [
      ['0-----0-2-----4-', '6-----6-1-----3-', '5-----5-0-----2-', '4---6---4-------'],
      ['7-----4-2-----4-', '5-----7-9-----7-', '6-----8-6-----3-', '7-------4---2---'],
    ],
    endings: ['4---6---8---6---', '7-----9-7-----4-'],
    bass: '0...0...0...5...',
    kick: 'x...x...x...x...',
    snare: '........x.......',
    hat: '................',
    ring: 3,
  },
  jubilee: {
    id: 'jubilee',
    name: 'Festival Lights',
    hint: 'Bright and playful, with a lot of notes',
    tempoScale: 1.4,
    chords: [0, 3, 0, 4, 5, 3, 4, 0],
    phrases: [
      ['4.2.4.7.9.7.4.2.', '5.3.5.7.5.3.5.0.', '7.4.7.9.7.4.2.4.', '6.4.6.8.6.4.6.1.'],
      ['5.7.9.7.5.7.5.2.', '3.5.7.5.3.5.7.5.', '4.6.8.6.4.6.8.9.', '7.9.7.4.2.4.7.4.'],
    ],
    endings: ['6.8.9.8.6.4.6.8.', '9.7.9.7.4.2.0...'],
    bass: '0.0...0.0.0...5.',
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.xx',
    ring: 2,
  },
  abyss: {
    id: 'abyss',
    name: 'Abyssal Hymn',
    hint: 'Deep and still, long notes that echo',
    tempoScale: 0.85,
    chords: [0, 5, 6, 3, 0, 4, 5, 0],
    phrases: [
      ['0-------4-------', '5-------2-------', '6-------3-------', '5-------0-------'],
      ['4-------2-------', '6-------4-------', '7-------5-------', '4-------0-------'],
    ],
    endings: ['5-----3-0---2-0-', '4-----2-0-------'],
    bass: '0.......5.......',
    kick: 'x...............',
    snare: '................',
    hat: '................',
    ring: 6,
  },
};

export const SONG_IDS = Object.keys(SONGS) as SongId[];

export function isSongId(v: unknown): v is SongId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(SONGS, v);
}

export type SongVoice = 'lead' | 'bass' | 'kick' | 'snare' | 'hat';

export interface SongEvent {
  voice: SongVoice;
  /** Scale degree above the key note (lead) or of the chord (bass). */
  degree: number;
  /** Length in steps. */
  steps: number;
  /** 0..1 loudness hint. */
  accent: number;
}

/** The chord root, as a scale degree, for a bar of the 16-bar form. */
export function barChord(song: Song, bar: number): number {
  const b = ((bar % SONG_BARS) + SONG_BARS) % SONG_BARS;
  return song.chords[(b < 8 ? 0 : 4) + (b % 4)];
}

/** The melody text for a bar of the 16-bar form: each phrase is played twice with a new ending the second time. */
export function melodyBar(song: Song, bar: number): string {
  const b = ((bar % SONG_BARS) + SONG_BARS) % SONG_BARS;
  const phrase = b < 8 ? 0 : 1;
  const pos = b % 4;
  const secondPass = b % 8 >= 4;
  return secondPass && pos === 3 ? song.endings[phrase] : song.phrases[phrase][pos];
}

/** Chord tones of a triad on this degree. */
export function chordTones(root: number): number[] {
  return [root, root + 2, root + 4].map((d) => ((d % 7) + 7) % 7);
}

function degreeOf(ch: string): number | null {
  if (ch >= '0' && ch <= '9') return Number(ch);
  if (ch >= 'a' && ch <= 'c') return -(ch.charCodeAt(0) - 96);
  return null;
}

/** Whether the drums play this bar. The first four bars of a calm song leave them out so the song can build. */
export function drumsPlay(bar: number, boss: boolean): boolean {
  return boss || ((bar % SONG_BARS) + SONG_BARS) % SONG_BARS >= 4;
}

/** Everything that starts on this step. Pure, so the score can be tested without any audio. */
export function songStep(song: Song, bar: number, step: number, boss: boolean): SongEvent[] {
  const out: SongEvent[] = [];
  const chord = barChord(song, bar);
  const melody = melodyBar(song, bar);

  const d = degreeOf(melody[step]);
  if (d !== null) {
    let length = 1;
    while (step + length < STEPS_PER_BAR && melody[step + length] === '-') length++;
    out.push({ voice: 'lead', degree: d, steps: length === 1 ? song.ring : length, accent: step % 4 === 0 ? 1 : 0.8 });
  }

  const b = song.bass[step];
  if (b === '0' || b === '5' || b === '8') {
    const offset = b === '0' ? 0 : b === '5' ? 4 : 7;
    out.push({ voice: 'bass', degree: chord + offset, steps: boss ? 1.5 : 2, accent: step === 0 ? 1 : 0.85 });
  }

  if (drumsPlay(bar, boss)) {
    const lastBar = bar % 4 === 3;
    const fill = lastBar && step >= 12 && boss;
    if (boss) {
      if ('x...x...x.x.x...'[step] === 'x') out.push({ voice: 'kick', degree: 0, steps: 1, accent: step === 0 ? 1 : 0.85 });
      if ('....x.......x..x'[step] === 'x' || fill) out.push({ voice: 'snare', degree: 0, steps: 1, accent: 0.9 });
      out.push({ voice: 'hat', degree: 0, steps: 1, accent: step % 2 === 0 ? 0.8 : 0.45 });
    } else {
      if (song.kick[step] === 'x') out.push({ voice: 'kick', degree: 0, steps: 1, accent: step === 0 ? 1 : 0.8 });
      if (song.snare[step] === 'x') out.push({ voice: 'snare', degree: 0, steps: 1, accent: 0.8 });
      if (song.hat[step] === 'x') out.push({ voice: 'hat', degree: 0, steps: 1, accent: step % 4 === 0 ? 0.8 : 0.5 });
    }
  }
  return out;
}
