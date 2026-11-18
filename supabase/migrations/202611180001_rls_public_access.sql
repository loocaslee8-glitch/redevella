-- Replace service-role application access with per-user RLS and narrow public RPCs.
-- Admin status is read only from trusted Supabase app_metadata, never user-editable user_metadata.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.projects, public.proposals to authenticated;

drop policy if exists "redevella_admin_projects" on public.projects;
create policy "redevella_admin_projects" on public.projects
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'redevella_admin') = 'true')
  with check ((auth.jwt() -> 'app_metadata' ->> 'redevella_admin') = 'true');

drop policy if exists "redevella_admin_proposals" on public.proposals;
create policy "redevella_admin_proposals" on public.proposals
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'redevella_admin') = 'true')
  with check ((auth.jwt() -> 'app_metadata' ->> 'redevella_admin') = 'true');

create or replace function public.create_project_inquiry(
  p_client_name text, p_client_email text, p_company text, p_inquiry jsonb
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  new_id uuid;
  safe_inquiry jsonb;
begin
  if p_client_name is null or length(btrim(p_client_name)) not between 1 and 160
     or p_company is null or length(btrim(p_company)) not between 1 and 160
     or p_client_email is null or length(p_client_email) > 254
     or p_client_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or p_inquiry is null or jsonb_typeof(p_inquiry) <> 'object'
     or length(coalesce(p_inquiry ->> 'brief','')) not between 1 and 24000 then
    raise exception 'Invalid inquiry';
  end if;
  safe_inquiry := jsonb_build_object(
    'brief', p_inquiry ->> 'brief',
    'packageId', case when length(coalesce(p_inquiry ->> 'packageId','')) <= 100 then p_inquiry ->> 'packageId' else null end,
    'submittedAt', now()
  );
  insert into public.projects(client_name, client_email, company, inquiry)
  values (btrim(p_client_name), lower(btrim(p_client_email)), btrim(p_company), safe_inquiry)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.get_client_proposal(p_token text) returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select (to_jsonb(p) - 'access_token_hash') || jsonb_build_object(
    'projects', jsonb_build_object(
      'client_name', pr.client_name,
      'company', pr.company,
      'reference', pr.reference
    )
  )
  from public.proposals p
  join public.projects pr on pr.id = p.project_id
  where p_token ~ '^[A-Za-z0-9_-]{40,60}$'
    and p.access_token_hash = pg_catalog.encode(extensions.digest(pg_catalog.convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
    and p.status in ('sent', 'accepted', 'declined')
  limit 1;
$$;

create or replace function public.respond_to_client_proposal(p_token text, p_action text) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  proposal_id uuid;
  project_id uuid;
  next_status text;
begin
  if p_action not in ('accept','decline') or p_token !~ '^[A-Za-z0-9_-]{40,60}$' then
    return null;
  end if;
  next_status := case when p_action = 'accept' then 'accepted' else 'declined' end;
  update public.proposals p
     set status = next_status,
         accepted_at = case when next_status = 'accepted' then now() else null end,
         updated_at = now()
   where p.access_token_hash = pg_catalog.encode(extensions.digest(pg_catalog.convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
     and p.status = 'sent'
   returning p.id, p.project_id into proposal_id, project_id;
  if proposal_id is null then return null; end if;
  if next_status = 'accepted' then
    update public.projects set status = 'accepted', updated_at = now() where id = project_id;
  end if;
  return next_status;
end;
$$;

revoke all on function public.create_project_inquiry(text,text,text,jsonb) from public;
revoke all on function public.get_client_proposal(text) from public;
revoke all on function public.respond_to_client_proposal(text,text) from public;
grant execute on function public.create_project_inquiry(text,text,text,jsonb) to anon, authenticated;
grant execute on function public.get_client_proposal(text) to anon, authenticated;
grant execute on function public.respond_to_client_proposal(text,text) to anon, authenticated;

-- Public roles cannot directly read or modify project records. Admin JWT claims are server-managed.
revoke all on public.projects, public.proposals from anon;
