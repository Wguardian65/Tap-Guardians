import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { getCharacter, VAULT_GUARDIANS } from '../../src/content/characters';
import { RARITY_INDEX, VAULT_RARITY_IDS } from '../../src/content/equipment';
import { VAULT_PACKS, getVaultPack } from '../../src/content/vaultCatalog';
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
  it('offers 1, 3 and 5 spin packs with crystal costs', () => {
    expect(VAULT_PACKS.map((p) => p.spins)).toEqual([1, 3, 5]);
    expect(getVaultPack(3)?.cost).toBe(120);
  });

  it('wins Vault Guardians above Divine and spends Vault Sigils, never crystals', () => {
    const game = richSim(200);
    const crystals = game.state.realmCrystals;
    const drops = game.buyVaultSpins(3)!;
    expect(drops).toHaveLength(3);
    const refunds = drops.reduce((sum, d) => sum + d.refund, 0);
    expect(game.state.vaultSigils).toBe(200 - 120 + refunds);
    expect(game.state.realmCrystals.eq(crystals)).toBe(true);
    const divine = RARITY_INDEX.get('divine')!;
    for (const drop of drops) {
      const def = getCharacter(drop.guardianId)!;
      expect(def.unlock.kind).toBe('vault');
      expect(drop.rarity).toBeGreaterThan(divine);
      expect(VAULT_RARITY_IDS.some((id) => RARITY_INDEX.get(id) === drop.rarity)).toBe(true);
      expect(game.ownsGuardian(drop.guardianId)).toBe(true);
    }
    expect(game.bonuses.allDamage).toBe(0);
  });

  it('pays sigils back for a Guardian already owned', () => {
    const game = richSim(100_000, 3);
    const drops = game.buyVaultSpins(5)!;
    for (let i = 0; i < 30; i++) drops.push(...game.buyVaultSpins(5)!);
    const dupes = drops.filter((d) => d.duplicate);
    expect(dupes.length).toBeGreaterThan(0);
    for (const d of dupes) expect(d.refund).toBe(BALANCE.guardians.vaultDuplicateSigils);
    expect(new Set(game.state.cosmetics.guardians).size).toBe(game.state.cosmetics.guardians!.length);
    expect(game.state.cosmetics.guardians!.length).toBeLessThanOrEqual(VAULT_GUARDIANS.length);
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
