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
    pill: 'Realm',
    summary: 'A week-long climb from scratch. Pick a Guardian, grab Trial Boons as you go, and push as deep as you can before time runs out.',
  },
  {
    id: 'void',
    name: 'Void Trial',
    pill: 'Void',
    summary: 'A three-day harder climb. Monsters hit harder and pay more gold — and the rewards are richer.',
  },
];

export function getTrialDef(id: string): TrialDef | undefined {
  return TRIALS.find((t) => t.id === id);
}

export function isTrialKind(id: string): id is TrialKind {
  return (TRIAL_KINDS as readonly string[]).includes(id);
}
