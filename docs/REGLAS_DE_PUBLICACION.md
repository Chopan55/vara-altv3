# Cómo se publica VARA (vale para Claude, ChatGPT/Codex y personas)

Producción = proyecto Vercel `vara-ar`, rama `altv3`, dominio https://itsvara.com.

## Reglas
1. **Nunca** `vercel --prod`, `vercel deploy --prod` ni `vercel promote` desde la terminal. Producción solo cambia cuando se mergea un PR a `altv3`.
2. **Nunca** pushear directo a `altv3`. Todo entra por un PR desde una rama nueva basada en `altv3` actualizada.
3. Cada PR es chico, de un solo tema, y se prueba en su **preview** de Vercel antes de pedir el OK.
4. **Nadie mergea sin el OK explícito de Pancho.**
5. No se cambian variables de entorno de producción, DNS ni la base de producción desde un agente: se le dice a Pancho qué cargar y dónde (solo nombres, nunca valores secretos).
6. No se borran ramas sin el OK de Pancho. Las que se descartan se archivan con un tag `archivo/<rama>` antes de borrarlas.
7. Las migraciones SQL se prueban primero en local o en un Supabase de staging; en producción las corre Pancho, con el PR ya mergeado.

## Por qué
El 09/12/2026 se publicó a producción tres veces desde la terminal la rama `ux-wow-v1`, sin PR ni preview. Estuvo ~9 horas en itsvara.com, contradecía la marca elegida (Medida) y le faltaban arreglos que ya estaban en producción.

## Cómo comprobar que se cumple
En Vercel → `vara-ar` → Deployments, filtrando por Production: cada publicación tiene que decir que vino de GitHub (un commit de `altv3`), no de «CLI».
