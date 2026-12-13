-- ════════════════════════════════════════════════════════════════════════
-- VARA Visit: moneda por país.
--
-- Decisión de Pancho (12/12/2026): en Argentina se cobra en pesos argentinos (ARS) y en México en
-- pesos mexicanos (MXN). La moneda de la visita es la del partner. USD queda solo como legado para
-- partners y visitas creados antes de este cambio.
--
-- Montos PROVISORIOS (conversión de las bandas en USD al BNA venta $1.655 y al FIX 19,87 del
-- 10/12/2026, redondeada), pendientes de confirmación de Pancho. Mismos valores que
-- PRICE_BANDS_BY_CURRENCY en src/types/varaVisit.ts: si se cambian allá, cambiarlos acá.
--
-- Actualiza las guardas de 20261202000003_visit_premium_por_nivel.sql. Idempotente.
-- No toca filas existentes: un partner en USD sigue en USD hasta que elija país en su alta.
-- ════════════════════════════════════════════════════════════════════════

-- El enum original solo tenía USD y ARS. (En una transacción, el valor nuevo no se puede USAR hasta
-- el commit; por eso todo lo de abajo compara como texto.)
alter type currency_code add value if not exists 'MXN';

/* Banda por duración y moneda. */
create or replace function private.visit_price_band_cur(p_minutes int, p_currency text)
returns table (min_price numeric, max_price numeric)
language sql immutable as $$
  select b.min_price, b.max_price
  from (values
    ('USD', 30, 25::numeric, 35::numeric), ('USD', 60, 35, 50), ('USD', 90, 50, 70),
    ('ARS', 30, 40000, 58000), ('ARS', 60, 58000, 83000), ('ARS', 90, 83000, 116000),
    ('MXN', 30, 500, 700), ('MXN', 60, 700, 1000), ('MXN', 90, 1000, 1400)
  ) as b(currency, minutes, min_price, max_price)
  where b.currency = p_currency and b.minutes = p_minutes
$$;

/* Tarifa, nivel y moneda del partner sin pasar por RLS (solo esos datos). */
create or replace function private.partner_pricing_cur(p_partner_id uuid)
returns table (rate numeric, tier text, currency text)
language sql stable security definer set search_path = public, pg_catalog as $$
  select rate_per_visit, tier::text, currency::text from visit_partners where id = p_partner_id
$$;

/* OJO: NO es security definer a propósito (private.is_external mira el rol que llama). */
create or replace function private.visit_bookings_price_guard()
returns trigger language plpgsql as $$
declare
  v_min numeric;
  v_max numeric;
  v_rate numeric;
  v_tier text;
  v_pcur text;
  v_top numeric;
  v_base numeric;
  v_ceiling numeric;
begin
  if not private.is_external() then return new; end if;
  if is_admin() then return new; end if;

  if new.currency::text not in ('ARS', 'MXN', 'USD') then
    perform private.deny('VARA Visit se cobra en pesos argentinos (ARS) o pesos mexicanos (MXN)');
  end if;

  select min_price, max_price into v_min, v_max
    from private.visit_price_band_cur(new.duration_minutes, new.currency::text);
  if v_min is null then
    perform private.deny('Duración no válida: elegí 30, 60 o 90 minutos');
  end if;

  if new.assigned_partner_id is not null then
    select rate, tier, currency into v_rate, v_tier, v_pcur from private.partner_pricing_cur(new.assigned_partner_id);
    if v_pcur is distinct from new.currency::text then
      perform private.deny('La visita se cobra en la moneda del partner');
    end if;
    v_top := round(v_max * private.tier_premium(v_tier));
    v_base := least(greatest(coalesce(v_rate, 0), v_min), v_top);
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

-- La tarifa del partner se acota con las bandas de SU moneda.
-- Corre también cuando cambia la moneda (un partner que pasa de USD a ARS cambia tarifa y moneda juntas).
create or replace function private.visit_partners_rate_guard()
returns trigger language plpgsql as $$
declare
  v_top numeric;
begin
  if not private.is_external() then return new; end if;
  if is_admin() then return new; end if;
  if tg_op = 'UPDATE'
     and new.rate_per_visit is not distinct from old.rate_per_visit
     and new.currency is not distinct from old.currency then
    return new;
  end if;

  if new.currency::text not in ('ARS', 'MXN', 'USD') then
    perform private.deny('Elegí Argentina (ARS) o México (MXN)');
  end if;

  select max(b.max_price) into v_top
    from unnest(array[30, 60, 90]) as m, lateral private.visit_price_band_cur(m, new.currency::text) b;
  v_top := round(v_top * private.tier_premium(new.tier::text));
  if new.rate_per_visit < 0 or new.rate_per_visit > v_top then
    perform private.deny('La tarifa no puede superar el tope de tu nivel');
  end if;
  return new;
end $$;

drop trigger if exists visit_partners_b_rate on visit_partners;
create trigger visit_partners_b_rate before insert or update of rate_per_visit, currency on visit_partners
  for each row execute function private.visit_partners_rate_guard();

-- Partners y visitas nuevos arrancan en pesos argentinos (el partner elige país en su alta).
alter table visit_partners alter column currency set default 'ARS';
alter table visit_bookings alter column currency set default 'ARS';

notify pgrst, 'reload schema';
