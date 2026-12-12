-- Demanda de VARA Visit por zona, para reclutar Visit Partners donde hacen falta.
--
-- Público (anon y autenticados): devuelve SOLO totales por zona, nunca quién pidió.
-- Para no exponer a una persona sola, una zona aparece recién con 3 pedidos o más (umbral fijo).
-- Si la migración no corrió, la web no muestra la sección (la llamada falla y se ignora).

begin;

create or replace function public.visit_coverage_demand(p_limit int default 8)
returns table (zone_label text, requests bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  select initcap(trim(c.zone_label)) as zone_label, count(*) as requests
  from coverage_requests c
  where c.notified = false
    and length(trim(c.zone_label)) > 1
  group by initcap(trim(c.zone_label))
  having count(*) >= 3
  order by count(*) desc, initcap(trim(c.zone_label))
  limit greatest(1, least(coalesce(p_limit, 8), 20));
$$;

revoke all on function public.visit_coverage_demand(int) from public;
grant execute on function public.visit_coverage_demand(int) to anon, authenticated;

commit;
