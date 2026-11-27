import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createRng } from '../../src/core/rng';
import { COMPANIONS } from '../../src/content/companions';
import { ABILITIES } from '../../src/content/abilities';

function scenario(seed: number) {
  const r = createRng(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length) % xs.length];
  const state: GameState = createInitialState(seed);
  state.stage = 1 + Math.floor(r() * 60);
  state.highestStage = state.stage + Math.floor(r() * 20);
  state.guardianLevel = 1 + Math.floor(r() * 200);
  state.companions = Object.fromEntries(COMPANIONS.filter(() => r() < 0.5).map((c) => [c.id, 1 + Math.floor(r() * 10)]));
  state.killsThisStage = Math.floor(r() * 10);
  state.bossFailed = r() < 0.3;
  state.settings.autoBoss = r() < 0.5;
  state.mana = Math.floor(r() * 80);
  for (const a of ABILITIES.filter(() => r() < 0.5)) state.abilities[a.id] = { level: 1 + Math.floor(r() * 20), cooldown: 0, active: r() < 0.3 ? 5 : 0 };
  return { state, r, pick };
}

describe('fuzz: trials never leave the battlefield untappable', () => {
  it('no monster stays un-tappable for long', () => {
    const problems: string[] = [];
    let starts = 0, leaves = 0, bossFights = 0, taps = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { state, r, pick } = scenario(seed);
      const sim = new GameSimulation({ state, rng: createRng(seed * 7 + 1) });
      sim.start();
      const dt = 0.05;
      let stuckFor = 0;
      let lastUid = -1;
      const endSecs = 240;
      for (let t = 0; t < endSecs; t += dt) {
        if (!sim.state.trial && r() < 0.004) { if (sim.startTrial(pick(['realm', 'void'] as const))) starts++; }
        else if (sim.state.trial && r() < 0.003) { if (sim.leaveTrial()) leaves++; }
        if (r() < 0.02 && sim.state.boss.active) sim.retreatFromBoss();
        sim.tick(dt);
        const m = sim.state.monster;
        if (!m) { stuckFor = 0; continue; }
        if (m.uid !== lastUid) { lastUid = m.uid; stuckFor = 0; }
        if (m.phase === 'alive') {
          stuckFor = 0;
          for (let k = 0; k < 4; k++) if (sim.tap()) taps++;
          if (m.isBoss) bossFights++;
        } else if (m.phase === 'spawning' || m.phase === 'dying') {
          stuckFor += dt;
          if (stuckFor > 20) { problems.push(`seed ${seed} t=${t.toFixed(1)} phase=${m.phase} timer=${m.phaseTimer} stage=${sim.state.stage} trial=${sim.state.trial?.kind ?? '-'}`); break; }
        }
        if (!Number.isFinite(sim.state.monster!.phaseTimer)) { problems.push(`seed ${seed} NaN timer`); break; }
      }
    }
    expect(problems).toEqual([]);
  });
});
