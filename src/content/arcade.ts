export type ArcadeKind = 'orbs' | 'runes' | 'strike';

export interface ArcadeDef {
  id: ArcadeKind;
  name: string;
  blurb: string;
  howTo: string;
  /** Rough play time, for the card. */
  seconds: number;
}

export const ARCADE_GAMES: ArcadeDef[] = [
  {
    id: 'orbs',
    name: 'Orb Rush',
    blurb: 'Pop glowing orbs before they fade.',
    howTo: 'Tap gems to pop them. Golden orbs are worth triple. Avoid the dark bombs.',
    seconds: 20,
  },
  {
    id: 'runes',
    name: 'Rune Echo',
    blurb: 'Watch the runes light up, then repeat the pattern.',
    howTo: 'Remember the sequence and tap the runes in the same order. Each round adds one more.',
    seconds: 40,
  },
  {
    id: 'strike',
    name: 'Perfect Strike',
    blurb: 'Time your swing to land in the glowing zone.',
    howTo: 'Tap Strike when the moving marker is inside the zone. The zone shrinks and the marker speeds up.',
    seconds: 25,
  },
];

export const ARCADE_KINDS: ArcadeKind[] = ARCADE_GAMES.map((g) => g.id);

export function getArcadeDef(id: string): ArcadeDef | undefined {
  return ARCADE_GAMES.find((g) => g.id === id);
}
