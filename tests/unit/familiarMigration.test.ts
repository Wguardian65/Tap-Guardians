import { describe, expect, it } from 'vitest';
import { MIGRATIONS } from '../../src/persistence/saveFormat';

describe('familiar save migration', () => {
  it('moves version 9 painted-cast familiars back to the original familiars', () => {
    const out = MIGRATIONS[9]({ familiars: { 'kael-bladeborn': 4, 'seraphina-flamecaller': 2, 'orin-the-unbroken': 1, emberfang: 7 }, equippedFamiliar: 'kael-bladeborn' });
    expect(out.familiars).toEqual({ emberfang: 7 });
    expect(out.equippedFamiliar).toBe('emberfang');
  });

  it('unequips a familiar that has no original counterpart', () => {
    const out = MIGRATIONS[9]({ familiars: { 'orin-the-unbroken': 3 }, equippedFamiliar: 'orin-the-unbroken' });
    expect(out.familiars).toEqual({});
    expect(out.equippedFamiliar).toBeNull();
  });

  it('leaves original familiars alone', () => {
    const out = MIGRATIONS[9]({ familiars: { frostling: 2 }, equippedFamiliar: 'frostling' });
    expect(out.familiars).toEqual({ frostling: 2 });
    expect(out.equippedFamiliar).toBe('frostling');
  });
});
