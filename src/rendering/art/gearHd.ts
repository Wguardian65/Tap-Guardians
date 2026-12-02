import type { Slot } from '../../content/equipment';

/** Canvas sizes for painted gear (match exported PNGs). */
export const GEAR_HD_SIZE: Record<Slot, { w: number; h: number }> = {
  weapon: { w: 180, h: 512 },
  helmet: { w: 256, h: 256 },
  armor: { w: 320, h: 360 },
  aura: { w: 384, h: 384 },
  attackEffect: { w: 128, h: 128 },
};

/**
 * Bases with a real PNG under `public/assets/guardian/hd/gear/`.
 * Add every new painted piece here or Phaser / inventory thumbs will 404.
 */
export const PAINTED_GEAR_IDS = [
  'abyssal-glaive',
  'ancient-plate',
  'corona-circlet',
  'corona-slash',
  'covenant-edge',
  'crimson-glass-aura',
  'dawn-blade',
  'dawn-helm',
  'dawn-plate',
  'eclipse-brand',
  'ember-aura',
  'ember-brand',
  'ember-crown',
  'ember-cuirass',
  'foamwake-trail',
  'frost-halo',
  'gilded-nimbus',
  'greatsword',
  'heart-of-eternity',
  'iron-helm',
  'moon-circlet',
  'moon-mantle',
  'moon-saber',
  'pearl-diadem',
  'relic-cuirass',
  'reliquary-halo',
  'sanctum-slash',
  'shardedge',
  'solar-wake',
  'stained-mitre',
  'star-edge',
  'star-halo',
  'thronebreaker-crown',
  'tideglass-mail',
  'umbra-plate',
  'visor',
  'war-glaive',
  'watch-mail',
] as const;

const PAINTED = new Set<string>(PAINTED_GEAR_IDS);

type LoadScene = {
  textures: { exists: (key: string) => boolean };
  load: { image: (key: string, url: string) => void };
};

const images = new Map<string, HTMLImageElement>();
const ready = new Set<string>();

export function gearHdUrl(baseId: string): string {
  return `${import.meta.env.BASE_URL}assets/guardian/hd/gear/${baseId}.png`;
}

export function hasPaintedGear(baseId: string): boolean {
  return PAINTED.has(baseId);
}

/** Queue Phaser image loads for painted gear (keys match `gear:${id}`). */
export function preloadGearHd(scene: LoadScene): void {
  for (const id of PAINTED_GEAR_IDS) {
    const key = `gear:${id}`;
    if (scene.textures.exists(key)) continue;
    scene.load.image(key, gearHdUrl(id));
  }
}

/** Preload painted gear into HTMLImages for canvas doll / portrait. */
export function ensureGearHdImages(): Promise<void> {
  const pending: Promise<void>[] = [];
  for (const id of PAINTED_GEAR_IDS) {
    if (ready.has(id) || images.has(id)) continue;
    const img = new Image();
    images.set(id, img);
    pending.push(
      new Promise<void>((resolve) => {
        img.onload = () => {
          ready.add(id);
          resolve();
        };
        img.onerror = () => resolve();
        img.decoding = 'async';
        img.src = gearHdUrl(id);
      }),
    );
  }
  return Promise.all(pending).then(() => undefined);
}

export function paintedGearImage(baseId: string): HTMLImageElement | null {
  if (!PAINTED.has(baseId)) return null;
  if (!images.has(baseId)) void ensureGearHdImages();
  return ready.has(baseId) ? images.get(baseId) ?? null : null;
}
