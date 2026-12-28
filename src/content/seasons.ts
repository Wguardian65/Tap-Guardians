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
  /** Battlefield weather while the season runs: falling snow, or lanterns drifting up. */
  weather: 'snow' | 'lanterns' | null;
  /** Short name for the menu tile and messages. */
  shortName: string;
  /** Today's line while the day's gift is unopened. */
  giftWaiting: string;
  /** Short lines for the event screen. */
  lore: string;
  /** What the event's monsters are called together ("Christmas monsters"). */
  monstersName: string;
  /** The once-a-day gift ("present", "Lucky Envelope"), singular and plural. */
  gift: { one: string; many: string };
  /** Toast when the event boss takes a boss stage (`{boss}` and `{currency}` are filled in). */
  bossToast: string;
  /** Painted art ids in assets/ui/season (manifest "painted"); icons are drawn until they are listed. */
  art: { banner: string; currency: string; gift: string };
  /** Drawn icon used for the currency until its painted art is listed. */
  currencyIcon: 'snowflake' | 'lantern';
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
      shortName: 'Christmas',
      giftWaiting: 'A present is waiting under the tree',
      lore: 'The realms are dusted white. Gingerbread, frost and soot-stained imps wander among the usual monsters, and Krampus prowls the boss stages with a sack full of Snowflakes.',
      monstersName: 'Christmas monsters',
      gift: { one: 'present', many: 'presents' },
      bossToast: '{boss} has come for the boss stage. Beat him for a sack of {currency}.',
      art: { banner: 'banner', currency: 'snowflake', gift: 'present' },
      currencyIcon: 'snowflake',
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
  {
    id: 'moonrise-festival',
    name: 'Moonrise Festival',
    startsOn: '2027-01-08',
    endsOn: '2027-02-21',
    specialChanceMultiplier: 1.5,
    trailId: 'firework-arc',
    description:
      'Paper lanterns rise over every realm for the new year. Festival monsters and the Moon Dragon carry Lanterns: open a Lucky Envelope every day and fill the reward track for the Moonrise Aura, Border and title.',
    event: {
      currency: { one: 'Lantern', many: 'Lanterns' },
      monsters: ['lantern-wisp', 'firecracker-imp', 'paper-dragon', 'jade-lion'],
      boss: 'moon-dragon',
      bonusEvery: 120,
      weather: 'lanterns',
      shortName: 'Moonrise',
      giftWaiting: 'A Lucky Envelope is waiting among the lanterns',
      lore: 'The new year rises with the moon. Lantern wisps, firecracker imps, paper dragons and jade lions dance through the realms, and the Moon Dragon descends on the boss stages, its coils hung with Lanterns.',
      monstersName: 'festival monsters',
      gift: { one: 'Lucky Envelope', many: 'Lucky Envelopes' },
      bossToast: 'The {boss} descends on the boss stage. Beat it for a shower of {currency}.',
      art: { banner: 'moonrise-banner', currency: 'moonrise-lantern', gift: 'moonrise-envelope' },
      currencyIcon: 'lantern',
      // A longer festival (45 days) than Frostfall, so the track reaches a little further.
      milestones: [
        { at: 10, rewards: [{ kind: 'crystals', amount: 10 }] },
        { at: 35, rewards: [{ kind: 'keys', tier: 1, count: 2 }] },
        { at: 70, rewards: [{ kind: 'crystals', amount: 20 }] },
        { at: 120, rewards: [{ kind: 'keys', tier: 2, count: 1 }] },
        { at: 190, rewards: [{ kind: 'trail', id: 'firework-arc' }] },
        { at: 270, rewards: [{ kind: 'crystals', amount: 30 }] },
        { at: 370, rewards: [{ kind: 'keys', tier: 2, count: 2 }] },
        { at: 490, rewards: [{ kind: 'cosmetic', id: 'moonrise-border' }] },
        { at: 630, rewards: [{ kind: 'crystals', amount: 50 }] },
        { at: 800, rewards: [{ kind: 'keys', tier: 3, count: 1 }] },
        { at: 1000, rewards: [{ kind: 'crystals', amount: 60 }, { kind: 'keys', tier: 2, count: 2 }] },
        { at: 1250, rewards: [{ kind: 'cosmetic', id: 'moonrise-aura' }, { kind: 'title', id: 'moonrise-hero' }] },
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
