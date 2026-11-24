import { BALANCE, type BalanceConfig } from '../config/balance';
import {
  ITEM_BASES,
  RARITIES,
  SECONDARY_BASE,
  SETS,
  SLOT_INFO,
  getItemBase,
  type Rarity,
  type Slot,
} from '../content/equipment';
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

export interface ItemRequest {
  uid: number;
  stage: number;
  rarity?: number;
  baseId?: string;
  slot?: Slot;
}

/** Creates a new item. Primary and secondary bonuses are fixed here and saved with the item. */
export function createItem(req: ItemRequest, rng: Rng): Item {
  const pool = req.baseId ? ITEM_BASES.filter((b) => b.id === req.baseId) : ITEM_BASES.filter((b) => !req.slot || b.slot === req.slot);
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

export function rollsItemDrop(rng: Rng, stage: number, isBoss: boolean, cfg: BalanceConfig = BALANCE): boolean {
  if (!isBoss) return rng() < cfg.equipment.regularDropChance;
  if (stage % cfg.equipment.milestoneEvery === 0) return true;
  return rng() < cfg.equipment.bossDropChance;
}

export function sellValue(item: Item, cfg: BalanceConfig = BALANCE): Decimal {
  return monsterGold(item.level, 1, cfg).mul(RARITIES[item.rarity].sellMultiplier).ceil();
}

export function craftCost(rarityIndex: number): Decimal {
  return new Decimal(RARITIES[rarityIndex].craftCost);
}

export function itemScore(item: Item): number {
  return item.primary.value + item.secondaries.reduce((sum, s) => sum + s.value, 0);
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
