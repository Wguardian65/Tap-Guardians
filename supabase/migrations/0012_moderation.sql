-- Tap Guardians: public-name filter and player reports (App Store guideline 1.2). Paste into the Supabase SQL
-- Editor and press Run. Safe to run again.
--
-- The only text players write that others can see is a leaderboard name and a guild name. This file
--  * refuses names with slurs or profanity on every save (same lists and rules as src/content/nameFilter.ts),
--  * renames any existing name that fails the filter,
--  * lets signed-in players report a player's name or a guild's name; when 3 different players report the
--    same name it is replaced at once by a neutral one ("Guardian 1a2b3c", "Guild 1a2b3c"). Reports stay in
--    public.name_reports for the developer to look at (Table Editor). Nobody else can read them.

---------------------------------------------------------------------------- The filter

create or replace function public.tg_name_blocked(p_name text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  strong constant text[] := array[
    'fuck', 'shit', 'cunt', 'nigg', 'niga', 'fagg', 'fagot', 'bitch', 'whore', 'slut', 'pussy', 'pusy', 'penis',
    'vagina', 'porn', 'hitler', 'retard', 'molest', 'pedophil', 'twat', 'jizz', 'jiz', 'dildo', 'motherf', 'nazis'];
  tokens constant text[] := array[
    'ass', 'arse', 'asshole', 'fag', 'fags', 'cum', 'sex', 'sexy', 'anal', 'anus', 'dick', 'dicks', 'cock', 'cocks',
    'kike', 'spic', 'chink', 'coon', 'pedo', 'rape', 'raped', 'nazi', 'kkk', 'tits', 'titty', 'boob', 'boobs', 'hoe',
    'hoes', 'nude', 'nudes', 'niger', 'fuk', 'fuq', 'wank', 'wanker', 'rapist', 'bastard', 'piss'];
  norm text := translate(lower(coalesce(p_name, '')), '0134578@$!', 'oieastbasi');
  compact text := regexp_replace(norm, '[^a-z]', '', 'g');
  squeezed text := regexp_replace(compact, '(.)\1+', '\1', 'g');
  w text;
  t text;
begin
  foreach w in array strong loop
    if position(w in compact) > 0 or position(w in squeezed) > 0 then return true; end if;
  end loop;
  for t in select x from regexp_split_to_table(norm, '[^a-z]+') as x where x <> '' loop
    if t = any(tokens) or regexp_replace(t, '(.)\1+', '\1', 'g') = any(tokens) then return true; end if;
  end loop;
  return false;
end;
$$;

create or replace function public.tg_check_public_name() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.tg_name_blocked(new.name) then
    raise exception 'NAME_BLOCKED' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Names already saved that fail the filter get a neutral one.
update public.leaderboard set name = 'Guardian ' || substr(md5(user_id::text), 1, 6) where public.tg_name_blocked(name);
update public.guilds set name = 'Guild ' || substr(md5(id::text), 1, 6) where public.tg_name_blocked(name);

drop trigger if exists leaderboard_name_filter on public.leaderboard;
create trigger leaderboard_name_filter before insert or update of name on public.leaderboard
  for each row execute function public.tg_check_public_name();
drop trigger if exists guilds_name_filter on public.guilds;
create trigger guilds_name_filter before insert or update of name on public.guilds
  for each row execute function public.tg_check_public_name();

---------------------------------------------------------------------------- Reports

create table if not exists public.name_reports (
  reporter     uuid not null references auth.users (id) on delete cascade,
  target_user  uuid references auth.users (id) on delete cascade,
  target_guild uuid references public.guilds (id) on delete cascade,
  name         text not null,
  created_at   timestamptz not null default now(),
  check ((target_user is null) <> (target_guild is null))
);
create unique index if not exists name_reports_user on public.name_reports (reporter, target_user, name) where target_user is not null;
create unique index if not exists name_reports_guild on public.name_reports (reporter, target_guild, name) where target_guild is not null;
alter table public.name_reports enable row level security;
revoke all on public.name_reports from anon, authenticated;

-- Reports a player's leaderboard name. Returns 'reported', or 'renamed' when this was the third report.
create or replace function public.report_player(p_user uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  current_name text;
begin
  if uid is null then raise exception 'SIGN_IN' using errcode = '28000'; end if;
  if p_user is null or p_user = uid then raise exception 'NOT_FOUND'; end if;
  select name into current_name from public.leaderboard where user_id = p_user;
  if current_name is null then raise exception 'NOT_FOUND'; end if;
  if not public.tg_allow('name_report', 1, 30, interval '1 day') then raise exception 'TOO_MANY'; end if;
  insert into public.name_reports (reporter, target_user, name) values (uid, p_user, current_name)
    on conflict (reporter, target_user, name) where target_user is not null do nothing;
  if (select count(*) from public.name_reports where target_user = p_user and name = current_name) >= 3 then
    update public.leaderboard set name = 'Guardian ' || substr(md5(p_user::text || clock_timestamp()::text), 1, 6)
      where user_id = p_user;
    return 'renamed';
  end if;
  return 'reported';
end;
$$;

-- Reports a guild's name. Returns 'reported', or 'renamed' when this was the third report.
create or replace function public.report_guild(p_guild uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  current_name text;
begin
  if uid is null then raise exception 'SIGN_IN' using errcode = '28000'; end if;
  select name into current_name from public.guilds where id = p_guild;
  if current_name is null then raise exception 'NOT_FOUND'; end if;
  if not public.tg_allow('name_report', 1, 30, interval '1 day') then raise exception 'TOO_MANY'; end if;
  insert into public.name_reports (reporter, target_guild, name) values (uid, p_guild, current_name)
    on conflict (reporter, target_guild, name) where target_guild is not null do nothing;
  if (select count(*) from public.name_reports where target_guild = p_guild and name = current_name) >= 3 then
    update public.guilds set name = 'Guild ' || substr(md5(p_guild::text || clock_timestamp()::text), 1, 6)
      where id = p_guild;
    return 'renamed';
  end if;
  return 'reported';
end;
$$;

revoke all on function public.tg_name_blocked(text) from public;
grant execute on function public.tg_name_blocked(text) to anon, authenticated;
revoke all on function public.report_player(uuid) from public, anon;
revoke all on function public.report_guild(uuid) from public, anon;
grant execute on function public.report_player(uuid) to authenticated;
grant execute on function public.report_guild(uuid) to authenticated;
