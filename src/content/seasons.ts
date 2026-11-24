const DAY_MS = 86_400_000;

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
}

export const SEASONS: SeasonDef[] = [
  {
    id: 'lantern-festival',
    name: 'Lantern Festival',
    startsOn: '2026-12-01',
    endsOn: '2027-01-10',
    specialChanceMultiplier: 2,
    trailId: 'lantern-arc',
    description: 'Lanterns drift over the realms. Special monsters appear twice as often, and the Lantern Arc is sold only during the festival.',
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
