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

  it('unlocks cosmetic looks above Divine and spends crystals', () => {
    const game = richSim(200);
    const before = game.state.realmCrystals;
    const drops = game.buyVaultSpins(3);
    expect(drops).toHaveLength(3);
    expect(game.state.realmCrystals.lte(before.sub(120 - 3))).toBe(true);
    expect(game.state.realmCrystals.gte(before.sub(120))).toBe(true);
    const divine = RARITY_INDEX.get('divine')!;
    for (const drop of drops!) {
      expect(drop.rarity).toBeGreaterThan(divine);
      expect(VAULT_RARITY_IDS.some((id) => RARITY_INDEX.get(id) === drop.rarity)).toBe(true);
      expect(game.state.cosmetics.vaultLooks).toContain(drop.baseId);
    }
    expect(game.state.inventory.some((i) => drops!.some((d) => d.baseId === i.baseId))).toBe(false);
  });

  it('refuses spins without crystals', () => {
    const poor = richSim(10);
    expect(poor.vaultPackLockReason(1)).toMatch(/crystals/i);
    expect(poor.buyVaultSpins(1)).toBeNull();
  });

  it('lets a look be worn over a gear slot without granting power', () => {
    const game = richSim(200);
    const drops = game.buyVaultSpins(1);
    expect(drops).toHaveLength(1);
    const drop = drops![0]!;
    expect(game.setSlotLook(drop.slot, drop.baseId)).toBe(true);
    expect(game.state.cosmetics.slotLooks?.[drop.slot]).toBe(drop.baseId);
    expect(game.bonuses.allDamage).toBe(0);
  });
});
