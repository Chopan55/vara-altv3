# Publicación asistida multi-cliente

## Decisión de producto

VARA puede recibir las fotos y los datos de una propiedad, mejorar el material,
generar el texto y el video, y preparar una publicación profesional. La
publicación externa se divide en dos casos:

| Portal | Primera versión | Cuenta del cliente |
| --- | --- | --- |
| MercadoLibre | Publicación desde VARA después de conectar la cuenta | OAuth, sin contraseña |
| Zonaprop | Kit final listo para cargar manualmente | No se pide contraseña |
| Argenprop | Kit final listo para cargar manualmente | No se pide contraseña |

## Flujo correcto

1. El cliente comparte datos, fotos y, si corresponde, documentación de apoyo.
2. VARA arma el título, descripción, características, orden de fotos y video.
3. El cliente revisa y aprueba precio, dirección, superficies, fotos y claims.
4. Para MercadoLibre, el cliente toca **Conectar MercadoLibre** y autoriza los
   permisos mínimos. VARA recibe un token delegado, nunca la contraseña.
5. VARA publica o actualiza solo después de la aprobación explícita.
6. VARA guarda la URL, el identificador externo, el estado y el historial.
7. El cliente puede desconectar la cuenta o revocar el permiso en cualquier
   momento.

## Reglas de seguridad

- No pedir ni almacenar contraseñas de MercadoLibre, Zonaprop o Argenprop.
- Una conexión OAuth pertenece a un cliente, no a toda la plataforma.
- Los refresh tokens se cifran en servidor; nunca se envían al navegador.
- No publicar automáticamente un precio, dirección o afirmación que el cliente
  no haya aprobado.
- Registrar quién aprobó el aviso, cuándo y qué versión se publicó.
- Si un portal no ofrece API/OAuth oficial, exportar el kit y dejar la carga en
  manos del cliente o de un operador autorizado.

## Estado técnico

La migración `20261213000002_listing_service.sql` crea la base para proyectos de
publicación, conexiones por cliente y publicaciones por portal. El conector de
MercadoLibre debe implementarse encima de esta estructura antes de habilitar
publicación real para terceros; la conexión global de prueba no sirve como
arquitectura multi-cliente.
