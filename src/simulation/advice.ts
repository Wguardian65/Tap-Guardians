import { ABILITIES } from '../content/abilities';
import { COMPANIONS } from '../content/companions';
import { CHEST_TIERS } from '../content/chests';
import { canRecruit, companionRecruitCost } from '../systems/companions';
import type { GameSimulation } from './GameSimulation';

/** One concrete thing the player can do right now to beat a boss that just won. */
export type BossAdvice =
  | { kind: 'ability'; id: string; text: string; button: string }
  | { kind: 'recruit'; id: string; text: string; button: string }
  | { kind: 'companion'; id: string; text: string; button: string }
  | { kind: 'guardian'; text: string; button: string }
  | { kind: 'chests'; text: string; button: string }
  | { kind: 'rebirth'; text: string; button: string }
  | { kind: 'farm'; text: string };

/**
 * Picks the single most useful step after a lost boss fight, cheapest win first: a new ability, a new companion,
 * companion levels, Guardian levels, chests, then Rebirth once the player has lost here a few times.
 * Reads the simulation only; it never changes state.
 */
export function bossAdvice(sim: GameSimulation, failsHere: number): BossAdvice {
  const s = sim.state;
  for (const def of ABILITIES) {
    const q = sim.quoteAbility(def.id);
    if (q && q.level === 0 && q.unlocked && q.affordable) {
      return { kind: 'ability', id: def.id, text: `Learn ${def.name}: a new ability makes boss fights much easier.`, button: `Learn ${def.name}` };
    }
  }
  for (const def of COMPANIONS) {
    if (def.id in s.companions || !canRecruit(def, s.companions)) continue;
    if (s.gold.gte(companionRecruitCost(def, sim.cfg))) {
      return { kind: 'recruit', id: def.id, text: `Recruit ${def.name}: another companion adds damage every second.`, button: `Recruit ${def.name}` };
    }
  }
  // The strongest companion with at least five affordable levels; any affordable level otherwise.
  const recruited = COMPANIONS.filter((def) => (s.companions[def.id] ?? 0) > 0).reverse();
  const levels = (id: string) => {
    const q = sim.quoteCompanionUpgrade(id, 'max');
    return q?.affordable ? q.levels : 0;
  };
  const pick = recruited.find((def) => levels(def.id) >= 5) ?? recruited.find((def) => levels(def.id) >= 1);
  if (pick) {
    const n = levels(pick.id);
    return { kind: 'companion', id: pick.id, text: `Level up ${pick.name}${n > 1 ? ` ×${n}` : ''}: companions do most of the damage against bosses.`, button: `Level ${pick.name}` };
  }
  const g = sim.quoteGuardian('max');
  if (g.affordable && g.levels >= 5) return { kind: 'guardian', text: `Level up your Guardian ×${g.levels} for stronger taps.`, button: 'Level Guardian' };
  const room = sim.cfg.equipment.inventoryCap - s.inventory.length;
  const chests = CHEST_TIERS.reduce((n, t, i) => n + Math.floor((s.keys[i] ?? 0) / t.keysRequired), 0);
  if (room > 0 && chests > 0) return { kind: 'chests', text: `${chests} chest${chests === 1 ? '' : 's'} ready: new gear could beat this boss.`, button: 'Open chests' };
  const rebirth = sim.rebirthPreview();
  if (failsHere >= 3 && rebirth.allowed) {
    return { kind: 'rebirth', text: `Stuck here? Rebirth now for +${rebirth.skillPoints} skill points and come back much stronger.`, button: 'See Rebirth' };
  }
  return { kind: 'farm', text: 'Defeat a few more monsters here for gold, level up, then try the boss again.' };
}
