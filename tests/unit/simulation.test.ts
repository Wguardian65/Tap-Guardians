import { isRealmGuardianStage } from '../../src/economy/formulas';
import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { guardianCostForLevels, monsterGold } from '../../src/economy/formulas';
import { cloneConfig, killCurrent, makeSim, waitUntilAlive } from './helpers';

describe('tap combat', () => {
  it('a valid tap damages the current monster immediately', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.guardian.baseCritChance = 0)) });
    waitUntilAlive(sim);
    const before = sim.state.monster!.hp;
    const result = sim.tap();
    expect(result).not.toBeNull();
    expect(result!.damage.toNumber()).toBe(1);
    expect(sim.state.monster!.hp.eq(before.sub(1))).toBe(true);
    expect(sim.state.stats.taps).toBe(1);
  });

  it('ignores taps while the monster is spawning or dying', () => {
    const sim = makeSim();
    expect(sim.state.monster!.phase).toBe('spawning');
    expect(sim.tap()).toBeNull();
    killCurrent(sim);
    expect(sim.state.monster!.phase).toBe('dying');
    expect(sim.tap()).toBeNull();
  });

  it('rate-limits taps above the configured maximum', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.baseHp = 1e9)) });
    waitUntilAlive(sim);
    let accepted = 0;
    for (let i = 0; i < 100; i++) if (sim.tap()) accepted++;
    expect(accepted).toBeLessThanOrEqual(sim.cfg.input.maxTapsPerSecond);
  });

  it('emits damage events with crit flags', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.guardian.baseCritChance = 1)) });
    waitUntilAlive(sim);
    let crit = false;
    sim.events.on('monsterDamaged', (e) => (crit = e.crit));
    sim.tap();
    expect(crit).toBe(true);
    expect(sim.state.stats.crits).toBe(1);
  });
});

describe('kill rewards', () => {
  it('grants gold exactly once per kill and advances the monster counter', () => {
    const sim = makeSim({
      cfg: cloneConfig((c) => {
        c.specials.spawnChance = 0;
        c.specials.mimicChestChance = 0;
      }),
    });
    let paid = 0;
    sim.events.on('monsterKilled', () => paid++);
    killCurrent(sim);
    const expected = monsterGold(1);
    expect(sim.state.gold.eq(expected)).toBe(true);
    expect(sim.state.killsThisStage).toBe(1);
    // Extra damage and taps on the dying monster must not pay again.
    sim.applyDamage(new Decimal(1000));
    sim.tap();
    expect(paid).toBe(1);
    expect(sim.state.gold.eq(expected)).toBe(true);
  });

  it('spawns a boss after the configured number of regular monsters', () => {
    const sim = makeSim();
    let bossStarted = 0;
    sim.events.on('bossStarted', () => bossStarted++);
    for (let i = 0; i < sim.cfg.stage.monstersPerStage; i++) {
      expect(sim.state.monster!.isBoss).toBe(false);
      killCurrent(sim);
    }
    waitUntilAlive(sim);
    expect(sim.state.monster!.isBoss).toBe(true);
    expect(sim.state.boss.active).toBe(true);
    expect(sim.state.boss.timeLeft).toBe(sim.cfg.stage.bossTimerSeconds);
    expect(bossStarted).toBe(1);
  });
});

function reachBoss(sim: ReturnType<typeof makeSim>) {
  for (let i = 0; i < sim.cfg.stage.monstersPerStage; i++) killCurrent(sim);
  waitUntilAlive(sim);
  expect(sim.state.monster!.isBoss).toBe(true);
}

describe('boss encounters', () => {
  it('defeating the boss advances the stage and highest stage', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.bossHpMultiplier = 1)) });
    reachBoss(sim);
    let advanced: { from: number; to: number } | null = null;
    sim.events.on('stageAdvanced', (e) => (advanced = e));
    const goldBefore = sim.state.gold;
    killCurrent(sim);
    expect(advanced).toMatchObject({ from: 1, to: 2 });
    expect(sim.state.stage).toBe(2);
    expect(sim.state.highestStage).toBe(2);
    expect(sim.state.killsThisStage).toBe(0);
    expect(sim.state.boss.active).toBe(false);
    expect(sim.state.gold.gt(goldBefore)).toBe(true);
    expect(sim.state.stats.bossesDefeated).toBe(1);
  });

  it('the boss timer only counts down once the boss is alive', () => {
    const sim = makeSim();
    for (let i = 0; i < sim.cfg.stage.monstersPerStage; i++) killCurrent(sim);
    // Advance through the death of the 10th monster into the boss spawn phase.
    while (!sim.state.monster?.isBoss) sim.tick(0.05);
    expect(sim.state.monster!.phase).toBe('spawning');
    const t0 = sim.state.boss.timeLeft;
    sim.tick(0.1);
    expect(sim.state.boss.timeLeft).toBe(t0);
  });

  it('failing the timer returns to farming on the same stage', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.bossHpMultiplier = 1e6)) });
    sim.state.settings.autoBoss = false;
    reachBoss(sim);
    let failed = 0;
    sim.events.on('bossFailed', () => failed++);
    for (let t = 0; t <= sim.cfg.stage.bossTimerSeconds + 0.5; t += 0.1) sim.tick(0.1);
    expect(failed).toBe(1);
    expect(sim.state.stage).toBe(1);
    expect(sim.state.bossFailed).toBe(true);
    expect(sim.state.monster!.isBoss).toBe(false);
    expect(sim.canChallengeBoss).toBe(true);
    // Farming does not bring the boss back on its own when auto-challenge is off.
    for (let i = 0; i < 12; i++) killCurrent(sim);
    expect(sim.state.monster!.isBoss).toBe(false);
    expect(sim.state.killsThisStage).toBe(sim.cfg.stage.monstersPerStage);
  });

  it('manual challenge brings the boss back with a full timer', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.bossHpMultiplier = 1e6)) });
    sim.state.settings.autoBoss = false;
    reachBoss(sim);
    expect(sim.retreatFromBoss()).toBe(true);
    expect(sim.state.bossFailed).toBe(true);
    waitUntilAlive(sim);
    expect(sim.challengeBoss()).toBe(true);
    expect(sim.state.monster!.isBoss).toBe(true);
    expect(sim.state.boss.timeLeft).toBe(sim.cfg.stage.bossTimerSeconds);
    expect(sim.challengeBoss()).toBe(false);
  });

  it('auto-challenge retries after the configured farmed kills', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.bossHpMultiplier = 1e6)) });
    sim.state.settings.autoBoss = true;
    reachBoss(sim);
    sim.retreatFromBoss();
    for (let i = 0; i < sim.cfg.stage.autoBossRetryKills; i++) {
      waitUntilAlive(sim);
      expect(sim.state.monster!.isBoss).toBe(false);
      killCurrent(sim);
    }
    waitUntilAlive(sim);
    expect(sim.state.monster!.isBoss).toBe(true);
  });
});

describe('guardian upgrades', () => {
  it('deducts the exact cost and raises damage', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal(1_000_000);
    const dmgBefore = sim.guardianStats.tapDamage;
    const quote = sim.buyGuardianLevels(10)!;
    expect(quote.levels).toBe(10);
    expect(sim.state.guardianLevel).toBe(11);
    expect(sim.state.gold.eq(new Decimal(1_000_000).sub(guardianCostForLevels(1, 10)))).toBe(true);
    expect(sim.guardianStats.tapDamage.gt(dmgBefore)).toBe(true);
  });

  it('refuses purchases that are not affordable', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal(4);
    expect(sim.buyGuardianLevels(1)).toBeNull();
    expect(sim.state.guardianLevel).toBe(1);
    expect(sim.state.gold.toNumber()).toBe(4);
    expect(sim.buyGuardianLevels(100)).toBeNull();
  });

  it('buy max spends down to less than the next level cost', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal('1e40');
    const q = sim.buyGuardianLevels('max')!;
    expect(q.levels).toBeGreaterThan(100);
    expect(sim.quoteGuardian(1).affordable).toBe(false);
  });

  it('supports buy 1 / 10 / 100', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal('1e30');
    sim.buyGuardianLevels(1);
    expect(sim.state.guardianLevel).toBe(2);
    sim.buyGuardianLevels(10);
    expect(sim.state.guardianLevel).toBe(12);
    sim.buyGuardianLevels(100);
    expect(sim.state.guardianLevel).toBe(112);
  });
});

describe('realm guardian', () => {
  const easy = () =>
    cloneConfig((c) => {
      c.monster.hpGrowthPerStage = 1;
      c.monster.hpRealmStep = 1;
      c.monster.bossHpMultiplier = 1;
    });

  function guardianSim(stage: number) {
    const sim = makeSim({ cfg: easy() });
    sim.state.stage = stage;
    sim.state.highestStage = stage;
    reachBoss(sim);
    return sim;
  }

  it('the stage 100 boss is a tougher, longer fight than an ordinary boss', () => {
    const normal = guardianSim(90);
    const guardian = guardianSim(100);
    expect(guardian.state.monster!.maxHp.div(normal.state.monster!.maxHp).toNumber()).toBeCloseTo(guardian.cfg.realmGuardian.hpMultiplier, 0);
    expect(guardian.state.monster!.name).toContain('Ascendant');
    expect(guardian.state.boss.duration).toBe(guardian.cfg.realmGuardian.timerSeconds);
    expect(normal.state.boss.duration).toBe(normal.cfg.stage.bossTimerSeconds);
    expect(isRealmGuardianStage(100)).toBe(true);
    expect(isRealmGuardianStage(200)).toBe(true);
    expect(isRealmGuardianStage(150)).toBe(false);
  });

  it('beating it pays an egg and crystals, and opens the next realm', () => {
    const sim = guardianSim(100);
    const eggs = sim.state.eggs;
    const crystals = sim.state.realmCrystals;
    let realmChanged = false;
    sim.events.on('stageAdvanced', (e) => (realmChanged = e.realmChanged));
    killCurrent(sim);
    expect(sim.state.stage).toBe(101);
    expect(realmChanged).toBe(true);
    expect(sim.state.eggs).toBeGreaterThanOrEqual(eggs + 1);
    expect(sim.state.realmCrystals.sub(crystals).toNumber()).toBe(sim.cfg.realmGuardian.crystals);
  });

  it('ordinary bosses pay no guaranteed crystals', () => {
    const sim = guardianSim(90);
    const crystals = sim.state.realmCrystals;
    killCurrent(sim);
    expect(sim.state.realmCrystals.eq(crystals)).toBe(true);
  });
});
