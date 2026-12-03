import { describe, expect, it } from 'vitest';
import { RARITIES } from '../../src/content/equipment';
import { maxRarityIndex, rarityFx, rarityFxById } from '../../src/content/rarityFx';

describe('rarityFx', () => {
  it('covers every rarity with rising cosmetic punch', () => {
    expect(RARITIES.map((r) => rarityFxById(r.id).id)).toEqual(RARITIES.map((r) => r.id));
    let prev = -1;
    for (let i = 0; i < RARITIES.length; i++) {
      const fx = rarityFx(i);
      expect(fx.id).toBe(RARITIES[i].id);
      expect(fx.glow).toBeGreaterThanOrEqual(prev);
      expect(fx.trailWidth).toBeGreaterThanOrEqual(1);
      prev = fx.glow;
    }
  });

  it('unlocks shimmer, sparks and corona on high tiers', () => {
    expect(rarityFxById('common').shimmer).toBe(false);
    expect(rarityFxById('epic').shimmer).toBe(true);
    expect(rarityFxById('legendary').sparks).toBe(true);
    expect(rarityFxById('mythic').corona).toBe(true);
    expect(rarityFxById('absolute').auraParticles).toBeGreaterThan(rarityFxById('epic').auraParticles);
  });

  it('reads the highest equipped rarity', () => {
    expect(maxRarityIndex([{ rarity: 2 }, null, { rarity: 7 }, undefined])).toBe(7);
    expect(maxRarityIndex([])).toBe(0);
  });
});
