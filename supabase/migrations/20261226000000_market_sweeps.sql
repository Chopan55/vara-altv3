-- Registra búsquedas ejecutadas y su cobertura. No guarda avisos ni datos personales.
-- Aplicación requiere autorización del dueño del producto.
create table if not exists public.market_sweeps (
  id text primary key,
  zones text[] not null,
  started_at timestamptz not null,
  limit_per_zone integer not null check (limit_per_zone > 0),
  successful_zones text[],
  check (successful_zones is null or successful_zones <@ zones)
);
create index if not exists market_sweeps_successful_idx on public.market_sweeps using gin (successful_zones);
create index if not exists market_sweeps_started_idx on public.market_sweeps (started_at desc);
alter table public.market_sweeps enable row level security;
-- Solo service role; ninguna política pública.
