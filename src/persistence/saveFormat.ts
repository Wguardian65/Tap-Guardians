import { parseDecimal, serializeDecimal } from '../core/bignum';
import { hashString } from '../core/rng';
import { createInitialState, defaultSettings, type GameState, type Settings } from '../simulation/state';

export const SAVE_VERSION = 1;

/** Serialized, versioned shape. Large numbers are stored as strings so nothing passes through float64. */
export interface SaveDataV1 {
  stage: number;
  highestStage: number;
  killsThisStage: number;
  bossFailed: boolean;
  farmKillsSinceFail: number;
  gold: string;
  realmCrystals: string;
  guardianLevel: number;
  stats: {
    taps: number;
    kills: number;
    bossesDefeated: number;
    bossesFailed: number;
    crits: number;
    totalGoldEarned: string;
    playTimeSeconds: number;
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

export function toSaveData(state: GameState): SaveDataV1 {
  return {
    stage: state.stage,
    highestStage: state.highestStage,
    killsThisStage: state.killsThisStage,
    bossFailed: state.bossFailed,
    farmKillsSinceFail: state.farmKillsSinceFail,
    gold: serializeDecimal(state.gold),
    realmCrystals: serializeDecimal(state.realmCrystals),
    guardianLevel: state.guardianLevel,
    stats: {
      taps: state.stats.taps,
      kills: state.stats.kills,
      bossesDefeated: state.stats.bossesDefeated,
      bossesFailed: state.stats.bossesFailed,
      crits: state.stats.crits,
      totalGoldEarned: serializeDecimal(state.stats.totalGoldEarned),
      playTimeSeconds: state.stats.playTimeSeconds,
    },
    settings: { ...state.settings },
    createdAt: state.createdAt,
  };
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
export const MIGRATIONS: Record<number, Migration> = {};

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

/** Settings are user preferences: invalid or missing entries fall back to defaults instead of failing the load. */
export function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isObj(raw)) return d;
  const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
  const vol = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
  return {
    screenShake: bool(raw.screenShake, d.screenShake),
    reducedEffects: bool(raw.reducedEffects, d.reducedEffects),
    damageNumbers: bool(raw.damageNumbers, d.damageNumbers),
    sfxVolume: vol(raw.sfxVolume, d.sfxVolume),
    musicVolume: vol(raw.musicVolume, d.musicVolume),
    notation: raw.notation === 'scientific' ? 'scientific' : 'letters',
    autoBoss: bool(raw.autoBoss, d.autoBoss),
  };
}

export function decodeSave(raw: string, maxGuardianLevel: number, monstersPerStage: number): GameState {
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
  const data = migrate(parsed.data, version);
  const stats = isObj(data.stats) ? data.stats : null;
  if (!stats) throw new SaveError('Missing stats');

  const state = createInitialState();
  state.stage = int(data.stage, 'stage', 1, 1_000_000_000);
  state.highestStage = int(data.highestStage, 'highestStage', 1, 1_000_000_000);
  if (state.highestStage < state.stage) state.highestStage = state.stage;
  state.killsThisStage = int(data.killsThisStage, 'killsThisStage', 0, monstersPerStage);
  if (typeof data.bossFailed !== 'boolean') throw new SaveError('Invalid bossFailed');
  state.bossFailed = data.bossFailed;
  state.farmKillsSinceFail = int(data.farmKillsSinceFail, 'farmKillsSinceFail', 0);
  state.gold = dec(data.gold, 'gold');
  state.realmCrystals = dec(data.realmCrystals, 'realmCrystals');
  state.guardianLevel = int(data.guardianLevel, 'guardianLevel', 1, maxGuardianLevel);
  state.stats = {
    taps: int(stats.taps, 'stats.taps', 0),
    kills: int(stats.kills, 'stats.kills', 0),
    bossesDefeated: int(stats.bossesDefeated, 'stats.bossesDefeated', 0),
    bossesFailed: int(stats.bossesFailed, 'stats.bossesFailed', 0),
    crits: int(stats.crits, 'stats.crits', 0),
    totalGoldEarned: dec(stats.totalGoldEarned, 'stats.totalGoldEarned'),
    playTimeSeconds: finite(stats.playTimeSeconds, 'stats.playTimeSeconds'),
  };
  state.settings = sanitizeSettings(data.settings);
  state.createdAt = finite(data.createdAt, 'createdAt');
  return state;
}
