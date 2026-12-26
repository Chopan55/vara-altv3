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
3. **Correr** `node agent/control-instagram.cjs <archivo.json>`. Si falla, se reescribe el texto. No se toca el control para que pase.
4. **Mirar** cada placa y el texto de la publicación, no solo la portada: el script lee el JSON, no las imágenes.
5. **Mostrarle a Pancho** la pieza final y esperar su OK explícito.

El script detecta palabras y campos faltantes. No entiende ironía ni contexto: los pasos 4 y 5 no se saltean.

## 5. Si algo ya publicado incumple

Avisar a Pancho con el texto actual, el corregido y qué se puede editar. En un carrusel publicado se puede cambiar la descripción, pero no reemplazar las imágenes. Archivar, eliminar o republicar requiere su OK previo.
