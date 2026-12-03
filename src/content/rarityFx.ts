import { RARITIES } from './equipment';

/**
 * Cosmetic punch per rarity — UI thumbs, inventory cards, and in-battle trails
 * all read from this so higher tiers feel unique without inventing new art.
 */
export interface RarityFx {
  /** Matches `RARITIES[i].id`. */
  id: string;
  /** CSS modifier: `gear-thumb--fx-{id}`, `item--fx-{id}`. */
  className: string;
  /** Soft outer glow strength 0–1 for CSS / canvas. */
  glow: number;
  /** Whether the thumb gets a shimmer sweep. */
  shimmer: boolean;
  /** Whether orbiting spark dots appear. */
  sparks: boolean;
  /** Double-ring corona around the thumb. */
  corona: boolean;
  /** Pulse the glow (legendary+). */
  pulse: boolean;
  /** In-battle slash trail width multiplier. */
  trailWidth: number;
  /** Extra hit-flash / spark intensity. */
  strikeBoost: number;
  /** Ambient particle density around the Guardian (0 = none). */
  auraParticles: number;
}

const TIERS: RarityFx[] = [
  { id: 'common', className: 'fx-common', glow: 0.12, shimmer: false, sparks: false, corona: false, pulse: false, trailWidth: 1, strikeBoost: 1, auraParticles: 0 },
  { id: 'uncommon', className: 'fx-uncommon', glow: 0.22, shimmer: false, sparks: false, corona: false, pulse: false, trailWidth: 1.05, strikeBoost: 1.05, auraParticles: 0 },
  { id: 'rare', className: 'fx-rare', glow: 0.34, shimmer: false, sparks: false, corona: false, pulse: false, trailWidth: 1.12, strikeBoost: 1.1, auraParticles: 0 },
  { id: 'epic', className: 'fx-epic', glow: 0.48, shimmer: true, sparks: false, corona: false, pulse: false, trailWidth: 1.22, strikeBoost: 1.2, auraParticles: 1 },
  { id: 'legendary', className: 'fx-legendary', glow: 0.62, shimmer: true, sparks: true, corona: false, pulse: true, trailWidth: 1.35, strikeBoost: 1.35, auraParticles: 2 },
  { id: 'mythic', className: 'fx-mythic', glow: 0.74, shimmer: true, sparks: true, corona: true, pulse: true, trailWidth: 1.5, strikeBoost: 1.5, auraParticles: 3 },
  { id: 'divine', className: 'fx-divine', glow: 0.82, shimmer: true, sparks: true, corona: true, pulse: true, trailWidth: 1.65, strikeBoost: 1.65, auraParticles: 4 },
  { id: 'ascendant', className: 'fx-ascendant', glow: 0.88, shimmer: true, sparks: true, corona: true, pulse: true, trailWidth: 1.8, strikeBoost: 1.8, auraParticles: 5 },
  { id: 'primordial', className: 'fx-primordial', glow: 0.92, shimmer: true, sparks: true, corona: true, pulse: true, trailWidth: 1.95, strikeBoost: 1.95, auraParticles: 6 },
  { id: 'eternal', className: 'fx-eternal', glow: 0.96, shimmer: true, sparks: true, corona: true, pulse: true, trailWidth: 2.1, strikeBoost: 2.1, auraParticles: 7 },
  { id: 'absolute', className: 'fx-absolute', glow: 1, shimmer: true, sparks: true, corona: true, pulse: true, trailWidth: 2.3, strikeBoost: 2.35, auraParticles: 8 },
];

if (TIERS.length !== RARITIES.length) {
  throw new Error(`rarityFx tiers (${TIERS.length}) must match RARITIES (${RARITIES.length})`);
}

export function rarityFx(rarityIndex: number): RarityFx {
  const i = Math.max(0, Math.min(TIERS.length - 1, Math.floor(rarityIndex)));
  return TIERS[i];
}

export function rarityFxById(id: string): RarityFx {
  const found = TIERS.find((t) => t.id === id);
  return found ?? TIERS[0];
}

/** Highest equipped rarity across a loadout-like map of items. */
export function maxRarityIndex(items: Iterable<{ rarity: number } | null | undefined>): number {
  let best = 0;
  for (const item of items) {
    if (item && item.rarity > best) best = item.rarity;
  }
  return best;
}
