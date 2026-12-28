import type { EliteTrait, FlowTipId } from '../content/battleFlow';
import type { FirstStepId, MenuPlaceId } from '../content/firstSteps';
import type { ArenaTeam } from '../content/arena';
import type { BestiaryRecord } from '../content/bestiary';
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
  /** iPhone reminders (offline gold full, daily reward ready...). Off until the player turns them on. */
  reminders: boolean;
}

export function defaultSettings(): Settings {
  return {
    screenShake: true,
    coinSound: true,
    reminders: false,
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
  /** Set on a Raid Boss during a raid attempt. */
  raid?: { bossId: string; tier: number };
  /** Drawn as an Ascendant: Realm Guardians and the Tower finales. */
  ascendant?: boolean;
  /** Set on a seasonal event monster or boss: it pays the season's currency when defeated. */
  seasonal?: 'monster' | 'boss';
  /** Live state of a finale's mechanics. Not saved: a fight never survives a reload. */
  fight?: BossFightState;
  /** Rift: tint over the stand-in art, the Rift Boss this is, or an Elite. */
  tint?: number;
  riftBoss?: string;
  elite?: boolean;
  /** An Elite of the main climb and what makes it different. */
  trait?: EliteTrait;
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
  /** Upgrade level (+N), bought with Gear Dust. Stats already include it. Missing means 0. */
  plus?: number;
  /** Found and not looked at yet. */
  fresh?: boolean;
}

/** Why a Rift run ended. */
export type RiftEndReason = 'timer' | 'boss' | 'abandoned' | 'won';

export interface RiftRunEnd {
  reason: RiftEndReason;
  stage: number;
  /** What ended it, for the summary (a Rift Boss's name, or "the collapse"). */
  cause: string;
  essence: number;
  crystals: number;
  bossesBeaten: number;
  /** Chest keys for the main game, by tier (wooden … celestial). */
  keys?: number[];
  /** Stage 100 was cleared (the run may have gone on into the Deep Rift). */
  won?: boolean;
  /** A Practice fight: no rewards, nothing recorded. */
  practice?: boolean;
  /** Heat the run was played at. */
  heat?: number;
}

/** An open choice pauses a Rift run until the player answers it. */
export type RiftChoice =
  | { kind: 'boon'; options: string[]; source: RiftBoonSource }
  | { kind: 'shop'; offers: { item: string; price: string; sold: boolean }[]; discount?: number }
  | { kind: 'doors'; doors: string[] }
  | { kind: 'event'; event: string }
  /** Stage 100 cleared: seal the Rift (end the run as a win) or go on into the Deep Rift. */
  | { kind: 'deep' };

export type RiftBoonSource = 'stage' | 'boss' | 'elite' | 'shrine' | 'start' | 'shop' | 'jackpot' | 'event' | 'flawless' | 'two' | 'legendary';

export const RIFT_QUEUED = ['boon-stage', 'boon-boss', 'boon-elite', 'boon-jackpot', 'boon-flawless', 'boon-two', 'boon-legendary', 'shop', 'doors', 'event', 'deep'] as const;
export type RiftQueued = (typeof RIFT_QUEUED)[number];

/** A Rift run in progress. Lives only in the Rift's own save. */
export interface RiftRunState {
  seed: number;
  guardian: string;
  /** Boon id → level held. */
  boons: Record<string, number>;
  /** Cursed Boons whose curse was cleansed (power kept). */
  cleansed: string[];
  banished: string[];
  rerolls: number;
  banishes: number;
  /** Seconds left before the stage collapses, and the stage's full time. */
  timer: number;
  timerMax: number;
  /** Seconds added to the next stage by a Time potion. */
  potion: number;
  choice: RiftChoice | null;
  /** Choices waiting after the open one (after a Rift Boss: Boon, shop, doors). */
  queue: RiftQueued[];
  /** The door chosen for the current ten-stage section. */
  door: string | null;
  sectionStart: number;
  /** One-use saves: Borrowed Time, Second Wind, Phoenix; Rewind once per stage. */
  used: string[];
  kills: number;
  bossesBeaten: number;
  /** Rift Bosses beaten for the first time ever in this run (each pays crystals to the main game). */
  firstKills: number;
  grades: Record<string, string>;
  essence: number;
  over: RiftRunEnd | null;
  startedAt: number;
  /** Seconds played in this run. */
  seconds: number;
  /** Practice: the Rift Boss being practised. No fail, no rewards, not saved. */
  practice?: string;
  /** Fusions found in this run. */
  fusions: string[];
  /** Run counters for Boons and events (Guardian levels bought, streak stacks and so on). */
  counters: Record<string, number>;
  /** Damage waiting to hit the next monster (Overkill, Cleave, Chain Tap), as a Decimal string. */
  carry: string;
  /** This stage is a Jackpot stage. */
  jackpot: boolean;
  /** Past stage 100. */
  deep: boolean;
  /** BUILD COMPLETE has been stamped. */
  built: boolean;
  /** Doors chosen, in order. */
  route: string[];
  /** Run seconds when each stage was reached (index = stage − 1), for the ghost. */
  splits: number[];
  /** What kind of run: a normal run (maybe with Heat and the weekly mutator), the Daily Rift or a challenge. */
  mode?: RiftRunMode;
  /** Heat modifier id → level. */
  heat?: Record<string, number>;
  challenge?: string;
  mutator?: string;
  /** The Daily Rift's UTC day. */
  day?: string;
}

export type RiftRunMode = 'normal' | 'daily' | 'challenge';

/** One of the player's best runs, kept in the Rift record. */
export interface RiftHistoryEntry {
  stage: number;
  guardian: string;
  boons: Record<string, number>;
  fusions: string[];
  grades: Record<string, string>;
  route: string[];
  reason: string;
  cause: string;
  seconds: number;
  at: number;
  mode?: RiftRunMode;
  heat?: number;
  challenge?: string;
}

/** The player's Rift record, kept in the main save. */
export interface RiftProfile {
  essence: number;
  essenceEarned: number;
  runs: number;
  wins: number;
  bestStage: number;
  /** Essence upgrade id → level. */
  upgrades: Record<string, number>;
  /** Rift Boss id → best grade, once beaten; met but unbeaten → ''. */
  bosses: Record<string, string>;
  /** Boon ids ever picked, for the codex later. */
  boonsSeen: string[];
  /** Fusions ever found. */
  fusions: string[];
  /** Rift Bosses whose Bestiary hint is unlocked (by losing to them). */
  hints: string[];
  /** Guardian id → mastery points (stages cleared in the Rift with it). */
  mastery: Record<string, number>;
  /** Best ten runs, best first. */
  history: RiftHistoryEntry[];
  /** The best run's seconds at each stage, for the ghost. */
  bestSplits: number[];
  /** Highest Heat at which stage 100 was cleared. */
  heatBest: number;
  /** Heat levels chosen last time. */
  heatPreset: Record<string, number>;
  /** Whether new runs use the weekly mutator. */
  mutatorOn: boolean;
  /** This week's best stage with the mutator. */
  weekly: { week: string; stage: number };
  /** Today's Daily Rift: one counted attempt (stage 0 while it is being played). */
  daily: { day: string; stage: number; done: boolean };
  /** Challenge id → best stage. */
  challenges: Record<string, number>;
  /** Boon codex sets already paid. */
  codexClaimed: string[];
}

export function emptyRiftProfile(): RiftProfile {
  return {
    essence: 0,
    essenceEarned: 0,
    runs: 0,
    wins: 0,
    bestStage: 0,
    upgrades: {},
    bosses: {},
    boonsSeen: [],
    fusions: [],
    hints: [],
    mastery: {},
    history: [],
    bestSplits: [],
    heatBest: 0,
    heatPreset: {},
    mutatorOn: false,
    weekly: { week: '', stage: 0 },
    daily: { day: '', stage: 0, done: false },
    challenges: {},
    codexClaimed: [],
  };
}

/** A saved set of worn gear: item uid per slot. */
export interface GearLoadout {
  name: string;
  uids: Partial<Record<Slot, number>>;
}

/** Salvage gear automatically when a chest would not fit in the pack. */
export interface AutoSalvage {
  enabled: boolean;
  /** Highest rarity index that may be salvaged automatically. */
  maxRarity: number;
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
  /** Best stage when the period began: fixes which quests are on the board, so it never changes mid-period. */
  stage: number;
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

export interface ArenaState {
  rating: number;
  best: number;
  tokens: number;
  wins: number;
  losses: number;
  streak: number;
  /** Companion ids picked for the Arena (the Guardian always leads). Empty: the three highest-level. */
  team: string[];
  /** Day key and fights started that day. */
  day: string;
  fights: number;
  /** Bumped after every fight, so the three offers change. */
  offerSeed: number;
  /** A fight started and not finished: a reload counts it as a loss. */
  pending: { difficulty: 'easy' | 'fair' | 'hard'; rating: number } | null;
  /** Shop purchases on `boughtDay`, by item id. */
  boughtDay: string;
  bought: Record<string, number>;
  /** The win against the highest-rated opponent, kept so it can be watched again. */
  bestWin: ArenaReplayRecord | null;
  /** The current season (UTC month), its best rating and fights. */
  season: string;
  seasonBest: number;
  seasonFights: number;
  /** The current ISO week, its best rating and fights. */
  week: string;
  weekBest: number;
  weekFights: number;
  /** Finished seasons, newest first (at most 12). */
  seasons: { id: string; best: number; league: string }[];
  /** The last season or week payout, shown once in the hall. */
  lastPayout: ArenaPayout | null;
  /** The latest fights, newest first (at most 20). */
  history: ArenaHistoryEntry[];
  /** Players saved as Arena friends, to challenge again (at most 30). */
  friends: ArenaFriend[];
}

export interface ArenaFriend {
  /** The friend's account id (their challenge code is its first 8 characters). */
  id: string;
  name: string;
  /** Last known rating and Guardian, refreshed when the Arena opens online. */
  rating: number;
  guardian: string;
  /** Epoch ms when added. */
  added: number;
}

export interface ArenaHistoryEntry {
  /** Epoch ms. */
  at: number;
  /** Ranked (from the offers) or a practice challenge. */
  kind: 'ranked' | 'challenge';
  opponent: string;
  /** The opponent's Guardian. */
  guardian: string;
  rating: number;
  won: boolean;
  /** Rating change (0 for challenges). */
  delta: number;
  difficulty: 'easy' | 'fair' | 'hard' | null;
  /** A real player's team rather than a bot. */
  player: boolean;
  /** The player's account id, for a rematch or to add them as a friend. */
  foeId?: string;
}

export interface ArenaPayout {
  kind: 'season' | 'week';
  id: string;
  league: string;
  tokens: number;
  title: string | null;
  cosmetic: string | null;
  /** The new season's starting rating (seasons only). */
  rating: number | null;
}

/** Everything needed to play an Arena fight back (see ArenaReplay). */
export interface ArenaReplayRecord {
  at: number;
  opponent: string;
  rating: number;
  seed: number;
  player: ArenaTeam;
  enemy: ArenaTeam;
  bot: { tapsPerSecond: number; reaction: number };
  inputs: number[];
}

export function createArenaState(): ArenaState {
  return { rating: 1000, best: 1000, tokens: 0, wins: 0, losses: 0, streak: 0, team: [], day: '', fights: 0, offerSeed: 1, pending: null, boughtDay: '', bought: {}, bestWin: null, season: '', seasonBest: 1000, seasonFights: 0, week: '', weekBest: 1000, weekFights: 0, seasons: [], lastPayout: null, history: [], friends: [] };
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
  /** A Relic Vault set weapon held by Guardians painted empty-handed. */
  heldWeapon?: string;
}

export interface PurchaseState {
  /** Apple transaction ids already paid into this save (newest last, capped), so a delivery is never paid twice. */
  applied: string[];
  /** Transaction ids refunded and taken back. */
  revoked: string[];
  /** The Supporter Pack is owned: +25% gold, double offline time, Founder title and border. */
  supporter: boolean;
  starter: boolean;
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
/** A raid attempt in progress (not saved: a reload ends it unscored). */
export interface RaidRun {
  bossId: string;
  tier: number;
  /** Server id of the attempt, or null in Practice. */
  attemptId: string | null;
  /** Boss health of the player's best stage: 100 Raid Points of damage. */
  refHp: Decimal;
  damage: Decimal;
  killed: boolean;
}

export interface RaidResult {
  bossId: string;
  tier: number;
  attemptId: string | null;
  points: number;
  medals: number;
  killed: boolean;
  /** Seconds left on the clock when it ended. */
  secondsLeft: number;
}

/** Raid progress kept in the save: medals, shop purchases and the last raid week seen. */
export interface RaidProgress {
  medals: number;
  /** Shop items bought once (cosmetics, titles). */
  bought: string[];
  /** Raid tiers already paid, by ISO week. Only the latest weeks are kept. */
  paidTiers: Record<string, number>;
  attempts: number;
  bestPoints: number;
}

export interface SeasonEventProgress {
  /** Season id this progress belongs to. */
  id: string;
  /** Currency earned this season (the track counts this; nothing spends it). */
  earned: number;
  /** Milestone indexes already claimed. */
  claimed: number[];
  /** Bonus gift boxes claimed after the last milestone. */
  bonusClaimed: number;
  /** UTC day (YYYY-MM-DD) the daily present was last opened. */
  presentDay: string;
  presentsOpened: number;
  monstersDefeated: number;
  bossesDefeated: number;
}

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
   * Vault Sigils: the Relic Vault's own currency, from gift codes and real-money purchases in the iPhone app
   * (`purchases`); nothing in play awards them. Kept through Rebirth and the Tower.
   */
  vaultSigils: number;
  /** Relic Vault spins since the last Eternal-or-better prize (the guarantee counter). */
  vaultPity: number;
  /** Real-money purchases this save has been paid for (iPhone app), by Apple transaction id. */
  purchases: PurchaseState;
  /** The 28-day login calendar: squares filled in the current calendar and calendars finished. */
  calendar: { filled: number; cycles: number };
  /** Guardian stars: monsters defeated with each Guardian, and Vault duplicates turned into stars. */
  guardianStars: Record<string, { kills: number; dups: number }>;
  /** World Boss tiers already paid, by weekend key (its Saturday's date). */
  worldBossPaid: Record<string, number>;
  /**
   * A new player's way in: first-time rewards already paid, menu places opened so far, and those not visited yet
   * (they carry a New tag). Kept through Rebirth.
   */
  onboarding: { paid: FirstStepId[]; menuOpen: MenuPlaceId[]; menuNew: MenuPlaceId[]; tips: FlowTipId[] };
  /** Gear Dust from salvaged gear; spent on item upgrades. Part of the run, so it resets with a Rebirth. */
  gearDust: number;
  /** Per chest tier: chests opened in a row without reaching that tier's guaranteed rarity. Kept through Rebirth. */
  chestPity: number[];
  /** Codex: item base id → bitmask of every rarity ever found (bit n = rarity n). Kept through Rebirth. */
  codex: Record<string, number>;
  /** Codex milestone indices already claimed. */
  codexClaimed: number[];
  /** The Rift run this state belongs to; null in the main game. */
  rift: RiftRunState | null;
  /** Rift record (Essence, upgrades, bosses), kept in the main save. */
  riftProfile: RiftProfile;
  /** Progress in the seasonal event (Snowflakes, claimed milestones, presents). Reset when a new season starts. */
  seasonEvent: SeasonEventProgress | null;
  raidProgress: RaidProgress;
  /** Companion Evolutions reached (2 Awakened, 3 Transcendent); permanent, kept through Rebirth and Ascension. */
  evolutions: Record<string, number>;
  /** Evolution Essence held (spent on Companion Evolutions); kept through Rebirth and Ascension. */
  evolutionEssence: number;
  /** Monster Bestiary: kills and claimed rank per realm monster id (src/content/bestiary.ts); kept through Rebirth and Ascension. */
  bestiary: Record<string, BestiaryRecord>;
  /** Corruption Seals earned ("tier:realmId", src/content/corruption.ts); kept through Rebirth and Ascension. */
  corruptionSeals: string[];
  /** The Arena (src/content/arena.ts): rating, tokens, team, daily fights and shop. Meta state. */
  arena: ArenaState;
  /** Essence from bosses, Realm Guardians and chests today: the UTC day ('2026-12-13') and the amount (daily cap). */
  essenceToday: { day: string; amount: number };
  /** Ascensions completed (the second prestige layer). */
  ascensions: number;
  /** Rebirths spent on earlier Ascensions, so lifetime Rebirths survive an Ascension (leaderboard). */
  pastRebirths: number;
  /** Ascension Stars earned in all; spent ones are counted in `constellations`. */
  starsEarned: number;
  /** Constellation levels bought with Ascension Stars; never reset. */
  constellations: Record<string, number>;
  /** Raid attempt in progress (never saved). */
  raid: RaidRun | null;
  lastRaid: RaidResult | null;
  /** Saved gear sets (cleared by Rebirth, since the gear is). */
  loadouts: (GearLoadout | null)[];
  autoSalvage: AutoSalvage;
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
  /** Guardian collection milestones already claimed (by Guardian count). */
  guardianMilestones: number[];
  quests: Record<QuestPeriodId, QuestPeriod>;
  daily: DailyLogin;
  /** Set while a Tower climb is running. */
  tower: ActiveTower | null;
  towers: Record<TowerMode, TowerRecord>;
  lastTower: TowerResult | null;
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
  return { key: '', progress: {}, claimed: [], stage: 1 };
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
    vaultPity: 0,
    purchases: { applied: [], revoked: [], supporter: false, starter: false },
    calendar: { filled: 0, cycles: 0 },
    guardianStars: {},
    worldBossPaid: {},
    onboarding: { paid: [], menuOpen: [], menuNew: [], tips: [] },
    gearDust: 0,
    chestPity: CHEST_TIERS.map(() => 0),
    codex: {},
    codexClaimed: [],
    loadouts: [null, null, null],
    rift: null,
    riftProfile: emptyRiftProfile(),
    seasonEvent: null,
    raidProgress: { medals: 0, bought: [], paidTiers: {}, attempts: 0, bestPoints: 0 },
    evolutions: {},
    evolutionEssence: 0,
    bestiary: {},
    corruptionSeals: [],
    arena: createArenaState(),
    essenceToday: { day: '', amount: 0 },
    ascensions: 0,
    pastRebirths: 0,
    starsEarned: 0,
    constellations: {},
    raid: null,
    lastRaid: null,
    autoSalvage: { enabled: false, maxRarity: 1 },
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
    guardianMilestones: [],
    quests: { daily: emptyQuestPeriod(), weekly: emptyQuestPeriod() },
    daily: emptyDailyLogin(),
    tower: null,
    towers: { normal: emptyTowerRecord(), hard: emptyTowerRecord(), mythic: emptyTowerRecord() },
    lastTower: null,
    titles: [],
    cosmetics: { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: DEFAULT_SLASH_TRAIL },
    monster: null,
    boss: { active: false, timeLeft: 0, duration: 0 },
    stats: emptyStats(),
    settings: defaultSettings(),
    createdAt: now,
  };
}
