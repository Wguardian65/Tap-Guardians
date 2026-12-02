import type { StatKey } from './stats';
import { buildVaultItemBases, buildVaultSets } from './vaultCatalog';

export const SLOTS = ['weapon', 'helmet', 'armor', 'aura', 'attackEffect'] as const;
export type Slot = (typeof SLOTS)[number];

export interface SlotInfo {
  label: string;
  primary: StatKey;
  primaryBase: number;
  icon: 'sword' | 'shield' | 'armor' | 'aura' | 'trail';
}

export const SLOT_INFO: Record<Slot, SlotInfo> = {
  weapon: { label: 'Weapon', primary: 'tapDamage', primaryBase: 0.2, icon: 'sword' },
  helmet: { label: 'Helmet', primary: 'critChance', primaryBase: 0.006, icon: 'shield' },
  armor: { label: 'Armor', primary: 'companionDamage', primaryBase: 0.15, icon: 'armor' },
  aura: { label: 'Aura', primary: 'goldGain', primaryBase: 0.1, icon: 'aura' },
  attackEffect: { label: 'Attack effect', primary: 'companionDamage', primaryBase: 0.12, icon: 'trail' },
};

export interface Rarity {
  id: string;
  label: string;
  color: string;
  primaryMultiplier: number;
  secondaries: number;
  /** Relative drop weight. */
  weight: number;
  /** Gold received when selling, relative to the base monster gold of the item's level. */
  sellMultiplier: number;
}

export const RARITIES: Rarity[] = [
  { id: 'common', label: 'Common', color: '#9aa0a6', primaryMultiplier: 1, secondaries: 0, weight: 600, sellMultiplier: 2 },
  { id: 'uncommon', label: 'Uncommon', color: '#6fd27a', primaryMultiplier: 1.6, secondaries: 1, weight: 250, sellMultiplier: 6 },
  { id: 'rare', label: 'Rare', color: '#5aa8ff', primaryMultiplier: 2.6, secondaries: 1, weight: 110, sellMultiplier: 20 },
  { id: 'epic', label: 'Epic', color: '#b67cff', primaryMultiplier: 4.2, secondaries: 2, weight: 40, sellMultiplier: 70 },
  { id: 'legendary', label: 'Legendary', color: '#ffc94a', primaryMultiplier: 7, secondaries: 2, weight: 12, sellMultiplier: 300 },
  { id: 'mythic', label: 'Mythic', color: '#ff4f5e', primaryMultiplier: 12, secondaries: 3, weight: 3, sellMultiplier: 1400 },
  { id: 'divine', label: 'Divine', color: '#ff9bf0', primaryMultiplier: 25, secondaries: 3, weight: 1, sellMultiplier: 8000 },
  // Relic Vault only — weight 0 so they never roll from free play.
  { id: 'ascendant', label: 'Ascendant', color: '#7dffc8', primaryMultiplier: 42, secondaries: 3, weight: 0, sellMultiplier: 22_000 },
  { id: 'primordial', label: 'Primordial', color: '#5ad0ff', primaryMultiplier: 70, secondaries: 4, weight: 0, sellMultiplier: 55_000 },
  { id: 'eternal', label: 'Eternal', color: '#ffb45a', primaryMultiplier: 110, secondaries: 4, weight: 0, sellMultiplier: 140_000 },
  { id: 'absolute', label: 'Absolute', color: '#fff0c0', primaryMultiplier: 175, secondaries: 4, weight: 0, sellMultiplier: 350_000 },
];

/** Vault-exclusive rarities above Divine. */
export const VAULT_RARITY_IDS = ['ascendant', 'primordial', 'eternal', 'absolute'] as const;
export type VaultRarityId = (typeof VAULT_RARITY_IDS)[number];

export const RARITY_INDEX = new Map(RARITIES.map((r, i) => [r.id, i]));

/** Secondary bonus magnitude before rarity scaling. */
export const SECONDARY_BASE: Partial<Record<StatKey, number>> = {
  tapDamage: 0.04,
  allDamage: 0.02,
  critChance: 0.004,
  critDamage: 0.08,
  goldGain: 0.04,
  companionDamage: 0.04,
  attackSpeed: 0.03,
  manaRegen: 0.05,
  maxMana: 0.05,
  abilityPower: 0.05,
  abilityDuration: 0.05,
};

export interface ItemBase {
  id: string;
  name: string;
  slot: Slot;
  setId: string | null;
  lore: string;
  /** Granted by a special reward only, never rolled as a random drop. */
  reward?: boolean;
  /**
   * Relic Vault piece. Never rolled from chests or monsters.
   * Reserved for a future real-money Relic Chest (lootbox) — purchases are not enabled yet.
   */
  lootbox?: boolean;
}

export const ITEM_BASES: ItemBase[] = [
  { id: 'greatsword', name: 'Greatsword', slot: 'weapon', setId: null, lore: 'Heavy enough to split a door and the thing behind it.' },
  { id: 'war-glaive', name: 'War Glaive', slot: 'weapon', setId: null, lore: 'Issued to the last wardens of the Frostveil.' },
  { id: 'shardedge', name: 'Shardedge', slot: 'weapon', setId: null, lore: 'Cut from a living crystal and never fully dulled.' },
  { id: 'dawn-blade', name: 'Dawnforged Blade', slot: 'weapon', setId: 'dawnforged', lore: 'Hammered at first light and quenched in river water.' },
  { id: 'moon-saber', name: 'Moonwoven Saber', slot: 'weapon', setId: 'moonwoven', lore: 'Its edge shimmers when the moon is hidden.' },
  { id: 'iron-helm', name: 'Iron Helm', slot: 'helmet', setId: null, lore: 'Dented, dependable and warm to the touch.' },
  { id: 'visor', name: 'Ashen Visor', slot: 'helmet', setId: null, lore: 'Eye slits that glow faintly in the dark.' },
  { id: 'dawn-helm', name: 'Dawnforged Helm', slot: 'helmet', setId: 'dawnforged', lore: 'A crest of sunlight worn over the brow.' },
  { id: 'moon-circlet', name: 'Moonwoven Circlet', slot: 'helmet', setId: 'moonwoven', lore: 'Silver thread that hums with a lullaby.' },
  { id: 'ancient-plate', name: 'Ancient Plate', slot: 'armor', setId: null, lore: 'Pre-shatter steel, older than any kingdom.' },
  { id: 'watch-mail', name: 'Mail of the Watch', slot: 'armor', setId: null, lore: 'Rings still bearing the sigils of the gatehouse.' },
  { id: 'dawn-plate', name: 'Dawnforged Plate', slot: 'armor', setId: 'dawnforged', lore: 'Every plate was cut with a prayer.' },
  { id: 'moon-mantle', name: 'Moonwoven Mantle', slot: 'armor', setId: 'moonwoven', lore: 'Light falls through it like water through reeds.' },
  { id: 'ember-aura', name: 'Ember Aura', slot: 'aura', setId: null, lore: 'A halo of warm embers that never burn out.' },
  { id: 'frost-halo', name: 'Frost Halo', slot: 'aura', setId: null, lore: 'Cold enough to make the air ring.' },
  { id: 'gilded-nimbus', name: 'Gilded Nimbus', slot: 'aura', setId: null, lore: 'Gold dust drifts from it, though no one has found the source.' },
  { id: 'azure-arc', name: 'Azure Arc Trail', slot: 'attackEffect', setId: null, lore: 'A cyan arc left hanging in the air after each swing.' },
  { id: 'storm-streak', name: 'Storm Streak', slot: 'attackEffect', setId: null, lore: 'Thunder follows the blade a heartbeat late.' },
  { id: 'void-rift', name: 'Void Rift Trail', slot: 'attackEffect', setId: null, lore: 'Each swing tears a hairline of starless dark.' },
  { id: 'ember-brand', name: 'Emberlord Brand', slot: 'weapon', setId: 'emberlord', lore: 'The blade is always warm, even in the rain.' },
  { id: 'ember-crown', name: 'Emberlord Crown', slot: 'helmet', setId: 'emberlord', lore: 'Three flames rest on the brow and never flicker.' },
  { id: 'heart-of-eternity', name: 'Heart of Eternity', slot: 'aura', setId: null, reward: true, lore: 'A heart that beats once for every age that has ended. It has never stopped.' },
  { id: 'thronebreaker-crown', name: "Thronebreaker's Crown", slot: 'helmet', setId: null, reward: true, lore: 'Taken from the brow of Vaelkrath. Its iron still remembers the weight of every king it broke.' },
  { id: 'ember-cuirass', name: 'Emberlord Cuirass', slot: 'armor', setId: 'emberlord', lore: 'Scorched plates that cool only when the lord rests.' },
  { id: 'star-edge', name: 'Starweave Edge', slot: 'weapon', setId: 'starweave', lore: 'A thin blade that hums with the sound of distant stars.' },
  { id: 'star-halo', name: 'Starweave Halo', slot: 'aura', setId: 'starweave', lore: 'Tiny points of light circle the wearer like a slow constellation.' },
  { id: 'star-trail', name: 'Starweave Trail', slot: 'attackEffect', setId: 'starweave', lore: 'Each swing leaves a silver thread that lingers until the next.' },
  ...buildVaultItemBases(),
];

const BASE_BY_ID = new Map(ITEM_BASES.map((b) => [b.id, b]));

export function getItemBase(id: string): ItemBase | undefined {
  return BASE_BY_ID.get(id);
}

export interface SetBonus {
  stat: StatKey;
  value: number;
}

export interface SetDef {
  id: string;
  name: string;
  lore: string;
  /** One item per slot listed here completes the set. */
  slots: Slot[];
  /** Active while every slot in `slots` holds an item from this set. */
  bonuses: SetBonus[];
  /**
   * Relic Vault set. Pieces only come from Vault spins (lootbox).
   * Real-money Relic Chests are not enabled yet.
   */
  vault?: boolean;
  /** Short blurb for the Vault showcase card. */
  look?: string;
  /** Fixed Vault rarity for every piece in this set (always above Divine). */
  vaultRarity?: VaultRarityId;
}

export const SETS: SetDef[] = [
  {
    id: 'dawnforged',
    name: 'Dawnforged',
    lore: 'Armour of the first light, worn by the guardians who rose at dawn.',
    slots: ['weapon', 'helmet', 'armor'],
    bonuses: [
      { stat: 'tapDamage', value: 0.25 },
      { stat: 'allDamage', value: 0.05 },
    ],
  },
  {
    id: 'moonwoven',
    name: 'Moonwoven',
    lore: 'Silver thread spun by a moon that has not yet fallen.',
    slots: ['weapon', 'helmet', 'armor'],
    bonuses: [
      { stat: 'critChance', value: 0.03 },
      { stat: 'critDamage', value: 0.5 },
    ],
  },
  {
    id: 'emberlord',
    name: 'Emberlord',
    lore: 'Forged in the ash-fields by a lord who would not let the fires go out.',
    slots: ['weapon', 'helmet', 'armor'],
    bonuses: [
      { stat: 'attackSpeed', value: 0.05 },
      { stat: 'abilityPower', value: 0.1 },
    ],
  },
  {
    id: 'starweave',
    name: 'Starweave',
    lore: 'Woven from the threads of a falling star and sewn onto a traveller\'s cloak.',
    slots: ['weapon', 'aura', 'attackEffect'],
    bonuses: [
      { stat: 'goldGain', value: 0.1 },
      { stat: 'abilityDuration', value: 0.08 },
    ],
  },
  ...buildVaultSets(),
];

export function getSetDef(id: string): SetDef | undefined {
  return SETS.find((s) => s.id === id);
}

/** Vault sets reserved for the future Relic Chest. */
export function vaultSets(): SetDef[] {
  return SETS.filter((s) => s.vault);
}

/** True when a base is never rolled from normal loot. */
export function isExclusiveBase(base: ItemBase): boolean {
  return !!(base.reward || base.lootbox);
}
