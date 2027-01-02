# Flujos principales

Cómo funciona cada parte de punta a punta, con los archivos donde mirar. Verificado sobre `altv3` @ `ba3cd1e` (12/12/2026). Lo marcado como **inferido** no se probó en producción.

## 1. Análisis de un aviso

Entrada: `/analizar` (pegar link o cargar a mano) o la tarjeta de la portada.

1. **Leer el aviso**: `POST /api/scrape-property` intenta JSON-LD, Jina Reader y, si hace falta, OpenAI. Bloquea SSRF (solo hosts públicos). Zonaprop suele bloquear por Cloudflare: la app lo detecta y ofrece pegar el texto (`src/lib/scrape/parseText.ts`). Para MercadoLibre, `POST /api/comparables` usa la API oficial `/items/{id}` (la búsqueda de MeLi está cerrada, medido).
2. **Orquestar**: `src/lib/analysis/run.ts` arma el `PropertyAnalysis` por etapas y avisa a la pantalla en cada una (propiedad, primera lectura, comparables, completo). Es el único lugar que lo construye; la UI, el NBA y la IA solo lo leen.
3. **Comparables**: `GET /api/v3/market` (zona) y `POST /api/v3/market/nearby` (radio). Ver flujo 4.
4. **Costos**: `src/lib/analysis/cost.ts` + `costProviders/ar.ts|mx.ts` + `src/data/regulations` (por provincia/estado).
5. **Riesgos del aviso**: `src/lib/analysis/risks.ts`, cada riesgo cita lo medido.
6. **Explicación con IA** (opcional, solo emails autorizados): `/api/v3/explain`; descarta la respuesta si nombra números que el análisis no tiene.
7. **Guardar**: con sesión, en `properties` / `operations` (Supabase); sin sesión, en `localStorage` (`src/lib/userProperties.ts`, `candidates/store.ts`).

Tests: `tests/analysis/*`, `tests/routesSmoke.test.ts`.

## 2. Asistente: chat y voz

**Chat** (`POST /api/chat`, `src/lib/assistant/chatStream.ts`):
1. Verifica sesión y que el email esté en `AI_ALLOWED_EMAILS` (`src/lib/ai/allowlist.ts`); topes por usuario y globales; tope de tamaño del cuerpo antes de parsear.
2. Arma el contexto: operación verificada de la persona (`src/lib/assistant/operationContext.ts`), contexto de pantalla (tratado siempre como dato no confiable, `untrusted.ts`), costos y fichas de conocimiento que matchean la pregunta (`findKnowledge` en `src/data/knowledge.ts`: búsqueda por palabras, máx. 4 fichas).
3. Llama a OpenAI (`gpt-5.4-mini`, respaldo `gpt-6-luna`) y transmite la respuesta. Registra uso en `assistant_usage` (`log_assistant_use`).

**Memoria**: `src/lib/assistant/memory.ts` guarda recuerdos **solo en el navegador**, por cuenta, filtrando claves y números largos. No hay memoria en la base.

**Voz** (`POST /api/assistant/realtime`): entrega un secreto efímero (60 s) y el navegador abre WebRTC directo con OpenAI. Modelo, voz e instrucciones los define el servidor (`buildRealtimeSession`). Comparte con el chat la operación y los costos, **no** las fichas de conocimiento.

**Evals**: 34 casos deterministas en CI (`tests/assistantEvals*.test.ts`) + `npm run eval:assistant` contra el modelo real. Resultado último en `docs/evals/ultimo-resultado.md`.

## 3. VARA Visit y Visit Partner

Estados de una visita (`vara_visit_status`): `REQUESTED → SEARCHING_PARTNER → ASSIGNED → CONFIRMED → PARTNER_EN_ROUTE → ARRIVED → IN_PROGRESS → COMPLETED` (o `CANCELLED` / `INCIDENT_REVIEW`).

**Lado cliente**
1. `/vara-visit/solicitar`: elige propiedad, horario y tipo (`SHOW_PROPERTY` o `ACCOMPANY_VISIT`). Precio con desglose: `src/lib/varaVisit/pricing.ts` + bandas en `src/types/varaVisit.ts`. La base vuelve a validar el precio (`private.visit_bookings_price_guard`).
2. Asignación: el cliente elige (`CLIENT_CHOICE`) o VARA sugiere (`VARA_MATCH`, `src/lib/varaVisit/matching.ts`: zona, disponibilidad, nivel).
3. `/mis-visitas`: seguimiento en vivo (`liveTimeline.ts`) y reporte; el reporte alimenta la ficha de la propiedad y `/comparar` (`reportInsights.ts`).
4. Cobro: **manual** en el piloto (no hay pasarela de pago integrada).

**Lado partner**
1. `/vara-visit/postular` → `/partner/onboarding`: perfil, verificaciones, referencias, capacitación y examen corregido en el servidor (`partner_submit_quiz`, la clave vive en `private.partner_quiz_key`).
2. Admin aprueba (`admin_approve_partner`, pantalla `/admin/visitas`).
3. `/partner`: Hoy / Agenda / Perfil, pausa, nivel (`TRAINEE → ELITE`).
4. En la puerta: PIN (`POST /api/visit/verify-pin`, `get_booking_pin`), check-in/out con reglas puras en `src/lib/varaVisit/session.ts`, fotos al bucket privado `visit-photos`.

Seguridad: auditoría inmutable (`audit_events`), PINs en `visit_pins`, quién lee qué resuelto en funciones `private.*`.

**En curso (no mergeado)**: PR #229 moneda por país (ARS/MXN) y comisión 5%, #230 landing de partners, #231 progreso de alta y avisos, #232 landing de captación. Necesitan migraciones `20261214…` y `20261215…` en la base antes de mergear.

## 4. Comparables y mercado

1. **Barrido**: `POST /api/v3/market/sweep` (protegido por `MARKET_SWEEP_SECRET`) y el cron diario `/api/v3/market/sweep/cron` (apagado salvo `MARKET_CRON_ENABLED=1` y `CRON_SECRET`). Usa Bright Data (`src/lib/analysis/market/brightdata.ts`) con topes diarios y mensuales.
2. **Guardado**: `market_listings` (`src/lib/analysis/market/supabaseTable.ts`). Sin clave de servicio, cae a un archivo local que en Vercel no persiste.
3. **Lectura**: `GET /api/v3/market` devuelve hasta 300 avisos de una zona, sin coordenadas, con tope por IP.
4. **Comparables propios**: la persona puede cargar los suyos (`user_comparables`).

**Estado real**: la base de producción tiene muy pocos avisos (Palermo 0; Pilar 300 con último barrido 15/10/2026, verificado el 10/12) y el cron no tiene sus variables. El arreglo (zonas configurables, búsqueda en vivo con topes en `market_live_requests`/`market_live_quota`) entró con #194 el 12/12; anda recién cuando se corre su migración y se cargan sus variables. Es el problema de producto n.º 1.

## 5. VARA Brain (conocimiento y riesgos)

**Lo que hay en el código hoy**: 332 fichas en `src/data/knowledge*` (116 de riesgo AR/MX, 60 de producto, 71 de arquitecto, 58 de decoración, 27 de proceso), búsqueda por palabras para el chat, y dos motores de riesgo determinísticos separados (`lib/risks/engine.ts` para la operación, `lib/analysis/risks.ts` para el aviso).

**Lo que está diseñado pero no implementado**: el programa VARA Brain (biblioteca versionada en la base, motor de reglas único, memoria de operación persistente, armador de respuesta común a chat y voz). El diseño y los datos (234 reglas normativas, 204 riesgos, 14 playbooks, 1.325 ítems de evaluación) viven fuera del repo, en la carpeta del proyecto `vara-brain/` (documentos `11_ARCHITECTURE.md`, `12_DATA_MODEL.md`, `13_GAP_ANALYSIS.md`). La auditoría adversarial de esa carpeta concluye que **no está listo para producción**.

**Primeros pasos abiertos**: PR #205 (fichas críticas siempre presentes en el chat), #206 (el puntaje de evals deja de aprobar respuestas peligrosas), #207 (la voz arranca con el material crítico). Ninguno mergeado.

## 6. Otros flujos

| Flujo | Dónde |
|---|---|
| Operación paso a paso (comprador y vendedor) | `/operacion/[id]`, `src/lib/workflowEngine.ts`, `src/lib/guidanceEngine.ts`, `src/lib/nba` |
| Ofertas y negociación | `/ofertas`, `/negociacion`, `offers`, `negotiations`, `/api/negotiation` |
| Compartir operación | `operation_members`, RPC `accept_operation_invite`, `get_shared_operation` |
| Verificación de identidad | `identity_verifications`, bucket `identity` |
| Beta de fundadores (invitaciones) | `beta_*`, `docs/BETA_FUNDADORES.md`, `/admin/beta` |
| Alertas por email | `alert_preferences`, cron `/api/alerts/digest/cron` (apagado: falta `RESEND_API_KEY` y `ALERTS_*`) |
| Embudo y analítica | `funnel_events`, `track_event`, `/admin/embudo` |
| Clips de video con IA | `/api/tour-clip` (Gemini/Veo), solo emails autorizados |
