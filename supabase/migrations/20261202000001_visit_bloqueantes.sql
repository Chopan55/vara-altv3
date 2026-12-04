-- ════════════════════════════════════════════════════════════════════════
-- VARA Visit: tres bloqueantes que dejó anotados 20261005000000_visit_hardening.sql
--
--   1. El precio lo mandaba el cliente. Ahora el servidor lo valida al crear la reserva.
--   2. «Cómo entrar» se veía apenas se asignaba el partner. Ahora vive en una tabla aparte
--      y el partner solo la ve con la visita CONFIRMADA (o más avanzada).
--   3. Los contadores del partner (visitas, puntualidad) no se actualizaban nunca, así que
--      los niveles (PRO, EXPERT, ELITE) quedaban clavados. Ahora se recalculan solos.
--
-- Idempotente. No pierde datos: las instrucciones de acceso existentes se MUEVEN a la tabla nueva
-- (sin recortarlas) y se vacía el campo viejo de la reserva. Lo demás de las reservas no se toca.
-- Requiere 20260919000000, 20260921000000 y 20261005000000 aplicadas.
-- ════════════════════════════════════════════════════════════════════════

-- ───────────────────── 1. Precio validado en el servidor ─────────────────────
-- Mismas bandas y suplementos que src/types/varaVisit.ts (PRICE_BANDS, PRICE_SURCHARGES).
-- Si se cambian allá, cambiarlas acá.
--   30 min: USD 25–35 · 60 min: USD 35–50 · 90 min: USD 50–70
--   Suplementos: urgencia ×1,20 · horario especial ×1,15 · distancia ×1,10 (tope ×1,518 juntos)

create or replace function private.visit_price_band(p_minutes int)
returns table (min_price numeric, max_price numeric)
language sql immutable as $$
  select b.min_price, b.max_price
  from (values (30, 25::numeric, 35::numeric), (60, 35::numeric, 50::numeric), (90, 50::numeric, 70::numeric))
       as b(minutes, min_price, max_price)
  where b.minutes = p_minutes
$$;

/* Tarifa del partner sin pasar por RLS (solo ese dato). */
create or replace function private.partner_rate(p_partner_id uuid)
returns numeric language sql stable security definer set search_path = public, pg_catalog as $$
  select rate_per_visit from visit_partners where id = p_partner_id
$$;

/* OJO: este disparador NO es security definer a propósito. `private.is_external()` mira el rol que
   llama (current_user); dentro de un security definer siempre daría «interno» y dejaría pasar todo. */
create or replace function private.visit_bookings_price_guard()
returns trigger language plpgsql as $$
declare
  v_min numeric;
  v_max numeric;
  v_base numeric;
  v_ceiling numeric;
begin
  -- Solo las llamadas de la API pública; el SQL Editor y service_role (arreglos internos) pasan.
  if not private.is_external() then return new; end if;
  if is_admin() then return new; end if;

  select min_price, max_price into v_min, v_max from private.visit_price_band(new.duration_minutes);
  if v_min is null then
    perform private.deny('Duración no válida: elegí 30, 60 o 90 minutos');
  end if;
  if new.currency::text <> 'USD' then
    perform private.deny('Por ahora VARA Visit se cobra en USD');
  end if;

  if new.assigned_partner_id is not null then
    v_base := least(greatest(coalesce(private.partner_rate(new.assigned_partner_id), 0), v_min), v_max);
    -- Techo: el precio base más todos los suplementos juntos (1,20 × 1,15 × 1,10 = 1,518).
    v_ceiling := ceil(v_base * 1.518);
  else
    v_base := v_min;
    v_ceiling := ceil(v_max * 1.518);
  end if;

  if new.price < floor(v_base) or new.price > v_ceiling then
    perform private.deny('El precio no coincide con la banda de VARA Visit');
  end if;
  return new;
end $$;

drop trigger if exists visit_bookings_b_price on visit_bookings;
create trigger visit_bookings_b_price before insert on visit_bookings
  for each row execute function private.visit_bookings_price_guard();

-- ───────────────── 2. «Cómo entrar» solo con la visita confirmada ─────────────────

create table if not exists visit_booking_access (
  booking_id          uuid primary key references visit_bookings(id) on delete cascade,
  access_instructions text not null check (char_length(access_instructions) <= 2000),
  updated_at          timestamptz not null default now()
);

alter table visit_booking_access enable row level security;

-- Quién pidió la visita la ve siempre. El partner asignado, solo con la visita confirmada o en curso.
-- El administrador la ve para soporte.
create or replace function private.can_read_booking_access(p_booking_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_catalog as $$
  select exists (
    select 1
    from visit_bookings b
    left join visit_partners vp on vp.id = b.assigned_partner_id
    where b.id = p_booking_id
      and (
        b.requester_user_id = auth.uid()
        or (vp.user_id = auth.uid() and b.status in ('CONFIRMED', 'PARTNER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'))
        or is_admin()
      )
  )
$$;

drop policy if exists "visit_booking_access_read" on visit_booking_access;
create policy "visit_booking_access_read" on visit_booking_access
  for select using (private.can_read_booking_access(booking_id));

-- Sin escritura directa: los datos entran solo por el disparador de abajo.
revoke all on visit_booking_access from public, anon, authenticated;
grant select on visit_booking_access to authenticated;

-- La app sigue mandando `access_instructions` dentro de la reserva (no cambia al escribir):
-- este disparador lo pasa a la tabla aparte y deja el campo de la reserva vacío.
create or replace function private.visit_bookings_move_access()
returns trigger language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  -- El UPDATE que hace este mismo disparador para vaciar el campo no vuelve a procesarse.
  if pg_trigger_depth() > 1 then return null; end if;

  if new.access_instructions is not null and btrim(new.access_instructions) <> '' then
    insert into visit_booking_access (booking_id, access_instructions)
    values (new.id, left(new.access_instructions, 2000))
    on conflict (booking_id) do update
      set access_instructions = excluded.access_instructions, updated_at = now();
  elsif tg_op = 'UPDATE' then
    -- La persona borró las instrucciones: se borran de verdad (un partner posterior no las ve).
    delete from visit_booking_access where booking_id = new.id;
  end if;

  if new.access_instructions is not null then
    update visit_bookings set access_instructions = null where id = new.id;
  end if;
  return null;
end $$;

drop trigger if exists visit_bookings_y_access on visit_bookings;
create trigger visit_bookings_y_access after insert or update of access_instructions on visit_bookings
  for each row execute function private.visit_bookings_move_access();

-- Lo que ya estaba guardado en las reservas pasa a la tabla nueva (y se vacía en la reserva).
insert into visit_booking_access (booking_id, access_instructions)
select id, left(access_instructions, 2000) from visit_bookings
where access_instructions is not null and btrim(access_instructions) <> ''
on conflict (booking_id) do nothing;

update visit_bookings set access_instructions = null where access_instructions is not null;

-- ───────────────────── 3. Contadores y niveles del partner ─────────────────────
-- Se recalculan desde los datos reales (no se suman a ciegas): correrlo dos veces da lo mismo.
--   total_visits     = visitas que llegaron a confirmarse (incluye las completadas)
--   completed_visits = visitas COMPLETED
--   on_time_visits   = completadas con check-in hasta 10 min después de la hora pedida
--                      (hora de Argentina: hoy VARA Visit opera solo ahí)
-- cancelled_visits queda como estaba: todavía no se guarda quién canceló.

create or replace function private.refresh_partner_counters(p_partner_id uuid)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if p_partner_id is null then return; end if;
  update visit_partners vp set
    total_visits = (
      select count(*) from visit_bookings b
      where b.assigned_partner_id = vp.id
        and b.status in ('CONFIRMED', 'PARTNER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'INCIDENT_REVIEW')
    ),
    completed_visits = (
      select count(*) from visit_bookings b
      where b.assigned_partner_id = vp.id and b.status = 'COMPLETED'
    ),
    on_time_visits = (
      select count(*) from visit_bookings b
      join visit_sessions s on s.booking_id = b.id
      where b.assigned_partner_id = vp.id
        and b.status = 'COMPLETED'
        and s.check_in_at is not null
        and s.check_in_at <= ((b.requested_date + b.requested_time) at time zone 'America/Argentina/Buenos_Aires') + interval '10 minutes'
    )
  where vp.id = p_partner_id;
  perform private.recompute_partner_tier(p_partner_id);
end $$;

create or replace function private.visit_bookings_refresh_counters()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and old.assigned_partner_id is distinct from new.assigned_partner_id then
    perform private.refresh_partner_counters(old.assigned_partner_id);
  end if;
  perform private.refresh_partner_counters(new.assigned_partner_id);
  return null;
end $$;

drop trigger if exists visit_bookings_x_counters on visit_bookings;
create trigger visit_bookings_x_counters after insert or update of status, assigned_partner_id on visit_bookings
  for each row execute function private.visit_bookings_refresh_counters();

create or replace function private.visit_sessions_refresh_counters()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform private.refresh_partner_counters(new.partner_id);
  return null;
end $$;

drop trigger if exists visit_sessions_x_counters on visit_sessions;
create trigger visit_sessions_x_counters after insert or update of check_in_at on visit_sessions
  for each row execute function private.visit_sessions_refresh_counters();

-- Solo la base la usa (desde los disparadores, que corren como dueño): la API no la puede llamar
-- para forzar recuentos de cualquier partner.
revoke execute on function private.refresh_partner_counters(uuid) from public, anon, authenticated;

-- Una pasada inicial sobre los partners que ya existen.
select private.refresh_partner_counters(id) from visit_partners;

notify pgrst, 'reload schema';
