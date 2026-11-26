import type { MonsterDef, MonsterPalette } from './types';

export const SPECIAL_KINDS = ['gildedMimic', 'crystalMimic', 'riftWalker', 'manaWraith', 'timePhantom', 'relicKeeper', 'mimicChest'] as const;
export type SpecialKind = (typeof SPECIAL_KINDS)[number];

/** Specials that can appear from the ordinary special roll. The Mimic Chest has its own, much rarer, roll. */
export const RANDOM_SPECIAL_KINDS = SPECIAL_KINDS.filter((k) => k !== 'mimicChest');

export interface SpecialDef {
  id: SpecialKind;
  name: string;
  reward: string;
  lore: string;
  palette: MonsterPalette;
  /** Size multiplier applied on top of the realm monster it disguises. */
  scale: number;
}

export const SPECIALS: SpecialDef[] = [
  {
    id: 'gildedMimic',
    name: 'Gilded Mimic',
    reward: 'Gold multiplied several times',
    lore: 'It pretends to be an ordinary monster until someone reaches for the treasure it swallowed.',
    palette: { primary: '#c9a227', secondary: '#ffe38a', dark: '#5a3d05', accent: '#fff4b0', eye: '#ffffff' },
    scale: 1.08,
  },
  {
    id: 'crystalMimic',
    name: 'Crystal Mimic',
    reward: 'Realm Crystals and an item',
    lore: 'Its body is a cluster of stolen crystals, and each one hums when struck.',
    palette: { primary: '#2f6fb0', secondary: '#9be7ff', dark: '#0b2740', accent: '#ffffff', eye: '#e0faff' },
    scale: 1.08,
  },
  {
    id: 'riftWalker',
    name: 'Rift Walker',
    reward: 'Skips ahead several stages',
    lore: 'It steps through a tear in the world and drags the battlefield along with it.',
    palette: { primary: '#3b1a5c', secondary: '#b38cff', dark: '#12061f', accent: '#ff6bff', eye: '#ffe6ff' },
    scale: 1.05,
  },
  {
    id: 'manaWraith',
    name: 'Mana Wraith',
    reward: 'Restores all mana',
    lore: 'A thin figure of blue flame that feeds on the magic in the air and gives some back.',
    palette: { primary: '#1c4f6b', secondary: '#7fd6ff', dark: '#06202c', accent: '#6ef0ff', eye: '#ffffff' },
    scale: 1,
  },
  {
    id: 'timePhantom',
    name: 'Time Phantom',
    reward: 'Companions and familiars strike faster for a while',
    lore: 'Clocks stop around it, and everything near it seems to move twice as fast.',
    palette: { primary: '#4a4f66', secondary: '#cfd6ff', dark: '#15182a', accent: '#ffd36b', eye: '#fff8e0' },
    scale: 1,
  },
  {
    id: 'relicKeeper',
    name: 'Vault Keeper',
    reward: 'Boss eggs and Realm Crystals',
    lore: 'The last guardian of the vault. It guards nothing now except the rewards it still carries.',
    palette: { primary: '#5a2a18', secondary: '#e0b070', dark: '#2a120a', accent: '#ffdf7a', eye: '#fff5d6' },
    scale: 1.12,
  },
  {
    id: 'mimicChest',
    name: 'Mimic Chest',
    reward: 'A huge pile of extra gold',
    lore: 'A treasure chest that bites. It hoards every coin it has ever swallowed, so make it cough them up before it runs off.',
    palette: { primary: '#7a4a24', secondary: '#e6b85c', dark: '#2a1408', accent: '#ffd45a', eye: '#ffffff' },
    scale: 0.68,
  },
];

/**
 * On-screen height in world units. Specials are disguised ordinary monsters, so they are sized by their own entry here
 * instead of inheriting the (often towering) realm monster's size.
 */
export const SPECIAL_DISPLAY_HEIGHT: Record<SpecialKind, number> = {
  gildedMimic: 240,
  crystalMimic: 240,
  riftWalker: 290,
  manaWraith: 290,
  timePhantom: 290,
  relicKeeper: 290,
  mimicChest: 222,
};

/** The special kind an art id like `special:gildedMimic:forest-wraith` belongs to, if any. */
export function specialKindFromArtId(id: string): SpecialKind | null {
  const kind = /^special:([^:]+):/.exec(id)?.[1];
  return kind && kind in SPECIAL_DISPLAY_HEIGHT ? (kind as SpecialKind) : null;
}

export function getSpecialDef(id: string): SpecialDef | undefined {
  return SPECIALS.find((s) => s.id === id);
}

/** The realm monster's silhouette, recoloured and enlarged so the special stands out. */
export function specialArtDef(base: MonsterDef, special: SpecialDef): MonsterDef {
  if (special.id === 'mimicChest') {
    return {
      ...base,
      id: `special:${special.id}:${base.realmId}`,
      archetype: 'chest',
      features: [],
      palette: { ...special.palette, primary: base.palette.primary, accent: base.palette.accent },
      scale: special.scale,
    };
  }
  return {
    ...base,
    id: `special:${special.id}:${base.id}`,
    palette: special.palette,
    scale: base.scale * special.scale,
  };
}
