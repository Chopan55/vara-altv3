-- Uso del asistente (chat y voz): solo quién, por qué canal y cuándo. NUNCA el contenido de la conversación.
-- Se escribe desde el servidor con la sesión de la persona (log_assistant_use); nadie lee la tabla directo:
-- solo el admin, con totales, a través de beta_admin_usage.

begin;

create table if not exists public.assistant_usage (
  id         bigserial primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  channel    text not null check (channel in ('chat', 'voice')),
  created_at timestamptz not null default now()
);
create index if not exists assistant_usage_user_idx on public.assistant_usage (user_id, created_at);
create index if not exists assistant_usage_created_idx on public.assistant_usage (created_at);

alter table public.assistant_usage enable row level security;
-- Sin políticas: ni anon ni authenticated pueden leer o escribir la tabla directo.
revoke all on public.assistant_usage from anon, authenticated;

-- Registra un uso de la persona que llama. Si no hay sesión o el canal es raro, no hace nada (no rompe).
create or replace function public.log_assistant_use(p_channel text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or p_channel not in ('chat', 'voice') then return; end if;
  -- Tope por persona: nadie puede inflar la tabla llamando a la función directo (las rutas ya tienen sus propios topes, bastante menores).
  if (select count(*) from assistant_usage where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 300 then return; end if;
  insert into assistant_usage (user_id, channel) values (auth.uid(), p_channel);
end $$;

revoke all on function public.log_assistant_use(text) from public, anon;
grant execute on function public.log_assistant_use(text) to authenticated;

create or replace function public.beta_admin_usage(p_days int default 30, p_scope text default 'all')
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_days  int := greatest(0, least(coalesce(p_days, 30), 3650));
  v_since timestamptz;
  v_scope text := case when p_scope = 'beta' then 'beta' else 'all' end;
  f       record;
  v_base  int;
  v_result jsonb;
begin
  if not public.beta_is_admin()
     or not exists (select 1 from profiles where id = auth.uid() and suspended_at is null and deleted_at is null) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  v_since := case when v_days = 0 then '-infinity'::timestamptz else now() - make_interval(days => v_days) end;

  drop table if exists pg_temp._bu_members;
  drop table if exists pg_temp._bu_feat;

  -- Quiénes cuentan (denominador) y en qué zona están: la del perfil, si no la de su primera operación, si no la de su primera propiedad.
  create temp table _bu_members on commit drop as
  select p.id as user_id,
         coalesce(nullif(trim(p.province), ''), o.province, pr.province, 'Sin dato') as province,
         coalesce(o.city, pr.city, 'Sin dato') as city
  from profiles p
  left join lateral (select nullif(trim(x.province), '') as province, nullif(trim(x.city), '') as city
                     from operations x where x.user_id = p.id order by x.created_at limit 1) o on true
  left join lateral (select nullif(trim(x.province), '') as province, nullif(trim(x.city), '') as city
                     from properties x where x.user_id = p.id order by x.created_at limit 1) pr on true
  where p.deleted_at is null
    and case when v_scope = 'beta'
             then exists (select 1 from beta_members b where b.user_id = p.id and b.status = 'ACTIVE')
             else p.role = 'CLIENT' and p.suspended_at is null end;

  create temp table _bu_feat (feature text not null, user_id uuid not null, n bigint not null) on commit drop;

  -- Una fila por (función, persona) con cuántas veces la usó en el período.
  for f in select * from (values
    ('property_analyzed', 'properties',               'user_id',           'created_at', null),
    ('operation_buy',     'operations',               'user_id',           'created_at', 'type = ''BUY_PROPERTY'''),
    ('operation_sell',    'operations',               'user_id',           'created_at', 'type = ''SELL_PROPERTY'''),
    ('operation_other',   'operations',               'user_id',           'created_at', 'type not in (''BUY_PROPERTY'', ''SELL_PROPERTY'')'),
    ('document_uploaded', 'operation_documents',      'user_id',           'created_at', 'storage_path is not null'),
    ('offer_created',     'offers',                   'user_id',           'created_at', null),
    ('negotiation',       'negotiations',             'user_id',           'created_at', null),
    ('visit_requested',   'visit_bookings',           'requester_user_id', 'created_at', null),
    ('comparable_saved',  'user_comparables',         'user_id',           'created_at', null),
    ('client_context',    'operation_client_context', 'user_id',           'created_at', null),
    ('publish_requested', 'publish_requests',         'user_id',           'created_at', null),
    ('partner_applied',   'visit_partner_applications','user_id',          'created_at', null),
    ('invited_someone',   'beta_members',             'invited_by',        'created_at', null),
    ('assistant_chat',    'assistant_usage',          'user_id',           'created_at', 'channel = ''chat'''),
    ('assistant_voice',   'assistant_usage',          'user_id',           'created_at', 'channel = ''voice''')
  ) as t(k, tbl, ucol, dcol, cond) loop
    if to_regclass('public.' || f.tbl) is null then continue; end if;
    execute format(
      'insert into _bu_feat select %L, t.%I, count(*) from public.%I t where t.%I >= $1 %s '
      || 'and exists (select 1 from _bu_members m where m.user_id = t.%I) group by t.%I',
      f.k, f.ucol, f.tbl, f.dcol, case when f.cond is null then '' else 'and ' || f.cond end, f.ucol, f.ucol
    ) using v_since;
  end loop;

  select count(*) into v_base from _bu_members;

  select jsonb_build_object(
    'days', v_days,
    'scope', v_scope,
    'base', v_base,
    'features', coalesce((select jsonb_agg(jsonb_build_object('key', feature, 'users', users, 'rows', rows) order by users desc, feature)
                          from (select feature, count(*)::int as users, sum(n)::int as rows from _bu_feat group by feature) x), '[]'::jsonb),
    -- Embudo: de quienes cuentan, cuántos llegaron a cada paso (cada paso es "al menos esto").
    'funnel', jsonb_build_object(
      'base',      v_base,
      'analyzed',  (select count(distinct user_id) from _bu_feat where feature = 'property_analyzed'),
      'operation', (select count(distinct user_id) from _bu_feat where feature in ('operation_buy', 'operation_sell', 'operation_other')),
      'document',  (select count(distinct user_id) from _bu_feat where feature = 'document_uploaded'),
      'action',    (select count(distinct user_id) from _bu_feat where feature in ('offer_created', 'negotiation', 'visit_requested')),
      'any',       (select count(distinct user_id) from _bu_feat where feature not in ('invited_someone'))),
    'zones', coalesce((
      select jsonb_agg(jsonb_build_object(
        'zone', g.zname, 'members', g.members,
        'active', (select count(distinct ft.user_id)::int from _bu_feat ft join _bu_members m2 on m2.user_id = ft.user_id
                   where lower(m2.province) = g.zkey and ft.feature <> 'invited_someone'),
        'features', coalesce((select jsonb_object_agg(q.feature, jsonb_build_object('users', q.users, 'rows', q.rows))
                              from (select ft.feature, count(*)::int as users, sum(ft.n)::int as rows
                                    from _bu_feat ft join _bu_members mm on mm.user_id = ft.user_id
                                    where lower(mm.province) = g.zkey group by ft.feature) q), '{}'::jsonb))
        order by g.members desc, g.zname)
      from (select lower(province) as zkey, (mode() within group (order by province)) as zname, count(*)::int as members
            from _bu_members group by lower(province)) g), '[]'::jsonb),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'city', h.cname, 'province', h.pname, 'members', h.members,
        'active', (select count(distinct ft.user_id)::int from _bu_feat ft join _bu_members m4 on m4.user_id = ft.user_id
                   where lower(m4.city) || '|' || lower(m4.province) = h.ckey and ft.feature <> 'invited_someone'),
        'operations', (select count(distinct ft.user_id)::int from _bu_feat ft join _bu_members m3 on m3.user_id = ft.user_id
                       where lower(m3.city) || '|' || lower(m3.province) = h.ckey and ft.feature in ('operation_buy', 'operation_sell', 'operation_other')))
        order by h.members desc, h.cname)
      from (select lower(city) || '|' || lower(province) as ckey, (mode() within group (order by city)) as cname, (mode() within group (order by province)) as pname,
                   count(*)::int as members
            from _bu_members group by lower(city), lower(province) order by count(*) desc, lower(city), lower(province) limit 15) h), '[]'::jsonb),
    'gaps', jsonb_build_object('no_zone', (select count(*) from _bu_members where province = 'Sin dato'), 'assistant_tracked', to_regclass('public.assistant_usage') is not null)
  ) into v_result;

  return v_result;
end $$;

revoke all on function public.beta_admin_usage(int, text) from public, anon;
grant execute on function public.beta_admin_usage(int, text) to authenticated;

notify pgrst, 'reload schema';

commit;
