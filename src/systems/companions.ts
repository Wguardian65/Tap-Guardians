import { BALANCE, type BalanceConfig } from '../config/balance';
import { COMPANIONS, COMPANION_MILESTONES, type CompanionDef } from '../content/companions';
import type { StatKey } from '../content/stats';
import { Decimal, ZERO } from '../core/bignum';

/** Companion milestone bonuses are this much stronger now that they stand alone. */
const PASSIVE_POWER = 1.25;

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
  return { stat: def.passive.stat, value: def.passive.perMilestone * PASSIVE_POWER * milestonesReached(level, def.milestones) };
}

/** The recruitment chain: each companion needs the one of the previous tier first. */
export function canRecruit(def: CompanionDef, recruited: Record<string, number>): boolean {
  if (def.tier === 0) return true;
  const previous = COMPANIONS.find((c) => c.tier === def.tier - 1);
  return previous !== undefined && previous.id in recruited;
}

/** Only this many recruits stand on the battlefield at once; all of them still fight. */
export const MAX_SHOWN_COMPANIONS = 5;

/** The recruits drawn on the battlefield: the player's picks, or the strongest five until they pick. */
export function shownCompanions(recruited: Record<string, number>, chosen: readonly string[] | undefined): CompanionDef[] {
  const owned = COMPANIONS.filter((c) => (recruited[c.id] ?? 0) > 0).sort((a, b) => b.tier - a.tier);
  const pool = chosen ? owned.filter((c) => chosen.includes(c.id)) : owned;
  return pool.slice(0, MAX_SHOWN_COMPANIONS);
}
