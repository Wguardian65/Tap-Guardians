-- In-App Purchases (iPhone app). Run once in the Supabase SQL Editor, after 0001-0010.
--
-- Only the server writes purchases: the Edge Function `apple-purchase` checks each purchase Apple signed (StoreKit 2)
-- and inserts it, and `apple-notifications` marks refunds from App Store Server Notifications. Players can read
-- nothing directly; the game calls the three functions below.
--
-- Delivery is two-step so a crash can never lose a purchase: `pending_purchases()` lists what the game still has to
-- pay (or take back), the game saves, then `ack_purchases()` marks those as delivered. The game also remembers each
-- transaction id in the save, so a repeated delivery pays nothing twice.

create table if not exists public.purchases (
  transaction_id text primary key check (transaction_id ~ '^[0-9]{1,32}$'),
  original_transaction_id text,
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null check (product_id ~ '^[a-z0-9_]{1,40}$'),
  environment text not null check (environment in ('Production', 'Sandbox', 'Xcode', 'LocalTesting')),
  purchased_at timestamptz,
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  revoked_at timestamptz,
  revoke_delivered_at timestamptz
);

create index if not exists purchases_user_idx on public.purchases (user_id);

alter table public.purchases enable row level security;
revoke all on public.purchases from anon, authenticated;

-- What the signed-in player's game still has to pay (`grant`) or take back after a refund (`revoke`).
create or replace function public.pending_purchases() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'transaction_id', p.transaction_id,
      'product_id', p.product_id,
      'kind', case when p.revoked_at is null then 'grant' else 'revoke' end
    ) order by p.created_at)
    from public.purchases p
    where p.user_id = uid
      and ((p.revoked_at is null and p.delivered_at is null)
        or (p.revoked_at is not null and p.delivered_at is not null and p.revoke_delivered_at is null))
  ), '[]'::jsonb);
end;
$$;

-- The game saved these: mark them delivered so they are not listed again.
create or replace function public.ack_purchases(p_grants text[], p_revokes text[]) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  update public.purchases set delivered_at = now()
    where user_id = uid and transaction_id = any (coalesce(p_grants, '{}')) and delivered_at is null;
  update public.purchases set revoke_delivered_at = now()
    where user_id = uid and transaction_id = any (coalesce(p_revokes, '{}')) and revoked_at is not null and revoke_delivered_at is null;
end;
$$;

-- One-time packs the signed-in player owns (not refunded), for the shop and Restore purchases.
create or replace function public.my_entitlements() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'SIGN_IN'; end if;
  return jsonb_build_object(
    'supporter', exists (select 1 from public.purchases where user_id = uid and product_id = 'supporter_pack' and revoked_at is null),
    'starter', exists (select 1 from public.purchases where user_id = uid and product_id = 'starter_pack' and revoked_at is null)
  );
end;
$$;

revoke all on function public.pending_purchases() from public, anon;
revoke all on function public.ack_purchases(text[], text[]) from public, anon;
revoke all on function public.my_entitlements() from public, anon;
grant execute on function public.pending_purchases() to authenticated;
grant execute on function public.ack_purchases(text[], text[]) to authenticated;
grant execute on function public.my_entitlements() to authenticated;
