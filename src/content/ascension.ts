import type { StatKey } from './stats';

/**
 * Ascension: the second prestige layer. After enough Rebirths the player may Ascend: Rebirths, the skill tree
 * and its points reset along with everything a Rebirth resets, and the player earns Ascension Stars. Stars buy
 * Constellations, permanent bonuses that never reset. Each Ascension also opens the Ascendant node of every
 * Guardian Path (see src/content/paths.ts).
 */

export type ConstellationEffect = { kind: 'stat'; stat: StatKey; perLevel: number } | { kind: 'skillPoints'; perLevel: number };

export interface ConstellationDef {
  id: string;
  name: string;
  description: string;
  effect: ConstellationEffect;
  maxLevel: number;
  /** Stars for the first level; each level costs `costGrowth` times the last (rounded up). */
  baseCost: number;
  costGrowth: number;
}

export const CONSTELLATIONS: ConstellationDef[] = [
  {
    id: 'starfire',
    name: 'Starfire',
    description: 'Doubles all damage, taps and companions alike, with every level: it multiplies every other bonus.',
    effect: { kind: 'stat', stat: 'starPower', perLevel: 1 },
    maxLevel: 40,
    baseCost: 1,
    costGrowth: 1.22,
  },
  {
    id: 'star-harvest',
    name: 'Star Harvest',
    description: 'More skill points from every Rebirth.',
    effect: { kind: 'skillPoints', perLevel: 0.2 },
    maxLevel: 15,
    baseCost: 2,
    costGrowth: 1.3,
  },
  {
    id: 'celestial-bond',
    name: 'Celestial Bond',
    description: 'Companion damage.',
    effect: { kind: 'stat', stat: 'companionDamage', perLevel: 2 },
    maxLevel: 30,
    baseCost: 1,
    costGrowth: 1.22,
  },
  {
    id: 'stellar-wealth',
    name: 'Stellar Wealth',
    description: 'Doubles gold from every source with every level: it multiplies every other bonus.',
    effect: { kind: 'stat', stat: 'starWealth', perLevel: 1 },
    maxLevel: 40,
    baseCost: 1,
    costGrowth: 1.22,
  },
  {
    id: 'comet-path',
    name: "Comet's Path",
    description: 'Start every Rebirth further along.',
    effect: { kind: 'stat', stat: 'startStage', perLevel: 10 },
    maxLevel: 15,
    baseCost: 2,
    costGrowth: 1.3,
  },
  {
    id: 'astral-edge',
    name: 'Astral Edge',
    description: 'Critical damage.',
    effect: { kind: 'stat', stat: 'critDamage', perLevel: 0.5 },
    maxLevel: 20,
    baseCost: 1,
    costGrowth: 1.25,
  },
];

export function getConstellation(id: string): ConstellationDef | undefined {
  return CONSTELLATIONS.find((c) => c.id === id);
}

/** Stars to raise a constellation from `level` to `level + 1`. */
export function constellationCost(def: ConstellationDef, level: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costGrowth, Math.max(0, level)));
}

/** Total of an effect from all constellation levels owned. */
export function constellationValue(def: ConstellationDef, level: number): number {
  return def.effect.perLevel * Math.max(0, Math.min(def.maxLevel, level));
}

/** Extra share of skill points from Rebirths (Star Harvest). */
export function constellationSkillPointBonus(levels: Record<string, number>): number {
  let total = 0;
  for (const def of CONSTELLATIONS) if (def.effect.kind === 'skillPoints') total += constellationValue(def, levels[def.id] ?? 0);
  return total;
}
