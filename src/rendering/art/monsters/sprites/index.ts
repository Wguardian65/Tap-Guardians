import Phaser from 'phaser';
import type { PartSpec, RigBlueprint } from '../../../rig/types';
import layouts from './layouts.json';

export interface LayoutPart {
  name: string;
  img: string | null;
  x: number;
  y: number;
  ox: number;
  oy: number;
  parent?: string;
  behind?: boolean;
  rotation?: number;
  scale?: number;
  flipX?: boolean;
  alpha?: number;
  blend?: 'add';
  noFlash?: boolean;
  idle?: PartSpec['idle'];
}

export interface SpriteLayout {
  monster: string;
  unit: number;
  /** World units per atlas pixel when the atlas is stored smaller than the design art. */
  imgScale?: number;
  hover: number;
  height: number;
  width: number;
  center: { x: number; y: number };
  radius: { x: number; y: number };
  parts: LayoutPart[];
}

const LAYOUTS = layouts as unknown as Record<string, SpriteLayout>;
const loaded = new Set<string>();
const cache = new Map<string, RigBlueprint>();

/** Monsters drawn from hand-painted part sheets. Everything else uses the procedural archetype art. */
export const SPRITE_MONSTER_IDS: string[] = Object.keys(LAYOUTS);

const atlasKey = (id: string) => `sprite-monster:${id}`;

export function preloadMonsterSprites(scene: Phaser.Scene): void {
  const base = import.meta.env.BASE_URL;
  for (const id of SPRITE_MONSTER_IDS) {
    if (scene.textures.exists(atlasKey(id))) continue;
    scene.load.atlas(atlasKey(id), `${base}assets/monsters/${id}.png`, `${base}assets/monsters/${id}.json`);
  }
}

/** Records which atlases finished loading so a missing file falls back to the procedural art. */
export function registerLoadedMonsterSprites(scene: Phaser.Scene): void {
  for (const id of SPRITE_MONSTER_IDS) if (scene.textures.exists(atlasKey(id))) loaded.add(id);
}

/** One painted sheet per special kind; every realm's version of that special shares it. */
const SPECIAL_ART: Record<string, string> = {
  gildedMimic: 'gilded-mimic',
  crystalMimic: 'crystal-mimic',
  riftWalker: 'rift-walker',
  manaWraith: 'mana-wraith',
  timePhantom: 'time-phantom',
  relicKeeper: 'vault-keeper',
  mimicChest: 'mimic-chest',
};

/** Realm monsters keep their art when promoted to champion or guardian. */
export function spriteMonsterId(defId: string): string | null {
  const id = defId.replace(/^(champion|guardian):/, '');
  const special = /^special:([^:]+):/.exec(id);
  const artId = special ? SPECIAL_ART[special[1]] : id;
  return artId && loaded.has(artId) ? artId : null;
}

/** Turns an exported layout into a rig blueprint whose parts are frames of one atlas texture. */
export function layoutBlueprint(layout: SpriteLayout, key: string): RigBlueprint {
  const parts: PartSpec[] = layout.parts.map((p) => {
    const spec: PartSpec = {
      name: p.name,
      tex: p.img ? key : null,
      x: p.x,
      y: p.y,
      ox: p.ox,
      oy: p.oy,
    };
    if (p.img) {
      spec.frame = p.img;
      spec.imgScale = layout.imgScale ?? layout.unit;
    }
    if (p.parent) spec.parent = p.parent;
    if (p.behind) spec.behind = true;
    if (p.rotation) spec.rotation = p.rotation;
    if (p.scale !== undefined) spec.scale = p.scale;
    if (p.flipX) spec.flipX = true;
    if (p.alpha !== undefined) spec.alpha = p.alpha;
    if (p.blend) spec.blend = p.blend;
    if (p.noFlash) spec.noFlash = true;
    if (p.idle) spec.idle = p.idle;
    return spec;
  });
  return {
    textures: [],
    parts,
    height: layout.height,
    width: layout.width,
    hover: layout.hover,
    center: layout.center,
    radius: layout.radius,
  };
}

export function spriteBlueprint(id: string): RigBlueprint | null {
  const layout = LAYOUTS[id];
  if (!layout || !loaded.has(id)) return null;
  let bp = cache.get(id);
  if (!bp) {
    bp = layoutBlueprint(layout, atlasKey(id));
    cache.set(id, bp);
  }
  return bp;
}
