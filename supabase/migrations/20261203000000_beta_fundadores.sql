-- ════════════════════════════════════════════════════════════════════════
-- VARA Beta Fundadores — beta privada por invitación + postulación de Visit Partners
--
-- Aditiva: tablas y funciones nuevas. No modifica ninguna tabla existente
-- (solo agrega triggers de activación en operations / properties / profiles,
-- que nunca rompen el insert original).
--
-- Principios:
--  * Nadie escribe las tablas directo: todo pasa por funciones SECURITY DEFINER
--    que validan auth.uid(), estado, cupos y límites adentro.
--  * La beta nace APAGADA (beta_settings.enabled = false): con ella apagada
--    nada cambia para nadie.
--  * Sin datos personales en eventos ni en la auditoría (ni mails, ni teléfonos,
--    ni códigos de invitación).
--  * Una invitación = un solo registro. El código no va atado al email, así que
--    se protege con: email verificado, un mail normalizado único por beta,
--    límites por hora guardados en base y señales de dispositivo repetido.
--  * No cobra nada. Solo deja listo beta_ends_at y founder_benefit.
-- ════════════════════════════════════════════════════════════════════════

-- ───────────────────────────── Configuración ─────────────────────────────

create table if not exists beta_settings (
  id                    int primary key default 1 check (id = 1),
  enabled               boolean not null default false,
  signup_requires_invite boolean not null default false,
  gate_starts_at        timestamptz,
  initial_quota         int not null default 3  check (initial_quota between 0 and 10),
  max_quota             int not null default 10 check (max_quota between 1 and 50),
  invite_ttl_days       int not null default 14 check (invite_ttl_days between 1 and 90),
  beta_ends_at          timestamptz,
  updated_at            timestamptz not null default now()
);
insert into beta_settings (id) values (1) on conflict (id) do nothing;

-- ───────────────────────────── Miembros ─────────────────────────────

create table if not exists beta_members (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  email_key         text not null unique,
  invited_by        uuid references auth.users(id) on delete set null,
  invite_id         uuid,
  is_founder        boolean not null default true,
  status            text not null default 'ACTIVE' check (status in ('ACTIVE','SUSPENDED')),
  review_flag       text check (review_flag in ('DEVICE_REPEAT')),
  device_key        uuid,
  quota_override    int check (quota_override between 0 and 50),
  activated_at      timestamptz,
  activation_reason text check (activation_reason in
    ('ANALYZED_PROPERTY','CREATED_OPERATION','COMPLETED_PROFILE','USED_ASSISTANT','GAVE_FEEDBACK','ADMIN_SEED')),
  founder_benefit   text not null default 'FOUNDER_BETA',
  created_at        timestamptz not null default now()
);
create index if not exists beta_members_invited_by_idx on beta_members(invited_by);
create index if not exists beta_members_device_idx on beta_members(device_key) where device_key is not null;

-- ───────────────────────────── Invitaciones ─────────────────────────────

create table if not exists beta_invites (
  id          uuid primary key default gen_random_uuid(),
  -- Secreto del link: 128 bits al azar. Solo lo ve quien invitó (RLS) y las funciones.
  code        text not null unique default replace(gen_random_uuid()::text, '-', ''),
  inviter_id  uuid references auth.users(id) on delete set null,
  status      text not null default 'available'
              check (status in ('available','sent','accepted','expired','cancelled','suspended')),
  created_at  timestamptz not null default now(),
  shared_at   timestamptz,
  expires_at  timestamptz not null,
  accepted_at timestamptz,
  invitee_id  uuid references auth.users(id) on delete set null
);
create index if not exists beta_invites_inviter_idx on beta_invites(inviter_id, created_at);
create unique index if not exists beta_invites_invitee_unique on beta_invites(invitee_id) where invitee_id is not null;

-- ─────────────── Eventos (sin datos personales), auditoría y reintentos ───────────────

create table if not exists beta_events (
  id         bigserial primary key,
  name       text not null check (name in (
               'invite_created','invite_shared','invite_accepted','user_registered','user_activated',
               'first_property_analyzed','first_operation_created','invite_rejected','invite_expired',
               'invite_reused','abuse_reported','abuse_flagged','plan_converted','partner_applied')),
  user_id    uuid references auth.users(id) on delete set null,
  invite_id  uuid,
  props      jsonb not null default '{}'::jsonb
               check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 512),
  created_at timestamptz not null default now()
);
create index if not exists beta_events_name_idx on beta_events(name, created_at);

create table if not exists beta_audit_log (
  id         bigserial primary key,
  actor_id   uuid references auth.users(id) on delete set null,
  action     text not null check (char_length(action) <= 60),
  target_id  uuid,
  invite_id  uuid,
  details    jsonb not null default '{}'::jsonb check (pg_column_size(details) <= 512),
  created_at timestamptz not null default now()
);

create table if not exists beta_redeem_attempts (
  id           bigserial primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index if not exists beta_redeem_attempts_user_idx on beta_redeem_attempts(user_id, attempted_at);

-- ───────────────────────────── Visit Partners: postulación ─────────────────────────────

create table if not exists visit_partner_nominations (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique default replace(gen_random_uuid()::text, '-', ''),
  nominator_id uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '30 days',
  used_by      uuid references auth.users(id) on delete set null,
  used_at      timestamptz
);

create table if not exists visit_partner_applications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references auth.users(id) on delete cascade,
  status        text not null default 'APPLICANT'
                check (status in ('APPLICANT','IN_REVIEW','APPROVED','REJECTED','SUSPENDED')),
  zone          text not null check (char_length(zone) between 2 and 120),
  experience    text not null check (char_length(experience) between 10 and 1000),
  consent       boolean not null check (consent),
  nominated_by  uuid references auth.users(id) on delete set null,
  nomination_id uuid references visit_partner_nominations(id) on delete set null,
  admin_note    text check (char_length(admin_note) <= 500),
  reviewed_by   uuid references auth.users(id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ───────────────────────────── Permisos y RLS ─────────────────────────────

alter table beta_settings              enable row level security;
alter table beta_members               enable row level security;
alter table beta_invites               enable row level security;
alter table beta_events                enable row level security;
alter table beta_audit_log             enable row level security;
alter table beta_redeem_attempts       enable row level security;
alter table visit_partner_nominations  enable row level security;
alter table visit_partner_applications enable row level security;

-- Nadie escribe directo. Lecturas: solo lo propio (miembro e invitaciones del invitador).
revoke all on beta_settings, beta_members, beta_invites, beta_events, beta_audit_log,
              beta_redeem_attempts, visit_partner_nominations, visit_partner_applications
  from anon, authenticated;
revoke all on sequence beta_events_id_seq, beta_audit_log_id_seq, beta_redeem_attempts_id_seq from anon, authenticated;

grant select on beta_members, beta_invites to authenticated;

drop policy if exists beta_members_own on beta_members;
create policy beta_members_own on beta_members for select using (user_id = auth.uid());

drop policy if exists beta_invites_inviter on beta_invites;
create policy beta_invites_inviter on beta_invites for select using (inviter_id = auth.uid());

-- ───────────────────────────── Ayudas internas ─────────────────────────────

create or replace function public.beta_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'ADMIN')
$$;

-- Mail normalizado: sin +alias y, en Gmail, sin puntos. Evita 10 cuentas con el mismo mail.
create or replace function public.beta_email_key(p_email text) returns text
language sql immutable as $$
  select case
    when split_part(lower(trim(p_email)), '@', 2) in ('gmail.com', 'googlemail.com')
      then replace(split_part(split_part(lower(trim(p_email)), '@', 1), '+', 1), '.', '') || '@gmail.com'
    else split_part(split_part(lower(trim(p_email)), '@', 1), '+', 1) || '@' || split_part(lower(trim(p_email)), '@', 2)
  end
$$;

create or replace function public.beta_mask_email(p_email text) returns text
language sql immutable as $$
  select case when position('@' in coalesce(p_email, '')) > 1
    then left(p_email, 1) || '***@' || split_part(p_email, '@', 2) else '***' end
$$;

create or replace function public.beta_log(p_name text, p_user uuid, p_invite uuid default null, p_props jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into beta_events (name, user_id, invite_id, props) values (p_name, p_user, p_invite, coalesce(p_props, '{}'::jsonb));
end $$;

create or replace function public.beta_log_once(p_name text, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from beta_events where name = p_name and user_id = p_user) then
    perform public.beta_log(p_name, p_user);
  end if;
end $$;

create or replace function public.beta_audit(p_actor uuid, p_action text, p_target uuid default null, p_invite uuid default null, p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into beta_audit_log (actor_id, action, target_id, invite_id, details)
  values (p_actor, left(p_action, 60), p_target, p_invite, coalesce(p_details, '{}'::jsonb));
end $$;

-- La beta está abierta si está activada y todavía no llegó su fecha de fin.
create or replace function public.beta_is_open() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled and (beta_ends_at is null or now() < beta_ends_at) from beta_settings where id = 1), false)
$$;

-- Cupo total de un miembro según su estado.
create or replace function public.beta_quota_of(p_uid uuid) returns int
language plpgsql stable security definer set search_path = public as $$
declare m beta_members%rowtype; s beta_settings%rowtype; v int;
begin
  select * into m from beta_members where user_id = p_uid;
  if not found or m.status <> 'ACTIVE' then return 0; end if;
  select * into s from beta_settings where id = 1;
  if m.review_flag is not null then v := s.initial_quota;
  elsif m.activated_at is not null then v := s.max_quota;
  else v := s.initial_quota; end if;
  if m.quota_override is not null and m.review_flag is null then v := m.quota_override; end if;
  return least(v, s.max_quota);
end $$;

-- Cupos ocupados: aceptadas, suspendidas y las que siguen vigentes. Las vencidas sin usar se liberan.
create or replace function public.beta_used_of(p_uid uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from beta_invites
   where inviter_id = p_uid
     and (status in ('accepted','suspended')
          or (status in ('available','sent') and expires_at > now())
          -- Una cancelada que ya se compartió sigue ocupando el cupo: si no, se podría cancelar y regenerar sin fin.
          or (status = 'cancelled' and shared_at is not null))
$$;

create or replace function public.beta_effective_status(p_status text, p_expires timestamptz) returns text
language sql immutable as $$
  select case when p_status in ('available','sent') and p_expires <= now() then 'expired' else p_status end
$$;

-- ───────────────────────────── Estado público y propio ─────────────────────────────

create or replace function public.beta_public_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('enabled', enabled, 'signupRequiresInvite', signup_requires_invite, 'betaEndsAt', beta_ends_at)
    from beta_settings where id = 1
$$;

create or replace function public.beta_my_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); s beta_settings%rowtype; m beta_members%rowtype;
  v_created timestamptz; v_role user_role; v_member boolean; v_gated boolean := false;
begin
  if v_uid is null then return jsonb_build_object('signedIn', false); end if;
  select * into s from beta_settings where id = 1;
  select * into m from beta_members where user_id = v_uid;
  v_member := found;
  select created_at into v_created from auth.users where id = v_uid;
  select role into v_role from profiles where id = v_uid;
  if s.enabled and s.signup_requires_invite and not v_member
     and coalesce(v_role, 'CLIENT') = 'CLIENT'
     and v_created >= coalesce(s.gate_starts_at, 'infinity'::timestamptz) then
    v_gated := true;
  end if;
  return jsonb_build_object(
    'signedIn', true, 'enabled', s.enabled, 'member', v_member, 'gated', v_gated,
    'status', case when v_member then m.status end,
    'activated', v_member and m.activated_at is not null,
    'quota', case when v_member then public.beta_quota_of(v_uid) else 0 end,
    'used', case when v_member then public.beta_used_of(v_uid) else 0 end,
    'inReview', v_member and m.review_flag is not null,
    'betaEndsAt', s.beta_ends_at,
    'maxQuota', s.max_quota, 'inviteTtlDays', s.invite_ttl_days,
    'founderBenefit', case when v_member then m.founder_benefit end
  );
end $$;

-- ───────────────────────────── Invitaciones del fundador ─────────────────────────────

create or replace function public.beta_create_invite() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); s beta_settings%rowtype; m beta_members%rowtype; i beta_invites%rowtype; v_recent int;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'NOT_SIGNED_IN'); end if;
  select * into s from beta_settings where id = 1;
  if not public.beta_is_open() then return jsonb_build_object('ok', false, 'reason', 'DISABLED'); end if;
  select * into m from beta_members where user_id = v_uid for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'NOT_MEMBER'); end if;
  if m.status <> 'ACTIVE' then return jsonb_build_object('ok', false, 'reason', 'SUSPENDED'); end if;
  select count(*) into v_recent from beta_invites where inviter_id = v_uid and created_at > now() - interval '1 hour';
  if v_recent >= 5 then return jsonb_build_object('ok', false, 'reason', 'RATE_LIMITED'); end if;
  if public.beta_used_of(v_uid) >= public.beta_quota_of(v_uid) then
    return jsonb_build_object('ok', false, 'reason', 'NO_QUOTA');
  end if;
  insert into beta_invites (inviter_id, expires_at) values (v_uid, now() + make_interval(days => s.invite_ttl_days))
  returning * into i;
  perform public.beta_log('invite_created', v_uid, i.id);
  return jsonb_build_object('ok', true, 'invite', jsonb_build_object('id', i.id, 'code', i.code, 'expiresAt', i.expires_at));
end $$;

create or replace function public.beta_list_my_invites() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', id, 'code', code, 'status', public.beta_effective_status(status, expires_at),
           'createdAt', created_at, 'sharedAt', shared_at, 'expiresAt', expires_at, 'acceptedAt', accepted_at
         ) order by created_at desc), '[]'::jsonb)
    from beta_invites where inviter_id = auth.uid()
$$;

create or replace function public.beta_mark_shared(p_invite uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  update beta_invites set status = 'sent', shared_at = coalesce(shared_at, now())
   where id = p_invite and inviter_id = auth.uid() and status in ('available','sent') and expires_at > now();
  get diagnostics v_n = row_count;
  if v_n > 0 then perform public.beta_log('invite_shared', auth.uid(), p_invite); end if;
  return v_n > 0;
end $$;

create or replace function public.beta_cancel_invite(p_invite uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  update beta_invites set status = 'cancelled'
   where id = p_invite and inviter_id = auth.uid() and status in ('available','sent');
  get diagnostics v_n = row_count;
  if v_n > 0 then perform public.beta_audit(auth.uid(), 'invite_cancelled', null, p_invite); end if;
  return v_n > 0;
end $$;

-- ───────────────────────────── Pantalla del invitado ─────────────────────────────

-- Sin sesión. El código es el secreto (128 bits): quien lo tiene puede ver quién invitó (solo el nombre de pila).
create or replace function public.beta_invite_preview(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s beta_settings%rowtype; i beta_invites%rowtype; v_name text; v_inv_status text;
begin
  select * into s from beta_settings where id = 1;
  if not public.beta_is_open() then return jsonb_build_object('valid', false, 'reason', 'DISABLED'); end if;
  if p_code is null or p_code !~ '^[0-9a-f]{32}$' then return jsonb_build_object('valid', false, 'reason', 'INVALID'); end if;
  select * into i from beta_invites where code = p_code;
  if not found or i.status in ('cancelled','suspended') then return jsonb_build_object('valid', false, 'reason', 'INVALID'); end if;
  if i.status = 'accepted' then return jsonb_build_object('valid', false, 'reason', 'USED'); end if;
  if i.expires_at <= now() or i.status = 'expired' then return jsonb_build_object('valid', false, 'reason', 'EXPIRED'); end if;
  select status into v_inv_status from beta_members where user_id = i.inviter_id;
  if v_inv_status is distinct from 'ACTIVE' then return jsonb_build_object('valid', false, 'reason', 'INVALID'); end if;
  select nullif(split_part(trim(coalesce(full_name, '')), ' ', 1), '') into v_name from profiles where id = i.inviter_id;
  return jsonb_build_object('valid', true, 'inviterName', v_name, 'expiresAt', i.expires_at, 'betaEndsAt', s.beta_ends_at);
end $$;

-- ───────────────────────────── Canje (un registro por invitación) ─────────────────────────────

create or replace function public.beta_redeem_invite(p_code text, p_device uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); s beta_settings%rowtype; i beta_invites%rowtype; m beta_members%rowtype;
  v_email text; v_confirmed timestamptz; v_key text; v_fails int; v_dev int; v_flag text; v_code text := lower(trim(coalesce(p_code, '')));
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'NOT_SIGNED_IN'); end if;
  select * into s from beta_settings where id = 1;
  if not public.beta_is_open() then return jsonb_build_object('ok', false, 'reason', 'DISABLED'); end if;

  select count(*) into v_fails from beta_redeem_attempts where user_id = v_uid and attempted_at > now() - interval '1 hour';
  if v_fails >= 10 then
    perform public.beta_log('abuse_flagged', v_uid, null, jsonb_build_object('why', 'redeem_rate'));
    return jsonb_build_object('ok', false, 'reason', 'RATE_LIMITED');
  end if;

  select * into m from beta_members where user_id = v_uid;
  if found then
    if m.invite_id is not null and exists (select 1 from beta_invites where id = m.invite_id and code = v_code) then
      return jsonb_build_object('ok', true, 'already', true);
    end if;
    return jsonb_build_object('ok', false, 'reason', 'ALREADY_MEMBER');
  end if;

  if v_code !~ '^[0-9a-f]{32}$' then
    insert into beta_redeem_attempts (user_id) values (v_uid);
    perform public.beta_log('invite_rejected', v_uid, null, jsonb_build_object('why', 'format'));
    return jsonb_build_object('ok', false, 'reason', 'INVALID');
  end if;

  select * into i from beta_invites where code = v_code for update;
  if not found or i.status in ('cancelled','suspended') then
    insert into beta_redeem_attempts (user_id) values (v_uid);
    perform public.beta_log('invite_rejected', v_uid, i.id, jsonb_build_object('why', 'invalid'));
    return jsonb_build_object('ok', false, 'reason', 'INVALID');
  end if;
  if i.status = 'accepted' then
    perform public.beta_log('invite_reused', v_uid, i.id);
    return jsonb_build_object('ok', false, 'reason', 'USED');
  end if;
  if i.expires_at <= now() or i.status = 'expired' then
    update beta_invites set status = 'expired' where id = i.id and status <> 'expired';
    perform public.beta_log('invite_expired', v_uid, i.id);
    return jsonb_build_object('ok', false, 'reason', 'EXPIRED');
  end if;
  if i.inviter_id = v_uid then return jsonb_build_object('ok', false, 'reason', 'OWN'); end if;
  if not exists (select 1 from beta_members where user_id = i.inviter_id and status = 'ACTIVE') then
    insert into beta_redeem_attempts (user_id) values (v_uid);
    return jsonb_build_object('ok', false, 'reason', 'INVALID');
  end if;

  select email, email_confirmed_at into v_email, v_confirmed from auth.users where id = v_uid;
  if v_confirmed is null then return jsonb_build_object('ok', false, 'reason', 'EMAIL_NOT_VERIFIED'); end if;
  v_key := public.beta_email_key(v_email);
  if exists (select 1 from beta_members where email_key = v_key) then
    perform public.beta_log('abuse_flagged', v_uid, i.id, jsonb_build_object('why', 'duplicate_email'));
    return jsonb_build_object('ok', false, 'reason', 'DUPLICATE_ACCOUNT');
  end if;

  if p_device is not null then
    select count(*) into v_dev from beta_members where device_key = p_device;
    if v_dev >= 2 then v_flag := 'DEVICE_REPEAT'; end if;
  end if;

  insert into beta_members (user_id, email_key, invited_by, invite_id, device_key, review_flag)
  values (v_uid, v_key, i.inviter_id, i.id, p_device, v_flag);
  update beta_invites set status = 'accepted', accepted_at = now(), invitee_id = v_uid where id = i.id;

  perform public.beta_log('invite_accepted', v_uid, i.id);
  perform public.beta_log('user_registered', v_uid, i.id);
  if v_flag is not null then
    perform public.beta_log('abuse_flagged', v_uid, i.id, jsonb_build_object('why', 'device_repeat'));
    perform public.beta_audit(null, 'member_flagged_device_repeat', v_uid, i.id);
  end if;
  return jsonb_build_object('ok', true, 'inReview', v_flag is not null);
end $$;

-- ───────────────────────────── Activación (acción real, no solo registrarse) ─────────────────────────────

create or replace function public.beta_activate(p_uid uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update beta_members set activated_at = now(), activation_reason = p_reason
   where user_id = p_uid and activated_at is null and status = 'ACTIVE';
  if found then perform public.beta_log('user_activated', p_uid, null, jsonb_build_object('reason', p_reason)); end if;
end $$;
revoke all on function public.beta_activate(uuid, text) from public, anon, authenticated;

-- La activación solo la dispara evidencia verificable en la base (triggers de abajo). No hay función que el
-- navegador pueda llamar para declararla: así no se pueden conseguir cupos extra sin hacer algo real.

create or replace function public.beta_trg_operation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from beta_members where user_id = new.user_id) then
      perform public.beta_log_once('first_operation_created', new.user_id);
      perform public.beta_activate(new.user_id, 'CREATED_OPERATION');
    end if;
  exception when others then null;
  end;
  return new;
end $$;

create or replace function public.beta_trg_property() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from beta_members where user_id = new.user_id) then
      perform public.beta_log_once('first_property_analyzed', new.user_id);
      perform public.beta_activate(new.user_id, 'ANALYZED_PROPERTY');
    end if;
  exception when others then null;
  end;
  return new;
end $$;

create or replace function public.beta_trg_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if coalesce(trim(new.full_name), '') <> '' and coalesce(trim(new.province), '') <> ''
       and exists (select 1 from beta_members where user_id = new.id) then
      perform public.beta_activate(new.id, 'COMPLETED_PROFILE');
    end if;
  exception when others then null;
  end;
  return new;
end $$;

drop trigger if exists beta_operation_activation on operations;
create trigger beta_operation_activation after insert on operations
  for each row execute function public.beta_trg_operation();
drop trigger if exists beta_property_activation on properties;
create trigger beta_property_activation after insert on properties
  for each row execute function public.beta_trg_property();
drop trigger if exists beta_profile_activation on profiles;
create trigger beta_profile_activation after update on profiles
  for each row execute function public.beta_trg_profile();

revoke all on function public.beta_trg_operation(), public.beta_trg_property(), public.beta_trg_profile() from public, anon, authenticated;

-- Reporte de abuso por quien recibió una invitación. Motivo de una lista cerrada, sin texto libre.
create or replace function public.beta_report_abuse(p_code text, p_reason text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); i beta_invites%rowtype;
begin
  if v_uid is null or p_reason not in ('SPAM','UNWANTED','FAKE','OTHER') then return false; end if;
  select * into i from beta_invites where code = lower(trim(coalesce(p_code, '')));
  if not found then return false; end if;
  perform public.beta_log('abuse_reported', v_uid, i.id, jsonb_build_object('reason', p_reason));
  return true;
end $$;

-- ───────────────────────────── Administración (solo ADMIN) ─────────────────────────────

create or replace function public.beta_admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select jsonb_build_object(
    'settings', (select to_jsonb(s) - 'id' from beta_settings s where id = 1),
    'members',  (select count(*) from beta_members),
    'activated',(select count(*) from beta_members where activated_at is not null),
    'suspended',(select count(*) from beta_members where status = 'SUSPENDED'),
    'invites',  (select coalesce(jsonb_object_agg(st, n), '{}'::jsonb) from (
                   select public.beta_effective_status(status, expires_at) as st, count(*) as n from beta_invites group by 1) t),
    'events',   (select coalesce(jsonb_object_agg(name, n), '{}'::jsonb) from (
                   select name, count(*) as n from beta_events group by name) e),
    'members_list', (select coalesce(jsonb_agg(row_data order by created desc), '[]'::jsonb) from (
        select m.created_at as created, jsonb_build_object(
          'userId', m.user_id, 'email', public.beta_mask_email(u.email), 'status', m.status,
          'flag', m.review_flag, 'activated', m.activated_at is not null, 'reason', m.activation_reason,
          'invitedBy', m.invited_by, 'createdAt', m.created_at,
          'invitesUsed', public.beta_used_of(m.user_id), 'quota', public.beta_quota_of(m.user_id)) as row_data
        from beta_members m join auth.users u on u.id = m.user_id
        order by m.created_at desc limit 200) x)
  ) into v;
  return v;
end $$;

create or replace function public.beta_admin_set_settings(
  p_enabled boolean, p_requires_invite boolean, p_initial int, p_max int, p_ttl_days int, p_ends_at timestamptz
) returns jsonb language plpgsql security definer set search_path = public as $$
declare s beta_settings%rowtype;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into s from beta_settings where id = 1;
  update beta_settings set
    enabled = p_enabled,
    signup_requires_invite = p_enabled and p_requires_invite,
    gate_starts_at = case when p_enabled and p_requires_invite and not (s.signup_requires_invite and s.enabled)
                          then now() when not (p_enabled and p_requires_invite) then null else s.gate_starts_at end,
    initial_quota = p_initial, max_quota = p_max, invite_ttl_days = p_ttl_days, beta_ends_at = p_ends_at,
    updated_at = now()
  where id = 1;
  perform public.beta_audit(auth.uid(), 'settings_changed', null, null,
    jsonb_build_object('enabled', p_enabled, 'requires', p_requires_invite, 'initial', p_initial, 'max', p_max, 'ttl', p_ttl_days));
  return public.beta_public_status();
end $$;

-- Alta manual de un fundador (primer eslabón de la cadena). La persona ya tiene que tener cuenta.
create or replace function public.beta_admin_add_founder(p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u record; v_key text;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select id, email, email_confirmed_at into u from auth.users where lower(email) = lower(trim(p_email));
  if not found then return jsonb_build_object('ok', false, 'reason', 'NOT_FOUND'); end if;
  if u.email_confirmed_at is null then return jsonb_build_object('ok', false, 'reason', 'EMAIL_NOT_VERIFIED'); end if;
  if exists (select 1 from beta_members where user_id = u.id) then return jsonb_build_object('ok', false, 'reason', 'ALREADY_MEMBER'); end if;
  v_key := public.beta_email_key(u.email);
  if exists (select 1 from beta_members where email_key = v_key) then return jsonb_build_object('ok', false, 'reason', 'DUPLICATE_ACCOUNT'); end if;
  insert into beta_members (user_id, email_key, activated_at, activation_reason)
  values (u.id, v_key, now(), 'ADMIN_SEED');
  perform public.beta_audit(auth.uid(), 'founder_added', u.id);
  perform public.beta_log('user_registered', u.id, null, jsonb_build_object('via', 'admin'));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.beta_admin_suspend_member(p_user uuid, p_reason text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update beta_members set status = 'SUSPENDED' where user_id = p_user and status = 'ACTIVE';
  get diagnostics v_n = row_count;
  update beta_invites set status = 'suspended' where inviter_id = p_user and status in ('available','sent');
  perform public.beta_audit(auth.uid(), 'member_suspended', p_user, null, jsonb_build_object('reason', left(coalesce(p_reason, ''), 120)));
  return v_n > 0;
end $$;

create or replace function public.beta_admin_restore_member(p_user uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update beta_members set status = 'ACTIVE', review_flag = null where user_id = p_user and (status = 'SUSPENDED' or review_flag is not null);
  get diagnostics v_n = row_count;
  perform public.beta_audit(auth.uid(), 'member_restored', p_user);
  return v_n > 0;
end $$;

create or replace function public.beta_admin_suspend_invite(p_invite uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update beta_invites set status = 'suspended' where id = p_invite and status in ('available','sent');
  get diagnostics v_n = row_count;
  perform public.beta_audit(auth.uid(), 'invite_suspended', null, p_invite);
  return v_n > 0;
end $$;

-- ───────────────────────────── VARA Visit: nominación y postulación ─────────────────────────────
-- Una nominación NO convierte a nadie en partner. Solo registra quién recomendó.
-- "APPROVED" acá significa "VARA lo aceptó para seguir": identidad, capacitación, referencias y
-- visitas supervisadas siguen siendo el proceso manual de visit_partners (status ACTIVE).

create or replace function public.visit_partner_create_nomination() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); n visit_partner_nominations%rowtype; v_open int; v_ok boolean;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'NOT_SIGNED_IN'); end if;
  v_ok := public.beta_is_admin() or exists (select 1 from visit_partners where user_id = v_uid and status = 'ACTIVE');
  if not v_ok then return jsonb_build_object('ok', false, 'reason', 'NOT_ALLOWED'); end if;
  if not public.beta_is_admin() then
    select count(*) into v_open from visit_partner_nominations
     where nominator_id = v_uid and used_by is null and expires_at > now();
    if v_open >= 3 then return jsonb_build_object('ok', false, 'reason', 'NO_QUOTA'); end if;
  end if;
  insert into visit_partner_nominations (nominator_id) values (v_uid) returning * into n;
  return jsonb_build_object('ok', true, 'code', n.code, 'expiresAt', n.expires_at);
end $$;

create or replace function public.visit_partner_apply(p_zone text, p_experience text, p_consent boolean, p_nomination text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); n visit_partner_nominations%rowtype; v_has_nom boolean := false; v_confirmed timestamptz; a visit_partner_applications%rowtype;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'NOT_SIGNED_IN'); end if;
  if not coalesce(p_consent, false) then return jsonb_build_object('ok', false, 'reason', 'NO_CONSENT'); end if;
  if char_length(trim(coalesce(p_zone, ''))) < 2 or char_length(trim(coalesce(p_experience, ''))) < 10
     or char_length(p_zone) > 120 or char_length(p_experience) > 1000 then
    return jsonb_build_object('ok', false, 'reason', 'INVALID_FORM');
  end if;
  select email_confirmed_at into v_confirmed from auth.users where id = v_uid;
  if v_confirmed is null then return jsonb_build_object('ok', false, 'reason', 'EMAIL_NOT_VERIFIED'); end if;
  if exists (select 1 from visit_partners where user_id = v_uid) then return jsonb_build_object('ok', false, 'reason', 'ALREADY_PARTNER'); end if;
  select * into a from visit_partner_applications where user_id = v_uid;
  if found and a.status <> 'APPLICANT' then return jsonb_build_object('ok', false, 'reason', 'ALREADY_APPLIED'); end if;

  if p_nomination is not null and trim(p_nomination) <> '' then
    select * into n from visit_partner_nominations where code = lower(trim(p_nomination)) for update;
    if not found or n.expires_at <= now() or (n.used_by is not null and n.used_by <> v_uid) or n.nominator_id = v_uid then
      return jsonb_build_object('ok', false, 'reason', 'INVALID_NOMINATION');
    end if;
    v_has_nom := true;
  end if;

  insert into visit_partner_applications (user_id, zone, experience, consent, nominated_by, nomination_id)
  values (v_uid, trim(p_zone), trim(p_experience), true,
          case when v_has_nom then n.nominator_id end, case when v_has_nom then n.id end)
  on conflict (user_id) do update set zone = excluded.zone, experience = excluded.experience,
    nominated_by = coalesce(excluded.nominated_by, visit_partner_applications.nominated_by),
    nomination_id = coalesce(excluded.nomination_id, visit_partner_applications.nomination_id),
    updated_at = now();
  if v_has_nom then update visit_partner_nominations set used_by = v_uid, used_at = now() where id = n.id; end if;
  perform public.beta_log('partner_applied', v_uid, null, jsonb_build_object('nominated', v_has_nom));
  return jsonb_build_object('ok', true);
end $$;

-- Lo que ve la persona sobre su postulación (sin la nota interna del equipo).
create or replace function public.visit_partner_my_application() returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(x) from (
    select status, zone, created_at as "createdAt", reviewed_at as "reviewedAt", nominated_by is not null as nominated
      from visit_partner_applications where user_id = auth.uid()) x
$$;

create or replace function public.visit_partner_admin_list() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', a.id, 'status', a.status, 'zone', a.zone, 'experience', a.experience,
      'email', public.beta_mask_email(u.email), 'nominatedBy', a.nominated_by,
      'createdAt', a.created_at, 'note', a.admin_note) order by a.created_at desc)
    from visit_partner_applications a join auth.users u on u.id = a.user_id), '[]'::jsonb);
end $$;

create or replace function public.visit_partner_admin_review(p_id uuid, p_status text, p_note text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  if not public.beta_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_status not in ('IN_REVIEW','APPROVED','REJECTED','SUSPENDED') then return false; end if;
  update visit_partner_applications
     set status = p_status, admin_note = left(p_note, 500), reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
   where id = p_id;
  get diagnostics v_n = row_count;
  perform public.beta_audit(auth.uid(), 'partner_application_' || lower(p_status), null, null, jsonb_build_object('application', p_id));
  return v_n > 0;
end $$;

-- ───────────────────────────── Permisos de ejecución ─────────────────────────────

revoke all on function
  public.beta_is_admin(), public.beta_email_key(text), public.beta_mask_email(text),
  public.beta_log(text, uuid, uuid, jsonb), public.beta_log_once(text, uuid),
  public.beta_audit(uuid, text, uuid, uuid, jsonb), public.beta_quota_of(uuid), public.beta_used_of(uuid),
  public.beta_effective_status(text, timestamptz), public.beta_is_open()
  from public, anon, authenticated;

revoke all on function
  public.beta_public_status(), public.beta_my_status(), public.beta_create_invite(), public.beta_list_my_invites(),
  public.beta_mark_shared(uuid), public.beta_cancel_invite(uuid), public.beta_invite_preview(text),
  public.beta_redeem_invite(text, uuid), public.beta_report_abuse(text, text),
  public.beta_admin_overview(), public.beta_admin_set_settings(boolean, boolean, int, int, int, timestamptz),
  public.beta_admin_add_founder(text), public.beta_admin_suspend_member(uuid, text),
  public.beta_admin_restore_member(uuid), public.beta_admin_suspend_invite(uuid),
  public.visit_partner_create_nomination(), public.visit_partner_apply(text, text, boolean, text),
  public.visit_partner_my_application(), public.visit_partner_admin_list(), public.visit_partner_admin_review(uuid, text, text)
  from public, anon, authenticated;

-- Sin sesión: solo estado público y la vista previa de una invitación.
grant execute on function public.beta_public_status(), public.beta_invite_preview(text) to anon, authenticated;

grant execute on function
  public.beta_my_status(), public.beta_create_invite(), public.beta_list_my_invites(),
  public.beta_mark_shared(uuid), public.beta_cancel_invite(uuid), public.beta_redeem_invite(text, uuid),
  public.beta_report_abuse(text, text),
  public.beta_admin_overview(), public.beta_admin_set_settings(boolean, boolean, int, int, int, timestamptz),
  public.beta_admin_add_founder(text), public.beta_admin_suspend_member(uuid, text),
  public.beta_admin_restore_member(uuid), public.beta_admin_suspend_invite(uuid),
  public.visit_partner_create_nomination(), public.visit_partner_apply(text, text, boolean, text),
  public.visit_partner_my_application(), public.visit_partner_admin_list(), public.visit_partner_admin_review(uuid, text, text)
  to authenticated;
