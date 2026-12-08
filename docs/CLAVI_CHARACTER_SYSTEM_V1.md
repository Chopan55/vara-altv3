# Clavi — sistema de personaje v1

## Decisión

La tecnología objetivo es **Rive para web**, integrado en React con un archivo `.riv` real.
La implementación actual con PNG y recortes CSS queda como fallback temporal: sirve para no romper la preview, pero no es el personaje final.

No se debe seguir agregando movimiento sobre el PNG actual. Sin un asset riggeado, cualquier mano, pie o gesto nuevo va a parecer un recorte y no una actuación.

## Por qué Rive

- Permite rigging 2D con huesos, meshes, IK, constraints y pesos automáticos.
- Permite state machines, mezclas y parámetros conectados al producto.
- Es adecuado para web/React y para cambiar el tono según el estado de una negociación.
- Permite separar el diseño del personaje de la lógica de VARA.

## Alternativas descartadas para esta etapa

- **Lottie:** excelente para animaciones lineales y microinteracciones; menos adecuado para un personaje con extremidades, estados y gestos orgánicos.
- **Spine:** técnicamente muy bueno para 2D esquelético, pero más orientado a pipelines de juegos y menos conveniente para el sistema de producto de VARA.
- **Live2D:** fuerte para rostro y bustos 2D; no es la mejor forma de resolver una mascota completa con silueta de llave, brazos, piernas y gestos de negociación.
- **Adobe Character Animator:** útil para autoría/captura, pero no es el runtime que debe vivir dentro de VARA.

## Dirección visual

Clavi no es “una llave con una cara pegada”. Es una mascota de producto:

- Silueta única de llave: arco y cuerpo integrados, sin una cabeza circular separada.
- Cara pequeña e integrada en el arco, con ojos expresivos y boca simple.
- Brazos cortos con manos limpias y legibles; nada de dedos deformes ni manos flotando.
- Piernas cortas y zapatos simples, alineados con el eje del cuerpo.
- Ropa mínima y reconocible: pañuelo/campera en violeta VARA, sin sobrecargar la silueta.
- Material dorado mate, con volumen suave; evitar amarillo plástico o brillo de emoji.
- Fondo transparente en el asset maestro. El fondo lo resuelve cada superficie de VARA.
- La animación tiene que funcionar a 48–160 px sin perder la lectura de la silueta.

## Estados de runtime

```text
state: idle | listening | thinking | speaking
mood: friendly | firm | difficult | collaborative | caution
```

### State machine

- `idle`: respiración apenas perceptible, parpadeo irregular, peso estable.
- `listening`: inclinación mínima hacia la persona, ojos atentos, una confirmación de cabeza.
- `thinking`: mirada lateral breve, pausa, regreso a cámara; sin girar todo el cuerpo.
- `speaking`: boca sincronizada de forma sutil, cejas/ojos con variación; nunca un rebote constante.

### Moods de negociación

- `friendly`: hombros abiertos, sonrisa pequeña, palma visible.
- `collaborative`: leve inclinación hacia adelante, gesto de acompañar.
- `firm`: postura vertical, mirada estable, gesto corto y claro.
- `difficult`: menos sonrisa, cejas concentradas, manos quietas; no caricaturizar enojo.
- `caution`: ojos atentos, mano de pausa, color de acento ámbar controlado.

El mood cambia la actuación, no la identidad visual. Clavi siempre tiene que seguir siendo Clavi.

## Biblioteca mínima de gestos

1. `hello`: saludo de una sola mano, una vez al entrar en escena.
2. `listen`: parpadeo y pequeña inclinación, loop de 4–6 s.
3. `explain`: mano acompaña una frase, sin salir de la silueta.
4. `pause`: palma breve para marcar un riesgo o dato faltante.
5. `confirm`: asentimiento corto.
6. `think`: mirada lateral y retorno.
7. `celebrate`: microlevantamiento de brazos; reservado para un logro real.

Regla: ningún gesto debe repetirse de forma mecánica o parecer que el personaje flota.

## Contrato de integración

El componente debe exponer únicamente:

```ts
type ClaviMood = 'friendly' | 'firm' | 'difficult' | 'collaborative' | 'caution'
type ClaviState = 'idle' | 'listening' | 'thinking' | 'speaking'
```

La UI no debe conocer nombres de animaciones internas. La traducción `state + mood -> state machine inputs` queda encapsulada en `ClaviAnimated`.

## Criterios de aceptación antes de mostrar otra preview

- Las manos y pies se ven correctos en pausa, loop y cambio de estado.
- No hay saltos de recorte, capas desalineadas ni transparencias rectangulares.
- El parpadeo ocurre en intervalos no perfectamente regulares.
- Los estados se distinguen sin exageración.
- El personaje conserva la misma proporción en hero, banner, login y negociación.
- Funciona en fondo crema, blanco y navy sin halo negro.
- `prefers-reduced-motion` deja una pose estática limpia.
- Se audita en 48 px, 96 px y 160 px antes de publicar.

## Próximo paso correcto

El primer concepto visual de esta dirección quedó guardado en `public/vara/clavi-v3-concept.png`. Es referencia de silueta y paleta, no se publica todavía como personaje final: falta separar capas, corregir la expresión y riggearlo.

Conseguir o producir el asset maestro por capas y riggearlo en Rive. Recién después se reemplaza el fallback PNG y se prueba la state machine en hero, login, plataforma, VARA Visit y negociación.

