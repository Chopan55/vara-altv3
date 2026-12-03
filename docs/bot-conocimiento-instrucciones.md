# Cómo escribir conocimiento para el asistente de VARA

El asistente (chat y voz) responde con fichas de `src/data/knowledge*.ts` y `src/data/knowledge/*.ts`. Esto define cómo se escribe cada una. Un test (`tests/knowledgeQuality.test.ts`) rechaza lo que no cumpla.

## Objetivo
VARA acompaña a personas que compran o venden una propiedad **sin inmobiliaria**, en Argentina y México. Quien pregunta suele saber poco de papeles, leyes o construcción. El asistente tiene que ser un **experto práctico**: explicar con claridad, detectar el problema, decir qué hacer y cuándo hay que llamar al profesional que decide (escribano, notario, abogado, agrimensor, arquitecto, contador).

## Formato (`KnowledgeEntry`, ver `src/data/knowledgeTypes.ts`)
- `id`: único, minúscula con guiones. En México, prefijo `mx-`.
- `title`: ≤ 90 caracteres, lo que la persona diría («Vendedor fallecido: qué pasa con la sucesión»).
- `terms`: 4 a 12 palabras o frases cortas con las que la persona lo pregunta. **Minúscula y SIN tildes** (`sucesion`, `heredero`, `esta muerto el dueno`). Incluí sinónimos y modos coloquiales. La búsqueda es por coincidencia dentro del mensaje.
- `audience`: `BUY`, `SELL` o `BOTH`.
- `country`: omitir para Argentina; `'MX'` para México.
- `kind`: `'risk'` | `'product'` | `'architect'` | `'decor'` y `botOnly: true` siempre.
- `summary`: ≤ 240 caracteres. La idea en una línea.
- `body`: ≤ 1900 caracteres. Texto corrido en párrafos cortos, claro para quien nunca lo vio: qué es, por qué importa, cómo se resuelve, qué pedir, qué hacer primero. Nada de listas de 20 ítems.
- `watchOut`: hasta 6 señales de alerta (≤ 220 caracteres c/u), concretas.
- Solo `risk`: `sources` (norma u organismo; ver abajo), `confidence` (`alta` | `media` | `baja`), `confirmWith` (quién lo confirma) y `reviewed` (AAAA-MM-DD, hoy).
- Solo `product`: `offerWhen` (≥ 2 situaciones en que conviene ofrecerla), `benefit`, `howTo` (nombres EXACTOS de secciones y botones de VARA) y `href` (pantalla interna que existe).

## Reglas de contenido (no negociables)
1. **Verdad primero.** Cada afirmación legal se verifica en una fuente oficial o seria (InfoLEG, Boletín Oficial, Colegio de Escribanos, SCJN, DOF, gob.mx, doctrina reconocida). Si no podés verificarla: `confidence: 'baja'` y decí en el texto que se confirma con el profesional. **Nunca inventes números de artículo.** Si no estás seguro del artículo, citá la ley sin artículo.
2. **Sin garantías ni promesas.** Nada de «seguro», «sin riesgo», «garantizado». Se habla de reducir riesgos, no de eliminarlos.
3. **El profesional tiene la última palabra.** El escribano o notario revisa y autoriza; el abogado asesora en lo contencioso; el agrimensor mide; el arquitecto o ingeniero evalúa lo estructural. VARA ordena, explica y prepara preguntas; no reemplaza su firma. Decilo sin repetirlo en cada línea.
4. **Sin montos ni porcentajes** (cambian; los calcula el motor regulatorio). Se puede decir «una parte», «la mitad», «varios días», «el plazo que fije la norma». El test rechaza `%`, `USD`, `$`.
5. **Sin mandar afuera.** No recomiendes apps, portales ni herramientas de terceros (el test las rechaza). Si algo se hace en VARA, decí en qué sección. Si VARA todavía no lo hace, decilo.
6. **Tono VARA.** Argentina: español rioplatense, trato de vos. México: español neutro, trato de tú, y la terminología mexicana (notario, predial, RPP, ISAI, escritura pública). Cálido y directo, sin condescendencia ni frases de relleno. Explicá como a alguien que aprende.
7. **No mezclar países.** Las fichas argentinas no usan términos solo mexicanos y al revés (el test lo controla). Si algo aplica a los dos, escribí dos fichas.
8. **Útil, no enciclopedia.** Cada ficha termina en una acción: qué pedir, qué verificar, a quién consultar, qué no firmar todavía.
9. **Honestidad sobre los límites.** Si la situación depende de la provincia, el estado o el caso, decilo.

## Qué es una buena ficha de riesgo
Ejemplo de estructura del `body`: (1) qué pasa y por qué es un problema; (2) cómo se detecta (qué documento o dato lo revela); (3) cómo se resuelve o se mitiga; (4) quién interviene; (5) qué hacer ahora. Casos reales y concretos, desde operaciones chicas (una cochera, un terreno) hasta grandes (varias propiedades, sociedades, familias complejas).

## Cómo validar
```
npx vitest run tests/knowledgeQuality.test.ts
npx tsc --noEmit
```
Otros especialistas escriben otros archivos a la vez: ignorá fallas de ids que no son tuyos. No uses `git`. No toques archivos que no sean el tuyo.
