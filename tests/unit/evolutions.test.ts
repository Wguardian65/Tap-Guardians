import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { EVOLUTION_TIERS, EVOLVED_FORMS, evolvedForm } from '../../src/content/evolutions';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { companionDps, companionPassive } from '../../src/systems/companions';
import { cloneConfig } from './helpers';

const KAEL = COMPANIONS[0];

function sim(): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 0;
  });
  const g = new GameSimulation({ state: createInitialState(1), cfg, rng: createRng(9), now: () => Date.parse('2026-06-03T12:00:00Z') });
  g.start();
  return g;
}

describe('Companion Evolutions', () => {
  it('gives every companion two named evolved forms', () => {
    for (const def of COMPANIONS) {
      expect(EVOLVED_FORMS[def.id], def.id).toHaveLength(2);
      expect(evolvedForm(def.id, 2)?.name).toBeTruthy();
      expect(evolvedForm(def.id, 3)?.name).toBeTruthy();
      expect(evolvedForm(def.id, 1)).toBeNull();
    }
    expect(EVOLUTION_TIERS.map((t) => t.tier)).toEqual([2, 3]);
    expect(EVOLUTION_TIERS[1].level).toBeGreaterThan(EVOLUTION_TIERS[0].level);
    expect(EVOLUTION_TIERS[1].damage).toBeGreaterThan(EVOLUTION_TIERS[0].damage);
  });

  it('needs the level and the gold, then multiplies damage and strengthens the passive', () => {
    const g = sim();
    const [awakened, transcendent] = EVOLUTION_TIERS;
    g.state.companions[KAEL.id] = awakened.level - 1;
    g.state.gold = new Decimal('1e300');
    g.state.evolutionEssence = 1000;
    g.invalidate();
    expect(g.evolutionLockReason(KAEL.id)).toBe(`Reach level ${awakened.level}`);
    g.state.companions[KAEL.id] = awakened.level;
    g.state.evolutionEssence = awakened.essence - 1;
    expect(g.evolutionLockReason(KAEL.id)).toBe(`Needs ${awakened.essence} Evolution Essence`);
    g.state.evolutionEssence = awakened.essence;
    g.state.gold = new Decimal(0);
    expect(g.evolutionLockReason(KAEL.id)).toBe('Not enough gold');
    const price = g.evolutionPrice(KAEL.id);
    g.state.gold = price;
    g.invalidate();
    const before = g.companionDps(KAEL.id);
    const tapBefore = g.bonuses.tapDamage;
    expect(g.evolveCompanion(KAEL.id)).toBe(true);
    expect(g.state.gold.eq(0)).toBe(true);
    expect(g.state.evolutionEssence).toBe(0);
    expect(g.evolutionOf(KAEL.id)).toBe(2);
    expect(g.companionDps(KAEL.id).div(before).toNumber()).toBeCloseTo(awakened.damage, 5);
    expect(g.bonuses.tapDamage).toBeGreaterThan(tapBefore);
    expect(g.state.titles).toContain('awakener');
    // The second evolution needs the higher level.
    g.state.gold = new Decimal('1e300');
    g.state.evolutionEssence = 1000;
    expect(g.evolutionLockReason(KAEL.id)).toBe(`Reach level ${transcendent.level}`);
    g.state.companions[KAEL.id] = transcendent.level;
    expect(g.evolveCompanion(KAEL.id)).toBe(true);
    expect(g.evolutionOf(KAEL.id)).toBe(3);
    expect(g.evolutionLockReason(KAEL.id)).toBe('Fully evolved');
  });

  it('keeps evolutions through Rebirth, and the perk works from level 1', () => {
    const g = sim();
    g.state.evolutions[KAEL.id] = 2;
    g.state.stage = 101;
    g.state.highestStage = 101;
    g.state.killsThisStage = 0;
    expect(g.rebirth()).toBe(true);
    expect(g.state.evolutions[KAEL.id]).toBe(2);
    expect(companionPassive(KAEL, 1, 2).value).toBeGreaterThan(companionPassive(KAEL, 1, 1).value);
    expect(companionPassive(KAEL, 0, 3).value).toBe(0);
    expect(companionDps(KAEL, 10, undefined, 3).div(companionDps(KAEL, 10)).toNumber()).toBeCloseTo(EVOLUTION_TIERS[1].damage, 5);
  });

  it('earns Soulforged when all twelve are Transcendent', () => {
    const g = sim();
    for (const def of COMPANIONS) {
      g.state.evolutions[def.id] = 3;
      g.state.companions[def.id] = 2000;
    }
    delete g.state.evolutions[KAEL.id];
    g.state.evolutions[KAEL.id] = 2;
    g.state.gold = new Decimal('1e300');
    g.state.evolutionEssence = 1000;
    expect(g.evolveCompanion(KAEL.id)).toBe(true);
    expect(g.state.titles).toContain('soulforged');
  });

  it('saves evolutions and migrates version 30 saves', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(32);
    const g = sim();
    g.state.evolutions = { [KAEL.id]: 3, 'lyra-moonweaver': 2, nobody: 3, 'thorne-iron-sentinel': 7 };
    const back = decodeSave(encodeSave(g.state), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage);
    expect(back.evolutions).toEqual({ [KAEL.id]: 3, 'lyra-moonweaver': 2 });
    g.state.evolutionEssence = 57;
    expect(decodeSave(encodeSave(g.state), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage).evolutionEssence).toBe(57);
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.evolutions;
    const env = { game: 'tap-guardians', version: 30, savedAt: 1, checksum: checksumOf(data), data };
    expect(decodeSave(JSON.stringify(env), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage).evolutions).toEqual({});
  });

  it('Evolution Essence comes from the better chests', () => {
    const g = sim();
    g.state.keys[3] = 50;
    let reported = -1;
    g.events.on('chestOpened', ({ essence }) => (reported = essence ?? -1));
    g.openChest(3, 1);
    expect(g.state.evolutionEssence).toBe(g.cfg.essence.perChest[3]);
    expect(reported).toBe(g.cfg.essence.perChest[3]);
  });

  it('caps the Essence bosses and chests give in one day', () => {
    const g = sim();
    g.state.keys[4] = 10_000;
    g.state.inventory = [];
    for (let i = 0; i < 40; i++) {
      g.openChest(4, 1);
      g.state.inventory = [];
    }
    expect(g.state.evolutionEssence).toBe(g.cfg.essence.dailyCap);
  });
});
