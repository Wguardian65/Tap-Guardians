import { BALANCE, type BalanceConfig } from '../config/balance';
import { PATH_NODES, pathNodeSpent } from '../content/paths';

/** Level plus one bonus level for every full `every` levels, so milestones quietly add to the same stat. */
export function effectiveLevel(level: number, every: number): number {
  if (level <= 0) return 0;
  return level + Math.floor(level / Math.max(1, every));
}

/**
 * Stage that must be cleared for the next Rebirth: 100 for the first, 200 for the second, 300 for the third, …
 * Clearing means standing past that stage (the Realm Guardian there has been beaten).
 */
export function rebirthRequiredStage(rebirthsCompleted: number, cfg: BalanceConfig = BALANCE): number {
  const n = Math.max(0, Math.floor(rebirthsCompleted));
  return cfg.rebirth.stage * (n + 1);
}

/**
 * Rebirth opens once the Realm Guardian on the required stage has been defeated. Beating it is what moves a run past
 * that stage, so standing on the stage, or losing to its Guardian, is not enough.
 */
export function rebirthGuardianBeaten(stage: number, rebirthsCompleted = 0, cfg: BalanceConfig = BALANCE): boolean {
  return Math.floor(stage) > rebirthRequiredStage(rebirthsCompleted, cfg);
}

/**
 * Skill points one Rebirth grants at `stage`: a small flat amount, plus a little more for each stage past this
 * Rebirth's gate. Tuned so deep pushes help, but filling the skill tree still takes many Rebirths.
 */
export function skillPointsForRebirth(stage: number, rebirthsCompleted = 0, cfg: BalanceConfig = BALANCE): number {
  const gate = rebirthRequiredStage(rebirthsCompleted, cfg);
  const past = Math.max(0, Math.floor(stage) - (gate + 1));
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
