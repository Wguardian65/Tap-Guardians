import { FIRST_RARE_RARITY } from '../content/firstSteps';
import type { GameSimulation } from '../simulation/GameSimulation';

/**
 * Follows the main run and pays a new player's first steps as they happen (tutorial or not), and opens menu places as
 * the best stage rises. Wired once per main simulation, before the interface subscribes.
 */
export function wireFirstSteps(sim: GameSimulation): void {
  sim.openMenuPlaces(false);
  const ev = sim.events;
  ev.on('guardianUpgraded', () => sim.completeFirstStep('level'));
  ev.on('companionChanged', ({ recruited }) => {
    if (recruited) sim.completeFirstStep('hire');
  });
  ev.on('stageAdvanced', ({ newHighest }) => {
    if (sim.state.tower || sim.state.raid) return;
    sim.completeFirstStep('boss');
    if (newHighest) sim.openMenuPlaces(true);
  });
  ev.on('rebirthed', () => sim.openMenuPlaces(true));
  ev.on('chestOpened', ({ items }) => {
    sim.completeFirstStep('chest');
    if (items.some((i) => i.rarity >= FIRST_RARE_RARITY)) sim.completeFirstStep('rare');
  });
}
