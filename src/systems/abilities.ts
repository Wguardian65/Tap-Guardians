import { BALANCE, type BalanceConfig } from '../config/balance';
import { abilityEffectsAt, type AbilityDef, type AbilityEffect } from '../content/abilities';
import { Decimal } from '../core/bignum';
import { guardianUpgradeCost } from '../economy/formulas';

/** How an ability behaves at one level. */
export interface AbilityStats {
  level: number;
  effect: AbilityEffect;
  effects: AbilityEffect[];
  manaCost: number;
  cooldownSeconds: number;
  durationSeconds: number;
}

export function abilityStatsAt(def: AbilityDef, level: number, cfg: BalanceConfig = BALANCE): AbilityStats {
  const lv = Math.max(1, Math.floor(level));
  const extra = lv - 1;
  const a = cfg.abilities;
  const effects = abilityEffectsAt(def, lv);
  return {
    level: lv,
    effect: effects[0],
    effects,
    manaCost: Math.round(def.manaCost * (1 + a.manaCostPerLevel * extra)),
    cooldownSeconds: def.cooldownSeconds * Math.max(a.cooldownFloor, 1 - a.cooldownPerLevel * extra),
    durationSeconds: def.durationSeconds * (1 + a.durationPerLevel * extra),
  };
}

/**
 * Gold to buy `toLevel` of an ability (level 1 is learning it). Priced as Guardian level-ups, starting at the level
 * that unlocks the ability and moving on a few levels with each ability level, so abilities keep pace with the Guardian
 * instead of racing ahead of the gold the player earns.
 */
export function abilityLevelCost(def: AbilityDef, toLevel: number, cfg: BalanceConfig = BALANCE): Decimal {
  const a = cfg.abilities;
  const pricedAt = def.unlockLevel + Math.max(0, toLevel - 1) * a.levelCostStep;
  return guardianUpgradeCost(pricedAt, cfg).mul(a.learnCostLevels).ceil();
}
