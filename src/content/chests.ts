export interface ChestTierDef {
  id: string;
  name: string;
  keyName: string;
  color: string;
  /** Keys of this tier spent to open one chest. */
  keysRequired: number;
  /** Relative chance that a dropped key is of this tier. */
  keyWeight: number;
  /** Relative chance of each equipment rarity (index = rarity index) when this chest is opened. */
  rarityWeights: number[];
  /** Crafting fragments added to the pack for every chest opened. */
  fragments: number;
  blurb: string;
}

/**
 * Keys drop from monsters and are tiered: higher tiers are far rarer. Each tier needs a set number of keys to open
 * one chest, and better chests roll better equipment rarities.
 * Rarity order: common, uncommon, rare, epic, legendary, mythic, divine.
 */
export const CHEST_TIERS: ChestTierDef[] = [
  {
    id: 'wooden',
    name: 'Wooden Chest',
    keyName: 'Wooden Key',
    color: '#c58a4a',
    keysRequired: 3,
    keyWeight: 78,
    rarityWeights: [620, 280, 85, 14, 1, 0, 0],
    fragments: 1,
    blurb: 'Mostly common gear. A lucky key can turn up something rare.',
  },
  {
    id: 'bronze',
    name: 'Bronze Chest',
    keyName: 'Bronze Key',
    color: '#d9824a',
    keysRequired: 5,
    keyWeight: 16,
    rarityWeights: [300, 400, 220, 70, 9, 1, 0],
    fragments: 2,
    blurb: 'Uncommon gear is the norm and epics are within reach.',
  },
  {
    id: 'silver',
    name: 'Silver Chest',
    keyName: 'Silver Key',
    color: '#c7d3e0',
    keysRequired: 8,
    keyWeight: 4.8,
    rarityWeights: [0, 300, 450, 200, 45, 5, 0],
    fragments: 4,
    blurb: 'Always rare or better, with a real chance at legendary.',
  },
  {
    id: 'golden',
    name: 'Golden Chest',
    keyName: 'Golden Key',
    color: '#ffc94a',
    keysRequired: 12,
    keyWeight: 1.1,
    rarityWeights: [0, 0, 350, 450, 170, 28, 2],
    fragments: 8,
    blurb: 'Epic gear is likely, legendary and mythic are on the table.',
  },
  {
    id: 'celestial',
    name: 'Celestial Chest',
    keyName: 'Celestial Key',
    color: '#ff9bf0',
    keysRequired: 20,
    keyWeight: 0.1,
    rarityWeights: [0, 0, 0, 400, 450, 135, 15],
    fragments: 16,
    blurb: 'The rarest vault. Legendary or better is the usual find and divine gear is possible.',
  },
];

export function getChestTier(index: number): ChestTierDef | undefined {
  return CHEST_TIERS[index];
}
