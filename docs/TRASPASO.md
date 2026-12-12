# Checklist de traspaso a un CTO

Para cuando entra una persona técnica nueva (o cuando un inversor pide diligencia). Estado al **12/12/2026**. Hoy **todas las cuentas dependen de una sola persona** (el fundador): ese es el primer riesgo a cerrar.

Regla de oro: los accesos se dan **invitando a la persona con su propio usuario**, nunca pasando contraseñas ni claves por chat o mail. Las claves se rotan después de cualquier traspaso.

## 1. Accesos y cuentas

| Servicio | Qué hay | Dueño hoy | Qué hacer | Hecho |
|---|---|---|---|---|
| GitHub | Repo `Chopan55/vara-altv3` (cuenta personal, **público**) | Fundador | Crear una organización de GitHub de la empresa y **transferir el repo** (Settings → Transfer). Sumar al CTO como admin. Decidir si pasa a privado. Cambiar rama por defecto a `altv3` y protegerla. | ☐ |
| Vercel | Equipo `chopan55` (plan Hobby): proyectos `vara-ar` (producción) y `vara-altv3` (viejo). En el mismo equipo hay proyectos que no son de VARA. | Fundador | Pasar a un equipo de la empresa en plan **Pro** (Hobby no admite uso comercial ni varios miembros). Transferir `vara-ar`. Invitar al CTO. | ☐ |
| Supabase | Proyecto de producción (Postgres, Auth, Storage). No hay staging. | Fundador | Crear organización de la empresa, transferir el proyecto, invitar al CTO. Confirmar plan y backups. Crear proyecto de staging. | ☐ |
| Dominio itsvara.com | DNS en Cloudflare (A a Vercel, `www` CNAME). El registro (renovación) es en un registrador externo, **no** en Vercel. | Fundador | Confirmar registrador y fecha de vencimiento; activar renovación automática; pasar el dominio a una cuenta de la empresa; sumar al CTO en Cloudflare. | ☐ |
| OpenAI | Clave `OPENAI_API_KEY` (chat, voz, documentos, imágenes) | Fundador | Organización de OpenAI de la empresa, límites de gasto, clave nueva por entorno. | ☐ |
| Google (Gemini/Veo) | `GEMINI_API_KEY` (clips de video) | Fundador | Proyecto de Google Cloud de la empresa, clave nueva. | ☐ |
| Bright Data | `BRIGHTDATA_API_KEY` (barrido de Zonaprop) | Fundador | Cuenta de la empresa, topes de gasto. Revisión legal de términos de Zonaprop antes de escalar. | ☐ |
| MercadoLibre Developers | App con `MELI_CLIENT_ID` / `MELI_CLIENT_SECRET` | Fundador | Transferir la app o crear una de la empresa. | ☐ |
| Resend (mails) | No configurado (`RESEND_API_KEY` falta) | — | Crear con el dominio de la empresa cuando se prendan alertas. | ☐ |
| Cloudflare | DNS de itsvara.com | Fundador | Cuenta de la empresa, CTO como admin. | ☐ |

### Variables cargadas en Vercel

Leído de Vercel (`vara-ar`) el 12/12/2026, **solo nombres**:

- Production y Preview: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `OPENAI_API_KEY`, `MELI_CLIENT_ID`, `MELI_CLIENT_SECRET`, `GEMINI_API_KEY`, `VARA_AI_ALLOWED_EMAILS`.
- Solo Production: `SUPABASE_SERVICE_ROLE_KEY`, `BRIGHTDATA_API_KEY`, `VARA_BRIGHTDATA_LIVE_ENABLED`.
- **Faltan** para que funcionen partes ya escritas: `CRON_SECRET` y `MARKET_CRON_ENABLED` (barrido diario), `RESEND_API_KEY`, `ALERTS_EMAIL_ENABLED`, `ALERTS_FROM_EMAIL` (alertas por mail), y las de #194 cuando se mergee.
- **Riesgo**: Preview usa la misma base que producción (mismas variables de Supabase).

## 2. Propiedad del código y licencias

| Punto | Estado | Qué hacer | Hecho |
|---|---|---|---|
| Titularidad del código | Escrito por el fundador con asistentes de IA (Claude, ChatGPT/Codex). Hay commits a nombre de `chopan55`, `Chopan55` y `FAH`. | Cesión de derechos del fundador a la sociedad (abogado). Si colaboró alguien más, cesión de esa persona también. | ☐ |
| Licencia del repo | No hay archivo `LICENSE`. Repo público. | Si queda privado: agregar aviso "propietario, todos los derechos reservados". Si queda público sin licencia, nadie tiene permiso de uso, pero el código queda visible. | ☐ |
| Licencias de dependencias | Producción (`npm`, 39 paquetes más el propio): MIT 25, Apache-2.0 6, ISC 4, BSD-3 1, 0BSD 1, CC-BY-4.0 1 (`caniuse-lite`, datos), LGPL-3.0 1 (`@img/sharp-libvips`, binario que usa Next para imágenes, enlace dinámico). **Ninguna GPL/AGPL.** | Sin acción; revisar al sumar dependencias. Comando: `npx license-checker-rseidelsohn --production --summary`. | ☐ |
| Contenido de terceros | Avisos de Zonaprop barridos (Bright Data), datos de MercadoLibre, fuentes normativas. | Revisión legal de términos de uso antes de escalar el barrido. | ☐ |
| Marca y logos | Sistema "Medida" (logos en `public/`). | Registrar la marca VARA (INPI AR / IMPI MX). | ☐ |

## 3. Revisión rápida de seguridad (12/12/2026)

| Punto | Resultado | Acción |
|---|---|---|
| Claves en el repo | Revisado el árbol actual con patrones de OpenAI, Supabase (JWT), AWS, GitHub, Resend y Google: **solo claves falsas en tests**. `.env*` está en `.gitignore`. No se revisó todo el historial de git (clon superficial). | Correr `gitleaks detect` sobre el historial completo una vez. |
| Dependencias | `npm audit --omit=dev`: **1 crítica** (Next.js 16.3.5: RCE en `next/og` e Image Optimization, entre otras) y 2 altas (`sharp`, `source-map-js`). | PR "Seguridad: actualizar Next.js" (en borrador). |
| Encabezados HTTP | En producción desde #195: X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, CSP en modo solo avisar. | Pasar la CSP a modo que bloquea. |
| Endpoints públicos sin sesión | `/api/health` (sin secretos), `/api/v3/market` (con tope por IP, sin coordenadas), `/api/alerts/unsubscribe` (por token UUID), `/api/doc-intelligence` (retirado, responde 410). Barridos y crons piden secreto. `/api/meli/diagnostico` pasó a solo admin (#195). Las demás rutas piden sesión y, las de IA, email autorizado. | Mover los topes a un almacén compartido (hoy son por instancia). |
| RLS | Todas las tablas públicas creadas en las migraciones tienen RLS; `market_listings` sin política pública (solo servidor). No se pudo verificar la base real. | Correr el asesor de seguridad de Supabase (Advisors → Security) y `verificar_migraciones.sql`. |
| Clave de servicio de Supabase | Solo en el servidor (`SUPABASE_SERVICE_ROLE_KEY`, Production). | Rotarla en el traspaso. |
| Protección de rama | `altv3` sin protección. | Activar. |
| Backups | No verificados. | Confirmar y probar una restauración. |
| 2FA | No verificado. | Exigir 2FA en GitHub, Vercel, Supabase, Cloudflare, OpenAI y el registrador. | 

## 4. Después del traspaso

- [ ] Rotar todas las claves (Supabase servicio, OpenAI, Gemini, Bright Data, MeLi) y cargar las nuevas en Vercel.
- [ ] Sacar los accesos personales que ya no correspondan.
- [ ] Dejar escrito quién es el segundo administrador de cada cuenta.
