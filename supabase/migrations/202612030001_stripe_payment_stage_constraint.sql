-- Keep the in-flight checkout and paid invoice mutually exclusive for each payment stage.
-- This closes the race between checking for paid records and inserting a new pending one.
-- If this fails on existing sandbox rows, reconcile the records with Stripe before retrying;
-- do not delete, relabel, or conceal a duplicate charge merely to apply the index.
create unique index if not exists proposal_payments_one_active_type_idx
  on public.proposal_payments (proposal_id, payment_type)
  where status in ('pending', 'paid');
drop index if exists public.proposal_payments_one_pending_type_idx;
