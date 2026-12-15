import { describe, expect, it } from 'vitest';
import {
  BESTIARY_ENTRIES,
  MAX_BESTIARY_RANK,
  bestiaryNext,
  bestiaryRank,
  getBestiaryEntry,
  realmBestiaryMultiplier,
} from '../../src/content/bestiary';
import { REALMS } from '../../src/content/realms';
import { BALANCE } from '../../src/config/balance';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

function sim(): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 0;
    c.specials.mimicChestChance = 0;
  });
  const g = new GameSimulation({ state: createInitialState(1), cfg, rng: createRng(4), now: () => Date.parse('2026-06-03T12:00:00Z') });
  g.start();
  return g;
}

/** Ticks until a live monster is on the field, then kills it with one huge hit. */
function killOne(g: GameSimulation): string {
  for (let i = 0; i < 200 && g.state.monster?.phase !== 'alive'; i++) g.tick(0.1);
  const m = g.state.monster!;
  g.applyDamage(m.maxHp.mul(1e6));
  return m.defId;
}

describe('Monster Bestiary', () => {
  it('has a page for every realm monster and realm boss, five ranks each', () => {
    expect(BESTIARY_ENTRIES).toHaveLength(REALMS.reduce((n, r) => n + r.monsters.length + 1, 0));
    expect(new Set(BESTIARY_ENTRIES.map((e) => e.id)).size).toBe(BESTIARY_ENTRIES.length);
    expect(BALANCE.bestiary.kills).toHaveLength(MAX_BESTIARY_RANK);
    expect(BALANCE.bestiary.bossKills).toHaveLength(MAX_BESTIARY_RANK);
    expect(BALANCE.bestiary.crystals).toHaveLength(MAX_BESTIARY_RANK);
    const wolf = getBestiaryEntry('hollow-wolf')!;
    expect(bestiaryRank(wolf, 0)).toBe(0);
    expect(bestiaryRank(wolf, 1)).toBe(1);
    expect(bestiaryRank(wolf, BALANCE.bestiary.kills[1])).toBe(2);
    expect(bestiaryRank(wolf, 1e9)).toBe(MAX_BESTIARY_RANK);
    expect(bestiaryNext(wolf, 1)).toEqual({ rank: 2, at: BALANCE.bestiary.kills[1] });
    expect(bestiaryNext(wolf, 1e9)).toBeNull();
    // Seasonal, Tower and Raid monsters are not in the book.
    expect(getBestiaryEntry('krampus')).toBeUndefined();
    expect(getBestiaryEntry('raid-gorrak')).toBeUndefined();
  });

  it('counts kills of realm monsters and announces each new rank', () => {
    const g = sim();
    const ranks: string[] = [];
    g.events.on('bestiaryRank', ({ id, rank }) => ranks.push(`${id}:${rank}`));
    const id = killOne(g);
    expect(g.state.bestiary[id]).toEqual({ kills: 1, claimed: 0 });
    expect(ranks).toEqual([`${id}:1`]);
  });

  it('adds damage against a realm for its ranks above Discovered', () => {
    const g = sim();
    const realm = REALMS[0]!;
    const per = g.cfg.bestiary.damagePerRank;
    expect(g.bestiaryMultiplier(realm.id)).toBe(1);
    g.state.bestiary[realm.monsters[0]!] = { kills: 1, claimed: 0 }; // Discovered: no bonus yet
    g.state.bestiary[realm.monsters[1]!] = { kills: g.cfg.bestiary.kills[2]!, claimed: 0 }; // Silver: 2 ranks
    g.invalidate();
    expect(realmBestiaryMultiplier(g.state.bestiary, realm.id, g.cfg)).toBeCloseTo(1 + 2 * per, 10);
    expect(realmBestiaryMultiplier(g.state.bestiary, REALMS[1]!.id, g.cfg)).toBe(1);
    // A kill that reaches a new rank refreshes the bonus.
    const wolf = realm.monsters[2]!;
    g.state.bestiary[wolf] = { kills: g.cfg.bestiary.kills[1]! - 1, claimed: 0 };
    g.invalidate();
    expect(g.bestiaryMultiplier(realm.id)).toBeCloseTo(1 + 2 * per, 10);
    for (let i = 0; i < 400 && (g.state.bestiary[wolf]?.kills ?? 0) < g.cfg.bestiary.kills[1]!; i++) killOne(g);
    expect(g.bestiaryMultiplier(realm.id)).toBeCloseTo(1 + 3 * per, 10);
    // And the hits really are bigger.
    for (let i = 0; i < 200 && g.state.monster?.phase !== 'alive'; i++) g.tick(0.1);
    let dealt = new Decimal(0);
    g.events.on('monsterDamaged', ({ amount }) => (dealt = amount));
    g.state.monster!.hp = new Decimal('1e30');
    g.state.monster!.maxHp = new Decimal('1e30');
    g.applyDamage(new Decimal(1000));
    expect(dealt.toNumber()).toBeCloseTo(1000 * (1 + 3 * per), 6);
  });

  it('pays crystals once per rank when claimed', () => {
    const g = sim();
    const id = REALMS[0]!.monsters[0]!;
    g.state.bestiary[id] = { kills: g.cfg.bestiary.kills[2]!, claimed: 0 };
    const before = g.state.realmCrystals.toNumber();
    const expected = g.cfg.bestiary.crystals[0]! + g.cfg.bestiary.crystals[1]! + g.cfg.bestiary.crystals[2]!;
    expect(g.claimBestiary(id)).toBe(expected);
    expect(g.state.realmCrystals.toNumber()).toBe(before + expected);
    expect(g.state.bestiary[id]!.claimed).toBe(3);
    expect(g.claimBestiary(id)).toBe(0);
    expect(g.claimAllBestiary()).toBe(0);
  });

  it('keeps the book through Rebirth', () => {
    const g = sim();
    g.state.bestiary['hollow-wolf'] = { kills: 77, claimed: 2 };
    g.state.stage = 101;
    g.state.highestStage = 101;
    expect(g.rebirth()).toBe(true);
    expect(g.state.bestiary['hollow-wolf']).toEqual({ kills: 77, claimed: 2 });
  });

  it('saves the book, cleans bad pages and migrates version 32 saves', () => {
    expect(SAVE_VERSION).toBe(35);
    const g = sim();
    g.state.bestiary = {
      'hollow-wolf': { kills: 60, claimed: 2 },
      'thorn-beast': { kills: 3, claimed: 5 },
      krampus: { kills: 9, claimed: 0 },
      nobody: { kills: 9, claimed: 0 },
    };
    const back = decodeSave(encodeSave(g.state), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage);
    expect(back.bestiary).toEqual({ 'hollow-wolf': { kills: 60, claimed: 2 }, 'thorn-beast': { kills: 3, claimed: 1 } });
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.bestiary;
    const env = { game: 'tap-guardians', version: 32, savedAt: 1, checksum: checksumOf(data), data };
    expect(decodeSave(JSON.stringify(env), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage).bestiary).toEqual({});
  });
});
