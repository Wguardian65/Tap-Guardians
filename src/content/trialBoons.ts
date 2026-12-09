/** Roguelite picks offered every N stages during a trial. */
export const TRIAL_BOON_IDS = ['steel', 'hoard', 'edge', 'haste', 'pack'] as const;
export type TrialBoonId = (typeof TRIAL_BOON_IDS)[number];

export interface TrialBoonDef {
  id: TrialBoonId;
  name: string;
  summary: string;
  /** Multipliers stacked when this boon is taken (additive stacks of the same id). */
  damage?: number;
  gold?: number;
  critChance?: number;
  abilityCooldown?: number;
  companion?: number;
}

export const TRIAL_BOONS: TrialBoonDef[] = [
  {
    id: 'steel',
    name: 'Tempered Steel',
    summary: '+15% all damage for the rest of this trial.',
    damage: 0.15,
  },
  {
    id: 'hoard',
    name: 'Gilded Hoard',
    summary: '+30% gold from kills for the rest of this trial.',
    gold: 0.3,
  },
  {
    id: 'edge',
    name: 'Keen Edge',
    summary: '+10% critical chance for the rest of this trial.',
    critChance: 0.1,
  },
  {
    id: 'haste',
    name: 'Quickened Pulse',
    summary: 'Ability cooldowns recover 25% faster for the rest of this trial.',
    abilityCooldown: 0.25,
  },
  {
    id: 'pack',
    name: 'War Band',
    summary: '+30% companion damage for the rest of this trial.',
    companion: 0.3,
  },
];

export function getTrialBoon(id: string): TrialBoonDef | undefined {
  return TRIAL_BOONS.find((b) => b.id === id);
}

export function isTrialBoonId(id: string): id is TrialBoonId {
  return (TRIAL_BOON_IDS as readonly string[]).includes(id);
}

/** Stacked multipliers from the boons taken so far. */
export function trialBoonTotals(boons: readonly string[]): {
  damage: number;
  gold: number;
  critChance: number;
  abilityCooldown: number;
  companion: number;
} {
  let damage = 1;
  let gold = 1;
  let critChance = 0;
  let abilityCooldown = 0;
  let companion = 1;
  for (const id of boons) {
    const def = getTrialBoon(id);
    if (!def) continue;
    if (def.damage) damage += def.damage;
    if (def.gold) gold += def.gold;
    if (def.critChance) critChance += def.critChance;
    if (def.abilityCooldown) abilityCooldown += def.abilityCooldown;
    if (def.companion) companion += def.companion;
  }
  return { damage, gold, critChance, abilityCooldown, companion };
}
