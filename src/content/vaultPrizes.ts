import { VAULT_GUARDIANS } from './characters';
import { getExclusiveCosmetic, getSlashTrail } from './cosmetics';
import type { VaultRarityId } from './equipment';
import { VAULT_RARITY_ORDER, VAULT_SET_SPECS } from './vaultCatalog';

/**
 * Everything the Relic Vault can give: its Guardians and the three pieces of every Vault set (an aura, a slash trail
 * and a weapon held by Guardians painted empty-handed). A spin rolls a rarity, then one prize of that rarity.
 */
export type VaultPrizeKind = 'guardian' | 'aura' | 'trail' | 'weapon';

export interface VaultPrize {
  id: string;
  kind: VaultPrizeKind;
  name: string;
  rarity: VaultRarityId;
  /** Vault set the piece belongs to (pieces only). */
  setId?: string;
}

export interface VaultSet {
  id: string;
  name: string;
  rarity: VaultRarityId;
  look: string;
  accent: number;
  aura: string;
  trail: string;
  weapon: string;
}

export const VAULT_SETS: VaultSet[] = VAULT_SET_SPECS.map((set) => ({
  id: set.id,
  name: set.name,
  rarity: set.vaultRarity,
  look: set.look,
  accent: set.accent,
  aura: set.pieces.aura.id,
  trail: set.pieces.attackEffect.id,
  weapon: set.pieces.weapon.id,
}));

export const VAULT_PIECE_LABEL: Record<Exclude<VaultPrizeKind, 'guardian'>, string> = { aura: 'Aura', trail: 'Slash trail', weapon: 'Weapon' };

export const VAULT_PRIZES: VaultPrize[] = [
  ...VAULT_GUARDIANS.map((g) => ({
    id: g.id,
    kind: 'guardian' as const,
    name: g.name,
    rarity: g.unlock.kind === 'vault' ? g.unlock.rarity : ('ascendant' as VaultRarityId),
  })),
  ...VAULT_SETS.flatMap((set) => [
    { id: set.aura, kind: 'aura' as const, name: getExclusiveCosmetic(set.aura)?.name ?? set.aura, rarity: set.rarity, setId: set.id },
    { id: set.trail, kind: 'trail' as const, name: getSlashTrail(set.trail)?.name ?? set.trail, rarity: set.rarity, setId: set.id },
    { id: set.weapon, kind: 'weapon' as const, name: getExclusiveCosmetic(set.weapon)?.name ?? set.weapon, rarity: set.rarity, setId: set.id },
  ]),
];

export function getVaultPrize(id: string): VaultPrize | undefined {
  return VAULT_PRIZES.find((p) => p.id === id);
}

/** Rarest first, the order a rolled rarity with no prizes falls through. */
export const VAULT_FALL_ORDER: VaultRarityId[] = [...VAULT_RARITY_ORDER].reverse();

/** The prizes a spin can land on for a rolled rarity: that rarity's, or the nearest more common one that has any. */
export function vaultPrizePool(rolled: VaultRarityId): { rarity: VaultRarityId; prizes: VaultPrize[] } {
  for (const r of VAULT_FALL_ORDER.slice(VAULT_FALL_ORDER.indexOf(rolled))) {
    const prizes = VAULT_PRIZES.filter((p) => p.rarity === r);
    if (prizes.length) return { rarity: r, prizes };
  }
  return { rarity: 'ascendant', prizes: VAULT_PRIZES };
}

/** Eternal and Absolute: what the guarantee promises. */
export function isTopVaultRarity(r: VaultRarityId): boolean {
  return r === 'eternal' || r === 'absolute';
}

/** Ids of every Vault prize a player owns, from the save's lists. */
export function ownedVaultPrizes(c: { guardians?: string[]; exclusive?: string[]; owned: string[] }): Set<string> {
  return new Set([...(c.guardians ?? []), ...(c.exclusive ?? []), ...c.owned].filter((id) => !!getVaultPrize(id)));
}

/** Vault sets whose aura, trail and weapon are all owned. */
export function completedVaultSets(owned: Set<string>): VaultSet[] {
  return VAULT_SETS.filter((s) => owned.has(s.aura) && owned.has(s.trail) && owned.has(s.weapon));
}
