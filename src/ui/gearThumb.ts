import { getGearLook } from '../content/gearLooks';
import { SLOT_INFO, type Slot } from '../content/equipment';
import { gearHdUrl, hasPaintedGear } from '../rendering/art/gearHd';
import { h, icon, type El } from './dom';

/** Inventory / Vault preview thumbnail for a gear base. */
export function gearThumb(baseId: string, slot: Slot, opts: { className?: string; rarityColor?: string } = {}): El {
  const cls = opts.className ?? 'gear-thumb';
  const look = getGearLook(baseId);
  const parts: string[] = [];
  if (opts.rarityColor) parts.push(`--rarity:${opts.rarityColor}`);
  if (look) {
    parts.push(`--thumb-a:${look.primary}`);
    parts.push(`--thumb-b:${look.secondary}`);
    parts.push(`--thumb-glow:${look.glow ?? look.secondary}`);
  }
  const style = parts.join(';');
  if (hasPaintedGear(baseId)) {
    return h('span', { class: `${cls} gear-thumb--art`, style, 'aria-hidden': 'true' }, [
      h('img', { class: 'gear-thumb-img', src: gearHdUrl(baseId), alt: '', draggable: 'false', loading: 'lazy' }),
    ]);
  }
  const slotIcon = SLOT_INFO[slot]?.icon ?? 'sword';
  return h('span', { class: `${cls} gear-thumb--fallback`, style, 'aria-hidden': 'true' }, [
    h('span', { class: 'gear-thumb-glow' }),
    icon(slotIcon, 'icon gear-thumb-icon'),
  ]);
}
