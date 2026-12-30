# VARA en Instagram: lineamientos editoriales permanentes

Definidos por Pancho el 26/12/2026. **Esta es la única fuente de las reglas de contenido para redes.** Si la instrucción de una rutina, un README, un brief o un documento viejo dice otra cosa, vale este archivo.

> Nuestra comunicación construye valor propio. No ataca a terceros.

## 1. Lo que no se hace

1. No nombrar, comparar, atacar ni desacreditar a las inmobiliarias, sus corredores o sus vendedores. Tampoco en tono neutro o amable («hacen cosas distintas», «¿VARA o una inmobiliaria?»): el tema de la pieza no son ellas.
2. No presentar a VARA desde lo que otros hacen mal: nada de «a diferencia de», «sin intermediarios», «lo que no te cuentan».
3. No generalizar sobre el sector (que es caro, que no informa, que asesora mal).
4. No inventar estadísticas, ahorros, beneficios, testimonios ni funciones.
5. No prometer resultados ni reemplazar al escribano u otros profesionales.

## 2. Desde dónde se habla

Cada pieza parte de una **necesidad de quien compra o vende** y muestra **qué hace VARA** con eso.

| Necesidad de la persona | Qué puede mostrar VARA |
|---|---|
| La información está dispersa | Reunir el aviso, los datos y las preguntas en un solo lugar |
| No sé cuánto cuesta avanzar | Costos estimados, con lo que falta confirmar a la vista |
| Tengo dudas y nadie me las ordena | Próximos pasos y preguntas para cada etapa |
| Quiero decidir yo | Comparar opciones y llegar preparado; la decisión es de la persona |
| Quiero estar tranquilo | Saber qué está confirmado, qué es estimado y qué falta |

Valores a destacar: transparencia, autonomía, información, tranquilidad y menos costos innecesarios. Esto último sin cifras y sin decir a quién se le deja de pagar.

Lema: «Comprá y vendé a tu manera.» Bajada: «Más libertad para decidir. Más control para avanzar. Menos costos innecesarios.»

## 3. Antes y después

| No | Sí |
|---|---|
| VARA e inmobiliaria: hacen cosas distintas | Encontrar la casa es solo el principio |
| Una inmobiliaria intermedia. ¿Qué hace VARA? | ¿Qué te falta saber antes de avanzar? |
| Comprá sin inmobiliarias y sin gastar fortunas | Entendé cuánto cuesta avanzar antes de decidir |

## 4. Control obligatorio antes de publicar

Ninguna pieza se genera, programa ni publica sin pasar estos pasos, en orden:

1. **Leer** el Documento Maestro (`VAULT_FAH/01_Proyectos/VARA/DOCUMENTO_MAESTRO_VARA.md`, sección 1) y el manual de marca vigente (`docs/VARA_MARCA_TONO_Y_MEDIOS.md` de la rama `altv3`: `git fetch origin altv3 && git show origin/altv3:docs/VARA_MARCA_TONO_Y_MEDIOS.md`). Si no se pueden leer, la pieza queda en borrador.
2. **Completar** en cada pieza del JSON el bloque `control`: `necesidad`, `valor_vara`, `evidencia` (dónde se comprobó cada función mencionada), `documento_maestro` y `manual_de_marca` (fecha AAAA-MM-DD en que se leyeron para esa pieza).
3. **Generar** con las herramientas de la sección 6, que corren solas el control editorial (`agent/control-instagram.cjs`) y el de calidad (`agent/instagram/calidad.cjs`). Si falla, se reescribe el texto. No se toca el control para que pase.
4. **Mirar** cada placa y el texto de la publicación, no solo la portada: el script lee el JSON, no las imágenes.
5. **Mostrarle a Pancho** la pieza final y esperar su OK explícito.

El script detecta palabras y campos faltantes. No entiende ironía ni contexto: los pasos 4 y 5 no se saltean.

## 5. Si algo ya publicado incumple

Avisar a Pancho con el texto actual, el corregido y qué se puede editar. En un carrusel publicado se puede cambiar la descripción, pero no reemplazar las imágenes. Archivar, eliminar o republicar requiere su OK previo.

## 6. Estándar de calidad de las placas

Aprobado por Pancho y vigente desde el 30/12/2026. Reemplaza a los generadores sueltos de `output/instagram/`.

### Qué tiene que lograr cada pieza

1. **La portada frena el dedo.** Una pregunta o un dato concreto que la persona reconoce como suyo, en 9 palabras o menos. «¿USD 149.000 es caro para Palermo?», no «Un precio publicado necesita contexto».
2. **Una idea por placa**, en 9 palabras o menos. Si hacen falta dos frases para explicarla, son dos placas.
3. **Se ve el producto.** Al menos una placa muestra una pantalla real y actual de itsvara.com, recortada para leerse en un celular. Nunca una pantalla entera achicada ni una captura vieja.
4. **Los números son de un caso real**, con lugar en la leyenda y la fecha en que se copió el aviso, que es la que muestra la página del caso. No va la fecha en que se armó la placa. El rango de precios de VARA es la zona central (percentiles 25 a 75): nunca se escribe como mínimo y máximo de los avisos.
5. **Se lleva algo aunque no entre a VARA**: un dato, una pregunta para hacer, una lista para guardar.
6. **Cierra con una sola acción**: verbo y objeto, más itsvara.com.
7. **La semana es variada**: portadas con ilustraciones distintas, al menos una sobre menta, y ninguna idea repetida de las últimas cuatro semanas.

No van: rótulos arriba del título, «02/04», placas con una frase sola y dos tercios vacíos, ni advertencias como cierre. Lo que haya que aclarar va en la leyenda o en la descripción.

Si el análisis marca confianza baja, la descripción lo dice con palabras simples («los avisos se parecen solo en parte»).

### Diseño

«Noche», según `docs/VARA_MARCA_TONO_Y_MEDIOS.md`: azul noche, menta, amarillo solo en el botón, Inter extra negrita y un destacado en degradé por placa. Nada de bordó, verde petróleo ni violeta de fondo. Faro, siempre el vigente. Las ilustraciones nuevas se piden con fondo azul noche `#070e33` y sin texto, y se guardan en `agent/instagram/arte/`.

### Descripción

- Primera línea de 90 caracteres o menos que se entienda sola: es lo que se ve antes de «más».
- Párrafos de una o dos frases, con renglón en blanco. Hasta 900 caracteres.
- Una pregunta que se pueda contestar en un comentario, una acción y hasta 5 etiquetas.
- Texto alternativo en cada pieza.

### Cómo se hace

Necesita Playwright (`npm i --no-save playwright && npx playwright install chromium`).

```bash
# 1. Copiar agent/instagram/ejemplo.json a la carpeta de la semana y escribir las piezas
# 2. Sacar los recortes del producto (solo páginas públicas, sin sesión)
node agent/instagram/capturar.cjs <carpeta>/piezas.json
# 3. Armar las placas: corre los dos controles y frena si algo se corta o se pisa
node agent/instagram/generar.cjs <carpeta>/piezas.json
```

`--borrador` permite armar muestras cuando no se pudo leer el Documento Maestro. Lo que sale así no se publica.

Tipos de placa: `portada`, `producto`, `rango`, `lista`, `pregunta` y `cierre`. Fondos: `noche`, `claro`, `menta`, `verde`, `ambar` y `rosa`. En el título, lo que va entre `{llaves}` sale en degradé.

Las cifras escritas a mano (`rango`, `lista`, títulos y descripción) se comparan con la página del caso el mismo día: los avisos parecidos cambian todas las semanas.
