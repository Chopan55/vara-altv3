-- Publicación asistida para clientes.
--
-- VARA prepara el aviso, el cliente lo aprueba y recién después se publica.
-- Las credenciales de portales nunca se guardan en estas tablas en claro:
-- los refresh tokens deben cifrarse en la aplicación antes de persistirlos.

create table if not exists public.listing_projects (
  id                  uuid primary key default gen_random_uuid(),
  client_user_id      uuid not null references auth.users(id) on delete cascade,
  created_by          uuid not null references auth.users(id),
  status              text not null default 'DRAFT'
                      check (status in ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHING', 'PUBLISHED', 'REJECTED')),
  title               text,
  draft_payload       jsonb not null default '{}'::jsonb,
  client_notes        text,
  approved_at         timestamptz,
  approved_by         uuid references auth.users(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists listing_projects_client_idx
  on public.listing_projects (client_user_id, updated_at desc);
create index if not exists listing_projects_status_idx
  on public.listing_projects (status, updated_at desc);

create table if not exists public.listing_portal_connections (
  id                    uuid primary key default gen_random_uuid(),
  client_user_id        uuid not null references auth.users(id) on delete cascade,
  portal                text not null check (portal in ('mercadolibre', 'zonaprop', 'argenprop')),
  external_account_id   text,
  external_account_name text,
  access_token_cipher   text,
  refresh_token_cipher   text,
  scopes                text[] not null default '{}',
  expires_at            timestamptz,
  status                text not null default 'CONNECTED'
                        check (status in ('CONNECTED', 'EXPIRED', 'REVOKED', 'ERROR')),
  connected_at          timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (client_user_id, portal)
);

create index if not exists listing_connections_client_idx
  on public.listing_portal_connections (client_user_id, portal);

create table if not exists public.listing_publications (
  id                  uuid primary key default gen_random_uuid(),
  listing_project_id  uuid not null references public.listing_projects(id) on delete cascade,
  portal              text not null check (portal in ('mercadolibre', 'zonaprop', 'argenprop')),
  status              text not null default 'PENDING_APPROVAL'
                      check (status in ('PENDING_APPROVAL', 'QUEUED', 'PUBLISHING', 'PUBLISHED', 'PAUSED', 'FAILED')),
  external_listing_id text,
  public_url          text,
  error_code          text,
  error_message       text,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (listing_project_id, portal)
);

create index if not exists listing_publications_project_idx
  on public.listing_publications (listing_project_id, portal);

create or replace function public.listing_projects_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists listing_projects_touch on public.listing_projects;
create trigger listing_projects_touch
before update on public.listing_projects
for each row execute function public.listing_projects_touch_updated_at();

drop trigger if exists listing_connections_touch on public.listing_portal_connections;
create trigger listing_connections_touch
before update on public.listing_portal_connections
for each row execute function public.listing_projects_touch_updated_at();

drop trigger if exists listing_publications_touch on public.listing_publications;
create trigger listing_publications_touch
before update on public.listing_publications
for each row execute function public.listing_projects_touch_updated_at();

alter table public.listing_projects enable row level security;
alter table public.listing_portal_connections enable row level security;
alter table public.listing_publications enable row level security;

drop policy if exists listing_projects_owner_or_admin on public.listing_projects;
create policy listing_projects_owner_or_admin on public.listing_projects
for all using (client_user_id = auth.uid() or created_by = auth.uid() or is_admin())
with check (client_user_id = auth.uid() or created_by = auth.uid() or is_admin());

drop policy if exists listing_connections_owner_or_admin on public.listing_portal_connections;
create policy listing_connections_owner_or_admin on public.listing_portal_connections
for all using (client_user_id = auth.uid() or is_admin())
with check (client_user_id = auth.uid() or is_admin());

drop policy if exists listing_publications_owner_or_admin on public.listing_publications;
create policy listing_publications_owner_or_admin on public.listing_publications
for all using (
  is_admin() or exists (
    select 1 from public.listing_projects p
    where p.id = listing_project_id
      and (p.client_user_id = auth.uid() or p.created_by = auth.uid())
  )
)
with check (
  is_admin() or exists (
    select 1 from public.listing_projects p
    where p.id = listing_project_id
      and (p.client_user_id = auth.uid() or p.created_by = auth.uid())
  )
);

-- Los tokens cifrados solo deben salir por endpoints de servidor autorizados.
-- El cliente consultará el estado de conexión mediante un endpoint que nunca
-- serializa access_token_cipher ni refresh_token_cipher.
revoke all on public.listing_portal_connections from anon;
revoke all on public.listing_portal_connections from authenticated;
grant select, insert, update, delete on public.listing_projects to authenticated;
grant select, insert, update, delete on public.listing_publications to authenticated;
