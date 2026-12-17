import { BALANCE } from '../config/balance';
import type { VaultRarityId } from './equipment';
import { VAULT_RARITY_ORDER, VAULT_RARITY_PULL_WEIGHTS } from './vaultCatalog';
import { VAULT_FALL_ORDER, VAULT_PIECE_LABEL, VAULT_PRIZES, type VaultPrizeKind } from './vaultPrizes';

/**
 * The Relic Vault's published odds, worked out from the same weights and fallback the simulation uses
 * (`GameSimulation.vaultSpin`): a rarity is rolled first, then one prize of that rarity at random (a Guardian or a
 * set piece, each equally likely); a rarity with no prizes falls to the nearest one below it. These are the odds of an
 * ordinary spin; every `vaultPityEvery`th spin without an Eternal or Absolute prize is guaranteed one. Stores require
 * the odds to be shown before each spin.
 */
export interface VaultOddsRow {
  rarity: VaultRarityId;
  /** Chance per spin of a prize of this rarity (0..1). */
  chance: number;
  prizes: { id: string; name: string; kind: VaultPrizeKind; label: string; chance: number }[];
}

export function vaultOdds(): VaultOddsRow[] {
  const total = VAULT_RARITY_ORDER.reduce((sum, id) => sum + VAULT_RARITY_PULL_WEIGHTS[id], 0);
  const pools = new Map<VaultRarityId, typeof VAULT_PRIZES>(VAULT_FALL_ORDER.map((r) => [r, VAULT_PRIZES.filter((p) => p.rarity === r)]));
  const chance = new Map<VaultRarityId, number>(VAULT_FALL_ORDER.map((r) => [r, 0]));
  for (const rolled of VAULT_FALL_ORDER) {
    const p = VAULT_RARITY_PULL_WEIGHTS[rolled] / total;
    const land = VAULT_FALL_ORDER.slice(VAULT_FALL_ORDER.indexOf(rolled)).find((r) => pools.get(r)!.length > 0);
    if (land) chance.set(land, chance.get(land)! + p);
  }
  const kindOrder: VaultPrizeKind[] = ['guardian', 'aura', 'trail', 'weapon'];
  return [...VAULT_FALL_ORDER]
    .filter((r) => pools.get(r)!.length > 0)
    .map((rarity) => {
      const prizes = pools.get(rarity)!;
      const c = chance.get(rarity)!;
      return {
        rarity,
        chance: c,
        prizes: prizes
          .map((p) => ({ id: p.id, name: p.name, kind: p.kind, label: p.kind === 'guardian' ? 'Guardian' : VAULT_PIECE_LABEL[p.kind], chance: c / prizes.length }))
          .sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind) || a.name.localeCompare(b.name)),
      };
    });
}

/** Sigils paid back when a spin lands on a prize the player already owns. */
export const VAULT_DUPLICATE_SIGILS = BALANCE.guardians.vaultDuplicateSigils;

/** Spins between guaranteed Eternal-or-better prizes. */
export const VAULT_PITY_EVERY = BALANCE.guardians.vaultPityEvery;

/** "7%", "2.33%", "0.5%", "0.088%". */
export function formatOdds(chance: number): string {
  const pct = chance * 100;
  const s = pct >= 10 ? pct.toFixed(1) : pct >= 0.1 ? pct.toFixed(2) : pct.toFixed(3);
  return `${s.replace(/\.?0+$/, '')}%`;
}
