import { h, type El } from './dom';
import { fillArtSlot } from './paintedArt';

/**
 * Evolution Essence's icon: a violet crystal drop drawn in code, replaced by the painting at
 * public/assets/ui/hud/essence.webp once it is listed in that folder's manifest.
 */
export const ESSENCE_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ess-g" x1="0" y1="0" x2="0" y2="1">' +
  '<stop offset="0" stop-color="#f1dcff"/><stop offset="0.55" stop-color="#b37bff"/><stop offset="1" stop-color="#5a2fb8"/></linearGradient></defs>' +
  '<path d="M12 2.2c3.4 4.4 6.6 8.3 6.6 12a6.6 6.6 0 0 1-13.2 0c0-3.7 3.2-7.6 6.6-12z" fill="url(#ess-g)" stroke="#2a1458" stroke-width="1.1"/>' +
  '<path d="M9.2 13.4c.2-1.9 1.3-3.8 2.6-5.6" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/></svg>';

/** A small Essence icon (painted when available). */
export function essenceIcon(cls = 'essence-icon'): El {
  const el = h('span', { class: cls, 'aria-hidden': 'true' });
  fillArtSlot(el, 'hud', 'essence', ESSENCE_SVG);
  return el;
}
