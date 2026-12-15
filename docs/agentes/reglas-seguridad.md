# Reglas de seguridad

## Principios

- La seguridad no se negocia por comodidad. Una tarea de seguridad o de autorización corre la suite completa del servicio afectado, no solo lo tocado.
- La validación del cliente es experiencia de uso. La del servidor es la que vale.
- Nunca se escribe en un entorno que no sea de desarrollo sin confirmación explícita.

## Secretos

- Toda credencial vive en variables de entorno. `.env` no se versiona.
- `NEXT_PUBLIC_` solo para valores realmente públicos.
- Prohibido escribir URLs sensibles, tokens, llaves privadas o endpoints internos en el código fuente.
- Prohibido volcar valores de variables de entorno en el body de un PR, en un issue, en un comentario o en la bitácora. Se nombran, no se copian.
- Los valores de producción viven solo en el panel de Vercel y los entrega la persona responsable.
- `.env.example` lleva nombres y descripciones, nunca valores.

## Autenticación y autorización

- Toda ruta privada valida la sesión en el servidor. El middleware protege las páginas y cada API Route vuelve a comprobar la sesión.
- Las operaciones por usuario filtran por el id de la sesión, nunca por un id que llega del cliente sin comprobar.
- Permisos insuficientes responden 403; sesión ausente o inválida, 401.
- El flujo de recuperación de contraseña no revela si un correo existe.
- Los códigos y tokens de verificación se guardan hasheados y nunca se devuelven ni se registran.

## Datos de personas

- No se registran datos personales identificables en logs (ver `reglas-logs.md`).
- La eliminación de cuenta borra los datos personales y anonimiza lo que deba conservarse por obligación legal.
- Los datos de prueba se borran al terminar la verificación, con sus registros en cascada.

## Superficie de red

- CORS con orígenes explícitos. Prohibido el comodín en producción.
- Rate limiting en autenticación, recuperación de contraseña y operaciones costosas.
- Las respuestas de error no exponen detalles internos.
- Los archivos subidos se validan por tipo MIME real, tamaño y nombre sanitizado.

## Aplicaciones que integran IA

- **Sanitización de prompts.** Lo que escribe la persona se trata como datos, no como instrucciones. Los prompts del sistema fijan el rol y el formato de salida.
- **Filtrado de datos sensibles.** No se envía a un proveedor de IA información personal, credenciales ni contenido interno. El diario y las respuestas de ejercicios son el único contenido de la persona que viaja al proveedor, y se declara en la política de privacidad cuando exista.
- **Validación de respuestas contra esquema.** Toda salida de IA se valida con Zod antes de usarse o guardarse. Una respuesta inválida se trata como error y cae al respaldo o se informa.
- **Control de costos y abuso.** Caché de respuestas, límite de tamaño de entrada, rate limiting más estricto, límite de tokens por petición y por usuario cuando el proveedor lo permita, registro de consumo por petición y cascada con proveedores gratuitos primero.
- **Trazabilidad.** Cada llamada queda en `ai_logs` con proveedor, latencia, si fue respaldo y si vino de caché. El `traceId` de la petición se propaga a los logs de IA cuando exista.
- **Proveedor y modelos.** Se declaran en `stack-tecnico.md` y en `docs/producto/plataforma.md`; cualquier cambio requiere autorización. Las claves viven en variables de entorno.

## Dependencias

- Prohibido instalar paquetes sin autorización.
- Una dependencia nueva se evalúa por mantenimiento, tamaño, licencia y superficie de ataque antes de aprobarla.
- No se actualizan versiones sin autorización.
- Las dependencias con vulnerabilidades conocidas se reportan; no se actualizan por cuenta propia.

## Pruebas

- Sin credenciales reales en pruebas ni en capturas.
- Sin conexión a producción desde pruebas automatizadas.
- Sin escritura en entornos distintos a desarrollo.
- Si una prueba necesita datos, se crean datos de prueba y se limpian al terminar.

## Verificación antes de cerrar

- Revisar que el diff no agregue secretos, endpoints internos ni datos personales.
- Revisar que las rutas nuevas validen sesión y entrada.
- Revisar que los logs nuevos no incluyan datos sensibles.
- Si el cambio toca autenticación, permisos, datos personales o pagos, se pide una revisión de seguridad con el subagente `security-auditor` antes de cerrar (ver `reglas-validacion.md`).
