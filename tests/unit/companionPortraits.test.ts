import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPANIONS, companionPortraitUrl } from '../../src/content/companions';

describe('companion card portraits', () => {
  it('has a painted portrait for every companion', () => {
    for (const c of COMPANIONS) {
      const file = `public/assets/companions/${c.id}-card.jpg`;
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(5_000);
      expect(companionPortraitUrl(c.id)).toContain(`${c.id}-card.jpg`);
    }
  });
});
