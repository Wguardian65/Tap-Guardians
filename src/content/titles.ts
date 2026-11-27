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
];

const TITLE_BY_ID = new Map(TITLES.map((t) => [t.id, t]));

export function getTitleDef(id: string): TitleDef | undefined {
  return TITLE_BY_ID.get(id);
}
