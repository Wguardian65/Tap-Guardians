-- Gift codes: the owner creates codes in the dashboard; signed-in players redeem each code once per account.
-- The game calls redeem_gift_code(); nobody can read or change the tables from the game.
--
-- Adding a code later (SQL editor in Supabase):
--
--   insert into public.gift_codes (code, sigils, max_uses, expires_at, note)
--   values ('LAUNCH50', 50, 100, now() + interval '30 days', 'Launch gift');
--
-- code        Letters and numbers; players can type it in any case (it is stored upper case).
-- sigils      Vault Sigils it gives. Also crystals (Realm Crystals) and keys (chest keys).
-- max_uses    How many accounts can redeem it in total. Leave it out (null) for no limit.
-- expires_at  When it stops working. Leave it out (null) to never expire.
-- note        Shown to the player when they redeem it, e.g. 'Thanks for testing!'.
-- active      Set to false to switch a code off early:  update public.gift_codes set active = false where code = 'LAUNCH50';
--
-- Who redeemed what:  select * from public.gift_redemptions order by redeemed_at desc;

create table if not exists public.gift_codes (
  code text primary key check (code = upper(code) and code ~ '^[A-Z0-9-]{3,32}$'),
  sigils int not null default 0 check (sigils between 0 and 100000),
  crystals int not null default 0 check (crystals between 0 and 100000),
  keys int not null default 0 check (keys between 0 and 100),
  max_uses int check (max_uses is null or max_uses > 0),
  uses int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  note text check (note is null or length(note) <= 120),
  created_at timestamptz not null default now()
);

create table if not exists public.gift_redemptions (
  code text not null references public.gift_codes (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (code, user_id)
);

alter table public.gift_codes enable row level security;
alter table public.gift_redemptions enable row level security;
revoke all on public.gift_codes, public.gift_redemptions from anon, authenticated;

-- Redeems a code for the signed-in player. Returns what it gives; the game adds it to the save.
-- Errors: SIGN_IN, NO_CODE (unknown or switched off), EXPIRED, USED_UP, ALREADY.
create or replace function public.redeem_gift_code(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  c text := upper(btrim(coalesce(p_code, '')));
  g public.gift_codes;
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  select * into g from public.gift_codes where code = c and active for update;
  if not found then raise exception 'NO_CODE'; end if;
  if exists (select 1 from public.gift_redemptions where code = c and user_id = uid) then raise exception 'ALREADY'; end if;
  if g.expires_at is not null and g.expires_at <= now() then raise exception 'EXPIRED'; end if;
  if g.max_uses is not null and g.uses >= g.max_uses then raise exception 'USED_UP'; end if;
  insert into public.gift_redemptions (code, user_id) values (c, uid) on conflict do nothing;
  if not found then raise exception 'ALREADY'; end if;
  update public.gift_codes set uses = uses + 1 where code = c;
  return jsonb_build_object('code', c, 'sigils', g.sigils, 'crystals', g.crystals, 'keys', g.keys, 'note', g.note);
end;
$$;

revoke execute on function public.redeem_gift_code(text) from public, anon;
grant execute on function public.redeem_gift_code(text) to authenticated;
