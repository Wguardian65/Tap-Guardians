import type { MonsterDef, MonsterPalette } from './types';

export const SPECIAL_KINDS = ['gildedMimic', 'crystalMimic', 'riftWalker', 'manaWraith', 'timePhantom', 'relicKeeper'] as const;
export type SpecialKind = (typeof SPECIAL_KINDS)[number];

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
    name: 'Relic Keeper',
    reward: 'Boss eggs and an Ancient Shard',
    lore: 'The last guardian of the vault. It guards nothing now except the rewards it still carries.',
    palette: { primary: '#5a2a18', secondary: '#e0b070', dark: '#2a120a', accent: '#ffdf7a', eye: '#fff5d6' },
    scale: 1.12,
  },
];

export function getSpecialDef(id: string): SpecialDef | undefined {
  return SPECIALS.find((s) => s.id === id);
}

/** The realm monster's silhouette, recoloured and enlarged so the special stands out. */
export function specialArtDef(base: MonsterDef, special: SpecialDef): MonsterDef {
  return {
    ...base,
    id: `special:${special.id}:${base.id}`,
    palette: special.palette,
    scale: base.scale * special.scale,
  };
}
