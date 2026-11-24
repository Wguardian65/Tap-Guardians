import type { StatKey } from './stats';

export interface RelicDef {
  id: string;
  name: string;
  lore: string;
  stat: StatKey;
  /** Bonus gained per relic level, in the same units as the stat (0.02 = +2%). */
  perLevel: number;
  maxLevel: number;
  /** Ancient Shards for the first upgrade; later levels cost more (see `relicUpgradeCost`). */
  baseCost: number;
  color: string;
}

export const RELICS: RelicDef[] = [
  {
    id: 'heart-of-the-shattered-king',
    name: 'Heart of the Shattered King',
    lore: 'A crystal that still beats faintly beneath the ruined throne.',
    stat: 'allDamage',
    perLevel: 0.02,
    maxLevel: 25,
    baseCost: 1,
    color: '#ff7a6b',
  },
  {
    id: 'crown-of-eternal-frost',
    name: 'Crown of Eternal Frost',
    lore: 'Its rime never melts, and every frozen edge finds a weakness.',
    stat: 'critChance',
    perLevel: 0.004,
    maxLevel: 20,
    baseCost: 2,
    color: '#9fe7ff',
  },
  {
    id: 'blade-of-forgotten-souls',
    name: 'Blade of Forgotten Souls',
    lore: 'Each blow carries a name no one remembers.',
    stat: 'tapDamage',
    perLevel: 0.03,
    maxLevel: 25,
    baseCost: 1,
    color: '#c9b8ff',
  },
  {
    id: 'eye-of-the-void',
    name: 'Eye of the Void',
    lore: 'It sees the weak point of anything it looks upon.',
    stat: 'critDamage',
    perLevel: 0.03,
    maxLevel: 20,
    baseCost: 3,
    color: '#b35cff',
  },
  {
    id: 'ember-of-creation',
    name: 'Ember of Creation',
    lore: 'The first spark. Companions fight harder beside it.',
    stat: 'companionDamage',
    perLevel: 0.04,
    maxLevel: 25,
    baseCost: 2,
    color: '#ffb347',
  },
  {
    id: 'tome-of-ancient-wisdom',
    name: 'Tome of Ancient Wisdom',
    lore: 'Pages written in a language that rearranges itself as you read.',
    stat: 'abilityDuration',
    perLevel: 0.05,
    maxLevel: 15,
    baseCost: 3,
    color: '#8fd4ff',
  },
  {
    id: 'crystal-of-eternity',
    name: 'Crystal of Eternity',
    lore: 'Rebirth leaves a little more of its light behind each time.',
    stat: 'shardGain',
    perLevel: 0.05,
    maxLevel: 15,
    baseCost: 4,
    color: '#7fffd4',
  },
  {
    id: 'hourglass-of-lost-ages',
    name: 'Hourglass of Lost Ages',
    lore: 'Its sand falls upward while you sleep.',
    stat: 'offlineHours',
    perLevel: 0.5,
    maxLevel: 8,
    baseCost: 5,
    color: '#e8d08a',
  },
  {
    id: 'chalice-of-fortune',
    name: 'Chalice of Fortune',
    lore: 'Whatever is poured into it returns gilded.',
    stat: 'goldGain',
    perLevel: 0.04,
    maxLevel: 25,
    baseCost: 2,
    color: '#ffd76a',
  },
  {
    id: 'orb-of-the-first-guardian',
    name: 'Orb of the First Guardian',
    lore: 'Those who carry it arrive at the battle sooner than the enemy expects.',
    stat: 'startStage',
    perLevel: 1,
    maxLevel: 5,
    baseCost: 10,
    color: '#f2b632',
  },
];

const BY_ID = new Map(RELICS.map((r) => [r.id, r]));

export function getRelicDef(id: string): RelicDef | undefined {
  return BY_ID.get(id);
}
