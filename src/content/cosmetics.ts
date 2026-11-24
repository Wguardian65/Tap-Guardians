export interface SlashTrailDef {
  id: string;
  name: string;
  description: string;
  /** Tint applied to the Guardian's slash effect. */
  color: number;
  /** Realm Crystals. Zero means owned from the start. */
  cost: number;
  /** Season id when the trail is only sold during that season. */
  season: string | null;
}

export const DEFAULT_SLASH_TRAIL = 'steel-arc';

export const SLASH_TRAILS: SlashTrailDef[] = [
  {
    id: DEFAULT_SLASH_TRAIL,
    name: 'Steel Arc',
    description: 'The plain silver arc every Guardian starts with.',
    color: 0xe8fbff,
    cost: 0,
    season: null,
  },
  {
    id: 'ember-arc',
    name: 'Ember Arc',
    description: 'A trail of sparks left by a blade still hot from the forge.',
    color: 0xff7a2e,
    cost: 40,
    season: null,
  },
  {
    id: 'frost-arc',
    name: 'Frost Arc',
    description: 'Cold light that hangs in the air for a moment after each swing.',
    color: 0x7fd6ff,
    cost: 60,
    season: null,
  },
  {
    id: 'void-arc',
    name: 'Void Arc',
    description: 'A dark violet crescent edged with a thin ring of light.',
    color: 0xb38cff,
    cost: 90,
    season: null,
  },
  {
    id: 'gilded-arc',
    name: 'Gilded Arc',
    description: 'Gold leaf that scatters with every strike.',
    color: 0xffd76a,
    cost: 150,
    season: null,
  },
  {
    id: 'lantern-arc',
    name: 'Lantern Arc',
    description: 'A warm lantern glow, sold only during the Lantern Festival.',
    color: 0xffb347,
    cost: 60,
    season: 'lantern-festival',
  },
];

export function getSlashTrail(id: string): SlashTrailDef | undefined {
  return SLASH_TRAILS.find((t) => t.id === id);
}
