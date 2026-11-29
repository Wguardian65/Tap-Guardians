import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../../src/content/monsters';
import layouts from '../../src/rendering/art/monsters/sprites/layouts.hd.json';

const root = resolve(__dirname, '../../public/assets/monsters/hd');

describe('high-resolution monsters', () => {
  it('has a painting for every monster except the legacy-art ones', () => {
    const ids = Object.keys(layouts);
    expect(ids.length).toBeGreaterThanOrEqual(68);
    for (const def of Object.values(MONSTERS)) {
      if (def.id === 'vaelkrath') continue;
      expect(ids, def.id).toContain(def.id);
    }
  });

  it('ships an atlas and a single body frame for each layout', () => {
    for (const [id, layout] of Object.entries(layouts) as [string, { parts: { name: string }[] }][]) {
      expect(existsSync(`${root}/${id}.webp`), id).toBe(true);
      const atlas = JSON.parse(readFileSync(`${root}/${id}.json`, 'utf8'));
      expect(Object.keys(atlas.frames), id).toContain('body');
      expect(layout.parts.some((p) => p.name === 'body'), id).toBe(true);
    }
  });
});
