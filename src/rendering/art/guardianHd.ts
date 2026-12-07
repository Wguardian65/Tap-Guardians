import { getItemBase } from '../../content/equipment';
import type { Item } from '../../simulation/state';
import type { RigBlueprint, PartSpec } from '../rig/types';
import { allGearTextures, wearableGearTextureKey } from './gearArt';

/** Minimal scene surface so unit tests never pull Phaser into Node. */
type LoadScene = {
  textures: { exists: (key: string) => boolean };
  load: { atlas: (key: string, textureURL: string, atlasURL: string) => void };
};

export interface GuardianHdLoadout {
  weapon?: Item | null;
  helmet?: Item | null;
  aura?: Item | null;
  armor?: Item | null;
  attackEffect?: Item | null;
  /** Vault cosmetics force the plain body so painted gear sheets can layer. */
  forcePlain?: boolean;
}

/** Kit id for a dressed armor painting (armed variant id; unarmed appends `-unarmed`). */
export type GuardianKitId = 'plain' | 'dawn' | 'moon' | 'ember' | 'watch' | 'ancient';
export type GuardianBodyId =
  | GuardianKitId
  | 'dawn-unarmed'
  | 'moon-unarmed'
  | 'ember-unarmed'
  | 'watch-unarmed'
  | 'ancient-unarmed';

/** Phaser atlas key for a painted Guardian body. */
export function guardianAtlasKey(body: GuardianBodyId = 'plain'): string {
  return `guardian-hd:${body}`;
}

export const GUARDIAN_HD_ATLAS = guardianAtlasKey('plain');
export const GUARDIAN_HD_FRAME = 'body';

/** World units per atlas pixel — matches companion HD scale (~250px tall). */
export const GUARDIAN_HD_IMG_SCALE = 0.5;
export const GUARDIAN_HD_HEIGHT = 250;
export const GUARDIAN_HD_WIDTH = 156;

/**
 * Per-body atlas crop for the canvas doll / HUD portrait.
 * Must match `body.frame` in `public/assets/guardian/hd/guardian-*.json`.
 * (Phaser battle actors already read those JSON atlases directly.)
 */
export const BODY_FRAMES: Record<GuardianBodyId, { x: number; y: number; w: number; h: number }> = {
  plain: { x: 99, y: 6, w: 313, h: 500 },
  dawn: { x: 6, y: 6, w: 299, h: 500 },
  moon: { x: 6, y: 6, w: 311, h: 500 },
  ember: { x: 6, y: 6, w: 309, h: 500 },
  watch: { x: 86, y: 6, w: 340, h: 500 },
  ancient: { x: 88, y: 6, w: 336, h: 500 },
  'dawn-unarmed': { x: 97, y: 7, w: 318, h: 499 },
  'moon-unarmed': { x: 98, y: 6, w: 315, h: 500 },
  'ember-unarmed': { x: 98, y: 6, w: 315, h: 500 },
  'watch-unarmed': { x: 91, y: 6, w: 330, h: 500 },
  'ancient-unarmed': { x: 87, y: 6, w: 337, h: 500 },
};

/** Armor baseId → dressed kit (armed/unarmed chosen from the weapon slot). */
const ARMOR_KIT: Record<string, Exclude<GuardianKitId, 'plain'>> = {
  'dawn-plate': 'dawn',
  'moon-mantle': 'moon',
  'ember-cuirass': 'ember',
  'watch-mail': 'watch',
  'ancient-plate': 'ancient',
};

const BODY_IDS: GuardianBodyId[] = [
  'plain',
  'dawn',
  'moon',
  'ember',
  'watch',
  'ancient',
  'dawn-unarmed',
  'moon-unarmed',
  'ember-unarmed',
  'watch-unarmed',
  'ancient-unarmed',
];

const dollImages = new Map<GuardianBodyId, HTMLImageElement>();
const dollReady = new Set<GuardianBodyId>();
const dollWaiters: Array<() => void> = [];

function withWeaponVariant(kit: Exclude<GuardianKitId, 'plain'>, loadout: GuardianHdLoadout): GuardianBodyId {
  // Armed paintings bake a weapon in; use the unarmed twin when the weapon slot is empty
  // or when the worn weapon is not from the same set (so it can overlay instead).
  if (!loadout.weapon) return `${kit}-unarmed` as GuardianBodyId;
  const armorSet = loadout.armor ? getItemBase(loadout.armor.baseId)?.setId ?? loadout.armor.setId : null;
  const weaponSet = getItemBase(loadout.weapon.baseId)?.setId ?? loadout.weapon.setId;
  if (armorSet && weaponSet === armorSet) return kit;
  return `${kit}-unarmed` as GuardianBodyId;
}

export function guardianBodyForLoadout(loadout: GuardianHdLoadout): GuardianBodyId {
  // Vault cosmetics force plain clothes so wearable overlays can show the chosen look.
  if (loadout.forcePlain) return 'plain';
  const armorId = loadout.armor?.baseId;
  if (armorId && ARMOR_KIT[armorId]) return withWeaponVariant(ARMOR_KIT[armorId], loadout);
  return 'plain';
}

/**
 * Wearable attachment points on the painted plain body (world units, feet at origin).
 * Uses procedural gear textures (not inventory HD icons), sized to sit on head / chest / hand.
 */
export const GEAR_ATTACH = {
  armor: { x: 1, y: -GUARDIAN_HD_HEIGHT * 0.56, ox: 0.5, oy: 0.42, imgScale: 0.48 },
  helmet: { x: 7, y: -GUARDIAN_HD_HEIGHT * 0.88, ox: 0.5, oy: 0.82, imgScale: 0.34 },
  weapon: { x: 40, y: -GUARDIAN_HD_HEIGHT * 0.32, ox: 0.5, oy: 0.9, imgScale: 0.5, rotation: -0.2 },
  aura: { x: 0, y: -GUARDIAN_HD_HEIGHT * 0.55, ox: 0.5, oy: 0.5, imgScale: 0.42 },
} as const;

export function guardianHdUrl(body: GuardianBodyId = 'plain', ext: 'png' | 'webp' = 'webp'): string {
  return `${import.meta.env.BASE_URL}assets/guardian/hd/guardian-${body}.${ext}`;
}

export function preloadGuardianHd(scene: LoadScene): void {
  const base = import.meta.env.BASE_URL;
  for (const body of BODY_IDS) {
    const key = guardianAtlasKey(body);
    if (scene.textures.exists(key)) continue;
    scene.load.atlas(key, `${base}assets/guardian/hd/guardian-${body}.webp`, `${base}assets/guardian/hd/guardian-${body}.json`);
  }
}

function finishDollWaiters(): void {
  for (const w of dollWaiters.splice(0)) w();
}

function loadDollBody(body: GuardianBodyId): Promise<HTMLImageElement | null> {
  if (dollReady.has(body)) return Promise.resolve(dollImages.get(body) ?? null);
  const existing = dollImages.get(body);
  if (existing) {
    // Cached decode can finish before a second waiter attaches — treat complete images as ready.
    if (existing.complete && existing.naturalWidth > 0) {
      dollReady.add(body);
      return Promise.resolve(existing);
    }
    return new Promise((resolve) => {
      const done = () => resolve(dollReady.has(body) ? dollImages.get(body) ?? null : null);
      dollWaiters.push(done);
      existing.addEventListener(
        'load',
        () => {
          dollReady.add(body);
          finishDollWaiters();
        },
        { once: true },
      );
      existing.addEventListener('error', () => finishDollWaiters(), { once: true });
    });
  }
  const img = new Image();
  dollImages.set(body, img);
  return new Promise((resolve) => {
    img.onload = () => {
      dollReady.add(body);
      finishDollWaiters();
      resolve(img);
    };
    img.onerror = () => {
      finishDollWaiters();
      resolve(null);
    };
    img.decoding = 'async';
    // Bodies ship as WebP atlases; requesting .png hits the SPA HTML fallback and blankens the doll.
    img.src = guardianHdUrl(body, 'webp');
  });
}

/** Kick off canvas doll image loads for every painted body. */
export function ensureGuardianHdImage(): Promise<HTMLImageElement | null> {
  return Promise.all(BODY_IDS.map((b) => loadDollBody(b))).then(() => dollImages.get('plain') ?? null);
}

export function guardianHdImage(body: GuardianBodyId = 'plain'): HTMLImageElement | null {
  if (!dollImages.has(body)) void loadDollBody(body);
  return dollReady.has(body) ? dollImages.get(body) ?? null : null;
}

export function guardianHdReady(scene: LoadScene): boolean {
  return BODY_IDS.every((b) => scene.textures.exists(guardianAtlasKey(b)));
}

/**
 * Painted Guardian body with invisible arm/head pivots so attack poses still work.
 * Matching set armor swaps to a dressed painting; otherwise HD gear overlays sit on
 * the plain body at torso-relative anchors so the pieces read as worn.
 */
export function guardianHdBlueprint(loadout: GuardianHdLoadout = {}): RigBlueprint {
  const body = guardianBodyForLoadout(loadout);
  const atlas = guardianAtlasKey(body);
  const kitBody = body !== 'plain';
  // Kit paintings bake matching gear. Overlay wearable procedural art on plain clothes,
  // and still overlay a mismatched weapon onto an unarmed kit body.
  const overlayArmor = !kitBody && !!loadout.armor;
  const overlayHelm = !kitBody && !!loadout.helmet;
  const overlayWeapon =
    (!!loadout.weapon && !kitBody) ||
    (!!loadout.weapon && typeof body === 'string' && body.endsWith('-unarmed'));

  const auraTex = loadout.aura ? wearableGearTextureKey(loadout.aura.baseId) : null;
  const armorTex = overlayArmor && loadout.armor ? wearableGearTextureKey(loadout.armor.baseId) : null;
  const helmTex = overlayHelm && loadout.helmet ? wearableGearTextureKey(loadout.helmet.baseId) : null;
  const weaponTex = overlayWeapon && loadout.weapon ? wearableGearTextureKey(loadout.weapon.baseId) : null;

  const parts: PartSpec[] = [];

  // Aura behind the body (root-level, drawn first).
  if (auraTex) {
    const auraRarity = loadout.aura?.rarity ?? 0;
    const glowBoost = Math.min(1, Math.max(0, auraRarity) / 10);
    const attach = GEAR_ATTACH.aura;
    parts.push({
      name: 'halo',
      tex: auraTex,
      x: attach.x,
      y: attach.y,
      ox: attach.ox,
      oy: attach.oy,
      imgScale: attach.imgScale + glowBoost * 0.06,
      blend: 'add',
      alpha: 0.72 + glowBoost * 0.22,
      noFlash: true,
      idle: { spin: 0.22 + glowBoost * 0.18, alpha: 0.1 + glowBoost * 0.12, alphaSpeed: 1.5 + glowBoost },
    });
  }

  parts.push({
    name: 'torso',
    tex: atlas,
    frame: GUARDIAN_HD_FRAME,
    imgScale: GUARDIAN_HD_IMG_SCALE,
    x: 0,
    y: 0,
    ox: 0.5,
    oy: 1.0,
    bend: true,
    idle: { x: 1.2, moveSpeed: 0.9, phase: 0.4 },
  });

  parts.push({
    name: 'glow',
    tex: atlas,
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

  // Invisible sockets kept for attack poses / trails.
  parts.push(
    { name: 'cape', tex: null, x: 0, y: -GUARDIAN_HD_HEIGHT * 0.7 },
    { name: 'legBack', tex: null, x: -10, y: -GUARDIAN_HD_HEIGHT * 0.28 },
    { name: 'legFront', tex: null, x: 12, y: -GUARDIAN_HD_HEIGHT * 0.28 },
    { name: 'armBack', tex: null, x: -36, y: -GUARDIAN_HD_HEIGHT * 0.42, rotation: 0.18 },
    {
      name: 'head',
      tex: null,
      x: 6,
      y: -GUARDIAN_HD_HEIGHT * 0.9,
      idle: { y: 0.5, moveSpeed: 2.0, rot: 0.01, rotSpeed: 1.1, phase: 0.5 },
    },
    { name: 'armFront', tex: null, x: 36, y: -GUARDIAN_HD_HEIGHT * 0.38, rotation: -0.12 },
  );

  // Gear overlays on the painted torso so HD sheets sit on head / chest / weapon hand.
  if (armorTex) {
    const attach = GEAR_ATTACH.armor;
    parts.push({
      name: 'armor',
      tex: armorTex,
      parent: 'torso',
      x: attach.x,
      y: attach.y,
      ox: attach.ox,
      oy: attach.oy,
      imgScale: attach.imgScale,
    });
  }

  if (helmTex) {
    const attach = GEAR_ATTACH.helmet;
    parts.push({
      name: 'helmet',
      tex: helmTex,
      parent: 'torso',
      x: attach.x,
      y: attach.y,
      ox: attach.ox,
      oy: attach.oy,
      imgScale: attach.imgScale,
    });
  }

  if (weaponTex) {
    const attach = GEAR_ATTACH.weapon;
    parts.push({
      name: 'weapon',
      tex: weaponTex,
      parent: 'torso',
      x: attach.x,
      y: attach.y,
      ox: attach.ox,
      oy: attach.oy,
      imgScale: attach.imgScale,
      rotation: attach.rotation,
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
      tip: { x: GEAR_ATTACH.weapon.x, y: -GUARDIAN_HD_HEIGHT * 0.72 },
      glows: [
        { x: -8, y: -GUARDIAN_HD_HEIGHT * 0.9, r: 10, color: '#6ff3ff', speed: 1.6, a: 0.35 },
        { x: 10, y: -GUARDIAN_HD_HEIGHT * 0.9, r: 10, color: '#6ff3ff', speed: 1.6, a: 0.35 },
      ],
    },
  };
}

/** Draw the painted body for this loadout into a 2D canvas (equipment doll / portrait). */
export function drawGuardianHdBody(ctx: CanvasRenderingContext2D, size: number, loadout: GuardianHdLoadout = {}): boolean {
  const body = guardianBodyForLoadout(loadout);
  const img = guardianHdImage(body);
  if (!img) return false;
  const frame = BODY_FRAMES[body];
  const scale = size / GUARDIAN_HD_HEIGHT;
  const dw = frame.w * GUARDIAN_HD_IMG_SCALE * scale;
  const dh = frame.h * GUARDIAN_HD_IMG_SCALE * scale;
  ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -dw / 2, -dh, dw, dh);
  return true;
}
