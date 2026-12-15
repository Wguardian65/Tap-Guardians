import { describe, expect, it } from 'vitest';
import { ARENA_SHOP } from '../../src/content/arena';
import { getExclusiveCosmetic } from '../../src/content/cosmetics';
import { getTitleDef } from '../../src/content/titles';
import { checksumOf, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { createRng } from '../../src/core/rng';
import { cloneConfig } from './helpers';

function sim() {
  const state = createInitialState(1);
  state.highestStage = 150;
  state.stage = 150;
  for (const id of ['kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel']) state.companions[id] = 30;
  let now = Date.parse('2026-12-15T12:00:00Z');
  const s = new GameSimulation({ state, cfg: cloneConfig(), rng: createRng(3), now: () => now });
  return { s, tick: (ms: number) => (now += ms) };
}

describe('Arena content', () => {
  it('sells Arena-only cosmetics and a title that exist and can be bought once', () => {
    const { s } = sim();
    for (const id of ['champions-edge', 'colosseum-aura']) {
      const item = ARENA_SHOP.find((i) => i.reward.id === id);
      expect(item?.once).toBe(true);
      expect(getExclusiveCosmetic(id)).toBeDefined();
    }
    expect(getTitleDef('the-gladiator')).toBeDefined();
    s.arenaFightsLeft();
    s.state.arena.tokens = 5000;
    expect(s.buyArena('colosseum-aura')).toBe(true);
    expect(s.state.cosmetics.exclusive).toContain('colosseum-aura');
    expect(s.state.cosmetics.guardianAura).toBe('colosseum-aura');
    expect(s.buyArena('champions-edge')).toBe(true);
    expect(s.state.cosmetics.weaponSkin).toBe('champions-edge');
    expect(s.buyArena('gladiator-title')).toBe(true);
    expect(s.state.titles).toContain('the-gladiator');
    expect(s.state.arena.tokens).toBe(5000 - 1200 - 1000 - 300);
    // Once only, even on a later day.
    expect(s.buyArena('gladiator-title')).toBe(false);
    expect(s.buyArena('colosseum-aura')).toBe(false);
  });

  it('keeps the last 20 fights, newest first, and challenges change nothing else', () => {
    const { s, tick } = sim();
    s.arenaFightsLeft();
    const a = s.state.arena;
    expect(s.startArenaFight('hard')).not.toBeNull();
    const before = a.rating;
    s.finishArenaFight(true, { name: 'Rival', guardian: 'stormcaller', player: true });
    expect(a.history[0]).toMatchObject({ kind: 'ranked', opponent: 'Rival', guardian: 'stormcaller', won: true, difficulty: 'hard', player: true, delta: a.rating - before });
    const snapshot = { rating: a.rating, tokens: a.tokens, wins: a.wins, losses: a.losses, left: s.arenaFightsLeft() };
    tick(1000);
    s.recordArenaChallenge(false, { name: 'Friend', guardian: 'stormcaller', player: true, rating: 1400 });
    expect(a.history[0]).toMatchObject({ kind: 'challenge', opponent: 'Friend', won: false, delta: 0, difficulty: null });
    expect({ rating: a.rating, tokens: a.tokens, wins: a.wins, losses: a.losses, left: s.arenaFightsLeft() }).toEqual(snapshot);
    for (let i = 0; i < 25; i++) s.recordArenaChallenge(true, { name: `F${i}`, guardian: '', player: true, rating: 1000 });
    expect(a.history).toHaveLength(20);
    expect(a.history[0]!.opponent).toBe('F24');
  });

  it('round-trips the history and migrates v39 saves', () => {
    const { s } = sim();
    s.recordArenaChallenge(true, { name: 'Friend', guardian: 'stormcaller', player: true, rating: 1234 });
    const back = decodeSave(encodeSave(s.state), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage).arena;
    expect(back.history).toEqual(s.state.arena.history);
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    data.arena = { ...data.arena };
    delete data.arena.history;
    const env = { game: 'tap-guardians', version: 39, savedAt: 1, checksum: checksumOf(data), data };
    expect(decodeSave(JSON.stringify(env), 1000, 10).arena.history).toEqual([]);
  });
});
