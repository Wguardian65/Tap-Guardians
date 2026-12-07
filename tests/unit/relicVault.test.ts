import { describe, expect, it } from 'vitest';
import { ITEM_BASES, RARITY_INDEX, VAULT_RARITY_IDS, vaultSets } from '../../src/content/equipment';
import { SET_PALETTES, getGearLook } from '../../src/content/gearLooks';
import { VAULT_SET_SPECS, vaultSetsForRarity } from '../../src/content/vaultCatalog';
import { createRng } from '../../src/core/rng';
import { createItem } from '../../src/systems/equipment';

describe('Relic Vault sets', () => {
  it('defines twenty full five-piece vault sets with looks and palettes', () => {
    const vault = vaultSets();
    expect(vault).toHaveLength(20);
    expect(VAULT_SET_SPECS).toHaveLength(20);
    for (const set of vault) {
      expect(set.vault).toBe(true);
      expect(VAULT_RARITY_IDS.includes(set.vaultRarity!)).toBe(true);
      expect(set.slots).toEqual(['weapon', 'helmet', 'armor', 'aura', 'attackEffect']);
      expect(set.bonuses.length).toBe(0);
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

  it('assigns exactly five sets to each rarity above Divine', () => {
    for (const rarity of VAULT_RARITY_IDS) {
      expect(vaultSetsForRarity(rarity), rarity).toHaveLength(5);
    }
  });

  it('never rolls vault pieces from the normal loot pool', () => {
    const rng = createRng(42);
    for (let i = 0; i < 400; i++) {
      const item = createItem({ uid: i + 1, stage: 40 }, rng);
      const base = ITEM_BASES.find((b) => b.id === item.baseId)!;
      expect(base.lootbox).toBeFalsy();
      expect(base.reward).toBeFalsy();
      expect(item.rarity).toBeLessThan(RARITY_INDEX.get('ascendant')!);
    }
  });

  it('can create a vault piece at its assigned ultra rarity with zero combat stats', () => {
    const rarity = RARITY_INDEX.get('primordial')!;
    const item = createItem({ uid: 1, stage: 50, baseId: 'eclipse-brand', rarity }, createRng(1));
    expect(item.baseId).toBe('eclipse-brand');
    expect(item.setId).toBe('hollow-sun');
    expect(item.rarity).toBe(rarity);
    expect(item.rarity).toBeGreaterThan(RARITY_INDEX.get('divine')!);
    expect(item.primary.value).toBe(0);
    expect(item.secondaries).toEqual([]);
  });
});
