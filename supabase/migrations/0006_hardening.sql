-- Tap Guardians: harder-to-cheat leaderboards. Paste into the Supabase SQL Editor and press Run. Safe to run again.
-- Needs 0001 to 0005 first.
--
-- Scores still come from players' devices, so this cannot stop every cheat. It stops the easy ones:
--   * the main leaderboard can never be ahead of the player's own cloud save;
--   * best stage and Rebirths can only grow as fast as real play allows (a long gap allows a big jump);
--   * Rift scores must come with a believable run time, a real board and real Heat;
--   * the guild Rift race takes at most a believable number of stages per hour;
--   * everything is rate-limited per player.
-- Values that break a rule are held back (clamped), not rejected, so an honest player's save is never lost.

---------------------------------------------------------------------------- Growth limits

-- How far best stage and Rebirths may move after `minutes` without an update.
create or replace function public.tg_stage_allowance(minutes double precision) returns integer
language sql immutable set search_path = '' as $$
  select least(10000000, 500 + floor(greatest(0, minutes) * 60))::int;
$$;

create or replace function public.tg_rebirth_allowance(minutes double precision) returns integer
language sql immutable set search_path = '' as $$
  select least(10000000, 3 + floor(greatest(0, minutes) / 10))::int;
$$;

-- Cloud saves: the summary columns (which the leaderboard trusts) grow no faster than play allows.
create or replace function public.saves_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  mins double precision;
begin
  if tg_op = 'UPDATE' then
    mins := extract(epoch from (now() - old.updated_at)) / 60;
    new.best_stage := least(new.best_stage, old.best_stage + public.tg_stage_allowance(mins));
    new.rebirths := least(new.rebirths, old.rebirths + public.tg_rebirth_allowance(mins));
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists saves_touch on public.saves;
drop trigger if exists saves_guard on public.saves;
create trigger saves_guard before insert or update on public.saves
  for each row execute function public.saves_guard();

-- The main leaderboard: never ahead of the player's cloud save, and growth-limited like it.
create or replace function public.leaderboard_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  s record;
  mins double precision;
begin
  select best_stage, rebirths into s from public.saves where user_id = new.user_id;
  if found then
    new.best_stage := least(new.best_stage, greatest(1, s.best_stage));
    new.rebirths := least(new.rebirths, greatest(0, s.rebirths));
  elsif tg_op = 'INSERT' then
    new.best_stage := 1;
    new.rebirths := 0;
  end if;
  if tg_op = 'UPDATE' then
    mins := extract(epoch from (now() - old.updated_at)) / 60;
    new.best_stage := least(new.best_stage, old.best_stage + public.tg_stage_allowance(mins));
    new.rebirths := least(new.rebirths, old.rebirths + public.tg_rebirth_allowance(mins));
    -- Updates come at most every 10 seconds; faster ones keep the old values.
    if now() - old.updated_at < interval '10 seconds' then
      new.best_stage := old.best_stage;
      new.rebirths := old.rebirths;
    end if;
  end if;
  new.best_stage := greatest(1, new.best_stage);
  new.rebirths := greatest(0, new.rebirths);
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists leaderboard_touch on public.leaderboard;
drop trigger if exists leaderboard_guard on public.leaderboard;
create trigger leaderboard_guard before insert or update on public.leaderboard
  for each row execute function public.leaderboard_guard();

---------------------------------------------------------------------------- Rate limits

create table if not exists public.rate_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  action  text not null,
  amount  int not null default 1,
  at      timestamptz not null default now()
);
create index if not exists rate_log_by_user on public.rate_log (user_id, action, at desc);
alter table public.rate_log enable row level security;
revoke all on public.rate_log from anon, authenticated;

-- True (and logged) when the caller may do `action` again: at most `per_window` of it within `win`.
create or replace function public.tg_allow(p_action text, p_amount int, p_limit int, p_window interval) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  used bigint;
begin
  delete from public.rate_log where user_id = auth.uid() and at < now() - interval '1 day';
  select coalesce(sum(amount), 0) into used from public.rate_log where user_id = auth.uid() and action = p_action and at > now() - p_window;
  if used + p_amount > p_limit then return false; end if;
  insert into public.rate_log (user_id, action, amount) values (auth.uid(), p_action, p_amount);
  return true;
end;
$$;
revoke all on function public.tg_allow(text, int, int, interval) from anon, authenticated;

---------------------------------------------------------------------------- Rift boards

-- The old report (without the run's length) no longer posts anything.
drop function if exists public.report_rift(text, int, int, text, jsonb);

-- Records a run on a board, if it is believable:
--   * the board is real (deep, heat, daily, or one of the six challenges);
--   * at least 4 seconds of play per stage (no build clears a 15-monster stage faster);
--   * the Deep Rift board needs stage 101+, the Heat board a cleared Rift (stage 100+) and Heat 1 to 15;
--   * at most 20 reports an hour per player.
create or replace function public.report_rift(p_board text, p_stage int, p_heat int, p_guardian text, p_build jsonb, p_seconds int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  per text := case when p_board = 'daily' then to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD') else 'all' end;
  b jsonb := case when jsonb_typeof(p_build) = 'array' then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select x from jsonb_array_elements_text(p_build) x limit 8) t) else '[]'::jsonb end;
  heat int := greatest(0, least(15, coalesce(p_heat, 0)));
begin
  if uid is null or p_stage is null or p_stage < 1 or p_stage > 100000 then return; end if;
  if p_board !~ '^(deep|heat|daily|ch:(pacifist|glass-cannon|lone-wolf|cursed-path|ascetic|blitz))$' then return; end if;
  if p_seconds is null or p_seconds < p_stage * 4 or p_seconds > 7 * 86400 then return; end if;
  if p_board = 'deep' and p_stage <= 100 then return; end if;
  if p_board = 'heat' and (p_stage < 100 or heat < 1) then return; end if;
  if p_guardian !~ '^[a-z-]{2,40}$' then return; end if;
  if not public.tg_allow('rift-report', 1, 20, interval '1 hour') then return; end if;
  if p_board = 'daily' then
    insert into public.rift_scores (user_id, board, period, stage, heat, guardian, build)
    values (uid, p_board, per, p_stage, 0, p_guardian, b)
    on conflict (user_id, board, period) do nothing;
    return;
  end if;
  insert into public.rift_scores (user_id, board, period, stage, heat, guardian, build)
  values (uid, p_board, per, p_stage, heat, p_guardian, b)
  on conflict (user_id, board, period) do update
    set stage = excluded.stage, heat = excluded.heat, guardian = excluded.guardian, build = excluded.build, reached_at = now()
    where (case when p_board = 'heat' then (excluded.heat, excluded.stage) > (public.rift_scores.heat, public.rift_scores.stage)
                else (excluded.stage, excluded.heat) > (public.rift_scores.stage, public.rift_scores.heat) end);
end;
$$;
grant execute on function public.report_rift(text, int, int, text, jsonb, int) to authenticated;

-- The guild Rift race: at most 300 stages a call (as before) and 900 an hour per player.
create or replace function public.add_rift_stages(p_stages int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  wk text := public.tg_week(now());
  n int := least(coalesce(p_stages, 0), 300);
begin
  if uid is null or n < 1 then return; end if;
  select guild_id into gid from public.guild_members where user_id = uid;
  if gid is null then return; end if;
  if not public.tg_allow('rift-stages', n, 900, interval '1 hour') then return; end if;
  insert into public.guild_rift (guild_id, week, user_id, stages) values (gid, wk, uid, n)
  on conflict (guild_id, week, user_id) do update set stages = public.guild_rift.stages + excluded.stages;
end;
$$;
grant execute on function public.add_rift_stages(int) to authenticated;

---------------------------------------------------------------------------- Clean-up of existing scores

-- Pull any existing main leaderboard rows that are ahead of their cloud save back into line.
update public.leaderboard l
set best_stage = greatest(1, least(l.best_stage, s.best_stage)), rebirths = greatest(0, least(l.rebirths, s.rebirths))
from public.saves s
where s.user_id = l.user_id and (l.best_stage > s.best_stage or l.rebirths > s.rebirths);

-- Drop Rift scores on boards that cannot exist.
delete from public.rift_scores
where board !~ '^(deep|heat|daily|ch:(pacifist|glass-cannon|lone-wolf|cursed-path|ascetic|blitz))$'
   or (board = 'deep' and stage <= 100)
   or (board = 'heat' and (stage < 100 or heat < 1));
