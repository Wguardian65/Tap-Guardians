import { BALANCE, type BalanceConfig } from '../config/balance';
import { COMPANIONS, COMPANION_MILESTONES, type CompanionDef } from '../content/companions';
import type { StatKey } from '../content/stats';
import { Decimal, ZERO } from '../core/bignum';

export function companionDps(def: CompanionDef, level: number, cfg: BalanceConfig = BALANCE): Decimal {
  if (level <= 0) return ZERO;
  return new Decimal(cfg.companions.dpsBase)
    .mul(Decimal.pow(cfg.companions.dpsTierGrowth, def.tier))
    .mul(Decimal.pow(cfg.companions.levelGrowth, level - 1));
}

export function companionRecruitCost(def: CompanionDef, cfg: BalanceConfig = BALANCE): Decimal {
  return new Decimal(cfg.companions.recruitBase).mul(Decimal.pow(cfg.companions.recruitTierGrowth, def.tier)).ceil();
}

/** Gold to raise a companion from `level` to `level + 1`. */
export function companionUpgradeCost(def: CompanionDef, level: number, cfg: BalanceConfig = BALANCE): Decimal {
  return companionRecruitCost(def, cfg)
    .mul(cfg.companions.upgradeFraction)
    .mul(Decimal.pow(cfg.companions.upgradeGrowth, Math.max(0, level - 1)))
    .ceil();
}

export function milestonesReached(level: number, milestones: readonly number[] = COMPANION_MILESTONES): number {
  return milestones.filter((m) => level >= m).length;
}

export function companionPassive(def: CompanionDef, level: number): { stat: StatKey; value: number } {
  return { stat: def.passive.stat, value: def.passive.perMilestone * milestonesReached(level, def.milestones) };
}

/** The recruitment chain: each companion needs the one of the previous tier first. */
export function canRecruit(def: CompanionDef, recruited: Record<string, number>): boolean {
  if (def.tier === 0) return true;
  const previous = COMPANIONS.find((c) => c.tier === def.tier - 1);
  return previous !== undefined && previous.id in recruited;
}
