-- Admin profesional: cuentas, plan y facturación (registro manual), notas e indicadores.
--
-- Todo se hace con funciones SECURITY DEFINER que rechazan a quien no sea ADMIN
-- (mismo criterio que funnel_summary). Las tablas nuevas no se leen ni escriben
-- directo: RLS activado, sin políticas, sin permisos para anon/authenticated.
-- Cada cambio queda en audit_events, sin mails ni teléfonos en la metadata.
-- VARA todavía no cobra: billing_entries es un registro manual, no una pasarela.

create schema if not exists private;

-- ───────────────────────── columnas y tablas ─────────────────────────

alter table profiles add column if not exists suspended_at     timestamptz;
alter table profiles add column if not exists suspended_reason text;
alter table profiles add column if not exists deleted_at       timestamptz;

create table if not exists account_billing (
  user_id            uuid primary key references auth.users(id) on delete cascade,
  plan               text not null default 'none' check (plan in ('none', 'essential', 'plus', 'premium')),
  status             text not null default 'free_beta'
                     check (status in ('free_beta', 'trial', 'active', 'past_due', 'canceled')),
  currency           text not null default 'ARS' check (currency in ('ARS', 'MXN')),
  price_amount       numeric(12,2) not null default 0 check (price_amount >= 0),
  ai_credits         int not null default 0 check (ai_credits >= 0),
  extra_credits      int not null default 0 check (extra_credits >= 0),
  current_period_end timestamptz,
  updated_at         timestamptz not null default now()
);

-- Sin FK a propósito: el registro contable sobrevive al borrado de la cuenta.
create table if not exists billing_entries (
  id          bigserial primary key,
  user_id     uuid not null,
  kind        text not null check (kind in ('invoice', 'payment', 'credit_grant', 'adjustment', 'refund')),
  amount      numeric(12,2) not null,
  currency    text not null default 'ARS' check (currency in ('ARS', 'MXN')),
  status      text not null default 'issued' check (status in ('draft', 'issued', 'paid', 'void')),
  reference   text check (char_length(reference) <= 80),
  description text check (char_length(description) <= 300),
  created_by  uuid,
  created_at  timestamptz not null default now()
);
create index if not exists billing_entries_user_idx on billing_entries (user_id, created_at desc);

create table if not exists account_notes (
  id         bigserial primary key,
  user_id    uuid not null,
  author_id  uuid,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists account_notes_user_idx on account_notes (user_id, created_at desc);

alter table account_billing enable row level security;
alter table billing_entries enable row level security;
alter table account_notes   enable row level security;
revoke all on account_billing, billing_entries, account_notes from anon, authenticated;
revoke all on sequence billing_entries_id_seq, account_notes_id_seq from anon, authenticated;

-- ───────────────────────── ayudantes privados ─────────────────────────

/* Admin ACTIVO: rol ADMIN y cuenta ni suspendida ni de baja. is_admin() solo mira el rol,
   así que una sesión viva de un admin suspendido seguiría entrando: acá se le corta. */
create or replace function private.is_active_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'ADMIN' and suspended_at is null and deleted_at is null
  )
$$;

create or replace function private.admin_guard()
returns void language plpgsql security definer set search_path = public as $$
begin
  if not private.is_active_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
end $$;

/* Para lo que cambia rol o estado de una cuenta: serializa a los admins con un candado de la
   transacción y recién después chequea el permiso. Así dos admins que se suspenden entre sí
   a la vez no pueden dejar el sistema sin ningún admin activo. */
create or replace function private.admin_guard_exclusive()
returns void language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('vara_admin_accounts'));
  perform private.admin_guard();
end $$;

/* Para las pantallas: ¿puedo entrar? Sin excepción, devuelve true o false. */
create or replace function admin_is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select private.is_active_admin()
$$;

create or replace function private.admin_invalid(p_msg text)
returns void language plpgsql as $$
begin
  raise exception '%', p_msg using errcode = '22023';
end $$;

/* Admins activos (no suspendidos ni de baja), sin contar a p_except. */
create or replace function private.other_active_admins(p_except uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from profiles
  where role = 'ADMIN' and id <> p_except and suspended_at is null and deleted_at is null
$$;

/* Una fila por cuenta con todo lo que muestran las pantallas. Solo la leen las funciones de abajo. */
create or replace view private.admin_accounts_v as
select
  p.id,
  u.email::text                          as email,
  p.full_name, p.phone, p.province,
  p.role::text                           as role,
  p.created_at,
  u.last_sign_in_at,
  (u.email_confirmed_at is not null)     as email_confirmed,
  p.onboarded, p.suspended_at, p.suspended_reason, p.deleted_at,
  case when p.deleted_at is not null then 'deleted'
       when p.suspended_at is not null then 'suspended'
       else 'active' end                 as status,
  coalesce(b.plan, 'none')               as plan,
  coalesce(b.status, 'free_beta')        as billing_status,
  (select count(*) from operations o where o.user_id = p.id)::int as operations_count,
  (select count(*) from properties r where r.user_id = p.id)::int as properties_count
from profiles p
join auth.users u on u.id = p.id
left join account_billing b on b.user_id = p.id;
revoke all on private.admin_accounts_v from public, anon, authenticated;

-- ───────────────────────── lectura ─────────────────────────

create or replace function admin_accounts_list(
  p_search text default null, p_status text default null, p_role text default null, p_plan text default null,
  p_sort text default 'created_at', p_dir text default 'desc', p_limit int default 25, p_offset int default 0
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_limit  int  := greatest(1, least(coalesce(p_limit, 25), 100));
  v_offset int  := greatest(0, coalesce(p_offset, 0));
  v_sort   text := case when p_sort in ('created_at', 'last_sign_in_at', 'email', 'full_name', 'operations_count')
                        then p_sort else 'created_at' end;
  v_asc    boolean := lower(coalesce(p_dir, 'desc')) = 'asc';
  v_term   text := nullif(trim(coalesce(p_search, '')), '');
  v_pat    text;
  v_result jsonb;
begin
  perform private.admin_guard();
  if v_term is not null then
    v_pat := '%' || replace(replace(replace(v_term, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  with filtered as (
    select * from private.admin_accounts_v v
    where (v_pat is null or v.email ilike v_pat escape '\' or v.full_name ilike v_pat escape '\' or v.phone ilike v_pat escape '\')
      and (nullif(p_status, '') is null or v.status = p_status)
      and (nullif(p_role, '') is null or v.role = p_role)
      and (nullif(p_plan, '') is null or v.plan = p_plan)
  ),
  page as (
    select f.*, row_number() over (
      order by
        case when v_sort = 'created_at'       and v_asc     then f.created_at end asc nulls last,
        case when v_sort = 'created_at'       and not v_asc then f.created_at end desc nulls last,
        case when v_sort = 'last_sign_in_at'  and v_asc     then f.last_sign_in_at end asc nulls last,
        case when v_sort = 'last_sign_in_at'  and not v_asc then f.last_sign_in_at end desc nulls last,
        case when v_sort = 'email'            and v_asc     then lower(f.email) end asc nulls last,
        case when v_sort = 'email'            and not v_asc then lower(f.email) end desc nulls last,
        case when v_sort = 'full_name'        and v_asc     then lower(f.full_name) end asc nulls last,
        case when v_sort = 'full_name'        and not v_asc then lower(f.full_name) end desc nulls last,
        case when v_sort = 'operations_count' and v_asc     then f.operations_count end asc nulls last,
        case when v_sort = 'operations_count' and not v_asc then f.operations_count end desc nulls last,
        f.id
    ) as rn
    from filtered f
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'rows', coalesce((
      select jsonb_agg(to_jsonb(x) - 'rn' order by x.rn)
      from (select * from page where rn > v_offset and rn <= v_offset + v_limit) x
    ), '[]'::jsonb)
  ) into v_result;
  return v_result;
end $$;

create or replace function admin_account_get(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_account jsonb;
begin
  perform private.admin_guard();
  select to_jsonb(v) into v_account from private.admin_accounts_v v where v.id = p_id;
  if v_account is null then perform private.admin_invalid('La cuenta no existe'); end if;

  return jsonb_build_object(
    'account', v_account,
    'billing', (select to_jsonb(b) - 'user_id' from account_billing b where b.user_id = p_id),
    'entries', coalesce((select jsonb_agg(to_jsonb(e) - 'user_id' - 'created_by' order by e.created_at desc, e.id desc)
                         from (select * from billing_entries where user_id = p_id order by created_at desc, id desc limit 50) e), '[]'::jsonb),
    'notes',   coalesce((select jsonb_agg(to_jsonb(n) - 'user_id' order by n.created_at desc, n.id desc)
                         from (select * from account_notes where user_id = p_id order by created_at desc, id desc limit 50) n), '[]'::jsonb),
    'counts',  jsonb_build_object(
      'operations',     (select count(*) from operations where user_id = p_id),
      'properties',     (select count(*) from properties where user_id = p_id),
      'offers',         (select count(*) from offers where user_id = p_id),
      'visit_bookings', (select count(*) from visit_bookings where requester_user_id = p_id)),
    'recent_activity', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'type', a.kind::text, 'summary', a.summary, 'created_at', a.created_at) order by a.created_at desc)
                                 from (select * from activity_events where user_id = p_id order by created_at desc limit 20) a), '[]'::jsonb),
    'audit',   coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'at', x.at, 'action', x.action, 'actor_user_id', x.actor_user_id, 'metadata', x.metadata) order by x.at desc, x.id desc)
                         from (select * from audit_events where entity_id = p_id and entity_type in ('account', 'profile') order by at desc, id desc limit 30) x), '[]'::jsonb)
  );
end $$;

-- ───────────────────────── cambios sobre la cuenta ─────────────────────────

create or replace function admin_account_update(
  p_id uuid, p_full_name text, p_phone text, p_province text, p_role text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_old_role text;
  v_changed  text[] := '{}';
  v_name text := nullif(trim(coalesce(p_full_name, '')), '');
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_prov text := nullif(trim(coalesce(p_province, '')), '');
  v_old profiles%rowtype;
begin
  perform private.admin_guard_exclusive();
  select * into v_old from profiles where id = p_id for update;
  if not found then perform private.admin_invalid('La cuenta no existe'); end if;
  if char_length(coalesce(v_name, '')) > 120 or char_length(coalesce(v_phone, '')) > 40 or char_length(coalesce(v_prov, '')) > 80 then
    perform private.admin_invalid('Algún dato es demasiado largo');
  end if;
  if p_role is null or p_role not in ('CLIENT', 'PARTNER', 'ADMIN') then
    perform private.admin_invalid('Rol inválido');
  end if;
  v_old_role := v_old.role::text;
  if p_role <> v_old_role then
    if p_id = auth.uid() then perform private.admin_invalid('No podés cambiar tu propio rol'); end if;
    if v_old_role = 'ADMIN' and private.other_active_admins(p_id) = 0 then
      perform private.admin_invalid('No se puede dejar al sistema sin ningún admin activo');
    end if;
    v_changed := array_append(v_changed, 'role');
  end if;
  if v_name is distinct from v_old.full_name then v_changed := array_append(v_changed, 'full_name'); end if;
  if v_phone is distinct from v_old.phone then v_changed := array_append(v_changed, 'phone'); end if;
  if v_prov is distinct from v_old.province then v_changed := array_append(v_changed, 'province'); end if;

  update profiles set full_name = v_name, phone = v_phone, province = v_prov, role = p_role::user_role where id = p_id;
  perform private.audit_log('account_updated', 'account', p_id, null, jsonb_build_object('fields', to_jsonb(v_changed)));
  return (select to_jsonb(v) from private.admin_accounts_v v where v.id = p_id);
end $$;

create or replace function admin_account_set_suspended(p_id uuid, p_suspended boolean, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_p profiles%rowtype;
begin
  perform private.admin_guard_exclusive();
  select * into v_p from profiles where id = p_id for update;
  if not found then perform private.admin_invalid('La cuenta no existe'); end if;

  if coalesce(p_suspended, false) then
    if p_id = auth.uid() then perform private.admin_invalid('No podés suspenderte a vos mismo'); end if;
    if v_p.role = 'ADMIN' and v_p.suspended_at is null and v_p.deleted_at is null and private.other_active_admins(p_id) = 0 then
      perform private.admin_invalid('No se puede dejar al sistema sin ningún admin activo');
    end if;
    update profiles set suspended_at = now(), suspended_reason = left(nullif(trim(coalesce(p_reason, '')), ''), 300) where id = p_id;
    update auth.users set banned_until = 'infinity' where id = p_id;
    -- Corta las sesiones abiertas (si la tabla existe en esta versión de Supabase).
    if to_regclass('auth.sessions') is not null then execute 'delete from auth.sessions where user_id = $1' using p_id; end if;
    perform private.audit_log('account_suspended', 'account', p_id, null, jsonb_build_object('has_reason', nullif(trim(coalesce(p_reason, '')), '') is not null));
  else
    if v_p.deleted_at is not null then perform private.admin_invalid('La cuenta está de baja: restaurala primero'); end if;
    update profiles set suspended_at = null, suspended_reason = null where id = p_id;
    update auth.users set banned_until = null where id = p_id;
    perform private.audit_log('account_reactivated', 'account', p_id);
  end if;
  return (select to_jsonb(v) from private.admin_accounts_v v where v.id = p_id);
end $$;

create or replace function admin_account_delete(p_id uuid, p_confirm_email text, p_purge boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_p profiles%rowtype; v_email text;
begin
  perform private.admin_guard_exclusive();
  select * into v_p from profiles where id = p_id for update;
  if not found then perform private.admin_invalid('La cuenta no existe'); end if;
  if p_id = auth.uid() then perform private.admin_invalid('No podés darte de baja a vos mismo'); end if;

  if not coalesce(p_purge, false) then
    if v_p.deleted_at is not null then return jsonb_build_object('status', 'deleted'); end if;
    if v_p.role = 'ADMIN' and v_p.suspended_at is null and private.other_active_admins(p_id) = 0 then
      perform private.admin_invalid('No se puede dejar al sistema sin ningún admin activo');
    end if;
    update profiles set deleted_at = now(), suspended_at = coalesce(suspended_at, now()), suspended_reason = coalesce(suspended_reason, 'Baja') where id = p_id;
    update auth.users set banned_until = 'infinity' where id = p_id;
    if to_regclass('auth.sessions') is not null then execute 'delete from auth.sessions where user_id = $1' using p_id; end if;
    perform private.audit_log('account_deleted', 'account', p_id);
    return jsonb_build_object('status', 'deleted');
  end if;

  if v_p.deleted_at is null then perform private.admin_invalid('Primero hay que dar de baja la cuenta'); end if;
  select email::text into v_email from auth.users where id = p_id;
  if lower(trim(coalesce(p_confirm_email, ''))) is distinct from lower(coalesce(v_email, '')) or v_email is null then
    perform private.admin_invalid('El mail de confirmación no coincide');
  end if;
  -- La auditoría va primero y no guarda el mail: sobrevive al borrado.
  perform private.audit_log('account_purged', 'account', p_id);
  delete from auth.users where id = p_id;
  return jsonb_build_object('status', 'purged');
end $$;

create or replace function admin_account_restore(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_p profiles%rowtype;
begin
  perform private.admin_guard_exclusive();
  select * into v_p from profiles where id = p_id for update;
  if not found then perform private.admin_invalid('La cuenta no existe'); end if;
  if v_p.deleted_at is null then perform private.admin_invalid('La cuenta no está de baja'); end if;
  update profiles set deleted_at = null, suspended_at = null, suspended_reason = null where id = p_id;
  update auth.users set banned_until = null where id = p_id;
  perform private.audit_log('account_restored', 'account', p_id);
  return (select to_jsonb(v) from private.admin_accounts_v v where v.id = p_id);
end $$;

-- ───────────────────────── plan y facturación ─────────────────────────

create or replace function admin_billing_set(
  p_id uuid, p_plan text, p_status text, p_currency text, p_price_amount numeric,
  p_ai_credits int, p_extra_credits int, p_period_end timestamptz
) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform private.admin_guard();
  if not exists (select 1 from profiles where id = p_id) then perform private.admin_invalid('La cuenta no existe'); end if;
  if p_plan not in ('none', 'essential', 'plus', 'premium') then perform private.admin_invalid('Plan inválido'); end if;
  if p_status not in ('free_beta', 'trial', 'active', 'past_due', 'canceled') then perform private.admin_invalid('Estado inválido'); end if;
  if p_currency not in ('ARS', 'MXN') then perform private.admin_invalid('Moneda inválida'); end if;
  if coalesce(p_price_amount, 0) < 0 or coalesce(p_ai_credits, 0) < 0 or coalesce(p_extra_credits, 0) < 0 then
    perform private.admin_invalid('Los montos y créditos no pueden ser negativos');
  end if;

  insert into account_billing (user_id, plan, status, currency, price_amount, ai_credits, extra_credits, current_period_end, updated_at)
  values (p_id, p_plan, p_status, p_currency, coalesce(p_price_amount, 0), coalesce(p_ai_credits, 0), coalesce(p_extra_credits, 0), p_period_end, now())
  on conflict (user_id) do update set
    plan = excluded.plan, status = excluded.status, currency = excluded.currency, price_amount = excluded.price_amount,
    ai_credits = excluded.ai_credits, extra_credits = excluded.extra_credits,
    current_period_end = excluded.current_period_end, updated_at = now();

  perform private.audit_log('billing_set', 'account', p_id, null, jsonb_build_object('plan', p_plan, 'status', p_status));
  return (select to_jsonb(b) - 'user_id' from account_billing b where b.user_id = p_id);
end $$;

create or replace function admin_billing_entry_add(
  p_id uuid, p_kind text, p_amount numeric, p_currency text, p_status text, p_reference text, p_description text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_row billing_entries%rowtype;
begin
  perform private.admin_guard();
  if not exists (select 1 from profiles where id = p_id) then perform private.admin_invalid('La cuenta no existe'); end if;
  if p_kind not in ('invoice', 'payment', 'credit_grant', 'adjustment', 'refund') then perform private.admin_invalid('Tipo inválido'); end if;
  if p_currency not in ('ARS', 'MXN') then perform private.admin_invalid('Moneda inválida'); end if;
  if p_status not in ('draft', 'issued', 'paid') then perform private.admin_invalid('Estado inválido'); end if;
  if p_amount is null then perform private.admin_invalid('Falta el monto'); end if;
  if char_length(coalesce(p_reference, '')) > 80 or char_length(coalesce(p_description, '')) > 300 then
    perform private.admin_invalid('Referencia o detalle demasiado largos');
  end if;

  insert into billing_entries (user_id, kind, amount, currency, status, reference, description, created_by)
  values (p_id, p_kind, p_amount, p_currency, p_status, nullif(trim(coalesce(p_reference, '')), ''), nullif(trim(coalesce(p_description, '')), ''), auth.uid())
  returning * into v_row;
  perform private.audit_log('billing_entry_added', 'account', p_id, null, jsonb_build_object('kind', p_kind));
  return to_jsonb(v_row) - 'user_id' - 'created_by';
end $$;

create or replace function admin_billing_entry_void(p_entry_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_row billing_entries%rowtype;
begin
  perform private.admin_guard();
  update billing_entries set status = 'void' where id = p_entry_id returning * into v_row;
  if not found then perform private.admin_invalid('El movimiento no existe'); end if;
  perform private.audit_log('billing_entry_voided', 'account', v_row.user_id, null, jsonb_build_object('kind', v_row.kind));
  return to_jsonb(v_row) - 'user_id' - 'created_by';
end $$;

create or replace function admin_note_add(p_id uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_row account_notes%rowtype; v_body text := trim(coalesce(p_body, ''));
begin
  perform private.admin_guard();
  if not exists (select 1 from profiles where id = p_id) then perform private.admin_invalid('La cuenta no existe'); end if;
  if char_length(v_body) not between 1 and 2000 then perform private.admin_invalid('La nota debe tener entre 1 y 2000 caracteres'); end if;
  insert into account_notes (user_id, author_id, body) values (p_id, auth.uid(), v_body) returning * into v_row;
  perform private.audit_log('note_added', 'account', p_id);
  return to_jsonb(v_row) - 'user_id';
end $$;

/* Acciones hechas fuera de la base (por ejemplo, el mail de cambio de contraseña). */
create or replace function admin_audit_log_add(p_id uuid, p_action text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.admin_guard();
  if p_action not in ('reset_password_sent') then perform private.admin_invalid('Acción no permitida'); end if;
  if not exists (select 1 from profiles where id = p_id) then perform private.admin_invalid('La cuenta no existe'); end if;
  perform private.audit_log(p_action, 'account', p_id);
end $$;

-- ───────────────────────── indicadores ─────────────────────────

create or replace function admin_metrics(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_days  int := greatest(1, least(coalesce(p_days, 30), 365));
  v_tz    text := 'America/Argentina/Buenos_Aires';
  v_today date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_from  date;
  v_since timestamptz;
  v_result jsonb;
  v_pending_identity int := 0;
  v_open_incidents   int := 0;
begin
  perform private.admin_guard();
  -- Tablas de otras funciones de VARA que pueden no estar aplicadas todavía en una base
  -- (en producción faltaba identity_verifications): sin ellas se informa 0, no se rompe.
  if to_regclass('public.identity_verifications') is not null then
    execute 'select count(*) from public.identity_verifications where status = ''SUBMITTED''' into v_pending_identity;
  end if;
  if to_regclass('public.safety_incidents') is not null then
    execute 'select count(*) from public.safety_incidents where status = ''OPEN''' into v_open_incidents;
  end if;
  v_from  := v_today - (v_days - 1);
  v_since := (v_from::timestamp at time zone v_tz);

  with live as (select p.id, p.created_at, p.role::text as role, p.onboarded, p.province, p.suspended_at, u.last_sign_in_at, u.email_confirmed_at
                from profiles p join auth.users u on u.id = p.id where p.deleted_at is null),
  days as (select d::date as day from generate_series(v_from, v_today, interval '1 day') d),
  act as (
    select (e.created_at at time zone v_tz)::date as day, e.user_id from activity_events e where e.created_at >= v_since
    union
    select (l.last_sign_in_at at time zone v_tz)::date, l.id from live l where l.last_sign_in_at >= v_since
  ),
  series as (
    select jsonb_agg(jsonb_build_object(
      'day', to_char(d.day, 'YYYY-MM-DD'),
      'signups',            (select count(*) from profiles p where (p.created_at at time zone v_tz)::date = d.day),
      'active_users',       (select count(distinct a.user_id) from act a where a.day = d.day),
      'operations_created', (select count(*) from operations o where (o.created_at at time zone v_tz)::date = d.day),
      'properties_created', (select count(*) from properties r where (r.created_at at time zone v_tz)::date = d.day),
      'offers_created',     (select count(*) from offers f where (f.created_at at time zone v_tz)::date = d.day),
      'visit_bookings',     (select count(*) from visit_bookings b where (b.created_at at time zone v_tz)::date = d.day)
    ) order by d.day) as s from days d
  ),
  plans as (
    select coalesce(jsonb_agg(jsonb_build_object('plan', x.plan, 'status', x.status, 'currency', x.currency, 'accounts', x.accounts, 'mrr', x.mrr) order by x.plan, x.status, x.currency), '[]'::jsonb) as s
    from (select b.plan, b.status, b.currency, count(*)::int as accounts,
                 coalesce(sum(b.price_amount) filter (where b.status = 'active'), 0) as mrr
          from account_billing b join live l on l.id = b.user_id group by b.plan, b.status, b.currency) x
  ),
  cohort as (select l.id, l.created_at from live l where l.created_at >= v_since and l.created_at <= now() - interval '7 days'),
  returned as (
    select c.id from cohort c where exists (
      select 1 from activity_events e where e.user_id = c.id
        and (e.created_at at time zone v_tz)::date > (c.created_at at time zone v_tz)::date
        and e.created_at <= c.created_at + interval '7 days')
  )
  select jsonb_build_object(
    'days', v_days,
    'totals', jsonb_build_object(
      'accounts',      (select count(*) from live),
      'active_30d',    (select count(distinct a) from (
                          select e.user_id as a from activity_events e join live l on l.id = e.user_id where e.created_at >= now() - interval '30 days'
                          union select l.id from live l where l.last_sign_in_at >= now() - interval '30 days') z),
      'new_in_period', (select count(*) from live where created_at >= v_since),
      'suspended',     (select count(*) from live where suspended_at is not null),
      'deleted',       (select count(*) from profiles where deleted_at is not null),
      'onboarded',     (select count(*) from live where onboarded),
      'admins',        (select count(*) from live where role = 'ADMIN'),
      'partners',      (select count(*) from live where role = 'PARTNER')),
    'series', (select s from series),
    'plans',  (select s from plans),
    'mrr', jsonb_build_object(
      'ARS', (select coalesce(sum(b.price_amount), 0) from account_billing b join live l on l.id = b.user_id where b.status = 'active' and b.currency = 'ARS'),
      'MXN', (select coalesce(sum(b.price_amount), 0) from account_billing b join live l on l.id = b.user_id where b.status = 'active' and b.currency = 'MXN'),
      'simulated', true),
    'retention', jsonb_build_object('cohort', (select count(*) from cohort), 'returned_w1', (select count(*) from returned)),
    'top_provinces', coalesce((select jsonb_agg(jsonb_build_object('province', t.province, 'accounts', t.n) order by t.n desc, t.province)
                               from (select province, count(*)::int as n from live where nullif(trim(province), '') is not null
                                     group by province order by count(*) desc, province limit 8) t), '[]'::jsonb),
    'attention', jsonb_build_object(
      'unconfirmed_7d',     (select count(*) from live where email_confirmed_at is null and created_at < now() - interval '7 days'),
      'never_signed_in_7d', (select count(*) from live where last_sign_in_at is null and created_at < now() - interval '7 days'),
      'past_due',           (select count(*) from account_billing b join live l on l.id = b.user_id where b.status = 'past_due'),
      'pending_identity',   v_pending_identity,
      'open_incidents',     v_open_incidents)
  ) into v_result;
  return v_result;
end $$;

-- ───────────────────────── permisos ─────────────────────────

revoke all on function private.is_active_admin(), private.admin_guard(), private.admin_guard_exclusive(), private.admin_invalid(text), private.other_active_admins(uuid) from public, anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_accounts_list(text,text,text,text,text,text,int,int)',
    'admin_account_get(uuid)',
    'admin_account_update(uuid,text,text,text,text)',
    'admin_account_set_suspended(uuid,boolean,text)',
    'admin_account_delete(uuid,text,boolean)',
    'admin_account_restore(uuid)',
    'admin_billing_set(uuid,text,text,text,numeric,int,int,timestamptz)',
    'admin_billing_entry_add(uuid,text,numeric,text,text,text,text)',
    'admin_billing_entry_void(bigint)',
    'admin_note_add(uuid,text)',
    'admin_audit_log_add(uuid,text)',
    'admin_metrics(int)',
    'admin_is_active()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
