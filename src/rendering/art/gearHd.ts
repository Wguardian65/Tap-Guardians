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
  'abyss-lamellar',
  'abyssal-glaive',
  'admiral-bicorne',
  'aftershock-trail',
  'ancient-plate',
  'ash-mask',
  'ash-slash',
  'ash-veil',
  'ashen-solar-arc',
  'azure-arc',
  'bell-hammer',
  'blizzard-wake',
  'bloom-helm',
  'brass-stormplate',
  'briar-circlet',
  'brine-cutlass',
  'brine-wake',
  'cantor-helm',
  'char-plate',
  'charge-nimbus',
  'choir-mask',
  'cinder-edge',
  'cinder-harness',
  'coilbrand',
  'corona-circlet',
  'corona-slash',
  'covenant-edge',
  'crater-helm',
  'crimson-glass-aura',
  'crownglass-arc',
  'dawn-blade',
  'dawn-helm',
  'dawn-plate',
  'deepwake-arc',
  'dune-lamellar',
  'dusk-helm',
  'eclipse-brand',
  'ember-aura',
  'ember-brand',
  'ember-coil-trail',
  'ember-crown',
  'ember-cuirass',
  'emberdust-halo',
  'fall-hammer',
  'foamwake-trail',
  'forge-halo',
  'fracture-helm',
  'frost-halo',
  'gilded-nimbus',
  'glacier-crown',
  'glass-mitre',
  'glassfang-trail',
  'gloam-plate',
  'gloaming-arc',
  'grave-sunblade',
  'greatsword',
  'heart-of-eternity',
  'heat-haze',
  'hymn-slash',
  'iron-helm',
  'last-noon',
  'lightning-crest',
  'mere-trident',
  'meteor-plate',
  'meteor-slash',
  'mirage-cut',
  'moon-circlet',
  'moon-mantle',
  'moon-saber',
  'nave-plate',
  'night-petal-mail',
  'nightbloom-arc',
  'ossuary-plate',
  'peal-trail',
  'pearl-diadem',
  'permafrost-plate',
  'petal-rapier',
  'petal-wake',
  'pollen-halo',
  'pressure-crown',
  'regalia-cuirass',
  'regalia-sceptre',
  'relic-cuirass',
  'relic-fluteblade',
  'reliquary-halo',
  'requiem-halo',
  'resonant-halo',
  'rift-edge',
  'rift-plate',
  'rift-slash',
  'rime-arc',
  'rime-cleaver',
  'royal-corona',
  'salt-coat',
  'sanctum-slash',
  'saplight-halo',
  'scale-fang',
  'scale-glass-mail',
  'sepulchre-helm',
  'shardedge',
  'silent-depth',
  'solar-wake',
  'solargrave-plate',
  'spire-pike',
  'spray-nimbus',
  'stained-mitre',
  'star-edge',
  'star-halo',
  'star-trail',
  'starfall-halo',
  'storm-maul',
  'storm-streak',
  'sultan-scimitar',
  'tear-nimbus',
  'thicket-mail',
  'thornlance',
  'thronebreaker-crown',
  'tideglass-mail',
  'twilight-mantle',
  'umbra-plate',
  'veil-helm',
  'venom-mist',
  'visor',
  'void-rift',
  'war-glaive',
  'watch-mail',
  'wyrm-horns',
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
