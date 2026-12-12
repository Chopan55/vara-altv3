# Documentación de VARA

Si recién llegás, leé en este orden:

1. [`../README.md`](../README.md): qué es, stack, cómo correrlo.
2. [`ARQUITECTURA.md`](ARQUITECTURA.md): cómo está armado hoy.
3. [`FLUJOS.md`](FLUJOS.md): análisis, asistente, VARA Visit y Partner, comparables, Brain.
4. [`REGLAS_DE_PUBLICACION.md`](REGLAS_DE_PUBLICACION.md): cómo se publica (obligatorio).
5. [`DEUDA_TECNICA.md`](DEUDA_TECNICA.md): riesgos y deuda priorizados.
6. [`MIGRACIONES.md`](MIGRACIONES.md): registro de la base y cómo verificarla.
7. [`RAMAS_Y_PRS.md`](RAMAS_Y_PRS.md): qué hay en vuelo y qué limpiar.
8. [`TRASPASO.md`](TRASPASO.md): cuentas, propiedad del código, licencias y seguridad.
9. [`PRIMERA_SEMANA_CTO.md`](PRIMERA_SEMANA_CTO.md): plan día por día.

## Referencia vigente

| Documento | Para qué |
|---|---|
| [`VARA_DECISIONS.md`](VARA_DECISIONS.md) | Decisiones firmes de producto y costos |
| [`ASSISTENTE_MODELOS.md`](ASSISTENTE_MODELOS.md) | Qué modelos de IA usa el asistente y por qué |
| [`bot-conocimiento-instrucciones.md`](bot-conocimiento-instrucciones.md) | Cómo se escriben las fichas de conocimiento |
| [`evals/`](evals/) | Evaluaciones del asistente y último resultado |
| [`ADMIN_PRO_CONTRATO.md`](ADMIN_PRO_CONTRATO.md) | Contrato del panel de administración |
| [`BETA_FUNDADORES.md`](BETA_FUNDADORES.md) | Beta por invitación |
| [`DASHBOARD_FIRST_VALUE.md`](DASHBOARD_FIRST_VALUE.md) | Criterio del primer valor en el dashboard |
| [`VARA_MARCA_TONO_Y_MEDIOS.md`](VARA_MARCA_TONO_Y_MEDIOS.md) | Tono de voz y uso de medios |
| [`VARA_BACKUP_RECOVERY.md`](VARA_BACKUP_RECOVERY.md) | Respaldo y recuperación (estado de octubre; sigue sin verificarse) |
| [`VARA_AGENT_BRIDGE_V1.md`](VARA_AGENT_BRIDGE_V1.md) | Bridge de agentes por GitHub Actions (en desuso) |

## Histórico

[`historico/`](historico/) guarda informes, auditorías y planes de septiembre a noviembre de 2026. Sirven para entender por qué algo es como es, pero **no describen el estado actual** (por ejemplo, varios dicen que producción sale de `master`, y ya no es así).

## Fuera del repo

El diseño completo de VARA Brain (arquitectura, modelo de datos, 234 reglas normativas, 204 riesgos, evals) está en la carpeta compartida del proyecto, `vara-brain/`, no en el repo. Pedírsela al fundador.
