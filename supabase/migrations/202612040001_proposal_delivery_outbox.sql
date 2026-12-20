-- Save the private link and immutable delivery attempt before contacting Resend.
-- This schema is not an API schema; only the admin-checked functions below can use it.
create schema if not exists redevella_private;
revoke all on schema redevella_private from public, anon, authenticated;

create table redevella_private.proposal_deliveries (
  proposal_id uuid primary key references public.proposals(id) on delete cascade,
  attempt_id uuid not null unique,
  encrypted_payload text,
  provider_key_hash text not null,
  retry_until timestamptz not null,
  lease_id uuid,
  lease_until timestamptz,
  provider_email_id text,
  provider_accepted_at timestamptz
);
revoke all on redevella_private.proposal_deliveries from public, anon, authenticated;

create function public.claim_proposal_delivery(
  p_proposal_id uuid,
  p_retry boolean,
  p_attempt_id uuid,
  p_lease_id uuid,
  p_token_hash text,
  p_encrypted_payload text,
  p_provider_key_hash text
) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_proposal public.proposals%rowtype;
  v_delivery redevella_private.proposal_deliveries%rowtype;
  v_now timestamptz;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'redevella_admin') is distinct from 'true' then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_proposal_id is null or p_lease_id is null or p_retry is null
     or coalesce(p_provider_key_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid delivery claim';
  end if;

  -- Always lock proposal before its delivery record, including in finalization.
  -- Client acceptance serializes on the same proposal row.
  select * into v_proposal from public.proposals where id = p_proposal_id for update;
  if not found then return jsonb_build_object('state','missing'); end if;
  select * into v_delivery from redevella_private.proposal_deliveries
    where proposal_id = p_proposal_id;
  v_now := clock_timestamp();

  if v_proposal.status in ('accepted','declined') then
    return jsonb_build_object('state','answered','status',v_proposal.status);
  end if;
  if v_proposal.status = 'sent' and v_proposal.sent_at is not null then
    return jsonb_build_object('state','sent');
  end if;
  if v_delivery.proposal_id is not null then
    if v_proposal.status <> 'sent' then return jsonb_build_object('state','unavailable'); end if;
    if v_delivery.lease_until > v_now then return jsonb_build_object('state','busy'); end if;
    if v_delivery.retry_until <= v_now or v_delivery.encrypted_payload is null then
      -- Retain the attempt and token hash for reconciliation; never create a fresh key or link.
      update redevella_private.proposal_deliveries set encrypted_payload = null
        where proposal_id = p_proposal_id;
      return jsonb_build_object('state','expired');
    end if;
    if not p_retry then return jsonb_build_object('state','retry_required'); end if;
    if v_delivery.provider_key_hash <> p_provider_key_hash then
      return jsonb_build_object('state','credential_changed');
    end if;
    update redevella_private.proposal_deliveries
      set lease_id = p_lease_id, lease_until = v_now + interval '90 seconds'
      where proposal_id = p_proposal_id;
  else
    if p_retry then return jsonb_build_object('state','nothing_to_retry'); end if;
    if v_proposal.status <> 'approved' then return jsonb_build_object('state','unavailable'); end if;
    if p_attempt_id is null or coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$'
       or coalesce(length(p_encrypted_payload), 0) not between 64 and 20000 then
      raise exception 'Invalid delivery preparation';
    end if;
    insert into redevella_private.proposal_deliveries (
      proposal_id, attempt_id, encrypted_payload, provider_key_hash, retry_until, lease_id, lease_until
    ) values (
      p_proposal_id, p_attempt_id, p_encrypted_payload, p_provider_key_hash,
      v_now + interval '23 hours', p_lease_id, v_now + interval '90 seconds'
    ) returning * into v_delivery;

    -- "sent" opens the existing private link/RPC. sent_at stays null until Resend confirms;
    -- the project transition here cannot later overwrite a client's acceptance.
    update public.proposals set access_token_hash = p_token_hash, status = 'sent',
      updated_at = v_now where id = p_proposal_id;
    update public.projects set status = 'awaiting_acceptance', updated_at = v_now
      where id = v_proposal.project_id and status in ('inquiry','draft');
  end if;
  return jsonb_build_object('state','claimed','attempt_id',v_delivery.attempt_id,
    'encrypted_payload',v_delivery.encrypted_payload,
    'dispatch_until',least(v_delivery.retry_until, v_now + interval '70 seconds'));
end;
$$;

create function public.finish_proposal_delivery(
  p_proposal_id uuid,
  p_lease_id uuid,
  p_provider_email_id text
) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_proposal public.proposals%rowtype;
  v_delivery redevella_private.proposal_deliveries%rowtype;
  v_now timestamptz;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'redevella_admin') is distinct from 'true' then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select * into v_proposal from public.proposals where id = p_proposal_id for update;
  if not found then return jsonb_build_object('state','unavailable'); end if;
  select * into v_delivery from redevella_private.proposal_deliveries where proposal_id = p_proposal_id;
  if not found or p_lease_id is null or v_delivery.lease_id is distinct from p_lease_id then
    return jsonb_build_object('state','stale');
  end if;
  if p_provider_email_id is null then
    update redevella_private.proposal_deliveries set lease_id = null, lease_until = null
      where proposal_id = p_proposal_id;
    return jsonb_build_object('state','released','status',v_proposal.status);
  end if;
  if length(p_provider_email_id) not between 1 and 200 then
    raise exception 'Invalid provider response';
  end if;
  v_now := clock_timestamp();
  update redevella_private.proposal_deliveries set provider_email_id = p_provider_email_id,
    provider_accepted_at = v_now, encrypted_payload = null, lease_id = null, lease_until = null
    where proposal_id = p_proposal_id;
  -- Do not put accepted/declined back into sent or touch the project row.
  update public.proposals set sent_at = coalesce(sent_at, v_now) where id = p_proposal_id;
  return jsonb_build_object('state','confirmed','status',v_proposal.status);
end;
$$;

revoke all on function public.claim_proposal_delivery(uuid,boolean,uuid,uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.finish_proposal_delivery(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.claim_proposal_delivery(uuid,boolean,uuid,uuid,text,text,text) to authenticated;
grant execute on function public.finish_proposal_delivery(uuid,uuid,text) to authenticated;
