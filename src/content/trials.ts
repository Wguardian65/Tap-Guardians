export const TRIAL_KINDS = ['realm', 'void'] as const;
export type TrialKind = (typeof TRIAL_KINDS)[number];

export interface TrialDef {
  id: TrialKind;
  name: string;
  summary: string;
}

export const TRIALS: TrialDef[] = [
  {
    id: 'realm',
    name: 'Realm Trial',
    summary: 'Race to the highest stage you can reach before the timer runs out.',
  },
  {
    id: 'void',
    name: 'Void Trial',
    summary: 'A shorter, harder run where monsters are tougher but drop far more gold.',
  },
];

export function getTrialDef(id: string): TrialDef | undefined {
  return TRIALS.find((t) => t.id === id);
}
