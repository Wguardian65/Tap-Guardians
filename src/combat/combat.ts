import { Decimal } from '../core/bignum';
import type { Rng } from '../core/rng';
import type { GuardianStats } from '../economy/formulas';

export interface DamageRoll {
  damage: Decimal;
  crit: boolean;
}

export function rollTapDamage(stats: GuardianStats, rng: Rng): DamageRoll {
  const crit = rng() < stats.critChance;
  const damage = crit ? stats.tapDamage.mul(stats.critMultiplier).floor() : stats.tapDamage;
  return { damage: damage.max(1), crit };
}

/** Token bucket used to reject taps above the configured rate. */
export class TapLimiter {
  private tokens: number;
  private readonly perSecond: number;

  constructor(perSecond: number) {
    this.perSecond = perSecond;
    this.tokens = perSecond;
  }

  refill(dt: number): void {
    this.tokens = Math.min(this.perSecond, this.tokens + dt * this.perSecond);
  }

  tryConsume(): boolean {
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}
