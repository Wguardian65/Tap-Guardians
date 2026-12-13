import { BALANCE, type BalanceConfig } from '../config/balance';
import { COMPANIONS, COMPANION_MILESTONES, type CompanionDef } from '../content/companions';
import type { StatKey } from '../content/stats';
import { Decimal, ZERO } from '../core/bignum';
import type { BuyMode, PurchaseQuote } from '../economy/formulas';
import { evolutionDamage, evolutionPassive, evolutionPerkMilestones, evolutionTierDef } from '../content/evolutions';

/** Companion milestone bonuses are this much stronger now that they stand alone. */
const PASSIVE_POWER = 1.25;

/** Soft cap so Max buy mode cannot hang on infinite levels. */
export const COMPANION_MAX_LEVEL = 100_000;

export function companionDps(def: CompanionDef, level: number, cfg: BalanceConfig = BALANCE, evolution = 1): Decimal {
  if (level <= 0) return ZERO;
  return new Decimal(cfg.companions.dpsBase)
    .mul(evolutionDamage(evolution))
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

/** Total gold to raise a companion `n` levels starting at `level`. */
export function companionCostForLevels(def: CompanionDef, level: number, n: number, cfg: BalanceConfig = BALANCE): Decimal {
  let total = ZERO;
  for (let i = 0; i < n; i++) total = total.add(companionUpgradeCost(def, level + i, cfg));
  return total;
}

export function maxAffordableCompanionLevels(
  def: CompanionDef,
  level: number,
  gold: Decimal,
  cfg: BalanceConfig = BALANCE,
): number {
  const cap = Math.max(0, COMPANION_MAX_LEVEL - level);
  if (cap === 0) return 0;
  if (gold.lt(companionUpgradeCost(def, level, cfg))) return 0;
  let lo = 1;
  let hi = Math.min(cap, 10);
  while (hi < cap && companionCostForLevels(def, level, hi, cfg).lte(gold)) {
    lo = hi;
    hi = Math.min(cap, hi * 2);
  }
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (companionCostForLevels(def, level, mid, cfg).lte(gold)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function quoteCompanionPurchase(
  def: CompanionDef,
  level: number,
  gold: Decimal,
  mode: BuyMode,
  cfg: BalanceConfig = BALANCE,
): PurchaseQuote {
  const cap = Math.max(0, COMPANION_MAX_LEVEL - level);
  if (cap === 0) return { levels: 0, cost: ZERO, affordable: false };
  if (mode === 'max') {
    const n = maxAffordableCompanionLevels(def, level, gold, cfg);
    if (n === 0) {
      return { levels: 1, cost: companionUpgradeCost(def, level, cfg), affordable: false };
    }
    return { levels: n, cost: companionCostForLevels(def, level, n, cfg), affordable: true };
  }
  const levels = Math.min(mode, cap);
  const cost = companionCostForLevels(def, level, levels, cfg);
  return { levels, cost, affordable: gold.gte(cost) };
}

export function milestonesReached(level: number, milestones: readonly number[] = COMPANION_MILESTONES): number {
  return milestones.filter((m) => level >= m).length;
}

/**
 * The companion's passive bonus. Evolution strengthens the milestones and adds a perk (a flat bonus in the same
 * stat) that applies at any level, so an evolved companion helps as soon as it is recruited again after a Rebirth.
 */
export function companionPassive(def: CompanionDef, level: number, evolution = 1): { stat: StatKey; value: number } {
  const milestones = milestonesReached(level, def.milestones) * evolutionPassive(evolution);
  const perk = level > 0 ? evolutionPerkMilestones(evolution) : 0;
  return { stat: def.passive.stat, value: def.passive.perMilestone * PASSIVE_POWER * (milestones + perk) };
}

/** Gold to evolve a companion into `tier`: the cost of its next level at the required level, many times over. */
export function evolutionCost(def: CompanionDef, tier: number, cfg: BalanceConfig = BALANCE): Decimal {
  const t = evolutionTierDef(tier);
  if (!t) return ZERO;
  return companionUpgradeCost(def, t.level, cfg).mul(t.costLevels).ceil();
}

/** The recruitment chain: each companion needs the one of the previous tier first. */
export function canRecruit(def: CompanionDef, recruited: Record<string, number>): boolean {
  if (def.tier === 0) return true;
  const previous = COMPANIONS.find((c) => c.tier === def.tier - 1);
  return previous !== undefined && previous.id in recruited;
}

/** Only this many recruits stand on the battlefield at once; all of them still fight. */
export const MAX_SHOWN_COMPANIONS = 4;

/** The recruits drawn on the battlefield: the player's picks, or the strongest four until they pick. */
export function shownCompanions(recruited: Record<string, number>, chosen: readonly string[] | undefined): CompanionDef[] {
  const owned = COMPANIONS.filter((c) => (recruited[c.id] ?? 0) > 0).sort((a, b) => b.tier - a.tier);
  const pool = chosen ? owned.filter((c) => chosen.includes(c.id)) : owned;
  return pool.slice(0, MAX_SHOWN_COMPANIONS);
}
