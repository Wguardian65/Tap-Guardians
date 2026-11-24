import { BALANCE, type BalanceConfig } from '../config/balance';
import { rollTapDamage, TapLimiter } from '../combat/combat';
import { getMonsterDef } from '../content/monsters';
import { realmForStage, realmIndexForStage } from '../content/realms';
import { Decimal } from '../core/bignum';
import { Emitter } from '../core/events';
import { createRng, type Rng } from '../core/rng';
import {
  bossGold,
  bossHp,
  computeGuardianStats,
  monsterGold,
  monsterHp,
  neutralModifiers,
  quoteGuardianPurchase,
  type BuyMode,
  type GuardianStats,
  type PurchaseQuote,
  type StatModifiers,
} from '../economy/formulas';
import { createInitialState, type GameState, type MonsterState } from './state';

export interface SimEvents {
  monsterSpawned: { monster: MonsterState };
  monsterDamaged: { monster: MonsterState; amount: Decimal; crit: boolean };
  monsterKilled: { monster: MonsterState; gold: Decimal };
  /** A monster removed without a kill (boss timeout, retreat, or replaced by a boss challenge). */
  monsterDespawned: { monster: MonsterState; reason: 'bossTimeout' | 'retreat' | 'replaced' };
  bossStarted: { monster: MonsterState; duration: number };
  bossFailed: { reason: 'timeout' | 'retreat' };
  stageAdvanced: { from: number; to: number; realmChanged: boolean; newHighest: boolean };
  guardianUpgraded: { levels: number; level: number; cost: Decimal; weaponTierChanged: boolean };
  /** Fired after any change the save system should checkpoint (purchases, stage clears, boss results). */
  checkpoint: { reason: string };
}

export interface TapResult {
  damage: Decimal;
  crit: boolean;
  killed: boolean;
}

/**
 * Deterministic, render-free game simulation. All progression rules live here and are driven
 * by `tick(dt)` and player commands. Rendering and UI subscribe to `events`.
 */
export class GameSimulation {
  readonly events = new Emitter<SimEvents>();
  readonly cfg: BalanceConfig;
  state: GameState;
  private rng: Rng;
  private nextUid = 1;
  private limiter: TapLimiter;
  private lastRegularId: string | null = null;
  private modifiers: StatModifiers = neutralModifiers();
  private statsCache: { level: number; stats: GuardianStats } | null = null;

  constructor(options: { state?: GameState; cfg?: BalanceConfig; rng?: Rng } = {}) {
    this.cfg = options.cfg ?? BALANCE;
    this.state = options.state ?? createInitialState();
    this.rng = options.rng ?? createRng((Date.now() ^ 0x9e3779b9) >>> 0);
    this.limiter = new TapLimiter(this.cfg.input.maxTapsPerSecond);
  }

  /** Spawns the first monster. Call once after construction or after loading a save. */
  start(): void {
    this.state.monster = null;
    this.state.boss = { active: false, timeLeft: 0, duration: 0 };
    this.spawnNext();
  }

  get guardianStats(): GuardianStats {
    const level = this.state.guardianLevel;
    if (!this.statsCache || this.statsCache.level !== level) {
      this.statsCache = { level, stats: computeGuardianStats(level, this.modifiers, this.cfg) };
    }
    return this.statsCache.stats;
  }

  setModifiers(mods: StatModifiers): void {
    this.modifiers = mods;
    this.statsCache = null;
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
    const s = this.state;
    s.stats.playTimeSeconds += dt;
    this.limiter.refill(dt);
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
      if (m.isBoss && s.boss.active) {
        s.boss.timeLeft = Math.max(0, s.boss.timeLeft - dt);
        if (s.boss.timeLeft <= 0) this.failBoss('timeout');
      }
    } else if (m.phase === 'dying') {
      m.phaseTimer -= dt;
      if (m.phaseTimer <= 0) this.spawnNext();
    }
  }

  /** A player tap on the battlefield. Returns null when the tap is not valid (no live target or rate limited). */
  tap(): TapResult | null {
    const m = this.state.monster;
    if (!m || m.phase !== 'alive' || m.hp.lte(0)) return null;
    if (!this.limiter.tryConsume()) return null;
    const roll = rollTapDamage(this.guardianStats, this.rng);
    this.state.stats.taps++;
    if (roll.crit) this.state.stats.crits++;
    return { ...roll, killed: this.applyDamage(roll.damage, roll.crit) };
  }

  /** Applies damage from any source. Returns true if this damage killed the monster. */
  applyDamage(amount: Decimal, crit = false): boolean {
    const m = this.state.monster;
    if (!m || m.phase !== 'alive' || m.hp.lte(0)) return false;
    m.hp = Decimal.max(0, m.hp.sub(amount));
    this.events.emit('monsterDamaged', { monster: m, amount, crit });
    if (m.hp.lte(0)) {
      this.killMonster(m);
      return true;
    }
    return false;
  }

  private killMonster(m: MonsterState): void {
    if (m.rewarded) return;
    m.rewarded = true;
    m.phase = 'dying';
    m.phaseTimer = this.cfg.stage.deathSeconds;
    const s = this.state;
    s.gold = s.gold.add(m.goldReward);
    s.stats.totalGoldEarned = s.stats.totalGoldEarned.add(m.goldReward);
    s.stats.kills++;
    this.events.emit('monsterKilled', { monster: m, gold: m.goldReward });

    if (m.isBoss) {
      s.boss = { active: false, timeLeft: 0, duration: 0 };
      s.stats.bossesDefeated++;
      this.advanceStage();
    } else if (s.bossFailed) {
      s.farmKillsSinceFail++;
    } else {
      s.killsThisStage = Math.min(this.cfg.stage.monstersPerStage, s.killsThisStage + 1);
    }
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
    const m = this.state.monster;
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

  setAutoBoss(enabled: boolean): void {
    this.state.settings.autoBoss = enabled;
  }

  quoteGuardian(mode: BuyMode): PurchaseQuote {
    return quoteGuardianPurchase(this.state.guardianLevel, this.state.gold, mode, this.cfg);
  }

  buyGuardianLevels(mode: BuyMode): PurchaseQuote | null {
    const quote = this.quoteGuardian(mode);
    if (!quote.affordable || quote.levels <= 0 || this.state.gold.lt(quote.cost)) return null;
    const before = this.state.guardianLevel;
    const tierBefore = this.weaponTierFor(before);
    this.state.gold = this.state.gold.sub(quote.cost);
    this.state.guardianLevel = before + quote.levels;
    this.statsCache = null;
    this.events.emit('guardianUpgraded', {
      levels: quote.levels,
      level: this.state.guardianLevel,
      cost: quote.cost,
      weaponTierChanged: this.weaponTierFor(this.state.guardianLevel) !== tierBefore,
    });
    this.events.emit('checkpoint', { reason: 'purchase' });
    return quote;
  }

  private weaponTierFor(level: number): number {
    return this.cfg.guardian.weaponTierLevels.filter((t) => level >= t).length;
  }

  private spawnNext(): void {
    const s = this.state;
    s.monster = null;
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

  private spawnRegular(spawnSeconds: number): void {
    const s = this.state;
    const realm = this.realm;
    let pool = realm.monsters;
    if (pool.length > 1 && this.lastRegularId) pool = pool.filter((id) => id !== this.lastRegularId);
    const defId = pool[Math.floor(this.rng() * pool.length) % pool.length];
    this.lastRegularId = defId;
    const def = getMonsterDef(defId);
    const hp = monsterHp(s.stage, this.cfg);
    const monster: MonsterState = {
      uid: this.nextUid++,
      defId,
      name: def.name,
      realmId: realm.id,
      isBoss: false,
      stage: s.stage,
      maxHp: hp,
      hp,
      phase: 'spawning',
      phaseTimer: spawnSeconds,
      goldReward: monsterGold(s.stage, this.guardianStats.goldMultiplier, this.cfg),
      rewarded: false,
    };
    s.monster = monster;
    this.events.emit('monsterSpawned', { monster });
  }

  private spawnBoss(): void {
    const s = this.state;
    const realm = this.realm;
    const def = getMonsterDef(realm.boss);
    const hp = bossHp(s.stage, this.cfg);
    const monster: MonsterState = {
      uid: this.nextUid++,
      defId: def.id,
      name: def.name,
      realmId: realm.id,
      isBoss: true,
      stage: s.stage,
      maxHp: hp,
      hp,
      phase: 'spawning',
      phaseTimer: this.cfg.stage.bossSpawnSeconds,
      goldReward: bossGold(s.stage, this.guardianStats.goldMultiplier, this.cfg),
      rewarded: false,
    };
    s.monster = monster;
    const duration = this.cfg.stage.bossTimerSeconds;
    s.boss = { active: true, timeLeft: duration, duration };
    this.events.emit('monsterSpawned', { monster });
    this.events.emit('bossStarted', { monster, duration });
  }
}
