-- Tap Guardians: Arena online opponents and the season board.
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0001 to 0006 first.
--
-- Signed-in players publish their Arena team (Guardian + three companions, with stars and evolutions) and rating.
-- Other players fight those saved teams: the game plays the defending team with its usual opponent AI, so fights
-- stay instant and work at any time. Like the other boards this is client-reported, so not cheat-proof; the
-- functions check shapes and limit how often each player can write.
-- The table is closed to players; everything goes through the checked functions below.

create table if not exists public.arena_teams (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  -- The season is the UTC month, e.g. 2026-12.
  season       text not null check (season ~ '^\d{4}-\d{2}$'),
  rating       int not null check (rating between 0 and 5000),
  best         int not null check (best between 0 and 5000),
  -- [{kind, id, stars, evolution}] x4: the Guardian first, then three companions.
  team         jsonb not null,
  defenses     int not null default 0,
  defense_wins int not null default 0,
  updated_at   timestamptz not null default now()
);
create index if not exists arena_teams_by_rating on public.arena_teams (season, rating desc);

alter table public.arena_teams enable row level security;
revoke all on public.arena_teams from anon, authenticated;

-- Checks a team: exactly four fighters, a Guardian then three distinct companions, sane stars and evolutions.
create or replace function public.tg_arena_team_ok(p_team jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  f jsonb;
  i int := 0;
  ids text[] := '{}';
begin
  if jsonb_typeof(p_team) <> 'array' or jsonb_array_length(p_team) <> 4 then return false; end if;
  for f in select * from jsonb_array_elements(p_team) loop
    if jsonb_typeof(f) <> 'object' then return false; end if;
    if (f->>'kind') is distinct from (case when i = 0 then 'guardian' else 'companion' end) then return false; end if;
    if coalesce(f->>'id', '') !~ '^[a-z][a-z-]{1,39}$' then return false; end if;
    if jsonb_typeof(f->'stars') <> 'number' or (f->>'stars')::numeric not between 1 and 8 then return false; end if;
    if jsonb_typeof(f->'evolution') <> 'number' or (f->>'evolution')::numeric not between 1 and 3 then return false; end if;
    if f->>'id' = any(ids) then return false; end if;
    ids := ids || (f->>'id');
    i := i + 1;
  end loop;
  return true;
end;
$$;

-- Publishes (or refreshes) the caller's team and rating for the current season.
create or replace function public.arena_publish(p_rating int, p_best int, p_team jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  s text := to_char((now() at time zone 'utc')::date, 'YYYY-MM');
  t jsonb;
begin
  if uid is null or p_rating is null or not public.tg_arena_team_ok(p_team) then return; end if;
  if not public.tg_allow('arena-publish', 1, 60, interval '1 hour') then return; end if;
  -- Keep only the four known keys of each fighter.
  select jsonb_agg(jsonb_build_object('kind', x->>'kind', 'id', x->>'id', 'stars', round((x->>'stars')::numeric), 'evolution', round((x->>'evolution')::numeric)))
    into t from jsonb_array_elements(p_team) x;
  insert into public.arena_teams (user_id, season, rating, best, team)
  values (uid, s, greatest(0, least(5000, p_rating)), greatest(0, least(5000, coalesce(p_best, p_rating))), t)
  on conflict (user_id) do update
    set season = excluded.season, rating = excluded.rating, best = excluded.best, team = excluded.team, updated_at = now(),
        -- A new season starts the defence record again.
        defenses = case when public.arena_teams.season = excluded.season then public.arena_teams.defenses else 0 end,
        defense_wins = case when public.arena_teams.season = excluded.season then public.arena_teams.defense_wins else 0 end;
end;
$$;

-- Up to 12 other players near a rating, active in the last 30 days of this season, nearest first.
create or replace function public.arena_opponents(p_rating int) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.user_id, 'name', coalesce(l.name, 'Guardian'), 'rating', x.rating, 'team', x.team) order by x.d), '[]'::jsonb)
  from (
    select a.user_id, a.rating, a.team, abs(a.rating - coalesce(p_rating, 1000)) as d
    from public.arena_teams a
    where a.season = to_char((now() at time zone 'utc')::date, 'YYYY-MM')
      and a.updated_at > now() - interval '30 days'
      and a.user_id is distinct from auth.uid()
    order by abs(a.rating - coalesce(p_rating, 1000)), a.updated_at desc
    limit 12
  ) x
  left join public.leaderboard l on l.user_id = x.user_id;
$$;

-- Records an attack on another player's team: the defender's record counts it, and holds when the attacker lost.
create or replace function public.arena_report(p_defender uuid, p_attacker_won boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_defender is null or p_defender = auth.uid() or p_attacker_won is null then return; end if;
  -- The game allows 10 fights a day; leave a little room.
  if not public.tg_allow('arena-report', 1, 15, interval '1 day') then return; end if;
  update public.arena_teams
    set defenses = defenses + 1, defense_wins = defense_wins + (case when p_attacker_won then 0 else 1 end)
    where user_id = p_defender;
end;
$$;

-- This season's top 50 by rating, the caller's place and record, and how many are on the board.
create or replace function public.arena_board() returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (select to_char((now() at time zone 'utc')::date, 'YYYY-MM') as id),
  ranked as (
    select a.user_id, a.rating, a.team, a.defenses, a.defense_wins,
      row_number() over (order by a.rating desc, a.updated_at)::int as r
    from public.arena_teams a, s where a.season = s.id
  )
  select jsonb_build_object(
    'season', (select id from s),
    'players', (select count(*) from ranked),
    'me', (select jsonb_build_object('rank', r, 'rating', rating, 'defenses', defenses, 'held', defense_wins) from ranked where user_id = auth.uid()),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('rank', x.r, 'rating', x.rating, 'guardian', x.team->0->>'id',
        'name', coalesce(l.name, 'Guardian'), 'you', coalesce(x.user_id = auth.uid(), false)) order by x.r)
      from (select * from ranked order by r limit 50) x
      left join public.leaderboard l on l.user_id = x.user_id), '[]'::jsonb));
$$;

revoke all on function public.tg_arena_team_ok(jsonb) from public, anon, authenticated;
revoke all on function public.arena_publish(int, int, jsonb) from public, anon;
revoke all on function public.arena_report(uuid, boolean) from public, anon;
grant execute on function public.arena_publish(int, int, jsonb) to authenticated;
grant execute on function public.arena_report(uuid, boolean) to authenticated;
grant execute on function public.arena_opponents(int) to anon, authenticated;
grant execute on function public.arena_board() to anon, authenticated;
