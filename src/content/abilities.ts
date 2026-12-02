/** What a running ability does, resolved for one ability level. */
export type AbilityEffect =
  | { kind: 'tapMultiplier'; value: number }
  | { kind: 'companionMultiplier'; value: number }
  | { kind: 'allDamage'; value: number }
  | { kind: 'guaranteedCrits'; critDamage?: number }
  | { kind: 'critDamage'; value: number }
  | { kind: 'critChance'; value: number }
  | { kind: 'goldMultiplier'; value: number }
  | { kind: 'attackSpeed'; value: number }
  | { kind: 'meteors'; value: number }
  /** Automatic taps per second while the ability runs. */
  | { kind: 'autoTap'; value: number };

export type AbilityKind = AbilityEffect['kind'];

export type AbilityIcon = 'rally' | 'frenzy' | 'keen' | 'treasure' | 'meteor' | 'haste' | 'beast' | 'executioner' | 'fortune' | 'titan';

/** How one part of an ability grows. Level 1 uses `base`; each later level adds `perLevel`. */
export interface AbilityEffectSpec {
  kind: AbilityKind;
  base: number;
  perLevel: number;
}

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  /** Guardian level at which the ability can first be bought. */
  unlockLevel: number;
  manaCost: number;
  cooldownSeconds: number;
  durationSeconds: number;
  /** Every part applies while the ability is running. */
  effects: AbilityEffectSpec[];
  icon: AbilityIcon;
}

export const ABILITIES: AbilityDef[] = [
  {
    id: 'rally-cry',
    name: 'Rally Cry',
    description: 'A battle shout. Your taps hit harder, and every one of them is a critical strike.',
    unlockLevel: 5,
    manaCost: 16,
    cooldownSeconds: 40,
    durationSeconds: 10,
    effects: [
      { kind: 'tapMultiplier', base: 2, perLevel: 0.06 },
      { kind: 'guaranteedCrits', base: 0.25, perLevel: 0.02 },
    ],
    icon: 'rally',
  },
  {
    id: 'meteor-storm',
    name: 'Meteor Storm',
    description: 'Meteors rain on the enemy, each hit dealing a multiple of your tap damage.',
    unlockLevel: 12,
    manaCost: 20,
    cooldownSeconds: 48,
    durationSeconds: 8,
    effects: [{ kind: 'meteors', base: 1.2, perLevel: 0.08 }],
    icon: 'meteor',
  },
  {
    id: 'spirit-barrage',
    name: 'Spirit Barrage',
    description: 'Spirit hands keep tapping the foe for you, and each of those taps hits harder.',
    unlockLevel: 18,
    manaCost: 17,
    cooldownSeconds: 48,
    durationSeconds: 8,
    effects: [
      { kind: 'autoTap', base: 6.5, perLevel: 0.15 },
      { kind: 'tapMultiplier', base: 1.25, perLevel: 0.015 },
    ],
    icon: 'haste',
  },
  {
    id: 'frenzy',
    name: 'Frenzy',
    description: 'Companions strike harder and attack faster.',
    unlockLevel: 35,
    manaCost: 17,
    cooldownSeconds: 45,
    durationSeconds: 12,
    effects: [
      { kind: 'companionMultiplier', base: 2.2, perLevel: 0.07 },
      { kind: 'attackSpeed', base: 0.25, perLevel: 0.008 },
    ],
    icon: 'frenzy',
  },
  {
    id: 'treasure-sense',
    name: 'Treasure Sense',
    description: 'Gold from every monster is multiplied.',
    unlockLevel: 60,
    manaCost: 18,
    cooldownSeconds: 75,
    durationSeconds: 15,
    effects: [{ kind: 'goldMultiplier', base: 2, perLevel: 0.04 }],
    icon: 'treasure',
  },
  {
    id: 'titans-might',
    name: "Titan's Might",
    description: 'Everything you command hits harder: your taps and your companions.',
    unlockLevel: 80,
    manaCost: 21,
    cooldownSeconds: 90,
    durationSeconds: 12,
    effects: [{ kind: 'allDamage', base: 1.4, perLevel: 0.03 }],
    icon: 'titan',
  },
];

const BY_ID = new Map(ABILITIES.map((a) => [a.id, a]));

export function getAbilityDef(id: string): AbilityDef | undefined {
  return BY_ID.get(id);
}

function resolveEffect(spec: AbilityEffectSpec, level: number): AbilityEffect {
  const value = spec.base + spec.perLevel * (Math.max(1, Math.floor(level)) - 1);
  if (spec.kind === 'guaranteedCrits') return { kind: 'guaranteedCrits', critDamage: value };
  return { kind: spec.kind, value } as AbilityEffect;
}

/** Every part of an ability at `level` (level 1 is the base). */
export function abilityEffectsAt(def: AbilityDef, level: number): AbilityEffect[] {
  return def.effects.map((spec) => resolveEffect(spec, level));
}

/** The first part of an ability at `level`. */
export function abilityEffectAt(def: AbilityDef, level: number): AbilityEffect {
  return abilityEffectsAt(def, level)[0];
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
    case 'autoTap':
      return `Auto-taps ${effect.value.toFixed(1).replace(/\.0$/, '')}/s`;
  }
}
