# Arquitectura actual de VARA

Estado real al **12/12/2026**, verificado sobre `altv3` @ `ba3cd1e` (lo mismo que está en producción según Vercel). Reemplaza a `historico/VARA_PRODUCTION_ARCHITECTURE.md` (15/10/2026), que todavía decía que producción salía de `master`.

## 1. Mapa

```
Navegador ──HTTPS──▶ itsvara.com (Cloudflare DNS → Vercel)
                         │
                         ▼
          Vercel, proyecto `vara-ar` (plan Hobby, región iad1)
          Next.js 16: 87 páginas + 30 rutas /api + proxy.ts (sesión)
          Crons (vercel.json): barrido de mercado 09:00 UTC, resumen de alertas 13:00, keepalive 06:00
             │            │             │              │
             ▼            ▼             ▼              ▼
         Supabase      OpenAI       Bright Data     MercadoLibre API
     Postgres + RLS   chat, voz,    barrido de      lectura de un
     Auth (email)     documentos,   Zonaprop →      aviso por link
     Storage privado  imágenes      market_listings (/api/comparables)
                      Google Gemini/Veo: clips de video (/api/tour-clip)

GitHub Chopan55/vara-altv3 ──merge a altv3──▶ Vercel publica producción
                           └─ cualquier rama ─▶ preview de Vercel + CI (GitHub Actions)
```

## 2. Componentes

| Componente | Dónde | Notas |
|---|---|---|
| Web y API | `src/app` | App Router. Las páginas públicas (portada, guías, `/vara-visit`, `/partner/entrar`) y la app con sesión (`/dashboard`, `/operacion/[id]`, `/mis-visitas`, `/partner`, `/admin`) viven en el mismo proyecto. |
| Sesión | `src/proxy.ts` | En Next 16 `middleware.ts` pasó a `proxy.ts`. Refresca el token de Supabase en cada request. Acceso por rol en `src/lib/auth/routeAccess.ts`. |
| Encabezados de seguridad | `next.config.js` | X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy y CSP en modo **solo avisar** (no bloquea todavía). |
| Motor del análisis | `src/lib/analysis` | Código puro. `run.ts` es el único que arma un `PropertyAnalysis` por etapas (propiedad → primera lectura → comparables → completo). Corre en el navegador y pide al servidor solo mercado e IA. |
| Asistente (chat) | `src/app/api/chat`, `src/lib/assistant`, `src/lib/ai` | OpenAI `gpt-5.4-mini` por defecto (`OPENAI_CHAT_MODEL`), respaldo `gpt-6-luna`. Inyecta fichas de `src/data/knowledge*` por búsqueda de palabras. Solo emails de `AI_ALLOWED_EMAILS`, con topes. |
| Asistente (voz) | `src/app/api/assistant/realtime`, `src/lib/assistant/realtime*` | WebRTC directo navegador↔OpenAI con secreto efímero de 60 s; modelo `gpt-realtime-2.1`. La voz **no** recibe las fichas de conocimiento (ver PR #207). |
| Lector de documentos | `src/app/api/documents/read` | Extrae texto en el servidor (`unpdf`), oculta datos personales, cita por página. Reemplazó a `/api/doc-intelligence` (hoy responde 410). |
| VARA Visit y Partner | `src/lib/varaVisit`, `src/lib/supabase/visits*.ts`, `src/app/vara-visit`, `src/app/mis-visitas`, `src/app/partner`, `src/app/admin/visitas` | Reglas puras (PIN, check-in, precios) en `lib/varaVisit`; persistencia y RPC en `lib/supabase`. Las reglas críticas (precio, estados, quién ve qué) también están en la base con triggers. |
| Comparables y mercado | `src/lib/analysis/market`, `src/app/api/v3/market*`, `src/app/api/comparables`, `src/lib/meli` | Tabla `market_listings` (solo la escribe y lee el servidor). Barrido de Bright Data con topes y apagado salvo flags. |
| Riesgos | `src/lib/risks/engine.ts` (operación, 7 reglas), `src/lib/analysis/risks.ts` (aviso, 6 reglas), fichas `src/data/knowledge/riskAr.ts`/`riskMx.ts` (116, solo texto para el chat) | Tres mundos separados; la tabla `operation_risks` existe pero el código no la usa. Ver deuda. |
| Jurisdicciones | `src/lib/jurisdiction`, `src/data/regulations`, `src/lib/analysis/costProviders` | AR (24 jurisdicciones) y MX (10 estados); CL y CO solo esqueleto. Los montos no se escriben en pantallas: salen de acá. |
| Feature flags | `src/lib/flags/index.ts` | `NEXT_PUBLIC_FLAGS` enciende, `NEXT_PUBLIC_FLAGS_OFF` apaga (rollback sin deploy de código, pero sí requiere redeploy por ser variable pública). |
| Admin | `src/app/admin` | Cuentas, beta, embudo, facturación manual, identidad, indicadores, mensajes, visitas. Entrada propia `/admin/entrar`. |
| API pública | `src/app/api/v1/operations` | Por clave de API (`api_keys`), detrás de flag. |
| Observabilidad | `/api/health`, `src/lib/observability` | Sin error tracking externo ni alertas. |

## 3. Entornos

| Entorno | Vercel | Supabase | Estado |
|---|---|---|---|
| Producción | `vara-ar`, rama `altv3`, dominio itsvara.com | proyecto de producción | Activo. |
| Preview | un deploy por rama/PR en `vara-ar` | **el mismo de producción**: `NEXT_PUBLIC_SUPABASE_URL` y la clave anónima están cargadas para Production y Preview a la vez | Riesgo: probar un preview escribe en la base real. El staging del plan de octubre no se terminó. |
| Local | `npm run dev` | el que pongas en `.env.local` | Usar uno de prueba. |
| Proyecto viejo | `vara-altv3` en Vercel | — | Sigue existiendo (deploys bloqueados). Candidato a borrar. |

`VARA_ENV` / `VERCEL_ENV` etiquetan eventos (`src/lib/config/env.ts`) para que las métricas usen solo producción.

## 4. Despliegue

`rama nueva desde altv3` → push → CI (tipos, lint, tests, build) + preview de Vercel → PR → OK del dueño → merge a `altv3` → Vercel publica producción. Reglas completas: `REGLAS_DE_PUBLICACION.md`.

Lo que todavía no impide un error: `altv3` no tiene protección de rama (verificado por la API de GitHub el 12/12: `protected: false`), y la rama por defecto del repo es `master`, que está 445 commits atrás.

## 5. Datos

- Esquema: `supabase/migrations` (43 archivos). Registro y estado en `MIGRACIONES.md`.
- RLS en todas las tablas públicas de las migraciones; funciones sensibles en el esquema `private` y RPC con `security definer`.
- Buckets privados: `property-photos`, `documents`, `visit-photos`, y `identity`.
- Mucho estado de la persona vive todavía en el navegador (`localStorage`): operaciones de invitado, candidatos, memoria del asistente, preferencias. Es una decisión de producto (VARA se usa sin cuenta), pero limita el multi-dispositivo y el análisis de uso.

## 6. Dependencias externas y qué pasa si fallan

| Si falla | Efecto |
|---|---|
| Vercel | Se cae todo. |
| Supabase | Sin login ni datos guardados; el análisis básico sigue en el navegador. `/api/health` devuelve 503. |
| OpenAI | Sin chat, voz ni lectura de documentos; el análisis determinístico sigue. |
| Bright Data | No entran avisos nuevos; los guardados siguen. Hoy la base de comparables está casi vacía igual (ver deuda). |
| MercadoLibre | No se puede leer un aviso de MeLi por link. |
