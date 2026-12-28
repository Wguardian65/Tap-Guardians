import type { EliteTrait } from '../content/battleFlow';
import type { FirstStepId, MenuPlaceId } from '../content/firstSteps';
/**
 * Every tunable number that drives combat, stages and the economy lives here.
 * Formulas in src/economy and src/systems read from this object; nothing else should hardcode balance values.
 */
export interface BalanceConfig {
  /** The mega boss that closes every realm: tougher, with a longer timer and guaranteed crystals. */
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
    /** Each tap also deals this share of the companions' total damage per second (a flat share: tap bonuses apply to the Guardian's own tap damage). */
    tapCompanionShare: number;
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
    /**
     * "Companions are falling behind" hint after a failed boss: shown when a companion recruit or level adds this many
     * times more damage per gold than a Guardian level (the Guardian tapping behindTapsPerSecond).
     */
    behindValueRatio: number;
    behindTapsPerSecond: number;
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
  gear: {
    /** Gear Dust from salvaging one item, by rarity index. */
    salvageDust: number[];
    /** Share of the Dust spent on upgrades that salvaging gives back. */
    salvageRefund: number;
    /** Highest upgrade level (+N). */
    upgradeMax: number;
    /** Each +1 adds this share of the item's original stats. */
    upgradeStep: number;
    /** Dust for the first +1, by rarity index; level n+1 costs (n+1) times this. */
    upgradeCost: number[];
    /** Per chest tier: a chest of at least `rarity` is guaranteed once `after` chests in a row missed it. */
    pity: { rarity: number; after: number }[];
    /** Codex milestones: discovering this share of the Codex grants one chest's worth of keys of `tier`. */
    codexMilestones: { share: number; tier: number }[];
    loadouts: number;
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
  /**
   * Evolution Essence, the material that evolves companions (src/content/evolutions.ts). It drops from bosses past
   * `bossMinStage` (a `bossChance` roll), every Realm Guardian, chests from Silver up and Guild Raid tiers.
   */
  /** The Arena (src/content/arena.ts, src/simulation/arena/ArenaBattle.ts). */
  arena: {
    teamSize: number;
    maxStars: number;
    perStar: number;
    energyMax: number;
    energyPerAttack: number;
    energyWhenHit: number;
    energyPerTap: number;
    /** Energy every living fighter gains each second on its own. */
    energyPerSecond: number;
    maxTapsPerSecond: number;
    fightSeconds: number;
    /** Overtime: from this second, all damage grows until it is `overtimeMax` times at the bell. */
    overtimeFrom: number;
    overtimeMax: number;
    stepSeconds: number;
    startRating: number;
    eloK: number;
    fightsPerDay: number;
    tokens: { win: number; loss: number; hardBonus: number; easyPenalty: number; streakBonus: number; streakMax: number };
    unlock: { stage: number; companions: number };
    evolutionUlt: readonly number[];
    transcendentEnergy: number;
    /**
     * Seasons are UTC months. At a season's end the best league reached pays tokens (by league, Bronze first), Gold
     * and up add that league's title, and `borderFrom` (a league index) and up add the Champion's Laurel border; the
     * rating then moves `softReset` of the way back to the start. Each week pays tokens by the week's best league.
     * Only seasons and weeks with at least one fight pay.
     */
    season: { softReset: number; weeklyTokens: readonly number[]; seasonTokens: readonly number[]; titleFrom: number; borderFrom: number };
    /** Online opponents: the Easy offer only takes a player whose average stars are at most this much above yours. */
    onlineEasyStarSlack: number;
    /** Most Arena friends a player can save. */
    maxFriends: number;
  };
  /**
   * Corruption (src/content/corruption.ts): every loop through the realms after the first is a Corruption tier.
   * Each corrupted realm carries a Blight; its first Realm Guardian win per tier earns a Seal.
   */
  corruption: {
    /** Damage in the realms per Seal, multiplicative (1.1 = ×1.1 each). */
    sealDamage: number;
    /** Extra Realm Crystals from a corrupted Realm Guardian, per Corruption tier. */
    guardianCrystalsPerTier: number;
    /** Bestiary kills credited for each corrupted kill. */
    bestiaryKills: number;
    /** Elite Horde: chance a regular monster is an Elite, its HP and gold multipliers. */
    eliteChance: number;
    eliteHp: number;
    eliteGold: number;
  };
  /**
   * Monster Bestiary (src/content/bestiary.ts): kills of each realm monster raise its rank. Ranks above
   * Discovered add `damagePerRank` to damage against that realm's monsters, and each new rank pays crystals.
   */
  bestiary: {
    /** Kills for each rank of a realm monster (Discovered, Bronze, Silver, Gold, Mythic). About 200 per realm pass. */
    kills: number[];
    /** The same for the realm boss, which appears every tenth stage (10 per realm pass). */
    bossKills: number[];
    /** Damage against the realm's monsters per rank above Discovered, as a fraction. */
    damagePerRank: number;
    /** Realm Crystals paid when each rank is first reached and claimed. */
    crystals: number[];
  };
  essence: {
    bossMinStage: number;
    bossChance: number;
    /**
     * Most Essence bosses, Realm Guardians and chests can give in one (UTC) day (raids are not capped), so very long
     * sessions do not race through every evolution in a few days.
     */
    dailyCap: number;
    realmGuardian: number;
    /** Essence per chest opened, by chest tier (wooden, bronze, silver, golden, celestial). */
    perChest: number[];
    /** Essence per Guild Raid tier cleared, times the tier number. */
    raidTier: number;
  };
  /**
   * Ascension (src/content/ascension.ts): after `minRebirths` Rebirths the player may reset Rebirths and the skill
   * tree for Ascension Stars: `starsBase`, plus `starsPerRebirth` for every Rebirth past the minimum, plus one per
   * `stagesPerStar` of the stage reached.
   */
  ascension: {
    minRebirths: number;
    /** Each Ascension already completed raises the Rebirths the next one needs by this many. */
    rebirthsPerAscension: number;
    starsBase: number;
    starsPerRebirth: number;
    stagesPerStar: number;
    /** Extra Rebirth head start (stages per Rebirth) for every Ascension completed. */
    startStagePerRebirth: number;
  };
  /**
   * Guild Raids (src/content/raids.ts). An attempt is a timed fight against the Raid Boss. 100 Raid Points is the
   * damage the player's own companions and steady tapping deal over one attempt (GameSimulation.raidPointUnit), so
   * every member's attempts count about the same; a raid boss that falls inside the attempt adds a bonus per
   * second left. The server keeps its own copies of
   * attemptsPerDay, maxPoints and the tier health, so changing them here also needs a migration.
   */
  raid: {
    attemptSeconds: number;
    attemptsPerDay: number;
    /**
     * The raid boss in an attempt has this many times a steady attempt's damage as health: only a very strong
     * build brings it down, for a kill bonus.
     */
    hpMultiplier: number;
    killBonusPerSecond: number;
    maxPoints: number;
    /** Raid Medals per attempt: one per this many points, up to medalsMaxPerAttempt. */
    pointsPerMedal: number;
    medalsMaxPerAttempt: number;
    /** Per raid tier cleared (times the tier number): Realm Crystals and Raid Medals for every member who attacked. */
    tierCrystals: number;
    tierMedals: number;
  };
  /** Seasonal events (src/content/seasons.ts): how often their monsters and boss appear and what they pay. */
  season: {
    /**
     * Event monsters are paced by play time, not kills, so fast players do not race through the track: after one
     * appears, none can for `monsterCooldownSeconds` of play, then each ordinary spawn has `monsterChance`.
     */
    monsterCooldownSeconds: number;
    monsterChance: number;
    monsterReward: number;
    /** The same for the event boss, which replaces an ordinary boss (never a Realm Guardian). */
    bossCooldownSeconds: number;
    bossChance: number;
    bossReward: number;
    /** Currency in the once-a-day present, plus Realm Crystals. */
    presentReward: number;
    presentCrystals: number;
    /** Each bonus gift box after the track: Realm Crystals and one key of at least this tier. */
    bonusCrystals: number;
    bonusKeyMinTier: number;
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
    /** Realm Crystals dropped by a crystal mimic (flat; kept rare). */
    crystalMimicCrystals: number;
    relicKeeperCrystals: number;
    timePhantomHasteSeconds: number;
  };
  rebirth: {
    /** Stage whose Realm Guardian must be defeated before Rebirth is offered. Must be a Realm Guardian stage. */
    stage: number;
    /**
     * Rebirth damage is the larger of two curves: `1 + earlyDamagePerRebirth x Rebirths` (the first Rebirths, about
     * x1.55, x2.1, x2.65...) and `damageMultiplierPerRebirth ^ Rebirths` (compounding: it overtakes at about 11 Rebirths
     * and keeps every later Rebirth worth doing, where monster health grows 14% a stage). It multiplies all damage on
     * its own rather than adding to other bonuses. Ascension resets the count with the Rebirths.
     */
    earlyDamagePerRebirth: number;
    damageMultiplierPerRebirth: number;
    goldPerRebirth: number;
    /** Stages every completed Rebirth adds to the stage a new run starts on, before skill tree bonuses. */
    startStagePerRebirth: number;
    /** A new run never starts beyond this share of your best stage, so the climb always has somewhere to go. */
    startStageMaxShare: number;
    /** A new run after a Rebirth starts with this many regular kills' worth of gold for its starting stage. */
    startGoldKills: number;
    /** Minutes without a new best stage before the game calls Rebirth a good idea (the Skills tab pulses). */
    stallMinutes: number;
  };
  /** World Boss weekends (src/content/worldBoss.ts). Health and caps must match supabase/migrations/0013_world_boss.sql. */
  worldBoss: {
    attemptsPerDay: number;
    /** Shared points the first tier needs; each later tier needs hpGrowth times the one before. */
    baseHp: number;
    hpGrowth: number;
    tierCrystals: number;
  };
  /** One-time rewards for a new player's firsts (src/content/firstSteps.ts). Gold is worth this many regular kills at the best stage. */
  firstSteps: Record<FirstStepId, { goldKills: number; crystals: number; woodenKeys: number; gearDust: number }>;
  /** Best stage at which each menu place opens for a new player. */
  menuStages: Record<MenuPlaceId, number>;
  /** "A good place to stop": offered once a day after a boss loss, this far into a visit and once progress has stalled. */
  restHint: { visitMinutes: number; stallMinutes: number };
  /** The iPhone app asks for an App Store rating after a Rebirth, at most once in this many days. */
  review: { minDaysBetween: number };
  /** Saturday and Sunday (UTC): monster gold and chest-key drop chances are multiplied. */
  weekend: {
    goldMultiplier: number;
    keyChanceMultiplier: number;
  };
  /** The 28-day login calendar: every daily claim also fills one square; the last square gives a Vault Guardian. */
  calendar: {
    days: number;
    /** Extra Realm Crystals on these squares (day number to crystals). */
    crystalDays: Record<number, number>;
    /** Vault Guardian rarities the last square can give, in order; once all are owned it pays Vault Sigils. */
    guardianRarities: string[];
    fallbackSigils: number;
  };
  /** Guardian stars (0 to max): monsters defeated with that Guardian, plus duplicates from the Vault. */
  guardianStars: {
    max: number;
    /** Kills with the Guardian needed for each star, in order. */
    kills: number[];
    /** Gold bonus per star while that Guardian fights (0.02 = +2%). */
    goldPerStar: number;
  };
  offline: {
    capHours: number;
    /** Share of the live kill rate that companions keep up while the game is closed. */
    efficiency: number;
    minSeconds: number;
    maxKillsPerSecond: number;
    /**
     * The Guardian keeps swinging while the game is closed: this many taps a second count toward the offline kill
     * rate when it beats the companions' damage, so a brand-new player still comes back to some gold.
     */
    guardianTapsPerSecond: number;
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
    stageBase: Record<'normal' | 'hard' | 'mythic', number>;
    stagePerFloor: Record<'normal' | 'hard' | 'mythic', number>;
    /** Share of the matching stage's gold a floor kill pays, every time. */
    goldShare: number;
    /** Realm Crystals for the first clear of a normal floor (0 keeps crystals rare). */
    crystalsPerFloor: Record<'normal' | 'hard' | 'mythic', number>;
    /** Realm Crystals for the first clear of every tenth (milestone) floor. */
    milestoneCrystals: Record<'normal' | 'hard' | 'mythic', number>;
    /** Lowest chest key tier a milestone floor can pay on its first clear. */
    milestoneKeyMinTier: Record<'normal' | 'hard' | 'mythic', number>;
    /** Permanent all-damage bonus for every floor cleared, per mode. */
    /** Hard Tower floor that must be cleared before the Mythic Tower opens. */
    mythicUnlockHardFloor: number;
    damagePerFloor: Record<'normal' | 'hard' | 'mythic', number>;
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
    /** Idle auto-tap rate when the setting is on (does not spend the player tap budget). */
    autoTapPerSecond: number;
  };
  /**
   * Boss tells: stage bosses wind up a heavy blow the player can parry. A parry staggers the boss and it
   * takes extra damage; a miss heals it a little. Never on Tower floors (they have their own abilities).
   */
  /**
   * Online features. The guild boss's health is set in the database (1,500 hits per member, counting at
   * least 3; supabase/migrations/0003_community.sql); what counts as a hit and the rewards are here.
   */
  community: {
    guildBoss: { killHits: number; bossHits: number; crystals: number; keys: number; keyMinTier: number };
    /** Weekly Mythic Tower race: Realm Crystals for 1st, 2nd and 3rd, plus a racer's reward for everyone who climbed. */
    towerRace: { prizes: number[]; racerCrystals: number; racerKeys: number; racerKeyMinTier: number };
  };
  /** Daily login reward: one claim per UTC day; claiming on consecutive days grows a 7-day streak. */
  dailyLogin: {
    /** Days 1 to 7 of the streak (day 8 starts the week again). Gold is worth this many regular kills at the best stage. */
    days: { goldKills: number; crystals: number; keys: number; keyMinTier: number; essence?: number }[];
  };
  /** Playable Guardians (see `src/content/characters.ts`). */
  guardians: {
    /** The two starters the player did not pick join at this highest stage. */
    startersJoinStage: number;
    /** Highest stage that unlocks each stage-earned Guardian, by Guardian id. */
    stageUnlocks: Record<string, number>;
    /** Rebirths that unlock each Rebirth-earned Guardian, by Guardian id. */
    rebirthUnlocks: Record<string, number>;
    /** Guardian collection milestones: Guardians owned and the Realm Crystals each pays (src/content/guardianCollection.ts). */
    collection: { count: number; crystals: number }[];
    /** Realm Crystals for owning every Guardian outside the Vault (with the Pantheon Border). */
    collectionAllFree: number;
    /** Realm Crystals for owning every Vault Guardian (with the Keeper of the Vault title). */
    collectionAllVault: number;
    bossUnlocks: Record<string, number>;
    bossesForCantor: number;
    /** Vault Sigils back for a Vault prize (Guardian or set piece) already owned. */
    vaultDuplicateSigils: number;
    /** Every this many Relic Vault spins, one is at least Eternal (the counter resets on any Eternal or Absolute). */
    vaultPityEvery: number;
    /** All-damage bonus for each completed Vault set (aura, trail and weapon owned), and the cap for all sets together. */
    vaultSetBonus: number;
    vaultSetBonusCap: number;
    /** Realm Crystals back for each Vault gear look owned before Vault drops became Guardians. */
    retiredLookCrystals: number;
  };
  /**
   * What the player does in every fight of the main climb (src/simulation/BattleFlow.ts): the combo and Fury, weak
   * points, Elites and realm boss tricks. Never in the Tower, raids, the Arena or the Rift.
   */
  flow: {
    combo: {
      unlockStage: number;
      /** Taps to fill the combo, and how many a weak point hit counts for. */
      full: number;
      weakPointHits: number;
      /** Tap damage multiplier just before Fury; it grows evenly with the combo. */
      fullDamage: number;
      /** Seconds without a tap before the combo starts to fade, and hits lost per second after that. */
      graceSeconds: number;
      decayPerSecond: number;
      furySeconds: number;
      furyDamage: number;
      furyGold: number;
    };
    weakPoint: {
      unlockStage: number;
      /** Seconds between weak points (random within the range), and how long one stays. */
      every: [number, number];
      seconds: number;
      /** A weak point hit always crits; its damage is multiplied by this as well. */
      damage: number;
      /** How far from the monster's middle it can appear, as a share of the monster's half size. */
      spread: number;
      /** An Armored Elite shows a weak point within this many seconds. */
      armoredWait: number;
    };
    elite: {
      unlockStage: number;
      chance: number;
      hp: Record<EliteTrait, number>;
      gold: Record<EliteTrait, number>;
      /** Chance of a Wooden key or better, on top of the usual key chance. */
      keyChance: Record<EliteTrait, number>;
      /** Share of normal damage an Armored Elite takes outside its weak point. */
      armoredDamage: number;
      swiftFleeSeconds: number;
    };
    trick: {
      unlockStage: number;
      /** Seconds into the fight before the first trick, or sooner once the boss drops below this share of health. */
      firstSeconds: number;
      startsAtHealth: number;
      everySeconds: number;
      /** How long a trick lasts if it is not answered, and the taps that end it. */
      seconds: number;
      taps: number;
      shieldDamage: number;
      mendPerSecond: number;
      helpersPerSecond: number;
      rageTimer: number;
      /** Seconds the boss is staggered when its trick is beaten (damage as in `bossTells`). */
      staggerSeconds: number;
    };
  };
  bossTells: {
    /** Highest stage reached before tells start, so new players learn to tap first. */
    unlockStage: number;
    /** Seconds into a fight before the first tell, and between tells (random within each range). */
    firstDelay: [number, number];
    interval: [number, number];
    /** Seconds the player has to parry; Realm Guardians give less. */
    windowSeconds: number;
    guardianWindowSeconds: number;
    staggerSeconds: number;
    /** Damage the boss takes while staggered, as a multiplier. */
    staggerDamageMultiplier: number;
    /** Share of the boss's maximum health it regains when a tell is not parried. */
    missHealShare: number;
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
  /**
   * Sim playtest (engaged 6 taps/s, seed 7): ~55m to stage 100, ~23m on the Realm Guardian, ~78m to first
   * Rebirth; R1 ~24% of R0; Tower at stage 30 clears ~29 floors. See tests/unit/playtestReport.test.ts.
   */
  realmGuardian: { every: 100, hpMultiplier: 2.75, timerSeconds: 55, goldMultiplier: 4.5, crystals: 1, scale: 1.3 },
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
    /** Playtested: keeps first engaged climb near 70–100 minutes including the guardian fight. */
    hpGrowthPerStage: 1.1405,
    hpRealmStep: 1.5,
    bossHpMultiplier: 16.5,
  },
  gold: {
    goldPerHp: 0.305,
    bossGoldMultiplier: 6.1,
    firstClearMultiplier: 1,
  },
  guardian: {
    baseTapDamage: 1,
    baseUpgradeCost: 20,
    upgradeCostGrowth: 1.0755,
    milestoneEvery: 10,
    milestoneMultiplier: 1.3,
    baseCritChance: 0.06,
    baseCritMultiplier: 2.5,
    maxLevel: 1_000_000,
    weaponTierLevels: [25, 75, 150],
    tapCompanionShare: 0.04,
  },
  companions: {
    dpsBase: 0.58,
    dpsTierGrowth: 2.4,
    levelGrowth: 1.1125,
    strikeSeconds: 1.3,
    recruitBase: 45,
    recruitTierGrowth: 6.1,
    upgradeFraction: 0.3,
    upgradeGrowth: 1.12,
    behindValueRatio: 3,
    behindTapsPerSecond: 6,
  },
  abilities: {
    manaBase: 100,
    manaPerLevel: 0.15,
    regenBase: 0.55,
    regenPerLevel: 0.0012,
    maxLevel: 100,
    learnCostLevels: 20,
    levelCostStep: 6,
    durationPerLevel: 0.012,
    cooldownPerLevel: 0.0035,
    cooldownFloor: 0.55,
    manaCostPerLevel: 0.004,
    pulseSeconds: 0.45,
  },
  equipment: {
    inventoryCap: 150,
  },
  gear: {
    salvageDust: [1, 3, 8, 20, 50, 120, 300, 0, 0, 0, 0],
    salvageRefund: 0.5,
    upgradeMax: 10,
    upgradeStep: 0.08,
    upgradeCost: [2, 5, 12, 30, 70, 160, 400, 0, 0, 0, 0],
    pity: [
      // About three times the usual wait for each tier's target: a bad-luck safety net, not a power boost.
      { rarity: 2, after: 30 },
      { rarity: 3, after: 40 },
      { rarity: 4, after: 60 },
      { rarity: 5, after: 100 },
      { rarity: 6, after: 150 },
    ],
    // Shares of every item at every rarity (Common to Divine): the last steps need many Divine finds.
    codexMilestones: [
      { share: 0.1, tier: 1 },
      { share: 0.25, tier: 2 },
      { share: 0.5, tier: 3 },
      { share: 0.75, tier: 4 },
      { share: 1, tier: 4 },
    ],
    loadouts: 3,
  },
  keys: {
    regularChance: 0.07,
    bossChance: 0.5,
    milestoneEvery: 10,
    milestoneMinTier: 1,
    guardianMinTier: 2,
    crystalMimicMinTier: 1,
  },
  arena: {
    teamSize: 3,
    maxStars: 8,
    /** Stat gain per star above one. */
    perStar: 0.04,
    energyMax: 100,
    energyPerAttack: 14,
    energyWhenHit: 7,
    /** Energy each living ally gains per counted tap. */
    energyPerTap: 0.8,
    energyPerSecond: 4,
    /** Taps counted per second at most. */
    maxTapsPerSecond: 8,
    fightSeconds: 60,
    overtimeFrom: 40,
    overtimeMax: 3,
    stepSeconds: 0.05,
    startRating: 1000,
    eloK: 32,
    fightsPerDay: 10,
    tokens: { win: 10, loss: 2, hardBonus: 4, easyPenalty: 3, streakBonus: 1, streakMax: 5 },
    unlock: { stage: 100, companions: 3 },
    /** Ultimate power by evolution tier (1 base, 2 Awakened, 3 Transcendent). */
    evolutionUlt: [1, 1, 1.25, 1.5],
    /** A Transcendent companion starts with this much energy. */
    transcendentEnergy: 40,
    season: {
      softReset: 0.5,
      weeklyTokens: [10, 20, 35, 50, 70, 90],
      seasonTokens: [40, 80, 150, 250, 400, 600],
      titleFrom: 2,
      borderFrom: 4,
    },
    onlineEasyStarSlack: 0,
    maxFriends: 30,
  },
  corruption: {
    sealDamage: 1.1,
    guardianCrystalsPerTier: 2,
    bestiaryKills: 2,
    eliteChance: 0.25,
    eliteHp: 3,
    eliteGold: 2.5,
  },
  bestiary: {
    kills: [1, 50, 250, 1000, 5000],
    bossKills: [1, 3, 10, 50, 250],
    damagePerRank: 0.02,
    crystals: [0, 1, 2, 3, 5],
  },
  essence: {
    bossMinStage: 200,
    bossChance: 0.1,
    dailyCap: 150,
    realmGuardian: 3,
    perChest: [0, 1, 2, 4, 10],
    raidTier: 2,
  },
  ascension: {
    minRebirths: 12,
    rebirthsPerAscension: 4,
    starsBase: 8,
    starsPerRebirth: 3,
    stagesPerStar: 150,
    startStagePerRebirth: 40,
  },
  raid: {
    attemptSeconds: 30,
    attemptsPerDay: 3,
    hpMultiplier: 2000,
    killBonusPerSecond: 10,
    maxPoints: 1200,
    pointsPerMedal: 8,
    medalsMaxPerAttempt: 30,
    tierCrystals: 8,
    tierMedals: 25,
  },
  season: {
    monsterCooldownSeconds: 240,
    monsterChance: 0.35,
    monsterReward: 1,
    bossCooldownSeconds: 1800,
    bossChance: 0.5,
    bossReward: 8,
    presentReward: 15,
    presentCrystals: 5,
    bonusCrystals: 15,
    bonusKeyMinTier: 1,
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
    relicKeeperCrystals: 1,
    timePhantomHasteSeconds: 20,
  },
  rebirth: {
    stage: 100,
    /** Gear wipe is harsh; these must make R1 clearly faster than R0 without Tower damage. */
    earlyDamagePerRebirth: 0.55,
    damageMultiplierPerRebirth: 1.2,
    goldPerRebirth: 0.45,
    startStagePerRebirth: 10,
    startStageMaxShare: 0.58,
    startGoldKills: 48,
    stallMinutes: 5,
  },
  worldBoss: {
    attemptsPerDay: 3,
    baseHp: 20000,
    hpGrowth: 1.6,
    tierCrystals: 6,
  },
  weekend: {
    goldMultiplier: 2,
    keyChanceMultiplier: 2,
  },
  firstSteps: {
    level: { goldKills: 8, crystals: 0, woodenKeys: 0, gearDust: 0 },
    hire: { goldKills: 15, crystals: 0, woodenKeys: 0, gearDust: 0 },
    // Exactly one Wooden Chest, so the next lesson is opening it.
    boss: { goldKills: 0, crystals: 0, woodenKeys: 3, gearDust: 0 },
    chest: { goldKills: 0, crystals: 2, woodenKeys: 0, gearDust: 0 },
    rare: { goldKills: 0, crystals: 0, woodenKeys: 0, gearDust: 10 },
  },
  menuStages: {
    today: 1,
    journal: 1,
    shop: 3,
    bestiary: 5,
    event: 6,
    arcade: 8,
    worldboss: 12,
    ranks: 16,
    guilds: 20,
    arena: 60,
    corruption: 100,
  },
  restHint: { visitMinutes: 10, stallMinutes: 3 },
  review: { minDaysBetween: 120 },
  calendar: {
    days: 28,
    crystalDays: { 7: 10, 14: 15, 21: 20 },
    guardianRarities: ['ascendant', 'primordial'],
    fallbackSigils: 40,
  },
  guardianStars: {
    max: 5,
    kills: [5000, 25000, 100000, 400000, 1500000],
    goldPerStar: 0.02,
  },
  offline: {
    capHours: 8,
    efficiency: 0.58,
    minSeconds: 60,
    maxKillsPerSecond: 0.58,
    guardianTapsPerSecond: 1,
  },
  skillPoints: {
    /** Flat points for Rebirthing right at the gate — trees take many Rebirths to finish. */
    rebirthBase: 4,
    /** Extra points per stage past this Rebirth's gate. */
    perStagePast: 0.4,
    /** Quadratic so deep pushes past the gate pay off against the steep node costs. */
    curve: 0.0004,
  },
  tower: {
    unlockStage: 10,
    floorSeconds: 34,
    bossSeconds: 52,
    stageBase: { normal: 10, hard: 450, mythic: 1250 },
    stagePerFloor: { normal: 11, hard: 16, mythic: 32 },
    goldShare: 0.5,
    crystalsPerFloor: { normal: 0, hard: 0, mythic: 0 },
    milestoneCrystals: { normal: 1, hard: 1, mythic: 2 },
    milestoneKeyMinTier: { normal: 0, hard: 1, mythic: 2 },
    damagePerFloor: { normal: 0.006, hard: 0.012, mythic: 0.02 },
    mythicUnlockHardFloor: 50,
  },
  arcade: {
    maxEnergy: 5,
    energySeconds: 150,
    goldKills: 95,
    minGoldShare: 0.1,
    crystalPerf: 0.94,
    twoCrystalPerf: 0.995,
  },
  input: {
    maxTapsPerSecond: 20,
    autoTapPerSecond: 4,
  },
  community: {
    guildBoss: { killHits: 1, bossHits: 10, crystals: 3, keys: 1, keyMinTier: 2 },
    towerRace: { prizes: [10, 6, 4], racerCrystals: 1, racerKeys: 1, racerKeyMinTier: 1 },
  },
  dailyLogin: {
    days: [
      { goldKills: 30, crystals: 0, keys: 0, keyMinTier: 0 },
      { goldKills: 0, crystals: 0, keys: 1, keyMinTier: 0 },
      { goldKills: 60, crystals: 0, keys: 0, keyMinTier: 0 },
      { goldKills: 0, crystals: 3, keys: 0, keyMinTier: 0 },
      { goldKills: 0, crystals: 0, keys: 2, keyMinTier: 1 },
      { goldKills: 120, crystals: 0, keys: 0, keyMinTier: 0 },
      { goldKills: 0, crystals: 6, keys: 1, keyMinTier: 2, essence: 10 },
    ],
  },
  guardians: {
    startersJoinStage: 50,
    stageUnlocks: {
      'dawnforged-knight': 25,
      'duskwind-ranger': 40,
      'moonwoven-warden': 75,
      'ironfist-monk': 100,
      'emberlord': 150,
      'ashfang-rogue': 200,
      'watch-captain': 300,
      'skyreach-huntress': 500,
      'obsidian-oracle': 1000,
    },
    rebirthUnlocks: { 'ancient-champion': 1, 'tidecaller-lancer': 3, 'dragonspine-lancer': 6, 'eclipse-paladin': 10 },
    bossUnlocks: { 'kingslayer-huntress': 1000 },
    collection: [
      { count: 10, crystals: 5 },
      { count: 20, crystals: 10 },
      { count: 30, crystals: 15 },
      { count: 40, crystals: 20 },
      { count: 50, crystals: 40 },
      { count: 60, crystals: 50 },
      { count: 75, crystals: 80 },
    ],
    collectionAllFree: 40,
    collectionAllVault: 100,
    bossesForCantor: 250,
    vaultDuplicateSigils: 5,
    vaultPityEvery: 20,
    vaultSetBonus: 0.025,
    vaultSetBonusCap: 0.5,
    retiredLookCrystals: 36,
  },
  flow: {
    combo: { unlockStage: 3, full: 60, weakPointHits: 6, fullDamage: 1.15, graceSeconds: 1.5, decayPerSecond: 12, furySeconds: 6, furyDamage: 1.5, furyGold: 1.25 },
    weakPoint: { unlockStage: 4, every: [6, 10], seconds: 2.4, damage: 2.5, spread: 0.5, armoredWait: 0.8 },
    elite: {
      unlockStage: 8,
      chance: 0.04,
      hp: { armored: 1.2, swift: 1.2, golden: 2 },
      gold: { armored: 4, swift: 5, golden: 10 },
      keyChance: { armored: 0.35, swift: 0.25, golden: 0.1 },
      armoredDamage: 0.5,
      swiftFleeSeconds: 10,
    },
    trick: {
      unlockStage: 10,
      firstSeconds: 6,
      startsAtHealth: 0.7,
      everySeconds: 14,
      seconds: 5,
      taps: 14,
      shieldDamage: 0.5,
      mendPerSecond: 0.02,
      helpersPerSecond: 0.015,
      rageTimer: 1.6,
      staggerSeconds: 2.5,
    },
  },
  bossTells: {
    unlockStage: 5,
    firstDelay: [3.5, 6],
    interval: [8, 11],
    windowSeconds: 1.6,
    guardianWindowSeconds: 1.25,
    staggerSeconds: 2.5,
    staggerDamageMultiplier: 1.5,
    missHealShare: 0.05,
  },
  simulation: {
    fixedStepSeconds: 1 / 30,
    /** Cap catch-up steps so a long tab-hide on phones does not hitch the frame. */
    maxStepsPerFrame: 5,
    maxFrameSeconds: 0.2,
  },
  save: {
    autosaveSeconds: 15,
    debounceMs: 600,
  },
};
