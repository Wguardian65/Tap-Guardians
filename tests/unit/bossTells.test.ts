import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig, killCurrent, waitUntilAlive } from './helpers';

/** A simulation already past the tell unlock, standing in front of a stage boss with tells on. */
function bossWithTells(bossTells = true): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.bossTells.unlockStage = 1;
    // A boss that cannot die from a stray tick, so tells have time to happen.
    c.monster.bossHpMultiplier = 1e6;
    c.stage.bossTimerSeconds = 600;
  });
  const sim = new GameSimulation({ state: createInitialState(), cfg, rng: createRng(3), bossTells });
  sim.start();
  reachBoss(sim);
  return sim;
}

/** Kills monsters until the stage boss is up. A special that runs away does not count as a kill, so count bosses, not kills. */
function reachBoss(sim: GameSimulation): void {
  for (let i = 0; i < 60; i++) {
    waitUntilAlive(sim);
    if (sim.state.monster!.isBoss) return;
    killCurrent(sim);
  }
  throw new Error('No stage boss');
}

/** Ticks until the boss winds up; returns seconds waited. */
function untilTell(sim: GameSimulation, maxSeconds = 30): number {
  for (let t = 0; t < maxSeconds; t += 0.05) {
    if (sim.bossTell && sim.bossTell.windup > 0) return t;
    sim.tick(0.05);
  }
  throw new Error('No boss tell');
}

describe('boss tells', () => {
  it('stay off unless the game turns them on', () => {
    const sim = bossWithTells(false);
    for (let t = 0; t < 30; t += 0.05) sim.tick(0.05);
    expect(sim.bossTell).toBeNull();
  });

  it('wait until the player has reached the unlock stage', () => {
    const cfg = cloneConfig((c) => {
      c.monster.bossHpMultiplier = 1e6;
      c.stage.bossTimerSeconds = 600;
    });
    const sim = new GameSimulation({ state: createInitialState(), cfg, rng: createRng(3), bossTells: true });
    sim.start();
    reachBoss(sim);
    for (let t = 0; t < 30; t += 0.05) sim.tick(0.05);
    expect(sim.state.highestStage).toBeLessThan(cfg.bossTells.unlockStage);
    expect(sim.bossTell).toBeNull();
  });

  it('wind up after the first delay and announce the parry window', () => {
    const sim = bossWithTells();
    const windows: number[] = [];
    sim.events.on('bossTell', (e) => windows.push(e.window));
    const waited = untilTell(sim);
    expect(waited).toBeGreaterThanOrEqual(sim.cfg.bossTells.firstDelay[0] - 0.1);
    expect(waited).toBeLessThanOrEqual(sim.cfg.bossTells.firstDelay[1] + 0.1);
    expect(windows).toEqual([sim.cfg.bossTells.windowSeconds]);
  });

  it('a parry in time staggers the boss and its hits land harder', () => {
    const sim = bossWithTells();
    untilTell(sim);
    const hits: Decimal[] = [];
    sim.events.on('monsterDamaged', (e) => hits.push(e.amount));
    // Base damage with crits removed from the comparison: compare against the guardian's tap damage.
    let parried = 0;
    sim.events.on('bossParried', () => parried++);
    expect(sim.parryBoss()).toBe(true);
    expect(parried).toBe(1);
    expect(sim.bossTell!.stagger).toBeCloseTo(sim.cfg.bossTells.staggerSeconds, 5);
    // A second press does nothing: the window has closed.
    expect(sim.parryBoss()).toBe(false);

    const staggeredHit = (): Decimal => {
      hits.length = 0;
      sim.applyDamage(new Decimal(1000));
      return hits[0];
    };
    expect(staggeredHit().toNumber()).toBeCloseTo(1000 * sim.cfg.bossTells.staggerDamageMultiplier, 5);
    for (let t = 0; t < sim.cfg.bossTells.staggerSeconds + 0.2; t += 0.05) sim.tick(0.05);
    expect(staggeredHit().toNumber()).toBeCloseTo(1000, 5);
  });

  it('a missed tell heals the boss a little, never above full', () => {
    const sim = bossWithTells();
    const m = sim.state.monster!;
    m.hp = m.maxHp.mul(0.5);
    untilTell(sim);
    const healed: Decimal[] = [];
    sim.events.on('bossTellMissed', (e) => healed.push(e.healed));
    const before = m.hp;
    for (let t = 0; t < sim.cfg.bossTells.windowSeconds + 0.2; t += 0.05) sim.tick(0.05);
    expect(healed).toHaveLength(1);
    const share = m.hp.sub(before).div(m.maxHp).toNumber();
    expect(share).toBeCloseTo(sim.cfg.bossTells.missHealShare, 3);
    // Too late now.
    expect(sim.parryBoss()).toBe(false);

    m.hp = m.maxHp;
    untilTell(sim);
    for (let t = 0; t < sim.cfg.bossTells.windowSeconds + 0.2; t += 0.05) sim.tick(0.05);
    expect(m.hp.eq(m.maxHp)).toBe(true);
  });

  it('never happen on regular monsters', () => {
    const cfg = cloneConfig((c) => (c.bossTells.unlockStage = 1));
    const sim = new GameSimulation({ state: createInitialState(), cfg, rng: createRng(5), bossTells: true });
    sim.start();
    waitUntilAlive(sim);
    expect(sim.state.monster!.isBoss).toBe(false);
    sim.state.monster!.hp = sim.state.monster!.maxHp.mul(1e9);
    sim.state.monster!.maxHp = sim.state.monster!.hp;
    for (let t = 0; t < 30; t += 0.05) sim.tick(0.05);
    expect(sim.bossTell).toBeNull();
  });
});
