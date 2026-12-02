/**
 * Realm Exchange: useful spends for Realm Crystals. Cosmetics stay in the Shop as Looks;
 * these offers are the real sink so crystals matter every run.
 */
export type CrystalOfferKind = 'arcadeEnergy' | 'keys' | 'stageSkip' | 'mana' | 'loot';

export interface CrystalOfferDef {
  id: string;
  name: string;
  description: string;
  /** Realm Crystals charged once per purchase. */
  cost: number;
  kind: CrystalOfferKind;
  /** For `keys`: CHEST_TIERS index and how many keys to grant. */
  keyTier?: number;
  keyCount?: number;
  /** For `stageSkip`: how many stages to advance (cannot be used in the Tower or during a boss). */
  stages?: number;
  /** For `loot`: open this many free chests of `lootTier` without spending keys. */
  lootTier?: number;
  lootCount?: number;
}

export const CRYSTAL_OFFERS: CrystalOfferDef[] = [
  {
    id: 'arcade-refill',
    name: 'Arcade Refill',
    description: 'Top up Arcade energy to full. Good for a quick crystal or gold burst between climbs.',
    cost: 12,
    kind: 'arcadeEnergy',
  },
  {
    id: 'mana-surge',
    name: 'Mana Surge',
    description: 'Instantly refill your mana bar so every learned ability is ready to cast again.',
    cost: 8,
    kind: 'mana',
  },
  {
    id: 'wooden-bundle',
    name: 'Wooden Key Bundle',
    description: 'Three Wooden Keys — enough to open one Wooden Chest.',
    cost: 18,
    kind: 'keys',
    keyTier: 0,
    keyCount: 3,
  },
  {
    id: 'bronze-bundle',
    name: 'Bronze Key Bundle',
    description: 'Five Bronze Keys — enough to open one Bronze Chest.',
    cost: 36,
    kind: 'keys',
    keyTier: 1,
    keyCount: 5,
  },
  {
    id: 'silver-key',
    name: 'Silver Key',
    description: 'One Silver Key toward a Silver Chest (needs eight).',
    cost: 55,
    kind: 'keys',
    keyTier: 2,
    keyCount: 1,
  },
  {
    id: 'golden-key',
    name: 'Golden Key',
    description: 'One Golden Key toward a Golden Chest (needs twelve).',
    cost: 95,
    kind: 'keys',
    keyTier: 3,
    keyCount: 1,
  },
  {
    id: 'fortune-pull',
    name: 'Fortune Pull',
    description: 'Open one Wooden Chest for free — same loot table, no keys spent.',
    cost: 28,
    kind: 'loot',
    lootTier: 0,
    lootCount: 1,
  },
  {
    id: 'stage-skip',
    name: 'Rift Step',
    description: 'Skip three stages of farming. Cannot be used in the Tower or during a boss fight.',
    cost: 35,
    kind: 'stageSkip',
    stages: 3,
  },
  {
    id: 'deep-skip',
    name: 'Deep Rift',
    description: 'Skip eight stages of farming. Cannot be used in the Tower or during a boss fight.',
    cost: 80,
    kind: 'stageSkip',
    stages: 8,
  },
];

export function getCrystalOffer(id: string): CrystalOfferDef | undefined {
  return CRYSTAL_OFFERS.find((o) => o.id === id);
}
