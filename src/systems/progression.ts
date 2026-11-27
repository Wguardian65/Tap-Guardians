import { BALANCE, type BalanceConfig } from '../config/balance';
import { PATH_NODES, pathNodeSpent } from '../content/paths';

/** Level plus one bonus level for every full `every` levels, so milestones quietly add to the same stat. */
export function effectiveLevel(level: number, every: number): number {
  if (level <= 0) return 0;
  return level + Math.floor(level / Math.max(1, every));
}

export function familiarLevelFactor(level: number, cfg: BalanceConfig = BALANCE): number {
  return 1 + cfg.familiars.levelDamage * effectiveLevel(level, cfg.familiars.milestoneEvery);
}

/**
 * Rebirth opens once the Realm Guardian on the Rebirth stage has been defeated. Beating it is what moves a run past
 * that stage, so standing on the stage, or losing to its Guardian, is not enough.
 */
export function rebirthGuardianBeaten(stage: number, cfg: BalanceConfig = BALANCE): boolean {
  return Math.floor(stage) > cfg.rebirth.stage;
}

/** Skill points one Rebirth grants at `stage`: a flat amount for the earliest Rebirth, plus more the further past that you got. */
export function skillPointsForRebirth(stage: number, cfg: BalanceConfig = BALANCE): number {
  const past = Math.max(0, Math.floor(stage) - (cfg.rebirth.stage + 1));
  const sp = cfg.skillPoints;
  return Math.max(0, Math.floor(sp.rebirthBase + past * sp.perStagePast + past * past * sp.curve));
}

export function skillPointsSpent(paths: Record<string, number>): number {
  let spent = 0;
  for (const node of PATH_NODES) spent += pathNodeSpent(node, paths[node.id] ?? 0);
  return spent;
}

export function offlineCapSeconds(offlineHoursBonus: number, cfg: BalanceConfig = BALANCE): number {
  return (cfg.offline.capHours + offlineHoursBonus) * 3600;
}
