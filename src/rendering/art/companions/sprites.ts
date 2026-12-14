import Phaser from 'phaser';
import type { RigBlueprint } from '../../rig/types';
import { layoutBlueprint, type SpriteLayout } from '../monsters/sprites';
import legacyLayouts from './layouts.json';
import hdLayouts from './layouts.hd.json';

/** The twelve companions are single high-resolution paintings (`assets/companions/hd`); switching this off uses the old part-sheet atlases. */
export const HD_COMPANIONS = true;

const LEGACY_LAYOUTS = legacyLayouts as unknown as Record<string, SpriteLayout>;
const HD_LAYOUTS = hdLayouts as unknown as Record<string, SpriteLayout>;
const LAYOUTS = HD_COMPANIONS ? { ...LEGACY_LAYOUTS, ...HD_LAYOUTS } : LEGACY_LAYOUTS;
const loaded = new Set<string>();
const frames = new Map<string, Set<string>>();
const cache = new Map<string, RigBlueprint>();

/** Companions drawn from hand-painted part sheets; any other companion uses the procedural hero art. */
export const SPRITE_COMPANION_IDS: string[] = Object.keys(LAYOUTS);

const atlasKey = (id: string) => `sprite-companion:${id}`;

/**
 * Queues companion paintings. `only` limits it to those ids (the boot loads just the companions already recruited;
 * the rest follow in the background once the battle runs).
 */
export function preloadCompanionSprites(scene: Phaser.Scene, only?: string[]): void {
  const base = import.meta.env.BASE_URL;
  for (const id of SPRITE_COMPANION_IDS) {
    if (only && !only.includes(id)) continue;
    if (scene.textures.exists(atlasKey(id))) continue;
    if (HD_COMPANIONS && id in HD_LAYOUTS) {
      scene.load.atlas(atlasKey(id), `${base}assets/companions/hd/${id}.webp`, `${base}assets/companions/hd/${id}.json`);
    } else {
      scene.load.atlas(atlasKey(id), `${base}assets/companions/${id}.png`, `${base}assets/companions/${id}.json`);
    }
  }
}

/** Records which atlases finished loading so a missing file falls back to the procedural art. */
export function registerLoadedCompanionSprites(scene: Phaser.Scene): void {
  for (const id of SPRITE_COMPANION_IDS) {
    if (!scene.textures.exists(atlasKey(id))) continue;
    loaded.add(id);
    frames.set(id, new Set(scene.textures.get(atlasKey(id)).getFrameNames()));
  }
}

/** Whether a companion's painting has loaded (until then it is drawn with the stand-in art). */
export function companionArtLoaded(id: string): boolean {
  return loaded.has(id) || !(id in LAYOUTS);
}

export function companionBlueprint(id: string): RigBlueprint | null {
  const layout = LAYOUTS[id];
  if (!layout || !loaded.has(id)) return null;
  let bp = cache.get(id);
  if (!bp) {
    bp = layoutBlueprint(layout, atlasKey(id));
    cache.set(id, bp);
  }
  return bp;
}

export function companionAtlasKey(id: string): string {
  return atlasKey(id);
}

/** True when the character's atlas carries an extra frame such as a projectile (`proj`). */
export function companionHasFrame(id: string, frame: string): boolean {
  return frames.get(id)?.has(frame) ?? false;
}
