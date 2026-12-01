import { GEAR_LOOKS } from '../../content/gearLooks';
import type { Slot } from '../../content/equipment';

/** Canvas sizes for painted gear (match exported PNGs). */
export const GEAR_HD_SIZE: Record<Exclude<Slot, 'attackEffect'>, { w: number; h: number }> = {
  weapon: { w: 180, h: 512 },
  helmet: { w: 256, h: 256 },
  armor: { w: 320, h: 360 },
  aura: { w: 384, h: 384 },
};

export const PAINTED_GEAR_IDS = Object.keys(GEAR_LOOKS).filter((id) => GEAR_LOOKS[id]?.slot !== 'attackEffect');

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
  return PAINTED_GEAR_IDS.includes(baseId);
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
  if (!images.has(baseId)) void ensureGearHdImages();
  return ready.has(baseId) ? images.get(baseId) ?? null : null;
}
