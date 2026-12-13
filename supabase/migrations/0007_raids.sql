-- Tap Guardians: Guild Raids.
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0001 to 0006 first.
--
-- Each ISO week every guild fights one Raid Boss with a shared health bar. A member has 3 attempts per UTC
-- day; each attempt is opened here (which uses it up) and finished here with the Raid Points it scored, which
-- this file checks and caps. When the boss falls the next, harder tier begins. The game pays tier rewards
-- to members who attacked that week. Tables are closed to players; only these functions reach them.

-- This week's Raid Boss, in the same rotation as raidBossForWeek in src/content/raids.ts.
create or replace function public.tg_raid_boss(wk text) returns text
language sql immutable set search_path = '' as $$
  select (array['gorrak', 'sylvanyx', 'vyrmathra', 'hollow-king'])[
    ((substr(wk, 1, 4)::int * 53 + substr(wk, 7, 2)::int) % 4) + 1]
$$;

-- Raid Points needed to clear `tier` for a guild of `size` members (counting at least 3).
create or replace function public.tg_raid_tier_hp(tier int, size int) returns bigint
language sql immutable set search_path = '' as $$
  select ceil(400 * greatest(3, size) * power(1.5, greatest(1, tier) - 1))::bigint
$$;

create table if not exists public.raid_weeks (
  guild_id    uuid not null references public.guilds (id) on delete cascade,
  week        text not null,
  boss        text not null,
  -- Members counted when the week's first attempt began; the tiers' health uses it all week.
  size        int not null check (size between 1 and 100),
  tier        int not null default 1 check (tier between 1 and 1000),
  tier_damage bigint not null default 0 check (tier_damage >= 0),
  total       bigint not null default 0 check (total >= 0),
  updated_at  timestamptz not null default now(),
  primary key (guild_id, week)
);
create index if not exists raid_weeks_board on public.raid_weeks (week, tier desc, total desc);

create table if not exists public.raid_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  guild_id    uuid not null references public.guilds (id) on delete cascade,
  week        text not null,
  day         date not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  points      int check (points between 0 and 1200)
);
create index if not exists raid_attempts_by_user_day on public.raid_attempts (user_id, day);
create index if not exists raid_attempts_by_guild_week on public.raid_attempts (guild_id, week);

alter table public.raid_weeks enable row level security;
alter table public.raid_attempts enable row level security;
revoke all on public.raid_weeks, public.raid_attempts from anon, authenticated;

-- The raid view for one guild and week: boss, tier, health, and each member's points and attempts.
create or replace function public.tg_raid_view(gid uuid, wk text, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  rw public.raid_weeks;
  n int;
  size int;
  today date := (now() at time zone 'utc')::date;
  used int;
begin
  select count(*) into n from public.guild_members where guild_id = gid;
  select * into rw from public.raid_weeks where guild_id = gid and week = wk;
  size := coalesce(rw.size, greatest(3, n));
  select count(*) into used from public.raid_attempts where user_id = uid and day = today;
  return jsonb_build_object(
    'week', wk,
    'boss', coalesce(rw.boss, public.tg_raid_boss(wk)),
    'tier', coalesce(rw.tier, 1),
    'tierDamage', coalesce(rw.tier_damage, 0),
    'tierHp', public.tg_raid_tier_hp(coalesce(rw.tier, 1), size),
    'total', coalesce(rw.total, 0),
    'size', size,
    'attemptsToday', used,
    'attemptsLeft', greatest(0, 3 - used),
    'myPoints', coalesce((select sum(points) from public.raid_attempts where user_id = uid and guild_id = gid and week = wk), 0),
    'myAttempts', (select count(*) from public.raid_attempts where user_id = uid and guild_id = gid and week = wk and finished_at is not null),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
          'name', coalesce(l.name, 'Guardian'), 'you', m.user_id = uid,
          'points', coalesce(a.points, 0), 'attempts', coalesce(a.attempts, 0))
        order by coalesce(a.points, 0) desc, m.joined_at)
      from public.guild_members m
      left join public.leaderboard l on l.user_id = m.user_id
      left join (
        select user_id, sum(points)::bigint as points, count(*)::int as attempts
        from public.raid_attempts where guild_id = gid and week = wk and finished_at is not null group by user_id
      ) a on a.user_id = m.user_id
      where m.guild_id = gid), '[]'::jsonb));
end;
$$;
revoke all on function public.tg_raid_view(uuid, text, uuid) from anon, authenticated;

-- The caller's raid this week, plus last week's cleared tiers and whether they attacked (for rewards).
-- Null when they are in no guild.
create or replace function public.my_raid() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  wk text := public.tg_week(now());
  prev text := public.tg_week(now() - interval '7 days');
  last_tier int;
  last_mine int;
begin
  if uid is null then return null; end if;
  select guild_id into gid from public.guild_members where user_id = uid;
  if gid is null then return null; end if;
  select tier into last_tier from public.raid_weeks where guild_id = gid and week = prev;
  select count(*) into last_mine from public.raid_attempts where user_id = uid and week = prev and finished_at is not null;
  return public.tg_raid_view(gid, wk, uid) || jsonb_build_object(
    'prev', jsonb_build_object('week', prev, 'cleared', greatest(0, coalesce(last_tier, 1) - 1), 'attacked', last_mine > 0));
end;
$$;

-- Opens an attempt and uses one of today's three. Returns { id, boss, tier }.
create or replace function public.start_raid_attempt() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  wk text := public.tg_week(now());
  today date := (now() at time zone 'utc')::date;
  used int;
  n int;
  rw public.raid_weeks;
  aid uuid;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  select guild_id into gid from public.guild_members where user_id = uid;
  if gid is null then raise exception 'NO_GUILD_RAID'; end if;
  -- One at a time per player, so two tabs cannot open the same attempt twice.
  perform pg_advisory_xact_lock(hashtext('raid:' || uid::text));
  select count(*) into used from public.raid_attempts where user_id = uid and day = today;
  if used >= 3 then raise exception 'NO_ATTEMPTS'; end if;
  select count(*) into n from public.guild_members where guild_id = gid;
  insert into public.raid_weeks (guild_id, week, boss, size) values (gid, wk, public.tg_raid_boss(wk), greatest(3, n))
  on conflict (guild_id, week) do nothing;
  select * into rw from public.raid_weeks where guild_id = gid and week = wk;
  insert into public.raid_attempts (user_id, guild_id, week, day) values (uid, gid, wk, today) returning id into aid;
  return jsonb_build_object('id', aid, 'boss', rw.boss, 'tier', rw.tier);
end;
$$;

-- Finishes an attempt with its Raid Points and adds them to the guild's boss, clearing tiers as it goes.
-- Points are capped at 1,200 and by the time since the attempt opened (at most 60 a second plus 300, since a
-- raid boss can fall early); an attempt left open over 15 minutes scores nothing. Returns my_raid().
create or replace function public.finish_raid_attempt(p_attempt uuid, p_points int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  att public.raid_attempts;
  elapsed numeric;
  pts int;
  rw public.raid_weeks;
  hp bigint;
  left_over bigint;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  select * into att from public.raid_attempts where id = p_attempt and user_id = uid for update;
  if not found or att.finished_at is not null then raise exception 'NO_ATTEMPT'; end if;
  elapsed := extract(epoch from now() - att.started_at);
  pts := greatest(0, least(coalesce(p_points, 0), 1200, floor(elapsed * 60 + 300)::int));
  if elapsed > 900 then pts := 0; end if;
  update public.raid_attempts set finished_at = now(), points = pts where id = att.id;

  select * into rw from public.raid_weeks where guild_id = att.guild_id and week = att.week for update;
  if found and pts > 0 then
    left_over := rw.tier_damage + pts;
    loop
      hp := public.tg_raid_tier_hp(rw.tier, rw.size);
      exit when left_over < hp or rw.tier >= 1000;
      left_over := left_over - hp;
      rw.tier := rw.tier + 1;
    end loop;
    update public.raid_weeks
      set tier = rw.tier, tier_damage = left_over, total = total + pts, updated_at = now()
      where guild_id = rw.guild_id and week = rw.week;
  end if;
  return public.my_raid();
end;
$$;

-- This week's top 20 guilds by tier reached, then Raid Points.
create or replace function public.raid_board() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', rk, 'name', name, 'tier', tier, 'total', total, 'mine', mine) order by rk), '[]'::jsonb)
  from (
    select row_number() over (order by r.tier desc, r.total desc, r.updated_at) as rk, g.name, r.tier, r.total,
      exists (select 1 from public.guild_members m where m.guild_id = r.guild_id and m.user_id = auth.uid()) as mine
    from public.raid_weeks r join public.guilds g on g.id = r.guild_id
    where r.week = public.tg_week(now())
    order by r.tier desc, r.total desc, r.updated_at
    limit 20
  ) t
$$;

revoke all on function public.my_raid(), public.start_raid_attempt(), public.finish_raid_attempt(uuid, int), public.raid_board() from anon;
grant execute on function public.my_raid(), public.start_raid_attempt(), public.finish_raid_attempt(uuid, int), public.raid_board() to authenticated;
