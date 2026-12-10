import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type Item } from '../../src/simulation/state';
import { checksumOf, decodeSave, encodeSave, migrate, SAVE_VERSION, toSaveData } from '../../src/persistence/saveFormat';
import { codexBases, codexProgress, itemScore, salvageDust, upgradeCost } from '../../src/systems/equipment';

function sim(): GameSimulation {
  const g = new GameSimulation({ state: createInitialState(1) });
  g.state.highestStage = 40;
  return g;
}

function fill(g: GameSimulation, n: number): Item[] {
  g.state.keys[0] = n * 3;
  return g.openChest(0, n);
}

describe('salvage and Gear Dust', () => {
  it('salvaging gives Dust by rarity and removes the item', () => {
    const g = sim();
    const [item] = fill(g, 1);
    const dust = g.salvageItem(item.uid);
    expect(dust).toBe(BALANCE.gear.salvageDust[item.rarity]);
    expect(g.state.gearDust).toBe(dust);
    expect(g.state.inventory).toHaveLength(0);
  });

  it('locked items and loadout pieces survive bulk salvage', () => {
    const g = sim();
    const items = fill(g, 6);
    items[0].locked = true;
    g.equipItem(items[1].uid);
    g.saveLoadout(0);
    g.unequipSlot(items[1].slot);
    const { count } = g.salvageUnlocked(10);
    expect(count).toBe(4);
    expect(g.state.inventory.map((i) => i.uid).sort()).toEqual([items[0].uid, items[1].uid].sort());
  });
});

describe('upgrades', () => {
  it('costs Dust, raises every stat linearly and stops at the cap', () => {
    const g = sim();
    const [item] = fill(g, 1);
    const before = item.primary.value;
    g.state.gearDust = 1_000_000;
    expect(g.upgradeItem(item.uid)).toBe(true);
    expect(item.plus).toBe(1);
    expect(item.primary.value).toBeCloseTo(before * (1 + BALANCE.gear.upgradeStep));
    for (let i = 1; i < BALANCE.gear.upgradeMax; i++) g.upgradeItem(item.uid);
    expect(item.plus).toBe(BALANCE.gear.upgradeMax);
    expect(item.primary.value).toBeCloseTo(before * (1 + BALANCE.gear.upgradeStep * BALANCE.gear.upgradeMax));
    expect(upgradeCost(item)).toBeNull();
    expect(g.upgradeItem(item.uid)).toBe(false);
  });

  it('refuses without enough Dust and refunds part of it on salvage', () => {
    const g = sim();
    const [item] = fill(g, 1);
    expect(g.upgradeItem(item.uid)).toBe(false);
    g.state.gearDust = upgradeCost(item)!;
    expect(g.upgradeItem(item.uid)).toBe(true);
    expect(g.state.gearDust).toBe(0);
    expect(salvageDust(item)).toBeGreaterThan(BALANCE.gear.salvageDust[item.rarity]);
  });
});

describe('auto-salvage', () => {
  it('makes room for chests when the pack is full', () => {
    const g = sim();
    const cap = g.cfg.equipment.inventoryCap;
    fill(g, cap);
    expect(g.state.inventory).toHaveLength(cap);
    g.state.keys[0] = 6;
    expect(g.openChest(0, 2)).toHaveLength(0);
    g.state.keys[0] = 6;
    g.setAutoSalvage({ enabled: true, maxRarity: 3 });
    const events: number[] = [];
    g.events.on('autoSalvaged', ({ count }) => events.push(count));
    expect(g.openChest(0, 2)).toHaveLength(2);
    expect(events).toEqual([2]);
    expect(g.state.inventory).toHaveLength(cap);
    expect(g.state.gearDust).toBeGreaterThan(0);
  });
});

describe('chest pity', () => {
  it('forces the guaranteed rarity after a run of misses', () => {
    const g = sim();
    const pity = BALANCE.gear.pity[0];
    g.state.chestPity[0] = pity.after - 1;
    // A forced roll: even with an rng that always rolls the most common result the next chest hits the target.
    (g as unknown as { rng: () => number }).rng = () => 0;
    const [item] = fill(g, 1);
    expect(item.rarity).toBeGreaterThanOrEqual(pity.rarity);
    expect(g.state.chestPity[0]).toBe(0);
  });
});

describe('codex, new marks and loadouts', () => {
  it('records finds, marks them new and pays milestones once', () => {
    const g = sim();
    const items = fill(g, 3);
    for (const item of items) {
      expect(item.fresh).toBe(true);
      expect(g.state.codex[item.baseId] & (1 << item.rarity)).toBeTruthy();
    }
    g.markSeen();
    expect(g.state.inventory.some((i) => i.fresh)).toBe(false);
    expect(g.claimCodexMilestone(0)).toBe(false);
    for (const base of codexBases()) g.state.codex[base.id] = 0b1111111;
    const before = g.state.keys[BALANCE.gear.codexMilestones[0].tier];
    expect(g.claimCodexMilestone(0)).toBe(true);
    expect(g.claimCodexMilestone(0)).toBe(false);
    expect(g.state.keys[BALANCE.gear.codexMilestones[0].tier]).toBeGreaterThan(before);
  });

  it('a saved loadout can be put back on', () => {
    const g = sim();
    const items = fill(g, 12);
    const weapon = items.filter((i) => i.slot === 'weapon').sort((a, b) => itemScore(b) - itemScore(a));
    if (weapon.length < 2) return;
    g.equipItem(weapon[0].uid);
    g.saveLoadout(1);
    g.equipItem(weapon[1].uid);
    expect(g.state.equipped.weapon?.uid).toBe(weapon[1].uid);
    expect(g.equipLoadout(1)).toBeGreaterThanOrEqual(1);
    expect(g.state.equipped.weapon?.uid).toBe(weapon[0].uid);
  });
});

describe('save format v23', () => {
  it('round-trips the new gear fields', () => {
    const g = sim();
    const [item] = fill(g, 1);
    g.state.gearDust = 500;
    g.upgradeItem(item.uid);
    g.equipItem(item.uid);
    g.saveLoadout(2);
    g.setAutoSalvage({ enabled: true, maxRarity: 2 });
    g.state.chestPity[3] = 7;
    const back = decodeSave(encodeSave(g.state), 1_000_000, 10);
    expect(back.gearDust).toBe(g.state.gearDust);
    expect(back.equipped[item.slot]?.plus).toBe(1);
    expect(back.loadouts[2]?.uids[item.slot]).toBe(item.uid);
    expect(back.autoSalvage).toEqual({ enabled: true, maxRarity: 2 });
    expect(back.chestPity[3]).toBe(7);
    expect(back.codex).toEqual(g.state.codex);
  });

  it('migrates a v22 save and seeds the Codex from owned gear', () => {
    const g = sim();
    const items = fill(g, 2);
    const data = toSaveData(g.state) as unknown as Record<string, unknown>;
    for (const key of ['gearDust', 'chestPity', 'codex', 'codexClaimed', 'loadouts', 'autoSalvage']) delete data[key];
    const out = migrate(data, 22, SAVE_VERSION);
    expect(out.gearDust).toBe(0);
    expect(Object.keys(out.codex as object).sort()).toEqual([...new Set(items.map((i) => i.baseId))].sort());
  });

  it('v24 turns a best-rarity Codex into rarity masks and adds owned gear', () => {
    const g = sim();
    const items = fill(g, 3);
    const data = toSaveData(g.state) as unknown as Record<string, unknown>;
    data.codex = { greatsword: 3 };
    data.codexClaimed = [0, 1];
    const out = migrate(data, 23, SAVE_VERSION) as { codex: Record<string, number>; codexClaimed: number[] };
    expect(out.codex.greatsword & 0b1000).toBeTruthy();
    for (const item of items) expect(out.codex[item.baseId] & (1 << item.rarity)).toBeTruthy();
    expect(out.codexClaimed).toEqual([]);
  });

  it('the Codex counts every rarity: a full set of entries reaches 100%', () => {
    const g = sim();
    expect(codexProgress(g.state.codex).found).toBe(0);
    for (const base of codexBases()) g.state.codex[base.id] = 0b1111111;
    const { found, total } = codexProgress(g.state.codex);
    expect(found).toBe(total);
    expect(total).toBeGreaterThan(codexBases().length * 5);
  });

  it('loads a v24-stamped save that is missing gear fields (bad cloud rows)', () => {
    const g = sim();
    g.state.highestStage = 904;
    g.state.stage = 895;
    g.state.rebirths = 2;
    const env = JSON.parse(encodeSave(g.state)) as { checksum: string; data: Record<string, unknown>; version: number };
    for (const key of ['gearDust', 'chestPity', 'codex', 'codexClaimed', 'loadouts', 'autoSalvage', 'riftProfile']) {
      delete env.data[key];
    }
    env.version = 24;
    env.checksum = checksumOf(env.data);
    const restored = decodeSave(JSON.stringify(env), 1_000_000, 10);
    expect(restored.highestStage).toBe(904);
    expect(restored.gearDust).toBe(0);
    expect(restored.riftProfile).toBeTruthy();
  });
});
