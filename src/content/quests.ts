export type QuestKind = 'kills' | 'taps' | 'bosses' | 'specials' | 'upgrades' | 'weakPoints' | 'furies' | 'parries' | 'elites' | 'chests' | 'arcade';

export type QuestPeriodId = 'daily' | 'weekly';

export interface QuestDef {
  id: string;
  name: string;
  description: string;
  kind: QuestKind;
  target: number;
  /** Realm Crystals paid when the quest is claimed. */
  crystals: number;
  /** Best stage needed before this quest can appear, so nobody is asked for something they have not met. */
  minStage?: number;
}

/**
 * Three daily quests are active each UTC day, chosen in a fixed rotation through this pool. Listed three by three: a
 * day has something to fight, something to do well, and something from elsewhere in the game.
 */
export const DAILY_QUESTS: QuestDef[] = [
  { id: 'daily-kills-60', name: 'Monster Patrol', description: 'Defeat 60 monsters', kind: 'kills', target: 60, crystals: 1 },
  { id: 'daily-weak-15', name: 'Sharp Eye', description: 'Hit 15 weak points', kind: 'weakPoints', target: 15, crystals: 1, minStage: 6 },
  { id: 'daily-chest-1', name: 'Turn the Key', description: 'Open a chest', kind: 'chests', target: 1, crystals: 1, minStage: 12 },
  { id: 'daily-taps-800', name: 'Warm-Up Strikes', description: 'Attack 800 times', kind: 'taps', target: 800, crystals: 1 },
  { id: 'daily-parry-2', name: 'Shield Up', description: 'Parry 2 boss attacks', kind: 'parries', target: 2, crystals: 1, minStage: 10 },
  { id: 'daily-upgrade-10', name: 'Sharpen the Blade', description: 'Buy Guardian upgrades 10 times', kind: 'upgrades', target: 10, crystals: 1 },
  { id: 'daily-boss-1', name: 'Boss Hunt', description: 'Defeat 1 boss', kind: 'bosses', target: 1, crystals: 1 },
  { id: 'daily-fury-3', name: 'See Red', description: 'Reach Fury 3 times', kind: 'furies', target: 3, crystals: 1, minStage: 6 },
  { id: 'daily-arcade-1', name: 'Quick Game', description: 'Play the Arcade once', kind: 'arcade', target: 1, crystals: 1, minStage: 10 },
  { id: 'daily-kills-120', name: 'Long Watch', description: 'Defeat 120 monsters', kind: 'kills', target: 120, crystals: 1 },
  { id: 'daily-elite-2', name: 'Pick a Fight', description: 'Defeat 2 Elites', kind: 'elites', target: 2, crystals: 1, minStage: 12 },
  { id: 'daily-special-1', name: 'Spot the Rare', description: 'Defeat 1 special monster', kind: 'specials', target: 1, crystals: 1 },
];

/** Three weekly quests are active each UTC week (Monday to Sunday), rotating through this pool. */
export const WEEKLY_QUESTS: QuestDef[] = [
  { id: 'weekly-kills-800', name: 'Weekly Campaign', description: 'Defeat 800 monsters', kind: 'kills', target: 800, crystals: 1 },
  { id: 'weekly-boss-7', name: 'Boss Gauntlet', description: 'Defeat 7 bosses', kind: 'bosses', target: 7, crystals: 2 },
  { id: 'weekly-fury-15', name: 'Fury Week', description: 'Reach Fury 15 times', kind: 'furies', target: 15, crystals: 1, minStage: 10 },
  { id: 'weekly-taps-8000', name: 'Endless Blows', description: 'Attack 8,000 times', kind: 'taps', target: 8000, crystals: 1 },
  { id: 'weekly-special-5', name: 'Rare Hunter', description: 'Defeat 5 special monsters', kind: 'specials', target: 5, crystals: 2 },
  { id: 'weekly-elite-12', name: 'Elite Hunter', description: 'Defeat 12 Elites', kind: 'elites', target: 12, crystals: 2, minStage: 12 },
];

export const ACTIVE_QUEST_COUNT = 3;

export interface PeriodKeys {
  daily: string;
  weekly: string;
  dayIndex: number;
  weekIndex: number;
}

const DAY_MS = 86_400_000;

/** Period keys are computed from UTC time. Weeks start on Monday (1970-01-01 was a Thursday). */
export function periodKeysAt(now: number): PeriodKeys {
  const dayIndex = Math.floor(now / DAY_MS);
  const weekIndex = Math.floor((dayIndex + 3) / 7);
  return { daily: `d${dayIndex}`, weekly: `w${weekIndex}`, dayIndex, weekIndex };
}

/** The board for a period. A quest the player has not reached yet gives its place to the next one they have. */
export function questsForPeriod(period: QuestPeriodId, keys: PeriodKeys, highestStage = Infinity): QuestDef[] {
  const pool = period === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS;
  const start = period === 'daily' ? keys.dayIndex * ACTIVE_QUEST_COUNT : keys.weekIndex;
  const out: QuestDef[] = [];
  for (let i = 0; i < pool.length && out.length < ACTIVE_QUEST_COUNT; i++) {
    const quest = pool[(start + i) % pool.length];
    if (highestStage >= (quest.minStage ?? 1)) out.push(quest);
  }
  return out;
}

/** Time left in the period, in whole seconds, for display. */
export function secondsUntilReset(period: QuestPeriodId, now: number): number {
  const keys = periodKeysAt(now);
  if (period === 'daily') return Math.max(0, (keys.dayIndex + 1) * (DAY_MS / 1000) - now / 1000);
  const nextMonday = (keys.weekIndex + 1) * 7 - 3;
  return Math.max(0, nextMonday * (DAY_MS / 1000) - now / 1000);
}
