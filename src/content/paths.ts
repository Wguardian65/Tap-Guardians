import type { StatKey } from './stats';

export type PathId = 'vanguard' | 'soulbinder' | 'arcanist' | 'beastwarden' | 'nightblade' | 'artificer';

export interface PathDef {
  id: PathId;
  name: string;
  focus: string;
  color: string;
}

export interface PathNodeDef {
  id: string;
  path: PathId;
  name: string;
  /** Skill points for the first level. Each further level costs `costGrowth` times the one before. */
  baseCost: number;
  costGrowth: number;
  maxLevel: number;
  /** Nodes that must have at least one level before this one can be bought. */
  requires: string[];
  /** Rebirths completed before the node unlocks (advanced and capstone nodes). */
  rebirths: number;
  /** Ascensions completed before the node unlocks (the Ascendant node; 0 for the rest). */
  ascensions: number;
  stat: StatKey;
  /** Bonus per node level, in the stat's units. */
  perLevel: number;
}

export const PATHS: PathDef[] = [
  { id: 'vanguard', name: 'The Vanguard', focus: 'Manual attacks, critical damage and powerful weapons.', color: '#ff8a5c' },
  { id: 'soulbinder', name: 'The Soulbinder', focus: 'Automatic combat, summoned spirits and idle damage.', color: '#9b8cff' },
  { id: 'arcanist', name: 'The Arcanist', focus: 'Spells, magical damage and mana regeneration.', color: '#5ce1ff' },
  { id: 'beastwarden', name: 'The Beastwarden', focus: 'Companions, pack tactics and wild allies.', color: '#7fe08a' },
  { id: 'nightblade', name: 'The Nightblade', focus: 'Rapid attacks, critical strikes and summoned blades.', color: '#c86bff' },
  { id: 'artificer', name: 'The Artificer', focus: 'Magical technology, automated weapons and resource-powered damage.', color: '#ffd166' },
];

interface PathSpec {
  path: PathId;
  names: [string, string, string, string, string, string, string, string, string];
  stats: [StatKey, StatKey, StatKey, StatKey, StatKey, StatKey, StatKey, StatKey, StatKey];
  values: [number, number, number, number, number, number, number, number, number];
}

const SPECS: PathSpec[] = [
  {
    path: 'vanguard',
    names: ['Steady Grip', 'Keen Edge', 'Heavy Blows', 'Battle Rhythm', 'Iron Resolve', "Warlord's Cry", 'Forward March', 'Vanguard Sovereign', 'Starforged Will'],
    stats: ['tapDamage', 'critChance', 'critDamage', 'attackSpeed', 'allDamage', 'tapDamage', 'startStage', 'allDamage', 'tapDamage'],
    values: [0.1, 0.004, 0.1, 0.03, 0.05, 0.25, 2, 0.4, 1.2],
  },
  {
    path: 'soulbinder',
    names: ['Spirit Bond', 'Restless Dead', 'Soul Tithe', 'Spectral Ranks', 'Idle Ward', 'Choir of Shades', 'Veil Walker', 'Soulbinder Sovereign', 'Astral Host'],
    stats: ['companionDamage', 'attackSpeed', 'goldGain', 'companionDamage', 'offlineHours', 'companionDamage', 'attackSpeed', 'companionDamage', 'companionDamage'],
    values: [0.12, 0.03, 0.05, 0.15, 0.5, 0.3, 0.02, 0.6, 1.2],
  },
  {
    path: 'arcanist',
    names: ['Mana Well', 'Arcane Focus', 'Quickening', 'Resonance', 'Spell Weaving', 'Ley Surge', 'Astral Pact', 'Archmage', 'Celestial Conduit'],
    stats: ['maxMana', 'abilityPower', 'manaRegen', 'abilityDuration', 'abilityPower', 'manaRegen', 'abilityPower', 'maxMana', 'abilityPower'],
    values: [0.06, 0.05, 0.06, 0.05, 0.06, 0.12, 0.1, 0.4, 0.25],
  },
  {
    path: 'beastwarden',
    names: ['Kinship', 'Bond of Claw', 'Wild Pulse', 'Shared Hunt', 'Den Keeper', 'Pack Leader', 'Wyrd Sight', 'Beast Sovereign', 'Primal Constellation'],
    stats: ['companionDamage', 'companionDamage', 'critChance', 'companionDamage', 'allDamage', 'companionDamage', 'allDamage', 'companionDamage', 'allDamage'],
    values: [0.1, 0.08, 0.003, 0.12, 0.05, 0.2, 0.08, 0.5, 0.35],
  },
  {
    path: 'nightblade',
    names: ['Swift Steel', 'Shadow Strike', 'Lethal Mark', 'Phantom Edge', 'Blade Storm', "Night's Embrace", 'Void Dance', 'Nightblade Sovereign', 'Eclipse Edge'],
    stats: ['attackSpeed', 'critChance', 'critDamage', 'attackSpeed', 'companionDamage', 'critChance', 'critDamage', 'attackSpeed', 'critDamage'],
    values: [0.04, 0.005, 0.1, 0.05, 0.08, 0.008, 0.4, 0.25, 1],
  },
  {
    path: 'artificer',
    names: ['Clockwork Gears', 'Sparkwork', "Tinker's Luck", 'Auto-Forge', 'Gilded Gears', 'Engine Heart', 'Overclock', 'Artificer Sovereign', 'Star Engine'],
    stats: ['companionDamage', 'goldGain', 'goldGain', 'companionDamage', 'goldGain', 'allDamage', 'attackSpeed', 'goldGain', 'goldGain'],
    values: [0.08, 0.08, 0.06, 0.1, 0.1, 0.1, 0.05, 0.3, 1],
  },
];

/**
 * Node layout shared by every path: two roots, a branching middle, a keystone that needs both
 * middle branches, then two rebirth-gated advanced nodes. `requires` holds indices into this list.
 * Costs rise steeply with every level, and the late nodes cost far more, so a full tree takes many Rebirths.
 */
const LAYOUT: Array<{ baseCost: number; costGrowth: number; maxLevel: number; requires: number[]; rebirths: number; ascensions?: number }> = [
  { baseCost: 5, costGrowth: 1.32, maxLevel: 25, requires: [], rebirths: 1 },
  { baseCost: 6, costGrowth: 1.32, maxLevel: 25, requires: [0], rebirths: 1 },
  { baseCost: 6, costGrowth: 1.32, maxLevel: 25, requires: [0], rebirths: 1 },
  { baseCost: 18, costGrowth: 1.36, maxLevel: 20, requires: [1], rebirths: 2 },
  { baseCost: 18, costGrowth: 1.36, maxLevel: 20, requires: [2], rebirths: 2 },
  { baseCost: 55, costGrowth: 1.4, maxLevel: 15, requires: [3, 4], rebirths: 4 },
  { baseCost: 160, costGrowth: 1.48, maxLevel: 12, requires: [5], rebirths: 7 },
  { baseCost: 420, costGrowth: 1.58, maxLevel: 8, requires: [6], rebirths: 12 },
  // The Ascendant node: opens after the first Ascension, from the keystone, so it is reachable early in every climb.
  { baseCost: 120, costGrowth: 1.45, maxLevel: 10, requires: [5], rebirths: 4, ascensions: 1 },
];

/** Every node gives this much more per level than its listed value. */
const NODE_POWER = 1.25;
/** Every node costs this share of its listed base cost. */
const NODE_COST = 0.75;

export const PATH_NODES: PathNodeDef[] = SPECS.flatMap((spec) =>
  LAYOUT.map((layout, i) => ({
    id: `${spec.path}-${i}`,
    path: spec.path,
    name: spec.names[i],
    baseCost: Math.max(1, Math.round(layout.baseCost * NODE_COST)),
    costGrowth: layout.costGrowth,
    maxLevel: layout.maxLevel,
    requires: layout.requires.map((r) => `${spec.path}-${r}`),
    rebirths: layout.rebirths,
    ascensions: layout.ascensions ?? 0,
    stat: spec.stats[i],
    perLevel: Math.round(spec.values[i] * NODE_POWER * 10000) / 10000,
  })),
);

/** Skill points to raise a node from `level` to `level + 1`. */
export function pathNodeCost(node: Pick<PathNodeDef, 'baseCost' | 'costGrowth'>, level: number): number {
  return Math.ceil(node.baseCost * Math.pow(node.costGrowth, Math.max(0, level)));
}

/** Total skill points sunk into a node that stands at `level`. */
export function pathNodeSpent(node: Pick<PathNodeDef, 'baseCost' | 'costGrowth'>, level: number): number {
  let total = 0;
  for (let i = 0; i < level; i++) total += pathNodeCost(node, i);
  return total;
}

const NODE_BY_ID = new Map(PATH_NODES.map((n) => [n.id, n]));

export function getPathNode(id: string): PathNodeDef | undefined {
  return NODE_BY_ID.get(id);
}

export function getPathDef(id: string): PathDef | undefined {
  return PATHS.find((p) => p.id === id);
}

export function nodesForPath(path: PathId): PathNodeDef[] {
  return PATH_NODES.filter((n) => n.path === path);
}
