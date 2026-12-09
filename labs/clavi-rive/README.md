# Clavi Rive Lab

Laboratorio aislado para construir y validar la versión premium de Clavi antes de reemplazar el fallback actual de VARA.

## Ejecutar

Desde este directorio:

```bash
export PATH="$HOME/.rive/bin:$PATH"
rive .
```

El preview se reconstruye al guardar `scene.rml`.

## Verificaciones

```bash
rive . --verify
rive inspect . --summary
rive . --screenshot --advance=1
```

## Contrato de integración

La UI de VARA debe enviar solamente estos valores al runtime:

```ts
type ClaviState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'joy'
  | 'surprise'
  | 'doubt'
  | 'empathy'

type ClaviMood =
  | 'friendly'
  | 'collaborative'
  | 'firm'
  | 'difficult'
  | 'caution'
```

La state machine interna, los blends, los visemas y la física no deben filtrarse a las pantallas de producto.

## Qué falta para la integración definitiva

- Asset maestro por capas, aprobado visualmente.
- Rigging de brazos, manos, cuello, ojos y párpados.
- Visemas con timestamps reales del audio.
- Prueba de 60 FPS en un teléfono medio y una notebook.
- Auditoría de accesibilidad con movimiento reducido.

