import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { HERO_LOOKS, heroBlueprint } from '../../src/rendering/art/heroArt';

describe('party hero art', () => {
  it('gives every companion a distinct look', () => {
    const ids = new Set<string>();
    for (const def of COMPANIONS) {
      const look = HERO_LOOKS[def.id];
      expect(look, def.id).toBeDefined();
      expect(ids.has(look.id)).toBe(false);
      ids.add(look.id);
    }
  });

  it('builds a complete rig for each hero with resolvable textures and parents', () => {
    for (const def of COMPANIONS) {
      const bp = heroBlueprint(HERO_LOOKS[def.id]);
      const textures = new Set(bp.textures.map((t) => t.key));
      const names = new Set(bp.parts.map((p) => p.name));
      for (const required of ['torso', 'head', 'armFront', 'armBack', 'legFront', 'legBack', 'weapon']) {
        expect(names.has(required), `${def.id} has ${required}`).toBe(true);
      }
      for (const part of bp.parts) {
        if (part.tex) expect(textures.has(part.tex), `${def.id}:${part.name}`).toBe(true);
        if (part.parent) expect(names.has(part.parent)).toBe(true);
      }
    }
  });
});
