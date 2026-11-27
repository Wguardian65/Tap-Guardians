import { Decimal } from '../core/bignum';
import type { BossFightDef, TowerBossAbility } from '../content/tower';
import type { BossFightState } from './state';

export function createBossFight(def: BossFightDef): BossFightState {
  return {
    phase: 0,
    castTimer: def.phases[0].castSeconds,
    lastCast: null,
    wrathTimer: 0,
    wrathMultiplier: 1,
    judgmentTimer: 0,
    judgmentMultiplier: 1,
    crystals: 0,
    crystalHits: 0,
    hitsPerCrystal: 0,
    shield: new Decimal(0),
    shieldUsed: false,
    lastStand: false,
  };
}

/** Index of the latest phase whose threshold the boss has reached. */
export function phaseIndexFor(def: BossFightDef, healthShare: number): number {
  let index = 0;
  def.phases.forEach((phase, i) => {
    if (healthShare <= phase.startsAt) index = i;
  });
  return index;
}

export function castInterval(def: BossFightDef, phase: number, healthShare: number): number {
  const seconds = def.phases[phase].castSeconds;
  return healthShare <= def.lastStand.startsAt ? seconds / def.lastStand.frequencyMultiplier : seconds;
}

function isReady(ability: TowerBossAbility, fight: BossFightState, mana: number): boolean {
  switch (ability.kind) {
    case 'unbroken-will':
      return !fight.shieldUsed;
    case 'shattered-dominion':
      return fight.crystals === 0;
    case 'soul-tax':
      return mana > 0;
    default:
      return true;
  }
}

/** A random ability the boss can cast right now, avoiding an immediate repeat when it has a choice. */
export function pickAbility(
  abilities: TowerBossAbility[],
  fight: BossFightState,
  mana: number,
  roll: () => number,
): TowerBossAbility | null {
  const ready = abilities.filter((a) => a.fromPhase <= fight.phase && isReady(a, fight, mana));
  if (ready.length === 0) return null;
  const fresh = ready.filter((a) => a.kind !== fight.lastCast);
  const pool = fresh.length > 0 ? fresh : ready;
  return pool[Math.floor(roll() * pool.length) % pool.length];
}
