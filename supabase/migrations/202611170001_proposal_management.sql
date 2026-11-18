create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('RV-' || upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 10))),
  client_name text not null,
  client_email text not null,
  company text not null,
  inquiry jsonb not null,
  status text not null default 'inquiry' check (status in ('inquiry','draft','awaiting_acceptance','accepted','active','completed','declined','archived')),
  internal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null,
  access_token_hash text not null unique,
  status text not null default 'draft' check (status in ('draft','approved','sent','accepted','declined','expired')),
  overview text not null default '',
  scope text[] not null default '{}',
  deliverables text[] not null default '{}',
  exclusions text[] not null default '{}',
  assumptions text[] not null default '{}',
  timeline text not null default '',
  milestones jsonb not null default '[]',
  total_cents integer not null default 0 check (total_cents >= 0),
  deposit_percent numeric(5,2) not null default 50 check (deposit_percent between 0 and 100),
  revisions integer not null default 2 check (revisions >= 0),
  acceptance_terms text not null default '',
  approved_at timestamptz,
  sent_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, version)
);

create index if not exists projects_status_created_idx on public.projects(status, created_at desc);
create index if not exists proposals_project_version_idx on public.proposals(project_id, version desc);
alter table public.projects enable row level security;
alter table public.proposals enable row level security;
-- All reads and writes go through server routes using the service role after explicit admin
-- authorization or a one-time opaque client token check. No browser role receives table access.
revoke all on public.projects, public.proposals from anon, authenticated;
