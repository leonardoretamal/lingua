# Reglas de backend y datos

Aplican a `apps/web/app/api`, `apps/web/lib` y `packages/db`.

## Validación y errores

- **Validación estricta en el punto de entrada con Zod** (body, params y query) antes de la lógica de negocio o de la base.
- **`withErrorHandler`** estandariza la respuesta JSON y el código HTTP: 400 datos inválidos, 401 autenticación ausente o inválida, 403 permisos insuficientes, 404 recurso inexistente, 409 conflicto de integridad, 500 fallos internos.
- Prohibido devolver errores crudos, mensajes del motor de base de datos o stack traces al cliente.
- Prohibidos bloques `try/catch` vacíos o errores silenciados. Cada captura registra algo útil y traduce a un mensaje comprensible.
- Uso obligatorio de `async/await`. Prohibido encadenar `.then` y `.catch`.
- Todo error capturado en una ruta lleva `traceId` en la respuesta y en el log, y se reporta a Sentry.

## API y CRUD

- **Excepción de estilo RESTful (decisión del 15/12/2026).** La guía externa pide sustantivos plurales, acciones solo por método HTTP y versionado `/api/v1`; Lingua mantiene sus API Routes actuales (`/api/progreso`, `/api/correct`, `/api/converse`, `/api/chat`, `/api/llamada`, `/api/stt`, `/api/ia/probar`, `/api/refutar`, `/api/repaso/diagnostico`) por regla universal de existencia y para no romper clientes. El versionado y la migración RESTful quedan como issue de seguimiento.
- **Use exhaustivo del framework.** Se aplica la regla de `reglas-conducta.md`: antes de instalar un paquete se verifica si Next.js, Drizzle, Zod o el runtime ya resuelven la necesidad.
- **CRUD de entidades de negocio.** Por defecto toda entidad de negocio principal implementa Create, Read, Update y Delete en backend. Antes de implementar CRUD se analiza la naturaleza de la entidad: las inmutables, de auditoría o financieras no llevan `DELETE` físico ni `UPDATE` destructivo; se aplica soft delete con `deleted_at` o solo lectura y se justifica en el issue o el PR. Si el pedido dice solo lectura o sin eliminación, se respeta sin cuestionar. Prohibido inventar entidades para cumplir la regla.
- **Política general de borrado.** Soft delete con `deleted_at` en relaciones complejas o auditoría; hard delete solo para datos temporales o logs secundarios. Antes de eliminar se verifica existencia (404), autorización (403), integridad referencial (409 o cascada), estado e idempotencia. El backend nunca confía en la confirmación del frontend.

## Acceso a datos

- Sin concatenación de strings en consultas. Sentencias preparadas o el query builder de Drizzle.
- Prohibido `SELECT *` en producción: se seleccionan las columnas necesarias.
- Filtros, orden y paginación se resuelven en la sentencia (`WHERE`, `ORDER BY`, `LIMIT`, `OFFSET`). Prohibido traer la colección completa a memoria para filtrar o paginar.
- Lista blanca para los campos de orden y para los filtros aceptados. Nunca se interpola un campo que llega del cliente.
- Parámetros vinculados siempre.
- Índices para las consultas críticas y revisión del plan de ejecución cuando una consulta crece.
- **Prevención de N+1:** al cargar colecciones con relaciones se usan joins o carga anticipada. Nunca un bucle con consultas.

## Paginación

- Cursor-based para listados cronológicos (ai_logs, analytics, journal).
- Offset-based para listados pequeños (lecciones, ejercicios, gramática).
- La paginación se refleja en la URL con nuqs y la interfaz muestra rango y página actual.

## Transacciones e idempotencia

- Toda operación que modifica más de una tabla, o que depende de una lectura previa, corre dentro de `db.transaction(async (tx) => { ... })` con rollback.
- Los endpoints de escritura que puedan reintentarse aceptan clave de idempotencia o verifican duplicados antes de insertar.
- El cierre de una lección, el diario, el reto y el repaso son idempotentes: repetir la operación no duplica XP ni tarjetas.

## Límites de uso y abuso

- Rate limiting por usuario o por IP en autenticación, recuperación de contraseña y operaciones costosas (IA, voz, correo).
- CORS con orígenes explícitos. Prohibido el comodín en producción.
- Formularios públicos: rate limiting por IP y sesión, honeypot oculto, validación de tiempo mínimo de llenado y captcha o Turnstile resuelto en el servidor, nunca solo captcha. El formulario de registro actual tiene rate limiting y no tiene captcha, honeypot ni tiempo mínimo; queda como **regla escrita, funcionalidad pendiente** por decisión del 15/12/2026.
- Validación de archivos subidos: tipo MIME real, tamaño máximo y nombre sanitizado. Hoy la app no acepta uploads.

## Autenticación y sesiones

- Better Auth sobre Drizzle. El flujo incluye registro, inicio de sesión, cierre de sesión y gestión de sesiones; la recuperación de contraseña y el resto del flujo se ajustan a las capacidades que Better Auth tenga activadas.
- El código de verificación y el token nunca se devuelven al cliente ni se escriben en logs. El token se guarda hasheado.
- La sesión se valida en el servidor en cada ruta privada. La validación del cliente no sustituye la del servidor.
- **Verificación por correo (excluida).** La decisión R9 del 01/11/2026 descarta la verificación por correo; la ratificación del 15/12/2026 mantiene la exclusión y deja issue de seguimiento. Hasta que se decida lo contrario, no se implementa código de verificación ni bloqueo 403 por cuenta sin validar.
- **2FA (regla escrita, funcionalidad pendiente).** Si se implementa TOTP: secreto, URL `otpauth://`, verificación del primer código, códigos de respaldo de un solo uso guardados hasheados, código de 6 dígitos o respaldo en el login, y desactivación con contraseña actual y código válido. Decisión del 15/12/2026: solo documentar.

## Cuenta de usuario

- Cambio de contraseña exige la contraseña actual.
- Cambio de correo exige verificación.
- Eliminación de cuenta: doble confirmación, borrado en cascada, borrado duro de los datos personales y anonimización de lo que haya que conservar por obligación legal. La operación es idempotente. Hoy existe la eliminación básica con contraseña, cascada, log e idempotencia; la exportación previa de datos y el cierre de SEC-003 (contenido en `ai_logs`, `ai_cache` y `verifications`) y SEC-007 (enumeración en registro) quedan como **regla escrita, funcionalidad pendiente** e issue por decisión del 15/12/2026.

## Persistencia

- **Soft delete (`deleted_at`)** en users, lessons, grammar_rules y journal_entries.
- **Hard delete** solo para logs secundarios (analytics_events y ai_logs viejos).
- Fechas siempre en UTC en base de datos y en tránsito. La conversión a zona local ocurre solo al renderizar. Todos los cálculos de fechas, rachas y repasos usan Temporal.
- Prohibido `float` para dinero. Hoy no hay pagos, así que la regla es preventiva: si aparece dinero, va en entero de la unidad mínima o en `numeric`.

## Migraciones

- Generadas con drizzle-kit, numeradas y versionadas. Prohibido SQL a mano y prohibido TypeORM.
- Toda migración nueva incluye su camino de vuelta (rollback) o, si el motor no lo permite, se documenta qué haría falta para revertirla. Se mantiene esta decisión del repositorio frente a la guía externa, que pedía forward-only sin rollback; el 15/12/2026 se resolvió el conflicto con la edición del documento maestro (Secciones 6, 8 y 10) y la ratificación de la regla del repo.
- Forward-only en producción y en migraciones ya aplicadas en remoto: no se edita un archivo aplicado ni se hace rollback destructivo; se corrige con una migración nueva. En entorno local de prueba se permite probar avance y rollback o restauración documentada, nunca en producción ni en staging.
- **Migración manual.** La migración se ejecuta con `pnpm db:migrate` (`drizzle-kit migrate`). No hay auto-migrate al arrancar; la guía externa lo pedía y el 15/12/2026 la persona responsable ratificó la migración manual y que producción la aplique la persona responsable con confirmación explícita.
- Una migración se aplica en desarrollo antes de dar la tarea por cerrada. En producción la aplica la persona responsable con confirmación explícita.
- Los seeds son idempotentes y se validan antes de ejecutarse. Las migraciones se escriben de forma que repetirlas por error no duplique datos ni rompa el esquema cuando el motor lo permita.
- **Excepción de base de pruebas (R12).** Los tests que tocan la base usan la misma instancia compartida de Supabase que producción, con limpieza de datos de prueba al terminar, por decisión R12 del 01/11/2026 ratificada el 15/12/2026. La prohibición genérica de la guía sobre bases compartidas se ajustó en el documento maestro (Secciones 0 y 9); Testcontainers y bases aisladas quedan como opción futura, no como requisito de esta etapa.

## Dependencias

- Prohibido instalar paquetes sin autorización explícita.
- Se priorizan las utilidades ya presentes en el repositorio.
- Los archivos de bloqueo solo cambian como consecuencia de una instalación autorizada.

## Registro

Las reglas de logging están en `reglas-logs.md`: qué se registra, qué nunca se registra y con qué herramienta.
