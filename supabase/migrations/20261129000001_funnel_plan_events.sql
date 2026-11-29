-- El embudo no estaba guardando dos pasos que la web ya envía desde /planes:
-- «plan_viewed» (miró los planes) y «plan_selected_simulation» (tocó «quiero este plan»).
-- La tabla solo aceptaba siete nombres, así que esos dos se rechazaban sin avisar.
-- Esto amplía la lista y suma los dos totales al resumen del ADMIN.
-- No borra ni cambia ningún dato existente. Se puede correr más de una vez.

begin;

do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.funnel_events'::regclass
      and contype = 'c'
      and conkey = array[(
        select attnum from pg_attribute
        where attrelid = 'public.funnel_events'::regclass and attname = 'name' and not attisdropped
      )]::smallint[]
      and pg_get_constraintdef(oid) like '%''visit''%'
      and pg_get_constraintdef(oid) like '%''analyze_start''%'
      and pg_get_constraintdef(oid) like '%''invite_sent''%'
  loop
    execute format('alter table public.funnel_events drop constraint %I', c);
  end loop;
end $$;

alter table public.funnel_events
  add constraint funnel_events_name_check check (name in (
    'visit', 'analyze_start', 'analyze_done', 'share', 'shared_view',
    'operation_created', 'invite_sent', 'plan_viewed', 'plan_selected_simulation'));

create or replace function funnel_summary(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_days  int := greatest(1, least(coalesce(p_days, 30), 365));
  v_since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
  v_result jsonb;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'ADMIN') then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  with ev as (
    select anon_id, name, props from funnel_events where env = 'production' and created_at >= v_since
  ),
  firsts as (
    select anon_id, min(created_at) as first_at from funnel_events where env = 'production' group by anon_id
  ),
  cohort as (
    select anon_id, first_at from firsts where first_at >= v_since and first_at <= now() - interval '7 days'
  ),
  returned as (
    select c.anon_id from cohort c
    where exists (
      select 1 from funnel_events e
      where e.anon_id = c.anon_id and e.env = 'production'
        and e.created_at::date > c.first_at::date
        and e.created_at <= c.first_at + interval '7 days'
    )
  )
  select jsonb_build_object(
    'days',         v_days,
    'visitors',     (select count(distinct anon_id) from ev where name = 'visit'),
    'analyzed',     (select count(distinct anon_id) from ev where name = 'analyze_done'),
    'operations',   (select count(distinct anon_id) from ev where name = 'operation_created'),
    'invited',      (select count(distinct anon_id) from ev where name = 'invite_sent'),
    'shares',       (select count(*) from ev where name = 'share'),
    'shared_views', (select count(*) from ev where name = 'shared_view'),
    'from_share',   (select count(distinct anon_id) from ev where name = 'visit' and props->>'ref' = 'share'),
    'cohort_7d',    (select count(*) from cohort),
    'returned_7d',  (select count(*) from returned),
    'plan_viewers', (select count(distinct anon_id) from ev where name = 'plan_viewed'),
    'plan_choosers',(select count(distinct anon_id) from ev where name = 'plan_selected_simulation')
  ) into v_result;
  return v_result;
end $$;

revoke all on function funnel_summary(int) from public;
grant execute on function funnel_summary(int) to authenticated;

notify pgrst, 'reload schema';

commit;
