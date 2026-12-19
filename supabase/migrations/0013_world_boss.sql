-- Tap Guardians: World Boss weekends.
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0001 to 0012 first.
--
-- Every Saturday and Sunday (UTC) one giant boss has a single health bar shared by every signed-in player. A player
-- has 3 attempts per UTC day; each attempt is opened here (which uses it up) and finished here with the points it
-- scored, which this file checks and caps (the same rules as Guild Raids). Each time the shared bar empties the next,
-- harder tier begins. After the weekend the game pays every player who attacked for each tier the world cleared.
-- Tables are closed to players; only these functions reach them.

-- The weekend a moment belongs to: the date of its Saturday (on weekdays, the weekend just past).
-- Matches worldBossWeekend in src/content/worldBoss.ts.
create or replace function public.tg_wb_weekend(ts timestamptz) returns date
language sql immutable set search_path = '' as $$
  select (ts at time zone 'utc')::date - ((extract(dow from (ts at time zone 'utc'))::int + 1) % 7)
$$;

create or replace function public.tg_wb_active(ts timestamptz) returns boolean
language sql immutable set search_path = '' as $$
  select extract(dow from (ts at time zone 'utc'))::int in (0, 6)
$$;

-- The weekend's boss, in the same rotation as worldBossFor in src/content/worldBoss.ts.
create or replace function public.tg_wb_boss(wk date) returns text
language sql immutable set search_path = '' as $$
  select (array['wb-worldeater', 'wb-archon', 'wb-obsidian', 'wb-nightmare'])[
    (floor(extract(epoch from wk::timestamp) / 604800)::bigint % 4)::int + 1]
$$;

-- Shared points needed to clear `tier`. Matches worldBossTierHp (BALANCE.worldBoss: 20,000 growing 1.6x a tier).
create or replace function public.tg_wb_tier_hp(tier int) returns bigint
language sql immutable set search_path = '' as $$
  select round(20000 * power(1.6, greatest(1, tier) - 1))::bigint
$$;

create table if not exists public.world_boss_weekends (
  weekend     date primary key,
  boss        text not null,
  tier        int not null default 1 check (tier between 1 and 1000),
  tier_damage bigint not null default 0 check (tier_damage >= 0),
  total       bigint not null default 0 check (total >= 0),
  players     int not null default 0 check (players >= 0),
  updated_at  timestamptz not null default now()
);

create table if not exists public.world_boss_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  weekend     date not null,
  day         date not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  points      int check (points between 0 and 1200)
);
create index if not exists world_boss_attempts_by_user_day on public.world_boss_attempts (user_id, day);
create index if not exists world_boss_attempts_by_weekend on public.world_boss_attempts (weekend, user_id);

alter table public.world_boss_weekends enable row level security;
alter table public.world_boss_attempts enable row level security;
revoke all on public.world_boss_weekends, public.world_boss_attempts from anon, authenticated;

-- The World Boss as the caller sees it: this weekend's (or, on weekdays, the last weekend's) shared health, their
-- attempts and points, the top 10 attackers, and the last finished weekend's cleared tiers for rewards.
create or replace function public.my_world_boss() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  active boolean := public.tg_wb_active(now());
  wk date := public.tg_wb_weekend(now());
  prev date;
  today date := (now() at time zone 'utc')::date;
  w public.world_boss_weekends;
  pw public.world_boss_weekends;
  used int := 0;
  mine bigint := 0;
  rank int;
begin
  prev := case when active then wk - 7 else wk end;
  select * into w from public.world_boss_weekends where weekend = wk;
  select * into pw from public.world_boss_weekends where weekend = prev;
  if uid is not null then
    select count(*) into used from public.world_boss_attempts where user_id = uid and day = today and weekend = wk;
    select coalesce(sum(points), 0) into mine from public.world_boss_attempts where user_id = uid and weekend = wk and finished_at is not null;
    if mine > 0 then
      select count(*) + 1 into rank from (
        select user_id, sum(points) as pts from public.world_boss_attempts
        where weekend = wk and finished_at is not null group by user_id
      ) t where t.pts > mine;
    end if;
  end if;
  return jsonb_build_object(
    'active', active,
    'weekend', wk,
    'boss', coalesce(w.boss, public.tg_wb_boss(wk)),
    'tier', coalesce(w.tier, 1),
    'tierDamage', coalesce(w.tier_damage, 0),
    'tierHp', public.tg_wb_tier_hp(coalesce(w.tier, 1)),
    'total', coalesce(w.total, 0),
    'players', coalesce(w.players, 0),
    'attemptsLeft', case when active then greatest(0, 3 - used) else 0 end,
    'myPoints', mine,
    'myRank', rank,
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('rank', rk, 'name', name, 'points', pts, 'you', you) order by rk)
      from (
        select row_number() over (order by sum(a.points) desc, min(a.finished_at)) as rk,
          coalesce(max(l.name), 'Guardian') as name, sum(a.points)::bigint as pts, a.user_id = uid as you
        from public.world_boss_attempts a
        left join public.leaderboard l on l.user_id = a.user_id
        where a.weekend = wk and a.finished_at is not null
        group by a.user_id
        order by sum(a.points) desc, min(a.finished_at)
        limit 10
      ) t), '[]'::jsonb),
    'prev', jsonb_build_object(
      'weekend', prev,
      'cleared', greatest(0, coalesce(pw.tier, 1) - 1),
      'attacked', uid is not null and exists (
        select 1 from public.world_boss_attempts where user_id = uid and weekend = prev and finished_at is not null and points > 0)));
end;
$$;

-- Opens an attempt and uses one of today's three. Only on a World Boss weekend. Returns { id, boss, tier }.
create or replace function public.start_world_boss_attempt() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  wk date := public.tg_wb_weekend(now());
  today date := (now() at time zone 'utc')::date;
  used int;
  w public.world_boss_weekends;
  aid uuid;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  if not public.tg_wb_active(now()) then raise exception 'NOT_WEEKEND'; end if;
  perform pg_advisory_xact_lock(hashtext('worldboss:' || uid::text));
  select count(*) into used from public.world_boss_attempts where user_id = uid and day = today;
  if used >= 3 then raise exception 'NO_ATTEMPTS'; end if;
  insert into public.world_boss_weekends (weekend, boss) values (wk, public.tg_wb_boss(wk))
  on conflict (weekend) do nothing;
  select * into w from public.world_boss_weekends where weekend = wk;
  insert into public.world_boss_attempts (user_id, weekend, day) values (uid, wk, today) returning id into aid;
  return jsonb_build_object('id', aid, 'boss', w.boss, 'tier', w.tier);
end;
$$;

-- Finishes an attempt with its points and adds them to the shared health, clearing tiers as it goes. Points are
-- capped at 1,200 and by the time since the attempt opened (at most 60 a second plus 300); an attempt left open
-- over 15 minutes scores nothing. Returns my_world_boss().
create or replace function public.finish_world_boss_attempt(p_attempt uuid, p_points int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  att public.world_boss_attempts;
  elapsed numeric;
  pts int;
  first boolean;
  w public.world_boss_weekends;
  hp bigint;
  left_over bigint;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  select * into att from public.world_boss_attempts where id = p_attempt and user_id = uid for update;
  if not found or att.finished_at is not null then raise exception 'NO_ATTEMPT'; end if;
  elapsed := extract(epoch from now() - att.started_at);
  pts := greatest(0, least(coalesce(p_points, 0), 1200, floor(elapsed * 60 + 300)::int));
  if elapsed > 900 then pts := 0; end if;
  first := not exists (
    select 1 from public.world_boss_attempts where user_id = uid and weekend = att.weekend and finished_at is not null);
  update public.world_boss_attempts set finished_at = now(), points = pts where id = att.id;

  select * into w from public.world_boss_weekends where weekend = att.weekend for update;
  if found then
    left_over := w.tier_damage + pts;
    loop
      hp := public.tg_wb_tier_hp(w.tier);
      exit when left_over < hp or w.tier >= 1000;
      left_over := left_over - hp;
      w.tier := w.tier + 1;
    end loop;
    update public.world_boss_weekends
      set tier = w.tier, tier_damage = left_over, total = total + pts,
          players = players + case when first then 1 else 0 end, updated_at = now()
      where weekend = w.weekend;
  end if;
  return public.my_world_boss();
end;
$$;

revoke all on function public.tg_wb_weekend(timestamptz), public.tg_wb_active(timestamptz), public.tg_wb_boss(date), public.tg_wb_tier_hp(int) from anon;
revoke all on function public.my_world_boss(), public.start_world_boss_attempt(), public.finish_world_boss_attempt(uuid, int) from anon;
grant execute on function public.my_world_boss(), public.start_world_boss_attempt(), public.finish_world_boss_attempt(uuid, int) to authenticated;
