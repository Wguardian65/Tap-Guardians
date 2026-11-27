import { Decimal } from '../core/bignum';
import { PASSIVE_BOSS_ABILITIES, type BossFightDef, type TowerBossAbility } from '../content/tower';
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
    realityTimer: 0,
    realityMultiplier: 1,
    prisonTimer: 0,
    banishTimer: 0,
    banishedCompanion: null,
    barrier: null,
    shield: new Decimal(0),
    shieldUsed: false,
    lastStand: false,
    rebirthUsed: false,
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

/** What the boss can see on the battlefield when it picks an ability. */
export interface AbilityContext {
  mana: number;
  /** Recruited companions that are fighting right now. */
  companions: number;
}

function isReady(ability: TowerBossAbility, fight: BossFightState, ctx: AbilityContext): boolean {
  switch (ability.kind) {
    case 'unbroken-will':
      return !fight.shieldUsed;
    case 'shattered-dominion':
    case 'primordial-seal':
    case 'echoes-of-oblivion':
      return fight.barrier === null;
    case 'soul-tax':
    case 'devourer-of-magic':
      return ctx.mana > 0;
    case 'reality-collapse':
      return fight.realityTimer <= 0;
    case 'temporal-prison':
      return fight.prisonTimer <= 0;
    case 'companion-banishment':
      return ctx.companions > 0 && fight.banishTimer <= 0;
    default:
      return true;
  }
}

/** A random ability the boss can cast right now, avoiding an immediate repeat when it has a choice. */
export function pickAbility(
  abilities: TowerBossAbility[],
  fight: BossFightState,
  ctx: AbilityContext,
  roll: () => number,
): TowerBossAbility | null {
  const ready = abilities.filter((a) => !PASSIVE_BOSS_ABILITIES.has(a.kind) && a.fromPhase <= fight.phase && isReady(a, fight, ctx));
  if (ready.length === 0) return null;
  const fresh = ready.filter((a) => a.kind !== fight.lastCast);
  const pool = fresh.length > 0 ? fresh : ready;
  return pool[Math.floor(roll() * pool.length) % pool.length];
}
