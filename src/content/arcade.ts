export type ArcadeKind = 'orbs' | 'runes' | 'strike' | 'dash';

export interface ArcadeDef {
  id: ArcadeKind;
  name: string;
  blurb: string;
  howTo: string;
  /** Rough play time, for the card. */
  seconds: number;
  /** Accent colour for the card and the game screen. */
  color: string;
}

export const ARCADE_GAMES: ArcadeDef[] = [
  {
    id: 'orbs',
    name: 'Gem Rush',
    blurb: 'Pop gems before they fade and chain a combo.',
    howTo: 'Tap gems to pop them. Golden gems are worth triple and clocks add time. Every pop in a row raises your multiplier, but a bomb or a missed gem breaks it.',
    seconds: 25,
    color: '#7fe7ff',
  },
  {
    id: 'dash',
    name: 'Meteor Dash',
    blurb: 'Slide to catch falling gems and dodge the rocks.',
    howTo: 'Drag left and right (or use the arrow keys) to move the catcher. Catch gems and gold, and slip past the meteors. You have three hearts.',
    seconds: 25,
    color: '#ff9a5c',
  },
  {
    id: 'runes',
    name: 'Rune Echo',
    blurb: 'Watch the runes light up, then repeat the pattern.',
    howTo: 'Remember the sequence and tap the runes in the same order. Each round adds one more. A wrong rune costs a heart and replays the pattern.',
    seconds: 45,
    color: '#b79bff',
  },
  {
    id: 'strike',
    name: 'Perfect Strike',
    blurb: 'Stop the needle inside the glowing arc.',
    howTo: 'Tap Strike when the needle is inside the arc. The arc shrinks and the needle speeds up with every swing.',
    seconds: 25,
    color: '#ffd166',
  },
];

export const ARCADE_KINDS: ArcadeKind[] = ARCADE_GAMES.map((g) => g.id);

export function getArcadeDef(id: string): ArcadeDef | undefined {
  return ARCADE_GAMES.find((g) => g.id === id);
}
