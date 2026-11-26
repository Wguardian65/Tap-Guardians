/**
 * Recorded music. Every file in public/assets/music is dedicated to the public domain (CC0 1.0) by its author on
 * OpenGameArt.org; see public/assets/music/CREDITS.txt and ASSETS.md. Recordings only play in the "Real recordings"
 * music style and are fetched on demand, so players who never choose it never download them.
 */
import type { SongId } from './songs';

export const RECORDINGS = {
  'magician-village': {
    title: 'Magician Village', author: 'beardalaxy', mood: 'calm',
    hint: 'A small, bright village theme with a storybook feel',
    source: 'https://opengameart.org/content/magician-village-loop',
  },
  'peaceful-ville': {
    title: 'Peaceful Ville', author: 'Bobjt', mood: 'calm',
    hint: 'A short, cheerful town tune',
    source: 'https://opengameart.org/content/peacefull-ville',
  },
  'village-of-snow': {
    title: 'Village of Snow', author: 'zesona', mood: 'calm',
    hint: 'Slow, ambient and wintry',
    source: 'https://opengameart.org/content/village-of-snow',
  },
  'hot-springs-town': {
    title: 'Hot Springs Town', author: 'Kistol', mood: 'calm',
    hint: 'Warm and relaxed, a long town theme',
    source: 'https://opengameart.org/content/hot-springs-town',
  },
  'heavy-dungeon': {
    title: 'Heavy Dungeon', author: 'MintoDog', mood: 'dark',
    hint: 'Weighty, brooding dungeon music',
    source: 'https://opengameart.org/content/heavy-dungeon',
  },
  'heartfelt-battle': {
    title: 'Heartfelt Battle', author: 'request', mood: 'battle',
    hint: 'Strings, piano and horn in a fantasy battle',
    source: 'https://opengameart.org/content/heartfelt-battle-loopable-fantasy-stringspianohorn',
  },
  'hope-orchestral-battle': {
    title: 'Hope', author: 'MintoDog', mood: 'battle',
    hint: 'Fast orchestral battle music with bright tunes',
    source: 'https://opengameart.org/content/hopeorchestral-battle-music',
  },
  'the-final-battle': {
    title: 'The Final Battle', author: 'skrjablin', mood: 'battle',
    hint: 'Dramatic orchestral boss music',
    source: 'https://opengameart.org/content/the-final-battle',
  },
} as const satisfies Record<string, { title: string; author: string; mood: 'calm' | 'dark' | 'battle'; hint: string; source: string }>;

export type RecordingId = keyof typeof RECORDINGS;

export const RECORDING_IDS = Object.keys(RECORDINGS) as RecordingId[];

export function isRecordingId(v: unknown): v is RecordingId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(RECORDINGS, v);
}

/** Which recording each realm plays when exploring and when fighting its boss, keyed by the realm's song. */
export const REALM_RECORDINGS: Record<SongId, { rest: RecordingId; boss: RecordingId }> = {
  march: { rest: 'magician-village', boss: 'heartfelt-battle' },
  shimmer: { rest: 'peaceful-ville', boss: 'hope-orchestral-battle' },
  lullaby: { rest: 'village-of-snow', boss: 'heartfelt-battle' },
  drive: { rest: 'hot-springs-town', boss: 'hope-orchestral-battle' },
  dirge: { rest: 'heavy-dungeon', boss: 'the-final-battle' },
  bounce: { rest: 'peaceful-ville', boss: 'the-final-battle' },
  anthem: { rest: 'magician-village', boss: 'hope-orchestral-battle' },
  ballad: { rest: 'hot-springs-town', boss: 'heartfelt-battle' },
  chase: { rest: 'heavy-dungeon', boss: 'hope-orchestral-battle' },
  dawn: { rest: 'peaceful-ville', boss: 'heartfelt-battle' },
  forge: { rest: 'heavy-dungeon', boss: 'the-final-battle' },
  voyage: { rest: 'magician-village', boss: 'hope-orchestral-battle' },
  twilight: { rest: 'village-of-snow', boss: 'the-final-battle' },
  siege: { rest: 'heavy-dungeon', boss: 'the-final-battle' },
  jubilee: { rest: 'peaceful-ville', boss: 'hope-orchestral-battle' },
  abyss: { rest: 'village-of-snow', boss: 'the-final-battle' },
};

export function recordingUrl(id: RecordingId): string {
  return `${import.meta.env.BASE_URL}assets/music/${id}.ogg`;
}
