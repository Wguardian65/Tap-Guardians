import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { VAULT_GUARDIANS } from '../../src/content/characters';
import { RARITY_INDEX, VAULT_RARITY_IDS } from '../../src/content/equipment';
import { VAULT_PACKS, getVaultPack } from '../../src/content/vaultCatalog';
import { VAULT_SETS, getVaultPrize, ownedVaultPrizes } from '../../src/content/vaultPrizes';
import { Decimal } from '../../src/core/bignum';
import { checksumOf, decodeSave, encodeSave, toSaveData } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

function richSim(sigils = 500, seed = 9) {
  const state = createInitialState(1);
  state.highestStage = 40;
  state.stage = 40;
  state.vaultSigils = sigils;
  state.realmCrystals = new Decimal(100_000);
  return makeSim({ state, seed });
}

describe('Relic Vault spins', () => {
  it('offers 1, 3 and 5 spin packs costing 50, 140 and 220 sigils', () => {
    expect(VAULT_PACKS.map((p) => p.spins)).toEqual([1, 3, 5]);
    expect(VAULT_PACKS.map((p) => p.cost)).toEqual([50, 140, 220]);
    expect(getVaultPack(3)?.cost).toBe(140);
  });

  it('wins Vault Guardians above Divine and spends Vault Sigils, never crystals', () => {
    const game = richSim(200);
    const crystals = game.state.realmCrystals;
    const drops = game.buyVaultSpins(3)!;
    expect(drops).toHaveLength(3);
    const refunds = drops.reduce((sum, d) => sum + d.refund, 0);
    expect(game.state.vaultSigils).toBe(200 - 140 + refunds);
    expect(game.state.realmCrystals.eq(crystals)).toBe(true);
    const divine = RARITY_INDEX.get('divine')!;
    const owned = ownedVaultPrizes(game.state.cosmetics);
    for (const drop of drops) {
      const prize = getVaultPrize(drop.id)!;
      expect(prize.kind).toBe(drop.kind);
      expect(drop.rarity).toBeGreaterThan(divine);
      expect(VAULT_RARITY_IDS.some((id) => RARITY_INDEX.get(id) === drop.rarity)).toBe(true);
      expect(owned.has(drop.id)).toBe(true);
      if (drop.kind === 'guardian') expect(game.ownsGuardian(drop.id)).toBe(true);
    }
    expect(game.bonuses.allDamage).toBe(0);
  });

  it('pays sigils back for a prize already owned', () => {
    const game = richSim(100_000, 3);
    const drops = game.buyVaultSpins(5)!;
    for (let i = 0; i < 60; i++) drops.push(...game.buyVaultSpins(5)!);
    const dupes = drops.filter((d) => d.duplicate);
    expect(dupes.length).toBeGreaterThan(0);
    for (const d of dupes) expect(d.refund).toBe(BALANCE.guardians.vaultDuplicateSigils);
    const c = game.state.cosmetics;
    expect(new Set(c.guardians).size).toBe(c.guardians!.length);
    expect(new Set(c.exclusive).size).toBe(c.exclusive!.length);
    expect(new Set(c.owned).size).toBe(c.owned.length);
    expect(c.guardians!.length).toBeLessThanOrEqual(VAULT_GUARDIANS.length);
  });

  it('gives +2.5% all damage for each completed Vault set, capped at +50%', () => {
    const game = richSim(0);
    expect(game.vaultSetBonus()).toEqual({ sets: 0, bonus: 0 });
    const c = game.state.cosmetics;
    const [first, ...rest] = VAULT_SETS;
    c.exclusive = [first!.aura, first!.weapon];
    c.owned.push(first!.trail);
    game.invalidate();
    expect(game.vaultSetBonus().sets).toBe(1);
    expect(game.bonuses.allDamage).toBeCloseTo(0.025, 9);
    for (const set of rest) {
      c.exclusive.push(set.aura, set.weapon);
      c.owned.push(set.trail);
    }
    game.invalidate();
    expect(game.vaultSetBonus()).toEqual({ sets: 20, bonus: 0.5 });
    // A set piece is worn like any cosmetic, and survives a save.
    expect(game.equipExclusiveCosmetic(first!.weapon)).toBe(true);
    expect(game.equipExclusiveCosmetic(first!.aura)).toBe(true);
    const back = decodeSave(encodeSave(game.state), 100, 10);
    expect(back.cosmetics.heldWeapon).toBe(first!.weapon);
    expect(back.cosmetics.guardianAura).toBe(first!.aura);
    expect(back.cosmetics.owned).toContain(first!.trail);
  });

  it('keeps the guarantee counter through a save and starts old saves at zero', () => {
    const state = createInitialState(1);
    state.vaultPity = 13;
    expect(decodeSave(encodeSave(state), 100, 10).vaultPity).toBe(13);
    const data = toSaveData(createInitialState(1)) as unknown as Record<string, unknown>;
    delete data.vaultPity;
    const v41 = JSON.stringify({ game: 'tap-guardians', version: 41, savedAt: 1, checksum: checksumOf(data), data });
    expect(decodeSave(v41, 100, 10).vaultPity).toBe(0);
  });

  it('refuses spins without sigils, however many crystals the player has', () => {
    const poor = richSim(10);
    expect(poor.vaultPackLockReason(1)).toMatch(/Vault Sigils/);
    expect(poor.buyVaultSpins(1)).toBeNull();
  });

  it('gives a new game no sigils, keeps them through a save and loads older saves with none', () => {
    expect(createInitialState(1).vaultSigils).toBe(0);
    const state = createInitialState(1);
    state.vaultSigils = 77;
    expect(decodeSave(encodeSave(state), 100, 10).vaultSigils).toBe(77);
    const data = toSaveData(createInitialState(1)) as unknown as Record<string, unknown>;
    delete data.vaultSigils;
    const v21 = JSON.stringify({ game: 'tap-guardians', version: 21, savedAt: 1, checksum: checksumOf(data), data });
    expect(decodeSave(v21, 100, 10).vaultSigils).toBe(0);
  });

  it('nothing in normal play awards sigils', () => {
    const game = makeSim({ seed: 4 });
    for (let i = 0; i < 2000; i++) {
      game.tick(0.06);
      game.tap();
    }
    expect(game.state.vaultSigils).toBe(0);
  });
});
