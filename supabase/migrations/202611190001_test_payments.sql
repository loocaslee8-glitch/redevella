-- Stripe test-mode payment records. Browser roles cannot query either table.
create table if not exists public.proposal_payments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  payment_type text not null check (payment_type in ('deposit', 'balance')),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'usd' check (currency = 'usd'),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'expired', 'refunded')),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  checkout_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists proposal_payments_proposal_idx on public.proposal_payments(proposal_id, created_at desc);
create unique index if not exists proposal_payments_one_pending_type_idx on public.proposal_payments(proposal_id, payment_type) where status = 'pending';

create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);
alter table public.proposal_payments enable row level security;
alter table public.stripe_webhook_events enable row level security;
revoke all on public.proposal_payments, public.stripe_webhook_events from anon, authenticated;

create or replace function public.get_client_payment_status(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'payment_type', pay.payment_type,
    'amount_cents', pay.amount_cents,
    'status', pay.status,
    'paid_at', pay.paid_at
  ) order by pay.created_at), '[]'::jsonb)
  from public.proposal_payments pay
  join public.proposals prop on prop.id = pay.proposal_id
  where p_token ~ '^[A-Za-z0-9_-]{40,60}$'
    and prop.access_token_hash = pg_catalog.encode(extensions.digest(pg_catalog.convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
    and prop.status = 'accepted';
$$;
revoke all on function public.get_client_payment_status(text) from public;
grant execute on function public.get_client_payment_status(text) to anon, authenticated;
