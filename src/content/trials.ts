export const TRIAL_KINDS = ['realm', 'void'] as const;
export type TrialKind = (typeof TRIAL_KINDS)[number];

export interface TrialDef {
  id: TrialKind;
  name: string;
  summary: string;
  /** Short label for the live HUD pill. */
  pill: string;
}

export const TRIALS: TrialDef[] = [
  {
    id: 'realm',
    name: 'Realm Trial',
    pill: 'Realm Trial',
    summary: 'A timed climb from scratch. Pick a Guardian, take Trial Boons every ten stages, and race the clock.',
  },
  {
    id: 'void',
    name: 'Void Trial',
    pill: 'Void Trial',
    summary: 'A shorter, harder climb. Monsters have more health and drop more gold, and the payout is richer.',
  },
];

export function getTrialDef(id: string): TrialDef | undefined {
  return TRIALS.find((t) => t.id === id);
}

export function isTrialKind(id: string): id is TrialKind {
  return (TRIAL_KINDS as readonly string[]).includes(id);
}
