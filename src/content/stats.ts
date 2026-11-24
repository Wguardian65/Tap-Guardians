/**
 * Every bonus the game can grant. Sources (equipment, companions, abilities, paths, relics...) add
 * numbers into a `Bonuses` record; `src/systems/modifiers.ts` turns the totals into multipliers.
 */
export const STAT_KEYS = [
  'tapDamage',
  'allDamage',
  'critChance',
  'critDamage',
  'goldGain',
  'companionDamage',
  'familiarDamage',
  'attackSpeed',
  'manaRegen',
  'maxMana',
  'abilityPower',
  'abilityDuration',
  'shardGain',
  'relicPower',
  'offlineHours',
  'startStage',
] as const;

export type StatKey = (typeof STAT_KEYS)[number];

export type StatUnit = 'percent' | 'multiplier' | 'hours' | 'stages';

export interface StatInfo {
  label: string;
  unit: StatUnit;
}

export const STAT_INFO: Record<StatKey, StatInfo> = {
  tapDamage: { label: 'Tap damage', unit: 'percent' },
  allDamage: { label: 'All damage', unit: 'percent' },
  critChance: { label: 'Critical chance', unit: 'percent' },
  critDamage: { label: 'Critical damage', unit: 'multiplier' },
  goldGain: { label: 'Gold gain', unit: 'percent' },
  companionDamage: { label: 'Companion damage', unit: 'percent' },
  familiarDamage: { label: 'Familiar damage', unit: 'percent' },
  attackSpeed: { label: 'Attack speed', unit: 'percent' },
  manaRegen: { label: 'Mana regeneration', unit: 'percent' },
  maxMana: { label: 'Maximum mana', unit: 'percent' },
  abilityPower: { label: 'Ability power', unit: 'percent' },
  abilityDuration: { label: 'Ability duration', unit: 'percent' },
  shardGain: { label: 'Ancient Shard gain', unit: 'percent' },
  relicPower: { label: 'Relic power', unit: 'percent' },
  offlineHours: { label: 'Offline cap', unit: 'hours' },
  startStage: { label: 'Starting stage', unit: 'stages' },
};

export type Bonuses = Record<StatKey, number>;

export function emptyBonuses(): Bonuses {
  const out = {} as Bonuses;
  for (const key of STAT_KEYS) out[key] = 0;
  return out;
}

/** Human-readable bonus, e.g. "+12%", "+0.5x", "+1 hr". */
function trimNumber(value: number, digits: number): string {
  const fixed = value.toFixed(digits);
  return digits > 0 ? fixed.replace(/\.?0+$/, '') : fixed;
}

export function formatBonus(stat: StatKey, value: number): string {
  switch (STAT_INFO[stat].unit) {
    case 'percent':
      return `+${trimNumber(value * 100, value * 100 < 10 ? 1 : 0)}%`;
    case 'multiplier':
      return `+${trimNumber(value, 2)}x`;
    case 'hours':
      return `+${trimNumber(value, 2)} hr`;
    case 'stages':
      return `+${trimNumber(value, 0)} stage${value === 1 ? '' : 's'}`;
  }
}
