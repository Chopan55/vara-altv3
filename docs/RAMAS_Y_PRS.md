# Ramas, PRs y proyectos viejos

Inventario del **12/12/2026** (API de GitHub y de Vercel). Nada de esto se borró ni se cerró: **todo requiere el OK del dueño** (regla 6 de `REGLAS_DE_PUBLICACION.md`: antes de borrar una rama se archiva con un tag `archivo/<rama>`).

## Resumen

| Qué | Cantidad | Recomendación |
|---|---|---|
| Ramas en total | 208 (incluye `altv3`) | — |
| Ya contenidas al 100 % en `altv3` | 116 | Archivar con tag y borrar |
| Mergeadas por *squash* a `altv3` (su PR figura mergeado) | 45 | Archivar con tag y borrar |
| Línea de octubre basada en `master` (no está en `altv3`) | 7 | Archivar; ver sección 3 |
| PR cerrado sin mergear | 6 | Archivar con tag y borrar |
| Otras sin PR (`feat/rentals-check`, `ux-wow-v1`) | 2 | Ver sección 3 |
| Con PR abierto | 31 | Ver sección 2 |

## 1. Rama por defecto

- `altv3` es la que publica producción (Vercel `vara-ar`). No tiene protección de rama.
- La rama por defecto del repo es `master`: **445 commits atrás de `altv3`** y con 11 commits propios de octubre. Quien clona el repo o abre un PR cae en la rama equivocada (pasó con #82 y #202).
- **Recomendación**: cambiar la rama por defecto a `altv3` (GitHub → Settings → General → Default branch), proteger `altv3` (PR obligatorio + CI verde) y archivar `master` con el tag `archivo/master`.

## 2. PRs abiertos

Estados verificados el 12/12. "Borrador" = draft. El orden de merge importa en las cadenas.

| PR | Rama | Tema | Recomendación |
|---|---|---|---|
| #194 | `fix/comparables-en-vivo-rebase` | Comparables en vivo (migración `20261210…`, variables nuevas) | **Mergear primero** (problema n.º 1 del producto) tras correr la migración en staging/producción y cargar `CRON_SECRET`, `MARKET_CRON_ENABLED`, `MARKET_LIVE_ENABLED`, `MARKET_LIVE_DAILY_CAP`. |
| #173 | `fix/comparables-en-vivo` | Versión vieja de #194 | **Cerrar** (duplicado). |
| #177, #190 | `sec/encabezados`, `seguridad/encabezados-http` | Encabezados HTTP | **Cerrar** los dos: ya entró en #195 (producción). |
| #229 → #230 → #231 | `feature/cobro-5-pesos` → `feature/landing-partners-v2` → `feature/onboarding-partner-progreso` | Visit: moneda por país y 5 %, landing de partners, progreso de alta | Mergear **en ese orden** después de correr `20261214…` y `20261215…`. |
| #232 | `design/visit-partner-recruitment` | Landing de captación de partners | Decidir frente a #230 (las dos tocan la landing de partners) y rebasar. |
| #216 | `feature/visitas-por-casa` | Checklist por casa | Mergear tras correr `20261212…`. |
| #218 → #219 → #220 → #221 → #222 → #223 | `seo/*` | SEO: metadata, FAQ, casos, palabras clave, guías, /ar y /mx | Mergear en ese orden. |
| #196 | `dominio/itsvara-seo` | Redirección de dominios viejos y canonical | Rebasar (choca con #217) y mergear después de agregar itsvara.com en Supabase → Auth → URL Configuration. |
| #205, #206, #207 | `brain/*` | Conocimiento crítico en chat, puntaje de evals, voz | Revisar y mergear: cierran los 3 hallazgos críticos de la auditoría adversarial. |
| #174 | `perf/sesion-unica` | Una sola consulta de sesión por pantalla | Rebasar y mergear (mejora de velocidad). |
| #228 | `design/faro-voice-current` | Faro: controles de voz | Revisar preview y mergear. |
| #203 | `design/faro-voice-focus` | Faro en la voz (versión anterior) | Cerrar si #228 la reemplaza (inferido por el título "base actualizada"). |
| #204 | `design/faro-login` | Login con Faro | Mergear si se confirma Faro como personaje. |
| #184 | `design/marca-tanda2` | Colores de 5 pantallas a tokens | Revisar preview y mergear. |
| #172 | `chore/borrar-caras-canva` | Borrar 4 imágenes sin uso | Mergear. |
| #189, #185 | `marca/portada`, `design/portada-volver` | Dos versiones de portada | Elegir una o ninguna (hay trabajo abierto en la portada); cerrar el resto. |
| #191 | `fix/recorrido-ia-diag2` | Diagnóstico de clips de video | Bajo impacto: mergear o cerrar. |
| #103 | `feature/video-guion-texto` | Video de aviso, paso 1 | Cerrar y archivar (el video quedó en pausa). |
| #202 | `fix/cost-calculator-transparent-estimates` | Calculadora de costos | **Apunta a `master`**. Cerrar: el arreglo de costos entró por #209–#215 (inferido; comparar antes). |
| #82 | `claude/elegant-feynman-tsz9nt` | Doc de modelo de precios | **Apunta a `master`**. Cerrar y, si el doc sirve, copiarlo a `docs/`. |

## 3. Ramas que necesitan una decisión

| Rama | Qué es | Recomendación |
|---|---|---|
| `master` | Línea vieja de octubre: asistente con acciones (`lib/assistant/actions.ts`, `context.ts`), `NegotiationInsight`, diseño de Labs. Nada de eso está en `altv3`, que construyó su propio contexto de operación. | Archivar con tag. No portar salvo que el producto lo pida. |
| `integracion`, `feature/assistant-context-actions`, `feature/labs-negotiation-intelligence`, `fix/bridge-claude-turn-limit`, `feature/vara-local-duo` | Ramas de esa misma línea (PRs #13, #16, #17, #18, #40 a `integracion`/`master`) y el bridge local | Archivar con tag y borrar. El workflow `vara-agent.yml` todavía usa `integracion`: apagarlo antes. |
| `feat/admin-intelligence-shell` | Commit del **12/12** ("tablero ejecutivo vacío"), pero hecho sobre `master` | Preguntar quién lo hizo. Si sigue, rehacerlo sobre `altv3`. |
| `feat/rentals-check` | Laboratorio "VARA Alquiler Check" (07/10), detrás de flag | Archivar con tag: puede servir para VARA Check (hoy "próximamente"). |
| `ux-wow-v1` | Mascota "Clavi", publicada por CLI el 09/12 y reemplazada | El dueño ya eligió archivarla (tag + borrar). Verificar si el tag existe: al 12/12 el repo **no tiene ningún tag**. |
| `claude/vara-project-inspection-qwjgdg` | Sin diferencias de archivos con `altv3` | Borrar. |

## 4. Archivar y borrar (sin decisión de producto)

**Mergeadas por squash** (su PR está mergeado; quedaron vivas): `claude/vara-project-inspection-qwjgdg` (#47), `design/marca-integracion` (#176), `design/marca-tanda1` (#181), `feat/admin-beta-uso` (#175), `feat/llave-orbe-fina` (#180), `feat/orbe-llavecita` (#178), `feat/pie-politicas` (#158), `feat/uso-asistente` (#179), `feature/admin-confirmar-certificacion` (#135), `feature/admin-pro` (#131), `feature/comparacion-por-radio-rebase` (#140), `feature/contexto-cliente` (#145), `feature/estados-vacios-2` (#141), `feature/examen-en-servidor` (#137), `feature/graficos-admin` (#155), `feature/hero-video` (#163), `feature/imagenes-2` (#162), `feature/imagenes-ia` (#156), `feature/login-animado` (#134), `feature/login-barrio` (#138), `feature/partners-ejemplo` (#153), `feature/perfil` (#154), `feature/videos-ia` (#157), `fix/camino-oferta` (#210), `fix/contexto-grants` (#146), `fix/costos-aproximados` (#215), `fix/costos-en-operacion` (#214), `fix/costos-vendedor` (#209), `fix/examen-aprobado` (#133), `fix/favicon` (#150), `fix/gastos-compra-iva-sellos` (#164), `fix/llavecita-sin-ceja` (#143), `fix/menos-testimonios` (#171), `fix/modelos-openai-bajas` (#186), `fix/onboarding-volver` (#161), `fix/por-dentro-publica` (#183), `fix/portal-partner-quiz-pendiente` (#136), `fix/recorrido-ia` (#187), `fix/recorrido-ia-diag` (#188), `fix/recorrido-no-en-login` (#148), `fix/recorrido-no-en-partner` (#149), `fix/sacar-avisos-ejemplos` (#160), `fix/sacar-frase-ejemplos` (#159), `fix/sellos-vivienda` (#211), `fix/volver-orbe-sin-llave` (#182).

**PR cerrado sin mergear**: `design/tokens` (#165), `design/web` (#166), `design/login` (#167), `design/migracion` (#168), `design/dash-cliente` (#169), `design/dash-partner` (#170).

<details><summary><b>Contenidas al 100 % en altv3</b> (116)</summary>

`buy-wow-v3`, `codex/bot-voz-boton`, `codex/bot-voz-boton-visible`, `codex/bot-voz-estilo`, `codex/bot-voz-flotante`, `codex/brightdata-cupos`, `codex/brightdata-interruptor-tolerante`, `codex/brightdata-job-sin-estado`, `codex/costos-memoria-live`, `codex/planes-brightdata`, `codex/ux-prueba-pancho`, `design/faro-assistant-20261211`, `design/faro-global-identity`, `design/landing-clarity-20261210`, `feat/public-slice1`, `feature/admin-v2`, `feature/agregar-propiedad-wizard`, `feature/ar-documentos-gestionar`, `feature/asistente-costos`, `feature/asistente-fluido`, `feature/asistente-primera-lectura-docs`, `feature/asistente-solo-sus-temas`, `feature/asistente-super`, `feature/assistant-avatar-voice`, `feature/assistant-realtime-voice`, `feature/banco-demo`, `feature/beta-fundadores`, `feature/bot-experto`, `feature/camino-ficha`, `feature/camino-vendedor`, `feature/casos-reales`, `feature/centro-ayuda`, `feature/chat-entradas-no-confiables`, `feature/chat-iconos`, `feature/comparables-cuenta`, `feature/comunicacion-tranquilidad`, `feature/dashboard-first-value`, `feature/docs-citas`, `feature/ejemplo-palermo`, `feature/ejemplo-portada`, `feature/entry-journey`, `feature/estado-vacio-interesados`, `feature/estados-vacios`, `feature/feedback-sinteticos`, `feature/feedback-tanda2`, `feature/funnel-planes`, `feature/gastos-escritura-motor`, `feature/guest-autosave`, `feature/guest-property-migration`, `feature/iconos`, `feature/interior-calido`, `feature/landing-prueba-social`, `feature/lector-documentos`, `feature/lector-documentos-seguro`, `feature/manual-imagenes`, `feature/manual-y-diseno`, `feature/meli-pegado-guiado`, `feature/menu-iconos`, `feature/misiones-reales`, `feature/mobile-guest-flow`, `feature/mx-app-neutro`, `feature/new-user-activation`, `feature/ofrecer-recorrido`, `feature/onboarding-guiado`, `feature/onboarding-wow`, `feature/panel-conteos`, `feature/partner-dashboard-hoy`, `feature/perfil-visitador`, `feature/planes-precios`, `feature/portada-analisis-real`, `feature/portada-calida`, `feature/portada-fichap`, `feature/premium-por-nivel`, `feature/provincia-portales`, `feature/proximo-paso`, `feature/semaforo-evidencia`, `feature/semana1-wow-ux`, `feature/titular-portada`, `feature/vacios-404`, `feature/vara-agent-bridge-v1`, `feature/vara-ux-evolution`, `feature/visit-bloqueantes`, `feature/visit-rediseno`, `feature/visita-en-vivo`, `feature/visita-que-decide`, `feature/visitas-comentarios-valoracion`, `fix/auditoria-2026-12-11`, `fix/auditoria-sin-base`, `fix/beta-publica`, `fix/bot-cambiar-objetivo`, `fix/cdmx-comparables`, `fix/conteos-sin-ceros-falsos`, `fix/doble-clic-alta`, `fix/ejemplo-mas-comparables`, `fix/ejemplos-ubicacion`, `fix/empezar-venta`, `fix/etiqueta-comision`, `fix/frase-login`, `fix/fuentes`, `fix/iti-derogado`, `fix/landing-single-login`, `fix/login-diferenciales`, `fix/manual-sin-menu`, `fix/mi-operacion-invitado`, `fix/mx-neutro`, `fix/plan-dedupe`, `fix/portada-desktop`, `fix/precio-con-punto`, `fix/quitar-enlace-node-modules`, `fix/visit-coherencia-precios-pago`, `reglas/publicar-solo-por-pr`, `release/visit-corte0`, `seguridad/encabezados-y-diagnostico`, `seo/robots-sitemap-llms`, `vara-hardening`, `vara-visit-platform`.

</details>

### Comando para archivar y borrar (correr desde una terminal con permisos, después del OK)

```bash
# Por cada rama: crea el tag de archivo, lo sube y recién después borra la rama remota.
for b in RAMA1 RAMA2; do
  git fetch origin "$b" && git tag "archivo/$b" "origin/$b" && git push origin "archivo/$b" && git push origin --delete "$b"
done
```

## 5. Proyectos y copias viejas

| Qué | Dónde | Estado | Recomendación |
|---|---|---|---|
| Proyecto Vercel `vara-altv3` | Vercel, mismo equipo | Existe, sin dominio propio; `vara-altv3-woad.vercel.app` servía la web vieja sin redirigir (10/12) | Borrar el proyecto (o pausarlo) cuando #196 esté mergeado. |
| `vara-ar.vercel.app` | Vercel `vara-ar` | Sirve la misma web que itsvara.com sin redirigir | #196 agrega la redirección 308. |
| `vara-feedback` | Carpeta local en la Mac del dueño | Copia vieja del repo | Borrar la carpeta local (no es un repo de GitHub). |
| `fichap-command-center`, `cleanwater-survey*` | Mismo equipo de Vercel | No son de VARA | Separarlos antes de transferir el equipo de Vercel a la empresa. |
