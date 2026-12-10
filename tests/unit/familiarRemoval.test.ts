import { describe, expect, it } from 'vitest';
import { ITEM_BASES } from '../../src/content/equipment';
import { STAT_KEYS } from '../../src/content/stats';
import { COMPANIONS } from '../../src/content/companions';
import { Decimal } from '../../src/core/bignum';
import { checksumOf, decodeSave, SAVE_VERSION, toSaveData } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { companionDps, companionPassive } from '../../src/systems/companions';
import { cloneConfig } from './helpers';
import { BALANCE } from '../../src/config/balance';

function v14Envelope(patch: Record<string, unknown>) {
  const data = { ...toSaveData(createInitialState(1_700_000_000_000)), ...patch } as unknown as Record<string, unknown>;
  return JSON.stringify({ game: 'tap-guardians', version: 14, savedAt: 1_700_000_000_000, checksum: checksumOf(data), data });
}

const base = (slot: string) => ITEM_BASES.find((b) => b.slot === slot && !b.setId && !b.reward)!;
const item = (stat: string, slot = 'weapon') => ({
  uid: 1, baseId: base(slot).id, slot, rarity: 0, level: 1,
  primary: { stat, value: 0.1 }, secondaries: [{ stat: 'familiarDamage', value: 0.02 }, { stat: 'goldGain', value: 0.03 }], setId: null, locked: false,
});

describe('familiars are gone', () => {
  it('no stat or save field refers to them any more', () => {
    expect(STAT_KEYS as readonly string[]).not.toContain('familiarDamage');
    const state = createInitialState();
    expect(state).not.toHaveProperty('familiars');
    expect(state).not.toHaveProperty('eggs');
    expect(SAVE_VERSION).toBe(27);
  });

  it('an old save loads, drops familiars and eggs, and pays unhatched eggs back as Realm Crystals', () => {
    const restored = decodeSave(
      v14Envelope({
        familiars: { cinderwing: 4 },
        equippedFamiliars: ['cinderwing'],
        eggs: 3,
        realmCrystals: '10',
        achievementsClaimed: ['kills-1', 'familiars-1'],
        stats: { ...toSaveData(createInitialState()).stats, familiarStrikes: 9, eggsFound: 2, familiarsHatched: 1 },
      }),
      1_000_000,
      10,
    );
    expect(restored).not.toHaveProperty('familiars');
    expect(restored).not.toHaveProperty('eggs');
    expect(restored.stats).not.toHaveProperty('familiarStrikes');
    expect(restored.realmCrystals.eq(new Decimal(10).add(15))).toBe(true);
    expect(restored.achievementsClaimed).toEqual(['kills-1']);
  });

  it('gear that rolled familiar damage now rolls companion damage', () => {
    const restored = decodeSave(
      v14Envelope({ inventory: [item('familiarDamage')], equipped: { helmet: item('tapDamage', 'helmet') } }),
      1_000_000,
      10,
    );
    expect(restored.inventory[0].primary.stat).toBe('companionDamage');
    expect(restored.inventory[0].secondaries.map((s) => s.stat)).toEqual(['companionDamage', 'goldGain']);
    expect(restored.equipped.helmet?.secondaries.map((s) => s.stat)).toEqual(['companionDamage', 'goldGain']);
  });

  it('companions hit harder than they did before', () => {
    const def = COMPANIONS[0];
    // Companions now also power every tap (tapCompanionShare), so compare their full weight at an engaged 6 taps a
    // second against the old 0.6 base with no tap share.
    const engaged = BALANCE.companions.dpsBase * (1 + 6 * BALANCE.guardian.tapCompanionShare);
    expect(engaged).toBeGreaterThan(0.6);
    const old = cloneConfig((c) => (c.companions.dpsBase = 0.6));
    expect(companionDps(def, 5).mul(1 + 6 * BALANCE.guardian.tapCompanionShare).gt(companionDps(def, 5, old))).toBe(true);
    const milestone = def.milestones[0];
    expect(companionPassive(def, milestone).value).toBeCloseTo(def.passive.perMilestone * 1.25);
  });
});
