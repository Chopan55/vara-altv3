<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Reglas de publicación de VARA (leer antes de tocar nada)

Producción es itsvara.com (Vercel `vara-ar`, rama `altv3`). Resumen; el detalle está en `docs/REGLAS_DE_PUBLICACION.md`:

- Nunca `vercel --prod` ni `vercel promote` desde la terminal. Nunca push directo a `altv3`.
- Todo entra por PR chico desde una rama basada en `altv3` actualizada, con su preview.
- Nadie mergea sin el OK explícito de Pancho. No cambiar variables de producción, DNS ni base de producción.
- No borrar ramas sin OK; archivar primero con un tag `archivo/<rama>`.
