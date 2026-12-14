import Phaser from 'phaser';
import type { PartSpec, RigBlueprint } from '../../../rig/types';
import { MONSTERS } from '../../../../content/monsters';
import { RIFT_BOSSES, RIFT_ENEMIES } from '../../../../content/rift';
import { activeSeasonEvent } from '../../../../content/seasons';

const RIFT_ART = new Set([...RIFT_ENEMIES, ...RIFT_BOSSES].map((d) => d.art));
import layouts from './layouts.json';
import hdLayouts from './layouts.hd.json';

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
  bend?: boolean;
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
  anchors?: RigBlueprint['anchors'];
}

/**
 * Monsters are drawn from one high-resolution painting each, animated as a single rig (breathing, sway, float and
 * additive glow). Switching this off brings back the original low-resolution part sheets in assets/monsters.
 */
export const HD_MONSTERS = true;

const LEGACY_LAYOUTS = layouts as unknown as Record<string, SpriteLayout>;
const HD_LAYOUTS = hdLayouts as unknown as Record<string, SpriteLayout>;
const LAYOUTS: Record<string, SpriteLayout> = HD_MONSTERS ? { ...LEGACY_LAYOUTS, ...HD_LAYOUTS } : LEGACY_LAYOUTS;
const cache = new Map<string, RigBlueprint>();
let textures: Phaser.Textures.TextureManager | null = null;

/** Monsters drawn from painted art. Everything else uses the procedural archetype art. */
export const SPRITE_MONSTER_IDS: string[] = Object.keys(LAYOUTS);

const atlasKey = (id: string) => `sprite-monster:${id}`;
const isHd = (id: string) => HD_MONSTERS && id in HD_LAYOUTS;
const isLoaded = (id: string) => !!textures?.exists(atlasKey(id));

function queueAtlas(scene: Phaser.Scene, id: string): boolean {
  textures = scene.textures;
  if (scene.textures.exists(atlasKey(id))) return false;
  const base = `${import.meta.env.BASE_URL}assets/monsters/`;
  if (isHd(id)) scene.load.atlas(atlasKey(id), `${base}hd/${id}.webp`, `${base}hd/${id}.json`);
  else scene.load.atlas(atlasKey(id), `${base}${id}.png`, `${base}${id}.json`);
  return true;
}

/** Art ids shared by every realm's special encounters. */
const SPECIAL_ART_IDS = ['gilded-mimic', 'crystal-mimic', 'rift-walker', 'mana-wraith', 'time-phantom', 'vault-keeper', 'mimic-chest'];

/** Seasonal event monsters appear in every realm while their season runs, so preload them with the shared specials. */
function seasonArtIds(): string[] {
  const season = activeSeasonEvent(Date.now())?.event;
  if (!season) return [];
  return [...season.monsters, season.boss].filter((id) => id in LAYOUTS);
}

function realmArtIds(realmId: string): string[] {
  // Rift Runs art is fetched when the Rift opens, not with the Endless Void realm.
  return MONSTERS.filter((m) => m.realmId === realmId && m.id in LAYOUTS && !RIFT_ART.has(m.id)).map((m) => m.id);
}

/** Queues the art for one realm's monsters (HD art is fetched realm by realm). Returns false when nothing was queued. */
export function queueRealmMonsterSprites(scene: Phaser.Scene, realmId: string): boolean {
  let queued = false;
  for (const id of realmArtIds(realmId)) queued = queueAtlas(scene, id) || queued;
  return queued;
}

/** True once every monster of the realm has its art in the texture cache. */
export function realmMonsterSpritesReady(scene: Phaser.Scene, realmId: string): boolean {
  return realmArtIds(realmId).every((id) => scene.textures.exists(atlasKey(id)));
}

/** Queues one monster's art (e.g. a tower enemy from a realm that was not fetched yet). Returns its atlas key, or null. */
export function queueMonsterSpriteFor(scene: Phaser.Scene, defId: string): string | null {
  const id = artIdFor(defId);
  return id && queueAtlas(scene, id) ? atlasKey(id) : null;
}

/** True when this monster has painted art that is not in memory yet, so a procedural stand-in would be drawn. */
export function spriteArtPending(defId: string): boolean {
  const id = artIdFor(defId);
  return !!id && !isLoaded(id);
}

/** Queues the art needed at start: the realm being played and the shared special encounters. */
export function preloadMonsterSprites(scene: Phaser.Scene, realmId?: string, extras = true): void {
  textures = scene.textures;
  if (HD_MONSTERS && realmId) {
    queueRealmMonsterSprites(scene, realmId);
    if (extras) queueExtraMonsterSprites(scene);
    return;
  }
  for (const id of SPRITE_MONSTER_IDS) queueAtlas(scene, id);
}

/**
 * Queues the specials (mimics, Rift Walker and so on) and the seasonal monsters. The boot skips them, since they
 * only appear now and then and are fetched on demand if they spawn first; they load in the background after.
 */
export function queueExtraMonsterSprites(scene: Phaser.Scene): boolean {
  let queued = false;
  for (const id of SPECIAL_ART_IDS) if (id in LAYOUTS) queued = queueAtlas(scene, id) || queued;
  for (const id of seasonArtIds()) queued = queueAtlas(scene, id) || queued;
  return queued;
}

export function registerLoadedMonsterSprites(scene: Phaser.Scene): void {
  textures = scene.textures;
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

/** The art id a monster def draws from; realm monsters keep their art when promoted to champion or guardian. */
function artIdFor(defId: string): string | null {
  const id = defId.replace(/^(champion|guardian):/, '');
  const special = /^special:([^:]+):/.exec(id);
  const artId = special ? SPECIAL_ART[special[1]] : id;
  return artId && artId in LAYOUTS ? artId : null;
}

export function spriteMonsterId(defId: string): string | null {
  const artId = artIdFor(defId);
  return artId && isLoaded(artId) ? artId : null;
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
    if (p.bend) spec.bend = true;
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
    anchors: layout.anchors,
  };
}

export function spriteBlueprint(id: string): RigBlueprint | null {
  const layout = LAYOUTS[id];
  if (!layout || !isLoaded(id)) return null;
  let bp = cache.get(id);
  if (!bp) {
    bp = layoutBlueprint(layout, atlasKey(id));
    cache.set(id, bp);
  }
  return bp;
}
