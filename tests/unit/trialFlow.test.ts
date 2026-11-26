import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/simulation/state';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createRng } from '../../src/core/rng';

function play(kind: 'realm' | 'void', seconds: number, level: number) {
  const state = createInitialState(1);
  state.stage = 30; state.highestStage = 60; state.guardianLevel = level;
  state.companions = { 'kael-bladeborn': 5, 'lyra-moonweaver': 4 };
  const sim = new GameSimulation({ state, rng: createRng(5) });
  sim.start();
  const log: string[] = [];
  for (const ev of ['trialStarted', 'trialEnded', 'bossStarted', 'bossFailed', 'stageAdvanced'] as const) sim.events.on(ev, () => log.push(`${ev}@${Math.round(t)}s stage ${sim.state.stage}`));
  let t = 0;
  expect(sim.startTrial(kind)).toBe(true);
  let tapsOk = 0;
  while (sim.state.trial && t < seconds + 5) {
    sim.tick(0.05); t += 0.05;
    if (sim.tap()) tapsOk++;
  }
  return { sim, t, tapsOk, log };
}

describe('trial flow', () => {
  for (const kind of ['realm', 'void'] as const) {
    it(`${kind} trial runs to the end and the main run is playable again`, () => {
      const { sim, tapsOk, log } = play(kind, 1200, 40);
      expect(log.some((l) => l.startsWith('trialEnded'))).toBe(true);
      expect(tapsOk).toBeGreaterThan(100);
      expect(sim.state.trial).toBeNull();
      expect(sim.state.stage).toBe(30);
      let alive = false;
      for (let i = 0; i < 200 && !alive; i++) { sim.tick(0.05); alive = sim.state.monster?.phase === 'alive'; }
      expect(alive).toBe(true);
      const before = sim.state.monster!.hp;
      sim.tick(0.1);
      expect(sim.tap()).not.toBeNull();
      expect(sim.state.monster!.hp.lt(before)).toBe(true);
    });
  }
});
