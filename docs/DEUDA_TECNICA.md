# Deuda técnica y riesgos, priorizados

Relevado el 12/12/2026 sobre `altv3` @ `ba3cd1e`. Base de calidad hoy: **typecheck limpio, lint con 0 avisos, 2.203 tests en verde (3 omitidos)**, CI en cada push.

Prioridad: **P0** = riesgo de seguridad o de datos, hacer ya. **P1** = frena el producto o el equipo, primer mes. **P2** = mejora importante, trimestre. **P3** = prolijidad.

| # | Prio | Tema | Qué pasa | Qué hacer | Esfuerzo |
|---|---|---|---|---|---|
| 1 | P0 | Next.js con vulnerabilidad crítica | `next@16.3.5` tiene avisos críticos (RCE en `next/og` y en Image Optimization, entre otros) según `npm audit`. VARA usa `next/og` (`src/app/opengraph-image.tsx`). | Subir a 16.5.x (PR "Seguridad: actualizar Next.js" abierto en borrador). | S |
| 2 | P0 | Previews escriben en la base de producción | En Vercel las claves de Supabase están cargadas para Production **y** Preview. | Crear Supabase de staging y separar las variables de Preview (plan en `historico/VARA_STAGING_PLAN.md`). | M |
| 3 | P0 | Sin protección de rama | `altv3` (la que publica) no tiene protección: cualquiera con push publica a producción. | Proteger `altv3`: PR obligatorio, CI verde obligatoria, sin force-push. | S |
| 4 | P0 | Rama por defecto equivocada | El repo abre en `master`, 445 commits atrás y con 11 commits propios de octubre. PRs #82 y #202 apuntan a `master` por error. | Cambiar la rama por defecto a `altv3` y archivar `master` con tag. | S |
| 5 | P0 | Repo público | El código es público. No hay claves reales en el árbol actual (revisado), pero se expone todo el producto. | Decidir si pasa a privado (requiere revisar el plan de Vercel/GitHub). | S |
| 6 | P1 | Migraciones a mano | Se corren pegando SQL en el editor de Supabase. No hay registro de cuáles están aplicadas; hay dos archivos con el mismo timestamp (`20261203000000_*`) y tres con nombre fuera de formato (`20260926_00X_*`). | Usar `supabase/verificar_migraciones.sql` para relevar, después adoptar el CLI de Supabase con historial (`supabase_migrations.schema_migrations`). Ver `MIGRACIONES.md`. | M |
| 7 | P1 | Comparables vacíos en producción | El análisis de un aviso real casi nunca tiene comparables. El arreglo (#194) se mergeó el 12/12, pero necesita su migración y sus variables. | Correr `20261210…` y cargar `CRON_SECRET`, `MARKET_CRON_ENABLED`, `MARKET_LIVE_ENABLED`, `MARKET_LIVE_DAILY_CAP`. | M |
| 8 | P1 | Backups no verificados | No está documentado el plan de Supabase ni si hay copias o PITR; Storage no entra en el backup de la base. | Confirmar plan, hacer una restauración de prueba en staging, documentar RPO/RTO. | S |
| 9 | P1 | Sin error tracking ni alertas | Solo `/api/health` y logs de Vercel. | Sentry (o similar) + monitor de disponibilidad sobre `/api/health`. | S |
| 10 | P1 | 3 motores de riesgo | Operación, aviso y fichas de chat no se hablan; la tabla `operation_risks` no se usa. | Unificar en un motor de reglas (diseño VARA Brain línea 1). | L |
| 11 | P1 | CI y bridge de agentes viejos | `ci.yml` dice que `master` es producción; el workflow `vara-agent.yml` trabaja sobre la rama `integracion`, 449 commits atrás, y `agent/CURRENT_STATE.json` describe octubre. | Corregir comentarios de CI (hecho en el PR de limpieza) y apagar o archivar el bridge. | S |
| 12 | P1 | 208 ramas | 117 ya están 100 % en `altv3`, ~45 se mergearon por squash y quedaron vivas. | Archivar con tag y borrar según `RAMAS_Y_PRS.md` (requiere OK del dueño). | S |
| 13 | P1 | PRs apilados y abiertos | Unos 25 PRs abiertos y cadenas largas (SEO #218→#223, Visit #229→#231). | Mergear cadenas en orden (duplicados ya cerrados). | S |
| 14 | P2 | Estado en el navegador | Memoria del asistente, operaciones de invitado, candidatos y preferencias viven en `localStorage`. No hay multi-dispositivo ni datos para producto. | Migrar lo que importa a la base con consentimiento. | L |
| 15 | P2 | CSP solo avisa | La política de contenido no bloquea; usa `'unsafe-inline'`. | Pasar a modo que bloquea con nonces. | M |
| 16 | P2 | Topes por instancia | Los límites por IP/usuario son en memoria de cada función serverless: frenan, no garantizan. | Mover a Redis/Upstash o a la base. | M |
| 17 | P2 | Sesión repetida en el cliente | `/dashboard` hacía 16 llamadas a `/auth/v1/user` encadenadas (auditoría 07/12). PR #174 lo arregla, en borrador. | Revisar y mergear #174. | S |
| 18 | P2 | Un solo proveedor de IA | Todo pasa por OpenAI directo, sin capa propia. | Puerta de modelos propia (diseño VARA Brain). | M |
| 19 | P2 | Cobro de visitas manual | No hay pasarela; el 5 % de VARA y el 95 % al partner se liquidan a mano. | Integrar Mercado Pago (AR) y un PSP en MX. | L |
| 20 | P3 | Estilos sueltos | Miles de clases `slate-*` sueltas frente a los tokens de marca "Medida". | Migración gradual a tokens (tandas como #184). | M |
| 21 | P3 | Archivos sin uso | Detectados con `knip`: `LlavecitaMascot.tsx` y `data/regulations/index.ts` (borrados en el PR de limpieza); `HeroInteractive.tsx` y `HeroPicker.tsx` (se dejaron porque hay trabajo abierto en la portada). | Borrar los dos de la portada cuando cierre ese trabajo. | S |
| 22 | P3 | Nombre del paquete | `package.json` se llama `plataforma-real-state`. | Renombrar a `vara` en un PR aparte. | S |

## Lo que está bien (para no romperlo)

- Lógica de negocio en funciones puras con tests (análisis, precios de visitas, sesión de visita, costos).
- Reglas críticas duplicadas en la base (triggers y RLS), no solo en la UI.
- Entradas no confiables (contexto de pantalla, documentos) tratadas como dato; tope de tamaño antes de parsear.
- Claves solo en el servidor; la voz usa secretos efímeros.
- Montos y normas fuera de las pantallas (`src/data/regulations`, `src/types/varaVisit.ts`).
