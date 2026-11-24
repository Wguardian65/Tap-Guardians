/**
 * Every tunable number that drives combat, stages and the economy lives here.
 * Formulas in src/economy and src/combat read from this object; nothing else should hardcode balance values.
 */
export interface BalanceConfig {
  stage: {
    /** Regular monsters that must be defeated before the stage boss appears. */
    monstersPerStage: number;
    bossTimerSeconds: number;
    stagesPerRealm: number;
    /** Seconds the entrance animation blocks input for regular monsters. */
    spawnSeconds: number;
    bossSpawnSeconds: number;
    /** Seconds between a monster dying and the next one spawning. */
    deathSeconds: number;
    /** With auto-challenge on, how many farmed kills after a failed boss before retrying. */
    autoBossRetryKills: number;
  };
  monster: {
    baseHp: number;
    hpGrowthPerStage: number;
    /** Extra multiplier applied once per realm boundary crossed. */
    hpRealmStep: number;
    bossHpMultiplier: number;
  };
  gold: {
    /** Gold dropped per point of regular-monster health. */
    goldPerHp: number;
    bossGoldMultiplier: number;
    /** Bonus gold for clearing a boss on the first attempt is not implemented yet; kept at 1. */
    firstClearMultiplier: number;
  };
  guardian: {
    baseTapDamage: number;
    baseUpgradeCost: number;
    upgradeCostGrowth: number;
    /** Every N levels, tap damage is multiplied by milestoneMultiplier. */
    milestoneEvery: number;
    milestoneMultiplier: number;
    baseCritChance: number;
    baseCritMultiplier: number;
    maxLevel: number;
    /** Guardian levels at which the weapon visibly upgrades. */
    weaponTierLevels: number[];
  };
  input: {
    /** Taps per second above this are ignored, to blunt autoclickers and accidental double dispatch. */
    maxTapsPerSecond: number;
  };
  simulation: {
    fixedStepSeconds: number;
    maxStepsPerFrame: number;
    maxFrameSeconds: number;
  };
  save: {
    autosaveSeconds: number;
    debounceMs: number;
  };
}

export const BALANCE: BalanceConfig = {
  stage: {
    monstersPerStage: 10,
    bossTimerSeconds: 30,
    stagesPerRealm: 10,
    spawnSeconds: 0.32,
    bossSpawnSeconds: 1.35,
    deathSeconds: 0.42,
    autoBossRetryKills: 5,
  },
  monster: {
    baseHp: 10,
    hpGrowthPerStage: 1.36,
    hpRealmStep: 1.5,
    bossHpMultiplier: 7,
  },
  gold: {
    goldPerHp: 0.45,
    bossGoldMultiplier: 6,
    firstClearMultiplier: 1,
  },
  guardian: {
    baseTapDamage: 1,
    baseUpgradeCost: 5,
    upgradeCostGrowth: 1.075,
    milestoneEvery: 10,
    milestoneMultiplier: 1.55,
    baseCritChance: 0.06,
    baseCritMultiplier: 2.5,
    maxLevel: 1_000_000,
    weaponTierLevels: [25, 75, 150],
  },
  input: {
    maxTapsPerSecond: 20,
  },
  simulation: {
    fixedStepSeconds: 1 / 30,
    maxStepsPerFrame: 8,
    maxFrameSeconds: 0.25,
  },
  save: {
    autosaveSeconds: 15,
    debounceMs: 600,
  },
};
