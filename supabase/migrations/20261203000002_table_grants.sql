-- VARA · Permisos explícitos sobre las tablas de `public`.
--
-- Por qué existe: las migraciones anteriores daban por hecho que Supabase otorga
-- permisos automáticos (anon / authenticated / service_role) sobre las tablas
-- nuevas. Los proyectos creados hace poco ya NO lo hacen: en un proyecto nuevo
-- (o una restauración) la app falla con «permission denied for table …».
-- Se encontró probando en un proyecto de prueba (2026-12-03).
--
-- Qué hace: deja los permisos como los tenían los proyectos viejos (el acceso
-- real lo siguen decidiendo las políticas RLS) y vuelve a aplicar, al final,
-- los recortes que ya hacían las migraciones, para no abrir nada de más.
-- Es idempotente: correrla dos veces, o en el proyecto actual, no cambia nada.
--
-- OJO: da `select` a anon sobre todas las tablas de public; hoy todas tienen RLS. Toda tabla nueva
-- debe nacer con `enable row level security` o quedaría legible sin sesión.
--
-- Antes de correrla en producción: revisar con
--   select grantee, table_name, privilege_type from information_schema.role_table_grants
--   where table_schema = 'public' and grantee in ('anon','authenticated');
-- y comparar con lo que queda después en un proyecto de prueba.

grant usage on schema public to anon, authenticated, service_role;

do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('grant all on public.%I to authenticated, service_role', r.tablename);
    execute format('grant select on public.%I to anon', r.tablename);
  end loop;
end $$;

grant all on all sequences in schema public to authenticated, service_role;
-- Los códigos de visita los genera la función next_visit_code_seq(); nadie logueado toca la secuencia directo.
revoke all on sequence visit_code_seq from anon, authenticated;

-- ── Recortes que las migraciones ya hacían (se repiten para no deshacerlos) ──
-- 20261005000000_visit_hardening.sql
revoke insert, update, delete, truncate on audit_events from anon, authenticated;
revoke all on visit_pins from anon, authenticated;
-- 20261010000000_contact_requests.sql
revoke all on contact_requests from anon, authenticated;
grant insert on contact_requests to anon, authenticated;
-- 20261108000000_funnel_events.sql
revoke all on funnel_events from anon, authenticated;
-- 20261106000000_email_alerts.sql
revoke insert, update on alert_preferences from anon, authenticated;
grant insert (user_id, email_digest) on alert_preferences to authenticated;
grant update (email_digest) on alert_preferences to authenticated;
revoke all on alert_preferences from anon;

-- 20261203000000_beta_fundadores.sql: sin escritura directa; cada uno lee solo lo suyo (RLS).
do $$
declare t text;
begin
  foreach t in array array[
    'beta_settings','beta_members','beta_invites','beta_events','beta_audit_log',
    'beta_redeem_attempts','visit_partner_nominations','visit_partner_applications'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;
revoke all on sequence beta_events_id_seq, beta_audit_log_id_seq, beta_redeem_attempts_id_seq from anon, authenticated;
grant select on beta_members, beta_invites to authenticated;
