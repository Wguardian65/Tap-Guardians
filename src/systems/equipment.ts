import { BALANCE, type BalanceConfig } from '../config/balance';
import {
  ITEM_BASES,
  RARITIES,
  SECONDARY_BASE,
  SETS,
  SLOT_INFO,
  getItemBase,
  type ItemBase,
  type Rarity,
  type Slot,
} from '../content/equipment';
import { CHEST_TIERS, type ChestTierDef } from '../content/chests';
import type { StatKey } from '../content/stats';
import { Decimal } from '../core/bignum';
import type { Rng } from '../core/rng';
import { monsterGold } from '../economy/formulas';
import type { Item } from '../simulation/state';

export const MAX_RARITY = RARITIES.length - 1;

export function stageScale(stage: number): number {
  return 1 + Math.max(1, stage) * 0.02;
}

export function rollRarity(rng: Rng, rarities: readonly Rarity[] = RARITIES): number {
  const total = rarities.reduce((sum, r) => sum + r.weight, 0);
  let roll = rng() * total;
  for (let i = 0; i < rarities.length; i++) {
    roll -= rarities[i].weight;
    if (roll < 0) return i;
  }
  return rarities.length - 1;
}

export function rollWeightedIndex(rng: Rng, weights: readonly number[]): number {
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return 0;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= Math.max(0, weights[i]);
    if (roll < 0) return i;
  }
  return weights.length - 1;
}

export function rollChestRarity(rng: Rng, tier: ChestTierDef): number {
  return rollWeightedIndex(rng, tier.rarityWeights);
}

export function rollKeyTier(rng: Rng, minTier = 0): number {
  const weights = CHEST_TIERS.map((t, i) => (i >= minTier ? t.keyWeight : 0));
  return rollWeightedIndex(rng, weights);
}

export interface ItemRequest {
  uid: number;
  stage: number;
  rarity?: number;
  baseId?: string;
  slot?: Slot;
}

/** Creates a new item. Primary and secondary bonuses are fixed here and saved with the item. */
export function createItem(req: ItemRequest, rng: Rng): Item {
  const pool = req.baseId
    ? ITEM_BASES.filter((b) => b.id === req.baseId)
    : ITEM_BASES.filter((b) => !b.reward && !b.lootbox && (!req.slot || b.slot === req.slot));
  const base = pool[Math.floor(rng() * pool.length) % pool.length];
  const rarityIndex = req.rarity ?? rollRarity(rng);
  const rarity = RARITIES[rarityIndex];
  const slotInfo = SLOT_INFO[base.slot];
  const scale = stageScale(req.stage);

  const candidates = (Object.keys(SECONDARY_BASE) as StatKey[]).filter((s) => s !== slotInfo.primary);
  const secondaries: Item['secondaries'] = [];
  const used = new Set<StatKey>();
  for (let i = 0; i < rarity.secondaries && used.size < candidates.length; i++) {
    let stat = candidates[Math.floor(rng() * candidates.length) % candidates.length];
    while (used.has(stat)) stat = candidates[(candidates.indexOf(stat) + 1) % candidates.length];
    used.add(stat);
    secondaries.push({ stat, value: (SECONDARY_BASE[stat] ?? 0) * Math.sqrt(rarity.primaryMultiplier) * scale });
  }

  // Vault / lootbox bases are cosmetic shells — never grant combat stats.
  if (base.lootbox) {
    return {
      uid: req.uid,
      baseId: base.id,
      slot: base.slot,
      rarity: rarityIndex,
      level: Math.max(1, req.stage),
      primary: { stat: slotInfo.primary, value: 0 },
      secondaries: [],
      setId: base.setId,
      locked: true,
    };
  }

  return {
    uid: req.uid,
    baseId: base.id,
    slot: base.slot,
    rarity: rarityIndex,
    level: Math.max(1, req.stage),
    primary: { stat: slotInfo.primary, value: slotInfo.primaryBase * rarity.primaryMultiplier * scale },
    secondaries,
    setId: base.setId,
    locked: false,
  };
}

export function sellValue(item: Item, cfg: BalanceConfig = BALANCE): Decimal {
  return monsterGold(item.level, 1, cfg).mul(RARITIES[item.rarity].sellMultiplier).ceil();
}

export function itemScore(item: Item): number {
  return item.primary.value + item.secondaries.reduce((sum, s) => sum + s.value, 0);
}

/** True when `item` beats what is worn in its slot (or the slot is empty). Gear power is the sum of its stats. */
export function isUpgrade(item: Item, worn: Item | undefined): boolean {
  if (!worn) return true;
  if (worn.uid === item.uid) return false;
  return itemScore(item) > itemScore(worn) + 1e-9;
}

/** For each slot, the strongest pack item that beats what is worn there. */
export function bestUpgrades(inventory: readonly Item[], equipped: Partial<Record<Slot, Item>>): Item[] {
  const best = new Map<Slot, Item>();
  for (const item of inventory) {
    if (!isUpgrade(item, equipped[item.slot])) continue;
    const held = best.get(item.slot);
    if (!held || itemScore(item) > itemScore(held)) best.set(item.slot, item);
  }
  return [...best.values()];
}

/** Gear Dust needed to take `item` from +n to +n+1, or null at the cap (or for gear that cannot be upgraded). */
export function upgradeCost(item: Item, cfg: BalanceConfig = BALANCE): number | null {
  const plus = item.plus ?? 0;
  const base = cfg.gear.upgradeCost[item.rarity] ?? 0;
  if (plus >= cfg.gear.upgradeMax || base <= 0) return null;
  return base * (plus + 1);
}

/** Raises every stat of `item` by one upgrade step of its original value (stats grow linearly with +N). */
export function applyUpgrade(item: Item, cfg: BalanceConfig = BALANCE): void {
  const plus = item.plus ?? 0;
  const step = cfg.gear.upgradeStep;
  const factor = (1 + step * (plus + 1)) / (1 + step * plus);
  item.primary.value *= factor;
  for (const sec of item.secondaries) sec.value *= factor;
  item.plus = plus + 1;
}

/** Gear Dust from salvaging `item`: its rarity's share plus part of the Dust spent upgrading it. */
export function salvageDust(item: Item, cfg: BalanceConfig = BALANCE): number {
  const plus = item.plus ?? 0;
  const spent = (cfg.gear.upgradeCost[item.rarity] ?? 0) * ((plus * (plus + 1)) / 2);
  return (cfg.gear.salvageDust[item.rarity] ?? 0) + Math.floor(spent * cfg.gear.salvageRefund);
}

/** Item bases the Codex lists: everything that can be found in play (not Vault pieces). */
export function codexBases(): ItemBase[] {
  return ITEM_BASES.filter((b) => !b.lootbox);
}

/** Rarities the Codex tracks for a normal drop: every rarity chests can roll (Common to Divine). */
export const CODEX_RARITIES = RARITIES.map((r, i) => ({ r, i })).filter(({ r }) => r.weight > 0).map(({ i }) => i);

/** Codex entries one base offers: a special-reward item counts once, a normal drop once per rarity. */
export function codexSlotsFor(base: ItemBase): number {
  return base.reward ? 1 : CODEX_RARITIES.length;
}

/** Entries found for one base from its Codex mask (bit n = rarity n found). */
export function codexFoundFor(base: ItemBase, mask: number | undefined): number {
  if (!mask) return 0;
  if (base.reward) return 1;
  return CODEX_RARITIES.filter((r) => mask & (1 << r)).length;
}

/** Highest rarity in a Codex mask, or -1. */
export function codexBest(mask: number | undefined): number {
  if (!mask) return -1;
  return 31 - Math.clz32(mask);
}

/** Codex totals: entries found and entries in the game. */
export function codexProgress(codex: Record<string, number>): { found: number; total: number } {
  let found = 0;
  let total = 0;
  for (const base of codexBases()) {
    total += codexSlotsFor(base);
    found += codexFoundFor(base, codex[base.id]);
  }
  return { found, total };
}

/** Codex milestones reached (by index) for `found` discovered entries out of `total`. */
export function codexMilestonesReached(found: number, total: number, cfg: BalanceConfig = BALANCE): number[] {
  return cfg.gear.codexMilestones.map((m, i) => ({ m, i })).filter(({ m }) => found >= Math.ceil(m.share * total)).map(({ i }) => i);
}

export function isSetComplete(setId: string, equipped: Partial<Record<Slot, Item>>): boolean {
  const set = SETS.find((s) => s.id === setId);
  if (!set) return false;
  return set.slots.every((slot) => equipped[slot]?.setId === setId);
}

export function completedSetIds(equipped: Partial<Record<Slot, Item>>): string[] {
  return SETS.filter((s) => isSetComplete(s.id, equipped)).map((s) => s.id);
}

export function itemName(item: Item): string {
  return getItemBase(item.baseId)?.name ?? item.baseId;
}
