import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import layouts from '../../src/rendering/art/companions/layouts.hd.json';

const root = resolve(__dirname, '../../public/assets/companions');

describe('high-resolution companions', () => {
  it('has a painting and a card portrait for every companion', () => {
    for (const def of COMPANIONS) {
      expect(Object.keys(layouts), def.id).toContain(def.id);
      expect(existsSync(`${root}/hd/${def.id}.webp`), def.id).toBe(true);
      expect(existsSync(`${root}/${def.id}-card.jpg`), def.id).toBe(true);
      const atlas = JSON.parse(readFileSync(`${root}/hd/${def.id}.json`, 'utf8'));
      expect(Object.keys(atlas.frames), def.id).toContain('body');
    }
  });
});
