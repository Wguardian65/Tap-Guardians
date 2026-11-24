export type AbilityEffect =
  | { kind: 'tapMultiplier'; value: number }
  | { kind: 'companionMultiplier'; value: number }
  | { kind: 'guaranteedCrits' }
  | { kind: 'goldMultiplier'; value: number };

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  /** Guardian level required to unlock the ability. */
  unlockLevel: number;
  manaCost: number;
  cooldownSeconds: number;
  durationSeconds: number;
  effect: AbilityEffect;
  icon: 'rally' | 'frenzy' | 'keen' | 'treasure';
}

export const ABILITIES: AbilityDef[] = [
  {
    id: 'rally-cry',
    name: 'Rally Cry',
    description: 'Tap damage doubled.',
    unlockLevel: 5,
    manaCost: 30,
    cooldownSeconds: 45,
    durationSeconds: 10,
    effect: { kind: 'tapMultiplier', value: 2 },
    icon: 'rally',
  },
  {
    id: 'keen-eye',
    name: 'Keen Eye',
    description: 'Every tap is a critical strike.',
    unlockLevel: 20,
    manaCost: 35,
    cooldownSeconds: 50,
    durationSeconds: 8,
    effect: { kind: 'guaranteedCrits' },
    icon: 'keen',
  },
  {
    id: 'frenzy',
    name: 'Frenzy',
    description: 'Companions strike at double the damage.',
    unlockLevel: 35,
    manaCost: 40,
    cooldownSeconds: 60,
    durationSeconds: 12,
    effect: { kind: 'companionMultiplier', value: 2 },
    icon: 'frenzy',
  },
  {
    id: 'treasure-sense',
    name: 'Treasure Sense',
    description: 'Gold gains doubled.',
    unlockLevel: 60,
    manaCost: 45,
    cooldownSeconds: 90,
    durationSeconds: 15,
    effect: { kind: 'goldMultiplier', value: 2 },
    icon: 'treasure',
  },
];

const BY_ID = new Map(ABILITIES.map((a) => [a.id, a]));

export function getAbilityDef(id: string): AbilityDef | undefined {
  return BY_ID.get(id);
}
