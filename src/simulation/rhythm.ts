import type { BossTellMode } from './state';

/** The one line above the abilities: the next thing the current fight is heading toward. */
export function battleGoalText(input: {
  tower: boolean;
  tell: BossTellMode | null;
  bossActive: boolean;
  bossWaiting: boolean;
  killsUntilBoss: number;
  realmGuardian: boolean;
  killsUntilKey: number;
}): { text: string; tone: 'strike' | 'braced' | 'plain' } {
  if (input.tell === 'windup') return { text: 'Strike now', tone: 'strike' };
  if (input.tell === 'braced') return { text: 'Boss is braced', tone: 'braced' };
  if (input.tower || input.bossActive) return { text: '', tone: 'plain' };
  if (input.bossWaiting || input.killsUntilBoss <= 0) return { text: 'Boss is waiting', tone: 'plain' };
  const name = input.realmGuardian ? 'Realm Guardian' : 'Boss';
  if (input.killsUntilKey < input.killsUntilBoss) return { text: `Chest key in ${input.killsUntilKey}`, tone: 'plain' };
  return { text: `${name} in ${input.killsUntilBoss}`, tone: 'plain' };
}
