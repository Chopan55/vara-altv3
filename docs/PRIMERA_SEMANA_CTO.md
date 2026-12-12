# Primera semana del CTO

Objetivo de la semana: **entender VARA, tomar el control de las cuentas y dejar el camino a producción seguro**, sin cambiar todavía el producto. Al final, el CTO puede publicar un cambio chico de punta a punta y sabe qué arreglar primero.

Antes del día 1 (lo hace el fundador): invitar al CTO a GitHub, Vercel, Supabase, Cloudflare y OpenAI con su propio usuario (ver `TRASPASO.md`).

## Día 1 · Contexto y entorno

- Leer, en este orden: `README.md`, `ARQUITECTURA.md`, `FLUJOS.md`, `REGLAS_DE_PUBLICACION.md`, `DEUDA_TECNICA.md` (1 a 2 horas).
- Usar el producto en https://itsvara.com como comprador, vendedor y partner (con el fundador al lado).
- Clonar, `npm ci`, `npm run typecheck && npm run lint && npm test` (deberían dar 0 errores y ~2.200 tests en verde).
- `npm run dev` con un Supabase de prueba propio (aplicar `supabase/migrations` en orden).
- **Entregable**: entorno local andando y una lista de preguntas para el fundador.

## Día 2 · Cuentas y seguridad básica

- Confirmar acceso de admin a todas las cuentas; activar 2FA en todas.
- Proteger `altv3` (PR obligatorio + CI verde) y cambiar la rama por defecto a `altv3`.
- Revisar y mergear la actualización de seguridad de Next.js (vulnerabilidad crítica) después de probar el preview.
- Correr `gitleaks` sobre el historial completo del repo.
- **Entregable**: cuentas bajo control y producción en una versión de Next sin avisos críticos.

## Día 3 · Base de datos

- Correr `supabase/verificar_migraciones.sql` en producción y completar `MIGRACIONES.md`.
- Revisar Supabase → Advisors (seguridad y rendimiento), plan y backups.
- Crear el proyecto de **staging**, aplicar las migraciones y separar las variables de Preview en Vercel.
- **Entregable**: registro de migraciones completo, staging andando, previews que ya no tocan producción.

## Día 4 · Lo que está en vuelo

- Repasar `RAMAS_Y_PRS.md` con el fundador: cerrar duplicados (#173, #177, #190, #202, #82), decidir portada y Faro, archivar ramas viejas con tag.
- Orden propuesto de merges: #194 (comparables, con su migración y variables) → cadena Visit #229→#230→#231 (con sus migraciones) → cadena SEO #218→#223 → #205–#207 (Brain) → #174 (sesión).
- Apagar o archivar el bridge de agentes (`vara-agent.yml`, rama `integracion`).
- **Entregable**: menos de 10 PRs abiertos y ramas ordenadas.

## Día 5 · Observabilidad y plan

- Sumar error tracking (Sentry o similar) y un monitor de disponibilidad sobre `/api/health`.
- Publicar un cambio chico de punta a punta siguiendo las reglas (rama → PR → preview → OK → merge → verificar en producción).
- Priorizar con el fundador las próximas 4 semanas sobre `DEUDA_TECNICA.md`. Candidatos fuertes: comparables reales, cobro de visitas, memoria del asistente en la base, motor de riesgos único (VARA Brain).
- **Entregable**: plan de 30 días acordado y primer deploy propio hecho.

## Lo que el CTO no debería hacer la primera semana

- Reescribir partes grandes: el código tiene buena cobertura de tests; conviene entenderlo antes.
- Correr migraciones en producción sin haberlas pasado por staging.
- Cambiar el proveedor de IA o el stack: hay decisiones de costo y de producto detrás (`VARA_DECISIONS.md`).
