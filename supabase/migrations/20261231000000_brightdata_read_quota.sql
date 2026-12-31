-- Tope diario global de lecturas individuales de Bright Data.
-- NO APLICAR EN PRODUCCIÓN sin OK de Pancho. Probar antes en local o en staging.
create table if not exists public.brightdata_read_quota (
  day   date primary key,
  used  integer not null default 0 check (used >= 0)
);
alter table public.brightdata_read_quota enable row level security;
revoke all on public.brightdata_read_quota from anon, authenticated;

create or replace function public.brightdata_read_claim(p_daily_cap integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare used_now integer;
begin
  if p_daily_cap is null or p_daily_cap < 1 then return false; end if;
  insert into brightdata_read_quota (day, used) values (current_date, 0) on conflict (day) do nothing;
  update brightdata_read_quota set used = used + 1
   where day = current_date and used < p_daily_cap
  returning used into used_now;
  return used_now is not null;
end $$;
revoke all on function public.brightdata_read_claim(integer) from public, anon, authenticated;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on public.brightdata_read_quota to service_role;
    grant execute on function public.brightdata_read_claim(integer) to service_role;
  end if;
end $$;
