import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import layouts from '../../src/rendering/art/monsters/sprites/layouts.json';
import { MONSTERS } from '../../src/content/monsters';

interface Part {
  name: string;
  img: string | null;
  parent?: string;
}

describe('painted monster layouts', () => {
  const entries = Object.entries(layouts as unknown as Record<string, { parts: Part[] }>);

  it('covers the six Hollowwood monsters', () => {
    expect(entries.map(([id]) => id).sort()).toEqual(
      ['corrupted-treant', 'forest-wraith', 'hollow-king', 'hollow-wolf', 'moss-golem', 'thorn-beast'],
    );
  });

  for (const [id, layout] of entries) {
    it(`${id} references real monsters, frames and parents`, () => {
      expect(MONSTERS.some((m) => m.id === id)).toBe(true);
      const atlas = JSON.parse(readFileSync(resolve(`public/assets/monsters/${id}.json`), 'utf8')) as {
        frames: Record<string, unknown>;
      };
      const names = new Set<string>();
      for (const part of layout.parts) {
        expect(names.has(part.name), `duplicate part ${part.name}`).toBe(false);
        if (part.parent) expect(names.has(part.parent), `${part.name} parent ${part.parent} must come first`).toBe(true);
        names.add(part.name);
        if (part.img) expect(atlas.frames[part.img], `${id}: frame ${part.img}`).toBeDefined();
      }
    });
  }
});
