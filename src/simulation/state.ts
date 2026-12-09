import { BALANCE } from '../config/balance';
import { Decimal } from '../core/bignum';
import type { Notation } from '../core/format';
import type { Slot } from '../content/equipment';
import type { StatKey } from '../content/stats';
import type { SpecialKind } from '../content/specials';
import type { QuestPeriodId } from '../content/quests';
import type { TowerMode } from '../content/tower';
import type { ArcadeKind } from '../content/arcade';
import { CHEST_TIERS } from '../content/chests';
import type { TrialBoonId } from '../content/trialBoons';
import type { TrialKind } from '../content/trials';
import { DEFAULT_SLASH_TRAIL } from '../content/cosmetics';
import { DEFAULT_MUSIC_STYLE, DEFAULT_MUSIC_TRACK, type MusicStyleId, type MusicTrackId } from '../audio/musicStyles';
import { DEFAULT_TAP_SOUND, type TapSound } from '../audio/tapSounds';

export interface Settings {
  screenShake: boolean;
  reducedEffects: boolean;
  /** Realm backdrops move and companions follow their perches. Off draws one still image per realm. */
  animatedBackgrounds: boolean;
  damageNumbers: boolean;
  /** 0..1 */
  sfxVolume: number;
  /** 0..1 */
  musicVolume: number;
  notation: Notation;
  /** Style of the background music. */
  musicStyle: MusicStyleId;
  /** Which song plays: 'auto' follows the realm, or one song everywhere. */
  musicTrack: MusicTrackId;
  /** Sound played on each tap or hit. */
  tapSound: TapSound;
  autoBoss: boolean;
  /** Keep tapping for the player while a monster is alive. */
  autoTap: boolean;
  /** The chime that plays as each coin is collected. */
  coinSound: boolean;
}

export function defaultSettings(): Settings {
  return {
    screenShake: true,
    coinSound: true,
    reducedEffects: false,
    animatedBackgrounds: true,
    damageNumbers: true,
    sfxVolume: 0.7,
    musicVolume: 0.45,
    notation: 'letters',
    musicStyle: DEFAULT_MUSIC_STYLE,
    musicTrack: DEFAULT_MUSIC_TRACK,
    tapSound: DEFAULT_TAP_SOUND,
    autoBoss: true,
    autoTap: false,
  };
}

export interface ArcadeState {
  /** Plays banked. Fractional while the next one is still coming back. */
  energy: number;
  /** Best result per game, in whole percent. */
  best: Record<ArcadeKind, number>;
  plays: number;
}

export function emptyArcade(maxEnergy: number): ArcadeState {
  return { energy: maxEnergy, best: { orbs: 0, runes: 0, strike: 0, dash: 0 }, plays: 0 };
}

export type MonsterPhase = 'spawning' | 'alive' | 'dying';

export interface MonsterState {
  uid: number;
  defId: string;
  name: string;
  realmId: string;
  isBoss: boolean;
  stage: number;
  maxHp: Decimal;
  hp: Decimal;
  phase: MonsterPhase;
  /** Seconds left in the current spawning/dying phase. */
  phaseTimer: number;
  goldReward: Decimal;
  /** Set exactly once when the kill reward is paid out. */
  rewarded: boolean;
  /** Special encounters are regular monsters in disguise. Null for ordinary monsters and bosses. */
  special: SpecialKind | null;
  /** Seconds a special stays alive before it flees with no reward. */
  fleeTimer: number;
  /** Set for Tower floors, which are not part of the main stage run. */
  tower?: { mode: TowerMode; floor: number; finale: boolean };
  /** Drawn as an Ascendant: Realm Guardians and the Tower finales. */
  ascendant?: boolean;
  /** Live state of a finale's mechanics. Not saved: a fight never survives a reload. */
  fight?: BossFightState;
}

export type BarrierKind = 'crystal' | 'seal' | 'shadow';

/** Objects that stand between the player and the boss. Each takes whole hits and breaks one at a time. */
export interface Barrier {
  kind: BarrierKind;
  count: number;
  hitsEach: number;
  hits: number;
  /** Share of current mana each living barrier drains every `drainEvery` seconds. Zero for none. */
  drainShare: number;
  drainEvery: number;
  drainTimer: number;
}

export interface BossFightState {
  phase: number;
  castTimer: number;
  lastCast: string | null;
  wrathTimer: number;
  wrathMultiplier: number;
  judgmentTimer: number;
  judgmentMultiplier: number;
  realityTimer: number;
  realityMultiplier: number;
  prisonTimer: number;
  banishTimer: number;
  banishedCompanion: string | null;
  barrier: Barrier | null;
  shield: Decimal;
  shieldUsed: boolean;
  lastStand: boolean;
  rebirthUsed: boolean;
}

export interface BossState {
  active: boolean;
  timeLeft: number;
  duration: number;
}

export interface ItemStat {
  stat: StatKey;
  value: number;
}

/** A piece of equipment. Values are fractional bonuses (0.2 means +20%) fixed when the item is created. */
export interface Item {
  uid: number;
  baseId: string;
  slot: Slot;
  /** Index into RARITIES. */
  rarity: number;
  /** Stage the item was found at; scales its sell value. */
  level: number;
  primary: ItemStat;
  secondaries: ItemStat[];
  setId: string | null;
  locked: boolean;
}

export interface AbilityRuntime {
  /** 0 until the ability is bought, then 1 and up. Part of the run, so it resets with a Rebirth. */
  level: number;
  /** Seconds until the ability can be used again. */
  cooldown: number;
  /** Seconds the ability's effect remains active. */
  active: number;
}

/** Daily login reward progress. Kept through Rebirth. */
export interface DailyLogin {
  /** UTC day index (days since 1970-01-01) of the last claim, or -1 before the first. */
  lastDay: number;
  /** Consecutive days claimed, ending on `lastDay`. */
  streak: number;
}

export function emptyDailyLogin(): DailyLogin {
  return { lastDay: -1, streak: 0 };
}

export interface QuestPeriod {
  /** Period key (UTC day or week). Progress resets when the key changes. */
  key: string;
  progress: Record<string, number>;
  claimed: string[];
}

export function emptyTowerRecord(): TowerRecord {
  return { best: 0, clears: 0, attempts: 0 };
}

export interface TowerRecord {
  /** Highest floor cleared in this mode (0 when none). */
  best: number;
  /** Times the hundredth floor has been defeated. */
  clears: number;
  /** Climbs started in this mode. */
  attempts: number;
}

export interface TowerResult {
  mode: TowerMode;
  /** The floor the climb ended on. */
  floor: number;
  /** Floors cleared for the first time during this climb. */
  newFloors: number;
  crystals: number;
  reason: 'defeated' | 'left' | 'cleared';
}

export interface Cosmetics {
  owned: string[];
  equippedTrail: string;
  /** The Guardian the player plays as. Unset until they pick a starter. */
  character?: string;
  /** The starter Guardian picked on day one. */
  starter?: string;
  /** Guardians won from the Relic Vault. Others are earned by progress and never stored. */
  guardians?: string[];
  /** Companions the player chose to see on the battlefield. Unset means the strongest five. */
  shownCompanions?: string[];
  /** Exclusive cosmetics earned from finales. Never sold. */
  exclusive?: string[];
  /** Equipped exclusive cosmetics, by id. Each must be in `exclusive`. */
  guardianAura?: string;
  profileBorder?: string;
  weaponSkin?: string;
}

export interface Stats {
  taps: number;
  kills: number;
  bossesDefeated: number;
  bossesFailed: number;
  crits: number;
  totalGoldEarned: Decimal;
  playTimeSeconds: number;
  itemsFound: number;
  rareFinds: number;
  itemsCrafted: number;
  chestsOpened: number;
  companionStrikes: number;
  abilitiesUsed: number;
  offlineKills: number;
  legendaryFinds: number;
  specialsDefeated: number;
  questsCompleted: number;
}

/** Fields of the run that a trial replaces with a fresh run and restores when the trial ends. */
export type RunFields = Pick<
  GameState,
  | 'stage'
  | 'highestStage'
  | 'killsThisStage'
  | 'bossFailed'
  | 'farmKillsSinceFail'
  | 'gold'
  | 'guardianLevel'
  | 'companions'
  | 'mana'
  | 'inventory'
  | 'equipped'
  | 'abilities'
>;

export interface TrialRecord {
  /** Highest stage reached in this kind of trial. */
  best: number;
  /** Completed trials of this kind. */
  runs: number;
}

export interface TrialResult {
  kind: TrialKind;
  stage: number;
  crystals: number;
  sigils: number;
  reason: 'timeUp' | 'left';
  characterId: string;
}

/** A timed challenge run. Parked main-run fields are restored when it ends; the active trial is saved. */
export interface ActiveTrial {
  kind: TrialKind;
  /** Seconds left (derived from `endsAt` each tick). */
  timeLeft: number;
  duration: number;
  /** Wall-clock end time (ms since epoch). Counts down even while the game is closed. */
  endsAt: number;
  /** Highest stage reached so far in this trial. */
  bestStage: number;
  /** Guardian chosen for this trial. */
  characterId: string;
  /** Boons taken so far (ids may repeat). */
  boons: TrialBoonId[];
  /** Three boon ids waiting for a pick; null when none. Combat pauses while set. */
  pendingBoons: TrialBoonId[] | null;
  /** The main run's Guardian id, restored with `main` when the trial ends. */
  mainCharacter: string | undefined;
  /** The main run, restored when the trial ends. */
  main: RunFields;
}

/** A climb in progress. It is never saved: the main run is untouched, so a reload simply returns to it. */
export interface ActiveTower {
  mode: TowerMode;
  floor: number;
  /** Floor the climb began on. A Mythic climb from floor 1 counts for the weekly race. */
  startFloor: number;
  /** Floors cleared for the first time during this climb. */
  newFloors: number;
  crystals: number;
  /** Set when the hundredth floor has fallen; the climb ends once its monster has died. */
  finished: boolean;
  /** The current floor's monster has been defeated; the next spawn moves up a floor. */
  cleared: boolean;
}

/** Everything the simulation owns. Rendering and UI read from this, they never write to it. */
export interface GameState {
  stage: number;
  highestStage: number;
  /** Regular monsters defeated toward this stage's boss (capped at monstersPerStage). */
  killsThisStage: number;
  /** True after failing (or retreating from) the boss; the player farms until they challenge again. */
  bossFailed: boolean;
  farmKillsSinceFail: number;
  gold: Decimal;
  realmCrystals: Decimal;
  /**
   * Vault Sigils: the Relic Vault's own currency. Nothing in the game awards them yet; they are meant to come from
   * real-money purchases later, which are not built. Kept through Rebirth and the Tower.
   */
  vaultSigils: number;
  guardianLevel: number;
  /** Companion id → level. Present means recruited. */
  companions: Record<string, number>;
  mana: number;
  inventory: Item[];
  equipped: Partial<Record<Slot, Item>>;
  nextItemUid: number;
  fragments: Decimal;
  abilities: Record<string, AbilityRuntime>;
  /** Completed Rebirths. Each one adds permanent bonuses and skill points. */
  rebirths: number;
  /** Chest keys held, indexed by chest tier. Kept through Rebirth and the Tower. */
  keys: number[];
  /** Rebirth skill tree node id → level. Kept through every Rebirth. */
  paths: Record<string, number>;
  /** Skill points earned by Rebirths so far. Unspent points are this minus what the tree has cost. */
  skillPointsEarned: number;
  arcade: ArcadeState;
  /** Special encounter kinds that have been defeated at least once. */
  specialsSeen: SpecialKind[];
  /** Achievement ids whose reward has been claimed. Unlocking is derived from progress. */
  achievementsClaimed: string[];
  quests: Record<QuestPeriodId, QuestPeriod>;
  daily: DailyLogin;
  /** Set while a Tower climb is running. */
  tower: ActiveTower | null;
  towers: Record<TowerMode, TowerRecord>;
  lastTower: TowerResult | null;
  /** Set while a Realm or Void Trial is running. */
  trial: ActiveTrial | null;
  trials: Record<TrialKind, TrialRecord>;
  lastTrial: TrialResult | null;
  /** Titles earned from boss fights, by id. Kept across Rebirth. */
  titles: string[];
  cosmetics: Cosmetics;
  monster: MonsterState | null;
  boss: BossState;
  stats: Stats;
  settings: Settings;
  createdAt: number;
}

export function emptyStats(): Stats {
  return {
    taps: 0,
    kills: 0,
    bossesDefeated: 0,
    bossesFailed: 0,
    crits: 0,
    totalGoldEarned: new Decimal(0),
    playTimeSeconds: 0,
    itemsFound: 0,
    rareFinds: 0,
    itemsCrafted: 0,
    chestsOpened: 0,
    companionStrikes: 0,
    abilitiesUsed: 0,
    offlineKills: 0,
    legendaryFinds: 0,
    specialsDefeated: 0,
    questsCompleted: 0,
  };
}

export function emptyQuestPeriod(): QuestPeriod {
  return { key: '', progress: {}, claimed: [] };
}

export function createInitialState(now = Date.now()): GameState {
  return {
    stage: 1,
    highestStage: 1,
    killsThisStage: 0,
    bossFailed: false,
    farmKillsSinceFail: 0,
    gold: new Decimal(0),
    realmCrystals: new Decimal(0),
    vaultSigils: 0,
    guardianLevel: 1,
    companions: {},
    mana: 0,
    inventory: [],
    equipped: {},
    nextItemUid: 1,
    fragments: new Decimal(0),
    abilities: {},
    rebirths: 0,
    keys: CHEST_TIERS.map(() => 0),
    paths: {},
    skillPointsEarned: 0,
    arcade: emptyArcade(BALANCE.arcade.maxEnergy),
    specialsSeen: [],
    achievementsClaimed: [],
    quests: { daily: emptyQuestPeriod(), weekly: emptyQuestPeriod() },
    daily: emptyDailyLogin(),
    tower: null,
    towers: { normal: emptyTowerRecord(), hard: emptyTowerRecord(), mythic: emptyTowerRecord() },
    lastTower: null,
    trial: null,
    trials: { realm: { best: 0, runs: 0 }, void: { best: 0, runs: 0 } },
    lastTrial: null,
    titles: [],
    cosmetics: { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: DEFAULT_SLASH_TRAIL },
    monster: null,
    boss: { active: false, timeLeft: 0, duration: 0 },
    stats: emptyStats(),
    settings: defaultSettings(),
    createdAt: now,
  };
}
