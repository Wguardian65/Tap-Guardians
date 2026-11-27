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

const SPECIAL_IDS = [
  'crystal-mimic',
  'gilded-mimic',
  'mana-wraith',
  'mimic-chest',
  'rift-walker',
  'time-phantom',
  'vault-keeper',
];

describe('painted monster layouts', () => {
  const entries = Object.entries(layouts as unknown as Record<string, { parts: Part[] }>);

  it('covers every painted zone monster and special encounter', () => {
    expect(entries.map(([id]) => id).sort()).toEqual(
      [
        'abyssal-emperor', 'abyssal-serpent', 'ash-demon', 'astral-horror', 'blight-queen', 'bog-treant',
        'coral-golem', 'corrupted-treant', 'crystal-elemental', 'crystal-golem', 'deep-wraith', 'drowned-knight',
        'dune-stalker', 'fallen-archon', 'fen-stalker', 'flame-drake', 'forest-wraith', 'frost-wraith',
        'frozen-knight', 'frozen-sovereign', 'geode-beast', 'gilded-golem', 'glacial-wolf', 'halo-wraith',
        'hollow-king', 'hollow-wolf', 'ice-golem', 'infernal-hound', 'infernal-monarch', 'lava-golem',
        'leviathan-spawn', 'magma-elemental', 'marsh-wraith', 'mire-serpent', 'moss-golem', 'nightmare-beast',
        'plague-knight', 'prism-serpent', 'radiant-elemental', 'rift-demon', 'sand-serpent', 'sandstone-sentinel',
        'scarab-swarm', 'seraph-guard', 'shadow-colossus', 'shard-colossus', 'shardling', 'snow-beast',
        'spire-golem', 'star-hound', 'storm-knight', 'storm-wraith', 'sun-pharaoh', 'tempest-elemental',
        'thorn-beast', 'thunder-hawk', 'thunder-wyrm', 'tomb-knight', 'vaelkrath', 'void-god', 'void-stalker',
        ...SPECIAL_IDS,
      ].sort(),
    );
  });

  for (const [id, layout] of entries) {
    it(`${id} references real monsters, frames and parents`, () => {
      if (!SPECIAL_IDS.includes(id)) {
        expect(MONSTERS.some((m) => m.id === id)).toBe(true);
      }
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
