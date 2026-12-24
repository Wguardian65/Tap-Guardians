-- Tap Guardians: who may call which database function.
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0001 to 0013 first.
--
-- Postgres lets everyone call a new function unless it is taken away from PUBLIC, and Supabase also grants it to
-- `anon` (signed out) and `authenticated` (signed in) by name. Some earlier files took it away from only one of
-- those, so these functions stayed open. This file changes permissions only: no tables, scores or saves, and no
-- function's code. Everything the game calls keeps working.
--
-- Left open to signed-out players on purpose, because the game shows them without signing in: arena_board,
-- arena_opponents, arena_team, open_guilds, race_board, rift_board and rift_guild_race.

begin;

-- 1. Internal helpers: only called from inside other functions, which run as the owner and keep working.
--    tg_allow is the rate limiter (a player calling it directly could give themselves more allowance), and
--    tg_raid_view shows any guild's raid to whoever knows its id.
revoke all on function
  public.tg_allow(text, int, int, interval),
  public.tg_raid_view(uuid, text, uuid),
  public.tg_raid_boss(text),
  public.tg_raid_tier_hp(int, int),
  public.tg_wb_weekend(timestamptz),
  public.tg_wb_active(timestamptz),
  public.tg_wb_boss(date),
  public.tg_wb_tier_hp(int)
from public, anon, authenticated;

-- 2. Trigger functions: triggers fire without the player needing permission to call them.
revoke all on function
  public.saves_touch(),
  public.saves_guard(),
  public.leaderboard_touch(),
  public.leaderboard_guard(),
  public.tg_check_public_name()
from public, anon, authenticated;

-- 3. Signed-in players only: actions and views the game asks for after sign-in.
revoke all on function
  public.report_rift(text, int, int, text, jsonb, int),
  public.add_rift_stages(int),
  public.my_raid(),
  public.start_raid_attempt(),
  public.finish_raid_attempt(uuid, int),
  public.raid_board(),
  public.my_world_boss(),
  public.start_world_boss_attempt(),
  public.finish_world_boss_attempt(uuid, int)
from public, anon;
grant execute on function
  public.report_rift(text, int, int, text, jsonb, int),
  public.add_rift_stages(int),
  public.my_raid(),
  public.start_raid_attempt(),
  public.finish_raid_attempt(uuid, int),
  public.raid_board(),
  public.my_world_boss(),
  public.start_world_boss_attempt(),
  public.finish_world_boss_attempt(uuid, int)
to authenticated;

-- 4. Helpers the save, leaderboard and name triggers call. Those triggers run as the player, so signed-in players
--    MUST keep these; without them cloud saves and leaderboard updates would fail.
revoke all on function
  public.tg_stage_allowance(double precision),
  public.tg_rebirth_allowance(double precision),
  public.tg_name_blocked(text)
from public, anon;
grant execute on function
  public.tg_stage_allowance(double precision),
  public.tg_rebirth_allowance(double precision),
  public.tg_name_blocked(text)
to authenticated;

-- 5. Not part of this game: nothing here uses it. No CASCADE, so this stops with an error if something does.
drop function if exists public.board_score_ok(text, bigint);

commit;
