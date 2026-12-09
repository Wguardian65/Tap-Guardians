import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/simulation/state';
import { sanitizeVaultCosmetics } from '../../src/persistence/saveFormat';
import { makeSim } from './helpers';

const vaultBlade = {
  uid: 1,
  baseId: 'eclipse-brand',
  slot: 'weapon' as const,
  rarity: 8,
  level: 40,
  primary: { stat: 'tapDamage' as const, value: 99 },
  secondaries: [{ stat: 'allDamage' as const, value: 0.5 }],
  setId: 'hollow-sun',
  locked: true,
};

describe('Vault gear sanitize', () => {
  it('strips leftover Vault gear so it never grants combat power', () => {
    const state = createInitialState(1);
    state.inventory = [vaultBlade];
    state.equipped.armor = { ...vaultBlade, uid: 2, baseId: 'umbra-plate', slot: 'armor', primary: { stat: 'allDamage', value: 12 }, secondaries: [] };
    sanitizeVaultCosmetics(state);
    expect(state.inventory).toEqual([]);
    expect(state.equipped.armor).toBeUndefined();
  });

  it('refuses to wear Vault gear', () => {
    const sim = makeSim();
    sim.state.inventory.push({ ...vaultBlade, uid: 50 });
    expect(sim.equipItem(50)).toBe(false);
    expect(sim.state.equipped.weapon).toBeUndefined();
  });
});
