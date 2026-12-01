import type { Item } from '../../simulation/state';
import type { RigBlueprint, PartSpec } from '../rig/types';
import { allGearTextures, gearTextureKey, WEAPON_GRIP_Y } from './gearArt';

/** Minimal scene surface so unit tests never pull Phaser into Node. */
type LoadScene = {
  textures: { exists: (key: string) => boolean };
  load: { atlas: (key: string, textureURL: string, atlasURL: string) => void };
};

export interface GuardianHdLoadout {
  weapon?: Item | null;
  helmet?: Item | null;
  armor?: Item | null;
  aura?: Item | null;
  attackEffect?: Item | null;
}

/** Phaser atlas key for the painted plain-clothes Guardian. */
export const GUARDIAN_HD_ATLAS = 'guardian-hd:plain';
export const GUARDIAN_HD_FRAME = 'body';

/** World units per atlas pixel — matches companion HD scale (~250px tall). */
export const GUARDIAN_HD_IMG_SCALE = 0.5;
export const GUARDIAN_HD_HEIGHT = 250;
export const GUARDIAN_HD_WIDTH = 156;

const BODY_FRAME_H = 500;
const BODY_FRAME_W = 313;

let dollImage: HTMLImageElement | null = null;
let dollReady = false;
const dollWaiters: Array<() => void> = [];

/** Public URL for the painted Guardian (PNG for canvas doll; WebP atlas for Phaser). */
export function guardianHdUrl(ext: 'png' | 'webp' = 'png'): string {
  return `${import.meta.env.BASE_URL}assets/guardian/hd/guardian-plain.${ext}`;
}

export function preloadGuardianHd(scene: LoadScene): void {
  if (scene.textures.exists(GUARDIAN_HD_ATLAS)) return;
  const base = import.meta.env.BASE_URL;
  scene.load.atlas(
    GUARDIAN_HD_ATLAS,
    `${base}assets/guardian/hd/guardian-plain.webp`,
    `${base}assets/guardian/hd/guardian-plain.json`,
  );
}

/** Kick off the canvas doll image load (safe to call many times). */
export function ensureGuardianHdImage(): Promise<HTMLImageElement | null> {
  if (dollReady && dollImage) return Promise.resolve(dollImage);
  if (dollImage) {
    return new Promise((resolve) => dollWaiters.push(() => resolve(dollImage)));
  }
  const img = new Image();
  dollImage = img;
  img.decoding = 'async';
  img.onload = () => {
    dollReady = true;
    for (const w of dollWaiters.splice(0)) w();
  };
  img.onerror = () => {
    dollImage = null;
    dollReady = false;
    for (const w of dollWaiters.splice(0)) w();
  };
  img.src = guardianHdUrl('png');
  return new Promise((resolve) => {
    if (dollReady) resolve(dollImage);
    else dollWaiters.push(() => resolve(dollImage));
  });
}

export function guardianHdImage(): HTMLImageElement | null {
  if (!dollImage) void ensureGuardianHdImage();
  return dollReady ? dollImage : null;
}

export function guardianHdReady(scene: LoadScene): boolean {
  return scene.textures.exists(GUARDIAN_HD_ATLAS);
}

/**
 * Painted Guardian body with invisible arm/head pivots so attack poses and gear overlays still work.
 * Armor / helm / weapon / aura layer on top of the painting.
 */
export function guardianHdBlueprint(loadout: GuardianHdLoadout = {}): RigBlueprint {
  const helmTex = loadout.helmet ? gearTextureKey(loadout.helmet.baseId) : null;
  const weaponTex = loadout.weapon ? gearTextureKey(loadout.weapon.baseId) : null;
  const auraTex = loadout.aura ? gearTextureKey(loadout.aura.baseId) : null;
  const armorTex = loadout.armor ? gearTextureKey(loadout.armor.baseId) : null;

  const parts: PartSpec[] = [];

  if (auraTex) {
    parts.push({
      name: 'halo',
      tex: auraTex,
      x: 0,
      y: -130,
      scale: 0.85,
      blend: 'add',
      alpha: 0.72,
      noFlash: true,
      idle: { spin: 0.28, alpha: 0.14, alphaSpeed: 1.8 },
    });
  }

  // Painted full body (feet at origin).
  parts.push({
    name: 'torso',
    tex: GUARDIAN_HD_ATLAS,
    frame: GUARDIAN_HD_FRAME,
    imgScale: GUARDIAN_HD_IMG_SCALE,
    x: 0,
    y: 0,
    ox: 0.5,
    oy: 1.0,
    bend: true,
    idle: { x: 1.2, moveSpeed: 0.9, phase: 0.4 },
  });

  // Soft additive breath on the painting (same trick as HD companions).
  parts.push({
    name: 'glow',
    tex: GUARDIAN_HD_ATLAS,
    frame: GUARDIAN_HD_FRAME,
    imgScale: GUARDIAN_HD_IMG_SCALE,
    parent: 'torso',
    x: 0,
    y: 0,
    ox: 0.5,
    oy: 1.0,
    blend: 'add',
    alpha: 0.06,
    noFlash: true,
    idle: { alpha: 0.04, alphaSpeed: 1.4 },
  });

  if (armorTex) {
    parts.push({
      name: 'armor',
      tex: armorTex,
      parent: 'torso',
      x: 0,
      y: -GUARDIAN_HD_HEIGHT * 0.52,
      ox: 0.5,
      oy: 0.55,
      scale: 0.72,
      alpha: 0.96,
    });
  }

  // Invisible pivots — attack styles and weapon trails still key off these names.
  parts.push(
    { name: 'cape', tex: null, x: 0, y: -GUARDIAN_HD_HEIGHT * 0.7 },
    { name: 'legBack', tex: null, x: -10, y: -GUARDIAN_HD_HEIGHT * 0.28 },
    { name: 'legFront', tex: null, x: 12, y: -GUARDIAN_HD_HEIGHT * 0.28 },
    { name: 'armBack', tex: null, x: -34, y: -GUARDIAN_HD_HEIGHT * 0.58, rotation: 0.25 },
    {
      name: 'head',
      tex: null,
      x: 2,
      y: -GUARDIAN_HD_HEIGHT * 0.88,
      idle: { y: 0.6, moveSpeed: 2.0, rot: 0.012, rotSpeed: 1.1, phase: 0.5 },
    },
    { name: 'armFront', tex: null, x: 38, y: -GUARDIAN_HD_HEIGHT * 0.56, rotation: -0.35 },
  );

  if (helmTex) {
    parts.push({
      name: 'helm',
      tex: helmTex,
      parent: 'head',
      x: 0,
      y: -18,
      ox: 0.5,
      oy: 0.55,
      scale: 0.7,
    });
  }

  if (weaponTex) {
    parts.push({
      name: 'weapon',
      tex: weaponTex,
      parent: 'armFront',
      x: 0,
      y: 58,
      ox: 0.5,
      oy: WEAPON_GRIP_Y,
      rotation: 1.05,
      scale: 0.92,
    });
  }

  return {
    textures: [...allGearTextures()],
    parts,
    height: GUARDIAN_HD_HEIGHT,
    width: GUARDIAN_HD_WIDTH,
    hover: 0,
    center: { x: 0, y: -GUARDIAN_HD_HEIGHT * 0.5 },
    radius: { x: 48, y: GUARDIAN_HD_HEIGHT * 0.34 },
    anchors: {
      muzzle: { x: 0, y: -GUARDIAN_HD_HEIGHT * 0.55 },
      glows: [
        { x: -8, y: -GUARDIAN_HD_HEIGHT * 0.9, r: 10, color: '#6ff3ff', speed: 1.6, a: 0.35 },
        { x: 10, y: -GUARDIAN_HD_HEIGHT * 0.9, r: 10, color: '#6ff3ff', speed: 1.6, a: 0.35 },
      ],
    },
  };
}

/** Draw the painted body into a 2D canvas (equipment doll / portrait). */
export function drawGuardianHdBody(ctx: CanvasRenderingContext2D, size: number): boolean {
  const img = guardianHdImage();
  if (!img) return false;
  const scale = size / GUARDIAN_HD_HEIGHT;
  const frame = { x: 6, y: 6, w: BODY_FRAME_W, h: BODY_FRAME_H };
  const dw = BODY_FRAME_W * GUARDIAN_HD_IMG_SCALE * scale;
  const dh = BODY_FRAME_H * GUARDIAN_HD_IMG_SCALE * scale;
  ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -dw / 2, -dh, dw, dh);
  return true;
}
