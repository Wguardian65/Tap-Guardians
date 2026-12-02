import { describe, expect, it } from 'vitest';
import { RARITY_INDEX, VAULT_RARITY_IDS } from '../../src/content/equipment';
import { VAULT_PACKS, VAULT_SET_SPECS, getVaultPack } from '../../src/content/vaultCatalog';
import { Decimal } from '../../src/core/bignum';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

function richSim(crystals = 500) {
  const state = createInitialState(1);
  state.highestStage = 40;
  state.stage = 40;
  state.realmCrystals = new Decimal(crystals);
  return makeSim({ state, seed: 9 });
}

describe('Relic Vault spins', () => {
  it('offers 1, 3 and 5 spin packs with crystal costs', () => {
    expect(VAULT_PACKS.map((p) => p.spins)).toEqual([1, 3, 5]);
    expect(getVaultPack(3)?.cost).toBe(120);
    expect(VAULT_SET_SPECS).toHaveLength(20);
  });

  it('grants locked pieces above Divine and spends crystals', () => {
    const game = richSim(200);
    const before = game.state.realmCrystals;
    const items = game.buyVaultSpins(3);
    expect(items).toHaveLength(3);
    expect(game.state.realmCrystals.eq(before.sub(120))).toBe(true);
    const divine = RARITY_INDEX.get('divine')!;
    for (const item of items!) {
      expect(item.rarity).toBeGreaterThan(divine);
      expect(VAULT_RARITY_IDS.some((id) => RARITY_INDEX.get(id) === item.rarity)).toBe(true);
      expect(item.locked).toBe(true);
      expect(game.state.inventory.some((i) => i.uid === item.uid)).toBe(true);
    }
  });

  it('refuses spins without crystals or inventory room', () => {
    const poor = richSim(10);
    expect(poor.vaultPackLockReason(1)).toMatch(/crystals/i);
    expect(poor.buyVaultSpins(1)).toBeNull();

    const full = richSim(500);
    const cap = full.cfg.equipment.inventoryCap;
    while (full.state.inventory.length < cap) {
      full.state.inventory.push({
        uid: full.state.nextItemUid++,
        baseId: 'greatsword',
        slot: 'weapon',
        rarity: 0,
        level: 1,
        primary: { stat: 'tapDamage', value: 1 },
        secondaries: [],
        setId: null,
        locked: false,
      });
    }
    expect(full.vaultPackLockReason(1)).toMatch(/inventory/i);
    expect(full.buyVaultSpins(1)).toBeNull();
  });
});
