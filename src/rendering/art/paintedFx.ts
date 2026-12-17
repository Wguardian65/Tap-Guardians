/**
 * Optional painted WebP overrides for combat FX, slash trails, cosmetics and boss barriers.
 * Manifests under `public/assets/fx/` list only files that exist. Missing keys keep the
 * procedural textures from `fxTextures.ts` / drawn Graphics.
 *
 * Layout:
 * - `assets/fx/manifest.json` → `{ "painted": ["fx-slash", ...] }` files `fx-slash.webp`
 * - `assets/fx/trails/manifest.json` → `{ "painted": ["steel-arc", ...] }` → texture `fx-trail-steel-arc`
 * - `assets/fx/cosmetics/manifest.json` → `{ "painted": ["eternity-aura", ...] }` → `fx-cos-…`
 * - `assets/fx/barriers/manifest.json` → `{ "painted": ["crystal", "shield", ...] }` → `fx-barrier-…`
 */

import type Phaser from 'phaser';

export type PaintedFxGroup = 'root' | 'trails' | 'cosmetics' | 'barriers';

const GROUP_PATH: Record<PaintedFxGroup, string> = {
  root: 'assets/fx',
  trails: 'assets/fx/trails',
  cosmetics: 'assets/fx/cosmetics',
  barriers: 'assets/fx/barriers',
};

const painted = new Map<PaintedFxGroup, Set<string>>();

/**
 * Painted ids that are not loaded at boot (Relic Vault set pieces: most players own none, and together they are
 * a few MB). `requestPaintedFx` loads one when it is first worn.
 */
const lazyIds = new Set<string>();
const requested = new Set<string>();

export function setLazyPaintedFx(ids: Iterable<string>): void {
  for (const id of ids) lazyIds.add(id);
}

/** Starts loading a lazily painted texture if it is listed and not loaded yet. The caller keeps its fallback meanwhile. */
export function requestPaintedFx(scene: Phaser.Scene, group: PaintedFxGroup, id: string): void {
  const texKey = textureKeyFor(group, id);
  if (scene.textures.exists(texKey) || requested.has(texKey) || !paintedFxHas(group, id)) return;
  requested.add(texKey);
  scene.load.image(texKey, paintedFxFileUrl(group, id));
  scene.load.once(`filecomplete-image-${texKey}`, () => requested.delete(texKey));
  if (!scene.load.isLoading()) scene.load.start();
}

function base(): string {
  return import.meta.env.BASE_URL;
}

export function trailTextureKey(trailId: string): string {
  return `fx-trail-${trailId}`;
}

export function cosmeticTextureKey(id: string): string {
  return `fx-cos-${id}`;
}

export function barrierTextureKey(kind: string): string {
  return `fx-barrier-${kind}`;
}

export function paintedFxHas(group: PaintedFxGroup, id: string): boolean {
  return painted.get(group)?.has(id) ?? false;
}

export function paintedFxFileUrl(group: PaintedFxGroup, fileStem: string): string {
  return `${base()}${GROUP_PATH[group]}/${fileStem}.webp`;
}

/** DOM preview URL when the trail is listed in the trails manifest. */
export function paintedTrailPreviewUrl(trailId: string): string | null {
  return paintedFxHas('trails', trailId) ? paintedFxFileUrl('trails', trailId) : null;
}

/** DOM preview URL for an exclusive cosmetic under fx/cosmetics. */
export function paintedCosmeticPreviewUrl(id: string): string | null {
  return paintedFxHas('cosmetics', id) ? paintedFxFileUrl('cosmetics', id) : null;
}

let domLoad: Promise<void> | null = null;

/** Fetch FX manifests for DOM previews (Shop). Safe alongside Phaser's loader path. */
export function loadPaintedFxDom(): Promise<void> {
  domLoad ??= (async () => {
    const groups: PaintedFxGroup[] = ['root', 'trails', 'cosmetics', 'barriers'];
    await Promise.all(
      groups.map(async (group) => {
        if (painted.has(group) && (painted.get(group)?.size ?? 0) > 0) return;
        try {
          const res = await fetch(`${base()}${GROUP_PATH[group]}/manifest.json`);
          const data = res.ok ? ((await res.json()) as { painted?: unknown }) : { painted: [] };
          const ids = Array.isArray(data.painted) ? data.painted.filter((x): x is string => typeof x === 'string') : [];
          painted.set(group, new Set(ids));
        } catch {
          if (!painted.has(group)) painted.set(group, new Set());
        }
      }),
    );
  })();
  return domLoad;
}

function textureKeyFor(group: PaintedFxGroup, id: string): string {
  if (group === 'root') return id;
  if (group === 'trails') return trailTextureKey(id);
  if (group === 'cosmetics') return cosmeticTextureKey(id);
  return barrierTextureKey(id);
}

/**
 * Queue painted FX images during BootScene.preload. Manifests load as JSON in the same
 * loader wave; each completion adds the listed WebPs so `ensureTexture` can skip them.
 */
export function queuePaintedFx(scene: Phaser.Scene): void {
  const b = base();
  const groups: PaintedFxGroup[] = ['root', 'trails', 'cosmetics', 'barriers'];

  for (const group of groups) {
    const manKey = `painted-fx-man-${group}`;
    scene.load.json(manKey, `${b}${GROUP_PATH[group]}/manifest.json`);
    scene.load.on(`filecomplete-json-${manKey}`, (_key: string, _type: string, data: { painted?: unknown }) => {
      const ids = Array.isArray(data?.painted) ? data.painted.filter((x): x is string => typeof x === 'string') : [];
      painted.set(group, new Set(ids));
      for (const id of ids) {
        const texKey = textureKeyFor(group, id);
        if (scene.textures.exists(texKey) || lazyIds.has(id)) continue;
        scene.load.image(texKey, paintedFxFileUrl(group, id));
      }
    });
  }

  scene.load.on('loaderror', (file: Phaser.Loader.File) => {
    if (typeof file.key === 'string' && file.key.startsWith('painted-fx-man-')) {
      const group = file.key.slice('painted-fx-man-'.length) as PaintedFxGroup;
      if (!painted.has(group)) painted.set(group, new Set());
    }
  });
}

export function hasTexture(scene: Phaser.Scene, key: string): boolean {
  return scene.textures.exists(key);
}
