-- Dos pasos nuevos del embudo: guardó la propiedad y tocó «seguir la compra» (camino a la cuenta).
-- NO APLICAR EN PRODUCCIÓN sin OK de Pancho. Hasta aplicarla, la base rechaza esos dos pasos y la web sigue igual.
-- No borra ni cambia datos. Se puede correr más de una vez.
begin;
alter table public.funnel_events drop constraint if exists funnel_events_name_check;
alter table public.funnel_events
  add constraint funnel_events_name_check check (name in (
    'visit', 'analyze_start', 'analyze_done', 'share', 'shared_view',
    'operation_created', 'invite_sent', 'plan_viewed', 'plan_selected_simulation',
    'property_saved', 'follow_started'));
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
    'saved',          (select count(distinct anon_id) from ev where name = 'property_saved'),
    'follow_started', (select count(distinct anon_id) from ev where name = 'follow_started'),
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
