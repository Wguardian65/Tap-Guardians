import type { BalanceConfig } from '../config/balance';
import { ELITE_TRAITS, REALM_TRICKS, TRICK_ANSWER, type EliteTrait, type TrickDef } from '../content/battleFlow';
import { Decimal } from '../core/bignum';
import type { Rng } from '../core/rng';
import type { MonsterState } from './state';

export interface WeakPointState {
  /** Changes for each new weak point. */
  id: number;
  /** Offset from the monster's middle, as shares of its half width and half height. */
  x: number;
  y: number;
  timeLeft: number;
  window: number;
}

export interface BossTrickState {
  def: TrickDef;
  timeLeft: number;
  window: number;
  /** Taps still needed; zero when the answer is the weak point. */
  tapsLeft: number;
  tapsNeeded: number;
}

/** What the flow reports back to the simulation, which turns it into events, quests and staggers. */
export interface FlowHooks {
  furyStarted(seconds: number): void;
  furyEnded(): void;
  weakPointShown(): void;
  trickStarted(m: MonsterState, trick: BossTrickState): void;
  trickEnded(m: MonsterState, trick: BossTrickState, beaten: boolean): void;
}

/**
 * The combo and Fury, weak points and realm boss tricks of the main climb. Everything here lasts for a fight at most
 * and is never saved.
 */
export class BattleFlow {
  /** Combo hits so far, up to `combo.full`. */
  combo = 0;
  /** Seconds of Fury left. */
  fury = 0;
  weakPoint: WeakPointState | null = null;
  trick: BossTrickState | null = null;
  private idle = 0;
  private uid = -1;
  private nextWeak: number;
  private nextTrick = 0;
  /** This boss has not used its trick yet, so low health can set it off early. */
  private firstTrick = true;
  private weakIds = 0;
  private readonly cfg: BalanceConfig['flow'];
  private readonly realmBossEvery: number;
  private readonly rng: Rng;
  private readonly hooks: FlowHooks;

  constructor(cfg: BalanceConfig, rng: Rng, hooks: FlowHooks) {
    this.cfg = cfg.flow;
    this.realmBossEvery = cfg.stage.realmBossEvery;
    this.rng = rng;
    this.hooks = hooks;
    this.nextWeak = this.between(this.cfg.weakPoint.every);
  }

  /** Clears everything: a Tower climb, a raid or a Rebirth starts fresh. */
  reset(): void {
    if (this.fury > 0) this.hooks.furyEnded();
    this.combo = 0;
    this.fury = 0;
    this.idle = 0;
    this.weakPoint = null;
    this.trick = null;
  }

  /** The monster fell or fled: nothing of its fight may carry over to the next one. */
  monsterGone(): void {
    this.weakPoint = null;
    this.trick = null;
  }

  /** `busy`: the boss is winding up a blow or staggered, so no trick starts now. Returns health regained this step. */
  tick(dt: number, m: MonsterState, highestStage: number, busy: boolean): Decimal | null {
    if (m.uid !== this.uid) {
      this.uid = m.uid;
      this.weakPoint = null;
      this.trick = null;
      this.nextTrick = this.cfg.trick.firstSeconds;
      this.firstTrick = true;
      if (m.trait === 'armored') this.nextWeak = Math.min(this.nextWeak, this.cfg.weakPoint.armoredWait);
    }
    this.tickCombo(dt);
    if (this.trick) return this.tickTrick(dt, m);
    this.tickWeakPoint(dt, highestStage);
    if (!busy && this.trickFor(m, highestStage)) {
      this.nextTrick -= dt;
      const hurt = this.firstTrick && m.hp.lt(m.maxHp.mul(this.cfg.trick.startsAtHealth));
      if (this.nextTrick <= 0 || hurt) this.startTrick(m, highestStage);
    }
    return null;
  }

  /** The player's own tap landed. Weak points count as several combo hits. */
  tapped(m: MonsterState, highestStage: number, weak: boolean): void {
    this.idle = 0;
    const c = this.cfg.combo;
    if (this.fury <= 0 && highestStage >= c.unlockStage) {
      this.combo = Math.min(c.full, this.combo + (weak ? c.weakPointHits : 1));
      if (this.combo >= c.full) {
        this.combo = 0;
        this.fury = c.furySeconds;
        this.hooks.furyStarted(this.fury);
      }
    }
    if (weak) {
      this.weakPoint = null;
      this.nextWeak = this.between(this.cfg.weakPoint.every);
      if (this.trick && TRICK_ANSWER[this.trick.def.kind] === 'weakPoint') this.endTrick(m, true);
    }
  }

  /** Any tap (the player's, Auto-tap's or an ability's) works against a trick answered by taps. */
  hitTrick(m: MonsterState): void {
    const t = this.trick;
    if (!t || t.tapsNeeded === 0) return;
    t.tapsLeft--;
    if (t.tapsLeft <= 0) this.endTrick(m, true);
  }

  get tapMultiplier(): number {
    const c = this.cfg.combo;
    return this.fury > 0 ? c.furyDamage : 1 + (c.fullDamage - 1) * (this.combo / c.full);
  }

  get goldMultiplier(): number {
    return this.fury > 0 ? this.cfg.combo.furyGold : 1;
  }

  /** Share of a hit that gets through the monster's armor or the boss's trick. */
  damageTaken(m: MonsterState, ally: boolean, weak: boolean): number {
    let k = m.trait === 'armored' && !weak ? this.cfg.elite.armoredDamage : 1;
    if (this.trick?.def.kind === 'shield') k *= this.cfg.trick.shieldDamage;
    else if (this.trick?.def.kind === 'veil' && ally) k = 0;
    return k;
  }

  /** How fast the boss timer runs. */
  get timerSpeed(): number {
    return this.trick?.def.kind === 'rage' ? this.cfg.trick.rageTimer : 1;
  }

  /** Whether this ordinary monster is an Elite, and which. */
  rollElite(highestStage: number): EliteTrait | null {
    const e = this.cfg.elite;
    if (highestStage < e.unlockStage || this.rng() >= e.chance) return null;
    return ELITE_TRAITS[Math.floor(this.rng() * ELITE_TRAITS.length) % ELITE_TRAITS.length];
  }

  private tickCombo(dt: number): void {
    const c = this.cfg.combo;
    if (this.fury > 0) {
      this.fury = Math.max(0, this.fury - dt);
      if (this.fury <= 0) this.hooks.furyEnded();
      return;
    }
    this.idle += dt;
    if (this.idle > c.graceSeconds) this.combo = Math.max(0, this.combo - c.decayPerSecond * dt);
  }

  private tickWeakPoint(dt: number, highestStage: number): void {
    const w = this.cfg.weakPoint;
    if (highestStage < w.unlockStage) return;
    if (this.weakPoint) {
      this.weakPoint.timeLeft -= dt;
      if (this.weakPoint.timeLeft <= 0) {
        this.weakPoint = null;
        this.nextWeak = this.between(w.every);
      }
      return;
    }
    this.nextWeak -= dt;
    if (this.nextWeak <= 0) this.showWeakPoint(w.seconds);
  }

  private showWeakPoint(seconds: number): void {
    const spread = this.cfg.weakPoint.spread;
    this.weakPoint = { id: ++this.weakIds, x: (this.rng() * 2 - 1) * spread, y: (this.rng() * 2 - 1) * spread, timeLeft: seconds, window: seconds };
    this.nextWeak = this.between(this.cfg.weakPoint.every);
    this.hooks.weakPointShown();
  }

  /** Only a realm's own boss has a trick (every tenth stage), never a visiting seasonal boss. */
  private trickFor(m: MonsterState, highestStage: number): TrickDef | null {
    if (!m.isBoss || m.seasonal || m.stage % this.realmBossEvery !== 0 || highestStage < this.cfg.trick.unlockStage) return null;
    return REALM_TRICKS[m.realmId] ?? null;
  }

  private startTrick(m: MonsterState, highestStage: number): void {
    const def = this.trickFor(m, highestStage);
    if (!def) return;
    this.firstTrick = false;
    const t = this.cfg.trick;
    const taps = TRICK_ANSWER[def.kind] === 'taps' ? t.taps : 0;
    this.trick = { def, timeLeft: t.seconds, window: t.seconds, tapsLeft: taps, tapsNeeded: taps };
    if (taps === 0) this.showWeakPoint(t.seconds);
    else this.weakPoint = null;
    this.hooks.trickStarted(m, this.trick);
  }

  private tickTrick(dt: number, m: MonsterState): Decimal | null {
    const t = this.trick!;
    t.timeLeft -= dt;
    if (this.weakPoint) this.weakPoint.timeLeft = Math.max(0, t.timeLeft);
    if (t.timeLeft <= 0) {
      this.endTrick(m, false);
      return null;
    }
    const heal = t.def.kind === 'mend' ? this.cfg.trick.mendPerSecond : t.def.kind === 'helpers' ? this.cfg.trick.helpersPerSecond : 0;
    return heal > 0 ? m.maxHp.mul(heal * dt) : null;
  }

  private endTrick(m: MonsterState, beaten: boolean): void {
    const t = this.trick;
    if (!t) return;
    this.trick = null;
    this.weakPoint = null;
    this.nextTrick = this.cfg.trick.everySeconds;
    this.hooks.trickEnded(m, t, beaten);
  }

  private between([lo, hi]: readonly [number, number]): number {
    return lo + (hi - lo) * this.rng();
  }
}
