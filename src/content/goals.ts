import { BALANCE, type BalanceConfig } from '../config/balance';
import { REALMS } from './realms';
import { RIFT } from './rift';
import { STARTER_PACK_STAGE } from './storeProducts';

/**
 * Milestones a player works toward, in the order they usually arrive. The "Next goal" banner shows the first one
 * not reached yet, so new places never feel hidden.
 */
export interface GoalProgress {
  highestStage: number;
  rebirths: number;
  ascensions: number;
  companions: number;
}

export interface GoalDef {
  id: string;
  /** What opens, for "Next: <label>". */
  label: string;
  /** How to get there, shown under the label. */
  how: string;
  /** Measure toward the goal and its target: 'stage' counts best stage, 'rebirths' Rebirths, and so on. */
  measure: 'stage' | 'rebirths' | 'companions';
  target: number;
  /** Where the banner's button goes once it is reached; null for no button. */
  go: 'tower' | 'shop' | 'arena' | 'paths' | 'rift' | 'corruption' | null;
  /** Only for the iPhone app (the Starter Pack is sold there). */
  appOnly?: boolean;
}

export function goalList(cfg: BalanceConfig = BALANCE): GoalDef[] {
  const corruption = REALMS.length * cfg.stage.stagesPerRealm + 1;
  return [
    { id: 'tower', label: 'The Tower opens', how: `Reach stage ${cfg.tower.unlockStage}`, measure: 'stage', target: cfg.tower.unlockStage, go: 'tower' },
    { id: 'starter', label: 'The Starter Pack', how: `Reach stage ${STARTER_PACK_STAGE}`, measure: 'stage', target: STARTER_PACK_STAGE, go: 'shop', appOnly: true },
    { id: 'companions3', label: 'A full Arena team', how: `Recruit ${cfg.arena.unlock.companions} companions`, measure: 'companions', target: cfg.arena.unlock.companions, go: null },
    { id: 'rebirth', label: 'Rebirth and the Arena', how: `Reach stage ${cfg.rebirth.stage}`, measure: 'stage', target: Math.max(cfg.rebirth.stage, cfg.arena.unlock.stage), go: 'paths' },
    { id: 'rift', label: 'Rift Runs open', how: `Rebirth ${RIFT.unlockRebirths === 1 ? 'once' : `${RIFT.unlockRebirths} times`}`, measure: 'rebirths', target: RIFT.unlockRebirths, go: 'rift' },
    { id: 'rebirth5', label: 'Five Rebirths', how: 'Rebirth 5 times', measure: 'rebirths', target: 5, go: 'paths' },
    { id: 'ascension', label: 'Ascension', how: `Rebirth ${cfg.ascension.minRebirths} times`, measure: 'rebirths', target: cfg.ascension.minRebirths, go: 'paths' },
    { id: 'stage1000', label: 'The late realms', how: 'Reach stage 1,001', measure: 'stage', target: 1001, go: null },
    { id: 'corruption', label: 'Corruption', how: `Reach stage ${corruption.toLocaleString('en-US')}`, measure: 'stage', target: corruption, go: 'corruption' },
  ];
}

export function goalValue(goal: GoalDef, p: GoalProgress): number {
  switch (goal.measure) {
    case 'stage':
      return p.highestStage;
    case 'rebirths':
      // Ascension resets the Rebirth count; anyone who has ascended is past every Rebirth goal.
      return p.ascensions > 0 ? Number.POSITIVE_INFINITY : p.rebirths;
    case 'companions':
      return p.companions;
  }
}

/** The first goal not reached yet, with how far along the player is; null once every goal is behind them. */
export function nextGoal(p: GoalProgress, app: boolean, cfg: BalanceConfig = BALANCE): { goal: GoalDef; value: number; left: number } | null {
  for (const goal of goalList(cfg)) {
    if (goal.appOnly && !app) continue;
    const value = goalValue(goal, p);
    if (value < goal.target) return { goal, value, left: goal.target - value };
  }
  return null;
}
