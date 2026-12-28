import { isFlowTipId } from '../content/battleFlow';
import { FIRST_STEP_IDS, MENU_PLACES, isFirstStepId, isMenuPlaceId } from '../content/firstSteps';
import { bestiaryRank, getBestiaryEntry, type BestiaryRecord } from '../content/bestiary';
import { isSealId } from '../content/corruption';
import { LEAGUES, getArenaShopItem, type ArenaFighter, type ArenaTeam } from '../content/arena';
import { CONSTELLATIONS } from '../content/ascension';
import { BALANCE } from '../config/balance';
import { skillPointsSpent } from '../systems/progression';
import { ARCADE_KINDS, type ArcadeKind } from '../content/arcade';
import { getAbilityDef } from '../content/abilities';
import { CHEST_TIERS } from '../content/chests';
import { getPathNode } from '../content/paths';
import { SPECIAL_KINDS, type SpecialKind } from '../content/specials';
import { CHARACTERS, getCharacter, isCharacterId } from '../content/characters';
import { DEFAULT_SLASH_TRAIL, getExclusiveCosmetic, getSlashTrail, type ExclusiveCosmeticKind } from '../content/cosmetics';
import { TOWER_ENDLESS_TOP, TOWER_MODES, type TowerMode } from '../content/tower';
import { ACHIEVEMENTS } from '../content/achievements';
import { getTitleDef } from '../content/titles';
import { isGuardianMilestone } from '../content/guardianCollection';
import { COMPANIONS, getCompanionDef } from '../content/companions';
import { MAX_SHOWN_COMPANIONS } from '../systems/companions';
import { getItemBase, RARITIES, SLOTS, type Slot } from '../content/equipment';
import { STAT_KEYS, type StatKey } from '../content/stats';
import { Decimal, parseDecimal, serializeDecimal } from '../core/bignum';
import { hashString } from '../core/rng';
import { isMusicStyleId, isMusicTrackId } from '../audio/musicStyles';
import { isTapSound } from '../audio/tapSounds';
import {
  createArenaState,
  createInitialState,
  defaultSettings,
  emptyDailyLogin,
  emptyStats,
  type AbilityRuntime,
  type ArenaReplayRecord,
  type ArenaState,
  type AutoSalvage,
  type GearLoadout,
  type RiftProfile,
  type RiftRunState,
  type RiftHistoryEntry,
  RIFT_QUEUED,
  emptyRiftProfile,
  type DailyLogin,
  type Cosmetics,
  type GameState,
  type Item,
  type ItemStat,
  type QuestPeriod,
  type Settings,
  type TowerRecord,
  type TowerResult,
  type ArcadeState,
  type SeasonEventProgress,
  type RaidProgress,
} from '../simulation/state';

export const SAVE_VERSION = 45;

export interface SaveQuestPeriod {
  key: string;
  progress: Record<string, number>;
  claimed: string[];
  stage?: number;
}

/** Run-level fields in serialized form. */
export interface SaveRunFields {
  stage: number;
  highestStage: number;
  killsThisStage: number;
  bossFailed: boolean;
  farmKillsSinceFail: number;
  gold: string;
  guardianLevel: number;
  companions: Record<string, number>;
  mana: number;
  inventory: Item[];
  equipped: Partial<Record<Slot, Item>>;
  abilities: Record<string, AbilityRuntime>;
}

/** Serialized, versioned shape. Large numbers are stored as strings so nothing passes through float64. */
export interface SaveDataV8 extends SaveRunFields {
  nextItemUid: number;
  realmCrystals: string;
  vaultSigils: number;
  vaultPity?: number;
  purchases?: { applied: string[]; revoked: string[]; supporter: boolean; starter: boolean };
  calendar?: { filled: number; cycles: number };
  guardianStars?: Record<string, { kills: number; dups: number }>;
  worldBossPaid?: Record<string, number>;
  onboarding?: { paid: string[]; menuOpen: string[]; menuNew: string[]; tips?: string[] };
  gearDust: number;
  chestPity: number[];
  codex: Record<string, number>;
  codexClaimed: number[];
  loadouts: (GearLoadout | null)[];
  autoSalvage: AutoSalvage;
  riftProfile: RiftProfile;
  seasonEvent?: SeasonEventProgress | null;
  raidProgress?: RaidProgress;
  evolutions?: Record<string, number>;
  evolutionEssence?: number;
  bestiary?: Record<string, { kills: number; claimed: number }>;
  corruptionSeals?: string[];
  guardianMilestones?: number[];
  arena?: ArenaState;
  essenceToday?: { day: string; amount: number };
  ascensions?: number;
  pastRebirths?: number;
  starsEarned?: number;
  constellations?: Record<string, number>;
  /** Only in the Rift's own save: the run in progress. */
  rift?: RiftRunState | null;
  fragments: string;
  rebirths: number;
  keys: number[];
  paths: Record<string, number>;
  skillPointsEarned: number;
  arcade: { energy: number; best: Record<ArcadeKind, number>; plays: number };
  specialsSeen: string[];
  achievementsClaimed: string[];
  quests: { daily: SaveQuestPeriod; weekly: SaveQuestPeriod };
  towers: Record<TowerMode, TowerRecord>;
  daily: { lastDay: number; streak: number };
  lastTower: TowerResult | null;
  titles: string[];
  cosmetics: Cosmetics;
  stats: {
    taps: number;
    kills: number;
    bossesDefeated: number;
    bossesFailed: number;
    crits: number;
    totalGoldEarned: string;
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
  };
  settings: Settings;
  createdAt: number;
}

export interface SaveEnvelope {
  game: 'tap-guardians';
  version: number;
  savedAt: number;
  /** Detects truncation and accidental corruption. This is not tamper protection. */
  checksum: string;
  data: unknown;
}

export class SaveError extends Error {}

export function checksumOf(data: unknown): string {
  return hashString(JSON.stringify(data)).toString(16);
}

type RunFields = Pick<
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

function toSaveRun(run: RunFields): SaveRunFields {
  return {
    stage: run.stage,
    highestStage: run.highestStage,
    killsThisStage: run.killsThisStage,
    bossFailed: run.bossFailed,
    farmKillsSinceFail: run.farmKillsSinceFail,
    gold: serializeDecimal(run.gold),
    guardianLevel: run.guardianLevel,
    companions: { ...run.companions },
    mana: run.mana,
    inventory: structuredClone(run.inventory),
    equipped: structuredClone(run.equipped),
    abilities: structuredClone(run.abilities),
  };
}

export function toSaveData(state: GameState): SaveDataV8 {
  return {
    ...toSaveRun(state),
    nextItemUid: state.nextItemUid,
    realmCrystals: serializeDecimal(state.realmCrystals),
    vaultSigils: state.vaultSigils,
    vaultPity: state.vaultPity,
    purchases: { ...state.purchases, applied: [...state.purchases.applied], revoked: [...state.purchases.revoked] },
    calendar: { ...state.calendar },
    guardianStars: Object.fromEntries(Object.entries(state.guardianStars).map(([id, v]) => [id, { ...v }])),
    worldBossPaid: { ...state.worldBossPaid },
    onboarding: { paid: [...state.onboarding.paid], menuOpen: [...state.onboarding.menuOpen], menuNew: [...state.onboarding.menuNew], tips: [...state.onboarding.tips] },
    gearDust: state.gearDust,
    chestPity: [...state.chestPity],
    codex: { ...state.codex },
    codexClaimed: [...state.codexClaimed],
    loadouts: state.loadouts.map((l) => (l ? { name: l.name, uids: { ...l.uids } } : null)),
    autoSalvage: { ...state.autoSalvage },
    riftProfile: structuredClone(state.riftProfile),
    seasonEvent: state.seasonEvent ? structuredClone(state.seasonEvent) : null,
    raidProgress: structuredClone(state.raidProgress),
    evolutions: { ...state.evolutions },
    evolutionEssence: state.evolutionEssence,
    bestiary: structuredClone(state.bestiary),
    corruptionSeals: [...state.corruptionSeals],
    guardianMilestones: [...state.guardianMilestones],
    arena: structuredClone(state.arena),
    essenceToday: { ...state.essenceToday },
    ascensions: state.ascensions,
    pastRebirths: state.pastRebirths,
    starsEarned: state.starsEarned,
    constellations: { ...state.constellations },
    ...(state.rift ? { rift: structuredClone(state.rift) } : {}),
    fragments: serializeDecimal(state.fragments),
    towers: {
      normal: { ...state.towers.normal },
      hard: { ...state.towers.hard },
      mythic: { ...state.towers.mythic },
    },
    lastTower: state.lastTower ? { ...state.lastTower } : null,
    daily: { lastDay: state.daily.lastDay, streak: state.daily.streak },
    titles: [...state.titles],
    cosmetics: {
      owned: [...state.cosmetics.owned],
      equippedTrail: state.cosmetics.equippedTrail,
      ...(state.cosmetics.character ? { character: state.cosmetics.character } : {}),
      ...(state.cosmetics.shownCompanions ? { shownCompanions: [...state.cosmetics.shownCompanions] } : {}),
      ...(state.cosmetics.exclusive?.length ? { exclusive: [...state.cosmetics.exclusive] } : {}),
      ...(state.cosmetics.guardianAura ? { guardianAura: state.cosmetics.guardianAura } : {}),
      ...(state.cosmetics.profileBorder ? { profileBorder: state.cosmetics.profileBorder } : {}),
      ...(state.cosmetics.weaponSkin ? { weaponSkin: state.cosmetics.weaponSkin } : {}),
      ...(state.cosmetics.heldWeapon ? { heldWeapon: state.cosmetics.heldWeapon } : {}),
      ...(state.cosmetics.starter ? { starter: state.cosmetics.starter } : {}),
      ...(state.cosmetics.guardians?.length ? { guardians: [...state.cosmetics.guardians] } : {}),
    },
    rebirths: state.rebirths,
    keys: [...state.keys],
    paths: { ...state.paths },
    skillPointsEarned: state.skillPointsEarned,
    arcade: { energy: state.arcade.energy, best: { ...state.arcade.best }, plays: state.arcade.plays },
    specialsSeen: [...state.specialsSeen],
    achievementsClaimed: [...state.achievementsClaimed],
    quests: {
      daily: { key: state.quests.daily.key, progress: { ...state.quests.daily.progress }, claimed: [...state.quests.daily.claimed], stage: state.quests.daily.stage },
      weekly: { key: state.quests.weekly.key, progress: { ...state.quests.weekly.progress }, claimed: [...state.quests.weekly.claimed], stage: state.quests.weekly.stage },
    },
    stats: {
      taps: state.stats.taps,
      kills: state.stats.kills,
      bossesDefeated: state.stats.bossesDefeated,
      bossesFailed: state.stats.bossesFailed,
      crits: state.stats.crits,
      totalGoldEarned: serializeDecimal(state.stats.totalGoldEarned),
      playTimeSeconds: state.stats.playTimeSeconds,
      itemsFound: state.stats.itemsFound,
      rareFinds: state.stats.rareFinds,
      itemsCrafted: state.stats.itemsCrafted,
      chestsOpened: state.stats.chestsOpened,
      companionStrikes: state.stats.companionStrikes,
      abilitiesUsed: state.stats.abilitiesUsed,
      offlineKills: state.stats.offlineKills,
      legendaryFinds: state.stats.legendaryFinds,
      specialsDefeated: state.stats.specialsDefeated,
      questsCompleted: state.stats.questsCompleted,
    },
    settings: { ...state.settings },
    createdAt: state.createdAt,
  };
}

/** Wall-clock time the save was written, or null when the raw text is not a readable envelope. */
export function savedAtOf(raw: string): number | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isObj(parsed) && typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt)) return parsed.savedAt;
  } catch {
    /* unreadable saves have no timestamp */
  }
  return null;
}

export function encodeSave(state: GameState, now = Date.now()): string {
  const data = toSaveData(state);
  const envelope: SaveEnvelope = {
    game: 'tap-guardians',
    version: SAVE_VERSION,
    savedAt: now,
    checksum: checksumOf(data),
    data,
  };
  return JSON.stringify(envelope);
}

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** migrations[n] upgrades a version-n payload to version n+1. */
export const MIGRATIONS: Record<number, Migration> = {
  1: (data) => ({
    ...data,
    companions: {},
    mana: 0,
    inventory: [],
    equipped: {},
    nextItemUid: 1,
    fragments: '0',
    abilities: {},
    stats: {
      ...(typeof data.stats === 'object' && data.stats !== null ? data.stats : {}),
      itemsFound: 0,
      rareFinds: 0,
      itemsCrafted: 0,
      companionStrikes: 0,
      abilitiesUsed: 0,
    },
  }),
  2: (data) => ({
    ...data,
    shards: '0',
    rebirths: 0,
    relics: {},
    familiars: {},
    equippedFamiliars: [],
    eggs: 0,
    paths: {},
    stats: {
      ...(typeof data.stats === 'object' && data.stats !== null ? data.stats : {}),
      familiarStrikes: 0,
      eggsFound: 0,
      familiarsHatched: 0,
      offlineKills: 0,
    },
  }),
  3: (data) => ({
    ...data,
    specialsSeen: [],
    achievementsClaimed: [],
    quests: { daily: { key: '', progress: {}, claimed: [] }, weekly: { key: '', progress: {}, claimed: [] } },
    stats: {
      ...(typeof data.stats === 'object' && data.stats !== null ? data.stats : {}),
      legendaryFinds: 0,
      specialsDefeated: 0,
      questsCompleted: 0,
    },
  }),
  4: (data) => ({
    ...data,
    trial: null,
    trials: { realm: { best: 0, runs: 0 }, void: { best: 0, runs: 0 } },
    lastTrial: null,
    cosmetics: { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: DEFAULT_SLASH_TRAIL },
  }),
  /** The skill tree became a Rebirth tree with new costs: old spending is cleared and refunded as points. */
  5: (data) => {
    const rebirths = typeof data.rebirths === 'number' && Number.isInteger(data.rebirths) ? Math.max(0, data.rebirths) : 0;
    return {
      ...data,
      paths: {},
      skillPointsEarned: rebirths * BALANCE.skillPoints.rebirthBase,
      arcade: { energy: BALANCE.arcade.maxEnergy, best: { orbs: 0, runes: 0, strike: 0, dash: 0 }, plays: 0 },
    };
  },
  /** Relics and Ancient Shards were replaced by the skill tree: relic levels and spare shards are paid back as skill points. */
  6: (data) => {
    const levels = isObj(data.relics) ? Object.values(data.relics).reduce<number>((n, v) => n + (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0), 0) : 0;
    const shards = Number(data.shards);
    const refund = levels + (Number.isFinite(shards) ? Math.min(500, Math.floor(Math.max(0, shards) / 5)) : 0);
    const earned = typeof data.skillPointsEarned === 'number' && Number.isInteger(data.skillPointsEarned) ? data.skillPointsEarned : 0;
    const { shards: _shards, relics: _relics, ...rest } = data;
    void _shards;
    void _relics;
    const out: Record<string, unknown> = { ...rest, skillPointsEarned: earned + refund };
    if (Array.isArray(out.achievementsClaimed)) out.achievementsClaimed = out.achievementsClaimed.filter((id) => !(typeof id === 'string' && id.startsWith('relics-')));
    out.inventory = retireItemStats(out.inventory);
    out.equipped = retireItemStats(out.equipped);
    if (isObj(out.trial) && isObj(out.trial.main)) {
      out.trial = { ...out.trial, main: { ...out.trial.main, inventory: retireItemStats(out.trial.main.inventory), equipped: retireItemStats(out.trial.main.equipped) } };
    }
    return out;
  },
  /** Equipment now comes from chests opened with keys, so older saves start with an empty key ring. */
  7: (data) => ({
    ...data,
    keys: CHEST_TIERS.map(() => 0),
    stats: { ...(isObj(data.stats) ? data.stats : {}), chestsOpened: 0 },
  }),
  /** Familiar ids were reshuffled here; the whole system is removed by the last migration, so nothing is kept. */
  8: (data) => data,
  9: (data) => data,
  10: (data) => data,
  /** Abilities are bought with gold now. The four that every Guardian already had stay learned, at level 1. */
  11: (data) => {
    const grandfather = (run: Record<string, unknown>): Record<string, unknown> => {
      const level = typeof run.guardianLevel === 'number' ? run.guardianLevel : 1;
      const abilities: Record<string, unknown> = {};
      const old = isObj(run.abilities) ? run.abilities : {};
      for (const id of LEGACY_ABILITY_IDS) {
        const def = getAbilityDef(id);
        if (!def) continue;
        const runtime = isObj(old[id]) ? old[id] : {};
        if (level >= def.unlockLevel || id in old) abilities[id] = { cooldown: 0, active: 0, ...runtime, level: 1 };
      }
      return { ...run, abilities };
    };
    const out = grandfather(data);
    if (isObj(data.trial) && isObj(data.trial.main)) out.trial = { ...data.trial, main: grandfather(data.trial.main) };
    return out;
  },
  /** Trials became the Tower. A climb in progress is dropped and the main run it had set aside is put back. */
  12: (data) => {
    const { trial, trials: _trials, lastTrial: _last, ...rest } = data;
    void _trials;
    void _last;
    const out: Record<string, unknown> = isObj(trial) && isObj(trial.main) ? { ...rest, ...trial.main } : rest;
    return { ...out, towers: { normal: { best: 0, clears: 0, attempts: 0 }, hard: { best: 0, clears: 0, attempts: 0 } }, lastTower: null };
  },
  /** Boss titles were added. Nobody has earned one yet. */
  13: (data) => ({ ...data, titles: [] }),
  /**
   * Familiars were removed. Unhatched eggs are paid back as Realm Crystals, the achievement and stat for them are
   * dropped, and gear that rolled Familiar damage now rolls Companion damage.
   */
  14: (data) => {
    const { familiars: _f, equippedFamiliars: _e, equippedFamiliar: _e1, eggs, ...rest } = data;
    void _f;
    void _e;
    void _e1;
    const stats = isObj(rest.stats) ? { ...rest.stats } : {};
    delete stats.familiarStrikes;
    delete stats.eggsFound;
    delete stats.familiarsHatched;
    const eggRefund = typeof eggs === 'number' && Number.isFinite(eggs) ? Math.max(0, Math.floor(eggs)) * EGG_REFUND_CRYSTALS : 0;
    const out: Record<string, unknown> = { ...rest, stats, inventory: renameStat(rest.inventory, 'familiarDamage', 'companionDamage'), equipped: renameStat(rest.equipped, 'familiarDamage', 'companionDamage') };
    if (eggRefund > 0) {
      const have = parseDecimal(rest.realmCrystals);
      out.realmCrystals = serializeDecimal((have ?? new Decimal(0)).add(eggRefund));
    }
    if (Array.isArray(out.achievementsClaimed)) out.achievementsClaimed = out.achievementsClaimed.filter((id) => !(typeof id === 'string' && id.startsWith('familiars-')));
    return out;
  },
  /** Ten abilities became five. Levels of the abilities that were folded together carry over to the one that remains. */
  15: (data) => {
    const fold = (raw: unknown): Record<string, unknown> => {
      const abilities = isObj(raw) ? raw : {};
      const levelOf = (id: string): number => {
        const runtime = abilities[id];
        if (!isObj(runtime) || typeof runtime.level !== 'number' || !Number.isFinite(runtime.level)) return 0;
        return Math.max(0, Math.floor(runtime.level));
      };
      const out: Record<string, unknown> = {};
      const keep = (id: string, sources: string[]) => {
        let best = 0;
        let runtime: Record<string, unknown> = {};
        for (const source of sources) {
          const level = levelOf(source);
          if (level > best && isObj(abilities[source])) {
            best = level;
            runtime = abilities[source];
          }
        }
        if (best < 1) return;
        out[id] = { ...runtime, level: Math.min(BALANCE.abilities.maxLevel, best), cooldown: 0, active: 0 };
      };
      keep('rally-cry', ['rally-cry', 'keen-eye', 'executioner', 'fortunes-edge']);
      keep('meteor-storm', ['meteor-storm']);
      keep('frenzy', ['frenzy', 'quickening', 'beastcall']);
      keep('treasure-sense', ['treasure-sense']);
      keep('titans-might', ['titans-might']);
      return out;
    };
    return { ...data, abilities: fold(data.abilities) };
  },
  /**
   * Relic Vault gear became cosmetics-only. Existing vault items move into vaultLooks and leave the pack
   * so they no longer grant combat power.
   */
  16: (data) => {
    const cosmetics: Record<string, unknown> = isObj(data.cosmetics)
      ? { ...data.cosmetics }
      : { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: DEFAULT_SLASH_TRAIL };
    const existingLooks = Array.isArray(cosmetics.vaultLooks)
      ? cosmetics.vaultLooks.filter((id: unknown): id is string => typeof id === 'string')
      : [];
    const looks = new Set<string>(existingLooks);
    const keepItem = (raw: unknown): boolean => {
      if (!isObj(raw) || typeof raw.baseId !== 'string') return true;
      const base = getItemBase(raw.baseId);
      if (!base?.lootbox) return true;
      looks.add(base.id);
      return false;
    };
    const inventory = Array.isArray(data.inventory) ? data.inventory.filter(keepItem) : [];
    const equippedRaw = isObj(data.equipped) ? data.equipped : {};
    const equipped: Record<string, unknown> = {};
    for (const [slot, item] of Object.entries(equippedRaw)) {
      if (keepItem(item)) equipped[slot] = item;
    }
    return {
      ...data,
      inventory,
      equipped,
      cosmetics: {
        ...cosmetics,
        vaultLooks: [...looks],
        slotLooks: isObj(cosmetics.slotLooks) ? cosmetics.slotLooks : {},
      },
    };
  },
  /** Re-strip any Vault gear that still lingered after the cosmetics-only change. */
  17: (data) => MIGRATIONS[16]!(data),
  /** Daily login rewards: nobody has claimed one yet. */
  18: (data) => ({ ...data, daily: { lastDay: -1, streak: 0 } }),
  /** The Mythic Tower: nobody has climbed it yet. */
  19: (data) => {
    const towers = isObj(data.towers) ? data.towers : {};
    return { ...data, towers: { ...towers, mythic: isObj(towers.mythic) ? towers.mythic : { best: 0, clears: 0, attempts: 0 } } };
  },
  /**
   * Playable Guardians replaced worn gear looks. Every Vault look (and any Vault gear still lying around) is paid back
   * in Realm Crystals; a look that was a Vault Guardian's armour or weapon also grants that Guardian. The old single
   * Guardian is no longer a choice, so the player picks a starter on their next visit.
   */
  20: (data) => {
    const cosmetics: Record<string, unknown> = isObj(data.cosmetics)
      ? { ...data.cosmetics }
      : { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: DEFAULT_SLASH_TRAIL };
    const looks = new Set<string>(
      Array.isArray(cosmetics.vaultLooks) ? cosmetics.vaultLooks.filter((id: unknown): id is string => typeof id === 'string' && !!getItemBase(id)?.lootbox) : [],
    );
    const keepItem = (raw: unknown): boolean => {
      if (!isObj(raw) || typeof raw.baseId !== 'string') return true;
      const base = getItemBase(raw.baseId);
      if (!base?.lootbox) return true;
      looks.add(base.id);
      return false;
    };
    const inventory = Array.isArray(data.inventory) ? data.inventory.filter(keepItem) : [];
    const equippedRaw = isObj(data.equipped) ? data.equipped : {};
    const equipped: Record<string, unknown> = {};
    for (const [slot, item] of Object.entries(equippedRaw)) {
      if (keepItem(item)) equipped[slot] = item;
    }
    const guardians = CHARACTERS.filter(
      (c) => c.unlock.kind === 'vault' && (looks.has(c.body) || (!!c.signatureWeapon && looks.has(c.signatureWeapon))),
    ).map((c) => c.id);
    delete cosmetics.vaultLooks;
    delete cosmetics.slotLooks;
    if (!isCharacterId(cosmetics.character)) delete cosmetics.character;
    if (guardians.length) cosmetics.guardians = guardians;
    const out: Record<string, unknown> = { ...data, inventory, equipped, cosmetics };
    if (looks.size > 0) {
      const have = parseDecimal(data.realmCrystals);
      out.realmCrystals = serializeDecimal((have ?? new Decimal(0)).add(looks.size * BALANCE.guardians.retiredLookCrystals));
    }
    return out;
  },
  /** The Relic Vault took its own currency, Vault Sigils. Nobody has any yet. */
  21: (data) => ({ ...data, vaultSigils: 0 }),
  /** v23: Gear Dust, upgrades, chest pity, Codex (seeded from the gear already owned), loadouts and auto-salvage. */
  22: (data) => {
    const codex: Record<string, number> = {};
    const owned = [...(Array.isArray(data.inventory) ? data.inventory : []), ...(isObj(data.equipped) ? Object.values(data.equipped) : [])];
    for (const raw of owned) {
      if (!isObj(raw) || typeof raw.baseId !== 'string' || typeof raw.rarity !== 'number') continue;
      const base = getItemBase(raw.baseId);
      if (!base || base.lootbox) continue;
      codex[raw.baseId] = Math.max(codex[raw.baseId] ?? 0, raw.rarity);
    }
    return {
      ...data,
      gearDust: 0,
      chestPity: CHEST_TIERS.map(() => 0),
      codex,
      codexClaimed: [],
      loadouts: [null, null, null],
      autoSalvage: { enabled: false, maxRarity: 1 },
    };
  },
  /**
   * v24: the Codex tracks every rarity of every item. Saves only knew the best rarity per item, so that becomes the one
   * rarity found, plus every rarity of gear still owned. Milestones changed, so claims start fresh.
   */
  23: (data) => {
    const codex: Record<string, number> = {};
    if (isObj(data.codex)) {
      for (const [id, best] of Object.entries(data.codex)) {
        if (typeof best === 'number' && Number.isInteger(best) && best >= 0 && best < RARITIES.length) codex[id] = 1 << best;
      }
    }
    const owned = [...(Array.isArray(data.inventory) ? data.inventory : []), ...(isObj(data.equipped) ? Object.values(data.equipped) : [])];
    for (const raw of owned) {
      if (!isObj(raw) || typeof raw.baseId !== 'string' || typeof raw.rarity !== 'number') continue;
      const base = getItemBase(raw.baseId);
      if (!base || base.lootbox || raw.rarity < 0 || raw.rarity >= RARITIES.length) continue;
      codex[raw.baseId] = (codex[raw.baseId] ?? 0) | (1 << raw.rarity);
    }
    return { ...data, codex, codexClaimed: [] };
  },
  /** v25: Rift Runs. The main save keeps the Rift record; a run in progress lives in its own save. */
  24: (data) => ({ ...data, riftProfile: emptyRiftProfile() }),
  25: (data) => ({ ...data, riftProfile: { ...emptyRiftProfile(), ...(isObj(data.riftProfile) ? data.riftProfile : {}) } }),
  26: (data) => ({ ...data, riftProfile: { ...emptyRiftProfile(), ...(isObj(data.riftProfile) ? data.riftProfile : {}) } }),
  /** v28: seasonal events with their own currency and reward track. */
  27: (data) => ({ ...data, seasonEvent: null }),
  /** v29: Guild Raids (Raid Medals and shop purchases). */
  28: (data) => ({ ...data, raidProgress: { medals: 0, bought: [], paidTiers: {}, attempts: 0, bestPoints: 0 } }),
  /** v30: Ascension (Stars and Constellations). */
  29: (data) => ({ ...data, ascensions: 0, pastRebirths: 0, starsEarned: 0, constellations: {} }),
  /** v31: Companion Evolutions. */
  30: (data) => ({ ...data, evolutions: {} }),
  /** v32: Evolution Essence. */
  31: (data) => ({ ...data, evolutionEssence: 0, essenceToday: { day: '', amount: 0 } }),
  /** v33: Monster Bestiary (starts empty: earlier kills were not counted per monster). */
  32: (data) => ({ ...data, bestiary: {} }),
  /** v34: Corruption Seals. */
  33: (data) => ({ ...data, corruptionSeals: [] }),
  /** v35: the Arena. */
  34: (data) => ({ ...data, arena: createArenaState() }),
  /** v36: the Arena's best-win replay. */
  35: (data) => ({ ...data, arena: isObj(data.arena) ? { ...data.arena, bestWin: null } : createArenaState() }),
  /** v37: every Guardian has its own Arena kit, so a best-win replay recorded with the old kits would play out differently. */
  36: (data) => ({ ...data, arena: isObj(data.arena) ? { ...data.arena, bestWin: null } : createArenaState() }),
  /** v38: Guardian collection milestones. */
  37: (data) => ({ ...data, guardianMilestones: [] }),
  /** v39: Arena seasons and weeks (the season starts on the next load). */
  38: (data) => ({ ...data, arena: isObj(data.arena) ? { ...data.arena, season: '', week: '', seasons: [], lastPayout: null } : createArenaState() }),
  /** v40: Arena match history. */
  39: (data) => ({ ...data, arena: isObj(data.arena) ? { ...data.arena, history: [] } : createArenaState() }),
  /** v41: Arena friends. */
  40: (data) => ({ ...data, arena: isObj(data.arena) ? { ...data.arena, friends: [] } : createArenaState() }),
  // v42: the Relic Vault's guarantee counter (Eternal or better every 20 spins) and Vault set weapons.
  41: (data) => ({ ...data, vaultPity: 0 }),
  // v43: In-App Purchases paid into this save (iPhone app).
  42: (data) => ({ ...data, purchases: { applied: [], revoked: [], supporter: false, starter: false } }),
  // v44: the 28-day login calendar and Guardian stars.
  43: (data) => ({ ...data, calendar: { filled: 0, cycles: 0 }, guardianStars: {}, worldBossPaid: {} }),
  // v45: first-time rewards and the menu that opens step by step. Anyone who had already started keeps the whole menu
  // and is past the first-time rewards; an untouched save starts like a new one.
  44: (data) => {
    const stats = isObj(data.stats) ? data.stats : {};
    const started = Number(data.highestStage) > 1 || Number(data.rebirths) > 0 || Number(data.ascensions) > 0 || Number(stats.taps) > 0;
    return { ...data, onboarding: { paid: started ? [...FIRST_STEP_IDS] : [], menuOpen: started ? [...MENU_PLACES] : [], menuNew: [] } };
  },
};

/**
 * Strips any Vault / lootbox gear that still lingers: Vault drops are Guardians now and gear is numbers only, so these
 * pieces must never grant combat power. Safe to run on every load.
 */
export function sanitizeVaultCosmetics(state: GameState): void {
  const vault = (item: Item | undefined | null): boolean => !!item && !!getItemBase(item.baseId)?.lootbox;
  state.inventory = state.inventory.filter((item) => !vault(item));
  for (const slot of SLOTS) {
    if (vault(state.equipped[slot] ?? null)) delete state.equipped[slot];
  }
}

/** Crystals paid back for each egg that was still unhatched when familiars were removed. */
const EGG_REFUND_CRYSTALS = 5;

/** Rewrites one stat name on every item (primary and secondary rolls) in an inventory array or equipped map. */
function renameStat(raw: unknown, from: string, to: string): unknown {
  if (Array.isArray(raw)) return raw.map((v) => renameStat(v, from, to));
  if (!isObj(raw)) return raw;
  if (typeof raw.baseId === 'string') {
    const fix = (stat: unknown) => (isObj(stat) && stat.stat === from ? { ...stat, stat: to } : stat);
    return { ...raw, primary: fix(raw.primary), secondaries: Array.isArray(raw.secondaries) ? raw.secondaries.map(fix) : raw.secondaries };
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = renameStat(v, from, to);
  return out;
}

const LEGACY_ABILITY_IDS = ['rally-cry', 'keen-eye', 'frenzy', 'treasure-sense'];

function decodeKeys(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length !== CHEST_TIERS.length) throw new SaveError('Invalid keys');
  return raw.map((v, i) => int(v, `keys.${i}`, 0, 1_000_000_000));
}

const RETIRED_STATS: Record<string, string> = { shardGain: 'goldGain', relicPower: 'allDamage' };

/** Gear that rolled a retired stat keeps its value on a stat that still exists. */
function retireItemStats(raw: unknown): unknown {
  if (Array.isArray(raw)) return raw.map(retireItemStats);
  if (!isObj(raw)) return raw;
  if (Array.isArray(raw.secondaries)) {
    return {
      ...raw,
      secondaries: raw.secondaries.map((sec) =>
        isObj(sec) && typeof sec.stat === 'string' && sec.stat in RETIRED_STATS ? { ...sec, stat: RETIRED_STATS[sec.stat] } : sec,
      ),
    };
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = retireItemStats(v);
  return out;
}

export function migrate(
  data: Record<string, unknown>,
  fromVersion: number,
  toVersion = SAVE_VERSION,
  migrations: Record<number, Migration> = MIGRATIONS,
): Record<string, unknown> {
  let current = data;
  for (let v = fromVersion; v < toVersion; v++) {
    const step = migrations[v];
    if (!step) throw new SaveError(`No migration from save version ${v}`);
    current = step(current);
  }
  return current;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function int(v: unknown, field: string, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new SaveError(`Invalid ${field}`);
  }
  return v;
}

function finite(v: unknown, field: string, min = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min) throw new SaveError(`Invalid ${field}`);
  return v;
}

function dec(v: unknown, field: string) {
  const d = parseDecimal(v);
  if (!d) throw new SaveError(`Invalid ${field}`);
  return d;
}

function bool(v: unknown, field: string): boolean {
  if (typeof v !== 'boolean') throw new SaveError(`Invalid ${field}`);
  return v;
}

const MAX_INVENTORY = 1000;

function decodeStat(raw: unknown, field: string): ItemStat {
  if (!isObj(raw)) throw new SaveError(`Invalid ${field}`);
  if (typeof raw.stat !== 'string' || !(STAT_KEYS as readonly string[]).includes(raw.stat)) {
    throw new SaveError(`Invalid ${field}.stat`);
  }
  return { stat: raw.stat as StatKey, value: finite(raw.value, `${field}.value`) };
}

function decodeItem(raw: unknown, field: string): Item {
  if (!isObj(raw)) throw new SaveError(`Invalid ${field}`);
  const base = typeof raw.baseId === 'string' ? getItemBase(raw.baseId) : undefined;
  if (!base) throw new SaveError(`Unknown item in ${field}`);
  if (raw.slot !== base.slot) throw new SaveError(`Item slot mismatch in ${field}`);
  if (!Array.isArray(raw.secondaries) || raw.secondaries.length > 5) throw new SaveError(`Invalid ${field}.secondaries`);
  return {
    uid: int(raw.uid, `${field}.uid`, 1),
    baseId: base.id,
    slot: base.slot,
    rarity: int(raw.rarity, `${field}.rarity`, 0, RARITIES.length - 1),
    level: int(raw.level, `${field}.level`, 1, 1_000_000_000),
    primary: decodeStat(raw.primary, `${field}.primary`),
    secondaries: raw.secondaries.map((s, i) => decodeStat(s, `${field}.secondaries[${i}]`)),
    setId: base.setId,
    locked: bool(raw.locked, `${field}.locked`),
    ...(raw.plus === undefined || raw.plus === 0 ? {} : { plus: int(raw.plus, `${field}.plus`, 0, 1000) }),
    ...(raw.fresh === true ? { fresh: true } : {}),
  };
}

const isNum = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 500) : []);
const numMap = (v: unknown, max: number): Record<string, number> => {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, n] of Object.entries(v)) if (isNum(n, 0, max)) out[k] = Math.floor(n);
  return out;
};

/** The Rift record. Lenient: a broken record resets rather than blocking the whole save. */
function decodeEvolutions(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObj(raw)) return out;
  for (const def of COMPANIONS) {
    const v = raw[def.id];
    if (v === 2 || v === 3) out[def.id] = v;
  }
  return out;
}

function decodeConstellations(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObj(raw)) return out;
  for (const def of CONSTELLATIONS) {
    const v = raw[def.id];
    if (typeof v === 'number' && Number.isInteger(v) && v > 0) out[def.id] = Math.min(def.maxLevel, v);
  }
  return out;
}

function decodeRaidProgress(raw: unknown): RaidProgress {
  const count = (v: unknown, max = 1_000_000_000) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  if (!isObj(raw)) return { medals: 0, bought: [], paidTiers: {}, attempts: 0, bestPoints: 0 };
  const bought = Array.isArray(raw.bought) ? [...new Set(raw.bought.filter((x): x is string => typeof x === 'string' && x.length <= 40))] : [];
  const paidTiers: Record<string, number> = {};
  if (isObj(raw.paidTiers)) {
    for (const [week, tiers] of Object.entries(raw.paidTiers).slice(-12)) {
      if (/^\d{4}-W\d{2}$/.test(week)) paidTiers[week] = count(tiers, 1000);
    }
  }
  return { medals: count(raw.medals), bought, paidTiers, attempts: count(raw.attempts), bestPoints: count(raw.bestPoints, 1_000_000) };
}

/** Season progress, validated; anything malformed starts the season fresh rather than failing the load. */
function decodeSeasonEvent(raw: unknown): SeasonEventProgress | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || raw.id.length > 64) return null;
  const count = (v: unknown, max = 100_000_000) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  const claimed = Array.isArray(raw.claimed) ? [...new Set(raw.claimed.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 100))] : [];
  return {
    id: raw.id,
    earned: count(raw.earned),
    claimed,
    bonusClaimed: count(raw.bonusClaimed, 1_000_000),
    presentDay: typeof raw.presentDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.presentDay) ? raw.presentDay : '',
    presentsOpened: count(raw.presentsOpened, 10_000),
    monstersDefeated: count(raw.monstersDefeated),
    bossesDefeated: count(raw.bossesDefeated),
  };
}

function decodeRiftProfile(raw: unknown): RiftProfile {
  const d = emptyRiftProfile();
  if (!isObj(raw)) return d;
  const bosses: Record<string, string> = {};
  if (isObj(raw.bosses)) for (const [k, v] of Object.entries(raw.bosses)) if (typeof v === 'string' && /^[SABC]?$/.test(v)) bosses[k] = v;
  return {
    essence: isNum(raw.essence, 0, 1e12) ? Math.floor(raw.essence) : 0,
    essenceEarned: isNum(raw.essenceEarned, 0, 1e12) ? Math.floor(raw.essenceEarned) : 0,
    runs: isNum(raw.runs, 0, 1e9) ? Math.floor(raw.runs) : 0,
    wins: isNum(raw.wins, 0, 1e9) ? Math.floor(raw.wins) : 0,
    bestStage: isNum(raw.bestStage, 0, 1e6) ? Math.floor(raw.bestStage) : 0,
    upgrades: numMap(raw.upgrades, 100),
    bosses,
    boonsSeen: strList(raw.boonsSeen),
    fusions: strList(raw.fusions),
    hints: strList(raw.hints),
    mastery: numMap(raw.mastery, 1e9),
    history: Array.isArray(raw.history) ? raw.history.filter(isHistoryEntry).slice(0, 10).map((e) => structuredClone(e)) : [],
    bestSplits: Array.isArray(raw.bestSplits) ? raw.bestSplits.filter((v): v is number => isNum(v, 0, 1e9)).slice(0, 2000) : [],
    heatBest: isNum(raw.heatBest, 0, 1000) ? Math.floor(raw.heatBest) : 0,
    heatPreset: numMap(raw.heatPreset, 10),
    mutatorOn: raw.mutatorOn === true,
    weekly: isObj(raw.weekly) && typeof raw.weekly.week === 'string' && isNum(raw.weekly.stage, 0, 1e6) ? { week: raw.weekly.week, stage: Math.floor(raw.weekly.stage) } : { week: '', stage: 0 },
    daily:
      isObj(raw.daily) && typeof raw.daily.day === 'string' && isNum(raw.daily.stage, 0, 1e6)
        ? { day: raw.daily.day, stage: Math.floor(raw.daily.stage), done: raw.daily.done === true }
        : { day: '', stage: 0, done: false },
    challenges: numMap(raw.challenges, 1e6),
    codexClaimed: strList(raw.codexClaimed),
  };
}

function isHistoryEntry(e: unknown): e is RiftHistoryEntry {
  return isObj(e) && typeof e.guardian === 'string' && isNum(e.stage, 0, 1e6) && isObj(e.boons) && isObj(e.grades) && Array.isArray(e.route) && Array.isArray(e.fusions);
}

/** A Rift run from the Rift's own save; anything malformed drops the run (null) instead of failing the load. */
export function decodeRiftRun(raw: unknown): RiftRunState | null {
  if (!isObj(raw) || typeof raw.guardian !== 'string' || !isObj(raw.boons)) return null;
  const choice = isObj(raw.choice) && typeof raw.choice.kind === 'string' ? (structuredClone(raw.choice) as unknown as RiftRunState['choice']) : null;
  const over = isObj(raw.over) && typeof raw.over.reason === 'string' ? (structuredClone(raw.over) as unknown as RiftRunState['over']) : null;
  const queue = strList(raw.queue).filter((q): q is RiftRunState['queue'][number] => (RIFT_QUEUED as readonly string[]).includes(q));
  const num = (v: unknown, fallback = 0) => (isNum(v, 0, 1e15) ? v : fallback);
  return {
    seed: Math.floor(num(raw.seed, 1)),
    guardian: raw.guardian,
    boons: numMap(raw.boons, 10),
    cleansed: strList(raw.cleansed),
    banished: strList(raw.banished),
    rerolls: Math.floor(num(raw.rerolls)),
    banishes: Math.floor(num(raw.banishes)),
    timer: num(raw.timer),
    timerMax: num(raw.timerMax),
    potion: num(raw.potion),
    choice,
    queue,
    door: typeof raw.door === 'string' ? raw.door : null,
    sectionStart: Math.max(1, Math.floor(num(raw.sectionStart, 1))),
    used: strList(raw.used),
    kills: Math.floor(num(raw.kills)),
    bossesBeaten: Math.floor(num(raw.bossesBeaten)),
    firstKills: Math.floor(num(raw.firstKills)),
    grades: isObj(raw.grades) ? (Object.fromEntries(Object.entries(raw.grades).filter(([, v]) => typeof v === 'string')) as Record<string, string>) : {},
    essence: Math.floor(num(raw.essence)),
    over,
    startedAt: num(raw.startedAt),
    seconds: num(raw.seconds),
    fusions: strList(raw.fusions),
    counters: numMap(raw.counters, 1e12),
    carry: typeof raw.carry === 'string' && /^[0-9.e+]+$/i.test(raw.carry) ? raw.carry : '0',
    jackpot: raw.jackpot === true,
    deep: raw.deep === true,
    built: raw.built === true,
    route: strList(raw.route).slice(0, 100),
    splits: Array.isArray(raw.splits) ? raw.splits.filter((v): v is number => isNum(v, 0, 1e9)).slice(0, 2000) : [],
    mode: raw.mode === 'daily' || raw.mode === 'challenge' ? raw.mode : 'normal',
    heat: numMap(raw.heat, 10),
    challenge: typeof raw.challenge === 'string' ? raw.challenge : undefined,
    mutator: typeof raw.mutator === 'string' ? raw.mutator : undefined,
    day: typeof raw.day === 'string' ? raw.day : undefined,
  };
}

function decodeGear(data: Record<string, unknown>, state: GameState): void {
  state.gearDust = int(data.gearDust, 'gearDust', 0, Number.MAX_SAFE_INTEGER);
  if (!Array.isArray(data.chestPity) || data.chestPity.length !== CHEST_TIERS.length) throw new SaveError('Invalid chestPity');
  state.chestPity = data.chestPity.map((v, i) => int(v, `chestPity.${i}`, 0, 1_000_000));
  if (!isObj(data.codex)) throw new SaveError('Invalid codex');
  const codex: Record<string, number> = {};
  for (const [id, rarity] of Object.entries(data.codex)) {
    if (!getItemBase(id)) continue;
    codex[id] = int(rarity, `codex.${id}`, 0, (1 << RARITIES.length) - 1);
  }
  state.codex = codex;
  if (!Array.isArray(data.codexClaimed)) throw new SaveError('Invalid codexClaimed');
  state.codexClaimed = [...new Set(data.codexClaimed.map((v, i) => int(v, `codexClaimed.${i}`, 0, 100)))];
  if (!Array.isArray(data.loadouts)) throw new SaveError('Invalid loadouts');
  state.loadouts = Array.from({ length: 3 }, (_, i) => {
    const raw = (data.loadouts as unknown[])[i];
    if (!isObj(raw) || !isObj(raw.uids)) return null;
    const uids: Partial<Record<Slot, number>> = {};
    for (const slot of SLOTS) if (raw.uids[slot] !== undefined) uids[slot] = int(raw.uids[slot], `loadouts.${i}.${slot}`, 1);
    return { name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : `Loadout ${i + 1}`, uids };
  });
  const auto = isObj(data.autoSalvage) ? data.autoSalvage : {};
  state.autoSalvage = {
    enabled: auto.enabled === true,
    maxRarity: typeof auto.maxRarity === 'number' && Number.isInteger(auto.maxRarity) ? Math.max(0, Math.min(3, auto.maxRarity)) : 1,
  };
}

/** Settings are user preferences: invalid or missing entries fall back to defaults instead of failing the load. */
export function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isObj(raw)) return d;
  const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
  const vol = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
  return {
    screenShake: flag(raw.screenShake, d.screenShake),
    coinSound: flag(raw.coinSound, d.coinSound),
    reducedEffects: flag(raw.reducedEffects, d.reducedEffects),
    animatedBackgrounds: flag(raw.animatedBackgrounds, d.animatedBackgrounds),
    damageNumbers: flag(raw.damageNumbers, d.damageNumbers),
    sfxVolume: vol(raw.sfxVolume, d.sfxVolume),
    musicVolume: vol(raw.musicVolume, d.musicVolume),
    notation: raw.notation === 'scientific' ? 'scientific' : 'letters',
    musicStyle: isMusicStyleId(raw.musicStyle) ? raw.musicStyle : d.musicStyle,
    musicTrack: isMusicTrackId(raw.musicTrack) ? raw.musicTrack : d.musicTrack,
    tapSound: isTapSound(raw.tapSound) ? raw.tapSound : d.tapSound,
    autoBoss: flag(raw.autoBoss, d.autoBoss),
    autoTap: flag(raw.autoTap, d.autoTap),
    reminders: flag(raw.reminders, d.reminders),
  };
}

function decodeCompanions(raw: unknown): Record<string, number> {
  if (!isObj(raw)) throw new SaveError('Invalid companions');
  const known = new Set(COMPANIONS.map((c) => c.id));
  const out: Record<string, number> = {};
  for (const [id, level] of Object.entries(raw)) {
    if (!known.has(id)) throw new SaveError(`Unknown companion ${id}`);
    out[id] = int(level, `companions.${id}`, 1, 1_000_000_000);
  }
  return out;
}

function decodeArcade(raw: unknown): ArcadeState {
  if (!isObj(raw) || !isObj(raw.best)) throw new SaveError('Invalid arcade');
  const energy = raw.energy;
  if (typeof energy !== 'number' || !Number.isFinite(energy) || energy < 0 || energy > BALANCE.arcade.maxEnergy) throw new SaveError('Invalid arcade.energy');
  const best = { orbs: 0, runes: 0, strike: 0, dash: 0 } as Record<ArcadeKind, number>;
  for (const kind of ARCADE_KINDS) best[kind] = raw.best[kind] === undefined ? 0 : int(raw.best[kind], `arcade.best.${kind}`, 0, 100);
  return { energy, best, plays: int(raw.plays, 'arcade.plays', 0, 1_000_000_000) };
}

function decodePaths(raw: unknown): Record<string, number> {
  if (!isObj(raw)) throw new SaveError('Invalid paths');
  const out: Record<string, number> = {};
  for (const [id, level] of Object.entries(raw)) {
    const node = getPathNode(id);
    if (!node) throw new SaveError(`Unknown path node ${id}`);
    out[id] = int(level, `paths.${id}`, 1, node.maxLevel);
  }
  return out;
}

function decodeSpecialsSeen(raw: unknown): SpecialKind[] {
  if (!Array.isArray(raw)) throw new SaveError('Invalid specialsSeen');
  const out: SpecialKind[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || !(SPECIAL_KINDS as readonly string[]).includes(id)) throw new SaveError(`Unknown special ${String(id)}`);
    if (!out.includes(id as SpecialKind)) out.push(id as SpecialKind);
  }
  return out;
}

function decodeAchievementsClaimed(raw: unknown): string[] {
  if (!Array.isArray(raw)) throw new SaveError('Invalid achievementsClaimed');
  const known = new Set(ACHIEVEMENTS.map((a) => a.id));
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id === 'string' && id.startsWith('crafting-')) continue;
    if (typeof id !== 'string' || !known.has(id)) throw new SaveError(`Unknown achievement ${String(id)}`);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** A bad daily record only costs the streak, never the save. */
function decodeDaily(raw: unknown): DailyLogin {
  if (!isObj(raw)) return emptyDailyLogin();
  const ok = (v: unknown, min: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v < 1e9;
  if (!ok(raw.lastDay, -1) || !ok(raw.streak, 0)) return emptyDailyLogin();
  return { lastDay: raw.lastDay as number, streak: raw.streak as number };
}

function decodeQuestPeriod(raw: unknown, field: string): QuestPeriod {
  if (!isObj(raw)) throw new SaveError(`Invalid ${field}`);
  if (typeof raw.key !== 'string' || raw.key.length > 32) throw new SaveError(`Invalid ${field}.key`);
  if (!isObj(raw.progress) || !Array.isArray(raw.claimed)) throw new SaveError(`Invalid ${field}`);
  const progress: Record<string, number> = {};
  for (const [id, value] of Object.entries(raw.progress)) progress[id] = int(value, `${field}.progress.${id}`, 0, 1_000_000_000);
  const claimed = raw.claimed.map((id, i) => {
    if (typeof id !== 'string') throw new SaveError(`Invalid ${field}.claimed[${i}]`);
    return id;
  });
  // Saves from before the board remembered its stage keep the older quests until the next reset.
  const stage = typeof raw.stage === 'number' && Number.isFinite(raw.stage) ? Math.max(1, Math.floor(raw.stage)) : 1;
  return { key: raw.key, progress, claimed, stage };
}

function decodeAbilities(raw: unknown): Record<string, AbilityRuntime> {
  if (!isObj(raw)) throw new SaveError('Invalid abilities');
  const out: Record<string, AbilityRuntime> = {};
  for (const [id, value] of Object.entries(raw)) {
    if (!getAbilityDef(id)) throw new SaveError(`Unknown ability ${id}`);
    if (!isObj(value)) throw new SaveError(`Invalid ability ${id}`);
    out[id] = {
      level: int(value.level, `abilities.${id}.level`, 0, BALANCE.abilities.maxLevel),
      cooldown: finite(value.cooldown, `abilities.${id}.cooldown`),
      active: finite(value.active, `abilities.${id}.active`),
    };
  }
  return out;
}

interface DecodeLimits {
  maxGuardianLevel: number;
  monstersPerStage: number;
}

function decodeRunFields(data: Record<string, unknown>, limits: DecodeLimits): RunFields {
  const stage = int(data.stage, 'stage', 1, 1_000_000_000);
  const highestStage = Math.max(int(data.highestStage, 'highestStage', 1, 1_000_000_000), stage);
  if (!Array.isArray(data.inventory) || data.inventory.length > MAX_INVENTORY) throw new SaveError('Invalid inventory');
  if (!isObj(data.equipped)) throw new SaveError('Invalid equipped');
  const equipped: Partial<Record<Slot, Item>> = {};
  for (const [slot, item] of Object.entries(data.equipped)) {
    if (!(SLOTS as readonly string[]).includes(slot)) throw new SaveError(`Unknown slot ${slot}`);
    const decoded = decodeItem(item, `equipped.${slot}`);
    if (decoded.slot !== slot) throw new SaveError(`Item in wrong slot ${slot}`);
    equipped[slot as Slot] = decoded;
  }
  return {
    stage,
    highestStage,
    killsThisStage: int(data.killsThisStage, 'killsThisStage', 0, limits.monstersPerStage),
    bossFailed: bool(data.bossFailed, 'bossFailed'),
    farmKillsSinceFail: int(data.farmKillsSinceFail, 'farmKillsSinceFail', 0),
    gold: dec(data.gold, 'gold'),
    guardianLevel: int(data.guardianLevel, 'guardianLevel', 1, limits.maxGuardianLevel),
    companions: decodeCompanions(data.companions),
    mana: finite(data.mana, 'mana'),
    inventory: data.inventory.map((item, i) => decodeItem(item, `inventory[${i}]`)),
    equipped,
    abilities: decodeAbilities(data.abilities),
  };
}

function decodeTowers(raw: unknown): Record<TowerMode, TowerRecord> {
  if (!isObj(raw)) throw new SaveError('Invalid towers');
  const record = (value: unknown, field: string): TowerRecord => {
    if (!isObj(value)) throw new SaveError(`Invalid ${field}`);
    return {
      best: int(value.best, `${field}.best`, 0, TOWER_ENDLESS_TOP),
      clears: int(value.clears, `${field}.clears`, 0, 1_000_000_000),
      attempts: int(value.attempts, `${field}.attempts`, 0, 1_000_000_000),
    };
  };
  return { normal: record(raw.normal, 'towers.normal'), hard: record(raw.hard, 'towers.hard'), mythic: record(raw.mythic, 'towers.mythic') };
}

function decodeTitles(raw: unknown): string[] {
  if (!Array.isArray(raw)) throw new SaveError('Invalid titles');
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || !getTitleDef(id)) throw new SaveError(`Unknown title ${String(id)}`);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

function decodeLastTower(raw: unknown): TowerResult | null {
  if (raw === null || raw === undefined) return null;
  if (!isObj(raw)) throw new SaveError('Invalid lastTower');
  if (!(TOWER_MODES as readonly string[]).includes(raw.mode as string)) throw new SaveError('Unknown lastTower mode');
  if (raw.reason !== 'defeated' && raw.reason !== 'left' && raw.reason !== 'cleared') throw new SaveError('Invalid lastTower reason');
  return {
    mode: raw.mode as TowerMode,
    floor: int(raw.floor, 'lastTower.floor', 1, TOWER_ENDLESS_TOP),
    newFloors: int(raw.newFloors, 'lastTower.newFloors', 0, TOWER_ENDLESS_TOP),
    crystals: int(raw.crystals, 'lastTower.crystals', 0, 1_000_000_000),
    reason: raw.reason,
  };
}

/** Purchase records: transaction ids are short strings of digits or letters; flags are booleans. */
function decodeCalendar(raw: unknown): GameState['calendar'] {
  if (!isObj(raw)) return { filled: 0, cycles: 0 };
  const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  return { filled: n(raw.filled, BALANCE.calendar.days - 1), cycles: n(raw.cycles, 100_000) };
}

function decodeOnboarding(raw: unknown): GameState['onboarding'] {
  if (!isObj(raw)) return { paid: [], menuOpen: [], menuNew: [], tips: [] };
  const list = <T>(v: unknown, ok: (x: unknown) => x is T): T[] => (Array.isArray(v) ? [...new Set(v.filter(ok))] : []);
  const menuOpen = list(raw.menuOpen, isMenuPlaceId);
  return { paid: list(raw.paid, isFirstStepId), menuOpen, menuNew: list(raw.menuNew, isMenuPlaceId).filter((id) => menuOpen.includes(id)), tips: list(raw.tips, isFlowTipId) };
}

function decodeWorldBossPaid(raw: unknown): GameState['worldBossPaid'] {
  const out: GameState['worldBossPaid'] = {};
  if (!isObj(raw)) return out;
  for (const [key, v] of Object.entries(raw)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && typeof v === 'number' && Number.isFinite(v)) out[key] = Math.max(0, Math.min(1000, Math.floor(v)));
  }
  return out;
}

function decodeGuardianStars(raw: unknown): GameState['guardianStars'] {
  const out: GameState['guardianStars'] = {};
  if (!isObj(raw)) return out;
  const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  for (const [id, v] of Object.entries(raw)) {
    if (!getCharacter(id) || !isObj(v)) continue;
    out[id] = { kills: n(v.kills, 1e12), dups: n(v.dups, BALANCE.guardianStars.max) };
  }
  return out;
}

function decodePurchases(raw: unknown): GameState['purchases'] {
  const ids = (v: unknown): string[] =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && /^[A-Za-z0-9._:-]{1,64}$/.test(x)))].slice(-1000) : [];
  if (!isObj(raw)) return { applied: [], revoked: [], supporter: false, starter: false };
  return { applied: ids(raw.applied), revoked: ids(raw.revoked), supporter: raw.supporter === true, starter: raw.starter === true };
}

function decodeCosmetics(raw: unknown): Cosmetics {
  if (!isObj(raw) || !Array.isArray(raw.owned)) throw new SaveError('Invalid cosmetics');
  const owned: string[] = [];
  for (const id of raw.owned) {
    if (typeof id !== 'string' || !getSlashTrail(id)) throw new SaveError(`Unknown slash trail ${String(id)}`);
    if (!owned.includes(id)) owned.push(id);
  }
  if (!owned.includes(DEFAULT_SLASH_TRAIL)) owned.unshift(DEFAULT_SLASH_TRAIL);
  if (typeof raw.equippedTrail !== 'string' || !owned.includes(raw.equippedTrail)) {
    throw new SaveError('Equipped slash trail is not owned');
  }
  const character = isCharacterId(raw.character) ? raw.character : undefined;
  const shownCompanions = Array.isArray(raw.shownCompanions)
    ? [...new Set(raw.shownCompanions.filter((id): id is string => typeof id === 'string' && COMPANIONS.some((c) => c.id === id)))].slice(0, MAX_SHOWN_COMPANIONS)
    : undefined;
  const exclusive = Array.isArray(raw.exclusive)
    ? [...new Set(raw.exclusive.filter((id): id is string => typeof id === 'string' && !!getExclusiveCosmetic(id)))]
    : [];
  const wear = (kind: ExclusiveCosmeticKind): string | undefined => {
    const id = raw[kind];
    if (typeof id !== 'string') return undefined;
    const def = getExclusiveCosmetic(id);
    return def && def.kind === kind && exclusive.includes(id) ? id : undefined;
  };
  const guardianAura = wear('guardianAura');
  const profileBorder = wear('profileBorder');
  const weaponSkin = wear('weaponSkin');
  const heldWeapon = wear('heldWeapon');
  const starterDef = typeof raw.starter === 'string' ? getCharacter(raw.starter) : undefined;
  const starter = starterDef?.unlock.kind === 'starter' ? starterDef.id : undefined;
  const guardians = Array.isArray(raw.guardians)
    ? [...new Set(raw.guardians.filter((id): id is string => typeof id === 'string' && getCharacter(id)?.unlock.kind === 'vault'))]
    : [];
  return {
    owned,
    equippedTrail: raw.equippedTrail,
    ...(character ? { character } : {}),
    ...(shownCompanions ? { shownCompanions } : {}),
    ...(exclusive.length ? { exclusive } : {}),
    ...(guardianAura ? { guardianAura } : {}),
    ...(profileBorder ? { profileBorder } : {}),
    ...(weaponSkin ? { weaponSkin } : {}),
    ...(heldWeapon ? { heldWeapon } : {}),
    ...(starter ? { starter } : {}),
    ...(guardians.length ? { guardians } : {}),
  };
}

export function decodeSave(
  raw: string,
  maxGuardianLevel: number,
  monstersPerStage: number,
): GameState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SaveError('Save is not valid JSON');
  }
  if (!isObj(parsed) || parsed.game !== 'tap-guardians') throw new SaveError('Not a Tap Guardians save');
  const version = int(parsed.version, 'version', 1);
  if (version > SAVE_VERSION) throw new SaveError(`Save version ${version} is newer than this build`);
  if (!isObj(parsed.data)) throw new SaveError('Missing save data');
  if (typeof parsed.checksum !== 'string' || parsed.checksum !== checksumOf(parsed.data)) {
    throw new SaveError('Checksum mismatch');
  }
  // Some older cloud rows were stamped past v22 without gear fields. If gearDust is missing,
  // re-run migrations from v22 so those saves still load instead of failing adopt/sync.
  let from = version;
  if (version > 22 && typeof (parsed.data as { gearDust?: unknown }).gearDust !== 'number') from = 22;
  const data = migrate(parsed.data, from);
  const stats = isObj(data.stats) ? data.stats : null;
  if (!stats) throw new SaveError('Missing stats');
  const limits: DecodeLimits = { maxGuardianLevel, monstersPerStage };

  const state = createInitialState();
  Object.assign(state, decodeRunFields(data, limits));
  state.realmCrystals = dec(data.realmCrystals, 'realmCrystals');
  state.vaultSigils = int(data.vaultSigils, 'vaultSigils', 0, 1_000_000_000);
  state.purchases = decodePurchases(data.purchases);
  state.calendar = decodeCalendar(data.calendar);
  state.guardianStars = decodeGuardianStars(data.guardianStars);
  state.worldBossPaid = decodeWorldBossPaid(data.worldBossPaid);
  state.onboarding = decodeOnboarding(data.onboarding);
  state.vaultPity = typeof data.vaultPity === 'number' && Number.isFinite(data.vaultPity) ? Math.max(0, Math.min(1000, Math.floor(data.vaultPity))) : 0;
  decodeGear(data, state);
  state.riftProfile = decodeRiftProfile(data.riftProfile);
  state.seasonEvent = decodeSeasonEvent(data.seasonEvent);
  state.raidProgress = decodeRaidProgress(data.raidProgress);
  state.ascensions = typeof data.ascensions === 'number' && Number.isInteger(data.ascensions) ? Math.max(0, Math.min(10_000, data.ascensions)) : 0;
  state.evolutions = decodeEvolutions(data.evolutions);
  state.essenceToday =
    isObj(data.essenceToday) && typeof data.essenceToday.day === 'string' && typeof data.essenceToday.amount === 'number'
      ? { day: data.essenceToday.day.slice(0, 10), amount: Math.max(0, Math.floor(data.essenceToday.amount)) }
      : { day: '', amount: 0 };
  state.bestiary = decodeBestiary(data.bestiary);
  state.arena = decodeArena(data.arena);
  state.guardianMilestones = Array.isArray(data.guardianMilestones)
    ? [...new Set(data.guardianMilestones.filter((n): n is number => typeof n === 'number' && isGuardianMilestone(n)))]
    : [];
  state.corruptionSeals = Array.isArray(data.corruptionSeals)
    ? [...new Set(data.corruptionSeals.filter((id): id is string => typeof id === 'string' && isSealId(id)))]
    : [];
  state.evolutionEssence = typeof data.evolutionEssence === 'number' && Number.isFinite(data.evolutionEssence) ? Math.max(0, Math.min(1e9, Math.floor(data.evolutionEssence))) : 0;
  state.pastRebirths = typeof data.pastRebirths === 'number' && Number.isInteger(data.pastRebirths) ? Math.max(0, data.pastRebirths) : 0;
  state.starsEarned = typeof data.starsEarned === 'number' && Number.isFinite(data.starsEarned) ? Math.max(0, Math.floor(data.starsEarned)) : 0;
  state.constellations = decodeConstellations(data.constellations);
  state.rift = decodeRiftRun(data.rift);
  state.fragments = dec(data.fragments, 'fragments');
  state.rebirths = int(data.rebirths, 'rebirths', 0, 1_000_000);
  state.keys = decodeKeys(data.keys);
  state.paths = decodePaths(data.paths);
  state.arcade = decodeArcade(data.arcade);
  state.skillPointsEarned = int(data.skillPointsEarned, 'skillPointsEarned', 0, 1_000_000_000);
  if (skillPointsSpent(state.paths) > state.skillPointsEarned) throw new SaveError('Skill tree costs more than the points earned');
  state.specialsSeen = decodeSpecialsSeen(data.specialsSeen);
  state.achievementsClaimed = decodeAchievementsClaimed(data.achievementsClaimed);
  if (!isObj(data.quests)) throw new SaveError('Invalid quests');
  state.quests = {
    daily: decodeQuestPeriod(data.quests.daily, 'quests.daily'),
    weekly: decodeQuestPeriod(data.quests.weekly, 'quests.weekly'),
  };
  state.daily = decodeDaily(data.daily);
  state.tower = null;
  state.towers = decodeTowers(data.towers);
  state.lastTower = decodeLastTower(data.lastTower);
  state.titles = decodeTitles(data.titles);
  state.cosmetics = decodeCosmetics(data.cosmetics);
  state.stats = {
    ...emptyStats(),
    taps: int(stats.taps, 'stats.taps', 0),
    kills: int(stats.kills, 'stats.kills', 0),
    bossesDefeated: int(stats.bossesDefeated, 'stats.bossesDefeated', 0),
    bossesFailed: int(stats.bossesFailed, 'stats.bossesFailed', 0),
    crits: int(stats.crits, 'stats.crits', 0),
    totalGoldEarned: dec(stats.totalGoldEarned, 'stats.totalGoldEarned'),
    playTimeSeconds: finite(stats.playTimeSeconds, 'stats.playTimeSeconds'),
    itemsFound: int(stats.itemsFound, 'stats.itemsFound', 0),
    rareFinds: int(stats.rareFinds, 'stats.rareFinds', 0),
    itemsCrafted: int(stats.itemsCrafted, 'stats.itemsCrafted', 0),
    chestsOpened: int(stats.chestsOpened, 'stats.chestsOpened', 0),
    companionStrikes: int(stats.companionStrikes, 'stats.companionStrikes', 0),
    abilitiesUsed: int(stats.abilitiesUsed, 'stats.abilitiesUsed', 0),
    offlineKills: int(stats.offlineKills, 'stats.offlineKills', 0),
    legendaryFinds: int(stats.legendaryFinds, 'stats.legendaryFinds', 0),
    specialsDefeated: int(stats.specialsDefeated, 'stats.specialsDefeated', 0),
    questsCompleted: int(stats.questsCompleted, 'stats.questsCompleted', 0),
  };
  state.settings = sanitizeSettings(data.settings);
  state.createdAt = finite(data.createdAt, 'createdAt');
  const uids = [...state.inventory, ...Object.values(state.equipped)].map((i) => i?.uid ?? 0);
  state.nextItemUid = Math.max(int(data.nextItemUid, 'nextItemUid', 1), ...uids.map((u) => u + 1));
  sanitizeVaultCosmetics(state);
  return state;
}

/** Keeps only known realm monsters, with whole, non-negative kills and a claimed rank no higher than reached. */
function decodeBestiary(raw: unknown): Record<string, BestiaryRecord> {
  const out: Record<string, BestiaryRecord> = {};
  if (!isObj(raw)) return out;
  for (const [id, rec] of Object.entries(raw)) {
    const entry = getBestiaryEntry(id);
    if (!entry || !isObj(rec)) continue;
    const kills = typeof rec.kills === 'number' && Number.isFinite(rec.kills) ? Math.max(0, Math.min(1e12, Math.floor(rec.kills))) : 0;
    const claimedRaw = typeof rec.claimed === 'number' && Number.isFinite(rec.claimed) ? Math.floor(rec.claimed) : 0;
    const claimed = Math.max(0, Math.min(claimedRaw, bestiaryRank(entry, kills)));
    if (kills > 0) out[id] = { kills, claimed };
  }
  return out;
}

/** Whole, bounded numbers; only known companions in the team; only known shop items. */
function decodeArena(raw: unknown): ArenaState {
  const out = createArenaState();
  if (!isObj(raw)) return out;
  const int = (v: unknown, min: number, max: number, dflt: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : dflt);
  out.rating = int(raw.rating, 0, 5000, out.rating);
  out.best = Math.max(out.rating, int(raw.best, 0, 5000, out.rating));
  out.tokens = int(raw.tokens, 0, 1e9, 0);
  out.wins = int(raw.wins, 0, 1e9, 0);
  out.losses = int(raw.losses, 0, 1e9, 0);
  out.streak = int(raw.streak, 0, 1e6, 0);
  out.team = Array.isArray(raw.team) ? [...new Set(raw.team.filter((id): id is string => typeof id === 'string' && !!getCompanionDef(id)))].slice(0, 3) : [];
  out.day = typeof raw.day === 'string' ? raw.day.slice(0, 16) : '';
  out.fights = int(raw.fights, 0, 1000, 0);
  out.offerSeed = int(raw.offerSeed, 1, 2 ** 31 - 1, 1);
  const p = raw.pending;
  out.pending =
    isObj(p) && (p.difficulty === 'easy' || p.difficulty === 'fair' || p.difficulty === 'hard') ? { difficulty: p.difficulty, rating: int(p.rating, 0, 5000, out.rating) } : null;
  out.boughtDay = typeof raw.boughtDay === 'string' ? raw.boughtDay.slice(0, 16) : '';
  if (isObj(raw.bought)) for (const [id, n] of Object.entries(raw.bought)) if (getArenaShopItem(id)) out.bought[id] = int(n, 0, 1000, 0);
  out.bestWin = decodeReplay(raw.bestWin);
  const id = (v: unknown, re: RegExp) => (typeof v === 'string' && re.test(v) ? v : '');
  out.season = id(raw.season, /^\d{4}-\d{2}$/);
  out.seasonBest = Math.max(out.rating, int(raw.seasonBest, 0, 5000, out.rating));
  out.seasonFights = int(raw.seasonFights, 0, 1e6, 0);
  out.week = id(raw.week, /^\d{4}-W\d{2}$/);
  out.weekBest = Math.max(out.rating, int(raw.weekBest, 0, 5000, out.rating));
  out.weekFights = int(raw.weekFights, 0, 1e6, 0);
  const leagues = new Set<string>(LEAGUES.map((l) => l.id));
  out.seasons = Array.isArray(raw.seasons)
    ? raw.seasons
        .filter((x): x is Record<string, unknown> => isObj(x) && typeof x.league === 'string' && leagues.has(x.league))
        .map((x) => ({ id: id(x.id, /^\d{4}-\d{2}$/), best: int(x.best, 0, 5000, 0), league: x.league as string }))
        .filter((x) => x.id)
        .slice(0, 12)
    : [];
  const lp = raw.lastPayout;
  out.lastPayout =
    isObj(lp) && (lp.kind === 'season' || lp.kind === 'week') && typeof lp.league === 'string' && leagues.has(lp.league)
      ? {
          kind: lp.kind,
          id: typeof lp.id === 'string' ? lp.id.slice(0, 10) : '',
          league: lp.league,
          tokens: int(lp.tokens, 0, 1e6, 0),
          title: typeof lp.title === 'string' && getTitleDef(lp.title) ? lp.title : null,
          cosmetic: typeof lp.cosmetic === 'string' && getExclusiveCosmetic(lp.cosmetic) ? lp.cosmetic : null,
          rating: lp.rating === null ? null : int(lp.rating, 0, 5000, out.rating),
        }
      : null;
  out.history = Array.isArray(raw.history)
    ? raw.history
        .filter((x): x is Record<string, unknown> => isObj(x) && typeof x.opponent === 'string')
        .slice(0, 20)
        .map((x) => ({
          at: int(x.at, 0, 1e14, 0),
          kind: x.kind === 'challenge' ? ('challenge' as const) : ('ranked' as const),
          opponent: (x.opponent as string).slice(0, 24),
          guardian: typeof x.guardian === 'string' ? x.guardian.slice(0, 40) : '',
          rating: int(x.rating, 0, 5000, 0),
          won: x.won === true,
          delta: int(x.delta, -500, 500, 0),
          difficulty: x.difficulty === 'easy' || x.difficulty === 'fair' || x.difficulty === 'hard' ? x.difficulty : null,
          player: x.player === true,
          ...(typeof x.foeId === 'string' && UUID_RE.test(x.foeId) ? { foeId: x.foeId } : {}),
        }))
    : [];
  const seenFriends = new Set<string>();
  out.friends = Array.isArray(raw.friends)
    ? raw.friends
        .filter((x): x is Record<string, unknown> => isObj(x) && typeof x.id === 'string' && UUID_RE.test(x.id) && !seenFriends.has(x.id) && !!seenFriends.add(x.id))
        .slice(0, 30)
        .map((x) => ({
          id: x.id as string,
          name: typeof x.name === 'string' && x.name ? x.name.slice(0, 16) : 'Guardian',
          rating: int(x.rating, 0, 5000, 1000),
          guardian: typeof x.guardian === 'string' ? x.guardian.slice(0, 40) : '',
          added: int(x.added, 0, 1e14, 0),
        }))
    : [];
  return out;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function decodeArenaTeam(raw: unknown): ArenaTeam | null {
  if (!isObj(raw) || !Array.isArray(raw.fighters) || raw.fighters.length !== 4) return null;
  const fighters: ArenaFighter[] = [];
  for (const [i, f] of raw.fighters.entries()) {
    if (!isObj(f)) return null;
    const kind = i === 0 ? 'guardian' : 'companion';
    if (f.kind !== kind || typeof f.id !== 'string') return null;
    if (kind === 'guardian' ? !getCharacter(f.id) : !getCompanionDef(f.id)) return null;
    const stars = typeof f.stars === 'number' ? Math.max(0, Math.min(8, Math.round(f.stars))) : 1;
    const evolution = typeof f.evolution === 'number' ? Math.max(1, Math.min(3, Math.round(f.evolution))) : 1;
    fighters.push({ kind, id: f.id, stars, evolution });
  }
  return { name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : '', fighters };
}

/** A replay is kept only whole: two valid teams, a seed, a bot and well-formed inputs. */
function decodeReplay(raw: unknown): ArenaReplayRecord | null {
  if (!isObj(raw)) return null;
  const player = decodeArenaTeam(raw.player);
  const enemy = decodeArenaTeam(raw.enemy);
  const bot = raw.bot;
  const inputs = raw.inputs;
  if (!player || !enemy || !isObj(bot) || !Array.isArray(inputs) || inputs.length % 3 !== 0 || inputs.length > 6000) return null;
  if (!inputs.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 100000)) return null;
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  return {
    at: num(raw.at, 0),
    opponent: typeof raw.opponent === 'string' ? raw.opponent.slice(0, 40) : '',
    rating: Math.round(num(raw.rating, 0)),
    seed: Math.floor(num(raw.seed, 1)) >>> 0,
    player,
    enemy,
    bot: { tapsPerSecond: Math.max(0, Math.min(20, num(bot.tapsPerSecond, 2))), reaction: Math.max(0.05, Math.min(10, num(bot.reaction, 1))) },
    inputs: inputs as number[],
  };
}

