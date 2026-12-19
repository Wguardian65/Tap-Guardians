import { BALANCE, type BalanceConfig } from '../../src/config/balance';
import { createRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import type { GameState } from '../../src/simulation/state';

export function cloneConfig(overrides: (cfg: BalanceConfig) => void = () => {}): BalanceConfig {
  const cfg = structuredClone(BALANCE);
  overrides(cfg);
  return cfg;
}

export function makeSim(options: { state?: GameState; cfg?: BalanceConfig; seed?: number } = {}): GameSimulation {
  // These sims run on the real clock: weekend boosts are switched off so results do not depend on the day of the week.
  const cfg = { ...(options.cfg ?? BALANCE), weekend: { goldMultiplier: 1, keyChanceMultiplier: 1 } };
  const sim = new GameSimulation({ state: options.state, cfg, rng: createRng(options.seed ?? 1) });
  sim.start();
  return sim;
}

/** Advances until the current monster accepts taps. */
export function waitUntilAlive(sim: GameSimulation, maxSeconds = 5): void {
  const step = sim.cfg.simulation.fixedStepSeconds;
  for (let t = 0; t < maxSeconds; t += step) {
    if (sim.state.monster?.phase === 'alive') return;
    sim.tick(step);
  }
  throw new Error('Monster never became alive');
}

/** Taps (respecting the rate limiter by ticking) until the current monster dies. */
export function killCurrent(sim: GameSimulation, maxTaps = 100_000): void {
  waitUntilAlive(sim);
  const uid = sim.state.monster?.uid;
  for (let i = 0; i < maxTaps; i++) {
    sim.tick(0.06);
    sim.tap();
    if (sim.state.monster?.uid !== uid || sim.state.monster?.phase === 'dying') return;
  }
  throw new Error('Could not kill monster');
}
