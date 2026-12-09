-- Tap Guardians: play analytics, bug reports, guilds and the weekly Mythic Tower race.
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0001 and 0002 first.
--
-- Analytics and reports can only be added, never read, by players. You read them in the Table Editor.
-- Guilds and the race are reached only through the functions below (security definer), which check
-- who is asking; the tables themselves are closed to players.

-- Week key shared by guild bosses and the race: ISO week in UTC, Monday to Sunday, e.g. 2026-W50.
create or replace function public.tg_week(t timestamptz) returns text
language sql stable set search_path = '' as $$
  select to_char((t at time zone 'utc')::date, 'IYYY"-W"IW')
$$;

-- The caller's public leaderboard name, if they picked one.
create or replace function public.tg_name() returns text
language sql stable security definer set search_path = '' as $$
  select name from public.leaderboard where user_id = auth.uid()
$$;

-- Weekly guild boss health, in hits (1 per monster, 10 per boss): 1,500 per member, counting at least 3.
create or replace function public.tg_guild_hp(members int) returns bigint
language sql immutable set search_path = '' as $$
  select 1500::bigint * greatest(3, members)
$$;

---------------------------------------------------------------------------- Analytics

create table if not exists public.events (
  id      uuid primary key default gen_random_uuid(),
  at      timestamptz not null default now(),
  player  text not null check (char_length(player) between 8 and 64),
  session text not null check (char_length(session) between 8 and 64),
  name    text not null check (name ~ '^[a-z_]{2,40}$'),
  props   jsonb not null default '{}' check (pg_column_size(props) <= 4000),
  build   text check (char_length(build) <= 40)
);
create index if not exists events_at on public.events (at desc);
create index if not exists events_name_at on public.events (name, at desc);
alter table public.events enable row level security;
drop policy if exists "Anyone can add analytics events" on public.events;
create policy "Anyone can add analytics events" on public.events for insert to anon, authenticated with check (true);
revoke all on public.events from anon, authenticated;
grant insert on public.events to anon, authenticated;

---------------------------------------------------------------------------- Bug reports

create table if not exists public.reports (
  id      uuid primary key default gen_random_uuid(),
  at      timestamptz not null default now(),
  player  text check (char_length(player) <= 64),
  message text not null check (char_length(message) between 3 and 4000),
  context jsonb not null default '{}' check (pg_column_size(context) <= 60000),
  save    text check (save is null or octet_length(save) <= 2097152),
  status  text not null default 'new' check (status in ('new', 'seen', 'fixed', 'wontfix'))
);
create index if not exists reports_at on public.reports (at desc);
alter table public.reports enable row level security;
drop policy if exists "Anyone can send a report" on public.reports;
create policy "Anyone can send a report" on public.reports for insert to anon, authenticated with check (status = 'new');
revoke all on public.reports from anon, authenticated;
grant insert on public.reports to anon, authenticated;

---------------------------------------------------------------------------- Guilds

create table if not exists public.guilds (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 3 and 20 and name ~ '^[A-Za-z0-9][A-Za-z0-9 _.''-]*[A-Za-z0-9]$'),
  open       boolean not null default true,
  code       text not null unique,
  created_at timestamptz not null default now()
);
create unique index if not exists guilds_name_unique on public.guilds (lower(name));

create table if not exists public.guild_members (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  guild_id  uuid not null references public.guilds (id) on delete cascade,
  role      text not null default 'member' check (role in ('leader', 'member')),
  joined_at timestamptz not null default now()
);
create index if not exists guild_members_guild on public.guild_members (guild_id);

create table if not exists public.guild_hits (
  guild_id uuid not null references public.guilds (id) on delete cascade,
  week     text not null,
  user_id  uuid not null references auth.users (id) on delete cascade,
  hits     bigint not null default 0 check (hits >= 0),
  primary key (guild_id, week, user_id)
);

create table if not exists public.guild_claims (
  user_id  uuid not null references auth.users (id) on delete cascade,
  week     text not null,
  guild_id uuid not null,
  primary key (user_id, week)
);

alter table public.guilds enable row level security;
alter table public.guild_members enable row level security;
alter table public.guild_hits enable row level security;
alter table public.guild_claims enable row level security;
revoke all on public.guilds, public.guild_members, public.guild_hits, public.guild_claims from anon, authenticated;

-- The caller's guild with this week's boss and roster, or null when they are in none.
create or replace function public.my_guild() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  g public.guilds;
  wk text := public.tg_week(now());
  n int;
  total bigint;
begin
  if uid is null then return null; end if;
  select gg.* into g from public.guilds gg join public.guild_members m on m.guild_id = gg.id where m.user_id = uid;
  if not found then return null; end if;
  select count(*) into n from public.guild_members where guild_id = g.id;
  select coalesce(sum(hits), 0) into total from public.guild_hits where guild_id = g.id and week = wk;
  return jsonb_build_object(
    'id', g.id, 'name', g.name, 'open', g.open, 'code', g.code, 'week', wk,
    'members', n, 'hp', public.tg_guild_hp(n), 'hits', total,
    'claimed', exists (select 1 from public.guild_claims c where c.user_id = uid and c.week = wk),
    'role', (select role from public.guild_members where user_id = uid),
    'roster', coalesce((
      select jsonb_agg(jsonb_build_object(
          'name', coalesce(l.name, 'Guardian'), 'role', m.role, 'you', m.user_id = uid,
          'hits', coalesce(h.hits, 0), 'stage', coalesce(l.best_stage, 1))
        order by coalesce(h.hits, 0) desc, m.joined_at)
      from public.guild_members m
      left join public.leaderboard l on l.user_id = m.user_id
      left join public.guild_hits h on h.guild_id = m.guild_id and h.user_id = m.user_id and h.week = wk
      where m.guild_id = g.id), '[]'::jsonb));
end;
$$;

-- Open guilds with room, busiest first (no join codes).
create or replace function public.open_guilds() returns jsonb
language sql stable security definer set search_path = '' as $$
  with gs as (
    select g.id, g.name, g.created_at,
      (select count(*) from public.guild_members m where m.guild_id = g.id)::int as members,
      (select coalesce(sum(h.hits), 0) from public.guild_hits h where h.guild_id = g.id and h.week = public.tg_week(now()))::bigint as hits
    from public.guilds g
    where g.open
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'members', members, 'hp', public.tg_guild_hp(members), 'hits', hits)
    order by members desc, created_at), '[]'::jsonb)
  from (select * from gs where members < 20 order by members desc, created_at limit 50) t;
$$;

create or replace function public.create_guild(p_name text, p_open boolean) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  c text;
  gid uuid;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  if public.tg_name() is null then raise exception 'NO_NAME'; end if;
  if exists (select 1 from public.guild_members where user_id = uid) then raise exception 'IN_GUILD'; end if;
  if exists (select 1 from public.guilds where lower(name) = lower(nm)) then raise exception 'NAME_TAKEN'; end if;
  loop
    c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.guilds where code = c);
  end loop;
  insert into public.guilds (name, open, code) values (nm, coalesce(p_open, true), c) returning id into gid;
  insert into public.guild_members (user_id, guild_id, role) values (uid, gid, 'leader');
  return gid;
end;
$$;

-- Joins an open guild by id, or any guild by its code.
create or replace function public.join_guild(p_guild uuid, p_code text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  g public.guilds;
  n int;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  if public.tg_name() is null then raise exception 'NO_NAME'; end if;
  if exists (select 1 from public.guild_members where user_id = uid) then raise exception 'IN_GUILD'; end if;
  if p_code is not null and btrim(p_code) <> '' then
    select * into g from public.guilds where code = upper(btrim(p_code)) for update;
  else
    select * into g from public.guilds where id = p_guild and open for update;
  end if;
  if not found then raise exception 'NO_GUILD'; end if;
  select count(*) into n from public.guild_members where guild_id = g.id;
  if n >= 20 then raise exception 'GUILD_FULL'; end if;
  insert into public.guild_members (user_id, guild_id) values (uid, g.id);
  return g.id;
end;
$$;

-- Leaves the guild. A leaving leader hands over to the longest-serving member; an empty guild closes.
create or replace function public.leave_guild() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  r text;
  nxt uuid;
begin
  select guild_id, role into gid, r from public.guild_members where user_id = uid;
  if gid is null then return; end if;
  delete from public.guild_members where user_id = uid;
  if r = 'leader' then
    select user_id into nxt from public.guild_members where guild_id = gid order by joined_at limit 1;
    if nxt is null then
      delete from public.guilds where id = gid;
    else
      update public.guild_members set role = 'leader' where user_id = nxt;
    end if;
  end if;
end;
$$;

-- The leader can list the guild publicly or keep it to the join code.
create or replace function public.set_guild_open(p_open boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  gid uuid;
begin
  select guild_id into gid from public.guild_members where user_id = auth.uid() and role = 'leader';
  if gid is null then raise exception 'NOT_LEADER'; end if;
  update public.guilds set open = coalesce(p_open, true) where id = gid;
end;
$$;

-- Adds the caller's recent hits to this week's guild boss (at most 5,000 per call).
create or replace function public.add_guild_hits(p_hits int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  wk text := public.tg_week(now());
begin
  if uid is null or p_hits is null or p_hits <= 0 then return; end if;
  select guild_id into gid from public.guild_members where user_id = uid;
  if gid is null then return; end if;
  insert into public.guild_hits (guild_id, week, user_id, hits) values (gid, wk, uid, least(p_hits, 5000))
  on conflict (guild_id, week, user_id) do update set hits = public.guild_hits.hits + excluded.hits;
end;
$$;

-- True once per player per week, when their guild's boss has fallen; the game then pays the reward.
create or replace function public.claim_guild_reward() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  wk text := public.tg_week(now());
  n int;
  total bigint;
begin
  select guild_id into gid from public.guild_members where user_id = uid;
  if gid is null then return false; end if;
  select count(*) into n from public.guild_members where guild_id = gid;
  select coalesce(sum(hits), 0) into total from public.guild_hits where guild_id = gid and week = wk;
  if total < public.tg_guild_hp(n) then return false; end if;
  insert into public.guild_claims (user_id, week, guild_id) values (uid, wk, gid) on conflict do nothing;
  return found;
end;
$$;

---------------------------------------------------------------------------- Weekly Mythic Tower race

create table if not exists public.race_entries (
  user_id    uuid not null references auth.users (id) on delete cascade,
  week       text not null,
  best_floor int not null check (best_floor between 1 and 100),
  reached_at timestamptz not null default now(),
  primary key (user_id, week)
);
create index if not exists race_by_week on public.race_entries (week, best_floor desc, reached_at);

create table if not exists public.race_claims (
  user_id uuid not null references auth.users (id) on delete cascade,
  week    text not null,
  rank    int not null,
  floor   int not null,
  primary key (user_id, week)
);

alter table public.race_entries enable row level security;
alter table public.race_claims enable row level security;
revoke all on public.race_entries, public.race_claims from anon, authenticated;

-- Records the highest Mythic floor reached this week in a climb started from floor 1.
create or replace function public.report_race(p_floor int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or p_floor is null or p_floor < 1 or p_floor > 100 then return; end if;
  insert into public.race_entries (user_id, week, best_floor) values (uid, public.tg_week(now()), p_floor)
  on conflict (user_id, week) do update set best_floor = excluded.best_floor, reached_at = now()
    where public.race_entries.best_floor < excluded.best_floor;
end;
$$;

-- A week's standings (this week by default): top 50, the caller's place and how many raced.
create or replace function public.race_board(p_week text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with wk as (select coalesce(nullif(p_week, ''), public.tg_week(now())) as w),
  ranked as (
    select e.user_id, e.best_floor, e.reached_at,
      row_number() over (order by e.best_floor desc, e.reached_at)::int as r
    from public.race_entries e, wk where e.week = wk.w
  )
  select jsonb_build_object(
    'week', (select w from wk),
    'racers', (select count(*) from ranked),
    'me', (select jsonb_build_object('rank', r, 'floor', best_floor) from ranked where user_id = auth.uid()),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('rank', x.r, 'floor', x.best_floor, 'name', coalesce(l.name, 'Guardian'), 'you', coalesce(x.user_id = auth.uid(), false)) order by x.r)
      from (select * from ranked order by r limit 50) x
      left join public.leaderboard l on l.user_id = x.user_id), '[]'::jsonb));
$$;

-- Last week's result for the caller, once: {week, rank, floor}, or null (did not race, or already paid).
create or replace function public.claim_race_reward() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  wk text := public.tg_week(now() - interval '7 days');
  rk int;
  fl int;
begin
  if uid is null then return null; end if;
  select t.r, t.best_floor into rk, fl from (
    select user_id, best_floor, row_number() over (order by best_floor desc, reached_at)::int as r
    from public.race_entries where week = wk
  ) t where t.user_id = uid;
  if rk is null then return null; end if;
  insert into public.race_claims (user_id, week, rank, floor) values (uid, wk, rk, fl) on conflict do nothing;
  if not found then return null; end if;
  return jsonb_build_object('week', wk, 'rank', rk, 'floor', fl);
end;
$$;

---------------------------------------------------------------------------- Who may call what

revoke execute on function public.tg_week(timestamptz), public.tg_name(), public.tg_guild_hp(int) from public, anon, authenticated;
revoke execute on function public.my_guild(), public.open_guilds(), public.create_guild(text, boolean),
  public.join_guild(uuid, text), public.leave_guild(), public.set_guild_open(boolean), public.add_guild_hits(int),
  public.claim_guild_reward(), public.report_race(int), public.race_board(text), public.claim_race_reward()
  from public, anon;
grant execute on function public.open_guilds(), public.race_board(text) to anon, authenticated;
grant execute on function public.my_guild(), public.create_guild(text, boolean), public.join_guild(uuid, text),
  public.leave_guild(), public.set_guild_open(boolean), public.add_guild_hits(int), public.claim_guild_reward(),
  public.report_race(int), public.claim_race_reward() to authenticated;
