import { describe, expect, it } from 'vitest';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type Item } from '../../src/simulation/state';
import { bestUpgrades, isUpgrade, itemScore } from '../../src/systems/equipment';

function sim(): GameSimulation {
  return new GameSimulation({ state: createInitialState(1) });
}

describe('opening all chests and equipping upgrades', () => {
  it('openAllChests opens every tier the keys allow and emits one reveal', () => {
    const g = sim();
    g.state.keys = [7, 5, 0, 12, 0];
    const reveals: { tier: number; count: number }[][] = [];
    g.events.on('chestOpened', ({ opened }) => reveals.push(opened ?? []));
    const items = g.openAllChests();
    expect(items.length).toBe(2 + 1 + 1);
    expect(g.state.keys).toEqual([1, 0, 0, 0, 0]);
    expect(reveals).toHaveLength(1);
    expect(reveals[0].map((o) => o.tier)).toEqual([3, 1, 0]);
  });

  it('openAllChests does nothing without keys', () => {
    const g = sim();
    g.state.keys = [2, 0, 0, 0, 0];
    expect(g.openAllChests()).toEqual([]);
  });

  it('bestUpgrades picks the strongest pack item per slot that beats what is worn', () => {
    const g = sim();
    g.state.keys = [60, 0, 0, 0, 0];
    g.openChest(0, 20);
    const picks = bestUpgrades(g.state.inventory, g.state.equipped);
    const slots = new Set(picks.map((i) => i.slot));
    expect(slots.size).toBe(picks.length);
    for (const pick of picks) {
      const rivals = g.state.inventory.filter((i: Item) => i.slot === pick.slot);
      expect(Math.max(...rivals.map(itemScore))).toBe(itemScore(pick));
    }
    for (const pick of picks) expect(g.equipItem(pick.uid)).toBe(true);
    expect(bestUpgrades(g.state.inventory, g.state.equipped)).toEqual([]);
    for (const item of g.state.inventory) expect(isUpgrade(item, g.state.equipped[item.slot])).toBe(false);
  });
});
