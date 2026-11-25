import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/simulation/GameSimulation';

/**
 * Simulates an engaged player (steady tapping, buying the max affordable Guardian levels every second)
 * to keep Phase 1 pacing within a sensible band when balance values change.
 */
function simulate(minutes: number, tapsPerSecond: number) {
  const sim = new GameSimulation({ rng: createRng(42) });
  sim.start();
  const dt = 1 / 30;
  const tapEvery = 1 / tapsPerSecond;
  let tapClock = 0;
  let buyClock = 0;
  const checkpoints: Record<number, number> = {};
  const total = minutes * 60;
  for (let t = 0; t < total; t += dt) {
    sim.tick(dt);
    tapClock += dt;
    buyClock += dt;
    while (tapClock >= tapEvery) {
      tapClock -= tapEvery;
      sim.tap();
    }
    if (buyClock >= 1) {
      buyClock = 0;
      sim.buyGuardianLevels('max');
    }
    const minute = Math.floor(t / 60);
    checkpoints[minute + 1] = sim.state.highestStage;
  }
  return { sim, checkpoints };
}

describe('Phase 1 pacing (active play, Guardian upgrades only)', () => {
  it('progresses briskly early and slows into a wall that later systems will break', () => {
    const { checkpoints, sim } = simulate(30, 6);
    if (process.env.PACING_REPORT) {
      console.log('highest stage by minute', checkpoints, 'level', sim.state.guardianLevel);
    }
    expect(checkpoints[3]).toBeGreaterThanOrEqual(5);
    expect(checkpoints[10]).toBeGreaterThanOrEqual(12);
    expect(checkpoints[10]).toBeLessThanOrEqual(80);
    expect(checkpoints[30]).toBeGreaterThan(checkpoints[10]);
    expect(checkpoints[30]).toBeLessThanOrEqual(120);
  });
});
