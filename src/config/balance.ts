/**
 * Every tunable number that drives combat, stages and the economy lives here.
 * Formulas in src/economy and src/systems read from this object; nothing else should hardcode balance values.
 */
export interface BalanceConfig {
  /** The mega boss that closes every realm: tougher, with a longer timer and a guaranteed egg and crystals. */
  realmGuardian: {
    /** Fights on every stage that is a multiple of this. */
    every: number;
    /** Applied on top of the normal boss health. */
    hpMultiplier: number;
    timerSeconds: number;
    goldMultiplier: number;
    crystals: number;
    /** Extra size over the realm's normal boss. */
    scale: number;
  };
  stage: {
    /** Regular monsters that must be defeated before the stage boss appears. */
    monstersPerStage: number;
    bossTimerSeconds: number;
    stagesPerRealm: number;
    /** The realm's own boss fights on stages that are a multiple of this; other stages face a realm champion. */
    realmBossEvery: number;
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
  companions: {
    /** Damage per second of a tier-0 companion at level 1, before attack speed and damage bonuses. */
    dpsBase: number;
    /** Each recruitment tier multiplies companion damage by this. */
    dpsTierGrowth: number;
    /** Damage per second grows by this factor per level. */
    levelGrowth: number;
    /** Seconds between companion strikes at base attack speed. */
    strikeSeconds: number;
    recruitBase: number;
    /** Each recruitment tier multiplies the recruit cost by this. */
    recruitTierGrowth: number;
    /** Upgrade cost for level 1 → 2 as a fraction of the recruit cost. */
    upgradeFraction: number;
    upgradeGrowth: number;
  };
  abilities: {
    manaBase: number;
    manaPerLevel: number;
    regenBase: number;
    regenPerLevel: number;
    /** Highest level an ability can reach. */
    maxLevel: number;
    /** Learning an ability costs this many Guardian level-ups at the level that unlocks it. */
    learnCostLevels: number;
    /** Each ability level is priced like a Guardian level-up this many levels further on. */
    levelCostStep: number;
    /** Extra duration per level above 1, as a fraction of the base. */
    durationPerLevel: number;
    /** Cooldown shortened per level above 1, as a fraction of the base. */
    cooldownPerLevel: number;
    /** Cooldowns never drop below this fraction of the base. */
    cooldownFloor: number;
    /** Extra mana cost per level above 1, as a fraction of the base. */
    manaCostPerLevel: number;
    /** Seconds between hits of a damage-over-time ability. */
    pulseSeconds: number;
  };
  equipment: {
    inventoryCap: number;
  };
  familiars: {
    /** How many familiars can be equipped at once. */
    slots: number;
    strikeSeconds: number;
    /** Strike damage of one equipped familiar as a fraction of tap damage at level 1. */
    damageFraction: number;
    /** Extra strike damage per familiar level above 1, as a fraction. */
    levelDamage: number;
    bossEggChance: number;
    /** A boss at a multiple of this stage always drops an egg. */
    milestoneEvery: number;
    maxLevel: number;
  };
  keys: {
    /** Chance that a regular monster drops a key. */
    regularChance: number;
    /** Chance that a boss drops a key. */
    bossChance: number;
    /** A boss on a stage that is a multiple of this always drops a key of at least `milestoneMinTier`. */
    milestoneEvery: number;
    milestoneMinTier: number;
    /** Lowest key tier dropped by a Realm Guardian and by a crystal mimic. */
    guardianMinTier: number;
    crystalMimicMinTier: number;
  };
  specials: {
    /** Chance that a regular spawn is a special encounter. */
    spawnChance: number;
    /** Separate, much lower chance that a regular spawn is a Mimic Chest. */
    mimicChestChance: number;
    mimicChestGoldMultiplier: number;
    /** Seconds a special encounter stays before fleeing with no reward. */
    fleeSeconds: number;
    hpMultiplier: number;
    gildedGoldMultiplier: number;
    skipStages: number;
    /** Realm Crystals dropped by a crystal mimic, per stage divided by ten. */
    crystalMimicCrystals: number;
    relicKeeperEggs: number;
    relicKeeperCrystals: number;
    timePhantomHasteSeconds: number;
  };
  rebirth: {
    /** Stage that must be reached before Rebirth is offered. */
    stage: number;
    allDamagePerRebirth: number;
    goldPerRebirth: number;
    /** Stages every completed Rebirth adds to the stage a new run starts on, before skill tree bonuses. */
    startStagePerRebirth: number;
    /** A new run never starts beyond this share of your best stage, so the climb always has somewhere to go. */
    startStageMaxShare: number;
    /** A new run after a Rebirth starts with this many regular kills' worth of gold for its starting stage. */
    startGoldKills: number;
  };
  offline: {
    capHours: number;
    /** Share of the live kill rate that companions keep up while the game is closed. */
    efficiency: number;
    minSeconds: number;
    maxKillsPerSecond: number;
  };
  skillPoints: {
    /** Skill points every Rebirth grants, even right at the Rebirth stage. */
    rebirthBase: number;
    /** Extra points for each stage reached beyond the Rebirth stage. */
    perStagePast: number;
    /** Extra points for the square of the stages past the Rebirth stage, so deep pushes pay off sharply. */
    curve: number;
  };
  tower: {
    /** Highest main-run stage needed before the Normal Tower opens. The Hard Tower opens when Normal floor 100 falls. */
    unlockStage: number;
    /** Seconds to defeat a regular floor, a realm boss floor and the hundredth floor (the finale uses its own). */
    floorSeconds: number;
    bossSeconds: number;
    /** A floor's health matches a main-run monster of this stage: base + (floor - 1) * perFloor. */
    stageBase: Record<'normal' | 'hard', number>;
    stagePerFloor: Record<'normal' | 'hard', number>;
    /** Share of the matching stage's gold a floor kill pays, every time. */
    goldShare: number;
    /** Realm Crystals for the first clear of a floor. Every tenth floor pays milestoneMultiplier times as much. */
    crystalsPerFloor: Record<'normal' | 'hard', number>;
    milestoneMultiplier: number;
    /** Extra Realm Crystals and boss eggs for the first defeat of the hundredth floor. */
    finaleCrystals: Record<'normal' | 'hard', number>;
    finaleEggs: number;
    /** Lowest chest key tier a milestone floor can pay on its first clear. */
    milestoneKeyMinTier: Record<'normal' | 'hard', number>;
    /** Permanent all-damage bonus for every floor cleared, per mode. */
    damagePerFloor: Record<'normal' | 'hard', number>;
  };
  arcade: {
    /** Plays banked at once. Each mini-game costs one. */
    maxEnergy: number;
    /** Seconds for one play to come back. */
    energySeconds: number;
    /** A flawless play pays this many regular monster kills' worth of gold at the current stage. */
    goldKills: number;
    /** A play never pays less than this fraction of the flawless gold. */
    minGoldShare: number;
    /** Performance needed for one Realm Crystal, and for two. */
    crystalPerf: number;
    twoCrystalPerf: number;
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
  realmGuardian: { every: 100, hpMultiplier: 3, timerSeconds: 45, goldMultiplier: 4, crystals: 10, scale: 1.3 },
  stage: {
    monstersPerStage: 10,
    bossTimerSeconds: 30,
    stagesPerRealm: 100,
    realmBossEvery: 10,
    spawnSeconds: 0.2,
    bossSpawnSeconds: 1.0,
    deathSeconds: 0.3,
    autoBossRetryKills: 5,
  },
  monster: {
    baseHp: 14,
    hpGrowthPerStage: 1.14,
    hpRealmStep: 1.5,
    bossHpMultiplier: 16,
  },
  gold: {
    goldPerHp: 0.3,
    bossGoldMultiplier: 6,
    firstClearMultiplier: 1,
  },
  guardian: {
    baseTapDamage: 1,
    baseUpgradeCost: 20,
    upgradeCostGrowth: 1.075,
    milestoneEvery: 10,
    milestoneMultiplier: 1.3,
    baseCritChance: 0.06,
    baseCritMultiplier: 2.5,
    maxLevel: 1_000_000,
    weaponTierLevels: [25, 75, 150],
  },
  companions: {
    dpsBase: 0.6,
    dpsTierGrowth: 2.4,
    levelGrowth: 1.11,
    strikeSeconds: 1.4,
    recruitBase: 40,
    recruitTierGrowth: 6,
    upgradeFraction: 0.3,
    upgradeGrowth: 1.12,
  },
  abilities: {
    manaBase: 50,
    manaPerLevel: 5,
    regenBase: 2,
    regenPerLevel: 0.02,
    maxLevel: 100,
    learnCostLevels: 20,
    levelCostStep: 6,
    durationPerLevel: 0.01,
    cooldownPerLevel: 0.003,
    cooldownFloor: 0.6,
    manaCostPerLevel: 0.005,
    pulseSeconds: 0.5,
  },
  equipment: {
    inventoryCap: 150,
  },
  familiars: {
    slots: 3,
    strikeSeconds: 2.2,
    damageFraction: 0.3,
    levelDamage: 0.1,
    bossEggChance: 0.25,
    milestoneEvery: 10,
    maxLevel: 100,
  },
  keys: {
    regularChance: 0.07,
    bossChance: 0.5,
    milestoneEvery: 10,
    milestoneMinTier: 1,
    guardianMinTier: 2,
    crystalMimicMinTier: 1,
  },
  specials: {
    spawnChance: 0.02,
    mimicChestChance: 0.006,
    mimicChestGoldMultiplier: 30,
    fleeSeconds: 12,
    hpMultiplier: 3,
    gildedGoldMultiplier: 5,
    skipStages: 2,
    crystalMimicCrystals: 1,
    relicKeeperEggs: 2,
    relicKeeperCrystals: 5,
    timePhantomHasteSeconds: 20,
  },
  rebirth: {
    stage: 100,
    allDamagePerRebirth: 0.25,
    goldPerRebirth: 0.2,
    startStagePerRebirth: 3,
    startStageMaxShare: 0.5,
    startGoldKills: 20,
  },
  offline: {
    capHours: 8,
    efficiency: 0.5,
    minSeconds: 60,
    maxKillsPerSecond: 0.5,
  },
  skillPoints: {
    rebirthBase: 10,
    perStagePast: 1,
    curve: 0.02,
  },
  tower: {
    unlockStage: 10,
    floorSeconds: 30,
    bossSeconds: 45,
    stageBase: { normal: 5, hard: 60 },
    stagePerFloor: { normal: 1.5, hard: 3 },
    goldShare: 0.5,
    crystalsPerFloor: { normal: 1, hard: 2 },
    milestoneMultiplier: 5,
    finaleCrystals: { normal: 100, hard: 250 },
    finaleEggs: 2,
    milestoneKeyMinTier: { normal: 0, hard: 1 },
    damagePerFloor: { normal: 0.005, hard: 0.01 },
  },
  arcade: {
    maxEnergy: 5,
    energySeconds: 150,
    goldKills: 90,
    minGoldShare: 0.1,
    crystalPerf: 0.7,
    twoCrystalPerf: 0.95,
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
