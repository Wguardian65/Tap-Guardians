import type { Archetype, MonsterDef } from '../../../content/types';
import type { RigBlueprint } from '../../rig/types';
import { beastBlueprint } from './beast';
import { chestBlueprint } from './chest';
import { elementalBlueprint } from './elemental';
import { rgba } from '../paint';
import { makeBuildCtx, type BuildCtx } from './features';
import { golemBlueprint, treantBlueprint } from './golem';
import { knightBlueprint } from './knight';
import { serpentBlueprint } from './serpent';
import { spriteArtPending, spriteBlueprint, spriteMonsterId } from './sprites';
import { wraithBlueprint } from './wraith';

const BUILDERS: Record<Archetype, (b: BuildCtx) => RigBlueprint> = {
  beast: beastBlueprint,
  golem: golemBlueprint,
  treant: treantBlueprint,
  wraith: wraithBlueprint,
  serpent: serpentBlueprint,
  elemental: elementalBlueprint,
  knight: knightBlueprint,
  chest: chestBlueprint,
};

/** Base on-screen scale per archetype so every monster reads as clearly larger than the Guardian. */
export const ARCHETYPE_SCALE: Record<Archetype, number> = {
  beast: 1.12,
  golem: 1.0,
  treant: 0.9,
  wraith: 1.05,
  serpent: 1.02,
  elemental: 1.05,
  knight: 1.05,
  chest: 0.8,
};

const cache = new Map<string, RigBlueprint>();

export function monsterBlueprint(def: MonsterDef): RigBlueprint {
  let bp = cache.get(def.id);
  if (!bp) {
    const sprite = spriteMonsterId(def.id);
    const painted = sprite ? spriteBlueprint(sprite) : null;
    if (painted) {
      cache.set(def.id, painted);
      return painted;
    }
    bp = BUILDERS[def.archetype](makeBuildCtx(def));
    const additive = new Set(bp.parts.filter((p) => p.blend === 'add' || p.noFlash).map((p) => p.tex));
    for (const t of bp.textures) {
      if (!additive.has(t.key)) t.polish = { color: rgba(def.palette.accent, def.isBoss ? 0.85 : 0.6), blur: def.isBoss ? 20 : 14 };
    }
    if (!spriteArtPending(def.id)) cache.set(def.id, bp);
  }
  return bp;
}
