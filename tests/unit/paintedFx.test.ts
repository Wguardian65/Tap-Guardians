import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FX } from '../../src/rendering/art/fxTextures';
import { EXCLUSIVE_COSMETICS, SLASH_TRAILS } from '../../src/content/cosmetics';
import { CRYSTAL_OFFERS } from '../../src/content/crystalShop';

const ROOT = process.cwd();
const FX_DIR = join(ROOT, 'public/assets/fx');
const UI = join(ROOT, 'public/assets/ui');

function readManifest(dir: string): string[] {
  const man = join(dir, 'manifest.json');
  if (!existsSync(man)) return [];
  const data = JSON.parse(readFileSync(man, 'utf8')) as { painted?: unknown };
  return Array.isArray(data.painted) ? data.painted.filter((x): x is string => typeof x === 'string') : [];
}

const FX_KEYS = new Set(Object.values(FX));
const TRAIL_IDS = new Set(SLASH_TRAILS.map((t) => t.id));
const COSMETIC_IDS = new Set(EXCLUSIVE_COSMETICS.map((c) => c.id));
const BARRIER_KINDS = new Set(['crystal', 'seal', 'shadow', 'shield']);
const HUD_IDS = new Set(['sword', 'crit', 'shield', 'skull', 'lock', 'flag', 'armor', 'aura', 'trail', 'heart', 'essence']);
const ARCADE_IDS = new Set([
  'orb-gem',
  'orb-gold',
  'orb-bomb',
  'orb-time',
  'faller-rock',
  'faller-gem',
  'faller-gold',
  'rune-ember',
  'rune-moss',
  'rune-tide',
  'rune-sun',
  'game-orbs',
  'game-dash',
  'game-runes',
  'game-strike',
]);
const SHOP_IDS = new Set(CRYSTAL_OFFERS.map((o) => o.id));

describe('painted FX and UI manifests', () => {
  it('lists only real keys and every listed id has a non-empty webp', () => {
    const checks: { dir: string; painted: string[]; allowed: Set<string>; minBytes: number }[] = [
      { dir: FX_DIR, painted: readManifest(FX_DIR), allowed: FX_KEYS, minBytes: 200 },
      { dir: join(FX_DIR, 'trails'), painted: readManifest(join(FX_DIR, 'trails')), allowed: TRAIL_IDS, minBytes: 1000 },
      { dir: join(FX_DIR, 'cosmetics'), painted: readManifest(join(FX_DIR, 'cosmetics')), allowed: COSMETIC_IDS, minBytes: 1000 },
      { dir: join(FX_DIR, 'barriers'), painted: readManifest(join(FX_DIR, 'barriers')), allowed: BARRIER_KINDS, minBytes: 1000 },
      { dir: join(UI, 'hud'), painted: readManifest(join(UI, 'hud')), allowed: HUD_IDS, minBytes: 1000 },
      { dir: join(UI, 'arcade'), painted: readManifest(join(UI, 'arcade')), allowed: ARCADE_IDS, minBytes: 1000 },
      { dir: join(UI, 'shop'), painted: readManifest(join(UI, 'shop')), allowed: SHOP_IDS, minBytes: 1000 },
      { dir: join(UI, 'cosmetics'), painted: readManifest(join(UI, 'cosmetics')), allowed: COSMETIC_IDS, minBytes: 1000 },
    ];

    for (const { dir, painted, allowed, minBytes } of checks) {
      expect(painted.length, dir).toBeGreaterThan(0);
      for (const id of painted) {
        expect(allowed.has(id), `${dir}/${id} is not a known id`).toBe(true);
        const file = join(dir, `${id}.webp`);
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size, file).toBeGreaterThan(minBytes);
      }
    }
  });

  it('does not leave orphan webps outside the manifests in the new folders', () => {
    const folders = [
      FX_DIR,
      join(FX_DIR, 'trails'),
      join(FX_DIR, 'cosmetics'),
      join(FX_DIR, 'barriers'),
      join(UI, 'hud'),
      join(UI, 'arcade'),
      join(UI, 'shop'),
      join(UI, 'cosmetics'),
    ];
    for (const dir of folders) {
      const painted = new Set(readManifest(dir));
      for (const name of readdirSync(dir)) {
        if (!name.endsWith('.webp')) continue;
        expect(painted.has(name.replace(/\.webp$/, '')), `${dir}/${name} missing from manifest`).toBe(true);
      }
    }
  });
});
