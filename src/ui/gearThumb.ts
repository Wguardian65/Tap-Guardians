import { getGearLook } from '../content/gearLooks';
import { SLOT_INFO, type Slot } from '../content/equipment';
import { rarityFx, rarityFxById } from '../content/rarityFx';
import { gearHdUrl, hasPaintedGear } from '../rendering/art/gearHd';
import { h, icon, type El } from './dom';

export interface GearThumbOpts {
  className?: string;
  rarityColor?: string;
  /** Rarity index into `RARITIES`, or a rarity id string. Drives glow / sparks / corona. */
  rarity?: number | string;
  /** Prefer eager load inside scroll panels where lazy intersection can miss on phones. */
  eager?: boolean;
}

/** Inventory / Vault preview thumbnail for a gear base. */
export function gearThumb(baseId: string, slot: Slot, opts: GearThumbOpts = {}): El {
  const fx =
    typeof opts.rarity === 'number'
      ? rarityFx(opts.rarity)
      : typeof opts.rarity === 'string'
        ? rarityFxById(opts.rarity)
        : rarityFx(0);
  const cls = `${opts.className ?? 'gear-thumb'} gear-thumb--${fx.className}`;
  const look = getGearLook(baseId);
  const parts: string[] = [`--fx-glow:${fx.glow}`];
  if (opts.rarityColor) parts.push(`--rarity:${opts.rarityColor}`);
  if (look) {
    parts.push(`--thumb-a:${look.primary}`);
    parts.push(`--thumb-b:${look.secondary}`);
    parts.push(`--thumb-glow:${look.glow ?? look.secondary}`);
  }
  const style = parts.join(';');
  const layers: El[] = [];
  if (fx.corona) layers.push(h('span', { class: 'gear-thumb-corona', 'aria-hidden': 'true' }));
  if (fx.shimmer) layers.push(h('span', { class: 'gear-thumb-shimmer', 'aria-hidden': 'true' }));
  if (fx.sparks) {
    layers.push(
      h('span', { class: 'gear-thumb-sparks', 'aria-hidden': 'true' }, [
        h('i'),
        h('i'),
        h('i'),
        h('i'),
      ]),
    );
  }
  layers.push(h('span', { class: 'gear-thumb-glow', 'aria-hidden': 'true' }));

  if (hasPaintedGear(baseId)) {
    return h('span', { class: `${cls} gear-thumb--art`, style, 'data-rarity': fx.id, 'aria-hidden': 'true' }, [
      ...layers,
      h('img', {
        class: 'gear-thumb-img',
        src: gearHdUrl(baseId),
        alt: '',
        draggable: 'false',
        loading: opts.eager ? 'eager' : 'lazy',
        decoding: 'async',
      }),
    ]);
  }
  const slotIcon = SLOT_INFO[slot]?.icon ?? 'sword';
  return h('span', { class: `${cls} gear-thumb--fallback`, style, 'data-rarity': fx.id, 'aria-hidden': 'true' }, [
    ...layers,
    icon(slotIcon, 'icon gear-thumb-icon'),
  ]);
}
