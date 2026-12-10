-- Comparables en vivo: caché por link y tope diario, guardados en la base.
--
-- NO APLICAR EN PRODUCCIÓN sin OK de Pancho. Se prueba primero en local o en el Supabase de staging.
--
-- Por qué: cuando un aviso es de una zona sin comparables en `market_listings`, el servidor puede
-- pedirle a Bright Data un barrido CHICO de esa zona. Para que no se pueda usar para bajar el catálogo
-- en bloque ni para gastar crédito sin límite, todo pasa por `market_live_claim`:
--   1. un mismo link no vuelve a disparar nada durante 7 días (caché por link normalizado);
--   2. una misma zona no se vuelve a pedir durante `p_zone_cooldown_hours` (168 h por defecto);
--   3. hay un tope de pedidos por día para toda la app.
-- Las tablas y la función son solo del servidor (service_role): anon y authenticated no pueden ni verlas.
-- Nada de esto guarda datos personales: solo el id del aviso, el slug de la zona y el id del barrido.

create table if not exists public.market_live_requests (
  link_key     text primary key,                 -- id normalizado del aviso, p. ej. "zp-60443863"
  zone_slug    text not null,
  snapshot_id  text,
  status       text not null default 'started' check (status in ('started', 'ingested', 'failed')),
  created_at   timestamptz not null default now(),
  ingested_at  timestamptz
);
create index if not exists market_live_requests_zone_idx on public.market_live_requests (zone_slug, created_at desc);

create table if not exists public.market_live_quota (
  day   date primary key,
  used  integer not null default 0 check (used >= 0)
);

alter table public.market_live_requests enable row level security;
alter table public.market_live_quota enable row level security;
revoke all on public.market_live_requests, public.market_live_quota from anon, authenticated;

/**
 * Decide, de forma atómica, si hay que pedir un barrido en vivo.
 * Devuelve: 'start' | 'cached' | 'wait' | 'zone_fresh' | 'capped'.
 * Un pedido "started" de hace más de 15 minutos se considera caído y se puede reintentar.
 */
create or replace function public.market_live_claim(
  p_link_key text,
  p_zone_slug text,
  p_daily_cap integer,
  p_zone_cooldown_hours integer default 168
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  r market_live_requests%rowtype;
  used_now integer;
begin
  if p_link_key is null or length(p_link_key) < 3 or length(p_link_key) > 80
     or p_zone_slug is null or p_zone_slug !~ '^[a-z0-9-]{2,40}$'
     or p_daily_cap is null or p_daily_cap < 1 then
    raise exception 'market_live_claim: parámetros inválidos';
  end if;

  -- Serializa por zona: dos avisos de la misma zona a la vez no disparan dos barridos.
  perform pg_advisory_xact_lock(hashtext('market_live:' || p_zone_slug));

  select * into r from market_live_requests where link_key = p_link_key for update;
  if found and r.status <> 'failed' then
    if r.status = 'started' and r.created_at < now() - interval '15 minutes' then
      null; -- el pedido anterior se cayó: se puede reintentar
    elsif r.created_at > now() - interval '7 days' then
      return case when r.status = 'started' then 'wait' else 'cached' end;
    end if;
  end if;

  -- Enfriamiento de la zona: un barrido terminado la bloquea `p_zone_cooldown_hours`; uno en curso o
  -- fallido la bloquea 6 horas (así un barrido colgado o que falla rápido no permite pedir la zona
  -- de nuevo cada 15 minutos).
  if exists (
    select 1 from market_live_requests
    where zone_slug = p_zone_slug and link_key <> p_link_key
      and (
        (status = 'ingested' and created_at > now() - make_interval(hours => greatest(1, p_zone_cooldown_hours)))
        or (status in ('started', 'failed') and created_at > now() - interval '6 hours')
      )
  ) then
    return 'zone_fresh';
  end if;

  insert into market_live_quota (day, used) values (current_date, 0) on conflict (day) do nothing;
  update market_live_quota set used = used + 1
   where day = current_date and used < p_daily_cap
  returning used into used_now;
  if used_now is null then
    return 'capped';
  end if;

  insert into market_live_requests (link_key, zone_slug, status, created_at, snapshot_id, ingested_at)
  values (p_link_key, p_zone_slug, 'started', now(), null, null)
  on conflict (link_key) do update
    set zone_slug = excluded.zone_slug, status = 'started', created_at = now(), snapshot_id = null, ingested_at = null;
  return 'start';
end;
$$;

revoke all on function public.market_live_claim(text, text, integer, integer) from public, anon, authenticated;

-- service_role existe siempre en Supabase; la guarda es para bases de prueba sin ese rol.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on public.market_live_requests, public.market_live_quota to service_role;
    grant execute on function public.market_live_claim(text, text, integer, integer) to service_role;
  end if;
end $$;
