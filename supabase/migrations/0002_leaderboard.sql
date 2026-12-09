-- Tap Guardians leaderboard. Paste into the Supabase SQL Editor and press Run. Safe to run again.
--
-- One row per signed-in player who chose a leaderboard name. Everyone (even players who are not
-- signed in) can read the board; a player can only create or change their own row. Only the chosen
-- name is public: no email or account details are stored here. Names are unique, ignoring case.

create table if not exists public.leaderboard (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 3 and 16 and name ~ '^[A-Za-z0-9][A-Za-z0-9 _.-]*[A-Za-z0-9]$'),
  best_stage integer not null default 1 check (best_stage between 1 and 10000000),
  rebirths   integer not null default 0 check (rebirths between 0 and 10000000),
  updated_at timestamptz not null default now()
);

create unique index if not exists leaderboard_name_unique on public.leaderboard (lower(name));
create index if not exists leaderboard_by_stage on public.leaderboard (best_stage desc, rebirths desc);
create index if not exists leaderboard_by_rebirths on public.leaderboard (rebirths desc, best_stage desc);

alter table public.leaderboard enable row level security;

drop policy if exists "Anyone can read the leaderboard" on public.leaderboard;
drop policy if exists "Players add themselves" on public.leaderboard;
drop policy if exists "Players update their own entry" on public.leaderboard;
drop policy if exists "Players remove their own entry" on public.leaderboard;

create policy "Anyone can read the leaderboard" on public.leaderboard
  for select to anon, authenticated using (true);
create policy "Players add themselves" on public.leaderboard
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Players update their own entry" on public.leaderboard
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Players remove their own entry" on public.leaderboard
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.leaderboard from anon;
grant select on public.leaderboard to anon;
grant select, insert, update, delete on public.leaderboard to authenticated;

create or replace function public.leaderboard_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists leaderboard_touch on public.leaderboard;
create trigger leaderboard_touch before insert or update on public.leaderboard
  for each row execute function public.leaderboard_touch();
