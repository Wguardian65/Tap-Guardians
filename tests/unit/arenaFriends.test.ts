import { describe, expect, it } from 'vitest';
import { checksumOf, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { createRng } from '../../src/core/rng';
import { cloneConfig } from './helpers';

const ID = (n: number) => `3fa94c1e-0000-4000-8000-${String(n).padStart(12, '0')}`;

function sim() {
  const state = createInitialState(1);
  state.highestStage = 150;
  const s = new GameSimulation({ state, cfg: cloneConfig(), rng: createRng(4), now: () => Date.parse('2026-12-16T12:00:00Z') });
  return s;
}

describe('Arena friends', () => {
  it('adds, refuses duplicates and a full list, refreshes and removes', () => {
    const s = sim();
    expect(s.addArenaFriend({ id: ID(1), name: 'Bob', rating: 1200, guardian: 'stormcaller' })).toBe(true);
    expect(s.addArenaFriend({ id: ID(1), name: 'Bob', rating: 1200, guardian: 'stormcaller' })).toBe(false);
    expect(s.addArenaFriend({ id: 'not-an-id', name: 'X', rating: 1, guardian: '' })).toBe(false);
    for (let i = 2; i <= 40; i++) s.addArenaFriend({ id: ID(i), name: `P${i}`, rating: 1000, guardian: '' });
    expect(s.state.arena.friends).toHaveLength(30);
    expect(s.state.arena.friends[0]!.name).toBe('P30');
    s.updateArenaFriend(ID(1), { name: 'Bobby', rating: 1333, guardian: 'grave-reaper' });
    expect(s.state.arena.friends.find((f) => f.id === ID(1))).toMatchObject({ name: 'Bobby', rating: 1333, guardian: 'grave-reaper' });
    expect(s.removeArenaFriend(ID(1))).toBe(true);
    expect(s.isArenaFriend(ID(1))).toBe(false);
  });

  it('keeps who a player fought for a rematch, and a challenge refreshes a friend', () => {
    const s = sim();
    s.addArenaFriend({ id: ID(7), name: 'Ann', rating: 1100, guardian: '' });
    s.recordArenaChallenge(true, { name: 'Ann', guardian: 'stormcaller', player: true, rating: 1250, id: ID(7) });
    expect(s.state.arena.history[0]!.foeId).toBe(ID(7));
    expect(s.state.arena.friends[0]).toMatchObject({ rating: 1250, guardian: 'stormcaller' });
  });

  it('round-trips friends, drops bad entries, and migrates v40 saves', () => {
    const s = sim();
    s.addArenaFriend({ id: ID(3), name: 'Cat', rating: 1400, guardian: 'stormcaller' });
    s.recordArenaChallenge(false, { name: 'Cat', guardian: 'stormcaller', player: true, rating: 1400, id: ID(3) });
    const back = decodeSave(encodeSave(s.state), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage).arena;
    expect(back.friends).toEqual(s.state.arena.friends);
    expect(back.history[0]!.foeId).toBe(ID(3));
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    data.arena = { ...data.arena, friends: [{ id: 'bad', name: 'x' }, { id: ID(5), name: 'Dee', rating: 99999 }, { id: ID(5), name: 'Dup' }] };
    const env1 = { game: 'tap-guardians', version: 41, savedAt: 1, checksum: checksumOf(data), data };
    const cleaned = decodeSave(JSON.stringify(env1), 1000, 10).arena.friends;
    expect(cleaned).toHaveLength(1);
    expect(cleaned[0]).toMatchObject({ id: ID(5), name: 'Dee', rating: 5000 });
    const old = { ...JSON.parse(encodeSave(createInitialState())).data };
    old.arena = { ...old.arena };
    delete old.arena.friends;
    const env2 = { game: 'tap-guardians', version: 40, savedAt: 1, checksum: checksumOf(old), data: old };
    expect(decodeSave(JSON.stringify(env2), 1000, 10).arena.friends).toEqual([]);
  });
});
