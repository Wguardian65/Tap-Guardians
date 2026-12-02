import { describe, expect, it } from 'vitest';
import { METEOR_DASH, MeteorDash, ORB_RUSH, OrbRush, PerfectStrike, RuneEcho, RUNE_ECHO, comboMultiplier } from '../../src/arcade/games';
import { createRng } from '../../src/core/rng';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

const seeded = (seed: number) => createRng(seed);

describe('combo multiplier', () => {
  it('steps up every five in a row and caps at x4', () => {
    expect([0, 4, 5, 9, 10, 15, 40].map(comboMultiplier)).toEqual([1, 1, 2, 2, 3, 4, 4]);
  });
});

/** Plays Gem Rush like a person: sees an orb after `reaction` seconds and taps it with probability `accuracy`. */
function playGemRush(seed: number, reaction: number, accuracy: number, tapBombs = false): OrbRush {
  const rng = seeded(seed + 1000);
  const game = new OrbRush(seeded(seed));
  const seen = new Map<number, number>();
  for (let i = 0; i < 2000 && !game.done; i++) {
    game.update(0.02);
    for (const orb of [...game.orbs]) {
      const age = (seen.get(orb.id) ?? 0) + 0.02;
      seen.set(orb.id, age);
      if (age < reaction) continue;
      if (orb.kind === 'bomb' && !tapBombs) continue;
      if (rng() < accuracy) game.tap(orb.id);
      seen.set(orb.id, -1000);
    }
  }
  return game;
}

describe('Gem Rush', () => {
  it('scores gems and gold, punishes bombs and ends on time', () => {
    const game = new OrbRush(seeded(1));
    for (let i = 0; i < 60 && game.orbs.length === 0; i++) game.update(0.05);
    expect(game.orbs.length).toBeGreaterThan(0);
    for (let i = 0; i < 800 && !game.done; i++) {
      game.update(0.05);
      for (const orb of [...game.orbs]) game.tap(orb.id);
    }
    expect(game.done).toBe(true);
    expect(game.score).toBeGreaterThan(0);
    expect(game.perf()).toBeGreaterThan(0);
    expect(game.perf()).toBeLessThanOrEqual(1);
  });

  it('builds a combo, resets it on a bomb and on a missed gem', () => {
    const game = new OrbRush(seeded(2));
    game.orbs = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, x: 0.5, y: 0.5, kind: 'gem' as const, life: 2, maxLife: 2 }));
    const points = [1, 2, 3, 4, 5, 6].map((id) => game.tap(id)!.points);
    expect(points).toEqual([1, 1, 1, 1, 2, 2]);
    expect(game.combo).toBe(6);
    game.orbs = [{ id: 10, x: 0.2, y: 0.2, kind: 'bomb', life: 2, maxLife: 2 }];
    const bomb = game.tap(10)!;
    expect(bomb.points).toBeLessThan(0);
    expect(game.combo).toBe(0);
    game.orbs = [{ id: 11, x: 0.2, y: 0.2, kind: 'gem', life: 0.01, maxLife: 2 }];
    game.combo = 3;
    game.update(0.05);
    expect(game.combo).toBe(0);
    expect(game.missed).toBe(1);
    expect(game.drainExpired()).toHaveLength(1);
    expect(game.drainExpired()).toHaveLength(0);
  });

  it('clocks add time but never past the starting clock', () => {
    const game = new OrbRush(seeded(3));
    game.update(5);
    const before = game.timeLeft;
    game.orbs = [{ id: 1, x: 0.5, y: 0.5, kind: 'time', life: 2, maxLife: 2 }];
    expect(game.tap(1)!.kind).toBe('time');
    expect(game.timeLeft).toBeCloseTo(Math.min(ORB_RUSH.seconds, before + ORB_RUSH.timeBonus), 5);
  });

  it('ignores taps on orbs that are gone', () => {
    const game = new OrbRush(seeded(2));
    expect(game.tap(999)).toBeNull();
  });

  it('rewards skill: a careless player scores well below a sharp one, and nobody tops the cap', () => {
    const mean = (reaction: number, accuracy: number) => {
      let sum = 0;
      for (let seed = 1; seed <= 12; seed++) sum += playGemRush(seed, reaction, accuracy).perf();
      return sum / 12;
    };
    const casual = mean(0.65, 0.6);
    const decent = mean(0.4, 0.85);
    const sharp = mean(0.18, 0.99);
    expect(casual).toBeLessThan(decent);
    expect(decent).toBeLessThan(sharp);
    expect(casual).toBeLessThan(0.55);
    expect(sharp).toBeGreaterThan(0.7);
    expect(sharp).toBeLessThanOrEqual(1);
  });
});

describe('Rune Echo', () => {
  const toInput = (game: RuneEcho) => {
    for (let i = 0; i < 800 && game.phase !== 'input'; i++) game.update(0.05);
  };

  it('shows the pattern, accepts a correct replay and advances rounds', () => {
    const game = new RuneEcho(seeded(3));
    toInput(game);
    expect(game.phase).toBe('input');
    const length = game.roundLength;
    for (let i = 0; i < length; i++) expect(game.press(game.sequence[i])).toBe(true);
    expect(game.roundsCompleted).toBe(1);
    expect(game.round).toBe(2);
  });

  it('costs a heart for a wrong rune, replays the same round and ends at no hearts', () => {
    const game = new RuneEcho(seeded(4));
    toInput(game);
    const wrong = (game.sequence[0] + 1) % RUNE_ECHO.runes;
    expect(game.press(wrong)).toBe(false);
    expect(game.lives).toBe(RUNE_ECHO.lives - 1);
    expect(game.done).toBe(false);
    expect(game.round).toBe(1);
    for (let n = 1; n < RUNE_ECHO.lives; n++) {
      toInput(game);
      expect(game.phase).toBe('input');
      expect(game.inputIndex).toBe(0);
      game.press((game.sequence[0] + 1) % RUNE_ECHO.runes);
    }
    expect(game.done).toBe(true);
    expect(game.failed).toBe(true);
    expect(game.perf()).toBe(0);
  });

  it('keeps the rounds already cleared when hearts run out', () => {
    const game = new RuneEcho(seeded(8));
    toInput(game);
    for (let i = 0; i < game.roundLength; i++) game.press(game.sequence[i]);
    for (let n = 0; n < RUNE_ECHO.lives; n++) {
      toInput(game);
      game.press((game.sequence[0] + 1) % RUNE_ECHO.runes);
    }
    expect(game.done).toBe(true);
    expect(game.perf()).toBeCloseTo(1 / RUNE_ECHO.maxRounds, 5);
  });

  it('can be cleared perfectly', () => {
    const game = new RuneEcho(seeded(9));
    while (!game.done) {
      toInput(game);
      for (let i = 0; i < game.roundLength && game.phase === 'input'; i++) game.press(game.sequence[i]);
    }
    expect(game.perf()).toBe(1);
    expect(game.mistakes).toBe(0);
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
    game.position = (game.zoneCenter + 0.5) % 1;
    expect(game.strike()).toBe('miss');
    while (!game.done) game.strike();
    expect(game.strike()).toBeNull();
    expect(game.grades).toHaveLength(8);
    expect(game.perf()).toBeLessThan(1);
  });

  it('measures distance around the whole dial, so the seam at the top is not a gap', () => {
    const game = new PerfectStrike(seeded(7));
    game.zoneCenter = 0.995;
    game.position = 0.003;
    expect(game.strike()).toBe('perfect');
  });

  it('keeps the needle on the dial, sweeps both ways and puts the next arc ahead of it', () => {
    const game = new PerfectStrike(seeded(10));
    for (let i = 0; i < 500; i++) {
      game.update(0.02);
      expect(game.position).toBeGreaterThanOrEqual(0);
      expect(game.position).toBeLessThan(1);
    }
    const turn = (from: number, to: number) => ((to - from + 1.5) % 1) - 0.5;
    const start = game.position;
    game.update(0.1);
    const forward = turn(start, game.position);
    game.strike();
    const mid = game.position;
    game.update(0.1);
    const back = turn(mid, game.position);
    expect(Math.sign(forward)).not.toBe(Math.sign(back));
  });
});

describe('Meteor Dash', () => {
  /** A bot that slides under the lowest gem it can reach, and otherwise keeps away from rocks. */
  function play(seed: number, skill: 'idle' | 'greedy' | 'careful'): MeteorDash {
    const game = new MeteorDash(seeded(seed));
    for (let i = 0; i < 3000 && !game.done; i++) {
      if (skill !== 'idle') {
        const gems = game.items.filter((it) => it.kind !== 'rock' && it.y > 0.15 && it.y < METEOR_DASH.catcherY);
        const rocks = game.items.filter((it) => it.kind === 'rock' && it.y > 0.2 && it.y < METEOR_DASH.catcherY + 0.04);
        const safe = (x: number) => skill === 'greedy' || rocks.every((r) => Math.abs(r.x - x) > METEOR_DASH.catcherHalfWidth + r.radius + 0.02 || r.y < 0.35);
        const target = gems.sort((a, b) => b.y - a.y).find((g) => safe(g.x) && Math.abs(g.x - game.playerX) / METEOR_DASH.catcherSpeed < (METEOR_DASH.catcherY - g.y) / g.speed);
        if (target) game.moveTo(target.x);
        else if (skill === 'careful' && !safe(game.playerX)) game.moveTo(game.playerX < 0.5 ? 0.9 : 0.1);
      }
      game.update(0.02);
    }
    return game;
  }

  it('moves the catcher at a limited speed and keeps it on the field', () => {
    const game = new MeteorDash(seeded(1));
    game.moveTo(5);
    expect(game.targetX).toBeLessThanOrEqual(0.95);
    game.update(0.1);
    expect(game.playerX).toBeCloseTo(0.5 + METEOR_DASH.catcherSpeed * 0.1, 5);
  });

  it('scores a caught gem with the combo, and a rock costs a heart and the combo', () => {
    const game = new MeteorDash(seeded(2));
    game.items = [{ id: 1, x: 0.5, y: METEOR_DASH.catcherY - 0.01, kind: 'gold', speed: 0.1, radius: 0.04, spin: 0 }];
    game.update(0.05);
    expect(game.score).toBe(3);
    expect(game.combo).toBe(1);
    game.items = [{ id: 2, x: 0.5, y: METEOR_DASH.catcherY - 0.01, kind: 'rock', speed: 0.1, radius: 0.055, spin: 0 }];
    game.update(0.05);
    expect(game.lives).toBe(METEOR_DASH.lives - 1);
    expect(game.combo).toBe(0);
    expect(game.invulnerable).toBeGreaterThan(0);
    game.items = [{ id: 3, x: 0.5, y: METEOR_DASH.catcherY - 0.01, kind: 'rock', speed: 0.1, radius: 0.055, spin: 0 }];
    game.update(0.05);
    expect(game.lives).toBe(METEOR_DASH.lives - 1);
    const kinds = game.drainEvents().map((e) => e.type);
    expect(kinds).toEqual(['collect', 'hit']);
    expect(game.drainEvents()).toHaveLength(0);
  });

  it('breaks the combo when a gem is missed and ends when the hearts are gone', () => {
    const game = new MeteorDash(seeded(3));
    game.combo = 4;
    game.items = [{ id: 1, x: 0.05, y: 1.07, kind: 'gem', speed: 0.5, radius: 0.036, spin: 0 }];
    game.playerX = 0.9;
    game.targetX = 0.9;
    game.update(0.05);
    expect(game.combo).toBe(0);
    game.lives = 0;
    expect(game.done).toBe(true);
  });

  it('never lets a fast gem skip past the catcher in one step', () => {
    const game = new MeteorDash(seeded(4));
    game.items = [{ id: 1, x: 0.5, y: METEOR_DASH.catcherY - 0.2, kind: 'gem', speed: 0.8, radius: 0.036, spin: 0 }];
    for (let i = 0; i < 60; i++) game.update(0.05);
    expect(game.caught).toBe(1);
  });

  it('pays for skill: standing still scores low, a sharp bot scores well, and perf stays within 0 to 1', () => {
    const mean = (skill: 'idle' | 'greedy' | 'careful') => {
      let sum = 0;
      for (let seed = 1; seed <= 10; seed++) {
        const perf = play(seed, skill).perf();
        expect(perf).toBeGreaterThanOrEqual(0);
        expect(perf).toBeLessThanOrEqual(1);
        sum += perf;
      }
      return sum / 10;
    };
    const idle = mean('idle');
    const careful = mean('careful');
    expect(idle).toBeLessThan(0.25);
    expect(careful).toBeGreaterThan(idle + 0.3);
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
    expect(sim.finishArcade('strike', 0.75).crystals).toBe(0);
    expect(sim.finishArcade('strike', 0.95).crystals).toBe(1);
    const flawless = sim.finishArcade('strike', 1);
    expect(flawless.crystals).toBe(2);
    expect(sim.state.arcade.best.strike).toBe(100);
    expect(flawless.newBest).toBe(true);
  });

  it('survives a save round trip', () => {
    const state = createInitialState();
    state.arcade = { energy: 2.5, best: { orbs: 80, runes: 50, strike: 100, dash: 65 }, plays: 9 };
    const back = decodeSave(encodeSave(state), 1_000_000, 10);
    expect(back.arcade).toEqual(state.arcade);
  });

  it('loads saves written before Meteor Dash existed', () => {
    const state = createInitialState();
    const raw = JSON.parse(encodeSave(state)) as { arcade?: { best: Record<string, number> } };
    if (raw.arcade) delete raw.arcade.best.dash;
    const back = decodeSave(JSON.stringify(raw), 1_000_000, 10);
    expect(back.arcade.best.dash).toBe(0);
  });
});
