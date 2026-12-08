-- Tap Guardians cloud saves. Paste into the Supabase SQL Editor and press Run. Safe to run again.
--
-- One row per signed-in player holding their save exactly as the game writes it locally
-- (the JSON envelope with its checksum). Row Level Security lets a player read and write only
-- their own row; nobody else, signed in or not, can see it. `rev` goes up by one on every upload,
-- and the game only overwrites the row it last saw, so two devices never silently overwrite
-- each other: the second one is asked which progress to keep.

create table if not exists public.saves (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  rev        integer not null default 1 check (rev > 0),
  data       text not null check (octet_length(data) <= 2097152),
  saved_at   timestamptz not null default now(),
  best_stage integer not null default 1 check (best_stage >= 0),
  rebirths   integer not null default 0 check (rebirths >= 0),
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

drop policy if exists "Players read their own save" on public.saves;
drop policy if exists "Players create their own save" on public.saves;
drop policy if exists "Players update their own save" on public.saves;
drop policy if exists "Players delete their own save" on public.saves;

create policy "Players read their own save" on public.saves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Players create their own save" on public.saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Players update their own save" on public.saves
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Players delete their own save" on public.saves
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.saves from anon;
grant select, insert, update, delete on public.saves to authenticated;

create or replace function public.saves_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before insert or update on public.saves
  for each row execute function public.saves_touch();
