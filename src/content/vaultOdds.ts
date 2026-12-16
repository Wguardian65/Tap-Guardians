import { BALANCE } from '../config/balance';
import { VAULT_GUARDIANS } from './characters';
import type { VaultRarityId } from './equipment';
import { VAULT_RARITY_ORDER, VAULT_RARITY_PULL_WEIGHTS } from './vaultCatalog';

/**
 * The Relic Vault's published odds, worked out from the same weights and fallback the simulation uses
 * (`GameSimulation.rollVaultGuardian`): a rarity is rolled first, then one Guardian of that rarity at random; a rarity
 * with no Guardians falls to the nearest rarity below it. Stores require these to be shown before each spin.
 */
export interface VaultOddsRow {
  rarity: VaultRarityId;
  /** Chance per spin of a Guardian of this rarity (0..1). */
  chance: number;
  guardians: { id: string; name: string; chance: number }[];
}

const FALL_ORDER: VaultRarityId[] = ['absolute', 'eternal', 'primordial', 'ascendant'];

function rarityOf(id: string): VaultRarityId | null {
  const def = VAULT_GUARDIANS.find((c) => c.id === id);
  return def && def.unlock.kind === 'vault' ? (def.unlock.rarity as VaultRarityId) : null;
}

export function vaultOdds(): VaultOddsRow[] {
  const total = VAULT_RARITY_ORDER.reduce((sum, id) => sum + VAULT_RARITY_PULL_WEIGHTS[id], 0);
  const pools = new Map<VaultRarityId, string[]>(FALL_ORDER.map((r) => [r, VAULT_GUARDIANS.filter((c) => rarityOf(c.id) === r).map((c) => c.id)]));
  const chance = new Map<VaultRarityId, number>(FALL_ORDER.map((r) => [r, 0]));
  for (const rolled of FALL_ORDER) {
    const p = VAULT_RARITY_PULL_WEIGHTS[rolled] / total;
    const land = FALL_ORDER.slice(FALL_ORDER.indexOf(rolled)).find((r) => pools.get(r)!.length > 0);
    if (land) chance.set(land, chance.get(land)! + p);
  }
  return [...VAULT_RARITY_ORDER]
    .reverse()
    .filter((r) => pools.get(r)!.length > 0)
    .map((rarity) => {
      const ids = pools.get(rarity)!;
      const c = chance.get(rarity)!;
      return {
        rarity,
        chance: c,
        guardians: ids
          .map((id) => ({ id, name: VAULT_GUARDIANS.find((g) => g.id === id)!.name, chance: c / ids.length }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      };
    });
}

/** Sigils paid back when a spin lands on a Guardian the player already owns. */
export const VAULT_DUPLICATE_SIGILS = BALANCE.guardians.vaultDuplicateSigils;

/** "7%", "2.33%", "0.5%". */
export function formatOdds(chance: number): string {
  const pct = chance * 100;
  const s = pct >= 10 ? pct.toFixed(1) : pct.toFixed(2);
  return `${s.replace(/\.?0+$/, '')}%`;
}
