import { Decimal } from '../core/bignum';
import type { Notation } from '../core/format';

export interface Settings {
  screenShake: boolean;
  reducedEffects: boolean;
  damageNumbers: boolean;
  /** 0..1 */
  sfxVolume: number;
  /** 0..1 */
  musicVolume: number;
  notation: Notation;
  autoBoss: boolean;
}

export function defaultSettings(): Settings {
  return {
    screenShake: true,
    reducedEffects: false,
    damageNumbers: true,
    sfxVolume: 0.7,
    musicVolume: 0.45,
    notation: 'letters',
    autoBoss: true,
  };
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
}

export interface BossState {
  active: boolean;
  timeLeft: number;
  duration: number;
}

export interface Stats {
  taps: number;
  kills: number;
  bossesDefeated: number;
  bossesFailed: number;
  crits: number;
  totalGoldEarned: Decimal;
  playTimeSeconds: number;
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
  guardianLevel: number;
  monster: MonsterState | null;
  boss: BossState;
  stats: Stats;
  settings: Settings;
  createdAt: number;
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
    guardianLevel: 1,
    monster: null,
    boss: { active: false, timeLeft: 0, duration: 0 },
    stats: {
      taps: 0,
      kills: 0,
      bossesDefeated: 0,
      bossesFailed: 0,
      crits: 0,
      totalGoldEarned: new Decimal(0),
      playTimeSeconds: 0,
    },
    settings: defaultSettings(),
    createdAt: now,
  };
}
