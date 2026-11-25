import { describe, expect, it } from 'vitest';
import { OrbRush, PerfectStrike, RuneEcho, RUNE_ECHO } from '../../src/arcade/games';
import { createRng } from '../../src/core/rng';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

const seeded = (seed: number) => createRng(seed);

describe('Orb Rush', () => {
  it('scores gems and gold, punishes bombs and ends on time', () => {
    const game = new OrbRush(seeded(1));
    for (let i = 0; i < 60 && game.orbs.length === 0; i++) game.update(0.05);
    expect(game.orbs.length).toBeGreaterThan(0);
    let total = 0;
    for (let i = 0; i < 400 && !game.done; i++) {
      game.update(0.05);
      for (const orb of [...game.orbs]) game.tap(orb.id);
      total = game.score;
    }
    expect(game.done).toBe(true);
    expect(total).toBeGreaterThan(0);
    expect(game.perf()).toBeGreaterThan(0);
    expect(game.perf()).toBeLessThanOrEqual(1);
  });

  it('ignores taps on orbs that are gone', () => {
    const game = new OrbRush(seeded(2));
    expect(game.tap(999)).toBeNull();
  });
});

describe('Rune Echo', () => {
  it('shows the pattern, accepts a correct replay and advances rounds', () => {
    const game = new RuneEcho(seeded(3));
    for (let i = 0; i < 400 && game.phase !== 'input'; i++) game.update(0.05);
    expect(game.phase).toBe('input');
    const length = game.roundLength;
    for (let i = 0; i < length; i++) expect(game.press(game.sequence[i])).toBe(true);
    expect(game.roundsCompleted).toBe(1);
    expect(game.round).toBe(2);
  });

  it('ends on the first wrong rune and keeps the rounds already cleared', () => {
    const game = new RuneEcho(seeded(4));
    for (let i = 0; i < 400 && game.phase !== 'input'; i++) game.update(0.05);
    const wrong = (game.sequence[0] + 1) % RUNE_ECHO.runes;
    expect(game.press(wrong)).toBe(false);
    expect(game.done).toBe(true);
    expect(game.perf()).toBe(0);
  });

  it('ignores presses while the pattern is being shown', () => {
    expect(new RuneEcho(seeded(5)).press(0)).toBeNull();
  });
});

describe('Perfect Strike', () => {
  it('grades by distance from the zone and finishes after the last attempt', () => {
    const game = new PerfectStrike(seeded(6));
    game.position = game.zoneCenter;
    expect(game.strike()).toBe('perfect');
    game.position = Math.min(1, game.zoneCenter + 0.9);
    game.zoneCenter = 0;
    expect(game.strike()).toBe('miss');
    while (!game.done) game.strike();
    expect(game.strike()).toBeNull();
    expect(game.perf()).toBeLessThan(1);
  });
});

describe('arcade rewards and energy', () => {
  it('spends energy to play and refuses with none left', () => {
    const sim = makeSim({ seed: 1 });
    const max = sim.cfg.arcade.maxEnergy;
    expect(sim.state.arcade.energy).toBe(max);
    for (let i = 0; i < max; i++) expect(sim.startArcade('orbs')).toBe(true);
    expect(sim.startArcade('orbs')).toBe(false);
  });

  it('regenerates energy over time up to the cap', () => {
    const sim = makeSim({ seed: 1 });
    sim.state.arcade.energy = 0;
    for (let i = 0; i < 30 * sim.cfg.arcade.energySeconds; i++) sim.tick(1 / 30);
    expect(sim.state.arcade.energy).toBeGreaterThanOrEqual(0.9);
    for (let i = 0; i < 30 * sim.cfg.arcade.energySeconds * sim.cfg.arcade.maxEnergy; i++) sim.tick(1 / 30);
    expect(sim.state.arcade.energy).toBe(sim.cfg.arcade.maxEnergy);
  });

  it('pays more gold for better results and crystals only for strong ones', () => {
    const sim = makeSim({ seed: 1 });
    const low = sim.arcadeGold(0);
    const high = sim.arcadeGold(1);
    expect(low.gt(0)).toBe(true);
    expect(high.gt(low)).toBe(true);

    const before = sim.state.gold;
    const weak = sim.finishArcade('strike', 0.3);
    expect(weak.crystals).toBe(0);
    expect(sim.state.gold.gte(before.add(weak.gold))).toBe(true);
    expect(sim.finishArcade('strike', 0.75).crystals).toBe(1);
    const flawless = sim.finishArcade('strike', 1);
    expect(flawless.crystals).toBe(2);
    expect(sim.state.arcade.best.strike).toBe(100);
    expect(flawless.newBest).toBe(true);
  });

  it('survives a save round trip', () => {
    const state = createInitialState();
    state.arcade = { energy: 2.5, best: { orbs: 80, runes: 50, strike: 100 }, plays: 9 };
    const back = decodeSave(encodeSave(state), 1_000_000, 10, 100);
    expect(back.arcade).toEqual(state.arcade);
  });
});
