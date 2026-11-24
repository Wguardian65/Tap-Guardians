import { BALANCE, type BalanceConfig } from '../config/balance';
import type { RelicDef } from '../content/relics';
import { PATH_NODES } from '../content/paths';
import { Decimal } from '../core/bignum';

/** Level plus one bonus level for every full `every` levels, so milestones quietly add to the same stat. */
export function effectiveLevel(level: number, every: number): number {
  if (level <= 0) return 0;
  return level + Math.floor(level / Math.max(1, every));
}

export function familiarLevelFactor(level: number, cfg: BalanceConfig = BALANCE): number {
  return 1 + cfg.familiars.levelDamage * effectiveLevel(level, cfg.familiars.milestoneEvery);
}

/** Shards for the next level of a relic. The first level unlocks it at the base cost. */
export function relicUpgradeCost(def: RelicDef, level: number, cfg: BalanceConfig = BALANCE): Decimal {
  return new Decimal(def.baseCost).mul(Decimal.pow(cfg.relics.costGrowth, Math.max(0, level))).ceil();
}

/** Ancient Shards gained by one Rebirth at `stage`. Scales with stage and the shard gain bonus. */
export function rebirthShardReward(stage: number, shardGain: number, cfg: BalanceConfig = BALANCE): Decimal {
  const base = Math.pow(stage / cfg.rebirth.shardStageDivisor, cfg.rebirth.shardExponent);
  return new Decimal(Math.max(0, base) * (1 + shardGain)).floor().max(1);
}

export function skillPointsEarned(highestStage: number, rebirths: number, cfg: BalanceConfig = BALANCE): number {
  const fromStages = Math.floor(highestStage / Math.max(1, cfg.skillPoints.everyStages));
  return fromStages + rebirths * cfg.skillPoints.rebirthBonus;
}

export function skillPointsSpent(paths: Record<string, number>): number {
  let spent = 0;
  for (const node of PATH_NODES) {
    const level = paths[node.id] ?? 0;
    spent += level * node.cost;
  }
  return spent;
}

export function offlineCapSeconds(offlineHoursBonus: number, cfg: BalanceConfig = BALANCE): number {
  return (cfg.offline.capHours + offlineHoursBonus) * 3600;
}
