/**
 * Every bonus the game can grant. Sources (equipment, companions, abilities, paths...) add
 * numbers into a `Bonuses` record; `src/systems/modifiers.ts` turns the totals into multipliers.
 */
export const STAT_KEYS = [
  'tapDamage',
  'allDamage',
  'critChance',
  'critDamage',
  'goldGain',
  'companionDamage',
  'attackSpeed',
  'manaRegen',
  'maxMana',
  'abilityPower',
  'abilityDuration',
  'offlineHours',
  'startStage',
  'starPower',
  'starWealth',
] as const;

export type StatKey = (typeof STAT_KEYS)[number];

/** `doublings`: the value counts doublings (Star Power and Star Wealth multiply by 2 to that power). */
export type StatUnit = 'percent' | 'multiplier' | 'hours' | 'stages' | 'doublings';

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
  attackSpeed: { label: 'Attack speed', unit: 'percent' },
  manaRegen: { label: 'Mana regeneration', unit: 'percent' },
  maxMana: { label: 'Maximum mana', unit: 'percent' },
  abilityPower: { label: 'Ability power', unit: 'percent' },
  abilityDuration: { label: 'Ability duration', unit: 'percent' },
  offlineHours: { label: 'Offline cap', unit: 'hours' },
  startStage: { label: 'Starting stage', unit: 'stages' },
  starPower: { label: 'Star Power (all damage)', unit: 'doublings' },
  starWealth: { label: 'Star Wealth (gold)', unit: 'doublings' },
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
    case 'doublings': {
      const factor = Math.pow(2, value);
      return `x${factor < 1e6 ? trimNumber(factor, factor < 10 ? 2 : 0) : factor.toExponential(2).replace('e+', 'e')}`;
    }
  }
}
