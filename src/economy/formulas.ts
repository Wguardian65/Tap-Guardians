import { BALANCE, type BalanceConfig } from '../config/balance';
import { realmIndexForStage } from '../content/realms';
import { Decimal, ZERO } from '../core/bignum';

export function monsterHp(stage: number, cfg: BalanceConfig = BALANCE): Decimal {
  const s = Math.max(1, Math.floor(stage));
  const realmSteps = realmIndexForStage(s, cfg.stage.stagesPerRealm);
  return Decimal.pow(cfg.monster.hpGrowthPerStage, s - 1)
    .mul(Decimal.pow(cfg.monster.hpRealmStep, realmSteps))
    .mul(cfg.monster.baseHp)
    .ceil();
}

export function isRealmGuardianStage(stage: number, cfg: BalanceConfig = BALANCE): boolean {
  return stage > 0 && stage % cfg.realmGuardian.every === 0;
}

export function bossHp(stage: number, cfg: BalanceConfig = BALANCE): Decimal {
  const guardian = isRealmGuardianStage(stage, cfg) ? cfg.realmGuardian.hpMultiplier : 1;
  return monsterHp(stage, cfg).mul(cfg.monster.bossHpMultiplier).mul(guardian).ceil();
}

export function monsterGold(stage: number, goldMultiplier: Decimal | number = 1, cfg: BalanceConfig = BALANCE): Decimal {
  return monsterHp(stage, cfg).mul(cfg.gold.goldPerHp).mul(goldMultiplier).ceil().max(1);
}

export function bossGold(stage: number, goldMultiplier: Decimal | number = 1, cfg: BalanceConfig = BALANCE): Decimal {
  const guardian = isRealmGuardianStage(stage, cfg) ? cfg.realmGuardian.goldMultiplier : 1;
  return monsterGold(stage, goldMultiplier, cfg).mul(cfg.gold.bossGoldMultiplier).mul(guardian).ceil();
}

/** Multipliers contributed by systems outside the Guardian's level (equipment, companions, abilities, paths...). */
export interface StatModifiers {
  tapDamageMultiplier: Decimal;
  allDamageMultiplier: Decimal;
  goldMultiplier: Decimal;
  critChanceBonus: number;
  critMultiplierBonus: number;
  guaranteedCrits: boolean;
  companionMultiplier: Decimal;
  familiarMultiplier: number;
  attackSpeedMultiplier: number;
  maxManaMultiplier: number;
  manaRegenMultiplier: number;
}

export function neutralModifiers(): StatModifiers {
  return {
    tapDamageMultiplier: new Decimal(1),
    allDamageMultiplier: new Decimal(1),
    goldMultiplier: new Decimal(1),
    critChanceBonus: 0,
    critMultiplierBonus: 0,
    guaranteedCrits: false,
    companionMultiplier: new Decimal(1),
    familiarMultiplier: 1,
    attackSpeedMultiplier: 1,
    maxManaMultiplier: 1,
    manaRegenMultiplier: 1,
  };
}

export interface GuardianStats {
  level: number;
  tapDamage: Decimal;
  critChance: number;
  critMultiplier: number;
  allDamageMultiplier: Decimal;
  goldMultiplier: Decimal;
  nextMilestone: number;
}

export function milestoneCount(level: number, cfg: BalanceConfig = BALANCE): number {
  return Math.floor(Math.max(0, level) / cfg.guardian.milestoneEvery);
}

export function baseTapDamage(level: number, cfg: BalanceConfig = BALANCE): Decimal {
  if (level <= 0) return ZERO;
  return new Decimal(cfg.guardian.baseTapDamage)
    .mul(level)
    .mul(Decimal.pow(cfg.guardian.milestoneMultiplier, milestoneCount(level, cfg)));
}

export function computeGuardianStats(
  level: number,
  mods: StatModifiers = neutralModifiers(),
  cfg: BalanceConfig = BALANCE,
): GuardianStats {
  const tapDamage = baseTapDamage(level, cfg).mul(mods.tapDamageMultiplier).mul(mods.allDamageMultiplier).max(1).floor();
  return {
    level,
    tapDamage,
    critChance: mods.guaranteedCrits ? 1 : Math.min(1, cfg.guardian.baseCritChance + mods.critChanceBonus),
    critMultiplier: cfg.guardian.baseCritMultiplier + mods.critMultiplierBonus,
    allDamageMultiplier: mods.allDamageMultiplier,
    goldMultiplier: mods.goldMultiplier,
    nextMilestone: (milestoneCount(level, cfg) + 1) * cfg.guardian.milestoneEvery,
  };
}

/** Cost to raise the Guardian from `level` to `level + 1`. */
export function guardianUpgradeCost(level: number, cfg: BalanceConfig = BALANCE): Decimal {
  return Decimal.pow(cfg.guardian.upgradeCostGrowth, Math.max(0, level - 1))
    .mul(cfg.guardian.baseUpgradeCost)
    .ceil();
}

/** Exact total for buying `count` consecutive levels starting at `level` (sum of each ceiled level cost). */
export function guardianCostForLevels(level: number, count: number, cfg: BalanceConfig = BALANCE): Decimal {
  if (count <= 0) return ZERO;
  const r = cfg.guardian.upgradeCostGrowth;
  if (count <= 1000) {
    let total = ZERO;
    for (let i = 0; i < count; i++) total = total.add(guardianUpgradeCost(level + i, cfg));
    return total;
  }
  // Geometric series for large bulk buys; ceil per level is negligible at this scale, add `count` as an upper bound.
  const first = Decimal.pow(r, Math.max(0, level - 1)).mul(cfg.guardian.baseUpgradeCost);
  return first.mul(Decimal.pow(r, count).sub(1)).div(r - 1).add(count).ceil();
}

export function maxAffordableLevels(level: number, gold: Decimal, cfg: BalanceConfig = BALANCE): number {
  const cap = Math.max(0, cfg.guardian.maxLevel - level);
  if (cap === 0) return 0;
  const first = guardianUpgradeCost(level, cfg);
  if (gold.lt(first)) return 0;
  const r = cfg.guardian.upgradeCostGrowth;
  const base = Decimal.pow(r, Math.max(0, level - 1)).mul(cfg.guardian.baseUpgradeCost);
  // Solve base * (r^n - 1) / (r - 1) <= gold for n, then correct for rounding.
  const estimate = gold.mul(r - 1).div(base).add(1).log(r).floor().toNumber();
  let n = Math.max(1, Math.min(cap, Number.isFinite(estimate) ? estimate : cap));
  while (n > 1 && guardianCostForLevels(level, n, cfg).gt(gold)) n--;
  while (n < cap && guardianCostForLevels(level, n + 1, cfg).lte(gold)) n++;
  return guardianCostForLevels(level, n, cfg).lte(gold) ? n : 0;
}

export type BuyMode = 1 | 10 | 100 | 'max';
export const BUY_MODES: BuyMode[] = [1, 10, 100, 'max'];

export interface PurchaseQuote {
  levels: number;
  cost: Decimal;
  affordable: boolean;
}

export function quoteGuardianPurchase(level: number, gold: Decimal, mode: BuyMode, cfg: BalanceConfig = BALANCE): PurchaseQuote {
  const cap = Math.max(0, cfg.guardian.maxLevel - level);
  if (cap === 0) return { levels: 0, cost: ZERO, affordable: false };
  if (mode === 'max') {
    const n = maxAffordableLevels(level, gold, cfg);
    if (n === 0) return { levels: 1, cost: guardianUpgradeCost(level, cfg), affordable: false };
    return { levels: n, cost: guardianCostForLevels(level, n, cfg), affordable: true };
  }
  const levels = Math.min(mode, cap);
  const cost = guardianCostForLevels(level, levels, cfg);
  return { levels, cost, affordable: gold.gte(cost) };
}

export function weaponTier(level: number, cfg: BalanceConfig = BALANCE): number {
  let tier = 0;
  for (const threshold of cfg.guardian.weaponTierLevels) if (level >= threshold) tier++;
  return tier;
}
