-- Tap Guardians: Arena challenges (fight one chosen player's team).
-- Paste into the Supabase SQL Editor and press Run. Safe to run again. Needs 0009 first.
--
-- A player's challenge code is the first 8 characters of their account id, shown in the Arena hall once their team
-- is posted. Challenges are practice fights: the game changes no rating, pays no tokens and reports nothing back.

-- One posted team, by challenge code (8 characters) or by full account id, from any season.
create or replace function public.arena_team(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c text := lower(trim(coalesce(p_code, '')));
  out jsonb;
begin
  if c !~ '^[0-9a-f]{8}$' and c !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return null; end if;
  select jsonb_build_object('id', a.user_id, 'name', coalesce(l.name, 'Guardian'), 'rating', a.rating, 'team', a.team)
    into out
    from public.arena_teams a
    left join public.leaderboard l on l.user_id = a.user_id
    where (length(c) = 8 and left(a.user_id::text, 8) = c) or (length(c) = 36 and a.user_id::text = c)
    order by a.updated_at desc
    limit 1;
  return out;
end;
$$;

-- The season board, now with each player's account id so the game can offer a challenge from it.
create or replace function public.arena_board() returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (select to_char((now() at time zone 'utc')::date, 'YYYY-MM') as id),
  ranked as (
    select a.user_id, a.rating, a.team, a.defenses, a.defense_wins,
      row_number() over (order by a.rating desc, a.updated_at)::int as r
    from public.arena_teams a, s where a.season = s.id
  )
  select jsonb_build_object(
    'season', (select id from s),
    'players', (select count(*) from ranked),
    'me', (select jsonb_build_object('rank', r, 'rating', rating, 'defenses', defenses, 'held', defense_wins) from ranked where user_id = auth.uid()),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('rank', x.r, 'id', x.user_id, 'rating', x.rating, 'guardian', x.team->0->>'id',
        'name', coalesce(l.name, 'Guardian'), 'you', coalesce(x.user_id = auth.uid(), false)) order by x.r)
      from (select * from ranked order by r limit 50) x
      left join public.leaderboard l on l.user_id = x.user_id), '[]'::jsonb));
$$;

revoke all on function public.arena_team(text) from public;
grant execute on function public.arena_team(text) to anon, authenticated;
grant execute on function public.arena_board() to anon, authenticated;
