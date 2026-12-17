import { BALANCE, type BalanceConfig } from '../config/balance';

/**
 * Guardian collection milestones: owning more Guardians pays Realm Crystals once per milestone, and the bigger ones
 * add a title or a profile border. Counts and crystals are tunables (`BALANCE.guardians.collection`); the extra
 * rewards are content here.
 *
 * Two milestones are not counts: owning every Guardian that can be earned without the Vault (`ALL_FREE`, the Pantheon
 * Border, so it never needs spending) and owning every Vault Guardian (`ALL_VAULT`). They are saved by these ids, like
 * the counts.
 */
export interface GuardianMilestone {
  /** The Guardian count, or ALL_FREE / ALL_VAULT. Saved in `state.guardianMilestones`. */
  count: number;
  crystals: number;
  /** Which Guardians must all be owned; leave out for a plain count. */
  need?: 'free' | 'vault';
  label: string;
  title?: string;
  cosmetic?: string;
}

export const ALL_FREE_GUARDIANS = 1001;
export const ALL_VAULT_GUARDIANS = 1002;

const EXTRAS: Record<number, Pick<GuardianMilestone, 'title' | 'cosmetic'>> = {
  20: { title: 'guardian-collector' },
  40: { title: 'keeper-of-legends' },
  50: { title: 'master-of-guardians' },
};

export function guardianMilestones(cfg: BalanceConfig = BALANCE): GuardianMilestone[] {
  return [
    ...cfg.guardians.collection.map((m) => ({ ...m, label: `${m.count} Guardians`, ...EXTRAS[m.count] })),
    { count: ALL_FREE_GUARDIANS, crystals: cfg.guardians.collectionAllFree, need: 'free' as const, label: 'Every Guardian outside the Vault', cosmetic: 'pantheon-border' },
    { count: ALL_VAULT_GUARDIANS, crystals: cfg.guardians.collectionAllVault, need: 'vault' as const, label: 'Every Vault Guardian', title: 'keeper-of-the-vault' },
  ];
}

export function isGuardianMilestone(count: number, cfg: BalanceConfig = BALANCE): boolean {
  return guardianMilestones(cfg).some((m) => m.count === count);
}
