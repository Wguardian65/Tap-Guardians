-- Lets a signed-in player delete their cloud account from Settings (required by Apple, Google Play and
-- Google sign-in review). Every table that holds a player's data references auth.users with
-- "on delete cascade", so removing the auth user removes their cloud save, leaderboard name, Rift scores,
-- guild membership, raid attempts, race entries, gift-code redemptions and rate-limit rows with it.
-- Analytics events and bug reports are keyed by a random device id, not the account, and are not linked.
-- Run once in the Supabase SQL Editor.

create or replace function public.delete_my_account() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  -- Leave the guild properly first, so a leader hands over and an empty guild closes.
  perform public.leave_guild();
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
