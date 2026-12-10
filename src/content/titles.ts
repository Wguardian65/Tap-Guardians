export interface TitleDef {
  id: string;
  name: string;
  description: string;
}

export const TITLES: TitleDef[] = [
  {
    id: 'the-thronebreaker',
    name: 'The Thronebreaker',
    description: 'Defeated Vaelkrath on the hundredth floor of the Normal Tower.',
  },
  {
    id: 'conqueror-of-eternity',
    name: 'Conqueror of Eternity',
    description: 'Defeated The Eternal on the hundredth floor of the Hard Tower.',
  },
  {
    id: 'the-unbound-slayer',
    name: 'Slayer of the Unbound',
    description: "Defeated Nhal'Zeroth Unbound on the hundredth floor of the Mythic Tower.",
  },
  { id: 'riftwalker', name: 'Riftwalker', description: 'Cleared all 100 stages of a Rift run.' },
  { id: 'deep-diver', name: 'Deep Diver', description: 'Reached stage 150 in the Deep Rift.' },
  { id: 'riftborn', name: 'Riftborn', description: 'Raised a Guardian to Rift mastery level 5.' },
];

const TITLE_BY_ID = new Map(TITLES.map((t) => [t.id, t]));

export function getTitleDef(id: string): TitleDef | undefined {
  return TITLE_BY_ID.get(id);
}
