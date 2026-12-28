import { ELITE_TRAIT_INFO, type EliteTrait, type FlowTipId } from '../content/battleFlow';
import { getCompanionTeam, teamsAmong, type CompanionTeam } from '../content/companionTeams';
import { BattleFlow, type BossTrickState } from './BattleFlow';
import { MENU_PLACES, menuPlaceDue, type FirstStepId, type MenuPlaceId } from '../content/firstSteps';
import type { ArenaHistoryEntry } from "./state";
import { guardianMilestones, type GuardianMilestone } from '../content/guardianCollection';
import { LEAGUES, arenaSeason, companionStars, getArenaShopItem, guardianStars, leagueIndex, makeBot, onlineOpponent, ratingChange, seasonResetRating, seasonReward, type ArenaTeam, type BotOpponent, type Difficulty, type OnlineArenaPlayer } from '../content/arena';
import { isoWeek } from '../content/rift';
import { blightAt, corruptionTier, sealId, sealMultiplier } from '../content/corruption';
import { BESTIARY_ENTRIES, bestiaryIdOf, bestiaryRank, bestiaryUnclaimed, getBestiaryEntry, realmBestiaryMultiplier } from '../content/bestiary';
import { BALANCE, type BalanceConfig } from '../config/balance';
import { rollTapDamage, TapLimiter } from '../combat/combat';
import { abilityEffectsAt, getAbilityDef, type AbilityEffect } from '../content/abilities';
import { COMPANIONS, getCompanionDef, type CompanionDef } from '../content/companions';
import { getArcadeDef, type ArcadeKind } from '../content/arcade';
import { getPathNode, pathNodeCost } from '../content/paths';
import { ACHIEVEMENTS, getAchievementDef, isAchievementUnlocked } from '../content/achievements';
import { getSpecialDef, RANDOM_SPECIAL_KINDS, type SpecialKind } from '../content/specials';
import { periodKeysAt, questsForPeriod, type QuestDef, type QuestKind, type QuestPeriodId } from '../content/quests';
import { getItemBase, RARITY_INDEX, SETS, SLOTS, type Slot } from '../content/equipment';
import { CHARACTERS, DEFAULT_CHARACTER, getCharacter, ownsGuardian, type CharacterDef, type GuardianProgress } from '../content/characters';
import { DEFAULT_SLASH_TRAIL, getExclusiveCosmetic, getSlashTrail, type ExclusiveCosmeticKind } from '../content/cosmetics';
import { getCrystalOffer, type CrystalOfferDef } from '../content/crystalShop';
import { getVaultPack, rollVaultRarity, VAULT_RARITY_PULL_WEIGHTS, type VaultSpinCount } from '../content/vaultCatalog';
import { getStoreProduct, STARTER_PACK_STAGE } from '../content/storeProducts';
import { completedVaultSets, isTopVaultRarity, ownedVaultPrizes, vaultPrizePool, type VaultPrizeKind } from '../content/vaultPrizes';
import { sanitizeVaultCosmetics } from '../persistence/saveFormat';
import { getRaidBoss, RAID_SHOP, raidTierKeyTier } from '../content/raids';
import { nextEvolution } from '../content/evolutions';
import { CONSTELLATIONS, constellationCost, constellationSkillPointBonus, getConstellation } from '../content/ascension';
import { activeSeason, activeSeasonEvent, seasonDayKey, type SeasonDef, type SeasonEvent, type SeasonReward } from '../content/seasons';
import { TOWER_FINALES, TOWER_FLOORS, TOWER_MODES, towerFloorDef, towerTopFloor, type BossFightDef, type TowerBossAbility, type TowerMode } from '../content/tower';
import { getMonsterDef } from '../content/monsters';
import { realmForStage, realmIndexForStage } from '../content/realms';
import type { RealmDef } from '../content/types';
import type { Bonuses, StatKey } from '../content/stats';
import { Decimal, ZERO } from '../core/bignum';
import { isWeekend, weekendGold, weekendKeys } from '../content/weekend';
import { getWorldBoss, worldBossTierReward } from '../content/worldBoss';
import { Emitter } from '../core/events';
import { createRng, type Rng } from '../core/rng';
import {
  bossGold,
  bossHp,
  isRealmGuardianStage,
  computeGuardianStats,
  monsterGold,
  monsterHp,
  quoteGuardianPurchase,
  type BuyMode,
  type GuardianStats,
  type PurchaseQuote,
  type StatModifiers,
} from '../economy/formulas';
import { abilityLevelCost, abilityStatsAt } from '../systems/abilities';
import {
  canRecruit,
  companionDps,
  companionRecruitCost,
  companionUpgradeCost,
  evolutionCost,
  quoteCompanionPurchase,
  MAX_SHOWN_COMPANIONS,
  shownCompanions,
} from '../systems/companions';
import {
  offlineCapSeconds,
  rebirthGuardianBeaten,
  rebirthRequiredStage,
  skillPointsForRebirth,
  skillPointsSpent,
} from '../systems/progression';
import { applyUpgrade, codexMilestonesReached, codexProgress, createItem, itemScore, rollChestRarity, rollKeyTier, salvageDust, sellValue, upgradeCost } from '../systems/equipment';
import { castInterval, createBossFight, phaseIndexFor, pickAbility } from './bossFight';
import { CHEST_TIERS } from '../content/chests';
import {
  abilityGoldMultiplier,
  activeEffects,
  computeBonuses,
  computeModifiers,
  isAbilityUnlocked,
  manaRegenFor,
  maxManaFor,
} from '../systems/modifiers';
import {
  createInitialState,
  emptyQuestPeriod,
  type AbilityRuntime,
  type AutoSalvage,
  type ArenaReplayRecord,
  type GameState,
  type BarrierKind,
  type BossFightState,
  type Item,
  type MonsterState,
  type SeasonEventProgress,
  type RaidResult,
  type RiftRunEnd,
  type TowerResult,
} from './state';


/** Supporter Pack: gold bonus, and the Founder title and border it adds. */
const SUPPORTER_GOLD = 0.25;
export const FOUNDER_TITLE = 'founder';
export const FOUNDER_BORDER = 'founder-border';

/** What a first step paid (src/content/firstSteps.ts). */
export interface FirstStepReward {
  gold: Decimal;
  crystals: number;
  woodenKeys: number;
  gearDust: number;
}

export interface OfflineReport {
  elapsedSeconds: number;
  creditedSeconds: number;
  /** The offline cap that applied (seconds). */
  capSeconds: number;
  capped: boolean;
  /** Whether any companion was recruited, so the welcome screen can explain a quiet absence. */
  hasCompanions: boolean;
  kills: number;
  gold: Decimal;
  /** Whole Arcade energy points refilled while away. */
  arcadeEnergy: number;
}

export interface ArcadeReward {
  kind: ArcadeKind;
  perf: number;
  gold: Decimal;
  crystals: number;
  newBest: boolean;
}

/** One Relic Vault pull: a Vault Guardian, or a piece of a Vault set (aura, slash trail or held weapon). */
export interface VaultDrop {
  kind: VaultPrizeKind;
  /** The prize won: a Guardian, exclusive cosmetic or slash trail id. */
  id: string;
  rarity: number;
  /** Already owned: paid back as `refund` Vault Sigils instead. */
  duplicate: boolean;
  refund: number;
  name: string;
  /** This spin was the guaranteed Eternal-or-better one. */
  guaranteed: boolean;
}

export interface RebirthPreview {
  allowed: boolean;
  skillPoints: number;
  startStage: number;
  startGold: Decimal;
  /** Stage that must be cleared before this Rebirth opens (100, 200, 300, …). */
  requiredStage: number;
}

/** A stage boss's tell. `windup` counts down the parry window; `stagger` the bonus-damage time after a parry. */
export interface DailyReward {
  gold: Decimal;
  crystals: number;
  keys: number;
  keyMinTier: number;
  /** Evolution Essence (not counted toward the daily Essence cap). */
  essence: number;
}

export interface DailyStatus {
  /** True until today's reward is claimed. */
  available: boolean;
  /** Streak day (1 to 7) that today's claim pays, or that was paid today. */
  day: number;
  /** Consecutive days including today's claim. */
  streak: number;
  /** A streak existed but a day was missed, so this claim starts again from day 1. */
  broken: boolean;
  reward: DailyReward;
}

export interface DailyClaim {
  day: number;
  streak: number;
  gold: Decimal;
  crystals: number;
  essence: number;
  /** Tier of each key granted. */
  keyTiers: number[];
  /** The calendar square this claim filled. */
  calendar: CalendarClaim;
}

export type CalendarPrize = { kind: 'guardian'; id: string; name: string } | { kind: 'sigils'; amount: number };

export interface CalendarClaim {
  day: number;
  crystals: number;
  /** The last square's prize, when this claim filled it. */
  prize: CalendarPrize | null;
}

export interface BossTellState {
  /** The boss this belongs to; a new boss starts fresh. */
  uid: number;
  /** Seconds until the next wind-up. */
  next: number;
  /** Seconds left to parry (0 when not winding up). */
  windup: number;
  /** Length of the current parry window, for the UI's countdown ring. */
  window: number;
  /** Seconds of stagger left after a parry. */
  stagger: number;
}

export interface SimEvents {
  monsterSpawned: { monster: MonsterState };
  monsterDamaged: { monster: MonsterState; amount: Decimal; crit: boolean; ally: boolean };
  monsterKilled: { monster: MonsterState; gold: Decimal };
  guardianStar: { guardianId: string; stars: number };
  /** An Arena fight ended and its result was recorded. */
  arenaResult: { won: boolean; ratingDelta: number; tokens: number; rating: number };
  arenaPayout: { kind: 'season' | 'week'; tokens: number };
  /** The first win against a corrupted realm's Realm Guardian at a tier earned a Seal. */
  corruptionSeal: { id: string; tier: number; realmId: string; seals: number };
  /** A Bestiary page reached a new rank (1 = Discovered, 5 = Mythic). */
  bestiaryRank: { id: string; rank: number };
  /** A monster removed without a kill (boss timeout, retreat, or replaced by a boss challenge). */
  monsterDespawned: { monster: MonsterState; reason: 'bossTimeout' | 'retreat' | 'replaced' | 'fled' };
  specialFound: { kind: SpecialKind; stage: number };
  seasonCurrency: { amount: number; total: number; source: 'kill' | 'present' };
  seasonClaimed: { index: number };
  specialFled: { kind: SpecialKind };
  towerStarted: { mode: TowerMode; floor: number };
  towerFloorCleared: { mode: TowerMode; floor: number; first: boolean; crystals: number };
  towerEnded: TowerResult;
  raidStarted: { bossId: string; tier: number };
  ascended: { stars: number; ascensions: number };
  companionEvolved: { companionId: string; tier: number };
  essenceGained: { amount: number; total: number };
  raidEnded: RaidResult;
  bossPhase: { monster: MonsterState; index: number; name: string; description: string };
  bossAbility: { monster: MonsterState; ability: TowerBossAbility; phase: number };
  bossLastStand: { monster: MonsterState; name: string; description: string };
  bossBlocked: { monster: MonsterState; source: 'barrier' | 'shield'; kind?: BarrierKind; amount: Decimal };
  bossBarrierBroken: { monster: MonsterState; kind: BarrierKind; remaining: number };
  bossRebirth: { monster: MonsterState; share: number };
  bossBanished: { monster: MonsterState; companionId: string; seconds: number };
  titleEarned: { id: string };
  cosmeticEarned: { id: string };
  questCompleted: { id: string; period: QuestPeriodId };
  dailyClaimed: { day: number; streak: number };
  achievementUnlocked: { id: string };
  /** A new player's first time doing a core thing, with what it paid. */
  firstStep: { id: FirstStepId; reward: FirstStepReward };
  /** Menu places that just opened. */
  menuOpened: { ids: MenuPlaceId[] };
  bossStarted: { monster: MonsterState; duration: number };
  /** A stage boss winds up a heavy blow: parry within `window` seconds. */
  bossTell: { monster: MonsterState; window: number };
  /** The player parried: the boss is staggered and takes extra damage for `seconds`. */
  bossParried: { monster: MonsterState; seconds: number; multiplier: number };
  /** The tell was not parried in time: the boss regained `healed` health. */
  bossTellMissed: { monster: MonsterState; healed: Decimal };
  /** The combo filled: bigger hits and more gold for `seconds`. */
  furyStarted: { seconds: number };
  furyEnded: Record<string, never>;
  weakPointHit: { monster: MonsterState; damage: Decimal };
  eliteDefeated: { monster: MonsterState; trait: EliteTrait };
  eliteFled: { trait: EliteTrait };
  /** A realm boss used its trick; `beaten` when the player answered it in time (the boss is staggered). */
  bossTrick: { monster: MonsterState; trick: BossTrickState };
  bossTrickEnded: { monster: MonsterState; trick: BossTrickState; beaten: boolean };
  /** The first time this happens in a save. */
  flowTip: { id: FlowTipId };
  bossFailed: { reason: 'timeout' | 'retreat' };
  stageAdvanced: { from: number; to: number; realmChanged: boolean; newHighest: boolean };
  guardianUpgraded: { levels: number; level: number; cost: Decimal; weaponTierChanged: boolean };
  companionStrike: { companionId: string; damage: Decimal };
  companionChanged: { companionId: string; level: number; recruited: boolean };
  rebirthed: { skillPoints: number; rebirths: number; stage: number };
  arcadeFinished: ArcadeReward;
  abilityUsed: { abilityId: string };
  abilityEnded: { abilityId: string };
  abilityPulse: { abilityId: string; damage: Decimal; crit?: boolean; kind?: 'meteors' | 'autoTap' };
  /** Idle auto-tap setting fired a real tap. */
  autoTapped: { damage: Decimal; crit: boolean };
  abilityLevelled: { abilityId: string; level: number };
  itemFound: { item: Item; overflow: boolean };
  keyFound: { tier: number; total: number };
  /** `opened` is set when several tiers were opened together (Open all ready chests). */
  chestOpened: { tier: number; items: Item[]; opened?: { tier: number; count: number }[]; essence?: number };
  /** Rift: a run ended (fail, abandon or win); an open choice changed; a Rift Boss fell; a boss input landed. */
  riftEnded: { end: RiftRunEnd };
  riftChoice: Record<string, never>;
  riftBossBeaten: { name: string; grade: string };
  riftMech: { result: 'hit' | 'miss' | 'open' };
  riftNotice: { message: string; tone: 'info' | 'good' | 'warn' };
  /** A big moment: a fusion found, BUILD COMPLETE, a Jackpot, a last-second boss kill. */
  riftStamp: { kind: 'fusion' | 'build' | 'jackpot' | 'clutch' | 'deep'; title: string; text: string };
  /** The pack was full, so gear was salvaged automatically to make room. */
  autoSalvaged: { count: number; dust: number };
  /** A new Codex entry (first time this item was ever found). */
  codexFound: { baseId: string; rarity: number };
  crystalPurchased: { offerId: string; cost: number };
  /** Relic Vault pack opened; items were added to inventory. */
  vaultOpened: { spins: number; cost: number; drops: VaultDrop[] };
  /** Equipment or inventory changed; UI panels re-render from state. */
  loadoutChanged: Record<string, never>;
  /** Fired after any change the save system should checkpoint (purchases, stage clears, boss results). */
  checkpoint: { reason: string };
}

export interface TapResult {
  damage: Decimal;
  crit: boolean;
  killed: boolean;
  weakPoint?: boolean;
}

export interface Derived {
  guardianLevel: number;
  bonuses: Bonuses;
  mods: StatModifiers;
  guardian: GuardianStats;
  effects: AbilityEffect[];
  goldAbility: Decimal;
  maxMana: number;
  manaRegen: number;
  companionStrikeDamage: Record<string, Decimal>;
  /** Companions' damage per second, after attack speed. */
  companionDps: Decimal;
}

/**
 * Extra rules a game mode layers on the simulation. The main game sets none; the Rift (RiftSimulation) sets them to
 * add Boons, collapse timers, Rift Bosses and its fail rules without forking the combat code.
 */
export interface SimRules {
  /** Runs first every tick; true pauses the battle (an open choice, or a finished run). */
  beforeTick?(dt: number): boolean;
  /** Extra stat bonuses on top of gear, companions and the skill tree. */
  bonuses?(): Partial<Record<StatKey, number>>;
  /** False blocks taps (and so the tap does nothing). */
  tapAllowed?(): boolean;
  abilitiesAllowed?(): boolean;
  /** Changes a tap's damage after its roll. */
  tapDamage?(damage: Decimal, crit: boolean, monster: MonsterState): Decimal;
  /** Changes any damage about to land on a monster (taps, companions, abilities). */
  damage?(amount: Decimal, monster: MonsterState, ally: boolean): Decimal;
  /** A monster was just created; the mode may rename, retint or rescale it before it appears. */
  onSpawn?(monster: MonsterState): void;
  /** Seconds on a boss's timer, when the mode sets its own. */
  bossSeconds?(monster: MonsterState): number;
  /** Whether a stage ends with a boss; without one it ends after its monsters. */
  stageHasBoss?(stage: number): boolean;
  /** Whether boss tells (parry prompts) run on this boss. */
  tells?(monster: MonsterState): boolean;
  onKill?(monster: MonsterState): void;
  onStageAdvanced?(from: number, to: number): void;
  /** A parry landed; `early` is the share of the window still left (1 = the instant it opened). */
  onParry?(early: number): void;
  /** Multiplies what Guardian levels or companions cost. */
  costMultiplier?(kind: 'guardian' | 'companion'): number;
  /** False blocks recruiting companions. */
  recruitAllowed?(): boolean;
  /** Replaces a tap's crit chance (for example 1 to force a crit, 0 for none). */
  critChance?(chance: number): number;
  /** Multiplies an ability's mana cost and cooldown. */
  abilityCost?(id: string): { mana: number; cooldown: number };
  onAbilityUsed?(id: string): void;
  /** Mana regeneration past the cap goes here (true when the mode kept it). */
  overflowMana?(amount: number): void;
  /** Extra damage dealt by the hit that killed a monster, past its remaining health. */
  onOverkill?(amount: Decimal, monster: MonsterState): void;
  /** A boss timer ran out. True when the mode handled it, so the normal retreat-and-farm does not happen. */
  onBossTimeout?(monster: MonsterState): boolean;
  /** No retreating from bosses in this mode. */
  noRetreat?: boolean;
}

/**
 * Deterministic, render-free game simulation. All progression rules live here and are driven
 * by `tick(dt)` and player commands. Rendering and UI subscribe to `events`.
 */
/** Who a fight was against, for the match history. */
export interface ArenaFoe {
  name: string;
  guardian: string;
  player: boolean;
  /** A real player's account id. */
  id?: string;
}

export class GameSimulation {
  readonly events = new Emitter<SimEvents>();
  readonly cfg: BalanceConfig;
  state: GameState;
  protected rng: Rng;
  /** Mode rules (the Rift); empty in the main game. */
  protected rules: SimRules = {};
  /** Seasonal event monsters, boss and currency run in the main game only (not the Rift). */
  protected seasonalEvents = true;
  /** Corruption Blights and Seals apply (main game only). */
  protected corruptionEnabled = true;
  private sealMult: number | null = null;
  /** Kills count toward the Monster Bestiary and its damage bonus applies (main game only). */
  protected bestiaryEnabled = true;
  /** Damage multiplier per realm from the Bestiary, rebuilt whenever a rank changes. */
  private bestiaryMultipliers = new Map<string, number>();
  /** Play seconds until a seasonal monster / boss may appear again (not saved: half a cooldown after each load). */
  private seasonMonsterWait = 0;
  private seasonBossWait = 0;
  private nextUid = 1;
  private limiter: TapLimiter;
  private lastRegularId: string | null = null;
  private derived: Derived | null = null;
  private companionTimers: Record<string, number> = {};
  private questTimer = 0;
  private achievementTimer = 0;
  /** Seconds of doubled companion attack speed left from a Time Phantom. Not saved. */
  private hasteSeconds = 0;
  private readonly clock: () => number;
  private readonly announced: Set<string>;
  /** Ally damage (companions and abilities) waiting for a living target; applied the next time one is alive. */
  private allyQueue: Decimal = ZERO;
  /** Seconds since the last hit of each running damage-over-time ability. Not saved. */
  private abilityPulses: Record<string, number> = {};
  private idleAutoTapTimer = 0;
  /** Boss tells are on in the game; pacing tests that model players without them leave them off. */
  private readonly bossTellsOn: boolean;
  /** Combo, weak points, Elites, boss tricks and companion teams: the main game only (never the Rift). */
  readonly flow: BattleFlow | null = null;
  /** Live boss tell. Not saved: a fight never survives a reload. */
  protected tell: BossTellState | null = null;

  constructor(
    options: { state?: GameState; cfg?: BalanceConfig; rng?: Rng; now?: () => number; bossTells?: boolean; battleFlow?: boolean } = {},
  ) {
    this.bossTellsOn = options.bossTells ?? false;
    this.cfg = options.cfg ?? BALANCE;
    this.seasonMonsterWait = this.cfg.season.monsterCooldownSeconds * 0.5;
    this.seasonBossWait = this.cfg.season.bossCooldownSeconds * 0.5;
    this.state = options.state ?? createInitialState();
    sanitizeVaultCosmetics(this.state);
    this.clock = options.now ?? Date.now;
    this.rng = options.rng ?? createRng((this.clock() ^ 0x9e3779b9) >>> 0);
    this.limiter = new TapLimiter(this.cfg.input.maxTapsPerSecond);
    if (options.battleFlow) {
      this.flow = new BattleFlow(this.cfg, this.rng, {
        furyStarted: (seconds) => {
          this.recordQuest('furies', 1);
          this.events.emit('furyStarted', { seconds });
        },
        furyEnded: () => this.events.emit('furyEnded', {}),
        weakPointShown: () => this.tip('weakPoint'),
        trickStarted: (monster, trick) => this.events.emit('bossTrick', { monster, trick }),
        trickEnded: (monster, trick, beaten) => {
          if (beaten) this.staggerBoss(monster, this.cfg.flow.trick.staggerSeconds);
          this.events.emit('bossTrickEnded', { monster, trick, beaten });
        },
      });
    }
    this.nextUid = Math.max(1, this.state.nextItemUid);
    this.announced = new Set(ACHIEVEMENTS.filter((a) => isAchievementUnlocked(a, this.state)).map((a) => a.id));
  }

  /** Spawns the first monster. Call once after construction or after loading a save. */
  start(): void {
    this.state.monster = null;
    this.state.boss = { active: false, timeLeft: 0, duration: 0 };
    this.invalidate();
    this.refreshPeriods();
    this.spawnNext();
  }

  /** Drops cached derived values. Call after changing equipment, companions, abilities or the guardian level outside the simulation. */
  invalidate(): void {
    this.derived = null;
    this.bestiaryMultipliers.clear();
    this.sealMult = null;
  }

  /** The companion the boss has banished right now, if any. */
  private banishedCompanion(): string | null {
    const fight = this.state.monster?.fight;
    return fight && fight.banishTimer > 0 ? fight.banishedCompanion : null;
  }

  protected derive(): Derived {
    const s = this.state;
    if (this.derived && this.derived.guardianLevel === s.guardianLevel) return this.derived;
    const bonuses = computeBonuses({
      equipped: s.equipped,
      companions: s.companions,
      paths: s.paths,
      rebirths: s.rebirths,
      // Endless Mythic floors past 100 pay crystals and keys, not more permanent damage.
      towerFloors: { normal: s.towers.normal.best, hard: s.towers.hard.best, mythic: Math.min(TOWER_FLOORS, s.towers.mythic.best) },
      constellations: s.constellations,
      evolutions: s.evolutions,
    }, this.cfg);
    const extra = this.rules.bonuses?.();
    if (extra) for (const [key, value] of Object.entries(extra)) bonuses[key as StatKey] += value ?? 0;
    bonuses.allDamage += this.vaultSetBonus().bonus;
    for (const team of this.activeTeams) bonuses[team.stat] += team.value;
    if (s.purchases.supporter) {
      bonuses.goldGain += SUPPORTER_GOLD;
      bonuses.offlineHours += this.cfg.offline.capHours;
    }
    const effects = activeEffects(s.abilities);
    const mods = computeModifiers(bonuses, effects);
    const guardian = computeGuardianStats(s.guardianLevel, mods, this.cfg);
    const companionStrikeDamage: Record<string, Decimal> = {};
    for (const def of COMPANIONS) {
      const level = s.companions[def.id];
      if (!level) continue;
      companionStrikeDamage[def.id] = companionDps(def, level, this.cfg, s.evolutions[def.id] ?? 1)
        .mul(this.cfg.companions.strikeSeconds)
        .mul(mods.companionMultiplier);
    }
    // Every tap also lands a share of the companions' damage per second, so tapping keeps mattering all game.
    let companionDpsTotal = ZERO;
    for (const strike of Object.values(companionStrikeDamage)) companionDpsTotal = companionDpsTotal.add(strike);
    companionDpsTotal = companionDpsTotal.mul(mods.attackSpeedMultiplier).div(this.cfg.companions.strikeSeconds);
    // A flat share: tap-damage bonuses swing hard with buffs, so they scale the Guardian's own hit, not this part.
    const tapShare = companionDpsTotal.mul(this.cfg.guardian.tapCompanionShare);
    if (tapShare.gt(0)) guardian.tapDamage = guardian.tapDamage.add(tapShare).floor();
    this.derived = {
      guardianLevel: s.guardianLevel,
      bonuses,
      mods,
      guardian,
      effects,
      goldAbility: abilityGoldMultiplier(effects),
      maxMana: maxManaFor(s.guardianLevel, mods, this.cfg),
      manaRegen: manaRegenFor(s.guardianLevel, mods, this.cfg),
      companionStrikeDamage,
      companionDps: companionDpsTotal,
    };
    return this.derived;
  }

  /**
   * True when gold now goes much further on companions than on the Guardian: the best affordable companion recruit
   * or level adds at least `behindValueRatio` times more damage per second per gold than the next Guardian level
   * (tapping at `behindTapsPerSecond`). This is why a Guardian-first player stalls: Guardian levels gain a little
   * less damage than monster health grows each stage, while companions keep pace with it.
   */
  get companionsFallingBehind(): boolean {
    const c = this.cfg.companions;
    const s = this.state;
    const d = this.derive();
    const guardianCost = this.quoteGuardian(1).cost;
    if (guardianCost.lte(0)) return false;
    const nextTap = computeGuardianStats(s.guardianLevel + 1, d.mods, this.cfg).tapDamage;
    const guardianGain = nextTap.sub(computeGuardianStats(s.guardianLevel, d.mods, this.cfg).tapDamage).max(0).mul(c.behindTapsPerSecond);
    const guardianValue = guardianGain.div(guardianCost);
    const companionScale = d.mods.companionMultiplier.mul(d.mods.attackSpeedMultiplier);
    const k = this.rules.costMultiplier?.('companion') ?? 1;
    for (const def of COMPANIONS) {
      const level = s.companions[def.id];
      let gain: Decimal;
      let cost: Decimal;
      if (level) {
        const evo = s.evolutions[def.id] ?? 1;
        gain = companionDps(def, level + 1, this.cfg, evo).sub(companionDps(def, level, this.cfg, evo));
        cost = companionUpgradeCost(def, level, this.cfg).mul(k);
      } else {
        if (!canRecruit(def, s.companions)) continue;
        gain = companionDps(def, 1, this.cfg, s.evolutions[def.id] ?? 1);
        cost = companionRecruitCost(def, this.cfg).mul(k);
      }
      if (s.gold.lt(cost)) continue;
      if (gain.mul(companionScale).div(cost).gte(guardianValue.mul(c.behindValueRatio))) return true;
    }
    return false;
  }

  get guardianStats(): GuardianStats {
    return this.derive().guardian;
  }

  get bonuses(): Bonuses {
    return this.derive().bonuses;
  }

  get modifiers(): StatModifiers {
    return this.derive().mods;
  }

  get maxMana(): number {
    return this.derive().maxMana;
  }

  get realm() {
    return realmForStage(this.state.stage, this.cfg.stage.stagesPerRealm);
  }

  get bossReady(): boolean {
    return this.state.killsThisStage >= this.cfg.stage.monstersPerStage;
  }

  /** Whether the "Fight Boss" command is currently meaningful. */
  get canChallengeBoss(): boolean {
    return this.state.bossFailed && this.bossReady && !this.state.boss.active;
  }

  tick(dt: number): void {
    if (!(dt > 0)) return;
    if (this.rules.beforeTick?.(dt)) return;
    const s = this.state;
    s.stats.playTimeSeconds += dt;
    this.tickArcade(dt);
    this.limiter.refill(dt);
    this.tickMana(dt);
    this.tickAbilities(dt);
    this.tickIdleAutoTap(dt);
    this.tickSeasonWaits(dt);
    const haste = this.hasteSeconds > 0 ? 2 : 1;
    this.hasteSeconds = Math.max(0, this.hasteSeconds - dt);
    this.tickCompanions(dt * haste);
    this.flushAllyDamage();
    this.tickBookkeeping(dt);

    const m = s.monster;
    if (!m) {
      this.spawnNext();
      return;
    }
    if (m.phase === 'spawning') {
      m.phaseTimer -= dt;
      if (m.phaseTimer <= 0) {
        m.phase = 'alive';
        m.phaseTimer = 0;
      }
    } else if (m.phase === 'alive') {
      if (m.fight) this.tickBossFight(m, dt);
      this.tickFlow(m, dt);
      if (m.special || m.trait === 'swift') {
        m.fleeTimer -= dt;
        if (m.fleeTimer <= 0) {
          this.flee(m);
          return;
        }
      }
      if (m.isBoss && !m.tower && !m.raid && s.boss.active && (this.rules.tells?.(m) ?? true) && !this.flow?.trick) this.tickBossTell(m, dt);
      const regen = this.corruptionEnabled && !m.tower && !m.raid ? blightAt(m.stage, this.cfg)?.regen : undefined;
      if (regen && m.hp.lt(m.maxHp)) m.hp = Decimal.min(m.maxHp, m.hp.add(m.maxHp.mul(regen * dt)));
      if ((m.isBoss || m.tower) && s.boss.active) {
        s.boss.timeLeft = Math.max(0, s.boss.timeLeft - dt * (this.flow?.timerSpeed ?? 1));
        if (s.boss.timeLeft <= 0) {
          if (m.tower) this.failTower();
          else if (m.raid) this.endRaid(false);
          else if (!this.rules.onBossTimeout?.(m)) this.failBoss('timeout');
        }
      }
    } else if (m.phase === 'dying') {
      m.phaseTimer -= dt;
      if (m.phaseTimer <= 0) this.spawnNext();
    }
  }

  private tickArcade(dt: number): void {
    const a = this.state.arcade;
    if (a.energy >= this.cfg.arcade.maxEnergy) return;
    a.energy = Math.min(this.cfg.arcade.maxEnergy, a.energy + dt / this.cfg.arcade.energySeconds);
  }

  get arcadeEnergy(): number {
    return this.state.arcade.energy;
  }

  /** Seconds until the next play comes back, or 0 when the bank is full. */
  get arcadeSecondsToNext(): number {
    const a = this.state.arcade;
    if (a.energy >= this.cfg.arcade.maxEnergy) return 0;
    return (1 - (a.energy - Math.floor(a.energy))) * this.cfg.arcade.energySeconds;
  }

  canStartArcade(): boolean {
    return !this.state.tower && this.state.arcade.energy >= 1;
  }

  /** Spends one play. The caller then runs the mini-game and reports the result with finishArcade. */
  startArcade(kind: ArcadeKind): boolean {
    if (!getArcadeDef(kind) || !this.canStartArcade()) return false;
    this.state.arcade.energy -= 1;
    this.state.arcade.plays++;
    this.events.emit('checkpoint', { reason: 'arcade' });
    return true;
  }

  /** Gold a result of `perf` (0 to 1) would pay on the current stage. */
  arcadeGold(perf: number): Decimal {
    const cfg = this.cfg.arcade;
    const share = cfg.minGoldShare + (1 - cfg.minGoldShare) * Math.max(0, Math.min(1, perf));
    return monsterGold(this.state.stage, this.guardianStats.goldMultiplier, this.cfg).mul(cfg.goldKills * share).ceil();
  }

  /** Pays out a finished mini-game. `perf` runs from 0 to 1; gold scales with the stage you are on. */
  finishArcade(kind: ArcadeKind, perf: number): ArcadeReward {
    const s = this.state;
    const p = Math.max(0, Math.min(1, Number.isFinite(perf) ? perf : 0));
    const cfg = this.cfg.arcade;
    const gold = this.arcadeGold(p);
    const crystals = p >= cfg.twoCrystalPerf ? 2 : p >= cfg.crystalPerf ? 1 : 0;
    const percent = Math.round(p * 100);
    const newBest = percent > s.arcade.best[kind];
    if (newBest) s.arcade.best[kind] = percent;
    s.gold = s.gold.add(gold);
    s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(gold);
    if (crystals > 0) s.realmCrystals = s.realmCrystals.add(crystals);
    const reward: ArcadeReward = { kind, perf: p, gold, crystals, newBest };
    this.recordQuest('arcade', 1);
    this.events.emit('arcadeFinished', reward);
    this.events.emit('checkpoint', { reason: 'arcade' });
    return reward;
  }

  private tickBookkeeping(dt: number): void {
    this.questTimer += dt;
    this.achievementTimer += dt;
    if (this.questTimer >= 1) {
      this.questTimer = 0;
      this.refreshPeriods();
    }
    if (this.achievementTimer >= 1) {
      this.achievementTimer = 0;
      this.checkAchievements();
    }
  }

  private tickMana(dt: number): void {
    const d = this.derive();
    const mana = Math.max(0, this.state.mana) + d.manaRegen * dt;
    if (mana > d.maxMana && this.rules.overflowMana) this.rules.overflowMana(mana - Math.max(d.maxMana, this.state.mana));
    this.state.mana = Math.min(d.maxMana, mana);
  }

  private tickAbilities(dt: number): void {
    let ended = false;
    for (const [id, runtime] of Object.entries(this.state.abilities)) {
      if (runtime.cooldown > 0) runtime.cooldown = Math.max(0, runtime.cooldown - dt);
      if (runtime.active > 0) {
        this.pulseAbility(id, runtime, Math.min(dt, runtime.active));
        runtime.active = Math.max(0, runtime.active - dt);
        if (runtime.active === 0) {
          ended = true;
          delete this.abilityPulses[id];
          this.events.emit('abilityEnded', { abilityId: id });
        }
      }
    }
    if (ended) this.invalidate();
  }

  /** Settings toggle: keep swinging for the player while a monster is up. */
  private tickIdleAutoTap(dt: number): void {
    if (!this.state.settings.autoTap) {
      this.idleAutoTapTimer = 0;
      return;
    }
    const rate = this.cfg.input.autoTapPerSecond;
    if (!(rate > 0)) return;
    const interval = 1 / rate;
    this.idleAutoTapTimer += dt;
    for (let hits = 0; this.idleAutoTapTimer >= interval && hits < 12; hits++) {
      this.idleAutoTapTimer -= interval;
      const result = this.autoTap();
      if (result) this.events.emit('autoTapped', { damage: result.damage, crit: result.crit });
    }
    if (this.idleAutoTapTimer >= interval) this.idleAutoTapTimer = 0;
  }

  /**
   * Timed hits while an ability runs: Meteor Storm dumps ally damage on a fixed pulse, Spirit Barrage
   * fires real taps (crits, quests, tap stats) at its auto-tap rate without spending the player's tap budget.
   */
  private pulseAbility(id: string, runtime: AbilityRuntime, dt: number): void {
    const def = getAbilityDef(id);
    if (!def) return;
    const effects = abilityEffectsAt(def, runtime.level || 1);
    const autoTap = effects.find((effect): effect is Extract<AbilityEffect, { kind: 'autoTap' }> => effect.kind === 'autoTap');
    const meteors = effects.find((effect): effect is Extract<AbilityEffect, { kind: 'meteors' }> => effect.kind === 'meteors');
    if (!autoTap && !meteors) return;
    const m = this.state.monster;
    if (!m || m.phase !== 'alive') return;
    let timer = (this.abilityPulses[id] ?? 0) + dt;
    if (autoTap) {
      const rate = Math.max(0.5, autoTap.value * (1 + this.derive().bonuses.abilityPower));
      const interval = 1 / rate;
      for (let hits = 0; timer >= interval && hits < 20; hits++) {
        timer -= interval;
        const result = this.autoTap();
        if (result) this.events.emit('abilityPulse', { abilityId: id, damage: result.damage, crit: result.crit, kind: 'autoTap' });
      }
      this.abilityPulses[id] = timer >= interval ? 0 : timer;
      return;
    }
    const interval = this.cfg.abilities.pulseSeconds;
    const d = this.derive();
    const multiple = meteors!.value;
    for (let hits = 0; timer >= interval && hits < 10; hits++) {
      timer -= interval;
      const damage = d.guardian.tapDamage.mul(multiple).mul(1 + d.bonuses.abilityPower).floor().max(1);
      this.allyQueue = this.allyQueue.add(damage);
      this.events.emit('abilityPulse', { abilityId: id, damage, kind: 'meteors' });
    }
    this.abilityPulses[id] = timer >= interval ? 0 : timer;
  }

  /** One ability-driven tap: same damage/crit/quest path as a player tap, without the input rate limit. */
  private autoTap(): TapResult | null {
    const m = this.state.monster;
    if (!m || m.phase !== 'alive' || m.hp.lte(0)) return null;
    if (this.rules.tapAllowed && !this.rules.tapAllowed()) return null;
    const base = this.guardianStats;
    const chance = this.rules.critChance ? this.rules.critChance(base.critChance) : base.critChance;
    const roll = rollTapDamage(chance === base.critChance ? base : { ...base, critChance: chance }, this.rng);
    let damage = this.debuffed(roll.damage, 'tap');
    if (this.rules.tapDamage) damage = this.rules.tapDamage(damage, roll.crit, m);
    this.state.stats.taps++;
    if (roll.crit) this.state.stats.crits++;
    this.recordQuest('taps', 1);
    const killed = this.applyDamage(damage, roll.crit);
    if (!killed && this.flowOn(m)) this.flow!.hitTrick(m);
    return { ...roll, damage, killed };
  }

  private tickCompanions(dt: number): void {
    if ((this.state.monster?.fight?.prisonTimer ?? 0) > 0) return;
    const d = this.derive();
    const interval = this.cfg.companions.strikeSeconds / d.mods.attackSpeedMultiplier;
    if (!(interval > 0) || !Number.isFinite(interval)) return;
    const banished = this.banishedCompanion();
    for (const def of COMPANIONS) {
      if (!this.state.companions[def.id]) continue;
      if (def.id === banished) {
        this.companionTimers[def.id] = 0;
        continue;
      }
      let timer = (this.companionTimers[def.id] ?? 0) + dt;
      if (!Number.isFinite(timer)) timer = 0;
      for (let strikes = 0; timer >= interval && strikes < 20; strikes++) {
        timer -= interval;
        this.companionStrike(def, d.companionStrikeDamage[def.id] ?? ZERO);
      }
      if (timer >= interval) timer = 0;
      this.companionTimers[def.id] = timer;
    }
  }

  private companionStrike(def: CompanionDef, damage: Decimal): void {
    this.state.stats.companionStrikes++;
    const dealt = this.debuffed(damage, 'companion');
    this.allyQueue = this.allyQueue.add(dealt);
    this.events.emit('companionStrike', { companionId: def.id, damage: dealt });
  }

  private flushAllyDamage(): void {
    const m = this.state.monster;
    if (!m || m.phase !== 'alive' || this.allyQueue.lte(0)) return;
    const amount = this.allyQueue;
    this.allyQueue = ZERO;
    this.applyDamage(amount, false, true);
  }

  /**
   * A player tap on the battlefield. `weakPoint`: it landed on the weak point on screen. Returns null when the tap is
   * not valid (no live target or rate limited).
   */
  tap(on: { weakPoint?: boolean } = {}): TapResult | null {
    const m = this.state.monster;
    if (!m || m.phase !== 'alive' || m.hp.lte(0)) return null;
    if (this.rules.tapAllowed && !this.rules.tapAllowed()) return null;
    if (!this.limiter.tryConsume()) return null;
    const flow = this.flowOn(m) ? this.flow : null;
    const weak = !!on.weakPoint && !!flow?.weakPoint;
    const roll = rollTapDamage(weak ? { ...this.guardianStats, critChance: 1 } : this.guardianStats, this.rng);
    let damage = this.debuffed(roll.damage, 'tap');
    if (this.rules.tapDamage) damage = this.rules.tapDamage(damage, roll.crit, m);
    if (flow) damage = damage.mul(flow.tapMultiplier * (weak ? this.cfg.flow.weakPoint.damage : 1)).floor().max(1);
    this.state.stats.taps++;
    if (roll.crit) this.state.stats.crits++;
    this.recordQuest('taps', 1);
    if (weak) {
      this.recordQuest('weakPoints', 1);
      this.events.emit('weakPointHit', { monster: m, damage });
    }
    const killed = this.applyDamage(damage, roll.crit, false, weak);
    if (flow) {
      flow.tapped(m, this.state.highestStage, weak);
      if (flow.combo >= 15) this.tip('combo');
      if (!killed) flow.hitTrick(m);
    }
    return { ...roll, damage, killed, weakPoint: weak };
  }

  // ------------------------------------------------------------------ Battle flow

  /** Whether combo, weak points and tricks apply to this monster: the main climb, not the Tower or a raid. */
  private flowOn(m: MonsterState): boolean {
    return !!this.flow && !m.tower && !m.raid;
  }

  private tickFlow(m: MonsterState, dt: number): void {
    const flow = this.flow;
    if (!flow) return;
    if (!this.flowOn(m)) {
      flow.reset();
      return;
    }
    const busy = !!this.tell && this.tell.uid === m.uid && (this.tell.windup > 0 || this.tell.stagger > 0);
    const heal = flow.tick(dt, m, this.state.highestStage, busy);
    if (heal) m.hp = Decimal.min(m.maxHp, m.hp.add(heal));
  }

  private staggerBoss(m: MonsterState, seconds: number): void {
    if (this.tell?.uid !== m.uid) this.tell = { uid: m.uid, next: this.between(this.cfg.bossTells.interval), windup: 0, window: 0, stagger: 0 };
    this.tell!.stagger = seconds;
  }

  /** Shows a tip the first time something happens in this save. */
  private tip(id: FlowTipId): void {
    const seen = this.state.onboarding.tips;
    if (seen.includes(id)) return;
    seen.push(id);
    this.events.emit('flowTip', { id });
  }

  /** Companion teams with both members on the battlefield. */
  get activeTeams(): CompanionTeam[] {
    if (!this.flow) return [];
    return teamsAmong(shownCompanions(this.state.companions, this.state.cosmetics.shownCompanions).map((c) => c.id));
  }

  /** Puts a team on the battlefield, keeping as many of the others as fit. */
  fieldTeam(id: string): boolean {
    const s = this.state;
    const team = getCompanionTeam(id);
    if (!team || !team.members.every((c) => s.companions[c])) return false;
    const others = shownCompanions(s.companions, s.cosmetics.shownCompanions).map((c) => c.id).filter((c) => !team.members.includes(c));
    s.cosmetics.shownCompanions = [...team.members, ...this.keepTeams(others, MAX_SHOWN_COMPANIONS - team.members.length)];
    this.partyChanged();
    return true;
  }

  /** Up to `room` of these companions, a complete pair first so fielding one team does not break another. */
  private keepTeams(ids: string[], room: number): string[] {
    const pair = room >= 2 ? teamsAmong(ids)[0] : undefined;
    return (pair ? [...pair.members, ...ids.filter((id) => !pair.members.includes(id))] : ids).slice(0, room);
  }

  private partyChanged(): void {
    this.invalidate();
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'cosmetic' });
  }

  /** The boss tell the UI should show, if any: winding up (parry now) or staggered after a parry. */
  get bossTell(): Readonly<BossTellState> | null {
    const m = this.state.monster;
    return this.tell && m && this.tell.uid === m.uid ? this.tell : null;
  }

  /** Player command: parry the boss's wind-up. True when it landed in time. */
  parryBoss(): boolean {
    const m = this.state.monster;
    const t = this.tell;
    if (!m || !t || t.uid !== m.uid || t.windup <= 0 || m.phase !== 'alive') return false;
    const cfg = this.cfg.bossTells;
    const early = t.window > 0 ? t.windup / t.window : 0;
    t.windup = 0;
    t.stagger = cfg.staggerSeconds;
    t.next = this.between(cfg.interval);
    this.rules.onParry?.(early);
    this.recordQuest('parries', 1);
    this.events.emit('bossParried', { monster: m, seconds: t.stagger, multiplier: cfg.staggerDamageMultiplier });
    return true;
  }

  private between([lo, hi]: [number, number]): number {
    return lo + (hi - lo) * this.rng();
  }

  private tickBossTell(m: MonsterState, dt: number): void {
    const cfg = this.cfg.bossTells;
    if (!this.bossTellsOn || this.state.highestStage < cfg.unlockStage) {
      this.tell = null;
      return;
    }
    if (!this.tell || this.tell.uid !== m.uid) {
      this.tell = { uid: m.uid, next: this.between(cfg.firstDelay), windup: 0, window: 0, stagger: 0 };
    }
    const t = this.tell;
    if (t.stagger > 0) {
      t.stagger = Math.max(0, t.stagger - dt);
      return;
    }
    if (t.windup > 0) {
      t.windup = Math.max(0, t.windup - dt);
      if (t.windup <= 0) this.missTell(m, t);
      return;
    }
    t.next -= dt;
    if (t.next <= 0) {
      t.window = m.ascendant ? cfg.guardianWindowSeconds : cfg.windowSeconds;
      t.windup = t.window;
      this.events.emit('bossTell', { monster: m, window: t.window });
    }
  }

  private missTell(m: MonsterState, t: BossTellState): void {
    const cfg = this.cfg.bossTells;
    const before = m.hp;
    m.hp = Decimal.min(m.maxHp, m.hp.add(m.maxHp.mul(cfg.missHealShare)));
    t.next = this.between(cfg.interval);
    this.events.emit('bossTellMissed', { monster: m, healed: m.hp.sub(before) });
  }

  /** Applies damage from any source. Returns true if this damage killed the monster. */
  applyDamage(amount: Decimal, crit = false, ally = false, weak = false): boolean {
    const m = this.state.monster;
    if (!m || m.phase !== 'alive' || m.hp.lte(0)) return false;
    if (this.rules.damage) amount = this.rules.damage(amount, m, ally);
    if (this.bestiaryEnabled && !m.tower && !m.raid) {
      const mult = this.bestiaryMultiplier(m.realmId);
      if (mult !== 1) amount = amount.mul(mult);
    }
    if (this.corruptionEnabled && !m.tower && !m.raid) {
      let mult = (this.sealMult ??= sealMultiplier(this.state.corruptionSeals.length, this.cfg));
      const blight = blightAt(m.stage, this.cfg);
      if (blight) mult *= (ally ? blight.ally ?? 1 : blight.tap ?? 1) * (crit ? blight.crit ?? 1 : blight.nonCrit ?? 1);
      if (mult !== 1) amount = amount.mul(mult);
    }
    if (this.flowOn(m)) {
      const taken = this.flow!.damageTaken(m, ally, weak);
      if (taken <= 0) return false;
      if (taken !== 1) amount = amount.mul(taken);
    }
    if (this.tell && this.tell.uid === m.uid && this.tell.stagger > 0) {
      amount = amount.mul(this.cfg.bossTells.staggerDamageMultiplier);
    }
    const reduced = m.fight ? this.realityReduced(m.fight, amount) : amount;
    const dealt = m.fight ? this.absorbBossDamage(m, reduced) : reduced;
    if (!dealt) return false;
    if (this.rules.onOverkill && dealt.gt(m.hp)) this.rules.onOverkill(dealt.sub(m.hp), m);
    if (m.raid && this.state.raid) this.state.raid.damage = this.state.raid.damage.add(Decimal.min(dealt, m.hp));
    m.hp = Decimal.max(0, m.hp.sub(dealt));
    this.events.emit('monsterDamaged', { monster: m, amount: dealt, crit, ally });
    if (m.hp.lte(0) && this.tryRebirth(m)) return false;
    if (m.hp.lte(0)) {
      this.killMonster(m);
      return true;
    }
    return false;
  }

  /** Scales player damage while a finale's debuff is active. */
  private debuffed(damage: Decimal, source: 'tap' | 'companion'): Decimal {
    const fight = this.state.monster?.fight;
    if (!fight || damage.lte(0)) return damage;
    if (source === 'tap') return fight.wrathTimer > 0 ? Decimal.max(1, damage.mul(fight.wrathMultiplier).floor()) : damage;
    return fight.judgmentTimer > 0 ? Decimal.max(1, damage.mul(fight.judgmentMultiplier).floor()) : damage;
  }

  /** Finale rage that lowers all player damage while Reality Collapse is active. */
  private realityReduced(fight: BossFightState, damage: Decimal): Decimal {
    if (fight.realityTimer <= 0 || damage.lte(0)) return damage;
    return Decimal.max(1, damage.mul(fight.realityMultiplier).floor());
  }

  /** Barriers take whole hits and the shield soaks damage before health. Null when nothing reaches health. */
  private absorbBossDamage(m: MonsterState, amount: Decimal): Decimal | null {
    const fight = m.fight;
    if (!fight) return amount;
    const barrier = fight.barrier;
    if (barrier) {
      barrier.hits++;
      if (barrier.hits >= barrier.hitsEach) {
        barrier.hits = 0;
        barrier.count--;
        if (barrier.count <= 0) fight.barrier = null;
        this.events.emit('bossBarrierBroken', { monster: m, kind: barrier.kind, remaining: fight.barrier?.count ?? 0 });
      }
      this.events.emit('bossBlocked', { monster: m, source: 'barrier', kind: barrier.kind, amount });
      return null;
    }
    if (fight.shield.gt(0)) {
      const absorbed = Decimal.min(fight.shield, amount);
      fight.shield = fight.shield.sub(absorbed);
      this.events.emit('bossBlocked', { monster: m, source: 'shield', amount: absorbed });
      const rest = amount.sub(absorbed);
      return rest.gt(0) ? rest : null;
    }
    return amount;
  }

  /** The scripted fight a monster runs: a Tower finale or a Raid Boss. */
  private fightDefFor(m: MonsterState): BossFightDef | null {
    if (m.raid) return getRaidBoss(m.raid.bossId)?.fight ?? null;
    return m.tower?.finale ? TOWER_FINALES[m.tower.mode].fight : null;
  }

  /** Eternal Rebirth: the first lethal blow after the rebirth phase restores part of the boss's health instead. */
  private tryRebirth(m: MonsterState): boolean {
    const fight = m.fight;
    const finale = this.fightDefFor(m);
    const ability = finale?.abilities.find((a) => a.kind === 'eternal-rebirth');
    if (!fight || !ability || ability.kind !== 'eternal-rebirth' || fight.rebirthUsed || fight.phase < ability.fromPhase) return false;
    fight.rebirthUsed = true;
    m.hp = m.maxHp.mul(ability.shareOfMaxHp);
    this.events.emit('bossRebirth', { monster: m, share: ability.shareOfMaxHp });
    return true;
  }

  private tickBossFight(m: MonsterState, dt: number): void {
    const fight = m.fight;
    const finale = this.fightDefFor(m);
    if (!fight || !finale) return;
    const s = this.state;
    fight.wrathTimer = Math.max(0, fight.wrathTimer - dt);
    fight.judgmentTimer = Math.max(0, fight.judgmentTimer - dt);
    fight.realityTimer = Math.max(0, fight.realityTimer - dt);
    fight.prisonTimer = Math.max(0, fight.prisonTimer - dt);
    fight.banishTimer = Math.max(0, fight.banishTimer - dt);
    if (fight.banishTimer <= 0) fight.banishedCompanion = null;
    const share = m.maxHp.gt(0) ? Math.max(0, m.hp.div(m.maxHp).toNumber()) : 0;

    const barrier = fight.barrier;
    if (barrier && barrier.drainShare > 0 && barrier.drainEvery > 0) {
      barrier.drainTimer -= dt;
      while (fight.barrier && fight.barrier.drainTimer <= 0) {
        s.mana -= s.mana * fight.barrier.drainShare * fight.barrier.count;
        fight.barrier.drainTimer += fight.barrier.drainEvery;
      }
    }

    const phase = phaseIndexFor(finale, share);
    if (phase !== fight.phase) {
      fight.phase = phase;
      fight.castTimer = Math.min(fight.castTimer, castInterval(finale, phase, share));
      if (phase > 0) {
        const next = finale.phases[phase];
        this.events.emit('bossPhase', { monster: m, index: phase, name: next.name, description: next.description });
      }
    }
    if (!fight.lastStand && share <= finale.lastStand.startsAt) {
      fight.lastStand = true;
      fight.castTimer = Math.min(fight.castTimer, castInterval(finale, fight.phase, share));
      this.events.emit('bossLastStand', { monster: m, name: finale.lastStand.name, description: finale.lastStand.description });
    }

    fight.castTimer -= dt;
    if (fight.castTimer > 0) return;
    this.castBossAbility(m, finale.abilities, fight);
    fight.castTimer = castInterval(finale, fight.phase, share);
  }

  private castBossAbility(m: MonsterState, abilities: TowerBossAbility[], fight: BossFightState): void {
    const s = this.state;
    const ability = pickAbility(abilities, fight, { mana: s.mana, companions: COMPANIONS.filter((c) => s.companions[c.id] > 0).length }, this.rng);
    if (!ability) return;
    fight.lastCast = ability.kind;
    switch (ability.kind) {
      case 'kings-wrath':
        fight.wrathTimer = ability.seconds;
        fight.wrathMultiplier = ability.multiplier;
        break;
      case 'royal-judgment':
        fight.judgmentTimer = ability.seconds;
        fight.judgmentMultiplier = ability.multiplier;
        break;
      case 'unbroken-will':
        fight.shieldUsed = true;
        fight.shield = m.maxHp.mul(ability.shareOfMaxHp);
        break;
      case 'shattered-dominion':
        fight.barrier = { kind: 'crystal', count: ability.crystals, hitsEach: ability.hitsPerCrystal, hits: 0, drainShare: 0, drainEvery: 0, drainTimer: 0 };
        break;
      case 'soul-tax':
      case 'devourer-of-magic':
        s.mana -= s.mana * ability.manaShare;
        break;
      case 'reality-collapse':
        fight.realityTimer = ability.seconds;
        fight.realityMultiplier = ability.multiplier;
        break;
      case 'temporal-prison':
        fight.prisonTimer = ability.seconds;
        break;
      case 'companion-banishment': {
        const owned = COMPANIONS.filter((c) => s.companions[c.id] > 0);
        if (owned.length === 0) break;
        const companionId = owned[Math.floor(this.rng() * owned.length) % owned.length].id;
        fight.banishedCompanion = companionId;
        fight.banishTimer = ability.seconds;
        this.events.emit('bossBanished', { monster: m, companionId, seconds: ability.seconds });
        break;
      }
      case 'primordial-seal':
        fight.barrier = { kind: 'seal', count: ability.seals, hitsEach: ability.hitsPerSeal, hits: 0, drainShare: 0, drainEvery: 0, drainTimer: 0 };
        break;
      case 'echoes-of-oblivion':
        fight.barrier = {
          kind: 'shadow', count: ability.shadows, hitsEach: ability.hitsPerShadow, hits: 0,
          drainShare: ability.drainShare, drainEvery: ability.drainSeconds, drainTimer: ability.drainSeconds,
        };
        break;
      case 'eternal-rebirth':
        return;
    }
    this.events.emit('bossAbility', { monster: m, ability, phase: fight.phase });
  }

  private killMonster(m: MonsterState): void {
    if (m.rewarded) return;
    this.flow?.monsterGone();
    if (m.raid) {
      m.rewarded = true;
      m.phase = 'dying';
      m.phaseTimer = this.cfg.stage.deathSeconds;
      this.events.emit('monsterKilled', { monster: m, gold: ZERO });
      this.endRaid(true);
      return;
    }
    if (m.tower) {
      this.killTowerMonster(m);
      return;
    }
    m.rewarded = true;
    m.phase = 'dying';
    m.phaseTimer = this.cfg.stage.deathSeconds;
    const s = this.state;
    const bonus = this.bonusGoldMultiplier() * (this.flow?.goldMultiplier ?? 1);
    const base = m.goldReward.mul(this.derive().goldAbility);
    const reward = bonus === 1 ? base : base.mul(bonus);
    s.gold = s.gold.add(reward);
    s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(reward);
    s.stats.kills++;
    this.addGuardianKill();
    this.recordQuest('kills', 1);
    if (!m.seasonal) this.recordBestiaryKill(m.defId, this.corruptionEnabled && !m.tower && !m.raid && corruptionTier(m.stage, this.cfg) > 0 ? this.cfg.corruption.bestiaryKills : 1);
    this.events.emit('monsterKilled', { monster: m, gold: reward });
    this.rules.onKill?.(m);

    this.rollKeyDrop(m);
    if (m.trait) {
      if (this.rng() < this.cfg.flow.elite.keyChance[m.trait]) this.grantKey(0);
      this.events.emit('eliteDefeated', { monster: m, trait: m.trait });
    }
    if (m.elite) this.recordQuest('elites', 1);

    if (m.isBoss) {
      s.boss = { active: false, timeLeft: 0, duration: 0 };
      s.stats.bossesDefeated++;
      this.recordQuest('bosses', 1);
      if (isRealmGuardianStage(m.stage, this.cfg)) {
        const rg = this.cfg.realmGuardian;
        s.realmCrystals = s.realmCrystals.add(rg.crystals);
        if (this.corruptionEnabled && !m.tower && !m.raid) this.rewardCorruptedGuardian(m);
        this.grantKey(this.cfg.keys.guardianMinTier);
        this.addEssence(this.cfg.essence.realmGuardian, true);
      } else if (m.stage >= this.cfg.essence.bossMinStage && !s.tower && !s.raid && this.rng() < this.cfg.essence.bossChance) {
        this.addEssence(1, true);
      }
      this.advanceStage();
    } else if (s.bossFailed) {
      s.farmKillsSinceFail++;
    } else {
      s.killsThisStage = Math.min(this.cfg.stage.monstersPerStage, s.killsThisStage + 1);
      // A mode whose stages have no boss moves on as soon as the stage's monsters fall.
      if (this.rules.stageHasBoss && !this.rules.stageHasBoss(s.stage) && s.killsThisStage >= this.cfg.stage.monstersPerStage) this.advanceStage();
    }
    if (m.special) this.resolveSpecial(m.special, m.stage);
    if (m.seasonal) this.paySeasonalKill(m.seasonal);
  }

  // ------------------------------------------------------------------ Seasonal event

  /** The season event running now, when this simulation runs events (main game, not in the Tower). */
  get seasonEvent(): (SeasonDef & { event: SeasonEvent }) | null {
    if (!this.seasonalEvents || this.state.tower) return null;
    return activeSeasonEvent(this.clock());
  }

  private tickSeasonWaits(dt: number): void {
    this.seasonMonsterWait = Math.max(0, this.seasonMonsterWait - dt);
    this.seasonBossWait = Math.max(0, this.seasonBossWait - dt);
  }

  /** Progress for the running season, started fresh when the season changed. Null when no event runs. */
  seasonProgress(): SeasonEventProgress | null {
    const season = activeSeasonEvent(this.clock());
    if (!season || !this.seasonalEvents) return null;
    const s = this.state;
    if (s.seasonEvent?.id !== season.id) {
      s.seasonEvent = { id: season.id, earned: 0, claimed: [], bonusClaimed: 0, presentDay: '', presentsOpened: 0, monstersDefeated: 0, bossesDefeated: 0 };
    }
    return s.seasonEvent;
  }

  private addSeasonCurrency(amount: number, source: 'kill' | 'present'): void {
    const progress = this.seasonProgress();
    if (!progress || amount <= 0) return;
    progress.earned += amount;
    this.events.emit('seasonCurrency', { amount, total: progress.earned, source });
  }

  private paySeasonalKill(kind: 'monster' | 'boss'): void {
    const progress = this.seasonProgress();
    if (!progress) return;
    if (kind === 'boss') progress.bossesDefeated++;
    else progress.monstersDefeated++;
    this.addSeasonCurrency(kind === 'boss' ? this.cfg.season.bossReward : this.cfg.season.monsterReward, 'kill');
    if (kind === 'boss') this.events.emit('checkpoint', { reason: 'season' });
  }

  /** True when today's present has not been opened yet. */
  get seasonPresentReady(): boolean {
    const progress = this.seasonProgress();
    return !!progress && progress.presentDay !== seasonDayKey(this.clock());
  }

  /** Opens today's present: currency and Realm Crystals. Returns false when there is none to open. */
  openSeasonPresent(): boolean {
    const progress = this.seasonProgress();
    if (!progress || !this.seasonPresentReady) return false;
    const cfg = this.cfg.season;
    progress.presentDay = seasonDayKey(this.clock());
    progress.presentsOpened++;
    this.state.realmCrystals = this.state.realmCrystals.add(cfg.presentCrystals);
    this.addSeasonCurrency(cfg.presentReward, 'present');
    this.events.emit('checkpoint', { reason: 'season' });
    return true;
  }

  /** Whether milestone `index` of the running season can be claimed now. */
  seasonMilestoneReady(index: number): boolean {
    const season = activeSeasonEvent(this.clock());
    const progress = this.seasonProgress();
    const milestone = season?.event.milestones[index];
    return !!milestone && !!progress && progress.earned >= milestone.at && !progress.claimed.includes(index);
  }

  claimSeasonMilestone(index: number): boolean {
    if (!this.seasonMilestoneReady(index)) return false;
    const season = activeSeasonEvent(this.clock())!;
    const progress = this.seasonProgress()!;
    progress.claimed.push(index);
    for (const reward of season.event.milestones[index].rewards) this.paySeasonReward(reward);
    this.events.emit('seasonClaimed', { index });
    this.events.emit('checkpoint', { reason: 'season' });
    return true;
  }

  /** Bonus gift boxes earned after the last milestone and not yet opened. */
  get seasonBonusReady(): number {
    const season = activeSeasonEvent(this.clock());
    const progress = this.seasonProgress();
    if (!season || !progress) return 0;
    const last = season.event.milestones[season.event.milestones.length - 1]?.at ?? 0;
    const earnedBoxes = Math.max(0, Math.floor((progress.earned - last) / season.event.bonusEvery));
    return Math.max(0, earnedBoxes - progress.bonusClaimed);
  }

  claimSeasonBonus(): boolean {
    if (this.seasonBonusReady <= 0) return false;
    const progress = this.seasonProgress()!;
    progress.bonusClaimed++;
    this.state.realmCrystals = this.state.realmCrystals.add(this.cfg.season.bonusCrystals);
    this.grantKey(this.cfg.season.bonusKeyMinTier);
    this.events.emit('checkpoint', { reason: 'season' });
    return true;
  }

  private paySeasonReward(reward: SeasonReward): void {
    const s = this.state;
    switch (reward.kind) {
      case 'crystals':
        s.realmCrystals = s.realmCrystals.add(reward.amount);
        break;
      case 'keys': {
        const tier = Math.max(0, Math.min(s.keys.length - 1, reward.tier));
        s.keys[tier] = (s.keys[tier] ?? 0) + reward.count;
        this.events.emit('keyFound', { tier, total: s.keys[tier] });
        break;
      }
      case 'trail':
        if (getSlashTrail(reward.id) && !s.cosmetics.owned.includes(reward.id)) s.cosmetics.owned.push(reward.id);
        break;
      case 'cosmetic': {
        const def = getExclusiveCosmetic(reward.id);
        if (!def) break;
        s.cosmetics.exclusive ??= [];
        if (!s.cosmetics.exclusive.includes(reward.id)) {
          s.cosmetics.exclusive.push(reward.id);
          if (!s.cosmetics[def.kind]) s.cosmetics[def.kind] = reward.id;
          this.events.emit('cosmeticEarned', { id: reward.id });
          this.events.emit('loadoutChanged', {});
        }
        break;
      }
      case 'title':
        if (!s.titles.includes(reward.id)) {
          s.titles.push(reward.id);
          this.events.emit('titleEarned', { id: reward.id });
        }
        break;
    }
  }

  private resolveSpecial(kind: SpecialKind, stage: number): void {
    const s = this.state;
    const sp = this.cfg.specials;
    s.stats.specialsDefeated++;
    if (!s.specialsSeen.includes(kind)) s.specialsSeen.push(kind);
    this.recordQuest('specials', 1);
    switch (kind) {
      case 'gildedMimic':
      case 'mimicChest':
        break;
      case 'crystalMimic':
        s.realmCrystals = s.realmCrystals.add(sp.crystalMimicCrystals);
        this.grantKey(this.cfg.keys.crystalMimicMinTier);
        break;
      case 'riftWalker':
        for (let i = 0; i < sp.skipStages; i++) this.advanceStage();
        break;
      case 'manaWraith':
        s.mana = this.derive().maxMana;
        break;
      case 'timePhantom':
        this.hasteSeconds = sp.timePhantomHasteSeconds;
        break;
      case 'relicKeeper':
        s.realmCrystals = s.realmCrystals.add(sp.relicKeeperCrystals);
        break;
    }
    this.events.emit('specialFound', { kind, stage });
    this.events.emit('checkpoint', { reason: 'special' });
  }

  /** A special or a Swift Elite runs out of patience and leaves with its reward. */
  private flee(m: MonsterState): void {
    this.flow?.monsterGone();
    this.events.emit('monsterDespawned', { monster: m, reason: 'fled' });
    if (m.special) this.events.emit('specialFled', { kind: m.special });
    else if (m.trait) this.events.emit('eliteFled', { trait: m.trait });
    this.state.monster = null;
    this.spawnNext();
  }

  private refreshPeriods(): void {
    const keys = periodKeysAt(this.clock());
    this.rollPeriod('daily', keys.daily);
    this.rollPeriod('weekly', keys.weekly);
  }

  private rollPeriod(period: QuestPeriodId, key: string): void {
    if (this.state.quests[period].key === key) return;
    this.state.quests[period] = { ...emptyQuestPeriod(), key, stage: this.state.highestStage };
  }

  private recordQuest(kind: QuestKind, amount: number): void {
    if (amount <= 0) return;
    this.refreshPeriods();
    const keys = periodKeysAt(this.clock());
    for (const period of ['daily', 'weekly'] as const) {
      const board = this.state.quests[period];
      for (const quest of questsForPeriod(period, keys, board.stage)) {
        if (quest.kind !== kind) continue;
        const before = board.progress[quest.id] ?? 0;
        if (before >= quest.target) continue;
        const after = Math.min(quest.target, before + amount);
        board.progress[quest.id] = after;
        if (after >= quest.target) this.events.emit('questCompleted', { id: quest.id, period });
      }
    }
  }

  /** Active quests for a period, with progress and claim state, for the Journal. */
  questBoard(period: QuestPeriodId): { quest: QuestDef; progress: number; claimed: boolean }[] {
    this.refreshPeriods();
    const board = this.state.quests[period];
    return questsForPeriod(period, periodKeysAt(this.clock()), board.stage).map((quest) => ({
      quest,
      progress: Math.min(quest.target, board.progress[quest.id] ?? 0),
      claimed: board.claimed.includes(quest.id),
    }));
  }

  /**
   * Today's daily login reward. `day` is the streak day (1 to 7) a claim now would pay; claiming on
   * consecutive UTC days grows the streak, and missing a day starts it again from day 1.
   */
  dailyStatus(): DailyStatus {
    const today = periodKeysAt(this.clock()).dayIndex;
    const d = this.state.daily;
    const days = this.cfg.dailyLogin.days;
    const claimedToday = d.lastDay >= today;
    const continues = d.lastDay === today - 1;
    const streak = claimedToday ? d.streak : continues ? d.streak + 1 : 1;
    const day = ((Math.max(1, streak) - 1) % days.length) + 1;
    return { available: !claimedToday, day, streak, broken: !claimedToday && !continues && d.streak > 0, reward: this.dailyReward(day) };
  }

  /** What streak day `day` (1 to 7) pays at the current best stage. */
  dailyReward(day: number): DailyReward {
    const def = this.cfg.dailyLogin.days[(day - 1) % this.cfg.dailyLogin.days.length]!;
    const stage = Math.max(1, this.state.highestStage);
    return {
      gold: def.goldKills > 0 ? monsterGold(stage, 1, this.cfg).mul(def.goldKills).ceil() : ZERO,
      crystals: def.crystals,
      keys: def.keys,
      keyMinTier: def.keyMinTier,
      essence: def.essence ?? 0,
    };
  }

  /** Claims today's daily reward. Returns what was paid, or null when it was already claimed today. */
  claimDaily(): DailyClaim | null {
    const status = this.dailyStatus();
    if (!status.available) return null;
    const s = this.state;
    const r = status.reward;
    s.daily = { lastDay: periodKeysAt(this.clock()).dayIndex, streak: status.streak };
    const calendar = this.fillCalendar();
    if (r.gold.gt(0)) {
      s.gold = s.gold.add(r.gold);
      s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(r.gold);
    }
    if (r.crystals > 0) s.realmCrystals = s.realmCrystals.add(r.crystals);
    if (r.essence > 0) this.addEssence(r.essence);
    const keyTiers: number[] = [];
    for (let i = 0; i < r.keys; i++) {
      const before = [...s.keys];
      this.grantKey(r.keyMinTier);
      const tier = s.keys.findIndex((n, t) => n > (before[t] ?? 0));
      if (tier >= 0) keyTiers.push(tier);
    }
    this.events.emit('dailyClaimed', { day: status.day, streak: status.streak });
    this.events.emit('checkpoint', { reason: 'daily' });
    return { day: status.day, streak: status.streak, gold: r.gold, crystals: r.crystals, essence: r.essence, keyTiers, calendar };
  }

  // ------------------------------------------------------------------ 28-day calendar

  /** The calendar square the next daily claim fills (1 to 28) and the last square's prize. */
  calendarStatus(): { filled: number; days: number; cycles: number; nextDay: number; prize: CalendarPrize } {
    const c = this.state.calendar;
    return { filled: c.filled, days: this.cfg.calendar.days, cycles: c.cycles, nextDay: c.filled + 1, prize: this.calendarPrize() };
  }

  /** What the last square gives now: the next Vault Guardian not owned yet (in rarity order), or Vault Sigils. */
  calendarPrize(): CalendarPrize {
    const owned = new Set(this.state.cosmetics.guardians ?? []);
    for (const rarity of this.cfg.calendar.guardianRarities) {
      const def = CHARACTERS.find((c) => c.unlock.kind === 'vault' && c.unlock.rarity === rarity && !owned.has(c.id));
      if (def) return { kind: 'guardian', id: def.id, name: def.name };
    }
    return { kind: 'sigils', amount: this.cfg.calendar.fallbackSigils };
  }

  /** Fills one calendar square on a daily claim and pays the calendar's own squares. */
  private fillCalendar(): CalendarClaim {
    const s = this.state;
    const cal = this.cfg.calendar;
    const day = s.calendar.filled + 1;
    const crystals = cal.crystalDays[day] ?? 0;
    if (crystals > 0) s.realmCrystals = s.realmCrystals.add(crystals);
    let prize: CalendarPrize | null = null;
    if (day >= cal.days) {
      prize = this.calendarPrize();
      if (prize.kind === 'guardian') (s.cosmetics.guardians ??= []).push(prize.id);
      else s.vaultSigils += prize.amount;
      s.calendar = { filled: 0, cycles: s.calendar.cycles + 1 };
    } else {
      s.calendar = { filled: day, cycles: s.calendar.cycles };
    }
    return { day, crystals, prize };
  }

  // ------------------------------------------------------------------ Guardian stars and weekend boosts

  /** Stars of a Guardian (0 to 5): one per kill milestone reached with it, plus Vault duplicates. */
  guardianStarCount(id: string): number {
    const entry = this.state.guardianStars[id];
    if (!entry) return 0;
    const cfg = this.cfg.guardianStars;
    const fromKills = cfg.kills.filter((k) => entry.kills >= k).length;
    return Math.min(cfg.max, fromKills + entry.dups);
  }

  /** Kills toward a Guardian's next star from fighting, or null once it has every star. */
  guardianNextStar(id: string): { kills: number; need: number } | null {
    const kills = this.state.guardianStars[id]?.kills ?? 0;
    const need = this.cfg.guardianStars.kills.find((k) => kills < k);
    return need === undefined || this.guardianStarCount(id) >= this.cfg.guardianStars.max ? null : { kills, need };
  }

  private addGuardianKill(): void {
    const id = this.state.cosmetics.character ?? DEFAULT_CHARACTER;
    const entry = (this.state.guardianStars[id] ??= { kills: 0, dups: 0 });
    const before = this.guardianStarCount(id);
    entry.kills += 1;
    const after = this.guardianStarCount(id);
    if (after > before) {
      this.events.emit('guardianStar', { guardianId: id, stars: after });
      this.events.emit('checkpoint', { reason: 'guardianStar' });
    }
  }

  /** Weekend gold and the fighting Guardian's star gold, multiplied onto kill gold. */
  bonusGoldMultiplier(): number {
    const stars = this.guardianStarCount(this.state.cosmetics.character ?? DEFAULT_CHARACTER);
    return weekendGold(this.clock(), this.cfg) * (1 + stars * this.cfg.guardianStars.goldPerStar);
  }

  get weekendActive(): boolean {
    return isWeekend(this.clock());
  }

  /**
   * Pays a reward decided outside the game (a guild boss kill, a weekly race placing), after the online
   * service has confirmed it once. Returns the tier of each key granted.
   */
  grantReward(reward: { crystals: number; keys: number; keyMinTier: number }): number[] {
    const s = this.state;
    if (reward.crystals > 0) s.realmCrystals = s.realmCrystals.add(Math.floor(reward.crystals));
    const tiers: number[] = [];
    for (let i = 0; i < Math.floor(reward.keys); i++) {
      const before = [...s.keys];
      this.grantKey(reward.keyMinTier);
      const tier = s.keys.findIndex((n, t) => n > (before[t] ?? 0));
      if (tier >= 0) tiers.push(tier);
    }
    this.events.emit('checkpoint', { reason: 'reward' });
    return tiers;
  }

  // ------------------------------------------------------------------ A new player's way in

  /** What a first step pays at the current best stage. */
  firstStepReward(id: FirstStepId): FirstStepReward {
    const def = this.cfg.firstSteps[id];
    const gold = def.goldKills > 0 ? monsterGold(Math.max(1, this.state.highestStage), 1, this.cfg).mul(def.goldKills).ceil() : ZERO;
    return { gold, crystals: def.crystals, woodenKeys: def.woodenKeys, gearDust: def.gearDust };
  }

  /** Pays a first step, once per save. Returns null when it was already paid. */
  completeFirstStep(id: FirstStepId): FirstStepReward | null {
    const s = this.state;
    if (s.onboarding.paid.includes(id)) return null;
    const reward = this.firstStepReward(id);
    s.onboarding.paid.push(id);
    if (reward.gold.gt(0)) {
      s.gold = s.gold.add(reward.gold);
      s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(reward.gold);
    }
    if (reward.crystals > 0) s.realmCrystals = s.realmCrystals.add(reward.crystals);
    if (reward.woodenKeys > 0) s.keys[0] = (s.keys[0] ?? 0) + reward.woodenKeys;
    s.gearDust += reward.gearDust;
    this.events.emit('firstStep', { id, reward });
    this.events.emit('checkpoint', { reason: 'firstStep' });
    return reward;
  }

  /**
   * Opens every menu place the player has reached. An opened place never closes again. `announce` marks them New and
   * emits `menuOpened`; a save being loaded opens its places quietly.
   */
  openMenuPlaces(announce: boolean): MenuPlaceId[] {
    const s = this.state;
    const o = s.onboarding;
    const ids = MENU_PLACES.filter((id) => !o.menuOpen.includes(id) && menuPlaceDue(id, s.highestStage, this.lifetimeRebirths, this.cfg));
    if (ids.length === 0) return ids;
    o.menuOpen.push(...ids);
    if (announce) {
      o.menuNew.push(...ids);
      this.events.emit('menuOpened', { ids });
    }
    return ids;
  }

  /** The player went to a menu place: it is not new any more. */
  visitMenuPlace(id: MenuPlaceId): void {
    const o = this.state.onboarding;
    if (!o.menuNew.includes(id)) return;
    o.menuNew = o.menuNew.filter((x) => x !== id);
    this.events.emit('checkpoint', { reason: 'menu' });
  }

  /** Pays a redeemed gift code: Vault Sigils, Realm Crystals and chest keys. Returns the key tiers given. */
  grantGift(gift: { sigils: number; crystals: number; keys: number }): number[] {
    if (gift.sigils > 0) this.state.vaultSigils += Math.floor(gift.sigils);
    return this.grantReward({ crystals: gift.crystals, keys: gift.keys, keyMinTier: 0 });
  }

  /**
   * Pays an In-App Purchase the server has verified with Apple. Each Apple transaction is paid once per save (its id
   * is remembered), so a repeated delivery changes nothing. Returns false when it was already paid or is unknown.
   */
  applyPurchase(transactionId: string, productId: string): boolean {
    const s = this.state;
    const def = getStoreProduct(productId);
    const p = s.purchases;
    if (!def || !transactionId || p.applied.includes(transactionId) || p.revoked.includes(transactionId)) return false;
    p.applied.push(transactionId);
    if (p.applied.length > 1000) p.applied.splice(0, p.applied.length - 1000);
    if (def.sigils > 0) s.vaultSigils += def.sigils;
    if (def.crystals > 0) s.realmCrystals = s.realmCrystals.add(def.crystals);
    for (const k of def.keys) if (k.tier >= 0 && k.tier < s.keys.length) s.keys[k.tier] = (s.keys[k.tier] ?? 0) + k.count;
    if (def.trail && !s.cosmetics.owned.includes(def.trail)) s.cosmetics.owned.push(def.trail);
    if (def.kind === 'starter') p.starter = true;
    if (def.kind === 'supporter') this.grantSupporter();
    this.invalidate();
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'purchase' });
    return true;
  }

  /**
   * Takes back a refunded purchase: its sigils, crystals and keys (never below zero), the Starter trail or the
   * Supporter perks, title and border. Returns false when it was already taken back.
   */
  revokePurchase(transactionId: string, productId: string): boolean {
    const s = this.state;
    const def = getStoreProduct(productId);
    const p = s.purchases;
    if (!def || !transactionId || p.revoked.includes(transactionId)) return false;
    p.revoked.push(transactionId);
    if (p.revoked.length > 1000) p.revoked.splice(0, p.revoked.length - 1000);
    const wasPaid = p.applied.includes(transactionId);
    if (wasPaid) {
      s.vaultSigils = Math.max(0, s.vaultSigils - def.sigils);
      if (def.crystals > 0) s.realmCrystals = Decimal.max(0, s.realmCrystals.sub(def.crystals));
      for (const k of def.keys) if (k.tier >= 0 && k.tier < s.keys.length) s.keys[k.tier] = Math.max(0, (s.keys[k.tier] ?? 0) - k.count);
    }
    if (def.trail) {
      s.cosmetics.owned = s.cosmetics.owned.filter((id) => id !== def.trail);
      if (s.cosmetics.equippedTrail === def.trail) s.cosmetics.equippedTrail = DEFAULT_SLASH_TRAIL;
    }
    if (def.kind === 'starter') p.starter = false;
    if (def.kind === 'supporter') {
      p.supporter = false;
      s.titles = s.titles.filter((t) => t !== FOUNDER_TITLE);
      if (s.cosmetics.exclusive) s.cosmetics.exclusive = s.cosmetics.exclusive.filter((id) => id !== FOUNDER_BORDER);
      if (s.cosmetics.profileBorder === FOUNDER_BORDER) delete s.cosmetics.profileBorder;
    }
    this.invalidate();
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'purchase' });
    return true;
  }

  private grantSupporter(): void {
    const s = this.state;
    s.purchases.supporter = true;
    if (!s.titles.includes(FOUNDER_TITLE)) {
      s.titles.push(FOUNDER_TITLE);
      this.events.emit('titleEarned', { id: FOUNDER_TITLE });
    }
    s.cosmetics.exclusive ??= [];
    if (!s.cosmetics.exclusive.includes(FOUNDER_BORDER)) {
      s.cosmetics.exclusive.push(FOUNDER_BORDER);
      if (!s.cosmetics.profileBorder) s.cosmetics.profileBorder = FOUNDER_BORDER;
      this.events.emit('cosmeticEarned', { id: FOUNDER_BORDER });
    }
  }

  /**
   * Restore purchases: makes the save match the one-time packs the server says this account owns. A pack owned but
   * missing here (another device's save, a reset) gets its lasting parts back: the Supporter perks, title and border,
   * or the Starter trail. Its Sigils, crystals and keys were paid once already and are not paid again.
   */
  syncEntitlements(owned: { supporter: boolean; starter: boolean }): boolean {
    const s = this.state;
    let changed = false;
    if (owned.supporter && !s.purchases.supporter) {
      this.grantSupporter();
      changed = true;
    }
    if (owned.starter && !s.purchases.starter) {
      s.purchases.starter = true;
      const trail = getStoreProduct('starter_pack')?.trail;
      if (trail && !s.cosmetics.owned.includes(trail)) s.cosmetics.owned.push(trail);
      changed = true;
    }
    if (changed) {
      this.invalidate();
      this.events.emit('loadoutChanged', {});
      this.events.emit('checkpoint', { reason: 'purchase' });
    }
    return changed;
  }

  /** Whether the Starter Pack should be offered: not owned, and the player has reached its stage. */
  starterPackOffered(): boolean {
    return !this.state.purchases.starter && this.state.highestStage >= STARTER_PACK_STAGE;
  }

  /** Pays the reward for a completed quest. Returns the crystals paid, or null if it cannot be claimed. */
  claimQuest(period: QuestPeriodId, id: string): number | null {
    const entry = this.questBoard(period).find((q) => q.quest.id === id);
    if (!entry || entry.claimed || entry.progress < entry.quest.target) return null;
    this.state.quests[period].claimed.push(id);
    this.state.realmCrystals = this.state.realmCrystals.add(entry.quest.crystals);
    this.state.stats.questsCompleted++;
    this.checkAchievements();
    this.events.emit('checkpoint', { reason: 'quest' });
    return entry.quest.crystals;
  }

  /** Pays the reward for an unlocked achievement. Returns the crystals paid, or null if it cannot be claimed. */
  // ------------------------------------------------------------------ Arena

  /** Why the Arena is closed, or null when it is open. */
  arenaLockReason(): string | null {
    const s = this.state;
    const { stage, companions } = this.cfg.arena.unlock;
    const recruited = Object.values(s.companions).filter((l) => l > 0).length;
    if (s.highestStage < stage) return `Reach stage ${stage} to enter the Arena.`;
    if (recruited < companions) return `Recruit ${companions} companions to enter the Arena.`;
    return null;
  }

  /** Other players' saved teams near the player's rating (from the server; not saved). */
  private arenaPool: OnlineArenaPlayer[] = [];

  setArenaPool(players: OnlineArenaPlayer[]): void {
    this.arenaPool = players.slice(0, 24);
  }

  /** Pays a finished week or season and starts the new one. Seasons are UTC months; weeks are ISO weeks. */
  private arenaSeasonTick(): void {
    const a = this.state.arena;
    const now = this.clock();
    const season = arenaSeason(now);
    const week = isoWeek(now);
    const cfg = this.cfg.arena.season;
    if (!a.season) {
      a.season = season;
      a.seasonBest = a.rating;
    }
    if (!a.week) {
      a.week = week;
      a.weekBest = a.rating;
    }
    if (a.week !== week) {
      if (a.weekFights > 0) {
        const i = leagueIndex(a.weekBest);
        const tokens = cfg.weeklyTokens[i] ?? 0;
        a.tokens += tokens;
        a.lastPayout = { kind: 'week', id: a.week, league: LEAGUES[i]!.id, tokens, title: null, cosmetic: null, rating: null };
        this.events.emit('arenaPayout', { kind: 'week', tokens });
      }
      a.week = week;
      a.weekBest = a.rating;
      a.weekFights = 0;
    }
    if (a.season !== season) {
      if (a.seasonFights > 0) {
        const r = seasonReward(a.seasonBest, this.cfg);
        const s = this.state;
        a.tokens += r.tokens;
        if (r.title && !s.titles.includes(r.title)) {
          s.titles.push(r.title);
          this.events.emit('titleEarned', { id: r.title });
        }
        const def = r.cosmetic ? getExclusiveCosmetic(r.cosmetic) : undefined;
        if (def && !(s.cosmetics.exclusive ?? []).includes(def.id)) {
          s.cosmetics.exclusive ??= [];
          s.cosmetics.exclusive.push(def.id);
          if (!s.cosmetics[def.kind]) s.cosmetics[def.kind] = def.id;
          this.events.emit('cosmeticEarned', { id: def.id });
        }
        a.seasons = [{ id: a.season, best: a.seasonBest, league: r.league }, ...a.seasons].slice(0, 12);
        a.rating = seasonResetRating(a.rating, this.cfg);
        a.lastPayout = { kind: 'season', id: a.season, league: r.league, tokens: r.tokens, title: r.title, cosmetic: r.cosmetic, rating: a.rating };
        this.events.emit('arenaPayout', { kind: 'season', tokens: r.tokens });
      }
      a.season = season;
      a.seasonBest = a.rating;
      a.seasonFights = 0;
      a.weekBest = a.rating;
    }
  }

  /** Clears the payout note once the hall has shown it. */
  dismissArenaPayout(): void {
    if (!this.state.arena.lastPayout) return;
    this.state.arena.lastPayout = null;
    this.events.emit('checkpoint', { reason: 'arena' });
  }

  private arenaDay(): void {
    this.arenaSeasonTick();
    const a = this.state.arena;
    const day = seasonDayKey(this.clock());
    if (a.day !== day) {
      a.day = day;
      a.fights = 0;
    }
    if (a.boughtDay !== day) {
      a.boughtDay = day;
      a.bought = {};
    }
  }

  arenaFightsLeft(): number {
    this.arenaDay();
    return Math.max(0, this.cfg.arena.fightsPerDay - this.state.arena.fights);
  }

  /** The three companions that fight: the chosen ones still recruited, topped up with the highest-level others. */
  arenaCompanions(): string[] {
    const s = this.state;
    const recruited = COMPANIONS.filter((c) => (s.companions[c.id] ?? 0) > 0).map((c) => c.id);
    const picked = s.arena.team.filter((id) => recruited.includes(id));
    const rest = recruited.filter((id) => !picked.includes(id)).sort((a, b) => (s.companions[b] ?? 0) - (s.companions[a] ?? 0));
    return [...picked, ...rest].slice(0, this.cfg.arena.teamSize);
  }

  setArenaTeam(ids: string[]): boolean {
    const s = this.state;
    const clean = [...new Set(ids)].filter((id) => (s.companions[id] ?? 0) > 0).slice(0, this.cfg.arena.teamSize);
    if (clean.length !== this.cfg.arena.teamSize) return false;
    s.arena.team = clean;
    this.events.emit('checkpoint', { reason: 'arena' });
    return true;
  }

  /** The player's side: their Guardian and three companions, with stars from their progress. */
  arenaTeam(name = 'You'): ArenaTeam {
    const s = this.state;
    const guardian = s.cosmetics.character ?? DEFAULT_CHARACTER;
    return {
      name,
      fighters: [
        { kind: 'guardian', id: guardian, stars: guardianStars(s.guardianLevel, s.ascensions), evolution: 1 },
        ...this.arenaCompanions().map((id) => {
          const evolution = this.evolutionOf(id);
          return { kind: 'companion' as const, id, stars: companionStars(s.companions[id] ?? 0, evolution), evolution };
        }),
      ],
    };
  }

  /** Average stars of the player's side, which bots are built around. */
  arenaStars(): number {
    const f = this.arenaTeam().fighters;
    return f.reduce((a, x) => a + x.stars, 0) / f.length;
  }

  /** Today's three opponents (easy, fair, hard). They change after every fight. */
  arenaOffers(): BotOpponent[] {
    this.arenaSeasonTick();
    const a = this.state.arena;
    const stars = this.arenaStars();
    const used = new Set<string>();
    return (['easy', 'fair', 'hard'] as const).map((d, i) => {
      const seed = a.offerSeed * 7919 + i * 104729;
      const player = this.onlineOffer(d, stars, seed, used);
      return player ?? makeBot(seed, d, a.rating, stars);
    });
  }

  /**
   * A real player for a slot when one is in its band: Easy below your rating (and no stronger in stars than
   * `onlineEasyStarSlack` above yours), Fair close to it, Hard above it. Picked by the offer seed, so offers stay put
   * until a fight.
   */
  private onlineOffer(d: Difficulty, stars: number, seed: number, used: Set<string>): BotOpponent | null {
    const r = this.state.arena.rating;
    const fits = (p: OnlineArenaPlayer) => {
      const diff = p.rating - r;
      const avg = p.team.reduce((x, f) => x + f.stars, 0) / p.team.length;
      if (d === 'easy') return diff <= -40 && diff >= -400 && avg <= stars + this.cfg.arena.onlineEasyStarSlack;
      if (d === 'fair') return Math.abs(diff) < 80;
      return diff >= 40 && diff <= 400;
    };
    const pool = this.arenaPool.filter((p) => !used.has(p.id) && fits(p));
    if (!pool.length) return null;
    const pick = pool[(seed >>> 0) % pool.length]!;
    used.add(pick.id);
    return onlineOpponent(pick, d, seed);
  }

  /** Spends one of today's fights against an offer; returns the opponent, or null when none are left or locked. */
  startArenaFight(difficulty: Difficulty): BotOpponent | null {
    if (this.arenaLockReason() || this.arenaFightsLeft() <= 0) return null;
    const a = this.state.arena;
    if (a.pending) this.finishArenaFight(false);
    const offer = this.arenaOffers().find((o) => o.difficulty === difficulty);
    if (!offer) return null;
    a.fights++;
    a.seasonFights++;
    a.weekFights++;
    a.pending = { difficulty, rating: offer.rating };
    this.events.emit('checkpoint', { reason: 'arena' });
    return offer;
  }

  /** Records the pending fight's result: rating, tokens, streak and new offers. */
  finishArenaFight(won: boolean, foe?: ArenaFoe): { ratingDelta: number; tokens: number } | null {
    const a = this.state.arena;
    const p = a.pending;
    if (!p) return null;
    const ratingBefore = a.rating;
    const t = this.cfg.arena.tokens;
    const ratingDelta = ratingChange(a.rating, p.rating, won ? 1 : 0);
    a.rating = Math.max(0, a.rating + ratingDelta);
    a.best = Math.max(a.best, a.rating);
    a.seasonBest = Math.max(a.seasonBest, a.rating);
    a.weekBest = Math.max(a.weekBest, a.rating);
    let tokens: number;
    if (won) {
      a.wins++;
      a.streak++;
      tokens = t.win + (p.difficulty === 'hard' ? t.hardBonus : p.difficulty === 'easy' ? -t.easyPenalty : 0) + Math.min(t.streakMax, a.streak - 1) * t.streakBonus;
    } else {
      a.losses++;
      a.streak = 0;
      tokens = t.loss;
    }
    a.tokens += tokens;
    a.pending = null;
    a.offerSeed = (a.offerSeed % 2147483000) + 1;
    this.pushArenaHistory({
      at: this.clock(),
      kind: 'ranked',
      opponent: foe?.name ?? 'Opponent',
      guardian: foe?.guardian ?? '',
      rating: p.rating,
      won,
      delta: a.rating - ratingBefore,
      difficulty: p.difficulty,
      player: !!foe?.player,
      ...(foe?.id ? { foeId: foe.id } : {}),
    });
    this.events.emit('arenaResult', { won, ratingDelta, tokens, rating: a.rating });
    this.events.emit('checkpoint', { reason: 'arena' });
    return { ratingDelta, tokens };
  }

  private pushArenaHistory(e: ArenaHistoryEntry): void {
    const a = this.state.arena;
    a.history = [e, ...a.history].slice(0, 20);
  }

  /** Records a practice challenge against a chosen player's team: history only, no rating, tokens or fight used. */
  recordArenaChallenge(won: boolean, foe: ArenaFoe & { rating: number }): void {
    this.pushArenaHistory({ at: this.clock(), kind: 'challenge', opponent: foe.name, guardian: foe.guardian, rating: foe.rating, won, delta: 0, difficulty: null, player: true, ...(foe.id ? { foeId: foe.id } : {}) });
    this.updateArenaFriend(foe.id, { name: foe.name, rating: foe.rating, guardian: foe.guardian });
    this.events.emit('checkpoint', { reason: 'arena' });
  }

  isArenaFriend(id: string | undefined): boolean {
    return !!id && this.state.arena.friends.some((f) => f.id === id);
  }

  /** Saves a player as an Arena friend (newest first, at most 30). False if already a friend or the list is full. */
  addArenaFriend(f: { id: string; name: string; rating: number; guardian: string }): boolean {
    const a = this.state.arena;
    if (!/^[0-9a-f-]{36}$/.test(f.id) || this.isArenaFriend(f.id) || a.friends.length >= this.cfg.arena.maxFriends) return false;
    a.friends.unshift({ id: f.id, name: f.name.slice(0, 16) || 'Guardian', rating: Math.round(f.rating), guardian: f.guardian, added: this.clock() });
    this.events.emit('checkpoint', { reason: 'arena' });
    return true;
  }

  removeArenaFriend(id: string): boolean {
    const a = this.state.arena;
    const before = a.friends.length;
    a.friends = a.friends.filter((f) => f.id !== id);
    if (a.friends.length === before) return false;
    this.events.emit('checkpoint', { reason: 'arena' });
    return true;
  }

  /** Refreshes a friend's name, rating and Guardian from the server (no save of its own). */
  updateArenaFriend(id: string | undefined, info: { name: string; rating: number; guardian: string }): void {
    const f = id ? this.state.arena.friends.find((x) => x.id === id) : undefined;
    if (!f) return;
    f.name = info.name.slice(0, 16) || f.name;
    f.rating = Math.round(info.rating);
    f.guardian = info.guardian || f.guardian;
  }

  /** Keeps a won fight as the best win when it beat a higher-rated opponent than the one kept. */
  keepArenaReplay(record: ArenaReplayRecord): boolean {
    const a = this.state.arena;
    if (a.bestWin && a.bestWin.rating >= record.rating) return false;
    a.bestWin = record;
    this.events.emit('checkpoint', { reason: 'arena' });
    return true;
  }

  arenaBought(id: string): number {
    this.arenaDay();
    return this.state.arena.bought[id] ?? 0;
  }

  /** Buys an Arena shop item with tokens. */
  buyArena(id: string): boolean {
    const item = getArenaShopItem(id);
    const a = this.state.arena;
    if (!item || a.tokens < item.cost || this.arenaBought(id) >= item.daily) return false;
    if (item.once && item.reward.id && (this.state.cosmetics.exclusive?.includes(item.reward.id) || this.state.titles.includes(item.reward.id))) return false;
    a.tokens -= item.cost;
    a.bought[id] = (a.bought[id] ?? 0) + 1;
    const r = item.reward;
    if (r.kind === 'essence') {
      this.state.evolutionEssence += r.amount;
      this.events.emit('essenceGained', { amount: r.amount, total: this.state.evolutionEssence });
    } else if (r.kind === 'crystals') this.state.realmCrystals = this.state.realmCrystals.add(r.amount);
    else if (r.kind === 'cosmetic' && r.id) {
      const def = getExclusiveCosmetic(r.id);
      const c = this.state.cosmetics;
      c.exclusive ??= [];
      if (def && !c.exclusive.includes(r.id)) {
        c.exclusive.push(r.id);
        if (!c[def.kind]) c[def.kind] = r.id;
        this.events.emit('cosmeticEarned', { id: r.id });
        this.events.emit('loadoutChanged', {});
      }
    }
    else if (r.kind === 'title' && r.id) {
      if (!this.state.titles.includes(r.id)) {
        this.state.titles.push(r.id);
        this.events.emit('titleEarned', { id: r.id });
      }
    }
    else if (r.kind === 'key') {
      const tier = r.tier ?? 0;
      this.state.keys[tier] = (this.state.keys[tier] ?? 0) + r.amount;
      this.events.emit('keyFound', { tier, total: this.state.keys[tier]! });
    }
    this.events.emit('checkpoint', { reason: 'arena' });
    return true;
  }

  // ------------------------------------------------------------------ Corruption

  /** Damage multiplier in the realms from Corruption Seals. */
  get sealDamage(): number {
    return (this.sealMult ??= sealMultiplier(this.state.corruptionSeals.length, this.cfg));
  }

  private rewardCorruptedGuardian(m: MonsterState): void {
    const tier = corruptionTier(m.stage, this.cfg);
    if (tier <= 0) return;
    const s = this.state;
    s.realmCrystals = s.realmCrystals.add(tier * this.cfg.corruption.guardianCrystalsPerTier);
    const id = sealId(tier, m.realmId);
    if (s.corruptionSeals.includes(id)) return;
    s.corruptionSeals.push(id);
    this.sealMult = null;
    this.events.emit('corruptionSeal', { id, tier, realmId: m.realmId, seals: s.corruptionSeals.length });
    this.events.emit('checkpoint', { reason: 'seal' });
  }

  // ------------------------------------------------------------------ Monster Bestiary

  /** Damage multiplier against a realm's monsters from its Bestiary ranks. */
  bestiaryMultiplier(realmId: string): number {
    let mult = this.bestiaryMultipliers.get(realmId);
    if (mult === undefined) {
      mult = realmBestiaryMultiplier(this.state.bestiary, realmId, this.cfg);
      this.bestiaryMultipliers.set(realmId, mult);
    }
    return mult;
  }

  private recordBestiaryKill(defId: string, count = 1): void {
    if (!this.bestiaryEnabled) return;
    const id = bestiaryIdOf(defId);
    const entry = getBestiaryEntry(id);
    if (!entry) return;
    const rec = (this.state.bestiary[id] ??= { kills: 0, claimed: 0 });
    const before = bestiaryRank(entry, rec.kills, this.cfg);
    rec.kills += count;
    const after = bestiaryRank(entry, rec.kills, this.cfg);
    if (after > before) {
      this.bestiaryMultipliers.delete(entry.realmId);
      this.events.emit('bestiaryRank', { id, rank: after });
    }
  }

  /** Pays the crystals for every rank a page has reached but not claimed. Returns the crystals paid. */
  claimBestiary(id: string): number {
    const entry = getBestiaryEntry(id);
    const rec = this.state.bestiary[id];
    if (!entry || !rec) return 0;
    const crystals = bestiaryUnclaimed(entry, rec, this.cfg);
    rec.claimed = bestiaryRank(entry, rec.kills, this.cfg);
    if (crystals > 0) {
      this.state.realmCrystals = this.state.realmCrystals.add(crystals);
      this.events.emit('checkpoint', { reason: 'bestiary' });
    }
    return crystals;
  }

  /** Claims every page with crystals waiting. */
  claimAllBestiary(): number {
    let total = 0;
    for (const id of Object.keys(this.state.bestiary)) total += this.claimBestiary(id);
    return total;
  }

  claimAchievement(id: string): number | null {
    const def = getAchievementDef(id);
    if (!def || this.state.achievementsClaimed.includes(id) || !isAchievementUnlocked(def, this.state)) return null;
    this.state.achievementsClaimed.push(id);
    this.state.realmCrystals = this.state.realmCrystals.add(def.crystals);
    this.events.emit('checkpoint', { reason: 'achievement' });
    return def.crystals;
  }

  /** Claims every finished achievement at once. Returns the Realm Crystals paid. */
  claimAllAchievements(): number {
    let total = 0;
    for (const def of ACHIEVEMENTS) total += this.claimAchievement(def.id) ?? 0;
    return total;
  }

  private checkAchievements(): void {
    for (const def of ACHIEVEMENTS) {
      if (this.announced.has(def.id) || !isAchievementUnlocked(def, this.state)) continue;
      this.announced.add(def.id);
      this.events.emit('achievementUnlocked', { id: def.id });
    }
  }

  private rollKeyDrop(m: MonsterState): void {
    const k = this.cfg.keys;
    const boost = weekendKeys(this.clock(), this.cfg);
    if (!m.isBoss) {
      if (this.rng() < k.regularChance * boost) this.grantKey(0);
      return;
    }
    if (m.stage % k.milestoneEvery === 0) this.grantKey(k.milestoneMinTier);
    else if (this.rng() < k.bossChance * boost) this.grantKey(0);
  }

  private grantKey(minTier: number): void {
    const s = this.state;
    const tier = rollKeyTier(this.rng, minTier);
    s.keys[tier] = (s.keys[tier] ?? 0) + 1;
    this.events.emit('keyFound', { tier, total: s.keys[tier] });
  }

  /** Spends keys to open up to `count` chests of one tier. Stops early when keys or inventory room run out. */
  openChest(tier: number, count = 1): Item[] {
    const essenceBefore = this.state.evolutionEssence;
    const items = this.rollChests(tier, count);
    if (items.length === 0) return items;
    this.recordQuest('chests', 1);
    this.events.emit('chestOpened', { tier, items, essence: this.state.evolutionEssence - essenceBefore });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'chest' });
    return items;
  }

  /**
   * Opens every chest the held keys allow, best tier first so a nearly full pack is filled with the better gear.
   * Emits one `chestOpened` for the lot (its `tier` is the best tier opened; `opened` lists each tier's count).
   */
  openAllChests(): Item[] {
    const items: Item[] = [];
    const opened: { tier: number; count: number }[] = [];
    const essenceBefore = this.state.evolutionEssence;
    for (let tier = CHEST_TIERS.length - 1; tier >= 0; tier--) {
      const got = this.rollChests(tier, Number.MAX_SAFE_INTEGER);
      if (got.length) {
        items.push(...got);
        opened.push({ tier, count: got.length });
      }
    }
    if (items.length === 0) return items;
    this.recordQuest('chests', 1);
    this.events.emit('chestOpened', { tier: opened[0].tier, items, opened, essence: this.state.evolutionEssence - essenceBefore });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'chest' });
    return items;
  }

  private rollChests(tier: number, count: number): Item[] {
    const def = CHEST_TIERS[tier];
    const s = this.state;
    if (!def || !Number.isInteger(count) || count < 1) return [];
    const affordable = Math.min(count, Math.floor((s.keys[tier] ?? 0) / def.keysRequired));
    if (affordable < 1) return [];
    this.makeRoom(affordable);
    const room = this.cfg.equipment.inventoryCap - s.inventory.length;
    const opens = Math.min(affordable, room);
    if (opens < 1) return [];
    const items: Item[] = [];
    const itemStage = Math.max(1, s.highestStage);
    for (let i = 0; i < opens; i++) {
      s.keys[tier] -= def.keysRequired;
      const item = createItem({ uid: s.nextItemUid++, stage: itemStage, rarity: this.rollChestWithPity(tier) }, this.rng);
      this.addToPack(item);
      this.addEssence(this.cfg.essence.perChest[tier] ?? 0, true);
      items.push(item);
      s.stats.chestsOpened++;
    }
    return items;
  }

  /** Rolls a chest's rarity; after a run of misses the tier's guaranteed rarity is forced. */
  private rollChestWithPity(tier: number): number {
    const def = CHEST_TIERS[tier]!;
    const s = this.state;
    const pity = this.cfg.gear.pity[tier];
    let rarity = rollChestRarity(this.rng, def);
    if (!pity) return rarity;
    const misses = (s.chestPity[tier] ?? 0) + 1;
    if (rarity < pity.rarity && misses >= pity.after) rarity = pity.rarity;
    s.chestPity[tier] = rarity >= pity.rarity ? 0 : misses;
    return rarity;
  }

  /** Puts a newly found item in the pack: marks it new, records it in the Codex and counts it. */
  private addToPack(item: Item): void {
    const s = this.state;
    item.fresh = true;
    s.inventory.push(item);
    const mask = s.codex[item.baseId] ?? 0;
    const bit = 1 << item.rarity;
    if (!(mask & bit)) {
      s.codex[item.baseId] = mask | bit;
      this.events.emit('codexFound', { baseId: item.baseId, rarity: item.rarity });
    }
    s.stats.itemsFound++;
    if (item.rarity >= 2) s.stats.rareFinds++;
    if (item.rarity >= (RARITY_INDEX.get('legendary') ?? 4)) s.stats.legendaryFinds++;
    this.events.emit('itemFound', { item, overflow: false });
  }

  /** Item uids kept in a saved loadout; bulk and automatic salvage and selling leave these alone. */
  loadoutUids(): Set<number> {
    const out = new Set<number>();
    for (const loadout of this.state.loadouts) for (const uid of Object.values(loadout?.uids ?? {})) if (uid) out.add(uid);
    return out;
  }

  /** With auto-salvage on, salvages the weakest allowed gear until `needed` items fit in the pack. */
  private makeRoom(needed: number): void {
    const s = this.state;
    const rule = s.autoSalvage;
    const short = needed - (this.cfg.equipment.inventoryCap - s.inventory.length);
    if (!rule.enabled || short <= 0) return;
    const keep = this.loadoutUids();
    const candidates = s.inventory
      .filter((item) => !item.locked && item.rarity <= rule.maxRarity && !keep.has(item.uid))
      .sort((a, b) => a.rarity - b.rarity || itemScore(a) - itemScore(b))
      .slice(0, short);
    if (candidates.length === 0) return;
    const gone = new Set(candidates.map((item) => item.uid));
    const dust = candidates.reduce((sum, item) => sum + salvageDust(item, this.cfg), 0);
    s.inventory = s.inventory.filter((item) => !gone.has(item.uid));
    s.gearDust += dust;
    this.events.emit('autoSalvaged', { count: candidates.length, dust });
  }

  private advanceStage(): void {
    const s = this.state;
    const from = s.stage;
    const to = from + 1;
    const realmChanged =
      realmIndexForStage(from, this.cfg.stage.stagesPerRealm) !== realmIndexForStage(to, this.cfg.stage.stagesPerRealm);
    s.stage = to;
    s.killsThisStage = 0;
    s.bossFailed = false;
    s.farmKillsSinceFail = 0;
    const newHighest = to > s.highestStage;
    if (newHighest) s.highestStage = to;
    this.events.emit('stageAdvanced', { from, to, realmChanged, newHighest });
    this.rules.onStageAdvanced?.(from, to);
    this.events.emit('checkpoint', { reason: 'stage' });
  }

  private failBoss(reason: 'timeout' | 'retreat'): void {
    const s = this.state;
    const m = s.monster;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    s.bossFailed = true;
    s.farmKillsSinceFail = 0;
    s.stats.bossesFailed++;
    this.events.emit('bossFailed', { reason });
    if (m) this.events.emit('monsterDespawned', { monster: m, reason: reason === 'timeout' ? 'bossTimeout' : 'retreat' });
    s.monster = null;
    this.spawnRegular(this.cfg.stage.bossSpawnSeconds * 0.6);
    this.events.emit('checkpoint', { reason: 'bossFailed' });
  }

  /** Player command: leave the current boss fight and go back to farming. */
  retreatFromBoss(): boolean {
    if (this.rules.noRetreat) return false;
    const m = this.state.monster;
    if (this.state.raid) return this.leaveRaid();
    if (this.state.tower) return this.leaveTower();
    if (!m || !m.isBoss || m.phase === 'dying') return false;
    this.failBoss('retreat');
    return true;
  }

  /** Player command: re-challenge the stage boss after a failure. */
  challengeBoss(): boolean {
    if (!this.canChallengeBoss) return false;
    const s = this.state;
    const current = s.monster;
    if (current && current.phase === 'dying') {
      // Let the death finish; spawnNext will pick the boss.
      s.bossFailed = false;
      s.farmKillsSinceFail = 0;
      return true;
    }
    if (current) this.events.emit('monsterDespawned', { monster: current, reason: 'replaced' });
    s.monster = null;
    s.bossFailed = false;
    s.farmKillsSinceFail = 0;
    this.spawnBoss();
    return true;
  }

  setAutoTap(enabled: boolean): void {
    this.state.settings.autoTap = enabled;
    this.idleAutoTapTimer = 0;
    this.events.emit('checkpoint', { reason: 'settings' });
  }

  setAutoBoss(enabled: boolean): void {
    this.state.settings.autoBoss = enabled;
  }

  quoteGuardian(mode: BuyMode): PurchaseQuote {
    const k = this.rules.costMultiplier?.('guardian') ?? 1;
    if (k === 1) return quoteGuardianPurchase(this.state.guardianLevel, this.state.gold, mode, this.cfg);
    return scaleQuote(quoteGuardianPurchase(this.state.guardianLevel, this.state.gold.div(k), mode, this.cfg), k);
  }

  buyGuardianLevels(mode: BuyMode): PurchaseQuote | null {
    const quote = this.quoteGuardian(mode);
    if (!quote.affordable || quote.levels <= 0 || this.state.gold.lt(quote.cost)) return null;
    const before = this.state.guardianLevel;
    const tierBefore = this.weaponTierFor(before);
    this.state.gold = this.state.gold.sub(quote.cost);
    this.state.guardianLevel = before + quote.levels;
    this.invalidate();
    this.events.emit('guardianUpgraded', {
      levels: quote.levels,
      level: this.state.guardianLevel,
      cost: quote.cost,
      weaponTierChanged: this.weaponTierFor(this.state.guardianLevel) !== tierBefore,
    });
    this.recordQuest('upgrades', 1);
    this.events.emit('checkpoint', { reason: 'purchase' });
    return quote;
  }

  private weaponTierFor(level: number): number {
    return this.cfg.guardian.weaponTierLevels.filter((t) => level >= t).length;
  }

  /** Damage per second a recruited companion currently deals, including attack speed and damage bonuses. */
  companionDps(id: string): Decimal {
    const d = this.derive();
    const strike = d.companionStrikeDamage[id];
    if (!strike) return ZERO;
    return strike.mul(d.mods.attackSpeedMultiplier).div(this.cfg.companions.strikeSeconds);
  }

  recruitCompanion(id: string): boolean {
    const def = getCompanionDef(id);
    const s = this.state;
    if (!def || s.companions[id]) return false;
    if (!canRecruit(def, s.companions)) return false;
    if (this.rules.recruitAllowed && !this.rules.recruitAllowed()) return false;
    const cost = companionRecruitCost(def, this.cfg).mul(this.rules.costMultiplier?.('companion') ?? 1).ceil();
    if (s.gold.lt(cost)) return false;
    s.gold = s.gold.sub(cost);
    s.companions[id] = 1;
    const chosen = s.cosmetics.shownCompanions;
    if (chosen && chosen.length < MAX_SHOWN_COMPANIONS) chosen.push(id);
    this.companionChanged(id, 1, true, 'recruit');
    if (this.flow && teamsAmong(Object.keys(s.companions)).length > 0) this.tip('teams');
    return true;
  }

  // ------------------------------------------------------------------ Companion Evolutions

  /** The companion's current form: 1 as recruited, 2 Awakened, 3 Transcendent. */
  evolutionOf(id: string): number {
    return this.state.evolutions[id] ?? 1;
  }

  /** Why the companion cannot evolve now, or null if it can. */
  evolutionLockReason(id: string): string | null {
    const def = getCompanionDef(id);
    if (!def) return 'Unknown';
    const next = nextEvolution(this.evolutionOf(id));
    if (!next) return 'Fully evolved';
    if (this.rules.recruitAllowed && !this.rules.recruitAllowed()) return 'Not in this mode';
    const level = this.state.companions[id] ?? 0;
    if (level < next.level) return `Reach level ${next.level}`;
    if (this.state.evolutionEssence < next.essence) return `Needs ${next.essence} Evolution Essence`;
    if (this.state.gold.lt(this.evolutionPrice(id))) return 'Not enough gold';
    return null;
  }

  /** Adds Evolution Essence (main game only; the Rift and other modes keep none). `capped` counts it to the daily cap. */
  private addEssence(amount: number, capped = false): void {
    if (amount <= 0 || !this.seasonalEvents) return;
    const s = this.state;
    if (capped) {
      const day = seasonDayKey(this.clock());
      if (s.essenceToday.day !== day) s.essenceToday = { day, amount: 0 };
      amount = Math.min(amount, Math.max(0, this.cfg.essence.dailyCap - s.essenceToday.amount));
      if (amount <= 0) return;
      s.essenceToday.amount += amount;
    }
    s.evolutionEssence += amount;
    this.events.emit('essenceGained', { amount, total: this.state.evolutionEssence });
  }

  /** Gold for the companion's next evolution (zero when fully evolved). */
  evolutionPrice(id: string): Decimal {
    const def = getCompanionDef(id);
    const next = nextEvolution(this.evolutionOf(id));
    if (!def || !next) return ZERO;
    return evolutionCost(def, next.tier, this.cfg).mul(this.rules.costMultiplier?.('companion') ?? 1).ceil();
  }

  /** Evolves a companion into its next form for gold. Permanent: kept through Rebirth and Ascension. */
  evolveCompanion(id: string): boolean {
    if (this.evolutionLockReason(id) !== null) return false;
    const s = this.state;
    const next = nextEvolution(this.evolutionOf(id))!;
    s.gold = s.gold.sub(this.evolutionPrice(id));
    s.evolutionEssence -= next.essence;
    s.evolutions[id] = next.tier;
    const titles: string[] = ['awakener'];
    if (COMPANIONS.every((c) => (s.evolutions[c.id] ?? 1) >= 3)) titles.push('soulforged');
    for (const title of titles) {
      if (s.titles.includes(title)) continue;
      s.titles.push(title);
      this.events.emit('titleEarned', { id: title });
    }
    this.invalidate();
    this.events.emit('companionEvolved', { companionId: id, tier: next.tier });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'purchase' });
    return true;
  }

  /** Shows or hides a recruit on the battlefield. Hiding never stops it fighting; at most five can be shown. */
  toggleCompanionShown(id: string): boolean {
    const s = this.state;
    if (!getCompanionDef(id) || !s.companions[id]) return false;
    const shown = shownCompanions(s.companions, s.cosmetics.shownCompanions).map((c) => c.id);
    if (shown.includes(id)) {
      s.cosmetics.shownCompanions = shown.filter((x) => x !== id);
    } else if (shown.length < MAX_SHOWN_COMPANIONS) {
      s.cosmetics.shownCompanions = [...shown, id];
    } else {
      return false;
    }
    this.partyChanged();
    return true;
  }

  upgradeCompanion(id: string, mode: BuyMode = 1): boolean {
    const def = getCompanionDef(id);
    const s = this.state;
    const level = s.companions[id];
    if (!def || !level) return false;
    const quote = this.quoteCompanionUpgrade(id, mode);
    if (!quote || !quote.affordable || quote.levels <= 0) return false;
    s.gold = s.gold.sub(quote.cost);
    s.companions[id] = level + quote.levels;
    this.companionChanged(id, level + quote.levels, true, 'upgrade');
    return true;
  }

  quoteCompanionUpgrade(id: string, mode: BuyMode): PurchaseQuote | null {
    const def = getCompanionDef(id);
    const level = this.state.companions[id];
    if (!def || !level) return null;
    const k = this.rules.costMultiplier?.('companion') ?? 1;
    if (k === 1) return quoteCompanionPurchase(def, level, this.state.gold, mode, this.cfg);
    return scaleQuote(quoteCompanionPurchase(def, level, this.state.gold.div(k), mode, this.cfg), k);
  }

  private companionChanged(id: string, level: number, recruited: boolean, reason: string): void {
    this.invalidate();
    this.events.emit('companionChanged', { companionId: id, level, recruited });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason });
  }

  get skillPointsAvailable(): number {
    return this.state.skillPointsEarned - skillPointsSpent(this.state.paths);
  }

  rebirthPreview(): RebirthPreview {
    const s = this.state;
    const allowed = rebirthGuardianBeaten(s.stage, s.rebirths, this.cfg) && !s.tower;
    const rb = this.cfg.rebirth;
    const perRebirth = rb.startStagePerRebirth + this.cfg.ascension.startStagePerRebirth * s.ascensions;
    const headStart = Math.min((s.rebirths + 1) * perRebirth, Math.floor(s.highestStage * rb.startStageMaxShare));
    const startStage = Math.max(1, Math.min(1 + Math.floor(this.derive().bonuses.startStage + headStart), s.highestStage));
    const startGold = rb.startGoldKills > 0 ? monsterGold(startStage, 1, this.cfg).mul(rb.startGoldKills) : ZERO;
    return {
      allowed,
      skillPoints: Math.floor(skillPointsForRebirth(s.stage, s.rebirths, this.cfg) * (1 + constellationSkillPointBonus(s.constellations))),
      startStage,
      startGold,
      requiredStage: rebirthRequiredStage(s.rebirths, this.cfg),
    };
  }

  /**
   * Resets the run for skill points. Everything owned is lost (inventory, equipment, fragments,
   * keys). Skill points, the skill tree, Realm Crystals, cosmetics and records survive.
   */
  rebirth(): boolean {
    if (this.state.raid) return false;
    const preview = this.rebirthPreview();
    if (!preview.allowed) return false;
    const s = this.state;
    s.skillPointsEarned += preview.skillPoints;
    s.rebirths++;
    s.gold = preview.startGold;
    s.stage = preview.startStage;
    s.killsThisStage = 0;
    s.bossFailed = false;
    s.farmKillsSinceFail = 0;
    s.guardianLevel = 1;
    s.companions = {};
    s.mana = 0;
    s.abilities = {};
    s.inventory = [];
    s.equipped = {};
    s.nextItemUid = 1;
    s.gearDust = 0;
    s.loadouts = s.loadouts.map(() => null);
    s.fragments = ZERO;
    s.keys = s.keys.map(() => 0);
    // Realm Crystals persist — they are the Realm Exchange currency across rebirths.
    s.monster = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    this.companionTimers = {};
    this.allyQueue = ZERO;
    this.abilityPulses = {};
    this.invalidate();
    this.spawnNext();
    this.events.emit('rebirthed', { skillPoints: preview.skillPoints, rebirths: s.rebirths, stage: s.stage });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'rebirth' });
    return true;
  }

  // ------------------------------------------------------------------ Ascension

  /** Whether the player may Ascend now, the Stars it pays and the Rebirths it needs. */
  ascensionPreview(): { allowed: boolean; stars: number; requiredRebirths: number; reason: string | null } {
    const s = this.state;
    const cfg = this.cfg.ascension;
    const required = cfg.minRebirths + cfg.rebirthsPerAscension * s.ascensions;
    const stars = cfg.starsBase + cfg.starsPerRebirth * Math.max(0, s.rebirths - required) + Math.floor(Math.max(0, s.stage) / cfg.stagesPerStar);
    let reason: string | null = null;
    if (s.rebirths < required) reason = `Needs ${required} Rebirths (you have ${s.rebirths}).`;
    else if (s.raid || s.tower) reason = 'Finish the current fight first.';
    return { allowed: reason === null, stars, requiredRebirths: required, reason };
  }

  /** Rebirths over the whole save, including those spent on Ascensions. */
  get lifetimeRebirths(): number {
    return this.state.rebirths + this.state.pastRebirths;
  }

  /** Ascension Stars not yet spent on Constellations. */
  get starsAvailable(): number {
    let spent = 0;
    for (const def of CONSTELLATIONS) {
      const level = this.state.constellations[def.id] ?? 0;
      for (let l = 0; l < level; l++) spent += constellationCost(def, l);
    }
    return Math.max(0, this.state.starsEarned - spent);
  }

  /**
   * Resets Rebirths and the skill tree (and everything a Rebirth resets) for Ascension Stars. Kept: Stars and
   * Constellations, Realm Crystals, cosmetics, titles, records, Tower floors, the Rift profile and Raid Medals.
   */
  ascend(): boolean {
    const preview = this.ascensionPreview();
    if (!preview.allowed) return false;
    const s = this.state;
    s.ascensions++;
    s.starsEarned += preview.stars;
    s.pastRebirths += s.rebirths;
    s.rebirths = 0;
    s.paths = {};
    s.skillPointsEarned = 0;
    s.gold = ZERO;
    s.stage = 1;
    s.killsThisStage = 0;
    s.bossFailed = false;
    s.farmKillsSinceFail = 0;
    s.guardianLevel = 1;
    s.companions = {};
    s.mana = 0;
    s.abilities = {};
    s.inventory = [];
    s.equipped = {};
    s.nextItemUid = 1;
    s.gearDust = 0;
    s.loadouts = s.loadouts.map(() => null);
    s.fragments = ZERO;
    s.keys = s.keys.map(() => 0);
    s.monster = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    this.companionTimers = {};
    this.allyQueue = ZERO;
    this.abilityPulses = {};
    this.invalidate();
    // Comet's Path (and any other start-stage bonus that survives) still gives a head start.
    s.stage = Math.max(1, Math.min(1 + Math.floor(this.derive().bonuses.startStage), s.highestStage));
    this.spawnNext();
    this.events.emit('ascended', { stars: preview.stars, ascensions: s.ascensions });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'ascend' });
    return true;
  }

  /** Why a Constellation cannot be raised now, or null if it can. */
  constellationLockReason(id: string): string | null {
    const def = getConstellation(id);
    if (!def) return 'Unknown';
    const level = this.state.constellations[id] ?? 0;
    if (level >= def.maxLevel) return 'Mastered';
    const cost = constellationCost(def, level);
    if (this.starsAvailable < cost) return `Needs ${cost - this.starsAvailable} more Stars`;
    return null;
  }

  buyConstellation(id: string): boolean {
    if (this.constellationLockReason(id) !== null) return false;
    this.state.constellations[id] = (this.state.constellations[id] ?? 0) + 1;
    this.invalidate();
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'ascend' });
    return true;
  }

  pathNodeAvailable(id: string): boolean {
    const node = getPathNode(id);
    if (!node) return false;
    const s = this.state;
    if ((s.paths[id] ?? 0) >= node.maxLevel) return false;
    if (s.rebirths < node.rebirths) return false;
    if (s.ascensions < node.ascensions) return false;
    return node.requires.every((r) => (s.paths[r] ?? 0) > 0);
  }

  upgradePathNode(id: string): boolean {
    const node = getPathNode(id);
    if (!node || !this.pathNodeAvailable(id)) return false;
    const s = this.state;
    if (this.skillPointsAvailable < pathNodeCost(node, s.paths[id] ?? 0)) return false;
    s.paths[id] = (s.paths[id] ?? 0) + 1;
    this.loadoutUpdated('path');
    return true;
  }

  /**
   * Credits progress for time spent away. Companions keep farming regular monsters of the current stage at
   * their real damage rate. They never fight the boss or advance the stage: once the stage is cleared, further
   * time still pays gold and kill credit, and the boss is left waiting.
   */
  /** How long offline earnings keep counting while the game is closed, in seconds. */
  offlineCapNow(): number {
    return offlineCapSeconds(this.derive().bonuses.offlineHours, this.cfg);
  }

  /** Regular monsters defeated each second while the game is closed. */
  private offlineKillRate(): number {
    const hp = monsterHp(this.state.stage, this.cfg);
    const guardianIdle = this.derive().guardian.tapDamage.mul(this.cfg.offline.guardianTapsPerSecond);
    const liveRate = hp.gt(0) ? Decimal.max(this.allyDps(), guardianIdle).div(hp).toNumber() : 0;
    return Math.min(this.cfg.offline.maxKillsPerSecond, Number.isFinite(liveRate) ? Math.max(0, liveRate) : 0) * this.cfg.offline.efficiency;
  }

  /** What this many seconds away (already within the cap) would earn at the current stage. */
  offlineGold(seconds: number): Decimal {
    return monsterGold(this.state.stage, this.derive().guardian.goldMultiplier, this.cfg).mul(this.offlineKillRate() * seconds);
  }

  applyOffline(elapsedSeconds: number): OfflineReport | null {
    if (!(elapsedSeconds >= this.cfg.offline.minSeconds)) return null;
    const s = this.state;
    if (s.tower) return null;
    const d = this.derive();
    const cap = offlineCapSeconds(d.bonuses.offlineHours, this.cfg);
    const credited = Math.min(elapsedSeconds, cap);
    const energyBefore = s.arcade.energy;
    s.arcade.energy = Math.min(this.cfg.arcade.maxEnergy, s.arcade.energy + elapsedSeconds / this.cfg.arcade.energySeconds);
    const energyGained = Math.floor(s.arcade.energy) - Math.floor(energyBefore);
    const capped = elapsedSeconds > cap;

    const hasCompanions = COMPANIONS.some((def) => (s.companions[def.id] ?? 0) > 0);
    const defeated = this.offlineKillRate() * credited;
    const stageRoom = this.bossReady || s.bossFailed ? 0 : Math.max(0, this.cfg.stage.monstersPerStage - s.killsThisStage);
    const stageKills = Math.min(stageRoom, Math.floor(defeated));
    const kills = Math.floor(defeated);
    const gold = this.offlineGold(credited);

    if (gold.gt(0)) {
      s.gold = s.gold.add(gold);
      s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(gold);
      s.stats.kills += kills;
      s.stats.offlineKills += kills;
      if (stageKills > 0) s.killsThisStage = Math.min(this.cfg.stage.monstersPerStage, s.killsThisStage + stageKills);
      this.recordQuest('kills', kills);
      this.checkAchievements();
      this.events.emit('checkpoint', { reason: 'offline' });
    }
    return { elapsedSeconds, creditedSeconds: credited, capSeconds: cap, capped, hasCompanions, kills, gold, arcadeEnergy: energyGained };
  }

  private allyDps(): Decimal {
    let total = ZERO;
    for (const def of COMPANIONS) {
      if (!this.state.companions[def.id]) continue;
      total = total.add(this.companionDps(def.id));
    }
    return total;
  }

  equipItem(uid: number): boolean {
    const s = this.state;
    const index = s.inventory.findIndex((i) => i.uid === uid);
    if (index < 0) return false;
    const item = s.inventory[index]!;
    // Vault gear grants no power and has no look any more; it is never worn.
    if (getItemBase(item.baseId)?.lootbox) return false;
    s.inventory.splice(index, 1);
    const previous = s.equipped[item.slot];
    if (previous) s.inventory.push(previous);
    s.equipped[item.slot] = item;
    this.loadoutUpdated('equip');
    return true;
  }

  unequipSlot(slot: Slot): boolean {
    const s = this.state;
    const item = s.equipped[slot];
    if (!item || s.inventory.length >= this.cfg.equipment.inventoryCap) return false;
    delete s.equipped[slot];
    s.inventory.push(item);
    this.loadoutUpdated('unequip');
    return true;
  }

  toggleLock(uid: number): boolean {
    const s = this.state;
    const item = s.inventory.find((i) => i.uid === uid) ?? SLOTS.map((slot) => s.equipped[slot]).find((i) => i?.uid === uid);
    if (!item) return false;
    item.locked = !item.locked;
    this.events.emit('loadoutChanged', {});
    return true;
  }

  /** Sells one unlocked inventory item. Returns the gold received, or null when the sale is not allowed. */
  sellItem(uid: number): Decimal | null {
    const s = this.state;
    const index = s.inventory.findIndex((i) => i.uid === uid);
    if (index < 0 || s.inventory[index].locked) return null;
    const [item] = s.inventory.splice(index, 1);
    const gold = sellValue(item, this.cfg);
    s.gold = s.gold.add(gold);
    s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(gold);
    this.loadoutUpdated('sell');
    return gold;
  }

  /** Sells every unlocked inventory item up to and including `maxRarity`. */
  sellUnlocked(maxRarity: number): { count: number; gold: Decimal } {
    const s = this.state;
    let gold = ZERO;
    let count = 0;
    const keep = this.loadoutUids();
    s.inventory = s.inventory.filter((item) => {
      if (item.locked || item.rarity > maxRarity || keep.has(item.uid)) return true;
      gold = gold.add(sellValue(item, this.cfg));
      count++;
      return false;
    });
    if (count > 0) {
      s.gold = s.gold.add(gold);
      s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(gold);
      this.loadoutUpdated('sell');
    }
    return { count, gold };
  }

  /** Breaks one unlocked pack item down into Gear Dust. Returns the Dust, or null when not allowed. */
  salvageItem(uid: number): number | null {
    const s = this.state;
    const index = s.inventory.findIndex((i) => i.uid === uid);
    if (index < 0 || s.inventory[index].locked) return null;
    const [item] = s.inventory.splice(index, 1);
    const dust = salvageDust(item, this.cfg);
    s.gearDust += dust;
    this.loadoutUpdated('salvage');
    return dust;
  }

  /** Salvages every unlocked pack item up to `maxRarity` that is not part of a saved loadout. */
  salvageUnlocked(maxRarity: number): { count: number; dust: number } {
    const s = this.state;
    const keep = this.loadoutUids();
    let dust = 0;
    let count = 0;
    s.inventory = s.inventory.filter((item) => {
      if (item.locked || item.rarity > maxRarity || keep.has(item.uid)) return true;
      dust += salvageDust(item, this.cfg);
      count++;
      return false;
    });
    if (count > 0) {
      s.gearDust += dust;
      this.loadoutUpdated('salvage');
    }
    return { count, dust };
  }

  /** Upgrades a worn or packed item by +1 with Gear Dust. */
  upgradeItem(uid: number): boolean {
    const s = this.state;
    const item = s.inventory.find((i) => i.uid === uid) ?? SLOTS.map((slot) => s.equipped[slot]).find((i) => i?.uid === uid);
    if (!item) return false;
    const cost = upgradeCost(item, this.cfg);
    if (cost === null || s.gearDust < cost) return false;
    s.gearDust -= cost;
    applyUpgrade(item, this.cfg);
    this.loadoutUpdated('upgrade');
    return true;
  }

  setAutoSalvage(rule: AutoSalvage): void {
    const max = Math.max(0, Math.min(Math.floor(rule.maxRarity), 3));
    this.state.autoSalvage = { enabled: !!rule.enabled, maxRarity: max };
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'autoSalvage' });
  }

  /** Clears the "new" mark on one item, or on every item when `uid` is omitted. */
  markSeen(uid?: number): void {
    const s = this.state;
    let changed = false;
    for (const item of [...s.inventory, ...SLOTS.map((slot) => s.equipped[slot])]) {
      if (item?.fresh && (uid === undefined || item.uid === uid)) {
        delete item.fresh;
        changed = true;
      }
    }
    if (changed) this.events.emit('loadoutChanged', {});
  }

  /** Saves what is worn now into loadout `index`. */
  saveLoadout(index: number): boolean {
    const s = this.state;
    if (!Number.isInteger(index) || index < 0 || index >= s.loadouts.length) return false;
    const uids: Partial<Record<Slot, number>> = {};
    for (const slot of SLOTS) if (s.equipped[slot]) uids[slot] = s.equipped[slot]!.uid;
    s.loadouts[index] = { name: s.loadouts[index]?.name ?? `Loadout ${index + 1}`, uids };
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'loadout' });
    return true;
  }

  /** Puts on the gear saved in loadout `index`. Pieces no longer owned are skipped. Returns how many were swapped in. */
  equipLoadout(index: number): number {
    const loadout = this.state.loadouts[index];
    if (!loadout) return 0;
    let count = 0;
    for (const uid of Object.values(loadout.uids)) if (uid && this.equipItem(uid)) count++;
    return count;
  }

  clearLoadout(index: number): void {
    if (index < 0 || index >= this.state.loadouts.length) return;
    this.state.loadouts[index] = null;
    this.events.emit('loadoutChanged', {});
  }

  /** Wears the strongest owned piece of `setId` in each of the set's slots. Returns how many were swapped in. */
  equipSetPieces(setId: string): number {
    const def = SETS.find((set) => set.id === setId);
    if (!def) return 0;
    const s = this.state;
    let count = 0;
    for (const slot of def.slots) {
      if (s.equipped[slot]?.setId === setId) continue;
      const best = s.inventory
        .filter((item) => item.slot === slot && item.setId === setId)
        .sort((a, b) => itemScore(b) - itemScore(a))[0];
      if (best && this.equipItem(best.uid)) count++;
    }
    return count;
  }

  /** Claims Codex milestone `index` once enough entries are discovered: a chest's worth of keys of its tier. */
  claimCodexMilestone(index: number): boolean {
    const s = this.state;
    const milestone = this.cfg.gear.codexMilestones[index];
    if (!milestone || s.codexClaimed.includes(index)) return false;
    const { found, total } = codexProgress(s.codex);
    if (!codexMilestonesReached(found, total, this.cfg).includes(index)) return false;
    const chest = CHEST_TIERS[milestone.tier];
    if (!chest) return false;
    s.keys[milestone.tier] = (s.keys[milestone.tier] ?? 0) + chest.keysRequired;
    s.codexClaimed.push(index);
    this.events.emit('keyFound', { tier: milestone.tier, total: s.keys[milestone.tier] });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'codex' });
    return true;
  }

  /** Starts an ability if it has been bought, is off cooldown and is affordable. */
  useAbility(id: string): boolean {
    const def = getAbilityDef(id);
    const s = this.state;
    if (!def) return false;
    if (this.rules.abilitiesAllowed && !this.rules.abilitiesAllowed()) return false;
    const runtime: AbilityRuntime = s.abilities[id] ?? { level: 0, cooldown: 0, active: 0 };
    if (runtime.level < 1) return false;
    const stats = abilityStatsAt(def, runtime.level, this.cfg);
    const k = this.rules.abilityCost?.(id) ?? { mana: 1, cooldown: 1 };
    const manaCost = stats.manaCost * k.mana;
    if (runtime.cooldown > 0 || runtime.active > 0 || s.mana < manaCost) return false;
    s.mana -= manaCost;
    runtime.cooldown = stats.cooldownSeconds * k.cooldown;
    runtime.active = stats.durationSeconds * (1 + this.derive().bonuses.abilityDuration);
    s.abilities[id] = runtime;
    this.abilityPulses[id] = 0;
    s.stats.abilitiesUsed++;
    this.invalidate();
    this.rules.onAbilityUsed?.(id);
    this.events.emit('abilityUsed', { abilityId: id });
    this.events.emit('loadoutChanged', {});
    return true;
  }

  /** Where an ability stands: its level, what the next level costs and whether it can be bought right now. */
  quoteAbility(id: string): { level: number; nextLevel: number; cost: Decimal; unlocked: boolean; maxed: boolean; affordable: boolean } | null {
    const def = getAbilityDef(id);
    if (!def) return null;
    const s = this.state;
    const level = s.abilities[id]?.level ?? 0;
    const maxed = level >= this.cfg.abilities.maxLevel;
    const nextLevel = Math.min(level + 1, this.cfg.abilities.maxLevel);
    const cost = abilityLevelCost(def, nextLevel, this.cfg);
    const unlocked = isAbilityUnlocked(id, s.guardianLevel);
    return { level, nextLevel, cost, unlocked, maxed, affordable: unlocked && !maxed && s.gold.gte(cost) };
  }

  /** Learns an ability, or raises it one level. Costs gold; learning needs the Guardian level that unlocks it. */
  buyAbility(id: string): boolean {
    const quote = this.quoteAbility(id);
    if (!quote || !quote.affordable) return false;
    const s = this.state;
    const runtime: AbilityRuntime = s.abilities[id] ?? { level: 0, cooldown: 0, active: 0 };
    s.gold = s.gold.sub(quote.cost);
    runtime.level = quote.nextLevel;
    s.abilities[id] = runtime;
    this.recordQuest('upgrades', 1);
    this.invalidate();
    this.events.emit('abilityLevelled', { abilityId: id, level: runtime.level });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'ability' });
    return true;
  }

  private loadoutUpdated(reason: string): void {
    this.invalidate();
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason });
  }

  private spawnNext(): void {
    const s = this.state;
    s.monster = null;
    if (s.raid) {
      this.spawnRaidBoss();
      return;
    }
    if (s.tower) {
      if (s.tower.finished) this.endTower('cleared');
      else this.spawnTowerFloor();
      return;
    }
    if (!s.bossFailed && this.bossReady) {
      this.spawnBoss();
      return;
    }
    if (s.bossFailed && s.settings.autoBoss && this.bossReady && s.farmKillsSinceFail >= this.cfg.stage.autoBossRetryKills) {
      s.bossFailed = false;
      s.farmKillsSinceFail = 0;
      this.spawnBoss();
      return;
    }
    this.spawnRegular(this.cfg.stage.spawnSeconds);
  }

  /** The main-run stage a Tower floor matches for health and gold. */
  towerFloorStage(mode: TowerMode, floor: number): number {
    const tw = this.cfg.tower;
    return Math.max(1, Math.round(tw.stageBase[mode] + (floor - 1) * tw.stagePerFloor[mode]));
  }

  towerFloorHp(mode: TowerMode, floor: number): Decimal {
    const def = towerFloorDef(mode, floor);
    if (def.finale) return this.towerFloorHp(mode, TOWER_FLOORS - 1).mul(TOWER_FINALES[mode].hpMultiplier).ceil().max(1);
    let hp = monsterHp(this.towerFloorStage(mode, floor), this.cfg);
    if (def.boss) hp = hp.mul(this.cfg.monster.bossHpMultiplier);
    return hp.ceil().max(1);
  }

  towerFloorSeconds(mode: TowerMode, floor: number): number {
    const def = towerFloorDef(mode, floor);
    if (def.finale) return TOWER_FINALES[mode].seconds;
    return def.boss ? this.cfg.tower.bossSeconds : this.cfg.tower.floorSeconds;
  }

  /** Realm Crystals paid the first time a floor is cleared, not counting the finale's extra. */
  towerFloorCrystals(mode: TowerMode, floor: number): number {
    if (towerFloorDef(mode, floor).milestone) return this.cfg.tower.milestoneCrystals[mode];
    return this.cfg.tower.crystalsPerFloor[mode];
  }

  /** The permanent all-damage bonus a mode currently grants. */
  towerDamageBonus(mode: TowerMode): number {
    return Math.min(TOWER_FLOORS, this.state.towers[mode].best) * this.cfg.tower.damagePerFloor[mode];
  }

  /** Why a mode cannot be climbed yet, or null when it is open. */
  towerLockReason(mode: TowerMode): string | null {
    const s = this.state;
    if (mode === 'hard') {
      return s.towers.normal.best >= TOWER_FLOORS ? null : `Clear floor ${TOWER_FLOORS} of the Normal Tower to open it.`;
    }
    if (mode === 'mythic') {
      const need = this.cfg.tower.mythicUnlockHardFloor;
      return s.towers.hard.best >= need ? null : `Clear floor ${need} of the Hard Tower to open it.`;
    }
    return s.highestStage >= this.cfg.tower.unlockStage ? null : `Reach stage ${this.cfg.tower.unlockStage} in your main run to open it.`;
  }

  /** The next floor to attempt in a mode: one past the best floor cleared, or the finale again once it has fallen. */
  towerNextFloor(mode: TowerMode): number {
    return Math.min(towerTopFloor(mode), this.state.towers[mode].best + 1);
  }

  canStartTower(mode: TowerMode): boolean {
    return !this.state.tower && !this.state.raid && TOWER_MODES.includes(mode) && this.towerLockReason(mode) === null;
  }

  /** Starts a climb on `floor`, which can be any floor up to the next uncleared one. */
  startTower(mode: TowerMode, floor?: number): boolean {
    if (!this.canStartTower(mode)) return false;
    const s = this.state;
    const top = this.towerNextFloor(mode);
    const start = Math.max(1, Math.min(top, Math.floor(floor ?? top)));
    s.tower = { mode, floor: start, startFloor: start, newFloors: 0, crystals: 0, finished: false, cleared: false };
    s.towers[mode].attempts++;
    this.restartRun();
    this.events.emit('towerStarted', { mode, floor: start });
    this.events.emit('checkpoint', { reason: 'towerStart' });
    return true;
  }

  leaveTower(): boolean {
    if (!this.state.tower) return false;
    this.endTower('left');
    return true;
  }

  private spawnTowerFloor(): void {
    const s = this.state;
    const tower = s.tower;
    if (!tower) return;
    if (tower.cleared) {
      tower.floor++;
      tower.cleared = false;
    }
    const { mode, floor } = tower;
    const def = towerFloorDef(mode, floor);
    const monsterDef = getMonsterDef(def.monsterId);
    const finale = def.finale ? TOWER_FINALES[mode] : null;
    const stage = this.towerFloorStage(mode, floor);
    const hp = this.towerFloorHp(mode, floor);
    const goldBase = monsterGold(stage, this.guardianStats.goldMultiplier, this.cfg).mul(def.boss ? this.cfg.gold.bossGoldMultiplier : 1);
    const spawnSeconds = def.boss ? this.cfg.stage.bossSpawnSeconds : this.cfg.stage.spawnSeconds;
    const monster: MonsterState = {
      uid: this.nextUid++,
      defId: monsterDef.id,
      name: finale ? finale.name : monsterDef.name,
      realmId: def.realmId,
      isBoss: def.boss,
      stage,
      maxHp: hp,
      hp,
      phase: 'spawning',
      phaseTimer: spawnSeconds,
      goldReward: goldBase.mul(this.cfg.tower.goldShare).ceil().max(1),
      rewarded: false,
      special: null,
      fleeTimer: 0,
      tower: { mode, floor, finale: def.finale },
      ascendant: def.finale,
      fight: finale?.fight ? createBossFight(finale.fight) : undefined,
    };
    s.monster = monster;
    const duration = this.towerFloorSeconds(mode, floor);
    s.boss = { active: true, timeLeft: duration, duration };
    this.events.emit('monsterSpawned', { monster });
    if (def.boss) this.events.emit('bossStarted', { monster, duration });
  }

  private killTowerMonster(m: MonsterState): void {
    const s = this.state;
    const tower = s.tower;
    const info = m.tower;
    if (!tower || !info) return;
    m.rewarded = true;
    m.phase = 'dying';
    m.phaseTimer = this.cfg.stage.deathSeconds;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    tower.cleared = true;

    const reward = m.goldReward.mul(this.derive().goldAbility);
    s.gold = s.gold.add(reward);
    s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(reward);
    s.stats.kills++;

    const record = s.towers[info.mode];
    const first = info.floor > record.best;
    let crystals = 0;
    if (first) {
      record.best = info.floor;
      tower.newFloors++;
      crystals += this.towerFloorCrystals(info.mode, info.floor);
      if (towerFloorDef(info.mode, info.floor).milestone && !info.finale) this.grantKey(this.cfg.tower.milestoneKeyMinTier[info.mode]);
      this.invalidate();
    }
    if (info.finale) {
      // Normal and Hard end at their finale; the Mythic climb carries on into its endless floors.
      if (info.mode !== 'mythic') tower.finished = true;
      if (record.clears === 0) crystals += this.payFinaleRewards(info.mode, info.floor);
      record.clears++;
    }
    tower.crystals += crystals;
    s.realmCrystals = s.realmCrystals.add(crystals);
    this.events.emit('monsterKilled', { monster: m, gold: reward });
    this.events.emit('towerFloorCleared', { mode: info.mode, floor: info.floor, first, crystals });
    this.events.emit('checkpoint', { reason: 'towerFloor' });
  }

  /** Pays a finale's first-clear rewards and returns the Realm Crystals it adds. */
  private payFinaleRewards(mode: TowerMode, floor: number): number {
    const s = this.state;
    const rewards = TOWER_FINALES[mode].rewards;
    for (let i = 0; i < rewards.keys; i++) this.grantKey(this.cfg.keys.guardianMinTier);
    if (rewards.artifact) {
      const rarity = RARITY_INDEX.get(rewards.artifact.rarity);
      const item = createItem({ uid: s.nextItemUid++, stage: this.towerFloorStage(mode, floor), baseId: rewards.artifact.baseId, rarity }, this.rng);
      item.locked = true;
      this.addToPack(item);
      this.events.emit('loadoutChanged', {});
    }
    if (rewards.title && !s.titles.includes(rewards.title)) {
      s.titles.push(rewards.title);
      this.events.emit('titleEarned', { id: rewards.title });
    }
    for (const id of rewards.cosmetics) {
      const def = getExclusiveCosmetic(id);
      if (!def) continue;
      s.cosmetics.exclusive ??= [];
      if (s.cosmetics.exclusive.includes(id)) continue;
      s.cosmetics.exclusive.push(id);
      if (!s.cosmetics[def.kind]) s.cosmetics[def.kind] = id;
      this.events.emit('cosmeticEarned', { id });
    }
    return rewards.crystals;
  }

  private failTower(): void {
    const s = this.state;
    const m = s.monster;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    if (m) this.events.emit('monsterDespawned', { monster: m, reason: 'bossTimeout' });
    s.monster = null;
    this.endTower('defeated');
  }

  private endTower(reason: TowerResult['reason']): void {
    const s = this.state;
    const tower = s.tower;
    if (!tower) return;
    s.tower = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    const result: TowerResult = { mode: tower.mode, floor: tower.floor, newFloors: tower.newFloors, crystals: tower.crystals, reason };
    s.lastTower = result;
    this.restartRun();
    this.events.emit('towerEnded', result);
    this.events.emit('checkpoint', { reason: 'towerEnd' });
  }

  // ------------------------------------------------------------------ Guild Raids

  /**
   * Damage worth 100 Raid Points: what the player's companions and steady tapping
   * (`behindTapsPerSecond` taps a second) deal over one attempt. Scoring against the player's own strength keeps
   * every member's attempts worth about the same, new or veteran.
   */
  raidPointUnit(): Decimal {
    const d = this.derive();
    const perSecond = d.companionDps.add(d.guardian.tapDamage.mul(this.cfg.companions.behindTapsPerSecond));
    return Decimal.max(1, perSecond.mul(this.cfg.raid.attemptSeconds).div(100));
  }

  /** Starts a raid attempt against `bossId` on `tier`. `attemptId` is the server's id, or null for practice. */
  startRaid(bossId: string, tier: number, attemptId: string | null): boolean {
    const s = this.state;
    if (s.raid || s.tower || !(getRaidBoss(bossId) ?? getWorldBoss(bossId))) return false;
    s.raid = { bossId, tier: Math.max(1, Math.floor(tier)), attemptId, refHp: this.raidPointUnit(), damage: ZERO, killed: false };
    this.restartRun();
    this.events.emit('raidStarted', { bossId, tier: s.raid.tier });
    return true;
  }

  /** Ends the attempt now; the damage dealt so far still counts. */
  leaveRaid(): boolean {
    if (!this.state.raid) return false;
    this.endRaid(false);
    return true;
  }

  private spawnRaidBoss(): void {
    const s = this.state;
    const raid = s.raid!;
    const def = (getRaidBoss(raid.bossId) ?? getWorldBoss(raid.bossId))!;
    const monsterDef = getMonsterDef(def.monsterId);
    const hp = raid.refHp.mul(100).mul(this.cfg.raid.hpMultiplier).ceil();
    const monster: MonsterState = {
      uid: this.nextUid++,
      defId: monsterDef.id,
      name: def.name,
      realmId: def.realmId,
      isBoss: true,
      stage: Math.max(1, s.highestStage),
      maxHp: hp,
      hp,
      phase: 'spawning',
      phaseTimer: this.cfg.stage.bossSpawnSeconds,
      goldReward: ZERO,
      rewarded: false,
      special: null,
      fleeTimer: 0,
      raid: { bossId: raid.bossId, tier: raid.tier },
      ascendant: false,
      fight: createBossFight(def.fight),
    };
    s.monster = monster;
    const duration = this.cfg.raid.attemptSeconds;
    s.boss = { active: true, timeLeft: duration, duration };
    this.events.emit('monsterSpawned', { monster });
    this.events.emit('bossStarted', { monster, duration });
  }

  /**
   * Raid Points for a finished attempt. `damage / unit` is the damage dealt against what 30 seconds of steady
   * tapping (6 a second) plus the companions should deal: 1 for that steady attempt. Crits, abilities and the
   * skill tree can push it to thousands or millions, so it counts on a log scale: 1 scores 100, 10 about 200,
   * 1,000 about 400. Fast tapping and a strong build still score more, but nobody carries a guild alone.
   */
  raidPoints(damage: Decimal, unit: Decimal, killed: boolean, secondsLeft: number): number {
    const cfg = this.cfg.raid;
    const ratio = unit.gt(0) ? damage.div(unit).div(100) : new Decimal(0);
    const base = ratio.gt(0) ? 100 * ratio.mul(9).add(1).log10().toNumber() : 0;
    const bonus = killed ? Math.max(0, secondsLeft) * cfg.killBonusPerSecond : 0;
    return Math.max(0, Math.min(cfg.maxPoints, Math.floor((Number.isFinite(base) ? base : cfg.maxPoints) + bonus)));
  }

  private endRaid(killed: boolean): void {
    const s = this.state;
    const raid = s.raid;
    if (!raid) return;
    const cfg = this.cfg.raid;
    const secondsLeft = s.boss.active ? s.boss.timeLeft : 0;
    raid.killed = killed;
    const points = this.raidPoints(raid.damage, raid.refHp, killed, secondsLeft);
    // World Boss attempts (ids "wb:...") score for the world, not for the guild: no Raid Medals.
    const guild = !!raid.attemptId && !raid.attemptId.startsWith('wb:');
    const medals = guild ? Math.min(cfg.medalsMaxPerAttempt, Math.floor(points / cfg.pointsPerMedal)) : 0;
    const p = s.raidProgress;
    if (guild) {
      p.medals += medals;
      p.attempts++;
      p.bestPoints = Math.max(p.bestPoints, points);
    }
    const result: RaidResult = { bossId: raid.bossId, tier: raid.tier, attemptId: raid.attemptId, points, medals, killed, secondsLeft };
    s.lastRaid = result;
    s.raid = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    if (!killed) {
      const m = s.monster;
      if (m) this.events.emit('monsterDespawned', { monster: m, reason: 'bossTimeout' });
      this.restartRun();
    }
    this.events.emit('raidEnded', result);
    this.events.emit('checkpoint', { reason: 'raid' });
  }

  /**
   * Pays the tier rewards for `week` up to `clearedTiers` that this save has not been paid yet (for players who
   * attacked that week; the server says how many tiers their guild cleared). Returns how many tiers were paid.
   */
  payRaidTiers(week: string, clearedTiers: number): number {
    const s = this.state;
    const p = s.raidProgress;
    const cfg = this.cfg.raid;
    const from = p.paidTiers[week] ?? 0;
    const to = Math.max(0, Math.min(100, Math.floor(clearedTiers)));
    if (to <= from) return 0;
    for (let tier = from + 1; tier <= to; tier++) {
      s.realmCrystals = s.realmCrystals.add(cfg.tierCrystals * tier);
      p.medals += cfg.tierMedals * tier;
      this.grantKey(raidTierKeyTier(tier));
      this.addEssence(this.cfg.essence.raidTier * tier);
    }
    p.paidTiers[week] = to;
    const weeks = Object.keys(p.paidTiers).sort();
    for (const old of weeks.slice(0, Math.max(0, weeks.length - 8))) delete p.paidTiers[old];
    this.events.emit('checkpoint', { reason: 'raid' });
    return to - from;
  }

  /**
   * Pays World Boss tiers the world cleared on `weekend` that this save has not been paid yet (the server only says
   * so for players who attacked that weekend). Returns the tiers paid.
   */
  payWorldBossTiers(weekend: string, clearedTiers: number): number {
    const s = this.state;
    const from = s.worldBossPaid[weekend] ?? 0;
    const to = Math.max(0, Math.min(100, Math.floor(clearedTiers)));
    if (to <= from) return 0;
    for (let tier = from + 1; tier <= to; tier++) {
      const r = worldBossTierReward(tier, this.cfg);
      s.realmCrystals = s.realmCrystals.add(r.crystals);
      for (let i = 0; i < r.keys; i++) this.grantKey(r.keyMinTier);
    }
    s.worldBossPaid[weekend] = to;
    const keys = Object.keys(s.worldBossPaid).sort();
    for (const old of keys.slice(0, Math.max(0, keys.length - 6))) delete s.worldBossPaid[old];
    this.events.emit('checkpoint', { reason: 'worldBoss' });
    return to - from;
  }

  /** Why a Raid Shop item cannot be bought, or null if it can. */
  raidShopLockReason(id: string): string | null {
    const item = RAID_SHOP.find((i) => i.id === id);
    if (!item) return 'Unknown item';
    const p = this.state.raidProgress;
    if (item.once && p.bought.includes(id)) return 'Owned';
    if (p.medals < item.cost) return `Needs ${item.cost - p.medals} more Raid Medals`;
    return null;
  }

  buyRaidItem(id: string): boolean {
    if (this.raidShopLockReason(id) !== null) return false;
    const item = RAID_SHOP.find((i) => i.id === id)!;
    const s = this.state;
    const p = s.raidProgress;
    p.medals -= item.cost;
    if (item.once) p.bought.push(id);
    const r = item.reward;
    switch (r.kind) {
      case 'keys':
        for (let i = 0; i < r.count; i++) {
          const tier = Math.max(0, Math.min(s.keys.length - 1, r.tier));
          s.keys[tier] = (s.keys[tier] ?? 0) + 1;
          this.events.emit('keyFound', { tier, total: s.keys[tier] });
        }
        break;
      case 'crystals':
        s.realmCrystals = s.realmCrystals.add(r.amount);
        break;
      case 'title':
        if (!s.titles.includes(r.id)) {
          s.titles.push(r.id);
          this.events.emit('titleEarned', { id: r.id });
        }
        break;
      case 'cosmetic': {
        const def = getExclusiveCosmetic(r.id);
        if (!def) break;
        s.cosmetics.exclusive ??= [];
        if (!s.cosmetics.exclusive.includes(r.id)) {
          s.cosmetics.exclusive.push(r.id);
          if (!s.cosmetics[def.kind]) s.cosmetics[def.kind] = r.id;
          this.events.emit('cosmeticEarned', { id: r.id });
          this.events.emit('loadoutChanged', {});
        }
        break;
      }
    }
    this.events.emit('checkpoint', { reason: 'raid' });
    return true;
  }

  /** Last resort after an unexpected error: drops the live fight and starts a fresh monster for the same stage. */
  recoverCombat(): void {
    this.restartRun();
  }

  /** Clears live combat state after a Tower climb starts or ends and spawns the next monster. */
  private restartRun(): void {
    const s = this.state;
    s.monster = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    this.companionTimers = {};
    this.allyQueue = ZERO;
    this.abilityPulses = {};
    this.invalidate();
    this.spawnNext();
    this.events.emit('loadoutChanged', {});
  }

  buySlashTrail(id: string): boolean {
    const s = this.state;
    const def = getSlashTrail(id);
    if (!def || def.reward || s.cosmetics.owned.includes(id)) return false;
    if (def.season && activeSeason(this.clock())?.id !== def.season) return false;
    if (s.realmCrystals.lt(def.cost)) return false;
    s.realmCrystals = s.realmCrystals.sub(def.cost);
    s.cosmetics.owned.push(id);
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return true;
  }

  /** Why a Realm Exchange offer cannot be bought right now, or null if it can. */
  crystalOfferLockReason(id: string): string | null {
    const def = getCrystalOffer(id);
    if (!def) return 'Unknown offer.';
    if (this.state.realmCrystals.lt(def.cost)) return 'Not enough Realm Crystals.';
    if (def.kind === 'stageSkip') {
      if (this.state.tower) return 'Leave the Tower first.';
      const m = this.state.monster;
      if (m?.isBoss && m.phase !== 'dying') return 'Finish or retreat from the boss first.';
    }
    if (def.kind === 'loot') {
      const room = this.cfg.equipment.inventoryCap - this.state.inventory.length;
      if (room < (def.lootCount ?? 1)) return 'Inventory is full.';
    }
    if (def.kind === 'arcadeEnergy' && this.state.arcade.energy >= this.cfg.arcade.maxEnergy) return 'Arcade energy is already full.';
    if (def.kind === 'mana' && this.state.mana >= this.derive().maxMana) return 'Mana is already full.';
    return null;
  }

  buyCrystalOffer(id: string): boolean {
    const def = getCrystalOffer(id);
    if (!def || this.crystalOfferLockReason(id)) return false;
    const s = this.state;
    s.realmCrystals = s.realmCrystals.sub(def.cost);
    this.applyCrystalOffer(def);
    this.events.emit('crystalPurchased', { offerId: def.id, cost: def.cost });
    this.events.emit('checkpoint', { reason: 'crystalShop' });
    return true;
  }

  /** Why a Relic Vault pack cannot be bought right now, or null if it can. */
  vaultPackLockReason(spins: VaultSpinCount): string | null {
    const pack = getVaultPack(spins);
    if (!pack) return 'Unknown pack.';
    if (this.state.vaultSigils < pack.cost) return 'Not enough Vault Sigils.';
    return null;
  }

  /**
   * Spends Vault Sigils for a Relic Vault pack: each spin wins a Vault Guardian, its rarity rolled first. A Guardian
   * already owned pays back some sigils instead. Looks only: no combat power.
   */
  buyVaultSpins(spins: VaultSpinCount): VaultDrop[] | null {
    const pack = getVaultPack(spins);
    if (!pack || this.vaultPackLockReason(spins)) return null;
    const s = this.state;
    s.vaultSigils -= pack.cost;
    const drops: VaultDrop[] = [];
    for (let i = 0; i < pack.spins; i++) drops.push(this.vaultSpin());
    this.invalidate();
    this.events.emit('vaultOpened', { spins: pack.spins, cost: pack.cost, drops });
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'vault' });
    return drops;
  }

  /** Spins until the guaranteed Eternal-or-better prize (1 means the next spin is guaranteed). */
  vaultSpinsToGuarantee(): number {
    return Math.max(1, this.cfg.guardians.vaultPityEvery - this.state.vaultPity);
  }

  /** One spin: roll a rarity (forced to Eternal or better on the guaranteed spin), then one prize of it, equally likely. */
  private vaultSpin(): VaultDrop {
    const s = this.state;
    const guaranteed = s.vaultPity >= this.cfg.guardians.vaultPityEvery - 1;
    let rolled = rollVaultRarity(this.rng);
    if (guaranteed && !isTopVaultRarity(rolled)) {
      const e = VAULT_RARITY_PULL_WEIGHTS.eternal;
      const a = VAULT_RARITY_PULL_WEIGHTS.absolute;
      rolled = this.rng() * (e + a) < a ? 'absolute' : 'eternal';
    }
    const pool = vaultPrizePool(rolled);
    const prize = pool.prizes[Math.floor(this.rng() * pool.prizes.length) % pool.prizes.length]!;
    s.vaultPity = isTopVaultRarity(pool.rarity) ? 0 : s.vaultPity + 1;
    const owned = ownedVaultPrizes(s.cosmetics).has(prize.id);
    const refund = owned ? this.cfg.guardians.vaultDuplicateSigils : 0;
    if (owned) s.vaultSigils += refund;
    else if (prize.kind === 'guardian') (s.cosmetics.guardians ??= []).push(prize.id);
    else if (prize.kind === 'trail') s.cosmetics.owned.push(prize.id);
    else (s.cosmetics.exclusive ??= []).push(prize.id);
    // A duplicate Vault Guardian also raises that Guardian's stars.
    if (owned && prize.kind === 'guardian') {
      const entry = (s.guardianStars[prize.id] ??= { kills: 0, dups: 0 });
      entry.dups = Math.min(this.cfg.guardianStars.max, entry.dups + 1);
    }
    return { kind: prize.kind, id: prize.id, rarity: RARITY_INDEX.get(pool.rarity) ?? 0, duplicate: owned, refund, name: prize.name, guaranteed };
  }

  /** Completed Vault sets and the all-damage bonus they give (capped). */
  vaultSetBonus(): { sets: number; bonus: number } {
    const sets = completedVaultSets(ownedVaultPrizes(this.state.cosmetics)).length;
    const g = this.cfg.guardians;
    return { sets, bonus: Math.min(g.vaultSetBonusCap, sets * g.vaultSetBonus) };
  }

  /** What the Guardian unlocks are measured against. */
  guardianProgress(): GuardianProgress {
    const s = this.state;
    return {
      starter: s.cosmetics.starter,
      highestStage: s.highestStage,
      rebirths: s.rebirths,
      bossesDefeated: s.stats.bossesDefeated,
      towerClears: Object.fromEntries(TOWER_MODES.map((m) => [m, s.towers[m].clears])),
      vault: s.cosmetics.guardians ?? [],
      towerBest: Object.fromEntries(TOWER_MODES.map((m) => [m, s.towers[m].best])),
      arenaBest: s.arena.best,
      riftBest: s.riftProfile.bestStage,
      riftWins: s.riftProfile.wins,
      riftHeat: s.riftProfile.heatBest,
      seals: s.corruptionSeals.length,
      bestiaryBronze: BESTIARY_ENTRIES.filter((e) => bestiaryRank(e, s.bestiary[e.id]?.kills ?? 0, this.cfg) >= 2).length,
    };
  }

  ownsGuardian(id: string): boolean {
    const def = getCharacter(id);
    return !!def && ownsGuardian(def, this.guardianProgress());
  }

  ownedGuardians(): CharacterDef[] {
    const p = this.guardianProgress();
    return CHARACTERS.filter((c) => ownsGuardian(c, p));
  }

  /** Guardian collection milestones with whether each can be claimed now. */
  guardianMilestoneStatus(): (GuardianMilestone & { claimed: boolean; ready: boolean })[] {
    return guardianMilestones(this.cfg).map((m) => {
      const claimed = this.state.guardianMilestones.includes(m.count);
      return { ...m, claimed, ready: !claimed && this.guardianMilestoneReached(m) };
    });
  }

  /** Whether the collection asked for by a milestone is owned: a count, or every free / every Vault Guardian. */
  private guardianMilestoneReached(m: GuardianMilestone): boolean {
    const owned = this.ownedGuardians();
    if (!m.need) return owned.length >= m.count;
    const ids = new Set(owned.map((c) => c.id));
    const group = CHARACTERS.filter((c) => (m.need === 'vault') === (c.unlock.kind === 'vault'));
    return group.length > 0 && group.every((c) => ids.has(c.id));
  }

  /** Claims a reached collection milestone: crystals, and any title or border. Returns the crystals, or null. */
  claimGuardianMilestone(count: number): number | null {
    const s = this.state;
    const m = guardianMilestones(this.cfg).find((x) => x.count === count);
    if (!m || s.guardianMilestones.includes(count) || !this.guardianMilestoneReached(m)) return null;
    s.guardianMilestones.push(count);
    s.realmCrystals = s.realmCrystals.add(m.crystals);
    if (m.title && !s.titles.includes(m.title)) {
      s.titles.push(m.title);
      this.events.emit('titleEarned', { id: m.title });
    }
    const def = m.cosmetic ? getExclusiveCosmetic(m.cosmetic) : undefined;
    if (def && !(s.cosmetics.exclusive ?? []).includes(def.id)) {
      s.cosmetics.exclusive ??= [];
      s.cosmetics.exclusive.push(def.id);
      if (!s.cosmetics[def.kind]) s.cosmetics[def.kind] = def.id;
      this.events.emit('cosmeticEarned', { id: def.id });
    }
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return m.crystals;
  }

  /** Day one: pick one of the three starters. Only once. */
  chooseStarter(id: string): boolean {
    const s = this.state;
    const def = getCharacter(id);
    if (!def || def.unlock.kind !== 'starter' || s.cosmetics.starter) return false;
    s.cosmetics.starter = def.id;
    s.cosmetics.character = def.id;
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return true;
  }

  private applyCrystalOffer(def: CrystalOfferDef): void {
    const s = this.state;
    switch (def.kind) {
      case 'arcadeEnergy':
        s.arcade.energy = this.cfg.arcade.maxEnergy;
        break;
      case 'mana':
        s.mana = this.derive().maxMana;
        break;
      case 'keys': {
        const tier = def.keyTier ?? 0;
        const count = def.keyCount ?? 1;
        s.keys[tier] = (s.keys[tier] ?? 0) + count;
        this.events.emit('keyFound', { tier, total: s.keys[tier] });
        break;
      }
      case 'loot': {
        const tier = def.lootTier ?? 0;
        const count = def.lootCount ?? 1;
        const chest = CHEST_TIERS[tier];
        if (!chest) break;
        const items: Item[] = [];
        const itemStage = Math.max(1, s.highestStage);
        this.makeRoom(count);
        for (let i = 0; i < count; i++) {
          if (s.inventory.length >= this.cfg.equipment.inventoryCap) break;
          const item = createItem({ uid: s.nextItemUid++, stage: itemStage, rarity: this.rollChestWithPity(tier) }, this.rng);
          this.addToPack(item);
          items.push(item);
          s.stats.chestsOpened++;
        }
        if (items.length) {
          this.events.emit('chestOpened', { tier, items });
          this.events.emit('loadoutChanged', {});
        }
        break;
      }
      case 'stageSkip': {
        const steps = Math.max(1, def.stages ?? 1);
        const m = s.monster;
        if (m && m.phase !== 'dying') {
          this.events.emit('monsterDespawned', { monster: m, reason: 'replaced' });
          s.monster = null;
        }
        for (let i = 0; i < steps; i++) this.advanceStage();
        if (!s.monster) this.spawnNext();
        break;
      }
    }
  }

  /** Plays as an owned Guardian. */
  chooseCharacter(id: string): boolean {
    const s = this.state;
    const def = getCharacter(id);
    if (!def || !this.ownsGuardian(def.id) || s.cosmetics.character === def.id) return false;
    s.cosmetics.character = def.id;
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return true;
  }

  equipSlashTrail(id: string): boolean {
    const s = this.state;
    if (!getSlashTrail(id) || !s.cosmetics.owned.includes(id)) return false;
    s.cosmetics.equippedTrail = id;
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return true;
  }

  /** Wears an exclusive cosmetic in its slot. Only cosmetics earned from a finale can be worn. */
  equipExclusiveCosmetic(id: string): boolean {
    const s = this.state;
    const def = getExclusiveCosmetic(id);
    if (!def || !s.cosmetics.exclusive?.includes(id)) return false;
    s.cosmetics[def.kind] = id;
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return true;
  }

  unequipExclusiveCosmetic(kind: ExclusiveCosmeticKind): boolean {
    const s = this.state;
    if (!s.cosmetics[kind]) return false;
    delete s.cosmetics[kind];
    this.events.emit('loadoutChanged', {});
    this.events.emit('checkpoint', { reason: 'cosmetic' });
    return true;
  }

  private rollSpecial(): SpecialKind | null {
    const multiplier = activeSeason(this.clock())?.specialChanceMultiplier ?? 1;
    if (this.rng() < this.cfg.specials.mimicChestChance * multiplier) return 'mimicChest';
    if (this.rng() >= this.cfg.specials.spawnChance * multiplier) return null;
    return RANDOM_SPECIAL_KINDS[Math.floor(this.rng() * RANDOM_SPECIAL_KINDS.length) % RANDOM_SPECIAL_KINDS.length];
  }

  private spawnRegular(spawnSeconds: number): void {
    const s = this.state;
    const realm = this.realm;
    let pool = realm.monsters;
    if (pool.length > 1 && this.lastRegularId) pool = pool.filter((id) => id !== this.lastRegularId);
    const defId = pool[Math.floor(this.rng() * pool.length) % pool.length];
    this.lastRegularId = defId;
    let def = getMonsterDef(defId);
    const special = this.rollSpecial();
    const season = special ? null : this.seasonEvent;
    const seasonal = !!season && season.event.monsters.length > 0 && this.seasonMonsterWait === 0 && this.rng() < this.cfg.season.monsterChance;
    if (seasonal) this.seasonMonsterWait = this.cfg.season.monsterCooldownSeconds;
    if (seasonal) def = getMonsterDef(season.event.monsters[Math.floor(this.rng() * season.event.monsters.length) % season.event.monsters.length]);
    const blight = this.corruptionEnabled && !s.tower && !s.raid ? blightAt(s.stage, this.cfg) : null;
    const elite = !!blight?.elites && !special && !seasonal && this.rng() < this.cfg.corruption.eliteChance;
    const trait = this.flow && !special && !seasonal && !blight?.elites && !s.tower && !s.raid ? this.flow.rollElite(s.highestStage) : null;
    if (trait) this.tip('elite');
    const el = this.cfg.flow.elite;
    const baseHp = monsterHp(s.stage, this.cfg).mul((blight?.hp ?? 1) * (elite ? this.cfg.corruption.eliteHp : trait ? el.hp[trait] : 1));
    const hp = special ? baseHp.mul(this.cfg.specials.hpMultiplier) : baseHp;
    const goldReward = monsterGold(s.stage, this.guardianStats.goldMultiplier, this.cfg).mul((blight?.gold ?? 1) * (elite ? this.cfg.corruption.eliteGold : trait ? el.gold[trait] : 1));
    const monster: MonsterState = {
      uid: this.nextUid++,
      defId: def.id,
      name: special ? getSpecialDef(special)?.name ?? def.name : elite ? `Elite ${def.name}` : trait ? `${ELITE_TRAIT_INFO[trait].label} ${def.name}` : def.name,
      realmId: realm.id,
      isBoss: false,
      stage: s.stage,
      maxHp: hp,
      hp,
      phase: 'spawning',
      phaseTimer: spawnSeconds,
      goldReward: special === 'gildedMimic' ? goldReward.mul(this.cfg.specials.gildedGoldMultiplier) : special === 'mimicChest' ? goldReward.mul(this.cfg.specials.mimicChestGoldMultiplier) : goldReward,
      rewarded: false,
      special,
      fleeTimer: special ? this.cfg.specials.fleeSeconds : trait === 'swift' ? el.swiftFleeSeconds : 0,
      ...(seasonal ? { seasonal: 'monster' as const } : {}),
      ...(elite ? { elite: true, tint: ELITE_TINT } : trait ? { elite: true, trait, tint: ELITE_TRAIT_INFO[trait].tint } : {}),
    };
    this.rules.onSpawn?.(monster);
    s.monster = monster;
    this.events.emit('monsterSpawned', { monster });
  }

  /** Every tenth stage is the realm's own boss; the stages between are fought against a rotating realm champion. */
  private bossDefId(realm: RealmDef): string {
    const stage = this.state.stage;
    if (stage % this.cfg.stage.realmBossEvery === 0) return realm.boss;
    return realm.monsters[(stage + Math.floor(stage / 10)) % realm.monsters.length];
  }

  private spawnBoss(): void {
    const s = this.state;
    const realm = this.realm;
    const guardian = isRealmGuardianStage(s.stage, this.cfg);
    const season = guardian ? null : this.seasonEvent;
    const seasonal = !!season && this.seasonBossWait === 0 && this.rng() < this.cfg.season.bossChance;
    if (seasonal) this.seasonBossWait = this.cfg.season.bossCooldownSeconds;
    const def = getMonsterDef(seasonal ? season!.event.boss : this.bossDefId(realm));
    const blight = this.corruptionEnabled && !s.tower && !s.raid ? blightAt(s.stage, this.cfg) : null;
    const hp = bossHp(s.stage, this.cfg).mul((blight?.hp ?? 1) * (blight?.bossHp ?? 1));
    const monster: MonsterState = {
      uid: this.nextUid++,
      defId: def.id,
      name: guardian ? `${def.name} Ascendant` : def.isBoss ? def.name : `Elder ${def.name}`,
      realmId: realm.id,
      isBoss: true,
      stage: s.stage,
      maxHp: hp,
      hp,
      phase: 'spawning',
      phaseTimer: this.cfg.stage.bossSpawnSeconds,
      goldReward: bossGold(s.stage, this.guardianStats.goldMultiplier, this.cfg).mul(blight?.gold ?? 1),
      rewarded: false,
      special: null,
      fleeTimer: 0,
      ascendant: guardian,
      ...(seasonal ? { seasonal: 'boss' as const } : {}),
    };
    this.rules.onSpawn?.(monster);
    s.monster = monster;
    const duration =
      this.rules.bossSeconds?.(monster) ?? (guardian ? this.cfg.realmGuardian.timerSeconds : this.cfg.stage.bossTimerSeconds) * (blight?.bossTimer ?? 1);
    s.boss = { active: true, timeLeft: duration, duration };
    this.events.emit('monsterSpawned', { monster });
    this.events.emit('bossStarted', { monster, duration });
  }
}

/** Corrupted Elites glow ember-red over their usual art. */
const ELITE_TINT = 0xff9a8a;

/** A purchase quote worked out against gold ÷ k, with its cost scaled back up: prices × k. */
function scaleQuote(q: PurchaseQuote, k: number): PurchaseQuote {
  return { ...q, cost: q.cost.mul(k).ceil() };
}
