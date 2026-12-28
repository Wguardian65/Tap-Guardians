/**
 * What makes each fight in the main climb different: Elite traits, one trick per realm boss, and the short tips shown
 * the first time each appears. The numbers are in `BALANCE.flow`; the rules run in `src/simulation/BattleFlow.ts`.
 */

export const ELITE_TRAITS = ['armored', 'swift', 'golden'] as const;
export type EliteTrait = (typeof ELITE_TRAITS)[number];

export interface EliteTraitDef {
  label: string;
  /** One line shown when it appears. */
  text: string;
  /** Tint over the monster's usual art. */
  tint: number;
}

export const ELITE_TRAIT_INFO: Record<EliteTrait, EliteTraitDef> = {
  armored: { label: 'Armored', text: 'Its armor halves every hit except weak point hits.', tint: 0x9fc4ff },
  swift: { label: 'Swift', text: 'It runs away soon. Bring it down first.', tint: 0x8dffc2 },
  golden: { label: 'Golden', text: 'Tough, and packed with gold.', tint: 0xffd873 },
};

/**
 * shield: the boss takes less damage. helpers: it heals while its helpers stand. rage: its timer runs faster.
 * mend: it heals quickly. veil: companions cannot hit it.
 */
export type TrickKind = 'shield' | 'helpers' | 'rage' | 'mend' | 'veil';

export interface TrickDef {
  kind: TrickKind;
  name: string;
  /** What it does and how to answer it. */
  text: string;
  color: number;
}

/** The answer to each trick: land this many taps in time, or hit the weak point once. */
export const TRICK_ANSWER: Record<TrickKind, 'taps' | 'weakPoint'> = {
  shield: 'taps',
  helpers: 'taps',
  rage: 'taps',
  mend: 'weakPoint',
  veil: 'weakPoint',
};

const HIT_WEAK = 'Hit the glowing weak point!';

/** Each realm boss's own trick, by realm id. */
export const REALM_TRICKS: Record<string, TrickDef> = {
  hollowwood: { kind: 'shield', name: 'Bark Ward', text: 'Bark covers it. Tap fast to break through!', color: 0x9fd37a },
  'crystal-expanse': { kind: 'mend', name: 'Crystal Regrowth', text: `Its shards knit together. ${HIT_WEAK}`, color: 0xc79bff },
  frostveil: { kind: 'shield', name: 'Ice Armor', text: 'Ice covers it. Tap fast to shatter it!', color: 0x8fe3ff },
  'ashen-wastes': { kind: 'rage', name: 'Burning Rage', text: 'Your time burns away. Tap fast to douse it!', color: 0xff7a3c },
  'drowned-kingdom': { kind: 'helpers', name: 'Call of the Deep', text: 'Its servants heal it. Tap fast to scatter them!', color: 0x5fc8d8 },
  'endless-void': { kind: 'veil', name: 'Void Veil', text: `Companions cannot reach it. ${HIT_WEAK}`, color: 0x9a6bff },
  'gilded-dunes': { kind: 'helpers', name: 'Tomb Guards', text: 'Its guards heal it. Tap fast to scatter them!', color: 0xf2c14e },
  stormspire: { kind: 'rage', name: 'Gathering Storm', text: 'Your time runs faster. Tap fast to break the storm!', color: 0xffe36b },
  'venom-marsh': { kind: 'mend', name: 'Rotting Bloom', text: `It feeds on the marsh. ${HIT_WEAK}`, color: 0x9be04a },
  'celestial-citadel': { kind: 'shield', name: 'Halo Shield', text: 'Light covers it. Tap fast to break it!', color: 0xfff2b8 },
  'clockwork-depths': { kind: 'rage', name: 'Overdrive', text: 'The clock runs faster. Tap fast to jam the gears!', color: 0xe09a4a },
  'bloodmoon-reach': { kind: 'mend', name: 'Blood Feast', text: `It drinks the moonlight. ${HIT_WEAK}`, color: 0xff5a6e },
  'dreaming-garden': { kind: 'veil', name: 'Sleeping Mist', text: `Companions fall asleep. ${HIT_WEAK}`, color: 0xff9ad5 },
  'obsidian-throne': { kind: 'helpers', name: "King's Guard", text: 'His guards heal him. Tap fast to scatter them!', color: 0xb8a4d8 },
};

/** Shown once per save, the first time each thing happens. */
export const FLOW_TIPS = {
  combo: 'Keep tapping to build your combo. Fill it for Fury: bigger hits and more gold.',
  weakPoint: 'A weak point! Tap the glowing spot for a huge hit.',
  elite: 'An Elite! Tougher than the rest, with better loot.',
  teams: 'Two of your companions work well together. See Companion Teams in the Companions tab.',
} as const;
export type FlowTipId = keyof typeof FLOW_TIPS;

export const isFlowTipId = (v: unknown): v is FlowTipId => typeof v === 'string' && Object.hasOwn(FLOW_TIPS, v);
