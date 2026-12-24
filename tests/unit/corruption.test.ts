import { describe, expect, it } from 'vitest';
import { BLIGHTS, blightAt, blightOf, corruptedRealmStart, corruptionTier, isSealId, sealId, sealMultiplier } from '../../src/content/corruption';
import { REALMS } from '../../src/content/realms';
import { Decimal } from '../../src/core/bignum';
import { monsterHp } from '../../src/economy/formulas';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

const LOOP = REALMS.length * 100;

function sim(stage: number, tweak?: (c: ReturnType<typeof cloneConfig>) => void): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 0;
    c.specials.mimicChestChance = 0;
    tweak?.(c);
  });
  const state = createInitialState(1);
  state.stage = stage;
  state.highestStage = stage;
  const g = new GameSimulation({ state, cfg, rng: createRng(9), now: () => Date.parse('2026-06-03T12:00:00Z') });
  g.start();
  return g;
}

function alive(g: GameSimulation) {
  for (let i = 0; i < 200 && g.state.monster?.phase !== 'alive'; i++) g.tick(0.1);
  return g.state.monster!;
}

/** Damage a 1000 hit actually deals (on a monster too tough to die). */
function dealt(g: GameSimulation, crit = false, ally = false): number {
  const m = alive(g);
  m.hp = new Decimal('1e300');
  m.maxHp = new Decimal('1e300');
  let out = 0;
  const off = g.events.on('monsterDamaged', ({ amount }) => (out = amount.toNumber()));
  g.applyDamage(new Decimal(1000), crit, ally);
  off?.();
  return out;
}

/** A stage inside a corrupted realm whose Blight has the given id. */
function stageWith(id: string, tier = 1): number {
  const idx = REALMS.findIndex((_, i) => blightOf(i, tier)?.id === id);
  expect(idx).toBeGreaterThanOrEqual(0);
  return corruptedRealmStart(idx, tier) + 5;
}

describe('Corruption', () => {
  it('starts after the first loop, with a Blight per realm that rotates each tier', () => {
    expect(corruptionTier(1)).toBe(0);
    expect(corruptionTier(LOOP)).toBe(0);
    expect(corruptionTier(LOOP + 1)).toBe(1);
    expect(corruptionTier(2 * LOOP + 1)).toBe(2);
    expect(blightAt(LOOP)).toBeNull();
    expect(blightAt(LOOP + 1)).not.toBeNull();
    // Every Blight shows up somewhere in the first tier, and a realm's Blight changes from tier to tier.
    const tier1 = new Set(REALMS.map((_, i) => blightOf(i, 1)!.id));
    expect(tier1.size).toBe(BLIGHTS.length);
    expect(REALMS.every((_, i) => blightOf(i, 1)!.id !== blightOf(i, 2)!.id)).toBe(true);
    expect(sealMultiplier(0)).toBe(1);
    expect(sealMultiplier(2)).toBeCloseTo(1.21, 10);
    expect(isSealId(sealId(1, 'hollowwood'))).toBe(true);
    expect(isSealId('0:hollowwood')).toBe(false);
    expect(isSealId('1:nowhere')).toBe(false);
  });

  it('leaves the first loop exactly as before', () => {
    const g = sim(1350);
    expect(dealt(g)).toBeCloseTo(1000, 6);
    expect(dealt(g, false, true)).toBeCloseTo(1000, 6);
  });

  it('applies each Blight: tap and companion damage, crits, health, timers and regrowth', () => {
    let g = sim(stageWith('ironhide'));
    expect(dealt(g)).toBeCloseTo(650, 6);
    expect(dealt(g, false, true)).toBeCloseTo(1300, 6);
    g = sim(stageWith('glass'));
    expect(dealt(g, true)).toBeCloseTo(1600, 6);
    expect(dealt(g)).toBeCloseTo(700, 6);

    // Gilded is 50% tougher than the normal stage curve.
    const gilded = sim(stageWith('gilded'));
    const gm = alive(gilded);
    expect(gm.maxHp.div(monsterHp(gm.stage, gilded.cfg)).toNumber()).toBeCloseTo(1.5, 6);

    g = sim(stageWith('regrowth'));
    const m = alive(g);
    m.hp = m.maxHp.mul(0.5);
    g.tick(1);
    expect(m.hp.div(m.maxHp).toNumber()).toBeCloseTo(0.52, 3);

    g = sim(stageWith('hastened-doom'));
    g.state.killsThisStage = g.cfg.stage.monstersPerStage;
    for (let i = 0; i < 300; i++) {
      const mm = alive(g);
      if (mm.isBoss) break;
      g.applyDamage(mm.maxHp.mul(10));
    }
    expect(g.state.boss.active).toBe(true);
    expect(g.state.boss.duration).toBeCloseTo(g.cfg.stage.bossTimerSeconds * 0.65, 6);
  });

  it('makes Elites in an Elite Horde realm', () => {
    const g = sim(stageWith('elite-horde'), (c) => (c.corruption.eliteChance = 1));
    const m = alive(g);
    expect(m.elite).toBe(true);
    expect(m.name.startsWith('Elite ')).toBe(true);
    expect(m.tint).toBeDefined();
  });

  it('earns a Seal and extra crystals from the first corrupted Realm Guardian win per tier, and Seals add damage', () => {
    const start = corruptedRealmStart(0, 1);
    const g = sim(start + 98);
    const seals: string[] = [];
    g.events.on('corruptionSeal', ({ id }) => seals.push(id));
    const beat = () => {
      for (let i = 0; i < 400 && g.state.stage < start + 100; i++) g.applyDamage(alive(g).maxHp.mul(10));
      expect(g.state.stage).toBe(start + 100);
      for (let i = 0; i < 40 && g.state.stage === start + 100; i++) g.applyDamage(alive(g).maxHp.mul(10));
    };
    const crystals = g.state.realmCrystals.toNumber();
    beat();
    expect(seals).toEqual([sealId(1, REALMS[0]!.id)]);
    expect(g.state.corruptionSeals).toEqual([sealId(1, REALMS[0]!.id)]);
    expect(g.state.realmCrystals.toNumber() - crystals).toBeGreaterThanOrEqual(g.cfg.realmGuardian.crystals + g.cfg.corruption.guardianCrystalsPerTier);
    expect(g.sealDamage).toBeCloseTo(g.cfg.corruption.sealDamage, 10);
    // The next realm's Blight still applies; compare a plain (first loop) stage instead.
    const h = sim(1200);
    h.state.corruptionSeals = [sealId(1, 'hollowwood'), sealId(1, 'crystal-expanse')];
    h.invalidate();
    expect(dealt(h)).toBeCloseTo(1000 * 1.21, 6);
  });

  it('counts corrupted kills double in the Bestiary', () => {
    const g = sim(stageWith('gilded'));
    const m = alive(g);
    g.applyDamage(m.maxHp.mul(10));
    expect(g.state.bestiary[m.defId]?.kills).toBe(g.cfg.corruption.bestiaryKills);
  });

  it('keeps Seals through Rebirth and saves them', () => {
    expect(SAVE_VERSION).toBe(45);
    const g = sim(1500);
    g.state.corruptionSeals = [sealId(1, 'hollowwood'), 'junk', sealId(1, 'hollowwood')];
    const back = decodeSave(encodeSave(g.state), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage);
    expect(back.corruptionSeals).toEqual([sealId(1, 'hollowwood')]);
    g.state.corruptionSeals = [sealId(1, 'hollowwood')];
    expect(g.rebirth()).toBe(true);
    expect(g.state.corruptionSeals).toEqual([sealId(1, 'hollowwood')]);
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.corruptionSeals;
    const env = { game: 'tap-guardians', version: 33, savedAt: 1, checksum: checksumOf(data), data };
    expect(decodeSave(JSON.stringify(env), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage).corruptionSeals).toEqual([]);
  });
});
