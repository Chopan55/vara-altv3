# VARA — Marca, tono y reglas de video e imagen

> Origen: informe «anyone.com a fondo» (07/12/2026) + auditoría de la pila de rediseño (#165–#170).
> De anyone.com se adopta el **método** (mostrar el producto real, un solo camino principal, pruebas en vez de promesas), **no** su estética: ni su amarillo, ni su violeta, ni su mascota, ni sus textos.

## 1. Sistema visual (se define una vez, se aplica en todas las pantallas)

| Tema | Regla |
|---|---|
| Sistema | **«Noche»** (26/12/2026): sale de la landing de Visit Partner y rige en toda la web, la app, el panel de administración y VARA Visit. Reemplaza a Medida y a Cobalto. |
| Tipografía | **Una familia**: Inter. Títulos en negrita fuerte (`font-extrabold`/`font-black`), interlínea corta. Sin serif. |
| Noche | `brand-950` `#070e33` y `brand-900` `#0a1650`: portadas, menús, pie y botones sobre fondo claro. Las luces difusas van con `NightGlow` (`soft` en espacios chicos). |
| Menta | `mint` `#6ee7b7` sobre noche y `teal-*` sobre claro: acompaña y marca lo activo. No es color de botón principal. |
| Amarillo | `action` `#fcd34d` (hover `#fde68a`) con texto `brand-950`: **una** acción principal por pantalla, sobre noche. |
| Titular destacado | `text-highlight` (degradé menta → amarillo) en una frase del titular, una vez por pantalla y solo sobre noche. Referencia: «Tu conocimiento de la zona, **un servicio profesional**.» |
| Superficies | Fondo claro y tarjetas blancas de radio 24 o más; botones en píldora. Encabezados con `PageHero` (público) o `NightPanel` (app). |
| Color | Siempre por token (`tokens.css`); no hex sueltos ni `slate-*` en pantallas nuevas. |
| Piezas | Usar `Button`/`ButtonLink`, `PastelCard`, `Card`, `Field`, `Chip`, `StatusBadge`, `Tabs`, `Modal`, `Table`, `Toast`, `Skeleton`, `EmptyState` de `src/components/ui`. Un `<button>` armado a mano en una pantalla nueva necesita una razón escrita. |
| Táctil | Mínimo 44 px de alto (`--size-touch`). |
| Un solo botón principal | Un primario por vista; el resto, secundario o ghost. |

## 2. Tono (rioplatense, de vos; México sin voseo)

- **Valor propio, nunca contra terceros** (Pancho, 26/12/2026). No nombrar, comparar ni desacreditar a las inmobiliarias; tampoco en tono neutro. Se habla desde la necesidad de quien compra o vende: información, autonomía, transparencia, tranquilidad y menos costos innecesarios. En redes rigen además `docs/VARA_INSTAGRAM_LINEAMIENTOS.md` y su control previo.
- **Resultado primero.** Titulares de 3 a 8 palabras que prometen algo concreto. Ej.: «Mirá cuánto sale de verdad».
- **Botones: verbo + objeto.** «Pegar el link», «Ver cuánto sale», «Hablar con una persona». Nunca «Enviar» ni «Aceptar» solos.
- **Honestidad antes que brillo.** No se promete garantía. «La última palabra la tienen vos y tu escribano.»
- **Sin números que no tenemos.** Nada de «+10.000 usuarios», premios ni prensa inventada. Prueba = avisos reales analizados y, con permiso, citas reales de fundadores.
- **Sin testimonios ni caras inventadas.** Si una cara es ilustrativa, se dice; preferible no usarla.
- **Un chiste, uno solo, en un solo lugar.** El resto, claro y cálido.
- **Preguntas frecuentes en cada página de público**, empezando por la objeción de plata («¿Es gratis?», «¿Cobran comisión?») y la del escribano («¿Reemplaza al escribano?»).
- **Errores y vacíos:** decir qué pasó, qué puede hacer la persona ahora y que no es su culpa.
- **Lenguaje para quien nunca usó la plataforma:** explicar qué es un link o un PDF si hace falta; sin jerga.

## 3. Reglas de video

| Uso | Formato | Peso máximo | Reproducción |
|---|---|---|---|
| Loop de producto (pantalla real) | WebM (VP9/AV1), 720p, sin audio, 4–8 s | 400 KB + poster ≤ 80 KB | Mudo, en bucle, descarga recién al verse (`LoopVideo`), sin descarga con «reducir movimiento» o «ahorro de datos» |
| Fondo decorativo (login, bloques) | MP4/WebM sin audio | ≤ 150 KB | `LoopVideo` + velo que garantice contraste AA del texto |
| Video explicativo (persona + pantalla) | MP4 1080p, subtítulos siempre | sin tope, pero carga **solo al tocar play** (fachada: imagen + botón) | No se descarga el reproductor hasta tocar |

- **Nada arriba de todo que pese más de 150 KB.** El primer elemento que pinta tiene que ser texto (LCP meta < 2,5 s en celular frenado).
- Portada (30/12/2026): Faro ilumina el barrio (`HeroScene`, 820 KB, se descarga después del texto) y el video de venta (`HeroVideo`, 44 s, 12 MB; vertical en celular, horizontal en compu) baja solo al tocar «Ver el video». El video tiene las cifras del caso Palermo grabadas (USD 149.000, rango 115 a 230 mil, 6 avisos): si cambian, hay que rehacerlo. Las cifras de la escena y del recorrido salen de `src/data/homeTour.ts`, que un test compara con el análisis real.
- Faro en la portada, con medida (pedido de Pancho, 30/12/2026): solo en la escena de arriba, su video, su presentación («Soy Faro») y el asistente de preguntas. «Así funciona» y los pasos usan objetos 3D sin Faro. Tampoco van escenas realistas con personas.
- Sin fotos repetidas en la portada (pedido de Pancho, 30/12/2026): cada imagen aparece una sola vez y no puede confundirse con otra (misma casita, mismo edificio con monedas, mismo cuarto). Antes de sumar una, mirarlas todas juntas. «Lo que buscamos» lleva una sola escena.
- Objetos modernos (pedido de Pancho, 30/12/2026: «poco modernas»): formas simples y colores de VARA, hechos en Blender por código (`public/marketing/portada/3d`). Nada de pergaminos, lacre, llaves antiguas, bronce ni edificios clásicos.
- Un solo componente de video de fondo: `LoopVideo`. No crear variantes paralelas.
- El producto que se muestra es **real**: avisos reales analizados. Si es un aviso de prueba, el video lo dice en pantalla.
- No se graba el video «pegás el link y te dice si el precio está bien» hasta que un aviso real reciba veredicto.

## 4. Reglas de imagen

- Formato WebP o AVIF; arriba de todo ≤ 150 KB, con `width` y `height` (o `next/image`) para no mover la página.
- Capturas del producto: reales, con la leyenda de si los datos son de ejemplo.
- Sin caras generadas con IA presentadas como clientes. Las fotos de personas reales solo con permiso y con nombre.
- Mascota (Llavecita): tiene que acercar, nunca verse seria; revisar cualquier rasgo sobre los ojos.

## 5. Estructura de las páginas de público (plantilla)

Hero (titular + acción única + una línea de confianza) → lo que la persona necesita y qué aporta VARA (sin comparar con terceros) → cómo funciona en 3 pasos → casos reales → video explicativo → preguntas frecuentes (5–7) → cierre con la misma acción. Comprar, Vender, VARA Visit y Planes usan la misma plantilla.

## 6. Bucle sin costura (para cualquier video que se repite)

Un video en bucle no puede terminar en un cuadro distinto del primero: se ve el salto. Receta (ffmpeg): fundir el final contra el principio y **descartar los primeros N segundos**, así el último cuadro coincide con el primero.

```bash
# N = duración del fundido (0,8 s en clips de 5 s; 1,2 s en clips de 10 s); DUR = duración total; OFF = DUR - N
ffmpeg -i entrada.mp4 -filter_complex \
 "[0:v]split=2[a][b];[a]setpts=PTS-STARTPTS[a0];[b]setpts=PTS-STARTPTS[b0];[a0][b0]xfade=transition=fade:duration=N:offset=OFF,trim=start=N:duration=OFF,setpts=PTS-STARTPTS,format=yuv420p[v]" \
 -map '[v]' -an -c:v libx264 -preset veryslow -crf 30 -movflags +faststart salida.mp4
```

Medir antes de publicar: SSIM entre el último y el primer cuadro (`ffmpeg -i ult.png -i prim.png -lavfi ssim -f null -`). Tiene que quedar parecido al SSIM entre dos cuadros vecinos del mismo video. Regenerar el poster desde el nuevo primer cuadro.
