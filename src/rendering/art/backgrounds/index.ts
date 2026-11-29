import type Phaser from 'phaser';
import type { RealmDef } from '../../../content/types';
import scenes from './scenes.json';

export type SceneMotion =
  | { type: 'bob'; ax?: number; ay?: number; period: number; phase?: number }
  | { type: 'sway'; deg: number; period: number; phase?: number }
  | { type: 'pulse'; min: number; max: number; period: number; phase?: number }
  | { type: 'breathe'; amp: number; period: number; phase?: number }
  | { type: 'drift'; speed: number }
  | { type: 'flow'; speed: number };

export interface SceneLayer {
  id: string;
  kind: 'image' | 'stretch' | 'tile' | 'gradient';
  frame?: string;
  x?: number;
  y?: number;
  ax?: number;
  ay?: number;
  sx?: number;
  sy?: number;
  w?: number;
  h?: number;
  scale?: number;
  y0?: number;
  y1?: number;
  top?: string;
  bottom?: string;
  alpha?: number;
  blend?: 'normal' | 'add' | 'screen';
  flip?: boolean;
  front?: boolean;
  animOnly?: boolean;
  motion?: SceneMotion[];
}

export interface ScenePerch {
  layer: string | null;
  x: number;
  y: number;
  size: number;
  face: 1 | -1;
}

export interface SceneDef {
  atlas: string;
  layers: SceneLayer[];
  perches: ScenePerch[];
}

/** Design size every scene is authored in. The view fits it like a cover-scaled picture. */
export const SCENE_W = 720;
export const SCENE_H = 1280;

const SCENES = scenes as unknown as Record<string, SceneDef>;

/**
 * The layered scenes are cut from low-resolution part sheets and look soft and blocky on phone screens, so the
 * realms use the painted full-screen backdrops instead. Set to true to bring the layered scenes back.
 */
export const LAYERED_SCENES = false;

/** The layered scene authored for a realm, whether or not the game currently draws it. */
export function getLayeredScene(realmId: string): SceneDef | null {
  return SCENES[realmId] ?? null;
}

/** The layered scene the game draws for a realm, or null when it uses the painted backdrop. */
export function getScene(realmId: string): SceneDef | null {
  return LAYERED_SCENES ? getLayeredScene(realmId) : null;
}

export function sceneRealmIds(): string[] {
  return Object.keys(SCENES);
}

/** Whether everything needed to draw the realm's backdrop is already in the texture cache. */
export function realmBackdropReady(textures: Phaser.Textures.TextureManager, realm: RealmDef): boolean {
  const def = getScene(realm.id);
  return def ? textures.exists(def.atlas) : textures.exists(realm.background.key);
}

/** Queues the realm's backdrop on the scene's loader. Returns false when nothing needed loading. */
export function queueRealmBackdrop(scene: Phaser.Scene, realm: RealmDef): boolean {
  if (realmBackdropReady(scene.textures, realm)) return false;
  const base = import.meta.env.BASE_URL;
  const def = getScene(realm.id);
  if (def) scene.load.atlas(def.atlas, `${base}assets/backgrounds/${def.atlas}.png`, `${base}assets/backgrounds/${def.atlas}.json`);
  else scene.load.image(realm.background.key, `${base}${realm.background.path}`);
  return true;
}

/** Queues the flat painted image used when a realm's layered scene is missing or failed to load. */
export function queueFlatBackdrop(scene: Phaser.Scene, realm: RealmDef): boolean {
  if (scene.textures.exists(realm.background.key)) return false;
  scene.load.image(realm.background.key, `${import.meta.env.BASE_URL}${realm.background.path}`);
  return true;
}
