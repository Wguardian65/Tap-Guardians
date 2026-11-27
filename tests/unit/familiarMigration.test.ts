import { describe, expect, it } from 'vitest';
import { LEGACY_FAMILIAR_IDS, getFamiliarDef } from '../../src/content/familiars';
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

  it('every original familiar maps to a different new familiar', () => {
    const targets = Object.values(LEGACY_FAMILIAR_IDS);
    expect(new Set(targets).size).toBe(targets.length);
    for (const t of targets) expect(getFamiliarDef(t)).toBeDefined();
  });

  it('turns version 10 familiars into the new cast and keeps the equipped one in the first slot', () => {
    const out = MIGRATIONS[10]({ familiars: { emberfang: 7, 'thunder-cub': 2 }, equippedFamiliar: 'thunder-cub' });
    expect(out.familiars).toEqual({ cinderwing: 7, stormclaw: 2 });
    expect(out.equippedFamiliars).toEqual(['stormclaw']);
    expect('equippedFamiliar' in out).toBe(false);
  });

  it('starts with nothing equipped when the old save had nothing equipped', () => {
    const out = MIGRATIONS[10]({ familiars: { frostling: 1 }, equippedFamiliar: null });
    expect(out.familiars).toEqual({ tidefin: 1 });
    expect(out.equippedFamiliars).toEqual([]);
  });
});
