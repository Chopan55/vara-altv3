# Modelos del asistente VARA

## Respaldo del chat

El respaldo se configura con `OPENAI_CHAT_FALLBACK_MODEL`. Si la variable no existe, el código conserva hoy `gpt-4o` para no cambiar el comportamiento por defecto de esta rama.

Hipótesis a validar (no verificada dentro del repo) para el próximo smoke test: `gpt-6-luna`. La documentación oficial de OpenAI marca GPT-4o como deprecated con baja el 14 de enero de 2027 y recomienda `gpt-6-luna`; el catálogo describe GPT-6 Luna como el modelo más eficiente para cargas enfocadas y de alto volumen. Eso todavía requiere validar en la cuenta de VARA compatibilidad con Chat Completions, parámetros y calidad del prompt antes de cambiar el valor por defecto.

Fuentes oficiales consultadas el 28-11-2026:

- https://developers.openai.com/api/docs/deprecations
- https://developers.openai.com/api/docs/models/all

## Voz

`OPENAI_REALTIME_VOICE` se lee sólo en el servidor. El valor por defecto es `marin`; `cedar` queda disponible para pruebas comparativas. El navegador no puede elegir modelo, voz ni instrucciones.
