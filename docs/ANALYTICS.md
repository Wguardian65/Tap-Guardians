# Reading the statistics

Events are in the Supabase table `events` (run these in the SQL Editor). Every event from version 1.2 on carries two
labels in `props`:

- `platform`: `ios` (the iPhone app), `android`, `web_installed` (added to the home screen) or `web`
- `test`: `true` for automated browsers, previews and local builds, the iPhone simulator, and tester devices

Older events, and iPhone app builds before 1.2, have no labels. Leave them out: most were test runs.

## Mark your own devices as testers

TestFlight looks the same as the App Store to the game, so mark each phone or browser you test on:

- In the game: **Settings → More**, tap the build number five times. It then reads "tester device".
- In a browser: open `https://tapguardians.vercel.app/?tester=1` once (`?tester=0` undoes it).

## Real players by day and platform

```sql
select at::date as day, props->>'platform' as platform, count(distinct player) as players
from public.events
where name = 'session_start' and props->>'test' = 'false'
group by 1, 2 order by 1 desc, 2;
```

## Where new players stop

```sql
with real_players as (
  select player from public.events
  where props->>'test' is not null
  group by player
  having bool_and(props->>'test' = 'false')
     and bool_or(name = 'session_start' and props->>'returning' = 'false')
)
select name, count(distinct player) as players
from public.events join real_players using (player)
where name in ('session_start', 'tutorial_done', 'first_companion', 'first_boss', 'first_chest', 'first_rebirth')
group by name order by players desc;
```

## Tutorial lessons reached

```sql
select (props->>'step')::int as lesson, count(distinct player) as players
from public.events
where name = 'tutorial_step' and props->>'test' = 'false'
group by 1 order by 1;
```
