/**
 * Optional painted WebP icons for Skills, Rift Boons, Tower, Journal and Leaderboard.
 * Each group lists ready files in `public/assets/ui/<group>/manifest.json` as `{ "painted": ["id", ...] }`.
 * Missing ids keep the drawn SVG. Manifests load once at start-up.
 */

export type ArtGroup =
  | 'skills/paths'
  | 'skills/nodes'
  | 'skills/stats'
  | 'skills/trees'
  | 'skills/rebirth'
  | 'skills/ascension'
  | 'companions/evolved'
  | 'daily'
  | 'offline'
  | 'rift/boon-families'
  | 'rift/fusions'
  | 'tower'
  | 'journal/achievements'
  | 'journal/titles'
  | 'ranks'
  | 'hud'
  | 'arcade'
  | 'shop'
  | 'cosmetics'
  | 'season'
  | 'arena'
  | 'stories';

const GROUPS: ArtGroup[] = [
  'skills/paths',
  'skills/nodes',
  'skills/stats',
  'skills/trees',
  'skills/rebirth',
  'skills/ascension',
  'companions/evolved',
  'daily',
  'offline',
  'rift/boon-families',
  'rift/fusions',
  'tower',
  'journal/achievements',
  'journal/titles',
  'ranks',
  'hud',
  'arcade',
  'shop',
  'cosmetics',
  'season',
  'arena',
  'stories',
];

const painted = new Map<ArtGroup, Set<string>>();
const readyListeners = new Set<() => void>();
let loadPromise: Promise<void> | null = null;
let ready = false;

function base(): string {
  return import.meta.env.BASE_URL;
}

function manifestUrl(group: ArtGroup): string {
  return `${base()}assets/ui/${group}/manifest.json`;
}

export function paintedAssetUrl(group: ArtGroup, id: string): string {
  return `${base()}assets/ui/${group}/${id}.webp`;
}

/** Synchronous: null until manifests load, or when the id is not listed. */
export function paintedUrl(group: ArtGroup, id: string): string | null {
  const set = painted.get(group);
  if (!set || !set.has(id)) return null;
  return paintedAssetUrl(group, id);
}

export function onPaintedArtReady(cb: () => void): () => void {
  readyListeners.add(cb);
  if (ready) cb();
  return () => {
    readyListeners.delete(cb);
  };
}

function notifyReady(): void {
  ready = true;
  for (const cb of [...readyListeners]) cb();
}

async function fetchManifest(group: ArtGroup): Promise<void> {
  try {
    const res = await fetch(manifestUrl(group));
    const data = res.ok ? ((await res.json()) as { painted?: unknown }) : { painted: [] };
    const ids = Array.isArray(data.painted) ? data.painted.filter((x): x is string => typeof x === 'string') : [];
    painted.set(group, new Set(ids));
  } catch {
    painted.set(group, new Set());
  }
}

/** Load every group manifest once. Safe to call repeatedly. */
export function loadPaintedArt(): Promise<void> {
  loadPromise ??= Promise.all(GROUPS.map(fetchManifest)).then(() => {
    notifyReady();
  });
  return loadPromise;
}

function makeImg(url: string): HTMLImageElement {
  const img = document.createElement('img');
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = '';
  img.draggable = false;
  img.src = url;
  return img;
}

/**
 * Fill an existing icon slot: painted `<img>` when listed, otherwise the SVG markup.
 * Prefer calling this on every panel refresh so late-loaded manifests swap in without rebuilding the tree.
 */
export function fillArtSlot(el: HTMLElement, group: ArtGroup, id: string, svgHtml: string): void {
  const url = paintedUrl(group, id);
  if (url) {
    el.classList.add('is-painted');
    const existing = el.firstElementChild;
    if (existing instanceof HTMLImageElement && existing.getAttribute('src') === url && el.childElementCount === 1) return;
    el.replaceChildren(makeImg(url));
    return;
  }
  el.classList.remove('is-painted');
  if (el.innerHTML !== svgHtml) el.innerHTML = svgHtml;
}

/** Try groups in order; first painted hit wins, else the SVG. */
export function fillArtSlotChain(el: HTMLElement, choices: { group: ArtGroup; id: string }[], svgHtml: string): void {
  for (const choice of choices) {
    const url = paintedUrl(choice.group, choice.id);
    if (url) {
      el.classList.add('is-painted');
      const existing = el.firstElementChild;
      if (existing instanceof HTMLImageElement && existing.getAttribute('src') === url && el.childElementCount === 1) return;
      el.replaceChildren(makeImg(url));
      return;
    }
  }
  el.classList.remove('is-painted');
  if (el.innerHTML !== svgHtml) el.innerHTML = svgHtml;
}

/** Build a new slot that starts as SVG and upgrades when painted art arrives. */
export function artOrSvg(group: ArtGroup, id: string, svgHtml: string, cls: string): HTMLElement {
  const el = document.createElement('span');
  el.className = cls;
  el.setAttribute('aria-hidden', 'true');
  fillArtSlot(el, group, id, svgHtml);
  onPaintedArtReady(() => fillArtSlot(el, group, id, svgHtml));
  return el;
}
