import Phaser from 'phaser';
import type { RigBlueprint } from '../../rig/types';
import { layoutBlueprint, type SpriteLayout } from '../monsters/sprites';
import layouts from './layouts.json';

const LAYOUTS = layouts as unknown as Record<string, SpriteLayout>;
const loaded = new Set<string>();
const frames = new Map<string, Set<string>>();
const cache = new Map<string, RigBlueprint>();

/** Familiars drawn from hand-painted part sheets; one whose atlas is missing uses the procedural monster-rig art. */
export const SPRITE_FAMILIAR_IDS: string[] = Object.keys(LAYOUTS);

const atlasKey = (id: string) => `sprite-familiar:${id}`;

export function preloadFamiliarSprites(scene: Phaser.Scene): void {
  const base = import.meta.env.BASE_URL;
  for (const id of SPRITE_FAMILIAR_IDS) {
    if (scene.textures.exists(atlasKey(id))) continue;
    scene.load.atlas(atlasKey(id), `${base}assets/familiars/${id}.png`, `${base}assets/familiars/${id}.json`);
  }
}

/** Records which atlases finished loading so a missing file falls back to the procedural art. */
export function registerLoadedFamiliarSprites(scene: Phaser.Scene): void {
  for (const id of SPRITE_FAMILIAR_IDS) {
    if (!scene.textures.exists(atlasKey(id))) continue;
    loaded.add(id);
    frames.set(id, new Set(scene.textures.get(atlasKey(id)).getFrameNames()));
  }
}

export function familiarBlueprint(id: string): RigBlueprint | null {
  const layout = LAYOUTS[id];
  if (!layout || !loaded.has(id)) return null;
  let bp = cache.get(id);
  if (!bp) {
    bp = layoutBlueprint(layout, atlasKey(id));
    cache.set(id, bp);
  }
  return bp;
}

export function familiarAtlasKey(id: string): string {
  return atlasKey(id);
}

/** True when the character's atlas carries an extra frame such as a projectile (`proj`). */
export function familiarHasFrame(id: string, frame: string): boolean {
  return frames.get(id)?.has(frame) ?? false;
}
