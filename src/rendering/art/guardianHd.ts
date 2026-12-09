import { getItemBase } from '../../content/equipment';
import type { Item } from '../../simulation/state';
import type { RigBlueprint, PartSpec } from '../rig/types';
import { allGearTextures, gearTextureKey } from './gearArt';
import { GEAR_HD_SIZE } from './gearHd';
import { FLAT_AURA_IDS } from './gearArtMeta';
import { PAINTED_ARMOR_BODIES } from './guardianArmorBodies';
import { GUARDIAN_GRIPS, type Grip } from './guardianGrips';
import { GUARDIAN_SKIN_BODIES } from './guardianSkinBodies';

/** Minimal scene surface so unit tests never pull Phaser into Node. */
type LoadScene = {
  textures: { exists: (key: string) => boolean };
  load: { atlas: (key: string, textureURL: string, atlasURL: string) => void };
};

export interface GuardianHdLoadout {
  /**
   * The Guardian's painted body (`guardian-<skin>.webp`). Set for every playable Guardian: gear then adds nothing
   * to the picture, and `weapon` is only the signature weapon held by a body painted empty-handed.
   */
  skin?: string;
  /** Rarity index whose glow, sparks and motes the Guardian shows. */
  fxRarity?: number;
  weapon?: Item | null;
  helmet?: Item | null;
  aura?: Item | null;
  armor?: Item | null;
  attackEffect?: Item | null;
  /** Vault cosmetics force the plain body so painted gear sheets can layer. */
  forcePlain?: boolean;
  /** Set while the painted armor body is still downloading: draw the fallback body meanwhile. */
  paintedBodyPending?: boolean;
}

/** Kit id for a dressed armor painting (armed variant id; unarmed appends `-unarmed`). */
export type GuardianKitId = 'plain' | 'dawn' | 'moon' | 'ember' | 'watch' | 'ancient';
/** Base bodies ship with the game; any other id is an armor base id from `PAINTED_ARMOR_BODIES`. */
export type GuardianBaseBodyId =
  | GuardianKitId
  | 'dawn-unarmed'
  | 'moon-unarmed'
  | 'ember-unarmed'
  | 'watch-unarmed'
  | 'ancient-unarmed';
export type GuardianBodyId = GuardianBaseBodyId | (string & {});

/** True when this armor has its own painting of the Guardian wearing it. */
export function hasPaintedArmorBody(armorBaseId: string | undefined | null): boolean {
  return !!armorBaseId && Object.prototype.hasOwnProperty.call(PAINTED_ARMOR_BODIES, armorBaseId);
}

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
export const BODY_FRAMES: Record<GuardianBaseBodyId, { x: number; y: number; w: number; h: number }> = {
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

/** Armor baseId → dressed kit (armed/unarmed chosen from the weapon / helm slots). */
const ARMOR_KIT: Record<string, Exclude<GuardianKitId, 'plain'>> = {
  'dawn-plate': 'dawn',
  'moon-mantle': 'moon',
  'ember-cuirass': 'ember',
  'watch-mail': 'watch',
  'ancient-plate': 'ancient',
};

/** Set id → dressed kit for partial set wear (helm / weapon alone still looks geared). */
const SET_KIT: Record<string, Exclude<GuardianKitId, 'plain'>> = {
  dawnforged: 'dawn',
  moonwoven: 'moon',
  emberlord: 'ember',
};

const KIT_SET: Partial<Record<Exclude<GuardianKitId, 'plain'>, string>> = {
  dawn: 'dawnforged',
  moon: 'moonwoven',
  ember: 'emberlord',
};

export function bodyFrame(body: GuardianBodyId): { x: number; y: number; w: number; h: number } {
  return (
    (BODY_FRAMES as Record<string, { x: number; y: number; w: number; h: number }>)[body] ??
    PAINTED_ARMOR_BODIES[body] ??
    GUARDIAN_SKIN_BODIES[body] ??
    BODY_FRAMES.plain
  );
}

/**
 * Standing height (atlas pixels) every Guardian is drawn at, about a companion's height, so each one stands as tall as
 * the next whatever size its sheet packed it at.
 */
const STANDING_H = 440;

/**
 * Scale that brings a Guardian's standing painting to `STANDING_H`. Sheets pack at different sizes (the widest attack
 * pose has to fit its cell), so without this some Guardians towered over the companions and others looked small.
 */
export function bodyDisplayScale(body: GuardianBodyId): number {
  return Math.min(1.25, Math.max(0.75, STANDING_H / bodyFrame(body).h));
}

/**
 * Bodies preloaded at boot: only the plain fallback shown while a Guardian's own painting downloads. Every
 * Guardian body loads on demand (see `loadGuardianBody` and `guardianHdImage`).
 */
const BODY_IDS: GuardianBaseBodyId[] = ['plain'];

const dollImages = new Map<GuardianBodyId, HTMLImageElement>();
const dollReady = new Set<GuardianBodyId>();
const dollWaiters: Array<() => void> = [];

function itemSetId(item: Item | null | undefined): string | null {
  if (!item) return null;
  return getItemBase(item.baseId)?.setId ?? item.setId ?? null;
}

function kitFromItem(item: Item | null | undefined): Exclude<GuardianKitId, 'plain'> | null {
  const setId = itemSetId(item);
  return setId ? (SET_KIT[setId] ?? null) : null;
}

function withWeaponVariant(kit: Exclude<GuardianKitId, 'plain'>, loadout: GuardianHdLoadout): GuardianBodyId {
  // Armed paintings bake matching helm + weapon. Prefer them whenever the worn helm or
  // weapon belongs to this kit so set pieces read as worn instead of floating stickers.
  const kitSet = KIT_SET[kit];
  if (!kitSet) {
    // Watch / Ancient have no set ids — keep the unarmed twin and overlay the real weapon art.
    return `${kit}-unarmed` as GuardianBodyId;
  }
  const weaponMatches = itemSetId(loadout.weapon) === kitSet;
  const helmMatches = itemSetId(loadout.helmet) === kitSet;
  if (weaponMatches || helmMatches) return kit;
  return `${kit}-unarmed` as GuardianBodyId;
}

export function guardianBodyForLoadout(loadout: GuardianHdLoadout): GuardianBodyId {
  if (loadout.skin) return loadout.paintedBodyPending ? 'plain' : loadout.skin;
  const armorId = loadout.armor?.baseId;
  // An armor painted on the Guardian wins, whether it is worn gear or a Vault look.
  if (hasPaintedArmorBody(armorId) && !loadout.paintedBodyPending) return armorId as string;
  // Other Vault looks have no painting yet: plain clothes rather than a pasted icon.
  if (loadout.forcePlain) return 'plain';
  if (armorId && ARMOR_KIT[armorId]) return withWeaponVariant(ARMOR_KIT[armorId], loadout);
  // Partial sets: a matching helm or weapon still swaps to the dressed painting.
  for (const item of [loadout.helmet, loadout.weapon]) {
    const kit = kitFromItem(item);
    if (kit) return withWeaponVariant(kit, loadout);
  }
  return 'plain';
}

/**
 * Attachment points for painted HD gear sheets (`gear:${id}` from preload).
 * imgScale is world-units-per-texture-pixel so 256–512px icons sit on the ~250px body
 * instead of covering half the figure.
 */
export const GEAR_ATTACH = {
  armor: {
    parent: 'torso' as const,
    x: 2,
    y: -GUARDIAN_HD_HEIGHT * 0.62,
    ox: 0.5,
    oy: 0.38,
    imgScale: 88 / GEAR_HD_SIZE.armor.h,
  },
  helmet: {
    parent: 'head' as const,
    x: 4,
    y: 8,
    ox: 0.54,
    oy: 0.56,
    imgScale: 46 / GEAR_HD_SIZE.helmet.h,
  },
  /**
   * Held weapon: gripped in the painted fist of each frame (`GUARDIAN_GRIPS`), drawn just behind the
   * body so the fingers close over the handle. The grip sits 12% up from the bottom of the sprite.
   */
  weapon: {
    parent: 'torso' as const,
    x: 0,
    y: 0,
    ox: 0.5,
    oy: 0.88,
    imgScale: 130 / GEAR_HD_SIZE.weapon.h,
    rotation: 0,
  },
  aura: {
    parent: null,
    x: 0,
    y: -GUARDIAN_HD_HEIGHT * 0.52,
    ox: 0.5,
    oy: 0.5,
    imgScale: 148 / GEAR_HD_SIZE.aura.h,
  },
} as const;

export function guardianHdUrl(body: GuardianBodyId = 'plain', ext: 'png' | 'webp' = 'webp'): string {
  return `${import.meta.env.BASE_URL}assets/guardian/hd/guardian-${body}.${ext}`;
}

/** Minimal loader surface for on-demand bodies (Phaser scene in the game, stubbed in tests). */
type LazyLoadScene = LoadScene & {
  load: LoadScene['load'] & { once: (event: string, fn: () => void) => void; start: () => void; isLoading: () => boolean };
};

const pendingBodies = new Map<string, Array<() => void>>();
/** Bodies whose download failed: never retried, so the Guardian stays on the fallback body. */
const failedBodies = new Set<string>();

/**
 * Makes sure a painted body's atlas is loaded. Returns true when it is ready now; otherwise starts the
 * download and calls `onReady` once it lands (or fails, so the caller can stop waiting).
 */
export function loadGuardianBody(scene: LazyLoadScene, body: GuardianBodyId, onReady: () => void): boolean {
  const key = guardianAtlasKey(body);
  if (scene.textures.exists(key)) return true;
  if (failedBodies.has(key)) return false;
  const waiting = pendingBodies.get(key);
  if (waiting) {
    waiting.push(onReady);
    return false;
  }
  pendingBodies.set(key, [onReady]);
  const base = import.meta.env.BASE_URL;
  scene.load.atlas(key, `${base}assets/guardian/hd/guardian-${body}.webp`, `${base}assets/guardian/hd/guardian-${body}.json`);
  scene.load.once('complete', () => {
    if (!scene.textures.exists(key)) failedBodies.add(key);
    for (const fn of pendingBodies.get(key) ?? []) fn();
    pendingBodies.delete(key);
  });
  if (!scene.load.isLoading()) scene.load.start();
  return false;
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
 * Matching set kits swap to dressed paintings (gear baked in). Everything else layers
 * the real HD inventory art on head / chest / weapon-hand sockets at body scale.
 */
export function guardianHdBlueprint(loadout: GuardianHdLoadout = {}): RigBlueprint {
  const body = guardianBodyForLoadout(loadout);
  const atlas = guardianAtlasKey(body);
  // Inventory icons are never pasted onto the body: they were painted front-on, not worn, so they always
  // looked stuck on. Armor shows through painted bodies; helmets wait for worn art (art-src/gear_art);
  // the weapon is held in the painted fist of every frame. Auras are light and still glow behind him.
  const overlayArmor = false;
  const overlayHelm = false;
  // Weapons are held: only bodies with a fist mapped for every frame (armed kits paint their own).
  const grips: Record<string, Grip> | undefined = GUARDIAN_GRIPS[body];
  const overlayWeapon = !!grips;

  // A Guardian's look is its painting: gear auras no longer glow behind it.
  const auraTex = loadout.aura && !loadout.skin ? gearTextureKey(loadout.aura.baseId) : null;
  const armorTex = overlayArmor && loadout.armor ? gearTextureKey(loadout.armor.baseId) : null;
  const helmTex = overlayHelm && loadout.helmet ? gearTextureKey(loadout.helmet.baseId) : null;
  const weaponTex = overlayWeapon && loadout.weapon ? gearTextureKey(loadout.weapon.baseId) : null;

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
      imgScale: attach.imgScale + glowBoost * 0.05,
      blend: 'add',
      alpha: 0.72 + glowBoost * 0.22,
      noFlash: true,
      // Art that is not a round ring would wobble if spun, so it only pulses.
      idle: {
        spin: FLAT_AURA_IDS.has(loadout.aura?.baseId ?? '') ? 0 : 0.22 + glowBoost * 0.18,
        alpha: 0.1 + glowBoost * 0.12,
        alphaSpeed: 1.5 + glowBoost,
      },
    });
  }

  // Solid atlas images (not bend ropes): with HD gear overlays the rope path was dropping the
  // body in battle while helm/weapon images still drew, leaving floating gear.
  const imgScale = GUARDIAN_HD_IMG_SCALE * bodyDisplayScale(body);
  parts.push({
    name: 'torso',
    tex: atlas,
    frame: GUARDIAN_HD_FRAME,
    imgScale,
    x: 0,
    y: 0,
    ox: 0.5,
    oy: 1.0,
    idle: { x: 1.2, moveSpeed: 0.9, phase: 0.4 },
  });

  parts.push({
    name: 'glow',
    tex: atlas,
    frame: GUARDIAN_HD_FRAME,
    imgScale,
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

  // Invisible sockets kept for attack poses / trails / gear anchors.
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

  if (armorTex) {
    const attach = GEAR_ATTACH.armor;
    parts.push({
      name: 'armor',
      tex: armorTex,
      parent: attach.parent,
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
      parent: attach.parent,
      x: attach.x,
      y: attach.y,
      ox: attach.ox,
      oy: attach.oy,
      imgScale: attach.imgScale,
    });
  }

  const rest = grips?.[GUARDIAN_HD_FRAME];
  if (weaponTex && grips && rest) {
    const attach = GEAR_ATTACH.weapon;
    parts.push({
      name: 'weapon',
      tex: weaponTex,
      parent: attach.parent,
      behind: true,
      x: rest.x,
      y: rest.y,
      ox: attach.ox,
      oy: attach.oy,
      imgScale: attach.imgScale,
      rotation: rest.rot,
      frameAnchors: grips,
    });
  }

  // Trail and bolt anchor: the blade tip of the resting grip, or the front fist when empty-handed.
  const bladeLen = GEAR_HD_SIZE.weapon.h * GEAR_ATTACH.weapon.imgScale * GEAR_ATTACH.weapon.oy * 0.85;
  const hold = rest ?? { x: 44, y: -GUARDIAN_HD_HEIGHT * 0.5, rot: 0.2 };
  const tipX = hold.x + Math.sin(hold.rot) * bladeLen;
  const tipY = hold.y - Math.cos(hold.rot) * bladeLen;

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
      tip: { x: tipX, y: tipY },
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
  const frame = bodyFrame(body);
  const scale = (size / GUARDIAN_HD_HEIGHT) * bodyDisplayScale(body);
  const dw = frame.w * GUARDIAN_HD_IMG_SCALE * scale;
  const dh = frame.h * GUARDIAN_HD_IMG_SCALE * scale;
  ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -dw / 2, -dh, dw, dh);
  return true;
}
