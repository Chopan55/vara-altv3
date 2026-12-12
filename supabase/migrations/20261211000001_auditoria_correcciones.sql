-- Correcciones de la auditoría del 11/12/2026. Idempotente: se puede correr dos veces.

-- 1. Las ofertas no se guardaban: el CASE devolvía text y log_activity pide activity_kind.
create or replace function on_offer_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  who text;
begin
  who := case when coalesce(new.party::text, 'BUYER') = 'BUYER'
              then 'Ofertaste ' else 'Te contraofertaron ' end;

  if TG_OP = 'INSERT' then
    perform log_activity(
      new.user_id, new.operation_id,
      (case when new.status = 'SENT' then 'OFFER_SENT' else 'OFFER_CREATED' end)::activity_kind,
      case when new.status = 'SENT'
        then who || fmt_money(new.amount, new.currency)
        else 'Guardaste un borrador de oferta por ' || fmt_money(new.amount, new.currency) end,
      new.message,
      jsonb_build_object('offer_id', new.id, 'amount', new.amount, 'currency', new.currency)
    );
    return new;
  end if;

  if new.status is distinct from old.status then
    perform log_activity(
      new.user_id, new.operation_id, 'OFFER_STATUS_CHANGED',
      'La oferta de ' || fmt_money(new.amount, new.currency) || ' pasó a ' || new.status,
      new.response_note,
      jsonb_build_object('offer_id', new.id, 'from', old.status, 'to', new.status)
    );
  end if;
  return new;
end $$;

-- 2. Un partner suspendido o dado de baja no ve ni toca las visitas que tenía asignadas.
create or replace function private.partner_blocked_for_me(p_partner_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_catalog as $$
  select exists (
    select 1 from visit_partners
    where id = p_partner_id and user_id = auth.uid() and status in ('SUSPENDED', 'DEACTIVATED')
  )
$$;
grant execute on function private.partner_blocked_for_me(uuid) to authenticated, anon;

drop policy if exists visit_bookings_partner_activo on visit_bookings;
create policy visit_bookings_partner_activo on visit_bookings as restrictive for all
  using (requester_user_id = auth.uid() or is_admin() or not private.partner_blocked_for_me(assigned_partner_id));

drop policy if exists visit_assignments_partner_activo on visit_assignments;
create policy visit_assignments_partner_activo on visit_assignments as restrictive for all
  using (is_admin() or not private.partner_blocked_for_me(partner_id));

create or replace function private.can_read_booking_access(p_booking_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_catalog as $$
  select exists (
    select 1
    from visit_bookings b
    left join visit_partners vp on vp.id = b.assigned_partner_id
    where b.id = p_booking_id
      and (
        b.requester_user_id = auth.uid()
        or (vp.user_id = auth.uid() and vp.status not in ('SUSPENDED', 'DEACTIVATED')
            and b.status in ('CONFIRMED', 'PARTNER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'))
        or is_admin()
      )
  )
$$;

-- 3. Reservas: sin fecha pasada, sin reservarse a sí mismo y sin que el mismo partner
--    muestre y acompañe la misma propiedad (por propiedad cargada o por la misma dirección).
create or replace function private.visit_bookings_rules_check(
  p_id uuid, p_partner uuid, p_requester uuid, p_service text, p_property uuid, p_location text)
returns text language sql stable security definer set search_path = public, pg_catalog as $$
  select case
    when exists (select 1 from visit_partners where id = p_partner and user_id = p_requester)
      then 'No podés reservarte una visita a vos mismo'
    when exists (
      select 1 from visit_bookings b
      where b.id <> p_id and b.assigned_partner_id = p_partner
        and b.status <> 'CANCELLED' and b.service_type::text <> p_service
        and ((p_property is not null and b.property_id = p_property)
             or lower(regexp_replace(b.location_label, '[^[:alnum:]]', '', 'g'))
                = lower(regexp_replace(p_location, '[^[:alnum:]]', '', 'g')))
    ) then 'El mismo Visit Partner no puede mostrar y acompañar la misma propiedad'
  end
$$;
grant execute on function private.visit_bookings_rules_check(uuid, uuid, uuid, text, uuid, text) to authenticated, anon;

create or replace function private.visit_bookings_rules_guard()
returns trigger language plpgsql as $$
declare
  v_problem text;
begin
  if not private.is_external() or is_admin() then return new; end if;
  -- Fecha de México: es la más atrasada de los dos países, así no se rechaza un «hoy» válido.
  if (TG_OP = 'INSERT' or new.requested_date is distinct from old.requested_date)
     and new.requested_date < (now() at time zone 'America/Mexico_City')::date then
    perform private.deny('La fecha de la visita ya pasó: elegí otra');
  end if;
  if new.assigned_partner_id is not null
     and (TG_OP = 'INSERT'
       or (new.assigned_partner_id, new.requester_user_id, new.service_type, new.property_id, new.location_label)
          is distinct from
          (old.assigned_partner_id, old.requester_user_id, old.service_type, old.property_id, old.location_label)) then
    v_problem := private.visit_bookings_rules_check(new.id, new.assigned_partner_id, new.requester_user_id,
      new.service_type::text, new.property_id, new.location_label);
    if v_problem is not null then perform private.deny(v_problem); end if;
  end if;
  return new;
end $$;
drop trigger if exists visit_bookings_c_rules on visit_bookings;
create trigger visit_bookings_c_rules before insert or update on visit_bookings
  for each row execute function private.visit_bookings_rules_guard();

-- 4. Nadie cuelga participantes, documentos u ofertas en una operación ajena.
do $$
declare t text;
begin
  foreach t in array array['operation_participants', 'operation_documents', 'offers'] loop
    execute format('drop policy if exists %I on %I', t || '_own_operation', t);
    execute format('create policy %I on %I as restrictive for insert with check (
      exists (select 1 from operations o where o.id = operation_id and o.user_id = auth.uid()))',
      t || '_own_operation', t);
    execute format('drop policy if exists %I on %I', t || '_own_operation_upd', t);
    execute format('create policy %I on %I as restrictive for update using (true) with check (
      exists (select 1 from operations o where o.id = operation_id and o.user_id = auth.uid()))',
      t || '_own_operation_upd', t);
  end loop;
end $$;

-- 5. Precios negativos no (0 se usa como «sin dato»). NOT VALID: no revisa filas viejas.
alter table properties drop constraint if exists properties_price_no_negativo;
alter table properties add constraint properties_price_no_negativo check (price is null or price >= 0) not valid;

-- 6. Tope de tamaño y tipos en los depósitos de archivos (los mismos que ya pide la pantalla).
update storage.buckets set file_size_limit = 15728640,
  allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif']
  where id = 'documents';
update storage.buckets set file_size_limit = 26214400,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/gif','image/avif']
  where id = 'property-photos';
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','image/heif']
  where id = 'visit-photos';
update storage.buckets set file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
  where id = 'identity';

-- Mensajes del formulario de contacto: los lee solo un administrador activo, desde el panel.
create or replace function admin_contact_requests(p_limit int default 100)
returns table (id uuid, name text, email text, message text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform private.admin_guard();
  return query
    select c.id, c.name, c.email, c.message, c.created_at
      from contact_requests c
     order by c.created_at desc
     limit greatest(1, least(coalesce(p_limit, 100), 200));
end $$;

revoke all on function admin_contact_requests(int) from public, anon;
grant execute on function admin_contact_requests(int) to authenticated;

notify pgrst, 'reload schema';
