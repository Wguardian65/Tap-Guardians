import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { rollTapDamage } from '../../src/combat/combat';
import {
  baseTapDamage,
  bossGold,
  bossHp,
  computeGuardianStats,
  guardianCostForLevels,
  guardianUpgradeCost,
  maxAffordableLevels,
  monsterGold,
  monsterHp,
  quoteGuardianPurchase,
  weaponTier,
} from '../../src/economy/formulas';

describe('monster scaling', () => {
  it('starts at base hp and grows every stage', () => {
    expect(monsterHp(1).toNumber()).toBe(BALANCE.monster.baseHp);
    for (let s = 1; s < 200; s++) expect(monsterHp(s + 1).gt(monsterHp(s))).toBe(true);
  });

  it('applies the realm step at realm boundaries', () => {
    const edge = BALANCE.stage.stagesPerRealm;
    const before = monsterHp(edge);
    const after = monsterHp(edge + 1);
    const ratio = after.div(before).toNumber();
    expect(ratio).toBeCloseTo(BALANCE.monster.hpGrowthPerStage * BALANCE.monster.hpRealmStep, 1);
  });

  it('bosses have the configured health and gold multipliers', () => {
    expect(bossHp(7).div(monsterHp(7)).toNumber()).toBeCloseTo(BALANCE.monster.bossHpMultiplier, 0);
    expect(bossGold(7).div(monsterGold(7)).toNumber()).toBeCloseTo(BALANCE.gold.bossGoldMultiplier, 0);
  });

  it('stays finite at extreme stages', () => {
    const hp = monsterHp(50_000);
    expect(hp.isFinite()).toBe(true);
    expect(hp.gt(new Decimal('1e1000'))).toBe(true);
    expect(monsterGold(50_000).isFinite()).toBe(true);
  });
});

describe('guardian damage', () => {
  it('is linear between milestones and multiplies at milestones', () => {
    expect(baseTapDamage(1).toNumber()).toBe(1);
    expect(baseTapDamage(5).toNumber()).toBe(5);
    const before = baseTapDamage(BALANCE.guardian.milestoneEvery - 1);
    const at = baseTapDamage(BALANCE.guardian.milestoneEvery);
    expect(at.div(before).toNumber()).toBeGreaterThan(BALANCE.guardian.milestoneMultiplier);
  });

  it('computes stats with crit values from config', () => {
    const stats = computeGuardianStats(12);
    expect(stats.critChance).toBe(BALANCE.guardian.baseCritChance);
    expect(stats.critMultiplier).toBe(BALANCE.guardian.baseCritMultiplier);
    expect(stats.tapDamage.eq(baseTapDamage(12).floor())).toBe(true);
  });

  it('crit rolls multiply damage', () => {
    const stats = { ...computeGuardianStats(10), critChance: 1 };
    const roll = rollTapDamage(stats, createRng(3));
    expect(roll.crit).toBe(true);
    expect(roll.damage.eq(stats.tapDamage.mul(stats.critMultiplier).floor())).toBe(true);
    const noCrit = rollTapDamage({ ...stats, critChance: 0 }, createRng(3));
    expect(noCrit.crit).toBe(false);
    expect(noCrit.damage.eq(stats.tapDamage)).toBe(true);
  });

  it('upgrades the weapon tier at configured levels', () => {
    const [a, b, c] = BALANCE.guardian.weaponTierLevels;
    expect(weaponTier(1)).toBe(0);
    expect(weaponTier(a)).toBe(1);
    expect(weaponTier(b)).toBe(2);
    expect(weaponTier(c)).toBe(3);
  });
});

describe('guardian purchase costs', () => {
  it('bulk cost equals the sum of single level costs', () => {
    for (const level of [1, 7, 42, 300]) {
      let sum = new Decimal(0);
      for (let i = 0; i < 10; i++) sum = sum.add(guardianUpgradeCost(level + i));
      expect(guardianCostForLevels(level, 10).eq(sum)).toBe(true);
    }
  });

  it('max affordable buys as many levels as gold allows and no more', () => {
    for (const [level, goldRaw] of [
      [1, 4],
      [1, 5],
      [1, 1000],
      [50, 1e6],
      [200, 1e12],
    ] as const) {
      const gold = new Decimal(goldRaw);
      const n = maxAffordableLevels(level, gold);
      if (n > 0) expect(guardianCostForLevels(level, n).lte(gold)).toBe(true);
      expect(guardianCostForLevels(level, n + 1).gt(gold)).toBe(true);
    }
  });

  it('handles astronomically large gold without overflow', () => {
    const gold = new Decimal('1e3000');
    const n = maxAffordableLevels(1, gold);
    expect(n).toBeGreaterThan(1000);
    expect(guardianCostForLevels(1, n).lte(gold)).toBe(true);
    expect(guardianCostForLevels(1, n + 1).gt(gold)).toBe(true);
  });

  it('quotes fixed bulk purchases with affordability', () => {
    const level = 10;
    const cost5 = guardianCostForLevels(level, 5);
    expect(quoteGuardianPurchase(level, cost5, 5)).toMatchObject({ levels: 5, affordable: true });
    expect(quoteGuardianPurchase(level, cost5.sub(1), 5).affordable).toBe(false);
    const q100 = quoteGuardianPurchase(level, new Decimal(0), 100);
    expect(q100.levels).toBe(100);
    expect(q100.cost.eq(guardianCostForLevels(level, 100))).toBe(true);
    expect(q100.affordable).toBe(false);
  });

  it('max mode shows the next level cost when nothing is affordable', () => {
    const q = quoteGuardianPurchase(3, new Decimal(0), 'max');
    expect(q).toMatchObject({ levels: 1, affordable: false });
    expect(q.cost.eq(guardianUpgradeCost(3))).toBe(true);
  });
});
