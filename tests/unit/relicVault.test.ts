import { describe, expect, it } from 'vitest';
import { ITEM_BASES, RARITY_INDEX, SETS, vaultSets } from '../../src/content/equipment';
import { SET_PALETTES, getGearLook } from '../../src/content/gearLooks';
import { createRng } from '../../src/core/rng';
import { createItem } from '../../src/systems/equipment';

describe('Relic Vault sets', () => {
  it('defines sixteen full five-piece vault sets with looks and palettes', () => {
    const vault = vaultSets();
    expect(vault).toHaveLength(16);
    for (const set of vault) {
      expect(set.vault).toBe(true);
      expect(set.slots).toEqual(['weapon', 'helmet', 'armor', 'aura', 'attackEffect']);
      expect(set.bonuses.length).toBeGreaterThanOrEqual(2);
      expect(SET_PALETTES[set.id], set.id).toBeTruthy();
      const pieces = ITEM_BASES.filter((b) => b.setId === set.id);
      expect(pieces).toHaveLength(5);
      for (const slot of set.slots) {
        const piece = pieces.find((p) => p.slot === slot);
        expect(piece, `${set.id}/${slot}`).toBeTruthy();
        expect(piece!.lootbox).toBe(true);
        expect(getGearLook(piece!.id)?.slot).toBe(slot);
      }
    }
  });

  it('never rolls vault pieces from the normal loot pool', () => {
    const rng = createRng(42);
    for (let i = 0; i < 400; i++) {
      const item = createItem({ uid: i + 1, stage: 40 }, rng);
      const base = ITEM_BASES.find((b) => b.id === item.baseId)!;
      expect(base.lootbox).toBeFalsy();
      expect(base.reward).toBeFalsy();
    }
  });

  it('can still create a vault piece when baseId is forced (future Relic Chest)', () => {
    const divine = RARITY_INDEX.get('divine')!;
    const item = createItem({ uid: 1, stage: 50, baseId: 'eclipse-brand', rarity: divine }, createRng(1));
    expect(item.baseId).toBe('eclipse-brand');
    expect(item.setId).toBe('hollow-sun');
    expect(item.rarity).toBe(divine);
    expect(SETS.find((s) => s.id === 'hollow-sun')?.vault).toBe(true);
  });
});
