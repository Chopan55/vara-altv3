# VARA Beta Fundadores

Beta privada por invitación + postulación de Visit Partners. **Nace apagada** (`beta_settings.enabled = false`): con ella apagada la app se comporta igual que antes.

## Reglas de producto (decididas 2026-12-03)
- Cada miembro ve que tiene 10 invitaciones; **3 se pueden compartir al entrar y las otras 7 se habilitan al activarse** (una acción real, no solo registrarse).
- Link de **un solo uso, no atado al email** (`/beta/<código de 32 hex>`). Se protege con: email verificado, un solo acceso por email normalizado (sin `+alias`, sin puntos en Gmail), 10 intentos fallidos por hora, 5 invitaciones nuevas por hora, vencimiento (14 días, configurable) y señal de dispositivo repetido (3.ª cuenta del mismo navegador queda «en revisión» y no destraba cupos).
- Exigir invitación a cuentas nuevas es un segundo interruptor (`signup_requires_invite`). Las cuentas que ya existían antes de prenderlo **no** se ven afectadas (`gate_starts_at`).
- Los primeros fundadores los elige el admin por email desde `/admin/beta` (la persona ya debe tener cuenta y email confirmado).
- No se cobra nada. Quedan listos `beta_ends_at` y `founder_benefit` para la transición a planes.

## Activación
Cuenta como activado: crear una operación, guardar/analizar una propiedad, completar nombre + provincia (triggers en la base, no se pueden falsificar desde el navegador) . Solo cuenta evidencia verificable en la base: **no hay ninguna función que el navegador pueda llamar para declararse activado** (la revisión de Codex mostró que sería un atajo para conseguir las 7 invitaciones extra). Usar el asistente o dar feedback queda para cuando esas acciones dejen una fila en la base.

## Archivos
- Base: `supabase/migrations/20261203000000_beta_fundadores.sql` y `20261203000001_delete_account_fks.sql` (aditivas; solo agrega triggers en `operations`, `properties`, `profiles`, que nunca rompen el insert original).
- Lógica: `src/lib/beta/rules.ts`, `src/lib/supabase/beta.ts`, `src/hooks/useBetaStatus.ts`.
- Pantallas: `/beta/[code]` (invitado), `/beta/canjear`, `/invitaciones` (Mis invitaciones), `/admin/beta`, `/vara-visit/postular`; `src/components/beta/BetaGateScreen.tsx`.
- Tocados: `AppShell.tsx` (gate + link «Mis invitaciones» solo para miembros), `AuthScreen.tsx` (se quitó el log temporal con `userId` y el aviso «ese mail ya tiene cuenta», que permitía averiguar quién tiene cuenta), `flags/index.ts` (`betaFounders`, rollback con `NEXT_PUBLIC_FLAGS_OFF=betaFounders`), `tests/db/harness.ts` (`auth.users.created_at`).

## Seguridad
- Ninguna tabla se escribe directo: todo por funciones `SECURITY DEFINER` con `search_path = public` que validan `auth.uid()`, estado y cupos adentro. Funciones de admin: `forbidden` si no es ADMIN. `anon` solo puede `beta_public_status` y `beta_invite_preview`.
- Eventos y auditoría sin mails, teléfonos ni códigos. El admin ve mails enmascarados.
- `/beta/*` no se indexa y no manda referrer. El código viaja en el link (inevitable) pero no en las URL de login ni del callback: se guarda en el navegador y, si el mail se abre en otro dispositivo, se puede pegar en `/beta/canjear`.
- Borrar la cuenta del invitado no borra la invitación ni al invitador (`ON DELETE SET NULL`).

## VARA Visit (variante separada)
`visit_partner_applications` (APPLICANT, IN_REVIEW, APPROVED, REJECTED, SUSPENDED) + `visit_partner_nominations` (código de un solo uso, solo admin o partners ACTIVE, máx. 3 abiertos). **Una invitación o postulación nunca crea un `visit_partners` ni cambia el rol**; «APPROVED» solo autoriza a seguir con identidad, capacitación y visitas supervisadas (proceso manual existente). Reputación por visitas completadas y reportes: queda para una etapa posterior (ya existen `visit_reports` y `reviews`).

## Métricas (`beta_events`)
`invite_created`, `invite_shared`, `invite_accepted`, `user_registered`, `user_activated`, `first_property_analyzed`, `first_operation_created`, `invite_rejected`, `invite_expired`, `invite_reused`, `abuse_reported`, `abuse_flagged`, `partner_applied`, `plan_converted` (reservado).

## Cómo probarlo
1. Tests: `npx vitest run tests/betaFundadores.test.ts tests/db/betaFundadores.test.ts` (la parte de base corre en PGlite, en memoria, con usuarios sintéticos).
2. Todo: `npm run typecheck && npm run lint && npm test`.
3. Manual (solo en un proyecto Supabase de prueba, nunca en producción): aplicar la migración, entrar como ADMIN a `/admin/beta`, activar la beta, agregar un fundador, entrar como fundador a `/invitaciones`, generar una invitación, abrir `/beta/<código>` en otro navegador, registrarse, confirmar el email y verificar que `/beta/canjear` lo deja adentro.

## Pendientes y límites conocidos
- **Registro con teléfono + código (como Instinct): no implementado.** Requiere contratar SMS y cambiar la configuración de Supabase Auth.
- **Exigir invitación en el registro es un bloqueo de producto, no de servidor**: la pantalla de «beta privada» tapa la app a cuentas nuevas sin invitación, pero Supabase Auth sigue permitiendo crear la cuenta. Bloquearlo de verdad requiere un *auth hook* (before user created) o desactivar signups en Supabase (cambio de configuración de producción).
- **Eliminación de cuenta: construida, sin desplegar** (`POST /api/cuenta/eliminar`, tarjeta en `/configuracion`). Exige sesión, email escrito y contraseña actual; solo cuentas CLIENT (admin y partners se dan de baja con una persona); borra Auth (cascada de tablas) y luego los archivos de los 4 buckets. **Necesita `SUPABASE_SECRET_KEY` en el servidor de producción** (clave con acceso total a la base: agregarla es un cambio de variables de entorno que requiere aprobación de Pancho); sin ella responde 503 y no borra nada. La exportación de datos sigue sin existir. Va con una segunda migración (`20261203000001_delete_account_fks.sql`): tres columnas `reviewed_by` trababan el borrado de un usuario que hubiera revisado algo; pasan a `ON DELETE SET NULL`. **Si falla la limpieza de archivos** (la respuesta dice `pending` y queda un log `account.storage_cleanup_pending`), no hay reintento automático: quedan archivos huérfanos que hay que borrar a mano desde el panel de Storage de Supabase (carpetas `<uid>/` de usuarios que ya no existen).
- **No existe política de privacidad.** Hay que redactarla con revisión legal (Ley 25.326) antes de abrir la beta a desconocidos.
- Rate limit por IP de invitado anónimo (vista previa del link): el código es de 128 bits, pero no hay límite por IP en la base; se puede sumar en el borde (Vercel Firewall).
- Usar el asistente o dar feedback todavía no activa a nadie (no dejan una fila verificable). Tampoco hay test de concurrencia real (dos canjes simultáneos): el canje usa `FOR UPDATE` y unicidad, pero PGlite corre una sola conexión y no lo prueba.
- Cancelar una invitación ya compartida no devuelve el cupo (una nunca compartida sí). Al llegar `beta_ends_at` la beta deja de crear, mostrar y canjear invitaciones.

## Checklist para aprobar el deploy
- [ ] Revisar y aprobar la migración; correrla primero en un Supabase de prueba.
- [ ] Respaldo/punto de restauración de la base de producción antes de correrla.
- [ ] Aplicar la migración en producción **antes** del deploy de la app (sin ella las pantallas muestran «todavía no está abierta» y no rompen nada).
- [ ] Deploy con la beta apagada; verificar login, análisis, operaciones, asistente y VARA Visit.
- [ ] Marcar a Pancho como fundador desde `/admin/beta` y probar el circuito completo con dos cuentas de prueba.
- [ ] Definir la política de privacidad antes de invitar a desconocidos; decidir si se agrega `SUPABASE_SECRET_KEY` en Vercel para activar la eliminación automática (hasta entonces el formulario de contacto es la vía).
- [ ] Decidir la fecha de fin de beta (`beta_ends_at`) y el texto de comunicación previo al cobro.
- [ ] Recién entonces encender «Beta activada» y, si se quiere, «Cuentas nuevas solo con invitación».

## Prueba en un Supabase real (2026-12-03, proyecto `vara-prueba`, no producción)
- Se aplicaron las 3 migraciones nuevas (`20261203000000`, `…01`, `…02`) sobre las 24 anteriores en un proyecto vacío: sin errores.
- Probado con cuentas inventadas y la app local: panel admin (activar beta, agregar fundador), «Mis invitaciones» (generar, copiar), pantalla «Te invitaron a probar VARA» sin sesión, canje al entrar (invitación pasa a aceptada y se registran los eventos), y eliminación de cuenta (usuario, perfil y archivos de Storage borrados).
- Hallazgos: (1) los proyectos Supabase nuevos no dan permisos automáticos sobre tablas → migración `20261203000002_table_grants.sql`; antes de correrla en producción comparar los permisos reales (consulta en el encabezado del archivo). (2) `service_role` no tiene `usage` sobre el esquema `private`, por lo que escribir `profiles` con la clave secreta falla cuando un trigger lo usa; la app no lo hace (la eliminación usa la API de Auth).
- Sin probar: carreras de canje simultáneo, registro nuevo con confirmación por mail, vista del fundador tras la aceptación.
