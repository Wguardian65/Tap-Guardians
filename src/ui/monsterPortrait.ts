import { h, type El } from './dom';

/**
 * A monster's painted portrait for the interface, cut from its HD battle sheet (the `body` frame of
 * assets/monsters/hd/<id>.json). The sheet is the same file the battlefield loads, so the browser
 * usually has it already. Shows a soft silhouette until the art arrives.
 */

interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  sheetW: number;
  sheetH: number;
}

const frames = new Map<string, Promise<Frame | null>>();

function loadFrame(id: string): Promise<Frame | null> {
  let p = frames.get(id);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}assets/monsters/hd/${id}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { frames?: Record<string, { frame: { x: number; y: number; w: number; h: number } }>; meta?: { size?: { w: number; h: number } } } | null) => {
        const f = d?.frames?.body?.frame;
        const size = d?.meta?.size;
        return f && size ? { x: f.x, y: f.y, w: f.w, h: f.h, sheetW: size.w, sheetH: size.h } : null;
      })
      .catch(() => null);
    frames.set(id, p);
  }
  return p;
}

/** Monster ids may carry a prefix in battle (champion:, guardian:); the art uses the plain id. */
const artId = (monsterId: string) => monsterId.replace(/^(champion|guardian):/, '');

/** Points an existing portrait element at another monster. */
export function setMonsterPortrait(el: El, monsterId: string): void {
  const id = artId(monsterId);
  if (el.dataset.monster === id) return;
  el.dataset.monster = id;
  el.classList.remove('monster-portrait--ready');
  el.style.backgroundImage = '';
  void loadFrame(id).then((f) => {
    if (!f || el.dataset.monster !== id) return;
    // Percent sizes and positions scale the sheet so the body frame fills the element exactly.
    el.style.aspectRatio = `${f.w} / ${f.h}`;
    el.style.backgroundImage = `url("${import.meta.env.BASE_URL}assets/monsters/hd/${id}.webp")`;
    el.style.backgroundSize = `${(f.sheetW / f.w) * 100}% ${(f.sheetH / f.h) * 100}%`;
    el.style.backgroundPosition = `${f.sheetW === f.w ? 0 : (f.x / (f.sheetW - f.w)) * 100}% ${f.sheetH === f.h ? 0 : (f.y / (f.sheetH - f.h)) * 100}%`;
    el.classList.add('monster-portrait--ready');
  });
}

export function monsterPortrait(monsterId: string, className = ''): El {
  const el = h('div', { class: `monster-portrait ${className}`.trim(), role: 'img' });
  setMonsterPortrait(el, monsterId);
  return el;
}

/** The painted backdrop of a realm, for card backgrounds. */
export function realmBackdropUrl(realmId: string): string {
  return `${import.meta.env.BASE_URL}assets/backgrounds/${realmId}.jpg`;
}
