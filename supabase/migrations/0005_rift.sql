-- Tap Guardians: Rift Runs boards (Deep Rift, Heat, Daily Rift, challenges) and the weekly guild Rift race.
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0001 to 0003 first.
--
-- Scores are reported by the game (client-reported, like the main leaderboard, so not cheat-proof).
-- The tables are closed to players; everything goes through the checked functions below.

---------------------------------------------------------------------------- Rift boards

-- One row per player per board and period: board is 'deep', 'heat', 'daily' or 'ch:<challenge>';
-- period is 'all' for the lasting boards, and the UTC day (2026-12-10) for the Daily Rift.
create table if not exists public.rift_scores (
  user_id    uuid not null references auth.users (id) on delete cascade,
  board      text not null check (board ~ '^(deep|heat|daily|ch:[a-z-]{3,20})$'),
  period     text not null check (period = 'all' or period ~ '^\d{4}-\d{2}-\d{2}$'),
  stage      int not null check (stage between 1 and 100000),
  heat       int not null default 0 check (heat between 0 and 100),
  guardian   text not null default '' check (char_length(guardian) <= 40),
  build      jsonb not null default '[]'::jsonb,
  reached_at timestamptz not null default now(),
  primary key (user_id, board, period)
);
create index if not exists rift_scores_by_board on public.rift_scores (board, period, stage desc, heat desc, reached_at);

alter table public.rift_scores enable row level security;
revoke all on public.rift_scores from anon, authenticated;

-- Records a run on a board. Keeps the best (stage, then Heat); the Daily Rift keeps the first attempt only.
create or replace function public.report_rift(p_board text, p_stage int, p_heat int, p_guardian text, p_build jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  per text := case when p_board = 'daily' then to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD') else 'all' end;
  b jsonb := case when jsonb_typeof(p_build) = 'array' then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select x from jsonb_array_elements_text(p_build) x limit 8) t) else '[]'::jsonb end;
begin
  if uid is null or p_stage is null or p_stage < 1 or p_stage > 100000 or p_board !~ '^(deep|heat|daily|ch:[a-z-]{3,20})$' then return; end if;
  if p_board = 'daily' then
    insert into public.rift_scores (user_id, board, period, stage, heat, guardian, build)
    values (uid, p_board, per, p_stage, 0, left(coalesce(p_guardian, ''), 40), b)
    on conflict (user_id, board, period) do nothing;
    return;
  end if;
  insert into public.rift_scores (user_id, board, period, stage, heat, guardian, build)
  values (uid, p_board, per, p_stage, greatest(0, least(100, coalesce(p_heat, 0))), left(coalesce(p_guardian, ''), 40), b)
  on conflict (user_id, board, period) do update
    set stage = excluded.stage, heat = excluded.heat, guardian = excluded.guardian, build = excluded.build, reached_at = now()
    where (case when p_board = 'heat' then (excluded.heat, excluded.stage) > (public.rift_scores.heat, public.rift_scores.stage)
                else (excluded.stage, excluded.heat) > (public.rift_scores.stage, public.rift_scores.heat) end);
end;
$$;

-- A board's top 50, the caller's place and how many are on it. The Heat board ranks Heat first.
create or replace function public.rift_board(p_board text, p_period text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with per as (select case when p_board = 'daily' then coalesce(nullif(p_period, ''), to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD')) else 'all' end as p),
  ranked as (
    select s.user_id, s.stage, s.heat, s.guardian, s.build,
      row_number() over (order by
        case when p_board = 'heat' then s.heat else s.stage end desc,
        case when p_board = 'heat' then s.stage else s.heat end desc,
        s.reached_at)::int as r
    from public.rift_scores s, per where s.board = p_board and s.period = per.p
  )
  select jsonb_build_object(
    'board', p_board,
    'period', (select p from per),
    'players', (select count(*) from ranked),
    'me', (select jsonb_build_object('rank', r, 'stage', stage, 'heat', heat) from ranked where user_id = auth.uid()),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('rank', x.r, 'stage', x.stage, 'heat', x.heat, 'guardian', x.guardian, 'build', x.build,
        'name', coalesce(l.name, 'Guardian'), 'you', coalesce(x.user_id = auth.uid(), false)) order by x.r)
      from (select * from ranked order by r limit 50) x
      left join public.leaderboard l on l.user_id = x.user_id), '[]'::jsonb));
$$;

---------------------------------------------------------------------------- Guild Rift race

-- Rift stages cleared this week, per guild member.
create table if not exists public.guild_rift (
  guild_id uuid not null references public.guilds (id) on delete cascade,
  week     text not null,
  user_id  uuid not null references auth.users (id) on delete cascade,
  stages   bigint not null default 0 check (stages >= 0),
  primary key (guild_id, week, user_id)
);
alter table public.guild_rift enable row level security;
revoke all on public.guild_rift from anon, authenticated;

-- Adds the caller's recent Rift stages to their guild's weekly total (at most 300 per call).
create or replace function public.add_rift_stages(p_stages int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  wk text := public.tg_week(now());
begin
  if uid is null or p_stages is null or p_stages < 1 then return; end if;
  select guild_id into gid from public.guild_members where user_id = uid;
  if gid is null then return; end if;
  insert into public.guild_rift (guild_id, week, user_id, stages) values (gid, wk, uid, least(p_stages, 300))
  on conflict (guild_id, week, user_id) do update set stages = public.guild_rift.stages + excluded.stages;
end;
$$;

-- This week's guild Rift race: top 20 guilds, the caller's guild and its members' stages.
create or replace function public.rift_guild_race() returns jsonb
language sql stable security definer set search_path = '' as $$
  with wk as (select public.tg_week(now()) as w),
  totals as (
    select g.id, g.name, coalesce(sum(r.stages), 0)::bigint as stages
    from public.guilds g join public.guild_rift r on r.guild_id = g.id, wk
    where r.week = wk.w group by g.id, g.name
  ),
  ranked as (select t.*, row_number() over (order by t.stages desc, t.name)::int as rk from totals t),
  mine as (select guild_id from public.guild_members where user_id = auth.uid())
  select jsonb_build_object(
    'week', (select w from wk),
    'top', coalesce((select jsonb_agg(jsonb_build_object('rank', rk, 'name', name, 'stages', stages, 'yours', id = (select guild_id from mine)) order by rk) from (select * from ranked order by rk limit 20) x), '[]'::jsonb),
    'mine', (
      select jsonb_build_object(
        'name', g.name,
        'rank', (select rk from ranked where id = g.id),
        'stages', coalesce((select stages from totals where id = g.id), 0),
        'members', coalesce((
          select jsonb_agg(jsonb_build_object('name', coalesce(l.name, 'Guardian'), 'stages', coalesce(r.stages, 0), 'you', m.user_id = auth.uid()) order by coalesce(r.stages, 0) desc)
          from public.guild_members m
          left join public.guild_rift r on r.guild_id = m.guild_id and r.user_id = m.user_id and r.week = (select w from wk)
          left join public.leaderboard l on l.user_id = m.user_id
          where m.guild_id = g.id), '[]'::jsonb))
      from public.guilds g where g.id = (select guild_id from mine)));
$$;

grant execute on function public.report_rift(text, int, int, text, jsonb) to authenticated;
grant execute on function public.rift_board(text, text) to anon, authenticated;
grant execute on function public.add_rift_stages(int) to authenticated;
grant execute on function public.rift_guild_race() to anon, authenticated;
