# Admin profesional de VARA: contrato entre base (Codex) y pantallas (Claude)

Rama: `feature/admin-pro` (base `altv3`). Pedido de Pancho (2026-12-03): un admin profesional, fácil de usar, para manejar
todas las cuentas: contraseña, edición, alta, baja, facturación, indicadores, tendencias.

## Reparto (para no pisarse)
- **Codex**: SOLO `supabase/migrations/20261203000000_admin_pro.sql` y `tests/adminPro*.test.ts` (pglite, mismo estilo que `tests/funnel.test.ts`).
- **Claude**: todo `src/**` (pantallas, `src/lib/supabase/adminAccounts.ts`, tipos, ruta de alta).
- Nadie toca la base real: la migración queda en el repo, se aplica solo con OK de Pancho.

## Reglas de la base (iguales a `funnel_summary`)
- Todas las funciones: `security definer`, `set search_path = public`, primera línea `if not is_admin() then raise exception 'forbidden' using errcode='42501'`.
- `revoke all ... from public; grant execute ... to authenticated;` (nunca `anon`).
- Toda mutación escribe en `audit_events` (actor = `auth.uid()`, `actor_role='ADMIN'`, `entity_type='account'`, `entity_id` = cuenta, `metadata` SIN mails ni teléfonos: solo qué campo cambió y motivo).
- Un admin no puede: suspenderse, darse de baja, ni quitarse el rol a sí mismo, ni dejar al sistema sin ningún ADMIN activo.
- Idempotente (`if not exists`, `create or replace`), compatible con lo ya aplicado (no romper `is_admin()`, `profiles.role`, `audit_events`).

## Tablas nuevas
- `profiles`: `add column if not exists suspended_at timestamptz, suspended_reason text, deleted_at timestamptz`.
- `account_billing(user_id pk → auth.users on delete cascade, plan text check in ('none','essential','plus','premium') default 'none', status text check in ('free_beta','trial','active','past_due','canceled') default 'free_beta', currency text check in ('ARS','MXN') default 'ARS', price_amount numeric(12,2) default 0, ai_credits int default 0, extra_credits int default 0, current_period_end timestamptz, updated_at)`.
- `billing_entries(id bigserial pk, user_id uuid SIN fk, kind in ('invoice','payment','credit_grant','adjustment','refund'), amount numeric(12,2), currency in ('ARS','MXN'), status in ('draft','issued','paid','void') default 'issued', reference text, description text, created_by uuid, created_at)`. Registro MANUAL: VARA todavía no cobra.
- `account_notes(id bigserial pk, user_id uuid sin fk, author_id uuid, body text check (char_length(body) <= 2000), created_at)`.
- RLS activado y SIN políticas en las tres; `revoke all from anon, authenticated`. Se accede solo por las funciones.

## Funciones (firma exacta; devuelven jsonb salvo aclaración)
1. `admin_accounts_list(p_search text default null, p_status text default null, p_role text default null, p_plan text default null, p_sort text default 'created_at', p_dir text default 'desc', p_limit int default 25, p_offset int default 0)`
   → `{ total, rows: [ { id, email, full_name, phone, province, role, created_at, last_sign_in_at, email_confirmed, status, plan, billing_status, operations_count, properties_count } ] }`.
   `status` calculado: `deleted` si `deleted_at`, `suspended` si `suspended_at`, si no `active`. `p_search` busca en email, nombre y teléfono (ilike, escapar `%` y `_`). `p_sort` en lista blanca (created_at, last_sign_in_at, email, full_name, operations_count); `p_limit` entre 1 y 100.
2. `admin_account_get(p_id uuid)` → `{ account:{...mismos campos + onboarded, suspended_at, suspended_reason, deleted_at}, billing:{...}, entries:[últimas 50], notes:[últimas 50], counts:{operations, properties, offers, visit_bookings}, recent_activity:[últimos 20 de activity_events si existe], audit:[últimos 30 de audit_events de esa cuenta] }`.
3. `admin_account_update(p_id uuid, p_full_name text, p_phone text, p_province text, p_role text)` → cuenta actualizada. Valida largos y que `p_role` sea CLIENT/PARTNER/ADMIN.
4. `admin_account_set_suspended(p_id uuid, p_suspended boolean, p_reason text default null)`: actualiza `profiles.suspended_at/reason` y `auth.users.banned_until` (`'infinity'` al suspender, `null` al reactivar).
5. `admin_account_delete(p_id uuid, p_confirm_email text, p_purge boolean default false)`: baja LÓGICA por defecto (`deleted_at = now()` + suspende). Con `p_purge = true` exige que ya esté dada de baja Y que `p_confirm_email` coincida (sin distinguir mayúsculas) con su mail: borra de `auth.users` (cascada). Devuelve `{ status:'deleted'|'purged' }`. Poder revertir la baja lógica: `admin_account_restore(p_id uuid)`.
6. `admin_billing_set(p_id uuid, p_plan text, p_status text, p_currency text, p_price_amount numeric, p_ai_credits int, p_extra_credits int, p_period_end timestamptz)` → upsert de `account_billing`.
7. `admin_billing_entry_add(p_id uuid, p_kind text, p_amount numeric, p_currency text, p_status text, p_reference text, p_description text)` y `admin_billing_entry_void(p_entry_id bigint)` (pasa a `void`, nunca borra).
8. `admin_note_add(p_id uuid, p_body text)`.
9. `admin_audit_log_add(p_id uuid, p_action text)` (para acciones hechas fuera de la base, p. ej. «reset_password_sent»; `p_action` en lista blanca).
10. `admin_metrics(p_days int default 30)` (1–365) → `{ days, totals:{accounts, active_30d, new_in_period, suspended, deleted, onboarded, admins, partners}, series:[{day, signups, active_users, operations_created, properties_created, offers_created, visit_bookings}] (un punto por día, rellenando ceros), plans:[{plan, status, currency, accounts, mrr}], mrr:{ARS, MXN} (suma de price_amount de status 'active', y marcar `simulated:true`), retention:{cohort, returned_w1}, top_provinces:[{province, accounts}], attention:{unconfirmed_7d, never_signed_in_7d, past_due, pending_identity, open_incidents} }`. `active_users` = usuarios distintos con `last_sign_in_at` ese día o con `activity_events` ese día (lo que exista; no fallar si una tabla opcional no está).
   Las columnas de `activity_events`, `offers`, `visit_bookings`, etc. se verificaron leyendo las migraciones. Decisión: la migración consulta esas tablas directo (todas están en migraciones anteriores del repo, así que existen si se aplicó la historia en orden); CORRECCIÓN 2026-12-03: eso fue un error. Al aplicar, el chequeo previo mostró que en producción falta `identity_verifications` (su migración 20261105000000 nunca se aplicó). Por eso `admin_metrics` ahora trata como opcionales `identity_verifications`, `safety_incidents` y `auth.sessions` (devuelve 0 si faltan).

## Cambios tras la revisión de Codex (2026-12-03)
- Las funciones exigen admin ACTIVO (`private.is_active_admin()`: rol ADMIN, sin `suspended_at` ni `deleted_at`); `is_admin()` global no se tocó.
- Cambios de rol/estado toman `pg_advisory_xact_lock` antes de chequear (carrera entre dos admins).
- Nueva `admin_is_active()` para que las pantallas sepan si pueden entrar.
- La ruta de invitación exige admin activo, tiene tope por admin (30/h) y por mail (3/h) por instancia, y no loguea texto de Supabase.

## Tests mínimos (pglite)
Un no-admin recibe `forbidden` en cada función; un admin no puede suspenderse ni quitarse el rol ni dejar sin admins; la búsqueda escapa `%`; baja lógica → restaurar; purga exige baja previa y mail correcto; la auditoría no guarda mails; `admin_metrics` devuelve `days` puntos y no explota con tablas vacías.
