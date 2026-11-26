import { describe, expect, it } from 'vitest';
import { FAMILIARS, LEGACY_FAMILIAR_IDS, familiarArtDef, getFamiliarDef } from '../../src/content/familiars';
import { checksumOf, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';

describe('familiars', () => {
  it('are the twelve painted cast members with unique ids and a fallback look', () => {
    expect(FAMILIARS).toHaveLength(12);
    expect(new Set(FAMILIARS.map((f) => f.id)).size).toBe(12);
    for (const f of FAMILIARS) {
      expect(getFamiliarDef(f.id)).toBe(f);
      expect(familiarArtDef(f).id).toBe(`familiar:${f.id}`);
    }
  });

  it('every legacy id points at a current familiar, one to one', () => {
    const targets = Object.values(LEGACY_FAMILIAR_IDS);
    expect(new Set(targets).size).toBe(targets.length);
    for (const t of targets) expect(getFamiliarDef(t)).toBeDefined();
  });

  it('moves a v8 save from the old animal familiars to the new ones', () => {
    const env = JSON.parse(encodeSave(createInitialState(1))) as { game: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data, familiars: { emberfang: 3, 'celestial-owl': 7 }, equippedFamiliar: 'celestial-owl' };
    const v8 = { game: env.game, version: 8, savedAt: 1, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v8), 1_000_000, 10, 100);
    expect(restored.familiars).toEqual({ 'kael-bladeborn': 3, 'sylvara-thornwarden': 7 });
    expect(restored.equippedFamiliar).toBe('sylvara-thornwarden');
  });
});
