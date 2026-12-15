import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import layouts from '../../src/rendering/art/companions/layouts.json';
import hdLayouts from '../../src/rendering/art/companions/layouts.hd.json';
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

/** Legacy hero atlases may still sit in the layouts file; the live Guardian is procedural. */
const LEGACY_HEROES = new Set(['crimson-reaver', 'voidcaller', 'verdant-shade', 'nightbow-ranger', 'frostward', 'guardian']);

describe('painted companion layouts', () => {
  const entries = Object.entries(layouts as unknown as Record<string, Layout>);

  it('covers every companion and keeps the modular Guardian sheet', () => {
    const ids = entries.map(([id]) => id);
    // Companions added after the first twelve have only the high-resolution painting.
    const painted = new Set([...ids, ...Object.keys(hdLayouts)]);
    for (const c of COMPANIONS) expect(painted.has(c.id), c.id).toBe(true);
    expect(ids).toContain('guardian');
  });

  it('Guardian sheet has every part the actor animates and a weapon in the hand', () => {
    const layout = (layouts as unknown as Record<string, Layout>).guardian;
    const names = layout.parts.map((p) => p.name);
    for (const name of ['cape', 'armBack', 'legBack', 'legFront', 'torso', 'head', 'armFront', 'weapon']) {
      expect(names).toContain(name);
    }
    expect(layout.parts.find((p) => p.name === 'weapon')?.parent).toBe('armFront');
  });

  for (const [id, layout] of entries) {
    it(`${id} has real frames, valid parents, a torso and a sensible size`, () => {
      expect(LEGACY_HEROES.has(id) || COMPANIONS.some((c) => c.id === id)).toBe(true);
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
