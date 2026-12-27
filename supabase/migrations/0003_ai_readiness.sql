-- NOIR AI readiness migration 0003
-- AI is assistive only: no generated suggestion is published without human approval.

create table if not exists public.ai_enrichment_jobs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('listing','creator','community')),
  entity_id uuid not null,
  provider text not null default 'local',
  model text not null,
  status text not null default 'pending' check (status in ('pending','completed','failed','reviewed','rejected')),
  suggestions jsonb not null default '{}'::jsonb,
  safety_flags jsonb not null default '[]'::jsonb,
  error_code text,
  requested_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_enrichment_entity_idx
  on public.ai_enrichment_jobs(entity_type, entity_id, created_at desc);
create index if not exists ai_enrichment_status_idx
  on public.ai_enrichment_jobs(status, created_at desc);

alter table public.ai_enrichment_jobs enable row level security;

create policy "ai enrichment admin read"
  on public.ai_enrichment_jobs for select
  using (public.has_role('admin'));

create policy "ai enrichment admin review"
  on public.ai_enrichment_jobs for update
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create trigger ai_enrichment_updated_at
before update on public.ai_enrichment_jobs
for each row execute function public.set_updated_at();

-- No public-client insert policy is intentional. AI jobs should be created by a
-- trusted server/worker after validation, never by an anonymous browser request.
