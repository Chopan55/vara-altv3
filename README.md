# VARA

Plataforma web para comprar, vender y visitar propiedades sin depender de una inmobiliaria, en Argentina y México. Analiza un aviso (precio, comparables, costos, riesgos), acompaña la operación paso a paso con un asistente de IA (chat y voz) y ofrece **VARA Visit**: visitas presenciales hechas por un *Visit Partner* verificado que deja un reporte.

- Producción: **https://itsvara.com** (Vercel, proyecto `vara-ar`).
- Rama de producción: **`altv3`**. Cada merge a `altv3` publica solo. La rama por defecto del repo (`master`) está desactualizada (ver [docs/RAMAS_Y_PRS.md](docs/RAMAS_Y_PRS.md)).
- Reglas para publicar: [docs/REGLAS_DE_PUBLICACION.md](docs/REGLAS_DE_PUBLICACION.md). En corto: PR chico desde una rama basada en `altv3`, preview, OK del dueño, merge. Nunca `vercel --prod`.

## Stack

| Capa | Tecnología |
|---|---|
| Web y API | Next.js 16 (App Router, `src/proxy.ts` en lugar de middleware), React 19, TypeScript 5.5, Tailwind 4 |
| Base, login y archivos | Supabase (Postgres con RLS, Auth por email, Storage privado) |
| IA | OpenAI (chat, voz en tiempo real, lectura de documentos), Google Gemini/Veo (clips de video) |
| Datos de mercado | Bright Data (barrido de Zonaprop), API de MercadoLibre (lectura de un aviso por link) |
| Hosting y cron | Vercel (plan Hobby, región iad1). Crons en `vercel.json` |
| Tests | Vitest (~2.200 tests), PGlite para probar SQL en memoria |
| CI | GitHub Actions: tipos, lint, tests y build en cada push (`.github/workflows/ci.yml`) |

## Correr en local

Requisitos: Node 22 o superior (la CI usa 22; producción, 24) y npm 10.

```bash
npm ci
cp .env.example .env.local   # completar con un Supabase de prueba, nunca el de producción
npm run dev                  # http://localhost:3000
```

Sin variables de Supabase la app arranca igual: el análisis corre en el navegador y lo que no tiene base queda en `localStorage`. Sin `OPENAI_API_KEY` y sin tu email en `AI_ALLOWED_EMAILS`, las funciones de IA quedan apagadas.

Para la base: crear un proyecto de Supabase de prueba y aplicar `supabase/migrations/` en orden (ver [docs/MIGRACIONES.md](docs/MIGRACIONES.md)).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, falla con cualquier aviso |
| `npm test` | Todos los tests (Vitest), ~35 s |
| `npm run build` | Build de producción |
| `npm run eval:assistant` | Evals del asistente contra el modelo real (gasta crédito de OpenAI) |

## Variables de entorno (solo nombres)

Los valores viven en Vercel → `vara-ar` → Settings → Environment Variables. Nunca en el repo ni en el chat.

| Para qué | Variables |
|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (o `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), `SUPABASE_SERVICE_ROLE_KEY` (o `SUPABASE_SECRET_KEY`), solo servidor |
| IA | `OPENAI_API_KEY`, `AI_ALLOWED_EMAILS` (producción la tiene con el nombre viejo `VARA_AI_ALLOWED_EMAILS`), `OPENAI_CHAT_MODEL`, `OPENAI_CHAT_FALLBACK_MODEL`, `OPENAI_DOC_MODEL`, `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE`, `GEMINI_API_KEY`, `CLIP_MODEL` |
| Mercado | `BRIGHTDATA_API_KEY`, `VARA_BRIGHTDATA_LIVE_ENABLED`, `VARA_BRIGHTDATA_GLOBAL_DAILY_LIMIT`, `BRIGHTDATA_MONTHLY_GLOBAL_LIMIT`, `MARKET_SWEEP_SECRET`, `MARKET_CRON_ENABLED`, `MELI_CLIENT_ID`, `MELI_CLIENT_SECRET` |
| Cron y mails | `CRON_SECRET`, `RESEND_API_KEY`, `ALERTS_EMAIL_ENABLED`, `ALERTS_FROM_EMAIL` |
| Entorno y flags | `VARA_ENV`, `NEXT_PUBLIC_VARA_ENV`, `APP_BASE_URL`, `NEXT_PUBLIC_FLAGS`, `NEXT_PUBLIC_FLAGS_OFF`, `NEXT_PUBLIC_ARS_PER_MXN` |

Qué está cargado hoy en producción y qué falta: [docs/TRASPASO.md](docs/TRASPASO.md#variables-cargadas-en-vercel).

## Mapa de carpetas

```
src/
  app/            páginas (87) y API (src/app/api, 30 rutas)
  components/     UI por dominio (home, dashboard, visit, partner, assistant, ui…)
  lib/            lógica: analysis (motor del análisis), assistant y ai (chat/voz),
                  varaVisit (visitas), supabase (acceso a datos), risks, jurisdiction (AR/MX),
                  market y meli (comparables), flags, config
  data/           conocimiento del asistente (knowledge*), regulaciones y costos por provincia/estado
  proxy.ts        refresca la sesión de Supabase en cada request (Next 16)
supabase/
  migrations/     esquema completo, en orden
  seed/           datos de ejemplo de Visit Partners (solo para pruebas)
tests/            Vitest (unidad, rutas, SQL con PGlite); tests/e2e/ son scripts manuales
docs/             documentación vigente; docs/historico/ guarda informes viejos
tools/vara-agent/ bridge de agentes (OpenAI + Claude Code) por GitHub Actions; hoy en desuso
agent/            contexto que usa ese bridge (desactualizado)
evidencia/        capturas de auditorías de diseño
public/           imágenes, videos y logos
```

## Documentación

Empezá por [docs/README.md](docs/README.md). Lo esencial:

1. [Arquitectura](docs/ARQUITECTURA.md) · 2. [Flujos principales](docs/FLUJOS.md) · 3. [Deuda técnica priorizada](docs/DEUDA_TECNICA.md) · 4. [Migraciones](docs/MIGRACIONES.md) · 5. [Ramas y PRs](docs/RAMAS_Y_PRS.md) · 6. [Traspaso y seguridad](docs/TRASPASO.md) · 7. [Primera semana del CTO](docs/PRIMERA_SEMANA_CTO.md)

## Propiedad y licencia

Código propietario de VARA. El repo hoy es **público** en GitHub y no tiene archivo de licencia: eso es una decisión pendiente del dueño (ver [docs/TRASPASO.md](docs/TRASPASO.md)).
