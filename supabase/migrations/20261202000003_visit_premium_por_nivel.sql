-- ════════════════════════════════════════════════════════════════════════
-- VARA Visit: premium por nivel del partner.
--
-- Un partner de nivel PRO, EXPERT o ELITE puede cobrar por encima del tope de la banda (+10 %, +20 %, +30 %)
-- por su trayectoria comprobada. Es una tarifa por el SERVICIO de visita: nunca depende del precio ni del
-- cierre de una venta (VARA promete negociación sin conflicto de interés).
-- Mismos valores que TIER_PRICE_PREMIUM en src/types/varaVisit.ts: si se cambian allá, cambiarlos acá.
--
-- Actualiza el guardián de precio de 20261202000001_visit_bloqueantes.sql. Idempotente. No toca datos.
-- ════════════════════════════════════════════════════════════════════════

create or replace function private.tier_premium(p_tier text)
returns numeric language sql immutable as $$
  select case p_tier when 'PRO' then 1.10 when 'EXPERT' then 1.20 when 'ELITE' then 1.30 else 1 end
$$;

/* Tarifa y nivel del partner sin pasar por RLS (solo esos dos datos, que ya son públicos para partners activos). */
create or replace function private.partner_pricing(p_partner_id uuid)
returns table (rate numeric, tier text)
language sql stable security definer set search_path = public, pg_catalog as $$
  select rate_per_visit, tier::text from visit_partners where id = p_partner_id
$$;

/* OJO: NO es security definer a propósito (private.is_external mira el rol que llama). */
create or replace function private.visit_bookings_price_guard()
returns trigger language plpgsql as $$
declare
  v_min numeric;
  v_max numeric;
  v_rate numeric;
  v_tier text;
  v_top numeric;
  v_base numeric;
  v_ceiling numeric;
begin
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
    select rate, tier into v_rate, v_tier from private.partner_pricing(new.assigned_partner_id);
    v_top := round(v_max * private.tier_premium(v_tier));
    v_base := least(greatest(coalesce(v_rate, 0), v_min), v_top);
    -- Techo: el precio base más todos los suplementos juntos (1,20 × 1,15 × 1,10 = 1,518).
    v_ceiling := ceil(v_base * 1.518);
  else
    -- Sin partner todavía: como mucho, el tope de la banda base con todos los suplementos
    -- (el premium de nivel solo corresponde cuando ya hay un partner de ese nivel).
    v_base := v_min;
    v_ceiling := ceil(v_max * 1.518);
  end if;

  if new.price < floor(v_base) or new.price > v_ceiling then
    perform private.deny('El precio no coincide con la banda de VARA Visit');
  end if;
  return new;
end $$;

-- La tarifa del partner también se acota en el servidor: antes un partner podía guardar USD 500 por la API
-- y la tarjeta pública lo mostraba aunque la reserva se cotizara con el tope de su nivel.
-- Tope = el máximo de la banda más larga (90 min) multiplicado por el premium de SU nivel.
create or replace function private.visit_partners_rate_guard()
returns trigger language plpgsql as $$
declare
  v_top numeric;
begin
  if not private.is_external() then return new; end if;
  if is_admin() then return new; end if;
  if tg_op = 'UPDATE' and new.rate_per_visit is not distinct from old.rate_per_visit then return new; end if;

  select max(max_price) into v_top from (
    select (private.visit_price_band(m)).max_price from unnest(array[30, 60, 90]) as m
  ) b;
  v_top := round(v_top * private.tier_premium(new.tier::text));
  if new.rate_per_visit < 0 or new.rate_per_visit > v_top then
    perform private.deny('La tarifa no puede superar el tope de tu nivel');
  end if;
  return new;
end $$;

drop trigger if exists visit_partners_b_rate on visit_partners;
create trigger visit_partners_b_rate before insert or update of rate_per_visit on visit_partners
  for each row execute function private.visit_partners_rate_guard();

notify pgrst, 'reload schema';
