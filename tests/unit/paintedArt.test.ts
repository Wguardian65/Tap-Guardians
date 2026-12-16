import { SEASONS } from '../../src/content/seasons';
import { COMPANIONS } from '../../src/content/companions';
import { CONSTELLATIONS } from '../../src/content/ascension';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PATHS, PATH_NODES } from '../../src/content/paths';
import { STAT_INFO, type StatKey } from '../../src/content/stats';
import { BOONS, FUSIONS, type BoonFamily } from '../../src/content/rift';
import { TOWER_MODES } from '../../src/content/tower';
import { ACHIEVEMENTS } from '../../src/content/achievements';
import { TITLES } from '../../src/content/titles';

const UI = join(process.cwd(), 'public/assets/ui');

function manifests(): { group: string; painted: string[] }[] {
  const found: { group: string; painted: string[] }[] = [];
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const next = rel ? `${rel}/${name}` : name;
      if (statSync(full).isDirectory()) walk(full, next);
      else if (name === 'manifest.json') {
        const data = JSON.parse(readFileSync(full, 'utf8')) as { painted?: unknown };
        const painted = Array.isArray(data.painted) ? data.painted.filter((x): x is string => typeof x === 'string') : [];
        found.push({ group: rel, painted });
      }
    }
  };
  walk(UI, '');
  return found;
}

const PATH_IDS = new Set(PATHS.map((p) => p.id));
const NODE_IDS = new Set(PATH_NODES.map((n) => n.id));
const STAT_KEYS = new Set(Object.keys(STAT_INFO) as StatKey[]);
const BOON_FAMILIES = new Set(BOONS.map((b) => b.family as BoonFamily));
const FUSION_IDS = new Set(FUSIONS.map((f) => f.id));
const TOWER_IDS = new Set<string>([...TOWER_MODES, 'crown']);
const ACH_FAMILIES = new Set(ACHIEVEMENTS.map((a) => a.id.replace(/-\d+$/, '')));
const TITLE_IDS = new Set(TITLES.map((t) => t.id));
const RANK_IDS = new Set(['1', '2', '3']);

const ALLOWED: Record<string, Set<string>> = {
  'skills/paths': PATH_IDS,
  'skills/nodes': NODE_IDS,
  'skills/stats': STAT_KEYS,
  'skills/trees': PATH_IDS,
  'skills/rebirth': new Set(['portal']),
  'skills/ascension': new Set(CONSTELLATIONS.map((c) => c.id)),
  'companions/evolved': new Set([...COMPANIONS.flatMap((c) => [`${c.id}-2`, `${c.id}-3`])]),
  'rift/boon-families': BOON_FAMILIES,
  'rift/fusions': FUSION_IDS,
  tower: TOWER_IDS,
  'journal/achievements': ACH_FAMILIES,
  'journal/titles': TITLE_IDS,
  ranks: RANK_IDS,
  // Every event names its own painted art (banner, currency, gift) in src/content/seasons.ts.
  season: new Set(SEASONS.flatMap((x) => (x.event ? [x.event.art.banner, x.event.art.currency, x.event.art.gift] : []))),
  daily: new Set(['banner', 'gold', 'key', 'crystal']),
  offline: new Set(['banner']),
};

describe('painted art manifests', () => {
  const rows = manifests();

  it('lists only real content ids and every listed id has a non-empty webp', () => {
    const relevant = rows.filter((r) => r.group in ALLOWED);
    expect(relevant.length).toBeGreaterThan(0);
    for (const { group, painted } of relevant) {
      const allowed = ALLOWED[group]!;
      for (const id of painted) {
        expect(allowed.has(id), `${group}/${id} is not a known content id`).toBe(true);
        const file = join(UI, group, `${id}.webp`);
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size, file).toBeGreaterThan(1000);
      }
    }
  });
});
