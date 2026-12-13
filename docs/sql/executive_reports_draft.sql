-- Draft for isolated review only. Generate a migration with the CLI after testing.
begin;
create table public.executive_reports (
  id uuid primary key default gen_random_uuid(),
  agent text not null check (agent in ('chief_of_staff','visit_partners')),
  run_key text not null check (char_length(run_key) between 1 and 200),
  report_date date not null,
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 30000),
  created_at timestamptz not null default now(),
  unique (agent, run_key)
);
alter table public.executive_reports enable row level security;
revoke all on public.executive_reports from public, anon, authenticated, service_role;
grant select on public.executive_reports to authenticated;
grant select, insert on public.executive_reports to service_role;
create policy executive_reports_active_admin_read on public.executive_reports
  for select to authenticated
  using ((select public.admin_is_active()));
create index executive_reports_recent_idx on public.executive_reports (report_date desc, created_at desc, id desc);
commit;
