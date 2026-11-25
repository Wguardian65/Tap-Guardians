import type { GameState } from '../simulation/state';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  target: number;
  /** Realm Crystals paid when the achievement is claimed. */
  crystals: number;
  /** Current progress, read from the game state. Never decreases. */
  metric: (s: GameState) => number;
}

interface Family {
  key: string;
  name: string;
  describe: (target: number) => string;
  targets: number[];
  crystals: number[];
  metric: (s: GameState) => number;
}

const sumValues = (record: Record<string, number>) => Object.values(record).reduce((a, b) => a + b, 0);
const countKeys = (record: Record<string, unknown>) => Object.keys(record).length;

const FAMILIES: Family[] = [
  { key: 'kills', name: 'Monster Hunter', describe: (t) => `Defeat ${t.toLocaleString('en-US')} monsters`, targets: [100, 1000, 10000], crystals: [5, 20, 100], metric: (s) => s.stats.kills },
  { key: 'taps', name: 'Relentless Hand', describe: (t) => `Perform ${t.toLocaleString('en-US')} attacks`, targets: [1000, 10000, 100000], crystals: [5, 20, 100], metric: (s) => s.stats.taps },
  { key: 'bosses', name: 'Bane of Bosses', describe: (t) => `Defeat ${t} boss${t === 1 ? '' : 'es'}`, targets: [1, 50, 500], crystals: [5, 25, 150], metric: (s) => s.stats.bossesDefeated },
  { key: 'stage', name: 'Ever Onward', describe: (t) => `Reach Stage ${t}`, targets: [25, 100, 250], crystals: [5, 25, 150], metric: (s) => s.highestStage },
  { key: 'companions', name: 'Gathered Guard', describe: (t) => `Recruit ${t} companion${t === 1 ? '' : 's'}`, targets: [1, 5, 12], crystals: [5, 15, 60], metric: (s) => countKeys(s.companions) },
  { key: 'legendary', name: 'Legend Seeker', describe: (t) => `Discover ${t} Legendary or better item${t === 1 ? '' : 's'}`, targets: [1, 10, 50], crystals: [10, 40, 200], metric: (s) => s.stats.legendaryFinds },
  { key: 'rebirth', name: 'Born Again', describe: (t) => `Complete ${t} Rebirth${t === 1 ? '' : 's'}`, targets: [1, 5, 20], crystals: [10, 40, 200], metric: (s) => s.rebirths },
  { key: 'relics', name: 'Relic Hoarder', describe: (t) => `Unlock ${t} Ancient Relic${t === 1 ? '' : 's'}`, targets: [1, 5, 10], crystals: [10, 30, 100], metric: (s) => countKeys(s.relics) },
  { key: 'familiars', name: 'Beastfriend', describe: (t) => `Collect ${t} familiar${t === 1 ? '' : 's'}`, targets: [1, 5, 10], crystals: [10, 30, 100], metric: (s) => countKeys(s.familiars) },
  { key: 'specials', name: 'Rare Sight', describe: (t) => `Defeat ${t} special monster${t === 1 ? '' : 's'}`, targets: [1, 10, 50], crystals: [5, 25, 120], metric: (s) => s.stats.specialsDefeated },
  { key: 'paths', name: 'Skill Seeker', describe: (t) => `Buy ${t} Rebirth skill level${t === 1 ? '' : 's'}`, targets: [1, 40, 150], crystals: [5, 25, 120], metric: (s) => sumValues(s.paths) },
  { key: 'crafting', name: 'Forgemaster', describe: (t) => `Craft ${t} item${t === 1 ? '' : 's'}`, targets: [1, 25, 100], crystals: [5, 20, 80], metric: (s) => s.stats.itemsCrafted },
  { key: 'quests', name: 'Dutiful Guardian', describe: (t) => `Complete ${t} quest${t === 1 ? '' : 's'}`, targets: [10, 50, 200], crystals: [10, 40, 150], metric: (s) => s.stats.questsCompleted },
];

export const ACHIEVEMENTS: AchievementDef[] = FAMILIES.flatMap((f) =>
  f.targets.map((target, tier) => ({
    id: `${f.key}-${tier + 1}`,
    name: `${f.name} ${['I', 'II', 'III'][tier]}`,
    description: f.describe(target),
    target,
    crystals: f.crystals[tier],
    metric: f.metric,
  })),
);

export function getAchievementDef(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function achievementProgress(def: AchievementDef, s: GameState): number {
  return Math.min(def.target, Math.max(0, def.metric(s)));
}

export function isAchievementUnlocked(def: AchievementDef, s: GameState): boolean {
  return def.metric(s) >= def.target;
}
