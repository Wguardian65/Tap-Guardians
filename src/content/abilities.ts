/** What a running ability does, resolved for one ability level. */
export type AbilityEffect =
  | { kind: 'tapMultiplier'; value: number }
  | { kind: 'companionMultiplier'; value: number }
  | { kind: 'familiarMultiplier'; value: number }
  | { kind: 'allDamage'; value: number }
  | { kind: 'guaranteedCrits'; critDamage?: number }
  | { kind: 'critDamage'; value: number }
  | { kind: 'critChance'; value: number }
  | { kind: 'goldMultiplier'; value: number }
  | { kind: 'attackSpeed'; value: number }
  | { kind: 'meteors'; value: number };

export type AbilityKind = AbilityEffect['kind'];

export type AbilityIcon = 'rally' | 'frenzy' | 'keen' | 'treasure' | 'meteor' | 'haste' | 'beast' | 'executioner' | 'fortune' | 'titan';

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  /** Guardian level at which the ability can first be bought. */
  unlockLevel: number;
  manaCost: number;
  cooldownSeconds: number;
  durationSeconds: number;
  /** The effect's strength is `base` at level 1 and grows by `perLevel` for every level after. */
  effect: { kind: AbilityKind; base: number; perLevel: number };
  icon: AbilityIcon;
}

export const ABILITIES: AbilityDef[] = [
  {
    id: 'rally-cry',
    name: 'Rally Cry',
    description: 'A battle shout that multiplies your tap damage.',
    unlockLevel: 5,
    manaCost: 30,
    cooldownSeconds: 45,
    durationSeconds: 10,
    effect: { kind: 'tapMultiplier', base: 2, perLevel: 0.06 },
    icon: 'rally',
  },
  {
    id: 'meteor-storm',
    name: 'Meteor Storm',
    description: 'Meteors rain on the enemy, each hit dealing a multiple of your tap damage.',
    unlockLevel: 12,
    manaCost: 40,
    cooldownSeconds: 55,
    durationSeconds: 8,
    effect: { kind: 'meteors', base: 1, perLevel: 0.08 },
    icon: 'meteor',
  },
  {
    id: 'keen-eye',
    name: 'Keen Eye',
    description: 'Every tap is a critical strike, and higher levels make crits hit harder.',
    unlockLevel: 20,
    manaCost: 35,
    cooldownSeconds: 50,
    durationSeconds: 8,
    effect: { kind: 'guaranteedCrits', base: 0, perLevel: 0.02 },
    icon: 'keen',
  },
  {
    id: 'quickening',
    name: 'Quickening',
    description: 'Companions and familiars attack faster.',
    unlockLevel: 28,
    manaCost: 35,
    cooldownSeconds: 50,
    durationSeconds: 10,
    effect: { kind: 'attackSpeed', base: 0.15, perLevel: 0.005 },
    icon: 'haste',
  },
  {
    id: 'frenzy',
    name: 'Frenzy',
    description: 'Companions strike with multiplied damage.',
    unlockLevel: 35,
    manaCost: 40,
    cooldownSeconds: 60,
    durationSeconds: 12,
    effect: { kind: 'companionMultiplier', base: 2, perLevel: 0.06 },
    icon: 'frenzy',
  },
  {
    id: 'beastcall',
    name: 'Beastcall',
    description: 'Equipped familiars strike with multiplied damage.',
    unlockLevel: 45,
    manaCost: 40,
    cooldownSeconds: 60,
    durationSeconds: 12,
    effect: { kind: 'familiarMultiplier', base: 1.5, perLevel: 0.06 },
    icon: 'beast',
  },
  {
    id: 'treasure-sense',
    name: 'Treasure Sense',
    description: 'Gold from every monster is multiplied.',
    unlockLevel: 60,
    manaCost: 45,
    cooldownSeconds: 90,
    durationSeconds: 15,
    effect: { kind: 'goldMultiplier', base: 2, perLevel: 0.04 },
    icon: 'treasure',
  },
  {
    id: 'executioner',
    name: 'Executioner',
    description: 'Critical strikes deal a great deal more damage.',
    unlockLevel: 70,
    manaCost: 45,
    cooldownSeconds: 70,
    durationSeconds: 10,
    effect: { kind: 'critDamage', base: 0.5, perLevel: 0.03 },
    icon: 'executioner',
  },
  {
    id: 'fortunes-edge',
    name: "Fortune's Edge",
    description: 'Taps are far more likely to land critical strikes.',
    unlockLevel: 85,
    manaCost: 40,
    cooldownSeconds: 65,
    durationSeconds: 12,
    effect: { kind: 'critChance', base: 0.08, perLevel: 0.004 },
    icon: 'fortune',
  },
  {
    id: 'titans-might',
    name: "Titan's Might",
    description: 'Everything you command hits harder: your taps, companions and familiars.',
    unlockLevel: 100,
    manaCost: 60,
    cooldownSeconds: 120,
    durationSeconds: 15,
    effect: { kind: 'allDamage', base: 1.25, perLevel: 0.025 },
    icon: 'titan',
  },
];

const BY_ID = new Map(ABILITIES.map((a) => [a.id, a]));

export function getAbilityDef(id: string): AbilityDef | undefined {
  return BY_ID.get(id);
}

/** The strength a def's effect has at `level` (level 1 is the base). */
export function abilityEffectAt(def: AbilityDef, level: number): AbilityEffect {
  const value = def.effect.base + def.effect.perLevel * (Math.max(1, Math.floor(level)) - 1);
  if (def.effect.kind === 'guaranteedCrits') return { kind: 'guaranteedCrits', critDamage: value };
  return { kind: def.effect.kind, value } as AbilityEffect;
}

const x = (v: number) => `x${v.toFixed(2).replace(/\.?0+$/, '')}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** One short line saying what the effect does at its resolved strength. */
export function describeAbilityEffect(effect: AbilityEffect): string {
  switch (effect.kind) {
    case 'tapMultiplier':
      return `Tap damage ${x(effect.value)}`;
    case 'companionMultiplier':
      return `Companion damage ${x(effect.value)}`;
    case 'familiarMultiplier':
      return `Familiar damage ${x(effect.value)}`;
    case 'allDamage':
      return `All damage ${x(effect.value)}`;
    case 'guaranteedCrits':
      return effect.critDamage && effect.critDamage > 0 ? `Every tap crits, +${x(effect.critDamage)} crit damage` : 'Every tap is a critical strike';
    case 'critDamage':
      return `+${x(effect.value)} critical damage`;
    case 'critChance':
      return `+${pct(effect.value)} critical chance`;
    case 'goldMultiplier':
      return `Gold ${x(effect.value)}`;
    case 'attackSpeed':
      return `+${pct(effect.value)} attack speed`;
    case 'meteors':
      return `Meteors hit for ${x(effect.value)} tap damage`;
  }
}
