import { BALANCE, type BalanceConfig } from '../config/balance';

/**
 * Guardian collection milestones: owning more Guardians pays Realm Crystals once per milestone, and the bigger ones
 * add a title or a profile border. Counts and crystals are tunables (`BALANCE.guardians.collection`); the extra
 * rewards are content here.
 */
export interface GuardianMilestone {
  count: number;
  crystals: number;
  title?: string;
  cosmetic?: string;
}

const EXTRAS: Record<number, Pick<GuardianMilestone, 'title' | 'cosmetic'>> = {
  20: { title: 'guardian-collector' },
  40: { title: 'keeper-of-legends' },
  50: { title: 'master-of-guardians', cosmetic: 'pantheon-border' },
};

export function guardianMilestones(cfg: BalanceConfig = BALANCE): GuardianMilestone[] {
  return cfg.guardians.collection.map((m) => ({ ...m, ...EXTRAS[m.count] }));
}

export function isGuardianMilestone(count: number, cfg: BalanceConfig = BALANCE): boolean {
  return cfg.guardians.collection.some((m) => m.count === count);
}
