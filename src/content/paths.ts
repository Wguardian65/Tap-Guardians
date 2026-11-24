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
  /** Skill points spent for each level. */
  cost: number;
  maxLevel: number;
  /** Nodes that must have at least one level before this one can be bought. */
  requires: string[];
  /** Rebirths required before the node unlocks (advanced and capstone nodes). */
  rebirths: number;
  stat: StatKey;
  /** Bonus per node level, in the stat's units. */
  perLevel: number;
}

export const PATHS: PathDef[] = [
  { id: 'vanguard', name: 'The Vanguard', focus: 'Manual attacks, critical damage and powerful weapons.', color: '#ff8a5c' },
  { id: 'soulbinder', name: 'The Soulbinder', focus: 'Automatic combat, summoned spirits and idle damage.', color: '#9b8cff' },
  { id: 'arcanist', name: 'The Arcanist', focus: 'Spells, magical damage and mana regeneration.', color: '#5ce1ff' },
  { id: 'beastwarden', name: 'The Beastwarden', focus: 'Familiars and magical creature attacks.', color: '#7fe08a' },
  { id: 'nightblade', name: 'The Nightblade', focus: 'Rapid attacks, critical strikes and summoned blades.', color: '#c86bff' },
  { id: 'artificer', name: 'The Artificer', focus: 'Magical technology, automated weapons and resource-powered damage.', color: '#ffd166' },
];

interface PathSpec {
  path: PathId;
  names: [string, string, string, string, string, string, string, string];
  stats: [StatKey, StatKey, StatKey, StatKey, StatKey, StatKey, StatKey, StatKey];
  values: [number, number, number, number, number, number, number, number];
}

const SPECS: PathSpec[] = [
  {
    path: 'vanguard',
    names: ['Steady Grip', 'Keen Edge', 'Heavy Blows', 'Battle Rhythm', 'Iron Resolve', "Warlord's Cry", 'Unbreakable', 'Vanguard Sovereign'],
    stats: ['tapDamage', 'critChance', 'critDamage', 'attackSpeed', 'allDamage', 'tapDamage', 'critChance', 'allDamage'],
    values: [0.04, 0.004, 0.05, 0.03, 0.02, 0.06, 0.01, 0.1],
  },
  {
    path: 'soulbinder',
    names: ['Spirit Bond', 'Restless Dead', 'Soul Tithe', 'Spectral Ranks', 'Idle Ward', 'Choir of Shades', 'Veil Walker', 'Soulbinder Sovereign'],
    stats: ['companionDamage', 'attackSpeed', 'goldGain', 'companionDamage', 'offlineHours', 'companionDamage', 'attackSpeed', 'companionDamage'],
    values: [0.05, 0.03, 0.04, 0.06, 0.5, 0.08, 0.02, 0.2],
  },
  {
    path: 'arcanist',
    names: ['Mana Well', 'Arcane Focus', 'Quickening', 'Resonance', 'Spell Weaving', 'Ley Surge', 'Astral Pact', 'Archmage'],
    stats: ['maxMana', 'abilityPower', 'manaRegen', 'abilityDuration', 'abilityPower', 'manaRegen', 'abilityPower', 'maxMana'],
    values: [0.05, 0.04, 0.05, 0.05, 0.05, 0.1, 0.1, 0.3],
  },
  {
    path: 'beastwarden',
    names: ['Kinship', 'Bond of Claw', 'Wild Pulse', 'Shared Hunt', 'Den Keeper', 'Pack Leader', 'Wyrd Sight', 'Beast Sovereign'],
    stats: ['familiarDamage', 'familiarDamage', 'critChance', 'familiarDamage', 'relicPower', 'familiarDamage', 'relicPower', 'familiarDamage'],
    values: [0.05, 0.04, 0.003, 0.08, 0.04, 0.12, 0.1, 0.3],
  },
  {
    path: 'nightblade',
    names: ['Swift Steel', 'Shadow Strike', 'Lethal Mark', 'Phantom Edge', 'Blade Storm', "Night's Embrace", 'Void Dance', 'Nightblade Sovereign'],
    stats: ['attackSpeed', 'critChance', 'critDamage', 'attackSpeed', 'companionDamage', 'critChance', 'critDamage', 'attackSpeed'],
    values: [0.04, 0.005, 0.06, 0.05, 0.05, 0.01, 0.2, 0.2],
  },
  {
    path: 'artificer',
    names: ['Clockwork Gears', 'Sparkwork', "Tinker's Luck", 'Auto-Forge', 'Gilded Gears', 'Engine Heart', 'Overclock', 'Artificer Sovereign'],
    stats: ['companionDamage', 'goldGain', 'shardGain', 'companionDamage', 'goldGain', 'allDamage', 'attackSpeed', 'shardGain'],
    values: [0.04, 0.05, 0.05, 0.06, 0.08, 0.03, 0.1, 0.25],
  },
];

/**
 * Node layout shared by every path: two roots, a branching middle, a keystone that needs both
 * middle branches, then two rebirth-gated advanced nodes. `requires` holds indices into this list.
 */
const LAYOUT: Array<{ cost: number; maxLevel: number; requires: number[]; rebirths: number }> = [
  { cost: 1, maxLevel: 3, requires: [], rebirths: 0 },
  { cost: 1, maxLevel: 3, requires: [0], rebirths: 0 },
  { cost: 1, maxLevel: 3, requires: [0], rebirths: 0 },
  { cost: 2, maxLevel: 3, requires: [1], rebirths: 0 },
  { cost: 2, maxLevel: 3, requires: [2], rebirths: 0 },
  { cost: 3, maxLevel: 2, requires: [3, 4], rebirths: 0 },
  { cost: 4, maxLevel: 1, requires: [5], rebirths: 1 },
  { cost: 5, maxLevel: 1, requires: [6], rebirths: 2 },
];

export const PATH_NODES: PathNodeDef[] = SPECS.flatMap((spec) =>
  LAYOUT.map((layout, i) => ({
    id: `${spec.path}-${i}`,
    path: spec.path,
    name: spec.names[i],
    cost: layout.cost,
    maxLevel: layout.maxLevel,
    requires: layout.requires.map((r) => `${spec.path}-${r}`),
    rebirths: layout.rebirths,
    stat: spec.stats[i],
    perLevel: spec.values[i],
  })),
);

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
