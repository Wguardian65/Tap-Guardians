import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import layouts from '../../src/rendering/art/companions/layouts.json';
import { COMPANIONS } from '../../src/content/companions';

interface Part {
  name: string;
  img: string | null;
  parent?: string;
}

interface Layout {
  height: number;
  width: number;
  imgScale: number;
  parts: Part[];
}

describe('painted companion layouts', () => {
  const entries = Object.entries(layouts as unknown as Record<string, Layout>);

  it('covers every companion, and the Guardian', () => {
    expect(entries.map(([id]) => id).sort()).toEqual([...COMPANIONS.map((c) => c.id), 'guardian'].sort());
  });

  it('gives the Guardian every part the actor animates, and the four sword tiers', () => {
    const layout = (layouts as unknown as Record<string, Layout>).guardian;
    const names = layout.parts.map((p) => p.name);
    for (const name of ['halo', 'cape', 'armBack', 'legBack', 'legFront', 'torso', 'head', 'armFront', 'weapon']) {
      expect(names).toContain(name);
    }
    expect(layout.parts.find((p) => p.name === 'weapon')?.parent).toBe('armFront');
    const atlas = JSON.parse(readFileSync(resolve('public/assets/companions/guardian.json'), 'utf8')) as { frames: Record<string, unknown> };
    for (let tier = 0; tier < 4; tier++) expect(atlas.frames[`sword_${tier}`]).toBeDefined();
  });

  for (const [id, layout] of entries) {
    it(`${id} has real frames, valid parents, a torso and a sensible size`, () => {
      expect(id === 'guardian' || COMPANIONS.some((c) => c.id === id)).toBe(true);
      const atlas = JSON.parse(readFileSync(resolve(`public/assets/companions/${id}.json`), 'utf8')) as {
        frames: Record<string, unknown>;
      };
      const names = new Set<string>();
      for (const part of layout.parts) {
        expect(names.has(part.name), `duplicate part ${part.name}`).toBe(false);
        if (part.parent) expect(names.has(part.parent), `${part.name} parent ${part.parent} must come first`).toBe(true);
        names.add(part.name);
        if (part.img) expect(atlas.frames[part.img], `${id}: frame ${part.img}`).toBeDefined();
      }
      expect(names.has('torso')).toBe(true);
      expect(layout.height).toBeGreaterThan(150);
      expect(layout.height).toBeLessThan(420);
      expect(layout.imgScale).toBeGreaterThan(0);
    });
  }
});
