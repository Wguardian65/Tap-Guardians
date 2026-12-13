import { ICONS, type IconName } from './icons';
import { fillArtSlot, onPaintedArtReady } from './paintedArt';

export type El = HTMLElement;

/** HUD glyphs that may be swapped for painted WebPs under `public/assets/ui/hud/`. */
const PAINTED_HUD: ReadonlySet<IconName> = new Set([
  'sword',
  'crit',
  'shield',
  'skull',
  'lock',
  'flag',
  'armor',
  'aura',
  'trail',
  'heart',
]);

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v);
  }
  for (const c of children) el.append(c);
  return el;
}

export function icon(name: IconName, cls = 'icon'): El {
  const el = h('span', { class: cls, html: ICONS[name] });
  if (PAINTED_HUD.has(name)) {
    fillArtSlot(el, 'hud', name, ICONS[name]);
    onPaintedArtReady(() => fillArtSlot(el, 'hud', name, ICONS[name]));
  }
  return el;
}

/** Writes text only when it changed, to keep per-frame DOM work minimal. */
export function setText(el: El, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

export function setClass(el: El, cls: string, on: boolean): void {
  if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on);
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
