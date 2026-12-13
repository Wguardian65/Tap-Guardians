const DAY_MS = 86_400_000;

/** One milestone on a seasonal reward track, paid when the season's currency earned reaches `at`. */
export type SeasonReward =
  | { kind: 'crystals'; amount: number }
  | { kind: 'keys'; tier: number; count: number }
  | { kind: 'trail'; id: string }
  | { kind: 'cosmetic'; id: string }
  | { kind: 'title'; id: string };

export interface SeasonMilestone {
  at: number;
  rewards: SeasonReward[];
}

/** The full event a season can run: its own currency, monsters, boss, daily present and reward track. */
export interface SeasonEvent {
  /** Currency name, singular and plural. */
  currency: { one: string; many: string };
  /** Monster defs (realmId 'season:<id>') that replace some ordinary monsters while the season runs. */
  monsters: string[];
  /** Boss def that sometimes replaces an ordinary boss (never a Realm Guardian). */
  boss: string;
  milestones: SeasonMilestone[];
  /** After the last milestone, every `bonusEvery` more currency earned pays a gift box. */
  bonusEvery: number;
  /** Battlefield weather while the season runs. */
  weather: 'snow' | null;
  /** Short lines for the event screen. */
  lore: string;
}

export interface SeasonDef {
  id: string;
  name: string;
  /** First UTC day of the season, inclusive (YYYY-MM-DD). */
  startsOn: string;
  /** Last UTC day of the season, inclusive (YYYY-MM-DD). */
  endsOn: string;
  /** Multiplier on the special monster chance while the season is running. */
  specialChanceMultiplier: number;
  /** Slash trail sold in the Shop only during this season. */
  trailId: string;
  description: string;
  /** Present when the season runs a full event (currency, monsters, track). */
  event?: SeasonEvent;
}

export const SEASONS: SeasonDef[] = [
  {
    id: 'lantern-festival',
    name: 'Lantern Festival',
    startsOn: '2026-12-01',
    endsOn: '2026-12-12',
    specialChanceMultiplier: 2,
    trailId: 'lantern-arc',
    description: 'Lanterns drift over the realms. Special monsters appear twice as often, and the Lantern Arc is sold only during the festival.',
  },
  {
    id: 'frostfall-christmas',
    name: 'Frostfall Christmas',
    startsOn: '2026-12-13',
    endsOn: '2027-01-07',
    specialChanceMultiplier: 1.5,
    trailId: 'candy-cane-arc',
    description:
      'Snow falls on every realm. Christmas monsters and Krampus carry Snowflakes: open a present every day and fill the reward track for the Frostfall Aura, Border and title.',
    event: {
      currency: { one: 'Snowflake', many: 'Snowflakes' },
      monsters: ['gingerbread-brute', 'frost-sprite', 'coal-imp', 'snowman-golem'],
      boss: 'krampus',
      bonusEvery: 100,
      weather: 'snow',
      lore: 'The realms are dusted white. Gingerbread, frost and soot-stained imps wander among the usual monsters, and Krampus prowls the boss stages with a sack full of Snowflakes.',
      milestones: [
        { at: 10, rewards: [{ kind: 'crystals', amount: 10 }] },
        { at: 30, rewards: [{ kind: 'keys', tier: 1, count: 2 }] },
        { at: 60, rewards: [{ kind: 'crystals', amount: 20 }] },
        { at: 100, rewards: [{ kind: 'keys', tier: 2, count: 1 }] },
        { at: 160, rewards: [{ kind: 'trail', id: 'candy-cane-arc' }] },
        { at: 230, rewards: [{ kind: 'crystals', amount: 30 }] },
        { at: 320, rewards: [{ kind: 'keys', tier: 2, count: 2 }] },
        { at: 420, rewards: [{ kind: 'cosmetic', id: 'frostfall-border' }] },
        { at: 540, rewards: [{ kind: 'crystals', amount: 50 }] },
        { at: 680, rewards: [{ kind: 'keys', tier: 3, count: 1 }] },
        { at: 840, rewards: [{ kind: 'crystals', amount: 60 }, { kind: 'keys', tier: 2, count: 2 }] },
        { at: 1000, rewards: [{ kind: 'cosmetic', id: 'frostfall-aura' }, { kind: 'title', id: 'frostfall-hero' }] },
      ],
    },
  },
];

export function seasonStart(season: SeasonDef): number {
  return Date.parse(`${season.startsOn}T00:00:00Z`);
}

export function seasonEnd(season: SeasonDef): number {
  return Date.parse(`${season.endsOn}T00:00:00Z`) + DAY_MS;
}

export function activeSeason(now: number): SeasonDef | null {
  return SEASONS.find((s) => now >= seasonStart(s) && now < seasonEnd(s)) ?? null;
}

export function nextSeason(now: number): SeasonDef | null {
  return (
    SEASONS.filter((s) => seasonStart(s) > now).sort((a, b) => seasonStart(a) - seasonStart(b))[0] ?? null
  );
}

export function getSeason(id: string): SeasonDef | undefined {
  return SEASONS.find((s) => s.id === id);
}

/** The season running now when it has a full event, else null. */
export function activeSeasonEvent(now: number): (SeasonDef & { event: SeasonEvent }) | null {
  const season = activeSeason(now);
  return season?.event ? (season as SeasonDef & { event: SeasonEvent }) : null;
}

/** UTC calendar day (YYYY-MM-DD) of a timestamp, for once-a-day season presents. */
export function seasonDayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}
