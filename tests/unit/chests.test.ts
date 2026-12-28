import { describe, expect, it } from 'vitest';
import { CHEST_TIERS } from '../../src/content/chests';
import { RANDOM_SPECIAL_KINDS, SPECIAL_KINDS } from '../../src/content/specials';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { rollChestRarity, rollKeyTier } from '../../src/systems/equipment';
import { cloneConfig, killCurrent, makeSim } from './helpers';

const noSpecials = (c: ReturnType<typeof cloneConfig>) => {
  c.specials.spawnChance = 0;
  c.specials.mimicChestChance = 0;
};

describe('key drops', () => {
  it('drops keys instead of equipment when a regular monster dies', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => { noSpecials(c); c.keys.regularChance = 1; }) });
    killCurrent(sim);
    expect(sim.state.keys.reduce((a, b) => a + b, 0)).toBe(1);
    expect(sim.state.inventory).toHaveLength(0);
  });

  it('never drops equipment directly from monsters', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => { noSpecials(c); c.keys.regularChance = 0.5; c.monster.baseHp = 1; }) });
    for (let i = 0; i < 60; i++) killCurrent(sim);
    expect(sim.state.inventory).toHaveLength(0);
    expect(sim.state.stats.itemsFound).toBe(0);
  });

  it('only drops keys of at least the requested tier', () => {
    const rng = createRng(7);
    for (let i = 0; i < 300; i++) expect(rollKeyTier(rng, 2)).toBeGreaterThanOrEqual(2);
  });

  it('makes higher key tiers much rarer', () => {
    const weights = CHEST_TIERS.map((t) => t.keyWeight);
    for (let i = 1; i < weights.length; i++) expect(weights[i]).toBeLessThan(weights[i - 1]);
    expect(weights[weights.length - 1] / weights.reduce((a, b) => a + b, 0)).toBeLessThan(0.005);
  });
});

describe('opening chests', () => {
  it('spends the required keys and adds one item per chest', () => {
    const sim = makeSim();
    const def = CHEST_TIERS[0];
    sim.state.keys[0] = def.keysRequired * 2 + 1;
    const items = sim.openChest(0, 5);
    expect(items).toHaveLength(2);
    expect(sim.state.keys[0]).toBe(1);
    expect(sim.state.inventory).toHaveLength(2);
    expect(sim.state.stats.chestsOpened).toBe(2);
  });

  it('does nothing without enough keys', () => {
    const sim = makeSim();
    sim.state.keys[1] = CHEST_TIERS[1].keysRequired - 1;
    expect(sim.openChest(1)).toEqual([]);
    expect(sim.state.keys[1]).toBe(CHEST_TIERS[1].keysRequired - 1);
  });

  it('stops when the pack is full', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.equipment.inventoryCap = 2)) });
    sim.state.keys[0] = 100;
    expect(sim.openChest(0, 10)).toHaveLength(2);
    expect(sim.openChest(0, 1)).toEqual([]);
  });

  it('never rolls a rarity that a chest tier excludes, and top chests beat the lowest', () => {
    const rng = createRng(3);
    const best = (tier: number) => {
      let top = 0;
      let min = 99;
      for (let i = 0; i < 4000; i++) {
        const r = rollChestRarity(rng, CHEST_TIERS[tier]);
        top = Math.max(top, r);
        min = Math.min(min, r);
      }
      return { top, min };
    };
    expect(best(0).top).toBeLessThan(6);
    expect(best(2).min).toBeGreaterThanOrEqual(1);
    expect(best(4).min).toBeGreaterThanOrEqual(3);
    expect(best(4).top).toBeGreaterThan(best(0).top);
  });

  it('keeps divine very unlikely even in the best chest, and vault rarities impossible', () => {
    const t = CHEST_TIERS[CHEST_TIERS.length - 1];
    const total = t.rarityWeights.reduce((a, b) => a + b, 0);
    const divineIndex = 6;
    expect(t.rarityWeights[divineIndex] / total).toBeLessThan(0.03);
    expect(t.rarityWeights.slice(divineIndex + 1).every((w) => w === 0)).toBe(true);
  });

  it('loses keys in a Rebirth', () => {
    const sim = makeSim();
    sim.state.keys[2] = 9;
    sim.state.highestStage = 150;
    sim.state.stage = 150;
    expect(sim.rebirth()).toBe(true);
    expect(sim.state.keys).toEqual(CHEST_TIERS.map(() => 0));
  });
});

describe('Mimic Chest', () => {
  it('is a special that the ordinary special roll never picks', () => {
    expect(SPECIAL_KINDS).toContain('mimicChest');
    expect(RANDOM_SPECIAL_KINDS).not.toContain('mimicChest');
  });

  it('can spawn and pays far more gold than a normal monster', () => {
    const normal = makeSim({ cfg: cloneConfig(noSpecials) });
    const mimic = makeSim({ cfg: cloneConfig((c) => { c.specials.spawnChance = 0; c.specials.mimicChestChance = 1; }) });
    expect(mimic.state.monster?.special).toBe('mimicChest');
    expect(mimic.state.monster!.goldReward.div(normal.state.monster!.goldReward).toNumber()).toBe(mimic.cfg.specials.mimicChestGoldMultiplier);
    killCurrent(mimic);
    expect(mimic.state.specialsSeen).toContain('mimicChest');
  });
});

describe('save format v8', () => {
  it('round-trips keys and chests opened', () => {
    const state = createInitialState(1);
    state.keys = [4, 3, 2, 1, 0];
    state.stats.chestsOpened = 6;
    const restored = decodeSave(encodeSave(state), 1_000_000, 10);
    expect(restored.keys).toEqual([4, 3, 2, 1, 0]);
    expect(restored.stats.chestsOpened).toBe(6);
    expect(SAVE_VERSION).toBe(45);
  });

  it('migrates a v7 save with an empty key ring', () => {
    const env = JSON.parse(encodeSave(createInitialState(1))) as { game: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data };
    delete legacy.keys;
    legacy.stats = { ...(legacy.stats as Record<string, unknown>) };
    delete (legacy.stats as Record<string, unknown>).chestsOpened;
    const v7 = { game: env.game, version: 7, savedAt: 1, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v7), 1_000_000, 10);
    expect(restored.keys).toEqual(CHEST_TIERS.map(() => 0));
    expect(restored.stats.chestsOpened).toBe(0);
  });
});
