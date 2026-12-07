import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { createInitialState } from '../../src/simulation/state';
import { sanitizeVaultCosmetics } from '../../src/persistence/saveFormat';
import { makeSim } from './helpers';

describe('Vault cosmetics sanitize', () => {
  it('strips leftover Vault gear into looks and clears combat slots', () => {
    const state = createInitialState(1);
    state.inventory = [
      {
        uid: 1,
        baseId: 'eclipse-brand',
        slot: 'weapon',
        rarity: 8,
        level: 40,
        primary: { stat: 'tapDamage', value: 99 },
        secondaries: [{ stat: 'allDamage', value: 0.5 }],
        setId: 'hollow-sun',
        locked: true,
      },
    ];
    state.equipped.armor = {
      uid: 2,
      baseId: 'umbra-plate',
      slot: 'armor',
      rarity: 8,
      level: 40,
      primary: { stat: 'allDamage', value: 12 },
      secondaries: [],
      setId: 'hollow-sun',
      locked: true,
    };
    sanitizeVaultCosmetics(state);
    expect(state.inventory).toEqual([]);
    expect(state.equipped.armor).toBeUndefined();
    expect(state.cosmetics.vaultLooks).toEqual(expect.arrayContaining(['eclipse-brand', 'umbra-plate']));
  });

  it('does not let Vault looks add combat power when worn over normal gear', () => {
    const sim = makeSim();
    sim.state.realmCrystals = new Decimal(500);
    const drops = sim.buyVaultSpins(1)!;
    const drop = drops[0]!;
    sim.state.equipped.weapon = {
      uid: 9,
      baseId: 'greatsword',
      slot: 'weapon',
      rarity: 1,
      level: 10,
      primary: { stat: 'tapDamage', value: 2 },
      secondaries: [],
      setId: null,
      locked: false,
    };
    sim.invalidate();
    const before = sim.bonuses.tapDamage;
    expect(sim.setSlotLook(drop.slot, drop.baseId)).toBe(true);
    sim.invalidate();
    expect(sim.bonuses.tapDamage).toBe(before);
  });
});
