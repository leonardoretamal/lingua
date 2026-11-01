# Reglas de backend y datos

Aplican a `apps/web/app/api`, `apps/web/lib` y `packages/db`.

## Validación y errores

- **Validación estricta en el punto de entrada con Zod** (body, params y query) antes de la lógica de negocio o de la base.
- **`withErrorHandler`** estandariza la respuesta JSON y el código HTTP: 400 datos inválidos, 401 autenticación ausente o inválida, 403 permisos insuficientes, 404 recurso inexistente, 500 fallos internos.
- Prohibido devolver errores crudos, mensajes del motor de base de datos o stack traces al cliente.
- Prohibidos bloques `try/catch` vacíos o errores silenciados. Cada captura registra algo útil y traduce a un mensaje comprensible.
- Uso obligatorio de `async/await`. Prohibido encadenar `.then` y `.catch`.
- Todo error capturado en una ruta lleva `traceId` en la respuesta y en el log, y se reporta a Sentry.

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
- Honeypot y captcha en formularios públicos si se agregan formularios abiertos.
- Validación de archivos subidos: tipo MIME real, tamaño máximo y nombre sanitizado.

## Autenticación y sesiones

- Better Auth sobre Drizzle. El flujo completo incluye registro, verificación, inicio de sesión, recuperación de contraseña, restablecimiento, cierre de sesión y gestión de sesiones.
- El código de verificación y el token nunca se devuelven al cliente ni se escriben en logs. El token se guarda hasheado.
- La sesión se valida en el servidor en cada ruta privada. La validación del cliente no sustituye la del servidor.
- La verificación por correo está pendiente en el producto y se trata en `docs/producto/estado.md`.

## Cuenta de usuario

- Cambio de contraseña exige la contraseña actual.
- Cambio de correo exige verificación.
- Eliminación de cuenta: doble confirmación, exportación de datos, borrado en cascada, borrado duro de los datos personales y anonimización de lo que haya que conservar por obligación legal. La operación es idempotente.

## Persistencia

- **Soft delete (`deleted_at`)** en users, lessons, grammar_rules y journal_entries.
- **Hard delete** solo para logs secundarios (analytics_events y ai_logs viejos).
- Fechas siempre en UTC en base de datos y en tránsito. La conversión a zona local ocurre solo al renderizar. Todos los cálculos de fechas, rachas y repasos usan Temporal.
- Prohibido `float` para dinero. Hoy no hay pagos, así que la regla es preventiva: si aparece dinero, va en entero de la unidad mínima o en `numeric`.

## Migraciones

- Generadas con drizzle-kit, numeradas y versionadas. Prohibido SQL a mano y prohibido TypeORM.
- Toda migración nueva incluye su camino de vuelta (rollback) o, si el motor no lo permite, se documenta qué haría falta para revertirla.
- Una migración se aplica en desarrollo antes de dar la tarea por cerrada. En producción la aplica la persona responsable con confirmación explícita.
- Los seeds son idempotentes y se validan antes de ejecutarse.

## Dependencias

- Prohibido instalar paquetes sin autorización explícita.
- Se priorizan las utilidades ya presentes en el repositorio.
- Los archivos de bloqueo solo cambian como consecuencia de una instalación autorizada.

## Registro

Las reglas de logging están en `reglas-logs.md`: qué se registra, qué nunca se registra y con qué herramienta.
