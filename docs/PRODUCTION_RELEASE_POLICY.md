# Política de publicación a producción

Producción se publica únicamente desde `origin/altv3`, con un commit completo y
un checkout limpio.

Antes de cualquier release hay que ejecutar:

```bash
npm run release:check
npm run typecheck
npm run lint
npm test
```

`release:check` bloquea dos errores que ya no pueden repetirse:

- publicar desde una rama de preview o de trabajo;
- publicar con cambios locales sin commit, archivos faltantes o una versión
  distinta de la que se revisó.

Los cambios visuales, migraciones y correcciones funcionales deben entrar en un
commit revisable sobre `altv3`. Las previews se prueban primero; producción se
promueve solo con el SHA exacto verificado. Ante un release incorrecto, primero
se revierte el tráfico al último deployment estable y después se investiga.
