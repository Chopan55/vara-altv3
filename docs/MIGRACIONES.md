# Migraciones de Supabase

Hoy las migraciones **se aplican a mano**, pegando cada archivo en el SQL Editor de Supabase. No hay tabla de historial confiable, así que la única forma de saber qué tiene una base es mirar si existen los objetos que crea cada migración.

## Cómo saber qué está aplicado (solo lectura)

1. Supabase → proyecto de producción → **SQL Editor**.
2. Pegar todo [`supabase/verificar_migraciones.sql`](../supabase/verificar_migraciones.sql) y **Run**. Es un único `SELECT`: no cambia nada.
3. Devuelve una fila por migración con `aplicada = sí / NO / revisar a mano`. Copiar el resultado en la columna "Producción" de abajo, con la fecha.

`tests/verificarMigraciones.test.ts` obliga a que esa consulta cubra todas las migraciones del repo: **si agregás una migración, sumá su marcador a la consulta** o la CI falla.

## Registro

Columna **Producción**: lo que se pudo saber al 17/12/2026 sin acceso a la base. *sí (doc)* = el plan de staging del 15/10/2026 las lista como aplicadas en producción; *no* = consta que está pendiente; *desconocido* = no hay evidencia. No se inventó ningún estado: correr la consulta y completar.

| # | Archivo | Qué hace | Producción |
|---|---|---|---|
| 1 | `20260919000000_initial_schema` | Perfiles, propiedades, fotos, operaciones, tareas, documentos, riesgos, pedidos | sí (doc) |
| 2 | `20260919000001_storage` | Buckets `property-photos` y `documents` + políticas | sí (doc) |
| 3 | `20260921000000_vara_visit` | VARA Visit: partners, verificaciones, reservas, sesiones, reportes, reseñas, incidentes, cobertura | sí (doc) |
| 4 | `20260924000000_property_candidates` | Estado de candidatas en `properties` | sí (doc) |
| 5 | `20260925000000_offers` | Ofertas y contraofertas | sí (doc) |
| 6 | `20260926000000_activity_ledger` | Historial de actividad con triggers | sí (doc) |
| 7 | `20260926000001_operation_participants` | Participantes de una operación | sí (doc) |
| 8 | `20260926_001_photos_property_id` | Índice en fotos (nombre fuera de formato) | sí (doc) |
| 9 | `20260926_002_operations_country` | Columna `operations.country` (nombre fuera de formato) | sí (doc) |
| 10 | `20260926_003_operations_country_index` | Índice por país (nombre fuera de formato) | sí (doc) |
| 11 | `20260927000000_visit_photos_bucket` | Bucket `visit-photos` | sí (doc) |
| 12 | `20260928000000_negotiations` | Negociaciones y mensajes | sí (doc) |
| 13 | `20260929000000_latam_country_column` | Tipo `country_code` y columnas de país | sí (doc) |
| 14 | `20261005000000_visit_hardening` | Auditoría inmutable, PINs, funciones `private.*` de Visit | sí (doc) |
| 15 | `20261010000000_contact_requests` | Formulario de contacto | desconocido |
| 16 | `20261012000000_operations_country_hotfix` | Reaplica `operations.country` (repite la 9) | desconocido |
| 17 | `20261015000000_market_listings` | Avisos de mercado (`market_listings`) | desconocido (la tabla existe en producción: hay 300 avisos de Pilar, verificado el 10/12 por la API) |
| 18 | `20261102000000_beta_to_stable` | Resúmenes de documentos y reglas por usuario | desconocido |
| 19 | `20261104000000_operation_sharing` | Compartir operación (miembros e invitaciones) | desconocido |
| 20 | `20261105000000_identity_verification` | Verificación de identidad | desconocido |
| 21 | `20261105000001_identity_storage` | Bucket `identity` | desconocido |
| 22 | `20261105000002_public_api` | Claves de API y webhooks | desconocido |
| 23 | `20261106000000_email_alerts` | Preferencias de alertas por email | desconocido |
| 24 | `20261108000000_funnel_events` | Eventos de embudo | desconocido |
| 25 | `20261129000000_user_comparables` | Comparables cargados por la persona | desconocido |
| 26 | `20261129000001_funnel_plan_events` | Eventos de planes en el embudo | desconocido |
| 27 | `20261202000000_user_guided_journey` | Recorrido guiado | desconocido |
| 28 | `20261202000001_visit_bloqueantes` | Reglas bloqueantes de Visit (precios, contadores, acceso) | desconocido |
| 29 | `20261202000002_visit_photos_requester_read` | Quien pidió la visita puede ver sus fotos | desconocido |
| 30 | `20261202000003_visit_premium_por_nivel` | Precio premium por nivel de partner | desconocido |
| 31 | `20261202000004_visit_partner_perfil` | Validación del perfil del partner | desconocido |
| 32 | `20261203000000_admin_pro` | Panel admin: suspensión, notas, facturación | desconocido |
| 33 | `20261203000000_beta_fundadores` | Beta de fundadores: miembros, invitaciones, nominaciones | desconocido (**mismo timestamp que la 32**: aplicar las dos) |
| 34 | `20261203000001_delete_account_fks` | Claves foráneas para poder borrar una cuenta | desconocido (sin marcador automático) |
| 35 | `20261203000002_table_grants` | Permisos de tablas para `authenticated` | desconocido |
| 36 | `20261204000000_partner_quiz_server` | Examen de partners corregido en el servidor | desconocido |
| 37 | `20261204000001_partner_quiz_guard` | Protección de la capacitación del partner | desconocido |
| 38 | `20261204000002_client_context` | Contexto del cliente por operación | desconocido |
| 39 | `20261207000001_admin_beta_usage` | Uso de la beta para admin | desconocido |
| 40 | `20261208000000_assistant_usage` | Registro de uso del asistente | desconocido |
| 41 | `20261210000000_market_live_requests` | Comparables en vivo: pedidos y cupo diario (entró con #194 el 12/12) | desconocido (correrla es requisito para que funcione #194) |
| 42 | `20261211000000_auditoria_moneda_mxn` | Moneda MXN | desconocido |
| 43 | `20261211000001_auditoria_correcciones` | Correcciones de la auditoría del 11/12 (ofertas, reglas de visitas, permisos) | desconocido |
| 44 | `20261213000000_meli_oauth` | Tokens OAuth de MercadoLibre | desconocido |
| 45 | `20261213000000_visit_coverage_demand` | Demanda por zona para partners | desconocido (al 12/12 estaba pendiente; se entregó un SQL consolidado para correr a mano) |
| 46 | `20261214000000_visit_moneda_por_pais` | Bandas de precio de visitas en ARS/MXN (entró con #229) | desconocido |
| 47 | `20261215000000_partner_onboarding_notices` | Avisos del alta de partners | desconocido |

### Migraciones en PRs abiertos (no están en `altv3`)

| Archivo | PR | Estado |
|---|---|---|
| `20261212000000_property_visit_checklist` | #216 | Sin aplicar. Cuando entre, sumar su marcador a `verificar_migraciones.sql`. |

Hay también un SQL consolidado viejo, `docs/historico/PROD_MIGRACION_NEGOCIACIONES_MERCADO.sql`, que repite la 12 y la 17. No usarlo.

## Cómo debería ser (propuesta para el CTO)

1. Relevar producción con la consulta y dejar este registro completo.
2. Crear un Supabase de **staging** y aplicar todo ahí primero.
3. Adoptar el CLI de Supabase (`supabase db push`) con su tabla de historial, marcando como aplicadas las que ya existen (`supabase migration repair`). Antes: renombrar los tres `20260926_00X` y uno de los dos `20261203000000` al formato de 14 dígitos, porque el CLI los rechaza o los ordena mal.
4. Ninguna migración a producción sin haber pasado por staging y sin el PR ya mergeado (regla 7 de `REGLAS_DE_PUBLICACION.md`).
