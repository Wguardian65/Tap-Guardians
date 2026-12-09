/**
 * Treasure chests drawn as SVG, one look per tier. The lid is its own group (`.chest-lid`) so the reveal can shake the
 * chest and throw the lid open; the inside glow (`.chest-inner`) lights up when it does. Placeholder art in code, easy
 * to swap for painted images later (see ASSETS.md).
 */

interface ChestPalette {
  /** Body and lid planks, light to dark. */
  wood: [string, string, string];
  /** Straps, rims, corners and lock, light to dark. */
  metal: [string, string, string];
  /** Gems on the lid, or none. */
  gem?: string;
  /** Inside light when the lid opens. */
  glow: string;
  /** Extra sparkle on the lid. */
  stars?: boolean;
}

const PALETTES: Record<string, ChestPalette> = {
  wooden: { wood: ['#b77a3e', '#87522a', '#4f2d14'], metal: ['#a7adb6', '#6b717b', '#33363d'], glow: '#ffd88a' },
  bronze: { wood: ['#9a4f2c', '#6e3119', '#3c180a'], metal: ['#ffc58a', '#d9824a', '#7a3e17'], glow: '#ffb067' },
  silver: { wood: ['#4f6286', '#33405e', '#1a2136'], metal: ['#ffffff', '#c7d3e0', '#6d7b8e'], gem: '#5aa8ff', glow: '#bfe0ff' },
  golden: { wood: ['#a3282f', '#6f1820', '#3a0a10'], metal: ['#fff1b0', '#f2bd3c', '#94600e'], gem: '#ff4f5e', glow: '#ffe28a' },
  celestial: { wood: ['#5a2f96', '#3a1d6a', '#1c0c3a'], metal: ['#fff0fd', '#ff9bf0', '#9b4ea0'], gem: '#7dffe8', glow: '#ffd1f8', stars: true },
};

let uid = 0;

/** The SVG markup for one chest. Sized by CSS (viewBox 0 0 120 112). */
export function chestSvg(tierId: string): string {
  const p = PALETTES[tierId] ?? PALETTES.wooden;
  const id = `ch${++uid}`;
  const [w1, w2, w3] = p.wood;
  const [m1, m2, m3] = p.metal;
  const gems = p.gem
    ? `<g class="chest-gems">
        <path d="M60 25 l5 5 -5 5 -5 -5z" fill="url(#${id}g)" stroke="${m3}" stroke-width="0.8"/>
        <circle cx="36" cy="33" r="2.6" fill="url(#${id}g)" stroke="${m3}" stroke-width="0.6"/>
        <circle cx="84" cy="33" r="2.6" fill="url(#${id}g)" stroke="${m3}" stroke-width="0.6"/>
      </g>`
    : '';
  const stars = p.stars
    ? `<g class="chest-stars" fill="#fff">
        <path d="M24 30 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z"/>
        <path d="M96 27 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8z"/>
        <path d="M74 21 l0.6 1.4 1.4 0.6 -1.4 0.6 -0.6 1.4 -0.6 -1.4 -1.4 -0.6 1.4 -0.6z"/>
      </g>`
    : '';
  return `<svg class="chest-svg" viewBox="0 0 120 112" aria-hidden="true">
  <defs>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w1}"/><stop offset="0.55" stop-color="${w2}"/><stop offset="1" stop-color="${w3}"/></linearGradient>
    <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w1}"/><stop offset="1" stop-color="${w2}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m1}"/><stop offset="0.45" stop-color="${m2}"/><stop offset="1" stop-color="${m3}"/></linearGradient>
    <linearGradient id="${id}mv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m1}"/><stop offset="0.5" stop-color="${m2}"/><stop offset="1" stop-color="${m3}"/></linearGradient>
    <radialGradient id="${id}g" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#fff"/><stop offset="0.35" stop-color="${p.gem ?? m1}"/><stop offset="1" stop-color="#101020"/></radialGradient>
    <radialGradient id="${id}i" cx="0.5" cy="1" r="0.9"><stop offset="0" stop-color="#fff"/><stop offset="0.3" stop-color="${p.glow}"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse class="chest-shadow" cx="60" cy="104" rx="50" ry="6" fill="#000" opacity="0.45"/>
  <ellipse class="chest-inner" cx="60" cy="50" rx="46" ry="26" fill="url(#${id}i)"/>
  <g class="chest-body">
    <rect x="12" y="50" width="96" height="50" rx="4" fill="url(#${id}w)" stroke="${w3}" stroke-width="1.5"/>
    <path d="M14 66 H106 M14 83 H106" stroke="${w3}" stroke-opacity="0.55" stroke-width="1.2"/>
    <path d="M14 62 H106" stroke="#fff" stroke-opacity="0.08" stroke-width="1"/>
    <rect x="24" y="50" width="9" height="50" fill="url(#${id}mv)" stroke="${m3}" stroke-width="0.8"/>
    <rect x="87" y="50" width="9" height="50" fill="url(#${id}mv)" stroke="${m3}" stroke-width="0.8"/>
    <rect x="10" y="95" width="100" height="7" rx="2" fill="url(#${id}m)" stroke="${m3}" stroke-width="0.8"/>
    <path d="M10 96 v-10 l8 0 0 -6 -8 0z M110 96 v-10 l-8 0 0 -6 8 0z" fill="url(#${id}m)" stroke="${m3}" stroke-width="0.6"/>
    <circle cx="28.5" cy="73" r="1.4" fill="${m3}"/><circle cx="91.5" cy="73" r="1.4" fill="${m3}"/>
    <circle cx="28.5" cy="90" r="1.4" fill="${m3}"/><circle cx="91.5" cy="90" r="1.4" fill="${m3}"/>
    <rect x="49" y="50" width="22" height="24" rx="3" fill="url(#${id}m)" stroke="${m3}" stroke-width="1"/>
    <path d="M60 57 a3.4 3.4 0 1 1 -0.01 0z M58.4 62 h3.2 l1 7 h-5.2z" fill="#140a06"/>
  </g>
  <g class="chest-lid">
    <path d="M12 52 V38 Q12 17 60 15 Q108 17 108 38 V52 Z" fill="url(#${id}l)" stroke="${w3}" stroke-width="1.5"/>
    <path d="M14 40 Q60 30 106 40" stroke="${w3}" stroke-opacity="0.5" stroke-width="1.2" fill="none"/>
    <path d="M22 26 Q60 16 98 26" stroke="#fff" stroke-opacity="0.18" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M24 52 V27 Q28 22 33 21 V52z" fill="url(#${id}mv)" stroke="${m3}" stroke-width="0.8"/>
    <path d="M87 52 V21 Q92 22 96 27 V52z" fill="url(#${id}mv)" stroke="${m3}" stroke-width="0.8"/>
    <rect x="10" y="46" width="100" height="7" rx="2" fill="url(#${id}m)" stroke="${m3}" stroke-width="0.8"/>
    <path d="M52 46 h16 v8 a8 8 0 0 1 -16 0z" fill="url(#${id}m)" stroke="${m3}" stroke-width="0.8"/>
    ${gems}
    ${stars}
  </g>
</svg>`;
}

/**
 * Painted chests: public/assets/ui/chests/<tier>.webp (closed) and <tier>-open.webp (open), used for every tier listed
 * in public/assets/ui/chests/manifest.json (`{"painted": ["wooden", ...]}`). Other tiers keep the drawn SVG. The manifest
 * is read once per session.
 */
let manifest: Promise<Set<string>> | null = null;

function paintedUrl(tierId: string, open: boolean): string {
  return `${import.meta.env.BASE_URL}assets/ui/chests/${tierId}${open ? '-open' : ''}.webp`;
}

function hasPainted(tierId: string): Promise<boolean> {
  manifest ??= fetch(`${import.meta.env.BASE_URL}assets/ui/chests/manifest.json`)
    .then((r) => (r.ok ? r.json() : { painted: [] }))
    .then((m: { painted?: unknown }) => new Set(Array.isArray(m.painted) ? m.painted.filter((x): x is string => typeof x === 'string') : []))
    .catch(() => new Set<string>());
  return manifest.then((set) => set.has(tierId));
}

/** A chest as an element: the drawn SVG, swapped for the painted pair (closed and open) once they load. */
export function chestArt(tierId: string, className = 'chest-art'): HTMLElement {
  const span = document.createElement('span');
  span.className = className;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = chestSvg(tierId);
  void hasPainted(tierId).then((ok) => {
    if (!ok) return;
    span.classList.add('chest-art--painted');
    span.innerHTML =
      `<img class="chest-img chest-img--closed" src="${paintedUrl(tierId, false)}" alt="" draggable="false" />` +
      `<img class="chest-img chest-img--open" src="${paintedUrl(tierId, true)}" alt="" draggable="false" />`;
  });
  return span;
}
